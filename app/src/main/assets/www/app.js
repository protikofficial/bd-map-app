/* বাংলাদেশ ম্যাপ — globe → country → division → district → upazila → union */
(() => {
'use strict';
const $ = (s) => document.querySelector(s);
const cv = $('#map'), ctx = cv.getContext('2d');
const pickCv = document.createElement('canvas'), pctx = pickCv.getContext('2d', { willReadFrequently: true });

const LV = ['দেশ', 'বিভাগ', 'জেলা', 'উপজেলা', 'ইউনিয়ন'];
const LV_EN = ['Country', 'Division', 'District', 'Upazila', 'Union'];
const PALETTE = ['#f4a261', '#e9c46a', '#8ecae6', '#a7c957', '#f28482', '#cdb4db', '#84dcc6', '#ffd6a5', '#bde0fe', '#ffafcc'];
const CONT_COLOR = { Africa: '#d6b274', Asia: '#86bb83', Europe: '#b9a3d6', 'North America': '#e29a84',
  'South America': '#e6c96f', Oceania: '#72c0c9', Antarctica: '#e8eef2', 'Seven seas (open ocean)': '#9fb0c0' };
const CONT_BN = { Africa: 'আফ্রিকা', Asia: 'এশিয়া', Europe: 'ইউরোপ', 'North America': 'উত্তর আমেরিকা',
  'South America': 'দক্ষিণ আমেরিকা', Oceania: 'ওশেনিয়া', Antarctica: 'অ্যান্টার্কটিকা' };
const INCOME_BN = { '1. High income: OECD': 'উচ্চ আয় (OECD)', '2. High income: nonOECD': 'উচ্চ আয় (OECD-বহির্ভূত)',
  '3. Upper middle income': 'উচ্চ-মধ্যম আয়', '4. Lower middle income': 'নিম্ন-মধ্যম আয়', '5. Low income': 'নিম্ন আয়' };
const ECON_BN = { '1. Developed region: G7': 'উন্নত অঞ্চল (G7)', '2. Developed region: nonG7': 'উন্নত অঞ্চল (G7-বহির্ভূত)',
  '3. Emerging region: BRIC': 'উদীয়মান অর্থনীতি (BRIC)', '4. Emerging region: MIKT': 'উদীয়মান অর্থনীতি (MIKT)',
  '5. Emerging region: G20': 'উদীয়মান অর্থনীতি (G20)', '6. Developing region': 'উন্নয়নশীল অঞ্চল', '7. Least developed region': 'স্বল্পোন্নত অঞ্চল' };

const CONTINENT_LABELS = [
  ['Asia', 'এশিয়া', 90, 45], ['Africa', 'আফ্রিকা', 20, 5], ['Europe', 'ইউরোপ', 15, 52],
  ['North America', 'উত্তর আমেরিকা', -100, 45], ['South America', 'দক্ষিণ আমেরিকা', -60, -15],
  ['Oceania', 'ওশেনিয়া', 135, -25], ['Antarctica', 'অ্যান্টার্কটিকা', 0, -80]];
const OCEAN_LABELS = [
  ['Pacific Ocean', 'প্রশান্ত মহাসাগর', -150, 0], ['Atlantic Ocean', 'আটলান্টিক মহাসাগর', -35, 15],
  ['Indian Ocean', 'ভারত মহাসাগর', 80, -15], ['Arctic Ocean', 'আর্কটিক মহাসাগর', 0, 85],
  ['Southern Ocean', 'দক্ষিণ মহাসাগর', 0, -64]];
const SEA_LABELS = [
  ['Bay of Bengal', 'বঙ্গোপসাগর', 88, 14], ['Arabian Sea', 'আরব সাগর', 64, 15], ['Mediterranean Sea', 'ভূমধ্যসাগর', 18, 35],
  ['Red Sea', 'লোহিত সাগর', 38, 20], ['Caribbean Sea', 'ক্যারিবীয় সাগর', -75, 15], ['South China Sea', 'দক্ষিণ চীন সাগর', 113, 13],
  ['North Sea', 'উত্তর সাগর', 3, 56], ['Black Sea', 'কৃষ্ণ সাগর', 34, 43.5], ['Caspian Sea', 'কাস্পিয়ান সাগর', 51, 42],
  ['Gulf of Mexico', 'মেক্সিকো উপসাগর', -90, 25], ['Persian Gulf', 'পারস্য উপসাগর', 52, 27], ['Baltic Sea', 'বাল্টিক সাগর', 19, 58],
  ['Sea of Japan', 'জাপান সাগর', 134, 40], ['Bering Sea', 'বেরিং সাগর', -175, 60], ['Tasman Sea', 'তাসমান সাগর', 160, -38]];

const GRAT = d3.geoGraticule10();
const S = { earth: false, lang: 'bn', nav: [], sel: null, mode: 'globe', rot: [-80, -22, 0], z: 1, T: { x: 0, y: 0, k: 1 },
  enter: 1, sheet: 'hidden', ctxFeatures: [], children: [], colors: [], base: null, neighbors: [] };
const D = { 0: [], 1: [], 2: [], 3: [], 4: [], by: {}, byId: {}, loaded: {} };
let W = 0, H = 0, DPR = 1, k0 = 300, cy = 0, dirty = true;
const stars = Array.from({ length: 140 }, () => [Math.random(), Math.random(), Math.random() * 1.2 + .3, Math.random() * .6 + .2]);

/* ---------------------------------------------------------------- helpers */
const P = (f) => f.properties;
const isBn = () => S.lang === 'bn';
const nm = (f) => (isBn() ? (P(f).b || P(f).n) : P(f).n);
const nm2 = (f) => (isBn() ? P(f).n : (P(f).b || ''));
const digits = (n) => (n == null ? '—' : Number(n).toLocaleString(isBn() ? 'bn-BD' : 'en-US', { maximumFractionDigits: 1 }));
const bnNum = (n) => Number(n).toLocaleString(isBn() ? 'bn-BD' : 'en-US');
const lvName = (l) => (isBn() ? LV[l] : LV_EN[l]);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const kidsOf = (f) => (f.lv === 0 ? (P(f).bd ? D[1] : []) : (D.by[P(f).id] || []));
const parentOf = (f) => (f.lv === 1 ? D.bdCountry : D.byId[P(f).p]);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const invalidate = () => { dirty = true; };

async function loadLevel(l) {
  if (D.loaded[l]) return D.loaded[l];
  D.loaded[l] = fetch(`data/adm${l}.json`).then((r) => r.json()).then((j) => {
    D[l] = j.features;
    for (const f of D[l]) {
      f.lv = l;
      D.byId[P(f).id] = f;
      if (l >= 2) (D.by[P(f).p] = D.by[P(f).p] || []).push(f);
    }
    if (l === 0) {
      D.bdCountry = D[0].find((f) => P(f).bd);
      D.iso = {};
      for (const f of D[0]) {
        D.iso[P(f).id] = f;
        f._c = bestCentroid(f);
        f._area = d3.geoArea(f);
        f._bounds = d3.geoBounds(f);
      }
    } else {
      for (const f of D[l]) { f._area = d3.geoArea(f); f._c = P(f).c; }
    }
    return true;
  });
  return D.loaded[l];
}

function bestCentroid(f) {
  const g = f.geometry;
  if (g.type === 'Polygon') return d3.geoCentroid(f);
  let best = null, ba = -1;
  for (const c of g.coordinates) {
    const poly = { type: 'Polygon', coordinates: c };
    const a = d3.geoArea(poly);
    if (a > ba) { ba = a; best = poly; }
  }
  return d3.geoCentroid(best);
}

/* ---------------------------------------------------------------- layout */
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  W = window.innerWidth; H = window.innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  pickCv.width = W; pickCv.height = H;
  k0 = Math.min(W, H * 0.8) * 0.46;
  cy = H * 0.5;
  if (S.mode === 'flat') fitBase();
  invalidate();
}
window.addEventListener('resize', resize);

function globeProj() {
  const sheetShift = S.sheet === 'peek' ? 55 : 0;
  return d3.geoOrthographic().scale(k0 * S.z).translate([W / 2, cy - sheetShift]).rotate(S.rot).clipAngle(90).precision(0.6);
}

function fitBase() {
  const parent = S.nav[S.nav.length - 1];
  const top = 62, bottom = S.sheet === 'hidden' ? 20 : 170;
  S.base = d3.geoMercator().fitExtent([[14, top], [W - 14, H - bottom]], parent);
}

/* ---------------------------------------------------------------- colouring */
function vertexKeys(f) {
  const keys = [];
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const p of polys) for (const pt of p[0]) keys.push(pt[0] + ',' + pt[1]);
  return keys;
}
function colourChildren(list) {
  const owners = new Map();
  list.forEach((f, i) => { for (const k of vertexKeys(f)) { const a = owners.get(k); if (a) { if (a[a.length - 1] !== i) a.push(i); } else owners.set(k, [i]); } });
  const nb = list.map(() => new Set());
  for (const a of owners.values()) if (a.length > 1) for (const i of a) for (const j of a) if (i !== j) nb[i].add(j);
  const order = list.map((_, i) => i).sort((a, b) => nb[b].size - nb[a].size);
  const col = new Array(list.length).fill(-1);
  for (const i of order) {
    const used = new Set([...nb[i]].map((j) => col[j]));
    let c = 0; while (used.has(c)) c++;
    col[i] = c % PALETTE.length;
  }
  S.colors = col; S.neighbors = nb;
}

/* ---------------------------------------------------------------- navigation */
async function setNav(nav, opts = {}) {
  S.nav = nav;
  if (nav.length === 0) {
    S.mode = 'globe';
    S.children = []; S.ctxFeatures = [];
    if (opts.focus) flyTo(opts.focus);
  } else {
    const parent = nav[nav.length - 1];
    const lv = parent.lv + 1;
    await loadLevel(lv);
    S.children = kidsOf(parent);
    colourChildren(S.children);
    buildContext(parent);
    if (S.mode === 'globe') {
      // fly the globe to the country first, then switch to the flat map
      await flyTo(parent, 650);
    }
    S.mode = 'flat';
    S.T = { x: 0, y: 0, k: 1 };
    S.enter = 0;
    fitBase();
    animate(350, (t) => { S.enter = t; });
  }
  renderCrumbs();
  invalidate();
}

function buildContext(parent) {
  const ctxF = [];
  if (parent.lv === 0) {
    for (const iso of ['IND', 'MMR', 'BTN', 'NPL', 'CHN']) if (D.iso[iso]) ctxF.push(D.iso[iso]);
  } else {
    const gp = parent.lv === 1 ? D.bdCountry : D.byId[P(parent).p];
    const sibs = kidsOf(gp).filter((s) => s !== parent);
    ctxF.push(...sibs);
    if (parent.lv <= 2) for (const iso of ['IND', 'MMR']) if (D.iso[iso]) ctxF.push(D.iso[iso]);
  }
  S.ctxFeatures = ctxF;
}

function select(f, opts = {}) {
  S.sel = f; S.earth = false;
  S.sheet = f ? (opts.full ? 'full' : 'peek') : 'hidden';
  renderSheet();
  applySheet();
  invalidate();
}

async function drill(f) {
  if (f.lv >= 4) { select(f); return; }
  const chain = [];
  for (let x = f; x; x = x.lv === 0 ? null : parentOf(x)) chain.unshift(x);
  select(f);
  await setNav(chain);
}

function goUp(n) { // go to breadcrumb index n (0 = world)
  const nav = S.nav.slice(0, n);
  const target = n === 0 ? D.bdCountry : nav[nav.length - 1];
  select(target);
  setNav(nav, { focus: n === 0 ? D.bdCountry : null });
}

window.__back = () => {
  if (S.sheet === 'full' && S.earth) { S.sheet = 'hidden'; S.earth = false; applySheet(); return true; }
  if (S.sheet === 'full') { S.sheet = 'peek'; applySheet(); return true; }
  if (S.nav.length > 0) { goUp(S.nav.length - 1); return true; }
  if (S.sel) { select(null); return true; }
  if (S.z > 1.2) { flyTo(null, 500, { z: 1 }); return true; }
  return false;
};

function renderCrumbs() {
  const el = $('#crumbs');
  const items = [`<button class="crumb ${S.nav.length === 0 ? 'cur' : ''}" data-i="0">${isBn() ? '🌍 বিশ্ব' : '🌍 World'}</button>`];
  S.nav.forEach((f, i) => {
    items.push('<span class="sep">›</span>');
    items.push(`<button class="crumb ${i === S.nav.length - 1 ? 'cur' : ''}" data-i="${i + 1}">${esc(nm(f))}</button>`);
  });
  el.innerHTML = items.join('');
  el.querySelectorAll('.crumb').forEach((b) => b.addEventListener('click', () => {
    const i = +b.dataset.i;
    if (i === S.nav.length) { select(S.nav[S.nav.length - 1] || D.bdCountry); return; }
    goUp(i);
  }));
  el.scrollLeft = el.scrollWidth;
}

/* ---------------------------------------------------------------- animation */
const ease = d3.easeCubicInOut;
function animate(ms, fn) {
  return new Promise((res) => {
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / ms);
      fn(ease(t)); invalidate();
      if (t < 1) requestAnimationFrame(step); else res();
    };
    requestAnimationFrame(step);
  });
}

function spanDeg(f) {
  const b = f._bounds || d3.geoBounds(f);
  let lon = b[1][0] - b[0][0]; if (lon < 0) lon += 360;
  const lat = b[1][1] - b[0][1];
  return Math.max(lon * Math.cos(((b[0][1] + b[1][1]) / 2) * Math.PI / 180), lat, 1);
}

function flyTo(f, ms = 800, opts = {}) {
  const r0 = S.rot.slice(), z0 = S.z;
  let r1 = r0, z1 = opts.z ?? z0;
  if (f) {
    const c = f._c || bestCentroid(f);
    r1 = [-c[0], -c[1], 0];
    const kk = 0.5 * Math.min(W, H) / (spanDeg(f) * Math.PI / 180);
    z1 = clamp(kk / k0, 1, 60);
  }
  let dl = r1[0] - r0[0]; if (dl > 180) dl -= 360; if (dl < -180) dl += 360;
  return animate(ms, (t) => {
    S.rot = [r0[0] + dl * t, r0[1] + (r1[1] - r0[1]) * t, 0];
    S.z = Math.exp(Math.log(z0) + (Math.log(z1) - Math.log(z0)) * t);
  });
}

/* ---------------------------------------------------------------- drawing */
function drawGlobe() {
  const proj = globeProj(); const path = d3.geoPath(proj, ctx);
  const R = k0 * S.z, cx = W / 2, cyy = proj.translate()[1];
  ctx.fillStyle = '#04101c'; ctx.fillRect(0, 0, W, H);
  for (const s of stars) { ctx.fillStyle = `rgba(255,255,255,${s[3]})`; ctx.fillRect(s[0] * W, s[1] * H, s[2], s[2]); }
  // atmosphere
  const glow = ctx.createRadialGradient(cx, cyy, R * 0.98, cx, cyy, R * 1.12);
  glow.addColorStop(0, 'rgba(90,170,255,.35)'); glow.addColorStop(1, 'rgba(90,170,255,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cyy, R * 1.12, 0, 7); ctx.fill();
  // ocean
  const og = ctx.createRadialGradient(cx - R * .3, cyy - R * .35, R * .1, cx, cyy, R);
  og.addColorStop(0, '#2f7fc1'); og.addColorStop(1, '#0d3a66');
  ctx.fillStyle = og; ctx.beginPath(); path({ type: 'Sphere' }); ctx.fill();
  // graticule
  ctx.strokeStyle = 'rgba(255,255,255,.10)'; ctx.lineWidth = 0.6; ctx.beginPath(); path(GRAT); ctx.stroke();
  // countries
  ctx.lineJoin = 'round';
  for (const f of D[0]) {
    ctx.beginPath(); path(f);
    ctx.fillStyle = P(f).bd ? '#2ecc8f' : (CONT_COLOR[P(f).cont] || '#aab');
    ctx.fill();
    ctx.strokeStyle = 'rgba(10,30,50,.75)'; ctx.lineWidth = Math.min(1.4, 0.5 + S.z * 0.05); ctx.stroke();
  }
  if (S.sel && S.sel.lv === 0) {
    ctx.beginPath(); path(S.sel); ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
  }
  drawGlobeLabels(proj);
}

const placed = [];
function tryLabel(txt, x, y, font, fill, stroke) {
  ctx.font = font;
  const w = ctx.measureText(txt).width, h = parseInt(/(\d+)px/.exec(font)[1], 10) + 3;
  const r = [x - w / 2 - 2, y - h / 2, x + w / 2 + 2, y + h / 2];
  for (const q of placed) if (r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]) return false;
  placed.push(r);
  ctx.lineWidth = 3.2; ctx.strokeStyle = stroke; ctx.strokeText(txt, x, y);
  ctx.fillStyle = fill; ctx.fillText(txt, x, y);
  return true;
}

function drawGlobeLabels(proj) {
  placed.length = 0;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const center = [-S.rot[0], -S.rot[1]];
  const front = (ll, lim = 1.25) => d3.geoDistance(ll, center) < lim;
  const fs = 12;
  if (S.z < 3.6) {
    ctx.font = `italic ${fs}px sans-serif`;
    for (const [en, bn, lo, la] of OCEAN_LABELS) if (front([lo, la])) {
      const p = proj([lo, la]); if (p) tryLabel(isBn() ? bn : en, p[0], p[1], `italic ${fs}px sans-serif`, 'rgba(210,235,255,.85)', 'rgba(5,30,60,.7)');
    }
  }
  if (S.z < 2.4) {
    for (const [en, bn, lo, la] of CONTINENT_LABELS) if (front([lo, la])) {
      const p = proj([lo, la]); if (p) tryLabel(isBn() ? bn : en, p[0], p[1], `700 ${fs + 3}px sans-serif`, '#fff', 'rgba(10,30,50,.8)');
    }
  }
  if (S.z >= 2.2 && S.z < 14) {
    for (const [en, bn, lo, la] of SEA_LABELS) if (front([lo, la], 1.1)) {
      const p = proj([lo, la]); if (p) tryLabel(isBn() ? bn : en, p[0], p[1], `italic ${fs}px sans-serif`, 'rgba(200,230,255,.9)', 'rgba(5,30,60,.8)');
    }
  }
  if (S.z >= 1.5 || (S.z >= 1.1)) {
    const px = k0 * S.z; const list = [];
    for (const f of D[0]) {
      if (!front(f._c, 1.35)) continue;
      const apx = f._area * px * px; // approx px²
      list.push([f, apx]);
    }
    list.sort((a, b) => b[1] - a[1]);
    const lab = fs + (S.z > 6 ? 2 : 0);
    for (const [f, apx] of list) {
      const t = nm(f); const need = t.length * lab * 0.55;
      const bd = P(f).bd;
      if (S.z < 1.5 && !bd) continue;
      if (Math.sqrt(apx) < need * 0.7 && !bd) continue;
      const p = proj(f._c); if (!p) continue;
      tryLabel(t, p[0], p[1], `${bd ? 800 : 600} ${lab}px sans-serif`, bd ? '#052e1d' : '#0b1b2b', 'rgba(255,255,255,.7)');
    }
  }
}

function drawFlat() {
  const t = S.enter;
  ctx.fillStyle = '#0b2540'; ctx.fillRect(0, 0, W, H);
  const path = d3.geoPath(S.base, ctx);
  const T = S.T; const sc = 0.9 + 0.1 * t;
  ctx.save();
  ctx.globalAlpha = Math.min(1, 0.2 + t);
  ctx.translate(W / 2, H / 2); ctx.scale(sc, sc); ctx.translate(-W / 2, -H / 2);
  ctx.translate(T.x, T.y); ctx.scale(T.k, T.k);
  ctx.lineJoin = 'round';
  const lw = 1 / T.k;
  // context (neighbours) muted
  for (const f of S.ctxFeatures) {
    ctx.beginPath(); path(f); ctx.fillStyle = f.lv === 0 ? '#27455f' : '#2d5470'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = lw; ctx.stroke();
  }
  S.children.forEach((f, i) => {
    ctx.beginPath(); path(f); ctx.fillStyle = PALETTE[S.colors[i] ?? 0]; ctx.fill();
    ctx.strokeStyle = 'rgba(20,30,40,.65)'; ctx.lineWidth = Math.max(0.5, 1.1) * lw; ctx.stroke();
  });
  if (S.sel && S.children.includes(S.sel)) {
    ctx.beginPath(); path(S.sel); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.2 * lw; ctx.stroke();
  }
  ctx.restore();
  // labels in screen space
  placed.length = 0;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const scr = (ll) => { const p = S.base(ll); return [p[0] * T.k + T.x, p[1] * T.k + T.y]; };
  const fs = S.children.length > 60 ? 11 : 13;
  const items = S.children.map((f, i) => [f, path.area(f) * T.k * T.k * sc * sc, i]).sort((a, b) => b[1] - a[1]);
  for (const [f, apx] of items) {
    const label = nm(f);
    if (Math.sqrt(apx) < label.length * fs * 0.42) continue;
    const p = scr(f._c);
    if (p[0] < -40 || p[0] > W + 40 || p[1] < 40 || p[1] > H + 40) continue;
    tryLabel(label, p[0], p[1], `700 ${fs}px sans-serif`, '#0b1b2b', 'rgba(255,255,255,.75)');
  }
  for (const f of S.ctxFeatures) {
    if (f.lv !== 0) continue;
    const label = nm(f); const p = scr(f._c);
    if (p[0] < 20 || p[0] > W - 20 || p[1] < 60 || p[1] > H - 20) continue;
    tryLabel(label, p[0], p[1], `600 12px sans-serif`, 'rgba(200,225,245,.85)', 'rgba(5,20,40,.8)');
  }
}

function frame() {
  if (dirty && D[0].length) {
    dirty = false;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (S.mode === 'globe') drawGlobe(); else drawFlat();
  }
  requestAnimationFrame(frame);
}

/* ---------------------------------------------------------------- picking */
function pick(x, y) {
  const list = S.mode === 'globe' ? D[0] : S.children;
  pctx.setTransform(1, 0, 0, 1, 0, 0);
  pctx.clearRect(0, 0, W, H);
  let path;
  if (S.mode === 'globe') path = d3.geoPath(globeProj(), pctx);
  else {
    path = d3.geoPath(S.base, pctx);
    const T = S.T, sc = 0.9 + 0.1 * S.enter;
    pctx.translate(W / 2, H / 2); pctx.scale(sc, sc); pctx.translate(-W / 2, -H / 2);
    pctx.translate(T.x, T.y); pctx.scale(T.k, T.k);
  }
  list.forEach((f, i) => {
    const id = i + 1;
    pctx.fillStyle = `rgb(${id & 255},${(id >> 8) & 255},0)`;
    pctx.beginPath(); path(f); pctx.fill();
    pctx.strokeStyle = pctx.fillStyle; pctx.lineWidth = 2 / (S.mode === 'flat' ? S.T.k : 1); pctx.stroke();
  });
  const offs = [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]];
  for (const [dx, dy] of offs) {
    const px = Math.round(x + dx), py = Math.round(y + dy);
    if (px < 0 || py < 0 || px >= W || py >= H) continue;
    const d = pctx.getImageData(px, py, 1, 1).data;
    if (d[3] === 255) { const idx = d[0] + (d[1] << 8) - 1; if (idx >= 0 && idx < list.length) return list[idx]; }
  }
  return null;
}

async function onTap(x, y) {
  const f = pick(x, y);
  if (!f) { if (S.sel) select(null); return; }
  if (S.mode === 'globe') {
    if (P(f).bd) { await drill(f); return; }
    select(f);
    flyTo(f, 800);
  } else {
    await drill(f);
  }
}

/* ---------------------------------------------------------------- input */
const ptrs = new Map();
let gesture = null;
cv.addEventListener('pointerdown', (e) => {
  cv.setPointerCapture(e.pointerId);
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  gesture = { moved: 0, t: performance.now(), x0: e.clientX, y0: e.clientY, d0: pinchDist(), z0: S.z, k0: S.T.k, n: ptrs.size };
  if (ptrs.size === 2) { gesture.d0 = pinchDist(); gesture.z0 = S.z; gesture.k0 = S.T.k; gesture.moved = 99; }
});
cv.addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  if (!gesture) return;
  gesture.moved += Math.abs(dx) + Math.abs(dy);
  if (ptrs.size === 2) {
    const d = pinchDist();
    if (gesture.d0 > 0) {
      const f = d / gesture.d0;
      if (S.mode === 'globe') S.z = clamp(gesture.z0 * f, 0.8, 80);
      else zoomFlat(gesture.k0 * f, midpoint());
    }
  } else if (ptrs.size === 1 && gesture.moved > 6) {
    if (S.mode === 'globe') {
      const sens = 0.3 / Math.max(S.z, 0.8);
      S.rot = [S.rot[0] + dx * sens, clamp(S.rot[1] - dy * sens, -90, 90), 0];
    } else { S.T.x += dx; S.T.y += dy; }
  }
  invalidate();
});
function end(e) {
  const had = ptrs.delete(e.pointerId);
  if (!had || !gesture) return;
  if (ptrs.size === 0) {
    const g = gesture; gesture = null;
    if (g.moved < 8 && performance.now() - g.t < 500 && g.n === 1) onTap(e.clientX, e.clientY);
  }
}
cv.addEventListener('pointerup', end);
cv.addEventListener('pointercancel', end);
cv.addEventListener('wheel', (e) => {
  e.preventDefault();
  const f = Math.exp(-e.deltaY * 0.0015);
  if (S.mode === 'globe') S.z = clamp(S.z * f, 0.8, 80); else zoomFlat(S.T.k * f, [e.clientX, e.clientY]);
  invalidate();
}, { passive: false });
function pinchDist() { const a = [...ptrs.values()]; return a.length < 2 ? 0 : Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); }
function midpoint() { const a = [...ptrs.values()]; return [(a[0].x + a[1].x) / 2, (a[0].y + a[1].y) / 2]; }
function zoomFlat(k, c) {
  k = clamp(k, 0.6, 400);
  const T = S.T, f = k / T.k;
  T.x = c[0] - (c[0] - T.x) * f; T.y = c[1] - (c[1] - T.y) * f; T.k = k;
}
$('#zin').onclick = () => zoomBtn(1.7);
$('#zout').onclick = () => zoomBtn(1 / 1.7);
function zoomBtn(f) {
  if (S.mode === 'globe') { const z0 = S.z, z1 = clamp(z0 * f, 0.8, 80); animate(250, (t) => { S.z = z0 * Math.pow(z1 / z0, t); }); }
  else { const k0_ = S.T.k, c = [W / 2, H / 2]; const T0 = { ...S.T }; animate(250, (t) => { S.T = { ...T0 }; zoomFlat(k0_ * Math.pow(f, t), c); }); }
}
$('#zhome').onclick = () => { if (S.nav.length) goUp(0); else flyTo(null, 600, { z: 1 }); };
$('#btnLang').onclick = () => { S.lang = isBn() ? 'en' : 'bn'; $('#btnLang').textContent = isBn() ? 'EN' : 'বাং'; renderCrumbs(); renderSheet(); invalidate(); };
$('#btnEarth').onclick = () => { S.sel = null; S.earth = true; S.sheet = 'full'; renderEarth(); applySheet(); };

/* ---------------------------------------------------------------- sheet */
const sheet = $('#sheet');
function applySheet() {
  sheet.className = S.sheet === 'hidden' ? '' : S.sheet;
  const hint = document.querySelector('.hint'); if (hint) hint.style.visibility = S.sheet === 'peek' ? 'visible' : 'hidden';
  if (S.mode === 'flat' && S.base) { fitBase(); }
  invalidate();
}
$('#sheetHead').addEventListener('click', () => { if (S.sheet === 'peek') S.sheet = 'full'; else if (S.sheet === 'full') S.sheet = 'peek'; applySheet(); });
$('#grab').addEventListener('click', () => $('#sheetHead').click());

function dir(f, parent) {
  if (!parent) return '';
  const b = d3.geoBounds(parent), c = f._c;
  let w = b[0][0], e = b[1][0], s = b[0][1], n = b[1][1];
  const nx = (c[0] - w) / (e - w || 1), ny = (c[1] - s) / (n - s || 1);
  const ns = ny > 0.66 ? 'উত্তর' : ny < 0.34 ? 'দক্ষিণ' : '';
  const ew = nx > 0.66 ? 'পূর্ব' : nx < 0.34 ? 'পশ্চিম' : '';
  const en = { 'উত্তর': 'north', 'দক্ষিণ': 'south', 'পূর্ব': 'east', 'পশ্চিম': 'west' };
  const parts = [ns, ew].filter(Boolean);
  if (!parts.length) return isBn() ? 'মধ্যভাগ' : 'central part';
  return isBn() ? parts.join('-') + 'াংশ' : parts.map((p) => en[p]).join('-') + ' part';
}

function row(k, v) { return v == null || v === '' ? '' : `<div class="row"><div class="k">${k}</div><div class="v">${v}</div></div>`; }
function rows(list) { const h = list.filter(Boolean).join(''); return h ? `<div class="rows">${h}</div>` : ''; }

function descendants(f) {
  const out = { 1: 0, 2: 0, 3: 0, 4: 0 };
  const walk = (g) => { for (const c of kidsOf(g)) { out[c.lv]++; walk(c); } };
  if (f.lv > 0) walk(f); else { out[1] = D[1].length; for (const d of D[1]) walk(d); }
  return out;
}
function chain(f) { const a = []; for (let x = f; x && x.lv > 0; x = parentOf(x)) a.push(x); return a.reverse(); }

function renderSheet() {
  const f = S.sel; const head = $('#sheetHead'), body = $('#sheetBody');
  if (!f) { if (S.earth) renderEarth(); else { head.innerHTML = ''; body.innerHTML = ''; } return; }
  const p = P(f), bn = isBn();
  const isC = f.lv === 0;
  const lead = isC ? `<span class="flag">${esc(p.flag || '🏳️')}</span>` : `<span class="dot" style="background:${PALETTE[(S.colors[S.children.indexOf(f)] ?? 0)]}"></span>`;
  const par = !isC ? chain(f).slice(0, -1).map(nm).join(' › ') : '';
  head.innerHTML = `<div class="h1">${lead}<div><div class="title">${esc(nm(f))}</div>
    <div class="sub">${esc(nm2(f))}${nm2(f) ? ' · ' : ''}${lvName(f.lv)}${par ? ' · ' + esc((bn ? 'বাংলাদেশ › ' : 'Bangladesh › ') + par) : ''}</div></div></div>
    <div class="chips">${chips(f).map((c) => `<span class="chip">${c}</span>`).join('')}</div>
    <div class="hint">${S.sheet === 'peek' ? (bn ? '▲ পুরো তথ্য দেখতে ট্যাপ করুন' : '▲ Tap for full details') : ''}</div>`;
  let html = '';
  if (isC) html += countryBody(f); else html += bdBody(f);
  html += `<h3>${bn ? 'বিবরণ ও ইতিহাস' : 'About'}</h3><div class="wiki" id="wiki"><span class="note">${bn ? 'উইকিপিডিয়া থেকে লোড হচ্ছে…' : 'Loading from Wikipedia…'}</span></div>`;
  body.innerHTML = html;
  body.scrollTop = 0;
  body.querySelectorAll('.kid').forEach((b) => b.addEventListener('click', () => drill(D.byId[b.dataset.id])));
  loadWiki(f);
}

function chips(f) {
  const p = P(f), c = [];
  if (f.lv === 0) {
    if (p.cap) c.push((isBn() ? 'রাজধানী: ' : 'Capital: ') + esc(p.cap));
    if (p.pop) c.push((isBn() ? 'জনসংখ্যা ' : 'Pop. ') + bnNum(Math.round(p.pop)));
  } else {
    c.push(bnNum(Math.round(p.area)) + (isBn() ? ' বর্গ কিমি' : ' km²'));
    const d = descendants(f);
    if (f.lv === 1) c.push(bnNum(d[2]) + (isBn() ? ' জেলা' : ' districts'));
    if (f.lv === 2) c.push(bnNum(d[3]) + (isBn() ? ' উপজেলা' : ' upazilas'));
    if (f.lv === 3) c.push(bnNum(d[4]) + (isBn() ? ' ইউনিয়ন' : ' unions'));
  }
  return c;
}

function countryBody(f) {
  const p = P(f), bn = isBn();
  const nbrs = (p.borders || []).map((i) => D.iso[i] ? nm(D.iso[i]) : i).join(', ');
  const dens = p.pop && p.area ? p.pop / p.area : null;
  const gdpB = p.gdp ? p.gdp / 1000 : null;
  const pc = p.gdp && p.pop ? (p.gdp * 1e6) / p.pop : null;
  let h = '<h3>' + (bn ? 'মূল তথ্য' : 'Key facts') + '</h3>' + rows([
    row(bn ? 'সরকারি নাম' : 'Official name', esc(p.official)),
    row(bn ? 'রাজধানী' : 'Capital', esc(p.cap)),
    row(bn ? 'মহাদেশ' : 'Continent', esc(bn ? (CONT_BN[p.cont] || p.cont) : p.cont)),
    row(bn ? 'উপ-অঞ্চল' : 'Region', esc(p.sub)),
    row(bn ? 'জনসংখ্যা' : 'Population', p.pop ? `${bnNum(Math.round(p.pop))} <span class="note">(${bn ? 'আনুমানিক, ' : 'est. '}${p.popyear || ''})</span>` : ''),
    row(bn ? 'আয়তন' : 'Area', p.area ? `${bnNum(Math.round(p.area))} ${bn ? 'বর্গ কিমি' : 'km²'}` : ''),
    row(bn ? 'জনঘনত্ব' : 'Density', dens ? `${digits(dens)} ${bn ? 'জন/বর্গ কিমি' : '/km²'}` : ''),
    row(bn ? 'জিডিপি' : 'GDP', gdpB ? `${bn ? 'প্রায় ' : '≈ '}${digits(gdpB)} ${bn ? 'বিলিয়ন মার্কিন ডলার' : 'billion USD'} <span class="note">(${p.gdpyear || ''})</span>` : ''),
    row(bn ? 'মাথাপিছু জিডিপি' : 'GDP per capita', pc ? `${bn ? 'প্রায় ' : '≈ '}${bnNum(Math.round(pc))} ${bn ? 'ডলার' : 'USD'}` : ''),
    row(bn ? 'আয়ের শ্রেণি' : 'Income group', esc(bn ? (INCOME_BN[p.inc] || p.inc) : (p.inc || '').replace(/^\d\.\s*/, ''))),
    row(bn ? 'অর্থনৈতিক শ্রেণি' : 'Economy', esc(bn ? (ECON_BN[p.econ] || p.econ) : (p.econ || '').replace(/^\d\.\s*/, ''))),
    row(bn ? 'ভাষা' : 'Languages', esc((p.lang || []).join(', '))),
    row(bn ? 'মুদ্রা' : 'Currency', esc((p.cur || []).join(', '))),
    row(bn ? 'ফোন কোড' : 'Calling code', esc(p.idd)),
    row(bn ? 'ইন্টারনেট ডোমেইন' : 'Domain', esc((p.tld || []).join(', '))),
    row(bn ? 'প্রতিবেশী দেশ' : 'Borders', esc(nbrs) || (p.land === false ? (bn ? 'নেই (দ্বীপ/উপকূলীয়)' : 'none') : '')),
    row(bn ? 'স্থলবেষ্টিত' : 'Landlocked', p.land == null ? '' : (p.land ? (bn ? 'হ্যাঁ' : 'Yes') : (bn ? 'না' : 'No'))),
    row(bn ? 'জাতিসংঘ সদস্য' : 'UN member', p.un == null ? '' : (p.un ? (bn ? 'হ্যাঁ' : 'Yes') : (bn ? 'না' : 'No'))),
  ]);
  if (p.bd) {
    h += `<h3>${bn ? 'প্রশাসনিক বিভাগ' : 'Divisions'}</h3><div class="kids">${D[1].map((d) => `<button class="kid" data-id="${P(d).id}">${esc(nm(d))}</button>`).join('')}</div>`;
    const d = descendants(f);
    h += '<h3>' + (bn ? 'প্রশাসনিক পরিসংখ্যান (এই অ্যাপের ম্যাপ-ডেটা অনুযায়ী)' : 'Admin units in map data') + '</h3>' + rows([
      row(bn ? 'বিভাগ' : 'Divisions', bnNum(d[1])), row(bn ? 'জেলা' : 'Districts', bnNum(d[2])),
      row(bn ? 'উপজেলা (সিটি এলাকাসহ)' : 'Upazilas', bnNum(d[3])), row(bn ? 'ইউনিয়ন/ওয়ার্ড-এলাকা' : 'Unions', bnNum(d[4]))]);
  }
  return h;
}

function bdBody(f) {
  const p = P(f), bn = isBn(), par = parentOf(f);
  const d = descendants(f);
  const c = chain(f);
  const place = c.map((x) => `${esc(nm(x))} ${bn ? lvName(x.lv) : ''}`).reverse().join(bn ? ', ' : ', ');
  let h = '<h3>' + (bn ? 'অবস্থান ও পরিচিতি' : 'Location & identity') + '</h3>' + rows([
    row(bn ? 'নাম' : 'Name', `${esc(P(f).b || '')}${P(f).b ? ' / ' : ''}${esc(P(f).n)}`),
    row(bn ? 'ধরন' : 'Type', lvName(f.lv)),
    row(bn ? 'অবস্থান' : 'Located in', esc(place) + (bn ? ', বাংলাদেশ' : ', Bangladesh')),
    row(bn ? 'কোন দিকে' : 'Direction', par ? `${bn ? esc(nm(par)) + (f.lv === 1 ? '' : ' ' + lvName(par.lv)) + '-এর ' : ''}${dir(f, par)}` : ''),
    row(bn ? 'ভৌগোলিক কেন্দ্র' : 'Centre', `${p.c[1].toFixed(3)}°N, ${p.c[0].toFixed(3)}°E`),
    row(bn ? 'আয়তন (ম্যাপ থেকে আনুমানিক)' : 'Area (from map)', `${digits(p.area)} ${bn ? 'বর্গ কিমি' : 'km²'}`),
    f.lv < 4 ? row(bn ? 'অন্তর্গত এলাকা' : 'Contains', [d[2] && `${bnNum(d[2])} ${bn ? 'জেলা' : 'districts'}`, d[3] && `${bnNum(d[3])} ${bn ? 'উপজেলা' : 'upazilas'}`, d[4] && `${bnNum(d[4])} ${bn ? 'ইউনিয়ন' : 'unions'}`].filter(Boolean).join(', ')) : '',
    f.lv === 4 ? row(bn ? 'ওয়ার্ড' : 'Wards', bn ? 'সাধারণত ৯টি (ইউনিয়ন পরিষদ আইন অনুযায়ী প্রতিটি ইউনিয়ন ৯টি ওয়ার্ডে বিভক্ত)' : 'Usually 9 (a union is divided into 9 wards by law)') : '',
    row(bn ? 'প্রশাসনিক কোড (BBS)' : 'BBS code', esc(p.code)),
    p.web ? row(bn ? 'সরকারি ওয়েবসাইট' : 'Website', `<a href="https://${esc(p.web)}" target="_blank" rel="noopener">${esc(p.web)}</a>`) : '',
  ]);
  const idx = par ? kidsOf(par).indexOf(f) : -1;
  if (par && idx >= 0 && f.lv >= 2) {
    const nbList = nbrsOf(f, par);
    if (nbList.length) h += '<h3>' + (bn ? 'সংলগ্ন এলাকা' : 'Neighbouring units') + `</h3><div class="kids">${nbList.map((n) => `<button class="kid" data-id="${P(n).id}">${esc(nm(n))}</button>`).join('')}</div>`;
  }
  const kids = kidsOf(f);
  if (kids.length) h += `<h3>${bn ? 'অন্তর্গত ' + LV[f.lv + 1] : 'Contains ' + LV_EN[f.lv + 1] + 's'} (${bnNum(kids.length)})</h3><div class="kids">${kids.map((n) => `<button class="kid" data-id="${P(n).id}">${esc(nm(n))}</button>`).join('')}</div>`;
  return h;
}

function nbrsOf(f, par) {
  const sibs = kidsOf(par); const mine = new Set(vertexKeys(f)); const out = [];
  for (const s of sibs) { if (s === f) continue; for (const k of vertexKeys(s)) if (mine.has(k)) { out.push(s); break; } }
  return out;
}

function renderEarth() {
  const bn = isBn();
  $('#sheetHead').innerHTML = `<div class="h1"><span class="flag">🌍</span><div><div class="title">${bn ? 'পৃথিবী' : 'Earth'}</div><div class="sub">${bn ? 'আমাদের গ্রহ' : 'Our planet'}</div></div></div>`;
  $('#sheetBody').innerHTML = '<h3>' + (bn ? 'মূল তথ্য' : 'Key facts') + '</h3>' + rows([
    row(bn ? 'মোট পৃষ্ঠতল' : 'Surface area', bn ? 'প্রায় ৫১ কোটি ১০ লক্ষ বর্গ কিমি' : '≈ 510.1 million km²'),
    row(bn ? 'স্থল / জল' : 'Land / water', bn ? 'প্রায় ২৯% স্থল, ৭১% জল' : '≈ 29% land, 71% water'),
    row(bn ? 'বিষুবীয় পরিধি' : 'Equatorial circumference', bn ? 'প্রায় ৪০,০৭৫ কিমি' : '≈ 40,075 km'),
    row(bn ? 'ব্যাস' : 'Diameter', bn ? 'প্রায় ১২,৭৪২ কিমি' : '≈ 12,742 km'),
    row(bn ? 'বয়স' : 'Age', bn ? 'প্রায় ৪৫৪ কোটি বছর' : '≈ 4.54 billion years'),
    row(bn ? 'মহাদেশ' : 'Continents', bn ? '৭টি' : '7'),
    row(bn ? 'মহাসাগর' : 'Oceans', bn ? '৫টি (প্রশান্ত, আটলান্টিক, ভারত, দক্ষিণ, আর্কটিক)' : '5'),
    row(bn ? 'এই ম্যাপে থাকা দেশ/ভূখণ্ড' : 'Countries/territories in this map', bnNum(D[0].length)),
    row(bn ? 'সর্বোচ্চ স্থান' : 'Highest point', bn ? 'মাউন্ট এভারেস্ট, প্রায় ৮,৮৪৯ মি' : 'Mount Everest, ≈ 8,849 m'),
    row(bn ? 'গভীরতম স্থান' : 'Deepest point', bn ? 'মারিয়ানা ট্রেঞ্চ, প্রায় ১০,৯৩৫ মি' : 'Mariana Trench, ≈ 10,935 m'),
  ]) + `<h3>${bn ? 'বিবরণ' : 'About'}</h3><div class="wiki" id="wiki"><span class="note">…</span></div>`;
  loadWikiRaw(['পৃথিবী'], null, 'bn');
}

/* ---------------------------------------------------------------- wikipedia */
const wikiCache = {};
async function wikiQuery(host, params) {
  const url = `https://${host}/w/api.php?` + new URLSearchParams({ format: 'json', origin: '*', action: 'query', redirects: '1',
    prop: 'extracts|pageimages|info', exintro: '1', explaintext: '1', inprop: 'url', piprop: 'thumbnail', pithumbsize: '420', exlimit: 'max', ...params });
  const r = await fetch(url); if (!r.ok) throw new Error(r.status);
  const j = await r.json(); return Object.values((j.query && j.query.pages) || {}).filter((p) => !p.missing && p.extract);
}
async function findWiki(spec) {
  const key = JSON.stringify(spec); if (wikiCache[key] !== undefined) return wikiCache[key];
  let res = null;
  try {
    for (const [host, titles] of spec.titles) {
      const pages = await wikiQuery(host, { titles: titles.join('|') });
      const ok = pages.filter((p) => !/\(দ্ব্যর্থতা নিরসন\)|disambiguation/i.test(p.extract.slice(0, 200)) && p.extract.length > 60 && (spec.textMust || []).every((m) => p.extract.includes(m) || p.title.includes(m)));
      if (ok.length) { res = { page: ok[0], host }; break; }
    }
    if (!res && spec.search) {
      for (const [host, q, must] of spec.search) {
        const pages = await wikiQuery(host, { generator: 'search', gsrsearch: q, gsrlimit: '5', exsentences: '6' });
        pages.sort((a, b) => a.index - b.index);
        const hit = pages.find((p) => must.every((m) => p.title.includes(m)) && p.extract.length > 60 && (spec.textMust || []).every((m) => p.extract.includes(m) || p.title.includes(m)));
        if (hit) { res = { page: hit, host }; break; }
      }
    }
  } catch (e) { res = { error: true }; }
  wikiCache[key] = res; return res;
}
function wikiSpec(f) {
  const p = P(f);
  if (f.lv === 0) return { titles: [['bn.wikipedia.org', [p.b].filter(Boolean)], ['en.wikipedia.org', [p.n]]] };
  const b = p.b || '', n = p.n, suffix = ['', 'বিভাগ', 'জেলা', 'উপজেলা', 'ইউনিয়ন'][f.lv];
  const sfxEn = ['', 'Division', 'District', 'Upazila', 'Union'][f.lv];
  const par = parentOf(f);
  const tm = f.lv >= 3 && par && P(par).b ? [P(par).b] : [];
  if (f.lv < 4) {
    const titles = [];
    if (b) titles.push(`${b} ${suffix}`);
    return { textMust: tm, titles: [['bn.wikipedia.org', titles], ['en.wikipedia.org', tm.length ? [] : [`${n} ${sfxEn}`, `${n} ${sfxEn}, Bangladesh`]]],
      search: b ? [['bn.wikipedia.org', `${b} ${suffix} বাংলাদেশ`, [b]]] : [] };
  }
  const pb = par ? (P(par).b || '') : '';
  return { textMust: pb ? [pb] : [], titles: [['bn.wikipedia.org', b ? [`${b} ইউনিয়ন (${pb} উপজেলা)`, `${b} ইউনিয়ন`] : []]],
    search: b && pb ? [['bn.wikipedia.org', `${b} ইউনিয়ন ${pb} উপজেলা`, [b]]] : [] };
}
async function loadWiki(f) { await loadWikiRaw(null, f); }
async function loadWikiRaw(titles, f, host) {
  const el = $('#wiki'); if (!el) return;
  const spec = f ? wikiSpec(f) : { titles: [[`${host || 'bn'}.wikipedia.org`, titles]] };
  const cur = S.sel; const res = await findWiki(spec);
  if (f && S.sel !== cur) return; // selection changed meanwhile
  const bn = isBn();
  if (!res || res.error || !res.page) {
    el.innerHTML = `<span class="note">${res && res.error ? (bn ? 'ইন্টারনেট সংযোগ নেই বা তথ্য আনা যায়নি।' : 'Could not load (offline?).')
      : (bn ? 'এই এলাকার জন্য উইকিপিডিয়ায় আলাদা নিবন্ধ পাওয়া যায়নি।' : 'No Wikipedia article found.')}</span>`;
    return;
  }
  const pg = res.page; let txt = pg.extract.trim();
  if (txt.length > 1500) txt = txt.slice(0, txt.lastIndexOf(' ', 1500)) + '…';
  const img = pg.thumbnail ? `<img src="${esc(pg.thumbnail.source)}" alt="">` : '';
  el.innerHTML = `${img}${esc(txt).replace(/\n+/g, '<br><br>')}
    <div class="src">${bn ? 'সূত্র' : 'Source'}: <a href="${esc(pg.fullurl)}" target="_blank" rel="noopener">${esc(pg.title)} — ${res.host.startsWith('bn') ? 'উইকিপিডিয়া' : 'Wikipedia'}</a> (CC BY-SA)</div>`;
}

/* ---------------------------------------------------------------- boot */
(async function boot() {
  resize();
  await loadLevel(0);
  renderCrumbs();
  frame();
  $('#loading').classList.add('hide');
  invalidate();
  window.__dbg = { S, D, drill, select, onTap };
  Promise.all([1, 2, 3, 4].map(loadLevel)).then(() => { if (S.sel) renderSheet(); });
})();
})();
