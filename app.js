const $=s=>document.querySelector(s);
const RARITIES=['Common','Chase','Exclusive','Convention','Flocked','Glow','Metallic','Diamond','Chrome','Glitter','Funko Shop','Vaulted','Grail'];
let items=JSON.parse(localStorage.getItem('funko_items')||'[]');
const save=()=>localStorage.setItem('funko_items',JSON.stringify(items));
const cfg=()=>JSON.parse(localStorage.getItem('funko_cfg')||'{}');
const money=n=>n==null?'—':'$'+n.toFixed(2);
const median=a=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const value=i=>{const c=(i.comps||[]).slice(-5).map(x=>x.price);return median(c)};
const blank=()=>({id:crypto.randomUUID(),name:'',number:'',franchise:'',rarity:'Common',variant:'',upc:'',paid:'',notes:'',comps:[],added:Date.now()});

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
 $('#stats').innerHTML=`<div><b>${items.length}</b>Pops</div><div><b>${money(tv)}</b>Value</div><div><b style="color:${tv>=tp?'#7bd88f':'#ff6b6b'}">${money(tv-tp)}</b>Gain</div>`;
 $('#list').innerHTML=l.map(i=>`<div class="item" data-id="${i.id}">${i.photo?`<img src="${i.photo}">`:'<div class="ph"></div>'}<div class="m"><div class="t">${esc(i.name)} ${i.number?'#'+esc(i.number):''}</div><div class="s">${esc(i.franchise)}</div><div>${i.review?'<span class="tag" style="background:#ff6b6b">REVIEW</span>':''}${/chase/i.test(i.rarity)?'<span class="tag">CHASE</span>':''}<span class="s">${esc(i.rarity)} ${esc(i.variant)}</span></div></div><div class="val">${money(value(i))}<div class="s">${i.paid?'paid '+money(+i.paid):''}</div></div></div>`).join('')||'<p class="note" style="padding:16px">No Pops yet. Tap ＋ to add one, or Bulk to import many photos.</p>';
}

function shrink(file,max=900){return new Promise((r,x)=>{const img=new Image();img.onload=()=>{const k=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=img.width*k;c.height=img.height*k;c.getContext('2d').drawImage(img,0,0,c.width,c.height);r(c.toDataURL('image/jpeg',.85))};img.onerror=()=>x(new Error('Could not read image'));img.src=URL.createObjectURL(file)})}
function thumb(d){return new Promise(r=>{const img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=c.height=160;const k=Math.max(160/img.width,160/img.height);c.getContext('2d').drawImage(img,(160-img.width*k)/2,(160-img.height*k)/2,img.width*k,img.height*k);r(c.toDataURL('image/jpeg',.7))};img.src=d})}

async function identify(dataUrl){
 const {key,model}=cfg();
 if(!key)throw new Error('Add your OpenAI API key in Settings (gear).');
 const prompt='You identify Funko Pop vinyl figures from a photo of the figure and/or its box. Read the box text. Return ONLY JSON: {"name":"character name","number":"box number digits only","franchise":"movie/anime/show/series","line":"e.g. Animation, Movies, Marvel","rarity":"one of: '+RARITIES.join(', ')+'","variant":"details such as glow-in-the-dark sticker, Hot Topic exclusive, flocked, metallic, chase, or empty","confidence":"low|medium|high"}. Chase variants often have a different color/pose than the standard and a Chase sticker. Use empty string if unknown; never guess the number.';
 const r=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify({model:model||'gpt-4o-mini',response_format:{type:'json_object'},messages:[{role:'user',content:[{type:'text',text:prompt},{type:'image_url',image_url:{url:dataUrl}}]}]})});
 if(!r.ok)throw new Error('AI error '+r.status+': '+(await r.text()).slice(0,200));
 return JSON.parse((await r.json()).choices[0].message.content);
}
function apply(it,r){
 it.name=r.name||it.name;it.number=r.number||it.number;it.franchise=r.franchise||it.franchise;
 if(RARITIES.includes(r.rarity))it.rarity=r.rarity;it.variant=r.variant||it.variant;
}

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

function openEditor(it){
 const isNew=!it;
 it=it||blank();
 const d=$('#dlg');
 const draw=()=>{
  d.innerHTML=`<h2>${isNew?'Add Pop':'Edit Pop'}</h2>
  <div class="row"><label>📷 Scan photo<input type="file" id="ph" accept="image/*" capture="environment"></label><label>📦 Scan barcode<input type="file" id="bc" accept="image/*" capture="environment"></label></div>
  <div id="msg" class="note"></div>
  <label>Name<input id="f_name" value="${esc(it.name)}"></label>
  <div class="row"><label>Number<input id="f_number" inputmode="numeric" value="${esc(it.number)}"></label><label>Paid ($)<input id="f_paid" inputmode="decimal" value="${esc(it.paid)}"></label></div>
  <label>Movie / anime / show<input id="f_franchise" value="${esc(it.franchise)}"></label>
  <div class="row"><label>Rarity<select id="f_rarity">${RARITIES.map(r=>`<option ${r===it.rarity?'selected':''}>${r}</option>`).join('')}</select></label><label>Variant details<input id="f_variant" value="${esc(it.variant)}" placeholder="glow, flocked, Hot Topic..."></label></div>
  <label>UPC / barcode<input id="f_upc" inputmode="numeric" value="${esc(it.upc)}"></label>
  <label>Notes<textarea id="f_notes" rows="2">${esc(it.notes)}</textarea></label>
  <h3>Sold prices</h3>
  <div class="row"><button class="sec" id="ebay">🔎 eBay sold</button>${it.upc?'<button class="sec" id="ebayu">🔎 eBay by UPC</button>':''}</div>
  <div class="note">Opens eBay sold results (chase-aware). Enter the prices you see, separated by spaces or commas; value = median of the latest 5.</div>
  <div class="row"><input id="cp" placeholder="e.g. 24.99, 27, 31.5" inputmode="decimal"><button id="addc" class="sec" style="flex:0 0 80px">Add</button></div>
  <div>${(it.comps||[]).slice().reverse().map((c,k)=>`<div class="comp"><span>${new Date(c.date).toLocaleDateString()}</span><span>${money(c.price)} <a href="#" data-del="${it.comps.length-1-k}">✕</a></span></div>`).join('')}</div>
  <div class="note">Est. value: <b>${money(value(it))}</b></div>
  <div class="row"><button id="sv">Save</button>${isNew?'':'<button id="rm" class="sec">Delete</button>'}<button id="cl" class="sec">Close</button></div>`;
  const read=()=>{['name','number','franchise','rarity','variant','upc','paid','notes'].forEach(k=>it[k]=$('#f_'+k).value.trim())};
  $('#ebay').onclick=()=>{read();window.open(ebayUrl(it),'_blank')};
  if($('#ebayu'))$('#ebayu').onclick=()=>{read();window.open(ebayUrl(it,true),'_blank')};
  $('#addc').onclick=()=>{read();$('#cp').value.split(/[\s,;]+/).map(parseFloat).filter(n=>n>0).forEach(p=>it.comps.push({date:Date.now(),price:p}));draw()};
  d.querySelectorAll('[data-del]').forEach(a=>a.onclick=e=>{e.preventDefault();read();it.comps.splice(+a.dataset.del,1);draw()});
  $('#cl').onclick=()=>d.close();
  $('#sv').onclick=()=>{read();if(!it.name){alert('Name required');return}it.review=false;if(isNew)items.push(it);else items=items.map(x=>x.id===it.id?it:x);save();render();d.close()};
  if($('#rm'))$('#rm').onclick=()=>{if(confirm('Delete this Pop?')){items=items.filter(x=>x.id!==it.id);save();render();d.close()}};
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
 draw();d.showModal();
}

$('#bulk').onchange=async e=>{
 const files=[...e.target.files];if(!files.length)return;
 if(!cfg().key){alert('Add your OpenAI API key in Settings first.');e.target.value='';return}
 let bad=0;
 for(let n=0;n<files.length;n++){
  $('#prog').textContent=`Scanning ${n+1} of ${files.length}… keep this screen open`;
  const it=Object.assign(blank(),{name:'Unidentified',review:true});
  try{const big=await shrink(files[n]);it.photo=await thumb(big);apply(it,await identify(big))}catch(err){bad++;it.notes='Scan failed: '+err.message}
  items.push(it);save();render();
 }
 $('#prog').textContent=`Done: ${files.length-bad} identified, ${bad} failed. Tap items marked REVIEW to confirm or fix.`;
 $('#sort').value='review';render();e.target.value='';
};

$('#add').onclick=()=>openEditor();
$('#list').onclick=e=>{const c=e.target.closest('.item');if(c)openEditor(items.find(i=>i.id===c.dataset.id))};
$('#q').oninput=render;$('#sort').onchange=render;
$('#gear').onclick=()=>{const c=cfg();$('#key').value=c.key||'';$('#model').value=c.model||'gpt-4o-mini';$('#settings').showModal()};
$('#saveSet').onclick=()=>localStorage.setItem('funko_cfg',JSON.stringify({key:$('#key').value.trim(),model:$('#model').value.trim()}));
$('#export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(items)],{type:'application/json'}));a.download='funko-backup.json';a.click()};
$('#import').onclick=()=>$('#importFile').click();
$('#importFile').onchange=async e=>{try{items=JSON.parse(await e.target.files[0].text());save();render()}catch{alert('Invalid file')}};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
render();
