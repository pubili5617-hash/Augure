// Fabrique des cartes et noms des peuples.
export const PEUPLES = {
  B: { nom: 'Clans du désert', fichier: 'braises', univers: 'Clans du désert', roles: [
    'Porteur d’eau', 'Palefrenier', 'Potière', 'Coureur', 'Conteur', 'Tisserand', 'Musicien', 'Guérisseur', 'Éclaireur', 'Caravanier', 'Gardien du feu', 'Protecteur', 'Cheffe de clan'] },
  M: { nom: 'Pirates', fichier: 'marees', univers: 'Pirates', roles: [
    'Moussaillon', 'Vigie', 'Matelot', 'Coq', 'Charpentier', 'Canonnier', 'Navigatrice', 'Chirurgien', 'Bosco', 'Intendant', 'Sorcière', 'Seconde', 'Capitaine'] },
  R: { nom: 'Gobelins', fichier: 'ronces', univers: 'Gobelins', roles: [
    'Cueilleur', 'Gardien', 'Herboriste', 'Éclaireur', 'Piégeur', 'Fermier', 'Alchimiste', 'Barde', 'Dresseur', 'Veilleur', 'Chamane', 'Chasseuse', 'Roi gobelin'] },
  A: { nom: 'Aristocrates', fichier: 'astres', univers: 'Aristocrates', roles: [
    'Page', 'Valet', 'Couturière', 'Marchand', 'Cuisinier', 'Élégante', 'Érudit', 'Musicien', 'Patricien', 'Comtesse', 'Marquis', 'Duchesse', 'Monarque'] },
  O: { nom: 'Wizard', fichier: 'oracle', etiquette: 'Wizard', roles: ['Le Sage', 'La Voyante', 'Le Mystique', 'Le Prophète'] },
  F: { nom: 'Fou', fichier: 'follet', etiquette: 'Fou', roles: ['Le Farceur', 'Le Bouffon', 'L’Arlequine', 'Le Masqué'] },
};
export const roleCarte = c => PEUPLES[c[0]].roles[Number(c.slice(1)) - 1];
export const COULEURS = ['B', 'M', 'R', 'A'];
const SIEGES = ['ronces', 'marees', 'astres', 'braises', 'follet', 'oracle'];

let portraits = {};
export async function chargerPortraits() {
  try {
    const reponse = await fetch('/api/portraits', { cache: 'no-store' });
    if (reponse.ok) portraits = await reponse.json();
    // Les huit figures spéciales sont préchargées en JPEG, y compris sur Safari.
    for (const f of ['follet', 'oracle']) for (let i = 1; i <= 4; i++) {
      const img = new Image();
      img.src = portraits[`${f}-${i}-compat`] || portraits[`${f}-${i}`] || portraits[f];
    }
  } catch { /* les noms et symboles restent lisibles */ }
}
export const portrait = nom => portraits[`${nom}-1`] || portraits[nom] || '';
export const portraitSiege = i => portrait(SIEGES[i % 6]);
export const estAvatarCarte = a => typeof a==='string' && /^carte:(?:[BMRA](?:[1-9]|1[0-3])|[OF][1-4])$/.test(a);
export function portraitCarte(c) {
  const f=PEUPLES[c[0]]?.fichier, v=c.slice(1);
  if(!f)return '';
  return (!estCouleur(c)&&portraits[`${f}-${v}-compat`])||portraits[`${f}-${v}`]||portraits[f]||'';
}
export const sourceAvatar = a => estAvatarCarte(a)?portraitCarte(a.slice(6)):typeof a==='string'&&a.startsWith('data:image/jpeg;base64,')?a:'';

export const estCouleur = c => COULEURS.includes(c[0]);
export const nomCarte = c => estCouleur(c) ? `${c.slice(1)} — ${PEUPLES[c[0]].nom}` : PEUPLES[c[0]].nom;
export const icone = id => `<svg aria-hidden="true"><use href="#i-${id}"/></svg>`;

export function carte(c, balise = 'div', collection = false) {
  const el = document.createElement(balise), k = c[0], v = c.slice(1), f = PEUPLES[k].fichier;
  // Un portrait propre à une valeur (« braises-13 ») prime sur celui du peuple.
  const sources = [...new Set([!estCouleur(c) && portraits[`${f}-${v}-compat`], portraits[`${f}-${v}`], portraits[f]].filter(Boolean))];
  const etiquette = PEUPLES[k].etiquette || roleCarte(c);
  const coin = `<b>${estCouleur(c) ? v : k === 'O' ? 'W' : k}</b>${icone(k)}`;
  el.className = `carte c-${k}`;
  el.dataset.c = c;
  el.setAttribute('aria-label', nomCarte(c));
  el.title = `${nomCarte(c)} · ${roleCarte(c)}`;
  el.innerHTML = `<div class="corps"><div class="face">
    <span class="portrait-secours" aria-hidden="true">${icone(k)}</span><span class="coin">${coin}</span><span class="coin bas" aria-hidden="true">${coin}</span><span class="carte-nom">${etiquette}</span></div><div class="dos"></div></div>`;
  if (sources.length) {
    const image = new Image();
    image.alt = '';
    image.decoding = collection ? 'async' : 'auto';
    if (collection) image.loading = 'lazy';
    let index = 0;
    image.onerror = () => {
      if (++index < sources.length) image.src = sources[index];
      else { image.remove(); el.classList.add('portrait-indisponible'); }
    };
    image.src = sources[0];
    el.querySelector('.face').prepend(image);
  } else el.classList.add('portrait-indisponible');
  return el;
}
export function dos() {
  const el = document.createElement('div');
  el.className = 'carte dos-seul';
  el.innerHTML = '<div class="dos"></div>';
  return el;
}

