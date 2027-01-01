// Swappable coarse-pixel habitat background renderer (strict 1:1 square pixels)
// Features 4x4 Bayer ordered-dithered elevation sky, solar arc, dynamic moon phases, and weather-reactive ground

import { computeSkyAstro } from './skyAstro.js';

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r, g, b) {
  const toHex = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function lerpHex(hexA, hexB, t) {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

function buildSteppedSkyPalette(stops, steps = 12) {
  const out = [];
  const segs = stops.length - 1;
  for (let i = 0; i <= steps; i++) {
    const u = (i / steps) * segs;
    const idx = Math.min(segs - 1, Math.floor(u));
    const localT = u - idx;
    out.push(lerpHex(stops[idx], stops[idx + 1], localT));
  }
  return out;
}

const SKY_STOPS = {
  morning: ['#CBE4FA', '#FFE0E6', '#FFF0D4'],
  day: ['#BFE8FF', '#DDF4FF', '#EEF9FF'],
  sunset: ['#CBBCEB', '#F8BBD0', '#FFD1A9', '#FFEBC2'],
  night: ['#9D92CC', '#C3B7E8', '#DDD4F4'],
};

const SKY_PALETTES = {
  morning: buildSteppedSkyPalette(SKY_STOPS.morning, 12),
  day: buildSteppedSkyPalette(SKY_STOPS.day, 12),
  sunset: buildSteppedSkyPalette(SKY_STOPS.sunset, 12),
  night: buildSteppedSkyPalette(SKY_STOPS.night, 12),
};

function getElevationSkyPalette(elevationDeg, dayProgress, isNightOverride) {
  if (isNightOverride || elevationDeg <= -8) {
    return { palette: SKY_PALETTES.night, modeName: 'night' };
  }
  const twilightPal = dayProgress >= 0.5 ? SKY_PALETTES.sunset : SKY_PALETTES.morning;

  if (elevationDeg <= 4) {
    const t = Math.max(0, Math.min(1, (elevationDeg + 8) / 12));
    return {
      palette: SKY_PALETTES.night.map((c, i) => lerpHex(c, twilightPal[i], t)),
      modeName: elevationDeg < 0 ? 'night' : dayProgress >= 0.5 ? 'sunset' : 'morning',
    };
  }
  if (elevationDeg < 18) {
    const t = Math.max(0, Math.min(1, (elevationDeg - 4) / 14));
    return {
      palette: twilightPal.map((c, i) => lerpHex(c, SKY_PALETTES.day[i], t)),
      modeName: t < 0.5 ? (dayProgress >= 0.5 ? 'sunset' : 'morning') : 'day',
    };
  }
  return { palette: SKY_PALETTES.day, modeName: 'day' };
}

export function getSimulatedWeather(date = new Date()) {
  const slot = Math.floor(date.getHours() / 4);
  const seedStr = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}-${slot}`;
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const roll = (h >>> 0) % 100;
  const isWinter = [10, 11, 0, 1].includes(date.getMonth());

  if (isWinter) {
    if (roll < 15) return 'snow';
    if (roll < 35) return 'rain';
    if (roll < 55) return 'cloudy';
    return 'clear';
  }
  if (roll < 5) return 'snow';
  if (roll < 25) return 'rain';
  if (roll < 50) return 'cloudy';
  return 'clear';
}

export function renderHabitat(ctx, options = {}) {
  const {
    habitatId = 'meadow',
    mode = 'color', // 'color' | 'classic_lcd'
    astro = null,
    weather = 'clear', // 'clear' | 'cloudy' | 'rain' | 'snow'
    isNight = false, // Sleepy / Cryo-Sleep override
    isNapShade = false,
    isOvercast = false,
    tick = 0,
    width = 90,
    height = 100,
    pixelSize = 1,
    scrollX = 0,
    worldCols = 0,
    showLandmarks = false,
  } = options;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  if (mode === 'classic_lcd') {
    ctx.fillStyle = '#9BBC88';
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
    return;
  }

  const skyAstro = astro || computeSkyAstro();
  const px = Math.max(1, Math.floor(pixelSize));
  const cols = Math.ceil(width / px);
  const rows = Math.ceil(height / px);
  const p = (gx, gy, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(gx * px, gy * px, w * px, h * px);
  };

  const grassRows = Math.max(12, Math.round(rows * 0.25));
  const grassTop = rows - grassRows;
  const hillBase = grassTop - Math.max(4, Math.round(rows * 0.08));
  const midRidgeBase = grassTop - Math.max(2, Math.round(rows * 0.04));

  if (habitatId === 'meadow' || habitatId === 'cove' || habitatId === 'camp' || habitatId === 'balcony') {
    // 1. Elevation-driven 4x4 Bayer ordered-dithered Sky Gradient
    const { palette: skyPal, modeName: effectiveTime } = getElevationSkyPalette(
      skyAstro.elevationDeg,
      skyAstro.dayProgress,
      isNight
    );
    const horizonHex = skyPal[skyPal.length - 1];
    const skyMaxRow = Math.min(rows, grassTop + 2);
    const maxStep = skyPal.length - 1;
    const mutedMix = isOvercast || weather === 'rain' ? 0.22 : 0;

    for (let y = 0; y < skyMaxRow; y++) {
      const t = (y / Math.max(1, hillBase)) * maxStep;
      const baseIdx = Math.min(maxStep, Math.floor(t));
      const frac = t - baseIdx;

      for (let x = 0; x < cols; x++) {
        const threshold = BAYER_4X4[y & 3][x & 3] / 16;
        const idx = frac > threshold ? Math.min(maxStep, baseIdx + 1) : baseIdx;
        let col = skyPal[idx];
        if (mutedMix > 0) {
          col = lerpHex(col, '#C6D4DE', mutedMix);
        }
        p(x, y, 1, 1, col);
      }
    }

    // 2. Stars (fade in at night / deep twilight)
    if (effectiveTime === 'night' || skyAstro.elevationDeg < 0) {
      const stars = [
        [0.18, 0.14], [0.34, 0.22], [0.52, 0.14], [0.74, 0.11],
        [0.86, 0.24], [0.22, 0.36], [0.64, 0.31], [0.42, 0.27], [0.79, 0.39],
      ];
      stars.forEach(([fx, fy], idx) => {
        const sx = Math.round(cols * fx);
        const sy = Math.round(rows * fy);
        if (sy >= hillBase - 4) return;
        const twinkle = Math.floor((tick + idx * 17) / 28) % 3 === 0;
        p(sx, sy, 1, 1, twinkle ? '#F2E5B8' : '#E3DBF5');
        if (twinkle && idx % 2 === 0 && fy <= 0.22) {
          p(sx - 1, sy, 1, 1, '#E3DBF5');
          p(sx + 1, sy, 1, 1, '#E3DBF5');
          p(sx, sy - 1, 1, 1, '#E3DBF5');
          p(sx, sy + 1, 1, 1, '#E3DBF5');
        }
      });
    }

    // 3. Astronomical Sun Arc (drawn behind clouds & hills)
    if (!isNight && skyAstro.elevationDeg > -4) {
      const sunX = Math.round(cols * (0.12 + skyAstro.dayProgress * 0.76));
      const altNorm = Math.max(0, Math.min(1, skyAstro.elevationDeg / 70));
      const peakMinY = Math.round(rows * 0.17);
      const horizonY = hillBase + 2;
      const sunY = Math.round(horizonY - altNorm * (horizonY - peakMinY));

      if (weather === 'rain' || isOvercast) {
        // Subtle glow spot behind clouds
        for (let dy = -3; dy <= 3; dy++) {
          for (let dx = -3; dx <= 3; dx++) {
            if (Math.hypot(dx, dy) <= 3.1) {
              p(sunX + dx, sunY + dy, 1, 1, '#EDF5FA');
            }
          }
        }
      } else {
        const isWarmLow = skyAstro.elevationDeg < 14;
        const haloCol = isWarmLow ? '#FFD6A5' : '#FFF8D6';
        const midCol = isWarmLow ? '#FFAB91' : '#FFE885';
        const coreCol = isWarmLow ? '#FFE0A3' : '#FFF2A6';

        for (let dy = -4; dy <= 4; dy++) {
          for (let dx = -4; dx <= 4; dx++) {
            const dist = Math.hypot(dx, dy);
            if (dist <= 2.3) p(sunX + dx, sunY + dy, 1, 1, coreCol);
            else if (dist <= 3.3) p(sunX + dx, sunY + dy, 1, 1, midCol);
            else if (dist <= 4.2) p(sunX + dx, sunY + dy, 1, 1, haloCol);
          }
        }
      }
    }

    // 4. Dynamic Pixel Moon Phases (night / Sleepy arc, behind clouds & hills)
    if (isNight || skyAstro.elevationDeg <= 0) {
      const nightProg = isNight && skyAstro.elevationDeg > 0 ? 0.25 : skyAstro.nightProgress;
      const moonX = Math.round(cols * (0.14 + nightProg * 0.72));
      // Inverse seasonal arc: higher in winter nights (seasonalPeakFactor=0), lower in summer nights
      const maxMoonAlt = Math.round(rows * (0.2 + skyAstro.seasonalPeakFactor * 0.14));
      const moonArc = Math.sin(nightProg * Math.PI);
      const moonY = Math.round(hillBase - moonArc * (hillBase - maxMoonAlt));

      const phase = skyAstro.moonPhase;
      const isNew = phase < 0.05 || phase > 0.95;
      const isFull = phase >= 0.45 && phase <= 0.55;
      const cosTerm = Math.cos(phase * Math.PI * 2);
      const waxing = phase < 0.5;
      const flipHemi = skyAstro.hemi === 'S';
      const r = 5;

      for (let dy = -r; dy <= r; dy++) {
        const xMax = Math.sqrt(r * r - dy * dy);
        for (let dx = -r; dx <= r; dx++) {
          const dist = Math.hypot(dx, dy);
          if (isFull && dist > r && dist <= r + 1.1) {
            p(moonX + dx, moonY + dy, 1, 1, '#E8E0F7');
            continue;
          }
          if (dist > r + 0.2) continue;

          if (isNew) {
            if (dist >= r - 0.9) {
              p(moonX + dx, moonY + dy, 1, 1, '#8A7EC0');
            }
            continue;
          }

          const effDx = flipHemi ? -dx : dx;
          const xTerm = cosTerm * xMax;
          const lit = waxing ? effDx >= xTerm : effDx <= -xTerm;
          p(moonX + dx, moonY + dy, 1, 1, lit ? '#FFF6C2' : '#A498D4');
        }
      }
    }

    // 5. Softly Tinted Clouds (drawn in front of sun/moon)
    const cloudColor =
      effectiveTime === 'night'
        ? '#E8E0F7'
        : effectiveTime === 'sunset'
          ? '#FFE8EB'
          : effectiveTime === 'morning'
            ? '#FFF5F0'
            : isOvercast || weather === 'rain'
              ? '#EEF5F8'
              : '#FFFFFF';

    const drawCloud = (cx, cy, wScale = 1) => {
      const x = cx - 10;
      const w = Math.round(10 * wScale);
      p(x + 2, cy, Math.max(4, w - 4), 1, cloudColor);
      p(x + 1, cy + 1, Math.max(6, w - 2), 2, cloudColor);
      p(x, cy + 2, w, 2, cloudColor);
    };

    const drift1 = Math.floor(tick / 40) % (cols + 18);
    const drift2 = (Math.floor(tick / 58) + Math.round(cols * 0.5)) % (cols + 18);
    drawCloud(drift1, Math.round(rows * 0.14), 1.1);
    drawCloud(drift2, Math.round(rows * 0.28), 0.9);

    if (weather === 'cloudy' || weather === 'rain') {
      const drift3 = (Math.floor(tick / 34) + Math.round(cols * 0.25)) % (cols + 18);
      drawCloud(drift3, Math.round(rows * 0.2), 1.3);
    }

    // 6. Habitat-Specific Terrain & Foreground (identical grassTop/groundY baseline)
    if (habitatId === 'cove') {
      const isRain = weather === 'rain';
      const isSnow = weather === 'snow';
      const headlandCol =
        effectiveTime === 'night' ? '#7D7B9E' : effectiveTime === 'sunset' ? '#C7A9A8' : '#C8D6B9';
      const seaTopCol =
        isSnow ? '#9CCCE6' : effectiveTime === 'night' ? '#587CA8' : isRain ? '#6CB3D4' : '#8BD6EB';
      const seaBotCol =
        isSnow ? '#B4DCF0' : effectiveTime === 'night' ? '#496A94' : isRain ? '#5CA3C6' : '#6ECBF5';
      const sandRim = isSnow ? '#FFFFFF' : effectiveTime === 'night' ? '#D6C4B0' : '#FFF4DC';
      const sandBase = isSnow
        ? '#EEF5FC'
        : effectiveTime === 'night'
          ? '#C8B49E'
          : isRain
            ? '#D6BFA0'
            : '#F3E2C4';
      const sandDark = isSnow ? '#DDE9F6' : effectiveTime === 'night' ? '#B5A18C' : '#E5CAA0';

      // Distant headland & tiny lighthouse on right
      const headStart = Math.round(cols * 0.62) - (Math.round(scrollX * 0.4) % cols);
      for (let x = 0; x < cols; x++) {
        if (x >= headStart) {
          const h = Math.max(2, Math.round(Math.sin(((x - headStart) / Math.max(1, cols - headStart)) * Math.PI) * 5));
          p(x, hillBase - h, 1, h + 4, headlandCol);
        }
      }
      const lhX = Math.round(cols * 0.82) - Math.round(scrollX * 0.4);
      if (lhX > 2 && lhX < cols - 4) {
        p(lhX, hillBase - 10, 3, 7, '#FFFDF9');
        p(lhX, hillBase - 8, 3, 1, '#E07A5F');
        p(lhX, hillBase - 12, 3, 2, '#FFD166');
      }

      // Stepped pastel-aqua sea band + animated foam glints
      const seaTop = hillBase + 1;
      const seaH = Math.max(4, grassTop - seaTop + 2);
      p(0, seaTop, cols, Math.ceil(seaH * 0.5), seaTopCol);
      p(0, seaTop + Math.ceil(seaH * 0.5), cols, seaH - Math.ceil(seaH * 0.5), seaBotCol);

      const waveShift = Math.floor(tick / 16) % 8;
      for (let wx = waveShift; wx < cols; wx += 9) {
        p(wx, seaTop + 2, 2, 1, effectiveTime === 'night' ? '#C3DDF7' : '#EFF9FF');
        if (wx + 4 < cols) p(wx + 4, grassTop - 1, 3, 1, '#FFFDF9');
      }

      // Sandy foreground (curved rim matching meadow grassTop)
      for (let x = 0; x < cols; x++) {
        const wx = x + scrollX * 1.5;
        const fgCurve = Math.round(Math.sin((wx / cols) * Math.PI * 1.5 + 0.8) * 1.2);
        const fgY = grassTop + fgCurve;
        p(x, fgY, 1, 1, sandRim);
        p(x, fgY + 1, 1, rows - fgY - 1, sandBase);
      }

      // Tiny shells & pebbles
      const shells = [
        [Math.round(cols * 0.16), grassTop + Math.round(grassRows * 0.38), '#FFA8C2'],
        [Math.round(cols * 0.78), grassTop + Math.round(grassRows * 0.32), '#FFE4A3'],
        [Math.round(cols * 0.66), grassTop + Math.round(grassRows * 0.68), sandDark],
        [Math.round(cols * 0.3), grassTop + Math.round(grassRows * 0.58), '#FFFDF9'],
      ];
      shells.forEach(([sx, sy, col]) => {
        if (sy < rows - 2) {
          p(sx, sy, 2, 1, col);
          p(sx, sy + 1, 1, 1, sandDark);
        }
      });

      if (showLandmarks && worldCols > 0) {
        const pierX = Math.round(worldCols * 0.5) - Math.round(scrollX * 1.5);
        if (pierX > -12 && pierX < cols + 12) {
          p(pierX, grassTop - 4, 2, 6, '#B88B6A');
          p(pierX + 7, grassTop - 4, 2, 6, '#B88B6A');
          p(pierX - 1, grassTop - 3, 11, 2, '#D9B18E');
        }
      }
    } else if (habitatId === 'camp') {
      const isSnow = weather === 'snow';
      const isRain = weather === 'rain';
      const isDuskOrNight = effectiveTime === 'night' || effectiveTime === 'sunset';

      // 1. Undulating Far Ridge Layer (no flat green bar; slightly lower near center)
      const farRidgeBase =
        effectiveTime === 'night' ? '#475C6B' : effectiveTime === 'sunset' ? '#7B9294' : '#6C9A8E';
      const farRidgeCol = lerpHex(farRidgeBase, horizonHex, 0.18);
      for (let x = 0; x < cols; x++) {
        const wx = x + scrollX * 0.45;
        const centerDip = Math.cos((x / Math.max(1, cols)) * Math.PI * 2) * 2.2;
        const ridgeWave = Math.sin(wx * 0.11) * 2.4 + Math.cos(wx * 0.23 + 0.7) * 1.4 + centerDip;
        const ry = Math.min(grassTop - 2, Math.round(hillBase - 2 + ridgeWave));
        p(x, ry, 1, grassTop - ry + 2, farRidgeCol);
      }

      // 2. Midground Stepped Pine Silhouettes (3-4 distinct bough-tiered shapes, seamless scrollX)
      const spruceBase =
        effectiveTime === 'night' ? '#1D3B38' : effectiveTime === 'sunset' ? '#2A4842' : '#244E40';
      const spruceLit =
        effectiveTime === 'night' ? '#2B504B' : effectiveTime === 'sunset' ? '#3E6659' : '#366E58';
      const trunkCol = effectiveTime === 'night' ? '#3A2A2D' : '#5A3E2B';

      // Each tree variant: list of bough tiers from top to bottom [yStart, yEnd, halfWidthStart, halfWidthEnd]
      const PINE_VARIANTS = [
        // 0: Tall 4-tier spruce
        {
          h: 21,
          tiers: [
            [0, 3, 0, 1],
            [3, 8, 1, 3],
            [8, 14, 2, 5],
            [14, 20, 3, 6],
          ],
        },
        // 1: Medium 3-tier broad pine
        {
          h: 16,
          tiers: [
            [0, 3, 0, 1],
            [3, 9, 1, 4],
            [9, 15, 2, 5],
          ],
        },
        // 2: Short 3-tier stout pine
        {
          h: 13,
          tiers: [
            [0, 2, 0, 1],
            [2, 7, 1, 3],
            [7, 12, 2, 4],
          ],
        },
        // 3: Slim tall 4-tier cypress/pine
        {
          h: 19,
          tiers: [
            [0, 3, 0, 1],
            [3, 8, 1, 2],
            [8, 13, 1, 3],
            [13, 18, 2, 4],
          ],
        },
      ];

      const drawTieredPine = (tx, baseY, variant) => {
        const topY = baseY - variant.h;
        // Trunk base hidden neatly behind ground rim
        p(tx, baseY - 2, 1, 3, trunkCol);

        variant.tiers.forEach(([y0, y1, hw0, hw1], tIdx) => {
          const span = Math.max(1, y1 - y0);
          for (let r = 0; r < span; r++) {
            const frac = span === 1 ? 1 : r / (span - 1);
            const hw = Math.round(hw0 + (hw1 - hw0) * frac);
            const gy = topY + y0 + r;
            p(tx - hw, gy, hw * 2 + 1, 1, spruceBase);
            // Lit shoulder pixels on sky-facing left edge
            if (hw >= 1) {
              p(tx - hw, gy, Math.max(1, Math.floor(hw * 0.45)), 1, spruceLit);
            }
          }
          // Draped horizontal snow ledges along top shoulders of each bough tier (NO vertical sticks)
          if (isSnow) {
            const capY = topY + y0;
            if (tIdx === 0) {
              p(tx - 1, capY, 3, 1, '#FFFFFF');
              p(tx - 1, capY + 1, 2, 1, '#F4F8FC');
            } else {
              const ledgeW = Math.max(2, hw0 + 1);
              p(tx - hw1, capY, ledgeW, 1, '#FFFFFF');
              p(tx + hw1 - ledgeW + 1, capY, ledgeW, 1, '#F4F8FC');
            }
          }
        });
      };

      const camP = Math.round(scrollX * 0.85);
      const clusterSpecs = [
        [4, 2],
        [12, 0],
        [21, 1],
        [29, 3],
        [39, 2],
        [48, 0],
        [57, 1],
      ];
      const period = 66;
      const startCycle = Math.floor((camP - 14) / period);
      const endCycle = Math.floor((camP + cols + 14) / period);
      for (let cyc = startCycle; cyc <= endCycle; cyc++) {
        for (const [offset, vIdx] of clusterSpecs) {
          const sx = cyc * period + offset - camP;
          if (sx < -10 || sx > cols + 10) continue;
          drawTieredPine(sx, grassTop + 1, PINE_VARIANTS[vIdx]);
        }
      }

      // 3. Floor & Drift Contours (exact grassTop / groundY baseline)
      if (isSnow) {
        const snowRim = '#FFFFFF';
        const snowBody = '#F3F7FC';
        const driftMid = '#DFE8F3';
        const driftDark = '#C9D7E8';

        for (let x = 0; x < cols; x++) {
          const wx = x + scrollX * 1.5;
          const fgCurve = Math.round(Math.sin((wx / cols) * Math.PI * 1.4 + 0.5) * 1.2);
          const fgY = grassTop + fgCurve;
          p(x, fgY, 1, 1, snowRim);
          p(x, fgY + 1, 1, rows - fgY - 1, snowBody);
        }

        // Stepped curved drift bands & sparse contour dashes
        for (let x = 0; x < cols; x++) {
          const wx = x + scrollX * 1.5;
          const d1 = grassTop + 5 + Math.round(Math.sin(wx * 0.14) * 1.4);
          if (d1 < rows - 2) p(x, d1, 1, 2, driftMid);
          const d2 = grassTop + 11 + Math.round(Math.cos(wx * 0.12 + 1.1) * 1.3);
          if (d2 < rows - 1) p(x, d2, 1, 1, driftDark);
        }
        for (let i = 0; i < 8; i++) {
          const dx = (i * 15 + 7) % Math.max(4, cols - 4);
          const dy = grassTop + 3 + ((i * 5) % Math.max(3, grassRows - 5));
          p(dx, dy, 3, 1, driftMid);
        }
      } else {
        const mossRim = effectiveTime === 'night' ? '#588267' : isRain ? '#5D8F68' : '#6EA577';
        const mossBody = effectiveTime === 'night' ? '#476B55' : isRain ? '#4E7D5A' : '#5A8F66';
        const mossTuft = effectiveTime === 'night' ? '#395745' : '#4A7A58';

        for (let x = 0; x < cols; x++) {
          const wx = x + scrollX * 1.5;
          const fgCurve = Math.round(Math.sin((wx / cols) * Math.PI * 1.4 + 0.5) * 1.2);
          const fgY = grassTop + fgCurve;
          p(x, fgY, 1, 1, mossRim);
          p(x, fgY + 1, 1, rows - fgY - 1, mossBody);
        }

        // Subtle needle/moss tuft clusters
        for (let i = 0; i < 10; i++) {
          const tx = (i * 13 + 6) % Math.max(4, cols - 4);
          const ty = grassTop + 3 + ((i * 7) % Math.max(4, grassRows - 5));
          p(tx, ty, 2, 1, mossTuft);
          p(tx + 1, ty - 1, 1, 1, mossRim);
        }
      }

      // 4. Grounded Camp Props (outside center pet zone, with underside shadows)
      const shadowCol = isSnow ? '#C9D7E8' : effectiveTime === 'night' ? '#314A3B' : '#3F694B';

      // Far-left midground: Cozy A-frame canvas tent tucked against the pines
      if (cols >= 44) {
        const tentX = 3;
        const tentBaseY = grassTop + 2;
        p(tentX, tentBaseY + 1, 11, 1, shadowCol);
        const roofLight = effectiveTime === 'night' ? '#BBA88F' : '#E8D4B7';
        const roofShade = effectiveTime === 'night' ? '#9C8A75' : '#C7AD8E';
        for (let r = 0; r < 6; r++) {
          const half = r;
          const cx = tentX + 5;
          p(cx - half, tentBaseY - 5 + r, half + 1, 1, roofLight);
          p(cx + 1, tentBaseY - 5 + r, half, 1, roofShade);
          // Crisp tinted edge
          p(cx - half, tentBaseY - 5 + r, 1, 1, '#4A344D');
          p(cx + half, tentBaseY - 5 + r, 1, 1, '#4A344D');
          if (isSnow && r <= 4) {
            p(cx - half, tentBaseY - 6 + r, 2, 1, '#FFFFFF');
            p(cx + half - 1, tentBaseY - 6 + r, 2, 1, '#F4F8FC');
          }
        }
        // Triangular doorway (glows warm amber at dusk/night!)
        const doorCol = isDuskOrNight ? '#FFD166' : '#4A344D';
        const doorInner = isDuskOrNight ? '#FFA763' : '#3A2A3D';
        p(tentX + 5, tentBaseY - 2, 1, 1, doorCol);
        p(tentX + 4, tentBaseY - 1, 3, 1, doorCol);
        p(tentX + 4, tentBaseY, 3, 1, doorInner);
      }

      // Small stone fire-ring tucked left-center beside tent
      if (cols >= 52) {
        const fireX = 16;
        const fireY = grassTop + 3;
        p(fireX, fireY + 1, 6, 1, shadowCol);
        p(fireX, fireY, 2, 1, '#6F8287');
        p(fireX + 4, fireY, 2, 1, '#6F8287');
        p(fireX + 1, fireY + 1, 4, 1, '#8D9FA3');
        if (isDuskOrNight && !isSnow && !isRain) {
          const flameUp = Math.floor(tick / 10) % 2;
          p(fireX + 2, fireY, 2, 1, '#FF9F6E');
          p(fireX + 2 + flameUp, fireY - 1, 1, 1, '#FFD166');
        } else if (isSnow) {
          p(fireX + 1, fireY - 1, 4, 1, '#FFFFFF');
        }
      }

      // Left foreground: Grounded chopped log / stump
      const stumpX = Math.max(4, Math.round(cols * 0.1));
      const stumpY = grassTop + Math.round(grassRows * 0.48);
      if (stumpY < rows - 2) {
        p(stumpX, stumpY + 2, 7, 1, shadowCol);
        p(stumpX, stumpY - 1, 5, 3, '#5A3E2B');
        p(stumpX + 5, stumpY - 1, 2, 3, '#A6754F');
        p(stumpX + 5, stumpY, 1, 1, '#C49368');
        if (isSnow) {
          p(stumpX, stumpY - 2, 6, 1, '#FFFFFF');
        }
      }

      // Right foreground corner: Cluster of 3 varied rounded stepping stones
      const stoneX = Math.round(cols * 0.78);
      const stoneY = grassTop + Math.round(grassRows * 0.56);
      if (stoneY < rows - 3) {
        // Stone 1
        p(stoneX, stoneY + 2, 4, 1, shadowCol);
        p(stoneX, stoneY, 4, 2, '#6F8287');
        p(stoneX + 1, stoneY, 2, 1, '#8D9FA3');
        // Stone 2
        p(stoneX + 5, stoneY + 3, 3, 1, shadowCol);
        p(stoneX + 5, stoneY + 1, 3, 2, '#8D9FA3');
        p(stoneX + 5, stoneY + 1, 2, 1, '#B8C7CA');
        // Stone 3
        p(stoneX + 2, stoneY + 4, 2, 1, shadowCol);
        p(stoneX + 2, stoneY + 3, 2, 1, '#6F8287');
      }

      // 5. Calm sparse warm-gold fireflies only at dusk/night when clear/cloudy
      if (isDuskOrNight && !isSnow && !isRain) {
        for (let i = 0; i < 4; i++) {
          const fx = Math.round((cols * (0.2 + i * 0.2) + Math.sin(tick * 0.04 + i * 2) * 3) % (cols - 2));
          const fy = Math.round(grassTop - 5 + Math.cos(tick * 0.05 + i) * 3);
          if (Math.floor((tick + i * 11) / 14) % 2 === 0) {
            p(fx, fy, 1, 1, i % 2 === 0 ? '#FFF2B2' : '#FFD166');
          }
        }
      }
    } else if (habitatId === 'balcony') {
      const isSnow = weather === 'snow';
      const isRain = weather === 'rain';
      const roofCol = effectiveTime === 'night' ? '#796E96' : effectiveTime === 'sunset' ? '#B9A3C9' : '#C3B4D4';
      const railDark = '#4A344D';
      const railCream = isSnow ? '#FFFFFF' : effectiveTime === 'night' ? '#DCD2EB' : '#FFFDF9';
      const tileBase = isSnow
        ? '#EEF5FC'
        : effectiveTime === 'night'
          ? '#B89890'
          : isRain
            ? '#C79E88'
            : '#E8C6AE';
      const tileGrout = isSnow ? '#D6E2F2' : effectiveTime === 'night' ? '#9C7E78' : '#D6AE96';

      // Distant pastel rooftop silhouettes + tiny glowing amber windows at night
      const roofHeights = [8, 12, 6, 14, 9, 11];
      const segW = Math.max(12, Math.ceil(cols / roofHeights.length));
      roofHeights.forEach((rh, idx) => {
        const rx = idx * segW - (Math.round(scrollX * 0.5) % segW);
        p(rx, grassTop - rh - 3, segW - 1, rh + 3, roofCol);
        if (effectiveTime === 'night' || effectiveTime === 'sunset') {
          p(rx + 3, grassTop - rh, 2, 2, '#FFD166');
          if (rh >= 11) p(rx + 7, grassTop - rh + 4, 2, 2, '#FFE885');
        }
      });

      // Crisp #4A344D-trimmed pastel cream railing across the horizon
      const railY = grassTop - 5;
      p(0, railY - 1, cols, 1, railDark);
      p(0, railY, cols, 2, railCream);
      p(0, railY + 2, cols, 1, railDark);
      for (let x = 2; x < cols; x += 6) {
        p(x, railY + 3, 2, 3, railCream);
        p(x + 2, railY + 3, 1, 3, railDark);
      }

      // Warm terracotta-tiled foreground floor
      p(0, grassTop, cols, 1, railDark);
      p(0, grassTop + 1, cols, rows - grassTop - 1, tileBase);
      for (let ty = grassTop + 5; ty < rows; ty += 5) {
        p(0, ty, cols, 1, tileGrout);
      }

      // 2 tiny potted pixel plants safely on left/right edges
      const drawPot = (px0, py0) => {
        p(px0, py0 - 3, 4, 3, '#3EA87A');
        p(px0 + 1, py0 - 4, 2, 1, '#6BE0B5');
        p(px0, py0, 4, 3, '#E07A5F');
        p(px0, py0, 4, 1, '#4A344D');
      };
      if (cols >= 40) {
        drawPot(3, grassTop + 2);
        drawPot(cols - 8, grassTop + 2);
      }
    } else if (weather === 'snow') {
      const distantCol = lerpHex('#DCE7F4', horizonHex, 0.22);
      const midSlopeCol = lerpHex('#CFDCEF', horizonHex, 0.16);
      const midCapCol = lerpHex('#F4F9FF', horizonHex, 0.12);
      const fgSnow = lerpHex('#EEF5FC', horizonHex, 0.15);
      const fgRim = lerpHex('#FFFFFF', horizonHex, 0.08);
      const fgSpeckle = lerpHex('#E5EFFA', horizonHex, 0.15);

      // Distant snow hill
      for (let x = 0; x < cols; x++) {
        const wx = x + scrollX;
        const c1 = Math.round(Math.sin((wx / cols) * Math.PI * 1.3 + 0.4) * 3);
        p(x, hillBase - c1, 1, rows - hillBase + c1, distantCol);
      }

      // Mid-ground rolling snow ridge
      for (let x = 0; x < cols; x++) {
        const wx = x + scrollX * 1.25;
        const c2 = Math.round(Math.cos((wx / cols) * Math.PI * 1.5 - 0.3) * 2.5);
        const topY = midRidgeBase - c2;
        p(x, topY, 1, 2, midCapCol);
        p(x, topY + 2, 1, rows - topY - 2, midSlopeCol);
      }

      // Foreground snow meadow with gently curved top edge + 1-row highlight rim
      for (let x = 0; x < cols; x++) {
        const wx = x + scrollX * 1.5;
        const fgCurve = Math.round(Math.sin((wx / cols) * Math.PI * 1.6 + 1.1) * 1.5);
        const fgY = grassTop + fgCurve;
        p(x, fgY, 1, 1, fgRim);
        p(x, fgY + 1, 1, rows - fgY - 1, fgSnow);
      }

      // Subtle sparse 2x1 snow texture dashes (<=4% diff)
      for (let i = 0; i < 12; i++) {
        const sx = (i * 17 + 5) % (cols - 4);
        const sy = grassTop + 3 + ((i * 7) % Math.max(4, grassRows - 5));
        p(sx, sy, 2, 1, fgSpeckle);
      }

      // Low un-outlined snowdrift mounds
      const drifts = [
        [Math.round(cols * 0.15), grassTop + Math.round(grassRows * 0.38), 6],
        [Math.round(cols * 0.78), grassTop + Math.round(grassRows * 0.3), 7],
        [Math.round(cols * 0.65), grassTop + Math.round(grassRows * 0.72), 5],
      ];
      drifts.forEach(([dx, dy, dw]) => {
        if (dy < rows - 2) {
          p(dx + 1, dy - 1, dw - 2, 1, '#FFFFFF');
          p(dx, dy, dw, 1, midCapCol);
        }
      });
    } else {
      const isRain = weather === 'rain';
      const distantHill =
        effectiveTime === 'night'
          ? '#A7C3B6'
          : effectiveTime === 'sunset'
            ? '#B5D1B6'
            : isRain || isOvercast
              ? '#A8CAB9'
              : '#C1E6D3';

      const midRidge =
        effectiveTime === 'night'
          ? '#9BB9A9'
          : effectiveTime === 'sunset'
            ? '#A9C8A6'
            : isRain || isOvercast
              ? '#9BBFAD'
              : '#B2DEC7';

      const fgGrass =
        effectiveTime === 'night'
          ? isRain ? '#83A492' : '#94B6A1'
          : isRain
            ? '#9BC5B0'
            : isOvercast
              ? '#ADD3BF'
              : '#BCE4CF';

      const fgRim = lerpHex(fgGrass, '#FFFFFF', 0.18);
      const fgSpeckle = lerpHex(fgGrass, '#4A344D', 0.04);
      const tuftCol = lerpHex(fgGrass, '#4A344D', 0.14);
      const pebbleCol = lerpHex(fgGrass, '#7E6582', 0.22);

      // Distant hill
      for (let x = 0; x < cols; x++) {
        const wx = x + scrollX;
        const c1 = Math.round(Math.sin((wx / cols) * Math.PI * 1.3 + 0.4) * 3);
        p(x, hillBase - c1, 1, rows - hillBase + c1, distantHill);
      }

      // Mid-ground rolling ridge
      for (let x = 0; x < cols; x++) {
        const wx = x + scrollX * 1.25;
        const c2 = Math.round(Math.cos((wx / cols) * Math.PI * 1.5 - 0.3) * 2.5);
        p(x, midRidgeBase - c2, 1, rows - midRidgeBase + c2, midRidge);
      }

      // Foreground meadow plane with gently curved top edge + 1-row highlight rim
      for (let x = 0; x < cols; x++) {
        const wx = x + scrollX * 1.5;
        const fgCurve = Math.round(Math.sin((wx / cols) * Math.PI * 1.6 + 1.1) * 1.5);
        const fgY = grassTop + fgCurve;
        p(x, fgY, 1, 1, fgRim);
        p(x, fgY + 1, 1, rows - fgY - 1, fgGrass);
      }

      // Ultra-subtle sparse horizontal dashes (<=4% diff)
      for (let i = 0; i < 14; i++) {
        const sx = (i * 19 + 4) % (cols - 4);
        const sy = grassTop + 3 + ((i * 11) % Math.max(4, grassRows - 5));
        p(sx, sy, 2, 1, fgSpeckle);
      }

      // Sparse un-outlined grass tufts & tiny pebbles
      const tufts = [
        [Math.round(cols * 0.12), grassTop + Math.round(grassRows * 0.55)],
        [Math.round(cols * 0.42), grassTop + Math.round(grassRows * 0.78)],
        [Math.round(cols * 0.86), grassTop + Math.round(grassRows * 0.62)],
      ];
      tufts.forEach(([tx, ty]) => {
        if (ty < rows - 2 && tx > 1 && tx < cols - 2) {
          p(tx - 1, ty - 1, 1, 1, tuftCol);
          p(tx + 1, ty - 1, 1, 1, tuftCol);
          p(tx, ty, 1, 1, tuftCol);
        }
      });

      const pebbles = [
        [Math.round(cols * 0.28), grassTop + Math.round(grassRows * 0.68)],
        [Math.round(cols * 0.58), grassTop + Math.round(grassRows * 0.44)],
      ];
      pebbles.forEach(([px0, py0]) => {
        if (py0 < rows - 2) p(px0, py0, 2, 1, pebbleCol);
      });

      if (isRain) {
        const puddles = [
          [Math.round(cols * 0.2), grassTop + Math.round(grassRows * 0.38), 6],
          [Math.round(cols * 0.78), grassTop + Math.round(grassRows * 0.54), 7],
          [Math.round(cols * 0.35), grassTop + Math.round(grassRows * 0.74), 5],
        ];
        puddles.forEach(([px0, py0, pw], idx) => {
          if (py0 >= rows - 2) return;
          p(px0 + 1, py0 - 1, pw - 2, 1, '#CFEAFB');
          p(px0, py0, pw, 2, '#B6E0F5');
          const ripplePhase = Math.floor((tick + idx * 13) / 10) % 4;
          if (ripplePhase === 0) {
            p(px0 + Math.floor(pw / 2), py0, 1, 1, '#EFF9FF');
          } else if (ripplePhase === 1) {
            p(px0 + Math.floor(pw / 2) - 1, py0, 1, 1, '#EFF9FF');
            p(px0 + Math.floor(pw / 2) + 1, py0, 1, 1, '#EFF9FF');
          }
        });
      } else {
        // 4 small pixel daisies (tinted lavender-white at night!)
        const petalCol = effectiveTime === 'night' ? '#EAE4FA' : '#FFFFFF';
        const centerCol = effectiveTime === 'night' ? '#FFE885' : '#FFD166';
        const daisies = [
          [Math.round(cols * 0.18), grassTop + Math.round(grassRows * 0.34)],
          [Math.round(cols * 0.82), grassTop + Math.round(grassRows * 0.28)],
          [Math.round(cols * 0.7), grassTop + Math.round(grassRows * 0.7)],
          [Math.round(cols * 0.32), grassTop + Math.round(grassRows * 0.52)],
        ];
        daisies.forEach(([dx, dy]) => {
          if (dy < rows - 2 && dx > 1 && dx < cols - 2) {
            p(dx - 1, dy, 3, 1, petalCol);
            p(dx, dy - 1, 1, 3, petalCol);
            p(dx, dy, 1, 1, centerCol);
          }
        });
      }
    }

    // 7. Static Un-Outlined Meadow Landmarks (when showLandmarks is true)
    if (habitatId === 'meadow' && showLandmarks && worldCols > 0) {
      const camOffset = Math.round(scrollX * 1.5);
      // Wooden signpost near center of world
      const signX = Math.round(worldCols * 0.5) - camOffset;
      const signY = grassTop + 2;
      if (signX > -10 && signX < cols + 10) {
        p(signX + 2, signY - 7, 2, 8, '#B88B6A'); // post
        p(signX - 2, signY - 6, 9, 4, '#D9B18E'); // board
        p(signX - 1, signY - 5, 6, 1, '#FFF0DC'); // highlight
        if (weather === 'snow') p(signX - 2, signY - 7, 9, 1, '#FFFFFF');
      }

      // Distant low wooden fence cluster (left)
      const fenceX = Math.round(worldCols * 0.24) - camOffset;
      const fenceY = grassTop;
      if (fenceX > -16 && fenceX < cols + 16) {
        p(fenceX, fenceY - 4, 2, 5, '#C49A7A');
        p(fenceX + 7, fenceY - 4, 2, 5, '#C49A7A');
        p(fenceX - 1, fenceY - 3, 11, 1, '#D9B18E');
        p(fenceX - 1, fenceY - 1, 11, 1, '#D9B18E');
      }

      // Pebble cluster (right)
      const pebX = Math.round(worldCols * 0.76) - camOffset;
      const pebY = grassTop + 5;
      if (pebX > -10 && pebX < cols + 10) {
        p(pebX, pebY, 3, 2, '#9FB5A8');
        p(pebX + 4, pebY + 1, 2, 1, '#B3C7BC');
      }
    }

    // 8. Weather Particles
    if (weather === 'cloudy') {
      const lx = Math.floor(tick / 4) % (cols + 6);
      const ly = Math.round(rows * 0.35 + Math.sin(tick * 0.08) * 6);
      if (lx >= 0 && lx < cols && ly >= 0 && ly < grassTop + 8) {
        p(lx, ly, 1, 1, '#FFA8C2');
        p(lx + 1, ly + 1, 1, 1, '#FFD1DF');
      }
    } else if (weather === 'rain') {
      const dropCount = 16;
      for (let i = 0; i < dropCount; i++) {
        const rx = (i * 19 + Math.floor(tick * 0.7)) % cols;
        const ry = (i * 23 + Math.floor(tick * 1.4)) % (rows - 4);
        p(rx, ry, 1, 2, '#7CC8F8');
        p(Math.max(0, rx - 1), ry + 2, 1, 1, '#A8DCFA');
      }
    } else if (weather === 'snow') {
      const flakeCount = 18;
      for (let i = 0; i < flakeCount; i++) {
        const sway = Math.round(Math.sin(tick * 0.05 + i) * 2);
        const fx = (i * 13 + sway + cols) % (cols - 1);
        const fy = (i * 17 + Math.floor(tick * 0.32)) % (rows - 2);
        if (i % 5 === 0) {
          p(fx, fy, 2, 2, '#FFFFFF');
        } else {
          p(fx, fy, 1, 1, i % 3 === 0 ? '#EFF9FF' : '#FFFFFF');
        }
      }
    }
  }

  if (isNapShade) {
    ctx.fillStyle = 'rgba(74, 52, 77, 0.16)';
    ctx.fillRect(0, 0, width, height);
  }

  ctx.restore();
}
