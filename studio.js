(() => {
try {
 if (!localStorage.getItem('funko_studio_init')) {
  localStorage.setItem('funko_studio_init', '1');
  localStorage.setItem('funko_cut_show', '0');
 }
} catch (e) {}
const st = document.createElement('style');
st.textContent = `
#dlg .sc-img-box,#dlg .gl-wrap{background:radial-gradient(ellipse 82% 78% at 50% 50%,#ecebf5 0%,#ecebf5 58%,rgba(236,235,245,0) 100%);border-radius:30px}
#dlg .sc-img-box img.jpg,#dlg .gl-slide img.jpg{background:transparent!important;mix-blend-mode:multiply;box-shadow:none!important;border-radius:0!important;filter:none!important}
`;
document.head.appendChild(st);
})();
