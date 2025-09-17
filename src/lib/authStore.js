// Auth token persistence with cross-platform storage
import storage from './storage';

const KEY = 'auth_token';

export async function loadToken() {
  try { return await storage.getItem(KEY); } catch (_) { return null; }
}

export async function saveToken(token) {
  try {
    if (token) await storage.setItem(KEY, token);
    else await storage.removeItem(KEY);
  } catch (_) {}
}

export async function clearToken() { await saveToken(null); }

