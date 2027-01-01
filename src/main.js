import {
  APP_TITLE,
  STUDIO_NAME,
  INVENTORY_CAPS,
  EGG_BASKET_CAP,
  DEV_TEST_CONTROLS,
  XP_TABLE,
  MORPH_THRESHOLDS,
  HABITATS,
  MEADOW_PACK_PRICE_LABEL,
} from './config.js';
import {
  hasMeadowPack,
  canUseHabitat,
  requestPurchaseMeadowPack,
  restorePurchases,
} from './game/entitlements.js';
import { loadState, saveState, resetState } from './state/store.js';
import { generatePixelSpecimen } from './pixelPet/generator.js';
import { renderPixelSpecimen, drawHatchEgg } from './pixelPet/renderer.js';
import { renderHabitat, getSimulatedWeather } from './pixelPet/habitats.js';
import { computeSkyAstro } from './pixelPet/skyAstro.js';
import { renderPixelEgg, TAPERED_EGG_MATRIX } from './pixelPet/eggs.js';
import { PetMotionController } from './pixelPet/motion.js';
import { MeadowSanctuary } from './meadow/meadow.js';
import { getGradSpriteEntry } from './meadow/spriteCache.js';
import { decodeBarcode, SAMPLE_BARCODES, getGs1RegionBadge } from './game/decoder.js';
import { BarcodeScannerSession } from './barcode/scanner.js';
import { updateNeedsAndCryo, deriveMood } from './game/needs.js';
import { createEggFromBarcode, rollEggDrop } from './game/eggs.js';
import {
  syncDailyScans,
  getDailyScanInfo,
  getMsUntilLocalMidnight,
  formatResetCountdown,
  checkBarcodeCooldown,
  isTrayFull,
  storeItemInTray,
  replaceItemInTray,
  recordImmediateUseScan,
  removeTrayItem,
  isLabRationAvailable,
} from './game/inventory.js';
import {
  syncDailyXpCaps,
  recordActiveDay,
  computeMorphReady,
  computeBondReady,
  getMorphProgressInfo,
  applyItemUse,
  applyFreeAction,
  applyMiniGameResult,
  triggerMorph,
  convertEggToXp,
  sendToMeadow,
  hatchEggFromBasket,
  getPetName,
  getDisplayName,
  pickUniquePetName,
  renameActivePet,
  renameAlbumPet,
  PET_NAMES,
  formatArchetypeLabel,
  getArchetypeLabel,
  getDominantDna,
  DNA_COLORS,
  DNA_COZY_LABELS,
} from './game/evolution.js';
import {
  setSoundEnabled,
  unlockAudio,
  isAudioUnlocked,
  playClick,
  playScan,
  playHatch,
  playEat,
  playDrink,
  playPlay,
  playPetPat,
  playStageTap,
  playBrush,
  playCure,
  playSleepToggle,
  playEggConvert,
  playMoodSfx,
  playEvolve,
  playCryoWake,
  playMorphPulse,
  playSmokePoof,
  playGraduationFarewell,
  playGraduationDeparture,
  playGraduationArrive,
  playEggWiggle,
  playEggCrack,
  playCatchChime,
  playMiniGameFinish,
} from './audio/sfx.js';
import { MiniGameSession } from './game/minigames.js';

// DOM Elements
const btnBasketOpen = document.getElementById('btn-basket-open');
const basketCountText = document.getElementById('basket-count-text');
const specimenLabel = document.getElementById('specimen-label');
const specimenLabelText = document.getElementById('specimen-label-text');
const specimenPencil = document.getElementById('specimen-pencil');
const btnSound = document.getElementById('btn-sound');
const btnSettingsOpen = document.getElementById('btn-settings-open');
const btnMeadowSettings = document.getElementById('btn-meadow-settings');

const heroStage = document.getElementById('hero-stage');
const habitatCanvas = document.getElementById('habitat-canvas');
const habitatCtx = habitatCanvas.getContext('2d');
const moodPill = document.getElementById('mood-pill');
const thoughtBubble = document.getElementById('thought-bubble');
const thoughtBubbleIcon = document.getElementById('thought-bubble-icon');
const floatingXpEl = document.getElementById('floating-xp');
const petCanvas = document.getElementById('pet-canvas');
const petCtx = petCanvas.getContext('2d');
const stageStatusChip = document.getElementById('stage-status-chip');

const morphBarWrap = document.getElementById('morph-bar-wrap');
const morphBarLabel = document.getElementById('morph-bar-label');
const morphBarSub = document.getElementById('morph-bar-sub');
const morphBarFill = document.getElementById('morph-bar-fill');
const btnMorphReady = document.getElementById('btn-morph-ready');

const miniToast = document.getElementById('mini-toast');

const actionButtons = {
  feed: document.getElementById('btn-tray-feed'),
  drink: document.getElementById('btn-tray-drink'),
  play: document.getElementById('btn-tray-play'),
  care: document.getElementById('btn-tray-care'),
};
const countLabels = {
  feed: document.getElementById('count-feed'),
  drink: document.getElementById('count-drink'),
  play: document.getElementById('count-play'),
  care: document.getElementById('count-care'),
};

const traySlideWrap = document.getElementById('tray-slide-wrap');
const trayDrawer = document.getElementById('tray-drawer');
const trayTitle = document.getElementById('tray-title');
const trayPoolPill = document.getElementById('tray-pool-pill');
const trayList = document.getElementById('tray-list');
const trayFreeStrip = document.getElementById('tray-free-strip');
const btnTrayClose = document.getElementById('btn-tray-close');

function closeTray() {
  openTraySlot = null;
  trayTransitionUntil = Date.now() + 260;
  traySlideWrap.classList.remove('open');
}

const btnScanOpen = document.getElementById('btn-scan-open');
const scanCtaLabel = document.getElementById('scan-cta-label');
const scanQuotaPill = document.getElementById('scan-quota-pill');

const scanModal = document.getElementById('scan-modal');
const btnScanTorch = document.getElementById('btn-scan-torch');
const btnScanClose = document.getElementById('btn-scan-close');
const scannerVideo = document.getElementById('scanner-video');
const scannerStatus = document.getElementById('scanner-status');
const manualBarcode = document.getElementById('manual-barcode');
const btnManualSubmit = document.getElementById('btn-manual-submit');
const sampleSelect = document.getElementById('sample-select');
const btnSampleUse = document.getElementById('btn-sample-use');

const fullTrayModal = document.getElementById('full-tray-modal');
const fullTrayTitle = document.getElementById('full-tray-title');
const fullTrayDesc = document.getElementById('full-tray-desc');
const btnFullUseNow = document.getElementById('btn-full-use-now');
const fullTrayReplaceList = document.getElementById('full-tray-replace-list');
const btnFullCancel = document.getElementById('btn-full-cancel');

// Basket, Rehome, Basket-Full & Meadow Modals
const basketModal = document.getElementById('basket-modal');
const basketModalTitle = document.getElementById('basket-modal-title');
const basketStatusBanner = document.getElementById('basket-status-banner');
const basketStatusText = document.getElementById('basket-status-text');
const btnBasketMeadow = document.getElementById('btn-basket-meadow');
const basketList = document.getElementById('basket-list');
const btnBasketClose = document.getElementById('btn-basket-close');

const scanResultModal = document.getElementById('scan-result-modal');
const scanResSource = document.getElementById('scan-res-source');
const scanResNovel = document.getElementById('scan-res-novel');
const scanResMs = document.getElementById('scan-res-ms');
const btnScanResClose = document.getElementById('btn-scan-res-close');
const scanResIconWrap = document.getElementById('scan-res-icon-wrap');
const scanResName = document.getElementById('scan-res-name');
const scanResMeta = document.getElementById('scan-res-meta');
const scanResFlavor = document.getElementById('scan-res-flavor');
const scanResPills = document.getElementById('scan-res-pills');
const scanResEggBanner = document.getElementById('scan-res-egg-banner');
const scanResEggCanvas = document.getElementById('scan-res-egg-canvas');
const scanResEggCtx = scanResEggCanvas.getContext('2d');
const scanResEggTitle = document.getElementById('scan-res-egg-title');
const scanResEggSub = document.getElementById('scan-res-egg-sub');
const btnScanResUse = document.getElementById('btn-scan-res-use');
const btnScanResKeep = document.getElementById('btn-scan-res-keep');
const btnScanResReplace = document.getElementById('btn-scan-res-replace');
const btnScanResAgain = document.getElementById('btn-scan-res-again');
const btnScanResCancel = document.getElementById('btn-scan-res-cancel');

const rehomeModal = document.getElementById('rehome-modal');
const rehomeDesc = document.getElementById('rehome-desc');
const btnRehomeCancel = document.getElementById('btn-rehome-cancel');
const btnRehomeConfirm = document.getElementById('btn-rehome-confirm');

const basketFullModal = document.getElementById('basket-full-modal');
const basketFullDesc = document.getElementById('basket-full-desc');
const basketFullNewCard = document.getElementById('basket-full-new-card');
const basketFullReplaceList = document.getElementById('basket-full-replace-list');
const btnBasketFullConvert = document.getElementById('btn-basket-full-convert');

const meadowModal = document.getElementById('meadow-modal');
const meadowSummary = document.getElementById('meadow-summary');
const btnMeadowCancel = document.getElementById('btn-meadow-cancel');
const btnConfirmMeadow = document.getElementById('btn-confirm-meadow');

// INFO & SETTINGS Modals
const infoModal = document.getElementById('info-modal');
const btnInfoClose = document.getElementById('btn-info-close');
const settingsModal = document.getElementById('settings-modal');
const btnSettingsClose = document.getElementById('btn-settings-close');
const devToolsDetails = document.getElementById('dev-tools-details');
const infoDay = document.getElementById('info-day');
const infoTier = document.getElementById('info-tier');
const infoMood = document.getElementById('info-mood');
const infoXp = document.getElementById('info-xp');
const infoLegacy = document.getElementById('info-legacy');
const infoEvoSummary = document.getElementById('info-evo-summary');
const infoEvoStrip = document.getElementById('info-evo-strip');
const infoSkyReadout = document.getElementById('info-sky-readout');
const infoScansTitle = document.getElementById('info-scans-title');
const infoCooldownList = document.getElementById('info-cooldown-list');
const btnTestMood = document.getElementById('btn-test-mood');
const btnTestUnwell = document.getElementById('btn-test-unwell');
const btnTestArchetype = document.getElementById('btn-test-archetype');
const btnTestWeather = document.getElementById('btn-test-weather');
const btnTestTime = document.getElementById('btn-test-time');
const btnTestSeason = document.getElementById('btn-test-season');
const btnTestMoon = document.getElementById('btn-test-moon');
const btnTestGrad = document.getElementById('btn-test-grad');
const btnTestGradFx = document.getElementById('btn-test-grad-fx');
const btnTestEgg = document.getElementById('btn-test-egg');
const btnTestMorph = document.getElementById('btn-test-morph');
const btnTestMorphFx = document.getElementById('btn-test-morph-fx');
const btnTestHatchFx = document.getElementById('btn-test-hatch-fx');
const btnTestUnlock = document.getElementById('btn-test-unlock');
const locationsGrid = document.getElementById('locations-grid');
const habitatPreviewBar = document.getElementById('habitat-preview-bar');
const habitatPreviewLabel = document.getElementById('habitat-preview-label');
const btnHabitatPreviewUnlock = document.getElementById('btn-habitat-preview-unlock');
const btnHabitatPreviewKeep = document.getElementById('btn-habitat-preview-keep');
const btnTestCryo = document.getElementById('btn-test-cryo');
const btnFieldTestToggle = document.getElementById('btn-field-test-toggle');
const fieldTestSummary = document.getElementById('field-test-summary');
const btnFieldTestCopy = document.getElementById('btn-field-test-copy');
const btnFieldTestClear = document.getElementById('btn-field-test-clear');

const gradDoneModal = document.getElementById('graduation-done-modal');
const gradDoneTitle = document.getElementById('grad-done-title');
const gradDoneCanvas = document.getElementById('grad-done-canvas');
const gradDoneCtx = gradDoneCanvas.getContext('2d');
const gradDoneLabel = document.getElementById('grad-done-label');
const gradDoneDay = document.getElementById('grad-done-day');
const btnGradVisit = document.getElementById('btn-grad-visit');
const btnGradNext = document.getElementById('btn-grad-next');

const hatchDoneModal = document.getElementById('hatch-done-modal');
const hatchDoneTitle = document.getElementById('hatch-done-title');
const hatchDoneCanvas = document.getElementById('hatch-done-canvas');
const hatchDoneCtx = hatchDoneCanvas.getContext('2d');
const hatchDonePills = document.getElementById('hatch-done-pills');
const btnHatchDoneHi = document.getElementById('btn-hatch-done-hi');
const btnHatchDoneRename = document.getElementById('btn-hatch-done-rename');

const minigameHud = document.getElementById('minigame-hud');
const mgScorePill = document.getElementById('mg-score-pill');
const mgStreakPill = document.getElementById('mg-streak-pill');
const mgTimerTrack = document.getElementById('mg-timer-track');
const mgTimerFill = document.getElementById('mg-timer-fill');
const mgRoundDots = document.getElementById('mg-round-dots');
const btnMgQuit = document.getElementById('btn-mg-quit');
const minigameReadyBanner = document.getElementById('minigame-ready-banner');

const minigameDoneModal = document.getElementById('minigame-done-modal');
const mgDoneTitle = document.getElementById('mg-done-title');
const mgDoneBestBadge = document.getElementById('mg-done-best-badge');
const mgDoneCanvas = document.getElementById('mg-done-canvas');
const mgDoneCtx = mgDoneCanvas.getContext('2d');
const mgDoneStats = document.getElementById('mg-done-stats');
const mgDoneRewards = document.getElementById('mg-done-rewards');
const btnMgAgain = document.getElementById('btn-mg-again');
const btnMgDone = document.getElementById('btn-mg-done');

// Morph Verification & Celebration Modals
const morphModal = document.getElementById('morph-modal');
const morphModalStage = document.getElementById('morph-modal-stage');
const morphPreviewCanvas = document.getElementById('morph-preview-canvas');
const morphPreviewCtx = morphPreviewCanvas.getContext('2d');
const morphTraitPill = document.getElementById('morph-trait-pill');
const morphPurePill = document.getElementById('morph-pure-pill');
const btnMorphConfirm = document.getElementById('btn-morph-confirm');
const btnMorphCancel = document.getElementById('btn-morph-cancel');

const morphDoneModal = document.getElementById('morph-done-modal');
const morphDoneCanvas = document.getElementById('morph-done-canvas');
const morphDoneCtx = morphDoneCanvas.getContext('2d');
const morphDoneLabel = document.getElementById('morph-done-label');
const btnMorphDoneClose = document.getElementById('btn-morph-done-close');
const btnResetSave = document.getElementById('btn-reset-save');

// Meadow Sanctuary, Keepsake & Roster DOM
const btnMeadowChip = document.getElementById('btn-meadow-chip');
const meadowPetCount = document.getElementById('meadow-pet-count');
const meadowScreen = document.getElementById('meadow-screen');
const btnMeadowBack = document.getElementById('btn-meadow-back');
const btnRosterOpen = document.getElementById('btn-roster-open');
const meadowStage = document.getElementById('meadow-stage');
const meadowHabitatCanvas = document.getElementById('meadow-habitat-canvas');
const meadowHabitatCtx = meadowHabitatCanvas.getContext('2d');
const meadowPetCanvas = document.getElementById('meadow-pet-canvas');
const meadowPetCtx = meadowPetCanvas.getContext('2d');
const btnMeadowLeft = document.getElementById('btn-meadow-left');
const btnMeadowRight = document.getElementById('btn-meadow-right');

const keepsakeModal = document.getElementById('keepsake-modal');
const btnKeepsakeClose = document.getElementById('btn-keepsake-close');
const keepsakeCanvas = document.getElementById('keepsake-canvas');
const keepsakeCtx = keepsakeCanvas.getContext('2d');
const keepsakeName = document.getElementById('keepsake-name');
const keepsakeNameText = document.getElementById('keepsake-name-text');
const renameModal = document.getElementById('rename-modal');
const renameInput = document.getElementById('rename-input');
const btnRenameSave = document.getElementById('btn-rename-save');
const btnRenameShuffle = document.getElementById('btn-rename-shuffle');
const btnRenameCancel = document.getElementById('btn-rename-cancel');
const keepsakePath = document.getElementById('keepsake-path');
const keepsakePure = document.getElementById('keepsake-pure');
const keepsakeLegacy = document.getElementById('keepsake-legacy');
const keepsakeMeta = document.getElementById('keepsake-meta');
const keepsakeEvoStrip = document.getElementById('keepsake-evo-strip');
const btnKeepsakePin = document.getElementById('btn-keepsake-pin');
const btnKeepsakeRemove = document.getElementById('btn-keepsake-remove');

const rosterModal = document.getElementById('roster-modal');
const rosterTitle = document.getElementById('roster-title');
const rosterFreeBanner = document.getElementById('roster-free-banner');
const btnMeadowPreview = document.getElementById('btn-meadow-preview');
const btnOpenUnlock = document.getElementById('btn-open-unlock');
const btnRosterSort = document.getElementById('btn-roster-sort');
const btnRosterClose = document.getElementById('btn-roster-close');
const rosterList = document.getElementById('roster-list');

const meadowHintText = document.getElementById('meadow-hint-text');
const meadowFooterBar = document.getElementById('meadow-footer-bar');
const meadowPreviewBar = document.getElementById('meadow-preview-bar');
const btnMeadowPreviewBack = document.getElementById('btn-meadow-preview-back');
const btnMeadowUnlock = document.getElementById('btn-meadow-unlock');

const unlockModal = document.getElementById('unlock-modal');
const unlockPriceBadge = document.getElementById('unlock-price-badge');
const unlockBillingNote = document.getElementById('unlock-billing-note');
const btnUnlockClose = document.getElementById('btn-unlock-close');
const btnUnlockBuy = document.getElementById('btn-unlock-buy');
const btnUnlockRestore = document.getElementById('btn-unlock-restore');

document.getElementById('about-app-title').textContent = APP_TITLE;
document.getElementById('about-studio').textContent = STUDIO_NAME;
document.title = `${APP_TITLE} · Virtual Lab Specimen`;

if (DEV_TEST_CONTROLS) {
  devToolsDetails.classList.remove('hidden');
  btnTestMorph.classList.remove('hidden');
  btnTestMorphFx.classList.remove('hidden');
  btnTestHatchFx.classList.remove('hidden');
  btnTestGradFx.classList.remove('hidden');
  btnTestEgg.classList.remove('hidden');
  btnTestMood.classList.remove('hidden');
  btnTestUnwell.classList.remove('hidden');
  btnTestArchetype.classList.remove('hidden');
  btnTestWeather.classList.remove('hidden');
  btnTestTime.classList.remove('hidden');
  btnTestSeason.classList.remove('hidden');
  btnTestMoon.classList.remove('hidden');
  btnTestGrad.classList.remove('hidden');
}

SAMPLE_BARCODES.forEach((item) => {
  const opt = document.createElement('option');
  opt.value = item.code;
  opt.textContent = `${item.label} [${item.code}]`;
  sampleSelect.appendChild(opt);
});

let state = syncDailyXpCaps(syncDailyScans(updateNeedsAndCryo(loadState())));
state.morphReady = state.specimen ? computeMorphReady(state) : null;
saveState(state);
setSoundEnabled(state.soundOn);

let activeSpecimen = null;
let openTraySlot = null;
let pendingFullItem = null;
let pendingOverflowEgg = null;
let pendingRehomeIndex = null;
let basketSparkle = false;
let pokeBoostUntil = 0;
let toastTimer = null;
let eggCanvases = [];
let debugMoodOverride = null;
let debugArchetypeOverride = null;
let debugWeatherOverride = null;
let debugTimeOverride = null; // null | 'sunrise' | 'midday' | 'sunset' | 'midnight'
let debugSeasonOverride = null; // null | 'winter' | 'equinox' | 'summer'
let debugMoonOverride = null; // null | 0 | 0.12 | 0.25 | 0.38 | 0.5 | 0.72
let meadowOpen = false;
let meadowSparkle = false;
let activeKeepsakeGrad = null;
let keepsakeSpecimen = null;
let rosterSortFavorites = false;
const motion = new PetMotionController();
const meadow = new MeadowSanctuary({
  onSelectPet: (grad) => openKeepsakeModal(grad),
});

const DEBUG_MOOD_CYCLE = [null, 'Happy', 'Content', 'Hungry', 'Thirsty', 'Bored', 'Messy', 'Sleepy'];
const DEBUG_ARCHETYPE_CYCLE = [null, 'bunny', 'walker', 'crawler', 'blob', 'cap', 'wisp', 'flyer', 'star'];
const DEBUG_WEATHER_CYCLE = [null, 'clear', 'cloudy', 'rain', 'snow'];
const DEBUG_TIME_CYCLE = [null, 'sunrise', 'midday', 'sunset', 'midnight'];
const DEBUG_SEASON_CYCLE = [null, 'winter', 'equinox', 'summer'];
const DEBUG_MOON_CYCLE = [null, 0, 0.12, 0.25, 0.38, 0.5, 0.72];

function getEffectiveAstro() {
  const now = new Date();
  const dayOfYear =
    debugSeasonOverride === 'winter'
      ? 355
      : debugSeasonOverride === 'equinox'
        ? 81
        : debugSeasonOverride === 'summer'
          ? 172
          : undefined;

  const baseAstro = computeSkyAstro(now, {
    dayOfYear,
    moonPhase: debugMoonOverride ?? undefined,
  });

  if (!debugTimeOverride) return baseAstro;

  const hour =
    debugTimeOverride === 'sunrise'
      ? baseAstro.sunriseHour + 0.3
      : debugTimeOverride === 'midday'
        ? baseAstro.solarNoon
        : debugTimeOverride === 'sunset'
          ? baseAstro.sunsetHour - 0.3
          : 0.5;

  return computeSkyAstro(now, {
    hour,
    dayOfYear,
    moonPhase: debugMoonOverride ?? undefined,
  });
}
const MOOD_BUBBLE_MAP = {
  Happy: { lowNeed: null, bubbleIcon: null },
  Content: { lowNeed: null, bubbleIcon: null },
  Hungry: { lowNeed: 'feed', bubbleIcon: 'feed' },
  Thirsty: { lowNeed: 'drink', bubbleIcon: 'drink' },
  Bored: { lowNeed: 'play', bubbleIcon: 'play' },
  Messy: { lowNeed: 'care', bubbleIcon: 'care' },
  Sleepy: { lowNeed: 'care', bubbleIcon: 'sleep' },
  Unwell: { lowNeed: 'care', bubbleIcon: 'unwell_cold' },
  Tummy: { lowNeed: 'drink', bubbleIcon: 'unwell_tummy' },
};

function getEffectiveMoodInfo() {
  if (!state.specimen) return { mood: 'Dormant', lowNeed: null, bubbleIcon: null };
  if (debugMoodOverride) {
    const map = MOOD_BUBBLE_MAP[debugMoodOverride] || { lowNeed: null, bubbleIcon: null };
    return { mood: debugMoodOverride, ...map };
  }
  return deriveMood(state);
}

let activeActionClip = null; // { kind, startAt, duration, meta }

function playAction(kind, meta = {}, duration = 1350) {
  activeActionClip = {
    kind,
    meta,
    startAt: performance.now(),
    duration,
  };
}

function getActiveActionClip(nowPerf) {
  if (!activeActionClip) return null;
  const elapsed = nowPerf - activeActionClip.startAt;
  if (elapsed >= activeActionClip.duration) {
    activeActionClip = null;
    return null;
  }
  return {
    kind: activeActionClip.kind,
    meta: activeActionClip.meta,
    progress: Math.max(0, Math.min(1, elapsed / activeActionClip.duration)),
  };
}

function showToast(msg, isError = false) {
  miniToast.textContent = msg;
  miniToast.classList.toggle('error', isError);
  miniToast.classList.remove('hidden');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    miniToast.classList.add('hidden');
  }, 1800);
}

function showFloatingXp(xpAwarded, tags = []) {
  const tagText = tags.length > 0 ? ` · ${tags.join(' · ')}` : '';
  floatingXpEl.textContent = `+${xpAwarded} XP${tagText}`;
  floatingXpEl.classList.toggle('cap', xpAwarded === 0);
  floatingXpEl.classList.remove('hidden');
  void floatingXpEl.offsetWidth;
  floatingXpEl.style.animation = 'none';
  void floatingXpEl.offsetWidth;
  floatingXpEl.style.animation = '';
}

function rebuildSpecimen() {
  if (!state.specimen) {
    activeSpecimen = null;
    return;
  }
  activeSpecimen = generatePixelSpecimen(state.specimen.seed, {
    size: 32,
    tier: state.tier,
    evoHistory: state.evoHistory,
    archetypeOverride: debugArchetypeOverride,
  });
  motion.reset(activeSpecimen.traits.archetype);
}

function syncUI() {
  state = syncDailyXpCaps(syncDailyScans(state));
  const moodInfo = getEffectiveMoodInfo();
  const scanInfo = getDailyScanInfo(state);
  const morphInfo = getMorphProgressInfo(state);
  const basketCount = (state.basket || []).length;

  // Top bar
  basketCountText.textContent = `${basketCount}/${EGG_BASKET_CAP}`;
  btnBasketOpen.classList.toggle('sparkle', basketSparkle);
  specimenLabel.disabled = !state.specimen;
  specimenPencil.classList.toggle('hidden', !state.specimen);
  specimenLabelText.textContent = state.specimen
    ? getArchetypeLabel(state)
    : basketCount > 0
      ? 'PICK AN EGG'
      : 'AWAITING SCAN';

  btnSound.textContent = state.soundOn ? 'SFX ON' : 'SFX OFF';
  btnSound.classList.toggle('active', state.soundOn);

  // Mood pill, stepped-pixel cloud bubble & status chip inside meadow window
  if (!state.specimen) {
    moodPill.classList.add('hidden');
    thoughtBubble.classList.add('hidden');
    stageStatusChip.textContent =
      basketCount > 0 ? 'OPEN BASKET TO HATCH AN EGG' : 'SCAN ANY BARCODE TO HATCH';
    stageStatusChip.classList.remove('hidden');
  } else {
    moodPill.textContent = moodInfo.mood.toUpperCase();
    moodPill.classList.remove('hidden');
    const isActuallyAsleep = Boolean(state.isSleeping || state.cryoSleep || moodInfo.mood === 'Cryo-Sleep');
    updateThoughtBubbleSvg(isActuallyAsleep ? null : moodInfo.bubbleIcon);

    if (state.cryoSleep || moodInfo.mood === 'Cryo-Sleep') {
      stageStatusChip.textContent = 'CRYO-SLEEP · TAP FEED FOR LAB RATION';
      stageStatusChip.classList.remove('hidden');
    } else if (state.isSleeping) {
      stageStatusChip.textContent = 'SLEEPING · TAP CARE TO WAKE';
      stageStatusChip.classList.remove('hidden');
    } else {
      stageStatusChip.classList.add('hidden');
    }
    maybeAnnounceMood(moodInfo.mood);
  }

  // Slim Morph / Bond Progress Bar
  if (!state.specimen) {
    morphBarWrap.classList.add('hidden');
    btnMorphReady.classList.add('hidden');
  } else if (morphInfo.morphReady) {
    morphBarWrap.classList.add('hidden');
    btnMorphReady.textContent = `READY TO MORPH! · STAGE ${morphInfo.morphReady}`;
    btnMorphReady.classList.remove('hidden');
  } else if (morphInfo.isBond && morphInfo.bondReady) {
    morphBarWrap.classList.add('hidden');
    btnMorphReady.textContent = 'SEND TO MEADOW!';
    btnMorphReady.classList.remove('hidden');
  } else {
    btnMorphReady.classList.add('hidden');
    morphBarWrap.classList.remove('hidden');
    if (morphInfo.isBond) {
      morphBarLabel.textContent = `BOND · ${morphInfo.bondXp} / ${morphInfo.targetXp} XP`;
      morphBarFill.style.width = `${morphInfo.pct}%`;
    } else {
      morphBarLabel.textContent = `STAGE ${morphInfo.stage} · ${morphInfo.xp} / ${morphInfo.targetXp} XP`;
      morphBarFill.style.width = `${morphInfo.pct}%`;
    }
    if (morphInfo.waitingOnDays) {
      morphBarSub.textContent = `DAY ${morphInfo.activeDaysCount}/${morphInfo.requiredDays} GATE`;
      morphBarSub.classList.remove('hidden');
    } else {
      morphBarSub.textContent = '';
      morphBarSub.classList.add('hidden');
    }
    morphBarFill.style.backgroundColor = morphInfo.leadingDnaColor;
  }

  // Action row
  ['feed', 'drink', 'play', 'care'].forEach((slot) => {
    const btn = actionButtons[slot];
    const items = state.inventories?.[slot] || [];
    const cap = INVENTORY_CAPS[slot];
    countLabels[slot].textContent = `${items.length}/${cap}`;
    btn.disabled = !state.specimen || Boolean(activeMiniGame);
    btn.classList.toggle('active', openTraySlot === slot);
    btn.classList.toggle('need-low', Boolean(state.specimen && moodInfo.lowNeed === slot));
  });

  // Bottom bar
  const { needsFreeHatch, isFieldTest, scansExhausted } = getScanCtaState(scanInfo);
  if (needsFreeHatch) {
    btnScanOpen.classList.remove('is-depleted');
    btnScanOpen.removeAttribute('aria-disabled');
    scanCtaLabel.textContent = 'SCAN TO HATCH';
    scanQuotaPill.classList.add('hidden');
  } else if (isFieldTest) {
    btnScanOpen.classList.remove('is-depleted');
    btnScanOpen.removeAttribute('aria-disabled');
    scanCtaLabel.textContent = 'SCAN BARCODE';
    scanQuotaPill.textContent = 'TEST';
    scanQuotaPill.classList.remove('hidden');
  } else if (scansExhausted) {
    btnScanOpen.classList.add('is-depleted');
    btnScanOpen.setAttribute('aria-disabled', 'true');
    scanCtaLabel.textContent = 'DAILY SCANS USED';
    scanQuotaPill.textContent = formatResetCountdown(getMsUntilLocalMidnight());
    scanQuotaPill.classList.remove('hidden');
  } else {
    btnScanOpen.classList.remove('is-depleted');
    btnScanOpen.removeAttribute('aria-disabled');
    scanCtaLabel.textContent = 'SCAN BARCODE';
    scanQuotaPill.textContent = `${scanInfo.remaining}/${scanInfo.limit}`;
    scanQuotaPill.classList.remove('hidden');
  }

  if (openTraySlot) {
    renderTray(openTraySlot);
  }

  syncInfoModal(moodInfo, scanInfo, morphInfo);
}

function syncInfoModal(moodInfo, scanInfo, morphInfo) {
  infoDay.textContent = `DAY ${state.day} (${morphInfo.activeDaysCount} ACTIVE)`;
  infoTier.textContent = state.specimen ? `STAGE ${state.tier}` : 'POD';
  infoMood.textContent = moodInfo.mood.toUpperCase();
  infoLegacy.classList.toggle('hidden', !state.legacyPerk);

  if (!state.specimen) {
    infoXp.textContent = 'XP 0';
    infoEvoSummary.textContent = 'Hatch a specimen to begin tracking Morph History.';
  } else if (state.tier === 1) {
    infoXp.textContent = `XP ${state.xp} / ${morphInfo.targetXp}`;
    infoEvoSummary.textContent = `Morph History: Stage 1 · Stage 2 at ${morphInfo.targetXp} XP & ${morphInfo.requiredDays} active days.`;
  } else if (state.tier === 2) {
    infoXp.textContent = `XP ${state.xp} / ${morphInfo.targetXp}`;
    infoEvoSummary.textContent = `Morph History: Stage 2 (${(state.evoHistory.t2 || 'fresh').toUpperCase()}) · Stage 3 at ${morphInfo.targetXp} XP & ${morphInfo.requiredDays} active days.`;
  } else {
    infoXp.textContent = `BOND ${state.bondXp || 0} / ${morphInfo.targetXp}`;
    infoEvoSummary.textContent = `Morph History: ${(state.evoHistory.t2 || 'fresh').toUpperCase()} → ${(state.evoHistory.t3 || 'fresh').toUpperCase()} (Adult)`;
  }

  const n = state.needs || {};
  [
    ['hunger', n.hunger ?? 85],
    ['thirst', n.thirst ?? 85],
    ['happiness', n.happiness ?? 85],
    ['cleanliness', n.cleanliness ?? 90],
    ['energy', n.energy ?? 90],
  ].forEach(([key, val]) => {
    document.getElementById(`need-${key}`).style.width = `${val}%`;
    document.getElementById(`need-${key}-val`).textContent = String(val);
  });

  const maxDna = Math.max(40, state.stats.sugar, state.stats.protein, state.stats.fresh, state.stats.synth);
  ['sugar', 'protein', 'fresh', 'synth'].forEach((k) => {
    const v = state.stats[k] || 0;
    document.getElementById(`dna-${k}`).style.width = `${Math.min(100, (v / maxDna) * 100)}%`;
    document.getElementById(`dna-${k}-val`).textContent = String(v);
  });

  const album = state.album || [];
  btnMeadowChip.textContent = `MEADOW · ${album.length} ▸`;
  btnMeadowChip.classList.toggle('hidden', album.length === 0);
  btnMeadowChip.classList.toggle('sparkle', meadowSparkle);
  meadowPetCount.textContent = `${album.length} PET${album.length === 1 ? '' : 'S'}`;
  btnRosterOpen.textContent = `ROSTER (${album.length})`;

  infoScansTitle.textContent = `DAILY SCANS (${scanInfo.used} / ${scanInfo.limit} USED)`;
  const astro = getEffectiveAstro();
  const timeLabel = debugTimeOverride
    ? debugTimeOverride[0].toUpperCase() + debugTimeOverride.slice(1)
    : astro.isDaylight
      ? 'Daylight'
      : 'Night';
  const monthStr =
    debugSeasonOverride === 'winter'
      ? 'Dec'
      : debugSeasonOverride === 'equinox'
        ? 'Mar'
        : debugSeasonOverride === 'summer'
          ? 'Jun'
          : new Date().toLocaleString('en-US', { month: 'short' });
  infoSkyReadout.textContent = `Sky: ${timeLabel} · ${monthStr} · ${astro.moonPhaseName} (${Math.round(astro.elevationDeg)}°)`;
  const now = Date.now();
  const activeCooldowns = Object.entries(state.cooldowns || {})
    .map(([code, ts]) => ({ code, check: checkBarcodeCooldown({ cooldowns: { [code]: ts } }, code, now) }))
    .filter((entry) => entry.check.blocked)
    .slice(0, 6);

  if (activeCooldowns.length === 0) {
    infoCooldownList.textContent = 'No barcodes on 48h cooldown yet.';
  } else {
    infoCooldownList.innerHTML = activeCooldowns
      .map((e) => `<div><code>${e.code}</code> · ${e.check.formatted} left</div>`)
      .join('');
  }
}

// --- 6-Slot Egg Basket Rendering ---
function buildEggCardElement(egg, { showHatch = false, showRehome = false, onHatch, onRehome, replaceLabel = null }) {
  const card = document.createElement('div');
  card.className = 'egg-card';

  const canvas = document.createElement('canvas');
  canvas.className = 'egg-canvas';
  canvas.width = 52;
  canvas.height = 52;
  eggCanvases.push({ canvas, ctx: canvas.getContext('2d'), egg });

  const dateStr = new Date(egg.foundAt || Date.now()).toLocaleDateString();
  const meta = document.createElement('div');
  meta.className = 'egg-meta';
  meta.innerHTML = `
    <p class="egg-title">${egg.archetypeFeel}</p>
    <p class="egg-sub">
      <span class="tray-badge ${egg.rarity === 'RARE' || egg.rarity === 'ANOMALY' ? 'amber' : ''}">${egg.rarity}</span>
      ${egg.quirkHint}<br/>
      #${egg.suffix} · ${egg.origin} · ${egg.category} · ${dateStr}
    </p>
  `;

  const actions = document.createElement('div');
  actions.className = 'egg-actions';

  if (showHatch) {
    const isLocked = Boolean(state.specimen);
    const hatchBtn = document.createElement('button');
    hatchBtn.type = 'button';
    hatchBtn.className = isLocked ? 'btn-chip hatch-locked' : 'btn-chip active';
    hatchBtn.textContent = 'HATCH';
    hatchBtn.setAttribute('aria-disabled', isLocked ? 'true' : 'false');
    hatchBtn.addEventListener('click', () => {
      if (state.specimen) {
        playClick();
        basketStatusBanner.classList.remove('banner-shake');
        void basketStatusBanner.offsetWidth;
        basketStatusBanner.classList.add('banner-shake');
        showToast(`One active pet at a time — send ${getDisplayName(state.specimen)} to the Meadow first!`, true);
        return;
      }
      onHatch();
    });
    actions.appendChild(hatchBtn);
  }

  if (showRehome) {
    const rehomeBtn = document.createElement('button');
    rehomeBtn.type = 'button';
    rehomeBtn.className = 'btn-chip';
    rehomeBtn.textContent = replaceLabel || 'REHOME';
    rehomeBtn.addEventListener('click', onRehome);
    actions.appendChild(rehomeBtn);
  }

  card.appendChild(canvas);
  card.appendChild(meta);
  if (actions.children.length > 0) card.appendChild(actions);
  return card;
}

function renderBasketModal() {
  eggCanvases = [];
  const basket = state.basket || [];
  basketModalTitle.textContent = `EGG BASKET (${basket.length}/${EGG_BASKET_CAP})`;

  if (state.specimen) {
    const petName = getDisplayName(state.specimen);
    const bondReady = state.tier === 3 && computeBondReady(state);
    basketStatusBanner.classList.remove('hidden', 'banner-shake');
    if (bondReady) {
      basketStatusText.textContent = `${petName} is ready for the Meadow! Send them off to hatch an egg.`;
      btnBasketMeadow.classList.remove('hidden');
    } else {
      basketStatusText.textContent = `${petName} is keeping you company! Raise them to Stage 3 and send them to the Meadow to hatch another egg.`;
      btnBasketMeadow.classList.add('hidden');
    }
  } else {
    basketStatusBanner.classList.add('hidden');
    btnBasketMeadow.classList.add('hidden');
  }

  basketList.innerHTML = '';

  if (basket.length === 0) {
    basketList.innerHTML = `<p style="font-size:12px;color:var(--ink-muted);margin:4px 0;">Your Egg Basket is empty. Scan barcodes to find rare bonus eggs!</p>`;
    return;
  }

  basket.forEach((egg, idx) => {
    const el = buildEggCardElement(egg, {
      showHatch: true,
      showRehome: true,
      onHatch: () => handleHatchFromBasket(idx),
      onRehome: () => openRehomeConfirm(idx),
    });
    basketList.appendChild(el);
  });
}

function openBasketModal() {
  if (activeMorph || activeGraduation || activeHatch) return;
  if (openTraySlot) closeTray();
  playClick();
  basketSparkle = false;
  renderBasketModal();
  basketModal.classList.remove('hidden');
  syncUI();
}

btnBasketMeadow.addEventListener('click', () => {
  basketModal.classList.add('hidden');
  openMeadowModal();
});

function openRehomeConfirm(idx) {
  const egg = state.basket?.[idx];
  if (!egg) return;
  pendingRehomeIndex = idx;
  rehomeDesc.innerHTML = `Rehome this <strong>${egg.rarity}</strong> <strong>${egg.archetypeFeel}</strong> egg (#${egg.suffix})? This cannot be undone.`;
  rehomeModal.classList.remove('hidden');
}

btnRehomeCancel.addEventListener('click', () => {
  pendingRehomeIndex = null;
  rehomeModal.classList.add('hidden');
});

btnRehomeConfirm.addEventListener('click', () => {
  if (pendingRehomeIndex === null) return;
  const nextBasket = [...(state.basket || [])];
  const [removed] = nextBasket.splice(pendingRehomeIndex, 1);
  state.basket = nextBasket;
  pendingRehomeIndex = null;
  saveState(state);
  rehomeModal.classList.add('hidden');
  renderBasketModal();
  syncUI();
  if (removed) showToast(`Rehomed ${removed.archetypeFeel} egg.`);
});

function handleHatchFromBasket(idx) {
  if (state.specimen || activeHatch) return;
  const { nextState, hatchedEgg } = hatchEggFromBasket(state, idx);
  if (!hatchedEgg) return;
  state = nextState;
  saveState(state);
  basketModal.classList.add('hidden');
  if (openTraySlot) closeTray();
  rebuildSpecimen();
  startHatchSequence(hatchedEgg, {
    isPreview: false,
    displayName: getDisplayName(state.specimen),
    postSpecimen: activeSpecimen,
  });
}

function openBasketFullPrompt(newEgg) {
  pendingOverflowEgg = newEgg;
  eggCanvases = [];
  basketFullDesc.textContent = `You found a ${newEgg.rarity} ${newEgg.archetypeFeel} egg, but your Basket is full (6/6)! Rehome an existing egg or convert this egg into +20 XP.`;
  basketFullNewCard.innerHTML = '';
  basketFullNewCard.appendChild(buildEggCardElement(newEgg, {}));

  basketFullReplaceList.innerHTML = '';
  (state.basket || []).forEach((existing, idx) => {
    const el = buildEggCardElement(existing, {
      showRehome: true,
      replaceLabel: 'SWAP',
      onRehome: () => {
        const nextBasket = [...(state.basket || [])];
        nextBasket[idx] = pendingOverflowEgg;
        state.basket = nextBasket;
        pendingOverflowEgg = null;
        saveState(state);
        basketFullModal.classList.add('hidden');
        syncUI();
        showToast('Swapped new egg into Basket!');
      },
    });
    basketFullReplaceList.appendChild(el);
  });

  basketFullModal.classList.remove('hidden');
}

btnBasketFullConvert.addEventListener('click', () => {
  if (!pendingOverflowEgg) return;
  pendingOverflowEgg = null;
  state = convertEggToXp(state, 20);
  saveState(state);
  basketFullModal.classList.add('hidden');
  syncUI();
  playEggConvert();
  showFloatingXp(20, ['EGG CONVERT']);
  showToast('Converted bonus egg into +20 XP!');
});

// --- Stage 3 Send to Meadow Modal ---
function openMeadowModal() {
  if (openTraySlot) closeTray();
  if (!state.specimen || state.tier !== 3) return;
  const path = `${(state.evoHistory?.t2 || 'fresh').toUpperCase()} → ${(state.evoHistory?.t3 || 'fresh').toUpperCase()}`;
  meadowSummary.innerHTML = `
    <strong>${getArchetypeLabel(state)}</strong><br/>
    Seed: <code>${state.specimen.seed}</code><br/>
    Days Together: <strong>${state.day}</strong> · Morph Path: <strong>${path}</strong>
  `;
  meadowModal.classList.remove('hidden');
}

btnMeadowCancel.addEventListener('click', () => {
  meadowModal.classList.add('hidden');
});

let activeGraduation = null;
let gradDoneSpecimen = null;
let activeGradDoneId = null;

function startGraduationSequence({ preSpecimen, gradEntry, displayName, isPure, isPreview }) {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
  activeGraduation = {
    startAt: performance.now(),
    duration: reduced ? 1000 : 3100,
    arrivedAt: reduced ? 700 : 2250,
    arrived: false,
    departedSoundPlayed: false,
    preSpecimen,
    gradEntry,
    displayName,
    isPure,
    isPreview,
    reducedMotion: reduced,
  };
  playGraduationFarewell();
}

function openGraduationDoneModal(gradEntry) {
  if (!gradEntry) return;
  activeGradDoneId = gradEntry.id;
  const sprite = getGradSpriteEntry(gradEntry, 4);
  gradDoneSpecimen = sprite.specimen;
  const displayName = gradEntry.name || getPetName(gradEntry.seed);
  const evoLabel = formatArchetypeLabel(displayName, 3, gradEntry.evoHistory).split(' · ')[1] || 'Wild';
  gradDoneTitle.textContent = `${displayName} joined the Meadow!`;
  gradDoneLabel.textContent = evoLabel;
  gradDoneDay.textContent = `DAY ${gradEntry.day || 1}`;
  btnGradVisit.textContent = hasMeadowPack(state) ? 'VISIT IN MEADOW' : 'VIEW IN ALBUM';
  btnGradNext.textContent = (state.basket || []).length > 0 ? 'NEXT EGG' : 'DONE';
  gradDoneModal.classList.remove('hidden');
}

btnGradVisit.addEventListener('click', () => {
  const targetId = activeGradDoneId;
  gradDoneModal.classList.add('hidden');
  gradDoneSpecimen = null;
  activeGradDoneId = null;
  if (!hasMeadowPack(state)) {
    openAlbumModal();
    return;
  }
  openMeadowScreen();
  if (targetId) meadow.panToPet(targetId);
});

btnGradNext.addEventListener('click', () => {
  gradDoneModal.classList.add('hidden');
  gradDoneSpecimen = null;
  activeGradDoneId = null;
  if ((state.basket || []).length > 0) {
    openBasketModal();
  }
});

btnConfirmMeadow.addEventListener('click', () => {
  if (activeGraduation || activeMorph || !state.specimen) return;
  const preSpecimen = activeSpecimen;
  const displayName = getDisplayName(state.specimen);
  const isPure = state.evoHistory?.t2 && state.evoHistory.t2 === state.evoHistory.t3;

  state = sendToMeadow(state);
  saveState(state);
  const gradEntry = state.album?.[0] || null;

  meadowModal.classList.add('hidden');
  closeTray();
  rebuildSpecimen();

  startGraduationSequence({
    preSpecimen,
    gradEntry,
    displayName,
    isPure: Boolean(isPure),
    isPreview: false,
  });
});

// --- Trays ---
function getTrayPixelSvg(slot, item) {
  if (slot === 'feed') {
    const col = item?.gains?.sugar >= (item?.gains?.fresh || 0) ? '#FFC04D' : item?.gains?.protein >= (item?.gains?.fresh || 0) ? '#FF7A85' : '#6BE0B5';
    return `<svg width="22" height="22" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><rect x="6" y="1" width="1" height="2" fill="#4A344D"/><rect x="7" y="1" width="2" height="1" fill="#3EA87A"/><rect x="3" y="3" width="6" height="1" fill="${col}"/><rect x="2" y="4" width="8" height="4" fill="${col}"/><rect x="3" y="8" width="6" height="2" fill="${col}"/><rect x="3" y="4" width="2" height="2" fill="#FFFDF9"/></svg>`;
  }
  if (slot === 'drink') {
    return `<svg width="22" height="22" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><rect x="3" y="2" width="6" height="1" fill="#4A344D"/><rect x="3" y="3" width="6" height="7" fill="#6ECBF5"/><rect x="4" y="3" width="2" height="5" fill="#EFF9FF"/><rect x="3" y="10" width="6" height="1" fill="#4A344D"/></svg>`;
  }
  if (slot === 'play') {
    if (item?.kind === 'BOOK' || item?.kind === 'PERIODICAL') {
      return `<svg width="22" height="22" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><rect x="1" y="3" width="4" height="6" fill="#FFFDF9"/><rect x="7" y="3" width="4" height="6" fill="#FFFDF9"/><rect x="5" y="3" width="2" height="6" fill="#8E63C9"/><rect x="1" y="9" width="10" height="1" fill="#4A344D"/></svg>`;
    }
    return `<svg width="22" height="22" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><rect x="4" y="1" width="4" height="1" fill="#8E63C9"/><rect x="2" y="2" width="1" height="1" fill="#8E63C9"/><rect x="3" y="2" width="2" height="1" fill="#FFFDF9"/><rect x="5" y="2" width="3" height="1" fill="#8E63C9"/><rect x="8" y="2" width="2" height="1" fill="#FFD166"/><rect x="2" y="3" width="1" height="1" fill="#8E63C9"/><rect x="3" y="3" width="1" height="1" fill="#FFFDF9"/><rect x="4" y="3" width="3" height="1" fill="#8E63C9"/><rect x="7" y="3" width="2" height="1" fill="#FFD166"/><rect x="9" y="3" width="1" height="1" fill="#FF8AA8"/><rect x="1" y="4" width="5" height="1" fill="#8E63C9"/><rect x="6" y="4" width="2" height="1" fill="#FFD166"/><rect x="8" y="4" width="3" height="1" fill="#FF8AA8"/><rect x="1" y="5" width="4" height="1" fill="#8E63C9"/><rect x="5" y="5" width="2" height="1" fill="#FFD166"/><rect x="7" y="5" width="4" height="1" fill="#FF8AA8"/><rect x="1" y="6" width="3" height="1" fill="#8E63C9"/><rect x="4" y="6" width="2" height="1" fill="#FFD166"/><rect x="6" y="6" width="5" height="1" fill="#FF8AA8"/><rect x="1" y="7" width="2" height="1" fill="#8E63C9"/><rect x="3" y="7" width="2" height="1" fill="#FFD166"/><rect x="5" y="7" width="6" height="1" fill="#FF8AA8"/><rect x="2" y="8" width="2" height="1" fill="#FFD166"/><rect x="4" y="8" width="6" height="1" fill="#FF8AA8"/><rect x="2" y="9" width="1" height="1" fill="#FFD166"/><rect x="3" y="9" width="7" height="1" fill="#FF8AA8"/><rect x="4" y="10" width="4" height="1" fill="#FF8AA8"/></svg>`;
  }
  return `<svg width="24" height="22" viewBox="0 0 13 12" shape-rendering="crispEdges" aria-hidden="true"><rect x="2" y="1" width="3" height="1" fill="#3EA87A"/><rect x="8" y="1" width="3" height="1" fill="#3EA87A"/><rect x="1" y="2" width="2" height="1" fill="#3EA87A"/><rect x="3" y="2" width="1" height="1" fill="#FFFDF9"/><rect x="4" y="2" width="2" height="1" fill="#3EA87A"/><rect x="7" y="2" width="4" height="1" fill="#3EA87A"/><rect x="11" y="2" width="1" height="1" fill="#2B855E"/><rect x="1" y="3" width="10" height="1" fill="#3EA87A"/><rect x="11" y="3" width="1" height="1" fill="#2B855E"/><rect x="1" y="4" width="5" height="1" fill="#3EA87A"/><rect x="6" y="4" width="1" height="1" fill="#FFFDF9"/><rect x="7" y="4" width="4" height="1" fill="#3EA87A"/><rect x="11" y="4" width="1" height="1" fill="#2B855E"/><rect x="1" y="5" width="4" height="1" fill="#3EA87A"/><rect x="5" y="5" width="3" height="1" fill="#FFFDF9"/><rect x="8" y="5" width="3" height="1" fill="#3EA87A"/><rect x="11" y="5" width="1" height="1" fill="#2B855E"/><rect x="2" y="6" width="4" height="1" fill="#3EA87A"/><rect x="6" y="6" width="1" height="1" fill="#FFFDF9"/><rect x="7" y="6" width="2" height="1" fill="#3EA87A"/><rect x="9" y="6" width="2" height="1" fill="#2B855E"/><rect x="3" y="7" width="4" height="1" fill="#3EA87A"/><rect x="7" y="7" width="3" height="1" fill="#2B855E"/><rect x="4" y="8" width="2" height="1" fill="#3EA87A"/><rect x="6" y="8" width="3" height="1" fill="#2B855E"/><rect x="5" y="9" width="1" height="1" fill="#3EA87A"/><rect x="6" y="9" width="2" height="1" fill="#2B855E"/><rect x="6" y="10" width="1" height="1" fill="#2B855E"/></svg>`;
}

let lastAnnouncedMood = null;
const moodSfxCooldowns = {};
let lastPetHitBox = null;
let lastDirectPatAt = 0;
let drowsyWobbleUntil = 0;

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', unlockAudio, { once: true, passive: true });
  window.addEventListener('keydown', unlockAudio, { once: true, passive: true });
}

function maybeAnnounceMood(mood) {
  if (!state.specimen || !mood || activeHatch || activeMorph || activeGraduation) return;
  if (mood === lastAnnouncedMood) return;
  lastAnnouncedMood = mood;
  if (!isAudioUnlocked()) return;
  const now = Date.now();
  if (now - (moodSfxCooldowns[mood] || 0) < 45000) return;
  moodSfxCooldowns[mood] = now;
  playMoodSfx(mood);
}

function playItemThematicSfx(slot, subKind, cured) {
  if (slot === 'feed') playEat();
  else if (slot === 'drink') playDrink();
  else if (slot === 'play') playPlay(subKind);
  else if (slot === 'care') playBrush();
  if (cured) playCure();
}

function getShortSourceTag(item) {
  const src = item.source || '';
  if (src === 'off') return 'OFF';
  if (src === 'obf') return 'BEAUTY';
  if (src === 'opf') return 'PRODUCT';
  if (item.kind === 'BOOK' || item.kind === 'PERIODICAL') return 'ISBN';
  return '?';
}

function renderTray(slot) {
  trayTitle.textContent = `${slot.toUpperCase()} TRAY`;
  if (slot !== 'play') trayPoolPill.classList.add('hidden');
  trayList.innerHTML = '';
  trayFreeStrip.innerHTML = '';
  trayList.className = slot === 'feed' ? 'tray-grid-feed' : 'tray-grid-row';
  traySlideWrap.classList.add('open');

  const cap = INVENTORY_CAPS[slot] || 4;
  const items = state.inventories?.[slot] || [];

  for (let i = 0; i < cap; i++) {
    const item = items[i];
    if (!item) {
      const emptyEl = document.createElement('div');
      emptyEl.className = 'tray-tile empty';
      emptyEl.innerHTML = '<span style="font-size:11px;color:#b8a4bc;">·</span>';
      trayList.appendChild(emptyEl);
      continue;
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className =
      highlightedTraySlot === slot && highlightedTrayIndex === i ? 'tray-tile highlight' : 'tray-tile';
    const shortName = String(item.name || 'Item').split(/\s+/).slice(0, 2).join(' ');
    btn.innerHTML = `
      <span class="tray-tile-src">${getShortSourceTag(item)}</span>
      ${getTrayPixelSvg(slot, item)}
      <span class="tray-tile-name">${shortName}</span>
      <span class="tray-tile-xp">+${item.xpGain ?? 16} XP</span>
    `;
    btn.title = `${item.name} · ${item.flavor || ''}`;
    btn.addEventListener('click', () => handleConsumeTrayItem(slot, i));
    trayList.appendChild(btn);
  }

  // Pinned Free Baseline Actions Strip
  if (slot === 'feed') {
    const avail = isLabRationAvailable(state);
    const freeBtn = document.createElement('button');
    freeBtn.type = 'button';
    freeBtn.className = 'tray-free-btn';
    freeBtn.disabled = !avail;
    freeBtn.innerHTML = `
      <span style="font-size:12px;font-weight:700;">Lab Ration <span style="font-size:10px;color:var(--ink-muted);font-weight:500;">(+40 Hunger)</span></span>
      <span class="tray-badge ${avail ? '' : 'amber'}">${avail ? '1 Free' : 'Used'}</span>
    `;
    freeBtn.addEventListener('click', () => handleFreeAction('lab_ration'));
    trayFreeStrip.appendChild(freeBtn);
  } else if (slot === 'drink') {
    const freeBtn = document.createElement('button');
    freeBtn.type = 'button';
    freeBtn.className = 'tray-free-btn';
    freeBtn.innerHTML = `
      <span style="font-size:12px;font-weight:700;">Tap Water <span style="font-size:10px;color:var(--ink-muted);font-weight:500;">(+30 Thirst)</span></span>
      <span class="tray-badge">Free</span>
    `;
    freeBtn.addEventListener('click', () => handleFreeAction('tap_water'));
    trayFreeStrip.appendChild(freeBtn);
  } else if (slot === 'play') {
    const usedRewards = state.dailyXpCaps?.miniGameRewardsCount || 0;
    const rewardCap = XP_TABLE.MINI_GAME_REWARD_CAP ?? 3;
    const leftRewards = Math.max(0, rewardCap - usedRewards);
    trayPoolPill.textContent = leftRewards > 0 ? `${leftRewards}/${rewardCap} XP` : `FUN MODE · 0/${rewardCap} XP`;
    trayPoolPill.classList.toggle('fun', leftRewards === 0);
    trayPoolPill.classList.remove('hidden');

    const bests = state.miniGameBests || {};
    const grid = document.createElement('div');
    grid.className = 'tray-play-grid';

    const games = [
      {
        id: 'catch',
        label: 'Catch',
        best: bests.catch || 0,
        svg: `<svg width="20" height="20" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><rect x="5" y="1" width="2" height="2" fill="#FFD166"/><rect x="3" y="3" width="6" height="2" fill="#FFD166"/><rect x="1" y="4" width="10" height="2" fill="#FFD166"/><rect x="2" y="6" width="8" height="2" fill="#FFD166"/><rect x="3" y="8" width="2" height="2" fill="#FFD166"/><rect x="7" y="8" width="2" height="2" fill="#FFD166"/><rect x="5" y="4" width="2" height="2" fill="#FFFDF9"/></svg>`,
      },
      {
        id: 'bounce',
        label: 'Bounce',
        best: bests.bounce || 0,
        svg: getTrayPixelSvg('play', {}),
      },
      {
        id: 'peekaboo',
        label: 'Peekaboo',
        best: bests.peekaboo || 0,
        svg: `<svg width="20" height="20" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><rect x="3" y="3" width="6" height="1" fill="#3EA87A"/><rect x="2" y="4" width="8" height="2" fill="#6BE0B5"/><rect x="1" y="6" width="10" height="3" fill="#3EA87A"/><rect x="2" y="9" width="8" height="1" fill="#2B855E"/><rect x="4" y="5" width="1" height="1" fill="#FFA8C2"/><rect x="8" y="6" width="1" height="1" fill="#FFA8C2"/></svg>`,
      },
    ];

    games.forEach((g) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tray-play-btn';
      btn.innerHTML = `
        ${g.svg}
        <span class="tray-play-label">${g.label}</span>
        <span class="tray-play-best">BEST ${g.best}</span>
      `;
      btn.addEventListener('click', () => launchMiniGame(g.id));
      grid.appendChild(btn);
    });
    trayFreeStrip.appendChild(grid);
  } else if (slot === 'care') {
    const sleeping = Boolean(state.isSleeping);
    const isDay = getEffectiveAstro().isDaylight;
    const sleepLabel = sleeping ? 'Wake' : isDay ? 'Nap' : 'Sleep';

    const sleepBtn = document.createElement('button');
    sleepBtn.type = 'button';
    sleepBtn.className = 'tray-free-btn';
    sleepBtn.disabled = Boolean(state.cryoSleep);
    sleepBtn.innerHTML = `
      <span style="font-size:12px;font-weight:700;">${sleepLabel}</span>
      <span class="tray-badge">${sleeping ? 'Resume' : 'Rest'}</span>
    `;
    sleepBtn.addEventListener('click', () => handleFreeAction('toggle_sleep'));
    trayFreeStrip.appendChild(sleepBtn);

    const brushBtn = document.createElement('button');
    brushBtn.type = 'button';
    brushBtn.className = 'tray-free-btn';
    brushBtn.disabled = Boolean(state.cryoSleep);
    brushBtn.innerHTML = `
      <span style="font-size:12px;font-weight:700;">Brush</span>
      <span class="tray-badge">+15 Clean</span>
    `;
    brushBtn.addEventListener('click', () => handleFreeAction('brush'));
    trayFreeStrip.appendChild(brushBtn);
  }
}

function handleFreeAction(actionType) {
  const { nextState, xpAwarded, tags, cured, wokeFromCryo } = applyFreeAction(state, actionType);
  state = nextState;
  saveState(state);

  if (wokeFromCryo) {
    playCryoWake();
    playAction('cryo');
  } else if (actionType === 'lab_ration') {
    playEat();
  } else if (actionType === 'tap_water') {
    playDrink();
    if (cured) playCure();
  } else if (actionType === 'pet_toss') {
    playPlay('pet_toss');
  } else if (actionType === 'brush') {
    playBrush();
    if (cured) playCure();
  } else if (actionType === 'toggle_sleep') {
    playSleepToggle(Boolean(state.isSleeping), tags.includes('WELL RESTED!'));
  }

  pokeBoostUntil = Date.now() + 700;

  if (actionType === 'lab_ration') {
    if (!wokeFromCryo) playAction('feed', { dna: 'synth' });
    showFloatingXp(xpAwarded, tags);
  } else if (actionType === 'tap_water') {
    if (!wokeFromCryo) playAction('drink');
    showFloatingXp(0, cured ? ['SOOTHED!'] : ['+30 THIRST']);
  } else if (actionType === 'pet_toss') {
    playAction('play', { subKind: 'pet' });
    showFloatingXp(xpAwarded, xpAwarded === 0 ? ['DAILY CAP'] : tags);
  } else if (actionType === 'brush') {
    playAction('care', { cured });
    showFloatingXp(0, ['+15 CLEAN']);
  } else if (actionType === 'toggle_sleep' && (xpAwarded > 0 || tags.length > 0)) {
    showFloatingXp(xpAwarded, tags);
  }

  syncUI();
}

function handleConsumeTrayItem(slot, idx) {
  const item = state.inventories?.[slot]?.[idx];
  if (!item) return;

  const afterRemove = removeTrayItem(state, slot, idx);
  const { nextState, xpAwarded, tags, cured, wokeFromCryo } = applyItemUse(afterRemove, item);
  state = nextState;
  saveState(state);

  rebuildSpecimen();
  syncUI();
  showFloatingXp(xpAwarded, tags);

  const domDna = Object.entries(item.gains || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || 'fresh';
  const subKind = item.kind === 'BOOK' || item.kind === 'PERIODICAL' ? 'book' : slot === 'play' ? 'artifact' : undefined;

  if (wokeFromCryo) {
    playCryoWake();
    playAction('cryo');
  } else {
    playItemThematicSfx(slot, subKind, cured);
    pokeBoostUntil = Date.now() + 850;
    playAction(slot, { dna: domDna, subKind, cured });
  }
}

let activeMorph = null;
let activeHatch = null;
let activeMiniGame = null;
let lastFinishedGameId = null;
let highlightedTraySlot = null;
let highlightedTrayIndex = -1;
let highlightedTrayTimer = null;
let pendingScanResult = null;

function cleanupMiniGame() {
  if (activeMiniGame) {
    activeMiniGame.destroy();
    activeMiniGame = null;
  }
  heroStage.style.touchAction = '';
  btnScanOpen.disabled = false;
  btnBasketOpen.disabled = false;
  btnSettingsOpen.disabled = false;
  minigameHud.classList.add('hidden');
  minigameReadyBanner.classList.add('hidden');
  syncUI();
}

function openMiniGameDoneModal(res, outcome) {
  const titles = {
    catch: 'Nice Catch!',
    bounce: 'Great Rally!',
    peekaboo: 'Sharp Eyes!',
  };
  mgDoneTitle.textContent = titles[res.gameId] || 'Good Game!';
  mgDoneBestBadge.classList.toggle('hidden', !outcome.isNewBest);

  mgDoneStats.innerHTML = '';
  const bestVal = outcome.nextState.miniGameBests?.[res.gameId] ?? res.rawScore;
  const thirdStat = res.gameId === 'peekaboo' ? `${res.correctCount}/3 FOUND` : `MAX STREAK ${res.maxStreak}`;
  [
    `SCORE ${res.rawScore}`,
    `BEST ${bestVal}`,
    thirdStat,
  ].forEach((txt) => {
    const p = document.createElement('span');
    p.className = 'info-pill';
    p.textContent = txt;
    mgDoneStats.appendChild(p);
  });

  mgDoneRewards.innerHTML = '';
  const xpP = document.createElement('span');
  xpP.className = 'info-pill';
  xpP.style.background = outcome.rewarded ? 'var(--honey-gold)' : 'var(--play-bg)';
  xpP.textContent = outcome.rewarded ? `+${outcome.xpAwarded} XP` : 'Fun Mode · 0 XP';
  mgDoneRewards.appendChild(xpP);

  const hapP = document.createElement('span');
  hapP.className = 'info-pill';
  hapP.style.background = 'var(--care-bg)';
  hapP.textContent = `+${outcome.happinessGain} Happy`;
  mgDoneRewards.appendChild(hapP);

  if (outcome.rewarded && outcome.energyDelta < 0) {
    const enP = document.createElement('span');
    enP.className = 'info-pill';
    enP.textContent = `${outcome.energyDelta} Energy`;
    mgDoneRewards.appendChild(enP);
  }

  minigameDoneModal.classList.remove('hidden');
}

function launchMiniGame(gameId) {
  if (!state.specimen || activeMorph || activeGraduation || activeHatch || activeMiniGame) return;
  const petName = getDisplayName(state.specimen);
  if (state.cryoSleep || state.isSleeping || (state.needs?.energy ?? 100) < 10) {
    playClick();
    showToast(`${petName} is too sleepy — try a quick nap in CARE!`, true);
    return;
  }

  playClick();
  if (openTraySlot) closeTray();
  syncHabitatCanvasSize(true);

  thoughtBubble.classList.add('hidden');
  stageStatusChip.classList.add('hidden');
  moodPill.classList.add('hidden');
  btnMeadowChip.classList.add('hidden');

  heroStage.style.touchAction = 'none';
  btnScanOpen.disabled = true;
  btnBasketOpen.disabled = true;
  btnSettingsOpen.disabled = true;
  Object.values(actionButtons).forEach((b) => {
    b.disabled = true;
  });

  const isPeek = gameId === 'peekaboo';
  mgTimerTrack.classList.toggle('hidden', isPeek);
  mgRoundDots.classList.toggle('hidden', !isPeek);
  minigameHud.classList.remove('hidden');

  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
  activeMiniGame = new MiniGameSession({
    gameId,
    stageEl: heroStage,
    archetype: activeSpecimen?.traits?.archetype || 'walker',
    reducedMotion: reduced,
    onHudUpdate: (hud) => {
      mgScorePill.textContent = `SCORE ${hud.score}`;
      if (hud.streak >= 2) {
        mgStreakPill.textContent = `${hud.streak}×`;
        mgStreakPill.classList.remove('hidden');
      } else {
        mgStreakPill.classList.add('hidden');
      }
      if (!isPeek) {
        mgTimerFill.style.width = `${hud.timePct}%`;
        mgTimerFill.style.background = hud.timePct < 25 ? '#FF7A85' : '#6be0b5';
      } else {
        const dots = mgRoundDots.querySelectorAll('.minigame-round-dot');
        dots.forEach((d, idx) => d.classList.toggle('active', idx < hud.round));
      }
      if (hud.phase === 'countdown') {
        minigameReadyBanner.textContent = hud.countdownText || 'READY!';
        minigameReadyBanner.classList.remove('hidden');
      } else {
        minigameReadyBanner.classList.add('hidden');
      }
    },
    onFinish: (res) => {
      cleanupMiniGame();
      lastFinishedGameId = res.gameId;
      const outcome = applyMiniGameResult(state, res.gameId, res.rawScore, res.normalizedScore, res.maxStreak);
      state = outcome.nextState;
      saveState(state);
      syncUI();
      playMiniGameFinish(outcome.isNewBest);
      openMiniGameDoneModal(res, outcome);
    },
  });
}

btnMgQuit.addEventListener('click', (e) => {
  e.stopPropagation();
  playClick();
  cleanupMiniGame();
});

btnMgDone.addEventListener('click', () => {
  playClick();
  minigameDoneModal.classList.add('hidden');
});

btnMgAgain.addEventListener('click', () => {
  minigameDoneModal.classList.add('hidden');
  if (lastFinishedGameId) launchMiniGame(lastFinishedGameId);
});

function startHatchSequence(eggMeta, { isPreview = false, displayName = null, postSpecimen = null } = {}) {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
  const duration = reduced ? 900 : 2450;
  const popAt = reduced ? 420 : 1150;
  activeHatch = {
    startAt: performance.now(),
    duration,
    popAt,
    popped: false,
    wiggleStep: 0,
    eggMeta,
    postSpecimen: postSpecimen || activeSpecimen,
    displayName: displayName || (state.specimen ? getDisplayName(state.specimen) : getPetName(eggMeta?.seed || '000')),
    isPreview,
    reducedMotion: reduced,
  };
}

function openHatchDoneModal(eggMeta, displayName) {
  hatchDoneTitle.textContent = `${displayName} hatched!`;
  hatchDonePills.innerHTML = '';
  const rar = document.createElement('span');
  rar.className = 'info-pill';
  rar.style.background = eggMeta?.rarity === 'RARE' || eggMeta?.rarity === 'ANOMALY' ? 'var(--honey-gold)' : 'var(--play-bg)';
  rar.textContent = eggMeta?.rarity || 'COMMON';
  hatchDonePills.appendChild(rar);

  const orig = document.createElement('span');
  orig.className = 'info-pill';
  orig.textContent = eggMeta?.archetypeFeel || 'Curious Kin';
  hatchDonePills.appendChild(orig);

  if (eggMeta?.origin) {
    const geo = document.createElement('span');
    geo.className = 'info-pill';
    geo.textContent = `#${eggMeta.suffix || '0000'} · ${eggMeta.origin}`;
    hatchDonePills.appendChild(geo);
  }
  hatchDoneModal.classList.remove('hidden');
}

btnHatchDoneHi.addEventListener('click', () => {
  playClick();
  hatchDoneModal.classList.add('hidden');
  if (state.specimen) {
    showToast(`Say hi to ${getDisplayName(state.specimen)}!`);
  }
});

btnHatchDoneRename.addEventListener('click', () => {
  playClick();
  hatchDoneModal.classList.add('hidden');
  openRenameModal();
});

function renderEvoStrip(containerEl, { seed, currentTier, evoHistory = {}, archetypeOverride = null, pureResonance = false } = {}) {
  if (!containerEl || !seed) return;
  containerEl.innerHTML = '';

  const arrowSvg = `<span class="evo-arrow" aria-hidden="true"><svg width="14" height="10" viewBox="0 0 14 10" shape-rendering="crispEdges"><rect x="0" y="4" width="10" height="2" fill="#4A344D"/><rect x="8" y="2" width="2" height="6" fill="#4A344D"/><rect x="10" y="3" width="2" height="4" fill="#4A344D"/><rect x="12" y="4" width="2" height="2" fill="#4A344D"/></svg></span>`;

  const isPure = Boolean(pureResonance || (evoHistory?.t2 && evoHistory.t2 === evoHistory?.t3));

  [1, 2, 3].forEach((t, idx) => {
    if (idx > 0) {
      containerEl.insertAdjacentHTML('beforeend', arrowSvg);
    }

    const unlocked = t <= currentTier;
    const card = document.createElement('div');
    card.className = `evo-card${t === currentTier ? ' current' : ''}${unlocked ? '' : ' locked'}`;

    const head = document.createElement('span');
    head.className = 'evo-card-head';
    head.textContent = `T${t}`;
    card.appendChild(head);

    if (unlocked) {
      const c = document.createElement('canvas');
      c.className = 'evo-card-canvas';
      c.width = 80;
      c.height = 80;
      const stageEvo =
        t === 1
          ? {}
          : t === 2
            ? { t2: evoHistory?.t2 || null, t3: null }
            : { t2: evoHistory?.t2 || null, t3: evoHistory?.t3 || null };
      const spec = generatePixelSpecimen(seed, {
        size: 32,
        tier: t,
        evoHistory: stageEvo,
        archetypeOverride,
      });
      renderPixelSpecimen(c.getContext('2d'), spec, {
        width: 80,
        height: 80,
        mode: 'color',
        tick: 0,
        animate: false,
        transparentBg: true,
        mood: 'Happy',
        pxSizeOverride: 2,
      });
      card.appendChild(c);
    } else {
      const mys = document.createElement('div');
      mys.className = 'evo-card-mystery';
      mys.textContent = '?';
      card.appendChild(mys);
    }

    const foot = document.createElement('span');
    foot.className = 'evo-card-foot';
    if (t === 1) {
      foot.textContent = 'BABY';
    } else if (t === 2) {
      if (unlocked) {
        const k2 = evoHistory?.t2 || 'fresh';
        foot.textContent = DNA_COZY_LABELS[k2] || 'Wild';
        foot.style.background = DNA_COLORS[k2] || '#6be0b5';
      } else {
        foot.textContent = `${MORPH_THRESHOLDS.STAGE_2_XP} XP · ${MORPH_THRESHOLDS.STAGE_2_DAYS}D`;
      }
    } else {
      if (unlocked) {
        const k3 = evoHistory?.t3 || 'fresh';
        if (isPure) {
          foot.textContent = `PURE ${DNA_COZY_LABELS[k3] || 'Wild'}`.toUpperCase();
          foot.style.background = 'var(--honey-gold)';
        } else {
          foot.textContent = DNA_COZY_LABELS[k3] || 'Kin';
          foot.style.background = DNA_COLORS[k3] || '#6ecbf5';
        }
      } else {
        foot.textContent = `${MORPH_THRESHOLDS.STAGE_3_XP} XP · ${MORPH_THRESHOLDS.STAGE_3_DAYS}D`;
      }
    }
    card.appendChild(foot);
    containerEl.appendChild(card);
  });
}

function startMorphSequence({ preSpecimen, postSpecimen, dnaKey, isPure, isPreview, morphedTo }) {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
  const duration = reduced ? 950 : 2850;
  const swapAt = reduced ? 500 : 1920;
  activeMorph = {
    startAt: performance.now(),
    duration,
    swapAt,
    swapped: false,
    poofPlayed: false,
    revealPlayed: false,
    pulseStep: -1,
    preSpecimen,
    postSpecimen,
    dnaKey,
    dnaColor: DNA_COLORS[dnaKey] || '#6be0b5',
    isPure,
    isPreview,
    morphedTo,
    reducedMotion: reduced,
  };
}

function openMorphConfirmModal() {
  if (!state.specimen || activeMorph) return;
  if (openTraySlot) closeTray();
  const curStage = state.tier || 1;
  const domDna = getDominantDna(state.stats || {});
  const cozy = DNA_COZY_LABELS[domDna] || 'Bloom';
  const isPure = curStage === 2 && state.evoHistory?.t2 === domDna;

  morphModalStage.textContent = `Stage ${curStage} → ${curStage + 1}`;
  morphTraitPill.textContent = `${cozy} Trait`;
  morphTraitPill.style.background = DNA_COLORS[domDna] || '#6be0b5';
  morphPurePill.textContent = `Pure ${cozy}!`;
  morphPurePill.classList.toggle('hidden', !isPure);
  morphModal.classList.remove('hidden');
}

btnMorphCancel.addEventListener('click', () => {
  morphModal.classList.add('hidden');
});

btnMorphConfirm.addEventListener('click', () => {
  if (activeMorph) return;
  if (openTraySlot) closeTray();
  morphModal.classList.add('hidden');

  const preSpecimen = activeSpecimen;
  const domDna = getDominantDna(state.stats || {});
  const isPure = (state.tier || 1) === 2 && state.evoHistory?.t2 === domDna;

  state.isSleeping = false;
  state.cryoSleep = false;
  const { nextState, morphedTo } = triggerMorph(state);
  if (!morphedTo) return;
  state = nextState;
  saveState(state);
  rebuildSpecimen();
  const postSpecimen = activeSpecimen;

  startMorphSequence({
    preSpecimen,
    postSpecimen,
    dnaKey: domDna,
    isPure,
    isPreview: false,
    morphedTo,
  });
});

btnMorphDoneClose.addEventListener('click', () => {
  morphDoneModal.classList.add('hidden');
});

btnMorphReady.addEventListener('click', () => {
  if (activeMorph || activeGraduation || activeHatch) return;
  if (state.tier === 3 && computeBondReady(state)) {
    openMeadowModal();
    return;
  }
  playClick();
  openMorphConfirmModal();
});

// Canvas Drawing (locked to full-color 8-bit pastel + strict 1:1 square habitat pixels)
function drawPod(tick) {
  const w = petCanvas.width;
  const h = petCanvas.height;
  petCtx.save();
  petCtx.imageSmoothingEnabled = false;
  petCtx.clearRect(0, 0, w, h);

  const px = 8;
  const eggW = 12 * px;
  const groundY = Math.round(h * 0.81);
  const bob = Math.round(Math.sin(tick * 0.07) * 3);
  const offX = Math.floor((w - eggW) * 0.5);
  const offY = groundY - 12 * px + bob;

  // Grounded pixel shadow bar
  petCtx.fillStyle = 'rgba(74, 52, 77, 0.22)';
  petCtx.fillRect(offX + 3 * px, groundY + 2, 6 * px, px);

  const colMap = {
    '#': '#4A344D',
    F: '#FFE4A3',
    W: '#FFFDF9',
    S: '#F2B86B',
    P: '#FF85A8',
    B: '#6ECBF5',
  };

  for (let y = 0; y < TAPERED_EGG_MATRIX.length; y++) {
    const row = TAPERED_EGG_MATRIX[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      petCtx.fillStyle = colMap[ch] || '#FFE4A3';
      petCtx.fillRect(offX + x * px, offY + y * px, px, px);
    }
  }

  // Subtle shimmer when Egg Basket has waiting eggs
  if ((state.basket || []).length > 0) {
    const phase = Math.floor(tick / 20) % 2;
    petCtx.fillStyle = phase === 0 ? '#FFE885' : '#FFFDF9';
    petCtx.fillRect(offX + 10 * px, offY + 1 * px, px, px);
    petCtx.fillRect(offX + 11 * px, offY + 2 * px, px, px);
  }

  petCtx.restore();
}

const BUBBLE_ICONS = {
  sleep: `
    <rect x="9" y="5" width="6" height="1" fill="#6B5175"/>
    <rect x="13" y="6" width="1" height="1" fill="#6B5175"/>
    <rect x="12" y="7" width="1" height="1" fill="#6B5175"/>
    <rect x="11" y="8" width="1" height="1" fill="#6B5175"/>
    <rect x="9" y="9" width="6" height="1" fill="#6B5175"/>
    <rect x="17" y="8" width="5" height="1" fill="#6B5175"/>
    <rect x="20" y="9" width="1" height="1" fill="#6B5175"/>
    <rect x="19" y="10" width="1" height="1" fill="#6B5175"/>
    <rect x="18" y="11" width="1" height="1" fill="#6B5175"/>
    <rect x="17" y="12" width="5" height="1" fill="#6B5175"/>
  `,
  cryo: `
    <rect x="9" y="5" width="6" height="1" fill="#6B5175"/>
    <rect x="13" y="6" width="1" height="1" fill="#6B5175"/>
    <rect x="12" y="7" width="1" height="1" fill="#6B5175"/>
    <rect x="11" y="8" width="1" height="1" fill="#6B5175"/>
    <rect x="9" y="9" width="6" height="1" fill="#6B5175"/>
    <rect x="17" y="8" width="5" height="1" fill="#6B5175"/>
    <rect x="20" y="9" width="1" height="1" fill="#6B5175"/>
    <rect x="19" y="10" width="1" height="1" fill="#6B5175"/>
    <rect x="18" y="11" width="1" height="1" fill="#6B5175"/>
    <rect x="17" y="12" width="5" height="1" fill="#6B5175"/>
  `,
  feed: `
    <rect x="16" y="4" width="1" height="2" fill="#4A344D"/>
    <rect x="17" y="4" width="2" height="1" fill="#3EA87A"/>
    <rect x="13" y="6" width="6" height="1" fill="#E07A5F"/>
    <rect x="12" y="7" width="8" height="4" fill="#E07A5F"/>
    <rect x="13" y="11" width="6" height="2" fill="#E07A5F"/>
    <rect x="14" y="13" width="4" height="1" fill="#E07A5F"/>
    <rect x="13" y="7" width="2" height="2" fill="#FFF0E5"/>
  `,
  drink: `
    <rect x="15" y="4" width="2" height="2" fill="#4DA6E0"/>
    <rect x="14" y="6" width="4" height="2" fill="#4DA6E0"/>
    <rect x="13" y="8" width="6" height="4" fill="#4DA6E0"/>
    <rect x="14" y="12" width="4" height="2" fill="#4DA6E0"/>
    <rect x="14" y="8" width="1" height="3" fill="#EFF9FF"/>
  `,
  play: `
    <rect x="15" y="4" width="2" height="2" fill="#FFD166"/>
    <rect x="14" y="6" width="4" height="2" fill="#FFD166"/>
    <rect x="11" y="7" width="10" height="2" fill="#FFD166"/>
    <rect x="12" y="9" width="8" height="2" fill="#FFD166"/>
    <rect x="13" y="11" width="2" height="2" fill="#FFD166"/>
    <rect x="17" y="11" width="2" height="2" fill="#FFD166"/>
    <rect x="15" y="7" width="2" height="2" fill="#FFFDF9"/>
  `,
  care: `
    <rect x="12" y="5" width="4" height="1" fill="#3EA87A"/>
    <rect x="11" y="6" width="6" height="4" fill="#3EA87A"/>
    <rect x="12" y="10" width="4" height="1" fill="#3EA87A"/>
    <rect x="12" y="6" width="2" height="2" fill="#EBFCF4"/>
    <rect x="18" y="9" width="3" height="3" fill="#4DA6E0"/>
    <rect x="19" y="10" width="1" height="1" fill="#EFF9FF"/>
    <rect x="10" y="11" width="3" height="3" fill="#4DA6E0"/>
    <rect x="11" y="12" width="1" height="1" fill="#EFF9FF"/>
  `,
  unwell_cold: `
    <rect x="17" y="3" width="4" height="1" fill="#4A344D"/>
    <rect x="16" y="4" width="1" height="1" fill="#4A344D"/>
    <rect x="17" y="4" width="3" height="1" fill="#FFFDF9"/>
    <rect x="20" y="4" width="1" height="2" fill="#4A344D"/>
    <rect x="15" y="5" width="1" height="1" fill="#4A344D"/>
    <rect x="16" y="5" width="3" height="1" fill="#FFFDF9"/>
    <rect x="19" y="5" width="1" height="1" fill="#FF7A85"/>
    <rect x="14" y="6" width="1" height="1" fill="#4A344D"/>
    <rect x="15" y="6" width="2" height="1" fill="#FFFDF9"/>
    <rect x="17" y="6" width="2" height="1" fill="#FF7A85"/>
    <rect x="19" y="6" width="1" height="1" fill="#4A344D"/>
    <rect x="13" y="7" width="1" height="1" fill="#4A344D"/>
    <rect x="14" y="7" width="2" height="1" fill="#FF7A85"/>
    <rect x="16" y="7" width="2" height="1" fill="#4A344D"/>
    <rect x="11" y="8" width="2" height="1" fill="#4A344D"/>
    <rect x="13" y="8" width="2" height="1" fill="#FF7A85"/>
    <rect x="15" y="8" width="1" height="1" fill="#4A344D"/>
    <rect x="10" y="9" width="1" height="3" fill="#4A344D"/>
    <rect x="11" y="9" width="3" height="3" fill="#FF7A85"/>
    <rect x="14" y="9" width="1" height="3" fill="#4A344D"/>
    <rect x="11" y="12" width="3" height="1" fill="#4A344D"/>
  `,
  unwell_tummy: `
    <rect x="13" y="4" width="6" height="1" fill="#4A344D"/>
    <rect x="12" y="5" width="1" height="1" fill="#4A344D"/>
    <rect x="13" y="5" width="6" height="1" fill="#6BE0B5"/>
    <rect x="19" y="5" width="1" height="1" fill="#4A344D"/>
    <rect x="11" y="6" width="1" height="4" fill="#4A344D"/>
    <rect x="12" y="6" width="2" height="4" fill="#6BE0B5"/>
    <rect x="14" y="6" width="4" height="1" fill="#4A344D"/>
    <rect x="18" y="6" width="2" height="2" fill="#6BE0B5"/>
    <rect x="20" y="6" width="1" height="3" fill="#4A344D"/>
    <rect x="14" y="7" width="4" height="2" fill="#FFC04D"/>
    <rect x="18" y="8" width="2" height="1" fill="#4A344D"/>
    <rect x="14" y="9" width="3" height="1" fill="#4A344D"/>
    <rect x="12" y="10" width="6" height="1" fill="#6BE0B5"/>
    <rect x="18" y="10" width="1" height="1" fill="#4A344D"/>
    <rect x="12" y="11" width="6" height="1" fill="#4A344D"/>
  `,
};

function updateThoughtBubbleSvg(bubbleIcon) {
  if (!bubbleIcon || !BUBBLE_ICONS[bubbleIcon]) {
    thoughtBubble.classList.add('hidden');
    return;
  }
  thoughtBubbleIcon.innerHTML = BUBBLE_ICONS[bubbleIcon];
  thoughtBubble.classList.remove('hidden');
}

const HABITAT_PX = 4;
let fullStageWidth = 0;
let fullStageHeight = 0;
let trayTransitionUntil = 0;

function syncHabitatCanvasSize(force = false) {
  const forceSync = force === true;
  const isClosed = !openTraySlot && !traySlideWrap.classList.contains('open') && Date.now() >= trayTransitionUntil;
  if (!isClosed && !forceSync && fullStageHeight > 0) return;

  const rect = heroStage.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;

  fullStageWidth = Math.floor(rect.width);
  fullStageHeight = Math.floor(rect.height);

  habitatCanvas.style.height = `${fullStageHeight}px`;
  petCanvas.style.height = `${fullStageHeight}px`;

  const hw = Math.max(48, Math.ceil(fullStageWidth / HABITAT_PX));
  const hh = Math.max(48, Math.ceil(fullStageHeight / HABITAT_PX));
  if (habitatCanvas.width !== hw || habitatCanvas.height !== hh) {
    habitatCanvas.width = hw;
    habitatCanvas.height = hh;
  }
  const pw = Math.max(120, fullStageWidth);
  const ph = Math.max(120, fullStageHeight);
  if (petCanvas.width !== pw || petCanvas.height !== ph) {
    petCanvas.width = pw;
    petCanvas.height = ph;
  }
}

function syncMeadowCanvasSize() {
  if (!meadowOpen) return;
  const rect = meadowStage.getBoundingClientRect();
  const hw = Math.max(48, Math.ceil(rect.width / HABITAT_PX));
  const hh = Math.max(48, Math.ceil(rect.height / HABITAT_PX));
  if (meadowHabitatCanvas.width !== hw || meadowHabitatCanvas.height !== hh) {
    meadowHabitatCanvas.width = hw;
    meadowHabitatCanvas.height = hh;
  }
  const pw = Math.max(240, Math.floor(rect.width));
  const ph = Math.max(240, Math.floor(rect.height));
  if (meadowPetCanvas.width !== pw || meadowPetCanvas.height !== ph) {
    meadowPetCanvas.width = pw;
    meadowPetCanvas.height = ph;
  }
  meadow.resize(pw, ph);
}

if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(() => syncHabitatCanvasSize(false)).observe(heroStage);
  new ResizeObserver(() => syncMeadowCanvasSize()).observe(meadowStage);
}
window.addEventListener('resize', () => {
  if (!openTraySlot) syncHabitatCanvasSize(true);
  syncMeadowCanvasSize();
});

let tick = 0;
let rafId = null;

function renderLoop() {
  tick++;
  syncHabitatCanvasSize();

  const moodInfo = getEffectiveMoodInfo();
  const astro = getEffectiveAstro();
  const isSleepy = Boolean(
    state.cryoSleep || state.isSleeping || moodInfo.mood === 'Sleepy' || moodInfo.mood === 'Cryo-Sleep'
  );
  const isNight = Boolean(state.cryoSleep);
  const isNapShade = Boolean(state.isSleeping && !state.cryoSleep && astro.isDaylight);
  const isOvercast =
    moodInfo.mood === 'Messy' || moodInfo.mood === 'Hungry' || moodInfo.mood === 'Bored' || moodInfo.mood === 'Unwell' || moodInfo.mood === 'Tummy';
  const weather = debugWeatherOverride || getSimulatedWeather();

  if (meadowOpen) {
    syncMeadowCanvasSize();
    const meadowNight = !astro.isDaylight || Boolean(state.cryoSleep);
    const worldCols = Math.ceil(meadow.worldWidth / HABITAT_PX);
    const scrollCols = Math.round(meadow.cameraX / HABITAT_PX);

    renderHabitat(meadowHabitatCtx, {
      habitatId: getActiveMeadowHabitatId(),
      mode: 'color',
      astro,
      weather,
      isNight: meadowNight,
      isOvercast: false,
      tick,
      width: meadowHabitatCanvas.width,
      height: meadowHabitatCanvas.height,
      pixelSize: 1,
      scrollX: scrollCols,
      worldCols,
      showLandmarks: true,
    });

    meadow.step(meadowNight);
    meadow.render(meadowPetCtx, meadowNight);

    if (keepsakeSpecimen && !keepsakeModal.classList.contains('hidden')) {
      keepsakeCtx.clearRect(0, 0, keepsakeCanvas.width, keepsakeCanvas.height);
      renderPixelSpecimen(keepsakeCtx, keepsakeSpecimen, {
        width: keepsakeCanvas.width,
        height: keepsakeCanvas.height,
        mode: 'color',
        tick,
        animate: true,
        transparentBg: true,
        mood: 'Happy',
      });
    }

    rafId = requestAnimationFrame(renderLoop);
    return;
  }

  renderHabitat(habitatCtx, {
    habitatId: getActiveMainHabitatId(),
    mode: 'color',
    astro,
    weather,
    isNight,
    isNapShade,
    isOvercast,
    tick,
    width: habitatCanvas.width,
    height: habitatCanvas.height,
    pixelSize: 1,
  });

  if (activeGraduation) {
    petCtx.clearRect(0, 0, petCanvas.width, petCanvas.height);
    const nowPerf = performance.now();
    const elapsed = nowPerf - activeGraduation.startAt;
    const { duration, arrivedAt, preSpecimen, reducedMotion } = activeGraduation;

    const farewellEnd = reducedMotion ? 450 : 1050;
    const isFarewell = elapsed < farewellEnd;

    if (!isFarewell && !activeGraduation.departedSoundPlayed) {
      activeGraduation.departedSoundPlayed = true;
      playGraduationDeparture();
    }
    if (!activeGraduation.arrived && elapsed >= arrivedAt) {
      activeGraduation.arrived = true;
      playGraduationArrive();
      if (!activeGraduation.isPreview) {
        meadowSparkle = true;
        syncUI();
      } else {
        btnMeadowChip.classList.remove('hidden');
        btnMeadowChip.classList.add('sparkle');
      }
    }

    const isSkyPet = ['flyer', 'wisp', 'star'].includes(preSpecimen.traits.archetype);
    const baseGroundY = petCanvas.height * 0.81;
    const startY = isSkyPet ? petCanvas.height * 0.56 : baseGroundY;
    let drawX = petCanvas.width * 0.5;
    let drawY = startY;
    let hopPx = 0;
    let pxScale = 6;
    let dir = 0;

    if (isFarewell) {
      const fT = elapsed / Math.max(1, farewellEnd);
      hopPx = Math.round(Math.abs(Math.sin(fT * Math.PI * 2)) * 12);
    } else if (!reducedMotion) {
      const depT = Math.min(1, (elapsed - farewellEnd) / Math.max(1, arrivedAt - farewellEnd));
      const easeIn = depT * depT;
      dir = 1;
      drawX = petCanvas.width * 0.5 + (petCanvas.width + 32 - petCanvas.width * 0.5) * easeIn;
      const targetTopY = Math.max(48, (fullStageHeight - (heroStage.clientHeight || fullStageHeight)) + 48);
      drawY = startY + (targetTopY - startY) * Math.pow(depT, 1.35);
      if (elapsed > 1950) pxScale = 3;
      else if (elapsed > 1750) pxScale = 4;
      else if (elapsed > 1600) pxScale = 5;
    }

    if (elapsed < arrivedAt) {
      renderPixelSpecimen(petCtx, preSpecimen, {
        width: petCanvas.width,
        height: petCanvas.height,
        mode: 'color',
        tick,
        animate: true,
        showGrid: false,
        transparentBg: true,
        mood: 'Happy',
        anchorX: drawX,
        anchorY: drawY,
        groundY: isFarewell ? baseGroundY : undefined,
        pxSizeOverride: pxScale,
        hopOffsetPx: hopPx,
        facingDir: dir,
        motionState: isFarewell ? 'idle' : 'roam',
        isSleeping: false,
        graduationEffect: {
          elapsed,
          duration,
          arrivedAt,
          phase: isFarewell ? 'farewell' : 'departure',
        },
      });
    }

    if (elapsed >= duration) {
      const finished = activeGraduation;
      activeGraduation = null;
      syncUI();
      if (!finished.isPreview && finished.gradEntry) {
        openGraduationDoneModal(finished.gradEntry);
      } else if (finished.isPreview) {
        showToast('Graduation FX preview complete!');
      }
    }
  } else if (activeHatch) {
    petCtx.clearRect(0, 0, petCanvas.width, petCanvas.height);
    const nowPerf = performance.now();
    const elapsed = nowPerf - activeHatch.startAt;
    const { duration, popAt, eggMeta, postSpecimen, reducedMotion } = activeHatch;
    const groundY = petCanvas.height * 0.81;

    if (!activeHatch.popped && elapsed < popAt) {
      if (!reducedMotion) {
        const thresholds = [220, 560, 840];
        if (activeHatch.wiggleStep < thresholds.length && elapsed >= thresholds[activeHatch.wiggleStep]) {
          playEggWiggle(activeHatch.wiggleStep);
          activeHatch.wiggleStep += 1;
        }
      }
      drawHatchEgg(petCtx, eggMeta, {
        width: petCanvas.width,
        height: petCanvas.height,
        groundY,
        pxSize: 7,
        elapsed,
        popAt,
        reducedMotion,
      });
    } else {
      if (!activeHatch.popped) {
        activeHatch.popped = true;
        playEggCrack();
        playHatch();
        if (!activeHatch.isPreview) {
          syncUI();
        }
      }
      renderPixelSpecimen(petCtx, postSpecimen, {
        width: petCanvas.width,
        height: petCanvas.height,
        mode: 'color',
        tick,
        animate: true,
        showGrid: false,
        transparentBg: true,
        mood: 'Happy',
        anchorX: petCanvas.width * 0.5,
        anchorY: groundY,
        groundY,
        pxSizeOverride: 6,
        facingDir: 0,
        motionState: 'idle',
        isSleeping: false,
        hatchEffect: {
          elapsed,
          duration,
          popAt,
          reducedMotion,
        },
      });
    }

    if (elapsed >= duration) {
      const finished = activeHatch;
      activeHatch = null;
      syncUI();
      if (!finished.isPreview) {
        openHatchDoneModal(finished.eggMeta, finished.displayName);
      } else {
        showToast('Hatch FX preview complete!');
      }
    }
  } else if (!activeSpecimen) {
    drawPod(tick);
  } else if (activeMorph) {
    petCtx.clearRect(0, 0, petCanvas.width, petCanvas.height);
    const nowPerf = performance.now();
    const elapsed = nowPerf - activeMorph.startAt;

    if (!activeMorph.swapped && elapsed >= activeMorph.swapAt) {
      activeMorph.swapped = true;
      if (!activeMorph.poofPlayed) {
        activeMorph.poofPlayed = true;
        playSmokePoof();
      }
      if (!activeMorph.isPreview) {
        syncUI();
      }
    }
    if (!activeMorph.revealPlayed && elapsed >= activeMorph.swapAt + 220) {
      activeMorph.revealPlayed = true;
      playEvolve();
    }

    // Accelerating glow-beat chimes during Phase A
    const glowEnd = activeMorph.reducedMotion ? 450 : 1700;
    if (elapsed < glowEnd && !activeMorph.reducedMotion) {
      const tSec = elapsed / 1000;
      const pulseNum = Math.floor(2 * tSec + 2.2 * tSec * tSec);
      if (pulseNum > activeMorph.pulseStep) {
        activeMorph.pulseStep = pulseNum;
        playMorphPulse(pulseNum);
      }
    }

    const drawSpec = elapsed < activeMorph.swapAt ? activeMorph.preSpecimen : activeMorph.postSpecimen;
    const isSkyPet = ['flyer', 'wisp', 'star'].includes(drawSpec.traits.archetype);
    const currentStageH = heroStage.clientHeight || fullStageHeight || petCanvas.height;
    const hiddenTopPx = Math.max(0, (fullStageHeight || petCanvas.height) - currentStageH);
    const centerY = isSkyPet
      ? Math.max(hiddenTopPx + 175, petCanvas.height * 0.56)
      : petCanvas.height * 0.81;

    renderPixelSpecimen(petCtx, drawSpec, {
      width: petCanvas.width,
      height: petCanvas.height,
      mode: 'color',
      tick,
      animate: true,
      showGrid: false,
      transparentBg: true,
      mood: 'Happy',
      anchorX: petCanvas.width * 0.5,
      anchorY: centerY,
      groundY: petCanvas.height * 0.81,
      pxSizeOverride: 6,
      facingDir: 0,
      motionState: 'idle',
      isSleeping: false,
      morphEffect: {
        elapsed,
        duration: activeMorph.duration,
        swapAt: activeMorph.swapAt,
        dnaColor: activeMorph.dnaColor,
        isPure: activeMorph.isPure,
        reducedMotion: activeMorph.reducedMotion,
      },
    });

    if (elapsed >= activeMorph.duration) {
      const finished = activeMorph;
      activeMorph = null;
      syncUI();
      if (!finished.isPreview) {
        const displayName = getDisplayName(state.specimen);
        morphDoneLabel.textContent = getArchetypeLabel(state);
        morphDoneModal.classList.remove('hidden');
        showToast(`${displayName} morphed to Stage ${finished.morphedTo}!`);
      } else {
        showToast('Morph FX preview complete!');
      }
    }
  } else if (activeMiniGame) {
    petCtx.clearRect(0, 0, petCanvas.width, petCanvas.height);
    const pose = activeMiniGame.step(performance.now(), petCanvas.width, petCanvas.height);
    renderPixelSpecimen(petCtx, activeSpecimen, {
      width: petCanvas.width,
      height: petCanvas.height,
      mode: 'color',
      tick,
      animate: true,
      showGrid: false,
      transparentBg: true,
      mood: pose.mood,
      anchorX: pose.anchorX,
      anchorY: pose.anchorY,
      groundY: pose.groundY,
      pxSizeOverride: 6,
      hopOffsetPx: pose.hopOffsetPx,
      facingDir: pose.facingDir,
      motionState: 'idle',
      isSleeping: false,
      actionClip: pose.happyEyes ? { kind: 'play', progress: 0.5, meta: { subKind: 'pet' } } : null,
    });
    if (activeMiniGame) {
      activeMiniGame.renderOverlay(petCtx, petCanvas.width, petCanvas.height);
    }
  } else {
    petCtx.clearRect(0, 0, petCanvas.width, petCanvas.height);
    const animate = !isSleepy;
    const effectiveTick = Date.now() < pokeBoostUntil ? tick * 2 : tick;
    const clip = getActiveActionClip(performance.now());
    const currentStageH = heroStage.clientHeight || fullStageHeight || petCanvas.height;
    const hiddenTopPx = Math.max(0, (fullStageHeight || petCanvas.height) - currentStageH);
    const minSkyYNorm = Math.min(0.73, Math.max(0.24, (hiddenTopPx + 175) / Math.max(1, fullStageHeight || petCanvas.height)));

    const m = motion.step({
      archetype: activeSpecimen.traits.archetype,
      mood: clip ? 'Happy' : moodInfo.mood,
      animType: activeSpecimen.animType,
      minSkyYNorm,
    });

    const anchorX = m.xNorm * petCanvas.width;
    const anchorY = m.yNorm * petCanvas.height;
    const groundY = m.groundYNorm * petCanvas.height;

    const drowsyHop = Date.now() < drowsyWobbleUntil ? Math.floor(tick / 4) % 2 : 0;
    const headBox = renderPixelSpecimen(petCtx, activeSpecimen, {
      width: petCanvas.width,
      height: petCanvas.height,
      mode: 'color',
      tick: effectiveTick,
      animate,
      showGrid: false,
      transparentBg: true,
      mood: moodInfo.mood,
      anchorX,
      anchorY,
      groundY,
      pxSizeOverride: 6,
      hopOffsetPx: m.hopOffsetPx + drowsyHop,
      facingDir: clip ? 0 : m.facingDir,
      motionState: clip ? 'idle' : m.motionState,
      isSleeping: Boolean(state.isSleeping),
      actionClip: clip,
      reducedMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false,
    });

    if (headBox) {
      lastPetHitBox = {
        left: headBox.headLeft - 14,
        right: headBox.headRight + 14,
        top: headBox.headTop - hiddenTopPx - 10,
        bottom: headBox.headBottom - hiddenTopPx + 78,
      };
    } else {
      lastPetHitBox = null;
    }

    // Anchor stepped-pixel cloud bubble snugly to pet's live head box inside visible stage
    if (headBox && !thoughtBubble.classList.contains('hidden')) {
      const bubbleW = 72;
      const bubbleH = 66;
      const stageW = petCanvas.width;
      const flipLeft = headBox.headRight + bubbleW - 6 > stageW - 8;
      thoughtBubble.classList.toggle('flip-left', flipLeft);
      const left = flipLeft
        ? Math.max(8, headBox.headLeft - bubbleW + 8)
        : Math.min(stageW - bubbleW - 8, headBox.headRight - 6);
      const visibleHeadTop = headBox.headTop - hiddenTopPx;
      const top = Math.max(38, visibleHeadTop - bubbleH + 14);
      thoughtBubble.style.left = `${Math.round(left)}px`;
      thoughtBubble.style.top = `${Math.round(top)}px`;
    }
  }

  if (!morphModal.classList.contains('hidden') && activeSpecimen) {
    morphPreviewCtx.clearRect(0, 0, morphPreviewCanvas.width, morphPreviewCanvas.height);
    renderPixelSpecimen(morphPreviewCtx, activeSpecimen, {
      width: morphPreviewCanvas.width,
      height: morphPreviewCanvas.height,
      mode: 'color',
      tick,
      animate: true,
      transparentBg: true,
      mood: 'Happy',
    });
  }

  if (!morphDoneModal.classList.contains('hidden') && activeSpecimen) {
    morphDoneCtx.clearRect(0, 0, morphDoneCanvas.width, morphDoneCanvas.height);
    renderPixelSpecimen(morphDoneCtx, activeSpecimen, {
      width: morphDoneCanvas.width,
      height: morphDoneCanvas.height,
      mode: 'color',
      tick,
      animate: true,
      transparentBg: true,
      mood: 'Happy',
    });
  }

  if (!gradDoneModal.classList.contains('hidden') && gradDoneSpecimen) {
    gradDoneCtx.clearRect(0, 0, gradDoneCanvas.width, gradDoneCanvas.height);
    renderPixelSpecimen(gradDoneCtx, gradDoneSpecimen, {
      width: gradDoneCanvas.width,
      height: gradDoneCanvas.height,
      mode: 'color',
      tick,
      animate: true,
      transparentBg: true,
      mood: 'Happy',
    });
  }

  if (!hatchDoneModal.classList.contains('hidden') && activeSpecimen) {
    hatchDoneCtx.clearRect(0, 0, hatchDoneCanvas.width, hatchDoneCanvas.height);
    renderPixelSpecimen(hatchDoneCtx, activeSpecimen, {
      width: hatchDoneCanvas.width,
      height: hatchDoneCanvas.height,
      mode: 'color',
      tick,
      animate: true,
      transparentBg: true,
      mood: 'Happy',
    });
  }

  if (!minigameDoneModal.classList.contains('hidden') && activeSpecimen) {
    mgDoneCtx.clearRect(0, 0, mgDoneCanvas.width, mgDoneCanvas.height);
    renderPixelSpecimen(mgDoneCtx, activeSpecimen, {
      width: mgDoneCanvas.width,
      height: mgDoneCanvas.height,
      mode: 'color',
      tick,
      animate: true,
      transparentBg: true,
      mood: 'Happy',
    });
  }

  eggCanvases.forEach((entry) => {
    renderPixelEgg(entry.ctx, entry.egg, { width: 52, height: 52, tick });
  });

  rafId = requestAnimationFrame(renderLoop);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && rafId) {
    cancelAnimationFrame(rafId);
    rafId = null;
  } else if (!document.hidden) {
    state = syncDailyScans(state);
    syncUI();
    if (!rafId) {
      rafId = requestAnimationFrame(renderLoop);
    }
  }
});

setInterval(() => {
  if (document.hidden) return;
  if (getDailyScanInfo(state).remaining <= 0) {
    state = syncDailyScans(state);
    syncUI();
  }
}, 30000);

let fieldTestMode = false;
let fieldTestLog = [];

function getScanCtaState(scanInfo = getDailyScanInfo(state)) {
  const basketCount = (state.basket || []).length;
  const needsFreeHatch = !state.specimen && basketCount === 0;
  const isFieldTest = Boolean(fieldTestMode);
  const scansExhausted = !needsFreeHatch && !isFieldTest && scanInfo.remaining <= 0;
  return { needsFreeHatch, isFieldTest, scansExhausted };
}

function syncFieldTestSummary() {
  const total = fieldTestLog.length;
  const hits = fieldTestLog.filter((r) => r.status === 'hit').length;
  const unlisted = fieldTestLog.filter((r) => r.tier === 'UNLISTED').length;
  const avgMs = total > 0 ? Math.round(fieldTestLog.reduce((s, r) => s + (r.lookupMs || 0), 0) / total) : 0;
  fieldTestSummary.textContent = `${total} scans · ${hits} hits · ${unlisted} unlisted · avg ${avgMs}ms`;
}

const scanner = new BarcodeScannerSession({
  videoEl: scannerVideo,
  onDetect: (payload) => {
    if (typeof payload === 'string') return handleBarcodeInput(payload);
    return handleBarcodeInput(payload.code, { format: payload.format, detectMs: payload.detectMs });
  },
  onError: (msg) => {
    scannerStatus.textContent = msg;
  },
  onStatus: (msg) => {
    scannerStatus.textContent = msg;
  },
  onTorchSupport: (supported) => {
    btnScanTorch.classList.toggle('hidden', !supported);
    if (!supported) btnScanTorch.textContent = 'FLASH OFF';
  },
});

btnScanTorch.addEventListener('click', async () => {
  const next = await scanner.setTorch(!scanner.torchOn);
  btnScanTorch.textContent = next ? 'FLASH ON' : 'FLASH OFF';
  btnScanTorch.classList.toggle('active', next);
});

function openScanModal() {
  if (activeMorph || activeGraduation || activeHatch) return;
  state = syncDailyScans(state);
  const scanInfo = getDailyScanInfo(state);
  const { scansExhausted } = getScanCtaState(scanInfo);
  if (scansExhausted) {
    playClick();
    btnScanOpen.classList.remove('depleted-pulse');
    void btnScanOpen.offsetWidth;
    btnScanOpen.classList.add('depleted-pulse');
    syncUI();
    const countdown = formatResetCountdown(getMsUntilLocalMidnight());
    showToast(`All ${scanInfo.limit} daily scans used — resets in ${countdown}.`, true);
    return;
  }
  if (openTraySlot) closeTray();
  playClick();
  scanModal.classList.remove('hidden');
  manualBarcode.value = '';
  scanner.start();
}

function closeScanModal() {
  scanner.stop();
  scanModal.classList.add('hidden');
}

function triggerTrayHighlight(slot, idx) {
  if (highlightedTrayTimer) clearTimeout(highlightedTrayTimer);
  highlightedTraySlot = slot;
  highlightedTrayIndex = idx;
  highlightedTrayTimer = setTimeout(() => {
    highlightedTraySlot = null;
    highlightedTrayIndex = -1;
    if (openTraySlot === slot) renderTray(slot);
  }, 1250);
}

function consumeItemNowAndAnimate(item, isFromTray = false, trayIdx = -1) {
  let baseState = state;
  if (isFromTray && trayIdx >= 0) {
    baseState = removeTrayItem(state, item.slot, trayIdx);
  } else {
    baseState = recordImmediateUseScan(state, item);
  }
  const { nextState, xpAwarded, tags, wokeFromCryo, cured } = applyItemUse(baseState, item);
  state = nextState;
  saveState(state);
  rebuildSpecimen();
  syncUI();

  showFloatingXp(xpAwarded, tags);
  if (wokeFromCryo) {
    playCryoWake();
    playAction('cryo');
    showToast(`Woke up with ${item.name}!`);
  } else {
    pokeBoostUntil = Date.now() + 850;
    const domDna = Object.entries(item.gains || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || 'fresh';
    const subKind = item.kind === 'BOOK' || item.kind === 'PERIODICAL' ? 'book' : item.slot === 'play' ? 'artifact' : undefined;
    playItemThematicSfx(item.slot, subKind, cured);
    playAction(item.slot, { dna: domDna, subKind, cured });
    showToast(`Used ${item.name} (+${xpAwarded} XP)!`);
  }
}

function finishScanResultWithDeferredEgg(droppedEgg) {
  if (droppedEgg && (state.basket || []).length >= EGG_BASKET_CAP) {
    openBasketFullPrompt(droppedEgg);
  }
}

function openScanResultModal({ item, isNovel, droppedEgg, fullTray, lookupMs, fieldTest, storedIndex = -1 }) {
  pendingScanResult = { item, isNovel, droppedEgg, fullTray, lookupMs, fieldTest, storedIndex };

  const slot = item.slot || 'feed';
  const slotBgMap = {
    feed: 'var(--feed-bg)',
    drink: 'var(--drink-bg)',
    play: 'var(--play-bg)',
    care: 'var(--care-bg)',
  };

  scanResSource.textContent = item.sourceLabel || 'UNLISTED';
  scanResNovel.classList.toggle('hidden', !isNovel || fieldTest);
  scanResMs.textContent = `${lookupMs ?? 0}ms`;
  scanResMs.classList.toggle('hidden', !fieldTest);

  scanResIconWrap.style.background = slotBgMap[slot] || 'var(--paper-white)';
  scanResIconWrap.innerHTML = getTrayPixelSvg(slot, item);
  const svgEl = scanResIconWrap.querySelector('svg');
  if (svgEl) {
    svgEl.style.width = '44px';
    svgEl.style.height = '44px';
  }

  scanResName.textContent = item.name || 'Scanned Item';
  const suffix = String(item.barcode || '').slice(-4) || '0000';
  scanResMeta.textContent = `#${suffix} · ${item.origin || 'Local'} · ${item.category || slot.toUpperCase()}`;
  scanResFlavor.textContent = item.flavor || '';

  // Cozy stat preview pills
  scanResPills.innerHTML = '';
  const gains = item.gains || {};
  Object.entries(gains).forEach(([k, v]) => {
    if (!v) return;
    const p = document.createElement('span');
    p.className = 'info-pill';
    p.style.background = DNA_COLORS[k] || 'var(--bg-cream)';
    p.textContent = `+${v} ${DNA_COZY_LABELS[k] || k}`;
    scanResPills.appendChild(p);
  });

  const eff = item.needEffects || {};
  const needLabels = { hunger: 'Hunger', thirst: 'Thirst', happiness: 'Happy', cleanliness: 'Clean', energy: 'Energy' };
  Object.entries(eff).forEach(([k, v]) => {
    if (!v) return;
    const p = document.createElement('span');
    p.className = 'info-pill';
    p.textContent = `${v > 0 ? '+' : ''}${v} ${needLabels[k] || k}`;
    scanResPills.appendChild(p);
  });

  const xpPill = document.createElement('span');
  xpPill.className = 'info-pill';
  xpPill.style.background = 'var(--honey-gold)';
  xpPill.textContent = `+${item.xpGain ?? 16} XP`;
  scanResPills.appendChild(xpPill);

  const statusPill = document.createElement('span');
  statusPill.className = 'info-pill';
  if (fieldTest) {
    statusPill.textContent = 'Field-Test (Not Stored)';
  } else if (fullTray) {
    statusPill.style.background = '#ffe0e3';
    statusPill.textContent = `${slot.toUpperCase()} Tray Full`;
  } else {
    const countNow = (state.inventories?.[slot] || []).length;
    const cap = INVENTORY_CAPS[slot] || 4;
    statusPill.textContent = `Stored in ${slot.toUpperCase()} · ${countNow}/${cap}`;
  }
  scanResPills.appendChild(statusPill);

  // Bonus egg banner
  if (droppedEgg) {
    scanResEggBanner.classList.remove('hidden');
    const isFull = (state.basket || []).length >= EGG_BASKET_CAP && droppedEgg._basketFull;
    scanResEggTitle.textContent = `Bonus ${droppedEgg.rarity} Egg found!`;
    scanResEggSub.textContent = isFull ? 'Basket Full 6/6 — choose next!' : 'Added to Basket';
    renderPixelEgg(scanResEggCtx, droppedEgg, { width: 48, height: 48, tick: 0 });
  } else {
    scanResEggBanner.classList.add('hidden');
  }

  // Action buttons
  btnScanResUse.classList.toggle('hidden', fieldTest);
  btnScanResKeep.classList.toggle('hidden', fieldTest || fullTray);
  btnScanResReplace.classList.toggle('hidden', fieldTest || !fullTray);
  btnScanResAgain.classList.toggle('hidden', !fieldTest);
  btnScanResCancel.classList.toggle('hidden', fieldTest || !fullTray);

  scanResultModal.classList.remove('hidden');
}

function closeScanResultModal() {
  scanResultModal.classList.add('hidden');
}

btnScanResClose.addEventListener('click', () => {
  const ctx = pendingScanResult;
  pendingScanResult = null;
  closeScanResultModal();
  if (ctx?.droppedEgg?._basketFull) {
    finishScanResultWithDeferredEgg(ctx.droppedEgg);
  }
});

btnScanResCancel.addEventListener('click', () => {
  const ctx = pendingScanResult;
  pendingScanResult = null;
  closeScanResultModal();
  if (ctx?.droppedEgg?._basketFull) {
    finishScanResultWithDeferredEgg(ctx.droppedEgg);
  }
});

btnScanResUse.addEventListener('click', () => {
  if (!pendingScanResult) return;
  const ctx = pendingScanResult;
  pendingScanResult = null;
  closeScanResultModal();
  consumeItemNowAndAnimate(ctx.item, !ctx.fullTray, ctx.storedIndex);
  if (ctx.droppedEgg?._basketFull) {
    finishScanResultWithDeferredEgg(ctx.droppedEgg);
  }
});

btnScanResKeep.addEventListener('click', () => {
  if (!pendingScanResult) return;
  const ctx = pendingScanResult;
  pendingScanResult = null;
  closeScanResultModal();
  if (ctx.droppedEgg?._basketFull) {
    finishScanResultWithDeferredEgg(ctx.droppedEgg);
    return;
  }
  openTraySlot = ctx.item.slot;
  triggerTrayHighlight(ctx.item.slot, ctx.storedIndex);
  syncUI();
});

btnScanResReplace.addEventListener('click', () => {
  if (!pendingScanResult) return;
  const ctx = pendingScanResult;
  pendingScanResult = null;
  closeScanResultModal();
  openFullTrayPrompt(ctx.item, ctx.droppedEgg?._basketFull ? ctx.droppedEgg : null);
});

btnScanResAgain.addEventListener('click', () => {
  pendingScanResult = null;
  closeScanResultModal();
  openScanModal();
});

function handleDroppedEgg(egg) {
  if ((state.basket || []).length >= EGG_BASKET_CAP) {
    openBasketFullPrompt(egg);
    return;
  }
  state.basket = [...(state.basket || []), egg];
  basketSparkle = true;
  saveState(state);
  syncUI();
  showToast(`Bonus ${egg.rarity} Egg found! Added to Basket.`);
}

async function handleBarcodeInput(rawCode, scanMeta = {}) {
  const clean = String(rawCode || '').replace(/[^0-9A-Za-z]/g, '').trim();
  if (!clean) return;
  closeScanModal();
  playScan();

  // Empty-basket safety net: if no pet & basket empty, scan hatches immediately (free, no quota used)
  if (!state.specimen && (state.basket || []).length === 0) {
    const now = Date.now();
    const taken = (state.album || []).map((g) => g.name).filter(Boolean);
    const hatchedName = pickUniquePetName(clean, taken);
    state.specimen = { seed: clean, hatchedAt: now, name: hatchedName, nickname: null };
    state.tier = 1;
    state.xp = 0;
    state.morphReady = null;
    state.bondXp = 0;
    state.adultActiveDays = [];
    state.lastFedAt = now;
    state.lastTickAt = now;
    state = recordActiveDay(state, now);
    saveState(state);
    rebuildSpecimen();
    const eggMeta = createEggFromBarcode(clean);
    startHatchSequence(eggMeta, {
      isPreview: false,
      displayName: hatchedName,
      postSpecimen: activeSpecimen,
    });
    return;
  }

  state = syncDailyScans(state);
  if (!fieldTestMode) {
    const scanInfo = getDailyScanInfo(state);
    if (scanInfo.remaining <= 0) {
      showToast('Daily scan limit (5/5) reached. Resets at midnight!', true);
      return;
    }

    const cd = checkBarcodeCooldown(state, clean);
    if (cd.blocked) {
      const msg = cd.sameDay
        ? `Already scanned today! Try again in ${cd.formatted}.`
        : `Barcode on 48h cooldown (${cd.formatted} remaining).`;
      showToast(msg, true);
      return;
    }
  }

  const isNovel = !(state.seenBarcodes || []).includes(clean);
  const item = await decodeBarcode(clean);

  if (fieldTestMode) {
    const lookupMs = item._meta?.lookupMs ?? 0;
    fieldTestLog.push({
      code: clean,
      format: scanMeta.format || 'manual',
      detectMs: scanMeta.detectMs ?? 0,
      tier: item._meta?.tier || 'UNLISTED',
      lookupMs,
      status: item._meta?.status || 'hit',
      itemName: item.name,
    });
    syncFieldTestSummary();
    openScanResultModal({
      item,
      isNovel,
      droppedEgg: null,
      fullTray: false,
      lookupMs,
      fieldTest: true,
    });
    return;
  }

  // Roll bonus egg drop (never replaces item)
  const { droppedEgg, nextPityCounter } = rollEggDrop(state, {
    barcode: clean,
    isNovel,
    category: item.category,
    origin: item.origin,
  });
  state.eggPityCounter = nextPityCounter;

  if (droppedEgg) {
    if ((state.basket || []).length >= EGG_BASKET_CAP) {
      droppedEgg._basketFull = true;
    } else {
      state.basket = [...(state.basket || []), droppedEgg];
      basketSparkle = true;
    }
  }

  const fullTray = isTrayFull(state, item.slot);
  let storedIndex = -1;
  if (!fullTray) {
    state = storeItemInTray(state, item);
    storedIndex = (state.inventories?.[item.slot] || []).length - 1;
  }
  saveState(state);
  syncUI();

  openScanResultModal({
    item,
    isNovel,
    droppedEgg,
    fullTray,
    lookupMs: item._meta?.lookupMs ?? 0,
    fieldTest: false,
    storedIndex,
  });
}

let pendingFullDeferredEgg = null;

function openFullTrayPrompt(item, deferredEgg = null) {
  pendingFullItem = item;
  pendingFullDeferredEgg = deferredEgg;
  const slot = item.slot;
  fullTrayTitle.textContent = `${slot.toUpperCase()} TRAY FULL`;
  fullTrayDesc.textContent = `Scanned "${item.name}", but your ${slot.toUpperCase()} tray (${INVENTORY_CAPS[slot]}/${INVENTORY_CAPS[slot]}) is full. Use it now, replace an item, or cancel without spending a scan.`;

  fullTrayReplaceList.innerHTML = '';
  (state.inventories?.[slot] || []).forEach((existing, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tray-item';
    btn.innerHTML = `
      <div>
        <p class="tray-item-name">${existing.name}</p>
        <p class="tray-item-sub">Replace with ${item.name}</p>
      </div>
      <span class="tray-badge amber">REPLACE</span>
    `;
    btn.addEventListener('click', () => {
      const eggToOpen = pendingFullDeferredEgg;
      state = replaceItemInTray(state, slot, idx, pendingFullItem);
      saveState(state);
      pendingFullItem = null;
      pendingFullDeferredEgg = null;
      fullTrayModal.classList.add('hidden');
      openTraySlot = slot;
      syncUI();
      showToast(`Replaced item with ${item.name} in ${slot.toUpperCase()}!`);
      if (eggToOpen) finishScanResultWithDeferredEgg(eggToOpen);
    });
    fullTrayReplaceList.appendChild(btn);
  });

  fullTrayModal.classList.remove('hidden');
}

btnFullUseNow.addEventListener('click', () => {
  if (!pendingFullItem) return;
  const item = pendingFullItem;
  const eggToOpen = pendingFullDeferredEgg;
  pendingFullItem = null;
  pendingFullDeferredEgg = null;
  fullTrayModal.classList.add('hidden');

  consumeItemNowAndAnimate(item, false, -1);
  if (eggToOpen) finishScanResultWithDeferredEgg(eggToOpen);
});

btnFullCancel.addEventListener('click', () => {
  const eggToOpen = pendingFullDeferredEgg;
  pendingFullItem = null;
  pendingFullDeferredEgg = null;
  fullTrayModal.classList.add('hidden');
  if (eggToOpen) finishScanResultWithDeferredEgg(eggToOpen);
});

Object.entries(actionButtons).forEach(([slot, btn]) => {
  btn.addEventListener('click', () => {
    if (!state.specimen || activeMorph || activeGraduation || activeHatch) return;
    playClick();
    if (openTraySlot === slot) {
      closeTray();
    } else {
      trayTransitionUntil = Date.now() + 260;
      openTraySlot = slot;
    }
    syncUI();
  });
});

btnTrayClose.addEventListener('click', () => {
  closeTray();
  syncUI();
});

btnBasketOpen.addEventListener('click', openBasketModal);
btnBasketClose.addEventListener('click', () => {
  basketModal.classList.add('hidden');
});

btnScanOpen.addEventListener('click', openScanModal);
btnScanClose.addEventListener('click', closeScanModal);

btnManualSubmit.addEventListener('click', () => handleBarcodeInput(manualBarcode.value));
manualBarcode.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') handleBarcodeInput(manualBarcode.value);
});
btnSampleUse.addEventListener('click', () => handleBarcodeInput(sampleSelect.value));

heroStage.addEventListener('click', (e) => {
  if (!activeSpecimen || activeMorph || activeGraduation || activeHatch || activeMiniGame) return;
  const rect = heroStage.getBoundingClientRect();
  const tapX = e.clientX - rect.left;
  const tapY = e.clientY - rect.top;
  const hitPet =
    lastPetHitBox &&
    tapX >= lastPetHitBox.left &&
    tapX <= lastPetHitBox.right &&
    tapY >= lastPetHitBox.top &&
    tapY <= lastPetHitBox.bottom;

  if (hitPet) {
    if (state.cryoSleep || state.isSleeping) {
      playMoodSfx(state.cryoSleep ? 'Cryo-Sleep' : 'Sleepy');
      drowsyWobbleUntil = Date.now() + 420;
      return;
    }
    playPetPat();
    pokeBoostUntil = Date.now() + 700;
    playAction('play', { subKind: 'pet' }, 900);
    const now = Date.now();
    if (now - lastDirectPatAt >= 4000) {
      lastDirectPatAt = now;
      state.needs = {
        ...state.needs,
        happiness: Math.min(100, (state.needs?.happiness ?? 85) + 4),
      };
      saveState(state);
      showFloatingXp(0, ['+4 HAPPY']);
      syncUI();
    }
    return;
  }

  if (state.cryoSleep || state.isSleeping) return;
  playStageTap();
  pokeBoostUntil = Date.now() + 700;
  const nx = tapX / Math.max(1, rect.width);
  const fullH = fullStageHeight || rect.height;
  const hiddenTopPx = Math.max(0, fullH - rect.height);
  const ny = (tapY + hiddenTopPx) / Math.max(1, fullH);
  const minSkyYNorm = Math.min(0.73, Math.max(0.24, (hiddenTopPx + 175) / Math.max(1, fullH)));
  const moodInfo = getEffectiveMoodInfo();
  const isSleepy = moodInfo.mood === 'Sleepy' || moodInfo.mood === 'Cryo-Sleep';
  motion.tapTo(nx, ny, activeSpecimen.traits.archetype, isSleepy, minSkyYNorm);
});

btnSound.addEventListener('click', () => {
  state.soundOn = !state.soundOn;
  setSoundEnabled(state.soundOn);
  if (state.soundOn) playClick();
  saveState(state);
  syncUI();
});

btnTestMood.addEventListener('click', () => {
  if (!state.specimen) return;
  const idx = DEBUG_MOOD_CYCLE.indexOf(debugMoodOverride);
  debugMoodOverride = DEBUG_MOOD_CYCLE[(idx + 1) % DEBUG_MOOD_CYCLE.length];
  settingsModal.classList.add('hidden');
  syncUI();
  playMoodSfx(getEffectiveMoodInfo().mood);
  showToast(debugMoodOverride ? `Previewing mood: ${debugMoodOverride}` : 'Mood preview reset to live');
});

btnTestUnwell.addEventListener('click', () => {
  if (!state.specimen) return;
  const cur = state.wellness?.state || 'healthy';
  const next = cur === 'healthy' ? 'cold' : cur === 'cold' ? 'tummy' : 'healthy';
  state.wellness = { state: next, timerHours: 0, lowHours: 0, recoveredAt: null };
  state.isSleeping = false;
  state.cryoSleep = false;
  debugMoodOverride = null;
  saveState(state);
  settingsModal.classList.add('hidden');
  syncUI();
  playMoodSfx(getEffectiveMoodInfo().mood);
  showToast(`Wellness: ${next.toUpperCase()}`);
});

btnTestArchetype.addEventListener('click', () => {
  if (!state.specimen) return;
  const idx = DEBUG_ARCHETYPE_CYCLE.indexOf(debugArchetypeOverride);
  debugArchetypeOverride = DEBUG_ARCHETYPE_CYCLE[(idx + 1) % DEBUG_ARCHETYPE_CYCLE.length];
  rebuildSpecimen();
  settingsModal.classList.add('hidden');
  syncUI();
  showToast(`Archetype: ${activeSpecimen.traits.archetype.toUpperCase()}`);
});

btnTestWeather.addEventListener('click', () => {
  const idx = DEBUG_WEATHER_CYCLE.indexOf(debugWeatherOverride);
  debugWeatherOverride = DEBUG_WEATHER_CYCLE[(idx + 1) % DEBUG_WEATHER_CYCLE.length];
  settingsModal.classList.add('hidden');
  showToast(debugWeatherOverride ? `Weather: ${debugWeatherOverride.toUpperCase()}` : 'Weather: LIVE');
});

btnTestTime.addEventListener('click', () => {
  const idx = DEBUG_TIME_CYCLE.indexOf(debugTimeOverride);
  debugTimeOverride = DEBUG_TIME_CYCLE[(idx + 1) % DEBUG_TIME_CYCLE.length];
  settingsModal.classList.add('hidden');
  showToast(debugTimeOverride ? `Time: ${debugTimeOverride.toUpperCase()}` : 'Time: LIVE CLOCK');
});

btnTestSeason.addEventListener('click', () => {
  const idx = DEBUG_SEASON_CYCLE.indexOf(debugSeasonOverride);
  debugSeasonOverride = DEBUG_SEASON_CYCLE[(idx + 1) % DEBUG_SEASON_CYCLE.length];
  settingsModal.classList.add('hidden');
  showToast(debugSeasonOverride ? `Season: ${debugSeasonOverride.toUpperCase()}` : 'Season: LIVE');
});

btnTestMoon.addEventListener('click', () => {
  const idx = DEBUG_MOON_CYCLE.indexOf(debugMoonOverride);
  debugMoonOverride = DEBUG_MOON_CYCLE[(idx + 1) % DEBUG_MOON_CYCLE.length];
  settingsModal.classList.add('hidden');
  const astro = getEffectiveAstro();
  showToast(debugMoonOverride !== null ? `Moon: ${astro.moonPhaseName}` : 'Moon: LIVE');
});

function openPetInfoModal() {
  if (activeMorph || activeGraduation || activeHatch) return;
  if (openTraySlot) closeTray();
  playClick();
  syncUI();
  if (state.specimen) {
    infoEvoStrip.classList.remove('hidden');
    renderEvoStrip(infoEvoStrip, {
      seed: state.specimen.seed,
      currentTier: state.tier || 1,
      evoHistory: state.evoHistory || {},
      archetypeOverride: debugArchetypeOverride,
    });
  } else {
    infoEvoStrip.classList.add('hidden');
  }
  infoModal.classList.remove('hidden');
}

let previewHabitatId = null;
let previewHabitatTimer = null;
let meadowPreviewActive = false;

function getActiveMainHabitatId() {
  if (previewHabitatId) return previewHabitatId;
  return canUseHabitat(state, state.habitatId) ? state.habitatId : 'meadow';
}

function getActiveMeadowHabitatId() {
  return canUseHabitat(state, state.meadowHabitatId) ? state.meadowHabitatId : 'meadow';
}

function clearPreviewHabitat() {
  if (previewHabitatTimer) {
    clearTimeout(previewHabitatTimer);
    previewHabitatTimer = null;
  }
  previewHabitatId = null;
  habitatPreviewBar.classList.add('hidden');
}

function startPreviewHabitat(hab) {
  clearPreviewHabitat();
  previewHabitatId = hab.id;
  habitatPreviewLabel.textContent = `PREVIEWING ${hab.name.toUpperCase()}`;
  habitatPreviewBar.classList.remove('hidden');
  previewHabitatTimer = setTimeout(() => {
    clearPreviewHabitat();
  }, 8000);
}

function renderLocationsGrid() {
  if (!locationsGrid) return;
  locationsGrid.innerHTML = '';
  const activeId = getActiveMainHabitatId();
  const astro = getEffectiveAstro();
  const weather = debugWeatherOverride || getSimulatedWeather();
  const isNight = !astro.isDaylight;

  HABITATS.forEach((hab) => {
    const unlocked = canUseHabitat(state, hab.id);
    const isActive = activeId === hab.id;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `location-card${isActive ? ' active' : ''}`;

    const c = document.createElement('canvas');
    c.width = 48;
    c.height = 28;
    renderHabitat(c.getContext('2d'), {
      habitatId: hab.id,
      mode: 'color',
      astro,
      weather,
      isNight,
      tick: 0,
      width: 48,
      height: 28,
      pixelSize: 1,
    });

    const row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:4px;';
    const title = document.createElement('span');
    title.style.cssText = 'font-size:11.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
    title.textContent = hab.name;

    const badge = document.createElement('span');
    badge.className = 'tray-badge';
    badge.textContent = isActive ? 'ACTIVE' : unlocked ? 'OPEN' : 'LOCK';

    row.appendChild(title);
    row.appendChild(badge);
    btn.appendChild(c);
    btn.appendChild(row);

    btn.addEventListener('click', () => {
      playClick();
      if (unlocked) {
        clearPreviewHabitat();
        state.habitatId = hab.id;
        state.meadowHabitatId = hab.id;
        saveState(state);
        renderLocationsGrid();
        syncUI();
        showToast(`Location: ${hab.name}`);
      } else {
        settingsModal.classList.add('hidden');
        startPreviewHabitat(hab);
      }
    });

    locationsGrid.appendChild(btn);
  });
}

function openUnlockModal() {
  unlockBillingNote.classList.add('hidden');
  unlockPriceBadge.textContent = `${MEADOW_PACK_PRICE_LABEL} · One-Time`;
  btnUnlockBuy.textContent = `UNLOCK · ${MEADOW_PACK_PRICE_LABEL}`;
  unlockModal.classList.remove('hidden');
}

btnHabitatPreviewKeep.addEventListener('click', () => {
  playClick();
  clearPreviewHabitat();
});

btnHabitatPreviewUnlock.addEventListener('click', () => {
  playClick();
  openUnlockModal();
});

btnUnlockClose.addEventListener('click', () => {
  unlockModal.classList.add('hidden');
});

btnUnlockBuy.addEventListener('click', async () => {
  playClick();
  const res = await requestPurchaseMeadowPack();
  if (!res.ok) {
    unlockBillingNote.textContent =
      'In-app purchases launch in the Android release — toggle Simulate Unlock in Dev Tools to test!';
    unlockBillingNote.classList.remove('hidden');
  }
});

btnUnlockRestore.addEventListener('click', async () => {
  playClick();
  const res = await restorePurchases();
  if (!res.ok) {
    unlockBillingNote.textContent = 'No previous purchases found in this preview build.';
    unlockBillingNote.classList.remove('hidden');
  }
});

btnTestUnlock.addEventListener('click', () => {
  playClick();
  const nextVal = !hasMeadowPack(state);
  state.entitlements = { ...(state.entitlements || {}), meadowPack: nextVal };
  if (!nextVal) {
    state.habitatId = 'meadow';
    state.meadowHabitatId = 'meadow';
    clearPreviewHabitat();
    meadowPreviewActive = false;
    meadow.setPreviewMode(false);
  } else {
    clearPreviewHabitat();
  }
  saveState(state);
  btnTestUnlock.textContent = `Simulate Unlock: ${nextVal ? 'ON' : 'OFF'}`;
  renderLocationsGrid();
  if (!rosterModal.classList.contains('hidden')) renderRosterModal();
  if (meadowOpen) openMeadowScreen({ preview: !nextVal });
  syncUI();
  showToast(`Meadow Pack: ${nextVal ? 'UNLOCKED (TEST)' : 'LOCKED (FREE)'}`);
});

function openSettingsModal() {
  if (activeMorph || activeGraduation || activeHatch || activeMiniGame) return;
  if (openTraySlot) closeTray();
  playClick();
  btnTestUnlock.textContent = `Simulate Unlock: ${hasMeadowPack(state) ? 'ON' : 'OFF'}`;
  renderLocationsGrid();
  syncUI();
  settingsModal.classList.remove('hidden');
}

morphBarWrap.addEventListener('click', openPetInfoModal);
morphBarWrap.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    openPetInfoModal();
  }
});
moodPill.addEventListener('click', (e) => {
  e.stopPropagation();
  if (state.specimen) playMoodSfx(getEffectiveMoodInfo().mood);
  openPetInfoModal();
});

btnInfoClose.addEventListener('click', () => {
  infoModal.classList.add('hidden');
});

btnSettingsOpen.addEventListener('click', openSettingsModal);
btnMeadowSettings.addEventListener('click', openSettingsModal);
btnSettingsClose.addEventListener('click', () => {
  settingsModal.classList.add('hidden');
});

btnTestEgg.addEventListener('click', () => {
  const randomCode = String(Math.floor(3000000000000 + Math.random() * 6000000000000));
  const egg = createEggFromBarcode(randomCode, { category: 'TEST', origin: 'Lab Test' });
  settingsModal.classList.add('hidden');
  handleDroppedEgg(egg);
});

const SAMPLE_GRAD_SEEDS = [
  { seed: '765457744650', arch: 'bunny', t2: 'fresh', t3: 'protein' },
  { seed: '3017620422003', arch: 'flyer', t2: 'sugar', t3: 'sugar' },
  { seed: '5449000000996', arch: 'wisp', t2: 'synth', t3: 'fresh' },
  { seed: '9780143127741', arch: 'walker', t2: 'protein', t3: 'protein' },
  { seed: '8806098932145', arch: 'crawler', t2: 'fresh', t3: 'synth' },
  { seed: '2045120004921', arch: 'flyer', t2: 'fresh', t3: 'fresh' },
];

btnTestGrad.addEventListener('click', () => {
  const idx = (state.album || []).length % SAMPLE_GRAD_SEEDS.length;
  const tpl = SAMPLE_GRAD_SEEDS[idx];
  const now = Date.now() + idx;
  const grad = {
    id: `grad-test-${tpl.seed}-${now}`,
    seed: tpl.seed,
    name: getPetName(tpl.seed),
    day: 8 + idx,
    evoHistory: { t2: tpl.t2, t3: tpl.t3 },
    pureResonance: tpl.t2 === tpl.t3,
    archetypeOverride: tpl.arch,
    pinned: idx === 0,
    hiddenInMeadow: false,
    archivedAt: now,
  };
  state.album = [grad, ...(state.album || [])];
  meadowSparkle = true;
  saveState(state);
  meadow.syncAlbum(state.album);
  syncUI();
  showToast(`Added ${grad.name} (${tpl.arch.toUpperCase()}) to Meadow!`);
});

btnTestGradFx.addEventListener('click', () => {
  if (!state.specimen || activeMorph || activeGraduation) return;
  settingsModal.classList.add('hidden');
  if (openTraySlot) closeTray();
  startGraduationSequence({
    preSpecimen: activeSpecimen,
    gradEntry: null,
    displayName: getDisplayName(state.specimen),
    isPure: false,
    isPreview: true,
  });
});

btnFieldTestToggle.addEventListener('click', () => {
  fieldTestMode = !fieldTestMode;
  btnFieldTestToggle.textContent = `Field-Test Mode: ${fieldTestMode ? 'ON' : 'OFF'}`;
  btnFieldTestToggle.classList.toggle('active', fieldTestMode);
  syncUI();
});

btnFieldTestCopy.addEventListener('click', async () => {
  const txt = JSON.stringify(fieldTestLog, null, 2);
  try {
    await navigator.clipboard?.writeText(txt);
    showToast(`Copied ${fieldTestLog.length} scan logs!`);
  } catch {
    showToast('Clipboard unavailable.', true);
  }
});

btnFieldTestClear.addEventListener('click', () => {
  fieldTestLog = [];
  syncFieldTestSummary();
  showToast('Field-Test log cleared.');
});

// --- Living Meadow Sanctuary, Keepsake Card & Roster ---
function openMeadowScreen({ preview = false } = {}) {
  if (activeMorph || activeGraduation || activeHatch || activeMiniGame) return;
  if (openTraySlot) closeTray();
  playClick();
  meadowSparkle = false;
  meadowOpen = true;
  meadowPreviewActive = Boolean(preview && !hasMeadowPack(state));
  meadow.setPreviewMode(meadowPreviewActive);
  meadowHintText.classList.toggle('hidden', meadowPreviewActive);
  meadowFooterBar.classList.toggle('hidden', meadowPreviewActive);
  meadowPreviewBar.classList.toggle('hidden', !meadowPreviewActive);
  meadowScreen.classList.remove('hidden');
  infoModal.classList.add('hidden');
  meadow.syncAlbum(state.album || []);
  syncMeadowCanvasSize();
  syncUI();
}

function openAlbumModal() {
  if (activeMorph || activeGraduation || activeHatch || activeMiniGame) return;
  if (openTraySlot) closeTray();
  playClick();
  meadowSparkle = false;
  renderRosterModal();
  rosterModal.classList.remove('hidden');
  syncUI();
}

function closeMeadowScreen() {
  playClick();
  meadowOpen = false;
  meadowPreviewActive = false;
  meadow.setPreviewMode(false);
  meadowScreen.classList.add('hidden');
}

btnMeadowChip.addEventListener('click', () => {
  if (hasMeadowPack(state)) {
    openMeadowScreen({ preview: false });
  } else {
    openAlbumModal();
  }
});
btnMeadowBack.addEventListener('click', closeMeadowScreen);
btnMeadowPreviewBack.addEventListener('click', closeMeadowScreen);
btnMeadowUnlock.addEventListener('click', () => {
  playClick();
  openUnlockModal();
});
btnMeadowPreview.addEventListener('click', () => {
  rosterModal.classList.add('hidden');
  openMeadowScreen({ preview: true });
});
btnOpenUnlock.addEventListener('click', () => {
  playClick();
  openUnlockModal();
});

btnMeadowLeft.addEventListener('click', () => {
  if (!meadowPreviewActive) meadow.panBy(-140);
});
btnMeadowRight.addEventListener('click', () => {
  if (!meadowPreviewActive) meadow.panBy(140);
});

let meadowDragActive = false;
let meadowDragStartX = 0;
let meadowDragMoved = false;

meadowStage.addEventListener('pointerdown', (e) => {
  if (meadowPreviewActive) return;
  if (e.target.closest('button')) return;
  meadowDragActive = true;
  meadowDragMoved = false;
  meadowDragStartX = e.clientX;
  meadowStage.setPointerCapture?.(e.pointerId);
});

meadowStage.addEventListener('pointermove', (e) => {
  if (!meadowDragActive) return;
  const dx = e.clientX - meadowDragStartX;
  if (Math.abs(dx) > 5) meadowDragMoved = true;
  if (meadowDragMoved) {
    meadow.panBy(-dx);
    meadowDragStartX = e.clientX;
  }
});

meadowStage.addEventListener('pointerup', (e) => {
  if (!meadowDragActive) return;
  meadowDragActive = false;
  if (!meadowDragMoved) {
    const rect = meadowStage.getBoundingClientRect();
    const vx = e.clientX - rect.left;
    const vy = e.clientY - rect.top;
    const astro = getEffectiveAstro();
    const isNight = !astro.isDaylight;
    meadow.handleTap(vx, vy, isNight);
  }
});

function openKeepsakeModal(grad) {
  activeKeepsakeGrad = grad;
  const sprite = getGradSpriteEntry(grad, 4);
  keepsakeSpecimen = sprite.specimen;

  const displayName = grad.name || getPetName(grad.seed);
  const evoLabel = formatArchetypeLabel(displayName, 3, grad.evoHistory).split(' · ')[1] || 'Wild';
  const isPure = grad.pureResonance || grad.evoHistory?.t2 === grad.evoHistory?.t3;

  keepsakeNameText.textContent = displayName;
  keepsakePath.textContent = `Stage 3 · ${evoLabel}`;
  keepsakePure.classList.toggle('hidden', !isPure);

  const dateStr = new Date(grad.archivedAt || Date.now()).toLocaleDateString();
  const origin = getGs1RegionBadge(grad.seed);
  const suffix = String(grad.seed).slice(-4);
  keepsakeMeta.innerHTML = `
    Origin: <strong>#${suffix} · ${origin}</strong><br/>
    Days Raised: <strong>${grad.day || 1}</strong> · Graduated: <strong>${dateStr}</strong>
  `;

  btnKeepsakePin.textContent = grad.pinned ? '★ PINNED' : 'PIN TO MEADOW';
  btnKeepsakePin.classList.toggle('hidden', !hasMeadowPack(state));
  btnKeepsakeRemove.classList.toggle('hidden', !DEV_TEST_CONTROLS);
  renderEvoStrip(keepsakeEvoStrip, {
    seed: grad.seed,
    currentTier: 3,
    evoHistory: grad.evoHistory || {},
    pureResonance: Boolean(isPure),
    archetypeOverride: grad.archetypeOverride || null,
  });
  keepsakeModal.classList.remove('hidden');
}

let activeRenameTarget = null; // { type: 'active' } | { type: 'album', gradId }
let shufflePool = [];
let shuffleCursor = 0;

function openRenameModal(target) {
  if (openTraySlot) closeTray();
  activeRenameTarget = target;
  let current = '';
  if (target.type === 'active' && state.specimen) {
    current = getDisplayName(state.specimen);
  } else if (target.type === 'album') {
    const grad = (state.album || []).find((g) => g.id === target.gradId);
    current = grad ? grad.name || getPetName(grad.seed) : '';
  }

  const taken = new Set(
    [
      ...(state.album || [])
        .filter((g) => target.type !== 'album' || g.id !== target.gradId)
        .map((g) => g.name),
      target.type !== 'active' && state.specimen ? getDisplayName(state.specimen) : null,
    ]
      .filter(Boolean)
      .map((n) => String(n).trim().toLowerCase())
  );

  shufflePool = PET_NAMES.filter((n) => !taken.has(n.toLowerCase()));
  if (shufflePool.length === 0) shufflePool = [...PET_NAMES];
  // Fisher-Yates shuffle so every session cycles cleanly without 2-name ping-pong
  for (let i = shufflePool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shufflePool[i], shufflePool[j]] = [shufflePool[j], shufflePool[i]];
  }
  shuffleCursor = 0;

  renameInput.value = current;
  renameModal.classList.remove('hidden');
  setTimeout(() => {
    renameInput.focus();
    renameInput.select();
  }, 20);
}

function submitRename() {
  if (!activeRenameTarget) return;
  const val = renameInput.value;
  if (activeRenameTarget.type === 'active') {
    state = renameActivePet(state, val);
    saveState(state);
    syncUI();
  } else if (activeRenameTarget.type === 'album') {
    const gradId = activeRenameTarget.gradId;
    state = renameAlbumPet(state, gradId, val);
    saveState(state);
    const updated = (state.album || []).find((g) => g.id === gradId);
    if (updated) {
      activeKeepsakeGrad = updated;
      keepsakeNameText.textContent = updated.name;
    }
    meadow.syncAlbum(state.album || []);
    if (!rosterModal.classList.contains('hidden')) renderRosterModal();
    syncUI();
  }
  activeRenameTarget = null;
  renameModal.classList.add('hidden');
  playClick();
}

specimenLabel.addEventListener('click', () => {
  if (!state.specimen || activeMorph || activeGraduation) return;
  playClick();
  openRenameModal({ type: 'active' });
});

keepsakeName.addEventListener('click', () => {
  if (!activeKeepsakeGrad) return;
  playClick();
  openRenameModal({ type: 'album', gradId: activeKeepsakeGrad.id });
});

btnRenameSave.addEventListener('click', submitRename);
renameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') submitRename();
});

btnRenameShuffle.addEventListener('click', () => {
  playClick();
  if (shufflePool.length === 0) shufflePool = [...PET_NAMES];
  const curVal = String(renameInput.value || '').trim().toLowerCase();
  let nextName = shufflePool[shuffleCursor % shufflePool.length];
  shuffleCursor = (shuffleCursor + 1) % shufflePool.length;
  if (shufflePool.length > 1 && nextName.toLowerCase() === curVal) {
    nextName = shufflePool[shuffleCursor % shufflePool.length];
    shuffleCursor = (shuffleCursor + 1) % shufflePool.length;
  }
  renameInput.value = nextName;
});

btnRenameCancel.addEventListener('click', () => {
  activeRenameTarget = null;
  renameModal.classList.add('hidden');
});

btnKeepsakeClose.addEventListener('click', () => {
  keepsakeModal.classList.add('hidden');
  activeKeepsakeGrad = null;
  keepsakeSpecimen = null;
});

btnKeepsakePin.addEventListener('click', () => {
  if (!activeKeepsakeGrad) return;
  activeKeepsakeGrad.pinned = !activeKeepsakeGrad.pinned;
  saveState(state);
  meadow.syncAlbum(state.album || []);
  btnKeepsakePin.textContent = activeKeepsakeGrad.pinned ? '★ PINNED' : 'PIN TO MEADOW';
});

btnKeepsakeRemove.addEventListener('click', () => {
  if (!activeKeepsakeGrad) return;
  const id = activeKeepsakeGrad.id;
  state.album = (state.album || []).filter((g) => g.id !== id);
  saveState(state);
  meadow.syncAlbum(state.album);
  keepsakeModal.classList.add('hidden');
  activeKeepsakeGrad = null;
  keepsakeSpecimen = null;
  syncUI();
});

function renderRosterModal() {
  const unlocked = hasMeadowPack(state);
  const album = [...(state.album || [])];
  rosterTitle.textContent = unlocked ? 'MEADOW ROSTER' : `KEEPSAKE ALBUM (${album.length})`;
  rosterFreeBanner.classList.toggle('hidden', unlocked);

  rosterList.innerHTML = '';
  if (rosterSortFavorites && unlocked) {
    album.sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  }
  if (album.length === 0) {
    rosterList.innerHTML = `<p style="font-size:12px;color:var(--ink-muted);margin:4px 0;">No graduated pets in your Album yet.</p>`;
    return;
  }

  album.forEach((grad) => {
    const card = document.createElement('div');
    card.className = 'egg-card';
    const c = document.createElement('canvas');
    c.className = 'egg-canvas';
    c.width = 64;
    c.height = 64;
    const sprite = getGradSpriteEntry(grad, 2);
    c.getContext('2d').drawImage(sprite.frames.idle, 0, 0);

    const evoLabel = formatArchetypeLabel(grad.name, 3, grad.evoHistory).split(' · ')[1] || 'Wild';
    const meta = document.createElement('div');
    meta.className = 'egg-meta';
    meta.innerHTML = `
      <p class="egg-title">${unlocked && grad.pinned ? '★ ' : ''}${grad.name}</p>
      <p class="egg-sub">${evoLabel} · Day ${grad.day || 1}${unlocked ? ` · ${grad.hiddenInMeadow ? 'Hidden' : 'Roaming'}` : ' · Keepsake'}</p>
    `;
    meta.style.cursor = 'pointer';
    meta.addEventListener('click', () => {
      if (!unlocked) {
        rosterModal.classList.add('hidden');
        openKeepsakeModal(grad);
        return;
      }
      if (grad.hiddenInMeadow) {
        grad.hiddenInMeadow = false;
        saveState(state);
        meadow.syncAlbum(state.album);
      }
      rosterModal.classList.add('hidden');
      meadow.panToPet(grad.id);
    });

    const actions = document.createElement('div');
    actions.className = 'egg-actions';

    if (unlocked) {
      const pinBtn = document.createElement('button');
      pinBtn.type = 'button';
      pinBtn.className = `btn-chip ${grad.pinned ? 'active' : ''}`;
      pinBtn.textContent = grad.pinned ? '★' : '☆';
      pinBtn.addEventListener('click', () => {
        grad.pinned = !grad.pinned;
        saveState(state);
        meadow.syncAlbum(state.album);
        renderRosterModal();
      });

      const visBtn = document.createElement('button');
      visBtn.type = 'button';
      visBtn.className = 'btn-chip';
      visBtn.textContent = grad.hiddenInMeadow ? 'SHOW' : 'HIDE';
      visBtn.addEventListener('click', () => {
        grad.hiddenInMeadow = !grad.hiddenInMeadow;
        saveState(state);
        meadow.syncAlbum(state.album);
        renderRosterModal();
      });

      actions.appendChild(pinBtn);
      actions.appendChild(visBtn);
    } else {
      const viewBtn = document.createElement('button');
      viewBtn.type = 'button';
      viewBtn.className = 'btn-chip';
      viewBtn.textContent = 'VIEW';
      viewBtn.addEventListener('click', () => {
        rosterModal.classList.add('hidden');
        openKeepsakeModal(grad);
      });
      actions.appendChild(viewBtn);
    }

    card.appendChild(c);
    card.appendChild(meta);
    card.appendChild(actions);
    rosterList.appendChild(card);
  });
}

btnRosterOpen.addEventListener('click', () => {
  playClick();
  renderRosterModal();
  rosterModal.classList.remove('hidden');
});

btnRosterSort.addEventListener('click', () => {
  rosterSortFavorites = !rosterSortFavorites;
  btnRosterSort.textContent = rosterSortFavorites ? 'FAVORITES' : 'RECENT';
  renderRosterModal();
});

btnRosterClose.addEventListener('click', () => {
  rosterModal.classList.add('hidden');
});

btnTestMorph.addEventListener('click', () => {
  if (!state.specimen) return;
  const nextActiveIdx = (state.activeDays || []).length + 1;
  state.activeDays = [...(state.activeDays || []), `test-day-${nextActiveIdx}`];
  state.day = Math.max(state.day + 1, state.activeDays.length);
  state.xp = (state.xp || 0) + 150;

  if (state.tier === 3) {
    const nextAdultIdx = (state.adultActiveDays || []).length + 1;
    state.adultActiveDays = [...(state.adultActiveDays || []), `test-adult-${nextAdultIdx}`];
    state.bondXp = (state.bondXp || 0) + 150;
  }

  state.morphReady = computeMorphReady(state);
  saveState(state);
  settingsModal.classList.add('hidden');
  syncUI();
  showFloatingXp(150, ['TEST +1 DAY']);
});

btnTestMorphFx.addEventListener('click', () => {
  if (!state.specimen || activeMorph) return;
  const domDna = getDominantDna(state.stats || {});
  const nextTier = Math.min(3, (state.tier || 1) + 1);
  const previewPost = generatePixelSpecimen(state.specimen.seed, {
    size: 32,
    tier: nextTier,
    evoHistory: {
      t2: state.evoHistory?.t2 || domDna,
      t3: nextTier === 3 ? domDna : null,
    },
    archetypeOverride: debugArchetypeOverride,
  });
  settingsModal.classList.add('hidden');
  if (openTraySlot) closeTray();
  startMorphSequence({
    preSpecimen: activeSpecimen,
    postSpecimen: previewPost,
    dnaKey: domDna,
    isPure: (state.tier || 1) === 2 && state.evoHistory?.t2 === domDna,
    isPreview: true,
    morphedTo: nextTier,
  });
});

btnTestHatchFx.addEventListener('click', () => {
  if (activeMorph || activeGraduation || activeHatch) return;
  const seed = state.specimen?.seed || '049000042566';
  const eggMeta = createEggFromBarcode(seed);
  const previewBaby = generatePixelSpecimen(seed, {
    size: 32,
    tier: 1,
    archetypeOverride: debugArchetypeOverride,
  });
  settingsModal.classList.add('hidden');
  if (openTraySlot) closeTray();
  startHatchSequence(eggMeta, {
    isPreview: true,
    postSpecimen: previewBaby,
    displayName: state.specimen ? getDisplayName(state.specimen) : getPetName(seed),
  });
});

btnTestCryo.addEventListener('click', () => {
  if (!state.specimen) return;
  state.cryoSleep = true;
  state.isSleeping = false;
  state.needs.hunger = 10;
  saveState(state);
  settingsModal.classList.add('hidden');
  syncUI();
});

btnResetSave.addEventListener('click', () => {
  if (!window.confirm('Reset your current save and start a new egg?')) return;
  state = resetState();
  openTraySlot = null;
  pendingFullItem = null;
  pendingOverflowEgg = null;
  basketSparkle = false;
  closeTray();
  miniToast.classList.add('hidden');
  floatingXpEl.classList.add('hidden');
  rebuildSpecimen();
  settingsModal.classList.add('hidden');
  infoModal.classList.add('hidden');
  if (meadowOpen) closeMeadowScreen();
  syncUI();
});

// Init
rebuildSpecimen();
syncUI();
rafId = requestAnimationFrame(renderLoop);
