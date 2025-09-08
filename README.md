# Pothole Detector (Gyroscope) — Expo

This project is a functional Expo app that detects gyroscope spikes, tags them with GPS, plots markers on a map, and lists detections. It uses a small class-based service layer.

## Structure
- app.config.js (no plugins block to avoid your resolver error)
- src/lib/GyroService.js (gyro with web fallback)
- src/lib/LocationService.js
- src/components/MapPotholes.js
- src/components/EventList.js
- App.js (wires everything up)

## Run
```bash
cd src

npm install
# If versions mismatch, align with Expo by running:
# npx expo install expo-sensors expo-location react-native-webview

npx expo start
```

Open in Expo Go or press 'w' for web (DevTools → Sensors → Orientation).

Backend API (PHP + MySQL)
- See `backend/README.md` for setup.
- For local preview with XAMPP/MAMP, either point Apache DocumentRoot to `backend/public` or copy `deploy/.htaccess` to your site root to route `/api/*` and `/uploads/*`.
