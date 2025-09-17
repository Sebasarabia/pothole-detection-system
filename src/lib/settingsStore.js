import storage from './storage';

const KEY = 'settings_v1';

let state = {
  themeMode: 'light',
};
let loaded = false;
const listeners = new Set();

export async function loadSettings() {
  if (loaded) return state;
  try {
    const raw = await storage.getItem(KEY);
    if (raw) {
      const obj = JSON.parse(raw);
      state = { ...state, ...obj };
    }
  } catch (_) {}
  loaded = true;
  return state;
}

async function save() {
  try { await storage.setItem(KEY, JSON.stringify(state)); } catch (_) {}
}

export async function saveSettings(update) {
  await loadSettings();
  state = { ...state, ...(update || {}) };
  await save();
  emit();
  return state;
}

function emit() {
  for (const l of listeners) {
    try { l(state); } catch (_) {}
  }
}

export function subscribeSettings(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getSettings() { return state; }

export async function setThemeModePref(mode) {
  await saveSettings({ themeMode: mode === 'dark' ? 'dark' : 'light' });
}


