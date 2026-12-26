---
license: apache-2.0
library_name: keras
pipeline_tag: image-classification
base_model: MobileNetV2 (ImageNet, Keras Applications)
---

# Model card: pothole photo checker

Follows [Model Cards for Model Reporting](https://arxiv.org/abs/1810.03993). The training photos are
described with questions from [Datasheets for Datasets](https://arxiv.org/abs/1803.09010).

## Summary

| | |
| --- | --- |
| Task | Decide if a photo looks like a pothole |
| Method | Distance to the average pothole photo (one-class nearest centroid) |
| Network | MobileNetV2 with Google's public ImageNet weights, **not trained further** |
| Made for this project | `pothole_centroid.npy`: 1,280 numbers |
| Date | September 2025 |
| Framework | TensorFlow / Keras. PyTorch was not used |

## How it works

1. The photo is resized to 224 × 224 and its values are scaled to 0–1.
2. MobileNetV2 turns it into 1,280 numbers that describe what it sees.
3. The cosine distance to the centroid is calculated. Below **0.35** it counts as a pothole.

## How it was made

The original code says the photos were prepared in a Google Colab notebook, but the notebook could
not be found. This is what the remaining files show:

- The pothole photos went through MobileNetV2, and the average of the results was saved as the
  centroid. There were no training epochs, loss function or learning rate, because no network was
  trained.
- The original project also had a file `mobilenet_bache.keras`. All 260 of its weight tensors are
  identical to the public ImageNet ones, and the service never loaded it. It is not in this
  repository, because Keras downloads the same weights.
- How the limit of 0.35 was chosen is unknown.

`pothole-ml build` repeats the method with new photos. It cannot recreate the original centroid.

## Training photos

| Question | Answer |
| --- | --- |
| Where did they come from? | Google image search results, collected by the team |
| How many, and which ones? | Unknown. No list was kept |
| Who owns them, under which license? | Unknown. Assume that they are protected by copyright |
| Did people in them agree? | Unknown. Nobody was asked |
| Are they published here? | No, and they should not be. Only their average is included |
| Which places and conditions? | Unknown, so there may be a bias towards typical news photos |

## Measured accuracy

Measured in December 2026 with 94 photos from Wikimedia Commons, listed with their licenses in
[`evaluation/photos.csv`](evaluation/photos.csv): 24 with a clear pothole and 70 without (roads,
manholes, speed bumps, sidewalks). One reviewer labelled them, and unclear photos were left out.

| | Result |
| --- | --- |
| Potholes it recognises | 58% (14 of 24) |
| Other photos it wrongly accepts | 7% (5 of 70) |
| Accepted photos that are potholes | 74% (14 of 19) |
| AUC (1.0 is perfect, 0.5 is guessing) | 0.89 |

This is a small test with web photos, so treat the numbers as rough. With 24 potholes, the real
recognition rate could be anywhere from about 39% to 76% (95% Wilson interval).

## Use and limits

- **Good for:** a first filter against photos that have nothing to do with roads.
- **Not for:** proving that a pothole exists, measuring its size, or safety decisions.
- It misses about 4 in 10 real potholes. Those users see a message and can take another photo.
- It has not been tested at night, in rain, or with photos from Bolivia.
- It is easy to fool on purpose. A plain picture with asphalt-like noise was accepted.

## How to improve it

1. Collect photos with a known license, for example from the app with the users' permission, or
   check the terms of [RDD2022](https://doi.org/10.6084/m9.figshare.21431547).
2. Scale values to −1 to 1, which MobileNetV2 expects, and build a new centroid.
3. Train a small classifier with photos of potholes **and** of other things, and compare it with the
   numbers above.
