// Rare Bonus Egg Drops & Teaser Metadata

import { EGG_DROP_UNIQUE, EGG_DROP_REPEAT, EGG_PITY_SCANS } from '../config.js';
import { generatePixelSpecimen } from '../pixelPet/generator.js';
import { getGs1RegionBadge } from './decoder.js';

const ARCHETYPE_FEELS = {
  bunny: 'Long-Eared Jumper',
  flyer: 'Winged Flyer',
  crawler: 'Grounded Crawler',
  wisp: 'Floating Wisp',
  walker: 'Compact Walker',
  blob: 'Squishy Mochi',
  cap: 'Meadow Cap',
  star: 'Sky Star',
};

const EYE_QUIRKS = {
  glossy: 'Big bright gaze',
  sleepy: 'Sleepy charm',
  happy: 'Cheerful smile',
  cyclops: 'One-eyed wonder',
  tall: 'Curious tall eyes',
  dot: 'Tiny button eyes',
};

export function createEggFromBarcode(barcode, { category = 'SCAN', origin = null, foundAt = Date.now() } = {}) {
  const clean = String(barcode || '000000000000').trim();
  const preview = generatePixelSpecimen(clean, { size: 32, tier: 1 });
  const t = preview.traits || {};
  const pal = t.palette || {
    mid: '#6BE0B5',
    light: '#B9F5DF',
    accent: '#FFD166',
    outline: '#4A344D',
  };

  return {
    id: `egg-${clean}-${foundAt}-${Math.floor(Math.random() * 1000)}`,
    seed: clean,
    suffix: clean.slice(-4),
    archetypeFeel: ARCHETYPE_FEELS[t.archetype] || 'Mystery Creature',
    rarity: preview.rarity || 'COMMON',
    quirkHint: EYE_QUIRKS[t.eyeStyle] || 'Curious gaze',
    palette: {
      mid: pal.mid,
      light: pal.light,
      accent: pal.accent,
      outline: pal.outline,
    },
    origin: origin || getGs1RegionBadge(clean),
    category,
    foundAt,
  };
}

export function rollEggDrop(state, { barcode, isNovel, category, origin }) {
  const nextPity = (state.eggPityCounter || 0) + 1;
  const chance = isNovel ? EGG_DROP_UNIQUE : EGG_DROP_REPEAT;
  const guaranteed = nextPity >= EGG_PITY_SCANS;

  if (guaranteed || Math.random() < chance) {
    const egg = createEggFromBarcode(barcode, {
      category,
      origin,
      foundAt: Date.now(),
    });
    return {
      droppedEgg: egg,
      nextPityCounter: 0,
    };
  }

  return {
    droppedEgg: null,
    nextPityCounter: nextPity,
  };
}
