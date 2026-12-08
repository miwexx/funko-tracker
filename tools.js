(() => {
const g = id => document.getElementById(id);
const DAY = 86400000;
const st = document.createElement('style');
st.textContent = `
.tl-dlg .pad{padding-bottom:40px}
.tl-h{font-size:12px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:var(--mut);margin:18px 4px 8px}
.tl-card{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:12px 14px;margin-bottom:10px}
.tl-row{display:flex;align-items:center;gap:12px;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.07)}
.tl-row:last-child{border-bottom:0}
.tl-row img,.tl-row .ph{width:52px;height:52px;border-radius:10px;background:#fff;object-fit:contain;flex:none}
.tl-row .ph{display:flex;align-items:center;justify-content:center;background:var(--card);color:var(--mut);font-weight:800}
.tl-row .m{flex:1;min-width:0}
.tl-row .m b{display:block;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tl-row .m span{display:block;font-size:12px;color:var(--mut);margin-top:2px}
.tl-row .v{font-weight:800;color:var(--ac);flex:none}
.tl-del{flex:none;border:1px solid rgba(255,120,120,.5);background:none;color:#ff9a9a;border-radius:10px;padding:8px 10px;font-weight:700;font-size:12px}
.tl-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.tl-stat{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px}
.tl-stat b{display:block;font-size:20px}
.tl-stat span{font-size:11px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:var(--mut)}
.tl-bar{height:8px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden;margin-top:6px}
.tl-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,var(--ac),var(--ac2))}
.tl-line{display:flex;justify-content:space-between;gap:10px;font-size:14px;font-weight:600}
.tl-line small{color:var(--mut);font-weight:600}
.tl-empty{text-align:center;color:var(--mut);padding:40px 10px}
#bkRem{display:none;margin:0 0 12px;padding:12px 14px;border-radius:16px;border:1px solid rgba(255,183,3,.35);background:rgba(255,183,3,.1)}
#bkRem b{display:block;font-size:14px}
#bkRem span{display:block;font-size:12px;color:var(--mut);margin:3px 0 10px}
#bkRem .r{display:flex;gap:8px}
#bkRem button{flex:1;border:0;border-radius:12px;padding:10px;font-weight:700;font-size:13px}
#bkRem .go{background:linear-gradient(135deg,var(--ac),var(--ac2));color:#1a1100}
#bkRem .no{background:rgba(255,255,255,.1);color:var(--tx)}
.lr-sum{font-size:13px;color:var(--mut);margin:4px 2px 12px}
.lr-table{width:100%;border-collapse:collapse;font-size:13px}
.lr-table th{text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:.5px;color:var(--mut);padding:6px 4px}
.lr-table td{padding:6px 4px;border-top:1px solid rgba(255,255,255,.08);vertical-align:middle}
.lr-table img{width:44px;height:44px;object-fit:contain;background:#fff;border-radius:6px;display:block}
.lr-table .r{text-align:right;white-space:nowrap}
@media print{
 body>*:not(#lrDlg){display:none!important}
 #lrDlg{position:static!important;display:block!important;width:auto!important;height:auto!important;max-width:none!important;max-height:none!important;background:#fff!important;color:#000!important;border:0!important;overflow:visible!important}
 #lrDlg .sheet{height:auto!important;overflow:visible!important;background:#fff!important}
 #lrDlg .sh,#lrDlg .lr-act{display:none!important}
 #lrDlg .lr-sum,#lrDlg .lr-table th{color:#333!important}
 #lrDlg .lr-table td{color:#000!important;border-top:1px solid #ccc!important}
 #lrDlg::backdrop{display:none}
}
`;
document.head.appendChild(st);

const money2 = n => '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const own = () => items.filter(i => i.status !== 'want');
const vnum = i => parseFloat(i.value) || 0;
function mkDlg(id, title, right) {
 let d = g(id);
 if (d) return d;
 d = document.createElement('dialog');
 d.id = id;
 d.className = 'tl-dlg';
 document.body.appendChild(d);
 return d;
}
const shell = (title, body) => "<div class='sheet'><div class='sh'><button class='back' data-back type='button'>\u2039 Back</button><b>" + title + "</b><span class='sp'></span></div><div class='pad'>" + body + "</div></div>";
const when = ts => ts ? new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) : '';

/* ---------- Duplicate finder ---------- */
const DUP = 'funko_dup_ok';
const okSet = () => { try { return new Set(JSON.parse(localStorage.getItem(DUP) || '[]')); } catch (e) { return new Set(); } };
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const dkey = i => norm(i.name) + '|' + norm(i.number) + '|' + (isChase(i) ? 'c' : 'n') + '|' + norm(i.type);
function dupGroups() {
 const ok = okSet(), m = new Map();
 items.forEach(i => {
  if (!i.name || i.name === '(no name)') return;
  const k = dkey(i);
  if (ok.has(k)) return;
  if (!m.has(k)) m.set(k, []);
  m.get(k).push(i);
 });
 return Array.from(m.entries()).filter(a => a[1].length > 1);
}
function dupRow(i) {
 return "<div class='tl-row'>" + (i.photo ? "<img src='" + i.photo + "'>" : "<div class='ph'>?</div>") + "<div class='m'><b>" + esc(i.name) + "</b><span>" + (i.number ? '#' + esc(i.number) + ' \u00b7 ' : '') + esc(i.collection || 'No collection') + " \u00b7 " + (i.status === 'want' ? 'Wishlist' : 'Owned') + "</span><span>Added " + esc(when(i.added)) + (i.paid ? ' \u00b7 Paid ' + esc(money2(i.paid)) : '') + "</span></div><div class='v'>" + esc(money2(vnum(i))) + "</div><button class='tl-del' type='button' data-del='" + esc(i.id) + "'>Delete</button></div>";
}
function showDups() {
 const d = mkDlg('dupDlg');
 const gs = dupGroups();
 let body;
 if (!gs.length) body = "<div class='tl-empty'>No duplicates found.<br><br>Pops are matched on name, number and type, so a Chase and a regular version are never flagged.</div>";
 else body = "<div class='lr-sum'>" + gs.length + " possible duplicate group" + (gs.length > 1 ? 's' : '') + ". Delete the extra copy, or tap Not A Duplicate if both are real.</div>" +
  gs.map(a => "<div class='tl-card'>" + a[1].map(dupRow).join('') + "<button class='btn sec full' type='button' data-ok='" + esc(a[0]) + "' style='margin-top:8px'>Not A Duplicate</button></div>").join('');
 d.innerHTML = shell('Duplicates', body);
 if (!d.open) d.showModal();
 d.onclick = async e => {
  const del = e.target.closest ? e.target.closest('[data-del]') : null;
  const no = e.target.closest ? e.target.closest('[data-ok]') : null;
  if (del) {
   const it = items.find(x => x.id === del.dataset.del);
   if (!it) return;
   if (!confirm('Delete ' + (it.name || 'this Pop') + (it.number ? ' #' + it.number : '') + '? This also removes it from your other devices.')) return;
   items = items.filter(x => x.id !== it.id);
   await save();
   markDirty(it.id, 'd');
   flushDirty().catch(() => {});
   render();
   showDups();
  } else if (no) {
   const s = okSet();
   s.add(no.dataset.ok);
   localStorage.setItem(DUP, JSON.stringify(Array.from(s)));
   showDups();
  }
 };
}

/* ---------- Insights ---------- */
function showInsights() {
 const d = mkDlg('insDlg');
 const o = own();
 const tv = o.reduce((t, i) => t + vnum(i), 0);
 const vals = o.map(vnum).filter(v => v > 0).sort((a, b) => a - b);
 const med = vals.length ? (vals.length % 2 ? vals[vals.length >> 1] : (vals[vals.length / 2 - 1] + vals[vals.length / 2]) / 2) : 0;
 const top = o.slice().sort((a, b) => vnum(b) - vnum(a)).slice(0, 10);
 const grp = key => {
  const m = new Map();
  o.forEach(i => { const k = String(i[key] || 'None').trim() || 'None'; const e = m.get(k) || { n: 0, v: 0 }; e.n++; e.v += vnum(i); m.set(k, e); });
  return Array.from(m.entries()).sort((a, b) => b[1].v - a[1].v);
 };
 const th = grp('theme'), co = grp('collection').slice(0, 8);
 const bars = (arr, max) => arr.map(a => "<div style='margin:10px 0'><div class='tl-line'><span>" + esc(a[0]) + " <small>" + a[1].n + " Pops</small></span><span>" + esc(money2(a[1].v)) + "</span></div><div class='tl-bar'><i style='width:" + Math.max(3, Math.round(a[1].v / Math.max(1, max) * 100)) + "%'></i></div></div>").join('');
 const now = Date.now();
 const newer = o.filter(i => (i.added || 0) > now - 30 * DAY).length;
 const chase = o.filter(isChase).length;
 const noPh = o.filter(i => !i.photo).length;
 const noVal = o.filter(i => !(vnum(i) > 0)).length;
 const wish = items.length - o.length;
 const paidSum = o.reduce((t, i) => t + (parseFloat(i.paid) || 0), 0);
 const stat = (b, s) => "<div class='tl-stat'><b>" + esc(b) + "</b><span>" + esc(s) + "</span></div>";
 const body = "<div class='tl-grid'>" + stat(String(o.length), 'Owned Pops') + stat(money2(tv), 'Total Value') + stat(money2(o.length ? tv / o.length : 0), 'Average') + stat(money2(med), 'Middle Value') + stat(String(chase), 'Chase') + stat(String(wish), 'Wishlist') + stat(String(newer), 'Added In 30 Days') + stat(paidSum ? money2(paidSum) : '\u2014', 'Total Paid (Entered)') + "</div>" +
  "<div class='tl-h'>Top 10 By Value</div><div class='tl-card'>" + (top.map((i, n) => "<div class='tl-row'>" + (i.photo ? "<img src='" + i.photo + "'>" : "<div class='ph'>" + (n + 1) + "</div>") + "<div class='m'><b>" + esc(i.name) + "</b><span>" + (i.number ? '#' + esc(i.number) + ' \u00b7 ' : '') + esc(i.collection || '') + "</span></div><div class='v'>" + esc(money2(vnum(i))) + "</div></div>").join('') || "<div class='tl-empty'>Nothing yet</div>") + "</div>" +
  "<div class='tl-h'>Value By Theme</div><div class='tl-card'>" + bars(th, th.length ? th[0][1].v : 1) + "</div>" +
  "<div class='tl-h'>Top Collections By Value</div><div class='tl-card'>" + bars(co, co.length ? co[0][1].v : 1) + "</div>" +
  "<div class='tl-h'>Needs Attention</div><div class='tl-card'><div class='tl-line'><span>No photo</span><span>" + noPh + "</span></div><div class='tl-line' style='margin-top:8px'><span>No value</span><span>" + noVal + "</span></div></div>";
 d.innerHTML = shell('Insights', body);
 if (!d.open) d.showModal();
}

/* ---------- Collection list (print / PDF) ---------- */
let lrSort = 'name';
function showList() {
 const d = mkDlg('lrDlg');
 const o = own().slice().sort((a, b) => lrSort === 'value' ? vnum(b) - vnum(a) : String(a.name || '').localeCompare(String(b.name || '')));
 const tv = o.reduce((t, i) => t + vnum(i), 0);
 const rows = o.map(i => "<tr><td>" + (i.photo ? "<img src='" + i.photo + "'>" : '') + "</td><td><b>" + esc(i.name) + "</b><br><span style='color:#888'>" + esc(i.collection || '') + "</span></td><td>" + (i.number ? '#' + esc(i.number) : '') + "</td><td>" + esc(i.type && i.type !== 'COMMON' ? i.type : '') + "</td><td>" + esc(i.cond || '') + "</td><td class='r'>" + esc(vnum(i) ? money2(vnum(i)) : '') + "</td></tr>").join('');
 d.innerHTML = "<div class='sheet'><div class='sh'><button class='back' data-back type='button'>\u2039 Back</button><b>Collection List</b><span class='sp'></span></div><div class='pad'>" +
  "<div class='lr-act'><div class='row'><button class='btn sec' type='button' data-lr='name'>By Name</button><button class='btn sec' type='button' data-lr='value'>By Value</button></div><button class='btn full' type='button' data-lr='print'>Print Or Save As PDF</button><div class='note' style='margin:8px 0'>Tap the button, then in the share menu choose Print, or pinch out on the preview to save a PDF.</div></div>" +
  "<h2 style='margin:10px 0 2px'>My Pop Collection</h2><div class='lr-sum'>" + o.length + " Pops \u00b7 Estimated value " + esc(money2(tv)) + " \u00b7 " + esc(new Date().toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' })) + "</div>" +
  "<table class='lr-table'><thead><tr><th></th><th>Pop</th><th>No.</th><th>Type</th><th>Condition</th><th class='r'>Value</th></tr></thead><tbody>" + rows + "</tbody></table></div></div>";
 if (!d.open) d.showModal();
 d.onclick = e => {
  const b = e.target.closest ? e.target.closest('[data-lr]') : null;
  if (!b) return;
  if (b.dataset.lr === 'print') { window.print(); return; }
  lrSort = b.dataset.lr;
  showList();
 };
}

/* ---------- Tools section in Settings ---------- */
function addTools() {
 const wrap = g('stWrap');
 if (!wrap || g('stTools')) return;
 const s = document.createElement('div');
 s.className = 'st-sec';
 s.id = 'stTools';
 s.dataset.k = 'tools';
 s.innerHTML = "<button type='button' class='st-h'><i>\ud83e\uddf0</i><div class='tt'><b>Tools</b><span id='stSubTools'></span></div><span class='ch'>\u203a</span></button><div class='st-b'><button type='button' class='btn sec full' id='tlIns'>Collection Insights</button><button type='button' class='btn sec full' id='tlDup'>Find Duplicates</button><button type='button' class='btn sec full' id='tlList'>Collection List (Print Or PDF)</button><div class='note'>The list is handy for insurance, moving or selling.</div></div>";
 wrap.appendChild(s);
 g('tlIns').addEventListener('click', showInsights);
 g('tlDup').addEventListener('click', showDups);
 g('tlList').addEventListener('click', showList);
 refreshTools();
}
function refreshTools() {
 const e = g('stSubTools');
 if (!e) return;
 let n = 0;
 try { n = dupGroups().length; } catch (er) {}
 e.textContent = n ? n + ' possible duplicate' + (n > 1 ? 's' : '') : 'Insights, duplicates, collection list';
}

/* ---------- Backup reminder ---------- */
const BK = 'funko_bk_last', BKF = 'funko_bk_first', BKS = 'funko_bk_snooze';
if (!localStorage.getItem(BKF)) localStorage.setItem(BKF, String(Date.now()));
const bkm = g('bkMsg');
if (bkm) new MutationObserver(() => {
 if (/^Backup (ready|downloaded)/.test(bkm.textContent || '')) { localStorage.setItem(BK, String(Date.now())); hideRem(); }
}).observe(bkm, { childList: true, characterData: true, subtree: true });
function hideRem() { const r = g('bkRem'); if (r) r.style.display = 'none'; }
function checkRem() {
 const home = g('home');
 if (!home || !items.length) return;
 const base = +localStorage.getItem(BK) || +localStorage.getItem(BKF) || Date.now();
 const days = Math.floor((Date.now() - base) / DAY);
 const snooze = +localStorage.getItem(BKS) || 0;
 let r = g('bkRem');
 if (days < 30 || Date.now() < snooze) { if (r) r.style.display = 'none'; return; }
 if (!r) {
  home.insertAdjacentHTML('afterbegin', "<div id='bkRem'><b>Time for a backup</b><span id='bkRemTx'></span><div class='r'><button class='go' type='button' id='bkRemGo'>Open Backup</button><button class='no' type='button' id='bkRemNo'>Later</button></div></div>");
  r = g('bkRem');
  g('bkRemNo').addEventListener('click', () => { localStorage.setItem(BKS, String(Date.now() + 3 * DAY)); hideRem(); });
  g('bkRemGo').addEventListener('click', () => {
   const gr = g('gear');
   if (gr) gr.click();
   setTimeout(() => { const sec = document.querySelector('#stWrap .st-sec[data-k="data"] .st-h'); if (sec && !sec.parentNode.classList.contains('open')) sec.click(); }, 350);
  });
 }
 g('bkRemTx').textContent = localStorage.getItem(BK) ? 'Your last backup was ' + days + ' days ago.' : 'You have not backed up yet. It has been ' + days + ' days.';
 r.style.display = 'block';
}

/* ---------- Wishlist target price and value dates ---------- */
let curId = null;
const num = v => { const n = parseFloat(String(v == null ? '' : v).replace(/[$,\s]/g, '')); return isNaN(n) ? '' : n; };
function decorTarget(src, forceNew) {
 const x = g('xcard');
 if (!x || g('x_target')) return;
 const real = (src && src.id && items.find(i => i.id === src.id)) || {};
 x.insertAdjacentHTML('beforeend', "<div id='x_tgt_row'><label>Target Price ($)<input id='x_target' inputmode='decimal' autocomplete='off' placeholder='What you would pay'></label></div>");
 g('x_target').value = forceNew ? '' : (real.target == null ? '' : real.target);
 const sync = () => { const r = g('x_tgt_row'), s = g('x_status'); if (r && s) r.style.display = s.value === 'want' ? '' : 'none'; };
 x.addEventListener('input', sync);
 x.addEventListener('change', sync);
 sync();
}
function decorShowcase(src, forceNew) {
 if (forceNew || !src) return;
 const real = items.find(i => i.id === src.id);
 const v = g('x_sc_view');
 if (!real || !v || real.status !== 'want' || !(parseFloat(real.target) > 0)) return;
 const tables = v.querySelectorAll('.sc-table');
 const acq = tables[1];
 if (!acq || acq.querySelector('.hp-tgt')) return;
 const at = vnum(real) > 0 && vnum(real) <= parseFloat(real.target);
 const first = acq.querySelector('.sc-row');
 const row = "<div class='sc-row hp-tgt'><span class='sc-lbl'>Target Price</span><span class='sc-val'>" + esc(money2(real.target)) + (at ? " <span class='tag' style='background:#22c55e;color:#04210f'>AT TARGET</span>" : '') + "</span></div>";
 if (first) first.insertAdjacentHTML('afterend', row); else acq.insertAdjacentHTML('afterbegin', row);
}
try {
 const prev = openEditor;
 openEditor = function (src, forceNew) {
  curId = (src && !forceNew && src.id) ? src.id : null;
  const r = prev.apply(this, arguments);
  try { decorTarget(src, forceNew); } catch (e) {}
  try { decorShowcase(src, forceNew); } catch (e) {}
  return r;
 };
} catch (e) {}
document.addEventListener('click', e => {
 const b = e.target.closest ? e.target.closest('#sv,#svn') : null;
 if (!b || !g('x_target')) return;
 const old = curId ? items.find(i => i.id === curId) : null;
 const p = { id: curId, len: items.length, t: num(g('x_target').value), v: num((g('f_value') || {}).value), ov: old ? vnum(old) : 0, want: g('x_status') ? g('x_status').value === 'want' : false };
 setTimeout(() => {
  const it = p.id ? items.find(i => i.id === p.id) : (items.length > p.len ? items[items.length - 1] : null);
  if (!it) return;
  let ch = false;
  const tgt = p.want ? p.t : '';
  if ((it.target == null ? '' : it.target) !== tgt) { if (tgt === '') delete it.target; else it.target = tgt; ch = true; }
  if (p.v !== '' && p.v > 0 && p.v !== p.ov) { it.valueAt = Date.now(); ch = true; }
  if (!ch) return;
  it.updated = Date.now();
  save();
  markDirty(it.id, 'u');
  cloudPush([it]).catch(() => {});
  render();
 }, 250);
}, true);

/* ---------- Light list performance ---------- */
const lst = g('list');
function lazy() { if (!lst) return; lst.querySelectorAll('img.thumb:not([data-lz])').forEach(im => { im.setAttribute('data-lz', '1'); im.loading = 'lazy'; im.decoding = 'async'; }); }
if (lst) new MutationObserver(lazy).observe(lst, { childList: true });
lazy();

try { addTools(); } catch (e) {}
const gear = g('gear');
if (gear) gear.addEventListener('click', () => setTimeout(() => { try { addTools(); refreshTools(); } catch (e) {} }, 300));
setTimeout(() => { try { addTools(); checkRem(); } catch (e) {} }, 900);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') try { checkRem(); } catch (e) {} });
})();
