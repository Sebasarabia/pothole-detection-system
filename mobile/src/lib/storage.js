// Encrypted by the phone (iOS Keychain, Android Keystore). If that fails, values stay in
// memory until the app closes. They are never written to unprotected storage.
import * as SecureStore from 'expo-secure-store';

const memory = new Map();
const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

const storage = {
  async getItem(key) {
    if (memory.has(key)) return memory.get(key);
    try {
      return await SecureStore.getItemAsync(key, options);
    } catch {
      return null;
    }
  },
  async setItem(key, value) {
    try {
      await SecureStore.setItemAsync(key, value, options);
      memory.delete(key);
    } catch {
      memory.set(key, value);
    }
  },
  async removeItem(key) {
    memory.delete(key);
    try {
      await SecureStore.deleteItemAsync(key, options);
    } catch {
      // nothing stored
    }
  },
};

export default storage;
