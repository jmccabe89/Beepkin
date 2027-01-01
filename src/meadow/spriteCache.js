// Offscreen Sprite Frame Cache for Smooth Multi-Pet Meadow Animation

import { generatePixelSpecimen } from '../pixelPet/generator.js';
import { renderPixelSpecimen } from '../pixelPet/renderer.js';

const cache = new Map();

function bakeFrame(specimen, options) {
  const px = options.pxSize || 4;
  const size = specimen.size * px;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  renderPixelSpecimen(ctx, specimen, {
    width: size,
    height: size,
    mode: 'color',
    transparentBg: true,
    pxSizeOverride: px,
    anchorX: size * 0.5,
    anchorY: specimen.shadowY * px,
    groundY: undefined,
    ...options,
  });

  // Note: clear ground shadow inside baked sprite so Meadow draws dynamic ground shadow separately
  return canvas;
}

export function getGradSpriteEntry(grad, pxSize = 4) {
  const key = `${grad.id}-${grad.archetypeOverride || 'auto'}-${pxSize}`;
  if (cache.has(key)) return cache.get(key);

  const specimen = generatePixelSpecimen(grad.seed, {
    size: 32,
    tier: 3,
    evoHistory: grad.evoHistory || { t2: 'fresh', t3: 'fresh' },
    archetypeOverride: grad.archetypeOverride || null,
  });

  // Bake frames without attached ground shadow (we draw detached shadow in Meadow)
  const specNoShadow = { ...specimen, shadowY: -1 };
  const bake = (opts) => {
    const dim = 32 * pxSize;
    const c = document.createElement('canvas');
    c.width = dim;
    c.height = dim;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    renderPixelSpecimen(ctx, specNoShadow, {
      width: dim,
      height: dim,
      mode: 'color',
      transparentBg: true,
      pxSizeOverride: pxSize,
      ...opts,
    });
    return c;
  };

  const frames = {
    idle: bake({ tick: 0, animate: false, mood: 'Content' }),
    stepA: bake({ tick: 0, animate: true, motionState: 'roam', facingDir: 1, mood: 'Happy' }),
    stepB: bake({ tick: 14, animate: true, motionState: 'roam', facingDir: 1, mood: 'Happy' }),
    stepALeft: bake({ tick: 0, animate: true, motionState: 'roam', facingDir: -1, mood: 'Happy' }),
    stepBLeft: bake({ tick: 14, animate: true, motionState: 'roam', facingDir: -1, mood: 'Happy' }),
    blink: bake({ tick: 145, animate: true, mood: 'Content' }),
    sleep: bake({ tick: 0, animate: false, mood: 'Sleepy' }),
  };

  if (specimen.traits.archetype === 'flyer') {
    frames.flapUp = bake({ tick: 0, animate: true, mood: 'Happy' });
    frames.flapMid = bake({ tick: 7, animate: true, mood: 'Happy' });
    frames.flapDown = bake({ tick: 14, animate: true, mood: 'Happy' });
  }

  const entry = {
    specimen,
    frames,
    pxSize,
    dim: 32 * pxSize,
    shadowMinX: specimen.shadowMinX,
    shadowMaxX: specimen.shadowMaxX,
  };
  cache.set(key, entry);
  return entry;
}

export function clearSpriteCache() {
  cache.clear();
}
