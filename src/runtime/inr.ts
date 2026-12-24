const indianUnits = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

/** A display label only. Fall back to the caller's full format for smaller values. */
export function compactINR(amount: number, currency: string): string | undefined {
  const value = Math.abs(amount);
  if (currency !== "INR" || !Number.isFinite(value) || value < 100_000) return;
  // Avoid rounding a near-crore balance to "100 L".
  const crore = value >= 9_999_500;
  const scaled = value / (crore ? 10_000_000 : 100_000);
  return (amount < 0 ? "-" : "") + "₹" + indianUnits.format(scaled) + (crore ? " Cr" : " L");
}
