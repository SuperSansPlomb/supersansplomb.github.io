// Menu mobile : se referme après un choix ou un clic ailleurs.
const menu = document.querySelector('.menu');
if (menu) {
  menu.addEventListener('click', e => { if (e.target.closest('a')) menu.open = false; });
  document.addEventListener('click', e => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
}
// Le train s'arrête si le lecteur préfère moins d'animations, ou quand l'illustration n'est plus à l'écran.
const calme = matchMedia('(prefers-reduced-motion: reduce)');
for (const coupe of document.querySelectorAll('.coupe-svg')) {
  if (!coupe.pauseAnimations) break;
  let visible = true;
  const regler = () => {
    if (calme.matches) { coupe.setCurrentTime(21); coupe.pauseAnimations(); }
    else if (visible) coupe.unpauseAnimations();
    else coupe.pauseAnimations();
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; regler(); }).observe(coupe);
  calme.addEventListener('change', regler);
  regler();
}
