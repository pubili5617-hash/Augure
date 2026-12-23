const regions=[
['Îles de Nacre','Pirates','M','⚓','Le Moussaillon|Le Contrebandier|La Navigatrice|Le Corsaire|Vague-Noire','Les corsaires contrôlent les routes maritimes. Gagne leur confiance.'],
['Terres de Sylve','Gobelins','R','♣','Le Cueilleur|Le Fermier|Le Piégeur|Le Druide|Grumek III','Les clans de la forêt protègent le sceau des Racines.'],
['Aurélys','Aristocrates','A','♛','Le Page|Le Marchand|La Comtesse|Le Marquis|Léopold','À la cour, chaque annonce est une promesse politique.'],
['Dunes d’Azhar','Clans du désert','B','☀','Le Porteur d’eau|L’Éclaireur|Le Caravanier|L’Astronome|Zahira','Suis les caravanes jusqu’au palais de grès.'],
['Astralis','Wizards','O','✦','L’Apprenti|L’Alchimiste|Le Devin|L’Archimage|Le Grand Wizard','Les gardiens du destin attendent les quatre sceaux.'],
['Royaume oublié','Fous','F','♠','Arlequin|Scaramouche|Colombine|Le Fou Noir','La Confrérie des Masques révèle le secret du libre arbitre.']];
const niveaux=regions.flatMap((r,c)=>r[4].split('|').map((nom,i)=>({id:c*5+i+1,c,nom,bots:Math.min(5,2+Math.floor(c/2)+(i===4?1:0)),rounds:Math.min(10,4+c+i%3),boss:i===r[4].split('|').length-1})));
let progress={};try{progress=JSON.parse(localStorage.getItem('augure.histoire')||'{}')||{}}catch{}
let lancer;
const $=id=>document.getElementById(id);
function ouvrir(){
 const d=$('histoire'), z=$('histoire-corps');z.replaceChildren();
 const total=Object.values(progress).reduce((a,b)=>a+b,0);
 $('histoire-score').textContent=total+' / '+niveaux.length*3+' étoiles';
 regions.forEach((r,c)=>{
 const section=document.createElement('section');section.className='royaume c-'+r[2];
 const h=document.createElement('h3');h.textContent=r[3]+' '+r[0]+' — '+r[1];section.append(h);
 const p=document.createElement('p');p.textContent=r[5];section.append(p);
 niveaux.filter(n=>n.c===c).forEach(n=>{
 const b=document.createElement('button');b.type='button';b.className='btn mission';
 b.disabled=n.id>1&&!progress[n.id-1];b.textContent=(b.disabled?'🔒 ':n.boss?'♛ ':'')+n.id+'. '+n.nom+'  '+('★'.repeat(progress[n.id]||0)+'☆'.repeat(3-(progress[n.id]||0)));
 b.onclick=()=>{ $('mission-titre').textContent=n.nom;$('mission-details').textContent=r[5]+' '+(n.bots+1)+' joueurs · '+n.rounds+' manches. Objectifs : gagner, atteindre '+n.rounds*15+' points, réussir au moins '+Math.ceil(n.rounds*.7)+' annonces.';$('mission-lancer').onclick=()=>{$('mission-detail').close();d.close();lancer(n)};$('mission-detail').showModal();};section.append(b);
 });z.append(section);
 });if(!d.open)d.showModal();
}
export const histoire={init(fn){lancer=fn;$('btn-histoire').onclick=ouvrir;},ouvrir,resultat(n,r,h,you){
 const gagne=r.rang===1, exact=h.filter(x=>x.won[you]===x.bids[you]).length;
 const stars=gagne?1+Number(r.pts>=n.rounds*15)+Number(exact>=Math.ceil(n.rounds*.7)):0;
 progress[n.id]=Math.max(progress[n.id]||0,stars);try{localStorage.setItem('augure.histoire',JSON.stringify(progress))}catch{}
 return gagne?'Mission réussie : '+stars+'/3 étoiles !':'Mission échouée. Réessaie pour débloquer la suite.';
}};