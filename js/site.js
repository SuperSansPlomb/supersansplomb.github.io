const racine = document.documentElement, $ = (s, z = document) => z.querySelector(s), $$ = (s, z = document) => [...z.querySelectorAll(s)];
racine.classList.add('js');

// L'en-tête suit la lecture : un filet l'en détache dès qu'on quitte le haut de la page.
const tete = $('.tete');
if (tete) { const poser = () => tete.classList.toggle('colle', scrollY > 2); addEventListener('scroll', poser, { passive: true }); poser(); }

// Menu mobile : se referme après un choix, ou dès qu'on touche la page ailleurs.
const menu = $('.menu');
if (menu) {
  menu.addEventListener('click', e => { if (e.target.closest('a')) menu.open = false; });
  document.addEventListener('pointerdown', e => { if (menu.open && !menu.contains(e.target)) menu.open = false; });   // « click » ne part pas toujours d'un simple paragraphe sur iPhone
  menu.addEventListener('focusout', e => { if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; $('summary', menu).focus(); } });
}

/* Animations. La page écrite est toujours l'état final : sans script, à l'impression, ou si le lecteur
   préfère moins de mouvement, tout est déjà à sa place. */
const calme = matchMedia('(prefers-reduced-motion: reduce)');
let fige = false;                                              // voir le bouton au bas de la page
const EN = racine.lang.startsWith('en');                      // les pages anglaises partagent ce script
const nombre = n => String(n).replace(/\B(?=(\d{3})+$)/g, EN ? ',' : '\u00a0');
const jouer = (duree, pas, fin) => {                           // pas(u), u allant de 0 à 1 ; renvoie de quoi l'interrompre
  let id, t0;
  const image = t => { t0 ??= t; const u = fige ? 1 : Math.min(1, (t - t0) / duree); pas(u); if (u < 1) id = requestAnimationFrame(image); else fin?.(); };
  id = requestAnimationFrame(image);
  return () => cancelAnimationFrame(id);
};
// Les deux villes, année après année (livraisons du livre : 12 000 maisons à l'an 8, 32 000 à l'an 16, 50 000 à l'an 24).
const bati = an => an <= 1 ? 0 : an <= 8 ? Math.round(12000 * (an - 1) / 7) : an <= 16 ? 12000 + 2500 * (an - 8) : 32000 + 2250 * (an - 16);
const villes = $('.p-maisons'), annee = $('#annee');
let arreter = () => {};
const montrer = an => {
  const a = Math.floor(an + 1e-6), m = bati(a);
  $('[data-annee]').textContent = a;
  annee.step = an === a ? 1 : 'any'; annee.value = an; annee.style.setProperty('--p', (an - 1) / 23 * 100 + '%'); annee.setAttribute('aria-valuetext', EN ? `Year ${a}: ${nombre(m)} houses` : `Année ${a} : ${nombre(m)} maisons`);
  for (const g of $$('.an', villes)) { const venir = +g.dataset.an > a; if (!venir && g.classList.contains('avenir')) g.classList.add('neuf'); if (venir) g.classList.remove('neuf'); g.classList.toggle('avenir', venir); }
};
annee?.addEventListener('input', () => { arreter(); montrer(+annee.value); const m = bati(+annee.value);
  $('[data-legende]').textContent = EN ? 'Each house in the drawing stands for 100. ' + (m ? `By the end of year\u00a0${annee.value}, ${nombre(m)}\u00a0houses are built.` : 'The first year goes into preparing the site.')
    : 'Une maison du dessin en représente 100. ' + (m ? `À la fin de l’année\u00a0${annee.value}, ${nombre(m)}\u00a0maisons sont bâties.` : 'La première année sert à préparer le chantier.'); });

// La course, matin et soir : le train d'Huberdeau (48 min) contre l'auto de Saint-Jérôme. Une minute de trajet dure un dixième de seconde.
const COURSE = { matin: { depart: 420, auto: 75, jour: [.03, .14] }, soir: { depart: 1020, auto: 70, jour: [.8, .97] } };
const doux = u => u * u * u * (u * (6 * u - 15) + 10);
const noter = (z, quoi) => $$(`[data-quand=${quoi}]`, z).forEach(e => e.classList.add('la'));
const cadran = (z, t, d) => {                                  // t : minutes depuis minuit ; d : où en est le soleil dans sa journée
  $('[data-petite]', z).setAttribute('transform', `rotate(${(t / 2 % 360).toFixed(1)})`);
  $('[data-grande]', z).setAttribute('transform', `rotate(${(t * 6 % 360).toFixed(1)})`);
  $('[data-soleil]', z).setAttribute('transform', `translate(${(88 + 300 * d).toFixed(1)} ${(108 - 92 * Math.sin(Math.PI * d)).toFixed(1)})`);
};
const rouler = (z, acte, m) => {                               // m : minutes écoulées depuis le départ
  const c = COURSE[acte], retour = acte === 'soir', e = doux(Math.min(1, m / 48)), v = Math.min(1, m / c.auto), d = 214 * (v - Math.sin(10 * Math.PI * v) / (10 * Math.PI));
  const x = retour ? 12 + d : 226 - d, y = 214 - 5 * Math.max(0, 1 - (226 - x) / 24);
  z.classList.toggle('est-soir', retour); z.classList.toggle('freine', v > 0 && v < 1 && Math.cos(10 * Math.PI * v) > .3);
  $('[data-train]', z).setAttribute('transform', `translate(${(retour ? 8 + 318 * e : 326 - 318 * e).toFixed(2)} 112)`);
  $('[data-auto]', z).setAttribute('transform', `translate(${(retour ? x + 22.4 : x).toFixed(2)} ${y.toFixed(2)})${retour ? ' scale(-1 1)' : ''}`);
  $(`[data-file=${acte}] > g`, z).setAttribute('transform', `translate(${(retour ? d : -d).toFixed(2)} 214)`);
  cadran(z, c.depart + m, c.jour[0] + (c.jour[1] - c.jour[0]) * v);
  if (m >= 48) noter(z, acte + '-train');
  if (m >= c.auto) noter(z, acte + '-auto');
};
const JOURNEE = 18600;                                         // durée de la scène : l'aller, une pause, l'après-midi qui passe, le retour
const journee = (z, ms) => {
  if (ms < 9300) return rouler(z, 'matin', Math.min(75, Math.max(0, ms - 500) / 100));
  if (ms >= 11600) return rouler(z, 'soir', Math.min(70, (ms - 11600) / 100));
  const k = doux(Math.min(1, (ms - 9300) / 1700)); rouler(z, k < .5 ? 'matin' : 'soir', k < .5 ? 75 : 0); cadran(z, 495 + 525 * k, .14 + .66 * k);
};

// Toute la forêt du Québec en carrés de 100 km² : la caméra recule depuis les deux villes (116 km², un carré et un sixième).
const CARRES = 9060, TONS = ['#5E9A74', '#6AA680', '#558F6B'];
const peindre = (z, u) => {
  const b = $('.foret', z), c = $('canvas', z), r = $('.repere', z), d = Math.min(3, devicePixelRatio || 1), w = b.clientWidth;
  const pas = Math.round(w * d / (w > 600 ? 115 : w > 430 ? 110 : 105)) / d, nx = Math.floor(w / pas), ny = Math.ceil(CARRES / nx), h = ny * pas;      // côté d'un carré : un nombre entier de points de l'écran
  if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); b.style.height = h + 'px'; b.style.aspectRatio = 'auto'; }
  const g = c.getContext('2d'), ci = Math.floor(nx * .36), cj = Math.floor(ny * .56), e = u < .5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2, k = (.44 * h / pas) ** (1 - e);
  const vx = (ci + .58) * pas, vy = (cj + .5) * pas, ax = w / 2 + (vx - w / 2) * e, ay = h / 2 + (vy - h / 2) * e, X = i => (i * pas - vx) * k + ax, Y = j => (j * pas - vy) * k + ay;
  const cote = pas * k, vide = Math.max(1 / d, cote * .12), s = cote - vide;
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
  const i0 = Math.max(0, Math.floor((vx - ax / k) / pas)), i1 = Math.min(nx - 1, Math.ceil((vx + (w - ax) / k) / pas)), j0 = Math.max(0, Math.floor((vy - ay / k) / pas)), j1 = Math.min(ny - 1, Math.ceil((vy + (h - ay) / k) / pas));
  TONS.forEach((ton, n) => { g.fillStyle = ton; g.beginPath(); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (j * nx + i < CARRES && (i * 7 + j * 13 + (i * j) % 5) % 3 === n) g.rect(X(i), Y(j), s, s); g.fill(); });
  g.fillStyle = '#FFC44D'; g.fillRect(X(ci), Y(cj), s, s); g.fillRect(X(ci + 1), Y(cj), Math.max(s * .16, 1 / d), s);
  if (e < .45) {                                               // de près : la surface, et la mesure d'un carré
    const o = 1 - e / .45, q = Math.round(s * .2), m = Math.round(s * .1), bas = Y(cj) + s + vide + m; g.globalAlpha = o; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#14352B'; g.font = `600 ${q}px "Fira Titre",sans-serif`; g.fillText('100\u00a0km²', X(ci) + s / 2, Y(cj) + s / 2); g.font = `600 ${Math.round(s * .13)}px "Fira Titre",sans-serif`; g.fillText('16', X(ci + 1) + s * .08, Y(cj) + s / 2);
    g.fillRect(X(ci) + s / 2 - s * .3, Y(cj) + s + vide + m * .6, s * .6, m * 1.9); g.fillStyle = '#fff'; g.font = `600 ${Math.round(m * 1.35)}px "Fira",sans-serif`; g.fillText('10\u00a0km', X(ci) + s / 2, bas + m * .55);
    g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); for (const [a, b] of [[X(ci), X(ci) + s * .2], [X(ci) + s * .8, X(ci) + s]]) { g.moveTo(a, bas + m * .55); g.lineTo(b, bas + m * .55); } for (const a of [X(ci), X(ci) + s]) { g.moveTo(a, bas); g.lineTo(a, bas + m * 1.1); } g.stroke(); g.globalAlpha = 1;
  }
  r.style.left = (ci + .58) * pas + 'px'; r.style.top = vy + 'px'; r.style.opacity = u < 1 ? 0 : '';
};

let arretForet = () => {};
const SCENES = {
  prix: { cible: '.prix-net' }, travail: { cible: '.equipe' },
  maisons: { cible: '.quartiers', avant: () => montrer(1), joue: () => { arreter = jouer(7600, u => montrer(1 + 23 * u)); }, fin: () => montrer(24) },
  course: { cible: '.course', avant: z => { z.classList.add('joue'); $$('[data-quand]', z).forEach(e => e.classList.remove('la')); journee(z, 0); },
    fin: z => { $$('[data-quand]', z).forEach(e => e.classList.add('la')); rouler(z, 'soir', 70); },
    joue: z => {
      const b = $('.rejouer', z); let arret;
      const partir = () => { arret?.(); b.hidden = true; $$('[data-quand]', z).forEach(e => e.classList.remove('la')); arret = jouer(JOURNEE, u => journee(z, JOURNEE * u), () => { b.hidden = false; }); };
      partir(); b.addEventListener('click', partir); } },
  services: { lignes: '.services > li', toujours: true },
  foret: { cible: '.foret', revoir: true, avant: z => { arretForet(); peindre(z, 0); }, fin: z => { arretForet(); peindre(z, 1); },
    joue: z => { const t = setTimeout(() => { arretForet = jouer(4200, u => peindre(z, u)); }, 500); arretForet = () => clearTimeout(t); } },
  cascade: { cible: '.piste', lignes: 'li' }, carte: {},
};
const scenes = $$('[data-anime]'), etroit = matchMedia('(max-width:1060px)').matches;
const scene = z => SCENES[z.closest('[data-anime]').dataset.anime];
let finir = () => {}, reprendre = () => {};                     // tout mettre à l'état final ; remettre en place ce qui se rejoue
if (!calme.matches && 'IntersectionObserver' in window) {
  const attente = new Map(), rappels = new Map(), rejoues = []; // attente : dessin observé -> scène qui n'a pas encore joué
  const oublier = c => { clearTimeout(rappels.get(c)); rappels.delete(c); };
  const armer = (z, c) => { z.classList.add('attente'); scene(z).avant?.(z); attente.set(c, z); };
  const lancer = c => { const z = attente.get(c); if (!z) return; attente.delete(c); oublier(c); if (!scene(z).revoir) vigie.unobserve(c); void z.offsetWidth; z.classList.remove('attente'); scene(z).joue?.(z); };
  // Départ quand le dessin est bien en vue : 60 % de sa hauteur, ou la moitié de l'écran s'il est très grand. S'il reste à demi visible, il part au bout de deux secondes.
  const vigie = new IntersectionObserver(L => L.forEach(e => {
    const c = e.target, vu = e.intersectionRect.height, h = e.boundingClientRect.height;
    if (!attente.has(c)) return;
    if (vu > 0 && vu >= Math.min(.59 * h, .5 * innerHeight)) lancer(c);
    else if (vu < .34 * h) oublier(c);
    else if (!rappels.has(c)) rappels.set(c, setTimeout(() => lancer(c), 2000));
  }), { rootMargin: '0px 0px -12% 0px', threshold: Array.from({ length: 21 }, (_, i) => i / 20) });
  const attendre = (z, c) => {
    armer(z, c); vigie.observe(c);
    if (!scene(z).revoir) return;
    rejoues.push([z, c]); c.classList.add('revoir');             // se rejoue à chaque passage, et au toucher
    new IntersectionObserver(([e]) => { if (!e.isIntersecting && !attente.has(c) && !fige) armer(z, c); }).observe(c);
    c.addEventListener('click', () => { if (!fige) { armer(z, c); lancer(c); } });
  };
  for (const z of scenes) {
    const s = scene(z);
    if ((etroit || s.toujours) && s.lignes) $$(s.lignes, z).forEach(l => attendre(l, l));          // sur un téléphone, chaque ligne part quand elle arrive à l'écran
    else attendre(z, s.cible ? $(s.cible, z) : z);
  }
  finir = () => { for (const [c, z] of attente) { oublier(c); z.classList.remove('attente'); scene(z).fin?.(z); } attente.clear(); for (const [z] of rejoues) scene(z).fin(z); };
  reprendre = () => { for (const [z, c] of rejoues) { armer(z, c); vigie.unobserve(c); vigie.observe(c); } };
  addEventListener('beforeprint', () => finir());
} else for (const z of scenes) if (z.dataset.anime === 'foret') peindre(z, 1);
const foret = $('[data-anime=foret]');
if (foret) {
  const attend = () => foret.classList.contains('attente'); let l = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== l) { l = innerWidth; peindre(foret, attend() ? 0 : 1); } });
  document.fonts?.ready.then(() => { if (attend()) peindre(foret, 0); });                          // les mots du dessin, dans la bonne police
}

// Mouvements continus : trains, patineurs, nuages, étoiles. Ils s'arrêtent hors de l'écran, sur demande, ou si le lecteur préfère le calme.
const films = $$('.coupe-svg,.carte,.lot,.train-nuit').filter(s => s.pauseAnimations).map(s => ({ s, visible: true }));
const regler = f => {
  if (calme.matches) { f.s.setCurrentTime(f.s.matches('.carte') ? 6.2 : 21); f.s.pauseAnimations(); }
  else if (f.visible && !fige) f.s.unpauseAnimations(); else f.s.pauseAnimations();
};
const surveiller = (el, suite) => new IntersectionObserver(([e]) => suite(e.isIntersecting)).observe(el);
for (const f of films) { surveiller(f.s, v => { f.visible = v; regler(f); }); regler(f); }
for (const z of $$('.ouverture,.pied,.foret,.services > li')) surveiller(z, v => z.classList.toggle('hors', !v));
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
  const appliquer = v => { fige = v; if (v) finir(); else reprendre(); racine.classList.toggle('fige', v); figer.textContent = EN ? (v ? 'Restart the animations' : 'Stop the animations') : v ? 'Relancer les animations' : 'Arrêter les animations'; films.forEach(regler); try { sessionStorage.setItem('fige', v ? '1' : ''); } catch {} };
  figer.hidden = false; figer.addEventListener('click', () => appliquer(!fige));
  let avant = ''; try { avant = sessionStorage.getItem('fige'); } catch {}
  if (avant) appliquer(true);
}
