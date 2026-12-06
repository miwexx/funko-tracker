(()=>{
const TW_VER='2026-12-06.5';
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
st.textContent='dialog{height:100vh;height:100dvh}.sheet{overscroll-behavior:contain;touch-action:pan-y}input,textarea,select{touch-action:manipulation}.bar .icon{flex:none}.filters select{min-width:0}';
document.head.appendChild(st);
const isField=el=>el&&/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
let y0=0;
document.addEventListener('touchstart',e=>{y0=e.touches[0].clientY},{passive:true});
document.addEventListener('touchmove',e=>{
 const a=document.activeElement;
 if(isField(a)&&Math.abs(e.touches[0].clientY-y0)>12)a.blur();
},{passive:true});

const hideUpd=()=>{document.querySelectorAll('#settings .card').forEach(c=>{if(/check for update|app version|version\s*\d{4}-/i.test(c.textContent))c.style.display='none'})};
hideUpd();
new MutationObserver(hideUpd).observe(document.body,{childList:true,subtree:true});

/* ---------- Wishlist, purchase details, barcode ---------- */
const num=v=>{const n=parseFloat(String(v==null?'':v).replace(/[$,\s]/g,''));return isNaN(n)?'':n};
const normU=s=>String(s||'').replace(/\D/g,'').replace(/^0+/,'');
let cur={id:null};

function gainText(){
 const e=g('x_gain');if(!e)return;
 const v=num(g('f_value')&&g('f_value').value),p=num(g('x_paid')&&g('x_paid').value);
 if(v===''||p===''||g('x_status').value==='want'){e.textContent='';return}
 const d=v-p;
 e.textContent=(d>=0?'Up ':'Down ')+money(Math.abs(d))+' compared with what you paid ('+money(p)+')';
}

function loadZX(){
 return window.ZXing?Promise.resolve():new Promise((ok,no)=>{
  const s=document.createElement('script');
  s.src='https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';
  s.onload=ok;s.onerror=()=>no(new Error('Could not load the barcode reader. Check your connection.'));
  document.head.appendChild(s);
 });
}

function scanBarcode(){
 return new Promise(resolve=>{
  const dlg=document.createElement('dialog');
  dlg.id='xscan';
  dlg.innerHTML="<div style='height:100%;display:flex;flex-direction:column;background:#000'><div style='padding:calc(env(safe-area-inset-top) + 12px) 14px;display:flex;justify-content:space-between;align-items:center'><b>Scan a barcode</b><button class='btn sec' type='button' id='xs_x'>Cancel</button></div><video id='xs_v' playsinline muted autoplay style='flex:1;width:100%;min-height:0;object-fit:cover'></video><div id='xs_m' class='note' style='padding:14px;text-align:center'>Point the camera at the barcode on the box.</div></div>";
  document.body.appendChild(dlg);
  dlg.showModal();
  const v=dlg.querySelector('#xs_v'),msg=dlg.querySelector('#xs_m');
  let stream=null,stopped=false,timer=null,reader=null;
  const done=code=>{
   if(stopped)return;stopped=true;
   clearInterval(timer);
   try{if(reader)reader.reset()}catch(e){}
   if(stream)stream.getTracks().forEach(t=>t.stop());
   try{dlg.close()}catch(e){}
   dlg.remove();
   resolve(code||null);
  };
  dlg.querySelector('#xs_x').onclick=()=>done(null);
  dlg.addEventListener('cancel',()=>done(null));
  (async()=>{
   try{
    if('BarcodeDetector' in window){
     stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
     v.srcObject=stream;await v.play();
     const det=new BarcodeDetector({formats:['upc_a','upc_e','ean_13','ean_8']});
     timer=setInterval(async()=>{try{const r=await det.detect(v);if(r.length)done(r[0].rawValue)}catch(e){}},300);
    }else{
     await loadZX();
     const H=new Map();
     H.set(ZXing.DecodeHintType.POSSIBLE_FORMATS,[ZXing.BarcodeFormat.UPC_A,ZXing.BarcodeFormat.UPC_E,ZXing.BarcodeFormat.EAN_13,ZXing.BarcodeFormat.EAN_8]);
     H.set(ZXing.DecodeHintType.TRY_HARDER,true);
     reader=new ZXing.BrowserMultiFormatReader(H,300);
     await reader.decodeFromConstraints({video:{facingMode:{ideal:'environment'}},audio:false},v,res=>{if(res)done(res.getText())});
    }
   }catch(e){msg.textContent='Could not start the camera: '+(e&&e.message?e.message:e)+'. Allow camera access in Settings, or type the number instead.'}
  })();
 });
}

async function lookupUPC(code){
 try{
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),7000);
  const r=await fetch('https://api.upcitemdb.com/prod/trial/lookup?upc='+encodeURIComponent(code),{signal:ctl.signal});
  clearTimeout(tm);
  if(!r.ok)return null;
  const j=await r.json(),it=j.items&&j.items[0];
  return it&&it.title?String(it.title):null;
 }catch(e){return null}
}
const cleanTitle=t=>String(t).replace(/^funko\s+(pop!?\s*)?/i,'').replace(/\b(vinyl figure|action figure|bobble-?head)\b/ig,'').replace(/\s+/g,' ').replace(/[\s,:-]+$/,'').trim();

async function fillScan(code){
 const m=g('x_msg');
 g('x_upc').value=code;
 const dup=items.find(i=>i.id!==cur.id&&i.upc&&normU(i.upc)===normU(code));
 if(dup){m.textContent='You already have this barcode: '+dup.name+(dup.number?' #'+dup.number:'')+'.';return}
 m.textContent='Looking it up…';
 const t=await lookupUPC(code);
 if(!g('x_msg'))return;
 if(!t){m.textContent='Barcode saved. No name found online, so type the name yourself.';return}
 const n=g('f_name');
 if(n&&!n.value.trim()){n.value=cleanTitle(t);n.dispatchEvent(new Event('input',{bubbles:true}));m.textContent='Found: '+t+'. Check the name before saving.'}
 else m.textContent='Barcode saved. Online match: '+t;
}

function decorate(src,forceNew){
 const d=g('dlg'),first=d&&d.querySelector('.pad .card');
 if(!first||g('xcard'))return;
 const real=(src&&src.id&&items.find(i=>i.id===src.id))||src||{};
 const x=forceNew?{}:real;
 cur={id:(src&&!forceNew)?src.id:null};
 const co=['','Mint in box','Good box','Damaged box','Out of box'];
 first.insertAdjacentHTML('afterend',"<div class='card' id='xcard'><b>Collection details</b>"
  +"<label>Status<select id='x_status'><option value='own'>Owned</option><option value='want'>Wanted (wishlist)</option></select></label>"
  +"<div class='row'><label>Price paid ($)<input id='x_paid' inputmode='decimal'></label><label>Date bought<input id='x_bought' type='date'></label></div>"
  +"<div class='row'><label>Bought at<input id='x_store' autocomplete='off'></label><label>Condition<select id='x_cond'>"+co.map(c=>"<option value='"+c+"'>"+(c||'Not set')+"</option>").join('')+"</select></label></div>"
  +"<label>Barcode (UPC)<input id='x_upc' inputmode='numeric' autocomplete='off'></label>"
  +"<button class='btn sec full' id='x_scan' type='button'>📷 Scan barcode</button>"
  +"<div id='x_msg' class='note' style='margin-top:6px'></div><div id='x_gain' class='note' style='margin-top:4px'></div></div>");
 g('x_status').value=x.status==='want'?'want':'own';
 g('x_paid').value=x.paid==null?'':x.paid;
 g('x_bought').value=x.bought||'';
 g('x_store').value=x.store||'';
 g('x_cond').value=co.includes(x.cond)?x.cond:'';
 g('x_upc').value=x.upc||'';
 g('xcard').addEventListener('input',gainText);
 if(g('f_value'))g('f_value').addEventListener('input',gainText);
 g('x_scan').onclick=async()=>{const c=await scanBarcode();if(c)fillScan(c)};
 gainText();
}

try{
 const origOpen=openEditor;
 openEditor=function(src,forceNew){
  origOpen(src,forceNew);
  try{decorate(src,forceNew)}catch(e){}
 };
}catch(e){}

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
 const p={id:cur.id,len:items.length,f:{status:g('x_status').value,paid:num(g('x_paid').value),bought:g('x_bought').value,store:g('x_store').value.trim(),cond:g('x_cond').value,upc:g('x_upc').value.replace(/\s/g,'')}};
 setTimeout(()=>applyExtras(p),80);
},true);

const flt=document.querySelector('.filters');
if(flt){
 flt.insertAdjacentHTML('beforeend',"<select id='x_fstat'><option value=''>All status</option><option value='own'>Owned</option><option value='want'>Wishlist</option></select>");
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
 g('stats').innerHTML="<div><b>"+owned.length+"</b>Pops</div><div><b>"+money(tv)+"</b>Total value</div><div><b>"+money(owned.length?tv/owned.length:0)+"</b>Average</div>";
 g('sub').textContent=owned.length+' Pops · '+wants+' wanted · '+ph+' with photos';
 setTimeout(()=>{fixing=false},0);
}
if(g('list'))new MutationObserver(decorList).observe(g('list'),{childList:true});
if(g('stats'))new MutationObserver(()=>setTimeout(()=>{fixStats();decorList()},0)).observe(g('stats'),{childList:true});

const bar=document.querySelector('.bar');
if(bar){
 bar.insertAdjacentHTML('beforeend',"<button id='xScanMain' class='icon' type='button' aria-label='Scan barcode'>📷</button>");
 g('xScanMain').onclick=async()=>{
  const code=await scanBarcode();
  if(!code)return;
  const hit=items.find(i=>i.upc&&normU(i.upc)===normU(code));
  if(hit){openEditor(hit);return}
  openEditor(null,true);
  setTimeout(()=>{if(g('x_upc'))fillScan(code)},50);
 };
}

const _csv=(typeof exportCSV==='function');
if(_csv){try{exportCSV=function(){
 const rows=[['THEME','COLLECTION','FUNKO NAME','NUMBER','TYPE','VALUE','NOTES','STATUS','PRICE PAID','DATE BOUGHT','BOUGHT AT','CONDITION','BARCODE'],
  ...items.map(i=>[i.theme,i.collection,i.name,i.number,i.type,i.value,i.notes,i.status==='want'?'Wanted':'Owned',i.paid,i.bought,i.store,i.cond,i.upc])];
 download('funko-collection.csv','\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n'),'text/csv');
}}catch(e){}}

{const eb=g('expCsv');if(eb)eb.onclick=()=>exportCSV()}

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
