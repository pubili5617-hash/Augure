// Le récit avance par l'exploration, indépendamment des parties de cartes.
const phrase = (nom, k, texte) => ({nom,k,texte});
const objet = (nom,k,texte,label,x,y,symbole,revelation) => ({nom,k,texte,objet:{label,x,y,symbole},revelation});
const choix = (nom,k,texte,options) => ({nom,k,texte,options});
const option = (label,reponse) => ({label,reponse});
export const CHAPITRES = [
  {titre:'La lettre sans destinataire', region:-1, x:22,y:70, k:'F', lieu:'L’Auberge du Dernier Voyage', depart:'Le vent se lève sur Eldoria.', arrivee:'Une carte volée aux étoiles', fin:'Arlequin t’a confié la carte. Les Îles de Nacre sont le premier fil de la prophétie.',
    scenes:[
      phrase('Le narrateur','F','Ce soir-là, les cloches d’Eldoria sonnèrent treize fois. Dans l’auberge, les conversations s’arrêtèrent. Un inconnu au bonnet rapiécé prit place en face de toi. Il posa une enveloppe sur la table.'),
      phrase('Arlequin','F','« Ne me regarde pas comme ça. Je n’ai rien volé… enfin, rien qui ne m’appartienne déjà ! Les quatre couronnes ont reçu la même prophétie : avant la prochaine lune, l’une d’elles disparaîtra. Et devine à qui cette lettre est destinée ? »'),
      objet('Arlequin','F','« Le sceau ne porte aucun blason. Approche-toi, ouvre-la. »','Ouvrir la lettre cachetée',13,76,'✉','La cire se fend. À l’intérieur, une carte du monde se dessine toute seule. Quatre points d’or palpitent dans la nuit. En bas du parchemin, une phrase : Là où la parole est brisée, la nuit gagne du terrain.'),
      phrase('Le Grand Wizard','O','Une silhouette se forme dans la flamme d’une bougie. « Les royaumes se préparent à la guerre. Je ne peux pas quitter Astralis. Voyageur, prends la route. Retrouve les quatre sceaux avant que les chemins ne s’effacent. Ne crois pas tout ce que te dira ton compagnon. »'),
      choix('Arlequin','F','Le mage disparaît. Arlequin étouffe un rire. « Alors ? On attend que le monde s’écroule ou on prend le large ? »',[
        option('« Je te fais confiance. »','Il paraît surpris. « Mauvaise idée, excellente nouvelle. Je ne laisserai personne écrire ta fin à ta place. »'),
        option('« Je te surveille, Arlequin. »','Il fait une révérence théâtrale. « Parfait ! Un compagnon méfiant est un compagnon qui reste vivant. »')
      ])
    ]},
  {titre:'Le phare éteint',region:0,k:'M',lieu:'Îles de Nacre',depart:'Traverse les eaux jusqu’aux Îles de Nacre.',fin:'La Boussole des marées a révélé Sylve ; la flotte pirate a promis de protéger les routes.',
    scenes:[
      phrase('Le narrateur','M','Le navire franchit une muraille de brume. Nacre vivait autrefois du commerce, des prises et de ses conseils de capitaines élus. Aujourd’hui, les quais sont déserts. Aucun navire ne repart.'),
      phrase('Vague-Noire','M','« Le phare s’est éteint cette nuit. Un ordre cacheté affirme que les gobelins ont saboté notre feu. Mes équipages réclament vengeance. J’ai trois navires à sauver, et pas une minute à perdre. »'),
      objet('Arlequin','F','« Il y a quelque chose dans l’épave, à l’ouest du port. Une lanterne qui brûle sans huile… regarde ! »','Examiner l’épave et sa lanterne',15,45,'✧','Sous le verre de la lanterne, le sceau d’Aurélys a été contrefait. La mèche porte une poudre noirâtre venue des hautes îles. Le sabotage ne vient pas de Sylve.'),
      choix('Vague-Noire','M','« Une fausse preuve… Voilà de quoi provoquer une guerre. Que veux-tu faire de cette découverte ? »',[
        option('Réunir les capitaines et montrer la preuve','Le conseil se rassemble au pied du grand mât. La flotte renonce à la vengeance. Vague-Noire jure de respecter le verdict de ses équipages.'),
        option('Rallumer le phare avant tout','Tu sauves les navires qui attendaient au large. Devant les marins rescapés, Vague-Noire déchire l’ordre de représailles.')
      ]),
      phrase('Vague-Noire','M','« Tu as changé le cours de cette nuit. Prends la Boussole des marées. Elle ne pointe pas vers le nord, mais vers les promesses qu’on a brisées. Regarde : l’aiguille se tourne vers la forêt. »')
    ]},
  {titre:'Les racines du serment',region:1,k:'R',lieu:'Terres de Sylve',depart:'Suis la boussole vers la forêt de Sylve.',fin:'Le Sceau des racines s’est éveillé. Un messager a emporté la vérité vers la cour d’Aurélys.',
    scenes:[
      phrase('Le narrateur','R','Ce ne sont pas des monstres que tu rencontres au milieu des arbres, mais des artisans, des cueilleurs et des guetteurs. Les clans gobelins bâtissent leurs villages autour de chênes centenaires, dont les racines gardent la mémoire de leurs traités.'),
      phrase('Grumek III','R','« On nous accuse d’avoir trahi les pirates. Regarde nos réserves : les caravanes ont cessé de venir et le vieux chêne perd ses feuilles en pleine saison. Quelqu’un a coupé la route de la sève. »'),
      objet('Le Druide','R','« Approche de l’arbre. Cherche la rune qui s’est obscurcie. Une promesse oubliée y laisse toujours une trace. »','Toucher la rune du chêne',94,35,'❧','Les racines s’écartent et laissent apparaître une tablette : le pacte des quatre peuples. Un cinquième symbole a été gratté de la pierre. Il ressemble au masque d’Arlequin.'),
      choix('Arlequin','F','Pour la première fois, le Fou ne rit pas. « On a effacé les miens des serments. Ne les laisse pas faire de toi leur prochain oublié. »',[
        option('Demander à Grumek de rétablir le cinquième symbole','Grumek grave le masque dans le bois vivant. La sève remonte. « Nul ne pourra dire que nous ignorions ce qui fut fait. »'),
        option('Conserver la tablette pour chercher le responsable','Le druide en fait une copie. Grumek confie un messager aux branches du vent : la cour devra répondre de cette falsification.')
      ]),
      phrase('Grumek III','R','« Emporte le Sceau des racines. Nos anciens le donnaient à qui réparait un serment, pas à qui possédait le plus d’or. Va au palais. Les grandes maisons aiment se souvenir de ce qui les arrange. »')
    ]},
  {titre:'Le bal des faux visages',region:2,k:'A',lieu:'Aurélys',depart:'Entre dans la cité des grandes maisons.',fin:'La Couronne d’Aurélys a rejoint les sceaux. La piste du faussaire conduit aux caravanes d’Azhar.',
    scenes:[
      phrase('Le narrateur','A','Des centaines de bougies illuminent le palais. Derrière les masques de soie, les ambassadeurs négocient mariages, monopoles et alliances. Un banquet célèbre la paix ; sous la table, des lettres annoncent déjà la guerre.'),
      phrase('La Comtesse','A','« Les rois ont signé quatre exemplaires de la prophétie. On assure que le texte vient des Wizards. Pourtant, une phrase a été ajoutée à chacun : Votre voisin vous trahira. Quelqu’un veut que nous nous déchirions. »'),
      objet('La Comtesse','A','« Le marquis garde un pli dans la galerie des miroirs. Profitons de la danse. »','Soulever le miroir et récupérer le pli',41,65,'✉','Le miroir pivote. Tu découvres les lettres originales : aucune ne prédit une trahison. Les faux ordres portent tous la même encre noire, et la signature d’un astronome d’Astralis.'),
      choix('Léopold','A','« Si j’avoue que le conseil a été dupé, mon trône tremblera. Si je me tais, des innocents paieront. Quel prix doit avoir la vérité ? »',[
        option('Lire les vraies lettres pendant le bal','La musique cesse. Les ambassadeurs écoutent. Léopold reconnaît publiquement son erreur et arrache les faux traités de guerre.'),
        option('Réunir secrètement les maisons pour un accord','Les portes se ferment. À l’aube, toutes les grandes maisons ratifient un armistice ; Léopold promet d’ouvrir les archives.')
      ]),
      phrase('Léopold','A','« Prends notre Couronne. Le pouvoir sans confiance ne vaut rien. Un marchand du désert a livré l’encre ; lui seul connaît la route de l’astronome. »')
    ]},
  {titre:'La route que le sable dévore',region:3,k:'B',lieu:'Dunes d’Azhar',depart:'Rejoins les caravanes au sud-est.',fin:'Le Soleil d’Azhar complète les quatre sceaux. Un ancien passage s’illumine vers Astralis.',
    scenes:[
      phrase('Le narrateur','B','Sous une lune rouge, les clans d’Azhar suivent les étoiles. Leur richesse dépend des puits, des caravanes et de l’hospitalité : un voyageur accueilli doit toujours pouvoir repartir. Mais les étoiles ont cessé de guider les nomades.'),
      phrase('Zahira','B','« Un savant a acheté de l’encre de nuit. Il promettait qu’elle fixerait l’avenir. Depuis, les caravanes tournent en rond. La constellation de la Porte a disparu du ciel. »'),
      objet('L’Éclaireur','B','« Le dernier camp du savant est là, entre les dunes. Cherche son astrolabe. Il ne faut rien emporter avant d’avoir compris ce qu’il fait. »','Faire tourner l’astrolabe abandonné',96,77,'☀','Les anneaux de cuivre s’alignent. Une constellation apparaît sous le sable : la Porte n’a pas disparu. On l’a enfermée dans un schéma magique, comme si l’avenir devait obéir à un calcul.'),
      choix('Zahira','B','« Une tempête approche. Nous pouvons sauver les voyageurs égarés ou porter tout de suite la nouvelle à Astralis. Je ne laisserai personne mourir pour une prophétie. »',[
        option('Suivre les lanternes pour guider la caravane','Tu ramènes les voyageurs au puits. En retour, les anciens te donnent une route cachée sous les dunes.'),
        option('Confier le sauvetage aux éclaireurs et ouvrir la Porte','Les éclaireurs partent avec des gourdes. Tu libères la constellation ; ses rayons éclairent toute la caravane jusqu’au camp.')
      ]),
      phrase('Zahira','B','« Voici le Soleil d’Azhar. Les quatre sceaux réunis servent à rouvrir le passage vers Astralis. Demande à ces mages pourquoi ils veulent emprisonner des étoiles. »')
    ]},
  {titre:'La bibliothèque des futurs',region:4,k:'O',lieu:'Astralis',depart:'Les quatre sceaux ouvrent le chemin des étoiles.',fin:'Les visions ont révélé un royaume auparavant effacé. Arlequin connaît le chemin.',
    scenes:[
      phrase('Le narrateur','O','Des ponts de lumière relient des îles qui ne touchent pas la mer. Dans la bibliothèque d’Astralis, chaque étoile correspond à un avenir possible. L’une d’elles grossit aux dépens de toutes les autres.'),
      phrase('Le Grand Wizard','O','« Nous avons essayé d’empêcher une guerre en calculant le seul avenir où elle n’aurait pas lieu. Un des nôtres, l’astronome Sélénor, a voulu supprimer toutes les autres possibilités. Il a écrit les fausses lettres pour forcer notre vision à se réaliser. »'),
      objet('Le Grand Wizard','O','« Place les quatre sceaux dans le cercle des constellations. Tu verras ce que nous avons choisi d’oublier. »','Réunir les sceaux dans le cercle céleste',69,14,'✦','Les quatre sceaux projettent une cinquième ombre : le peuple des Fous. Jadis, les Wizards n’arrivaient pas à lire leur destin. Ils les ont donc rayés des cartes, persuadés qu’un monde prévisible serait un monde en paix.'),
      choix('Arlequin','F','« Alors voilà. Nous ne sommes pas nés pour vous tromper ; nous sommes nés parce qu’on ne peut pas tout prévoir. Mais les miens sont divisés. Le Fou Noir veut se venger. »',[
        option('Exiger que les Wizards reconnaissent leur faute','Le Grand Wizard incline la tête. Il ouvre les archives interdites et jure que les Fous seront à nouveau nommés dans tous les traités.'),
        option('Demander au Grand Wizard de partir avec vous','Le mage remet sa robe de voyage. Il n’a pas quitté sa tour depuis cent ans. Cette fois, il promet d’écouter plutôt que de prédire.')
      ]),
      phrase('Le Grand Wizard','O','« Sélénor a perdu le contrôle de son Augure. Le Fou Noir tente de briser le miroir des futurs. Si le miroir se brise, rien ne pourra relier les royaumes. Suis Arlequin. Lui seul connaît le théâtre oublié. »')
    ]},
  {titre:'Le théâtre sans fin écrite',region:5,k:'F',lieu:'Royaume oublié',depart:'Suis Arlequin derrière les frontières de la carte.',fin:'Eldoria a retrouvé ses chemins. Le destin n’est plus écrit à l’avance.',
    scenes:[
      phrase('Le narrateur','F','Arlequin soulève le bord du parchemin. Une terre surgit derrière le décor, éclairée par des guirlandes de théâtre. Les Fous y vivent sans couronne, dans des troupes et des villages que les cartographes avaient effacés.'),
      phrase('Le Fou Noir','F','« Tu as vu ce que leurs prédictions nous ont pris. Sélénor voulait une paix sans liberté. Moi, je vais lui offrir une liberté sans prophétie. Un seul coup sur ce miroir, et plus personne ne pourra écrire notre avenir ! »'),
      objet('Arlequin','F','« Attends ! Ce miroir n’est pas une prison tant qu’on peut choisir ce qu’il reflète. Regarde derrière le dernier masque. »','Retirer le dernier masque du théâtre',31,90,'◈','Au revers du masque, des milliers de petits reflets bougent. Ce ne sont pas des prédictions certaines, mais toutes les décisions que les peuples pourraient prendre ensemble. Le Fou Noir baisse son bras.'),
      choix('Le Fou Noir','F','« Et toi, voyageur ? Que feras-tu du miroir ? »',[
        option('Laisser à chaque royaume un fragment du miroir','Le Fou Noir fend le cadre, sans briser le verre. Chaque peuple reçoit un éclat où il peut voir des possibles, jamais des certitudes.'),
        option('Faire du théâtre un lieu de rencontre pour tous','Arlequin accroche le miroir au-dessus de la scène. Désormais, les peuples viennent y débattre de leurs choix ; aucun n’a le droit d’imposer sa vision.')
      ]),
      phrase('Arlequin','F','Le soleil se lève. Les routes rallument leurs lanternes une à une. « Tu vois ? On m’avait prédit que je te trahirais. Je t’avais promis de faire mentir le destin. Et pour une fois, j’ai tenu parole. »'),
      phrase('Le narrateur','O','Les quatre couronnes retrouvèrent leur voix. Les Fous retrouvèrent leur place. Les Wizards apprirent à lire les possibles sans décider pour les autres. On appela désormais Augure non pas ceux qui connaissaient le futur, mais ceux qui osaient l’imaginer.')
    ]}
];
export const initial = () => ({chapitre:0,etape:0,choix:{},reponse:null});
export function valider(s) {
  if(!s || !Number.isInteger(s.chapitre) || s.chapitre<0 || s.chapitre>CHAPITRES.length || !Number.isInteger(s.etape) || s.etape<0 || (s.chapitre<CHAPITRES.length && s.etape>=CHAPITRES[s.chapitre].scenes.length)) return initial();
  return {...s,choix:s.choix&&typeof s.choix==='object'?s.choix:{},reponse:typeof s.reponse==='string'?s.reponse:null};
}
export function avancer(s, action, indice) {
  const sc=CHAPITRES[s.chapitre]?.scenes[s.etape];
  if(!sc) return s;
  if(s.reponse){ if(action!=='suite')return s; }
  else if(sc.objet){ if(action!=='objet')return s;return {...s,reponse:sc.revelation}; }
  else if(sc.options){ if(action!=='choix' || !sc.options[indice])return s;return {...s,choix:{...s.choix,[s.chapitre+':'+s.etape]:indice},reponse:sc.options[indice].reponse}; }
  else if(action!=='suite')return s;
  const suivant=s.etape+1;
  return {...s,chapitre:suivant===CHAPITRES[s.chapitre].scenes.length?s.chapitre+1:s.chapitre,etape:suivant===CHAPITRES[s.chapitre].scenes.length?0:suivant,reponse:null};
}
