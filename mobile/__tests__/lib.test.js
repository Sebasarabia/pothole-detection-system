import { GyroService } from '../src/lib/GyroService';
import { mapMessage, MAP_HTML } from '../src/components/PotholeMap';
import { distanceMeters } from '../src/lib/geo';
import { PotholeDetector } from '../src/lib/PotholeDetector';
import { nextStreak } from '../src/lib/progressStore';
import { levelFromXp, requiredXpForLevel } from '../src/lib/xp';

const at = (latitude, longitude) => ({ latitude, longitude });
const HERE = at(-17.7833, -63.1821);

describe('distanceMeters', () => {
  it.each([
    ['north', at(-17.7823, -63.1821), 111.2],
    ['east', at(-17.7833, -63.1811), 105.9],
    ['west', at(-17.7833, -63.1831), 105.9],
    ['the same place', HERE, 0],
  ])('measures towards %s', (_, point, meters) => {
    expect(distanceMeters(HERE, point)).toBeCloseTo(meters, 0);
  });
});

describe('PotholeDetector', () => {
  const bump = { mag: 2, delta: 1.5, jerk: 80, ts: 10000 };
  const driving = { coords: HERE, speedMps: 10, timestamp: 10000 };

  it('reports a bump at the current position', () => {
    expect(new PotholeDetector().detect(bump, driving)).toMatchObject({
      lat: HERE.latitude,
      lon: HERE.longitude,
      speedKmh: 36,
    });
  });

  it.each([
    ['walking', bump, { ...driving, speedMps: 1.4 }],
    ['no position', bump, { ...driving, coords: null }],
    ['an old position', { ...bump, ts: 20000 }, driving],
    ['a position from the future', { ...bump, ts: 1000 }, driving],
    ['a smooth turn', { ...bump, jerk: 10 }, driving],
    ['a small movement', { ...bump, delta: 0.2 }, driving],
  ])('ignores %s', (_, sample, state) => {
    expect(new PotholeDetector().detect(sample, state)).toBeNull();
  });

  it('waits 3 seconds and 10 meters between potholes', () => {
    const detector = new PotholeDetector();
    const east = { ...driving, coords: at(-17.7833, -63.1811), timestamp: 15000 };
    expect(detector.detect(bump, driving)).not.toBeNull();
    expect(detector.detect({ ...bump, ts: 12000 }, east)).toBeNull();
    expect(detector.detect({ ...bump, ts: 14000 }, driving)).toBeNull();
    expect(detector.detect({ ...bump, ts: 18000 }, east)).not.toBeNull();
  });
});

describe('nextStreak', () => {
  const yesterday = { streak: 4, lastActiveDay: '2026-02-28' };
  it('follows the local calendar, also late at night', () => {
    expect(nextStreak(yesterday, new Date(2026, 1, 28, 23, 59))).toBe(4);
    expect(nextStreak(yesterday, new Date(2026, 2, 1, 0, 1))).toBe(5);
    expect(nextStreak(yesterday, new Date(2026, 2, 1, 23, 59))).toBe(5);
    expect(nextStreak(yesterday, new Date(2026, 2, 2))).toBe(1);
  });
});

test('levels match the XP they require', () => {
  for (let level = 1; level < 60; level++) {
    expect(levelFromXp(requiredXpForLevel(level))).toBe(level);
  }
});

test('reported data never becomes part of the map page', () => {
  const attack = '</script><script>alert(1)</script>';
  const event = { id: '1', ts: 0, lat: 1, lon: 2, severity: attack };
  const { events } = JSON.parse(mapMessage([event, { ...event, lat: null }], null));
  expect(events).toHaveLength(1);
  expect(MAP_HTML).not.toContain('alert(1)');
  expect(MAP_HTML).not.toContain('innerHTML');
});

test('samples that arrive late and together are measured with the sensor clock', () => {
  const samples = [];
  const gyro = new GyroService({ onSample: (sample) => samples.push(sample) });
  gyro._update({ x: 0, y: 0, z: 0, timestamp: 1 }, 5000);
  gyro._update({ x: 1, y: 0, z: 0, timestamp: 1.05 }, 5400);
  gyro._update({ x: 2, y: 0, z: 0, timestamp: 1.1 }, 5400);
  gyro._update({ x: 2, y: 0, z: 0, timestamp: 1.1 }, 5400); // a repeated sample
  expect(samples.map((s) => Math.round(s.jerk))).toEqual([20, 20]);
});
