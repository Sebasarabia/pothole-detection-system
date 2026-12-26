# Photo checker

Small internal service that answers: does this photo look like a pothole? It is optional. Read the
[model card](MODEL_CARD.md) for what it can and cannot do.

```bash
uv sync
uv run uvicorn pothole_ml.api:app --port 8000
curl -F file=@photo.jpg http://localhost:8000/predict
# {"is_pothole":true,"distance":0.27,"threshold":0.35}
```

The first start downloads 9 MB of public weights from Google and checks their SHA-256. The service
has no login, so do not expose it to the internet.

## Measure or rebuild it

```bash
# Reproduce the numbers in the model card
uv run pothole-ml fetch evaluation/photos.csv data/evaluation
uv run pothole-ml evaluate data/evaluation/pothole data/evaluation/other

# Make a new centroid from your own pothole photos, then measure it
uv run pothole-ml build data/my-potholes --out new.npy
uv run pothole-ml evaluate data/evaluation/pothole data/evaluation/other --centroid new.npy
```

Use photos that you took or whose license allows it, write down where they came from, and never
measure with photos that you also used to build. `data/` is ignored by git.
