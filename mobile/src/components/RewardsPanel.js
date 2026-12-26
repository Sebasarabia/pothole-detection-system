import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getBadge } from '../lib/badges';
import { getProgress, loadProgress, subscribeProgress } from '../lib/progressStore';
import { levelProgress } from '../lib/xp';

export default function RewardsPanel({ theme }) {
  const { styles, colors } = theme;
  const [progress, setProgress] = useState(getProgress);

  useEffect(() => {
    const unsubscribe = subscribeProgress(setProgress);
    loadProgress().then(setProgress);
    return unsubscribe;
  }, []);

  const level = levelProgress(progress.totalXp);
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Recompensas</Text>
      <Text style={styles.muted}>
        Nivel {level.level} · {level.currentXp} / {level.nextLevelXp} XP · 🔥 Racha:{' '}
        {progress.streak} días
      </Text>
      <View style={[local.bar, { backgroundColor: colors.border }]}>
        <View
          style={[
            local.bar,
            local.fill,
            { backgroundColor: colors.accent, width: `${Math.round(level.progress01 * 100)}%` },
          ]}
        />
      </View>
      {progress.badges.length === 0 ? (
        <Text style={styles.muted}>Todavía no tienes emblemas. ¡Sigue reportando!</Text>
      ) : (
        <View style={local.badges}>
          {progress.badges.map((id) => {
            const badge = getBadge(id);
            return (
              badge && (
                <Text key={id} style={styles.muted}>
                  {badge.emoji} {badge.title}
                </Text>
              )
            );
          })}
        </View>
      )}
    </View>
  );
}

const local = StyleSheet.create({
  bar: { height: 10, borderRadius: 999, marginTop: 8, overflow: 'hidden' },
  fill: { marginTop: 0 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8 },
});
