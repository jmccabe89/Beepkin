// Lightweight synthesized Web Audio retro chiptune SFX (zero external assets)

let audioCtx = null;
let isSoundEnabled = true;
let audioUnlocked = false;

export function setSoundEnabled(enabled) {
  isSoundEnabled = Boolean(enabled);
}

export function isAudioUnlocked() {
  return audioUnlocked;
}

export function unlockAudio() {
  audioUnlocked = true;
  if (!audioCtx && typeof window !== 'undefined') {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
}

function getCtx() {
  if (!isSoundEnabled) return null;
  if (!audioCtx && typeof window !== 'undefined') {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  if (audioCtx && audioCtx.state === 'running') {
    audioUnlocked = true;
  }
  return audioCtx;
}

function playTone(freq, duration, type = 'square', gainVal = 0.06, delay = 0) {
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(gainVal, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playSweep({ startFreq, endFreq, duration, type = 'sine', gainVal = 0.05, delay = 0, lfoHz = 0, lfoDepth = 0 }) {
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(startFreq, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), now + duration);

  let lfo = null;
  if (lfoHz > 0 && lfoDepth > 0) {
    lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(lfoHz, now);
    lfoGain.gain.setValueAtTime(lfoDepth, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    lfo.start(now);
    lfo.stop(now + duration + 0.02);
  }

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(gainVal, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playNoiseBurst({ duration = 0.08, filterType = 'lowpass', filterFreq = 900, filterEndFreq = 300, gainVal = 0.05, delay = 0 }) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(filterFreq, now);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, filterEndFreq), now + duration);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainVal, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
}

export function playClick() {
  playTone(620, 0.045, 'square', 0.04);
}

export function playScan() {
  playTone(880, 0.06, 'square', 0.05, 0);
  playTone(1320, 0.08, 'square', 0.05, 0.065);
}

export function playHatch() {
  const notes = [440, 554.37, 659.25, 880];
  notes.forEach((f, i) => playTone(f, 0.12, 'triangle', 0.08, i * 0.08));
}

function trackSfx(fn, detail = '') {
  if (typeof window === 'undefined') return;
  if (!Array.isArray(window.__sfxHistory)) window.__sfxHistory = [];
  window.__sfxHistory.push({ fn, detail, ts: Date.now() });
  if (window.__sfxHistory.length > 40) window.__sfxHistory.shift();
}

export function playEat() {
  trackSfx('playEat');
  [0, 0.09, 0.18].forEach((d, i) => {
    playNoiseBurst({ duration: 0.045, filterType: 'lowpass', filterFreq: 750 - i * 80, filterEndFreq: 220, gainVal: 0.045, delay: d });
    playTone(340 - i * 32, 0.055, 'triangle', 0.045, d + 0.01);
  });
}

export function playDrink() {
  trackSfx('playDrink');
  [0, 0.075, 0.15, 0.225].forEach((d, i) => {
    const base = 280 + i * 95;
    playSweep({ startFreq: base, endFreq: base * 1.45, duration: 0.065, type: 'sine', gainVal: 0.05, delay: d });
  });
}

export function playPlay(subKind = 'toy') {
  trackSfx('playPlay', subKind);
  if (subKind === 'book') {
    playNoiseBurst({ duration: 0.08, filterType: 'highpass', filterFreq: 1800, filterEndFreq: 3200, gainVal: 0.03, delay: 0 });
    playTone(587.33, 0.09, 'sine', 0.045, 0.07);
    playTone(880, 0.13, 'triangle', 0.045, 0.15);
    return;
  }
  playSweep({ startFreq: 240, endFreq: 560, duration: 0.11, type: 'triangle', gainVal: 0.055, delay: 0 });
  playTone(659.25, 0.08, 'triangle', 0.05, 0.1);
  playTone(987.77, 0.11, 'sine', 0.05, 0.17);
}

export function playPetPat() {
  trackSfx('playPetPat');
  const jitter = 0.95 + Math.random() * 0.1;
  playSweep({
    startFreq: 370 * jitter,
    endFreq: 510 * jitter,
    duration: 0.14,
    type: 'triangle',
    gainVal: 0.05,
    delay: 0,
    lfoHz: 18,
    lfoDepth: 16,
  });
  playTone(660 * jitter, 0.08, 'sine', 0.04, 0.08);
}

export function playStageTap() {
  trackSfx('playStageTap');
  playNoiseBurst({ duration: 0.035, filterType: 'bandpass', filterFreq: 1400, filterEndFreq: 900, gainVal: 0.022, delay: 0 });
  playTone(460, 0.035, 'sine', 0.022, 0);
}

export function playBrush() {
  trackSfx('playBrush');
  [0, 0.095, 0.19].forEach((d) => {
    playNoiseBurst({ duration: 0.065, filterType: 'bandpass', filterFreq: 1500, filterEndFreq: 2400, gainVal: 0.038, delay: d });
  });
  playSweep({ startFreq: 720, endFreq: 1180, duration: 0.06, type: 'sine', gainVal: 0.04, delay: 0.25 });
}

export function playCure() {
  trackSfx('playCure');
  [523.25, 659.25, 783.99, 987.77].forEach((f, i) => {
    playTone(f, 0.14, 'sine', 0.05, i * 0.07);
  });
}

export function playSleepToggle(goingToSleep, wellRested = false) {
  trackSfx('playSleepToggle', goingToSleep ? 'sleep' : wellRested ? 'wake_rested' : 'wake');
  if (goingToSleep) {
    playSweep({ startFreq: 329.63, endFreq: 246.94, duration: 0.22, type: 'sine', gainVal: 0.045, delay: 0 });
    return;
  }
  playTone(392, 0.1, 'triangle', 0.05, 0);
  playTone(523.25, 0.13, 'sine', 0.055, 0.08);
  if (wellRested) {
    playTone(659.25, 0.12, 'sine', 0.05, 0.17);
    playTone(783.99, 0.18, 'triangle', 0.05, 0.25);
  }
}

export function playEggConvert() {
  trackSfx('playEggConvert');
  playTone(783.99, 0.08, 'triangle', 0.05, 0);
  playTone(1174.66, 0.14, 'sine', 0.055, 0.07);
}

export function playMoodSfx(mood) {
  trackSfx('playMoodSfx', mood);
  switch (mood) {
    case 'Happy':
      [523.25, 659.25, 783.99].forEach((f, i) => playTone(f, 0.09, 'triangle', 0.045, i * 0.065));
      break;
    case 'Content':
      playTone(329.63, 0.09, 'sine', 0.032, 0);
      playTone(392.0, 0.11, 'sine', 0.032, 0.08);
      break;
    case 'Hungry':
      playSweep({ startFreq: 165, endFreq: 90, duration: 0.22, type: 'triangle', gainVal: 0.055, delay: 0, lfoHz: 14, lfoDepth: 18 });
      break;
    case 'Thirsty':
      playSweep({ startFreq: 520, endFreq: 260, duration: 0.06, type: 'sine', gainVal: 0.045, delay: 0 });
      playSweep({ startFreq: 420, endFreq: 210, duration: 0.07, type: 'sine', gainVal: 0.045, delay: 0.09 });
      break;
    case 'Bored':
      playSweep({ startFreq: 293.66, endFreq: 233.08, duration: 0.24, type: 'sine', gainVal: 0.032, delay: 0 });
      break;
    case 'Messy':
      playSweep({ startFreq: 210, endFreq: 120, duration: 0.08, type: 'triangle', gainVal: 0.05, delay: 0 });
      playNoiseBurst({ duration: 0.07, filterType: 'lowpass', filterFreq: 650, filterEndFreq: 200, gainVal: 0.035, delay: 0.06 });
      break;
    case 'Sleepy':
      playSweep({ startFreq: 310, endFreq: 210, duration: 0.24, type: 'sine', gainVal: 0.035, delay: 0 });
      playNoiseBurst({ duration: 0.1, filterType: 'lowpass', filterFreq: 450, filterEndFreq: 180, gainVal: 0.02, delay: 0.08 });
      break;
    case 'Cryo-Sleep':
      playTone(1046.5, 0.14, 'sine', 0.035, 0);
      playTone(1318.5, 0.18, 'sine', 0.03, 0.09);
      break;
    case 'Unwell':
      playSweep({ startFreq: 480, endFreq: 740, duration: 0.06, type: 'sine', gainVal: 0.04, delay: 0 });
      playNoiseBurst({ duration: 0.08, filterType: 'highpass', filterFreq: 1600, filterEndFreq: 900, gainVal: 0.04, delay: 0.07 });
      break;
    case 'Tummy':
      playSweep({ startFreq: 260, endFreq: 150, duration: 0.26, type: 'triangle', gainVal: 0.05, delay: 0, lfoHz: 7, lfoDepth: 22 });
      break;
    default:
      playTone(392, 0.09, 'sine', 0.03, 0);
      break;
  }
}

export function playEvolve() {
  const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
  chord.forEach((f, i) => playTone(f, 0.16, 'square', 0.06, i * 0.09));
}

export function playCryoWake() {
  playTone(330, 0.1, 'sine', 0.06, 0);
  playTone(494, 0.12, 'sine', 0.06, 0.1);
  playTone(659, 0.18, 'triangle', 0.06, 0.22);
}

export function playMorphPulse(stepIdx = 0) {
  const freq = 350 * Math.pow(1.085, Math.min(10, stepIdx));
  playTone(freq, 0.09, 'triangle', 0.055);
}

export function playSmokePoof() {
  const ctx = getCtx();
  if (!ctx) return;
  const dur = 0.22;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(900, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + dur);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.08, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start();
}

export function playGraduationFarewell() {
  [523.25, 659.25, 783.99].forEach((f, i) => playTone(f, 0.14, 'triangle', 0.06, i * 0.1));
}

export function playGraduationDeparture() {
  [659.25, 783.99, 987.77, 1174.66].forEach((f, i) => playTone(f, 0.12, 'sine', 0.055, i * 0.08));
}

export function playGraduationArrive() {
  playTone(880, 0.1, 'triangle', 0.06, 0);
  playTone(1318.5, 0.18, 'triangle', 0.065, 0.08);
}

export function playEggWiggle(step = 0) {
  const freq = 290 + Math.min(5, step) * 28;
  playTone(freq, 0.055, 'triangle', 0.05, 0);
}

export function playEggCrack() {
  playTone(220, 0.06, 'square', 0.06, 0);
  playTone(620, 0.09, 'triangle', 0.055, 0.045);
}

const CATCH_PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];

export function playCatchChime(streak = 1) {
  trackSfx('playCatchChime', String(streak));
  const idx = Math.min(CATCH_PENTATONIC.length - 1, Math.max(0, streak - 1));
  playTone(CATCH_PENTATONIC[idx], 0.09, 'triangle', 0.055, 0);
}

export function playGoldenCatch() {
  trackSfx('playGoldenCatch');
  [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => {
    playTone(f, 0.11, 'sine', 0.05, i * 0.045);
  });
}

export function playDustBonk() {
  trackSfx('playDustBonk');
  playNoiseBurst({ duration: 0.09, filterType: 'lowpass', filterFreq: 520, filterEndFreq: 160, gainVal: 0.045, delay: 0 });
  playSweep({ startFreq: 180, endFreq: 110, duration: 0.09, type: 'triangle', gainVal: 0.04, delay: 0 });
}

export function playBallBounce(streak = 1) {
  trackSfx('playBallBounce', String(streak));
  const boost = Math.min(1.45, 1 + Math.max(0, streak - 1) * 0.04);
  playSweep({ startFreq: 260 * boost, endFreq: 540 * boost, duration: 0.1, type: 'triangle', gainVal: 0.055, delay: 0 });
}

export function playBallDrop() {
  trackSfx('playBallDrop');
  playSweep({ startFreq: 170, endFreq: 95, duration: 0.11, type: 'sine', gainVal: 0.045, delay: 0 });
}

export function playBushRustle() {
  trackSfx('playBushRustle');
  playNoiseBurst({ duration: 0.075, filterType: 'bandpass', filterFreq: 1350, filterEndFreq: 2100, gainVal: 0.032, delay: 0 });
}

export function playPeekReveal(correct) {
  trackSfx('playPeekReveal', correct ? 'correct' : 'miss');
  if (correct) {
    [587.33, 739.99, 880, 1174.66].forEach((f, i) => playTone(f, 0.12, 'triangle', 0.055, i * 0.055));
  } else {
    playSweep({ startFreq: 392, endFreq: 293.66, duration: 0.16, type: 'sine', gainVal: 0.045, delay: 0 });
  }
}

export function playMiniGameFinish(isNewBest = false) {
  trackSfx('playMiniGameFinish', isNewBest ? 'best' : 'done');
  const notes = isNewBest ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => playTone(f, 0.14, 'triangle', 0.055, i * 0.075));
}
