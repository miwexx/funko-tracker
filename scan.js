(() => {
const g = id => document.getElementById(id);
const S = { want: false, photo: null, read: {}, imgs: [], extra: [], found: [], full: {}, chosen: new Set(), from: 'review', pkErr: '', embed: false };
const st = document.createElement('style');
st.textContent = `
#scanDlg .sheet{display:flex;flex-direction:column;height:100%;overflow:hidden}
#scanDlg .sh{flex:none}
#scanDlg .pad{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding-bottom:16px}
.sn-big{display:flex;align-items:center;gap:14px;width:100%;text-align:left;padding:16px;border-radius:18px;border:1px solid var(--line);background:var(--card);color:var(--tx);margin-bottom:10px;cursor:pointer}
.sn-big i{font-style:normal;font-size:26px;line-height:1;width:34px;text-align:center}
.sn-big b{display:block;font-size:16px}
.sn-big span{font-size:12px;color:var(--mut)}
.sn-seg{display:flex;background:rgba(0,0,0,.3);border-radius:14px;padding:4px;margin:0 0 14px}
.sn-seg button{flex:1;border:0;background:none;padding:10px;border-radius:11px;font-weight:700;color:var(--mut)}
.sn-seg button.on{background:linear-gradient(135deg,var(--ac),var(--ac2));color:#1a1100}
.sn-photo{display:block;max-height:190px;max-width:100%;margin:0 auto 12px;border-radius:16px;box-shadow:0 8px 24px #0008;object-fit:contain}
.sn-photo.dim{opacity:.35}
.sn-read{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 12px}
.sn-read span{background:rgba(255,255,255,.12);border-radius:999px;padding:4px 10px;font-size:12px;font-weight:600}
.sn-imgs-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(80px,1fr));gap:8px;margin:12px 0}
.sn-img-pick,.sn-pk{width:100%;aspect-ratio:1;border-radius:12px;border:2px solid var(--line);background:#fff;object-fit:contain;cursor:pointer;padding:4px}
.sn-img-pick.on,.sn-pk.on{border-color:var(--ac);box-shadow:0 0 0 2px var(--ac)}
.sn-th{width:100%;aspect-ratio:1;border-radius:12px;background:#fff;object-fit:contain;padding:4px}
.sn-foot{flex:none;padding:10px 16px calc(env(safe-area-inset-bottom) + 10px);background:var(--bg);border-top:1px solid var(--line)}
.sn-foot .btn.full{margin-top:0}
.sn-row3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px}
.sn-row3 .btn{margin:0;padding:10px 4px;font-size:13px;white-space:normal;line-height:1.15}
.sn-err{color:#ff9a9a;font-size:14px;margin:12px 0}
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
 d.addEventListener('close', () => {
  if (S.embed) { S.embed = false; return; }
  if (typeof pushed !== 'undefined' && pushed) { pushed = false; history.back(); }
 });
 d.addEventListener('click', onClick);
 d.addEventListener('change', onChange);
 return d;
}
function shell(title, body, foot, backAct) {
 const back = backAct ? "<button class='back' data-act='" + backAct + "' type='button'>\u2039 Back</button>" : "<button class='back' data-back type='button'>\u2039 Back</button>";
 dlg().innerHTML = "<div class='sheet'><div class='sh'>" + back + "<b>" + title + "</b><span class='sp'></span></div><div class='pad'>" + body + "</div>" + (foot ? "<div class='sn-foot'>" + foot + "</div>" : '') + "</div>";
}
const seg = () => "<div class='sn-seg'><button type='button' data-w='0' class='" + (S.want ? '' : 'on') + "'>Add To Collection</button><button type='button' data-w='1' class='" + (S.want ? 'on' : '') + "'>Add To Wishlist</button></div>";

function menu() {
 S.embed = false; S.photo = null; S.read = {}; S.imgs = []; S.extra = []; S.found = []; S.full = {}; S.chosen = new Set(); S.pkErr = '';
 shell('Add A Pop', seg() +
  "<button class='sn-big' data-a='cam' type='button'><i>\ud83d\udcf7</i><div><b>Scan With Camera</b><span>Take a photo of the box or its barcode.</span></div></button>" +
  "<button class='sn-big' data-a='pick' type='button'><i>\ud83d\uddbc\ufe0f</i><div><b>Choose A Photo</b><span>Pick a picture from your photo library.</span></div></button>" +
  "<button class='sn-big' data-a='man' type='button'><i>\u270f\ufe0f</i><div><b>Add Manually</b><span>Fill in the details yourself.</span></div></button>" +
  "<input type='file' id='snCam' accept='image/*' capture='environment' hidden>" +
  "<input type='file' id='snPick' accept='image/*' hidden>");
}

function working(msg) {
 shell('Working', (S.photo ? "<img class='sn-photo' src='" + S.photo + "'>" : '') + "<div class='note' style='text-align:center;font-size:14px'>" + esc(msg) + "</div>");
}
function fail(msg) {
 shell('Something Went Wrong', (S.photo ? "<img class='sn-photo' src='" + S.photo + "'>" : '') + "<div class='sn-err'>" + esc(msg) + "</div>",
  "<button class='btn full' type='button' data-a='menu'>Try Again</button><div class='sn-row3' style='grid-template-columns:1fr'><button class='btn sec' type='button' data-a='man'>Add Manually Instead</button></div>");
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
  showIdentifiedResult('');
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

function cleanName(n) {
 return String(n || '').replace(/[()\[\]#"]/g, ' ').replace(/\s+/g, ' ').trim();
}
function searchQuery(f) {
 return ['Funko Pop', f.series, cleanName(f.name), f.number].filter(Boolean).join(' ');
}
function openGoogle(f) {
 window.open('https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(searchQuery(f)), '_blank');
}

async function searchImages(f) {
 const d = await api('/api/photos?q=' + encodeURIComponent(searchQuery(f)), null, 20000);
 if (d.error) throw new Error(d.error);
 const list = (d.images || []).filter(x => x && x.thumb);
 if (!list.length) throw new Error('No photos found for that search.');
 S.full = {};
 list.forEach(x => { if (x.full) S.full[x.thumb] = x.full; });
 return list.map(x => x.thumb);
}

const maxPick = () => (S.from === 'editor' ? 5 : 4);

async function openPicker() {
 let f;
 if (S.embed) {
  S.from = 'editor';
  f = S.read;
 } else {
  S.from = g('snEditName') ? 'review' : 'barcode';
  f = currentFields();
  if (S.from === 'review') S.read = Object.assign({}, S.read, f);
 }
 working('Searching for photos\u2026');
 S.chosen = new Set();
 S.pkErr = '';
 try { S.found = await searchImages(f); }
 catch (e) { S.found = []; S.pkErr = e.message || 'Photo search failed.'; }
 showPicker();
}

function pickerFoot() {
 return "<button class='btn full' type='button' data-act='pkUse' id='pkUseBtn'>Use Selected (" + S.chosen.size + ")</button>" +
  "<div class='sn-row3'>" +
   "<button class='btn sec' type='button' data-act='webFind'>Open Google</button>" +
   "<button class='btn sec' type='button' data-act='pkAgain'>Search Again</button>" +
   "<button class='btn sec' type='button' data-act='pkBack'>Back</button>" +
  "</div>";
}

function showPicker() {
 const f = S.read || {};
 const hint = 'Tap up to ' + maxPick() + ' photos. The first one you tap becomes the main photo.';
 const grid = S.found.length ?
  "<div class='note'>Results for: " + esc(searchQuery(f)) + "</div><div class='note'>" + hint + "</div><div class='sn-imgs-grid'>" +
  S.found.map((u, i) => "<img class='sn-pk" + (S.chosen.has(i) ? ' on' : '') + "' data-pk='" + i + "' src='" + esc(u) + "' loading='lazy'>").join('') + "</div>" :
  "<div class='sn-err'>" + esc(S.pkErr || 'No photos found.') + "</div><div class='note'>You can open Google instead, then use Paste Photo.</div>";
 shell('Pick Photos', grid, pickerFoot(), 'pkBack');
}

function showBarcodeResult() {
 const r = S.read || {};
 const imgHtml = S.imgs.length ?
  "<div class='note'>Found photos. Tap any to include:</div><div class='sn-imgs-grid'>" +
  S.imgs.map((u, i) => "<img class='sn-img-pick on' data-img-idx='" + i + "' src='" + esc(u) + "'>").join('') + "</div>" :
  "<div class='note'>No stock photos found for this barcode.</div>";

 shell('Barcode Found!',
  seg() +
  "<div class='card' style='margin-bottom:12px'>" +
   "<b style='font-size:16px'>" + esc(r.name) + "</b>" +
   "<div style='color:var(--mut);font-size:13px;margin-top:4px'>#" + esc(r.number) + " \u00b7 " + esc(r.series) + "</div>" +
  "</div>" +
  imgHtml,
  "<button class='btn full' type='button' data-act='saveBarcode'>Add To " + (S.want ? 'Wishlist' : 'Collection') + "</button>" +
  "<div class='sn-row3'>" +
   "<button class='btn sec' type='button' data-act='openPicker'>Find Online</button>" +
   "<button class='btn sec' type='button' data-act='webFind'>Open Google</button>" +
   "<button class='btn sec' type='button' data-a='menu'>Cancel</button>" +
  "</div>");
}

function showIdentifiedResult(msg) {
 const r = S.read || {};
 const useOnline = S.extra.length > 0;
 const chips = [r.name, r.number ? ('#' + r.number) : '', r.series, r.type === 'CHASE' ? 'Chase' : ''].filter(Boolean);
 const extra = useOnline ? "<div class='note'>Online photos selected. Your own photo will not be saved:</div><div class='sn-imgs-grid'>" + S.extra.map(u => "<img class='sn-th' src='" + esc(u) + "'>").join('') + "</div>" : '';
 shell('Review Details',
  (S.photo ? "<img class='sn-photo" + (useOnline ? " dim" : "") + "' src='" + S.photo + "'>" : '') +
  (msg ? "<div class='note' style='margin-bottom:8px'>" + esc(msg) + "</div>" : '') +
  (chips.length ? "<div class='note'>What I found:</div><div class='sn-read'>" + chips.map(x => "<span>" + esc(x) + "</span>").join('') + "</div>" : '') +
  seg() +
  "<div class='card' style='margin:12px 0'>" +
   "<label>Name<input id='snEditName' value='" + esc(r.name || '') + "'></label>" +
   "<label>Number<input id='snEditNum' value='" + esc(r.number || '') + "'></label>" +
   "<label>Series<input id='snEditSeries' value='" + esc(r.series || '') + "'></label>" +
   "<label>Type<input id='snEditType' value='" + esc(r.type || 'COMMON') + "'></label>" +
   "<label>Notes<input id='snEditNotes' value='" + esc(r.notes || '') + "'></label>" +
  "</div>" +
  extra,
  "<button class='btn full' type='button' data-act='savePop'>Add To " + (S.want ? 'Wishlist' : 'Collection') + "</button>" +
  "<div class='sn-row3'>" +
   "<button class='btn sec' type='button' data-act='openPicker'>Find Online</button>" +
   "<button class='btn sec' type='button' data-act='pastePhoto'>Paste Photo</button>" +
   "<button class='btn sec' type='button' data-a='menu'>Cancel</button>" +
  "</div>");
}

async function fetchBig(u) {
 const r = await fetch('/api/img?u=' + encodeURIComponent(u));
 if (!r.ok) return null;
 const b = await r.blob();
 if (!/^image\//.test(b.type) || b.size < 4000) return null;
 return await fitImage(await readFile(b), 1000);
}
async function toData(u) {
 if (/^data:/.test(u)) return u;
 const full = S.full[u];
 if (full) { try { const d = await fetchBig(full); if (d) return d; } catch (e) {} }
 try { const d = await fetchBig(u); if (d) return d; } catch (e) {}
 return u;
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

function currentFields() {
 if (g('snEditName')) return readEdits();
 const r = S.read || {};
 return { name: r.name, number: r.number, series: r.series, type: r.type, notes: r.upc ? 'UPC: ' + r.upc : '' };
}

// Photo grid for a Pop that is already open in the normal editor
function editorFind() {
 const v = id => ((g(id) || {}).value || '').trim();
 const f = { name: v('f_name'), number: v('f_number'), series: v('f_collection'), type: v('f_type'), notes: v('f_notes') };
 const m = g('pmsg');
 if (!f.name) { if (m) m.textContent = 'Type the Pop name first.'; return; }
 S.embed = true;
 S.from = 'editor';
 S.read = f;
 S.photo = null;
 const d = dlg();
 if (!d.open) d.showModal();
 openPicker();
}
async function sendFiles(input, dataList) {
 const dt = new DataTransfer();
 let n = 0;
 for (const data of dataList) {
  const blob = await (await fetch(data)).blob();
  dt.items.add(new File([blob], 'photo' + (++n) + '.' + (blob.type === 'image/png' ? 'png' : 'jpg'), { type: blob.type }));
 }
 input.files = dt.files;
 input.dispatchEvent(new Event('change', { bubbles: true }));
}
async function applyToEditor() {
 const idxs = Array.from(S.chosen);
 if (!idxs.length) return;
 working('Downloading ' + idxs.length + ' photo' + (idxs.length > 1 ? 's' : '') + '\u2026');
 const got = [];
 for (const i of idxs) {
  const d = await toData(S.found[i]);
  if (/^data:/.test(d)) got.push(d);
 }
 const ph = g('ph'), gf = g('gFile'), msg = g('pmsg');
 dlg().close();
 if (!got.length || !ph) {
  if (msg) msg.textContent = 'Could not download those photos. Try others.';
  return;
 }
 try {
  await sendFiles(ph, [got[0]]);
  if (got.length > 1) {
   if (gf) await sendFiles(gf, got.slice(1));
   else if (msg) msg.textContent = 'Main photo set. The extra images box was not found.';
  }
  if (msg && got.length < idxs.length) msg.textContent = got.length + ' of ' + idxs.length + ' photos could be downloaded.';
 } catch (e) {
  if (msg) msg.textContent = 'Could not attach those photos.';
 }
}
document.addEventListener('click', e => {
 const b = e.target && e.target.closest ? e.target.closest('#findImg') : null;
 if (!b) return;
 e.preventDefault();
 e.stopImmediatePropagation();
 editorFind();
}, true);

function onClick(e) {
 const t = e.target;
 const w = t.closest('[data-w]');
 if (w) {
  S.want = w.dataset.w === '1';
  dlg().querySelectorAll('.sn-seg button').forEach(b => b.classList.toggle('on', (b.dataset.w === '1') === S.want));
  const sb = dlg().querySelector('[data-act="savePop"],[data-act="saveBarcode"]');
  if (sb) sb.textContent = 'Add To ' + (S.want ? 'Wishlist' : 'Collection');
  return;
 }
 const pk = t.closest('.sn-pk');
 if (pk) {
  const i = +pk.dataset.pk;
  if (S.chosen.has(i)) S.chosen.delete(i);
  else if (S.chosen.size < maxPick()) S.chosen.add(i);
  pk.classList.toggle('on', S.chosen.has(i));
  const ub = g('pkUseBtn');
  if (ub) ub.textContent = 'Use Selected (' + S.chosen.size + ')';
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
  else if (k === 'man') manual();
  else if (k === 'menu') menu();
  return;
 }
 const act = t.closest('[data-act]');
 if (act) {
  const k = act.dataset.act;
  if (k === 'webFind') {
   openGoogle(S.from === 'review' && !g('snEditName') ? S.read : currentFields());
  } else if (k === 'openPicker') {
   openPicker();
  } else if (k === 'pkAgain') {
   openPicker();
  } else if (k === 'pkBack') {
   if (S.from === 'editor') dlg().close();
   else if (S.from === 'review') showIdentifiedResult('');
   else showBarcodeResult();
  } else if (k === 'pkUse') {
   if (S.from === 'editor') { applyToEditor(); return; }
   const urls = Array.from(S.chosen).map(i => S.found[i]).filter(Boolean);
   if (S.from === 'review') {
    S.extra = urls;
    showIdentifiedResult(urls.length ? urls.length + ' online photo' + (urls.length > 1 ? 's' : '') + ' selected. Your own photo will not be saved.' : '');
   } else {
    S.imgs = S.imgs.concat(urls.filter(u => S.imgs.indexOf(u) < 0));
    showBarcodeResult();
   }
  } else if (k === 'pastePhoto') {
   const ed = readEdits();
   S.read = Object.assign({}, S.read, ed);
   clipImage().then(img => {
    S.photo = img;
    S.extra = [];
    showIdentifiedResult('Photo attached. Check the details, then add the Pop.');
   }).catch(er => {
    showIdentifiedResult(er.message || 'Could not read the clipboard.');
   });
  } else if (k === 'saveBarcode') {
   const r = S.read || {};
   saveImportedPop(r.name, r.number, r.series, r.type, r.upc ? 'UPC: ' + r.upc : '', pickedImgs());
  } else if (k === 'savePop') {
   const ed = readEdits();
   const pics = S.extra.length ? S.extra.slice() : (S.photo ? [S.photo] : []);
   saveImportedPop(ed.name || S.read.name, ed.number || S.read.number, ed.series || S.read.series, ed.type || S.read.type, ed.notes, pics);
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

// One swipe-back gesture: block iOS's own edge swipe, drag the sheet, and only go back after a long drag
(() => {
 try { openSheet = function (d) { if (d.open) return; d.showModal(); }; } catch (e) {}
 let tr = null, sx = 0, sy = 0, dx = 0, t0 = 0, lock = '';
 const topDlg = () => {
  const l = document.querySelectorAll('dialog[open]:not(#login)');
  return l.length ? l[l.length - 1] : null;
 };
 document.addEventListener('touchstart', e => {
  tr = null;
  if (e.touches.length !== 1) return;
  const d = topDlg();
  if (!d) return;
  const t = e.touches[0];
  if (t.clientX > 28) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  tr = d; sx = t.clientX; sy = t.clientY; dx = 0; t0 = Date.now(); lock = '';
  d.style.transition = 'none';
 }, { capture: true, passive: false });
 document.addEventListener('touchmove', e => {
  if (!tr) return;
  const t = e.touches[0];
  dx = t.clientX - sx;
  const dy = t.clientY - sy;
  if (!lock && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) lock = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
  if (lock === 'x') {
   e.preventDefault();
   tr.style.transform = 'translateX(' + Math.max(0, dx) + 'px)';
   tr.style.boxShadow = '-10px 0 30px rgba(0,0,0,.45)';
  }
 }, { capture: true, passive: false });
 const end = () => {
  if (!tr) return;
  const d = tr;
  tr = null;
  const w = window.innerWidth || 390;
  const v = dx / Math.max(1, Date.now() - t0);
  const go = lock === 'x' && (dx > w * 0.45 || (v > 0.6 && dx > w * 0.25));
  d.style.transition = 'transform .2s ease-out';
  if (go) {
   d.style.transform = 'translateX(100%)';
   setTimeout(() => { d.close(); d.style.transform = ''; d.style.transition = ''; d.style.boxShadow = ''; }, 200);
  } else {
   d.style.transform = '';
   setTimeout(() => { d.style.transition = ''; d.style.boxShadow = ''; }, 220);
  }
 };
 document.addEventListener('touchend', end, { capture: true });
 document.addEventListener('touchcancel', end, { capture: true });
})();
