/* ============================================================================
   FLORIN — Fiches « Comprendre » et dossiers du maire
   ----------------------------------------------------------------------------
   Fiches : un mécanisme économique en mots simples, ce qu'il donne dans la cité,
   et la référence. Chaque fiche s'annonce la première fois que le mécanisme joue.
   Dossiers : de petites décisions qui arrivent au fil des jours.
   ========================================================================== */
(function (root) {
'use strict';
const D = root.Data || require('./data.js'), E = root.Econ || require('./econ.js'), F = root.Pret || require('./pret.js');
const n = (x, d) => x.toFixed(d || 0).replace('.', ','), pc = (x, d) => n(x * 100, d == null ? 1 : d) + ' %';
const kf = x => n(x) + ' kƒ', prets = S => !!(S.prog && (S.prog.libre || S.prog.ouv && S.prog.ouv.dette)), fond = S => F.of(S);
const isM = S => S.econ.partners.reduce((a, j) => a + j.is, 0) / S.econ.partners.length;

D.LEX = [
  { id: 'capital', n: 'Capital et intérêts', c: S => fond(S) && fond(S).ouv && fond(S).ech && F.pret(S) && !(F.pret(S).pause > 0),
    t: "Une mensualité paie deux choses. Les intérêts d'abord : le loyer de l'argent, compté sur ce qui reste dû. Le reste rend le capital. Comme la dette fond, les intérêts fondent aussi, et la même mensualité rembourse de plus en plus vite.",
    ici: S => { const q = fond(S), m = F.mens(S); return q && F.pret(S) ? 'Ce mois-ci : ' + kf(m.a) + ' de capital et ' + kf(m.c) + ' d\'intérêts. Depuis le début, l\'attente vous a coûté ' + kf(q.int) + '.' : q ? 'Votre emprunt de fondation vous aura coûté ' + kf(q.int) + ' d\'intérêts.' : 'Une dette de 1 000 kƒ à 6 % coûte 5 kƒ d\'intérêts le premier mois.'; }, s: 'Annuité constante, calcul financier classique' },
  { id: 'regleor', n: 'Emprunter pour ce qui dure', c: S => fond(S) && fond(S).tire > 600 && S.t > fond(S).t0 + 5,
    t: "Une école sert trente ans : il est juste que ceux qui l'utiliseront la paient aussi, par l'emprunt. Un salaire, lui, est consommé dans le mois. L'emprunter, c'est laisser la note aux suivants. En France, une commune peut emprunter pour investir, jamais pour boucler ses dépenses courantes ni pour rendre un autre emprunt.",
    ici: S => { const q = fond(S); return q ? 'La Caisse a payé ' + kf(q.po.bat + q.po.route + q.po.zone) + ' de rues, de terrains et de bâtiments' + (q.po.sec > 1 ? ', et ' + kf(q.po.sec) + ' d\'urgence quand la caisse était vide.' : ', et pas un kƒ de dépenses courantes.') : 'Avant d\'emprunter, demandez-vous si la dépense servira encore quand le prêt sera rendu.'; }, s: 'Musgrave, 1959 ; Code général des collectivités territoriales, art. L1612-4' },
  { id: 'foncier', n: 'La rue qui paie la rue', c: S => fond(S) && fond(S).vl.length > 24,
    t: "Un pré ne vaut presque rien. Le même pré, avec une rue, une école et des voisins, vaut cher. Cette hausse vient de ce que la ville a bâti. En vendant les terrains équipés, elle récupère une partie de ce qu'elle a dépensé.",
    ici: S => { const q = fond(S); return q ? 'Les terrains vendus ont rapporté ' + kf(q.vente) + ', pour ' + kf(q.po.route + q.po.zone) + ' empruntés en rues et en terrains.' : 'Regardez la vue « Valeur des terrains » : elle monte près des rues, des écoles et des jardins.'; }, s: 'Arnott & Stiglitz, 1979' },
  { id: 'demande', n: 'Quand les clients manquent', c: (S, o) => o.regime === 'keynesien' && o.u > .10,
    t: "Les entreprises pourraient produire plus, mais personne n'achète. Elles gèlent les embauches, les chômeurs dépensent moins, et la demande recule encore. C'est le moment où dépenser aide : grands travaux, prestations, baisse de TVA.",
    ici: (S, o) => 'Chômage : ' + pc(o.u) + '. ' + pc(o.regShare.keynesien, 0) + ' des emplois sont dans des entreprises qui manquent de commandes.', s: 'Malinvaud, 1977 ; Barro & Grossman, 1971' },
  { id: 'cout', n: 'Quand embaucher ne paie pas', c: (S, o) => o.regime === 'classique' && o.u > .10,
    t: "Ici, les clients sont là, mais un salarié de plus coûterait davantage qu'il ne rapporterait. Relancer la demande ne ferait que monter les prix. Ce qui aide : des cotisations plus basses, des salariés mieux formés, des machines.",
    ici: (S, o) => 'Chômage : ' + pc(o.u) + ', dont ' + pc(o.uDec.class) + ' lié au coût ou au manque de capital.', s: 'Malinvaud, 1977' },
  { id: 'bras', n: 'Quand les bras manquent', c: (S, o) => o.regime === 'contenu' && S.pop > 700,
    t: "Presque tout le monde travaille, les entreprises cherchent. Les salaires montent, puis les prix. Pour continuer à grandir, il faut accueillir : des logements, des crèches, des transports.",
    ici: (S, o) => 'Chômage : ' + pc(o.u) + '. Il manque surtout des logements si le bâton L de la demande est haut.', s: 'Bénassy ; courbe de Phillips' },
  { id: 'laffer', n: 'Trop d\'impôt tue-t-il l\'impôt ?', c: S => S.stats.reforms > 0,
    t: "À taux nul, un impôt ne rapporte rien. À taux extrême, plus grand monde ne travaille ni n'investit ici. Entre les deux, il y a un sommet. Il est plus bas pour une cité que pour un grand pays, car on peut déménager chez la voisine.",
    ici: () => 'Le bouton « Courbe de Laffer », sous chaque impôt, trace la vôtre.', s: 'Saez, Slemrod & Giertz, 2012' },
  { id: 'smic', n: 'Le salaire minimum, jusqu\'où ?', c: S => S.P.smic > .64,
    t: "Un employeur qui a peu de concurrents paie un peu moins que ce que rapporte le salarié. Un salaire minimum modéré corrige cela sans casser d'emplois. Au-delà, ce sont les moins qualifiés qui restent à la porte.",
    ici: (S, o) => 'Le vôtre vaut ' + pc(S.P.smic, 0) + ' du salaire médian. Chômage des moins qualifiés : ' + pc(o.uq[0]) + '.', s: 'Card & Krueger, 1994 ; Manning, 2003' },
  { id: 'dette', n: 'Pourquoi votre taux monte', c: (S, o) => prets(S) && (o.debtR > .30 || S.econ.loans.length > 0),
    t: "Un prêteur se demande une chose : serez-vous encore capable de payer ? Plus la dette et le déficit sont élevés, plus il demande cher pour le risque. Un ancien défaut se paie pendant des années.",
    ici: (S, o) => 'Dette : ' + pc(o.debtR, 0) + ' du PIB. Vous empruntez à ' + pc(o.rate) + '.', s: 'Reinhart, Rogoff & Savastano, 2003 ; Cruces & Trebesch, 2013' },
  { id: 'agglo', n: 'L\'avantage des grandes villes', c: S => S.pop > 1500,
    t: "Quand les entreprises se rapprochent, elles trouvent plus vite un fournisseur, un spécialiste, une idée. Doubler la population élève la productivité de quelques pour cent. Le prix à payer : loyers, bouchons, pollution.",
    ici: (S, o) => 'PIB par habitant : ' + n(o.gdppc, 1) + ' kƒ par an.', s: 'Combes, Duranton & Gobillon' },
  { id: 'loyer', n: 'Pourquoi les loyers grimpent', c: (S, o) => o.burdenQ1 > .36,
    t: "Quand il ne reste presque plus de logements vides, les loyers montent. Aider les locataires soulage tout de suite, mais seule la construction fait baisser la pression.",
    ici: (S, o) => 'Occupation des logements : ' + pc(o.occ, 0) + '. Les ménages modestes consacrent ' + pc(o.burdenQ1, 0) + ' de leur revenu au loyer.', s: 'Glaeser & Gyourko, 2003 ; Fack, 2006' },
  { id: 'course', n: 'La course au moins-disant', c: S => S.t > 12 && S.P.is - isM(S) > .04,
    t: "Chaque cité baisse un peu son impôt sur les sociétés pour attirer les entreprises de la voisine. Les autres suivent. À la fin, personne n'a gagné d'usine et tout le monde a perdu des recettes. Vous pouvez suivre, miser sur la qualité des services, ou riposter autrement.",
    ici: S => 'Votre taux : ' + pc(S.P.is, 0) + '. Moyenne des rivales : ' + pc(isM(S), 0) + '.', s: 'Devereux, Lockwood & Redoano, 2008 ; De Mooij & Ederveen, 2003' },
  { id: 'douane', n: 'Qui paie les droits de douane ?', c: S => S.P.douane > .10 || S.econ.partners.some(j => j.ret || (j.our || 0) > .10),
    t: "En grande partie vous. Vos ateliers achètent leurs pièces plus cher, vos habitants aussi. Vos exportations finissent par baisser, car produire coûte plus et les autres ripostent.",
    ici: (S, o) => 'Droit moyen appliqué : ' + pc(o.tAvg, 0) + '. Exportations : ' + n(o.X) + ' kƒ par mois.', s: 'Amiti, Redding & Weinstein, 2019 ; Trefler, 1993' },
  { id: 'foule', n: 'Trop de touristes', c: (S, o) => o.over > .30,
    t: "Les premiers visiteurs apportent des recettes. Au-delà d'un certain nombre, ils gênent les habitants et se gênent entre eux, et la destination passe de mode.",
    ici: (S, o) => n(o.over * 100) + ' visiteurs présents pour 100 habitants.', s: 'Butler, 1980' },
  { id: 'air', n: 'Le prix de l\'air pur', c: (S, o) => o.poll > 24,
    t: "Celui qui pollue ne paie pas le tort fait aux autres, donc il pollue trop. Donner un prix à la fumée règle le problème là où cela coûte le moins. Les tramways et les arbres font le reste.",
    ici: (S, o) => 'Pollution : ' + n(o.poll) + '/100. Taxe carbone : ' + n(S.P.carbone) + ' ƒ la tonne.', s: 'Pigou, 1920 ; Weitzman, 1974' },
  { id: 'perte', n: 'Perdre 10 fâche plus que gagner 10 ne réjouit', c: (S, o) => S.t > 6 && o.satParts && o.satParts[0]['Pouvoir d\'achat (évolution)'] < -5,
    t: "On compare son sort à ce dont on avait l'habitude. Une baisse de pouvoir d'achat pèse environ deux fois plus qu'une hausse du même montant. Mieux vaut donc des réformes étalées que de grands coups de barre.",
    ici: (S, o) => 'Effet actuel chez les ouvriers et employés : ' + n(o.satParts[0]['Pouvoir d\'achat (évolution)'], 1) + ' points de satisfaction.', s: 'Kahneman & Tversky, 1979' },
  { id: 'age', n: 'Une cité qui vieillit', c: (S, o) => S.t > 24 && o.dep > .34,
    t: "Les actifs financent les pensions et l'essentiel des soins des aînés. Quand il y a moins d'actifs par retraité, il faut soit payer plus, soit verser moins, soit travailler plus longtemps, soit attirer des jeunes.",
    ici: (S, o) => n(o.dep * 100) + ' retraités pour 100 adultes en âge de travailler. Retraites et soins : ' + pc((o.spend.retraites + o.spend.soins) / o.G, 0) + ' de vos dépenses.', s: 'Système par répartition ; DREES pour les soins' },
  { id: 'prix', n: 'D\'où vient la hausse des prix', c: (S, o) => o.infl > .05,
    t: "Les prix montent quand la demande dépasse ce que la cité peut produire, quand les salaires s'emballent, ou quand vous relevez la TVA. Vos produits deviennent alors plus chers que ceux des rivales.",
    ici: (S, o) => 'Hausse des prix : ' + pc(o.infl) + ' sur un an.', s: 'Courbe de Phillips augmentée' },
  { id: 'travaux', n: 'Pourquoi bâtir coûte de plus en plus cher', c: S => S.px > 1.2,
    t: "Une usine produit chaque année un peu plus par personne. Un chantier, presque pas : il faut toujours autant de bras pour monter un mur. Quand les salaires montent partout, le prix des travaux monte donc plus vite que le reste. Attendre pour construire a un coût.",
    ici: S => 'Prix des travaux : +' + pc(S.px - 1, 0) + ' depuis la fondation.', s: 'Baumol, 1967 ; Goolsbee & Syverson, 2023' },
  { id: 'rue', n: 'Pourquoi descend-on dans la rue ?', c: S => S.soc.list.length > 0,
    t: "Il ne suffit pas d'être mécontent. Il faut trouver la situation injuste, penser que manifester servira, se sentir membre d'un groupe, et voir que d'autres y vont. Une réponse jugée brutale renforce ce sentiment de groupe.",
    ici: () => 'Le panneau « Fêtes et manifestations » montre l\'entonnoir, de l\'opinion au cortège.', s: 'van Zomeren, Postmes & Spears, 2008 ; Granovetter, 1978' }
];

/* ---------- Dossiers du maire ------------------------------------------------------------------------
   q : qui écrit ; t : la demande ; o : deux réponses [bouton, effet annoncé, effet]. k = 1 % du PIB mensuel */
D.MAIL = [
  { id: 'terrasse', q: 'Un cafetier', t: "Il voudrait installer sa terrasse sur la moitié du trottoir.", c: S => S.season < 2, o: [['Autoriser', 'Visiteurs ravis, aînés gênés', A => { A.mod('Terrasses', { tour: .015 }, 6); A.sat(-.8, 3); }], ['Refuser', 'Trottoirs dégagés', A => A.sat(.5, 3)]] },
  { id: 'chaton', q: 'Une écolière', t: "Son chat est coincé sur le toit de l'hôtel de ville. Elle a dessiné un plan.", o: [['Envoyer les pompiers', 'Toute la cité en parle', A => A.sat(.6)], ['Attendre qu\'il descende', 'Il descend. Elle s\'en souviendra', A => A.sat(-.3, 1)]] },
  { id: 'prime', q: 'Les éboueurs', t: "Ils demandent une prime après un mois de canicule.", o: [['Accorder', k => '−' + k(.8), A => { A.k(-.8); A.sat(1, 0); }], ['Promettre pour l\'an prochain', 'Mécontentement chez les employés', A => A.sat(-1, 0)]] },
  { id: 'banc', q: 'Les aînés du quartier', t: "Il n'y a pas un seul banc entre le marché et le dispensaire.", o: [['Poser des bancs', k => '−' + k(.3), A => { A.k(-.3); A.sat(1.2, 3); }], ['Noter la demande', 'Rien ne change', A => A.sat(-.4, 3)]] },
  { id: 'tournage', q: 'Une cinéaste', t: "Elle veut fermer trois rues pendant deux jours pour tourner un film d'amour.", c: S => S.pop > 700, o: [['Fermer les rues', 'Belle publicité, commerces grognons', A => { A.mod('Film tourné ici', { tour: .04 }, 9); A.satB(-1); }], ['Décliner', 'Elle tournera à Roseraie-les-Bains', A => A.satB(.5)]] },
  { id: 'marche', q: 'Les maraîchers', t: "Ils proposent un marché du soir, le jeudi.", o: [['Dire oui', 'Producteurs et habitants contents', A => { A.mod('Marché du jeudi', { tfp_agri: .01, sat: .4 }, 12); }], ['Protéger les boutiques', 'Commerçants rassurés', A => A.satB(1)]] },
  { id: 'graffiti', q: 'La police', t: "Une fresque non autorisée est apparue sur le mur de la gare. Elle est assez réussie.", o: [['La garder', 'Jeunes et artistes séduits', A => { A.sat(.6, 1); A.sat(-.4, 3); }], ['L\'effacer', k => '−' + k(.1) + ', ordre respecté', A => { A.k(-.1); A.sat(.5, 3); }]] },
  { id: 'stage', q: 'Une chimiste', t: "Elle cherche une cité prête à financer un programme de bourses de thèse sur trois ans.", c: S => S.pop > 1200, o: [['Financer', k => '−' + k(3) + ', savoir en hausse', A => { A.k(-3); A.mod('Bourses de thèse', { know: .003 }, 36); }], ['Pas cette année', 'Elle écrit à Silicis', A => A.rel('silic', 1)]] },
  { id: 'nid', q: 'Un ornithologue', t: "Des hirondelles nichent sur un chantier. Il demande un mois de pause.", o: [['Suspendre le chantier', 'Construction ralentie un mois', A => { A.mod('Nids protégés', { housing: -.03, amen: .01 }, 1); A.sat(.5, 2); }], ['Déplacer les nids', 'Les écologistes s\'en émeuvent', A => A.sat(-.6, 2)]] },
  { id: 'caisse', q: 'Votre trésorière', t: "Une vérification des subventions prendrait trois semaines et fâcherait du monde.", o: [['Vérifier', k => '+' + k(1.5), A => { A.k(1.5); A.satB(-1); }], ['Laisser courir', 'La paix avec les associations', A => A.sat(.3)]] },
  { id: 'jumeaux', q: 'Une sage-femme', t: "Trois paires de jumeaux cette semaine. Elle suggère un parterre à leurs noms.", o: [['Planter', k => '−' + k(.1), A => { A.k(-.1); A.sat(.5); }], ['Envoyer une carte', 'Gentil, sans plus', A => A.sat(.2)]] },
  { id: 'fuite', q: 'Le service des eaux', t: "Une vieille conduite fuit. La réparer maintenant coûte peu, attendre coûtera plus.", o: [['Réparer', k => '−' + k(1.5) + ', réseaux en meilleur état', A => { A.k(-1.5); A.infra(.01); }], ['Attendre', 'Réseaux un peu plus usés', A => A.infra(-.015)]] },
  { id: 'export', q: 'Un fromager', t: "Il a une commande de Métropolia mais pas d'avance pour l'honorer.", o: [['Avancer la somme', k => '−' + k(.5) + ', Métropolia satisfaite', A => { A.k(-.5); A.rel('metro', 2); }], ['Le renvoyer vers sa banque', 'Commande perdue', A => A.satB(-.6)]] },
  { id: 'velo', q: 'Des lycéens', t: "Ils réclament de quoi attacher leurs vélos devant le lycée.", c: S => S.count('ecole') > 0, o: [['Installer des arceaux', k => '−' + k(.15), A => { A.k(-.15); A.mod('Arceaux', { velo: .02 }, 24); A.sat(.3, 1); }], ['Plus tard', 'Ils reviendront', A => A.sat(-.2, 1)]] },
  { id: 'espion', q: 'Le portier', t: "Un visiteur de Ferrugine photographie vos ateliers sous tous les angles.", c: S => S.t > 14, o: [['Le raccompagner', 'Ferrugine proteste', A => { A.rel('ferru', -3); A.satB(1); }], ['Lui offrir une visite guidée', 'Il repart avec des idées', A => { A.rel('ferru', 3); A.mod('Procédés copiés', { tfp_indus: -.004 }, 12); }]] },
  { id: 'chorale', q: 'La chorale municipale', t: "Invitée au festival de Roseraie-les-Bains, elle n'a pas de quoi payer le bateau.", o: [['Payer le voyage', k => '−' + k(.2), A => { A.k(-.2); A.rel('rose', 3); A.sat(.3); }], ['Décliner l\'invitation', 'Les ténors sont tristes', A => A.rel('rose', -1)]] },
  { id: 'bruit', q: 'Des riverains', t: "Le tram grince dans le virage dès cinq heures du matin.", c: S => S.count('tram') > 0, o: [['Meuler les rails', k => '−' + k(.5), A => { A.k(-.5); A.sat(.7); }], ['Distribuer des bouchons', 'Trait d\'humour mal reçu', A => A.sat(-.6)]] },
  { id: 'embauche', q: 'Un patron d\'atelier', t: "Lui et ses confrères prendraient des apprentis si la cité payait leur premier mois.", c: (S, o) => o.u > .07, o: [['Payer', k => '−' + k(1.5) + ', embauches facilitées', A => { A.k(-1.5); A.mod('Apprentis', { unat: -.002 }, 18); A.sat(.4, 0); }], ['Refuser', 'Ils embaucheront moins', A => A.satB(-.5)]] }
];
if (typeof module !== 'undefined') module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
