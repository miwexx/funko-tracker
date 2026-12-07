(() => {
const g = id => document.getElementById(id);
const KEY = 'funko_cut';
const isOn = () => localStorage.getItem(KEY) === '1';

const st = document.createElement('style');
st.textContent = `
.item{background:var(--card);border:1px solid var(--line);box-shadow:none}
`;
document.head.appendChild(st);

const cache = new Map();

function cut(src) {
 if (cache.has(src)) return cache.get(src);
 const p = new Promise(ok => {
  const im = new Image();
  im.onload = () => {
   try {
    const k = Math.min(1, 520 / Math.max(im.width, im.height));
    const w = Math.max(2, Math.round(im.width * k)), h = Math.max(2, Math.round(im.height * k));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(im, 0, 0, w, h);
    const data = x.getImageData(0, 0, w, h), d = data.data;
    const isBg = q => { const r = d[q], gg = d[q + 1], b = d[q + 2]; return r >= 238 && gg >= 238 && b >= 238 && Math.max(r, gg, b) - Math.min(r, gg, b) <= 16; };
    let edge = 0, white = 0;
    for (let i = 0; i < w; i++) for (const j of [0, h - 1]) { edge++; if (isBg((j * w + i) * 4)) white++; }
    for (let j = 0; j < h; j++) for (const i of [0, w - 1]) { edge++; if (isBg((j * w + i) * 4)) white++; }
    if (white / edge < 0.9) { ok(null); return; }
    const bg = new Uint8Array(w * h), stack = [];
    const push = (i, j) => { const q = j * w + i; if (!bg[q] && isBg(q * 4)) { bg[q] = 1; stack.push(q); } };
    for (let i = 0; i < w; i++) { push(i, 0); push(i, h - 1); }
    for (let j = 0; j < h; j++) { push(0, j); push(w - 1, j); }
    while (stack.length) {
     const q = stack.pop(), i = q % w, j = (q - i) / w;
     if (i > 0) push(i - 1, j);
     if (i < w - 1) push(i + 1, j);
     if (j > 0) push(i, j - 1);
     if (j < h - 1) push(i, j + 1);
    }
    let removed = 0;
    for (let q = 0; q < w * h; q++) if (bg[q]) removed++;
    const frac = removed / (w * h);
    if (frac < 0.05 || frac > 0.75) { ok(null); return; }
    let minX = w, minY = h, maxX = -1, maxY = -1;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
     const q = j * w + i, p4 = q * 4;
     if (bg[q]) { d[p4 + 3] = 0; continue; }
     const near = (i > 0 && bg[q - 1]) || (i < w - 1 && bg[q + 1]) || (j > 0 && bg[q - w]) || (j < h - 1 && bg[q + w]);
     if (near) { const m = Math.min(d[p4], d[p4 + 1], d[p4 + 2]); if (m > 200) d[p4 + 3] = Math.round(255 * (1 - Math.min(1, (m - 200) / 55))); }
     if (d[p4 + 3] > 20) { if (i < minX) minX = i; if (i > maxX) maxX = i; if (j < minY) minY = j; if (j > maxY) maxY = j; }
    }
    if (maxX < 0) { ok(null); return; }
    x.putImageData(data, 0, 0);
    const pad = 6, sx = Math.max(0, minX - pad), sy = Math.max(0, minY - pad);
    const sw = Math.min(w, maxX + pad + 1) - sx, sh = Math.min(h, maxY + pad + 1) - sy;
    const o = document.createElement('canvas');
    o.width = sw; o.height = sh;
    o.getContext('2d').drawImage(c, sx, sy, sw, sh, 0, 0, sw, sh);
    ok(o.toDataURL('image/png'));
   } catch (e) { ok(null); }
  };
  im.onerror = () => ok(null);
  im.src = src;
 });
 cache.set(src, p);
 return p;
}

function scan() {
 if (!isOn()) return;
 document.querySelectorAll('#dlg .sc-img-box img.jpg, #dlg .gl-slide img.jpg').forEach(img => {
  if (img.dataset.cut) return;
  img.dataset.cut = '1';
  const src = img.getAttribute('src');
  if (!src || !/^data:/.test(src)) return;
  cut(src).then(u => {
   if (u && img.isConnected) { img.src = u; img.classList.remove('jpg'); }
  });
 });
}
let t = 0;
new MutationObserver(() => { clearTimeout(t); t = setTimeout(scan, 30); }).observe(document.body, { childList: true, subtree: true });

function label() { return 'Transparent Photos On Details Page: ' + (isOn() ? 'On' : 'Off'); }
function addCard() {
 const pad = document.querySelector('#settings .pad');
 if (!pad || g('cutCard')) return;
 pad.insertAdjacentHTML('beforeend', "<div class='card' id='cutCard'><b>Photo Look (Experimental)</b><div class='note' style='margin:6px 0'>Tries to hide the white background around a Pop's photo on its details page. It can wrongly erase white parts of a box, so it is off by default. It only changes how the photo is shown, never your saved photos.</div><button type='button' class='btn sec full' id='cutBtn'></button></div>");
 const b = g('cutBtn');
 b.textContent = label();
 b.addEventListener('click', () => {
  localStorage.setItem(KEY, isOn() ? '0' : '1');
  b.textContent = label();
  const n = g('cutNote');
  if (n) n.remove();
  b.insertAdjacentHTML('afterend', "<div id='cutNote' class='note' style='margin-top:8px'>Close the app fully and reopen it to see the change.</div>");
 });
}
addCard();
const gear = g('gear');
if (gear) gear.addEventListener('click', () => setTimeout(addCard, 50));
})();
