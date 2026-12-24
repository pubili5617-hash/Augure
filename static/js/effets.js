// Animations : vols de cartes, bannières, éclat de l'Oracle.
const $ = id => document.getElementById(id);
export const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const pause = ms => new Promise(r => setTimeout(r, ms));
const DOUX = 'cubic-bezier(.2,.75,.25,1)';

const centre = r => [r.left + r.width / 2, r.top + r.height / 2];

/** Safari peut perdre une texture avec deux faces 3D permanentes. Garder la 3D uniquement pendant le retournement. */
export function retourner(corps, images, options) {
  if (!corps || calme) return;
  corps.classList.add('retournement');
  const animation = corps.animate(images, options);
  animation.finished.catch(() => {}).then(() => corps.classList.remove('retournement'));
}

/** Fait partir el (déjà en place) depuis le rectangle donné ; face cachée si `retourne`. */
export function arrive(el, depuis, { duree = 420, retourne = false, delai = 0 } = {}) {
  if (calme || !depuis) return;
  const ici = el.getBoundingClientRect();
  if (!ici.width) return;
  const [ax, ay] = centre(depuis), [bx, by] = centre(ici);
  const e = Math.max(.25, Math.min(1.4, depuis.width / ici.width));
  const o = { duration: duree, delay: delai, easing: DOUX, fill: 'backwards' };
  el.animate([{ transform: `translate(${ax - bx}px,${ay - by}px) scale(${e}) rotate(${retourne ? -14 : 5}deg)` }, { transform: 'none' }], o);
  if (retourne) retourner(el.querySelector('.corps'), [{ transform: 'rotateY(180deg)' }, { transform: 'none' }], o);
}

/** Envoie un élément (posé dans #vol) d'un point à un autre puis le retire. */
export function vole(el, de, vers, { duree = 380, delai = 0, echelle = .5, garde = false } = {}) {
  const [ax, ay] = centre(de), [bx, by] = centre(vers);
  $('vol').append(el);
  const w = el.offsetWidth / 2, h = el.offsetHeight / 2;
  const a = el.animate([
    { transform: `translate(${ax - w}px,${ay - h}px)`, opacity: 1 },
    { opacity: 1, offset: .75 },
    { transform: `translate(${bx - w}px,${by - h}px) scale(${echelle}) rotate(12deg)`, opacity: garde ? 1 : 0 },
  ], { duration: calme ? 1 : duree, delay: calme ? 0 : delai, easing: DOUX, fill: 'both' });
  return a.finished.catch(() => {}).then(() => el.remove());
}

export function banniere(texte, sous = '', duree = 1700) {
  const el = $('annonce');
  el.textContent = texte;
  if (sous) el.append(Object.assign(document.createElement('small'), { textContent: sous }));
  el.getAnimations().forEach(a => a.cancel());
  el.animate([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none', offset: .12 },
    { opacity: 1, offset: .82 }, { opacity: 0 }], { duration: duree });
}

let minuteur;
export function alerte(texte) {
  const el = $('alerte');
  el.textContent = texte;
  el.classList.add('vu');
  clearTimeout(minuteur);
  minuteur = setTimeout(() => el.classList.remove('vu'), 2600);
}

/** Éclat de l'Oracle : rayons, onde et braises d'étoiles depuis (x, y). */
export function eclat(x, y) {
  if (calme) return;
  const cv = $('eclats'), c = cv.getContext('2d'), d = Math.min(2, devicePixelRatio || 1);
  cv.width = innerWidth * d; cv.height = innerHeight * d;
  c.scale(d, d);
  const R = Math.hypot(innerWidth, innerHeight) * .6, t0 = performance.now(), DUREE = 1300;
  const rayons = Array.from({ length: 22 }, (_, i) => ({ a: i / 22 * 6.283 + Math.random() * .2, l: .5 + Math.random() * .5, w: .012 + Math.random() * .035 }));
  const grains = Array.from({ length: 90 }, () => ({ a: Math.random() * 6.283, v: 60 + Math.random() * 330, r: .8 + Math.random() * 2.6, h: Math.random() < .3 ? '#fff' : '#e5e3dd' }));
  $('jeu').animate([{ translate: '0 0' }, { translate: '-4px 3px' }, { translate: '4px -2px' }, { translate: '-2px 1px' }, { translate: '0 0' }], { duration: 340 });
  requestAnimationFrame(function image(t) {
    const p = Math.min(1, Math.max(0, (t - t0) / DUREE)), s = 1 - (1 - p) ** 3;
    c.clearRect(0, 0, innerWidth, innerHeight);
    if (p >= 1) return;
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = `rgba(229,227,221,${.4 * Math.max(0, 1 - p * 5)})`;
    c.fillRect(0, 0, innerWidth, innerHeight);
    const g = c.createRadialGradient(x, y, 0, x, y, R * s + 1);
    g.addColorStop(0, `rgba(255,253,248,${.85 * (1 - p)})`);
    g.addColorStop(.35, `rgba(205,205,202,${.4 * (1 - p)})`);
    g.addColorStop(1, 'rgba(155,155,155,0)');
    c.fillStyle = g;
    for (const r of rayons) {
      const a = r.a + p * .35, l = R * s * r.l;
      c.beginPath(); c.moveTo(x, y);
      c.lineTo(x + Math.cos(a - r.w) * l, y + Math.sin(a - r.w) * l);
      c.lineTo(x + Math.cos(a + r.w) * l, y + Math.sin(a + r.w) * l);
      c.fill();
    }
    c.strokeStyle = `rgba(248,246,240,${1 - p})`;
    c.lineWidth = 3 * (1 - p) + .5;
    c.beginPath(); c.arc(x, y, 30 + R * .55 * s, 0, 7); c.stroke();
    c.globalAlpha = 1 - p;
    for (const q of grains) {
      c.fillStyle = q.h;
      c.beginPath(); c.arc(x + Math.cos(q.a) * q.v * s, y + Math.sin(q.a) * q.v * s + 70 * p * p, q.r, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
    requestAnimationFrame(image);
  });
}


// Fou : un petit tourbillon de losanges violets et dorés, sans grand flash.
export function malice(x,y) {
  if(calme||$('jeu').hidden)return;
  const fx=document.createElement('div');fx.className='fou-malice';fx.setAttribute('aria-hidden','true');
  fx.style.left=x+'px';fx.style.top=y+'px';
  const anneau=document.createElement('span');anneau.className='fou-anneau';fx.append(anneau);
  for(let i=0;i<18;i++){
    const p=document.createElement('i'),a=i/18*Math.PI*2+.18;
    const dist=42+Math.random()*65;
    p.style.setProperty('--dx',Math.cos(a+.48)*dist+'px');
    p.style.setProperty('--dy',Math.sin(a+.48)*dist+'px');
    p.style.setProperty('--mx',Math.cos(a)*dist*.43+'px');
    p.style.setProperty('--my',Math.sin(a)*dist*.43+'px');
    p.style.setProperty('--rotation',Math.round(i*47+180)+'deg');
    p.style.setProperty('--delai',(i%5)*20+'ms');
    p.style.setProperty('--taille',(4+Math.random()*5)+'px');
    p.style.setProperty('--couleur',i%3===0?'#ffe9a8':i%3===1?'#d7a3ff':'#8d6bf5');fx.append(p);
  }
  document.body.append(fx);setTimeout(()=>fx.remove(),850);
}
