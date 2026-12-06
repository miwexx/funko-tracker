(()=>{
const g=id=>document.getElementById(id);
const MAXX=4;
const st=document.createElement('style');
st.textContent=`
.gl-wrap{position:relative;width:100%;margin-bottom:6px}
.gl-track{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none}
.gl-track::-webkit-scrollbar{display:none}
.gl-slide{flex:none;width:100%;scroll-snap-align:center;display:flex;align-items:center;justify-content:center;height:250px}
.gl-slide img{max-width:88%;max-height:100%;object-fit:contain;filter:drop-shadow(0 14px 20px #000c)}
.gl-slide img.jpg{border-radius:22px;background:#fff;filter:none;box-shadow:0 10px 28px #000a}
.gl-dots{display:flex;justify-content:center;gap:7px;margin-top:10px}
.gl-dots i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.25)}
.gl-dots i.on{background:var(--ac)}
.gl-th{display:flex;gap:10px;flex-wrap:wrap;margin:8px 0}
.gl-t{position:relative;width:76px;height:76px;border-radius:14px;overflow:hidden;background:var(--card);border:1px solid var(--line)}
.gl-t img{width:100%;height:100%;object-fit:cover}
.gl-t button{position:absolute;top:3px;right:3px;width:22px;height:22px;border-radius:50%;border:0;background:rgba(0,0,0,.7);color:#fff;font-size:13px;line-height:22px;padding:0}
`;
document.head.appendChild(st);

let gcur={id:null,list:[]};
const slides=it=>{const a=[];if(it.photo)a.push(it.photo);(Array.isArray(it.photos)?it.photos:[]).forEach(p=>a.push(p));return a};
const kb=list=>Math.round(list.reduce((t,p)=>t+String(p).length,0)/1024);
const readFile=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(new Error('could not read file'));r.readAsDataURL(f)});

function buildCarousel(list){
 return `<div class='gl-wrap'><div class='gl-track'>${list.map(p=>`<div class='gl-slide'><img class='${isPng(p)?'':'jpg'}' src='${p}'></div>`).join('')}</div><div class='gl-dots'>${list.map((_,i)=>`<i class='${i?'':'on'}'></i>`).join('')}</div></div>`;
}
function wire(root){
 const tr=root.querySelector('.gl-track'),dots=root.querySelectorAll('.gl-dots i');
 if(!tr)return;
 tr.addEventListener('scroll',()=>{
  const k=Math.round(tr.scrollLeft/Math.max(1,tr.clientWidth));
  dots.forEach((d,i)=>d.classList.toggle('on',i===k));
 },{passive:true});
}

function renderThumbs(){
 const box=g('gThumbs');if(!box)return;
 box.innerHTML=gcur.list.map((p,i)=>`<div class='gl-t'><img src='${p}'><button type='button' data-i='${i}' aria-label='Remove'>\u2715</button></div>`).join('');
 const n=g('gNote');
 if(n)n.textContent=gcur.list.length?(gcur.list.length+' of '+MAXX+' extra images \u00b7 about '+kb(gcur.list)+' KB \u00b7 tap Save to keep them'):'Add box shots, back of box, stickers or close-ups. Up to '+MAXX+' extra images.';
 const add=g('gAddBtn');
 if(add)add.style.display=gcur.list.length>=MAXX?'none':'';
}
function addCard(){
 const d=g('dlg');if(!d||g('gcard'))return;
 const anchor=g('xcard')||d.querySelector('.pad .card');
 if(!anchor)return;
 anchor.insertAdjacentHTML('afterend',"<div class='card' id='gcard'><b>More Images</b><div id='gThumbs' class='gl-th'></div><button type='button' class='btn sec full' id='gAddBtn'>\uff0b Add Images</button><input type='file' id='gFile' accept='image/*' multiple hidden><div id='gNote' class='note' style='margin-top:8px'></div><div id='gMsg' class='note' style='margin-top:4px'></div></div>");
 renderThumbs();
 g('gAddBtn').addEventListener('click',()=>g('gFile').click());
 g('gThumbs').addEventListener('click',e=>{
  const b=e.target.closest('button[data-i]');if(!b)return;
  gcur.list.splice(+b.dataset.i,1);renderThumbs();
 });
 g('gFile').addEventListener('change',async e=>{
  const files=Array.from(e.target.files||[]);
  const msg=g('gMsg');
  if(!files.length)return;
  if(msg)msg.textContent='Reading '+files.length+' image'+(files.length>1?'s':'')+'\u2026';
  const raw=[];
  for(const f of files){try{raw.push(await readFile(f))}catch(er){}}
  e.target.value='';
  let added=0,fail=0,last='';
  for(const src of raw){
   if(gcur.list.length>=MAXX)break;
   try{
    gcur.list.push(await fitImage(src,480));
    added++;
    renderThumbs();
   }catch(er){fail++;last=er.message}
  }
  if(msg)msg.textContent='Added '+added+' of '+files.length+(fail?' ('+fail+' failed: '+last+')':'')+(gcur.list.length>=MAXX&&added<files.length-fail?' \u00b7 limit of '+MAXX+' reached':'');
 });
}

try{
 const prev=openEditor;
 openEditor=function(src,forceNew){
  prev(src,forceNew);
  try{
   const real=(src&&!forceNew&&src.id)?items.find(i=>i.id===src.id):null;
   gcur={id:real?real.id:null,list:real&&Array.isArray(real.photos)?real.photos.slice():[]};
   addCard();
   const v=g('x_sc_view');
   if(v&&real&&Array.isArray(real.photos)&&real.photos.length){
    const list=slides(real);
    const box=v.querySelector('.sc-img-box');
    if(box&&list.length){box.outerHTML=buildCarousel(list);wire(v)}
   }
  }catch(e){}
 };
}catch(e){}

function applyG(s){
 const it=s.id?items.find(i=>i.id===s.id):items.find(i=>!s.ids.has(i.id));
 if(!it)return;
 const cur=Array.isArray(it.photos)?it.photos:[];
 if(JSON.stringify(cur)===JSON.stringify(s.list))return;
 it.photos=s.list;
 it.updated=Date.now();
 save();markDirty(it.id,'u');
 cloudPush([it]).catch(()=>{});
 render();
}
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('#sv,#svn');
 if(!b||!g('gcard'))return;
 const snap={id:gcur.id,ids:new Set(items.map(i=>i.id)),list:gcur.list.slice()};
 setTimeout(()=>applyG(snap),220);
},true);
})();
