import { generatePixelSpecimen } from './generator.js';
import { renderPixelSpecimen } from './renderer.js';

const gridEl = document.getElementById('grid');
const evoStripEl = document.getElementById('evo-strip');
const compareRowEl = document.getElementById('compare-row');
const archStripEl = document.getElementById('arch-strip');
const evoReadoutEl = document.getElementById('evo-readout');
const barcodeInput = document.getElementById('barcode-input');

let resSize = 32;
let displayMode = 'color';
let showGrid = false;
let animateOn = true;
const evoHistory = { t2: 'fresh', t3: 'protein' };

const DEMO_BARCODES = [
  '765457744650', '5449000000996', '3017620422003', '0049000028904',
  '9780143127741', '9771234567892', '2001234567893', '0012000001598',
  '049000050103', '4006381333931', '0194253408444', '7622210449283',
  '5000159461122', '8901058851754', '078742123456', '6901234567892',
];

let gridBarcodes = [...DEMO_BARCODES];
let selectedBarcode = gridBarcodes[0];

const evoCanvases = [];
const compareCanvases = [];
const archCanvases = [];
const gridCards = [];

function buildEvoStrip() {
  evoStripEl.innerHTML = '';
  evoCanvases.length = 0;
  for (const tier of [1, 2, 3]) {
    const stage = document.createElement('div');
    stage.className = 'evo-stage';
    const canvas = document.createElement('canvas');
    canvas.width = 196;
    canvas.height = 196;
    const label = document.createElement('div');
    label.className = 'meta';
    const name = tier === 1 ? 'T1 Baby' : tier === 2 ? 'T2 Teen' : 'T3 Adult';
    label.innerHTML = `<strong>${name}</strong>`;
    stage.appendChild(canvas);
    stage.appendChild(label);
    evoStripEl.appendChild(stage);
    evoCanvases.push({ tier, canvas, ctx: canvas.getContext('2d') });
  }
}

const COMPARE_TYPES = [
  { id: 'sugar', label: 'Pure Sugar (Amber)' },
  { id: 'protein', label: 'Pure Protein (Armor)' },
  { id: 'fresh', label: 'Pure Fresh (Bloom)' },
  { id: 'synth', label: 'Pure Synth (Drone)' },
];

const ARCH_LIST = [
  { id: 'bunny', label: 'Bunny (Ground)' },
  { id: 'walker', label: 'Walker (Ground)' },
  { id: 'crawler', label: 'Crawler (Ground)' },
  { id: 'blob', label: 'Blob (Ground)' },
  { id: 'cap', label: 'Cap (Ground)' },
  { id: 'wisp', label: 'Wisp (Sky)' },
  { id: 'flyer', label: 'Flyer (Sky)' },
  { id: 'star', label: 'Star (Sky)' },
];

function buildArchStrip() {
  archStripEl.innerHTML = '';
  archCanvases.length = 0;
  for (const item of ARCH_LIST) {
    const stage = document.createElement('div');
    stage.className = 'compare-stage';
    const canvas = document.createElement('canvas');
    canvas.width = 140;
    canvas.height = 140;
    const label = document.createElement('div');
    label.className = 'meta';
    label.innerHTML = `<strong>${item.label}</strong>`;
    stage.appendChild(canvas);
    stage.appendChild(label);
    archStripEl.appendChild(stage);
    archCanvases.push({ archetype: item.id, canvas, ctx: canvas.getContext('2d') });
  }
}

function buildCompareRow() {
  compareRowEl.innerHTML = '';
  compareCanvases.length = 0;
  for (const item of COMPARE_TYPES) {
    const stage = document.createElement('div');
    stage.className = 'compare-stage';
    const canvas = document.createElement('canvas');
    canvas.width = 168;
    canvas.height = 168;
    const label = document.createElement('div');
    label.className = 'meta';
    label.innerHTML = `<strong>${item.label}</strong>`;
    stage.appendChild(canvas);
    stage.appendChild(label);
    compareRowEl.appendChild(stage);
    compareCanvases.push({ dna: item.id, canvas, ctx: canvas.getContext('2d') });
  }
}

function buildGrid() {
  gridEl.innerHTML = '';
  gridCards.length = 0;
  gridBarcodes.forEach((code, idx) => {
    const cell = document.createElement('div');
    cell.className = 'cell' + (code === selectedBarcode ? ' selected' : '');
    const canvas = document.createElement('canvas');
    canvas.width = 168;
    canvas.height = 168;
    const meta = document.createElement('div');
    meta.className = 'meta';
    cell.appendChild(canvas);
    cell.appendChild(meta);
    gridEl.appendChild(cell);

    const spec = generatePixelSpecimen(code, { size: resSize, tier: 2, evoHistory: {} });
    meta.innerHTML = `<strong>#${idx + 1} · ${spec.rarity}</strong> (${spec.density}% fill)<br/>${code} · ${spec.traits.archetype}`;

    cell.addEventListener('click', () => {
      selectedBarcode = code;
      barcodeInput.value = code;
      document.querySelectorAll('.cell').forEach((c) => c.classList.remove('selected'));
      cell.classList.add('selected');
      refreshEvoSpecs();
    });

    gridCards.push({ code, spec, canvas, ctx: canvas.getContext('2d') });
  });
}

let evoSpecs = [];
let compareSpecs = [];
let archSpecs = [];

function refreshEvoSpecs() {
  evoSpecs = [1, 2, 3].map((tier) =>
    generatePixelSpecimen(selectedBarcode, { size: resSize, tier, evoHistory })
  );
  compareSpecs = COMPARE_TYPES.map((item) =>
    generatePixelSpecimen(selectedBarcode, {
      size: resSize,
      tier: 3,
      evoHistory: { t2: item.id, t3: item.id },
    })
  );
  archSpecs = ARCH_LIST.map((item) =>
    generatePixelSpecimen(selectedBarcode, {
      size: resSize,
      tier: 2,
      evoHistory: {},
      archetypeOverride: item.id,
    })
  );
  const s2 = evoSpecs[1];
  evoReadoutEl.innerHTML = `Seed: <strong>${selectedBarcode}</strong> · Rarity: <strong>${s2.rarity}</strong> · Density: <strong>${s2.density}%</strong> · Palette: <strong>${s2.traits.palette.name}</strong>`;
}

function regenerateAll() {
  buildGrid();
  refreshEvoSpecs();
}

buildEvoStrip();
buildCompareRow();
buildArchStrip();
regenerateAll();

document.getElementById('btn-seed').addEventListener('click', () => {
  const val = barcodeInput.value.trim() || '765457744650';
  selectedBarcode = val;
  gridBarcodes[0] = val;
  regenerateAll();
});

document.getElementById('btn-reroll').addEventListener('click', () => {
  gridBarcodes = Array.from({ length: 16 }, () =>
    String(Math.floor(100000000000 + Math.random() * 899999999999))
  );
  selectedBarcode = gridBarcodes[0];
  barcodeInput.value = selectedBarcode;
  regenerateAll();
});

document.querySelectorAll('[data-res]').forEach((btn) => {
  btn.addEventListener('click', () => {
    resSize = Number(btn.dataset.res);
    document.querySelectorAll('[data-res]').forEach((b) => b.classList.toggle('active', b === btn));
    regenerateAll();
  });
});

document.querySelectorAll('[data-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    displayMode = btn.dataset.mode;
    document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b === btn));
  });
});

document.getElementById('btn-grid').addEventListener('click', (e) => {
  showGrid = !showGrid;
  e.currentTarget.classList.toggle('active', showGrid);
});

document.getElementById('btn-anim').addEventListener('click', (e) => {
  animateOn = !animateOn;
  e.currentTarget.classList.toggle('active', animateOn);
  e.currentTarget.textContent = animateOn ? 'Animate' : 'Freeze Frame';
});

document.querySelectorAll('[data-t2]').forEach((btn) => {
  btn.addEventListener('click', () => {
    evoHistory.t2 = btn.dataset.t2 || null;
    document.querySelectorAll('[data-t2]').forEach((b) => b.classList.toggle('active', b === btn));
    refreshEvoSpecs();
  });
});

document.querySelectorAll('[data-t3]').forEach((btn) => {
  btn.addEventListener('click', () => {
    evoHistory.t3 = btn.dataset.t3 || null;
    document.querySelectorAll('[data-t3]').forEach((b) => b.classList.toggle('active', b === btn));
    refreshEvoSpecs();
  });
});

let tick = 0;
function loop() {
  if (animateOn) tick++;

  evoCanvases.forEach((item, idx) => {
    if (evoSpecs[idx]) {
      renderPixelSpecimen(item.ctx, evoSpecs[idx], {
        width: 196,
        height: 196,
        mode: displayMode,
        tick,
        animate: animateOn,
        showGrid,
      });
    }
  });

  compareCanvases.forEach((item, idx) => {
    if (compareSpecs[idx]) {
      renderPixelSpecimen(item.ctx, compareSpecs[idx], {
        width: 168,
        height: 168,
        mode: displayMode,
        tick: tick + idx * 7,
        animate: animateOn,
        showGrid,
      });
    }
  });

  archCanvases.forEach((item, idx) => {
    if (archSpecs[idx]) {
      renderPixelSpecimen(item.ctx, archSpecs[idx], {
        width: 140,
        height: 140,
        mode: displayMode,
        tick: tick + idx * 6,
        animate: animateOn,
        showGrid,
      });
    }
  });

  gridCards.forEach((card, idx) => {
    renderPixelSpecimen(card.ctx, card.spec, {
      width: 168,
      height: 168,
      mode: displayMode,
      tick: tick + idx * 5,
      animate: animateOn,
      showGrid,
    });
  });

  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
