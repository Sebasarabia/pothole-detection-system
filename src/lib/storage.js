// Cross-platform storage with fallbacks: SecureStore -> localStorage -> memory
let SecureStore = null;
let hasSecureStore = false;
try {
  SecureStore = require('expo-secure-store');
  hasSecureStore = !!SecureStore && typeof SecureStore.setItemAsync === 'function';
} catch (_) {}

const mem = new Map();

const storage = {
  async getItem(key) {
    if (!key) return null;
    if (hasSecureStore) {
      try { return await SecureStore.getItemAsync(key); } catch (_) { return null; }
    }
    if (typeof window !== 'undefined' && window.localStorage) {
      try { return window.localStorage.getItem(key); } catch (_) { return null; }
    }
    return mem.get(key) || null;
  },
  async setItem(key, value) {
    if (!key) return;
    if (hasSecureStore) {
      try { await SecureStore.setItemAsync(key, String(value)); return; } catch (_) {}
    }
    if (typeof window !== 'undefined' && window.localStorage) {
      try { window.localStorage.setItem(key, String(value)); return; } catch (_) {}
    }
    mem.set(key, String(value));
  },
  async removeItem(key) {
    if (!key) return;
    if (hasSecureStore) {
      try { await SecureStore.deleteItemAsync(key); return; } catch (_) {}
    }
    if (typeof window !== 'undefined' && window.localStorage) {
      try { window.localStorage.removeItem(key); return; } catch (_) {}
    }
    mem.delete(key);
  }
};

export default storage;


