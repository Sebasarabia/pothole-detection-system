import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Alert, Image, ScrollView, Text, View } from 'react-native';
import { Button, Choice } from '../components/Buttons';
import { submitManualEvent } from '../lib/apiClient';
import { getCurrentCoords } from '../lib/LocationService';
import { awardEvent, XpEvent } from '../lib/progressStore';
import { SEVERITIES, SEVERITY_COLORS } from '../lib/severity';

const PHOTO_WIDTH = 1280;

async function shrink({ uri, width }) {
  const context = ImageManipulator.manipulate(uri);
  if (width > PHOTO_WIDTH) context.resize({ width: PHOTO_WIDTH });
  const image = await context.renderAsync();
  return image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
}

export default function ReportScreen({ theme, onReported }) {
  const { styles } = theme;
  const [severity, setSeverity] = useState(null);
  const [report, setReport] = useState(null); // { uri, base64, coords, ts }
  const [busy, setBusy] = useState(false);

  const takePhoto = async () => {
    setBusy(true);
    try {
      const { granted } = await ImagePicker.requestCameraPermissionsAsync();
      if (!granted) {
        Alert.alert('Falta permiso', 'Permite el uso de la cámara para reportar un bache.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 });
      if (result.canceled) return;
      // The position is taken with the photo, not when the form is sent.
      const ts = Date.now();
      const coords = await getCurrentCoords();
      if (!coords) {
        Alert.alert('Falta tu ubicación', 'Activa la ubicación y vuelve a tomar la foto.');
        return;
      }
      const photo = await shrink(result.assets[0]);
      setReport({ uri: photo.uri, base64: photo.base64, coords, ts });
    } catch {
      Alert.alert('Error', 'No se pudo tomar la foto.');
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    setBusy(true);
    try {
      const event = await submitManualEvent({
        severity,
        photoBase64: report.base64,
        coords: report.coords,
        ts: report.ts,
      });
      await awardEvent(
        severity === 'Severa' ? XpEvent.ManualSevereApproved : XpEvent.ManualApproved,
      );
      setSeverity(null);
      setReport(null);
      onReported(event);
      Alert.alert('¡Gracias!', 'Tu reporte ya está en el mapa.');
    } catch (e) {
      Alert.alert('No se envió', e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.padded}>
      <View style={styles.card}>
        <Text style={styles.title}>Reportar un bache</Text>
        <Text style={styles.muted}>Hazlo solo si estás a salvo y no estás manejando.</Text>
        <Text style={styles.label}>Severidad</Text>
        <View style={styles.row} accessibilityRole="radiogroup">
          {SEVERITIES.map((option) => (
            <Choice
              key={option}
              theme={theme}
              title={option}
              color={SEVERITY_COLORS[option]}
              selected={severity === option}
              onPress={() => setSeverity(option)}
            />
          ))}
        </View>
        <Text style={styles.label}>Foto</Text>
        {report && (
          <>
            <Image
              accessibilityLabel="Foto del bache"
              source={{ uri: report.uri }}
              style={{ height: 180, borderRadius: 10 }}
            />
            <Text style={styles.muted}>
              {report.coords.latitude.toFixed(5)}, {report.coords.longitude.toFixed(5)}
            </Text>
          </>
        )}
        <Button
          theme={theme}
          title={report ? 'Repetir foto' : 'Tomar foto'}
          disabled={busy}
          onPress={takePhoto}
        />
        <Button
          theme={theme}
          title={busy ? 'Un momento…' : 'Enviar'}
          color={theme.colors.success}
          disabled={busy || !severity || !report}
          onPress={submit}
        />
      </View>
    </ScrollView>
  );
}
