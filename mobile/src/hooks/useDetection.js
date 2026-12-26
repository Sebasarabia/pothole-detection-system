import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { submitAutoEvent } from '../lib/apiClient';
import { GyroService } from '../lib/GyroService';
import { LocationService } from '../lib/LocationService';
import { PotholeDetector } from '../lib/PotholeDetector';
import { awardEvent, XpEvent } from '../lib/progressStore';

/** Connects sensors, detector and API. The position is read when a bump happens. */
export function useDetection({ onPosition, onEvent }) {
  const [running, setRunning] = useState(false);
  const [speedMps, setSpeedMps] = useState(0);
  const session = useRef(null);
  const callbacks = useRef({ onPosition, onEvent });
  useEffect(() => {
    callbacks.current = { onPosition, onEvent };
  });

  const stop = useCallback(() => {
    session.current?.gyro.stop();
    session.current?.location.stop();
    session.current = null;
    setRunning(false);
    setSpeedMps(0);
  }, []);

  const start = useCallback(async () => {
    if (session.current) return;
    const detector = new PotholeDetector();
    const location = new LocationService({
      onUpdate: (coords, speed) => {
        setSpeedMps(speed);
        callbacks.current.onPosition(coords);
      },
    });
    const gyro = new GyroService({
      onSample: async (sample) => {
        const found = detector.detect(sample, location);
        if (!found) return;
        try {
          const saved = await submitAutoEvent(found);
          callbacks.current.onEvent(saved);
          await awardEvent(XpEvent.AutoDetected);
        } catch (e) {
          console.warn('Detection not saved:', e.message);
        }
      },
    });
    const current = { gyro, location };
    session.current = current;
    const started = await location.start().catch(() => false);
    if (session.current !== current) {
      location.stop(); // stopped while waiting for the permission
      return;
    }
    if (!started) {
      stop();
      Alert.alert('Falta tu ubicación', 'Sin ella no se puede marcar un bache en el mapa.');
      return;
    }
    try {
      gyro.start();
      setRunning(true);
    } catch {
      stop();
      Alert.alert('Sin sensor', 'No se pudo usar el giroscopio de este teléfono.');
    }
  }, [stop]);

  useEffect(() => stop, [stop]);

  return { running, speedMps, start, stop };
}
