import storage from './storage';

const KEY = 'settings_v1';

export async function loadSettings() {
  try {
    const { themeMode } = JSON.parse(await storage.getItem(KEY)) ?? {};
    return { themeMode: themeMode === 'dark' ? 'dark' : 'light' };
  } catch {
    return { themeMode: 'light' };
  }
}

export const setThemeModePref = (themeMode) => storage.setItem(KEY, JSON.stringify({ themeMode }));
