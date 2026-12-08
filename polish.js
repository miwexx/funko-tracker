(() => {
const g = id => document.getElementById(id);
const st = document.createElement('style');
st.textContent = `
.hm-sec{margin:10px 4px 6px}
.hm-act{gap:7px}
.hm-act button{min-height:54px;padding:5px 2px;gap:2px;border-radius:16px;font-size:10.5px}
.hm-act button i{font-size:17px;height:18px}
.hm-act button small{font-size:9.5px}
.hm-plus{width:16px;height:16px}
.hm-rec{gap:8px;padding:2px 2px 6px}
.hm-rc{width:72px}
.hm-rc .im{width:72px;height:72px;border-radius:14px;font-size:24px}
.hm-rc .nm{font-size:10px;margin-top:4px}
`;
document.head.appendChild(st);

function closeAll() {
 document.querySelectorAll('#stWrap .st-sec.open').forEach(x => x.classList.remove('open'));
 ['stEmailForm', 'stPwForm'].forEach(id => { const f = g(id); if (f) f.hidden = true; });
 ['stNewEmail', 'stEmailPw', 'stPwOld', 'stPwNew', 'stPwNew2'].forEach(id => { const i = g(id); if (i) i.value = ''; });
 const m = g('stAcctMsg');
 if (m) m.textContent = '';
 const s = g('settings');
 if (s) { const sh = s.querySelector('.sheet'); if (sh) sh.scrollTop = 0; const p = s.querySelector('.pad'); if (p) p.scrollTop = 0; }
}
const sd = g('settings');
if (sd) {
 sd.addEventListener('close', closeAll);
 new MutationObserver(() => { if (sd.open) closeAll(); }).observe(sd, { attributes: true, attributeFilter: ['open'] });
}
})();
