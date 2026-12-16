// ROLE: synthesized sound — footsteps, near-miss heartbeat, alarm, salt clatter. No audio files.

let ctx = null;
let muted = false;

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type = 'sine', gain = 0.05, slide = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ctx.currentTime + dur);
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch { /* sound is decoration; never break the game for it */ }
}

export const sfx = {
  step: (wet) => tone(wet ? 210 : 130, 0.07, 'triangle', 0.018, -40),
  clatter: () => { tone(880, 0.09, 'square', 0.03, -300); tone(1320, 0.12, 'square', 0.02, -500); },
  flash: () => tone(1900, 0.16, 'sine', 0.05, 700),
  heart: () => tone(58, 0.14, 'sine', 0.09),
  alarm: () => { tone(660, 0.18, 'sawtooth', 0.045); tone(520, 0.22, 'sawtooth', 0.045); },
  gem: () => { tone(1040, 0.1, 'sine', 0.04); tone(1560, 0.14, 'sine', 0.035); },
  gate: () => { tone(392, 0.16, 'triangle', 0.05); tone(587, 0.24, 'triangle', 0.05); },
  caught: () => tone(220, 0.4, 'sawtooth', 0.06, -140),
};
