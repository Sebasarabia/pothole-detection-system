// Minimal backend client for the PHP API
// Reads base URL from Expo extra or EXPO_PUBLIC_API_BASE

import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { clearToken } from './authStore';

const BASE_FROM_ENV = (typeof process !== 'undefined' && process.env && process.env.EXPO_PUBLIC_API_BASE) ? process.env.EXPO_PUBLIC_API_BASE : null;
const BASE_FROM_EXTRA = (Constants?.expoConfig && Constants.expoConfig.extra && Constants.expoConfig.extra.apiBase) ? Constants.expoConfig.extra.apiBase : null;
// Default to MAMP localhost root; override via EXPO_PUBLIC_API_BASE or app.config extra
export const API_BASE = BASE_FROM_ENV || BASE_FROM_EXTRA || 'http://localhost:80/SDBdb/public/index.php';

// TESTING: runtime override support (can be removed later)
let API_BASE_OVERRIDE = null;
export function setApiBaseOverride(url) {
  if (url && typeof url === 'string' && url.trim()) {
    API_BASE_OVERRIDE = url.trim();
  } else {
    API_BASE_OVERRIDE = null;
  }
}
export function getApiBase() {
  return API_BASE_OVERRIDE || API_BASE;
}

// Generate a unique device ID for this device
export async function getDeviceId() {
  try {
    // Try to get a unique device ID
    if (Device.isDevice) {
      const deviceId = await Device.getDeviceIdAsync?.() || Device.osInternalBuildId || Device.osBuildId;
      if (deviceId) return deviceId;
    }
    
    // Fallback to a combination of platform and other identifiers
    const fallbackId = `${Platform.OS}-${Constants.deviceId || Constants.sessionId || 'unknown'}`;
    return fallbackId;
  } catch (e) {
    // Ultimate fallback
    return `${Platform.OS}-${Date.now()}`;
  }
}

function looksLikeInfinityFreeChallenge(text) {
  if (!text || typeof text !== 'string') return false;
  // InfinityFree/ByetHost injects a JS challenge page with these markers
  return text.includes('/aes.js') || text.includes('__test=') || text.includes('This site requires Javascript to work');
}

function makeUrl(base, path) {
  base = base.replace(/\/$/, '');
  let p = path.startsWith('/') ? path : `/${path}`;
  const baseEndsWithApiIndex = /\/api\/index\.php$/i.test(base);
  const baseEndsWithApi = /\/api$/i.test(base);
  // If base doesn't already include /api or /api/index.php, prefix it
  if (!(baseEndsWithApi || baseEndsWithApiIndex)) {
    p = `/api${p}`;
  }
  return `${base}${p}`;
}

function url(path) {
  return makeUrl(getApiBase(), path);
}

let AUTH_TOKEN = null;
export function setAuthToken(token) { AUTH_TOKEN = token || null; }
export function getAuthToken() { return AUTH_TOKEN; }

function buildAuthHeaders(extra = {}) {
  if (AUTH_TOKEN) {
    return {
      Authorization: `Bearer ${AUTH_TOKEN}`,
      'X-Authorization': `Bearer ${AUTH_TOKEN}`,
      'X-Auth-Token': AUTH_TOKEN,
      ...extra,
    };
  }
  return { ...extra };
}

async function postJson(path, body, headers = {}) {
  const primaryUrl = url(path);
  console.log(`POST ${primaryUrl}`);
  let res = await fetch(primaryUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...buildAuthHeaders(), ...headers },
    body: JSON.stringify(body),
  });
  let txt = await res.text();
  // Fallback for environments without rewrites: try /public/index.php and /api/index.php
  if (res.status === 404 || (res.headers.get('Content-Type') || '').includes('text/html')) {
    try {
      const baseNoSlash = getApiBase().replace(/\/$/, '');
      const alt1 = makeUrl(`${baseNoSlash}/public/index.php`, path);
      console.log(`POST (fallback 1) ${alt1}`);
      res = await fetch(alt1, { method: 'POST', headers: { 'Content-Type': 'application/json', ...buildAuthHeaders(), ...headers }, body: JSON.stringify(body) });
      txt = await res.text();
    } catch {}
    if (!res.ok) {
      try {
        const baseNoSlash = getApiBase().replace(/\/$/, '');
        const alt2 = makeUrl(`${baseNoSlash}/api/index.php`, path);
        console.log(`POST (fallback 2) ${alt2}`);
        res = await fetch(alt2, { method: 'POST', headers: { 'Content-Type': 'application/json', ...buildAuthHeaders(), ...headers }, body: JSON.stringify(body) });
        txt = await res.text();
      } catch {}
    }
  }
  let json = null;
  try { json = txt ? JSON.parse(txt) : null; } catch {}
  if (!res.ok) {
    if (res.status === 401) {
      const shouldClear = !(typeof path === 'string' && path.startsWith('events'));
      if (shouldClear) {
        console.log('postJson Unauthorized; clearing token');
        await clearToken();
        setAuthToken(null);
      } else {
        console.log('postJson Unauthorized on events; keeping token');
      }
    }
    const msg = (json && json.error) ? json.error : `HTTP ${res.status}`;
    throw new Error(msg);
  }
  if (json == null) {
    if (looksLikeInfinityFreeChallenge(txt)) {
      throw new Error('Blocked by hosting security (InfinityFree). Unlock domain, then retry.');
    }
    throw new Error('Invalid JSON from server');
  }
  return json;
}

async function getJson(path) {
  const primaryUrl = url(path);
  console.log(`GET ${primaryUrl}`);
  let res = await fetch(primaryUrl, { headers: buildAuthHeaders() });
  let txt = await res.text();
  // Fallback for environments without rewrites
  if (res.status === 404 || (res.headers.get('Content-Type') || '').includes('text/html')) {
    try {
      const baseNoSlash = getApiBase().replace(/\/$/, '');
      const alt1 = makeUrl(`${baseNoSlash}/public/index.php`, path);
      console.log(`GET (fallback 1) ${alt1}`);
      res = await fetch(alt1, { headers: buildAuthHeaders() });
      txt = await res.text();
    } catch {}
    if (!res.ok) {
      try {
        const baseNoSlash = getApiBase().replace(/\/$/, '');
        const alt2 = makeUrl(`${baseNoSlash}/api/index.php`, path);
        console.log(`GET (fallback 2) ${alt2}`);
        res = await fetch(alt2, { headers: buildAuthHeaders() });
        txt = await res.text();
      } catch {}
    }
  }
  let json = null;
  try { json = txt ? JSON.parse(txt) : null; } catch {}
  if (!res.ok) {
    if (res.status === 401) {
      console.log('getJson Unauthorized; clearing token');
      await clearToken();
      setAuthToken(null);
    }
    const msg = (json && json.error) ? json.error : `HTTP ${res.status}`;
    throw new Error(msg);
  }
  if (json == null) {
    if (looksLikeInfinityFreeChallenge(txt)) {
      throw new Error('Blocked by hosting security (InfinityFree). Unlock domain, then retry.');
    }
    throw new Error('Invalid JSON from server');
  }
  return json;
}

export async function health() {
  try {
    const h = await getJson('health');
    return h;
  } catch (e) {
    throw e;
  }
}

export async function submitAutoEvent(evt) {
  // evt: { ts, lat, lon, delta, mag, jerk, speedKmh }
  // Return true if submitted to server, false otherwise
  if (!AUTH_TOKEN) {
    // Don't hit the network if not authenticated (likely auth required in prod)
    return false;
  }
  if (!evt || typeof evt.lat !== 'number' || typeof evt.lon !== 'number') return false;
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
    device_id: await getDeviceId(),
    token: AUTH_TOKEN,
  };
  try {
    await postJson('events', payload);
    return true;
  } catch (e) {
    // Swallow in UI; optionally log
    console.log('submitAutoEvent failed:', e?.message || e);
    return false;
  }
}

export async function submitManualEvent({ severity, photoBase64, coords, ts }) {
  // Return true if submitted to server, false otherwise
  if (!AUTH_TOKEN) {
    // Don't hit the network if not authenticated
    return false;
  }
  if (!coords || typeof coords.latitude !== 'number' || typeof coords.longitude !== 'number') return false;
  const payload = {
    type: 'manual',
    severity: severity || null,
    lat: coords.latitude,
    lon: coords.longitude,
    ts: ts || Date.now(),
    platform: Platform.OS,
    device_id: await getDeviceId(),
    token: AUTH_TOKEN,
  };
  if (photoBase64 && typeof photoBase64 === 'string' && photoBase64.length > 64) {
    payload.image_base64 = photoBase64;
    payload.image_mime = 'image/jpeg';
  }
  try {
    await postJson('events', payload);
    return true;
  } catch (e) {
    console.log('submitManualEvent failed:', e?.message || e);
    return false;
  }
}

export async function fetchEvents({ limit = 50 } = {}) {
  try {
    const q = typeof limit === 'number' ? `?limit=${Math.max(1, Math.min(500, Math.floor(limit)))}` : '';
    const data = await getJson('events' + q);
    return Array.isArray(data?.items) ? data.items : [];
  } catch (e) {
    console.log('fetchEvents failed:', e?.message || e);
    return [];
  }
}

export async function fetchEventsSince(timestamp, { limit = 50 } = {}) {
  try {
    const q = `?since_ts=${timestamp}&limit=${Math.max(1, Math.min(500, Math.floor(limit)))}`;
    const data = await getJson('events' + q);
    return Array.isArray(data?.items) ? data.items : [];
  } catch (e) {
    console.log('fetchEventsSince failed:', e?.message || e);
    return [];
  }
}

export async function createUser({ email, password, name }) {
  if (typeof email !== 'string' || !email.includes('@')) throw new Error('Invalid email');
  if (typeof password !== 'string' || password.length < 8) throw new Error('Password too short');
  const payload = { email: email.trim().toLowerCase(), password, name: name ? String(name).trim() : null };
  return await postJson('users', payload);
}

export async function login({ email, password }) {
  const deviceId = await getDeviceId();
  const res = await postJson('login', { 
    email: String(email).trim().toLowerCase(), 
    password: String(password),
    device_id: deviceId,
    platform: Platform.OS
  });
  if (res && res.token) setAuthToken(res.token);
  return res;
}

export async function me() {
  return await getJson('me');
}
