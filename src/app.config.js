export default {
  expo: {
    name: "pothole-gyro",
    slug: "pothole-gyro",
    scheme: "potholegyro",
    orientation: "portrait",
    newArchEnabled: true,
    version: "1.0.0",
    icon: "./assets/icon.png",
    splash: {
      image: "./assets/splash.png",
      resizeMode: "contain",
      backgroundColor: "#0b1020"
    },
    ios: {
      supportsTablet: true,
      infoPlist: {
        NSLocationWhenInUseUsageDescription: "We use your location to tag pothole detections with coordinates."
      }
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/icon.png",
        backgroundColor: "#0b1020"
      },
      permissions: ["ACCESS_FINE_LOCATION"]
    },
    web: {
      favicon: "./assets/icon.png"
    }
  }
};