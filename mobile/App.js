import { useCallback, useEffect, useState } from 'react';
import { StatusBar, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Choice } from './src/components/Buttons';
import PotholeMap from './src/components/PotholeMap';
import { useDetection } from './src/hooks/useDetection';
import {
  fetchEvents,
  health,
  logout,
  me,
  setAuthToken,
  setUnauthorizedHandler,
} from './src/lib/apiClient';
import { clearToken, loadToken, saveToken } from './src/lib/authStore';
import { getLastKnownCoords } from './src/lib/LocationService';
import { loadSettings, setThemeModePref } from './src/lib/settingsStore';
import { getTheme } from './src/lib/theme';
import AuthScreen from './src/screens/AuthScreen';
import ConnectionScreen from './src/screens/ConnectionScreen';
import ReportScreen from './src/screens/ReportScreen';
import SettingsScreen from './src/screens/SettingsScreen';

const REFRESH_MS = 30000;
const TABS = [
  ['map', 'Mapa'],
  ['report', 'Reportar'],
  ['settings', 'Ajustes'],
];

function Main({ theme, themeMode, onThemeChange, user, onLogout }) {
  const [tab, setTab] = useState('map');
  const [events, setEvents] = useState([]);
  const [coords, setCoords] = useState(null);

  const addEvent = useCallback((event) => {
    setEvents((list) => [event, ...list.filter((e) => e.id !== event.id)]);
  }, []);
  const detection = useDetection({ onPosition: setCoords, onEvent: addEvent });

  useEffect(() => {
    let active = true;
    const refresh = () =>
      fetchEvents()
        .then((list) => active && setEvents(list))
        .catch(() => {}); // keep the last list and try again in 30 seconds
    refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    getLastKnownCoords()
      .then((last) => active && last && setCoords((current) => current ?? last))
      .catch(() => {});
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const screens = {
    map: <PotholeMap events={events} coords={coords} />,
    report: <ReportScreen theme={theme} onReported={addEvent} />,
    settings: (
      <SettingsScreen
        theme={theme}
        themeMode={themeMode}
        onThemeChange={onThemeChange}
        detection={detection}
        user={user}
        onLogout={onLogout}
        events={events}
      />
    ),
  };
  return (
    <View style={theme.styles.fill}>
      {/* All tabs stay mounted, so a photo or the map position is not lost when switching. */}
      {TABS.map(([key]) => (
        <View key={key} style={tab === key ? theme.styles.fill : { display: 'none' }}>
          {screens[key]}
        </View>
      ))}
      <View style={[theme.styles.row, { padding: 8 }]} accessibilityRole="tablist">
        {TABS.map(([key, title]) => (
          <Choice
            key={key}
            theme={theme}
            role="tab"
            title={title}
            selected={tab === key}
            onPress={() => setTab(key)}
          />
        ))}
      </View>
    </View>
  );
}

/** Checks the server and brings back the saved session, if there is one. */
async function openSession() {
  try {
    await health();
    const token = await loadToken();
    if (!token) return { status: 'ready', user: null };
    setAuthToken(token);
    return { status: 'ready', user: await me() };
  } catch (e) {
    return { status: e.status === 401 ? 'ready' : 'offline', user: null };
  }
}

export default function App() {
  const [status, setStatus] = useState('checking'); // 'checking' | 'offline' | 'ready'
  const [user, setUser] = useState(null);
  const [themeMode, setThemeMode] = useState('light');
  const theme = getTheme(themeMode);

  const connect = useCallback(
    () =>
      openSession().then((result) => {
        setUser(result.user);
        setStatus(result.status);
      }),
    [],
  );

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearToken();
      setUser(null);
    });
    loadSettings().then((settings) => setThemeMode(settings.themeMode));
    connect();
  }, [connect]);

  const retry = () => {
    setStatus('checking');
    connect();
  };

  const handleLoggedIn = async ({ token, user: account }) => {
    await saveToken(token);
    setUser(account);
  };

  const handleLogout = async () => {
    // Also ends the session on the server, without making the user wait for the answer.
    logout().catch(() => {});
    setAuthToken(null);
    await clearToken();
    setUser(null);
  };

  const changeTheme = (mode) => {
    setThemeMode(mode);
    setThemeModePref(mode);
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={theme.styles.root}>
        <StatusBar barStyle={themeMode === 'dark' ? 'light-content' : 'dark-content'} />
        {status !== 'ready' ? (
          <ConnectionScreen theme={theme} checking={status === 'checking'} onRetry={retry} />
        ) : user ? (
          <Main
            theme={theme}
            themeMode={themeMode}
            onThemeChange={changeTheme}
            user={user}
            onLogout={handleLogout}
          />
        ) : (
          <AuthScreen theme={theme} onLoggedIn={handleLoggedIn} />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
