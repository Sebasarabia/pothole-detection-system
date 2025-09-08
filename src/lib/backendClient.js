// Minimal backend client for the PHP API
// Reads base URL from Expo extra or EXPO_PUBLIC_API_BASE

import { Platform } from 'react-native';

export const API_BASE = (typeof process !== 'undefined' && process.env && process.env.EXPO_PUBLIC_API_BASE)
  ? process.env.EXPO_PUBLIC_API_BASE
  : 'https://pothole-gyro.wuaze.com';

function url(path) {
  return `${API_BASE.replace(/\/$/, '')}${path.startsWith('/') ? '' : '/'}${path}`;
}

let AUTH_TOKEN = null;
export function setAuthToken(token) { AUTH_TOKEN = token || null; }
export function getAuthToken() { return AUTH_TOKEN; }

async function postJson(path, body, headers = {}) {
  const res = await fetch(url(path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(AUTH_TOKEN ? { Authorization: `Bearer ${AUTH_TOKEN}` } : {}), ...headers },
    body: JSON.stringify(body),
  });
  const txt = await res.text();
  let json = null;
  try { json = txt ? JSON.parse(txt) : null; } catch {}
  if (!res.ok) {
    const msg = (json && json.error) ? json.error : `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return json;
}

async function getJson(path) {
  const res = await fetch(url(path), { headers: AUTH_TOKEN ? { Authorization: `Bearer ${AUTH_TOKEN}` } : undefined });
  const txt = await res.text();
  let json = null;
  try { json = txt ? JSON.parse(txt) : null; } catch {}
  if (!res.ok) {
    const msg = (json && json.error) ? json.error : `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return json;
}

export async function health() {
  try {
    const h = await getJson('/api/health');
    return h;
  } catch (e) {
    throw e;
  }
}

export async function submitAutoEvent(evt) {
  // evt: { ts, lat, lon, delta, mag, jerk, speedKmh }
  if (!evt || typeof evt.lat !== 'number' || typeof evt.lon !== 'number') return;
  const payload = {
    type: 'auto',
    lat: evt.lat,
    lon: evt.lon,
    ts: evt.ts,
    delta: evt.delta,
    mag: evt.mag,
    jerk: evt.jerk,
    speedKmh: evt.speedKmh,
    platform: Platform.OS,
  };
  try {
    await postJson('/api/events', payload);
  } catch (e) {
    // Swallow in UI; optionally log
    console.log('submitAutoEvent failed:', e?.message || e);
  }
}

export async function submitManualEvent({ severity, photoBase64, coords, ts }) {
  if (!coords || typeof coords.latitude !== 'number' || typeof coords.longitude !== 'number') return;
  const payload = {
    type: 'manual',
    severity: severity || null,
    lat: coords.latitude,
    lon: coords.longitude,
    ts: ts || Date.now(),
    platform: Platform.OS,
  };
  if (photoBase64 && typeof photoBase64 === 'string' && photoBase64.length > 64) {
    payload.image_base64 = photoBase64;
    payload.image_mime = 'image/jpeg';
  }
  try {
    await postJson('/api/events', payload);
  } catch (e) {
    console.log('submitManualEvent failed:', e?.message || e);
  }
}

export async function fetchEvents({ limit = 50 } = {}) {
  try {
    const q = typeof limit === 'number' ? `?limit=${Math.max(1, Math.min(500, Math.floor(limit)))}` : '';
    const data = await getJson('/api/events' + q);
    return Array.isArray(data?.items) ? data.items : [];
  } catch (e) {
    console.log('fetchEvents failed:', e?.message || e);
    return [];
  }
}

export async function createUser({ email, password, name }) {
  if (typeof email !== 'string' || !email.includes('@')) throw new Error('Invalid email');
  if (typeof password !== 'string' || password.length < 8) throw new Error('Password too short');
  const payload = { email: email.trim().toLowerCase(), password, name: name ? String(name).trim() : null };
  return await postJson('/api/users', payload);
}

export async function login({ email, password }) {
  const res = await postJson('/api/login', { email: String(email).trim().toLowerCase(), password: String(password) });
  if (res && res.token) setAuthToken(res.token);
  return res;
}

export async function me() {
  return await getJson('/api/me');
}
