import React, { useEffect, useRef, useState } from 'react';
import { SafeAreaView, View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import MapPotholes from './components/MapPotholes';
import EventList from './components/EventList';
import { GyroService } from './lib/GyroService';
import { LocationService } from './lib/LocationService';

const UPDATE_INTERVAL_MS = 50;
const COOLDOWN_MS = 3000;
const THRESHOLDS = { High: 1.0, Medium: 1.5, Low: 2.0 };
const EMA_ALPHA = 0.2;

export default function App() {
  const [running, setRunning] = useState(false);
  const [sensitivity, setSensitivity] = useState('Medium');
  const [events, setEvents] = useState([]);
  const [region, setRegion] = useState({
    latitude: -17.7833, longitude: -63.1821, latitudeDelta: 0.01, longitudeDelta: 0.01,
  });
  const [userCoords, setUserCoords] = useState(null);

  const gyroRef = useRef(null);
  const locRef = useRef(null);
  const lastEventTsRef = useRef(0);

  useEffect(() => {
    locRef.current = new LocationService({
      onUpdate: (pos) => {
        setUserCoords(pos.coords);
        setRegion(r => ({ ...r, latitude: pos.coords.latitude, longitude: pos.coords.longitude }));
      }
    });
    (async () => {
      const ok = await locRef.current.ensurePermission();
      if (!ok) Alert.alert('Location needed', 'We use your location to tag pothole detections with coordinates.');
      const last = await locRef.current.getLastKnown();
      if (last?.coords) {
        setUserCoords(last.coords);
        setRegion(r => ({ ...r, latitude: last.coords.latitude, longitude: last.coords.longitude }));
      }
    })();

    return () => stopAll();
  }, []);

  const onGyroSample = ({ mag, delta, ts }) => {
    const threshold = THRESHOLDS[sensitivity] ?? THRESHOLDS.Medium;
    if (delta > threshold && ts - lastEventTsRef.current > COOLDOWN_MS) {
      lastEventTsRef.current = ts;
      const lat = userCoords?.latitude ?? null;
      const lon = userCoords?.longitude ?? null;
      const evt = { id: `${ts}`, ts, lat, lon, delta: +delta.toFixed(3), mag: +mag.toFixed(3) };
      setEvents(arr => [evt, ...arr].slice(0, 200));
    }
  };

  const startAll = async () => {
    if (running) return;
    await locRef.current.start();
    gyroRef.current = new GyroService({ updateIntervalMs: UPDATE_INTERVAL_MS, emaAlpha: EMA_ALPHA, onSample: onGyroSample });
    gyroRef.current.start();
    setRunning(true);
  };

  const stopAll = () => {
    gyroRef.current?.stop();
    locRef.current?.stop();
    setRunning(false);
  };

  const SensitivityButton = ({ label }) => (
    <TouchableOpacity
      style={[styles.sensBtn, sensitivity === label && styles.sensBtnActive]}
      onPress={() => setSensitivity(label)}
    >
      <Text style={[styles.sensText, sensitivity === label && styles.sensTextActive]}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Pothole Detector (Gyroscope)</Text>
        <Text style={styles.subtitle}>Status: {running ? 'Running' : 'Stopped'} • Sensitivity: {sensitivity}</Text>
      </View>

      <View style={styles.controls}>
        <TouchableOpacity style={[styles.runBtn, running ? styles.stop : styles.start]} onPress={running ? stopAll : startAll}>
          <Text style={styles.runBtnText}>{running ? 'Stop' : 'Start'}</Text>
        </TouchableOpacity>
        <View style={styles.sensRow}>
          <SensitivityButton label="High" />
          <SensitivityButton label="Medium" />
          <SensitivityButton label="Low" />
        </View>
      </View>

      <MapPotholes
        region={region}
        onRegionChangeComplete={setRegion}
        userCoords={userCoords}
        events={events}
      />

      <EventList events={events} onClear={() => setEvents([])} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0b1020' },
  header: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 },
  title: { color: 'white', fontSize: 20, fontWeight: '700' },
  subtitle: { color: '#a5b1c2', marginTop: 4 },
  controls: { paddingHorizontal: 16, paddingVertical: 8 },
  runBtn: { paddingVertical: 10, borderRadius: 12, alignItems: 'center', marginBottom: 10 },
  start: { backgroundColor: '#2ecc71' },
  stop: { backgroundColor: '#e74c3c' },
  runBtnText: { color: 'white', fontSize: 16, fontWeight: '700' },
  sensRow: { flexDirection: 'row', gap: 8 },
  sensBtn: { flex: 1, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: '#243249', alignItems: 'center' },
  sensBtnActive: { backgroundColor: '#243249' },
  sensText: { color: '#a5b1c2', fontWeight: '600' },
  sensTextActive: { color: 'white' }
});