/**
 * main.js — Lantern Vale, boot and the game loop.
 *
 * The game runs in three states: the title screen, playing, and the win
 * screen, with the full map as an overlay over playing. One loop drives
 * it: read input, step the player or the cart, step the quest, ease the
 * camera, draw the world, and refresh the HUD. The day turns slowly —
 * one full day is four minutes — so the light changes as the wayfarer
 * walks. ?shot=1..4 skips the title screen and stages a fixed frame for
 * the hand-in screenshots.
 */
import { buildWorld, WORLD_W, WORLD_H, LANDMARKS } from './world.js';
import { makePlayer, updatePlayer, clamp } from './player.js';
import { makeCart, updateCart, toggleMount, nearCart } from './vehicle.js';
import { makeQuest, updateQuest, shardsHeld, allShardsHeld } from './quest.js';
import { makeInput, bindInput, endFrameInput, setScriptedInput } from './input.js';
import { makeAudio, ensureAudio, playChime, playLanternChord, playStep, setMuted } from './audio.js';
import { makeCamera, updateCamera, drawWorld, VIEW_W, VIEW_H } from './render.js';
import { drawMinimap, drawBigMap, mapClickToWorld } from './minimap.js';
import { shotNumber, stageShot, shotSummary } from './shots.js';

const DAY_LENGTH = 240;
const CYCLE_START = 0.22;

/** Format seconds as mm:ss for the HUD timer. */
function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const m = String(Math.floor(total / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  return `${m}:${s}`;
}

/** Morning, noon, dusk or night, for the HUD clock line. */
function daypartName(timeOfDay) {
  const t = timeOfDay % 1;
  if (t < 0.12 || t >= 0.92) return 'Night';
  if (t < 0.3) return 'Morning';
  if (t < 0.55) return 'Midday';
  if (t < 0.75) return 'Afternoon';
  return 'Dusk';
}

/** Build the whole game state from the world seed. */
export function createGame() {
  const world = buildWorld();
  const player = makePlayer(world.start);
  const cart = makeCart(world.cartHome);
  const quest = makeQuest();
  return {
    world,
    player,
    cart,
    quest,
    camera: makeCamera(player.x, player.y),
    input: makeInput(),
    audio: makeAudio(),
    state: 'title',
    mapOpen: false,
    beacon: null,
    elapsed: 0,
    timeOfDay: CYCLE_START,
    toastTimer: 0,
    shotMode: false,
    scripted: null,
  };
}

/** Show a toast line for a few seconds, over the world. */
function showToast(game, text, toastEl) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  game.toastTimer = 3.2;
}

/** Refresh the HUD: quest dots, clock, timer, stamina, speed line. */
function updateHud(game, els) {
  const held = shardsHeld(game.quest);
  els.shardRow.innerHTML = game.quest.shards
    .map((s) => `<div class="shard-dot${s.taken ? ' got' : ''}" title="${s.name}"></div>`)
    .join('');
  const day = 1 + Math.floor(game.elapsed / DAY_LENGTH);
  els.clock.textContent = `Day ${day} · ${daypartName(game.timeOfDay)}`;
  els.timer.textContent = formatTime(game.elapsed);
  els.staminaBar.style.width = `${Math.round(game.player.stamina * 100)}%`;
  if (game.player.mounted) {
    els.speedLine.textContent = 'Riding the wind-cart — E to step off';
  } else if (nearCart(game.player, game.cart)) {
    els.speedLine.textContent = 'Wind-cart here — press E to mount';
  } else if (allShardsHeld(game.quest)) {
    els.speedLine.textContent = 'All shards found — return to the Lantern Shrine';
  } else {
    els.speedLine.textContent = `On foot — ${held} of 5 sunshards`;
  }
}

/** One frame of play: input, movement, quest, camera, sound. */
function stepPlaying(game, dt, els) {
  const { player, cart, quest, input } = game;
  game.elapsed += dt;
  game.timeOfDay = (CYCLE_START + game.elapsed / DAY_LENGTH) % 1;
  if (game.scripted) setScriptedInput(input, game.scripted);

  if (input.mapPressed && !game.shotMode) {
    game.mapOpen = !game.mapOpen;
    if (game.mapOpen) drawBigMap(els.bigmap, game);
  }
  if (input.mutePressed) setMuted(game.audio, !game.audio.muted);

  if (!game.mapOpen) {
    if (input.usePressed) {
      const result = toggleMount(player, cart);
      if (result === 'mounted') showToast(game, 'Aboard the wind-cart — the road is yours.', els.toast);
      else if (result === 'dismounted') showToast(game, 'Stepped off. The cart waits where you left it.', els.toast);
    }
    updatePlayer(player, input, dt, game.world.trees);
    updateCart(cart, player, input, dt, game.world.trees);
    const event = updateQuest(quest, player, dt, game.elapsed);
    if (event === 'shard') {
      playChime(game.audio);
      showToast(game, `Sunshard found — ${shardsHeld(quest)} of 5.`, els.toast);
    } else if (event === 'discover') {
      showToast(game, quest.log[quest.log.length - 1], els.toast);
    } else if (event === 'win') {
      playLanternChord(game.audio);
      game.state = 'won';
      els.winLine.textContent =
        `You carried all five sunshards home in ${formatTime(quest.winTime)}. ` +
        'The Great Lantern burns again, and its light runs down every road in the vale.';
      els.winScreen.classList.remove('hidden');
    }
    if (player.moving && !player.mounted) {
      game.audio.stepTimer -= dt;
      if (game.audio.stepTimer <= 0) {
        playStep(game.audio);
        game.audio.stepTimer = player.running ? 0.26 : 0.38;
      }
    }
  }

  const lookX = Math.cos(player.facing) * 60;
  const lookY = Math.sin(player.facing) * 40;
  updateCamera(game.camera, player.x, player.y, lookX, lookY, dt);
  if (game.toastTimer > 0) {
    game.toastTimer -= dt;
    if (game.toastTimer <= 0) els.toast.classList.remove('show');
  }
}

/** Draw the world and the minimap for one frame. */
function renderFrame(game, els, time) {
  const ctx = els.canvas.getContext('2d');
  ctx.save();
  ctx.translate(VIEW_W / 2 - game.camera.x, VIEW_H / 2 - game.camera.y);
  drawWorld(ctx, game, time);
  ctx.restore();
  // A soft vignette so the distance reads.
  const vig = ctx.createRadialGradient(640, 360, 320, 640, 360, 760);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(0, 0, 0, 0.28)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawMinimap(els.minimap, game);
}

/** Boot the game: wire the DOM, start the loop, stage a shot when asked. */
export function boot() {
  const els = {
    canvas: document.getElementById('game'),
    hud: document.getElementById('hud'),
    shardRow: document.getElementById('shard-row'),
    clock: document.getElementById('clock'),
    timer: document.getElementById('timer'),
    staminaBar: document.getElementById('stamina-bar'),
    speedLine: document.getElementById('speed-line'),
    minimap: document.getElementById('minimap'),
    toast: document.getElementById('toast'),
    mapOverlay: document.getElementById('map-overlay'),
    bigmap: document.getElementById('bigmap'),
    titleScreen: document.getElementById('title-screen'),
    winScreen: document.getElementById('win-screen'),
    winLine: document.getElementById('win-line'),
    startButton: document.getElementById('start-button'),
    againButton: document.getElementById('again-button'),
  };
  const game = createGame();
  bindInput(game.input, els.canvas);

  const startPlaying = () => {
    ensureAudio(game.audio);
    game.state = 'playing';
    els.titleScreen.classList.add('hidden');
    els.hud.classList.remove('hidden');
    updateHud(game, els);
  };
  els.startButton.addEventListener('click', startPlaying);
  els.againButton.addEventListener('click', () => window.location.reload());
  els.minimap.addEventListener('click', (event) => {
    const world = mapClickToWorld(els.minimap, event.clientX, event.clientY);
    game.beacon = world;
    showToast(game, 'Beacon set — follow the dotted line.', els.toast);
  });
  els.bigmap.addEventListener('click', (event) => {
    const world = mapClickToWorld(els.bigmap, event.clientX, event.clientY);
    game.beacon = world;
    game.mapOpen = false;
    els.mapOverlay.classList.add('hidden');
    showToast(game, 'Beacon set — follow the dotted line.', els.toast);
  });

  // The screenshot staging: skip the title, fix the frame, hold still.
  const shot = shotNumber();
  if (shot > 0) {
    stageShot(game, shot);
    game.state = 'playing';
    els.titleScreen.classList.add('hidden');
    els.hud.classList.remove('hidden');
    if (game.mapOpen) {
      els.mapOverlay.classList.remove('hidden');
      drawBigMap(els.bigmap, game);
    }
    updateHud(game, els);
    renderFrame(game, els, 1.5);
    document.title = `Lantern Vale — ${shotSummary(game, shot)}`;
    window.__lanternVale = { game, shot: shotSummary(game, shot) };
    return { game, els };
  }

  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const time = now / 1000;
    if (game.state === 'playing') {
      stepPlaying(game, dt, els);
      renderFrame(game, els, time);
      updateHud(game, els);
      els.mapOverlay.classList.toggle('hidden', !game.mapOpen);
      if (game.mapOpen) drawBigMap(els.bigmap, game);
    } else if (game.state === 'title') {
      // The title screen shows the valley behind it, slowly panning.
      game.timeOfDay = 0.3;
      game.camera.x = 1600 + Math.sin(time * 0.05) * 300;
      game.camera.y = 1300 + Math.cos(time * 0.04) * 150;
      renderFrame(game, els, time);
    } else if (game.state === 'won') {
      renderFrame(game, els, time);
      updateHud(game, els);
    }
    endFrameInput(game.input);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  window.__lanternVale = { game };
  return { game, els };
}

boot();
