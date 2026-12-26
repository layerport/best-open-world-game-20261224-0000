/**
 * player.js — Wren, the wayfarer.
 *
 * Walks the valley on foot: WASD or arrows to move, Shift to run while
 * stamina lasts. Movement has weight — acceleration, a little slide, and a
 * bob that the renderer reads — and the world pushes back: water, trees,
 * buildings and the mountain wall all block the way, so the roads and the
 * bridge stay the sensible routes. The cart (vehicle.js) borrows this same
 * collision when Wren rides it.
 */
import { WORLD_W, WORLD_H, inWater, onBridge } from './world.js';

export const WALK_SPEED = 175;
export const RUN_SPEED = 265;
export const PLAYER_RADIUS = 14;

/** Clamp a value into [min, max]. */
export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

/** A fresh wayfarer standing at the world's start point. */
export function makePlayer(start) {
  return {
    x: start.x,
    y: start.y,
    vx: 0,
    vy: 0,
    facing: -Math.PI / 2,
    moving: false,
    running: false,
    stamina: 1,
    bobPhase: 0,
    mounted: false,
  };
}

/**
 * Try to move a circle through the world: axis-separated so Wren slides
 * along walls instead of sticking to them. Returns true when the circle
 * moved at all. Trees block as circles, water blocks except on the bridge,
 * and the world edges and the mountain wall block everything.
 */
export function tryMove(body, dx, dy, trees, radius) {
  let moved = false;
  const blocked = (x, y) => {
    if (x < 30 || x > WORLD_W - 30 || y < 190 || y > WORLD_H - 30) return true;
    if (inWater(x, y) && !onBridge(x, y)) return true;
    for (const t of trees) {
      if (Math.hypot(x - t.x, y - t.y) < t.r * 0.7 + radius) return true;
    }
    return false;
  };
  if (dx !== 0 && !blocked(body.x + dx, body.y)) {
    body.x += dx;
    moved = true;
  }
  if (dy !== 0 && !blocked(body.x, body.y + dy)) {
    body.y += dy;
    moved = true;
  }
  return moved;
}

/**
 * Step the wayfarer one frame: read the keys, accelerate toward the wanted
 * velocity, drain stamina while running and refill it while walking, and
 * keep the bob phase turning while moving so the walk reads on screen.
 * When mounted, the cart drives instead and this step does nothing.
 */
export function updatePlayer(player, input, dt, trees) {
  if (player.mounted) return;
  let ix = 0;
  let iy = 0;
  if (input.left) ix -= 1;
  if (input.right) ix += 1;
  if (input.up) iy -= 1;
  if (input.down) iy += 1;
  const len = Math.hypot(ix, iy);
  if (len > 0) {
    ix /= len;
    iy /= len;
  }
  const wantRun = input.run && player.stamina > 0.05 && len > 0;
  const speed = wantRun ? RUN_SPEED : WALK_SPEED;
  if (wantRun) player.stamina = Math.max(0, player.stamina - dt * 0.22);
  else player.stamina = Math.min(1, player.stamina + dt * 0.13);

  const accel = 1400;
  player.vx += (ix * speed - player.vx) * Math.min(1, (accel / speed) * dt);
  player.vy += (iy * speed - player.vy) * Math.min(1, (accel / speed) * dt);
  const moved = tryMove(player, player.vx * dt, player.vy * dt, trees, PLAYER_RADIUS);
  player.moving = moved && Math.hypot(player.vx, player.vy) > 20;
  player.running = wantRun && player.moving;
  if (player.moving) {
    player.facing = Math.atan2(player.vy, player.vx);
    player.bobPhase += dt * (player.running ? 13 : 9);
  } else {
    player.vx = 0;
    player.vy = 0;
  }
}
