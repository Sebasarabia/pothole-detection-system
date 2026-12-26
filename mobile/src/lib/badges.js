// Static badge catalog and evaluation helpers
// Each badge has: id, title, desc, emoji, check(progress)

import { levelFromXp } from './xp';

export const BADGES = [
  {
    id: 'first_auto',
    title: 'Primera detección',
    desc: 'Detecta tu primer bache automáticamente',
    emoji: '🚗',
    check: (p) => (p?.counts?.auto || 0) >= 1,
  },
  {
    id: 'auto_10',
    title: 'Sensor confiable',
    desc: '10 detecciones automáticas',
    emoji: '🎯',
    check: (p) => (p?.counts?.auto || 0) >= 10,
  },
  {
    id: 'first_manual',
    title: 'Primer reporte',
    desc: 'Envía tu primer reporte manual',
    emoji: '📸',
    check: (p) => (p?.counts?.manual || 0) >= 1,
  },
  {
    id: 'manual_10',
    title: 'Ayuda a la comunidad',
    desc: '10 reportes manuales',
    emoji: '🤝',
    check: (p) => (p?.counts?.manual || 0) >= 10,
  },
  {
    id: 'severe_first',
    title: 'Ojo de águila',
    desc: 'Reporta un bache severo',
    emoji: '⚠️',
    check: (p) => (p?.counts?.manualSevere || 0) >= 1,
  },
  {
    id: 'streak_3',
    title: 'Racha de 3 días',
    desc: 'Colabora tres días seguidos',
    emoji: '🔥',
    check: (p) => (p?.streak || 0) >= 3,
  },
  {
    id: 'streak_7',
    title: 'Racha de 7 días',
    desc: 'Colabora siete días seguidos',
    emoji: '🔥🔥',
    check: (p) => (p?.streak || 0) >= 7,
  },
  {
    id: 'streak_30',
    title: 'Racha de 30 días',
    desc: 'Colabora treinta días seguidos',
    emoji: '🏆',
    check: (p) => (p?.streak || 0) >= 30,
  },
  {
    id: 'level_5',
    title: 'Nivel 5',
    desc: 'Llega al nivel 5',
    emoji: '⭐️',
    check: (p) => levelFromXp(p?.totalXp || 0) >= 5,
  },
  {
    id: 'level_10',
    title: 'Nivel 10',
    desc: 'Llega al nivel 10',
    emoji: '🌟',
    check: (p) => levelFromXp(p?.totalXp || 0) >= 10,
  },
];

export function evaluateBadges(progress) {
  const unlocked = new Set(progress?.badges || []);
  const newlyEarned = [];
  for (const b of BADGES) {
    if (!unlocked.has(b.id) && b.check(progress)) {
      newlyEarned.push(b.id);
    }
  }
  return newlyEarned;
}

export function getBadge(id) {
  return BADGES.find((b) => b.id === id) || null;
}
