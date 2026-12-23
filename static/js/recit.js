// Le récit avance par l'exploration, indépendamment des parties de cartes.
export const CHAPITRES = [
  {
    "titre": "Une étrange lettre",
    "region": -1,
    "x": 22,
    "y": 70,
    "k": "F",
    "lieu": "L’Auberge du Dernier Voyage",
    "depart": "Le vent se lève sur Eldoria.",
    "arrivee": "Une carte volée aux étoiles",
    "fin": "La lettre a été ouverte. Arlequin te conduit à Nacre.",
    "scenes": [
      {
        "nom": "Une nuit à l’auberge",
        "k": "F",
        "texte": "Tu fais halte dans une auberge quand un inconnu s’assoit à ta table. C’est Arlequin, un Fou. Il dépose une lettre volée devant toi."
      },
      {
        "nom": "Arlequin",
        "k": "F",
        "texte": "« Lis ça. Quatre lettres identiques circulent dans le royaume. Chacune accuse un peuple d’avoir trahi les autres. Si les rois les croient, la guerre va éclater. »"
      },
      {
        "nom": "Arlequin",
        "k": "F",
        "texte": "« Ouvre la lettre. Regarde aussi le sceau au dos. »",
        "objet": {
          "label": "Ouvrir la lettre cachetée",
          "x": 13,
          "y": 76,
          "symbole": "✉"
        },
        "revelation": "Tu trouves une carte et quatre noms : Nacre, Sylve, Aurélys et Azhar. Le même emblème noir est imprimé sur chaque accusation."
      },
      {
        "nom": "Le Grand Wizard",
        "k": "O",
        "texte": "Un mage apparaît dans la cheminée. « Ce n’est pas moi qui ai écrit ces lettres, mais elles portent notre marque. Va à Nacre. Quelqu’un essaie de monter les royaumes les uns contre les autres. »"
      },
      {
        "nom": "Arlequin",
        "k": "F",
        "texte": "« Je connais le port. Je peux t’y conduire. On part ensemble ? »",
        "options": [
          {
            "label": "« D’accord. Je te suis. »",
            "reponse": "« Marché conclu. On part avant le lever du soleil. »"
          },
          {
            "label": "« D’accord, mais je garde la lettre. »",
            "reponse": "« Ça me va. Tu ferais bien de ne pas la perdre. »"
          }
        ]
      }
    ]
  },
  {
    "titre": "Le phare saboté",
    "region": 0,
    "k": "M",
    "lieu": "Îles de Nacre",
    "depart": "Traverse les eaux jusqu’aux Îles de Nacre.",
    "fin": "Le phare est rallumé. La boussole indique Sylve.",
    "scenes": [
      {
        "nom": "Arrivée à Nacre",
        "k": "M",
        "texte": "Tu arrives au port. Les bateaux sont à quai et les pêcheurs refusent de sortir : le phare a été saboté pendant la nuit."
      },
      {
        "nom": "Vague-Noire",
        "k": "M",
        "texte": "« On a trouvé une lettre accusant les gobelins. Mes capitaines veulent attaquer Sylve. Si tu as une autre preuve, montre-la-moi. »"
      },
      {
        "nom": "Arlequin",
        "k": "F",
        "texte": "« J’ai aperçu une lanterne dans cette épave. Va voir. »",
        "objet": {
          "label": "Examiner l’épave et sa lanterne",
          "x": 15,
          "y": 45,
          "symbole": "✧"
        },
        "revelation": "La lanterne contient la poudre qui a éteint le phare. Tu reconnais le même emblème noir que sur la lettre."
      },
      {
        "nom": "Vague-Noire",
        "k": "M",
        "texte": "« Les gobelins n’y sont peut-être pour rien. Je suspends l’attaque. Qu’est-ce qu’on fait de la preuve ? »",
        "options": [
          {
            "label": "La montrer aux capitaines",
            "reponse": "Les capitaines examinent la poudre et acceptent d’attendre."
          },
          {
            "label": "D’abord aider à rallumer le phare",
            "reponse": "Les bateaux rentrent au port. Les capitaines te remercient et annulent leur attaque."
          }
        ]
      },
      {
        "nom": "Vague-Noire",
        "k": "M",
        "texte": "« Prends notre boussole. Elle te conduira à Sylve. Le roi des gobelins doit apprendre ce qui s’est passé. »"
      }
    ]
  },
  {
    "titre": "Le traité oublié",
    "region": 1,
    "k": "R",
    "lieu": "Terres de Sylve",
    "depart": "Suis la boussole vers la forêt de Sylve.",
    "fin": "La preuve est retrouvée. Le roi te confie son sceau.",
    "scenes": [
      {
        "nom": "La forêt de Sylve",
        "k": "R",
        "texte": "Tu traverses les villages gobelins. Ils ont fermé leurs routes après avoir reçu des menaces des pirates."
      },
      {
        "nom": "Grumek III",
        "k": "R",
        "texte": "« Nos cultures dépérissent et nos marchands ne peuvent plus circuler. Le vieux chêne protège nos terres depuis des siècles. Quelqu’un l’a endommagé. »"
      },
      {
        "nom": "Le Druide",
        "k": "R",
        "texte": "« Une pierre du traité est cachée à la base du chêne. Dégage les racines. »",
        "objet": {
          "label": "Toucher la rune du chêne",
          "x": 94,
          "y": 35,
          "symbole": "❧"
        },
        "revelation": "La pierre énumère cinq peuples, et non quatre. Le nom des Fous a été effacé. Une vieille signature des Wizards est encore visible."
      },
      {
        "nom": "Arlequin",
        "k": "F",
        "texte": "« C’est la preuve que mon peuple faisait partie du royaume. On l’a effacé de l’histoire. Qu’est-ce qu’on fait de la pierre ? »",
        "options": [
          {
            "label": "Montrer la pierre au roi",
            "reponse": "Grumek promet de rétablir les Fous dans ses traités."
          },
          {
            "label": "En faire une copie pour Aurélys",
            "reponse": "Le druide copie les inscriptions. Aurélys devra examiner la preuve."
          }
        ]
      },
      {
        "nom": "Grumek III",
        "k": "R",
        "texte": "« Emporte notre sceau. Va à Aurélys : c’est là que sont conservés les traités d’origine. »"
      }
    ]
  },
  {
    "titre": "Les lettres du palais",
    "region": 2,
    "k": "A",
    "lieu": "Aurélys",
    "depart": "Entre dans la cité des grandes maisons.",
    "fin": "Les rois acceptent une trêve. La piste mène à Azhar.",
    "scenes": [
      {
        "nom": "Arrivée au palais",
        "k": "A",
        "texte": "Les nobles d’Aurélys se réunissent pour un bal. En réalité, ils discutent d’une alliance militaire contre leurs voisins."
      },
      {
        "nom": "La Comtesse",
        "k": "A",
        "texte": "« J’ai lu la lettre reçue par notre roi. Quelqu’un a ajouté une accusation à un ancien document des Wizards. Les originaux sont dans les archives. »"
      },
      {
        "nom": "La Comtesse",
        "k": "A",
        "texte": "« Un passage derrière le miroir mène aux archives. Profite de la musique pour l’ouvrir. »",
        "objet": {
          "label": "Soulever le miroir et récupérer le pli",
          "x": 41,
          "y": 65,
          "symbole": "✉"
        },
        "revelation": "Tu trouves les vrais documents. Ils ne désignent aucun ennemi. Seules les lettres récentes portent l’encre noire et le nom de Sélénor, un mage d’Astralis."
      },
      {
        "nom": "Léopold",
        "k": "A",
        "texte": "« J’ai cru aux faux documents. Il faut arrêter les préparatifs de guerre. Tu préfères rendre les preuves publiques ou réunir d’abord les ambassadeurs ? »",
        "options": [
          {
            "label": "Montrer les documents à tous",
            "reponse": "Les ambassadeurs lisent les lettres et comprennent qu’ils ont été trompés."
          },
          {
            "label": "Faire signer un accord aux ambassadeurs",
            "reponse": "Les ambassadeurs s’accordent sur une trêve et promettent de prévenir leurs royaumes."
          }
        ]
      },
      {
        "nom": "Léopold",
        "k": "A",
        "texte": "« Voilà notre couronne, en signe de confiance. L’encre de Sélénor venait d’Azhar. Trouve celui qui la lui a vendue. »"
      }
    ]
  },
  {
    "titre": "Les étoiles disparues",
    "region": 3,
    "k": "B",
    "lieu": "Dunes d’Azhar",
    "depart": "Rejoins les caravanes au sud-est.",
    "fin": "La constellation est de retour. Tu peux rejoindre Astralis.",
    "scenes": [
      {
        "nom": "Le désert d’Azhar",
        "k": "B",
        "texte": "Les caravanes suivent normalement les étoiles pour atteindre les puits. Depuis quelques nuits, une constellation a disparu et des voyageurs se perdent."
      },
      {
        "nom": "Zahira",
        "k": "B",
        "texte": "« Un savant d’Astralis est passé ici. Il a acheté de l’encre noire et a installé une machine dans les dunes. Depuis, le ciel a changé. »"
      },
      {
        "nom": "L’Éclaireur",
        "k": "B",
        "texte": "« Son camp est abandonné. Va examiner cet astrolabe. »",
        "objet": {
          "label": "Faire tourner l’astrolabe abandonné",
          "x": 96,
          "y": 77,
          "symbole": "☀"
        },
        "revelation": "Tu trouves un mécanisme bloquant la lumière de la constellation. Un plan indique comment désactiver la machine."
      },
      {
        "nom": "Zahira",
        "k": "B",
        "texte": "« Une caravane est encore dehors. Il faut la ramener au camp. »",
        "options": [
          {
            "label": "Partir avec les éclaireurs",
            "reponse": "Les éclaireurs retrouvent les voyageurs. Le camp d’Azhar ouvre ses portes pour la nuit."
          },
          {
            "label": "Réparer la machine et guider la caravane",
            "reponse": "Tu remets les étoiles en place. Les voyageurs suivent de nouveau le chemin des puits."
          }
        ]
      },
      {
        "nom": "Zahira",
        "k": "B",
        "texte": "« Prends notre dernier sceau. Les quatre réunis ouvriront le pont qui mène à Astralis. Il est temps de parler à Sélénor. »"
      }
    ]
  },
  {
    "titre": "Le secret des Wizards",
    "region": 4,
    "k": "O",
    "lieu": "Astralis",
    "depart": "Les quatre sceaux ouvrent le chemin des étoiles.",
    "fin": "Tu connais les secrets du miroir. Arlequin t’emmène chez les Fous.",
    "scenes": [
      {
        "nom": "La tour d’Astralis",
        "k": "O",
        "texte": "Tu atteins les îles des Wizards. Dans la bibliothèque, les mages étudient les futurs possibles à l’aide d’un immense miroir."
      },
      {
        "nom": "Le Grand Wizard",
        "k": "O",
        "texte": "« Sélénor a voulu empêcher une guerre en imposant un seul avenir. Il a truqué les lettres pour contrôler les décisions des rois. Nous n’avons pas réussi à l’arrêter. »"
      },
      {
        "nom": "Le Grand Wizard",
        "k": "O",
        "texte": "« Place les sceaux dans le cercle, tu verras les documents que nous avons cachés. »",
        "objet": {
          "label": "Réunir les sceaux dans le cercle céleste",
          "x": 69,
          "y": 14,
          "symbole": "✦"
        },
        "revelation": "Les sceaux révèlent une carte ancienne où figure le peuple des Fous. Les Wizards l’avaient effacé parce qu’ils ne pouvaient pas prévoir ses décisions."
      },
      {
        "nom": "Arlequin",
        "k": "F",
        "texte": "« Voilà pourquoi mon peuple ne figure plus sur les cartes. Le Fou Noir veut se venger et détruire le miroir. Il faut le retrouver. »",
        "options": [
          {
            "label": "Demander aux Wizards de rendre les archives publiques",
            "reponse": "Le mage ouvre les archives et reconnaît la faute de son ordre."
          },
          {
            "label": "Demander au Grand Wizard de nous accompagner",
            "reponse": "Le Grand Wizard quitte enfin sa tour pour répondre aux Fous en personne."
          }
        ]
      },
      {
        "nom": "Le Grand Wizard",
        "k": "O",
        "texte": "« Sélénor s’est enfui. Le Fou Noir a emporté le miroir. Arlequin connaît le chemin de son théâtre. Dépêche-toi. »"
      }
    ]
  },
  {
    "titre": "Le miroir des Fous",
    "region": 5,
    "k": "F",
    "lieu": "Royaume oublié",
    "depart": "Suis Arlequin derrière les frontières de la carte.",
    "fin": "Les cinq peuples ont signé la paix. Eldoria est libre.",
    "scenes": [
      {
        "nom": "Le royaume caché",
        "k": "F",
        "texte": "Arlequin te conduit derrière une ancienne frontière. Tu découvres les villages des Fous et leur grand théâtre."
      },
      {
        "nom": "Le Fou Noir",
        "k": "F",
        "texte": "« Les Wizards nous ont effacés de leurs cartes. Ils prétendaient le faire pour la paix. Je vais détruire leur miroir pour que personne ne puisse plus nous imposer son avenir. »"
      },
      {
        "nom": "Arlequin",
        "k": "F",
        "texte": "« Regarde ce que révèle le masque derrière la scène. »",
        "objet": {
          "label": "Retirer le dernier masque du théâtre",
          "x": 31,
          "y": 90,
          "symbole": "◈"
        },
        "revelation": "Le miroir montre plusieurs futurs possibles. Il n’oblige personne à en choisir un. Le Fou Noir hésite."
      },
      {
        "nom": "Le Fou Noir",
        "k": "F",
        "texte": "« Alors, qu’est-ce qu’on fait du miroir ? »",
        "options": [
          {
            "label": "Donner un fragment à chaque peuple",
            "reponse": "Le miroir est partagé entre les cinq peuples. Aucun roi ne peut décider seul."
          },
          {
            "label": "Le laisser au théâtre, accessible à tous",
            "reponse": "Le miroir reste au théâtre. Tous les peuples peuvent venir le consulter ensemble."
          }
        ]
      },
      {
        "nom": "Arlequin",
        "k": "F",
        "texte": "« On dirait que tu as réussi. Les pirates et les gobelins ne sont plus ennemis, et les miens ont retrouvé leur place. Pas mal pour quelqu’un que j’ai rencontré dans une auberge ! »"
      },
      {
        "nom": "La fin de l’aventure",
        "k": "O",
        "texte": "Les royaumes signent un nouveau traité. Les Fous y figurent à nouveau. Sélénor est jugé et l’usage du miroir est soumis à l’accord des cinq peuples."
      }
    ]
  }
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
