(()=>{
// Return to the main screen after being away this long
const AWAY_MS=5*60*1000;
let hiddenAt=0;
function goHome(){
 document.querySelectorAll('dialog[open]:not(#login)').forEach(d=>{try{d.close()}catch(e){}});
 const a=document.activeElement;if(a&&a.blur)a.blur();
 window.scrollTo(0,0);
}
document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState==='hidden'){hiddenAt=Date.now();return}
 if(hiddenAt&&Date.now()-hiddenAt>=AWAY_MS)goHome();
 hiddenAt=0;
});

// Keep the whole photo: turn off the white-background removal
try{cutCanvas=function(){return null}}catch(e){}

// Fix the sheet getting stuck after tapping a text field
const st=document.createElement('style');
st.textContent='dialog{height:100vh;height:100dvh}.sheet{overscroll-behavior:contain;touch-action:pan-y}input,textarea,select{touch-action:manipulation}';
document.head.appendChild(st);
const isField=el=>el&&/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
document.addEventListener('focusout',()=>setTimeout(()=>{if(!isField(document.activeElement))window.scrollTo(0,0)},150));
let y0=0;
document.addEventListener('touchstart',e=>{y0=e.touches[0].clientY},{passive:true});
document.addEventListener('touchmove',e=>{
 const a=document.activeElement;
 if(isField(a)&&Math.abs(e.touches[0].clientY-y0)>12)a.blur();
},{passive:true});
})();
