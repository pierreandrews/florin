# Florin

Jeu de gestion d'une cité, en 3D pixel art, jouable dans un navigateur.

**[Jouer en ligne](https://pierreandrews.github.io/florin/)**

## Lancer

En ligne avec le lien ci-dessus, ou en téléchargeant ce dossier : double-cliquez alors sur `index.html`. Rien à installer, pas besoin d'Internet.
Vérifié dans Chrome, sur ordinateur et en taille téléphone. Il faut un navigateur récent avec WebGL 2.

Un tutoriel guide les premières minutes. On peut le passer.

## Sauvegarde

La partie s'enregistre toute seule chaque minute, dans le navigateur. Rien n'est envoyé ailleurs. Dans « Partie et réglages » :

- **Exporter en fichier** ou **en code**, puis **Importer**, pour changer d'ordinateur ou garder une copie. Une partie jouée en ligne et une partie jouée depuis ce dossier sont séparées : l'export fait le lien.
- **Copies automatiques** : deux copies récentes de la partie en cours, et la dernière partie remplacée.

Vider les données du navigateur efface tout. Exportez de temps en temps.

## Le temps et les niveaux

| Vitesse | Durée d'un jour | Durée d'un mois | Durée d'un mandat (4 ans) |
|---|---|---|---|
| 1 | 1 minute | 30 minutes | 24 heures |
| 2 | 10 secondes | 5 minutes | 4 heures |
| 3 | 2 secondes | 1 minute | 48 minutes |

Quatre niveaux au choix en fondant la cité : Promenade, Équilibre, Exigeant (proposé par défaut), Impitoyable. Les règles économiques ne changent pas, seules les conditions de départ et la dureté du monde changent.

Le jeu s'arrête quand l'onglet est caché.

## Commandes

| Action | Touche |
|---|---|
| Se déplacer | glisser, ZQSD ou flèches |
| Zoomer | molette ou pincement |
| Tourner la vue | A et E |
| Tourner un bâtiment | R |
| Pause | espace |
| Vitesse | 1, 2, 3 |
| Lâcher l'outil | échap ou clic droit |

Pendant une sortie ou une cérémonie, à hauteur d'yeux :

| Action | Touche |
|---|---|
| Marcher | ZQSD ou flèches |
| Regarder | souris |
| Parler, agir, continuer | E, entrée ou espace |
| Choisir une réponse | 1 à 9 |
| Se soulager | P |
| Frapper | F |
| Quitter | échap |

Sur téléphone, un disque sert à marcher et des boutons remplacent les touches.

## Les fichiers

| Fichier | Rôle |
|---|---|
| `js/econ.js` | Moteur économique, indépendant de l'affichage |
| `js/data.js` | Contenu : bâtiments, lois, partis, cantons, voisins, événements |
| `js/rivaux.js` | Les six cités rivales : buts, coups, classement |
| `js/savoir.js` | Fiches « Comprendre » et dossiers du maire |
| `js/societe.js` | Fêtes, jours fériés, manifestations, foule |
| `js/city.js` | Carte, construction, politique, sauvegarde |
| `js/gfx.js`, `js/models.js`, `js/scene.js` | Rendu 3D et animation |
| `js/ui.js`, `js/panels.js`, `js/charts.js`, `js/icons.js` | Interface |
| `js/mecanismes.js` | Confiance, immobilier, épidémie, canicule, robots, mer, cagnotte |
| `js/progres.js` | Âges, vocations, filières, laboratoire, grands projets, promesses |
| `js/agenda.js`, `js/bureau.js` | Temps de la mairie : règles et affichage |
| `js/discours.js`, `js/paroles.js` | Cérémonies, discours, conversations et leurs textes |
| `js/frasques.js` | Mensonges et écarts de conduite |
| `js/pov.js`, `js/habitants.js`, `js/peuple.js` | Promenade à hauteur d'yeux et habitants |
| `js/tuto.js` | Tutoriel et conseils |
| `js/panels2.js` | Panneaux de la progression |
| `js/audio.js`, `js/main.js` | Son, démarrage, sauvegardes |
| `docs/MODELE.md` | Équations, calibration, sources, limites |
| `tests/econ.test.js` | 33 vérifications : `node tests/econ.test.js` |
| `tests/systemes.test.js` | 59 vérifications : `node tests/systemes.test.js` |

Pour changer l'équilibre du jeu, commencez par `js/data.js` (niveaux `D.DIFF`, coûts, effets des lois) et le bloc `PRM` en tête de `js/econ.js`.
