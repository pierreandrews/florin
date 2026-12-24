# Florin

Jeu de gestion d'une cité, en 3D pixel art, jouable dans un navigateur.

**[Jouer en ligne](https://pierreandrews.github.io/florin/)**

## Lancer

En ligne avec le lien ci-dessus, ou en téléchargeant ce dossier : double-cliquez alors sur `index.html`. Rien à installer, pas besoin d'Internet.
Vérifié dans Chrome, sur ordinateur et en taille téléphone, et avec le moteur de Safari sur ordinateur. Il faut un navigateur récent avec WebGL 2.

## Comment ça commence

Une terre vide, zéro habitant. Vous choisissez où poser la première maison. Le temps vous attend jusque-là. Un chemin se trace alors devant la porte, et une première famille arrive dans la journée.

D'autres suivent si elles trouvent un toit et de quoi vivre. En une semaine environ, le campement a ses champs, ses ateliers et sa mairie. Les chemins de terre deviennent alors des rues.

## L'emprunt de fondation

La cité commence avec peu d'argent : 260 à 700 kƒ selon le niveau. Pour bâtir, elle emprunte, puis elle rend.

1. **On bâtit.** La Caisse de l'Archipel avance les trois quarts de chaque rue, terrain et bâtiment. Sous chaque prix, une barre montre la part payée par la caisse (vert) et la part empruntée (violet).
2. **On s'installe.** Chaque famille et chaque entreprise achète son terrain. Cet argent fait baisser la dette.
3. **On rembourse.** Rien à payer les premiers mois. Puis une somme fixe part chaque mois : les intérêts d'abord, le reste en capital.

Une jauge en haut de l'écran dit ce que vous devez. « Dette et prêts » montre le détail : ce que contient la mensualité, ce que la cité gagne en face, ce que l'on économise à rendre plus tôt, et la date où tout sera payé. On y choisit aussi la part à emprunter : rien, la moitié ou les trois quarts.

Comptez douze à quatorze mois de jeu pour tout rendre, un peu plus parfois au niveau Impitoyable. Il reste alors un petit bourg d'environ 230 habitants, avec une trentaine de maisons, ses champs, ses ateliers, sa mairie et son château d'eau. Si la caisse se vide, la Caisse accorde deux délais, puis un plan de sauvetage : on rembourse plus longtemps, et on garde de quoi bâtir de nouveau.

Les parties commencées avant cette version gardent leur argent et n'ont pas cet emprunt.

## Qui s'installe, et pourquoi

Vous réservez le terrain, les familles et les entreprises décident de venir. La première condition est la rue : **une rue ou un chemin à deux cases au plus, diagonales comprises**. Plus loin, rien ne se bâtit. Quand vous dessinez une zone, la partie claire est celle qui convient, et les cases trop éloignées sont orange. Un terrain sans rue devient gris, avec un panneau rouge.

| Pour... | Il faut aussi |
|---|---|
| Des habitants | Un toit libre et de quoi vivre, puis du travail et une cité agréable |
| Des champs, au début | Des bouches à nourrir |
| Des usines, commerces ou bureaux | Une affaire qui rapporte plus que l'argent investi ne coûte, des locaux déjà bien remplis, des bras, des impôts supportables |

Le panneau « Qui s'installe, et pourquoi » (la maison, à gauche) dit pour chaque activité ce qui est rempli, ce qui freine et ce qui bloque. Le principal blocage s'affiche aussi à droite de l'écran. Cliquez sur un terrain réservé pour savoir ce qu'il attend.

Un terrain réservé garde son usage. Tant que rien n'y est bâti, un dessin au sol et un panneau disent à quoi il servira : maisons, immeubles, commerces, usines, champs... On ne peut y mettre ni autre zone, ni rue, ni équipement, ni arbre. Pour en changer, libérez-le avec « Démolir ».

## Les paliers

Le reste arrive avec les habitants. Chaque palier ouvre une partie du jeu, avec une courte leçon que l'on peut passer et revoir dans « Aide ».

| Habitants | Ce qui s'ouvre |
|---|---|
| 0 | Chemins, maisons, emprunt de fondation |
| 10 | Champs |
| 26 | Ateliers |
| 45 | Mairie |
| 86, avec une mairie | Jardins, promenade à pied, moral |
| 100 | Agenda, cités voisines, première rencontre à organiser |
| 120 | École, inaugurations |
| 140 | Courrier, journal |
| 160 | Énergie et eau |
| 175 | Budget et impôts |
| 195 | Commerces, petits immeubles |
| 225 | Santé, sécurité, imprévus |
| 260 | Culture, loisirs, visiteurs |
| 300 | Bureaux, revenu et salaire minimum |
| 340 | Transports |
| 380 | Prêts des voisines et du marché |
| 430, âge 2 | Cantons |
| 500, âge 2 | Jours fériés, manifestations |
| 600, âge 2 | Laboratoire |
| Âge 3 | Conseil et lois, filières, grands projets |

Dans « Partie et réglages », on peut aussi tout ouvrir d'un coup.

## Les voisines

Six cités grandissent à côté de la vôtre, selon ce que vous faites : vos échanges, vos droits de douane, votre parole, votre savoir, vos fumées. Le jeu dit ce qui les porte et ce qui les freine.

Une fois par an environ, l'une d'elles demande à négocier. Plus rarement, les sept cités se réunissent pour écrire des règles communes. Vous vous asseyez à la table, et pour chaque demande vous acceptez, contre-proposez ou refusez. Parler aux maires avant de s'asseoir aide à savoir ce qu'ils accepteront. On peut aussi négocier depuis le bureau, envoyer quelqu'un de l'équipe ou décliner.

Ce qui est signé se retrouve dans « Cités voisines ». Ne pas tenir parole coûte cher.

## Sauvegarde

La partie s'enregistre toute seule chaque minute, dans le navigateur. Rien n'est envoyé ailleurs. Dans « Partie et réglages » :

- **Exporter en fichier** ou **en code**, puis **Importer**, pour changer d'ordinateur ou garder une copie. Une partie jouée en ligne et une partie jouée depuis ce dossier sont séparées : l'export fait le lien.
- **Copies automatiques** : deux copies récentes de la partie en cours, et la dernière partie remplacée.

Vider les données du navigateur efface tout. Exportez de temps en temps.

## Le temps et les niveaux

| Vitesse | Durée d'un jour | Durée d'un mois | Durée d'un mandat (4 ans) |
|---|---|---|---|
| 1 | 2 minutes | 1 heure | 48 heures |
| 2 | 20 secondes | 10 minutes | 8 heures |
| 3 | 4 secondes | 2 minutes | 1 h 36 |

La durée d'un jour se règle dans « Partie et réglages » : 1, 2, 3 ou 5 minutes.

**Le temps s'arrête pour vous laisser lire**, puis repart à la même vitesse. C'est le cas à chaque palier, quand un événement demande une réponse, quand une alerte ou un dossier arrive, et quand une réunion commence. Pour un simple message, un bandeau décompte le temps de lecture (3 à 9 secondes). Il attend si vous posez la souris dessus ou si vous ouvrez un panneau. « Reprendre » ou la barre d'espace relance tout de suite, « Rester en pause » garde le temps arrêté. Le réglage « Pause pour lire » enlève le bandeau ; les fenêtres, elles, arrêtent toujours le temps.

Quatre niveaux au choix en fondant la cité : Promenade, Équilibre, Exigeant (proposé par défaut), Impitoyable. Les règles économiques ne changent pas, seules les conditions de départ et la dureté du monde changent.

Le jeu s'arrête quand l'onglet est caché.

## Commandes

| Action | Touche |
|---|---|
| Se déplacer | glisser, ZQSD ou flèches |
| Zoomer | molette ou pincement |
| Au doigt, avec un outil en main | deux doigts pour déplacer, zoomer et tourner |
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
| Rentrer | échap |

Si la souris a disparu, échap la rend et ramène à la mairie.

Sur téléphone, un disque sert à marcher et des boutons remplacent les touches.

## Les fichiers

| Fichier | Rôle |
|---|---|
| `js/econ.js` | Moteur économique, indépendant de l'affichage |
| `js/data.js` | Contenu : bâtiments, lois, partis, cantons, voisins, événements |
| `js/rivaux.js` | Les six cités rivales : croissance, buts, coups, classement |
| `js/nego.js` | Négociations, conférences et engagements |
| `js/pret.js`, `js/emprunt.js` | Emprunt de fondation : calculs et affichage |
| `js/paliers.js` | Ce qui s'ouvre, et quand |
| `js/pourquoi.js` | Ce qui fait venir ou retient habitants et entreprises |
| `js/lire.js` | Pause automatique pour lire |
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
| `js/tuto.js` | Visite du début, leçons des paliers et conseils |
| `js/panels2.js` | Panneaux de la progression |
| `js/audio.js`, `js/main.js` | Son, démarrage, sauvegardes |
| `docs/MODELE.md` | Équations, calibration, sources, limites |
| `tests/econ.test.js` | 33 vérifications : `node tests/econ.test.js` |
| `tests/systemes.test.js` | 59 vérifications : `node tests/systemes.test.js` |
| `tests/paliers.test.js` | 84 vérifications : `node tests/paliers.test.js` |
| `tests/voisins.test.js` | 20 vérifications : `node tests/voisins.test.js` |

Pour changer l'équilibre du jeu, commencez par `js/data.js` (niveaux `D.DIFF`, coûts, effets des lois) et le bloc `PRM` en tête de `js/econ.js`.
