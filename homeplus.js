(() => {
const g = id => document.getElementById(id);
const bar = document.querySelector('.bar'), list = g('list');
if (!bar || !list) return;
let vmode = localStorage.getItem('funko_view') || 'list';

const st = document.createElement('style');
st.textContent = `
html,body{overflow-x:clip;max-width:100vw}
body{touch-action:pan-y}
.hm-rec{touch-action:pan-x pan-y}
.filters{display:none!important}
#hpTop{position:sticky;top:env(safe-area-inset-top);z-index:30;background:var(--bg);padding:4px 0 6px;max-width:100%;overflow:hidden}
#hpTop .bar{margin-bottom:0;max-width:100%;box-sizing:border-box;flex-wrap:nowrap}
#hpTop .bar input{min-width:0;flex:1 1 0}
.hp-btn{flex:none;min-height:44px;padding:0 13px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:var(--tx);font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center;gap:6px}
.hp-btn .bd{background:var(--ac);color:#1a1100;border-radius:999px;font-size:11px;min-width:18px;height:18px;line-height:18px;text-align:center;padding:0 5px}
#list.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
#list.grid .item{flex-direction:column;align-items:center;text-align:center;gap:6px;padding:10px 8px;margin:0}
#list.grid .item .thumb{width:100%;height:120px;object-fit:contain}
#list.grid .item .dot{width:64px;height:64px}
#list.grid .item .m{width:100%;min-width:0}
#list.grid .item .t{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#list.grid .item .chips{display:none}
#list.grid .item .hm-why{display:none}
#hpUp{position:fixed;right:16px;bottom:calc(env(safe-area-inset-bottom) + 22px);z-index:25;display:none;align-items:center;gap:6px;padding:12px 16px;border:0;border-radius:999px;background:linear-gradient(135deg,var(--ac),var(--ac2));color:#1a1100;font-weight:800;font-size:14px;box-shadow:0 8px 22px rgba(0,0,0,.45)}
#fltDlg .pad{padding-bottom:30px}
#fltDlg label select{margin-top:6px}
`;
document.head.appendChild(st);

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

const barOn = () => bar.style.display !== 'none';

function upVis() {
 up.style.display = window.scrollY > 600 && !document.querySelector('dialog[open]') ? 'flex' : 'none';
}
window.addEventListener('scroll', () => {
 if (window.scrollX) window.scrollTo(0, window.scrollY);
 upVis();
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

function tidy() {
 list.querySelectorAll(':scope > .item').forEach(el => {
  const s = el.querySelector('.s');
  if (s && !s.dataset.n) {
   const m = s.textContent.match(/^#\S+/);
   s.textContent = m ? m[0] : '';
   s.dataset.n = '1';
   s.style.display = s.textContent ? '' : 'none';
  }
 });
 updateBadge();
 syncTop();
 upVis();
}
let t = 0;
new MutationObserver(() => { cancelAnimationFrame(t); t = requestAnimationFrame(tidy); }).observe(list, { childList: true });
new MutationObserver(syncTop).observe(bar, { attributes: true, attributeFilter: ['style'] });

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
dlg.addEventListener('change', () => setTimeout(updateBadge, 0));
document.addEventListener('close', () => setTimeout(upVis, 50), true);

setView();
setTimeout(tidy, 350);
})();
