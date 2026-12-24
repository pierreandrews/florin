/* ============================================================================
   FLORIN — Paliers : la cité s'ouvre par étapes, à mesure qu'elle se peuple
   ----------------------------------------------------------------------------
   Un hameau n'a ni Conseil ni ministre des Finances. Chaque palier ajoute une seule
   idée nouvelle : ses outils, son panneau, ses jauges, puis une courte leçon (tuto.js).
   Ne dépend pas de l'affichage (testable avec node).
   ========================================================================== */
(function (root) {
'use strict';
const D = root.Data || require('./data.js'), P = root.Prog || require('./progres.js');

/* pop : habitants nécessaires ; age : âge nécessaire ; mois : délai depuis cet âge ; si : ouverture anticipée.
   Ce qu'il ouvre : pan (panneaux), cat (outils), zone, route, dem (barres de demande), hud (jauges), sli (leviers), fn (vie du jeu). */
D.PAL = [
  { id: 'rues', pop: 0, camp: 1, n: 'La première maison', ic: 'maison', d: 'Une terre vide, un chemin, des maisons. Rien d\'autre pour l\'instant.', pan: ['chemin', 'installe', 'options', 'aide'], cat: ['route', 'zone'], zone: ['R1'], route: [1], dem: ['R'], hud: ['pop', 'cash'], l: ['Chemins', 'Maisons'] },
  { id: 'champs', pop: 10, camp: 1, n: 'De quoi manger', ic: 'plante', d: 'La cueillette et la pêche ne nourriront pas tout le monde. Les familles demandent des terres à cultiver.', zone: ['A'], dem: ['agri'], l: ['Champs'] },
  { id: 'ateliers', pop: 26, camp: 1, n: 'Les premiers métiers', ic: 'usine', d: 'Un menuisier, une forgeronne, un tonnelier : ils cherchent un toit pour leurs outils, pas trop près des chambres.', zone: ['I'], dem: ['indus'], l: ['Ateliers'] },
  { id: 'mairie', pop: 45, camp: 1, n: 'Une mairie', ic: 'conseil', d: 'Les décisions se prennent encore sur une souche. Il est temps d\'avoir une porte où frapper.', cat: ['x'], l: ['Hôtel de ville'] },
  { id: 'jardins', pop: 86, bes: 'mairie', n: 'Embellir', ic: 'vert', d: 'Quelques arbres devant les portes, et vous qui descendez dans la rue pour saluer tout le monde.', pan: ['societe'], cat: ['vert'], hud: ['sat'], fn: ['marche'], l: ['Jardins et plantations', 'Sortir à pied', 'Le moral des habitants'] },
  { id: 'voisins', pop: 100, n: 'Faire connaissance', ic: 'voisins', d: 'Six cités vivent autour de vous et personne ne s\'est encore présenté. À vous d\'organiser la rencontre.', pan: ['agenda', 'voisins'], fn: ['agenda'], l: ['Votre agenda', 'Les cités voisines', 'Une rencontre à organiser'] },
  { id: 'ecole', pop: 120, n: 'Apprendre', ic: 'edu', d: 'Les enfants sont assez nombreux pour remplir une classe. Un hameau instruit devient une cité riche.', cat: ['edu'], fn: ['inau'], l: ['Écoles et savoir', 'Inaugurations'] },
  { id: 'courrier', pop: 140, n: 'Le courrier du matin', ic: 'journal', d: 'On vous écrit : demandes, offres, querelles de clôture. Il faudra trancher, et dans les temps.', pan: ['journal'], fn: ['mail'], l: ['Dossiers à trancher', 'Journal', 'Fiches « Comprendre »'] },
  { id: 'eau', pop: 160, n: 'Eau et lumière', ic: 'res', d: 'Le puits baisse et la vieille ligne grésille. Il faut un vrai réseau avant d\'accueillir plus de monde.', cat: ['res'], hud: ['en', 'wa'], l: ['Énergie et eau', 'Deux jauges à surveiller'] },
  { id: 'comptes', pop: 175, n: 'Tenir les comptes', ic: 'budget', d: 'La caisse ne se surveille plus de mémoire. Recettes, dépenses et premiers impôts passent entre vos mains.', pan: ['budget'], sli: ['ir', 'tva', 'fonc', 'fEdu', 'fEntretien'], l: ['Budget et règles', 'Trois impôts', 'Écoles et entretien'] },
  { id: 'commerce', pop: 195, n: 'La rue commerçante', ic: 'eco', d: 'Les habitants font leurs courses à la ville d\'à côté. Autant qu\'ils les fassent ici.', pan: ['eco'], zone: ['C', 'R2'], dem: ['commerce'], hud: ['u'], l: ['Commerces', 'Petits immeubles', 'Économie et emploi'] },
  { id: 'soins', pop: 225, n: 'Soigner et protéger', ic: 'sante', d: 'Un médecin, un poste de secours. Il arrive aussi que les choses tournent mal : on compte sur vous.', cat: ['sante'], sli: ['fSante', 'fSecu'], fn: ['evt'], l: ['Santé et sécurité', 'Imprévus'] },
  { id: 'loisirs', pop: 260, n: 'Le temps libre', ic: 'cult', d: 'Un marché couvert, une pension avec vue. On commence à venir vous voir pour le plaisir.', cat: ['cult'], zone: ['T'], dem: ['tourisme'], sli: ['fCulture'], l: ['Culture et loisirs', 'Hôtels et visiteurs'] },
  { id: 'bureaux', pop: 300, n: 'Travail et solidarité', ic: 'job', d: 'Des bureaux ouvrent, les salaires s\'écartent. Que doit-on garantir à ceux qui gagnent le moins ?', zone: ['B'], dem: ['bureaux'], sli: ['rsa', 'smic'], l: ['Bureaux', 'Revenu minimum', 'Salaire minimum'] },
  { id: 'relier', pop: 340, n: 'Relier', ic: 'trans', d: 'Les rues se remplissent aux heures de pointe. Avenues, rues piétonnes et trams changent la donne.', cat: ['trans'], route: [2, 3], l: ['Transports', 'Avenues et rues piétonnes'] },
  { id: 'dette', pop: 380, si: S => (S.econ.cash < 0 || S.econ.debt > 1) && !(S.econ.pret && S.econ.pret.ouv), n: 'Emprunter', ic: 'dette', d: 'Les voisins et le marché peuvent vous avancer de l\'argent. Le taux dépendra de votre réputation.', pan: ['dette'], hud: ['dette'], fn: ['prets'], l: ['Dette et prêts', 'Votre note de crédit'] },
  { id: 'cantons', pop: 430, age: 2, n: 'S\'agrandir', ic: 'cantons', d: 'Les terres d\'à côté regardent vers vous. Un canton rattaché, c\'est de la place et des gens nouveaux.', pan: ['cantons'], sli: ['prog', 'is', 'constr', 'loyers', 'meubles'], l: ['Cantons', 'Impôt sur les sociétés', 'Règles du logement'] },
  { id: 'fetes', pop: 500, age: 2, n: 'La rue s\'exprime', ic: 'rue', d: 'Une vraie ville a ses jours fériés, ses assurances sociales, et des gens qui défilent quand ça ne va pas.', pan: ['rue'], sli: ['cot', 'chom', 'retr', 'soins', 'sejour'], fn: ['mouv'], l: ['Jours fériés', 'Manifestations', 'Protection sociale'] },
  { id: 'labo', pop: 600, age: 2, n: 'Le Laboratoire', ic: 'labo', d: 'Vos prévisions reposent sur des moyennes venues d\'ailleurs. Mesurez ce qui marche ici.', pan: ['labo'], sli: ['rd', 'subv'], l: ['Expériences', 'Aides à la recherche et à l\'investissement'] },
  { id: 'conseil', age: 3, n: 'Le Conseil', ic: 'conseil', d: 'Vous ne décidez plus en solitaire. Chaque canton élit son représentant, et les lois se votent.', pan: ['conseil'], l: ['Conseil et lois', 'Élections'] },
  { id: 'filieres', age: 3, mois: 2, n: 'Les filières', ic: 'filieres', d: 'On apprend plus vite ce qui ressemble à ce que l\'on sait déjà faire. Choisissez la suite.', pan: ['filieres'], l: ['Filières'] },
  { id: 'projets', age: 3, mois: 5, n: 'Les grands projets', ic: 'projets', d: 'Un chantier dont on parlera encore dans vingt ans. Et dont on discutera aussi le budget.', pan: ['projets'], l: ['Grands projets'] }
];
/* Leviers ouverts par un âge plutôt que par un palier */
P.SLI = { audit: 3, douane: 3, carbone: 3, age: 3, famille: 3, apl: 3, heures: 3, epl: 3, env: 3, hlm: 3, licences: 3, immig: 3, apport: 3, peage: 4, ifi: 4, ubi: 4 };
P.pal = id => D.PAL.find(q => q.id === id);
const SRC = {}; for (const k of ['pan', 'cat', 'zone', 'route', 'dem', 'hud', 'sli', 'fn']) { SRC[k] = {}; for (const q of D.PAL) for (const x of q[k] || []) SRC[k][x] = q.id; }
P.SRC = SRC; P.PAUSE = 8; P.PAUSEF = .8; // jours au moins entre deux paliers ; moins pendant la fondation

/* Une fonction est-elle ouverte ? Sans palier ni âge connu, elle l'est toujours. L'emprunt de fondation montre « Dette et prêts »
   dès le premier jour ; les autres prêteurs (fn « prets ») attendent leur palier. */
P.open = function (S, kind, id) { const q = S.prog; if (!q || q.libre) return true; if (id === 'dette' && (kind === 'pan' || kind === 'hud') && S.econ && S.econ.pret) return true; const src = SRC[kind] && SRC[kind][id]; if (src) return !!(q.ouv && q.ouv[src]); return kind === 'sli' && P.SLI[id] ? q.age >= P.SLI[id] : true; };
const ok = (S, q) => q.si && q.si(S) && S.count('mairie') > 0 || S.pop >= (q.pop || 0) && (!q.bes || S.count(q.bes) > 0) && S.prog.age >= (q.age || 1) && (!q.mois || S.prog.age > q.age || S.t - S.prog.ageT >= q.mois);
/* Quand cela s'ouvrira-t-il ? « à 130 habitants », « à l'âge « Le Bourg » » */
P.quandPal = function (S, q) { return q.age > S.prog.age ? 'à l\'âge « ' + D.AGES[q.age].n + ' »' + (q.pop ? ', avec ' + q.pop + ' habitants' : '') : S.pop < q.pop ? 'à ' + q.pop + ' habitants' : q.bes && !S.count(q.bes) ? 'dès que la mairie sera bâtie' : 'bientôt'; };
P.quand = function (S, kind, id) { const src = SRC[kind] && SRC[kind][id]; if (src) return P.quandPal(S, P.pal(src)); const a = P.SLI[id]; return a ? 'à l\'âge « ' + D.AGES[a].n + ' »' : 'bientôt'; };
/* Le prochain palier encore fermé, et le chemin parcouru depuis le précédent */
P.next = function (S) { const q = S.prog; if (q.libre) return null; return D.PAL.find(x => !q.ouv[x.id]) || null; };
P.vers = function (S) { const n = P.next(S); if (!n) return null; if (!n.pop) return { q: n, v: 0 }; const l = D.PAL.filter(x => S.prog.ouv[x.id] && x.pop < n.pop), a = Math.max(0, ...l.map(x => x.pop || 0)); return { q: n, v: Math.max(0, Math.min(1, (S.pop - a) / Math.max(1, n.pop - a))) }; };

/* Mise en route : nouvelle partie au premier palier ; ancienne sauvegarde, rien ne se referme */
P.palInit = function (S, fresh) {
  const q = S.prog, l = D.PAL.filter(x => x.camp); if (q.ouv) { if (!S.fond) for (const x of l) q.ouv[x.id] = 1; if (!q.qv) { q.qv = 2; S.quest = (S.quest || 0) + 3; } return; } // partie commencée avec un hameau : sa fondation est faite, et trois objectifs se sont ajoutés avant les siens
  q.qv = 2; q.ouv = {}; q.palT = -99; if (fresh && !S.vitrine) { q.ouv.rues = 1; if (!S.fond) { for (const x of l) q.ouv[x.id] = 1; S.quest = 4; } return; }
  if (!fresh && S.quest) { const f = D.QUESTS0.slice(0, S.quest); S.quest = D.QUESTS.findIndex(x => { try { return !f.includes(x.n) && x.g(S) < x.t; } catch (e) { return false; } }); if (S.quest < 0) S.quest = D.QUESTS.length; } for (const x of D.PAL) if ((x.age || 1) <= q.age) q.ouv[x.id] = 1;
};
P.ouvrir = function (S, id) { const q = P.pal(id); if (!q || S.prog.ouv[id]) return false; S.prog.ouv[id] = 1; S.prog.palT = S.t * 30 + S.day; return true; };
/* Un palier à la fois, avec le temps de s'en servir avant le suivant */
P.palDay = function (S) {
  const q = S.prog; if (q.libre || !q.ouv || S.queue.some(x => x.k === 'palier')) return; const T = S.t * 30 + S.day, n = D.PAL.find(x => !q.ouv[x.id] && ok(S, x)); if (!n || T - q.palT < (n.camp ? P.PAUSEF : P.PAUSE)) return; P.ouvrir(S, n.id); S.queue.push({ k: 'palier', id: n.id }); if (root.City) { root.City.say(S, 'Nouveau palier : ' + n.n + '.', 'pal'); root.City.on.popup && root.City.on.popup(); }
};
if (typeof module !== 'undefined') module.exports = P;
})(typeof window !== 'undefined' ? window : globalThis);
