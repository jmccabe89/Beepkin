// Central configuration for the virtual lab specimen application.
// Keep the commercial title in APP_TITLE until finalized.

export const APP_TITLE = 'SPECIMEN_LAB_DEV';
export const STUDIO_NAME = 'Sporadically Intelligent Development';
export const APP_VERSION = '0.1.0';

export const PALETTE = {
  BG_ABYSS: '#091116',
  BG_PANEL: '#0F1B24',
  BG_CARD: '#13222E',
  CYAN_FRESH: '#24B0EC',
  RED_PROTEIN: '#E0242A',
  AMBER_SUGAR: '#F7A61C',
  TEXT_WHITE: '#FFFFFF',
  SLATE_MUTED: '#94A3B8',
  OUTLINE_DARK: '#060B0F',
};

// Open Food Facts endpoint configuration.
// Keep IS_PRODUCTION = false during development to use the OFF staging server.
export const IS_PRODUCTION = false;
export const OFF_STAGING_URL = 'https://world.openfoodfacts.net';
export const OFF_PROD_URL = 'https://world.openfoodfacts.org';
export const OFF_BASE_URL = IS_PRODUCTION ? OFF_PROD_URL : OFF_STAGING_URL;
export const OBF_BASE_URL = 'https://world.openbeautyfacts.org';
export const OPF_BASE_URL = 'https://world.openproductsfacts.org';

// Staging server basic auth (used only when targeting world.openfoodfacts.net in dev)
export const OFF_STAGING_AUTH = 'Basic ' + btoa('off:off');

// Client-side rate limit & network safety (shared across open-db calls)
export const OFF_RATE_LIMIT_MAX_PER_MIN = 15;
export const OFF_REQUEST_TIMEOUT_MS = 3500;
export const MISS_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h TTL for 404 misses

// Gameplay timings & thresholds
export const SCAN_COOLDOWN_MS = 48 * 60 * 60 * 1000; // 48h per unique barcode
export const DAILY_SCAN_LIMIT = 5; // Max scans per calendar day
export const INVENTORY_CAPS = {
  feed: 6,
  drink: 4,
  play: 4,
  care: 4,
};
export const CRYO_GRACE_BASE_HOURS = 30; // Hours without food before Cryo-Sleep
export const CRYO_BUFFER_BONUS_HOURS = 18; // Extra hours with Cryo Buffer Coil chip

// Fast first hook: Stage 1 -> Stage 2 at 350 XP + 2 active days, Stage 2 -> Stage 3 at 1050 XP + 7 active days
export const MORPH_THRESHOLDS = {
  STAGE_2_XP: 350,
  STAGE_2_DAYS: 2,
  STAGE_3_XP: 1050,
  STAGE_3_DAYS: 7,
};

export const BOND_THRESHOLDS = {
  BOND_XP: 250,
  ADULT_ACTIVE_DAYS: 2,
};

// Rare Bonus Egg Drops & 6-Slot Basket
export const EGG_BASKET_CAP = 6;
export const EGG_DROP_UNIQUE = 0.15;
export const EGG_DROP_REPEAT = 0.08;
export const EGG_PITY_SCANS = 15;

// Back-compat alias
export const EVOLUTION_THRESHOLDS = {
  TIER_2_SCANS: 2,
  TIER_3_SCANS: 6,
};

// Differentiated XP payouts & anti-spam caps
export const XP_TABLE = {
  FOOD_FRESH: 30,
  FOOD_PROTEIN: 25,
  BOOK_PERIODICAL: 24,
  DRINK_HEALTHY: 18,
  FOOD_SUGAR_OR_MARKET: 16,
  CARE_ITEM: 16,
  ARTIFACT: 14,
  DRINK_SUGARY: 12,
  LAB_RATION: 10,
  WELL_RESTED_WAKE: 10,
  PET_TOSS: 2,
  PET_TOSS_DAILY_CAP: 5,
  MINI_GAME_REWARD_CAP: 3,
  MINI_GAME_XP_MIN: 8,
  MINI_GAME_XP_MAX: 24,
  TAP_WATER: 0,
  NOVEL_BARCODE_BONUS: 10,
  NEED_MATCH_MULT: 1.25,
  BALANCED_DAY_BONUS: 20,
};

export const DEV_TEST_CONTROLS = !IS_PRODUCTION;

// Meadow Pack Entitlement & Unlockable Habitats
export const MEADOW_PACK_PRICE_LABEL = '£4.99';
export const HABITATS = [
  { id: 'meadow', name: 'Sunlit Meadow', free: true },
  { id: 'cove', name: 'Seaside Cove', free: false },
  { id: 'camp', name: 'Pine Camp', free: false },
  { id: 'balcony', name: 'Cosy Balcony', free: false },
];

// Feature flags
export const FEATURES = {
  ENABLE_CAMERA_SCANNER: true,
  ENABLE_PHOTO_MODE: true,
  ENABLE_WEB_SHARE: true,
  ENABLE_SOUND_DEFAULT: true,
};
