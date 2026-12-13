// Records the demo video frame by frame: drives headless Edge over the DevTools protocol with virtual time,
// so every frame is 50 ms of page time however slow the 3D glass is to draw. Writes JPEG frames to <out>.
// Usage: node render/capture.mjs <page url> <out dir> [width] [height]
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [url, out, W = "1280", H = "720"] = process.argv.slice(2);
const FPS = 20, SECONDS = +(process.env.CAP_SECONDS || 44);
mkdirSync(out, { recursive: true });

const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const port = 9333;
// set CAP_EDGE_RUNNING=1 when Edge is already started with --remote-debugging-port=9333 (Node's spawn of Edge on Windows
// sometimes never opens the port); otherwise this starts it
const edge = process.env.CAP_EDGE_RUNNING ? { kill() {} } : spawn(EDGE, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${join(out, "..", "cap-profile")}`,
  "--hide-scrollbars", "--mute-audio", `--window-size=${W},${H}`, "about:blank"], { stdio: "ignore" });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 50 && !target; i++) {
  await sleep(300);
  try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === "page"); } catch {}
}
if (!target) { edge.kill(); throw new Error("Edge did not start"); }

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0; const waiting = new Map(), events = [];
ws.addEventListener("message", (m) => {
  const msg = JSON.parse(m.data);
  if (msg.id && waiting.has(msg.id)) { waiting.get(msg.id)(msg); waiting.delete(msg.id); }
  else if (msg.method) events.push(msg.method);
});
// every command gets 20 s; a hang becomes an error instead of a frozen run
const send = (method, params = {}) => new Promise((r, no) => {
  const i = ++id; waiting.set(i, r); ws.send(JSON.stringify({ id: i, method, params }));
  setTimeout(() => { if (waiting.delete(i)) no(new Error(`${method} timed out`)); }, 20000);
});
const js = (expression) => send("Runtime.evaluate", { expression, awaitPromise: true });
async function advance(ms) {
  events.length = 0;
  await send("Emulation.setVirtualTimePolicy", { policy: "advance", budget: ms });
  for (let i = 0; i < 2000 && !events.includes("Emulation.virtualTimeBudgetExpired"); i++) await sleep(5);
}

await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: +W, height: +H, deviceScaleFactor: 1, mobile: false });
await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });
await send("Page.navigate", { url });
await sleep(4000); // fonts, images, first glass frame
await send("Emulation.setVirtualTimePolicy", { policy: "pause" });

// the caption pill, the typing and the scrolling, all driven from here
await js(`(() => {
  const c = document.createElement('div'); c.id = '__cap';
  c.style.cssText = 'position:fixed;left:50%;bottom:36px;transform:translateX(-50%);z-index:99;padding:12px 22px;border-radius:999px;background:rgba(17,20,18,.88);color:#fff;font:600 22px "Mona Sans",sans-serif;letter-spacing:-.01em;opacity:0;transition:opacity .4s;white-space:nowrap';
  document.body.append(c);
  window.__say = (t) => { c.textContent = t; c.style.opacity = t ? 1 : 0; };
  window.__type = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
  // keep the page producing frames when the glass pauses offscreen, or screenshots wait for a frame that never comes
  (function tick() { requestAnimationFrame(tick); })();
  // the page never really scrolls (a real scroll hangs under paused virtual time): main and the footer slide instead
  window.__sy = 0;
  window.__scroll = (y) => { window.__sy = y; for (const el of document.querySelectorAll('main, footer')) el.style.transform = 'translateY(' + (-y) + 'px)'; };
  window.__y = (sel) => sel === 'top' ? 0 : document.querySelector(sel).getBoundingClientRect().top + window.__sy - 76;
})()`);

const ease = (k) => 1 - Math.pow(1 - k, 3);
const typing = (at, id, text, gap = 0.18) => [...text].map((_, i) => [at + i * gap, `__type('${id}', ${JSON.stringify(text.slice(0, i + 1))})`]);
const scrollTo = (at, sel, dur = 1.2) => ({ at, sel, dur });
const steps = [
  [0.4, "__say('What does it really cost?')"],
  [3.0, "__say('Your pay, once. It stays in your browser.')"],
  ...typing(3.4, "pay", "5000", 0.22),
  [8.6, "__say('Any price → hours of your life')"],
  ...typing(9.2, "price", "1199", 0.22),
  ...typing(10.6, "item", "New phone", 0.12),
  [15.0, "__say('Every bead is an hour')"],
  [21.0, "__say('')"],
  ...typing(22.4, "price", "4.50", 0.2),
  [22.3, "__type('item', '')"],
  ...typing(23.4, "item", "Coffee", 0.12),
  [26.0, "__say('Light and dark')"],
  [27.0, "document.getElementById('theme').click()"],
  [31.5, "__say('The maths, with your numbers')"],
  [35.5, "__type('pay', '6500')"],
  [38.5, "__say('Free. No sign-up.')"],
];
const scrolls = [scrollTo(15.2, "#hours"), scrollTo(21.0, "top"), scrollTo(32.0, "#how"), scrollTo(38.2, "footer", 1.6)];

let done = 0, scrollFrom = 0;
const active = [];
for (let f = 0; f < FPS * SECONDS; f++) {
  const t = f / FPS;
  while (done < steps.length && steps.sort((a, b) => a[0] - b[0])[done][0] <= t) await js(steps[done++][1]);
  for (const s of scrolls) if (!s.started && s.at <= t) { s.started = true; s.from = (await js("__sy")).result.result.value; s.to = (await js(`__y('${s.sel}')`)).result.result.value; active.push(s); console.log('scroll', s.sel, s.from, s.to); }
  for (const s of active) {
    const k = Math.min(1, (t - s.at) / s.dur);
    await js(`__scroll(${s.from + (s.to - s.from) * ease(k)})`);
  }
  await advance(1000 / FPS);
  const shot = await send("Page.captureScreenshot", { format: "jpeg", quality: 92 });
  writeFileSync(join(out, `f_${String(f).padStart(4, "0")}.jpg`), Buffer.from(shot.result.data, "base64"));
  if (f % 40 === 0) console.log(`frame ${f} / ${FPS * SECONDS}`);
}
ws.close(); edge.kill();
console.log("done");
