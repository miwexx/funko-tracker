(()=>{
const g=id=>document.getElementById(id);
const S={want:false,photo:null,read:{},cands:[],sel:new Set()};
const st=document.createElement('style');
st.textContent=`
.sn-big{display:flex;align-items:center;gap:14px;width:100%;text-align:left;padding:16px;border-radius:18px;border:1px solid var(--line);background:var(--card);color:var(--tx);margin-bottom:10px}
.sn-big i{font-style:normal;font-size:28px;line-height:1;width:34px;text-align:center}
.sn-big b{display:block;font-size:16px}
.sn-big span{font-size:12px;color:var(--mut)}
.sn-seg{display:flex;background:rgba(0,0,0,.3);border-radius:14px;padding:4px;margin:0 0 14px}
.sn-seg button{flex:1;border:0;background:none;padding:10px;border-radius:11px;font-weight:700;color:var(--mut)}
.sn-seg button.on{background:linear-gradient(135deg,var(--ac),var(--ac2));color:#1a1100}
.sn-photo{display:block;max-height:200px;max-width:100%;margin:0 auto 12px;border-radius:16px;box-shadow:0 8px 24px #0008}
.sn-read{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 12px}
.sn-read span{background:rgba(255,255,255,.12);border-radius:999px;padding:4px 10px;font-size:12px;font-weight:600}
.sn-c{display:flex;gap:12px;align-items:center;background:var(--card);border:2px solid var(--line);border-radius:18px;padding:10px;margin-bottom:10px;width:100%;text-align:left;color:var(--tx)}
.sn-c.on{border-color:var(--ac)}
.sn-th{width:84px;height:84px;border-radius:14px;background:rgba(255,255,255,.06);display:flex;align-items:center;justify-content:center;flex:none;overflow:hidden;font-size:11px;color:var(--mut);text-align:center;padding:4px}
.sn-th img{width:100%;height:100%;object-fit:contain;background:#fff;border-radius:10px}
.sn-m{flex:1;min-width:0}
.sn-m .t{font-weight:700;font-size:14px}
.sn-m .s{font-size:12px;color:var(--mut);margin-top:2px}
.sn-m .w{font-size:11px;font-weight:700;color:#ffb703;margin-top:3px}
.sn-ck{width:26px;height:26px;border-radius:50%;border:2px solid var(--line);flex:none;display:flex;align-items:center;justify-content:center;font-weight:800;color:#1a1100}
.sn-c.on .sn-ck{background:var(--ac);border-color:var(--ac)}
.sn-foot{position:sticky;bottom:0;padding:12px 0 4px;background:linear-gradient(rgba(18,18,42,0),var(--bg) 40%)}
.sn-err{color:#ff9a9a;font-size:14px;margin:12px 0}
.sn-q{display:flex;gap:8px;margin:10px 0}
.sn-q input{flex:1;min-width:0}
.sn-q .btn{flex:none}
`;
document.head.appendChild(st);

const readFile=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(new Error('could not read file'));r.readAsDataURL(f)});
const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch(e){return ''}};
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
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
 S.photo=null;S.read={};S.cands=[];S.sel=new Set();
 shell('Add A Pop',seg()+
 "<button class='sn-big' data-a='cam' type='button'><i>\ud83d\udcf7</i><div><b>Scan With Camera</b><span>Take a photo of the box and I will find the exact Pop.</span></div></button>"+
 "<button class='sn-big' data-a='pick' type='button'><i>\ud83d\uddbc\ufe0f</i><div><b>Choose A Photo</b><span>Pick a picture from your photo library.</span></div></button>"+
 "<button class='sn-big' data-a='find' type='button'><i>\ud83d\udd0e</i><div><b>Search By Name Or Number</b><span>Type what you know.</span></div></button>"+
 "<button class='sn-big' data-a='man' type='button'><i>\u270f\ufe0f</i><div><b>Add Manually</b><span>Fill in the details yourself.</span></div></button>"+
 "<input type='file' id='snCam' accept='image/*' capture='environment' hidden><input type='file' id='snPick' accept='image/*' hidden>");
}
function searchForm(msg){
 shell('Search',seg()+"<div class='sn-q'><input id='snQ' placeholder='For example: Baek Yoonho 2273' autocomplete='off'><button class='btn' type='button' data-act='search'>Search</button></div>"+(msg?"<div class='sn-err'>"+esc(msg)+"</div>":"")+"<button class='btn sec full' type='button' data-a='menu'>Back To Options</button>");
}
function working(msg){
 shell('Working',(S.photo?"<img class='sn-photo' src='"+S.photo+"'>":'')+"<div class='note' style='text-align:center;font-size:14px'>"+esc(msg)+"</div><div class='note' style='text-align:center;margin-top:6px'>This can take up to 30 seconds.</div>");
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

function takeResult(res){
 S.read=res.read||S.read||{};
 let c=res.candidates||[];
 if(!c.length&&(res.sources||[]).length){
  c=res.sources.slice(0,4).map(s=>({name:S.read.name||'',number:S.read.number||'',series:S.read.series||'',variant:'',exclusive:'',url:s.url,reachable:s.reachable,title:s.title}));
 }
 S.cands=c;
 S.sel=new Set(c.length===1?[0]:[]);
}
async function handleFile(f){
 try{
  const raw=await readFile(f);
  S.photo=await fitImage(raw,1280);
  working('Reading the box and searching the web\u2026');
  const res=await api('/api/identify',{method:'POST',body:JSON.stringify({image:S.photo})},75000);
  takeResult(res);
  results();
 }catch(e){fail(e.message)}
}
async function runSearch(q){
 q=String(q||'').trim();
 if(!q){searchForm('Type a name or number first.');return}
 S.photo=null;
 working('Searching for \u201c'+q+'\u201d\u2026');
 try{
  const res=await api('/api/search?q='+encodeURIComponent(q),null,75000);
  S.read={search_query:q};
  takeResult(res);
  results();
 }catch(e){fail(e.message)}
}

function dupOf(c){
 const num=String(c.number||'').replace(/\D/g,''),n=norm(c.name).split(' ')[0];
 if(!num)return false;
 return items.some(i=>String(i.number)===num&&n&&norm(i.name).indexOf(n)>=0);
}
function thumb(c){
 if(c.images&&c.images.length)return "<img src='/api/img?u="+encodeURIComponent(c.images[0])+"'>";
 if(c.imgState==='none')return 'No images found';
 return c.url?'Loading\u2026':'No page found';
}
function selLabel(){
 const n=S.sel.size;
 return n?('Add '+n+' Selected'):'Tick The Ones You Own';
}
function results(){
 const r=S.read||{};
 const chips=[r.name,r.number?('#'+r.number):'',r.series].concat(r.stickers||[],r.chase_clues||[]).filter(Boolean);
 const cards=S.cands.map((c,i)=>{
  const dup=dupOf(c);
  return "<div class='sn-c"+(S.sel.has(i)?' on':'')+"' data-i='"+i+"' role='button'><div class='sn-th' id='snT"+i+"'>"+thumb(c)+"</div><div class='sn-m'><div class='t'>"+esc(c.name||'Unnamed')+(c.number?' \u00b7 #'+esc(c.number):'')+"</div><div class='s'>"+esc([c.series,c.variant,c.exclusive].filter(Boolean).join(' \u00b7 '))+"</div><div class='s'>"+esc(host(c.url))+(c.url&&!c.reachable?' \u00b7 page may block images':'')+"</div>"+(dup?"<div class='w'>Already in your collection</div>":'')+"</div><div class='sn-ck'>"+(S.sel.has(i)?'\u2713':'')+"</div></div>";
 }).join('');
 shell('Pick Your Pop',
  (S.photo?"<img class='sn-photo' src='"+S.photo+"'>":'')+
  (chips.length?"<div class='note'>What I read:</div><div class='sn-read'>"+chips.map(x=>"<span>"+esc(x)+"</span>").join('')+"</div>":'')+
  seg()+
  (S.cands.length?"<div class='note' style='margin-bottom:10px'>Compare the pictures with your Pop and tick the version you have. Tick two if you own two versions.</div>"+cards:"<div class='sn-err'>I could not find a match. Try a search below or add it manually.</div>")+
  "<div class='sn-q'><input id='snQ' value='"+esc(r.search_query||[r.name,r.number].filter(Boolean).join(' '))+"' placeholder='Search again' autocomplete='off'><button class='btn sec' type='button' data-act='search'>Search</button></div>"+
  "<div id='snMsg' class='sn-err' style='display:none'></div>"+
  "<div class='sn-foot'><button class='btn full' id='snAdd' type='button' data-act='add'>"+selLabel()+"</button><button class='btn sec full' type='button' data-a='man'>Add Manually Instead</button></div>");
 S.cands.forEach((c,i)=>loadThumb(c,i));
}
function loadThumb(c,i){
 if(!c.url||c.images||c.loading||c.imgState==='none')return;
 c.loading=true;
 api('/api/images?u='+encodeURIComponent(c.url),null,30000).then(r=>{
  c.images=(r.images||[]).length?r.images:null;
  if(!c.images){c.imgState='none';c.imgErr=r.error||''}
 }).catch(e=>{c.imgState='none';c.imgErr=e.message}).finally(()=>{
  c.loading=false;
  const t=g('snT'+i);
  if(t)t.innerHTML=thumb(c);
 });
}

async function imagesFor(c){
 if(c.images&&c.images.length)return c.images;
 if(!c.url)return [];
 try{const r=await api('/api/images?u='+encodeURIComponent(c.url),null,30000);return r.images||[]}catch(e){return []}
}
async function makeItem(c){
 const list=await imagesFor(c);
 let imgs=[];
 for(const u of list.slice(0,5)){
  try{
   const r=await fetch('/api/img?u='+encodeURIComponent(u));
   if(!r.ok)continue;
   const b=await r.blob();
   imgs.push(await fitImage(await readFile(b),520));
  }catch(e){}
 }
 if(!imgs.length&&S.photo)imgs.push(await fitImage(S.photo,520));
 const size=a=>a.reduce((t,p)=>t+String(p).length,0);
 while(imgs.length>1&&size(imgs)>900*1024)imgs.pop();
 const rd=S.read||{};
 const nm=String(c.name||rd.name||'').trim();
 const num=String(c.number||rd.number||'').replace(/\D/g,'');
 const series=String(c.series||rd.series||'').trim();
 const vtxt=String(c.variant||'')+' '+String(c.name||'');
 const chase=/chase/i.test(vtxt)&&!/non[- ]?chase/i.test(vtxt);
 const plain=/^(regular|common|standard|non[- ]?chase)?$/i.test(String(c.variant||'').trim());
 const notes=[c.exclusive,(chase||plain)?'':c.variant].filter(Boolean).join(' \u00b7 ');
 const it=Object.assign(blank(),{name:nm||'(no name)',number:num,collection:series,theme:guessTheme(series+' '+nm),type:chase?'CHASE':'COMMON',notes:notes,status:S.want?'want':'own'});
 if(imgs.length){it.photo=imgs[0];if(imgs.length>1)it.photos=imgs.slice(1,5)}
 if(!nm||!num)it.review=true;
 return it;
}
async function importSel(){
 const picks=[...S.sel].sort((a,b)=>a-b).map(i=>S.cands[i]).filter(Boolean);
 if(!picks.length){
  const m=g('snMsg');
  if(m){m.style.display='block';m.textContent='Tick at least one Pop first.'}
  return;
 }
 working('Adding '+picks.length+' Pop'+(picks.length>1?'s':'')+' and copying images\u2026');
 const made=[];
 try{
  for(const c of picks)made.push(await makeItem(c));
  made.forEach(it=>items.push(it));
  await save();
  made.forEach(it=>markDirty(it.id,'u'));
  cloudPush(made).catch(()=>{});
  render();
  const p=document.getElementById('prog');
  if(p)p.textContent='Added '+made.length+' Pop'+(made.length>1?'s':'')+' to your '+(S.want?'wishlist':'collection')+'.';
  dlg().close();
 }catch(e){
  fail('Could not add: '+e.message);
 }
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
 const card=t.closest('.sn-c');
 if(card){
  const i=+card.dataset.i;
  if(S.sel.has(i))S.sel.delete(i);else S.sel.add(i);
  card.classList.toggle('on',S.sel.has(i));
  const ck=card.querySelector('.sn-ck');
  if(ck)ck.textContent=S.sel.has(i)?'\u2713':'';
  const a=g('snAdd');
  if(a)a.textContent=selLabel();
  return;
 }
 const a=t.closest('[data-a]');
 if(a){
  const k=a.dataset.a;
  if(k==='cam'){const f=g('snCam');if(f)f.click()}
  else if(k==='pick'){const f=g('snPick');if(f)f.click()}
  else if(k==='find')searchForm('');
  else if(k==='man')manual();
  else if(k==='menu')menu();
  return;
 }
 const act=t.closest('[data-act]');
 if(act){
  if(act.dataset.act==='search'){const q=g('snQ');runSearch(q?q.value:'')}
  else if(act.dataset.act==='add')importSel();
 }
}
function onChange(e){
 const t=e.target;
 if(t&&(t.id==='snCam'||t.id==='snPick')){
  const f=t.files&&t.files[0];
  if(f)handleFile(f);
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
