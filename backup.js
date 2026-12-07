(() => {
const g = id => document.getElementById(id);
const MB = n => (n / 1048576).toFixed(1) + ' MB';
const say = t => { const m = g('bkMsg'); if (m) m.textContent = t; const p = g('prog'); if (p) p.textContent = t; };
const stamp = () => new Date().toISOString().slice(0, 10);
const pics = it => [it.photo].concat(Array.isArray(it.photos) ? it.photos : []).filter(Boolean);
const bytes = l => l.reduce((t, i) => t + pics(i).reduce((s, p) => s + String(p).length, 0), 0);
const nPics = l => l.reduce((t, i) => t + pics(i).length, 0);

function shrink(src, max, q) {
 return new Promise(ok => {
  const im = new Image();
  im.onload = () => {
   try {
    const png = /^data:image\/png/.test(src);
    const k = Math.min(1, max / Math.max(im.width, im.height));
    const w = Math.max(1, Math.round(im.width * k)), h = Math.max(1, Math.round(im.height * k));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    if (!png) { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); }
    x.drawImage(im, 0, 0, w, h);
    ok(png ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', q));
   } catch (e) { ok(src); }
  };
  im.onerror = () => ok(src);
  im.src = src;
 });
}

async function pushChunks(list) {
 if (!cloudOn()) return 0;
 let ok = 0;
 for (let i = 0; i < list.length; i += 3) {
  const c = list.slice(i, i + 3);
  try {
   await cloudPush(c);
   const o = dirtyGet();
   c.forEach(it => { if (o[it.id] === 'u') delete o[it.id]; });
   localStorage.setItem('funko_dirty', JSON.stringify(o));
   ok += c.length;
  } catch (e) {}
 }
 return ok;
}

async function doBackup() {
 const body = JSON.stringify({ app: 'funko-tracker', format: 2, exported: new Date().toISOString(), count: items.length, items: items });
 const name = 'funko-backup-' + stamp() + '.json';
 const info = items.length + ' Pops, ' + nPics(items) + ' photos, ' + MB(body.length);
 try {
  const file = new File([body], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
   await navigator.share({ files: [file], title: name });
   say('Backup ready (' + info + '). Choose Save to Files to keep it.');
   return;
  }
 } catch (e) {
  if (e && e.name === 'AbortError') { say('Backup cancelled.'); return; }
 }
 download(name, body, 'application/json');
 say('Backup downloaded (' + info + ').');
}

async function doRestore(file) {
 let data;
 try { data = JSON.parse(await file.text()); } catch (e) { say('That file is not a valid backup.'); return; }
 const list = Array.isArray(data) ? data : (data && Array.isArray(data.items) ? data.items : null);
 if (!list) { say('No Pops found in that file.'); return; }
 const inc = migrate(list.filter(x => x && typeof x === 'object' && x.id));
 const map = new Map(items.map(i => [i.id, i]));
 let add = 0, upd = 0;
 const touched = [];
 inc.forEach(r => {
  const l = map.get(r.id);
  if (!l) { map.set(r.id, r); add++; touched.push(r); }
  else if ((r.updated || 0) > (l.updated || 0)) { map.set(r.id, r); upd++; touched.push(r); }
 });
 if (!touched.length) { say('Nothing new in that backup. Your Pops are already up to date.'); return; }
 if (!confirm('Restore from backup? ' + add + ' new Pops and ' + upd + ' updated Pops will be added. Nothing on this device is deleted.')) return;
 items = Array.from(map.values());
 await save();
 render();
 touched.forEach(i => markDirty(i.id, 'u'));
 say('Restored ' + add + ' new and ' + upd + ' updated Pops. Uploading to your account\u2026');
 const n = await pushChunks(touched);
 say('Restored ' + add + ' new and ' + upd + ' updated Pops.' + (cloudOn() ? ' Uploaded ' + n + ' of ' + touched.length + '.' : ''));
}

async function optimize() {
 const btn = g('bkOpt');
 if (btn) btn.disabled = true;
 let before = 0, after = 0, changed = [];
 try {
  for (let n = 0; n < items.length; n++) {
   const it = items[n];
   let dirty = false;
   const next = {};
   if (it.photo && String(it.photo).length > 120000 && /^data:/.test(it.photo)) {
    const s = await shrink(it.photo, 800, 0.72);
    before += it.photo.length;
    if (s.length < it.photo.length * 0.9) { next.photo = s; after += s.length; dirty = true; } else after += it.photo.length;
   }
   if (Array.isArray(it.photos) && it.photos.some(p => String(p).length > 120000 && /^data:/.test(p))) {
    const arr = [];
    for (const p of it.photos) {
     if (String(p).length > 120000 && /^data:/.test(p)) {
      const s = await shrink(p, 600, 0.7);
      before += p.length;
      if (s.length < p.length * 0.9) { arr.push(s); after += s.length; dirty = true; } else { arr.push(p); after += p.length; }
     } else arr.push(p);
    }
    if (dirty) next.photos = arr;
   }
   if (dirty) {
    Object.assign(it, next);
    it.updated = Date.now();
    changed.push(it);
   }
   if (n % 5 === 0) say('Making photos smaller\u2026 ' + (n + 1) + ' of ' + items.length);
  }
  if (!changed.length) { say('Your photos are already small. Nothing to change.'); return; }
  await save();
  render();
  changed.forEach(i => markDirty(i.id, 'u'));
  say('Saved ' + MB(before - after) + ' across ' + changed.length + ' Pops. Uploading\u2026');
  const n = await pushChunks(changed);
  say('Saved ' + MB(before - after) + ' across ' + changed.length + ' Pops.' + (cloudOn() ? ' Uploaded ' + n + ' of ' + changed.length + '.' : ''));
 } catch (e) {
  say('Stopped: ' + (e.message || e));
 } finally {
  if (btn) btn.disabled = false;
  showSize();
 }
}

function showSize() {
 const e = g('bkSize');
 if (e) e.textContent = 'Right now: ' + nPics(items) + ' photos, about ' + MB(bytes(items)) + '.';
}

function addCard() {
 const pad = document.querySelector('#settings .pad');
 if (!pad || g('bkCard')) return;
 pad.insertAdjacentHTML('beforeend', "<div class='card' id='bkCard'><b>Photos And Backup</b><div class='note' style='margin:6px 0'>Backup JSON saves every Pop with all of its photos. Restore JSON adds missing Pops back and never deletes anything.</div><div id='bkSize' class='note'></div><button type='button' class='btn sec full' id='bkOpt'>Make Photos Smaller</button><div id='bkMsg' class='note' style='margin-top:8px'></div></div>");
 g('bkOpt').addEventListener('click', optimize);
 showSize();
}
addCard();
const gear = g('gear');
if (gear) gear.addEventListener('click', () => setTimeout(() => { addCard(); showSize(); }, 50));

document.addEventListener('click', e => {
 const t = e.target && e.target.closest ? e.target.closest('#export,#import') : null;
 if (!t) return;
 e.preventDefault();
 e.stopImmediatePropagation();
 if (t.id === 'export') doBackup();
 else { const f = g('importFile'); if (f) f.click(); }
}, true);
document.addEventListener('change', e => {
 const t = e.target;
 if (!t || t.id !== 'importFile') return;
 e.stopImmediatePropagation();
 const f = t.files && t.files[0];
 if (f) doRestore(f);
 t.value = '';
}, true);
})();
