const integerFormatter = new Intl.NumberFormat("en-IN");

export function formatCurrency(value) {
  const match = String(value ?? "0").match(/^(-?)(\d+)(?:\.(\d+))?$/);
  if (!match) return "₹0.00";
  const fraction = (match[3] || "").padEnd(2, "0").slice(0, 2);
  const sign = match[1] && (BigInt(match[2]) !== 0n || BigInt(fraction) !== 0n) ? "-" : "";
  const whole = integerFormatter.format(BigInt(match[2]));
  return `₹${sign}${whole}.${fraction}`;
}
