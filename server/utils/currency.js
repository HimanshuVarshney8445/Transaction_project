const mongoose = require("mongoose");

const normalizeAmount = (value) => {
  const input = String(value ?? "").trim();
  if (!/^\d{1,15}(?:\.\d{1,2})?$/.test(input)) {
    throw new Error("Amount must be a positive value with at most two decimal places");
  }

  const [whole, fraction = ""] = input.split(".");
  const cents = BigInt(whole) * 100n + BigInt((fraction + "00").slice(0, 2));
  if (cents <= 0n) {
    throw new Error("Amount must be greater than zero");
  }

  const normalized = `${BigInt(whole)}.${(fraction + "00").slice(0, 2)}`;
  return {
    decimal: mongoose.Types.Decimal128.fromString(normalized),
    string: normalized,
  };
};

const decimalFromCents = (cents) => {
  const negative = cents < 0n;
  const absolute = negative ? -cents : cents;
  const whole = absolute / 100n;
  const fraction = String(absolute % 100n).padStart(2, "0");
  return mongoose.Types.Decimal128.fromString(`${negative ? "-" : ""}${whole}.${fraction}`);
};

const centsFromDecimal = (value) => {
  const input = String(value);
  const match = input.match(/^(-?)(\d+)(?:\.(\d{1,2}))?$/);
  if (!match) throw new Error(`Invalid currency value from database: ${input}`);
  const cents = BigInt(match[2]) * 100n + BigInt((match[3] || "").padEnd(2, "0"));
  return match[1] ? -cents : cents;
};

module.exports = { normalizeAmount, decimalFromCents, centsFromDecimal };
