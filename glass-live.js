// The hero glass, rendered live: the same shader as render/glass.html (which made the still posters), lighter
// and slowly swaying. The still image stays underneath; the canvas fades in once it draws, and the page
// keeps the still when WebGL is missing, the GPU is too slow, motion is reduced, or the visitor pauses it.
(() => {
  const art = document.querySelector(".hero__art");
  const btn = document.getElementById("glassPause");
  if (!art || !btn || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = document.createElement("canvas");
  canvas.className = "hero__live";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!gl) return;
  const FS = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 R;      // full image size in px
uniform int SCENE;
uniform int DARK;
uniform float T;     // 1: a dark studio for the dark theme

float hash(vec3 p){ p = fract(p * 0.3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 3; i++) { s += a * noise(p); p = p * 2.03 + 1.7; a *= .5; } return s; }
float smin(float a, float b, float k){ float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
float capsule(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - r; }

// spheres: xyz centre, w radius
vec4 sph(int i){
  if (SCENE == 1) {
    if (i == 0) return vec4(-0.55, 0.35, 0.0, 0.62);
    if (i == 1) return vec4(0.75, 0.75, -0.3, 0.42);
    if (i == 2) return vec4(0.55, -0.75, 0.2, 0.5);
    return vec4(99., 99., 99., 0.);
  }
  if (i == 0) return vec4(0.0, 0.0, 0.0, 1.0);
  if (i == 1) return vec4(-1.72, 0.72, -0.35, 0.33);
  if (i == 2) return vec4(-2.08, -0.42, 0.1, 0.36);
  if (i == 3) return vec4(-1.42, -1.28, 0.2, 0.3);
  if (i == 4) return vec4(1.7, 0.92, -0.3, 0.3);
  if (i == 5) return vec4(2.12, -0.2, 0.15, 0.36);
  if (i == 6) return vec4(1.46, -1.22, 0.05, 0.32);
  if (i == 7) return vec4(-0.82, 1.42, -0.55, 0.27);
  if (i == 8) return vec4(0.9, 1.46, -0.6, 0.24);
  return vec4(99., 99., 99., 0.);
}
const int NS = 9;

// rods between spheres (indices)
ivec2 rod(int i){
  if (SCENE == 1) {
    if (i == 0) return ivec2(0, 1);
    if (i == 1) return ivec2(0, 2);
    return ivec2(-1);
  }
  if (i == 0) return ivec2(1, 2);
  if (i == 1) return ivec2(2, 3);
  if (i == 2) return ivec2(4, 5);
  if (i == 3) return ivec2(5, 6);
  if (i == 4) return ivec2(7, 1);
  if (i == 5) return ivec2(8, 4);
  if (i == 6) return ivec2(0, 2);
  if (i == 7) return ivec2(0, 5);
  return ivec2(-1);
}
const int NR = 8;

mat3 rotY(float a){ float c = cos(a), s = sin(a); return mat3(c, 0, -s, 0, 1, 0, s, 0, c); }
mat3 rotX(float a){ float c = cos(a), s = sin(a); return mat3(1, 0, 0, 0, c, s, 0, -s, c); }
mat3 M;

float map(vec3 p){
  p = M * p;
  float d = 1e9;
  for (int i = 0; i < NS; i++) { vec4 s = sph(i); if (s.w > 0.) d = min(d, length(p - s.xyz) - s.w); }
  for (int i = 0; i < NR; i++) {
    ivec2 r = rod(i); if (r.x < 0) continue;
    vec4 a = sph(r.x), b = sph(r.y);
    d = smin(d, capsule(p, a.xyz, b.xyz, 0.07), 0.15);
  }
  return d;
}
vec3 nor(vec3 p){ vec2 e = vec2(.0008, 0); return normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx))); }

// the nearest sphere to a point (for its milky core)
vec4 nearestSph(vec3 p){ p = M * p; vec4 best = vec4(0); float bd = 1e9; for (int i = 0; i < NS; i++) { vec4 s = sph(i); if (s.w <= 0.) continue; float d = length(p - s.xyz) - s.w; if (d < bd) { bd = d; best = s; } } return best; }

// a white studio: a darker floor and horizon, two tall strip lights and a top soft box. The glass bends these.
vec3 env(vec3 d){
  vec3 c = DARK == 1 ? vec3(.05, .07, .06) : vec3(1.);
  float sx = d.x / max(abs(d.z), .25), sy = d.y / max(abs(d.z), .25);
  c = mix(c, DARK == 1 ? vec3(.16, .30, .23) : vec3(.66, .80, .73), exp(-pow((sy + .08) * 4.5, 2.)) * .7);
  c = mix(c, DARK == 1 ? vec3(.03, .05, .04) : vec3(.40, .58, .49), smoothstep(-.15, -.8, d.y) * .75);
  float strip = smoothstep(-.3, .5, sy);
  c += 1.3 * smoothstep(.07, .0, abs(sx - .62)) * strip;
  c += 1.0 * smoothstep(.05, .0, abs(sx + .78)) * strip;
  c += 1.8 * smoothstep(.86, .97, dot(d, normalize(vec3(-.55, .75, .45))));
  c += .8 * smoothstep(.9, .985, dot(d, normalize(vec3(.75, .35, .55))));
  return c;
}

vec3 shade(vec3 ro, vec3 rd){
  float t = 0.; bool hit = false;
  // skip rays that miss the whole molecule
  vec3 oc = ro; float bb = dot(oc, rd), cc = dot(oc, oc) - 10.5; if (bb * bb - cc < 0.) return DARK == 1 ? vec3(11., 15., 13.) / 255. : vec3(1.);
  t = max(0., -bb - sqrt(bb * bb - cc));
  for (int i = 0; i < 90; i++) { float d = map(ro + rd * t); if (d < .0006) { hit = true; break; } t += d; if (t > 14.) break; }
  if (!hit) return DARK == 1 ? vec3(11., 15., 13.) / 255. : vec3(1.);
  vec3 p = ro + rd * t, n = nor(p);
  float F = .04 + .96 * pow(1. - max(dot(n, -rd), 0.), 4.);
  vec3 refl = env(reflect(rd, n));

  // into the glass
  vec3 rdi = refract(rd, n, 1. / 1.45);
  vec3 q = p - n * .002; float th = 0.;
  vec4 s = nearestSph(p);
  vec3 cloud = vec3(0); float dens = 0.;
  for (int i = 0; i < 26; i++) {
    float d = -map(q);
    float st = max(d, .045);
    // a milky, marbled core in each sphere
    vec3 lp = M * q - s.xyz;
    float rr = length(lp) / max(s.w, .01);
    float core = smoothstep(1., .15, rr);
    float f = fbm(lp / max(s.w, .01) * 2.2 + 3.1);
    float k = smoothstep(.48, .82, f) * core;
    float w = k * st * (s.w < .6 ? 2.6 : 1.1) / max(s.w, .3);
    vec3 cc = mix(vec3(.96, 1., .98), s.w > .6 ? vec3(.22, .45, .34) : vec3(.34, .58, .45), smoothstep(.55, .9, f));
    cloud += (1. - dens) * w * cc; dens += (1. - dens) * w;
    q += rdi * st; th += st;
    if (d < .0006 && i > 2) break;
  }
  vec3 n2 = -nor(q);
  vec3 rdo = refract(rdi, n2, 1.45);
  if (dot(rdo, rdo) < .01) rdo = reflect(rdi, n2);
  vec3 back = env(rdo);
  vec3 absorb = vec3(.55, .16, .42) * (s.w > .6 ? .72 : .45);
  vec3 trans = back * exp(-absorb * th);
  trans = mix(trans, cloud / max(dens, .001), clamp(dens, 0., .92));
  // glass reads darker just inside its rim, where the light runs the longest way through it
  trans *= mix(1., .84, smoothstep(.45, .95, 1. - max(dot(n, -rd), 0.)));
  vec3 col = mix(trans, refl, F);
  // hot highlights
  vec3 L1 = normalize(vec3(-.55, .75, .45)), L2 = normalize(vec3(.75, .35, .55));
  col += 1.3 * pow(max(dot(reflect(rd, n), L1), 0.), 120.) + .6 * pow(max(dot(reflect(rd, n), L2), 0.), 90.);
  // a thin bright rim
  col += .25 * smoothstep(.55, 1., 1. - max(dot(n, -rd), 0.));
  return col;
}

void main(){
  M = rotX(-.08 + .05 * sin(T * .21)) * rotY(.22 + .32 * sin(T * .13));
  vec2 f = gl_FragCoord.xy;
  vec3 acc = vec3(0);
  for (int j = 0; j < 1; j++) for (int i = 0; i < 1; i++) {
    vec2 uv = (f - .5 * R) / R.y;
    vec3 ro = vec3(0, 0, 6.);
    float k = SCENE == 1 ? .27 : .245;
    vec3 rd = normalize(vec3(uv * k * 2., -1.));
    acc += shade(ro, rd);
  }
  vec3 col = acc;
  // fine green speckles around the big sphere and a few white bubbles inside it
  if (SCENE == 0) {
    float cs = R.y / 70., px = R.y / 900.;
    vec2 uv = (f - .5 * R) / R.y;
    vec2 cell = floor(f / cs);
    float h = hash(vec3(cell, 3.)), h2 = hash(vec3(cell, 9.));
    vec2 c = (cell + .2 + .6 * vec2(hash(vec3(cell, 1.)), hash(vec3(cell, 2.)))) * cs;
    float r = length(uv) / .34;
    float d = length(f - c);
    float ring = smoothstep(.92, 1.04, r) * smoothstep(1.4, 1.06, r);
    float rad = (1. + 1.6 * h2) * px;
    if (h < .16 * ring) col = mix(col, vec3(.33, .6, .45), .85 * smoothstep(rad + px, rad - px, d));
    float inside = smoothstep(.92, .55, r);
    float rb = (1.2 + 3. * h2) * px;
    if (h < .05 * inside) col = mix(col, vec3(1.), .8 * smoothstep(rb + px, rb - px, d));
  }
  o = vec4(pow(clamp(col, 0., 1.), vec3(1.)), 1.);
}
`;
  const VS = "#version 300 es\nin vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }";
  const sh = (type, s) => { const o = gl.createShader(type); gl.shaderSource(o, s); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null; };
  const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return;
  const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uR = gl.getUniformLocation(pr, "R"), uT = gl.getUniformLocation(pr, "T"), uD = gl.getUniformLocation(pr, "DARK");
  gl.uniform1i(gl.getUniformLocation(pr, "SCENE"), 0);
  art.append(canvas);

  let scale = Math.min(window.devicePixelRatio || 1, 1.5) * (innerWidth < 640 ? 0.6 : 0.75); // drops on a slow GPU; lower on phones to save battery
  const size = () => {
    const w = Math.max(1, Math.round(art.clientWidth * scale)), h = Math.max(1, Math.round(art.clientHeight * scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); gl.uniform2f(uR, w, h); }
  };
  new ResizeObserver(size).observe(art);

  let visible = true, paused = false, raf = 0, last = 0, t = 0, slow = 0, shown = false;
  const dark = () => document.documentElement.dataset.theme === "dark";
  function frame(now) {
    raf = 0;
    if (!visible || paused || document.hidden) return;
    const dt = last ? Math.min(now - last, 100) : 16; last = now;
    t += dt / 1000;
    size();
    gl.uniform1f(uT, t); gl.uniform1i(uD, dark() ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!shown) { shown = true; requestAnimationFrame(() => canvas.classList.add("is-on")); btn.hidden = false; }
    // shortcut: frame time from rAF deltas; a GPU that can't keep ~25 fps steps down, then gives up and leaves the still
    if (dt > 40) slow++; else slow = Math.max(0, slow - 1);
    if (slow > 20) {
      slow = 0;
      if (scale > 0.45) scale *= 0.75;
      else { canvas.classList.remove("is-on"); btn.hidden = true; return; }
    }
    raf = requestAnimationFrame(frame);
  }
  const go = () => { if (!raf && visible && !paused && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; go(); }).observe(art);
  document.addEventListener("visibilitychange", go);
  new MutationObserver(() => { if (paused) { gl.uniform1i(uD, dark() ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); } })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  btn.addEventListener("click", () => {
    paused = !paused;
    btn.setAttribute("aria-pressed", String(paused));
    go();
  });
  go();
})();
