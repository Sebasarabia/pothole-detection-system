import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { levelProgress, formatLevel } from '../lib/xp';
import { getBadgeMeta } from '../lib/badges';
import { loadProgress, subscribeProgress, getProgress } from '../lib/progressStore';

export default function RewardsPanel({ colors }) {
  const styles = getStyles(colors);
  const [prog, setProg] = useState(() => ({ totalXp: 0, streak: 0, badges: [] }));

  useEffect(() => {
    let unsub = null;
    (async () => {
      await loadProgress();
      setProg({ ...getProgress() });
      unsub = subscribeProgress((p) => setProg({ ...p }));
    })();
    return () => { unsub && unsub(); };
  }, []);

  const lp = levelProgress(prog.totalXp || 0);

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Recompensas</Text>

      <View style={styles.levelRow}>
        <Text style={styles.levelText}>{formatLevel(lp.level)}</Text>
        <Text style={styles.xpText}>{lp.currentXp} / {lp.nextLevelXp} XP</Text>
      </View>

      <View style={styles.progressBarWrap}>
        <View style={[styles.progressBar, { width: `${Math.round(lp.progress01 * 100)}%` }]} />
      </View>

      <View style={styles.streakRow}>
        <Text style={styles.streakText}>🔥 Racha: {prog.streak || 0} días</Text>
      </View>

      {Array.isArray(prog.badges) && prog.badges.length > 0 ? (
        <View style={styles.badgesWrap}>
          {prog.badges.map((id) => {
            const b = getBadgeMeta(id);
            if (!b) return null;
            return (
              <View key={id} style={styles.badge}>
                <Text style={styles.badgeEmoji}>{b.emoji}</Text>
                <Text numberOfLines={1} style={styles.badgeTitle}>{b.title}</Text>
              </View>
            );
          })}
        </View>
      ) : (
        <Text style={styles.muted}>Todavía no tienes emblemas. Sigue reportando!</Text>
      )}
    </View>
  );
}

function getStyles(colors) {
  const c = colors || {
    card: '#fff',
    border: '#ddd',
    text: '#111',
    textMuted: '#666',
    accent: '#2563eb',
  };
  return StyleSheet.create({
    card: { borderWidth: 1, borderColor: c.border, borderRadius: 14, padding: 12, backgroundColor: c.card, marginBottom: 16 },
    title: { color: c.text, fontWeight: '800', marginBottom: 6 },
    levelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    levelText: { color: c.text, fontWeight: '900' },
    xpText: { color: c.textMuted, fontWeight: '700' },
    progressBarWrap: { height: 10, backgroundColor: c.border, borderRadius: 999, overflow: 'hidden', marginTop: 8 },
    progressBar: { height: 10, backgroundColor: c.accent },
    streakRow: { marginTop: 10 },
    streakText: { color: c.text, fontWeight: '700' },
    badgesWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
    badge: { borderWidth: 1, borderColor: c.border, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 10, alignItems: 'center' },
    badgeEmoji: { fontSize: 18 },
    badgeTitle: { color: c.text, fontWeight: '700', marginTop: 4, maxWidth: 120 },
    muted: { color: c.textMuted, marginTop: 6, fontSize: 13 },
  });
}


