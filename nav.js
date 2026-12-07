(() => {
const g = id => document.getElementById(id);
const st = document.createElement('style');
st.textContent = `
.item{background:var(--card);border:1px solid var(--line);box-shadow:none}
.nv-b{position:absolute;top:calc(env(safe-area-inset-top) + 210px);z-index:20;width:42px;height:42px;border-radius:50%;border:1px solid rgba(255,183,3,.5);background:rgba(10,8,40,.72);color:var(--ac);font-size:28px;line-height:1;padding:0 0 3px;display:flex;align-items:center;justify-content:center;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);transition:opacity .15s}
.nv-b[hidden]{display:none}
.nv-b:disabled{opacity:.25}
.nv-b.nv-off{opacity:0;pointer-events:none}
#nvL{left:8px}
#nvR{right:8px}
`;
document.head.appendChild(st);

let cur = null;
try {
 const prev = openEditor;
 openEditor = function (src, forceNew) {
  cur = (src && !forceNew && src.id) ? src.id : null;
  return prev.apply(this, arguments);
 };
} catch (e) {}

const ids = () => Array.from(document.querySelectorAll('#list .item')).filter(e => e.style.display !== 'none').map(e => e.dataset.id);

function go(dir) {
 const a = ids();
 const i = a.indexOf(cur);
 if (i < 0) return;
 const j = i + dir;
 if (j < 0 || j >= a.length) return;
 const it = items.find(x => x.id === a[j]);
 if (it) openEditor(it);
}

let wired = false;
function sync() {
 const d = g('dlg');
 if (!d || !d.open) return;
 if (!wired) {
  wired = true;
  d.addEventListener('click', e => {
   const b = e.target.closest ? e.target.closest('.nv-b') : null;
   if (b && !b.disabled) go(b.id === 'nvL' ? -1 : 1);
  });
  d.addEventListener('scroll', e => {
   const y = e.target && e.target.scrollTop ? e.target.scrollTop : 0;
   d.querySelectorAll('.nv-b').forEach(b => b.classList.toggle('nv-off', y > 140));
  }, true);
 }
 const sc = g('x_sc_view');
 const show = !!sc && sc.style.display !== 'none' && !!cur;
 let l = g('nvL'), r = g('nvR');
 if (show && !l) {
  d.insertAdjacentHTML('beforeend', "<button id='nvL' class='nv-b' type='button' aria-label='Previous Pop'>\u2039</button><button id='nvR' class='nv-b' type='button' aria-label='Next Pop'>\u203a</button>");
  l = g('nvL'); r = g('nvR');
 }
 if (!l) return;
 l.hidden = !show;
 r.hidden = !show;
 if (show) {
  const a = ids(), i = a.indexOf(cur);
  l.disabled = i <= 0;
  r.disabled = i < 0 || i >= a.length - 1;
 }
}
let raf = 0;
const sched = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(sync); };
const d0 = g('dlg');
if (d0) new MutationObserver(sched).observe(d0, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'open'] });
})();
