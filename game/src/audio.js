// ROLE: synthesized sound — footsteps, clatter, flash, alarm. No audio files.

let ctx = null;
let muted = false;

function ensure() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null) {
  const ac = ensure();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const now = ac.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(now);
  osc.stop(now + dur);
}

function noiseBurst(dur, gain = 0.06, freq = 900) {
  const ac = ensure();
  if (!ac) return;
  const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export const sfx = {
  step: (wet) => noiseBurst(wet ? 0.16 : 0.07, wet ? 0.09 : 0.035, wet ? 600 : 1400),
  clatter: () => { noiseBurst(0.22, 0.12, 2200); tone(320, 0.18, 'triangle', 0.05, 180); },
  flash: () => tone(1560, 0.32, 'sine', 0.07, 2400),
  heart: () => { tone(64, 0.16, 'sine', 0.14); setTimeout(() => tone(58, 0.14, 'sine', 0.11), 150); },
  alarm: () => { tone(880, 0.22, 'square', 0.05, 660); setTimeout(() => tone(880, 0.22, 'square', 0.05, 660), 240); },
  gem: () => { tone(1180, 0.14, 'sine', 0.07); setTimeout(() => tone(1760, 0.2, 'sine', 0.06), 90); },
  gate: () => [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.08), i * 130)),
  caught: () => tone(220, 0.5, 'sawtooth', 0.08, 90),
};
