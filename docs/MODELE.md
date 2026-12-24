# Le modèle de Florin

Ce document décrit ce que le jeu calcule, d'où viennent les équations et ce qui reste approximatif.
Le moteur économique est dans [js/econ.js](../js/econ.js), la ville et la politique dans [js/city.js](../js/city.js), les cités rivales dans [js/rivaux.js](../js/rivaux.js), les négociations dans [js/nego.js](../js/nego.js), les paliers dans [js/paliers.js](../js/paliers.js), les fêtes et manifestations dans [js/societe.js](../js/societe.js). Les mécanismes lents sont dans [js/mecanismes.js](../js/mecanismes.js), la progression dans [js/progres.js](../js/progres.js), l'agenda dans [js/agenda.js](../js/agenda.js), les discours dans [js/discours.js](../js/discours.js), les écarts de conduite dans [js/frasques.js](../js/frasques.js).

**À savoir avant de lire**

- C'est un modèle de jeu. Il vise les bons signes, les bons ordres de grandeur et des arbitrages crédibles, pas la prévision.
- Les références économiques ont été mobilisées de mémoire. Celles marquées ✓ ont été recoupées en ligne (résumés et extraits, pas toujours l'article complet). Les autres sont à vérifier avant tout usage hors du jeu.
- Les chiffres de manifestations viennent de comptages publiés, relevés sur des sources secondaires listées à la fin.

## 1. Cadre

Petite économie ouverte en union monétaire. Unité : le millier de florins constants (kƒ).

**Le temps.** Les équations sont écrites pour un mois. Chaque jour, le jeu calcule le mois à venir et n'en parcourt qu'un trentième. Le hasard de la conjoncture est tiré une fois par mois. Après deux ans, l'écart avec un calcul mois par mois est inférieur à 0,1 % sur le PIB et les prix. À vitesse normale, un jour dure deux minutes, réglables de une à cinq.

- **Ménages** : trois niveaux de qualification (ouvriers et employés, professions intermédiaires, cadres) et les retraités.
- **Secteurs** : agriculture, industrie, commerce, bureaux et tech, tourisme, plus le secteur public et le logement.
- **Reste du monde** : six cités voisines, chacune avec sa taille, sa distance, ses spécialités, ses prix, sa fiscalité et son humeur.

La carte fournit au moteur les logements, les locaux, les emplois publics, la couverture des services, l'énergie, l'eau, l'accessibilité et l'agrément. Le moteur renvoie la demande de construction, qui fait pousser les bâtiments.

## 2. Production et emploi

**Technologie.** Pour chaque secteur *k* :

    Y = A · K^α · H^(1−α)
    H = [ Σ θ_q^(1/σ) · (e_q · L_q)^((σ−1)/σ) ]^(σ/(σ−1))      σ = 1,6

σ est l'élasticité de substitution entre qualifications. La littérature issue de Katz et Murphy (1992) donne 1,4 à 1,8 ✓.

**Productivité.** `ln A` additionne :

| Terme | Valeur | Origine |
|---|---|---|
| Agglomération | 0,055 par point de log de population | Combes, Duranton, Gobillon : 0,02 à 0,05 pour la France, 0,02 à 0,10 dans la littérature ✓. Valeur du haut de la fourchette, pour que grandir se sente |
| Capital public | 0,12 | Bom et Ligthart (2014) : 0,106 en moyenne, 0,122 à long terme ✓ |
| Capital humain | 0,22 × écart de qualification | Lucas (1988) |
| Savoir (R&D, université) | accumulation à rendements décroissants | Romer (1990), Nelson et Phelps (1966) |
| Droits de douane sur les intrants | 0,08 à 0,22 selon le secteur | Amiti, Redding et Weinstein (2019) |
| Pénurie d'énergie ou d'eau | −0,9 × manque | hypothèse de jeu |

**Le côté court du marché.** L'emploi désiré est le minimum entre ce qui est rentable (offre « classique ») et ce qui permet de servir la demande (offre « keynésienne »). La main-d'œuvre disponible peut encore le limiter. C'est l'approche des équilibres à prix rigides de Barro et Grossman (1971), Malinvaud (1977) et Bénassy. Le panneau Économie affiche le régime dominant et décompose le chômage.

Conséquence pour le joueur : une relance marche en régime keynésien, échoue en régime classique et crée de l'inflation quand les bras manquent.

**Salaires.** Courbe de Phillips par qualification :

    Δw/w (mensuel) = 0,014 · ln(u* / u) + tendance + 0,45 · inflation passée

borné entre −0,7 % et +2,2 % par mois. Le chômage structurel u* dépend de l'assurance chômage, de la protection de l'emploi et du salaire minimum.

**Salaire minimum.** Les salaires des moins qualifiés sont dispersés (loi log-normale, écart-type 0,28). Les employeurs disposent d'une marge de monopsone de 10 % (Manning, 2003). Relever le minimum rogne d'abord cette marge. Au-delà, les salariés dont la productivité est dépassée perdent leur emploi. Résultat sur une ville d'environ 4 500 habitants, moyenne de la troisième année :

| Salaire minimum (% du médian) | 50 | 58 | 65 | 70 | 75 | 80 | 90 |
|---|---|---|---|---|---|---|---|
| Chômage des peu qualifiés (%) | 5,3 | 5,7 | 6,8 | 8,4 | 11,1 | 14,5 | 20,7 |

**Investissement.** q marginal lissé, avec un coût d'usage du capital à la Hall et Jorgenson (1967) qui inclut l'impôt sur les sociétés, les subventions, la prime de risque de la cité et la confiance. Les locaux disponibles plafonnent le capital installé : sans terrain zoné, pas d'investissement.
Un impôt sur les sociétés plus élevé que celui des rivales éloigne en plus les projets : −3,5 % d'investissement par dizaine de points d'écart. La méta-analyse de De Mooij et Ederveen (2003) trouve environ −3,3 % d'investissement étranger par *point* ✓. Le jeu retient bien moins, car il s'agit ici de tout l'investissement et non des seuls capitaux mobiles.

## 3. Ménages, impôts, transferts

**Impôt sur le revenu.** Net = λ · y^(1−τ), le barème de Bénabou, puis Heathcote, Storesletten et Violante (2017). Le curseur « Progressivité » est τ. Valeur estimée pour les États-Unis : 0,181 ✓. Départ du jeu : 0,15.

**Réponse aux impôts.** Élasticité de la base imposable de 0,2 au taux net marginal, dans l'ordre de grandeur de Saez, Slemrod et Giertz (2012). S'y ajoutent une élasticité de participation de 0,1 et la migration.

**Consommation.** Moitié revenu courant, moitié revenu permanent lissé (Friedman, 1957), avec des propensions de 0,98 à 0,80 selon le groupe et un minimum alimentaire. La TVA a un taux réduit de 40 % sur l'alimentation.

**Impôt sur les sociétés.** L'assiette fuit quand le taux dépasse la moyenne des voisins (0,8 par point d'écart). Je n'ai pas pu recouper cette valeur en ligne.

**Assurance maladie.** Les soins coûtent 11,5 % du PIB, dont 78 % payés par le public au départ du jeu : ce sont les chiffres français de 2023 (Drees) ✓. Un enfant compte pour 0,5, un adulte pour 0,75, un retraité pour 2,6. Ces trois poids sont des réglages : je n'ai trouvé qu'un rapport de 2,7 entre les plus de 80 ans et les quinquagénaires.

**Entretien du patrimoine public.** Rues et bâtiments s'usent de 4,5 % de leur valeur par an, l'ordre de grandeur du FMI pour les pays riches en 2015 ✓. Chaque construction pèse donc aussi sur les budgets futurs.

**Distribution.** Le Gini, le taux de pauvreté (60 % du médian), les déciles et la courbe de Lorenz sont calculés chaque mois sur une population de ménages types.

**Étude d'impact et courbe de Laffer.** Le jeu simule l'économie deux fois, avec et sans la réforme, sans aléa. Il compare les six derniers mois de l'horizon choisi. La recette totale culmine à des taux plus bas que dans un grand pays fermé, car les habitants et les capitaux peuvent partir chez les voisins.

## 4. Commerce, tourisme, voisins

**Demande.** Biens différenciés selon l'origine (Armington, 1969). Élasticités : 4 pour l'agriculture et l'industrie, 2,6 pour les bureaux, 2 pour le tourisme, 1,6 pour le commerce.

**Gravité.** Le poids de chaque voisin est PIB / distance^1,1 (Tinbergen ; Anderson et van Wincoop, 2003). Port, gare et aéroport réduisent le coût de transport.

**Droits de douane.** Ils protègent un secteur, renchérissent les intrants, réduisent les exportations (réciprocité) et provoquent des représailles au-delà de 18 %, selon le caractère du voisin.

**Tourisme.** Les nuitées dépendent de l'attractivité, des prix (élasticité −1,5), de l'accès, de la saison, de la pollution et de la saturation (Butler, 1980).

### Les cités rivales

Chaque voisine a son PIB, sa population, son chômage, son bien-être, ses impôts et un but. Elle subit la conjoncture mondiale et la sienne, et peut entrer en crise.

**Leur croissance.** Au départ d'une partie, les voisines comptent de 1 500 à 9 300 habitants. Leur taille ne suit pas la vôtre par un simple rapport : elle s'ajuste, mois après mois, vers une cible faite de plusieurs réactions. Le jeu ne montre pas ces chiffres, seulement les causes. Les valeurs sont dans le bloc `R.EL` de [js/rivaux.js](../js/rivaux.js).

*L'ouverture* de chaque voisine à votre égard, en logarithme, additionne :

| Cause | Élasticité ou effet | Source |
|---|---|---|
| Droits de douane, les vôtres et les siens | −4,5 | Head et Mayer (2014 ✓ pour l'article, valeur de mémoire) |
| Confiance (relations de 0 à 100) | ±0,35 aux extrêmes | Guiso, Sapienza et Zingales (2009 ✓) : moins de confiance, moins d'échanges |
| Accord de libre-échange | +0,30, en plus des droits supprimés | Baier et Bergstrand (2007 ✓) : le commerce double en dix ans environ |
| Pactes et engagements en cours | +0,08 par pacte, +0,05 par engagement | réglage |
| Embargo | −4 | réglage |

*Sa taille* répond ensuite à :

| Cause | Élasticité ou effet | Source |
|---|---|---|
| Votre population | 0,42, moins si elle est loin (−0,35), plus si vos économies se complètent (jusqu'à +35 %) | Moreno et Trehan (1997 ✓), Ertur et Koch (2007 ✓) : la croissance se transmet entre voisins. Valeur réglée |
| Ouverture à votre égard, qui laisse passer plus ou moins cet élan | 0,28 | réglage. Moreno et Trehan trouvent que le commerce seul n'explique pas la transmission |
| Accès aux marchés, qui agit sur son revenu | 0,30 | Redding et Venables (2004 ✓), valeur de mémoire |
| Vous vendez la même chose qu'elle | −0,12 | ressemblance mesurée comme Finger et Kreinin (1979 ✓), effet réglé |
| Votre savoir | 0,35, selon l'ouverture | Coe et Helpman (1995), Keller (2002 ✓) : la diffusion faiblit avec la distance |
| Sa propre population, qui agit sur sa productivité | 0,05 | Combes et Gobillon (2015), ordre de grandeur ✓ |
| Son revenu, qui attire des habitants | 1,4 | Rosen (1979), Roback (1982), valeur réglée |
| Son cadre de vie, moins vos fumées | 1,8 | idem |
| Son chômage | −1,2 | Blanchard et Katz (1992 ✓) : on part quand l'emploi manque |
| Vos nouveaux habitants | la moitié vient de l'Archipel | réglage |

L'élan met plus d'un an à se faire sentir, et recule cinq fois plus lentement qu'il n'avance : une cité ne se vide pas parce que la vôtre ralentit. La conjoncture des voisines suit aussi la vôtre, d'autant plus que les échanges sont forts (Frankel et Rose, 1998 ✓).

Sur cinq ans, dans les vérifications, une amie avec qui l'on commerce librement grandit d'environ 10 % de plus qu'une indifférente, et une cité sous embargo de 16 % de moins. Sur douze ans, l'écart se creuse beaucoup plus.

**La première rencontre.** Tant que personne ne s'est présenté, les échanges restent faibles. À 100 habitants, vous choisissez les invités, la formule, le sujet et le jour. L'effet de la visite sur les relations se partage entre les invités. Nitsch (2007 ✓) associe les visites d'État à 8 à 10 % d'exportations en plus, avec un effet bref. Les points retenus sont des réglages.

**Leurs coups.** Tous les 5 à 14 mois au niveau Exigeant (12 à 30 en Promenade, 4 à 9 en Impitoyable), chacune compare neuf initiatives (baisse d'impôt, campagne touristique, chasse aux talents, aides à l'exportation, grands travaux, droits de douane, pacte avec une autre, embellissement, débauchage d'entreprise). L'attrait de chacune dépend de sa situation et de la vôtre. Elle choisit au hasard, avec une probabilité proportionnelle au carré de cet attrait.

- **Concurrence fiscale** : une rivale rattrape 40 % de l'écart avec le taux moyen des autres, lentement. Devereux, Lockwood et Redoano (2008) montrent que les pays réagissent bien aux taux de leurs concurrents ✓. La valeur de 40 % est un réglage.
- **Protection** : elle taxe vos produits quand vos ventes pèsent trop dans son PIB. Trefler (1993) observe que la protection monte avec la pénétration des importations ✓.
- **Chômage** : loi d'Okun, coefficient 0,75.

**Le classement** est construit comme l'indice de développement humain : la moyenne géométrique de trois notes sur 100. Richesse (logarithme du PIB par habitant, entre 12 et 100 kƒ), emploi (de 27 % à 3 % de chômage) et bien-être.

### Négociations et conférences

**À deux.** Une voisine demande un rendez-vous tous les onze à seize mois. Elle vient avec une à trois demandes parmi neuf sujets (droits de douane, achats, diplômes, eau, tourisme, talents, impôts, fumées, prêt), choisis selon ce qui la gêne ou l'intéresse vraiment. Pour chacune : accepter, contre-proposer, ou rien.

La chance qu'une contre-proposition passe part du caractère de la voisine et de l'écart demandé. S'y ajoutent 0,8 point par point de relation au-dessus de 50, 3,5 points par point de parole, 0,3 point par point d'ambiance et 6 points si le dossier est préparé. Elle reste entre 5 % et 95 %. L'écran n'en donne qu'une idée, et seulement à qui a préparé le dossier, parlé au maire avant la séance ou cultivé son amitié.

**À sept.** À partir de l'âge 2, une conférence se tient tous les 26 à 33 mois, avec trois textes au plus parmi sept (impôt minimum, air, union douanière, plancher social, secours mutuel, libre circulation, pêche). Un texte passe avec cinq signatures sur sept et n'engage que les signataires. On peut l'adoucir ou dédommager les réticents. L'idée qu'un accord large tend à être peu exigeant, et profite aussi à qui n'a pas signé, vient de Barrett (1994 ✓). L'idée que chaque maire a une marge fixée par ce qu'on accepte chez lui vient de Putnam (1988 ✓, sources secondaires).

**La parole.** Un engagement dure de un à cinq ans. Certains s'appliquent seuls, d'autres demandent une réforme : le jeu dit laquelle, et la rappelle. Ne pas tenir parole pendant plus de trois mois coûte environ 10 points de relation et de la confiance. Prévenir et dénoncer coûte moins. Tenir jusqu'au bout renforce la parole, qui compte à la table suivante, dans l'esprit d'Axelrod (1984, de mémoire). Une réforme qui romprait un engagement est signalée avant le vote.

Deux séances sont séparées d'au moins cinq mois. En huit ans simulés, on en compte 1,3 à 1,4 par an, conférences comprises.

## 5. Ville, logement, migrations

**La fondation.** Une partie commence sur une terre vide. Le calendrier attend la première maison. Jusqu'à 120 habitants, les règles ci-dessous remplacent le marché du logement et les migrations de la suite de cette section. Ce sont des réglages de jeu :

- la première famille compte six personnes, la deuxième quatre ou cinq, les suivantes trois à cinq. Il en vient une tous les demi-jours à un jour, si un logement est libre. Ces délais sont multipliés par 0,4 sous 14 habitants et par 0,65 sous 60 ;
- rien ne se bâtit à plus de deux cases d'une rue ou d'un chemin, diagonales comprises. Cette règle vaut pendant toute la partie ;
- une famille ne s'installe que s'il y a de quoi vivre : `22 + postes / 66`, où `postes` est la capacité des champs et des ateliers dans l'unité de la carte. Les 22 premiers vivent de cueillette et de pêche ;
- quand il reste de quoi nourrir moins de 14 personnes de plus, les familles bâtissent elles-mêmes un champ ou un atelier sur les terrains réservés, en un demi-jour à un jour ;
- le jeu vérifie les paliers en continu, et laisse au moins 0,8 jour entre deux paliers de la fondation ;
- champs et ateliers sont équipés dès leur ouverture : les fondateurs arrivent avec leurs outils ;
- les prix et les salaires de départ sont ceux d'un village ordinaire de 84 habitants. Partir de l'équilibre d'une économie de huit personnes donnait des salaires absurdes ;
- les cités voisines ne rétrécissent pas parce que vous partez de zéro : leur taille de référence ne descend pas sous celle qu'elles auraient face à ce même village.

**Le hameau.** D'autres réglages rendent viable une très petite cité, et s'effacent quand elle grandit :

- les premiers champs sont plus productifs (terres neuves, d'après Ricardo, 1817, de mémoire) : +0,45 en logarithme, divisé par e tous les 900 habitants ;
- sept sans-emploi sur dix aident sur la terre familiale au lieu d'être comptés chômeurs (d'après Lewis, 1954, de mémoire). La part est divisée par e tous les 450 habitants. S'y ajoutent trois sur dix au tout début, divisés par e tous les 45 habitants, dans la limite de 97 % ;
- l'Archipel verse une dotation aux petites cités, qui s'éteint au-delà de quelques milliers d'habitants ;
- un service de proximité ajuste son personnel à la population : une école de hameau n'a qu'une classe ;
- tant que les commerces, les bureaux ou les hôtels ne sont pas ouverts par un palier, 80 % de leur demande se reporte sur les activités ouvertes ;
- les candidats à l'installation qui ne trouvent pas de logement forment une file, qui pousse à construire.


- **Valeur foncière** : accessibilité à l'emploi (Hansen, 1959), agréments, services, bord de mer, pollution. Elle détermine la taille des bâtiments.
- **Loyers** : ils montent quand l'occupation dépasse 95 %. La construction suit un q de l'immobilier (loyer actualisé sur coût).
- **Encadrement des loyers** : il soulage les locataires et freine l'offre.
- **Migrations** : chaque groupe compare revenu espéré, services et agréments avec l'extérieur (Harris et Todaro, 1970 ; Roback, 1982 ; Tiebout, 1956), dans la limite des logements vacants.
- **Pollution** : émissions des secteurs, trafic, centrales. Elle baisse avec la taxe carbone, les normes, les transports et les arbres.

## 6. Dette, prêts et défaut

**Prime de risque** = 0,6 point
+ 1,2 % × dette/PIB + 5 % × (dette/PIB − 0,7)^1,6
+ 0,22 × déficit récent au-delà de 2 %
+ historique (défauts passés, réputation de payeur)
+ 3 points en cas d'arriérés.

**Prêt d'une cité voisine.** Le taux ajoute à ces éléments les relations avec le prêteur, la durée, la concentration de ses prêts chez vous et vos contentieux passés avec lui. Chaque offre affiche le détail. Un voisin refuse si les relations tombent sous 30/100, s'il se souvient d'un défaut ou si le taux dépasserait 16 %.

**Défaut.** Vous choisissez la part effacée. Conséquences, toutes croissantes avec cette part :

- exclusion du crédit de 12 à plus de 70 mois ;
- sanctions commerciales et droits de douane relevés par le créancier ;
- relations dégradées avec toutes les cités ;
- confiance des entreprises en baisse, donc moins d'investissement ;
- épargnants locaux ruinés si vous répudiez la dette de marché, car ils en détiennent la moitié.

Le principe suit Eaton et Gersovitz (1981) et Arellano (2008). La gradation selon la perte infligée suit Cruces et Trebesch (2013), qui associent des pertes plus fortes à des primes plus élevées et à une exclusion plus longue ✓. Les coefficients sont des choix de jeu.

Si la trésorerie est vide et le crédit fermé, salaires et pensions sont versés en retard. Une situation prolongée mène à la mise sous tutelle.

### L'emprunt de fondation

Une cité neuve a 260 à 700 kƒ en caisse. La Caisse de l'Archipel avance une part de chaque chantier : 0, la moitié ou les trois quarts (réglage de départ). Elle ne finance que ce qui dure : chemins et rues, terrains, bâtiments. Les plantes, l'entretien et les salaires se paient comptant. Le code est dans `js/pret.js`.

| | Promenade | Équilibre | Exigeant | Impitoyable |
|---|---|---|---|---|
| Plafond | 2 400 kƒ | 2 400 kƒ | 2 400 kƒ | 2 000 kƒ |
| Taux annuel | 4,5 % | 6,5 % | 8 % | 11 % |
| Mois sans rien payer | 4 | 3 | 3 | 3 |
| Mois de remboursement ensuite | 10 | 10 | 10 | 10 |

La Caisse avance de l'argent pendant dix mois, de mars à décembre.

**Intérêts et mensualité.** Les intérêts du mois valent *D · r / 12*, avec *D* la dette et *r* le taux annuel. Pendant le différé, ils s'ajoutent à la dette. Ensuite, la mensualité est constante : *M = D · i / (1 − (1 + i)^−n)*, avec *i = r / 12* et *n* le nombre de mois restants, six au moins. Elle paie les intérêts d'abord, le capital ensuite. Un nouvel emprunt peut la faire monter, elle ne redescend pas : rembourser d'avance raccourcit donc l'emprunt, sans frais. C'est le calcul financier usuel, vérifié dans les tests sur un cas connu (1 200 à 12 % sur 12 mois : 106,62 par mois).

**Terrains vendus.** Quand quelqu'un s'installe, il achète sa parcelle, une seule fois par case. Prix : *base × indice des prix × (0,7 + 0,6 × valeur foncière)*, avec pour base 19 kƒ (maison), 56 (petit immeuble), 110 (tour), 30 (commerce), 42 (bureaux), 34 (atelier), 9 (champ), 38 (hôtel). La somme rembourse la dette, le surplus va en caisse. L'idée vient du financement des équipements par la hausse de valeur des sols : dans une ville de taille optimale, la rente foncière totale égale la dépense en biens publics (Arnott et Stiglitz, 1979, résumé vérifié ✓). Les prix sont des réglages de jeu.

**Emprunter pour ce qui dure.** Le principe est celui des budgets locaux français : l'emprunt va à l'investissement, et le capital à rendre doit être couvert par des ressources propres (Code général des collectivités territoriales, art. L1612-4 ; fiches préfectorales consultées ✓ ; l'article semble modifié au 1er janvier 2026, la nouvelle version n'a pas été relue). L'argument d'équité entre générations est attribué à Musgrave (1959), d'après des sources secondaires.

**Si la caisse se vide.** Deux fois, la Caisse repousse trois mensualités ; chaque fois le taux monte d'un point et la réputation de payeur perd 3 points. La troisième fois, un plan s'applique : un point de taux et 6 points de réputation en plus, mais la mensualité devient la moitié de ce que gagne la cité, et la moitié des terrains vendus lui revient. Tant que le palier « Emprunter » est fermé, un trou de caisse s'ajoute à cet emprunt, pas à une dette de marché, et la mise sous tutelle pour excès de dette ne s'applique pas. Ces règles sont des choix de jeu, pour qu'une erreur de départ se rattrape. Essai sur quatre parties où tout l'argent part en chemins inutiles : après un an à 8 habitants, la cité en compte environ 125 deux mois après avoir recommencé à ouvrir des terrains.

**Calibration.** Quarante-huit parties simulées de deux ans, six par niveau et par façon de jouer. Mois nécessaires pour ne plus rien devoir, depuis la première maison :

| | Promenade | Équilibre | Exigeant | Impitoyable |
|---|---|---|---|---|
| Sans rendre d'avance, médiane (étendue) | 12 (11 à 12) | 12 (11 à 14) | 14 (13 à 14) | 14 (12 à 17) |
| En rendant d'avance dès 200 kƒ en caisse | 10 (10 à 11) | 13 (12 à 13) | 13 (12 à 14) | 14 (10 à 14) |
| Dette la plus haute, médiane sans avance | 1 060 kƒ | 1 040 kƒ | 1 030 kƒ | 600 kƒ |
| Intérêts payés, médiane sans avance | 30 kƒ | 31 kƒ | 57 kƒ | 35 kƒ |

Au mois 14, douze autres parties comptent 220 à 255 habitants, 30 à 34 maisons, 35 à 53 champs, 13 à 20 ateliers, une mairie, au moins un parc et un château d'eau, et une école sauf au niveau Impitoyable. Toutes ont fini de rembourser. Rendre d'avance ne fait pas toujours finir plus tôt : cette mairie automatique continue d'emprunter tant que la ligne est ouverte.

### Niveaux de difficulté

Les équations sont les mêmes partout. Seules les conditions changent.

| | Promenade | Équilibre | Exigeant | Impitoyable |
|---|---|---|---|---|
| Caisse de départ | 700 kƒ | 450 kƒ | 350 kƒ | 260 kƒ |
| Emprunt de fondation, taux | 4,5 % | 6,5 % | 8 % | 11 % |
| Ampleur des chocs | 0,6 | 0,85 | 1,15 | 1,6 |
| Activité des rivales | 0,5 | 0,8 | 1,1 | 1,6 |
| Dotation reçue | 1,6 | 1,2 | 1 | 0,6 |
| Prime demandée par les prêteurs | 0 | 0 | +0,2 pt | +0,8 pt |

Parties simulées de 20 ans, 3 ou 4 par case, avec trois maires automatiques. Tous construisent selon la demande. Ce tableau date d'une version ancienne, qui commençait par un bourg, avant l'agenda, les âges et l'indexation des travaux. Les mesures à jour sont en section 13.

| | Équilibre | Exigeant | Impitoyable |
|---|---|---|---|
| **Ne touche à aucun réglage** : habitants | 4 000 à 6 000 | 3 000 à 4 200 | 3 300 à 3 900 |
| dette la plus haute | 1 à 5 % | 14 à 16 % | 39 à 43 % |
| **Réforme avec prudence** : habitants | 2 400 à 4 000 | 2 800 à 3 700 | 2 100 à 3 200 |
| élections perdues par partie | 0 | 0 à 2 | 0 à 2 |
| **Cherche à plaire** : habitants | 1 200 à 2 800 | 1 200 à 2 200 | 1 200 à 2 600 |
| dette la plus haute | 27 à 52 % | 35 à 38 % | 39 à 47 % |

Plaire à court terme rend populaire, endette et empêche la cité de grandir. Aucune de ces parties n'a fini sous tutelle : la difficulté se paie en croissance, en dette et en élections, plus rarement en faillite. Ces maires sont des programmes, et ces chiffres ne disent pas ce que vivra une personne qui joue.

## 7. Politique

- La **Charte des cantons** entre en vigueur au troisième âge, « La Cité », avec au moins deux cantons rattachés. Ce second canton est un objectif obligatoire pour y accéder. Il y a huit cantons.
- **Vote au Conseil** : chaque représentant vote oui avec une probabilité logistique de ses idées, de l'effet attendu sur les groupes de son canton, de sa loyauté, de votre popularité, de la rue et des accords conclus. En cas d'égalité, la mairie l'emporte.
- **Passage en force** : possible une fois par an. Il coûte de la satisfaction et de la loyauté, et relance les mouvements en cours.
- **Élection municipale** tous les quatre ans : satisfaction moyenne, campagne et aléa (vote probabiliste, Lindbeck et Weibull, 1987). En cas de défaite, vous formez une coalition ou vous quittez la mairie.
- **Satisfaction** : une perte de pouvoir d'achat pèse deux fois plus qu'un gain (Kahneman et Tversky, 1979).

## 8. Fêtes et jours fériés

Le calendrier reprend les onze jours fériés légaux français, avec le vrai calcul de Pâques. Seul le 1er mai est obligatoirement chômé. Chaque jour chômé retire environ 0,08 point de PIB annuel, au milieu des estimations de l'Insee (0,07 à 0,09 pour un jour ouvré de plus). Il apporte du tourisme et de la satisfaction. Le lundi de Pentecôte peut devenir une journée de solidarité.

## 9. Manifestations

### 9.1 Du mécontentement à la rue

La colère naît d'une **perte** (réforme, coupe budgétaire) ou d'une situation durablement mauvaise. Quand elle est assez forte, le jeu tire 3 000 personnes fictives. Leur envie d'agir combine :

    envie = 0,28 · injustice + 0,28 · efficacité + 0,21 · identité
    injustice += 0,26 · identité        efficacité += 0,19 · identité

Ces cinq coefficients sont ceux du modèle SIMCA, estimés par méta-analyse par van Zomeren, Postmes et Spears (2008, figure 2) ✓.

Une personne ne manifeste que si elle est au courant de l'appel, si son envie dépasse les coûts (temps, pluie, crainte de la police) et si assez de monde y va déjà : c'est le modèle à seuils de Granovetter (1978) ✓. Le risque perçu diminue quand la foule grossit (Epstein, 2002) ✓.

Le panneau affiche l'entonnoir approuver → recevoir l'appel → vouloir y aller → être dans la rue, d'après Klandermans et Oegema (1987).

### 9.2 Calibration sur des données réelles

Moyenne de 40 mouvements simulés par essai :

| | Jeu, police classique (3 essais) | France 2023 | France 2010 |
|---|---|---|---|
| Pic, % de la population | 1,89 à 2,00 | 1,88 | 1,90 |
| Cumul des journées, % | 13,6 à 14,1 | 15,5 | 12,8 |
| Érosion par journée (pente du log) | −0,07 à −0,09 | −0,07 | −0,21 |
| Rebond après passage en force | × 2,3 | × 2,27 (480 000 puis 1 089 000) | |
| Nombre de journées | 17 à 18 | 14 | 10 |

Les mouvements du jeu durent donc un peu plus longtemps que les vrais. Le premier jour est aussi plus faible (1,1 à 1,2 % contre 1,65 % en 2023).

Les deux comptages affichés (police et organisateurs) utilisent le rapport médian de 2,84 mesuré en 2023 entre la CGT et le ministère de l'Intérieur. Dans une petite cité, les arrondis l'éloignent un peu de cette valeur.

### 9.3 Police et foule

Selon le modèle d'identité sociale élaboré (Reicher, Stott, Drury), une foule n'est pas irrationnelle. Une intervention jugée indiscriminée unit des gens qui ne l'étaient pas. Les trois doctrines traduisent cette idée :

| Doctrine | Heurts par journée | Nombre de journées |
|---|---|---|
| Désescalade | 0,1 % | 19 |
| Encadrement classique | 1,1 à 1,7 % | 17 à 18 |
| Fermeté | 5,1 % | 23 |

L'ordre de grandeur réel de 5 % de manifestations avec violences (Favre et Fillieule, 1994) porte sur l'ensemble des manifestations françaises.

### 9.4 Le cortège à l'écran

La vitesse de marche suit la relation vitesse-densité de Weidmann (1,34 m/s à vide, arrêt à 5,4 personnes par m²). Une majorité de marcheurs avancent en petits groupes (Moussaïd et al., 2010 : 55 à 70 %) ✓. Aucune panique n'est simulée : les études de cas montrent surtout de l'entraide (Drury, Cocking et Reicher, 2009, 21 survivants) ✓.

## 10. Mécanismes lents

Ces mécanismes agissent sur des mois ou des années. Les coefficients sans mention sont des réglages de jeu.

**Confiance.** Une jauge de 0 à 100. Sa cible dépend de la satisfaction, des inégalités (−70 × Gini au-delà de 0,27), de la sécurité, des écoles, de la parole tenue et du partage du pouvoir. Elle agit sur la productivité (±2 %), le respect des consignes sanitaires et la satisfaction. L'idée vient d'Algan et Cahuc (2010), dont l'ampleur chiffrée n'a pas été recoupée.

**Prix des travaux.** Indice = √(salaires × prix), rapporté à la fondation. Il s'applique aux bâtiments, aux rues, aux plantations, aux rattachements, à l'entretien et à la dotation. Le bâtiment gagne peu en productivité, donc son prix suit les salaires (Baumol, 1967). Goolsbee et Syverson (2023) mesurent aux États-Unis une valeur ajoutée par travailleur du bâtiment inférieure d'environ 40 % en 2020 à celle de 1970 ✓.

**Cagnotte.** À partir de 2 500 habitants et de la cinquième année, une réserve au-delà de cinq mois de dépenses est prélevée de 5 % par mois et fait baisser la satisfaction. Le principe suit le fonds français de péréquation, le FPIC, créé en 2012 et doté d'un milliard d'euros par an ✓. Le seuil et le taux sont des réglages de jeu.

**Immobilier.** Le prix suit le loyer et le taux d'intérêt, plus l'espoir de revente. Plus l'apport exigé est faible, plus l'espoir pèse, et le marché part en vagues (Glaeser et Nathanson, 2017 ✓). Une bulle à crédit laisse une récession plus longue (Jordà, Schularick et Taylor, 2015 ✓). Après un krach, les prêteurs restent prudents : ce souvenir s'efface de moitié en cinq ans.

**Épidémie.** Modèle SIR au jour le jour, R₀ de 2,6, durée d'infection de 8 jours. Les gens se protègent d'eux-mêmes. Les mesures creusent la récession et sauvent des vies (Eichenbaum, Rebelo et Trabandt, 2021 ✓). Le respect des consignes suit la confiance (Bargain et Aminjonov, 2020 ✓). Un vaccin arrive après 110 à 190 jours selon la recherche.

**Canicule.** −2 % de production d'usine par degré (Somanathan et al., 2021 ✓). 30 % de couvert arboré : −0,4 °C et un tiers des décès évités (Iungman et al., 2023 ✓). L'effet s'accentue au-delà de 40 % (Ziter et al., 2019 ✓).

**Robots.** Productivité en hausse, salaires des moins qualifiés freinés et emplois déplacés (Acemoglu et Restrepo, 2020 ✓). Le joueur choisit de laisser faire, de former ou de taxer.

**Mer commune.** Cinq flottes, une seule ressource. Sans entente, chacun pêche trop (Levhari et Mirman, 1980 ✓). Le pacte tient tant que les relations sont bonnes.

**Ségrégation et ascenseur social.** L'indice compare la répartition des ménages modestes et aisés par quartier. Le lien entre revenus des parents et des enfants monte avec les inégalités (Corak, 2013 ✓) et avec la ségrégation, dans l'esprit de Chetty et Hendren ✓.

**Circulation.** Une route neuve se remplit : la circulation suit presque un pour un les voies construites (Duranton et Turner, 2011 ✓). Le jeu retient une élasticité de 0,7. Le péage urbain réduit le trafic d'au plus 22 %. L'opinion lui est d'abord hostile, puis se retourne, comme à Stockholm (Eliasson, 2009 ✓).

**Fraude.** Les revenus déclarés par un tiers échappent peu à l'impôt, les autres davantage (Kleven et al., 2011 ✓).

## 11. Progression

**Paliers.** Dix-huit paliers de population ouvrent le jeu peu à peu, à partir des seuls chemins et maisons. Celui des jardins demande aussi une mairie. À ces dix-huit s'ajoutent les âges : l'âge 3 ouvre le Conseil, les filières et les grands projets. Tant qu'une fonction est fermée, son mécanisme dort : pas de panne d'électricité avant 160 habitants, pas d'imprévu avant 225, pas de manifestation avant 500. Rien n'est donc subi sans levier pour y répondre.

**Âges.** Le Bourg, La Ville, La Cité, La Métropole, puis l'âge de l'héritage. Chacun demande une partie de ses objectifs (3 sur 5, 4 sur 6, 5 sur 7, 5 sur 7), ouvre des panneaux et des réglages, et propose une vocation définitive avec son prix.

**Filières.** Une cité se diversifie vers ce qui ressemble à ce qu'elle sait déjà faire (Hidalgo, Klinger, Barabási et Hausmann, 2007 ✓). La carte des métiers et ses proximités sont inventées pour le jeu.

**Laboratoire.** Le Cabinet calcule avec ce qu'il croit. À la fondation, chaque cité tire ses vraies valeurs dans la fourchette des études. Une expérience donne une mesure bruitée et la croyance se met à jour (règle de Bayes). Un an après chaque réforme, un bilan compare la prévision à l'effet réel.

| Valeur inconnue | Moyenne | Écart-type | Référence |
|---|---|---|---|
| Réaction des revenus à l'impôt | 0,20 | 0,09 | Saez, Slemrod et Giertz (2012), fourchette non relue |
| Attrait du travail face aux aides | 0,10 | 0,05 | Baily (1978), Chetty (2006), de mémoire |
| Pouvoir des employeurs | 0,10 | 0,045 | Manning (2003), Sokolova et Sorensen (2021) |
| Fuite du capital | 0,35 | 0,16 | De Mooij et Ederveen (2003), réduite pour le jeu |
| Sensibilité des visiteurs aux prix | 1,5 | 0,35 | Peng et al. (2015), valeurs non recoupées |
| Rendement des équipements | 0,12 | 0,035 | Bom et Ligthart (2014) ✓ |

**Grands projets.** Dépassements moyens par type : rail 45 %, ponts et tunnels 34 %, routes 20 % (Flyvbjerg ✓). Une étude de projets comparables et un audit réduisent la surprise. Le joueur choisit le marché, la provision, puis comment réagir au dépassement.

**Promesses.** Tenue : +2,5 de confiance. Rompue : −5. Les bilans pèsent au scrutin. Thomson et al. (2017) montrent que les promesses de campagne sont plus souvent tenues qu'on ne le croit ✓.

## 12. Agenda, discours, écarts de conduite

**Agenda.** Trois créneaux de quatre heures. Une décision se règle tout de suite si la mairie est libre, sinon au prochain créneau. Construire et planter ne coûtent pas de temps. Les parapheurs prennent de zéro à huit demi-journées par semaine selon l'âge et le niveau. Les adjoints reprennent une part du travail, moins bien.

L'énergie va de 0 à 100. Tous ces chiffres sont des réglages de jeu.

| | Effet |
|---|---|
| Heure de jour | −1,35 |
| Heure du soir | −2,2 |
| Heure de parapheurs | −1,05 |
| Jour chômé travaillé | coût × 1,7 |
| Nuit | +8,2 |
| Jour chômé vraiment libre | +14 |
| Sous 10 | malaise, deux jours d'arrêt |

**Discours.** Dix-neuf cérémonies, sans compter les négociations. Un discours a cinq temps, puis des questions. L'effet d'une phrase dépend de la situation : vanter ses résultats quand le chômage est fort se paie. L'effet total sur un groupe est plafonné à ±2,8 points et disparaît en trois ou quatre mois. Les travaux sur la parole politique trouvent des effets faibles et brefs (Edwards, 2003 ✓). Antonakis et al. (2022 ✓) trouvent des effets du style charismatique dans des expériences. Ce qui dure, ce sont les promesses et les mensonges.

**Mentir ou enjoliver.** Le joueur voit le vrai chiffre avant de choisir. Être cru dépend du crédit de la mairie, de l'humeur et de ce que la personne vit elle-même. Ensuite, chaque mois, le risque d'être découvert vaut 7,2 % pour un mensonge et 2,1 % pour un embellissement, davantage si la presse était là. Si la réalité rejoint le chiffre annoncé, le risque disparaît. Barrera et al. (2020 ✓) et Nyhan et al. (2019 ✓) montrent que la correction rétablit les faits sans beaucoup changer le vote. Les coefficients restent des réglages.

**Se soulager dehors, frapper.** Sans témoin, se soulager n'a pas d'effet. Un coup laisse toujours une plainte. Les suites sont la presse, une interpellation, une plainte à traiter, la loyauté du Conseil et la campagne. Basinger (2013 ✓) montre que les scandales pèsent sur la réélection. Les points retenus ici sont des réglages. Le jeu ne permet pas de frapper un enfant.

## 13. Rythme mesuré

Seize parties simulées de douze ans, quatre par niveau, depuis la terre vide, avec une mairie automatique qui construit selon la demande, vote des lois, négocie et honore ses rendez-vous. Année médiane d'arrivée à chaque âge :

| | Promenade | Équilibre | Exigeant | Impitoyable |
|---|---|---|---|---|
| La Ville | 3,3 | 3,9 | 4,1 | 4,2 |
| La Cité | 4,8 | 5,2 | 6,0 | 5,5 |
| La Métropole | 9,0 | 9,7 | 10,3 | 10,1 |
| Habitants à l'an 12 | 3 600 à 5 200 | 3 000 à 5 000 | 3 300 à 5 300 | 3 100 à 5 000 |
| Négociations et conférences | 13 à 15 | 13 à 14 | 14 | 13 à 14 |

Mois médian d'ouverture des paliers, tous niveaux réunis : jardins 0,5, voisines 0,8, école 1,0, courrier 2,9, eau 5,3, comptes 7,3, commerces 9,6, santé 13, loisirs 18, prêts 22, bureaux 23, transports 27, cantons 36, fêtes 41, laboratoire 47, Conseil 52, filières 53, grands projets 56. Pendant la fondation, en réservant des terrains à mesure, les champs s'ouvrent au bout d'un demi-jour, les ateliers vers le jour 2 et la mairie vers le jour 5. En temps réel, à la vitesse normale, le premier palier arrive environ une minute après la première maison.

Les seize parties ont atteint La Métropole pendant ces douze ans, et aucune n'a été mise sous tutelle. Avec l'emprunt de fondation, les paliers du milieu arrivent plus tard qu'en version 6 : les transports au mois 27 au lieu de 20, par exemple. L'écart entre Exigeant et Impitoyable n'est pas significatif sur quatre parties.

**Pause pour lire.** Durée du bandeau : 1,8 seconde, plus un tiers de seconde par mot, entre 3 et 9 secondes. C'est un réglage de jeu. Sur cinq parties simulées de huit ans, cela fait quatre à cinq bandeaux par mois de jeu, douze au plus.

**Terrains réservés (réglage de jeu).** Une case prévue pour un usage refuse toute autre zone, rue, équipement ou plantation, qu'elle soit bâtie ou non. Il faut d'abord la libérer : rien à payer si elle est vide, 5 kƒ si elle est bâtie. La mairie automatique libère ainsi une vingtaine de cases en douze ans, surtout pour prolonger ses rues. Si elle ne démolit rien pour prolonger ses rues, la cité s'enferme : 360 à 1 700 habitants à l'an 12 dans huit parties de la version 6. Le jeu donne donc un conseil lorsqu'il ne reste plus de place au bord des rues, même si quelques terrains réservés attendent encore (6 % au plus). L'écart entre niveaux est faible pour cette mairie, qui joue sans fatigue ni hésitation : une personne ira plus lentement, ou bien mieux.

## 14. Limites connues

- Un seul modèle de ménage par groupe : pas d'âge fin, de patrimoine hétérogène ni d'anticipations rationnelles.
- Pas de politique monétaire : la cité subit le taux de l'union.
- Les rivales sont décrites par quelques grandeurs, sans budget détaillé ni élections. Elles réagissent, mais ne planifient pas.
- Les élasticités des voisines viennent d'études sur des pays ou de grandes régions. Les appliquer à des cités de quelques milliers d'habitants est un choix de jeu.
- L'étude d'impact suppose la carte presque fixe à court terme et ne prévoit ni la rue ni les événements.
- Les baisses de services publics agissent surtout sur la satisfaction et l'attractivité. Leur effet sur la productivité est lent.
- Les coefficients de satisfaction, de confiance et de défaut sont des réglages de jeu, sans source empirique.
- Les données de manifestation sont françaises et ne couvrent que trois grands mouvements.

## 15. Vérifier soi-même

    node tests/econ.test.js
    node tests/systemes.test.js
    node tests/paliers.test.js
    node tests/voisins.test.js

La première suite contrôle 33 propriétés : concordance des PIB par la production et la dépense, équilibre des comptes, tous les curseurs à leurs extrêmes, signes attendus des réformes, courbe de Laffer, prêts, défaut, sauvegarde, calendrier, calcul au jour le jour, niveaux, rivales, dossiers.

La seconde en contrôle 59 : agenda sans chevauchement, échéances, fatigue, adjoints, sauvegarde en plein rendez-vous, même résultat à toutes les vitesses, dix-huit cérémonies, promesses, mensonges, mécanismes lents, prix des travaux, cagnotte, et quatre parties automatiques de douze ans.

La troisième en contrôle 84 : emprunt de fondation (partage, plafond, différé, mensualité, avance, délais, plan, sauvegarde), terre vide, premier palier en moins d'une journée, accord entre ce que dit le panneau « Qui s'installe, et pourquoi » et ce que fait le jeu, décompte de la pause pour lire, première maison, arrivée des familles, démolition et sauvegarde pendant la fondation, ordre des paliers, mécanismes endormis, organisation de la rencontre, anciennes parties, terrains réservés qui gardent leur usage.

La quatrième en contrôle 20 : croissance des voisines selon vos choix, chaque sujet et chaque réponse de négociation, engagements tenus, rompus ou dénoncés, vote à cinq sur sept, fréquence des invitations, sauvegarde.

## 16. Sources consultées en ligne

**Manifestations et grèves**

- [Mouvement social contre la réforme des retraites en France de 2023](https://fr.wikipedia.org/wiki/Mouvement_social_contre_la_r%C3%A9forme_des_retraites_en_France_de_2023) et celui de [2010](https://fr.wikipedia.org/wiki/Mouvement_social_contre_la_r%C3%A9forme_des_retraites_en_France_de_2010), comptages Intérieur et CGT
- Gilets jaunes : chiffres de l'Intérieur cités par Slate, Europe 1, Public Sénat et Hespress. Les actes sans chiffre retrouvé sont omis
- Journées de grève pour 1 000 salariés : Dares et Insee, 2015 à 2024
- [Fillieule, sur les manifestations en France](https://france.attac.org/IMG/pdf/fillieule-possibles.pdf) (cite Favre et Fillieule, 1994)

**Psychologie et foules**

- van Zomeren, Postmes et Spears (2008), méta-analyse SIMCA, Vrije Universiteit Amsterdam
- [Klandermans, étapes de la mobilisation](https://research.vu.nl/files/1843998/149794.pdf)
- [Epstein (2002), Modeling civil violence](https://pmc.ncbi.nlm.nih.gov/articles/PMC128592)
- [Moussaïd et al. (2010), marcher en groupe](https://pmc.ncbi.nlm.nih.gov/articles/PMC2839952)
- [Helbing et Johansson (2007), dynamique des foules denses](https://arxiv.org/pdf/physics/0701203v1)
- [Drury, Cocking et Reicher (2009), résumé de la BPS](https://digest.bps.org.uk/2009/08/26/emergencies-inspire-crowd-cooperation-not-panic/)

**Économie**

- [Arnott et Stiglitz (1979), rente foncière et dépense publique](https://econpapers.repec.org/RePEc:oup:qjecon:v:93:y:1979:i:4:p:471-500.), résumé
- [Équilibre réel des budgets locaux, fiche de la préfecture de l'Eure](https://www.eure.gouv.fr/contenu/telechargement/43189/278636/file/Fiche%206%20-%20L'%C3%A9quilibre%20r%C3%A9el.pdf)
- [Combes, Duranton et Gobillon, chapitre NBER](https://nber.org/system/files/chapters/c7978/c7978.pdf) et [Banque de France, WP 939](https://www.banque-france.fr/system/files/2024-01/WP939.pdf)
- [Bom et Ligthart (2014)](https://econpapers.repec.org/RePEc:bla:jecsur:v:28:y:2014:i:5:p:889-916)
- [Heathcote, Storesletten et Violante](https://www.nber.org/papers/w19899.pdf)
- [Saez, Slemrod et Giertz (2012)](https://nber.org/papers/w15012) : la fourchette d'élasticité n'a pas été relue dans le texte
- [Cruces et Trebesch (2013)](https://econpapers.repec.org/RePEc:aea:aejmac:v:5:y:2013:i:3:p:85-117)
- [Discussion de l'élasticité de Katz et Murphy, NBER 24069](https://www.nber.org/papers/w24069.pdf)
- [De Mooij et Ederveen, fiscalité et investissement étranger](https://www.cesifo.org/DocDL/cesifo_wp588.pdf)
- [Devereux, Lockwood et Redoano (2008), concurrence fiscale](https://econpapers.repec.org/RePEc:eee:pubeco:v:92:y:2008:i:5-6:p:1210-1235) et [version de travail](https://wrap.warwick.ac.uk/1548/)
- [Trefler (1993), protection et importations](https://ideas.repec.org/a/ucp/jpolec/v101y1993i1p138-60.html), résumé seulement
- [FMI, base sur le capital public](https://www.imf.org/external/np/fad/publicinvestment/data/info122216.pdf), taux d'usure
- [Drees, dépense de santé 2023](https://drees.solidarites-sante.gouv.fr/sites/default/files/2025-02/CNS24%20-%20Fiche%2020%20-%20La%20d%C3%A9pense%20courante%20de%20sant%C3%A9%20au%20sens%20international%20et%20son%20financement.pdf)
- [Jours fériés légaux, service-public](https://www.service-public.gouv.fr/particuliers/vosdroits/F2405)
- [Goolsbee et Syverson (2023), productivité du bâtiment](https://www.nber.org/papers/w30845)
- [Péréquation horizontale et FPIC, ministère des Collectivités locales](https://www.collectivites-locales.gouv.fr/gerer-les-finances-publiques-locales/execution-des-recettes-et-des-depenses-locales/recettes-locales/perequation/perequation-horizontale)
- [Kleven et al. (2011), fraude et déclaration par un tiers](https://www.nber.org/papers/w15769)
- [Acemoglu et Restrepo (2020), robots et emploi](https://www.nber.org/papers/w23285.pdf)
- [Hidalgo et al. (2007), espace des produits](https://arxiv.org/abs/0708.2090)
- [Corak (2013), inégalités et mobilité](https://docs.iza.org/dp7520.pdf) et [Chetty et Hendren](https://www.nber.org/papers/w23001)
- [Algan et Cahuc (2010), confiance et croissance](https://ideas.repec.org/p/hal/spmain/hal-03384693.html)
- [Sokolova et Sorensen (2021), monopsone](https://docs.iza.org/dp11966.pdf)

**Voisines et négociations** (résumés et notices)

- [Moreno et Trehan (1997)](https://ideas.repec.org/a/kap/jecgro/v2y1997i4p399-418.html) et [Ertur et Koch (2007)](https://econpapers.repec.org/RePEc:jae:japmet:v:22:y:2007:i:6:p:1033-1062), croissance entre voisins
- [Head et Mayer (2014), équations de gravité](https://www.cepii.fr/PDF_PUB/wp/2013/wp2013-27.pdf) : la valeur de l'élasticité n'a pas été relue dans le texte
- [Guiso, Sapienza et Zingales (2009), confiance et échanges](https://www.nber.org/papers/w11005)
- [Baier et Bergstrand (2007), effet des accords](https://ideas.repec.org/p/fip/fedawp/2005-03.html), version de travail
- [Redding et Venables (2004), accès aux marchés](https://eprints.lse.ac.uk/3714)
- [Keller (2002), diffusion des techniques](https://www.nber.org/papers/w7509)
- [Frankel et Rose (1998), échanges et conjoncture](https://www.nber.org/papers/w5700)
- [Blanchard et Katz (1992), évolutions régionales](https://www.brookings.edu/articles/regional-evolutions)
- [Finger et Kreinin (1979), ressemblance des exportations](https://www.econbiz.de/Record/a-measure-of-export-similarity-and-its-possible-uses-finger/10005393131), notice
- [Nitsch (2007), visites d'État](https://econpapers.repec.org/RePEc:bla:worlde:v:30:y:2007:i:12:p:1797-1816)
- [Barrett (1994), accords qui tiennent seuls](https://ideas.repec.org/a/oup/oxecpp/v46y1994i0p878-94.html)

**Ville, logement, environnement**

- [Duranton et Turner (2011), circulation induite](https://www.nber.org/papers/w15376.pdf)
- [Eliasson (2009), péage de Stockholm](https://econpapers.repec.org/RePEc:eee:transa:v:43:y:2009:i:3:p:240-250)
- [Flyvbjerg, dépassements des grands projets](https://arxiv.org/pdf/1303.7400)
- [Glaeser et Nathanson, dynamique des prix immobiliers](https://www.nber.org/papers/w21037) et [Jordà, Schularick et Taylor (2015), bulles à crédit](https://www.nber.org/papers/w21486)
- [Iungman et al. (2023), arbres et chaleur](https://researchonline.lshtm.ac.uk/4668939), [Ziter et al. (2019)](https://pmc.ncbi.nlm.nih.gov/articles/PMC6936521/), [Somanathan et al. (2021)](https://www.journals.uchicago.edu/doi/10.1086/713733)
- [Levhari et Mirman (1980), pêche partagée](https://econpapers.repec.org/RePEc:rje:bellje:v:11:y:1980:i:spring:p:322-334)
- [Eichenbaum, Rebelo et Trabandt (2021), épidémie et économie](https://www.nber.org/papers/w26882.pdf) et [Bargain et Aminjonov (2020), confiance et consignes](https://pmc.ncbi.nlm.nih.gov/articles/PMC7598751)

**Parole politique, promesses, scandales**

- [Edwards (2003), présenté par le Pew Research Center](https://www.pewresearch.org/short-reads/2013/09/10/can-presidential-speeches-change-minds-the-evidence-suggest-not/markdown)
- [Antonakis et al. (2022), charisme et effort](https://econpapers.repec.org/RePEc:inm:ormnsc:v:68:y:2022:i:9:p:6355-6381)
- [Thomson et al. (2017), promesses tenues](https://ideas.repec.org/a/wly/amposc/v61y2017i3p527-542.html)
- [Barrera et al. (2020), faits et contre-vérités](https://www.doi.org/10.1016/j.jpubeco.2019.104123) et [Nyhan et al. (2019)](https://link.springer.com/10.1007/s11109-019-09528-x)
- [Basinger (2013), scandales au Congrès](https://blogs.lse.ac.uk/usappblog/2013/09/25/congress-scandal)
