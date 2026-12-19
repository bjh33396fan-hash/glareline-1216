// ROLE: synthesized sound — salt-crunch footsteps, brine splash,
// mist hiss, ally cries, noon-bell alarm, gate chime, and a low wind
// over the pans underneath it all. No audio files; every voice is
// WebAudio, balanced through one master gain and a gentle compressor
// so the alarm never clips and the wind never covers a footstep.

let ctx = null;
let master = null;
let windGain = null;
let muted = false;

function ensure() {
  if (muted) return null;
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.ratio.value = 6;
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(comp).connect(ctx.destination);
      startWind();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

// Ambient wind over the salt pans: looped filtered noise, breathing
// slowly through an LFO so the noon air moves. Quiet by design.
function startWind() {
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i += 1) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 420;
  filter.Q.value = 0.6;
  windGain = ctx.createGain();
  windGain.gain.value = 0.016;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoAmp = ctx.createGain();
  lfoAmp.gain.value = 0.008;
  lfo.connect(lfoAmp).connect(windGain.gain);
  src.connect(filter).connect(windGain).connect(master);
  src.start();
  lfo.start();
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
  osc.connect(amp).connect(master);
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
  const now = ac.currentTime;
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  src.connect(filter).connect(amp).connect(master);
  src.start();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.9;
  return muted;
}

// Bell voice: a struck noon bell is a fundamental plus inharmonic
// partials decaying at different rates — used for alarm and gate.
function bell(freq, dur, gain) {
  tone(freq, dur, 'sine', gain);
  tone(freq * 2.76, dur * 0.55, 'sine', gain * 0.45);
  tone(freq * 5.4, dur * 0.28, 'sine', gain * 0.18);
}

export const sfx = {
  // Salt crust crunches dry and bright; brine splashes low and wet.
  step: (wet) => {
    if (wet) { noiseBurst(0.18, 0.085, 520); noiseBurst(0.1, 0.04, 1100); }
    else { noiseBurst(0.06, 0.032, 2600); noiseBurst(0.045, 0.02, 1500); }
  },
  clatter: () => { noiseBurst(0.22, 0.11, 2200); tone(320, 0.18, 'triangle', 0.05, 180); tone(190, 0.24, 'sine', 0.06, 120); },
  flash: () => { tone(1560, 0.32, 'sine', 0.06, 2400); noiseBurst(0.12, 0.025, 4200); },
  // Salt mist: a long brine hiss that swells and settles.
  mist: () => { noiseBurst(0.9, 0.07, 3400); noiseBurst(0.6, 0.045, 1800); },
  // Ally cries: the dog's double bark, the cat's sliding meow.
  bark: () => {
    tone(340, 0.11, 'sawtooth', 0.055, 210);
    setTimeout(() => tone(320, 0.13, 'sawtooth', 0.06, 190), 150);
    noiseBurst(0.08, 0.03, 900);
  },
  meow: () => tone(720, 0.34, 'sine', 0.055, 980),
  heart: () => { tone(64, 0.16, 'sine', 0.13); setTimeout(() => tone(58, 0.14, 'sine', 0.1), 150); },
  // Alarm is the noon bell struck twice, not a buzzer.
  alarm: () => { bell(784, 0.7, 0.09); setTimeout(() => bell(784, 0.7, 0.09), 300); },
  gem: () => { tone(1180, 0.14, 'sine', 0.065); setTimeout(() => tone(1760, 0.22, 'sine', 0.055), 90); },
  // Gate: a rising bell arpeggio, the pan letting you go.
  gate: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => bell(f, 0.65, 0.07), i * 140)),
  caught: () => { tone(220, 0.5, 'sawtooth', 0.07, 90); bell(196, 0.8, 0.06); },
};
