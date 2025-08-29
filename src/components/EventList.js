import React from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity } from 'react-native';

export default function EventList({ events, onClear }) {
  const formatTime = (ts) => new Date(ts).toLocaleString();
  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Pothole detected</Text>
      <Text style={styles.cardLine}>Time: {formatTime(item.ts)}</Text>
      <Text style={styles.cardLine}>Coords: {item.lat?.toFixed(6) ?? '—'}, {item.lon?.toFixed(6) ?? '—'}</Text>
      <Text style={styles.cardLine}>Intensity (Δ): {item.delta}</Text>
      <Text style={styles.cardLine}>Gyro |ω|: {item.mag} rad/s</Text>
    </View>
  );

  return (
    <>
      <View style={styles.listHeader}>
        <Text style={styles.listHeaderText}>Detections ({events.length})</Text>
        <TouchableOpacity onPress={onClear}>
          <Text style={styles.clear}>Clear</Text>
        </TouchableOpacity>
      </View>
      <FlatList
        data={events}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 10 },
  listHeaderText: { color: 'white', fontWeight: '700' },
  clear: { color: '#ffb8b8' },
  card: { backgroundColor: '#121a2b', borderRadius: 12, padding: 12, marginTop: 10, borderWidth: 1, borderColor: '#243249' },
  cardTitle: { color: 'white', fontWeight: '700', marginBottom: 6 },
  cardLine: { color: '#cdd6e5', marginTop: 2 },
});