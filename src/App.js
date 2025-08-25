import React, { useMemo, useState } from 'react';
import { SafeAreaView, View, Text, StyleSheet, FlatList, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Slider } from 'expo-slider';

import RecordButton from './components/RecordButton';
import EventItem from './components/EventItem';
import { usePotholeDetector } from './hooks/usePotholeDetector';

export default function App() {
  const [threshold, setThreshold] = useState(3.2);
  const [sampleHz, setSampleHz] = useState(50);
  const [minIntervalMs, setMinIntervalMs] = useState(1200);
  const det = usePotholeDetector({ threshold, sampleHz, minIntervalMs });

  const header = useMemo(() => (
    <View style={styles.panel}>
      <Text style={styles.h1}>Pothole Detector</Text>
      <Text style={styles.p}>
        Detects bumps using phone accelerometer + gyroscope. Place the device flat and keep the app open while driving.
      </Text>

      <View style={styles.section}>
        <Text style={styles.label}>Sensitivity (threshold): {threshold.toFixed(2)}</Text>
        <Slider
          value={threshold}
          onValueChange={setThreshold}
          minimumValue={1.0}
          maximumValue={8.0}
          step={0.1}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Sample rate: {sampleHz} Hz</Text>
        <Slider
          value={sampleHz}
          onValueChange={(v) => setSampleHz(Math.round(v))}
          minimumValue={10}
          maximumValue={100}
          step={5}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Min gap between events: {(minIntervalMs/1000).toFixed(1)} s</Text>
        <Slider
          value={minIntervalMs}
          onValueChange={(v) => setMinIntervalMs(Math.round(v))}
          minimumValue={400}
          maximumValue={3000}
          step={100}
        />
      </View>

      <Text style={styles.liveScore}>Live score: {det.lastScore.toFixed(2)}</Text>

      <RecordButton
        recording={det.running}
        onPress={() => {
          if (!det.available.accel || !det.available.gyro) {
            Alert.alert('Sensors unavailable', "This device doesn't report accelerometer or gyroscope data.");
            return;
          }
          det.setRunning(!det.running);
        }}
      />

      <View style={styles.rowWrap}>
        <View style={styles.stat}>
          <Text style={styles.statNum}>{det.events.length}</Text>
          <Text style={styles.statLbl}>Events</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statNum}>{det.available.accel ? '✅' : '❌'}</Text>
          <Text style={styles.statLbl}>Accel</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statNum}>{det.available.gyro ? '✅' : '❌'}</Text>
          <Text style={styles.statLbl}>Gyro</Text>
        </View>
      </View>

      <View style={{ height: 8 }} />
      <View style={styles.actions}>
        <Text style={styles.link} onPress={() => det.clear()}>Clear</Text>
        <Text style={styles.link} onPress={async () => exportCsv(det.events)}>Export CSV</Text>
      </View>
    </View>
  ), [threshold, sampleHz, minIntervalMs, det.events.length, det.available, det.running, det.lastScore]);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="auto" />
      <FlatList
        contentContainerStyle={styles.container}
        ListHeaderComponent={header}
        data={det.events}
        keyExtractor={(e) => e.id}
        renderItem={({ item }) => <EventItem e={item} />}
      />
      <View style={styles.footer}>
        <Text style={styles.footerText}>⚠️ Use responsibly. Do not interact with the UI while driving.</Text>
      </View>
    </SafeAreaView>
  );
}

async function exportCsv(events) {
  if (!events.length) {
    Alert.alert('Nothing to export', 'No detections yet.');
    return;
  }
  const header = 'timestamp,iso,accelHP,gyroDelta,score\n';
  const rows = events
    .slice()
    .reverse()
    .map((e) => [e.t, e.iso, e.accelHP.toFixed(6), e.gyroDelta.toFixed(6), e.score.toFixed(6)].join(','))
    .join('\n');
  const csv = header + rows + '\n';
  const fname = `potholes_${Date.now()}.csv`;
  const uri = FileSystem.documentDirectory + fname;
  await FileSystem.writeAsStringAsync(uri, csv, { encoding: FileSystem.EncodingType.UTF8 });
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, { mimeType: 'text/csv' });
  } else {
    Alert.alert('Saved', `CSV saved to app documents:\n${uri}`);
  }
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f9fafb' },
  container: { padding: 16, paddingBottom: 60 },
  panel: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#eee',
    marginBottom: 14,
  },
  h1: { fontSize: 22, fontWeight: '800', marginBottom: 6 },
  p: { color: '#444' },
  section: { marginTop: 12 },
  label: { fontWeight: '700', marginBottom: 6 },
  liveScore: { marginTop: 8, fontSize: 16, fontWeight: '700' },
  rowWrap: { flexDirection: 'row', gap: 14, marginTop: 8 },
  stat: {
    flex: 1,
    backgroundColor: '#f4f4f5',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  statNum: { fontSize: 18, fontWeight: '800' },
  statLbl: { color: '#555', marginTop: 4 },
  actions: { flexDirection: 'row', justifyContent: 'space-between' },
  link: { color: '#0a7ea4', fontWeight: '700' },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 10, backgroundColor: 'rgba(0,0,0,0.05)' },
  footerText: { textAlign: 'center', fontSize: 12, color: '#333' },
});
