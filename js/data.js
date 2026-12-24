/* ============================================================================
   FLORIN — Données du jeu : tout ce qui s'équilibre sans toucher au code moteur
   Montants en kƒ (milliers de florins).
   ========================================================================== */
(function (root) {
'use strict';
const D = {};

/* ---------- Zones ------------------------------------------------------------ */
D.ZONES = [null,
  { id: 'R1', n: 'Maisons', c: [122, 200, 110], cost: 8, s: 'R', cap: [8, 14, 22], tip: "Maisons avec jardin. Peu dense, agréable, gourmande en terrain." },
  { id: 'R2', n: 'Immeubles', c: [64, 168, 104], cost: 18, s: 'R', cap: [45, 80, 130], tip: "Immeubles de ville à balcons fleuris. Bon compromis entre densité et qualité de vie." },
  { id: 'R3', n: 'Tours végétales', c: [30, 126, 88], cost: 40, s: 'R', cap: [160, 240, 360], pop: 3000, tip: "Très dense. Soulage le marché du logement, mais demande des services et des transports." },
  { id: 'C', n: 'Commerces', c: [86, 142, 236], cost: 14, s: 'commerce', cap: [700, 2000, 5500], tip: "Boutiques et cafés. Vivent de la consommation locale et des visiteurs." },
  { id: 'B', n: 'Bureaux', c: [148, 110, 226], cost: 24, s: 'bureaux', cap: [900, 3800, 13000], tip: "Services aux entreprises et tech. Cherchent des diplômés et profitent de l'agglomération." },
  { id: 'I', n: 'Industrie', c: [238, 178, 66], cost: 12, s: 'indus', cap: [1100, 2600, 6000], tip: "Emplois peu qualifiés, exportations… et pollution. À éloigner des logements." },
  { id: 'A', n: 'Agriculture', c: [206, 196, 88], cost: 5, s: 'agri', cap: [220, 420, 700], tip: "Champs de blé, de lavande et de tulipes. Peu coûteux et photogénique." },
  { id: 'T', n: 'Hôtellerie', c: [246, 126, 160], cost: 20, s: 'tourisme', cap: [700, 2600, 7500], tip: "Pensions, hôtels et palaces. À placer près des plages, des jardins et des monuments." }
];
D.ROADS = [null,
  { id: 'rue', n: 'Rue', cost: 10, up: .25, cap: 1, tip: "Relie les parcelles. Un bâtiment doit se trouver à deux cases au plus d'une rue. Traverse les cours d'eau en formant un pont." },
  { id: 'avenue', n: 'Avenue fleurie', cost: 30, up: .7, cap: 2.4, am: .10, tip: "Terre-plein planté, trafic plus fluide, valeur foncière en hausse." },
  { id: 'pieton', n: 'Rue piétonne', cost: 22, up: .4, cap: .4, am: .16, tip: "Pavés et bacs à fleurs. Idéale entre commerces et cafés." }
];

/* ---------- Équipements -------------------------------------------------------- */
// jobs : emplois publics par qualification ; op : fonctionnement mensuel ; cap : habitants desservis ; r : rayon
D.B = {
  mairie:     { n: 'Hôtel de ville', cat: 'x', w: 2, d: 2, cost: 300, jobs: [2, 3, 2], op: 5, uniq: 1, am: .2, tip: "Le cœur de votre administration." },
  creche:     { n: 'Crèche', cat: 'edu', w: 1, d: 1, cost: 420, jobs: [2, 2, 0], op: 5, svc: 'edu', cap: 500, r: 6, k: .5, creche: 1, tip: "Aide les parents à travailler : augmente la participation au marché du travail." },
  ecole:      { n: 'École', cat: 'edu', w: 2, d: 1, cost: 800, jobs: [1, 5, 1], op: 8, svc: 'edu', cap: 1100, r: 10, k: .9, tip: "Forme les actifs de demain. L'effet sur la productivité est lent mais durable." },
  biblio:     { n: 'Bibliothèque', cat: 'edu', w: 1, d: 1, cost: 900, jobs: [1, 2, 0], op: 4, svc: 'culture', cap: 3000, r: 9, k: .5, att: 3, tip: "Culture de proximité." },
  universite: { n: 'Université', cat: 'edu', w: 3, d: 3, cost: 11000, jobs: [15, 35, 55], op: 110, svc: 'edu', cap: 9000, r: 22, k: .8, univ: 1, att: 8, pop: 2500, tip: "Produit des diplômés et diffuse les innovations. Moteur de croissance endogène." },
  recherche:  { n: 'Centre de recherche', cat: 'edu', w: 2, d: 2, cost: 9500, jobs: [5, 20, 40], op: 80, univ: .6, know: .004, pop: 4000, tip: "Recherche publique : profite à tous les secteurs." },

  dispensaire:{ n: 'Dispensaire', cat: 'sante', w: 1, d: 1, cost: 900, jobs: [1, 3, 2], op: 8, svc: 'sante', cap: 1200, r: 9, k: .8, tip: "Soins de proximité." },
  hopital:    { n: 'Hôpital', cat: 'sante', w: 2, d: 2, cost: 8500, jobs: [30, 60, 35], op: 130, svc: 'sante', cap: 11000, r: 24, k: 1, pop: 2000, tip: "Allonge l'espérance de vie et soutient la productivité." },
  ehpad:      { n: 'Résidence des aînés', cat: 'sante', w: 1, d: 1, cost: 1300, jobs: [5, 5, 1], op: 10, svc: 'sante', cap: 900, r: 8, k: .4, sen: 1, tip: "Très appréciée des retraités." },
  police:     { n: 'Commissariat', cat: 'sante', w: 1, d: 1, cost: 800, jobs: [3, 3, 0], op: 6, svc: 'secu', cap: 1800, r: 11, k: .8, tip: "Réduit la délinquance." },
  pompiers:   { n: 'Caserne de pompiers', cat: 'sante', w: 1, d: 1, cost: 900, jobs: [4, 2, 0], op: 6, svc: 'secu', cap: 2400, r: 12, k: .6, tip: "Limite les sinistres." },

  parc:       { n: 'Petit parc', cat: 'vert', w: 1, d: 1, cost: 220, jobs: [1, 0, 0], op: 1.5, svc: 'vert', cap: 600, r: 5, k: .55, am: .22, att: 1, tip: "Arbres, bancs et parterres." },
  place:      { n: 'Place à la fontaine', cat: 'vert', w: 1, d: 1, cost: 320, jobs: [0, 0, 0], op: 1.5, svc: 'vert', cap: 500, r: 4, k: .4, am: .24, att: 2, tip: "Le lieu où l'on se retrouve." },
  jardin:     { n: 'Jardin à la française', cat: 'vert', w: 2, d: 2, cost: 950, jobs: [3, 1, 0], op: 7, svc: 'vert', cap: 3000, r: 9, k: .8, am: .35, att: 10, tip: "Neuf parterres autour d'une fontaine. Habitants et visiteurs l'adorent." },
  serre:      { n: 'Serre botanique', cat: 'vert', w: 2, d: 2, cost: 4200, jobs: [5, 5, 4], op: 24, svc: 'culture', cap: 7000, r: 12, k: .5, am: .3, att: 34, pop: 900, uniq: 1, tip: "Collection de fleurs rares sous verrière." },
  ferme:      { n: 'Ferme pédagogique', cat: 'vert', w: 2, d: 2, cost: 850, jobs: [3, 2, 0], op: 5, svc: 'vert', cap: 1800, r: 7, k: .4, am: .15, att: 5, tip: "Moutons, grange et prairie fleurie." },

  marche:     { n: 'Marché couvert', cat: 'cult', w: 1, d: 1, cost: 420, jobs: [2, 0, 0], op: 2, svc: 'culture', cap: 900, r: 6, k: .3, am: .16, att: 3, tip: "Produits locaux, ambiance garantie." },
  musee:      { n: 'Musée des beaux-arts', cat: 'cult', w: 2, d: 2, cost: 5600, jobs: [10, 12, 8], op: 40, svc: 'culture', cap: 14000, r: 18, k: .8, am: .2, att: 42, pop: 1500, tip: "Rayonnement culturel et touristique." },
  theatre:    { n: 'Opéra', cat: 'cult', w: 2, d: 2, cost: 7000, jobs: [12, 18, 10], op: 60, svc: 'culture', cap: 15000, r: 20, k: .9, am: .2, att: 40, pop: 3000, uniq: 1, tip: "Attire cadres et visiteurs, coûte cher à faire vivre." },
  stade:      { n: 'Stade', cat: 'cult', w: 3, d: 2, cost: 6800, jobs: [14, 8, 2], op: 35, svc: 'culture', cap: 16000, r: 20, k: .6, am: .05, att: 24, pop: 3500, tip: "Ferveur populaire les soirs de match." },
  phare:      { n: 'Phare', cat: 'cult', w: 1, d: 1, cost: 1500, jobs: [1, 1, 0], op: 3, am: .15, att: 14, coast: 1, uniq: 1, tip: "À construire au bord de l'eau." },
  roue:       { n: 'Grande roue', cat: 'cult', w: 2, d: 2, cost: 4600, jobs: [8, 2, 0], op: 16, am: .1, att: 38, pop: 1200, uniq: 1, tip: "Vue imprenable sur l'archipel." },
  tour:       { n: 'Tour Florale', cat: 'cult', w: 2, d: 2, cost: 26000, jobs: [20, 15, 8], op: 90, am: .5, att: 130, pop: 8000, uniq: 1, tip: "Sept étages de jardins suspendus. La merveille de l'archipel." },

  eolienne:   { n: 'Éolienne', cat: 'res', w: 1, d: 1, cost: 600, jobs: [0, 0, 0], op: 2, en: 900, tip: "Énergie propre pour environ 900 habitants." },
  solaire:    { n: 'Champ solaire', cat: 'res', w: 2, d: 2, cost: 1900, jobs: [0, 1, 0], op: 3, en: 2600, tip: "Énergie propre pour environ 2 600 habitants." },
  charbon:    { n: 'Centrale à charbon', cat: 'res', w: 2, d: 2, cost: 2600, jobs: [15, 8, 2], op: 45, en: 11000, dirty: 60, pol: .8, am: -.5, tip: "Bon marché et puissante, mais très polluante." },
  chateaudeau:{ n: "Château d'eau", cat: 'res', w: 1, d: 1, cost: 450, jobs: [0, 1, 0], op: 2, wa: 1800, tip: "Eau potable pour environ 1 800 habitants." },
  epuration:  { n: "Station d'épuration", cat: 'res', w: 1, d: 1, cost: 1500, jobs: [2, 2, 1], op: 8, wa: 3500, clean: 12, tip: "Eau pour 3 500 habitants et moins de pollution." },

  tram:       { n: 'Station de tramway', cat: 'trans', w: 1, d: 1, cost: 700, jobs: [2, 1, 0], op: 5, svc: 'transport', cap: 2200, r: 8, k: .7, tip: "Réduit trafic, pollution et temps de trajet." },
  gare:       { n: 'Gare maritime et ferroviaire', cat: 'trans', w: 3, d: 2, cost: 7200, jobs: [15, 12, 3], op: 40, svc: 'transport', cap: 14000, r: 14, k: .6, acc: .30, att: 6, pop: 1500, uniq: 1, tip: "Relie la cité à ses voisines : commerce et tourisme moins coûteux." },
  port:       { n: 'Port de commerce', cat: 'trans', w: 2, d: 2, cost: 4800, jobs: [18, 8, 2], op: 26, acc: .40, coast: 1, am: -.1, pop: 600, tip: "Fait baisser les coûts de transport des marchandises." },
  aeroport:   { n: 'Aéroport', cat: 'trans', w: 5, d: 3, cost: 28000, jobs: [40, 35, 15], op: 140, acc: .70, att: 30, am: -.4, pol: .3, dirty: 18, pop: 7000, uniq: 1, tip: "Ouvre la cité au monde. Bruyant et émetteur." },
  bourse:     { n: 'Bourse du commerce', cat: 'trans', w: 2, d: 2, cost: 8000, jobs: [5, 15, 25], op: 45, att: 8, mods: { tfp_bureaux: .03, tfp_commerce: .015 }, pop: 5000, uniq: 1, tip: "Concentre finance et négoce. +3 % de productivité dans les bureaux." }
};
D.CATS = [['route', 'Voirie'], ['zone', 'Zones'], ['x', 'Mairie'], ['edu', 'Savoir'], ['sante', 'Santé & sécurité'], ['vert', 'Jardins'], ['cult', 'Culture & loisirs'], ['trans', 'Transports'], ['res', 'Énergie & eau']];

/* ---------- Cantons ---------------------------------------------------------------- */
D.CANTONS = [
  { n: 'Vieux-Port', x: 32, z: 41, c: [232, 72, 92] }, { n: 'Les Tilleuls', x: 20, z: 34, c: [90, 176, 96] },
  { n: 'Belle-Rive', x: 44, z: 36, c: [76, 123, 224] }, { n: 'Montfleuri', x: 32, z: 25, c: [244, 183, 63] },
  { n: 'La Corniche', x: 47, z: 49, c: [255, 127, 176] }, { n: 'Clairbois', x: 17, z: 20, c: [47, 142, 120] },
  { n: 'Les Glycines', x: 49, z: 22, c: [150, 110, 226] }, { n: 'Les Roselières', x: 18, z: 49, c: [255, 154, 77] }
];

D.ANNEX = [{ pop: 600, cost: 1500 }, { pop: 1100, cost: 3500 }, { pop: 1900, cost: 6500 }, { pop: 3200, cost: 11000 }, { pop: 5000, cost: 17000 }, { pop: 7500, cost: 25000 }, { pop: 11000, cost: 36000 }];

/* ---------- Partis -------------------------------------------------------------------
   e : marché (+) / redistribution (−) ; g : écologie ; o : ouverture (+) / protection (−)  */
D.PARTIES = {
  coquelicot: { n: 'Les Coquelicots', d: 'Justice sociale et services publics', c: '#e8485c', e: -.85, g: .25, o: .1 },
  bleuet:     { n: 'Les Bleuets', d: 'Entreprise, ordre et comptes tenus', c: '#4c7be0', e: .85, g: -.25, o: .45 },
  tournesol:  { n: 'Les Tournesols', d: 'Centre pragmatique et ouvert', c: '#e9a820', e: .2, g: .25, o: .6 },
  canopee:    { n: 'La Canopée', d: 'Écologie et sobriété', c: '#3fa66b', e: -.35, g: 1, o: .1 },
  chardon:    { n: 'Les Chardons', d: 'Protection du local et des traditions', c: '#8a6ad0', e: -.1, g: -.1, o: -.95 }
};
D.FIRST = ['Agathe', 'Basile', 'Céleste', 'Darius', 'Éloïse', 'Fanny', 'Gaspard', 'Hortense', 'Ismaël', 'Jasmine', 'Kenza', 'Léandre', 'Mahaut', 'Noé', 'Ondine', 'Prosper', 'Quitterie', 'Rosalie', 'Samir', 'Théodora', 'Ulysse', 'Violette', 'Wassim', 'Yara', 'Zélie', 'Anatole', 'Capucine', 'Félicien', 'Iris', 'Marius', 'Solène', 'Corentin', 'Maïwenn', 'Aïcha', 'Lucien', 'Léonie', 'Sybille', 'Omar', 'Hippolyte', 'Bastien'];
D.FEMS = new Set(['Agathe', 'Céleste', 'Éloïse', 'Fanny', 'Hortense', 'Jasmine', 'Kenza', 'Mahaut', 'Ondine', 'Quitterie', 'Rosalie', 'Théodora', 'Violette', 'Yara', 'Zélie', 'Capucine', 'Iris', 'Solène', 'Maïwenn', 'Aïcha', 'Léonie', 'Sybille']);
D.LAST = ['Pétrin', 'Lafleur', 'Boisjoli', 'Corolle', 'Dubosquet', 'Églantier', 'Florent', 'Garance', 'Houblon', 'Jonquille', 'Lierre', 'Marjolaine', 'Noisetier', 'Orme', 'Pivoine', 'Racine', 'Sauge', 'Tilleul', 'Verger', 'Aubépine', 'Brugnon', 'Cerisier', 'Delavigne', 'Fougère', 'Genêt'];
D.TRAITS = [
  { id: 'loyal', n: 'Loyauté tenace', d: 'Suit souvent la mairie', loy: 14 }, { id: 'frondeur', n: 'Esprit frondeur', d: 'Vote volontiers contre vous', loy: -12 },
  { id: 'bati', n: 'Fibre bâtisseuse', d: 'Réclame des équipements', deal: .25 }, { id: 'econome', n: 'Goût des comptes justes', d: 'Déteste les lois coûteuses', cost: .5 },
  { id: 'clocher', n: 'Esprit de clocher', d: "Ne jure que par son canton", local: 1.6 }, { id: 'idea', n: 'Convictions fermes', d: 'Vote selon ses idées avant tout', ideo: 1.5 }
];

/* ---------- Lois municipales (votées par le Conseil) ----------------------------------- */
// m : effets sur le modèle ; cost : kƒ/mois pour 1 000 habitants
D.LAWS = {
  velo:     { n: 'Plan vélo', cat: 'Cadre de vie', d: "Pistes cyclables et stationnements. Moins de trafic, air plus pur.", v: { g: .7, e: -.1 }, m: { velo: 1, amen: .025 }, cost: 3 },
  zfe:      { n: 'Zone à faibles émissions', cat: 'Cadre de vie', d: "Interdit les véhicules les plus polluants. Contesté par les ménages modestes.", v: { g: .9, e: -.2 }, m: { abat: .04, velo: .6, sat0: -3, satB: -3 }, cost: 1 },
  fleurs:   { n: 'Mille fleurs', cat: 'Cadre de vie', d: "Fleurissement de toutes les rues et concours de balcons.", v: { g: .5 }, m: { tour: .07, amen: .05, sat: 1 }, cost: 5, bloom: 1 },
  pub:      { n: 'Ville sans publicité', cat: 'Cadre de vie', d: "Retrait des panneaux d'affichage.", v: { g: .5, e: -.4 }, m: { amen: .03, tfp_commerce: -.008 }, cost: 0 },
  ceinture: { n: 'Ceinture verte', cat: 'Cadre de vie', d: "Protège les espaces naturels. Freine la construction, fait monter les prix.", v: { g: .8, e: -.2 }, m: { housing: -.07, amen: .07 }, cost: 1 },
  nuits:    { n: 'Nuits festives', cat: 'Cadre de vie', d: "Terrasses ouvertes tard. Les visiteurs apprécient, les aînés beaucoup moins.", v: { e: .3, o: .3 }, m: { tour: .06, tfp_tourisme: .01, sat0: 1.5, sat3: -5 }, cost: 1 },

  dimanche: { n: 'Commerces ouverts le dimanche', cat: 'Économie', d: "Plus d'activité, moins de repos commun.", v: { e: .6 }, m: { tfp_commerce: .015, tour: .03, sat0: -2.5 }, cost: 0 },
  guichet:  { n: 'Guichet unique des entreprises', cat: 'Économie', d: "Démarches simplifiées pour créer et transmettre.", v: { e: .55, o: .1 }, m: { satB: 6, tfp: .006 }, cost: 2 },
  franche:  { n: 'Zones franches', cat: 'Économie', d: "Allègements ciblés pour attirer les capitaux.", v: { e: .85, g: -.2 }, m: { inv_bureaux: .04, inv_indus: .04 }, cost: 8 },
  permis:   { n: 'Permis de construire express', cat: 'Économie', d: "Délais divisés par trois. L'offre de logements accélère.", v: { e: .6, g: -.4 }, m: { housing: .10 }, cost: 1 },
  local:    { n: 'Commande publique locale', cat: 'Économie', d: "Réserve les marchés publics aux entreprises de la cité. Les voisins protestent.", v: { o: -.85, e: -.2 }, m: { home: .03, tfp: -.004 }, cost: 3, rel: -.10 },
  interess: { n: 'Intéressement des salariés', cat: 'Économie', d: "Partage d'une partie des bénéfices avec les équipes.", v: { e: -.15 }, m: { tfp: .005, sat0: 2, sat1: 2, satB: -3 }, cost: 0 },
  regle:    { n: "Règle d'or budgétaire", cat: 'Économie', d: "Engagement d'équilibre. Rassure les prêteurs, mais tout déficit supérieur à 3 % du PIB coûte en popularité.", v: { e: .6 }, m: {}, cost: 0, gold: 1 },

  cantine:  { n: 'Cantines gratuites', cat: 'Social', d: "Un repas complet pour chaque élève.", v: { e: -.55, g: .1 }, m: { sat0: 3.5, sat1: 1, natal: .02 }, cost: 9 },
  creches:  { n: 'Droit à la garde', cat: 'Social', d: "Une place d'accueil pour chaque enfant : les parents travaillent davantage.", v: { e: -.45 }, m: { part: .014, natal: .05, sat1: 2 }, cost: 11 },
  formation:{ n: 'Compte formation', cat: 'Social', d: "Finance la reconversion. Fait baisser le chômage d'équilibre.", v: { e: -.1 }, m: { form: .9, unat: -.005 }, cost: 8 },
  transp:   { n: 'Transports gratuits', cat: 'Social', d: "Tramways gratuits pour tous.", v: { e: -.5, g: .6 }, m: { velo: .5, sat0: 2.5 }, cost: 12, trans: .12 },
  prevent:  { n: 'Prévention santé', cat: 'Social', d: "Dépistages et vaccination de proximité.", v: { e: -.25 }, m: { tfp: .004, sat3: 4 }, cost: 6 },
  branche:  { n: 'Négociation de branche', cat: 'Social', d: "Les salaires se négocient par secteur : plus de stabilité, un peu moins de souplesse.", v: { e: -.6 }, m: { sat0: 3, sat1: 2, unat: .004, satB: -4 }, cost: 0 },
  isolation:{ n: 'Rénovation thermique', cat: 'Social', d: "Isole les logements anciens et réduit les factures.", v: { g: .7, e: -.2 }, m: { abat: .03, sat: 1 }, cost: 9, energy: -.08 },

  talents:  { n: 'Visa talents', cat: 'Ouverture', d: "Attire chercheurs et entrepreneurs de l'archipel.", v: { o: .8, e: .3 }, m: { mig: .10, know: .003, sat0: -1 }, cost: 2 },
  echanges: { n: 'Échanges scolaires', cat: 'Ouverture', d: "Chaque élève part un trimestre dans une cité voisine.", v: { o: .7 }, m: { access: .03, know: .001 }, cost: 4, rel: .08 },
  meubles:  { n: 'Meublés touristiques encadrés', cat: 'Ouverture', d: "Rend des logements aux habitants, au détriment des visiteurs.", v: { o: -.35, e: -.45 }, m: { tour: -.09, sat0: 2, sat1: 2, housing: .02 }, cost: 0 },
  festival: { n: 'Festival des fleurs', cat: 'Ouverture', d: "Grande parade annuelle : chars fleuris, musique et visiteurs.", v: { o: .4, g: .2 }, m: { tour: .11, sat: 1 }, cost: 6 },
  particip: { n: 'Budget participatif', cat: 'Institutions', d: "Les habitants choisissent une partie des projets.", v: { e: -.3, g: .2 }, m: { sat: 2 }, cost: 5 },
  video:    { n: 'Vidéoprotection', cat: 'Institutions', d: "Caméras dans les lieux publics. Moins de délinquance, débat sur les libertés.", v: { e: .3, o: -.3 }, m: { crime: -.06, sat2: -1 }, cost: 3 }
};

/* ---------- Lois cantonales (portées par les représentants) ------------------------------- */
D.CLAWS = {
  zone30:    { n: 'Zone 30', d: "Rues apaisées.", v: { g: .5 }, am: .05, po: -.08 },
  facades:   { n: 'Façades fleuries', d: "Balcons et pieds d'immeubles plantés.", v: { g: .4 }, am: .09, cost: 1, att: 3 },
  nocturne:  { n: 'Marché nocturne', d: "Stands et musique chaque vendredi.", v: { o: .4, e: .3 }, am: -.01, att: 6, sat: 1 },
  hauteur:   { n: 'Hauteur limitée', d: "Aucun bâtiment de niveau 3 dans le canton.", v: { g: .3, o: -.4 }, am: .06, cap: 2 },
  silence:   { n: 'Silence après 22 h', d: "Les nuits redeviennent calmes.", v: { o: -.5 }, am: .03, sat: 1, att: -3 },
  partages:  { n: 'Jardins partagés', d: "Potagers collectifs entre voisins.", v: { g: .6, e: -.3 }, am: .07, cost: 1 },
  artisan:   { n: 'Pôle artisanal', d: "Loyers réduits pour les ateliers.", v: { e: -.2, o: -.3 }, m: { tfp_indus: .010 }, cost: 2 },
  etudiant:  { n: 'Quartier étudiant', d: "Résidences et cafés à prix doux.", v: { e: -.3, o: .4 }, m: { know: .001 }, sat: 1, cost: 2 },
  toits:     { n: 'Toits végétalisés', d: "Obligatoires sur toute construction neuve.", v: { g: .9 }, am: .06, po: -.10, m: { housing: -.02 } },
  terrasses: { n: 'Terrasses élargies', d: "Cafés et restaurants gagnent sur la chaussée.", v: { e: .5, o: .2 }, att: 5, m: { tfp_commerce: .004 } },
  veille:    { n: 'Voisins vigilants', d: "Entraide et surveillance de quartier.", v: { o: -.5, e: .2 }, crime: -.02, sat: 1 },
  fete:      { n: 'Fête du canton', d: "Trois jours de bal et de lampions.", v: { o: .1 }, sat: 2, att: 3, cost: 1 }
};

/* ---------- Cités voisines -------------------------------------------------------------------- */
D.CITIES = {
  metro: { n: 'Métropolia', leader: 'Octavie Grandval', role: 'Chancelière', c: '#6a6f9f', x: .50, y: .16, open: .4, fierce: .6, d: "Capitale de l'archipel. Vaste marché de consommateurs et de services." },
  azur:  { n: 'Port-Azur', leader: 'Milo Santerre', role: 'Doge', c: '#3f9fd0', x: .80, y: .40, open: .85, fierce: .3, d: "Cité marchande à la fiscalité légère. Finance volontiers les autres." },
  ferru: { n: 'Ferrugine', leader: 'Brunehilde Lafonte', role: 'Intendante', c: '#c06a4a', x: .16, y: .34, open: .25, fierce: .85, d: "Hauts-fourneaux et aciéries. Défend âprement son industrie." },
  valdo: { n: 'Valdoré', leader: 'Honorin Desblés', role: 'Bailli', c: '#c9a23a', x: .20, y: .72, open: .3, fierce: .5, d: "Vignes et blés à perte de vue. Conservatrice et généreuse." },
  silic: { n: 'Silicis', leader: 'Nour Vectorielle', role: 'Présidente', c: '#4fb0a0', x: .84, y: .74, open: .75, fierce: .4, d: "Laboratoires et start-up. Cherche des talents et des partenaires." },
  rose:  { n: 'Roseraie-les-Bains', leader: 'Florimond Desrosiers', role: 'Maire', c: '#e07aa0', x: .52, y: .86, open: .55, fierce: .45, d: "Station balnéaire rivale. Ses jardins sont célèbres… comme les vôtres, bientôt." }
};

/* ---------- Niveaux de difficulté -----------------------------------------------------------------
   Les équations sont les mêmes à tous les niveaux. Changent : l'apport et l'emprunt de fondation (pret.js),
   l'ampleur des chocs, l'agressivité des rivales, la dotation et la méfiance des prêteurs.        */
D.DIFF = {
  promenade:   { n: 'Promenade', d: 'Un bon apport, un emprunt bon marché et du temps pour le rendre. Rivales peu entreprenantes. Pour découvrir.', cash: 700, pret: { cap: 2400, taux: .045, gr: 4, dur: 10 }, bourg: [4200, 0], vol: .6, agr: .5, dot: 1.6, cred: 0 },
  equilibre:   { n: 'Équilibre', d: 'Un petit apport et un emprunt à rendre en un an environ. Une gestion attentive suffit à prospérer.', cash: 450, pret: { cap: 2400, taux: .065, gr: 3, dur: 10 }, bourg: [3200, 0], vol: .85, agr: .8, dot: 1.2, cred: 0 },
  exigeant:    { n: 'Exigeant', d: 'Peu d\'argent, un emprunt plus cher, des rivales actives, de vraies récessions. Chaque choix coûte.', cash: 350, pret: { cap: 2400, taux: .08, gr: 3, dur: 10 }, bourg: [2400, .15], vol: 1.15, agr: 1.1, dot: 1, cred: .002 },
  impitoyable: { n: 'Impitoyable', d: 'Presque rien en caisse, une ligne de crédit étroite et chère, des prêteurs méfiants, des rivales offensives.', cash: 260, pret: { cap: 2000, taux: .11, gr: 3, dur: 10 }, bourg: [1700, .40], vol: 1.6, agr: 1.6, dot: .6, cred: .008 }
};

/* ---------- Événements ---------------------------------------------------------------------------
   c : condition ; w : poids ; ch : choix. A = interface du jeu (voir city.js, City.api)             */
D.EVENTS = [
  { id: 'secheresse', n: 'Sécheresse', ic: 'soleil', c: S => S.season === 1, w: 1, t: "Il n'a pas plu depuis six semaines. Les champs jaunissent et les jardiniers comptent leurs arrosoirs.", ch: [
    { t: 'Irriguer les cultures', d: '−300 kƒ, récolte sauvée', f: A => A.cash(-300) }, { t: "Restreindre l'arrosage", d: 'Récolte réduite 6 mois, fleurs en souffrance', f: A => { A.mod('Sécheresse', { tfp_agri: -.12, amen: -.03 }, 6); } }] },
  { id: 'startup', n: 'Une licorne en pot', ic: 'idee', c: S => S.pop > 900, w: 1, t: "Une jeune entreprise qui fait pousser des fleurs luminescentes hésite entre votre cité et Silicis.", ch: [
    { t: 'Lui offrir des locaux', d: '−600 kƒ, bureaux plus productifs pendant 3 ans', f: A => { A.cash(-600); A.mod('Start-up florale', { tfp_bureaux: .03, know: .004 }, 36); } }, { t: 'La laisser choisir', d: 'Silicis vous remercie', f: A => A.rel('silic', 8) }] },
  { id: 'boom', n: 'Reprise mondiale', ic: 'hausse', c: S => S.econ.cycle < .04, w: 1, t: "Les carnets de commandes se remplissent dans tout l'archipel.", ch: [{ t: 'En profiter', d: 'Demande extérieure en hausse', f: A => A.cycle(.05) }] },
  { id: 'krach', n: 'Krach à Métropolia', ic: 'baisse', c: S => S.year > 2 && S.econ.cycle > -.03, w: 1.2, t: "La bourse de la capitale s'effondre. Le crédit se resserre dans tout l'archipel.", ch: [
    { t: 'Plan de relance', d: '−3 % du PIB, demande soutenue', f: A => { A.cycle(-.075); A.works(A.gdp() * .03); } }, { t: 'Rigueur', d: 'Comptes préservés, récession plus dure', f: A => { A.cycle(-.085); A.sat(-3); A.satB(2); } }] },
  { id: 'refugies', n: 'Un navire au large', ic: 'bateau', c: S => S.pop > 700, w: 1, t: "Des familles fuyant les inondations de Valdoré demandent l'asile. Le port attend vos ordres.", ch: [
    { t: 'Accueillir', d: '+4 % d\'habitants, −200 kƒ, Valdoré reconnaissante', f: A => { A.cash(-200); A.people(.04); A.rel('valdo', 14); A.vote('chardon', -6); } }, { t: 'Orienter vers Métropolia', d: 'Relations refroidies', f: A => { A.rel('valdo', -10); A.vote('chardon', 5); } }] },
  { id: 'epidemie', n: 'Grippe des marais', ic: 'coeur', c: S => S.pop > 800, w: 1, t: "Les dispensaires débordent. Les médecins réclament des mesures.", ch: [
    { t: 'Campagne de vaccination', d: '−400 kƒ, effets limités', f: A => { A.cash(-400); A.mod('Grippe contenue', { tfp: -.01 }, 3); A.sat(3, 3); } }, { t: 'Fermer les lieux publics', d: 'Activité freinée 2 mois', f: A => A.mod('Fermetures', { tfp_commerce: -.12, tfp_tourisme: -.25, tour: -.4 }, 2) }, { t: 'Laisser passer', d: 'Productivité et aînés touchés', f: A => { A.mod('Épidémie', { tfp: -.04 }, 5); A.sat(-10, 3); } }] },
  { id: 'papillons', n: 'Migration de papillons', ic: 'fleur', c: S => S.season === 0, w: 1.4, t: "Des milliers de papillons font halte dans vos parcs. Les voisins accourent.", ch: [{ t: 'Ouvrir les jardins la nuit', d: 'Tourisme en fête pendant 3 mois', f: A => { A.mod('Papillons', { tour: .25, sat: 1 }, 3); } }] },
  { id: 'inondation', n: 'Crue de la Pétale', ic: 'goutte', c: S => S.season === 3 || S.season === 0, w: .8, t: "La rivière est sortie de son lit et les caves sont inondées.", ch: [
    { t: 'Reconstruire en mieux', d: '−700 kƒ, réseaux renforcés', f: A => { A.cash(-700); A.infra(.04); A.sat(2); } }, { t: 'Réparer au minimum', d: '−150 kƒ, réseaux dégradés', f: A => { A.cash(-150); A.infra(-.06); A.sat(-3); } }] },
  { id: 'corruption', n: 'Enveloppes fleuries', ic: 'loupe', c: S => S.pol.on, w: .8, t: "Un journal affirme qu'un membre de votre équipe a favorisé un promoteur.", ch: [
    { t: 'Saisir la justice', d: 'Transparence saluée, alliés crispés', f: A => { A.sat(3); A.loy(-6); } }, { t: "Étouffer l'affaire", d: 'Une chance sur deux que cela se sache', f: A => { if (Math.random() < .5) { A.sat(-9); A.say("L'affaire éclate au grand jour. L'opinion est furieuse."); } else A.say("L'affaire retombe. Pour cette fois."); } }] },
  { id: 'guerreprix', n: 'Dumping à Ferrugine', ic: 'usine', c: S => S.year > 1, w: 1, t: "Ferrugine inonde le marché d'acier bradé. Vos ateliers perdent des commandes.", ch: [
    { t: 'Taxer son acier', d: 'Droits de 25 % sur Ferrugine', f: A => { A.tariff('ferru', .25); A.rel('ferru', -16); } }, { t: 'Aider vos ateliers', d: '−1 % du PIB', f: A => { A.cash(-A.gdp() * .01); A.mod('Aide aux ateliers', { inv_indus: .06 }, 18); } }, { t: 'Laisser jouer la concurrence', d: 'Industrie sous pression, consommateurs contents', f: A => { A.mod('Dumping', { tfp_indus: -.03 }, 12); A.sat(1); } }] },
  { id: 'concours', n: 'Cité la plus fleurie', ic: 'fleur', c: S => S.month % 12 === 4, w: 2, t: "Le jury du grand concours de l'archipel arrive demain.", ch: [
    { t: 'Fleurir toute la cité', d: '−250 kƒ, forte chance de gagner', f: A => { A.cash(-250); if (Math.random() < .45 + A.flowers() * .004) { A.mod('Cité la plus fleurie', { tour: .18, sat: 2 }, 12); A.say("Premier prix ! Les visiteurs affluent."); } else A.say("Deuxième place, derrière Roseraie-les-Bains."); } }, { t: 'Rester naturels', d: 'Gratuit, plus risqué', f: A => { if (Math.random() < .1 + A.flowers() * .004) { A.mod('Cité la plus fleurie', { tour: .18, sat: 2 }, 12); A.say("Premier prix, sans rien changer !"); } else A.say("Pas de prix cette année."); } }] },
  { id: 'promoteur', n: 'Un promoteur pressé', ic: 'maison', c: S => S.econ.out && S.econ.out.burden > .26, w: 1.2, t: "Un promoteur propose de financer l'opéra… si vous fermez les yeux sur ses permis.", ch: [
    { t: 'Accepter', d: '+1 500 kƒ, écologistes furieux', f: A => { A.cash(1500); A.vote('canopee', 7); A.sat(-3); } }, { t: 'Refuser', d: 'Votre intégrité est saluée', f: A => A.sat(2) }] },
  { id: 'mecene', n: 'Legs inattendu', ic: 'don', c: S => S.pop > 500, w: .8, t: "Une botaniste célèbre lègue sa fortune à la cité.", ch: [{ t: 'Placer la somme', d: '+900 kƒ', f: A => A.cash(900) }, { t: 'Fonder un prix scientifique', d: 'Recherche stimulée 5 ans', f: A => A.mod('Prix de botanique', { know: .006 }, 60) }] },
  { id: 'agences', n: 'Les agences de notation arrivent', ic: 'loupe', c: S => S.econ.out && S.econ.out.debtR > .6, w: 2, t: "Trois analystes en costume gris demandent à voir vos comptes.", ch: [
    { t: 'Promettre un plan d\'économies', d: 'Prêteurs rassurés, habitants inquiets', f: A => { A.credit(6); A.sat(-4); } }, { t: 'Assumer vos investissements', d: 'Crédibilité écornée', f: A => A.credit(-5) }] },
  { id: 'panne', n: 'Panne géante', ic: 'eclair', c: S => S.G && S.G.energy < 1.02, w: 3, t: "Le réseau électrique n'a pas tenu. La cité s'éclaire à la bougie.", ch: [{ t: 'Réparer en urgence', d: '−350 kƒ', f: A => A.cash(-350) }, { t: 'Rationner', d: 'Activité réduite 3 mois', f: A => { A.mod('Rationnement', { tfp: -.05, sat: -3 }, 3); } }] },
  { id: 'babyboom', n: 'Baby-boom', ic: 'coeur', c: S => S.econ.out.satAvg > 58 || S.econ.sat[1] > 62, w: 1, t: "Les maternités affichent complet.", ch: [{ t: 'Félicitations !', d: 'Natalité en hausse 2 ans', f: A => A.mod('Baby-boom', { natal: .3 }, 24) }] },
  { id: 'musique', n: 'Un compositeur en exil', ic: 'note', c: S => S.pop > 1200, w: .8, t: "Un musicien banni de Métropolia propose d'écrire l'hymne de votre cité.", ch: [
    { t: "L'accueillir", d: 'Culture rayonnante, Métropolia vexée', f: A => { A.mod('Hymne de la cité', { tour: .06, sat: 1.5 }, 30); A.rel('metro', -10); } }, { t: 'Décliner poliment', d: 'Métropolia apprécie', f: A => A.rel('metro', 6) }] }
];

/* ---------- Objectifs --------------------------------------------------------------------------- */
D.QUESTS = [
  { n: 'Le premier toit', d: 'Choisissez un endroit et dessinez-y une case de maisons.', g: S => S.pop >= 1 ? 1 : 0, t: 1, r: 40 },
  { n: 'Des voisins de palier', d: 'Prolongez le chemin, ajoutez des maisons et logez 25 habitants.', g: S => S.pop, t: 25, r: 50 },
  { n: 'De quoi manger', d: 'Dessinez quatre cases de champs.', g: S => S.zone.reduce((a, z) => a + (z === 7 ? 1 : 0), 0), t: 4, r: 50 },
  { n: 'Un toit pour décider', d: 'Construisez la mairie.', g: S => S.count('mairie'), t: 1, r: 80 },
  { n: 'On s\'installe', d: 'Atteignez 110 habitants : ouvrez des terrains à bâtir et des emplois.', g: S => S.pop, t: 110, r: 100 },
  { n: 'La main verte', d: 'Plantez six arbres ou parterres de fleurs, là où rien n\'est prévu.', g: S => S.stats.planted, t: 6, r: 50 },
  { n: 'Se présenter', d: 'Organisez une rencontre avec les cités voisines.', g: S => S.riv && S.riv.ren && S.riv.ren.st === 2 ? 1 : 0, t: 1, r: 100 },
  { n: 'Tableau noir', d: 'Construisez une école.', g: S => S.count('ecole'), t: 1, r: 150 },
  { n: 'Eau et lumière', d: "Le puits et la vieille ligne ne suffiront plus : construisez un château d'eau et une source d'électricité.", g: S => Math.min(1, S.count('chateaudeau') + S.count('epuration')) + Math.min(1, S.count('eolienne') + S.count('solaire') + S.count('charbon')), t: 2, r: 250 },
  { n: 'Laffer aurait aimé', d: "Ouvrez l'onglet Budget et modifiez un impôt.", g: S => S.stats.reforms, t: 1, r: 100 },
  { n: 'Un vrai village', d: 'Atteignez 250 habitants.', g: S => S.pop, t: 250, r: 400 },
  { n: 'Travail et pain', d: 'Atteignez 700 habitants.', g: S => S.pop, t: 700, r: 600 },
  { n: 'Bon voisinage', d: 'Signez un accord de libre-échange.', g: S => S.econ.partners.filter(j => j.deal).length, t: 1, r: 700 },
  { n: 'Un nouveau canton', d: 'Rattachez un deuxième canton à la cité.', g: S => S.cantons.filter(c => c.on).length, t: 2, r: 900 },
  { n: 'Carte postale', d: 'Accueillez 3 000 nuitées en un mois.', g: S => S.econ.out ? S.econ.out.nights : 0, t: 3000, r: 1000 },
  { n: 'La Charte', d: 'Entrez dans l\'âge de la Cité, avec deux cantons, pour réunir le Conseil.', g: S => S.pol.on ? 1 : 0, t: 1, r: 1200 },
  { n: 'Majorité', d: 'Faites adopter trois lois municipales.', g: S => S.laws.length, t: 3, r: 1200 },
  { n: 'Dans le trio de tête', d: 'Hissez la cité parmi les trois premières de l\'Archipel.', g: S => S.t > 8 && S.rank <= 3 ? 1 : 0, t: 1, r: 1500 },
  { n: 'Plein emploi', d: 'Passez sous 6 % de chômage avec plus de 2 000 habitants.', g: S => S.pop > 2000 && S.econ.out && S.econ.out.u < .06 ? 1 : 0, t: 1, r: 2000 },
  { n: 'Cité du savoir', d: 'Construisez une université.', g: S => S.count('universite'), t: 1, r: 3000 },
  { n: 'Air pur', d: 'Ramenez la pollution sous 12 avec plus de 4 000 habitants.', g: S => S.pop > 4000 && S.econ.poll < 12 ? 1 : 0, t: 1, r: 4000 },
  { n: 'Prospérité partagée', d: 'Gini sous 0,25 et PIB par habitant au-dessus de 50 kƒ.', g: S => S.econ.out && S.econ.out.gini < .25 && S.econ.out.gdppc > 50 ? 1 : 0, t: 1, r: 5000 },
  { n: 'Première de l\'Archipel', d: 'Dépassez les six rivales avec plus de 3 000 habitants.', g: S => S.pop > 3000 && S.rank === 1 ? 1 : 0, t: 1, r: 6000 },
  { n: 'Merveille', d: 'Construisez la Tour Florale.', g: S => S.count('tour'), t: 1, r: 8000 },
  { n: 'Cité-État', d: 'Atteignez 20 000 habitants.', g: S => S.pop, t: 20000, r: 15000 }
];
/* Ordre des objectifs avant les paliers : sert à reprendre une ancienne partie au bon endroit */
D.QUESTS0 = ['Premiers pas', 'Tableau noir', 'Travail et pain', 'La main verte', 'Laffer aurait aimé', 'Bon voisinage', 'Un nouveau canton', 'Carte postale', 'La Charte', 'Majorité', 'Dans le trio de tête', 'Plein emploi', 'Cité du savoir', 'Air pur', 'Prospérité partagée', 'Première de l\'Archipel', 'Merveille', 'Cité-État'];
D.NAMES = ['Florin-sur-Mer', 'Pétalia', 'Belleflore', 'Port-Pivoine', 'Mirabelle', 'Fleurance', 'Corolline'];
D.MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
D.SEASONS = ['Printemps', 'Été', 'Automne', 'Hiver'];
root.Data = D;
if (typeof module !== 'undefined') module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
