// Points, streaks and badges. Stored only on this phone.
import { evaluateBadges } from './badges';
import storage from './storage';
import { XpEvent, xpForEvent } from './xp';

const KEY = 'progress_v1';
const EMPTY = {
  totalXp: 0,
  streak: 0,
  lastActiveDay: null, // local date, 'YYYY-MM-DD'
  counts: { auto: 0, manual: 0, manualSevere: 0 },
  badges: [],
};

let progress = EMPTY;
let loading = null;
const listeners = new Set();

export function loadProgress() {
  loading ??= storage.getItem(KEY).then((raw) => {
    try {
      const saved = JSON.parse(raw) ?? {};
      progress = { ...EMPTY, ...saved, counts: { ...EMPTY.counts, ...saved.counts } };
    } catch {
      progress = EMPTY; // unreadable data: start again
    }
  });
  return loading.then(() => progress);
}

export const getProgress = () => progress;

export function subscribeProgress(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const formatDay = (date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-');

/** The streak after activity on `now`, using the calendar of the phone. */
export function nextStreak({ streak, lastActiveDay }, now) {
  if (lastActiveDay === formatDay(now)) return streak;
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  return lastActiveDay === formatDay(yesterday) ? streak + 1 : 1;
}

export async function awardEvent(event, now = new Date()) {
  await loadProgress();
  const severe = event === XpEvent.ManualSevereApproved;
  const { auto, manual, manualSevere } = progress.counts;
  const updated = {
    ...progress,
    totalXp: progress.totalXp + xpForEvent(event),
    streak: nextStreak(progress, now),
    lastActiveDay: formatDay(now),
    counts: {
      auto: auto + (event === XpEvent.AutoDetected ? 1 : 0),
      manual: manual + (severe || event === XpEvent.ManualApproved ? 1 : 0),
      manualSevere: manualSevere + (severe ? 1 : 0),
    },
  };
  progress = { ...updated, badges: [...updated.badges, ...evaluateBadges(updated)] };
  listeners.forEach((listener) => listener(progress));
  await storage.setItem(KEY, JSON.stringify(progress));
}

export { XpEvent };
