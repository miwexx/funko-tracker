(() => {
const g = id => document.getElementById(id);
const KEY = 'funko_sc_used', DAY = 86400000;
const mon = () => new Date().toISOString().slice(0, 7);
const store = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
const limit = () => store().l || 100;
const used = () => {
 const o = store();
 if (o.r) return Date.now() > Date.parse(o.r) ? 0 : (o.n || 0);
 return o.m === mon() ? (o.n || 0) : 0;
};
const addUsed = () => { const o = store(); localStorage.setItem(KEY, JSON.stringify({ m: mon(), n: used() + 1, l: o.l, r: o.r })); };
const syncUsed = d => {
 if (d && d.usageLimit != null && d.usageRemaining != null) localStorage.setItem(KEY, JSON.stringify({ m: mon(), n: Math.max(0, d.usageLimit - d.usageRemaining), l: d.usageLimit, r: d.usageReset || '' }));
 else addUsed();
};
const m2 = n => '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const vnum = i => parseFloat(i.value) || 0;
const byName = (a, b) => String(a.name || '').localeCompare(String(b.name || ''));
const S = { scope: '', limit: 25, skip: true };
let R = [], abort = false, running = false, stopMsg = '';

const st = document.createElement('style');
st.textContent = `
#prDlg .pad{padding-bottom:30px}
.pr-btns{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:10px}
.pr-btns button{border:0;border-radius:10px;padding:10px 2px;font-weight:700;font-size:12px;background:rgba(255,255,255,.1);color:var(--tx)}
.pr-btns .ok{background:#22c55e;color:#04210f}
.pr-btns .no{background:rgba(255,120,120,.2);color:#ffb0b0}
.pr-line{font-size:15px;font-weight:700;margin-top:8px}
.pr-line .up{color:#4ade80}.pr-line .dn{color:#ff9a9a}
.pr-meta{font-size:12px;color:var(--mut);margin-top:3px}
.pr-flag{display:inline-block;font-size:11px;font-weight:700;border-radius:8px;padding:2px 7px;margin:6px 6px 0 0;background:rgba(255,183,3,.18);color:#ffcf5a}
.pr-done{margin-top:10px;font-weight:700;font-size:13px}
.pr-sales{margin-top:8px;font-size:12px;border-top:1px solid rgba(255,255,255,.08)}
.pr-sales div{display:flex;gap:8px;justify-content:space-between;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.06)}
.pr-sales a{color:var(--ac);text-decoration:none;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pr-prog{height:10px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden;margin:14px 0}
.pr-prog i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--ac),var(--ac2))}
.pr-card.approved{border-color:#22c55e}
.pr-card.denied,.pr-card.none,.pr-card.err{opacity:.7}
`;
document.head.appendChild(st);

function dlg() {
 let d = g('prDlg');
 if (d) return d;
 d = document.createElement('dialog');
 d.id = 'prDlg';
 document.body.appendChild(d);
 d.addEventListener('click', onClick);
 d.addEventListener('change', onChange);
 d.addEventListener('close', () => { abort = true; running = false; try { render(); } catch (e) {} });
 return d;
}
const head = t => `<div class='sh'><button class='back' data-p='close' type='button'>‹ Back</button><b>${t}</b><span class='sp'></span></div>`;

function opts() {
 const c = new Map(), t = new Map();
 items.forEach(i => {
  if (i.collection) c.set(i.collection, (c.get(i.collection) || 0) + 1);
  if (i.theme) t.set(i.theme, (t.get(i.theme) || 0) + 1);
 });
 const o = a => Array.from(a.entries()).sort((x, y) => x[0].localeCompare(y[0]));
 return { c: o(c), t: o(t) };
}
function pick() {
 if (!S.scope) return [];
 const k = S.scope.slice(0, 2), v = S.scope.slice(2), now = Date.now();
 return items
  .filter(i => (k === 'c:' ? i.collection === v : i.theme === v))
  .filter(i => i.name && i.name !== '(no name)')
  .filter(i => !(S.skip && i.soldAt && now - i.soldAt < 30 * DAY))
  .sort(byName);
}
function qOf(i) {
 const p = ['funko pop', i.name];
 if (i.number) p.push(String(i.number).replace(/[^0-9a-z]/gi, ''));
 if (isChase(i)) p.push('chase');
 return p.join(' ').replace(/\s+/g, ' ').trim();
}

function setup() {
 const o = opts(), lim = limit(), left = Math.max(0, lim - used()), c = pick();
 const sel = (pre, arr) => arr.map(a => `<option value='${pre}${esc(a[0])}'${S.scope === pre + a[0] ? ' selected' : ''}>${esc(a[0])} (${a[1]})</option>`).join('');
 const take = Math.min(c.length, Math.max(1, S.limit || 1));
 const resume = R.some(r => r.state === 'pending') ? `<button class='btn sec full' type='button' data-p='resume' style='margin-bottom:14px'>Resume Review (${R.filter(r => r.state === 'pending').length} waiting)</button>` : '';
 dlg().innerHTML = `<div class='sheet'>${head('Bulk Price Review')}<div class='pad'>${resume}
<div class='note' style='margin-bottom:10px'>Pick one collection or theme. The app looks up recent eBay sold prices for each Pop in it and shows you a suggested new value. Nothing changes until you approve it.</div>
<div class='card'>
<label>What to check<select id='pr_scope'><option value=''>Choose a collection or theme</option><optgroup label='Collections'>${sel('c:', o.c)}</optgroup><optgroup label='Themes'>${sel('t:', o.t)}</optgroup></select></label>
<label>Check up to this many Pops<input id='pr_limit' type='number' inputmode='numeric' min='1' value='${S.limit}'></label>
<label style='display:flex;gap:10px;align-items:center;margin-top:12px'><input id='pr_skip' type='checkbox' style='width:auto'${S.skip ? ' checked' : ''}> Skip Pops already checked in the last 30 days</label>
</div>
<div class='note' style='margin:10px 2px'>${S.scope ? c.length + ' Pops match. This run will check ' + take + ', using ' + take + ' of your lookups (one per Pop).' : 'Choose something to see how many Pops match.'}<br>Lookups used this month: ${used()} of ${lim} (${left} left). The count is corrected from SoldComps after each lookup.</div>
<button class='btn full' type='button' data-p='start'${c.length ? '' : ' disabled'}>Start Checking</button>
</div></div>`;
}
function onChange(e) {
 const id = e.target.id;
 if (id === 'pr_scope') {
  S.scope = e.target.value;
  const c = pick();
  S.limit = Math.max(1, Math.min(c.length || 1, Math.max(1, limit() - used())));
  setup();
 } else if (id === 'pr_limit') {
  S.limit = Math.max(1, parseInt(e.target.value, 10) || 1);
  setup();
 } else if (id === 'pr_skip') {
  S.skip = e.target.checked;
  const c = pick();
  S.limit = Math.max(1, Math.min(c.length || 1, S.limit));
  setup();
 }
}

async function look(q) {
 for (let a = 0; a < 2; a++) {
  let d;
  try { const r = await fetch('/api/sold?q=' + encodeURIComponent(q)); d = await r.json(); } catch (e) { return { error: 'Network problem', code: 'network' }; }
  if (d && (d.code === 'rate_limited' || d.code === 'upstream_blocked') && a === 0) { await new Promise(s => setTimeout(s, 4000)); continue; }
  return d || { error: 'No answer' };
 }
 return { error: 'Busy, try again in a minute.', code: 'rate_limited' };
}

async function start() {
 const list = pick().slice(0, Math.max(1, S.limit));
 if (!list.length) return;
 R = []; abort = false; stopMsg = ''; running = true;
 dlg().innerHTML = `<div class='sheet'>${head('Checking Prices')}<div class='pad'><div class='pr-prog'><i id='prBar'></i></div><div id='prTxt' class='note'></div><button class='btn sec full' type='button' data-p='stop' style='margin-top:16px'>Stop And Review</button><div class='note' style='margin-top:10px'>Keep this screen open while it runs.</div></div></div>`;
 for (let k = 0; k < list.length && !abort; k++) {
  const it = list[k];
  const bar = g('prBar'), tx = g('prTxt');
  if (bar) bar.style.width = Math.round(k / list.length * 100) + '%';
  if (tx) tx.textContent = (it.name || '') + ' (' + (k + 1) + ' of ' + list.length + ')';
  const q = qOf(it);
  const d = await look(q);
  if (d.code === 'quota_exceeded' || d.code === 'unauthorized' || d.code === 'no_key' || d.code === 'http_401') { stopMsg = d.code === 'quota_exceeded' ? 'Your SoldComps lookups ran out for this month, so the check stopped.' : (d.error || 'The sold price key was not accepted.'); break; }
  if (!d.error) syncUsed(d);
  const stt = d.stats || {};
  const med = Math.round((parseFloat(stt.median) || 0) * 100) / 100;
  R.push({ id: it.id, q, cur: vnum(it), sug: med, count: d.count || 0, found: d.found || 0, min: stt.min, max: stt.max, items: d.items || [], err: d.error || '', state: med > 0 ? 'pending' : (d.error ? 'err' : 'none') });
  await new Promise(s => setTimeout(s, 1100));
 }
 running = false;
 if (!dlg().open) return;
 review();
}

function pct(r) { return r.cur > 0 ? (r.sug - r.cur) / r.cur : 0; }
function safe(r) { return r.state === 'pending' && r.count >= 3 && Math.abs(pct(r)) <= 0.5; }
function card(i) {
 const r = R[i], it = items.find(x => x.id === r.id) || {};
 let mid = '';
 if (r.state === 'none') mid = `<div class='pr-meta' style='margin-top:8px'>No matching recent sales found${r.found ? ' (' + r.found + ' results were filtered out as lots, other versions or different numbers)' : ''} for “${esc(r.q)}”.</div>`;
 else if (r.state === 'err') mid = `<div class='pr-meta' style='margin-top:8px'>${esc(r.err || 'Lookup failed')}</div>`;
 else {
  const p = pct(r), up = r.sug >= r.cur;
  const last = r.items[0] && r.items[0].date ? ' · last sale ' + esc(r.items[0].date) : '';
  const rng = r.min != null && r.max != null ? ' · range ' + m2(r.min) + ' to ' + m2(r.max) : '';
  mid = `<div class='pr-line'>${r.cur > 0 ? m2(r.cur) : 'No value'} → ${m2(r.sug)}${r.cur > 0 ? ` <span class='${up ? 'up' : 'dn'}'>(${up ? '+' : ''}${Math.round(p * 100)}%)</span>` : ''}</div><div class='pr-meta'>${r.count} matching sale${r.count === 1 ? '' : 's'}${last}${rng}</div>`;
  if (r.count < 3) mid += `<span class='pr-flag'>Few sales</span>`;
  if (r.cur > 0 && Math.abs(p) > 0.5) mid += `<span class='pr-flag'>Big change</span>`;
  if (r.items.length) mid += `<div class='pr-sales' hidden id='prs${i}'>${r.items.map(s => `<div>${s.url ? `<a href='${esc(s.url)}' target='_blank' rel='noopener'>${esc(s.title || 'Listing')}</a>` : `<span>${esc(s.title || 'Listing')}</span>`}<b>${s.price != null ? m2(s.price) : ''}</b><span style='color:var(--mut)'>${esc(s.date || '')}</span></div>`).join('')}</div>`;
 }
 let foot = '';
 if (r.state === 'pending') foot = `<div class='pr-btns'><button class='ok' type='button' data-p='ok' data-i='${i}'>Approve</button><button class='no' type='button' data-p='no' data-i='${i}'>Deny</button><button type='button' data-p='edit' data-i='${i}'>Edit</button><button type='button' data-p='sales' data-i='${i}'>Sales</button></div>`;
 else if (r.state === 'approved') foot = `<div class='pr-done' style='color:#4ade80'>✓ Saved ${m2(r.sug)}</div>`;
 else if (r.state === 'denied') foot = `<div class='pr-done' style='color:var(--mut)'>Kept the current value</div>`;
 return `<div class='tl-card pr-card ${r.state}' id='prc${i}'><div class='tl-row' style='border:0;padding:0'>${it.photo ? `<img src='${it.photo}'>` : `<div class='ph'>?</div>`}<div class='m'><b>${esc(it.name || '')}</b><span>${it.number ? '#' + esc(it.number) + ' · ' : ''}${esc(it.collection || '')}</span></div></div>${mid}${foot}</div>`;
}
function review() {
 const n = R.length, pend = R.filter(r => r.state === 'pending').length, sf = R.filter(safe).length;
 const order = R.map((r, i) => i).sort((a, b) => (R[a].state === 'pending' ? 0 : 1) - (R[b].state === 'pending' ? 0 : 1));
 dlg().innerHTML = `<div class='sheet'>${head('Review Prices')}<div class='pad'><div class='note' style='margin-bottom:10px' id='prSum'>${n} checked · ${pend} waiting for you.${stopMsg ? '<br>' + esc(stopMsg) : ''}</div>${sf ? `<button class='btn full' type='button' data-p='all' id='prAll'>Approve ${sf} Safe Suggestions</button><div class='note' style='margin:6px 0 12px'>Safe means 3 or more matching sales and a change of 50% or less.</div>` : ''}${n ? order.map(card).join('') : `<div class='tl-empty'>Nothing was checked.</div>`}</div></div>`;
}
function sum() {
 const s = g('prSum');
 if (s) s.textContent = R.length + ' checked · ' + R.filter(r => r.state === 'pending').length + ' waiting for you.' + (stopMsg ? ' ' + stopMsg : '');
 const sf = R.filter(safe).length, a = g('prAll');
 if (a) { if (sf) a.textContent = 'Approve ' + sf + ' Safe Suggestions'; else a.style.display = 'none'; }
}
function put(i) { const el = g('prc' + i); if (el) el.outerHTML = card(i); sum(); }
function applyOne(r, now) {
 const it = items.find(x => x.id === r.id);
 if (!it) return false;
 it.value = r.sug;
 it.valueAt = now;
 it.soldAt = now;
 it.updated = now;
 r.state = 'approved';
 return true;
}
async function persist(ids) {
 await save();
 ids.forEach(id => markDirty(id, 'u'));
 flushDirty().catch(() => {});
}

async function onClick(e) {
 const b = e.target.closest ? e.target.closest('[data-p]') : null;
 if (!b) return;
 const k = b.dataset.p, i = parseInt(b.dataset.i, 10), r = R[i];
 if (k === 'close') { const d = dlg(); if (d.open) d.close(); }
 else if (k === 'start') start();
 else if (k === 'stop') { abort = true; }
 else if (k === 'resume') review();
 else if (k === 'sales') { const s = g('prs' + i); if (s) s.hidden = !s.hidden; }
 else if (k === 'ok' && r && r.state === 'pending') { if (applyOne(r, Date.now())) await persist([r.id]); put(i); }
 else if (k === 'no' && r && r.state === 'pending') {
  const it = items.find(x => x.id === r.id);
  if (it) { it.soldAt = Date.now(); it.updated = Date.now(); await persist([it.id]); }
  r.state = 'denied'; put(i);
 } else if (k === 'edit' && r && r.state === 'pending') {
  const it = items.find(x => x.id === r.id) || {};
  const v = prompt('Value for ' + (it.name || 'this Pop'), String(r.sug));
  if (v === null) return;
  const n = parseFloat(String(v).replace(/[$,\s]/g, ''));
  if (!(n > 0)) return;
  r.sug = Math.round(n * 100) / 100;
  if (applyOne(r, Date.now())) await persist([r.id]);
  put(i);
 } else if (k === 'all') {
  const list = R.map((x, idx) => idx).filter(idx => safe(R[idx]));
  if (!list.length) return;
  if (!confirm('Approve ' + list.length + ' suggested values?')) return;
  const now = Date.now(), ids = [];
  list.forEach(idx => { if (applyOne(R[idx], now)) ids.push(R[idx].id); });
  await persist(ids);
  list.forEach(put);
 }
}

function addToTools() {
 const b = document.querySelector('#stTools .st-b');
 if (!b || g('tlPrice')) return;
 b.insertAdjacentHTML('afterbegin', `<button type='button' class='btn sec full' id='tlPrice'>Bulk Price Review (Sold Prices)</button>`);
 g('tlPrice').addEventListener('click', () => {
  const s = g('settings');
  if (s && s.open) s.close();
  setup();
  const d = dlg();
  if (!d.open) d.showModal();
 });
}
const gear = g('gear');
if (gear) gear.addEventListener('click', () => setTimeout(addToTools, 500));
setTimeout(addToTools, 1400);
})();
