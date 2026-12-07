(() => {
const g = id => document.getElementById(id);
const LIB = 'https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.5.5/+esm';
const SHOW = 'funko_cut_show';
const showOn = () => localStorage.getItem(SHOW) !== '0';

const st = document.createElement('style');
st.textContent = `
.item{background:var(--card);border:1px solid var(--line);box-shadow:none}
#cutCard [hidden]{display:none!important}
`;
document.head.appendChild(st);

let dbp = null;
const db = () => dbp || (dbp = new Promise((ok, no) => {
 const r = indexedDB.open('vitrine_cuts', 1);
 r.onupgradeneeded = () => r.result.createObjectStore('c');
 r.onsuccess = () => ok(r.result);
 r.onerror = () => no(r.error);
}));
const tx = (mode, fn) => db().then(d => new Promise((ok, no) => {
 const t = d.transaction('c', mode);
 const q = fn(t.objectStore('c'));
 t.oncomplete = () => ok(q && q.result);
 t.onerror = () => no(t.error);
 t.onabort = () => no(t.error);
}));
const getC = k => tx('readonly', s => s.get(k));
const putC = (k, v) => tx('readwrite', s => s.put(v, k));
const keysC = () => tx('readonly', s => s.getAllKeys());
const clearC = () => tx('readwrite', s => s.clear());

function key(src) {
 let h = 5381;
 for (let i = 0; i < src.length; i++) h = ((h << 5) + h + src.charCodeAt(i)) | 0;
 return src.length + ':' + h;
}
const mkey = src => 'm:' + key(src);
const rkey = src => 'r:' + key(src);

let have = new Set();
const ready = keysC().then(k => { have = new Set(k || []); }).catch(() => {});
const urls = new Map();
async function urlFor(k) {
 if (urls.has(k)) return urls.get(k);
 const b = await getC(k);
 const u = b ? URL.createObjectURL(b) : null;
 urls.set(k, u);
 return u;
}

let lib = null;
async function loadLib() {
 if (lib) return lib;
 const m = await import(LIB);
 lib = m.removeBackground || m.default;
 if (typeof lib !== 'function') throw new Error('tool did not load');
 return lib;
}

function loadImg(url) {
 return new Promise((ok, no) => {
  const im = new Image();
  im.onload = () => ok(im);
  im.onerror = () => no(new Error('could not read image'));
  im.src = url;
 });
}

function morph(m, w, h, r, dil) {
 const out = new Uint8Array(w * h), tmp = new Uint8Array(w * h);
 const pre = new Int32Array(Math.max(w, h) + 1);
 const test = v => dil ? v > 0 : v === 0;
 for (let y = 0; y < h; y++) {
  pre[0] = 0;
  for (let x = 0; x < w; x++) { const v = m[y * w + x]; pre[x + 1] = pre[x] + (dil ? v : 1 - v); }
  for (let x = 0; x < w; x++) {
   const a = Math.max(0, x - r), b = Math.min(w, x + r + 1);
   tmp[y * w + x] = test(pre[b] - pre[a]) ? 1 : 0;
  }
 }
 for (let x = 0; x < w; x++) {
  pre[0] = 0;
  for (let y = 0; y < h; y++) { const v = tmp[y * w + x]; pre[y + 1] = pre[y] + (dil ? v : 1 - v); }
  for (let y = 0; y < h; y++) {
   const a = Math.max(0, y - r), b = Math.min(h, y + r + 1);
   out[y * w + x] = test(pre[b] - pre[a]) ? 1 : 0;
  }
 }
 return out;
}

function fillHoles(m, w, h) {
 const seen = new Uint8Array(w * h), stack = [];
 const push = q => { if (!seen[q] && !m[q]) { seen[q] = 1; stack.push(q); } };
 for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
 for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
 while (stack.length) {
  const q = stack.pop(), x = q % w, y = (q - x) / w;
  if (x > 0) push(q - 1);
  if (x < w - 1) push(q + 1);
  if (y > 0) push(q - w);
  if (y < h - 1) push(q + w);
 }
 const out = new Uint8Array(w * h);
 for (let q = 0; q < w * h; q++) out[q] = (m[q] || !seen[q]) ? 1 : 0;
 return out;
}

function dropSpecks(m, w, h, minFrac) {
 const lab = new Uint8Array(w * h), out = new Uint8Array(w * h);
 const minA = Math.max(30, Math.round(w * h * minFrac));
 for (let s = 0; s < w * h; s++) {
  if (!m[s] || lab[s]) continue;
  const comp = [s], stack = [s];
  lab[s] = 1;
  while (stack.length) {
   const q = stack.pop(), x = q % w, y = (q - x) / w;
   const nb = [];
   if (x > 0) nb.push(q - 1);
   if (x < w - 1) nb.push(q + 1);
   if (y > 0) nb.push(q - w);
   if (y < h - 1) nb.push(q + w);
   for (const n of nb) if (m[n] && !lab[n]) { lab[n] = 1; stack.push(n); comp.push(n); }
  }
  if (comp.length >= minA) for (const q of comp) out[q] = 1;
 }
 return out;
}

async function repair(srcUrl, outBlob) {
 const A = await loadImg(srcUrl);
 const ou = URL.createObjectURL(outBlob);
 let B;
 try { B = await loadImg(ou); } finally { URL.revokeObjectURL(ou); }
 const w = A.naturalWidth, h = A.naturalHeight;
 const ca = document.createElement('canvas');
 ca.width = w; ca.height = h;
 const xa = ca.getContext('2d', { willReadFrequently: true });
 xa.drawImage(A, 0, 0);
 const pa = xa.getImageData(0, 0, w, h);
 const cb = document.createElement('canvas');
 cb.width = w; cb.height = h;
 const xb = cb.getContext('2d', { willReadFrequently: true });
 xb.drawImage(B, 0, 0, w, h);
 const pb = xb.getImageData(0, 0, w, h).data;
 let m = new Uint8Array(w * h);
 for (let q = 0; q < w * h; q++) m[q] = pb[q * 4 + 3] > 80 ? 1 : 0;
 const r = Math.max(4, Math.round(Math.max(w, h) * 0.035));
 m = morph(morph(m, w, h, r, true), w, h, r, false);
 m = fillHoles(m, w, h);
 m = dropSpecks(m, w, h, 0.01);
 m = morph(m, w, h, 1, false);
 const d = pa.data;
 let minX = w, minY = h, maxX = -1, maxY = -1, solid = 0;
 for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  const q = y * w + x;
  if (m[q]) {
   d[q * 4 + 3] = 255; solid++;
   if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
  } else d[q * 4 + 3] = 0;
 }
 if (maxX < 0 || solid < w * h * 0.04) throw new Error('almost nothing left after removal');
 xa.putImageData(pa, 0, 0);
 const pad = 4, sx = Math.max(0, minX - pad), sy = Math.max(0, minY - pad);
 const sw = Math.min(w, maxX + pad + 1) - sx, sh = Math.min(h, maxY + pad + 1) - sy;
 const o = document.createElement('canvas');
 o.width = sw; o.height = sh;
 o.getContext('2d').drawImage(ca, sx, sy, sw, sh, 0, 0, sw, sh);
 return new Promise((ok, no) => o.toBlob(b => b ? ok(b) : no(new Error('could not save cutout')), 'image/png'));
}

let running = false, stopFlag = false;
const failed = new Set();

function msg(t) { const m = g('cutMsg'); if (m) m.textContent = t; }
function withPhoto() { return items.filter(i => i.photo); }
function info() {
 const e = g('cutInfo');
 if (!e) return;
 const wp = withPhoto();
 const done = wp.filter(i => have.has(rkey(i.photo))).length;
 const old = wp.filter(i => !have.has(rkey(i.photo)) && (have.has(mkey(i.photo)) || have.has(key(i.photo)))).length;
 e.textContent = wp.length + ' Pops have a photo \u00b7 ' + done + ' done with the repair version \u00b7 ' + (wp.length - done) + ' left' + (old ? ' (' + old + ' still show an older cutout)' : '') + '.';
}
function setRunning(on) {
 running = on;
 ['cutTest', 'cutAll', 'cutClear', 'cutShow'].forEach(id => { const b = g(id); if (b) b.disabled = on; });
 const s = g('cutStop');
 if (s) s.hidden = !on;
}

async function run(limit) {
 if (running) return;
 await ready;
 stopFlag = false;
 const todo = withPhoto().filter(i => !have.has(rkey(i.photo)) && !failed.has(i.id)).sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
 const list = limit ? todo.slice(0, limit) : todo;
 if (!list.length) { msg('Nothing to do. Every Pop with a photo is done, or the rest failed earlier.'); return; }
 setRunning(true);
 let wl = null;
 try { if (navigator.wakeLock) wl = await navigator.wakeLock.request('screen'); } catch (e) {}
 msg('Loading the cutout tool\u2026');
 let rb;
 try { rb = await loadLib(); } catch (e) {
  msg('Could not load the cutout tool (' + (e && e.message ? e.message : 'unknown error') + '). Check your connection and try again.');
  setRunning(false);
  if (wl) try { wl.release(); } catch (er) {}
  return;
 }
 let ok = 0, bad = 0, last = '', total = 0;
 const t00 = performance.now();
 for (let n = 0; n < list.length; n++) {
  if (stopFlag) break;
  const it = list[n];
  msg('Working: ' + (n + 1) + ' of ' + list.length + ' \u00b7 ' + (it.name || 'Pop'));
  const t0 = performance.now();
  try {
   const src = it.photo;
   const blob = await (await fetch(src)).blob();
   const out = await rb(blob, {
    model: 'medium',
    output: { format: 'image/png' },
    progress: (k, cur, tot) => { if (n === 0 && tot) msg('Downloading model: ' + Math.round(cur / tot * 100) + '%'); }
   });
   const cut = await repair(src, out);
   const k = rkey(src);
   await putC(k, cut);
   have.add(k);
   urls.delete(k);
   ok++;
   total += performance.now() - t0;
  } catch (e) {
   bad++;
   failed.add(it.id);
   last = e && e.message ? e.message : String(e);
  }
  info();
  await new Promise(r => setTimeout(r, 30));
 }
 const secs = ok ? (total / ok / 1000).toFixed(1) : '0';
 msg((stopFlag ? 'Stopped. ' : 'Finished. ') + ok + ' made, ' + bad + ' failed' + (bad ? ' (last error: ' + last + ')' : '') + '. About ' + secs + ' seconds per photo, ' + Math.round((performance.now() - t00) / 1000) + ' seconds in total. Open a few of those Pops to check them.');
 setRunning(false);
 info();
 if (wl) try { wl.release(); } catch (e) {}
}

function showLabel() { return 'Show Cutouts On Details Page: ' + (showOn() ? 'On' : 'Off'); }
function addCard() {
 const pad = document.querySelector('#settings .pad');
 if (!pad || g('cutCard')) return;
 pad.insertAdjacentHTML('beforeend', "<div class='card' id='cutCard'><b>Remove Backgrounds (Test)</b><div class='note' style='margin:6px 0'>Uses an AI tool that runs on this phone to cut each Pop out of its white background, then repairs gaps using your original photo. Your saved photos are never changed. Cutouts are kept on this device only and do not sync. Use Wi-Fi, plug in the phone and keep this screen open.</div><div id='cutInfo' class='note'></div><button type='button' class='btn sec full' id='cutTest'>Test On Next 10 Pops</button><button type='button' class='btn sec full' id='cutAll'>Run On All Pops</button><button type='button' class='btn sec full' id='cutStop' hidden>Stop</button><button type='button' class='btn sec full' id='cutShow'></button><button type='button' class='btn sec full' id='cutClear'>Delete All Cutouts</button><div id='cutMsg' class='note' style='margin-top:8px'></div></div>");
 g('cutShow').textContent = showLabel();
 g('cutTest').addEventListener('click', () => run(10));
 g('cutAll').addEventListener('click', () => run(0));
 g('cutStop').addEventListener('click', () => { stopFlag = true; msg('Stopping after this photo\u2026'); });
 g('cutShow').addEventListener('click', () => {
  localStorage.setItem(SHOW, showOn() ? '0' : '1');
  g('cutShow').textContent = showLabel();
  msg('Close the Pop and open it again to see the change.');
 });
 g('cutClear').addEventListener('click', async () => {
  if (running) return;
  if (!window.confirm('Delete all cutouts on this device? Your photos stay as they are.')) return;
  try { await clearC(); } catch (e) {}
  have = new Set();
  urls.forEach(u => { if (u) URL.revokeObjectURL(u); });
  urls.clear();
  failed.clear();
  info();
  msg('All cutouts deleted.');
 });
 ready.then(info);
}

function scan() {
 if (!showOn()) return;
 document.querySelectorAll('#dlg .sc-img-box img.jpg, #dlg .gl-slide img.jpg').forEach(img => {
  if (img.dataset.cut) return;
  const src = img.getAttribute('src');
  if (!src || !/^data:/.test(src)) return;
  img.dataset.cut = '1';
  const k = [rkey(src), mkey(src), key(src)].find(x => have.has(x));
  if (!k) return;
  urlFor(k).then(u => { if (u && img.isConnected) { img.src = u; img.classList.remove('jpg'); } }).catch(() => {});
 });
}
let t = 0;
new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => ready.then(scan), 30); }).observe(document.body, { childList: true, subtree: true });

addCard();
const gear = g('gear');
if (gear) gear.addEventListener('click', () => setTimeout(() => { addCard(); info(); }, 50));
})();
