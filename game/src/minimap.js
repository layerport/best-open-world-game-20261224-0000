/**
 * minimap.js — the map that matches the world.
 *
 * Two views of the same data: a small live minimap in the HUD corner and
 * a full-screen map opened with M. Both are drawn from the world module's
 * roads, river, lake and landmarks — never from a separate picture — so
 * the map always matches the ground the wayfarer walks. Clicking either
 * map sets a beacon; the renderer draws a dotted line from the wayfarer
 * to it, which is the game's route system: pick a place on the map and
 * the road takes you there.
 */
import { WORLD_W, WORLD_H, LANDMARKS, ROADS, RIVER_POINTS, LAKE } from './world.js';

const MINIMAP_W = 220;
const MINIMAP_H = 165;

/** Draw the valley small: terrain, water, roads, landmarks, shards, player. */
function drawMapInto(ctx, w, h, game, showLabels) {
  const sx = w / WORLD_W;
  const sy = h / WORLD_H;
  const X = (x) => x * sx;
  const Y = (y) => y * sy;
  ctx.fillStyle = '#4a6332';
  ctx.fillRect(0, 0, w, h);
  // The lake and the river.
  ctx.fillStyle = '#5d94a8';
  ctx.beginPath();
  ctx.ellipse(X(LAKE.x), Y(LAKE.y), LAKE.rx * sx, LAKE.ry * sy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5d94a8';
  ctx.lineWidth = Math.max(3, 46 * sy);
  ctx.beginPath();
  ctx.moveTo(X(RIVER_POINTS[0][0]), Y(RIVER_POINTS[0][1]));
  for (let i = 1; i < RIVER_POINTS.length; i++) ctx.lineTo(X(RIVER_POINTS[i][0]), Y(RIVER_POINTS[i][1]));
  ctx.stroke();
  // The roads.
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = showLabels ? 3 : 2;
  for (const road of ROADS) {
    ctx.beginPath();
    ctx.moveTo(X(road[0][0]), Y(road[0][1]));
    for (let i = 1; i < road.length; i++) ctx.lineTo(X(road[i][0]), Y(road[i][1]));
    ctx.stroke();
  }
  // The mountain wall along the north edge.
  ctx.fillStyle = '#4a5a6e';
  ctx.fillRect(0, 0, w, Math.max(4, 190 * sy));
  // Landmarks: gold squares, with names on the big map.
  for (const mark of LANDMARKS) {
    ctx.fillStyle = '#ffd97a';
    ctx.fillRect(X(mark.x) - 4, Y(mark.y) - 4, 8, 8);
    ctx.strokeStyle = '#3a2a12';
    ctx.lineWidth = 1;
    ctx.strokeRect(X(mark.x) - 4, Y(mark.y) - 4, 8, 8);
    if (showLabels) {
      ctx.fillStyle = '#f3e9c8';
      ctx.font = '13px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText(mark.name, X(mark.x) + 8, Y(mark.y) + 4);
    }
  }
  // Sunshards not yet taken, as small diamonds.
  for (const shard of game.quest.shards) {
    if (shard.taken) continue;
    ctx.fillStyle = '#ffe9a8';
    ctx.save();
    ctx.translate(X(shard.x), Y(shard.y));
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-3, -3, 6, 6);
    ctx.restore();
  }
  // The beacon.
  if (game.beacon) {
    ctx.fillStyle = '#ff9d5c';
    ctx.beginPath();
    ctx.arc(X(game.beacon.x), Y(game.beacon.y), 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // The wayfarer, and the cart when it is parked elsewhere.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(X(game.player.x), Y(game.player.y), 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c2b1e';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(X(game.player.x), Y(game.player.y), 4.5, 0, Math.PI * 2);
  ctx.stroke();
  if (!game.cart.mounted) {
    ctx.fillStyle = '#f2e8c8';
    ctx.fillRect(X(game.cart.x) - 3, Y(game.cart.y) - 3, 6, 6);
  }
}

/** The HUD corner minimap, refreshed every frame. */
export function drawMinimap(canvas, game) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, MINIMAP_W, MINIMAP_H);
  drawMapInto(ctx, MINIMAP_W, MINIMAP_H, game, false);
  // The camera's current view, as a pale frame.
  const sx = MINIMAP_W / WORLD_W;
  const sy = MINIMAP_H / WORLD_H;
  ctx.strokeStyle = 'rgba(243, 233, 200, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(
    (game.camera.x - 640) * sx,
    (game.camera.y - 360) * sy,
    1280 * sx,
    720 * sy,
  );
}

/** The full-screen map overlay, drawn when it opens. */
export function drawBigMap(canvas, game) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawMapInto(ctx, canvas.width, canvas.height, game, true);
}

/** Turn a click on a map canvas into world coordinates. */
export function mapClickToWorld(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const px = ((clientX - rect.left) / rect.width) * canvas.width;
  const py = ((clientY - rect.top) / rect.height) * canvas.height;
  return {
    x: (px / canvas.width) * WORLD_W,
    y: (py / canvas.height) * WORLD_H,
  };
}
