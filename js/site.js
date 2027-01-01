const racine = document.documentElement, $ = (s, z = document) => z.querySelector(s), $$ = (s, z = document) => [...z.querySelectorAll(s)];
racine.classList.add('js');

// Menu mobile : se referme après un choix ou un clic ailleurs.
const menu = $('.menu');
if (menu) {
  menu.addEventListener('click', e => { if (e.target.closest('a')) menu.open = false; });
  document.addEventListener('click', e => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; $('summary', menu).focus(); } });
}

/* Animations. La page écrite est toujours l'état final : sans script, à l'impression, ou si le lecteur
   préfère moins de mouvement, tout est déjà à sa place. */
const calme = matchMedia('(prefers-reduced-motion: reduce)');
let fige = false;                                              // voir le bouton au bas de la page
const nombre = n => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
const jouer = (duree, pas, fin) => {                           // pas(u), u allant de 0 à 1 ; renvoie de quoi l'interrompre
  let id, t0;
  const image = t => { t0 ??= t; const u = Math.min(1, (t - t0) / duree); pas(u); if (u < 1) id = requestAnimationFrame(image); else fin?.(); };
  id = requestAnimationFrame(image);
  return () => cancelAnimationFrame(id);
};
const ecrire = (el, u) => { el.textContent = nombre(Math.round(el.dataset.n * u)) + (el.dataset.apres || ''); };
const compter = (el, duree = 1200, delai = 0) => setTimeout(() => jouer(duree, u => ecrire(el, 1 - (1 - u) ** 3)), delai);
const zero = z => $$('[data-n]', z).forEach(b => ecrire(b, 0)), plein = z => $$('[data-n]', z).forEach(b => ecrire(b, 1));

// Les deux villes, année après année (livraisons du livre : 12 000 maisons à l'an 8, 32 000 à l'an 16, 50 000 à l'an 24).
const bati = an => an <= 1 ? 0 : an <= 8 ? 12000 * (an - 1) / 7 : an <= 16 ? 12000 + 2500 * (an - 8) : 32000 + 2250 * (an - 16);
const villes = $('.p-maisons'), annee = $('#annee');
let arreter = () => {};
const montrer = an => {
  const a = Math.floor(an + 1e-6), m = Math.round(bati(an));
  $('[data-maisons]').textContent = nombre(m); $('[data-liberes]').textContent = nombre(Math.round(m * .7)); $('[data-annee]').textContent = a;
  annee.step = an === a ? 1 : 'any'; annee.value = an; annee.style.setProperty('--p', (an - 1) / 23 * 100 + '%'); annee.setAttribute('aria-valuetext', `Année ${a} : ${nombre(m)} maisons`);
  for (const g of $$('.an', villes)) { const venir = +g.dataset.an > a; if (!venir && g.classList.contains('avenir')) g.classList.add('neuf'); if (venir) g.classList.remove('neuf'); g.classList.toggle('avenir', venir); }
};
annee?.addEventListener('input', () => { arreter(); villes.classList.remove('attente'); montrer(+annee.value); });

// La course vers Montréal : le train d'Huberdeau contre l'auto de Saint-Jérôme.
const courir = (z, u) => {
  const m = Math.round(48 * u), e = u * u * u * (u * (6 * u - 15) + 10), s = u - Math.sin(10 * Math.PI * u) / (10 * Math.PI);
  $('[data-train]', z).setAttribute('transform', `translate(${(332 - 298 * e).toFixed(2)} 78)`);
  $('[data-autos]', z).setAttribute('transform', `translate(${(-112 * s).toFixed(2)} 0)`);
  $('[data-chrono]', z).textContent = m + (m < 2 ? '\u00a0minute' : '\u00a0minutes');
};

// Un point dans la forêt : la caméra recule depuis les deux villes jusqu'à voir 7 800 points.
const peindre = (z, u) => {
  const c = $('canvas', z), r = $('.repere', z), w = c.clientWidth, h = c.clientHeight, d = Math.min(3, devicePixelRatio || 1), [nx, ny] = w / h > 1.7 ? [130, 60] : [100, 78];
  if (c.width !== Math.round(w * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
  const g = c.getContext('2d'), p = w / nx, vx = (Math.floor(nx * (nx > 100 ? .62 : .34)) + .5) * p, vy = (Math.floor(ny * .55) + .5) * p;
  const e = u < .5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2, k = (.36 * h / (.33 * p)) ** (1 - e), ax = w / 2 + (vx - w / 2) * e, ay = h / 2 + (vy - h / 2) * e, ray = .33 * p * k;
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); g.fillStyle = '#5E9A74'; g.beginPath();
  const i0 = Math.max(0, Math.floor((vx - ax / k) / p) - 1), i1 = Math.min(nx - 1, Math.ceil((vx + (w - ax) / k) / p)), j0 = Math.max(0, Math.floor((vy - ay / k) / p) - 1), j1 = Math.min(ny - 1, Math.ceil((vy + (h - ay) / k) / p));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = ((i + .5) * p - vx) * k + ax, y = ((j + .5) * p - vy) * k + ay; if (Math.abs(x - ax) + Math.abs(y - ay) > ray) { g.moveTo(x + ray, y); g.arc(x, y, ray, 0, 6.2832); } }
  g.fill(); g.fillStyle = '#FFC44D'; g.beginPath(); g.arc(ax, ay, Math.max(ray, 2), 0, 6.2832); g.fill();
  if (e < .5) { g.globalAlpha = 1 - 2 * e; g.fillStyle = '#14352B'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${Math.round(ray * .5)}px "Fira Titre",sans-serif`; g.fillText('116\u00a0km²', ax, ay); g.globalAlpha = 1; }
  r.style.left = vx + 'px'; r.style.top = vy + 'px'; r.style.opacity = u < 1 ? 0 : '';
};

const SCENES = {
  barres: { avant: zero, joue: z => $$('[data-n]', z).forEach((b, k) => compter(b, 1100, k * 180)), fin: plein },
  maisons: { cible: '.quartiers', avant: () => montrer(1), joue: () => { arreter = jouer(7600, u => montrer(1 + 23 * u)); }, fin: () => montrer(24) },
  course: { cible: '.course', avant: z => courir(z, 0), fin: z => courir(z, 1), joue: z => {
    const b = $('.rejouer', z), partir = () => { arret?.(); arret = jouer(5600, u => courir(z, u), () => { b.hidden = false; }); }; let arret;
    setTimeout(partir, 250); b.addEventListener('click', partir); } },
  services: { cible: '.services', lignes: '.services li', avant: zero, fin: plein, joue: z => (z.matches('li') ? [z] : $$('.services li', z)).forEach((li, k) => {
    const s = $$('.icones svg', li), T = Math.min(1700, 260 + s.length * 45); s.forEach((e, i) => { e.style.transitionDelay = k * 90 + (1 - (1 - i / s.length) ** (1 / 3)) * T + 'ms'; }); compter($('[data-n]', li), T, k * 90); }) },
  foret: { cible: '.foret', avant: z => peindre(z, 0), joue: z => setTimeout(() => jouer(3000, u => peindre(z, u)), 500), fin: z => peindre(z, 1) },
  cascade: { cible: '.piste', lignes: 'li' }, carte: {},
};
const scenes = $$('[data-anime]'), attente = new Map(), etroit = matchMedia('(max-width:860px)').matches;
const scene = z => SCENES[z.closest('[data-anime]').dataset.anime];
let finir = () => {};                                           // met tout de suite à l'état final ce qui attend encore
if (!calme.matches && 'IntersectionObserver' in window) {
  const lancer = c => { const z = attente.get(c); if (!z) return; veille.unobserve(c); presque.unobserve(c); attente.delete(c); void z.offsetWidth; z.classList.remove('attente'); scene(z).joue?.(z); };
  // Départ quand le dessin a bien pris place à l'écran, ou s'il reste visible plus d'une seconde au bas de l'écran.
  const veille = new IntersectionObserver(L => L.forEach(e => e.isIntersecting && lancer(e.target)), { rootMargin: '0px 0px -24% 0px' }), rappels = new Map();
  const presque = new IntersectionObserver(L => L.forEach(e => { clearTimeout(rappels.get(e.target)); if (e.isIntersecting) rappels.set(e.target, setTimeout(() => lancer(e.target), 1100)); }));
  const attendre = (z, c) => { z.classList.add('attente'); scene(z).avant?.(z); attente.set(c, z); veille.observe(c); presque.observe(c); };
  for (const z of scenes) {
    const s = scene(z);
    if (etroit && s.lignes) $$(s.lignes, z).forEach(l => attendre(l, l));          // sur un téléphone, chaque ligne part quand elle arrive à l'écran
    else attendre(z, s.cible ? $(s.cible, z) : z);
  }
  finir = () => { for (const z of attente.values()) { z.classList.remove('attente'); scene(z).fin?.(z); } attente.clear(); };
  addEventListener('beforeprint', () => finir());
} else for (const z of scenes) if (z.dataset.anime === 'foret') peindre(z, 1);
const foret = $('[data-anime=foret]');
if (foret) { let l = innerWidth; addEventListener('resize', () => { if (innerWidth !== l) { l = innerWidth; peindre(foret, foret.classList.contains('attente') ? 0 : 1); } }); }

// Mouvements continus : trains, patineurs, nuages, étoiles. Ils s'arrêtent hors de l'écran, sur demande, ou si le lecteur préfère le calme.
const films = $$('.coupe-svg,.carte,.lot,.train-nuit').filter(s => s.pauseAnimations).map(s => ({ s, visible: true }));
const regler = f => {
  if (calme.matches) { f.s.setCurrentTime(f.s.matches('.carte') ? 6.2 : 21); f.s.pauseAnimations(); }
  else if (f.visible && !fige) f.s.unpauseAnimations(); else f.s.pauseAnimations();
};
const surveiller = (el, suite) => new IntersectionObserver(([e]) => suite(e.isIntersecting)).observe(el);
for (const f of films) { surveiller(f.s, v => { f.visible = v; regler(f); }); regler(f); }
for (const z of $$('.ouverture,.pied,.foret')) surveiller(z, v => z.classList.toggle('hors', !v));
calme.addEventListener('change', () => films.forEach(regler));

// Le terrain au fil des saisons.
const lot = $('.lot');
if (lot && !calme.matches) {
  let la = false, hiver = true, t;
  const tourner = () => { clearTimeout(t); if (!la) return; if (!fige) { hiver = !hiver; lot.classList.toggle('en-hiver', hiver); lot.classList.toggle('en-ete', !hiver); } t = setTimeout(tourner, 6000); };
  new IntersectionObserver(([e]) => { if (e.isIntersecting !== la) { la = e.isIntersecting; tourner(); } }, { threshold: .35 }).observe(lot);
}

// Bouton « Arrêter les animations ».
const figer = $('.figer');
if (figer && !calme.matches) {
  const appliquer = v => { fige = v; if (v) finir(); racine.classList.toggle('fige', v); figer.textContent = v ? 'Relancer les animations' : 'Arrêter les animations'; films.forEach(regler); try { sessionStorage.setItem('fige', v ? '1' : ''); } catch {} };
  figer.hidden = false; figer.addEventListener('click', () => appliquer(!fige));
  let avant = ''; try { avant = sessionStorage.getItem('fige'); } catch {}
  if (avant) appliquer(true);
}
