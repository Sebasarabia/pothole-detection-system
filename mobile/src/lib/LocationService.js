import * as Location from 'expo-location';
import { distanceMeters } from './geo';

const SPEED_SMOOTHING = 0.2;

async function hasPermission() {
  return (await Location.requestForegroundPermissionsAsync()).granted;
}

export async function getCurrentCoords() {
  if (!(await hasPermission())) return null;
  return (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High })).coords;
}

export async function getLastKnownCoords() {
  if (!(await hasPermission())) return null;
  return (await Location.getLastKnownPositionAsync())?.coords ?? null;
}

export class LocationService {
  constructor({ onUpdate } = {}) {
    this.onUpdate = onUpdate;
    this.coords = null;
    this.speedMps = 0;
    this.timestamp = 0;
    this._subscription = null;
    this._stopped = false;
  }

  async start() {
    if (!(await hasPermission()) || this._stopped) return false;
    const subscription = await Location.watchPositionAsync(
      // "Balanced" can be about 100 m off, too much to place a pothole.
      { accuracy: Location.Accuracy.High, timeInterval: 1000, distanceInterval: 0 },
      (position) => this._update(position),
    );
    if (this._stopped) subscription.remove();
    else this._subscription = subscription;
    return true;
  }

  stop() {
    this._stopped = true;
    this._subscription?.remove();
    this._subscription = null;
  }

  _update({ coords, timestamp }) {
    if (this._stopped) return;
    let speed = coords.speed;
    if (!Number.isFinite(speed) || speed < 0) {
      const seconds = (timestamp - this.timestamp) / 1000;
      speed = this.coords && seconds > 0 ? distanceMeters(this.coords, coords) / seconds : 0;
    }
    this.speedMps =
      this.speedMps === 0
        ? speed
        : SPEED_SMOOTHING * speed + (1 - SPEED_SMOOTHING) * this.speedMps;
    this.coords = coords;
    this.timestamp = timestamp;
    this.onUpdate?.(coords, this.speedMps);
  }
}
