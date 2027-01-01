# `SPECIMEN_LAB_DEV` — Project, Creature, Maintenance & Meadow Context

**Studio:** Sporadically Intelligent Development  
**Workspace:** `c:\wamp64\www\specimen-lab`  
**Dev Server:** `npx.cmd vite --port 5173` → `http://localhost:5173/index.html`  
**Current Milestone:** Phase 2 + Living Meadow Sanctuary complete. Phase 3 (PNG Receipt Export, 2D AR Photo Mode) & Phase 4 (Capacitor Android) pending.

---

## 1. File Structure

- `index.html` & `src/main.js` — `100dvh` 8-bit pastel handheld-toy UI: top bar (`BASKET 0/6`, procedural pet name, `INFO`), `flex: 1` Meadow habitat stage (`#hero-stage` with `#mood-pill`, `#meadow-chip`, `#floating-xp`, stepped-pixel cloud SVG `#thought-bubble`), slim `MORPH` / `BOND` bar, 4 tactile keycap buttons (`FEED`, `DRINK`, `PLAY`, `CARE`) + slide-up trays, `SCAN BARCODE` CTA, `INFO` drawer, `MEADOW` sanctuary screen, `KEEPSAKE CARD`, `ROSTER`, and Egg Basket modals.
- `pixel-test.html` & `src/pixelPet/pixel-test.js` — Standalone `32×32` QA grid (16 random specimens, `T1→T2→T3` strip, 4-way DNA compare, `8-Bit Color` / `Retro LCD` / `Classic LCD` dev contrast QA).
- `rig-test.html` & `src/rig-test.js` — Archived Phase 1 capsule-rig evolution playground (`src/pet/*`).
- `src/config.js` — `APP_TITLE`, `STUDIO_NAME`, palette constants, `OFF_BASE_URL` / `OBF_BASE_URL` / `OPF_BASE_URL`, `OFF_REQUEST_TIMEOUT_MS = 3500`, `MISS_CACHE_TTL_MS = 24h`, `DAILY_SCAN_LIMIT = 5`, `SCAN_COOLDOWN_MS = 48h`, `INVENTORY_CAPS`, `MORPH_THRESHOLDS`, `BOND_THRESHOLDS`, `XP_TABLE`, `EGG_BASKET_CAP = 6`, `EGG_DROP_UNIQUE = 0.15`, `EGG_DROP_REPEAT = 0.08`, `EGG_PITY_SCANS = 15`, `DEV_TEST_CONTROLS`.
- `src/state/store.js` — Versioned `localStorage` save state (`specimen_lab_save_v4`, safely migrating `v3`/`v2`) separated from external Open-DB cache (`specimen_lab_ext_cache_v2` for ODbL 1.0 hygiene).
- `src/pixelPet/generator.js` — Deterministic `32×32` skeleton-free 8-bit procedural pet generator, 3-frame mirrored `flyer` wing masks (`wingFrames: { up, mid, down }`), and `T1→T2→T3` DNA mutations.
- `src/pixelPet/renderer.js` — Multi-frame `32×32` renderer (`imageSmoothingEnabled = false`), mood-driven face/posture/particles, relaxed `1-px` horizontal dash `Sleepy` eyes, `flyer` 3-frame flap, `walker`/`crawler` foot waddle, `bunny` hop, `wisp` tip sway + sparkles, `1-px` directional glance, and detached altitude-shrinking ground shadow.
- `src/pixelPet/motion.js` — `PetMotionController` (`idle` / `roam` / `pause` / `sleep` / `tap_visit`) for ground roaming (`0.77..0.86` Y) and 2D sky flight (`0.24..0.54` Y).
- `src/pixelPet/skyAstro.js` — Pure offline, zero-permission astronomy helper (`TZ_COORDS` lookup, solar declination, sunrise/sunset, DST-aware solar noon, `elevationDeg`, `seasonalPeakFactor`, synodic `moonPhase`).
- `src/pixelPet/habitats.js` — `ResizeObserver`-driven `4px` `1:1` square-pixel habitat renderer: `4×4` Bayer ordered-dithered elevation sky palettes, solar arc behind clouds/hills, `11×11` pixel-shaded moon phases, deterministic offline weather (`clear`, `cloudy`, `rain`, `snow`), smooth layered hills + curved foreground meadow (no `1×1` checkerboard), and wide-world `scrollX` + static landmarks.
- `src/pixelPet/eggs.js` — `renderPixelEgg` (`16×16` palette-tinted speckled pixel eggs with twinkling sparkles for `RARE`/`ANOMALY`).
- `src/meadow/spriteCache.js` — Offscreen sprite frame cache (`idle`, `stepA`/`stepB`, `blink`, `sleep`, `flapUp`/`flapMid`/`flapDown`) for smooth multi-pet Meadow animation.
- `src/meadow/meadow.js` — `MeadowSanctuary` controller (`2.8×` viewport width, drag/button panning, up to `12` depth-sorted pets, nighttime sleep, proximity `♥`/`♪` social emotes, tap-to-call & Keepsake inspection).
- `src/game/needs.js` — 5-need decay (`hunger`, `thirst`, `happiness`, `cleanliness`, `energy`), sleep recovery, `30h` `Cryo-Sleep`, and `deriveMood`.
- `src/game/inventory.js` — 4-tray inventory management, `5/day` scan cap, `48h` cooldowns, same-day duplicate rejection, and daily `Lab Ration` tracking.
- `src/game/decoder.js` — 3-tier waterfall (`ISBN`/`ISSN`/`200-299` → `OFF` → `OBF` → `OPF` → honest `Unlisted Item` fallback) + 4-tray routing.
- `src/game/evolution.js` — `Morph` (`350` / `1050 XP` + `2` / `7` active days), `Stage 3 Bond` (`250 Bond XP` + `2` Adult active days → `SEND TO MEADOW!`), `+10% Legacy XP`, novelty/need-match/balanced-day bonuses, anti-spam caps, and procedural `getPetName(seed)`.
- `src/game/eggs.js` — `rollEggDrop` & `createEggFromBarcode` teaser metadata.
- `src/barcode/scanner.js` — On-device `getUserMedia` + `BarcodeDetector` adapter with manual entry, sample codes, and Capacitor native hook.
- `src/audio/sfx.js` — Synthesized Web Audio chiptune SFX.

---

## 2. Visual Aesthetic & UI Architecture

- **8-Bit Pastel Handheld Shell (`index.html`)**:
  - Background: warm buttercream `#FFF6E5` with `#F0E0C8` radial-dot grid.
  - Ink, `3–4px` borders & hard unblurred offset shadows: cocoa-plum `#4A344D` (muted `#7E6582`).
  - Cards/modals/trays: `#FFFDF9` paper white.
  - Tactile keycaps: `FEED` (`#FFD3B6`), `DRINK` (`#CBEBFF`), `PLAY` (`#E6D5FF`), `CARE` (`#C9F2DF`), with honey-gold `#FFD166` low-need bounce/dot; bottom CTA `SCAN BARCODE` in bubblegum pink `#FFA8C2`.
  - Softened DNA colors: `SUGAR` (`#FFC04D`), `PROTEIN` (`#FF7A85`), `FRESH` (`#6BE0B5`), `SYNTH` (`#6ECBF5`).
  - Typography: `Pixelify Sans` (UI/items) + `Silkscreen` (badges/pills) + crisp `shape-rendering="crispEdges"` pixel-art SVGs.
- **Stepped-Pixel Cloud Thought Bubble (`#thought-bubble`)**: Anchored dynamically to the pet's live head bounding box (`headBox`), flipping to above-left near the right edge while keeping icons (`Z z`, apple, droplet, star, soap bubbles) un-mirrored.

---

## 3. Pet Maintenance, Decoder & Progression Logic

- **5 Needs & Moods (`src/game/needs.js`)**:
  - Active hourly decay: `hunger` (`-3.2/hr`), `thirst` (`-4.0/hr`), `happiness` (`-2.8/hr`), `cleanliness` (`-2.0/hr`), `energy` (`-3.0/hr`).
  - Sleeping (`isSleeping`): `0.35×` decay + `+18/hr` energy recovery (auto-wakes at `100`).
  - `Cryo-Sleep`: triggers after `30h` (`CRYO_GRACE_BASE_HOURS`) without nourishment; pauses decay and wakes on any nourishing item or daily `Lab Ration`.
  - Mood priority: `Dormant` → `Cryo-Sleep` → `Sleepy` → `Hungry` (`<45`) → `Thirsty` (`<45`) → `Sleepy` (`<40` energy) → `Messy` (`<45`) → `Bored` (`<45`) → `Happy` (`>=78` avg) → `Content`.
- **3-DB Waterfall & 4-Tray Routing (`src/game/decoder.js`)**:
  1. Tier 1: `978`/`979` (`BOOK` → `play`, `ISBN`), `977` (`PERIODICAL` → `play`, `ISSN`), `200–299` (`MARKET_FOOD` → `feed`, `LOCAL`).
  2. Tier 2A (`OFF`), 2B (`OBF` → `care`, `BEAUTY`), 2C (`OPF` → `care`/`play`, `PRODUCT`) with `3.5s` timeout, `15 req/min` limiter, and `24h` miss cache in `specimen_lab_ext_cache_v2`.
  3. Tier 3: Honest deterministic `Unlisted Care Kit` / `Unlisted Gadget` (`UNLISTED`).
  - Tray caps: `FEED` (`6`), `DRINK` (`4`), `PLAY` (`4`), `CARE` (`4`), plus free baseline actions (`Lab Ration` 1×/day, `Tap Water`, `Pet / Toss` 5×/day XP cap, `Sleep / Wake`).
- **Morph, Bond & Egg Basket (`src/game/evolution.js`, `src/game/eggs.js`)**:
  - `Stage 1 → 2`: `350 XP` + `2` active days. `Stage 2 → 3`: `1050 XP` + `7` active days. Explicit `READY TO MORPH!` trigger.
  - `Stage 3 Bond`: `250 Bond XP` + `2` Adult active days → `SEND TO MEADOW!`, archiving into `state.album`, preserving tray items, and granting `+10% Legacy XP`.
  - Bonus egg drops (`15%` unique / `8%` repeat, pity at `15` scans) fill the 6-slot Egg Basket (`SWAP` or `CONVERT +20 XP` when full; empty-basket safety net hatches directly on next scan).

---

## 4. Living Meadow Sanctuary (`src/meadow/`)

- Entry via top-right `MEADOW · N` chip or `INFO` → `OPEN MEADOW`.
- `2.8×` horizontally pannable world (touch drag + `←`/`→` buttons) sharing live `skyAstro.js` sun/moon/stars, `4×4` Bayer sky gradients, layered hills/snowbanks, static landmarks (signpost, fence, pebbles), and weather.
- Up to `12` pre-baked `album` pets roam/fly with `y` depth sorting, nighttime `Zzz` sleep, proximity `♥`/`♪` social emotes, tap-to-call, `KEEPSAKE CARD` inspection (`PIN TO MEADOW`, `PURE RESONANCE`, `SAVE RECEIPT PNG` Phase 3 hook), and `ROSTER` drawer.

---

## 5. Guardrails & Remaining Phases
- **Guardrails**: Never use "Pantry Lab", "Barcode Pets", "Warcodes", or "Tamagotchi"; no Nutri-Score A–E badges; no OFF product photos; no 3×3 Rubik's-style cube branding; all camera decoding & photo compositing stay strictly on-device.
- **Next**: **Phase 3** (Lab Receipt PNG exporter on Keepsake Card, 2D AR Photo Mode) → **Phase 4** (Capacitor Android prep + `@capgo/camera-preview`).
