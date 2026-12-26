/**
 * world.js — Lantern Vale, the open world.
 *
 * One fixed valley, 3200 by 2400, laid out from a seed so every load builds
 * the same place. It holds: a lake and a river with one bridge, dirt roads
 * joining five landmarks, forests, hills and a mountain wall along the north
 * edge, and the collision shapes that keep feet and wheels out of water and
 * trees. The minimap and the big map draw from this same data, so the map
 * always matches the world the player walks.
 */
import { makeRandom, makeNoise } from './rng.js';

export const WORLD_W = 3200;
export const WORLD_H = 2400;
export const WORLD_SEED = 20261224;

/** The valley's landmarks: name, position, what it is, and its shard. */
export const LANDMARKS = [
  { id: 'mill', name: 'Old Mill', x: 520, y: 1900, kind: 'mill', blurb: 'The mill wheel still turns, slow as a held breath.' },
  { id: 'harbor', name: 'Harbor Dock', x: 720, y: 520, kind: 'harbor', blurb: 'Small boats knock against the dock on the still lake.' },
  { id: 'circle', name: 'Stone Circle', x: 1620, y: 620, kind: 'circle', blurb: 'Seven stones, older than any road in the vale.' },
  { id: 'shrine', name: 'Lantern Shrine', x: 2720, y: 1180, kind: 'shrine', blurb: 'The Great Lantern waits here, dark and patient.' },
  { id: 'tower', name: 'Ruined Tower', x: 2420, y: 2080, kind: 'tower', blurb: 'A tower that fell a hundred years ago and never stopped falling.' },
];

/** The dirt-road network: polylines joining the landmarks, in world space. */
export const ROADS = [
  // Mill -> bridge -> shrine (the Lantern Road, the valley's spine)
  [[520, 1900], [900, 1750], [1120, 1480], [1150, 1240], [1500, 1180], [2050, 1120], [2450, 1150], [2720, 1180]],
  // Mill -> harbor (the lake road)
  [[520, 1900], [560, 1500], [600, 1100], [640, 780], [720, 520]],
  // Harbor -> stone circle (the high road)
  [[720, 520], [1050, 540], [1350, 580], [1620, 620]],
  // Stone circle -> shrine (the ridge road)
  [[1620, 620], [1950, 700], [2300, 900], [2550, 1050], [2720, 1180]],
  // Shrine -> tower (the south road)
  [[2720, 1180], [2680, 1500], [2580, 1800], [2420, 2080]],
  // Tower -> mill (the low road home)
  [[2420, 2080], [2000, 2100], [1500, 2050], [1000, 1980], [520, 1900]],
];

/** The river: a chain of points from the lake to the south edge. */
export const RIVER_POINTS = [
  [760, 380], [880, 700], [1010, 980], [1100, 1200], [1240, 1450],
  [1380, 1720], [1490, 2000], [1560, 2400],
];
/** Where the Lantern Road crosses the river. */
export const BRIDGE = { x: 1100, y: 1200, w: 150, h: 64 };
/** The lake in the north-west corner. */
export const LAKE = { x: 640, y: 330, rx: 330, ry: 220 };

/** Distance from a point to one segment of a polyline. */
export function distanceToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return Math.hypot(px - cx, py - cy);
}

/** How far a point is from the nearest road, and which road it is. */
export function distanceToRoad(x, y) {
  let best = Infinity;
  for (const road of ROADS) {
    for (let i = 0; i < road.length - 1; i++) {
      const d = distanceToSegment(x, y, road[i][0], road[i][1], road[i + 1][0], road[i + 1][1]);
      if (d < best) best = d;
    }
  }
  return best;
}

/** How far a point is from the river's centre line. */
export function distanceToRiver(x, y) {
  let best = Infinity;
  for (let i = 0; i < RIVER_POINTS.length - 1; i++) {
    const d = distanceToSegment(x, y, RIVER_POINTS[i][0], RIVER_POINTS[i][1], RIVER_POINTS[i + 1][0], RIVER_POINTS[i + 1][1]);
    if (d < best) best = d;
  }
  return best;
}

/** True when a point is in the lake ellipse. */
export function inLake(x, y) {
  const dx = (x - LAKE.x) / LAKE.rx;
  const dy = (y - LAKE.y) / LAKE.ry;
  return dx * dx + dy * dy < 1;
}

/** True when a point stands on the bridge deck. */
export function onBridge(x, y) {
  return Math.abs(x - BRIDGE.x) < BRIDGE.w / 2 && Math.abs(y - BRIDGE.y) < BRIDGE.h / 2;
}

/** True when a point is in deep water (river or lake, off the bridge). */
export function inWater(x, y) {
  if (onBridge(x, y)) return false;
  if (inLake(x, y)) return true;
  return distanceToRiver(x, y) < 46;
}

/**
 * Build the world's scattered detail from the seed: trees, flowers, stones,
 * hill bumps and the wind-cart's home. Trees keep clear of roads, water and
 * landmark clearings so the routes stay walkable.
 */
export function buildWorld() {
  const rand = makeRandom(WORLD_SEED);
  const noise = makeNoise(WORLD_SEED + 7);
  const trees = [];
  const flowers = [];
  const stones = [];
  const hills = [];

  const clearOfLandmarks = (x, y, r) => LANDMARKS.every((l) => Math.hypot(x - l.x, y - l.y) > r + 130);
  const clearOfRoad = (x, y) => distanceToRoad(x, y) > 70;
  const clearOfWater = (x, y) => !inWater(x, y) && distanceToRiver(x, y) > 90 && !inLake(x, y);

  // Forest clusters: six groves, each a scatter of trees around a centre.
  const groves = [
    [300, 900, 260], [1250, 350, 240], [2100, 350, 280],
    [300, 1400, 200], [1900, 1650, 260], [2900, 700, 220], [900, 2150, 200],
  ];
  for (const [gx, gy, gr] of groves) {
    const count = rand.int(26, 40);
    for (let i = 0; i < count; i++) {
      const a = rand.range(0, Math.PI * 2);
      const d = Math.sqrt(rand.next()) * gr;
      const x = gx + Math.cos(a) * d;
      const y = gy + Math.sin(a) * d * 0.8;
      if (x < 60 || x > WORLD_W - 60 || y < 200 || y > WORLD_H - 60) continue;
      if (!clearOfRoad(x, y) || !clearOfWater(x, y) || !clearOfLandmarks(x, y, 40)) continue;
      trees.push({ x, y, r: rand.range(13, 22), shade: rand.range(0.7, 1.15) });
    }
  }
  // Lone trees out in the open meadows.
  for (let i = 0; i < 90; i++) {
    const x = rand.range(80, WORLD_W - 80);
    const y = rand.range(220, WORLD_H - 80);
    if (!clearOfRoad(x, y) || !clearOfWater(x, y) || !clearOfLandmarks(x, y, 40)) continue;
    if (trees.some((t) => Math.hypot(t.x - x, t.y - y) < 60)) continue;
    trees.push({ x, y, r: rand.range(13, 20), shade: rand.range(0.7, 1.1) });
  }
  // Wildflowers in the meadows, denser near the roads.
  for (let i = 0; i < 420; i++) {
    const x = rand.range(60, WORLD_W - 60);
    const y = rand.range(220, WORLD_H - 60);
    if (inWater(x, y) || distanceToRiver(x, y) < 60) continue;
    flowers.push({ x, y, color: rand.pick(['#e8a2c0', '#f2d06b', '#b9a7f2', '#f2f2f2', '#e88a5a']) });
  }
  // Standing stones scattered off the roads.
  for (let i = 0; i < 60; i++) {
    const x = rand.range(100, WORLD_W - 100);
    const y = rand.range(260, WORLD_H - 100);
    if (!clearOfRoad(x, y) || !clearOfWater(x, y) || !clearOfLandmarks(x, y, 30)) continue;
    stones.push({ x, y, r: rand.range(6, 14), rot: rand.range(0, Math.PI) });
  }
  // Soft hills in the north-east quarter.
  for (let i = 0; i < 14; i++) {
    const x = rand.range(1900, 3050);
    const y = rand.range(250, 800);
    if (!clearOfRoad(x, y) || !clearOfLandmarks(x, y, 60)) continue;
    hills.push({ x, y, rx: rand.range(120, 220), ry: rand.range(60, 110) });
  }

  return {
    trees,
    flowers,
    stones,
    hills,
    noise,
    /** The wind-cart waits by the Old Mill's stable. */
    cartHome: { x: 610, y: 1830 },
    /** Where the wayfarer starts the game. */
    start: { x: 520, y: 1970 },
  };
}
