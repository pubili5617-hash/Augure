import { COULEURS, PEUPLES, carte, chargerPortraits, dos, icone, nomCarte, portrait, portraitSiege, roleCarte, sourceAvatar } from './cartes.js';
import { alerte, arrive, banniere, calme, eclat, malice, pause, retourner, vole } from './effets.js';
import { demarrer, envoyer, reprendre, siege } from './reseau.js';
import { basculer, estMuet, reveiller, son, volumes, reglerVolume } from './sons.js';
import { intro } from './intro.js';
import { profil } from './profil.js';

import { histoire } from './histoire.js';
const $ = id => document.getElementById(id);
const el = (balise, classe, texte) => {
  const e = document.createElement(balise);
  if (classe) e.className = classe;
  if (texte != null) e.textContent = texte;
  return e;
};
const signe = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
const nombre = n => (n < 0 ? '−' : '') + Math.abs(n);

let etat = null;       // dernier état reçu
let distribue = false; // animation de distribution en cours
let choisie = null;    // carte levée dans la main
let reprise = true;    // le prochain état est une reprise : pas d'animation
let invite = (location.pathname.match(/^\/s\/([a-z]{4})$/i) || [])[1]?.toUpperCase() || null;

// ---------------------------------------------------------------- écrans
function ecran(nom) {
  if (nom !== 'accueil') {
    intro.fermer();
    for (const id of ['solo-configuration', 'amis-configuration', 'choix-avatar', 'histoire', 'histoire-rencontre', 'mission-detail', 'histoire-journal', 'histoire-evenement', 'reglages-son']) $(id).close();
  }
  for (const id of ['accueil', 'salon', 'jeu']) $(id).hidden = id !== nom;
  if (nom !== 'jeu') { $('vol').replaceChildren(); $('bilan').close(); }
}

function accueil() {
  etat = null;
  distribue = false;
  ecran('accueil');
  $('choix').hidden = !!invite;
  $('btn-rejoindre-invite').hidden = $('invitation').hidden = !invite;
  $('invitation').textContent = invite ? `On vous attend au salon ${invite}.` : '';
}

let soloBots = Math.min(5, Math.max(2, +localStorage.getItem('augure.bots') || 3));
const manchesMemorisees = Number(localStorage.getItem('augure.manches'));
let soloManches = Number.isInteger(manchesMemorisees) && manchesMemorisees > 0 ? manchesMemorisees : null;
const maxManches = joueurs => Math.floor(60 / Math.max(3, joueurs));
const choixManches = select => select.value === 'max' ? null : Number(select.value);
function optionsManches(select, maximum, nombre) {
  const valeur = nombre == null ? 'max' : String(Math.min(Math.max(1, nombre), maximum));
  if (select.dataset.maximum !== String(maximum)) {
    const options = [new Option(`Toutes (${maximum})`, 'max')];
    for (let i = 1; i <= maximum; i++) options.push(new Option(String(i), String(i)));
    select.replaceChildren(...options);
    select.dataset.maximum = maximum;
  }
  select.value = valeur;
}
$('solo-manches').onchange = e => {
  soloManches = choixManches(e.target);
  localStorage.setItem('augure.manches', soloManches ?? '');
};
function compteurSolo() {
  $('solo-bots').textContent = `${soloBots} bots`;
  const [moins, plus] = $('compteur-solo').querySelectorAll('button');
  moins.disabled = soloBots <= 2; plus.disabled = soloBots >= 5;
  const maximum = maxManches(soloBots + 1);
  if (soloManches != null) {
    soloManches = Math.min(soloManches, maximum);
    localStorage.setItem('augure.manches', soloManches);
  }
  optionsManches($('solo-manches'), maximum, soloManches);
}
$('compteur-solo').onclick = e => {
  const pas = +e.target.dataset?.pas;
  if (!pas) return;
  soloBots = Math.min(5, Math.max(2, soloBots + pas));
  localStorage.setItem('augure.bots', soloBots);
  compteurSolo();
};
const nom = () => {
  const n = $('nom').value.trim();
  localStorage.setItem('augure.nom', n);
  return n;
};
function entrer(m) {
  if (profil.enCours) return alerte('Patientez pendant la préparation de votre photo.');
  siege.oublier();
  reprise = false;
  if (!envoyer({ ...m, name: nom(), avatar: profil.photo }, true)) alerte('Connexion au serveur…');
}
let mission = null, retourHistoire = false;
histoire.init(n => {
  if (profil.enCours) { histoire.ouvrir(); return alerte('Patientez pendant la préparation de votre photo.'); }
  mission = n; entrer({t:'solo',mission:n.id,bots:n.bots,rounds:n.rounds});
});
const modeArene=localStorage.getItem('augure.arene')==='taverne'?'taverne':'random';
$('solo-arene').value=modeArene;
$('solo-arene').onchange=e=>localStorage.setItem('augure.arene',e.target.value);
$('btn-solo').onclick = () => { mission=null; $('solo-configuration').close(); entrer({ t: 'solo', bots: soloBots, rounds: soloManches, arena:$('solo-arene').value }); };
$('btn-creer').onclick = () => { mission=null; $('amis-configuration').close(); entrer({ t: 'create', arena:localStorage.getItem('augure.arene')==='taverne'?'taverne':'random' }); };
$('code').oninput = () => { $('code-erreur').hidden = true; };
$('btn-rejoindre-invite').onclick = () => entrer({ t: 'join', code: invite });
$('form-accueil').onsubmit = e => {
  e.preventDefault();
  if (invite) return entrer({ t: 'join', code: invite });
  const code = $('code').value.trim();
  if (document.activeElement === $('nom') && !code) return $('nom').blur();
  if (!$('amis-configuration').open) return;
  if (!/^[a-z]{4}$/i.test(code)) { $('code-erreur').hidden = false; return $('code').focus(); }
  mission = null;
  $('amis-configuration').close();
  entrer({ t: 'join', code });
};

// ---------------------------------------------------------------- salon
function salon(s) {
  ecran('salon');
  const hote = s.you === s.host, total = s.players.length + s.bots;
  $('salon-code').textContent = s.code;
  $('salon-sieges').replaceChildren(...s.players.map((p, i) => {
    const li = el('li', p.on ? '' : 'absent');
    li.append(avatarJoueur(p, i, 'avatar-salon'), el('span', '', p.name), el('small', '', !p.on ? 'déconnecté' : i === s.host ? (i === s.you ? 'vous, hôte' : 'hôte') : i === s.you ? 'vous' : ''));
    return li;
  }), ...Array.from({ length: s.bots }, () => {
    const li = el('li');
    li.append(el('span', '', 'Bot'), el('small', '', 'pour compléter'));
    return li;
  }));
  $('salon-bots').hidden = $('btn-lancer').hidden = !hote;
  $('salon-nb-bots').textContent = s.bots;
  const [moins, plus] = $('compteur-salon').querySelectorAll('button');
  moins.disabled = s.bots <= 0; plus.disabled = total >= 6;
  $('btn-lancer').disabled = total < 3;
  const maximum = s.maxRounds ?? maxManches(total), manches = s.rounds ?? maximum;
  optionsManches($('salon-manches'), maximum, s.rounds);
  $('salon-manches').disabled = !hote;
  $('salon-arene').value=s.arenaMode==='taverne'?'taverne':'random';
  $('salon-arene').disabled=!hote;
  const duree = `${total} joueurs · ${manches} manche${manches === 1 ? '' : 's'}.`;
  $('salon-note').textContent = !hote ? `L’hôte lancera la partie. ${duree}` : total < 3 ? 'Il faut au moins 3 joueurs, bots compris.' : duree;
}
$('compteur-salon').onclick = e => {
  const pas = +e.target.dataset?.pas;
  if (pas && etat) envoyer({ t: 'bots', count: etat.bots + pas });
};
$('salon-manches').onchange = e => { if (etat && etat.you === etat.host) envoyer({ t: 'rounds', count: choixManches(e.target) }); };
$('salon-arene').onchange=e=>{if(etat&&etat.you===etat.host){localStorage.setItem('augure.arene',e.target.value);$('solo-arene').value=e.target.value;envoyer({t:'arena',mode:e.target.value});}};
$('btn-lancer').onclick = () => envoyer({ t: 'start' });
$('btn-partager').onclick = async () => {
  const url = `${location.origin}/s/${etat.code}`;
  if (navigator.share) {
    try { return await navigator.share({ title: 'Augure', text: `Rejoins ma table d'Augure, code ${etat.code}`, url }); }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(url); alerte('Lien copié.'); } catch { prompt("Lien d'invitation", url); }
};

// ---------------------------------------------------------------- partie
const zone = p => (document.querySelector(`[data-p="${p}"] .medaillon`) || $('table')).getBoundingClientRect();

function avatarJoueur(p, i, classe = '') {
  const img = new Image();
  img.className = classe;
  img.alt = '';
  const fallback = (p.portrait && portrait(p.portrait)) || portraitSiege(i);
  const src=sourceAvatar(p.avatar);
  if (src) img.onerror = () => { img.onerror = null; if (fallback) img.src = fallback; };
  img.src = src || fallback;
  return img;
}
function joueur(s, i) {
  const g = s.game, p = s.players[i], bid = g.bids[i], won = g.won[i];
  const d = el('div', 'joueur');
  d.dataset.p = i;
  d.classList.toggle('actif', g.turn === i);
  d.classList.toggle('gagne', g.phase === 'trick_end' && g.winner === i);
  d.classList.toggle('donneur', g.dealer === i);
  d.classList.toggle('absent', !p.on);
  const visible = g.blind && i !== s.you ? g.visibleCards?.[i] : null;
  const m = el('div', `medaillon${visible ? ' carte-adverse' : ''}`);
  if (visible) {
    const k = carte(visible);
    k.setAttribute('role', 'img');
    k.setAttribute('aria-label', `${p.name} : ${nomCarte(visible)}`);
    m.append(k);
  } else if (p.avatar || portraitSiege(i)) m.append(avatarJoueur(p, i));
  const plis = el('div', 'plis', bid == null ? '–' : `${won} / ${bid}`);
  plis.setAttribute('aria-label', bid == null ? "pas encore d'annonce" : `${won} plis gagnés sur ${bid} annoncés`);
  if (bid != null) plis.classList.add(won === bid ? 'juste' : won > bid ? 'trop' : 'reste');
  const nomEl = el('div', 'nom', i === s.you ? 'Vous' : p.name), pts = el('div', 'pts', `${nombre(g.scores[i])} pts`);
  if (i === s.you) {
    const t = el('div');
    if (bid != null) {
      plis.textContent = `${won} / ${bid} plis`;
      const reste = bid - won;
      const disponibles = g.round - g.won.reduce((a, b) => a + b, 0);
      const note = reste < 0 ? `${-reste} de trop` : reste === 0 ? 'Objectif atteint' : reste > disponibles ? 'Objectif impossible' : `Encore ${reste} à faire`;
      t.append(plis, el('div', `objectif ${reste < 0 || reste > disponibles ? 'danger' : ''}`, note), pts);
    } else t.append(plis, pts);
    d.append(m, t);
  } else d.append(m, nomEl, plis, pts);
  return d;
}

function consigne(s) {
  const g = s.game, moi = g.turn === s.you, qui = s.players[g.turn]?.name;
  if (g.phase === 'trick_end') return [g.winner === s.you ? 'Vous remportez le pli' : `${s.players[g.winner].name} remporte le pli`, g.winner === s.you];
  if (g.phase === 'choose_trump') return moi ? ["À vous de choisir l’atout", true] : [`${qui} choisit l’atout…`];
  if (g.phase === 'bid') return moi ? ['À vous d\'annoncer', true] : [`${qui} annonce…`];
  if (g.phase !== 'play') return [''];
  if (!moi) return [s.players[g.turn].on ? `${qui} joue…` : `${qui} est déconnecté…`];
  if (choisie && g.legal.includes(choisie)) return ['Touchez encore pour jouer', true];
  const d = g.ledSuit;
  if (d) return [g.hand.some(c => c[0] === d) ? `Suivez les ${PEUPLES[d].nom}` : 'Couleur absente : jeu libre', true];
  return ['À vous de jouer', true];
}

function dessinerAtout(g) {
  const z = $('atout');
  z.replaceChildren();
  if (g.trumpCard) z.append(carte(g.trumpCard));
  const t = el('div', 'txt', 'Atout fixe'), b = el('b', g.trump ? `c-${g.trump}` : '');
  if (g.trump) { b.innerHTML = icone(g.trump); b.append(PEUPLES[g.trump].nom); b.style.color = 'var(--c)'; }
  else b.textContent = g.phase === 'choose_trump' ? 'à choisir' : 'aucun';
  t.append(b);
  z.append(t);
}

function dessinerDemandee(g) {
  const z = $('demandee');
  z.hidden = !['play', 'trick_end'].includes(g.phase);
  z.replaceChildren();
  if (z.hidden) return;
  const d = g.ledSuit, b = el('b', d ? `c-${d}` : '');
  if (d) { b.innerHTML = icone(d); b.append(PEUPLES[d].nom); b.style.color = 'var(--c)'; }
  else b.textContent = 'à définir';
  z.append(el('div', '', 'Couleur demandée'), b);
}

function dessinerCentre(s, avant) {
  const g = s.game, z = $('centre'), moi = g.turn === s.you;
  if (moi && g.phase === 'bid') {
    if (z.firstChild?.dataset.r === `b${g.round}`) return;
    const p = el('div', 'panneau'), n = el('div', `nombres${g.round > 11 ? ' serre' : ''}`);
    p.dataset.r = `b${g.round}`;
    p.append(el('h2', '', g.blind ? 'Annonce à l’aveugle' : 'Combien de plis ?'), n);
    const autorisees = new Set(g.legalBids);
    for (let i = 0; i <= g.round; i++) {
      const b = el('button', '', i);
      b.disabled = !autorisees.has(i);
      if (b.disabled) b.setAttribute('aria-label', `${i} plis — annonce interdite`);
      b.onclick = () => { son('touche'); envoyer({ t: 'bid', v: i }) || alerte('Reconnexion en cours…'); };
      n.append(b);
    }
    if (autorisees.size < g.round + 1) {
      p.append(el('p', 'annonce-interdite', 'Vous ne pouvez pas annoncer ce nombre.'));
    }
    return z.replaceChildren(p);
  }
  if (moi && g.phase === 'choose_trump') {
    const p = el('div', 'panneau'), n = el('div', 'peuples');
    p.append(el('h2', '', 'Choisissez l’atout'), el('p', '', g.blind ? 'Votre carte reste cachée.' : 'Vous annoncez vos plis juste après.'), n);
    for (const c of COULEURS) {
      const b = el('button', `c-${c}`);
      b.append(Object.assign(new Image(), { src: portrait(PEUPLES[c].fichier), alt: '' }), el('span', '', PEUPLES[c].nom));
      b.onclick = () => envoyer({ t: 'trump', v: c }) || alerte('Reconnexion en cours…');
      n.append(b);
    }
    return z.replaceChildren(p);
  }
  if (!['play', 'trick_end'].includes(g.phase)) {
    if (g.blind && g.phase !== 'donne') {
      const p = el('div', 'panneau');
      p.append(el('h2', '', 'Manche à l’aveugle'), el('p', '', 'Votre carte reste cachée jusqu’à la fin des annonces.'));
      return z.replaceChildren(p);
    }
    return z.replaceChildren();
  }

  // Pli en cours : on garde les cartes déjà posées, on ajoute les nouvelles.
  let pli = z.querySelector('.pli');
  if (!pli) { pli = el('div', 'pli'); z.replaceChildren(pli); }
  const n = s.players.length;
  pli.style.setProperty('--n', n > 4 ? 3 : n);
  pli.classList.toggle('double', n > 4);
  const posees = [...pli.querySelectorAll('figure:not(.vide)')];
  const memes = posees.every((f, i) => g.trick[i]?.[1] === f.dataset.c);
  if (!memes) {
    if (!g.trick.length && avant?.game?.winner != null) ramasser(posees, avant.game.winner);
    pli.replaceChildren();
  }
  const deja = memes ? posees.length : 0;
  pli.querySelectorAll('.vide').forEach(v => v.remove());
  const neuves = g.trick.slice(deja).map(([p, c]) => {
    const f = el('figure');
    f.dataset.c = c;
    const k = carte(c);
    k.setAttribute('role', 'img');
    k.setAttribute('aria-label', nomCarte(c));
    f.append(k, el('figcaption', '', p === s.you ? 'Vous' : s.players[p].name));
    return [f, k, p, c];
  });
  pli.append(...neuves.map(x => x[0]));
  for (let i = g.trick.length; i < n; i++) {
    const v = el('figure', 'vide');
    v.append(el('div', 'place'), el('figcaption', '', '\u00a0'));
    pli.append(v);
  }
  if (avant?.game) for (const [, k, p, c] of neuves) {
    arrive(k, p === s.you ? rectJouee : zone(p), { retourne: p !== s.you });
    son('carte');
    if (c[0] === 'O') setTimeout(() => {
      const r = k.getBoundingClientRect();
      if (r.width) eclat(r.left + r.width / 2, r.top + r.height / 2);
      son('oracle');
    }, 330);
    if (c[0] === 'F') {
      son('follet');
      if(!calme)setTimeout(()=>{if(!k.isConnected||$('jeu').hidden)return;const r=k.getBoundingClientRect();if(r.width)malice(r.left+r.width/2,r.top+r.height/2);},330);
    }
  }
  const figs = pli.querySelectorAll('figure');
  const gagnant = g.phase === 'trick_end' ? g.trick.findIndex(([p]) => p === g.winner) : -1;
  if (gagnant >= 0) setTimeout(() => figs[gagnant].classList.add('gagnante'), avant ? 550 : 0);
}

function ramasser(figures, gagnant) {
  const vers = zone(gagnant);
  figures.forEach((f, i) => {
    const k = f.querySelector('.carte'), r = k.getBoundingClientRect();
    k.style.setProperty('--cw', `${r.width}px`);
    vole(k, r, vers, { duree: 420, delai: i * 35, echelle: .3 });
  });
}

// ---------------------------------------------------------------- main du joueur
let rectJouee = null;

function dessinerMain(s) {
  const g = s.game, z = $('main'), main = g.blind ? ['?'] : g.hand, n = main.length;
  if (choisie && !g.hand.includes(choisie)) choisie = null;
  const large = z.clientWidth, paysage = innerHeight < 480 && innerWidth > innerHeight;
  const rangs = !paysage && n > (large > 600 ? 13 : 8) ? 2 : 1;
  const cw = Math.round(Math.min(rangs === 2 ? 66 : 78, Math.max(44, innerHeight * (paysage ? .13 : rangs === 2 ? .085 : .1))) * (innerHeight > 800 && large > 600 ? 1.25 : 1));
  const ch = cw * 1.5, parRang = Math.ceil(n / rangs), decal = ch * .56;
  z.style.setProperty('--cw', `${cw}px`);
  z.style.setProperty('--leve', `${cw * .1}px`);
  z.style.height = `${Math.round(ch + (rangs - 1) * decal)}px`;
  const vues = new Map([...z.children].map(k => [k.dataset.c, k]));
  const monTour = g.phase === 'play' && g.turn === s.you;
  main.forEach((c, i) => {
    let k = vues.get(c);
    vues.delete(c);
    if (!k) {
      if (c === '?') {
        k = dos();
        k.dataset.c = '?';
        k.setAttribute('role', 'img');
      } else {
        k = carte(c, 'button');
        k.type = 'button';
        k.onclick = () => toucher(c);
      }
      z.append(k);
    }
    const r = Math.floor(i / parRang), nb = r < rangs - 1 ? parRang : n - parRang * (rangs - 1), j = i - r * parRang;
    const pas = nb > 1 ? Math.min(cw + 6, (large - cw) / (nb - 1)) : 0;
    k.style.setProperty('--x', `${(large - cw - pas * (nb - 1)) / 2 + j * pas}px`);
    k.style.setProperty('--y', `${r * decal}px`);
    k.style.zIndex = i + 1;
    k.classList.toggle('interdite', monTour && !g.legal.includes(c));
    k.classList.toggle('choisie', c === choisie);
    k.setAttribute('aria-label', c === '?' ? 'Votre carte cachée jusqu’à la fin des annonces' : nomCarte(c));
    if (c !== '?') k.setAttribute('aria-pressed', c === choisie);
  });
  vues.forEach(k => { rectJouee = k.getBoundingClientRect(); k.remove(); });
}

function toucher(c) {
  const g = etat?.game;
  if (!g || distribue) return;
  const monTour = g.phase === 'play' && g.turn === etat.you;
  if (monTour && !g.legal.includes(c)) {
    const k = $('main').querySelector(`[data-c="${c}"]`);
    k.classList.remove('non'); void k.offsetWidth; k.classList.add('non');
    choisie = null;
    alerte(`Il faut suivre les ${PEUPLES[g.ledSuit].nom}.`);
  } else if (choisie === c) {
    if (monTour) { if (!envoyer({ t: 'play', v: c })) alerte('Reconnexion en cours…'); return; }
    choisie = null;
  } else { choisie = c; son('touche'); }
  dessinerMain(etat);
  dessinerMoi(etat);
}
document.addEventListener('click', e => {
  if (choisie && etat?.game && !e.target.closest('#main')) { choisie = null; dessinerMain(etat); dessinerMoi(etat); }
});

function dessinerMoi(s) {
  const [texte, vif] = consigne(s);
  const tour = s.game.phase === 'play' && s.game.turn === s.you;
  const message = el('div', `invite${vif ? ' vif' : ''}${tour ? ' mon-tour' : ''}`);
  if (tour) {
    message.append(el('strong', 'tour-titre', 'À vous de jouer !'));
    if (texte !== 'À vous de jouer') message.append(el('span', 'tour-detail', texte));
  } else message.textContent = texte;
  $('moi').replaceChildren(joueur(s, s.you), message);
}

function dessinerPression(g) {
  const z = $('pression');
  z.hidden = !['play', 'trick_end'].includes(g.phase);
  if (z.hidden) { z.replaceChildren(); return; }
  const annonces = g.bids.reduce((a, b) => a + b, 0);
  const restants = g.round - g.won.reduce((a, b) => a + b, 0);
  const aFaire = g.bids.reduce((a, b, i) => a + Math.max(0, b - g.won[i]), 0);
  const ecart = aFaire - restants;
  const bilan = ecart > 0 ? `${ecart} de trop` : ecart < 0 ? `${-ecart} non demandé${ecart < -1 ? 's' : ''}` : 'Équilibre';
  z.replaceChildren(el('div', 'pression-total', `${annonces} annoncé${annonces === 1 ? '' : 's'} / ${g.round} pli${g.round === 1 ? '' : 's'}`),
    el('div', 'pression-reste', `${aFaire} à faire / ${restants} restant${restants === 1 ? '' : 's'}`),
    el('strong', `pression-ecart${ecart ? ' tension' : ''}`, bilan));
}

function dessiner(s, avant) {
  const g = s.game, n = s.players.length;
  $('manche').textContent = `Manche ${g.round} sur ${g.rounds}`;
  $('rivaux').replaceChildren(...Array.from({ length: n - 1 }, (_, k) => joueur(s, (s.you + 1 + k) % n)));
  dessinerMain(s);
  if (avant?.game?.blind && !g.blind && g.round === 1 && g.phase === 'play') {
    const corps = $('main').querySelector('.carte .corps');
    if (corps && !calme) retourner(corps, [{ transform: 'rotateY(180deg)' }, { transform: 'none' }], { duration: 450, easing: 'ease-out' });
    if (corps) son('retourne');
  }
  dessinerMoi(s);
  dessinerPression(g);
  dessinerAtout(g);
  dessinerDemandee(g);
  dessinerCentre(s, avant);
}

// ---------------------------------------------------------------- distribution
async function distribuer(s) {
  const g = s.game, n = s.players.length;
  distribue = true;
  choisie = null;
  dessiner({ ...s, game: { ...g, phase: 'donne', turn: null, trumpCard: null, trump: null } }, null);
  $('atout').replaceChildren();
  const cartes = [...$('main').children];
  if (!calme) {
    cartes.forEach(k => { k.style.visibility = 'hidden'; });
    const r = $('table').getBoundingClientRect();
    const paquet = { left: r.left + r.width / 2, top: r.top + r.height / 2, width: 0, height: 0 };
    const tours = Math.min(5, g.round), pas = Math.min(70, 1000 / (tours * n));
    for (let t = 0, i = 0; t < tours; t++) for (let k = 1; k <= n; k++, i++) {
      const p = (g.dealer + k) % n, d = dos();
      d.style.setProperty('--cw', '52px');
      vole(d, paquet, p === s.you ? $('main').getBoundingClientRect() : zone(p), { delai: i * pas, duree: 330, echelle: p === s.you ? 1.1 : .5 });
      if (i % 2 === 0) setTimeout(() => son('donne'), i * pas);
    }
    await pause(tours * n * pas + 180);
    cartes.forEach((k, i) => {
      k.style.visibility = '';
      retourner(k.querySelector('.corps'), [{ transform: 'rotateY(180deg)' }, { transform: 'none' }], { duration: 380, delay: i * 18, easing: 'ease-out', fill: 'backwards' });
    });
    if (!g.blind) son('retourne');
    await pause(350);
  }
  // Retournement de l'atout, en grand, puis envol vers son emplacement.
  if (etat?.game?.round === g.round && !$('jeu').hidden) {
    if (g.trumpCard) {
      const c = g.trumpCard, r = $('table').getBoundingClientRect(), scene = el('div', 'scene'), k = carte(c);
      k.style.setProperty('--cw', '118px');
      k.style.left = `${r.left + r.width / 2 - 59}px`;
      k.style.top = `${r.top + r.height / 2 - 100}px`;
      scene.append(k);
      $('vol').append(scene);
      if (!calme) {
        retourner(k.querySelector('.corps'), [{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(180deg)', offset: .15 }, { transform: 'none' }], { duration: 650, easing: 'ease-in-out' });
        k.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: .5 }, { transform: 'none' }], { duration: 650 });
      }
      son('retourne');
      if (c[0] === 'O') setTimeout(() => { eclat(r.left + r.width / 2, r.top + r.height / 2); son('oracle'); }, calme ? 0 : 480);
      if (c[0] === 'F') {
        son('follet');
        if(!calme)setTimeout(()=>{if(k.isConnected)malice(r.left+r.width/2,r.top+r.height/2-12);},420);
      }
      await pause(calme ? 700 : 1150);
      dessinerAtout(g);
      const cible = $('atout').querySelector('.carte');
      const de = k.getBoundingClientRect();
      scene.remove();
      if (cible) arrive(cible, de, { duree: 380 });
    } else {
      banniere('Dernière manche', 'Cette manche se joue sans atout');
      await pause(1100);
    }
  }
  distribue = false;
  if (etat?.game) { dessiner(etat, null); signaler(etat, null); bilan(etat, null); }
}

// ---------------------------------------------------------------- scores
function classement(s) {
  return s.players.map((p, i) => ({ i, nom: p.name, pts: s.game.scores[i] })).sort((a, b) => b.pts - a.pts)
    .map((x, _, l) => ({ ...x, rang: l.findIndex(y => y.pts === x.pts) + 1 }));
}
function ligne(cellules, balise = 'td') {
  const tr = el('tr');
  for (const [texte, classe] of cellules) tr.append(el(balise, classe, texte));
  return tr;
}
function bilan(s, avant) {
  const g = s.game, d = $('bilan'), fini = g.phase === 'game_end';
  if (!fini && g.phase !== 'round_end') { if (d.open) d.close(); return; }
  const h = g.history.at(-1), rangs = classement(s);
  if (fini) {
    const premiers = rangs.filter(r => r.rang === 1);
    $('bilan-titre').textContent = premiers.length > 1 ? 'Égalité au sommet' : premiers[0].i === s.you ? 'Vous gagnez la partie' : `${premiers[0].nom} gagne la partie`;
  } else $('bilan-titre').textContent = h.deltas[s.you] > 0 ? 'Parole tenue' : 'Parole rompue';
  const t = el('table');
  t.append(ligne([['Joueur'], ['Plis'], ['Manche'], ['Total']], 'th'));
  for (const r of rangs) {
    const x = h.deltas[r.i];
    const tr = ligne([[`${fini ? `${r.rang}. ` : ''}${r.i === s.you ? 'Vous' : r.nom}`], [`${h.won[r.i]} / ${h.bids[r.i]}`], [signe(x), x > 0 ? 'plus' : 'moins'], [nombre(r.pts), 'total']]);
    if (r.i === s.you) tr.className = 'toi';
    t.append(tr);
  }
  $('bilan-corps').replaceChildren(t);
  const b = $('bilan-suite'), pret = g.ready.includes(s.you), hote = s.host === s.you;
  b.disabled = fini ? !hote : pret;
  b.textContent = fini ? (s.solo ? 'Rejouer' : hote ? 'Revenir au salon' : "L'hôte peut relancer") : pret ? 'En attente des autres…' : `Manche ${g.round + 1}`;
  b.onclick = () => envoyer({ t: fini ? 'again' : 'ready' }) || alerte('Reconnexion en cours…');
  if (fini && s.solo && mission) {
    const resultat = histoire.resultat(mission, rangs.find(r=>r.i===s.you), g.history, s.you, s.code);
    $('bilan-corps').append(el('p','',resultat));
    b.textContent='Retour à la carte'; b.disabled=false;
    b.onclick=()=>{retourHistoire=true; quitter();};
  }
  $('bilan-quitter').hidden = !fini;
  if (!d.open) {
    for (const x of document.querySelectorAll('dialog[open]:not(#depart)')) x.close();
    d.showModal();
    if (avant) son((fini ? rangs.find(r => r.i === s.you).rang === 1 : h.deltas[s.you] > 0) ? 'reussi' : 'rate');
  }
}
$('bilan').addEventListener('cancel', e => e.preventDefault());

function feuille() {
  const s = etat, h = s.game.history, z = $('scores-corps');
  if (!h.length) return z.replaceChildren(el('p', '', 'Les scores apparaîtront après la première manche.'));
  const t = el('table', 'feuille'), tete = el('thead');
  tete.append(ligne([['N°'], ...s.players.map((p, i) => [i === s.you ? 'Vous' : p.name])], 'th'));
  t.append(tete);
  for (const m of [...h].reverse()) {
    const tr = ligne([[m.round]]);
    m.totals.forEach((x, i) => {
      const td = el('td', 'total', nombre(x));
      td.append(el('small', m.deltas[i] > 0 ? 'plus' : 'moins', signe(m.deltas[i])));
      tr.append(td);
    });
    t.append(tr);
  }
  z.replaceChildren(t);
}

// ---------------------------------------------------------------- transitions
function signaler(s, avant) {
  const g = s.game, a = avant?.game;
  if (g.turn === s.you && !(a && a.turn === s.you && a.phase === g.phase && a.hand.length === g.hand.length)) {
    son('tour');
    if (document.hidden) return;
    navigator.vibrate?.(25);
  }
  if (g.phase === 'trick_end' && a && a.phase !== 'trick_end') setTimeout(() => son(g.winner === s.you ? 'pli' : 'pliAutre'), 600);
}

function recevoirEtat(s) {
  const avant = etat;
  etat = s;
  mission = s.solo && s.mission ? histoire.niveau(s.mission) : null;
  const arenes=['marees','ronces','astres','braises','astralis','fous'];
  const arene=mission?arenes[mission.c]:arenes.includes(s.arena)?s.arena:'taverne';
  $('jeu').dataset.arene=arene;
  const url = s.solo ? '/' : `/s/${s.code}`;
  if (location.pathname !== url) history.replaceState(null, '', url);
  if (!s.game) { distribue = false; return salon(s); }
  const entree = $('jeu').hidden;
  if (entree) { ecran('jeu'); $('main').replaceChildren(); $('centre').replaceChildren(); }
  const g = s.game, neuve = !avant?.game || avant.game.round !== g.round;
  const debut = ['bid', 'choose_trump'].includes(g.phase) && g.bids.every(b => b == null);
  if (neuve && debut && !reprise) {
    if ($('bilan').open) $('bilan').close();
    return void distribuer(s);
  }
  // À la reprise, l'écran est redessiné tel quel, sans rejouer les animations.
  const repere = reprise ? null : avant;
  reprise = false;
  if (distribue) return;
  dessiner(s, repere);
  signaler(s, repere);
  bilan(s, repere);
}

function recevoir(m) {
  if (m.t === 'state') recevoirEtat(m);
  else if (m.t === 'seat') siege.garder({ code: m.code, token: m.token });
  else if (m.t === 'error') { alerte(m.msg); if (etat?.game && !distribue) dessiner(etat, null); }
  else if (m.t === 'left' || m.t === 'gone') {
    const enJeu = !!etat;
    siege.oublier();
    if (m.t === 'left') invite = null;
    if (!invite) history.replaceState(null, '', '/');
    if (m.t === 'gone' && enJeu) { invite = null; alerte("Cette partie n'existe plus."); }
    accueil();
    mission=null;
    if(retourHistoire){retourHistoire=false; histoire.ouvrir();}
  } else if (m.t === 'replaced') $('ailleurs').showModal();
}

// Collection complète : mêmes instances de cartes que sur la table, sans modifier le jeu.
function collection() {
  const z = $('collection-corps');
  if (z.childElementCount) return;
  for (const k of [...COULEURS, 'O', 'F']) {
    const special = !COULEURS.includes(k), n = special ? 4 : 13;
    const groupe = el('section', `collection-groupe c-${k}`);
    const h = el('h3', 'collection-titre', special ? (k === 'O' ? 'Wizards · mages' : 'Fous · bouffons') : PEUPLES[k].nom);
    h.prepend(Object.assign(document.createElement('span'), { innerHTML: icone(k) }));
    const g = el('div', 'collection-grille');
    for (let v = 1; v <= n; v++) {
      const c = `${k}${v}`, f = el('figure');
      f.append(carte(c, 'div', true), el('figcaption', '', roleCarte(c)));
      g.append(f);
    }
    groupe.append(h, g);
    z.append(groupe);
  }
}

// ---------------------------------------------------------------- commandes générales
document.addEventListener('pointerdown', reveiller, { passive: true });
document.addEventListener('click', e => {
  reveiller();
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.ferme) $(b.dataset.ferme).close();
  if (b.dataset.ouvre) { if (b.dataset.ouvre === 'scores') feuille(); if (b.dataset.ouvre === 'collection') collection(); $(b.dataset.ouvre).showModal(); }
  if (b.dataset.action === 'quitter') {
    if (!etat?.game || etat.game.phase === 'game_end') return void quitter();
    $('depart-texte').textContent = etat.solo ? 'Cette partie sera perdue.' : 'Un bot prendra votre place jusqu\'à la fin.';
    $('depart').showModal();
  }
});
function quitter() {
  if (mission) retourHistoire = true;
  if (!envoyer({ t: 'leave' })) recevoir({ t: 'left' });
}
$('depart-oui').onclick = () => { $('depart').close(); quitter(); };
$('ailleurs-ici').onclick = () => { $('ailleurs').close(); reprise = true; reprendre(); };
$('ailleurs').addEventListener('cancel', e => e.preventDefault());
function boutonSon() {
  const v=volumes();
  for(const type of ['musique','effets']){
    $('volume-'+type).value=Math.round(v[type]*100);
    $('niveau-'+type).textContent=Math.round(v[type]*100)+' %';
  }
  for(const b of document.querySelectorAll('.btn-son')){
    b.querySelector('use').setAttribute('href',estMuet()||(!v.musique&&!v.effets)?'#i-muet':'#i-son');
    b.setAttribute('aria-label','Réglages du son'+(estMuet()?' (muet)':''));
  }
  $('son-muet').textContent=estMuet()?'Réactiver le son':'Tout couper';
  $('son-muet').setAttribute('aria-pressed',String(estMuet()));
}
for(const b of document.querySelectorAll('.btn-son'))b.onclick=()=>{reveiller();boutonSon();$('reglages-son').showModal();};
for(const type of ['musique','effets'])$('volume-'+type).oninput=e=>{reglerVolume(type,Number(e.target.value)/100);boutonSon();};
$('volume-effets').onchange=()=>son('follet');
$('son-muet').onclick=()=>{basculer();boutonSon();son('touche');};

let redim;
addEventListener('resize', () => { clearTimeout(redim); redim = setTimeout(() => { if (etat?.game && !distribue) dessiner(etat, null); }, 120); });

let coupure = null;
function surStatut(ouvert) {
  if (ouvert) {
    clearTimeout(coupure);
    coupure = null;
    $('reseau').hidden = true;
    if (etat) reprise = true;
  } else coupure ??= setTimeout(() => { $('reseau').hidden = false; }, 700); // un seul minuteur, malgré les essais répétés
}

(async () => {
  boutonSon();
  compteurSolo();
  $('nom').value = localStorage.getItem('augure.nom') || '';
  await Promise.all([chargerPortraits(), histoire.preparer()]);
  profil.actualiser();
  $('eventail').replaceChildren(...['F1', 'B13', 'M12', 'R11', 'A13', 'O1'].map((c, i) => {
    const k = carte(c);
    k.style.setProperty('--a', `${(i - 2.5) * 11}deg`);
    return k;
  }));
  const s = siege.lire();
  if (s && invite && s.code !== invite) siege.oublier();
  // Avec un siège en mémoire, on attend la réponse du serveur avant d'afficher l'accueil.
  if (siege.lire()) setTimeout(() => { if (!etat) accueil(); }, 2500);
  else { accueil(); if (!invite) intro.ouvrir(); }
  demarrer(recevoir, surStatut);
})();

