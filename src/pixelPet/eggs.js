// Unified 12x12 Tapered Pixel-Art Speckled Egg Renderer

export const TAPERED_EGG_MATRIX = [
  '.....##.....',
  '....#FF#....',
  '...#WFFF#...',
  '...#WFFS#...',
  '..#FFFPPS#..',
  '..#FFFPPS#..',
  '.#FBBFFFSS#.',
  '.#FBBFFFSS#.',
  '.#FFFFFSSS#.',
  '..#FFSSSS#..',
  '...#SSSS#...',
  '....####....',
];

function darkenHex(hex, amount = 0.22) {
  const clean = String(hex || '#FFE4A3').replace('#', '');
  if (clean.length !== 6) return '#F2B86B';
  const num = parseInt(clean, 16);
  const r = Math.max(0, Math.round(((num >> 16) & 255) * (1 - amount)));
  const g = Math.max(0, Math.round(((num >> 8) & 255) * (1 - amount)));
  const b = Math.max(0, Math.round((num & 255) * (1 - amount)));
  return `rgb(${r},${g},${b})`;
}

export function renderPixelEgg(ctx, egg, options = {}) {
  const { width = 52, height = 52, tick = 0 } = options;
  const pal = egg?.palette || {
    mid: '#FFE4A3',
    light: '#6ECBF5',
    accent: '#FF85A8',
    outline: '#4A344D',
  };
  const isRare = egg?.rarity === 'RARE' || egg?.rarity === 'ANOMALY';
  const shadowCol = darkenHex(pal.mid, 0.22);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, width, height);

  const px = Math.max(2, Math.floor(Math.min(width, height) / 12));
  const offX = Math.floor((width - px * 12) * 0.5);
  const offY = Math.floor((height - px * 12) * 0.5);

  for (let y = 0; y < TAPERED_EGG_MATRIX.length; y++) {
    const row = TAPERED_EGG_MATRIX[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      if (ch === '#') ctx.fillStyle = pal.outline || '#4A344D';
      else if (ch === 'W') ctx.fillStyle = '#FFFDF9';
      else if (ch === 'S') ctx.fillStyle = shadowCol;
      else if (ch === 'P') ctx.fillStyle = pal.accent || '#FF85A8';
      else if (ch === 'B') ctx.fillStyle = pal.light || '#6ECBF5';
      else ctx.fillStyle = pal.mid || '#FFE4A3';

      ctx.fillRect(offX + x * px, offY + y * px, px, px);
    }
  }

  // Twinkling sparkle pixels for RARE / ANOMALY eggs
  if (isRare) {
    const phase = Math.floor(tick / 18) % 2;
    ctx.fillStyle = phase === 0 ? '#FFE885' : '#FFFDF9';
    ctx.fillRect(offX + 10 * px, offY + 1 * px, px, px);
    ctx.fillRect(offX + 11 * px, offY + 2 * px, px, px);
    ctx.fillStyle = phase === 1 ? '#FFE885' : '#FFFDF9';
    ctx.fillRect(offX + 0 * px, offY + 9 * px, px, px);
    ctx.fillRect(offX + 1 * px, offY + 10 * px, px, px);
  }

  ctx.restore();
}
