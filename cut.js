(() => {
const g = id => document.getElementById(id);
const ON = 'funko_cut_on', BAD = 'funko_nocut';
const on = () => localStorage.getItem(ON) !== '0';
const endBoot = () => document.documentElement.classList.remove('cutboot');
if (!on()) endBoot();
const badSet = () => { try { return new Set(JSON.parse(localStorage.getItem(BAD) || '[]')); } catch (e) { return new Set(); } };
const saveBad = s => localStorage.setItem(BAD, JSON.stringify(Array.from(s)));
const sleep = ms => new Promise(r => setTimeout(r, ms));
function hash(s) {
 s = String(s || '');
 const n = s.length, step = Math.max(1, Math.floor(n / 4000));
 let h = 5381;
 for (let i = 0; i < n; i += step) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
 return n + ':' + h;
}

const CUT = new Map();
const READY = new Map();
const URLS = new Map();
let db = null, cLoaded = false;
['funko-cuts', 'funko-cuts2', 'funko-cuts3'].forEach(n => { try { indexedDB.deleteDatabase(n); } catch (e) {} });
function openDb() {
 return new Promise(ok => {
  try {
   const r = indexedDB.open('funko-cuts4', 1);
   r.onupgradeneeded = () => { r.result.createObjectStore('c'); r.result.createObjectStore('u'); };
   r.onsuccess = () => ok(r.result);
   r.onerror = () => ok(null);
  } catch (e) { ok(null); }
 });
}
function readAll(name) {
 return new Promise(ok => {
  try {
   const st = db.transaction(name).objectStore(name);
   const rk = st.getAllKeys(), rv = st.getAll();
   rv.onsuccess = () => { const keys = rk.result || [], vals = rv.result || []; ok({ keys, vals }); };
   rv.onerror = () => ok({ keys: [], vals: [] });
  } catch (e) { ok({ keys: [], vals: [] }); }
 });
}
async function loadThumbs() {
 db = await openDb();
 if (!db) return;
 const r = await readAll('u');
 r.keys.forEach((k, i) => { try { const u = URL.createObjectURL(r.vals[i]); READY.set(k, u); URLS.set(k, Promise.resolve(u)); } catch (e) {} });
}
async function loadMasks() {
 if (db) { const r = await readAll('c'); r.keys.forEach((k, i) => CUT.set(k, r.vals[i])); }
 cLoaded = true;
}
function idbPut(store, k, v) { if (db) { try { db.transaction(store, 'readwrite').objectStore(store).put(v, k); } catch (e) {} } }
function idbDel(store, k) { if (db) { try { db.transaction(store, 'readwrite').objectStore(store).delete(k); } catch (e) {} } }
function put(k, v) { CUT.set(k, v); idbPut('c', k, v); }
function clearAll() {
 CUT.clear();
 READY.forEach(u => { try { URL.revokeObjectURL(u); } catch (e) {} });
 READY.clear(); URLS.clear();
 if (db) { try { db.transaction('c', 'readwrite').objectStore('c').clear(); db.transaction('u', 'readwrite').objectStore('u').clear(); } catch (e) {} }
}

const loadI = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('image')); i.src = src; });

function dilate(src, W, H, r) {
 const t = new Uint8Array(W * H), o = new Uint8Array(W * H);
 for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  let v = 0;
  for (let k = -r; k <= r && !v; k++) { const xx = x + k; if (xx >= 0 && xx < W && src[y * W + xx]) v = 1; }
  t[y * W + x] = v;
 }
 for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  let v = 0;
  for (let k = -r; k <= r && !v; k++) { const yy = y + k; if (yy >= 0 && yy < H && t[yy * W + x]) v = 1; }
  o[y * W + x] = v;
 }
 return o;
}
function blur(m, W, H, r) {
 const t = new Float32Array(W * H), o = new Float32Array(W * H), k = 2 * r + 1;
 for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  let s = 0;
  for (let d = -r; d <= r; d++) { const xx = Math.min(W - 1, Math.max(0, x + d)); s += m[y * W + xx]; }
  t[y * W + x] = s / k;
 }
 for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  let s = 0;
  for (let d = -r; d <= r; d++) { const yy = Math.min(H - 1, Math.max(0, y + d)); s += t[yy * W + x]; }
  o[y * W + x] = s / k;
 }
 return o;
}
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

async function makeMask(src, opt) {
 const img = await loadI(src);
 const k = Math.min(1, 700 / Math.max(img.width, img.height));
 const W = Math.max(1, Math.round(img.width * k)), H = Math.max(1, Math.round(img.height * k));
 const c = document.createElement('canvas');
 c.width = W; c.height = H;
 const x = c.getContext('2d', { willReadFrequently: true });
 x.fillStyle = '#fff';
 x.fillRect(0, 0, W, H);
 x.drawImage(img, 0, 0, W, H);
 const d = x.getImageData(0, 0, W, H).data, N = W * H;
 const white = new Uint8Array(N), lum = new Uint8Array(N);
 for (let i = 0, p = 0; i < N; i++, p += 4) {
  const r = d[p], gg = d[p + 1], b = d[p + 2];
  const mn = Math.min(r, gg, b), mx = Math.max(r, gg, b);
  lum[i] = (r * 77 + gg * 150 + b * 29) >> 8;
  white[i] = (mn >= opt.T && mx - mn <= 24) ? 1 : 0;
 }
 let bw = 0, bn = 0;
 for (let xx = 0; xx < W; xx++) { bn += 2; bw += white[xx] + white[(H - 1) * W + xx]; }
 for (let yy = 0; yy < H; yy++) { bn += 2; bw += white[yy * W] + white[yy * W + W - 1]; }
 if (bw / bn < opt.b) return null;
 const bar = new Uint8Array(N);
 for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
  const i = y * W + xx;
  let b = !white[i];
  if (!b) {
   if (xx < W - 1 && Math.abs(lum[i] - lum[i + 1]) > opt.e) b = true;
   else if (y < H - 1 && Math.abs(lum[i] - lum[i + W]) > opt.e) b = true;
  }
  if (b) bar[i] = 1;
 }
 const barD = dilate(bar, W, H, 2);
 const bg = new Uint8Array(N), st = new Int32Array(N);
 let sp = 0;
 const seed = i => { if (!bg[i] && !barD[i]) { bg[i] = 1; st[sp++] = i; } };
 for (let xx = 0; xx < W; xx++) { seed(xx); seed((H - 1) * W + xx); }
 for (let yy = 0; yy < H; yy++) { seed(yy * W); seed(yy * W + W - 1); }
 while (sp) {
  const i = st[--sp], xx = i % W;
  if (xx > 0) seed(i - 1);
  if (xx < W - 1) seed(i + 1);
  if (i >= W) seed(i - W);
  if (i < N - W) seed(i + W);
 }
 for (let it = 0; it < 3; it++) {
  const add = [];
  for (let i = 0; i < N; i++) {
   if (bg[i] || !white[i]) continue;
   const xx = i % W;
   if ((xx > 0 && bg[i - 1]) || (xx < W - 1 && bg[i + 1]) || (i >= W && bg[i - W]) || (i < N - W && bg[i + W])) add.push(i);
  }
  for (const i of add) bg[i] = 1;
 }
 const lab = new Int32Array(N), sizes = [0];
 let nl = 0;
 for (let i0 = 0; i0 < N; i0++) {
  if (bg[i0] || lab[i0]) continue;
  nl++;
  let cnt = 0;
  sp = 0; st[sp++] = i0; lab[i0] = nl;
  while (sp) {
   const i = st[--sp], xx = i % W, yy = (i - xx) / W;
   cnt++;
   for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    if (!dx && !dy) continue;
    const nx = xx + dx, ny = yy + dy;
    if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
    const j = ny * W + nx;
    if (!bg[j] && !lab[j]) { lab[j] = nl; st[sp++] = j; }
   }
  }
  sizes[nl] = cnt;
 }
 if (!nl) return '';
 let big0 = 0;
 for (let l = 1; l <= nl; l++) if (sizes[l] > big0) big0 = sizes[l];
 for (let i = 0; i < N; i++) if (!bg[i] && sizes[lab[i]] < big0 * 0.15) bg[i] = 1;
 let fg = 0;
 for (let i = 0; i < N; i++) if (!bg[i]) fg++;
 const frac = fg / N;
 if (frac < 0.05 || frac > 0.92) return '';
 let hit = 0, tot = 0;
 for (let a = 0.35; a <= 0.651; a += 0.15) for (let b = 0.35; b <= 0.651; b += 0.15) { tot++; if (!bg[Math.floor(H * b) * W + Math.floor(W * a)]) hit++; }
 if (hit / tot < 0.6) return '';
 const m = new Float32Array(N);
 for (let i = 0; i < N; i++) m[i] = bg[i] ? 0 : 1;
 const sm = blur(blur(m, W, H, 1), W, H, 1);
 const mc = document.createElement('canvas');
 mc.width = W; mc.height = H;
 const mx2 = mc.getContext('2d'), md = mx2.createImageData(W, H), o = md.data;
 let minX = W, minY = H, maxX = -1, maxY = -1;
 for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
  const i = y * W + xx, a = sstep(0.52, 0.9, sm[i]), p = i * 4;
  o[p] = o[p + 1] = o[p + 2] = 255;
  o[p + 3] = Math.round(a * 255);
  if (a > 0.03) { if (xx < minX) minX = xx; if (xx > maxX) maxX = xx; if (y < minY) minY = y; if (y > maxY) maxY = y; }
 }
 if (maxX < 0) return '';
 mx2.putImageData(md, 0, 0);
 const pad = 2, x0 = Math.max(0, minX - pad), y0 = Math.max(0, minY - pad);
 return { m: mc.toDataURL('image/png'), x: x0, y: y0, w: Math.min(W, maxX + pad + 1) - x0, h: Math.min(H, maxY + pad + 1) - y0, W, H };
}

async function compose(src, rec, maxSide) {
 const [img, mk] = await Promise.all([loadI(src), loadI(rec.m)]);
 const sx = img.width / rec.W, sy = img.height / rec.H;
 const cw = Math.max(1, Math.round(rec.w * sx)), ch = Math.max(1, Math.round(rec.h * sy));
 const s = Math.min(2.2, maxSide / Math.max(cw, ch));
 const c = document.createElement('canvas');
 c.width = Math.max(1, Math.round(cw * s)); c.height = Math.max(1, Math.round(ch * s));
 const x = c.getContext('2d');
 x.imageSmoothingEnabled = true;
 x.imageSmoothingQuality = 'high';
 x.drawImage(img, rec.x * sx, rec.y * sy, cw, ch, 0, 0, c.width, c.height);
 x.globalCompositeOperation = 'destination-in';
 x.drawImage(mk, rec.x, rec.y, rec.w, rec.h, 0, 0, c.width, c.height);
 return new Promise(ok => c.toBlob(b => ok(b), 'image/png'));
}
function has(src) {
 if (!src || !on()) return false;
 if (isPng(src)) return true;
 const k = hash(src);
 return !!CUT.get(k) && !badSet().has(k);
}
const bucket = ms => ms <= 180 ? 160 : ms <= 400 ? 280 : 900;
function getSync(src, ms) {
 if (!src || !on()) return null;
 if (isPng(src)) return src;
 const k = hash(src);
 if (badSet().has(k)) return null;
 return READY.get(k + '|' + bucket(ms)) || null;
}
const big = [];
function get(src, ms) {
 if (!has(src)) return Promise.resolve(null);
 if (isPng(src)) return Promise.resolve(src);
 const k = hash(src), b = bucket(ms), mk = k + '|' + b;
 if (URLS.has(mk)) return URLS.get(mk);
 const p = compose(src, CUT.get(k), b).then(blob => {
  if (!blob) { URLS.delete(mk); return null; }
  const u = URL.createObjectURL(blob);
  READY.set(mk, u);
  if (b < 900) idbPut('u', mk, blob);
  else {
   big.push(mk);
   while (big.length > 10) { const old = big.shift(); try { URL.revokeObjectURL(READY.get(old)); } catch (e) {} READY.delete(old); URLS.delete(old); }
  }
  return u;
 }).catch(() => { URLS.delete(mk); return null; });
 URLS.set(mk, p);
 return p;
}

const pend = new Map();
function ensure(src) {
 const k = hash(src);
 if (CUT.has(k)) return Promise.resolve(CUT.get(k));
 if (isPng(src)) return Promise.resolve('');
 if (pend.has(k)) return pend.get(k);
 const p = (async () => {
  let v = await makeMask(src, { T: 236, b: 0.9, e: 10 });
  if (v === null) v = await makeMask(src, { T: 229, b: 0.78, e: 12 });
  return v || '';
 })().catch(() => '').then(v => { put(k, v); pend.delete(k); return v; });
 pend.set(k, p);
 return p;
}
window.VCut = { has, get, getSync, ensure, on };

const css = document.createElement('style');
css.textContent = `
.thumb.cutx{object-fit:contain!important;background:none!important;border-radius:0!important;box-shadow:none!important;border:0!important;filter:drop-shadow(0 4px 5px rgba(0,0,0,.45))}
.hm-rc .im img.cutx{object-fit:contain;padding:6px;box-sizing:border-box;filter:drop-shadow(0 3px 4px rgba(0,0,0,.45))}
.cut-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px}
.cut-t{position:relative;border:1px solid rgba(255,255,255,.1);border-radius:14px;background:radial-gradient(circle at 50% 0,#3b2d86,#14102f);padding:6px 4px 4px;color:#fff;text-align:center}
.cut-t img{width:100%;height:92px;object-fit:contain;display:block}
.cut-t span{display:block;font-size:10px;margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--mut)}
.cut-t.bad{border-color:#ff7a7a}
.cut-t.bad::after{content:'Original';position:absolute;top:6px;left:6px;font-size:10px;font-weight:800;color:#ffb0b0;background:rgba(0,0,0,.65);border-radius:8px;padding:2px 6px}
#cutDlg .pad{padding-bottom:40px}
`;
document.head.appendChild(css);

const queue = [];
let running = false;
function swap(im, url) { im.src = url; im.classList.remove('jpg'); im.classList.add('cutx'); }
async function runQ() {
 if (running) return;
 running = true;
 let n = 0;
 while (queue.length) {
  const t = queue.shift(), im = t[0];
  try {
   const url = await get(t[1], t[2]);
   if (url && im.isConnected) swap(im, url);
  } catch (e) {}
  if (++n % 6 === 0) await sleep(0);
 }
 running = false;
}
function applyAll() {
 if (!on()) return;
 const map = new Map(items.map(i => [i.id, i]));
 const handle = (im, it, ms) => {
  if (!im || im.dataset.cx || !it || !it.photo || isPng(it.photo)) return;
  const u = getSync(it.photo, ms);
  if (u) { im.dataset.cx = '1'; swap(im, u); return; }
  if (!cLoaded || !has(it.photo)) return;
  im.dataset.cx = '1';
  queue.push([im, it.photo, ms]);
 };
 document.querySelectorAll('#list .item').forEach(el => handle(el.querySelector('img.thumb'), map.get(el.dataset.id), 320));
 document.querySelectorAll('#hmRec .hm-rc').forEach(b => handle(b.querySelector('.im img'), map.get(b.dataset.id), 160));
 runQ();
}

let working = false, prog = { done: 0, total: 0 };
function status() {
 const e = g('cutSt');
 if (!e) return;
 let ready = 0, kept = 0;
 items.forEach(i => { if (!i.photo || isPng(i.photo)) return; const v = CUT.get(hash(i.photo)); if (v) ready++; else if (v === '') kept++; });
 e.textContent = ready + ' cutouts ready \u00b7 ' + kept + ' kept as original (background was not plain white or looked unsafe)' + (working ? ' \u00b7 working: ' + prog.done + ' of ' + prog.total : '');
}
function prune() {
 if (!items.length) return;
 const valid = new Set();
 items.forEach(i => { [i.photo].concat(Array.isArray(i.photos) ? i.photos : []).forEach(s => { if (s && !isPng(s)) valid.add(hash(s)); }); });
 Array.from(CUT.keys()).forEach(k => {
  if (valid.has(k)) return;
  CUT.delete(k); idbDel('c', k);
  [160, 280, 900].forEach(b => { const mk = k + '|' + b; const u = READY.get(mk); if (u) { try { URL.revokeObjectURL(u); } catch (e) {} } READY.delete(mk); URLS.delete(mk); idbDel('u', mk); });
 });
}
async function work() {
 if (working || !on() || !cLoaded) return;
 working = true;
 try {
  const seen = new Set(), todo = [];
  const vis = new Set(Array.from(document.querySelectorAll('#list .item')).map(e => e.dataset.id));
  const ordered = items.slice().sort((a, b) => (vis.has(b.id) ? 1 : 0) - (vis.has(a.id) ? 1 : 0));
  ordered.forEach(i => { [i.photo].concat(Array.isArray(i.photos) ? i.photos : []).forEach(s => { if (!s || isPng(s)) return; const k = hash(s); if (seen.has(k) || CUT.has(k)) return; seen.add(k); todo.push(s); }); });
  prog = { done: 0, total: todo.length };
  for (const s of todo) {
   if (!on()) break;
   await ensure(s);
   prog.done++;
   if (prog.done % 3 === 0) { applyAll(); status(); }
   await sleep(20);
  }
  applyAll();
  prune();
 } finally { working = false; status(); }
}

function dlg() {
 let d = g('cutDlg');
 if (d) return d;
 d = document.createElement('dialog');
 d.id = 'cutDlg';
 document.body.appendChild(d);
 d.addEventListener('click', e => {
  const t = e.target.closest ? e.target.closest('.cut-t') : null;
  if (t) {
   const s = badSet(), k = t.dataset.k;
   if (s.has(k)) s.delete(k); else s.add(k);
   saveBad(s);
   t.classList.toggle('bad', s.has(k));
   try { render(); } catch (er) {}
   return;
  }
  if (e.target.id === 'cutRe') {
   if (!confirm('Rebuild every cutout? Your original photos are not touched.')) return;
   clearAll();
   work();
   status();
  }
 });
 d.addEventListener('change', e => {
  if (e.target.id === 'cutOn') {
   localStorage.setItem(ON, e.target.checked ? '1' : '0');
   try { render(); } catch (er) {}
   if (e.target.checked) work();
  }
 });
 d.addEventListener('close', () => { try { render(); } catch (e) {} });
 return d;
}
function showCuts() {
 const d = dlg();
 const bs = badSet(), tiles = [], srcs = [];
 items.forEach(i => {
  if (!i.photo || isPng(i.photo)) return;
  const k = hash(i.photo);
  if (CUT.get(k)) { srcs.push(i.photo); tiles.push(`<button type='button' class='cut-t${bs.has(k) ? ' bad' : ''}' data-k='${k}'><img data-n='${srcs.length - 1}' alt=''><span>${esc(i.name || '')}</span></button>`); }
 });
 d.innerHTML = `<div class='sheet'><div class='sh'><button class='back' data-back type='button'>\u2039 Back</button><b>Photo Cutouts</b><span class='sp'></span></div><div class='pad'>
<label style='display:flex;gap:10px;align-items:center;margin-bottom:8px'><input type='checkbox' id='cutOn' style='width:auto'${on() ? ' checked' : ''}> Remove photo backgrounds</label>
<div class='note' id='cutSt'></div>
<button class='btn sec full' id='cutRe' type='button' style='margin-top:10px'>Rebuild All Cutouts</button>
<div class='note' style='margin-top:10px'>Cutouts are made on this phone and never replace your original photos. Tap any picture that looks wrong to switch that Pop back to its original photo.</div>
<div class='cut-grid'>${tiles.join('') || "<div class='note'>No cutouts yet. They are made in the background after the app opens.</div>"}</div></div></div>`;
 status();
 if (!d.open) d.showModal();
 (async () => {
  const ims = d.querySelectorAll('.cut-t img');
  for (let n = 0; n < ims.length; n++) {
   const im = ims[n], u = await get(srcs[+im.dataset.n], 160);
   if (u && im.isConnected) im.src = u;
   if (n % 8 === 7) await sleep(0);
  }
 })();
}

function addToTools() {
 const b = document.querySelector('#stTools .st-b');
 if (!b || g('tlCut')) return;
 b.insertAdjacentHTML('afterbegin', "<button type='button' class='btn sec full' id='tlCut'>Photo Cutouts</button>");
 g('tlCut').addEventListener('click', () => {
  const s = g('settings');
  if (s && s.open) s.close();
  showCuts();
 });
}
const gear = g('gear');
if (gear) gear.addEventListener('click', () => setTimeout(addToTools, 550));

let raf = 0;
const sched = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(applyAll); };
const lst = g('list');
if (lst) new MutationObserver(sched).observe(lst, { childList: true });
const rec = g('hmRec');
if (rec) new MutationObserver(sched).observe(rec, { childList: true });
let wt = 0;
if (lst) new MutationObserver(() => { clearTimeout(wt); wt = setTimeout(work, 4000); }).observe(lst, { childList: true });

// Keep photos hidden until the list is drawn and every cached cutout has been swapped in
async function boot() {
 await loadThumbs();
 applyAll();
 const t0 = Date.now();
 const maskP = loadMasks();
 while (Date.now() - t0 < 5200) {
  applyAll();
  const rows = document.querySelectorAll('#list .item').length;
  const ready = rows > 0 || Date.now() - t0 > 2500;
  if (ready && !queue.length && !running) break;
  await sleep(50);
 }
 await maskP;
 applyAll();
 await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
 endBoot();
 setTimeout(work, 1500);
 setTimeout(addToTools, 1500);
}
boot().catch(() => { cLoaded = true; endBoot(); });
})();
