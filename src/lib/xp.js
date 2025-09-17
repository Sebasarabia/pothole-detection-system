// XP and Leveling utilities (static logic)
// Awards:
// - Auto-detected pothole: 5 XP
// - Manual report approved: 10 XP
// - Manual report severe (approved): 15 XP

// Exported constants for reuse in UI logic
export const XP_AUTO_DETECTED = 5;
export const XP_MANUAL_APPROVED = 10;
export const XP_MANUAL_SEVERE_APPROVED = 15;

// Leveling curve: level 2 at 20 XP, then logarithmic escalation.
// We design a smooth function for required XP to reach a given level L (integer >= 1):
// reqXP(L) gives the total XP required to reach level L from level 1.
// Constraints:
// - reqXP(1) = 0
// - reqXP(2) = 20
// - Growth increases with L but sub-quadratic; we use: reqXP(L) = base * (L - 1) * (1 + k * ln(L))
// Choose base=20 to satisfy reqXP(2)=20, and k=1.2 for steeper later levels.
const BASE_XP = 20; // XP from level 1 -> 2
const LOG_GROWTH_K = 1.2; // log growth factor

// Natural log helper
function ln(x) {
  return Math.log(x);
}

// Total XP required to be at level L
export function requiredXpForLevel(level) {
  const L = Math.max(1, Math.floor(level));
  if (L <= 1) return 0;
  return Math.round(BASE_XP * (L - 1) * (1 + LOG_GROWTH_K * ln(L)));
}

// Compute level from total XP (inverse via search)
export function levelFromXp(totalXp) {
  const xp = Math.max(0, Math.floor(totalXp || 0));
  // Fast path small levels
  if (xp < requiredXpForLevel(2)) return 1;
  // Exponential search to bracket level
  let low = 1;
  let high = 2;
  while (requiredXpForLevel(high) <= xp) {
    low = high;
    high = Math.min(10000, Math.floor(high * 2));
    if (high >= 10000) break;
  }
  // Binary search within [low, high]
  while (low + 1 < high) {
    const mid = Math.floor((low + high) / 2);
    const req = requiredXpForLevel(mid);
    if (req <= xp) low = mid; else high = mid;
  }
  return low;
}

// Progress within current level [0..1]
export function levelProgress(totalXp) {
  const xp = Math.max(0, Math.floor(totalXp || 0));
  const lvl = levelFromXp(xp);
  const curReq = requiredXpForLevel(lvl);
  const nextReq = requiredXpForLevel(lvl + 1);
  const span = Math.max(1, nextReq - curReq);
  return {
    level: lvl,
    currentXp: xp - curReq,
    nextLevelXp: span,
    progress01: Math.min(1, Math.max(0, (xp - curReq) / span)),
  };
}

// Utility to add XP given an event type
export const XpEvent = Object.freeze({
  AutoDetected: 'auto_detected',
  ManualApproved: 'manual_approved',
  ManualSevereApproved: 'manual_severe_approved',
});

export function xpForEvent(event) {
  switch (event) {
    case XpEvent.AutoDetected: return XP_AUTO_DETECTED;
    case XpEvent.ManualApproved: return XP_MANUAL_APPROVED;
    case XpEvent.ManualSevereApproved: return XP_MANUAL_SEVERE_APPROVED;
    default: return 0;
  }
}

// Example formatter for UI badges
export function formatLevel(level) {
  return `Lv ${Math.max(1, Math.floor(level))}`;
}
