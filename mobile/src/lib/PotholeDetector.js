import { distanceMeters } from './geo';

export const DETECTION = {
  deltaMin: 1.3, // rad/s away from the moving average
  jerkMin: 60, // rad/s², how sudden the turn is
  minSpeedMps: 4, // about 14 km/h, so walking or handling the phone does not count
  cooldownMs: 3000,
  maxFixAgeMs: 5000, // an older GPS position would put the pothole in the wrong place
  minDistanceM: 10, // closer than this is the same pothole
};

/** Fixed rules on gyroscope data. There is no machine learning in this part. */
export class PotholeDetector {
  constructor(config = DETECTION) {
    this.config = config;
    this.lastTs = -Infinity;
    this.lastCoords = null;
  }

  /** Returns an event when the sample looks like a pothole, otherwise null. */
  detect({ mag, delta, jerk, ts }, { coords, speedMps, timestamp }) {
    const c = this.config;
    if (!coords || speedMps < c.minSpeedMps) return null;
    if (!(Math.abs(ts - timestamp) <= c.maxFixAgeMs)) return null;
    if (jerk < c.jerkMin || delta < c.deltaMin) return null;
    if (ts - this.lastTs <= c.cooldownMs) return null;
    this.lastTs = ts;
    if (this.lastCoords && distanceMeters(this.lastCoords, coords) < c.minDistanceM) return null;
    this.lastCoords = coords;
    return {
      ts,
      lat: coords.latitude,
      lon: coords.longitude,
      delta: +delta.toFixed(3),
      mag: +mag.toFixed(3),
      jerk: +jerk.toFixed(1),
      speedKmh: +(speedMps * 3.6).toFixed(1),
    };
  }
}
