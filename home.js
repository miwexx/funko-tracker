(()=>{
const $$=id=>document.getElementById(id);
const st=document.createElement('style');
st.textContent=`
body{background:var(--bg)!important}
#stats{display:none!important}
#add{display:none!important}
#sub{display:none!important}
.top{padding-bottom:8px}
.filters #x_fstat{display:none}
#gear,#infoBtn{display:flex;align-items:center;justify-content:center;padding:0;line-height:1}
#gear svg{width:22px;height:22px;display:block}
#home{padding:0 14px 4px}
#home button{-webkit-tap-highlight-color:transparent;outline:none}

/* Shared gold gradient look */
.hm-hero,.item,.card,.sc-table,.hm-act button:not(.on){background:linear-gradient(135deg,rgba(255,183,3,.13),rgba(255,255,255,.04) 58%);border:1px solid rgba(255,183,3,.22)}
.item,.card,.sc-table{box-shadow:0 6px 18px rgba(0,0,0,.18)}

.hm-hero{display:flex;align-items:center;gap:12px;border-radius:20px;padding:11px 14px;box-shadow:0 8px 24px rgba(0,0,0,.25);border-color:rgba(255,183,3,.3)}
.hm-main{flex:1;min-width:0}
.hm-lbl{font-size:10px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--mut)}
.hm-big{font-size:clamp(23px,7.2vw,31px);font-weight:800;color:#fff;line-height:1.1;margin:3px 0 0;white-space:nowrap;letter-spacing:-.5px}
.hm-side{flex:none;width:96px;display:flex;flex-direction:column;gap:6px}
.hm-stat{background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:5px 10px;min-width:0}
.hm-stat b{display:block;font-size:17px;line-height:1.1;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hm-stat span{display:block;margin-top:1px;font-size:9px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:var(--ac)}
.hm-sec{font-size:12px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:var(--mut);margin:13px 4px 7px}
.hm-act{display:flex;gap:8px}
.hm-act button{flex:1;min-width:0;min-height:70px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:7px 2px;border-radius:18px;border:1px solid var(--line);background:var(--card);color:#fff;font-weight:700;font-size:11px;line-height:1.15;text-align:center}
.hm-act button i{font-style:normal;font-size:20px;line-height:1;height:22px;display:flex;align-items:center;justify-content:center}
.hm-act button small{font-size:10px;font-weight:600;color:var(--mut)}
.hm-act button.on{background:linear-gradient(135deg,var(--ac),var(--ac2));color:#1a1100;border-color:transparent}
.hm-act button.on small{color:#1a1100}
.hm-plus{display:block;width:20px;height:20px;border-radius:2px;background:linear-gradient(currentColor,currentColor) center/100% 3px no-repeat,linear-gradient(currentColor,currentColor) center/3px 100% no-repeat}
.hm-empty{display:none;text-align:center;color:var(--mut);padding:36px 20px 8px;font-size:15px;font-weight:600}
.hm-wadd{display:none;width:100%;margin-top:12px;padding:13px;border:0;border-radius:14px;background:linear-gradient(135deg,var(--ac),var(--ac2));color:#1a1100;font-weight:800;font-size:15px;align-items:center;justify-content:center;gap:8px}
.hm-rec{display:flex;gap:10px;overflow-x:auto;padding:2px 2px 8px;-webkit-overflow-scrolling:touch;scrollbar-width:none}
.hm-rec::-webkit-scrollbar{display:none}
.hm-rc{flex:none;width:92px;text-align:center;background:none;border:0;color:#fff;padding:0}
.hm-rc .im{width:92px;height:92px;border-radius:18px;background:var(--card);border:1px solid var(--line);display:flex;align-items:center;justify-content:center;overflow:hidden;font-size:30px;font-weight:800}
.hm-rc .im img{width:100%;height:100%;object-fit:contain}
.hm-rc .im img.jpg{object-fit:cover}
.hm-rc .nm{font-size:11px;font-weight:600;margin-top:5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hm-why{font-size:11px;font-weight:700;color:#ffb703;margin-top:3px}
`;
document.head.appendChild(st);

const gear=$$('gear');
if(gear)gear.innerHTML="<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><circle cx='12' cy='12' r='3'/><path d='M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z'/></svg>";

const oldStats=$$('stats');
if(oldStats){const ns=oldStats.cloneNode(false);oldStats.replaceWith(ns)}

const bar=document.querySelector('.bar');
if(!bar)return;
const home=document.createElement('section');
home.id='home';
home.innerHTML=`<div class='hm-hero'><div class='hm-main'><div class='hm-lbl'>Total Value</div><div class='hm-big' id='hmTotal'>$0.00</div></div>
<div class='hm-side'><div class='hm-stat'><b id='hmOwned'>0</b><span>Owned</span></div><div class='hm-stat'><b id='hmWant'>0</b><span>Wishlist</span></div></div></div>
<div class='hm-sec'>My Collection</div>
<div class='hm-act'>
<button id='hmAdd' type='button'><i><b class='hm-plus'></b></i>Add New</button>
<button id='hmOwn' class='on' type='button'><i>📦</i>Collection<small id='hmNOwn'>0</small></button>
<button id='hmWish' type='button'><i>💜</i>Wishlist<small id='hmNWish'>0</small></button>
<button id='hmChk' type='button' style='display:none'><i>⚠️</i>Needs Check<small id='hmNChk'>0</small></button>
</div>
<div class='hm-empty' id='hmEmpty'></div>
<button id='hmWAdd' class='hm-wadd' type='button'><b class='hm-plus' style='width:16px;height:16px'></b>Add to Wishlist</button>
<div id='hmRecSec'><div class='hm-sec'>Recently Added</div>
<div class='hm-rec' id='hmRec'></div></div>`;
bar.parentNode.insertBefore(home,bar);

const money2=n=>'$'+Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
let view='own';
const why=i=>{
 const m=[];
 if(!i.name||i.name==='(no name)')m.push('name');
 if(!i.number)m.push('number');
 if(i.value===''||i.value==null)m.push('value');
 return m.length?'Missing: '+m.join(', '):'Flagged for review';
};
function counts(){
 const own=items.filter(i=>i.status!=='want').length;
 return {own:own,want:items.length-own,chk:items.filter(i=>i.review).length,total:items.length};
}
function filterCheck(){
 const map=new Map(items.map(i=>[i.id,i]));
 document.querySelectorAll('#list .item').forEach(el=>{
  const it=map.get(el.dataset.id);
  if(view==='check'&&!(it&&it.review))el.style.display='none';
  if(it&&it.review&&!el.querySelector('.hm-why')){
   const m=el.querySelector('.m');
   if(m)m.insertAdjacentHTML('beforeend',"<div class='hm-why'>"+esc(why(it))+"</div>");
  }
 });
}
function refresh(){
 $$('hmWAdd').style.display=view==='want'?'flex':'none';
 const c=counts();
 if(view==='check'&&c.chk===0)view='own';
 $$('hmWAdd').style.display=view==='want'?'flex':'none';
 const s=$$('x_fstat');
 const want=view==='want'?'want':(view==='own'?'own':'');
 if(s&&s.value!==want){s.value=want;s.dispatchEvent(new Event('change'))}
 $$('hmOwn').classList.toggle('on',view==='own');
 $$('hmWish').classList.toggle('on',view==='want');
 $$('hmChk').classList.toggle('on',view==='check');
 $$('hmChk').style.display=c.chk?'':'none';
 const empty=view==='want'&&c.want===0;
 const hideTop=view!=='own';
 const e=$$('hmEmpty');
 e.style.display=empty?'block':'none';
 e.textContent=empty?'Nothing on your wishlist yet.':'';
 $$('hmRecSec').style.display=(view==='own'&&c.total>0)?'':'none';
 ['.bar','.filters','#flt'].forEach(sel=>{const el=document.querySelector(sel);if(el)el.style.display=hideTop?'none':''});
 const lst=$$('list');
 if(lst)lst.style.display=empty?'none':'';
 filterCheck();
}
function go(v){
 if(v!=='own'&&view==='own'){
  F.theme='';F.collection='';F.type='';
  const q=$$('q');if(q)q.value='';
  view=v;
  try{render()}catch(e){}
  refresh();
  return;
 }
 view=v;refresh();
}
function openPop(id){
 const it=items.find(i=>i.id===id);if(!it)return;
 openEditor(it);openSheet($$('dlg'));
}
function update(){
 const c=counts();
 const owned=items.filter(i=>i.status!=='want');
 const tv=owned.reduce((t,i)=>t+val(i),0);
 $$('hmTotal').textContent=money2(tv);
 $$('hmOwned').textContent=c.own;
 $$('hmWant').textContent=c.want;
 $$('hmNOwn').textContent=c.own;
 $$('hmNWish').textContent=c.want;
 $$('hmNChk').textContent=c.chk;
 const rec=[...items].sort((a,b)=>(b.added||0)-(a.added||0)).slice(0,10);
 $$('hmRec').innerHTML=rec.map(i=>`<button class='hm-rc' type='button' data-id='${i.id}'><div class='im'>${i.photo?`<img class='${isPng(i.photo)?'':'jpg'}' src='${i.photo}'>`:esc((i.name||'?').trim().charAt(0).toUpperCase())}</div><div class='nm'>${esc(i.name)}</div></button>`).join('');
 refresh();
}
$$('hmAdd').onclick=()=>$$('add').click();
$$('hmWAdd').onclick=()=>{
 $$('add').click();
 setTimeout(()=>{const s=$$('x_status');if(s){s.value='want';s.dispatchEvent(new Event('input',{bubbles:true}))}},60);
};
$$('hmOwn').onclick=()=>go('own');
$$('hmWish').onclick=()=>go('want');
$$('hmChk').onclick=()=>go('check');
$$('hmRec').addEventListener('click',e=>{const b=e.target.closest('.hm-rc');if(b)openPop(b.dataset.id)});
let raf=0;
const sched=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{try{update()}catch(e){}})};
new MutationObserver(sched).observe($$('stats'),{childList:true,subtree:true});
if($$('list'))new MutationObserver(()=>setTimeout(filterCheck,0)).observe($$('list'),{childList:true});
sched();
setTimeout(refresh,0);
})();
