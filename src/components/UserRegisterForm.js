import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Pressable } from 'react-native';
import { createUser } from '../lib/backendClient';

export default function UserRegisterForm({ colors }) {
  const styles = getStyles(colors);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState(null); // { type: 'ok'|'err', msg }
  const [busy, setBusy] = useState(false);

  const onSubmit = async () => {
    setStatus(null);
    if (!email || !email.includes('@')) { setStatus({ type: 'err', msg: 'Email inválido' }); return; }
    if (!password || password.length < 8) { setStatus({ type: 'err', msg: 'La contraseña debe tener 8+ caracteres' }); return; }
    setBusy(true);
    try {
      const res = await createUser({ email, password, name });
      setStatus({ type: 'ok', msg: `Cuenta creada para ${res?.email || email}` });
      setEmail(''); setName(''); setPassword('');
    } catch (e) {
      setStatus({ type: 'err', msg: e?.message || 'Error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Crear cuenta</Text>
      <Text style={styles.label}>Email</Text>
      <TextInput style={styles.input} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" placeholder="usuario@correo.com" placeholderTextColor={styles.placeholderColor.color} />
      <Text style={styles.label}>Nombre (opcional)</Text>
      <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Tu nombre" placeholderTextColor={styles.placeholderColor.color} />
      <Text style={styles.label}>Contraseña</Text>
      <TextInput style={styles.input} value={password} onChangeText={setPassword} placeholder="********" placeholderTextColor={styles.placeholderColor.color} secureTextEntry />
      <Pressable onPress={onSubmit} disabled={busy} style={[styles.btn, busy && styles.btnDisabled]}>
        <Text style={styles.btnText}>{busy ? 'Enviando…' : 'Crear cuenta'}</Text>
      </Pressable>
      {status && (
        <Text style={[styles.status, status.type === 'ok' ? styles.ok : styles.err]}>{status.msg}</Text>
      )}
    </View>
  );
}

function getStyles(colors) {
  const c = colors || { text: '#111', textMuted: '#666', card: '#fff', border: '#ddd', accent: '#2563eb', danger: '#dc2626', success: '#16a34a' };
  return StyleSheet.create({
    card: { borderWidth: 1, borderColor: c.border, borderRadius: 14, padding: 12, backgroundColor: c.card },
    title: { color: c.text, fontWeight: '800', marginBottom: 8 },
    label: { color: c.text, marginTop: 8, marginBottom: 4, fontWeight: '700' },
    input: { borderWidth: 1, borderColor: c.border, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12, color: c.text },
    placeholderColor: { color: colors?.textMuted || '#888' },
    btn: { backgroundColor: c.accent, borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 12 },
    btnDisabled: { opacity: 0.6 },
    btnText: { color: '#fff', fontWeight: '700' },
    status: { marginTop: 10 },
    ok: { color: c.success },
    err: { color: c.danger },
  });
}

