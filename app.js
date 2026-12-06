const $=s=>document.querySelector(s);
const idb=new Promise((ok,no)=>{const r=indexedDB.open('funko',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const kvGet=async k=>{const db=await idb;return new Promise(ok=>{const q=db.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>ok(q.result)})};
const kvSet=async(k,v)=>{const db=await idb;return new Promise(ok=>{const t=db.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=ok})};
let items=[],F={theme:'',collection:'',type:''};
const save=()=>kvSet('items',items);
const money=n=>n===''||n==null||isNaN(n)?'—':'$'+Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const esc=s=>String(s??'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])).replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const COLORS={ANIME:'#8b5cf6',DISNEY:'#38bdf8',SANRIO:'#f472b6',HEROES:'#ef4444',MOVIES:'#f59e0b',SPORTS:'#22c55e',OTHER:'#94a3b8'};
const color=t=>COLORS[String(t||'').toUpperCase()]||'#64748b';
const blank=()=>({id:crypto.randomUUID(),theme:'',collection:'',name:'',number:'',type:'COMMON',value:'',notes:'',added:Date.now(),updated:Date.now()});
const val=i=>parseFloat(i.value)||0;
const uniq=(list,k)=>[...new Set(list.map(i=>i[k]).filter(Boolean))].sort((a,b)=>String(a).localeCompare(String(b)));
const isChase=i=>/chase/i.test(((i.type||'')+' '+(i.notes||'')).replace(/non[- ]?chase/gi,''));
const isPng=p=>String(p||'').startsWith('data:image/png');
const migrate=l=>l.map(i=>('theme' in i)?i:Object.assign(blank(),i,{collection:i.franchise||'',type:String(i.rarity||'COMMON').toUpperCase()}));
const APP_VER='2026-12-06.1';
$('#sort').insertAdjacentHTML('beforeend',`<option value='nophoto'>No photo first</option>`);

const ICON_SVG=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512'><defs><linearGradient id='bg' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#3b82f6'/><stop offset='1' stop-color='#7c3aed'/></linearGradient><linearGradient id='hd' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#ffffff'/><stop offset='1' stop-color='#dfe3ee'/></linearGradient></defs><rect width='512' height='512' fill='url(#bg)'/><ellipse cx='256' cy='452' rx='128' ry='20' fill='#000' opacity='.28'/><rect x='170' y='396' width='64' height='44' rx='20' fill='#1f1147'/><rect x='278' y='396' width='64' height='44' rx='20' fill='#1f1147'/><rect x='194' y='318' width='124' height='96' rx='30' fill='#ff8a00'/><rect x='122' y='70' width='268' height='266' rx='96' fill='url(#hd)'/><circle cx='204' cy='200' r='34' fill='#14102e'/><circle cx='308' cy='200' r='34' fill='#14102e'/><circle cx='216' cy='186' r='11' fill='#fff'/><circle cx='320' cy='186' r='11' fill='#fff'/></svg>`;
$('#lgLogo').src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(ICON_SVG);
(()=>{
 const img=new Image();
 img.onload=()=>{
  const c=document.createElement('canvas');c.width=c.height=180;c.getContext('2d').drawImage(img,0,0,180,180);
  const u=c.toDataURL('image/png');
  for(const rel of ['apple-touch-icon','icon']){let l=document.querySelector(`link[rel='${rel}']`);if(!l){l=document.createElement('link');l.rel=rel;document.head.appendChild(l)}l.href=u}
 };
 img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(ICON_SVG);
})();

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
function priceStats(found){
 const a=[...found].sort((x,y)=>y.date-x.date).slice(0,10).map(c=>c.price);
 if(!a.length)return null;
 const s=[...a].sort((x,y)=>x-y),b=s.length>=6?s.slice(1,-1):s,m=s.length>>1;
 return {avg:b.reduce((t,v)=>t+v,0)/b.length,med:s.length%2?s[m]:(s[m-1]+s[m])/2,n:a.length,min:s[0],max:s[s.length-1]};
}
function ebayUrl(i){
 const t=((i.type||'')+' '+(i.notes||'')).toLowerCase().replace(/non[- ]?chase/g,'');
 const p=['funko pop',i.name,i.number?'#'+i.number:'',/^other$/i.test(i.collection||'')?'':i.collection];
 p.push(/chase/.test(t)?'chase':'-chase');
 if(/flocked/.test(t))p.push('flocked');
 if(/glow|gitd/.test(t))p.push('glow');
 if(/metallic/.test(t))p.push('metallic');
 if(/jumbo/.test(t))p.push('jumbo');
 p.push('-lot -custom -bundle -protector');
 return 'https://www.ebay.com/sch/i.html?_nkw='+encodeURIComponent(p.filter(Boolean).join(' '))+'&LH_Sold=1&LH_Complete=1&_sop=13&_sacat=0';
}

const loadImg=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('Could not read this image.'));i.src=src});
function cutCanvas(c){
 const w=c.width,h=c.height,x=c.getContext('2d'),im=x.getImageData(0,0,w,h),d=im.data;
 const isBg=p=>{const r=d[p],g=d[p+1],b=d[p+2];return r>=228&&g>=228&&b>=228&&Math.max(r,g,b)-Math.min(r,g,b)<=22};
 let edge=0,white=0;
 for(let i=0;i<w;i++){for(const j of [0,h-1]){edge++;if(isBg((j*w+i)*4))white++}}
 for(let j=0;j<h;j++){for(const i of [0,w-1]){edge++;if(isBg((j*w+i)*4))white++}}
 if(white/edge<0.85)return null;
 const bg=new Uint8Array(w*h),st=[];
 const push=(i,j)=>{const q=j*w+i;if(!bg[q]&&isBg(q*4)){bg[q]=1;st.push(q)}};
 for(let i=0;i<w;i++){push(i,0);push(i,h-1)}
 for(let j=0;j<h;j++){push(0,j);push(w-1,j)}
 while(st.length){const q=st.pop(),i=q%w,j=(q-i)/w;if(i>0)push(i-1,j);if(i<w-1)push(i+1,j);if(j>0)push(i,j-1);if(j<h-1)push(i,j+1)}
 let minX=w,minY=h,maxX=-1,maxY=-1;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const q=j*w+i,p=q*4;
  if(bg[q]){d[p+3]=0;continue}
  const near=(i>0&&bg[q-1])||(i<w-1&&bg[q+1])||(j>0&&bg[q-w])||(j<h-1&&bg[q+w]);
  if(near){const m=Math.min(d[p],d[p+1],d[p+2]);if(m>190)d[p+3]=Math.round(255*(1-Math.min(1,(m-190)/65)))}
  if(d[p+3]>20){if(i<minX)minX=i;if(i>maxX)maxX=i;if(j<minY)minY=j;if(j>maxY)maxY=j}
 }
 if(maxX<0)return null;
 x.putImageData(im,0,0);
 const pad=4,sx=Math.max(0,minX-pad),sy=Math.max(0,minY-pad),sw=Math.min(w,maxX+pad+1)-sx,sh=Math.min(h,maxY+pad+1)-sy;
 if(sw*sh<w*h*0.04)return null;
 const o=document.createElement('canvas');o.width=sw;o.height=sh;o.getContext('2d').drawImage(c,sx,sy,sw,sh,0,0,sw,sh);
 return o.toDataURL('image/png');
}
async function fitImage(src,max=520){
 const img=await loadImg(src);
 const k=Math.min(1,max/Math.max(img.width,img.height));
 const w=Math.max(1,Math.round(img.width*k)),h=Math.max(1,Math.round(img.height*k));
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const x=c.getContext('2d',{willReadFrequently:true});
 x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(img,0,0,w,h);
 return cutCanvas(c)||c.toDataURL('image/jpeg',.82);
}
async function clipImage(){
 if(!navigator.clipboard||!navigator.clipboard.read)throw new Error('Paste is not supported here. Use Add photo instead.');
 const list=await navigator.clipboard.read();
 for(const c of list){const t=c.types.find(x=>x.startsWith('image/'));if(t)return fitImage(URL.createObjectURL(await c.getType(t)))}
 throw new Error('No image on the clipboard. Press and hold an image online, tap Copy, then try again.');
}

function fillSel(id,label,vals,cur){$(id).innerHTML=`<option value=''>${label}</option>`+vals.map(v=>`<option value='${esc(v)}'${v===cur?' selected':''}>${esc(v)}</option>`).join('')}
function filtered(){
 const q=$('#q').value.toLowerCase().trim();
 return items.filter(i=>(!F.theme||i.theme===F.theme)&&(!F.collection||i.collection===F.collection)&&(!F.type||i.type===F.type)&&(!q||[i.name,i.collection,i.theme,i.type,i.notes,i.number].join(' ').toLowerCase().includes(q)));
}
function view(){
 const l=filtered(),s=$('#sort').value;
 l.sort((a,b)=>s==='value'?val(b)-val(a):s==='number'?(parseFloat(a.number)||1e9)-(parseFloat(b.number)||1e9):s==='added'?b.added-a.added:s==='review'?(!!b.review-!!a.review)||a.name.localeCompare(b.name):s==='nophoto'?(!!a.photo-!!b.photo)||a.name.localeCompare(b.name):a.name.localeCompare(b.name));
 return l;
}
function render(){
 if(F.collection&&!items.some(i=>i.collection===F.collection&&(!F.theme||i.theme===F.theme)))F.collection='';
 fillSel('#fTheme','All themes',uniq(items,'theme'),F.theme);
 fillSel('#fColl','All collections',uniq(items.filter(i=>!F.theme||i.theme===F.theme),'collection'),F.collection);
 fillSel('#fType','All types',uniq(items,'type'),F.type);
 const l=view();
 const tv=items.reduce((t,i)=>t+val(i),0),fv=l.reduce((t,i)=>t+val(i),0),ph=items.filter(i=>i.photo).length;
 $('#sub').textContent=items.length?`${items.length} Pops · ${ph} with photos`:'Your collection';
 $('#stats').innerHTML=`<div><b>${items.length}</b>Pops</div><div><b>${money(tv)}</b>Total value</div><div><b>${money(items.length?tv/items.length:0)}</b>Average</div>`;
 $('#flt').textContent=l.length!==items.length?`Showing ${l.length} of ${items.length} · ${money(fv)}`:'';
 $('#list').innerHTML=l.map(i=>`<div class='item' data-id='${i.id}'>${i.photo?`<img class='thumb${isPng(i.photo)?'':' jpg'}' src='${i.photo}'>`:`<div class='dot' style='background:${color(i.theme)}'>${esc((i.name||'?').trim().charAt(0).toUpperCase())}</div>`}<div class='m'><div class='t'>${esc(i.name)}</div><div class='s'>${i.number?'#'+esc(i.number)+' · ':''}${esc(i.collection)}</div><div class='chips'>${i.review?`<span class='tag rev'>CHECK</span>`:''}${isChase(i)?`<span class='tag chase'>${esc(i.type&&/chase/i.test(i.type)?i.type:'CHASE')}</span>`:(i.type&&i.type!=='COMMON'?`<span class='tag'>${esc(i.type)}</span>`:'')}${i.notes?`<span class='tag n'>${esc(i.notes)}</span>`:''}</div></div><div class='val'>${money(i.value)}</div></div>`).join('')||`<div class='empty'>${items.length?'No Pops match these filters.':`No Pops yet.<br><br><label class='btn'>Import your Excel file<input type='file' class='impX' accept='.xlsx,.xls,.csv' hidden></label><br><br>or tap ＋ to add one.`}</div>`;
}

let syncing=false,mods=null;
const FB_CONFIG={apiKey:'AIzaSyDR_WNJmS5SyF21b_ZpCauo32nPg-ooSMA',authDomain:'funko-collection.firebaseapp.com',projectId:'funko-collection',storageBucket:'funko-collection.firebasestorage.app',messagingSenderId:'320236616944',appId:'1:320236616944:web:94494693464ffb12509635'};
const cloudOn=()=>!!localStorage.getItem('funko_acct');
async function fbMods(){
 if(mods)return mods;
 const B='https://www.gstatic.com/firebasejs/10.14.1/';
 const A=await import(B+'firebase-app.js'),Au=await import(B+'firebase-auth.js'),F2=await import(B+'firebase-firestore.js');
 const app=A.initializeApp(FB_CONFIG),auth=Au.getAuth(app);
 await new Promise(ok=>{const un=Au.onAuthStateChanged(auth,()=>{un();ok()})});
 mods={Au,F:F2,auth,db:F2.getFirestore(app)};
 return mods;
}
async function fbInit(){
 const m=await fbMods();
 if(!m.auth.currentUser)throw new Error('Please sign in (Settings, Account and sync).');
 return {F:m.F,db:m.db,uid:m.auth.currentUser.uid};
}
const clean=o=>JSON.parse(JSON.stringify(o));
async function cloudPush(list){
 if(!cloudOn()||!list.length)return;
 const f=await fbInit();
 for(let i=0;i<list.length;i+=10){
  const b=f.F.writeBatch(f.db);
  list.slice(i,i+10).forEach(it=>b.set(f.F.doc(f.db,'users',f.uid,'pops',it.id),clean(it)));
  await b.commit();
 }
}
async function cloudRemove(ids){
 if(!cloudOn()||!ids.length)return;
 const f=await fbInit();
 for(let i=0;i<ids.length;i+=40){
  const b=f.F.writeBatch(f.db);
  ids.slice(i,i+40).forEach(id=>b.set(f.F.doc(f.db,'users',f.uid,'pops',id),{id,deleted:true,updated:Date.now()}));
  await b.commit();
 }
}
async function cloudPull(since=0){
 const f=await fbInit();
 const col=f.F.collection(f.db,'users',f.uid,'pops');
 const q=since?f.F.query(col,f.F.where('updated','>',since)):col;
 const s=await f.F.getDocs(q);
 return s.docs.map(d=>d.data());
}
const lastPull=()=>+localStorage.getItem('funko_pull')||0;
const dirtyGet=()=>{try{return JSON.parse(localStorage.getItem('funko_dirty')||'{}')}catch{return {}}};
const markDirty=(id,k)=>{const o=dirtyGet();o[id]=k;localStorage.setItem('funko_dirty',JSON.stringify(o))};
let flushing=false;
async function flushDirty(){
 if(!cloudOn()||flushing)return;
 const o=dirtyGet(),ids=Object.keys(o);
 if(!ids.length)return;
 flushing=true;
 try{
  await cloudPush(items.filter(i=>o[i.id]==='u'));
  await cloudRemove(ids.filter(id=>o[id]==='d'));
  const n=dirtyGet();ids.forEach(id=>{if(n[id]===o[id])delete n[id]});
  localStorage.setItem('funko_dirty',JSON.stringify(n));
 }finally{flushing=false}
}
async function syncNow(full){
 if(syncing)return;
 const msg=t=>{const e=$('#syncMsg');if(e)e.textContent=t;$('#prog').textContent=t};
 if(!cloudOn()){msg('Not signed in.');return}
 syncing=true;
 try{
  await flushDirty();
  const since=full?0:Math.max(0,lastPull()-60000);
  if(!since)msg('Syncing…');
  const raw=await cloudPull(since);
  const dead=new Set(raw.filter(r=>r.deleted).map(r=>r.id));
  const remote=migrate(raw.filter(r=>!r.deleted));
  const map=new Map(items.map(i=>[i.id,i]));
  let changed=0;
  dead.forEach(id=>{if(map.delete(id))changed++});
  remote.forEach(r=>{const l=map.get(r.id);if(!l||(r.updated||0)>(l.updated||0)){map.set(r.id,r);changed++}});
  items=[...map.values()];
  let up=[];
  if(!since){
   const rm=new Map(remote.map(r=>[r.id,r]));
   up=items.filter(i=>{const r=rm.get(i.id);return !r||(i.updated||0)>(r.updated||0)});
   up.forEach(i=>{i.updated=Date.now()});
  }
  await save();render();
  if(up.length)await cloudPush(up);
  localStorage.setItem('funko_pull',String(Math.max(lastPull(),...raw.map(r=>r.updated||0),since?0:Date.now()-60000)));
  localStorage.setItem('funko_last',String(Date.now()));
  msg(since?(changed?`${changed} updates from your other devices`:''):`Synced ${items.length} Pops (${up.length} uploaded)`);
 }catch(e){msg('Sync failed: '+e.message)}
 syncing=false;
}
const autoSync=()=>{if(cloudOn()&&Date.now()-(+localStorage.getItem('funko_last')||0)>20000)syncNow(false)};
const push1=it=>{it.updated=Date.now();save();markDirty(it.id,'u');flushDirty().catch(()=>{$('#prog').textContent='Saved on this device. Will upload when you are back online.'})};
window.addEventListener('online',()=>{if(cloudOn())syncNow(false)});

let pendingVer=null;
async function checkUpdate(){
 try{
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),6000);
  const r=await fetch('app.js?nc='+Date.now(),{cache:'no-store',signal:ctl.signal});
  clearTimeout(tm);
  if(!r.ok)return 'err';
  const m=(await r.text()).match(/const APP_VER='([^']+)'/);
  if(m&&m[1]!==APP_VER){pendingVer=m[1];tryApply();return m[1]}
  return null;
 }catch{return 'err'}
}
async function reloadNow(){
 try{const k=await caches.keys();await Promise.all(k.map(x=>caches.delete(x)))}catch{}
 location.reload();
}
function tryApply(){
 if(!pendingVer||document.querySelector('dialog[open]'))return;
 if(sessionStorage.getItem('funko_upd')!==pendingVer){sessionStorage.setItem('funko_upd',pendingVer);reloadNow();return}
 if($('#updBar'))return;
 const b=document.createElement('button');
 b.id='updBar';b.textContent='Update ready. Tap to refresh';
 b.style.cssText='position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top) + 8px);z-index:99999;padding:12px;border:0;border-radius:14px;font-weight:700;background:linear-gradient(135deg,#ffb703,#fb8500);color:#1a1100;box-shadow:0 6px 20px #0008';
 b.onclick=reloadNow;
 document.body.appendChild(b);
}
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('close',()=>setTimeout(tryApply,400)));

const authErr=e=>({'auth/invalid-credential':'Wrong email or password.','auth/wrong-password':'Wrong email or password.','auth/user-not-found':'No account with that email.','auth/email-already-in-use':'That email already has an account. Tap Sign in instead.','auth/weak-password':'Password must be at least 6 characters.','auth/invalid-email':'That email does not look right.','auth/network-request-failed':'No connection. Try again when you are online.','auth/too-many-requests':'Too many tries. Wait a few minutes.','auth/operation-not-allowed':'Email and password sign-in is not turned on in Firebase.'}[e.code]||e.message);
const lgSay=(t,ok)=>{const m=$('#lgMsg');m.textContent=t;m.classList.toggle('ok',!!ok)};
let lgMode='in';
function setMode(m){
 lgMode=m;
 $('#tabIn').classList.toggle('on',m==='in');
 $('#tabNew').classList.toggle('on',m==='new');
 $('#lgConfWrap').hidden=m==='in';
 $('#lgForgot').hidden=m!=='in';
 $('#lgGo').textContent=m==='in'?'Sign in':'Create account';
 $('#lgPass').autocomplete=m==='in'?'current-password':'new-password';
 $('#lgPass').placeholder=m==='new'?'At least 6 characters':'';
 lgSay('');
}
function openLogin(){
 const l=$('#login');
 setMode('in');
 $('#lgEmail').value=localStorage.getItem('funko_acct')||'';
 $('#lgPass').value='';$('#lgPass2').value='';
 if(!l.open)l.showModal();
}
$('#login').addEventListener('cancel',e=>e.preventDefault());
async function doAuth(create){
 const email=$('#lgEmail').value.trim(),pw=$('#lgPass').value;
 if(!email||!pw){lgSay('Enter your email and password.');return}
 if(create&&pw!==$('#lgPass2').value){lgSay('The two passwords do not match.');return}
 lgSay(create?'Creating your account…':'Signing in…',true);
 try{
  const m=await fbMods();
  const cred=create?await m.Au.createUserWithEmailAndPassword(m.auth,email,pw):await m.Au.signInWithEmailAndPassword(m.auth,email,pw);
  const prev=localStorage.getItem('funko_uid');
  if(prev&&prev!==cred.user.uid&&items.length&&confirm(`This device has Pops from a different account. OK = replace them with the Pops in this account. Cancel = add them to this account.`)){items=[];await save();render()}
  localStorage.setItem('funko_uid',cred.user.uid);
  localStorage.setItem('funko_acct',email);
  localStorage.removeItem('funko_pull');
  $('#lgPass').value='';$('#lgPass2').value='';
  $('#login').close();
  syncNow(true);
 }catch(e){lgSay(authErr(e))}
}
$('#lgGo').onclick=()=>doAuth(lgMode==='new');
$('#tabIn').onclick=()=>setMode('in');
$('#tabNew').onclick=()=>setMode('new');
$('#lgEye').onclick=()=>{const p=$('#lgPass'),show=p.type==='password';p.type=show?'text':'password';$('#lgEye').textContent=show?'Hide':'Show'};
$('#login').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT')$('#lgGo').click()});
$('#lgSkip').onclick=()=>{sessionStorage.setItem('funko_skip','1');$('#login').close()};
$('#lgForgot').onclick=async()=>{
 const email=$('#lgEmail').value.trim();
 if(!email){lgSay('Type your email first.');return}
 try{const m=await fbMods();await m.Au.sendPasswordResetEmail(m.auth,email);lgSay('Password reset email sent. Check your inbox and spam folder.',true)}
 catch(e){lgSay(authErr(e))}
};
function showAcct(){
 const on=cloudOn();
 $('#acctMsg').textContent=on?'Signed in as '+localStorage.getItem('funko_acct'):'Not signed in. Your Pops are only on this device.';
 $('#acctBtn').textContent=on?'Sign out':'Sign in or create account';
 $('#syncNow').style.display=on?'':'none';
}
$('#acctBtn').onclick=async()=>{
 if(cloudOn()){
  if(!confirm('Sign out? Your Pops stay on this device, but syncing stops until you sign in again.'))return;
  try{const m=await fbMods();await m.Au.signOut(m.auth)}catch{}
  localStorage.removeItem('funko_acct');showAcct();
 }else{
  $('#settings').close();
  setTimeout(()=>{sessionStorage.removeItem('funko_skip');openLogin()},250);
 }
};
$('#syncNow').onclick=()=>syncNow(true);
async function startAuth(){
 localStorage.removeItem('funko_cfg');
 try{
  const m=await fbMods();
  const u=m.auth.currentUser;
  if(u){localStorage.setItem('funko_acct',u.email);localStorage.setItem('funko_uid',u.uid);syncNow(!lastPull())}
  else{localStorage.removeItem('funko_acct');if(!sessionStorage.getItem('funko_skip'))openLogin()}
 }catch(e){if(cloudOn())$('#prog').textContent='Offline. Changes will sync when you reconnect.'}
}

function loadXLSX(){return window.XLSX?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';s.onload=ok;s.onerror=()=>no(new Error('Could not load the Excel reader. Check your connection and try again.'));document.head.appendChild(s)})}
async function importSheet(file){
 await loadXLSX();
 const wb=XLSX.read(await file.arrayBuffer(),{type:'array'});
 let found=null;
 for(const n of wb.SheetNames){
  const a=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,defval:'',raw:true});
  const h=a.findIndex((r,i)=>i<15&&r.some(c=>/^\s*(funko name|name)\s*$/i.test(String(c))));
  if(h>=0){found={a,h};break}
 }
 if(!found)throw new Error('Could not find a header row with a FUNKO NAME column.');
 const head=found.a[found.h].map(c=>String(c).trim().toLowerCase());
 const col=(...names)=>head.findIndex(h=>names.includes(h));
 const ix={theme:col('theme'),collection:col('collection','series'),name:col('funko name','name'),number:col('number','#','no','no.'),type:col('type','rarity'),value:col('value','price'),notes:col('notes','note')};
 const out=[],miss={name:0,number:0,value:0};
 for(const r of found.a.slice(found.h+1)){
  if(!r.some(c=>String(c).trim()!==''))continue;
  const g=k=>ix[k]<0?'':r[ix[k]];
  const s=k=>String(g(k)??'').replace(/\s+/g,' ').trim();
  let num=g('number');num=num===''?'':String(num).replace(/\.0+$/,'').trim();
  let v=g('value');v=typeof v==='number'?v:parseFloat(String(v).replace(/[$,\s]/g,''));
  const it=Object.assign(blank(),{theme:s('theme').toUpperCase(),collection:s('collection'),name:s('name'),number:num,type:s('type').toUpperCase(),value:isNaN(v)?'':v,notes:s('notes')});
  let bad=false;
  if(!it.name){miss.name++;it.name='(no name)';bad=true}
  if(!num){miss.number++;bad=true}
  if(it.value===''){miss.value++;bad=true}
  if(bad)it.review=true;
  out.push(it);
 }
 return {out,miss};
}
async function doImport(e){
 const f=e.target.files[0];if(!f)return;
 const say=t=>{$('#prog').textContent=t;const m=$('#impMsg');if(m)m.textContent=t};
 try{
  say('Reading file…');
  const {out,miss}=await importSheet(f);
  if(!out.length)throw new Error('No rows found under the header.');
  let replace=true;
  if(items.length)replace=confirm(`Found ${out.length} Pops. OK = replace your current ${items.length}. Cancel = add them to your collection.`);
  items=replace?out:[...items,...out];
  await save();render();
  const warn=[miss.name&&`${miss.name} without a name`,miss.number&&`${miss.number} without a number`,miss.value&&`${miss.value} without a value`].filter(Boolean);
  say(`Imported ${out.length} Pops, total value ${money(out.reduce((t,i)=>t+val(i),0))}.`+(warn.length?' Marked CHECK: '+warn.join(', ')+'.':''));
  if(cloudOn()){
   try{await cloudPush(out);if(replace){const keep=new Set(out.map(i=>i.id));const remote=(await cloudPull(0)).filter(r=>!r.deleted);await cloudRemove(remote.map(r=>r.id).filter(id=>!keep.has(id)))}}
   catch(er){say('Imported, but cloud sync failed: '+er.message)}
  }
 }catch(err){say('Import failed: '+err.message)}
 e.target.value='';
}
document.addEventListener('change',e=>{if(e.target.classList&&e.target.classList.contains('impX'))doImport(e)});

function download(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click()}
function csvCell(v){const Q=String.fromCharCode(34),s=String(v??'');return s.includes(Q)||s.includes(',')||s.includes('\n')?Q+s.split(Q).join(Q+Q)+Q:s}
function exportCSV(){
 const rows=[['THEME','COLLECTION','FUNKO NAME','NUMBER','TYPE','VALUE','NOTES'],...items.map(i=>[i.theme,i.collection,i.name,i.number,i.type,i.value,i.notes])];
 download('funko-collection.csv','\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n'),'text/csv');
}

let pushed=false;
function openSheet(d){if(d.open)return;d.showModal();history.pushState({s:1},'');pushed=true}
window.addEventListener('popstate',()=>{pushed=false;document.querySelectorAll('dialog[open]:not(#login)').forEach(x=>x.close())});
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('close',()=>{if(pushed){pushed=false;history.back()}}));
$('#dlg').addEventListener('close',()=>{try{sessionStorage.removeItem('funko_draft')}catch{}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-back]');if(b)b.closest('dialog').close()});
let tr=null,sx=0,sy=0,dx=0;
document.addEventListener('touchstart',e=>{
 const d=document.querySelector('dialog[open]');if(!d||d.id==='login'){tr=null;return}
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

function openEditor(src,forceNew){
 const isNew=!!forceNew||!src;
 const it=src?JSON.parse(JSON.stringify(src)):blank();
 const d=$('#dlg');
 const dl=(id,k)=>`<datalist id='${id}'>${uniq(items,k).map(v=>`<option value='${esc(v)}'>`).join('')}</datalist>`;
 const photoHtml=()=>it.photo?`<img class='${isPng(it.photo)?'':'jpg'}' src='${it.photo}'>`:`<div class='ph'>No photo</div>`;
 d.innerHTML=`<div class='sheet'>
 <div class='sh'><button class='back' data-back>‹ Back</button><b>${isNew?'New Pop':'Pop details'}</b><button id='sv' class='save'>Save</button></div>
 <div class='pad'>
 <div id='photo' class='photo'>${photoHtml()}</div>
 <div class='row'><label class='btn sec'>📷 Add photo<input type='file' id='ph' accept='image/*' hidden></label><button class='btn sec' id='pasteImg'>📋 Paste image</button></div>
 <div class='row'><button class='btn sec' id='findImg'>🔎 Find online</button><button class='btn sec' id='rmImg'>Remove photo</button></div>
 <div id='pmsg' class='note'></div>
 <div class='note' style='margin-bottom:10px'>On a computer: copy an image and press Ctrl+V (Cmd+V on Mac), or drag an image file onto the photo.</div>
 <div class='card'>
 <label>Funko name<input id='f_name' value='${esc(it.name)}' autocomplete='off'></label>
 <div class='row'><label>Number<input id='f_number' inputmode='numeric' value='${esc(it.number)}'></label><label>Value ($)<input id='f_value' inputmode='decimal' value='${esc(it.value)}'></label></div>
 <div class='row'><label>Theme<input id='f_theme' list='dl_theme' value='${esc(it.theme)}' autocomplete='off'></label><label>Type<input id='f_type' list='dl_type' value='${esc(it.type)}' autocomplete='off'></label></div>
 <label>Collection<input id='f_collection' list='dl_coll' value='${esc(it.collection)}' autocomplete='off'></label>
 <label>Notes<input id='f_notes' list='dl_notes' value='${esc(it.notes)}' autocomplete='off'></label>
 ${dl('dl_theme','theme')}${dl('dl_type','type')}${dl('dl_coll','collection')}${dl('dl_notes','notes')}
 </div>
 <h3>Update value from eBay</h3>
 <div class='card'>
 <button class='btn full' id='ebay' style='margin-top:0'>🔎 Open eBay sold listings</button>
 <div class='note' style='margin:10px 0'>On the eBay page: press and hold the text, choose Select All, then Copy. Come back here and paste below.</div>
 <textarea id='paste' rows='3' placeholder='Paste eBay sold results here'></textarea>
 <button class='btn sec full' id='calc'>Calculate average</button>
 <div id='res'></div>
 </div>
 ${isNew?'':`<button id='svn' class='btn full'>Save and next without photo</button><button id='rm' class='btn sec full'>Delete this Pop</button>`}
 </div></div>`;
 const read=()=>{
  ['name','number','collection','notes'].forEach(k=>it[k]=$('#f_'+k).value.trim());
  it.theme=$('#f_theme').value.trim().toUpperCase();it.type=$('#f_type').value.trim().toUpperCase();
  const v=$('#f_value').value.replace(/[$,\s]/g,'');it.value=v===''?'':(parseFloat(v)||0);
 };
 const saveDraft=()=>{read();try{sessionStorage.setItem('funko_draft',JSON.stringify({it,isNew,paste:$('#paste').value}))}catch{}};
 d.oninput=saveDraft;
 const setPhoto=async fn=>{
  const m=$('#pmsg');
  try{m.textContent='Working…';it.photo=await fn();$('#photo').innerHTML=photoHtml();m.textContent=isPng(it.photo)?'Photo added with the background removed. Tap Save.':'Photo added. The background was not plain white, so it was kept. Tap Save.';saveDraft()}
  catch(e){m.textContent=e.message}
 };
 $('#ph').onchange=e=>{const f=e.target.files[0];if(f)setPhoto(()=>fitImage(URL.createObjectURL(f)));e.target.value=''};
 $('#pasteImg').onclick=()=>setPhoto(clipImage);
 document.onpaste=e=>{
  if(!d.open)return;
  const f=[...(e.clipboardData?e.clipboardData.files:[])].find(x=>x.type.startsWith('image/'));
  if(f){e.preventDefault();setPhoto(()=>fitImage(URL.createObjectURL(f)))}
 };
 const ph=$('#photo');
 ph.ondragover=e=>e.preventDefault();
 ph.ondrop=e=>{e.preventDefault();const f=[...e.dataTransfer.files].find(x=>x.type.startsWith('image/'));if(f)setPhoto(()=>fitImage(URL.createObjectURL(f)))};
 $('#findImg').onclick=()=>{read();window.open('https://www.google.com/search?tbm=isch&q='+encodeURIComponent(['funko pop',it.name,it.number?'#'+it.number:'',it.collection].filter(Boolean).join(' ')),'_blank')};
 $('#rmImg').onclick=()=>{delete it.photo;$('#photo').innerHTML=photoHtml();$('#pmsg').textContent='Photo removed. Tap Save.';saveDraft()};
 $('#ebay').onclick=()=>{saveDraft();read();window.open(ebayUrl(it),'_blank')};
 $('#calc').onclick=()=>{
  const f=parseSold($('#paste').value),s=priceStats(f);
  if(!s){$('#res').textContent='No sold prices found. Copy the whole eBay results page and paste it here.';return}
  $('#res').innerHTML=`Found ${f.length} sales. Average of latest ${s.n}: <b>${money(s.avg)}</b> · median ${money(s.med)} · range ${money(s.min)} to ${money(s.max)}${s.n>=6?' (highest and lowest dropped)':''}<button class='btn full' id='use'>Use ${money(s.avg)} as value</button>`;
  $('#use').onclick=()=>{$('#f_value').value=s.avg.toFixed(2);$('#res').textContent='Value filled in. Tap Save.';saveDraft()};
 };
 const commit=()=>{
  read();
  if(!it.name){alert('Name required');return false}
  if(isNew&&it.number&&items.some(x=>x.number===it.number&&x.name.toLowerCase()===it.name.toLowerCase())&&!confirm('You already have a Pop with this name and number. Add another copy?'))return false;
  it.review=false;
  if(isNew)items.push(it);else items=items.map(x=>x.id===it.id?it:x);
  push1(it);render();return true;
 };
 $('#sv').onclick=()=>{if(commit())d.close()};
 if($('#svn'))$('#svn').onclick=()=>{
  if(!commit())return;
  const o=view(),k=o.findIndex(x=>x.id===it.id);
  const nx=o.slice(k+1).find(x=>!x.photo)||o.find(x=>!x.photo&&x.id!==it.id);
  if(nx)openEditor(nx);else d.close();
 };
 if($('#rm'))$('#rm').onclick=()=>{if(confirm('Delete this Pop?')){items=items.filter(x=>x.id!==it.id);save();if(cloudOn()){markDirty(it.id,'d');flushDirty().catch(()=>{})}render();d.close()}};
 openSheet(d);
}

function openInfo(){
 const d=$('#info');
 const total=items.reduce((t,i)=>t+val(i),0);
 const by=k=>{const m={};items.forEach(i=>{const key=i[k]||'(none)';m[key]=m[key]||{n:0,v:0};m[key].n++;m[key].v+=val(i)});return Object.entries(m).sort((a,b)=>b[1].v-a[1].v)};
 const rows=k=>by(k).map(([n,o])=>`<div class='comp'><span>${esc(n)} <span class='note'>(${o.n})</span></span><span>${money(o.v)}</span></div>`).join('');
 const top=[...items].sort((a,b)=>val(b)-val(a)).slice(0,10).map(i=>`<div class='comp'><span>${esc(i.name)} <span class='note'>${i.number?'#'+esc(i.number):''}</span></span><span>${money(i.value)}</span></div>`).join('');
 const nov=items.filter(i=>i.value===''||i.value==null).length;
 d.innerHTML=`<div class='sheet'><div class='sh'><button class='back' data-back>‹ Back</button><b>Collection summary</b><span class='sp'></span></div><div class='pad'>
 <div class='card price'><div class='big'>${money(total)}</div><div class='note'>${items.length} Pops · ${nov} without a value</div></div>
 <h3>By theme</h3><div class='card'>${rows('theme')||'<span class=\'note\'>Nothing yet</span>'}</div>
 <h3>By collection</h3><div class='card'>${rows('collection')||'<span class=\'note\'>Nothing yet</span>'}</div>
 <h3>By type</h3><div class='card'>${rows('type')||'<span class=\'note\'>Nothing yet</span>'}</div>
 <h3>Most valuable</h3><div class='card'>${top||'<span class=\'note\'>Nothing yet</span>'}</div>
 </div></div>`;
 openSheet(d);
}

$('#settings .pad').insertAdjacentHTML('afterbegin',`<div class='card'><b>Photos</b><div class='note' style='margin:6px 0'>Remove the white background from photos you already added.</div><button type='button' class='btn sec full' id='cutAll'>Remove white backgrounds</button><div id='cutMsg'></div></div>`);
$('#settings .pad').insertAdjacentHTML('beforeend',`<div class='card'><b>App version</b><div class='note' style='margin:6px 0'>Version ${APP_VER}</div><button type='button' class='btn sec full' id='chkUpd'>Check for updates</button><div id='updMsg' class='note' style='margin-top:8px'></div></div>`);
$('#chkUpd').onclick=async()=>{
 const m=$('#updMsg');m.textContent='Checking…';
 const v=await checkUpdate();
 m.textContent=v==='err'?'Could not check. You may be offline.':v?'Update found. The app refreshes when you close Settings.':'You have the latest version.';
};
$('#cutAll').onclick=async()=>{
 const m=$('#cutMsg'),todo=items.filter(i=>i.photo&&!isPng(i.photo));
 let n=0;
 for(const it of todo){
  try{
   const img=await loadImg(it.photo),c=document.createElement('canvas');c.width=img.width;c.height=img.height;
   const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0);
   const o=cutCanvas(c);if(o){it.photo=o;it.updated=Date.now();n++}
  }catch{}
  m.textContent=`Working… ${n} updated`;
  await new Promise(r=>setTimeout(r));
 }
 await save();render();
 m.textContent=`Done. ${n} of ${todo.length} photos updated (the rest do not have a plain white background).`;
 if(n&&cloudOn())cloudPush(items.filter(i=>isPng(i.photo))).catch(()=>{});
};

$('#add').onclick=()=>openEditor();
$('#infoBtn').onclick=openInfo;
$('#list').onclick=e=>{const c=e.target.closest('.item');if(c)openEditor(items.find(i=>i.id===c.dataset.id))};
$('#q').oninput=render;$('#sort').onchange=render;
$('#fTheme').onchange=e=>{F.theme=e.target.value;F.collection='';render()};
$('#fColl').onchange=e=>{F.collection=e.target.value;render()};
$('#fType').onchange=e=>{F.type=e.target.value;render()};
$('#gear').onclick=()=>{$('#syncMsg').textContent='';showAcct();openSheet($('#settings'))};
$('#expCsv').onclick=exportCSV;
$('#export').onclick=()=>download('funko-backup.json',JSON.stringify(items),'application/json');
$('#import').onclick=()=>$('#importFile').click();
$('#importFile').onchange=async e=>{try{items=migrate(JSON.parse(await e.target.files[0].text()));await save();render()}catch{alert('Invalid file')}};

const refresh=()=>{render();const d=document.querySelector('dialog[open]');if(d){d.style.visibility='hidden';void d.offsetHeight;d.style.visibility=''}};
window.addEventListener('pageshow',refresh);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){refresh();autoSync();checkUpdate()}});
setInterval(()=>{if(!document.hidden){autoSync();checkUpdate()}},300000);
setTimeout(checkUpdate,3000);

if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
(async()=>{
 items=migrate((await kvGet('items'))||JSON.parse(localStorage.getItem('funko_items')||'[]'));
 render();
 if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
 try{const dr=sessionStorage.getItem('funko_draft');if(dr){const o=JSON.parse(dr);openEditor(o.it,o.isNew);if(o.paste)$('#paste').value=o.paste}}catch{}
 startAuth();
})();
