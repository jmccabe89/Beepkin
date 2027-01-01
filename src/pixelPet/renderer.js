import { PX } from './generator.js';
import { TAPERED_EGG_MATRIX } from './eggs.js';

export function drawHatchEgg(ctx, eggMeta, options = {}) {
  const {
    width = 360,
    height = 360,
    groundY = height * 0.81,
    pxSize = 7,
    elapsed = 0,
    popAt = 1150,
    reducedMotion = false,
  } = options;

  const p = eggMeta?.palette || {};
  const colors = {
    '#': p.outline || '#4A344D',
    F: p.fill || '#FFE4A3',
    W: p.highlight || '#FFFDF9',
    S: p.shadow || '#F2B86B',
    P: p.speckleA || '#FF85A8',
    B: p.speckleB || '#6ECBF5',
  };

  let wigglePx = 0;
  if (!reducedMotion && elapsed < popAt) {
    const progress = Math.max(0, Math.min(1, elapsed / Math.max(1, popAt)));
    const phase = progress < 0.35 ? elapsed / 155 : progress < 0.72 ? elapsed / 98 : elapsed / 62;
    const wave = Math.sin(phase * Math.PI);
    wigglePx = Math.abs(wave) > 0.42 ? (wave > 0 ? 1 : -1) : 0;
  }

  const eggW = 12 * pxSize;
  const eggH = 12 * pxSize;
  const startX = Math.round(width * 0.5 - eggW * 0.5) + wigglePx * pxSize;
  const startY = Math.round(groundY - eggH);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, width, height);

  // Grounded pixel shadow bar
  ctx.fillStyle = 'rgba(74, 52, 77, 0.24)';
  ctx.fillRect(Math.round(width * 0.5 - 4 * pxSize), Math.round(groundY), 8 * pxSize, pxSize);

  for (let y = 0; y < 12; y++) {
    const row = TAPERED_EGG_MATRIX[y];
    for (let x = 0; x < 12; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      ctx.fillStyle = colors[ch] || '#FFE4A3';
      ctx.fillRect(startX + x * pxSize, startY + y * pxSize, pxSize, pxSize);
    }
  }

  // Zigzag crack lines & glint pips
  const crack1 = elapsed >= popAt * 0.48;
  const crack2 = elapsed >= popAt * 0.76;
  if (crack1) {
    const pts1 = [[4, 5], [5, 6], [6, 5], [7, 6]];
    ctx.fillStyle = colors['#'];
    for (const [cx, cy] of pts1) {
      ctx.fillRect(startX + cx * pxSize, startY + cy * pxSize, pxSize, pxSize);
    }
    ctx.fillStyle = '#FFFDF9';
    ctx.fillRect(startX + 4 * pxSize, startY + 4 * pxSize, pxSize, pxSize);
  }
  if (crack2) {
    const pts2 = [[7, 6], [8, 5], [6, 7], [5, 8], [3, 6]];
    ctx.fillStyle = colors['#'];
    for (const [cx, cy] of pts2) {
      ctx.fillRect(startX + cx * pxSize, startY + cy * pxSize, pxSize, pxSize);
    }
    ctx.fillStyle = '#FFFDF9';
    ctx.fillRect(startX + 8 * pxSize, startY + 4 * pxSize, pxSize, pxSize);
  }

  ctx.restore();
}

function lerpHex(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
  const g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
  const bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return `rgb(${r},${g},${bl})`;
}

function resolveColor(token, palette, mode, tick = 0) {
  if (!token) return null;

  if (mode === 'lcd') {
    if (token === PX.EYE_DARK || token === PX.MOUTH) return '#071B29';
    if (token === PX.OUTLINE) return '#11587D';
    if (token === PX.SHADOW || token === PX.DNA_PROTEIN_PLATE) return '#187FB5';
    if (token === PX.FACE_LIGHT || token === PX.LIGHT || token === PX.BELLY || token === PX.EYE_WHITE || token === PX.DNA_SUGAR_GLOW) {
      return '#A6EDFF';
    }
    return '#24B0EC';
  }

  if (mode === 'classic_lcd') {
    // Authentic 1997 pocket-gadget LCD: crisp #132617 ink, lighter midtone, brightest shade inside face & belly
    if (token === PX.OUTLINE || token === PX.EYE_DARK || token === PX.MOUTH || token === PX.DNA_PROTEIN || token === PX.DNA_SYNTH) {
      return '#132617';
    }
    if (token === PX.SHADOW || token === PX.DNA_PROTEIN_PLATE) return '#2B4F32';
    if (token === PX.FACE_LIGHT || token === PX.BELLY || token === PX.LIGHT || token === PX.EYE_WHITE || token === PX.DNA_SUGAR_GLOW || token === PX.DNA_FRESH_BLOOM) {
      return '#7EA878';
    }
    if (token === PX.DNA_SYNTH_LED) {
      return Math.floor(tick / 18) % 2 === 0 ? '#132617' : '#7EA878';
    }
    return '#4A7350';
  }

  switch (token) {
    case PX.OUTLINE: return palette.outline;
    case PX.SHADOW: return palette.shadow;
    case PX.MID: return palette.mid;
    case PX.FACE_LIGHT: return palette.mid;
    case PX.LIGHT: return palette.light;
    case PX.BELLY: return palette.belly;
    case PX.ACCENT: return palette.accent;
    case PX.BLUSH: return palette.blush;
    case PX.EYE_DARK: return '#060B0F';
    case PX.EYE_WHITE: return '#FFFFFF';
    case PX.EYE_IRIS: return palette.light;
    case PX.MOUTH: return palette.outline;
    case PX.DNA_SUGAR: return '#F7A61C';
    case PX.DNA_SUGAR_GLOW: return '#FFF3B0';
    case PX.DNA_PROTEIN: return '#E0242A';
    case PX.DNA_PROTEIN_PLATE: return '#9E1D23';
    case PX.DNA_FRESH: return '#2DD4BF';
    case PX.DNA_FRESH_BLOOM: return '#F7A61C';
    case PX.DNA_SYNTH: return '#38BDF8';
    case PX.DNA_SYNTH_CORE: return '#A78BFA';
    case PX.DNA_SYNTH_LED: return Math.floor(tick / 18) % 2 === 0 ? '#38BDF8' : '#0E4D70';
    default: return palette.mid;
  }
}

export function renderPixelSpecimen(ctx, specimen, options = {}) {
  const {
    width = 192,
    height = 192,
    mode = 'color', // 'color' | 'lcd' | 'classic_lcd'
    tick = 0,
    animate = true,
    showGrid = false,
    transparentBg = false,
    mood = 'Content',
    anchorX = undefined,
    anchorY = undefined,
    groundY = undefined,
    pxSizeOverride = undefined,
    hopOffsetPx = 0,
    facingDir = 0,
    motionState = 'idle',
    isSleeping = false,
    actionClip = null, // { kind: 'feed'|'drink'|'play'|'care'|'cryo', progress: 0..1, meta }
    morphEffect = null, // { elapsed, duration, swapAt, dnaColor, isPure, reducedMotion }
    graduationEffect = null, // { elapsed, duration, arrivedAt, phase: 'farewell'|'departure' }
    hatchEffect = null, // { elapsed, duration, popAt, reducedMotion }
    reducedMotion = false,
  } = options;

  const { size, pixels, traits, faceY, shadowY, shadowMinX, shadowMaxX, animType } = specimen;
  const palette = traits.palette;
  const archetype = traits.archetype || 'walker';
  const isMoving = motionState === 'roam' || motionState === 'tap_visit';

  // Mood- & DNA-driven animation cadence & motion
  let frame = 0;
  let hoverY = 0;
  const isSleepy = mood === 'Sleepy' || mood === 'Cryo-Sleep';

  if (animate && !isSleepy) {
    if (mood === 'Happy') {
      frame = Math.floor(tick / 14) % 2;
    } else if (mood === 'Hungry' || mood === 'Bored' || mood === 'Messy' || mood === 'Unwell' || mood === 'Tummy') {
      frame = Math.floor(tick / 38) % 2;
    } else if (animType === 'sugar') {
      frame = Math.floor(tick / 12) % 2;
    } else if (animType === 'protein') {
      frame = Math.floor(tick / 34) % 2;
    } else {
      frame = Math.floor(tick / 22) % 2;
    }
  } else if (isSleepy) {
    hoverY = Math.floor(tick / 52) % 2; // slow breathing sag
  }
  const blink = isSleepy ? true : animate ? tick % 150 > 142 : false;
  const clipHappyEyes =
    (actionClip &&
      ((actionClip.kind === 'feed' && actionClip.progress >= 0.8) ||
        (actionClip.kind === 'drink' && actionClip.progress >= 0.8) ||
        (actionClip.kind === 'play' && actionClip.meta?.subKind !== 'book') ||
        (actionClip.kind === 'care' && actionClip.progress >= 0.72))) ||
    Boolean(morphEffect && morphEffect.elapsed >= (morphEffect.swapAt || 1850)) ||
    Boolean(hatchEffect && hatchEffect.elapsed >= (hatchEffect.popAt || 1150)) ||
    Boolean(graduationEffect);
  const happySmileBlink = clipHappyEyes || (mood === 'Happy' && animate && tick % 120 > 104);

  // Morph glow/pulse & shiver metrics
  let morphGlow = 0;
  let morphShiverX = 0;
  let morphHopY = 0;
  if (hatchEffect) {
    const popAt = hatchEffect.popAt || 1150;
    const after = hatchEffect.elapsed - popAt;
    if (after >= 260) {
      const hopPhase = ((after - 260) % 480) / 480;
      const amp = hatchEffect.reducedMotion ? 1 : 2.6;
      morphHopY = -Math.round(Math.sin(hopPhase * Math.PI) * amp);
    }
  }
  if (morphEffect) {
    const el = morphEffect.elapsed;
    const swapAt = morphEffect.swapAt || 1850;
    const dur = morphEffect.duration || 2850;
    const glowEnd = morphEffect.reducedMotion ? 450 : 1700;
    if (el < glowEnd) {
      const tSec = el / 1000;
      const phase = morphEffect.reducedMotion ? tSec * 1.5 : 2 * tSec + 2.2 * tSec * tSec;
      const pulse = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2);
      const ramp = Math.min(1, el / (swapAt * 0.85));
      morphGlow = Math.min(1, pulse * (0.35 + 0.65 * ramp) + ramp * 0.25);
      if (!morphEffect.reducedMotion && el > 1100) {
        morphShiverX = Math.round(Math.sin(el * 0.08));
      }
    } else if (el >= swapAt) {
      const revT = Math.min(1, (el - swapAt) / Math.max(1, dur - swapAt));
      morphHopY = -Math.round(Math.sin(revT * Math.PI) * 3);
    }
  }

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, width, height);

  if (mode === 'classic_lcd') {
    if (!transparentBg) {
      ctx.fillStyle = '#9BBC88';
      ctx.fillRect(0, 0, width, height);
    }
  } else if (mode === 'lcd') {
    if (!transparentBg) {
      ctx.fillStyle = '#091116';
      ctx.fillRect(0, 0, width, height);
    }
  } else if (!transparentBg) {
    ctx.fillStyle = '#091116';
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = 'rgba(36, 176, 236, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(width * 0.5, height * 0.5, Math.min(width, height) * 0.45, 0, Math.PI * 2);
    ctx.stroke();
  }

  const pxSize = pxSizeOverride || Math.max(1, Math.floor(Math.min(width, height) / size));
  const totalPx = pxSize * size;
  const offX = anchorX !== undefined ? Math.round(anchorX - totalPx * 0.5) : Math.floor((width - totalPx) * 0.5);
  const offY =
    anchorY !== undefined
      ? Math.round(anchorY - shadowY * pxSize - hopOffsetPx)
      : Math.floor((height - totalPx) * 0.5);
  const isLcd = mode === 'lcd' || mode === 'classic_lcd';
  const gap = isLcd ? Math.max(1, Math.floor(pxSize * 0.14)) : 0;

  if (mode === 'classic_lcd') {
    ctx.fillStyle = '#8CA87A';
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        ctx.fillRect(offX + x * pxSize, offY + y * pxSize, pxSize - gap, pxSize - gap);
      }
    }
  }

  // Detached or grounded pixel shadow bar on the grass plane
  if (shadowY >= 0 && shadowY < size) {
    const targetShadowY = groundY !== undefined ? Math.round(groundY) : offY + (animType === 'synth' ? Math.min(size - 1, shadowY + 1) : shadowY) * pxSize;
    const altitude = groundY !== undefined ? Math.max(0, groundY - (anchorY - hopOffsetPx)) : 0;
    const shrinkCols = Math.min(3, Math.floor(altitude / 45));
    const shadowAlpha = Math.max(0.1, 0.28 - altitude * 0.0009);

    ctx.fillStyle =
      mode === 'classic_lcd'
        ? '#638A5E'
        : transparentBg
          ? `rgba(74, 52, 77, ${shadowAlpha.toFixed(2)})`
          : 'rgba(36, 176, 236, 0.22)';

    const sMin = shadowMinX + 1 + shrinkCols;
    const sMax = shadowMaxX - 1 - shrinkCols;
    for (let sx = sMin; sx <= sMax; sx++) {
      ctx.fillRect(offX + sx * pxSize, targetShadowY, pxSize - gap, pxSize - gap);
    }
  }

  // Cozy pastel nap cushion (cloud cushion for sky pets) when Nap / Sleep is active
  if (isSleeping && !isLcd && shadowY >= 0 && shadowY < size) {
    const isSkyPet = archetype === 'flyer' || archetype === 'wisp' || archetype === 'star';
    const cMin = Math.max(1, shadowMinX - 1);
    const cMax = Math.min(size - 2, shadowMaxX + 1);
    const cy = Math.min(size - 1, shadowY);
    for (let cx = cMin; cx <= cMax; cx++) {
      const isEdge = cx === cMin || cx === cMax;
      ctx.fillStyle = isSkyPet
        ? isEdge ? '#CBEBFF' : '#FFFDF9'
        : isEdge ? '#E6D5FF' : '#FFA8C2';
      ctx.fillRect(offX + cx * pxSize, offY + (cy - 1) * pxSize, pxSize, pxSize);
      ctx.fillStyle = isSkyPet ? '#A8DCFA' : '#C996E8';
      ctx.fillRect(offX + cx * pxSize, offY + cy * pxSize, pxSize, pxSize);
    }
  }

  // Soft stepped radial glow behind pet during Morph Phase A
  if (morphEffect && morphGlow > 0.02 && !isLcd) {
    const cx = offX + 16 * pxSize;
    const cy = offY + Math.min(22, faceY + 2) * pxSize;
    const rOuter = (12 + Math.round(morphGlow * 5)) * pxSize;
    const rInner = (8 + Math.round(morphGlow * 3)) * pxSize;
    ctx.save();
    ctx.globalAlpha = 0.28 + morphGlow * 0.32;
    ctx.fillStyle = morphEffect.dnaColor || '#6BE0B5';
    ctx.beginPath();
    ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.35 + morphGlow * 0.45;
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.arc(cx, cy, rInner, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const splitY = Math.floor(size * 0.65);
  const half = size >> 1;

  // True 3-frame flyer wing flap (up -> mid -> down -> mid) + physical torso bob
  let activePixels = pixels;
  let activePose = 'mid';
  let wingBobY = 0;
  if (archetype === 'flyer' && specimen.wingFrames && !isSleepy) {
    const flapDivisor =
      mood === 'Happy' || animType === 'sugar'
        ? 7
        : mood === 'Hungry' || mood === 'Bored'
          ? 12
          : 9;
    const flapCycle = ['up', 'mid', 'down', 'mid'];
    activePose = flapCycle[Math.floor(tick / flapDivisor) % 4];
    activePixels = specimen.wingFrames[activePose] || pixels;
    wingBobY = activePose === 'up' ? 1 : activePose === 'down' ? -1 : 0;
  }

  // Build frame-adjusted face glance & multi-frame body pixels
  const actionChewBob =
    actionClip && (actionClip.kind === 'feed' || actionClip.kind === 'drink') && actionClip.progress < 0.8
      ? Math.floor(actionClip.progress * 10) % 2
      : 0;
  for (let y = 0; y < size; y++) {
    const srcY = animType !== 'synth' && frame === 1 && y > 0 && y <= splitY && archetype !== 'flyer' ? y - 1 : y;
    let baseDrawY = y + hoverY + wingBobY + actionChewBob + morphHopY;
    if (archetype === 'bunny' && isMoving && frame === 1 && y > splitY) {
      baseDrawY -= 1; // tuck feet slightly mid-hop
    } else if (archetype === 'cap' && isMoving && frame === 1 && y < splitY - 2) {
      baseDrawY += 1; // subtle 1-px vertical cap bob/lag
    } else if (archetype === 'blob' && frame === 1 && y >= splitY - 3) {
      baseDrawY += 1; // slow jelly squish
    }
    if (baseDrawY < 0 || baseDrawY >= size) continue;

    for (let x = 0; x < size; x++) {
      let token = activePixels[srcY][x];
      if (!token) continue;

      let drawX = x + morphShiverX;
      let drawY = baseDrawY;

      // Multi-frame archetype locomotion
      if (isMoving && !isSleepy) {
        if ((archetype === 'walker' || archetype === 'crawler' || archetype === 'cap') && y >= splitY) {
          const isLeftFoot = x < half;
          if ((frame === 0 && isLeftFoot) || (frame === 1 && !isLeftFoot)) {
            drawY = Math.max(0, drawY - 1); // alternating waddle/scurry feet
          }
        }
      }
      if (archetype === 'wisp' && !isSleepy && y >= splitY) {
        // Wingless wisp: gently swaying lower pixel tips
        drawX = Math.max(0, Math.min(size - 1, drawX + Math.round(Math.sin(tick * 0.14 + y * 0.8) * 0.8)));
      }

      // Directional glance: shift eyes & mouth 1px in facingDir
      const isFaceFeature =
        token === PX.EYE_DARK || token === PX.EYE_WHITE || token === PX.EYE_IRIS || token === PX.MOUTH;

      if (facingDir !== 0 && isFaceFeature) {
        // Fill vacated spot with FACE_LIGHT, draw shifted feature
        ctx.fillStyle = resolveColor(PX.FACE_LIGHT, palette, mode, tick);
        ctx.fillRect(offX + drawX * pxSize, offY + drawY * pxSize, pxSize - gap, pxSize - gap);
        drawX = Math.max(0, Math.min(size - 1, drawX + facingDir));
      }

      let color;
      if (isSleepy && (token === PX.EYE_WHITE || token === PX.EYE_IRIS || token === PX.EYE_DARK)) {
        if (y === faceY) {
          color = '#4A344D'; // soft 1-px horizontal dash lid (- -)
        } else {
          color = resolveColor(PX.FACE_LIGHT, palette, mode, tick); // clear top/bottom eye rows
        }
      } else {
        if (happySmileBlink && (y === faceY || y === faceY - 1) && (token === PX.EYE_WHITE || token === PX.EYE_IRIS || token === PX.EYE_DARK)) {
          token = y === faceY - 1 ? PX.EYE_DARK : PX.FACE_LIGHT;
        } else if (blink && (y === faceY || y === faceY - 1) && (token === PX.EYE_WHITE || token === PX.EYE_IRIS)) {
          token = y === faceY ? PX.EYE_DARK : PX.FACE_LIGHT;
        } else if ((mood === 'Thirsty' || mood === 'Hungry' || mood === 'Unwell' || mood === 'Tummy') && y === faceY - 1 && (token === PX.EYE_WHITE || token === PX.EYE_DARK)) {
          token = PX.FACE_LIGHT;
        }
        color = resolveColor(token, palette, mode, tick);
      }

      if (!color) continue;
      if (morphGlow > 0.05 && !isLcd) {
        const dnaTarget = morphEffect?.dnaColor || '#6BE0B5';
        const midBlend = lerpHex(color, dnaTarget, Math.min(1, morphGlow * 0.85));
        color = morphGlow > 0.55 ? lerpHex(midBlend, '#FFFDF9', (morphGlow - 0.55) / 0.45 * 0.75) : midBlend;
      }
      ctx.fillStyle = color;
      ctx.fillRect(offX + drawX * pxSize, offY + drawY * pxSize, pxSize - gap, pxSize - gap);
    }
  }

  // Post-Outline FX Layer: Sleepy dash fix + Happy/Content star/wisp sparkles + Active Action Clips + Morph Smoke
  if (!isLcd) {
    const bleed =
      isSleeping || mood === 'Cryo-Sleep'
        ? 14
        : morphEffect || graduationEffect || hatchEffect
          ? 12
          : transparentBg || anchorX !== undefined
            ? 6
            : 0;
    const pPlot = (gx, gy, col) => {
      if (gx >= -bleed && gx < size + bleed && gy >= -bleed && gy < size + bleed) {
        ctx.fillStyle = col;
        ctx.fillRect(offX + gx * pxSize, offY + gy * pxSize, pxSize, pxSize);
      }
    };

    // Ensure happy (^ ^) eyes also close into a continuous peaceful 1-px dash when Sleepy
    if (isSleepy && traits.eyeStyle === 'happy') {
      const innerGap = 2;
      const lx = half - 1 - innerGap;
      const rx = half + innerGap;
      pPlot(lx, faceY + hoverY, '#4A344D');
      pPlot(rx, faceY + hoverY, '#4A344D');
    }

    const bbox =
      (archetype === 'flyer' && specimen.wingBboxes?.[activePose]) ||
      specimen.outerBbox || {
        minX: shadowMinX,
        maxX: shadowMaxX,
        minY: Math.max(2, faceY - 6),
        maxY: shadowY - 2,
      };

    const floatStep = Math.floor(tick / 18) % 3;
    const isPositiveMood = mood === 'Happy' || mood === 'Content';

    if ((archetype === 'wisp' || archetype === 'star') && !isSleepy && isPositiveMood) {
      // Ambient trailing 2-px sparkle (active ONLY on Happy / Content)
      const mx = facingDir < 0 ? bbox.maxX + 2 : bbox.minX - 2;
      const my = faceY + 3 + (floatStep % 2);
      pPlot(mx, my, '#FFF6C2');
      pPlot(mx, my + 1, archetype === 'star' ? '#FFD166' : '#6ECBF5');
    }

    // Rising integer-snapped pixel Z z Z during active Sleep / Cryo-Sleep (keyed off tick directly)
    if (
      (isSleeping || mood === 'Cryo-Sleep') &&
      transparentBg &&
      !actionClip &&
      !morphEffect &&
      !graduationEffect &&
      !hatchEffect
    ) {
      const isCryo = mood === 'Cryo-Sleep';
      const fillCol = isCryo ? '#CBEBFF' : '#FFFDF9';
      const shadowCol = '#4A344D';
      const smallZ = [[0,0],[1,0],[2,0],[3,0],[2,1],[1,2],[0,3],[1,3],[2,3],[3,3]];
      const bigZ = [[0,0],[1,0],[2,0],[3,0],[4,0],[3,1],[2,2],[1,3],[0,4],[1,4],[2,4],[3,4],[4,4]];

      const drawZ = (zx, zy, isBig) => {
        const pts = isBig ? bigZ : smallZ;
        for (const [dx, dy] of pts) pPlot(zx + dx + 1, zy + dy + 1, shadowCol);
        for (const [dx, dy] of pts) pPlot(zx + dx, zy + dy, fillCol);
      };

      const baseZ = Math.max(0, faceY - 6);
      if (reducedMotion) {
        const blinkPhase = Math.floor(tick / 45) % 2;
        if (blinkPhase === 0) drawZ(half + 4, baseZ - 2, false);
        else drawZ(half + 7, baseZ - 7, true);
      } else {
        const cycle = 165;
        for (let i = 0; i < 3; i++) {
          const prog = ((tick + i * 55) % cycle) / cycle;
          const riseY = Math.round(prog * 17);
          const driftX = Math.round(prog * 5 + Math.sin(prog * Math.PI * 2) * 1.2);
          const isBig = prog >= 0.3 && prog < 0.78;
          drawZ(half + 3 + driftX, baseZ - riseY, isBig);
        }
      }
    }

    // In-World Pixel Action Animations (strictly integer-snapped via pPlot)
    if (actionClip && actionClip.kind) {
      const { kind, progress = 0, meta = {} } = actionClip;
      const pInt = Math.floor(progress * 12);

      if (kind === 'feed') {
        const dnaCol =
          meta.dna === 'sugar'
            ? '#FFC04D'
            : meta.dna === 'protein'
              ? '#FF7A85'
              : meta.dna === 'synth'
                ? '#6ECBF5'
                : '#6BE0B5';
        const px0 = 21;
        const py0 = faceY + 2;
        if (progress < 0.34) {
          // Full 3x3 pixel food prop
          pPlot(px0, py0 - 1, '#4A344D');
          pPlot(px0 + 1, py0 - 1, '#4A344D');
          pPlot(px0, py0, dnaCol);
          pPlot(px0 + 1, py0, dnaCol);
          pPlot(px0 + 2, py0, '#FFFDF9');
          pPlot(px0, py0 + 1, dnaCol);
          pPlot(px0 + 1, py0 + 1, '#E07A5F');
        } else if (progress < 0.68) {
          // Half-eaten bite
          pPlot(px0, py0, dnaCol);
          pPlot(px0 + 1, py0 + 1, '#E07A5F');
        } else if (progress < 0.85) {
          // Crumbs falling
          pPlot(px0 - 1, py0 + 2 + (pInt % 2), dnaCol);
          pPlot(px0 + 1, py0 + 3, '#FFC04D');
        } else {
          // Happy finish sparkles
          pPlot(8, faceY - 5, '#FFD166');
          pPlot(23, faceY - 4, '#FFA8C2');
          pPlot(16, faceY - 6, '#FFFDF9');
        }
      } else if (kind === 'drink') {
        const gx0 = 21;
        const gy0 = faceY + 1;
        if (progress < 0.78) {
          // Tilted glass / carton
          pPlot(gx0, gy0 - 1, '#FFFDF9');
          pPlot(gx0 + 1, gy0 - 1, '#FFFDF9');
          pPlot(gx0, gy0, '#6ECBF5');
          pPlot(gx0 + 1, gy0, '#CBEBFF');
          pPlot(gx0, gy0 + 1, '#4DA6E0');
          pPlot(gx0 + 1, gy0 + 1, '#4DA6E0');
          // Droplet pips
          pPlot(gx0 - 1, gy0 + (pInt % 3), '#6ECBF5');
        } else {
          pPlot(8, faceY - 4, '#6ECBF5');
          pPlot(23, faceY - 5, '#FFFDF9');
        }
      } else if (kind === 'play') {
        if (meta.subKind === 'book') {
          const bx0 = 20;
          const by0 = faceY + 3;
          pPlot(bx0, by0, '#FFFDF9');
          pPlot(bx0 + 1, by0, '#4A344D');
          pPlot(bx0 + 2, by0, '#FFFDF9');
          pPlot(bx0, by0 + 1, '#E6D5FF');
          pPlot(bx0 + 1, by0 + 1, '#8E63C9');
          pPlot(bx0 + 2, by0 + 1, '#E6D5FF');
          if (pInt % 2 === 0) pPlot(bx0 + 2, by0 - 1, '#FFFDF9');
          pPlot(16, faceY - 6 - (pInt % 2), '#FFD166');
        } else if (meta.subKind === 'artifact') {
          const arcY = Math.round(Math.abs(Math.sin(progress * Math.PI * 3)) * 5);
          const bx = Math.round(21 + Math.sin(progress * Math.PI * 2) * 2);
          const by = Math.max(4, shadowY - 2 - arcY);
          pPlot(bx, by, '#FFA8C2');
          pPlot(bx + 1, by, '#FFD166');
          pPlot(bx, by + 1, '#E07A5F');
          pPlot(bx + 1, by + 1, '#E07A5F');
          pPlot(9, faceY - 5 - (pInt % 2), '#8E63C9');
        } else {
          // Pet / Toss: floating pixel hearts
          const hy = Math.max(2, faceY - 4 - Math.floor(progress * 5));
          pPlot(10, hy, '#FFA8C2');
          pPlot(12, hy, '#FFA8C2');
          pPlot(10, hy + 1, '#FFA8C2');
          pPlot(11, hy + 1, '#FFA8C2');
          pPlot(12, hy + 1, '#FFA8C2');
          pPlot(11, hy + 2, '#FFA8C2');
          pPlot(22, Math.max(3, hy + 2), '#FFD166');
        }
      } else if (kind === 'care') {
        const sweepX = 14 + Math.round(Math.sin(progress * Math.PI * 4) * 3);
        const sweepY = faceY + 3;
        if (progress < 0.72) {
          // Sweeping sponge / brush
          pPlot(sweepX, sweepY, '#FFD166');
          pPlot(sweepX + 1, sweepY, '#FFF6C2');
          pPlot(sweepX, sweepY + 1, '#E07A5F');
          // Soap bubbles
          pPlot(9, faceY - 2 - (pInt % 4), '#CBEBFF');
          pPlot(23, faceY - 1 - ((pInt + 2) % 4), '#FFFDF9');
          pPlot(21, faceY - 4 - (pInt % 3), '#6ECBF5');
        } else if (meta.cured) {
          // Recovery halo
          pPlot(13, Math.max(2, faceY - 6), '#6BE0B5');
          pPlot(15, Math.max(1, faceY - 7), '#FFD166');
          pPlot(16, Math.max(1, faceY - 7), '#FFD166');
          pPlot(18, Math.max(2, faceY - 6), '#6BE0B5');
        } else {
          pPlot(9, faceY - 5, '#6BE0B5');
          pPlot(22, faceY - 4, '#CBEBFF');
        }
      } else if (kind === 'cryo') {
        pPlot(9, faceY - 4 - (pInt % 3), '#6ECBF5');
        pPlot(22, faceY - 3 - ((pInt + 1) % 3), '#FFD166');
        pPlot(16, faceY - 6, '#FFFDF9');
      }
    }

    // Morph Phase B (Fluffy Outlined Pixel Smoke Burst) & Phase C (Fade & Reveal)
    if (morphEffect) {
      const el = morphEffect.elapsed;
      const dur = morphEffect.duration || 2850;
      const swapAt = morphEffect.swapAt || 1850;
      const smokeStart = morphEffect.reducedMotion ? 420 : 1580;
      const fadeStart = morphEffect.reducedMotion ? 640 : 2180;
      const dnaCol = morphEffect.dnaColor || '#6BE0B5';
      const cx = 16;
      const cy = Math.min(22, faceY + 2);

      if (el >= smokeStart) {
        const puffs = [
          [0, 0, 1.0], [-5, -3, 0.9], [5, -3, 0.9], [-6, 3, 0.9], [6, 3, 0.9],
          [0, -6, 0.85], [0, 5, 0.85], [-10, 0, 0.8], [10, 0, 0.8], [-8, -6, 0.75],
          [8, -6, 0.75], [-8, 6, 0.75], [8, 6, 0.75], [0, -10, 0.7],
        ];
        let spread = 1;
        let radiusScale = 1;
        if (el < fadeStart) {
          const bt = Math.min(1, (el - smokeStart) / Math.max(1, fadeStart - smokeStart));
          spread = 0.3 + 0.7 * Math.min(1, bt * 1.8);
          radiusScale = 0.5 + 0.6 * Math.sin(Math.min(1, bt * 1.75) * Math.PI * 0.5);
        } else {
          const ft = Math.min(1, (el - fadeStart) / Math.max(1, dur - fadeStart));
          spread = 1 + ft * 0.75;
          radiusScale = Math.max(0, 1.05 * (1 - ft));
        }

        if (radiusScale > 0.12) {
          // Draw 1-px #4A344D outline around all active puffs, then #EDE0F2 base & #FFFDF9 crown
          const puffCells = [];
          puffs.forEach(([ox, oy, w], idx) => {
            const px0 = Math.round(cx + ox * spread);
            const py0 = Math.round(cy + oy * spread - (el >= fadeStart ? ((el - fadeStart) / 200) : 0));
            const r = Math.max(1, Math.round(4.4 * w * radiusScale));
            for (let dy = -r; dy <= r; dy++) {
              for (let dx = -r; dx <= r; dx++) {
                if (dx * dx + dy * dy <= r * r + 1) {
                  puffCells.push({ x: px0 + dx, y: py0 + dy, crown: dy <= -Math.floor(r * 0.25), idx });
                }
              }
            }
          });
          // Outline pass
          for (const c of puffCells) {
            for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              pPlot(c.x + ox, c.y + oy, '#4A344D');
            }
          }
          // Fill pass
          for (const c of puffCells) {
            pPlot(c.x, c.y, c.crown ? '#FFFDF9' : '#EDE0F2');
          }
        }

        // DNA '+' sparkles during burst & reveal
        const sparkPts = [
          [-11, -8], [11, -8], [-12, 4], [12, 4], [0, -13], [-7, 9], [7, 9],
        ];
        sparkPts.forEach(([sx, sy], i) => {
          const sp = el < fadeStart ? 1 : 1 + ((el - fadeStart) / 500) * 0.4;
          const gx = Math.round(cx + sx * sp);
          const gy = Math.round(cy + sy * sp - (el >= swapAt ? 2 : 0));
          const col = morphEffect.isPure && i % 2 === 0 ? '#FFD166' : dnaCol;
          pPlot(gx, gy, '#FFFDF9');
          pPlot(gx - 1, gy, col);
          pPlot(gx + 1, gy, col);
          pPlot(gx, gy - 1, col);
          pPlot(gx, gy + 1, col);
        });
      }
    }

    // Hatch Beat B (Shell Shards) & Beat C (Rising Pastel Sparkles)
    if (hatchEffect && hatchEffect.elapsed >= (hatchEffect.popAt || 1150)) {
      const after = hatchEffect.elapsed - (hatchEffect.popAt || 1150);
      const shardDur = hatchEffect.reducedMotion ? 450 : 750;
      const cx = 16;
      const cy = Math.min(22, faceY + 2);
      if (after < shardDur) {
        const t = after / shardDur;
        const shards = [
          [-10, -8, '#FFFDF9'],
          [10, -8, '#FFE4A3'],
          [-12, -3, '#FFE4A3'],
          [12, -3, '#FFFDF9'],
          [-7, -11, '#F2B86B'],
          [7, -11, '#FF85A8'],
          [-14, 1, '#FFFDF9'],
          [14, 1, '#6ECBF5'],
        ];
        shards.forEach(([vx, vy, col], idx) => {
          const sx = Math.round(cx + vx * t * 1.15);
          // Gravity arc + single bounce
          const rawY = cy + vy * t + 18 * t * t;
          const floorY = shadowY - 1;
          const sy = Math.round(rawY > floorY ? floorY - Math.abs(rawY - floorY) * 0.45 : rawY);
          if (t < 0.85 || idx % 2 === 0) {
            pPlot(sx - 1, sy, '#4A344D');
            pPlot(sx + 1, sy, '#4A344D');
            pPlot(sx, sy - 1, '#4A344D');
            pPlot(sx, sy + 1, '#4A344D');
            pPlot(sx, sy, col);
          }
        });
      }
      // Pastel '+' sparkles rising around newly hatched baby
      const sparkStep = Math.floor(after / 140) % 4;
      const sparks = [
        [-10, -7, '#FFD166'],
        [10, -8, '#FFA8C2'],
        [0, -12, '#6ECBF5'],
        [-12, 2, '#6BE0B5'],
        [12, 1, '#FFD166'],
      ];
      sparks.forEach(([ox, oy, col], i) => {
        const gx = cx + ox;
        const gy = cy + oy - ((sparkStep + i) % 3);
        pPlot(gx, gy, '#FFFDF9');
        pPlot(gx - 1, gy, col);
        pPlot(gx + 1, gy, col);
        pPlot(gx, gy - 1, col);
        pPlot(gx, gy + 1, col);
      });
    }

    // Graduation Farewell & Departure Pixel FX
    if (graduationEffect) {
      const ge = graduationEffect.elapsed || 0;
      const step = Math.floor(ge / 180) % 4;
      if (graduationEffect.phase === 'farewell') {
        // Outlined rising pastel-pink hearts & warm gold '+' sparkles above both shoulders
        const drawHeart = (hx, hy) => {
          const pts = [[0,0],[2,0],[0,1],[1,1],[2,1],[1,2]];
          for (const [dx, dy] of pts) {
            for (const [ox, oy] of [[1,0],[-1,0],[0,1],[0,-1]]) pPlot(hx + dx + ox, hy + dy + oy, '#4A344D');
          }
          for (const [dx, dy] of pts) pPlot(hx + dx, hy + dy, '#FFA8C2');
        };
        drawHeart(4, Math.max(-4, faceY - 7 - step));
        drawHeart(25, Math.max(-4, faceY - 6 - ((step + 2) % 4)));
        const sx = 16;
        const sy = Math.max(-5, faceY - 10 - (step % 2));
        pPlot(sx, sy, '#FFFDF9');
        pPlot(sx - 1, sy, '#FFD166');
        pPlot(sx + 1, sy, '#FFD166');
        pPlot(sx, sy - 1, '#FFD166');
        pPlot(sx, sy + 1, '#FFD166');
      } else {
        // Integer-snapped trail of pastel petals & gold pips behind departing pet
        const trail = [
          [-7, 2, '#FFD166'],
          [-10, 4, '#FFA8C2'],
          [-6, 6, '#6BE0B5'],
          [-12, 1, '#FFFDF9'],
          [-9, -2, '#FFD166'],
        ];
        trail.forEach(([tx, ty, col], idx) => {
          const drift = Math.floor((ge + idx * 90) / 140) % 3;
          pPlot(8 + tx - drift, faceY + ty + (idx % 2), '#4A344D');
          pPlot(7 + tx - drift, faceY + ty + (idx % 2), col);
        });
      }
    }
  }

  if (showGrid) {
    ctx.strokeStyle = mode === 'classic_lcd' ? 'rgba(19, 38, 23, 0.16)' : 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= size; i++) {
      ctx.beginPath();
      ctx.moveTo(offX + i * pxSize + 0.5, offY);
      ctx.lineTo(offX + i * pxSize + 0.5, offY + totalPx);
      ctx.moveTo(offX, offY + i * pxSize + 0.5);
      ctx.lineTo(offX + totalPx, offY + i * pxSize + 0.5);
      ctx.stroke();
    }
  }

  ctx.restore();

  return {
    headLeft: offX + 8 * pxSize,
    headTop: offY + Math.max(2, faceY - 7) * pxSize,
    headRight: offX + 24 * pxSize,
    headBottom: offY + faceY * pxSize,
  };
}
