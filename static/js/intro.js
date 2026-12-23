// Courte ouverture illustrée, une seule fois par onglet. La reconnexion reste prioritaire.
const $ = id => document.getElementById(id);
const racine = $('intro');
const scenes = [...racine.querySelectorAll('[data-scene]')];
const barres = [...racine.querySelectorAll('.intro-progres i')];
const DUREES = [1550, 1550, 1550, 1550, 1450];
const CLE = 'augure.intro.bande-dessinee';
let minuteur, active = false, focusRetour = null;

function montrer(i) {
  if (!active) return;
  if (i >= scenes.length) return intro.fermer();
  scenes.forEach((s, j) => { s.hidden = j !== i; });
  barres.forEach((b, j) => { b.classList.toggle('vu', j <= i); });
  minuteur = setTimeout(() => montrer(i + 1), DUREES[i]);
}

export const intro = {
  ouvrir(revoir = false) {
    if (active) return;
    let dejaVue = false;
    try { dejaVue = !!sessionStorage.getItem(CLE); } catch { /* stockage indisponible */ }
    if (!revoir && (matchMedia('(prefers-reduced-motion: reduce)').matches || dejaVue)) return;
    try { sessionStorage.setItem(CLE, '1'); } catch { /* pas bloquant */ }
    rootLoad();
    focusRetour = revoir ? document.activeElement : null;
    $('accueil').inert = true;
    racine.hidden = false;
    active = true;
    $('intro-passer').focus({ preventScroll: true });
    montrer(0);
  },
  fermer() {
    if (!active) return;
    active = false;
    clearTimeout(minuteur);
    racine.hidden = true;
    $('accueil').inert = false;
    if (focusRetour && !$('accueil').hidden) focusRetour.focus({ preventScroll: true });
    focusRetour = null;
  },
};

function rootLoad() {
  for (const img of racine.querySelectorAll('img[data-src]')) {
    if (!img.getAttribute('src')) img.src = img.dataset.src;
  }
}
$('intro-passer').onclick = () => intro.fermer();
$('intro-revoir').onclick = () => intro.ouvrir(true);
document.addEventListener('keydown', e => {
  if (!active) return;
  if (e.key === 'Escape') { e.preventDefault(); intro.fermer(); }
  if (e.key === 'Tab') { e.preventDefault(); $('intro-passer').focus(); }
});
