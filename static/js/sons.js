// Mélodie et Fou originaux, effets courts synthétisés, deux volumes indépendants.
let ctx, sortie, musique, sourceMusique, chargementMusique, effetFou, chargementFou;
let muet = localStorage.getItem('augure.muet') === '1';
const lireVolume = (cle, defaut) => {
  const v=localStorage.getItem(cle);
  return v===null||!Number.isFinite(Number(v)) ? defaut : Math.max(0,Math.min(1,Number(v)));
};
let volumeMusique=lireVolume('augure.volume.musique',.30);
let volumeEffets=lireVolume('augure.volume.effets',.80);
const audioURL=nom=>new URL('../audio/'+nom,import.meta.url).href;
export const estMuet=()=>muet;
export const volumes=()=>({musique:volumeMusique,effets:volumeEffets});
function gains(){
  if(!ctx)return;
  sortie.gain.setTargetAtTime(muet?0:volumeEffets*.6,ctx.currentTime,.04);
  musique.gain.setTargetAtTime(muet?0:volumeMusique,ctx.currentTime,.12);
}
export function reglerVolume(type,valeur){
  const v=Math.max(0,Math.min(1,Number(valeur)||0));
  if(type==='musique'){volumeMusique=v;localStorage.setItem('augure.volume.musique',String(v));}
  else if(type==='effets'){volumeEffets=v;localStorage.setItem('augure.volume.effets',String(v));}
  gains();
}
export function basculer(){
  muet=!muet;localStorage.setItem('augure.muet',muet?'1':'0');gains();return muet;
}
async function chargerAudio(nom){
  const rep=await fetch(audioURL(nom));
  if(!rep.ok)throw Error('audio');
  return ctx.decodeAudioData(await rep.arrayBuffer());
}
function preparerAudio(){
  if(!ctx)return;
  if(!chargementFou)chargementFou=chargerAudio('fou.mp3').then(b=>effetFou=b).catch(()=>{});
  if(!chargementMusique)chargementMusique=chargerAudio('eldoria.mp3').then(b=>{
    // Une seule source continue entre l'accueil, la carte et les parties.
    sourceMusique=ctx.createBufferSource();sourceMusique.buffer=b;sourceMusique.loop=true;sourceMusique.connect(musique);sourceMusique.start();
  }).catch(()=>{});
}
// Le son mobile démarre seulement après un geste. Les volumes WebAudio restent réglables sur iOS.
export function reveiller(){
  if(!ctx){
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    try{ctx=new AC();sortie=ctx.createGain();sortie.gain.value=muet?0:volumeEffets*.6;sortie.connect(ctx.destination);
      musique=ctx.createGain();musique.gain.value=0;musique.connect(ctx.destination);gains();
    }catch{ctx=null;return;}
  }
  if(ctx.state!=='running')ctx.resume().catch(()=>{});
  preparerAudio();
}
document.addEventListener('visibilitychange',()=>{
  if(!ctx)return;
  if(document.hidden&&ctx.state==='running')ctx.suspend().catch(()=>{});
  else if(!document.hidden)ctx.resume().catch(()=>{});
});

const pret = () => ctx && !muet && ctx.state === 'running';

function note(f, quand, duree, vol = .2, type = 'sine', fin = f) {
  const t = ctx.currentTime + quand, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(fin, t + duree);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + .012);
  g.gain.exponentialRampToValueAtTime(.0001, t + duree);
  o.connect(g).connect(sortie);
  o.start(t); o.stop(t + duree + .05);
}

let bruit;
function souffle(quand, duree, f0, f1, vol) {
  if (!bruit) {
    bruit = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = bruit.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + quand, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = bruit;
  b.type = 'bandpass'; b.Q.value = 1.2;
  b.frequency.setValueAtTime(f0, t);
  b.frequency.exponentialRampToValueAtTime(f1, t + duree);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(.0001, t + duree);
  s.connect(b).connect(g).connect(sortie);
  s.start(t, Math.random() * .5, duree + .05);
}

const sons = {
  donne: () => souffle(0, .09, 2600, 1200, .35),
  carte: () => { souffle(0, .12, 1800, 700, .6); note(150, .02, .1, .25, 'sine', 80); },
  retourne: () => { souffle(0, .22, 700, 3200, .4); note(520, .18, .5, .1, 'triangle'); },
  oracle: () => {
    note(70, 0, 1.4, .5, 'sine', 38);
    souffle(0, .9, 400, 6000, .35);
    [392, 523, 659, 784, 1047].forEach((f, i) => { note(f, i * .07, 1.8, .13, 'triangle'); note(f * 2.01, i * .07, 1.2, .04); });
  },
  follet: () => {
    if(effetFou){const src=ctx.createBufferSource(),g=ctx.createGain();src.buffer=effetFou;g.gain.value=.86;src.connect(g).connect(sortie);src.start();return;}
    note(900,0,.3,.085,'sine',340);note(1300,.07,.28,.05,'sine',500);
  },
  tour: () => { note(587, 0, .35, .14, 'triangle'); note(880, .1, .5, .11, 'triangle'); },
  pli: () => [523, 659, 784].forEach((f, i) => note(f, i * .08, .5, .13, 'triangle')),
  pliAutre: () => note(262, 0, .35, .12, 'triangle', 220),
  reussi: () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * .11, .9, .15, 'triangle')),
  rate: () => [330, 277, 220].forEach((f, i) => note(f, i * .16, .6, .14, 'triangle')),
  touche: () => note(660, 0, .08, .08, 'triangle'),
};
export function son(nom) { if (pret() && volumeEffets>0) sons[nom]?.(); }

