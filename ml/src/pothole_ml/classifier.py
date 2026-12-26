"""Decides if a photo is close enough to the average pothole photo (the centroid)."""

from dataclasses import dataclass
from pathlib import Path

import numpy as np

CENTROID_PATH = Path(__file__).parent / "data" / "pothole_centroid.npy"
THRESHOLD = 0.35


@dataclass(frozen=True)
class Prediction:
    is_pothole: bool
    distance: float
    threshold: float


def load_centroid(path: Path = CENTROID_PATH) -> np.ndarray:
    centroid = np.load(path, allow_pickle=False)
    if centroid.shape != (1280,) or not np.isfinite(centroid).all() or not centroid.any():
        raise ValueError(f"{path} is not a valid centroid")
    return centroid


def build_centroid(embeddings: np.ndarray) -> np.ndarray:
    return embeddings.mean(axis=0).astype(np.float32)


def cosine_distance(embedding: np.ndarray, centroid: np.ndarray) -> float:
    norm = float(np.linalg.norm(embedding) * np.linalg.norm(centroid))
    return 1.0 if norm == 0 else 1.0 - float(embedding @ centroid) / norm


def classify(
    embedding: np.ndarray, centroid: np.ndarray, threshold: float = THRESHOLD
) -> Prediction:
    distance = cosine_distance(embedding, centroid)
    return Prediction(distance < threshold, distance, threshold)
