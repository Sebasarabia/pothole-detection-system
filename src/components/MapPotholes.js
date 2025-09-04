import React, { useMemo, useRef, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

// Simple Leaflet + OpenStreetMap map rendered in a WebView (no API keys)
export default function MapPotholes({ region, initialRegion, onRegionChangeComplete, userCoords, events = [] }) {
  const webRef = useRef(null);

  const center = useMemo(() => {
    const lat = initialRegion?.latitude ?? userCoords?.latitude ?? 0;
    const lon = initialRegion?.longitude ?? userCoords?.longitude ?? 0;
    // Approximate zoom from latitudeDelta/longitudeDelta if available
    const delta = Math.min(
      initialRegion?.latitudeDelta ?? Infinity,
      initialRegion?.longitudeDelta ?? Infinity,
    );
    let zoom = 14; // sensible default for city-level view
    if (isFinite(delta)) {
      zoom = Math.max(1, Math.min(19, Math.round(Math.log2(360 / delta))));
    }
    return { lat, lon, zoom };
  }, [initialRegion, userCoords]);

  const initialData = useMemo(() => ({
    userCoords: userCoords ? { latitude: userCoords.latitude, longitude: userCoords.longitude } : null,
    events,
  }), [userCoords, events]);

  const html = useMemo(() => `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
    <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin=""/>
    <style>
      html, body, #map { height: 100%; margin: 0; padding: 0; background: #f0f2f7; }
      .leaflet-container { font: 12px/1.4 -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif; }
      .user-dot { width: 10px; height: 10px; margin-left: -5px; margin-top: -5px; background: #7b61ff; border-radius: 50%; border: 2px solid #fff; box-shadow: 0 0 2px rgba(0,0,0,0.25); }
    </style>
  </head>
  <body>
    <div id="map"></div>
    <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""></script>
    <script>
      (function() {
        const RNW = window.ReactNativeWebView;
        const map = L.map('map', { zoomControl: true }).setView([${center.lat}, ${center.lon}], ${center.zoom});
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 19,
          tileSize: 256,
          crossOrigin: true
        }).addTo(map);

        const markers = [];
        function clearMarkers() { while (markers.length) { const m = markers.pop(); map.removeLayer(m); } }
        function userMarker(lat, lon) {
          const icon = L.divIcon({ className: 'user-dot' });
          return L.marker([lat, lon], { icon });
        }
        function updateData(data) {
          clearMarkers();
          if (data && data.userCoords && isFinite(data.userCoords.latitude) && isFinite(data.userCoords.longitude)) {
            const u = userMarker(data.userCoords.latitude, data.userCoords.longitude).addTo(map);
            u.bindPopup('You');
            markers.push(u);
          }
          (data && Array.isArray(data.events) ? data.events : []).forEach(e => {
            if (e && isFinite(e.lat) && isFinite(e.lon)) {
              const m = L.marker([e.lat, e.lon]).addTo(map);
              const title = 'Pothole Δ=' + e.delta + (e.jerk ? ' • |dω/dt|=' + e.jerk : '');
              const desc = new Date(e.ts).toLocaleTimeString() + (e.speedKmh ? ' • ' + e.speedKmh + ' km/h' : '');
              m.bindPopup('<b>' + title + '</b><br/>' + desc);
              markers.push(m);
            }
          });
        }

        // Initial draw
        updateData(${JSON.stringify(initialData)});

        // Receive updates from React Native (compat across platforms)
        function onMsg(ev){
          try {
            const msg = JSON.parse(ev.data);
            if (msg && msg.type === 'update') updateData(msg.payload || {});
          } catch (e) {}
        }
        window.addEventListener('message', onMsg);
        document.addEventListener('message', onMsg);

        // Optionally notify RN when map move ends (kept minimal, only if handler exists)
        ${onRegionChangeComplete ? `map.on('moveend', function(){
          const c = map.getCenter();
          const z = map.getZoom();
          const latDelta = 360 / Math.pow(2, z);
          const lonDelta = 360 / Math.pow(2, z);
          const region = { latitude: c.lat, longitude: c.lng, latitudeDelta: latDelta, longitudeDelta: lonDelta };
          if (RNW && RNW.postMessage) RNW.postMessage(JSON.stringify({ type: 'region', payload: region }));
        });` : ''}
      })();
    </script>
  </body>
</html>`
  , [center, initialData, onRegionChangeComplete]);

  // Push incremental updates to the WebView (user location + events)
  useEffect(() => {
    const payload = { userCoords: userCoords ? { latitude: userCoords.latitude, longitude: userCoords.longitude } : null, events };
    const msg = JSON.stringify({ type: 'update', payload });
    webRef.current?.postMessage?.(msg);
  }, [userCoords, events]);

  return (
    <View style={styles.wrap}>
      <WebView
        ref={webRef}
        originWhitelist={["*"]}
        source={{ html }}
        style={styles.map}
        javaScriptEnabled
        domStorageEnabled
        mixedContentMode="always"
        onMessage={(e) => {
          try {
            const data = JSON.parse(e.nativeEvent.data);
            if (data?.type === 'region' && typeof onRegionChangeComplete === 'function') {
              onRegionChangeComplete(data.payload);
            }
          } catch {}
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  map: { flex: 1 },
});
