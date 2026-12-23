/* ============================================================================
   FLORIN — Les cités rivales
   ----------------------------------------------------------------------------
   Chaque cité cherche sa propre prospérité. Le moteur (econ.js) fait vivre leur
   PIB, leur fiscalité et leur pouvoir d'attraction ; ce fichier décide de leurs
   initiatives : une fois par saison environ, chacune compare ce qu'elle gagnerait
   à baisser ses impôts, séduire les touristes, attirer vos cadres, fermer ses
   frontières… et choisit surtout ce qui lui rapporte le plus.
   ========================================================================== */
(function (root) {
'use strict';
const E = root.Econ || require('./econ.js'), D = root.Data || require('./data.js'), R = {}, clamp = E.clamp, rnd = Math.random; let C = null;
const kf = x => C.fmt(x), nm = j => D.CITIES[j.id].n;

/* Point de départ : habitants, chômage, bien-être, et ce que chacune poursuit */
R.INIT = {
  metro: { pop: 112e3, u: .072, sat: 55, aim: 'Rester le premier marché de l\'Archipel.', w: { fisc: .5, tour: .6, cadres: 1, prix: .6, travaux: 1.3, tarif: .8, bloc: 1.4, verte: .7, firme: 1 } },
  azur:  { pop: 28e3,  u: .050, sat: 60, aim: 'Attirer capitaux et sièges sociaux par des impôts légers.', w: { fisc: 1.9, tour: 1, cadres: .9, prix: .4, travaux: .6, tarif: .2, bloc: 1.1, verte: .6, firme: 1.6 } },
  ferru: { pop: 53e3,  u: .085, sat: 50, aim: 'Sauver ses aciéries et leurs emplois.', w: { fisc: .6, tour: .1, cadres: .3, prix: 2, travaux: .9, tarif: 2, bloc: .7, verte: .3, firme: 1.2 } },
  valdo: { pop: 25e3,  u: .062, sat: 60, aim: 'Protéger ses terres et vendre son vin partout.', w: { fisc: .4, tour: 1, cadres: .2, prix: 1.4, travaux: .7, tarif: 1.4, bloc: .9, verte: 1.1, firme: .4 } },
  silic: { pop: 46e3,  u: .046, sat: 58, aim: 'Rassembler les meilleurs ingénieurs.', w: { fisc: .9, tour: .2, cadres: 2.2, prix: .7, travaux: 1, tarif: .1, bloc: .9, verte: .7, firme: 1.3 } },
  rose:  { pop: 18.5e3, u: .070, sat: 62, aim: 'Devenir la plus belle destination de l\'Archipel.', w: { fisc: .5, tour: 2.4, cadres: .3, prix: .5, travaux: .7, tarif: .7, bloc: .8, verte: 1.6, firme: .5 } }
};
R.init = function (S, fresh) {
  C = root.City; const neuf = !S.riv; S.riv = S.riv || { feed: [], claims: [], act: {} }; if (S.rank == null) S.rank = 7;
  for (const j of S.econ.partners) { const q = R.INIT[j.id]; if (j.gdp0 == null) Object.assign(j, { gdp0: j.gdp / (S.econ.frontier || 1), is0: j.is, amen0: j.amen, tb: j.tar, tour: 1, pop: q.pop, u: q.u, sat: q.sat, cy: 0, crise: 0, bg: 0, bleft: 0, dump: null, div: 0, mv: [], nx: S.t + 5 + Math.floor(rnd() * 12) }); }
  const e = S.econ; if (neuf && fresh && !S.vitrine && e.ech == null) { e.ech = R.E0; for (const j of e.partners) { j.gdp *= R.E0; j.pop *= R.E0; } }
  if (!S.riv.ren) S.riv.ren = { st: neuf && fresh && !S.vitrine ? 0 : 2, mot: {}, att: 0 }; // ancienne partie : les présentations sont faites
  R.elInit(S);
};

/* ---------- Grandir ensemble ------------------------------------------------------------------------
   Chaque voisine a sa propre trajectoire. Trois états logarithmiques par cité, chacun attiré vers une
   cible à sa propre vitesse :
     z  l'élan de l'Archipel, qui vient de votre croissance (plus fort de près et entre économies
        complémentaires) ;
     y  le revenu par habitant : accès aux marchés, savoir qui circule, concurrence, taille ;
     p  la population : elle suit le revenu, le cadre de vie et l'emploi.
   Vos choix n'agissent que par des canaux précis : droits de douane, accords, confiance, embargo,
   recherche, fumées, prêts, campagnes. Les valeurs et leurs sources sont dans docs/MODELE.md ; le jeu
   ne montre que le résultat.                                                                          */
R.E0 = 1 / 12;
R.EL = {
  elan: .42,      // taille des voisines à votre population (Moreno & Trehan, 1997 ; Ertur & Koch, 2007)
  loin: -.35,     // l'élan s'use avec la distance
  compl: .35,     // il profite surtout aux économies complémentaires
  lien: .28,      // et passe par les échanges : une voisine ouverte à vous en reçoit davantage (réglage de jeu)
  tarif: 4.5,     // commerce aux droits de douane (Head & Mayer, 2014)
  conf: .35,      // commerce à la confiance (Guiso, Sapienza & Zingales, 2009)
  accord: .30,    // commerce au libre-échange (Baier & Bergstrand, 2007), en plus des droits supprimés
  pacte: .08,
  marche: .30,    // revenu à l'accès aux marchés (Redding & Venables, 2004)
  carrefour: 14,  // votre port est au croisement des routes : poids du marché qui passe par lui
  rivale: .12,    // marchés perdus quand vous vendez la même chose qu'elle
  savoir: .35,    // productivité à votre savoir, selon l'ouverture (Coe & Helpman, 1995 ; Keller, 2002)
  taille: .05,    // productivité à la population (Combes & Gobillon, 2015)
  cap: .05,       // capital prêté
  pop: 1.4,       // population au revenu (Rosen, 1979 ; Roback, 1982)
  cadre: 1.8,     // population au cadre de vie
  emploi: 1.2,    // population au chômage (Blanchard & Katz, 1992)
  fumee: .0022,   // cadre de vie des voisines à votre pollution
  sync: .5,       // conjoncture, selon l'intensité des échanges (Frankel & Rose, 1998)
  part: .5,       // part de vos nouveaux habitants qui viennent de l'Archipel
  vz: .06, vzb: .012, vy: .035, vp: .025
};
const VS = ['agri', 'indus', 'commerce', 'bureaux', 'tourisme'], ln = Math.log, dd = (a, b) => 4 * Math.hypot(D.CITIES[a].x - D.CITIES[b].x, D.CITIES[a].y - D.CITIES[b].y);
/* Facilité des échanges entre vous et elle, en logarithme : somme de causes nommées */
R.ouv = function (S, j) {
  const L = R.EL, our = j.our == null ? S.P.douane : j.our, np = (j.pacts ? Object.keys(j.pacts).filter(k => j.pacts[k] && k !== 'libre').length : 0) + (S.riv.nego ? S.riv.nego.eng.filter(e => e.ids.includes(j.id)).length * .6 : 0), l = [], add = (n, v) => { if (Math.abs(v) > .004) l.push([n, v]); };
  if (!R.on(S)) return { l, v: -.25 };
  if (j.emb) { l.push(['Votre embargo', -4]); return { l, v: -4 }; }
  add(j.rel >= 50 ? 'Vos bonnes relations' : 'Vos relations tendues', L.conf * (j.rel - 50) / 50); add('Vos accords avec elle', (j.deal ? L.accord : 0) + L.pacte * np); add(our > .05 ? 'Vos droits de douane' : 'Vos droits de douane légers', -L.tarif * ln((1 + our) / 1.05)); add('Ses propres barrières', -L.tarif * ln((1 + j.tar) / (1 + (j.tb == null ? j.tar : Math.min(j.tb, .06)))));
  return { l, v: clamp(l.reduce((a, x) => a + x[1], 0), -2.5, 1.2) };
};
/* Ressemblance de vos économies : 0 complémentaires, 1 identiques (Finger & Kreinin, 1979) */
function semb(S, j) { const va = S.econ.out && S.econ.out.va; if (!va) return .5; const a = VS.map(k => Math.max(0, va[k] || 0)), b = VS.map(k => j.spec[k] || .1), sa = a.reduce((x, y) => x + y, 0) || 1, sb = b.reduce((x, y) => x + y, 0); return VS.reduce((t, k, i) => t + Math.min(a[i] / sa, b[i] / sb), 0); }
/* Accès aux marchés : le sien, celui des autres cités, et le vôtre s'il lui est ouvert */
function marche(S, j, v) {
  const e = S.econ, Y = k => k.gdp / e.ech; let m = Y(j) * 1.75; for (const k of e.partners) if (k !== j) m += Y(k) / Math.pow(Math.max(.5, dd(j.id, k.id)), 1.1) * (j.bloc === k.id ? 1.25 : 1) * (k.crise ? .92 : 1);
  const w = R.EL.carrefour * (e.gdpS || 200) * 12 / e.ech / Math.pow(j.dist, 1.1) * Math.exp(v); return { m: m + w, h: w / (m + w) };
}
R.elInit = function (S) { // point de départ : personne n'est au-dessus ni au-dessous de sa trajectoire
  const e = S.econ; if (e.ech == null) e.ech = 1; for (const j of e.partners) if (j.z == null) { j.z = j.z0 = ln(e.ech); j.y = j.p = 0; j.m0 = marche(S, j, R.ouv(S, j).v).m; j.gt = 0; j.am1 = j.amen; }
  if (S.riv.N0 == null) Object.assign(S.riv, { N0: Math.max(84, S.pop), N1: Math.max(84, S.pop), gN: 0, gL: 0, k0: e.know || 0 });
};
R.RANG = [[0, 'Village'], [2000, 'Bourg'], [5000, 'Petite ville'], [12e3, 'Ville'], [40e3, 'Grande ville'], [1e5, 'Métropole']]; R.rang = p => R.RANG.filter(r => p >= r[0]).pop()[1];
const PAL = [1500, 2000, 3000, 5000, 8000, 12e3, 20e3, 30e3, 40e3, 60e3, 1e5, 15e4, 2e5, 3e5, 5e5], FETE = { metro: 'inaugure un nouveau quartier d\'affaires', azur: 'allonge ses quais', ferru: 'allume un haut-fourneau de plus', valdo: 'plante de nouveaux coteaux', silic: 'ouvre un campus', rose: 'dessine une promenade fleurie' };
function grandir(S) {
  const q = S.riv, e = S.econ, L = R.EL, N = Math.max(84, S.pop); R.elInit(S); const dN = clamp(ln(N / (q.N1 || N)), -.05, .08); q.gN = (q.gN || 0) * .7 + .3 * dN; q.gL = (q.gL || 0) * .96 + .04 * dN; const venus = Math.max(0, N - (q.N1 || N)) * L.part; q.N1 = N;
  const src = e.partners.map(j => j.pop / j.dist * Math.exp(-.02 * (j.sat - 55)) * ((q.act[j.id + 'talents'] || 0) > S.t ? 2.5 : 1)), st = src.reduce((a, x) => a + x, 0);
  e.partners.forEach((j, i) => {
    const p0 = j.pop, o = R.ouv(S, j), M = marche(S, j, o.v), sim = semb(S, j), q0 = R.INIT[j.id], sav = Math.max(0, (e.know || 0) - (q.k0 || 0)) * L.savoir * clamp(Math.exp(o.v), 0, 1.6) * (j.rel / 60);
    const fum = L.fumee * Math.max(0, (e.poll || 0) - 12) * Math.exp(-(j.dist - .9)) * (R.on(S) ? 1 : .5), pret = q.claims.some(c => c.id === j.id) ? L.cap : 0;
    // cibles
    const rho = L.elan * Math.pow(j.dist / 1.5, L.loin) * (1 + L.compl * (1 - 2 * sim)) * clamp(Math.exp(L.lien * o.v), .45, 1.3), zz = j.z0 + rho * ln(N / q.N0);
    const yy = L.marche * ln(M.m / j.m0) - L.rivale * sim * M.h + sav + L.taille * j.p + pret, pp = L.pop * j.y + L.cadre * (j.amen - fum - j.am1) - L.emploi * (j.u - q0.u);
    const dz = (zz - j.z) * (zz > j.z ? L.vz : L.vzb), dy = (clamp(yy, -.35, .35) - j.y) * L.vy, dp = (clamp(pp, -.8, .8) - j.p) * L.vp - venus * src[i] / st / j.pop; j.z += dz; j.y += dy; j.p += dp; j.gdp *= Math.exp(dz + dy + dp); j.pop *= Math.exp(dz + dp); j.cy = clamp(j.cy + L.sync * M.h * (q.gN - q.gL), -.16, .08);
    j.fum = fum; j.sav = sav; j.gt = (j.gt || 0) * .8 + .2 * (ln(j.pop / p0) + (j.gP || 0)); if (S.t % 3 === 0) { j.hp = j.hp || []; j.hp.push(Math.round(j.pop)); if (j.hp.length > 80) j.hp.shift(); }
    const s = PAL.find(x => p0 < x && j.pop >= x); if (s && R.on(S) && !(j.pv >= s)) { j.pv = s; const c = R.elan(S, j); C.say(S, nm(j) + ' passe ' + s.toLocaleString('fr-FR') + ' habitants et ' + FETE[j.id] + '.' + (j.y > .02 && c.porte[0] ? ' ' + c.porte[0] + ' y ' + (/^Vos/.test(c.porte[0]) ? 'sont' : 'est') + ' pour beaucoup.' : j.y < -.02 ? ' Sans votre aide, et on vous le fait savoir.' : ''), 'riv'); }
  });
  e.ech = Math.exp(e.partners.reduce((a, j) => a + j.z, 0) / e.partners.length); for (const j of e.partners) j.tl = j.z + j.p;
}
/* Ce que l'écran en dit : des causes, sans chiffres */
R.elan = function (S, j) {
  const l = R.ouv(S, j).l.slice(), q = S.riv; if (j.sav > .004) l.push(['Votre savoir, qui circule', j.sav * 8]); if (j.fum > .004) l.push(['Vos fumées', -j.fum * 6]); if (q.claims.some(c => c.id === j.id)) l.push(['Votre prêt', .3]); if (Object.keys(R.ACT).some(k => (q.act[j.id + k] || 0) > S.t)) l.push(['Vos campagnes chez elle', -.2]); if (j.crise) l.push(['Sa crise', -.5]); if (q.gN > .004 && !j.emb) l.push(['La croissance de votre cité', Math.min(.6, q.gN * 25)]); if (j.amen > j.amen0 + .02) l.push(['Ses embellissements', .15]);
  l.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])); return { porte: l.filter(x => x[1] > .04).map(x => x[0]).slice(0, 4), freine: l.filter(x => x[1] < -.04).map(x => x[0]).slice(0, 4), t: (j.gt || 0) * 12 };
};

/* ---------- La première rencontre ------------------------------------------------------------------
   Tant que personne ne s'est présenté, les six cités vous ignorent. C'est à vous d'organiser la
   rencontre : qui inviter, sous quelle forme, pour parler de quoi. Une visite officielle compte :
   elle s'accompagne de 8 à 10 % d'exportations de plus (Nitsch, 2007), et la confiance entre deux
   peuples fait vendre (Guiso, Sapienza & Zingales, 2009). Points de relation : réglage de jeu.        */
R.on = S => !S.riv || !S.riv.ren || S.riv.ren.st === 2 || !!(S.prog && S.prog.libre);
R.FORM = {
  table: { n: 'Table ronde', ic: 'conseil', d: 'Du café, des dossiers, une carte de l\'Archipel au mur. Peu coûteux, un peu sec.', c: n => 40 + 10 * n, g: 4, aime: ['metro', 'silic'] },
  banquet: { n: 'Banquet', ic: 'coeur', d: 'Nappes blanches et longues tablées. On se parle mieux en mangeant.', c: n => 90 + 35 * n, g: 6, aime: ['ferru', 'valdo'] },
  fete: { n: 'Fête des fleurs', ic: 'fleur', d: 'Tout le hameau est de la partie. Vos habitants s\'en souviendront.', c: n => 160 + 20 * n, g: 5, aime: ['rose', 'azur'], hab: 1 }
};
R.SUJET = {
  commerce: { n: 'Le commerce', d: 'Qui vend quoi, à qui, et à quel prix.', aime: ['metro', 'azur'] },
  metiers: { n: 'Les métiers', d: 'Ateliers, écoles, apprentis : qui forme qui.', aime: ['ferru', 'silic'] },
  terroir: { n: 'La terre et la mer', d: 'Vignes, jardins, pêche et sentiers côtiers.', aime: ['valdo', 'rose'] }
};
/* Ce que l'on dit de chaque maire : de quoi deviner ce qui lui plaira */
R.DIT = {
  metro: 'Arrive avec trois dossiers et repart avec quatre. Compte tout, surtout les marchés.', azur: 'Ne parle affaires qu\'avec un verre et de la musique. Mais ne parle que d\'affaires.', ferru: 'Se méfie des discours et des petits fours. Respecte ceux qui font travailler les gens.',
  valdo: 'Juge une cité à sa table et à l\'état de ses haies.', silic: 'Déteste perdre du temps à table. S\'illumine dès qu\'on parle de former des jeunes.', rose: 'Regarde vos parterres avant de vous regarder. Adore qu\'on l\'invite à une fête.'
};
/* Un mot en tête à tête : trois réponses, dont une seule touche juste */
R.MOT = {
  metro: { t: 'Joli hameau. Dites-moi : quand vous serez grands, vous comptez être un client ou un concurrent ?', o: [['Parler affaires', 'Les deux, et vous y gagnerez dans les deux cas.', 4, 'Voilà quelqu\'un qui sait compter. Nous nous reverrons.'], ['Flatter', 'Métropolia restera toujours notre modèle.', 1, 'On me le dit souvent. C\'est agréable et cela n\'engage à rien.'], ['Plaisanter', 'Un concurrent, dès mardi.', -1, 'Mardi, donc. Je le note.']] },
  azur: { t: 'Vous avez une vue superbe et des impôts affreusement sérieux. Que diriez-vous d\'un peu de fantaisie ?', o: [['Ouvrir la porte', 'Vos investisseurs seront bien reçus, et vos bateaux aussi.', 4, 'Je sens que nous allons très bien nous entendre.'], ['Tenir bon', 'Nos impôts paieront notre école.', 0, 'Admirable. Un peu triste, mais admirable.'], ['Détourner', 'Reprenez donc des olives.', 1, 'Vous esquivez bien. C\'est un talent.']] },
  ferru: { t: 'Chez nous, quatre mille personnes vivent de l\'acier. Vous comptez nous faire quoi, avec votre petit atelier ?', o: [['Respecter', 'Apprendre de vous. Vos ouvriers savent ce que nous ignorons.', 4, 'Bon. Envoyez-moi deux jeunes, on verra ce qu\'ils valent.'], ['Rassurer', 'Rien du tout, notre atelier fait des arrosoirs.', 2, 'Des arrosoirs. J\'ai fait le voyage pour des arrosoirs.'], ['Provoquer', 'Vous faire baisser vos prix, j\'espère.', -4, 'Essayez. J\'ai vu couler des cités pour moins que ça.']] },
  valdo: { t: 'J\'ai goûté votre pain. Il est honnête. Vos champs, vous les gardez, ou vous les couvrez de maisons ?', o: [['Rassurer', 'Une cité sans champs ne sait plus d\'où elle vient. Nous en garderons.', 4, 'C\'est ce que je voulais entendre. Vous aurez une caisse de la bonne année.'], ['Répondre franchement', 'Il faudra bien loger tout le monde.', 1, 'Vous ne mentez pas, c\'est déjà ça.'], ['Vanter le progrès', 'Les champs, c\'est le passé.', -4, 'Le passé vous nourrit, pourtant.']] },
  silic: { t: 'Votre école, elle existe déjà ou elle est encore dans un tiroir ? Nous cherchons des partenaires qui forment.', o: [['Proposer un échange', 'Accueillez nos meilleurs élèves, nous accueillerons vos chercheurs en vacances.', 4, 'Marché conclu, surtout pour les vacances.'], ['Promettre', 'Une université, d\'ici peu.', 0, 'D\'ici peu. Je connais cette unité de mesure.'], ['Avouer', 'Elle est petite, mais elle est pleine.', 2, 'C\'est ainsi que les nôtres ont commencé.']] },
  rose: { t: 'Vos massifs sont charmants. Un peu trop charmants, d\'ailleurs. Qui est votre jardinier ?', o: [['Partager', 'Il est à vous pour une semaine, si vous nous prêtez vos rosiers.', 4, 'Entre gens de goût, on s\'arrange toujours.'], ['Garder le secret', 'Un secret de la mairie.', 1, 'Je le trouverai. J\'ai mes sources, et des sécateurs.'], ['Défier', 'Le meilleur de l\'Archipel, vous l\'admettrez.', -3, 'Nous en reparlerons au concours, devant un jury.']] }
};
R.renCout = (S, r) => Math.round((R.FORM[r.f] || R.FORM.table).c(Math.max(1, r.ids.length)) * (S.px || 1));
/* Ce que rapporterait la rencontre avant le discours : plus on invite, moins chacun reçoit d'attention */
R.renGain = function (S, r, id) { const q = R.FORM[r.f], s = R.SUJET[r.s], n = r.ids.length; if (!r.ids.includes(id)) return -Math.round(2 + 3 * D.CITIES[id].fierce); return Math.round(q.g * clamp(1.45 - .15 * n, .55, 1.3) + (q.aime.includes(id) ? 4 : 0) + (s.aime.includes(id) ? 4 : 0)); };
R.renPlan = function (S, r) {
  const q = S.riv.ren, c = R.renCout(S, r); if (q.st) return { ok: false, no: q.st === 1 ? 'La rencontre est déjà prévue.' : 'Les présentations sont faites.' }; if (!r.ids.length) return { ok: false, no: 'Invitez au moins une cité.' }; if (S.econ.cash < c) return { ok: false, no: 'Il manque ' + kf(c - S.econ.cash) + ' en caisse.' };
  const b = root.Agd.book(S, { cer: 'rencontre', d: { ids: r.ids.slice(), f: r.f, s: r.s }, h: 4, H0: r.H }); if (!b.ok) return b; S.econ.cash -= c; S.econ.Ibac += c * .7; Object.assign(q, { st: 1, ids: r.ids.slice(), f: r.f, s: r.s, H: r.H, c, mot: {} }); C.say(S, 'Les invitations partent par le bateau du soir. Rencontre prévue ' + root.Agd.when(S, r.H) + '.', 'riv'); return b;
};
/* Un mot en tête à tête, avant ou après le discours */
R.dire = function (S, id, k) { const q = S.riv.ren, o = R.MOT[id].o[k]; if (q.mot[id] != null || !o) return null; q.mot[id] = o[2]; if (q.st === 2) { const j = C.partner(S, id); j.rel = clamp(j.rel + o[2], 0, 100); } return o; };
R.renFin = function (S, a, v) {
  const q = S.riv.ren, r = a.d, x = {}; for (const j of S.econ.partners) { const g = R.renGain(S, r, j.id) + (r.ids.includes(j.id) ? clamp(v * 3, -6, 6) + (q.mot[j.id] || 0) : 0); x[j.id] = Math.round(g); j.rel = clamp(j.rel + g, 0, 100); if (j.nx < S.t + 3) j.nx = S.t + 3 + Math.floor(rnd() * 8); }
  q.st = 2; q.t = S.t; q.res = x; if (R.FORM[r.f].hab) S.tmods.push({ n: 'Fête des fleurs', m: { sat: 1.2, tour: .05 }, left: 3 }); const l = Object.keys(x).sort((m, n) => x[n] - x[m]); C.say(S, 'Les présentations sont faites. ' + D.CITIES[l[0]].n + ' repart avec la meilleure impression de vous.', 'riv'); return x;
};
/* Rendez-vous manqué, ou jamais donné */
R.renRate = function (S, a) { const q = S.riv.ren; if (q.st !== 1) return; q.st = 0; for (const id of a.d.ids) { const j = C.partner(S, id); j.rel = Math.max(0, j.rel - 6); } C.say(S, 'Les maires ont attendu une heure sur le quai avant de rentrer. Il faudra leur réécrire.', 'warn'); };
const renMois = function (S) {
  const q = S.riv.ren; if (q.st === 1 && S.agd && root.Agd.now(S) > q.H + 24 && !S.agd.l.some(e => e.k === 'ceremonie' && e.a.cer === 'rencontre')) R.renRate(S, { d: { ids: q.ids } }); if (q.st || !S.prog || !S.prog.ouv || !S.prog.ouv.voisins) return; q.att++; if (q.att === 3) C.say(S, 'Les cités voisines s\'étonnent de votre silence. Ouvrez « Cités voisines » pour organiser une rencontre.', 'riv');
  if (q.att >= 7) { q.st = 2; q.sans = 1; q.t = S.t; for (const j of S.econ.partners) { j.rel = Math.max(0, j.rel - 5); if (j.nx < S.t + 3) j.nx = S.t + 3 + Math.floor(rnd() * 8); } C.say(S, 'Les six cités se sont réunies sans vous. On a beaucoup parlé de vous.', 'riv'); }
};

/* ---------- Classement : construit comme l'IDH, moyenne géométrique de trois notes ---------- */
R.score = function (y, u, sat) {
  const a = clamp(Math.log(y / 12) / Math.log(100 / 12), .05, 1), b = clamp((.27 - u) / .24, .05, 1), c = clamp(sat / 100, .05, 1);
  return { a: a * 100, b: b * 100, c: c * 100, s: 100 * Math.cbrt(a * b * c) };
};
R.table = function (S) {
  const o = S.econ.out, l = S.econ.partners.map(j => { const y = j.gdp * (1 + j.cy) / j.pop; return Object.assign({ id: j.id, n: nm(j), col: D.CITIES[j.id].c, pop: j.pop, y, u: j.u, sat: j.sat }, R.score(y, j.u, j.sat)); });
  l.push(Object.assign({ id: null, n: S.name, col: '#e8485c', pop: S.pop, y: o.gdppc, u: o.u, sat: o.satAvg }, R.score(o.gdppc, o.u, o.satAvg))); return l.sort((a, b) => b.s - a.s);
};

/* ---------- Ce qu'une cité peut entreprendre ------------------------------------------------
   u : attrait pour elle, selon sa situation et la vôtre ; f : effet ; renvoie le récit        */
const best = (j, ks) => ks.reduce((a, k) => j.spec[k] > j.spec[a] ? k : a);
R.pen = (S, j) => { const o = S.econ.out, i = S.econ.partners.indexOf(j); return o.Xj ? o.Xj[i] * 12 / j.gdp : 0; }; // vos ventes rapportées à son PIB
R.MOVES = {
  fisc: { n: 'Baisse de l\'impôt sur les sociétés', ic: 'budget', u: (S, j) => j.is0 < .10 ? 0 : .5 + 5 * (j.is - S.P.is + .03) + 3 * (j.u - .06),
    f(S, j) { const d = .02 + .01 * Math.round(rnd()); j.is0 -= d; j.is -= d; return { x: 'Son taux tombe à ' + Math.round(j.is * 100) + ' %.', y: 'Vos entreprises déclarent davantage de bénéfices chez elle, et les investisseurs hésitent.' }; } },
  tour: { n: 'Campagne touristique', ic: 'hotel', u: (S, j) => .5 + Math.min(1, (S.econ.out.nights || 0) / 12000) + .3 * (j.spec.tourisme - 1),
    f(S, j) { j.tour *= 1.10; return { x: 'Affiches, festivals et billets à prix cassés.', y: 'Une partie de vos visiteurs change de destination.' }; } },
  cadres: { n: 'Chasse aux talents', ic: 'job', u: (S, j) => .5 + 2 * Math.max(0, S.econ.out.hc - .30) + Math.max(0, .06 - j.u) * 10,
    f(S, j) { S.tmods.push({ n: 'Talents courtisés par ' + nm(j), m: { V1: -.03, V2: -.09 }, left: 12 }); return { x: 'Primes d\'installation pour les cadres et techniciens.', y: 'Vos diplômés partent plus volontiers pendant un an.' }; } },
  prix: { n: 'Aides à l\'exportation', ic: 'bateau', u: (S, j) => j.dump ? 0 : .5 + 5 * (j.u - .06),
    f(S, j) { const k = best(j, ['agri', 'indus', 'bureaux']); j.dump = { k, left: 24 }; j.pr[k] *= .94; return { x: 'Ses prix baissent de 6 % pendant deux ans (' + E.SECT_NAME[k].toLowerCase() + ').', y: 'Vos producteurs perdent des ventes. Vos consommateurs y gagnent.' }; } },
  travaux: { n: 'Grands travaux', ic: 'route', u: (S, j) => j.bleft > 0 ? 0 : .5 + 6 * Math.max(0, -j.cy) + 4 * (j.u - .06),
    f(S, j) { j.bg = .008; j.bleft = 36; return { x: 'Ports, trams et écoles : trois ans de chantiers.', y: 'Elle vous achètera davantage, mais attirera aussi plus d\'habitants.' }; } },
  tarif: { n: 'Droits de douane contre vous', ic: 'dette', u: (S, j) => j.deal || j.emb || j.tar > .38 ? 0 : 26 * Math.max(0, R.pen(S, j) - .012) + 1.2 * Math.max(0, 45 - j.rel) / 45 + 8 * Math.max(0, j.u - .075),
    f(S, j) { const d = .03 + .01 * Math.floor(rnd() * 3); j.tar = Math.min(.45, j.tar + d); j.tb += d; j.rel = Math.max(0, j.rel - 3); return { x: '+' + Math.round(d * 100) + ' points sur vos produits, qui prenaient trop de place à son goût.', y: 'Vos ventes chez elle reculent. Un accord commercial l\'effacerait.' }; } },
  bloc: { n: 'Pacte commercial entre rivales', ic: 'voisins', u: (S, j) => j.bloc ? 0 : .35 + .5 * (S.rank <= 2),
    f(S, j) { const l = S.econ.partners.filter(k => k !== j && !k.bloc && !k.crise); if (!l.length) return null; const k = l[Math.floor(rnd() * l.length)]; j.bloc = k.id; k.bloc = j.id; j.div = k.div = 1; j.bg += .001; k.bg += .001; j.bleft = Math.max(j.bleft, 60); k.bleft = Math.max(k.bleft, 60); return { x: 'Avec ' + nm(k) + ', les deux cités s\'achètent en priorité leurs produits.', y: 'Vous vendez moins aux deux, sauf à celle avec qui vous avez un accord.' }; } },
  verte: { n: 'Embellissement', ic: 'fleur', u: (S, j) => j.amen > .30 ? 0 : .5 + (60 - j.sat) * .02,
    f(S, j) { j.amen += .03; return { x: 'Parcs, quais et façades refaits.', y: 'Vivre chez elle devient plus tentant.' }; } },
  firme: { n: 'Débauchage d\'entreprise', ic: 'usine', u: (S, j) => S.pop < 900 || S.riv.firme > S.t ? 0 : .5 + 4 * Math.max(0, S.P.is - j.is) + Math.max(0, 50 - S.econ.satB) * .02,
    f(S, j) { const ks = ['indus', 'bureaux', 'tourisme'].sort((a, b) => S.econ.K[b] * (.5 + j.spec[b]) - S.econ.K[a] * (.5 + j.spec[a])), k = ks[0]; S.riv.firme = S.t + 18; S.queue.push({ k: 'firme', id: j.id, s: k, v: Math.round(S.econ.K[k] * .07) }); return { x: 'Elle courtise l\'un de vos plus gros employeurs.', y: 'Sans réponse de votre part, il déménage.' }; } }
};
function move(S, j) {
  const w = R.INIT[j.id].w, l = []; let t = 0; for (const k in R.MOVES) { if (j.mv[0] && j.mv[0].k === k || root.Nego && root.Nego.bloque(S, j.id, k)) continue; const v = Math.max(0, R.MOVES[k].u(S, j)) * (w[k] || .5), p = v * v; if (p > .01) { l.push([k, p]); t += p; } }
  if (!l.length) return; let r = rnd() * t; for (const [k, p] of l) { r -= p; if (r <= 0) { const q = R.MOVES[k], a = q.f(S, j); if (!a) return; note(S, j, k, q.n, a.x, a.y); return; } }
}
function note(S, j, k, n, x, y) { if (!R.on(S)) return; const m = { t: S.t, id: j.id, k, n, x, y }; j.mv.unshift(m); j.mv.length = Math.min(j.mv.length, 5); S.riv.feed.unshift(m); S.riv.feed.length = Math.min(S.riv.feed.length, 24); C.say(S, nm(j) + ' : ' + n.toLowerCase() + '. ' + x, 'riv'); }

/* ---------- Un mois chez les voisins --------------------------------------------------------- */
R.month = function (S) {
  R.init(S); renMois(S); const vu = R.on(S); const f = C.dif(S), e = S.econ, o = e.out;
  for (const j of e.partners) {
    // Conjoncture propre : choc commun (cycle mondial) et choc local persistant
    j.cy = clamp(j.cy * .95 + (rnd() + rnd() + rnd() - 1.5) * .020 * f.vol + .06 * e.cycle, -.16, .08);
    if (j.crise > 0) { j.crise--; j.cy = Math.min(j.cy, -.05); if (!j.crise && vu) C.say(S, nm(j) + ' sort de la crise.', 'riv'); }
    else if (vu && S.t > 14 && j.cy < -.035 && rnd() < .035 * f.vol) { j.crise = 14 + Math.floor(rnd() * 14); j.cy -= .05; note(S, j, 'crise', 'Crise économique', 'Commandes en chute, chômage en hausse.', 'Elle vous achète moins. Ses habitants regardent ailleurs.'); if (!S.queue.some(q => q.k === 'crise')) S.queue.push({ k: 'crise', id: j.id }); }
    if (j.bleft > 0 && --j.bleft <= 0) j.bg = 0; if (j.dump && --j.dump.left <= 0) { j.pr[j.dump.k] /= .94; j.dump = null; }
    // Emploi (loi d'Okun), bien-être et population suivent
    const q = R.INIT[j.id], lead = Math.log(j.gdp / (j.gdp0 * e.frontier * Math.exp(j.z + j.p))); j.u += (clamp(q.u - .75 * j.cy - .10 * lead, .025, .24) - j.u) * .15;
    j.sat += (clamp(q.sat + 130 * (j.amen - j.amen0) + 110 * j.cy + 40 * lead - 60 * (j.u - q.u), 15, 92) - j.sat) * .08; j.gP = .0004 + .02 * Math.min(0, j.cy) / 12; j.pop *= 1 + j.gP;
    if (vu && S.t >= j.nx) { move(S, j); j.nx = S.t + Math.max(3, Math.round((6 + rnd() * 9) / f.agr)); }
  }
  grandir(S);
  // Créances sur les cités que vous avez aidées
  for (const c of S.riv.claims) { const j = C.partner(S, c.id); if (j.cy < -.10 && rnd() < .06) { c.left = 0; j.rel = Math.max(0, j.rel - 8); C.say(S, nm(j) + ' ne vous remboursera pas : la crise a vidé ses caisses.', 'warn'); continue; } e.cash += c.pay; if (--c.left === 0) C.say(S, nm(j) + ' a fini de vous rembourser.', 'eco'); } S.riv.claims = S.riv.claims.filter(c => c.left > 0);
  const tb = R.table(S), rk = tb.findIndex(x => !x.id) + 1; if (vu && S.t > 6 && rk !== S.rank) { const up = rk < S.rank, o2 = tb[up ? rk : rk - 2]; C.say(S, up ? S.name + ' passe ' + R.ord(rk) + ' de l\'Archipel, devant ' + o2.n + '.' : S.name + ' recule au ' + rk + 'e rang : ' + o2.n + ' vous dépasse.', up ? 'quest' : 'riv'); } S.rank = rk;
};
R.ord = n => n === 1 ? 'première' : n + 'e';

/* ---------- Vos propres coups ------------------------------------------------------------------- */
R.ACT = {
  talents: { n: 'Attirer ses talents', d: 'Vos primes d\'installation séduisent ses diplômés pendant un an. Relations −9.', cost: S => 150 + S.econ.gdpS * .05, f(S, j) { S.tmods.push({ n: 'Primes face à ' + nm(j), m: { V1: .04, V2: .10 }, left: 12 }); j.rel = Math.max(0, j.rel - 9); j.sat -= 1.5; } },
  promo: { n: 'Campagne touristique chez elle', d: '12 % d\'attrait en plus pendant un an, pris en partie à ses hôtels. Relations −5.', cost: S => 120 + S.econ.gdpS * .035, f(S, j) { S.tmods.push({ n: 'Campagne face à ' + nm(j), m: { tour: .12 }, left: 12 }); j.tour = Math.max(.7, j.tour * .96); j.rel = Math.max(0, j.rel - 5); } }
};
R.act = function (S, id, k) { const q = R.ACT[k], j = C.partner(S, id), c = Math.round(q.cost(S)); if ((S.riv.act[id + k] || 0) > S.t) return { ok: false, no: 'Déjà en cours : encore ' + (S.riv.act[id + k] - S.t) + ' mois.' }; if (S.econ.cash < c) return { ok: false, no: 'Trésorerie insuffisante.' }; S.econ.cash -= c; S.riv.act[id + k] = S.t + 12; q.f(S, j); C.say(S, q.n + ' : ' + nm(j) + ' est prévenue.', 'riv'); return { ok: true }; };

/* Une rivale courtise un employeur : s'aligner, négocier ou laisser partir */
R.firme = function (S, q, how) {
  const e = S.econ, j = C.partner(S, q.id), c = Math.round(q.v * .30); let win = false;
  if (how === 'pay') { e.cash -= c; e.Ibac += c * .3; win = true; } else if (how === 'talk') win = rnd() < clamp(.12 + (e.satB - 40) * .016 + (j.is - S.P.is) * 1.5, .05, .8);
  if (!win) { const k = e.K[q.s], f = clamp(1 - q.v / k, .85, 1); e.K[q.s] *= f; e.H[q.s] *= f; j.gdp += q.v * .25; }
  C.say(S, win ? 'L\'entreprise reste à ' + S.name + '.' : 'L\'entreprise part pour ' + nm(j) + ' avec ses emplois.', win ? 'eco' : 'warn'); return win;
};
/* Crise chez une voisine */
R.crise = function (S, id, how) {
  const e = S.econ, j = C.partner(S, id);
  if (how === 'pret') { const a = Math.round(e.gdpS * .5), r = .07 / 12, n = 60; if (e.cash < a) return; e.cash -= a; S.riv.claims.push({ id, a, left: n, pay: a * r / (1 - Math.pow(1 + r, -n)) }); j.rel = Math.min(100, j.rel + 14); j.crise = Math.max(1, j.crise - 6); C.say(S, 'Vous prêtez ' + kf(a) + ' à ' + nm(j) + ', à 7 % sur cinq ans.', 'dip'); }
  if (how === 'gens') { S.tmods.push({ n: 'Accueil des habitants de ' + nm(j), m: { mig: .30, V0: .05, V1: .05, V2: .05 }, left: 12 }); j.pop *= .99; j.rel = Math.max(0, j.rel - 5); C.say(S, 'Un guichet d\'accueil ouvre pour les habitants de ' + nm(j) + '.', 'dip'); }
};
root.Riv = R; if (typeof module !== 'undefined') module.exports = R;
})(typeof window !== 'undefined' ? window : globalThis);
