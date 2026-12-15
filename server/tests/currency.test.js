const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeAmount, decimalFromCents, centsFromDecimal } = require("../utils/currency");

test("normalizes rupee inputs to exact two-decimal Decimal128 values", () => {
  assert.equal(normalizeAmount("0.1").string, "0.10");
  assert.equal(normalizeAmount("2000").decimal.toString(), "2000.00");
  assert.equal(normalizeAmount("12.34").decimal.toString(), "12.34");
});

test("rejects non-positive, over-precision, and malformed amounts", () => {
  for (const value of ["0", "-1", "1.234", "1e2", "12,000", "1234567890123456"]) {
    assert.throws(() => normalizeAmount(value));
  }
});

test("converts signed currency totals without floating-point arithmetic", () => {
  assert.equal(centsFromDecimal("2000.10") - centsFromDecimal("500.15"), 149995n);
  assert.equal(decimalFromCents(-149995n).toString(), "-1499.95");
});
