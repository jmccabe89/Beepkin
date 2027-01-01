// 5-Need Decay, Mood Derivation & Cryo-Sleep Engine

import { CRYO_GRACE_BASE_HOURS } from '../config.js';

function clampNeed(v) {
  return Math.max(0, Math.min(100, Math.round(v)));
}

export function updateNeedsAndCryo(state, now = Date.now()) {
  if (!state.specimen) return state;

  const elapsedTickHours = Math.max(0, (now - (state.lastTickAt || now)) / (1000 * 60 * 60));
  const elapsedFedHours = Math.max(0, (now - (state.lastFedAt || now)) / (1000 * 60 * 60));

  const cryoSleep = state.cryoSleep || elapsedFedHours >= CRYO_GRACE_BASE_HOURS;
  const day = Math.max(1, Math.floor((now - (state.specimen.hatchedAt || now)) / 86400000) + 1);

  if (cryoSleep) {
    return {
      ...state,
      cryoSleep: true,
      isSleeping: false,
      day,
      lastTickAt: now,
    };
  }

  const n = state.needs || {};
  const sleepMult = state.isSleeping ? 0.35 : 1;

  const nextNeeds = {
    hunger: clampNeed((n.hunger ?? 85) - elapsedTickHours * 3.2 * sleepMult),
    thirst: clampNeed((n.thirst ?? 85) - elapsedTickHours * 4.0 * sleepMult),
    happiness: clampNeed((n.happiness ?? 85) - elapsedTickHours * 2.8 * sleepMult),
    cleanliness: clampNeed((n.cleanliness ?? 90) - elapsedTickHours * 2.0 * sleepMult),
    energy: state.isSleeping
      ? clampNeed((n.energy ?? 90) + elapsedTickHours * 18)
      : clampNeed((n.energy ?? 90) - elapsedTickHours * 3.0),
  };

  // Auto-wake if fully rested while sleeping
  const stillSleeping = state.isSleeping && nextNeeds.energy < 100;

  // Cozy non-lethal Unwell / Recovery tracking (never triggers in Cryo-Sleep)
  let wellness = {
    state: 'healthy',
    timerHours: 0,
    lowHours: 0,
    recoveredAt: null,
    ...(state.wellness || {}),
  };

  if (wellness.state === 'healthy') {
    const isVeryLow =
      !state.isSleeping &&
      (nextNeeds.cleanliness < 20 || nextNeeds.hunger < 20 || nextNeeds.thirst < 20);
    if (isVeryLow) {
      const nextLow = (wellness.lowHours || 0) + elapsedTickHours;
      if (nextLow >= 6) {
        wellness = { ...wellness, state: 'cold', timerHours: 0, lowHours: 0 };
      } else {
        wellness = { ...wellness, lowHours: nextLow };
      }
    } else if (elapsedTickHours > 0) {
      wellness = { ...wellness, lowHours: Math.max(0, (wellness.lowHours || 0) - elapsedTickHours * 0.5) };
    }
  } else {
    const recRate = state.isSleeping ? 2.5 : 1;
    const nextTimer = (wellness.timerHours || 0) + elapsedTickHours * recRate;
    if (nextTimer >= 18) {
      wellness = { state: 'healthy', timerHours: 0, lowHours: 0, recoveredAt: now };
    } else {
      wellness = { ...wellness, timerHours: nextTimer };
    }
  }

  return {
    ...state,
    needs: nextNeeds,
    wellness,
    isSleeping: stillSleeping,
    cryoSleep: false,
    day,
    lastTickAt: now,
  };
}

export function deriveMood(state) {
  if (!state.specimen) {
    return { mood: 'Dormant', lowNeed: null, bubbleIcon: null };
  }
  if (state.cryoSleep) {
    return { mood: 'Cryo-Sleep', lowNeed: 'feed', bubbleIcon: 'cryo' };
  }
  if (state.isSleeping) {
    return { mood: 'Sleepy', lowNeed: 'care', bubbleIcon: 'sleep' };
  }

  const wState = state.wellness?.state || 'healthy';
  if (wState === 'cold') {
    return { mood: 'Unwell', lowNeed: 'care', bubbleIcon: 'unwell_cold' };
  }
  if (wState === 'tummy') {
    return { mood: 'Tummy', lowNeed: 'drink', bubbleIcon: 'unwell_tummy' };
  }

  const n = state.needs || {};
  if ((n.hunger ?? 100) < 45) return { mood: 'Hungry', lowNeed: 'feed', bubbleIcon: 'feed' };
  if ((n.thirst ?? 100) < 45) return { mood: 'Thirsty', lowNeed: 'drink', bubbleIcon: 'drink' };
  if ((n.energy ?? 100) < 40) return { mood: 'Sleepy', lowNeed: 'care', bubbleIcon: 'sleep' };
  if ((n.cleanliness ?? 100) < 45) return { mood: 'Messy', lowNeed: 'care', bubbleIcon: 'care' };
  if ((n.happiness ?? 100) < 45) return { mood: 'Bored', lowNeed: 'play', bubbleIcon: 'play' };

  const avg =
    ((n.hunger ?? 85) +
      (n.thirst ?? 85) +
      (n.happiness ?? 85) +
      (n.cleanliness ?? 90) +
      (n.energy ?? 90)) /
    5;

  if (avg >= 78) {
    return { mood: 'Happy', lowNeed: null, bubbleIcon: null };
  }
  return { mood: 'Content', lowNeed: null, bubbleIcon: null };
}
