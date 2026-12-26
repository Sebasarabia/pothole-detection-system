import { StyleSheet, Text, View } from 'react-native';
import { eventColor } from '../lib/severity';

export default function EventList({ theme, events }) {
  const { styles } = theme;
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Últimos registros</Text>
      {events.length === 0 && <Text style={styles.muted}>Todavía no hay registros.</Text>}
      {events.map((event) => (
        <View key={event.id} style={[local.item, { borderLeftColor: eventColor(event) }]}>
          <Text style={styles.choiceText}>
            {event.severity ? `Bache: ${event.severity}` : 'Bache detectado'}
            {event.manual ? ' (manual)' : ' (automático)'}
          </Text>
          <Text style={styles.muted}>{new Date(event.ts).toLocaleString()}</Text>
          <Text style={styles.muted}>
            {event.lat.toFixed(5)}, {event.lon.toFixed(5)}
            {event.speedKmh != null && ` · ${event.speedKmh} km/h`}
          </Text>
        </View>
      ))}
    </View>
  );
}

const local = StyleSheet.create({
  item: { borderLeftWidth: 5, paddingLeft: 10, marginTop: 12 },
});
