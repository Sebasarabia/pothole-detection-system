import * as Location from 'expo-location';

export class LocationService {
  constructor({ accuracy = Location.Accuracy.Balanced, timeInterval = 1000, distanceInterval = 5, onUpdate, speedAlpha = 0.2, vehicleSpeedMin = 0.0 }) {
    this.accuracy = accuracy;
    this.timeInterval = timeInterval;
    this.distanceInterval = distanceInterval;
    this.onUpdate = onUpdate;
    this._sub = null;
    this._last = null;
    this._prev = null;
    this._speedAlpha = speedAlpha; // EMA smoothing for speed
    this._speedMps = 0;            // smoothed speed estimate (m/s)
    this._vehicleSpeedMin = vehicleSpeedMin; // m/s threshold to consider in-vehicle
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
      (pos) => {
        this._updateSpeed(pos);
        this._last = pos;
        this.onUpdate && this.onUpdate(pos);
      }
    );
  }

  stop() {
    if (this._sub) { this._sub.remove(); this._sub = null; }
  }

  get coords() { return this._last?.coords ?? null; }

  get speedMps() { return this._speedMps; }

  isVehicle(minMps = this._vehicleSpeedMin) {
    return this._speedMps >= minMps;
  }

  _updateSpeed(pos) {
    const c = pos?.coords;
    if (!c) return;
    const nowMs = pos.timestamp ?? Date.now();

    let inst = Number.isFinite(c.speed) && c.speed >= 0 ? c.speed : null; // m/s if available

    if (inst == null && this._prev?.coords) {
      const p = this._prev.coords;
      const dt = Math.max(0.1, (nowMs - (this._prev.timestamp ?? nowMs)) / 1000);
      const d = this._haversineMeters(p.latitude, p.longitude, c.latitude, c.longitude);
      inst = d / dt;
    }

    if (inst == null || !Number.isFinite(inst)) {
      // no update, slowly decay speed
      this._speedMps *= 0.98;
    } else {
      const a = this._speedAlpha;
      this._speedMps = this._speedMps === 0 ? inst : (a * inst + (1 - a) * this._speedMps);
    }
    this._prev = pos;
  }

  _haversineMeters(lat1, lon1, lat2, lon2) {
    const toRad = (d) => d * Math.PI / 180;
    const R = 6371000; // meters
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }
}
