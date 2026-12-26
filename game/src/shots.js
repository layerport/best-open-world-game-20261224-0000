/**
 * shots.js — the four screenshots, staged deterministically.
 *
 * The hand-in screenshots are taken by the game's own code: ?shot=1..4 in
 * the URL puts the wayfarer, the cart, the time of day and the quest into
 * a fixed state, skips the title screen, and holds the camera still, so
 * every run of the same shot renders the same frame. Each shot shows the
 * valley at its best and most complete: the road and the landmarks, the
 * map, the wind-cart on the bridge, and the lit shrine at night.
 * Shot 1 is the cover: the Old Mill with its turning wheel, the wind-cart
 * parked beside it, the roads leaving in three directions, and the HUD with
 * its minimap and quest dots.
 */
import { LANDMARKS, BRIDGE } from './world.js';
import { shardsHeld } from './quest.js';

/** Read ?shot=N from the page URL; 0 when absent or out of range. */
export function shotNumber() {
  const params = new URLSearchParams(window.location.search);
  const n = Number(params.get('shot'));
  return n >= 1 && n <= 4 ? n : 0;
}

/**
 * Put the game into a shot's staged state. The camera is snapped to the
 * player so the frame is identical on every load; the time of day is
 * fixed; the quest is set to the shot's story beat.
 */
export function stageShot(game, n) {
  const { player, cart, quest } = game;
  game.shotMode = true;
  game.timeOfDay = 0.25;
  if (n === 1) {
    // Cover: by the Old Mill, its wheel turning, the wind-cart parked
    // beside it, the roads leaving in three directions, two shards in.
    player.x = 680;
    player.y = 1900;
    player.facing = Math.PI;
    quest.shards[0].taken = true;
    quest.shards[4].taken = true;
    quest.discovered.add('mill');
    quest.discovered.add('circle');
    game.timeOfDay = 0.3;
  } else if (n === 2) {
    // The map: mid-valley, three shards in, the full map open.
    player.x = 1600;
    player.y = 1300;
    quest.shards[0].taken = true;
    quest.shards[1].taken = true;
    quest.shards[4].taken = true;
    quest.discovered.add('mill');
    quest.discovered.add('harbor');
    quest.discovered.add('circle');
    game.mapOpen = true;
    game.timeOfDay = 0.35;
  } else if (n === 3) {
    // The wind-cart on the Old Bridge at dusk.
    cart.x = BRIDGE.x;
    cart.y = BRIDGE.y;
    cart.angle = Math.atan2(0, 1);
    cart.mounted = true;
    player.mounted = true;
    player.x = cart.x;
    player.y = cart.y;
    player.facing = 0;
    quest.shards[0].taken = true;
    quest.shards[1].taken = true;
    quest.discovered.add('mill');
    quest.discovered.add('harbor');
    game.timeOfDay = 0.78;
  } else if (n === 4) {
    // The shrine at night, the Great Lantern lit, the quest complete.
    const shrine = LANDMARKS.find((l) => l.id === 'shrine');
    player.x = shrine.x - 120;
    player.y = shrine.y + 90;
    player.facing = Math.atan2(shrine.y - player.y, shrine.x - player.x);
    for (const shard of quest.shards) shard.taken = true;
    quest.won = true;
    quest.lit = true;
    quest.winTime = 812;
    for (const mark of LANDMARKS) quest.discovered.add(mark.id);
    game.timeOfDay = 0.95;
  }
  game.camera.x = game.camera.tx = player.x;
  game.camera.y = game.camera.ty = player.y;
  game.elapsed = 212;
}

/** A one-line summary of the staged shot, for the playtest log. */
export function shotSummary(game, n) {
  const names = {
    1: 'cover — the Lantern Road, two shards in',
    2: 'the full map, three shards in',
    3: 'the wind-cart on the Old Bridge at dusk',
    4: 'the lit shrine at night, quest complete',
  };
  return `shot ${n}: ${names[n] || 'unknown'} — shards ${shardsHeld(game.quest)} of 5`;
}
