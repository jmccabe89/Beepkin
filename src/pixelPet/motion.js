// Ground & Sky Roaming Locomotion State Machine for 8-Bit Specimens

export class PetMotionController {
  constructor() {
    this.xNorm = 0.5;
    this.yNorm = 0.8;
    this.groundYNorm = 0.8;
    this.targetX = 0.5;
    this.targetY = 0.8;
    this.state = 'idle'; // 'idle' | 'roam' | 'pause' | 'sleep' | 'tap_visit'
    this.timer = 60;
    this.facingDir = 0; // -1 | 0 | 1
    this.phase = 0;
  }

  reset(archetype) {
    const isSky = archetype === 'flyer' || archetype === 'wisp' || archetype === 'star';
    this.xNorm = 0.5;
    this.groundYNorm = 0.81;
    this.yNorm = isSky ? 0.42 : 0.81;
    this.targetX = this.xNorm;
    this.targetY = this.yNorm;
    this.state = 'idle';
    this.timer = 50;
    this.facingDir = 0;
    this.phase = 0;
  }

  tapTo(normX, normY, archetype, isSleepy, minSkyYNorm = 0.24) {
    if (isSleepy) return;
    const isSky = archetype === 'flyer' || archetype === 'wisp' || archetype === 'star';
    this.targetX = Math.max(0.16, Math.min(0.84, normX));
    if (isSky) {
      const maxSkyY = Math.max(minSkyYNorm + 0.04, 0.74);
      this.targetY = Math.max(minSkyYNorm, Math.min(maxSkyY, normY));
    } else {
      this.groundYNorm = Math.max(0.76, Math.min(0.87, normY));
      this.targetY = this.groundYNorm;
    }
    this.state = 'tap_visit';
    this.timer = 140;
  }

  step({ archetype, mood, animType, minSkyYNorm = 0.24 }) {
    this.phase++;
    const isSky = archetype === 'flyer' || archetype === 'wisp' || archetype === 'star';
    const isSleepy = mood === 'Sleepy' || mood === 'Cryo-Sleep';

    // Speed multiplier from mood & DNA
    let speedMult = 1;
    if (mood === 'Happy') speedMult = 1.35;
    else if (mood === 'Hungry' || mood === 'Bored' || mood === 'Messy') speedMult = 0.65;
    if (animType === 'sugar') speedMult *= 1.5;
    else if (animType === 'protein') speedMult *= 0.72;

    if (isSleepy) {
      this.state = 'sleep';
      this.facingDir = 0;
      const restY = isSky ? 0.64 : this.groundYNorm;
      this.yNorm += (restY - this.yNorm) * 0.04;
      return this.getSnapshot(archetype, animType, isSleepy);
    }

    this.timer--;

    if (isSky && !isSleepy && this.yNorm < minSkyYNorm) {
      // Smoothly lower airborne pet into visible sky window when tray opens
      this.yNorm += (minSkyYNorm + 0.02 - this.yNorm) * 0.24;
      this.targetY = Math.max(this.targetY, minSkyYNorm + 0.02);
    }

    if (this.state === 'idle' || this.state === 'pause') {
      this.facingDir = 0;
      if (this.timer <= 0) {
        // Pick a new roam target
        const span = mood === 'Happy' ? 0.34 : mood === 'Content' ? 0.24 : 0.14;
        const dx = (Math.random() * 2 - 1) * span;
        this.targetX = Math.max(0.16, Math.min(0.84, this.xNorm + dx));
        if (isSky) {
          const maxSkyY = Math.max(minSkyYNorm + 0.04, 0.74);
          this.targetY = minSkyYNorm + Math.random() * Math.max(0.03, maxSkyY - minSkyYNorm);
        } else {
          this.groundYNorm = 0.77 + Math.random() * 0.09; // 0.77..0.86 on grass
          this.targetY = this.groundYNorm;
        }
        this.state = 'roam';
        this.timer = 90 + Math.floor(Math.random() * 60);
      }
    } else if (this.state === 'roam' || this.state === 'tap_visit') {
      const dx = this.targetX - this.xNorm;
      const dy = this.targetY - this.yNorm;
      const dist = Math.hypot(dx, dy);
      const stepSpeed = (this.state === 'tap_visit' ? 0.0065 : 0.0032) * speedMult;

      if (dist <= stepSpeed * 1.5 || this.timer <= 0) {
        this.xNorm = this.targetX;
        this.yNorm = this.targetY;
        this.facingDir = 0;
        this.state = 'pause';
        this.timer = 65 + Math.floor(Math.random() * 75);
      } else {
        this.xNorm += (dx / dist) * stepSpeed;
        this.yNorm += (dy / dist) * stepSpeed;
        this.facingDir = Math.abs(dx) > 0.004 ? (dx > 0 ? 1 : -1) : 0;
      }
    }

    return this.getSnapshot(archetype, animType, isSleepy);
  }

  getSnapshot(archetype, animType, isSleepy) {
    const isSky = archetype === 'flyer' || archetype === 'wisp' || archetype === 'star';
    let hopOffsetPx = 0;

    if (!isSleepy) {
      if (archetype === 'bunny' && (this.state === 'roam' || this.state === 'tap_visit')) {
        const cycle = (this.phase % 28) / 28;
        hopOffsetPx = Math.round(Math.sin(cycle * Math.PI) * 14);
      } else if (archetype === 'blob' && (this.state === 'roam' || this.state === 'tap_visit')) {
        hopOffsetPx = Math.round(Math.abs(Math.sin(this.phase * 0.12)) * 5);
      } else if (archetype === 'cap' && (this.state === 'roam' || this.state === 'tap_visit')) {
        hopOffsetPx = Math.round(Math.abs(Math.sin(this.phase * 0.18)) * 6);
      } else if (archetype === 'flyer') {
        hopOffsetPx = Math.round(Math.sin(this.phase * 0.09) * 8);
      } else if (archetype === 'wisp' || archetype === 'star') {
        hopOffsetPx = Math.round(Math.sin(this.phase * 0.07) * 9);
      } else if (animType === 'synth') {
        hopOffsetPx = 6 + Math.round(Math.sin(this.phase * 0.1) * 3);
      }
    }

    return {
      xNorm: this.xNorm,
      yNorm: this.yNorm,
      groundYNorm: isSky ? 0.81 : this.groundYNorm,
      hopOffsetPx,
      facingDir: this.facingDir,
      motionState: this.state,
      phase: this.phase,
    };
  }
}
