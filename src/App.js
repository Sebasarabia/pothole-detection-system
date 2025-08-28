import React, { useEffect, useRef, useState } from 'react';
import { SafeAreaView, View, Text, StyleSheet, TouchableOpacity, FlatList, Platform, Alert } from 'react-native';
import { Gyroscope } from 'expo-sensors';
import * as Location from 'expo-location';
import MapView, { Marker } from 'react-native-maps';

// ===== Detection constants =====
const UPDATE_INTERVAL_MS = 50; // 20 Hz
const COOLDOWN_MS = 3000;      // ignore subsequent hits for 3s

// Lower threshold => more sensitive
const THRESHOLDS = {
  High: 1.0,    // very sensitive (lab/slow test)
  Medium: 1.5,  // balanced default
  Low: 2.0      // conservative (fewer false positives)
};

// EMA baseline smoothing
const EMA_ALPHA = 0.2; // 0..1 (higher reacts faster)

export default function App() {
  const [running, setRunning] = useState(false);
  const [sensitivity, setSensitivity] = useState('Medium');
  const [events, setEvents] = useState([]); // {id, ts, lat, lon, delta, mag}

  // Live location state
  const [location, setLocation] = useState(null); // {coords: {latitude, longitude, ...}}
  const [locPerm, setLocPerm] = useState(null);

  // Map region
  const [region, setRegion] = useState({
    latitude: -17.7833, // Santa Cruz, BO default
    longitude: -63.1821,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  });

  // Refs to avoid re-renders
  const gyroSubRef = useRef(null);
  const locSubRef = useRef(null);
  const lastEventTsRef = useRef(0);
  const baselineRef = useRef(0);

  // ===== Permissions on mount =====
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setLocPerm(status);
      if (status !== 'granted') {
        Alert.alert('Location needed', 'We use your location to tag pothole detections with coordinates. You can still test detection without it.');
      } else {
        const last = await Location.getLastKnownPositionAsync();
        if (last?.coords) {
          setLocation(last);
          setRegion((r) => ({ ...r, latitude: last.coords.latitude, longitude: last.coords.longitude }));
        }
      }
    })();

    return () => stopAll();
  }, []);

  // ===== Start/Stop detection =====
  const startAll = async () => {
    if (running) return;

    // Start location updates if permitted
    if (locPerm === 'granted' && !locSubRef.current) {
      locSubRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: 1000,
          distanceInterval: 5,
        },
        (pos) => {
          setLocation(pos);
          setRegion((r) => ({ ...r, latitude: pos.coords.latitude, longitude: pos.coords.longitude }));
        }
      );
    }

    // Start gyroscope
    Gyroscope.setUpdateInterval(UPDATE_INTERVAL_MS);
    baselineRef.current = 0; // reset baseline when starting
    lastEventTsRef.current = 0;

    gyroSubRef.current = Gyroscope.addListener(({ x, y, z }) => {
      const mag = Math.sqrt(x * x + y * y + z * z); // rad/s magnitude

      // Exponential moving average baseline
      const prevBase = baselineRef.current;
      const nextBase = prevBase === 0 ? mag : (EMA_ALPHA * mag + (1 - EMA_ALPHA) * prevBase);
      baselineRef.current = nextBase;

      const delta = Math.abs(mag - nextBase);
      const threshold = THRESHOLDS[sensitivity] ?? THRESHOLDS.Medium;

      const now = Date.now();
      if (delta > threshold && now - lastEventTsRef.current > COOLDOWN_MS) {
        lastEventTsRef.current = now;
        const lat = location?.coords?.latitude ?? null;
        const lon = location?.coords?.longitude ?? null;

        const id = `${now}`;
        const evt = { id, ts: now, lat, lon, delta: +delta.toFixed(3), mag: +mag.toFixed(3) };
        setEvents((arr) => [evt, ...arr].slice(0, 200)); // keep recent 200
      }
    });

    setRunning(true);
  };

  const stopAll = () => {
    if (gyroSubRef.current) {
      gyroSubRef.current.remove();
      gyroSubRef.current = null;
    }
    if (locSubRef.current) {
      locSubRef.current.remove();
      locSubRef.current = null;
    }
    setRunning(false);
  };

  // ===== Helpers =====
  const toggleRun = () => (running ? stopAll() : startAll());

  const formatTime = (ts) => new Date(ts).toLocaleString();

  const SensitivityButton = ({ label }) => (
    <TouchableOpacity
      style={[styles.sensBtn, sensitivity === label && styles.sensBtnActive]}
      onPress={() => setSensitivity(label)}
    >
      <Text style={[styles.sensText, sensitivity === label && styles.sensTextActive]}>{label}</Text>
    </TouchableOpacity>
  );

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Pothole detected</Text>
      <Text style={styles.cardLine}>Time: {formatTime(item.ts)}</Text>
      <Text style={styles.cardLine}>Coords: {item.lat?.toFixed(6) ?? '—'}, {item.lon?.toFixed(6) ?? '—'}</Text>
      <Text style={styles.cardLine}>Intensity (Δ): {item.delta}</Text>
      <Text style={styles.cardLine}>Gyro |ω|: {item.mag} rad/s</Text>
    </View>
  );

  // Fit initial map region to current position if available
  useEffect(() => {
    if (location?.coords && !running) {
      setRegion((r) => ({
        ...r,
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      }));
    }
  }, [location, running]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Pothole Detector (Gyroscope)</Text>
        <Text style={styles.subtitle}>Status: {running ? 'Running' : 'Stopped'} • Sensitivity: {sensitivity}</Text>
      </View>

      <View style={styles.controls}>
        <TouchableOpacity style={[styles.runBtn, running ? styles.stop : styles.start]} onPress={toggleRun}>
          <Text style={styles.runBtnText}>{running ? 'Stop' : 'Start'}</Text>
        </TouchableOpacity>
        <View style={styles.sensRow}>
          <SensitivityButton label="High" />
          <SensitivityButton label="Medium" />
          <SensitivityButton label="Low" />
        </View>
      </View>

      <View style={styles.mapWrap}>
        <MapView
          style={styles.map}
          region={region}
          onRegionChangeComplete={setRegion}
        >
          {location?.coords && (
            <Marker
              coordinate={{ latitude: location.coords.latitude, longitude: location.coords.longitude }}
              title="You"
              description="Current location"
              pinColor={Platform.OS === 'ios' ? 'purple' : undefined}
            />
          )}
          {events.map((e) => (
            e.lat && e.lon ? (
              <Marker
                key={e.id}
                coordinate={{ latitude: e.lat, longitude: e.lon }}
                title={`Pothole (${e.delta})`}
                description={new Date(e.ts).toLocaleTimeString()}
              />
            ) : null
          ))}
        </MapView>
      </View>

      <View style={styles.listHeader}>
        <Text style={styles.listHeaderText}>Detections ({events.length})</Text>
        <TouchableOpacity onPress={() => setEvents([])}>
          <Text style={styles.clear}>Clear</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={events}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
      />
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
  sensTextActive: { color: 'white' },
  mapWrap: { height: 220, borderRadius: 16, overflow: 'hidden', marginHorizontal: 16, marginTop: 8, borderWidth: 1, borderColor: '#243249' },
  map: { flex: 1 },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 10 },
  listHeaderText: { color: 'white', fontWeight: '700' },
  clear: { color: '#ffb8b8' },
  card: { backgroundColor: '#121a2b', borderRadius: 12, padding: 12, marginTop: 10, borderWidth: 1, borderColor: '#243249' },
  cardTitle: { color: 'white', fontWeight: '700', marginBottom: 6 },
  cardLine: { color: '#cdd6e5', marginTop: 2 },
});