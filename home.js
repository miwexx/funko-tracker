(()=>{
const $$=id=>document.getElementById(id);
const st=document.createElement('style');
st.textContent=`
#stats{display:none!important}
.filters #x_fstat{display:none}
#home{padding:4px 14px 6px}
.hm-hero{background:linear-gradient(135deg,#3b2a8f,#1d1650 70%);border:1px solid rgba(255,255,255,.12);border-radius:24px;padding:18px 18px 14px;box-shadow:0 10px 30px #0006}
.hm-lbl{font-size:11px;font-weight:700;letter-spacing:.7px;text-transform:uppercase;color:var(--mut)}
.hm-big{font-size:36px;font-weight:800;color:#fff;line-height:1.1;margin:4px 0 10px}
.hm-stats{display:flex;gap:8px}
.hm-stat{flex:1;background:rgba(0,0,0,.25);border-radius:14px;padding:9px 10px;min-width:0}
.hm-stat b{display:block;font-size:16px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hm-stat span{font-size:10px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:var(--mut)}
.hm-stat b.pos{color:var(--ok)}.hm-stat b.neg{color:var(--bad)}
.hm-sec{font-size:12px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:var(--mut);margin:16px 4px 8px}
.hm-act{display:flex;gap:10px}
.hm-act button{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;padding:12px 4px;border-radius:18px;border:1px solid var(--line);background:var(--card);color:#fff;font-weight:700;font-size:12px}
.hm-act button i{font-style:normal;font-size:22px;line-height:1}
.hm-act button.pri{background:linear-gradient(135deg,var(--ac),var(--ac2));color:#1a1100;border:0}
.hm-rec{display:flex;gap:10px;overflow-x:auto;padding:2px 2px 8px;-webkit-overflow-scrolling:touch;scrollbar-width:none}
.hm-rec::-webkit-scrollbar{display:none}
.hm-rc{flex:none;width:92px;text-align:center;background:none;border:0;color:#fff;padding:0}
.hm-rc .im{width:92px;height:92px;border-radius:18px;background:var(--card);border:1px solid var(--line);display:flex;align-items:center;justify-content:center;overflow:hidden;font-size:30px;font-weight:800}
.hm-rc .im img{width:100%;height:100%;object-fit:contain}
.hm-rc .im img.jpg{object-fit:cover}
.hm-rc .nm{font-size:11px;font-weight:600;margin-top:5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hm-tabs{display:flex;background:rgba(0,0,0,.3);border-radius:14px;padding:4px;margin:16px 0 4px}
.hm-tabs button{flex:1;border:0;background:none;padding:10px 6px;border-radius:11px;font-weight:700;color:var(--mut);font-size:14px}
.hm-tabs button.on{background:linear-gradient(135deg,var(--ac),var(--ac2));color:#1a1100}
`;
document.head.appendChild(st);

const top=document.querySelector('header.top'),bar=document.querySelector('.bar');
if(!top||!bar)return;
const home=document.createElement('section');
home.id='home';
home.innerHTML=`<div class='hm-hero'><div class='hm-lbl'>Total Value</div><div class='hm-big' id='hmTotal'>$0.00</div>
<div class='hm-stats'><div class='hm-stat'><b id='hmOwned'>0</b><span>Owned</span></div><div class='hm-stat'><b id='hmWant'>0</b><span>Wishlist</span></div><div class='hm-stat'><b id='hmGain'>—</b><span>Gain / Loss</span></div></div></div>
<div class='hm-sec'>My Collection</div>
<div class='hm-act'><button class='pri' id='hmAdd' type='button'><i>＋</i>Add New</button><button id='hmWish' type='button'><i>💜</i>Wishlist</button><button id='hmChk' type='button'><i>⚠️</i><span id='hmChkT'>Needs Check</span></button></div>
<div class='hm-sec' id='hmRecT'>Recently Added</div>
<div class='hm-rec' id='hmRec'></div>
<div class='hm-tabs'><button id='tbOwn' class='on' type='button'>My Collection</button><button id='tbWant' type='button'>Wishlist</button></div>`;
bar.parentNode.insertBefore(home,bar);

const money2=n=>'$'+Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const setTab=w=>{
 const s=$$('x_fstat');
 if(s){s.value=w?'want':'own';s.dispatchEvent(new Event('change'))}
 $$('tbOwn').classList.toggle('on',!w);$$('tbWant').classList.toggle('on',w);
};
function openPop(id){
 const it=items.find(i=>i.id===id);if(!it)return;
 openEditor(it);openSheet($$('dlg'));
}
function update(){
 const owned=items.filter(i=>i.status!=='want'),want=items.length-owned.length;
 const tv=owned.reduce((t,i)=>t+val(i),0);
 $$('hmTotal').textContent=money2(tv);
 $$('hmOwned').textContent=owned.length;
 $$('hmWant').textContent=want;
 let gain=0,n=0;
 owned.forEach(i=>{const p=parseFloat(i.paid);if(!isNaN(p)&&i.paid!==''){gain+=val(i)-p;n++}});
 const g=$$('hmGain');g.className='';
 if(n){g.textContent=(gain>=0?'+':'-')+money2(Math.abs(gain));g.classList.add(gain>=0?'pos':'neg')}else g.textContent='—';
 const chk=items.filter(i=>i.review).length;
 $$('hmChkT').textContent=chk?'Needs Check ('+chk+')':'Needs Check';
 const rec=[...items].sort((a,b)=>(b.added||0)-(a.added||0)).slice(0,10);
 $$('hmRec').innerHTML=rec.map(i=>`<button class='hm-rc' type='button' data-id='${i.id}'><div class='im'>${i.photo?`<img class='${isPng(i.photo)?'':'jpg'}' src='${i.photo}'>`:esc((i.name||'?').trim().charAt(0).toUpperCase())}</div><div class='nm'>${esc(i.name)}</div></button>`).join('');
 $$('hmRecT').style.display=rec.length?'':'none';
 $$('tbOwn').textContent='My Collection ('+owned.length+')';
 $$('tbWant').textContent='Wishlist ('+want+')';
}
$$('hmAdd').onclick=()=>$$('add').click();
$$('hmWish').onclick=()=>{setTab(true);$$('tbWant').scrollIntoView({behavior:'smooth',block:'start'})};
$$('hmChk').onclick=()=>{setTab(false);const s=$$('sort');s.value='review';s.dispatchEvent(new Event('change'));$$('tbOwn').scrollIntoView({behavior:'smooth',block:'start'})};
$$('tbOwn').onclick=()=>setTab(false);
$$('tbWant').onclick=()=>setTab(true);
$$('hmRec').addEventListener('click',e=>{const b=e.target.closest('.hm-rc');if(b)openPop(b.dataset.id)});
let raf=0;
const sched=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{try{update()}catch(e){}})};
new MutationObserver(sched).observe($$('stats'),{childList:true,subtree:true});
sched();
})();
