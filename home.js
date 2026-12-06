(()=>{
const $$=id=>document.getElementById(id);
const st=document.createElement('style');
st.textContent=`
#stats{display:none!important}
#add{display:none!important}
.filters #x_fstat{display:none}
#home{padding:4px 14px 6px}
#home button{-webkit-tap-highlight-color:transparent;outline:none}
.hm-hero{background:var(--card);border:1px solid var(--line);border-radius:24px;padding:18px 18px 14px}
.hm-lbl{font-size:11px;font-weight:700;letter-spacing:.7px;text-transform:uppercase;color:var(--mut)}
.hm-big{font-size:36px;font-weight:800;color:#fff;line-height:1.1;margin:4px 0 10px}
.hm-stats{display:flex;gap:8px}
.hm-stat{flex:1;background:rgba(0,0,0,.25);border-radius:14px;padding:9px 10px;min-width:0}
.hm-stat b{display:block;font-size:16px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hm-stat span{font-size:10px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:var(--mut)}
.hm-stat b.pos{color:var(--ok)}.hm-stat b.neg{color:var(--bad)}
.hm-sec{font-size:12px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:var(--mut);margin:16px 4px 8px}
.hm-act{display:flex;gap:8px}
.hm-act button{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:3px;padding:11px 2px;border-radius:18px;border:1px solid var(--line);background:var(--card);color:#fff;font-weight:700;font-size:11px;line-height:1.15;text-align:center}
.hm-act button i{font-style:normal;font-size:21px;line-height:1}
.hm-act button small{font-size:10px;font-weight:600;color:var(--mut)}
.hm-act button.on{background:linear-gradient(135deg,var(--ac),var(--ac2));color:#1a1100;border-color:transparent}
.hm-act button.on small{color:#1a1100}
.hm-view{display:none;align-items:center;justify-content:space-between;gap:10px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 12px;margin-top:12px;font-size:13px;font-weight:700}
.hm-view.show{display:flex}
.hm-view button{border:0;background:none;color:var(--ac);font-weight:800;font-size:13px;padding:6px 4px;white-space:nowrap}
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

const bar=document.querySelector('.bar');
if(!bar)return;
const home=document.createElement('section');
home.id='home';
home.innerHTML=`<div class='hm-hero'><div class='hm-lbl'>Total Value</div><div class='hm-big' id='hmTotal'>$0.00</div>
<div class='hm-stats'><div class='hm-stat'><b id='hmOwned'>0</b><span>Owned</span></div><div class='hm-stat'><b id='hmWant'>0</b><span>Wishlist</span></div><div class='hm-stat'><b id='hmGain'>—</b><span>Gain / Loss</span></div></div></div>
<div class='hm-sec'>My Collection</div>
<div class='hm-act'>
<button id='hmAdd' type='button'><i>＋</i>Add New</button>
<button id='hmOwn' class='on' type='button'><i>📦</i>Collection<small id='hmNOwn'>0</small></button>
<button id='hmWish' type='button'><i>💜</i>Wishlist<small id='hmNWish'>0</small></button>
<button id='hmChk' type='button'><i>⚠️</i>Needs Check<small id='hmNChk'>0</small></button>
</div>
<div class='hm-view' id='hmView'><span id='hmViewT'></span><button id='hmBack' type='button'>← My Collection</button></div>
<div class='hm-sec' id='hmRecT'>Recently Added</div>
<div class='hm-rec' id='hmRec'></div>`;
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
function applyView(){
 const s=$$('x_fstat');
 if(s){s.value=view==='want'?'want':(view==='own'?'own':'');s.dispatchEvent(new Event('change'))}
 $$('hmOwn').classList.toggle('on',view==='own');
 $$('hmWish').classList.toggle('on',view==='want');
 $$('hmChk').classList.toggle('on',view==='check');
 const chk=items.filter(i=>i.review).length;
 const v=$$('hmView');
 v.classList.toggle('show',view!=='own');
 $$('hmViewT').textContent=view==='want'?'Showing Wishlist':(chk?'Showing Needs Check ('+chk+')':'Nothing needs checking');
 filterCheck();
}
function go(v,scroll){
 view=v;applyView();
 if(scroll)$$('hmView').scrollIntoView({behavior:'smooth',block:'start'});
}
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
 $$('hmNOwn').textContent=owned.length;
 $$('hmNWish').textContent=want;
 $$('hmNChk').textContent=chk;
 const rec=[...items].sort((a,b)=>(b.added||0)-(a.added||0)).slice(0,10);
 $$('hmRec').innerHTML=rec.map(i=>`<button class='hm-rc' type='button' data-id='${i.id}'><div class='im'>${i.photo?`<img class='${isPng(i.photo)?'':'jpg'}' src='${i.photo}'>`:esc((i.name||'?').trim().charAt(0).toUpperCase())}</div><div class='nm'>${esc(i.name)}</div></button>`).join('');
 $$('hmRecT').style.display=rec.length?'':'none';
 if(view==='check'){
  $$('hmViewT').textContent=chk?'Showing Needs Check ('+chk+')':'Nothing needs checking';
 }
}
$$('hmAdd').onclick=()=>$$('add').click();
$$('hmOwn').onclick=()=>go('own',false);
$$('hmWish').onclick=()=>go('want',true);
$$('hmChk').onclick=()=>go('check',true);
$$('hmBack').onclick=()=>{go('own',false);window.scrollTo({top:0,behavior:'smooth'})};
$$('hmRec').addEventListener('click',e=>{const b=e.target.closest('.hm-rc');if(b)openPop(b.dataset.id)});
let raf=0;
const sched=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{try{update()}catch(e){}})};
new MutationObserver(sched).observe($$('stats'),{childList:true,subtree:true});
if($$('list'))new MutationObserver(()=>setTimeout(filterCheck,0)).observe($$('list'),{childList:true});
sched();
setTimeout(applyView,0);
})();
