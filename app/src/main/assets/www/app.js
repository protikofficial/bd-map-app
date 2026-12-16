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
const GN_LV = ['দেশ', 'রাজ্য/প্রদেশ (স্তর ১)', 'জেলা/কাউন্টি (স্তর ২)', 'উপ-জেলা (স্তর ৩)', 'স্তর ৪'];
const GN_LV_EN = ['Country', 'State/Province (L1)', 'District/County (L2)', 'Sub-district (L3)', 'Level 4'];
const CONTINENTS = [['Asia', 'এশিয়া', 90, 45], ['Africa', 'আফ্রিকা', 20, 5], ['Europe', 'ইউরোপ', 15, 52], ['North America', 'উত্তর আমেরিকা', -100, 45],
  ['South America', 'দক্ষিণ আমেরিকা', -60, -15], ['Oceania', 'ওশেনিয়া', 135, -25], ['Antarctica', 'অ্যান্টার্কটিকা', 0, -80]];
const OCEANS = [['Pacific Ocean', 'প্রশান্ত মহাসাগর', -150, 0], ['Atlantic Ocean', 'আটলান্টিক মহাসাগর', -35, 15], ['Indian Ocean', 'ভারত মহাসাগর', 80, -15],
  ['Arctic Ocean', 'আর্কটিক মহাসাগর', 0, 85], ['Southern Ocean', 'দক্ষিণ মহাসাগর', 0, -64]];
const FONT = ['Noto Sans Bold'];

const S = { lang: 'bn', nav: [], sel: null, place: null, sheet: 'hidden', earth: false, children: [], sat: false, spin: true, pickMode: null };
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
const lvName = (f) => (isBD(f) ? (isBn() ? BD_LV : BD_LV_EN)[f.lv] : (isBn() ? GN_LV : GN_LV_EN)[f.lv]);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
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
async function ensureKids(f) {
  if (isBD(f)) { await Promise.all([1, 2, 3, 4].map(loadLevel)); return; }
  if (f.lv >= 4) return;
  await gbLevel(f.iso, f.lv + 1);
}
const chain = (f) => { const a = []; for (let x = f; x; x = x.lv === 0 ? null : parentOf(x)) a.unshift(x); return a; };

/* ------------------------------------------------------------ colouring */
function vkeys(f) { const k = []; for (const p of polysOf(f.geometry)) for (const c of p[0]) k.push(c[0].toFixed(4) + ',' + c[1].toFixed(4)); return k; }
function colourChildren(list) {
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
function emptyFC() { return { type: 'FeatureCollection', features: [] }; }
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
  if (map.getLayer('app-drill-label')) map.setLayoutProperty('app-drill-label', 'text-field', isBn() ? ['coalesce', ['get', 'b'], ['get', 'n']] : ['get', 'n']);
}

async function initMap() {
  await loadLevel(0);
  map = new maplibregl.Map({ container: 'map', style: STYLE_URL, center: [88, 22], zoom: 0.4, pitch: 0, maxPitch: 85, minZoom: 0,
    attributionControl: false, fadeDuration: 150, dragRotate: true, touchPitch: true });
  map.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: 'Boundaries © geoBoundaries, Natural Earth' }), 'bottom-right');
  map.on('error', (e) => console.warn('map error', e && e.error && e.error.message));
  await new Promise((res) => map.once('style.load', res));
  try { map.setProjection({ type: 'globe' }); } catch (e) { console.warn(e); }
  try { map.setSky({ 'sky-color': '#2a74c9', 'horizon-color': '#8fd0ff', 'fog-color': '#8fd0ff', 'sky-horizon-blend': 0.5, 'horizon-fog-blend': 0.5, 'fog-ground-blend': 0.4,
    'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 8, 0] }); } catch (e) { /* older engines */ }
  addLayers();
  ready = true;
  applyLabelLanguage();
  bindMapEvents();
  return true;
}

function addLayers() {
  const before = firstSymbolId();
  // terrain + hillshade (AWS open elevation tiles)
  map.addSource('app-dem', { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 14,
    attribution: 'Elevation: Mapzen/AWS' });
  map.addLayer({ id: 'app-hillshade', type: 'hillshade', source: 'app-dem', paint: { 'hillshade-exaggeration': 0.35, 'hillshade-shadow-color': '#1b2a3a' } }, before);
  // satellite imagery (toggle)
  map.addSource('app-sat', { type: 'raster', tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: 19,
    attribution: 'Imagery © Esri, Maxar, Earthstar Geographics' });
  map.addLayer({ id: 'app-sat', type: 'raster', source: 'app-sat', layout: { visibility: 'none' } }, before);
  // countries
  const colorExpr = ['case', ['==', ['get', 'bd'], true], '#2ecc8f', ['match', ['get', 'cont'], ...Object.entries(CONT_COLOR).flat(), '#aab4c0']];
  map.addSource('app-countries', { type: 'geojson', data: { type: 'FeatureCollection', features: D[0] } });
  map.addLayer({ id: 'app-countries-fill', type: 'fill', source: 'app-countries', paint: { 'fill-color': colorExpr,
    'fill-opacity': ['interpolate', ['linear'], ['zoom'], 0, 0.9, 4.5, 0.8, 6.5, 0] } }, before);
  map.addLayer({ id: 'app-countries-line', type: 'line', source: 'app-countries', paint: { 'line-color': '#0b2038', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 0, 0.7, 7, 0.9],
    'line-width': ['interpolate', ['linear'], ['zoom'], 0, 0.4, 6, 1.4] } }, before);
  map.addLayer({ id: 'app-country-sel', type: 'fill', source: 'app-countries', filter: ['==', ['get', 'id'], ''], paint: { 'fill-color': '#ffffff', 'fill-opacity': 0.3 } }, before);
  // drill-down
  map.addSource('app-drill', { type: 'geojson', data: emptyFC() });
  map.addLayer({ id: 'app-drill-fill', type: 'fill', source: 'app-drill', paint: { 'fill-color': ['match', ['get', 'col'], ...PALETTE.flatMap((c, i) => [i, c]), '#ccc'],
    'fill-opacity': ['interpolate', ['linear'], ['zoom'], 8, 0.7, 13, 0.4, 16, 0.2] } }, before);
  map.addLayer({ id: 'app-drill-line', type: 'line', source: 'app-drill', paint: { 'line-color': '#10202e', 'line-width': ['interpolate', ['linear'], ['zoom'], 3, 0.8, 12, 2], 'line-opacity': 0.8 } }, before);
  map.addLayer({ id: 'app-drill-sel', type: 'line', source: 'app-drill', filter: ['==', ['get', 'id'], ''], paint: { 'line-color': '#ffffff', 'line-width': 3.2 } }, before);
  map.addLayer({ id: 'app-drill-label', type: 'symbol', source: 'app-drill', layout: { 'text-field': ['coalesce', ['get', 'b'], ['get', 'n']], 'text-font': FONT,
    'text-size': ['interpolate', ['linear'], ['zoom'], 3, 11, 12, 15], 'text-max-width': 7, 'text-padding': 2 },
    paint: { 'text-color': '#0b1b2b', 'text-halo-color': 'rgba(255,255,255,.85)', 'text-halo-width': 1.6 } });
  // continents & oceans labels
  const pts = [...CONTINENTS.map(([en, bn, x, y]) => ({ type: 'Feature', properties: { en, bn, k: 'c' }, geometry: { type: 'Point', coordinates: [x, y] } })),
    ...OCEANS.map(([en, bn, x, y]) => ({ type: 'Feature', properties: { en, bn, k: 'o' }, geometry: { type: 'Point', coordinates: [x, y] } }))];
  map.addSource('app-geo-labels', { type: 'geojson', data: { type: 'FeatureCollection', features: pts } });
  map.addLayer({ id: 'app-geo-labels', type: 'symbol', source: 'app-geo-labels', maxzoom: 5.5,
    layout: { 'text-field': isBn() ? ['get', 'bn'] : ['get', 'en'], 'text-font': FONT, 'text-size': ['case', ['==', ['get', 'k'], 'c'], 17, 13], 'text-letter-spacing': 0.08 },
    paint: { 'text-color': ['case', ['==', ['get', 'k'], 'c'], '#ffffff', '#cfe8ff'], 'text-halo-color': 'rgba(5,25,50,.85)', 'text-halo-width': 1.8,
      'text-opacity': ['interpolate', ['linear'], ['zoom'], 3.5, 1, 5.5, 0] } });
  // route
  map.addSource('app-route', { type: 'geojson', data: emptyFC() });
  map.addLayer({ id: 'app-route-casing', type: 'line', source: 'app-route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': 9 } });
  map.addLayer({ id: 'app-route', type: 'line', source: 'app-route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#1a73e8', 'line-width': 5.5 } });
}

/* ------------------------------------------------------------ interactions */
function bindMapEvents() {
  const stopSpin = () => { S.spin = false; };
  ['mousedown', 'touchstart', 'wheel'].forEach((ev) => map.on(ev, stopSpin));
  map.on('click', async (e) => {
    stopSpin();
    if (S.pickMode) { setPoint(S.pickMode, [e.lngLat.lng, e.lngLat.lat]); S.pickMode = null; return; }
    const hit = (layer) => map.queryRenderedFeatures(e.point, { layers: [layer] })[0];
    const d = map.getLayer('app-drill-fill') && S.children.length ? hit('app-drill-fill') : null;
    if (d) { drill(D.byId[d.properties.id]); return; }
    if (map.getZoom() < 6.2) {
      const c = hit('app-countries-fill');
      if (c) { drill(D.iso[c.properties.id]); return; }
    }
    if (S.nav.length && map.getZoom() < 7) { return; }
    placeAt([e.lngLat.lng, e.lngLat.lat]);
  });
  for (const l of ['app-countries-fill', 'app-drill-fill']) {
    map.on('mouseenter', l, () => { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', l, () => { map.getCanvas().style.cursor = ''; });
  }
  let tilted = false;
  map.on('moveend', () => {
    const z = map.getZoom();
    try { if (z >= 10.5 && !map.getTerrain()) map.setTerrain({ source: 'app-dem', exaggeration: 1.3 }); else if (z < 9.5 && map.getTerrain()) map.setTerrain(null); } catch (err) { /* unsupported */ }
    if (z >= 14 && !tilted && map.getPitch() < 20) { tilted = true; map.easeTo({ pitch: 58, duration: 1200 }); }
    if (z < 11) tilted = false;
  });
  (function spin() { if (S.spin && ready) { const c = map.getCenter(); c.lng -= 0.09; map.jumpTo({ center: c }); } requestAnimationFrame(spin); })();
}

function fitFeature(f, extra = {}) {
  const bb = bboxOf(f, f.lv === 0 ? 0.2 : 0.05);
  map.fitBounds(bb, { padding: { top: 120, bottom: S.sheet === 'hidden' ? 60 : 210, left: 30, right: 30 }, duration: 2200, essential: true, maxZoom: 16, ...extra });
}

function select(f, opts = {}) {
  S.sel = f; S.place = null; S.earth = false;
  S.sheet = f ? (opts.full ? 'full' : 'peek') : 'hidden';
  if (ready) {
    map.setFilter('app-country-sel', ['==', ['get', 'id'], f && f.lv === 0 ? P(f).id : '']);
    map.setFilter('app-drill-sel', ['==', ['get', 'id'], f && f.lv > 0 ? P(f).id : '']);
  }
  renderSheet(); applySheet();
}

async function drill(f) {
  S.spin = false;
  select(f);
  const nav = chain(f);
  if (f.lv >= 1) await ensureKids(f);
  else await ensureKids(f);
  const kids = kidsOf(f);
  if (!kids.length) { S.nav = nav.slice(0, -1); showDrill(S.nav, true); fitFeature(f, { pitch: 0 }); renderCrumbs(); return; }
  S.nav = nav;
  showDrill(nav, false);
  fitFeature(f, { pitch: f.lv >= 1 ? 45 : 0 });
  renderCrumbs();
}

function showDrill(nav, keepParent) {
  const parent = nav[nav.length - 1];
  const kids = parent ? kidsOf(parent) : [];
  S.children = kids;
  colourChildren(kids);
  map.getSource('app-drill').setData({ type: 'FeatureCollection', features: kids });
  const iso = nav.length ? nav[0].iso : '';
  map.setFilter('app-countries-fill', iso ? ['!=', ['get', 'id'], iso] : null);
  map.setFilter('app-country-sel', ['==', ['get', 'id'], S.sel && S.sel.lv === 0 ? P(S.sel).id : '']);
}

function goUp(n) {
  const nav = S.nav.slice(0, n);
  if (n === 0) {
    S.nav = []; S.children = []; showDrill([], false); select(null); renderCrumbs();
    map.easeTo({ center: map.getCenter(), zoom: 1.6, pitch: 0, duration: 1800 });
    return;
  }
  const target = nav[nav.length - 1];
  S.nav = nav; select(target); showDrill(nav, false); fitFeature(target, { pitch: target.lv >= 1 ? 45 : 0 }); renderCrumbs();
}

window.__back = () => {
  if (S.sheet === 'full' && (S.earth || S.place)) { S.sheet = 'hidden'; S.earth = false; S.place = null; applySheet(); return true; }
  if (S.sheet === 'full') { S.sheet = 'peek'; applySheet(); return true; }
  if (!$('#route').classList.contains('hide')) { $('#route').classList.add('hide'); return true; }
  if (S.nav.length > 0) { goUp(S.nav.length - 1); return true; }
  if (S.sel || S.place) { select(null); clearPin(); return true; }
  return false;
};

function renderCrumbs() {
  const el = $('#crumbs');
  const items = [`<button class="crumb ${S.nav.length === 0 ? 'cur' : ''}" data-i="0">🌍 ${T('বিশ্ব', 'World')}</button>`];
  S.nav.forEach((f, i) => { items.push('<span class="sep">›</span>'); items.push(`<button class="crumb ${i === S.nav.length - 1 ? 'cur' : ''}" data-i="${i + 1}">${esc(nm(f))}</button>`); });
  el.innerHTML = items.join('');
  el.querySelectorAll('.crumb').forEach((b) => b.addEventListener('click', () => { const i = +b.dataset.i; if (i === S.nav.length && S.nav.length) { select(S.nav[i - 1]); fitFeature(S.nav[i - 1]); } else goUp(i); }));
  el.scrollLeft = el.scrollWidth;
}

/* ------------------------------------------------------------ pin / place */
let pin = null;
function setPin(ll) { clearPin(); const el = document.createElement('div'); el.className = 'pin'; pin = new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat(ll).addTo(map); }
function clearPin() { if (pin) { pin.remove(); pin = null; } }

async function placeAt(ll, preset) {
  S.spin = false; S.sel = null; S.earth = false;
  S.place = { ll, title: preset?.title || T('নির্বাচিত স্থান', 'Dropped pin'), lines: preset?.lines || [], extra: preset?.extra || null, loading: !preset };
  S.sheet = 'peek'; setPin(ll); renderSheet(); applySheet();
  if (!preset) {
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${ll[1]}&lon=${ll[0]}&zoom=18&addressdetails=1&extratags=1&accept-language=${isBn() ? 'bn,en' : 'en'}`);
      const j = await r.json();
      if (S.place && S.place.ll === ll) {
        S.place.loading = false;
        S.place.title = j.name || (j.address && (j.address.road || j.address.suburb || j.address.city || j.address.village || j.address.county)) || S.place.title;
        S.place.lines = [j.display_name].filter(Boolean);
        S.place.extra = { type: j.type, category: j.category, address: j.address || {}, tags: j.extratags || {}, osm: j.osm_type && j.osm_id ? `https://www.openstreetmap.org/${j.osm_type}/${j.osm_id}` : '' };
        renderSheet();
      }
    } catch (e) { if (S.place) { S.place.loading = false; S.place.lines = [T('ঠিকানা আনা যায়নি (ইন্টারনেট?)', 'Could not load address (offline?)')]; renderSheet(); } }
  }
}

/* ------------------------------------------------------------ sheet */
const sheet = $('#sheet');
function applySheet() { sheet.className = S.sheet === 'hidden' ? '' : S.sheet; const h = document.querySelector('.hint'); if (h) h.style.visibility = S.sheet === 'peek' ? 'visible' : 'hidden'; }
$('#sheetHead').addEventListener('click', () => { if (S.sheet === 'peek') S.sheet = 'full'; else if (S.sheet === 'full') S.sheet = 'peek'; applySheet(); });
$('#grab').addEventListener('click', () => $('#sheetHead').click());
const row = (k, v) => (v == null || v === '' ? '' : `<div class="row"><div class="k">${k}</div><div class="v">${v}</div></div>`);
const rows = (l) => { const h = l.filter(Boolean).join(''); return h ? `<div class="rows">${h}</div>` : ''; };
const kidBtns = (list) => `<div class="kids">${list.map((n) => `<button class="kid" data-id="${esc(P(n).id)}">${esc(nm(n))}</button>`).join('')}</div>`;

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
  if (S.earth) return renderEarth();
  if (S.place) return renderPlace();
  const f = S.sel;
  if (!f) { head.innerHTML = ''; body.innerHTML = ''; return; }
  const p = P(f), isC = f.lv === 0;
  const lead = isC ? `<span class="flag">${esc(p.flag || '🏳️')}</span>` : `<span class="dot" style="background:${PALETTE[p.col ?? 0]}"></span>`;
  const par = !isC ? chain(f).slice(0, -1).map(nm).join(' › ') : '';
  head.innerHTML = `<div class="h1">${lead}<div><div class="title">${esc(nm(f))}</div>
    <div class="sub">${esc(nm2(f))}${nm2(f) ? ' · ' : ''}${esc(lvName(f))}${par ? ' · ' + esc(par) : ''}</div></div></div>
    <div class="chips">${chips(f).map((c) => `<span class="chip">${c}</span>`).join('')}</div><div class="hint">${T('▲ পুরো তথ্য দেখতে ট্যাপ করুন', '▲ Tap for details')}</div>`;
  body.innerHTML = (isC ? countryBody(f) : unitBody(f)) + `<h3>${T('বিবরণ ও ইতিহাস', 'About')}</h3><div class="wiki" id="wiki"><span class="note">${T('উইকিপিডিয়া থেকে লোড হচ্ছে…', 'Loading from Wikipedia…')}</span></div>`;
  body.scrollTop = 0; bindKids(body); applySheet(); loadWiki(f);
}
function bindKids(body) { body.querySelectorAll('.kid').forEach((b) => b.addEventListener('click', () => { const t = D.byId[b.dataset.id]; if (t) drill(t); })); }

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
  else if (!bd && f.lv < 4) h += `<div class="note">${T('এর নিচের স্তরের ডেটা পাওয়া যায়নি।', 'No deeper level data available.')}</div>`;
  return h;
}

function renderPlace() {
  const pl = S.place, bn = isBn(); const ex = pl.extra || {}, a = ex.address || {};
  $('#sheetHead').innerHTML = `<div class="h1"><span class="flag">📍</span><div><div class="title">${esc(pl.title)}</div><div class="sub">${pl.loading ? T('ঠিকানা খোঁজা হচ্ছে…', 'Looking up…') : esc(pl.lines[0] || '')}</div></div></div>
    <div class="chips"><span class="chip">${pl.ll[1].toFixed(5)}°, ${pl.ll[0].toFixed(5)}°</span></div><div class="hint">${T('▲ বিস্তারিত ও রুট', '▲ Details & route')}</div>`;
  const tags = ex.tags || {};
  const addr = ['house_number', 'road', 'neighbourhood', 'suburb', 'city_district', 'city', 'town', 'village', 'county', 'state', 'postcode', 'country'].filter((k) => a[k]).map((k) => row(k.replace('_', ' '), esc(a[k])));
  $('#sheetBody').innerHTML = `<div class="btnrow"><button class="act" id="pA">${T('এখান থেকে শুরু (A)', 'Start here (A)')}</button><button class="act" id="pB">${T('এখানে যান (B)', 'Go here (B)')}</button></div>`
    + `<h3>${T('ঠিকানা', 'Address')}</h3>${rows(addr) || `<div class="note">${esc(pl.lines.join(' '))}</div>`}`
    + (ex.type ? `<h3>${T('ধরন', 'Type')}</h3>${rows([row(T('ধরন', 'Type'), esc(`${ex.category || ''} / ${ex.type}`))])}` : '')
    + (Object.keys(tags).length ? `<h3>${T('আরও তথ্য', 'More info')}</h3>${rows(Object.entries(tags).slice(0, 14).map(([k, v]) => row(esc(k), /^https?:/.test(v) ? `<a href="${esc(v)}" target="_blank" rel="noopener">${esc(v)}</a>` : esc(v))))}` : '')
    + (ex.osm ? `<div class="note" style="margin-top:12px"><a href="${esc(ex.osm)}" target="_blank" rel="noopener">OpenStreetMap-এ দেখুন ↗</a></div>` : '');
  $('#pA').onclick = () => { setPoint('A', pl.ll, pl.title); openRoute(); };
  $('#pB').onclick = () => { setPoint('B', pl.ll, pl.title); openRoute(); };
  applySheet();
}

function renderEarth() {
  $('#sheetHead').innerHTML = `<div class="h1"><span class="flag">🌍</span><div><div class="title">${T('পৃথিবী', 'Earth')}</div><div class="sub">${T('আমাদের গ্রহ', 'Our planet')}</div></div></div>`;
  $('#sheetBody').innerHTML = `<h3>${T('মূল তথ্য', 'Key facts')}</h3>` + rows([
    row(T('মোট পৃষ্ঠতল', 'Surface area'), T('প্রায় ৫১ কোটি ১০ লক্ষ বর্গ কিমি', '≈ 510.1 million km²')), row(T('স্থল / জল', 'Land / water'), T('প্রায় ২৯% স্থল, ৭১% জল', '≈ 29% land, 71% water')),
    row(T('বিষুবীয় পরিধি', 'Circumference'), T('প্রায় ৪০,০৭৫ কিমি', '≈ 40,075 km')), row(T('ব্যাস', 'Diameter'), T('প্রায় ১২,৭৪২ কিমি', '≈ 12,742 km')),
    row(T('বয়স', 'Age'), T('প্রায় ৪৫৪ কোটি বছর', '≈ 4.54 billion years')), row(T('মহাদেশ', 'Continents'), T('৭টি', '7')),
    row(T('মহাসাগর', 'Oceans'), T('৫টি', '5')), row(T('এই ম্যাপে দেশ/ভূখণ্ড', 'Countries/territories'), bnNum(D[0].length)),
    row(T('সর্বোচ্চ স্থান', 'Highest point'), T('মাউন্ট এভারেস্ট, প্রায় ৮,৮৪৯ মি', 'Everest ≈ 8,849 m')), row(T('গভীরতম স্থান', 'Deepest point'), T('মারিয়ানা ট্রেঞ্চ, প্রায় ১০,৯৩৫ মি', 'Mariana Trench ≈ 10,935 m'))])
    + `<h3>${T('বিবরণ', 'About')}</h3><div class="wiki" id="wiki"></div>`;
  loadWikiSpec({ titles: [[isBn() ? 'bn.wikipedia.org' : 'en.wikipedia.org', [isBn() ? 'পৃথিবী' : 'Earth']]] }, null);
  applySheet();
}

/* ------------------------------------------------------------ wikipedia */
const wikiCache = {};
async function wikiQuery(host, params) {
  const url = `https://${host}/w/api.php?` + new URLSearchParams({ format: 'json', origin: '*', action: 'query', redirects: '1', prop: 'extracts|pageimages|info', exintro: '1', explaintext: '1', inprop: 'url', piprop: 'thumbnail', pithumbsize: '420', exlimit: 'max', ...params });
  const r = await fetch(url); if (!r.ok) throw new Error(r.status);
  const j = await r.json(); return Object.values((j.query && j.query.pages) || {}).filter((p) => !p.missing && p.extract);
}
async function findWiki(spec) {
  const key = JSON.stringify(spec); if (wikiCache[key] !== undefined) return wikiCache[key];
  let res = null; const tm = spec.textMust || [];
  const okText = (p) => tm.every((m) => p.extract.includes(m) || p.title.includes(m));
  try {
    for (const [host, titles] of spec.titles || []) { if (!titles.length) continue; const pages = await wikiQuery(host, { titles: titles.join('|') });
      const ok = pages.filter((p) => !/\(দ্ব্যর্থতা নিরসন\)|may refer to|disambiguation/i.test(p.extract.slice(0, 220)) && p.extract.length > 60 && okText(p)); if (ok.length) { res = { page: ok[0], host }; break; } }
    if (!res) for (const [host, q, must] of spec.search || []) { const pages = await wikiQuery(host, { generator: 'search', gsrsearch: q, gsrlimit: '5', exsentences: '6' }); pages.sort((a, b) => a.index - b.index);
      const hit = pages.find((p) => must.every((m) => p.title.includes(m)) && p.extract.length > 60 && okText(p)); if (hit) { res = { page: hit, host }; break; } }
  } catch (e) { res = { error: true }; }
  wikiCache[key] = res; return res;
}
function wikiSpec(f) {
  const p = P(f);
  if (f.lv === 0) return { titles: [['bn.wikipedia.org', [p.b].filter(Boolean)], ['en.wikipedia.org', [p.n]]] };
  const par = parentOf(f);
  if (!isBD(f)) { const pn = par ? P(par).n : ''; return { textMust: [], titles: [['en.wikipedia.org', [p.n, `${p.n}, ${pn}`]]], search: [['en.wikipedia.org', `${p.n} ${pn}`, [p.n.split(' ')[0]]]] }; }
  const b = p.b || '', n = p.n, sfx = ['', 'বিভাগ', 'জেলা', 'উপজেলা', 'ইউনিয়ন'][f.lv], sfxEn = ['', 'Division', 'District', 'Upazila', 'Union'][f.lv];
  const tm = f.lv >= 3 && par && P(par).b ? [P(par).b] : [];
  if (f.lv < 4) return { textMust: tm, titles: [['bn.wikipedia.org', b ? [`${b} ${sfx}`] : []], ['en.wikipedia.org', tm.length ? [] : [`${n} ${sfxEn}`, `${n} ${sfxEn}, Bangladesh`]]], search: b ? [['bn.wikipedia.org', `${b} ${sfx} বাংলাদেশ`, [b]]] : [] };
  const pb = par ? (P(par).b || '') : '';
  return { textMust: pb ? [pb] : [], titles: [['bn.wikipedia.org', b ? [`${b} ইউনিয়ন (${pb} উপজেলা)`, `${b} ইউনিয়ন`] : []]], search: b && pb ? [['bn.wikipedia.org', `${b} ইউনিয়ন ${pb} উপজেলা`, [b]]] : [] };
}
const loadWiki = (f) => loadWikiSpec(wikiSpec(f), f);
async function loadWikiSpec(spec, f) {
  const el = $('#wiki'); if (!el) return; const cur = S.sel; const res = await findWiki(spec);
  if (f && S.sel !== cur) return; const el2 = $('#wiki'); if (!el2) return;
  if (!res || res.error || !res.page) { el2.innerHTML = `<span class="note">${res && res.error ? T('ইন্টারনেট সংযোগ নেই বা তথ্য আনা যায়নি।', 'Could not load (offline?).') : T('এই এলাকার জন্য উইকিপিডিয়ায় আলাদা নিবন্ধ পাওয়া যায়নি।', 'No Wikipedia article found.')}</span>`; return; }
  const pg = res.page; let txt = pg.extract.trim(); if (txt.length > 1600) txt = txt.slice(0, txt.lastIndexOf(' ', 1600)) + '…';
  el2.innerHTML = `${pg.thumbnail ? `<img src="${esc(pg.thumbnail.source)}" alt="">` : ''}${esc(txt).replace(/\n+/g, '<br><br>')}<div class="src">${T('সূত্র', 'Source')}: <a href="${esc(pg.fullurl)}" target="_blank" rel="noopener">${esc(pg.title)} — Wikipedia</a> (CC BY-SA)</div>`;
}

/* ------------------------------------------------------------ search */
const sIn = $('#q'), sRes = $('#results'); let sTimer = 0, sSeq = 0;
sIn.addEventListener('input', () => { clearTimeout(sTimer); const q = sIn.value.trim(); if (q.length < 2) { sRes.innerHTML = ''; return; } sTimer = setTimeout(() => runSearch(q), 380); });
sIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { clearTimeout(sTimer); runSearch(sIn.value.trim()); sIn.blur(); } });
async function runSearch(q) {
  if (q.length < 2) return; const my = ++sSeq; sRes.innerHTML = `<div class="sr note">${T('খোঁজা হচ্ছে…', 'Searching…')}</div>`;
  try {
    const c = map.getCenter();
    const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=7&lat=${c.lat.toFixed(2)}&lon=${c.lng.toFixed(2)}&lang=en`); const j = await r.json(); if (my !== sSeq) return;
    const fs = j.features || []; if (!fs.length) { sRes.innerHTML = `<div class="sr note">${T('কিছু পাওয়া যায়নি', 'No results')}</div>`; return; }
    sRes.innerHTML = fs.map((f, i) => { const pr = f.properties; const sub = [pr.street, pr.district, pr.city, pr.state, pr.country].filter(Boolean).join(', ');
      return `<button class="sr" data-i="${i}"><b>${esc(pr.name || pr.street || sub)}</b><span>${esc(sub)}</span></button>`; }).join('');
    sRes.querySelectorAll('.sr').forEach((b) => b.addEventListener('click', () => { const f = fs[+b.dataset.i]; sRes.innerHTML = ''; sIn.value = f.properties.name || sIn.value; gotoResult(f); }));
  } catch (e) { sRes.innerHTML = `<div class="sr note">${T('সার্চ করা যায়নি (ইন্টারনেট?)', 'Search failed (offline?)')}</div>`; }
}
function gotoResult(f) {
  S.spin = false; const pr = f.properties, ll = f.geometry.coordinates;
  const sub = [pr.street && `${pr.housenumber || ''} ${pr.street}`.trim(), pr.district, pr.city, pr.state, pr.postcode, pr.country].filter(Boolean).join(', ');
  const isArea = ['country', 'state', 'county', 'city', 'district', 'locality'].includes(pr.type);
  if (pr.extent) map.fitBounds([[pr.extent[0], pr.extent[3]], [pr.extent[2], pr.extent[1]]], { padding: { top: 120, bottom: 220, left: 30, right: 30 }, duration: 2600, maxZoom: 17, essential: true });
  else map.flyTo({ center: ll, zoom: isArea ? 9 : 16.5, pitch: isArea ? 0 : 55, duration: 3000, essential: true });
  placeAt(ll, { title: pr.name || sub, lines: [sub], extra: { type: pr.osm_value || pr.type, category: pr.osm_key, address: {}, tags: {}, osm: pr.osm_type && pr.osm_id ? `https://www.openstreetmap.org/${{ N: 'node', W: 'way', R: 'relation' }[pr.osm_type]}/${pr.osm_id}` : '' } });
}

/* ------------------------------------------------------------ route & distance */
const R = { A: null, B: null, an: '', bn: '', mode: 'car' };
const OSRM = { car: 'routed-car', bike: 'routed-bike', foot: 'routed-foot' };
function openRoute() { $('#route').classList.remove('hide'); renderRoute(); }
function setPoint(which, ll, name) {
  R[which] = ll; R[which === 'A' ? 'an' : 'bn'] = name || `${ll[1].toFixed(4)}, ${ll[0].toFixed(4)}`;
  openRoute(); if (R.A && R.B) calcRoute();
}
function renderRoute() {
  $('#rA').textContent = R.A ? R.an : T('(বাছাই করুন)', '(pick)'); $('#rB').textContent = R.B ? R.bn : T('(বাছাই করুন)', '(pick)');
  document.querySelectorAll('#route .mode').forEach((b) => b.classList.toggle('on', b.dataset.m === R.mode));
}
$('#btnRoute').onclick = () => { $('#route').classList.toggle('hide'); renderRoute(); };
$('#rClose').onclick = () => { $('#route').classList.add('hide'); };
$('#pickA').onclick = () => { S.pickMode = 'A'; $('#rOut').innerHTML = `<div class="note">${T('ম্যাপে ট্যাপ করে শুরুর স্থান বাছুন…', 'Tap the map to pick start…')}</div>`; $('#route').classList.add('compact'); setTimeout(() => $('#route').classList.remove('compact'), 100); };
$('#pickB').onclick = () => { S.pickMode = 'B'; $('#rOut').innerHTML = `<div class="note">${T('ম্যাপে ট্যাপ করে গন্তব্য বাছুন…', 'Tap the map to pick destination…')}</div>`; };
$('#rSwap').onclick = () => { [R.A, R.B, R.an, R.bn] = [R.B, R.A, R.bn, R.an]; renderRoute(); if (R.A && R.B) calcRoute(); };
$('#rClear').onclick = () => { R.A = R.B = null; R.an = R.bn = ''; map.getSource('app-route').setData(emptyFC()); $('#rOut').innerHTML = ''; clearAB(); renderRoute(); };
$('#rMe').onclick = () => locate(true);
document.querySelectorAll('#route .mode').forEach((b) => b.addEventListener('click', () => { R.mode = b.dataset.m; renderRoute(); if (R.A && R.B) calcRoute(); }));
let abMarkers = [];
function clearAB() { abMarkers.forEach((m) => m.remove()); abMarkers = []; }
function drawAB() { clearAB(); for (const [k, c] of [['A', '#1a73e8'], ['B', '#d93025']]) if (R[k]) { const el = document.createElement('div'); el.className = 'ab'; el.style.background = c; el.textContent = k; abMarkers.push(new maplibregl.Marker({ element: el }).setLngLat(R[k]).addTo(map)); } }

async function calcRoute() {
  drawAB(); const out = $('#rOut'); out.innerHTML = `<div class="note">${T('হিসাব হচ্ছে…', 'Calculating…')}</div>`;
  const straight = haversine(R.A, R.B);
  const bounds = new maplibregl.LngLatBounds(R.A, R.A).extend(R.B);
  if (R.mode === 'air') {
    map.getSource('app-route').setData({ type: 'Feature', geometry: { type: 'LineString', coordinates: greatCircle(R.A, R.B) }, properties: {} });
    out.innerHTML = `<div class="big">${fmtKm(straight)}</div><div class="note">${T('সরলরেখার (গ্রেট-সার্কেল) দূরত্ব। বিমানে প্রায় ', 'Great-circle distance. By air ≈ ')}${fmtDur(straight / 800 * 3600)}</div>`;
  } else {
    try {
      const r = await fetch(`https://routing.openstreetmap.de/${OSRM[R.mode]}/route/v1/driving/${R.A.join(',')};${R.B.join(',')}?overview=full&geometries=geojson&steps=true`);
      const j = await r.json(); if (!j.routes || !j.routes.length) throw new Error('no route');
      const rt = j.routes[0]; map.getSource('app-route').setData({ type: 'Feature', geometry: rt.geometry, properties: {} });
      rt.geometry.coordinates.forEach((c) => bounds.extend(c));
      const steps = rt.legs[0].steps.map((s) => `<li><span>${esc(instr(s))}</span><em>${fmtKm(s.distance / 1000)}</em></li>`).join('');
      out.innerHTML = `<div class="big">${fmtKm(rt.distance / 1000)} <small>· ${fmtDur(rt.duration)}</small></div><div class="note">${T('সরলরেখার দূরত্ব: ', 'Straight line: ')}${fmtKm(straight)}</div><details><summary>${T('ধাপে ধাপে নির্দেশনা', 'Step-by-step')}</summary><ol class="steps">${steps}</ol></details>`;
    } catch (e) {
      map.getSource('app-route').setData({ type: 'Feature', geometry: { type: 'LineString', coordinates: greatCircle(R.A, R.B) }, properties: {} });
      out.innerHTML = `<div class="big">${fmtKm(straight)}</div><div class="note">${T('এই মাধ্যমে রুট পাওয়া যায়নি (বা ইন্টারনেট নেই)। সরলরেখার দূরত্ব দেখানো হলো।', 'No route found (or offline). Showing straight-line distance.')}</div>`;
    }
  }
  S.spin = false; map.fitBounds(bounds, { padding: { top: 150, bottom: 260, left: 50, right: 50 }, duration: 2000, pitch: 0 });
}
function instr(s) {
  const m = s.maneuver || {}, mod = { left: 'বামে', right: 'ডানে', 'sharp left': 'তীক্ষ্ণভাবে বামে', 'sharp right': 'তীক্ষ্ণভাবে ডানে', 'slight left': 'সামান্য বামে', 'slight right': 'সামান্য ডানে', straight: 'সোজা', uturn: 'ইউ-টার্ন' }[m.modifier] || '';
  const en = { left: 'left', right: 'right', 'sharp left': 'sharp left', 'sharp right': 'sharp right', 'slight left': 'slight left', 'slight right': 'slight right', straight: 'straight', uturn: 'U-turn' }[m.modifier] || '';
  const nmn = s.name ? ` — ${s.name}` : ''; let t;
  switch (m.type) {
    case 'depart': t = T('যাত্রা শুরু', 'Start'); break; case 'arrive': t = T('গন্তব্যে পৌঁছেছেন', 'Arrive'); break;
    case 'turn': case 'end of road': t = isBn() ? `${mod} ঘুরুন` : `Turn ${en}`; break; case 'fork': t = isBn() ? `${mod} শাখায় যান` : `Keep ${en}`; break;
    case 'roundabout': case 'rotary': case 'roundabout turn': t = T('গোলচত্বরে ঢুকুন', 'Enter roundabout'); break; case 'merge': t = T('মার্জ করুন', 'Merge'); break;
    default: t = T('সোজা এগিয়ে যান', 'Continue');
  } return t + nmn;
}

/* ------------------------------------------------------------ locate / buttons */
let meMarker = null;
function locate(asA) {
  if (!navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition((pos) => {
    const ll = [pos.coords.longitude, pos.coords.latitude]; S.spin = false;
    if (!meMarker) { const el = document.createElement('div'); el.className = 'me'; meMarker = new maplibregl.Marker({ element: el }).setLngLat(ll).addTo(map); } else meMarker.setLngLat(ll);
    if (asA) setPoint('A', ll, T('আমার অবস্থান', 'My location'));
    else map.flyTo({ center: ll, zoom: 16, pitch: 55, duration: 3000, essential: true });
  }, () => { $('#rOut').innerHTML = `<div class="note">${T('অবস্থান পাওয়া যায়নি — লোকেশন অনুমতি দিন।', 'Location unavailable — allow location permission.')}</div>`; }, { enableHighAccuracy: true, timeout: 15000 });
}
$('#zin').onclick = () => { S.spin = false; map.zoomTo(map.getZoom() + 1.2, { duration: 500 }); };
$('#zout').onclick = () => { S.spin = false; map.zoomTo(map.getZoom() - 1.2, { duration: 500 }); };
$('#btn3d').onclick = () => { S.spin = false; map.easeTo({ pitch: map.getPitch() > 10 ? 0 : 60, bearing: map.getPitch() > 10 ? 0 : map.getBearing(), duration: 1200 }); };
$('#btnNorth').onclick = () => map.easeTo({ bearing: 0, duration: 800 });
$('#btnSat').onclick = () => { S.sat = !S.sat; map.setLayoutProperty('app-sat', 'visibility', S.sat ? 'visible' : 'none'); $('#btnSat').classList.toggle('on', S.sat); };
$('#btnMe').onclick = () => locate(false);
$('#zhome').onclick = () => { clearPin(); clearAB(); S.nav = []; S.children = []; showDrill([], false); select(null); renderCrumbs(); S.spin = true; map.easeTo({ center: [88, 22], zoom: 1.6, pitch: 0, bearing: 0, duration: 2500 }); };
$('#btnLang').onclick = () => { S.lang = isBn() ? 'en' : 'bn'; $('#btnLang').textContent = isBn() ? 'EN' : 'বাং';
  if (ready) { applyLabelLanguage(); map.setLayoutProperty('app-geo-labels', 'text-field', isBn() ? ['get', 'bn'] : ['get', 'en']); } renderCrumbs(); renderSheet(); renderRoute(); };
$('#btnEarth').onclick = () => { S.sel = null; S.place = null; S.earth = true; S.sheet = 'full'; renderEarth(); };

/* ------------------------------------------------------------ boot */
(async function boot() {
  const t0 = performance.now();
  const hide = async () => { const w = Math.max(0, 2600 - (performance.now() - t0)); await sleep(w); $('#loading').classList.add('hide'); };
  try {
    await initMap(); renderCrumbs();
    window.__dbg = { S, D, drill, select, map, placeAt };
    await hide();
    map.easeTo({ zoom: 1.7, duration: 3500, easing: (t) => 1 - Math.pow(1 - t, 3) });
    Promise.all([1, 2, 3, 4].map(loadLevel));
  } catch (e) { console.error(e); $('#loading').querySelector('.msg').textContent = 'ম্যাপ লোড করা যায়নি: ' + e.message; }
})();
})();
