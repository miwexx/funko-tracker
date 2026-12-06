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
 if(n)n.textContent=gcur.list.length?(gcur.list.length+' of '+MAXX+' extra images \u00b7 about '+kb(gcur.list)+' KB'):'Add box shots, back of box, stickers or close-ups. Up to '+MAXX+' extra images.';
 const add=g('gAddWrap');
 if(add)add.style.display=gcur.list.length>=MAXX?'none':'';
}
function addCard(){
 const d=g('dlg');if(!d||g('gcard'))return;
 const anchor=g('xcard')||d.querySelector('.pad .card');
 if(!anchor)return;
 anchor.insertAdjacentHTML('afterend',"<div class='card' id='gcard'><b>More Images</b><div id='gThumbs' class='gl-th'></div><label class='btn sec full' id='gAddWrap'>\uff0b Add Images<input type='file' id='gFile' accept='image/*' multiple hidden></label><div id='gNote' class='note' style='margin-top:8px'></div><div id='gMsg' class='note' style='margin-top:4px'></div></div>");
 renderThumbs();
 g('gThumbs').addEventListener('click',e=>{
  const b=e.target.closest('button[data-i]');if(!b)return;
  gcur.list.splice(+b.dataset.i,1);renderThumbs();
 });
 g('gFile').addEventListener('change',async e=>{
  const files=[...e.target.files];e.target.value='';
  const msg=g('gMsg');
  for(const f of files){
   if(gcur.list.length>=MAXX){if(msg)msg.textContent='Limit reached ('+MAXX+' extra images).';break}
   try{
    if(msg)msg.textContent='Adding image\u2026';
    const url=await fitImage(URL.createObjectURL(f),480);
    gcur.list.push(url);
    renderThumbs();
    if(msg)msg.textContent='';
   }catch(err){if(msg)msg.textContent='Could not add that image: '+err.message}
  }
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
   if(v&&real){
    const list=slides(real);
    if(list.length>1){
     const box=v.querySelector('.sc-img-box');
     if(box){box.outerHTML=buildCarousel(list);wire(v)}
    }
   }
  }catch(e){}
 };
}catch(e){}

function applyG(s){
 const it=s.id?items.find(i=>i.id===s.id):(items.length>s.len?items[items.length-1]:null);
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
 const snap={id:gcur.id,len:items.length,list:gcur.list.slice()};
 setTimeout(()=>applyG(snap),220);
},true);
})();
