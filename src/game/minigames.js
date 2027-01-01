// Cozy 8-bit Mini-Game Controller: Crumb Catch, Bounce Ball, Bush Peekaboo

import {
  playCatchChime,
  playGoldenCatch,
  playDustBonk,
  playBallBounce,
  playBallDrop,
  playBushRustle,
  playPeekReveal,
} from '../audio/sfx.js';

const PLAY_BALL_MATRIX = [
  '....####....',
  '..##PPPP##..',
  '.#PWWPPPYY#.',
  '.#PWPPPYYR#.',
  '#PPPPPYYRRR#',
  '#PPPPYYRRRR#',
  '#PPPYYRRRRR#',
  '#PPYYRRRRRR#',
  '.#YYRRRRRR#.',
  '.#YRRRRRRR#.',
  '..##RRRR##..',
  '....####....',
];

const BERRY_MATRIX = [
  '..##..',
  '.#GG#.',
  '#RRRR#',
  '#WRRR#',
  '.#RR#.',
  '..##..',
];

const STAR_CRUMB_MATRIX = [
  '..##..',
  '.#YY#.',
  '#YWWY#',
  '#YYYY#',
  '.#YY#.',
  '..##..',
];

const DUST_PUFF_MATRIX = [
  '.####.',
  '#DDDD#',
  '#DMMD#',
  '.####.',
];

const BUSH_MATRIX = [
  '....######....',
  '..##GGGGGG##..',
  '.#GGLLLLLLGG#.',
  '#GLLPGGGGGGPG#',
  '#GGGGGGGPGGGG#',
  '#GGGDDDGGGGDD#',
  '.#DDDDDDDDDD#.',
  '..##########..',
];

function drawPixelMatrix(ctx, matrix, palette, cx, cy, pxSize) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const startX = Math.round(cx - (cols * pxSize) * 0.5);
  const startY = Math.round(cy - (rows * pxSize) * 0.5);
  for (let y = 0; y < rows; y++) {
    const row = matrix[y];
    for (let x = 0; x < cols; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      ctx.fillStyle = palette[ch] || '#4A344D';
      ctx.fillRect(startX + x * pxSize, startY + y * pxSize, pxSize, pxSize);
    }
  }
}

export class MiniGameSession {
  constructor({ gameId, stageEl, archetype, reducedMotion = false, onHudUpdate, onFinish }) {
    this.gameId = gameId;
    this.stageEl = stageEl;
    this.archetype = archetype || 'walker';
    this.isSkyPet = ['flyer', 'wisp', 'star'].includes(this.archetype);
    this.reducedMotion = reducedMotion;
    this.onHudUpdate = onHudUpdate;
    this.onFinish = onFinish;

    this.phase = gameId === 'peekaboo' ? 'playing' : 'countdown';
    this.countdownElapsed = 0;
    this.countdownDur = reducedMotion ? 0.55 : 0.9;

    this.score = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.duration = 18;
    this.timeLeft = 18;

    this.petXNorm = 0.5;
    this.targetXNorm = 0.5;
    this.facingDir = 0;
    this.bonkUntil = 0;
    this.happyUntil = 0;
    this.keys = { left: false, right: false };
    this.lastPerf = performance.now();

    // Floating pixel pops inside canvas
    this.pops = [];

    // Catch state
    this.items = [];
    this.spawnTimer = 0.25;

    // Bounce state
    this.ball = {
      xNorm: 0.5,
      yPx: 140,
      vxPx: 75,
      vyPx: -160,
      respawnWait: 0,
    };

    // Peekaboo state
    this.peek = {
      round: 1,
      maxRounds: 3,
      subPhase: 'peek', // 'peek' | 'shuffle' | 'pick' | 'reveal'
      subTimer: 0,
      correctCount: 0,
      bushes: [
        { id: 0, slot: 0, xNorm: 0.22, yOffset: 0, rustle: 0 },
        { id: 1, slot: 1, xNorm: 0.5, yOffset: 0, rustle: 0 },
        { id: 2, slot: 2, xNorm: 0.78, yOffset: 0, rustle: 0 },
      ],
      prizeBushId: Math.floor(Math.random() * 3),
      swapsLeft: 0,
      swapAnim: null,
      pickedBushId: -1,
      wasCorrect: false,
    };
    if (this.gameId === 'peekaboo') {
      this._startPeekRound(1);
    }

    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);

    this.stageEl.addEventListener('pointerdown', this._onPointerDown);
    this.stageEl.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
  }

  destroy() {
    this.stageEl.removeEventListener('pointerdown', this._onPointerDown);
    this.stageEl.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
  }

  _addPop(x, y, text, color = '#4A344D') {
    this.pops.push({ x, y, text, color, life: 0.65, maxLife: 0.65 });
  }

  _recordHit(pts, isStreakGain = true) {
    this.score += pts;
    if (isStreakGain) {
      this.streak += 1;
      if (this.streak > this.maxStreak) this.maxStreak = this.streak;
    }
    this.happyUntil = performance.now() + 420;
  }

  _handleKeyDown(e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.keys.right = true;
  }

  _handleKeyUp(e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.keys.right = false;
  }

  _handlePointerDown(e) {
    if (this.phase !== 'playing') return;
    const rect = this.stageEl.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const nx = Math.max(0.12, Math.min(0.88, px / Math.max(1, rect.width)));

    if (this.gameId === 'catch') {
      this.targetXNorm = nx;
      return;
    }

    if (this.gameId === 'bounce') {
      if (this.ball.respawnWait > 0) return;
      const bx = this.ball.xNorm * rect.width;
      const by = this.ball.yPx;
      const dist = Math.hypot(px - bx, py - by);
      // Generous 48x48 ball + 16px tap radius (~40px)
      if (dist <= 44) {
        const prevX = this.ball.xNorm;
        const driftSign = prevX > 0.5 ? -1 : 1;
        const speedMult = (this.reducedMotion ? 0.78 : 1) * (1 + Math.min(0.45, this.streak * 0.03));
        this.ball.vyPx = -(390 + Math.random() * 55) * speedMult;
        this.ball.vxPx = driftSign * (95 + Math.random() * 110) * speedMult;
        const pts = this.streak >= 5 ? 2 : 1;
        this._recordHit(pts, true);
        playBallBounce(this.streak);
        this._addPop(bx, by - 22, `+${pts}`, pts > 1 ? '#FFD166' : '#8E63C9');
      }
      return;
    }

    if (this.gameId === 'peekaboo' && this.peek.subPhase === 'pick') {
      const grassY = rect.height * 0.79;
      let hitBush = null;
      for (const b of this.peek.bushes) {
        const bx = b.xNorm * rect.width;
        if (Math.abs(px - bx) <= 44 && Math.abs(py - grassY) <= 50) {
          hitBush = b;
          break;
        }
      }
      if (!hitBush) return;
      this.peek.pickedBushId = hitBush.id;
      const correct = hitBush.id === this.peek.prizeBushId;
      this.peek.wasCorrect = correct;
      if (correct) {
        const pts = this.peek.round === 3 ? 4 : 3;
        this.peek.correctCount += 1;
        this._recordHit(pts, true);
        playPeekReveal(true);
        this._addPop(hitBush.xNorm * rect.width, grassY - 46, `+${pts}!`, '#3EA87A');
      } else {
        this.streak = 0;
        this.score += 1;
        playPeekReveal(false);
        this._addPop(hitBush.xNorm * rect.width, grassY - 46, '+1', '#7E6582');
      }
      this.peek.subPhase = 'reveal';
      this.peek.subTimer = 0.85;
    }
  }

  _handlePointerMove(e) {
    if (this.phase !== 'playing' || this.gameId !== 'catch') return;
    if (e.buttons === 0 && e.pointerType === 'mouse') return;
    const rect = this.stageEl.getBoundingClientRect();
    const nx = Math.max(0.12, Math.min(0.88, (e.clientX - rect.left) / Math.max(1, rect.width)));
    this.targetXNorm = nx;
  }

  _startPeekRound(roundNum) {
    this.peek.round = roundNum;
    this.peek.subPhase = 'peek';
    this.peek.subTimer = 0.9;
    this.peek.pickedBushId = -1;
    this.peek.prizeBushId = Math.floor(Math.random() * 3);
    this.peek.swapAnim = null;
    this.peek.swapsLeft = roundNum === 1 ? 4 : roundNum === 2 ? 5 : 6;
    const slotXs = [0.22, 0.5, 0.78];
    this.peek.bushes.forEach((b, i) => {
      b.slot = i;
      b.xNorm = slotXs[i];
      b.yOffset = 0;
      b.rustle = 0;
    });
  }

  _triggerNextSwap() {
    if (this.peek.swapsLeft <= 0) {
      this.peek.subPhase = 'pick';
      return;
    }
    this.peek.swapsLeft -= 1;
    const a = Math.floor(Math.random() * 3);
    let b = Math.floor(Math.random() * 3);
    if (b === a) b = (a + 1) % 3;
    const bushA = this.peek.bushes[a];
    const bushB = this.peek.bushes[b];
    const durBase = this.peek.round === 1 ? 0.42 : this.peek.round === 2 ? 0.36 : 0.3;
    this.peek.swapAnim = {
      bushA,
      bushB,
      startXA: bushA.xNorm,
      startXB: bushB.xNorm,
      slotA: bushA.slot,
      slotB: bushB.slot,
      elapsed: 0,
      dur: this.reducedMotion ? durBase * 1.35 : durBase,
    };
    playBushRustle();
  }

  _finishGame() {
    if (this.phase === 'done') return;
    this.phase = 'done';
    let norm = 0;
    if (this.gameId === 'catch') {
      norm = Math.min(1, this.score / 22);
    } else if (this.gameId === 'bounce') {
      norm = Math.min(1, this.score / 20);
    } else {
      norm = Math.min(1, Math.max(0, (this.score - 3) / 7));
    }
    this.onFinish?.({
      gameId: this.gameId,
      rawScore: this.score,
      normalizedScore: norm,
      maxStreak: this.maxStreak,
      correctCount: this.peek.correctCount,
    });
  }

  step(nowPerf, width, height) {
    const dt = Math.min(0.05, Math.max(0.001, (nowPerf - this.lastPerf) / 1000));
    this.lastPerf = nowPerf;

    // Update floating pops
    for (let i = this.pops.length - 1; i >= 0; i--) {
      this.pops[i].life -= dt;
      this.pops[i].y -= 28 * dt;
      if (this.pops[i].life <= 0) this.pops.splice(i, 1);
    }

    if (this.phase === 'countdown') {
      this.countdownElapsed += dt;
      if (this.countdownElapsed >= this.countdownDur) {
        this.phase = 'playing';
      }
      this._emitHud();
      return this._getPetPose(width, height, nowPerf);
    }

    if (this.phase !== 'playing') {
      return this._getPetPose(width, height, nowPerf);
    }

    if (this.gameId === 'catch') {
      this._stepCatch(dt, nowPerf, width, height);
    } else if (this.gameId === 'bounce') {
      this._stepBounce(dt, nowPerf, width, height);
    } else if (this.gameId === 'peekaboo') {
      this._stepPeekaboo(dt);
    }

    this._emitHud();
    return this._getPetPose(width, height, nowPerf);
  }

  _stepCatch(dt, nowPerf, width, height) {
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft <= 0) {
      this._finishGame();
      return;
    }

    if (this.keys.left) this.targetXNorm = Math.max(0.12, this.targetXNorm - 0.85 * dt);
    if (this.keys.right) this.targetXNorm = Math.min(0.88, this.targetXNorm + 0.85 * dt);

    const prevX = this.petXNorm;
    const diff = this.targetXNorm - this.petXNorm;
    this.petXNorm += diff * Math.min(1, dt * 11);
    this.facingDir = Math.abs(this.petXNorm - prevX) > 0.0015 ? (diff > 0 ? 1 : -1) : 0;

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const finalRush = this.timeLeft <= 6;
      this.spawnTimer = (this.reducedMotion ? 0.65 : finalRush ? 0.44 : 0.54) + Math.random() * 0.16;
      const roll = Math.random();
      const dustChance = finalRush ? 0.25 : 0.18;
      let kind = 'berry';
      if (roll < dustChance) kind = 'dust';
      else if (roll < dustChance + 0.18) kind = 'star';

      const baseSpeed = (this.reducedMotion ? 115 : 155) + (finalRush ? 32 : 0) + Math.random() * 35;
      this.items.push({
        kind,
        xNorm: 0.13 + Math.random() * 0.74,
        yPx: 46,
        vy: baseSpeed,
      });
    }

    const petPxX = this.petXNorm * width;
    const petPxY = this.isSkyPet ? height * 0.66 : height * 0.81 - 32;
    const floorY = height * 0.83;

    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.yPx += it.vy * dt;
      const ix = it.xNorm * width;
      const dx = Math.abs(ix - petPxX);
      const dy = Math.abs(it.yPx - petPxY);

      if (dx <= 42 && dy <= 44) {
        this.items.splice(i, 1);
        if (it.kind === 'dust') {
          this.streak = 0;
          this.bonkUntil = nowPerf + 500;
          playDustBonk();
          this._addPop(ix, it.yPx - 12, 'POOF!', '#7E6582');
        } else if (it.kind === 'star') {
          this._recordHit(3, true);
          playGoldenCatch();
          this._addPop(ix, it.yPx - 12, '+3!', '#F59E0B');
        } else {
          this._recordHit(1, true);
          playCatchChime(this.streak);
          this._addPop(ix, it.yPx - 12, '+1', '#3EA87A');
        }
        continue;
      }

      if (it.yPx > floorY) {
        this.items.splice(i, 1);
      }
    }
  }

  _stepBounce(dt, nowPerf, width, height) {
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft <= 0) {
      this._finishGame();
      return;
    }

    const groundY = height * 0.81;
    const topHudBound = 76;

    if (this.ball.respawnWait > 0) {
      this.ball.respawnWait -= dt;
      if (this.ball.respawnWait <= 0) {
        this.ball.xNorm = 0.5;
        this.ball.yPx = groundY - 40;
        this.ball.vyPx = -380;
        this.ball.vxPx = (Math.random() > 0.5 ? 1 : -1) * 75;
      }
    } else {
      const grav = this.reducedMotion ? 470 : 620;
      this.ball.vyPx += grav * dt;
      this.ball.yPx += this.ball.vyPx * dt;
      const nextX = (this.ball.xNorm * width + this.ball.vxPx * dt) / Math.max(1, width);
      if (nextX < 0.12) {
        this.ball.xNorm = 0.12;
        this.ball.vxPx = Math.abs(this.ball.vxPx);
      } else if (nextX > 0.88) {
        this.ball.xNorm = 0.88;
        this.ball.vxPx = -Math.abs(this.ball.vxPx);
      } else {
        this.ball.xNorm = nextX;
      }

      if (this.ball.yPx < topHudBound) {
        this.ball.yPx = topHudBound;
        this.ball.vyPx = Math.abs(this.ball.vyPx) * 0.55;
      }

      if (this.ball.yPx >= groundY - 22) {
        this.ball.yPx = groundY - 22;
        this.streak = 0;
        this.ball.respawnWait = 0.35;
        playBallDrop();
        this._addPop(this.ball.xNorm * width, groundY - 36, 'OOPS!', '#7E6582');
      }
    }

    // Pet tracks ball X playfully underneath
    const target = Math.max(0.16, Math.min(0.84, this.ball.xNorm));
    const diff = target - this.petXNorm;
    this.petXNorm += diff * Math.min(1, dt * 4.5);
    this.facingDir = Math.abs(diff) > 0.04 ? (diff > 0 ? 1 : -1) : 0;
  }

  _stepPeekaboo(dt) {
    const p = this.peek;
    if (p.subPhase === 'peek') {
      p.subTimer -= dt;
      if (p.subTimer <= 0) {
        p.subPhase = 'shuffle';
        this._triggerNextSwap();
      }
    } else if (p.subPhase === 'shuffle') {
      if (p.swapAnim) {
        const s = p.swapAnim;
        s.elapsed += dt;
        const t = Math.min(1, s.elapsed / s.dur);
        const smooth = t * t * (3 - 2 * t);
        s.bushA.xNorm = s.startXA + (s.startXB - s.startXA) * smooth;
        s.bushB.xNorm = s.startXB + (s.startXA - s.startXB) * smooth;
        s.bushA.yOffset = -Math.sin(t * Math.PI) * 18;
        s.bushB.yOffset = Math.sin(t * Math.PI) * 14;
        if (t >= 1) {
          s.bushA.slot = s.slotB;
          s.bushB.slot = s.slotA;
          s.bushA.xNorm = s.startXB;
          s.bushB.xNorm = s.startXA;
          s.bushA.yOffset = 0;
          s.bushB.yOffset = 0;
          p.swapAnim = null;
          this._triggerNextSwap();
        }
      }
    } else if (p.subPhase === 'reveal') {
      p.subTimer -= dt;
      if (p.subTimer <= 0) {
        if (p.round >= p.maxRounds) {
          this._finishGame();
        } else {
          this._startPeekRound(p.round + 1);
        }
      }
    }

    // Pet stands near center or leans toward picked bush
    if (p.subPhase === 'reveal' && p.pickedBushId >= 0) {
      const targetBush = p.bushes.find((b) => b.id === p.pickedBushId);
      if (targetBush) {
        const diff = targetBush.xNorm - this.petXNorm;
        this.petXNorm += diff * Math.min(1, dt * 6);
        this.facingDir = Math.abs(diff) > 0.03 ? (diff > 0 ? 1 : -1) : 0;
      }
    } else {
      this.petXNorm += (0.5 - this.petXNorm) * Math.min(1, dt * 5);
      this.facingDir = 0;
    }
  }

  _getPetPose(width, height, nowPerf) {
    const groundY = height * 0.81;
    let anchorY = this.isSkyPet ? height * 0.68 : groundY;
    let hopOffsetPx = 0;
    let mood = 'Happy';

    if (this.gameId === 'peekaboo') {
      anchorY = this.isSkyPet ? height * 0.52 : groundY - 46;
      if (this.peek.subPhase === 'reveal' && this.peek.wasCorrect) {
        hopOffsetPx = Math.round(Math.abs(Math.sin(nowPerf * 0.015)) * 10);
      }
    } else if (this.gameId === 'catch') {
      if (nowPerf < this.bonkUntil) {
        mood = 'Unwell';
        hopOffsetPx = Math.round(Math.sin(nowPerf * 0.05) * 3);
      } else if (Math.abs(this.targetXNorm - this.petXNorm) > 0.025 && !this.isSkyPet) {
        hopOffsetPx = Math.round(Math.abs(Math.sin(nowPerf * 0.02)) * 6);
      }
    } else if (this.gameId === 'bounce') {
      hopOffsetPx = this.ball.respawnWait > 0 ? 0 : Math.round(Math.abs(Math.sin(nowPerf * 0.012)) * 5);
    }

    return {
      anchorX: this.petXNorm * width,
      anchorY,
      groundY: this.gameId === 'peekaboo' && !this.isSkyPet ? anchorY : groundY,
      hopOffsetPx,
      facingDir: this.facingDir,
      mood,
      happyEyes: nowPerf < this.happyUntil,
    };
  }

  _emitHud() {
    this.onHudUpdate?.({
      gameId: this.gameId,
      phase: this.phase,
      countdownText: this.phase === 'countdown' ? (this.countdownElapsed < this.countdownDur * 0.55 ? 'READY!' : 'GO!') : '',
      score: this.score,
      streak: this.streak,
      timePct: this.gameId === 'peekaboo' ? 100 : Math.max(0, Math.min(100, (this.timeLeft / this.duration) * 100)),
      round: this.peek.round,
      maxRounds: this.peek.maxRounds,
      subPhase: this.peek.subPhase,
    });
  }

  renderOverlay(ctx, width, height) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    if (this.gameId === 'catch') {
      for (const it of this.items) {
        const ix = it.xNorm * width;
        if (it.kind === 'berry') {
          drawPixelMatrix(ctx, BERRY_MATRIX, { '#': '#4A344D', G: '#3EA87A', R: '#FF85A8', W: '#FFFDF9' }, ix, it.yPx, 4);
        } else if (it.kind === 'star') {
          drawPixelMatrix(ctx, STAR_CRUMB_MATRIX, { '#': '#4A344D', Y: '#FFD166', W: '#FFFDF9' }, ix, it.yPx, 5);
        } else {
          drawPixelMatrix(ctx, DUST_PUFF_MATRIX, { '#': '#4A344D', D: '#9E87A3', M: '#D9CEF0' }, ix, it.yPx, 4);
        }
      }
    } else if (this.gameId === 'bounce') {
      if (this.ball.respawnWait <= 0) {
        const bx = this.ball.xNorm * width;
        const groundY = height * 0.81;
        const alt = Math.max(0, groundY - this.ball.yPx);
        const shadowW = Math.max(14, 34 - Math.floor(alt / 16));
        ctx.fillStyle = 'rgba(74, 52, 77, 0.22)';
        ctx.fillRect(Math.round(bx - shadowW * 0.5), Math.round(groundY), shadowW, 4);
        drawPixelMatrix(
          ctx,
          PLAY_BALL_MATRIX,
          { '#': '#4A344D', P: '#8E63C9', Y: '#FFD166', R: '#FF8AA8', W: '#FFFDF9' },
          bx,
          this.ball.yPx,
          4
        );
      }
    } else if (this.gameId === 'peekaboo') {
      const grassY = height * 0.79;
      for (const b of this.peek.bushes) {
        const bx = b.xNorm * width;
        const by = grassY + b.yOffset;
        const isPrize = b.id === this.peek.prizeBushId;
        const showPrize =
          isPrize &&
          ((this.peek.subPhase === 'peek' && this.peek.subTimer > 0.18) || this.peek.subPhase === 'reveal');

        if (showPrize) {
          const popLift = this.peek.subPhase === 'peek' ? Math.sin((this.peek.subTimer / 0.9) * Math.PI) * 14 : 18;
          drawPixelMatrix(
            ctx,
            STAR_CRUMB_MATRIX,
            { '#': '#4A344D', Y: '#FFD166', W: '#FFFDF9' },
            bx,
            by - 22 - popLift,
            4
          );
        }

        // Shadow under bush
        ctx.fillStyle = 'rgba(74, 52, 77, 0.22)';
        ctx.fillRect(Math.round(bx - 22), Math.round(grassY + 14), 44, 4);

        drawPixelMatrix(
          ctx,
          BUSH_MATRIX,
          { '#': '#4A344D', G: '#3EA87A', L: '#6BE0B5', D: '#2B855E', P: '#FFA8C2' },
          bx,
          by,
          4
        );
      }
    }

    // Floating pixel score pops
    ctx.font = '700 14px Fredoka, ui-rounded, sans-serif';
    ctx.textAlign = 'center';
    for (const pop of this.pops) {
      ctx.globalAlpha = Math.max(0, Math.min(1, pop.life / pop.maxLife));
      ctx.fillStyle = '#FFFDF9';
      ctx.fillText(pop.text, Math.round(pop.x) + 1, Math.round(pop.y) + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, Math.round(pop.x), Math.round(pop.y));
    }
    ctx.restore();
  }
}
