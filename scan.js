(() => {
const g = id => document.getElementById(id);
const S = { want: false, photo: null, read: {}, imgs: [] };
const st = document.createElement('style');
st.textContent = `
.sn-big{display:flex;align-items:center;gap:14px;width:100%;text-align:left;padding:16px;border-radius:18px;border:1px solid var(--line);background:var(--card);color:var(--tx);margin-bottom:10px;cursor:pointer}
.sn-big i{font-style:normal;font-size:26px;line-height:1;width:34px;text-align:center}
.sn-big b{display:block;font-size:16px}
.sn-big span{font-size:12px;color:var(--mut)}
.sn-seg{display:flex;background:rgba(0,0,0,.3);border-radius:14px;padding:4px;margin:0 0 14px}
.sn-seg button{flex:1;border:0;background:none;padding:10px;border-radius:11px;font-weight:700;color:var(--mut)}
.sn-seg button.on{background:linear-gradient(135deg,var(--ac),var(--ac2));color:#1a1100}
.sn-photo{display:block;max-height:190px;max-width:100%;margin:0 auto 12px;border-radius:16px;box-shadow:0 8px 24px #0008;object-fit:contain}
.sn-read{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 12px}
.sn-read span{background:rgba(255,255,255,.12);border-radius:999px;padding:4px 10px;font-size:12px;font-weight:600}
.sn-imgs-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(80px,1fr));gap:8px;margin:12px 0}
.sn-img-pick{width:100%;aspect-ratio:1;border-radius:12px;border:2px solid var(--line);background:#fff;object-fit:contain;cursor:pointer;padding:4px}
.sn-img-pick.on{border-color:var(--ac);box-shadow:0 0 0 2px var(--ac)}
.sn-foot{position:sticky;bottom:0;padding:12px 0 4px;background:linear-gradient(rgba(18,18,42,0),var(--bg) 40%)}
.sn-err{color:#ff9a9a;font-size:14px;margin:12px 0}
.sn-q{display:flex;gap:8px;margin:10px 0}
.sn-q input{flex:1;min-width:0}
.sn-q .btn{flex:none}
`;
document.head.appendChild(st);

const readFile = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(new Error('could not read file')); r.readAsDataURL(f); });
const THEMES = [
 [/solo leveling|naruto|boruto|demon slayer|dragon ball|one piece|jujutsu|my hero|attack on titan|bleach|hunter x|chainsaw|spy x|sailor moon|anime|pokemon|sword art|tokyo ghoul|fullmetal|death note|haikyu|jojo|black clover|fairy tail/i, 'ANIME'],
 [/disney|pixar|mickey|frozen|lilo|toy story|moana|encanto|princess/i, 'DISNEY'],
 [/sanrio|hello kitty|kuromi|my melody|cinnamoroll/i, 'SANRIO'],
 [/marvel|dc comics|batman|superman|spider|avengers|x-men|justice league|heroes/i, 'HEROES'],
 [/nba|nfl|mlb|nhl|soccer|wwe|sports|football|basketball/i, 'SPORTS'],
 [/movie|film|star wars|harry potter|lord of the rings|stranger things|friends|horror|halloween|jurassic|television|tv/i, 'MOVIES']
];
const guessTheme = t => { for (const p of THEMES) { if (p[0].test(t)) return p[1]; } return 'OTHER'; };

function normalizeRead(r) {
 r = r || {};
 const stk = (Array.isArray(r.stickers) ? r.stickers : []).map(x => String(x).trim()).filter(Boolean);
 const variant = String(r.variant || '').trim();
 const chase = /chase/i.test(variant) || stk.some(x => /chase/i.test(x));
 let name = String(r.name || '').trim();
 const vClean = variant.replace(/chase/ig, '').replace(/^[\s,()\-]+|[\s,()\-]+$/g, '');
 if (vClean && name.toLowerCase().indexOf(vClean.toLowerCase()) < 0) name += ' (' + vClean + ')';
 const notes = stk.filter(x => !/chase/i.test(x)).join(' \u00b7 ');
 return { name: name, number: String(r.number || '').replace(/\D/g, ''), series: String(r.series || '').trim(), type: chase ? 'CHASE' : 'COMMON', notes: notes, upc: r.upc };
}

function dlg() {
 let d = g('scanDlg');
 if (d) return d;
 d = document.createElement('dialog');
 d.id = 'scanDlg';
 document.body.appendChild(d);
 d.addEventListener('close', () => { if (typeof pushed !== 'undefined' && pushed) { pushed = false; history.back(); } });
 d.addEventListener('click', onClick);
 d.addEventListener('change', onChange);
 return d;
}
function shell(title, body) {
 dlg().innerHTML = "<div class='sheet'><div class='sh'><button class='back' data-back type='button'>\u2039 Back</button><b>" + title + "</b><span class='sp'></span></div><div class='pad'>" + body + "</div></div>";
}
const seg = () => "<div class='sn-seg'><button type='button' data-w='0' class='" + (S.want ? '' : 'on') + "'>Add To Collection</button><button type='button' data-w='1' class='" + (S.want ? 'on' : '') + "'>Add To Wishlist</button></div>";

function menu() {
 S.photo = null; S.read = {}; S.imgs = [];
 shell('Add A Pop', seg() +
  "<button class='sn-big' data-a='cam' type='button'><i>\ud83d\udcf7</i><div><b>Scan With Camera</b><span>Take a photo of the box and I will find the exact Pop.</span></div></button>" +
  "<button class='sn-big' data-a='pick' type='button'><i>\ud83d\uddbc\ufe0f</i><div><b>Choose A Photo</b><span>Pick a picture from your photo library.</span></div></button>" +
  "<button class='sn-big' data-a='find' type='button'><i>\ud83d\udd0e</i><div><b>Search By Name Or Number</b><span>Type what you know or enter barcode.</span></div></button>" +
  "<button class='sn-big' data-a='man' type='button'><i>\u270f\ufe0f</i><div><b>Add Manually</b><span>Fill in the details yourself.</span></div></button>" +
  "<input type='file' id='snCam' accept='image/*' capture='environment' hidden>" +
  "<input type='file' id='snPick' accept='image/*' hidden>");
}

function searchForm(msg) {
 shell('Search', seg() +
  "<div class='sn-q'><input id='snQ' placeholder='Enter name, #number, or 12-digit barcode' autocomplete='off'><button class='btn' type='button' data-act='search'>Search</button></div>" +
  (msg ? "<div class='sn-err'>" + esc(msg) + "</div>" : "") +
  "<button class='btn sec full' type='button' data-a='menu'>Back To Options</button>");
}
function working(msg) {
 shell('Working', (S.photo ? "<img class='sn-photo' src='" + S.photo + "'>" : '') + "<div class='note' style='text-align:center;font-size:14px'>" + esc(msg) + "</div>");
}
function fail(msg) {
 shell('Something Went Wrong', (S.photo ? "<img class='sn-photo' src='" + S.photo + "'>" : '') + "<div class='sn-err'>" + esc(msg) + "</div><button class='btn full' type='button' data-a='menu'>Try Again</button><button class='btn sec full' type='button' data-a='man'>Add Manually Instead</button>");
}

async function api(path, opt, ms) {
 const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), ms || 30000);
 try {
  const r = await fetch(path, Object.assign({ signal: ctl.signal, headers: { 'content-type': 'application/json' } }, opt || {}));
  const t = await r.text();
  let j = null;
  try { j = JSON.parse(t); } catch (e) {}
  if (!r.ok) throw new Error((j && j.error) || ('The server answered ' + r.status));
  return j || {};
 } catch (e) {
  if (e.name === 'AbortError') throw new Error('That took too long. Try again.');
  throw e;
 } finally { clearTimeout(tm); }
}

async function scanBarcode(blob) {
 if ('BarcodeDetector' in window) {
  try {
   const det = new BarcodeDetector({ formats: ['upc_a', 'upc_e', 'ean_13'] });
   const bmp = await createImageBitmap(blob);
   const codes = await det.detect(bmp);
   if (codes.length) return codes[0].rawValue;
  } catch (e) {}
 }
 return null;
}

async function handleFile(f) {
 try {
  working('Analyzing photo\u2026');
  const barcode = await scanBarcode(f);
  if (barcode) {
   await handleUpc(barcode);
   return;
  }
  const raw = await readFile(f);
  S.photo = await fitImage(raw, 1280);
  working('AI reading box front (character, number, stickers)\u2026');
  const res = await api('/api/identify', { method: 'POST', body: JSON.stringify({ image: S.photo }) }, 40000);
  S.read = normalizeRead(res.read);
  showIdentifiedResult();
 } catch (e) { fail(e.message); }
}

async function handleUpc(upc) {
 working('Barcode detected! Looking up official details & photos\u2026');
 try {
  const res = await api('/api/barcode?upc=' + encodeURIComponent(upc), null, 15000);
  if (res.error) throw new Error(res.error);
  const t = res.title || '';
  const numM = /#?(\d{2,5})\b/.exec(t);
  const num = numM ? numM[1] : '';
  let name = t.replace(/Funko\s+POP!?\s*(Animation|Movies|Television|Heroes|Games|Disney)?\s*:?/i, '').trim();
  if (num) name = name.replace(new RegExp('#?' + num), '').trim();
  name = name.replace(/^[-–—:\s]+|[-–—:\s]+$/g, '');

  S.read = { name: name || t, number: num, series: res.brand || guessTheme(t), type: /chase/i.test(t) ? 'CHASE' : 'COMMON', notes: '', upc: upc };
  S.imgs = res.images || [];
  showBarcodeResult();
 } catch (e) { fail(e.message); }
}

function showBarcodeResult() {
 const r = S.read || {};
 const imgHtml = S.imgs.length ?
  "<div class='note'>Found official photos. Tap any to include:</div><div class='sn-imgs-grid'>" +
  S.imgs.map((u, i) => "<img class='sn-img-pick on' data-img-idx='" + i + "' src='" + esc(u) + "'>").join('') + "</div>" :
  "<div class='note'>No stock photos found for this barcode.</div>";

 shell('Barcode Found!',
  seg() +
  "<div class='card' style='margin-bottom:12px'>" +
   "<b style='font-size:16px'>" + esc(r.name) + "</b>" +
   "<div style='color:var(--mut);font-size:13px;margin-top:4px'>#" + esc(r.number) + " \u00b7 " + esc(r.series) + "</div>" +
  "</div>" +
  imgHtml +
  "<div class='sn-foot'>" +
   "<button class='btn full' type='button' data-act='saveBarcode'>Add To " + (S.want ? 'Wishlist' : 'Collection') + "</button>" +
   "<button class='btn sec full' type='button' data-act='editorFind'>Find Photos Online Instead</button>" +
   "<button class='btn sec full' type='button' data-a='menu'>Cancel</button>" +
  "</div>");
}

function openInEditor(f, autoFind) {
 const w = S.want, photo = S.photo || '';
 const it = Object.assign(blank(), {
  name: f.name || '',
  number: String(f.number || '').replace(/\D/g, ''),
  collection: f.series || '',
  theme: guessTheme((f.series || '') + ' ' + (f.name || '')),
  type: String(f.type || 'COMMON').toUpperCase(),
  notes: f.notes || '',
  status: w ? 'want' : 'own'
 });
 if (photo) it.photo = photo;
 dlg().close();
 setTimeout(() => {
  openEditor(it, true);
  openSheet(g('dlg'));
  setTimeout(() => {
   const s = g('x_status');
   if (s) s.value = w ? 'want' : 'own';
   if (autoFind) { const b = g('findImg'); if (b) b.click(); }
  }, 350);
 }, 250);
}

async function runSearch(q) {
 q = String(q || '').trim();
 if (!q) { searchForm('Type a name, number, or barcode.'); return; }
 if (/^\d{10,14}$/.test(q)) {
  await handleUpc(q);
  return;
 }
 S.photo = null;
 const numM = /#?(\d{2,5})\b/.exec(q);
 const num = numM ? numM[1] : '';
 let name = q;
 if (num) name = name.replace(new RegExp('#?' + num), '').trim();
 name = name.replace(/^[-–—:\s]+|[-–—:\s]+$/g, '');
 openInEditor({ name: name || q, number: num, series: '', type: /chase/i.test(q) ? 'CHASE' : 'COMMON', notes: '' }, true);
}

function showIdentifiedResult() {
 const r = S.read || {};
 const chips = [r.name, r.number ? ('#' + r.number) : '', r.series, r.type === 'CHASE' ? 'Chase' : ''].filter(Boolean);
 shell('Review Details',
  (S.photo ? "<img class='sn-photo' src='" + S.photo + "'>" : '') +
  (chips.length ? "<div class='note'>What I found:</div><div class='sn-read'>" + chips.map(x => "<span>" + esc(x) + "</span>").join('') + "</div>" : '') +
  seg() +
  "<div class='card' style='margin:12px 0'>" +
   "<label>Name<input id='snEditName' value='" + esc(r.name || '') + "'></label>" +
   "<label>Number<input id='snEditNum' value='" + esc(r.number || '') + "'></label>" +
   "<label>Series<input id='snEditSeries' value='" + esc(r.series || '') + "'></label>" +
   "<label>Type<input id='snEditType' value='" + esc(r.type || 'COMMON') + "'></label>" +
   "<label>Notes<input id='snEditNotes' value='" + esc(r.notes || '') + "'></label>" +
  "</div>" +
  "<div class='sn-foot'>" +
   "<button class='btn full' type='button' data-act='editorFind'>Find Photos Online</button>" +
   "<button class='btn sec full' type='button' data-act='savePop'>Add To " + (S.want ? 'Wishlist' : 'Collection') + " As Is</button>" +
   "<button class='btn sec full' type='button' data-a='menu'>Cancel</button>" +
  "</div>");
}

async function toData(u) {
 if (/^data:/.test(u)) return u;
 try {
  const r = await fetch('/api/img?u=' + encodeURIComponent(u));
  if (!r.ok) return u;
  const b = await r.blob();
  const d = await readFile(b);
  return await fitImage(d, 1000);
 } catch (e) { return u; }
}

async function saveImportedPop(name, num, series, type, notes, photoList) {
 working('Saving Pop\u2026');
 const list = (photoList || []).slice(0, 4);
 const conv = [];
 for (const u of list) conv.push(await toData(u));
 const it = Object.assign(blank(), {
  name: name || '(no name)',
  number: String(num || '').replace(/\D/g, ''),
  collection: series || '',
  theme: guessTheme(series + ' ' + name),
  type: String(type || 'COMMON').toUpperCase(),
  notes: notes || '',
  status: S.want ? 'want' : 'own'
 });
 if (conv.length) {
  it.photo = conv[0];
  if (conv.length > 1) it.photos = conv.slice(1, 4);
 }
 items.push(it);
 await save();
 markDirty(it.id, 'u');
 cloudPush([it]).catch(() => {});
 render();
 const p = document.getElementById('prog');
 if (p) p.textContent = 'Added ' + it.name + ' to your ' + (S.want ? 'wishlist' : 'collection') + '.';
 dlg().close();
}

function pickedImgs() {
 const out = [];
 dlg().querySelectorAll('.sn-img-pick.on').forEach(el => {
  const idx = +el.dataset.imgIdx;
  if (S.imgs[idx]) out.push(S.imgs[idx]);
 });
 return out;
}

function manual() {
 const w = S.want;
 dlg().close();
 setTimeout(() => {
  const b = g('add');
  if (b) b.click();
  if (w) setTimeout(() => { const s = g('x_status'); if (s) { s.value = 'want'; s.dispatchEvent(new Event('input', { bubbles: true })); } }, 80);
 }, 250);
}

function readEdits() {
 const v = id => ((g(id) || {}).value || '').trim();
 return { name: v('snEditName'), number: v('snEditNum'), series: v('snEditSeries'), type: v('snEditType'), notes: v('snEditNotes') };
}

function onClick(e) {
 const t = e.target;
 const w = t.closest('[data-w]');
 if (w) {
  S.want = w.dataset.w === '1';
  dlg().querySelectorAll('.sn-seg button').forEach(b => b.classList.toggle('on', (b.dataset.w === '1') === S.want));
  return;
 }
 const imgPick = t.closest('.sn-img-pick');
 if (imgPick) {
  imgPick.classList.toggle('on');
  return;
 }
 const a = t.closest('[data-a]');
 if (a) {
  const k = a.dataset.a;
  if (k === 'cam') { const f = g('snCam'); if (f) f.click(); }
  else if (k === 'pick') { const f = g('snPick'); if (f) f.click(); }
  else if (k === 'find') searchForm('');
  else if (k === 'man') manual();
  else if (k === 'menu') menu();
  return;
 }
 const act = t.closest('[data-act]');
 if (act) {
  const k = act.dataset.act;
  if (k === 'search') {
   const q = g('snQ');
   runSearch(q ? q.value : '');
  } else if (k === 'editorFind') {
   const ed = g('snEditName') ? readEdits() : { name: S.read.name, number: S.read.number, series: S.read.series, type: S.read.type, notes: S.read.upc ? 'UPC: ' + S.read.upc : '' };
   openInEditor(ed, true);
  } else if (k === 'saveBarcode') {
   const r = S.read || {};
   saveImportedPop(r.name, r.number, r.series, r.type, r.upc ? 'UPC: ' + r.upc : '', pickedImgs());
  } else if (k === 'savePop') {
   const ed = readEdits();
   saveImportedPop(ed.name || S.read.name, ed.number || S.read.number, ed.series || S.read.series, ed.type || S.read.type, ed.notes, S.photo ? [S.photo] : []);
  }
 }
}

function onChange(e) {
 const t = e.target;
 if (t && (t.id === 'snCam' || t.id === 'snPick')) {
  const f = t.files && t.files[0];
  if (f) handleFile(f);
  t.value = '';
 }
}

function openAdd(want) {
 S.want = !!want;
 const d = dlg();
 menu();
 openSheet(d);
}
const a = g('hmAdd'), b = g('hmWAdd');
if (a) a.onclick = () => openAdd(false);
if (b) b.onclick = () => openAdd(true);
})();
