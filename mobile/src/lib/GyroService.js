import { Gyroscope } from 'expo-sensors';

const INTERVAL_MS = 50;
const SMOOTHING = 0.2;

export class GyroService {
  constructor({ onSample }) {
    this.onSample = onSample;
    this._subscription = null;
    this._previous = null;
    this._baseline = 0;
  }

  start() {
    Gyroscope.setUpdateInterval(INTERVAL_MS);
    this._subscription = Gyroscope.addListener((sample) => this._update(sample, Date.now()));
  }

  stop() {
    this._subscription?.remove();
    this._subscription = null;
  }

  /** `ts` is the phone's clock. `timestamp` is the sensor's own clock, in seconds. */
  _update({ x, y, z, timestamp }, ts) {
    const mag = Math.hypot(x, y, z); // rad/s
    const previous = this._previous;
    // A busy phone delivers samples late and in groups, so only the sensor's clock tells
    // how much time passed between two of them.
    const seconds = previous ? timestamp - previous.timestamp : 0;
    if (previous && !(seconds > 0)) return;
    this._previous = { x, y, z, timestamp };
    if (!previous) {
      this._baseline = mag;
      return;
    }
    this._baseline = SMOOTHING * mag + (1 - SMOOTHING) * this._baseline;
    const jerk = Math.hypot(x - previous.x, y - previous.y, z - previous.z) / seconds;
    this.onSample({ mag, delta: Math.abs(mag - this._baseline), jerk, ts });
  }
}
