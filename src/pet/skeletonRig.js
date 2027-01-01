// Experimental Node/Capsule-Skinning Canvas 2D Renderer
// Supports Pokémon-style structural T1 -> T2 -> T3 evolution + cumulative DNA inheritance.

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function buildCapsulePairPath(n1, n2) {
  const p = new Path2D();
  const dx = n2.x - n1.x;
  const dy = n2.y - n1.y;
  const d = Math.hypot(dx, dy);

  if (d <= Math.abs(n1.r - n2.r) + 0.01) {
    const big = n1.r >= n2.r ? n1 : n2;
    p.arc(big.x, big.y, big.r, 0, Math.PI * 2);
    return p;
  }

  const theta = Math.atan2(dy, dx);
  const alpha = Math.acos(clamp((n1.r - n2.r) / d, -1, 1));
  const a1 = theta + alpha;
  const a2 = theta - alpha;

  p.moveTo(n1.x + n1.r * Math.cos(a1), n1.y + n1.r * Math.sin(a1));
  p.lineTo(n2.x + n2.r * Math.cos(a1), n2.y + n2.r * Math.sin(a1));
  p.arc(n2.x, n2.y, n2.r, a1, a2, true);
  p.lineTo(n1.x + n1.r * Math.cos(a2), n1.y + n1.r * Math.sin(a2));
  p.arc(n1.x, n1.y, n1.r, a2, a1, true);
  p.closePath();
  return p;
}

export function buildCapsuleChainPath(nodes) {
  const combined = new Path2D();
  if (!nodes || nodes.length === 0) return combined;
  if (nodes.length === 1) {
    combined.arc(nodes[0].x, nodes[0].y, nodes[0].r, 0, Math.PI * 2);
    return combined;
  }
  for (let i = 0; i < nodes.length - 1; i++) {
    combined.addPath(buildCapsulePairPath(nodes[i], nodes[i + 1]));
  }
  return combined;
}

function drawSoulful34Eye(ctx, { x, y, r, irisColor, foreshorten = 1, blink = 0 }) {
  ctx.save();
  ctx.translate(x, y);
  const openY = Math.max(0.16, 1 - blink);
  if (openY < 0.25) {
    ctx.strokeStyle = '#07111A';
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.85 * foreshorten, Math.PI * 0.15, Math.PI * 0.85);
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
  ctx.arc(0.4, r * 0.22, r * 0.65, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#050B12';
  ctx.beginPath();
  ctx.arc(0.5, 0, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-r * 0.3, -r * 0.32, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(r * 0.3, r * 0.28, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export const SKEL_TIER_METRICS = {
  1: { label: 'Baby', overall: 0.86, head: 1.14, limb: 0.84 },
  2: { label: 'Teen', overall: 0.98, head: 1.0, limb: 1.0 },
  3: { label: 'Adult', overall: 1.08, head: 0.95, limb: 1.08 },
};

// ---------------------------------------------------------------------------
// CUMULATIVE DNA OVERLAYS (Maturity 1 = newly gained, Maturity 2 = evolved)
// ---------------------------------------------------------------------------
function buildDnaOverlays(sockets, evoHistory = {}, tier = 2, anim = {}, pal) {
  const organicParts = [];
  const techOverlays = [];
  if (tier <= 1) return { organicParts, techOverlays };

  const active = [];
  const t2 = evoHistory?.t2 || null;
  const t3 = evoHistory?.t3 || null;
  const isPure = Boolean(tier === 3 && t2 && t3 && t2 === t3);

  if (tier === 2 && t2) {
    active.push({ type: t2, maturity: 1, pure: false });
  } else if (tier === 3) {
    if (t2) active.push({ type: t2, maturity: 2, pure: isPure });
    if (t3 && t3 !== t2) active.push({ type: t3, maturity: 1, pure: false });
  }

  const time = anim.time || 0;
  const hc = sockets.headCrown;
  const br = sockets.brow;
  const sh = sockets.shoulder;
  const bk = sockets.backRidge;
  const tt = sockets.tailTip;

  for (const { type, maturity, pure } of active) {
    if (type === 'sugar') {
      // Amber glowing antennae (T2) -> taller forked lightning prongs + spark diamond + flank streaks (T3 Sugar+)
      const h = maturity === 2 ? 17 : 10;
      for (const side of [-1, 1]) {
        const tipX = hc.x + side * (maturity === 2 ? 12 : 8);
        const tipY = hc.y - h;
        const stalk = buildCapsuleChainPath([
          { x: hc.x + side * 4, y: hc.y + 2, r: 1.5 },
          { x: tipX, y: tipY, r: 1.2 },
        ]);
        organicParts.push({ path: stalk, role: 'dnaSugar' });
        if (maturity === 2) {
          const fork = buildCapsuleChainPath([
            { x: hc.x + side * 8, y: hc.y - h * 0.55, r: 1.2 },
            { x: hc.x + side * 16, y: hc.y - h * 0.88, r: 0.9 },
          ]);
          organicParts.push({ path: fork, role: 'dnaSugar' });
        }
      }
      techOverlays.push((ctx) => {
        for (const side of [-1, 1]) {
          const bx = hc.x + side * (maturity === 2 ? 12 : 8);
          const by = hc.y - h;
          const r = maturity === 2 ? 3.4 : 2.6;
          const g = ctx.createRadialGradient(bx, by, 0.5, bx, by, r * 3.4);
          g.addColorStop(0, 'rgba(247, 166, 28, 0.85)');
          g.addColorStop(1, 'rgba(247, 166, 28, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(bx, by, r * 3.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFF3B0';
          if (maturity === 2) {
            // Crisp glowing spark diamond at tip
            ctx.beginPath();
            ctx.moveTo(bx, by - 4.8);
            ctx.lineTo(bx + 3.6, by);
            ctx.lineTo(bx, by + 4.8);
            ctx.lineTo(bx - 3.6, by);
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(bx, by, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        if (maturity === 2) {
          // Subtle amber cheek/flank energy streaks
          ctx.strokeStyle = '#FFD166';
          ctx.lineWidth = 1.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sh.x - 6, sh.y + 3);
          ctx.lineTo(sh.x + 2, sh.y + 1);
          ctx.moveTo(sh.x - 5, sh.y + 6.5);
          ctx.lineTo(sh.x + 3, sh.y + 4.5);
          ctx.stroke();
        }
        if (pure) {
          for (let i = 0; i < 4; i++) {
            const a = time * 2.2 + (i / 4) * Math.PI * 2;
            ctx.fillStyle = '#FFD166';
            ctx.beginPath();
            ctx.arc(hc.x + Math.cos(a) * 18, hc.y - 7 + Math.sin(a) * 6, 1.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      });
    } else if (type === 'protein') {
      // Wider outer-temple horns (never over eyes) + crimson shoulder plates & dorsal ridge spikes
      const hScale = sockets.smallHead ? 0.84 : 1.0;
      const hornH = (maturity === 2 ? 12 : 8) * hScale;
      for (const side of [-1, 1]) {
        const horn = buildCapsuleChainPath([
          { x: br.x + side * (9.2 * hScale), y: br.y + 1, r: (maturity === 2 ? 3.0 : 2.4) * hScale },
          { x: br.x + side * (14.2 * hScale), y: br.y - hornH, r: 1.0 },
        ]);
        organicParts.push({ path: horn, role: 'dnaProtein', overlap: true });
      }
      // Shift half of Protein's visual weight onto shoulders & back ridge
      const pauldron = buildCapsuleChainPath([
        { x: sh.x - 5, y: sh.y - 1, r: maturity === 2 ? 5.2 : 3.8 },
        { x: sh.x + 4, y: sh.y + 2, r: maturity === 2 ? 4.4 : 3.2 },
      ]);
      organicParts.push({ path: pauldron, role: 'dnaProtein', overlap: true });
      if (maturity === 2) {
        for (let k = 0; k < (pure ? 3 : 2); k++) {
          const sp = buildCapsuleChainPath([
            { x: bk.x - k * 6, y: bk.y + k * 1.5, r: 2.8 },
            { x: bk.x - k * 6 - 4, y: bk.y + k * 1.5 - 6.5, r: 1.0 },
          ]);
          organicParts.push({ path: sp, role: 'dnaProtein' });
        }
      }
    } else if (type === 'fresh') {
      // Mint leaf sprout / blooming flower crown + bioluminescent runes
      const leaf1 = buildCapsuleChainPath([
        { x: hc.x, y: hc.y + 2, r: 2.2 },
        { x: hc.x - 6, y: hc.y - (maturity === 2 ? 9 : 6), r: 3.4 },
      ]);
      const leaf2 = buildCapsuleChainPath([
        { x: hc.x, y: hc.y + 2, r: 2.2 },
        { x: hc.x + 6, y: hc.y - (maturity === 2 ? 8 : 5), r: 3.0 },
      ]);
      organicParts.push({ path: leaf1, role: 'dnaFresh', overlap: true });
      organicParts.push({ path: leaf2, role: 'dnaFresh', overlap: true });
      if (maturity === 2) {
        const bloom = buildCapsuleChainPath([
          { x: hc.x, y: hc.y - 4, r: pure ? 5.2 : 4.2 },
        ]);
        organicParts.push({ path: bloom, role: 'accent', overlap: true });
        techOverlays.push((ctx) => {
          // Soft bioluminescent flank/shell runes
          ctx.fillStyle = '#2DD4BF';
          ctx.globalAlpha = 0.7;
          ctx.beginPath();
          ctx.arc(sh.x - 2, sh.y + 4, 2.0, 0, Math.PI * 2);
          ctx.arc(sh.x + 3, sh.y + 7, 1.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        });
      }
    } else if (type === 'synth') {
      // T2: Sleek translucent cyan visor arc; T3: Floating orbiting mini-drone + cyber halo arc + geometric tail tip
      techOverlays.push((ctx) => {
        if (maturity === 1) {
          // Translucent cyan visor arc across upper eye line (never covers face)
          ctx.save();
          ctx.strokeStyle = '#38BDF8';
          ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.roundRect(br.x - 4, br.y + 2, 17, 6.5, 3.2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        if (maturity === 2) {
          // Faint glowing segmented cyber halo arc behind crown
          ctx.save();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
          ctx.lineWidth = 2.0;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.arc(hc.x, hc.y - 3, 13, Math.PI * 1.12, Math.PI * 1.88);
          ctx.stroke();
          ctx.setLineDash([]);

          // Floating orbiting mini-drone near upper-right shoulder behind/beside head
          const dx = hc.x + 22 + Math.cos(time * 2.4) * 2.5;
          const dy = hc.y + 6 + Math.sin(time * 3.1) * 3.0;
          ctx.fillStyle = '#0F1B24';
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(dx, dy - 5.5);
          ctx.lineTo(dx + 5.5, dy);
          ctx.lineTo(dx, dy + 5.5);
          ctx.lineTo(dx - 5.5, dy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = pure ? '#F7A61C' : '#A78BFA';
          ctx.beginPath();
          ctx.arc(dx, dy, 2.0, 0, Math.PI * 2);
          ctx.fill();

          // Segmented geometric tail tip node
          ctx.fillStyle = '#A78BFA';
          ctx.strokeStyle = pal.outline;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(tt.x, tt.y, 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      });
    }
  }

  return { organicParts, techOverlays };
}

// ---------------------------------------------------------------------------
// 3 SKELETONS WITH STRUCTURAL T1 -> T2 -> T3 EVOLUTION
// ---------------------------------------------------------------------------
export const SKELETONS = {
  flame_fox: {
    id: 'flame_fox',
    name: 'Pyre-Kit (Ember Habitat)',
    habitatTheme: 'flame_habitat',
    tierPalettes: {
      1: { base: '#F78A74', light: '#FFC1B3', shadow: '#C74938', far: '#9E3224', outline: '#4A120C', accent: '#FFB84D', accentLight: '#FFF3B0', cream: '#FFF4E6', iris: '#FFD166', blush: 'rgba(255,130,160,0.45)' },
      2: { base: '#F05A3E', light: '#FFA270', shadow: '#A8261B', far: '#7D1912', outline: '#3D090D', accent: '#F7A61C', accentLight: '#FFF3B0', cream: '#FFEED6', iris: '#FFC875', blush: 'rgba(255,130,160,0.46)' },
      3: { base: '#E03B24', light: '#FF845C', shadow: '#8F160D', far: '#660D08', outline: '#300506', accent: '#F7A61C', accentLight: '#FFF3B0', cream: '#FFE8C2', iris: '#FFD166', blush: 'rgba(255,120,150,0.46)' },
    },
    buildParts(anim = {}, tier = 2, evoHistory = {}) {
      const pal = this.tierPalettes[tier] || this.tierPalettes[2];
      const m = SKEL_TIER_METRICS[tier] || SKEL_TIER_METRICS[2];
      const sway = Math.sin((anim.time || 0) * 2.4) * 1.8;
      const earSway = Math.sin((anim.time || 0) * 2.0) * 0.9;
      const hasProtein = (tier >= 2 && evoHistory?.t2 === 'protein') || (tier === 3 && evoHistory?.t3 === 'protein');
      const chestBoost = hasProtein ? 1.12 : 1.0;

      const hR = 15.6 * m.head;
      const lS = m.limb;

      const farBackLeg = buildCapsuleChainPath([
        { x: -6, y: 12, r: 4.8 },
        { x: -7, y: 12 + 12 * lS, r: 3.3 },
        { x: -3, y: 13 + 12 * lS, r: 3.8 },
      ]);
      const farFrontLeg = buildCapsuleChainPath([
        { x: 14, y: 10, r: 4.2 },
        { x: 18, y: 10 + 11.5 * lS, r: 3.0 },
        { x: 21, y: 11 + 11.5 * lS, r: 3.6 },
      ]);

      // Structural Tail Evolution: T1 compact bud -> T2 2-tongue flame plume -> T3 3-tongue twin-layered ember tail
      const tail = new Path2D();
      if (tier === 1) {
        tail.moveTo(-14, 14);
        tail.bezierCurveTo(-24, 12 + sway * 0.3, -29, 2 + sway * 0.5, -24, -6 + sway);
        tail.bezierCurveTo(-21, -9 + sway, -18, -6 + sway, -18, 0 + sway * 0.5);
        tail.bezierCurveTo(-17, 6, -15, 9, -12, 9);
        tail.closePath();
      } else if (tier === 2) {
        tail.moveTo(-14, 14);
        tail.bezierCurveTo(-28, 12 + sway * 0.3, -39, -2 + sway * 0.6, -30, -18 + sway);
        tail.bezierCurveTo(-26, -24 + sway, -23, -24 + sway, -22, -16 + sway);
        tail.lineTo(-27, -23 + sway);
        tail.bezierCurveTo(-21, -18 + sway, -18, 0 + sway * 0.3, -12, 8);
        tail.closePath();
      } else {
        // T3: sweeping 3-tongue flame tail
        tail.moveTo(-14, 14);
        tail.bezierCurveTo(-31, 14 + sway * 0.3, -44, -4 + sway * 0.6, -35, -24 + sway);
        tail.lineTo(-28, -17 + sway);
        tail.lineTo(-30, -29 + sway);
        tail.lineTo(-23, -18 + sway);
        tail.lineTo(-21, -26 + sway);
        tail.bezierCurveTo(-18, -12 + sway * 0.5, -16, 4 + sway * 0.3, -12, 8);
        tail.closePath();
      }

      const torso = buildCapsuleChainPath([
        { x: -12, y: 11, r: 12.6 },
        { x: -2, y: 9, r: 11.4 },
        { x: 7, y: 3, r: 11.8 * chestBoost },
        { x: 10, y: -13, r: hR },
      ]);

      const snout = buildCapsuleChainPath([
        { x: 15, y: -8.5, r: 6.8 * m.head },
        { x: 23, y: -8.0, r: 4.8 * m.head },
      ]);

      const earBack = buildCapsuleChainPath([
        { x: 17, y: -13 - hR * 0.62, r: 5.0 },
        { x: 23 + earSway, y: -13 - hR * 0.62 - (tier === 1 ? 10 : tier === 2 ? 14 : 18), r: 1.8 },
      ]);
      const earFront = buildCapsuleChainPath([
        { x: -1, y: -13 - hR * 0.68, r: 6.2 },
        { x: -7 + earSway, y: -13 - hR * 0.68 - (tier === 1 ? 11 : tier === 2 ? 15 : 19), r: 2.2 },
      ]);
      const earTuft = buildCapsuleChainPath([
        { x: -1, y: -13 - hR * 0.72, r: 3.4 },
        { x: -5 + earSway, y: -13 - hR * 0.72 - (tier === 1 ? 7 : 11), r: 1.2 },
      ]);

      const nearBackLeg = buildCapsuleChainPath([
        { x: -14, y: 13, r: 7.2 },
        { x: -15, y: 13 + 13 * lS, r: 4.0 },
        { x: -11, y: 15 + 13 * lS, r: 4.8 },
      ]);
      const nearFrontLeg = buildCapsuleChainPath([
        { x: 4, y: 10, r: 5.4 },
        { x: 6, y: 10 + 13.5 * lS, r: 3.7 },
        { x: 9, y: 11.5 + 13.5 * lS, r: 4.4 },
      ]);

      const sockets = {
        headCrown: { x: 8, y: -13 - hR * 0.9 },
        brow: { x: 10, y: -13 - hR * 0.6 },
        shoulder: { x: 6, y: 2 },
        backRidge: { x: -4, y: 0 },
        tailTip: { x: tier === 3 ? -35 : -30, y: (tier === 3 ? -24 : -18) + sway },
      };
      const dna = buildDnaOverlays(sockets, evoHistory, tier, anim, pal);

      const farParts = [
        { path: farBackLeg, role: 'far' },
        { path: farFrontLeg, role: 'far' },
        { path: earBack, role: 'far' },
      ];
      const baseParts = [
        { path: tail, role: 'flamePlume' },
        { path: torso, role: 'body' },
      ];
      const nearParts = [
        { path: earFront, role: 'body', overlap: true },
        { path: earTuft, role: 'warmCream' },
      ];

      // Tier 2+: Plush cream neck ruff/collar appears
      if (tier >= 2) {
        const chestRuff = buildCapsuleChainPath([
          { x: 2, y: 0, r: 6.8 },
          { x: 10, y: 3, r: 7.8 },
          { x: 16, y: 0, r: 5.6 },
        ]);
        nearParts.push({ path: chestRuff, role: 'cream', overlap: false });
      }
      // Tier 3: 3 tapered jagged flame tongues sweeping smoothly backward across shoulders
      if (tier === 3) {
        const mane = new Path2D();
        mane.moveTo(4, -2);
        mane.bezierCurveTo(-4, -8, -14, -9, -20, -4);
        mane.lineTo(-13, -1);
        mane.lineTo(-22, 3);
        mane.lineTo(-13, 5);
        mane.lineTo(-18, 10);
        mane.bezierCurveTo(-10, 10, -2, 6, 4, 3);
        mane.closePath();
        nearParts.push({ path: mane, role: 'flamePlume', overlap: true });
      }

      nearParts.push(
        { path: snout, role: 'body', overlap: false },
        { path: nearBackLeg, role: 'body', overlap: true },
        { path: nearFrontLeg, role: 'body', overlap: true },
        ...dna.organicParts
      );

      return {
        pal,
        allNodes: [
          { x: -12, y: 11, r: 12.6 }, { x: 7, y: 3, r: 11.8 * chestBoost }, { x: 10, y: -13, r: hR },
        ],
        farParts,
        baseParts,
        nearParts,
        techOverlays: [
          ...dna.techOverlays,
          ...(tier >= 2 ? [(ctx) => {
            // Dark ear tips (T2+)
            ctx.fillStyle = pal.outline;
            ctx.beginPath();
            ctx.arc(-7 + earSway, -13 - hR * 0.68 - (tier === 2 ? 15 : 19), 2.4, 0, Math.PI * 2);
            ctx.fill();
          }] : []),
          ...(tier === 3 ? [(ctx) => {
            // T3 Tiny high forehead diamond blaze (never touches eyes/brows)
            ctx.fillStyle = '#FFF3B0';
            ctx.beginPath();
            ctx.moveTo(13, -26.5);
            ctx.lineTo(15.0, -24.0);
            ctx.lineTo(13, -21.5);
            ctx.lineTo(11.0, -24.0);
            ctx.closePath();
            ctx.fill();
          }] : []),
        ],
        face: {
          nearEye: { x: 9.8, y: -12.5, r: 5.6 },
          farEye: { x: 21.2, y: -13.2, r: 5.2, foreshorten: 0.66 },
          blushes: [{ x: 6.2, y: -6.5 }, { x: 22.2, y: -7.2 }],
          nose: { x: 25.8, y: -9.2 },
          smile: { x: 21.0, y: -5.4 },
        },
      };
    },
  },

  sky_gryph: {
    id: 'sky_gryph',
    name: 'Aero-Chick (Sky Habitat)',
    habitatTheme: 'sky_habitat',
    tierPalettes: {
      1: { base: '#6BC8F5', light: '#B8EAFF', shadow: '#2B89BD', far: '#1E6996', outline: '#123A57', accent: '#FFD166', accentLight: '#FFF6CC', cream: '#EBF8FF', iris: '#8FE0FF', blush: 'rgba(255,130,160,0.45)' },
      2: { base: '#24B0EC', light: '#7AD9FF', shadow: '#0E6694', far: '#0B4E73', outline: '#092B42', accent: '#F7A61C', accentLight: '#FFF3B0', cream: '#DDF5FF', iris: '#7AD9FF', blush: 'rgba(255,130,160,0.46)' },
      3: { base: '#148FD1', light: '#66CFFF', shadow: '#094973', far: '#063354', outline: '#051E33', accent: '#F7A61C', accentLight: '#FFF3B0', cream: '#CCF0FF', iris: '#7AD9FF', blush: 'rgba(255,120,150,0.46)' },
    },
    buildParts(anim = {}, tier = 2, evoHistory = {}) {
      const pal = this.tierPalettes[tier] || this.tierPalettes[2];
      const m = SKEL_TIER_METRICS[tier] || SKEL_TIER_METRICS[2];
      const sway = Math.sin((anim.time || 0) * 2.5) * 1.4;
      const hasProtein = (tier >= 2 && evoHistory?.t2 === 'protein') || (tier === 3 && evoHistory?.t3 === 'protein');
      const chestBoost = hasProtein ? 1.12 : 1.0;

      const lS = m.limb;
      const hR = 15.6 * m.head;
      const wingSpan = tier === 1 ? 0.72 : tier === 2 ? 1.0 : 1.28;

      // Back Wing: T1 compact buds -> T2 4-lobe primary feathers -> T3 broad dual-tone layered wingspan
      const backWingLobe1 = buildCapsuleChainPath([{ x: -2, y: -1, r: 6.0 }, { x: -24 * wingSpan, y: -20 * wingSpan + sway, r: 6.2 }]);
      const backWingLobe2 = buildCapsuleChainPath([{ x: -3, y: 2, r: 6.0 }, { x: -28 * wingSpan, y: -9 * wingSpan + sway * 0.7, r: 5.8 }]);
      const backWingLobe3 = buildCapsuleChainPath([{ x: -3, y: 5, r: 5.6 }, { x: -26 * wingSpan, y: 2 + sway * 0.5, r: 5.2 }]);
      const backWingLobe4 = buildCapsuleChainPath([{ x: -3, y: 7, r: 5.0 }, { x: -20 * wingSpan, y: 10 + sway * 0.3, r: 4.5 }]);

      // Tail: T1 tiny puff -> T2 forked feathers -> T3 long flowing swallowtail plumes
      const fanTail = buildCapsuleChainPath([
        { x: -11, y: 13, r: 5.5 },
        { x: tier === 3 ? -32 : -23, y: (tier === 3 ? 25 : 21) + sway * 0.5, r: tier === 3 ? 4.5 : 6.0 },
      ]);

      const farLeg = buildCapsuleChainPath([
        { x: 7, y: 16, r: 4.8 },
        { x: 9, y: 16 + 10 * lS, r: 2.2 },
        { x: 13, y: 17 + 10 * lS, r: 3.0 },
      ]);

      const torso = buildCapsuleChainPath([
        { x: -3, y: 9, r: 16.8 },
        { x: 2, y: 2, r: 17.2 * chestBoost },
        { x: 5, y: -11, r: hR },
      ]);

      // Crest: T1 tiny bud -> T2 twin crest -> T3 dramatic swept ear-plume crown
      const crest = buildCapsuleChainPath([
        { x: 1, y: -11 - hR * 0.85, r: 4.8 },
        { x: -8, y: -11 - hR * 0.85 - (tier === 1 ? 4 : tier === 2 ? 8 : 13) + sway * 0.4, r: 2.4 },
      ]);

      const beak = new Path2D();
      beak.moveTo(15.5, -10.5);
      beak.quadraticCurveTo(23.5, -9.5, 24.5, -5.0);
      beak.quadraticCurveTo(19.5, -5.0, 15.0, -6.5);
      beak.closePath();

      const nearThigh = buildCapsuleChainPath([
        { x: -2, y: 17, r: 5.8 },
        { x: -2, y: 21, r: 3.8 },
      ]);
      const nearFoot = buildCapsuleChainPath([
        { x: -2, y: 21, r: 2.5 },
        { x: -2, y: 21 + 7 * lS, r: 2.4 },
        { x: 4, y: 22 + 7 * lS, r: 3.3 },
      ]);

      const nearWing = new Path2D();
      nearWing.moveTo(0, 0);
      nearWing.bezierCurveTo(-12, 2, -20, 9, -21, 16);
      nearWing.quadraticCurveTo(-15, 18, -12, 15);
      nearWing.quadraticCurveTo(-9, 18, -6, 14);
      nearWing.bezierCurveTo(-2, 12, 4, 7, 3, 1);
      nearWing.closePath();

      const sockets = {
        headCrown: { x: 4, y: -11 - hR * 0.9 },
        brow: { x: 8, y: -11 - hR * 0.55 },
        shoulder: { x: 5, y: 0 },
        backRidge: { x: -4, y: 2 },
        tailTip: { x: tier === 3 ? -32 : -23, y: (tier === 3 ? 25 : 21) + sway * 0.5 },
        smallHead: true,
      };
      const dna = buildDnaOverlays(sockets, evoHistory, tier, anim, pal);

      const farParts = [
        { path: backWingLobe1, role: 'far' },
        { path: backWingLobe2, role: 'far' },
        ...(tier >= 2 ? [{ path: backWingLobe3, role: 'far' }, { path: backWingLobe4, role: 'far' }] : []),
        { path: fanTail, role: 'far' },
        { path: farLeg, role: 'far' },
      ];
      if (tier === 3) {
        const swallow2 = buildCapsuleChainPath([
          { x: -10, y: 15, r: 4.5 },
          { x: -29, y: 31 + sway * 0.4, r: 3.0 },
        ]);
        farParts.push({ path: swallow2, role: 'accent' });
      }

      const baseParts = [
        { path: crest, role: 'accent' },
        { path: torso, role: 'body' },
        { path: nearFoot, role: 'accent', overlap: true },
        { path: nearThigh, role: 'body', overlap: true },
      ];
      if (tier >= 2) {
        // Chest bib appears at Tier 2+
        const bib = buildCapsuleChainPath([{ x: 6, y: 4, r: 7.5 }, { x: 7, y: 10, r: 6.5 }]);
        baseParts.push({ path: bib, role: 'cream', overlap: false });
      }

      return {
        pal,
        allNodes: [
          { x: -3, y: 9, r: 16.8 }, { x: 2, y: 2, r: 17.2 * chestBoost }, { x: 5, y: -11, r: hR },
        ],
        farParts,
        baseParts,
        nearParts: [
          { path: nearWing, role: 'wingBlue', overlap: true },
          { path: beak, role: 'accent', overlap: true },
          ...dna.organicParts,
        ],
        techOverlays: dna.techOverlays,
        face: {
          nearEye: { x: 5.5, y: -11.5, r: 4.8 },
          farEye: { x: 16.5, y: -12.0, r: 4.6, foreshorten: 0.74 },
          blushes: [{ x: 2.5, y: -5.8 }, { x: 18.2, y: -6.5 }],
        },
      };
    },
  },

  terra_tank: {
    id: 'terra_tank',
    name: 'Moss-Shell (Terra Habitat)',
    habitatTheme: 'terra_habitat',
    tierPalettes: {
      1: { base: '#6FE8C0', light: '#BAFFE8', shadow: '#269C76', far: '#187053', outline: '#0B3B2B', accent: '#FFD166', accentLight: '#FFF6CC', cream: '#FFF6DB', iris: '#A6FFE2', blush: 'rgba(255,130,160,0.42)' },
      2: { base: '#22D39A', light: '#85F7D2', shadow: '#0C7A57', far: '#08523A', outline: '#073325', accent: '#F7A61C', accentLight: '#FFF3B0', cream: '#FFF1C2', iris: '#85F7D2', blush: 'rgba(255,130,160,0.42)' },
      3: { base: '#12B37F', light: '#66F0C4', shadow: '#07593E', far: '#043827', outline: '#042419', accent: '#F7A61C', accentLight: '#FFF3B0', cream: '#FFE8A3', iris: '#85F7D2', blush: 'rgba(255,120,150,0.44)' },
    },
    buildParts(anim = {}, tier = 2, evoHistory = {}) {
      const pal = this.tierPalettes[tier] || this.tierPalettes[2];
      const m = SKEL_TIER_METRICS[tier] || SKEL_TIER_METRICS[2];
      const sway = Math.sin((anim.time || 0) * 2.0) * 1.2;
      const hasProtein = (tier >= 2 && evoHistory?.t2 === 'protein') || (tier === 3 && evoHistory?.t3 === 'protein');
      const lS = m.limb;
      const hR = 12.6 * m.head;

      const farBackLeg = buildCapsuleChainPath([
        { x: -11, y: 15, r: 5.0 },
        { x: -12, y: 15 + 11 * lS, r: 5.4 },
      ]);
      const farFrontLeg = buildCapsuleChainPath([
        { x: 14, y: 15, r: 5.0 },
        { x: 16, y: 15 + 11 * lS, r: 5.4 },
      ]);
      const underbelly = buildCapsuleChainPath([
        { x: -18, y: 16, r: 7.0 },
        { x: 0, y: 17, r: 8.0 },
        { x: 15, y: 16, r: 7.0 },
      ]);
      const stubTail = buildCapsuleChainPath([
        { x: -27, y: 13, r: 4.2 },
        { x: -27 - (tier === 1 ? 5 : tier === 2 ? 8 : 12), y: 15 + sway * 0.4, r: tier === 3 ? 3.2 : 2.4 },
      ]);
      const dome = buildCapsuleChainPath([
        { x: -20, y: 9, r: 11.8 },
        { x: -7, y: 0, r: 16.5 * (hasProtein ? 1.06 : 1.0) },
        { x: 7, y: 1, r: 16.5 * (hasProtein ? 1.06 : 1.0) },
        { x: 19, y: 9, r: 11.8 },
      ]);
      const shellLip = buildCapsuleChainPath([
        { x: -24, y: 13, r: tier >= 2 ? 4.4 : 3.6 },
        { x: -8, y: 15, r: tier >= 2 ? 4.8 : 4.0 },
        { x: 8, y: 15, r: tier >= 2 ? 4.8 : 4.0 },
        { x: 22, y: 13, r: tier >= 2 ? 4.4 : 3.6 },
      ]);
      const head = buildCapsuleChainPath([
        { x: 20, y: 7, r: 8.5 },
        { x: 28, y: 2, r: hR },
      ]);
      const nearBackLeg = buildCapsuleChainPath([
        { x: -19, y: 15, r: 5.8 },
        { x: -21, y: 15 + 13 * lS, r: 6.8 },
      ]);
      const nearFrontLeg = buildCapsuleChainPath([
        { x: 6, y: 16, r: 5.8 },
        { x: 8, y: 16 + 13 * lS, r: 6.8 },
      ]);

      const sockets = {
        headCrown: { x: 23, y: 2 - hR * 0.92 },
        brow: { x: 27, y: 2 - hR * 0.55 },
        shoulder: { x: 18, y: 8 },
        backRidge: { x: 0, y: -12 },
        tailTip: { x: -27 - (tier === 3 ? 12 : 8), y: 15 + sway * 0.4 },
        smallHead: true,
      };
      const dna = buildDnaOverlays(sockets, evoHistory, tier, anim, pal);

      const baseParts = [
        { path: dome, role: 'body', isDome: true, tier },
        { path: shellLip, role: 'cream', overlap: true },
      ];
      if (tier === 3) {
        // Fortress-tiered carapace raised faceted spine ridge
        const ridge = buildCapsuleChainPath([
          { x: -12, y: -12, r: 4.5 },
          { x: 0, y: -15, r: 5.2 },
          { x: 11, y: -11, r: 4.2 },
        ]);
        baseParts.push({ path: ridge, role: 'accent', overlap: true, isRidge: true });
      }

      return {
        pal,
        allNodes: [
          { x: -20, y: 9, r: 11.8 }, { x: -7, y: 0, r: 16.5 },
          { x: 7, y: 1, r: 16.5 }, { x: 28, y: 2, r: hR },
        ],
        farParts: [
          { path: farBackLeg, role: 'farDeep' },
          { path: farFrontLeg, role: 'farDeep' },
          { path: underbelly, role: 'far' },
          ...(tier >= 2 ? [{ path: stubTail, role: 'body' }] : []),
        ],
        baseParts,
        nearParts: [
          { path: head, role: 'body', overlap: true },
          { path: nearBackLeg, role: 'body', overlap: true, toeNotch: { x: -21, y: 18 + 13 * lS } },
          { path: nearFrontLeg, role: 'body', overlap: true, toeNotch: { x: 8, y: 18 + 13 * lS } },
          ...dna.organicParts,
        ],
        techOverlays: dna.techOverlays,
        face: {
          nearEye: { x: 27.5, y: 0.5, r: 4.3 },
          farEye: { x: 37.5, y: -0.2, r: 4.1, foreshorten: 0.62 },
          blushes: [{ x: 24.5, y: 5.2 }, { x: 38.2, y: 4.4 }],
          smile: { x: 34.5, y: 6.0 },
        },
      };
    },
  },
};

export function renderSkeleton(ctx, skelId, options = {}) {
  const {
    cx = 100,
    cy = 100,
    scale = 1.6,
    tier = 2,
    evoHistory = {},
    silhouetteOnly = false,
    debugGrid = false,
    time = 0,
    blink = 0,
  } = options;

  const skel = SKELETONS[skelId];
  if (!skel) return;
  const m = SKEL_TIER_METRICS[tier] || SKEL_TIER_METRICS[2];
  const built = skel.buildParts({ time }, tier, evoHistory);
  const pal = built.pal;
  const allOrdered = [...built.farParts, ...built.baseParts, ...built.nearParts];

  const breath = Math.sin(time * 2.2) * 0.025;
  const effScale = scale * m.overall;
  const sx = effScale * (1 - breath * 0.6);
  const sy = effScale * (1 + breath);
  const bottomY = 30;

  ctx.save();
  ctx.translate(cx, cy + bottomY * effScale);
  ctx.scale(silhouetteOnly ? effScale : sx, silhouetteOnly ? effScale : sy);
  ctx.translate(0, -bottomY);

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

  // PASS 1: Hue-shifted dark outer silhouette contour (constant visual thickness)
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
      // Crisp faceted armor bevel lines on terra_tank T3 ridge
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
    const blushes = f.blushes || [];
    for (const b of blushes) {
      const bg = ctx.createRadialGradient(b.x, b.y, 0.4, b.x, b.y, 4.0);
      bg.addColorStop(0, pal.blush);
      bg.addColorStop(1, 'rgba(255,130,160,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, 4.0, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (f.farEye) {
      drawSoulful34Eye(ctx, { ...f.farEye, irisColor: pal.iris, foreshorten: f.farEye.foreshorten || 0.66, blink });
    }
    if (f.nearEye) {
      drawSoulful34Eye(ctx, { ...f.nearEye, irisColor: pal.iris, foreshorten: 1, blink });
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
      ctx.arc(f.smile.x, f.smile.y, 2.6, 0.15, Math.PI - 0.15);
      ctx.stroke();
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
