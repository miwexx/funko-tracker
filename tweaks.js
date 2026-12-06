(()=>{
const TW_VER='2026-12-06.6';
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
st.textContent='dialog{height:100vh;height:100dvh}.sheet{overscroll-behavior:contain;touch-action:pan-y}input,textarea,select{touch-action:manipulation}.bar .icon{flex:none}.filters select{min-width:0}dialog input:disabled,dialog select:disabled,dialog textarea:disabled{opacity:1;-webkit-text-fill-color:#f4f4fa;color:#f4f4fa}';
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

/* ---------- Wishlist, purchase details ---------- */
const num=v=>{const n=parseFloat(String(v==null?'':v).replace(/[$,\s]/g,''));return isNaN(n)?'':n};
let cur={id:null};

function gainText(){
 const e=g('x_gain');if(!e)return;
 const v=num(g('f_value')&&g('f_value').value),p=num(g('x_paid')&&g('x_paid').value);
 if(v===''||p===''||g('x_status').value==='want'){e.textContent='';return}
 const d=v-p;
 e.textContent=(d>=0?'Up ':'Down ')+money(Math.abs(d))+' compared with what you paid ('+money(p)+')';
}

/* ---------- Identify a Pop from a photo of its front (Gemini) ---------- */
const GKEY='funko_gem',GMOD='funko_gem_model';
const MODELS=['gemini-3.8-flash','gemini-4-hydrogen','gemini-3.5-flash-lite'];
function pickPhoto(){
 return new Promise(res=>{
  const i=document.createElement('input');
  i.type='file';i.accept='image/*';i.setAttribute('capture','environment');i.style.display='none';
  i.onchange=()=>{const f=i.files[0];i.remove();res(f||null)};
  i.addEventListener('cancel',()=>{i.remove();res(null)});
  document.body.appendChild(i);i.click();
 });
}
async function shrink(file){
 const url=URL.createObjectURL(file);
 const img=await new Promise((ok,no)=>{const m=new Image();m.onload=()=>ok(m);m.onerror=()=>no(new Error('Could not read the photo.'));m.src=url});
 const k=Math.min(1,900/Math.max(img.width,img.height));
 const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
 c.getContext('2d').drawImage(img,0,0,c.width,c.height);
 URL.revokeObjectURL(url);
 return c.toDataURL('image/jpeg',.8).split(',')[1];
}
async function identify(file){
 let key=localStorage.getItem(GKEY);
 if(!key){
  key=(prompt('Paste your free Gemini API key. It is saved on this device only.')||'').trim();
  if(!key)throw new Error('No key entered.');
  localStorage.setItem(GKEY,key);
 }
 const b64=await shrink(file);
 const pref=localStorage.getItem(GMOD),list=pref?[pref,...MODELS.filter(m=>m!==pref)]:MODELS;
 const body={contents:[{parts:[{text:'This is a photo of a Funko Pop vinyl figure or its box. Identify it. Reply with JSON only: {"name":"character name as printed on the box","number":"box number if visible, else empty","collection":"franchise or series, for example Demon Slayer","theme":"one of ANIME, DISNEY, SANRIO, HEROES, MOVIES, SPORTS, OTHER"}. Use empty strings for unknown fields.'},{inline_data:{mime_type:'image/jpeg',data:b64}}]}],generationConfig:{responseMimeType:'application/json',temperature:0.1}};
 for(const m of list){
  const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+m+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify(body)});
  if(r.status===404)continue;
  if(r.status===429)throw new Error('Gemini free limit reached. Try again in a minute.');
  if(!r.ok){
   const t=await r.text();
   if(/API key/i.test(t)){localStorage.removeItem(GKEY);throw new Error('Gemini rejected the key. Tap the camera again to enter a new one.')}
   throw new Error('Gemini error '+r.status+'.');
  }
  const j=await r.json();
  const txt=((j.candidates&&j.candidates[0]&&j.candidates[0].content&&j.candidates[0].content.parts)||[]).map(p=>p.text||'').join('').replace(/```json|```/g,'').trim();
  localStorage.setItem(GMOD,m);
  try{const o=JSON.parse(txt);return {name:String(o.name||'').trim(),number:String(o.number||'').trim(),collection:String(o.collection||'').trim(),theme:String(o.theme||'').trim().toUpperCase()}}
  catch(e){throw new Error('Could not understand the answer. Try another photo.')}
 }
 throw new Error('No Gemini model was available. Tell your helper to update the model name.');
}
const tok=s=>String(s||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w.length>1);
function findMatches(r){
 const qt=tok(r.name),nn=String(r.number||'').replace(/\D/g,'');
 return items.map(i=>{
  const ts=tok(i.name),common=qt.filter(w=>ts.includes(w)).length;
  let sc=common/Math.max(qt.length,1);
  if(nn&&String(i.number||'').replace(/\D/g,'')===nn)sc+=0.6;
  return {i,sc};
 }).filter(x=>x.sc>=0.6).sort((a,b)=>b.sc-a.sc).map(x=>x.i);
}
function fillFields(r,onlyEmpty){
 const set=(id,v)=>{const e=g(id);if(e&&v&&(!onlyEmpty||!e.value.trim())){e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}};
 set('f_name',r.name);set('f_number',String(r.number||'').replace(/\D/g,''));set('f_collection',r.collection);set('f_theme',r.theme);
}
const say=t=>{const p=g('prog');if(p)p.textContent=t};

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
  +"<label>Barcode (optional)<input id='x_upc' inputmode='numeric' autocomplete='off'></label>"
  +"<div id='x_msg' class='note' style='margin-top:6px'></div><div id='x_gain' class='note' style='margin-top:4px'></div></div>");
 first.insertAdjacentHTML('beforebegin',"<button class='btn sec full' id='x_idf' type='button' style='margin:0 0 12px'>📷 Identify from a photo of the front</button>");
 g('x_status').value=x.status==='want'?'want':'own';
 g('x_paid').value=x.paid==null?'':x.paid;
 g('x_bought').value=x.bought||'';
 g('x_store').value=x.store||'';
 g('x_cond').value=co.includes(x.cond)?x.cond:'';
 g('x_upc').value=x.upc||'';
 g('xcard').addEventListener('input',gainText);
 if(g('f_value'))g('f_value').addEventListener('input',gainText);
 g('x_idf').onclick=async()=>{
  const m=g('x_msg');
  try{
   const f=await pickPhoto();if(!f)return;
   m.textContent='Identifying…';
   const r=await identify(f);
   if(!g('x_msg'))return;
   fillFields(r,true);
   m.textContent='Identified: '+(r.name||'unknown')+(r.number?' #'+r.number:'')+'. Empty fields were filled in. Check them before saving.';
  }catch(e){if(g('x_msg'))g('x_msg').textContent=e.message}
 };
 gainText();
}

/* ---------- View first, edit on demand ---------- */
function lock(){
 const d=g('dlg'),sv=g('sv');
 if(!d||!sv||g('x_edit'))return;
 const fields=[...d.querySelectorAll('.pad input:not([type=file]),.pad select,.pad textarea')];
 const hide=[g('pasteImg'),g('rmImg'),g('svn'),g('rm'),g('calc'),g('paste'),g('res'),g('x_idf'),g('ph')&&g('ph').parentElement].filter(Boolean);
 fields.forEach(f=>{f.disabled=true});
 hide.forEach(e=>{e.style.display='none'});
 sv.style.display='none';
 sv.insertAdjacentHTML('beforebegin',"<button class='save' id='x_edit' type='button'>Edit</button>");
 g('x_edit').onclick=()=>{
  fields.forEach(f=>{f.disabled=false});
  hide.forEach(e=>{e.style.display=''});
  sv.style.display='';
  g('x_edit').remove();
 };
}

try{
 const origOpen=openEditor;
 openEditor=function(src,forceNew){
  origOpen(src,forceNew);
  try{decorate(src,forceNew)}catch(e){}
  try{
   let draft=null;try{draft=sessionStorage.getItem('funko_draft')}catch(e){}
   if(src&&!forceNew&&!draft)lock();
  }catch(e){}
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

/* Camera button: photograph the front of a Pop and search for it */
const bar=document.querySelector('.bar');
if(bar){
 bar.insertAdjacentHTML('beforeend',"<button id='xScanMain' class='icon' type='button' aria-label='Search by photo'>📷</button>");
 g('xScanMain').onclick=async()=>{
  try{
   const f=await pickPhoto();if(!f)return;
   say('Identifying the Pop…');
   const r=await identify(f);
   if(!r.name){say('Could not tell what this is. Try a clearer photo of the front.');return}
   const ms=findMatches(r);
   if(ms.length){
    const q=g('q');q.value=ms[0].name;q.dispatchEvent(new Event('input',{bubbles:true}));
    say('Identified: '+r.name+(r.number?' #'+r.number:'')+'. You have '+ms.length+' possible match'+(ms.length>1?'es':'')+', searching for it now.');
    window.scrollTo(0,0);
   }else{
    say('Identified: '+r.name+(r.number?' #'+r.number:'')+'. Not in your collection.');
    if(confirm('This looks like "'+r.name+'"'+(r.number?' #'+r.number:'')+(r.collection?' ('+r.collection+')':'')+'. It is not in your collection. Add it?')){
     openEditor(null,true);
     setTimeout(()=>fillFields(r,false),60);
    }
   }
  }catch(e){say(e.message)}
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
