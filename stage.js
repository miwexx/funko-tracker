(() => {
const g = id => document.getElementById(id);
const BG = '#f2f2f5';
const st = document.createElement('style');
st.textContent = `
.stg{position:relative;border-radius:26px;overflow:hidden;background:${BG};margin-bottom:12px;box-shadow:0 10px 30px rgba(0,0,0,.4)}
.stg-track{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}
.stg-track::-webkit-scrollbar{display:none}
.stg-slide{flex:none;width:100%;height:300px;scroll-snap-align:center;display:flex;align-items:center;justify-content:center;background:${BG};isolation:isolate;position:relative}
.stg-slide::after{content:'';position:absolute;bottom:12px;left:50%;width:58%;height:18px;transform:translateX(-50%);background:radial-gradient(ellipse at center,rgba(0,0,0,.22),transparent 70%);z-index:0}
.stg-slide img{position:relative;z-index:1;max-width:86%;max-height:90%;object-fit:contain;border-radius:12px}
.stg-slide img.blend{mix-blend-mode:multiply}
.stg-slide img.png{filter:drop-shadow(0 14px 16px rgba(0,0,0,.35));border-radius:0}
.stg-slide .sc-ph-circle{position:relative;z-index:1}
.stg-ter{height:96px;position:relative;clip-path:ellipse(82% 100% at 50% 100%);background:radial-gradient(120% 60% at 30% 0%,rgba(255,255,255,.10),transparent 60%),repeating-linear-gradient(168deg,rgba(255,255,255,.05) 0 2px,transparent 2px 11px),linear-gradient(180deg,#38383e,#1a1a1d)}
.stg-ar{position:absolute;top:150px;transform:translateY(-50%);width:40px;height:40px;border-radius:50%;border:1px solid #b9b9c0;background:rgba(255,255,255,.65);color:#222;font-size:20px;line-height:36px;padding:0;text-align:center;z-index:3}
.stg-ar[data-d='l']{left:10px}
.stg-ar[data-d='r']{right:10px}
.stg-dots{position:absolute;left:50%;bottom:20px;transform:translateX(-50%);display:flex;gap:9px;background:rgba(0,0,0,.55);padding:7px 12px;border-radius:99px;z-index:3}
.stg-dots i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.35)}
.stg-dots i.on{background:#fff}
.stg-panel{background:#1c1c1e;border:1px solid rgba(255,255,255,.07);border-radius:26px;padding:4px 18px 12px;margin-bottom:12px}
.stg-panel .sc-hero{padding:16px 0 4px}
.stg-panel .sc-section-title{display:flex;align-items:center;gap:12px;font-size:16px;font-weight:600;letter-spacing:0;text-transform:none;color:#8e8e93;margin:18px 0 4px;cursor:pointer}
.stg-panel .sc-section-title::before,.stg-panel .sc-section-title::after{content:'';flex:1;height:1px;background:rgba(255,255,255,.18)}
.stg-chev{font-size:14px;transition:transform .15s;display:inline-block}
.sc-section-title.shut .stg-chev{transform:rotate(180deg)}
.stg-panel .sc-table{background:none;border:0;border-radius:0;padding:0;margin:0 0 6px}
.stg-panel .sc-row{border-bottom:0;padding:11px 0}
.stg-panel .sc-lbl{color:#fff;font-size:15px;font-weight:600;letter-spacing:.3px}
.stg-panel .sc-val{color:#c7c7cc;font-size:17px;font-weight:600}
.stg-panel .sc-val.pos{color:var(--ok)}
.stg-panel .sc-val.neg{color:var(--bad)}
`;
document.head.appendChild(st);

const slidesOf = it => { const a = []; if (it.photo) a.push(it.photo); (Array.isArray(it.photos) ? it.photos : []).forEach(p => a.push(p)); return a; };

function stage(it) {
 const list = slidesOf(it);
 const body = list.length
  ? list.map(p => `<div class='stg-slide'><img class='${isPng(p) ? 'png' : 'blend'}' src='${p}' alt=''></div>`).join('')
  : `<div class='stg-slide'><div class='sc-ph-circle' style='background:${color(it.theme)}'>${esc((it.name || '?').trim().charAt(0).toUpperCase())}</div></div>`;
 const many = list.length > 1;
 return `<div class='stg'><div class='stg-track'>${body}</div>${many ? `<button type='button' class='stg-ar' data-d='l' aria-label='Previous'>\u2039</button><button type='button' class='stg-ar' data-d='r' aria-label='Next'>\u203a</button>` : ''}<div class='stg-ter'></div>${many ? `<div class='stg-dots'>${list.map((_, i) => `<i class='${i ? '' : 'on'}'></i>`).join('')}</div>` : ''}</div>`;
}

function wire(root) {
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
}

function transform(src) {
 const v = g('x_sc_view');
 if (!v || v.dataset.stg) return;
 const real = (src && src.id && items.find(i => i.id === src.id)) || src;
 if (!real) return;
 const wrap = v.querySelector('.sc-wrap'), hero = v.querySelector('.sc-hero');
 if (!wrap || !hero) return;
 const old = hero.querySelector('.sc-img-box,.gl-wrap');
 if (old) old.remove();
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
 wire(wrap);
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
