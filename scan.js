(()=>{
const g=id=>document.getElementById(id);
const S={want:false,photo:null,read:{},cands:[],sel:new Set(),imgs:[]};
const st=document.createElement('style');
st.textContent=`
.sn-big{display:flex;align-items:center;gap:14px;width:100%;text-align:left;padding:16px;border-radius:18px;border:1px solid var(--line);background:var(--card);color:var(--tx);margin-bottom:10px;cursor:pointer}
.sn-big i{font-style:normal;font-size:28px;line-height:1;width:34px;text-align:center}
.sn-big b{display:block;font-size:16px}
.sn-big span{font-size:12px;color:var(--mut)}
.sn-badge-free{background:#10b98122;color:#10b981;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;display:inline-block;margin-top:2px}
.sn-seg{display:flex;background:rgba(0,0,0,.3);border-radius:14px;padding:4px;margin:0 0 14px}
.sn-seg button{flex:1;border:0;background:none;padding:10px;border-radius:11px;font-weight:700;color:var(--mut)}
.sn-seg button.on{background:linear-gradient(135deg,var(--ac),var(--ac2));color:#1a1100}
.sn-photo{display:block;max-height:190px;max-width:100%;margin:0 auto 12px;border-radius:16px;box-shadow:0 8px 24px #0008;object-fit:contain}
.sn-read{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 12px}
.sn-read span{background:rgba(255,255,255,.12);border-radius:999px;padding:4px 10px;font-size:12px;font-weight:600}
.sn-imgs-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(80px,1fr));gap:8px;margin:12px 0}
.sn-img-pick{width:100%;aspect-ratio:1;border-radius:12px;border:2px solid var(--line);background:#fff;object-fit:contain;cursor:pointer;padding:4px}
.sn-img-pick.on{border-color:var(--ac);box-shadow:0 0 0 2px var(--ac)}
.sn-foot{position:sticky;bottom:0;padding:12px 0 4px;background:linear-gradient(rgba(18,18,42,0),var(--bg) 40%)}
.sn-err{color:#ff9a9a;font-size:14px;margin:12px 0}
.sn-q{display:flex;gap:8px;margin:10px 0}
.sn-q input{flex:1;min-width:0}
.sn-q .btn{flex:none}
`;
document.head.appendChild(st);

const readFile=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(new Error('could not read file'));r.readAsDataURL(f)});
const THEMES=[
 [/solo leveling|naruto|boruto|demon slayer|dragon ball|one piece|jujutsu|my hero|attack on titan|bleach|hunter x|chainsaw|spy x|sailor moon|anime|pokemon|sword art|tokyo ghoul|fullmetal|death note|haikyu|jojo|black clover|fairy tail/i,'ANIME'],
 [/disney|pixar|mickey|frozen|lilo|toy story|moana|encanto|princess/i,'DISNEY'],
 [/sanrio|hello kitty|kuromi|my melody|cinnamoroll/i,'SANRIO'],
 [/marvel|dc comics|batman|superman|spider|avengers|x-men|justice league|heroes/i,'HEROES'],
 [/nba|nfl|mlb|nhl|soccer|wwe|sports|football|basketball/i,'SPORTS'],
 [/movie|film|star wars|harry potter|lord of the rings|stranger things|friends|horror|halloween|jurassic|television|tv/i,'MOVIES']
];
const guessTheme=t=>{for(const p of THEMES){if(p[0].test(t))return p[1]}return 'OTHER'};

function dlg(){
 let d=g('scanDlg');
 if(d)return d;
 d=document.createElement('dialog');
 d.id='scanDlg';
 document.body.appendChild(d);
 d.addEventListener('close',()=>{if(typeof pushed!=='undefined'&&pushed){pushed=false;history.back()}});
 d.addEventListener('click',onClick);
 d.addEventListener('change',onChange);
 return d;
}
function shell(title,body){
 dlg().innerHTML="<div class='sheet'><div class='sh'><button class='back' data-back type='button'>\u2039 Back</button><b>"+title+"</b><span class='sp'></span></div><div class='pad'>"+body+"</div></div>";
}
const seg=()=>"<div class='sn-seg'><button type='button' data-w='0' class='"+(S.want?'':'on')+"'>Add To Collection</button><button type='button' data-w='1' class='"+(S.want?'on':'')+"'>Add To Wishlist</button></div>";

function menu(){
 S.photo=null;S.read={};S.cands=[];S.sel=new Set();S.imgs=[];
 shell('Add A Pop',seg()+
 "<button class='sn-big' data-a='barcode' type='button'><i>\ud83d\udcf1</i><div><b>Scan Barcode (Box Bottom)</b><span>Fastest & 100% free. Instantly gets official name & photos.</span><span class='sn-badge-free'>FREE \u2713</span></div></button>"+
 "<button class='sn-big' data-a='cam' type='button'><i>\ud83d\udcf7</i><div><b>Scan Box Front (Free AI)</b><span>Reads character name, number & exclusive stickers.</span><span class='sn-badge-free'>FREE \u2713</span></div></button>"+
 "<button class='sn-big' data-a='findBar' type='button'><i>\ud83d\udd22</i><div><b>Enter Barcode Number</b><span>Type the 12-digit UPC from bottom of box.</span></div></button>"+
 "<button class='sn-big' data-a='man' type='button'><i>\u270f\ufe0f</i><div><b>Add Manually</b><span>Fill in details yourself.</span></div></button>"+
 "<input type='file' id='snBarFile' accept='image/*' capture='environment' hidden>"+
 "<input type='file' id='snCam' accept='image/*' capture='environment' hidden>");
}

function working(msg){
 shell('Working',(S.photo?"<img class='sn-photo' src='"+S.photo+"'>":'')+"<div class='note' style='text-align:center;font-size:14px'>"+esc(msg)+"</div>");
}
function fail(msg){
 shell('Something Went Wrong',(S.photo?"<img class='sn-photo' src='"+S.photo+"'>":'')+"<div class='sn-err'>"+esc(msg)+"</div><button class='btn full' type='button' data-a='menu'>Try Again</button><button class='btn sec full' type='button' data-a='man'>Add Manually Instead</button>");
}
async function api(path,opt,ms){
 const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),ms||30000);
 try{
  const r=await fetch(path,Object.assign({signal:ctl.signal,headers:{'content-type':'application/json'}},opt||{}));
  const t=await r.text();
  let j=null;
  try{j=JSON.parse(t)}catch(e){}
  if(!r.ok)throw new Error((j&&j.error)||('The server answered '+r.status));
  return j||{};
 }catch(e){
  if(e.name==='AbortError')throw new Error('That took too long. Try again.');
  throw e;
 }finally{clearTimeout(tm)}
}

// BARCODE SCANNING (Using BarcodeDetector API if available, or image reader)
async function scanBarcodeFromImage(blob){
 if('BarcodeDetector' in window){
  try{
   const det=new BarcodeDetector({formats:['upc_a','upc_e','ean_13']});
   const bmp=await createImageBitmap(blob);
   const codes=await det.detect(bmp);
   if(codes.length)return codes[0].rawValue;
  }catch(e){}
 }
 return null;
}

async function handleBarcodeFile(f){
 working('Reading barcode from photo\u2026');
 try{
  const code=await scanBarcodeFromImage(f);
  if(code){
   await handleUpc(code);
  }else{
   shell('Enter Barcode',seg()+
    "<div class='note'>Could not automatically detect barcode lines. You can enter the digits printed underneath the barcode:</div>"+
    "<div class='sn-q'><input id='snUpcInput' type='number' placeholder='e.g. 889698754125' pattern='[0-9]*'><button class='btn' type='button' data-act='searchUpc'>Lookup</button></div>"+
    "<button class='btn sec full' type='button' data-a='menu'>Back To Options</button>");
  }
 }catch(e){fail(e.message)}
}

async function handleUpc(upc){
 working('Looking up barcode '+upc+' in free catalog\u2026');
 try{
  const res=await api('/api/barcode?upc='+encodeURIComponent(upc),null,15000);
  if(res.error)throw new Error(res.error);
  // parse Funko Pop title: e.g. "Funko Pop! Animation: Solo Leveling - Baek Yoonho #2273"
  const t=res.title||'';
  const numM=/#?(\d{2,5})\b/.exec(t);
  const num=numM?numM[1]:'';
  let name=t.replace(/Funko\s+POP!?\s*(Animation|Movies|Television|Heroes|Games|Disney)?\s*:?/i,'').trim();
  if(num)name=name.replace(new RegExp('#?'+num),'').trim();
  name=name.replace(/^[-–—:\s]+|[-–—:\s]+$/g,'');

  S.read={name:name||t,number:num,series:res.brand||guessTheme(t),upc:upc};
  S.imgs=res.images||[];
  showBarcodeResult();
 }catch(e){fail(e.message)}
}

function showBarcodeResult(){
 const r=S.read||{};
 const imgHtml=S.imgs.length?
  "<div class='note'>Found official photos. Tap any you want to include:</div><div class='sn-imgs-grid'>"+
  S.imgs.map((u,i)=>"<img class='sn-img-pick on' data-img-idx='"+i+"' src='"+esc(u)+"'>").join('')+"</div>":
  "<div class='note'>No stock photos found for this barcode.</div>";

 shell('Barcode Found!',
  seg()+
  "<div class='card' style='margin-bottom:12px'>"+
   "<b style='font-size:16px'>"+esc(r.name)+"</b>"+
   "<div style='color:var(--mut);font-size:13px;margin-top:4px'>#"+esc(r.number)+" \u00b7 "+esc(r.series)+"</div>"+
  "</div>"+
  imgHtml+
  "<div class='sn-foot'>"+
   "<button class='btn full' type='button' data-act='saveBarcode'>Add To "+(S.want?'Wishlist':'Collection')+"</button>"+
   "<button class='btn sec full' type='button' data-a='menu'>Cancel</button>"+
  "</div>");
}

// FREE BOX FRONT SCAN VIA GEMINI 3.5 FLASH LITE (NO tools, 100% free)
async function handleBoxFile(f){
 try{
  const raw=await readFile(f);
  S.photo=await fitImage(raw,1280);
  working('AI reading box front (character, number, stickers)\u2026');
  const res=await api('/api/identify',{method:'POST',body:JSON.stringify({image:S.photo})},35000);
  S.read=res.read||{};
  showBoxResult();
 }catch(e){fail(e.message)}
}

function showBoxResult(){
 const r=S.read||{};
 const chips=[r.name,r.number?('#'+r.number):'',r.series,r.variant].concat(r.stickers||[]).filter(Boolean);
 shell('Box Details Identified',
  (S.photo?"<img class='sn-photo' src='"+S.photo+"'>":'')+\
  "<div class='note'>AI read directly from your photo:</div>"+
  "<div class='sn-read'>"+chips.map(x=>"<span>"+esc(x)+"</span>").join('')+"</div>"+
  seg()+
  "<div class='card' style='margin:12px 0'>"+
   "<label>Name<input id='snEditName' value='"+esc(r.name||'')+"'></label>"+
   "<label>Number<input id='snEditNum' value='"+esc(r.number||'')+"'></label>"+
   "<label>Series<input id='snEditSeries' value='"+esc(r.series||'')+"'></label>"+
   "<label>Variant / Stickers<input id='snEditNotes' value='"+esc([r.variant].concat(r.stickers||[]).filter(Boolean).join(' \u00b7 '))+"'></label>"+
  "</div>"+
  "<div class='sn-foot'>"+
   "<button class='btn full' type='button' data-act='saveBox'>Save With Your Photo</button>"+
   "<button class='btn sec full' type='button' data-a='menu'>Cancel</button>"+
  "</div>");
}

async function saveImportedPop(name,num,series,notes,photoList){
 working('Saving Pop\u2026');
 const it=Object.assign(blank(),{
  name:name||'(no name)',
  number:String(num||'').replace(/\D/g,''),
  collection:series||'',
  theme:guessTheme(series+' '+name),
  notes:notes||'',
  status:S.want?'want':'own'
 });
 if(photoList&&photoList.length){
  it.photo=photoList[0];
  if(photoList.length>1)it.photos=photoList.slice(1,5);
 }
 items.push(it);
 await save();
 markDirty(it.id,'u');
 cloudPush([it]).catch(()=>{});
 render();
 const p=document.getElementById('prog');
 if(p)p.textContent='Added '+it.name+' to your '+(S.want?'wishlist':'collection')+'.';
 dlg().close();
}

function manual(){
 const w=S.want;
 dlg().close();
 setTimeout(()=>{
  const b=g('add');
  if(b)b.click();
  if(w)setTimeout(()=>{const s=g('x_status');if(s){s.value='want';s.dispatchEvent(new Event('input',{bubbles:true}))}},80);
 },250);
}

function onClick(e){
 const t=e.target;
 const w=t.closest('[data-w]');
 if(w){
  S.want=w.dataset.w==='1';
  dlg().querySelectorAll('.sn-seg button').forEach(b=>b.classList.toggle('on',(b.dataset.w==='1')===S.want));
  return;
 }
 const imgPick=t.closest('.sn-img-pick');
 if(imgPick){
  imgPick.classList.toggle('on');
  return;
 }
 const a=t.closest('[data-a]');
 if(a){
  const k=a.dataset.a;
  if(k==='barcode'){const f=g('snBarFile');if(f)f.click()}
  else if(k==='cam'){const f=g('snCam');if(f)f.click()}
  else if(k==='findBar'){
   shell('Enter Barcode',seg()+
    "<div class='sn-q'><input id='snUpcInput' type='number' placeholder='e.g. 889698754125' pattern='[0-9]*'><button class='btn' type='button' data-act='searchUpc'>Lookup</button></div>"+
    "<button class='btn sec full' type='button' data-a='menu'>Back To Options</button>");
  }
  else if(k==='man')manual();
  else if(k==='menu')menu();
  return;
 }
 const act=t.closest('[data-act]');
 if(act){
  if(act.dataset.act==='searchUpc'){
   const inp=g('snUpcInput');
   if(inp&&inp.value)handleUpc(inp.value.trim());
  }else if(act.dataset.act==='saveBarcode'){
   const r=S.read||{};
   // Collect selected images
   const selectedPics=[];
   dlg().querySelectorAll('.sn-img-pick.on').forEach(el=>{
    const idx=+el.dataset.imgIdx;
    if(S.imgs[idx])selectedPics.push(S.imgs[idx]);
   });
   saveImportedPop(r.name,r.number,r.series,r.upc?'UPC: '+r.upc:'',selectedPics);
  }else if(act.dataset.act==='saveBox'){
   const nm=(g('snEditName')||{}).value||S.read.name;
   const num=(g('snEditNum')||{}).value||S.read.number;
   const ser=(g('snEditSeries')||{}).value||S.read.series;
   const nts=(g('snEditNotes')||{}).value||'';
   saveImportedPop(nm,num,ser,nts,S.photo?[S.photo]:[]);
  }
 }
}

function onChange(e){
 const t=e.target;
 if(t&&t.id==='snBarFile'){
  const f=t.files&&t.files[0];
  if(f)handleBarcodeFile(f);
  t.value='';
 }else if(t&&t.id==='snCam'){
  const f=t.files&&t.files[0];
  if(f)handleBoxFile(f);
  t.value='';
 }
}

function openAdd(want){
 S.want=!!want;
 const d=dlg();
 menu();
 openSheet(d);
}
const a=g('hmAdd'),b=g('hmWAdd');
if(a)a.onclick=()=>openAdd(false);
if(b)b.onclick=()=>openAdd(true);
})();
