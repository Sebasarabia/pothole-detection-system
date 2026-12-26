import { getApiBase } from './apiClient';
import storage from './storage';

const KEY = 'auth_token';

// Saved with the server address, so a token is never sent to a different server.
export const saveToken = (token) =>
  storage.setItem(KEY, JSON.stringify({ token, server: getApiBase() }));

export async function loadToken() {
  try {
    const { token, server } = JSON.parse(await storage.getItem(KEY));
    return server === getApiBase() ? token : null;
  } catch {
    return null; // nothing saved, or saved by an old version
  }
}

export const clearToken = () => storage.removeItem(KEY);
