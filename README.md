# Pothole Detector (Expo + React Native)

A minimal open-source app that detects road surface anomalies (like potholes) using the phone's **gyroscope** and **accelerometer**.

> Inspired by early work on crowdsourced road repair/detection via smartphones (e.g., MIT/TechReview coverage from 2011). This app implements a lightweight variant suitable for demos and student projects.

## Features
- Uses **expo-sensors** to sample accelerometer and gyroscope at a configurable rate (default 50 Hz).
- High-pass filters acceleration magnitude to remove gravity, then combines with **gyro magnitude delta** into a detection **score**.
- Records an event when the score exceeds a user-adjustable threshold with a refractory period.
- View detections in a list with timestamps and severity score.
- **Export CSV** of detections via `expo-sharing`.
- No background execution (keep app foreground and device mounted flat for best results).

## Quick start
```bash
npm i -g expo-cli  # if needed
cd pothole-detector-expo
npm install
npx expo start
```

Open the app in Expo Go on your phone. Place the device flat (screen up) in a secure mount. Tap **Start** and drive over a rough patch to see detections.

## How detection works (simplified)
- Compute acceleration magnitude `|a| = sqrt(ax^2 + ay^2 + az^2)`.
- Apply a **low-pass** filter to track gravity (LP alpha ~ 0.02) and subtract from `|a|` to obtain a **high-pass** component (spikes when the car hits bumps).
- Compute gyroscope magnitude `|g|` and a smoothed version (EMA). Use the **delta** `|g_smooth - g_prev|` to capture abrupt rotational changes.
- Combine: `score = 0.6 * accelHP + 0.4 * gyroDelta`.
- Trigger event if `score >= threshold` and the last event was at least `minIntervalMs` ago.

You can tune **threshold**, **sample rate**, and **min gap** in the UI.

## Notes & caveats
- Sensor axes and units vary by device and orientation. Magnitude-based features help reduce orientation sensitivity but not perfectly.
- Mount phone firmly; loose mounts will create false positives.
- Roads, suspensions, and speeds differ widely; expect to tune the threshold.
- For real deployments you’d typically add:
  - GPS capture (speed, coordinates) and map visualization.
  - On-device orientation calibration.
  - Better filtering (e.g., band-pass), peak detection, and ML classification.
  - Background collection with energy management (requires Bare/EAS build, not just Expo Go).
  - Data upload to a server for **crowdsourcing**.

## Files
- `App.tsx` – simple UI and CSV export.
- `src/hooks/usePotholeDetector.ts` – sensor subscription and detection logic.
- `src/utils/signal.ts` – small signal-processing helpers.
- `src/components/*` – buttons and event item.
- `app.json` – includes iOS motion permission string.

## License
MIT — do whatever you want, no warranty. Drive safely and comply with local laws.
