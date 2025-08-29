import { Gyroscope } from 'expo-sensors';
import { Platform } from 'react-native';

export class GyroService {
  constructor({ updateIntervalMs = 50, emaAlpha = 0.2, onSample }) {
    this.updateIntervalMs = updateIntervalMs;
    this.emaAlpha = emaAlpha;
    this.onSample = onSample;
    this._sub = null;
    this._baseline = 0;
    this._webHandler = null;
    this._prevAngles = { a: 0, b: 0, c: 0 };
    this._lastPerf = 0;
  }

  start() {
    this.stop();
    this._baseline = 0;

    if (Platform.OS !== 'web') {
      Gyroscope.setUpdateInterval(this.updateIntervalMs);
      this._sub = Gyroscope.addListener(({ x, y, z }) => {
        const mag = Math.sqrt(x*x + y*y + z*z);
        const prevBase = this._baseline;
        const nextBase = prevBase === 0 ? mag : (this.emaAlpha * mag + (1 - this.emaAlpha) * prevBase);
        this._baseline = nextBase;
        const delta = Math.abs(mag - nextBase);
        this.onSample && this.onSample({ mag, baseline: nextBase, delta, ts: Date.now(), raw: { x, y, z } });
      });
      return;
    }

    this._lastPerf = performance.now();
    this._webHandler = (e) => {
      const now = performance.now();
      const dt = Math.max(0.016, (now - this._lastPerf) / 1000);
      this._lastPerf = now;
      const a = (e.alpha ?? 0) * Math.PI / 180;
      const b = (e.beta ?? 0) * Math.PI / 180;
      const c = (e.gamma ?? 0) * Math.PI / 180;
      const p = this._prevAngles;
      const da = this._ang(a - p.a), db = this._ang(b - p.b), dc = this._ang(c - p.c);
      this._prevAngles = { a, b, c };
      const wx = da / dt, wy = db / dt, wz = dc / dt;
      const mag = Math.sqrt(wx*wx + wy*wy + wz*wz);
      const prevBase = this._baseline;
      const nextBase = prevBase === 0 ? mag : (this.emaAlpha * mag + (1 - this.emaAlpha) * prevBase);
      this._baseline = nextBase;
      const delta = Math.abs(mag - nextBase);
      this.onSample && this.onSample({ mag, baseline: nextBase, delta, ts: Date.now(), raw: { x: wx, y: wy, z: wz } });
    };
    window.addEventListener('deviceorientation', this._webHandler);
  }

  stop() {
    if (this._sub) { this._sub.remove(); this._sub = null; }
    if (this._webHandler) { window.removeEventListener('deviceorientation', this._webHandler); this._webHandler = null; }
  }

  _ang(d) {
    while (d > Math.PI) d -= 2*Math.PI;
    while (d < -Math.PI) d += 2*Math.PI;
    return d;
  }
}