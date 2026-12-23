// Les mondes et les niveaux s'ouvrent uniquement après les victoires précédentes.
export const mondeTermine = (r, etoiles) => r.niveaux.every(n => etoiles(n.id) > 0);
export const mondeOuvert = (regions, c, etoiles) =>
  Number.isInteger(c) && c >= 0 && c < regions.length &&
  regions.slice(0, c).every(r => mondeTermine(r, etoiles));
export function niveauOuvert(regions, n, etoiles) {
  if (!mondeOuvert(regions, n.c, etoiles)) return false;
  const niveaux = regions[n.c].niveaux;
  const i = niveaux.findIndex(m => m.id === n.id);
  return i >= 0 && niveaux.slice(0, i).every(m => etoiles(m.id) > 0);
}
export function mondeActuel(regions, etoiles) {
  const c = regions.findIndex(r => !mondeTermine(r, etoiles));
  return c < 0 ? regions.length - 1 : c;
}
