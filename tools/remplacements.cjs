// Dessine les images de remplacement (static/portraits/remplacement/*.jpg).
// Usage : node tools/remplacements.cjs   (nécessite playwright)
const { chromium } = require('playwright');
const path = require('path');
const out = path.join(__dirname, '../static/portraits/remplacement');

let seed = 7;
const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const dots = (n, c, y0, y1, r) => many(n, () =>
  `<circle cx="${rnd(0, 600)}" cy="${rnd(y0, y1)}" r="${rnd(.6, r)}" fill="${c}" opacity="${rnd(.25, 1)}"/>`);

// Buste commun : tête, cou, épaules tombantes.
const bust = (w = 0) => `<path d="M300 250c-52 0-80 40-78 94 2 44 18 78 40 98l-2 46c-50 26-${120 + w} 40-${150 + w} 96-24 48-34 160-38 330h${456 + 2 * w}c-4-170-14-282-38-330-30-56-${100 + w}-70-${150 + w}-96l-2-46c22-20 38-54 40-98 2-54-26-94-78-94z"/>`;

const scenes = {
  braises: {
    sky: ['#2a0b08', '#7a2210', '#120605'], glow: ['#ff7a2e', 300, 560], rim: '#ff8a4a',
    back: () => `<g stroke="#1a0705" stroke-width="26" fill="none" opacity=".75"><path d="M60 900V260a240 240 0 0 1 480 0v640"/><path d="M0 170h600" stroke-width="14"/></g>`,
    body: bust(14) + `<path d="M222 330c-10-70 30-112 80-112 54 0 88 44 76 112-18-34-40-44-78-44s-62 12-78 44z"/><path d="M470 860L520 330l26 4-40 526z"/><path d="M446 286l140 18-10 74-140-18z"/><path d="M240 400c10 80 34 104 60 104s50-24 60-104c-20 26-100 26-120 0z"/>`,
    front: () => dots(110, '#ffb057', 120, 900, 4),
  },
  marees: {
    sky: ['#04101f', '#1d4f7d', '#050b16'], glow: ['#8cc8ff', 420, 210], rim: '#8fd0ff',
    back: () => `<circle cx="430" cy="200" r="86" fill="#dcefff"/>` + many(7, i =>
      `<path d="M-40 ${470 + i * 60}q80-${40 - i * 3} 160 0t160 0 160 0 160 0 160 0V900H-40z" fill="#0b2b49" opacity=".35"/>`),
    body: bust(0) + `<path d="M150 292c60-14 80-104 150-104s96 84 160 98c-60 34-250 40-310 6z"/><path d="M196 520l70-60 34 60 34-60 74 60-60 80H250z"/><path d="M90 610l-60-120 26-14 78 104z"/><path d="M22 494l34-20-34-70-26 14z"/>`,
    front: () => dots(60, '#d8eeff', 300, 900, 2.4) + `<path d="M0 850q75-40 150 0t150 0 150 0 150 0v50H0z" fill="#2c6ba3" opacity=".5"/>`,
  },
  ronces: {
    sky: ['#04100a', '#285c3a', '#030806'], glow: ['#b8f28a', 300, 330], rim: '#a9e58d',
    back: () => many(9, i => `<path d="M${i * 75 - 10} 900C${i * 75 + rnd(-40, 40)} 600 ${i * 75 + rnd(-40, 40)} 300 ${i * 75 + rnd(-30, 30)} 0" stroke="#04100a" stroke-width="${rnd(12, 34)}" fill="none" opacity=".7"/>`),
    body: bust(6) + `<path d="M300 196c-78 0-122 66-122 160 0 70-20 110-60 150h364c-40-40-60-80-60-150 0-94-44-160-122-160z"/><g fill="none" stroke="#000" stroke-width="13" stroke-linecap="round"><path d="M236 226C190 190 176 130 188 60M196 150c-30-8-52-32-60-66M190 108c18-14 26-34 26-60"/><path d="M364 226c46-36 60-96 48-166M404 150c30-8 52-32 60-66M410 108c-18-14-26-34-26-60"/></g>`,
    face: `<ellipse cx="300" cy="360" rx="58" ry="80" fill="#030806"/><circle cx="279" cy="350" r="4.5" fill="#d9ffb0"/><circle cx="321" cy="350" r="4.5" fill="#d9ffb0"/>`,
    front: () => many(3, i => `<path d="M-20 ${780 + i * 46}C150 ${700 + i * 50} 420 ${880 + i * 20} 640 ${740 + i * 50}" stroke="#0a2014" stroke-width="14" fill="none"/>` + many(12, k => `<path d="M${k * 54} ${786 + i * 40}l14-34 8 36z" fill="#0a2014"/>`)) + dots(40, '#e2ff9c', 200, 860, 3.2),
  },
  astres: {
    sky: ['#0d0b1e', '#4a3a1a', '#0a0812'], glow: ['#ffdf8a', 300, 320], rim: '#ffd97a',
    back: () => dots(160, '#fff3cf', 0, 700, 2.4) + `<g fill="none" stroke="#e8bf5a" stroke-width="3" opacity=".85"><circle cx="300" cy="330" r="236"/><circle cx="300" cy="330" r="214" stroke-dasharray="3 14"/><ellipse cx="300" cy="330" rx="236" ry="80" transform="rotate(-24 300 330)"/><ellipse cx="300" cy="330" rx="236" ry="80" transform="rotate(38 300 330)"/></g><circle cx="86" cy="428" r="13" fill="#ffe7a6"/><circle cx="484" cy="184" r="9" fill="#ffe7a6"/>`,
    body: bust(0) + `<path d="M216 350c-20-90 26-142 84-142s104 52 84 142c-6-40-30-66-84-66s-78 26-84 66z"/><path d="M190 540c-16-60-14-110 14-160 10 70 46 110 96 122 50-12 86-52 96-122 28 50 30 100 14 160z"/><circle cx="300" cy="198" r="24"/>`,
    front: () => `<g transform="translate(300 690)" fill="none" stroke="#ffdf8a" stroke-width="3"><circle r="46"/><path d="M0-62V62M-62 0H62M-32-32L32 32M32-32L-32 32"/></g>`,
  },
  oracle: {
    sky: ['#0c0820', '#5a48a0', '#080512'], glow: ['#f0e6ff', 300, 300], rim: '#ded0ff',
    back: () => many(36, i => `<path d="M300 320L${300 + 620 * Math.cos(i * Math.PI / 18)} ${320 + 620 * Math.sin(i * Math.PI / 18)}" stroke="#e8dcff" stroke-width="${i % 2 ? 1.5 : 5}" opacity=".3"/>`) + `<circle cx="300" cy="320" r="190" fill="none" stroke="#f3ecff" stroke-width="5"/>`,
    body: bust(-6) + `<path d="M300 186c-86 0-120 76-120 170 0 150-50 300-90 544h420c-40-244-90-394-90-544 0-94-34-170-120-170z"/>`,
    face: `<g transform="translate(300 330)"><path d="M-62 0Q0-54 62 0 0 54-62 0z" fill="#fbf7ff"/><circle r="22" fill="#5a3fb0"/><circle r="9" fill="#0c0820"/></g>`,
    front: () => dots(80, '#f5eeff', 60, 900, 3),
  },
  follet: {
    sky: ['#04141a', '#1f6a70', '#030b10'], glow: ['#b8fff2', 300, 590], rim: '#9ff5e6',
    back: () => many(6, i => `<ellipse cx="${rnd(60, 540)}" cy="${rnd(480, 860)}" rx="${rnd(150, 260)}" ry="${rnd(20, 46)}" fill="#8ce8dc" opacity=".12"/>`),
    body: bust(-24) + `<path d="M216 340c-14-80 20-124 50-150 6 30 20 40 40 20 10-24 4-50-10-74 60 24 104 100 90 200-14-30-40-46-84-46s-70 16-86 50z"/>`,
    front: () => `<path d="M300 480c42 60 62 88 62 124a62 62 0 0 1-124 0c0-36 20-64 62-124z" fill="#d9fff8" filter="url(#b6)"/><path d="M300 548c20 30 28 44 28 62a28 28 0 0 1-56 0c0-18 8-32 28-62z" fill="#fff"/>` + dots(70, '#d9fff8', 100, 900, 3.4),
  },
};

const svg = s => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900" width="600" height="900">
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.sky[0]}"/><stop offset=".5" stop-color="${s.sky[1]}"/><stop offset="1" stop-color="${s.sky[2]}"/></linearGradient>
<radialGradient id="g" gradientUnits="userSpaceOnUse" cx="${s.glow[1]}" cy="${s.glow[2]}" r="400"><stop offset="0" stop-color="${s.glow[0]}" stop-opacity=".85"/><stop offset="1" stop-color="${s.glow[0]}" stop-opacity="0"/></radialGradient>
<linearGradient id="k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.sky[2]}"/><stop offset="1" stop-color="${s.sky[0]}"/></linearGradient>
<radialGradient id="v" cx=".5" cy=".42" r=".75"><stop offset=".5" stop-opacity="0"/><stop offset="1" stop-opacity=".8"/></radialGradient>
<filter id="b3" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter><filter id="b6" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="m" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".006 .014" numOctaves="4" seed="4"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 .9 0 0 0 -.32"/></filter>
<filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .5 0"/></filter></defs>
<rect width="600" height="900" fill="url(#s)"/><rect width="600" height="900" fill="url(#g)"/>
<g>${s.back()}</g><rect width="600" height="900" filter="url(#m)" opacity=".45"/>
<g fill="${s.rim}" stroke="${s.rim}" stroke-width="12" filter="url(#b6)" opacity=".9">${s.body}</g>
<g fill="${s.rim}" stroke="${s.rim}" stroke-width="3" filter="url(#b3)">${s.body}</g>
<g fill="url(#k)">${s.body}</g>${s.face || ''}
<g>${s.front()}</g><rect width="600" height="900" fill="url(#v)"/><rect width="600" height="900" filter="url(#n)" opacity=".16" style="mix-blend-mode:overlay"/></svg>`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 600, height: 900 } });
  for (const [name, s] of Object.entries(scenes)) {
    await page.setContent(`<style>body{margin:0}svg{display:block}</style>${svg(s)}`);
    await page.screenshot({ path: path.join(out, `${name}.jpg`), type: 'jpeg', quality: 82 });
  }
  await browser.close();
})();
