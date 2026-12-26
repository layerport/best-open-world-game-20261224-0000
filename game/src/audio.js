/**
 * audio.js — the valley's sound, synthesized, no audio files.
 *
 * Everything is built from oscillators and filtered noise at run time: a
 * low wind that follows the open air, a soft chime when a sunshard is
 * found, a warm chord when the Great Lantern is lit, and quiet footsteps
 * while walking. The audio context is created only after the first user
 * gesture, so a page that never gets one stays silent and never errors.
 * N toggles the mute; the game never needs sound to be played.
 */
export function makeAudio() {
  return {
    ctx: null,
    master: null,
    windGain: null,
    muted: false,
    stepTimer: 0,
  };
}

/** Create the context and start the wind. Safe to call repeatedly. */
export function ensureAudio(audio) {
  if (audio.ctx || audio.muted) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    audio.ctx = ctx;
    audio.master = ctx.createGain();
    audio.master.gain.value = 0.5;
    audio.master.connect(ctx.destination);
    // Wind: looped noise through a lowpass, breathing slowly.
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.94 + white * 0.06;
      data[i] = last * 2.2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    audio.windGain = ctx.createGain();
    audio.windGain.gain.value = 0.05;
    src.connect(filter);
    filter.connect(audio.windGain);
    audio.windGain.connect(audio.master);
    src.start();
  } catch {
    audio.ctx = null;
  }
}

/** One short tone: an oscillator with an exponential fade. */
function tone(audio, freq, startAt, dur, vol, type = 'sine') {
  if (!audio.ctx || audio.muted) return;
  const ctx = audio.ctx;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, ctx.currentTime + startAt);
  gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + startAt + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startAt + dur);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start(ctx.currentTime + startAt);
  osc.stop(ctx.currentTime + startAt + dur + 0.05);
}

/** The shard chime: three rising notes. */
export function playChime(audio) {
  if (!audio.ctx) return;
  tone(audio, 659.25, 0, 0.5, 0.16);
  tone(audio, 987.77, 0.09, 0.5, 0.14);
  tone(audio, 1318.5, 0.18, 0.8, 0.12);
}

/** The lantern chord: a warm major triad held for two seconds. */
export function playLanternChord(audio) {
  if (!audio.ctx) return;
  tone(audio, 261.63, 0, 2.0, 0.12, 'triangle');
  tone(audio, 329.63, 0.05, 2.0, 0.1, 'triangle');
  tone(audio, 392.0, 0.1, 2.2, 0.1, 'triangle');
  tone(audio, 523.25, 0.2, 2.4, 0.07);
}

/** A soft footstep tick, throttled by the caller while walking. */
export function playStep(audio) {
  if (!audio.ctx) return;
  tone(audio, 140 + Math.random() * 40, 0, 0.07, 0.045, 'triangle');
}

/** Mute or unmute everything at once. */
export function setMuted(audio, muted) {
  audio.muted = muted;
  if (audio.master) audio.master.gain.value = muted ? 0 : 0.5;
}
