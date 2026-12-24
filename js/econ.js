/* ============================================================================
   FLORIN — Moteur économique
   ----------------------------------------------------------------------------
   Petite économie ouverte en union monétaire, pas de temps mensuel.
   Unité : kƒ (milliers de florins constants). Voir docs/MODELE.md.

   Ce fichier ne dépend ni du navigateur ni du reste du jeu : il se teste seul
   (node tests/econ.test.js).
   ========================================================================== */
(function (root) {
'use strict';
const E = {};
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const sum = a => { let s = 0; for (const x of a) s += x; return s; };
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
E.clamp = clamp;

const SECT = E.SECT = ['agri', 'indus', 'commerce', 'bureaux', 'tourisme'];
E.SECT_NAME = { agri: 'Agriculture', indus: 'Industrie', commerce: 'Commerce', bureaux: 'Bureaux & tech', tourisme: 'Tourisme' };
E.GROUPS = ['Ouvriers & employés', 'Professions intermédiaires', 'Cadres', 'Retraités'];

/* ---------- Paramètres structurels ---------------------------------------- */
const PRM = E.PRM = {
  alpha:   { agri: .38, indus: .36, commerce: .26, bureaux: .28, tourisme: .32 },
  theta:   { agri: [.62, .28, .10], indus: [.42, .40, .18], commerce: [.55, .33, .12], bureaux: [.10, .35, .55], tourisme: [.58, .30, .12] },
  eff:     [.76, 1.05, 1.80],   // efficacité relative des trois qualifications
  sigSkill: 1.6,                // Katz & Murphy (1992) et suites : fourchette 1,4–1,8
  sigma:   { agri: 4, indus: 4, commerce: 1.6, bureaux: 2.6, tourisme: 2 }, // Armington
  home:    { agri: .56, indus: .40, commerce: .93, bureaux: .70, tourisme: .60 },
  open:    { agri: .55, indus: .62, commerce: .02, bureaux: .36, tourisme: 0 },
  rival:   { agri: 60e3, indus: 160e3, commerce: 1e9, bureaux: 140e3, tourisme: 1e9 }, // production concurrente (kƒ/mois)
  W0: 3.4,                      // coût du travail par unité efficace au point de calibrage
  delta: .06, rstar: .015, risk: .035,
  mono: .10,                    // marge de monopsone sur les peu qualifiés (Manning 2003)
  emi:     { agri: .30, indus: .36, commerce: .03, bureaux: .02, tourisme: .08 }, // t CO2 / kƒ
  mpc:     [.98, .93, .80, .94],
  food: .085,                   // consommation alimentaire incompressible (kƒ/pers/mois)
  shares: [
    { agri: .08, indus: .36, commerce: .42, bureaux: .10, tourisme: .04 },
    { agri: .07, indus: .34, commerce: .41, bureaux: .12, tourisme: .06 },
    { agri: .05, indus: .30, commerce: .40, bureaux: .15, tourisme: .10 },
    { agri: .09, indus: .28, commerce: .45, bureaux: .12, tourisme: .06 }],
  invMix:  { agri: 0, indus: .72, commerce: .10, bureaux: .18, tourisme: 0 },
  pubMix:  { agri: .05, indus: .35, commerce: .35, bureaux: .25, tourisme: 0 },
  own: [.06, .22, .72],         // répartition des revenus du capital détenu localement
  omega: .55,                   // part du capital productif détenue par les résidents
  qual: [.80, 1.0, 1.45, .95],  // surface/qualité de logement par groupe
  R0: .42, Hcost: 62,           // loyer de référence (kƒ/pers/mois), coût de construction (kƒ/pers)
  pass: .15,                    // transmission du risque souverain au crédit privé
  alignIS: .4,                  // part d'une baisse d'impôt des autres que chaque cité reproduit
  lieu: .35,                    // sensibilité de la localisation du capital à l'écart d'impôt sur les sociétés
  Kmin: 150,                    // capital informel minimal par secteur
  ev0: .10,                     // part non déclarée des bases auto-déclarées, au contrôle et à la confiance de départ
  chantier: 1.0,                // travaux que la cité peut réaliser elle-même, en part de sa production mensuelle
  neuve: .45,                     // terres neuves : avantage de productivité des premiers champs, qui s'use quand la cité s'étend (réglage de jeu, d'après Ricardo, 1817)
  terre: .70,                    // part des sans-emploi qui aident sur la terre familiale dans un hameau (réglage de jeu, d'après Lewis, 1954)
  appel: .10,                   // part des postes vacants qui attirent un travailleur chaque mois (Blanchard & Katz, 1992)
  hyst: .22                     // trace durable du chômage passé dans le chômage structurel
};
/* Paramètres que la cité ne connaît pas : chaque partie tire les siens dans la fourchette des
   études, et le Laboratoire permet de les mesurer. Les valeurs ci-dessous sont les moyennes.  */
E.HID0 = { eti: .20, part: .10, mono: .10, lieu: .35, tourp: 1.5, kpub: .12 };
E.HID = {
  eti:   { n: "Réaction des revenus déclarés à l'impôt", m: .20, sd: .09, lo: .05, hi: .45, d: 2, a: "L'impôt décourage peu", z: "L'impôt décourage beaucoup", src: 'Saez, Slemrod & Giertz, 2012' },
  part:  { n: "Attrait du travail face aux aides", m: .10, sd: .05, lo: .02, hi: .25, d: 2, a: 'Les aides freinent peu le retour au travail', z: 'Les aides freinent nettement le retour au travail', src: 'Baily, 1978 ; Chetty, 2006' },
  mono:  { n: "Pouvoir des employeurs sur les salaires", m: .10, sd: .045, lo: .02, hi: .20, d: 2, a: 'Marché du travail concurrentiel', z: 'Employeurs en position de force', src: 'Manning, 2003 ; Sokolova & Sorensen, 2021' },
  lieu:  { n: "Fuite du capital face à l'impôt", m: .35, sd: .16, lo: .08, hi: .80, d: 2, a: 'Les entreprises restent', z: 'Les entreprises partent vite', src: 'De Mooij & Ederveen, 2003' },
  tourp: { n: 'Sensibilité des visiteurs aux prix', m: 1.5, sd: .35, lo: .7, hi: 2.6, d: 1, a: 'Visiteurs fidèles', z: 'Visiteurs à l’affût des prix', src: 'Peng et al., 2015 (195 études)' },
  kpub:  { n: 'Rendement des équipements publics', m: .12, sd: .035, lo: .04, hi: .22, d: 2, a: 'Rendement modeste', z: 'Rendement élevé', src: 'Bom & Ligthart, 2014' }
};
(function calibrate() {
  const uc = PRM.delta + PRM.rstar + PRM.risk;
  PRM.uc0 = uc; PRM.A0 = {};
  for (const s of SECT) {
    const a = PRM.alpha[s], yh = PRM.W0 / (1 - a), kh = a / uc * 12 * yh;
    PRM.A0[s] = yh / Math.pow(kh, a);
  }
})();

/* ---------- Politiques publiques : valeurs par défaut et fiches ------------ */
E.POLICY = {
  ir:      { g: 'fisc', n: "Impôt sur le revenu", min: 0, max: .5, st: .01, d: .12, f: 'pct', dir: 1, tip: "Ce que chacun verse sur ses revenus. Plus il monte, plus la cité encaisse… jusqu'au point où l'on travaille moins, où l'on déclare moins et où l'on part vivre ailleurs.", src: "Saez, Slemrod & Giertz, 2012" },
  prog:    { g: 'fisc', n: "Progressivité", min: 0, max: .4, st: .01, d: .15, f: 'dec', dir: 1, tip: "À zéro, tout le monde paie le même taux. Plus haut, les revenus élevés paient un taux plus fort et les petits salaires moins, voire rien.", src: "Heathcote, Storesletten & Violante, 2017" },
  cot:     { g: 'fisc', n: "Cotisations sociales", min: 0, max: .6, st: .01, d: .28, f: 'pct', dir: 1, tip: "Payées par l'employeur en plus du salaire. Elles financent la protection sociale, mais rendent chaque embauche plus chère, surtout pour les petits salaires.", src: "Principe comptable, coût du travail" },
  is:      { g: 'fisc', n: "Impôt sur les sociétés", min: 0, max: .5, st: .01, d: .25, f: 'pct', dir: 1, tip: "Une part des bénéfices. Trop élevé par rapport aux rivales, il pousse les entreprises à investir et à déclarer leurs profits ailleurs.", src: "De Mooij & Ederveen, 2003 ; Hall & Jorgenson, 1967" },
  tva:     { g: 'fisc', n: "TVA", min: 0, max: .3, st: .01, d: .18, f: 'pct', dir: 1, tip: "Payée à chaque achat. Elle rapporte beaucoup et dérange peu l'activité, mais pèse davantage sur les ménages modestes, qui dépensent tout ce qu'ils gagnent.", src: "Assiette de consommation, taux réduit sur l'alimentation" },
  fonc:    { g: 'fisc', n: "Taxe foncière", min: 0, max: .5, st: .01, d: .12, f: 'pct', dir: 1, tip: "Sur la valeur des logements et des locaux. Un immeuble ne déménage pas : l'impôt rentre bien, mais on construit un peu moins.", src: "Principe d'assiette immobile" },
  ifi:     { g: 'fisc', n: "Impôt sur la fortune", min: 0, max: .03, st: .001, d: 0, f: 'pct1', dir: 1, tip: "Une petite part du patrimoine des plus riches, chaque année. Il réduit les écarts, mais une partie des fortunes s'en va.", src: "Coefficient de jeu" },
  carbone: { g: 'fisc', n: "Taxe carbone", min: 0, max: 250, st: 5, d: 20, f: 'ct', dir: 1, tip: "Un prix sur chaque tonne de CO₂. Polluer coûte, donc les entreprises dépolluent là où c'est le moins cher.", src: "Pigou, 1920" },
  sejour:  { g: 'fisc', n: "Taxe de séjour", min: 0, max: .25, st: .01, d: .03, f: 'pct', dir: 1, tip: "Ajoutée à la note des visiteurs. Ce sont eux qui paient, tant que les prix ne les font pas fuir vers Roseraie-les-Bains.", src: "Coefficient de jeu" },
  audit:   { g: 'fisc', n: "Contrôle fiscal", min: 0, max: 1, st: .05, d: .3, f: 'idx', dir: 0, tip: "Les salaires sont déclarés par l'employeur : on ne peut guère tricher. Les bénéfices et les ventes, si. Plus de contrôles rapportent, mais coûtent des agents et agacent les entreprises.", src: "Kleven et al., 2011 (Danemark)" },
  peage:   { g: 'fisc', n: "Péage urbain", min: 0, max: 6, st: .5, d: 0, f: 'flo', dir: 0, tip: "Un prix pour entrer en ville en voiture. Impopulaire le premier jour, souvent mieux accepté une fois les rues dégagées.", src: "Eliasson et al., 2009 (Stockholm, −22 % de trafic)" },
  douane:  { g: 'fisc', n: "Droits de douane généraux", min: 0, max: .5, st: .01, d: .05, f: 'pct', dir: 1, tip: "Taxe sur ce que vous importez. Elle protège vos ateliers, mais renchérit leurs matières premières et vos achats, et les voisins peuvent riposter.", src: "Amiti, Redding & Weinstein, 2019" },

  fEdu:      { g: 'dep', n: "Éducation", min: .4, max: 1.6, st: .05, d: 1, f: 'x', dir: 0, tip: "Le budget des écoles. Les effets sont lents mais durables : des élèves mieux formés, des emplois mieux payés, moins d'inégalités.", src: "Lucas, 1988" },
  fSante:    { g: 'dep', n: "Santé", min: .4, max: 1.6, st: .05, d: 1, f: 'x', dir: 0, tip: "Le budget des dispensaires et des hôpitaux. On vit plus longtemps, on travaille mieux, et les aînés vous en savent gré.", src: "Coefficient de jeu" },
  fSecu:     { g: 'dep', n: "Sécurité & secours", min: .4, max: 1.6, st: .05, d: 1, f: 'x', dir: 0, tip: "Police et pompiers. Moins de délits, moins de dégâts.", src: "Coefficient de jeu" },
  fCulture:  { g: 'dep', n: "Culture & jardins", min: .4, max: 1.6, st: .05, d: 1, f: 'x', dir: 0, tip: "Parcs, musées, fleurs. Attire les visiteurs et retient les diplômés.", src: "Coefficient de jeu" },
  fEntretien:{ g: 'dep', n: "Entretien des réseaux", min: .4, max: 1.6, st: .05, d: 1, f: 'x', dir: 0, tip: "Rues, réseaux et bâtiments publics s'usent. Rogner ici soulage le budget aujourd'hui et freine toute l'économie demain.", src: "Bom & Ligthart, 2014 ; FMI pour l'usure" },
  rd:        { g: 'dep', n: "Crédit d'impôt recherche", min: 0, max: .4, st: .01, d: .05, f: 'pct', dir: 0, tip: "La cité rembourse une part de la recherche des entreprises. Les découvertes profitent aussi aux autres : sans aide, il s'en ferait trop peu.", src: "Romer, 1990" },
  subv:      { g: 'dep', n: "Aide à l'investissement", min: 0, max: .25, st: .01, d: 0, f: 'pct', dir: 0, tip: "Une aide aux entreprises du secteur que vous choisissez. Elle accélère son essor, mais finance aussi des projets qui auraient eu lieu sans elle.", src: "Coût du capital, Hall & Jorgenson, 1967" },

  rsa:     { g: 'soc', n: "Revenu minimum", min: 0, max: .6, st: .01, d: .35, f: 'pct', dir: 0, tip: "Le plancher de ressources garanti. Il fait reculer la pauvreté. Très élevé, il rend la reprise d'un emploi un peu moins intéressante.", src: "Coefficient de jeu" },
  chom:    { g: 'soc', n: "Assurance chômage", min: 0, max: .9, st: .01, d: .57, f: 'pct', dir: 0, tip: "Ce qu'un chômeur conserve de son salaire. Protège les familles et soutient les commerces en récession, mais on met un peu plus de temps à reprendre un emploi.", src: "Baily, 1978 ; Chetty, 2006" },
  retr:    { g: 'soc', n: "Pensions de retraite", min: .2, max: .9, st: .01, d: .52, f: 'pct', dir: 0, tip: "La pension moyenne comparée au salaire moyen. Les actifs d'aujourd'hui paient les retraités d'aujourd'hui : la facture grimpe quand la cité vieillit.", src: "Système par répartition" },
  soins:   { g: 'soc', n: "Assurance maladie", min: .3, max: 1, st: .01, d: .78, f: 'pct', dir: 0, tip: "Part des soins payée par la cité. Le reste est à la charge des malades.", src: "DREES, comptes de la santé 2023 : 11,5 % du PIB, dont 78,1 % financés par le public" },
  age:     { g: 'soc', n: "Âge de la retraite", min: 58, max: 70, st: 1, d: 64, f: 'ans', dir: 0, tip: "Le relever augmente le nombre d'actifs et allège les pensions. C'est aussi l'un des plus sûrs moyens de remplir la rue.", src: "Mouvements de 2010 et 2023" },
  famille: { g: 'soc', n: "Allocations familiales", min: 0, max: .4, st: .01, d: .10, f: 'kf', dir: 0, tip: "Une somme par enfant, chaque mois. Aide les familles modestes et encourage un peu les naissances.", src: "Coefficient de jeu" },
  apl:     { g: 'soc', n: "Aides au logement", min: 0, max: .5, st: .01, d: .10, f: 'pct', dir: 0, tip: "La cité paie une part du loyer des plus modestes. Si les logements manquent, les propriétaires montent les prix et captent une partie de l'aide.", src: "Fack, 2006" },
  ubi:     { g: 'soc', n: "Revenu universel", min: 0, max: 1, st: .05, d: 0, f: 'kf', dir: 0, tip: "Une somme versée à chaque adulte, sans condition. Simple et très égalitaire, mais c'est la dépense la plus lourde du jeu.", src: "Coût comptable" },

  smic:    { g: 'norm', n: "Salaire minimum", min: 0, max: .9, st: .01, d: .58, f: 'pct', dir: 0, tip: "Personne ne peut être payé moins. Tant qu'il reste raisonnable, il corrige le pouvoir des employeurs. Trop haut, les moins qualifiés ne trouvent plus d'emploi.", src: "Card & Krueger, 1994 ; Manning, 2003" },
  heures:  { g: 'norm', n: "Durée légale du travail", min: 28, max: 45, st: 1, d: 35, f: 'h', dir: 0, tip: "Moins d'heures par semaine partage le travail, mais chaque heure coûte plus cher si les salaires mensuels ne baissent pas.", src: "Coefficient de jeu" },
  epl:     { g: 'norm', n: "Protection de l'emploi", min: 0, max: 1, st: .05, d: .5, f: 'idx', dir: 0, tip: "Des licenciements plus difficiles protègent les salariés en place. Les entreprises hésitent alors davantage à embaucher.", src: "Lazear, 1990" },
  env:     { g: 'norm', n: "Normes environnementales", min: 0, max: 1, st: .05, d: .3, f: 'idx', dir: 0, tip: "Des règles qui imposent des techniques propres. Efficaces, mais souvent plus chères qu'une taxe carbone pour le même résultat.", src: "Weitzman, 1974" },
  constr:  { g: 'norm', n: "Normes de construction", min: 0, max: 1, st: .05, d: .3, f: 'idx', dir: 0, tip: "Des logements plus solides et mieux isolés, mais plus chers à bâtir : on en construit moins.", src: "Glaeser & Gyourko, 2003" },
  licences:{ g: 'norm', n: "Professions réglementées", min: 0, max: 1, st: .05, d: .5, f: 'idx', dir: 0, tip: "Diplômes et autorisations exigés pour exercer. Protège les professionnels installés, au prix de tarifs plus élevés pour tous.", src: "Coefficient de jeu" },
  loyers:  { g: 'norm', n: "Encadrement des loyers", min: 0, max: 1, st: .05, d: 0, f: 'idx', dir: 0, tip: "Plafonne les loyers. Les locataires en place y gagnent. À la longue, moins de logements sont proposés.", src: "Diamond, McQuade & Qian, 2019" },
  hlm:     { g: 'norm', n: "Quota de logements sociaux", min: 0, max: .4, st: .01, d: .10, f: 'pct', dir: 0, tip: "Une part des immeubles neufs réservée aux loyers modérés. Favorise la mixité, réduit l'appétit des promoteurs.", src: "Coefficient de jeu" },
  apport:  { g: 'norm', n: "Apport exigé pour acheter", min: 0, max: .4, st: .05, d: .10, f: 'pct', dir: 0, tip: "La part du prix qu'un acheteur doit avoir en poche. Sans apport, le crédit gonfle les prix ; avec un apport élevé, les bulles éclatent moins fort, mais les jeunes ménages attendent.", src: "FMI, 2019 ; Jordà, Schularick & Taylor, 2015" },
  meubles: { g: 'norm', n: "Limites aux meublés touristiques", min: 0, max: 1, st: .05, d: .2, f: 'idx', dir: 0, tip: "Un appartement loué aux visiteurs n'est plus loué aux habitants. Limiter détend les loyers, au prix de quelques nuitées.", src: "Garcia-López et al., 2020 (Barcelone)" },
  immig:   { g: 'norm', n: "Politique migratoire", min: 0, max: 2, st: 1, d: 1, f: 'imm', dir: 0, tip: "Ouvrir les portes apporte des bras et des clients. L'effet sur les salaires est faible en moyenne.", src: "Card, 1990" }
};
E.version = 1;
E.defaultPolicy = () => { const p = { subvS: 'indus' }; for (const k in E.POLICY) p[k] = E.POLICY[k].d; return p; };

/* ---------- Voisins : fondamentaux économiques ----------------------------- */
E.defaultPartners = () => ([
  { id: 'metro', gdp: 5200e3, g: .011, dist: 2.4, spec: { agri: .3, indus: .9, commerce: 1, bureaux: 1.6, tourisme: .8 }, pr: { agri: 1.18, indus: 1.04, bureaux: .97, commerce: 1.05, tourisme: 1.15 }, tar: .06, our: null, rel: 50, is: .28, amen: .05 },
  { id: 'azur',  gdp: 1500e3, g: .013, dist: 1.2, spec: { agri: .4, indus: .7, commerce: 1.2, bureaux: 1.3, tourisme: 1.0 }, pr: { agri: 1.10, indus: 1.02, bureaux: .98, commerce: 1, tourisme: 1.05 }, tar: .03, our: null, rel: 58, is: .15, amen: .10 },
  { id: 'ferru', gdp: 2100e3, g: .008, dist: 1.5, spec: { agri: .2, indus: 2.2, commerce: .8, bureaux: .5, tourisme: .2 }, pr: { agri: 1.14, indus: .88, bureaux: 1.10, commerce: .95, tourisme: .95 }, tar: .08, our: null, rel: 48, is: .24, amen: -.12 },
  { id: 'valdo', gdp: 900e3,  g: .009, dist: 1.0, spec: { agri: 2.6, indus: .5, commerce: .8, bureaux: .4, tourisme: 1.1 }, pr: { agri: .86, indus: 1.10, bureaux: 1.12, commerce: .95, tourisme: .96 }, tar: .10, our: null, rel: 55, is: .22, amen: .08 },
  { id: 'silic', gdp: 2600e3, g: .020, dist: 1.9, spec: { agri: .1, indus: 1.0, commerce: .9, bureaux: 2.3, tourisme: .4 }, pr: { agri: 1.20, indus: .98, bureaux: .88, commerce: 1.10, tourisme: 1.10 }, tar: .02, our: null, rel: 52, is: .19, amen: .00 },
  { id: 'rose',  gdp: 700e3,  g: .010, dist: .9,  spec: { agri: .8, indus: .3, commerce: 1.1, bureaux: .5, tourisme: 2.8 }, pr: { agri: 1.02, indus: 1.12, bureaux: 1.10, commerce: 1.02, tourisme: .92 }, tar: .05, our: null, rel: 60, is: .20, amen: .15 }
]);

/* ---------- État initial --------------------------------------------------- */
E.newState = function (pop, Kcap) {
  const w = PRM.eff.map((e, q) => PRM.W0 * e / (1.28 * (q === 0 ? 1 + PRM.mono : 1)));
  return {
    t: 0, J: pop * .22, A: [pop * .32, pop * .20, pop * .09], S: pop * .17,
    w: w.slice(), wm: w.slice(),
    K: SECT.reduce((o, k) => (o[k] = PRM.Kmin + .92 * (Kcap ? Kcap[k] : 0), o), {}),
    H: SECT.reduce((o, k) => (o[k] = (PRM.Kmin + .92 * (Kcap ? Kcap[k] : 0)) * PRM.uc0 / 12 / PRM.alpha[k] * (1 - PRM.alpha[k]) / PRM.W0, o), {}),
    qs: { agri: 1, indus: 1, commerce: 1, bureaux: 1, tourisme: 1 },
    p: { agri: 1, indus: 1, commerce: 1, bureaux: 1, tourisme: 1 },
    Ystar: SECT.reduce((o, k) => (o[k] = (PRM.Kmin + .92 * (Kcap ? Kcap[k] : 0)) * PRM.uc0 / 12 / PRM.alpha[k], o), {}),
    zeta: { agri: 1, indus: 1, commerce: 1, bureaux: 1, tourisme: 1 },
    R: PRM.R0, yd: null, wealth: [0, 0, 0, 0], ref: null,
    know: 0, infra: 1, poll: 5, hc: 0,
    cash: 6000, debt: 0, rate: PRM.rstar + .01, Ibac: 0, Iprev: 0,
    cpi: null, cycle: 0, demand: { R: 0 }, sat: [55, 55, 55, 55], satB: 55,
    partners: E.defaultPartners(), out: null,
    loans: [], loanSeq: 1, credit: { score: 60, defaults: [], onTime: 0, missed: 0 }, exclu: 0, conf: 0, balS: 0, frontier: 1, wealthTaxFlight: 0
  };
};

/* Données fournies par la carte. Ici, valeurs neutres pour les tests. */
E.neutralGrid = function (pop) {
  return {
    housing: pop * 1.08, Kcap: { agri: pop * 14, indus: pop * 26, commerce: pop * 22, bureaux: pop * 16, tourisme: pop * 4 },
    free: { R: true, agri: true, indus: true, commerce: true, bureaux: true, tourisme: true },
    cov: { edu: .6, sante: .6, secu: .6, culture: .4, vert: .5, transport: .3 },
    univ: 0, energy: 1.1, water: 1.1, dirty: 0, attract: 20, amenity: .2,
    pubJobs: [pop * .012, pop * .02, pop * .012], pubOp: pop * .05, roads: pop * .02,
    access: .75, commute: .2, mod: {}, tilesRes: 40, trees: 200
  };
};

/* Dotation de l'Archipel (kƒ par mois) : une part fixe, une part qui suit le nombre d'habitants, puis elle
   s'éteint quand la cité peut vivre de ses impôts. Réglage de jeu. */
E.dotation = N => (20 + 72 * N / (N + 100)) * Math.exp(-N / 2500);

/* ---------- Barème de l'impôt sur le revenu -------------------------------- */
E.atr = (P, x) => clamp(1 - (1 - P.ir) * Math.pow(Math.max(x, .05), -P.prog), -.25, .85);
E.mtr = (P, x) => clamp(1 - (1 - P.prog) * (1 - P.ir) * Math.pow(Math.max(x, .05), -P.prog), 0, .92);

const Z = [-1.65, -1.04, -.67, -.32, 0, .32, .67, 1.04, 1.65]; // points d'une loi normale (dispersion intra-groupe)

/* ============================================================================
   UN MOIS D'ÉCONOMIE
   ========================================================================== */
E.step = function (s, G, P, opt) {
  opt = opt || {};
  const rnd = opt.rnd || null;
  const mod = G.mod || {};
  const m = k => mod[k] || 0;
  const H = s.hid || E.HID0, pq = k => P[k] == null ? E.POLICY[k].d : P[k];
  const o = {};                         // indicateurs du mois
  s.t++;

  /* --- 0. Monde -------------------------------------------------------- */
  const nd = opt.n || 1;                // pas quotidien : voir E.day
  const eps = opt.eps != null ? opt.eps : rnd ? (rnd() + rnd() + rnd() - 1.5) * .012 : 0;
  s.cycle = clamp(s.cycle * .965 + eps, -.09, .09);
  s.frontier *= 1 + .010 / 12;
  // Concurrence fiscale : chaque cité suit en partie les taux des autres (Devereux, Lockwood & Redoano, 2008)
  const wt = j => Math.sqrt(j.gdp), wMe = Math.sqrt((s.gdpS || 1e4) * 12), ech = s.ech || 1, gv = j => j.gdp / ech * (1 + (j.cy || 0)) / Math.pow(j.dist, 1.1); // ech : taille moyenne de l'Archipel, qui suit en partie la vôtre (rivaux.js)
  let nW = wMe, nD = wMe * (P.is - .25), nI = wMe * P.is; for (const j of s.partners) { const w = wt(j); nW += w; nD += w * (j.is - (j.is0 || j.is)); nI += w * j.is; }
  const isM = nI / nW; let riW = 0, ri = 0, trW = 0, tr = 0;
  for (const j of s.partners) {
    if (j.tour) j.tour += (1 - j.tour) * .012; const w = wt(j), is0 = j.is0 || j.is; j.is += (clamp(is0 + PRM.alignIS * (nD - w * (j.is - is0)) / (nW - w), .06, .40) - j.is) * .04;
    j.gdp *= 1 + (j.g + (j.bg || 0) - .05 * (j.is - isM)) / 12; if (j.sanction > 0) j.sanction--;
    const g1 = j.gdp / (j.tl == null ? ech : Math.exp(j.tl)), // revenu relatif, à taille égale
      g0 = (j.gdp0 || g1 / s.frontier) / Math.pow(j.dist, 1.1); riW += g0; ri += g0 * g1 * (1 + (j.cy || 0)) / ((j.gdp0 || g1 / s.frontier) * s.frontier);
    const ts = g0 * j.spec.tourisme; trW += ts; tr += ts * (j.tour || 1);
  }
  ri /= riW; tr /= trW; o.rival = ri; o.rivalTour = tr;          // prospérité et attrait touristique des rivales, 1 au départ
  const worldD = Math.exp(1.4 * s.cycle);
  const N = s.J + s.A[0] + s.A[1] + s.A[2] + s.S;
  const season = 1 + .45 * Math.sin((s.t % 12 - 3) / 12 * 2 * Math.PI); // pic en juin-juillet

  /* --- 1. Productivité globale des facteurs ----------------------------- */
  const agg = .055 * Math.log((N + 600) / 1200);           // agglomération : Ciccone & Hall ; Combes et al.
  const infraT = clamp(.55 + .45 * P.fEntretien + .1 * (G.cov.transport - .3), .5, 1.25);
  s.infra += (infraT - s.infra) * .03;
  const infra = H.kpub * Math.log(s.infra);                    // capital public : Aschauer ; Barro
  const wAct = sum(s.A) || 1;
  const hc = (s.A[1] * .5 + s.A[2]) / wAct;                 // capital humain moyen
  const know = s.know;
  const short = Math.min(1, G.energy) * .7 + Math.min(1, G.water) * .3;
  const lic = P.licences - .5, epl = P.epl - .5;
  const lnA = agg + infra + .22 * (hc - .38) + know + .03 * (G.cov.sante - .5) - .9 * (1 - short) - .02 * epl - .06 * G.commute;
  const regS = { agri: -.02 * (P.env - .3), indus: -.05 * (P.env - .3), commerce: -.06 * lic + (P.dimanche ? .01 : 0), bureaux: -.05 * lic, tourisme: -.02 * lic };
  // Droits de douane : renchérissent les intrants importés (Amiti, Redding & Weinstein, 2019)
  let tAvg = 0, tW = 0; for (const j of s.partners) { const g = gv(j); tAvg += g * (j.our == null ? P.douane : j.our); tW += g; } tAvg /= tW; o.tAvg = tAvg;
  const inputs = { agri: .12, indus: .22, commerce: .10, bureaux: .08, tourisme: .10 };
  const A = {};
  for (const k of SECT) A[k] = PRM.A0[k] * s.frontier * Math.exp(lnA + regS[k] - inputs[k] * (tAvg - .05) + m('tfp') + m('tfp_' + k) + (k === 'agri' ? PRM.neuve * Math.exp(-N / 900) : 0));

  /* --- 2. Coût du travail et offre de travail ---------------------------- */
  const hoursF = Math.pow(P.heures / 35, .85);
  if (s.hF && s.hF !== hoursF) { const f = Math.pow(hoursF / s.hF, .6); for (let q = 0; q < 3; q++) { s.wm[q] *= f; s.w[q] *= f; } } s.hF = hoursF;
  const median = .95 * s.w[1];
  const smic = P.smic * median;
  const w = s.w;
  // Salaires dispersés dans le groupe (log-normale, écart-type 0,28) : le minimum relève la queue basse
  const sdW = .28, zs = smic > 0 ? (Math.log(smic / s.wm[0]) + sdW * sdW / 2) / sdW : -9, Phi = x => { const k = 1 / (1 + .2316419 * Math.abs(x)), d = .39894228 * Math.exp(-x * x / 2) * k * (.31938153 + k * (-.356563782 + k * (1.781477937 + k * (-1.821255978 + k * 1.330274429)))); return x > 0 ? 1 - d : d; };
  w[0] = s.wm[0] * Phi(sdW - zs) + smic * Phi(zs); o.smicShare = Phi(zs);
  let exc = 0; for (const z of [-2.2, -1.5, -1, -.6, -.2, .2, .6, 1]) exc += Math.max(0, smic / (s.wm[0] * Math.exp(sdW * z - sdW * sdW / 2)) - 1 - H.mono) * 1.5 * Math.exp(-z * z / 2) / 5.44; // salariés dont la productivité est dépassée
  exc = Math.min(exc, .14); o.exc = exc;
  w[1] = Math.max(s.wm[1], smic * 1.02); w[2] = Math.max(s.wm[2], smic * 1.05);
  const bite = clamp((w[0] / s.wm[0] - 1) / H.mono, 0, 1);
  const wBar = (w[0] * s.A[0] + w[1] * s.A[1] + w[2] * s.A[2]) / wAct;
  o.smic = smic; o.bite = bite;
  const effort = [], LF = [];
  const medInc = s.medInc || 1.3;
  for (let q = 0; q < 3; q++) {
    const x = w[q] / wBar, mt = E.mtr(P, x), mt0 = E.mtr(E._p0, x);
    effort[q] = Math.pow((1 - mt) / (1 - mt0), H.eti);         // élasticité de la base imposable
    const net = w[q] * (1 - E.atr(P, x));
    const non = .25 + P.rsa * medInc + P.ubi * .5;
    const net0 = w[q] * (1 - E.atr(E._p0, x)), non0 = .25 + .35 * medInc;
    const part = [.80, .88, .92][q] * Math.pow((net / non) / (net0 / non0), H.part) * (1 + .03 * (G.cov.edu - .5)) + m('part');
    LF[q] = s.A[q] * clamp(part, .4, .97);
  }
  const lc = [0, 1, 2].map(q => w[q] * (1 + P.cot) * (q === 0 ? 1 + H.mono * (1 - bite) + exc : 1) / (PRM.eff[q] * hoursF * effort[q]));
  const sg = PRM.sigSkill;

  /* --- 3. Demande adressée à chaque secteur ------------------------------- */
  // Prix des importations : agrégat CES des voisins, pondéré par la gravité (Tinbergen ; Anderson & van Wincoop)
  const acc = clamp(G.access + m('access'), .3, 2.2);
  const tc = 1 + .16 / acc;                                 // coût de transport « iceberg »
  const pm = {}, mw = {};
  let gw = 0; for (const j of s.partners) gw += gv(j);
  for (const k of SECT) {
    const sig = PRM.sigma[k]; let a = 0, wt = 0; mw[k] = [];
    for (const j of s.partners) {
      const tj = j.our == null ? P.douane : j.our;
      const g = gv(j) * (j.spec[k] || .1) * (j.emb ? 0 : 1);
      const pj = (j.pr[k] || 1) * tc * (1 + tj);
      const v = g * Math.pow(pj, 1 - sig); a += v; wt += g; mw[k].push(v);
    }
    pm[k] = wt > 0 ? Math.pow(a / wt, 1 / (1 - sig)) : 2.5;
    for (let i = 0; i < mw[k].length; i++) mw[k][i] /= a || 1;
  }
  const pers = [0, 1, 2].map(q => s.A[q] + s.J * s.A[q] / wAct).concat([s.S]);
  if (!s.yd) s.yd = pers.map((n, g) => n * [.95, 1.25, 2.2, 1.35][g]);
  const Rcap = PRM.R0 * s.frontier * (2.3 - .9 * P.loyers);
  const Rpaid = P.loyers > .01 ? Math.min(s.R, Rcap) : s.R;
  o.rentPaid = Rpaid; o.rentShort = Math.max(0, s.R / Rpaid - 1);
  const C = { agri: 0, indus: 0, commerce: 0, bureaux: 0, tourisme: 0 };
  const rentG = [], consG = [];
  // Fraude : les bases déclarées par un tiers (salaires) échappent peu à l'impôt, les autres davantage (Kleven et al., 2011)
  const ev = clamp(PRM.ev0 * Math.exp(-1.6 * (pq('audit') - .3) - 1.3 * ((G.trust == null ? .5 : G.trust) - .5)), .01, .3), civ = (1 - ev) / (1 - PRM.ev0); o.ev = ev;
  let Ctot = 0, rents = 0, tvaBase = 0, TVA = 0;
  const tvaS = k => P.tva * (k === 'agri' ? .4 : 1);
  if (!s.yp) s.yp = s.yd.slice();                           // revenu permanent (Friedman, 1957) : moitié des ménages lissent
  for (let g = 0; g < 4; g++) {
    s.yp[g] += (s.yd[g] - s.yp[g]) * .035; const yd = Math.max(0, .5 * s.yd[g] + .5 * s.yp[g]);
    const social = g === 0 ? 1 - .35 * Math.min(P.hlm * 1.6, .8) : 1;
    const rent = Math.min(pers[g] * PRM.qual[g] * Rpaid * social, yd * .42);
    const tot = (PRM.mpc[g] * yd + s.wealth[g] * .03 / 12) * (1 + m('cons'));
    const goods = Math.max(0, tot - rent);
    const foodMin = Math.min(goods * .6, pers[g] * PRM.food * s.p.agri * (1 + tvaS('agri')));
    for (const k of SECT) {
      let x = (goods - foodMin) * PRM.shares[g][k]; if (k === 'agri') x += foodMin;
      const ex = x / (1 + tvaS(k)); C[k] += ex; TVA += x - ex; tvaBase += ex;
    }
    rentG[g] = rent; consG[g] = tot; rents += rent; Ctot += rent + goods;
  }
  // Investissement (décidé le mois précédent) et achats publics
  const pubInv = s.Ibac * .16; s.Ibac -= pubInv;            // chantiers publics étalés dans le temps
  const Ipriv = s.Iprev, I = Ipriv + pubInv;
  // Un petit lieu ne peut pas tout bâtir lui-même : au-delà d'un mois de sa production, l'essentiel des chantiers revient à des entreprises des autres cités
  const seuilI = PRM.chantier * (s.gdpS || N * 2.6), Iloc = Math.min(I, seuilI) + .15 * Math.max(0, I - seuilI), Iext = I - Iloc; o.Iext = Iext;
  // Soins : 11,5 % du PIB à structure d'âge moyenne ; un retraité coûte environ 3,5 fois un actif
  const careW = .5 * s.J + .75 * wAct + 2.6 * s.S, careU = .115 * (s.gdpS || N * 2.6) / N, soins = careU * careW * (P.soins == null ? .78 : P.soins), gSoin = careU * ((P.soins == null ? .78 : P.soins) - .78);
  const ctrl = .0030 * (s.gdpS || N * 2.6) * (pq('audit') - .3); // agents du contrôle fiscal
  const Gp = G.pubOp + ctrl + G.roads * P.fEntretien + soins;
  const abs = {}, sd = {}, Dd = {}, X = {}, D = {};
  // Tourisme : attractivité, prix, accès, revenu des voisins, congestion (Butler, 1980)
  const over = s.nights ? s.nights / 30 / Math.max(N, 200) : 0;
  const pull = 45;
  const attr = Math.max(0, G.attract * (1 + m('tour')) * (1 - .006 * s.poll) * (1 - .35 * smooth(.25, .9, over)) * (.6 + .4 * G.cov.secu));
  const pTour = (s.p.tourisme * .6 + s.p.commerce * .4) * (1 + P.tva) * (1 + P.sejour) / 1.215;
  const nights = attr * pull * Math.pow(acc / .75, .8) * Math.pow(pTour, -H.tourp) * (1 - .10 * (pq('meubles') - .2)) * season * worldD * (gw / E._gw0) * Math.pow(tr, -.6) * clamp(.35 + .65 * s.zeta.tourisme, .3, 1);
  s.nights = nights;
  const tSpend = nights * .13;                              // dépense totale (kƒ), taxes comprises
  const tNet = tSpend / ((1 + P.tva) * (1 + P.sejour));
  const sejour = tSpend - tSpend / (1 + P.sejour), tTva = tNet * P.tva;
  const tMix = { agri: .05, indus: .05, commerce: .28, bureaux: .02, tourisme: .60 };
  // Exportations : gravité + variétés (Krugman, 1980)
  const Xj = s.partners.map(() => 0), Mj = s.partners.map(() => 0);
  for (const k of SECT) {
    abs[k] = C[k] + Iloc * PRM.invMix[k] + Gp * PRM.pubMix[k];
    const sig = PRM.sigma[k], h = clamp(PRM.home[k] + m('home'), .02, .98);
    const a = h * Math.pow(s.p[k], 1 - sig), b = (1 - h) * Math.pow(pm[k], 1 - sig);
    sd[k] = a / (a + b);
    Dd[k] = abs[k] * sd[k] / s.p[k];
    let x = 0; const xs = [];
    if (PRM.open[k] > 0) {
      const size = s.Ystar[k] / (1 + s.Ystar[k] / (PRM.rival[k] * s.frontier));
      for (const j of s.partners) {
        const gj = gv(j) / E._gw0;
        const tj = j.our == null ? P.douane : j.our, ret = j.tar + .6 * Math.max(0, tj - .05); // réciprocité
        const rel = s.p[k] * tc * (1 + ret) / ((j.pr[k] || 1) * 1.22);
        const xj = j.emb ? 0 : (j.sanction > 0 ? 1 - .35 * Math.min(1, j.sanction / 24) : 1) * PRM.open[k] * size * gj * Math.pow(rel, -sig) * (acc / .75) * worldD * (1 + (j.deal ? .12 : j.div ? -.10 : 0)) * (1 + (j.rel - 50) * .003) * (1 + m('exp_' + k));
        xs.push(xj); x += xj;
      }
    }
    const xt = tNet * tMix[k] / s.p[k];
    X[k] = x + xt; D[k] = Dd[k] + X[k];
    o['xs_' + k] = xs;
  }

  /* --- 4. Production : le court côté du marché (Malinvaud ; Bénassy) ------- */
  const L = {}, Wc = {}, notional = {}, Hdes = {}, regime = {};
  const abat = clamp(1 - Math.exp(-(P.carbone / 160 + .75 * P.env)) + m('abat'), 0, .92);
  const cTax = {}, need = [0, 0, 0];
  const poolQ = LF.map(l => l * .985);
  for (const k of SECT) {
    const a = PRM.alpha[k], th = PRM.theta[k];
    let c = 0; for (let q = 0; q < 3; q++) c += th[q] * Math.pow(lc[q], 1 - sg);
    Wc[k] = Math.pow(c, 1 / (1 - sg));
    cTax[k] = PRM.emi[k] * ((1 - abat) * P.carbone / 1000 + .05 * abat * abat); // taxe + coût de dépollution
    const pn = Math.max(.05, s.p[k] - cTax[k]);
    const Hc = Math.pow(pn * A[k] * (1 - a) / Wc[k], 1 / a) * s.K[k];           // offre « classique »
    notional[k] = A[k] * Math.pow(s.K[k], a) * Math.pow(Hc, 1 - a);
    const Hk = Math.pow(D[k] * 1.01 / (A[k] * Math.pow(s.K[k], a)), 1 / (1 - a)); // offre « keynésienne »
    Hdes[k] = Math.min(Hc, Hk); regime[k] = Hk < Hc ? 'K' : 'C';
    const up = Hdes[k] > s.H[k];
    const v = (up ? .22 : .18) * (1 - .5 * P.epl) * (up ? 1 + .1 : 1);
    s.H[k] = Math.max(.02, s.H[k] + (Hdes[k] - s.H[k]) * v);
    L[k] = [0, 1, 2].map(q => th[q] * Math.pow(Wc[k] / lc[q], sg) * s.H[k] / (PRM.eff[q] * hoursF * effort[q]));
    for (let q = 0; q < 3; q++) need[q] += L[k][q];
  }
  // Rationnement par qualification, déclassement possible d'un cran
  const pub = G.pubJobs.map((x, q) => Math.min(x, poolQ[q] * .6));
  const avail = poolQ.map((x, q) => Math.max(0, x - pub[q]));
  for (let q = 0; q < 2; q++) {
    const lack = need[q] - avail[q], extra = avail[q + 1] - need[q + 1];
    if (lack > 0 && extra > 0) { const mv = Math.min(lack, extra * .4); avail[q] += mv; avail[q + 1] -= mv; }
  }
  const rat = need.map((x, q) => x > 0 ? Math.min(1, avail[q] / x) : 1), vide = o.vide = need.map((x, q) => Math.max(0, x - avail[q])); // postes que personne n'occupe
  const Y = {}, Q = {}, emp = {}; let contained = 0, keyn = 0, emTot = 0;
  const Eq = pub.slice();
  let wagebill = 0, GVA = 0, imports = 0, exportsN = 0, tariffs = 0, carbonRev = 0, emis = 0, pollCost = 0;
  const profits = {}, qTobin = {};
  let profitTot = 0, taxIS = 0, taxFoncPro = 0, invest = 0, subvCost = 0, netDiv = 0;
  const isGap = P.is - sum(s.partners.map(j => j.is)) / s.partners.length;
  const baseIS = clamp(1 - .8 * isGap, .4, 1.25) * civ;      // transfert de bénéfices et fraude
  const spread = E.spread(s, o);
  s.rate = PRM.rstar + spread;
  o.trade = {};
  for (const k of SECT) {
    const a = PRM.alpha[k], th = PRM.theta[k];
    let h = 0; const lq = L[k].map((l, q) => l * rat[q]);
    for (let q = 0; q < 3; q++) h += Math.pow(th[q], 1 / sg) * Math.pow(lq[q] * PRM.eff[q] * hoursF * effort[q], (sg - 1) / sg);
    h = Math.pow(h, sg / (sg - 1));
    Y[k] = A[k] * Math.pow(s.K[k], a) * Math.pow(h, 1 - a);
    Q[k] = Math.min(Y[k], D[k]);
    const z = D[k] > 0 ? Q[k] / D[k] : 1; s.zeta[k] += (z - s.zeta[k]) * .4;
    emp[k] = lq[0] + lq[1] + lq[2]; for (let q = 0; q < 3; q++) Eq[q] += lq[q];
    emTot += emp[k];
    if (rat[0] < .97 || rat[1] < .97 || (k === 'bureaux' && rat[2] < .97)) { contained += emp[k]; } else if (regime[k] === 'K') keyn += emp[k];
    // La demande intérieure non servie se reporte sur les importations
    const dom = Dd[k] * z * s.p[k], ex = X[k] * z * s.p[k];
    const mTotal = abs[k] - dom;                            // valeur droits compris
    let mBorder = 0;
    s.partners.forEach((j, i) => { const v = mTotal * mw[k][i], t = j.our == null ? P.douane : j.our; const b = v / (1 + t); Mj[i] += b; mBorder += b; tariffs += v - b; });
    if (!isFinite(mBorder)) mBorder = 0;
    const xs = o['xs_' + k]; xs.forEach((x, i) => { Xj[i] += x * z * s.p[k]; });
    delete o['xs_' + k];
    imports += mBorder; exportsN += ex;
    o.trade[k] = { x: ex, m: mBorder };
    const va = s.p[k] * Q[k]; GVA += va;
    const wb = lq[0] * w[0] + lq[1] * w[1] + lq[2] * w[2]; wagebill += wb;
    const em = PRM.emi[k] * Q[k] * (1 - abat); emis += em; carbonRev += em * P.carbone / 1000;
    const costs = cTax[k] * Q[k]; pollCost += costs;
    const fonc = P.fonc * .012 / 12 * s.K[k]; taxFoncPro += fonc;
    const ebe = va - wb * (1 + P.cot) - costs - fonc;
    const prof = ebe - PRM.delta / 12 * s.K[k];
    const tis = Math.max(0, prof) * P.is * baseIS; taxIS += tis;
    profits[k] = prof; profitTot += prof; netDiv += Math.max(0, prof - tis);
    // Investissement : q de Tobin marginal, coût d'usage du capital (Hall & Jorgenson ; Hayashi)
    const sub = (P.subvS === k ? P.subv : 0) + m('inv_' + k);
    const isT = P.is, zd = .6;
    const uc = (PRM.rstar + PRM.risk + PRM.pass * spread + PRM.delta + .012 * P.fonc) * (1 - isT * zd) / (1 - isT) * (1 - sub) / ((1 - .25 * .6) / (1 - .25)) * (1 + .15 * (P.env - .3) * (k === 'indus' ? 1 : .2)) * (1 - .25 * (m('conf') + s.conf) - .5 * s.cycle);
    const ucE = PRM.uc0 * Math.pow(uc / PRM.uc0, .7);
    const mrpk = a * Math.max(.02, s.p[k] - cTax[k]) * Q[k] / s.K[k] * 12;
    s.qs[k] += (clamp(mrpk / ucE * Math.exp(-H.lieu * isGap), 0, 3) - s.qs[k]) * .14; const qt = s.qs[k]; qTobin[k] = qt; // anticipations adaptatives
    const cap = G.Kcap[k] + PRM.Kmin;
    const gK = clamp(.05 * (qt - 1), -.005, .04);
    const fill = qt > 1 && cap > s.K[k] ? (.06 + .40 * Math.exp(-N / 400)) * (cap - s.K[k]) * Math.min(1, (qt - 1) * 4) : 0; // équipement des locaux neufs
    const K1 = Math.max(PRM.Kmin * .8, Math.min(s.K[k] + Math.max(s.K[k] * gK, fill), Math.max(cap, s.K[k] * .97)));
    const inv = Math.max(0, K1 - s.K[k] + PRM.delta / 12 * s.K[k]);
    subvCost += inv * (P.subvS === k ? P.subv : 0); invest += inv; s.K[k] = K1;
    const util = K1 / cap;
    s.demand[k] = qt > 1 ? clamp((qt - 1) * 2.2, 0, 1) * smooth(.55, .92, util) : clamp((qt - 1) * 2, -1, 0);
    // Prix : ajustement graduel à l'excès de demande, rigide à la baisse
    const gap = clamp(Math.log(Math.max(D[k], .01) / Math.max(Math.min(notional[k], Y[k] * 1.15), .01)), -.4, .5);
    s.p[k] = clamp(s.p[k] * Math.exp(gap > 0 ? .045 * gap : .032 * gap), .45, 2.6 * Math.max(1, pm[k] / 1.2));
    if (s.p[k] > pm[k] * 1.6 && k !== 'commerce') s.p[k] += (pm[k] * 1.6 - s.p[k]) * .1;
  }
  imports += Iext; s.partners.forEach((j, i) => { Mj[i] += Iext * mw.indus[i]; });
  s.Ystar = notional;

  /* --- 5. Salaires : courbe de Phillips augmentée / courbe de salaire ------ */
  // Au hameau, ceux qui n'ont pas d'emploi aident sur la terre de la famille au lieu d'être comptés chômeurs (Lewis, 1954). Cela s'efface quand la cité grandit.
  const uT = [0, 1, 2].map(q => clamp(1 - Eq[q] / Math.max(LF[q], 1), .005, .95)), ter = Math.min(.97, PRM.terre * Math.exp(-N / 450) + .3 * Math.exp(-N / 45)); // les toutes premières familles vivent presque entièrement de cueillette et de jardins
  o.aides = 0; for (let q = 0; q < 3; q++) { const x = ter * [1, .8, .4][q] * Math.max(0, LF[q] - Eq[q]); LF[q] -= x; o.aides += x; }
  const u = [0, 1, 2].map(q => clamp(1 - Eq[q] / Math.max(LF[q], 1), .005, .95));
  const nat = [.075, .055, .04].map((b, q) => clamp(b + .09 * (P.chom - .57) + .012 * epl + (q === 0 ? .03 * (P.rsa - .35) + 1.1 * exc : 0) + m('unat') + clamp(PRM.hyst * ((s.ul == null ? .075 : s.ul) - .075), -.008, .05), .02, .22));
  const piL = o.pi0 = s.piCpi || 0;
  for (let q = 0; q < 3; q++) {
    const press = clamp(.014 * Math.log(nat[q] / u[q]), -.007, .022);
    s.wm[q] = clamp(s.wm[q] * (1 + press + (.010 + (q === 0 ? m('w0') : 0)) / 12 + .45 * clamp(piL, -.01, .02)), .5, 60);
  }

  /* --- 6. Revenus, impôts, transferts -------------------------------------- */
  const LFt = sum(LF), Et = sum(Eq), U = LF.map((l, q) => Math.max(0, l - Eq[q]));
  const foncRes = rents * P.fonc, rentNet = Math.max(0, rents * (1 - .22) - foncRes);
  const tvaTh = TVA + tTva, tvaIn = tvaTh * Math.min(civ, 1 / (1 - PRM.ev0)); netDiv += tvaTh - tvaIn; // la TVA non reversée reste chez le commerçant
  const capInc = PRM.omega * netDiv + .7 * rentNet;         // revenus du capital des résidents
  const wealthTax = P.ifi / 12 * s.wealth[2]; s.wealthTaxFlight = .5 * s.wealthTaxFlight + .5 * P.ifi;
  const groups = [];                                        // distribution des revenus
  let IR = 0, trChom = 0, trRsa = 0, trFam = 0, trApl = 0, trUbi = 0, trRet = 0;
  const yd = [0, 0, 0, 0]; let wnetSum = 0;
  const wMean = Et > 0 ? (Eq[0] * w[0] + Eq[1] * w[1] + Eq[2] * w[2]) / Et : wBar;
  const kidsPer = s.J / Math.max(1, wAct);
  const rsaL = P.rsa * medInc;
  for (let q = 0; q < 3; q++) {
    const cap = capInc * PRM.own[q] * .82 / Math.max(1, s.A[q]);
    const gross = w[q] * effort[q] + cap;
    const t = E.atr(P, gross / wMean), net = gross * (1 - t); IR += Eq[q] * gross * t;
    wnetSum += Eq[q] * net;
    const rac = gSoin * (.75 + .5 * kidsPer);                // soins payés par la cité plutôt que par le ménage
    const fam = P.famille * kidsPer; trFam += P.famille * kidsPer * s.A[q];
    trUbi += P.ubi * s.A[q];
    const apl = q === 0 ? rentG[0] * P.apl : 0; trApl += apl;
    const aplP = apl / Math.max(1, s.A[q]);
    const cov = .7, bu = Math.max(rsaL, P.chom * w[q] * .85) + cap;
    const uA = U[q] * cov, uB = U[q] * (1 - cov), ina = s.A[q] - LF[q];
    trChom += uA * (bu - cap); trRsa += uB * rsaL + ina * rsaL * (q === 0 ? .7 : .35);
    const eff1 = 1 + .45 * kidsPer;                         // unités de consommation (approchées)
    groups.push([Eq[q] * (1 + kidsPer), (net + fam + P.ubi + aplP + rac) / eff1 * .82, q]);
    groups.push([uA * (1 + kidsPer), (bu + fam + P.ubi + aplP + rac) / eff1 * .9, q]);
    groups.push([uB * (1 + kidsPer), (rsaL + cap + fam + P.ubi + aplP + rac + .15) / eff1, q]);
    groups.push([ina * (1 + kidsPer), (rsaL * (q === 0 ? .7 : .35) + cap + fam + P.ubi + aplP + rac + .30 * net) / eff1, q]);
    yd[q] = Eq[q] * net + uA * bu + uB * (rsaL + cap) + ina * (rsaL * (q === 0 ? .7 : .35) + cap) + fam * s.A[q] + P.ubi * s.A[q] + apl;
  }
  const netMean = wnetSum / Math.max(1, Et);
  const pens = P.retr * netMean, capS = capInc * .18 / Math.max(1, s.S);
  const tS = Math.max(0, E.atr(P, (pens + capS) / wMean)); trRet = pens * s.S; IR += (pens + capS) * tS * s.S; trUbi += P.ubi * s.S;
  yd[3] = ((pens + capS) * (1 - tS) + P.ubi) * s.S; groups.push([s.S, (pens + capS) * (1 - tS) + P.ubi + gSoin * 2.6, 3]);
  yd[2] -= wealthTax;
  const pt = pq('peage'), peage = pt * N * .35 * 22 / 1000 * (1 - .22 * Math.min(1, pt / 2.5)); if (peage) for (let g = 0; g < 4; g++) yd[g] -= peage * [.28, .34, .28, .10][g];
  for (let g = 0; g < 4; g++) {
    s.yd[g] += (yd[g] - s.yd[g]) * .35;
    s.wealth[g] = Math.max(0, s.wealth[g] * (1 - (g === 2 ? .15 * s.wealthTaxFlight / 12 : 0)) + (yd[g] - consG[g]));
  }

  /* --- 7. Distribution : Gini, pauvreté, déciles ---------------------------- */
  const pts = [];
  for (const [n, y] of groups) if (n > 0) for (const z of Z) pts.push([n / Z.length, Math.max(.02, y) * Math.exp(.30 * z - .045)]);
  pts.sort((a, b) => a[1] - b[1]);
  let tn = 0, ty = 0; for (const x of pts) { tn += x[0]; ty += x[0] * x[1]; }
  let cn = 0, cy = 0, gini = 1, med = 0; const dec = [], lor = [[0, 0]];
  for (const x of pts) {
    const cy1 = cy + x[0] * x[1]; gini -= x[0] / tn * (cy + cy1) / ty; cn += x[0]; cy = cy1;
    if (!med && cn >= tn / 2) med = x[1];
    while (dec.length < 9 && cn >= tn * (dec.length + 1) / 10) dec.push(x[1]);
    if (cn / tn >= lor.length / 20) lor.push([cn / tn, cy / ty]);
  }
  let poor = 0; for (const x of pts) if (x[1] < .6 * med) poor += x[0];
  o.gini = gini; o.pov = poor / tn; o.dec = dec; o.lorenz = lor; o.d9d1 = dec[8] / dec[0];
  s.medInc = medInc + (med - medInc) * .15; o.median = med;

  /* --- 8. Budget ------------------------------------------------------------ */
  const pubW = pub[0] * w[0] + pub[1] * w[1] + pub[2] * w[2];
  const rev = {
    ir: IR, cot: (wagebill + pubW) * P.cot, is: taxIS, tva: tvaIn, peage, fonc: foncRes + taxFoncPro,
    douane: tariffs, carbone: carbonRev, sejour, ifi: wealthTax, autres: E.dotation(N) * (G.px || 1) * (G.dot == null ? 1 : G.dot) + m('rev') * N / 1000 }; // dotation de l'Archipel aux petites cités
  const rdBase = .06 * s.p.bureaux * Q.bureaux + .03 * s.p.indus * Q.indus;
  const rd = rdBase * (1 + 1.1 * P.rd / (1 - Math.min(P.rd, .8) * .5));
  const interest = s.debt * s.rate / 12;
  // Prêts des cités voisines : annuités constantes
  let loanInt = 0, amort = 0;
  for (const l of s.loans) {
    if (l.pause > 0) { l.pause--; l.left += l.left * l.rate / 12; continue; }
    const i = l.left * l.rate / 12, a = Math.min(l.left * nd, l.pay - i); l.left -= a; loanInt += i; amort += a;
  }
  if (nd === 1) E.settle(s, o);
  const spend = {
    salaires: pubW * (1 + P.cot), fonct: G.pubOp + ctrl, entretien: G.roads * P.fEntretien,
    retraites: trRet, soins, chomage: trChom, rsa: trRsa, famille: trFam, apl: trApl, ubi: trUbi,
    aides: rd * P.rd + subvCost, interets: interest + loanInt, lois: Math.max(0, m('cost')) * N / 1000 };
  const T = sum(Object.values(rev)), Gt = sum(Object.values(spend));
  const bal = T - Gt, cash1 = s.cash + (bal - amort) / nd; o.amort = amort;
  // Trésorerie négative : emprunt d'urgence si le marché est ouvert, sinon arriérés de paiement
  if (cash1 < 0) {
    if (s.exclu <= 0 && E.debtTotal(s) < 2.6 * (s.gdpS || 1e3) * 12) { s.debt += -cash1 * 1.01 * nd; s.cash *= 1 - nd; o.forced = true; }
    else { s.cash += bal - amort; o.arrears = -cash1; s.credit.missed++; s.credit.score = Math.max(0, s.credit.score - .8); }
  } else { s.cash += bal - amort; if (s.loans.length || s.debt > 0) { s.credit.onTime++; s.credit.score = Math.min(100, s.credit.score + .06); } }
  if (s.exclu > 0) s.exclu--;
  s.conf *= .975;                                           // la confiance se reconstruit lentement
  o.gap = ev / (1 - ev) * (taxIS + tvaIn); // ce que la fraude coûte chaque mois
  o.rev = rev; o.spend = spend; o.T = T; o.G = Gt; o.bal = bal; o.interest = interest;

  /* --- 9. Comptes nationaux --------------------------------------------------- */
  const Gc = pubW * (1 + P.cot) + Gp;
  const Cm = Ctot;
  o.C = Cm; o.I = I; o.Gc = Gc; o.X = exportsN + sejour + tTva; o.M = imports;
  o.gdpProd = GVA + pubW * (1 + P.cot) + rents + tvaTh + sejour + tariffs;
  o.gdpExp = o.C + o.I + o.Gc + o.X - o.M;
  o.gdp = o.gdpProd; s.gdpS = s.gdpS ? s.gdpS + (o.gdp - s.gdpS) * .15 : o.gdp;
  o.gdpA = s.gdpS * 12; o.gdppc = o.gdpA / N; o.debtR = E.debtTotal(s) / o.gdpA; o.balR = bal * 12 / o.gdpA; s.balS += (o.balR - s.balS) * .08; o.balS = s.balS; o.taxR = T / o.gdp;
  o.va = {}; for (const k of SECT) o.va[k] = s.p[k] * Q[k]; o.va.public = pubW * (1 + P.cot); o.va.logement = rents;
  o.Xj = Xj; o.Mj = Mj; o.tSpend = tSpend; o.nights = nights; o.over = over;
  o.emp = emp; o.empPub = sum(pub); o.L = Et; o.LF = LFt; o.u = 1 - Et / LFt; o.uq = u; o.LFq = LF; o.w = w.slice(); o.wMean = wMean;
  o.q = qTobin; o.profits = profits; o.D = D; o.Y = Y; o.notional = notional; o.rat = rat;
  o.regime = contained > .45 * emTot ? 'contenu' : keyn > .5 * emTot ? 'keynesien' : 'classique';
  o.regShare = { keynesien: keyn / (emTot || 1), contenu: contained / (emTot || 1), classique: Math.max(0, 1 - (keyn + contained) / (emTot || 1)) };
  s.ul = s.ul == null ? o.u : s.ul + (o.u - s.ul) / 30; o.ul = s.ul; // mémoire du chômage : deux à trois ans (Yagan, 2019)
  o.uDec = { frict: Math.min(o.u, .045), keyn: Math.max(0, o.u - .045) * keyn / (emTot || 1), class: Math.max(0, o.u - .045) * (1 - keyn / (emTot || 1)) };

  /* --- 10. Prix à la consommation --------------------------------------------- */
  let cpi = 0; const ws = PRM.shares[1];
  for (const k of SECT) cpi += ws[k] * .74 * (sd[k] * s.p[k] + (1 - sd[k]) * pm[k]) * (1 + tvaS(k));
  cpi += .26 * Rpaid / PRM.R0;
  if (s.cpi) { const pi = Math.log(cpi / s.cpi); s.piCpi = (s.piCpi || 0) * .7 + pi * .3; }
  s.cpi = cpi; o.cpi = cpi; o.infl = .02 + clamp((s.piCpi || 0) * 12, -.2, .5);

  /* --- 11. Investissement, savoir, pollution ------------------------------------ */
  const hInv = s.Hinv || 0; s.Iprev = s.Iprev * .9 + .1 * (invest + hInv); s.Hinv = 0;
  // Croissance endogène : R&D, université, rattrapage (Romer ; Nelson & Phelps)
  const rdI = rd / Math.max(o.gdp, 1); o.rd = rdI;
  s.know = clamp(s.know + (.0022 * Math.sqrt(rdI / .03) * (.6 + .8 * G.univ) * (.6 + hc) - .0011 - .003 * s.know) * .6 + m('know') / 12, -.1, .8);
  const traffic = N * .010 * (1 - .55 * G.cov.transport) * (1 - .3 * m('velo'));
  const flow = (emis * .55 + traffic + G.dirty) / (1 + G.trees * .0004);
  const density = flow / Math.pow(Math.max(G.tilesRes, 30), .85) * 2.0;
  s.poll = clamp(s.poll + (clamp(density, 0, 100) - s.poll) * .06, 0, 100);
  o.emis = emis + traffic * .4 + G.dirty; o.poll = s.poll; o.abat = abat;

  /* --- 12. Logement ---------------------------------------------------------------- */
  const yR = o.median / 1.3 / s.frontier;
  const hd = Math.pow(clamp(yR, .5, 2.5), .35) * Math.pow(s.R / (PRM.R0 * s.frontier), -.35) * (1 + .5 * P.apl * .45);
  const meub = clamp(.35 * over * (1 - pq('meubles')), 0, .08), hs = G.housing * (1 - meub); o.meub = meub; // logements retirés aux habitants
  const occ = N * hd / Math.max(hs, 1); o.occ = N / Math.max(G.housing, 1); o.occD = occ;
  s.R = clamp(s.R * (1 + clamp(.07 * (occ + Math.min(.3, .6 * (s.file || 0) / Math.max(hs, 1)) - .95), -.012, .03)), .1, 4); // les familles qui attendent font aussi monter les loyers
  const cost = PRM.Hcost * (1 + .30 * P.constr) * (.75 + .25 * s.p.indus) * (1 + .45 * P.hlm);
  const qH = Rpaid * 12 * (1 - P.fonc * .4 - .24) * (1 + m('housing')) / (cost * (PRM.rstar + PRM.pass * spread + .037)); o.qH = qH;
  o.burden = sum(rentG) / Math.max(1, sum(yd)); o.burdenQ1 = rentG[0] / Math.max(1, yd[0]);

  /* --- 13. Démographie et migrations (Harris & Todaro ; Rosen & Roback ; Tiebout) ---- */
  const life = 80 + 5 * (G.cov.sante - .5) + 4 * ((P.soins == null ? .78 : P.soins) - .78) - .03 * s.poll;
  const births = wAct * .0245 / 12 * (1 + .9 * P.famille) * (1 - .5 * clamp(o.burden - .27, 0, .4)) * (1 + m('natal'));
  const grow = s.J / 240, die = s.S / Math.max(60, (life - P.age) * 12) * (1 + m('deces'));
  const eduQ = clamp(G.cov.edu * (.6 + .4 * P.fEdu), 0, 1.2);
  const mix = [0, 0, 0]; mix[2] = clamp((.06 + .26 * eduQ + .14 * G.univ) * (1 + m('mob')), 0, .6); mix[1] = clamp(.28 + .16 * eduQ, 0, .5); mix[0] = 1 - mix[1] - mix[2];
  const outA = s.A.map(a => a / ((P.age - 20) * 12));
  s.J += births - grow; s.S += sum(outA) - die;
  for (let q = 0; q < 3; q++) s.A[q] += grow * mix[q] - outA[q];
  const train = .0006 * (P.fEdu * G.cov.edu + m('form')); const up1 = s.A[0] * train; s.A[0] -= up1; s.A[1] += up1;

  const need1 = smooth(300, 6000, N);                       // exigences croissantes avec la taille
  const lack = c => clamp(.25 + .45 * need1 - c, -.4, .7);
  const serv = -(.30 * lack(G.cov.edu) + .32 * lack(G.cov.sante) + .22 * lack(G.cov.secu) + .16 * lack(G.cov.culture) + .15 * lack(G.cov.vert));
  const amen = G.amenity + m('amen') - .006 * s.poll - .25 * G.commute - .10 * smooth(.3, 1, over) - .5 * (1 - short);
  let mig = 0; const migQ = [0, 0, 0]; o.V = [];
  const pion = Math.exp(-N / 500);                          // terres à prendre : un lieu qui se fonde attire au-delà de sa taille, s'il y a du travail
  const pol = [.4, 1, 1.3][P.immig] * (1 + m('mig'));
  const vac = Math.max(0, hs * .985 - (s.J + sum(s.A) + s.S));
  const partA = .5 * s.partners.reduce((a, j) => a + j.amen, 0) / s.partners.length;
  const nA = sum(s.A), att = o.att = { rev: 0, serv: .55 * serv, cadre: .60 * amen - partA, riv: -.35 * Math.log(ri), V: 0 }; // ce qui attire ou retient, moyenne des trois qualifications
  for (let q = 0; q < 3; q++) {
    const x = w[q] / wMean, net = w[q] * (1 - E.atr(P, x));
    const ey = (1 - u[q]) * net + u[q] * Math.max(rsaL, P.chom * w[q] * .8) + P.ubi;
    const ref = [1.72, 2.25, 3.55][q] * s.frontier;
    const V = .48 * Math.log(ey / cpi / ref) + 0.10 + .55 * serv + .60 * amen - partA - (q === 2 ? 2.2 * P.ifi : 0) - .12 * Math.max(0, (o.debtR || 0) - .7) + .25 * s.conf - (s.cash < 0 ? .10 : 0) - .35 * Math.log(ri) + m('V') + m('V' + q);
    o.V[q] = V; att.V += V * s.A[q] / nA; att.rev += .48 * Math.log(ey / cpi / ref) * s.A[q] / nA;
    const sel = P.immig === 0 ? [.5, .8, 1.3][q] : P.immig === 1 ? [.8, 1, 1.3][q] : 1;
    const inn = (s.A[q] * .0125 + [2.6, 1.8, .8][q] + [14, 9, 3][q] * pion * clamp(1.3 - 3 * uT[q], .2, 1.1) + PRM.appel * vide[q]) * Math.exp(1.7 * Math.min(V, .5)) * pol * sel, out = s.A[q] * .0042 * Math.exp(-2 * Math.max(V, -1));
    const mv = inn - out;
    migQ[q] = mv; mig += mv;
  }
  const ask = Math.max(0, sum(migQ.map(x => Math.max(0, x))) * 1.45); o.migAsk = ask;
  const lim = ask > 0 ? Math.min(1, vac * .5 / ask) : 1;
  mig = 0;
  for (let q = 0; q < 3; q++) {
    const mv = migQ[q] > 0 ? migQ[q] * lim : migQ[q];
    s.A[q] = Math.max(1, s.A[q] + mv); s.J = Math.max(1, s.J + mv * .35); s.S = Math.max(1, s.S + mv * .10); mig += mv * 1.45;
  }
  o.mig = mig; o.births = births; o.deaths = die; o.pop = s.J + sum(s.A) + s.S; o.dep = s.S / wAct;
  // Bâtir : le loyer paie-t-il le chantier ? Et des familles attendent-elles un toit ? Là où le terrain est libre,
  // l'offre suit la demande au prix coûtant (Glaeser & Gyourko, 2018)
  const file = o.file = s.file = ask * (1 - lim), prix = clamp((qH - 1) * 1.6, -1, 1) * (qH > 1 ? smooth(.80, .97, o.occ + .5 * Math.min(ask / Math.max(N, 1), .1)) : 1);
  s.demand.R = Math.max(prix, clamp(file / (N * .045 + 16), 0, 1) * smooth(.70, .92, qH));
  o.demand = Object.assign({}, s.demand);

  /* --- 14. Bien-être et satisfaction (aversion aux pertes : Kahneman & Tversky) ------- */
  const cap = pers.map((n, g) => (yd[g] / Math.max(1, n) + gSoin * (g === 3 ? 2.6 : .68)) / cpi);
  if (!s.ref) s.ref = cap.slice();
  const crime = clamp(.5 * o.u + .6 * o.pov + .25 * smooth(500, 20000, N) - .35 * G.cov.secu * P.fSecu, 0, 1); o.crime = crime;
  for (let g = 0; g < 4; g++) {
    const d = Math.log(cap[g] / s.ref[g]); s.ref[g] += (cap[g] - s.ref[g]) * .035;
    const uu = g < 3 ? u[g] : .04;
    const sp = {
      'Pouvoir d\'achat (évolution)': 70 * (d > 0 ? d : 2 * d),
      'Niveau de vie': 14 * Math.log(cap[g] / ([1.0, 1.3, 2.2, 1.35][g] * s.frontier)),
      'Services publics': 48 * serv,
      'Emploi': g < 3 ? -95 * clamp(uu - .07, -.03, .4) : -95 * clamp(uu - .07, -.03, .4) * .6,
      'Logement': -60 * clamp((g < 3 ? rentG[g] / Math.max(1, yd[g]) : rentG[3] / Math.max(1, yd[3])) - .28, -.05, .3) + 6 * (o.rentShort > 0 ? -o.rentShort * 4 : 0),
      'Cadre de vie et pollution': 26 * amen - .28 * s.poll,
      'Inégalités': -40 * clamp(o.gini - .30, -.05, .3) * [1.2, .8, .2, .8][g],
      'Sécurité': -26 * crime,
      'Droits et règles sociales': (g === 3 ? 30 * (P.retr - .52) : 0) + (g === 3 ? 34 : 16) * ((P.soins == null ? .78 : P.soins) - .78) - (g < 2 ? 2.2 * (P.age - 64) : 0) - (g < 3 ? .5 * (P.heures - 35) : 0) + (g === 0 ? 10 * (P.rsa - .35) + 12 * (P.smic - .58) : 0) + (g === 2 ? 14 * (hc - .3) : 0),
      'Lois et événements': m('sat') + m('sat' + g),
      'Confiance et finances': 10 * s.conf - 55 * (1 - short) - (s.cash < 0 ? (g === 3 ? 18 : 10) : 0) // salaires et pensions versés en retard
    };
    const v = 57 + sum(Object.values(sp)); (o.satParts = o.satParts || [])[g] = sp;
    s.sat[g] += (clamp(v, 2, 98) - s.sat[g]) * .10;
  }
  let qAvg = 0, qw = 0; for (const k of SECT) { qAvg += Math.min(qTobin[k], 2) * s.K[k]; qw += s.K[k]; }
  const vB = 50 + 45 * (qAvg / qw - 1) - 40 * (P.is - .25) - 22 * (P.cot - .28) - 12 * (P.env - .3) - 10 * epl - 7 * (pq('audit') - .3) - 60 * (1 - short) + m('satB') + 20 * (s.infra - 1) + 45 * s.conf;
  s.satB += (clamp(vB, 2, 98) - s.satB) * .1;
  o.sat = s.sat.slice(); o.satB = s.satB; o.serv = serv; o.amen = amen;
  o.satAvg = (pers[0] * s.sat[0] + pers[1] * s.sat[1] + pers[2] * s.sat[2] + pers[3] * s.sat[3]) / sum(pers);
  o.pers = pers; o.rate = s.rate; o.know = s.know; o.hc = hc; o.infra = s.infra; o.p = Object.assign({}, s.p); o.pm = pm; o.R = s.R; o.season = season;
  o.K = Object.assign({}, s.K); o.short = short; o.cycle = s.cycle; o.real = cap;
  s.out = o;
  return o;
};

/* ============================================================================
   UN JOUR D'ÉCONOMIE
   Les équations sont mensuelles. Chaque jour, on calcule le mois qui s'annonce et
   l'on parcourt un trentième du chemin (schéma d'Euler) : tout avance en continu, et une
   réforme agit dès le lendemain. Les chocs sont tirés une fois par mois.
   ========================================================================== */
const blend = (a, b, f) => { for (const k in b) { const x = a[k], y = b[k]; if (typeof y === 'number' && typeof x === 'number') { if (x !== y) a[k] = x + (y - x) * f; } else if (y && x && typeof y === 'object' && typeof x === 'object') blend(x, y, f); else a[k] = y; } };
E.day = function (s, G, P, opt) {
  const n = (opt && opt.n) || 30, out = s.out; delete s.out; const c = JSON.parse(JSON.stringify(s)); s.out = out;
  const o = E.step(c, G, P, Object.assign({ eps: 0 }, opt, { n })); delete c.out;
  blend(s, c, 1 / n); E.settle(s, o); s.out = o; return o;
};
/* Fin de mois : les compteurs retombent sur des entiers */
E.monthEnd = function (s) {
  s.t = Math.round(s.t); s.exclu = Math.max(0, Math.round(s.exclu)); s.credit.onTime = Math.round(s.credit.onTime); s.credit.missed = Math.round(s.credit.missed);
  for (const j of s.partners) j.sanction = Math.max(0, Math.round(j.sanction || 0)); for (const l of s.loans) l.pause = Math.max(0, Math.round(l.pause || 0));
};
/* Prêts soldés */
E.settle = function (s, o) { s.loans = s.loans.filter(l => { if (l.left > .5) return true; if (l.id === 'caisse') return false; s.credit.score = Math.min(100, s.credit.score + 4); const j = s.partners.find(x => x.id === l.id); if (j) j.rel = Math.min(100, j.rel + 4); (o.repaid = o.repaid || []).push(l.id); return false; }); };

/* ============================================================================
   DETTE SOUVERAINE
   Prime de risque : dette, déficit récent, historique (Reinhart, Rogoff & Savastano, 2003 ;
   Cruces & Trebesch, 2013), arriérés. Le défaut est possible mais coûteux
   (Eaton & Gersovitz, 1981 ; Arellano, 2008).
   ========================================================================== */
E.debtTotal = s => s.debt + s.loans.reduce((a, l) => a + l.left, 0);
E.riskParts = function (s) {
  const g = s.gdpS ? s.gdpS * 12 : 1e4, d = E.debtTotal(s) / g;
  let hist = 0;                                             // un défaut pèse plus s'il est récent et si la perte infligée est forte
  for (const x of s.credit.defaults) hist += (.010 + .060 * x.cut) * Math.min(1, .5 + 1.5 * (x.size || 0)) * Math.exp(-(s.t - x.t) / 72);
  return {
    base: .006 + (s.cred || 0),                             // les prêteurs exigent plus d'une cité jugée fragile
    dette: .012 * d + .05 * Math.pow(Math.max(0, d - .7), 1.6),
    deficit: .22 * Math.max(0, -s.balS - .02),
    historique: hist + .00022 * (60 - s.credit.score),
    arrieres: s.cash < 0 ? .03 : 0
  };
};
E.spread = s => clamp(sum(Object.values(E.riskParts(s))) + (s.stress || 0), .002, .22);

/* Conditions proposées par une cité voisine */
E.loanOffer = function (s, id, amount, years) {
  const j = s.partners.find(x => x.id === id), g = s.gdpS ? s.gdpS * 12 : 1e4, k = E.riskParts(s);
  const owed = s.loans.filter(l => l.id === id).reduce((a, l) => a + l.left, 0);
  const burned = s.credit.defaults.filter(x => x.id === id).reduce((a, x) => a + x.cut * Math.exp(-(s.t - x.t) / 120), 0);
  const parts = {
    'Taux sans risque': PRM.rstar + .006 + (s.cred || 0), 'Dette publique': k.dette, 'Déficit récent': k.deficit, 'Historique de paiement': k.historique + k.arrieres,
    'Relations avec le prêteur': .00045 * (55 - j.rel), 'Durée du prêt': .0006 * years,
    'Concentration du risque': .02 * (owed + amount) / g, 'Contentieux avec ce prêteur': .10 * burned
  };
  const rate = Math.max(.004, sum(Object.values(parts)));
  const max = Math.max(0, Math.min(.03 * j.gdp, g * clamp(.10 + .006 * (j.rel - 30) + .003 * (s.credit.score - 40), 0, .6)) - owed);
  let no = null;
  if (j.emb) no = "Embargo en cours : aucun prêt possible.";
  else if (burned > .12) no = "Refus : votre dernier défaut envers cette cité n'est pas oublié.";
  else if (s.exclu > 0) no = "Refus : vous êtes exclu du crédit pendant encore " + Math.ceil(s.exclu) + " mois.";
  else if (j.rel < 30) no = "Refus : relations trop dégradées.";
  else if (max < 50) no = "Refus : plafond d'exposition atteint.";
  else if (rate > .16) no = "Refus : risque de défaut jugé trop élevé.";
  const n = years * 12, i = rate / 12;
  return { ok: !no && amount <= max, no: no || (amount > max ? "Montant supérieur au plafond accordé." : null), rate, parts, max, pay: amount * i / (1 - Math.pow(1 + i, -n)), owed };
};
E.borrow = function (s, id, amount, years) {
  const f = E.loanOffer(s, id, amount, years); if (!f.ok) return f;
  s.loans.push({ n: s.loanSeq++, id, amount, left: amount, rate: f.rate, pay: f.pay, t: s.t, years, pause: 0 }); s.cash += amount; return f;
};
E.prepay = function (s, n) { const l = s.loans.find(x => x.n === n); if (!l || s.cash < l.left) return false; s.cash -= l.left; l.left = 0; return true; };

/* Défaut. cible : numéro de prêt ou 'marche' ; cut : part de la créance effacée.
   Une restructuration négociée (cut ≤ 0,5) coûte moins cher qu'une répudiation. */
/* Dette de marché : émission et rachat volontaires */
E.issueMax = s => s.exclu > 0 ? 0 : Math.max(0, .15 * (s.gdpS || 1e3) * 12, 0) * (E.debtTotal(s) < 1.6 * (s.gdpS || 1e3) * 12 ? 1 : 0);
E.issue = function (s, x) { x = Math.min(x, E.issueMax(s)); if (x <= 0) return 0; s.debt += x * 1.01; s.cash += x; return x; }; // 1 % de frais d'émission
E.redeem = function (s, x) { x = Math.min(x, s.debt, Math.max(0, s.cash)); if (x <= 0) return 0; s.debt -= x; s.cash -= x; return x; };

E.defaultCost = function (s, target, cut) {
  const g = s.gdpS ? s.gdpS * 12 : 1e4, l = target === 'marche' ? null : s.loans.find(x => x.n === target), am = l ? l.left : s.debt, size = am / g;
  return { amount: am, saved: am * cut, exclu: Math.round(12 + 60 * cut + 40 * Math.min(1, size) * cut), rel: Math.round(12 + 55 * cut), others: Math.round(3 + 12 * cut), conf: -(.03 + cut * Math.min(.5, .05 + .55 * size)), sanction: l ? Math.round(12 + 48 * cut) : 0, score: Math.round(10 + 45 * cut), lender: l ? l.id : null };
};
E.defaultOn = function (s, target, cut) {
  const c = E.defaultCost(s, target, cut); if (c.amount <= 0) return null;
  if (c.lender) { const l = s.loans.find(x => x.n === target); l.left *= 1 - cut; l.pay *= 1 - cut; if (cut >= .99) s.loans = s.loans.filter(x => x !== l); }
  else { s.debt *= 1 - cut; const home = .5 * c.saved;      // la moitié de la dette de marché est détenue par les épargnants locaux
    s.wealth[2] = Math.max(0, s.wealth[2] - home * .7); s.wealth[3] = Math.max(0, s.wealth[3] - home * .3); s.sat[3] = Math.max(2, s.sat[3] - 22 * cut); s.sat[2] = Math.max(2, s.sat[2] - 16 * cut); }
  for (const j of s.partners) { const me = j.id === c.lender; j.rel = clamp(j.rel - (me ? c.rel : c.others), 0, 100); if (me) { j.sanction = (j.sanction || 0) + c.sanction; j.deal = false; j.our = null; j.tar = Math.min(.5, j.tar + .06 + .12 * cut); } }
  s.credit.defaults.push({ t: s.t, cut, id: c.lender || 'marche', amount: c.saved, size: c.amount / (s.gdpS * 12) }); s.credit.score = Math.max(0, s.credit.score - c.score);
  s.exclu = Math.max(s.exclu, c.exclu); s.conf = Math.max(-1, s.conf + c.conf); s.satB = Math.max(2, s.satB - (8 + 30 * Math.min(1, c.amount / (s.gdpS * 12))) * cut);
  return c;
};
/* Moratoire négocié : un an de pause, intérêts capitalisés */
E.moratorium = function (s, n) { const l = s.loans.find(x => x.n === n); if (!l || l.pause > 0) return false; const j = s.partners.find(x => x.id === l.id); if (!j || j.rel < 35) return false; l.pause = 12; l.rate += .005; const i = l.rate / 12, m = Math.max(24, l.years * 12 - (s.t - l.t)); const f = l.left * Math.pow(1 + i, 12); l.pay = f * i / (1 - Math.pow(1 + i, -m)); s.credit.score = Math.max(0, s.credit.score - 5); j.rel -= 5; return true; };

E.rating = function (s) {
  const x = E.spread(s);
  return x < .010 ? 'AAA' : x < .014 ? 'AA' : x < .018 ? 'A' : x < .026 ? 'BBB' : x < .04 ? 'BB' : x < .07 ? 'B' : 'CCC';
};

/* ---------- Simulation contrefactuelle ------------------------------------------
   Rejoue l'économie avec et sans la réforme. La carte est approchée : l'offre de
   locaux et de logements réagit à la demande s'il reste des terrains à bâtir.      */
E.simulate = function (s0, G0, P, months, every) {
  const s = JSON.parse(JSON.stringify(s0, (k, v) => k === 'out' ? undefined : v));
  const G = JSON.parse(JSON.stringify(G0)); const res = []; let o;
  // charge budgétaire publique : suit les curseurs de dépenses
  E.scalePublic(G, G0.P0 || P, P);
  const N0 = s.J + sum(s.A) + s.S;
  for (let i = 1; i <= months; i++) {
    if (G.opFix != null) G.pubOp = G.opFix + (s.J + sum(s.A) + s.S) * .035 * (G.px || 1) + s.gdpS * G.opGdp; // frais généraux : suivent la population et le PIB
    o = E.step(s, G, P);
    for (const k of SECT) if (s.demand[k] > 0) G.Kcap[k] *= 1 + (G.free[k] ? .03 : .006) * s.demand[k];
    if (s.demand.R > 0) { const add = G.housing * (G.free.R ? .022 : .004) * s.demand.R * (1 - .6 * P.loyers); G.housing += add; s.Hinv = add * PRM.Hcost; }
    const n = o.pop / N0; G.pubJobs = G.pubJobs.map((x, q) => x * (1 + 0)); if (n > 0 && i === 1) void n;
    if (!every || i % every === 0 || i === months) res.push(o);
  }
  return { path: res, end: o, state: s };
};
E.scalePublic = function (G, Pa, Pb) {
  if (!G.svc) return;
  const j = G.pubJobs.slice(); let op = 0; const c = G.cov, f = { edu: 'fEdu', sante: 'fSante', secu: 'fSecu', culture: 'fCulture', autre: 'fEntretien' };
  for (const k in G.svc) { const x = G.svc[k], r = (Pb[f[k]] || 1) - (Pa[f[k]] || 1); for (let q = 0; q < 3; q++) j[q] += x.jobs[q] * r; op += x.op * r; }
  G.pubJobs = j; G.pubOp += op; if (G.opFix != null) G.opFix += op;
  for (const k of ['edu', 'sante', 'secu', 'culture']) { const a = Pa[f[k]], b = Pb[f[k]]; c[k] = clamp(c[k] * Math.pow(b / a, .5), 0, 1.2); }
};

/* Courbe de Laffer : recettes totales selon le taux d'un impôt, à horizon donné */
E.laffer = function (s, G, P, key, months, n) {
  const d = E.POLICY[key], pts = []; n = n || 11;
  for (let i = 0; i < n; i++) {
    const P2 = Object.assign({}, P); P2[key] = d.min + (d.max - d.min) * i / (n - 1);
    const r = E.simulate(s, G, P2, months || 48, 0).path.slice(-6);
    let own = 0, tot = 0; const rk = { ir: 'ir', cot: 'cot', is: 'is', tva: 'tva', fonc: 'fonc', douane: 'douane', carbone: 'carbone', sejour: 'sejour', ifi: 'ifi', peage: 'peage' }[key];
    for (const x of r) { own += x.rev[rk] / r.length; tot += x.T / r.length; }
    pts.push({ x: P2[key], own, tot });
  }
  return pts;
};

E._p0 = E.defaultPolicy();
E._gw0 = E.defaultPartners().reduce((a, j) => a + j.gdp / Math.pow(j.dist, 1.1), 0);

root.Econ = E;
if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
