const UA='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
const str=v=>String(v==null?'':v).trim().slice(0,200);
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

// 1. FREE Barcode Lookup via UPCitemdb trial API (no card, no sign-up)
async function lookupBarcode(upc){
 const clean=String(upc||'').replace(/\D/g,'');
 if(clean.length<8)return {error:'Barcode too short'};
 try{
  const r=await fetch('https://api.upcitemdb.com/prod/trial/lookup?upc='+clean,{
   headers:{'user-agent':'FunkoTracker/1.0','accept':'application/json'},
   signal:AbortSignal.timeout(10000)
  });
  if(!r.ok)return {error:'Barcode lookup answered '+r.status};
  const d=await r.json();
  const items=d.items||[];
  if(!items.length)return {error:'No Pop found for barcode '+clean};
  const it=items[0];
  return {
   upc:clean,
   title:str(it.title),
   brand:str(it.brand),
   description:str(it.description),
   images:(it.images||[]).slice(0,6)
  };
 }catch(e){
  return {error:'Barcode lookup failed: '+String((e&&e.message)||e)};
 }
}

// 2. FREE Box Image Reader via Gemini 3.5 Flash Lite (NO tools, 100% free tier allowed!)
async function identifyFree(env,dataUrl){
 if(!env.GEMINI_API_KEY)throw new Error('Gemini API key is not configured.');
 const m=/^data:(image\/[a-z+.-]+);base64,(.+)$/i.exec(String(dataUrl||''));
 if(!m)throw new Error('Please send a valid base64 photo.');
 const prompt='Analyze this Funko Pop box photo. Extract: name (character name), number (digits only), series (franchise name, e.g. Solo Leveling, Marvel), stickers (array of special stickers visible, e.g. Chalice Exclusive, Chase, Special Edition), variant (e.g. Silver Mane, Flocked, Glow). Output strictly valid JSON only: {"name":"","number":"","series":"","stickers":[],"variant":""}. Never make up numbers.';
 const body={
  contents:[{parts:[{text:prompt},{inline_data:{mime_type:m[1],data:m[2]}}]}],
  generationConfig:{responseMimeType:'application/json',temperature:0.1}
 };
 const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',{
  method:'POST',
  headers:{'content-type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},
  body:JSON.stringify(body),
  signal:AbortSignal.timeout(30000)
 });
 const t=await r.text();
 if(!r.ok)throw new Error('Gemini '+r.status+': '+t.replace(/\s+/g,' ').slice(0,250));
 const d=JSON.parse(t);
 const part=(((d.candidates||[])[0]||{}).content||{}).parts||[];
 const txt=part.map(p=>p.text||'').join('');
 let read={};
 try{read=JSON.parse(txt)}catch(e){}
 return read;
}

// 3. Google image results through Serper (10 results = 1 credit, key kept as a Worker secret)
async function photoSearch(env,q){
 if(!env.SERPER_KEY)return {error:'Photo search key is not set yet. Add the secret SERPER_KEY in Cloudflare.'};
 q=str(q);
 if(q.length<3)return {error:'Search text is too short.'};
 try{
  const r=await fetch('https://google.serper.dev/images',{
   method:'POST',
   headers:{'X-API-KEY':env.SERPER_KEY,'content-type':'application/json'},
   body:JSON.stringify({q:q,num:10,gl:'us',hl:'en'}),
   signal:AbortSignal.timeout(12000)
  });
  if(!r.ok){const t=await r.text();return {error:'Photo search answered '+r.status+': '+t.replace(/\s+/g,' ').slice(0,120)}}
  const d=await r.json();
  const images=(d.images||[]).slice(0,10).map(x=>({thumb:x.thumbnailUrl||x.imageUrl||'',full:x.imageUrl||'',title:str(x.title)})).filter(x=>x.thumb);
  return {images:images};
 }catch(e){
  return {error:'Photo search failed: '+String((e&&e.message)||e)};
 }
}

// Scrape page images directly without paid search grounding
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
 if(!r.ok)return {error:'The page answered '+r.status,images:[]};
 const html=await r.text();
 title=(metas(html,['og:title'])[0]||((/<title>([^<]*)/i.exec(html)||[])[1])||'').trim();
 metas(html,['og:image','og:image:secure_url','twitter:image']).forEach(add);
 ldImages(html).forEach(add);
 return {title:title,images:out.slice(0,10),via:'page'};
}
async function proxyImg(href){
 const u=new URL(href);
 const r=await fetch(href,{headers:{'user-agent':UA,'accept':'image/*','referer':u.origin+'/'},redirect:'follow',signal:AbortSignal.timeout(15000)});
 if(!r.ok)return J({error:'image answered '+r.status},502);
 const ct=r.headers.get('content-type')||'image/jpeg';
 return new Response(r.body,{headers:{'content-type':ct,'cache-control':'private, max-age=86400'}});
}

export default {
 async fetch(req,env){
  const url=new URL(req.url),p=url.pathname;
  SELF=url.host;
  if(p==='/api/ping')return J({ok:true,key:!!env.GEMINI_API_KEY,serper:!!env.SERPER_KEY,v:6,free:true});
  if(!trusted(req,url))return J({error:'forbidden'},403);
  try{
   if(p==='/api/barcode'){
    const upc=url.searchParams.get('upc');
    return J(await lookupBarcode(upc));
   }
   if(p==='/api/photos'){
    return J(await photoSearch(env,url.searchParams.get('q')));
   }
   if(p==='/api/img'){
    const u=safeUrl(url.searchParams.get('u'));
    return u?await proxyImg(u.href):J({error:'bad url'},400);
   }
   if(p==='/api/images'){
    const u=safeUrl(url.searchParams.get('u'));
    return u?J(await pageImages(u.href)):J({error:'bad url'},400);
   }
   if(p==='/api/identify'&&req.method==='POST'){
    const b=await req.json();
    const read=await identifyFree(env,b&&b.image);
    return J({read:read,candidates:[]});
   }
   return J({error:'not found'},404);
  }catch(e){return J({error:String((e&&e.message)||e)},500)}
 }
};
