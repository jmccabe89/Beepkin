// Modular 3/4-view bio-specimen parts, sockets, 3-tone color ramps, and dish props.
// Designed for smooth gradient shading, expressive eyes, and thin sleek contours.

export const COLOR_RAMPS = {
  cyan_abyss: {
    id: 'cyan_abyss',
    name: 'Cyan Abyss',
    base: '#24B0EC',
    light: '#7AD9FF',
    shadow: '#0E6694',
    outline: '#092B42',
    accent: '#F7A61C',
    glow: 'rgba(36, 176, 236, 0.6)',
    belly: '#B8ECFF',
    blush: 'rgba(255, 130, 160, 0.38)',
  },
  coral_amber: {
    id: 'coral_amber',
    name: 'Coral Amber',
    base: '#F78B2D',
    light: '#FFC875',
    shadow: '#A84712',
    outline: '#3D1706',
    accent: '#24B0EC',
    glow: 'rgba(247, 166, 28, 0.6)',
    belly: '#FFE6BF',
    blush: 'rgba(224, 36, 42, 0.32)',
  },
  mint_emerald: {
    id: 'mint_emerald',
    name: 'Mint Biolume',
    base: '#22D39A',
    light: '#85F7D2',
    shadow: '#0C7A57',
    outline: '#073325',
    accent: '#F7A61C',
    glow: 'rgba(34, 211, 154, 0.6)',
    belly: '#C7FCEB',
    blush: 'rgba(255, 130, 160, 0.35)',
  },
  violet_indigo: {
    id: 'violet_indigo',
    name: 'Nebula Violet',
    base: '#9461FF',
    light: '#C9B0FF',
    shadow: '#4E26A3',
    outline: '#25104F',
    accent: '#24B0EC',
    glow: 'rgba(151, 100, 255, 0.6)',
    belly: '#E5D9FF',
    blush: 'rgba(255, 130, 180, 0.36)',
  },
  crimson_rose: {
    id: 'crimson_rose',
    name: 'Crimson Core',
    base: '#E03B42',
    light: '#FF858A',
    shadow: '#8A161C',
    outline: '#3D090D',
    accent: '#F7A61C',
    glow: 'rgba(224, 36, 42, 0.55)',
    belly: '#FFC7C9',
    blush: 'rgba(255, 200, 150, 0.32)',
  },
  lime_slate: {
    id: 'lime_slate',
    name: 'Bio-Volt Lime',
    base: '#87DC24',
    light: '#C5FC7E',
    shadow: '#45780B',
    outline: '#1B3305',
    accent: '#24B0EC',
    glow: 'rgba(139, 224, 36, 0.55)',
    belly: '#E4FFC2',
    blush: 'rgba(255, 140, 160, 0.35)',
  },
};

export const RAMP_IDS = Object.keys(COLOR_RAMPS);

export function getRamp(id) {
  return COLOR_RAMPS[id] || COLOR_RAMPS.cyan_abyss;
}

export const TIER_METRICS = {
  1: { label: 'Baby', scale: 0.8, eyeScale: 1.1, mouthScale: 0.94 },
  2: { label: 'Teen', scale: 0.96, eyeScale: 1.02, mouthScale: 1.0 },
  3: { label: 'Adult', scale: 1.1, eyeScale: 0.95, mouthScale: 1.05 },
};

function addEllipsePath(p, cx, cy, rx, ry) {
  p.moveTo(cx + rx, cy);
  p.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
}

// ---------------------------------------------------------------------------
// 4 BASE BODIES (3/4 view, plump organic curves, distinct tier evolution)
// ---------------------------------------------------------------------------
export const BODIES = {
  blob: {
    id: 'blob',
    name: 'Pyre-Pip',
    bobAmp: 2.2,
    bobSpeed: 2.2,
    hasFeet: true,
    getSockets(tier = 1) {
      if (tier === 1) {
        return {
          eyes: { x: 2, y: -2, scale: 1.0, rot: 0 },
          mouth: { x: 2, y: 7, scale: 0.95, rot: 0 },
          headTop: { x: 1, y: -22, scale: 0.9, rot: 0 },
          backMount: { x: -19, y: -2, scale: 0.85, rot: -0.15 },
          tailBase: { x: -21, y: 12, scale: 0.88, rot: 0.1 },
          feet: { x: 1, y: 23, scale: 0.85, rot: 0 },
        };
      }
      if (tier === 2) {
        return {
          eyes: { x: 2, y: -3, scale: 1.0, rot: 0 },
          mouth: { x: 2, y: 4.5, scale: 0.96, rot: 0 },
          headTop: { x: 0, y: -27, scale: 0.98, rot: 0 },
          backMount: { x: -20, y: -4, scale: 0.95, rot: -0.15 },
          tailBase: { x: 21, y: 15, scale: 0.96, rot: -0.1 },
          feet: { x: 1, y: 28, scale: 0.98, rot: 0 },
        };
      }
      return {
        eyes: { x: 2, y: -12, scale: 0.98, rot: 0 },
        mouth: { x: 2, y: -3, scale: 1.0, rot: 0 },
        headTop: { x: 1, y: -33, scale: 1.02, rot: 0 },
        backMount: { x: -23, y: -6, scale: 1.02, rot: -0.15 },
        tailBase: { x: -24, y: 17, scale: 1.04, rot: 0.1 },
        feet: { x: 1, y: 31, scale: 1.05, rot: 0 },
      };
    },
    buildPath(tier = 1) {
      const p = new Path2D();
      if (tier === 1) {
        // Baby: plump 3/4 droplet with soft cheeks
        p.moveTo(0, -24);
        p.bezierCurveTo(18, -24, 24, -12, 24, 2);
        p.bezierCurveTo(24, 17, 15, 24, 0, 24);
        p.bezierCurveTo(-16, 24, -25, 17, -25, 2);
        p.bezierCurveTo(-25, -12, -18, -24, 0, -24);
      } else if (tier === 2) {
        // Teen: true 3/4 plump pear shape flowing smoothly from head to hip
        p.moveTo(-1, -29);
        p.bezierCurveTo(17, -29, 24, -17, 25, -4);
        p.bezierCurveTo(29, 7, 27, 22, 16, 28);
        p.bezierCurveTo(8, 32, -9, 32, -18, 27);
        p.bezierCurveTo(-27, 21, -28, 7, -23, -5);
        p.bezierCurveTo(-22, -18, -17, -29, -1, -29);
      } else {
        // Adult: dramatic wide-mantled sovereign slime with distinct head dome & broad lower skirt
        p.moveTo(0, -37);
        p.bezierCurveTo(14, -37, 18, -25, 16, -13);
        p.bezierCurveTo(33, -7, 37, 12, 27, 25);
        p.bezierCurveTo(18, 33, -18, 33, -27, 25);
        p.bezierCurveTo(-37, 12, -33, -7, -16, -13);
        p.bezierCurveTo(-18, -25, -14, -37, 0, -37);
      }
      p.closePath();
      return p;
    },
    drawAnatomy(ctx, ramp, tier = 1) {
      // Soft rounded belly patch tilted along 3/4 centerline
      ctx.save();
      ctx.translate(3, tier === 1 ? 12 : 14);
      ctx.rotate(0.06);
      ctx.fillStyle = ramp.belly;
      ctx.globalAlpha = 0.48;
      ctx.beginPath();
      ctx.ellipse(0, 0, tier === 3 ? 16 : 13.5, tier === 3 ? 14 : 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Subtle rosy oval cheek blush blended beneath outer eye corners
      const by = tier === 1 ? 4 : tier === 2 ? 3.5 : -4;
      for (const [bx, rx] of [[-13, 4.6], [17, 4.0]]) {
        const bg = ctx.createRadialGradient(bx, by, 0.5, bx, by, rx);
        bg.addColorStop(0, ramp.blush);
        bg.addColorStop(1, 'rgba(255,130,160,0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.ellipse(bx, by, rx, 2.7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  },

  tank: {
    id: 'tank',
    name: 'Terra-Shell',
    bobAmp: 1.4,
    bobSpeed: 1.7,
    hasFeet: true,
    getSockets(tier = 1) {
      if (tier === 1) {
        return {
          eyes: { x: 2, y: -2, scale: 0.96, rot: 0 },
          mouth: { x: 2, y: 7, scale: 0.95, rot: 0 },
          headTop: { x: 1, y: -21, scale: 0.88, rot: 0 },
          backMount: { x: -22, y: -5, scale: 0.9, rot: -0.18 },
          tailBase: { x: -25, y: 10, scale: 0.88, rot: 0.05 },
          feet: { x: 1, y: 22, scale: 0.9, rot: 0 },
        };
      }
      if (tier === 2) {
        return {
          eyes: { x: 3, y: -5, scale: 0.96, rot: 0 },
          mouth: { x: 3, y: 4, scale: 0.96, rot: 0 },
          headTop: { x: 1, y: -26, scale: 0.96, rot: 0 },
          backMount: { x: -26, y: -8, scale: 0.98, rot: -0.18 },
          tailBase: { x: -29, y: 12, scale: 0.95, rot: 0.05 },
          feet: { x: 1, y: 26, scale: 1.02, rot: 0 },
        };
      }
      return {
        eyes: { x: 3, y: -8, scale: 0.96, rot: 0 },
        mouth: { x: 3, y: 2, scale: 0.98, rot: 0 },
        headTop: { x: 1, y: -30, scale: 1.02, rot: 0 },
        backMount: { x: -29, y: -10, scale: 1.05, rot: -0.18 },
        tailBase: { x: -32, y: 14, scale: 1.02, rot: 0.05 },
        feet: { x: 1, y: 29, scale: 1.1, rot: 0 },
      };
    },
    buildPath(tier = 1) {
      const p = new Path2D();
      if (tier === 1) {
        p.moveTo(0, -22);
        p.bezierCurveTo(19, -22, 26, -10, 25, 5);
        p.bezierCurveTo(24, 18, 16, 22, 0, 22);
        p.bezierCurveTo(-16, 22, -25, 18, -26, 5);
        p.bezierCurveTo(-27, -10, -19, -22, 0, -22);
      } else if (tier === 2) {
        p.moveTo(0, -27);
        p.bezierCurveTo(23, -27, 32, -13, 31, 4);
        p.bezierCurveTo(30, 20, 20, 26, 0, 26);
        p.bezierCurveTo(-20, 26, -32, 20, -33, 4);
        p.bezierCurveTo(-34, -13, -23, -27, 0, -27);
      } else {
        // Adult: rounded heavy-plated juggernaut with smooth curved shoulders
        p.moveTo(0, -31);
        p.bezierCurveTo(22, -31, 37, -19, 37, -2);
        p.bezierCurveTo(37, 16, 26, 29, 0, 30);
        p.bezierCurveTo(-26, 29, -37, 16, -37, -2);
        p.bezierCurveTo(-37, -19, -22, -31, 0, -31);
      }
      p.closePath();
      return p;
    },
    drawAnatomy(ctx, ramp, tier = 1) {
      // Soft armored plastron belly
      ctx.fillStyle = ramp.belly;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.ellipse(2, 14, tier === 3 ? 21 : 16, tier === 3 ? 10 : 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle carapace rim
      ctx.strokeStyle = ramp.shadow;
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.moveTo(-22, 4);
      ctx.quadraticCurveTo(2, 9, 24, 4);
      ctx.stroke();

      // Cheek blush
      ctx.fillStyle = ramp.blush;
      ctx.globalAlpha = 1;
      const by = tier === 1 ? 3 : tier === 2 ? 0 : -3;
      ctx.beginPath();
      ctx.ellipse(-12, by, 4, 2.4, 0, 0, Math.PI * 2);
      ctx.ellipse(17, by, 3.6, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    },
  },

  biped: {
    id: 'biped',
    name: 'Aero-Sprout',
    bobAmp: 2.5,
    bobSpeed: 2.4,
    hasFeet: true,
    getSockets(tier = 1) {
      if (tier === 1) {
        return {
          eyes: { x: 2, y: -4, scale: 0.96, rot: 0 },
          mouth: { x: 2, y: 5, scale: 0.92, rot: 0 },
          headTop: { x: 1, y: -25, scale: 0.88, rot: 0 },
          backMount: { x: -18, y: 0, scale: 0.85, rot: -0.15 },
          tailBase: { x: -20, y: 14, scale: 0.88, rot: 0.15 },
          feet: { x: 1, y: 24, scale: 0.85, rot: 0 },
        };
      }
      if (tier === 2) {
        return {
          eyes: { x: 2, y: -14, scale: 0.94, rot: 0 },
          mouth: { x: 2, y: -5, scale: 0.92, rot: 0 },
          headTop: { x: 1, y: -33, scale: 0.94, rot: 0 },
          backMount: { x: -19, y: 3, scale: 0.95, rot: -0.15 },
          tailBase: { x: -20, y: 19, scale: 0.96, rot: 0.15 },
          feet: { x: 1, y: 30, scale: 0.98, rot: 0 },
        };
      }
      return {
        eyes: { x: 2, y: -20, scale: 0.92, rot: 0 },
        mouth: { x: 2, y: -10, scale: 0.94, rot: 0 },
        headTop: { x: 1, y: -38, scale: 0.98, rot: 0 },
        backMount: { x: -21, y: 3, scale: 1.02, rot: -0.15 },
        tailBase: { x: -20, y: 22, scale: 1.02, rot: 0.15 },
        feet: { x: 1, y: 33, scale: 1.05, rot: 0 },
      };
    },
    buildPath(tier = 1) {
      const p = new Path2D();
      if (tier === 1) {
        p.moveTo(0, -26);
        p.bezierCurveTo(18, -26, 22, -12, 21, 4);
        p.bezierCurveTo(20, 18, 13, 24, 0, 24);
        p.bezierCurveTo(-13, 24, -20, 18, -21, 4);
        p.bezierCurveTo(-22, -12, -18, -26, 0, -26);
      } else if (tier === 2) {
        p.moveTo(0, -34);
        p.bezierCurveTo(16, -34, 20, -22, 16, -10);
        p.bezierCurveTo(23, 0, 23, 18, 16, 28);
        p.bezierCurveTo(10, 32, -10, 32, -17, 28);
        p.bezierCurveTo(-24, 18, -23, 0, -16, -10);
        p.bezierCurveTo(-20, -22, -16, -34, 0, -34);
      } else {
        // Adult: tall athletic proportions (smaller head, broad shoulders, narrow waist)
        p.moveTo(0, -41);
        p.bezierCurveTo(14, -41, 17, -29, 13, -17);
        p.bezierCurveTo(26, -11, 25, 3, 17, 15);
        p.bezierCurveTo(21, 25, 16, 33, 0, 33);
        p.bezierCurveTo(-16, 33, -21, 25, -17, 15);
        p.bezierCurveTo(-25, 3, -26, -11, -13, -17);
        p.bezierCurveTo(-17, -29, -14, -41, 0, -41);
      }
      p.closePath();
      return p;
    },
    drawAnatomy(ctx, ramp, tier = 1) {
      ctx.fillStyle = ramp.belly;
      ctx.globalAlpha = 0.42;
      ctx.beginPath();
      ctx.ellipse(2, 15, tier === 3 ? 14 : 11, tier === 3 ? 14 : 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = ramp.blush;
      ctx.globalAlpha = 1;
      const by = tier === 1 ? 1 : tier === 2 ? -9 : -15;
      ctx.beginPath();
      ctx.ellipse(-10, by, 3.8, 2.2, 0, 0, Math.PI * 2);
      ctx.ellipse(14, by, 3.5, 2.0, 0, 0, Math.PI * 2);
      ctx.fill();
    },
  },

  jelly: {
    id: 'jelly',
    name: 'Volt-Wisp',
    bobAmp: 3.8,
    bobSpeed: 1.8,
    hasFeet: false,
    getSockets(tier = 1) {
      if (tier === 1) {
        return {
          eyes: { x: 2, y: -4, scale: 0.96, rot: 0 },
          mouth: { x: 2, y: 5, scale: 0.9, rot: 0 },
          headTop: { x: 1, y: -25, scale: 0.88, rot: 0 },
          backMount: { x: -21, y: -6, scale: 0.85, rot: -0.15 },
          tailBase: { x: -16, y: 14, scale: 0.85, rot: 0.2 },
          feet: { x: 1, y: 22, scale: 1.0, rot: 0 },
        };
      }
      if (tier === 2) {
        return {
          eyes: { x: 2, y: -7, scale: 0.98, rot: 0 },
          mouth: { x: 2, y: 2, scale: 0.92, rot: 0 },
          headTop: { x: 1, y: -31, scale: 0.96, rot: 0 },
          backMount: { x: -26, y: -8, scale: 0.95, rot: -0.15 },
          tailBase: { x: -18, y: 18, scale: 0.9, rot: 0.2 },
          feet: { x: 1, y: 26, scale: 1.0, rot: 0 },
        };
      }
      return {
        eyes: { x: 2, y: -11, scale: 0.98, rot: 0 },
        mouth: { x: 2, y: -1, scale: 0.94, rot: 0 },
        headTop: { x: 1, y: -34, scale: 1.0, rot: 0 },
        backMount: { x: -31, y: -10, scale: 1.0, rot: -0.15 },
        tailBase: { x: -20, y: 18, scale: 1.0, rot: 0.2 },
        feet: { x: 1, y: 30, scale: 1.0, rot: 0 },
      };
    },
    buildPath(tier = 1) {
      const p = new Path2D();
      if (tier === 1) {
        p.moveTo(0, -25);
        p.bezierCurveTo(20, -25, 24, -10, 22, 5);
        p.bezierCurveTo(21, 14, 15, 19, 10, 17);
        p.bezierCurveTo(6, 22, 2, 22, 0, 17);
        p.bezierCurveTo(-3, 22, -7, 22, -10, 17);
        p.bezierCurveTo(-16, 19, -22, 14, -22, 5);
        p.bezierCurveTo(-24, -10, -20, -25, 0, -25);
      } else if (tier === 2) {
        p.moveTo(0, -32);
        p.bezierCurveTo(27, -32, 33, -14, 32, 4);
        p.bezierCurveTo(30, 14, 23, 19, 17, 17);
        p.bezierCurveTo(13, 28, 7, 29, 4, 19);
        p.bezierCurveTo(0, 30, -4, 30, -8, 19);
        p.bezierCurveTo(-13, 28, -20, 26, -21, 16);
        p.bezierCurveTo(-28, 18, -33, 10, -32, 3);
        p.bezierCurveTo(-33, -15, -27, -32, 0, -32);
      } else {
        p.moveTo(0, -35);
        p.bezierCurveTo(32, -35, 39, -16, 36, 4);
        p.bezierCurveTo(34, 15, 26, 22, 20, 18);
        p.bezierCurveTo(17, 36, 10, 39, 6, 22);
        p.bezierCurveTo(2, 40, -3, 40, -6, 22);
        p.bezierCurveTo(-11, 38, -18, 35, -20, 18);
        p.bezierCurveTo(-29, 21, -37, 12, -36, 3);
        p.bezierCurveTo(-39, -17, -32, -35, 0, -35);
      }
      p.closePath();
      return p;
    },
    drawAnatomy(ctx, ramp, tier = 1) {
      ctx.fillStyle = ramp.blush;
      ctx.globalAlpha = 1;
      const by = tier === 1 ? 1 : tier === 2 ? -2 : -5;
      ctx.beginPath();
      ctx.ellipse(-11, by, 4, 2.3, 0, 0, Math.PI * 2);
      ctx.ellipse(15, by, 3.6, 2.1, 0, 0, Math.PI * 2);
      ctx.fill();
    },
  },

  flame: {
    id: 'flame',
    name: 'Pyre-Fox',
    bobAmp: 2.3,
    bobSpeed: 2.7,
    hasFeet: true,
    getSockets(tier = 1) {
      if (tier === 1) {
        return {
          eyes: { x: 2, y: -3, scale: 0.96, rot: 0 },
          mouth: { x: 2, y: 6, scale: 0.94, rot: 0 },
          headTop: { x: 1, y: -23, scale: 0.9, rot: 0 },
          backMount: { x: -19, y: -2, scale: 0.88, rot: -0.15 },
          tailBase: { x: -21, y: 13, scale: 0.92, rot: 0.1 },
          feet: { x: 1, y: 23, scale: 0.88, rot: 0 },
        };
      }
      if (tier === 2) {
        return {
          eyes: { x: 2, y: -12, scale: 0.95, rot: 0 },
          mouth: { x: 2, y: -3, scale: 0.95, rot: 0 },
          headTop: { x: 1, y: -31, scale: 0.96, rot: 0 },
          backMount: { x: -20, y: 2, scale: 0.96, rot: -0.15 },
          tailBase: { x: -21, y: 18, scale: 1.0, rot: 0.1 },
          feet: { x: 1, y: 29, scale: 0.98, rot: 0 },
        };
      }
      return {
        eyes: { x: 2, y: -18, scale: 0.94, rot: 0 },
        mouth: { x: 2, y: -8, scale: 0.96, rot: 0 },
        headTop: { x: 1, y: -36, scale: 1.02, rot: 0 },
        backMount: { x: -22, y: 2, scale: 1.04, rot: -0.15 },
        tailBase: { x: -22, y: 20, scale: 1.1, rot: 0.1 },
        feet: { x: 1, y: 32, scale: 1.05, rot: 0 },
      };
    },
    buildPath(tier = 1) {
      const p = new Path2D();
      if (tier === 1) {
        // Baby ember-kit: teardrop flame-tuft head + plump body
        p.moveTo(0, -26);
        p.bezierCurveTo(16, -24, 23, -10, 22, 5);
        p.bezierCurveTo(21, 18, 13, 23, 0, 23);
        p.bezierCurveTo(-13, 23, -21, 18, -22, 5);
        p.bezierCurveTo(-23, -10, -16, -24, 0, -26);
      } else if (tier === 2) {
        // Teen: sleek fox torso with cheek-flame tufts
        p.moveTo(0, -33);
        p.bezierCurveTo(17, -33, 22, -21, 18, -10);
        p.lineTo(25, -6);
        p.bezierCurveTo(23, 6, 22, 20, 16, 28);
        p.bezierCurveTo(10, 32, -10, 32, -16, 28);
        p.bezierCurveTo(-22, 20, -23, 6, -25, -6);
        p.lineTo(-18, -10);
        p.bezierCurveTo(-22, -21, -17, -33, 0, -33);
      } else {
        // Adult: regal blazing Pyre-Fox with lean waist & dramatic jagged flame-mane
        p.moveTo(0, -40);
        p.bezierCurveTo(15, -40, 19, -28, 14, -16);
        p.lineTo(30, -10);
        p.lineTo(22, 0);
        p.lineTo(26, 8);
        p.bezierCurveTo(22, 18, 18, 28, 12, 33);
        p.bezierCurveTo(7, 35, -7, 35, -12, 33);
        p.bezierCurveTo(-18, 28, -22, 18, -26, 8);
        p.lineTo(-22, 0);
        p.lineTo(-30, -10);
        p.lineTo(-14, -16);
        p.bezierCurveTo(-19, -28, -15, -40, 0, -40);
      }
      p.closePath();
      return p;
    },
    drawAnatomy(ctx, ramp, tier = 1) {
      // Glowing ember flame-ruff chest collar
      ctx.fillStyle = '#F7A61C';
      ctx.globalAlpha = tier === 1 ? 0.45 : 0.78;
      ctx.beginPath();
      if (tier === 1) {
        ctx.ellipse(2, 13, 11, 8, 0, 0, Math.PI * 2);
      } else {
        const cy = tier === 3 ? 2 : 5;
        ctx.moveTo(-16, cy - 5);
        ctx.lineTo(-7, cy + 5);
        ctx.lineTo(2, cy - 1);
        ctx.lineTo(10, cy + 6);
        ctx.lineTo(18, cy - 5);
        ctx.quadraticCurveTo(2, cy + 16, -16, cy - 5);
      }
      ctx.fill();

      // Inner molten white-gold core
      ctx.fillStyle = '#FFF3B0';
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.ellipse(2, tier === 1 ? 13 : 8, 6, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cheek blush
      ctx.fillStyle = ramp.blush;
      ctx.globalAlpha = 1;
      const by = tier === 1 ? 2 : tier === 2 ? -7 : -13;
      ctx.beginPath();
      ctx.ellipse(-10, by, 3.6, 2.0, 0, 0, Math.PI * 2);
      ctx.ellipse(14, by, 3.4, 1.9, 0, 0, Math.PI * 2);
      ctx.fill();
    },
  },

  avian: {
    id: 'avian',
    name: 'Sky-Gryph',
    bobAmp: 2.8,
    bobSpeed: 2.5,
    hasFeet: true,
    getSockets(tier = 1) {
      if (tier === 1) {
        return {
          eyes: { x: 2, y: -3, scale: 0.96, rot: 0 },
          mouth: { x: 2, y: 5, scale: 0.94, rot: 0 },
          headTop: { x: 1, y: -23, scale: 0.88, rot: 0 },
          backMount: { x: -18, y: -1, scale: 0.88, rot: -0.15 },
          tailBase: { x: -20, y: 13, scale: 0.9, rot: 0.1 },
          feet: { x: 1, y: 22, scale: 0.9, rot: 0 },
        };
      }
      if (tier === 2) {
        return {
          eyes: { x: 2, y: -11, scale: 0.95, rot: 0 },
          mouth: { x: 2, y: -2, scale: 0.95, rot: 0 },
          headTop: { x: 1, y: -30, scale: 0.96, rot: 0 },
          backMount: { x: -20, y: 0, scale: 1.0, rot: -0.15 },
          tailBase: { x: -22, y: 17, scale: 0.98, rot: 0.1 },
          feet: { x: 1, y: 27, scale: 0.98, rot: 0 },
        };
      }
      return {
        eyes: { x: 2, y: -16, scale: 0.94, rot: 0 },
        mouth: { x: 2, y: -6, scale: 0.96, rot: 0 },
        headTop: { x: 1, y: -35, scale: 1.02, rot: 0 },
        backMount: { x: -22, y: 0, scale: 1.1, rot: -0.15 },
        tailBase: { x: -23, y: 19, scale: 1.05, rot: 0.1 },
        feet: { x: 1, y: 31, scale: 1.06, rot: 0 },
      };
    },
    buildPath(tier = 1) {
      const p = new Path2D();
      if (tier === 1) {
        // Baby fluffy sky-chick
        p.moveTo(0, -24);
        p.bezierCurveTo(18, -24, 23, -10, 22, 5);
        p.bezierCurveTo(21, 17, 13, 22, 0, 22);
        p.bezierCurveTo(-13, 22, -21, 17, -22, 5);
        p.bezierCurveTo(-23, -10, -18, -24, 0, -24);
      } else if (tier === 2) {
        // Teen sleek owl/falcon body
        p.moveTo(0, -31);
        p.bezierCurveTo(17, -31, 22, -18, 20, -4);
        p.bezierCurveTo(24, 8, 20, 22, 12, 27);
        p.bezierCurveTo(6, 30, -6, 30, -13, 27);
        p.bezierCurveTo(-21, 22, -24, 8, -20, -4);
        p.bezierCurveTo(-22, -18, -17, -31, 0, -31);
      } else {
        // Adult streamlined gryphon torso
        p.moveTo(0, -36);
        p.bezierCurveTo(18, -36, 22, -22, 19, -8);
        p.bezierCurveTo(27, 4, 23, 20, 14, 30);
        p.bezierCurveTo(7, 33, -7, 33, -15, 30);
        p.bezierCurveTo(-24, 20, -27, 4, -19, -8);
        p.bezierCurveTo(-22, -22, -18, -36, 0, -36);
      }
      p.closePath();
      return p;
    },
    drawAnatomy(ctx, ramp, tier = 1) {
      // Feathered chest plumage
      ctx.fillStyle = ramp.belly;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.ellipse(2, tier === 1 ? 11 : 12, tier === 3 ? 15 : 12, tier === 3 ? 13 : 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Feather scallop lines
      ctx.strokeStyle = ramp.shadow;
      ctx.lineWidth = 1.3;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.arc(-3, 12, 5, 0.2, Math.PI - 0.2);
      ctx.arc(7, 12, 5, 0.2, Math.PI - 0.2);
      ctx.stroke();

      ctx.fillStyle = ramp.blush;
      ctx.globalAlpha = 1;
      const by = tier === 1 ? 2 : tier === 2 ? -6 : -11;
      ctx.beginPath();
      ctx.ellipse(-10, by, 3.6, 2.0, 0, 0, Math.PI * 2);
      ctx.ellipse(14, by, 3.4, 1.9, 0, 0, Math.PI * 2);
      ctx.fill();
    },
  },

  botan: {
    id: 'botan',
    name: 'Flora-Kin',
    bobAmp: 1.9,
    bobSpeed: 2.0,
    hasFeet: true,
    getSockets(tier = 1) {
      if (tier === 1) {
        return {
          eyes: { x: 2, y: -2, scale: 0.96, rot: 0 },
          mouth: { x: 2, y: 7, scale: 0.94, rot: 0 },
          headTop: { x: 1, y: -22, scale: 0.9, rot: 0 },
          backMount: { x: -19, y: -2, scale: 0.88, rot: -0.15 },
          tailBase: { x: -21, y: 12, scale: 0.9, rot: 0.1 },
          feet: { x: 1, y: 23, scale: 0.88, rot: 0 },
        };
      }
      if (tier === 2) {
        return {
          eyes: { x: 2, y: -7, scale: 0.96, rot: 0 },
          mouth: { x: 2, y: 2, scale: 0.96, rot: 0 },
          headTop: { x: 1, y: -28, scale: 0.98, rot: 0 },
          backMount: { x: -22, y: -4, scale: 0.96, rot: -0.15 },
          tailBase: { x: -23, y: 15, scale: 0.96, rot: 0.1 },
          feet: { x: 1, y: 28, scale: 0.98, rot: 0 },
        };
      }
      return {
        eyes: { x: 2, y: -12, scale: 0.96, rot: 0 },
        mouth: { x: 2, y: -3, scale: 0.98, rot: 0 },
        headTop: { x: 1, y: -33, scale: 1.02, rot: 0 },
        backMount: { x: -24, y: -6, scale: 1.04, rot: -0.15 },
        tailBase: { x: -25, y: 17, scale: 1.04, rot: 0.1 },
        feet: { x: 1, y: 31, scale: 1.06, rot: 0 },
      };
    },
    buildPath(tier = 1) {
      const p = new Path2D();
      if (tier === 1) {
        // Baby seed-bulb
        p.moveTo(0, -24);
        p.bezierCurveTo(18, -22, 23, -8, 22, 6);
        p.bezierCurveTo(21, 18, 13, 23, 0, 23);
        p.bezierCurveTo(-13, 23, -21, 18, -22, 6);
        p.bezierCurveTo(-23, -8, -18, -22, 0, -24);
      } else if (tier === 2) {
        // Teen bulbous sprout with leaf-collar flare
        p.moveTo(0, -29);
        p.bezierCurveTo(18, -29, 23, -15, 22, -4);
        p.bezierCurveTo(29, 4, 26, 22, 16, 28);
        p.bezierCurveTo(9, 31, -9, 31, -17, 28);
        p.bezierCurveTo(-27, 22, -29, 4, -22, -4);
        p.bezierCurveTo(-23, -15, -18, -29, 0, -29);
      } else {
        // Adult blooming Flora-Guardian
        p.moveTo(0, -34);
        p.bezierCurveTo(19, -34, 23, -20, 21, -8);
        p.bezierCurveTo(32, -2, 29, 18, 19, 28);
        p.bezierCurveTo(11, 33, -11, 33, -19, 28);
        p.bezierCurveTo(-29, 18, -32, -2, -21, -8);
        p.bezierCurveTo(-23, -20, -19, -34, 0, -34);
      }
      p.closePath();
      return p;
    },
    drawAnatomy(ctx, ramp, tier = 1) {
      // Botanical downward-tapered layered leaf petals hugging the lower neck (well below mouth)
      if (tier >= 2) {
        const cy = tier === 3 ? 3 : 6;
        for (const [lx, rot] of [[-14, 0.35], [-5, 0.12], [6, -0.12], [15, -0.35]]) {
          ctx.save();
          ctx.translate(lx, cy);
          ctx.rotate(rot);
          ctx.fillStyle = '#22D39A';
          ctx.strokeStyle = ramp.outline;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(-4.5, 0);
          ctx.quadraticCurveTo(-5, 7, 0, 11);
          ctx.quadraticCurveTo(5, 7, 4.5, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.fillStyle = ramp.belly;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.ellipse(2, 16, 13, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = ramp.blush;
      ctx.globalAlpha = 1;
      const by = tier === 1 ? 3 : tier === 2 ? -2 : -7;
      ctx.beginPath();
      ctx.ellipse(-10, by, 3.8, 2.2, 0, 0, Math.PI * 2);
      ctx.ellipse(14, by, 3.5, 2.0, 0, 0, Math.PI * 2);
      ctx.fill();
    },
  },
};

export const BODY_IDS = Object.keys(BODIES);

// ---------------------------------------------------------------------------
// FEET / LEGS & FRONT-TUCKED 3/4 ARMS
// ---------------------------------------------------------------------------
export function buildFeetPath(bodyId, stridePhase = 0, tier = 1) {
  const p = new Path2D();
  if (bodyId === 'jelly') return p;
  const liftL = Math.max(0, Math.sin(stridePhase)) * 2.2;
  const liftR = Math.max(0, -Math.sin(stridePhase)) * 2.2;
  const spread = bodyId === 'tank' ? (tier === 3 ? 17 : 14) : (tier === 3 ? 12 : 10);
  const rx = tier === 1 ? 5.2 : tier === 2 ? 6.2 : 7.0;
  const ry = tier === 1 ? 5.8 : tier === 2 ? 7.2 : 8.2;

  addEllipsePath(p, -spread + 1, 1 - liftL, rx, ry);
  addEllipsePath(p, spread + 2, 1 - liftR, rx, ry);
  return p;
}

export const ARM_STYLE_IDS = ['flippers', 'claws', 'paws', 'tendrils'];

export function buildArmsShapes(bodyId, tier = 1, ramp, time = 0, armStyle = 'flippers', shoulderPads = false) {
  const shapes = [];
  const sway = Math.sin(time * 2.4) * 0.08;

  if (tier === 1) {
    // Give Tier 1 Babies tiny cute nub arms so they never look like armless pills
    for (const side of [-1, 1]) {
      const nub = new Path2D();
      nub.ellipse(side * 19, 8 + side * sway * 4, 3.6, 5.5, side * -0.25, 0, Math.PI * 2);
      shapes.push({ path: nub, base: ramp.base, light: ramp.light, shadow: ramp.shadow });
    }
    return shapes;
  }

  if (bodyId === 'avian') {
    // Sleek tucked wing-arms on the sides (no crab-claw notches!)
    const len = tier === 3 ? 13 : 10;
    for (const side of [-1, 1]) {
      const wing = new Path2D();
      wing.moveTo(side * 18, 2);
      wing.bezierCurveTo(side * 27, 4 + sway * 10, side * 26, 14 + len * 0.5, side * 16, 12 + len * 0.6);
      wing.bezierCurveTo(side * 15, 10, side * 16, 5, side * 18, 2);
      wing.closePath();
      shapes.push({ path: wing, base: ramp.light, light: '#FFFFFF', shadow: ramp.base });
    }
    return shapes;
  }

  if (bodyId === 'blob' || bodyId === 'biped' || bodyId === 'tank' || bodyId === 'flame' || bodyId === 'botan') {
    const len = tier === 3 ? 12 : 9.5;
    const yBase = bodyId === 'biped' || bodyId === 'flame' ? (tier === 3 ? 5 : 6) : (tier === 3 ? 10 : 11);
    const xLeft = bodyId === 'tank' ? -25 : -19;
    const xRight = bodyId === 'tank' ? 27 : 21;

    for (const [idx, side] of [[-1, xLeft], [1, xRight]].entries()) {
      const dir = idx === 0 ? -1 : 1;
      const p = new Path2D();
      const dy = dir * sway * 8;
      if (armStyle === 'claws') {
        // Articulated 3-clawed forearm
        p.moveTo(side - dir * 2, yBase - 4 + dy);
        p.quadraticCurveTo(side + dir * 7, yBase + dy, side + dir * 8, yBase + len + dy);
        p.lineTo(side + dir * 4, yBase + len - 3 + dy);
        p.lineTo(side + dir * 2, yBase + len + 2 + dy);
        p.lineTo(side - dir * 1, yBase + len - 3 + dy);
        p.quadraticCurveTo(side - dir * 4, yBase + 4 + dy, side - dir * 2, yBase - 4 + dy);
        p.closePath();
      } else if (armStyle === 'paws') {
        // Padded round paw-arm
        p.moveTo(side - dir * 2, yBase - 3 + dy);
        p.bezierCurveTo(side + dir * 8, yBase - 2 + dy, side + dir * 9, yBase + len + dy, side + dir * 2, yBase + len + 1 + dy);
        p.bezierCurveTo(side - dir * 5, yBase + len + dy, side - dir * 5, yBase + 2 + dy, side - dir * 2, yBase - 3 + dy);
        p.closePath();
      } else if (armStyle === 'tendrils') {
        // Sleek tapering bio-tendril
        p.moveTo(side - dir * 1, yBase - 4 + dy);
        p.bezierCurveTo(side + dir * 10, yBase + 2 + dy, side + dir * 12, yBase + len * 0.8 + dy, side + dir * 3, yBase + len + 3 + dy);
        p.bezierCurveTo(side + dir * 5, yBase + len * 0.5 + dy, side - dir * 2, yBase + 4 + dy, side - dir * 1, yBase - 4 + dy);
        p.closePath();
      } else {
        // Flippers
        p.ellipse(side, yBase + dy, 4.6, len, dir * 0.25, 0, Math.PI * 2);
      }
      shapes.push({ path: p, base: ramp.base, light: ramp.light, shadow: ramp.shadow });
    }

    if (shoulderPads || (tier === 3 && bodyId === 'tank')) {
      // Rounded coral shoulder pads tilted in 3/4 perspective on upper sides
      for (const [idx, side] of [-1, 1].entries()) {
        const pad = new Path2D();
        const px = idx === 0 ? -21 : 24;
        const py = yBase - 8;
        pad.ellipse(px, py, 7.6, 4.8, side * -0.45, 0, Math.PI * 2);
        shapes.push({ path: pad, base: '#E04B4E', light: '#FF989A', shadow: '#9E2125' });
      }
    }
  } else if (bodyId === 'jelly') {
    const wave = Math.sin(time * 2.4) * 2.0;
    for (const side of [-1, 1]) {
      const p = new Path2D();
      const len = tier === 3 ? 28 : 20;
      p.moveTo(side * 26, 2);
      p.bezierCurveTo(side * (31 + len * 0.3), 10 + wave, side * (28 + len * 0.5), 18 - wave, side * (22 + len * 0.35), 12 + len * 0.55);
      p.bezierCurveTo(side * (22 + len * 0.2), 14, side * 25, 8, side * 22, 6);
      p.closePath();
      shapes.push({ path: p, base: ramp.light, light: '#FFFFFF', shadow: ramp.base, glow: tier === 3 ? ramp.glow : null });
    }
  }
  return shapes;
}

// ---------------------------------------------------------------------------
// 6 EXPRESSIVE, SOULFUL EYE STYLES (matching reference gloss & depth)
// ---------------------------------------------------------------------------
function drawSoulfulEye(ctx, ramp, { lookX = 0, lookY = 0, rX = 5.8, rY = 6.4, irisColor }) {
  // Deep dark outer eye
  ctx.fillStyle = '#07111A';
  ctx.beginPath();
  ctx.ellipse(0, 0, rX, rY, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft colored lower iris crescent
  ctx.fillStyle = irisColor || ramp.base;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(lookX * 1.4, lookY * 1.2 + rY * 0.22, rX * 0.65, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Inner dark pupil
  ctx.fillStyle = '#050B12';
  ctx.beginPath();
  ctx.arc(lookX * 1.6, lookY * 1.4, rX * 0.44, 0, Math.PI * 2);
  ctx.fill();

  // Primary large upper-left specular catchlight
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-rX * 0.32 + lookX * 1.1, -rY * 0.34 + lookY * 1.1, rX * 0.34, 0, Math.PI * 2);
  ctx.fill();

  // Secondary tiny lower-right sparkle
  ctx.beginPath();
  ctx.arc(rX * 0.3 + lookX * 0.8, rY * 0.28 + lookY * 0.8, rX * 0.16, 0, Math.PI * 2);
  ctx.fill();
}

export const EYE_STYLES = {
  wide: {
    id: 'wide',
    name: 'Soulful Doe',
    draw(ctx, ramp, { blink = 0, lookX = 0, lookY = 0, mood = 'idle' }) {
      const offsets = [-13.5, 13.5];
      const openScale = mood === 'happy' ? 0.25 : 1 - blink;
      for (const ox of offsets) {
        ctx.save();
        ctx.translate(ox, 0);
        if (openScale < 0.22 || mood === 'happy' || mood === 'sleepy') {
          ctx.strokeStyle = ramp.outline || '#07111A';
          ctx.lineWidth = 2.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          if (mood === 'happy') {
            ctx.arc(0, 1.5, 5.8, Math.PI * 1.15, Math.PI * 1.85);
          } else {
            ctx.arc(0, -1, 5.5, Math.PI * 0.15, Math.PI * 0.85);
          }
          ctx.stroke();
        } else {
          ctx.scale(1, Math.max(0.2, openScale));
          drawSoulfulEye(ctx, ramp, { lookX, lookY, rX: 7.4, rY: 8.0, irisColor: ramp.light });
        }
        ctx.restore();
      }
    },
  },

  sleepy: {
    id: 'sleepy',
    name: 'Gentle Half-Lid',
    draw(ctx, ramp, { blink = 0, lookX = 0, lookY = 0, mood = 'idle' }) {
      const offsets = [-11.5, 11.5];
      const openScale = mood === 'surprised' ? 1.0 : 1 - blink;
      for (const ox of offsets) {
        ctx.save();
        ctx.translate(ox, 0);
        if (openScale < 0.25 || mood === 'sleepy') {
          ctx.strokeStyle = '#07111A';
          ctx.lineWidth = 2.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, -1, 4.8, Math.PI * 0.15, Math.PI * 0.85);
          ctx.stroke();
        } else {
          ctx.scale(1, Math.max(0.22, openScale));
          drawSoulfulEye(ctx, ramp, { lookX, lookY, rX: 5.5, rY: 5.2, irisColor: ramp.accent });
          if (mood !== 'surprised') {
            ctx.fillStyle = ramp.base;
            ctx.fillRect(-6.5, -6, 13, 4.2);
            ctx.strokeStyle = '#07111A';
            ctx.lineWidth = 2.0;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-5.5, -1.8);
            ctx.lineTo(5.5, -1.8);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    },
  },

  compound: {
    id: 'compound',
    name: 'Starlight Prism',
    draw(ctx, ramp, { blink = 0, lookX = 0, lookY = 0, mood = 'idle' }) {
      const offsets = [-12, 12];
      const openScale = 1 - blink * 0.85;
      for (const ox of offsets) {
        ctx.save();
        ctx.translate(ox, 0);
        ctx.scale(1, Math.max(0.22, openScale));
        drawSoulfulEye(ctx, ramp, {
          lookX,
          lookY,
          rX: 5.8,
          rY: 5.8,
          irisColor: mood === 'wired' ? '#F7A61C' : '#6FD4FF',
        });
        ctx.restore();
      }
    },
  },

  cyclops: {
    id: 'cyclops',
    name: 'Biolume Cyclops',
    draw(ctx, ramp, { blink = 0, lookX = 0, lookY = 0, mood = 'idle' }) {
      ctx.save();
      const openScale = mood === 'happy' ? 0.25 : 1 - blink;
      if (openScale < 0.24 || mood === 'sleepy') {
        ctx.strokeStyle = '#07111A';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, 7.5, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      } else {
        ctx.scale(1, Math.max(0.2, openScale));
        drawSoulfulEye(ctx, ramp, { lookX: lookX * 1.4, lookY: lookY * 1.4, rX: 8.2, rY: 8.4, irisColor: ramp.accent });
      }
      ctx.restore();
    },
  },

  slit: {
    id: 'slit',
    name: 'Alert Feline',
    draw(ctx, ramp, { blink = 0, lookX = 0, lookY = 0, mood = 'idle' }) {
      const offsets = [-11.5, 11.5];
      const openScale = 1 - blink;
      for (const ox of offsets) {
        ctx.save();
        ctx.translate(ox, 0);
        if (openScale < 0.25 || mood === 'sleepy') {
          ctx.strokeStyle = '#07111A';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, -1, 4.8, Math.PI * 0.15, Math.PI * 0.85);
          ctx.stroke();
        } else {
          ctx.scale(1, Math.max(0.22, openScale));
          ctx.fillStyle = '#07111A';
          ctx.beginPath();
          ctx.ellipse(0, 0, 5.6, 5.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#F7A61C';
          ctx.beginPath();
          ctx.ellipse(lookX * 1.2, lookY * 1.0, 4.0, 4.4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#07111A';
          ctx.beginPath();
          ctx.ellipse(lookX * 1.6, lookY * 1.2, 1.3, 3.6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(-1.8 + lookX, -2.0 + lookY, 1.7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    },
  },

  tri_optic: {
    id: 'tri_optic',
    name: 'Abyssal Tri-Optic',
    draw(ctx, ramp, { blink = 0, lookX = 0, lookY = 0 }) {
      const coords = [
        { x: -11.5, y: 1, r: 4.5 },
        { x: 11.5, y: 1, r: 4.5 },
        { x: 0, y: -6.5, r: 3.4 },
      ];
      const openScale = Math.max(0.22, 1 - blink);
      for (const c of coords) {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.scale(1, openScale);
        drawSoulfulEye(ctx, ramp, { lookX, lookY, rX: c.r, rY: c.r * 1.08, irisColor: ramp.light });
        ctx.restore();
      }
    },
  },
};

export const MUTATION_EYE_IDS = ['tri_optic'];
export const EYE_IDS = Object.keys(EYE_STYLES).filter((id) => !MUTATION_EYE_IDS.includes(id));

// ---------------------------------------------------------------------------
// 6 MOUTH STYLES
// ---------------------------------------------------------------------------
export const MOUTH_STYLES = {
  smile: {
    id: 'smile',
    name: 'Sweet Smile',
    draw(ctx, mood) {
      ctx.strokeStyle = '#07111A';
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (mood === 'surprised') {
        ctx.fillStyle = '#07111A';
        ctx.ellipse(0, 1, 2.5, 3.1, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (mood === 'happy') {
        ctx.fillStyle = '#A82433';
        ctx.moveTo(-5.2, -1);
        ctx.quadraticCurveTo(0, 5.8, 5.2, -1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.moveTo(-4.8, -0.5);
        ctx.quadraticCurveTo(0, 3.4, 4.8, -0.5);
        ctx.stroke();
      }
    },
  },

  beak: {
    id: 'beak',
    name: 'Cute Beak',
    draw(ctx, mood) {
      ctx.fillStyle = '#F7A61C';
      ctx.strokeStyle = '#07111A';
      ctx.lineWidth = 1.6;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      const open = mood === 'surprised' || mood === 'happy' ? 3.0 : 1.3;
      ctx.moveTo(-4.2, -0.8);
      ctx.lineTo(0, -3.4);
      ctx.lineTo(4.2, -0.8);
      ctx.lineTo(0, open + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    },
  },

  fang: {
    id: 'fang',
    name: 'Playful Fang',
    draw(ctx, mood) {
      ctx.strokeStyle = '#07111A';
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-5.5, -0.5);
      ctx.quadraticCurveTo(0, mood === 'happy' ? 4.2 : 2.6, 5.5, -0.5);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(-3.8, 0.2);
      ctx.lineTo(-2.5, 3.0);
      ctx.lineTo(-1.2, 0.7);
      ctx.fill();
    },
  },

  tiny_w: {
    id: 'tiny_w',
    name: 'Cat-W Mouth',
    draw(ctx, mood) {
      if (mood === 'surprised') {
        ctx.fillStyle = '#07111A';
        ctx.beginPath();
        ctx.arc(0, 1, 2.3, 0, Math.PI * 2);
        ctx.fill();
        return;
      }
      ctx.strokeStyle = '#07111A';
      ctx.lineWidth = 1.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-5, 0);
      ctx.quadraticCurveTo(-2.5, 2.8, 0, 0);
      ctx.quadraticCurveTo(2.5, 2.8, 5, 0);
      ctx.stroke();
    },
  },

  mandibles: {
    id: 'mandibles',
    name: 'Tiny Pincers',
    draw(ctx) {
      ctx.fillStyle = '#07111A';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 5.8, -1);
        ctx.quadraticCurveTo(side * 4.2, 3.8, side * 1.4, 3.0);
        ctx.quadraticCurveTo(side * 3.0, 1.2, side * 3.8, -1);
        ctx.closePath();
        ctx.fill();
      }
    },
  },

  gill_vent: {
    id: 'gill_vent',
    name: 'Gentle O-Mouth',
    draw(ctx) {
      ctx.strokeStyle = '#07111A';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0.5, 2.4, 1.8, 0, 0, Math.PI * 2);
      ctx.stroke();
    },
  },
};

export const MUTATION_MOUTH_IDS = ['mandibles'];
export const MOUTH_IDS = Object.keys(MOUTH_STYLES).filter((id) => !MUTATION_MOUTH_IDS.includes(id));

// ---------------------------------------------------------------------------
// 6 BIOLOGICAL HEAD / EAR ATTACHMENTS (Tiers 1, 2, 3)
// ---------------------------------------------------------------------------
export const HEAD_PARTS = {
  horns: {
    id: 'horns',
    name: 'Amber Horns',
    getShapes(tier, ramp) {
      const shapes = [];
      for (const side of [-1, 1]) {
        const p = new Path2D();
        if (tier === 1) {
          p.moveTo(side * 8, 5);
          p.quadraticCurveTo(side * 10, -3, side * 13, -3);
          p.quadraticCurveTo(side * 15, 2, side * 13, 6);
          p.closePath();
        } else if (tier === 2) {
          p.moveTo(side * 9, 6);
          p.bezierCurveTo(side * 11, -8, side * 22, -14, side * 23, -20);
          p.bezierCurveTo(side * 25, -13, side * 21, 2, side * 15, 7);
          p.closePath();
        } else {
          p.moveTo(side * 9, 7);
          p.bezierCurveTo(side * 11, -11, side * 21, -22, side * 31, -30);
          p.bezierCurveTo(side * 32, -23, side * 27, -16, side * 22, -13);
          p.lineTo(side * 31, -16);
          p.bezierCurveTo(side * 31, -10, side * 24, -4, side * 19, -2);
          p.bezierCurveTo(side * 20, 4, side * 16, 7, side * 9, 7);
          p.closePath();
        }
        shapes.push({
          path: p,
          base: tier >= 2 ? ramp.accent : ramp.light,
          light: '#FFE799',
          shadow: tier >= 2 ? '#A65608' : ramp.shadow,
          glow: tier === 3 ? ramp.glow : null,
        });
      }
      return shapes;
    },
  },

  lure: {
    id: 'lure',
    name: 'Volt Antennae',
    getShapes(tier, ramp) {
      const shapes = [];
      for (const side of [-1, 1]) {
        const reachY = tier === 1 ? -9 : tier === 2 ? -17 : -23;
        const reachX = side * (tier === 1 ? 10 : tier === 2 ? 15 : 19);
        const stalk = new Path2D();
        stalk.moveTo(side * 6, 5);
        stalk.quadraticCurveTo(side * 8, reachY * 0.65, reachX, reachY);
        stalk.lineTo(reachX + side * 2.5, reachY + 2);
        stalk.quadraticCurveTo(side * 10, reachY * 0.55, side * 9, 6);
        stalk.closePath();
        shapes.push({ path: stalk, base: ramp.base, light: ramp.light, shadow: ramp.shadow });

        const bulb = new Path2D();
        const bx = reachX + side * 1;
        const by = reachY;
        const br = tier === 1 ? 3.2 : tier === 2 ? 4.6 : 5.5;
        addEllipsePath(bulb, bx, by, br, br);
        shapes.push({
          path: bulb,
          base: '#F7A61C',
          light: '#FFF7C2',
          shadow: '#D97706',
          halo: { x: bx, y: by, r: br * 3.4, color: 'rgba(247, 166, 28, 0.55)' },
        });
      }
      return shapes;
    },
  },

  crown: {
    id: 'crown',
    name: 'Cranial Crest',
    getShapes(tier, ramp) {
      const shapes = [];
      const spikes = tier === 1 ? [0] : tier === 2 ? [-7, 0, 7] : [-10, -5, 0, 5, 10];
      for (let i = 0; i < spikes.length; i++) {
        const sx = spikes[i];
        const isCenter = sx === 0;
        const h = tier === 1 ? 8 : tier === 2 ? (isCenter ? 15 : 10) : (isCenter ? 21 : Math.abs(sx) < 8 ? 15 : 10);
        const w = tier === 1 ? 3.6 : 4.0;
        const p = new Path2D();
        p.moveTo(sx - w, 6);
        p.lineTo(sx, -h);
        p.lineTo(sx + w, 6);
        p.closePath();
        shapes.push({
          path: p,
          base: ramp.light,
          light: '#FFFFFF',
          shadow: ramp.base,
          glow: tier === 3 ? ramp.glow : null,
        });
      }
      return shapes;
    },
  },

  ears: {
    id: 'ears',
    name: 'Aero Wing-Ears',
    getShapes(tier, ramp) {
      const shapes = [];
      for (const side of [-1, 1]) {
        const count = tier === 1 ? 1 : tier === 2 ? 2 : 3;
        for (let i = 0; i < count; i++) {
          const angle = -0.35 - i * 0.35;
          const len = (tier === 1 ? 11 : tier === 2 ? 16 : 21) - i * 2;
          const p = new Path2D();
          const bx = side * (12 + i * 2.5);
          const by = 4 + i * 4;
          const tx = bx + side * Math.cos(angle) * len;
          const ty = by + Math.sin(angle) * len;
          p.moveTo(bx, by - 2.5);
          p.quadraticCurveTo((bx + tx) * 0.5 + side * 4, (by + ty) * 0.5 - 5, tx, ty);
          p.quadraticCurveTo((bx + tx) * 0.5 - side * 2, (by + ty) * 0.5 + 3.5, bx, by + 2.5);
          p.closePath();
          shapes.push({
            path: p,
            base: i % 2 === 0 ? '#FFFFFF' : ramp.light,
            light: '#FFFFFF',
            shadow: ramp.base,
          });
        }
      }
      return shapes;
    },
  },

  dorsal_fin: {
    id: 'dorsal_fin',
    name: 'Swept Fin-Crest',
    getShapes(tier, ramp) {
      const p = new Path2D();
      const h = tier === 1 ? 9 : tier === 2 ? 17 : 24;
      const back = tier === 1 ? -8 : tier === 2 ? -17 : -24;
      p.moveTo(6, 6);
      p.bezierCurveTo(2, -h * 0.6, back * 0.5, -h, back, -h * 0.75);
      p.quadraticCurveTo(back * 0.6, 0, -4, 7);
      p.closePath();
      return [{ path: p, base: ramp.base, light: ramp.light, shadow: ramp.shadow, glow: tier === 3 ? ramp.glow : null }];
    },
  },

  mandible_brow: {
    id: 'mandible_brow',
    name: 'Leaf Sprouts',
    getShapes(tier, _ramp) {
      const shapes = [];
      for (const side of [-1, 1]) {
        const p = new Path2D();
        const reach = tier === 1 ? 9 : tier === 2 ? 17 : 24;
        p.moveTo(side * 8, 5);
        p.bezierCurveTo(side * 15, -reach * 0.4, side * 15, -reach, side * 6, -reach * 0.92);
        p.bezierCurveTo(side * 11, -reach * 0.7, side * 11, -reach * 0.25, side * 5, 5);
        p.closePath();
        shapes.push({ path: p, base: '#22D39A', light: '#A6F5DA', shadow: '#0C7A57' });
      }
      return shapes;
    },
  },
};

export const HEAD_PART_IDS = Object.keys(HEAD_PARTS);

// ---------------------------------------------------------------------------
// 6 BIOLOGICAL TAIL / BACK ATTACHMENTS (Tiers 1, 2, 3)
// ---------------------------------------------------------------------------
export const TAIL_PARTS = {
  stub: {
    id: 'stub',
    name: 'Flame-Tip Tail',
    mount: 'tailBase',
    getShapes(tier, ramp) {
      const shapes = [];
      const p = new Path2D();
      if (tier === 1) {
        addEllipsePath(p, -6, 0, 7, 5);
      } else if (tier === 2) {
        p.moveTo(4, -4);
        p.bezierCurveTo(-10, -10, -21, -4, -19, 4);
        p.bezierCurveTo(-17, 10, -6, 8, 4, 4);
        p.closePath();
      } else {
        p.moveTo(4, -4);
        p.bezierCurveTo(-12, -14, -24, -10, -24, -1);
        p.bezierCurveTo(-20, 8, -6, 8, 4, 4);
        p.closePath();
      }
      shapes.push({ path: p, base: ramp.base, light: ramp.light, shadow: ramp.shadow });
      if (tier >= 2) {
        // Glowing ember flame tuft at tail tip
        const flame = new Path2D();
        const fx = tier === 3 ? -25 : -19;
        const fh = tier === 3 ? 13 : 9;
        flame.moveTo(fx + 3, 2);
        flame.quadraticCurveTo(fx - 4, -fh * 0.4, fx - 1, -fh);
        flame.quadraticCurveTo(fx + 5, -fh * 0.5, fx + 5, 2);
        flame.closePath();
        shapes.push({
          path: flame,
          base: '#F7A61C',
          light: '#FFF3B0',
          shadow: '#E0242A',
          glow: 'rgba(247, 166, 28, 0.85)',
        });
      }
      return shapes;
    },
  },

  fins: {
    id: 'fins',
    name: 'Rayed Tail-Fin',
    mount: 'tailBase',
    getShapes(tier, ramp) {
      // Peeks out asymmetrically to the right (+x) behind the lower-right hip
      const p = new Path2D();
      const spread = tier === 1 ? 10 : tier === 2 ? 17 : 24;
      p.moveTo(-4, -2);
      p.quadraticCurveTo(spread * 0.55, -spread * 0.65, spread, -spread * 0.3);
      p.quadraticCurveTo(spread * 0.65, 0, spread * 0.88, spread * 0.42);
      p.quadraticCurveTo(spread * 0.42, spread * 0.52, -4, 4);
      p.closePath();
      return [{
        path: p,
        base: ramp.light,
        light: ramp.belly,
        shadow: ramp.base,
        glow: tier === 3 ? ramp.glow : null,
      }];
    },
  },

  wings: {
    id: 'wings',
    name: 'Feathered Wings',
    mount: 'backMount',
    symmetric: true,
    getShapes(tier, ramp) {
      // Symmetric pair of swept angel/gryph wings emerging from behind both shoulders
      const shapes = [];
      const w = tier === 1 ? 16 : tier === 2 ? 26 : 36;
      const h = tier === 1 ? 12 : tier === 2 ? 22 : 30;
      for (const side of [-1, 1]) {
        const p = new Path2D();
        p.moveTo(side * 12, -2);
        p.bezierCurveTo(side * (w * 0.55), -h, side * w, -h * 0.9, side * w, -h * 0.35);
        p.quadraticCurveTo(side * (w * 0.9), -h * 0.05, side * (w * 0.72), -h * 0.05);
        p.quadraticCurveTo(side * (w * 0.82), h * 0.18, side * (w * 0.58), h * 0.18);
        p.quadraticCurveTo(side * (w * 0.62), h * 0.38, side * (w * 0.35), h * 0.32);
        p.quadraticCurveTo(side * 16, h * 0.35, side * 12, 8);
        p.closePath();
        shapes.push({
          path: p,
          base: ramp.light,
          light: '#FFFFFF',
          shadow: ramp.base,
          glow: tier === 3 ? ramp.glow : null,
        });
      }
      return shapes;
    },
  },

  bat_wings: {
    id: 'bat_wings',
    name: 'Bat Wings',
    mount: 'backMount',
    symmetric: true,
    getShapes(tier, ramp) {
      // Symmetric pair of true bat/dragon wings with arched bone & scalloped membrane
      const shapes = [];
      const w = tier === 1 ? 17 : tier === 2 ? 28 : 38;
      const h = tier === 1 ? 13 : tier === 2 ? 23 : 31;
      for (const side of [-1, 1]) {
        const p = new Path2D();
        // Start at shoulder, arch high to wingtip claw, then 3 scalloped bat-membrane curves
        p.moveTo(side * 12, -4);
        p.quadraticCurveTo(side * (w * 0.5), -h * 1.05, side * w, -h * 0.75);
        p.quadraticCurveTo(side * (w * 0.82), -h * 0.2, side * (w * 0.88), h * 0.15);
        p.quadraticCurveTo(side * (w * 0.62), -h * 0.05, side * (w * 0.56), h * 0.28);
        p.quadraticCurveTo(side * (w * 0.35), h * 0.02, side * (w * 0.26), h * 0.34);
        p.quadraticCurveTo(side * 15, h * 0.15, side * 12, 7);
        p.closePath();
        shapes.push({
          path: p,
          base: ramp.shadow,
          light: ramp.base,
          shadow: '#091116',
          glow: tier === 3 ? ramp.glow : null,
        });
      }
      return shapes;
    },
  },

  fairy_wings: {
    id: 'fairy_wings',
    name: 'Moth Wings',
    mount: 'backMount',
    symmetric: true,
    getShapes(tier, ramp) {
      // Positioned lower and behind the shoulders with translucent fills (never looks like mouse ears)
      const shapes = [];
      const w = tier === 1 ? 15 : tier === 2 ? 25 : 33;
      const h = tier === 1 ? 10 : tier === 2 ? 17 : 23;
      for (const side of [-1, 1]) {
        const upper = new Path2D();
        upper.moveTo(side * 13, 5);
        upper.bezierCurveTo(side * (w * 0.45), -h * 0.55, side * w, -h * 0.45, side * w, h * 0.15);
        upper.bezierCurveTo(side * (w * 0.8), h * 0.55, side * (w * 0.25), h * 0.55, side * 13, 12);
        upper.closePath();
        shapes.push({ path: upper, base: ramp.light, light: '#FFFFFF', shadow: ramp.base, alpha: 0.76, glow: tier === 3 ? ramp.glow : null });
        if (tier >= 2) {
          const lower = new Path2D();
          lower.moveTo(side * 12, 11);
          lower.bezierCurveTo(side * (w * 0.45), h * 0.45, side * (w * 0.75), h * 0.95, side * (w * 0.45), h * 1.15);
          lower.bezierCurveTo(side * (w * 0.2), h * 1.0, side * 12, h * 0.65, side * 12, 14);
          lower.closePath();
          shapes.push({ path: lower, base: ramp.accent, light: '#FFE799', shadow: ramp.shadow, alpha: 0.72 });
        }
      }
      return shapes;
    },
  },

  shell: {
    id: 'shell',
    name: 'Coral Shell',
    mount: 'backMount',
    getShapes(tier, ramp) {
      const p = new Path2D();
      const rx = tier === 1 ? 9 : tier === 2 ? 14 : 18;
      const ry = tier === 1 ? 11 : tier === 2 ? 17 : 21;
      p.moveTo(4, -ry * 0.7);
      p.bezierCurveTo(-rx, -ry * 0.8, -rx * 1.1, ry * 0.6, 4, ry * 0.85);
      p.closePath();
      return [{ path: p, base: ramp.accent, light: '#FFD480', shadow: '#A84712' }];
    },
  },

  spines: {
    id: 'spines',
    name: 'Dorsal Spines',
    mount: 'backMount',
    getShapes(tier, ramp) {
      // Curved upward along the back ridge
      const shapes = [];
      const count = tier === 1 ? 2 : tier === 2 ? 3 : 4;
      for (let i = 0; i < count; i++) {
        const y = -9 + i * 7;
        const len = (tier === 1 ? 8 : tier === 2 ? 13 : 18) - i * 1.5;
        const p = new Path2D();
        p.moveTo(4, y - 2);
        p.quadraticCurveTo(-len * 0.6, y - 4, -len, y - 7);
        p.quadraticCurveTo(-len * 0.4, y + 1, 4, y + 4);
        p.closePath();
        shapes.push({ path: p, base: ramp.accent, light: '#FFE799', shadow: ramp.shadow });
      }
      return shapes;
    },
  },

  siphons: {
    id: 'siphons',
    name: 'Bio-Pods',
    mount: 'backMount',
    getShapes(tier, ramp) {
      const shapes = [];
      const count = tier === 1 ? 1 : 2;
      for (let i = 0; i < count; i++) {
        const y = -6 + i * 11;
        const len = tier === 1 ? 10 : tier === 2 ? 14 : 19;
        const p = new Path2D();
        p.roundRect(-len, y - 3.5, len + 4, 7, 3.5);
        shapes.push({ path: p, base: ramp.shadow, light: ramp.base, shadow: '#0B2330', glow: tier === 3 ? ramp.glow : null });
      }
      return shapes;
    },
  },
};

export const TAIL_PART_IDS = Object.keys(TAIL_PARTS);

// ---------------------------------------------------------------------------
// 4 SYNTHETIC / TECH DNA OVERLAYS (unlocked by non-food ARTIFACT scans)
// ---------------------------------------------------------------------------
export const SYNTH_PARTS = {
  visor: {
    id: 'visor',
    name: 'Optic Visor',
    drawOverlay(ctx, sockets) {
      const e = sockets.eyes;
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.scale(e.scale, e.scale);
      ctx.fillStyle = 'rgba(36, 176, 236, 0.35)';
      ctx.strokeStyle = '#07111A';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-20, -7, 40, 14, 7);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#8CE4FF';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-14, -3);
      ctx.lineTo(10, -3);
      ctx.stroke();
      ctx.restore();
    },
  },

  plug_tail: {
    id: 'plug_tail',
    name: 'Data-Plug Tail',
    getShapes(ramp) {
      const cable = new Path2D();
      cable.moveTo(4, 0);
      cable.bezierCurveTo(-10, 6, -18, -6, -26, 0);
      cable.lineTo(-26, 4);
      cable.bezierCurveTo(-18, -2, -10, 10, 4, 4);
      cable.closePath();
      const head = new Path2D();
      head.roundRect(-34, -4, 9, 12, 2.5);
      return [
        { path: cable, base: '#475569', light: '#94A3B8', shadow: '#1E293B' },
        { path: head, base: '#94A3B8', light: '#E2E8F0', shadow: '#475569', glow: ramp.glow },
      ];
    },
  },

  mini_drone: {
    id: 'mini_drone',
    name: 'Orbital Mini-Drone',
    drawOverlay(ctx, _sockets, time) {
      const dx = 42 + Math.cos(time * 2.1) * 4;
      const dy = -26 + Math.sin(time * 3.0) * 5;
      ctx.save();
      ctx.translate(dx, dy);
      ctx.fillStyle = '#07111A';
      ctx.beginPath();
      ctx.arc(0, 0, 8.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#94A3B8';
      ctx.beginPath();
      ctx.arc(0, 0, 6.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#24B0EC';
      ctx.beginPath();
      ctx.arc(0, 0, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-1, -1, 1.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
  },

  chrome_plate: {
    id: 'chrome_plate',
    name: 'Chrome Armor Plate',
    drawOverlay(ctx, sockets) {
      const b = sockets.mouth;
      ctx.save();
      ctx.translate(b.x, b.y + 11);
      ctx.fillStyle = '#94A3B8';
      ctx.strokeStyle = '#07111A';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-14, -5, 28, 10, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#24B0EC';
      ctx.beginPath();
      ctx.arc(0, 0, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
  },
};

export const SYNTH_PART_IDS = Object.keys(SYNTH_PARTS);

// ---------------------------------------------------------------------------
// 8 INTERACTIVE DISH PROPS / TOYS (rendered inside petri dish)
// ---------------------------------------------------------------------------
export const DISH_PROPS = {
  cube: {
    id: 'cube',
    name: 'Holo-Cube',
    draw(ctx, time) {
      const y = Math.sin(time * 2.4) * 2.5;
      ctx.save();
      ctx.translate(0, y);
      ctx.strokeStyle = '#07111A';
      ctx.lineWidth = 2.6;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.roundRect(-10, -10, 20, 20, 4);
      ctx.stroke();
      ctx.fillStyle = '#24B0EC';
      ctx.fill();
      ctx.fillStyle = '#6FD4FF';
      ctx.fillRect(-7, -7, 8, 8);
      ctx.restore();
    },
  },
  duck: {
    id: 'duck',
    name: 'Lab Duck',
    draw(ctx, time) {
      const tilt = Math.sin(time * 3) * 0.08;
      ctx.save();
      ctx.rotate(tilt);
      ctx.strokeStyle = '#07111A';
      ctx.lineWidth = 2.6;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.ellipse(0, 4, 11, 7.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(5, -5, 6.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#F7A61C';
      ctx.beginPath();
      ctx.ellipse(0, 4, 11, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(5, -5, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E0242A';
      ctx.beginPath();
      ctx.ellipse(11, -4, 4, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#07111A';
      ctx.beginPath();
      ctx.arc(6.5, -6.5, 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
  },
  fern: {
    id: 'fern',
    name: 'Potted Fern',
    draw(ctx, time) {
      const sway = Math.sin(time * 1.8) * 0.07;
      ctx.save();
      ctx.strokeStyle = '#07111A';
      ctx.lineWidth = 2.5;
      ctx.lineJoin = 'round';
      ctx.save();
      ctx.rotate(sway);
      for (const a of [-0.55, 0, 0.55]) {
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.ellipse(0, -10, 4, 9, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#22D39A';
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      ctx.beginPath();
      ctx.roundRect(-8, -1, 16, 12, 3);
      ctx.stroke();
      ctx.fillStyle = '#E0242A';
      ctx.fill();
      ctx.restore();
    },
  },
  lamp: {
    id: 'lamp',
    name: 'Tiny Desk Lamp',
    draw(ctx) {
      ctx.save();
      ctx.strokeStyle = '#07111A';
      ctx.lineWidth = 2.5;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, 11);
      ctx.lineTo(6, 11);
      ctx.moveTo(0, 11);
      ctx.lineTo(-3, -4);
      ctx.lineTo(4, -9);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(10, -7);
      ctx.lineTo(2, -2);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = '#F7A61C';
      ctx.fill();
      ctx.restore();
    },
  },
  orb: {
    id: 'orb',
    name: 'Bouncy Plasma Orb',
    draw(ctx, time) {
      const y = -Math.abs(Math.sin(time * 3.2)) * 5;
      ctx.save();
      ctx.translate(0, y);
      ctx.strokeStyle = '#07111A';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#9764FF';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-3, -3, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
  },
  crystal: {
    id: 'crystal',
    name: 'Data Crystal',
    draw(ctx, time) {
      const y = Math.sin(time * 2.0) * 2;
      ctx.save();
      ctx.translate(0, y);
      ctx.strokeStyle = '#07111A';
      ctx.lineWidth = 2.6;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(8, -2);
      ctx.lineTo(0, 12);
      ctx.lineTo(-8, -2);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = '#24B0EC';
      ctx.fill();
      ctx.fillStyle = '#AEE8FF';
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(0, 12);
      ctx.lineTo(-8, -2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    },
  },
  speaker: {
    id: 'speaker',
    name: 'Micro Speaker',
    draw(ctx, time) {
      const pulse = 1 + Math.sin(time * 8) * 0.04;
      ctx.save();
      ctx.scale(pulse, pulse);
      ctx.strokeStyle = '#07111A';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(-9, -11, 18, 22, 4);
      ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.fill();
      ctx.fillStyle = '#07111A';
      ctx.beginPath();
      ctx.arc(0, 3, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#24B0EC';
      ctx.beginPath();
      ctx.arc(0, -6, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
  },
  teacup: {
    id: 'teacup',
    name: 'Lab Teacup',
    draw(ctx) {
      ctx.save();
      ctx.strokeStyle = '#07111A';
      ctx.lineWidth = 2.5;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.roundRect(-9, -5, 18, 14, [2, 2, 7, 7]);
      ctx.stroke();
      ctx.fillStyle = '#E2E8F0';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(10, 1, 3.5, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();
      ctx.restore();
    },
  },
};

export const DISH_PROP_IDS = Object.keys(DISH_PROPS);
