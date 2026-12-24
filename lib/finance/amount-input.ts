/** Strict, exact rupee input for keyboard entry and pasted Indian amounts. */
export function parseRupeeInput(raw: string): number | null {
  let value = raw.trim().replace(/^₹\s*/, "")
    .replace(/[०-९]/g, c => String(c.charCodeAt(0) - 0x0966))
    .replace(/[૦-૯]/g, c => String(c.charCodeAt(0) - 0x0ae6));
  // Accept plain, Indian-grouped or Western-grouped amounts. Reject malformed
  // separators instead of guessing how much money the broker intended.
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})(?:\.\d{1,2})?$/.test(value)) return null;
  value = value.replace(/,/g, "");
  if (value.length > 22) return null;
  const [whole, fraction = ""] = value.split(".");
  const paise = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0") || "0");
  if (paise > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  return Number(paise);
}
