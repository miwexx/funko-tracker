(()=>{
const TW_VER='2026-12-06.8';
const AWAY_MS=5*60*1000;
const g=id=>document.getElementById(id);
let hiddenAt=0,lastY=0;
const anyOpen=()=>document.querySelector('dialog[open]');
window.addEventListener('scroll',()=>{if(!anyOpen())lastY=window.scrollY},{passive:true});
document.addEventListener('close',()=>{
 if(anyOpen())return;
 const y=lastY;
 [0,60,250].forEach(ms=>setTimeout(()=>{if(!anyOpen())window.scrollTo(0,y)},ms));
},true);
function goHome(){
 lastY=0;
 document.querySelectorAll('dialog[open]:not(#login)').forEach(d=>{try{d.close()}catch(e){}});
 const a=document.activeElement;if(a&&a.blur)a.blur();
 window.scrollTo(0,0);
}
document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState==='hidden'){hiddenAt=Date.now();return}
 if(hiddenAt&&Date.now()-hiddenAt>=AWAY_MS)goHome();
 hiddenAt=0;
});

try{cutCanvas=function(){return null}}catch(e){}

const st=document.createElement('style');
st.textContent=`
dialog{height:100vh;height:100dvh}
.sheet{overscroll-behavior:contain;touch-action:pan-y}
input,textarea,select{touch-action:manipulation}
.bar .icon{flex:none}
.filters select{min-width:0}

/* Prevent iOS date input overflow and fix alignment */
.card{overflow:hidden}
input[type="date"]{-webkit-appearance:none;appearance:none;min-width:0;max-width:100%;box-sizing:border-box}

/* Title Case / Capitalized formatting */
label{text-transform:capitalize}
.sh b{text-transform:capitalize}
h1,h2,h3,.card b{text-transform:capitalize}

/* Showcase view styles */
.sc-wrap{animation:scFade .18s ease-out}
@keyframes scFade{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.sc-hero{display:flex;flex-direction:column;align-items:center;padding:14px 10px 18px;text-align:center}
.sc-img-box{width:220px;height:220px;display:flex;align-items:center;justify-content:center;margin-bottom:14px}
.sc-img-box img{max-width:100%;max-height:100%;object-fit:contain;filter:drop-shadow(0 14px 20px #000c)}
.sc-img-box img.jpg{border-radius:22px;background:#fff;filter:none;box-shadow:0 10px 28px #000a}
.sc-ph-circle{width:150px;height:150px;border-radius:36px;display:flex;align-items:center;justify-content:center;font-size:52px;font-weight:800;color:#fff;box-shadow:0 12px 30px #0008}
.sc-title{font-size:24px;font-weight:800;line-height:1.2;margin:0 0 6px;color:#fff}
.sc-sub{font-size:14px;color:var(--mut);margin:0 0 12px}

/* Vertically centered Est. Value pill */
.sc-price-pill{display:inline-flex;align-items:center;justify-content:center;gap:8px;background:rgba(255,183,3,.14);border:1px solid rgba(255,183,3,.35);padding:6px 20px;border-radius:999px;margin-top:2px;line-height:1}
.sc-price-lbl{font-size:11px;font-weight:700;color:var(--mut);text-transform:uppercase;letter-spacing:.6px;display:inline-block;transform:translateY(1px)}
.sc-price-val{font-size:22px;font-weight:800;color:var(--ac);display:inline-block;line-height:1}

.sc-section-title{font-size:12px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:var(--mut);margin:18px 4px 8px}
.sc-table{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:4px 16px;margin-bottom:14px}
.sc-row{display:flex;justify-content:space-between;align-items:center;padding:11px 0;border-bottom:1px solid rgba(255,255,255,.07);font-size:14px}
.sc-row:last-child{border-bottom:0}
.sc-lbl{color:var(--mut);font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:.4px}
.sc-val{font-weight:700;text-align:right;max-width:65%;word-break:break-word}
.sc-val.pos{color:var(--ok)}
.sc-val.neg{color:var(--bad)}

.sc-actions{display:flex;flex-direction:column;gap:10px;margin:22px 0 10px}
.sc-btn-edit{background:linear-gradient(135deg,var(--ac),var(--ac2));color:#1a1100;border:0;border-radius:14px;padding:14px;font-weight:800;font-size:16px;cursor:pointer;width:100%;box-shadow:0 6px 20px #ffb70333}
`;
document.head.appendChild(st);

const hideUpd=()=>{document.querySelectorAll('#settings .card').forEach(c=>{if(/check for update|app version|version\s*\d{4}-/i.test(c.textContent))c.style.display='none'})};
hideUpd();
new MutationObserver(hideUpd).observe(document.body,{childList:true,subtree:true});

/* Capitalize static headers and labels across the app */
function fixCaps(){
 const map={'funko name':'Funko Name','notes':'Notes','theme':'Theme','type':'Type','collection':'Collection','number':'Number','value ($)':'Value ($)'};
 document.querySelectorAll('label').forEach(l=>{
  const t=l.childNodes[0];
  if(t&&t.nodeType===3){
   const s=t.textContent.trim().toLowerCase();
   if(map[s])t.textContent=map[s];
  }
 });
}
new MutationObserver(fixCaps).observe(document.body,{childList:true,subtree:true});

/* ---------- Data Helpers ---------- */
const num=v=>{const n=parseFloat(String(v==null?'':v).replace(/[$,\s]/g,''));return isNaN(n)?'':n};
let cur={id:null};

/* ---------- Extra Collection Fields Decorator (Edit Mode) ---------- */
function decorateEdit(src,forceNew){
 const d=g('dlg'),first=d&&d.querySelector('.pad .card');
 if(!first||g('xcard'))return;
 const real=(src&&src.id&&items.find(i=>i.id===src.id))||src||{};
 const x=forceNew?{}:real;
 cur={id:(src&&!forceNew)?src.id:null};
 const co=['','Mint in box','Good box','Damaged box','Out of box'];
 first.insertAdjacentHTML('afterend',`<div class='card' id='xcard'><b>Collection Details</b>
  <label>Status<select id='x_status'><option value='own'>Owned</option><option value='want'>Wanted (Wishlist)</option></select></label>
  <div class='row'><label>Price Paid ($)<input id='x_paid' inputmode='decimal'></label><label>Date Bought<input id='x_bought' type='date'></label></div>
  <div class='row'><label>Bought At<input id='x_store' autocomplete='off'></label><label>Condition<select id='x_cond'>${co.map(c=>`<option value='${c}'>${c||'Not Set'}</option>`).join('')}</select></label></div>
  <label>Barcode (Optional)<input id='x_upc' inputmode='numeric' autocomplete='off'></label>
  <div id='x_gain' class='note' style='margin-top:6px'></div></div>`);
 g('x_status').value=x.status==='want'?'want':'own';
 g('x_paid').value=x.paid==null?'':x.paid;
 g('x_bought').value=x.bought||'';
 g('x_store').value=x.store||'';
 g('x_cond').value=co.includes(x.cond)?x.cond:'';
 g('x_upc').value=x.upc||'';

 const gainFn=()=>{
  const e=g('x_gain');if(!e)return;
  const v=num(g('f_value')&&g('f_value').value),p=num(g('x_paid')&&g('x_paid').value);
  if(v===''||p===''||g('x_status').value==='want'){e.textContent='';return}
  const d=v-p;
  e.textContent=(d>=0?'Up ':'Down ')+money(Math.abs(d))+' compared with what you paid ('+money(p)+')';
 };
 g('xcard').addEventListener('input',gainFn);
 if(g('f_value'))g('f_value').addEventListener('input',gainFn);
 gainFn();
}

/* ---------- Showcase View Builder ---------- */
function buildShowcase(it){
 const real=(it&&it.id&&items.find(i=>i.id===it.id))||it||{};
 const ph=real.photo?`<div class='sc-img-box'><img class='${isPng(real.photo)?'':'jpg'}' src='${real.photo}'></div>`:
  `<div class='sc-img-box'><div class='sc-ph-circle' style='background:${color(real.theme)}'>${esc((real.name||'?').trim().charAt(0).toUpperCase())}</div></div>`;

 const valNum=parseFloat(real.value)||0;
 const paidNum=parseFloat(real.paid)||0;
 const hasPaid=real.paid!==''&&real.paid!=null&&!isNaN(paidNum);
 const diff=valNum-paidNum;
 const isWant=real.status==='want';

 let retHtml='—';
 if(isWant)retHtml="<span style='color:var(--mut)'>Wishlist</span>";
 else if(hasPaid){
  const sign=diff>=0?'+':'-';
  const cls=diff>=0?'pos':'neg';
  retHtml=`<span class='${cls}'>${sign}${money(Math.abs(diff))}</span>`;
 }

 return `<div class='sc-wrap'>
  <div class='sc-hero'>
   ${ph}
   <h2 class='sc-title'>${esc(real.name||'(No Name)')}</h2>
   <div class='sc-sub'>${real.number?'#'+esc(real.number)+' · ':''}${esc(real.collection||'Funko Pop')}</div>
   <div class='sc-price-pill'>
    <span class='sc-price-lbl'>EST. VALUE</span>
    <span class='sc-price-val'>${money(real.value)}</span>
   </div>
  </div>

  <div class='sc-section-title'>General Info</div>
  <div class='sc-table'>
   <div class='sc-row'><span class='sc-lbl'>Item</span><span class='sc-val'>${esc(real.name||'—')}</span></div>
   <div class='sc-row'><span class='sc-lbl'>Ref #</span><span class='sc-val'>${real.number?'#'+esc(real.number):'—'}</span></div>
   <div class='sc-row'><span class='sc-lbl'>Series</span><span class='sc-val'>${esc(real.collection||'—')}</span></div>
   <div class='sc-row'><span class='sc-lbl'>Theme</span><span class='sc-val'>${esc(real.theme||'—')}</span></div>
   <div class='sc-row'><span class='sc-lbl'>Variant / Type</span><span class='sc-val'>${isChase(real)?`<span class='tag chase'>CHASE</span>`:(real.type&&real.type!=='COMMON'?`<span class='tag'>${esc(real.type)}</span>`:'Common')}</span></div>
   ${real.notes?`<div class='sc-row'><span class='sc-lbl'>Notes</span><span class='sc-val'>${esc(real.notes)}</span></div>`:''}
  </div>

  <div class='sc-section-title'>Acquisition Details</div>
  <div class='sc-table'>
   <div class='sc-row'><span class='sc-lbl'>Status</span><span class='sc-val'>${isWant?`<span class='tag' style='background:#7c3aed;color:#fff'>WANTED</span>`:`Owned`}</span></div>
   <div class='sc-row'><span class='sc-lbl'>Purchase Price</span><span class='sc-val'>${hasPaid?money(real.paid):'—'}</span></div>
   <div class='sc-row'><span class='sc-lbl'>Purchase Date</span><span class='sc-val'>${esc(real.bought||'—')}</span></div>
   <div class='sc-row'><span class='sc-lbl'>Bought At</span><span class='sc-val'>${esc(real.store||'—')}</span></div>
   <div class='sc-row'><span class='sc-lbl'>Condition</span><span class='sc-val'>${esc(real.cond||'—')}</span></div>
   <div class='sc-row'><span class='sc-lbl'>Return / Profit</span><span class='sc-val'>${retHtml}</span></div>
   ${real.upc?`<div class='sc-row'><span class='sc-lbl'>Barcode</span><span class='sc-val' style='font-family:monospace;font-size:12px'>${esc(real.upc)}</span></div>`:''}
  </div>

  <div class='sc-actions'>
   <button type='button' class='sc-btn-edit' id='scEditBtn'>Edit Details</button>
   <button type='button' class='btn sec full' id='scEbayBtn'>🔎 Check eBay Sold Listings</button>
  </div>
 </div>`;
}

function installShowcase(it){
 const d=g('dlg');
 if(!d)return;
 const pad=d.querySelector('.pad'),sh=d.querySelector('.sh');
 if(!pad||!sh)return;
 const sv=g('sv');
 if(sv)sv.style.display='none';

 // Header Edit button
 let edTop=g('x_top_edit');
 if(!edTop){
  sv.insertAdjacentHTML('beforebegin',"<button class='save' id='x_top_edit' type='button'>Edit</button>");
  edTop=g('x_top_edit');
 }
 const titleEl=sh.querySelector('b');
 if(titleEl)titleEl.textContent='Pop Details';

 // Wrap original editor content inside a hidden container
 let formWrap=d.querySelector('#x_form_wrap');
 if(!formWrap){
  formWrap=document.createElement('div');
  formWrap.id='x_form_wrap';
  while(pad.firstChild)formWrap.appendChild(pad.firstChild);
  pad.appendChild(formWrap);
 }
 formWrap.style.display='none';

 // Insert showcase card
 let scEl=d.querySelector('#x_sc_view');
 if(scEl)scEl.remove();
 scEl=document.createElement('div');
 scEl.id='x_sc_view';
 scEl.innerHTML=buildShowcase(it);
 pad.insertBefore(scEl,formWrap);

 const openEdit=()=>{
  scEl.style.display='none';
  formWrap.style.display='';
  if(edTop)edTop.style.display='none';
  if(sv)sv.style.display='';
  if(titleEl)titleEl.textContent='Edit Pop';
 };
 edTop.onclick=openEdit;
 const scB=scEl.querySelector('#scEditBtn');
 if(scB)scB.onclick=openEdit;

 const ebB=scEl.querySelector('#scEbayBtn');
 if(ebB)ebB.onclick=()=>window.open(ebayUrl(it),'_blank');
}

try{
 const origOpen=openEditor;
 openEditor=function(src,forceNew){
  origOpen(src,forceNew);
  try{decorateEdit(src,forceNew)}catch(e){}
  try{
   let draft=null;try{draft=sessionStorage.getItem('funko_draft')}catch(e){}
   if(src&&!forceNew&&!draft){
    installShowcase(src);
   }
  }catch(e){}
 };
}catch(e){}

/* ---------- Save Collection Details on Save ---------- */
function applyExtras(p){
 const d=g('dlg');
 if(d&&d.open&&cur.id===p.id)return;
 const it=p.id?items.find(i=>i.id===p.id):(items.length>p.len?items[items.length-1]:null);
 if(!it)return;
 const cmp=k=>k==='status'?(it.status||'own'):(it[k]==null?'':it[k]);
 if(Object.keys(p.f).every(k=>cmp(k)===p.f[k]))return;
 Object.assign(it,p.f);
 it.updated=Date.now();
 save();markDirty(it.id,'u');
 cloudPush([it]).catch(()=>{});
 render();
}
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('#sv,#svn');
 if(!b||!g('x_status'))return;
 const p={id:cur.id,len:items.length,f:{status:g('x_status').value,paid:num(g('x_paid').value),bought:g('x_bought').value,store:g('x_store').value.trim(),cond:g('x_cond').value,upc:g('x_upc').value.replace(/\\s/g,'')}};
 setTimeout(()=>applyExtras(p),80);
},true);

/* ---------- Wishlist Filters & Badges ---------- */
const flt=document.querySelector('.filters');
if(flt&&!g('x_fstat')){
 flt.insertAdjacentHTML('beforeend',"<select id='x_fstat'><option value=''>All Status</option><option value='own'>Owned</option><option value='want'>Wishlist</option></select>");
 g('x_fstat').onchange=()=>decorList();
}
function decorList(){
 const sf=g('x_fstat')?g('x_fstat').value:'';
 const mp=new Map(items.map(i=>[i.id,i]));
 document.querySelectorAll('#list .item').forEach(el=>{
  const it=mp.get(el.dataset.id),w=!!it&&it.status==='want';
  el.style.opacity=w?'.78':'';
  const ch=el.querySelector('.chips');
  if(ch&&w&&!ch.querySelector('.xw'))ch.insertAdjacentHTML('afterbegin',"<span class='tag xw' style='background:#7c3aed;color:#fff'>WISH</span>");
  el.style.display=((sf==='own'&&w)||(sf==='want'&&!w))?'none':'';
 });
}
let fixing=false;
function fixStats(){
 if(fixing)return;
 const owned=items.filter(i=>i.status!=='want'),wants=items.length-owned.length;
 if(!wants)return;
 fixing=true;
 const tv=owned.reduce((t,i)=>t+val(i),0),ph=owned.filter(i=>i.photo).length;
 g('stats').innerHTML="<div><b>"+owned.length+"</b>Pops</div><div><b>"+money(tv)+"</b>Total Value</div><div><b>"+money(owned.length?tv/owned.length:0)+"</b>Average</div>";
 g('sub').textContent=owned.length+' Pops · '+wants+' Wanted · '+ph+' With Photos';
 setTimeout(()=>{fixing=false},0);
}
if(g('list'))new MutationObserver(decorList).observe(g('list'),{childList:true});
if(g('stats'))new MutationObserver(()=>setTimeout(()=>{fixStats();decorList()},0)).observe(g('stats'),{childList:true});

/* ---------- CSV Export Extension ---------- */
const _csv=(typeof exportCSV==='function');
if(_csv){try{exportCSV=function(){
 const rows=[['THEME','COLLECTION','FUNKO NAME','NUMBER','TYPE','VALUE','NOTES','STATUS','PRICE PAID','DATE BOUGHT','BOUGHT AT','CONDITION','BARCODE'],
  ...items.map(i=>[i.theme,i.collection,i.name,i.number,i.type,i.value,i.notes,i.status==='want'?'Wanted':'Owned',i.paid,i.bought,i.store,i.cond,i.upc])];
 download('funko-collection.csv','\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n'),'text/csv');
}}catch(e){}}
{const eb=g('expCsv');if(eb)eb.onclick=()=>exportCSV()}

/* ---------- Auto Updater Watcher ---------- */
try{checkUpdate=async function(){
 try{
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),6000);
  const [a,t]=await Promise.all([fetch('app.js?nc='+Date.now(),{cache:'no-store',signal:ctl.signal}),fetch('tweaks.js?nc='+Date.now(),{cache:'no-store',signal:ctl.signal})]);
  clearTimeout(tm);
  if(!a.ok||!t.ok)return 'err';
  const am=(await a.text()).match(/const APP_VER='([^']+)'/),tw=(await t.text()).match(/const TW_VER='([^']+)'/);
  if(am&&am[1]!==APP_VER){pendingVer=am[1];tryApply();return am[1]}
  if(tw&&tw[1]!==TW_VER){pendingVer=tw[1];tryApply();return tw[1]}
  return null;
 }catch(e){return 'err'}
}}catch(e){}
})();
