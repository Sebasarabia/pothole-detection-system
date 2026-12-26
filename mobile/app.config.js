// Native projects are generated from this file with `npx expo prebuild`.
export default {
  expo: {
    name: 'Pothole Detection',
    slug: 'pothole-detection-system',
    scheme: 'potholedetection',
    version: '0.6.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'automatic',
    splash: {
      image: './assets/splash.png',
      resizeMode: 'contain',
      backgroundColor: '#0b1020',
    },
    android: {
      package: 'io.github.sebasarabia.potholedetection',
      adaptiveIcon: { foregroundImage: './assets/icon.png', backgroundColor: '#0b1020' },
      allowBackup: false,
      permissions: ['ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION', 'CAMERA'],
      blockedPermissions: [
        'android.permission.READ_EXTERNAL_STORAGE',
        'android.permission.RECORD_AUDIO',
        'android.permission.SYSTEM_ALERT_WINDOW',
        'android.permission.WRITE_EXTERNAL_STORAGE',
      ],
    },
    ios: {
      bundleIdentifier: 'io.github.sebasarabia.potholedetection',
      supportsTablet: false,
      infoPlist: {
        NSMotionUsageDescription: 'Usamos los sensores de movimiento para detectar baches.',
      },
    },
    plugins: [
      'expo-secure-store',
      [
        'expo-location',
        { locationWhenInUsePermission: 'Usamos tu ubicación para marcar los baches en el mapa.' },
      ],
      [
        'expo-image-picker',
        {
          cameraPermission: 'Usamos la cámara para fotografiar los baches que reportas.',
          photosPermission: false,
          microphonePermission: false,
        },
      ],
      ['expo-sensors', { motionPermission: 'Usamos los sensores de movimiento para detectar baches.' }],
    ],
  },
};
