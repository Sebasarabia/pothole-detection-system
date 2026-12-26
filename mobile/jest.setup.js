jest.mock('expo-secure-store', () => {
  const data = new Map();
  return {
    WHEN_UNLOCKED_THIS_DEVICE_ONLY: 1,
    getItemAsync: jest.fn(async (key) => data.get(key) ?? null),
    setItemAsync: jest.fn(async (key, value) => void data.set(key, value)),
    deleteItemAsync: jest.fn(async (key) => void data.delete(key)),
  };
});
jest.mock('expo-crypto', () => ({ randomUUID: () => '00000000-0000-4000-8000-000000000001' }));
jest.mock('expo-location', () => ({
  Accuracy: { High: 4 },
  requestForegroundPermissionsAsync: jest.fn(async () => ({ granted: true })),
  getLastKnownPositionAsync: jest.fn(async () => null),
  getCurrentPositionAsync: jest.fn(),
  watchPositionAsync: jest.fn(),
}));
jest.mock('expo-sensors', () => ({
  Gyroscope: { setUpdateInterval: jest.fn(), addListener: jest.fn() },
}));
jest.mock('expo-image-picker', () => ({}));
jest.mock('expo-image-manipulator', () => ({ SaveFormat: { JPEG: 'jpeg' } }));
jest.mock('react-native-safe-area-context', () =>
  jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('react-native-webview', () => ({ WebView: () => null }));
