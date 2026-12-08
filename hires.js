(() => {
const g = id => document.getElementById(id);
const DAY = 86400000;

try {
 fitImage = async function (src, max) {
  const m = (max === undefined || max === 520) ? 900 : max;
  const img = await loadImg(src);
  const k = Math.min(1, m / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = '#fff';
  x.fillRect(0, 0, w, h);
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, 0, 0, w, h);
  return c.toDataURL('image/jpeg', 0.86);
 };
} catch (e) {}

const S = { scope: '', limit: 15 };
let R = [], abort = false, msg = '';
const st = document.createElement('style');
st.textContent = `
#hqDlg .pad{padding-bottom:30px}
.hq-ba{display:flex;gap:10px;align-items:center;margin:8px 0}
.hq-ba div{flex:1;text-align:center;font-size:11px;color:var(--mut)}
.hq-ba img{width:100%;height:130px;object-fit:contain;background:#fff;border-radius:12px;display:block;margin-bottom:4px}
.hq-ba .ar{flex:none;font-size:22px;color:var(--ac)}
.hq-btns{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.hq-btns button{border:0;border-radius:12px;padding:11px;font-weight:700;font-size:13px;background:rgba(255,255,255,.1);color:var(--tx)}
.hq-btns .ok{background:#22c55e;color:#04210f}
`;
document.head.appendChild(st);

const loadI = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('image')); i.src = s; });
function sig(im) {
 const N = 32, c = document.createElement('canvas');
 c.width = c.height = N;
 const x = c.getContext('2d', { willReadFrequently: true });
 x.fillStyle = '#fff'; x.fillRect(0, 0, N, N);
 const k = Math.min(N / im.width, N / im.height), w = im.width * k, h = im.height * k;
 x.drawImage(im, (N - w) / 2, (N - h) / 2, w, h);
 const d = x.getImageData(0, 0, N, N).data, a = new Float32Array(N * N);
 let m = 0;
 for (let i = 0; i < a.length; i++) { a[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11; m += a[i]; }
 m /= a.length;
 let s = 0;
 for (let i = 0; i < a.length; i++) { a[i] -= m; s += a[i] * a[i]; }
 const sd = Math.sqrt(s) || 1;
 for (let i = 0; i < a.length; i++) a[i] /= sd;
 return a;
}
const corr = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };

function dlg() {
 let d = g('hqDlg');
 if (d) return d;
 d = document.createElement('dialog');
 d.id = 'hqDlg';
 document.body.appendChild(d);
 d.addEventListener('click', onClick);
 d.addEventListener('change', e => {
  if (e.target.id === 'hq_scope') { S.scope = e.target.value; S.limit = Math.max(1, Math.min(pool().length || 1, 15)); setup(); }
  else if (e.target.id === 'hq_limit') { S.limit = Math.max(1, parseInt(e.target.value, 10) || 1); setup(); }
 });
 d.addEventListener('close', () => { abort = true; try { render(); } catch (e) {} });
 return d;
}
const head = t => `<div class='sh'><button class='back' data-q='close' type='button'>\u2039 Back</button><b>${t}</b><span class='sp'></span></div>`;

function pool() {
 if (!S.scope) return [];
 const k = S.scope.slice(0, 2), v = S.scope.slice(2), now = Date.now();
 return items.filter(i => (k === 'c:' ? i.collection === v : i.theme === v)).filter(i => i.photo && !isPng(i.photo) && !i.hq && !(i.hqTry && now - i.hqTry < 30 * DAY)).sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
}
function setup() {
 const c = new Map(), t = new Map();
 items.forEach(i => { if (!i.photo || isPng(i.photo) || i.hq) return; if (i.collection) c.set(i.collection, (c.get(i.collection) || 0) + 1); if (i.theme) t.set(i.theme, (t.get(i.theme) || 0) + 1); });
 const o = a => Array.from(a.entries()).sort((x, y) => x[0].localeCompare(y[0]));
 const sel = (pre, arr) => arr.map(a => `<option value='${pre}${esc(a[0])}'${S.scope === pre + a[0] ? ' selected' : ''}>${esc(a[0])} (${a[1]})</option>`).join('');
 const n = pool().length, take = Math.min(n, Math.max(1, S.limit || 1));
 const resume = R.some(r => r.state === 'pending') ? `<button class='btn sec full' type='button' data-q='resume' style='margin-bottom:14px'>Resume Review (${R.filter(r => r.state === 'pending').length} waiting)</button>` : '';
 dlg().innerHTML = `<div class='sheet'>${head('Photo Quality')}<div class='pad'>${resume}
<div class='note' style='margin-bottom:10px'>Looks for a larger copy of the same picture you already have. It only suggests a replacement when the picture matches closely, and nothing changes until you approve it. Larger photos use more storage and sync a little slower.</div>
<div class='card'><label>What to upgrade<select id='hq_scope'><option value=''>Choose a collection or theme</option><optgroup label='Collections'>${sel('c:', o(c))}</optgroup><optgroup label='Themes'>${sel('t:', o(t))}</optgroup></select></label>
<label>Check up to this many Pops<input id='hq_limit' type='number' inputmode='numeric' min='1' value='${S.limit}'></label></div>
<div class='note' style='margin:10px 2px'>${S.scope ? n + ' Pops can be checked. This run checks ' + take + ' and uses ' + take + ' photo search credits.' : 'Choose something to begin.'}</div>
<button class='btn full' type='button' data-q='start'${n ? '' : ' disabled'}>Start</button></div></div>`;
}

async function findBetter(it) {
 const cur = await loadI(it.photo), curMax = Math.max(cur.width, cur.height);
 if (curMax >= 800) return { done: true };
 const q = ['funko pop', it.name, it.number ? String(it.number).replace(/[^0-9a-z]/gi, '') : '', isChase(it) ? 'chase' : ''].filter(Boolean).join(' ');
 let d;
 try { const r = await fetch('/api/photos?q=' + encodeURIComponent(q)); d = await r.json(); } catch (e) { return { error: 'Network problem' }; }
 if (d.error) return { error: d.error };
 const a = sig(cur);
 let best = null;
 for (const c of (d.images || []).slice(0, 6)) {
  if (abort) break;
  if (!c.full) continue;
  try {
   const resp = await fetch('/api/img?u=' + encodeURIComponent(c.full));
   if (!resp.ok) continue;
   const url = URL.createObjectURL(await resp.blob());
   const im = await loadI(url).catch(() => null);
   if (!im) { URL.revokeObjectURL(url); continue; }
   const mx = Math.max(im.width, im.height);
   if (mx < Math.max(700, curMax * 1.4)) { URL.revokeObjectURL(url); continue; }
   const cr = corr(a, sig(im));
   if (cr > 0.88 && (!best || cr > best.cor)) { if (best) URL.revokeObjectURL(best.url); best = { url, cor: cr, w: im.width, h: im.height }; }
   else URL.revokeObjectURL(url);
  } catch (e) {}
 }
 return { best, curW: cur.width, curH: cur.height };
}

async function start() {
 const list = pool().slice(0, Math.max(1, S.limit));
 if (!list.length) return;
 R = []; abort = false; msg = '';
 dlg().innerHTML = `<div class='sheet'>${head('Checking Photos')}<div class='pad'><div id='hqTx' class='note'></div><button class='btn sec full' type='button' data-q='stop' style='margin-top:16px'>Stop And Review</button><div class='note' style='margin-top:10px'>Keep this screen open while it runs.</div></div></div>`;
 for (let k = 0; k < list.length && !abort; k++) {
  const it = list[k], tx = g('hqTx');
  if (tx) tx.textContent = (it.name || '') + ' (' + (k + 1) + ' of ' + list.length + ')';
  const r = await findBetter(it);
  if (r.error) { msg = r.error; break; }
  if (r.done) { it.hq = 1; await save(); continue; }
  if (r.best) R.push({ id: it.id, url: r.best.url, cor: r.best.cor, w: r.best.w, h: r.best.h, curW: r.curW, curH: r.curH, state: 'pending' });
  else { it.hqTry = Date.now(); await save(); }
 }
 if (dlg().open) review();
}

function card(i) {
 const r = R[i], it = items.find(x => x.id === r.id) || {};
 let foot = '';
 if (r.state === 'pending') foot = `<div class='hq-btns'><button class='ok' type='button' data-q='ok' data-i='${i}'>Use Larger Photo</button><button type='button' data-q='no' data-i='${i}'>Keep Current</button></div>`;
 else if (r.state === 'ok') foot = `<div style='color:#4ade80;font-weight:700;margin-top:8px'>\u2713 Replaced</div>`;
 else foot = `<div style='color:var(--mut);font-weight:700;margin-top:8px'>Kept the current photo</div>`;
 return `<div class='tl-card' id='hqc${i}'><b>${esc(it.name || '')}</b> <span style='color:var(--mut)'>${it.number ? '#' + esc(it.number) : ''}</span><div class='hq-ba'><div><img src='${it.photo || ''}' alt=''>${r.curW}\u00d7${r.curH}</div><span class='ar'>\u2192</span><div><img src='${r.url}' alt=''>${r.w}\u00d7${r.h}</div></div><div class='note'>${Math.round(r.cor * 100)}% match</div>${foot}</div>`;
}
function review() {
 const pend = R.filter(r => r.state === 'pending').length, strong = R.filter(r => r.state === 'pending' && r.cor >= 0.95).length;
 dlg().innerHTML = `<div class='sheet'>${head('Review Photos')}<div class='pad'><div class='note' id='hqSum'>${R.length} larger photos found \u00b7 ${pend} waiting.${msg ? '<br>' + esc(msg) : ''}</div>${strong ? `<button class='btn full' type='button' data-q='all'>Use ${strong} Closest Matches</button><div class='note' style='margin:6px 0 12px'>Closest means a match of 95% or more.</div>` : ''}${R.length ? R.map((r, i) => card(i)).join('') : "<div class='tl-empty'>No larger copy of these photos was found.</div>"}</div></div>`;
}
function put2(i) { const el = g('hqc' + i); if (el) el.outerHTML = card(i); const s = g('hqSum'); if (s) s.textContent = R.length + ' larger photos found \u00b7 ' + R.filter(r => r.state === 'pending').length + ' waiting.'; }
async function replace(r) {
 const it = items.find(x => x.id === r.id);
 if (!it) return false;
 let data = await fitImage(r.url, 900);
 if (data.length > 650000) data = await fitImage(r.url, 700);
 it.photo = data; it.hq = 1; it.updated = Date.now();
 r.state = 'ok';
 return true;
}
async function onClick(e) {
 const b = e.target.closest ? e.target.closest('[data-q]') : null;
 if (!b) return;
 const k = b.dataset.q, i = parseInt(b.dataset.i, 10), r = R[i];
 if (k === 'close') { const d = dlg(); if (d.open) d.close(); }
 else if (k === 'start') start();
 else if (k === 'stop') abort = true;
 else if (k === 'resume') review();
 else if (k === 'ok' && r && r.state === 'pending') { if (await replace(r)) { await save(); markDirty(r.id, 'u'); flushDirty().catch(() => {}); } put2(i); }
 else if (k === 'no' && r && r.state === 'pending') { r.state = 'no'; const it = items.find(x => x.id === r.id); if (it) { it.hqTry = Date.now(); await save(); } put2(i); }
 else if (k === 'all') {
  const idxs = R.map((x, n) => n).filter(n => R[n].state === 'pending' && R[n].cor >= 0.95);
  if (!idxs.length || !confirm('Replace ' + idxs.length + ' photos with their larger copies?')) return;
  const ids = [];
  for (const n of idxs) { if (await replace(R[n])) ids.push(R[n].id); }
  await save();
  ids.forEach(id => markDirty(id, 'u'));
  flushDirty().catch(() => {});
  review();
 }
}

function addToTools() {
 const b = document.querySelector('#stTools .st-b');
 if (!b || g('tlHq')) return;
 b.insertAdjacentHTML('afterbegin', "<button type='button' class='btn sec full' id='tlHq'>Upgrade Photo Quality</button>");
 g('tlHq').addEventListener('click', () => {
  const s = g('settings');
  if (s && s.open) s.close();
  setup();
  const d = dlg();
  if (!d.open) d.showModal();
 });
}
const gear = g('gear');
if (gear) gear.addEventListener('click', () => setTimeout(addToTools, 600));
setTimeout(addToTools, 1600);
})();
