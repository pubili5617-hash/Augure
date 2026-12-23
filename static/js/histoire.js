import { carte, icone } from './cartes.js';
import { son } from './sons.js';

const $ = id => document.getElementById(id);
const element = (tag, cls, texte) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (texte != null) node.textContent = texte;
  return node;
};
const asset = nom => new URL('../histoire/' + nom, import.meta.url).href;
const sprite = k => asset('personnage-' + k + '.webp');
const CLE = 'augure.histoire', CLES = 'augure.histoire.reliques', PROLOGUE = 'augure.histoire.prologue.v2';
function lire(cle, defaut) { try { return JSON.parse(localStorage.getItem(cle) || 'null') ?? defaut; } catch { return defaut; } }
function sauver(cle, v) { try { localStorage.setItem(cle, JSON.stringify(v)); } catch {} }
let progress = lire(CLE, {}), reliques = lire(CLES, {});
if (!progress || typeof progress !== 'object') progress = {};
if (!reliques || typeof reliques !== 'object') reliques = {};
const etoiles = id => Math.max(0, Math.min(3, Math.floor(Number(progress[id]) || 0)));
const marques = id => '★'.repeat(etoiles(id)) + '☆'.repeat(3 - etoiles(id));
const accessible = n => n.id === 1 || etoiles(n.id - 1) > 0;
const fini = n => etoiles(n.id) > 0;
const ouvert = r => accessible(r.niveaux[0]);
const visible = (r, c) => c < 5 || etoiles(25) > 0;
let regions = [], niveaux = [], chargement;
async function charger() {
  if (regions.length) return true;
  if (!chargement) chargement = fetch(asset('campagne.json')).then(r => {
    if (!r.ok) throw Error('campagne');
    return r.json();
  }).then(data => {
    if (!Array.isArray(data) || data.length !== 6) throw Error('campagne');
    regions = data;
    niveaux = data.flatMap(r => r.niveaux);
    return true;
  }).catch(() => { chargement = null; return false; });
  return chargement;
}
// Préchargement discret ; le mode classique ne dépend pas du fichier de campagne.
void charger();
let lancer, selection = null, pending = null, lastResult = null, phase = 0, zoom = false;
let destination = {x: 22, y: 70};
const caches = [[15,62],[92,47],[39,72],[94,83],[68,19],[38,89]];
const textesPrologue = [
  {k:'F',titre:'Une nuit à la taverne',nom:'Arlequin',texte:'Voyageur ! Assieds-toi. Jadis, quatre peuples protégeaient Eldoria. Aujourd’hui leurs couronnes se disputent l’avenir… et une prophétie parle de toi.'},
  {k:'F',titre:'La première prédiction',nom:'Arlequin',texte:'Avant de partir, un petit défi. L’atout est bleu. Quelle carte remporte ce pli ?',cartes:['A13','M8','O1'],bonne:'O1',bravo:'Exact ! Le premier Wizard l’emporte, même face à l’atout.',erreur:'Regarde la carte spéciale : le Wizard l’emporte sur toutes les autres.'},
  {k:'F',titre:'La force de l’atout',nom:'Arlequin',texte:'Cette fois, la couleur demandée est jaune et l’atout est bleu. Le Fou ne change rien. Qui gagne ?',cartes:['A13','M4','F1'],bonne:'M4',bravo:'Bravo ! Même un 4 d’atout bat un 13 de la couleur demandée.',erreur:'Le plus fort atout bat la couleur demandée, même si sa valeur est plus basse.'},
  {k:'O',titre:'La prophétie s’éveille',nom:'Le Grand Wizard',texte:'Retrouve les quatre sceaux. Chaque victoire ouvrira une route que les étoiles seules ne peuvent tracer. Mais prends garde : les Fous savent des choses que nous ignorons.'},
];
function mettrePersonnage(img,k) {
  img.src = sprite(k);
  img.classList.remove('histoire-entree');
  // Redémarre l’animation quand le personnage prend la parole.
  void img.offsetWidth;
  img.classList.add('histoire-entree');
}
function score() {
  const total = niveaux.reduce((a,n)=>a+etoiles(n.id),0);
  const compte = niveaux.filter(fini).length;
  $('histoire-score').textContent = compte + '/'+niveaux.length+' rencontres · '+total+' étoiles';
  const rs=regions.filter((r,c)=>visible(r,c)&&reliques[c]).length;
  $('histoire-reliques').textContent = rs+'/'+(etoiles(25)?6:5);
}
function prologue(index=0) {
  phase = index;
  $('histoire-chargement').hidden = true;
  $('histoire-monde').hidden = true;
  $('histoire-prologue').hidden = false;
  $('histoire-score').textContent = 'Prologue · La prophétie des quatre couronnes';
  const p = textesPrologue[index];
  $('prologue-etape').textContent = 'Prologue · '+(index+1)+' / '+textesPrologue.length;
  $('prologue-titre').textContent = p.titre;
  $('prologue-nom').textContent = p.nom;
  $('prologue-texte').textContent = p.texte;
  const scene = $('prologue-personnage').parentElement;
  scene.classList.toggle('prologue-magie',p.k==='O');
  mettrePersonnage($('prologue-personnage'),p.k);
  const cont = $('prologue-cartes'), reponse=$('prologue-reponse'), suite=$('prologue-suite');
  cont.replaceChildren();
  cont.hidden = !p.cartes;
  reponse.hidden = true;
  reponse.className = 'prologue-reponse';
  suite.disabled = !!p.cartes;
  suite.textContent = index===textesPrologue.length-1 ? 'Déplier la carte d’Eldoria' : 'Continuer';
  if (p.cartes) for (const c of p.cartes) {
    const k=carte(c,'button');
    k.type='button';
    k.classList.add('prologue-carte');
    k.onclick=()=>{
      son('carte');
      const juste=c===p.bonne;
      reponse.hidden=false;
      reponse.textContent=juste?p.bravo:p.erreur;
      reponse.className='prologue-reponse '+(juste?'juste':'fausse');
      k.classList.remove('mauvaise');
      if(juste){ k.classList.add('bonne'); suite.disabled=false; for(const b of cont.children)b.disabled=true; son('reussi'); }
      else { void k.offsetWidth; k.classList.add('mauvaise'); son('rate'); }
    };
    cont.append(k);
  }
  if(p.k==='O')son('oracle');
  else if(index===0)son('follet');
  $('histoire-corps').scrollTop=0;
}
function finirPrologue() {
  sauver(PROLOGUE,true);
  son('oracle');
  afficherMonde(true);
}
function niveauActif() { return niveaux.find(n=>accessible(n)&&!fini(n)) || niveaux.at(-1); }
function position(el,x,y) { el.style.setProperty('--x',x+'%'); el.style.setProperty('--y',y+'%'); }
function routeVers(r,anime=true) {
  const cont=$('histoire-route');
  cont.replaceChildren();
  const from=destination, to={x:r.x-7,y:Math.min(96,r.y+15)};
  const dist=Math.hypot(to.x-from.x,to.y-from.y);
  if(dist>5)for(let i=1;i<=Math.min(14,Math.ceil(dist/5));i++){
    const t=i/(Math.min(14,Math.ceil(dist/5))+1), dot=element('i','histoire-route-point');
    position(dot,from.x+(to.x-from.x)*t,from.y+(to.y-from.y)*t-Math.sin(t*Math.PI)*4);
    dot.style.setProperty('--delai',(i*.055)+'s');cont.append(dot);
  }
  const v=$('histoire-voyageur');
  v.classList.toggle('sans-transition',!anime);
  position(v,to.x,to.y);
  destination=to;
}
function construireCarte() {
  const pions=$('histoire-pions'), secrets=$('histoire-caches');
  pions.replaceChildren();secrets.replaceChildren();
  regions.forEach((r,c)=>{
    if(!visible(r,c))return;
    const b=element('button','histoire-pion c-'+r.couleur);
    b.type='button'; b.dataset.region=String(c);
    b.classList.toggle('verrouille',!ouvert(r));
    b.classList.toggle('conquis',fini(r.niveaux.at(-1)));
    b.setAttribute('aria-label',r.nom+(ouvert(r)?', explorer':', verrouillé'));
    position(b,r.x,r.y);
    const img=element('img');img.src=sprite(r.couleur);img.alt='';
    const pastille=element('span','histoire-pion-symbole');
    pastille.innerHTML=ouvert(r)?icone(r.couleur):'🔒';
    b.append(img,pastille);
    b.onclick=()=>{son('touche');choisirRegion(c); if(zoom) basculerZoom(false);};
    pions.append(b);
    if(ouvert(r)&&!reliques[c]){
      const cache=element('button','histoire-cache c-'+r.couleur,'✧');
      cache.type='button';cache.setAttribute('aria-label','Rechercher un indice à '+r.nom);position(cache,...caches[c]);
      cache.onclick=()=>{
        reliques[c]=true;sauver(CLES,reliques);son('reussi');construireCarte();marquerSelection();score();journal(c);
      };
      secrets.append(cache);
    }
  });
  const sceaux=$('histoire-sceaux');sceaux.replaceChildren();
  for(let c=0;c<4;c++){
    const r=regions[c], b=element('button','histoire-sceau c-'+r.couleur);
    b.type='button';b.classList.toggle('obtenu',fini(r.niveaux.at(-1)));
    b.innerHTML=icone(r.couleur);
    b.setAttribute('aria-label',r.sceau+(fini(r.niveaux.at(-1))?', obtenu':', à obtenir'));
    b.onclick=()=>choisirRegion(c);
    sceaux.append(b);
  }
}
function marquerSelection(){
  for(const p of $('histoire-pions').children){
    const active=Number(p.dataset.region)===selection?.c;
    p.classList.toggle('selectionne',active);p.setAttribute('aria-pressed',String(active));
  }
}
function choisirRegion(c, id=null, anime=true){
  const r=regions[c];if(!r||!visible(r,c))return;
  const n=r.niveaux.find(m=>m.id===id)||r.niveaux.find(m=>accessible(m)&&!fini(m))||r.niveaux.at(-1);
  choisirNiveau(n,anime);
}
function choisirNiveau(n,anime=true){
  const r=regions[n.c];if(!r||!visible(r,n.c))return;
  const changeRegion=selection?.c!==n.c;
  selection=n;marquerSelection();
  if(ouvert(r)&&changeRegion)routeVers(r,anime);
  const panel=$('histoire-rencontre');
  panel.style.setProperty('--royaume',getComputedStyle(document.documentElement).getPropertyValue('--'+r.couleur).trim()||'#e4c98d');
  panel.dataset.decor=r.decor;
  $('histoire-chapitre').textContent=(n.c===5?'Épilogue':'Chapitre '+(n.c+1))+' · '+r.nom;
  $('histoire-rencontre-titre').textContent=accessible(n)?n.titre:r.nom;
  $('histoire-npc-nom').textContent=accessible(n)?n.nom:r.peuple;
  $('histoire-dialogue').textContent=accessible(n)?n.dialogue:'La route est scellée. Remporte la dernière rencontre du chapitre précédent pour atteindre ce royaume.';
  mettrePersonnage($('histoire-npc'),r.couleur);
  $('histoire-etapes-titre').textContent=r.niveaux.filter(fini).length+'/'+r.niveaux.length+' rencontres remportées';
  const etapes=$('histoire-etapes');etapes.replaceChildren();
  for(const [i,m] of r.niveaux.entries()){
    const step=element('button','histoire-etape');
    step.type='button';step.disabled=!accessible(m);
    step.classList.toggle('courante',m.id===n.id);step.classList.toggle('reussie',fini(m));
    step.setAttribute('aria-label',m.nom+', '+(accessible(m)?marques(m.id):'verrouillé'));
    step.setAttribute('aria-pressed',String(m.id===n.id));
    step.append(element('strong','',!accessible(m)?'🔒':m.boss?'♛':String(i+1)),element('small','',marques(m.id)));
    step.onclick=()=>{son('touche');choisirNiveau(m);};
    etapes.append(step);
  }
  const infos=$('histoire-defi-infos');infos.replaceChildren();
  if(accessible(n)) {
    infos.append(element('span','',n.bots+1+' joueurs'),element('span','',n.rounds+' manches'),element('span','',n.boss?'Épreuve du champion':'Rencontre'));
  }else infos.append(element('span','','Route verrouillée'));
  const btn=$('histoire-defier');btn.disabled=!accessible(n);
  btn.textContent=accessible(n)?(fini(n)?'Rejouer la rencontre':'Accepter le défi'):'Route verrouillée';
}
function basculerZoom(v=!zoom){
  zoom=v;$('histoire-monde').classList.toggle('carte-grande',v);
  const b=$('histoire-zoom');b.setAttribute('aria-pressed',String(v));b.textContent=v?'⤡ Réduire':'⤢ Agrandir';
  if(v&&selection){
    const viewport=$('histoire-carte-viewport'),r=regions[selection.c];
    requestAnimationFrame(()=>viewport.scrollTo({left:Math.max(0,viewport.scrollWidth*r.x/100-viewport.clientWidth/2),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
  }
}
function afficherMonde(revelation=false){
  $('histoire-chargement').hidden=true;$('histoire-prologue').hidden=true;$('histoire-monde').hidden=false;
  basculerZoom(false);score();construireCarte();
  const n=pending?.n||niveauActif();selection=null;
  choisirRegion(n.c,n.id,!revelation);
  $('histoire-corps').scrollTop=0;
  if(revelation){
    const map=$('histoire-carte'),v=$('histoire-voyageur');
    map.classList.remove('carte-revelation');void map.offsetWidth;map.classList.add('carte-revelation');
    destination={x:22,y:70};v.classList.add('sans-transition');position(v,destination.x,destination.y);
    $('histoire-route').replaceChildren();
    setTimeout(()=>{if($('histoire').open&&!$('histoire-monde').hidden&&selection?.id===n.id)routeVers(regions[n.c],true);},700);
  }
  if(pending)evenement();
}
function detail(n){
  if(!n||!accessible(n))return;
  const r=regions[n.c], scene=$('mission-scene');
  scene.dataset.decor=r.decor;
  $('mission-region').textContent=r.nom+' · '+n.titre;
  $('mission-titre').textContent=n.nom;
  $('mission-dialogue').textContent=n.dialogue;
  mettrePersonnage($('mission-personnage'),r.couleur);
  $('mission-details').textContent=n.bots+1+' joueurs · '+n.rounds+' manches';
  const list=$('mission-objectifs');list.replaceChildren();
  for(const t of ['Gagner la partie','Atteindre '+n.rounds*15+' points','Réussir au moins '+Math.ceil(n.rounds*.7)+' annonces'])list.append(element('li','',t));
  $('mission-lancer').onclick=()=>{
    son('carte');$('mission-detail').close();$('histoire').close();lancer(n);
  };
  $('mission-detail').showModal();
}
function journal(decouverte=null){
  const d=$('histoire-journal'), corps=$('journal-corps');corps.replaceChildren();
  $('journal-message').textContent=decouverte!=null?'Un fragment du monde vient de s’ajouter à ton carnet.':'Les fragments découverts pendant ton voyage.';
  regions.forEach((r,c)=>{
    if(!visible(r,c))return;
    const trouve=!!reliques[c], item=element('article','journal-fragment c-'+r.couleur+(trouve?'':' inconnu'));
    const img=element('img');img.src=sprite(r.couleur);img.alt='';item.append(img);
    const text=element('div');
    text.append(element('h3','',trouve?r.relique:r.nom),element('p','',trouve?r.secret:'Un indice reste à découvrir sur la carte.'));
    item.append(text);
    if(c===decouverte)item.classList.add('nouveau');
    corps.append(item);
  });
  d.showModal();
}
function evenement(){
  const o=pending;if(!o)return;
  const {n,stars,gagne,premiere}=o,r=regions[n.c];
  const d=$('histoire-evenement');
  mettrePersonnage($('evenement-personnage'),r.couleur);
  $('evenement-sceau').innerHTML=gagne&&n.boss?icone(r.couleur):'';
  $('evenement-sceau').hidden=!(gagne&&n.boss);
  const titre=!gagne?'La route t’attend toujours':!premiere?'Une prophétie confirmée':n.id===29?'Le destin réécrit':n.id===25?'Le royaume oublié apparaît !':n.boss?r.sceau+' obtenu':'Une nouvelle route s’ouvre';
  $('evenement-titre').textContent=titre;
  $('evenement-etoiles').textContent=stars?'★'.repeat(stars)+'☆'.repeat(3-stars):'☆☆☆';
  $('evenement-texte').textContent=gagne?n.victoire:'« Une prédiction manquée n’est pas la fin de l’histoire. Observe, apprends, puis reviens me défier. »';
  $('evenement-suite').textContent=gagne?'Poursuivre le voyage':'Retour à la rencontre';
  d.classList.toggle('victoire',gagne);d.showModal();son(gagne?(n.boss?'oracle':'reussi'):'rate');
}
function cloreEvenement(){
  const o=pending;pending=null;
  if(!o)return;
  construireCarte();score();
  const n=o.gagne?(niveaux.find(m=>m.id===o.n.id+1&&accessible(m))||o.n):o.n;
  choisirRegion(n.c,n.id,true);
}
async function ouvrir(){
  const d=$('histoire');if(!d.open)d.showModal();
  $('histoire-chargement').hidden=false;$('histoire-chargement').textContent='Ouverture du grimoire…';
  $('histoire-prologue').hidden=true;$('histoire-monde').hidden=true;
  const ok=await charger();
  if(!d.open)return;
  if(!ok){$('histoire-chargement').textContent='Le grimoire est indisponible. Fermez puis rouvrez le mode histoire.';return;}
  if(!lire(PROLOGUE,false)&&!pending)prologue();else afficherMonde();
}
export const histoire={
  init(fn){
    lancer=fn;$('btn-histoire').onclick=ouvrir;
    $('histoire-retour').onclick=()=>$('histoire').close();
    $('prologue-suite').onclick=()=>phase===textesPrologue.length-1?finirPrologue():prologue(phase+1);
    $('prologue-passer').onclick=finirPrologue;
    $('histoire-revoir').onclick=()=>prologue();
    $('histoire-zoom').onclick=()=>basculerZoom();
    $('histoire-journal-ouvrir').onclick=()=>journal();
    $('histoire-defier').onclick=()=>detail(selection);
    $('evenement-suite').onclick=()=>$('histoire-evenement').close();
    $('histoire-evenement').addEventListener('close',cloreEvenement);
    $('histoire').addEventListener('close',()=>basculerZoom(false));
  },
  ouvrir, preparer:charger, niveau:id=>niveaux.find(n=>n.id===id),
  resultat(n,r,h,you,code){
    const gagne=r.rang===1,exact=h.filter(x=>x.won[you]===x.bids[you]).length;
    const stars=gagne?1+Number(r.pts>=n.rounds*15)+Number(exact>=Math.ceil(n.rounds*.7)):0;
    const key=code+':'+n.id+':'+h.length+':'+r.pts;
    if(lastResult!==key){
      const premiere=!fini(n);
      progress[n.id]=Math.max(etoiles(n.id),stars);sauver(CLE,progress);
      pending={n,stars,gagne,premiere};lastResult=key;
    }
    return gagne?'Mission réussie : '+stars+'/3 étoiles !':'Mission échouée. Réessaie pour débloquer la suite.';
  }
};
