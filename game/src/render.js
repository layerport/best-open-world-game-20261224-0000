/**
 * render.js — what the valley looks like.
 *
 * A 2D canvas camera that follows the wayfarer with a little lookahead, so
 * the distance ahead stays in frame. The world is drawn in layers: grass
 * and noise, hills, the lake and the river, dirt roads with dashed centres,
 * the bridge, trees and stones, the five landmarks with their names, the
 * sunshards, the wayfarer and the wind-cart, and finally the day-night
 * tint with lantern glow. Every landmark is drawn to read at a glance,
 * even when the screenshot is shrunk to a contact sheet.
 */
import {
  WORLD_W, WORLD_H, LANDMARKS, ROADS, RIVER_POINTS, BRIDGE, LAKE,
  distanceToRoad, distanceToRiver,
} from './world.js';
import { clamp } from './player.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

/** A fresh camera centred on a point. */
export function makeCamera(x, y) {
  return { x, y, tx: x, ty: y };
}

/** Ease the camera toward its target and keep it inside the world. */
export function updateCamera(camera, targetX, targetY, lookX, lookY, dt) {
  camera.tx = clamp(targetX + lookX, VIEW_W / 2 - 80, WORLD_W - VIEW_W / 2 + 80);
  camera.ty = clamp(targetY + lookY, VIEW_H / 2 - 60, WORLD_H - VIEW_H / 2 + 60);
  const k = Math.min(1, 5 * dt);
  camera.x += (camera.tx - camera.x) * k;
  camera.y += (camera.ty - camera.y) * k;
}

/** The day-night cycle: 0 is midnight, 0.25 dawn, 0.5 noon, 0.75 dusk. */
export function daylightAt(timeOfDay) {
  const t = timeOfDay % 1;
  const sun = 0.5 + 0.5 * Math.sin((t - 0.25) * Math.PI * 2);
  return 0.15 + 0.85 * sun;
}

/** Draw one polyline as a smooth path through its points. */
function tracePath(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length - 1; i++) {
    const mx = (points[i][0] + points[i + 1][0]) / 2;
    const my = (points[i][1] + points[i + 1][1]) / 2;
    ctx.quadraticCurveTo(points[i][0], points[i][1], mx, my);
  }
  ctx.lineTo(points[points.length - 1][0], points[points.length - 1][1]);
}

/** The grass: a base green broken by the noise field into soft meadow blobs. */
function drawGrass(ctx, world, left, top, right, bottom) {
  ctx.fillStyle = '#5d7a3a';
  ctx.fillRect(left, top, right - left, bottom - top);
  const step = 64;
  for (let y = Math.max(0, Math.floor(top / step) * step); y < bottom; y += step) {
    for (let x = Math.max(0, Math.floor(left / step) * step); x < right; x += step) {
      const n = world.noise(x + step / 2, y + step / 2);
      if (n > 0.62) {
        ctx.fillStyle = n > 0.78 ? 'rgba(140, 170, 80, 0.45)' : 'rgba(70, 105, 50, 0.4)';
        ctx.beginPath();
        ctx.ellipse(x + step / 2, y + step / 2, 46, 40, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

/** Hills, the lake and the river, with a shimmer that moves with time. */
function drawWaterAndHills(ctx, world, time, left, top, right, bottom) {
  for (const hill of world.hills) {
    if (hill.x + hill.rx < left || hill.x - hill.rx > right || hill.y + hill.ry < top || hill.y - hill.ry > bottom) continue;
    ctx.fillStyle = 'rgba(90, 120, 60, 0.55)';
    ctx.beginPath();
    ctx.ellipse(hill.x, hill.y, hill.rx, hill.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(150, 180, 95, 0.35)';
    ctx.beginPath();
    ctx.ellipse(hill.x - hill.rx * 0.25, hill.y - hill.ry * 0.3, hill.rx * 0.55, hill.ry * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // The lake, with a soft shore ring.
  ctx.fillStyle = '#7fae9e';
  ctx.beginPath();
  ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx + 14, LAKE.ry + 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d94a8';
  ctx.beginPath();
  ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  // The river, a wide blue band with a moving highlight.
  ctx.strokeStyle = '#5d94a8';
  ctx.lineWidth = 92;
  ctx.lineCap = 'round';
  tracePath(ctx, RIVER_POINTS);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(220, 240, 245, 0.35)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  for (let i = 0; i < RIVER_POINTS.length - 1; i++) {
    const [x1, y1] = RIVER_POINTS[i];
    const [x2, y2] = RIVER_POINTS[i + 1];
    const wob = Math.sin(time * 1.4 + i * 1.7) * 12;
    const mx = (x1 + x2) / 2 + wob;
    const my = (y1 + y2) / 2 + wob * 0.5;
    if (i === 0) ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(x1 + (x2 - x1) * 0.3, y1 + (y2 - y1) * 0.3, mx, my);
  }
  ctx.stroke();
  // The mountain wall along the north edge, with snow caps.
  ctx.fillStyle = '#4a5a6e';
  ctx.beginPath();
  ctx.moveTo(0, 210);
  const peaks = [[0, 210], [220, 60], [480, 180], [760, 40], [1080, 170], [1400, 70], [1750, 190], [2050, 50], [2400, 175], [2750, 60], [3050, 180], [3200, 90], [3200, 210]];
  for (const [x, y] of peaks) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(240, 244, 248, 0.85)';
  for (const [x, y] of [[220, 60], [760, 40], [1400, 70], [2050, 50], [2750, 60]]) {
    ctx.beginPath();
    ctx.moveTo(x - 34, y + 52);
    ctx.lineTo(x, y);
    ctx.lineTo(x + 34, y + 52);
    ctx.closePath();
    ctx.fill();
  }
}

/** Dirt roads with pale edges and a dashed centre line. */
function drawRoads(ctx) {
  for (const road of ROADS) {
    ctx.strokeStyle = '#8a6f45';
    ctx.lineWidth = 34;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    tracePath(ctx, road);
    ctx.stroke();
    ctx.strokeStyle = '#a8875a';
    ctx.lineWidth = 26;
    tracePath(ctx, road);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(240, 225, 190, 0.6)';
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 22]);
    tracePath(ctx, road);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // The Old Bridge: planks across the river.
  ctx.fillStyle = '#7a5a34';
  ctx.fillRect(BRIDGE.x - BRIDGE.w / 2, BRIDGE.y - BRIDGE.h / 2, BRIDGE.w, BRIDGE.h);
  ctx.fillStyle = '#96703f';
  for (let i = 0; i < 7; i++) {
    const x = BRIDGE.x - BRIDGE.w / 2 + 8 + i * 20;
    ctx.fillRect(x, BRIDGE.y - BRIDGE.h / 2 + 4, 12, BRIDGE.h - 8);
  }
  ctx.strokeStyle = '#5a4023';
  ctx.lineWidth = 4;
  ctx.strokeRect(BRIDGE.x - BRIDGE.w / 2, BRIDGE.y - BRIDGE.h / 2, BRIDGE.w, BRIDGE.h);
}

/** Flowers, stones and trees, culled to the camera's view. */
function drawScatter(ctx, world, left, top, right, bottom) {
  for (const f of world.flowers) {
    if (f.x < left || f.x > right || f.y < top || f.y > bottom) continue;
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of world.stones) {
    if (s.x < left || s.x > right || s.y < top || s.y > bottom) continue;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot);
    ctx.fillStyle = '#8d8d84';
    ctx.beginPath();
    ctx.ellipse(0, 0, s.r, s.r * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const t of world.trees) {
    if (t.x < left - 40 || t.x > right + 40 || t.y < top - 60 || t.y > bottom + 40) continue;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.ellipse(t.x + 4, t.y + t.r * 0.55, t.r * 0.9, t.r * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3d5c28';
    ctx.beginPath();
    ctx.arc(t.x, t.y - 6, t.r, 0, Math.PI * 2);
    ctx.fill();
    const g = 90 + Math.floor(60 * t.shade);
    ctx.fillStyle = `rgb(74, ${g}, 46)`;
    ctx.beginPath();
    ctx.arc(t.x - t.r * 0.25, t.y - 12, t.r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b4a26';
    ctx.fillRect(t.x - 3, t.y - 2, 6, 12);
  }
}

/** One landmark, drawn to read at a glance, with its name beneath. */
function drawLandmark(ctx, mark, quest, time) {
  const { x, y } = mark;
  ctx.save();
  ctx.translate(x, y);
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  if (mark.kind === 'mill') {
    ctx.fillStyle = '#7a5a34';
    ctx.fillRect(-26, -46, 52, 66);
    ctx.fillStyle = '#a33b2e';
    ctx.beginPath();
    ctx.moveTo(-32, -46);
    ctx.lineTo(0, -78);
    ctx.lineTo(32, -46);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e8dcb8';
    ctx.lineWidth = 5;
    const a = time * 0.7;
    for (let i = 0; i < 4; i++) {
      const ang = a + (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(Math.cos(ang) * 34, -20 + Math.sin(ang) * 34);
      ctx.stroke();
    }
    ctx.fillStyle = '#e8dcb8';
    ctx.beginPath();
    ctx.arc(0, -20, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (mark.kind === 'harbor') {
    ctx.fillStyle = '#8a6f45';
    ctx.fillRect(-70, -8, 140, 16);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = '#6b4a26';
      ctx.fillRect(-64 + i * 36, -26, 6, 20);
    }
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath();
    ctx.moveTo(-30, 16);
    ctx.lineTo(-14, 16);
    ctx.lineTo(-8, 30);
    ctx.lineTo(-36, 30);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2f2f2';
    ctx.beginPath();
    ctx.moveTo(-22, 14);
    ctx.lineTo(-22, -16);
    ctx.lineTo(-6, 12);
    ctx.closePath();
    ctx.fill();
  } else if (mark.kind === 'circle') {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 - Math.PI / 2;
      const sx = Math.cos(a) * 52;
      const sy = Math.sin(a) * 52 * 0.8;
      ctx.fillStyle = '#9a9a8e';
      ctx.save();
      ctx.translate(sx, sy - 18);
      ctx.rotate(a * 0.2);
      ctx.fillRect(-7, -30, 14, 34);
      ctx.restore();
    }
    ctx.fillStyle = '#b9b9aa';
    ctx.beginPath();
    ctx.ellipse(0, 4, 30, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mark.kind === 'shrine') {
    ctx.fillStyle = '#5a4023';
    ctx.fillRect(-34, -58, 68, 78);
    ctx.fillStyle = '#8a2f24';
    ctx.beginPath();
    ctx.moveTo(-44, -58);
    ctx.lineTo(0, -96);
    ctx.lineTo(44, -58);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd97a';
    ctx.fillRect(-12, -40, 24, 34);
    const glow = quest.lit ? 0.9 : 0.25;
    const grad = ctx.createRadialGradient(0, -23, 4, 0, -23, 90);
    grad.addColorStop(0, `rgba(255, 217, 122, ${glow})`);
    grad.addColorStop(1, 'rgba(255, 217, 122, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -23, 90, 0, Math.PI * 2);
    ctx.fill();
    // The Great Lantern itself, above the roof.
    ctx.strokeStyle = '#3a2a12';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -96);
    ctx.lineTo(0, -118);
    ctx.stroke();
    ctx.fillStyle = quest.lit ? '#ffe9a8' : '#4a3a22';
    ctx.beginPath();
    ctx.arc(0, -126, 12, 0, Math.PI * 2);
    ctx.fill();
    if (quest.lit) {
      const big = ctx.createRadialGradient(0, -126, 4, 0, -126, 130);
      big.addColorStop(0, 'rgba(255, 233, 168, 0.75)');
      big.addColorStop(1, 'rgba(255, 233, 168, 0)');
      ctx.fillStyle = big;
      ctx.beginPath();
      ctx.arc(0, -126, 130, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (mark.kind === 'tower') {
    ctx.fillStyle = '#7d7d72';
    ctx.beginPath();
    ctx.moveTo(-26, 20);
    ctx.lineTo(-20, -58);
    ctx.lineTo(-6, -72);
    ctx.lineTo(4, -52);
    ctx.lineTo(14, -66);
    ctx.lineTo(24, -40);
    ctx.lineTo(28, 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2a2118';
    ctx.fillRect(-6, -6, 12, 26);
    ctx.fillStyle = '#5d7a3a';
    ctx.beginPath();
    ctx.ellipse(0, 24, 40, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  const w = ctx.measureText(mark.name).width + 16;
  ctx.fillRect(-w / 2, 26, w, 24);
  ctx.fillStyle = '#f3e9c8';
  ctx.fillText(mark.name, 0, 43);
  ctx.restore();
}

/** A sunshard: a small golden crystal, bobbing and glowing. */
function drawShard(ctx, shard, time) {
  if (shard.taken) return;
  const bob = Math.sin(time * 2.4 + shard.x * 0.01) * 5;
  const grad = ctx.createRadialGradient(shard.x, shard.y + bob, 2, shard.x, shard.y + bob, 42);
  grad.addColorStop(0, 'rgba(255, 217, 122, 0.8)');
  grad.addColorStop(1, 'rgba(255, 217, 122, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(shard.x, shard.y + bob, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(shard.x, shard.y + bob);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#ffd97a';
  ctx.fillRect(-9, -9, 18, 18);
  ctx.fillStyle = '#fff3c4';
  ctx.fillRect(-5, -5, 10, 10);
  ctx.restore();
}

/** The wayfarer: a hooded figure with a lantern, walking with a bob. */
function drawPlayer(ctx, player, time) {
  const bob = player.moving ? Math.abs(Math.sin(player.bobPhase)) * 4 : Math.sin(time * 1.8) * 1.5;
  ctx.save();
  ctx.translate(player.x, player.y - bob);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(0, bob + 12, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = '#3f6b4f';
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.quadraticCurveTo(13, -6, 11, 12);
  ctx.quadraticCurveTo(0, 16, -11, 12);
  ctx.quadraticCurveTo(-13, -6, 0, -16);
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = '#2c4a36';
  ctx.beginPath();
  ctx.arc(0, -14, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2d7b0';
  ctx.beginPath();
  ctx.arc(Math.cos(player.facing) * 3, -14 + Math.sin(player.facing) * 2, 5, 0, Math.PI * 2);
  ctx.fill();
  // The lantern, swinging with the walk.
  const swing = player.moving ? Math.sin(player.bobPhase) * 4 : 0;
  const lx = Math.cos(player.facing) * 14 + swing;
  const ly = -4 + Math.sin(player.facing) * 6;
  ctx.strokeStyle = '#2a2118';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(Math.cos(player.facing) * 8, -6);
  ctx.lineTo(lx, ly);
  ctx.stroke();
  const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 34);
  glow.addColorStop(0, 'rgba(255, 217, 122, 0.85)');
  glow.addColorStop(1, 'rgba(255, 217, 122, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(lx, ly, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath();
  ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The wind-cart: a wooden cart with a cloth sail that fills as it moves. */
function drawCart(ctx, cart, player) {
  const sail = cart.mounted && player.moving ? 1 : 0.35;
  ctx.save();
  ctx.translate(cart.x, cart.y);
  ctx.rotate(cart.angle + Math.PI / 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 24, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a5a34';
  ctx.fillRect(-20, -14, 40, 30);
  ctx.fillStyle = '#96703f';
  ctx.fillRect(-20, -14, 40, 8);
  ctx.strokeStyle = '#3a2a12';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(0, -52);
  ctx.stroke();
  // The sail, bellied by the wind.
  ctx.fillStyle = '#f2e8c8';
  ctx.beginPath();
  ctx.moveTo(0, -50);
  ctx.quadraticCurveTo(20 * sail, -32, 0, -14);
  ctx.quadraticCurveTo(-20 * sail, -32, 0, -50);
  ctx.fill();
  ctx.strokeStyle = '#a8842e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-20, 10, 8, 0, Math.PI * 2);
  ctx.arc(20, 10, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** The beacon: a dotted line from the wayfarer to the map marker. */
function drawBeacon(ctx, beacon, player, time) {
  if (!beacon) return;
  const pulse = 0.6 + 0.4 * Math.sin(time * 4);
  ctx.strokeStyle = `rgba(255, 217, 122, ${0.75 * pulse})`;
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.moveTo(player.x, player.y);
  ctx.lineTo(beacon.x, beacon.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = `rgba(255, 217, 122, ${pulse})`;
  ctx.beginPath();
  ctx.arc(beacon.x, beacon.y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2a12';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(beacon.x, beacon.y, 9, 0, Math.PI * 2);
  ctx.stroke();
}

/**
 * Draw one frame of the world: terrain, roads, water, scatter, landmarks,
 * shards, the cart and the wayfarer, then the day-night tint. The camera
 * transform is applied by the caller through ctx.translate; this function
 * draws in world coordinates.
 */
export function drawWorld(ctx, game, time) {
  const { world, camera, player, cart, quest, beacon } = game;
  const left = camera.x - VIEW_W / 2 - 80;
  const top = camera.y - VIEW_H / 2 - 80;
  const right = camera.x + VIEW_W / 2 + 80;
  const bottom = camera.y + VIEW_H / 2 + 80;
  drawGrass(ctx, world, left, top, right, bottom);
  drawWaterAndHills(ctx, world, time, left, top, right, bottom);
  drawRoads(ctx);
  drawScatter(ctx, world, left, top, right, bottom);
  for (const mark of LANDMARKS) {
    if (mark.x < left - 120 || mark.x > right + 120 || mark.y < top - 160 || mark.y > bottom + 120) continue;
    drawLandmark(ctx, mark, quest, time);
  }
  for (const shard of quest.shards) drawShard(ctx, shard, time);
  drawBeacon(ctx, beacon, player, time);
  drawCart(ctx, cart, player);
  if (!player.mounted) drawPlayer(ctx, player, time);
  // Day-night tint: cool blue at night, warm gold at dusk, clear at noon.
  const light = daylightAt(game.timeOfDay);
  const night = clamp(1 - light, 0, 1);
  if (night > 0.03) {
    ctx.fillStyle = `rgba(12, 20, 48, ${(night * 0.5).toFixed(3)})`;
    ctx.fillRect(left, top, right - left, bottom - top);
  }
  const dusk = Math.max(0, 1 - Math.abs(game.timeOfDay - 0.78) / 0.12);
  if (dusk > 0) {
    ctx.fillStyle = `rgba(255, 140, 60, ${(dusk * 0.10).toFixed(3)})`;
    ctx.fillRect(left, top, right - left, bottom - top);
  }
}
