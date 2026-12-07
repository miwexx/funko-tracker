(() => {
const g = id => document.getElementById(id);
const SKIP_KEY = 'funko_batch_skip';
const skips = () => { try { return new Set(JSON.parse(localStorage.getItem(SKIP_KEY) || '[]')); } catch (e) { return new Set(); } };
const saveSkips = s => localStorage.setItem(SKIP_KEY, JSON.stringify(Array.from(s)));
const clean = n => String(n || '').replace(/[()\[\]#"]/g, ' ').replace(/\s+/g, ' ').trim();
const baseQuery = i => ['Funko Pop', /^other$/i.test(i.collection || '') ? '' : i.collection, clean(i.name), i.number].filter(Boolean).join(' ');
const B = { queue: [], pos: 0, cache: new Map(), custom: {}, chosen: [], shown: 5, cur: null, done: 0, skipped: 0, saving: 0, chain: Promise.resolve(), fails: [], token: 0, open: false };

const st = document.createElement('style');
st.textContent = `
.bt{display:flex;flex-direction:column;height:100%;overflow:hidden;padding-bottom:0}
.bt .sh .cnt{font-size:12px;color:var(--mut);width:70px;text-align:right}
.bt-det{flex:none;padding:12px 16px;background:rgba(255,255,255,.05);border-bottom:1px solid var(--line)}
.bt-n{font-size:20px;font-weight:800;line-height:1.2;text-transform:none}
.bt-s{font-size:13px;color:var(--mut);margin-top:3px}
.bt-chips{margin-top:6px;display:flex;flex-wrap:wrap;gap:6px}
.bt-chips span{background:rgba(255,255,255,.12);border-radius:999px;padding:3px 9px;font-size:11px;font-weight:700}
.bt-body{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:12px 16px}
.bt-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.bt-c{position:relative;aspect-ratio:1;border-radius:12px;border:2px solid var(--line);background:#fff;overflow:hidden;cursor:pointer}
.bt-c img{width:100%;height:100%;object-fit:contain;padding:3px;display:block}
.bt-c.on{border-color:var(--ac);box-shadow:0 0 0 2px var(--ac)}
.bt-c b{position:absolute;top:4px;left:4px;width:22px;height:22px;border-radius:50%;background:var(--ac);color:#1a1100;font-size:12px;line-height:22px;text-align:center;display:none}
.bt-c.on b{display:block}
.bt-foot{flex:none;padding:10px 16px calc(env(safe-area-inset-bottom) + 10px);border-top:1px solid var(--line);background:var(--bg)}
.bt-row{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px}
.bt-row .btn{margin:0;padding:10px 4px;font-size:13px;white-space:normal;line-height:1.15}
.bt-foot .btn.full{margin-top:0}
.bt-st{font-size:12px;color:var(--mut);margin-top:8px;text-align:center;min-height:16px}
.bt-msg{text-align:center;color:var(--mut);padding:30px 10px;font-size:15px}
.bt-err{color:#ff9a9a;font-size:14px;padding:20px 4px}
`;
document.head.appendChild(st);

function shrink(src, max, q) {
 return new Promise(ok => {
  const im = new Image();
  im.onload = () => {
   try {
    const k = Math.min(1, max / Math.max(im.width, im.height));
    const w = Math.max(1, Math.round(im.width * k)), h = Math.max(1, Math.round(im.height * k));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.fillStyle = '#fff';
    x.fillRect(0, 0, w, h);
    x.drawImage(im, 0, 0, w, h);
    ok(c.toDataURL('image/jpeg', q));
   } catch (e) { ok(null); }
  };
  im.onerror = () => ok(null);
  im.src = src;
 });
}
const readBlob = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(new Error('read')); r.readAsDataURL(b); });
async function big(u, max, q) {
 const r = await fetch('/api/img?u=' + encodeURIComponent(u));
 if (!r.ok) return null;
 const b = await r.blob();
 if (!/^image\//.test(b.type) || b.size < 1200) return null;
 return await shrink(await readBlob(b), max, q);
}

function search(it) {
 if (B.cache.has(it.id)) return B.cache.get(it.id);
 const q = B.custom[it.id] || baseQuery(it);
 const p = fetch('/api/photos?q=' + encodeURIComponent(q))
  .then(r => r.json().catch(() => ({ error: 'Bad answer from the server.' })))
  .then(d => d.error ? { error: d.error, list: [] } : { list: (d.images || []).filter(x => x && x.thumb) })
  .catch(() => ({ error: 'Could not reach the photo search.', list: [] }));
 B.cache.set(it.id, p);
 return p;
}

function dlg() {
 let d = g('batchDlg');
 if (d) return d;
 d = document.createElement('dialog');
 d.id = 'batchDlg';
 document.body.appendChild(d);
 d.addEventListener('click', onClick);
 d.addEventListener('close', () => { B.open = false; B.token++; if (B.saving === 0) { try { render(); } catch (e) {} } refreshCard(); });
 return d;
}

function head(cnt) {
 return "<div class='sh'><button class='back' data-b='stop' type='button'>\u2039 Back</button><b>Missing Photos</b><span class='cnt'>" + esc(cnt) + "</span></div>";
}
function details(it) {
 const chips = [it.theme, it.type && it.type !== 'COMMON' ? it.type : '', it.status === 'want' ? 'Wishlist' : '', it.notes].filter(Boolean);
 return "<div class='bt-det'><div class='bt-n'>" + esc(it.name || '(no name)') + "</div><div class='bt-s'>" + (it.number ? '#' + esc(it.number) + ' \u00b7 ' : '') + esc(it.collection || 'No collection') + "</div>" +
  (chips.length ? "<div class='bt-chips'>" + chips.map(c => "<span>" + esc(c) + "</span>").join('') + "</div>" : '') + "</div>";
}
function statusLine() {
 const parts = [];
 if (B.done) parts.push(B.done + ' saved');
 if (B.skipped) parts.push(B.skipped + ' skipped');
 if (B.saving) parts.push('saving ' + B.saving + '\u2026');
 return parts.join(' \u00b7 ');
}

function paintLoading(it) {
 dlg().innerHTML = "<div class='sheet bt'>" + head((B.pos + 1) + ' of ' + B.queue.length) + details(it) + "<div class='bt-body'><div class='bt-msg'>Searching\u2026</div></div><div class='bt-foot'><div class='bt-st' id='btSt'>" + esc(statusLine()) + "</div></div></div>";
}
function paint() {
 const it = B.queue[B.pos];
 const res = B.cur || { list: [] };
 let body;
 if (res.error) {
  body = "<div class='bt-err'>" + esc(res.error) + "</div>";
 } else if (!res.list.length) {
  body = "<div class='bt-msg'>No photos found. Try Edit Search or Skip.</div>";
 } else {
  const vis = res.list.slice(0, B.shown);
  body = "<div class='bt-grid'>" + vis.map((p, i) => {
   const n = B.chosen.indexOf(i);
   return "<div class='bt-c" + (n >= 0 ? ' on' : '') + "' data-i='" + i + "'><img src='" + esc(p.thumb) + "'><b>" + (n >= 0 ? n + 1 : '') + "</b></div>";
  }).join('') + "</div>";
 }
 const more = res.list.length > B.shown;
 const foot = res.error ?
  "<button class='btn full' type='button' data-b='retry'>Try Again</button><div class='bt-row'><button class='btn sec' type='button' data-b='skip'>Skip</button><button class='btn sec' type='button' data-b='edit'>Edit Search</button><button class='btn sec' type='button' data-b='stop'>Stop</button></div>" :
  "<button class='btn full' type='button' data-b='save' id='btSave'>Save Selected (" + B.chosen.length + ")</button><div class='bt-row'><button class='btn sec' type='button' data-b='skip'>Skip</button>" +
  (more ? "<button class='btn sec' type='button' data-b='more'>More Photos</button>" : "<button class='btn sec' type='button' data-b='stop'>Stop</button>") +
  "<button class='btn sec' type='button' data-b='edit'>Edit Search</button></div>";
 dlg().innerHTML = "<div class='sheet bt'>" + head((B.pos + 1) + ' of ' + B.queue.length) + details(it) + "<div class='bt-body'>" + body + "</div><div class='bt-foot'>" + foot + "<div class='bt-st' id='btSt'>" + esc(statusLine()) + "</div></div></div>";
}

async function show() {
 const it = B.queue[B.pos];
 if (!it) { finish(); return; }
 B.chosen = [];
 B.shown = 5;
 B.cur = null;
 const my = ++B.token;
 paintLoading(it);
 const res = await search(it);
 if (my !== B.token || !B.open) return;
 if (res.error) B.cache.delete(it.id);
 B.cur = res;
 paint();
 const nx = B.queue[B.pos + 1];
 if (nx) search(nx);
}

function next() { B.pos++; show(); }

function finish() {
 B.token++;
 const fails = B.fails.length ? "<div class='note' style='margin-top:10px'>Could not download photos for: " + esc(B.fails.slice(0, 8).join(', ')) + (B.fails.length > 8 ? '\u2026' : '') + "</div>" : '';
 dlg().innerHTML = "<div class='sheet bt'>" + head('Done') + "<div class='bt-body'><div class='bt-msg'><b style='font-size:20px;color:var(--tx)'>All done</b><br><br>" + esc(statusLine() || 'Nothing changed.') + "</div>" + fails + "</div><div class='bt-foot'><button class='btn full' type='button' data-b='stop'>Close</button></div></div>";
}

async function big2(p, max, q) {
 let d = null;
 if (p.full) { try { d = await big(p.full, max, q); } catch (e) {} }
 if (!d) { try { d = await big(p.thumb, max, q); } catch (e) {} }
 return d;
}
async function doSave(it, picks) {
 const out = [];
 for (let k = 0; k < picks.length; k++) {
  const d = await big2(picks[k], k === 0 ? 800 : 600, k === 0 ? 0.72 : 0.7);
  if (d) out.push(d);
 }
 const real = items.find(x => x.id === it.id);
 if (!real || !out.length) { B.fails.push(it.name || 'Pop'); B.done = Math.max(0, B.done - 1); return; }
 real.photo = out[0];
 if (out.length > 1) real.photos = out.slice(1, 5);
 real.updated = Date.now();
 await save();
 markDirty(real.id, 'u');
 cloudPush([real]).catch(() => {});
}
function enqueue(it, picks) {
 B.saving++;
 B.chain = B.chain.then(() => doSave(it, picks)).catch(() => { B.fails.push(it.name || 'Pop'); }).then(() => {
  B.saving--;
  const s = g('btSt');
  if (s) s.textContent = statusLine();
  if (B.saving === 0) { try { render(); } catch (e) {} refreshCard(); }
 });
}

function onClick(e) {
 const t = e.target;
 const c = t.closest('.bt-c');
 if (c) {
  const i = +c.dataset.i;
  const at = B.chosen.indexOf(i);
  if (at >= 0) B.chosen.splice(at, 1);
  else if (B.chosen.length < 5) B.chosen.push(i);
  paintKeepScroll();
  return;
 }
 const b = t.closest('[data-b]');
 if (!b) return;
 const k = b.dataset.b;
 const it = B.queue[B.pos];
 if (k === 'stop') { dlg().close(); return; }
 if (!it) return;
 if (k === 'save') {
  if (!B.chosen.length) return;
  const picks = B.chosen.map(i => B.cur.list[i]).filter(Boolean);
  B.done++;
  enqueue(it, picks);
  next();
 } else if (k === 'skip') {
  const s = skips();
  s.add(it.id);
  saveSkips(s);
  B.skipped++;
  next();
 } else if (k === 'more') {
  B.shown = Math.min(10, B.cur.list.length);
  paintKeepScroll();
 } else if (k === 'retry') {
  B.cache.delete(it.id);
  show();
 } else if (k === 'edit') {
  const q = window.prompt('Search for:', B.custom[it.id] || baseQuery(it));
  if (q && q.trim()) {
   B.custom[it.id] = q.trim();
   B.cache.delete(it.id);
   show();
  }
 }
}
function paintKeepScroll() {
 const body = dlg().querySelector('.bt-body');
 const y = body ? body.scrollTop : 0;
 paint();
 const nb = dlg().querySelector('.bt-body');
 if (nb) nb.scrollTop = y;
}

function start() {
 const sk = skips();
 const q = items.filter(i => !i.photo && !sk.has(i.id)).sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
 const msg = g('btMsg');
 if (!q.length) { if (msg) msg.textContent = 'No Pops are missing a photo' + (sk.size ? ' (apart from the ones you skipped).' : '.'); return; }
 B.queue = q; B.pos = 0; B.cache = new Map(); B.custom = {}; B.done = 0; B.skipped = 0; B.fails = [];
 B.open = true;
 const d = dlg();
 if (!d.open) d.showModal();
 show();
}

function missing() { return items.filter(i => !i.photo).length; }
function refreshCard() {
 const e = g('btInfo');
 if (!e) return;
 const sk = skips();
 const left = items.filter(i => !i.photo && !sk.has(i.id)).length;
 e.textContent = missing() + ' Pops have no photo' + (sk.size ? ' (' + sk.size + ' skipped earlier, ' + left + ' left to go).' : '.');
 const r = g('btReset');
 if (r) r.style.display = sk.size ? '' : 'none';
}
function addCard() {
 const pad = document.querySelector('#settings .pad');
 if (!pad || g('btCard')) return;
 pad.insertAdjacentHTML('beforeend', "<div class='card' id='btCard'><b>Find Missing Photos</b><div class='note' style='margin:6px 0'>Goes through your Pops with no photo, one at a time. You see 5 photos for each, pick one or more and it moves on. Each Pop uses 1 photo search credit.</div><div id='btInfo' class='note'></div><button type='button' class='btn sec full' id='btStart'>Start</button><button type='button' class='btn sec full' id='btReset' style='display:none'>Bring Back Skipped Pops</button><div id='btMsg' class='note' style='margin-top:8px'></div></div>");
 g('btStart').addEventListener('click', start);
 g('btReset').addEventListener('click', () => { saveSkips(new Set()); refreshCard(); const m = g('btMsg'); if (m) m.textContent = 'Skipped Pops will show up again.'; });
 refreshCard();
}
addCard();
const gear = g('gear');
if (gear) gear.addEventListener('click', () => setTimeout(() => { addCard(); refreshCard(); }, 50));
})();
