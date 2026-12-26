/**
 * rng.js — one small seeded random generator for the whole game.
 *
 * The world is laid out from a fixed seed, so every load of the game builds
 * the same valley: the same roads, the same river, the same trees. That is
 * what makes the screenshots reproducible and the map match the world.
 * Mulberry32 is tiny, fast and good enough for placement noise.
 */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random helper bound to one generator: ranges, picks and coin flips. */
export function makeRandom(seed) {
  const next = mulberry32(seed);
  return {
    next,
    /** A float in [min, max). */
    range(min, max) {
      return min + next() * (max - min);
    },
    /** An integer in [min, max]. */
    int(min, max) {
      return Math.floor(min + next() * (max - min + 1));
    },
    /** One element of an array, uniformly. */
    pick(items) {
      return items[Math.floor(next() * items.length)];
    },
    /** True with probability p. */
    chance(p) {
      return next() < p;
    },
  };
}

/** A value-noise field over the world, for grass patches and hill shading. */
export function makeNoise(seed) {
  const rand = makeRandom(seed);
  const grid = [];
  const cols = 48;
  const rows = 36;
  for (let y = 0; y <= rows; y++) {
    const row = [];
    for (let x = 0; x <= cols; x++) row.push(rand.next());
    grid.push(row);
  }
  const smooth = (t) => t * t * (3 - 2 * t);
  return function noiseAt(x, y) {
    const gx = Math.max(0, Math.min(cols - 0.001, (x / 3200) * cols));
    const gy = Math.max(0, Math.min(rows - 0.001, (y / 2400) * rows));
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const fx = smooth(gx - x0);
    const fy = smooth(gy - y0);
    const a = grid[y0][x0];
    const b = grid[y0][x0 + 1];
    const c = grid[y0 + 1][x0];
    const d = grid[y0 + 1][x0 + 1];
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}
