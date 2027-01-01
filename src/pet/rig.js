import { SKELETONS } from './skeletons.js';
import { drawDishChamber, drawCreature } from './renderer.js';

function createMotes(count = 14) {
  const motes = [];
  for (let i = 0; i < count; i++) {
    motes.push({
      angle: (i / count) * Math.PI * 2,
      dist: 0.35 + (i % 5) * 0.12,
      speed: 0.18 + (i % 4) * 0.08,
      size: 1.4 + (i % 3) * 0.9,
      phase: i * 1.1,
    });
  }
  return motes;
}

export function createRigState() {
  return {
    time: 0,
    bobY: 0,
    squashX: 1,
    squashY: 1,
    squashVel: 0,
    hopY: 0,
    hopVel: 0,
    tilt: 0,
    headLag: 0,
    headVel: 0,
    tailLag: 0,
    tailVel: 0,
    blink: 0,
    nextBlink: 1.8 + Math.random() * 2.5,
    doubleBlinkPending: false,
    lookX: 0,
    lookY: 0,
    targetLookX: 0,
    targetLookY: 0,
    mood: 'idle',
    moodTimer: 0,
    stride: 0,
    evoTimer: 0,
    evoFlash: 0,
    particles: [],
  };
}

export function spawnParticles(state, x, y, color, count = 8) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const spd = 28 + Math.random() * 48;
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 12,
      life: 0.65 + Math.random() * 0.35,
      maxLife: 1.0,
      size: 2.2 + Math.random() * 2.4,
      color,
    });
  }
}

export function stepRigState(state, dt, specimen, options = {}) {
  const { cryoSleep = false, baseMood = 'idle' } = options;
  const skelId = specimen.archetype || specimen.body || 'flame_fox';
  const bodyDef =
    skelId === 'terra_tank' ? { bobSpeed: 1.8, bobAmp: 1.2 } :
    skelId === 'sky_gryph' ? { bobSpeed: 2.5, bobAmp: 2.2 } :
    SKELETONS[skelId] ? { bobSpeed: 2.2, bobAmp: 1.8 } : { bobSpeed: 2.2, bobAmp: 1.8 };
  state.time += dt;

  // Mood timer decay
  if (state.moodTimer > 0) {
    state.moodTimer -= dt;
    if (state.moodTimer <= 0) {
      state.mood = baseMood;
    }
  } else {
    state.mood = baseMood;
  }

  // Evolution burst animation
  if (state.evoTimer > 0) {
    state.evoTimer = Math.max(0, state.evoTimer - dt);
    state.evoFlash = Math.min(1, state.evoTimer * 1.4);
    const p = 1 - state.evoTimer / 0.85;
    if (p < 0.35) {
      state.tilt = p * 18;
      state.squashX = 0.72;
      state.squashY = 0.72;
    } else {
      state.tilt = 0;
      const overshoot = Math.sin((p - 0.35) * Math.PI * 2.2) * 0.22 * (1 - p);
      state.squashX = 1 + overshoot;
      state.squashY = 1 - overshoot * 0.6;
    }
  }

  // Mood-driven breathing & hop
  let bobSpeed = bodyDef.bobSpeed;
  let bobAmp = bodyDef.bobAmp;
  if (cryoSleep) {
    bobSpeed = 0.9;
    bobAmp = 1.0;
  } else if (state.mood === 'wired') {
    bobSpeed = 5.4;
    bobAmp = bodyDef.bobAmp * 1.35;
  } else if (state.mood === 'stomp') {
    bobSpeed = 1.5;
    bobAmp = bodyDef.bobAmp * 0.8;
  } else if (state.mood === 'float') {
    bobSpeed = 1.6;
    bobAmp = bodyDef.bobAmp * 1.5;
  }

  const prevBob = state.bobY;
  state.bobY = Math.sin(state.time * bobSpeed) * bobAmp + state.hopY;
  const bobVel = (state.bobY - prevBob) / Math.max(0.001, dt);

  // Hop physics
  if (state.hopY < 0 || state.hopVel !== 0) {
    state.hopVel += 260 * dt;
    state.hopY += state.hopVel * dt;
    if (state.hopY >= 0) {
      state.hopY = 0;
      state.hopVel = 0;
      state.squashVel += 1.8;
    }
  }

  // Squash & stretch spring-damper
  const squashForce = (1 - state.squashY) * 140 - state.squashVel * 12;
  state.squashVel += squashForce * dt;
  state.squashY = Math.max(0.68, Math.min(1.32, state.squashY + state.squashVel * dt));
  state.squashX = 2 - state.squashY;

  // Secondary spring-damper on head & tail attachments
  const targetHead = -bobVel * 0.004 + state.targetLookX * 0.12;
  const headForce = (targetHead - state.headLag) * 95 - state.headVel * 8.5;
  state.headVel += headForce * dt;
  state.headLag = Math.max(-0.35, Math.min(0.35, state.headLag + state.headVel * dt));

  const targetTail = Math.sin(state.time * 2.4) * 0.12 - bobVel * 0.005;
  const tailForce = (targetTail - state.tailLag) * 75 - state.tailVel * 7.5;
  state.tailVel += tailForce * dt;
  state.tailLag = Math.max(-0.45, Math.min(0.45, state.tailLag + state.tailVel * dt));

  // Stride
  state.stride += dt * (state.mood === 'wired' ? 6 : 2.2);

  // Look tracking lerp
  state.lookX += (state.targetLookX - state.lookX) * Math.min(1, dt * 8);
  state.lookY += (state.targetLookY - state.lookY) * Math.min(1, dt * 8);
  if (state.evoTimer <= 0) {
    state.tilt += (state.targetLookX * 0.06 - state.tilt) * Math.min(1, dt * 6);
  }

  // Blinking with occasional double-blink
  state.nextBlink -= dt;
  if (state.nextBlink <= 0) {
    state.blink = 1;
    if (state.doubleBlinkPending) {
      state.doubleBlinkPending = false;
      state.nextBlink = 2.2 + Math.random() * 3.0;
    } else if (Math.random() < 0.25) {
      state.doubleBlinkPending = true;
      state.nextBlink = 0.22;
    } else {
      state.nextBlink = 2.0 + Math.random() * 3.2;
    }
  } else {
    state.blink = Math.max(0, state.blink - dt * 9);
  }

  // Update particles
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 40 * dt;
    pt.life -= dt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }
}

export class PetRig {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.callbacks = callbacks;
    this.state = createRigState();
    this.motes = createMotes(16);
    this.specimen = null;
    this.placedProps = [];
    this.themeId = 'cyan_lab';
    this.cryoSleep = false;
    this.baseMood = 'idle';
    this.running = false;
    this.lastTs = 0;
    this.rafId = 0;
    this.petDragAccum = 0;
    this.isPointerDown = false;

    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onPointerUp = this._handlePointerUp.bind(this);
    this._onVisibility = this._handleVisibility.bind(this);
    this._loop = this._tick.bind(this);

    canvas.addEventListener('pointermove', this._onPointerMove);
    canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointerup', this._onPointerUp);
    document.addEventListener('visibilitychange', this._onVisibility);
  }

  setSpecimen(specimen, extras = {}) {
    this.specimen = specimen;
    if (extras.placedProps !== undefined) this.placedProps = extras.placedProps;
    if (extras.themeId !== undefined) this.themeId = extras.themeId;
    if (extras.cryoSleep !== undefined) this.cryoSleep = extras.cryoSleep;
    if (extras.baseMood !== undefined) this.baseMood = extras.baseMood;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this._loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  destroy() {
    this.stop();
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointerup', this._onPointerUp);
    document.removeEventListener('visibilitychange', this._onVisibility);
  }

  _handleVisibility() {
    if (document.hidden) {
      cancelAnimationFrame(this.rafId);
    } else if (this.running) {
      this.lastTs = performance.now();
      this.rafId = requestAnimationFrame(this._loop);
    }
  }

  _getNormalizedPointer(e) {
    const rect = this.canvas.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    return {
      nx: Math.max(-1, Math.min(1, nx)),
      ny: Math.max(-1, Math.min(1, ny)),
    };
  }

  _handlePointerMove(e) {
    const { nx, ny } = this._getNormalizedPointer(e);
    this.state.targetLookX = nx;
    this.state.targetLookY = ny;

    if (this.isPointerDown && !this.cryoSleep) {
      this.petDragAccum += Math.hypot(e.movementX || 0, e.movementY || 0);
      if (this.petDragAccum > 36) {
        this.petDragAccum = 0;
        this.state.mood = 'happy';
        this.state.moodTimer = 1.2;
        this.state.squashVel = -1.2;
        spawnParticles(this.state, nx * 28, ny * 22, '#F7A61C', 4);
        this.callbacks.onPet?.();
      }
    }
  }

  _handlePointerDown(e) {
    this.isPointerDown = true;
    this.petDragAccum = 0;
    const { nx, ny } = this._getNormalizedPointer(e);
    this.state.targetLookX = nx;
    this.state.targetLookY = ny;
    this.poke();
  }

  _handlePointerUp() {
    this.isPointerDown = false;
  }

  poke() {
    if (this.cryoSleep) {
      this.state.squashVel = 1.0;
      spawnParticles(this.state, 0, -10, '#94A3B8', 4);
      this.callbacks.onPoke?.(true);
      return;
    }
    this.state.squashVel = 3.2;
    this.state.hopVel = -75;
    this.state.mood = 'surprised';
    this.state.moodTimer = 0.85;
    this.state.blink = 0.9;
    spawnParticles(this.state, 0, -12, '#24B0EC', 6);
    if (navigator.vibrate) {
      try { navigator.vibrate(14); } catch {}
    }
    this.callbacks.onPoke?.(false);
  }

  triggerFeed(rationType = 'FRESH') {
    this.cryoSleep = false;
    this.state.hopVel = -95;
    this.state.squashVel = 3.6;
    this.state.mood = rationType === 'SUGAR' ? 'wired' : 'happy';
    this.state.moodTimer = 1.8;
    const color =
      rationType === 'SUGAR' ? '#F7A61C' :
      rationType === 'PROTEIN' ? '#E0242A' :
      rationType === 'SYNTH' ? '#94A3B8' : '#24B0EC';
    spawnParticles(this.state, 0, 0, color, 12);
  }

  triggerEvolution() {
    this.state.evoTimer = 0.85;
    this.state.mood = 'happy';
    this.state.moodTimer = 2.0;
    spawnParticles(this.state, 0, -10, '#F7A61C', 16);
    spawnParticles(this.state, 0, 0, '#24B0EC', 14);
  }

  _tick(ts) {
    if (!this.running) return;
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;

    if (this.specimen) {
      stepRigState(this.state, dt, this.specimen, {
        cryoSleep: this.cryoSleep,
        baseMood: this.baseMood,
      });
      this.render();
    }
    this.rafId = requestAnimationFrame(this._loop);
  }

  render() {
    const dpr = window.devicePixelRatio || 1;
    const w = this.canvas.clientWidth || 300;
    const h = this.canvas.clientHeight || 300;
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
    }
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.5;
    const radius = Math.min(w, h) * 0.44;

    drawDishChamber(ctx, cx, cy, radius, {
      time: this.state.time,
      themeId: this.themeId,
      cryoSleep: this.cryoSleep,
      placedProps: this.placedProps,
      motes: this.motes,
      evoFlash: this.state.evoFlash,
    });

    if (this.specimen) {
      const petScale = (radius / 115) * 1.48;
      drawCreature(
        ctx,
        this.specimen,
        { ...this.state, cryoSleep: this.cryoSleep },
        { cx, cy: cy + 4, scale: petScale }
      );
    }

    // Draw particles
    for (const pt of this.state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(cx + pt.x, cy + pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }
}
