const UA='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
const str=v=>String(v==null?'':v).trim().slice(0,200);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let SELF='';

function trusted(req,url){
 if(req.headers.get('sec-fetch-site')==='same-origin')return true;
 for(const h of ['origin','referer']){
  const v=req.headers.get(h);
  if(v){try{if(new URL(v).host===url.host)return true}catch(e){}}
 }
 return false;
}
function safeUrl(s){
 try{
  const u=new URL(s),h=u.hostname;
  if(u.protocol!=='https:'||u.host===SELF)return null;
  if(h==='localhost'||/^[\d.]+$/.test(h)||h.includes(':')||h.endsWith('.local')||h.endsWith('.internal'))return null;
  return u;
 }catch(e){return null}
}
async function alive(u){
 try{
  const r=await fetch(u,{headers:{'user-agent':UA,'accept':'text/html,*/*'},redirect:'follow',signal:AbortSignal.timeout(7000)});
  if(r.body)r.body.cancel().catch(()=>{});
  return r.ok?r.url:null;
 }catch(e){return null}
}

const models=env=>[env.GEMINI_MODEL,'gemini-2.5-flash','gemini-2.5-flash-lite'].filter((m,i,a)=>m&&a.indexOf(m)===i);
async function gem(env,body){
 if(!env.GEMINI_API_KEY)throw new Error('The Gemini key is not set on the Worker yet.');
 let last='';
 for(const m of models(env)){
  for(let k=0;k<2;k++){
   let r,t;
   try{
    r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+m+':generateContent',{method:'POST',headers:{'content-type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},body:JSON.stringify(body),signal:AbortSignal.timeout(40000)});
    t=await r.text();
   }catch(e){last=m+': no answer in time';break}
   if(r.ok)return JSON.parse(t);
   last=m+' answered '+r.status+': '+t.replace(/\s+/g,' ').slice(0,200);
   if(r.status===503&&k===0){await wait(1500);continue}
   break;
  }
 }
 throw new Error('Gemini could not help right now. Last answer from '+last);
}
const textOf=d=>(((d.candidates||[])[0]||{}).content||{}).parts?(((d.candidates||[])[0].content.parts)||[]).map(p=>p.text||'').join(''):'';
function parseArr(t){
 t=String(t||'').replace(/```json|```/g,'');
 const a=t.indexOf('['),b=t.lastIndexOf(']');
 if(a<0||b<=a)return [];
 try{const j=JSON.parse(t.slice(a,b+1));return Array.isArray(j)?j.filter(x=>x&&typeof x==='object'):[]}catch(e){return []}
}

async function searchProducts(env,q,hint){
 const prompt='Find Funko Pop! vinyl figure product pages for: '+q+'\n'+(hint?('Extra clues from the photo: '+hint+'\n'):'')+'Search funko.com first, then other retailers such as chalicecollectibles.com, entertainmentearth.com, hottopic.com, gamestop.com, target.com, walmart.com. Return one entry per distinct variant (regular, chase, flocked, glow, metallic, retailer or convention exclusive, pre-release). Reply with ONLY a JSON array, no prose, at most 6 entries: [{\"name\":\"\",\"number\":\"\",\"series\":\"\",\"variant\":\"\",\"exclusive\":\"\",\"url\":\"\"}]. Use real product page URLs you actually found. Leave unknown fields empty.';
 const d=await gem(env,{contents:[{parts:[{text:prompt}]}],tools:[{google_search:{}}]});
 const txt=textOf(d);
 const arr=parseArr(txt);
 const gm=((d.candidates||[])[0]||{}).groundingMetadata||{};
 const chunks=(gm.groundingChunks||[]).map(c=>c.web).filter(Boolean).slice(0,6);
 const candidates=await Promise.all(arr.slice(0,6).map(async c=>{
  const u=safeUrl(c.url);
  const f=u?await alive(u.href):null;
  return {name:str(c.name),number:str(c.number),series:str(c.series),variant:str(c.variant),exclusive:str(c.exclusive),url:f||(u?u.href:''),reachable:!!f};
 }));
 const sources=await Promise.all(chunks.map(async w=>{
  const f=await alive(w.uri);
  return {title:str(w.title),url:f||w.uri,reachable:!!f};
 }));
 return {candidates:candidates.filter(c=>c.url||c.name),sources:sources,note:arr.length?'':txt.slice(0,400)};
}

async function identify(env,dataUrl){
 const m=/^data:(image\/[a-z+.-]+);base64,(.+)$/i.exec(String(dataUrl||''));
 if(!m)throw new Error('Send the photo as a base64 image.');
 const prompt='You are identifying a Funko Pop! vinyl figure or its box from a photo. Read the box text precisely. Return JSON with these keys: name (figure name as printed), number (box number, digits only), series (franchise or series as printed), stickers (array of every sticker or foil label visible, for example Chalice Collectibles Exclusive, Funko Original, Hot Topic Exclusive, Pre-release), chase_clues (array: flocked, glow in the dark, metallic, chase sticker, etc), in_box (true or false), confidence (0 to 1), search_query (best web search text for the exact product). Use empty strings or empty arrays when unsure. Never guess a number you cannot read.';
 const d=await gem(env,{contents:[{parts:[{text:prompt},{inline_data:{mime_type:m[1],data:m[2]}}]}],generationConfig:{responseMimeType:'application/json',temperature:0.1}});
 let read={};
 try{read=JSON.parse(textOf(d))}catch(e){}
 const q=str(read.search_query)||[read.name,read.number,read.series].filter(Boolean).join(' ');
 if(!q)throw new Error('Could not read the box. Try a closer, brighter photo.');
 const hint=[].concat(read.stickers||[],read.chase_clues||[]).filter(Boolean).join(', ');
 try{
  const res=await searchProducts(env,'Funko Pop '+q,hint);
  return Object.assign({read:read},res);
 }catch(e){
  return {read:read,candidates:[],sources:[],note:'I read the box, but the web search failed: '+String((e&&e.message)||e)};
 }
}

function metas(html,names){
 const out=[],re=/<meta\s+[^>]*>/gi;
 let m;
 while((m=re.exec(html))){
  const tag=m[0],k=/(?:property|name)=["']([^"']+)["']/i.exec(tag),c=/content=["']([^"']*)["']/i.exec(tag);
  if(k&&c&&names.indexOf(k[1].toLowerCase())>=0)out.push(c[1].replace(/&amp;/g,'&'));
 }
 return out;
}
function ldImages(html){
 const out=[],re=/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
 function walk(o){
  if(!o)return;
  if(Array.isArray(o)){o.forEach(walk);return}
  if(typeof o==='object'){
   if(o.image){(Array.isArray(o.image)?o.image:[o.image]).forEach(x=>{if(typeof x==='string')out.push(x);else if(x&&x.url)out.push(x.url)})}
   Object.keys(o).forEach(k=>{if(o[k]&&typeof o[k]==='object')walk(o[k])});
  }
 }
 let m;
 while((m=re.exec(html))){try{walk(JSON.parse(m[1]))}catch(e){}}
 return out;
}
async function pageImages(href){
 const base=new URL(href),out=[],seen=new Set();
 const add=x=>{
  try{
   const a=new URL(x,base);
   if(a.protocol!=='https:'||seen.has(a.host+a.pathname))return;
   if(/\.(svg|gif)(\?|$)/i.test(a.pathname)||/logo|sprite|icon|favicon|badge|payment|flag|placeholder/i.test(a.pathname))return;
   seen.add(a.host+a.pathname);
   out.push(a.href);
  }catch(e){}
 };
 let title='';
 if(/\/products\/[^/]+\/?$/.test(base.pathname)){
  try{
   const jr=await fetch(base.origin+base.pathname.replace(/\/$/,'')+'.json',{headers:{'user-agent':UA,'accept':'application/json'},signal:AbortSignal.timeout(8000)});
   if(jr.ok){const j=await jr.json();if(j.product){title=j.product.title||'';(j.product.images||[]).forEach(i=>add(i.src))}}
  }catch(e){}
  if(out.length)return {title:title,images:out.slice(0,10),via:'shopify'};
 }
 const r=await fetch(href,{headers:{'user-agent':UA,'accept':'text/html,*/*','accept-language':'en-US,en;q=0.9'},redirect:'follow',signal:AbortSignal.timeout(12000)});
 if(!r.ok)return {error:'The page answered '+r.status+'. The site may block automatic access.',images:[]};
 const html=await r.text();
 title=(metas(html,['og:title'])[0]||((/<title>([^<]*)/i.exec(html)||[])[1])||'').trim();
 metas(html,['og:image','og:image:secure_url','twitter:image']).forEach(add);
 ldImages(html).forEach(add);
 if(out.length){
  try{
   const u=new URL(out[0]),fn=u.pathname.split('/').pop(),tok=(/^[A-Za-z0-9]{4,}/.exec(fn)||[''])[0];
   if(tok){
    const re=/https:\/\/[^"'\s\\<>)]+?\.(?:jpg|jpeg|png|webp)(?:\?[^"'\s\\<>)]*)?/gi;
    let m;
    while((m=re.exec(html))){
     const x=m[0].replace(/&amp;/g,'&').replace(/\\u0026/g,'&');
     try{const xu=new URL(x);if(xu.host===u.host&&xu.pathname.split('/').pop().indexOf(tok)===0)add(x)}catch(e){}
    }
   }
  }catch(e){}
 }
 return {title:title,images:out.slice(0,10),via:'page'};
}
async function proxyImg(href){
 const u=new URL(href);
 const r=await fetch(href,{headers:{'user-agent':UA,'accept':'image/jpeg,image/png,image/webp,image/*;q=0.8','referer':u.origin+'/'},redirect:'follow',signal:AbortSignal.timeout(15000)});
 if(!r.ok)return J({error:'image answered '+r.status},502);
 const ct=r.headers.get('content-type')||'';
 if(ct.indexOf('image/')!==0)return J({error:'not an image'},415);
 if((+r.headers.get('content-length')||0)>8000000)return J({error:'image too large'},413);
 return new Response(r.body,{headers:{'content-type':ct,'cache-control':'private, max-age=86400'}});
}

export default {
 async fetch(req,env){
  const url=new URL(req.url),p=url.pathname;
  SELF=url.host;
  if(p==='/api/ping')return J({ok:true,key:!!env.GEMINI_API_KEY,v:2,models:models(env)});
  if(!trusted(req,url))return J({error:'forbidden'},403);
  try{
   if(p==='/api/img'){
    const u=safeUrl(url.searchParams.get('u'));
    return u?await proxyImg(u.href):J({error:'bad url'},400);
   }
   if(p==='/api/images'){
    const u=safeUrl(url.searchParams.get('u'));
    return u?J(await pageImages(u.href)):J({error:'bad url'},400);
   }
   if(p==='/api/search'){
    const q=str(url.searchParams.get('q'));
    return q?J(await searchProducts(env,q,'')):J({error:'empty search'},400);
   }
   if(p==='/api/identify'&&req.method==='POST'){
    const b=await req.json();
    return J(await identify(env,b&&b.image));
   }
   return J({error:'not found'},404);
  }catch(e){return J({error:String((e&&e.message)||e)},500)}
 }
};
