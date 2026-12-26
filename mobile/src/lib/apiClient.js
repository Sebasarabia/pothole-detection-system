import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';
import storage from './storage';

const TIMEOUT_MS = 25000;
const DEVICE_KEY = 'device_id';

const MESSAGES = {
  email_in_use: 'Ese email ya tiene una cuenta.',
  invalid_credentials: 'Email o contraseña incorrectos.',
  invalid_email: 'Email inválido.',
  invalid_image: 'No se pudo leer la foto. Toma otra.',
  not_a_pothole: 'La foto no parece un bache. Acércate y toma otra.',
  password_too_common: 'Esa contraseña es muy fácil de adivinar. Elige otra.',
  password_too_long: 'La contraseña es demasiado larga.',
  password_too_short: 'La contraseña debe tener al menos 15 caracteres.',
  rate_limited: 'Demasiados intentos. Prueba más tarde.',
  unauthorized: 'Tu sesión terminó. Vuelve a ingresar.',
  verification_unavailable: 'No se pudo revisar la foto. Prueba más tarde.',
};

export class ApiError extends Error {
  constructor(code, status) {
    super(MESSAGES[code] ?? 'No se pudo conectar con el servidor.');
    this.code = code;
    this.status = status;
  }
}

const normalize = (url) => url.trim().replace(/\/+$/, '');

let baseUrl = normalize(process.env.EXPO_PUBLIC_API_BASE || 'http://localhost:8080');
let authToken = null;
let onUnauthorized = null;

export const getApiBase = () => baseUrl;
export const setApiBase = (url) => {
  baseUrl = normalize(url);
};
export const setAuthToken = (token) => {
  authToken = token || null;
};
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

async function request(method, path, body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const sentToken = authToken;
  let response;
  let data;
  try {
    response = await fetch(`${baseUrl}/api${path}`, {
      method,
      signal: controller.signal,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        // Some shared hosts remove Authorization, so the API also accepts the second header.
        ...(sentToken && {
          Authorization: `Bearer ${sentToken}`,
          'X-Authorization': `Bearer ${sentToken}`,
        }),
      },
      body: body && JSON.stringify(body),
    });
    data = await response.json();
  } catch {
    // A proxy can answer 401 without JSON; that still means the session ended.
    if (response?.status !== 401) throw new ApiError('network', response?.status ?? 0);
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) {
    if (response.status === 401 && sentToken && sentToken === authToken) {
      authToken = null;
      onUnauthorized?.();
    }
    throw new ApiError(data?.code ?? (response.status === 401 && 'unauthorized'), response.status);
  }
  return data;
}

/** Random ID for this installation. Not a hardware ID, and gone when the app is removed. */
async function getDeviceId() {
  let id = await storage.getItem(DEVICE_KEY);
  if (!id) {
    id = Crypto.randomUUID();
    await storage.setItem(DEVICE_KEY, id);
  }
  return id;
}

const device = async () => ({ device_id: await getDeviceId(), platform: Platform.OS });

const toEvent = (row) => ({
  id: String(row.id),
  ts: row.ts,
  lat: row.lat,
  lon: row.lon,
  delta: row.delta,
  mag: row.mag,
  jerk: row.jerk,
  speedKmh: row.speed_kmh,
  severity: row.severity,
  manual: row.type === 'manual',
});

export const health = () => request('GET', '/health');
export const me = async () => (await request('GET', '/me')).user;
export const createUser = (account) => request('POST', '/users', account);
export const logout = () => request('POST', '/logout', {});

export async function login({ email, password }) {
  const result = await request('POST', '/login', { email, password, ...(await device()) });
  setAuthToken(result.token);
  return result;
}

export async function fetchEvents(limit = 200) {
  return (await request('GET', `/events?limit=${limit}`)).items.map(toEvent);
}

export async function submitAutoEvent(event) {
  return toEvent(await request('POST', '/events', { type: 'auto', ...event, ...(await device()) }));
}

export async function submitManualEvent({ severity, photoBase64, coords, ts }) {
  return toEvent(
    await request('POST', '/events', {
      type: 'manual',
      severity,
      lat: coords.latitude,
      lon: coords.longitude,
      ts,
      image_base64: photoBase64,
      ...(await device()),
    }),
  );
}
