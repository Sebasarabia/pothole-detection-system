import React from 'react';
import { Pressable, Text, StyleSheet, View } from 'react-native';

export default function RecordButton({ recording, onPress }) {
  return (
    <View style={styles.wrap}>
      <Pressable onPress={onPress} style={[styles.btn, recording ? styles.stop : styles.start]}>
        <Text style={styles.txt}>{recording ? 'Stop' : 'Start'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', marginVertical: 12 },
  btn: { paddingVertical: 14, paddingHorizontal: 28, borderRadius: 999, elevation: 2 },
  start: { backgroundColor: '#0a7ea4' },
  stop: { backgroundColor: '#d13b3b' },
  txt: { color: 'white', fontWeight: '700', fontSize: 16 },
});
