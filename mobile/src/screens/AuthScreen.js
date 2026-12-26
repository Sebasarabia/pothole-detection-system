import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { Button, Choice } from '../components/Buttons';
import { createUser, login } from '../lib/apiClient';

export default function AuthScreen({ theme, onLoggedIn }) {
  const { styles, colors } = theme;
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isNew = mode === 'register';

  const submit = async () => {
    setError('');
    setBusy(true);
    try {
      const account = { email: email.trim(), password };
      if (isNew) await createUser({ ...account, name: name.trim() });
      await onLoggedIn(await login(account));
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.padded} keyboardShouldPersistTaps="handled">
      <View style={[styles.row, { marginBottom: 16 }]}>
        <Choice theme={theme} title="Ingresar" selected={!isNew} onPress={() => setMode('login')} />
        <Choice
          theme={theme}
          title="Crear cuenta"
          selected={isNew}
          onPress={() => setMode('register')}
        />
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>Email</Text>
        <TextInput
          accessibilityLabel="Email"
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          placeholder="usuario@example.com"
          placeholderTextColor={colors.textMuted}
        />
        {isNew && (
          <>
            <Text style={styles.label}>Nombre (opcional)</Text>
            <TextInput
              accessibilityLabel="Nombre"
              style={styles.input}
              value={name}
              onChangeText={setName}
              autoComplete="name"
              maxLength={100}
            />
          </>
        )}
        <Text style={styles.label}>Contraseña</Text>
        <TextInput
          accessibilityLabel="Contraseña"
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          autoComplete={isNew ? 'new-password' : 'current-password'}
          autoCapitalize="none"
          maxLength={128}
          secureTextEntry
        />
        {isNew && (
          <Text style={styles.muted}>
            Usa 15 caracteres o más. Una frase de varias palabras es fácil de recordar.
          </Text>
        )}
        <Button
          theme={theme}
          title={busy ? 'Un momento…' : isNew ? 'Crear cuenta' : 'Ingresar'}
          disabled={busy || !email.trim() || !password}
          onPress={submit}
        />
        {error !== '' && (
          <Text accessibilityLiveRegion="polite" style={styles.error}>
            {error}
          </Text>
        )}
      </View>
    </ScrollView>
  );
}
