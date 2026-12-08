(() => {
const g = id => document.getElementById(id);
const ON = 'funko_cut_on', BAD = 'funko_nocut';
const on = () => localStorage.getItem(ON) !== '0';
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
let db = null;
try { indexedDB.deleteDatabase('funko-cuts'); } catch (e) {}
function openDb() {
 return new Promise(ok => {
  try {
   const r = indexedDB.open('funko-cuts2', 1);
   r.onupgradeneeded = () => r.result.createObjectStore('c');
   r.onsuccess = () => ok(r.result);
   r.onerror = () => ok(null);
  } catch (e) { ok(null); }
 });
}
async function loadAll() {
 db = await openDb();
 if (!db) return;
 await new Promise(ok => {
  try {
   const rq = db.transaction('c').objectStore('c').openCursor();
   rq.onsuccess = () => { const c = rq.result; if (c) { CUT.set(c.key, c.value); c.continue(); } else ok(); };
   rq.onerror = () => ok();
  } catch (e) { ok(); }
 });
}
function put(k, v) { CUT.set(k, v); if (db) { try { db.transaction('c', 'readwrite').objectStore('c').put(v, k); } catch (e) {} } }
function clearAll() { CUT.clear(); if (db) { try { db.transaction('c', 'readwrite').objectStore('c').clear(); } catch (e) {} } }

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

// returns a PNG data URL, '' when it looks unsafe, or null when the border is not plain enough
async function makeCut(src, opt) {
 const img = await loadI(src);
 const k = Math.min(1, 560 / Math.max(img.width, img.height));
 const W = Math.max(1, Math.round(img.width * k)), H = Math.max(1, Math.round(img.height * k));
 const c = document.createElement('canvas');
 c.width = W; c.height = H;
 const x = c.getContext('2d', { willReadFrequently: true });
 x.fillStyle = '#fff';
 x.fillRect(0, 0, W, H);
 x.drawImage(img, 0, 0, W, H);
 const id = x.getImageData(0, 0, W, H), d = id.data, N = W * H;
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
 let big = 0;
 for (let l = 1; l <= nl; l++) if (sizes[l] > big) big = sizes[l];
 for (let i = 0; i < N; i++) if (!bg[i] && sizes[lab[i]] < big * 0.15) bg[i] = 1;
 let fg = 0;
 for (let i = 0; i < N; i++) if (!bg[i]) fg++;
 const frac = fg / N;
 if (frac < 0.05 || frac > 0.92) return '';
 let hit = 0, tot = 0;
 for (let a = 0.35; a <= 0.651; a += 0.15) for (let b = 0.35; b <= 0.651; b += 0.15) { tot++; if (!bg[Math.floor(H * b) * W + Math.floor(W * a)]) hit++; }
 if (hit / tot < 0.6) return '';
 const m = new Float32Array(N);
 for (let i = 0; i < N; i++) m[i] = bg[i] ? 0 : 1;
 const sm = blur(blur(m, W, H, 2), W, H, 2);
 let minX = W, minY = H, maxX = -1, maxY = -1;
 for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
  const i = y * W + xx, a = sstep(0.42, 0.86, sm[i]);
  d[i * 4 + 3] = Math.round(a * 255);
  if (a > 0.03) { if (xx < minX) minX = xx; if (xx > maxX) maxX = xx; if (y < minY) minY = y; if (y > maxY) maxY = y; }
 }
 if (maxX < 0) return '';
 x.putImageData(id, 0, 0);
 const pad = 3, sx = Math.max(0, minX - pad), sy = Math.max(0, minY - pad), sw = Math.min(W, maxX + pad + 1) - sx, sh = Math.min(H, maxY + pad + 1) - sy;
 const sc = Math.min(1, 440 / Math.max(sw, sh));
 const o = document.createElement('canvas');
 o.width = Math.max(1, Math.round(sw * sc)); o.height = Math.max(1, Math.round(sh * sc));
 const ox = o.getContext('2d');
 ox.imageSmoothingEnabled = true;
 ox.imageSmoothingQuality = 'high';
 ox.drawImage(c, sx, sy, sw, sh, 0, 0, o.width, o.height);
 return o.toDataURL('image/png');
}

const pend = new Map();
function ensure(src) {
 const k = hash(src);
 if (CUT.has(k)) return Promise.resolve(CUT.get(k) || '');
 if (isPng(src)) return Promise.resolve('');
 if (pend.has(k)) return pend.get(k);
 const p = (async () => {
  let v = await makeCut(src, { T: 236, b: 0.9, e: 10 });
  if (v === null) v = await makeCut(src, { T: 229, b: 0.78, e: 12 });
  return v || '';
 })().catch(() => '').then(v => { put(k, v); pend.delete(k); return v; });
 pend.set(k, p);
 return p;
}
function cutFor(src) {
 if (!src || !on()) return null;
 if (isPng(src)) return src;
 const k = hash(src);
 if (badSet().has(k)) return null;
 return CUT.get(k) || null;
}
window.VCut = { cutFor, ensure, on };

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

function applyAll() {
 if (!on()) return;
 const map = new Map(items.map(i => [i.id, i]));
 document.querySelectorAll('#list .item').forEach(el => {
  const im = el.querySelector('img.thumb:not(.cutx)');
  const it = map.get(el.dataset.id);
  if (!im || !it || !it.photo) return;
  const c = cutFor(it.photo);
  if (!c) return;
  im.src = c; im.classList.remove('jpg'); im.classList.add('cutx');
 });
 document.querySelectorAll('#hmRec .hm-rc').forEach(b => {
  const im = b.querySelector('.im img:not(.cutx)');
  const it = map.get(b.dataset.id);
  if (!im || !it || !it.photo) return;
  const c = cutFor(it.photo);
  if (!c) return;
  im.src = c; im.classList.remove('jpg'); im.classList.add('cutx');
 });
}

let working = false, prog = { done: 0, total: 0 };
function status() {
 const e = g('cutSt');
 if (!e) return;
 let ready = 0, kept = 0;
 items.forEach(i => { if (!i.photo || isPng(i.photo)) return; const v = CUT.get(hash(i.photo)); if (v) ready++; else if (v === '') kept++; });
 e.textContent = ready + ' cutouts ready \u00b7 ' + kept + ' kept as original (background was not plain white or looked unsafe)' + (working ? ' \u00b7 working: ' + prog.done + ' of ' + prog.total : '');
}
async function work() {
 if (working || !on()) return;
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
   await sleep(25);
  }
  applyAll();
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
 const bs = badSet(), tiles = [];
 items.forEach(i => {
  if (!i.photo || isPng(i.photo)) return;
  const k = hash(i.photo), v = CUT.get(k);
  if (v) tiles.push(`<button type='button' class='cut-t${bs.has(k) ? ' bad' : ''}' data-k='${k}'><img src='${v}'><span>${esc(i.name || '')}</span></button>`);
 });
 d.innerHTML = `<div class='sheet'><div class='sh'><button class='back' data-back type='button'>\u2039 Back</button><b>Photo Cutouts</b><span class='sp'></span></div><div class='pad'>
<label style='display:flex;gap:10px;align-items:center;margin-bottom:8px'><input type='checkbox' id='cutOn' style='width:auto'${on() ? ' checked' : ''}> Remove photo backgrounds</label>
<div class='note' id='cutSt'></div>
<button class='btn sec full' id='cutRe' type='button' style='margin-top:10px'>Rebuild All Cutouts</button>
<div class='note' style='margin-top:10px'>Cutouts are made on this phone and never replace your original photos. Tap any picture that looks wrong to switch that Pop back to its original photo.</div>
<div class='cut-grid'>${tiles.join('') || "<div class='note'>No cutouts yet. They are made in the background after the app opens.</div>"}</div></div></div>`;
 status();
 if (!d.open) d.showModal();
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

loadAll().then(() => { applyAll(); setTimeout(work, 2000); setTimeout(addToTools, 1500); });
})();
