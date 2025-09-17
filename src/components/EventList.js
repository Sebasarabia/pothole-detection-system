import React, { useRef } from 'react';
import { View, Text, FlatList, StyleSheet, Animated, Pressable } from 'react-native';

export default function EventList({ events, onClear, colors, useVirtualized = true }) {
  const styles = getStyles(colors);

  const formatTime = (ts) => new Date(ts).toLocaleString();

  // Botón de Clear animado
  const ClearButton = ({ onPress, children }) => {
    const scale = useRef(new Animated.Value(1)).current;
    const onIn = () =>
      Animated.spring(scale, { toValue: 0.96, useNativeDriver: true, speed: 18, bounciness: 0 }).start();
    const onOut = () =>
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 18, bounciness: 6 }).start();

    return (
      <Pressable onPress={onPress} onPressIn={onIn} onPressOut={onOut}>
        <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>
      </Pressable>
    );
  };

  const renderItem = ({ item }) => (
    <View
      style={[
        styles.card,
        {
          borderLeftWidth: 6,
          borderLeftColor: item.color || '#999999', // color según severidad
        },
      ]}
    >
      <Text style={styles.cardTitle}>Bache detectado</Text>
      <Text style={styles.cardLine}>Hora: {formatTime(item.ts)}</Text>
      <Text style={styles.cardLine}>
        Coords: {item.lat?.toFixed(6) ?? '—'}, {item.lon?.toFixed(6) ?? '—'}
      </Text>

      {item.severity && (
        <Text style={[styles.cardLine, { color: item.color, fontWeight: '700' }]}>
          Severidad: {item.severity} {item.manual ? '(Manual)' : '(Automático)'}
        </Text>
      )}

      {item.delta != null && <Text style={styles.cardLine}>Intensidad (Δ): {item.delta}</Text>}
      {item.mag != null && <Text style={styles.cardLine}>Gyro |ω|: {item.mag} rad/s</Text>}
      {item.jerk != null && <Text style={styles.cardLine}>Abruptness (|dω/dt|): {item.jerk} rad/s²</Text>}
      {item.speedKmh != null && <Text style={styles.cardLine}>Velocidad: {item.speedKmh} km/h</Text>}
    </View>
  );

  const listBody = useVirtualized ? (
    <FlatList
      data={events}
      keyExtractor={(item) => item.id}
      renderItem={renderItem}
      contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
    />
  ) : (
    <View style={{ paddingHorizontal: 16, paddingBottom: 20 }}>
      {events.map((item) => (
        <React.Fragment key={item.id}>{renderItem({ item })}</React.Fragment>
      ))}
    </View>
  );

  return (
    <>
      <View style={styles.listHeader}>
        <Text style={styles.listHeaderText}>Detecciones ({events.length})</Text>
        <ClearButton onPress={onClear}>
          <Text style={styles.clear}>Limpiar</Text>
        </ClearButton>
      </View>
      {listBody}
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
    card: {
      backgroundColor: c.card,
      borderRadius: 12,
      padding: 12,
      marginTop: 10,
      borderWidth: 1,
      borderColor: c.border,
      overflow: 'hidden',
    },
    cardTitle: { color: c.text, fontWeight: '700', marginBottom: 6 },
    cardLine: { color: c.textMuted, marginTop: 2 },
  });
}
