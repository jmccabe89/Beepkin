// Capsule-skinning geometry helpers, tier metrics, and cumulative DNA overlays.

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

export const SKEL_TIER_METRICS = {
  1: { label: 'Baby', overall: 0.86, head: 1.14, limb: 0.84 },
  2: { label: 'Teen', overall: 0.98, head: 1.0, limb: 1.0 },
  3: { label: 'Adult', overall: 1.08, head: 0.95, limb: 1.08 },
};

// Cumulative DNA Overlays: maturity 1 = newly gained, maturity 2 = carried & evolved from T2
export function buildDnaOverlays(sockets, evoHistory = {}, tier = 2, anim = {}, pal) {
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
          // Energy streaks positioned on flank/upper shell rim (never cheek whiskers)
          const sx = sockets.sparkOrigin ? sockets.sparkOrigin.x : sh.x - 4;
          const sy = sockets.sparkOrigin ? sockets.sparkOrigin.y : sh.y + 3;
          ctx.strokeStyle = '#FFD166';
          ctx.lineWidth = 1.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sx - 5, sy);
          ctx.lineTo(sx + 3, sy - 2);
          ctx.moveTo(sx - 4, sy + 3.5);
          ctx.lineTo(sx + 4, sy + 1.5);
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
      // Wider outer-temple horns + sleek tapered crimson shoulder spike/pauldron tucked back
      const hScale = sockets.smallHead ? 0.84 : 1.0;
      const wideBoost = sockets.wideHorns ? 2.5 : 0;
      const hornH = (maturity === 2 ? 12 : 8) * hScale;
      for (const side of [-1, 1]) {
        const horn = buildCapsuleChainPath([
          { x: br.x + side * (9.2 * hScale + wideBoost), y: br.y + 1, r: (maturity === 2 ? 3.0 : 2.4) * hScale },
          { x: br.x + side * (14.2 * hScale + wideBoost), y: br.y - hornH, r: 1.0 },
        ]);
        organicParts.push({ path: horn, role: 'dnaProtein', overlap: true });
      }
      // Sleek tapered shoulder spike/pauldron plate tucked back onto shoulder/back edge
      const px = sh.x - 6;
      const py = sh.y - 2;
      const pLen = maturity === 2 ? 13 : 9;
      const pauldron = new Path2D();
      pauldron.moveTo(px + 4, py - 2);
      pauldron.quadraticCurveTo(px - pLen * 0.4, py - 7, px - pLen, py - 3);
      pauldron.quadraticCurveTo(px - pLen * 0.4, py + 4, px + 3, py + 4);
      pauldron.closePath();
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
        const bloom = buildCapsuleChainPath([{ x: hc.x, y: hc.y - 4, r: pure ? 5.2 : 4.2 }]);
        organicParts.push({ path: bloom, role: 'accent', overlap: true });
        techOverlays.push((ctx) => {
          ctx.fillStyle = '#2DD4BF';
          ctx.globalAlpha = 0.7;
          ctx.beginPath();
          ctx.arc(sh.x - 6, sh.y + 4, 2.0, 0, Math.PI * 2);
          ctx.arc(sh.x - 1, sh.y + 7, 1.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        });
      }
    } else if (type === 'synth') {
      // T2 (m=1): Thin translucent cyan visor arc with diagonal white glare tick
      // T3 (m=2): Orbiting diamond mini-drone + segmented cyber halo arc + geometric tail tip
      techOverlays.push((ctx) => {
        if (maturity === 1 || pure) {
          ctx.save();
          ctx.strokeStyle = '#38BDF8';
          ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.roundRect(br.x - 4, br.y + 2, 17, 6.2, 3.1);
          ctx.fill();
          ctx.stroke();
          // Tiny diagonal white glare tick
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
          ctx.lineWidth = 1.1;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(br.x - 1, br.y + 6.5);
          ctx.lineTo(br.x + 2, br.y + 3.5);
          ctx.stroke();
          ctx.restore();
        }

        if (maturity === 2) {
          ctx.save();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
          ctx.lineWidth = 1.9;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.arc(hc.x, hc.y - 4, 13.5, Math.PI * 1.12, Math.PI * 1.88);
          ctx.stroke();
          ctx.setLineDash([]);

          // Orbiting mini-drone near upper-right shoulder behind/beside head
          const dx = hc.x + 25 + Math.cos(time * 2.4) * 2.2;
          const dy = hc.y + 5 + Math.sin(time * 3.1) * 2.8;
          ctx.fillStyle = '#0F1B24';
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(dx, dy - 5.2);
          ctx.lineTo(dx + 5.2, dy);
          ctx.lineTo(dx, dy + 5.2);
          ctx.lineTo(dx - 5.2, dy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = pure ? '#F7A61C' : '#A78BFA';
          ctx.beginPath();
          ctx.arc(dx, dy, 2.0, 0, Math.PI * 2);
          ctx.fill();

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
