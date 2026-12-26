/**
 * quest.js — the task that gives the valley its route.
 *
 * Five sunshards sleep at the valley's landmarks, one each at the Old Mill,
 * the Harbor Dock, the Stone Circle, the Ruined Tower and the Old Bridge.
 * Walk — or ride — to each, pick it up, and carry them all back to the
 * Lantern Shrine to relight the Great Lantern. Every landmark found and
 * every shard taken is written into the discovery log, so the journey
 * leaves a record, and the HUD's five dots fill in as the shards come home.
 */
import { LANDMARKS, BRIDGE } from './world.js';

/** Where the five sunshards sleep: four landmarks and the Old Bridge. */
export function shardSpots() {
  const byId = (id) => LANDMARKS.find((l) => l.id === id);
  return [
    { id: 'mill', x: byId('mill').x + 60, y: byId('mill').y - 40, taken: false, name: 'Mill shard' },
    { id: 'harbor', x: byId('harbor').x + 40, y: byId('harbor').y + 70, taken: false, name: 'Harbor shard' },
    { id: 'circle', x: byId('circle').x, y: byId('circle').y - 90, taken: false, name: 'Circle shard' },
    { id: 'tower', x: byId('tower').x - 70, y: byId('tower').y + 30, taken: false, name: 'Tower shard' },
    { id: 'bridge', x: BRIDGE.x + 40, y: BRIDGE.y - 60, taken: false, name: 'Bridge shard' },
  ];
}

/** A fresh quest: no shards, nothing discovered, the lantern dark. */
export function makeQuest() {
  return {
    shards: shardSpots(),
    discovered: new Set(),
    log: [],
    won: false,
    winTime: 0,
    lit: false,
  };
}

/** How many sunshards the wayfarer carries. */
export function shardsHeld(quest) {
  return quest.shards.filter((s) => s.taken).length;
}

/** True when every shard is carried: the shrine can be lit. */
export function allShardsHeld(quest) {
  return shardsHeld(quest) === quest.shards.length;
}

/** Write one line into the discovery log (newest last, capped at 30). */
export function logDiscovery(quest, text) {
  quest.log.push(text);
  if (quest.log.length > 30) quest.log.shift();
}

/**
 * Step the quest one frame: pick up a shard when the wayfarer walks over
 * it, note each landmark the first time it comes into view, and light the
 * Great Lantern when all five shards are carried to the shrine. Returns a
 * short event name ('shard', 'discover', 'win') or null.
 */
export function updateQuest(quest, player, dt, elapsed) {
  for (const shard of quest.shards) {
    if (!shard.taken && Math.hypot(player.x - shard.x, player.y - shard.y) < 34) {
      shard.taken = true;
      logDiscovery(quest, `Sunshard found — ${shard.name} (${shardsHeld(quest)} of 5).`);
      return 'shard';
    }
  }
  for (const mark of LANDMARKS) {
    if (!quest.discovered.has(mark.id) && Math.hypot(player.x - mark.x, player.y - mark.y) < 190) {
      quest.discovered.add(mark.id);
      logDiscovery(quest, `Discovered: ${mark.name}. ${mark.blurb}`);
      return 'discover';
    }
  }
  const shrine = LANDMARKS.find((l) => l.id === 'shrine');
  if (!quest.won && allShardsHeld(quest) && Math.hypot(player.x - shrine.x, player.y - shrine.y) < 120) {
    quest.won = true;
    quest.lit = true;
    quest.winTime = elapsed;
    logDiscovery(quest, 'The Great Lantern burns again. The vale is lit.');
    return 'win';
  }
  return null;
}
