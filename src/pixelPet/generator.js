// Skeleton-free, guardrailed 8-bit procedural virtual pet generator (32x32 default viewport).
// Deterministically seeded from any barcode string via FNV-1a + mulberry32.

export function hashString(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || '000000000000');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const PIXEL_PALETTES = [
  { name: 'Cyan Abyss', outline: '#0A2942', shadow: '#0E6694', mid: '#24B0EC', light: '#7AD9FF', belly: '#C7F0FF', accent: '#F7A61C', blush: '#FF7A9E' },
  { name: 'Ember Coral', outline: '#3D0D09', shadow: '#A8261B', mid: '#F05A3E', light: '#FFA270', belly: '#FFE5C4', accent: '#FFD166', blush: '#FF8FA3' },
  { name: 'Mint Biolume', outline: '#073325', shadow: '#0C7A57', mid: '#22D39A', light: '#85F7D2', belly: '#D6FFF0', accent: '#F7A61C', blush: '#FF7A9E' },
  { name: 'Nebula Violet', outline: '#25104F', shadow: '#4E26A3', mid: '#9461FF', light: '#C9B0FF', belly: '#ECE3FF', accent: '#24B0EC', blush: '#FF85B3' },
  { name: 'Solar Amber', outline: '#3D1C06', shadow: '#B55B0A', mid: '#F7A61C', light: '#FFD466', belly: '#FFF2C2', accent: '#E0242A', blush: '#FF7A7A' },
  { name: 'Bio-Lime', outline: '#1B3305', shadow: '#45780B', mid: '#87DC24', light: '#C5FC7E', belly: '#EAFFD1', accent: '#24B0EC', blush: '#FF8599' },
  { name: 'Butter Yellow', outline: '#4A344D', shadow: '#D99B26', mid: '#FFE066', light: '#FFF2A6', belly: '#FFFBE0', accent: '#FF7A85', blush: '#FFA8C2' },
  { name: 'Peach Cream', outline: '#4A344D', shadow: '#D47355', mid: '#FFB394', light: '#FFD4C2', belly: '#FFF0E8', accent: '#6BE0B5', blush: '#FF7A9E' },
  { name: 'Dusty Rose', outline: '#4A2438', shadow: '#B34D70', mid: '#F08CAE', light: '#FFC2D6', belly: '#FFEBF2', accent: '#FFD166', blush: '#FF5C8A' },
  { name: 'Matcha Sage', outline: '#223B2D', shadow: '#528265', mid: '#8FC49E', light: '#C2E6CC', belly: '#EAF7EE', accent: '#F7A61C', blush: '#FFA8C2' },
  { name: 'Cocoa Milk', outline: '#382218', shadow: '#7D5340', mid: '#B8876E', light: '#E0B9A4', belly: '#F7E6DC', accent: '#6ECBF5', blush: '#FF8FA3' },
  { name: 'Periwinkle', outline: '#252B52', shadow: '#5362AD', mid: '#8D9DF2', light: '#C4CEFF', belly: '#EDF0FF', accent: '#FFD166', blush: '#FFA8C2' },
  { name: 'Berry Plum', outline: '#36133B', shadow: '#782C82', mid: '#B85CC4', light: '#E3A6EB', belly: '#F9E6FC', accent: '#6BE0B5', blush: '#FF7AA8' },
  { name: 'Slate Teal', outline: '#14333B', shadow: '#2F6E7D', mid: '#56A9BA', light: '#99DAE6', belly: '#E0F7FA', accent: '#FFB394', blush: '#FF8FA3' },
];

export const PX = {
  EMPTY: null,
  OUTLINE: 'outline',
  SHADOW: 'shadow',
  MID: 'mid',
  LIGHT: 'light',
  FACE_LIGHT: 'faceLight',
  BELLY: 'belly',
  ACCENT: 'accent',
  BLUSH: 'blush',
  EYE_DARK: 'eyeDark',
  EYE_WHITE: 'eyeWhite',
  EYE_IRIS: 'eyeIris',
  MOUTH: 'mouth',
  DNA_SUGAR: 'dnaSugar',
  DNA_SUGAR_GLOW: 'dnaSugarGlow',
  DNA_PROTEIN: 'dnaProtein',
  DNA_PROTEIN_PLATE: 'dnaProteinPlate',
  DNA_FRESH: 'dnaFresh',
  DNA_FRESH_BLOOM: 'dnaFreshBloom',
  DNA_SYNTH: 'dnaSynth',
  DNA_SYNTH_CORE: 'dnaSynthCore',
  DNA_SYNTH_LED: 'dnaSynthLed',
};

function createEmptyGrid(size) {
  return Array.from({ length: size }, () => Array(size).fill(0));
}

function clampInt(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function mirrorHalf(halfGrid, size) {
  const half = size >> 1;
  const full = createEmptyGrid(size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < half; x++) {
      const v = halfGrid[y][x];
      full[y][x] = v;
      full[y][size - 1 - x] = v;
    }
  }
  return full;
}

function keepLargestComponent(grid, size) {
  const visited = createEmptyGrid(size);
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let best = [];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (grid[y][x] && !visited[y][x]) {
        const comp = [];
        const q = [[x, y]];
        visited[y][x] = 1;
        while (q.length) {
          const [cx, cy] = q.pop();
          comp.push([cx, cy]);
          for (const [dx, dy] of dirs) {
            const nx = cx + dx;
            const ny = cy + dy;
            if (nx >= 0 && nx < size && ny >= 0 && ny < size && grid[ny][nx] && !visited[ny][nx]) {
              visited[ny][nx] = 1;
              q.push([nx, ny]);
            }
          }
        }
        if (comp.length > best.length) best = comp;
      }
    }
  }

  const out = createEmptyGrid(size);
  for (const [x, y] of best) out[y][x] = 1;
  return out;
}

function smoothGrid(grid, size) {
  const out = grid.map((r) => [...r]);
  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      const n = grid[y - 1][x] + grid[y + 1][x] + grid[y][x - 1] + grid[y][x + 1];
      if (!grid[y][x] && n === 4) out[y][x] = 1;
      if (grid[y][x] && n === 0) out[y][x] = 0;
    }
  }
  return out;
}

function measureQuality(grid, size, maxDensity = 0.68) {
  let minX = size, maxX = -1, minY = size, maxY = -1, count = 0, edges = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (grid[y][x]) {
        count++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (x === 0 || !grid[y][x - 1]) edges++;
        if (x === size - 1 || !grid[y][x + 1]) edges++;
        if (y === 0 || !grid[y - 1][x]) edges++;
        if (y === size - 1 || !grid[y + 1][x]) edges++;
      }
    }
  }
  if (count === 0) return { ok: false, density: 0, edgeRatio: 0, count: 0 };
  const area = (maxX - minX + 1) * (maxY - minY + 1);
  const density = count / Math.max(1, area);
  const edgeRatio = edges / count;
  const ok = density >= 0.26 && density <= maxDensity && edgeRatio >= 0.28 && count >= (size <= 16 ? 26 : 42);
  return { ok, density, edgeRatio, count, minX, maxX, minY, maxY };
}

const ARCHETYPE_BIASES = ['crawler', 'wisp', 'walker', 'flyer', 'bunny', 'blob', 'cap', 'star'];

function buildProbabilityField(rng, size, tighten = 0, archetypeOverride = null) {
  const half = size >> 1;
  // Keep creature footprint in ~18-21px target range even on 32x32 so 6-8px headroom remains
  const unit = size <= 16 ? 16 : 24;
  const scaleFactor = 1 - tighten * 0.1;

  const archetype = archetypeOverride || ARCHETYPE_BIASES[Math.floor(rng() * ARCHETYPE_BIASES.length)];

  let hasWaistPinch = rng() < 0.7;
  let rxTorso = (unit * 0.24 + rng() * unit * 0.05) * scaleFactor;
  let ryTorso = (unit * 0.15 + rng() * unit * 0.04) * scaleFactor;
  let rxHead = (unit * 0.21 + rng() * unit * 0.05) * scaleFactor;
  let ryHead = (unit * 0.14 + rng() * unit * 0.04) * scaleFactor;
  let cyHead = size * 0.48;
  let cyTorso = size * 0.64;
  let earBias = rng();
  let legStyle = rng() < 0.55 ? 'grounded' : 'wide';

  if (archetype === 'crawler') {
    rxTorso = unit * 0.3 * scaleFactor;
    ryTorso = unit * 0.12 * scaleFactor;
    rxHead = unit * 0.23 * scaleFactor;
    ryHead = unit * 0.12 * scaleFactor;
    cyHead = size * 0.53;
    cyTorso = size * 0.64;
    earBias = 0;
    legStyle = 'wide';
  } else if (archetype === 'wisp') {
    hasWaistPinch = false;
    rxHead = unit * 0.22 * scaleFactor;
    ryHead = unit * 0.15 * scaleFactor;
    rxTorso = unit * 0.14 * scaleFactor;
    ryTorso = unit * 0.17 * scaleFactor;
    cyHead = size * 0.48;
    cyTorso = size * 0.62;
    earBias = 0;
    legStyle = 'hover';
  } else if (archetype === 'flyer') {
    rxTorso = unit * 0.18 * scaleFactor;
    rxHead = unit * 0.17 * scaleFactor;
    earBias = 0.55 + rng() * 0.3;
    legStyle = 'grounded';
  } else if (archetype === 'bunny') {
    rxTorso = unit * 0.185 * scaleFactor;
    ryTorso = unit * 0.16 * scaleFactor;
    rxHead = unit * 0.175 * scaleFactor;
    earBias = 0.85 + rng() * 0.15;
    legStyle = 'grounded';
  } else if (archetype === 'blob') {
    hasWaistPinch = false;
    rxHead = unit * 0.14 * scaleFactor;
    ryHead = unit * 0.14 * scaleFactor;
    rxTorso = unit * 0.26 * scaleFactor;
    ryTorso = unit * 0.12 * scaleFactor;
    cyHead = size * 0.45;
    cyTorso = size * 0.63;
    earBias = 0;
    legStyle = 'none';
  } else if (archetype === 'cap') {
    hasWaistPinch = false;
    rxHead = unit * 0.31 * scaleFactor;
    ryHead = unit * 0.13 * scaleFactor;
    rxTorso = unit * 0.15 * scaleFactor;
    ryTorso = unit * 0.16 * scaleFactor;
    cyHead = size * 0.46;
    cyTorso = size * 0.63;
    earBias = 0;
    legStyle = 'grounded';
  } else if (archetype === 'star') {
    hasWaistPinch = false;
    earBias = 0;
    legStyle = 'hover';
  } else {
    // walker: rounder bear-like upright
    rxTorso = unit * 0.23 * scaleFactor;
    ryTorso = unit * 0.15 * scaleFactor;
    rxHead = unit * 0.2 * scaleFactor;
    earBias = rng() < 0.6 ? 0.5 + rng() * 0.25 : 0;
    legStyle = rng() < 0.65 ? 'grounded' : 'wide';
  }

  const eyeStyles = size >= 24 ? ['glossy', 'tall', 'sleepy', 'happy', 'cyclops'] : ['dot', 'tall', 'sleepy', 'cyclops'];
  const eyeWeights = size >= 24 ? [0.4, 0.22, 0.14, 0.14, 0.1] : [0.46, 0.26, 0.18, 0.1];
  let rEye = rng();
  let eyeStyle = eyeStyles[0];
  for (let i = 0; i < eyeStyles.length; i++) {
    rEye -= eyeWeights[i];
    if (rEye <= 0) { eyeStyle = eyeStyles[i]; break; }
  }

  const mouths = ['dot', 'smile', 'beak', 'w'];
  const mouthStyle = mouths[Math.floor(rng() * mouths.length)];
  const quirks = ['none', 'headTuft', 'foreheadSpot', 'bellyStripe'];
  const quirk = quirks[Math.floor(rng() * quirks.length)];
  const palette = PIXEL_PALETTES[Math.floor(rng() * PIXEL_PALETTES.length)];
  const hasBlush = rng() < 0.75;
  const hasAsymTail = rng() < 0.6;
  const asymSide = rng() < 0.5 ? -1 : 1;

  const rawNoise = Array.from({ length: size }, () =>
    Array.from({ length: half }, () => rng())
  );
  const noise = Array.from({ length: size }, (_, y) =>
    Array.from({ length: half }, (_, x) => {
      let sum = rawNoise[y][x] * 2;
      let w = 2;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = clampInt(x + dx, 0, half - 1);
        const ny = clampInt(y + dy, 0, size - 1);
        sum += rawNoise[ny][nx];
        w++;
      }
      return sum / w;
    })
  );

  const field = Array.from({ length: size }, () => Array(size).fill(99));
  const carve = createEmptyGrid(size);
  const topReserve = size >= 28 ? 7 : 3;

  for (let y = topReserve; y < size - 4; y++) {
    for (let x = 2; x < half; x++) {
      const dxCenter = half - 0.5 - x;
      let d;

      if (archetype === 'star') {
        const rxStar = unit * 0.31 * scaleFactor;
        const ryStar = unit * 0.27 * scaleFactor;
        const cyStar = size * 0.55;
        const dL1 = dxCenter / rxStar + Math.abs(y - cyStar) / ryStar;
        const dEu = Math.hypot(dxCenter / rxStar, (y - cyStar) / ryStar);
        d = dL1 * 0.68 + dEu * 0.32;
      } else {
        const dTorso = Math.hypot(dxCenter / rxTorso, (y - cyTorso) / ryTorso);
        let dHead = Math.hypot(dxCenter / rxHead, (y - cyHead) / ryHead);
        if (archetype === 'cap' && y > cyHead + 1) {
          dHead += (y - (cyHead + 1)) * 0.42;
        }
        d = Math.min(dTorso, dHead);

        if (archetype === 'blob' && y > cyTorso + ryTorso * 0.72) {
          d += 0.32;
        }

        // Subtle 1-px waist/neck pinch separating head from torso (~70%)
        if (hasWaistPinch && Math.abs(y - (cyHead + ryHead * 0.75)) <= 0.7 && dxCenter > rxHead * 0.72) {
          d += 0.28;
        }

        if (earBias > 0.35 && y < cyHead && y >= topReserve) {
          const earX = rxHead * (0.5 + earBias * 0.28);
          const earY = cyHead - ryHead * (archetype === 'bunny' ? 1.28 : 1.12);
          const earH = archetype === 'bunny' ? unit * 0.145 : unit * 0.11;
          const dEar = Math.hypot((dxCenter - earX) / (unit * 0.085), (y - earY) / earH);
          d = Math.min(d, dEar + (1 - earBias) * 0.3);
          if (dxCenter < 1.3 && y < cyHead - ryHead * 0.7) carve[y][x] = 1;
        }

        // Short chunky legs + cap leg-gap carve to ONLY bottom 2-3 rows
        const legY = cyTorso + ryTorso * 0.9;
        if (y >= cyTorso + ryTorso * 0.4 && y <= legY + 3 && y < size - 4) {
          if (legStyle === 'grounded') {
            const lx = rxTorso * 0.55;
            const dLeg = Math.hypot((dxCenter - lx) / (unit * 0.08), (y - legY) / (unit * 0.09));
            d = Math.min(d, dLeg);
            if (dxCenter < 1.3 && y >= legY - 0.5) carve[y][x] = 1;
          } else if (legStyle === 'wide') {
            const lx = rxTorso * 0.78;
            const dLeg = Math.hypot((dxCenter - lx) / (unit * 0.09), (y - legY) / (unit * 0.08));
            d = Math.min(d, dLeg);
            if (dxCenter < 1.8 && y >= legY - 0.5) carve[y][x] = 1;
          } else if (legStyle === 'hover') {
            if (y > cyTorso + ryTorso * 0.75) d += 0.4;
          }
        }
      }

      field[y][x] = d + (noise[y][x] - 0.5) * 0.24;
    }
  }

  return {
    field,
    carve,
    traits: {
      archetype,
      hasWaistPinch,
      palette,
      eyeStyle,
      mouthStyle,
      quirk,
      hasBlush,
      hasAsymTail,
      asymSide,
      legStyle,
    },
  };
}

function buildTierMask(field, carve, size, tier) {
  const half = size >> 1;
  // T1 Baby stays plump (~11-13px tall x 10-12px wide), T2 Teen expands, T3 Adult full
  const thresh = tier === 1 ? 0.78 : tier === 2 ? 0.91 : 1.03;
  const halfMask = createEmptyGrid(size);
  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < half; x++) {
      if (!carve[y][x] && field[y][x] <= thresh) halfMask[y][x] = 1;
    }
  }
  let full = mirrorHalf(halfMask, size);
  full = keepLargestComponent(full, size);
  full = smoothGrid(full, size);
  full = keepLargestComponent(full, size);
  return full;
}

function findFaceAnchor(mask, size, tier) {
  const half = size >> 1;
  const yStart = Math.floor(size * (tier === 1 ? 0.45 : 0.42));
  const yEnd = Math.floor(size * 0.62);
  let bestY = Math.floor(size * 0.49);
  let bestSpan = 0;

  for (let y = yStart; y <= yEnd; y++) {
    let span = 0;
    for (let x = half - 1; x >= 0; x--) {
      if (mask[y][x]) span++;
      else break;
    }
    if (span >= bestSpan && mask[y + 1]?.[half - 1] && mask[y + 2]?.[half - 1]) {
      bestSpan = span;
      bestY = y;
    }
  }
  return { faceY: bestY, halfSpan: bestSpan };
}

export function generatePixelSpecimen(barcode, options = {}) {
  const { size = 32, tier = 2, evoHistory = {}, archetypeOverride = null } = options;
  const baseHash = hashString(barcode);
  const baseRng = mulberry32(baseHash);
  const lockedArchetype = archetypeOverride || ARCHETYPE_BIASES[Math.floor(baseRng() * ARCHETYPE_BIASES.length)];
  const rarityRng = mulberry32(baseHash ^ 0x9e3779b9);
  const rarityRoll = rarityRng();
  const lockedRarity = rarityRoll < 0.12 ? 'RARE' : rarityRoll < 0.4 ? 'UNCOMMON' : 'COMMON';

  let chosen = null;
  let maskT1 = null;
  let maskT2 = null;
  let maskT3 = null;
  let usedFallback = false;

  for (let attempt = 0; attempt < 48; attempt++) {
    const rng = mulberry32(baseHash + attempt * 7919);
    const tighten = attempt > 16 ? (attempt > 32 ? 1.6 : 0.8) : 0;
    const candidate = buildProbabilityField(rng, size, tighten, lockedArchetype);
    const m1 = buildTierMask(candidate.field, candidate.carve, size, 1);
    const m2 = buildTierMask(candidate.field, candidate.carve, size, 2);
    const m3 = buildTierMask(candidate.field, candidate.carve, size, 3);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (m1[y][x]) m2[y][x] = 1;
        if (m2[y][x]) m3[y][x] = 1;
      }
    }
    const maxD = lockedArchetype === 'flyer' ? 0.76 : 0.68;
    const q1 = measureQuality(m1, size, 0.76);
    const q2 = measureQuality(m2, size, maxD);
    const q3 = measureQuality(m3, size, maxD);
    const t1HeightOk = q1.maxY - q1.minY + 1 >= 9;
    if (q1.ok && q2.ok && q3.ok && t1HeightOk) {
      chosen = candidate;
      maskT1 = m1;
      maskT2 = m2;
      maskT3 = m3;
      break;
    }
  }

  if (!chosen) {
    usedFallback = true;
    const rng = mulberry32(baseHash + 99991);
    chosen = buildProbabilityField(rng, size, 1.4, lockedArchetype);
    maskT1 = buildTierMask(chosen.field, chosen.carve, size, 1);
    maskT2 = buildTierMask(chosen.field, chosen.carve, size, 2);
    maskT3 = buildTierMask(chosen.field, chosen.carve, size, 3);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (maskT1[y][x]) maskT2[y][x] = 1;
        if (maskT2[y][x]) maskT3[y][x] = 1;
      }
    }
  }

  const mask = tier === 1 ? maskT1.map((r) => [...r]) : tier === 2 ? maskT2.map((r) => [...r]) : maskT3.map((r) => [...r]);
  const traits = { ...chosen.traits, rarity: lockedRarity };

  const t2Dna = tier >= 2 ? evoHistory.t2 || null : null;
  const t3Dna = tier === 3 ? evoHistory.t3 || null : null;
  const isPure = Boolean(tier === 3 && t2Dna && t3Dna && t2Dna === t3Dna);
  const activeDnas = [];
  if (tier === 2 && t2Dna) activeDnas.push({ type: t2Dna, maturity: 1, pure: false });
  if (tier === 3) {
    if (t2Dna) activeDnas.push({ type: t2Dna, maturity: 2, pure: isPure });
    if (t3Dna && t3Dna !== t2Dna) activeDnas.push({ type: t3Dna, maturity: 1, pure: false });
  }

  // Structural Protein morph: physically widen torso/shoulders +2 px per side & thicken legs
  const proteinEntry = activeDnas.find((d) => d.type === 'protein');
  if (proteinEntry) {
    const widen = 2;
    const orig = mask.map((r) => [...r]);
    for (let y = Math.floor(size * 0.48); y < size - 4; y++) {
      for (let x = 3; x < size - 3; x++) {
        if (orig[y][x]) {
          for (let dx = 1; dx <= widen; dx++) {
            if (x - dx >= 2 && x < (size >> 1)) mask[y][x - dx] = 1;
            if (x + dx < size - 2 && x >= (size >> 1)) mask[y][x + dx] = 1;
          }
        }
      }
    }
  }

  if (tier === 3 && traits.hasAsymTail) {
    const q0 = measureQuality(mask, size);
    const tailY = Math.min(size - 5, Math.floor((q0.minY + q0.maxY) * 0.62));
    const tailX = traits.asymSide < 0 ? Math.max(2, q0.minX - 1) : Math.min(size - 3, q0.maxX + 1);
    if (mask[tailY][tailX - traits.asymSide] || mask[tailY + 1]?.[tailX - traits.asymSide]) {
      mask[tailY][tailX] = 1;
      if (tailY > 3) mask[tailY - 1][tailX] = 1;
    }
  }

  const q = measureQuality(mask, size);
  const cx = (q.minX + q.maxX) * 0.5;
  const cy = (q.minY + q.maxY) * 0.5;
  const half = size >> 1;

  let maxDist = 1;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (mask[y][x]) {
        const d = Math.hypot(x - cx, y - cy);
        if (d > maxDist) maxDist = d;
      }
    }
  }

  const pixels = Array.from({ length: size }, () => Array(size).fill(PX.EMPTY));
  const { faceY, halfSpan } = findFaceAnchor(mask, size, tier);
  const mouthY = Math.min(size - 5, faceY + 2);

  // 1. Contour-aware pixel shading + rounded belly strictly above leg split
  const bellyTop = mouthY + 2;
  const bellyBottom = Math.max(bellyTop + 1, q.maxY - 5);
  const bellyCy = (bellyTop + bellyBottom) * 0.5;
  const bellyRx = Math.max(2, halfSpan - 2);
  const bellyRy = Math.max(1.5, (bellyBottom - bellyTop) * 0.52);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!mask[y][x]) continue;
      const distNorm = Math.hypot(x - cx, y - cy) / maxDist;
      const emptyAbove = !mask[y - 1]?.[x];
      const emptyBelow = !mask[y + 1]?.[x];

      const inBelly =
        y >= bellyTop &&
        y <= bellyBottom &&
        ((x - (half - 0.5)) / bellyRx) ** 2 + ((y - bellyCy) / bellyRy) ** 2 <= 1;

      const inFaceZone =
        y >= faceY - 2 && y <= mouthY + 1 && Math.abs(x - (half - 0.5)) <= Math.max(3, halfSpan - 1);

      if (distNorm > 0.85 && ((tier > 1 && y < cy - 2) || y > cy + 3)) {
        pixels[y][x] = PX.ACCENT;
      } else if (inBelly) {
        pixels[y][x] = PX.BELLY;
      } else if (inFaceZone) {
        pixels[y][x] = PX.FACE_LIGHT;
      } else if (emptyBelow && y > cy - 2) {
        pixels[y][x] = PX.SHADOW;
      } else if (emptyAbove && y <= cy + 1) {
        pixels[y][x] = PX.LIGHT;
      } else {
        pixels[y][x] = PX.MID;
      }
    }
  }

  // 2. Protected Face Stamp
  const innerGap = halfSpan >= 6 ? 2 : 1;
  const leftEyeX = half - 1 - innerGap;
  const rightEyeX = half + innerGap;

  const stampEye = (ex, ey, isRight) => {
    if (traits.eyeStyle === 'dot') {
      pixels[ey][ex] = PX.EYE_DARK;
    } else if (traits.eyeStyle === 'tall') {
      pixels[ey][ex] = PX.EYE_DARK;
      if (ey - 1 >= 0 && mask[ey - 1][ex]) pixels[ey - 1][ex] = PX.EYE_WHITE;
    } else if (traits.eyeStyle === 'sleepy') {
      pixels[ey][ex] = PX.EYE_DARK;
      const nx = isRight ? ex + 1 : ex - 1;
      if (mask[ey][nx]) pixels[ey][nx] = PX.EYE_DARK;
    } else if (traits.eyeStyle === 'happy') {
      pixels[ey - 1][ex] = PX.EYE_DARK;
      if (mask[ey]?.[ex - 1]) pixels[ey][ex - 1] = PX.EYE_DARK;
      if (mask[ey]?.[ex + 1]) pixels[ey][ex + 1] = PX.EYE_DARK;
    } else if (traits.eyeStyle === 'glossy') {
      const ix = isRight ? ex : ex - 1;
      if (ix >= 2 && ix + 1 < size - 2 && ey - 1 >= 2 && mask[ey][ix] && mask[ey][ix + 1]) {
        pixels[ey - 1][ix] = PX.EYE_WHITE;
        pixels[ey - 1][ix + 1] = PX.EYE_DARK;
        pixels[ey][ix] = PX.EYE_IRIS;
        pixels[ey][ix + 1] = PX.EYE_DARK;
      } else {
        pixels[ey][ex] = PX.EYE_DARK;
      }
    }
  };

  if (traits.eyeStyle === 'cyclops') {
    pixels[faceY - 1][half - 1] = PX.EYE_WHITE;
    pixels[faceY - 1][half] = PX.EYE_DARK;
    pixels[faceY][half - 1] = PX.EYE_IRIS;
    pixels[faceY][half] = PX.EYE_DARK;
  } else {
    stampEye(leftEyeX, faceY, false);
    stampEye(rightEyeX, faceY, true);
  }

  if (traits.mouthStyle === 'beak') {
    pixels[mouthY][half - 1] = PX.ACCENT;
    pixels[mouthY][half] = PX.ACCENT;
  } else if (traits.mouthStyle === 'smile') {
    pixels[mouthY][half - 1] = PX.MOUTH;
    pixels[mouthY][half] = PX.MOUTH;
    if (halfSpan >= 4 && mask[mouthY - 1]?.[half - 2] && mask[mouthY - 1]?.[half + 1]) {
      pixels[mouthY - 1][half - 2] = PX.MOUTH;
      pixels[mouthY - 1][half + 1] = PX.MOUTH;
    }
  } else if (traits.mouthStyle === 'w') {
    if (halfSpan >= 4 && mask[mouthY - 1]?.[half - 2] && mask[mouthY - 1]?.[half + 2]) {
      pixels[mouthY - 1][half - 2] = PX.MOUTH;
      pixels[mouthY][half - 1] = PX.MOUTH;
      pixels[mouthY - 1][half] = PX.MOUTH;
      pixels[mouthY][half + 1] = PX.MOUTH;
      pixels[mouthY - 1][half + 2] = PX.MOUTH;
    } else {
      pixels[mouthY][half - 1] = PX.MOUTH;
      pixels[mouthY][half] = PX.MOUTH;
    }
  } else {
    pixels[mouthY][half - 1] = PX.MOUTH;
  }

  if (traits.hasBlush && traits.eyeStyle !== 'cyclops') {
    const by = faceY + 1;
    const blX = leftEyeX - (traits.eyeStyle === 'glossy' ? 2 : 1);
    const brX = rightEyeX + (traits.eyeStyle === 'glossy' ? 2 : 1);
    if (mask[by]?.[blX] && mask[by]?.[blX - 1]) pixels[by][blX] = PX.BLUSH;
    if (mask[by]?.[brX] && mask[by]?.[brX + 1]) pixels[by][brX] = PX.BLUSH;
  }

  // 3. Distinct, NON-COLLIDING DNA Upgrades + T1 Quirks stamped BEFORE 1-px cardinal outline pass
  const dnaMask = mask.map((r) => [...r]);
  const deferredTech = [];

  const findColTopY = (colX) => {
    for (let y = 1; y < size - 1; y++) {
      if (mask[y][colX]) return y;
    }
    return Math.max(4, q.minY);
  };

  const findRowEdgeX = (rowY, fromLeft) => {
    if (fromLeft) {
      for (let x = 1; x < half; x++) if (mask[rowY][x]) return x;
      return q.minX;
    }
    for (let x = size - 2; x >= half; x--) if (mask[rowY][x]) return x;
    return q.maxX;
  };

  // Subtle T1-visible quirk (keeps same-palette hatchlings distinct on day one)
  if (traits.quirk === 'headTuft') {
    const ty = findColTopY(half) - 1;
    if (ty >= 2) {
      pixels[ty][half] = PX.ACCENT;
      dnaMask[ty][half] = 1;
      if (ty - 1 >= 2) {
        pixels[ty - 1][half - 1] = PX.ACCENT;
        dnaMask[ty - 1][half - 1] = 1;
      }
    }
  } else if (traits.quirk === 'foreheadSpot') {
    const sy = Math.max(3, faceY - 3);
    if (mask[sy]?.[half - 1] && pixels[sy][half - 1] !== PX.EYE_DARK && pixels[sy][half - 1] !== PX.EYE_WHITE) {
      pixels[sy][half - 1] = PX.ACCENT;
      if (mask[sy]?.[half]) pixels[sy][half] = PX.ACCENT;
    }
  } else if (traits.quirk === 'bellyStripe') {
    const by = Math.round(bellyCy);
    for (let bx = half - 2; bx <= half + 1; bx++) {
      if (mask[by]?.[bx] && by > mouthY + 1) pixels[by][bx] = PX.ACCENT;
    }
  }

  const setDnaPx = (px, py, tok) => {
    if (px >= 1 && px < size - 1 && py >= 1 && py < size - 1) {
      pixels[py][px] = tok;
      dnaMask[py][px] = 1;
    }
  };

  for (const { type, maturity, pure } of activeDnas) {
    if (type === 'sugar') {
      // Tall angled 4-5 px twin antennae with 2x2 (T2) -> 3x3 diamond (T3) bulbs + sparks (clears row 0)
      const h = maturity === 2 ? 5 : 4;
      for (const [side, baseAx] of [[-1, half - 3], [1, half + 2]]) {
        const startY = findColTopY(baseAx);
        for (let k = 1; k <= h; k++) {
          const ax = baseAx + (k >= 3 ? side : 0);
          const ay = Math.max(3, startY - k);
          setDnaPx(ax, ay, PX.DNA_SUGAR);
        }
        const tipX = baseAx + side;
        const tipY = Math.max(3, startY - h);
        if (maturity === 2) {
          setDnaPx(tipX, tipY - 1, PX.DNA_SUGAR_GLOW);
          setDnaPx(tipX - 1, tipY, PX.DNA_SUGAR_GLOW);
          setDnaPx(tipX, tipY, PX.DNA_SUGAR_GLOW);
          setDnaPx(tipX + 1, tipY, PX.DNA_SUGAR_GLOW);
          setDnaPx(tipX, tipY + 1, PX.DNA_SUGAR);
        } else {
          setDnaPx(tipX, tipY, PX.DNA_SUGAR_GLOW);
          setDnaPx(tipX + side, tipY, PX.DNA_SUGAR);
          setDnaPx(tipX, tipY - 1, PX.DNA_SUGAR_GLOW);
        }
      }
      if (maturity === 2) {
        deferredTech.push(() => {
          const sx1 = Math.max(1, q.minX - 2);
          const sx2 = Math.min(size - 2, q.maxX + 2);
          const sy = Math.max(3, faceY - 2);
          pixels[sy][sx1] = PX.DNA_SUGAR_GLOW;
          pixels[sy + 2][sx2] = PX.DNA_SUGAR_GLOW;
          if (pure) pixels[Math.max(2, q.minY - 5)][half] = PX.DNA_SUGAR_GLOW;
        });
      }
    } else if (type === 'protein') {
      // Chunky 2-3 px-thick tapered outlined shoulder spikes/pauldrons seated flush on upper shoulders
      const sy = Math.floor(q.minY + (q.maxY - q.minY) * 0.42);
      for (const [side, fromLeft] of [[-1, true], [1, false]]) {
        const edgeX = findRowEdgeX(sy, fromLeft);
        setDnaPx(edgeX + side, sy, PX.DNA_PROTEIN);
        setDnaPx(edgeX + side, sy - 1, PX.DNA_PROTEIN);
        setDnaPx(edgeX + side, sy + 1, PX.DNA_PROTEIN);
        setDnaPx(edgeX + side * 2, sy - 1, PX.DNA_PROTEIN);
        if (maturity === 2) {
          setDnaPx(edgeX + side * 2, sy - 2, PX.DNA_PROTEIN);
          setDnaPx(edgeX + side * 3, sy - 2, PX.DNA_PROTEIN);
        }
      }
      // Compact lowered armored belly band (well below mouth, never reads like a stern mouth)
      const plateY = Math.min(size - 5, mouthY + 3);
      for (let px = half - 2; px <= half + 1; px++) {
        if (mask[plateY][px]) pixels[plateY][px] = PX.DNA_PROTEIN_PLATE;
      }
      if (pure) {
        for (const hx of [Math.max(3, half - 4), Math.min(size - 4, half + 3)]) {
          const hy = findColTopY(hx);
          setDnaPx(hx, hy - 1, PX.DNA_PROTEIN);
          setDnaPx(hx, hy - 2, PX.DNA_PROTEIN);
        }
      }
    } else if (type === 'fresh') {
      // Curved outlined stem rising 4-5 px ABOVE highest head/ear row -> chunky sprout (T2) / bloom crown (T3)
      const crownBaseY = findColTopY(half);
      const peakY = Math.max(4, q.minY - 3);
      for (let y = crownBaseY - 1; y >= peakY; y--) {
        const sx = y <= peakY + 1 ? half + 1 : half;
        setDnaPx(sx, y, PX.DNA_FRESH);
      }
      setDnaPx(half - 1, peakY, PX.DNA_FRESH);
      setDnaPx(half - 2, peakY - 1, PX.DNA_FRESH);
      setDnaPx(half + 2, peakY - 1, PX.DNA_FRESH);
      if (maturity === 2) {
        setDnaPx(half, peakY - 1, PX.DNA_FRESH_BLOOM);
        setDnaPx(half + 1, peakY - 1, PX.DNA_FRESH_BLOOM);
        setDnaPx(half, peakY - 2, pure ? PX.DNA_SUGAR_GLOW : PX.DNA_FRESH_BLOOM);
      }
      // Larger curled outlined leaf tail (3-4 px) on right hip
      const tailY = Math.min(size - 5, q.maxY - 3);
      const hipX = findRowEdgeX(tailY, false);
      setDnaPx(hipX + 1, tailY, PX.DNA_FRESH);
      setDnaPx(hipX + 2, tailY, PX.DNA_FRESH);
      setDnaPx(hipX + 2, tailY - 1, PX.DNA_FRESH);
      setDnaPx(hipX + 3, tailY - 1, PX.DNA_FRESH);
    } else if (type === 'synth') {
      deferredTech.push(() => {
        for (let vx = leftEyeX - 1; vx <= rightEyeX + 1; vx++) {
          if (vx >= 1 && vx < size - 1 && pixels[faceY][vx] !== PX.EYE_WHITE && pixels[faceY][vx] !== PX.EYE_DARK) {
            pixels[faceY][vx] = PX.DNA_SYNTH;
          }
        }
        const ledY = Math.min(size - 5, mouthY + 3);
        if (mask[ledY][half]) pixels[ledY][half] = PX.DNA_SYNTH_LED;

        if (maturity === 2) {
          const dx = Math.min(size - 5, q.maxX + 2);
          const dy = Math.max(3, q.minY);
          for (let oy = 0; oy < 4; oy++) {
            for (let ox = 0; ox < 4; ox++) {
              const border = ox === 0 || ox === 3 || oy === 0 || oy === 3;
              const core = (ox === 1 || ox === 2) && (oy === 1 || oy === 2);
              if (border) pixels[dy + oy][dx + ox] = PX.OUTLINE;
              else if (core) pixels[dy + oy][dx + ox] = ox === 1 && oy === 1 ? PX.DNA_SYNTH_CORE : PX.DNA_SYNTH;
            }
          }
          if (pure) {
            if (mask[ledY]?.[half - 1]) pixels[ledY][half - 1] = PX.DNA_SYNTH_LED;
            pixels[Math.max(2, dy - 1)][Math.min(size - 2, dx + 1)] = PX.DNA_SYNTH_CORE;
          }
        }
      });
    }
  }

  let wingFrames = null;
  if (traits.archetype === 'flyer') {
    const wingBaseY = Math.min(size - 6, mouthY + 1);
    const leftEdge = findRowEdgeX(wingBaseY, true);
    const rightEdge = findRowEdgeX(wingBaseY, false);
    const wingSpan = tier === 1 ? 3 : tier === 2 ? 4 : 5;

    const buildWingPose = (pose) => {
      const fPx = pixels.map((r) => [...r]);
      const fMask = dnaMask.map((r) => [...r]);
      for (let d = 1; d <= wingSpan; d++) {
        const yOff =
          pose === 'up'
            ? -Math.round(d * 0.7)
            : pose === 'down'
              ? Math.round(d * 0.65)
              : 0;
        const thickness = d <= Math.ceil(wingSpan * 0.6) ? 3 : 2;
        for (let t = 0; t < thickness; t++) {
          const wy = clampInt(wingBaseY + yOff + t - 1, 2, size - 3);
          const lx = clampInt(leftEdge - d, 1, half - 1);
          const rx = clampInt(rightEdge + d, half, size - 2);
          const col = t === 0 ? PX.LIGHT : PX.ACCENT;
          fPx[wy][lx] = col;
          fPx[wy][rx] = col;
          fMask[wy][lx] = 1;
          fMask[wy][rx] = 1;
        }
      }
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          if (fMask[y][x]) continue;
          const hasCard =
            fMask[y - 1]?.[x] || fMask[y + 1]?.[x] || fMask[y]?.[x - 1] || fMask[y]?.[x + 1];
          if (hasCard) fPx[y][x] = PX.OUTLINE;
        }
      }
      return fPx;
    };

    wingFrames = {
      up: buildWingPose('up'),
      mid: buildWingPose('mid'),
      down: buildWingPose('down'),
    };
    // Apply deferredTech onto each wing frame as well
    const origPixels = pixels;
    for (const key of ['up', 'mid', 'down']) {
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          origPixels[y][x] = wingFrames[key][y][x];
        }
      }
      for (const fn of deferredTech) fn();
      wingFrames[key] = origPixels.map((r) => [...r]);
    }
  } else {
    // 4. Programmatic 1-px 4-neighbor cardinal outline around body + organic DNA
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (dnaMask[y][x]) continue;
        const hasCard =
          dnaMask[y - 1]?.[x] || dnaMask[y + 1]?.[x] || dnaMask[y]?.[x - 1] || dnaMask[y]?.[x + 1];
        if (hasCard) pixels[y][x] = PX.OUTLINE;
      }
    }
    for (const fn of deferredTech) fn();
  }

  const computePixelBbox = (grid) => {
    let minX = size, maxX = -1, minY = size, maxY = -1;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (grid[y][x] !== PX.EMPTY) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX) {
      return { minX: q.minX, maxX: q.maxX, minY: q.minY, maxY: q.maxY };
    }
    return { minX, maxX, minY, maxY };
  };

  let wingBboxes = null;
  let outerBbox;
  if (wingFrames) {
    wingBboxes = {
      up: computePixelBbox(wingFrames.up),
      mid: computePixelBbox(wingFrames.mid),
      down: computePixelBbox(wingFrames.down),
    };
    outerBbox = {
      minX: Math.min(wingBboxes.up.minX, wingBboxes.mid.minX, wingBboxes.down.minX),
      maxX: Math.max(wingBboxes.up.maxX, wingBboxes.mid.maxX, wingBboxes.down.maxX),
      minY: Math.min(wingBboxes.up.minY, wingBboxes.mid.minY, wingBboxes.down.minY),
      maxY: Math.max(wingBboxes.up.maxY, wingBboxes.mid.maxY, wingBboxes.down.maxY),
    };
  } else {
    outerBbox = computePixelBbox(pixels);
  }

  let animType = 'idle';
  if (activeDnas.length) {
    animType = activeDnas[activeDnas.length - 1].type;
  }

  return {
    barcode: String(barcode),
    size,
    tier,
    evoHistory,
    pixels: wingFrames ? wingFrames.mid : pixels,
    wingFrames,
    wingBboxes,
    outerBbox,
    faceY,
    shadowY: Math.min(size - 2, q.maxY + 2),
    shadowMinX: Math.max(2, q.minX),
    shadowMaxX: Math.min(size - 3, q.maxX),
    animType,
    traits,
    density: Math.round(q.density * 100),
    usedFallback,
    rarity: traits.rarity || 'COMMON',
  };
}
