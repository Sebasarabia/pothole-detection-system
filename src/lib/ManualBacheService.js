// lib/ManualBacheService.js
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Alert } from 'react-native';

export async function registrarBacheManual(onSave) {
  // Pedir permiso cámara
  const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
  if (cameraStatus !== 'granted') {
    Alert.alert('Permiso denegado', 'Se necesita acceso a la cámara para registrar un bache.');
    return;
  }

  // Pedir permiso ubicación
  const { status: locationStatus } = await Location.requestForegroundPermissionsAsync();
  if (locationStatus !== 'granted') {
    Alert.alert('Permiso denegado', 'Se necesita acceso a tu ubicación para registrar un bache.');
    return;
  }

  // Abrir cámara y tomar foto
  const photo = await ImagePicker.launchCameraAsync({
    allowsEditing: true,
    quality: 0.7,
    base64: true,
  });

  // Handle both pre and post v14 return shapes
  if (photo.cancelled || photo.canceled) return;
  const asset = Array.isArray(photo.assets) && photo.assets.length ? photo.assets[0] : photo;
  const photoUri = asset?.uri;
  const photoBase64 = asset?.base64;

  // Obtener ubicación
  const loc = await Location.getCurrentPositionAsync({});
  const coords = loc.coords;

  // Preguntar severidad
  Alert.alert(
    'Selecciona severidad',
    '¿Qué tan severo es el bache?',
    [
      { text: 'Leve', onPress: () => onSave('Leve', photoUri, coords, photoBase64) },
      { text: 'Media', onPress: () => onSave('Media', photoUri, coords, photoBase64) },
      { text: 'Severa', onPress: () => onSave('Severa', photoUri, coords, photoBase64) },
      { text: 'Cancelar', style: 'cancel' },
    ],
    { cancelable: true }
  );
}
