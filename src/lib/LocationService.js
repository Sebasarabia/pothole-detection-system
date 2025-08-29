import * as Location from 'expo-location';

export class LocationService {
  constructor({ accuracy = Location.Accuracy.Balanced, timeInterval = 1000, distanceInterval = 5, onUpdate }) {
    this.accuracy = accuracy;
    this.timeInterval = timeInterval;
    this.distanceInterval = distanceInterval;
    this.onUpdate = onUpdate;
    this._sub = null;
    this._last = null;
  }

  async ensurePermission() {
    const { status } = await Location.requestForegroundPermissionsAsync();
    return status === 'granted';
  }

  async getLastKnown() {
    try {
      const pos = await Location.getLastKnownPositionAsync();
      if (pos) this._last = pos;
      return pos;
    } catch {
      return null;
    }
  }

  async start() {
    if (this._sub) return;
    const granted = await this.ensurePermission();
    if (!granted) return;
    this._sub = await Location.watchPositionAsync(
      { accuracy: this.accuracy, timeInterval: this.timeInterval, distanceInterval: this.distanceInterval },
      (pos) => { this._last = pos; this.onUpdate && this.onUpdate(pos); }
    );
  }

  stop() {
    if (this._sub) { this._sub.remove(); this._sub = null; }
  }

  get coords() { return this._last?.coords ?? null; }
}