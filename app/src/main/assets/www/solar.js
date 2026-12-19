/* World Map — solar system (Three.js): top-down orrery, tap a planet to fly in, drag/pinch to explore its surface. Exposes window.Solar */
(function () {
'use strict';
const TAU = Math.PI * 2;

/* ---------------- planet table (sizes/orbits are artistic, not to scale) ----------------
   r: drawn radius · a: orbit radius · tilt: axial tilt shown on screen (deg) · spin: rad/s (negative = retrograde) */
const BODIES = [
  { id: 'mercury', en: 'Mercury', bn: 'বুধ', r: 0.7, a: 5.2, ph: 0.6, spin: 0.3, tilt: 0 },
  { id: 'venus', en: 'Venus', bn: 'শুক্র', r: 1.15, a: 7.2, ph: 2.5, spin: -0.12, tilt: 2.6 },
  { id: 'earth', en: 'Earth', bn: 'পৃথিবী', r: 1.3, a: 9.3, ph: 4.2, spin: 0.4, tilt: 23.4 },
  { id: 'mars', en: 'Mars', bn: 'মঙ্গল', r: 0.95, a: 11.5, ph: 1.3, spin: 0.38, tilt: 25.2 },
  { id: 'jupiter', en: 'Jupiter', bn: 'বৃহস্পতি', r: 2.6, a: 15.6, ph: 5.3, spin: 0.7, tilt: 3.1 },
  { id: 'saturn', en: 'Saturn', bn: 'শনি', r: 2.1, a: 20.4, ph: 3.0, spin: 0.65, tilt: 22, rings: true, tx: -1.0 },
  { id: 'uranus', en: 'Uranus', bn: 'ইউরেনাস', r: 1.55, a: 24.2, ph: 0.2, spin: -0.4, tilt: 97.8 },
  { id: 'neptune', en: 'Neptune', bn: 'নেপচুন', r: 1.5, a: 27.6, ph: 2.0, spin: 0.45, tilt: 28.3 },
  { id: 'pluto', en: 'Pluto', bn: 'প্লুটো', r: 0.7, a: 30.6, ph: 3.7, spin: -0.25, tilt: 20 },
];
const SUN = { id: 'sun', en: 'Sun', bn: 'সূর্য', r: 2.9, spin: 0.05, tilt: 0 };
const MOON = { id: 'moon', en: 'Moon', bn: 'চাঁদ', r: 0.38, spin: 0.04, tilt: 0 };
const OUTER = 33.6;
const FOV = 50;
const TEX_DIR = 'img/planets/';
const DIM = { sun: 0xffffff, saturn: 0xc4c4c4, venus: 0xd2d2d2, jupiter: 0xdcdcdc };

/* ---------------- procedural noise textures ---------------- */
function hash(x, y, s) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function pn(x, y, px, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const x0 = ((xi % px) + px) % px, x1 = (((xi + 1) % px) + px) % px;
  const a = hash(x0, yi, s), b = hash(x1, yi, s), c = hash(x0, yi + 1, s), d = hash(x1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(u, v, per, s, oct) {
  oct = oct || 5; let a = 0, amp = 0.5, f = 1, tot = 0;
  for (let o = 0; o < oct; o++) { a += amp * pn(u * per * f, v * per * f * 0.5, per * f, s + o * 17); tot += amp; amp *= 0.5; f *= 2; }
  return a / tot;
}
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const mix3 = (A, B, t) => [mix(A[0], B[0], t), mix(A[1], B[1], t), mix(A[2], B[2], t)];

function paint(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const im = g.createImageData(w, h); const d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = fn(x / w, y / h); const i = (y * w + x) * 4; d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = p.length > 3 ? p[3] : 255; }
  g.putImageData(im, 0, 0); return c;
}
function craters(c, n, seed) {
  const g = c.getContext('2d'); let s = seed;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < n; i++) {
    const x = rnd() * c.width, y = rnd() * c.height, r = 1.5 + Math.pow(rnd(), 2.2) * c.width * 0.045;
    const gr = g.createRadialGradient(x, y, r * 0.2, x, y, r);
    gr.addColorStop(0, 'rgba(0,0,0,0.22)'); gr.addColorStop(0.8, 'rgba(0,0,0,0.12)'); gr.addColorStop(0.92, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  return c;
}
const TEX = {
  sun: () => paint(256, 128, (u, v) => { const n = fbm(u, v, 8, 3, 5), m = fbm(u, v, 3, 9, 3); const t = Math.min(1, n * 1.25 + m * 0.3); const c = mix3([255, 90, 10], [255, 236, 130], t); return c; }),
  mercury: () => craters(paint(256, 128, (u, v) => { const n = fbm(u, v, 6, 5, 5); const k = 0.38 + n * 0.5; return [k * 190, k * 180, k * 170]; }), 70, 11),
  venus: () => paint(256, 128, (u, v) => { const w = fbm(u + fbm(u, v, 4, 21, 3) * 0.12, v, 5, 7, 5); const c = mix3([205, 160, 96], [244, 222, 168], smooth(0.2, 0.8, w)); return c; }),
  mars: () => paint(256, 128, (u, v) => {
    const n = fbm(u, v, 6, 13, 5), d = fbm(u, v, 3, 40, 4); let c = mix3([176, 82, 46], [214, 128, 78], n);
    c = mix3(c, [96, 52, 36], smooth(0.52, 0.72, d) * 0.7);
    const pol = Math.max(smooth(0.09, 0.02, v), smooth(0.91, 0.98, v)); return mix3(c, [244, 246, 250], pol);
  }),
  jupiter: () => {
    const pal = [[238, 224, 200], [206, 166, 124], [244, 232, 210], [186, 126, 88], [232, 214, 184], [172, 118, 84], [240, 226, 200], [200, 150, 108], [226, 204, 172], [180, 130, 96]];
    return paint(512, 256, (u, v) => {
      const vv = Math.min(0.9999, Math.max(0, v + (fbm(u, v, 7, 31, 5) - 0.5) * 0.06)); const f = vv * pal.length; const i = Math.floor(f) % pal.length, j = (i + 1) % pal.length, t = smooth(0.25, 0.75, f - Math.floor(f));
      let c = mix3(pal[i], pal[j], t); const dx = (u - 0.35) / 0.07, dy = (v - 0.64) / 0.035; const sp = Math.exp(-(dx * dx + dy * dy)); c = mix3(c, [196, 84, 58], Math.min(1, sp * 1.2)); return c;
    });
  },
  saturn: () => {
    const pal = [[236, 214, 168], [220, 192, 142], [240, 222, 180], [208, 180, 130], [232, 208, 160], [214, 188, 138]];
    return paint(512, 256, (u, v) => { const vv = Math.min(0.9999, Math.max(0, v + (fbm(u, v, 5, 5, 3) - 0.5) * 0.02)); const f = vv * pal.length * 1.5; const i = Math.floor(f) % pal.length, j = (i + 1) % pal.length; return mix3(pal[i], pal[j], smooth(0.2, 0.8, f - Math.floor(f))); });
  },
  uranus: () => paint(256, 128, (u, v) => { const b = 0.5 + 0.5 * Math.sin(v * 38 + fbm(u, v, 4, 3, 3) * 2); return mix3([150, 214, 222], [176, 232, 236], b * 0.6 + 0.2); }),
  neptune: () => paint(256, 128, (u, v) => {
    const b = 0.5 + 0.5 * Math.sin(v * 30 + fbm(u, v, 5, 7, 3) * 3); let c = mix3([34, 70, 196], [64, 112, 232], b); const w = smooth(0.66, 0.82, fbm(u, v, 9, 61, 4)); return mix3(c, [200, 220, 255], w * 0.5);
  }),
  moon: () => craters(paint(128, 64, (u, v) => { const n = fbm(u, v, 6, 77, 4); const k = 0.42 + n * 0.5; return [k * 205, k * 203, k * 200]; }), 40, 5),
  clouds: () => paint(512, 256, (u, v) => { const n = fbm(u, v, 7, 101, 6), lat = Math.abs(v - 0.5) * 2; const a = smooth(0.5, 0.78, n) * (0.95 - lat * 0.25); return [255, 255, 255, Math.round(a * 255)]; }),
};
function glowTexture(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return c;
}

/* ---------------- state ---------------- */
let T = null; // THREE
let renderer, scene, camera, canvas, root, labelsEl, infoEl, ringEl, chipsEl;
let on = false, raf = 0, last = 0, timeScale = 1, simT = 0, introT = 0;
let bodies = [], sun = null, earth = null, moonB = null, geoms = [], mats = [], texs = [], orbitMats = [], glows = [];
let lang = 'en', opts = null, diving = null, docked = false, ps = 1.3;
let onResize = null, vw = null, wheelH = null;
const cam = { zoom: 1, cx: 0, cz: 0 };
const ptrs = new Map(); let pinch = null, tapC = null, ptrH = null;
const v3 = () => new T.Vector3();
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

function texOf(canvasEl, srgb) { const t = new T.CanvasTexture(canvasEl); if (srgb !== false) t.encoding = T.sRGBEncoding; t.anisotropy = 4; texs.push(t); return t; }
function mat(m) { mats.push(m); return m; }
function geo(g) { geoms.push(g); return g; }
function loadTex(url, srgb) {
  return new Promise((res) => {
    if (!url) { res(null); return; }
    const to = setTimeout(() => res(null), 12000);
    new T.TextureLoader().load(url, (t) => { clearTimeout(to); if (!on && !renderer) { t.dispose(); res(null); return; } if (srgb !== false) t.encoding = T.sRGBEncoding; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); texs.push(t); res(t); }, undefined, () => { clearTimeout(to); res(null); });
  });
}
const PD = (id) => (window.Planets && window.Planets.DATA && window.Planets.DATA[id]) || {};

function size() { return { w: root.clientWidth || window.innerWidth, h: root.clientHeight || window.innerHeight }; }
function fitCamera() {
  const { w, h } = size(); const asp = w / h;
  renderer.setSize(w, h, false); camera.aspect = asp; camera.updateProjectionMatrix();
  const th = Math.tan(FOV * Math.PI / 360);
  // top-down: the whole system (OUTER) must fit the shorter side; landscape leaves room for the title / chips
  let D = OUTER * 1.06 / (th * Math.min(1, asp)); if (asp > 1.15) D *= 1.3;
  const pxPerUnit = (h / 2) / (D * th);
  ps = clamp(9.5 / (1.3 * pxPerUnit), 1, 1.7); // small phones get proportionally bigger planets
  camera.userData = { D, th };
  const mr = 2.35 * ps; // moon orbit
  for (const b of bodies) { b.R = b.def.r * ps; b.group.scale.setScalar(ps); }
  if (moonB) { moonB.R = MOON.r * ps; moonB.mr = mr; }
  if (sun) sun.R = SUN.r;
}
function makeStars() {
  const grp = new T.Group();
  const dot = new T.CanvasTexture(glowTexture([[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,.9)'], [0.6, 'rgba(255,255,255,.18)'], [1, 'rgba(255,255,255,0)']])); texs.push(dot);
  const make = (n, sizePx, milky) => {
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      let x, y, z;
      do { x = Math.random() * 2 - 1; y = Math.random() * 2 - 1; z = Math.random() * 2 - 1; } while (x * x + y * y + z * z > 1 || x * x + y * y + z * z < 0.05);
      if (milky) { const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l; const k = (Math.random() + Math.random() + Math.random() - 1.5) * 0.28; const nx = 0.34, ny = 0.82, nz = 0.46; const d = x * nx + y * ny + z * nz; x -= (d - k) * nx; y -= (d - k) * ny; z -= (d - k) * nz; const l2 = Math.hypot(x, y, z); x /= l2; y /= l2; z /= l2; }
      const r = 900 / Math.hypot(x, y, z); pos[i * 3] = x * r; pos[i * 3 + 1] = y * r; pos[i * 3 + 2] = z * r;
      const t = Math.random(), b = 0.55 + Math.random() * 0.45; const c = t < 0.15 ? [0.7, 0.8, 1] : t < 0.3 ? [1, 0.88, 0.7] : [1, 1, 1];
      col[i * 3] = c[0] * b; col[i * 3 + 1] = c[1] * b; col[i * 3 + 2] = c[2] * b;
    }
    const g = geo(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
    const m = mat(new T.PointsMaterial({ size: sizePx, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: false }));
    const p = new T.Points(g, m); p.renderOrder = -20; p.frustumCulled = false; return p;
  };
  grp.add(make(1600, 2.6, false), make(5200, 1.5, true), make(900, 1.2, true));
  // soft nebula colour washes
  [[-300, 180, -800, '120,90,255', 900], [500, -250, -700, '40,170,230', 800], [-100, -400, 600, '255,110,160', 700]].forEach(([x, y, z, rgb, s]) => {
    const t = new T.CanvasTexture(glowTexture([[0, `rgba(${rgb},.16)`], [0.5, `rgba(${rgb},.05)`], [1, `rgba(${rgb},0)`]])); texs.push(t);
    const sp = new T.Sprite(mat(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })));
    sp.position.set(x, y, z); sp.scale.set(s, s, 1); sp.renderOrder = -30; grp.add(sp);
  });
  return grp;
}

const ATM_V = 'varying vec3 vN; varying vec3 vP; void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 wp = modelMatrix * vec4(position,1.0); vP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }';
const ATM_F = 'varying vec3 vN; varying vec3 vP; uniform vec3 uCol; uniform float uPow; uniform float uAmt; void main(){ vec3 vd = normalize(cameraPosition - vP); float d = clamp(-dot(vN, vd), 0.0, 1.0); float sunl = clamp(dot(vN, normalize(-vP)) * 0.9 + 0.55, 0.0, 1.0); float i = pow(d, uPow) * uAmt * sunl; gl_FragColor = vec4(uCol, i); }';
function atmosphere(r, col, pow, amt, scale) {
  const m = mat(new T.ShaderMaterial({ vertexShader: ATM_V, fragmentShader: ATM_F, uniforms: { uCol: { value: new T.Color(col) }, uPow: { value: pow }, uAmt: { value: amt } }, side: T.BackSide, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
  return new T.Mesh(geo(new T.SphereGeometry(r * scale, 64, 48)), m);
}

/* ---------------- building the scene ---------------- */
function makeBody(def, seg, material) {
  const group = new T.Group(), roll = new T.Group(), tilt = new T.Group(); group.add(roll); roll.add(tilt);
  const mesh = new T.Mesh(geo(new T.SphereGeometry(def.r, seg, Math.round(seg * 0.75))), material); tilt.add(mesh);
  const baseX = def.tx != null ? def.tx : -Math.PI / 2; tilt.rotation.x = baseX; roll.rotation.y = (def.tilt || 0) * Math.PI / 180;
  return { def, group, roll, tilt, mesh, baseX, R: def.r, mat: material, pos: group.position, ang: 0 };
}
function pmat(id, extra) {
  const d = PD(id); const col = new T.Color(d.col || '#8a8a8a').multiplyScalar(0.8);
  return mat(new T.MeshPhongMaterial(Object.assign({ color: col, shininess: 5, specular: new T.Color(0x151515) }, extra || {})));
}
function ringTexFallback() {
  const rc = document.createElement('canvas'); rc.width = 512; rc.height = 4; const g = rc.getContext('2d');
  for (let x = 0; x < 512; x++) { const t = x / 512; let a = 0.85 * smooth(0, 0.04, t) * smooth(1, 0.94, t); a *= 0.55 + 0.45 * Math.sin(t * 90) * Math.sin(t * 23 + 1); if (t > 0.5 && t < 0.56) a *= 0.08; const k = 200 + 40 * Math.sin(t * 60); g.fillStyle = `rgba(${k},${k - 22},${k - 62},${Math.max(0, a)})`; g.fillRect(x, 0, 1, 4); }
  return rc;
}
function build(earthTex, specTex) {
  scene = new T.Scene(); scene.add(makeStars());
  scene.add(new T.AmbientLight(0x8da4c8, 0.46));
  const light = new T.PointLight(0xfff3e2, 1.25, 0, 0); light.position.set(0, 26, 0); scene.add(light);
  // Sun
  const sm = mat(new T.MeshBasicMaterial({ color: 0xffffff, map: texOf(TEX.sun()) }));
  sun = makeBody(SUN, 64, sm); scene.add(sun.group);
  const gl = (stops, s) => { const sp = new T.Sprite(mat(new T.SpriteMaterial({ map: texOf(glowTexture(stops)), transparent: true, blending: T.AdditiveBlending, depthWrite: false }))); sp.scale.set(s, s, 1); sp.userData.s = s; scene.add(sp); glows.push(sp); return sp; };
  gl([[0, 'rgba(255,245,200,.95)'], [0.3, 'rgba(255,200,90,.6)'], [0.6, 'rgba(255,120,30,.16)'], [1, 'rgba(255,80,0,0)']], 11.5);
  gl([[0, 'rgba(255,170,70,.22)'], [0.4, 'rgba(255,110,30,.06)'], [1, 'rgba(255,80,0,0)']], 26);
  // planets
  bodies = []; orbitMats = [];
  for (const def of BODIES) {
    let m;
    if (def.id === 'earth') m = earthTex ? mat(new T.MeshPhongMaterial({ map: earthTex, specularMap: specTex || null, specular: new T.Color(0x0d1620), shininess: 24 })) : pmat('earth');
    else m = pmat(def.id, def.id === 'jupiter' || def.id === 'saturn' || def.id === 'uranus' || def.id === 'neptune' ? { shininess: 2 } : null);
    const b = makeBody(def, def.id === 'earth' ? 128 : 96, m); scene.add(b.group);
    if (def.id === 'earth') {
      const cl = new T.Mesh(geo(new T.SphereGeometry(def.r * 1.012, 96, 64)), mat(new T.MeshLambertMaterial({ map: texOf(TEX.clouds()), transparent: true, opacity: 0.72, depthWrite: false })));
      b.tilt.add(cl); b.clouds = cl;
      b.group.add(atmosphere(def.r, 0x5fb2ff, 2.4, 1.5, 1.16)); b.group.add(atmosphere(def.r, 0x2a78ff, 5.0, 1.0, 1.32));
    }
    if (def.id === 'venus') b.group.add(atmosphere(def.r, 0xffd9a0, 3.0, 0.8, 1.1));
    if (def.id === 'neptune' || def.id === 'uranus') b.group.add(atmosphere(def.r, def.id === 'uranus' ? 0x9be8ef : 0x4a7bff, 3.2, 0.8, 1.1));
    if (def.id === 'mars') b.group.add(atmosphere(def.r, 0xff9c6a, 4.2, 0.45, 1.07));
    if (def.rings) {
      const inner = def.r * 1.3, outer = def.r * 2.3, rg = geo(new T.RingGeometry(inner, outer, 160, 1));
      const uv = rg.attributes.uv, p = rg.attributes.position; for (let i = 0; i < uv.count; i++) { const rr = Math.hypot(p.getX(i), p.getY(i)); uv.setXY(i, (rr - inner) / (outer - inner), 0.5); }
      const rm = mat(new T.MeshLambertMaterial({ map: texOf(ringTexFallback()), transparent: true, side: T.DoubleSide, depthWrite: false }));
      const ring = new T.Mesh(rg, rm); ring.rotation.x = Math.PI / 2; b.tilt.add(ring); b.ring = ring; b.ringMat = rm;
    }
    // orbit line
    const pts = []; for (let i = 0; i < 220; i++) { const a = i / 220 * TAU; pts.push(new T.Vector3(Math.cos(a) * def.a, 0, Math.sin(a) * def.a)); }
    const base = def.id === 'earth' ? 0.62 : 0.3;
    const ol = new T.LineLoop(geo(new T.BufferGeometry().setFromPoints(pts)), mat(new T.LineBasicMaterial({ color: def.id === 'earth' ? 0x78c8ff : 0x86aae6, transparent: true, opacity: base, depthWrite: false })));
    ol.material.userData.base = base; orbitMats.push(ol.material); scene.add(ol); b.orbit = ol;
    b.ang = def.ph; b.om = 0.34 / Math.pow(def.a / 5.2, 1.5);
    bodies.push(b); if (def.id === 'earth') earth = b;
  }
  moonB = makeBody(MOON, 48, pmat('moon', { shininess: 3 })); scene.add(moonB.group); moonB.sc = 1;
}
// real surface maps load in the background; the placeholder colour shows until each arrives
async function loadSurfaces() {
  const jobs = [];
  const all = [sun, ...bodies, moonB];
  for (const b of all) {
    if (!b || b.def.id === 'earth') continue; const d = PD(b.def.id);
    const file = d.tex === 'sun' ? 'sunmap.jpg' : d.tex;
    jobs.push((async () => {
      const [t, bm] = await Promise.all([loadTex(file ? TEX_DIR + file : null), d.bump ? loadTex(TEX_DIR + d.bump, false) : null]);
      if (!on || !b.mat) return;
      if (t) { b.mat.map = t; b.mat.color.set(DIM[b.def.id] || 0xe4e4e4); }
      else if (TEX[b.def.id]) { b.mat.map = texOf(TEX[b.def.id]()); b.mat.color.set(0xffffff); }
      if (bm && b.mat.bumpScale !== undefined) { b.mat.bumpMap = bm; b.mat.bumpScale = (d.bumpScale || 1) * 0.1; }
      b.mat.needsUpdate = true;
    })());
  }
  const sat = bodies.find((x) => x.def.id === 'saturn');
  if (sat) jobs.push((async () => {
    const [c, a] = await Promise.all([loadTex(TEX_DIR + 'saturnring_color.jpg'), loadTex(TEX_DIR + 'saturnring_alpha.png', false)]);
    if (!on || !c || !a) return; sat.ringMat.map = c; sat.ringMat.alphaMap = a; sat.ringMat.needsUpdate = true;
  })());
  await Promise.all(jobs);
}

/* ---------------- labels / hit-testing ---------------- */
const LBL_ORDER = () => [earth, sun, ...bodies.filter((b) => b !== earth).reverse(), moonB];
function mkLabels() {
  labelsEl.innerHTML = ''; const all = [sun, ...bodies, moonB];
  all.forEach((b) => { const d = document.createElement('div'); d.className = 'pl' + (b.def.id === 'earth' ? ' earth' : '') + (b.def.id === 'moon' ? ' moon' : ''); d.dataset.id = b.def.id; labelsEl.appendChild(d); b.label = d; });
  ringEl = document.createElement('div'); ringEl.className = 'ering'; ringEl.innerHTML = '<i></i>'; labelsEl.appendChild(ringEl);
  earth.tap = document.createElement('div'); earth.tap.className = 'etap'; earth.tap.style.display = 'none'; labelsEl.appendChild(earth.tap);
  setLang(lang);
}
function setLang(l) {
  lang = l; if (!labelsEl) return;
  [sun, ...bodies, moonB].forEach((b) => { if (b && b.label) b.label.textContent = lang === 'bn' ? b.def.bn : b.def.en; });
  if (earth && earth.tap) earth.tap.textContent = lang === 'bn' ? 'ট্যাপ করে ম্যাপ খুলুন ›' : 'Tap to open the map ›';
}
function screenOf(b) {
  const { w, h } = size(); const p = b.group.getWorldPosition(v3()); const d = p.distanceTo(camera.position);
  const n = p.clone().project(camera); const th = camera.userData.th;
  return { x: (n.x * 0.5 + 0.5) * w, y: (-n.y * 0.5 + 0.5) * h, rpx: b.R / (d * th) * (h / 2), z: n.z, behind: n.z > 1 };
}
function updateLabels() {
  const { w, h } = size(); const hideAll = !!(vw || diving || docked); const placed = [];
  for (const b of [sun, ...bodies, moonB]) b.scr = screenOf(b);
  for (const b of LBL_ORDER()) {
    const s = b.scr; const txt = b.label.textContent || ''; const wd = txt.length * 6.6 + 8; const x = s.x, y = s.y + Math.max(s.rpx, 3) + 5;
    let hide = hideAll || s.behind || x < -20 || x > w + 20 || y < -20 || y > h + 20;
    if (!hide && (b.def.id === 'moon') && s.rpx < 5 && cam.zoom < 2.2) hide = true;
    if (!hide) { for (const r of placed) { if (Math.abs(r.x - x) < (r.w + wd) / 2 && Math.abs(r.y - y) < 14) { hide = true; break; } } }
    if (!hide) placed.push({ x, y, w: wd });
    b.label.style.opacity = hide ? 0 : ''; b.label.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,0)`;
  }
  const e = earth.scr; const hide = diving || docked || vw;
  ringEl.style.transform = `translate3d(${e.x.toFixed(1)}px,${e.y.toFixed(1)}px,0) scale(${Math.max(0.55, (e.rpx + 10) / 27).toFixed(2)})`; ringEl.style.opacity = hide ? 0 : 1;
  const ty = e.y + e.rpx + 20 + (earth.label && earth.label.style.opacity !== '0' ? 12 : 0);
  earth.tap.style.transform = `translate3d(${e.x.toFixed(1)}px,${ty.toFixed(1)}px,0) translate(-50%,0)`; earth.tap.style.opacity = hide ? 0 : 1;
}
const PICK_MIN = { earth: 32, sun: 30, moon: 15 };
function pick(x, y) {
  let best = null, bs = 1e9;
  for (const b of [sun, ...bodies, moonB]) {
    const s = b.scr || screenOf(b); const thr = Math.max(s.rpx * 1.3, PICK_MIN[b.def.id] || 22); const d = Math.hypot(s.x - x, s.y - y);
    if (d < thr && d / thr < bs) { bs = d / thr; best = b; }
  }
  return best;
}

/* ---------------- camera ---------------- */
const ease3 = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function vwBase(b) {
  const { w, h } = size(); const portrait = h >= w * 1.05; const availW = portrait ? w : w * 0.56, availH = portrait ? h * 0.5 : h;
  const rpx = 0.36 * Math.min(availW, availH); return b.R * (h / 2) / (rpx * camera.userData.th);
}
function vwShift() { const { w, h } = size(); return h >= w * 1.05 ? { x: 0, z: 0.23 * h } : { x: 0.22 * w, z: 0 }; }
function vwMinZoom(b) { return Math.min(1, (b.R * 1.22) / vwBase(b)); }
function setOthersVisible(show) {
  const keep = vw ? vw.b : null;
  for (const b of [sun, ...bodies, moonB]) { if (!b) continue; const v = show || b === keep || (keep === earth && b === moonB); b.group.visible = v; if (b.orbit) b.orbit.visible = show; }
  glows.forEach((g) => { g.visible = show || keep === sun; });
}
function updateCamera(dt) {
  if (diving || docked) return;
  const { D, th } = camera.userData; const { h } = size();
  const intro = 1 - Math.pow(1 - Math.min(1, introT / 2.6), 3);
  const dO = D / cam.zoom * (1 + 0.55 * (1 - intro)); let x = cam.cx, z = cam.cz, y = dO;
  if (vw) {
    vw.u = clamp(vw.u + vw.dir * dt / 1.25, 0, 1); const e = ease3(vw.u); const b = vw.b; const p = b.group.position;
    vw.zoomF = clamp(vw.zoomF, vwMinZoom(b), 2.2);
    const dist = Math.max(b.R * 1.22, vwBase(b) * vw.zoomF); const wpp = 2 * dist * th / h; const sh = vwShift();
    const vx = p.x + sh.x * wpp, vz = p.z + sh.z * wpp;
    x = cam.cx + (vx - cam.cx) * e; z = cam.cz + (vz - cam.cz) * e; y = Math.exp(Math.log(dO) * (1 - e) + Math.log(dist) * e);
    for (const m of orbitMats) m.opacity = m.userData.base * (1 - smooth(0, 0.55, e));
    glows.forEach((g) => { g.material.opacity = vw.b === sun ? 1 : 1 - smooth(0.25, 0.8, e); });
    if (vw.dir > 0 && e > 0.97 && !vw.hid) { vw.hid = true; setOthersVisible(false); }
    if (vw.dir < 0 && e < 0.97 && vw.hid) { vw.hid = false; setOthersVisible(true); }
    if (vw.dir < 0 && vw.u <= 0) { endView(); }
  }
  camera.up.set(0, 0, -1); camera.position.set(x, y, z); camera.lookAt(x, 0, z);
}
function endView() {
  if (!vw) return; const b = vw.b; vw = null; b.tilt.rotation.x = b.baseX; setOthersVisible(true);
  orbitMats.forEach((m) => { m.opacity = m.userData.base; }); glows.forEach((g) => { g.material.opacity = 1; });
}
function stepDive(now) {
  const d = diving; const u = Math.min(1, (now - d.t0) / d.dur), s = ease3(u);
  timeScale = Math.max(0, 1 - u * 3.5);
  for (const m of orbitMats) m.opacity = m.userData.base * (1 - smooth(0.05, 0.55, u));
  if (moonB) { moonB.sc = Math.max(0.001, 1 - smooth(0.25, 0.75, u)); moonB.group.visible = u < 0.78; }
  const E = earth.pos, Re = earth.R; const lat = d.o.lat * Math.PI / 180, lon = d.o.lon * Math.PI / 180;
  const sd = new T.Vector3(-E.x, 0, -E.z).normalize(); const D = new T.Vector3(Math.cos(lat) * sd.x, Math.sin(lat), Math.cos(lat) * sd.z);
  const H = root.clientHeight, th = camera.userData.th, k = (d.o.diameterPx / 2) * th / (H / 2); const dist = Re * Math.sqrt(1 + 1 / (k * k));
  const P1 = E.clone().add(D.clone().multiplyScalar(dist)); const P0 = d.p0;
  const C = P0.clone().lerp(P1, 0.5).add(new T.Vector3(0, 9, 0));
  const a = (1 - s) * (1 - s), b = 2 * (1 - s) * s, c = s * s;
  camera.position.set(a * P0.x + b * C.x + c * P1.x, a * P0.y + b * C.y + c * P1.y, a * P0.z + b * C.z + c * P1.z);
  const sm = s * s * (3 - 2 * s); const tgt = new T.Vector3().copy(E).multiplyScalar(sm);
  // aim with the "top-down" up vector first, then roll to a normal north-up globe at the end
  camera.up.copy(d.up0); camera.lookAt(tgt); const qA = camera.quaternion.clone();
  camera.up.set(0, 1, 0); camera.lookAt(tgt); const qB = camera.quaternion.clone();
  camera.quaternion.copy(qA).slerp(qB, smooth(0.74, 1, s));
  earth.tilt.rotation.x = d.tx0 * (1 - sm); earth.roll.rotation.y = d.ry0 * (1 - sm);
  const aD = Math.atan2(D.z, D.x); let rs = -lon - aD; const need = d.rho0 + 0.4; rs += Math.ceil((need - rs) / TAU) * TAU;
  earth.mesh.rotation.y = d.rho0 + (rs - d.rho0) * sm;
  if (u >= 1) { diving = null; docked = true; timeScale = 0; earth.tilt.rotation.x = 0; earth.roll.rotation.y = 0; earth.mesh.rotation.y = rs; d.res(); }
}
function frame(ts) {
  raf = requestAnimationFrame(frame);
  if (document.hidden) { last = ts; return; }
  const dt = Math.min(0.05, last ? (ts - last) / 1000 : 0.016); last = ts; introT += dt; simT += dt;
  if (!diving && !docked) { const want = vw && vw.dir > 0 ? 0 : 1; timeScale += (want - timeScale) * Math.min(1, dt * 4); }
  const ts2 = docked ? 0 : timeScale;
  for (const b of bodies) {
    b.ang += b.om * dt * ts2 * 0.8; b.group.position.set(Math.cos(b.ang) * b.def.a, 0, Math.sin(b.ang) * b.def.a);
    if (!(diving && b === earth)) { const viewing = vw && vw.b === b; b.mesh.rotation.y += b.def.spin * dt * (b === earth && docked ? 0 : 1) * (viewing ? (vw.drag ? 0 : 0.35) : 1); }
  }
  if (earth.clouds) earth.clouds.rotation.y += 0.05 * dt;
  if (moonB) {
    moonB.ph = (moonB.ph || 0) + 0.55 * dt * ts2;
    moonB.group.position.set(earth.pos.x + Math.cos(moonB.ph) * moonB.mr, 0, earth.pos.z + Math.sin(moonB.ph) * moonB.mr); moonB.group.scale.setScalar(ps * moonB.sc);
    moonB.mesh.rotation.y += MOON.spin * dt * (vw && vw.b === moonB ? (vw.drag ? 0 : 1) : 0);
  }
  { const viewing = vw && vw.b === sun; sun.mesh.rotation.y += SUN.spin * dt * (viewing ? (vw.drag ? 0 : 0.6) : 1); }
  if (diving) stepDive(ts); else updateCamera(dt);
  renderer.render(scene, camera); updateLabels();
}

/* ---------------- input ---------------- */
function zoomOverview(f, sx, sy) {
  const { w, h } = size(); const { D, th } = camera.userData; const nz = clamp(cam.zoom * f, 1, 7); if (nz === cam.zoom) return;
  const w0 = 2 * (D / cam.zoom) * th / h, w1 = 2 * (D / nz) * th / h; const wx = cam.cx + (sx - w / 2) * w0, wz = cam.cz + (sy - h / 2) * w0;
  cam.zoom = nz; cam.cx = wx - (sx - w / 2) * w1; cam.cz = wz - (sy - h / 2) * w1; clampPan();
}
function clampPan() { const lim = OUTER * (1 - 1 / cam.zoom) * 1.05; cam.cx = clamp(cam.cx, -lim, lim); cam.cz = clamp(cam.cz, -lim, lim); if (cam.zoom === 1) { cam.cx = 0; cam.cz = 0; } }
function zoomBy(f, sx, sy) { if (vw) { if (vw.dir > 0) vw.zoomF /= f; } else zoomOverview(f, sx, sy); }
function dragBy(dx, dy) {
  if (vw) {
    if (vw.dir < 0 || vw.u < 0.9) return; vw.drag = true; const b = vw.b;
    b.mesh.rotation.y += dx * 0.0065 * clamp(vw.zoomF * 1.3, 0.35, 1.4); b.tilt.rotation.x = clamp(b.tilt.rotation.x + dy * 0.0045, -2.45, 0.2);
  } else if (cam.zoom > 1.001) {
    const { D, th } = camera.userData; const wpp = 2 * (D / cam.zoom) * th / size().h; cam.cx -= dx * wpp; cam.cz -= dy * wpp; clampPan();
  }
}
function attachInput(o) {
  const pd = (e) => {
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) tapC = { x: e.clientX, y: e.clientY, t: performance.now() }; else tapC = null;
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; }
  };
  const pm = (e) => {
    const p = ptrs.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (diving || docked) return;
    if (ptrs.size === 1) { if (tapC && Math.hypot(e.clientX - tapC.x, e.clientY - tapC.y) > 10) tapC = null; if (!tapC) dragBy(dx, dy); }
    else if (ptrs.size === 2 && pinch) {
      const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y) || 1; const r = canvas.getBoundingClientRect();
      zoomBy(d / pinch.d, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); pinch.d = d;
    }
  };
  const pu = (e) => {
    const was = ptrs.has(e.pointerId); ptrs.delete(e.pointerId); if (!was) return; if (ptrs.size < 2) pinch = null; if (vw && ptrs.size === 0) vw.drag = false;
    if (diving || docked) { tapC = null; return; }
    if (tapC && ptrs.size === 0 && performance.now() - tapC.t < 600) {
      const c = tapC; tapC = null; if (vw) return; const r = canvas.getBoundingClientRect(); const b = pick(c.x - r.left, c.y - r.top);
      if (!b) return; if (b === earth) { if (o.onEarth) o.onEarth(); } else if (o.onPlanet) o.onPlanet(b.def.id);
    } else if (ptrs.size === 0) tapC = null;
  };
  const wh = (e) => { e.preventDefault(); const r = canvas.getBoundingClientRect(); zoomBy(Math.exp(-e.deltaY * 0.0016), e.clientX - r.left, e.clientY - r.top); };
  canvas.addEventListener('pointerdown', pd); canvas.addEventListener('pointermove', pm); canvas.addEventListener('pointerup', pu); canvas.addEventListener('pointercancel', pu); canvas.addEventListener('wheel', wh, { passive: false });
  ptrH = [pd, pm, pu, wh];
}

/* ---------------- public API ---------------- */
const Solar = {
  isOn: () => on,
  viewing: () => (vw ? vw.b.def.id : null),
  screenPos(id) { const b = id === 'sun' ? sun : id === 'moon' ? moonB : bodies.find((x) => x.def.id === id); if (!b || !camera) return null; const sc = screenOf(b); return { x: sc.x, y: sc.y, r: sc.rpx }; },
  async start(o) {
    T = window.THREE; if (!T) throw new Error('three.js missing'); opts = o; lang = o.lang || 'en';
    root = o.root; labelsEl = o.labels; infoEl = o.info; chipsEl = o.chips || null;
    const oldCv = root.querySelector('canvas'); if (oldCv) oldCv.remove(); canvas = document.createElement('canvas'); root.insertBefore(canvas, root.firstChild); root.classList.remove('hide', 'viewing');
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.outputEncoding = T.sRGBEncoding; renderer.setClearColor(0x000000, 1);
    camera = new T.PerspectiveCamera(FOV, 1, 0.1, 4000); geoms = []; mats = []; texs = []; glows = []; vw = null; cam.zoom = 1; cam.cx = 0; cam.cz = 0; ptrs.clear(); pinch = null; tapC = null;
    const [et, st] = await Promise.all([loadTex(o.earthUrl), loadTex(o.specUrl, false)]);
    build(et, st); mkLabels(); fitCamera(); diving = null; docked = false; timeScale = 1; introT = 0; simT = 0; last = 0; on = true;
    updateCamera(0); renderer.render(scene, camera); // park the first frame so the picture is already there
    onResize = () => { if (on) fitCamera(); }; window.addEventListener('resize', onResize); window.addEventListener('orientationchange', onResize);
    attachInput(o);
    raf = requestAnimationFrame(frame); root.classList.add('ready');
    loadSurfaces().catch(() => { /* placeholders stay */ });
    return true;
  },
  // fly into a planet (id: sun, mercury … pluto, moon). Returns false if not possible right now.
  view(id) {
    if (!on || diving || docked) return false; const b = id === 'sun' ? sun : id === 'moon' ? moonB : bodies.find((x) => x.def.id === id); if (!b) return false;
    if (infoEl) infoEl.classList.remove('on');
    if (vw) { vw.b.tilt.rotation.x = vw.b.baseX; vw.b = b; vw.zoomF = 1; vw.dir = 1; if (vw.hid) setOthersVisible(false); }
    else vw = { b, u: 0, dir: 1, zoomF: 1, hid: false, drag: false };
    root.classList.add('viewing'); return true;
  },
  unview() { if (vw) { vw.dir = -1; root.classList.remove('viewing'); } },
  zoom(f) { zoomBy(f, size().w / 2, size().h / 2); },
  dive(o) {
    return new Promise((res) => {
      if (!on || diving) { res(); return; } if (infoEl) infoEl.classList.remove('on');
      if (vw) { endView(); root.classList.remove('viewing'); }
      cam.zoom = 1; cam.cx = 0; cam.cz = 0; introT = 99; updateCamera(0);
      root.classList.add('diving'); diving = { o, res, t0: performance.now(), dur: o.duration || 3200, p0: camera.position.clone(), up0: camera.up.clone(), rho0: earth.mesh.rotation.y, tx0: earth.tilt.rotation.x, ry0: earth.roll.rotation.y };
    });
  },
  setLang,
  hintError(msg) { if (earth && earth.tap) { earth.tap.textContent = msg; } },
  destroy() {
    if (!on && !renderer) return; on = false; cancelAnimationFrame(raf);
    window.removeEventListener('resize', onResize); window.removeEventListener('orientationchange', onResize);
    if (canvas && ptrH) { canvas.removeEventListener('pointerdown', ptrH[0]); canvas.removeEventListener('pointermove', ptrH[1]); canvas.removeEventListener('pointerup', ptrH[2]); canvas.removeEventListener('pointercancel', ptrH[2]); canvas.removeEventListener('wheel', ptrH[3]); ptrH = null; }
    geoms.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); texs.forEach((t) => t.dispose());
    try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) { /* ignore */ }
    renderer = null; scene = null; bodies = []; earth = null; sun = null; moonB = null; diving = null; docked = false; vw = null; glows = [];
    if (labelsEl) labelsEl.innerHTML = '';
    if (canvas) { canvas.remove(); canvas = null; }
    if (root) { root.classList.add('hide'); root.classList.remove('diving', 'ready', 'fade', 'viewing'); }
  },
};
window.Solar = Solar;
})();
