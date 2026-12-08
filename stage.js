(() => {
const g = id => document.getElementById(id);
const st = document.createElement('style');
st.textContent = `
.stg{position:relative;height:430px;border-radius:30px;overflow:hidden;margin-bottom:12px;background:radial-gradient(120% 80% at 50% -10%,#5a43b8 0%,#2b1f66 38%,#130f33 72%,#0b0920 100%);border:1px solid rgba(255,183,3,.35);box-shadow:0 14px 40px rgba(0,0,0,.55),inset 0 0 0 1px rgba(255,255,255,.04)}
.stg::before{content:'';position:absolute;inset:0;background:linear-gradient(115deg,rgba(255,255,255,.10) 0%,rgba(255,255,255,0) 28%,rgba(255,255,255,0) 70%,rgba(255,255,255,.06) 100%);pointer-events:none;z-index:6}
.stg-lamp{position:absolute;top:0;left:50%;width:84px;height:8px;transform:translateX(-50%);border-radius:0 0 12px 12px;background:linear-gradient(#ffe9a8,#ffb703);box-shadow:0 0 24px 6px rgba(255,200,80,.6);z-index:1}
.stg-beam{position:absolute;top:0;left:50%;width:80%;height:78%;transform:translateX(-50%);background:linear-gradient(180deg,rgba(255,226,150,.36),rgba(255,226,150,0) 92%);clip-path:polygon(38% 0,62% 0,100% 100%,0 100%);filter:blur(6px);z-index:0}
.stg-dust{position:absolute;inset:0;z-index:0;background:radial-gradient(circle at 12% 24%,rgba(255,255,255,.55) 0 1px,transparent 2px),radial-gradient(circle at 84% 18%,rgba(255,255,255,.45) 0 1px,transparent 2px),radial-gradient(circle at 70% 52%,rgba(255,214,120,.6) 0 1.5px,transparent 3px),radial-gradient(circle at 22% 58%,rgba(255,214,120,.5) 0 1.5px,transparent 3px),radial-gradient(circle at 92% 66%,rgba(255,255,255,.4) 0 1px,transparent 2px),radial-gradient(circle at 40% 12%,rgba(255,255,255,.4) 0 1px,transparent 2px)}
.stg-track{position:absolute;left:0;right:0;top:0;height:340px;display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;z-index:3}
.stg-track::-webkit-scrollbar{display:none}
.stg-slide{flex:none;width:100%;height:100%;scroll-snap-align:center;display:flex;align-items:flex-end;justify-content:center;padding-bottom:34px;box-sizing:border-box}
.stg-slide img{max-width:78%;max-height:272px;object-fit:contain}
.stg-slide img.cut{filter:drop-shadow(0 16px 14px rgba(0,0,0,.55)) drop-shadow(0 0 22px rgba(255,214,120,.18))}
.stg-slide img.raw{border-radius:16px;background:#fff;box-shadow:0 12px 30px rgba(0,0,0,.6);max-height:250px}
.stg-slide .sc-ph-circle{margin-bottom:6px}
.stg-ped{position:absolute;left:50%;bottom:74px;transform:translateX(-50%);width:66%;max-width:340px;height:64px;z-index:2}
.stg-ped::before{content:'';position:absolute;left:0;right:0;top:15px;bottom:0;border-radius:0 0 50% 50% / 0 0 18px 18px;background:linear-gradient(90deg,#17133a,#4a3c95 48%,#17133a);box-shadow:0 14px 28px rgba(0,0,0,.5)}
.stg-ped::after{content:'';position:absolute;left:0;right:0;top:0;height:30px;border-radius:50%;background:radial-gradient(ellipse at 50% 40%,#6b5bc8,#2a2262 72%);border:2px solid rgba(255,183,3,.75);box-shadow:0 0 22px rgba(255,183,3,.45)}
.stg-ar{position:absolute;top:150px;transform:translateY(-50%);width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,183,3,.55);background:rgba(15,12,40,.62);color:#ffb703;font-size:22px;line-height:36px;padding:0;text-align:center;z-index:7;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.stg-ar[data-d='l']{left:10px}
.stg-ar[data-d='r']{right:10px}
.stg-dots{position:absolute;left:50%;top:16px;transform:translateX(-50%);display:flex;gap:8px;background:rgba(10,8,30,.55);padding:6px 11px;border-radius:99px;z-index:7}
.stg-dots i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.3)}
.stg-dots i.on{background:#ffb703;box-shadow:0 0 8px #ffb703}
.stg-plq{position:absolute;left:14px;right:14px;bottom:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;border-radius:18px;background:rgba(10,8,30,.62);border:1px solid rgba(255,183,3,.4);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);z-index:7}
.stg-plq .l{min-width:0}
.stg-plq .l b{display:block;font-size:17px;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.stg-plq .l span{display:block;font-size:12px;color:#b9b4e8;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.stg-plq .r{flex:none;text-align:right}
.stg-plq .r small{display:block;font-size:9px;font-weight:800;letter-spacing:1px;color:#b9b4e8}
.stg-plq .r b{display:block;font-size:21px;font-weight:800;color:#ffb703;line-height:1.1}
.stg-panel .sc-section-title{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:800;letter-spacing:1.4px;text-transform:uppercase;color:var(--ac);margin:18px 4px 8px;cursor:pointer}
.stg-panel .sc-section-title::before{content:'';width:8px;height:8px;border-radius:50%;background:var(--ac);box-shadow:0 0 10px var(--ac)}
.stg-chev{margin-left:auto;color:var(--mut);transition:transform .15s;display:inline-block}
.sc-section-title.shut .stg-chev{transform:rotate(180deg)}
.stg-panel .sc-table{display:grid;grid-template-columns:1fr 1fr;gap:8px;background:none!important;border:0!important;box-shadow:none!important;padding:0;margin:0 0 6px;border-radius:0}
.stg-panel .sc-table[hidden]{display:none}
.stg-panel .sc-row{flex-direction:column;align-items:flex-start;justify-content:flex-start;gap:4px;padding:11px 13px;border:1px solid rgba(255,255,255,.09)!important;border-radius:16px;background:linear-gradient(160deg,rgba(255,255,255,.08),rgba(255,255,255,.02))}
.stg-panel .sc-row:first-child,.stg-panel .sc-row:last-child:nth-child(odd){grid-column:1/-1}
.stg-panel .sc-lbl{font-size:10px;letter-spacing:.9px;color:var(--mut)}
.stg-panel .sc-val{max-width:100%;text-align:left;font-size:16px;color:#fff}
.stg-panel .sc-val.pos{color:var(--ok)}
.stg-panel .sc-val.neg{color:var(--bad)}
`;
document.head.appendChild(st);

const slidesOf = it => { const a = []; if (it.photo) a.push(it.photo); (Array.isArray(it.photos) ? it.photos : []).forEach(p => a.push(p)); return a; };
const V = () => window.VCut;

function slide(p) {
 const c = V() ? V().cutFor(p) : null;
 return `<div class='stg-slide'>${c ? `<img class='cut' src='${c}' alt=''>` : `<img class='raw' src='${p}' data-src='1' alt=''>`}</div>`;
}
function stage(it) {
 const list = slidesOf(it);
 const body = list.length ? list.map(slide).join('') : `<div class='stg-slide'><div class='sc-ph-circle' style='background:${color(it.theme)}'>${esc((it.name || '?').trim().charAt(0).toUpperCase())}</div></div>`;
 const many = list.length > 1;
 const sub = (it.number ? '#' + esc(it.number) + ' \u00b7 ' : '') + esc(it.collection || 'Funko Pop');
 return `<div class='stg'><div class='stg-beam'></div><div class='stg-dust'></div><div class='stg-lamp'></div><div class='stg-ped'></div><div class='stg-track'>${body}</div>${many ? `<button type='button' class='stg-ar' data-d='l' aria-label='Previous'>\u2039</button><button type='button' class='stg-ar' data-d='r' aria-label='Next'>\u203a</button><div class='stg-dots'>${list.map((_, i) => `<i class='${i ? '' : 'on'}'></i>`).join('')}</div>` : ''}<div class='stg-plq'><div class='l'><b>${esc(it.name || '(No Name)')}</b><span>${sub}</span></div><div class='r'><small>EST. VALUE</small><b>${money(it.value)}</b></div></div></div>`;
}

function wire(root, list) {
 const tr = root.querySelector('.stg-track');
 if (!tr) return;
 const dots = root.querySelectorAll('.stg-dots i');
 tr.addEventListener('scroll', () => {
  const k = Math.round(tr.scrollLeft / Math.max(1, tr.clientWidth));
  dots.forEach((d, i) => d.classList.toggle('on', i === k));
 }, { passive: true });
 root.querySelectorAll('.stg-ar').forEach(b => b.addEventListener('click', () => {
  tr.scrollBy({ left: (b.dataset.d === 'l' ? -1 : 1) * tr.clientWidth, behavior: 'smooth' });
 }));
 if (V()) {
  const imgs = root.querySelectorAll('img.raw');
  imgs.forEach((im, n) => {
   const p = list[Array.prototype.indexOf.call(root.querySelectorAll('.stg-slide'), im.parentNode)];
   if (!p) return;
   V().ensure(p).then(() => {
    const c = V().cutFor(p);
    if (c && im.isConnected) { im.src = c; im.className = 'cut'; }
   });
  });
 }
}

function transform(src) {
 const v = g('x_sc_view');
 if (!v || v.dataset.stg) return;
 const real = (src && src.id && items.find(i => i.id === src.id)) || src;
 if (!real) return;
 const wrap = v.querySelector('.sc-wrap'), hero = v.querySelector('.sc-hero');
 if (!wrap || !hero) return;
 hero.remove();
 const acts = wrap.querySelector('.sc-actions');
 const panel = document.createElement('div');
 panel.className = 'stg-panel';
 while (wrap.firstChild && wrap.firstChild !== acts) panel.appendChild(wrap.firstChild);
 if (acts) wrap.insertBefore(panel, acts); else wrap.appendChild(panel);
 wrap.insertAdjacentHTML('afterbegin', stage(real));
 panel.querySelectorAll('.sc-section-title').forEach(t => {
  t.insertAdjacentHTML('beforeend', "<span class='stg-chev'>\u2303</span>");
  t.addEventListener('click', () => {
   const tb = t.nextElementSibling;
   if (tb && tb.classList.contains('sc-table')) { tb.hidden = !tb.hidden; t.classList.toggle('shut', tb.hidden); }
  });
 });
 wire(wrap, slidesOf(real));
 v.dataset.stg = '1';
}

try {
 const prev = openEditor;
 openEditor = function (src, forceNew) {
  const r = prev.apply(this, arguments);
  try { if (src && !forceNew) transform(src); } catch (e) {}
  return r;
 };
} catch (e) {}
})();
