"""Turns a photo into 1,280 numbers with MobileNetV2, trained by Google on ImageNet."""

import hashlib
import os
from collections.abc import Callable
from pathlib import Path
from typing import BinaryIO

import numpy as np
from PIL import Image

SIZE = (224, 224)
MAX_PIXELS = 24_000_000
WEIGHTS_FILE = "mobilenet_v2_weights_tf_dim_ordering_tf_kernels_1.0_224_no_top.h5"
WEIGHTS_URL = (
    f"https://storage.googleapis.com/tensorflow/keras-applications/mobilenet_v2/{WEIGHTS_FILE}"
)
WEIGHTS_SHA256 = "f8aff69536bd77a692c594f559c798c19bf7f3f36668fc9fa00b21c6aab4797c"

Embedder = Callable[[np.ndarray], np.ndarray]


class InvalidPhotoError(ValueError):
    """The upload is not a photo we can read."""


def read_photo(file: BinaryIO) -> np.ndarray:
    try:
        with Image.open(file, formats=["JPEG", "PNG"]) as image:
            if image.width * image.height > MAX_PIXELS:
                raise InvalidPhotoError("photo has too many pixels")
            pixels = np.asarray(image.convert("RGB").resize(SIZE), dtype=np.float32)
    except InvalidPhotoError:
        raise
    except Exception as error:  # Pillow raises many different types for broken files
        raise InvalidPhotoError("photo could not be read") from error
    # MobileNetV2 expects values from -1 to 1. The original centroid was made with 0 to 1,
    # so this must stay as it is until the centroid is rebuilt. See MODEL_CARD.md.
    return pixels / 255.0


def weights_path() -> Path:
    """The file in POTHOLE_ML_WEIGHTS, or a download. The checksum is verified either way."""
    configured = os.environ.get("POTHOLE_ML_WEIGHTS")
    if configured:
        path = Path(configured)
    else:
        import keras

        path = Path(keras.utils.get_file(WEIGHTS_FILE, WEIGHTS_URL, cache_subdir="models"))
    if hashlib.sha256(path.read_bytes()).hexdigest() != WEIGHTS_SHA256:
        raise RuntimeError(f"{path} is damaged or not the expected file")
    return path


def load_embedder() -> Embedder:
    weights = weights_path()
    import keras  # slow import, only needed when the model really runs

    model = keras.applications.MobileNetV2(
        input_shape=(*SIZE, 3), include_top=False, pooling="avg", weights=str(weights)
    )
    return lambda photos: np.asarray(model(photos, training=False))
