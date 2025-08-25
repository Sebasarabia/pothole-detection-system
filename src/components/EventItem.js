import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function EventItem({ e }) {
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.title}>Pothole</Text>
        <Text style={styles.badge}>Score {e.score.toFixed(2)}</Text>
      </View>
      <Text style={styles.meta}>{e.iso}</Text>
      <Text style={styles.meta}>
        Accel HP: {e.accelHP.toFixed(3)} • Gyro Δ: {e.gyroDelta.toFixed(3)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#eee',
    marginBottom: 10,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 16, fontWeight: '700' },
  badge: { fontSize: 12, fontWeight: '700', backgroundColor: '#f0f0f0', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  meta: { fontSize: 12, color: '#555', marginTop: 4 },
});
