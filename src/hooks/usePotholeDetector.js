import { useEffect, useRef, useState, useCallback } from 'react';
import { Accelerometer, Gyroscope } from 'expo-sensors';
import { HighPassFromLowPass, mag3, EMA } from '../utils/signal';

const DEFAULTS = {
  sampleHz: 50,
  threshold: 3.2,
  minIntervalMs: 1200,
  weightAccel: 0.6,
  weightGyro: 0.4,
  lpAlpha: 0.02,       // slow LP => decent HP extraction
  gyroDeltaAlpha: 0.2, // smoothing for gyro magnitude
};

export function usePotholeDetector(opts = {}) {
  const options = { ...DEFAULTS, ...opts };
  const [running, setRunning] = useState(false);
  const [available, setAvailable] = useState({ accel: false, gyro: false });
  const [events, setEvents] = useState([]);
  const [lastScore, setLastScore] = useState(0);

  const accelHP = useRef(new HighPassFromLowPass(options.lpAlpha));
  const gyroSmoothed = useRef(new EMA(options.gyroDeltaAlpha));
  const lastGyroMag = useRef(null);
  const lastEventMs = useRef(0);
  const lastGyro = useRef(null);

  const clear = useCallback(() => {
    setEvents([]);
    lastEventMs.current = 0;
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const accelAvail = await Accelerometer.isAvailableAsync();
      const gyroAvail = await Gyroscope.isAvailableAsync();
      if (mounted) setAvailable({ accel: !!accelAvail, gyro: !!gyroAvail });
    })();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!running) return;

    const interval = Math.max(10, Math.round(1000 / options.sampleHz));
    Accelerometer.setUpdateInterval(interval);
    Gyroscope.setUpdateInterval(interval);

    const accelSub = Accelerometer.addListener((a) => {
      const g = lastGyro.current;
      const t = Date.now();

      const ax = a.x ?? 0, ay = a.y ?? 0, az = a.z ?? 0;
      const gx = g?.gx ?? 0, gy = g?.gy ?? 0, gz = g?.gz ?? 0;

      const aMag = mag3(ax, ay, az);
      const hp = Math.abs(accelHP.current.next(aMag));

      const gMag = mag3(gx, gy, gz);
      const gSmooth = gyroSmoothed.current.next(gMag);
      const gPrev = lastGyroMag.current ?? gSmooth;
      const gDelta = Math.abs(gSmooth - gPrev);
      lastGyroMag.current = gSmooth;

      const score = options.weightAccel * hp + options.weightGyro * gDelta;
      setLastScore(score);

      if (score >= options.threshold && (t - lastEventMs.current) >= options.minIntervalMs) {
        lastEventMs.current = t;
        const e = {
          id: String(t),
          t,
          iso: new Date(t).toISOString(),
          accelHP: hp,
          gyroDelta: gDelta,
          score,
        };
        setEvents((prev) => [e, ...prev].slice(0, 2000));
      }
    });

    const gyroSub = Gyroscope.addListener((g) => {
      lastGyro.current = { gx: g.x ?? 0, gy: g.y ?? 0, gz: g.z ?? 0, t: Date.now() };
    });

    return () => {
      accelSub.remove();
      gyroSub.remove();
    };
  }, [
    running,
    options.sampleHz,
    options.threshold,
    options.minIntervalMs,
    options.weightAccel,
    options.weightGyro,
    options.lpAlpha,
    options.gyroDeltaAlpha,
  ]);

  return { available, running, setRunning, events, lastScore, clear };
}
