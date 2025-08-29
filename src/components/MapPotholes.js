import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

export default function MapPotholes({ region, onRegionChangeComplete, userCoords, events }) {
  return (
    <View style={styles.wrap}>
      <MapView style={styles.map} region={region} onRegionChangeComplete={onRegionChangeComplete}>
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
              title={`Pothole (${e.delta})`}
              description={new Date(e.ts).toLocaleTimeString()}
            />
          ) : null
        )}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 220, borderRadius: 16, overflow: 'hidden', marginHorizontal: 16, marginTop: 8, borderWidth: 1, borderColor: '#243249' },
  map: { flex: 1 },
});