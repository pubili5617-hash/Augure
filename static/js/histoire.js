import { mondeTermine, mondeOuvert, niveauOuvert, mondeActuel } from './progression.js';
import { icone } from './cartes.js';
import { son } from './sons.js';
import { CHAPITRES, initial, valider, avancer } from './recit.js';
import { lireNiveau, objectifs, objectifsTentative, enregistrer, objectifValide, marquesFiche } from './etoiles.js';

const $ = id => document.getElementById(id);
const element = (tag, cls, texte) => {
  const node=document.createElement(tag); if(cls)node.className=cls; if(texte!=null)node.textContent=texte;return node;
};
const asset=nom=>new URL('../histoire/'+nom,import.meta.url).href;
const sprite=k=>asset('personnage-'+k+'.webp');
const CLE='augure.histoire', CLES='augure.histoire.reliques', RECIT='augure.recit.v1', ARCHIVES='augure.histoire.resultats.v1';
function lire(cle,defaut){try{return JSON.parse(localStorage.getItem(cle)||'null')??defaut;}catch{return defaut;}}
function sauver(cle,v){try{localStorage.setItem(cle,JSON.stringify(v));}catch{}}
let progress=lire(CLE,{}),reliques=lire(CLES,{}),archives=lire(ARCHIVES,{});
const ancienRecit=valider(lire(RECIT,initial()));
if(!archives||typeof archives!=='object')archives={};
if(!progress||typeof progress!=='object')progress={};
if(!reliques||typeof reliques!=='object')reliques={};
const fiche=id=>lireNiveau(archives,id,progress[id]);
const etoiles=id=>fiche(id).total;
const fini=n=>etoiles(n.id)>0;
const accessible=n=>niveauOuvert(regions,n,etoiles);
const realmVisible=c=>c<5||mondeOuvert(regions,c,etoiles);
const CH=CHAPITRES.length;
const RECITS='augure.recit.v2';
// La sauvegarde antérieure, linéaire, devient un carnet par chapitre.
let recits=lire(RECITS,null);
if(!recits||typeof recits!=='object')recits=Object.fromEntries(CHAPITRES.map((_,c)=>[c,
  c<ancienRecit.chapitre?{...ancienRecit,chapitre:c+1,etape:0,reponse:null}:
  c===ancienRecit.chapitre?ancienRecit:{...initial(),chapitre:c}
]));
function etatRecit(c){
  const e=recits[c];
  return e&&(e.chapitre===c||e.chapitre===c+1)?valider(e):{...initial(),chapitre:c};
}
const recitFini=c=>etatRecit(c).chapitre>c;
const sceneActuelle=c=>recitFini(c)?null:CHAPITRES[c]?.scenes[etatRecit(c).etape];
const rencontresVues=new Set();
let regions=[],niveaux=[],chargement;
async function charger(){
  if(regions.length)return true;
  if(!chargement)chargement=fetch(asset('campagne.json')).then(r=>{if(!r.ok)throw Error('campagne');return r.json();}).then(data=>{
    if(!Array.isArray(data)||data.length!==6)throw Error('campagne');regions=data;niveaux=data.flatMap(r=>r.niveaux);return true;
  }).catch(()=>{chargement=null;return false;});
  return chargement;
}
void charger();
let lancer,vue=0,pending=null,lastResult=null,zoom=false,travelling=false,travelTimer,modeCarte='monde',dejaOuvert=false;
let curseurParcours=null,marcheTimer;
let destination={x:22,y:70},dernierPersonnage=null;
const caches=[[15,62],[92,47],[39,72],[94,83],[68,19],[38,89]];
const chapitreActuel=()=>!recitFini(0)?0:mondeActuel(regions,etoiles)+1;
const chapitre=c=>CHAPITRES[c];
const region=c=>c>=1?regions[c-1]:null;
const visitable=c=>c===0||mondeOuvert(regions,c-1,etoiles);
const atteignable=visitable;
const nbVictoires=r=>r.niveaux.filter(fini).length;
const position=(el,x,y)=>{el.style.setProperty('--x',x+'%');el.style.setProperty('--y',y+'%');};
function mettrePersonnage(img,k,force=false){
  if(img.dataset.personnage===k&&!force)return;
  img.dataset.personnage=k;img.src=sprite(k);img.classList.remove('histoire-entree');void img.offsetWidth;img.classList.add('histoire-entree');
}
function score(){
  const nb=regions.slice(0,4).filter(r=>mondeTermine(r,etoiles)).length;
  const total=niveaux.reduce((a,n)=>a+etoiles(n.id),0);
  $('histoire-score').textContent=total+'/'+(niveaux.length*3)+' étoiles · '+nb+'/4 sceaux';
  $('histoire-reliques').textContent=regions.filter((_,c)=>realmVisible(c)&&reliques[c]).length+'/'+(realmVisible(5)?6:5);
}
function routeVers(c,anime=true){
  const ch=chapitre(c),r=region(c),cont=$('histoire-route');cont.replaceChildren();
  const from=destination,to=r?{x:r.x-7,y:Math.min(96,r.y+15)}:{x:ch.x+6,y:ch.y+7};
  const dist=Math.hypot(to.x-from.x,to.y-from.y),nb=Math.min(14,Math.ceil(dist/5));
  if(dist>5)for(let i=1;i<=nb;i++){
    const t=i/(nb+1),dot=element('i','histoire-route-point');
    position(dot,from.x+(to.x-from.x)*t,from.y+(to.y-from.y)*t-Math.sin(t*Math.PI)*4);
    dot.style.setProperty('--delai',(i*.055)+'s');cont.append(dot);
  }
  const v=$('histoire-voyageur');
  v.classList.toggle('sans-transition',!anime);position(v,to.x,to.y);destination=to;
  clearTimeout(travelTimer); v.classList.toggle('en-route',anime&&dist>5); travelling=anime&&dist>5;
  if(travelling)travelTimer=setTimeout(()=>{v.classList.remove('en-route');travelling=false;},850);
}
function construireCarte(){
  const pions=$('histoire-pions'), secrets=$('histoire-caches');pions.replaceChildren();secrets.replaceChildren();
  CHAPITRES.forEach((ch,c)=>{
    const r=region(c);if(r&&!realmVisible(c-1))return;
    if(c===0&&recitFini(0)&&vue!==0)return;
    const b=element('button','histoire-pion c-'+ch.k);b.type='button';b.dataset.region=String(c-1);
    b.classList.toggle('verrouille',!visitable(c));b.classList.toggle('conquis',r?mondeTermine(r,etoiles):recitFini(0));
    b.classList.toggle('destination',c===mondeActuel(regions,etoiles)+1);b.classList.toggle('selectionne',c===vue);
    b.setAttribute('aria-pressed',String(c===vue));b.setAttribute('aria-label',ch.lieu+(visitable(c)?', explorer':', royaume verrouillé')+(r?', '+r.niveaux.reduce((a,n)=>a+etoiles(n.id),0)+' étoiles':''));
    position(b,r?.x??ch.x,r?.y??ch.y);
    const img=element('img');img.src=sprite(ch.k);img.alt='';
    const pastille=element('span','histoire-pion-symbole');pastille.innerHTML=visitable(c)?icone(ch.k):'🔒';b.append(img,pastille);
    if(r&&visitable(c))b.append(element('span','royaume-compte','★ '+r.niveaux.reduce((a,n)=>a+etoiles(n.id),0)+'/'+r.niveaux.length*3));
    if(c===mondeActuel(regions,etoiles)+1&&c!==vue&&visitable(c))b.append(element('span','histoire-destination-label','Voyager'));
    b.onclick=()=>{son('touche');choisirChapitre(c);if(zoom)basculerZoom(false);};pions.append(b);
    if(r&&atteignable(c)&&!reliques[c-1]){
      const cache=element('button','histoire-cache c-'+ch.k,'✧');cache.type='button';cache.setAttribute('aria-label','Rechercher un souvenir à '+r.nom);position(cache,...caches[c-1]);
      cache.onclick=()=>{reliques[c-1]=true;sauver(CLES,reliques);son('reussi');construireCarte();score();journal(c-1);};secrets.append(cache);
    }
  });
  const scene=sceneActuelle(vue);
  if(vue===0&&scene?.objet&&!etatRecit(vue).reponse){
    const ob=scene.objet,b=element('button','recit-objet','');b.type='button';b.setAttribute('aria-label',ob.label);position(b,ob.x,ob.y);
    b.append(element('span','recit-objet-symbole',ob.symbole),element('span','recit-objet-label',ob.label));b.onclick=()=>{if(zoom)basculerZoom(false);action('objet');};secrets.append(b);
  }
  const sceaux=$('histoire-sceaux');sceaux.replaceChildren();
  for(let c=0;c<4;c++){
    const r=regions[c],obtenu=mondeTermine(r,etoiles),b=element('button','histoire-sceau c-'+r.couleur);b.type='button';b.classList.toggle('obtenu',obtenu);
    b.innerHTML=icone(r.couleur);b.setAttribute('aria-label',r.sceau+(obtenu?', obtenu':', à découvrir'));b.onclick=()=>{choisirChapitre(c+1);if(zoom)basculerZoom(false);};sceaux.append(b);
  }
  construireParcours();
  afficherVue();
}
function action(type,indice){
  if(!visitable(vue)||recitFini(vue))return;
  const ancien=etatRecit(vue),nouveau=avancer(ancien,type,indice);
  if(nouveau===ancien)return;
  recits[vue]=nouveau;sauver(RECITS,recits);
  son(type==='objet'?'retourne':type==='choix'?'touche':nouveau.chapitre!==ancien.chapitre?'reussi':'touche');
  if(type==='objet'){
    const map=modeCarte==='region'?$('histoire-parcours'):$('histoire-carte');map.classList.remove('recit-decouverte');void map.offsetWidth;map.classList.add('recit-decouverte');
  }
  construireCarte();score();ouvrirRecit();
}
function fermerRecit(){const d=$('histoire-rencontre');if(d.open)d.close();}
function choisirChapitre(c,anime=true){
  if(!chapitre(c))return;
  if(!visitable(c)){ouvrirVerrou(c);return;}
  fermerRecit();
  const change=vue!==c;vue=c;dernierPersonnage=null;
  if(change)routeVers(c,anime);
  if(change)curseurParcours=null;
  modeCarte=region(c)?'region':'monde';
  if(modeCarte==='region')basculerZoom(false);
  construireCarte();score();
  if(c===0||!recitFini(c)&&!rencontresVues.has(c))ouvrirRecit();
}
function boutonRecit(label,fn,strong=true){
  const b=element('button',strong?'btn fort histoire-action':'btn recit-choix',label);
  b.type='button';b.onclick=fn;$('recit-actions').append(b);
}
function decorRecit(c){
  const ch=chapitre(c),r=region(c),panel=$('histoire-rencontre');
  panel.dataset.decor=r?.decor||'taverne';
  panel.style.setProperty('--royaume',getComputedStyle(document.documentElement).getPropertyValue('--'+ch.k).trim()||'#e4c98d');
}
function afficherRecit(c,k,nom,texte,contexte,titre){
  const ch=chapitre(c);
  decorRecit(c);
  $('histoire-chapitre').textContent=(c===0?'Prologue':c===6?'Épilogue':'Chapitre '+c)+' · '+ch.lieu;
  $('histoire-rencontre-titre').textContent=titre||ch.titre;
  $('histoire-npc-nom').textContent=nom;$('histoire-dialogue').textContent=texte;
  $('recit-contexte').textContent=contexte;
  mettrePersonnage($('histoire-npc'),k,dernierPersonnage!==k);
  dernierPersonnage=k;
  const text=$('histoire-dialogue');text.classList.remove('recit-apparition');void text.offsetWidth;text.classList.add('recit-apparition');
  const d=$('histoire-rencontre');if(!d.open)d.showModal();
}
function ouvrirVerrou(c){
  const precedent=regions.find(r=>!mondeTermine(r,etoiles));
  if(!precedent)return;
  $('recit-actions').replaceChildren();
  afficherRecit(c,'F','Arlequin','Ce royaume est encore fermé. Termine tous les niveaux de '+precedent.nom+' pour ouvrir la route.',nbVictoires(precedent)+'/'+precedent.niveaux.length+' niveaux remportés · Une étoile par niveau suffit.','Royaume verrouillé');
}
function ouvrirRecit(){
  const c=vue,ch=chapitre(c),r=region(c),s=etatRecit(c),scene=sceneActuelle(c),avant=dernierPersonnage;
  rencontresVues.add(c);$('recit-actions').replaceChildren();
  if(scene){
    afficherRecit(c,scene.k,s.reponse?'Le narrateur':scene.nom,s.reponse||scene.texte,'Scène '+(s.etape+1)+' sur '+ch.scenes.length);
    if(avant!==scene.k&&scene.k==='O')son('oracle');
    if(s.reponse||!scene.objet&&!scene.options)boutonRecit(s.etape===ch.scenes.length-1?'Terminer ce chapitre':'Continuer',()=>action('suite'));
    else if(scene.options)scene.options.forEach((o,i)=>boutonRecit(o.label,()=>action('choix',i),false));
    else if(scene.objet){
      $('recit-actions').append(element('p','recit-indice','✦ '+scene.objet.label+' : cherche la lueur sur la carte.'));
      boutonRecit('Chercher sur la carte',fermerRecit);
    }
  }else{
    const texte=r?(mondeTermine(r,etoiles)?'Tous les niveaux du royaume sont remportés.':nbVictoires(r)+'/'+r.niveaux.length+' niveaux remportés. Termine le parcours pour continuer ton voyage.'):'Les royaumes d’Eldoria t’attendent.';
    afficherRecit(c,ch.k,'Carnet de voyage',ch.fin,texte,'Chapitre terminé');
    boutonRecit('Retour '+(r?'au parcours':'à la carte'),fermerRecit);
  }
}
const POINTS={
  M:[[24,73],[71,66],[47,45],[26,33],[82,18]],
  R:[[25,80],[72,65],[36,50],[73,35],[44,17]],
  A:[[27,78],[73,64],[34,47],[71,33],[48,17]],
  B:[[24,79],[74,68],[37,48],[73,32],[44,17]],
  O:[[25,78],[70,64],[35,49],[71,33],[43,17]],
  F:[[25,79],[71,61],[33,41],[69,19]],
};
function points(r){return POINTS[r.couleur];}
function marquesTotal(f){return f.incertain?marquesFiche(f).replace('☆','✶'):marquesFiche(f);}
function starsUI(id){
  const f=fiche(id),box=element('span','parcours-etoiles');
  let inconnu=f.incertain;
  [0,1,2].forEach(i=>{
    const val=objectifValide(f,i),s=element('span',val?'obtenue':inconnu?'incertaine':'',val?'★':inconnu?'✶':'☆');
    if(!val&&inconnu)inconnu=false;
    s.setAttribute('aria-hidden','true');box.append(s);
  });
  box.setAttribute('aria-label',f.total+' étoiles sur 3'+(f.incertain?', un objectif ancien non identifié':''));
  return box;
}
function prochain(r){return r.niveaux.find(n=>accessible(n)&&!fini(n))||[...r.niveaux].reverse().find(accessible)||r.niveaux[0];}
function bougerParcours(n,anime=false){
  const r=regions[n.c],i=r.niveaux.findIndex(m=>m.id===n.id),[x,y]=points(r)[i],el=$('parcours-voyageur');
  el.classList.toggle('sans-transition',!anime);el.classList.toggle('en-route',anime);
  position(el,x<50?x-15:x+15,y+4);curseurParcours=n.id;
  clearTimeout(marcheTimer);if(anime)marcheTimer=setTimeout(()=>el.classList.remove('en-route'),900);
}
function construireParcours(){
  const r=region(vue);if(!r||!visitable(vue))return;
  const map=$('histoire-parcours'),chemins=$('parcours-chemins'),zone=$('parcours-niveaux'),objets=$('parcours-objets');
  map.dataset.region=String(vue-1);map.style.setProperty('--terrain','url("'+asset('region-'+r.couleur+'.webp')+'"),url("'+new URL('../intro/'+(r.decor==='taverne'?'astres':r.decor)+'.webp',import.meta.url).href+'")');
  $('parcours-nom').textContent=r.nom;
  $('parcours-compte').textContent='★ '+r.niveaux.reduce((a,n)=>a+etoiles(n.id),0)+'/'+r.niveaux.length*3;
  chemins.replaceChildren();zone.replaceChildren();objets.replaceChildren();
  const pts=points(r),cible=prochain(r);
  for(let i=1;i<pts.length;i++){
    const [x,y]=pts[i-1],[x1,y1]=pts[i],dx=x1-x,dy=(y1-y)*4.7/4;
    const d=element('span','parcours-troncon'+(accessible(r.niveaux[i])?' ouvert':''));
    position(d,x,y);d.style.setProperty('--length',Math.hypot(dx,dy)+'%');d.style.setProperty('--angle',Math.atan2(dy,dx)+'rad');chemins.append(d);
  }
  for(const [i,n] of r.niveaux.entries()){
    const b=element('button','parcours-niveau'+(n.boss?' boss':'')+(fini(n)?' termine':'')+(!accessible(n)?' verrouille':'')+(cible.id===n.id&&!fini(n)?' prochain':''));
    b.type='button';b.dataset.niveau=String(n.id);position(b,...pts[i]);
    b.setAttribute('aria-label','Niveau '+n.id+' : '+n.nom+', '+etoiles(n.id)+' étoiles sur 3'+(!accessible(n)?', verrouillé':''));
    const borne=element('span','parcours-borne');borne.append(element('span','',String(n.id)));if(!accessible(n))borne.append(element('i','parcours-cadenas','🔒'));b.append(borne,starsUI(n.id));
    b.onclick=()=>{son('touche');if(accessible(n))bougerParcours(n,true);detail(n);};zone.append(b);
  }
  const pos=r.niveaux.find(n=>n.id===curseurParcours)||cible;
  if(curseurParcours!==pos.id)bougerParcours(pos,false);
  if(atteignable(vue)&&!reliques[vue-1]){
    const cache=element('button','histoire-cache c-'+r.couleur,'✧');cache.type='button';cache.setAttribute('aria-label','Rechercher un souvenir à '+r.nom);position(cache,89,51);
    cache.onclick=()=>{reliques[vue-1]=true;sauver(CLES,reliques);son('reussi');construireCarte();score();journal(vue-1);};objets.append(cache);
  }
  const scene=sceneActuelle(vue);
  const personnage=element('button','recit-personnage'+(recitFini(vue)?' lu':''));personnage.type='button';
  personnage.setAttribute('aria-label',recitFini(vue)?'Résumé du chapitre':'Parler à '+(scene?.nom||'Arlequin'));
  const portrait=element('img');portrait.src=sprite(scene?.k||r.couleur);portrait.alt='';
  personnage.append(portrait,element('span','recit-personnage-label',recitFini(vue)?'Résumé':'! Histoire'));position(personnage,14,18);
  personnage.onclick=()=>{son('touche');ouvrirRecit();};objets.append(personnage);
  if(vue<CH-1){
    const suivant=region(vue+1),ouvert=visitable(vue+1);
    const portail=element('button','parcours-portail'+(ouvert?' ouvert':''));portail.type='button';
    portail.setAttribute('aria-label',ouvert?'Voyager vers '+suivant.nom:'Royaume suivant verrouillé : '+nbVictoires(r)+'/'+r.niveaux.length+' niveaux remportés');
    portail.append(element('span','portail-symbole',ouvert?'➜':'🔒'),element('span','portail-label',ouvert?'Royaume suivant':nbVictoires(r)+'/'+r.niveaux.length+' niveaux'));
    const [px,py]=r.couleur==='M'?[86,35]:[85,17];
    const [ex,ey]=pts[pts.length-1],dx=px-ex,dy=(py-ey)*4.7/4;
    const sortie=element('span','parcours-troncon'+(ouvert?' ouvert':''));
    position(sortie,ex,ey);sortie.style.setProperty('--length',Math.hypot(dx,dy)+'%');sortie.style.setProperty('--angle',Math.atan2(dy,dx)+'rad');chemins.append(sortie);
    position(portail,px,py);portail.onclick=()=>{son('touche');choisirChapitre(vue+1);};objets.append(portail);
  }
  if(scene?.objet&&!etatRecit(vue).reponse){
    const ob=scene.objet,b=element('button','recit-objet');b.type='button';b.setAttribute('aria-label',ob.label);
    position(b,13,48);b.append(element('span','recit-objet-symbole',ob.symbole),element('span','recit-objet-label',ob.label));b.onclick=()=>action('objet');objets.append(b);
  }
}
function afficherVue(){
  const regional=modeCarte==='region'&&!!region(vue)&&visitable(vue);
  $('histoire-carte-viewport').hidden=regional;$('histoire-parcours').hidden=!regional;
  $('histoire-vue-monde').hidden=!regional;$('histoire-zoom').hidden=regional;
  $('histoire-monde').classList.toggle('parcours-actif',regional);
  $('histoire-carte-titre').textContent=regional?region(vue).nom:'Carte du monde';
  $('histoire-carte-sous-titre').textContent=regional?nbVictoires(region(vue))+'/'+region(vue).niveaux.length+' niveaux remportés':'Les royaumes s’ouvrent au fil des victoires.';
}
function basculerZoom(v=!zoom){
  zoom=v;$('histoire-monde').classList.toggle('carte-grande',v);
  const b=$('histoire-zoom');b.setAttribute('aria-pressed',String(v));b.textContent=v?'⤡ Réduire':'⤢ Agrandir';
  if(v){
    const viewport=$('histoire-carte-viewport'),r=region(vue),ch=chapitre(vue);
    requestAnimationFrame(()=>viewport.scrollTo({left:Math.max(0,viewport.scrollWidth*(r?.x??ch.x)/100-viewport.clientWidth/2),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
  }
}
function listeObjectifs(zone,n,etat,partie=null){
  zone.replaceChildren();
  objectifs(n).forEach((o,i)=>{
    const valide=partie?Boolean(partie.masque&(1<<i)):objectifValide(etat,i);
    const li=element('li',valide?'valide':'');li.append(element('span','objectif-symbole',valide?'★':'☆'),element('span','',o.texte));
    let note=valide?'Validée':'À obtenir';
    if(partie)note=valide?(partie.nouveaux&(1<<i)?'Nouvelle !':'Réussie'):'Non réussie';
    else if(!valide&&etat.incertain&&i>0)note='À confirmer';
    li.append(element('small','',note));zone.append(li);
  });
}
function detail(n){
  if(!n)return;
  const r=regions[n.c],scene=$('mission-scene'),f=fiche(n.id),libre=accessible(n);scene.dataset.decor=r.decor;
  $('mission-region').textContent='Niveau '+n.id+' · '+r.nom;
  $('mission-titre').textContent=n.nom;
  $('mission-dialogue').textContent=libre?n.dialogue:'Termine le niveau précédent pour ouvrir celui-ci.';
  mettrePersonnage($('mission-personnage'),r.couleur);
  $('mission-details').textContent=n.bots+1+' joueurs · '+n.rounds+' manches';
  $('mission-etoiles').textContent=marquesTotal(f);$('mission-total').textContent=f.total+'/3 étoiles';
  $('mission-record').textContent=f.record===null?'Aucun score enregistré':'Meilleur score : '+f.record+' pts';
  listeObjectifs($('mission-objectifs'),n,f);
  $('mission-ancien').hidden=!f.incertain;
  $('mission-ancien').textContent='Une étoile vient d’une ancienne partie : le jeu n’enregistrait pas quel objectif bonus avait été validé. Rejoue pour le confirmer.';
  const h=$('mission-historique'),list=$('mission-parties');h.open=false;list.replaceChildren();
  if(!f.parties.length)list.append(element('p','mission-ancien',f.total?'Tes anciennes étoiles sont conservées. Les détails de ces parties n’étaient pas enregistrés.':'Aucune partie jouée sur ce niveau.'));
  for(const p of f.parties){
    const row=element('div','partie-historique');
    const date=new Date(p.date);
    const titre=(Number.isNaN(date.getTime())?'Partie':date.toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'}))+' · '+(p.gagne?'Victoire':'Défaite');
    row.append(element('strong','',titre),element('span','partie-etoiles',marquesFiche({obtenu:p.masque})),element('small','',p.points+' pts · '+p.exact+'/'+n.rounds+' annonces réussies · rang '+p.rang));
    const valid=objectifs(n).filter((o,i)=>p.masque&(1<<i)).map(o=>o.texte);
    if(valid.length)row.append(element('small','','Objectifs : '+valid.join(' · ')));
    list.append(row);
  }
  h.querySelector('summary').textContent='Historique des parties'+(f.tentatives?' ('+f.tentatives+')':'');
  if(f.tentatives>f.parties.length)list.append(element('small','mission-ancien','Les 50 dernières parties sont affichées.'));
  $('mission-lancer').disabled=!libre;$('mission-lancer').textContent=libre?(f.total?'Rejouer ce niveau':'Jouer ce niveau'):'Niveau verrouillé';
  $('mission-lancer').onclick=()=>{if(!libre)return;son('carte');$('mission-detail').close();$('histoire').close();lancer(n);};
  $('mission-detail').showModal();
}
function journal(decouverte=null){
  const d=$('histoire-journal'),corps=$('journal-corps');corps.replaceChildren();
  $('journal-message').textContent=decouverte!=null?'Un fragment du monde vient de s’ajouter à ton carnet.':'Tes étapes, tes décisions et les souvenirs retrouvés.';
  for(let c=0;c<CH;c++){
    if(!visitable(c)||!recitFini(c))continue;
    const ch=chapitre(c),item=element('article','journal-fragment c-'+ch.k),img=element('img');img.src=sprite(ch.k);img.alt='';item.append(img);
    const tx=element('div');tx.append(element('h3','',ch.titre),element('p','',ch.fin));
    for(const [i,sc] of ch.scenes.entries()){
      const indice=etatRecit(c).choix[c+':'+i];if(sc.options?.[indice])tx.append(element('p','journal-decision','« '+sc.options[indice].label+' »'));
    }
    item.append(tx);corps.append(item);
  }
  regions.forEach((r,c)=>{
    if(!visitable(c+1)||!reliques[c])return;
    const item=element('article','journal-fragment c-'+r.couleur),img=element('img');img.src=sprite(r.couleur);img.alt='';item.append(img);
    const tx=element('div');tx.append(element('h3','',r.relique),element('p','',r.secret));item.append(tx);
    if(c===decouverte)item.classList.add('nouveau');corps.append(item);
  });
  if(!corps.children.length)corps.append(element('p','','Ton carnet est encore vierge. Pars à la rencontre d’Eldoria.'));
  d.showModal();
}
function evenement(){
  if(!pending)return;
  const {n,partie}=pending,r=regions[n.c],d=$('histoire-evenement'),f=fiche(n.id);
  mettrePersonnage($('evenement-personnage'),r.couleur);
  $('evenement-sceau').hidden=true;$('evenement-titre').textContent=partie.gagne?'Niveau remporté !':'Tu peux réessayer';
  $('evenement-etoiles').textContent=marquesTotal(f)+'  '+f.total+'/3';
  $('evenement-texte').textContent=partie.gagne?'Tu as obtenu '+partie.stars+' étoile'+(partie.stars===1?'':'s')+' dans cette partie.'+(mondeTermine(r,etoiles)&&n.c<regions.length-1&&visitable(n.c+2)?' Le royaume suivant est débloqué !':''):'Cette fois, tu n’as pas remporté la partie. Tes étoiles précédentes sont conservées.';
  listeObjectifs($('evenement-objectifs'),n,f,partie);
  $('evenement-record').textContent='Score : '+partie.points+' pts · Record : '+f.record+' pts · '+f.total+'/3 étoiles au total';
  $('evenement-suite').textContent='Retour au parcours';d.classList.toggle('victoire',partie.gagne);d.showModal();son(partie.gagne?'reussi':'rate');
}
async function ouvrir(){
  const d=$('histoire');if(!d.open)d.showModal();
  $('histoire-chargement').hidden=false;$('histoire-chargement').textContent='Ouverture du grimoire…';$('histoire-monde').hidden=true;
  const ok=await charger();if(!d.open)return;
  if(!ok){$('histoire-chargement').textContent='Le grimoire est indisponible. Fermez puis rouvrez le mode histoire.';return;}
  $('histoire-chargement').hidden=true;$('histoire-monde').hidden=false;
  basculerZoom(false);vue=pending&&visitable(pending.n.c+1)?pending.n.c+1:dejaOuvert&&visitable(vue)?vue:chapitreActuel();dejaOuvert=true;dernierPersonnage=null;
  modeCarte=region(vue)&&visitable(vue)?'region':'monde';curseurParcours=null;
  routeVers(vue,false);construireCarte();score();$('histoire-corps').scrollTop=0;
  if(pending){if(region(vue)&&pending.n.c===vue-1)bougerParcours(pending.n,false);evenement();}
  else if(!recitFini(vue)&&!rencontresVues.has(vue))ouvrirRecit();
}
export const histoire={
  init(fn){
    lancer=fn;$('btn-histoire').onclick=ouvrir;$('histoire-retour').onclick=()=>$('histoire').close();
    $('histoire-zoom').onclick=()=>basculerZoom();$('histoire-journal-ouvrir').onclick=()=>journal();
    $('histoire-vue-monde').onclick=()=>{modeCarte='monde';son('touche');construireCarte();};
    $('evenement-suite').onclick=()=>$('histoire-evenement').close();
    $('histoire-evenement').addEventListener('close',()=>{const p=pending;pending=null;construireCarte();score();if(p?.partie.gagne&&region(vue)&&vue===p.n.c+1){const cible=prochain(region(vue));if(cible.id!==p.n.id)requestAnimationFrame(()=>bougerParcours(cible,true));}});
    $('histoire').addEventListener('close',()=>{fermerRecit();basculerZoom(false);clearTimeout(travelTimer);travelling=false;});
  },
  ouvrir,preparer:charger,niveau:id=>niveaux.find(n=>n.id===id),
  resultat(n,r,h,you,code){
    const tentative=objectifsTentative(n,r,h,you),key=code+':'+n.id+':'+h.length+':'+r.rang+':'+r.pts+':'+tentative.exact;
    const e=enregistrer(archives,n,progress[n.id],tentative,key);
    if(e.nouveau){archives=e.archives;progress[n.id]=e.fiche.total;sauver(ARCHIVES,archives);sauver(CLE,progress);}
    if(lastResult!==key){pending={n,partie:e.partie};lastResult=key;}
    return tentative.gagne?'Niveau réussi : '+tentative.stars+'/3 étoiles cette partie · '+e.fiche.total+'/3 au total.':'Défi terminé. Tes étoiles sont conservées.';
  }
};
