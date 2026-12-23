// Sons synthétisés : aucun fichier à charger.
let ctx, sortie;
let muet = localStorage.getItem('augure.muet') === '1';

export const estMuet = () => muet;
export function basculer() {
  muet = !muet;
  localStorage.setItem('augure.muet', muet ? '1' : '0');
  if (sortie) sortie.gain.value = muet ? 0 : .5;
  return muet;
}
// iOS n'autorise le son qu'après un geste, et suspend le contexte en arrière-plan.
export function reveiller() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    sortie = ctx.createGain();
    sortie.gain.value = muet ? 0 : .5;
    sortie.connect(ctx.destination);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}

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
  follet: () => { note(900, 0, .3, .12, 'sine', 340); note(1300, .07, .28, .07, 'sine', 500); },
  tour: () => { note(587, 0, .35, .14, 'triangle'); note(880, .1, .5, .11, 'triangle'); },
  pli: () => [523, 659, 784].forEach((f, i) => note(f, i * .08, .5, .13, 'triangle')),
  pliAutre: () => note(262, 0, .35, .12, 'triangle', 220),
  reussi: () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * .11, .9, .15, 'triangle')),
  rate: () => [330, 277, 220].forEach((f, i) => note(f, i * .16, .6, .14, 'triangle')),
  touche: () => note(660, 0, .08, .08, 'triangle'),
};
export function son(nom) { if (pret()) sons[nom](); }
