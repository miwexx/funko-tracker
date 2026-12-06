(()=>{
const TW_VER='2026-12-06.4';
const AWAY_MS=5*60*1000;
let hiddenAt=0,lastY=0;
const anyOpen=()=>document.querySelector('dialog[open]');
window.addEventListener('scroll',()=>{if(!anyOpen())lastY=window.scrollY},{passive:true});
document.addEventListener('close',()=>{
 if(anyOpen())return;
 const y=lastY;
 [0,60,250].forEach(ms=>setTimeout(()=>{if(!anyOpen())window.scrollTo(0,y)},ms));
},true);
function goHome(){
 lastY=0;
 document.querySelectorAll('dialog[open]:not(#login)').forEach(d=>{try{d.close()}catch(e){}});
 const a=document.activeElement;if(a&&a.blur)a.blur();
 window.scrollTo(0,0);
}
document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState==='hidden'){hiddenAt=Date.now();return}
 if(hiddenAt&&Date.now()-hiddenAt>=AWAY_MS)goHome();
 hiddenAt=0;
});

try{cutCanvas=function(){return null}}catch(e){}

const st=document.createElement('style');
st.textContent='dialog{height:100vh;height:100dvh}.sheet{overscroll-behavior:contain;touch-action:pan-y}input,textarea,select{touch-action:manipulation}';
document.head.appendChild(st);
const isField=el=>el&&/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
let y0=0;
document.addEventListener('touchstart',e=>{y0=e.touches[0].clientY},{passive:true});
document.addEventListener('touchmove',e=>{
 const a=document.activeElement;
 if(isField(a)&&Math.abs(e.touches[0].clientY-y0)>12)a.blur();
},{passive:true});

// Hide the manual update button and version card (automatic updates keep running)
const hideUpd=()=>{document.querySelectorAll('#settings .card').forEach(c=>{if(/check for update|app version|version\s*\d{4}-/i.test(c.textContent))c.style.display='none'})};
hideUpd();
new MutationObserver(hideUpd).observe(document.body,{childList:true,subtree:true});

try{checkUpdate=async function(){
 try{
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),6000);
  const [a,t]=await Promise.all([fetch('app.js?nc='+Date.now(),{cache:'no-store',signal:ctl.signal}),fetch('tweaks.js?nc='+Date.now(),{cache:'no-store',signal:ctl.signal})]);
  clearTimeout(tm);
  if(!a.ok||!t.ok)return 'err';
  const am=(await a.text()).match(/const APP_VER='([^']+)'/),tw=(await t.text()).match(/const TW_VER='([^']+)'/);
  if(am&&am[1]!==APP_VER){pendingVer=am[1];tryApply();return am[1]}
  if(tw&&tw[1]!==TW_VER){pendingVer=tw[1];tryApply();return tw[1]}
  return null;
 }catch(e){return 'err'}
}}catch(e){}
})();
