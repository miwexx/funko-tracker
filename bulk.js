(() => {
const g = id => document.getElementById(id);
const list = g('list');
if (!list) return;
const sel = new Set();
let on = false;

const st = document.createElement('style');
st.textContent = `
#blkBar{position:fixed;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom) + 14px);z-index:45;display:none;align-items:center;gap:8px;padding:10px 12px;border-radius:18px;background:rgba(18,18,42,.97);border:1px solid rgba(255,183,3,.4);box-shadow:0 10px 30px rgba(0,0,0,.5)}
body.bulk #blkBar{display:flex}
#blkBar .n{flex:1;font-weight:700;font-size:14px;min-width:0}
#blkBar button{flex:none;border:0;border-radius:12px;padding:10px 12px;font-weight:700;font-size:13px;background:rgba(255,255,255,.1);color:var(--tx)}
#blkBar button.go{background:linear-gradient(135deg,var(--ac),var(--ac2));color:#1a1100}
#blkBar button:disabled{opacity:.4}
body.bulk #hpUp{display:none!important}
body.bulk #list{padding-bottom:100px}
body.bulk #hpAz{display:none!important}
body.bulk #list:not(.grid) .item{padding-left:52px!important}
#list .item{position:relative}
body.bulk #list .item::before{content:'';position:absolute;left:14px;top:50%;transform:translateY(-50%);width:24px;height:24px;border-radius:50%;border:2px solid var(--mut);background:rgba(0,0,0,.25);box-sizing:border-box;z-index:2;color:#1a1100;font-size:15px;font-weight:900;line-height:20px;text-align:center}
body.bulk #list.grid .item::before{left:8px;top:8px;transform:none}
body.bulk #list .item.blk-sel{border-color:var(--ac)!important;box-shadow:0 0 0 2px var(--ac)}
body.bulk #list .item.blk-sel::before{content:'\\2713';background:var(--ac);border-color:var(--ac)}
#blkDlg .pad{padding-bottom:40px}
`;
document.head.appendChild(st);

document.body.insertAdjacentHTML('beforeend', `<div id='blkBar'><span class='n' id='blkN'>0 selected</span><button type='button' id='blkAll'>Select All</button><button type='button' id='blkCancel'>Cancel</button><button type='button' id='blkEdit' class='go' disabled>Edit</button></div>`);

const visibleIds = () => Array.from(list.querySelectorAll(':scope > .item')).filter(e => e.style.display !== 'none').map(e => e.dataset.id);

function mark() {
 list.querySelectorAll(':scope > .item').forEach(el => el.classList.toggle('blk-sel', sel.has(el.dataset.id)));
 g('blkN').textContent = sel.size + ' selected';
 g('blkEdit').disabled = !sel.size;
 const vis = visibleIds();
 g('blkAll').textContent = vis.length && vis.every(id => sel.has(id)) ? 'Clear' : 'All';
}
function setOn(v) {
 on = v;
 document.body.classList.toggle('bulk', on);
 if (!on) sel.clear();
 mark();
}

g('blkCancel').addEventListener('click', () => setOn(false));
g('blkAll').addEventListener('click', () => {
 const vis = visibleIds();
 const all = vis.length && vis.every(id => sel.has(id));
 vis.forEach(id => { if (all) sel.delete(id); else sel.add(id); });
 mark();
});

document.addEventListener('click', e => {
 if (!on) return;
 const it = e.target.closest ? e.target.closest('#list .item') : null;
 if (!it) return;
 e.preventDefault();
 e.stopImmediatePropagation();
 const id = it.dataset.id;
 if (sel.has(id)) sel.delete(id); else sel.add(id);
 mark();
}, true);

let raf = 0;
new MutationObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(mark); }).observe(list, { childList: true });

function addToTools() {
 const b = document.querySelector('#stTools .st-b');
 if (!b || g('tlBulk')) return;
 b.insertAdjacentHTML('afterbegin', "<button type='button' class='btn sec full' id='tlBulk'>Bulk Edit Pops</button>");
 g('tlBulk').addEventListener('click', () => {
  const s = g('settings');
  if (s && s.open) s.close();
  setOn(true);
  window.scrollTo(0, 0);
 });
}
const gear = g('gear');
if (gear) gear.addEventListener('click', () => setTimeout(addToTools, 450));
setTimeout(addToTools, 1300);

function dlg() {
 let d = g('blkDlg');
 if (d) return d;
 d = document.createElement('dialog');
 d.id = 'blkDlg';
 document.body.appendChild(d);
 return d;
}

function openEdit() {
 if (!sel.size) return;
 const d = dlg();
 const n = sel.size;
 const dl = (id, k) => `<datalist id='${id}'>${uniq(items, k).map(v => `<option value='${esc(v)}'>`).join('')}</datalist>`;
 d.innerHTML = `<div class='sheet'><div class='sh'><button class='back' data-back type='button'>\u2039 Back</button><b>Edit ${n} Pop${n > 1 ? 's' : ''}</b><span class='sp'></span></div><div class='pad'><div class='note' style='margin-bottom:10px'>Fill in only what you want to change. Empty fields stay as they are.</div><div class='card'>
<label>Theme<input id='blk_theme' list='blk_dl_theme' autocomplete='off' autocapitalize='characters'></label>
<label>Collection<input id='blk_coll' list='blk_dl_coll' autocomplete='off'></label>
<label>Type<input id='blk_type' list='blk_dl_type' autocomplete='off' autocapitalize='characters'></label>
<label>Status<select id='blk_status'><option value=''>No Change</option><option value='own'>Owned</option><option value='want'>Wanted (Wishlist)</option></select></label>
${dl('blk_dl_theme', 'theme')}${dl('blk_dl_coll', 'collection')}${dl('blk_dl_type', 'type')}
</div><button class='btn full' id='blkApply' type='button'>Apply To ${n} Pop${n > 1 ? 's' : ''}</button><div id='blkMsg' class='note' style='margin-top:8px'></div></div></div>`;
 if (!d.open) d.showModal();
 g('blkApply').addEventListener('click', apply);
}

async function apply() {
 const v = id => ((g(id) || {}).value || '').trim();
 const ch = {};
 if (v('blk_theme')) ch.theme = v('blk_theme').toUpperCase();
 if (v('blk_coll')) ch.collection = v('blk_coll');
 if (v('blk_type')) ch.type = v('blk_type').toUpperCase();
 if (v('blk_status')) ch.status = v('blk_status');
 const m = g('blkMsg');
 if (!Object.keys(ch).length) { if (m) m.textContent = 'Nothing to change. Fill in at least one field.'; return; }
 const what = Object.keys(ch).map(k => k + ' to ' + (k === 'status' ? (ch[k] === 'want' ? 'Wishlist' : 'Owned') : ch[k])).join(', ');
 if (!confirm('Change ' + what + ' on ' + sel.size + ' Pops?')) return;
 const ids = new Set(sel);
 let n = 0;
 const now = Date.now();
 items.forEach(it => {
  if (!ids.has(it.id)) return;
  Object.assign(it, ch);
  it.updated = now;
  n++;
 });
 await save();
 items.forEach(it => { if (ids.has(it.id)) markDirty(it.id, 'u'); });
 flushDirty().catch(() => {});
 render();
 const d = dlg();
 if (d.open) d.close();
 setOn(false);
 const p = g('prog');
 if (p) p.textContent = 'Updated ' + n + ' Pops.';
}

g('blkEdit').addEventListener('click', openEdit);
})();
