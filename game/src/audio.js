// audio.js — every sound is synthesized with WebAudio: porcelain clinks,
// seal stamps, kiln rumbles. No audio files, no network, mutable with M.

let audioContext = null;
let muted = false;

function ensureContext() {
  if (!audioContext) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (Ctor) audioContext = new Ctor();
  }
  if (audioContext && audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

/** One enveloped oscillator note. */
function tone(frequency, seconds, type = 'sine', volume = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

/** Filtered noise burst: the kiln's breath and the stamp's thud. */
function noiseBurst(seconds, volume = 0.1, lowpassHz = 900, delay = 0) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpassHz;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(start);
}

// Pentatonic porcelain scale: each suit rings at its own pitch.
const SUIT_PITCH = { cobalt: 880, vermillion: 659, ink: 523, gold: 784 };

export const sounds = {
  playCard(suit) { tone(SUIT_PITCH[suit] || 660, 0.18, 'triangle', 0.14); tone((SUIT_PITCH[suit] || 660) * 2, 0.1, 'sine', 0.05); },
  drawCard() { noiseBurst(0.08, 0.04, 2400); },
  shieldUp() { tone(392, 0.25, 'sine', 0.1, 523); },
  heal() { tone(523, 0.3, 'sine', 0.1); tone(659, 0.3, 'sine', 0.09, null, 0.09); tone(784, 0.4, 'sine', 0.09, null, 0.18); },
  hurt(big = false) { noiseBurst(big ? 0.4 : 0.18, big ? 0.22 : 0.12, big ? 500 : 900); tone(big ? 98 : 147, 0.3, 'sawtooth', 0.07, 65); },
  stampSeal() { noiseBurst(0.12, 0.2, 600); tone(196, 0.22, 'square', 0.08, 98); },
  pactBurst() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.45, 'triangle', 0.13, null, i * 0.08)); noiseBurst(0.5, 0.1, 1400, 0.1); },
  enemyTurn() { tone(262, 0.2, 'triangle', 0.08, 220); },
  victory() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.6, 'triangle', 0.13, null, i * 0.13)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.55, 'sine', 0.11, null, i * 0.16)); },
  denied() { tone(185, 0.15, 'square', 0.05); },
};
