const test = require("node:test");
const assert = require("node:assert/strict");
const { getRecentCalendarMonths } = require("../controllers/transactionController");

test("returns exactly twelve calendar months in descending order", () => {
  const months = getRecentCalendarMonths(2026, 12);

  assert.equal(months.length, 12);
  assert.deepEqual(months[0], { year: 2026, month: 12 });
  assert.deepEqual(months[11], { year: 2026, month: 1 });
  assert.deepEqual(
    months.map(({ year, month }) => `${year}-${String(month).padStart(2, "0")}`),
    ["2026-12", "2026-11", "2026-10", "2026-09", "2026-08", "2026-07",
      "2026-06", "2026-05", "2026-04", "2026-03", "2026-02", "2026-01"]
  );
});

test("crosses year boundaries when building the latest twelve months", () => {
  const months = getRecentCalendarMonths(2027, 1);

  assert.equal(months.length, 12);
  assert.deepEqual(months[0], { year: 2027, month: 1 });
  assert.deepEqual(months[1], { year: 2026, month: 12 });
  assert.deepEqual(months[11], { year: 2026, month: 2 });
});
