/** Rupee amounts for every screen. Safe on the server and in the browser. */

import { formatPaise } from "./money";

/** Thousands separated rupees without the symbol, e.g. 15,000. */
export function money(paise: number): string {
  return formatPaise(Math.abs(paise), { decimals: paise % 100 !== 0, symbol: false });
}

/** Rupees with the symbol, and a minus sign when the number is below zero. */
export function signedMoney(paise: number): string {
  return formatPaise(paise, { decimals: paise % 100 !== 0 });
}

/**
 * Trip profit: dealer freight minus owner freight minus diesel.
 * Wait for both freight amounts. Missing diesel counts as zero.
 */
export function tripProfitPaise(trip: {
  dealerFreightPaise: number | null | undefined;
  truckOwnerFreightPaise?: number | null;
  dieselPaise?: number | null;
}): number | null {
  const dealer = trip.dealerFreightPaise;
  if (dealer == null || dealer <= 0 || !trip.truckOwnerFreightPaise) return null;
  return dealer - (trip.truckOwnerFreightPaise ?? 0) - (trip.dieselPaise ?? 0);
}
