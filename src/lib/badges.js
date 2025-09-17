// Static badge catalog and evaluation helpers
// Each badge has: id, title, desc, emoji, check(progress)

import { levelFromXp } from './xp';

export const BADGES = [
  {
    id: 'first_auto',
    title: 'First Auto Detect',
    desc: 'Detect your first pothole automatically',
    emoji: '🚗',
    check: (p) => (p?.counts?.auto || 0) >= 1,
  },
  {
    id: 'auto_10',
    title: 'Reliable Sensor',
    desc: '10 automatic detections',
    emoji: '🎯',
    check: (p) => (p?.counts?.auto || 0) >= 10,
  },
  {
    id: 'first_manual',
    title: 'First Manual Report',
    desc: 'Submit your first approved manual report',
    emoji: '📸',
    check: (p) => (p?.counts?.manual || 0) >= 1,
  },
  {
    id: 'manual_10',
    title: 'Community Helper',
    desc: '10 approved manual reports',
    emoji: '🤝',
    check: (p) => (p?.counts?.manual || 0) >= 10,
  },
  {
    id: 'severe_first',
    title: 'Severe Spotter',
    desc: 'Report a severe pothole',
    emoji: '⚠️',
    check: (p) => (p?.counts?.manualSevere || 0) >= 1,
  },
  {
    id: 'streak_3',
    title: '3-Day Streak',
    desc: 'Contribute three days in a row',
    emoji: '🔥',
    check: (p) => (p?.streak || 0) >= 3,
  },
  {
    id: 'streak_7',
    title: '7-Day Streak',
    desc: 'Contribute seven days in a row',
    emoji: '🔥🔥',
    check: (p) => (p?.streak || 0) >= 7,
  },
  {
    id: 'streak_30',
    title: '30-Day Streak',
    desc: 'Thirty-day contribution streak',
    emoji: '🏆',
    check: (p) => (p?.streak || 0) >= 30,
  },
  {
    id: 'level_5',
    title: 'Level 5',
    desc: 'Reach level 5',
    emoji: '⭐️',
    check: (p) => levelFromXp(p?.totalXp || 0) >= 5,
  },
  {
    id: 'level_10',
    title: 'Level 10',
    desc: 'Reach level 10',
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

export function getBadgeMeta(id) {
  return BADGES.find((b) => b.id === id) || null;
}


