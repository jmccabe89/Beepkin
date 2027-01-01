import { SKELETONS } from './pet/skeletons.js';
import { drawDishChamber, drawCreature } from './pet/renderer.js';
import { createRigState, stepRigState, spawnParticles } from './pet/rig.js';

const skelGrid = document.getElementById('skel-grid');
let skelDebugGrid = false;
let currentMood = 'idle';
const evoHistory = { t2: 'fresh', t3: 'protein' };
const skelCards = [];

function formatDnaTag(tier) {
  if (tier === 1) return 'T1: Base Baby';
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  if (tier === 2) {
    return evoHistory.t2 ? `T2: ${cap(evoHistory.t2)}` : 'T2: Pure Base';
  }
  const { t2, t3 } = evoHistory;
  if (t2 && t3 && t2 === t3) return `T3: ${cap(t2)}+ (Pure Resonance)`;
  if (t2 && t3) return `T3: ${cap(t2)}+ → ${cap(t3)}`;
  if (t2) return `T3: ${cap(t2)}+ (Carried)`;
  if (t3) return `T3: ${cap(t3)}`;
  return 'T3: Pure Base';
}

function updateDnaPills() {
  for (const card of skelCards) {
    card.pillEl.textContent = formatDnaTag(card.tier);
  }
}

function mountSkeletonPanel() {
  skelGrid.innerHTML = '';
  skelCards.length = 0;
  for (const skel of Object.values(SKELETONS)) {
    const strip = document.createElement('div');
    strip.className = 'skel-strip';

    for (const tier of [1, 2, 3]) {
      const stage = document.createElement('div');
      stage.className = 'skel-stage';
      const canvas = document.createElement('canvas');
      const label = document.createElement('div');
      label.className = 'skel-label';
      const stageName = tier === 1 ? 'Baby' : tier === 2 ? 'Teen' : 'Adult';
      label.innerHTML = `<strong>${skel.id}</strong> · T${tier} ${stageName}`;
      const pill = document.createElement('div');
      pill.className = 'dna-pill';

      const card = {
        id: skel.id,
        tier,
        theme: skel.habitatTheme,
        canvas,
        ctx: canvas.getContext('2d'),
        pillEl: pill,
        state: createRigState(),
        motes: Array.from({ length: 12 }, (_, k) => ({
          angle: (k / 12) * Math.PI * 2,
          dist: 0.42 + (k % 4) * 0.13,
          speed: 0.22 + (k % 3) * 0.09,
          size: 1.4 + (k % 2) * 0.7,
          phase: k,
        })),
      };

      canvas.addEventListener('pointerdown', () => {
        card.state.squashVel = 3.0;
        card.state.hopVel = -70;
        card.state.mood = 'surprised';
        card.state.moodTimer = 0.85;
        spawnParticles(card.state, 0, -10, '#24B0EC', 6);
      });

      stage.appendChild(canvas);
      stage.appendChild(label);
      stage.appendChild(pill);
      strip.appendChild(stage);
      skelCards.push(card);
    }
    skelGrid.appendChild(strip);
  }
  updateDnaPills();
}

mountSkeletonPanel();

document.querySelectorAll('[data-t2-dna]').forEach((btn) => {
  btn.addEventListener('click', () => {
    evoHistory.t2 = btn.dataset.t2Dna || null;
    document.querySelectorAll('[data-t2-dna]').forEach((b) => b.classList.toggle('active', b === btn));
    updateDnaPills();
  });
});

document.querySelectorAll('[data-t3-dna]').forEach((btn) => {
  btn.addEventListener('click', () => {
    evoHistory.t3 = btn.dataset.t3Dna || null;
    document.querySelectorAll('[data-t3-dna]').forEach((b) => b.classList.toggle('active', b === btn));
    updateDnaPills();
  });
});

document.getElementById('btn-random-path').addEventListener('click', () => {
  const pool = ['sugar', 'protein', 'fresh', 'synth'];
  evoHistory.t2 = pool[Math.floor(Math.random() * pool.length)];
  evoHistory.t3 = pool[Math.floor(Math.random() * pool.length)];
  document.querySelectorAll('[data-t2-dna]').forEach((b) => b.classList.toggle('active', b.dataset.t2Dna === evoHistory.t2));
  document.querySelectorAll('[data-t3-dna]').forEach((b) => b.classList.toggle('active', b.dataset.t3Dna === evoHistory.t3));
  updateDnaPills();
});

document.getElementById('btn-skel-debug').addEventListener('click', (e) => {
  skelDebugGrid = !skelDebugGrid;
  e.currentTarget.classList.toggle('active', skelDebugGrid);
});

document.querySelectorAll('[data-mood]').forEach((btn) => {
  btn.addEventListener('click', () => {
    currentMood = btn.dataset.mood;
    document.querySelectorAll('[data-mood]').forEach((b) => b.classList.toggle('active', b === btn));
  });
});

let lastTs = performance.now();
function loop(ts) {
  const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
  lastTs = ts;
  const cryoSleep = currentMood === 'cryo';
  const baseMood = cryoSleep ? 'sleepy' : currentMood;

  for (const card of skelCards) {
    const specimen = { archetype: card.id, tier: card.tier, evoHistory };
    stepRigState(card.state, dt, specimen, { cryoSleep, baseMood });

    const { canvas, ctx } = card;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 220;
    const h = canvas.clientHeight || 220;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const cx = w * 0.5;
    const cy = h * 0.5;
    const radius = Math.min(w, h) * 0.44;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    drawDishChamber(ctx, cx, cy, radius, {
      time: card.state.time,
      themeId: card.theme,
      cryoSleep,
      placedProps: [],
      motes: card.motes,
    });

    drawCreature(
      ctx,
      specimen,
      { ...card.state, cryoSleep },
      { cx: cx - 2, cy: cy + 5, scale: (radius / 115) * 1.42, debugGrid: skelDebugGrid }
    );

    for (const pt of card.state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(cx + pt.x, cy + pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
