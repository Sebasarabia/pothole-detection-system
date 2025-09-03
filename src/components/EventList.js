import React, { useRef } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Animated, Pressable } from 'react-native';

export default function EventList({ events, onClear, colors }) {
  const styles = getStyles(colors);
  const formatTime = (ts) => new Date(ts).toLocaleString();
  const ClearButton = ({ onPress, children }) => {
    const scale = useRef(new Animated.Value(1)).current;
    const onIn = () => Animated.spring(scale, { toValue: 0.96, useNativeDriver: true, speed: 18, bounciness: 0 }).start();
    const onOut = () => Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 18, bounciness: 6 }).start();
    return (
      <Pressable onPress={onPress} onPressIn={onIn} onPressOut={onOut}>
        <Animated.View style={{ transform: [{ scale }] }}>
          {children}
        </Animated.View>
      </Pressable>
    );
  };
  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Pothole detected</Text>
      <Text style={styles.cardLine}>Time: {formatTime(item.ts)}</Text>
      <Text style={styles.cardLine}>Coords: {item.lat?.toFixed(6) ?? '—'}, {item.lon?.toFixed(6) ?? '—'}</Text>
      <Text style={styles.cardLine}>Intensity (Δ): {item.delta}</Text>
      <Text style={styles.cardLine}>Gyro |ω|: {item.mag} rad/s</Text>
      {item.jerk != null && (
        <Text style={styles.cardLine}>Abruptness (|dω/dt|): {item.jerk} rad/s²</Text>
      )}
      {item.speedKmh != null && (
        <Text style={styles.cardLine}>Speed: {item.speedKmh} km/h</Text>
      )}
    </View>
  );

  return (
    <>
      <View style={styles.listHeader}>
        <Text style={styles.listHeaderText}>Detections ({events.length})</Text>
        <ClearButton onPress={onClear}>
          <Text style={styles.clear}>Clear</Text>
        </ClearButton>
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

function getStyles(colors) {
  const c = colors || {
    text: 'white',
    textMuted: '#cdd6e5',
    border: '#243249',
    card: '#121a2b',
  };
  return StyleSheet.create({
    listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 10 },
    listHeaderText: { color: c.text, fontWeight: '700' },
    clear: { color: '#ff6b6b' },
    card: { backgroundColor: c.card, borderRadius: 12, padding: 12, marginTop: 10, borderWidth: 1, borderColor: c.border },
    cardTitle: { color: c.text, fontWeight: '700', marginBottom: 6 },
    cardLine: { color: c.textMuted, marginTop: 2 },
  });
}
