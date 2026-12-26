import { ScrollView, Text, View } from 'react-native';
import { Button, Choice } from '../components/Buttons';
import EventList from '../components/EventList';
import RewardsPanel from '../components/RewardsPanel';

export default function SettingsScreen({
  theme,
  themeMode,
  onThemeChange,
  detection,
  user,
  onLogout,
  events,
}) {
  const { styles, colors } = theme;
  return (
    <ScrollView contentContainerStyle={styles.padded}>
      <View style={styles.card}>
        <Text style={styles.title}>Detección automática</Text>
        <Text style={styles.muted}>
          Fija el teléfono en el vehículo y pulsa Iniciar antes de manejar. Velocidad:{' '}
          {(detection.speedMps * 3.6).toFixed(1)} km/h
        </Text>
        <Button
          theme={theme}
          title={detection.running ? 'Detener' : 'Iniciar'}
          color={detection.running ? colors.danger : colors.success}
          onPress={detection.running ? detection.stop : detection.start}
        />
      </View>
      <RewardsPanel theme={theme} />
      <View style={styles.card}>
        <Text style={styles.title}>Cuenta</Text>
        <Text style={styles.muted}>{user.name || user.email}</Text>
        <Button theme={theme} title="Cerrar sesión" color={colors.danger} onPress={onLogout} />
      </View>
      <View style={styles.card}>
        <Text style={styles.title}>Tema</Text>
        <View style={styles.row} accessibilityRole="radiogroup">
          <Choice
            theme={theme}
            title="Claro"
            selected={themeMode === 'light'}
            onPress={() => onThemeChange('light')}
          />
          <Choice
            theme={theme}
            title="Oscuro"
            selected={themeMode === 'dark'}
            onPress={() => onThemeChange('dark')}
          />
        </View>
      </View>
      <EventList theme={theme} events={events.slice(0, 20)} />
    </ScrollView>
  );
}
