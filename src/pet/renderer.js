import { DISH_PROPS } from './parts.js';
import { SKEL_TIER_METRICS } from './evolution.js';
import { SKELETONS } from './skeletons.js';

export const RING_THEMES = {
  cyan_lab: { id: 'cyan_lab', name: 'Cyan Lab', primary: '#24B0EC', secondary: '#0F6B94' },
  amber_pulse: { id: 'amber_pulse', name: 'Amber Pulse', primary: '#F7A61C', secondary: '#9E5808' },
  crimson_alert: { id: 'crimson_alert', name: 'Crimson Core', primary: '#E0242A', secondary: '#7D1014' },
  violet_prism: { id: 'violet_prism', name: 'Violet Prism', primary: '#9764FF', secondary: '#4A2696' },
  flame_habitat: { id: 'flame_habitat', name: 'Ember Chamber', primary: '#F78B2D', secondary: '#E03B42', moteMode: 'rise', moteColor: '#FFD166' },
  sky_habitat: { id: 'sky_habitat', name: 'Aero Chamber', primary: '#6EB5FF', secondary: '#818CF8', moteMode: 'drift', moteColor: '#C7E2FF' },
  terra_habitat: { id: 'terra_habitat', name: 'Terra Chamber', primary: '#22D39A', secondary: '#0C7A57', moteMode: 'float', moteColor: '#B8FFE5' },
};

function drawSoulful34Eye(ctx, { x, y, r, irisColor, foreshorten = 1, blink = 0, lookX = 0, lookY = 0, mood = 'idle' }) {
  ctx.save();
  ctx.translate(x + lookX * 1.1, y + lookY * 0.9);
  const openY = mood === 'happy' ? 0.2 : mood === 'sleepy' ? 0.22 : Math.max(0.16, 1 - blink);
  if (openY < 0.25) {
    ctx.strokeStyle = '#07111A';
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (mood === 'happy') {
      ctx.arc(0, 1.2, r * 0.85 * foreshorten, Math.PI * 1.15, Math.PI * 1.85);
    } else {
      ctx.arc(0, 0, r * 0.85 * foreshorten, Math.PI * 0.15, Math.PI * 0.85);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }
  ctx.scale(foreshorten, openY);
  ctx.fillStyle = '#07111A';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = irisColor;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(0.4 + lookX * 0.6, r * 0.22 + lookY * 0.5, r * 0.65, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#050B12';
  ctx.beginPath();
  ctx.arc(0.5 + lookX * 0.8, lookY * 0.7, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-r * 0.3 + lookX * 0.4, -r * 0.32 + lookY * 0.4, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(r * 0.3 + lookX * 0.3, r * 0.28 + lookY * 0.3, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawDishChamber(ctx, cx, cy, radius, options = {}) {
  const {
    time = 0,
    themeId = 'cyan_lab',
    cryoSleep = false,
    placedProps = [],
    motes = [],
    evoFlash = 0,
  } = options;

  const theme = RING_THEMES[themeId] || RING_THEMES.cyan_lab;
  const ringColor = cryoSleep ? '#475569' : theme.primary;

  ctx.save();
  // Soft radial backlight glow behind the pet
  const bgGrad = ctx.createRadialGradient(cx, cy, radius * 0.08, cx, cy, radius * 1.18);
  bgGrad.addColorStop(0, cryoSleep ? 'rgba(71, 85, 105, 0.24)' : 'rgba(36, 176, 236, 0.28)');
  bgGrad.addColorStop(0.5, cryoSleep ? 'rgba(15, 27, 36, 0.45)' : 'rgba(20, 62, 88, 0.38)');
  bgGrad.addColorStop(1, 'rgba(9, 17, 22, 0)');
  ctx.fillStyle = bgGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.18, 0, Math.PI * 2);
  ctx.fill();

  // Translucent 3D glass sphere interior
  const glassGrad = ctx.createRadialGradient(cx - radius * 0.25, cy - radius * 0.25, radius * 0.1, cx, cy, radius);
  glassGrad.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
  glassGrad.addColorStop(0.7, 'rgba(15, 27, 36, 0.18)');
  glassGrad.addColorStop(1, cryoSleep ? 'rgba(148, 163, 184, 0.18)' : 'rgba(36, 176, 236, 0.26)');
  ctx.fillStyle = glassGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  // Softened multi-pass glowing concentric glass rings
  ctx.save();
  ctx.shadowColor = ringColor;
  ctx.shadowBlur = cryoSleep ? 4 : 12;
  ctx.strokeStyle = ringColor;
  ctx.globalAlpha = cryoSleep ? 0.3 : 0.72;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = ringColor;
  ctx.globalAlpha = cryoSleep ? 0.15 : 0.34;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.89, 0, Math.PI * 2);
  ctx.stroke();

  // Curved frosted glass reflection arcs wrapping over the edges
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineCap = 'round';
  ctx.globalAlpha = cryoSleep ? 0.12 : 0.34;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.82, Math.PI * 1.1, Math.PI * 1.42);
  ctx.stroke();
  ctx.globalAlpha = cryoSleep ? 0.08 : 0.2;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.85, Math.PI * 0.12, Math.PI * 0.35);
  ctx.stroke();

  // Dish floor ellipse
  ctx.globalAlpha = cryoSleep ? 0.2 : 0.35;
  ctx.fillStyle = '#060B0F';
  ctx.beginPath();
  ctx.ellipse(cx, cy + radius * 0.42, radius * 0.52, radius * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Ambient habitat motes
  for (const m of motes) {
    let mx;
    let my;
    if (theme.moteMode === 'rise') {
      const prog = (time * m.speed * 0.6 + m.phase * 0.2) % 1;
      mx = cx + Math.sin(m.angle + time * 1.4) * (radius * m.dist * 0.75);
      my = cy + radius * 0.55 - prog * radius * 1.15;
    } else if (theme.moteMode === 'drift') {
      const prog = (time * m.speed * 0.5 + m.phase * 0.25) % 1;
      mx = cx - radius * 0.65 + prog * radius * 1.3;
      my = cy + Math.sin(m.phase + time * 1.5) * (radius * m.dist * 0.6);
    } else {
      mx = cx + Math.cos(m.angle + time * m.speed) * (radius * m.dist);
      my = cy + Math.sin(m.angle * 1.3 + time * m.speed * 0.8) * (radius * m.dist * 0.75);
    }
    ctx.fillStyle = cryoSleep ? '#94A3B8' : theme.moteColor || theme.primary;
    ctx.globalAlpha = (0.28 + 0.35 * Math.sin(time * 2 + m.phase)) * (cryoSleep ? 0.5 : 1);
    ctx.beginPath();
    ctx.arc(mx, my, m.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Placed interactive props inside the dish
  const propOffsets = [
    { x: radius * 0.68, y: radius * 0.36 },
    { x: -radius * 0.68, y: radius * 0.36 },
  ];
  placedProps.slice(0, 2).forEach((propId, idx) => {
    const prop = DISH_PROPS[propId];
    if (!prop) return;
    const pos = propOffsets[idx];
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.translate(cx + pos.x, cy + pos.y);
    ctx.scale((radius / 115) * 0.84, (radius / 115) * 0.84);
    prop.draw(ctx, time + idx * 1.7);
    ctx.restore();
  });

  if (evoFlash > 0) {
    ctx.strokeStyle = '#FFFFFF';
    ctx.globalAlpha = evoFlash;
    ctx.lineWidth = 4 * evoFlash;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * (1.15 - evoFlash * 0.55), 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawCreature(ctx, specimen, anim = {}, options = {}) {
  const {
    cx = 0,
    cy = 0,
    scale = 1,
    debugGrid = false,
  } = options;

  const skelId = specimen.archetype || specimen.body || 'flame_fox';
  const skel = SKELETONS[skelId] || SKELETONS.flame_fox;
  const tier = Math.max(1, Math.min(3, specimen.tier || 1));
  const evoHistory = specimen.evoHistory || {};
  const m = SKEL_TIER_METRICS[tier] || SKEL_TIER_METRICS[2];

  const {
    time = 0,
    bobY = 0,
    squashX = 1,
    squashY = 1,
    tilt = 0,
    headLag = 0,
    tailLag = 0,
    blink = 0,
    lookX = 0,
    lookY = 0,
    mood = 'idle',
    cryoSleep = false,
  } = anim;

  const built = skel.buildParts({ time: cryoSleep ? 0 : time, headLag, tailLag }, tier, evoHistory);
  const pal = built.pal;
  const allOrdered = [...built.farParts, ...built.baseParts, ...built.nearParts];

  const breath = cryoSleep ? Math.sin(time * 0.9) * 0.015 : Math.sin(time * 2.2) * 0.025;
  const effScale = scale * m.overall;
  const sx = effScale * squashX * (1 - breath * 0.6) * (cryoSleep ? 1.06 : 1);
  const sy = effScale * squashY * (1 + breath) * (cryoSleep ? 0.85 : 1);
  const bottomY = 30;

  ctx.save();
  ctx.translate(cx, cy + bobY + bottomY * effScale);
  ctx.scale(sx, sy);
  ctx.rotate(tilt);
  ctx.translate(0, -bottomY);
  if (cryoSleep) ctx.globalAlpha = 0.78;

  if (debugGrid) {
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 0.6 / m.overall;
    for (let g = -50; g <= 50; g += 10) {
      ctx.beginPath();
      ctx.moveTo(g, -50);
      ctx.lineTo(g, 50);
      ctx.moveTo(-50, g);
      ctx.lineTo(50, g);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Soft elliptical ground shadow directly underneath feet
  ctx.save();
  const sg = ctx.createRadialGradient(0, 32, 2, 0, 32, 28);
  sg.addColorStop(0, 'rgba(4, 10, 16, 0.48)');
  sg.addColorStop(1, 'rgba(4, 10, 16, 0)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.ellipse(0, 32, 28, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // PASS 1: Hue-shifted dark outer silhouette contour
  const outlineW = 3.4 / m.overall;
  ctx.strokeStyle = pal.outline;
  ctx.fillStyle = pal.outline;
  ctx.lineWidth = outlineW;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const item of allOrdered) {
    ctx.stroke(item.path);
    ctx.fill(item.path);
  }

  // PASS 2: Inner midtones + cel shadow crescent + top-left rim + overlap ink
  for (const item of allOrdered) {
    const fillBase =
      item.role === 'farDeep' ? '#053B29' :
      item.role === 'far' ? pal.far :
      item.role === 'wingBlue' ? '#1B8EC2' :
      item.role === 'warmCream' ? '#F7D9B4' :
      item.role === 'cream' ? pal.cream :
      item.role === 'dnaSugar' ? '#F7A61C' :
      item.role === 'dnaProtein' ? '#E0242A' :
      item.role === 'dnaFresh' ? '#2DD4BF' :
      item.role === 'accent' ? pal.accent : pal.base;
    const fillLight =
      item.role === 'accent' || item.role === 'dnaSugar' ? pal.accentLight :
      item.role === 'wingBlue' ? '#7AD9FF' :
      item.role === 'dnaProtein' ? '#FF858A' :
      item.role === 'dnaFresh' ? '#A6FFE2' :
      item.role === 'warmCream' ? '#FFEED6' :
      item.role === 'cream' ? '#FFFFFF' : pal.light;
    const fillShadow =
      item.role === 'farDeep' || item.role === 'far' ? pal.outline :
      item.role === 'wingBlue' ? '#0D567D' :
      item.role === 'dnaSugar' ? '#B5630A' :
      item.role === 'dnaProtein' ? '#8A1118' :
      item.role === 'dnaFresh' ? '#0C7A57' :
      item.role === 'warmCream' ? '#D6A97A' :
      item.role === 'cream' ? '#D6C4A3' : pal.shadow;

    if (item.overlap) {
      ctx.save();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = outlineW * 0.5;
      ctx.lineJoin = 'round';
      ctx.stroke(item.path);
      ctx.restore();
    }

    ctx.save();
    if (item.role === 'flamePlume') {
      const fGrad = ctx.createLinearGradient(-14, 14, -34, -24);
      fGrad.addColorStop(0, pal.base);
      fGrad.addColorStop(0.55, '#F78B2D');
      fGrad.addColorStop(1, '#FFD166');
      ctx.fillStyle = fGrad;
      ctx.fill(item.path);
      ctx.restore();
      continue;
    }
    ctx.fillStyle = fillShadow;
    ctx.fill(item.path);
    ctx.clip(item.path);

    ctx.save();
    ctx.translate(-2.4, -2.8);
    ctx.fillStyle = fillBase;
    ctx.fill(item.path);
    ctx.restore();

    if (item.isDome && tier >= 2) {
      ctx.strokeStyle = pal.outline;
      ctx.globalAlpha = tier === 3 ? 0.38 : 0.28;
      ctx.lineWidth = (tier === 3 ? 1.5 : 1.2) / m.overall;
      for (const [sx0, sy0, sr] of [[-12, 4, 6], [0, -1, 7], [12, 4, 6], [-5, 10, 5], [7, 10, 5]]) {
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          const px = sx0 + Math.cos(a) * sr;
          const py = sy0 + Math.sin(a) * sr * 0.75;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    if (item.isRidge) {
      ctx.strokeStyle = pal.outline;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.3 / m.overall;
      ctx.beginPath();
      ctx.moveTo(-14, -12);
      ctx.lineTo(0, -16);
      ctx.lineTo(13, -11);
      ctx.moveTo(-5, -18);
      ctx.lineTo(-5, -10);
      ctx.moveTo(5, -18);
      ctx.lineTo(5, -10);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    if (item.role !== 'far' && item.role !== 'farDeep') {
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.translate(-1.5, -2.0);
      ctx.fillStyle = fillLight;
      ctx.fill(item.path);
      ctx.restore();
    }
    ctx.restore();

    if (item.toeNotch) {
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.2 / m.overall;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(item.toeNotch.x - 2, item.toeNotch.y);
      ctx.lineTo(item.toeNotch.x - 2, item.toeNotch.y + 3);
      ctx.moveTo(item.toeNotch.x + 2, item.toeNotch.y);
      ctx.lineTo(item.toeNotch.x + 2, item.toeNotch.y + 3);
      ctx.stroke();
    }
  }

  // PASS 3: Face + Tech/Glow DNA Overlays
  if (built.face) {
    const f = built.face;
    const effMood = cryoSleep ? 'sleepy' : mood;
    for (const b of f.blushes || []) {
      const bg = ctx.createRadialGradient(b.x, b.y, 0.4, b.x, b.y, 4.0);
      bg.addColorStop(0, pal.blush);
      bg.addColorStop(1, 'rgba(255,130,160,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, 4.0, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (f.farEye) {
      drawSoulful34Eye(ctx, { ...f.farEye, irisColor: pal.iris, foreshorten: f.farEye.foreshorten || 0.66, blink, lookX, lookY, mood: effMood });
    }
    if (f.nearEye) {
      drawSoulful34Eye(ctx, { ...f.nearEye, irisColor: pal.iris, foreshorten: 1, blink, lookX, lookY, mood: effMood });
    }
    if (f.nose) {
      ctx.fillStyle = pal.outline;
      ctx.beginPath();
      ctx.ellipse(f.nose.x, f.nose.y, 1.8, 1.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (f.smile) {
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.5 / m.overall;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (effMood === 'surprised') {
        ctx.fillStyle = pal.outline;
        ctx.arc(f.smile.x, f.smile.y + 1, 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.arc(f.smile.x, f.smile.y, 2.6, 0.15, Math.PI - 0.15);
        ctx.stroke();
      }
    }
  }

  for (const fn of built.techOverlays) {
    fn(ctx);
  }

  if (debugGrid) {
    ctx.save();
    ctx.strokeStyle = '#F7A61C';
    ctx.lineWidth = 0.8 / m.overall;
    for (const n of built.allNodes) {
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}
