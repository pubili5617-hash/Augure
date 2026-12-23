// WebSocket avec reprise automatique de la partie.
const CLE = 'augure.siege';
let ws, essais = 0, minuteur, dernier = 0, arrete = false, enAttente = null, recevoir, statut;

export const siege = {
  lire() { try { return JSON.parse(localStorage.getItem(CLE)); } catch { return null; } },
  garder(s) { localStorage.setItem(CLE, JSON.stringify(s)); },
  oublier() { localStorage.removeItem(CLE); },
};

export function demarrer(surMessage, surStatut) {
  recevoir = surMessage; statut = surStatut;
  ouvrir();
  setInterval(() => {
    if (ws?.readyState !== 1) return;
    // Lien muet (téléphone passé du wifi à la 4G) : on n'attend pas l'expiration TCP.
    if (Date.now() - dernier > 25000) return relancer();
    ws.send('{"t":"ping"}');
  }, 10000);
  const retour = () => { if (!document.hidden && !arrete && ws?.readyState !== 1) { essais = 0; relancer(); } };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || arrete) return;
    if (ws?.readyState === 1) {
      const avant = dernier;
      ws.send('{"t":"ping"}');
      setTimeout(() => { if (dernier === avant && !document.hidden) relancer(); }, 2500);
    } else retour();
  });
  addEventListener('online', retour);
}

function relancer() {
  if (ws) { ws.onclose = ws.onmessage = ws.onopen = null; ws.close(); }
  ouvrir();
}
export function reprendre() { arrete = false; relancer(); }

function ouvrir() {
  clearTimeout(minuteur);
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  ws.onopen = () => {
    essais = 0; dernier = Date.now();
    statut(true);
    const s = siege.lire();
    if (enAttente) { ws.send(JSON.stringify(enAttente)); enAttente = null; }
    else if (s) ws.send(JSON.stringify({ t: 'resume', ...s }));
  };
  ws.onmessage = e => {
    dernier = Date.now();
    const m = JSON.parse(e.data);
    if (m.t === 'pong') return;
    if (m.t === 'replaced') arrete = true;
    recevoir(m);
  };
  ws.onclose = () => {
    statut(false);
    if (!arrete) minuteur = setTimeout(ouvrir, Math.min(5000, 300 * 1.7 ** essais++));
  };
}

/** `patiente` : conserver le message jusqu'à l'ouverture (entrée dans une partie). */
export function envoyer(m, patiente = false) {
  if (ws?.readyState === 1) { ws.send(JSON.stringify(m)); return true; }
  if (patiente) enAttente = m;
  return false;
}
