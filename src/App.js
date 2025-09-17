import React, { useEffect, useRef, useState, useMemo } from 'react';
import { View, Text, StyleSheet, Alert, Animated, Easing, Dimensions, PanResponder, Pressable, StatusBar, SafeAreaView, ActivityIndicator, Linking, TextInput, ScrollView } from 'react-native';
import { WebView } from 'react-native-webview';
import MapPotholes from './components/MapPotholes';
import EventList from './components/EventList';
import UserRegisterForm from './components/UserRegisterForm';
import ManualRegisterForm from './components/ManualRegisterForm';
import UserLoginForm from './components/UserLoginForm';
import RewardsPanel from './components/RewardsPanel';
import { GyroService } from './lib/GyroService';
import { LocationService } from './lib/LocationService';
import { registrarBacheManual } from './lib/ManualBacheService';
import { submitAutoEvent, submitManualEvent, fetchEvents, fetchEventsSince, setAuthToken, me, health, getApiBase, setApiBaseOverride } from './lib/backendClient';
import { awardEvent, XpEvent, loadProgress } from './lib/progressStore';
import { loadSettings, setThemeModePref } from './lib/settingsStore';
import { loadToken, saveToken, clearToken } from './lib/authStore';

const UPDATE_INTERVAL_MS = 50; // gyro sample period (ms)
const COOLDOWN_MS = 3000;      // min time between detections (ms)
const DELTA_MIN = 1.3;         // Low-only: min deviation from baseline (rad/s)
const JERK_THRESH = 60;        // Low-only: |dω/dt| threshold (rad/s^2)
const EMA_ALPHA = 0.2;         // EMA for baseline gyro magnitude
const VEHICLE_MIN_SPEED_MPS = 0; // ~14.4 km/h
const SEVERITY_COLORS = {
  Leve: '#10b981',   // verde
  Media: '#f59e0b',  // amarillo
  Severa: '#ef4444', // rojo
};


export default function App() {
  const [running, setRunning] = useState(false);
  // Sensitivity selection disabled; using Low thresholds
  const [events, setEvents] = useState([]);
  const [tab, setTab] = useState('map'); // 'map' | 'register' | 'settings'
  const [themeMode, setThemeMode] = useState('light'); // 'light' | 'dark'
  const [initialRegion, setInitialRegion] = useState({
    latitude: -17.7833, longitude: -63.1821, latitudeDelta: 0.01, longitudeDelta: 0.01,
  });
  const [userCoords, setUserCoords] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [backendChecked, setBackendChecked] = useState(false);
  const [backendOk, setBackendOk] = useState(false);
  const [backendMsg, setBackendMsg] = useState('');

  const gyroRef = useRef(null);
  const locRef = useRef(null);
  const lastEventTsRef = useRef(0);
  const lastRefreshTsRef = useRef(0);

  // Fade animation when theme changes
  const themeFade = useRef(new Animated.Value(1)).current;
  const firstThemeRef = useRef(true);

  // Horizontal pager for sliding between screens
  const pagerX = useRef(new Animated.Value(0)).current;
  const [winWidth, setWinWidth] = useState(Dimensions.get('window').width);
  useEffect(() => {
    const sub = Dimensions.addEventListener('change', ({ window }) => setWinWidth(window.width));
    return () => sub?.remove?.();
  }, []);

  // Backend health check gate: runs first
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setBackendChecked(false);
        setBackendMsg('');
        const res = await health();
        if (cancelled) return;
        const ok = res && String(res.status).toLowerCase() === 'ok';
        setBackendOk(!!ok);
        setBackendMsg(ok ? '' : (res && (res.error || res.db_error)) || 'Backend status not OK');
      } catch (e) {
        if (cancelled) return;
        setBackendOk(false);
        setBackendMsg(e?.message || 'Network error');
      } finally {
        if (!cancelled) setBackendChecked(true);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Load persisted settings (e.g., theme)
  const themeLoadedRef = useRef(false);
  useEffect(() => {
    (async () => {
      try {
        const s = await loadSettings();
        if (s && s.themeMode) setThemeMode(s.themeMode === 'dark' ? 'dark' : 'light');
      } finally {
        themeLoadedRef.current = true;
      }
    })();
  }, []);

  // Persist theme changes
  useEffect(() => {
    if (!themeLoadedRef.current) return;
    setThemeModePref(themeMode).catch(() => {});
  }, [themeMode]);

  // Initialize location + prefetch events only after backend is healthy
  useEffect(() => {
    if (!backendOk) return;
    locRef.current = new LocationService({
      vehicleSpeedMin: VEHICLE_MIN_SPEED_MPS,
      onUpdate: (pos) => {
        setUserCoords(pos.coords);
      }
    });
    (async () => {
      // Ensure progress store is loaded early
      try { await loadProgress(); } catch {}
      const ok = await locRef.current.ensurePermission();
      if (!ok) Alert.alert('Location needed', 'We use your location to tag pothole detections with coordinates.');
      const last = await locRef.current.getLastKnown();
      if (last?.coords) {
        setUserCoords(last.coords);
        setInitialRegion(r => ({ ...r, latitude: last.coords.latitude, longitude: last.coords.longitude }));
      }
      try {
        const items = await fetchEvents({ limit: 50 });
        const mapped = (items || []).map(row => ({
          id: String(row.id ?? row.ts ?? Math.random()),
          ts: row.ts ?? Date.now(),
          lat: typeof row.lat === 'number' ? row.lat : null,
          lon: typeof row.lon === 'number' ? row.lon : null,
          delta: row.delta ?? null,
          mag: row.mag ?? null,
          jerk: row.jerk ?? null,
          speedKmh: row.speed_kmh ?? row.speedKmh ?? null,
          severity: row.severity ?? null,
          image: row.image_path ? String(row.image_path) : null,
          manual: row.type === 'manual',
          color: row.severity === 'Severa' ? '#ef4444' : row.severity === 'Media' ? '#f59e0b' : row.severity === 'Leve' ? '#10b981' : undefined,
        }));
        if (mapped.length) setEvents(mapped);
      } catch {}
    })();

    // Set up periodic refresh of events every 30 seconds
    const refreshInterval = setInterval(() => {
      if (backendOk && currentUser) {
        refreshEventsFromServer();
      }
    }, 30000);

    return () => {
      stopAll();
      clearInterval(refreshInterval);
    };
  }, [backendOk, currentUser]);

  // Load saved auth token and fetch current user
  useEffect(() => {
    (async () => {
      const t = await loadToken();
      if (t) setAuthToken(t);
      if (t) {
        try { const data = await me(); setCurrentUser(data?.user || null); } catch {}
      }
      setAuthChecked(true);
    })();
  }, []);

  const handleLoggedIn = async (res) => {
    if (res?.token) {
      setAuthToken(res.token);
      await saveToken(res.token);
      setCurrentUser(res?.user || null);
      setTab('map');
    }
  };
  const handleLogout = async () => {
    setCurrentUser(null);
    setAuthToken(null);
    await clearToken();
  };

  const refreshEventsFromServer = async () => {
    try {
      const items = await fetchEvents({ limit: 50 });
      const mapped = (items || []).map(row => ({
        id: String(row.id ?? row.ts ?? Math.random()),
        ts: row.ts ?? Date.now(),
        lat: typeof row.lat === 'number' ? row.lat : null,
        lon: typeof row.lon === 'number' ? row.lon : null,
        delta: row.delta ?? null,
        mag: row.mag ?? null,
        jerk: row.jerk ?? null,
        speedKmh: row.speed_kmh ?? row.speedKmh ?? null,
        severity: row.severity ?? null,
        image: row.image_path ? String(row.image_path) : null,
        manual: row.type === 'manual',
        color: row.severity === 'Severa' ? '#ef4444' : row.severity === 'Media' ? '#f59e0b' : row.severity === 'Leve' ? '#10b981' : undefined,
      }));
      setEvents(mapped);
      lastRefreshTsRef.current = Date.now();
    } catch (e) {
      console.log('Failed to refresh events:', e?.message || e);
    }
  };

  const onGyroSample = ({ mag, delta, jerk, spike, dt, ts }) => {
    const deltaMin = DELTA_MIN;
    const jerkMin = JERK_THRESH;

    const isVehicle = locRef.current?.isVehicle() ?? false;
    const speed = locRef.current?.speedMps ?? 0;

    // Gate: only consider detections if moving in a vehicle
    if (!isVehicle) return;

    // Require abrupt change (jerk) and a baseline deviation
    const abrupt = jerk != null && jerk >= jerkMin;
    const deviates = delta != null && delta >= deltaMin;

    if (abrupt && deviates && ts - lastEventTsRef.current > COOLDOWN_MS) {
      lastEventTsRef.current = ts;
      const lat = userCoords?.latitude ?? null;
      const lon = userCoords?.longitude ?? null;
      const evt = {
        id: `${ts}`,
        ts,
        lat,
        lon,
        delta: +delta.toFixed(3),
        mag: +mag.toFixed(3),
        jerk: +(jerk ?? 0).toFixed(1),
        speedKmh: +(speed * 3.6).toFixed(1),
      };
      setEvents(arr => [evt, ...arr].slice(0, 200));
      // Submit to backend and refresh from server
      submitAutoEvent(evt).then((ok) => {
        if (ok) {
          try { awardEvent(XpEvent.AutoDetected, { ts }); } catch {}
          // Refresh events from server after successful submission
          setTimeout(() => refreshEventsFromServer(), 1000);
        }
      }).catch(() => {});
    }
  };

  const startAll = async () => {
    if (running) return;
    await locRef.current.start();
    gyroRef.current = new GyroService({ updateIntervalMs: UPDATE_INTERVAL_MS, emaAlpha: EMA_ALPHA, onSample: onGyroSample });
    gyroRef.current.start();
    setRunning(true);
  };

  const stopAll = () => {
    gyroRef.current?.stop();
    locRef.current?.stop();
    setRunning(false);
  };

  // Animated scale button
  const ScaleButton = ({ onPress, style, children, scaleTo = 0.98, disabled }) => {
    const scale = useRef(new Animated.Value(1)).current;
    const onIn = () => Animated.spring(scale, { toValue: scaleTo, useNativeDriver: true, speed: 18, bounciness: 0 }).start();
    const onOut = () => Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 18, bounciness: 6 }).start();
    return (
      <Pressable onPress={onPress} onPressIn={onIn} onPressOut={onOut} disabled={disabled} style={style}>
        <Animated.View style={{ transform: [{ scale }] }}>
          {children}
        </Animated.View>
      </Pressable>
    );
  };

  // SensitivityButton removed (Low-only)

  // Theme: manual only (light/dark), removing automatic mode
  const colors = useMemo(() => getColors(themeMode), [themeMode]);
  const styles = useMemo(() => getStyles(colors), [colors]);

  // Theme fade
  useEffect(() => {
    if (firstThemeRef.current) { firstThemeRef.current = false; return; }
    themeFade.setValue(0);
    Animated.timing(themeFade, { toValue: 1, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [themeMode]);

  const tabs = ['map', 'register', 'settings'];
  const currentIndex = tabs.indexOf(tab);
  // Slide animation when changing tabs
  useEffect(() => {
    Animated.timing(pagerX, { toValue: -currentIndex * winWidth, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [currentIndex, winWidth]);

  const goPrev = () => {
    const i = tabs.indexOf(tab);
    if (i > 0) setTab(tabs[i - 1]);
  };
  const goNext = () => {
    const i = tabs.indexOf(tab);
    if (i < tabs.length - 1) setTab(tabs[i + 1]);
  };

  // Edge-swipe gesture to switch screens (avoid interfering with Map panning)
  const gestureStartXRef = useRef(0);
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: (evt) => {
        const x = evt.nativeEvent.pageX;
        return x < 24 || x > winWidth - 24;
      },
      onPanResponderGrant: (evt) => {
        gestureStartXRef.current = evt.nativeEvent.pageX;
      },
      onMoveShouldSetPanResponder: (evt, gesture) => {
        const x0 = evt.nativeEvent.pageX;
        const edge = x0 < 24 || x0 > winWidth - 24;
        return edge && Math.abs(gesture.dx) > Math.abs(gesture.dy) && Math.abs(gesture.dx) > 10;
      },
      onPanResponderRelease: (evt, gesture) => {
        const startX = gestureStartXRef.current;
        const fromLeft = startX < 24;
        const fromRight = startX > winWidth - 24;
        const thr = 50;
        if (fromLeft && gesture.dx > thr) {
          goPrev();
        } else if (fromRight && gesture.dx < -thr) {
          goNext();
        }
      },
    })
  ).current;

  const BottomBar = () => (
    <View style={styles.appBar}>
      <View style={styles.tabRow}>
        <ScaleButton onPress={() => setTab('map')} style={[styles.tabBtn, tab === 'map' && styles.tabBtnActive]}>
          <Text style={[styles.tabText, tab === 'map' && styles.tabTextActive]}>Mapa</Text>
        </ScaleButton>
        <ScaleButton onPress={() => setTab('register')} style={[styles.tabBtn, tab === 'register' && styles.tabBtnActive]}>
          <Text style={[styles.tabText, tab === 'register' && styles.tabTextActive]}>Registrar</Text>
        </ScaleButton>
        <ScaleButton onPress={() => setTab('settings')} style={[styles.tabBtn, tab === 'settings' && styles.tabBtnActive]}>
          <Text style={[styles.tabText, tab === 'settings' && styles.tabTextActive]}>Configuración</Text>
        </ScaleButton>
      </View>
    </View>
  );

  const MapScreen = () => (
    <View style={styles.screenWrap}>
      <MapPotholes
        initialRegion={initialRegion}
        userCoords={userCoords}
        events={events}
      />
    </View>
  );


  const RegisterScreen = () => (
    <View style={styles.screenWrapPad}>
      <ManualRegisterForm
        colors={colors}
        userCoords={userCoords}
        onSubmit={({ severity, photoBase64, coords, ts }) => {
          const newEvent = {
            id: `${ts}`,
            ts,
            lat: coords.latitude,
            lon: coords.longitude,
            severity,
            color: SEVERITY_COLORS[severity] || '#999999',
            manual: true,
          };
          setEvents(arr => [newEvent, ...arr].slice(0, 200));
          submitManualEvent({ severity, photoBase64, coords, ts }).then((ok) => {
            if (ok) {
              // Refresh events from server after successful submission
              setTimeout(() => refreshEventsFromServer(), 1000);
            }
          }).catch(() => {});
        }}
        onApproved={({ severity }) => {
          try {
            const severe = String(severity).toLowerCase() === 'severa';
            awardEvent(severe ? XpEvent.ManualSevereApproved : XpEvent.ManualApproved, { severity });
          } catch {}
        }}
      />
      <Text style={[styles.hintText, { marginTop: 10 }]}>Toma una foto, elige severidad y envía.</Text>
    </View>
  );


  const AuthScreen = () => {
    const [which, setWhich] = useState('login');
    return (
      <View style={styles.screenWrapPad}>
        <View style={styles.sensRow}>
          <ScaleButton style={[styles.sensBtn, which === 'login' && styles.sensBtnActive]} onPress={() => setWhich('login')}>
            <Text style={[styles.sensText, which === 'login' && styles.sensTextActive]}>Login</Text>
          </ScaleButton>
          <ScaleButton style={[styles.sensBtn, which === 'register' && styles.sensBtnActive]} onPress={() => setWhich('register')}>
            <Text style={[styles.sensText, which === 'register' && styles.sensTextActive]}>Register</Text>
          </ScaleButton>
        </View>
        <View style={{ marginTop: 12 }}>
          {which === 'login' ? (
            <UserLoginForm colors={colors} onLoggedIn={handleLoggedIn} />
          ) : (
            <UserRegisterForm colors={colors} />
          )}
        </View>
      </View>
    );
  };

  const SettingsScreen = () => (
    <ScrollView style={styles.screenWrap} contentContainerStyle={{ padding: 16 }}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Estado</Text>
        <ScaleButton style={[styles.runBtn, running ? styles.stop : styles.start]} onPress={running ? stopAll : startAll}>
          <Text style={styles.runBtnText}>{running ? 'Detener' : 'Iniciar'}</Text>
        </ScaleButton>
        <Text style={styles.metaText}>Velocidad: {(locRef.current?.speedMps ? (locRef.current.speedMps * 3.6) : 0).toFixed(1)} km/h</Text>
      </View>
      <View style={styles.section}>
        <RewardsPanel colors={colors} />
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Usuario</Text>
        <Text style={styles.metaText}>{currentUser ? (currentUser.name || currentUser.email) : '—'}</Text>
        {currentUser && (
          <ScaleButton style={[styles.primaryBtn, { marginTop: 8, backgroundColor: colors.danger }]} onPress={handleLogout}>
            <Text style={styles.primaryBtnText}>Cerrar sesión</Text>
          </ScaleButton>
        )}
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Tema</Text>
        <View style={styles.sensRow}>
          <ScaleButton style={[styles.sensBtn, themeMode === 'light' && styles.sensBtnActive]} onPress={() => setThemeMode('light')}>
            <Text style={[styles.sensText, themeMode === 'light' && styles.sensTextActive]}>Claro</Text>
          </ScaleButton>
          <ScaleButton style={[styles.sensBtn, themeMode === 'dark' && styles.sensBtnActive]} onPress={() => setThemeMode('dark')}>
            <Text style={[styles.sensText, themeMode === 'dark' && styles.sensTextActive]}>Oscuro</Text>
          </ScaleButton>
        </View>
        <Text style={styles.metaText}>Actual: {themeMode}</Text>
      </View>
      {/* Sensibilidad UI deshabilitada (modo Low único) */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Registros</Text>
        <EventList events={events} onClear={() => setEvents([])} colors={colors} useVirtualized={false} />
      </View>
    </ScrollView>
  );

  const HealthGateScreen = ({ checking, error, onRetry }) => {
    const [unlocking, setUnlocking] = useState(false);
    // TESTING: API_BASE override input (remove when no longer needed)
    const [apiBaseInput, setApiBaseInput] = useState(() => getApiBase());
    const healthUrl = `${(apiBaseInput || getApiBase()).replace(/\/$/, '')}/api/health`;
    return (
      <View style={styles.screenWrapCenter}>
        <Text style={styles.infoText}>Conectando al backend…</Text>
        <Text style={styles.hintText}>{healthUrl}</Text>
        {/* TESTING: API base override UI */}
        <View style={{ width: '100%', marginTop: 12 }}>
          <Text style={[styles.sectionTitle, { marginBottom: 6 }]}>API BASE (testing)</Text>
          <TextInput
            value={apiBaseInput}
            onChangeText={setApiBaseInput}
            placeholder="http://192.168.x.x:80/SDBdb/public/index.php"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            style={{
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 8,
              paddingVertical: 10,
              paddingHorizontal: 12,
              color: colors.text,
              backgroundColor: colors.card,
            }}
          />
          <Text style={[styles.hintText, { textAlign: 'left', marginTop: 6 }]}>Solo para pruebas. Se puede eliminar luego.</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <ScaleButton
              style={[styles.primaryBtn, { marginTop: 10 }]}
              onPress={() => {
                setApiBaseOverride(apiBaseInput);
                onRetry?.();
              }}
            >
              <Text style={styles.primaryBtnText}>Aplicar y reintentar</Text>
            </ScaleButton>
            <ScaleButton
              style={[styles.primaryBtn, { marginTop: 10, backgroundColor: colors.border }]}
              onPress={() => {
                setApiBaseOverride(null);
                setApiBaseInput(getApiBase());
                onRetry?.();
              }}
            >
              <Text style={[styles.primaryBtnText, { color: colors.text }]}>Restablecer</Text>
            </ScaleButton>
          </View>
        </View>
        {checking ? (
          <ActivityIndicator style={{ marginTop: 14 }} size="small" />
        ) : (
          <>
            {error ? (
              <>
                <Text style={[styles.hintText, { marginTop: 12 }]}>{String(error)}</Text>
                <ScaleButton style={[styles.primaryBtn, { marginTop: 12 }]} onPress={onRetry}>
                  <Text style={styles.primaryBtnText}>Reintentar</Text>
                </ScaleButton>
                <ScaleButton
                  style={[styles.primaryBtn, { marginTop: 12, backgroundColor: colors.accent }]}
                  onPress={() => setUnlocking(true)}
                >
                  <Text style={styles.primaryBtnText}>Desbloquear automáticamente</Text>
                </ScaleButton>
                <ScaleButton
                  style={[styles.primaryBtn, { marginTop: 8, backgroundColor: colors.border }]}
                  onPress={() => Linking.openURL(healthUrl)}
                >
                  <Text style={[styles.primaryBtnText, { color: colors.text }]}>Abrir en navegador</Text>
                </ScaleButton>
                <Text style={[styles.hintText, { marginTop: 8 }]}>Si tu hosting es InfinityFree, puede requerir un desbloqueo con una cookie.</Text>
              </>
            ) : null}
            {unlocking ? (
              <WebView
                source={{ uri: healthUrl }}
                onLoadEnd={() => {
                  // give the page a moment to set cookie, then hide
                  setTimeout(() => { setUnlocking(false); onRetry(); }, 1500);
                }}
                style={{ width: 1, height: 1, opacity: 0.01 }}
              />
            ) : null}
          </>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar
        translucent={false}
        backgroundColor={colors.tabBg}
        barStyle={themeMode === 'dark' ? 'light-content' : 'dark-content'}
      />
      <Animated.View style={[styles.animatedRoot, { opacity: themeFade, backgroundColor: colors.bg }]}>        
        {(!backendChecked) ? (
          <HealthGateScreen checking error={null} onRetry={() => { /* no-op while checking */ }} />
        ) : (!backendOk) ? (
          <HealthGateScreen checking={false} error={backendMsg || 'Fallo de conexión'} onRetry={() => {
            // trigger a recheck
            setBackendChecked(false);
            setTimeout(async () => {
              try {
                const res = await health();
                const ok = res && String(res.status).toLowerCase() === 'ok';
                setBackendOk(!!ok);
                setBackendMsg(ok ? '' : (res && (res.error || res.db_error)) || 'Backend status not OK');
              } catch (e) {
                setBackendOk(false);
                setBackendMsg(e?.message || 'Network error');
              } finally {
                setBackendChecked(true);
              }
            }, 10);
          }} />
        ) : (!authChecked) ? null : (!currentUser) ? (
          <AuthScreen />
        ) : (
          <>
            {/* Pager with three screens and edge-swipe handlers */}
            <View style={styles.pagerContainer} {...panResponder.panHandlers}>
              <Animated.View style={[styles.pager, { width: winWidth * 3, transform: [{ translateX: pagerX }] }]}>
                <View style={[styles.page, { width: winWidth }]}>
                  <MapScreen />
                </View>
                <View style={[styles.page, { width: winWidth }]}>
                  <RegisterScreen />
                </View>
                <View style={[styles.page, { width: winWidth }]}>
                  <SettingsScreen />
                </View>
              </Animated.View>
            </View>

            <BottomBar />
          </>
        )}
      </Animated.View>
    </SafeAreaView>
  );
}

function getColors(theme) {
  if (theme === 'light') {
    return {
      bg: '#f8fafc',
      card: '#ffffff',
      border: '#e2e8f0',
      text: '#0f172a',
      textMuted: '#64748b',
      accent: '#3b82f6',
      danger: '#ef4444',
      success: '#10b981',
      tabBg: '#ffffff',
      tabBgActive: 'rgba(59,130,246,0.08)',
      tabText: '#64748b',
      tabTextActive: '#0f172a',
    };
  }
  return {
    bg: '#0b1220',
    card: '#0f172a',
    border: '#1e293b',
    text: '#e5e7eb',
    textMuted: '#94a3b8',
    accent: '#60a5fa',
    danger: '#f87171',
    success: '#34d399',
    tabBg: '#0b1220',
    tabBgActive: 'rgba(96,165,250,0.16)',
    tabText: '#94a3b8',
    tabTextActive: '#e5e7eb',
  };
}

function getStyles(c) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.bg },
    animatedRoot: { flex: 1 },
    appBar: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12, backgroundColor: c.tabBg, borderTopWidth: 1, borderTopColor: c.border },
    tabRow: { flexDirection: 'row', gap: 8 },
    tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: c.border, alignItems: 'center', backgroundColor: 'transparent' },
    tabBtnActive: { backgroundColor: c.tabBgActive, borderColor: c.accent },
    tabText: { color: c.tabText, fontWeight: '600', fontSize: 14 },
    tabTextActive: { color: c.accent },

    screenWrap: { flex: 1 },
    screenWrapCenter: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
    screenWrapPad: { flex: 1, padding: 16 },

    runBtn: { paddingVertical: 12, borderRadius: 12, alignItems: 'center', marginTop: 8 },
    start: { backgroundColor: c.success },
    stop: { backgroundColor: c.danger },
    runBtnText: { color: '#ffffff', fontSize: 16, fontWeight: '700' },

    sensRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
    sensBtn: { flex: 1, paddingVertical: 10, borderRadius: 999, borderWidth: 1, borderColor: c.border, alignItems: 'center' },
    sensBtnActive: { backgroundColor: c.tabBgActive, borderColor: c.accent },
    sensText: { color: c.tabText, fontWeight: '600' },
    sensTextActive: { color: c.accent },

    primaryBtn: { backgroundColor: c.accent, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16, marginTop: 12 },
    primaryBtnText: { color: '#ffffff', fontWeight: '700' },
    infoText: { color: c.text, fontSize: 16, fontWeight: '700' },
    hintText: { color: c.textMuted, marginTop: 8, textAlign: 'center', fontSize: 13 },

    section: { marginBottom: 16, borderWidth: 1, borderColor: c.border, borderRadius: 14, padding: 12, backgroundColor: c.card },
    sectionTitle: { color: c.text, fontWeight: '700', marginBottom: 6, fontSize: 15 },
    metaText: { color: c.textMuted, marginTop: 6, fontSize: 13 },

    pagerContainer: { flex: 1 },
    pager: { flexDirection: 'row', flex: 1 },
    page: { flex: 1 },
  });
}
