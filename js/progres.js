/* ============================================================================
   FLORIN — Progression : âges, vocations, filières, laboratoire, grands projets,
   promesses, familles suivies, cas d'école, herbier
   Ne dépend pas de l'affichage (testable avec node).
   ========================================================================== */
(function (root) {
'use strict';
const E = root.Econ || require('./econ.js'), D = root.Data || require('./data.js'), Mec = root.Mec || require('./mecanismes.js'), P = {}, clamp = E.clamp;
const City = () => root.City, say = (S, t, k) => City() && City().say(S, t, k), pick = a => a[Math.floor(Math.random() * a.length)], frac = (x, t) => clamp(x / t, 0, 1), below = (x, t, d) => x <= t ? 1 : clamp(1 - (x - t) / d, 0, .99), num = (x, d) => x.toFixed(d || 0).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const O = S => S.econ.out;

/* ============================ Âges ======================================================== */
D.AGES = [null,
  { n: 'Le Bourg', d: 'Un hôtel de ville, quelques rues, des champs. Apprenez à loger, nourrir et instruire.', need: 3, goals: [
    { n: '650 habitants', g: S => frac(S.pop, 650), v: S => num(S.pop) },
    { n: 'Trois services de proximité', d: 'École, soins, sécurité, bibliothèque…', g: S => frac(['ecole', 'creche', 'biblio', 'dispensaire', 'police', 'pompiers', 'marche'].filter(k => S.count(k)).length, 3), v: S => ['ecole', 'creche', 'biblio', 'dispensaire', 'police', 'pompiers', 'marche'].filter(k => S.count(k)).length + ' sur 3' },
    { n: 'Une première réforme', d: 'Changez une règle dans « Budget et règles ».', g: S => S.stats.reforms ? 1 : 0, v: S => S.stats.reforms ? 'faite' : 'à faire' },
    { n: '25 plantations', g: S => frac(S.stats.planted, 25), v: S => num(S.stats.planted) },
    { n: 'Un bain de foule', d: 'Descendez dans la rue et parlez à cinq habitants.', g: S => frac(S.dis ? S.dis.nt : 0, 5), v: S => (S.dis ? S.dis.nt : 0) + ' sur 5' }] },
  { n: 'La Ville', d: 'Des quartiers, des voisins, des colères. On emprunte, on commerce, on rend des comptes.', need: 4, goals: [
    { n: '1 500 habitants', g: S => frac(S.pop, 1500), v: S => num(S.pop) },
    { n: 'Deux cantons', key: 1, d: 'Rattachez-en un depuis « Cantons ». Sans eux, pas de Conseil.', g: S => frac(S.cantons.filter(c => c.on).length, 2), v: S => S.cantons.filter(c => c.on).length + ' sur 2' },
    { n: 'Un accord avec une rivale', g: S => S.econ.partners.some(j => j.deal || j.pacts) ? 1 : 0, v: S => S.econ.partners.some(j => j.deal || j.pacts) ? 'signé' : 'aucun' },
    { n: 'Satisfaction de 52', g: S => frac(O(S).satAvg, 52), v: S => num(O(S).satAvg) + ' sur 100' },
    { n: 'Trois discours prononcés', d: 'Acceptez une invitation : inauguration, fête, commémoration.', g: S => frac(S.dis ? S.dis.nd : 0, 3), v: S => (S.dis ? S.dis.nd : 0) + ' sur 3' },
    { n: 'Une expérience du Laboratoire', g: S => S.prog.lab.done ? 1 : 0, v: S => S.prog.lab.done ? 'publiée' : 'aucune' }] },
  { n: 'La Cité', d: 'Un Conseil, des lois, des filières. Gouverner, c\'est convaincre.', need: 5, goals: [
    { n: '4 000 habitants', g: S => frac(S.pop, 4000), v: S => num(S.pop) },
    { n: 'Quatre lois votées', g: S => frac(S.laws.length, 4), v: S => S.laws.length + ' sur 4' },
    { n: 'Un grand projet inauguré', g: S => S.prog.pj.some(p => p.st === 'fini') ? 1 : 0, v: S => S.prog.pj.some(p => p.st === 'fini') ? 'inauguré' : S.prog.pj.some(p => p.st === 'chantier') ? 'en chantier' : 'aucun' },
    { n: 'Six filières actives', g: S => frac(S.prog.fil.on.length, 6), v: S => S.prog.fil.on.length + ' sur 6' },
    { n: 'Dans le trio de tête de l\'Archipel', g: S => S.rank <= 3 ? 1 : clamp(1 - (S.rank - 3) / 5, 0, .9), v: S => S.rank + (S.rank === 1 ? 're' : 'e') },
    { n: 'Pauvreté sous 13 %', g: S => below(O(S).pov, .13, .1), v: S => num(O(S).pov * 100, 1) + ' %' },
    { n: 'Une élection gagnée', g: S => S.prog.wins ? 1 : 0, v: S => S.prog.wins ? 'gagnée' : 'à venir' }] },
  { n: 'La Métropole', d: 'Les grandes vagues : robots, bulles, climat. Tenir bon et voir loin.', need: 5, goals: [
    { n: '10 000 habitants', g: S => frac(S.pop, 10000), v: S => num(S.pop) },
    { n: 'Douze filières actives', g: S => frac(S.prog.fil.on.length, 12), v: S => S.prog.fil.on.length + ' sur 12' },
    { n: 'Trois grands projets', g: S => frac(S.prog.pj.filter(p => p.st === 'fini').length, 3), v: S => S.prog.pj.filter(p => p.st === 'fini').length + ' sur 3' },
    { n: 'Confiance de 62', g: S => frac(S.mec.tr, 62), v: S => num(S.mec.tr) + ' sur 100' },
    { n: 'Première de l\'Archipel', g: S => S.rank === 1 ? 1 : clamp(1 - (S.rank - 1) / 6, 0, .9), v: S => S.rank + (S.rank === 1 ? 're' : 'e') },
    { n: 'Pollution sous 14', g: S => below(S.econ.poll, 14, 20), v: S => num(S.econ.poll) },
    { n: 'Dette sous 40 % du PIB', g: S => below(O(S).debtR, .4, .6), v: S => num(O(S).debtR * 100) + ' %' }] },
  { n: 'L\'Âge d\'or', d: 'La cité que l\'on raconte. Plus d\'étape à franchir : il reste une œuvre à soigner.', need: 99, goals: [
    { n: '20 000 habitants', g: S => frac(S.pop, 20000), v: S => num(S.pop) }, { n: 'Tour Florale', g: S => S.count('tour'), v: S => S.count('tour') ? 'bâtie' : 'à bâtir' }, { n: 'Herbier complet', g: S => frac(Object.keys(S.prog.herb).length, D.HERB.length), v: S => Object.keys(S.prog.herb).length + ' sur ' + D.HERB.length },
    { n: 'Fleur de la cité à 80', g: S => frac(P.legacy(S).t, 80), v: S => num(P.legacy(S).t) + ' sur 100' }] }];
/* Ce que chaque âge ouvre */
P.PAN = { chemin: 1, budget: 1, eco: 1, societe: 1, journal: 1, options: 1, aide: 1, dette: 2, voisins: 2, cantons: 2, rue: 2, labo: 2, conseil: 3, filieres: 3, projets: 3 };
P.SLI = { ir: 1, tva: 1, fonc: 1, fEdu: 1, fSante: 1, fSecu: 1, fCulture: 1, fEntretien: 1, rsa: 1, smic: 1, prog: 2, cot: 2, is: 2, sejour: 2, chom: 2, retr: 2, soins: 2, constr: 2, loyers: 2, rd: 2, subv: 2, audit: 3, douane: 3, carbone: 3, age: 3, famille: 3, apl: 3, heures: 3, epl: 3, env: 3, hlm: 3, licences: 3, immig: 3, apport: 3, peage: 4, ifi: 4, ubi: 4 };
P.OUV = { 2: ['dette', 'voisins', 'cantons', 'rue', 'labo'], 3: ['conseil', 'filieres', 'projets'], 4: [], 5: [] };
P.open = (S, kind, id) => S.prog.libre || S.prog.age >= ((kind === 'pan' ? P.PAN : P.SLI)[id] || 1);
P.ageOf = (kind, id) => (kind === 'pan' ? P.PAN : P.SLI)[id] || 1;
P.goals = S => { const a = D.AGES[S.prog.age], l = a.goals.map(g => { let v = 0, t = ''; try { v = clamp(+g.g(S) || 0, 0, 1); t = g.v(S); } catch (e) { v = 0; } return { n: g.n, d: g.d, v, t, key: g.key }; }); return { l, clef: l.every(x => !x.key || x.v >= 1), ok: l.filter(x => x.v >= 1).length, need: Math.min(a.need, a.need > 90 ? 99 : a.need), last: a.need > 90 }; };

/* Vocations : un grand choix à chaque âge, définitif, avec un avantage et un prix */
D.VOC = {
  2: [{ id: 'francport', n: 'Port franc', ic: 'bateau', d: 'Quais ouverts jour et nuit, douaniers accommodants.', pro: 'Transport moins cher, exportations +6 %', con: 'Fraude plus facile, confiance −4', m: { access: .10, exp_commerce: .06, exp_indus: .06, exp_agri: .06 }, tr: -4 },
      { id: 'villejardin', n: 'Ville-jardin', ic: 'fleur', d: 'Un arbre par habitant, un jardin par école.', pro: 'Cadre de vie et visiteurs, plantations à moitié prix', con: 'On construit 6 % moins vite', m: { amen: .06, tour: .10, housing: -.05 } },
      { id: 'ateliers', n: 'Ville d\'ateliers', ic: 'usine', d: 'Le savoir-faire se transmet d\'établi en établi.', pro: 'Industrie +4 %, moins de chômage durable', con: 'Air un peu moins pur, visiteurs −8 %', m: { tfp_indus: .04, unat: -.006, tour: -.08, amen: -.02 } }],
  3: [{ id: 'savoirs', n: 'Cité des savoirs', ic: 'idee', d: 'Chaque quartier a sa salle d\'étude.', pro: 'Savoir et diplômés en hausse, expériences moitié moins chères', con: 'Loyers tirés par les diplômés, −1 chez les ouvriers', m: { know: .004, mob: .08, sat0: -1 } },
      { id: 'solidaire', n: 'Cité solidaire', ic: 'coeur', d: 'Personne ne reste sur le quai.', pro: 'Confiance +8, ouvriers et aînés plus satisfaits', con: 'Prestations plus chères, entreprises −3', m: { sat0: 2.5, sat3: 1.5, cost: 7, satB: -3 }, tr: 8 },
      { id: 'marchande', n: 'Cité marchande', ic: 'budget', d: 'Foires, comptoirs et enseignes lumineuses.', pro: 'Commerce +4 %, voisins mieux disposés', con: 'Inégalités plus visibles, confiance −3', m: { tfp_commerce: .04, home: .015, sat2: 1.5, sat0: -.8 }, tr: -3, rel: 6 }],
  4: [{ id: 'verte', n: 'Capitale verte', ic: 'plante', d: 'La métropole qui respire.', pro: 'Dépollution +12 points, canicules adoucies', con: 'Industrie −3 %', m: { abat: .12, amen: .05, tfp_indus: -.03 } },
      { id: 'finance', n: 'Place financière', ic: 'eco', d: 'Les capitaux de l\'Archipel passent par vos bureaux.', pro: 'Bureaux +6 %, recettes en hausse', con: 'Bulles plus fréquentes, crises plus fortes', m: { tfp_bureaux: .06, rev: 5 }, bulle: 1 },
      { id: 'arts', n: 'Capitale des arts', ic: 'note', d: 'On vient de loin pour une première ou un vernissage.', pro: 'Visiteurs +18 %, cadres attirés', con: 'Budget culturel alourdi, meublés plus nombreux', m: { tour: .18, V2: .10, cost: 6, meub: -.2 } }],
  5: [{ id: 'jardindumonde', n: 'Jardin du monde', ic: 'fleur', d: 'Vos graines partent sur tous les bateaux.', pro: 'Satisfaction +3, visiteurs +12 %', con: 'Aucun : vous l\'avez mérité', m: { sat: 3, tour: .12 } },
      { id: 'republique', n: 'République des cantons', ic: 'conseil', d: 'Le Conseil devient un modèle que l\'on copie.', pro: 'Confiance +10, élus plus loyaux', con: 'Aucun : vous l\'avez mérité', m: { sat: 1.5 }, tr: 10, loy: 15 },
      { id: 'lumieres', n: 'Cité des lumières', ic: 'idee', d: 'Laboratoires et bibliothèques ne ferment plus.', pro: 'Productivité +3 %, savoir en hausse', con: 'Aucun : vous l\'avez mérité', m: { tfp: .03, know: .004 } }]
};
P.voc = (S, id) => S.prog.voc.includes(id);
P.vocAll = Object.assign({}, ...Object.values(D.VOC).flat().map(v => ({ [v.id]: v })));
P.passAge = function (S, vocId) {
  const q = S.prog, v = P.vocAll[vocId]; q.age = Math.min(5, q.age + 1); q.ageT = S.t; q.ask = 0; if (v) { q.voc.push(vocId); if (v.tr) Mec.trust(S, v.tr, v.n); if (v.rel) for (const j of S.econ.partners) j.rel = Math.min(100, j.rel + v.rel); if (v.loy) for (const c of S.cantons) if (c.rep) c.rep.loy = Math.min(100, c.rep.loy + v.loy); }
  const g = Math.round(S.econ.gdpS * .5); S.econ.cash += g; q.news = (P.OUV[q.age] || []).slice(); say(S, S.name + ' entre dans un nouvel âge : ' + D.AGES[q.age].n + '. ' + (v ? 'Vocation choisie : ' + v.n + '.' : ''), 'quest'); root.Dis && root.Dis.invite(S, 'age', { age: q.age }); return g;
};

/* La fleur de la cité : cinq pétales, une moyenne géométrique qui punit l'excès */
P.legacy = function (S) {
  const o = O(S), q = S.prog, l = [['Prospérité', clamp(18 + 62 * Math.log(Math.max(8, o.gdppc) / 18) / Math.log(4) - 90 * Math.max(0, o.u - .07), 4, 100)], ['Justice', clamp(100 - 330 * Math.max(0, o.gini - .20) - 170 * Math.max(0, o.pov - .06) - 25 * (S.mec.ige - .2), 4, 100)], ['Nature', clamp(96 - 1.5 * S.econ.poll + 45 * (Mec.canopy(S) - .25), 4, 100)], ['Démocratie', clamp(S.mec.tr + (S.pol.on ? 8 : 0) + S.mec.par * .5, 4, 100)], ['Rayonnement', clamp(12 + 6 * (7 - (S.rank || 7)) + 3.2 * Object.keys(q.herb).length + 6 * q.pj.filter(p => p.st === 'fini').length + 10 * Math.log10(1 + o.nights / 600), 4, 100)]];
  return { l, t: Math.exp(l.reduce((a, x) => a + Math.log(x[1]), 0) / 5) };
};

/* ============================ Filières ======================================================
   Une cité se diversifie vers ce qui ressemble à ce qu'elle sait déjà faire
   (Hidalgo, Klinger, Barabási & Hausmann, 2007). Chaque lien : proximité entre 0 et 1.        */
D.FIL = {
  ble: { n: 'Farines et pains', s: 'agri', c: 1, x: 8, y: 78 }, fleurs: { n: 'Fleurs coupées', s: 'agri', c: 1, x: 17, y: 58 }, miel: { n: 'Miel et confitures', s: 'agri', c: 1.3, x: 6, y: 42 }, vin: { n: 'Vins de coteau', s: 'agri', c: 1.8, x: 20, y: 88 }, gastro: { n: 'Gastronomie', s: 'tourisme', c: 2.2, x: 33, y: 79 },
  parfum: { n: 'Parfums', s: 'commerce', c: 2.4, x: 28, y: 45 }, cosmet: { n: 'Cosmétiques', s: 'indus', c: 2.9, x: 40, y: 34 }, pharma: { n: 'Pharmacie', s: 'indus', c: 4.1, x: 55, y: 22 }, biotech: { n: 'Biotechnologies', s: 'bureaux', c: 4.8, x: 72, y: 12 },
  peche: { n: 'Conserves de la mer', s: 'indus', c: 1.1, x: 42, y: 93 }, voile: { n: 'Voiles et cordages', s: 'indus', c: 1.6, x: 55, y: 84 }, nautis: { n: 'Chantier naval', s: 'indus', c: 2.7, x: 68, y: 74 }, eolmer: { n: 'Éoliennes en mer', s: 'indus', c: 3.8, x: 83, y: 64 },
  textile: { n: 'Teintures et tissus', s: 'indus', c: 1.5, x: 38, y: 60 }, mode: { n: 'Mode', s: 'commerce', c: 2.5, x: 24, y: 24 }, ceram: { n: 'Céramique', s: 'indus', c: 1.4, x: 54, y: 69 }, outil: { n: 'Outillage', s: 'indus', c: 2, x: 62, y: 55 }, horlo: { n: 'Horlogerie', s: 'indus', c: 3.2, x: 70, y: 42 }, robot: { n: 'Robotique', s: 'indus', c: 4.4, x: 84, y: 36 }, batterie: { n: 'Batteries', s: 'indus', c: 3.9, x: 93, y: 50 },
  edition: { n: 'Édition', s: 'bureaux', c: 1.7, x: 5, y: 21 }, audio: { n: 'Cinéma et animation', s: 'bureaux', c: 2.8, x: 40, y: 9 }, logiciel: { n: 'Logiciels', s: 'bureaux', c: 3.6, x: 58, y: 5 }, congres: { n: 'Congrès et spectacles', s: 'tourisme', c: 2.3, x: 18, y: 4 }
};
D.LIEN = [['ble', 'miel', .5], ['ble', 'vin', .5], ['ble', 'gastro', .4], ['ble', 'fleurs', .55], ['fleurs', 'miel', .6], ['fleurs', 'parfum', .6], ['fleurs', 'textile', .4], ['vin', 'gastro', .6], ['vin', 'parfum', .3], ['miel', 'parfum', .35], ['miel', 'mode', .15], ['gastro', 'peche', .5], ['gastro', 'textile', .15], ['parfum', 'cosmet', .7], ['parfum', 'mode', .55], ['cosmet', 'pharma', .6], ['cosmet', 'audio', .25], ['pharma', 'biotech', .7], ['pharma', 'horlo', .3], ['biotech', 'logiciel', .45], ['peche', 'voile', .55], ['peche', 'ceram', .3], ['voile', 'nautis', .65], ['voile', 'textile', .5], ['nautis', 'eolmer', .6], ['nautis', 'outil', .55], ['textile', 'mode', .55], ['textile', 'ceram', .45], ['ceram', 'outil', .45], ['outil', 'horlo', .6], ['outil', 'eolmer', .4], ['horlo', 'robot', .6], ['robot', 'batterie', .55], ['robot', 'logiciel', .5], ['batterie', 'eolmer', .55], ['mode', 'edition', .4], ['mode', 'audio', .4], ['edition', 'audio', .55], ['edition', 'congres', .45], ['audio', 'logiciel', .5], ['audio', 'congres', .45], ['congres', 'mode', .35]];
P.near = id => D.LIEN.filter(l => l[0] === id || l[1] === id).map(l => [l[0] === id ? l[1] : l[0], l[2]]);
P.dens = (S, id) => { let a = 0, b = 0; for (const [k, f] of P.near(id)) { b += f; if (S.prog.fil.on.includes(k)) a += f; } return b ? a / b : 0; };
P.filRate = function (S, id) { const q = S.prog.fil, c = D.FIL[id].c, d = P.dens(S, id), o = O(S); if (!d) return 0; const cap = clamp(.55 + 1.1 * (o.hc - .1) + .25 * Math.min(1, S.G.univ) + .4 * (S.mec.tr / 100 - .5), .4, 1.5) * (c >= 3.8 && !S.G.univ ? .3 : 1); return id === q.tgt ? (.008 + .11 * Math.pow(d, 1.3)) * [.6, 1, 1.6, 2.2][q.fund] * cap / (.6 + .25 * c) : (d > .5 ? .010 * d * cap / (.6 + .25 * c) : 0); };
P.filCost = (S, f) => [0, .0025, .006, .011][f == null ? S.prog.fil.fund : f] * S.econ.gdpS;
P.ice = S => S.prog.fil.on.reduce((a, k) => a + D.FIL[k].c, 0);
P.filMonth = function (S) {
  const q = S.prog.fil; if (!P.open(S, 'pan', 'filieres')) return; for (const id in D.FIL) { if (q.on.includes(id)) continue; const r = P.filRate(S, id); if (!r) continue; q.pr[id] = Math.min(1, (q.pr[id] || 0) + r); if (q.pr[id] >= 1) { q.on.push(id); delete q.pr[id]; if (q.tgt === id) q.tgt = null; q.last = id; say(S, 'Nouvelle filière : ' + D.FIL[id].n + '. ' + P.near(id).filter(([k]) => !q.on.includes(k)).slice(0, 2).map(([k]) => D.FIL[k].n).join(' et ') + ' deviennent plus accessibles.', 'eco'); if (S.stats) S.stats.fil = q.on.length; break; } }
  if (q.tgt && q.fund) { const c = P.filCost(S); S.econ.cash -= c; S.econ.Ibac += c * .7; } if (q.choc && S.t > q.choc.until) q.choc = null;
  if (!q.choc && S.t > 30 && Math.random() < .03) { const id = pick(q.on), up = Math.random() < .5; q.choc = { id, up, until: S.t + 10 }; say(S, up ? 'Engouement mondial : vos ' + D.FIL[id].n.toLowerCase() + ' s\'arrachent.' : 'Mauvaise passe pour la filière ' + D.FIL[id].n.toLowerCase() + ' : un concurrent casse les prix.', up ? 'eco' : 'warn'); }
};

/* ============================ Laboratoire ====================================================
   Le Cabinet raisonne avec ce qu'il croit. Chaque cité tire ses vraies valeurs dans la fourchette
   des études ; une expérience donne une mesure bruitée, et la croyance se met à jour (Bayes).       */
P.EXP = {
  eti: { n: 'Taux réduit tiré au sort', d: 'Un groupe de foyers paie un taux plus bas pendant un an. On compare les revenus déclarés.', dur: 8 }, part: { n: 'Allocation maintenue à la reprise d\'emploi', d: 'Un groupe garde son aide en retrouvant du travail. On compare les retours à l\'emploi.', dur: 6 },
  mono: { n: 'Salaire minimum d\'un canton', d: 'Un canton relève son minimum, le voisin non. On compare les emplois des deux côtés de la limite.', dur: 9 }, lieu: { n: 'Zone d\'activité à taux réduit', d: 'Des parcelles tirées au sort ont un impôt allégé. On compte les installations.', dur: 10 },
  tourp: { n: 'Prix d\'hôtel tirés au sort', d: 'Quelques pensions changent leurs prix au hasard. On compte les réservations.', dur: 4 }, kpub: { n: 'Rues rénovées par tirage', d: 'Des rues refaites avant les autres. On compare le chiffre d\'affaires des boutiques.', dur: 9 }
};
P.SIZE = [[120, 'Petit'], [400, 'Moyen'], [1200, 'Grand']];
P.expCost = (S, n) => Math.round(n * (P.voc(S, 'savoirs') ? .3 : .6) + S.econ.gdpS * .01);
P.expSe = (S, k, n) => E.HID[k].sd * 9 / Math.sqrt(Math.min(n, S.pop * .45)) / (S.prog.lab.pts > 0 ? 1.41 : 1);
P.expStart = function (S, k, n) { const l = S.prog.lab, c = P.expCost(S, n); if (l.run || S.econ.cash < c) return false; const se = P.expSe(S, k, n), m = l.pts > 0; if (m) l.pts--; S.econ.cash -= c; S.econ.Ibac += c; l.run = { k, n: Math.min(n, Math.floor(S.pop * .45)), se, t0: S.t, end: S.t + P.EXP[k].dur, m }; say(S, 'Le Laboratoire lance une expérience : ' + P.EXP[k].n.toLowerCase() + '.', 'eco'); return true; };
P.learn = function (S, k, x, se) { const b = S.prog.lab.bel[k], w = 1 / (b.sd * b.sd), v = 1 / (se * se), m0 = b.m; b.m = (b.m * w + x * v) / (w + v); b.sd = Math.sqrt(1 / (w + v)); return m0; };
const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * Math.random()); };
P.expEnd = function (S) { const l = S.prog.lab, r = l.run, h = E.HID[r.k], x = clamp(S.econ.hid[r.k] + gauss() * r.se, 0, h.hi * 1.3), m0 = P.learn(S, r.k, x, r.se), b = l.bel[r.k]; l.run = null; l.done++; l.pub.unshift({ t: S.t, k: r.k, n: r.n, x, se: r.se, m0, m: b.m, sd: b.sd }); if (l.pub.length > 12) l.pub.pop(); say(S, 'Résultat du Laboratoire. ' + h.n + ' : ' + x.toFixed(h.d).replace('.', ',') + ', marge d\'erreur ' + (1.96 * r.se).toFixed(h.d).replace('.', ',') + '.', 'eco'); S.queue.push({ k: 'labo' }); Mec.trust(S, .6, 'Décisions fondées sur des preuves'); };
P.believed = function (S, sh) { const b = S.prog && S.prog.lab.bel; if (!b) return S.econ; const hid = {}; for (const k in E.HID0) hid[k] = clamp(b[k].m + (sh && sh[k] || 0) * b[k].sd, E.HID[k].lo * .5, E.HID[k].hi * 1.3); const c = Object.assign({}, S.econ); c.hid = hid; return c; };
P.REL = { ir: ['eti', 1], prog: ['eti', 1], cot: ['eti', 1], is: ['lieu', 1], rsa: ['part', 1], chom: ['part', 1], ubi: ['part', 1], smic: ['mono', -1], sejour: ['tourp', 1], tva: ['tourp', 1], fEntretien: ['kpub', -1] };
/* Bilan de réforme : prévision du Cabinet contre effet constaté, un an plus tard */
P.reform = function (S, A, B) {
  const ch = Object.keys(E.POLICY).filter(k => A[k] !== B[k]); if (!ch.length || !S.prog) return; const f = (ec, Q) => { const r = E.simulate(ec, S.G, Q, 12, 1).path.slice(-3), a = g => r.reduce((t, o) => t + g(o), 0) / 3; return { y: a(o => o.gdpA), u: a(o => o.u), T: a(o => o.T), s: a(o => o.satAvg) }; }, d = (a, b) => ({ y: b.y / a.y - 1, u: b.u - a.u, T: b.T - a.T, s: b.s - a.s });
  const bel = P.believed(S), fo = d(f(bel, A), f(bel, B)), re = d(f(S.econ, A), f(S.econ, B)); S.prog.lab.bil.push({ t: S.t, due: S.t + 12, ch: ch.slice(0, 4).map(k => [k, A[k], B[k]]), f: fo, r: re }); if (S.prog.lab.bil.length > 14) S.prog.lab.bil.shift();
};
P.bilans = function (S) { for (const b of S.prog.lab.bil) if (!b.ok && S.t >= b.due) { b.ok = 1; const noise = () => gauss() * .15; b.r.y *= 1 + noise(); b.r.T *= 1 + noise(); for (const [k, a, z] of b.ch) if (P.REL[k]) { const r = P.REL[k][0], w = Math.abs(z - a) / (E.POLICY[k].max - E.POLICY[k].min); if (w > .04) P.learn(S, r, clamp(S.econ.hid[r] + gauss() * E.HID[r].sd * clamp(.18 / w, .8, 3), 0, E.HID[r].hi * 1.3), E.HID[r].sd * clamp(.18 / w, .8, 3)); } say(S, 'Bilan d\'une réforme : ' + E.POLICY[b.ch[0][0]].n.toLowerCase() + (b.ch.length > 1 ? ' et ' + (b.ch.length - 1) + ' autre' + (b.ch.length > 2 ? 's' : '') : '') + '. Prévision et effet réel sont au Laboratoire.', 'eco'); return; } };

/* ============================ Grands projets ===================================================
   Les dépassements de coût sont la règle : rail +45 %, ponts et tunnels +34 %, routes +20 % en moyenne
   (Flyvbjerg, 2002-2005). Comparer avec des projets semblables avant de signer réduit la surprise.     */
Object.assign(D.B, {
  chantier: { n: 'Chantier', cat: 'proj', w: 2, d: 2, cost: 0, jobs: [0, 0, 0], op: 0, am: -.10, tip: 'Grues, palissades et poussière. Le futur prend forme.' },
  forum: { n: 'Forum des citoyens', cat: 'proj', uniq: 1, w: 2, d: 2, cost: 4200, jobs: [3, 6, 3], op: 20, svc: 'culture', cap: 9000, r: 18, k: .7, am: .25, att: 12, tip: 'Une coupole, des gradins, et la parole pour tous.' },
  tourso: { n: 'Tour solaire', cat: 'proj', uniq: 1, w: 2, d: 2, cost: 6500, jobs: [4, 5, 2], op: 14, en: 16000, clean: 4, att: 6, tip: 'Un champ de miroirs qui suit le soleil. Électricité pour 16 000 habitants.' },
  ecoq: { n: 'Écoquartier', cat: 'proj', uniq: 1, w: 2, d: 2, cost: 7000, jobs: [2, 2, 0], op: 8, svc: 'vert', cap: 3000, r: 10, k: .7, am: .35, hous: 520, mods: { abat: .03 }, tip: 'Toits plantés, cours partagées, 520 logements.' },
  techno: { n: 'Technopôle', cat: 'proj', uniq: 1, w: 2, d: 2, cost: 9000, jobs: [4, 16, 30], op: 60, univ: .3, know: .004, mods: { tfp_bureaux: .03 }, am: .05, tip: 'Laboratoires et jeunes pousses sous la même verrière.' },
  oceano: { n: 'Océanorium', cat: 'proj', uniq: 1, w: 2, d: 2, cost: 10000, jobs: [14, 12, 6], op: 45, coast: 1, svc: 'culture', cap: 6000, r: 14, k: .4, am: .15, att: 90, tip: 'La mer expliquée aux terriens. À bâtir au bord de l\'eau.' },
  metro: { n: 'Métro, station centrale', cat: 'proj', uniq: 1, w: 2, d: 2, cost: 16000, jobs: [20, 20, 6], op: 60, svc: 'transport', cap: 22000, r: 26, k: .9, am: .05, acc: .15, tip: 'Trois lignes sous les jardins. La moitié de la ville à dix minutes.' }
});
D.PROJ = { forum: { cl: 'pont', dur: 10, age: 3 }, tourso: { cl: 'pont', dur: 12, age: 3 }, ecoq: { cl: 'route', dur: 14, age: 3 }, techno: { cl: 'route', dur: 14, age: 3 }, oceano: { cl: 'pont', dur: 16, age: 4 }, metro: { cl: 'rail', dur: 22, age: 4 } };
D.PCL = { rail: { n: 'rail', mu: .447, sd: .38, v: 1 }, pont: { n: 'ponts, tunnels et ouvrages d\'art', mu: .338, sd: .62, v: 1 }, route: { n: 'routes et aménagements', mu: .204, sd: .30, v: 1 } };
P.MAR = [{ n: 'Moins-disant', d: 'Le moins cher l\'emporte : devis −12 %, davantage de mauvaises surprises', c: .88, k: 1.45 }, { n: 'Mieux-disant', d: 'Qualité, délais et prix pèsent autant', c: 1, k: 1 }, { n: 'Régie municipale', d: 'Vos équipes et des ateliers locaux : +8 %, moins de dérives, élus contents', c: 1.08, k: .7 }];
P.pjBase = (S, d) => Math.round(D.B[d.id].cost * P.MAR[d.mar].c * (1 + (d.etu ? .04 : 0)));
P.pjNew = function (S, d, x, z) { // d : {id, mar, etu, prov, aud}
  const cl = D.PCL[D.PROJ[d.id].cl], mu = cl.mu * P.MAR[d.mar].k * (d.etu ? .6 : 1) * (d.aud ? .8 : 1), sd = cl.sd * (d.etu ? .7 : 1), F = clamp(1 + mu + gauss() * sd * .55, .92, 2.6), C = City(), o = C.place(S, 'chantier', x, z, true); o.pj = d.id; const base = P.pjBase(S, d), dur = Math.round(D.PROJ[d.id].dur * (d.etu ? 1.15 : 1));
  S.prog.pj.push(Object.assign({ st: 'chantier', bid: o.id, base, F, paid: 0, m: 0, dur, late: 0, t0: S.t, x, z, amb: 1 }, d)); S.econ.cash -= Math.round(base * .08); if (d.aud) S.econ.cash -= Math.round(base * .02); if (d.mar === 2) for (const c of S.cantons) if (c.rep) c.rep.loy = Math.min(100, c.rep.loy + 2); say(S, 'Le chantier « ' + D.B[d.id].n + ' » est ouvert.', 'eco'); root.Dis && root.Dis.invite(S, 'chantier', { bid: o.id, pj: d.id }); return o;
};
P.pjMonth = function (S) {
  for (const p of S.prog.pj) { if (p.st !== 'chantier' || p.hold) continue; const real = p.base * p.F * p.amb, pay = real / p.dur; p.m++; p.paid += pay; S.econ.cash -= pay; S.econ.Ibac += pay; const plaf = p.base * (1 + p.prov);
    if (!p.av && p.m / p.dur > .45 && p.F * p.amb > 1 + p.prov + .03) { p.av = 1; p.hold = 1; S.queue.push({ k: 'avenant', id: p.id, x: Math.round(real - plaf) }); }
    if (p.m >= p.dur) { p.st = 'fini'; p.t1 = S.t; const o = S.blds[p.bid], ov = p.paid / p.base - 1; if (o) { o.t = p.id; delete o.pj; o.b = City().now ? City().now() : -99; } S.stats.built++; const dep = ov - p.prov; Mec.trust(S, dep > .02 ? -clamp(1 + 7 * dep, 1, 6) : 2, dep > .02 ? 'Dépassement : ' + D.B[p.id].n : 'Budget tenu : ' + D.B[p.id].n); say(S, D.B[p.id].n + ' est achevé. Coût final : ' + (ov >= 0 ? '+' : '−') + num(Math.abs(ov) * 100) + ' % par rapport au devis.', dep > .02 ? 'warn' : 'quest'); City().on.dirty && City().on.dirty(); root.Dis && root.Dis.invite(S, 'projet', { bid: p.bid, pj: p.id, ov }); } }
};
P.pjChoose = function (S, id, k) { const p = S.prog.pj.find(x => x.id === id && x.st === 'chantier'); if (!p) return; p.hold = 0; if (k === 'payer') Mec.trust(S, -1.5, 'Rallonge : ' + D.B[id].n); if (k === 'reduire') { p.amb = Math.max(.6, (1 + p.prov) / p.F); p.red = 1; S.econ.sat = S.econ.sat.map(x => x - .8); } if (k === 'stop') { p.st = 'stop'; const o = S.blds[p.bid]; if (o) { for (let a = 0; a < o.w; a++) for (let c = 0; c < o.d; c++) S.bAt[City().I(o.x + a, o.z + c)] = 0; delete S.blds[p.bid]; City().on.dirty && City().on.dirty(); } Mec.trust(S, -5, 'Chantier abandonné'); say(S, 'Le chantier « ' + D.B[id].n + ' » est abandonné. Restent une dalle et une facture.', 'warn'); } };

/* ============================ Promesses ===========================================================
   Une promesse tenue se paie en confiance, une promesse oubliée coûte le double.                       */
D.PROMS = {
  emploi: { n: S => 'Ramener le chômage sous ' + num(P.tg.emploi(S) * 100, 1) + ' %', tg: S => Math.max(.05, O(S).u - .015), ok: (S, p) => O(S).u <= p.tgt, v: (S) => num(O(S).u * 100, 1) + ' %', th: 'emploi' },
  ecole: { n: () => 'Mieux desservir les quartiers en écoles', tg: S => Math.min(.95, S.G.cov.edu + .12), ok: (S, p) => S.G.cov.edu >= p.tgt, v: (S, p) => num(S.G.cov.edu * 100) + ' sur ' + num(p.tgt * 100), th: 'services', c: S => S.G.cov.edu < .85 },
  soins: { n: () => 'Rapprocher les soins des habitants', tg: S => Math.min(.95, S.G.cov.sante + .12), ok: (S, p) => S.G.cov.sante >= p.tgt, v: (S, p) => num(S.G.cov.sante * 100) + ' sur ' + num(p.tgt * 100), th: 'services', c: S => S.G.cov.sante < .85 },
  arbres: { n: () => 'Planter cinquante arbres ou parterres', tg: S => S.stats.planted + 50, ok: (S, p) => S.stats.planted >= p.tgt, v: (S, p) => num(Math.max(0, 50 - p.tgt + S.stats.planted)) + ' sur 50', th: 'climat' },
  impots: { n: () => 'Ne pas augmenter les impôts', tg: S => P.taxes(S.P), ok: () => false, ko: (S, p) => P.taxes(S.P) > p.tgt + .004, keep: 1, v: () => 'jusqu\'au terme', th: 'impots' },
  dette: { n: S => 'Ramener la dette sous ' + num(P.tg.dette(S) * 100) + ' % du PIB', tg: S => Math.max(0, O(S).debtR - .08), ok: (S, p) => O(S).debtR <= p.tgt, v: S => num(O(S).debtR * 100) + ' %', th: 'dette', c: S => O(S).debtR > .15 },
  logement: { n: () => 'Bâtir des logements pour 300 personnes', tg: S => S.G.housing + 300, ok: (S, p) => S.G.housing >= p.tgt, v: (S, p) => num(Math.max(0, 300 - p.tgt + S.G.housing)) + ' sur 300', th: 'logement' },
  air: { n: S => 'Ramener la pollution sous ' + num(P.tg.air(S)), tg: S => Math.max(6, Math.round(S.econ.poll - 4)), ok: (S, p) => S.econ.poll <= p.tgt, v: S => num(S.econ.poll), th: 'climat', c: S => S.econ.poll > 12 },
  pauvrete: { n: S => 'Faire reculer la pauvreté sous ' + num(P.tg.pauvrete(S) * 100, 1) + ' %', tg: S => Math.max(.05, O(S).pov - .02), ok: (S, p) => O(S).pov <= p.tgt, v: S => num(O(S).pov * 100, 1) + ' %', th: 'pauvrete', c: S => O(S).pov > .08 },
  securite: { n: () => 'Renforcer la sécurité dans les quartiers', tg: S => Math.min(.95, S.G.cov.secu + .12), ok: (S, p) => S.G.cov.secu >= p.tgt, v: (S, p) => num(S.G.cov.secu * 100) + ' sur ' + num(p.tgt * 100), th: 'securite', c: S => S.G.cov.secu < .85 },
  parc: { n: () => 'Ouvrir deux parcs ou jardins', tg: S => S.count('parc') + S.count('jardin') + 2, ok: (S, p) => S.count('parc') + S.count('jardin') >= p.tgt, v: (S, p) => Math.max(0, 2 - p.tgt + S.count('parc') + S.count('jardin')) + ' sur 2', th: 'climat' }
};
P.tg = {}; for (const k in D.PROMS) P.tg[k] = D.PROMS[k].tg;
P.taxes = p => p.ir + p.cot * .6 + p.is * .5 + p.tva + p.fonc * .4;
P.offers = (S, th) => Object.keys(D.PROMS).filter(k => { const q = D.PROMS[k]; return (!q.c || q.c(S)) && !S.prog.prom.some(p => p.id === k && !p.st) && (!th || q.th === th); });
P.promise = function (S, id, src, months) { const q = D.PROMS[id]; if (!q || S.prog.prom.some(p => p.id === id && !p.st)) return false; S.prog.prom.push({ id, n: q.n(S), tgt: q.tg(S), t0: S.t, until: S.t + (months || 24), src: src || 'Discours', st: 0 }); return true; };
P.promMonth = function (S) { for (const p of S.prog.prom) { if (p.st) continue; const q = D.PROMS[p.id]; if (q.ko && q.ko(S, p)) p.st = -1; else if (q.ok(S, p) && S.t > p.t0) p.st = 1; else if (S.t >= p.until) p.st = q.keep ? 1 : -1; if (p.st) { p.t1 = S.t; Mec.trust(S, p.st > 0 ? 2.5 : -5, (p.st > 0 ? 'Promesse tenue : ' : 'Promesse oubliée : ') + p.n.toLowerCase()); S.mec.par = clamp(S.mec.par + (p.st > 0 ? 3 : -5), -18, 18); say(S, (p.st > 0 ? 'Promesse tenue : ' : 'Promesse non tenue : ') + p.n.toLowerCase() + '.', p.st > 0 ? 'quest' : 'warn'); } } if (S.prog.prom.length > 40) S.prog.prom = S.prog.prom.filter(p => !p.st || S.t - p.t1 < 60); };
P.promVote = S => clamp(S.prog.prom.filter(p => p.st && S.t - p.t1 < 48).reduce((a, p) => a + (p.st > 0 ? 1.3 : -2.4), 0), -9, 7);
P.election = function (S, win) { if (win) S.prog.wins = (S.prog.wins || 0) + 1; for (const p of S.prog.prom) if (!p.st && p.src === 'Programme') p.until = Math.min(p.until, S.t); P.promMonth(S); root.Dis && root.Dis.invite(S, 'investiture', { win }); };

/* ============================ Familles suivies ====================================================== */
const MET = [['caissier|caissière', 'docker|docker', 'cuisinier|cuisinière', 'aide-soignant|aide-soignante', 'jardinier municipal|jardinière municipale', 'ouvrier à l\'atelier|ouvrière à l\'atelier', 'livreur|livreuse', 'boulanger|boulangère'], ['infirmier|infirmière', 'instituteur|institutrice', 'technicien|technicienne', 'conducteur de tram|conductrice de tram', 'comptable|comptable', 'éducateur|éducatrice'], ['ingénieur|ingénieure', 'médecin|médecin', 'architecte|architecte', 'avocat|avocate', 'chercheur|chercheuse', 'directeur d\'agence|directrice d\'agence'], ['ancien marin|ancienne marin-pêcheuse', 'instituteur retraité|institutrice retraitée', 'ancien facteur|ancienne factrice', 'couturier retraité|couturière retraitée']];
/* Métier accordé au prénom */
P.met = (g, r, pn) => MET[g][Math.floor(r * MET[g].length)].split('|')[D.FEMS.has(pn) ? 1 : 0]; const pers = (g, a, w) => { const n = pick(D.FIRST), o = { n, a, m: P.met(g, Math.random(), n) }; if (w) o.w = 1; return o; };
P.MET = MET; const JR = ['Lila', 'Noé', 'Anouk', 'Émile', 'Zélie', 'Tom', 'Inès', 'Sacha', 'Rose', 'Malo', 'Yasmine', 'Hugo'];
P.famInit = function (S) { const ids = Object.values(S.blds).filter(b => b.zt && b.zt[0] === 'R').sort((a, b) => C0(S, a) - C0(S, b)); const l = []; for (let g = 0; g < 4; g++) { const nm = pick(D.LAST), b = ids.length ? ids[Math.floor((g === 0 ? .12 : g === 1 ? .45 : g === 2 ? .92 : .6) * (ids.length - 1))] : null; l.push({ g, nom: nm, seed: 1 + Math.floor(Math.random() * 1e6), p: g === 3 ? [pers(3, 71), pers(3, 69)] : [pers(g, 31 + g * 4, 1), pers(g, 30 + g * 4, 1)], k: g === 3 ? [] : [{ n: pick(JR), a: 3 + g * 2 }].concat(g < 2 ? [{ n: pick(JR), a: 7 + g }] : []), bid: b ? b.id : 0, mo: 55, h: [] }); } return l; };
const C0 = (S, b) => S.lv[b.z * 64 + b.x];
/* Budget d'une famille avec les règles P0 et l'état o : la même arithmétique que le moteur, pour un cas type */
P.famBudget = function (S, f, P0, o) {
  P0 = P0 || S.P; o = o || O(S); const w = o.w, g = f.g, kids = f.k.length, l = []; let tot = 0; const add = (n, v) => { if (Math.abs(v) > .004) { l.push([n, v]); tot += v; } };
  if (g === 3) { const pen = (o.pensM || P0.retr * o.wMean * .78) * 2, t = Math.max(0, E.atr(P0, pen / 2 / o.wMean)); add('Pensions', pen); add('Impôt sur le revenu', -pen * t); }
  else { let gross = 0, ch = 0; for (const a of f.p) { if (a.w) gross += w[g]; else ch += Math.max(P0.rsa * (o.median || 1.3), P0.chom * w[g] * .85); } add('Salaires', gross); if (ch) add('Allocation chômage', ch); if (gross) add('Impôt sur le revenu', -f.p.filter(a => a.w).length * w[g] * E.atr(P0, w[g] / o.wMean)); }
  add('Allocations familiales', P0.famille * kids); if (P0.ubi) add('Revenu universel', P0.ubi * 2); const n = f.p.length + kids, rent = n * .8 * o.rentPaid * E.PRM.qual[g] * (g === 0 ? 1 - .35 * Math.min(P0.hlm * 1.6, .8) : 1); add('Loyer', -rent); if (g === 0) add('Aide au logement', rent * P0.apl); const care = .115 * (o.gdp / o.pop) * (1 - (P0.soins == null ? .78 : P0.soins)) * (g === 3 ? 5.2 : 1.5 + .5 * kids); add('Soins à leur charge', -care); const dis = Math.max(0, tot) * [.96, .9, .74, .9][g]; add('TVA sur leurs achats', -dis * P0.tva * .82 / (1 + P0.tva)); return { l, tot };
};
P.FEV = [
  { id: 'ch', c: (S, f, o) => f.g < 3 && f.p.some(a => a.w), p: (S, f, o) => .05 * o.uq[f.g], f: (S, f) => { const a = pick(f.p.filter(x => x.w)); a.w = 0; return [a.n + ' a perdu son emploi de ' + a.m + '.', -10]; } },
  { id: 'em', c: (S, f) => f.g < 3 && f.p.some(a => !a.w), p: (S, f, o) => .28 * (1 - 3 * o.uq[f.g]), f: (S, f) => { const a = pick(f.p.filter(x => !x.w)); a.w = 1; return [a.n + ' a retrouvé du travail : ' + a.m + '.', 11]; } },
  { id: 'na', c: (S, f) => f.g < 3 && f.k.length < 3 && f.p[0].a < 43, p: () => .012, f: (S, f) => { const n = pick(JR); f.k.push({ n, a: 0 }); return ['Bienvenue à ' + n + ', ' + (f.k.length > 1 ? 'nouvel enfant de la famille' : 'premier enfant de la famille') + '.', 6]; } },
  { id: 'ec', c: (S, f) => f.k.some(k => k.a >= 5 && k.a < 15), p: (S) => S.G.cov.edu < .45 ? .05 : 0, f: (S, f) => { const k = f.k.find(x => x.a >= 5); return ['La classe de ' + k.n + ' compte trente-neuf élèves.', -4]; } },
  { id: 'dip', c: (S, f) => f.k.some(k => k.a === 18 && !k.dip), p: () => .5, f: (S, f) => { const k = f.k.find(x => x.a === 18); k.dip = 1; const up = Math.random() < clamp(.28 + .12 * f.g + .3 * S.G.cov.edu + .15 * Math.min(1, S.G.univ) - .5 * (S.mec.ige - .3), .1, .9); return [k.n + (up ? ' entre à l\'université. Une première fierté.' : ' arrête ses études : la bourse ne suivait pas.'), up ? 7 : -4]; } },
  { id: 'lo', c: (S, f, o) => f.g < 2 && o.burdenQ1 > .36, p: () => .04, f: () => ['Le propriétaire augmente le loyer. Ils regardent les annonces à Valdoré.', -6] },
  { id: 'so', c: (S, f) => S.G.cov.sante < .4, p: () => .03, f: (S, f) => [pick(f.p).n + ' a attendu trois semaines un rendez-vous au dispensaire.', -4] },
  { id: 'ja', c: S => S.fl > 40, p: () => .03, f: (S, f) => [pick(f.p).n + ' a gagné le concours de balcons fleuris du quartier.', 5] },
  { id: 'co', c: (S, f) => f.g < 3 && f.mo > 58 && !f.shop, p: () => .012, f: (S, f) => { f.shop = 1; return [pick(f.p).n + ' ouvre une petite boutique de graines près du marché.', 8]; } }
];
P.famMonth = function (S) { const o = O(S); if (!S.prog.fam) S.prog.fam = P.famInit(S); for (const f of S.prog.fam) { if (S.month === 0) { for (const a of f.p) a.a++; for (const k of f.k) k.a++; f.k = f.k.filter(k => k.a < 23); } f.mo += (S.econ.sat[f.g] - f.mo) * .15; if (!S.blds[f.bid]) { const l = Object.values(S.blds).filter(b => b.zt && b.zt[0] === 'R'); if (l.length) { f.bid = pick(l).id; f.h.unshift({ t: S.t, x: 'Ils ont déménagé.' }); } } for (const e of P.FEV) if (e.c(S, f, o) && Math.random() < e.p(S, f, o)) { const [x, m] = e.f(S, f); f.mo = clamp(f.mo + m, 5, 95); f.h.unshift({ t: S.t, x, m }); if (f.h.length > 12) f.h.pop(); S.prog.famN = f.nom; break; } } };

/* ============================ Cas d'école ================================================================
   De vraies études : on parie sur le résultat, puis on le découvre. Une bonne réponse affine la prochaine
   expérience du Laboratoire.                                                                                */
D.CAS = [
  { q: 'À Stockholm, un péage est installé à l\'entrée de la ville en 2006. De combien le trafic baisse-t-il ?', o: ['D\'environ 5 %', 'D\'environ 22 %', 'D\'environ 50 %'], r: 1, x: 'Environ 22 % de voitures en moins au cordon. L\'opinion, d\'abord hostile (34 % d\'avis favorables), a voté pour au référendum, puis dépassé 70 % de soutien.', s: 'Eliasson et al., 2009', u: 'https://econpapers.repec.org/RePEc:eee:transa:v:43:y:2009:i:3:p:240-250' },
  { q: 'Des crèches israéliennes, lassées des parents en retard, instaurent une amende. Que font les parents ?', o: ['Ils arrivent à l\'heure', 'Ils sont plus souvent en retard', 'Rien ne change'], r: 1, x: 'Les retards augmentent : l\'amende devient un prix, et la gêne disparaît. Supprimer l\'amende n\'a pas ramené la ponctualité.', s: 'Gneezy & Rustichini, 2000', u: 'https://econpapers.repec.org/RePEc:ucp:jlstud:v:29:y:2000:i:1:p:1-17' },
  { q: 'On double les kilomètres d\'autoroute d\'une ville. Dix ans plus tard, le trafic…', o: ['reste le même, les bouchons fondent', 'augmente de moitié', 'augmente presque autant que les routes'], r: 2, x: 'Les kilomètres parcourus suivent les kilomètres construits, presque un pour un. Les transports en commun, eux, ne réduisent pas le trafic de façon mesurable dans cette étude.', s: 'Duranton & Turner, 2011', u: 'https://www.nber.org/papers/w15376.pdf' },
  { q: 'Au Danemark, on contrôle des contribuables tirés au sort. Quelle part des salaires, déclarés par l\'employeur, était dissimulée ?', o: ['0,3 %', '5 %', '15 %'], r: 0, x: 'Presque rien : 0,3 %. La fraude se loge dans les revenus que chacun déclare lui-même. Ce qui compte, c\'est qui transmet l\'information.', s: 'Kleven et al., 2011', u: 'https://www.nber.org/papers/w15769' },
  { q: 'En Indonésie, on annonce à des villages que 100 % des chantiers de route seront contrôlés, au lieu de 4 %. Les dépenses envolées…', o: ['ne bougent pas', 'baissent de 8 points', 'disparaissent'], r: 1, x: 'Elles baissent d\'environ 8 points. Inviter les habitants aux réunions de suivi a eu, en moyenne, peu d\'effet.', s: 'Olken, 2007', u: 'https://www.nber.org/papers/w11753' },
  { q: 'On envoie aux foyers une lettre comparant leur électricité à celle des voisins. La consommation baisse de…', o: ['2 %', '10 %', '25 %'], r: 0, x: 'Environ 2 %. Peu, mais presque gratuit : c\'est l\'effet d\'une hausse de prix bien plus voyante.', s: 'Allcott, 2011', u: 'https://ideas.repec.org/a/eee/pubeco/v95y2011i9-10p1082-1095.html' },
  { q: 'Les « coups de pouce » publiés dans les revues gagnent 8,7 points en moyenne. Déployés à grande échelle par les administrations ?', o: ['1,4 point', '8 points', '15 points'], r: 0, x: '1,4 point. Les revues retiennent surtout les succès : c\'est le biais de publication.', s: 'DellaVigna & Linos, 2022', u: 'https://www.nber.org/papers/w27594' },
  { q: 'Aux États-Unis, un robot de plus pour mille salariés : que devient l\'emploi local ?', o: ['Il augmente un peu', 'Il baisse de 0,2 point', 'Il baisse de 5 points'], r: 1, x: 'Le taux d\'emploi recule d\'environ 0,2 point et les salaires de 0,42 %.', s: 'Acemoglu & Restrepo, 2020', u: 'https://www.nber.org/papers/w23285.pdf' },
  { q: 'Quel dépassement de coût moyen pour les grands projets ferroviaires ?', o: ['5 %', '20 %', '45 %'], r: 2, x: 'Près de 45 %, contre 34 % pour les ponts et tunnels et 20 % pour les routes. Se comparer aux projets passés vaut mieux que croire au sien.', s: 'Flyvbjerg et al.', u: 'https://arxiv.org/pdf/1303.7400' },
  { q: 'À Barcelone, les locations touristiques ont fait monter les loyers…', o: ['de 1,9 % en moyenne, 7 % dans les quartiers les plus touchés', 'de 15 % partout', 'pas du tout'], r: 0, x: 'Un effet modeste en moyenne et marqué là où les annonces se concentrent.', s: 'Garcia-López et al., 2020', u: 'https://discovery.ucl.ac.uk/id/eprint/10172148/' },
  { q: 'Si les villes d\'Europe portaient leur couvert d\'arbres à 30 %, elles éviteraient…', o: ['5 % des décès dus à l\'îlot de chaleur', 'plus d\'un tiers de ces décès', 'tous ces décès'], r: 1, x: 'Plus d\'un tiers, pour 0,4 °C de moins en moyenne.', s: 'Iungman et al., 2023', u: 'https://researchonline.lshtm.ac.uk/4668939' },
  { q: 'À Groningue, un tract est accroché aux vélos. Devant un mur tagué, combien de cyclistes le jettent par terre ?', o: ['33 %, comme devant un mur propre', '69 %, deux fois plus', '95 %'], r: 1, x: '69 % contre 33 % devant un mur propre. Le désordre se propage d\'une règle à l\'autre.', s: 'Keizer, Lindenberg & Steg, 2008', u: 'https://www.nationalgeographic.com/science/article/the-spread-of-disorder-can-graffiti-promote-littering-and-theft' },
  { q: 'Hanoï, 1902 : une prime est versée pour chaque queue de rat rapportée. Que se passe-t-il ?', o: ['Les rats disparaissent', 'On élève des rats', 'Personne ne participe'], r: 1, x: 'On retrouve des rats vivants sans queue, puis des élevages. Une prime récompense ce qu\'on mesure, pas ce qu\'on veut.', s: 'Vann, historien', u: 'https://en.wikipedia.org/wiki/Great_Hanoi_Rat_Massacre' },
  { q: 'Finlande, 2017 : 2 000 chômeurs reçoivent un revenu sans condition. L\'emploi la première année…', o: ['s\'effondre', 'ne bouge presque pas', 'double'], r: 1, x: 'Environ une demi-journée de travail en plus par an, et un meilleur moral. L\'effet de la deuxième année se mélange à une autre réforme.', s: 'Ministère finlandais des Affaires sociales, 2020', u: 'https://stm.fi/en/-/perustulokokeilun-tulokset-tyollisyysvaikutukset-vahaisia-toimeentulo-ja-psyykkinen-terveys-koettiin-paremmaksi' },
  { q: 'Des travailleurs préparent des enveloppes pour un hôpital. Un discours charismatique, plutôt que neutre, change leur production de…', o: ['0 %', '17 %', '60 %'], r: 1, x: 'Environ 17 % de plus, l\'ordre de grandeur d\'une prime au rendement. Les deux discours avaient le même nombre de mots.', s: 'Antonakis, d\'Adda, Weber & Zehnder, 2022', u: 'https://econpapers.repec.org/RePEc:inm:ormnsc:v:68:y:2022:i:9:p:6355-6381' },
  { q: 'Les électeurs créditent-ils davantage un élu qui annonce…', o: ['une grosse subvention', 'souvent, même de petites sommes', 'uniquement des emplois'], r: 1, x: 'Ils réagissent au nombre d\'annonces bien plus qu\'aux montants.', s: 'Grimmer, Messing & Westwood, 2012', u: 'https://www.cambridge.org/core/journals/american-political-science-review/article/how-words-and-money-cultivate-a-personal-vote-the-effect-of-legislator-credit-claiming-on-constituent-credit-allocation/7538BBE494CE31274DAE7F9F2E220F04' }
];
P.casReady = S => P.open(S, 'pan', 'labo') && S.t >= (S.prog.casT || 0) && Object.keys(S.prog.cas).length < D.CAS.length;
P.casNext = S => D.CAS.findIndex((_, i) => S.prog.cas[i] == null);
P.casAnswer = function (S, i, k) { const ok = D.CAS[i].r === k; S.prog.cas[i] = ok ? 1 : 0; S.prog.casT = S.t + 2; if (ok) S.prog.lab.pts = Math.min(4, S.prog.lab.pts + 1); return ok; };

/* ============================ Herbier ======================================================================= */
D.HERB = [
  { id: 'paquerette', n: 'Pâquerette', h: 'Planter trente fois', c: ['#ffffff', '#f4b73f'], t: S => S.stats.planted >= 30 }, { id: 'coquelicot', n: 'Coquelicot', h: 'Parler à vingt habitants', c: ['#e8485c', '#2b2140'], t: S => S.dis.nt >= 20, pl: 22 }, { id: 'lavande', n: 'Lavande', h: 'Cinq champs cultivés et un air pur', c: ['#8a63d8', '#b79af0'], t: S => S.econ.poll < 14 && Object.values(S.blds).filter(b => b.zt === 'A').length >= 5, pl: 23 },
  { id: 'tulipe', n: 'Tulipe', h: 'Traverser une bulle immobilière', c: ['#f47a3c', '#f4b73f'], t: S => S.mec.im.nk > 0, pl: 24 }, { id: 'tournesol', n: 'Tournesol', h: 'Couvrir 130 % des besoins en électricité, sans charbon', c: ['#f4b73f', '#6a4226'], t: S => S.G.energy > 1.3 && !S.count('charbon') && S.pop > 900, pl: 25 }, { id: 'rose', n: 'Rose ancienne', h: 'Atteindre 75 de relations avec Roseraie-les-Bains', c: ['#ff7fb0', '#c9324a'], t: S => S.econ.partners.find(j => j.id === 'rose').rel >= 75, pl: 26 },
  { id: 'muguet', n: 'Muguet', h: 'Un discours réussi le 1er Mai', c: ['#ffffff', '#5fae4c'], t: S => S.dis.ok.travail }, { id: 'bleuet', n: 'Bleuet de France', h: 'Une commémoration réussie', c: ['#4c7be0', '#2b2140'], t: S => S.dis.ok.armistice || S.dis.ok.mai8 }, { id: 'nenuphar', n: 'Nénuphar', h: 'Signer le pacte de la mer', c: ['#ffb8d2', '#f4b73f'], t: S => S.mec.mer.pact },
  { id: 'edelweiss', n: 'Edelweiss', h: 'Garder un solde positif deux ans de suite', c: ['#fff8ec', '#e9c46a'], t: S => S.hist.length >= 24 && S.hist.slice(-24).every(x => x.bal > 0) }, { id: 'orchidee', n: 'Orchidée', h: 'Construire la serre botanique', c: ['#b67af0', '#ffd54a'], t: S => S.count('serre') }, { id: 'arum', n: 'Arum', h: 'Sortir d\'une épidémie avec moins de 0,2 % de victimes', c: ['#ffffff', '#ffd54a'], t: S => S.mec.epL && S.mec.epL.dead / S.pop < .002 },
  { id: 'chardon', n: 'Chardon', h: 'Négocier la fin d\'un mouvement social', c: ['#8a6ad0', '#3fa66b'], t: S => S.soc.past.some(p => p.why === 'accord') }, { id: 'passiflore', n: 'Passiflore', h: 'Dix filières actives', c: ['#6f8dff', '#ffffff'], t: S => S.prog.fil.on.length >= 10 }, { id: 'graine', n: 'Rose des vents', h: 'Retrouver douze graines égarées en ville', c: ['#56c0c8', '#f4b73f'], t: S => S.prog.gr.length >= 12 }, { id: 'immortelle', n: 'Immortelle', h: 'Tenir huit promesses', c: ['#ffd54a', '#e08a4c'], t: S => S.prog.prom.filter(p => p.st > 0).length + (S.prog.kept || 0) >= 8 }
];
D.NEWPL = [{ k: 22, n: 'Coquelicots', cost: 9 }, { k: 23, n: 'Lavande', cost: 11 }, { k: 24, n: 'Tulipes', cost: 12 }, { k: 25, n: 'Tournesols', cost: 10 }, { k: 26, n: 'Roseraie', cost: 14 }];
P.plants = S => D.NEWPL.filter(p => D.HERB.some(h => h.pl === p.k && S.prog.herb[h.id]));
P.herbCheck = function (S) { for (const h of D.HERB) if (!S.prog.herb[h.id]) { let ok = false; try { ok = h.t(S); } catch (e) { ok = false; } if (ok) { S.prog.herb[h.id] = S.t || 1; say(S, 'Herbier : ' + h.n + (h.pl ? ', désormais disponible chez vos jardiniers.' : ' rejoint votre collection.'), 'quest'); City().on.herb && City().on.herb(h); return; } } };

/* ============================ État et horloge ================================================================= */
P.init = function (S, fresh) {
  const q = S.prog = S.prog || { neuf: 1 }; const old = q.neuf && !fresh; delete q.neuf;
  const d = { age: 1, ageT: 0, libre: 0, voc: [], fil: null, lab: null, pj: [], prom: [], fam: null, cas: {}, casT: 0, herb: {}, gr: [], wins: 0, vu: {}, ask: 0 }; for (const k in d) if (q[k] === undefined) q[k] = d[k];
  if (!q.fil) q.fil = { on: ['ble', 'fleurs', 'peche'], pr: {}, tgt: null, fund: 1, choc: null }; if (!q.lab) q.lab = { bel: {}, run: null, done: 0, pub: [], bil: [], pts: 0 };
  if (old) { const p = S.pop, n = S.cantons.filter(c => c.on).length; q.age = p > 9000 ? 4 : p > 3500 ? 4 : p > 1300 && n > 1 ? 3 : p > 600 ? 2 : 1; for (const k in P.PAN) q.vu[k] = 1; } // partie commencée avant les âges : placée à l'âge qui lui correspond
  if (S.econ && !S.econ.hid) { S.econ.hid = {}; const soft = S.dif === 'promenade'; for (const k in E.HID0) { const h = E.HID[k]; let u = 0; for (let i = 0; i < 6; i++) u += City().hash(S.seed, i * 7 + 3, k.length * 31 + k.charCodeAt(0)); S.econ.hid[k] = old || soft ? h.m : clamp(h.m + (u - 3) * 1.414 * h.sd, h.lo, h.hi); } }
  for (const k in E.HID0) if (!q.lab.bel[k]) q.lab.bel[k] = { m: E.HID[k].m, sd: E.HID[k].sd * (S.dif === 'promenade' ? .4 : 1) }; return q;
};
P.mods = function (S, G, add) {
  const q = S.prog; if (!q) return; for (const id of q.voc) { const v = P.vocAll[id]; if (v) for (const k in v.m) add(k, v.m[k]); } const f = q.fil; for (const id of f.on) { if (['ble', 'fleurs', 'peche'].includes(id)) continue; const n = D.FIL[id]; add('exp_' + n.s, .022 * Math.pow(n.c, .7)); add('tfp_' + n.s, .0035 * n.c); if (n.s === 'tourisme') add('tour', .03 * n.c); } const ice = P.ice(S); add('know', .00022 * Math.max(0, ice - 3.2));
  if (f.choc) { const w = .5 / Math.max(3, f.on.length), s = D.FIL[f.choc.id].s; add('exp_' + s, (f.choc.up ? 1 : -1) * w); add('tfp_' + s, (f.choc.up ? 1 : -1) * w * .25); } const nh = Object.keys(q.herb).length; if (nh) add('tour', .006 * nh);
  for (const k in S.blds) { const o = S.blds[k], b = D.B[o.t]; if (b && b.hous) { G.housing += b.hous; G.tilesRes += 3; } }
};
P.day = function (S, d) { const q = S.prog; if (!O(S)) return; if (d === 13) P.herbCheck(S); if (d === 18 && q.age < 5 && !q.ask) { const g = P.goals(S); if (g.ok >= g.need && g.clef) { q.ask = 1; S.queue.push({ k: 'age' }); City().on.popup && City().on.popup(); } } };
P.month = function (S) { const q = S.prog; P.filMonth(S); if (q.lab.run && S.t >= q.lab.run.end) P.expEnd(S); P.bilans(S); P.pjMonth(S); P.promMonth(S); P.famMonth(S); };
root.Prog = P; if (typeof module !== 'undefined') module.exports = P;
})(typeof window !== 'undefined' ? window : globalThis);
