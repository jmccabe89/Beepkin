// Limited Button Inventories, Daily Scan Cap & 48h Cooldown Rules

import { DAILY_SCAN_LIMIT, INVENTORY_CAPS, SCAN_COOLDOWN_MS } from '../config.js';
import { getLocalDateKey } from '../state/store.js';

export function syncDailyScans(state, now = Date.now()) {
  const today = getLocalDateKey(now);
  if (!state.dailyScans || state.dailyScans.dateKey !== today) {
    return {
      ...state,
      dailyScans: { dateKey: today, count: 0 },
    };
  }
  return state;
}

export function getDailyScanInfo(state, now = Date.now()) {
  const today = getLocalDateKey(now);
  const used = state.dailyScans?.dateKey === today ? state.dailyScans.count || 0 : 0;
  return {
    used,
    limit: DAILY_SCAN_LIMIT,
    remaining: Math.max(0, DAILY_SCAN_LIMIT - used),
    dateKey: today,
  };
}

export function formatRemainingTime(ms) {
  const totalMinutes = Math.max(1, Math.ceil(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours >= 1) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

export function getMsUntilLocalMidnight(now = Date.now()) {
  const d = new Date(now);
  const midnight = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 0, 0);
  return Math.max(0, midnight.getTime() - now);
}

export function formatResetCountdown(ms) {
  const safeMs = Math.max(0, ms || 0);
  if (safeMs < 60000) return '< 1M';
  const totalMinutes = Math.floor(safeMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours >= 1) return `${hours}H ${mins}M`;
  return `${mins}M`;
}

export function checkBarcodeCooldown(state, barcode, now = Date.now()) {
  const clean = String(barcode || '').trim();
  const lastTs = state.cooldowns?.[clean] || 0;
  if (!lastTs) {
    return { blocked: false, sameDay: false, remainingMs: 0, formatted: '' };
  }

  const sameDay = getLocalDateKey(lastTs) === getLocalDateKey(now);
  const elapsed = now - lastTs;
  const remainingMs = Math.max(0, SCAN_COOLDOWN_MS - elapsed);

  if (sameDay || remainingMs > 0) {
    return {
      blocked: true,
      sameDay,
      remainingMs,
      formatted: formatRemainingTime(remainingMs),
    };
  }

  return { blocked: false, sameDay: false, remainingMs: 0, formatted: '' };
}

export function isTrayFull(state, slot) {
  const cap = INVENTORY_CAPS[slot] ?? 4;
  const list = state.inventories?.[slot] || [];
  return list.length >= cap;
}

function recordScanMeta(state, item, now) {
  const today = getLocalDateKey(now);
  const prevCount = state.dailyScans?.dateKey === today ? state.dailyScans.count || 0 : 0;

  return {
    dailyScans: {
      dateKey: today,
      count: prevCount + 1,
    },
    cooldowns: {
      ...(state.cooldowns || {}),
      [item.barcode]: now,
    },
    scanHistory: [
      {
        barcode: item.barcode,
        name: item.name,
        category: item.category,
        slot: item.slot,
        rarity: item.rarity,
        primaryDna: item.primaryDna,
        timestamp: now,
      },
      ...(state.scanHistory || []),
    ].slice(0, 30),
  };
}

export function storeItemInTray(state, item, now = Date.now()) {
  const slot = item.slot || 'feed';
  const prevList = state.inventories?.[slot] || [];
  const meta = recordScanMeta(state, item, now);

  return {
    ...state,
    ...meta,
    inventories: {
      ...state.inventories,
      [slot]: [...prevList, item],
    },
  };
}

export function replaceItemInTray(state, slot, index, item, now = Date.now()) {
  const prevList = [...(state.inventories?.[slot] || [])];
  if (index >= 0 && index < prevList.length) {
    prevList[index] = item;
  } else {
    prevList.push(item);
  }
  const meta = recordScanMeta(state, item, now);

  return {
    ...state,
    ...meta,
    inventories: {
      ...state.inventories,
      [slot]: prevList,
    },
  };
}

export function recordImmediateUseScan(state, item, now = Date.now()) {
  const meta = recordScanMeta(state, item, now);
  return {
    ...state,
    ...meta,
  };
}

export function removeTrayItem(state, slot, index) {
  const prevList = [...(state.inventories?.[slot] || [])];
  if (index < 0 || index >= prevList.length) return state;
  prevList.splice(index, 1);
  return {
    ...state,
    inventories: {
      ...state.inventories,
      [slot]: prevList,
    },
  };
}

export function isLabRationAvailable(state, now = Date.now()) {
  return getLocalDateKey(state.lastEmergencyAt || 0) !== getLocalDateKey(now);
}
