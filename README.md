# Pothole Detector (Gyroscope) — Expo

This project detects gyroscope spikes and logs pothole events with GPS coordinates, shows them on a map, and lists them in the UI.

## Quickstart

```bash
# Install dependencies (aligns versions to your Expo SDK)
npm install
# If versions mismatch, prefer:
# npx expo install expo-sensors expo-location react-native-maps

# Run
npx expo start
```

> Use a real device for sensor readings. Emulators typically do not emulate gyroscope.

## Notes
- You may tune thresholds in `App.js` (THRESHOLDS & EMA_ALPHA).
- Grant location permission when prompted.
- For iOS Google Maps provider you would need an API key; default provider works fine.
- Created: 2025-08-28T18:15:54.295916Z
