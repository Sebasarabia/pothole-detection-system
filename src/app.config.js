export default {
  expo: {
    name: "pothole-gyro",
    slug: "pothole-gyro",
    scheme: "potholegyro",
    orientation: "portrait",
    // Use classic architecture to ensure WebView works in Expo Go
    // You can re-enable new architecture after creating a dev build
    newArchEnabled: false,
    version: "1.0.0",
    icon: "./assets/icon.png",
    splash: {
      image: "./assets/splash.png",
      resizeMode: "contain",
      backgroundColor: "#0b1020"
    },
    android: {
      adaptiveIcon: {
        
        foregroundImage: "./assets/icon.png",
        backgroundColor: "#0b1020"
      },
      permissions: ["ACCESS_FINE_LOCATION"],
      package: "com.anonymous.potholegyro"
    },
    ios: {
      supportsTablet: false,
      bundleIdentifier: "com.anonymous.potholegyro",
      buildNumber: "1",
      infoPlist: {
        NSLocationWhenInUseUsageDescription: "We use your location to tag pothole detections with coordinates.",
        NSAppTransportSecurity: {
          NSAllowsArbitraryLoads: true,
        }
      }
    },
    web: {
      favicon: "./assets/icon.png"
    },
    extra: {
      // Override at runtime with env: EXPO_PUBLIC_API_BASE
      // Default to local MAMP root for backend-as-DocumentRoot
      apiBase: process.env.EXPO_PUBLIC_API_BASE || 'http://localhost:80/SDBdb/public/index.php',
       "plugins": [
    "expo-secure-store"
  ]
    }
  }
};
