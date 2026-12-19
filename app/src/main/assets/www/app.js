/* প্রো ওয়ার্ল্ড ম্যাপ — space globe, 3D map, admin drill-down for every country, search, distance & routes */
(() => {
'use strict';
const $ = (s) => document.querySelector(s);
const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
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
const BD_LV = ['দেশ', 'বিভাগ', 'জেলা', 'উপজেলা', 'ইউনিয়ন'];
const BD_LV_EN = ['Country', 'Division', 'District', 'Upazila', 'Union'];
const GN_LV = ['দেশ', 'রাজ্য/প্রদেশ (স্তর ১)', 'জেলা/কাউন্টি (স্তর ২)', 'উপ-জেলা (স্তর ৩)', 'স্তর ৪', 'স্তর ৫'];
const GN_LV_EN = ['Country', 'State/Province (L1)', 'District/County (L2)', 'Sub-district (L3)', 'Level 4', 'Level 5'];
const CONTINENTS = [['Asia', 'এশিয়া', 90, 45], ['Africa', 'আফ্রিকা', 20, 5], ['Europe', 'ইউরোপ', 15, 52], ['North America', 'উত্তর আমেরিকা', -100, 45],
  ['South America', 'দক্ষিণ আমেরিকা', -60, -15], ['Oceania', 'ওশেনিয়া', 135, -25], ['Antarctica', 'অ্যান্টার্কটিকা', 0, -80]];
const OCEANS = [['Pacific Ocean', 'প্রশান্ত মহাসাগর', -150, 0], ['Atlantic Ocean', 'আটলান্টিক মহাসাগর', -35, 15], ['Indian Ocean', 'ভারত মহাসাগর', 80, -15],
  ['Arctic Ocean', 'আর্কটিক মহাসাগর', 0, 85], ['Southern Ocean', 'দক্ষিণ মহাসাগর', 0, -64]];
const FONT = ['Noto Sans Bold'];
const GLOBE_K = 155; // measured: MapLibre globe diameter in CSS px at zoom 0 (lat 22)
const globeZoom = () => Math.max(0.4, Math.min(2.3, Math.log2(0.84 * Math.min(window.innerWidth, window.innerHeight) / GLOBE_K)));
const QR = { smooth: 1, balanced: 1.5, sharp: 2 };
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } } };

const S = { lang: store.get('wm_lang') === 'bn' ? 'bn' : 'en', quality: 'balanced', qUser: false, media: null, nav: [], sel: null, place: null, sheet: 'hidden', earth: false, children: [], spin: false, pickMode: null, base: 'default', terrain: false, cat: null, list: null, measure: null };
const D = { 0: [], 1: [], 2: [], 3: [], 4: [], by: {}, byId: {}, loaded: {}, gb: {} };
let map = null, ready = false;

/* ------------------------------------------------------------ helpers */
const P = (f) => f.properties;
const isBn = () => S.lang === 'bn';
const nm = (f) => (isBn() ? (P(f).b || P(f).n) : P(f).n);
const nm2 = (f) => (isBn() ? P(f).n : (P(f).b || ''));
const bnNum = (n) => Number(n).toLocaleString(isBn() ? 'bn-BD' : 'en-US', { maximumFractionDigits: 0 });
const dec = (n, d = 1) => Number(n).toLocaleString(isBn() ? 'bn-BD' : 'en-US', { maximumFractionDigits: d });
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const isBD = (f) => f.iso === 'BGD';
const TM = { state: ['State', 'রাজ্য'], prov: ['Province', 'প্রদেশ'], county: ['County', 'কাউন্টি'], dist: ['District', 'জেলা'], muni: ['Municipality', 'পৌরসভা / মিউনিসিপ্যালিটি'], pref: ['Prefecture', 'প্রিফেকচার'],
  region: ['Region', 'অঞ্চল'], dept: ['Department', 'ডিপার্টমেন্ট'], arr: ['Arrondissement', 'আরোদিসমঁ'], canton: ['Canton', 'ক্যান্টন'], commune: ['Commune', 'কমিউন'], tehsil: ['Tehsil', 'তহসিল'],
  lga: ['Local government area', 'স্থানীয় সরকার এলাকা'], cdiv: ['Census division', 'আদমশুমারি বিভাগ'], csub: ['Census subdivision', 'আদমশুমারি উপবিভাগ'], comune: ['Comune', 'কোমুনে'], ds: ['Divisional secretariat', 'ডিভিশনাল সচিবালয়'], gn: ['Grama Niladhari division', 'গ্রাম নিলাধারী বিভাগ'],
  fed: ['Federal subject', 'ফেডারেল অঞ্চল'], pro2: ['Prefecture-level city', 'প্রিফেকচার-স্তরের শহর'], cty: ['County-level unit', 'কাউন্টি-স্তরের এলাকা'] };
const LVN = { USA: ['state', 'county'], BRA: ['state', 'muni'], JPN: ['pref', 'muni'], FRA: ['region', 'dept', 'arr', 'canton', 'commune'], CAN: ['prov', 'cdiv', 'csub'], AUS: ['state', 'lga'], CHN: ['prov', 'pro2', 'cty'],
  RUS: ['fed', 'dist'], ITA: ['region', 'prov', 'comune'], MEX: ['state', 'muni'], IDN: ['prov', 'muni'], NPL: ['prov', 'dist', 'muni'], LKA: ['prov', 'dist', 'ds', 'gn'], PAK: ['prov', 'dist', 'tehsil'] };
const lvName = (f) => { if (!isBD(f) && f.lv > 0 && LVN[f.iso] && TM[LVN[f.iso][f.lv - 1]]) { const g = W.map && W.map[f.iso] && W.map[f.iso].g; if (!g || g.every((n, i) => n === i + 1)) return TM[LVN[f.iso][f.lv - 1]][isBn() ? 1 : 0]; } return lvNameBase(f); };
const lvNameBase = (f) => (isBD(f) ? (isBn() ? BD_LV : BD_LV_EN)[f.lv] : (isBn() ? GN_LV : GN_LV_EN)[f.lv]);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const qRatio = () => Math.min(window.devicePixelRatio || 1, QR[S.quality] || 1.5);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T = (bn, en) => (isBn() ? bn : en);

/* geometry */
const polysOf = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates);
function ringArea(r) { let a = 0; for (let i = 0; i < r.length - 1; i++) a += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; return a / 2; }
function bigPolys(g, frac = 0.2) {
  const ps = polysOf(g); const ar = ps.map((p) => Math.abs(ringArea(p[0])));
  const mx = Math.max(...ar); return ps.filter((_, i) => ar[i] >= mx * frac);
}
function bboxOf(f, frac = 0.2) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of bigPolys(f.geometry, frac)) for (const c of p[0]) { x0 = Math.min(x0, c[0]); y0 = Math.min(y0, c[1]); x1 = Math.max(x1, c[0]); y1 = Math.max(y1, c[1]); }
  return [[x0, y0], [x1, y1]];
}
function fullBbox(g) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of polysOf(g)) for (const c of p[0]) { x0 = Math.min(x0, c[0]); y0 = Math.min(y0, c[1]); x1 = Math.max(x1, c[0]); y1 = Math.max(y1, c[1]); }
  return [x0, y0, x1, y1];
}
function ringCentroid(r) {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < r.length - 1; i++) { const w = r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; a += w; cx += (r[i][0] + r[i + 1][0]) * w; cy += (r[i][1] + r[i + 1][1]) * w; }
  a /= 2; return Math.abs(a) < 1e-12 ? r[0].slice(0, 2) : [cx / (6 * a), cy / (6 * a)];
}
function inRing(x, y, r) { let o = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const xi = r[i][0], yi = r[i][1], xj = r[j][0], yj = r[j][1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) o = !o; } return o; }
function inGeom(x, y, g) { for (const p of polysOf(g)) if (inRing(x, y, p[0]) && !p.slice(1).some((h) => inRing(x, y, h))) return true; return false; }
function innerPoint(g) {
  const big = polysOf(g).reduce((a, b) => (Math.abs(ringArea(a[0])) > Math.abs(ringArea(b[0])) ? a : b));
  const c = ringCentroid(big[0]); if (inGeom(c[0], c[1], g)) return c;
  const bb = fullBbox({ type: 'Polygon', coordinates: big });
  for (const n of [8, 16, 32]) for (let i = 1; i < n; i++) for (let j = 1; j < n; j++) { const x = bb[0] + (bb[2] - bb[0]) * i / n, y = bb[1] + (bb[3] - bb[1]) * j / n; if (inGeom(x, y, g)) return [x, y]; }
  return big[0][0].slice(0, 2);
}
function areaKm2(g) {
  const R = 6371.0088; let tot = 0;
  for (const p of polysOf(g)) p.forEach((r, k) => { let s = 0; for (let i = 0; i < r.length - 1; i++) { const x0 = r[i][0] * Math.PI / 180, y0 = r[i][1] * Math.PI / 180, x1 = r[i + 1][0] * Math.PI / 180, y1 = r[i + 1][1] * Math.PI / 180; s += (x1 - x0) * (2 + Math.sin(y0) + Math.sin(y1)); } const a = Math.abs(s) * R * R / 2; tot += k === 0 ? a : -a; });
  return tot;
}
function haversine(a, b) { const R = 6371.0088, r = Math.PI / 180, dLa = (b[1] - a[1]) * r, dLo = (b[0] - a[0]) * r; const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
function greatCircle(a, b, n = 80) {
  const r = Math.PI / 180, [l1, p1, l2, p2] = [a[0] * r, a[1] * r, b[0] * r, b[1] * r];
  const d = 2 * Math.asin(Math.sqrt(Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin((l2 - l1) / 2) ** 2));
  if (d < 1e-9) return [a, b]; const out = [];
  for (let i = 0; i <= n; i++) { const f = i / n, A = Math.sin((1 - f) * d) / Math.sin(d), B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(p1) * Math.cos(l1) + B * Math.cos(p2) * Math.cos(l2), y = A * Math.cos(p1) * Math.sin(l1) + B * Math.cos(p2) * Math.sin(l2), z = A * Math.sin(p1) + B * Math.sin(p2);
    out.push([Math.atan2(y, x) / r, Math.atan2(z, Math.hypot(x, y)) / r]); }
  return out;
}
const fmtKm = (km) => (km < 1 ? `${bnNum(Math.round(km * 1000))} ${T('মিটার', 'm')}` : `${dec(km, km < 100 ? 1 : 0)} ${T('কিমি', 'km')}`);
const fmtDur = (s) => { const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h ? `${bnNum(h)} ${T('ঘ', 'h')} ${bnNum(m)} ${T('মি', 'min')}` : `${bnNum(Math.max(1, m))} ${T('মিনিট', 'min')}`; };

/* ------------------------------------------------------------ data */
async function loadLevel(l) {
  if (D.loaded[l]) return D.loaded[l];
  D.loaded[l] = fetch(`data/adm${l}.json`).then((r) => r.json()).then((j) => {
    D[l] = j.features;
    for (const f of D[l]) {
      f.lv = l; f.iso = l === 0 ? P(f).id : 'BGD';
      D.byId[P(f).id] = f;
      if (l >= 2) (D.by[P(f).p] = D.by[P(f).p] || []).push(f);
    }
    if (l === 0) {
      D.bdCountry = D[0].find((f) => P(f).bd);
      D.iso = {};
      for (const f of D[0]) { D.iso[P(f).id] = f; P(f).c = bigCentroid(f); }
    } else for (const f of D[l]) f._c = P(f).c;
    return true;
  });
  return D.loaded[l];
}
function bigCentroid(f) { const big = polysOf(f.geometry).reduce((a, b) => (Math.abs(ringArea(a[0])) > Math.abs(ringArea(b[0])) ? a : b)); return ringCentroid(big[0]); }

const gbPromises = {};
function gbLevel(iso, lvl) {
  const key = iso + lvl; if (gbPromises[key]) return gbPromises[key];
  gbPromises[key] = (async () => {
    const a = `ADM${lvl}`;
    const url = `https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/main/releaseData/gbOpen/${iso}/${a}/geoBoundaries-${iso}-${a}_simplified.geojson`;
    let j; try { const r = await fetch(url); if (!r.ok) return []; j = await r.json(); } catch (e) { return []; }
    const feats = (j.features || []).filter((f) => f.geometry && (f.geometry.type === 'Polygon' || f.geometry.type === 'MultiPolygon'));
    const parents = lvl >= 2 ? await gbLevel(iso, lvl - 1) : [];
    feats.forEach((f, i) => {
      const pr = f.properties;
      f.lv = lvl; f.iso = iso;
      f.properties = { id: `${iso}-${lvl}-${i}`, n: pr.shapeName || pr.shapeID || '—', b: '', area: Math.round(areaKm2(f.geometry)), c: innerPoint(f.geometry), p: '' };
      f._c = f.properties.c; f._bb = fullBbox(f.geometry);
      D.byId[f.properties.id] = f;
    });
    if (lvl === 1) D.gb[iso] = feats;
    else {
      for (const f of feats) {
        const [x, y] = f._c; let par = parents.find((p) => p._bb[0] <= x && x <= p._bb[2] && p._bb[1] <= y && y <= p._bb[3] && inGeom(x, y, p.geometry));
        if (!par && parents.length) par = parents.reduce((a, b) => (Math.hypot(a._c[0] - x, a._c[1] - y) < Math.hypot(b._c[0] - x, b._c[1] - y) ? a : b));
        f.properties.p = par ? par.properties.id : '';
        if (par) (D.by[par.properties.id] = D.by[par.properties.id] || []).push(f);
      }
    }
    return feats;
  })();
  return gbPromises[key];
}

const kidsOf = (f) => (f.lv === 0 ? (isBD(f) ? D[1] : (D.gb[f.iso] || [])) : (D.by[P(f).id] || []));
const parentOf = (f) => (f.lv === 1 ? D.iso[f.iso] : D.byId[P(f).p]);

/* Boundaries for every country ship inside the app (data/w, built from geoBoundaries): levels are loaded lazily, one small file at a time */
const W = { idx: null, files: {}, built: {} };
const wIndex = () => (W.idx || (W.idx = fetch('data/w/index.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then((j) => { W.map = j; return j; })));
const wFile = (name) => (W.files[name] || (W.files[name] = fetch(`data/w/${name}.json`).then((r) => (r.ok ? r.json() : { l: [] })).then((j) => j.l || []).catch(() => [])));
function wFeat(iso, lv, it, k, j, parentId) {
  const id = lv <= 2 ? `${iso}-${lv}-${j}` : `${iso}-${lv}-${k}-${j}`;
  const f = { type: 'Feature', geometry: it.g, properties: { id, n: it.n, b: '', area: it.a, c: it.c, p: parentId, col: (it.k || 0) % PALETTE.length }, lv, iso, _c: it.c, _bb: it.bb, _k: k, _j: j, _pc: true };
  D.byId[id] = f; if (parentId) (D.by[parentId] = D.by[parentId] || []).push(f); return f;
}
function wLoad(key, fn) { return W.built[key] || (W.built[key] = fn()); }
async function wLoadKids(f, info) {
  const iso = f.iso, lv = f.lv; if (lv >= info.c.length) return;
  if (lv === 0) await wLoad(iso + '|1', async () => { const it = await wFile(`${iso}_1`); D.gb[iso] = it.map((x, j) => wFeat(iso, 1, x, j, j, '')); });
  else if (lv === 1) await wLoad(iso + '|2', async () => { const it = await wFile(`${iso}_2`); it.forEach((x, j) => wFeat(iso, 2, x, x.p, j, x.p >= 0 ? `${iso}-1-${x.p}` : '')); });
  else if (lv === 2) await wLoad(`${iso}|3|${f._k}`, async () => { const it = await wFile(`${iso}_3_${f._k}`); it.forEach((x, j) => wFeat(iso, 3, x, f._k, j, x.p >= 0 ? `${iso}-2-${x.p}` : '')); });
  else await wLoad(`${iso}|${lv + 1}|${f._k}`, async () => { const it = await wFile(`${iso}_${lv + 1}_${f._k}`); it.forEach((x, j) => wFeat(iso, lv + 1, x, f._k, j, x.p >= 0 ? `${iso}-${lv}-${f._k}-${x.p}` : '')); });
}
async function ensureKids(f) {
  if (isBD(f)) { await Promise.all([1, 2, 3, 4].map(loadLevel)); f._kd = true; return; }
  const info = (await wIndex())[f.iso];
  if (info) { await wLoadKids(f, info); f._kd = true; return; }
  if (f.lv < 4) await gbLevel(f.iso, f.lv + 1); // not bundled: try the network
  f._kd = true;
}
const chain = (f) => { const a = []; for (let x = f; x; x = x.lv === 0 ? null : parentOf(x)) a.unshift(x); return a; };

/* ------------------------------------------------------------ colouring */
function vkeys(f) { const k = []; for (const p of polysOf(f.geometry)) for (const c of p[0]) k.push(c[0].toFixed(4) + ',' + c[1].toFixed(4)); return k; }
function colourChildren(list) {
  if (list.length && list.every((f) => f._pc)) return; // colours were computed when the data was built
  const owners = new Map();
  list.forEach((f, i) => { for (const k of vkeys(f)) { const a = owners.get(k); if (a) { if (a[a.length - 1] !== i) a.push(i); } else owners.set(k, [i]); } });
  const nb = list.map(() => new Set());
  for (const a of owners.values()) if (a.length > 1) for (const i of a) for (const j of a) if (i !== j) nb[i].add(j);
  const order = list.map((_, i) => i).sort((a, b) => nb[b].size - nb[a].size);
  const col = new Array(list.length).fill(-1);
  for (const i of order) { const used = new Set([...nb[i]].map((j) => col[j])); let c = 0; while (used.has(c)) c++; col[i] = c % PALETTE.length; }
  list.forEach((f, i) => { f.properties.col = col[i]; });
}

/* ------------------------------------------------------------ map setup */
let vecSrc = null; let basemapFills = [];
const FONTS = new Set(['Noto Sans Regular', 'Noto Sans Bold', 'Noto Sans Italic']);
const emptyFC = () => ({ type: 'FeatureCollection', features: [] });
const toast = (msg, ms = 2600) => { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), ms); };
function firstSymbolId() { const l = map.getStyle().layers.find((x) => x.type === 'symbol'); return l && l.id; }

function applyLabelLanguage() {
  if (!ready) return;
  for (const l of map.getStyle().layers) {
    if (l.type !== 'symbol' || !l.layout || !l.layout['text-field'] || l.id.startsWith('app-')) continue;
    const orig = l._orig || (l._orig = JSON.stringify(l.layout['text-field']));
    if (!/name/.test(orig) || /"ref"|\{ref\}/.test(orig)) continue;
    const tf = isBn() ? ['coalesce', ['get', 'name:bn'], ['get', 'name:latin'], ['get', 'name']] : ['coalesce', ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']];
    try { map.setLayoutProperty(l.id, 'text-field', tf); } catch (e) { /* ignore */ }
  }
  try {
    map.setLayoutProperty('app-drill-label', 'text-field', isBn() ? ['coalesce', ['get', 'b'], ['get', 'n']] : ['get', 'n']);
    map.setLayoutProperty('app-geo-labels', 'text-field', isBn() ? ['get', 'bn'] : ['get', 'en']);
  } catch (e) { /* layers not ready */ }
}

async function initMap() {
  await loadLevel(0);
  const q0 = store.get('wm_q'); if (q0 && QR[q0]) { S.quality = q0; S.qUser = true; }
  map = new maplibregl.Map({ container: 'map', style: STYLE_URL, center: [90, 22], zoom: globeZoom(), pitch: 0, maxPitch: 85, maxZoom: 20,
    pixelRatio: qRatio(), attributionControl: false, fadeDuration: 80 });
  map.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: 'Boundaries © geoBoundaries, Natural Earth' }), 'bottom-right');
  map.on('error', (e) => console.warn('map error', e && e.error && e.error.message));
  try {
    await Promise.race([new Promise((res) => map.once('style.load', res)),
      sleep(25000).then(() => { throw new Error(T('ইন্টারনেট নেই এবং অফলাইন ম্যাপ সংরক্ষিত নেই — ইন্টারনেট চালু করে আবার পৃথিবীতে ট্যাপ করুন', 'No internet and no saved offline map — turn on internet and tap the Earth again')); })]);
  } catch (e) { try { map.remove(); } catch (e2) { /* ignore */ } map = null; ready = false; throw e; }
  try { map.setProjection({ type: 'globe' }); } catch (e) { console.warn(e); }
  try { map.setSky({ 'sky-color': '#2a74c9', 'horizon-color': '#8fd0ff', 'fog-color': '#8fd0ff', 'sky-horizon-blend': 0.5, 'horizon-fog-blend': 0.5, 'fog-ground-blend': 0.4,
    'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 8, 0] }); } catch (e) { /* older engines */ }
  const st = map.getStyle();
  vecSrc = Object.keys(st.sources).find((k) => st.sources[k].type === 'vector');
  st.layers.forEach((l) => { const tf = l.layout && l.layout['text-font']; if (Array.isArray(tf)) tf.forEach((f) => typeof f === 'string' && FONTS.add(f)); });
  basemapFills = st.layers.filter((l) => l.type === 'fill').map((l) => l.id);
  addLayers(); styleBuildings(); tuneStyle(); captureLabelPaint();
  ready = true; applyLabelLanguage(); bindMapEvents(); perfWatch();
  return true;
}

/* 3D buildings: estimated heights where OSM has none, colour variety, darker roof cap, map-fixed sun */
const BH = ['coalesce', ['get', 'render_height'], 0];
const BB = ['coalesce', ['get', 'render_min_height'], 0];
const BID = ['to-number', ['coalesce', ['id'], 0], 0];
function styleBuildings() {
  const top = ['case', ['<=', BH, 6], ['+', 5.5, ['*', ['%', BID, 5], 1.2]], BH];
  const hgt = ['max', top, ['+', BB, 1]];
  const wallH = ['max', ['-', hgt, 0.8], ['+', BB, 0.4]];
  const wall = ['case', ['has', 'colour'], ['to-color', ['get', 'colour'], '#e6dfd3'], ['>=', BH, 40], ['interpolate', ['linear'], BH, 40, '#d9dfe7', 100, '#c3d0e2', 250, '#a3b9d4'],
    ['match', ['%', BID, 6], 0, '#efe6d8', 1, '#e3d3bf', 2, '#e9d9d0', 3, '#d5dce4', 4, '#ece5c8', 5, '#dccdc6', '#e6dfd3']];
  const roof = ['case', ['>=', BH, 40], '#aeb9c6', ['match', ['%', BID, 6], 0, '#b8ab9c', 1, '#a9b2ba', 2, '#c4aa9a', 3, '#9ca5af', 4, '#b9b49d', 5, '#aa9d95', '#b3a89b']];
  if (map.getLayer('building-3d')) map.setLayoutProperty('building-3d', 'visibility', 'none');
  if (vecSrc) {
    const before = firstSymbolId(); const flt = ['!', ['has', 'hide_3d']];
    let facade = true; try { addFacadeImages(); } catch (e) { facade = false; }
    if (facade) {
      const pat = ['case', ['>=', BH, 40], 'wm-glass', ['match', ['%', BID, 6], 0, 'wm-f0', 1, 'wm-f1', 2, 'wm-f2', 3, 'wm-f3', 4, 'wm-f4', 'wm-f5']];
      try {
        map.addLayer({ id: 'app-bld-facade', type: 'fill-extrusion', source: vecSrc, 'source-layer': 'building', minzoom: 16.3, filter: ['all', flt, ['!', ['has', 'colour']]],
          paint: { 'fill-extrusion-pattern': pat, 'fill-extrusion-height': wallH, 'fill-extrusion-base': BB, 'fill-extrusion-opacity': 0.96, 'fill-extrusion-vertical-gradient': true } }, before);
        map.addLayer({ id: 'app-bld-walls-c', type: 'fill-extrusion', source: vecSrc, 'source-layer': 'building', minzoom: 16.3, filter: ['all', flt, ['has', 'colour']],
          paint: { 'fill-extrusion-color': wall, 'fill-extrusion-height': wallH, 'fill-extrusion-base': BB, 'fill-extrusion-opacity': 0.96, 'fill-extrusion-vertical-gradient': true } }, before);
      } catch (e) { console.warn('facade layer', e); facade = false; }
    }
    map.addLayer({ id: 'app-bld-walls', type: 'fill-extrusion', source: vecSrc, 'source-layer': 'building', minzoom: 13.4, maxzoom: facade ? 16.3 : 24, filter: flt,
      paint: { 'fill-extrusion-color': wall, 'fill-extrusion-height': wallH, 'fill-extrusion-base': BB, 'fill-extrusion-opacity': 0.96, 'fill-extrusion-vertical-gradient': true } }, before);
    map.addLayer({ id: 'app-bld-roofs', type: 'fill-extrusion', source: vecSrc, 'source-layer': 'building', minzoom: 13.4, filter: flt,
      paint: { 'fill-extrusion-color': roof, 'fill-extrusion-height': hgt, 'fill-extrusion-base': wallH, 'fill-extrusion-opacity': 0.96, 'fill-extrusion-vertical-gradient': false } }, before);
    // satellite view: the photo already shows the real roofs, so buildings are only outlined (+ faint ghost volumes when tilted) instead of solid white blocks
    map.addLayer({ id: 'app-bld-outline', type: 'line', source: vecSrc, 'source-layer': 'building', minzoom: 14.8, filter: flt, layout: { visibility: 'none', 'line-join': 'round' },
      paint: { 'line-color': '#fff7e0', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 14.8, 0.18, 16.5, 0.6, 18.5, 0.85], 'line-width': ['interpolate', ['linear'], ['zoom'], 15, 0.35, 17, 0.9, 19, 1.7], 'line-blur': 0.35 } }, before);
    map.addLayer({ id: 'app-bld-sat', type: 'fill-extrusion', source: vecSrc, 'source-layer': 'building', minzoom: 15.2, filter: flt, layout: { visibility: 'none' },
      paint: { 'fill-extrusion-color': ['case', ['>=', BH, 40], '#6f7c8c', '#5f5a55'], 'fill-extrusion-height': hgt, 'fill-extrusion-base': BB, 'fill-extrusion-opacity': 0.32, 'fill-extrusion-vertical-gradient': true } }, before);
  }
  try { map.setLight({ anchor: 'map', color: '#ffffff', intensity: 0.5, position: [1.5, 145, 52] }); } catch (e) { /* ignore */ }
}
const extrusionIds = () => ['app-bld-walls', 'app-bld-walls-c', 'app-bld-facade', 'app-bld-roofs', 'app-bld-sat'].filter((id) => map.getLayer(id));
/* facade textures: a tiny canvas per wall tint (windows, floor lines) so buildings read as real structures, not plain slabs */
const FAC = [['#efe6d8', '#5b7186'], ['#e3d3bf', '#4e6277'], ['#e9d9d0', '#587084'], ['#d5dce4', '#435a70'], ['#ece5c8', '#587089'], ['#dccdc6', '#4a6075']];
function facadeData(wall, glass, kind) {
  const W = 32, H = 32, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = wall; g.fillRect(0, 0, W, H);
  if (kind === 'glass') {
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#9fb6cf'); gr.addColorStop(0.5, '#6f8cab'); gr.addColorStop(1, '#8aa5c2');
    g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(235,244,255,.85)'; g.fillRect(0, 0, W, 2); g.fillRect(0, 0, 2, H); g.fillStyle = 'rgba(40,60,85,.35)'; g.fillRect(0, H - 1, W, 1); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(4, 4, 10, 10);
  } else {
    g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(0, 0, W, 2);               // floor slab line
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 2, W, 1);
    const wx = 7, wy = 7, ww = 18, wh = 16;
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(wx - 1, wy - 1, ww + 2, wh + 2);   // frame shadow
    const gr = g.createLinearGradient(0, wy, 0, wy + wh); gr.addColorStop(0, '#a9c0d6'); gr.addColorStop(1, glass);
    g.fillStyle = gr; g.fillRect(wx, wy, ww, wh);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(wx + ww / 2 - 0.5, wy, 1, wh); g.fillRect(wx, wy + wh / 2 - 0.5, ww, 1);   // mullions
    g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(wx - 2, wy + wh + 1, ww + 4, 2);       // sill
  }
  return g.getImageData(0, 0, W, H);
}
function addFacadeImages() {
  FAC.forEach(([w, gl], i) => { if (!map.hasImage('wm-f' + i)) map.addImage('wm-f' + i, facadeData(w, gl, 'house'), { pixelRatio: 2 }); });
  if (!map.hasImage('wm-glass')) map.addImage('wm-glass', facadeData('#8aa5c2', '', 'glass'), { pixelRatio: 2 });
}

/* more roads, more road names, more places */
function tuneStyle() {
  const zr = (id, a) => { if (map.getLayer(id)) { try { map.setLayerZoomRange(id, a, 24); } catch (e) { /* ignore */ } } };
  zr('highway-name-major', 10.8); zr('highway-name-minor', 13.6); zr('highway-name-path', 14.6);
  zr('poi_r1', 14.3); zr('poi_r7', 15.3); zr('poi_r20', 16.3);
  zr('road_service_track', 13.8); zr('road_service_track_casing', 13.8);
  const lw = (id, expr) => { if (map.getLayer(id)) { try { map.setPaintProperty(id, 'line-width', expr); } catch (e) { /* ignore */ } } };
  lw('road_service_track', ['interpolate', ['exponential', 1.2], ['zoom'], 13.8, 0.5, 15, 1.3, 16, 2.4, 20, 8]);
  lw('road_path_pedestrian', ['interpolate', ['exponential', 1.2], ['zoom'], 13.5, 0.6, 14, 1.3, 20, 10]);
  ['highway-name-minor', 'highway-name-path', 'highway-name-major'].forEach((id) => {
    if (!map.getLayer(id)) return;
    try { map.setLayoutProperty(id, 'symbol-spacing', 190); map.setLayoutProperty(id, 'text-size', ['interpolate', ['linear'], ['zoom'], 12, 10.5, 14, 12.5, 18, 15]); } catch (e) { /* ignore */ }
  });
}

/* label colours: dark-on-light for the map, white-on-dark over satellite / the space globe */
const LBL = {};
const GLOBE_LBL = ['label_country_1', 'label_country_2', 'label_country_3', 'label_state', 'label_city', 'label_city_capital', 'label_town', 'water_name_point_label', 'water_name_line_label'];
function captureLabelPaint() {
  for (const l of map.getStyle().layers) if (l.type === 'symbol' && !l.id.startsWith('app-')) LBL[l.id] = { tc: l.paint && l.paint['text-color'], th: l.paint && l.paint['text-halo-color'], tw: l.paint && l.paint['text-halo-width'] };
}
function themeLabels() {
  const sat = S.base === 'sat';
  for (const id in LBL) {
    const o = LBL[id];
    try {
      if (sat) { map.setPaintProperty(id, 'text-color', '#ffffff'); map.setPaintProperty(id, 'text-halo-color', 'rgba(6,12,22,0.88)'); map.setPaintProperty(id, 'text-halo-width', 1.6); }
      else {
        const g = GLOBE_LBL.includes(id);
        map.setPaintProperty(id, 'text-color', g && typeof o.tc === 'string' ? ['interpolate', ['linear'], ['zoom'], 5.6, '#ffffff', 7.4, o.tc] : o.tc);
        map.setPaintProperty(id, 'text-halo-color', g && typeof o.th === 'string' ? ['interpolate', ['linear'], ['zoom'], 5.6, 'rgba(4,14,30,0.85)', 7.4, o.th] : o.th);
        map.setPaintProperty(id, 'text-halo-width', o.tw);
      }
    } catch (e) { /* ignore */ }
  }
}

/* graphics quality + automatic frame-rate protection */
function applyVisibility() {
  if (!ready) return; const q = S.quality, b3 = $('#swB3d').checked, hs = $('#swHill').checked;
  const vis = (id, v) => { if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', v ? 'visible' : 'none'); };
  const sat = S.base === 'sat';
  vis('app-bld-walls', b3 && !sat); vis('app-bld-walls-c', b3 && !sat); vis('app-bld-facade', b3 && !sat && q !== 'smooth'); vis('app-bld-roofs', b3 && !sat && q !== 'smooth'); vis('app-hillshade', hs && q !== 'smooth');
  vis('app-bld-outline', b3 && sat); vis('app-bld-sat', b3 && sat && map.getPitch() > 12 && q !== 'smooth');
}
function setQuality(q, user) {
  S.quality = q; if (user) { S.qUser = true; store.set('wm_q', q); }
  if (ready) { try { map.setPixelRatio(qRatio()); } catch (e) { /* ignore */ } applyVisibility(); }
  document.querySelectorAll('#qSeg button').forEach((b) => b.classList.toggle('on', b.dataset.q === q));
}
const PERF = { ema: 16, last: 0, low: 0 };
function perfWatch() {
  map.on('render', () => { const t = performance.now(); if (PERF.last) { const dt = t - PERF.last; if (dt < 250) PERF.ema = PERF.ema * 0.9 + dt * 0.1; } PERF.last = t; });
  setInterval(() => {
    if (!ready || !map.isMoving() || S.qUser || S.quality === 'smooth') { PERF.low = 0; return; }
    PERF.low = PERF.ema > 38 ? PERF.low + 1 : 0;
    if (PERF.low >= 2) { PERF.low = 0; setQuality('smooth', false); toast(T('ম্যাপ মসৃণ রাখতে গ্রাফিক্স স্বয়ংক্রিয়ভাবে কমানো হয়েছে (লেয়ার মেনু থেকে বদলানো যাবে)', 'Graphics lowered automatically to keep the map smooth (change in the layers menu)'), 4200); }
  }, 1500);
}

function addLayers() {
  const before = firstSymbolId();
  const second = map.getStyle().layers[1] ? map.getStyle().layers[1].id : undefined;
  map.addSource('app-dem', { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 14, attribution: 'Elevation: Mapzen/AWS' });
  map.addLayer({ id: 'app-hillshade', type: 'hillshade', source: 'app-dem', minzoom: 5, paint: { 'hillshade-exaggeration': 0.3, 'hillshade-shadow-color': '#1b2a3a' } }, before);
  map.addSource('app-sat', { type: 'raster', tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: 19, attribution: 'Imagery © Esri, Maxar, Earthstar Geographics' });
  map.addLayer({ id: 'app-sat', type: 'raster', source: 'app-sat', layout: { visibility: 'none' } }, second);
  map.addSource('app-countries', { type: 'geojson', data: { type: 'FeatureCollection', features: D[0] }, maxzoom: 5, tolerance: 0.6 });
  map.addLayer({ id: 'app-countries-fill', type: 'fill', source: 'app-countries', paint: { 'fill-color': '#ffffff', 'fill-opacity': 0.004 } }, before);
  map.addLayer({ id: 'app-sat-globe', type: 'raster', source: 'app-sat', paint: { 'raster-opacity': ['interpolate', ['linear'], ['zoom'], 0, 1, 4.8, 1, 7.4, 0], 'raster-fade-duration': 0 } }, 'app-countries-fill');
  map.addLayer({ id: 'app-countries-line', type: 'line', source: 'app-countries', paint: { 'line-color': '#d7ecff', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 0, 0.5, 5, 0.6, 7.2, 0], 'line-width': ['interpolate', ['linear'], ['zoom'], 0, 0.5, 5, 1.1] } }, before);
  map.addLayer({ id: 'app-country-sel', type: 'fill', source: 'app-countries', filter: ['==', ['get', 'id'], ''], paint: { 'fill-color': '#ffffff', 'fill-opacity': 0.22 } }, before);
  map.addSource('app-drill', { type: 'geojson', data: emptyFC(), maxzoom: 13, tolerance: 0.4 });
  map.addLayer({ id: 'app-drill-fill', type: 'fill', source: 'app-drill', paint: { 'fill-color': ['match', ['get', 'col'], ...PALETTE.flatMap((c, i) => [i, c]), '#ccc'], 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 8, 0.7, 13, 0.38, 16, 0.18] } }, before);
  map.addLayer({ id: 'app-drill-line', type: 'line', source: 'app-drill', paint: { 'line-color': '#10202e', 'line-width': ['interpolate', ['linear'], ['zoom'], 3, 0.8, 12, 2], 'line-opacity': 0.8 } }, before);
  map.addLayer({ id: 'app-drill-sel', type: 'line', source: 'app-drill', filter: ['==', ['get', 'id'], ''], paint: { 'line-color': '#ffffff', 'line-width': 3.2 } }, before);
  map.addLayer({ id: 'app-drill-label', type: 'symbol', source: 'app-drill', layout: { 'text-field': ['coalesce', ['get', 'b'], ['get', 'n']], 'text-font': FONT, 'text-size': ['interpolate', ['linear'], ['zoom'], 3, 11, 12, 15], 'text-max-width': 7, 'text-padding': 2 },
    paint: { 'text-color': '#0b1b2b', 'text-halo-color': 'rgba(255,255,255,.88)', 'text-halo-width': 1.6 } });
  const pts = [...CONTINENTS.map(([en, bn, x, y]) => ({ type: 'Feature', properties: { en, bn, k: 'c' }, geometry: { type: 'Point', coordinates: [x, y] } })),
    ...OCEANS.map(([en, bn, x, y]) => ({ type: 'Feature', properties: { en, bn, k: 'o' }, geometry: { type: 'Point', coordinates: [x, y] } }))];
  map.addSource('app-geo-labels', { type: 'geojson', data: { type: 'FeatureCollection', features: pts } });
  map.addLayer({ id: 'app-geo-labels', type: 'symbol', source: 'app-geo-labels', maxzoom: 5.5, layout: { 'text-field': isBn() ? ['get', 'bn'] : ['get', 'en'], 'text-font': FONT, 'text-size': ['case', ['==', ['get', 'k'], 'c'], 17, 13], 'text-letter-spacing': 0.08 },
    paint: { 'text-color': ['case', ['==', ['get', 'k'], 'c'], '#ffffff', '#cfe8ff'], 'text-halo-color': 'rgba(5,25,50,.85)', 'text-halo-width': 1.8, 'text-opacity': ['interpolate', ['linear'], ['zoom'], 3.5, 1, 5.5, 0] } });
  // category results, measure tool, routes
  map.addSource('app-poi', { type: 'geojson', data: emptyFC() });
  map.addLayer({ id: 'app-poi', type: 'circle', source: 'app-poi', paint: { 'circle-radius': 8, 'circle-color': '#ea4335', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2.5 } });
  map.addLayer({ id: 'app-poi-label', type: 'symbol', source: 'app-poi', minzoom: 12, layout: { 'text-field': ['get', 'name'], 'text-font': FONT, 'text-size': 12, 'text-offset': [0, 1.2], 'text-anchor': 'top', 'text-optional': true },
    paint: { 'text-color': '#202124', 'text-halo-color': '#fff', 'text-halo-width': 1.6 } });
  map.addSource('app-measure', { type: 'geojson', data: emptyFC() });
  map.addLayer({ id: 'app-measure-line', type: 'line', source: 'app-measure', filter: ['==', '$type', 'LineString'], paint: { 'line-color': '#e8710a', 'line-width': 4, 'line-dasharray': [2, 1.5] } });
  map.addLayer({ id: 'app-measure-pt', type: 'circle', source: 'app-measure', filter: ['==', '$type', 'Point'], paint: { 'circle-radius': 6, 'circle-color': '#fff', 'circle-stroke-color': '#e8710a', 'circle-stroke-width': 3 } });
  map.addSource('app-route-alt', { type: 'geojson', data: emptyFC() });
  map.addLayer({ id: 'app-route-alt', type: 'line', source: 'app-route-alt', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#8ab4f8', 'line-width': 6, 'line-opacity': 0.9 } });
  map.addSource('app-route', { type: 'geojson', data: emptyFC() });
  map.addLayer({ id: 'app-route-casing', type: 'line', source: 'app-route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': 10 } });
  map.addLayer({ id: 'app-route', type: 'line', source: 'app-route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#1a73e8', 'line-width': 6 } });
}

/* ------------------------------------------------------------ base layer / toggles */
function setBase(kind) {
  S.base = kind; const sat = kind === 'sat';
  map.setLayoutProperty('app-sat', 'visibility', sat ? 'visible' : 'none');
  map.setLayoutProperty('app-sat-globe', 'visibility', sat ? 'none' : 'visible');
  if (map.getLayer('natural_earth')) map.setLayoutProperty('natural_earth', 'visibility', sat ? 'none' : 'visible');
  basemapFills.forEach((id) => { try { map.setLayoutProperty(id, 'visibility', sat ? 'none' : 'visible'); } catch (e) { /* ignore */ } });
  S.terrain = kind === 'terrain';
  try { map.setPaintProperty('app-hillshade', 'hillshade-exaggeration', S.terrain ? 0.75 : 0.3); } catch (e) { /* ignore */ }
  themeLabels(); applyVisibility(); syncTerrain();
  document.querySelectorAll('#layers .types button').forEach((b2) => b2.classList.toggle('on', b2.dataset.base === kind));
}
function syncTerrain() {
  try {
    const z = map.getZoom();
    if (S.terrain && z >= 7 && !map.getTerrain()) map.setTerrain({ source: 'app-dem', exaggeration: 1.6 });
    else if ((!S.terrain || z < 6) && map.getTerrain()) map.setTerrain(null);
  } catch (e) { /* terrain unsupported here */ }
}

/* ------------------------------------------------------------ map events */
let tilted = false;
function bindMapEvents() {
  let satGhost = null; map.on('pitch', () => { if (S.base !== 'sat') return; const on = map.getPitch() > 12; if (on !== satGhost) { satGhost = on; applyVisibility(); } });
  const stopSpin = () => { S.spin = false; };
  ['mousedown', 'touchstart', 'wheel'].forEach((ev) => map.on(ev, stopSpin));
  map.on('click', (e) => onMapClick(e));
  map.on('rotate', () => { $('#compass').style.transform = `rotate(${-map.getBearing() - 90}deg)`; });
  map.on('moveend', () => {
    syncTerrain();
    const z = map.getZoom();
    if (z >= 14.5 && !tilted && map.getPitch() < 20 && !N.on && S.base !== 'sat') { tilted = true; map.easeTo({ pitch: 55, duration: 1200 }); }
    if (z < 12) tilted = false;
    updateOffInfo();
  });
  let last = 0;
  (function spin(ts) {
    if (S.spin && ready && !document.hidden && ts - last > 33 && map.getZoom() < 4.5) { last = ts; const c = map.getCenter(); c.lng -= 0.1; map.jumpTo({ center: c }); }
    requestAnimationFrame(spin);
  })(0);
}

function onMapClick(e) {
  S.spin = false;
  const ll = [e.lngLat.lng, e.lngLat.lat];
  if (N.on) return;
  if (S.pickMode) { const k = S.pickMode; S.pickMode = null; setPoint(k, ll); return; }
  if (S.measure) { addMeasure(ll); return; }
  const hit = (layer) => map.queryRenderedFeatures(e.point, { layers: [layer] })[0];
  if (S.children.length) { const d = hit('app-drill-fill'); if (d) { drill(D.byId[d.properties.id]); return; } }
  const pp = hit('app-poi'); if (pp) { openPoiFeature(pp); return; }
  if (map.getZoom() < 6.2) { const c = hit('app-countries-fill'); if (c) { drill(D.iso[c.properties.id]); return; } }
  if (S.nav.length && map.getZoom() < 7) return;
  const box = [[e.point.x - 12, e.point.y - 12], [e.point.x + 12, e.point.y + 12]];
  const feats = map.queryRenderedFeatures(box).filter((f) => f.layer && !f.layer.id.startsWith('app-'));
  const poi = feats.find((f) => f.sourceLayer === 'poi' && f.properties && (f.properties.name || f.properties['name:latin']));
  if (poi) { const g = poi.geometry.type === 'Point' ? poi.geometry.coordinates : ll; placeAt(g, { title: poi.properties['name:' + (isBn() ? 'bn' : 'en')] || poi.properties.name, tags: {}, kind: `${poi.properties.class || ''} ${poi.properties.subclass || ''}`.trim() }); return; }
  const bld = feats.find((f) => f.sourceLayer === 'building');
  if (bld) { const pr = bld.properties; placeAt(ll, { title: pr.name || T('ভবন', 'Building'), tags: { height: pr.render_height ? `${Math.round(pr.render_height)} m` : '', levels: pr['building:levels'] || '' }, kind: 'building' }); return; }
  placeAt(ll);
}

/* ------------------------------------------------------------ select / drill-down */
function fitFeature(f, extra = {}) {
  const bb = bboxOf(f, f.lv === 0 ? 0.2 : 0.05);
  map.fitBounds(bb, { padding: { top: 150, bottom: S.sheet === 'hidden' ? 70 : 250, left: 30, right: 30 }, duration: 2200, essential: true, maxZoom: 16, ...extra });
}
function select(f, opts = {}) {
  S.sel = f; S.place = null; S.earth = false; S.list = null; if (!f) S.media = null;
  S.sheet = f ? (opts.full ? 'full' : 'peek') : 'hidden';
  if (ready) {
    map.setFilter('app-country-sel', ['==', ['get', 'id'], f && f.lv === 0 ? P(f).id : '']);
    map.setFilter('app-drill-sel', ['==', ['get', 'id'], f && f.lv > 0 ? P(f).id : '']);
  }
  renderSheet(); applySheet();
}
async function drill(f) {
  S.spin = false; clearPin(); clearPois();
  select(f);
  const nav = chain(f);
  await ensureKids(f);
  const kids = kidsOf(f);
  if (!kids.length) { S.nav = nav.slice(0, -1); showDrill(S.nav); fitFeature(f, { pitch: 0 }); renderCrumbs(); renderSheet(); return; }
  S.nav = nav; showDrill(nav); fitFeature(f, { pitch: f.lv >= 1 ? 45 : 0 }); renderCrumbs(); renderSheet();
}
function showDrill(nav) {
  const parent = nav[nav.length - 1];
  const kids = parent ? kidsOf(parent) : [];
  S.children = kids; colourChildren(kids);
  map.getSource('app-drill').setData({ type: 'FeatureCollection', features: kids });
  const iso = nav.length ? nav[0].iso : '';
  map.setFilter('app-countries-fill', iso ? ['!=', ['get', 'id'], iso] : null);
}
function goUp(n) {
  const nav = S.nav.slice(0, n);
  if (n === 0) { S.nav = []; S.children = []; showDrill([]); select(null); renderCrumbs(); map.easeTo({ zoom: Math.min(map.getZoom(), 2.2), pitch: 0, bearing: 0, duration: 1800 }); return; }
  const target = nav[nav.length - 1]; S.nav = nav; select(target); showDrill(nav); fitFeature(target, { pitch: target.lv >= 1 ? 45 : 0 }); renderCrumbs();
}
function renderCrumbs() {
  const el = $('#crumbs');
  if (!S.nav.length) { el.innerHTML = ''; return; }
  const items = [`<button class="crumb" data-i="0">🌍 ${T('বিশ্ব', 'World')}</button>`];
  S.nav.forEach((f, i) => { items.push('<span class="sep">›</span>'); items.push(`<button class="crumb ${i === S.nav.length - 1 ? 'cur' : ''}" data-i="${i + 1}">${esc(nm(f))}</button>`); });
  el.innerHTML = items.join('');
  el.querySelectorAll('.crumb').forEach((b) => b.addEventListener('click', () => { const i = +b.dataset.i; if (i === S.nav.length) { select(S.nav[i - 1]); fitFeature(S.nav[i - 1]); } else goUp(i); }));
  el.scrollLeft = el.scrollWidth;
}
function closeModals() { document.querySelectorAll('.modal').forEach((m) => m.classList.add('hide')); $('#scrim').classList.add('hide'); }
function openModal(id) { closeModals(); $(id).classList.remove('hide'); $('#scrim').classList.remove('hide'); }
window.__back = () => {
  if (window.Planets && Planets.isOpen()) { if (typeof pvFlatClose === 'function' && pvFlatClose()) return true; Planets.close(); return true; }
  if (!$('#lightbox').classList.contains('hide')) { $('#lightbox').classList.add('hide'); return true; }
  if (N.on) { exitNav(); return true; }
  if (!$('#scrim').classList.contains('hide')) { closeModals(); return true; }
  if (S.measure) { endMeasure(); return true; }
  if (!$('#dir').classList.contains('hide')) { closeDir(); return true; }
  if ($('#results').innerHTML) { $('#results').innerHTML = ''; return true; }
  if (S.sheet === 'full') { S.sheet = 'peek'; applySheet(); return true; }
  if (S.sheet !== 'hidden') { clearAll(); return true; }
  if (S.nav.length > 0) { goUp(S.nav.length - 1); return true; }
  return false;
};
function clearAll() { select(null); clearPin(); clearPois(); S.list = null; S.place = null; S.sheet = 'hidden'; renderSheet(); applySheet(); document.querySelectorAll('#chips .on').forEach((c) => c.classList.remove('on')); }

/* ------------------------------------------------------------ sheet shell */
const sheet = $('#sheet');
function applySheet() {
  sheet.className = S.sheet === 'hidden' ? '' : S.sheet;
  document.body.classList.toggle('sheeted', S.sheet !== 'hidden');
  const h = document.querySelector('.hint'); if (h) h.style.visibility = S.sheet === 'peek' ? 'visible' : 'hidden';
}
$('#sheetHead').addEventListener('click', (e) => { if (e.target.closest('button')) return; if (S.sheet === 'peek') S.sheet = 'full'; else if (S.sheet === 'full') S.sheet = 'peek'; applySheet(); });
$('#grab').addEventListener('click', () => { S.sheet = S.sheet === 'full' ? 'peek' : 'full'; applySheet(); });
const row = (k, v) => (v == null || v === '' ? '' : `<div class="row"><div class="k">${k}</div><div class="v">${v}</div></div>`);
const rows = (l) => { const h = l.filter(Boolean).join(''); return h ? `<div class="rows">${h}</div>` : ''; };
const kidBtns = (list) => `<div class="kids">${list.map((n) => `<button class="kid" data-id="${esc(P(n).id)}">${esc(nm(n))}</button>`).join('')}</div>`;
function bindKids(body) { body.querySelectorAll('.kid').forEach((b) => b.addEventListener('click', () => { const t = D.byId[b.dataset.id]; if (t) drill(t); })); }

function dirText(f, par) {
  if (!par) return '';
  const b = bboxOf(par, 0.05), c = f._c; const nx = (c[0] - b[0][0]) / (b[1][0] - b[0][0] || 1), ny = (c[1] - b[0][1]) / (b[1][1] - b[0][1] || 1);
  const ns = ny > 0.66 ? ['উত্তর', 'north'] : ny < 0.34 ? ['দক্ষিণ', 'south'] : null, ew = nx > 0.66 ? ['পূর্ব', 'east'] : nx < 0.34 ? ['পশ্চিম', 'west'] : null;
  const p = [ns, ew].filter(Boolean); if (!p.length) return T('মধ্যভাগ', 'central part');
  return isBn() ? p.map((x) => x[0]).join('-') + 'াংশ' : p.map((x) => x[1]).join('-') + ' part';
}
function descendants(f) { const out = { 1: 0, 2: 0, 3: 0, 4: 0 }; const walk = (g) => { for (const c of kidsOf(g)) { out[c.lv]++; walk(c); } }; if (f.lv > 0) walk(f); else { out[1] = D[1].length; for (const d of D[1]) walk(d); } return out; }

function renderSheet() {
  const head = $('#sheetHead'), body = $('#sheetBody');
  if (S.measure) return renderMeasure();
  if (S.earth) return renderEarth();
  if (S.place) return renderPlace();
  if (S.list) return renderList();
  const f = S.sel;
  if (!f) { head.innerHTML = ''; body.innerHTML = ''; return; }
  const p = P(f), isC = f.lv === 0;
  const lead = isC ? `<span class="flag">${esc(p.flag || '🏳️')}</span>` : `<span class="dot" style="background:${PALETTE[p.col ?? 0]}"></span>`;
  const par = !isC ? chain(f).slice(0, -1).map(nm).join(' › ') : '';
  head.innerHTML = `<div class="h1">${lead}<div><div class="title">${esc(nm(f))}</div>
    <div class="sub">${esc(nm2(f))}${nm2(f) ? ' · ' : ''}${esc(lvName(f))}${par ? ' · ' + esc(par) : ''}</div></div></div>
    <div class="chips">${chips(f).map((c) => `<span class="chip">${c}</span>`).join('')}</div><div class="hint">${T('▲ পুরো তথ্য দেখতে ট্যাপ করুন', '▲ Tap for details')}</div>`;
  const mkey = P(f).id; if (!S.media || S.media.id !== mkey) { S.media = { id: mkey, photos: null, famous: null }; loadAreaMedia(f); }
  body.innerHTML = `<div id="galWrap"></div><h3>${T('বিবরণ ও ইতিহাস', 'About')}</h3><div class="wiki" id="wiki"><span class="note">${T('উইকিপিডিয়া থেকে লোড হচ্ছে…', 'Loading from Wikipedia…')}</span></div><div id="famWrap"></div>` + (isC ? countryBody(f) : unitBody(f));
  body.scrollTop = 0; bindKids(body); applySheet(); loadWiki(f); paintMedia();
}

function chips(f) {
  const p = P(f), c = [];
  if (f.lv === 0) { if (p.cap) c.push(T('রাজধানী: ', 'Capital: ') + esc(p.cap)); if (p.pop) c.push(T('জনসংখ্যা ', 'Pop. ') + bnNum(p.pop)); }
  else { c.push(bnNum(p.area) + ' ' + T('বর্গ কিমি', 'km²')); const k = kidsOf(f).length; if (k) c.push(bnNum(k) + ' ' + T('টি অন্তর্গত এলাকা', 'sub-areas')); }
  return c;
}
function countryBody(f) {
  const p = P(f), bn = isBn();
  const nbrs = (p.borders || []).map((i) => (D.iso[i] ? nm(D.iso[i]) : i)).join(', ');
  const dens = p.pop && p.area ? p.pop / p.area : null, gdpB = p.gdp ? p.gdp / 1000 : null, pc = p.gdp && p.pop ? (p.gdp * 1e6) / p.pop : null;
  let h = `<h3>${T('মূল তথ্য', 'Key facts')}</h3>` + rows([
    row(T('সরকারি নাম', 'Official name'), esc(p.official)), row(T('রাজধানী', 'Capital'), esc(p.cap)),
    row(T('মহাদেশ', 'Continent'), esc(bn ? (CONT_BN[p.cont] || p.cont) : p.cont)), row(T('উপ-অঞ্চল', 'Region'), esc(p.sub)),
    row(T('জনসংখ্যা', 'Population'), p.pop ? `${bnNum(p.pop)} <span class="note">(${T('আনুমানিক', 'est.')} ${p.popyear || ''})</span>` : ''),
    row(T('আয়তন', 'Area'), p.area ? `${bnNum(p.area)} ${T('বর্গ কিমি', 'km²')}` : ''), row(T('জনঘনত্ব', 'Density'), dens ? `${dec(dens)} ${T('জন/বর্গ কিমি', '/km²')}` : ''),
    row(T('জিডিপি', 'GDP'), gdpB ? `${T('প্রায় ', '≈ ')}${dec(gdpB)} ${T('বিলিয়ন মার্কিন ডলার', 'billion USD')} <span class="note">(${p.gdpyear || ''})</span>` : ''),
    row(T('মাথাপিছু জিডিপি', 'GDP per capita'), pc ? `${T('প্রায় ', '≈ ')}${bnNum(pc)} ${T('ডলার', 'USD')}` : ''),
    row(T('আয়ের শ্রেণি', 'Income group'), esc(bn ? (INCOME_BN[p.inc] || p.inc) : (p.inc || '').replace(/^\d\.\s*/, ''))),
    row(T('অর্থনৈতিক শ্রেণি', 'Economy'), esc(bn ? (ECON_BN[p.econ] || p.econ) : (p.econ || '').replace(/^\d\.\s*/, ''))),
    row(T('ভাষা', 'Languages'), esc((p.lang || []).join(', '))), row(T('মুদ্রা', 'Currency'), esc((p.cur || []).join(', '))),
    row(T('ফোন কোড', 'Calling code'), esc(p.idd)), row(T('ইন্টারনেট ডোমেইন', 'Domain'), esc((p.tld || []).join(', '))),
    row(T('প্রতিবেশী দেশ', 'Borders'), esc(nbrs) || (p.land === false ? T('নেই (দ্বীপ/উপকূলীয়)', 'none') : '')),
    row(T('জাতিসংঘ সদস্য', 'UN member'), p.un == null ? '' : (p.un ? T('হ্যাঁ', 'Yes') : T('না', 'No')))]);
  if (isBD(f)) { const d = descendants(f); h += `<h3>${T('প্রশাসনিক বিভাগ', 'Divisions')}</h3>${kidBtns(D[1])}<h3>${T('প্রশাসনিক পরিসংখ্যান', 'Admin units')}</h3>` + rows([
    row(T('বিভাগ', 'Divisions'), bnNum(d[1])), row(T('জেলা', 'Districts'), bnNum(d[2])), row(T('উপজেলা (সিটি এলাকাসহ)', 'Upazilas'), bnNum(d[3])), row(T('ইউনিয়ন/এলাকা', 'Unions'), bnNum(d[4]))]); }
  else { const k = kidsOf(f); h += `<h3>${T('রাজ্য / প্রদেশ / প্রশাসনিক এলাকা', 'States / provinces')}</h3>` + (k.length ? `<div class="note">${bnNum(k.length)} ${T('টি — ম্যাপে ট্যাপ করে ভেতরে ঢুকুন', '— tap on the map to go deeper')}</div>${kidBtns(k)}` : `<div class="note">${T('এই দেশের জন্য স্তর-১ সীমানা ডেটা এখনো লোড হয়নি বা পাওয়া যায়নি।', 'No level-1 boundary data loaded/available for this country.')}</div>`); }
  return h;
}
function unitBody(f) {
  const p = P(f), par = parentOf(f), bn = isBn(); const bd = isBD(f);
  const c = chain(f); const place = c.slice().reverse().map((x) => esc(nm(x))).join(', ');
  const k = kidsOf(f);
  let h = `<h3>${T('অবস্থান ও পরিচিতি', 'Location & identity')}</h3>` + rows([
    row(T('নাম', 'Name'), `${esc(p.b || '')}${p.b ? ' / ' : ''}${esc(p.n)}`), row(T('ধরন', 'Type'), esc(lvName(f))), row(T('অবস্থান', 'Located in'), place),
    row(T('কোন দিকে', 'Direction'), par ? `${esc(nm(par))}${bn ? '-এর ' : ' — '}${dirText(f, par)}` : ''),
    row(T('ভৌগোলিক কেন্দ্র', 'Centre'), `${f._c[1].toFixed(3)}°N, ${f._c[0].toFixed(3)}°E`),
    row(T('আয়তন (ম্যাপ থেকে আনুমানিক)', 'Area (from map)'), `${bnNum(p.area)} ${T('বর্গ কিমি', 'km²')}`),
    bd && f.lv < 4 ? row(T('অন্তর্গত এলাকা', 'Contains'), (() => { const d = descendants(f); return [d[2] && `${bnNum(d[2])} ${T('জেলা', 'districts')}`, d[3] && `${bnNum(d[3])} ${T('উপজেলা', 'upazilas')}`, d[4] && `${bnNum(d[4])} ${T('ইউনিয়ন', 'unions')}`].filter(Boolean).join(', '); })()) : '',
    bd && f.lv === 4 ? row(T('ওয়ার্ড', 'Wards'), T('সাধারণত ৯টি (ইউনিয়ন পরিষদ আইন অনুযায়ী)', 'Usually 9 (by law)')) : '',
    bd ? row(T('প্রশাসনিক কোড (BBS)', 'BBS code'), esc(p.code)) : '',
    p.web ? row(T('সরকারি ওয়েবসাইট', 'Website'), `<a href="https://${esc(p.web)}" target="_blank" rel="noopener">${esc(p.web)}</a>`) : '']);
  if (par && f.lv >= 2) { const sib = kidsOf(par), mine = new Set(vkeys(f)); const nb = sib.filter((s) => s !== f && vkeys(s).some((k2) => mine.has(k2))); if (nb.length) h += `<h3>${T('সংলগ্ন এলাকা', 'Neighbouring areas')}</h3>${kidBtns(nb)}`; }
  if (k.length) h += `<h3>${T('অন্তর্গত এলাকা', 'Sub-areas')} (${bnNum(k.length)})</h3>${kidBtns(k)}`;
  else if (!bd && f._kd) h += `<div class="note">${T('ওপেন সীমানা-ডেটাসেটে এই দেশের জন্য এর নিচের স্তর নেই — আরও ভেতরে যেতে ম্যাপ জুম করুন (রাস্তা, ভবন, জায়গার নাম দেখা যাবে)।', 'Open boundary data for this country stops here — zoom the map in for streets, buildings and place names.')}</div>`;
  return h;
}

/* ------------------------------------------------------------ wikipedia: text, photos, famous places */
const wikiCache = {};
const fetchJ = async (url, ms = 12000) => { const ac = new AbortController(); const t = setTimeout(() => ac.abort(), ms); try { const r = await fetch(url, { signal: ac.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); } finally { clearTimeout(t); } };
const wapi = (host, params) => fetchJ(`https://${host}/w/api.php?` + new URLSearchParams({ format: 'json', origin: '*', action: 'query', ...params }));
async function wikiQuery(host, params) {
  const j = await wapi(host, { redirects: '1', prop: 'extracts|pageimages|info|coordinates|pageprops', ppprop: 'wikibase_item', exintro: '1', explaintext: '1', inprop: 'url', piprop: 'thumbnail', pithumbsize: '480', exlimit: 'max', colimit: 'max', ...params });
  return Object.values((j.query && j.query.pages) || {}).filter((pg) => !pg.missing && pg.extract);
}
async function findWiki(spec) {
  const key = JSON.stringify(spec); if (wikiCache[key] !== undefined) return wikiCache[key];
  let res = null; const tm = spec.textMust || [];
  const okText = (pg) => tm.every((m) => pg.extract.includes(m) || pg.title.includes(m));
  const okNear = (pg) => !spec.near || (pg.coordinates && pg.coordinates[0] && haversine(spec.near, [pg.coordinates[0].lon, pg.coordinates[0].lat]) < (spec.nearKm || 30));
  const notDis = (pg) => !/\(দ্ব্যর্থতা নিরসন\)|may refer to|disambiguation/i.test(pg.extract.slice(0, 220)) && pg.extract.length > 60;
  try {
    for (const [host, titles] of spec.titles || []) { if (!titles.length) continue; const pages = await wikiQuery(host, { titles: titles.join('|') });
      const ok = pages.filter((pg) => notDis(pg) && okText(pg) && okNear(pg)); if (ok.length) { res = { page: ok[0], host }; break; } }
    if (!res) for (const [host, q, must] of spec.search || []) { const pages = await wikiQuery(host, { generator: 'search', gsrsearch: q, gsrlimit: '6', exsentences: '12' }); pages.sort((x, y) => x.index - y.index);
      const hit = pages.find((pg) => must.every((m) => pg.title.includes(m)) && notDis(pg) && okText(pg) && okNear(pg)); if (hit) { res = { page: hit, host }; break; } }
  } catch (e) { res = { error: true }; }
  wikiCache[key] = res; return res;
}
const BAD_IMG = /flag|locator|location|logo|icon|symbol|seal|emblem|coat[ _]of|signature|diagram|chart|graph|commons-|wikidata|ambox|question|edit-|portal|stub|disambig|blank|banner|button|population|climate|demograph|election|template|increase|decrease|steady|\bmaps?\b|cartogram|administrative|\.svg|\.gif|\.tif|\.pdf|\.ogg|\.ogv|\.webm|\.mp3/i;
function mapInfo(pg, order) {
  const ii = pg.imageinfo && pg.imageinfo[0]; if (!ii || !ii.thumburl || ii.width < 480 || ii.height < 300) return null;
  const em = ii.extmetadata || {};
  const cap = ((em.ObjectName && em.ObjectName.value) || pg.title.replace(/^File:/, '').replace(/\.[a-z]+$/i, '').replace(/_/g, ' ')).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  return { src: ii.thumburl, cap: cap.slice(0, 90), page: ii.descriptionurl, i: order && order.has(pg.title) ? order.get(pg.title) : (pg.index || 99) };
}
const IIP = { prop: 'imageinfo', iiprop: 'url|size|extmetadata', iiurlwidth: '640', iiextmetadatafilter: 'ObjectName|ImageDescription' };
async function wikiGallery(host, title) {
  const key = `g|${host}|${title}`; if (wikiCache[key]) return wikiCache[key];
  let out = [];
  try {
    const j = await wapi(host, { titles: title, prop: 'images', imlimit: '120', redirects: '1' });
    const pg = Object.values((j.query && j.query.pages) || {})[0];
    const files = ((pg && pg.images) || []).map((i) => i.title).filter((t) => /\.(jpe?g|png|webp)$/i.test(t) && !BAD_IMG.test(t)).slice(0, 40);
    if (files.length) {
      const j2 = await wapi(host, { titles: files.join('|'), ...IIP }); const order = new Map(files.map((t, i) => [t, i]));
      out = Object.values((j2.query && j2.query.pages) || {}).map((x) => mapInfo(x, order)).filter(Boolean).sort((x, y) => x.i - y.i).slice(0, 16);
    }
  } catch (e) { out = []; }
  return (wikiCache[key] = out);
}
async function commonsNear(ll, radius = 300) {
  const key = `c|${ll[0].toFixed(4)}|${ll[1].toFixed(4)}|${radius}`; if (wikiCache[key]) return wikiCache[key];
  let out = [];
  try {
    const j = await wapi('commons.wikimedia.org', { generator: 'geosearch', ggscoord: `${ll[1]}|${ll[0]}`, ggsradius: String(radius), ggsnamespace: '6', ggslimit: '30', ...IIP });
    out = Object.values((j.query && j.query.pages) || {}).filter((x) => /\.(jpe?g|png|webp)$/i.test(x.title) && !BAD_IMG.test(x.title)).sort((x, y) => (x.index || 0) - (y.index || 0)).map((x) => mapInfo(x)).filter(Boolean).slice(0, 14);
  } catch (e) { out = []; }
  return (wikiCache[key] = out);
}
const BAD_PLACE = /station|\bstop\b|street|avenue|boulevard|\broad\b|school|college|hospital|\bbank\b|company|commune|municipality|village in|\bunion\b|\bward\b|neighbou?rhood/i;
async function famousPlaces(sp) {
  const key = 'f|' + JSON.stringify([sp.cats, sp.ll && sp.ll.map((v) => v.toFixed(2)), sp.q, sp.bbox && sp.bbox.map((v) => v.toFixed(1))]); if (wikiCache[key]) return wikiCache[key];
  const host = 'en.wikipedia.org';
  const base = { prop: 'pageimages|pageviews|description|coordinates|langlinks', piprop: 'thumbnail', pithumbsize: '440', pvipdays: '30', colimit: 'max', lllang: 'bn', lllimit: 'max', redirects: '1' };
  const reqs = [];
  for (const c of sp.cats || []) reqs.push(wapi(host, { ...base, generator: 'categorymembers', gcmtitle: 'Category:' + c, gcmtype: 'page', gcmlimit: '60' }));
  if (sp.ll) reqs.push(wapi(host, { ...base, generator: 'geosearch', ggscoord: `${sp.ll[1]}|${sp.ll[0]}`, ggsradius: '10000', ggslimit: '60' }));
  if (sp.q) reqs.push(wapi(host, { ...base, generator: 'search', gsrsearch: sp.q, gsrnamespace: '0', gsrlimit: '40' }));
  const rs = await Promise.allSettled(reqs); const seen = new Map();
  rs.forEach((r, ri) => {
    if (r.status !== 'fulfilled') return; const isSearch = !!sp.q && ri === reqs.length - 1;
    for (const pg of Object.values((r.value.query && r.value.query.pages) || {})) {
      if (!pg.thumbnail || /^(List of|Category:|Template:|Tourism in)/i.test(pg.title) || /disambiguation|list of/i.test(pg.description || '') || BAD_PLACE.test(pg.description || '')) continue;
      const c = pg.coordinates && pg.coordinates[0]; const ll = c ? [c.lon, c.lat] : null;
      if (isSearch && sp.bbox && !(ll && ll[0] >= sp.bbox[0] && ll[0] <= sp.bbox[2] && ll[1] >= sp.bbox[1] && ll[1] <= sp.bbox[3])) continue;
      const views = Object.values(pg.pageviews || {}).reduce((a, v) => a + (v || 0), 0);
      const ln = pg.langlinks && pg.langlinks[0]; const bn = ln ? (ln['*'] || ln.title || '') : '';
      if (!seen.has(pg.title) || seen.get(pg.title).views < views) seen.set(pg.title, { title: pg.title, bn, desc: pg.description || '', img: pg.thumbnail.source, ll, views });
    }
  });
  const list = [...seen.values()].filter((x) => x.ll).sort((x, y) => y.views - x.views).slice(0, 14);
  return (wikiCache[key] = list);
}
function areaFamousSpec(f) {
  const p = P(f), n = p.n, cats = [];
  if (f.lv === 0) cats.push(`Tourist attractions in ${n}`, `Tourist attractions in the ${n}`, `World Heritage Sites in ${n}`, `World Heritage Sites in the ${n}`);
  else if (isBD(f)) cats.push(`Tourist attractions in ${n} ${['', 'Division', 'District', 'Upazila', 'Union'][f.lv]}`, `Tourist attractions in ${n}`);
  else cats.push(`Tourist attractions in ${n}`);
  const par = f.lv > 0 ? parentOf(f) : null;
  return { cats, ll: f.lv >= 2 ? f._c : null, q: `${n} ${par ? P(par).n : ''} tourist attractions landmarks`.replace(/\s+/g, ' '), bbox: f._bb || fullBbox(f.geometry) };
}
const galHtml = (g) => (g && g.length ? `<h3>${T('ছবি', 'Photos')}</h3><div class="gal">${g.map((x, i) => `<button data-g="${i}"><img loading="lazy" src="${esc(x.src)}" alt=""><em>${esc(x.cap)}</em></button>`).join('')}</div><div class="note">${T('ছবি: উইকিমিডিয়া কমন্স (বিভিন্ন লাইসেন্স) — ট্যাপ করে বড় করুন', 'Photos: Wikimedia Commons (various licences) — tap to enlarge')}</div>` : '');
const famHtml = (l) => (l && l.length ? `<h3>${T('বিখ্যাত স্থান', 'Famous places')}</h3><div class="rail">${l.map((n, i) => `<button class="card big" data-f="${i}"><img loading="lazy" src="${esc(n.img)}" alt=""><div><b>${esc(isBn() && n.bn ? n.bn : n.title)}</b><small>${esc(n.desc)}</small></div></button>`).join('')}</div>` : '');
function openLightbox(x) { $('#lbImg').src = x.src; $('#lbCap').textContent = x.cap; $('#lbLink').href = x.page || '#'; $('#lightbox').classList.remove('hide'); }
function bindGallery(root, list) { root.querySelectorAll('.gal button').forEach((b) => b.addEventListener('click', () => openLightbox(list[+b.dataset.g]))); }
function bindFamous(root, list) {
  root.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => { const n = list[+b.dataset.f]; S.spin = false;
    map.flyTo({ center: n.ll, zoom: 17, pitch: 60, duration: 3400, essential: true });
    placeAt(n.ll, { title: isBn() && n.bn ? n.bn : n.title, kind: n.desc, tags: { wikipedia: `en:${n.title}` }, lines: [], noReverse: false }); }));
}
function paintMedia() {
  const m = S.media; if (!m || !S.sel) return; const g = $('#galWrap'), fm = $('#famWrap');
  if (g && m.photos) { g.innerHTML = galHtml(m.photos); bindGallery(g, m.photos); }
  if (fm && m.famous) { fm.innerHTML = famHtml(m.famous); bindFamous(fm, m.famous); }
}
async function loadAreaMedia(f) {
  const m = S.media;
  findWiki(wikiSpec(f)).then(async (res) => { if (S.media !== m) return; let g = []; if (res && res.page) g = await wikiGallery(res.host, res.page.title); if (S.media !== m) return; m.photos = g; paintMedia(); });
  famousPlaces(areaFamousSpec(f)).then((l) => { if (S.media !== m) return; m.famous = l; paintMedia(); }).catch(() => { /* ignore */ });
}
function wikiSpec(f) {
  const p = P(f);
  if (f.lv === 0) return { titles: isBn() ? [['bn.wikipedia.org', [p.b].filter(Boolean)], ['en.wikipedia.org', [p.n]]] : [['en.wikipedia.org', [p.n]], ['bn.wikipedia.org', [p.b].filter(Boolean)]] };
  const par = parentOf(f);
  if (!isBD(f)) { const pn = par ? P(par).n : ''; return { textMust: [], titles: [['en.wikipedia.org', [p.n, `${p.n}, ${pn}`]]], search: [['en.wikipedia.org', `${p.n} ${pn}`, [p.n.split(' ')[0]]]] }; }
  const b = p.b || '', n = p.n, sfx = ['', 'বিভাগ', 'জেলা', 'উপজেলা', 'ইউনিয়ন'][f.lv], sfxEn = ['', 'Division', 'District', 'Upazila', 'Union'][f.lv];
  const tm = f.lv >= 3 && par && P(par).b ? [P(par).b] : [];
  if (f.lv < 4) {
    const bnT = ['bn.wikipedia.org', b ? [`${b} ${sfx}`] : []], enT = ['en.wikipedia.org', tm.length ? [] : [`${n} ${sfxEn}`, `${n} ${sfxEn}, Bangladesh`]];
    return { textMust: tm, titles: isBn() ? [bnT, enT] : [enT, bnT], search: b ? [['bn.wikipedia.org', `${b} ${sfx} বাংলাদেশ`, [b]]] : [] };
  }
  const pb = par ? (P(par).b || '') : '';
  return { textMust: pb ? [pb] : [], titles: [['bn.wikipedia.org', b ? [`${b} ইউনিয়ন (${pb} উপজেলা)`, `${b} ইউনিয়ন`] : []]], search: b && pb ? [['bn.wikipedia.org', `${b} ইউনিয়ন ${pb} উপজেলা`, [b]]] : [] };
}
const loadWiki = (f) => loadWikiSpec(wikiSpec(f), f);
const wikiParas = (t) => esc(t).replace(/\n{2,}/g, '<br><br>').replace(/\n/g, ' ');
/* Wikidata key facts (population, area, elevation, capital, website …) for any place that has a Wikipedia article */
const WD_UNIT = { Q712226: 'km²', Q11573: 'm', Q828224: 'km', Q35852: 'ha', Q25343: 'm²', Q174728: 'cm' };
async function wdFacts(qid) {
  const key = 'wd|' + qid; if (wikiCache[key] !== undefined) return wikiCache[key];
  let out = null;
  try {
    const j = await fetchJ(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&origin=*&props=claims&ids=${encodeURIComponent(qid)}`);
    const c = ((j.entities || {})[qid] || {}).claims || {};
    const tm = (x) => ((((x.qualifiers || {}).P585 || [])[0] || {}).datavalue || {}).value?.time || '';
    const best = (p) => { const a = (c[p] || []).filter((x) => x.mainsnak && x.mainsnak.datavalue && x.rank !== 'deprecated'); if (!a.length) return null; const pref = a.filter((x) => x.rank === 'preferred'); const pool = pref.length ? pref : a; return pool.slice().sort((x, y) => tm(y).localeCompare(tm(x)))[0]; };
    const all = (p) => (c[p] || []).filter((x) => x.mainsnak && x.mainsnak.datavalue && x.rank !== 'deprecated').map((x) => x.mainsnak.datavalue.value);
    const qty = (p) => { const x = best(p); if (!x) return null; const v = x.mainsnak.datavalue.value; const u = WD_UNIT[String(v.unit || '').split('/').pop()] || ''; return { n: parseFloat(v.amount), u, yr: tm(x) ? parseInt(tm(x).slice(1, 5), 10) : null }; };
    const ent = (p, max = 3) => all(p).filter((v) => v && v.id).slice(0, max).map((v) => v.id);
    const str = (p) => { const x = best(p); return x ? x.mainsnak.datavalue.value : null; };
    const yearOf = (p) => { const x = best(p); const t = x && x.mainsnak.datavalue.value.time; return t ? parseInt(t.slice(1, 5), 10) * (t[0] === '-' ? -1 : 1) : null; };
    const f = { pop: qty('P1082'), area: qty('P2046'), ele: qty('P2044'), inc: yearOf('P571'), web: str('P856'), iso: str('P300'), post: str('P281'), tel: str('P473'),
      capital: ent('P36', 2), tz: ent('P421', 2), type: ent('P31', 2), lang: ent('P37', 4), cur: ent('P38', 2) };
    const ids = [...new Set([...f.capital, ...f.tz, ...f.type, ...f.lang, ...f.cur])].slice(0, 40);
    const lab = {};
    if (ids.length) { const j2 = await fetchJ(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&origin=*&props=labels&languages=en|bn&ids=${ids.join('|')}`); for (const id of ids) { const l = ((j2.entities || {})[id] || {}).labels || {}; lab[id] = { en: l.en && l.en.value, bn: l.bn && l.bn.value }; } }
    out = { f, lab };
  } catch (e) { out = null; }
  return (wikiCache[key] = out);
}
async function wdFill(qid, elId = 'wdf') {
  const el = $('#' + elId); if (!el || !qid) return; const d = await wdFacts(qid); const el2 = $('#' + elId); if (!d || !el2) return;
  const { f, lab } = d; const L = (ids) => ids.map((i) => (lab[i] && (isBn() ? (lab[i].bn || lab[i].en) : lab[i].en)) || '').filter(Boolean).join(', ');
  const q = (x, dg = 0) => (x && isFinite(x.n) ? `${dec(x.n, dg)}${x.u ? ' ' + x.u : ''}${x.yr ? ` (${bnNum(x.yr)})` : ''}` : '');
  const web = f.web && /^https?:\/\//i.test(f.web) ? `<a href="${esc(f.web)}" target="_blank" rel="noopener">${esc(f.web.replace(/^https?:\/\//i, '').replace(/\/$/, ''))}</a>` : '';
  const r = rows([
    row(T('ধরন', 'Type'), esc(L(f.type))), row(T('রাজধানী / প্রশাসনিক কেন্দ্র', 'Capital / seat'), esc(L(f.capital))),
    row(T('জনসংখ্যা', 'Population'), esc(q(f.pop))), row(T('আয়তন', 'Area'), esc(q(f.area, f.area && f.area.n < 100 ? 1 : 0))),
    row(T('সমুদ্রপৃষ্ঠ থেকে উচ্চতা', 'Elevation'), esc(q(f.ele))), row(T('প্রতিষ্ঠা', 'Founded'), f.inc ? bnNum(f.inc) : ''),
    row(T('সরকারি ভাষা', 'Official languages'), esc(L(f.lang))), row(T('মুদ্রা', 'Currency'), esc(L(f.cur))), row(T('সময় অঞ্চল', 'Time zone'), esc(L(f.tz))),
    row(T('ফোন কোড', 'Calling code'), esc(f.tel || '')), row(T('পোস্টাল কোড', 'Postal code'), esc(f.post || '')), row(T('আইএসও কোড', 'ISO code'), esc(f.iso || '')), row(T('ওয়েবসাইট', 'Website'), web)]);
  el2.innerHTML = r ? `<h3>${T('মূল তথ্য (উইকিডেটা)', 'Key facts (Wikidata)')}</h3>${r}` : '';
}
async function loadWikiSpec(spec, f) {
  const el = $('#wiki'); if (!el) return null; const cur = S.sel; const res = await findWiki(spec);
  if (f && S.sel !== cur) return null; const el2 = $('#wiki'); if (!el2) return null;
  if (!res || res.error || !res.page) { el2.innerHTML = `<span class="note">${res && res.error ? T('ইন্টারনেট সংযোগ নেই বা তথ্য আনা যায়নি।', 'Could not load (offline?).') : T('এই স্থানের জন্য উইকিপিডিয়ায় আলাদা নিবন্ধ পাওয়া যায়নি।', 'No Wikipedia article found.')}</span>`; return res; }
  const pg = res.page; let txt = pg.extract.trim(); if (txt.length > 2600) txt = txt.slice(0, txt.lastIndexOf(' ', 2600)) + '…';
  el2.innerHTML = `${pg.thumbnail ? `<img src="${esc(pg.thumbnail.source)}" alt="">` : ''}${wikiParas(txt)}<div id="wdf"></div><div class="src">${T('সূত্র', 'Source')}: <a href="${esc(pg.fullurl)}" target="_blank" rel="noopener">${esc(pg.title)} — Wikipedia</a> (CC BY-SA)</div><button class="morebtn" id="wikiMore">${T('আরও পড়ুন ▾', 'Read more ▾')}</button>`;
  const qid = pg.pageprops && pg.pageprops.wikibase_item; if (qid) wdFill(qid);
  const mb = $('#wikiMore'); if (mb) mb.onclick = async () => {
    mb.textContent = T('লোড হচ্ছে…', 'Loading…');
    try {
      const j = await wapi(res.host, { titles: pg.title, prop: 'extracts', explaintext: '1', exsectionformat: 'wiki', redirects: '1' });
      let full = (Object.values((j.query && j.query.pages) || {})[0] || {}).extract || ''; const lines = full.split('\n'); const out = []; let n = 0;
      for (const ln of lines) { const h = ln.match(/^=+\s*(.+?)\s*=+$/); if (h) { if (/^(references|external links|see also|notes|further reading|bibliography|sources|citations|footnotes|সূত্র|তথ্যসূত্র|বহিঃসংযোগ|আরও দেখুন|টীকা|পাদটীকা)$/i.test(h[1])) break; out.push(`<h4>${esc(h[1])}</h4>`); } else if (ln.trim()) { out.push(`<p>${esc(ln)}</p>`); n += ln.length; } if (n > 14000) break; }
      const cur2 = $('#wiki'); if (cur2) cur2.innerHTML = `${out.join('')}<div id="wdf"></div><div class="src">${T('সূত্র', 'Source')}: <a href="${esc(pg.fullurl)}" target="_blank" rel="noopener">${esc(pg.title)} — Wikipedia</a> (CC BY-SA)</div>`;
      if (qid) wdFill(qid);
    } catch (e) { mb.textContent = T('আনা যায়নি — আবার চেষ্টা করুন', 'Failed — tap to retry'); }
  };
  return res;
}

/* ------------------------------------------------------------ pins & places */
let pin = null, meMarker = null;
function setPin(ll) { clearPin(); const el = document.createElement('div'); el.className = 'pin'; pin = new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat(ll).addTo(map); }
function clearPin() { if (pin) { pin.remove(); pin = null; } }
const googleUrl = (ll) => `https://www.openstreetmap.org/?mlat=${ll[1].toFixed(6)}&mlon=${ll[0].toFixed(6)}#map=17/${ll[1].toFixed(5)}/${ll[0].toFixed(5)}`;
const TAGNAMES = { opening_hours: ['খোলার সময়', 'Opening hours'], phone: ['ফোন', 'Phone'], 'contact:phone': ['ফোন', 'Phone'], website: ['ওয়েবসাইট', 'Website'], 'contact:website': ['ওয়েবসাইট', 'Website'],
  email: ['ইমেইল', 'Email'], cuisine: ['খাবারের ধরন', 'Cuisine'], brand: ['ব্র্যান্ড', 'Brand'], operator: ['পরিচালক', 'Operator'], wheelchair: ['হুইলচেয়ার', 'Wheelchair'],
  internet_access: ['ইন্টারনেট', 'Internet'], height: ['উচ্চতা', 'Height'], levels: ['তলা', 'Levels'], 'building:levels': ['তলা', 'Levels'], start_date: ['নির্মাণ/শুরু', 'Opened'],
  description: ['বিবরণ', 'Description'], religion: ['ধর্ম', 'Religion'], capacity: ['ধারণক্ষমতা', 'Capacity'], fee: ['ফি', 'Fee'], stars: ['স্টার', 'Stars'], ele: ['সমুদ্রপৃষ্ঠ থেকে উচ্চতা', 'Elevation'] };

async function placeAt(ll, preset) {
  S.spin = false; S.sel = null; S.earth = false; S.list = null;
  const my = S.place = { ll, title: preset?.title || T('নির্বাচিত স্থান', 'Dropped pin'), kind: preset?.kind || '', lines: preset?.lines || [], tags: preset?.tags || {}, address: preset?.address || {}, osm: preset?.osm || '', loading: !preset?.noReverse, nearby: null, wiki: null, photos: null, famous: null, area: preset?.area || null };
  S.sheet = 'peek'; setPin(ll); renderSheet(); applySheet();
  const tasks = [];
  const rev = !preset?.noReverse ? (async () => {
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${ll[1]}&lon=${ll[0]}&zoom=18&addressdetails=1&extratags=1&namedetails=1&accept-language=${isBn() ? 'bn,en' : 'en'}`);
      const j = await r.json(); if (S.place !== my) return;
      my.loading = false; if (!preset?.title || preset.title === T('ভবন', 'Building')) my.title = j.name || (j.address && (j.address.road || j.address.suburb || j.address.city || j.address.village || j.address.county)) || my.title;
      my.lines = [j.display_name].filter(Boolean); my.address = j.address || {}; my.tags = { ...(j.extratags || {}), ...my.tags };
      if (!my.kind) my.kind = [j.category, j.type].filter(Boolean).join(' / ');
      my.osm = j.osm_type && j.osm_id ? `https://www.openstreetmap.org/${j.osm_type}/${j.osm_id}` : '';
    } catch (e) { my.loading = false; my.lines = [T('ঠিকানা আনা যায়নি (ইন্টারনেট?)', 'Could not load address (offline?)')]; }
  })() : Promise.resolve();
  tasks.push(rev.then(() => { if (S.place === my) renderSheet(); }));
  if (!my.area) tasks.push(loadNearby(ll).then((n) => { if (S.place === my) my.nearby = n; }));
  tasks.push(rev.then(() => loadPlaceMedia(my)));
  await Promise.all(tasks); if (S.place === my) renderSheet();
}

const LANDMARKISH = /tourism|historic|man_made|attraction|monument|museum|castle|temple|mosque|church|palace|tower|stadium|university|park|library|fort|zoo|garden|shrine|cathedral|bridge|memorial|ruins|beach|waterfall|lake|mountain|peak|airport|station/i;
function placeFamousSpec(my) {
  let bb = null; const b = my.area && my.area.bbox;
  if (b) bb = [Math.min(b[0][0], b[1][0]), Math.min(b[0][1], b[1][1]), Math.max(b[0][0], b[1][0]), Math.max(b[0][1], b[1][1])];
  const small = !bb || (bb[2] - bb[0] < 1.5 && bb[3] - bb[1] < 1.5);
  return { cats: [`Tourist attractions in ${my.title}`], ll: small ? my.ll : null, q: `${my.title} ${(my.area && my.area.sub ? my.area.sub.split(',').pop().trim() : '')} tourist attractions landmarks`.replace(/\s+/g, ' '), bbox: bb };
}
async function loadPlaceMedia(my) {
  try {
    let host = null, title = null; const tag = my.tags.wikipedia; const hadTag = !!tag;
    if (tag && /^[a-z-]+:/.test(tag)) { const [lang, ...rest] = tag.split(':'); host = `${lang}.wikipedia.org`; title = rest.join(':'); }
    else if (my.title && (my.area || LANDMARKISH.test(`${my.kind} ${my.title}`))) {
      const first = my.title.split(/[\s,]+/)[0]; const hs = isBn() ? ['bn.wikipedia.org', 'en.wikipedia.org'] : ['en.wikipedia.org', 'bn.wikipedia.org'];
      const country = my.area && my.area.sub ? my.area.sub.split(',').pop().trim() : '';
      const res = await findWiki({ titles: hs.map((h) => [h, [my.title]]), search: [['en.wikipedia.org', `${my.title} ${country}`.trim(), [first]]], near: my.ll, nearKm: my.area ? 80 : 25 });
      if (res && res.page) { host = res.host; title = res.page.title; my.tags.wikipedia = `${host.split('.')[0]}:${title}`; }
    }
    if (S.place !== my) return;
    if (my.tags.wikipedia && !hadTag) renderSheet();
    const famP = my.area ? famousPlaces(placeFamousSpec(my)).then((fl) => { if (S.place === my) { my.famous = fl; paintPlaceMedia(my); } }).catch(() => { /* ignore */ }) : null;
    let g = host ? await wikiGallery(host, title) : [];
    if (g.length < 5) { const c = await commonsNear(my.ll, my.area ? 3000 : 250); const have = new Set(g.map((x) => x.src)); g = g.concat(c.filter((x) => !have.has(x.src))).slice(0, 16); }
    if (S.place === my) { my.photos = g; paintPlaceMedia(my); }
    if (famP) await famP;
  } catch (e) { /* ignore */ }
}
function paintPlaceMedia(my) {
  if (S.place !== my) return; const g = $('#galWrap'), f = $('#famWrap');
  if (g && my.photos) { g.innerHTML = galHtml(my.photos); bindGallery(g, my.photos); }
  if (f && my.famous) { f.innerHTML = famHtml(my.famous); bindFamous(f, my.famous); }
}
async function loadNearby(ll) {
  try {
    const host = isBn() ? 'bn.wikipedia.org' : 'en.wikipedia.org';
    const u = `https://${host}/w/api.php?` + new URLSearchParams({ format: 'json', origin: '*', action: 'query', generator: 'geosearch', ggscoord: `${ll[1]}|${ll[0]}`, ggsradius: '2000', ggslimit: '10', prop: 'pageimages|coordinates|description', piprop: 'thumbnail', pithumbsize: '240', colimit: '10' });
    const j = await (await fetch(u)).json();
    return Object.values((j.query && j.query.pages) || {}).sort((a, b) => (a.index || 0) - (b.index || 0)).map((p) => ({ title: p.title, desc: p.description || '', img: p.thumbnail && p.thumbnail.source, ll: p.coordinates && [p.coordinates[0].lon, p.coordinates[0].lat], host })).filter((p) => p.ll);
  } catch (e) { return []; }
}

function renderPlace() {
  const pl = S.place, ex = pl.tags || {}, a = pl.address || {};
  const head = $('#sheetHead'), body = $('#sheetBody');
  head.innerHTML = `<div class="h1"><span class="flag">📍</span><div><div class="title">${esc(pl.title)}</div><div class="sub">${pl.loading ? T('ঠিকানা খোঁজা হচ্ছে…', 'Looking up…') : esc(pl.kind || (pl.lines[0] || '').split(',').slice(0, 2).join(','))}</div></div></div>
    <div class="btnrow"><button class="act" id="pDir">➤ ${T('রুট', 'Directions')}</button><button class="act green" id="pStart">▶ ${T('শুরু করুন', 'Start')}</button><button class="act ghost" id="pShare">⇪ ${T('শেয়ার', 'Share')}</button></div><div class="hint">${T('▲ বিস্তারিত', '▲ Details')}</div>`;
  const addr = ['house_number', 'road', 'neighbourhood', 'suburb', 'city_district', 'city', 'town', 'village', 'county', 'state', 'postcode', 'country'].filter((k) => a[k]).map((k) => row(esc(k.replace('_', ' ')), esc(a[k])));
  const info = Object.keys(TAGNAMES).filter((k) => ex[k]).map((k) => row(T(...TAGNAMES[k]), /^https?:\/\//.test(ex[k]) ? `<a href="${esc(ex[k])}">${esc(ex[k])}</a>` : (k.includes('phone') ? `<a href="tel:${esc(ex[k])}">${esc(ex[k])}</a>` : esc(ex[k]))));
  const near = pl.nearby || [];
  let h = `<div id="galWrap">${galHtml(pl.photos)}</div>`;
  if (ex.wikipedia) h += `<h3>${T('বিবরণ', 'About')}</h3><div class="wiki" id="wiki"><span class="note">…</span></div>`;
  h += `<div id="famWrap">${famHtml(pl.famous)}</div>`;
  h += `<h3>${pl.area ? T('অবস্থান', 'Located in') : T('ঠিকানা', 'Address')}</h3>` + (rows(addr) || `<div class="note">${esc(pl.lines.join(' '))}</div>`);
  if (info.length) h += `<h3>${T('তথ্য', 'Info')}</h3>${rows(info)}`;
  if (near.length) h += `<h3>${T('কাছাকাছি উল্লেখযোগ্য স্থান', 'Notable places nearby')}</h3><div class="rail">${near.map((n, i) => `<button class="card" data-n="${i}">${n.img ? `<img src="${esc(n.img)}" alt="">` : '<div class="ph"></div>'}<div>${esc(n.title)}<small>${esc(n.desc)}</small></div></button>`).join('')}</div>`;
  h += `<h3>${T('অবস্থান', 'Location')}</h3>` + rows([row(T('অক্ষাংশ, দ্রাঘিমাংশ', 'Lat, Lon'), `${pl.ll[1].toFixed(6)}, ${pl.ll[0].toFixed(6)} <button class="mini" id="pCopy">${T('কপি', 'Copy')}</button>`), pl.osm ? row('OpenStreetMap', `<a href="${esc(pl.osm)}">${T('দেখুন ↗', 'Open ↗')}</a>`) : '']);
  body.innerHTML = h; bindGallery(body, pl.photos || []); bindFamous(body, pl.famous || []);
  $('#pDir').onclick = () => { setPoint('B', pl.ll, pl.title, { calc: false }); openDir(); if (!R.A) useMyLocationAsA(); };
  $('#pStart').onclick = async () => { setPoint('B', pl.ll, pl.title, { calc: false }); openDir(); await useMyLocationAsA({ calc: false }); if (R.A) { await calcRoutes(); if (R.routes.length) startNav(false); } };
  $('#pShare').onclick = () => shareText(`${pl.title}\n${googleUrl(pl.ll)}`);
  const cp = $('#pCopy'); if (cp) cp.onclick = () => { try { navigator.clipboard.writeText(`${pl.ll[1].toFixed(6)}, ${pl.ll[0].toFixed(6)}`); toast(T('কপি হয়েছে', 'Copied')); } catch (e) { toast('—'); } };
  body.querySelectorAll('.card[data-n]').forEach((c) => c.addEventListener('click', () => { const n = near[+c.dataset.n]; map.flyTo({ center: n.ll, zoom: 17, pitch: 60, duration: 3000, essential: true }); placeAt(n.ll, { title: n.title, kind: n.desc, tags: { wikipedia: `${n.host.split('.')[0]}:${n.title}` }, lines: [], noReverse: false }); }));
  if (ex.wikipedia) loadWikiTag(ex.wikipedia);
  applySheet();
}
function shareText(t) { if (window.Android) window.Android.share(t); else if (navigator.share) navigator.share({ text: t }); else toast(t); }
async function loadWikiTag(tag) {
  const [lang, ...rest] = tag.split(':'); const title = rest.join(':') || lang; const host = rest.length ? `${lang}.wikipedia.org` : 'en.wikipedia.org';
  await loadWikiSpec({ titles: [[host, [title]], ['en.wikipedia.org', [title]]] }, null);
}

function renderEarth() {
  $('#sheetHead').innerHTML = `<div class="h1"><span class="flag">🌍</span><div><div class="title">${T('পৃথিবী', 'Earth')}</div><div class="sub">${T('আমাদের গ্রহ', 'Our planet')}</div></div></div>`;
  $('#sheetBody').innerHTML = `<h3>${T('মূল তথ্য', 'Key facts')}</h3>` + rows([
    row(T('মোট পৃষ্ঠতল', 'Surface area'), T('প্রায় ৫১ কোটি ১০ লক্ষ বর্গ কিমি', '≈ 510.1 million km²')), row(T('স্থল / জল', 'Land / water'), T('প্রায় ২৯% স্থল, ৭১% জল', '≈ 29% land, 71% water')),
    row(T('বিষুবীয় পরিধি', 'Circumference'), T('প্রায় ৪০,০৭৫ কিমি', '≈ 40,075 km')), row(T('ব্যাস', 'Diameter'), T('প্রায় ১২,৭৪২ কিমি', '≈ 12,742 km')),
    row(T('বয়স', 'Age'), T('প্রায় ৪৫৪ কোটি বছর', '≈ 4.54 billion years')), row(T('মহাদেশ', 'Continents'), T('৭টি', '7')), row(T('মহাসাগর', 'Oceans'), T('৫টি', '5')),
    row(T('এই ম্যাপে দেশ/ভূখণ্ড', 'Countries/territories'), bnNum(D[0].length)),
    row(T('সর্বোচ্চ স্থান', 'Highest point'), T('মাউন্ট এভারেস্ট, প্রায় ৮,৮৪৯ মি', 'Everest ≈ 8,849 m')), row(T('গভীরতম স্থান', 'Deepest point'), T('মারিয়ানা ট্রেঞ্চ, প্রায় ১০,৯৩৫ মি', 'Mariana Trench ≈ 10,935 m'))])
    + `<h3>${T('বিবরণ', 'About')}</h3><div class="wiki" id="wiki"></div>`;
  loadWikiSpec({ titles: [[isBn() ? 'bn.wikipedia.org' : 'en.wikipedia.org', [isBn() ? 'পৃথিবী' : 'Earth']]] }, null); applySheet();
}

/* ------------------------------------------------------------ categories (Overpass) */
const CATS = [
  ['restaurant', '🍴', 'রেস্তোরাঁ', 'Restaurants', ['amenity~"^(restaurant|fast_food|food_court)$"']],
  ['cafe', '☕', 'ক্যাফে', 'Cafes', ['amenity=cafe']],
  ['hotel', '🏨', 'হোটেল', 'Hotels', ['tourism~"^(hotel|guest_house|hostel|motel)$"']],
  ['fuel', '⛽', 'ফুয়েল পাম্প', 'Fuel', ['amenity=fuel']],
  ['pharmacy', '💊', 'ফার্মেসি', 'Pharmacies', ['amenity=pharmacy']],
  ['hospital', '🏥', 'হাসপাতাল', 'Hospitals', ['amenity~"^(hospital|clinic)$"']],
  ['atm', '🏧', 'এটিএম/ব্যাংক', 'ATM & banks', ['amenity~"^(atm|bank)$"']],
  ['shop', '🛒', 'শপিং', 'Shopping', ['shop~"^(supermarket|mall|department_store|convenience)$"']],
  ['park', '🌳', 'পার্ক', 'Parks', ['leisure~"^(park|garden)$"']],
  ['worship', '🕌', 'উপাসনালয়', 'Worship', ['amenity=place_of_worship']],
  ['school', '🎓', 'স্কুল/কলেজ', 'Education', ['amenity~"^(school|college|university)$"']],
  ['station', '🚆', 'স্টেশন', 'Stations', ['railway=station', 'public_transport=station']],
  ['airport', '✈', 'বিমানবন্দর', 'Airports', ['aeroway=aerodrome']],
  ['sight', '🏛', 'দর্শনীয় স্থান', 'Sights', ['tourism~"^(attraction|museum|viewpoint|zoo)$"', 'historic~"^(monument|castle|memorial|ruins)$"']]];
function renderChips() {
  $('#chips').innerHTML = CATS.map(([k, ic, bn, en]) => `<button class="chipbtn ${S.cat === k ? 'on' : ''}" data-k="${k}">${ic} ${isBn() ? bn : en}</button>`).join('');
  $('#chips').querySelectorAll('.chipbtn').forEach((b) => b.addEventListener('click', () => runCategory(b.dataset.k)));
}
function clearPois() { S.cat = null; S.list = null; if (ready) map.getSource('app-poi').setData(emptyFC()); }
async function runCategory(k) {
  if (S.cat === k) { clearPois(); clearAll(); renderChips(); return; }
  if (map.getZoom() < 11) { toast(T('আগে ম্যাপ জুম করে শহর/এলাকা দেখান', 'Zoom in to a city or area first')); return; }
  S.spin = false; clearPin(); S.cat = k; renderChips();
  const cat = CATS.find((c) => c[0] === k); const b = map.getBounds();
  const bbox = `${b.getSouth().toFixed(5)},${b.getWest().toFixed(5)},${b.getNorth().toFixed(5)},${b.getEast().toFixed(5)}`;
  const q = `[out:json][timeout:25];(${cat[4].map((f) => `nwr[${f}](${bbox});`).join('')});out center 120;`;
  S.place = null; S.sel = null; S.list = { cat: k, loading: true, items: [] }; S.sheet = 'peek'; renderSheet(); applySheet();
  try {
    const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
    const j = await r.json(); const c = map.getCenter();
    const items = (j.elements || []).map((e) => { const ll = e.type === 'node' ? [e.lon, e.lat] : e.center ? [e.center.lon, e.center.lat] : null; const t = e.tags || {};
      return ll && { ll, name: t['name:' + (isBn() ? 'bn' : 'en')] || t.name || t.brand || cat[isBn() ? 2 : 3], tags: t, d: haversine([c.lng, c.lat], ll), osm: `https://www.openstreetmap.org/${e.type}/${e.id}` }; }).filter(Boolean).sort((a, b) => a.d - b.d).slice(0, 80);
    if (S.cat !== k) return;
    S.list = { cat: k, loading: false, items };
    map.getSource('app-poi').setData({ type: 'FeatureCollection', features: items.map((it, i) => ({ type: 'Feature', properties: { name: it.name, i }, geometry: { type: 'Point', coordinates: it.ll } })) });
  } catch (e) { S.list = { cat: k, loading: false, items: [], error: true }; }
  renderSheet();
}
function openPoiFeature(f) { const it = S.list && S.list.items[f.properties.i]; if (it) openListItem(it); }
function openListItem(it) {
  map.flyTo({ center: it.ll, zoom: Math.max(map.getZoom(), 16.5), pitch: 55, duration: 2500, essential: true });
  const t = it.tags; const a = {}; ['addr:housenumber', 'addr:street', 'addr:city', 'addr:postcode'].forEach((k) => { if (t[k]) a[k.replace('addr:', '')] = t[k]; });
  const keep = S.list; placeAt(it.ll, { title: it.name, kind: t.cuisine || t.amenity || t.shop || t.tourism || t.leisure || '', tags: t, address: a.street ? { house_number: a.housenumber, road: a.street, city: a.city, postcode: a.postcode } : {}, osm: it.osm, noReverse: true }); S.list = keep;
}
function renderList() {
  const L = S.list, cat = CATS.find((c) => c[0] === L.cat);
  $('#sheetHead').innerHTML = `<div class="h1"><span class="flag">${cat[1]}</span><div><div class="title">${isBn() ? cat[2] : cat[3]}</div><div class="sub">${L.loading ? T('খোঁজা হচ্ছে…', 'Searching…') : L.error ? T('তথ্য আনা যায়নি (ইন্টারনেট?)', 'Could not load (offline?)') : `${bnNum(L.items.length)} ${T('টি ফলাফল (এই এলাকায়)', 'results in this area')}`}</div></div></div><div class="hint">${T('▲ তালিকা দেখুন', '▲ See list')}</div>`;
  $('#sheetBody').innerHTML = L.items.map((it, i) => `<button class="li" data-i="${i}"><span class="si">${cat[1]}</span><div>${esc(it.name)}<small>${esc([it.tags['addr:street'], it.tags.cuisine, it.tags.opening_hours].filter(Boolean).join(' · '))}</small></div><em>${fmtKm(it.d)}</em></button>`).join('') || `<div class="note">${L.loading ? '' : T('এই এলাকায় কিছু পাওয়া যায়নি। ম্যাপ সরিয়ে বা জুম আউট করে আবার চেষ্টা করুন।', 'Nothing found here. Move or zoom out and retry.')}</div>`;
  $('#sheetBody').querySelectorAll('.li').forEach((b) => b.addEventListener('click', () => openListItem(L.items[+b.dataset.i]))); applySheet();
}

/* ------------------------------------------------------------ geocoding search */
const KEYICON = { tourism: '🏛', historic: '🏛', man_made: '🗼', building: '🏢', amenity: '📍', leisure: '🌳', aeroway: '✈', railway: '🚆', natural: '⛰', highway: '🛣', place: '🏙', boundary: '🗺', shop: '🛍' };
async function geocode(q) {
  const c = map.getCenter(); let items = [];
  try {
    const j = await (await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=8&lat=${c.lat.toFixed(2)}&lon=${c.lng.toFixed(2)}&lang=en`)).json();
    items = (j.features || []).map((f) => { const p = f.properties;
      const sub = [p.street && `${p.housenumber || ''} ${p.street}`.trim(), p.district, p.city, p.state, p.postcode, p.country].filter(Boolean).join(', ');
      return { title: p.name || sub, sub, ll: f.geometry.coordinates, bbox: p.extent ? [[p.extent[0], p.extent[3]], [p.extent[2], p.extent[1]]] : null, key: p.osm_key, value: p.osm_value, type: p.type,
        osm: p.osm_type && p.osm_id ? `https://www.openstreetmap.org/${{ N: 'node', W: 'way', R: 'relation' }[p.osm_type]}/${p.osm_id}` : '' }; });
  } catch (e) { /* fall through to Nominatim */ }
  if (!items.length) {
    const j = await (await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(q)}&limit=8&addressdetails=1&accept-language=${isBn() ? 'bn,en' : 'en'}`)).json();
    items = j.map((r) => { const parts = r.display_name.split(', '); return { title: r.name || parts[0], sub: parts.slice(1).join(', '), ll: [+r.lon, +r.lat], bbox: r.boundingbox ? [[+r.boundingbox[2], +r.boundingbox[0]], [+r.boundingbox[3], +r.boundingbox[1]]] : null,
      key: r.category, value: r.type, type: r.type, osm: r.osm_type && r.osm_id ? `https://www.openstreetmap.org/${r.osm_type}/${r.osm_id}` : '' }; });
  }
  return items;
}
function attachSearch(input, box, onPick, extras) {
  let timer = 0, seq = 0;
  const showExtras = () => {
    if (!extras) return; const list = extras();
    box.innerHTML = list.map((x, i) => `<button class="sr ${x.cls || ''}" data-x="${i}"><span class="si">${x.icon}</span><div><b>${esc(x.title)}</b>${x.sub ? `<span class="s">${esc(x.sub)}</span>` : ''}</div></button>`).join('');
    box.querySelectorAll('.sr').forEach((b) => b.addEventListener('click', () => { box.innerHTML = ''; input.blur(); list[+b.dataset.x].run(); }));
  };
  if (extras) input.addEventListener('focus', () => { try { input.select(); } catch (e) { /* ignore */ } showExtras(); });
  async function run(q) {
    if (q.length < 2) return; const my = ++seq; box.innerHTML = `<div class="sr note">${T('খোঁজা হচ্ছে…', 'Searching…')}</div>`;
    try {
      const items = await geocode(q); if (my !== seq) return;
      if (!items.length) { box.innerHTML = `<div class="sr note">${T('কিছু পাওয়া যায়নি', 'No results')}</div>`; return; }
      box.innerHTML = items.map((it, i) => `<button class="sr" data-i="${i}"><span class="si">${KEYICON[it.key] || '📍'}</span><div><b>${esc(it.title)}</b><span class="s">${esc(it.sub)}</span></div></button>`).join('');
      box.querySelectorAll('.sr').forEach((b) => b.addEventListener('click', () => { const it = items[+b.dataset.i]; box.innerHTML = ''; input.value = it.title; input.blur(); pushRecent(it); onPick(it); }));
    } catch (e) { box.innerHTML = `<div class="sr note">${T('সার্চ করা যায়নি (ইন্টারনেট নেই?)', 'Search failed (offline?)')}</div>`; }
  }
  input.addEventListener('input', () => { clearTimeout(timer); const q = input.value.trim(); if (q.length < 2) { if (!q) showExtras(); else box.innerHTML = ''; return; } timer = setTimeout(() => run(q), 420); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { clearTimeout(timer); run(input.value.trim()); input.blur(); } });
}
function gotoItem(it) {
  S.spin = false; clearPois();
  const landmark = ['tourism', 'historic', 'man_made'].includes(it.key);
  const area = ['place', 'boundary'].includes(it.key) || ['city', 'state', 'country', 'county', 'district'].includes(it.type);
  const pad = { top: 150, bottom: 260, left: 30, right: 30 };
  if (landmark && S.base !== 'sat') { setBase('sat'); toast(T('স্যাটেলাইট ভিউ চালু হয়েছে (লেয়ার বাটন থেকে বদলানো যাবে)', 'Satellite view on (change it from the layers button)'), 3800); }
  if (it.bbox && (it.bbox[1][0] - it.bbox[0][0] > 0 || it.bbox[1][1] - it.bbox[0][1] > 0)) {
    map.fitBounds(it.bbox, { padding: pad, duration: 3000, maxZoom: landmark ? 18.5 : 17, pitch: area ? 35 : 62, essential: true });
  } else map.flyTo({ center: it.ll, zoom: 17.5, pitch: 62, duration: 3200, essential: true });
  placeAt(it.ll, { title: it.title, kind: area ? [it.type || it.value || '', (it.sub || '').split(',').pop().trim()].filter(Boolean).join(' · ') : [it.key, it.value].filter(Boolean).join(' / '), lines: [it.sub], osm: it.osm, noReverse: area, area: area ? { bbox: it.bbox, sub: it.sub } : null });
}

/* ------------------------------------------------------------ directions */
const R = { A: null, B: null, an: '', bn: '', mode: 'car', routes: [], sel: 0 };
const OSRM = { car: 'routed-car', bike: 'routed-bike', foot: 'routed-foot', run: 'routed-foot' };
const RUN_FACTOR = 0.5; // running ≈ 10 km/h, OSRM foot ≈ 5 km/h
const N = { on: false, sim: false, muted: false, line: [], cum: [], total: 0, steps: [], stepStart: [], seg: 0, spoken: {}, watch: null, timer: null, off: 0, rerouting: false, heading: 0, route: null, simAlong: 0 };
const bearing = (a, b) => { const r = Math.PI / 180, y = Math.sin((b[0] - a[0]) * r) * Math.cos(b[1] * r), x = Math.cos(a[1] * r) * Math.sin(b[1] * r) - Math.sin(a[1] * r) * Math.cos(b[1] * r) * Math.cos((b[0] - a[0]) * r); return (Math.atan2(y, x) / r + 360) % 360; };
const coordStr = (ll) => `${ll[1].toFixed(5)}, ${ll[0].toFixed(5)}`;
let abMarkers = [];
function clearAB() { abMarkers.forEach((m) => m.remove()); abMarkers = []; }
function drawAB() { clearAB(); for (const k of ['A', 'B']) if (R[k]) { const el = document.createElement('div'); el.className = 'ab ' + k.toLowerCase(); el.textContent = k; abMarkers.push(new maplibregl.Marker({ element: el }).setLngLat(R[k]).addTo(map)); } }
function openDir() { S.spin = false; $('#dir').classList.remove('hide'); $('#top').classList.add('hide'); $('#fabDir').classList.add('hide'); S.sheet = 'hidden'; applySheet(); syncModes(); }
function closeDir() { $('#dir').classList.add('hide'); $('#top').classList.remove('hide'); $('#fabDir').classList.remove('hide'); clearRouteLines(); clearAB(); R.A = R.B = null; $('#inA').value = ''; $('#inB').value = ''; $('#dOut').innerHTML = ''; S.pickMode = null; }
function clearRouteLines() { if (!ready) return; map.getSource('app-route').setData(emptyFC()); map.getSource('app-route-alt').setData(emptyFC()); }
function syncModes() { document.querySelectorAll('#modes button').forEach((b) => b.classList.toggle('on', b.dataset.m === R.mode)); }
function setPoint(which, ll, name, opts = {}) {
  R[which] = ll; R[which === 'A' ? 'an' : 'bn'] = name || coordStr(ll); $(which === 'A' ? '#inA' : '#inB').value = name || coordStr(ll); drawAB();
  if (opts.calc !== false && R.A && R.B) calcRoutes();
}
function useMyLocation(which, opts = {}) {
  return new Promise((res) => {
    if (!navigator.geolocation) { toast(T('এই ডিভাইসে লোকেশন সুবিধা নেই', 'Location is not available on this device')); res(false); return; }
    toast(T('আপনার অবস্থান খোঁজা হচ্ছে…', 'Finding your location…'), 1600);
    navigator.geolocation.getCurrentPosition((pos) => { const ll = [pos.coords.longitude, pos.coords.latitude]; showMe(ll); setPoint(which, ll, T('আপনার অবস্থান', 'Your location'), opts); res(true); },
      () => { toast(T('অবস্থান পাওয়া যায়নি — ফোনের লোকেশন (GPS) চালু ও অনুমতি দিন, অথবা জায়গার নাম লিখুন', 'Location unavailable — turn on GPS/allow permission, or type a place')); res(false); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 });
  });
}
const useMyLocationAsA = (opts) => useMyLocation('A', opts);
const getRecents = () => { try { return JSON.parse(store.get('wm_recent') || '[]'); } catch (e) { return []; } };
function pushRecent(it) { if (!it || !it.ll || !it.title) return; const r = getRecents().filter((x) => x.title !== it.title); r.unshift({ title: it.title, sub: it.sub || '', ll: it.ll }); store.set('wm_recent', JSON.stringify(r.slice(0, 8))); }
const dirExtras = (which) => () => {
  const ex = [{ icon: '📍', cls: 'myloc', title: T('আপনার অবস্থান', 'Your location'), sub: T('বর্তমান লোকেশন ব্যবহার করুন', 'Use my current location'), run: () => useMyLocation(which) },
    { icon: '🗺', title: T('ম্যাপে বেছে নিন', 'Choose on map'), sub: '', run: () => $(which === 'A' ? '#mapA' : '#mapB').click() }];
  for (const r of getRecents().slice(0, 5)) ex.push({ icon: '🕘', title: r.title, sub: r.sub, run: () => setPoint(which, r.ll, r.title) });
  return ex;
};
const sumHtml = (st, routeM) => `<div class="sum"><span>📏 ${T('সরলরেখায় দূরত্ব', 'Straight-line distance')} <b>${fmtKm(st)}</b></span>${routeM != null ? `<span>🛣 ${T('রুট অনুযায়ী', 'By route')} <b>${fmtKm(routeM / 1000)}</b></span>` : ''}</div>`;
function showMe(ll) { if (!meMarker) { const el = document.createElement('div'); el.className = 'me'; meMarker = new maplibregl.Marker({ element: el }).setLngLat(ll).addTo(map); } else meMarker.setLngLat(ll); }

function instrBoth(s) {
  const m = s.maneuver || {}; const mod = m.modifier || '';
  const bnMod = { left: 'বামে', right: 'ডানে', 'sharp left': 'তীক্ষ্ণভাবে বামে', 'sharp right': 'তীক্ষ্ণভাবে ডানে', 'slight left': 'সামান্য বামে', 'slight right': 'সামান্য ডানে', straight: 'সোজা', uturn: 'ইউ-টার্ন নিয়ে' }[mod] || '';
  const nm_ = s.name ? s.name : ''; let bn, en;
  switch (m.type) {
    case 'depart': bn = 'যাত্রা শুরু করুন'; en = 'Start'; break;
    case 'arrive': bn = 'আপনি গন্তব্যে পৌঁছে গেছেন'; en = 'You have arrived'; break;
    case 'turn': case 'end of road': bn = `${bnMod} ঘুরুন`; en = `Turn ${mod}`; break;
    case 'fork': bn = `${bnMod} দিকের রাস্তা ধরুন`; en = `Keep ${mod}`; break;
    case 'roundabout': case 'rotary': case 'roundabout turn': bn = m.exit ? `গোলচত্বরে ঢুকে ${bnNumPlain(m.exit)} নম্বর পথ নিন` : 'গোলচত্বরে ঢুকুন'; en = m.exit ? `At the roundabout take exit ${m.exit}` : 'Enter the roundabout'; break;
    case 'merge': bn = 'মার্জ করুন'; en = 'Merge'; break;
    case 'on ramp': bn = 'র‍্যাম্পে উঠুন'; en = 'Take the ramp'; break;
    case 'off ramp': bn = 'র‍্যাম্প দিয়ে নামুন'; en = 'Take the exit'; break;
    default: bn = 'সোজা এগিয়ে যান'; en = 'Continue straight';
  }
  if (nm_ && m.type !== 'arrive') { bn += `, ${nm_}`; en += ` onto ${nm_}`; }
  return { bn, en };
}
const bnNumPlain = (n) => Number(n).toLocaleString('bn-BD');
const instr = (s) => instrBoth(s)[isBn() ? 'bn' : 'en'];
function arrowOf(s) {
  const m = s.maneuver || {}, mod = m.modifier || '';
  if (m.type === 'arrive') return '🏁'; if (m.type === 'depart') return '⬆'; if (/roundabout|rotary/.test(m.type)) return '⟳';
  return { left: '⬅', right: '➡', 'sharp left': '↙', 'sharp right': '↘', 'slight left': '↖', 'slight right': '↗', straight: '⬆', uturn: '↩' }[mod] || '⬆';
}

async function calcRoutes() {
  if (!R.A || !R.B) return; drawAB(); const out = $('#dOut'); R.routes = []; R.sel = 0; clearRouteLines();
  const straight = R.straight = haversine(R.A, R.B); const bounds = new maplibregl.LngLatBounds(R.A, R.A).extend(R.B);
  const fit = () => { S.spin = false; map.fitBounds(bounds, { padding: { top: 260, bottom: 120, left: 40, right: 40 }, duration: 2000, pitch: 0, maxZoom: 17 }); };
  if (R.mode === 'air' || R.mode === 'ship') {
    const spd = R.mode === 'air' ? 850 : 35, extra = R.mode === 'air' ? 1800 : 0;
    map.getSource('app-route').setData({ type: 'Feature', geometry: { type: 'LineString', coordinates: greatCircle(R.A, R.B) }, properties: {} });
    out.innerHTML = `${sumHtml(straight)}<div class="big">${fmtDur(straight / spd * 3600 + extra)} <small>· ${R.mode === 'air' ? '✈' : '🚢'} ${T('আনুমানিক', 'estimated')}</small></div><div class="note">${R.mode === 'air' ? T('সরলরেখার (গ্রেট-সার্কেল) দূরত্ব; সময় = ৮৫০ কিমি/ঘণ্টা + ৩০ মিনিট। আসল ফ্লাইট রুট ও সময় ভিন্ন হতে পারে।', 'Great-circle distance; time = 850 km/h + 30 min. Real flights differ.') : T('সরলরেখার দূরত্ব; জাহাজের আসল সমুদ্রপথ বাঁকা ও দীর্ঘ হয়। সময় ধরা হয়েছে ৩৫ কিমি/ঘণ্টা গতিতে।', 'Straight-line distance; real shipping lanes are longer. Time assumes 35 km/h.')}</div>`;
    fit(); return;
  }
  if (R.mode === 'transit') {
    map.getSource('app-route').setData({ type: 'Feature', geometry: { type: 'LineString', coordinates: [R.A, R.B] }, properties: {} });
    const gm = `https://www.google.com/maps/dir/?api=1&origin=${R.A[1]},${R.A[0]}&destination=${R.B[1]},${R.B[0]}&travelmode=transit`;
    out.innerHTML = `${sumHtml(straight)}<div class="note">${T('ট্রেন/বাসের সময়সূচি বিশ্বজুড়ে বিনামূল্যে পাওয়া যায় না। নিচের লিংকে গুগল ম্যাপে ট্রানজিট রুট খুলবে।', 'Worldwide train/bus timetables are not available for free. The link below opens transit directions in Google Maps.')}</div><div class="btnrow"><a class="act" style="text-decoration:none;text-align:center" href="${gm}">🚆 ${T('গুগল ম্যাপে ট্রানজিট দেখুন', 'Transit in Google Maps')}</a></div>`;
    fit(); return;
  }
  out.innerHTML = `<div class="note">${T('রুট খোঁজা হচ্ছে…', 'Finding routes…')}</div>`;
  try {
    const r = await fetch(`https://routing.openstreetmap.de/${OSRM[R.mode]}/route/v1/driving/${R.A.join(',')};${R.B.join(',')}?overview=full&geometries=geojson&steps=true&alternatives=true`);
    const j = await r.json(); if (!j.routes || !j.routes.length) throw new Error('no route');
    R.routes = j.routes; if (R.mode === 'run') R.routes.forEach((rt) => { rt.duration *= RUN_FACTOR; }); R.routes.forEach((rt) => rt.geometry.coordinates.forEach((c) => bounds.extend(c)));
    renderRoutes(); fit();
  } catch (e) {
    map.getSource('app-route').setData({ type: 'Feature', geometry: { type: 'LineString', coordinates: greatCircle(R.A, R.B) }, properties: {} });
    out.innerHTML = `${sumHtml(straight)}<div class="note">${T('এই মাধ্যমে রুট পাওয়া যায়নি (বা ইন্টারনেট নেই — দুই স্থান সম্ভবত সড়কপথে যুক্ত নয়)। সরলরেখার দূরত্ব দেখানো হলো।', 'No route found (or offline — the places may not be connected by road). Showing straight-line distance.')}</div>`;
    fit();
  }
}
function renderRoutes() {
  const out = $('#dOut'); const sel = R.routes[R.sel]; if (!sel) return;
  map.getSource('app-route').setData({ type: 'Feature', geometry: sel.geometry, properties: {} });
  map.getSource('app-route-alt').setData({ type: 'FeatureCollection', features: R.routes.filter((_, i) => i !== R.sel).map((rt) => ({ type: 'Feature', geometry: rt.geometry, properties: {} })) });
  const fastest = Math.min(...R.routes.map((x) => x.duration));
  const cards = R.routes.map((rt, i) => `<div class="rc ${i === R.sel ? 'sel' : ''}" data-i="${i}"><div><b>${fmtDur(rt.duration)}</b><br><small>${fmtKm(rt.distance / 1000)}</small></div>${rt.duration === fastest ? `<span class="tag">${T('দ্রুততম', 'Fastest')}</span>` : ''}</div>`).join('');
  const steps = sel.legs[0].steps.map((s) => `<li><i>${arrowOf(s)}</i><span>${esc(instr(s))}</span><em>${fmtKm(s.distance / 1000)}</em></li>`).join('');
  out.innerHTML = sumHtml(R.straight || haversine(R.A, R.B), sel.distance) + cards + `<div class="btnrow"><button class="act green" id="goNav">▶ ${T('নেভিগেশন শুরু', 'Start navigation')}</button><button class="act ghost" id="goSim">${T('সিমুলেশন', 'Simulate')}</button></div><details><summary>${T('ধাপে ধাপে নির্দেশনা', 'Step-by-step')} (${bnNum(sel.legs[0].steps.length)})</summary><ol class="steps">${steps}</ol></details>`;
  out.querySelectorAll('.rc').forEach((c) => c.addEventListener('click', () => { R.sel = +c.dataset.i; renderRoutes(); }));
  $('#goNav').onclick = () => startNav(false); $('#goSim').onclick = () => startNav(true);
}

/* ------------------------------------------------------------ turn-by-turn navigation */
function prepNav(rt) {
  N.route = rt; N.line = rt.geometry.coordinates; N.cum = [0];
  for (let i = 1; i < N.line.length; i++) N.cum.push(N.cum[i - 1] + haversine(N.line[i - 1], N.line[i]) * 1000);
  N.total = N.cum[N.cum.length - 1] || 1; N.steps = rt.legs[0].steps; N.seg = 0; N.spoken = {};
  const sumD = N.steps.reduce((a, s) => a + s.distance, 0) || 1; let acc = 0; N.stepStart = N.steps.map((s) => { const v = acc / sumD * N.total; acc += s.distance; return v; });
}
function snapTo(p) {
  const kx = Math.cos(p[1] * Math.PI / 180) * 111320, ky = 110540; let best = { d: 1e9, along: 0, seg: 0 };
  const lo = Math.max(0, N.seg - 3), hi = Math.min(N.line.length - 1, N.seg + 80);
  const scan = (a, b) => { for (let i = a; i < b; i++) { const A = N.line[i], B = N.line[i + 1]; const ax = (A[0] - p[0]) * kx, ay = (A[1] - p[1]) * ky, bx = (B[0] - p[0]) * kx, by = (B[1] - p[1]) * ky;
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-9; let t = -(ax * dx + ay * dy) / l2; t = Math.max(0, Math.min(1, t)); const px = ax + t * dx, py = ay + t * dy, d = Math.hypot(px, py);
    if (d < best.d) best = { d, along: N.cum[i] + t * (N.cum[i + 1] - N.cum[i]), seg: i, pt: [p[0] + px / kx, p[1] + py / ky] }; } };
  scan(lo, hi); if (best.d > 120) scan(0, N.line.length - 1); return best;
}
const sayDist = (m) => { if (m >= 950) { const k = Math.round(m / 100) / 10; return { bn: `${Number(k).toLocaleString('bn-BD')} কিলোমিটার`, en: `${k} kilometers` }; } const r = Math.max(10, Math.round(m / 50) * 50); return { bn: `${Number(r).toLocaleString('bn-BD')} মিটার`, en: `${r} meters` }; };
function speak(bn, en) {
  if (N.muted) return; let text = en, lang = 'en-US';
  if (isBn() && window.Android && window.Android.hasVoice('bn-BD')) { text = bn; lang = 'bn-BD'; }
  else if (isBn() && !speak.warned && window.Android) { speak.warned = true; toast(T('এই ফোনে বাংলা ভয়েস নেই — ইংরেজিতে ভয়েস নির্দেশনা হবে (ফোনের Text-to-speech সেটিংসে বাংলা ভয়েস ইনস্টল করুন)', 'No Bengali voice installed — using English voice'), 5000); }
  if (window.Android) window.Android.speak(text, lang); else if (window.speechSynthesis) { const u = new SpeechSynthesisUtterance(text); u.lang = lang; speechSynthesis.cancel(); speechSynthesis.speak(u); }
}
async function startNav(sim) {
  const rt = R.routes[R.sel]; if (!rt) return;
  if (!sim && !navigator.geolocation) { toast(T('জিপিএস পাওয়া যাচ্ছে না', 'GPS unavailable')); return; }
  prepNav(rt); N.on = true; N.sim = sim; N.off = 0; N.rerouting = false; N.simAlong = 0; S.spin = false; tilted = true;
  $('#dir').classList.add('hide'); $('#navtop').classList.remove('hide'); $('#navbot').classList.remove('hide'); $('#fabDir').classList.add('hide'); $('#top').classList.add('hide'); $('#fabs').classList.add('hide');
  S.sheet = 'hidden'; applySheet(); if (window.Android) window.Android.keepScreenOn(true);
  map.getSource('app-route-alt').setData(emptyFC());
  const first = instrBoth(N.steps[0]); const nx = N.steps[1] && instrBoth(N.steps[1]);
  speak(`নেভিগেশন শুরু হচ্ছে। ${nx ? `${sayDist(N.steps[0].distance).bn} পরে ${nx.bn}` : first.bn}`, `Starting navigation. ${nx ? `In ${sayDist(N.steps[0].distance).en}, ${nx.en}` : first.en}`);
  if (sim) { N.timer = setInterval(simTick, 400); }
  else N.watch = navigator.geolocation.watchPosition((p) => onFix([p.coords.longitude, p.coords.latitude], p.coords.heading, p.coords.speed), () => toast(T('জিপিএস সিগন্যাল পাওয়া যাচ্ছে না', 'Waiting for GPS…')), { enableHighAccuracy: true, maximumAge: 1000, timeout: 20000 });
  onFix(N.line[0], bearing(N.line[0], N.line[1] || N.line[0]), 0);
}
function simTick() {
  N.simAlong += 17 * 0.4 * (N.simBoost || 1); if (N.simAlong >= N.total) { N.simAlong = N.total; }
  let i = N.seg; while (i < N.cum.length - 2 && N.cum[i + 1] < N.simAlong) i++;
  const t = (N.simAlong - N.cum[i]) / ((N.cum[i + 1] - N.cum[i]) || 1), A = N.line[i], B = N.line[i + 1] || A;
  onFix([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], bearing(A, B), 17);
}
function onFix(p, heading, speed) {
  if (!N.on) return; const sn = snapTo(p);
  if (sn.d > 60 && !N.sim) { N.off++; if (N.off >= 3 && !N.rerouting) { reroute(p); return; } } else N.off = 0;
  N.seg = sn.seg; const along = sn.along, rem = Math.max(0, N.total - along);
  showMe(sn.d < 60 ? sn.pt : p); const A = N.line[sn.seg], B = N.line[sn.seg + 1] || A;
  const hd = heading != null && !isNaN(heading) && (speed || 0) > 1.2 ? heading : bearing(A, B); N.heading = hd;
  let si = 0; for (let i = 0; i < N.stepStart.length; i++) if (N.stepStart[i] <= along + 2) si = i;
  const up = N.steps[Math.min(si + 1, N.steps.length - 1)], then = N.steps[si + 2]; const dNext = Math.max(0, (N.stepStart[si + 1] ?? N.total) - along);
  const ins = instrBoth(up);
  $('#navArrow').textContent = arrowOf(up); $('#navDist').textContent = fmtKm(dNext / 1000); $('#navText').textContent = ins[isBn() ? 'bn' : 'en'];
  $('#navThen').textContent = then ? `${T('তারপর: ', 'Then: ')}${instr(then)}` : '';
  const frac = rem / N.total, secs = N.route.duration * frac; $('#navEta').textContent = new Date(Date.now() + secs * 1000).toLocaleTimeString(isBn() ? 'bn-BD' : 'en-US', { hour: '2-digit', minute: '2-digit' });
  $('#navRem').textContent = `${fmtDur(secs)} · ${fmtKm(rem / 1000)}`;
  const k = si + 1; const len = N.steps[si].distance;
  if (rem < 30) { if (!N.spoken.arr) { N.spoken.arr = 1; speak('আপনি গন্তব্যে পৌঁছে গেছেন', 'You have arrived at your destination'); setTimeout(exitNav, 5000); } }
  else {
    if (dNext < 450 && len > 700 && !N.spoken[k + 'f']) { N.spoken[k + 'f'] = 1; const d = sayDist(dNext); speak(`${d.bn} পরে ${ins.bn}`, `In ${d.en}, ${ins.en}`); }
    if (dNext < 110 && !N.spoken[k + 'n']) { N.spoken[k + 'n'] = 1; speak(`এখনই ${ins.bn}`, `Now, ${ins.en}`); }
  }
  map.easeTo({ center: sn.d < 60 ? sn.pt : p, bearing: hd, pitch: 60, zoom: Math.max(16.3, 17.6 - (speed || 0) / 10), padding: { top: Math.round(window.innerHeight * 0.35), bottom: 0, left: 0, right: 0 }, duration: 900, easing: (t) => t, essential: true });
}
async function reroute(p) {
  N.rerouting = true; speak('রুট থেকে সরে গেছেন, নতুন রুট খোঁজা হচ্ছে', 'Rerouting'); toast(T('নতুন রুট খোঁজা হচ্ছে…', 'Rerouting…'));
  try {
    const r = await fetch(`https://routing.openstreetmap.de/${OSRM[R.mode] || 'routed-car'}/route/v1/driving/${p.join(',')};${R.B.join(',')}?overview=full&geometries=geojson&steps=true`);
    const j = await r.json(); if (j.routes && j.routes[0]) { if (R.mode === 'run') j.routes[0].duration *= RUN_FACTOR; prepNav(j.routes[0]); R.routes = [j.routes[0]]; R.sel = 0; map.getSource('app-route').setData({ type: 'Feature', geometry: j.routes[0].geometry, properties: {} }); }
  } catch (e) { toast(T('নতুন রুট পাওয়া যায়নি', 'Reroute failed')); }
  N.off = 0; N.rerouting = false;
}
function exitNav() {
  if (!N.on) return; N.on = false; clearInterval(N.timer); if (N.watch != null) navigator.geolocation.clearWatch(N.watch); N.watch = null;
  if (window.Android) { window.Android.stopSpeak(); window.Android.keepScreenOn(false); }
  $('#navtop').classList.add('hide'); $('#navbot').classList.add('hide'); $('#top').classList.remove('hide'); $('#fabs').classList.remove('hide');
  $('#dir').classList.remove('hide'); map.easeTo({ pitch: 0, bearing: 0, padding: { top: 0, bottom: 0, left: 0, right: 0 }, duration: 1200 });
  setTimeout(() => { if (R.A && R.B && R.routes.length) { const b = new maplibregl.LngLatBounds(R.A, R.A).extend(R.B); R.routes[R.sel].geometry.coordinates.forEach((c) => b.extend(c)); map.fitBounds(b, { padding: { top: 260, bottom: 120, left: 40, right: 40 }, duration: 1500 }); } }, 1300);
}

/* ------------------------------------------------------------ measure tool */
function startMeasure() { S.measure = { pts: [] }; clearPin(); clearPois(); S.place = null; S.sel = null; S.sheet = 'peek'; renderSheet(); applySheet(); toast(T('ম্যাপে একের পর এক পয়েন্টে ট্যাপ করুন', 'Tap points on the map one after another')); }
function endMeasure() { S.measure = null; if (ready) map.getSource('app-measure').setData(emptyFC()); S.sheet = 'hidden'; renderSheet(); applySheet(); }
function addMeasure(ll) { S.measure.pts.push(ll); drawMeasure(); renderSheet(); }
function drawMeasure() {
  const pts = S.measure.pts; const f = pts.map((p) => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: p } }));
  if (pts.length > 1) f.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: pts } });
  map.getSource('app-measure').setData({ type: 'FeatureCollection', features: f });
}
function renderMeasure() {
  const pts = S.measure.pts; let tot = 0; for (let i = 1; i < pts.length; i++) tot += haversine(pts[i - 1], pts[i]);
  $('#sheetHead').innerHTML = `<div class="h1"><span class="flag">📏</span><div><div class="title">${T('দূরত্ব মাপা', 'Measure distance')}</div><div class="sub">${bnNum(pts.length)} ${T('টি পয়েন্ট', 'points')}</div></div></div>
    <div class="big" style="margin-top:6px">${fmtKm(tot)}</div><div class="btnrow"><button class="act ghost" id="mMe">📍 ${T('আমার অবস্থান', 'My location')}</button><button class="act ghost" id="mUndo">↶ ${T('পূর্বাবস্থা', 'Undo')}</button><button class="act ghost" id="mClear">${T('মুছুন', 'Clear')}</button><button class="act" id="mDone">${T('শেষ', 'Done')}</button></div>`;
  $('#sheetBody').innerHTML = pts.length > 1 ? rows(pts.slice(1).map((p, i) => row(`${i + 1} → ${i + 2}`, fmtKm(haversine(pts[i], p))))) : `<div class="note">${T('অন্তত দুটি পয়েন্ট বাছুন।', 'Pick at least two points.')}</div>`;
  $('#mMe').onclick = () => { if (!navigator.geolocation) return; navigator.geolocation.getCurrentPosition((pos) => { const ll = [pos.coords.longitude, pos.coords.latitude]; showMe(ll); map.easeTo({ center: ll, duration: 800 }); addMeasure(ll); }, () => toast(T('অবস্থান পাওয়া যায়নি — GPS চালু করুন', 'Location unavailable — turn on GPS')), { enableHighAccuracy: true, timeout: 15000 }); };
  $('#mUndo').onclick = () => { pts.pop(); drawMeasure(); renderSheet(); }; $('#mClear').onclick = () => { pts.length = 0; drawMeasure(); renderSheet(); }; $('#mDone').onclick = endMeasure; applySheet();
}

/* ------------------------------------------------------------ offline maps */
const lon2x = (lon, z) => Math.floor((lon + 180) / 360 * 2 ** z);
const lat2y = (lat, z) => { const r = Math.max(-85.05, Math.min(85.05, lat)) * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z); };
function tileList(b, z0, z1, tpl) {
  const out = [];
  for (let z = z0; z <= z1; z++) { const n = 2 ** z; const x0 = Math.max(0, lon2x(b.getWest(), z)), x1 = Math.min(n - 1, lon2x(b.getEast(), z)), y0 = Math.max(0, lat2y(b.getNorth(), z)), y1 = Math.min(n - 1, lat2y(b.getSouth(), z));
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) out.push(tpl.replace('{z}', z).replace('{x}', x).replace('{y}', y)); }
  return out;
}
function countTiles(b, z1) { let n = 0; for (let z = 0; z <= z1; z++) { const m = 2 ** z; n += (Math.min(m - 1, lon2x(b.getEast(), z)) - Math.max(0, lon2x(b.getWest(), z)) + 1) * (Math.min(m - 1, lat2y(b.getSouth(), z)) - Math.max(0, lat2y(b.getNorth(), z)) + 1); } return n; }
const mb = (n) => (n >= 1024 ? `${dec(n / 1024, 1)} GB` : `${dec(n, n < 10 ? 1 : 0)} MB`);
function updateOffInfo() {
  if ($('#offline').classList.contains('hide') || !ready) return;
  const z = +$('#offZ').value; $('#offZv').textContent = z; const b = map.getBounds(); const vz = Math.min(z, 14);
  const nv = countTiles(b, vz), sz = Math.min(z + 2, 17), ns = $('#offSat').checked ? countTiles(b, sz) : 0;
  const est = (nv * 0.035 + ns * 0.028);
  $('#offInfo').textContent = T(`বর্তমানে দেখা এলাকা: প্রায় ${bnNum(nv + ns)} টি টাইল, আনুমানিক ${mb(est)}।`, `Current view: ≈ ${bnNum(nv + ns)} tiles, ≈ ${mb(est)}.`) + ((nv + ns) > 90000 ? T(' (খুব বড় — ম্যাপ জুম করে ছোট এলাকা বাছুন)', ' (too large — zoom in to a smaller area)') : '');
  if (window.Android) $('#offCache').textContent = T(`এখন সংরক্ষিত ম্যাপ: ${mb(window.Android.cacheSize() / 1048576)} (দেখা সব এলাকা নিজে থেকেই সংরক্ষিত হয়)`, `Saved on device: ${mb(window.Android.cacheSize() / 1048576)} (everything you view is saved automatically)`);
  else $('#offCache').textContent = T('অফলাইন সংরক্ষণ শুধু অ্যান্ড্রয়েড অ্যাপে কাজ করে।', 'Offline saving works only in the Android app.');
}
window.__prefetchProgress = (done, total, bytes, fin) => {
  $('#offBar').style.width = `${Math.round(done / total * 100)}%`;
  $('#offProg').textContent = fin ? T(`সম্পন্ন — ${bnNum(done)} টি টাইল, ${mb(bytes / 1048576)} নামানো হয়েছে`, `Done — ${bnNum(done)} tiles, ${mb(bytes / 1048576)} downloaded`) : T(`নামানো হচ্ছে… ${bnNum(done)}/${bnNum(total)}`, `Downloading… ${bnNum(done)}/${bnNum(total)}`);
  if (fin) { $('#offGo').disabled = false; updateOffInfo(); }
};
function startOffline() {
  if (!window.Android) { toast(T('শুধু অ্যান্ড্রয়েড অ্যাপে কাজ করে', 'Android app only')); return; }
  const z = +$('#offZ').value, b = map.getBounds(), st = map.getStyle(); const urls = [];
  const src = map.getSource(vecSrc); const tpl = src && src.tiles && src.tiles[0];
  if (!tpl) { toast(T('ম্যাপ-টাইল ঠিকানা পাওয়া যায়নি, ম্যাপ লোড হওয়া পর্যন্ত অপেক্ষা করুন', 'Tile address not ready yet')); return; }
  urls.push(...tileList(b, 0, Math.min(z, 14), tpl));
  if ($('#offSat').checked) urls.push(...tileList(b, 0, Math.min(z + 2, 17), 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'));
  if (typeof st.sprite === 'string') ['.json', '.png', '@2x.json', '@2x.png'].forEach((s) => urls.push(st.sprite + s));
  if (st.glyphs) { const ranges = ['0-255', '256-511', '512-767', '768-1023', '1024-1279', '1536-1791', '2304-2559', '2560-2815', '8192-8447', '8448-8703']; FONTS.forEach((f) => ranges.forEach((r) => urls.push(st.glyphs.replace('{fontstack}', encodeURIComponent(f)).replace('{range}', r)))); }
  if (urls.length > 100000) { toast(T('এলাকা খুব বড়। জুম করে ছোট এলাকা বাছুন বা জুম কমান।', 'Area too large. Zoom in or lower max zoom.'), 4000); return; }
  $('#offGo').disabled = true; $('#offBar').style.width = '0'; $('#offProg').textContent = T('শুরু হচ্ছে…', 'Starting…'); window.Android.prefetch(JSON.stringify(urls));
}

/* ------------------------------------------------------------ UI wiring */
function applyLangUI() {
  document.documentElement.lang = S.lang;
  document.querySelectorAll('[data-bn]').forEach((el) => { el.textContent = el.dataset[S.lang]; });
  document.querySelectorAll('[data-ph-bn]').forEach((el) => { el.placeholder = isBn() ? el.dataset.phBn : el.dataset.phEn; });
  renderChips(); renderCrumbs(); renderSheet(); if (R.routes.length) renderRoutes();
  if (window.Solar && Solar.isOn()) Solar.setLang(S.lang);
  if (window.Planets) Planets.setLang(S.lang);
  { const sl = $('#solarLang'); if (sl) sl.textContent = isBn() ? 'English' : 'বাংলা'; }
  if (ready) applyLabelLanguage();
}
function toggleLang() { S.lang = isBn() ? 'en' : 'bn'; store.set('wm_lang', S.lang); applyLangUI(); }
function locateMe() {
  if (!navigator.geolocation) return; S.spin = false;
  navigator.geolocation.getCurrentPosition((pos) => { const ll = [pos.coords.longitude, pos.coords.latitude]; showMe(ll); map.flyTo({ center: ll, zoom: 16.5, pitch: 55, duration: 3000, essential: true }); },
    () => toast(T('অবস্থান পাওয়া যায়নি — লোকেশন অনুমতি দিন', 'Location unavailable — allow location permission')), { enableHighAccuracy: true, timeout: 15000 });
}
function wireUI() {
  attachSearch($('#q'), $('#results'), gotoItem);
  attachSearch($('#inA'), $('#resA'), (it) => { setPoint('A', it.ll, it.title); }, dirExtras('A'));
  attachSearch($('#inB'), $('#resB'), (it) => { setPoint('B', it.ll, it.title); }, dirExtras('B'));
  $('#btnMenu').onclick = () => openModal('#menu'); $('#scrim').onclick = closeModals;
  $('#menu').addEventListener('click', (e) => { const b = e.target.closest('button[data-act]'); if (!b) return; const a = b.dataset.act; closeModals();
    if (a === 'offline') { openModal('#offline'); updateOffInfo(); } else if (a === 'measure') startMeasure(); else if (a === 'lang') toggleLang();
    else if (a === 'earth') { S.sel = null; S.place = null; S.list = null; S.earth = true; S.sheet = 'full'; renderSheet(); applySheet(); }
    else if (a === 'solar') showSolar();
    else if (a === 'home') { clearAll(); S.nav = []; S.children = []; showDrill([]); renderCrumbs(); S.spin = true; map.easeTo({ center: [90, 22], zoom: globeZoom(), pitch: 0, bearing: 0, duration: 2800 }); } });
  $('#btnLayers').onclick = () => { openModal('#layers'); setBase(S.base); };
  document.querySelectorAll('#layers .types button').forEach((b) => b.addEventListener('click', () => setBase(b.dataset.base)));
  $('#swB3d').onchange = applyVisibility; $('#swHill').onchange = applyVisibility;
  document.querySelectorAll('#qSeg button').forEach((b) => b.addEventListener('click', () => setQuality(b.dataset.q, true)));
  $('#lbClose').onclick = () => $('#lightbox').classList.add('hide'); $('#lightbox').addEventListener('click', (e) => { if (e.target.id === 'lightbox') $('#lightbox').classList.add('hide'); });
  $('#swLabels').onchange = (e) => map.getStyle().layers.filter((l) => l.type === 'symbol' && !l.id.startsWith('app-')).forEach((l) => map.setLayoutProperty(l.id, 'visibility', e.target.checked ? 'visible' : 'none'));
  $('#btn3d').onclick = () => { S.spin = false; const on = map.getPitch() > 10; map.easeTo({ pitch: on ? 0 : 60, duration: 1100 }); $('#btn3d').classList.toggle('on', !on); };
  $('#btnNorth').onclick = () => map.easeTo({ bearing: 0, duration: 700 });
  $('#btnMe').onclick = locateMe;
  $('#fabDir').onclick = () => { if (S.place && !R.B) setPoint('B', S.place.ll, S.place.title, { calc: false }); openDir(); if (!R.A) useMyLocationAsA(); };
  $('#dBack').onclick = closeDir; $('#dSwap').onclick = () => { [R.A, R.B, R.an, R.bn] = [R.B, R.A, R.bn, R.an]; $('#inA').value = R.an; $('#inB').value = R.bn; drawAB(); if (R.A && R.B) calcRoutes(); };
  $('#mapA').onclick = () => { S.pickMode = 'A'; toast(T('ম্যাপে ট্যাপ করে শুরুর স্থান বাছুন', 'Tap the map to pick the start')); $('#dir').classList.add('hide'); setTimeout(() => $('#dir').classList.remove('hide'), 50); };
  $('#mapB').onclick = () => { S.pickMode = 'B'; toast(T('ম্যাপে ট্যাপ করে গন্তব্য বাছুন', 'Tap the map to pick the destination')); };
  $('#meA').onclick = () => useMyLocation('A');
  document.querySelectorAll('#modes button').forEach((b) => b.addEventListener('click', () => { R.mode = b.dataset.m; syncModes(); if (R.A && R.B) calcRoutes(); }));
  $('#navExit').onclick = exitNav; $('#navMute').onclick = () => { N.muted = !N.muted; $('#navMute').textContent = N.muted ? '🔇' : '🔊'; if (N.muted && window.Android) window.Android.stopSpeak(); };
  $('#offZ').oninput = updateOffInfo; $('#offSat').onchange = updateOffInfo; $('#offGo').onclick = startOffline;
  $('#offCancel').onclick = () => { if (window.Android) window.Android.cancelPrefetch(); closeModals(); };
  $('#offClear').onclick = () => { if (window.Android && confirm(T('সংরক্ষিত সব ম্যাপ মুছে ফেলবেন?', 'Delete all saved maps?'))) { window.Android.clearCache(); updateOffInfo(); } };
}

/* ------------------------------------------------------------ solar-system intro → map */
let mapPromise = null, entering = false;
function ensureMap() {
  if (!mapPromise) {
    mapPromise = (async () => {
      await initMap(); wireUI(); renderCrumbs(); setQuality(S.quality); setBase('default');
      window.__dbg = { S, D, R, N, drill, select, map, placeAt, setBase, calcRoutes, setPoint, startNav, runCategory, gotoItem, setQuality, globeZoom };
      Promise.all([1, 2, 3, 4].map(loadLevel));
    })().catch((e) => { mapPromise = null; throw e; });
  }
  return mapPromise;
}
const waitIdle = (ms) => new Promise((res) => { let d = false; const f = () => { if (!d) { d = true; res(); } }; map.once('idle', f); setTimeout(f, ms); });
const goEarth = () => { if (window.Planets && Planets.isOpen()) Planets.close(); enterMap(true); };
const solarOpts = () => ({ root: $('#solar'), labels: $('#solarLabels'), info: $('#solarInfo'), chips: $('#solarChips'), lang: S.lang, earthUrl: 'img/earth.jpg', specUrl: 'img/earth_spec.jpg', onEarth: goEarth, onPlanet: (id) => { if (window.Planets) Planets.open(id); } });
function mountPlanets() {
  if (!window.Planets) return;
  Planets.mount({ root: $('#pv'), chips: $('#solarChips'), lang: S.lang, onEarth: goEarth, onOpen: (id) => { if (!window.Solar || !Solar.view(id)) Planets.close(); }, onClose: () => { if (window.Solar) Solar.unview(); } });
}
async function enterMap(dive) {
  if (entering) return; entering = true; const msg = $('#solarMsg'); msg.textContent = ''; msg.style.pointerEvents = 'none'; msg.onclick = null;
  const solarOn = !!(window.Solar && Solar.isOn());
  try {
    const z = globeZoom(); const mp = ensureMap();
    if (dive && solarOn) await Promise.all([Solar.dive({ lon: 90, lat: 22, diameterPx: GLOBE_K * Math.pow(2, z), duration: 3200 }), mp.catch(() => null)]);
    msg.textContent = T('ম্যাপ লোড হচ্ছে…', 'Loading map…'); await mp; msg.textContent = '';
    map.jumpTo({ center: [90, 22], zoom: z, pitch: 0, bearing: 0 }); S.spin = false;
    await waitIdle(7000);
    if (solarOn) { $('#solar').classList.add('fade'); await sleep(950); Solar.destroy(); }
    S.spin = true;
  } catch (e) {
    const m = e && e.message ? e.message : String(e);
    if (solarOn) { msg.textContent = m + ' ↻'; msg.style.pointerEvents = 'auto'; msg.onclick = () => enterMap(false); } else toast(m, 6000);
  } finally { entering = false; }
}
async function showSolar() {
  if (window.Solar && Solar.isOn()) return; closeModals(); S.spin = false;
  $('#solar').classList.remove('fade'); $('#solarMsg').textContent = '';
  try { await Solar.start(solarOpts()); } catch (e) { toast(T('৩D ইন্ট্রো চালানো যায়নি', '3D intro is not available on this device')); S.spin = true; }
}

/* ------------------------------------------------------------ boot */
(async function boot() {
  const t0 = performance.now(); $('#loadMsg').textContent = T('লোড হচ্ছে…', 'Loading…');
  renderChips(); applyLangUI();
  fetch(STYLE_URL).catch(() => { /* warm the cache */ }); fetch('https://tiles.openfreemap.org/planet').catch(() => { /* warm the cache */ });
  let ok = true; mountPlanets();
  try { await Solar.start(solarOpts()); } catch (e) { console.error(e); ok = false; }
  $('#solarSkip').onclick = () => enterMap(false);
  $('#solarLang').onclick = toggleLang;
  await sleep(Math.max(0, 1900 - (performance.now() - t0)));
  $('#loading').classList.add('hide2'); setTimeout(() => $('#loading').classList.add('hide'), 1000);
  if (!ok) { $('#solar').classList.add('hide'); await enterMap(false); }
})();
})();
