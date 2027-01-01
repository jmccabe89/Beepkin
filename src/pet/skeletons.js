import { buildCapsuleChainPath, SKEL_TIER_METRICS, buildDnaOverlays } from './evolution.js';

export const SKELETONS = {
  flame_fox: {
    id: 'flame_fox',
    name: 'Pyre-Kit (Ember Habitat)',
    habitatTheme: 'flame_habitat',
    tierPalettes: {
      1: { base: '#F78A74', light: '#FFC1B3', shadow: '#C74938', far: '#9E3224', outline: '#4A120C', accent: '#FFB84D', accentLight: '#FFF3B0', cream: '#FFF4E6', iris: '#FFD166', blush: 'rgba(255,130,160,0.45)' },
      2: { base: '#F05A3E', light: '#FFA270', shadow: '#A8261B', far: '#7D1912', outline: '#3D090D', accent: '#F7A61C', accentLight: '#FFF3B0', cream: '#FFEED6', iris: '#FFC875', blush: 'rgba(255,130,160,0.46)' },
      3: { base: '#E03B24', light: '#FF845C', shadow: '#8F160D', far: '#660D08', outline: '#300506', accent: '#F7A61C', accentLight: '#FFF3B0', cream: '#FFE8C2', iris: '#FFD166', blush: 'rgba(255,120,150,0.46)' },
    },
    buildParts(anim = {}, tier = 2, evoHistory = {}) {
      const pal = this.tierPalettes[tier] || this.tierPalettes[2];
      const m = SKEL_TIER_METRICS[tier] || SKEL_TIER_METRICS[2];
      const sway = Math.sin((anim.time || 0) * 2.4) * 1.8 + (anim.tailLag || 0) * 12;
      const earSway = Math.sin((anim.time || 0) * 2.0) * 0.9 + (anim.headLag || 0) * 8;
      const hasProtein = (tier >= 2 && evoHistory?.t2 === 'protein') || (tier === 3 && evoHistory?.t3 === 'protein');
      const chestBoost = hasProtein ? 1.12 : 1.0;

      const hR = 15.6 * m.head;
      const lS = m.limb;

      const farBackLeg = buildCapsuleChainPath([
        { x: -6, y: 12, r: 4.8 },
        { x: -7, y: 12 + 12 * lS, r: 3.3 },
        { x: -3, y: 13 + 12 * lS, r: 3.8 },
      ]);
      const farFrontLeg = buildCapsuleChainPath([
        { x: 14, y: 10, r: 4.2 },
        { x: 18, y: 10 + 11.5 * lS, r: 3.0 },
        { x: 21, y: 11 + 11.5 * lS, r: 3.6 },
      ]);

      const tail = new Path2D();
      if (tier === 1) {
        tail.moveTo(-14, 14);
        tail.bezierCurveTo(-24, 12 + sway * 0.3, -29, 2 + sway * 0.5, -24, -6 + sway);
        tail.bezierCurveTo(-21, -9 + sway, -18, -6 + sway, -18, 0 + sway * 0.5);
        tail.bezierCurveTo(-17, 6, -15, 9, -12, 9);
        tail.closePath();
      } else if (tier === 2) {
        tail.moveTo(-14, 14);
        tail.bezierCurveTo(-28, 12 + sway * 0.3, -39, -2 + sway * 0.6, -30, -18 + sway);
        tail.bezierCurveTo(-26, -24 + sway, -23, -24 + sway, -22, -16 + sway);
        tail.lineTo(-27, -23 + sway);
        tail.bezierCurveTo(-21, -18 + sway, -18, 0 + sway * 0.3, -12, 8);
        tail.closePath();
      } else {
        tail.moveTo(-14, 14);
        tail.bezierCurveTo(-31, 14 + sway * 0.3, -44, -4 + sway * 0.6, -35, -24 + sway);
        tail.lineTo(-28, -17 + sway);
        tail.lineTo(-30, -29 + sway);
        tail.lineTo(-23, -18 + sway);
        tail.lineTo(-21, -26 + sway);
        tail.bezierCurveTo(-18, -12 + sway * 0.5, -16, 4 + sway * 0.3, -12, 8);
        tail.closePath();
      }

      const torso = buildCapsuleChainPath([
        { x: -12, y: 11, r: 12.6 },
        { x: -2, y: 9, r: 11.4 },
        { x: 7, y: 3, r: 11.8 * chestBoost },
        { x: 10, y: -13, r: hR },
      ]);

      const snout = buildCapsuleChainPath([
        { x: 15, y: -8.5, r: 6.8 * m.head },
        { x: 23, y: -8.0, r: 4.8 * m.head },
      ]);

      const earBack = buildCapsuleChainPath([
        { x: 17, y: -13 - hR * 0.62, r: 5.0 },
        { x: 23 + earSway, y: -13 - hR * 0.62 - (tier === 1 ? 10 : tier === 2 ? 14 : 18), r: 1.8 },
      ]);
      const earFront = buildCapsuleChainPath([
        { x: -1, y: -13 - hR * 0.68, r: 6.2 },
        { x: -7 + earSway, y: -13 - hR * 0.68 - (tier === 1 ? 11 : tier === 2 ? 15 : 19), r: 2.2 },
      ]);
      const earTuft = buildCapsuleChainPath([
        { x: -1, y: -13 - hR * 0.72, r: 3.4 },
        { x: -5 + earSway, y: -13 - hR * 0.72 - (tier === 1 ? 7 : 11), r: 1.2 },
      ]);

      const nearBackLeg = buildCapsuleChainPath([
        { x: -14, y: 13, r: 7.2 },
        { x: -15, y: 13 + 13 * lS, r: 4.0 },
        { x: -11, y: 15 + 13 * lS, r: 4.8 },
      ]);
      const nearFrontLeg = buildCapsuleChainPath([
        { x: 4, y: 10, r: 5.4 },
        { x: 6, y: 10 + 13.5 * lS, r: 3.7 },
        { x: 9, y: 11.5 + 13.5 * lS, r: 4.4 },
      ]);

      const sockets = {
        headCrown: { x: 8, y: -13 - hR * 0.9 },
        brow: { x: 10, y: -13 - hR * 0.6 },
        shoulder: { x: 2, y: 1 },
        backRidge: { x: -4, y: 0 },
        tailTip: { x: tier === 3 ? -35 : -30, y: (tier === 3 ? -24 : -18) + sway },
        wideHorns: true,
      };
      const dna = buildDnaOverlays(sockets, evoHistory, tier, anim, pal);

      const farParts = [
        { path: farBackLeg, role: 'far' },
        { path: farFrontLeg, role: 'far' },
        { path: earBack, role: 'far' },
      ];
      const baseParts = [
        { path: tail, role: 'flamePlume' },
        { path: torso, role: 'body' },
      ];
      const nearParts = [
        { path: earFront, role: 'body', overlap: true },
        { path: earTuft, role: 'warmCream' },
      ];

      if (tier >= 2) {
        const chestRuff = buildCapsuleChainPath([
          { x: 2, y: 0, r: 6.8 },
          { x: 10, y: 3, r: 7.8 },
          { x: 16, y: 0, r: 5.6 },
        ]);
        nearParts.push({ path: chestRuff, role: 'cream', overlap: false });
      }
      if (tier === 3) {
        const mane = new Path2D();
        mane.moveTo(4, -2);
        mane.bezierCurveTo(-4, -8, -14, -9, -20, -4);
        mane.lineTo(-13, -1);
        mane.lineTo(-22, 3);
        mane.lineTo(-13, 5);
        mane.lineTo(-18, 10);
        mane.bezierCurveTo(-10, 10, -2, 6, 4, 3);
        mane.closePath();
        nearParts.push({ path: mane, role: 'flamePlume', overlap: true });
      }

      nearParts.push(
        { path: snout, role: 'body', overlap: false },
        { path: nearBackLeg, role: 'body', overlap: true },
        { path: nearFrontLeg, role: 'body', overlap: true },
        ...dna.organicParts
      );

      return {
        pal,
        allNodes: [
          { x: -12, y: 11, r: 12.6 }, { x: 7, y: 3, r: 11.8 * chestBoost }, { x: 10, y: -13, r: hR },
        ],
        farParts,
        baseParts,
        nearParts,
        techOverlays: [
          ...dna.techOverlays,
          ...(tier >= 2 ? [(ctx) => {
            ctx.fillStyle = pal.outline;
            ctx.beginPath();
            ctx.arc(-7 + earSway, -13 - hR * 0.68 - (tier === 2 ? 15 : 19), 2.4, 0, Math.PI * 2);
            ctx.fill();
          }] : []),
          ...(tier === 3 ? [(ctx) => {
            ctx.fillStyle = '#FFF3B0';
            ctx.beginPath();
            ctx.moveTo(13, -26.5);
            ctx.lineTo(15.0, -24.0);
            ctx.lineTo(13, -21.5);
            ctx.lineTo(11.0, -24.0);
            ctx.closePath();
            ctx.fill();
          }] : []),
        ],
        face: {
          nearEye: { x: 9.8, y: -12.5, r: 5.6 },
          farEye: { x: 21.2, y: -13.2, r: 5.2, foreshorten: 0.66 },
          blushes: [{ x: 6.2, y: -6.5 }, { x: 22.2, y: -7.2 }],
          nose: { x: 25.8, y: -9.2 },
          smile: { x: 21.0, y: -5.4 },
        },
      };
    },
  },

  sky_gryph: {
    id: 'sky_gryph',
    name: 'Aero-Chick (Sky Habitat)',
    habitatTheme: 'sky_habitat',
    tierPalettes: {
      1: { base: '#6BC8F5', light: '#B8EAFF', shadow: '#2B89BD', far: '#1E6996', outline: '#123A57', accent: '#FFD166', accentLight: '#FFF6CC', cream: '#EBF8FF', iris: '#8FE0FF', blush: 'rgba(255,130,160,0.45)' },
      2: { base: '#24B0EC', light: '#7AD9FF', shadow: '#0E6694', far: '#0B4E73', outline: '#092B42', accent: '#F7A61C', accentLight: '#FFF3B0', cream: '#DDF5FF', iris: '#7AD9FF', blush: 'rgba(255,130,160,0.46)' },
      3: { base: '#148FD1', light: '#66CFFF', shadow: '#094973', far: '#063354', outline: '#051E33', accent: '#F7A61C', accentLight: '#FFF3B0', cream: '#CCF0FF', iris: '#7AD9FF', blush: 'rgba(255,120,150,0.46)' },
    },
    buildParts(anim = {}, tier = 2, evoHistory = {}) {
      const pal = this.tierPalettes[tier] || this.tierPalettes[2];
      const m = SKEL_TIER_METRICS[tier] || SKEL_TIER_METRICS[2];
      const sway = Math.sin((anim.time || 0) * 2.5) * 1.4 + (anim.tailLag || 0) * 10;
      const hasProtein = (tier >= 2 && evoHistory?.t2 === 'protein') || (tier === 3 && evoHistory?.t3 === 'protein');
      const chestBoost = hasProtein ? 1.12 : 1.0;

      const lS = m.limb;
      const hR = 15.6 * m.head;
      const wingSpan = tier === 1 ? 0.72 : tier === 2 ? 1.0 : 1.28;

      const backWingLobe1 = buildCapsuleChainPath([{ x: -2, y: -1, r: 6.0 }, { x: -24 * wingSpan, y: -20 * wingSpan + sway, r: 6.2 }]);
      const backWingLobe2 = buildCapsuleChainPath([{ x: -3, y: 2, r: 6.0 }, { x: -28 * wingSpan, y: -9 * wingSpan + sway * 0.7, r: 5.8 }]);
      const backWingLobe3 = buildCapsuleChainPath([{ x: -3, y: 5, r: 5.6 }, { x: -26 * wingSpan, y: 2 + sway * 0.5, r: 5.2 }]);
      const backWingLobe4 = buildCapsuleChainPath([{ x: -3, y: 7, r: 5.0 }, { x: -20 * wingSpan, y: 10 + sway * 0.3, r: 4.5 }]);

      const fanTail = buildCapsuleChainPath([
        { x: -11, y: 13, r: 5.5 },
        { x: tier === 3 ? -32 : -23, y: (tier === 3 ? 25 : 21) + sway * 0.5, r: tier === 3 ? 4.5 : 6.0 },
      ]);

      const farLeg = buildCapsuleChainPath([
        { x: 7, y: 16, r: 4.8 },
        { x: 9, y: 16 + 10 * lS, r: 2.2 },
        { x: 13, y: 17 + 10 * lS, r: 3.0 },
      ]);

      const torso = buildCapsuleChainPath([
        { x: -3, y: 9, r: 16.8 },
        { x: 2, y: 2, r: 17.2 * chestBoost },
        { x: 5, y: -11, r: hR },
      ]);

      const crest = buildCapsuleChainPath([
        { x: 1, y: -11 - hR * 0.85, r: 4.8 },
        { x: -8, y: -11 - hR * 0.85 - (tier === 1 ? 4 : tier === 2 ? 8 : 13) + sway * 0.4, r: 2.4 },
      ]);

      const beak = new Path2D();
      beak.moveTo(15.5, -10.5);
      beak.quadraticCurveTo(23.5, -9.5, 24.5, -5.0);
      beak.quadraticCurveTo(19.5, -5.0, 15.0, -6.5);
      beak.closePath();

      const nearThigh = buildCapsuleChainPath([
        { x: -2, y: 17, r: 5.8 },
        { x: -2, y: 21, r: 3.8 },
      ]);
      const nearFoot = buildCapsuleChainPath([
        { x: -2, y: 21, r: 2.5 },
        { x: -2, y: 21 + 7 * lS, r: 2.4 },
        { x: 4, y: 22 + 7 * lS, r: 3.3 },
      ]);

      const nearWing = new Path2D();
      nearWing.moveTo(0, 0);
      nearWing.bezierCurveTo(-12, 2, -20, 9, -21, 16);
      nearWing.quadraticCurveTo(-15, 18, -12, 15);
      nearWing.quadraticCurveTo(-9, 18, -6, 14);
      nearWing.bezierCurveTo(-2, 12, 4, 7, 3, 1);
      nearWing.closePath();

      const sockets = {
        headCrown: { x: 4, y: -11 - hR * 0.9 },
        brow: { x: 8, y: -11 - hR * 0.55 },
        shoulder: { x: 1, y: 0 },
        backRidge: { x: -4, y: 2 },
        tailTip: { x: tier === 3 ? -32 : -23, y: (tier === 3 ? 25 : 21) + sway * 0.5 },
        smallHead: true,
      };
      const dna = buildDnaOverlays(sockets, evoHistory, tier, anim, pal);

      const farParts = [
        { path: backWingLobe1, role: 'far' },
        { path: backWingLobe2, role: 'far' },
        ...(tier >= 2 ? [{ path: backWingLobe3, role: 'far' }, { path: backWingLobe4, role: 'far' }] : []),
        { path: fanTail, role: 'far' },
        { path: farLeg, role: 'far' },
      ];
      if (tier === 3) {
        const swallow2 = buildCapsuleChainPath([
          { x: -10, y: 15, r: 4.5 },
          { x: -29, y: 31 + sway * 0.4, r: 3.0 },
        ]);
        farParts.push({ path: swallow2, role: 'accent' });
      }

      const baseParts = [
        { path: crest, role: 'accent' },
        { path: torso, role: 'body' },
        { path: nearFoot, role: 'accent', overlap: true },
        { path: nearThigh, role: 'body', overlap: true },
      ];
      if (tier >= 2) {
        const bib = buildCapsuleChainPath([{ x: 6, y: 4, r: 7.5 }, { x: 7, y: 10, r: 6.5 }]);
        baseParts.push({ path: bib, role: 'cream', overlap: false });
      }

      return {
        pal,
        allNodes: [
          { x: -3, y: 9, r: 16.8 }, { x: 2, y: 2, r: 17.2 * chestBoost }, { x: 5, y: -11, r: hR },
        ],
        farParts,
        baseParts,
        nearParts: [
          { path: nearWing, role: 'wingBlue', overlap: true },
          { path: beak, role: 'accent', overlap: true },
          ...dna.organicParts,
        ],
        techOverlays: dna.techOverlays,
        face: {
          nearEye: { x: 5.5, y: -11.5, r: 4.8 },
          farEye: { x: 16.5, y: -12.0, r: 4.6, foreshorten: 0.74 },
          blushes: [{ x: 2.5, y: -5.8 }, { x: 18.2, y: -6.5 }],
        },
      };
    },
  },

  terra_tank: {
    id: 'terra_tank',
    name: 'Moss-Shell (Terra Habitat)',
    habitatTheme: 'terra_habitat',
    tierPalettes: {
      1: { base: '#6FE8C0', light: '#BAFFE8', shadow: '#269C76', far: '#187053', outline: '#0B3B2B', accent: '#FFD166', accentLight: '#FFF6CC', cream: '#FFF6DB', iris: '#A6FFE2', blush: 'rgba(255,130,160,0.42)' },
      2: { base: '#22D39A', light: '#85F7D2', shadow: '#0C7A57', far: '#08523A', outline: '#073325', accent: '#F7A61C', accentLight: '#FFF3B0', cream: '#FFF1C2', iris: '#85F7D2', blush: 'rgba(255,130,160,0.42)' },
      3: { base: '#12B37F', light: '#66F0C4', shadow: '#07593E', far: '#043827', outline: '#042419', accent: '#F7A61C', accentLight: '#FFF3B0', cream: '#FFE8A3', iris: '#85F7D2', blush: 'rgba(255,120,150,0.44)' },
    },
    buildParts(anim = {}, tier = 2, evoHistory = {}) {
      const pal = this.tierPalettes[tier] || this.tierPalettes[2];
      const m = SKEL_TIER_METRICS[tier] || SKEL_TIER_METRICS[2];
      const sway = Math.sin((anim.time || 0) * 2.0) * 1.2 + (anim.tailLag || 0) * 8;
      const hasProtein = (tier >= 2 && evoHistory?.t2 === 'protein') || (tier === 3 && evoHistory?.t3 === 'protein');
      const lS = m.limb;
      const hR = 12.6 * m.head;

      const farBackLeg = buildCapsuleChainPath([
        { x: -11, y: 15, r: 5.0 },
        { x: -12, y: 15 + 11 * lS, r: 5.4 },
      ]);
      const farFrontLeg = buildCapsuleChainPath([
        { x: 14, y: 15, r: 5.0 },
        { x: 16, y: 15 + 11 * lS, r: 5.4 },
      ]);
      const underbelly = buildCapsuleChainPath([
        { x: -18, y: 16, r: 7.0 },
        { x: 0, y: 17, r: 8.0 },
        { x: 15, y: 16, r: 7.0 },
      ]);
      const stubTail = buildCapsuleChainPath([
        { x: -27, y: 13, r: 4.2 },
        { x: -27 - (tier === 1 ? 5 : tier === 2 ? 8 : 12), y: 15 + sway * 0.4, r: tier === 3 ? 3.2 : 2.4 },
      ]);
      const dome = buildCapsuleChainPath([
        { x: -20, y: 9, r: 11.8 },
        { x: -7, y: 0, r: 16.5 * (hasProtein ? 1.06 : 1.0) },
        { x: 7, y: 1, r: 16.5 * (hasProtein ? 1.06 : 1.0) },
        { x: 19, y: 9, r: 11.8 },
      ]);
      const shellLip = buildCapsuleChainPath([
        { x: -24, y: 13, r: tier >= 2 ? 4.4 : 3.6 },
        { x: -8, y: 15, r: tier >= 2 ? 4.8 : 4.0 },
        { x: 8, y: 15, r: tier >= 2 ? 4.8 : 4.0 },
        { x: 22, y: 13, r: tier >= 2 ? 4.4 : 3.6 },
      ]);
      const head = buildCapsuleChainPath([
        { x: 20, y: 7, r: 8.5 },
        { x: 28, y: 2, r: hR },
      ]);
      const nearBackLeg = buildCapsuleChainPath([
        { x: -19, y: 15, r: 5.8 },
        { x: -21, y: 15 + 13 * lS, r: 6.8 },
      ]);
      const nearFrontLeg = buildCapsuleChainPath([
        { x: 6, y: 16, r: 5.8 },
        { x: 8, y: 16 + 13 * lS, r: 6.8 },
      ]);

      const sockets = {
        headCrown: { x: 23, y: 2 - hR * 0.92 },
        brow: { x: 27, y: 2 - hR * 0.55 },
        shoulder: { x: 14, y: 6 },
        backRidge: { x: 0, y: -12 },
        tailTip: { x: -27 - (tier === 3 ? 12 : 8), y: 15 + sway * 0.4 },
        sparkOrigin: { x: 0, y: -6 },
        smallHead: true,
      };
      const dna = buildDnaOverlays(sockets, evoHistory, tier, anim, pal);

      const baseParts = [
        { path: dome, role: 'body', isDome: true, tier },
        { path: shellLip, role: 'cream', overlap: true },
      ];
      if (tier === 3) {
        const ridge = buildCapsuleChainPath([
          { x: -12, y: -12, r: 4.5 },
          { x: 0, y: -15, r: 5.2 },
          { x: 11, y: -11, r: 4.2 },
        ]);
        baseParts.push({ path: ridge, role: 'accent', overlap: true, isRidge: true });
      }

      return {
        pal,
        allNodes: [
          { x: -20, y: 9, r: 11.8 }, { x: -7, y: 0, r: 16.5 },
          { x: 7, y: 1, r: 16.5 }, { x: 28, y: 2, r: hR },
        ],
        farParts: [
          { path: farBackLeg, role: 'farDeep' },
          { path: farFrontLeg, role: 'farDeep' },
          { path: underbelly, role: 'far' },
          ...(tier >= 2 ? [{ path: stubTail, role: 'body' }] : []),
        ],
        baseParts,
        nearParts: [
          { path: head, role: 'body', overlap: true },
          { path: nearBackLeg, role: 'body', overlap: true, toeNotch: { x: -21, y: 18 + 13 * lS } },
          { path: nearFrontLeg, role: 'body', overlap: true, toeNotch: { x: 8, y: 18 + 13 * lS } },
          ...dna.organicParts,
        ],
        techOverlays: dna.techOverlays,
        face: {
          nearEye: { x: 27.5, y: 0.5, r: 4.3 },
          farEye: { x: 37.5, y: -0.2, r: 4.1, foreshorten: 0.62 },
          blushes: [{ x: 24.5, y: 5.2 }, { x: 38.2, y: 4.4 }],
          smile: { x: 34.5, y: 6.0 },
        },
      };
    },
  },
};

export const SKELETON_IDS = Object.keys(SKELETONS);
