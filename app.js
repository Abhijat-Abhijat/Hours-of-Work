// Page logic for the Hours of Work calculator. The maths is in calc.js (global `Calc`).
(() => {
  const $ = (id) => document.getElementById(id);
  const el = {
    pay: $("pay"), cur: $("cur"), period: $("period"), hpw: $("hpw"), dpw: $("dpw"),
    price: $("price"), item: $("item"), sym: $("sym"), savedChip: $("savedChip"),
    empty: $("empty"), result: $("result"), for: $("cardFor"), big: $("big"), sub: $("sub"), rate: $("rate"),
    grid: $("grid"), legend: $("legend"), share: $("share"), copy: $("copy"), saveImg: $("saveImg"),
    toast: $("toast"), said: $("said"), shared: $("shared"), hint: $("hint"),
    detail: $("detail"), detailEmpty: $("detailEmpty"), detailSentence: $("detailSentence"),
    eqPay: $("eqPay"), eqHours: $("eqHours"), eqRate: $("eqRate"), eqNote: $("eqNote"),
  };
  const HINT = "Your pay stays in this browser. A shared link shows your hours, never your pay.";
  const KEY = "hours-of-work.pay";
  const num = (input) => parseFloat(input.value);

  // Every currency the browser knows, so it works in any country.
  const codes = Intl.supportedValuesOf
    ? Intl.supportedValuesOf("currency")
    : ["AUD", "BRL", "CAD", "CHF", "CNY", "EUR", "GBP", "INR", "JPY", "MXN", "USD"];
  el.cur.append(...codes.map((c) => new Option(c, c)));

  const EURO = "AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK".split(" ");
  const BY_REGION = {
    US: "USD", GB: "GBP", IN: "INR", CA: "CAD", AU: "AUD", NZ: "NZD", JP: "JPY", CN: "CNY", KR: "KRW",
    BR: "BRL", MX: "MXN", AR: "ARS", CL: "CLP", CO: "COP", PE: "PEN", CH: "CHF", SE: "SEK", NO: "NOK",
    DK: "DKK", PL: "PLN", CZ: "CZK", HU: "HUF", RO: "RON", UA: "UAH", TR: "TRY", IL: "ILS", AE: "AED",
    SA: "SAR", EG: "EGP", ZA: "ZAR", NG: "NGN", KE: "KES", PK: "PKR", BD: "BDT", SG: "SGD", MY: "MYR",
    ID: "IDR", PH: "PHP", TH: "THB", VN: "VND", HK: "HKD", TW: "TWD",
  };
  function guessCurrency() {
    try {
      const region = new Intl.Locale(navigator.language).maximize().region;
      return EURO.includes(region) ? "EUR" : BY_REGION[region] || "USD";
    } catch {
      return "USD";
    }
  }

  function symbol(cur) {
    try {
      return new Intl.NumberFormat(undefined, { style: "currency", currency: cur, currencyDisplay: "narrowSymbol" })
        .formatToParts(0).find((p) => p.type === "currency").value;
    } catch {
      return cur;
    }
  }
  const money = (n, cur) =>
    new Intl.NumberFormat(undefined, { style: "currency", currency: cur, minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n);

  const store = {
    get() {
      try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
    },
    set(v) {
      try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch { return false; } // storage blocked: the page still works, it just won't remember
    },
  };

  // Restore the pay saved on this device.
  const saved = store.get();
  if (saved.pay > 0) el.pay.value = saved.pay;
  if (saved.hpw > 0) el.hpw.value = saved.hpw;
  if (saved.dpw >= 1 && saved.dpw <= 7) el.dpw.value = saved.dpw;
  if (["hour", "day", "week", "month", "year"].includes(saved.period)) el.period.value = saved.period;
  el.cur.value = codes.includes(saved.cur) ? saved.cur : guessCurrency();
  if (!el.cur.value) el.cur.value = codes.includes("USD") ? "USD" : codes[0];
  el.savedChip.hidden = !(saved.pay > 0);

  // A shared link carries the item, the price, its currency and the sharer's hours (?item=..&price=..&cur=..&h=..),
  // never their pay. Older links without h still work: they show the price only. Older links used the hash.
  const params = new URLSearchParams(location.search.slice(1) || location.hash.slice(1));
  const shared = {
    item: (params.get("item") || "").slice(0, 60), price: Number(params.get("price")), cur: params.get("cur"),
    hours: Number(params.get("h")),
  };
  const fromFriend = shared.price > 0 && codes.includes(shared.cur);
  const friendHours = fromFriend && shared.hours > 0 && shared.hours < 1e7 ? shared.hours : 0;
  const what = fromFriend ? `${shared.item ? `“${shared.item}”` : "it"} (${money(shared.price, shared.cur)})` : "";
  if (fromFriend) {
    el.item.value = shared.item;
    if (!(saved.pay > 0)) el.cur.value = shared.cur; // no pay saved yet: they're likely in the same country
    if (el.cur.value === shared.cur) el.price.value = shared.price;
    el.shared.hidden = false;
  }
  // The banner over the calculator: the friend's hours, and once there are some, the visitor's own beside them.
  function sharedBanner(mine) {
    if (!fromFriend) return;
    const theirs = friendHours ? `Your friend works ${Calc.words(friendHours)} for ${what}.` : `Someone shared ${what}.`;
    let next;
    if (mine !== null) {
      next = friendHours
        ? `You'd work ${Calc.words(mine)}, ${mine > friendHours ? `${(mine / friendHours).toFixed(1)}× as long` : mine < friendHours ? `${(friendHours / mine).toFixed(1)}× less` : "exactly the same"}.`
        : `Here's how long you'd work for it.`;
    } else if (el.cur.value !== shared.cur) {
      // shortcut: no exchange rates, so we ask for the price in their currency; add a rates API if people ask.
      next = `Type its price in ${el.cur.value} to compare.`;
    } else next = "Add your pay to compare.";
    el.shared.textContent = `${theirs} ${next}`;
  }

  // The big number: each digit is a strip of 0-9 that rolls to its value, like an odometer.
  function setBig(parts) {
    const shape = parts.map(([n, u]) => n.replace(/\d/g, "0") + u).join("|");
    if (el.big.dataset.shape !== shape) {
      el.big.dataset.shape = shape;
      el.big.replaceChildren(...parts.flatMap(([n, u]) => {
        const nEl = document.createElement("span");
        nEl.className = "n";
        for (const ch of n) {
          if (/\d/.test(ch)) {
            const roll = document.createElement("span");
            roll.className = "roll";
            const strip = document.createElement("span");
            for (let d = 0; d < 10; d++) strip.append(Object.assign(document.createElement("span"), { textContent: d }));
            roll.append(strip);
            nEl.append(roll);
          } else nEl.append(ch);
        }
        return [nEl, Object.assign(document.createElement("span"), { className: "u", textContent: u })];
      }));
      void el.big.offsetHeight; // commit the zero position so the first roll animates
    }
    const digits = parts.map(([n]) => n).join("").replace(/\D/g, "");
    const strips = el.big.querySelectorAll(".roll > span");
    requestAnimationFrame(() => strips.forEach((strip, i) => { strip.style.transform = `translateY(-${digits[i]}em)`; }));
  }

  // The squares: kept between renders, so only new squares animate in as you type.
  function drawGrid(g) {
    el.grid.style.setProperty("--per-row", g.perRow);
    const full = Math.floor(g.count);
    const part = g.count - full;
    const want = full + (part > 0.01 || full === 0 ? 1 : 0);
    const cells = el.grid.children;
    while (cells.length > want) cells[cells.length - 1].remove();
    for (let k = cells.length; k < want; k++) {
      const c = document.createElement("i");
      c.style.setProperty("--k", k);
      el.grid.append(c);
    }
    for (const c of cells) c.style.removeProperty("--fill");
    if (want > full) cells[want - 1].style.setProperty("--fill", `${Math.max(2, Math.round(part * 100))}%`);
    el.legend.textContent = `Each square is one ${g.unit}. Each row is a ${g.row}.${g.capped ? " Only the first 12 rows are drawn." : ""}`;
  }

  // A number that counts from its old value to its new one when the pay changes (the formula below).
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function roll(node, to, fmt) {
    const from = Number(node.dataset.v);
    node.dataset.v = to;
    cancelAnimationFrame(node._raf);
    if (still || !(from > 0) || from === to) { node.textContent = fmt(to); return; }
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 600), e = 1 - Math.pow(1 - k, 4);
      node.textContent = fmt(from + (to - from) * e);
      if (k < 1) node._raf = requestAnimationFrame(step);
    };
    node._raf = requestAnimationFrame(step);
  }

  // The method section shows the visitor's own numbers once their pay is in.
  const PERIOD_WORD = { hour: "an hour", day: "a day", week: "a week", month: "a month", year: "a year" };
  function drawEquation(r) {
    if (!r) return;
    const pay = num(el.pay), cur = el.cur.value, hpw = num(el.hpw);
    const paid = pay / r;
    const h = paid.toLocaleString("en-US", { maximumFractionDigits: 1 });
    roll(el.eqPay, pay, (v) => money(v, cur));
    roll(el.eqHours, paid, (v) => `${v.toLocaleString("en-US", { maximumFractionDigits: 1 })} h`);
    roll(el.eqRate, r, (v) => `${money(v, cur)} an hour`);
    el.eqNote.textContent = `Your pay ${PERIOD_WORD[el.period.value]} at ${hpw.toLocaleString("en-US")} hours a week is ${h} paid hours. A year counts as 52 paid weeks.`;
  }

  const rate = () => Calc.hourlyRate(num(el.pay), el.period.value, num(el.hpw), num(el.dpw));

  let saidTimer;
  function render() {
    el.sym.textContent = symbol(el.cur.value);
    const r = rate();
    const hours = Calc.hoursFor(num(el.price), r);
    clearTimeout(saidTimer);
    el.share.disabled = el.copy.disabled = el.saveImg.disabled = hours === null;
    drawEquation(r);
    el.detail.hidden = el.detailEmpty.hidden = false;
    sharedBanner(hours);
    if (hours === null && friendHours) {
      el.result.hidden = false; el.empty.hidden = true; el.detail.hidden = true;
      el.for.textContent = `Your friend works`;
      setBig(Calc.parts(friendHours));
      el.sub.textContent = r ? `for ${shared.item || "this"}. Type its price in ${el.cur.value} to compare.` : `for ${shared.item || "this"}. Add your pay to compare.`;
      el.hint.textContent = r ? "Type the price in your currency to see your own hours." : "Fill in your pay to see your own hours.";
      return;
    }
    if (hours === null) {
      el.result.hidden = el.detail.hidden = true;
      el.empty.hidden = false;
      el.hint.textContent = r ? "Now type a price." : "Fill in your pay, then type a price.";
      el.said.textContent = "";
      return;
    }
    el.hint.textContent = HINT;
    el.result.hidden = false;
    el.empty.hidden = el.detailEmpty.hidden = true;
    const item = el.item.value.trim();
    el.for.textContent = item ? `${item} costs you` : "It costs you";
    setBig(Calc.parts(hours));
    el.sub.textContent = `of work. ${Calc.breakdown(hours, num(el.hpw), num(el.dpw))}`;
    el.detailSentence.textContent = `${item || "It"} costs you ${Calc.words(hours)} of work. ${Calc.breakdown(hours, num(el.hpw), num(el.dpw))}`;
    el.rate.textContent = `Your hour of work is worth ${money(r, el.cur.value)}.`;
    drawGrid(Calc.grid(hours, num(el.hpw), num(el.dpw)));
    // Screen readers hear the result once typing pauses, not on every key.
    saidTimer = setTimeout(() => { el.said.textContent = `${item || "It"} costs you ${Calc.words(hours)} of work.`; }, 600);
  }

  function save() {
    if (rate() && store.set({ pay: num(el.pay), cur: el.cur.value, period: el.period.value, hpw: num(el.hpw), dpw: num(el.dpw) || undefined })) {
      el.savedChip.hidden = false;
    }
  }

  function shareData() {
    const item = el.item.value.trim();
    const q = new URLSearchParams(item ? { item } : {});
    q.set("price", num(el.price));
    q.set("cur", el.cur.value);
    const hours = Calc.hoursFor(num(el.price), rate());
    q.set("h", Math.round(hours * 1000) / 1000); // your hours, never your pay
    return {
      text: `${item || "This"} costs me ${Calc.words(hours)} of work. How long would you work for it?`,
      url: `${location.origin === "null" ? location.href.split(/[?#]/)[0] : location.origin + location.pathname}?${q}`,
    };
  }

  let toastTimer;
  function flash(msg) {
    el.toast.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.toast.textContent = ""; }, 5000);
  }

  if (navigator.share) {
    el.share.hidden = false;
    el.share.addEventListener("click", () => navigator.share(shareData()).catch(() => {})); // closing the share sheet rejects; nothing to do
  }
  el.copy.addEventListener("click", async () => {
    const { text, url } = shareData();
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      flash("Copied. Paste it anywhere.");
    } catch {
      history.replaceState(null, "", url);
      flash("Your browser blocked copying. The link is in the address bar now.");
    }
  });

  // A picture of the result over the glass, 1080x1350 (a phone post), for sharing anywhere.
  const loadImg = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  async function resultImage() {
    const hours = Calc.hoursFor(num(el.price), rate());
    const item = el.item.value.trim();
    const dark = document.documentElement.dataset.theme === "dark";
    const W = 1080, H = 1350, c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d");
    // wait for the display font, but never more than 1.5 s: a card in a fallback font beats no card
    await Promise.race([
      Promise.all([document.fonts.load('500 160px "Mona Sans"'), document.fonts.load('600 44px "Mona Sans"')]).catch(() => {}),
      new Promise((r) => setTimeout(r, 1500)),
    ]);
    const glass = await loadImg(dark ? "img/glass-hero-dark.webp" : "img/glass-hero.webp");
    g.fillStyle = dark ? "#0b0f0d" : "#ffffff"; g.fillRect(0, 0, W, H);
    const sh = 1260, sw = (W / 1040) * sh;          // the glass, cropped to the big sphere, 1040 px tall
    g.drawImage(glass, (2400 - sw) / 2, 0, sw, sh, 0, 60, W, 1040);
    g.textAlign = "center";
    if ("fontStretch" in g) g.fontStretch = "expanded";
    g.shadowColor = dark ? "rgba(0,0,0,.6)" : "rgba(14,58,38,.5)"; g.shadowBlur = 36;
    g.fillStyle = "#ffffff";
    g.font = '600 44px "Mona Sans", system-ui, sans-serif';
    g.fillText(item ? `${item} costs me` : "This costs me", W / 2, 470);
    const big = Calc.parts(hours).map(([n, u]) => n + u).join(" ");
    let size = 170;
    do { g.font = `500 ${size}px "Mona Sans", system-ui, sans-serif`; size -= 8; } while (g.measureText(big).width > W - 120 && size > 60);
    g.fillText(big, W / 2, 640);
    g.font = '600 40px "Mona Sans", system-ui, sans-serif';
    g.fillText(`of work. ${Calc.breakdown(hours, num(el.hpw), num(el.dpw))}`.slice(0, 48), W / 2, 720);
    g.shadowBlur = 0;
    g.fillStyle = dark ? "#eef3f0" : "#111412";
    g.font = '500 52px "Mona Sans", system-ui, sans-serif';
    g.fillText("How long would you work for it?", W / 2, 1200);
    g.fillStyle = dark ? "#9aa6a0" : "#5d6661";
    g.font = '500 32px "Mona Sans", system-ui, sans-serif';
    g.fillText("Hours of Work", W / 2, 1270);
    return new Promise((ok) => c.toBlob(ok, "image/png"));
  }
  el.saveImg.addEventListener("click", async () => {
    try {
      const blob = await resultImage();
      const file = new File([blob], "hours-of-work.png", { type: "image/png" });
      const { text, url } = shareData();
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], text: `${text} ${url}` }).catch(() => {}); // closing the sheet rejects
      } else {
        const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: file.name });
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        flash("Image saved. Post it with your link.");
      }
    } catch {
      flash("The image couldn't be made in this browser. Copy the result instead.");
    }
  });

  for (const input of [el.pay, el.cur, el.period, el.hpw, el.dpw]) input.addEventListener("input", () => { save(); render(); });
  for (const input of [el.price, el.item]) input.addEventListener("input", render);

  // Light or dark: the head script set it from the saved choice or the system; the button flips and saves it.
  const themeBtn = document.getElementById("theme");
  const label = () => { themeBtn.setAttribute("aria-label", document.documentElement.dataset.theme === "dark" ? "Switch to light theme" : "Switch to dark theme"); };
  themeBtn.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("hours-of-work.theme", next); } catch { /* not saved: the choice lasts this visit */ }
    label();
  });
  label();

  render();
})();
