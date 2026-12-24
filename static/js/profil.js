import { PEUPLES, roleCarte, estAvatarCarte, sourceAvatar, portraitCarte, icone } from './cartes.js';
// Photo facultative, compressée et conservée sur cet appareil. Rien n'est envoyé avant de jouer.
const $ = id => document.getElementById(id);
const CLE = 'augure.avatar';
const PREFIXE = 'data:image/jpeg;base64,';
const MAX = 14000;
let photo = null, enCours = false, erreurActive = false;
try {
  const contenu = localStorage.getItem(CLE);
  if (estAvatarCarte(contenu)||(contenu?.startsWith(PREFIXE) && contenu.length <= MAX)) photo = contenu;
} catch { /* mode privé */ }

function afficher() {
  const source=sourceAvatar(photo);
  $('photo-apercu').hidden = !source;
  // SVGElement n’a pas la propriété HTMLElement.hidden sur Safari.
  $('photo-icone').toggleAttribute('hidden', !!source);
  $('photo-retirer').hidden = !photo;
  $('photo-note').hidden = !photo && !erreurActive;
  if (source) $('photo-apercu').src = source;
  else $('photo-apercu').removeAttribute('src');
  $('photo-choisir').setAttribute('aria-label', photo ? 'Modifier l’avatar de profil' : 'Choisir un avatar de profil');
  $('photo-texte').textContent = enCours ? 'Préparation…' : photo ? 'Modifier l’avatar' : 'Choisir un avatar';
  $('photo-choisir').disabled = $('photo-texte').disabled = $('photo-retirer').disabled = enCours;
}
function memoriser(v) {
  photo = v;
  try { if (v) localStorage.setItem(CLE, v); else localStorage.removeItem(CLE); } catch { /* photo valable pour la session */ }
  afficher();
}
const familles=['M','R','A','B','O','F'];
let famille='M';
function dessinerChoix(){
  const boutons=$('avatar-familles'),grille=$('avatar-grille');
  boutons.replaceChildren();
  familles.forEach(k=>{
    const b=document.createElement('button');b.type='button';b.className='avatar-famille c-'+k;
    b.setAttribute('aria-pressed',String(k===famille));b.innerHTML=icone(k);
    const nom=document.createElement('span');nom.textContent=PEUPLES[k].nom;b.append(nom);b.onclick=()=>{famille=k;dessinerChoix();};boutons.append(b);
  });
  grille.replaceChildren();
  PEUPLES[famille].roles.forEach((nom,i)=>{
    const c=famille+(i+1),v='carte:'+c,b=document.createElement('button');
    b.type='button';b.className='avatar-option c-'+famille;b.setAttribute('aria-pressed',String(photo===v));b.setAttribute('aria-label',nom+' · '+PEUPLES[famille].nom);
    const img=new Image();img.src=portraitCarte(c);img.alt='';img.decoding='async';
    const titre=document.createElement('span');titre.textContent=nom;
    const valeur=document.createElement('small');valeur.textContent=famille==='O'?'W'+(i+1):famille==='F'?'F'+(i+1):String(i+1);
    b.append(img,valeur,titre);b.onclick=()=>{memoriser(v);$('choix-avatar').close();};grille.append(b);
  });
}
function ouvrirChoix(){
  if(estAvatarCarte(photo))famille=photo[6];
  dessinerChoix();$('choix-avatar').showModal();
}
$('photo-choisir').onclick = $('photo-texte').onclick = ouvrirChoix;
$('avatar-fermer').onclick = () => $('choix-avatar').close();
$('avatar-importer').onclick = () => {$('choix-avatar').close();$('photo-fichier').click();};
$('photo-retirer').onclick = () => memoriser(null);

function ouvrirImage(fichier) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(fichier), img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Format non reconnu')); };
    img.src = url;
  });
}
$('photo-fichier').onchange = async e => {
  const fichier = e.target.files?.[0];
  e.target.value = '';
  if (!fichier || enCours) return;
  if (fichier.size > 20 * 1024 * 1024) return erreur('Photo trop lourde (20 Mo maximum).');
  enCours = true;
  afficher();
  try {
    const img = await ouvrirImage(fichier);
    const cote = Math.min(img.naturalWidth, img.naturalHeight);
    if (!cote) throw new Error('Image vide');
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    for (const taille of [144, 112, 80]) {
      canvas.width = canvas.height = taille;
      ctx.fillStyle = '#171d29';
      ctx.fillRect(0, 0, taille, taille);
      ctx.drawImage(img, (img.naturalWidth - cote) / 2, (img.naturalHeight - cote) / 2, cote, cote, 0, 0, taille, taille);
      for (const q of [.78, .6, .42]) {
        const data = canvas.toDataURL('image/jpeg', q);
        if (data.startsWith(PREFIXE) && data.length <= MAX) { memoriser(data); return; }
      }
    }
    throw new Error('Photo trop détaillée');
  } catch {
    erreur('Impossible de lire cette photo. Essayez une image JPEG ou PNG.');
  } finally { enCours = false; afficher(); }
};
function erreur(message) {
  erreurActive = true;
  const z = $('photo-note');
  z.textContent = message;
  z.hidden = false;
  setTimeout(() => { erreurActive = false; z.textContent = 'Avatar visible par les joueurs de votre salon.'; z.hidden = !photo; }, 5000);
}
afficher();
export const profil = { actualiser:afficher, get photo() { return photo; }, get enCours() { return enCours; } };

