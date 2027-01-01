// 3-Tier All-Barcodes Decoder Waterfall
// Tier 1: Instant offline prefix rules (ISBN, ISSN, 200-299 Market Food)
// Tier 2A: Open Food Facts -> Tier 2B: Open Beauty Facts -> Tier 2C: Open Products Facts
// Tier 3: Honest deterministic "Unlisted Item" fallback

import {
  IS_PRODUCTION,
  OFF_STAGING_URL,
  OFF_BASE_URL,
  OBF_BASE_URL,
  OPF_BASE_URL,
  OFF_STAGING_AUTH,
  OFF_RATE_LIMIT_MAX_PER_MIN,
  OFF_REQUEST_TIMEOUT_MS,
  MISS_CACHE_TTL_MS,
  XP_TABLE,
} from '../config.js';
import { getExtCachedProduct, setExtCachedProduct } from '../state/store.js';

export const SAMPLE_BARCODES = [
  { label: 'Nutella / Spread (Solid Food → FEED)', code: '3017620422003', hint: 'FEED' },
  { label: 'Fresh Market Produce (200-299 → FEED)', code: '2045120004921', hint: 'FEED' },
  { label: 'Sparkling Soda (Beverage → DRINK)', code: '5449000000996', hint: 'DRINK' },
  { label: 'Field Manual (ISBN 978 → PLAY)', code: '9780143127741', hint: 'PLAY' },
  { label: 'Lab Zine (ISSN 977 → PLAY)', code: '9771234567003', hint: 'PLAY' },
  { label: 'Botanical Hand Soap (Care → CARE)', code: '037000865438', hint: 'CARE' },
  { label: 'Unlisted Mystery Code (Offline/404 → PLAY)', code: '8806098932145', hint: 'PLAY' },
];

const BOOK_MODULES = [
  'Bio-Pattern Atlas',
  'Orbital Field Notes',
  'Botanical Monograph',
  'Cybernetics Primer',
  'Waveguide Manual',
];

const ZINE_THEMES = [
  'Telemetry Digest',
  'Synthwave Issue',
  'Cryo-Lab Quarterly',
  'Micro-Grid Review',
  'Specimen Almanac',
];

// Tightened beverage vs dry-solid detection
const DRY_SOLID_REGEX =
  /coffee-beans|ground-coffee|tea-bags|cocoa-powder|jelly-crystals|powder|granules|dried|beans|spreads/i;

const BEVERAGE_REGEX =
  /en:beverages|en:waters|en:sodas|en:fruit-juices|en:plant-based-milks|en:dairy-drinks|en:smoothies|en:iced-teas|en:ready-to-drink|\b(beverage|drink|soda|cola|juice|smoothie|squash|cordial|oat milk|almond milk|soy milk|plant milk|iced tea|iced coffee|energy drink|lemonade|kombucha|broth|sparkling water)\b/i;

const OPF_CARE_REGEX =
  /clean|laundry|detergent|paper-towel|paper towel|tissue|toiletry|toiletries|hygiene|soap|wipe|wipes|household|shampoo|conditioner|lotion|sanitizer|toothpaste|bath/i;

const CARE_CODE_OVERRIDES = new Set(['037000865438']);

const requestTimestamps = [];

function canMakeOpenDbRequest() {
  const now = Date.now();
  while (requestTimestamps.length > 0 && now - requestTimestamps[0] > 60000) {
    requestTimestamps.shift();
  }
  if (requestTimestamps.length >= OFF_RATE_LIMIT_MAX_PER_MIN) return false;
  requestTimestamps.push(now);
  return true;
}

export function hashBarcode(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getGs1RegionBadge(barcode) {
  const clean = String(barcode).replace(/\D/g, '');
  if (clean.length < 3) return 'Unknown Sector';
  const p3 = Number(clean.slice(0, 3));
  const p2 = Number(clean.slice(0, 2));
  if (p3 >= 978 && p3 <= 979) return 'Global Archive (ISBN)';
  if (p3 === 977) return 'Press Network (ISSN)';
  if (p3 >= 200 && p3 <= 299) return 'Local Market';
  if (p2 >= 0 && p2 <= 13) return 'North America';
  if (p2 >= 30 && p2 <= 37) return 'France';
  if (p2 >= 40 && p2 <= 44) return 'Germany';
  if (p2 === 45 || p2 === 49) return 'Japan';
  if (p2 === 50) return 'United Kingdom';
  if (p3 >= 690 && p3 <= 699) return 'East Asia';
  if (p2 >= 80 && p2 <= 83) return 'Italy';
  if (p2 === 84) return 'Spain';
  if (p2 === 93) return 'Australia';
  return 'Imported Gear';
}

function rollRarity(hash) {
  const roll = hash % 100;
  if (roll < 5) return 'ANOMALY';
  if (roll < 20) return 'RARE';
  if (roll < 50) return 'UNCOMMON';
  return 'COMMON';
}

function mapOffProduct(product, barcode, origin, rarity) {
  const n = product.nutriments || {};
  const nova = Number(product.nova_group) || 3;
  const tags = Array.isArray(product.categories_tags) ? product.categories_tags.join(' ') : '';
  const name = product.product_name || 'Lab Ration';
  const combined = `${tags} ${name}`;

  const isDrink = !DRY_SOLID_REGEX.test(combined) && BEVERAGE_REGEX.test(combined);

  const sugars = Number(n.sugars_100g) || 0;
  const proteins = Number(n.proteins_100g) || 0;
  const fiber = Number(n.fiber_100g) || 0;

  let sugarScore = sugars * 1.4 + (nova >= 4 ? 10 : 0);
  if (/soda|candy|chocolate|sweet|biscuit|energy-drink|ice-cream/i.test(tags)) sugarScore += 18;

  let proteinScore = proteins * 2.2 + fiber * 1.5;
  if (/nut|legume|meat|fish|egg|cheese|yogurt|tofu|protein/i.test(tags)) proteinScore += 14;

  let freshScore = (nova === 1 ? 26 : nova === 2 ? 18 : nova === 3 ? 8 : 0) + fiber * 1.2;
  if (/fruit|vegetable|produce|water|salad|oat|grain/i.test(tags)) freshScore += 14;

  const axes = [
    { type: 'sugar', val: sugarScore },
    { type: 'protein', val: proteinScore },
    { type: 'fresh', val: freshScore },
  ].sort((a, b) => b.val - a.val);

  const primary = axes[0].val > 1 ? axes[0].type : 'fresh';
  const gains = {
    sugar: Math.round(Math.min(26, Math.max(2, sugarScore * 0.55))),
    protein: Math.round(Math.min(26, Math.max(2, proteinScore * 0.55))),
    fresh: Math.round(Math.min(26, Math.max(2, freshScore * 0.55))),
    synth: nova >= 4 ? 4 : 0,
  };
  gains[primary] = Math.max(gains[primary], 14);

  let xpGain;
  if (isDrink) {
    const isSugaryDrink =
      primary === 'sugar' || /soda|cola|energy-drink|fizzy|caffeine|sweet/i.test(combined);
    xpGain = isSugaryDrink ? XP_TABLE.DRINK_SUGARY : XP_TABLE.DRINK_HEALTHY;
  } else {
    xpGain =
      primary === 'fresh'
        ? XP_TABLE.FOOD_FRESH
        : primary === 'protein'
          ? XP_TABLE.FOOD_PROTEIN
          : XP_TABLE.FOOD_SUGAR_OR_MARKET;
  }

  return {
    id: `${barcode}-${Date.now()}`,
    barcode,
    name,
    category: isDrink ? 'DRINK' : 'FOOD',
    slot: isDrink ? 'drink' : 'feed',
    source: 'off',
    sourceLabel: 'OFF',
    origin,
    rarity,
    primaryDna: primary,
    gains,
    needEffects: isDrink
      ? { hunger: 6, thirst: 38, happiness: 6, cleanliness: 0, energy: primary === 'sugar' ? 12 : 4 }
      : { hunger: 36, thirst: 0, happiness: 5, cleanliness: -2, energy: 8 },
    xpGain,
    isOffAttributed: true,
    flavor: isDrink
      ? `Hydrating beverage (${primary.toUpperCase()} DNA).`
      : `Solid ration (${primary.toUpperCase()} DNA).`,
  };
}

function mapObfProduct(product, barcode, origin, rarity) {
  const name = product.product_name || (product.brands ? `${product.brands} Care` : 'Personal Care Item');
  return {
    id: `${barcode}-${Date.now()}`,
    barcode,
    name,
    category: 'CARE_ITEM',
    slot: 'care',
    source: 'obf',
    sourceLabel: 'BEAUTY',
    origin,
    rarity,
    primaryDna: 'fresh',
    gains: { sugar: 0, protein: 0, fresh: 10, synth: 6 },
    needEffects: { hunger: 0, thirst: 0, happiness: 14, cleanliness: 44, energy: 12 },
    xpGain: XP_TABLE.CARE_ITEM,
    isOffAttributed: true,
    flavor: 'Personal care product (+Cleanliness, +Energy).',
  };
}

function mapOpfProduct(product, barcode, origin, rarity) {
  const tags = Array.isArray(product.categories_tags) ? product.categories_tags.join(' ') : '';
  const name = product.product_name || (product.brands ? `${product.brands} Item` : 'General Product');
  const combined = `${tags} ${name}`;
  const isCare = OPF_CARE_REGEX.test(combined);

  if (isCare) {
    return {
      id: `${barcode}-${Date.now()}`,
      barcode,
      name,
      category: 'CARE_ITEM',
      slot: 'care',
      source: 'opf',
      sourceLabel: 'PRODUCT',
      origin,
      rarity,
      primaryDna: 'fresh',
      gains: { sugar: 0, protein: 2, fresh: 8, synth: 6 },
      needEffects: { hunger: 0, thirst: 0, happiness: 10, cleanliness: 40, energy: 10 },
      xpGain: XP_TABLE.CARE_ITEM,
      isOffAttributed: true,
      flavor: 'Household care supply (+Cleanliness, +Energy).',
    };
  }

  return {
    id: `${barcode}-${Date.now()}`,
    barcode,
    name,
    category: 'ARTIFACT',
    slot: 'play',
    source: 'opf',
    sourceLabel: 'PRODUCT',
    origin,
    rarity,
    primaryDna: 'synth',
    gains: { sugar: 0, protein: 0, fresh: 0, synth: 18 },
    needEffects: { hunger: 0, thirst: 0, happiness: 36, cleanliness: 0, energy: -4 },
    xpGain: XP_TABLE.ARTIFACT,
    isOffAttributed: true,
    flavor: 'General gear for Playtime (+Happiness, +Synth DNA).',
  };
}

async function queryOpenDb(baseUrl, barcode, fields) {
  if (!canMakeOpenDbRequest()) {
    return { status: 'error' };
  }

  const url = `${baseUrl}/api/v2/product/${encodeURIComponent(barcode)}.json?fields=${fields}`;
  const headers = { Accept: 'application/json' };
  if (!IS_PRODUCTION && baseUrl === OFF_STAGING_URL && OFF_STAGING_AUTH) {
    headers.Authorization = OFF_STAGING_AUTH;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OFF_REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(url, { headers, signal: controller.signal });
    clearTimeout(timer);
    if (res.status === 404) {
      return { status: 'not_found' };
    }
    if (!res.ok) {
      return { status: 'error' };
    }
    const json = await res.json();
    if (!json || json.status === 0 || !json.product) {
      return { status: 'not_found' };
    }
    return { status: 'hit', product: json.product };
  } catch {
    clearTimeout(timer);
    return { status: 'error' };
  }
}

function buildUnlistedFallback(cleanDigits, hash, origin, rarity) {
  const isCare = CARE_CODE_OVERRIDES.has(cleanDigits) || hash % 10 < 4;
  if (isCare) {
    return {
      id: `${cleanDigits}-${Date.now()}`,
      barcode: cleanDigits,
      category: 'CARE_ITEM',
      slot: 'care',
      source: 'unlisted',
      sourceLabel: 'UNLISTED',
      name: 'Unlisted Care Kit',
      origin,
      rarity,
      primaryDna: 'fresh',
      gains: { sugar: 0, protein: 2, fresh: 8, synth: 6 },
      needEffects: { hunger: 0, thirst: 0, happiness: 10, cleanliness: 36, energy: 10 },
      xpGain: XP_TABLE.CARE_ITEM,
      isOffAttributed: false,
      flavor: 'Unlisted Item · Mystery Find (+Cleanliness).',
    };
  }

  return {
    id: `${cleanDigits}-${Date.now()}`,
    barcode: cleanDigits,
    category: 'ARTIFACT',
    slot: 'play',
    source: 'unlisted',
    sourceLabel: 'UNLISTED',
    name: 'Unlisted Gadget',
    origin,
    rarity,
    primaryDna: 'synth',
    gains: { sugar: 0, protein: 0, fresh: 0, synth: 16 },
    needEffects: { hunger: 0, thirst: 0, happiness: 32, cleanliness: 0, energy: -4 },
    xpGain: XP_TABLE.ARTIFACT,
    isOffAttributed: false,
    flavor: 'Unlisted Item · Mystery Find (+Happiness, +Synth DNA).',
  };
}

export async function decodeBarcode(rawBarcode) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const wrap = (item, tier, status) => ({
    ...item,
    _meta: {
      tier,
      status,
      lookupMs: Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0),
    },
  });

  const barcode = String(rawBarcode || '').replace(/\s+/g, '').trim();
  const cleanDigits = barcode.replace(/[^0-9A-Za-z]/g, '') || '000000000000';
  const hash = hashBarcode(cleanDigits);
  const origin = getGs1RegionBadge(cleanDigits);
  const rarity = rollRarity(hash);
  const p3 = Number(cleanDigits.slice(0, 3));

  // TIER 1: Instant offline prefix rules
  if (p3 === 978 || p3 === 979) {
    return wrap({
      id: `${cleanDigits}-${Date.now()}`,
      barcode: cleanDigits,
      category: 'BOOK',
      slot: 'play',
      source: 'isbn',
      sourceLabel: 'ISBN',
      name: BOOK_MODULES[hash % BOOK_MODULES.length],
      origin,
      rarity,
      primaryDna: hash % 2 === 0 ? 'synth' : 'fresh',
      gains: { sugar: 0, protein: 0, fresh: 8, synth: 14 },
      needEffects: { hunger: 0, thirst: 0, happiness: 34, cleanliness: 0, energy: -4 },
      xpGain: XP_TABLE.BOOK_PERIODICAL,
      isOffAttributed: false,
      flavor: 'Knowledge module for Playtime (+Happiness, +Synth DNA).',
    }, 'ISBN', 'hit');
  }

  if (p3 === 977) {
    return wrap({
      id: `${cleanDigits}-${Date.now()}`,
      barcode: cleanDigits,
      category: 'PERIODICAL',
      slot: 'play',
      source: 'issn',
      sourceLabel: 'ISSN',
      name: ZINE_THEMES[hash % ZINE_THEMES.length],
      origin,
      rarity,
      primaryDna: 'synth',
      gains: { sugar: 6, protein: 0, fresh: 0, synth: 14 },
      needEffects: { hunger: 0, thirst: 0, happiness: 30, cleanliness: 0, energy: -2 },
      xpGain: XP_TABLE.BOOK_PERIODICAL,
      isOffAttributed: false,
      flavor: 'Data zine for Playtime (+Happiness, +Synth DNA).',
    }, 'ISSN', 'hit');
  }

  if (p3 >= 200 && p3 <= 299) {
    return wrap({
      id: `${cleanDigits}-${Date.now()}`,
      barcode: cleanDigits,
      category: 'MARKET_FOOD',
      slot: 'feed',
      source: 'market',
      sourceLabel: 'LOCAL',
      name: 'Fresh Market Ration',
      origin,
      rarity,
      primaryDna: 'fresh',
      gains: { sugar: 2, protein: 8, fresh: 20, synth: 0 },
      needEffects: { hunger: 38, thirst: 6, happiness: 6, cleanliness: 0, energy: 10 },
      xpGain: XP_TABLE.FOOD_SUGAR_OR_MARKET,
      isOffAttributed: false,
      flavor: 'Crisp local produce (+Hunger, +Fresh DNA).',
    }, 'LOCAL', 'hit');
  }

  // Separated External Cache Check
  const cached = getExtCachedProduct(cleanDigits, MISS_CACHE_TTL_MS);
  if (cached) {
    if (cached.isMiss) {
      return wrap(buildUnlistedFallback(cleanDigits, hash, origin, rarity), 'UNLISTED', '404');
    }
    if (cached.source === 'off') return wrap(mapOffProduct(cached.product, cleanDigits, origin, rarity), 'OFF', 'hit');
    if (cached.source === 'obf') return wrap(mapObfProduct(cached.product, cleanDigits, origin, rarity), 'OBF', 'hit');
    if (cached.source === 'opf') return wrap(mapOpfProduct(cached.product, cleanDigits, origin, rarity), 'OPF', 'hit');
  }

  // Offline Check: skip remote lookups immediately
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return wrap(buildUnlistedFallback(cleanDigits, hash, origin, rarity), 'UNLISTED', 'error');
  }

  // TIER 2A: Open Food Facts
  const offRes = await queryOpenDb(
    OFF_BASE_URL,
    cleanDigits,
    'product_name,nutriments,nova_group,categories_tags'
  );
  if (offRes.status === 'hit') {
    const cleanProd = {
      product_name: offRes.product.product_name || 'Lab Ration',
      nutriments: offRes.product.nutriments || {},
      nova_group: offRes.product.nova_group || 3,
      categories_tags: Array.isArray(offRes.product.categories_tags) ? offRes.product.categories_tags : [],
    };
    setExtCachedProduct(cleanDigits, { source: 'off', isMiss: false, product: cleanProd });
    return wrap(mapOffProduct(cleanProd, cleanDigits, origin, rarity), 'OFF', 'hit');
  }
  if (offRes.status === 'error') {
    return wrap(buildUnlistedFallback(cleanDigits, hash, origin, rarity), 'UNLISTED', 'timeout');
  }

  // TIER 2B: Open Beauty Facts (only when OFF returned clean not_found)
  const obfRes = await queryOpenDb(
    OBF_BASE_URL,
    cleanDigits,
    'product_name,categories_tags,brands'
  );
  if (obfRes.status === 'hit') {
    const cleanProd = {
      product_name: obfRes.product.product_name || '',
      brands: obfRes.product.brands || '',
      categories_tags: Array.isArray(obfRes.product.categories_tags) ? obfRes.product.categories_tags : [],
    };
    setExtCachedProduct(cleanDigits, { source: 'obf', isMiss: false, product: cleanProd });
    return wrap(mapObfProduct(cleanProd, cleanDigits, origin, rarity), 'OBF', 'hit');
  }
  if (obfRes.status === 'error') {
    return wrap(buildUnlistedFallback(cleanDigits, hash, origin, rarity), 'UNLISTED', 'timeout');
  }

  // TIER 2C: Open Products Facts (only when OFF & OBF returned clean not_found)
  const opfRes = await queryOpenDb(
    OPF_BASE_URL,
    cleanDigits,
    'product_name,categories_tags,brands'
  );
  if (opfRes.status === 'hit') {
    const cleanProd = {
      product_name: opfRes.product.product_name || '',
      brands: opfRes.product.brands || '',
      categories_tags: Array.isArray(opfRes.product.categories_tags) ? opfRes.product.categories_tags : [],
    };
    setExtCachedProduct(cleanDigits, { source: 'opf', isMiss: false, product: cleanProd });
    return wrap(mapOpfProduct(cleanProd, cleanDigits, origin, rarity), 'OPF', 'hit');
  }

  // Cache clean 3-DB miss for MISS_CACHE_TTL_MS (do not cache network errors)
  if (opfRes.status === 'not_found') {
    setExtCachedProduct(cleanDigits, { isMiss: true });
    return wrap(buildUnlistedFallback(cleanDigits, hash, origin, rarity), 'UNLISTED', '404');
  }

  // TIER 3: Honest deterministic Unlisted Item fallback
  return wrap(buildUnlistedFallback(cleanDigits, hash, origin, rarity), 'UNLISTED', 'timeout');
}
