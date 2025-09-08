// Minimal auth token persistence using expo-secure-store when available
let memToken = null;
let hasSecureStore = false;
let SecureStore = null;
try {
  SecureStore = require('expo-secure-store');
  hasSecureStore = !!SecureStore && typeof SecureStore.setItemAsync === 'function';
} catch (_) {}

const KEY = 'auth_token';

export async function loadToken() {
  if (hasSecureStore) {
    try { return await SecureStore.getItemAsync(KEY); } catch (_) { return null; }
  }
  return memToken;
}

export async function saveToken(token) {
  memToken = token || null;
  if (hasSecureStore) {
    try { if (token) await SecureStore.setItemAsync(KEY, token); else await SecureStore.deleteItemAsync(KEY); } catch (_) {}
  }
}

export async function clearToken() { await saveToken(null); }

