// The maths for Hours of Work. In the browser it is the global `Calc`; in Node it is a module (for tests).
const Calc = (() => {
  // Paid hours in one pay period. 52 paid weeks a year; days a week defaults to 5.
  const days = (dpw) => (dpw >= 1 && dpw <= 7 ? dpw : 5);
  const HOURS_IN = {
    hour: () => 1,
    day: (hpw, dpw) => hpw / days(dpw),
    week: (hpw) => hpw,
    month: (hpw) => (hpw * 52) / 12,
    year: (hpw) => hpw * 52,
  };

  const fmt = (n) => n.toLocaleString("en-US");
  const plural = (n, word) => `${fmt(n)} ${word}${n === 1 ? "" : "s"}`;

  function hourlyRate(pay, period, hoursPerWeek, daysPerWeek) {
    if (!(pay > 0) || !(hoursPerWeek > 0) || !(period in HOURS_IN)) return null;
    return pay / HOURS_IN[period](hoursPerWeek, daysPerWeek);
  }

  function hoursFor(price, rate) {
    if (!(price > 0) || !(rate > 0)) return null;
    return price / rate;
  }

  // The big number, as [number, unit] pairs: 61 h 20 min, 45 min, 2,080 h.
  function parts(hours) {
    const mins = Math.round(hours * 60);
    if (mins < 1) return [["<1", "min"]];
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return [[fmt(m), "min"]];
    if (h >= 100) return [[fmt(Math.round(hours)), "h"]];
    return m ? [[fmt(h), "h"], [fmt(m), "min"]] : [[fmt(h), "h"]];
  }

  // The same duration in words, for screen readers and the share text.
  function words(hours) {
    const mins = Math.round(hours * 60);
    if (mins < 1) return "less than a minute";
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return plural(m, "minute");
    if (h >= 100) return plural(Math.round(hours), "hour");
    return m ? `${plural(h, "hour")} ${plural(m, "minute")}` : plural(h, "hour");
  }

  // One sentence that puts the hours in workdays, weeks, months or years.
  function breakdown(hours, hoursPerWeek, daysPerWeek) {
    const dpw = days(daysPerWeek);
    const day = hoursPerWeek / dpw;
    const n = hours / day;
    if (n < 1) {
      const pct = n * 100;
      return `That's ${pct < 1 ? "less than 1" : Math.round(pct)}% of a workday.`;
    }
    if (n < dpw) {
      let d = Math.floor(n);
      let h = Math.round(hours - d * day);
      if (h >= day) [d, h] = [d + 1, 0];
      return `That's ${plural(d, "workday")}${h ? ` and ${plural(h, "hour")}` : ""}.`;
    }
    const weeks = n / dpw;
    if (weeks < 8) {
      let w = Math.floor(weeks);
      let d = Math.round(n - w * dpw);
      if (d >= dpw) [w, d] = [w + 1, 0];
      return `That's ${plural(w, "work week")}${d ? ` and ${plural(d, "workday")}` : ""}.`;
    }
    const months = (weeks * 12) / 52;
    if (months < 11.5) return `That's about ${plural(Math.round(months), "month")} of work.`;
    const years = months / 12;
    const y = years < 10 ? Math.round(years * 10) / 10 : Math.round(years);
    return `That's about ${plural(y, "year")} of work.`;
  }

  // How to draw the hours as squares. At most 12 rows; the number above always shows the full total.
  function grid(hours, hoursPerWeek, daysPerWeek) {
    const dpw = days(daysPerWeek);
    const day = hoursPerWeek / dpw;
    const scales = [
      // shortcut: a 7.5 h day draws rows of 8 squares; fine for a picture, the number above is exact.
      { unit: "hour", row: "workday", size: 1, perRow: Math.max(1, Math.round(day)), upTo: 10 * day },
      { unit: "workday", row: "work week", size: day, perRow: Math.round(dpw), upTo: 12 * dpw * day },
      { unit: "month of work", row: "year", size: (hoursPerWeek * 52) / 12, perRow: 12, upTo: 10 * 52 * hoursPerWeek },
      { unit: "year of work", row: "decade", size: 52 * hoursPerWeek, perRow: 10, upTo: Infinity },
    ];
    const s = scales.find((x) => hours <= x.upTo);
    const count = hours / s.size;
    const max = s.perRow * 12;
    return { unit: s.unit, row: s.row, perRow: s.perRow, count: Math.min(count, max), capped: count > max };
  }

  return { hourlyRate, hoursFor, parts, words, breakdown, grid };
})();

if (typeof module === "object") module.exports = Calc;
