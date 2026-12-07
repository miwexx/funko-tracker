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

function trim(blob) {
 return new Promise((ok, no) => {
  const u = URL.createObjectURL(blob);
  const im = new Image();
  im.onload = () => {
   try {
    const w = im.naturalWidth, h = im.naturalHeight;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, w, h).data;
    let minX = w, minY = h, maxX = -1, maxY = -1, solid = 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
     if (d[(j * w + i) * 4 + 3] > 24) { solid++; if (i < minX) minX = i; if (i > maxX) maxX = i; if (j < minY) minY = j; if (j > maxY) maxY = j; }
    }
    URL.revokeObjectURL(u);
    if (maxX < 0 || solid < w * h * 0.04) { no(new Error('almost nothing left after removal')); return; }
    const pad = 4, sx = Math.max(0, minX - pad), sy = Math.max(0, minY - pad);
    const sw = Math.min(w, maxX + pad + 1) - sx, sh = Math.min(h, maxY + pad + 1) - sy;
    const o = document.createElement('canvas');
    o.width = sw; o.height = sh;
    o.getContext('2d').drawImage(c, sx, sy, sw, sh, 0, 0, sw, sh);
    o.toBlob(b => b ? ok(b) : no(new Error('could not save cutout')), 'image/png');
   } catch (e) { URL.revokeObjectURL(u); no(e); }
  };
  im.onerror = () => { URL.revokeObjectURL(u); no(new Error('could not read result')); };
  im.src = u;
 });
}

let running = false, stopFlag = false;
const failed = new Set();

function msg(t) { const m = g('cutMsg'); if (m) m.textContent = t; }
function withPhoto() { return items.filter(i => i.photo); }
function info() {
 const e = g('cutInfo');
 if (!e) return;
 const wp = withPhoto();
 const done = wp.filter(i => have.has(mkey(i.photo))).length;
 const old = wp.filter(i => !have.has(mkey(i.photo)) && have.has(key(i.photo))).length;
 e.textContent = wp.length + ' Pops have a photo \u00b7 ' + done + ' done with the better model \u00b7 ' + (wp.length - done) + ' left' + (old ? ' (' + old + ' still use an older, lower quality cutout)' : '') + '.';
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
 const todo = withPhoto().filter(i => !have.has(mkey(i.photo)) && !failed.has(i.id)).sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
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
  msg('Working: ' + (n + 1) + ' of ' + list.length + ' \u00b7 ' + (it.name || 'Pop') + (n === 0 ? ' (first one is slow while the bigger model downloads, about 80 MB)' : ''));
  const t0 = performance.now();
  try {
   const src = it.photo;
   const blob = await (await fetch(src)).blob();
   const out = await rb(blob, {
    model: 'medium',
    output: { format: 'image/png' },
    progress: (k, cur, tot) => { if (n === 0 && tot) msg('Downloading model: ' + Math.round(cur / tot * 100) + '%'); }
   });
   const cut = await trim(out);
   const k = mkey(src);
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
 pad.insertAdjacentHTML('beforeend', "<div class='card' id='cutCard'><b>Remove Backgrounds (Test)</b><div class='note' style='margin:6px 0'>Uses an AI tool that runs on this phone to cut each Pop out of its white background. This version uses the better, larger model (about 80 MB download the first time). Your saved photos are never changed. Cutouts are kept on this device only and do not sync. Use Wi-Fi, plug in the phone and keep this screen open.</div><div id='cutInfo' class='note'></div><button type='button' class='btn sec full' id='cutTest'>Test On Next 10 Pops</button><button type='button' class='btn sec full' id='cutAll'>Run On All Pops</button><button type='button' class='btn sec full' id='cutStop' hidden>Stop</button><button type='button' class='btn sec full' id='cutShow'></button><button type='button' class='btn sec full' id='cutClear'>Delete All Cutouts</button><div id='cutMsg' class='note' style='margin-top:8px'></div></div>");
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
  const k = have.has(mkey(src)) ? mkey(src) : (have.has(key(src)) ? key(src) : null);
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
