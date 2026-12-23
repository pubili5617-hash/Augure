// Les objectifs sont identifiés, et non déduits d'un simple total d'étoiles.
export const OBJECTIFS=['victoire','score','annonces'];
const entier=(v,min,max)=>Math.max(min,Math.min(max,Math.floor(Number(v)||0)));
const bits=n=>OBJECTIFS.filter((_,i)=>n&(1<<i)).length;
export function ancienTotal(n){return entier(n,0,3);}
export function lireNiveau(archives,id,ancien=0){
  const a=archives?.[id],legacy=Math.max(ancienTotal(ancien),ancienTotal(a?.ancien));
  // L'ancien format ne stockait que le total. 1 implique la victoire ; 3 implique tous les objectifs.
  const connu=legacy===3?7:legacy>0?1:0;
  let obtenu=(entier(a?.obtenu,0,7)|connu);
  const parties=Array.isArray(a?.parties)?a.parties.filter(x=>x&&typeof x.cle==='string').slice(0,50):[];
  // Un objectif connu ne doit jamais pouvoir disparaître après une nouvelle tentative.
  for(const p of parties)obtenu|=entier(p.masque,0,7);
  const total=Math.max(legacy,bits(obtenu));
  return {ancien:legacy,obtenu,total,incertain:total>bits(obtenu),parties,
    tentatives:Math.max(parties.length,entier(a?.tentatives,0,Number.MAX_SAFE_INTEGER)),
    record:Number.isFinite(a?.record)?a.record:parties.length?Math.max(...parties.map(p=>p.points)):null};
}
export function objectifs(n){
  return [
    {id:'victoire',texte:'Gagner la partie'},
    {id:'score',texte:'Atteindre '+n.rounds*15+' points'},
    {id:'annonces',texte:'Réussir '+Math.ceil(n.rounds*.7)+' annonces sur '+n.rounds},
  ];
}
export function objectifsTentative(n,r,h,you){
  const gagne=r.rang===1,exact=h.filter(x=>x.won[you]===x.bids[you]).length;
  const masque=gagne?(1|(r.pts>=n.rounds*15?2:0)|(exact>=Math.ceil(n.rounds*.7)?4:0)):0;
  return {gagne,exact,masque,stars:bits(masque),points:r.pts,rang:r.rang};
}
export function enregistrer(archives,n,ancien,partie,cle,date=Date.now()){
  const a=lireNiveau(archives,n.id,ancien);
  const precedente=a.parties.find(p=>p.cle===cle);
  if(precedente)return {archives,fiche:a,partie:precedente,nouveau:false};
  const masque=a.obtenu|partie.masque;
  const p={...partie,cle,date,nouveaux:partie.masque&~a.obtenu};
  const fiche=lireNiveau({[n.id]:{ancien:a.ancien,obtenu:masque,parties:[p,...a.parties].slice(0,50),tentatives:a.tentatives+1,record:a.record===null?partie.points:Math.max(a.record,partie.points)}},n.id);
  return {archives:{...archives,[n.id]:fiche},fiche,partie:p,nouveau:true};
}
export function objectifValide(fiche,i){return Boolean(fiche.obtenu&(1<<i));}
export function marquesFiche(fiche){
  // L'étoile d'identité inconnue reste conservée dans le total et explicitement signalée.
  return OBJECTIFS.map((_,i)=>objectifValide(fiche,i)?'★':'☆').join('');
}
