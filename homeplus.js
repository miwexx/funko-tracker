(() => {
const g = id => document.getElementById(id);
const bar = document.querySelector('.bar'), list = g('list');
if (!bar || !list) return;
let vmode = localStorage.getItem('funko_view') || 'list';
const L = '#ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const st = document.createElement('style');
st.textContent = `
html,body{overflow-x:clip;max-width:100vw}
body{touch-action:pan-y}
.hm-rec{touch-action:pan-x pan-y}
.filters{display:none!important}
#hpCover{position:fixed;top:0;left:0;right:0;height:env(safe-area-inset-top);background:var(--bg);z-index:35;pointer-events:none}
#hpTop{position:sticky;top:env(safe-area-inset-top);z-index:30;background:var(--bg);padding:4px 0 8px;max-width:100%;overflow:hidden}
#hpTop .bar{margin-bottom:0;max-width:100%;box-sizing:border-box;flex-wrap:nowrap}
#hpTop .bar input{min-width:0;flex:1 1 0}
.hp-btn{flex:none;min-height:44px;padding:0 13px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:var(--tx);font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center;gap:6px}
.hp-btn .bd{background:var(--ac);color:#1a1100;border-radius:999px;font-size:11px;min-width:18px;height:18px;line-height:18px;text-align:center;padding:0 5px}
.item .hp-c2{margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#list.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
#list.grid .item{flex-direction:column;align-items:center;text-align:center;gap:6px;padding:10px 8px;margin:0}
#list.grid .item .thumb{width:100%;height:120px;object-fit:contain}
#list.grid .item .dot{width:64px;height:64px}
#list.grid .item .m{width:100%;min-width:0}
#list.grid .item .t{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#list.grid .item .chips{display:none}
#list.grid .item .hm-why{display:none}
body.hp-az #list:not(.grid) .item{padding-right:52px}
body.hp-az #list.grid .item{padding-right:8px}
#hpAz{position:fixed;right:0;top:120px;bottom:calc(env(safe-area-inset-bottom) + 90px);width:52px;z-index:50;display:none;justify-content:flex-end;align-items:stretch;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
#hpAz .in{width:32px;margin-right:max(6px,env(safe-area-inset-right));display:flex;flex-direction:column;justify-content:space-between;align-items:center;padding:6px 0;border-radius:14px;background:rgba(10,8,40,.6);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);border:1px solid var(--line);pointer-events:none}
#hpAz span{font-size:11px;line-height:1;font-weight:700;color:var(--ac);width:26px;text-align:center}
#hpAz span.off{color:rgba(255,255,255,.22)}
#hpBub{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:51;display:none;width:76px;height:76px;border-radius:20px;background:rgba(10,8,40,.85);border:1px solid var(--ac);color:var(--ac);font-size:40px;font-weight:800;align-items:center;justify-content:center;pointer-events:none}
#hpUp{position:fixed;right:16px;bottom:calc(env(safe-area-inset-bottom) + 22px);z-index:25;display:none;align-items:center;gap:6px;padding:12px 16px;border:0;border-radius:999px;background:linear-gradient(135deg,var(--ac),var(--ac2));color:#1a1100;font-weight:800;font-size:14px;box-shadow:0 8px 22px rgba(0,0,0,.45)}
#fltDlg .pad{padding-bottom:30px}
#fltDlg label select{margin-top:6px}
`;
document.head.appendChild(st);

const cover = document.createElement('div');
cover.id = 'hpCover';
document.body.appendChild(cover);

const top = document.createElement('div');
top.id = 'hpTop';
bar.parentNode.insertBefore(top, bar);
top.appendChild(bar);

bar.insertAdjacentHTML('beforeend', `<button type='button' id='hpFilter' class='hp-btn'>Filter<span class='bd' id='hpBd' hidden></span></button><button type='button' id='hpView' class='hp-btn' aria-label='Switch between list and grid'></button>`);

const dlg = document.createElement('dialog');
dlg.id = 'fltDlg';
dlg.innerHTML = `<div class='sheet'><div class='sh'><button class='back' data-back type='button'>\u2039 Back</button><b>Filters</b><button class='save' id='hpClear' type='button'>Clear</button></div><div class='pad'><div class='card' id='hpFlds'></div><button class='btn full' data-back type='button'>Show Results</button></div></div>`;
document.body.appendChild(dlg);
const flds = dlg.querySelector('#hpFlds');
function fld(title, el) {
 const l = document.createElement('label');
 l.appendChild(document.createTextNode(title));
 if (el) l.appendChild(el);
 flds.appendChild(l);
}
fld('Theme', g('fTheme'));
fld('Collection', g('fColl'));
fld('Type', g('fType'));
fld('Sort By', g('sort'));

const up = document.createElement('button');
up.id = 'hpUp';
up.type = 'button';
up.innerHTML = '\u2191 Top';
document.body.appendChild(up);

const az = document.createElement('div');
az.id = 'hpAz';
az.innerHTML = `<div class='in'>` + L.map(c => `<span data-l='${c}'>${c}</span>`).join('') + `</div>`;
document.body.appendChild(az);
const bub = document.createElement('div');
bub.id = 'hpBub';
document.body.appendChild(bub);

const barOn = () => bar.style.display !== 'none';
const letterOf = s => { const c = String(s || '').trim().charAt(0).toUpperCase(); return /[A-Z]/.test(c) ? c : '#'; };

let idx = new Map(), azOk = false;
function azPlace() {
 const r = list.getBoundingClientRect();
 const near = r.top < window.innerHeight * 0.55 && r.bottom > window.innerHeight * 0.3;
 az.style.display = (azOk && near) ? 'flex' : 'none';
 if (azOk) {
  const tb = top.getBoundingClientRect().bottom;
  az.style.top = (Math.max(tb, 60) + 8) + 'px';
 }
}
function upVis() {
 up.style.display = window.scrollY > 600 && !document.querySelector('dialog[open]') ? 'flex' : 'none';
}
window.addEventListener('scroll', () => {
 if (window.scrollX) window.scrollTo(0, window.scrollY);
 upVis();
 azPlace();
}, { passive: true });
up.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

function setView() {
 list.classList.toggle('grid', vmode === 'grid');
 const b = g('hpView');
 if (b) b.textContent = vmode === 'grid' ? '\u2630' : '\u25a6';
}

function updateBadge() {
 const n = [F.theme, F.collection, F.type].filter(Boolean).length;
 const b = g('hpBd');
 if (b) { b.textContent = n; b.hidden = !n; }
}

function syncTop() {
 top.style.display = barOn() ? '' : 'none';
}

function buildIndex() {
 idx = new Map();
 const els = Array.from(list.querySelectorAll(':scope > .item'));
 els.forEach(el => {
  if (el.style.display === 'none') return;
  const t = el.querySelector('.t');
  const l = letterOf(t ? t.textContent : '');
  if (!idx.has(l)) idx.set(l, el);
 });
 const byName = (g('sort') || {}).value === 'name';
 azOk = byName && barOn() && els.length >= 25 && list.style.display !== 'none' && idx.size > 1;
 document.body.classList.toggle('hp-az', azOk);
 az.querySelectorAll('span').forEach(s => s.classList.toggle('off', !idx.has(s.dataset.l)));
 azPlace();
}

function tidy() {
 const map = new Map(items.map(i => [i.id, i]));
 list.querySelectorAll(':scope > .item').forEach(el => {
  const s = el.querySelector('.s');
  if (s && !s.dataset.n) {
   const m = s.textContent.match(/^#\S+/);
   s.textContent = m ? m[0] : '';
   s.dataset.n = '1';
   s.style.display = s.textContent ? '' : 'none';
   const it = map.get(el.dataset.id);
   const c = it && it.collection ? String(it.collection).trim() : '';
   if (c) {
    const d = document.createElement('div');
    d.className = 's hp-c2';
    d.textContent = c;
    s.after(d);
   }
  }
 });
 updateBadge();
 syncTop();
 upVis();
 requestAnimationFrame(buildIndex);
}
let t = 0;
new MutationObserver(() => { cancelAnimationFrame(t); t = requestAnimationFrame(tidy); }).observe(list, { childList: true });
new MutationObserver(() => { syncTop(); buildIndex(); }).observe(bar, { attributes: true, attributeFilter: ['style'] });

function scrollToEl(el) {
 if (!el) return;
 window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - ((top.offsetHeight || 60) + 56));
}

g('hpFilter').addEventListener('click', () => { if (!dlg.open) dlg.showModal(); });
g('hpView').addEventListener('click', () => {
 vmode = vmode === 'grid' ? 'list' : 'grid';
 localStorage.setItem('funko_view', vmode);
 setView();
});
g('hpClear').addEventListener('click', () => {
 F.theme = ''; F.collection = ''; F.type = '';
 const s = g('sort');
 if (s) s.value = 'name';
 render();
});
dlg.addEventListener('change', () => setTimeout(() => { updateBadge(); buildIndex(); }, 0));
document.addEventListener('close', () => setTimeout(upVis, 50), true);

let azOn = false, want = null, curL = null, timer = 0;
function wantFrom(y) {
 const r = az.getBoundingClientRect();
 const i = Math.max(0, Math.min(L.length - 1, Math.floor((y - r.top) / Math.max(1, r.height) * L.length)));
 want = L[i];
}
function step() {
 if (!azOn || want == null) return;
 const pl = L.filter(l => idx.has(l));
 if (!pl.length) return;
 let wi = pl.findIndex(l => L.indexOf(l) >= L.indexOf(want));
 if (wi < 0) wi = pl.length - 1;
 let ci = curL == null ? -1 : pl.indexOf(curL);
 if (ci < 0) ci = wi;
 else if (ci < wi) ci++;
 else if (ci > wi) ci--;
 else return;
 curL = pl[ci];
 bub.textContent = curL;
 bub.style.display = 'flex';
 scrollToEl(idx.get(curL));
}
const inAz = (x, y) => {
 if (az.style.display === 'none' || document.querySelector('dialog[open]')) return false;
 const r = az.getBoundingClientRect();
 return x >= r.left - 8 && y >= r.top && y <= r.bottom;
};
function begin(e, p) {
 e.preventDefault();
 e.stopImmediatePropagation();
 azOn = true; curL = null;
 wantFrom(p.clientY);
 step();
 clearInterval(timer);
 timer = setInterval(step, 140);
}
document.addEventListener('touchstart', e => {
 if (e.touches.length !== 1) return;
 const p = e.touches[0];
 if (!inAz(p.clientX, p.clientY)) return;
 begin(e, p);
}, { capture: true, passive: false });
document.addEventListener('touchmove', e => {
 if (!azOn) return;
 e.preventDefault();
 e.stopImmediatePropagation();
 wantFrom(e.touches[0].clientY);
}, { capture: true, passive: false });
const azEnd = e => {
 if (!azOn) return;
 if (e && e.cancelable) e.preventDefault();
 azOn = false;
 clearInterval(timer);
 setTimeout(() => { if (!azOn) bub.style.display = 'none'; }, 400);
};
document.addEventListener('touchend', azEnd, { capture: true, passive: false });
document.addEventListener('touchcancel', azEnd, { capture: true, passive: false });

setView();
setTimeout(tidy, 350);
})();
