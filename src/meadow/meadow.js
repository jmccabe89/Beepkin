// Living Post-Graduation Meadow Sanctuary Controller

import { getGradSpriteEntry } from './spriteCache.js';

const MAX_VISIBLE_PETS = 12;

export class MeadowSanctuary {
  constructor({ onSelectPet, onCameraMove } = {}) {
    this.onSelectPet = onSelectPet;
    this.onCameraMove = onCameraMove;
    this.viewWidth = 360;
    this.viewHeight = 560;
    this.worldWidth = 1008;
    this.cameraX = 324;
    this.panTargetX = null;
    this.pets = [];
    this.props = []; // Reserved hook for future barcode-unlocked decor
    this.tick = 0;
    this.highlightId = null;
    this.highlightTimer = 0;
    this.previewMode = false;
  }

  setPreviewMode(flag) {
    this.previewMode = Boolean(flag);
  }

  resize(viewWidth, viewHeight) {
    const prevWorld = this.worldWidth;
    this.viewWidth = Math.max(240, Math.floor(viewWidth));
    this.viewHeight = Math.max(240, Math.floor(viewHeight));
    this.worldWidth = Math.max(960, Math.round(this.viewWidth * 2.8));

    if (prevWorld !== this.worldWidth) {
      this.cameraX = Math.round((this.worldWidth - this.viewWidth) * 0.5);
    }
    this.clampCamera();
  }

  clampCamera() {
    const maxCam = Math.max(0, this.worldWidth - this.viewWidth);
    this.cameraX = Math.max(0, Math.min(maxCam, this.cameraX));
  }

  panBy(dx) {
    this.panTargetX = null;
    this.cameraX += dx;
    this.clampCamera();
    this.onCameraMove?.(this.cameraX, this.worldWidth, this.viewWidth);
  }

  panToPet(gradId) {
    const pet = this.pets.find((p) => p.grad.id === gradId);
    if (!pet) return;
    this.panTargetX = Math.max(
      0,
      Math.min(this.worldWidth - this.viewWidth, pet.x - this.viewWidth * 0.5)
    );
    this.highlightId = gradId;
    this.highlightTimer = 140;
  }

  syncAlbum(album = []) {
    const visible = album.filter((g) => !g.hiddenInMeadow);
    const pinned = visible.filter((g) => g.pinned);
    const unpinned = visible.filter((g) => !g.pinned);
    const chosen = [...pinned, ...unpinned].slice(0, MAX_VISIBLE_PETS);

    const existingMap = new Map(this.pets.map((p) => [p.grad.id, p]));
    this.pets = chosen.map((grad, idx) => {
      const prev = existingMap.get(grad.id);
      const sprite = getGradSpriteEntry(grad, 4);
      const archetype = sprite.specimen.traits.archetype || 'walker';
      const isSky = archetype === 'flyer' || archetype === 'wisp' || archetype === 'star';

      if (prev) {
        prev.grad = grad;
        prev.sprite = sprite;
        return prev;
      }

      const startX = 100 + ((idx * 173 + 80) % Math.max(200, this.worldWidth - 200));
      const groundY = 0.78 + (idx % 4) * 0.03;
      const startY = isSky ? 0.24 + (idx % 3) * 0.1 : groundY;

      return {
        grad,
        sprite,
        archetype,
        isSky,
        animType: sprite.specimen.animType,
        x: startX,
        yNorm: startY,
        groundYNorm: isSky ? 0.82 : groundY,
        targetX: startX,
        targetYNorm: startY,
        state: 'idle',
        timer: 30 + (idx * 23) % 80,
        facingDir: 0,
        phase: idx * 17,
        hopOffsetPx: 0,
        emote: null, // { type: 'heart' | 'note', timer }
        emoteCooldown: 90,
      };
    });
  }

  handleTap(viewX, viewY, isNight) {
    if (this.previewMode) return false;
    const worldX = viewX + this.cameraX;

    // 1. Hit-test pets (topmost/frontmost first)
    const sorted = [...this.pets].sort((a, b) => b.yNorm - a.yNorm);
    for (const p of sorted) {
      const py = p.yNorm * this.viewHeight - p.hopOffsetPx - 44;
      if (Math.abs(worldX - p.x) <= 38 && Math.abs(viewY - py) <= 44) {
        p.hopOffsetPx = 12;
        this.onSelectPet?.(p.grad);
        return true;
      }
    }

    // 2. Empty meadow tap: call 1-2 nearby pets curiously
    if (!isNight) {
      const tapYNorm = viewY / Math.max(1, this.viewHeight);
      const nearest = [...this.pets]
        .sort((a, b) => Math.abs(a.x - worldX) - Math.abs(b.x - worldX))
        .slice(0, 2);

      nearest.forEach((p, idx) => {
        p.targetX = Math.max(60, Math.min(this.worldWidth - 60, worldX + (idx === 0 ? -18 : 22)));
        p.targetYNorm = p.isSky
          ? Math.max(0.22, Math.min(0.52, tapYNorm))
          : Math.max(0.77, Math.min(0.89, tapYNorm));
        p.state = 'roam';
        p.timer = 130;
      });
    }
    return false;
  }

  step(isNight) {
    this.tick++;
    if (this.highlightTimer > 0) this.highlightTimer--;

    if (this.panTargetX !== null) {
      const diff = this.panTargetX - this.cameraX;
      if (Math.abs(diff) < 1.5) {
        this.cameraX = this.panTargetX;
        this.panTargetX = null;
      } else {
        this.cameraX += diff * 0.14;
      }
      this.onCameraMove?.(this.cameraX, this.worldWidth, this.viewWidth);
    }

    for (const p of this.pets) {
      p.phase++;
      if (p.emoteCooldown > 0) p.emoteCooldown--;
      if (p.emote) {
        p.emote.timer--;
        if (p.emote.timer <= 0) p.emote = null;
      }

      if (isNight) {
        p.state = 'sleep';
        p.facingDir = 0;
        const restY = p.isSky ? 0.66 : p.groundYNorm;
        p.yNorm += (restY - p.yNorm) * 0.04;
        p.hopOffsetPx = 0;
        continue;
      }

      p.timer--;
      if (p.state === 'idle' || p.state === 'sleep') {
        p.facingDir = 0;
        p.hopOffsetPx = Math.max(0, p.hopOffsetPx - 1);
        if (p.timer <= 0) {
          const dx = (Math.random() * 2 - 1) * 180;
          p.targetX = Math.max(64, Math.min(this.worldWidth - 64, p.x + dx));
          p.targetYNorm = p.isSky
            ? 0.22 + Math.random() * 0.3
            : 0.77 + Math.random() * 0.11;
          p.state = 'roam';
          p.timer = 110 + Math.floor(Math.random() * 70);
        }
      } else if (p.state === 'roam') {
        const dx = p.targetX - p.x;
        const dy = (p.targetYNorm - p.yNorm) * this.viewHeight;
        const dist = Math.hypot(dx, dy);
        const spd = p.animType === 'sugar' ? 1.55 : p.animType === 'protein' ? 0.8 : 1.15;

        if (dist <= spd * 1.6 || p.timer <= 0) {
          p.x = p.targetX;
          p.yNorm = p.targetYNorm;
          p.facingDir = 0;
          p.state = 'idle';
          p.timer = 70 + Math.floor(Math.random() * 90);
        } else {
          p.x += (dx / dist) * spd;
          p.yNorm += ((dy / dist) * spd) / Math.max(1, this.viewHeight);
          p.facingDir = Math.abs(dx) > 1.5 ? (dx > 0 ? 1 : -1) : 0;
        }
      }

      // Vertical bounce / glide offset
      if (p.archetype === 'bunny' && p.state === 'roam') {
        const cyc = (p.phase % 26) / 26;
        p.hopOffsetPx = Math.round(Math.sin(cyc * Math.PI) * 10);
      } else if (p.archetype === 'blob' && p.state === 'roam') {
        p.hopOffsetPx = Math.round(Math.abs(Math.sin(p.phase * 0.12)) * 4);
      } else if (p.archetype === 'cap' && p.state === 'roam') {
        p.hopOffsetPx = Math.round(Math.abs(Math.sin(p.phase * 0.18)) * 5);
      } else if (p.archetype === 'flyer') {
        p.hopOffsetPx = Math.round(Math.sin(p.phase * 0.09) * 6);
      } else if (p.archetype === 'wisp' || p.archetype === 'star') {
        p.hopOffsetPx = Math.round(Math.sin(p.phase * 0.07) * 8);
      } else if (p.animType === 'synth') {
        p.hopOffsetPx = 4 + Math.round(Math.sin(p.phase * 0.1) * 2);
      } else {
        p.hopOffsetPx = 0;
      }
    }

    // Cozy Social Emotes between nearby ground pets
    if (!isNight) {
      const groundPets = this.pets.filter((p) => !p.isSky && p.emoteCooldown <= 0 && !p.emote);
      for (let i = 0; i < groundPets.length; i++) {
        for (let j = i + 1; j < groundPets.length; j++) {
          const a = groundPets[i];
          const b = groundPets[j];
          if (Math.abs(a.x - b.x) < 46 && Math.abs(a.yNorm - b.yNorm) < 0.05) {
            const type = (a.phase + b.phase) % 2 === 0 ? 'heart' : 'note';
            a.state = 'idle';
            b.state = 'idle';
            a.timer = 75;
            b.timer = 75;
            a.facingDir = b.x >= a.x ? 1 : -1;
            b.facingDir = a.x >= b.x ? 1 : -1;
            a.emote = { type, timer: 68 };
            b.emote = { type, timer: 68 };
            a.emoteCooldown = 260;
            b.emoteCooldown = 260;
            break;
          }
        }
      }
    }
  }

  render(ctx, isNight) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, this.viewWidth, this.viewHeight);

    // Depth sort by ground/y position so front pets overlap rear pets cleanly
    const sorted = [...this.pets].sort((a, b) => a.yNorm - b.yNorm);

    for (const p of sorted) {
      const sx = Math.round(p.x - this.cameraX);
      if (sx < -80 || sx > this.viewWidth + 80) continue;

      const py = Math.round(p.yNorm * this.viewHeight - p.hopOffsetPx);
      const groundY = Math.round((p.isSky ? 0.82 : p.yNorm) * this.viewHeight);
      const altitude = Math.max(0, groundY - py);

      // 1. Detached Ground Shadow
      const shadowW = Math.max(14, 42 - Math.floor(altitude / 10));
      const shadowAlpha = Math.max(0.1, 0.28 - altitude * 0.0008);
      ctx.fillStyle = `rgba(74, 52, 77, ${shadowAlpha.toFixed(2)})`;
      ctx.fillRect(Math.round(sx - shadowW * 0.5), groundY - 4, shadowW, 4);

      // 2. Choose pre-baked sprite frame
      const f = p.sprite.frames;
      let frameCanvas = f.idle;
      if (isNight) {
        frameCanvas = f.sleep;
      } else if (p.archetype === 'flyer' && f.flapUp) {
        const cycle = [f.flapUp, f.flapMid, f.flapDown, f.flapMid];
        frameCanvas = cycle[Math.floor(p.phase / 8) % 4];
      } else if (p.state === 'roam') {
        const stepFlip = Math.floor(p.phase / 12) % 2 === 0;
        frameCanvas = p.facingDir < 0 ? (stepFlip ? f.stepALeft : f.stepBLeft) : stepFlip ? f.stepA : f.stepB;
      } else if (p.phase % 150 > 142) {
        frameCanvas = f.blink;
      }

      const dim = p.sprite.dim;
      const drawX = Math.round(sx - dim * 0.5);
      const drawY = Math.round(py - dim + 10);
      ctx.drawImage(frameCanvas, drawX, drawY);

      // Highlight ring when focused from Roster
      if (this.highlightId === p.grad.id && this.highlightTimer > 0) {
        ctx.strokeStyle = '#FFD166';
        ctx.lineWidth = 3;
        ctx.strokeRect(drawX + 18, drawY + 14, dim - 36, dim - 20);
      }

      // 3. Night Zzz or Social Emote (♥ / ♪)
      if (isNight && p.phase % 90 < 60) {
        const zOff = Math.floor(p.phase / 20) % 3;
        ctx.fillStyle = '#6B5175';
        ctx.fillRect(sx + 12, drawY + 16 - zOff * 3, 4, 2);
        ctx.fillRect(sx + 14, drawY + 18 - zOff * 3, 2, 2);
        ctx.fillRect(sx + 12, drawY + 20 - zOff * 3, 4, 2);
      } else if (p.emote) {
        const floatY = Math.round((68 - p.emote.timer) * 0.25);
        const ex = sx - 4;
        const ey = drawY + 12 - floatY;
        if (p.emote.type === 'heart') {
          ctx.fillStyle = '#FFA8C2';
          ctx.fillRect(ex, ey, 3, 3);
          ctx.fillRect(ex + 5, ey, 3, 3);
          ctx.fillRect(ex + 1, ey + 2, 6, 3);
          ctx.fillRect(ex + 3, ey + 5, 2, 2);
        } else {
          ctx.fillStyle = '#FFD166';
          ctx.fillRect(ex + 2, ey, 5, 2);
          ctx.fillRect(ex + 2, ey, 2, 6);
          ctx.fillRect(ex, ey + 5, 4, 3);
        }
      }
    }

    ctx.restore();
  }
}
