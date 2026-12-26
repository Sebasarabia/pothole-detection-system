import { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput } from 'react-native';
import { Button } from '../components/Buttons';
import { getApiBase, setApiBase, setAuthToken } from '../lib/apiClient';

export default function ConnectionScreen({ theme, checking, onRetry }) {
  const { styles, colors } = theme;
  const [address, setAddress] = useState(getApiBase);

  if (checking) {
    return (
      <ScrollView contentContainerStyle={styles.centered}>
        <ActivityIndicator color={colors.accent} />
        <Text style={styles.muted}>Conectando…</Text>
      </ScrollView>
    );
  }
  return (
    <ScrollView contentContainerStyle={styles.centered}>
      <Text style={styles.title}>No se pudo conectar con el servidor</Text>
      {/* Only in development builds: a released app must not be pointed at another server. */}
      {__DEV__ && (
        <TextInput
          accessibilityLabel="Dirección del servidor"
          style={[styles.input, { alignSelf: 'stretch' }]}
          value={address}
          onChangeText={setAddress}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
      )}
      <Button
        theme={theme}
        title="Reintentar"
        onPress={() => {
          if (__DEV__) {
            setAuthToken(null); // loaded again only if it belongs to this server
            setApiBase(address);
          }
          onRetry();
        }}
      />
    </ScrollView>
  );
}
