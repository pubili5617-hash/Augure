import { icone } from './cartes.js';
import { son } from './sons.js';
import { CHAPITRES, initial, valider, avancer } from './recit.js';

const $ = id => document.getElementById(id);
const element = (tag, cls, texte) => {
  const node=document.createElement(tag); if(cls)node.className=cls; if(texte!=null)node.textContent=texte;return node;
};
const asset=nom=>new URL('../histoire/'+nom,import.meta.url).href;
const sprite=k=>asset('personnage-'+k+'.webp');
const CLE='augure.histoire', CLES='augure.histoire.reliques', RECIT='augure.recit.v1';
function lire(cle,defaut){try{return JSON.parse(localStorage.getItem(cle)||'null')??defaut;}catch{return defaut;}}
function sauver(cle,v){try{localStorage.setItem(cle,JSON.stringify(v));}catch{}}
let progress=lire(CLE,{}),reliques=lire(CLES,{}),recit=valider(lire(RECIT,initial()));
if(!progress||typeof progress!=='object')progress={};
if(!reliques||typeof reliques!=='object')reliques={};
const etoiles=id=>Math.max(0,Math.min(3,Math.floor(Number(progress[id])||0)));
const marques=id=>'★'.repeat(etoiles(id))+'☆'.repeat(3-etoiles(id));
const fini=n=>etoiles(n.id)>0;
const accessible=n=>n.id===1||etoiles(n.id-1)>0||(recit.chapitre>=n.c+1 && n.id===regions[n.c]?.niveaux[0].id);
const realmVisible=c=>c<5||recit.chapitre>=6||etoiles(25)>0;
const CH=CHAPITRES.length;
let regions=[],niveaux=[],chargement;
async function charger(){
  if(regions.length)return true;
  if(!chargement)chargement=fetch(asset('campagne.json')).then(r=>{if(!r.ok)throw Error('campagne');return r.json();}).then(data=>{
    if(!Array.isArray(data)||data.length!==6)throw Error('campagne');regions=data;niveaux=data.flatMap(r=>r.niveaux);return true;
  }).catch(()=>{chargement=null;return false;});
  return chargement;
}
void charger();
let lancer,vue=0,selection=null,pending=null,lastResult=null,zoom=false,travelling=false,travelTimer;
let destination={x:22,y:70},dernierPersonnage=null;
const caches=[[15,62],[92,47],[39,72],[94,83],[68,19],[38,89]];
const chapitreActuel=()=>Math.min(recit.chapitre,CH-1);
const chapitre=c=>CHAPITRES[c];
const region=c=>c>=1?regions[c-1]:null;
const atteignable=c=>c<=recit.chapitre;
const position=(el,x,y)=>{el.style.setProperty('--x',x+'%');el.style.setProperty('--y',y+'%');};
function mettrePersonnage(img,k,force=false){
  if(img.dataset.personnage===k&&!force)return;
  img.dataset.personnage=k;img.src=sprite(k);img.classList.remove('histoire-entree');void img.offsetWidth;img.classList.add('histoire-entree');
}
function score(){
  const nb=Math.max(0,Math.min(4,recit.chapitre-1));
  $('histoire-score').textContent=recit.chapitre===CH?'Épilogue · Les chemins retrouvés':nb+'/4 sceaux · '+(recit.chapitre===0?'Prologue':('Chapitre '+recit.chapitre));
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
    if(c===0&&recit.chapitre>0&&vue!==0)return; // la taverne reste dans le carnet, sans masquer les royaumes.
    const b=element('button','histoire-pion c-'+ch.k);b.type='button';b.dataset.region=String(c-1);
    b.classList.toggle('verrouille',!atteignable(c));b.classList.toggle('conquis',c<recit.chapitre);
    b.classList.toggle('destination',c===recit.chapitre);b.classList.toggle('selectionne',c===vue);
    b.setAttribute('aria-pressed',String(c===vue));b.setAttribute('aria-label',ch.lieu+(atteignable(c)?', explorer':', route inconnue'));
    position(b,r?.x??ch.x,r?.y??ch.y);
    const img=element('img');img.src=sprite(ch.k);img.alt='';
    const pastille=element('span','histoire-pion-symbole');pastille.innerHTML=atteignable(c)?icone(ch.k):'🔒';b.append(img,pastille);
    if(c===recit.chapitre&&c!==vue)b.append(element('span','histoire-destination-label','Voyager'));
    b.onclick=()=>{son('touche');choisirChapitre(c);if(zoom)basculerZoom(false);};pions.append(b);
    if(r&&atteignable(c)&&!reliques[c-1]){
      const cache=element('button','histoire-cache c-'+ch.k,'✧');cache.type='button';cache.setAttribute('aria-label','Rechercher un souvenir à '+r.nom);position(cache,...caches[c-1]);
      cache.onclick=()=>{reliques[c-1]=true;sauver(CLES,reliques);son('reussi');construireCarte();score();journal(c-1);};secrets.append(cache);
    }
  });
  const scene=chapitre(vue)?.scenes[recit.etape];
  if(vue===recit.chapitre&&scene?.objet&&!recit.reponse){
    const ob=scene.objet,b=element('button','recit-objet','');b.type='button';b.setAttribute('aria-label',ob.label);position(b,ob.x,ob.y);
    b.append(element('span','recit-objet-symbole',ob.symbole),element('span','recit-objet-label',ob.label));b.onclick=()=>{if(zoom)basculerZoom(false);action('objet');};secrets.append(b);
  }
  const sceaux=$('histoire-sceaux');sceaux.replaceChildren();
  for(let c=0;c<4;c++){
    const r=regions[c],obtenu=recit.chapitre>c+1,b=element('button','histoire-sceau c-'+r.couleur);b.type='button';b.classList.toggle('obtenu',obtenu);
    b.innerHTML=icone(r.couleur);b.setAttribute('aria-label',r.sceau+(obtenu?', obtenu':', à découvrir'));b.onclick=()=>{choisirChapitre(c+1);if(zoom)basculerZoom(false);};sceaux.append(b);
  }
}
function action(type,indice){
  if(vue!==recit.chapitre)return;
  const ancien=recit,nouveau=avancer(recit,type,indice);
  if(nouveau===ancien)return;
  recit=nouveau;sauver(RECIT,recit);
  son(type==='objet'?'retourne':type==='choix'?'follet':recit.chapitre!==ancien.chapitre?'reussi':'touche');
  if(type==='objet'){
    const map=$('histoire-carte');map.classList.remove('recit-decouverte');void map.offsetWidth;map.classList.add('recit-decouverte');
  }
  afficherChapitre();construireCarte();score();
}
function choisirChapitre(c,anime=true){
  if(!chapitre(c)||c===6&&!realmVisible(5))return;
  const change=vue!==c;vue=c;dernierPersonnage=null;
  if(atteignable(c)&&change)routeVers(c,anime);
  afficherChapitre();construireCarte();score();
}
function afficherChapitre(){
  const ch=chapitre(vue),r=region(vue),panel=$('histoire-rencontre'),actions=$('recit-actions');
  panel.dataset.decor=r?.decor||'taverne';
  panel.style.setProperty('--royaume',getComputedStyle(document.documentElement).getPropertyValue('--'+ch.k).trim()||'#e4c98d');
  $('histoire-chapitre').textContent=(vue===0?'Prologue':vue===6?'Épilogue':'Chapitre '+vue)+' · '+ch.lieu;
  $('histoire-rencontre-titre').textContent=ch.titre;
  const scene=vue===recit.chapitre?ch.scenes[recit.etape]:null;
  let k=ch.k,nom='',texte='',contexte='';
  actions.replaceChildren();
  const button=(label,fn,strong=true)=>{const b=element('button',strong?'btn fort histoire-action':'btn recit-choix',label);b.type='button';b.onclick=fn;actions.append(b);};
  if(scene){
    k=scene.k;nom=recit.reponse?'Le narrateur':scene.nom;texte=recit.reponse||scene.texte;
    contexte=ch.scenes.length>1?'Scène '+(recit.etape+1)+' sur '+ch.scenes.length:'';
    if(recit.reponse||!scene.objet&&!scene.options)button(recit.etape===ch.scenes.length-1?'Terminer ce chapitre':'Continuer',()=>action('suite'));
    else if(scene.options)for(const [i,o] of scene.options.entries())button(o.label,()=>action('choix',i),false);
    else if(scene.objet){
      const p=element('p','recit-indice','✦ '+scene.objet.label+' : touche la lueur sur la carte.');
      actions.append(p);
    }
  }else if(vue<recit.chapitre){
    nom=vue===CH-1?'Le narrateur':'Carnet de voyage';texte=ch.fin;
    if(recit.chapitre<CH){
      const next=chapitre(recit.chapitre);
      contexte=next.depart;
      button('Voyager vers '+next.lieu,()=>choisirChapitre(recit.chapitre));
    }else{
      contexte='L’aventure est terminée. Les royaumes restent ouverts à l’exploration.';
      button('Relire le carnet de voyage',()=>journal());
    }
  }else{
    nom='Arlequin';k='F';texte='« Patience, voyageur. Les chemins de ce royaume ne se sont pas encore ouverts. Continuons d’abord notre route. »';
    contexte=chapitre(chapitreActuel()).depart;
    button('Revenir sur notre route',()=>choisirChapitre(chapitreActuel()));
  }
  $('histoire-npc-nom').textContent=nom;$('histoire-dialogue').textContent=texte;
  $('recit-contexte').textContent=contexte;
  mettrePersonnage($('histoire-npc'),k,dernierPersonnage!==k);
  if(dernierPersonnage!==k&&scene){if(k==='O')son('oracle');else if(k==='F')son('follet');}
  dernierPersonnage=k;
  const text=$('histoire-dialogue');text.classList.remove('recit-apparition');void text.offsetWidth;text.classList.add('recit-apparition');
  afficherDefis(r);
}
function afficherDefis(r){
  const box=$('histoire-defis');box.hidden=!r||!(atteignable(vue)||r.niveaux.some(accessible));
  box.open=false;selection=null;if(box.hidden)return;
  const n=r.niveaux.find(m=>accessible(m)&&!fini(m))||r.niveaux.find(accessible);if(!n){box.hidden=true;return;}
  choisirNiveau(n);
}
function choisirNiveau(n){
  selection=n;const r=regions[n.c],etapes=$('histoire-etapes');etapes.replaceChildren();
  $('histoire-etapes-titre').textContent=r.niveaux.filter(fini).length+'/'+r.niveaux.length+' défis réussis';
  for(const [i,m] of r.niveaux.entries()){
    const step=element('button','histoire-etape');step.type='button';step.disabled=!accessible(m);
    step.classList.toggle('courante',m.id===n.id);step.classList.toggle('reussie',fini(m));
    step.setAttribute('aria-label',m.nom+', '+(accessible(m)?marques(m.id):'verrouillé'));
    step.setAttribute('aria-pressed',String(m.id===n.id));step.append(element('strong','',!accessible(m)?'🔒':m.boss?'♛':String(i+1)),element('small','',marques(m.id)));
    step.onclick=()=>{son('touche');choisirNiveau(m);};etapes.append(step);
  }
  $('histoire-defi-infos').textContent=n.nom+' · '+(n.bots+1)+' joueurs · '+n.rounds+' manches';
  const btn=$('histoire-defier');btn.disabled=!accessible(n);btn.textContent=fini(n)?'Rejouer le défi':'Défier '+n.nom;
}
function basculerZoom(v=!zoom){
  zoom=v;$('histoire-monde').classList.toggle('carte-grande',v);
  const b=$('histoire-zoom');b.setAttribute('aria-pressed',String(v));b.textContent=v?'⤡ Réduire':'⤢ Agrandir';
  if(v){
    const viewport=$('histoire-carte-viewport'),r=region(vue),ch=chapitre(vue);
    requestAnimationFrame(()=>viewport.scrollTo({left:Math.max(0,viewport.scrollWidth*(r?.x??ch.x)/100-viewport.clientWidth/2),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
  }
}
function detail(n){
  if(!n||!accessible(n))return;
  const r=regions[n.c],scene=$('mission-scene');scene.dataset.decor=r.decor;
  $('mission-region').textContent=r.nom+' · '+n.titre;$('mission-titre').textContent=n.nom;$('mission-dialogue').textContent=n.dialogue;
  mettrePersonnage($('mission-personnage'),r.couleur);
  $('mission-details').textContent=n.bots+1+' joueurs · '+n.rounds+' manches';
  const list=$('mission-objectifs');list.replaceChildren();
  for(const t of ['Gagner la partie','Atteindre '+n.rounds*15+' points','Réussir au moins '+Math.ceil(n.rounds*.7)+' annonces'])list.append(element('li','',t));
  $('mission-lancer').onclick=()=>{son('carte');$('mission-detail').close();$('histoire').close();lancer(n);};
  $('mission-detail').showModal();
}
function journal(decouverte=null){
  const d=$('histoire-journal'),corps=$('journal-corps');corps.replaceChildren();
  $('journal-message').textContent=decouverte!=null?'Un fragment du monde vient de s’ajouter à ton carnet.':'Tes étapes, tes décisions et les souvenirs retrouvés.';
  for(let c=0;c<recit.chapitre;c++){
    const ch=chapitre(c),item=element('article','journal-fragment c-'+ch.k),img=element('img');img.src=sprite(ch.k);img.alt='';item.append(img);
    const tx=element('div');tx.append(element('h3','',ch.titre),element('p','',ch.fin));
    for(const [i,sc] of ch.scenes.entries()){
      const indice=recit.choix[c+':'+i];if(sc.options?.[indice])tx.append(element('p','journal-decision','« '+sc.options[indice].label+' »'));
    }
    item.append(tx);corps.append(item);
  }
  regions.forEach((r,c)=>{
    if(!realmVisible(c)||!reliques[c])return;
    const item=element('article','journal-fragment c-'+r.couleur),img=element('img');img.src=sprite(r.couleur);img.alt='';item.append(img);
    const tx=element('div');tx.append(element('h3','',r.relique),element('p','',r.secret));item.append(tx);
    if(c===decouverte)item.classList.add('nouveau');corps.append(item);
  });
  if(!corps.children.length)corps.append(element('p','','Ton carnet est encore vierge. Pars à la rencontre d’Eldoria.'));
  d.showModal();
}
function evenement(){
  if(!pending)return;
  const {n,stars,gagne}=pending,r=regions[n.c],d=$('histoire-evenement');
  mettrePersonnage($('evenement-personnage'),r.couleur);
  $('evenement-sceau').hidden=true;$('evenement-titre').textContent=gagne?'Défi remporté !':'Tu peux relever le défi à nouveau';
  $('evenement-etoiles').textContent=marques(n.id);$('evenement-texte').textContent=gagne?n.victoire:'Le récit t’attend toujours. Tu n’as pas besoin de gagner ce défi pour poursuivre ton exploration.';
  $('evenement-suite').textContent='Retour au voyage';d.classList.toggle('victoire',gagne);d.showModal();son(gagne?'reussi':'rate');
}
async function ouvrir(){
  const d=$('histoire');if(!d.open)d.showModal();
  $('histoire-chargement').hidden=false;$('histoire-chargement').textContent='Ouverture du grimoire…';$('histoire-monde').hidden=true;
  const ok=await charger();if(!d.open)return;
  if(!ok){$('histoire-chargement').textContent='Le grimoire est indisponible. Fermez puis rouvrez le mode histoire.';return;}
  $('histoire-chargement').hidden=true;$('histoire-monde').hidden=false;
  basculerZoom(false);vue=pending?pending.n.c+1:chapitreActuel();dernierPersonnage=null;
  routeVers(vue,false);afficherChapitre();construireCarte();score();$('histoire-corps').scrollTop=0;
  if(pending)evenement();
}
export const histoire={
  init(fn){
    lancer=fn;$('btn-histoire').onclick=ouvrir;$('histoire-retour').onclick=()=>$('histoire').close();
    $('histoire-zoom').onclick=()=>basculerZoom();$('histoire-journal-ouvrir').onclick=()=>journal();
    $('histoire-defier').onclick=()=>detail(selection);
    $('evenement-suite').onclick=()=>$('histoire-evenement').close();
    $('histoire-evenement').addEventListener('close',()=>{pending=null;afficherChapitre();construireCarte();score();});
    $('histoire').addEventListener('close',()=>{basculerZoom(false);clearTimeout(travelTimer);travelling=false;});
  },
  ouvrir,preparer:charger,niveau:id=>niveaux.find(n=>n.id===id),
  resultat(n,r,h,you,code){
    const gagne=r.rang===1,exact=h.filter(x=>x.won[you]===x.bids[you]).length;
    const stars=gagne?1+Number(r.pts>=n.rounds*15)+Number(exact>=Math.ceil(n.rounds*.7)):0,key=code+':'+n.id+':'+h.length+':'+r.pts;
    if(lastResult!==key){progress[n.id]=Math.max(etoiles(n.id),stars);sauver(CLE,progress);pending={n,stars,gagne};lastResult=key;}
    return gagne?'Défi réussi : '+stars+'/3 étoiles !':'Défi terminé. Le récit reste accessible.';
  }
};
