// Fabrique des cartes et noms des peuples.
export const PEUPLES = {
  B: { nom: 'Braises', fichier: 'braises' },
  M: { nom: 'Marées', fichier: 'marees' },
  R: { nom: 'Ronces', fichier: 'ronces' },
  A: { nom: 'Astres', fichier: 'astres' },
  O: { nom: 'Oracle', fichier: 'oracle', etiquette: 'Oracle' },
  F: { nom: 'Follet (fou)', fichier: 'follet', etiquette: 'Fou' },
};
export const COULEURS = ['B', 'M', 'R', 'A'];
const SIEGES = ['ronces', 'marees', 'astres', 'braises', 'follet', 'oracle'];

let portraits = {};
export async function chargerPortraits() {
  try { portraits = await (await fetch('/api/portraits')).json(); } catch { /* cartes sans image */ }
}
export const portrait = nom => portraits[`${nom}-1`] || portraits[nom] || '';
export const portraitSiege = i => portrait(SIEGES[i % 6]);

export const estCouleur = c => COULEURS.includes(c[0]);
export const nomCarte = c => estCouleur(c) ? `${c.slice(1)} des ${PEUPLES[c[0]].nom}` : PEUPLES[c[0]].nom;
export const icone = id => `<svg aria-hidden="true"><use href="#i-${id}"/></svg>`;

export function carte(c, balise = 'div', collection = false) {
  const el = document.createElement(balise), k = c[0], v = c.slice(1), f = PEUPLES[k].fichier;
  // Un portrait propre à une valeur (« braises-13 ») prime sur celui du peuple.
  const src = portrait(`${f}-${v}`) || portrait(f);
  const etiquette = PEUPLES[k].etiquette || PEUPLES[k].nom;
  const coin = `<b>${estCouleur(c) ? v : k}</b>${icone(k)}`;
  el.className = `carte c-${k}`;
  el.dataset.c = c;
  el.setAttribute('aria-label', nomCarte(c));
  el.innerHTML = `<div class="corps"><div class="face">${src ? `<img src="${src}" alt="" decoding="async"${collection ? ' loading="lazy"' : ''}>` : ''}
    <span class="coin">${coin}</span><span class="coin bas" aria-hidden="true">${coin}</span><span class="carte-nom">${etiquette}</span></div><div class="dos"></div></div>`;
  return el;
}
export function dos() {
  const el = document.createElement('div');
  el.className = 'carte dos-seul';
  el.innerHTML = '<div class="dos"></div>';
  return el;
}
