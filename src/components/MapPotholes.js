import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

export default function MapPotholes({ region, initialRegion, onRegionChangeComplete, userCoords, events }) {
  return (
    <View style={styles.wrap}>
      <MapView
        style={styles.map}
        {...(region ? { region } : {})}
        {...(initialRegion ? { initialRegion } : {})}
        onRegionChangeComplete={onRegionChangeComplete}
      >
        {userCoords && (
          <Marker
            coordinate={{ latitude: userCoords.latitude, longitude: userCoords.longitude }}
            title="You"
            description="Current location"
            pinColor={Platform.OS === 'ios' ? 'purple' : undefined}
          />
        )}
        {events.map((e) =>
          e.lat && e.lon ? (
            <Marker
              key={e.id}
              coordinate={{ latitude: e.lat, longitude: e.lon }}
              title={`Pothole Δ=${e.delta}${e.jerk ? ` • |dω/dt|=${e.jerk}` : ''}`}
              description={`${new Date(e.ts).toLocaleTimeString()}${e.speedKmh ? ` • ${e.speedKmh} km/h` : ''}`}
            />
          ) : null
        )}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  map: { flex: 1 },
});
