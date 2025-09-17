// Progress store with streaks, XP, and badges
import { XpEvent, xpForEvent, levelFromXp } from './xp';
import { evaluateBadges } from './badges';
import storage from './storage';

const STORE_KEY = 'progress_v1';

const defaultProgress = () => ({
  totalXp: 0,
  streak: 0,
  lastActiveDay: null, // 'YYYY-MM-DD'
  counts: { auto: 0, manual: 0, manualSevere: 0 },
  badges: [], // array of badge ids
});

let progress = defaultProgress();
let loaded = false;
const listeners = new Set();

function emit(change) {
  for (const l of listeners) {
    try { l(progress, change); } catch (_) {}
  }
}

export async function loadProgress() {
  if (loaded) return progress;
  try {
    const raw = await storage.getItem(STORE_KEY);
    if (raw) {
      const obj = JSON.parse(raw);
      progress = { ...defaultProgress(), ...obj, counts: { ...defaultProgress().counts, ...(obj?.counts || {}) }, badges: Array.isArray(obj?.badges) ? obj.badges : [] };
    }
  } catch (_) {}
  loaded = true;
  return progress;
}

async function saveProgress() {
  try { await storage.setItem(STORE_KEY, JSON.stringify(progress)); } catch (_) {}
}

export function subscribeProgress(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getProgress() {
  return progress;
}

function formatDay(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseDay(str) {
  if (!str) return null;
  const [y, m, d] = str.split('-').map((n) => parseInt(n, 10));
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function diffDays(a, b) {
  const MS = 24 * 60 * 60 * 1000;
  const a0 = new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime();
  const b0 = new Date(b.getFullYear(), b.getMonth(), b.getDate()).getTime();
  return Math.round((a0 - b0) / MS);
}

function updateStreak(nowDay) {
  const lastDay = parseDay(progress.lastActiveDay);
  if (!lastDay) {
    progress.streak = 1;
    progress.lastActiveDay = nowDay;
    return;
  }
  const diff = diffDays(new Date(nowDay), lastDay);
  if (diff === 0) {
    // same day, keep streak
    return;
  }
  if (diff === 1) {
    progress.streak = Math.max(1, (progress.streak || 0) + 1);
  } else {
    progress.streak = 1;
  }
  progress.lastActiveDay = nowDay;
}

export async function awardEvent(event, meta = {}) {
  await loadProgress();
  const now = new Date();
  const nowDay = formatDay(now);
  updateStreak(nowDay);

  const deltaXp = xpForEvent(event);
  progress.totalXp = Math.max(0, (progress.totalXp || 0) + deltaXp);
  if (event === XpEvent.AutoDetected) progress.counts.auto += 1;
  if (event === XpEvent.ManualApproved) progress.counts.manual += 1;
  if (event === XpEvent.ManualSevereApproved) { progress.counts.manual += 1; progress.counts.manualSevere += 1; }

  const beforeLevel = levelFromXp((progress.totalXp || 0) - deltaXp);
  const afterLevel = levelFromXp(progress.totalXp || 0);

  const newBadges = evaluateBadges(progress);
  if (newBadges.length) {
    const set = new Set(progress.badges);
    for (const id of newBadges) set.add(id);
    progress.badges = Array.from(set);
  }

  await saveProgress();
  emit({ type: 'award', event, deltaXp, levelUp: afterLevel > beforeLevel, newBadges, meta });
  return { deltaXp, levelUp: afterLevel > beforeLevel, newBadges, totalXp: progress.totalXp };
}

export { XpEvent };


