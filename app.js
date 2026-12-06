const $=s=>document.querySelector(s);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const RARITIES=['Common','Chase','Exclusive','Convention','Flocked','Glow','Metallic','Diamond','Chrome','Glitter','Funko Shop','Vaulted','Grail'];
const PROMPT='You identify Funko Pop vinyl figures from a photo of the figure and/or its box. Read the box text. Return ONLY JSON: {"name":"character name","number":"box number digits only","franchise":"movie/anime/show/series","line":"e.g. Animation, Movies, Marvel","rarity":"one of: '+RARITIES.join(', ')+'","variant":"details such as glow-in-the-dark sticker, Hot Topic exclusive, flocked, metallic, chase, or empty","confidence":"low|medium|high"}. Chase variants often have a different color/pose than the standard and a Chase sticker. Use empty string if unknown; never guess the number.';
const idb=new Promise((ok,no)=>{const r=indexedDB.open('funko',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const kvGet=async k=>{const db=await idb;return new Promise(ok=>{const q=db.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>ok(q.result)})};
const kvSet=async(k,v)=>{const db=await idb;return new Promise(ok=>{const t=db.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=ok})};
let items=[];
const save=()=>kvSet('items',items);
const cfg=()=>JSON.parse(localStorage.getItem('funko_cfg')||'{}');
const money=n=>n==null?'—':'$'+n.toFixed(2);
const median=a=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const blank=()=>({id:crypto.randomUUID(),name:'',number:'',franchise:'',rarity:'Common',variant:'',upc:'',paid:'',notes:'',comps:[],added:Date.now(),updated:Date.now()});

function stats(comps,n=10){
 const a=[...(comps||[])].sort((x,y)=>y.date-x.date).slice(0,n).map(c=>c.price);
 if(!a.length)return null;
 let b=[...a].sort((x,y)=>x-y);
 if(b.length>=6)b=b.slice(1,-1);
 return {avg:b.reduce((s,v)=>s+v,0)/b.length,med:median(a),n:a.length,min:Math.min(...a),max:Math.max(...a)};
}
const value=i=>{const s=stats(i.comps);return s?s.avg:null};

function parseSold(text){
 const lines=text.split(/\n+/).map(s=>s.trim()).filter(Boolean),out=[];
 let cur=null;
 for(const ln of lines){
  const m=ln.match(/^(?:Sold|Ended)\s+(?:on\s+)?([A-Z][a-z]{2,8}\.? \d{1,2}, \d{4})/i);
  if(m){if(cur&&cur.price)out.push(cur);cur={date:Date.parse(m[1])||Date.now(),price:null};continue}
  if(cur&&cur.price==null){
   const p=ln.match(/^\$\s?([\d,]+\.\d{2})\s*$/);
   if(p)cur.price=parseFloat(p[1].replace(/,/g,''));
  }
 }
 if(cur&&cur.price)out.push(cur);
 if(!out.length){
  for(const ln of lines){const p=ln.match(/^\$\s?([\d,]+\.\d{2})\s*$/);if(p)out.push({date:Date.now(),price:parseFloat(p[1].replace(/,/g,''))})}
 }
 return out;
}

function ebayUrl(i,byUpc){
 const base='https://www.ebay.com/sch/i.html?_nkw=';
 const tail='&LH_Sold=1&LH_Complete=1&_sop=13&_sacat=0';
 if(byUpc&&i.upc)return base+encodeURIComponent(i.upc)+tail;
 const chase=/chase/i.test(i.rarity||'')||/chase/i.test(i.variant||'');
 const parts=['funko pop',i.name,i.number?'#'+i.number:'',i.franchise||''];
 if(i.rarity&&!/common|chase/i.test(i.rarity))parts.push(i.rarity);
 if(i.variant)parts.push(i.variant);
 parts.push(chase?'chase':'-chase');
 parts.push('-lot -custom -bundle -protector');
 return base+encodeURIComponent(parts.filter(Boolean).join(' '))+tail+'&LH_ItemCondition=1000|3000';
}

function render(){
 const q=$('#q').value.toLowerCase(),s=$('#sort').value;
 let l=items.filter(i=>(i.name+i.franchise+i.number+i.rarity+(i.upc||'')).toLowerCase().includes(q));
 l.sort((a,b)=>s==='value'?(value(b)||0)-(value(a)||0):s==='added'?b.added-a.added:s==='review'?(!!b.review-!!a.review)||a.name.localeCompare(b.name):a.name.localeCompare(b.name));
 const tv=items.reduce((t,i)=>t+(value(i)||0),0),tp=items.reduce((t,i)=>t+(+i.paid||0),0);
 $('#sub').textContent=items.length?items.length+' Pops tracked':'Your collection';
 $('#stats').innerHTML=`<div><b>${items.length}</b>Pops</div><div><b>${money(tv)}</b>Est. value</div><div><b style="color:${tv>=tp?'var(--ok)':'var(--bad)'}">${tp?money(tv-tp):'—'}</b>Gain</div>`;
 $('#list').innerHTML=l.map(i=>`<div class="item" data-id="${i.id}">${i.photo?`<img src="${i.photo}">`:'<div class="ph"></div>'}<div class="m"><div class="t">${esc(i.name)}</div><div class="s">${i.number?'#'+esc(i.number)+' · ':''}${esc(i.franchise)}</div><div class="chips">${i.review?'<span class="tag rev">REVIEW</span>':''}${/chase/i.test(i.rarity)?'<span class="tag chase">CHASE</span>':(i.rarity&&i.rarity!=='Common'?`<span class="tag">${esc(i.rarity)}</span>`:'')}${i.variant?`<span class="tag">${esc(i.variant)}</span>`:''}</div></div><div class="val">${money(value(i))}<div class="s">${i.paid?'paid '+money(+i.paid):''}</div></div></div>`).join('')||'<div class="empty">No Pops yet.<br>Tap ＋ to add one, or Bulk to import many photos.</div>';
}

function shrink(file,max=900){return new Promise((r,x)=>{const img=new Image();img.onload=()=>{const k=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=img.width*k;c.height=img.height*k;c.getContext('2d').drawImage(img,0,0,c.width,c.height);r(c.toDataURL('image/jpeg',.85))};img.onerror=()=>x(new Error('Could not read image'));img.src=URL.createObjectURL(file)})}
function thumb(d){return new Promise(r=>{const img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=c.height=240;const k=Math.max(240/img.width,240/img.height);c.getContext('2d').drawImage(img,(240-img.width*k)/2,(240-img.height*k)/2,img.width*k,img.height*k);r(c.toDataURL('image/jpeg',.72))};img.src=d})}

async function identify(dataUrl){
 const c=cfg(),prov=c.provider||'gemini';
 if(prov==='gemini'){
  if(!c.gkey)throw new Error('Add your free Gemini API key in Settings (gear).');
  const body={contents:[{parts:[{text:PROMPT},{inline_data:{mime_type:'image/jpeg',data:dataUrl.split(',')[1]}}]}],generationConfig:{responseMimeType:'application/json',temperature:0}};
  const url=`https://generativelanguage.googleapis.com/v1beta/models/${c.gmodel||'gemini-flash-latest'}:generateContent?key=${encodeURIComponent(c.gkey)}`;
  for(let t=0;t<3;t++){
   const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
   if(r.status===429&&t<2){await sleep(8000);continue}
   if(!r.ok)throw new Error('Gemini error '+r.status+': '+(await r.text()).slice(0,200));
   const j=await r.json();
   const txt=(j.candidates?.[0]?.content?.parts||[]).map(p=>p.text||'').join('');
   return JSON.parse(txt.replace(/^\s*```(?:json)?|```\s*$/g,'').trim());
  }
  throw new Error('Gemini is rate limiting. Wait a minute and retry.');
 }
 if(!c.key)throw new Error('Add your OpenAI API key in Settings (gear).');
 const r=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+c.key},body:JSON.stringify({model:c.model||'gpt-4o-mini',response_format:{type:'json_object'},messages:[{role:'user',content:[{type:'text',text:PROMPT},{type:'image_url',image_url:{url:dataUrl}}]}]})});
 if(!r.ok)throw new Error('AI error '+r.status+': '+(await r.text()).slice(0,200));
 return JSON.parse((await r.json()).choices[0].message.content);
}
function apply(it,r){
 it.name=r.name||it.name;it.number=r.number||it.number;it.franchise=r.franchise||it.franchise;
 if(RARITIES.includes(r.rarity))it.rarity=r.rarity;it.variant=r.variant||it.variant;
}
const aiReady=()=>{const c=cfg();return (c.provider||'gemini')==='gemini'?!!c.gkey:!!c.key};

let fb=null;
const parseFb=t=>{const o={};String(t||'').replace(/["']?(\w+)["']?\s*:\s*["']([^"']+)["']/g,(m,k,v)=>{o[k]=v});return o};
const cloudOn=()=>{const c=cfg();return !!(c.fbconf&&c.email&&c.pass)};
async function fbInit(){
 if(fb)return fb;
 const c=cfg(),B='https://www.gstatic.com/firebasejs/10.14.1/';
 const A=await import(B+'firebase-app.js'),Au=await import(B+'firebase-auth.js'),F=await import(B+'firebase-firestore.js');
 const app=A.initializeApp(parseFb(c.fbconf));
 const auth=Au.getAuth(app);
 const cred=await Au.signInWithEmailAndPassword(auth,c.email,c.pass);
 fb={F,db:F.getFirestore(app),uid:cred.user.uid};
 return fb;
}
const clean=o=>JSON.parse(JSON.stringify(o));
async function cloudPush(list){
 if(!cloudOn()||!list.length)return;
 const f=await fbInit();
 for(let i=0;i<list.length;i+=40){
  const b=f.F.writeBatch(f.db);
  list.slice(i,i+40).forEach(it=>b.set(f.F.doc(f.db,'users',f.uid,'pops',it.id),clean(it)));
  await b.commit();
 }
}
async function cloudDelete(id){if(!cloudOn())return;const f=await fbInit();await f.F.deleteDoc(f.F.doc(f.db,'users',f.uid,'pops',id))}
async function cloudPull(){const f=await fbInit();const s=await f.F.getDocs(f.F.collection(f.db,'users',f.uid,'pops'));return s.docs.map(d=>d.data())}
async function syncNow(){
 const msg=t=>{const e=$('#syncMsg');if(e)e.textContent=t;$('#prog').textContent=t};
 if(!cloudOn()){msg('Cloud sync is not set up.');return}
 try{
  msg('Syncing…');
  const remote=await cloudPull(),map=new Map(items.map(i=>[i.id,i]));
  remote.forEach(r=>{const l=map.get(r.id);if(!l||(r.updated||0)>(l.updated||0))map.set(r.id,r)});
  items=[...map.values()];
  const rm=new Map(remote.map(r=>[r.id,r])),up=items.filter(i=>{const r=rm.get(i.id);return !r||(i.updated||0)>(r.updated||0)});
  await save();render();await cloudPush(up);
  msg(`Synced ${items.length} Pops (${up.length} uploaded)`);
 }catch(e){msg('Sync failed: '+e.message)}
}
const push1=it=>{it.updated=Date.now();save();cloudPush([it]).catch(e=>{$('#prog').textContent='Cloud save failed: '+e.message})};

function loadZX(){return window.ZXing?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://unpkg.com/@zxing/library@0.21.3/umd/index.min.js';s.onload=ok;s.onerror=()=>no(new Error('Could not load barcode library (offline?)'));document.head.appendChild(s)})}
async function decodeBarcode(file){
 if('BarcodeDetector' in window){
  try{const bd=new BarcodeDetector({formats:['upc_a','upc_e','ean_13','ean_8']});const r=await bd.detect(await createImageBitmap(file));if(r[0])return r[0].rawValue}catch{}
 }
 await loadZX();
 const url=await shrink(file,1600);
 try{return (await new ZXing.BrowserMultiFormatReader().decodeFromImageUrl(url)).getText()}
 catch{throw new Error('No barcode found. Retake the photo closer, flat and well lit.')}
}
async function upcLookup(upc){
 const r=await fetch('https://api.upcitemdb.com/prod/trial/lookup?upc='+encodeURIComponent(upc));
 if(!r.ok)throw new Error('UPC lookup failed ('+r.status+')');
 const j=await r.json();const t=j.items&&j.items[0];
 if(!t)throw new Error('UPC not found in database');
 return t.title;
}

let pushed=false;
function openSheet(d){d.showModal();history.pushState({s:1},'');pushed=true}
window.addEventListener('popstate',()=>{pushed=false;document.querySelectorAll('dialog[open]').forEach(x=>x.close())});
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('close',()=>{if(pushed){pushed=false;history.back()}}));
document.addEventListener('click',e=>{const b=e.target.closest('[data-back]');if(b)b.closest('dialog').close()});

let tr=null,sx=0,sy=0,dx=0;
document.addEventListener('touchstart',e=>{
 const d=document.querySelector('dialog[open]');if(!d){tr=null;return}
 const t=e.touches[0];if(t.clientX>40){tr=null;return}
 tr=d;sx=t.clientX;sy=t.clientY;dx=0;d.style.transition='none';
},{passive:true});
document.addEventListener('touchmove',e=>{
 if(!tr)return;const t=e.touches[0];dx=t.clientX-sx;const dy=t.clientY-sy;
 if(dx>0&&Math.abs(dx)>Math.abs(dy))tr.style.transform=`translateX(${dx}px)`;
},{passive:true});
document.addEventListener('touchend',()=>{
 if(!tr)return;const d=tr;tr=null;d.style.transition='transform .2s ease-out';
 if(dx>90){d.style.transform='translateX(100%)';setTimeout(()=>{d.close();d.style.transform='';d.style.transition=''},190)}
 else{d.style.transform='';setTimeout(()=>{d.style.transition=''},210)}
});

function openEditor(it){
 const isNew=!it;
 it=it||blank();
 const d=$('#dlg');
 let res='';
 const draw=()=>{
  const st=stats(it.comps);
  const sorted=(it.comps||[]).map((c,idx)=>({c,idx})).sort((a,b)=>b.c.date-a.c.date);
  d.innerHTML=`<div class="sheet">
  <div class="sh"><button class="back" data-back>‹ Back</button><b>${isNew?'New Pop':'Pop details'}</b><button id="sv" class="save">Save</button></div>
  <div class="pad">
  ${it.photo?`<img class="hero" src="${it.photo}">`:''}
  <div class="row"><label class="btn">📷 Scan photo<input type="file" id="ph" accept="image/*" capture="environment" hidden></label><label class="btn sec">📦 Barcode<input type="file" id="bc" accept="image/*" capture="environment" hidden></label></div>
  <div id="msg"></div>
  <div class="card">
  <label>Name<input id="f_name" value="${esc(it.name)}"></label>
  <div class="row"><label>Number<input id="f_number" inputmode="numeric" value="${esc(it.number)}"></label><label>Paid ($)<input id="f_paid" inputmode="decimal" value="${esc(it.paid)}"></label></div>
  <label>Movie / anime / show<input id="f_franchise" value="${esc(it.franchise)}"></label>
  <div class="row"><label>Rarity<select id="f_rarity">${RARITIES.map(r=>`<option ${r===it.rarity?'selected':''}>${r}</option>`).join('')}</select></label><label>Variant details<input id="f_variant" value="${esc(it.variant)}" placeholder="glow, flocked..."></label></div>
  <label>UPC / barcode<input id="f_upc" inputmode="numeric" value="${esc(it.upc)}"></label>
  <label>Notes<textarea id="f_notes" rows="2">${esc(it.notes)}</textarea></label>
  </div>
  <h3>Price estimate</h3>
  <div class="card price"><div class="big">${st?money(st.avg):'—'}</div><div class="note">${st?`Average of latest ${st.n} sold · median ${money(st.med)} · range ${money(st.min)}–${money(st.max)}${st.n>=6?' · highest and lowest dropped':''}`:'No sold prices yet'}</div></div>
  <div class="card">
  <button class="btn full" id="ebay" style="margin-top:0">🔎 Open eBay sold listings</button>
  ${it.upc?'<button class="btn sec full" id="ebayu">🔎 Search sold by UPC</button>':''}
  <div class="note" style="margin:10px 0">On the eBay page: press and hold the text, choose Select All, then Copy. Come back here and paste below.</div>
  <textarea id="paste" rows="3" placeholder="Paste eBay sold results here"></textarea>
  <button class="btn full" id="calc">Calculate average</button>
  <div id="res">${esc(res)}</div>
  <div class="row"><input id="cp" placeholder="Or add prices by hand: 24.99, 27" inputmode="decimal"><button id="addc" class="btn sec" style="flex:0 0 80px">Add</button></div>
  </div>
  ${sorted.length?`<div class="card"><b>Sold prices (${sorted.length})</b>${sorted.map(({c,idx})=>`<div class="comp"><span>${new Date(c.date).toLocaleDateString()}</span><span>${money(c.price)}<a href="#" data-del="${idx}">✕</a></span></div>`).join('')}</div>`:''}
  ${isNew?'':'<button id="rm" class="btn sec full">Delete this Pop</button>'}
  </div></div>`;
  const read=()=>{['name','number','franchise','rarity','variant','upc','paid','notes'].forEach(k=>it[k]=$('#f_'+k).value.trim())};
  $('#ebay').onclick=()=>{read();window.open(ebayUrl(it),'_blank')};
  if($('#ebayu'))$('#ebayu').onclick=()=>{read();window.open(ebayUrl(it,true),'_blank')};
  $('#calc').onclick=()=>{
   read();const found=parseSold($('#paste').value);
   if(!found.length){res='No sold prices found. Make sure you copied the eBay results page text.';draw();return}
   const seen=new Set(it.comps.map(c=>c.date+'|'+c.price));let add=0;
   found.forEach(f=>{const k=f.date+'|'+f.price;if(!seen.has(k)){seen.add(k);it.comps.push(f);add++}});
   const s=stats(it.comps);res=`Found ${found.length} sales, added ${add}. Average of latest ${s.n}: ${money(s.avg)}`;draw();
  };
  $('#addc').onclick=()=>{read();$('#cp').value.split(/[\s,;]+/).map(parseFloat).filter(n=>n>0).forEach(p=>it.comps.push({date:Date.now(),price:p}));draw()};
  d.querySelectorAll('[data-del]').forEach(a=>a.onclick=e=>{e.preventDefault();read();it.comps.splice(+a.dataset.del,1);draw()});
  $('#sv').onclick=()=>{read();if(!it.name){alert('Name required');return}it.review=false;if(isNew)items.push(it);else items=items.map(x=>x.id===it.id?it:x);push1(it);render();d.close()};
  if($('#rm'))$('#rm').onclick=()=>{if(confirm('Delete this Pop?')){items=items.filter(x=>x.id!==it.id);save();cloudDelete(it.id).catch(()=>{});render();d.close()}};
  $('#ph').onchange=async e=>{
   const f=e.target.files[0];if(!f)return;read();$('#msg').textContent='Identifying…';
   try{const big=await shrink(f);it.photo=await thumb(big);apply(it,await identify(big));
    draw();$('#msg').textContent='Identified. Please verify the number and chase/variant before saving.';
   }catch(err){draw();$('#msg').textContent=err.message}
  };
  $('#bc').onchange=async e=>{
   const f=e.target.files[0];if(!f)return;read();$('#msg').textContent='Reading barcode…';
   try{it.upc=await decodeBarcode(f);let m='Barcode '+it.upc+'.';
    const dup=items.find(x=>x.id!==it.id&&x.upc===it.upc);if(dup)m+=' You already own: '+dup.name+'.';
    if(!it.name){try{const t=await upcLookup(it.upc);it.name=t;m+=' Lookup: '+t}catch(er){m+=' '+er.message+'. Use photo scan for details.'}}
    draw();$('#msg').textContent=m;
   }catch(err){draw();$('#msg').textContent=err.message}
  };
 };
 draw();openSheet(d);
}

$('#bulk').onchange=async e=>{
 const files=[...e.target.files];if(!files.length)return;
 if(!aiReady()){alert('Add your AI API key in Settings first.');e.target.value='';return}
 const gem=(cfg().provider||'gemini')==='gemini';
 let bad=0;
 for(let n=0;n<files.length;n++){
  $('#prog').textContent=`Scanning ${n+1} of ${files.length}… keep this screen open`;
  const it=Object.assign(blank(),{name:'Unidentified',review:true});
  try{const big=await shrink(files[n]);it.photo=await thumb(big);apply(it,await identify(big))}catch(err){bad++;it.notes='Scan failed: '+err.message}
  items.push(it);push1(it);render();
  if(gem&&n<files.length-1)await sleep(4000);
 }
 $('#prog').textContent=`Done: ${files.length-bad} identified, ${bad} failed. Tap items marked REVIEW to confirm or fix.`;
 $('#sort').value='review';render();e.target.value='';
};

$('#add').onclick=()=>openEditor();
$('#list').onclick=e=>{const c=e.target.closest('.item');if(c)openEditor(items.find(i=>i.id===c.dataset.id))};
$('#q').oninput=render;$('#sort').onchange=render;
const readCfg=()=>({provider:$('#provider').value,gkey:$('#gkey').value.trim(),gmodel:$('#gmodel').value.trim(),key:$('#key').value.trim(),model:$('#model').value.trim(),fbconf:$('#fbconf').value.trim(),email:$('#email').value.trim(),pass:$('#pass').value});
$('#gear').onclick=()=>{const c=cfg();$('#provider').value=c.provider||'gemini';$('#gkey').value=c.gkey||'';$('#gmodel').value=c.gmodel||'';$('#key').value=c.key||'';$('#model').value=c.model||'';$('#fbconf').value=c.fbconf||'';$('#email').value=c.email||'';$('#pass').value=c.pass||'';$('#syncMsg').textContent='';openSheet($('#settings'))};
$('#saveSet').onclick=()=>{localStorage.setItem('funko_cfg',JSON.stringify(readCfg()));fb=null;$('#settings').close()};
$('#syncNow').onclick=()=>{localStorage.setItem('funko_cfg',JSON.stringify(readCfg()));fb=null;syncNow()};
$('#export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(items)],{type:'application/json'}));a.download='funko-backup.json';a.click()};
$('#import').onclick=()=>$('#importFile').click();
$('#importFile').onchange=async e=>{try{items=JSON.parse(await e.target.files[0].text());await save();render()}catch{alert('Invalid file')}};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
(async()=>{
 items=(await kvGet('items'))||JSON.parse(localStorage.getItem('funko_items')||'[]');
 render();
 if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
 if(cloudOn())syncNow();
})();
