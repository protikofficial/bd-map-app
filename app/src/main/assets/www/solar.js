/* World Map — solar-system intro (Three.js). Sun, 8 planets, Earth you can tap to dive into the map. Exposes window.Solar */
(function () {
'use strict';
const TAU = Math.PI * 2;

/* ---------------- planet table (sizes/orbits are artistic, not to scale) ---------------- */
const BODIES = [
  { id: 'mercury', en: 'Mercury', bn: 'বুধ', r: 0.62, a: 6.4, ph: 0.6, spin: 0.35,
    fen: 'Smallest planet and the closest to the Sun', fbn: 'সবচেয়ে ছোট গ্রহ, সূর্যের সবচেয়ে কাছে' },
  { id: 'venus', en: 'Venus', bn: 'শুক্র', r: 1.1, a: 9.0, ph: 2.5, spin: -0.12,
    fen: 'Hottest planet — about 464 °C at the surface', fbn: 'সবচেয়ে উষ্ণ গ্রহ — পৃষ্ঠের তাপমাত্রা প্রায় ৪৬৪° সেলসিয়াস' },
  { id: 'earth', en: 'Earth', bn: 'পৃথিবী', r: 1.75, a: 12.4, ph: 4.2, spin: 0.4,
    fen: 'Our home — the only known world with life', fbn: 'আমাদের বাড়ি — জীবনের অস্তিত্ব জানা একমাত্র গ্রহ' },
  { id: 'mars', en: 'Mars', bn: 'মঙ্গল', r: 0.95, a: 16, ph: 1.3, spin: 0.38,
    fen: 'The Red Planet, home of the giant volcano Olympus Mons', fbn: 'লাল গ্রহ — এখানেই সৌরজগতের সবচেয়ে বড় আগ্নেয়গিরি অলিম্পাস মনস' },
  { id: 'jupiter', en: 'Jupiter', bn: 'বৃহস্পতি', r: 2.5, a: 21.5, ph: 5.3, spin: 0.7,
    fen: 'Largest planet — its Great Red Spot is a storm bigger than Earth', fbn: 'সবচেয়ে বড় গ্রহ — গ্রেট রেড স্পট পৃথিবীর চেয়েও বড় এক ঝড়' },
  { id: 'saturn', en: 'Saturn', bn: 'শনি', r: 2.1, a: 28, ph: 3.0, spin: 0.65, rings: true,
    fen: 'Famous for its bright rings of ice', fbn: 'বরফের উজ্জ্বল বলয়ের জন্য বিখ্যাত' },
  { id: 'uranus', en: 'Uranus', bn: 'ইউরেনাস', r: 1.4, a: 33.5, ph: 0.2, spin: -0.4,
    fen: 'An ice giant that spins on its side', fbn: 'কাত হয়ে ঘোরা এক বরফ-দানব গ্রহ' },
  { id: 'neptune', en: 'Neptune', bn: 'নেপচুন', r: 1.4, a: 38.5, ph: 2.0, spin: 0.45,
    fen: 'The farthest planet, with supersonic winds', fbn: 'সবচেয়ে দূরের গ্রহ — এখানে বাতাসের গতি শব্দের চেয়েও বেশি' },
];
const SUN = { id: 'sun', en: 'Sun', bn: 'সূর্য', r: 2.7, fen: 'Our star — it holds 99.8% of the Solar System’s mass', fbn: 'আমাদের নক্ষত্র — সৌরজগতের প্রায় সব ভর এর মধ্যেই' };
const OUTER = 39.5;
const FOV = 50;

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
let renderer, scene, camera, canvas, root, labelsEl, infoEl, ringEl;
let on = false, raf = 0, last = 0, timeScale = 1, simT = 0, introT = 0;
let bodies = [], sun = null, earth = null, moon = null, geoms = [], mats = [], texs = [], orbitMats = [];
let lang = 'en', opts = null, diving = null, docked = false, infoTimer = 0;
let down = null, onResize = null, vis = null;
const v3 = () => new T.Vector3();

function texOf(canvasEl, srgb) { const t = new T.CanvasTexture(canvasEl); if (srgb !== false) t.encoding = T.sRGBEncoding; t.anisotropy = 4; texs.push(t); return t; }
function mat(m) { mats.push(m); return m; }
function geo(g) { geoms.push(g); return g; }
function loadTex(url, srgb) {
  return new Promise((res) => {
    const to = setTimeout(() => res(null), 9000);
    new T.TextureLoader().load(url, (t) => { clearTimeout(to); if (srgb !== false) t.encoding = T.sRGBEncoding; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); texs.push(t); res(t); }, undefined, () => { clearTimeout(to); res(null); });
  });
}

function fitCamera() {
  const w = root.clientWidth || window.innerWidth, h = root.clientHeight || window.innerHeight; const asp = w / h;
  renderer.setSize(w, h, false); camera.aspect = asp; camera.updateProjectionMatrix();
  const el = (asp < 1 ? 33 : 40) * Math.PI / 180, th = Math.tan(FOV * Math.PI / 360);
  let D; if (asp < 1) D = Math.max(OUTER * 1.14 / th, OUTER * Math.sin(el) * 1.42 / (th * asp)); else D = Math.max(OUTER * 1.15 / (th * asp), OUTER * Math.sin(el) * 1.2 / th);
  camera.userData = { D, el, rolled: asp < 1 };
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

function build(earthTex, specTex) {
  scene = new T.Scene(); scene.add(makeStars());
  scene.add(new T.AmbientLight(0x5b7396, 0.34));
  const light = new T.PointLight(0xfff1dc, 1.75, 0, 0); scene.add(light);
  // Sun
  const sm = mat(new T.MeshBasicMaterial({ map: texOf(TEX.sun()) }));
  const sunMesh = new T.Mesh(geo(new T.SphereGeometry(SUN.r, 48, 32)), sm); scene.add(sunMesh);
  const g1 = new T.Sprite(mat(new T.SpriteMaterial({ map: texOf(glowTexture([[0, 'rgba(255,245,200,1)'], [0.22, 'rgba(255,200,90,.75)'], [0.5, 'rgba(255,120,30,.22)'], [1, 'rgba(255,80,0,0)']])), transparent: true, blending: T.AdditiveBlending, depthWrite: false })));
  g1.scale.set(17, 17, 1); scene.add(g1);
  const g2 = new T.Sprite(mat(new T.SpriteMaterial({ map: texOf(glowTexture([[0, 'rgba(255,170,70,.28)'], [0.4, 'rgba(255,110,30,.08)'], [1, 'rgba(255,80,0,0)']])), transparent: true, blending: T.AdditiveBlending, depthWrite: false })));
  g2.scale.set(46, 46, 1); scene.add(g2);
  sun = { def: SUN, mesh: sunMesh, group: sunMesh, pos: new T.Vector3(0, 0, 0) };
  // planets
  bodies = []; orbitMats = [];
  for (const def of BODIES) {
    const grp = new T.Group(); scene.add(grp);
    let mesh;
    if (def.id === 'earth') {
      const em = earthTex ? new T.MeshPhongMaterial({ map: earthTex, specularMap: specTex || null, specular: new T.Color(0x0d1620), shininess: 24 }) : new T.MeshPhongMaterial({ color: 0x2a6fd0, shininess: 10 });
      mesh = new T.Mesh(geo(new T.SphereGeometry(def.r, 128, 96)), mat(em)); grp.add(mesh);
      const cl = new T.Mesh(geo(new T.SphereGeometry(def.r * 1.012, 96, 64)), mat(new T.MeshLambertMaterial({ map: texOf(TEX.clouds()), transparent: true, opacity: 0.72, depthWrite: false })));
      grp.add(cl); def._clouds = cl;
      grp.add(atmosphere(def.r, 0x5fb2ff, 2.4, 1.5, 1.16));
      grp.add(atmosphere(def.r, 0x2a78ff, 5.0, 1.0, 1.32));
      const mm = new T.Mesh(geo(new T.SphereGeometry(0.46, 32, 24)), mat(new T.MeshPhongMaterial({ map: texOf(TEX.moon()), shininess: 4 })));
      scene.add(mm); moon = mm;
    } else {
      mesh = new T.Mesh(geo(new T.SphereGeometry(def.r, 64, 48)), mat(new T.MeshPhongMaterial({ map: texOf(TEX[def.id]()), shininess: 6 }))); grp.add(mesh);
      if (def.id === 'venus') grp.add(atmosphere(def.r, 0xffd9a0, 3.0, 0.8, 1.1));
      if (def.id === 'neptune' || def.id === 'uranus') grp.add(atmosphere(def.r, def.id === 'uranus' ? 0x9be8ef : 0x4a7bff, 3.2, 0.8, 1.1));
      if (def.rings) {
        const inner = def.r * 1.35, outer = def.r * 2.45, rg = geo(new T.RingGeometry(inner, outer, 128, 1));
        const uv = rg.attributes.uv, p = rg.attributes.position; for (let i = 0; i < uv.count; i++) { const rr = Math.hypot(p.getX(i), p.getY(i)); uv.setXY(i, (rr - inner) / (outer - inner), 0.5); }
        const rc = document.createElement('canvas'); rc.width = 512; rc.height = 4; const g = rc.getContext('2d');
        for (let x = 0; x < 512; x++) { const t = x / 512; let a = 0.85 * smooth(0, 0.04, t) * smooth(1, 0.94, t); a *= 0.55 + 0.45 * Math.sin(t * 90) * Math.sin(t * 23 + 1); if (t > 0.5 && t < 0.56) a *= 0.08; const k = 200 + 40 * Math.sin(t * 60); g.fillStyle = `rgba(${k},${k - 22},${k - 62},${Math.max(0, a)})`; g.fillRect(x, 0, 1, 4); }
        const ring = new T.Mesh(rg, mat(new T.MeshLambertMaterial({ map: texOf(rc), transparent: true, side: T.DoubleSide, depthWrite: false }))); ring.rotation.x = Math.PI / 2; grp.add(ring);
        grp.rotation.z = 0.42; grp.rotation.x = 0.1;
      }
    }
    // orbit line
    const pts = []; for (let i = 0; i < 180; i++) { const a = i / 180 * TAU; pts.push(new T.Vector3(Math.cos(a) * def.a, 0, Math.sin(a) * def.a)); }
    const ol = new T.LineLoop(geo(new T.BufferGeometry().setFromPoints(pts)), mat(new T.LineBasicMaterial({ color: def.id === 'earth' ? 0x78c8ff : 0x7fa4e6, transparent: true, opacity: def.id === 'earth' ? 0.5 : 0.22, depthWrite: false })));
    ol.material.userData.base = def.id === 'earth' ? 0.5 : 0.22; orbitMats.push(ol.material); scene.add(ol);
    const b = { def, mesh, group: grp, pos: grp.position, ang: def.ph, om: 0.34 / Math.pow(def.a / 6.4, 1.5) };
    bodies.push(b); if (def.id === 'earth') earth = b;
  }
}

/* ---------------- labels / hit-testing ---------------- */
function mkLabels() {
  labelsEl.innerHTML = ''; const all = [sun, ...bodies];
  all.forEach((b) => { const d = document.createElement('div'); d.className = 'pl' + (b.def.id === 'earth' ? ' earth' : ''); d.dataset.id = b.def.id; labelsEl.appendChild(d); b.label = d; });
  ringEl = document.createElement('div'); ringEl.className = 'ering'; ringEl.innerHTML = '<i></i>'; labelsEl.appendChild(ringEl);
  earth.tap = document.createElement('div'); earth.tap.className = 'etap'; labelsEl.appendChild(earth.tap);
  setLang(lang);
}
function setLang(l) {
  lang = l; if (!labelsEl) return;
  [sun, ...bodies].forEach((b) => { if (b && b.label) b.label.textContent = lang === 'bn' ? b.def.bn : b.def.en; });
  if (earth && earth.tap) earth.tap.textContent = lang === 'bn' ? 'ট্যাপ করুন ›' : 'Tap to explore ›';
}
function screenOf(b) {
  const w = root.clientWidth, h = root.clientHeight; const p = b.group.getWorldPosition(v3()); const d = p.distanceTo(camera.position);
  const n = p.clone().project(camera); const th = Math.tan(FOV * Math.PI / 360);
  return { x: (n.x * 0.5 + 0.5) * w, y: (-n.y * 0.5 + 0.5) * h, rpx: b.def.r / (d * th) * (h / 2), z: n.z, behind: n.z > 1 };
}
function updateLabels() {
  [sun, ...bodies].forEach((b) => {
    const s = screenOf(b); b.scr = s; const hide = s.behind || diving || docked;
    b.label.style.opacity = hide ? 0 : ''; b.label.style.transform = `translate3d(${s.x.toFixed(1)}px,${(s.y + Math.max(s.rpx, 3) + 6).toFixed(1)}px,0) translate(-50%,0)`;
  });
  const e = earth.scr; ringEl.style.transform = `translate3d(${e.x.toFixed(1)}px,${e.y.toFixed(1)}px,0) scale(${Math.max(0.7, (e.rpx + 12) / 27).toFixed(2)})`;
  ringEl.style.opacity = diving || docked ? 0 : 1;
  earth.tap.style.transform = `translate3d(${e.x.toFixed(1)}px,${(e.y + e.rpx + 22).toFixed(1)}px,0) translate(-50%,0)`; earth.tap.style.opacity = diving || docked ? 0 : 1;
}
function showInfo(b) {
  if (!infoEl) return; infoEl.innerHTML = `<b>${lang === 'bn' ? b.def.bn : b.def.en}</b><span>${lang === 'bn' ? b.def.fbn : b.def.fen}</span>`; infoEl.classList.add('on');
  clearTimeout(infoTimer); infoTimer = setTimeout(() => infoEl.classList.remove('on'), 3600);
}
function pick(x, y) {
  let best = null, bd = 1e9; const all = [sun, ...bodies];
  for (const b of all) { const s = b.scr || screenOf(b); const thr = b.def.id === 'earth' ? Math.max(s.rpx + 14, 38) : Math.max(s.rpx * 1.25, 26); const d = Math.hypot(s.x - x, s.y - y); if (d < thr && d - s.rpx * 0.0 < bd) { bd = d; best = b; } }
  return best;
}

/* ---------------- loop ---------------- */
const ease3 = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function updateCamera(dt) {
  const { D, el, rolled } = camera.userData; const intro = 1 - Math.pow(1 - Math.min(1, introT / 2.6), 3); const dist = D * (1 + 0.55 * (1 - intro));
  if (!diving && !docked) {
    const psi = 0.16 * Math.sin(simT * 0.11);
    camera.position.set(Math.sin(psi) * dist * Math.cos(el), dist * Math.sin(el), Math.cos(psi) * dist * Math.cos(el));
    camera.up.set(rolled ? 1 : 0, rolled ? 0 : 1, 0); camera.lookAt(0, 0, 0);
    camera.userData.p0 = camera.position.clone(); camera.userData.up0 = camera.up.clone();
  }
}
function stepDive(now) {
  const d = diving; const u = Math.min(1, (now - d.t0) / d.dur), s = ease3(u);
  timeScale = Math.max(0, 1 - u * 3.5);
  for (const m of orbitMats) m.opacity = m.userData.base * (1 - smooth(0.05, 0.55, u));
  if (moon) { moon.scale.setScalar(Math.max(0.001, 1 - smooth(0.25, 0.75, u))); moon.visible = u < 0.78; }
  const E = earth.pos, Re = earth.def.r; const lat = d.o.lat * Math.PI / 180, lon = d.o.lon * Math.PI / 180;
  const sd = new T.Vector3(-E.x, 0, -E.z).normalize(); const D = new T.Vector3(Math.cos(lat) * sd.x, Math.sin(lat), Math.cos(lat) * sd.z);
  const H = root.clientHeight, th = Math.tan(FOV * Math.PI / 360), k = (d.o.diameterPx / 2) * th / (H / 2); const dist = Re * Math.sqrt(1 + 1 / (k * k));
  const P1 = E.clone().add(D.clone().multiplyScalar(dist)); const P0 = d.p0;
  const C = P0.clone().lerp(P1, 0.5).add(new T.Vector3(0, 9, 0));
  const a = (1 - s) * (1 - s), b = 2 * (1 - s) * s, c = s * s;
  camera.position.set(a * P0.x + b * C.x + c * P1.x, a * P0.y + b * C.y + c * P1.y, a * P0.z + b * C.z + c * P1.z);
  const sm = s * s * (3 - 2 * s); const tgt = new T.Vector3().copy(E).multiplyScalar(sm);
  camera.up.copy(d.up0).lerp(new T.Vector3(0, 1, 0), Math.min(1, s * 1.4)).normalize(); camera.lookAt(tgt);
  const aD = Math.atan2(D.z, D.x); let rs = -lon - aD; const need = d.rho0 + 0.4; rs += Math.ceil((need - rs) / TAU) * TAU;
  earth.mesh.rotation.y = d.rho0 + (rs - d.rho0) * sm;
  if (u >= 1) { diving = null; docked = true; timeScale = 0; earth.mesh.rotation.y = rs; d.res(); }
}
function frame(ts) {
  raf = requestAnimationFrame(frame);
  if (document.hidden) { last = ts; return; }
  const dt = Math.min(0.05, last ? (ts - last) / 1000 : 0.016); last = ts; introT += dt; simT += dt;
  const ts2 = docked ? 0 : timeScale;
  for (const b of bodies) {
    b.ang += b.om * dt * ts2 * 0.8; b.group.position.set(Math.cos(b.ang) * b.def.a, 0, Math.sin(b.ang) * b.def.a);
    if (!(diving && b === earth)) b.mesh.rotation.y += b.def.spin * dt * (b === earth && docked ? 0 : 1);
  }
  if (earth && earth.def._clouds) earth.def._clouds.rotation.y += 0.05 * dt;
  if (moon) { const t = simT * 0.55; moon.position.set(earth.pos.x + Math.cos(t) * 3.6, Math.sin(t) * 0.45, earth.pos.z + Math.sin(t) * 3.6); }
  sun.mesh.rotation.y += 0.05 * dt;
  if (diving) stepDive(ts); else updateCamera(dt);
  renderer.render(scene, camera); updateLabels();
}

/* ---------------- public API ---------------- */
const Solar = {
  isOn: () => on,
  async start(o) {
    T = window.THREE; if (!T) throw new Error('three.js missing'); opts = o; lang = o.lang || 'en';
    root = o.root; labelsEl = o.labels;
    const oldCv = root.querySelector('canvas'); if (oldCv) oldCv.remove(); canvas = document.createElement('canvas'); root.insertBefore(canvas, root.firstChild); infoEl = o.info; root.classList.remove('hide');
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.outputEncoding = T.sRGBEncoding; renderer.setClearColor(0x000000, 1);
    camera = new T.PerspectiveCamera(FOV, 1, 0.1, 4000); geoms = []; mats = []; texs = [];
    const [et, st] = await Promise.all([loadTex(o.earthUrl), loadTex(o.specUrl, false)]);
    build(et, st); mkLabels(); fitCamera(); diving = null; docked = false; timeScale = 1; introT = 0; simT = 0; last = 0; on = true;
    // park the first frame so the picture is already there
    updateCamera(0); renderer.render(scene, camera);
    onResize = () => { if (on) fitCamera(); }; window.addEventListener('resize', onResize); window.addEventListener('orientationchange', onResize);
    const pd = (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; };
    const pu = (e) => {
      if (!down || diving || docked) { down = null; return; } const mv = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
      if (mv > 14 || dt > 600) return; const r = canvas.getBoundingClientRect(); const b = pick(e.clientX - r.left, e.clientY - r.top);
      if (!b) { if (infoEl) infoEl.classList.remove('on'); return; }
      if (b === earth) { if (o.onEarth) o.onEarth(); } else showInfo(b);
    };
    canvas.addEventListener('pointerdown', pd); canvas.addEventListener('pointerup', pu); canvas._h = [pd, pu];
    raf = requestAnimationFrame(frame); root.classList.add('ready'); return true;
  },
  dive(o) {
    return new Promise((res) => {
      if (!on || diving) { res(); return; } if (infoEl) infoEl.classList.remove('on');
      root.classList.add('diving'); diving = { o, res, t0: performance.now(), dur: o.duration || 3200, p0: camera.position.clone(), up0: camera.up.clone(), rho0: earth.mesh.rotation.y };
    });
  },
  setLang,
  hintError(msg) { if (earth && earth.tap) { earth.tap.textContent = msg; } },
  destroy() {
    if (!on && !renderer) return; on = false; cancelAnimationFrame(raf);
    window.removeEventListener('resize', onResize); window.removeEventListener('orientationchange', onResize);
    if (canvas && canvas._h) { canvas.removeEventListener('pointerdown', canvas._h[0]); canvas.removeEventListener('pointerup', canvas._h[1]); canvas._h = null; }
    geoms.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); texs.forEach((t) => t.dispose());
    try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) { /* ignore */ }
    renderer = null; scene = null; bodies = []; earth = null; sun = null; moon = null; diving = null; docked = false;
    if (labelsEl) labelsEl.innerHTML = '';
    if (canvas) { canvas.remove(); canvas = null; }
    if (root) { root.classList.add('hide'); root.classList.remove('diving', 'ready', 'fade'); }
  },
};
window.Solar = Solar;
})();
