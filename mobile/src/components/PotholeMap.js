import { useEffect, useRef } from 'react';
import { Linking } from 'react-native';
import { WebView } from 'react-native-webview';
import { eventColor } from '../lib/severity';

// The page is constant. Data only arrives as messages and is only shown as text,
// so nothing that a user reports can run as code here.
export const MAP_HTML = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
  integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="" />
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"
  integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""></script>
<style>html, body, #map { height: 100%; margin: 0; }</style>
</head>
<body>
<div id="map"></div>
<script>
  var map = L.map('map').setView([-17.7833, -63.1821], 14);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19
  }).addTo(map);
  var layer = L.layerGroup().addTo(map);
  var centered = false;

  function popup(lines) {
    var box = document.createElement('div');
    lines.forEach(function (line) {
      var row = document.createElement('div');
      row.textContent = line;
      box.appendChild(row);
    });
    return box;
  }

  function receive(message) {
    var data;
    try { data = JSON.parse(message.data); } catch (e) { return; }
    if (!data || !Array.isArray(data.events)) return;
    layer.clearLayers();
    data.events.forEach(function (e) {
      L.circleMarker([e.lat, e.lon], {
        radius: 9, color: '#ffffff', weight: 2, fillColor: e.color, fillOpacity: 1
      }).bindPopup(popup(e.lines)).addTo(layer);
    });
    if (data.user) {
      L.circleMarker(data.user, {
        radius: 6, color: '#7b61ff', fillColor: '#7b61ff', fillOpacity: 1
      }).bindPopup('Tú').addTo(layer);
      if (!centered) { centered = true; map.setView(data.user, 15); }
    }
  }
  window.addEventListener('message', receive);
  document.addEventListener('message', receive);
</script>
</body>
</html>`;

export function mapMessage(events, coords) {
  return JSON.stringify({
    user: coords ? [coords.latitude, coords.longitude] : null,
    events: events
      .filter((e) => Number.isFinite(e.lat) && Number.isFinite(e.lon))
      .map((e) => ({
        lat: e.lat,
        lon: e.lon,
        color: eventColor(e),
        lines: [
          e.severity ? `Bache: ${e.severity}` : 'Bache detectado',
          new Date(e.ts).toLocaleString(),
        ],
      })),
  });
}

export default function PotholeMap({ events, coords }) {
  const web = useRef(null);
  const message = mapMessage(events, coords);

  useEffect(() => {
    web.current?.postMessage(message);
  }, [message]);

  return (
    <WebView
      ref={web}
      source={{ html: MAP_HTML }}
      originWhitelist={['*']}
      // OpenStreetMap asks apps to identify themselves.
      applicationNameForUserAgent="PotholeDetectionSystem/0.6"
      mixedContentMode="never"
      setSupportMultipleWindows={false}
      onLoadEnd={() => web.current?.postMessage(message)}
      onShouldStartLoadWithRequest={({ url }) => {
        if (!url.startsWith('https://')) return url.startsWith('about:');
        Linking.openURL(url); // attribution links open in the browser
        return false;
      }}
    />
  );
}
