/**
 * vehicle.js — the wind-cart.
 *
 * A sail-cart parked by the Old Mill's stable. Press E beside it to climb
 * aboard: the cart is much faster than walking, but it is wide, it turns
 * slower, and it cannot leave the roads for the deep forest — and it can
 * only cross the river on the Old Bridge, which is what makes the route
 * choice matter. Press E again to step off wherever the cart stands.
 * The cart is the game's vehicle: the valley can be crossed on foot, or
 * by wind-cart, and the two feel different.
 */
import { tryMove, clamp } from './player.js';
import { inWater, onBridge } from './world.js';

export const CART_SPEED = 430;
export const CART_RADIUS = 22;

/** A fresh wind-cart parked at its home by the mill. */
export function makeCart(home) {
  return {
    x: home.x,
    y: home.y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    mounted: false,
    sailPhase: 0,
  };
}

/** True when the wayfarer stands close enough to climb aboard. */
export function nearCart(player, cart) {
  return Math.hypot(player.x - cart.x, player.y - cart.y) < 54;
}

/**
 * Climb aboard or step off. Mounting snaps Wren onto the cart; dismounting
 * puts Wren beside it, on the side the cart is not facing, and the cart
 * stays where it stopped.
 */
export function toggleMount(player, cart) {
  if (!cart.mounted && nearCart(player, cart)) {
    cart.mounted = true;
    player.mounted = true;
    player.x = cart.x;
    player.y = cart.y;
    return 'mounted';
  }
  if (cart.mounted) {
    cart.mounted = false;
    player.mounted = false;
    player.x = cart.x + Math.cos(cart.angle + Math.PI / 2) * 40;
    player.y = cart.y + Math.sin(cart.angle + Math.PI / 2) * 40;
    player.vx = 0;
    player.vy = 0;
    return 'dismounted';
  }
  return null;
}

/**
 * Step the cart one frame: steering turns the cart toward the keys, the
 * sail pushes it forward, and the river stops it everywhere except the
 * bridge — a cart that tries the ford slides along the bank instead.
 * The cart uses the same collision as the wayfarer, with its wider radius,
 * so trees and the mountain wall block it too.
 */
export function updateCart(cart, player, input, dt, trees) {
  if (!cart.mounted) {
    cart.sailPhase += dt * 0.6;
    return;
  }
  let ix = 0;
  let iy = 0;
  if (input.left) ix -= 1;
  if (input.right) ix += 1;
  if (input.up) iy -= 1;
  if (input.down) iy += 1;
  const len = Math.hypot(ix, iy);
  if (len > 0) {
    const want = Math.atan2(iy, ix);
    let diff = want - cart.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    cart.angle += clamp(diff, -2.6 * dt, 2.6 * dt);
    const speed = CART_SPEED;
    cart.vx += (Math.cos(cart.angle) * speed - cart.vx) * Math.min(1, 3.2 * dt);
    cart.vy += (Math.sin(cart.angle) * speed - cart.vy) * Math.min(1, 3.2 * dt);
  } else {
    cart.vx *= Math.max(0, 1 - 2.4 * dt);
    cart.vy *= Math.max(0, 1 - 2.4 * dt);
  }
  const moved = tryMove(cart, cart.vx * dt, cart.vy * dt, trees, CART_RADIUS);
  if (!moved) {
    cart.vx *= 0.5;
    cart.vy *= 0.5;
  }
  // The river is a wall for wheels: only the bridge deck lets it through.
  if (inWater(cart.x, cart.y) && !onBridge(cart.x, cart.y)) {
    cart.x -= cart.vx * dt;
    cart.y -= cart.vy * dt;
    cart.vx *= 0.4;
    cart.vy *= 0.4;
  }
  player.x = cart.x;
  player.y = cart.y;
  player.facing = cart.angle;
  player.moving = Math.hypot(cart.vx, cart.vy) > 20;
  player.running = false;
  cart.sailPhase += dt * (player.moving ? 6 : 1.5);
}
