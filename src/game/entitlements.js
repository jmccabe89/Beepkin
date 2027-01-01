// Billing-ready entitlement adapter for Meadow Pack & unlockable habitats.
// Phase 4 Android release will connect requestPurchaseMeadowPack() and restorePurchases()
// to Capacitor / Google Play Billing Library 9.

import { HABITATS } from '../config.js';

export function hasMeadowPack(state) {
  return Boolean(state?.entitlements?.meadowPack);
}

export function canUseHabitat(state, habitatId) {
  const entry = HABITATS.find((h) => h.id === habitatId);
  if (!entry) return false;
  if (entry.free) return true;
  return hasMeadowPack(state);
}

export async function requestPurchaseMeadowPack() {
  return { ok: false, reason: 'billing_not_connected' };
}

export async function restorePurchases() {
  return { ok: false, reason: 'billing_not_connected' };
}
