// Run with: node --test
const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("./calc.js");

test("hourly rate for each pay period at 40 h a week", () => {
  assert.equal(C.hourlyRate(20, "hour", 40), 20);
  assert.equal(C.hourlyRate(160, "day", 40), 20);
  assert.equal(C.hourlyRate(800, "week", 40), 20);
  assert.equal(C.hourlyRate(41600, "year", 40), 20);
  assert.ok(Math.abs(C.hourlyRate(41600 / 12, "month", 40) - 20) < 1e-9);
});

test("bad input gives null, not NaN or Infinity", () => {
  assert.equal(C.hourlyRate(0, "month", 40), null);
  assert.equal(C.hourlyRate(NaN, "month", 40), null);
  assert.equal(C.hourlyRate(5000, "month", 0), null);
  assert.equal(C.hourlyRate(5000, "fortnight", 40), null);
  assert.equal(C.hoursFor(0, 20), null);
  assert.equal(C.hoursFor(NaN, 20), null);
  assert.equal(C.hoursFor(100, null), null);
});

test("big number parts", () => {
  assert.deepEqual(C.parts(61 + 20 / 60), [["61", "h"], ["20", "min"]]);
  assert.deepEqual(C.parts(8), [["8", "h"]]);
  assert.deepEqual(C.parts(0.75), [["45", "min"]]);
  assert.deepEqual(C.parts(0.001), [["<1", "min"]]);
  assert.deepEqual(C.parts(2080.4), [["2,080", "h"]]);
  assert.deepEqual(C.parts(59.999), [["60", "h"]]); // 59 h 60 min rounds up, never shows "60 min"
});

test("words", () => {
  assert.equal(C.words(1), "1 hour");
  assert.equal(C.words(61 + 20 / 60), "61 hours 20 minutes");
  assert.equal(C.words(1 / 60), "1 minute");
  assert.equal(C.words(0), "less than a minute");
  assert.equal(C.words(2080), "2,080 hours");
});

test("breakdown picks the right unit at 40 h a week", () => {
  assert.equal(C.breakdown(2, 40), "That's 25% of a workday.");
  assert.equal(C.breakdown(0.01, 40), "That's less than 1% of a workday.");
  assert.equal(C.breakdown(8, 40), "That's 1 workday.");
  assert.equal(C.breakdown(21, 40), "That's 2 workdays and 5 hours.");
  assert.equal(C.breakdown(15.6, 40), "That's 2 workdays."); // 1 day 7.6 h rounds up to a whole day
  assert.equal(C.breakdown(61 + 1 / 3, 40), "That's 1 work week and 3 workdays.");
  assert.equal(C.breakdown(80, 40), "That's 2 work weeks.");
  assert.equal(C.breakdown(40 * 26, 40), "That's about 6 months of work.");
  assert.equal(C.breakdown(2080, 40), "That's about 1 year of work.");
  assert.equal(C.breakdown(2080 * 2.44, 40), "That's about 2.4 years of work.");
  assert.equal(C.breakdown(2080 * 31, 40), "That's about 31 years of work.");
});

test("grid scale and cap", () => {
  const g1 = C.grid(61, 40);
  assert.deepEqual([g1.unit, g1.perRow, g1.count, g1.capped], ["hour", 8, 61, false]);
  const g2 = C.grid(160, 40); // 20 workdays
  assert.deepEqual([g2.unit, g2.perRow, g2.count], ["workday", 5, 20]);
  const g3 = C.grid(2080 * 3, 40); // 3 years in months
  assert.equal(g3.unit, "month of work");
  assert.ok(Math.abs(g3.count - 36) < 1e-9);
  const g4 = C.grid(2080 * 500, 40); // 500 years: drawn as 120, flagged capped
  assert.deepEqual([g4.unit, g4.count, g4.capped], ["year of work", 120, true]);
  assert.equal(C.grid(1, 2).perRow, 1); // tiny week never gives 0 columns
});

test("days a week changes the day rate and the breakdown, default 5", () => {
  assert.equal(C.hourlyRate(200, "day", 40, 4), 20); // 4 days of 10 hours
  assert.equal(C.hourlyRate(160, "day", 40), 20); // no days given: 5
  assert.equal(C.hourlyRate(160, "day", 40, 0), 20); // out of range: 5
  assert.equal(C.hourlyRate(800, "week", 40, 4), 20); // weekly pay doesn't care
  assert.equal(C.breakdown(20, 40, 4), "That's 2 workdays."); // 10-hour days
  assert.equal(C.breakdown(60, 40, 4), "That's 1 work week and 2 workdays.");
  assert.equal(C.grid(150, 40, 4).perRow, 4); // 15 days: drawn as days, rows of 4
  assert.equal(C.grid(30, 40, 4).perRow, 10);
});
