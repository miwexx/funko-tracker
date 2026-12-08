const C='funko-v41';
const A=['./','index.html','app.js','tweaks.js','home.js','gallery.js','scan.js','backup.js','batch.js','brand.js','homeplus.js','settings.js','values.js','tools.js','bulk.js','price.js','cut.js','hires.js','stage.js','polish.js','nav.js','style.css','manifest.webmanifest','icon.svg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(A)).catch(()=>{}));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/')||u.searchParams.has('nc'))return;
 e.respondWith((async()=>{
  const c=await caches.open(C);
  try{
   const r=await Promise.race([fetch(e.request),new Promise((_,no)=>setTimeout(()=>no(new Error('slow')),4000))]);
   if(r&&r.ok)c.put(e.request,r.clone());
   return r;
  }catch(err){
   const m=(await c.match(e.request,{ignoreSearch:true}))||(e.request.mode==='navigate'?await c.match('index.html'):null);
   return m||new Response('Offline',{status:503,headers:{'Content-Type':'text/plain'}});
  }
 })());
});
