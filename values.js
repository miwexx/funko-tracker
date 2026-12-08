(() => {
const g = id => document.getElementById(id);
const SKIP = 'funko_val_skip';
const DAY = 86400000, STALE = 182 * DAY;
const skips = () => { try { return new Set(JSON.parse(localStorage.getItem(SKIP) || '[]')); } catch (e) { return new Set(); } };
const saveSkips = s => localStorage.setItem(SKIP, JSON.stringify(Array.from(s)));
const noVal = i => !(parseFloat(i.value) > 0);
const stale = i => parseFloat(i.value) > 0 && (Date.now() - (i.valueAt || 0)) > STALE;
const V = { mode: 'missing', queue: [], pos: 0, done: 0, skipped: 0, kept: 0, stats: null, calcMsg: '', paste: '', val: '', msg: '' };

function dlg() {
 let d = g('valDlg');
 if (d) return d;
 d = document.createElement('dialog');
 d.id = 'valDlg';
 document.body.appendChild(d);
 d.addEventListener('click', onClick);
 d.addEventListener('input', e => {
  if (e.target.id === 'vlIn') V.val = e.target.value;
  if (e.target.id === 'vlPaste') V.paste = e.target.value;
 });
 d.addEventListener('close', () => { try { render(); } catch (e) {} refreshCard(); });
 return d;
}

function head(cnt) {
 return "<div class='sh'><button class='back' data-v='stop' type='button'>\u2039 Back</button><b>" + (V.mode === 'old' ? 'Old Values' : 'Missing Values') + "</b><span class='cnt' style='font-size:12px;color:var(--mut);width:70px;text-align:right'>" + esc(cnt) + "</span></div>";
}
function details(it) {
 const chips = [it.theme, it.type && it.type !== 'COMMON' ? it.type : '', it.status === 'want' ? 'Wishlist' : '', it.notes].filter(Boolean);
 return "<div class='bt-det'><div class='bt-n'>" + esc(it.name || '(no name)') + "</div><div class='bt-s'>" + (it.number ? '#' + esc(it.number) + ' \u00b7 ' : '') + esc(it.collection || 'No collection') + "</div>" +
  (chips.length ? "<div class='bt-chips'>" + chips.map(c => "<span>" + esc(c) + "</span>").join('') + "</div>" : '') +
  (V.mode === 'old' ? "<div class='bt-s' style='margin-top:6px'>Current value " + esc(money(it.value)) + (it.valueAt ? ' \u00b7 checked ' + esc(new Date(it.valueAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })) : ' \u00b7 never checked') + "</div>" : '') + "</div>";
}

function paint() {
 const it = V.queue[V.pos];
 if (!it) { finish(); return; }
 let res = '';
 if (V.stats) {
  const s = V.stats;
  res = "<div class='note' style='margin:10px 0 0'>Based on " + s.n + " recent sale" + (s.n > 1 ? 's' : '') + ": average " + money(s.avg) + ", middle " + money(s.med) + ", from " + money(s.min) + " to " + money(s.max) + ".</div>" +
   "<div class='bt-row' style='grid-template-columns:1fr 1fr'><button class='btn sec' type='button' data-v='useAvg'>Use Average</button><button class='btn sec' type='button' data-v='useMed'>Use Middle</button></div>";
 } else if (V.calcMsg) {
  res = "<div class='note' style='margin:10px 0 0;color:#ff9a9a'>" + esc(V.calcMsg) + "</div>";
 }
 const body = "<button class='btn full' type='button' data-v='ebay'>Open eBay Sold Listings</button>" +
  "<div class='note' style='margin:8px 0'>On the eBay page: touch and hold the text, choose Select All, then Copy. Come back here and paste below. Or just type a value.</div>" +
  "<textarea id='vlPaste' rows='3' placeholder='Paste eBay sold results here'>" + esc(V.paste) + "</textarea>" +
  "<button class='btn sec full' type='button' data-v='calc' style='margin-top:8px'>Calculate Average</button>" + res +
  "<label style='margin-top:14px;display:block'>Value ($)<input id='vlIn' inputmode='decimal' autocomplete='off' value='" + esc(V.val) + "'></label>";
 const keep = V.mode === 'old' ? "<button class='btn sec full' type='button' data-v='keep' style='margin-top:8px'>Keep Current Value (" + esc(money(it.value)) + ")</button>" : '';
 const foot = "<button class='btn full' type='button' data-v='save'>Save New Value</button>" + keep + "<div class='bt-row' style='grid-template-columns:1fr 1fr'><button class='btn sec' type='button' data-v='skip'>Skip</button><button class='btn sec' type='button' data-v='stop'>Stop</button></div><div class='bt-st'>" + esc(V.msg || status()) + "</div>";
 dlg().innerHTML = "<div class='sheet bt'>" + head((V.pos + 1) + ' of ' + V.queue.length) + details(it) + "<div class='bt-body'>" + body + "</div><div class='bt-foot'>" + foot + "</div></div>";
}
function status() {
 const p = [];
 if (V.done) p.push(V.done + ' saved');
 if (V.kept) p.push(V.kept + ' kept');
 if (V.skipped) p.push(V.skipped + ' skipped');
 return p.join(' \u00b7 ');
}
function finish() {
 dlg().innerHTML = "<div class='sheet bt'>" + head('Done') + "<div class='bt-body'><div class='bt-msg'><b style='font-size:20px;color:var(--tx)'>All done</b><br><br>" + esc(status() || 'Nothing changed.') + "</div></div><div class='bt-foot'><button class='btn full' type='button' data-v='stop'>Close</button></div></div>";
}
function reset() { V.stats = null; V.calcMsg = ''; V.paste = ''; V.val = ''; V.msg = ''; }
function next() { V.pos++; reset(); paint(); }

async function onClick(e) {
 const b = e.target.closest ? e.target.closest('[data-v]') : null;
 if (!b) return;
 const k = b.dataset.v;
 const it = V.queue[V.pos];
 if (k === 'stop') { dlg().close(); return; }
 if (!it) return;
 if (k === 'ebay') {
  window.open(ebayUrl(it), '_blank');
 } else if (k === 'calc') {
  const ta = g('vlPaste');
  V.paste = ta ? ta.value : V.paste;
  const found = parseSold(V.paste || '');
  const s = found.length ? priceStats(found) : null;
  if (s) { V.stats = s; V.calcMsg = ''; }
  else { V.stats = null; V.calcMsg = 'No sold prices found in that text. Try Select All on the eBay page again.'; }
  const inp = g('vlIn');
  if (inp) V.val = inp.value;
  paint();
 } else if (k === 'useAvg' && V.stats) {
  V.val = String(Math.round(V.stats.avg * 100) / 100);
  paint();
 } else if (k === 'useMed' && V.stats) {
  V.val = String(Math.round(V.stats.med * 100) / 100);
  paint();
 } else if (k === 'skip') {
  if (V.mode === 'missing') { const s = skips(); s.add(it.id); saveSkips(s); }
  V.skipped++;
  next();
 } else if (k === 'keep') {
  const real = items.find(x => x.id === it.id);
  if (real) {
   real.valueAt = Date.now();
   real.updated = Date.now();
   await save();
   markDirty(real.id, 'u');
   cloudPush([real]).catch(() => {});
   V.kept++;
  }
  next();
 } else if (k === 'save') {
  const inp = g('vlIn');
  const n = parseFloat(String(inp ? inp.value : V.val).replace(/[$,\s]/g, ''));
  if (!(n > 0)) { V.msg = 'Enter a value above 0, or tap Skip.'; const st = dlg().querySelector('.bt-st'); if (st) st.textContent = V.msg; return; }
  const real = items.find(x => x.id === it.id);
  if (real) {
   real.value = Math.round(n * 100) / 100;
   real.valueAt = Date.now();
   real.updated = Date.now();
   if (real.review) { const miss = !real.name || real.name === '(no name)' || !real.number; if (!miss) delete real.review; }
   await save();
   markDirty(real.id, 'u');
   cloudPush([real]).catch(() => {});
   V.done++;
  }
  next();
 }
}

function start(mode) {
 V.mode = mode;
 let q;
 const m = g('valMsg');
 if (mode === 'old') {
  q = items.filter(stale).sort((a, b) => ((a.valueAt || 0) - (b.valueAt || 0)) || String(a.name || '').localeCompare(String(b.name || '')));
  if (!q.length) { if (m) m.textContent = 'Every value was checked in the last 6 months.'; return; }
 } else {
  const sk = skips();
  q = items.filter(i => noVal(i) && !sk.has(i.id)).sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
  if (!q.length) { if (m) m.textContent = 'Every Pop has a value' + (sk.size ? ' (apart from the ones you skipped).' : '.'); return; }
 }
 V.queue = q; V.pos = 0; V.done = 0; V.skipped = 0; V.kept = 0; reset();
 const d = dlg();
 if (!d.open) d.showModal();
 paint();
}

function refreshCard() {
 const e = g('valInfo');
 if (!e) return;
 const sk = skips();
 const miss = items.filter(noVal);
 const left = miss.filter(i => !sk.has(i.id)).length;
 e.textContent = miss.length + ' Pops have no value' + (sk.size ? ' (' + sk.size + ' skipped earlier, ' + left + ' left to go).' : '.');
 const o = g('valOldInfo');
 if (o) o.textContent = items.filter(stale).length + ' Pops have not had their value checked in 6 months. The app did not track this before, so every Pop starts as unchecked.';
 const r = g('valReset');
 if (r) r.hidden = !sk.size;
 const sub = g('stSubPhotos');
 if (sub) sub.textContent = items.filter(i => !i.photo).length + ' without a photo \u00b7 ' + miss.length + ' without a value';
}

function addCard() {
 if (g('valBox')) { refreshCard(); return; }
 const html = "<div id='valBox'><div class='st-sub'>Missing Values</div><div class='note'>Goes through Pops with no value, one at a time. Open eBay sold listings, paste the results to get an average, or type a value yourself.</div><div id='valInfo' class='note'></div><button type='button' class='btn sec full' id='valStart'>Find Missing Values</button><button type='button' class='btn sec full' id='valReset' hidden>Bring Back Skipped Pops</button><div class='st-sub'>Old Values</div><div id='valOldInfo' class='note'></div><button type='button' class='btn sec full' id='valOldStart'>Check Old Values</button><div id='valMsg' class='note'></div></div>";
 const sec = document.querySelector('#stWrap .st-sec[data-k="photos"]');
 if (sec) {
  const t = sec.querySelector('.tt b');
  if (t) t.textContent = 'Photos And Values';
  sec.querySelector('.st-b').insertAdjacentHTML('beforeend', html);
 } else {
  const pad = document.querySelector('#settings .pad');
  if (!pad) return;
  pad.insertAdjacentHTML('beforeend', "<div class='card'>" + html + "</div>");
 }
 g('valStart').addEventListener('click', () => start('missing'));
 g('valOldStart').addEventListener('click', () => start('old'));
 g('valReset').addEventListener('click', () => { saveSkips(new Set()); refreshCard(); const m = g('valMsg'); if (m) m.textContent = 'Skipped Pops will show up again.'; });
 refreshCard();
}

addCard();
const gear = g('gear');
if (gear) gear.addEventListener('click', () => setTimeout(() => { addCard(); refreshCard(); }, 250));
setTimeout(refreshCard, 600);
})();
