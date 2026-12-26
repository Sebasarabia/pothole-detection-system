from io import BytesIO

import numpy as np
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from pothole_ml.api import MAX_BYTES, create_app
from pothole_ml.classifier import (
    build_centroid,
    classify,
    cosine_distance,
    load_centroid,
)
from pothole_ml.cli import measure
from pothole_ml.embedding import (
    InvalidPhotoError,
    load_embedder,
    read_photo,
    weights_path,
)


def photo(size=(300, 200), kind="JPEG", color=(90, 90, 90)) -> bytes:
    buffer = BytesIO()
    Image.new("RGB", size, color).save(buffer, kind)
    return buffer.getvalue()


def client(embedding: np.ndarray) -> TestClient:
    return TestClient(create_app(lambda: lambda photos: np.stack([embedding] * len(photos))))


def test_shipped_centroid_is_valid():
    assert load_centroid().shape == (1280,)


def test_damaged_centroid_is_rejected(tmp_path):
    np.save(tmp_path / "bad.npy", np.zeros(1280))
    with pytest.raises(ValueError, match="not a valid centroid"):
        load_centroid(tmp_path / "bad.npy")


def test_distance_and_threshold():
    assert cosine_distance(np.array([2.0, 0]), np.array([1.0, 0])) == pytest.approx(0)
    assert cosine_distance(np.array([0, 1.0]), np.array([1.0, 0])) == pytest.approx(1)
    assert cosine_distance(np.zeros(2), np.array([1.0, 0])) == 1
    assert not classify(np.array([0, 1.0]), np.array([1.0, 0])).is_pothole


def test_centroid_is_the_average():
    assert build_centroid(np.array([[0.0, 2], [2, 4]])).tolist() == [1, 3]


def test_measure():
    result = measure(np.array([0.1, 0.4]), np.array([0.3, 0.9]), 0.35)
    assert (result["recall"], result["false_accept_rate"], result["auc"]) == (0.5, 0.5, 0.75)


def test_photo_is_scaled_like_the_original_centroid():
    pixels = read_photo(BytesIO(photo(color=(255, 255, 255), kind="PNG")))
    assert pixels.shape == (224, 224, 3)
    assert pixels.max() == 1


@pytest.mark.parametrize("data", [b"", b"not a photo", photo()[:200], photo(kind="GIF")])
def test_unreadable_photos(data):
    with pytest.raises(InvalidPhotoError):
        read_photo(BytesIO(data))


def test_huge_photo_is_rejected_before_decoding():
    with pytest.raises(InvalidPhotoError, match="too many pixels"):
        read_photo(BytesIO(photo(size=(6000, 5000), kind="PNG")))


def test_api_accepts_and_rejects():
    with client(load_centroid()) as api:
        assert api.get("/health").json() == {"status": "ok"}
        body = api.post("/predict", files={"file": photo()}).json()
        assert body["is_pothole"] is True
        assert body["distance"] == pytest.approx(0, abs=1e-5)
        assert api.post("/predict", files={"file": b"nope"}).status_code == 400
        for size in (MAX_BYTES + 1, MAX_BYTES + 20_000):
            assert api.post("/predict", files={"file": b"x" * size}).status_code == 413
        assert api.post("/predict", content=iter([b"no length"])).status_code == 411
    with client(np.eye(1280)[0]) as api:
        assert api.post("/predict", files={"file": photo()}).json()["is_pothole"] is False


def test_changed_weights_are_refused(tmp_path, monkeypatch):
    (tmp_path / "weights.h5").write_bytes(b"something else")
    monkeypatch.setenv("POTHOLE_ML_WEIGHTS", str(tmp_path / "weights.h5"))
    with pytest.raises(RuntimeError, match="not the expected file"):
        weights_path()


@pytest.mark.network
def test_real_model():
    embedding = load_embedder()(read_photo(BytesIO(photo()))[None])
    assert embedding.shape == (1, 1280)
    # Known result for a plain grey photo with the shipped centroid.
    assert 0.35 < cosine_distance(embedding[0], load_centroid()) < 0.5
