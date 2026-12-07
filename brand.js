(() => {
const SVG = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512'><defs><linearGradient id='bg' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#14123f'/><stop offset='1' stop-color='#5b34b8'/></linearGradient><radialGradient id='gl' cx='.5' cy='.62' r='.55'><stop offset='0' stop-color='#ffb703' stop-opacity='.35'/><stop offset='1' stop-color='#ffb703' stop-opacity='0'/></radialGradient><linearGradient id='gd' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#ffd166'/><stop offset='1' stop-color='#fb8500'/></linearGradient><linearGradient id='hd' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#ffffff'/><stop offset='1' stop-color='#dfe3ee'/></linearGradient></defs><rect width='512' height='512' fill='url(#bg)'/><rect width='512' height='512' fill='url(#gl)'/><rect x='100' y='88' width='312' height='330' rx='26' fill='#ffffff' fill-opacity='.07' stroke='url(#gd)' stroke-width='14'/><polygon points='116,104 200,104 116,230' fill='#ffffff' fill-opacity='.09'/><rect x='84' y='68' width='344' height='28' rx='12' fill='url(#gd)'/><rect x='84' y='416' width='344' height='28' rx='12' fill='url(#gd)'/><rect x='118' y='292' width='276' height='9' rx='4.5' fill='url(#gd)'/><rect x='228' y='236' width='56' height='50' rx='16' fill='#ff8a00'/><rect x='222' y='272' width='26' height='20' rx='9' fill='#1f1147'/><rect x='264' y='272' width='26' height='20' rx='9' fill='#1f1147'/><rect x='202' y='132' width='108' height='108' rx='40' fill='url(#hd)'/><circle cx='232' cy='186' r='13' fill='#14102e'/><circle cx='280' cy='186' r='13' fill='#14102e'/><circle cx='237' cy='181' r='4.5' fill='#fff'/><circle cx='285' cy='181' r='4.5' fill='#fff'/><path d='M200 326 L236 326 L256 376 L276 326 L312 326 L272 412 L240 412 Z' fill='url(#gd)'/></svg>";
const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(SVG);
document.title = 'Vitrine';
const logo = document.getElementById('lgLogo');
if (logo) logo.src = url;
function apply() {
 const img = new Image();
 img.onload = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 180;
  c.getContext('2d').drawImage(img, 0, 0, 180, 180);
  const u = c.toDataURL('image/png');
  ['apple-touch-icon', 'icon'].forEach(rel => {
   let l = document.querySelector("link[rel='" + rel + "']");
   if (!l) { l = document.createElement('link'); l.rel = rel; document.head.appendChild(l); }
   l.href = u;
  });
  const lg = document.getElementById('lgLogo');
  if (lg) lg.src = url;
 };
 img.src = url;
}
apply();
window.addEventListener('load', () => setTimeout(apply, 300));
setTimeout(apply, 2000);
})();
