// Morph progression, DNA inheritance, XP bonuses, anti-spam caps & free care actions

import { MORPH_THRESHOLDS, BOND_THRESHOLDS, XP_TABLE } from '../config.js';
import { getLocalDateKey } from '../state/store.js';
import { hashString } from '../pixelPet/generator.js';

export const DNA_COLORS = {
  sugar: '#ffc04d',
  protein: '#ff7a85',
  fresh: '#6be0b5',
  synth: '#6ecbf5',
};

function clampNeed(v) {
  return Math.max(0, Math.min(100, Math.round(v)));
}

export function getDominantDna(stats) {
  const entries = [
    ['sugar', stats.sugar || 0],
    ['protein', stats.protein || 0],
    ['fresh', stats.fresh || 0],
    ['synth', stats.synth || 0],
  ].sort((a, b) => b[1] - a[1]);
  return entries[0][1] > 0 ? entries[0][0] : 'fresh';
}

export function syncDailyXpCaps(state, now = Date.now()) {
  const today = getLocalDateKey(now);
  if (!state.dailyXpCaps || state.dailyXpCaps.dateKey !== today) {
    return {
      ...state,
      dailyXpCaps: {
        dateKey: today,
        petTossCount: 0,
        miniGameRewardsCount: 0,
        wellRestedGiven: false,
        balancedBonusGiven: false,
        traysUsedToday: [],
        sugarToday: 0,
      },
    };
  }
  if (state.dailyXpCaps.miniGameRewardsCount === undefined) {
    return {
      ...state,
      dailyXpCaps: {
        ...state.dailyXpCaps,
        miniGameRewardsCount: 0,
      },
    };
  }
  return state;
}

export function recordActiveDay(state, now = Date.now()) {
  const today = getLocalDateKey(now);
  const existing = Array.isArray(state.activeDays) ? state.activeDays : [];
  const nextActive = existing.includes(today) ? existing : [...existing, today];

  let nextAdultDays = Array.isArray(state.adultActiveDays) ? state.adultActiveDays : [];
  if ((state.tier || 1) === 3 && !nextAdultDays.includes(today)) {
    nextAdultDays = [...nextAdultDays, today];
  }

  return {
    ...state,
    activeDays: nextActive,
    adultActiveDays: nextAdultDays,
  };
}

export function computeBondReady(state) {
  if ((state.tier || 1) !== 3) return false;
  const bondXp = state.bondXp || 0;
  const adultDays = (state.adultActiveDays || []).length;
  return bondXp >= BOND_THRESHOLDS.BOND_XP && adultDays >= BOND_THRESHOLDS.ADULT_ACTIVE_DAYS;
}

function applyLegacyBonus(xp, state) {
  if (xp <= 0) return 0;
  const pct = state.legacyPerk?.xpBonusPct || 0;
  return pct > 0 ? Math.ceil(xp * (1 + pct / 100)) : xp;
}

export function computeMorphReady(state) {
  const tier = state.tier || 1;
  const xp = state.xp || 0;
  const days = (state.activeDays || []).length;

  if (tier === 1 && xp >= MORPH_THRESHOLDS.STAGE_2_XP && days >= MORPH_THRESHOLDS.STAGE_2_DAYS) {
    return 2;
  }
  if (tier === 2 && xp >= MORPH_THRESHOLDS.STAGE_3_XP && days >= MORPH_THRESHOLDS.STAGE_3_DAYS) {
    return 3;
  }
  return null;
}

export function getMorphProgressInfo(state) {
  const stage = state.tier || 1;
  const xp = state.xp || 0;
  const activeDaysCount = (state.activeDays || []).length;
  const leadingDna = getDominantDna(state.stats || {});
  const leadingDnaColor = DNA_COLORS[leadingDna] || '#24b0ec';

  if (stage === 1) {
    const targetXp = MORPH_THRESHOLDS.STAGE_2_XP;
    const requiredDays = MORPH_THRESHOLDS.STAGE_2_DAYS;
    const pct = Math.min(100, Math.round((xp / targetXp) * 100));
    const waitingOnDays = xp >= targetXp && activeDaysCount < requiredDays;
    return {
      stage,
      xp,
      targetXp,
      pct,
      activeDaysCount,
      requiredDays,
      morphReady: state.morphReady,
      waitingOnDays,
      leadingDnaColor,
    };
  }

  if (stage === 2) {
    const targetXp = MORPH_THRESHOLDS.STAGE_3_XP;
    const requiredDays = MORPH_THRESHOLDS.STAGE_3_DAYS;
    const pct = Math.min(100, Math.round((xp / targetXp) * 100));
    const waitingOnDays = xp >= targetXp && activeDaysCount < requiredDays;
    return {
      stage,
      xp,
      targetXp,
      pct,
      activeDaysCount,
      requiredDays,
      morphReady: state.morphReady,
      waitingOnDays,
      leadingDnaColor,
    };
  }

  const bondXp = state.bondXp || 0;
  const targetBondXp = BOND_THRESHOLDS.BOND_XP;
  const adultDaysCount = (state.adultActiveDays || []).length;
  const requiredAdultDays = BOND_THRESHOLDS.ADULT_ACTIVE_DAYS;
  const bondReady = computeBondReady(state);
  const waitingOnAdultDays = bondXp >= targetBondXp && adultDaysCount < requiredAdultDays;

  return {
    stage: 3,
    isBond: true,
    xp,
    bondXp,
    targetXp: targetBondXp,
    pct: Math.min(100, Math.round((bondXp / targetBondXp) * 100)),
    activeDaysCount: adultDaysCount,
    requiredDays: requiredAdultDays,
    morphReady: null,
    bondReady,
    waitingOnDays: waitingOnAdultDays,
    leadingDnaColor: '#ffa8c2',
  };
}

function isNeedMatchForSlot(needs, slot) {
  if (!needs) return false;
  if (slot === 'feed') return (needs.hunger ?? 100) < 55;
  if (slot === 'drink') return (needs.thirst ?? 100) < 55;
  if (slot === 'play') return (needs.happiness ?? 100) < 55;
  if (slot === 'care') return (needs.cleanliness ?? 100) < 55 || (needs.energy ?? 100) < 55;
  return false;
}

export function applyItemUse(state, item, now = Date.now()) {
  let s = syncDailyXpCaps(recordActiveDay(state, now), now);
  const wokeFromCryo = Boolean(s.cryoSleep);
  const tags = [];

  // 1. Base XP + Need-Match (1.25x)
  let xpAwarded = item.xpGain ?? 16;
  if (isNeedMatchForSlot(s.needs, item.slot)) {
    xpAwarded = Math.round(xpAwarded * XP_TABLE.NEED_MATCH_MULT);
    tags.push('NEED MATCH!');
  }

  // 2. First-ever unique barcode bonus (+10 XP)
  const seen = Array.isArray(s.seenBarcodes) ? s.seenBarcodes : [];
  let nextSeen = seen;
  if (item.barcode && !seen.includes(item.barcode)) {
    xpAwarded += XP_TABLE.NOVEL_BARCODE_BONUS;
    nextSeen = [...seen, item.barcode];
    tags.push('NOVEL!');
  }

  // 3. Balanced-day bonus (+20 XP, 1x/day across >= 3 distinct trays)
  const caps = { ...s.dailyXpCaps };
  const traysToday = new Set(caps.traysUsedToday || []);
  if (item.slot) traysToday.add(item.slot);
  caps.traysUsedToday = [...traysToday];
  if (!caps.balancedBonusGiven && caps.traysUsedToday.length >= 3) {
    xpAwarded += XP_TABLE.BALANCED_DAY_BONUS;
    caps.balancedBonusGiven = true;
    tags.push('BALANCED DAY!');
  }

  const nextStats = {
    sugar: (s.stats.sugar || 0) + (item.gains?.sugar || 0),
    protein: (s.stats.protein || 0) + (item.gains?.protein || 0),
    fresh: (s.stats.fresh || 0) + (item.gains?.fresh || 0),
    synth: (s.stats.synth || 0) + (item.gains?.synth || 0),
  };

  const eff = item.needEffects || {};
  const n = s.needs || {};
  const nextNeeds = {
    hunger: clampNeed((n.hunger ?? 85) + (eff.hunger || 0)),
    thirst: clampNeed((n.thirst ?? 85) + (eff.thirst || 0)),
    happiness: clampNeed((n.happiness ?? 85) + (eff.happiness || 0)),
    cleanliness: clampNeed((n.cleanliness ?? 90) + (eff.cleanliness || 0)),
    energy: clampNeed((n.energy ?? 90) + (eff.energy || 0)),
  };

  const isNourishing = (eff.hunger || 0) > 0 || (eff.thirst || 0) > 0;
  xpAwarded = applyLegacyBonus(xpAwarded, s);

  // Wellness & sugar tummy tracking
  let wellness = {
    state: 'healthy',
    timerHours: 0,
    lowHours: 0,
    recoveredAt: null,
    ...(s.wellness || {}),
  };
  let cured = false;

  if (item.slot === 'feed' && getDominantDna(item.gains || {}) === 'sugar') {
    caps.sugarToday = (caps.sugarToday || 0) + 1;
    if (caps.sugarToday >= 3) {
      wellness = { ...wellness, state: 'tummy', timerHours: 0, lowHours: 0 };
      tags.push('TUMMY!');
    }
  } else if (item.slot === 'care') {
    if (wellness.state === 'cold') {
      wellness = { state: 'healthy', timerHours: 0, lowHours: 0, recoveredAt: now };
      cured = true;
      tags.push('CURED!');
    } else if (wellness.state === 'tummy') {
      const nextTimer = (wellness.timerHours || 0) + 9;
      if (nextTimer >= 18) {
        wellness = { state: 'healthy', timerHours: 0, lowHours: 0, recoveredAt: now };
        cured = true;
        tags.push('CURED!');
      } else {
        wellness = { ...wellness, timerHours: nextTimer };
      }
    }
  } else if (item.slot === 'drink' && wellness.state === 'tummy') {
    const nextTimer = (wellness.timerHours || 0) + 6;
    if (nextTimer >= 18) {
      wellness = { state: 'healthy', timerHours: 0, lowHours: 0, recoveredAt: now };
      cured = true;
      tags.push('SOOTHED!');
    } else {
      wellness = { ...wellness, timerHours: nextTimer };
      tags.push('SOOTHED!');
    }
  }

  const updated = {
    ...s,
    stats: nextStats,
    needs: nextNeeds,
    wellness,
    xp: (s.xp || 0) + xpAwarded,
    bondXp: (s.tier || 1) === 3 ? (s.bondXp || 0) + xpAwarded : (s.bondXp || 0),
    seenBarcodes: nextSeen,
    dailyXpCaps: caps,
    cryoSleep: isNourishing ? false : s.cryoSleep,
    isSleeping: false,
    lastFedAt: isNourishing ? now : s.lastFedAt,
    lastTickAt: now,
  };

  updated.morphReady = computeMorphReady(updated);

  return {
    nextState: updated,
    xpAwarded,
    tags,
    cured,
    wokeFromCryo: isNourishing && wokeFromCryo,
  };
}

export function applyMiniGameResult(state, gameId, rawScore, normalizedScore, maxStreak = 0, now = Date.now()) {
  const s = syncDailyXpCaps(recordActiveDay(state, now), now);
  const caps = { ...s.dailyXpCaps };
  const n = s.needs || {};
  const bests = {
    catch: s.miniGameBests?.catch || 0,
    bounce: s.miniGameBests?.bounce || 0,
    peekaboo: s.miniGameBests?.peekaboo || 0,
  };
  const prevBest = bests[gameId] || 0;
  const isNewBest = rawScore > prevBest;
  bests[gameId] = Math.max(prevBest, rawScore);

  const norm = Math.max(0, Math.min(1, normalizedScore || 0));
  const rewardCap = XP_TABLE.MINI_GAME_REWARD_CAP ?? 3;
  const xpMin = XP_TABLE.MINI_GAME_XP_MIN ?? 8;
  const xpMax = XP_TABLE.MINI_GAME_XP_MAX ?? 24;

  const rewarded = (caps.miniGameRewardsCount || 0) < rewardCap;
  let xpAwarded = 0;
  let happinessGain = 0;
  let energyDelta = 0;
  const tags = [];

  if (rewarded) {
    if (rawScore > 0) {
      const baseXp = Math.round(xpMin + norm * (xpMax - xpMin));
      xpAwarded = applyLegacyBonus(baseXp, s);
      caps.miniGameRewardsCount = (caps.miniGameRewardsCount || 0) + 1;
    }
    happinessGain = Math.round(14 + norm * 8);
    energyDelta = -4;
  } else {
    xpAwarded = 0;
    happinessGain = 5;
    energyDelta = 0;
    tags.push('JUST FOR FUN');
  }
  if (isNewBest) tags.push('NEW BEST!');

  const updated = {
    ...s,
    needs: {
      ...n,
      happiness: clampNeed((n.happiness ?? 85) + happinessGain),
      energy: clampNeed((n.energy ?? 90) + energyDelta),
    },
    xp: (s.xp || 0) + xpAwarded,
    bondXp: (s.tier || 1) === 3 ? (s.bondXp || 0) + xpAwarded : (s.bondXp || 0),
    dailyXpCaps: caps,
    miniGameBests: bests,
    lastTickAt: now,
  };
  updated.morphReady = computeMorphReady(updated);

  return {
    nextState: updated,
    xpAwarded,
    happinessGain,
    energyDelta,
    isNewBest,
    rewarded,
    tags,
  };
}

export function applyFreeAction(state, actionType, now = Date.now()) {
  let s = syncDailyXpCaps(recordActiveDay(state, now), now);
  const n = s.needs || {};
  const caps = { ...s.dailyXpCaps };
  const wokeFromCryo = Boolean(s.cryoSleep);
  let xpAwarded = 0;
  const tags = [];

  if (actionType === 'lab_ration') {
    xpAwarded = applyLegacyBonus(XP_TABLE.LAB_RATION, s);
    const updated = {
      ...s,
      needs: {
        ...n,
        hunger: clampNeed((n.hunger ?? 85) + 40),
        energy: clampNeed((n.energy ?? 90) + 15),
      },
      xp: (s.xp || 0) + xpAwarded,
      bondXp: (s.tier || 1) === 3 ? (s.bondXp || 0) + xpAwarded : (s.bondXp || 0),
      cryoSleep: false,
      isSleeping: false,
      lastFedAt: now,
      lastEmergencyAt: now,
      lastTickAt: now,
    };
    updated.morphReady = computeMorphReady(updated);
    return { nextState: updated, xpAwarded, tags, wokeFromCryo };
  }

  if (actionType === 'tap_water') {
    let wellness = {
      state: 'healthy',
      timerHours: 0,
      lowHours: 0,
      recoveredAt: null,
      ...(s.wellness || {}),
    };
    let cured = false;
    if (wellness.state === 'tummy') {
      const nextTimer = (wellness.timerHours || 0) + 4.5;
      if (nextTimer >= 18) {
        wellness = { state: 'healthy', timerHours: 0, lowHours: 0, recoveredAt: now };
        cured = true;
        tags.push('SOOTHED!');
      } else {
        wellness = { ...wellness, timerHours: nextTimer };
      }
    }
    const updated = {
      ...s,
      needs: {
        ...n,
        thirst: clampNeed((n.thirst ?? 85) + 30),
      },
      wellness,
      cryoSleep: false,
      isSleeping: false,
      lastFedAt: now,
      lastTickAt: now,
    };
    return { nextState: updated, xpAwarded: 0, tags, cured, wokeFromCryo };
  }

  if (actionType === 'brush') {
    const updated = {
      ...s,
      needs: {
        ...n,
        cleanliness: clampNeed((n.cleanliness ?? 90) + 15),
      },
      isSleeping: false,
      lastTickAt: now,
    };
    return { nextState: updated, xpAwarded: 0, tags, cured: false, wokeFromCryo: false };
  }

  if (actionType === 'pet_toss') {
    if ((caps.petTossCount || 0) < XP_TABLE.PET_TOSS_DAILY_CAP) {
      xpAwarded = applyLegacyBonus(XP_TABLE.PET_TOSS, s);
      caps.petTossCount = (caps.petTossCount || 0) + 1;
    } else {
      xpAwarded = 0;
      tags.push('DAILY CAP');
    }

    const updated = {
      ...s,
      needs: {
        ...n,
        happiness: clampNeed((n.happiness ?? 85) + 18),
        energy: clampNeed((n.energy ?? 90) - 3),
      },
      xp: (s.xp || 0) + xpAwarded,
      bondXp: (s.tier || 1) === 3 ? (s.bondXp || 0) + xpAwarded : (s.bondXp || 0),
      dailyXpCaps: caps,
      isSleeping: false,
      lastTickAt: now,
    };
    updated.morphReady = computeMorphReady(updated);
    return { nextState: updated, xpAwarded, tags, wokeFromCryo: false };
  }

  if (actionType === 'toggle_sleep') {
    const currentlySleeping = Boolean(s.isSleeping);
    let nextSleepStart = s.sleepStartEnergy;

    if (!currentlySleeping) {
      // Going to sleep
      nextSleepStart = n.energy ?? 90;
    } else {
      // Waking up: check Well-Rested Wake bonus (1x/day, energy < 50 -> >= 90)
      if (!caps.wellRestedGiven && (s.sleepStartEnergy ?? 100) < 50 && (n.energy ?? 0) >= 90) {
        xpAwarded = applyLegacyBonus(XP_TABLE.WELL_RESTED_WAKE, s);
        caps.wellRestedGiven = true;
        tags.push('WELL RESTED!');
      }
      nextSleepStart = null;
    }

    const updated = {
      ...s,
      isSleeping: !currentlySleeping,
      sleepStartEnergy: nextSleepStart,
      xp: (s.xp || 0) + xpAwarded,
      bondXp: (s.tier || 1) === 3 ? (s.bondXp || 0) + xpAwarded : (s.bondXp || 0),
      dailyXpCaps: caps,
      lastTickAt: now,
    };
    updated.morphReady = computeMorphReady(updated);
    return { nextState: updated, xpAwarded, tags, wokeFromCryo: false };
  }

  return { nextState: s, xpAwarded: 0, tags, wokeFromCryo: false };
}

export function triggerMorph(state) {
  const targetStage = computeMorphReady(state);
  if (!targetStage) return { nextState: state, morphedTo: null };

  const dom = getDominantDna(state.stats || {});
  const nextEvo = { ...(state.evoHistory || { t2: null, t3: null }) };
  if (targetStage === 2) nextEvo.t2 = dom;
  if (targetStage === 3) nextEvo.t3 = dom;

  const today = getLocalDateKey(Date.now());
  const updated = {
    ...state,
    tier: targetStage,
    evoHistory: nextEvo,
    morphReady: null,
    bondXp: targetStage === 3 ? 0 : state.bondXp || 0,
    adultActiveDays: targetStage === 3 ? [today] : state.adultActiveDays || [],
  };
  updated.morphReady = computeMorphReady(updated);

  return { nextState: updated, morphedTo: targetStage };
}

export function convertEggToXp(state, xpAmount = 20) {
  const updated = {
    ...state,
    xp: (state.xp || 0) + xpAmount,
    bondXp: (state.tier || 1) === 3 ? (state.bondXp || 0) + xpAmount : (state.bondXp || 0),
  };
  updated.morphReady = computeMorphReady(updated);
  return updated;
}

export function sendToMeadow(state, now = Date.now()) {
  if (!state.specimen || (state.tier || 1) !== 3) return state;
  const t2 = state.evoHistory?.t2 || 'fresh';
  const t3 = state.evoHistory?.t3 || 'fresh';
  const displayName = getDisplayName(state.specimen);
  const archived = {
    id: `album-${state.specimen.seed}-${now}`,
    seed: state.specimen.seed,
    name: displayName,
    fullLabel: formatArchetypeLabel(displayName, 3, { t2, t3 }),
    day: state.day || 1,
    evoHistory: { t2, t3 },
    pureResonance: t2 === t3,
    stats: { ...(state.stats || {}) },
    pinned: false,
    hiddenInMeadow: false,
    archivedAt: now,
  };

  return {
    ...state,
    specimen: null,
    stats: { sugar: 0, protein: 0, fresh: 0, synth: 0 },
    needs: { hunger: 85, thirst: 85, happiness: 85, cleanliness: 90, energy: 90 },
    xp: 0,
    tier: 1,
    morphReady: null,
    bondXp: 0,
    adultActiveDays: [],
    evoHistory: { t2: null, t3: null },
    day: 1,
    activeDays: [],
    isSleeping: false,
    cryoSleep: false,
    wellness: { state: 'healthy', timerHours: 0, lowHours: 0, recoveredAt: null },
    legacyPerk: { xpBonusPct: 10, fromName: archived.name },
    album: [archived, ...(state.album || [])],
    // Preserve unused tray items, basket, dailyScans, cooldowns, displayMode, soundOn
  };
}

export function hatchEggFromBasket(state, eggIndex, now = Date.now()) {
  const basket = [...(state.basket || [])];
  if (eggIndex < 0 || eggIndex >= basket.length) return { nextState: state, hatchedEgg: null };
  const [hatchedEgg] = basket.splice(eggIndex, 1);

  const today = getLocalDateKey(now);
  const taken = (state.album || []).map((g) => g.name).filter(Boolean);
  const hatchedName = pickUniquePetName(hatchedEgg.seed, taken);
  const nextState = {
    ...state,
    basket,
    specimen: { seed: hatchedEgg.seed, hatchedAt: now, name: hatchedName, nickname: null },
    stats: { sugar: 0, protein: 0, fresh: 0, synth: 0 },
    needs: { hunger: 85, thirst: 85, happiness: 85, cleanliness: 90, energy: 90 },
    xp: 0,
    tier: 1,
    morphReady: null,
    bondXp: 0,
    adultActiveDays: [],
    evoHistory: { t2: null, t3: null },
    day: 1,
    activeDays: [today],
    lastFedAt: now,
    lastTickAt: now,
    isSleeping: false,
    cryoSleep: false,
    wellness: { state: 'healthy', timerHours: 0, lowHours: 0, recoveredAt: null },
  };

  return { nextState, hatchedEgg };
}

export const LEGACY_PET_NAMES = [
  'Pip', 'Mochi', 'Bramble', 'Nori', 'Clover', 'Pippin', 'Sprout', 'Miso',
  'Pebble', 'Lumi', 'Biscuit', 'Yuzu', 'Wren', 'Fig', 'Tofu', 'Juniper',
];

export const PET_NAMES = [
  ...LEGACY_PET_NAMES,
  'Acorn', 'Alder', 'Anise', 'Bagel', 'Basil', 'Bean', 'Berry', 'Birch',
  'Briar', 'Button', 'Chai', 'Cider', 'Cocoa', 'Crumb', 'Daisy', 'Dill',
  'Fennel', 'Fern', 'Fudge', 'Ginger', 'Hazel', 'Honey', 'Kelp', 'Kiwi',
  'Lark', 'Laurel', 'Lemon', 'Lichen', 'Lily', 'Mango', 'Maple', 'Matcha',
  'Mint', 'Moss', 'Muffin', 'Nutmeg', 'Oat', 'Olive', 'Opal', 'Pansy',
  'Peach', 'Peanut', 'Pecan', 'Pepper', 'Plum', 'Poppy', 'Posy', 'Pretzel',
  'Puffin', 'Quince', 'Radish', 'Reed', 'Robin', 'Rowan', 'Sage', 'Sesame',
  'Sorrel', 'Squash', 'Scone', 'Tansy', 'Taro', 'Thyme', 'Turnip', 'Waffle',
];

export function getLegacyPetName(seed) {
  return LEGACY_PET_NAMES[hashString(seed) % LEGACY_PET_NAMES.length];
}

export function getPetName(seed) {
  return PET_NAMES[hashString(`${seed}:name`) % PET_NAMES.length];
}

export function pickUniquePetName(seed, takenNames = []) {
  const used = new Set(
    (takenNames || [])
      .map((n) => String(n || '').trim().toLowerCase())
      .filter(Boolean)
  );
  const startIndex = hashString(`${seed}:name`) % PET_NAMES.length;
  for (let i = 0; i < PET_NAMES.length; i++) {
    const candidate = PET_NAMES[(startIndex + i) % PET_NAMES.length];
    if (!used.has(candidate.toLowerCase())) {
      return candidate;
    }
  }
  const base = PET_NAMES[startIndex];
  let n = 2;
  while (used.has(`${base} ${n}`.toLowerCase())) {
    n++;
  }
  return `${base} ${n}`;
}

export function getDisplayName(specimen) {
  if (!specimen) return '';
  return String(specimen.nickname || specimen.name || getPetName(specimen.seed)).trim();
}

export function sanitizePetName(raw) {
  return String(raw || '')
    .replace(/[^A-Za-z0-9 '\-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 16)
    .trim();
}

export const DNA_COZY_LABELS = {
  sugar: 'Fizz',
  protein: 'Stout',
  fresh: 'Bloom',
  synth: 'Cosmo',
};

export function formatArchetypeLabel(name, tier = 1, evoHistory = {}) {
  const stage = tier || 1;
  if (stage === 1) return name;
  const { t2, t3 } = evoHistory || {};
  if (stage === 2) {
    return `${name} · ${DNA_COZY_LABELS[t2] || 'Wild'} Teen`;
  }
  if (t2 && t3 && t2 === t3) {
    return `${name} · Pure ${DNA_COZY_LABELS[t3]}`;
  }
  return `${name} · ${DNA_COZY_LABELS[t2] || 'Wild'}-${DNA_COZY_LABELS[t3] || 'Kin'}`;
}

export function getArchetypeLabel(state) {
  const petName = getDisplayName(state.specimen);
  return formatArchetypeLabel(petName, state.tier || 1, state.evoHistory || {});
}

export function renameActivePet(state, nextName) {
  if (!state.specimen) return state;
  const cleaned = sanitizePetName(nextName);
  return {
    ...state,
    specimen: {
      ...state.specimen,
      name: state.specimen.name || getPetName(state.specimen.seed),
      nickname: cleaned || null,
    },
  };
}

export function renameAlbumPet(state, petId, nextName) {
  const cleaned = sanitizePetName(nextName);
  const album = (state.album || []).map((entry) => {
    if (entry.id !== petId) return entry;
    const nextDisplay = cleaned || getPetName(entry.seed);
    return {
      ...entry,
      name: nextDisplay,
      fullLabel: formatArchetypeLabel(nextDisplay, 3, entry.evoHistory || {}),
    };
  });
  return { ...state, album };
}
