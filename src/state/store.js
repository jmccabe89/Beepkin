// Versioned localStorage state store (v3 with safe v2 migration) & separated OFF cache (ODbL hygiene)

import { hashString } from '../pixelPet/generator.js';

const LEGACY_PET_NAMES = [
  'Pip', 'Mochi', 'Bramble', 'Nori', 'Clover', 'Pippin', 'Sprout', 'Miso',
  'Pebble', 'Lumi', 'Biscuit', 'Yuzu', 'Wren', 'Fig', 'Tofu', 'Juniper',
];

function getLegacyPetName(seed) {
  return LEGACY_PET_NAMES[hashString(seed) % LEGACY_PET_NAMES.length];
}

const SAVE_KEY = 'specimen_lab_save_v4';
const LEGACY_V3_KEY = 'specimen_lab_save_v3';
const LEGACY_V2_KEY = 'specimen_lab_save_v2';
const EXT_CACHE_KEY = 'specimen_lab_ext_cache_v2';
const SAVE_VERSION = 4;

export function getLocalDateKey(now = Date.now()) {
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createDefaultState() {
  const now = Date.now();
  const today = getLocalDateKey(now);
  return {
    version: SAVE_VERSION,
    specimen: null, // { seed, hatchedAt }
    stats: { sugar: 0, protein: 0, fresh: 0, synth: 0 },
    needs: {
      hunger: 85,
      thirst: 85,
      happiness: 85,
      cleanliness: 90,
      energy: 90,
    },
    xp: 0,
    tier: 1, // Internal 1 | 2 | 3 (displayed as Stage 1 | 2 | 3)
    morphReady: null, // null | 2 | 3
    bondXp: 0,
    adultActiveDays: [],
    legacyPerk: null, // { xpBonusPct: 10, fromName }
    evoHistory: { t2: null, t3: null },
    day: 1,
    activeDays: [],
    basket: [],
    album: [],
    eggPityCounter: 0,
    seenBarcodes: [],
    dailyXpCaps: {
      dateKey: today,
      petTossCount: 0,
      miniGameRewardsCount: 0,
      wellRestedGiven: false,
      balancedBonusGiven: false,
      traysUsedToday: [],
      sugarToday: 0,
    },
    miniGameBests: { catch: 0, bounce: 0, peekaboo: 0 },
    wellness: {
      state: 'healthy',
      timerHours: 0,
      lowHours: 0,
      recoveredAt: null,
    },
    sleepStartEnergy: null,
    lastTickAt: now,
    lastFedAt: now,
    lastEmergencyAt: 0,
    isSleeping: false,
    cryoSleep: false,
    dailyScans: {
      dateKey: today,
      count: 0,
    },
    inventories: {
      feed: [],
      drink: [],
      play: [],
      care: [],
    },
    scanHistory: [],
    cooldowns: {},
    shards: 0,
    displayMode: 'color', // 'color' | 'classic_lcd'
    soundOn: true,
    entitlements: { meadowPack: false },
    habitatId: 'meadow',
    meadowHabitatId: 'meadow',
    codex: [],
  };
}

function hydrateState(parsed) {
  const def = createDefaultState();
  const hydratedSpecimen = parsed.specimen
    ? {
        ...parsed.specimen,
        name: parsed.specimen.name || getLegacyPetName(parsed.specimen.seed),
        nickname: parsed.specimen.nickname || null,
      }
    : null;
  return {
    ...def,
    ...parsed,
    specimen: hydratedSpecimen,
    version: SAVE_VERSION,
    stats: { ...def.stats, ...(parsed.stats || {}) },
    needs: { ...def.needs, ...(parsed.needs || {}) },
    evoHistory: { ...def.evoHistory, ...(parsed.evoHistory || {}) },
    dailyScans: { ...def.dailyScans, ...(parsed.dailyScans || {}) },
    dailyXpCaps: {
      ...def.dailyXpCaps,
      ...(parsed.dailyXpCaps || {}),
      traysUsedToday: Array.isArray(parsed.dailyXpCaps?.traysUsedToday)
        ? parsed.dailyXpCaps.traysUsedToday
        : [],
      sugarToday: Number.isFinite(parsed.dailyXpCaps?.sugarToday) ? parsed.dailyXpCaps.sugarToday : 0,
    },
    wellness: {
      ...def.wellness,
      ...(parsed.wellness || {}),
    },
    activeDays: Array.isArray(parsed.activeDays) ? parsed.activeDays : [],
    adultActiveDays: Array.isArray(parsed.adultActiveDays) ? parsed.adultActiveDays : [],
    basket: Array.isArray(parsed.basket) ? parsed.basket : [],
    album: Array.isArray(parsed.album) ? parsed.album : [],
    seenBarcodes: Array.isArray(parsed.seenBarcodes) ? parsed.seenBarcodes : [],
    inventories: {
      feed: Array.isArray(parsed.inventories?.feed) ? parsed.inventories.feed : [],
      drink: Array.isArray(parsed.inventories?.drink) ? parsed.inventories.drink : [],
      play: Array.isArray(parsed.inventories?.play) ? parsed.inventories.play : [],
      care: Array.isArray(parsed.inventories?.care) ? parsed.inventories.care : [],
    },
    cooldowns: parsed.cooldowns && typeof parsed.cooldowns === 'object' ? parsed.cooldowns : {},
    miniGameBests: {
      catch: parsed.miniGameBests?.catch || 0,
      bounce: parsed.miniGameBests?.bounce || 0,
      peekaboo: parsed.miniGameBests?.peekaboo || 0,
    },
    scanHistory: Array.isArray(parsed.scanHistory) ? parsed.scanHistory : [],
    entitlements: {
      meadowPack: Boolean(parsed.entitlements?.meadowPack),
    },
    habitatId: typeof parsed.habitatId === 'string' ? parsed.habitatId : 'meadow',
    meadowHabitatId: typeof parsed.meadowHabitatId === 'string' ? parsed.meadowHabitatId : 'meadow',
    codex: Array.isArray(parsed.codex) ? parsed.codex : [],
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.version === SAVE_VERSION) {
        return hydrateState(parsed);
      }
    }
    // Safe migration from v3 or v2 if present
    for (const legacyKey of [LEGACY_V3_KEY, LEGACY_V2_KEY]) {
      const rawLegacy = localStorage.getItem(legacyKey);
      if (rawLegacy) {
        const parsedLegacy = JSON.parse(rawLegacy);
        if (parsedLegacy && typeof parsedLegacy === 'object') {
          const migrated = hydrateState(parsedLegacy);
          if (migrated.specimen && migrated.activeDays.length === 0) {
            migrated.activeDays = [getLocalDateKey(migrated.specimen.hatchedAt || Date.now())];
          }
          saveState(migrated);
          return migrated;
        }
      }
    }
    return createDefaultState();
  } catch {
    return createDefaultState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetState() {
  const fresh = createDefaultState();
  try {
    localStorage.removeItem(LEGACY_V3_KEY);
    localStorage.removeItem(LEGACY_V2_KEY);
  } catch {
    // Ignore
  }
  saveState(fresh);
  return fresh;
}

// --- Separated External Open-DB Cache (OFF / OBF / OPF — ODbL 1.0 isolation) ---

export function getExtCachedProduct(barcode, missTtlMs = 24 * 60 * 60 * 1000) {
  try {
    const raw = localStorage.getItem(EXT_CACHE_KEY);
    if (!raw) return null;
    const cache = JSON.parse(raw);
    const entry = cache && typeof cache === 'object' ? cache[barcode] || null : null;
    if (!entry) return null;
    if (entry.isMiss && Date.now() - (entry.cachedAt || 0) > missTtlMs) {
      return null;
    }
    return entry;
  } catch {
    return null;
  }
}

export function setExtCachedProduct(barcode, productData) {
  try {
    const raw = localStorage.getItem(EXT_CACHE_KEY);
    const cache = raw ? JSON.parse(raw) : {};
    if (cache && typeof cache === 'object') {
      const keys = Object.keys(cache);
      if (keys.length > 120) {
        delete cache[keys[0]];
      }
      cache[barcode] = {
        ...productData,
        cachedAt: Date.now(),
      };
      localStorage.setItem(EXT_CACHE_KEY, JSON.stringify(cache));
    }
  } catch {
    // Ignore cache write errors
  }
}
