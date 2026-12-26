# Mobile app

Expo SDK 57 app for Android and iOS, in Spanish. See the [main README](../README.md) for the setup.

| Folder | Contents |
| --- | --- |
| `App.js` | Connection, session and tabs |
| `src/screens/` | One file per screen |
| `src/hooks/useDetection.js` | Connects sensors, detector and API |
| `src/lib/` | Logic without user interface |
| `__tests__/` | Tests |

- `EXPO_PUBLIC_API_BASE` is the server address. It becomes part of the app, so never put secrets in
  `EXPO_PUBLIC_` variables.
- Released apps need an `https://` address: Android and iOS block unencrypted connections.
- `npm run android` and `npm run ios` create the native projects. Do not edit or commit them;
  change `app.config.js`.
- A release needs your own signing key. Keep it outside the repository.
