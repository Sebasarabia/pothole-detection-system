import React, { useState } from "react";
import { View, Text, StyleSheet, Image, Pressable, Alert } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { getAuthToken, getDeviceId } from "../lib/backendClient";

// 👉 Usa la URL de ngrok en HTTPS
const PYTHON_API = "https://712f4f3ce4c2.ngrok-free.app"; // reemplaza por tu URL actual de ngrok

export default function ManualRegisterForm({ colors, userCoords, onSubmit, onApproved }) {
  const styles = getStyles(colors);
  const [severity, setSeverity] = useState(null);
  const [photo, setPhoto] = useState(null); // { uri, base64 }
  const [busy, setBusy] = useState(false);
  const canSubmit = !!userCoords && !!severity && !!photo?.base64 && !busy;

  const takePhoto = async () => {
    setBusy(true);
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== "granted") {
        setBusy(false);
        return;
      }
      const res = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.7,
        base64: true,
      });
      if (res.canceled || res.cancelled) {
        setBusy(false);
        return;
      }
      const asset = Array.isArray(res.assets) && res.assets[0] ? res.assets[0] : res;
      setPhoto({ uri: asset?.uri, base64: asset?.base64 });
    } finally {
      setBusy(false);
    }
  };

  // 👉 Test simple (GET) para confirmar que la app llega al backend
  const testBackend = async () => {
    try {
      const res = await fetch(`${PYTHON_API}/`);
      const data = await res.json();
      console.log("Respuesta GET /:", data);
    } catch (err) {
      console.error("Error GET al backend Python:", err);
    }
  };

  const checkWithPython = async () => {
    try {
      const formData = new FormData();
      formData.append("file", {
        uri: photo.uri,
        name: "bache.jpg",
        type: "image/jpeg",
      });
      
      // Add additional data for database insertion
      if (severity) formData.append("severity", severity);
      if (userCoords) {
        formData.append("lat", userCoords.latitude.toString());
        formData.append("lon", userCoords.longitude.toString());
      }
      
      // Add device and auth info
      const deviceId = await getDeviceId();
      const authToken = getAuthToken();
      if (deviceId) formData.append("device_id", deviceId);
      formData.append("platform", "react-native");
      if (authToken) formData.append("auth_token", authToken);

      console.log("📡 Llamando a:", `${PYTHON_API}/predict/`);

      const res = await fetch(`${PYTHON_API}/predict/`, {
        method: "POST",
        body: formData, // NO agregar Content-Type manualmente
      });

      return await res.json();
    } catch (err) {
      console.error("Error llamando al backend Python:", err);
      return null;
    }
  };

  const submit = async () => {
    if (!canSubmit) return;
    setBusy(true);
    try {
      // 1) Verificar conexión básica
      await testBackend();

      // 2) Verificar con Python
      const result = await checkWithPython();
      if (!result) {
        Alert.alert("Error", "No se pudo verificar la imagen.");
        return;
      }

      if (!result.es_bache) {
        Alert.alert("No es un bache", `La foto no cumple (dist=${result.distancia.toFixed(3)})`);
        return;
      }

      // Check if Python backend already inserted the data
      if (result.inserted_to_db) {
        // Data was already inserted by Python backend
        try { onApproved && onApproved({ severity, approvedByPython: true, insertedToDb: true }); } catch (_) {}
        setSeverity(null);
        setPhoto(null);
        Alert.alert("Éxito", "Reporte enviado con éxito 🚀 (Insertado por Python backend)");
        return;
      } else if (result.db_error) {
        // Python backend tried to insert but failed, fall back to frontend insertion
        console.log("Python backend insertion failed:", result.db_error);
      }

      // 3) Si es bache → enviar a tu backend PHP (fallback)
      await onSubmit?.({
        severity,
        photoBase64: photo.base64,
        coords: userCoords,
        ts: Date.now(),
      });
      try { onApproved && onApproved({ severity, approvedByPython: true, insertedToDb: false }); } catch (_) {}

      // Reset para nuevo registro
      setSeverity(null);
      setPhoto(null);
      Alert.alert("Éxito", "Reporte enviado con éxito 🚀");

    } finally {
      setBusy(false);
    }
  };

  const Chip = ({ label, color }) => (
    <Pressable
      onPress={() => setSeverity(label)}
      style={[
        styles.chip,
        severity === label && { backgroundColor: color, borderColor: color },
      ]}
    >
      <Text
        style={[
          styles.chipText,
          severity === label && { color: "#fff", fontWeight: "700" },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Registrar bache manual</Text>
      <Text style={styles.muted}>
        Ubicación:{" "}
        {userCoords
          ? `${userCoords.latitude.toFixed(5)}, ${userCoords.longitude.toFixed(5)}`
          : "—"}
      </Text>

      <Text style={[styles.label, { marginTop: 10 }]}>Severidad</Text>
      <View style={styles.row}>
        <Chip label="Leve" color="#10b981" />
        <Chip label="Media" color="#f59e0b" />
        <Chip label="Severa" color="#ef4444" />
      </View>

      <Text style={[styles.label, { marginTop: 10 }]}>Foto</Text>
      {photo?.uri ? (
        <View style={styles.photoRow}>
          <Image source={{ uri: photo.uri }} style={styles.photo} />
          <Pressable
            onPress={takePhoto}
            style={[styles.btnSecondary, { marginLeft: 10 }]}
          >
            <Text style={styles.btnSecondaryText}>Repetir</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable
          onPress={takePhoto}
          disabled={busy}
          style={[styles.btnPrimary, busy && styles.btnDisabled]}
        >
          <Text style={styles.btnPrimaryText}>
            {busy ? "Abriendo cámara…" : "Tomar foto"}
          </Text>
        </Pressable>
      )}

      <Pressable
        onPress={submit}
        disabled={!canSubmit}
        style={[
          styles.btnPrimary,
          { marginTop: 12 },
          !canSubmit && styles.btnDisabled,
        ]}
      >
        <Text style={styles.btnPrimaryText}>
          {busy ? "Enviando…" : "Enviar registro"}
        </Text>
      </Pressable>
    </View>
  );
}

function getStyles(colors) {
  const c = colors || {
    text: "#111",
    textMuted: "#666",
    card: "#fff",
    border: "#ddd",
    accent: "#2563eb",
    danger: "#dc2626",
    success: "#16a34a",
  };
  return StyleSheet.create({
    card: {
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 14,
      padding: 12,
      backgroundColor: c.card,
    },
    title: { color: c.text, fontWeight: "800", fontSize: 16 },
    muted: { color: c.textMuted, marginTop: 4, fontSize: 13 },
    label: { color: c.text, fontWeight: "700" },
    row: { flexDirection: "row", gap: 8, marginTop: 6 },
    chip: {
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: c.border,
    },
    chipText: { color: c.text, fontWeight: "600" },
    photoRow: { flexDirection: "row", alignItems: "center", marginTop: 6 },
    photo: {
      width: 120,
      height: 90,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: c.border,
    },
    btnPrimary: {
      backgroundColor: c.accent,
      borderRadius: 12,
      paddingVertical: 12,
      alignItems: "center",
      marginTop: 6,
    },
    btnPrimaryText: { color: "#fff", fontWeight: "700" },
    btnSecondary: {
      backgroundColor: "transparent",
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 12,
      paddingVertical: 10,
      paddingHorizontal: 12,
      alignItems: "center",
    },
    btnSecondaryText: { color: c.text },
    btnDisabled: { opacity: 0.6 },
  });
}
