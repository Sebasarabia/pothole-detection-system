"""Rebuild the centroid and measure how well it works. See README.md."""

import argparse
import csv
import json
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

import numpy as np

from .classifier import (
    CENTROID_PATH,
    THRESHOLD,
    build_centroid,
    cosine_distance,
    load_centroid,
)
from .embedding import InvalidPhotoError, load_embedder, read_photo

PHOTO_HOSTS = ("https://upload.wikimedia.org/", "https://thumb.wikimedia.org/")
PHOTO_TYPES = {".jpg", ".jpeg", ".png"}


def embed_folder(folder: Path) -> np.ndarray:
    photos = []
    for path in sorted(p for p in folder.rglob("*") if p.suffix.lower() in PHOTO_TYPES):
        try:
            with path.open("rb") as file:
                photos.append(read_photo(file))
        except InvalidPhotoError as error:
            print(f"skipped {path}: {error}", file=sys.stderr)
    if not photos:
        raise SystemExit(f"no readable photos in {folder}")
    embed = load_embedder()
    batches = [np.stack(photos[i : i + 32]) for i in range(0, len(photos), 32)]
    return np.concatenate([embed(batch) for batch in batches])


def measure(potholes: np.ndarray, others: np.ndarray, threshold: float) -> dict[str, float]:
    """Both arguments are distances. AUC: chance that a pothole scores closer than a non-pothole."""
    found, accepted = int((potholes < threshold).sum()), int((others < threshold).sum())
    closer = (potholes[:, None] < others[None]).mean() + (potholes[:, None] == others).mean() / 2
    return {
        "potholes": len(potholes),
        "others": len(others),
        "threshold": threshold,
        "recall": round(found / len(potholes), 3),
        "false_accept_rate": round(accepted / len(others), 3),
        "precision": round(found / max(1, found + accepted), 3),
        "auc": round(float(closer), 3),
    }


def fetch(photo_list: Path, out: Path) -> None:
    with photo_list.open(newline="", encoding="utf-8") as file:
        rows = list(csv.DictReader(file))
    for number, row in enumerate(rows):
        if not row["download_url"].startswith(PHOTO_HOSTS):
            raise SystemExit(f"unexpected address: {row['download_url']}")
        target = out / row["label"] / f"{number:03d}.jpg"
        if target.exists():
            continue
        target.parent.mkdir(parents=True, exist_ok=True)
        request = urllib.request.Request(  # noqa: S310 (https checked above)
            row["download_url"], headers={"User-Agent": "pothole-ml/0.6 (evaluation script)"}
        )
        for wait in (5, 15, 0):
            try:
                with urllib.request.urlopen(request, timeout=30) as response:  # noqa: S310
                    target.write_bytes(response.read())
                break
            except urllib.error.HTTPError as error:
                if error.code != 429 or not wait:
                    raise SystemExit(f"{error}. Run the command again to continue.") from error
                time.sleep(wait)
        time.sleep(0.3)  # be polite to Wikimedia
    print(f"{len(rows)} photos in {out}")


def main() -> None:
    parser = argparse.ArgumentParser(prog="pothole-ml", description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)

    command = commands.add_parser("build", help="average pothole photos into a new centroid")
    command.add_argument("photos", type=Path)
    command.add_argument("--out", type=Path, default=Path("pothole_centroid.npy"))

    command = commands.add_parser("evaluate", help="measure accuracy on labelled photos")
    command.add_argument("potholes", type=Path)
    command.add_argument("others", type=Path)
    command.add_argument("--centroid", type=Path, default=CENTROID_PATH)
    command.add_argument("--threshold", type=float, default=THRESHOLD)

    command = commands.add_parser("fetch", help="download the evaluation photos")
    command.add_argument("list", type=Path)
    command.add_argument("out", type=Path)

    args = parser.parse_args()
    if args.command == "build":
        np.save(args.out, build_centroid(embed_folder(args.photos)))
        print(f"saved {args.out}")
    elif args.command == "evaluate":
        centroid = load_centroid(args.centroid)
        potholes, others = (
            np.array([cosine_distance(e, centroid) for e in embed_folder(folder)])
            for folder in (args.potholes, args.others)
        )
        print(json.dumps(measure(potholes, others, args.threshold), indent=2))
    else:
        fetch(args.list, args.out)
