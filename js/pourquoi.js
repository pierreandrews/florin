/* ============================================================================
   FLORIN — Pourquoi l'on s'installe, ou non
   Lit la cité et le moteur économique, et dit en clair ce qui fait venir une
   famille ou une entreprise. Ne décide de rien : les règles sont dans city.js
   (terrains, chantiers) et econ.js (rentabilité, migrations).
   ========================================================================== */
(function (root) {
'use strict';
const C = root.City || require('./city.js'), D = root.Data || require('./data.js'), Prog = root.Prog, PRM = root.Econ.PRM;
const W = {}, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), pc = x => Math.round(x * 100) + ' %', nb = (n, a, b) => n + ' ' + (n > 1 ? b : a);

/* q : qui ; un : le chantier attendu ; ter : le terrain ; aide : ce qui améliore la rentabilité */
W.SECT = {
  R: { q: 'Des habitants', ic: 'maison', ter: 'Un terrain à logements', rien: 'Aucun terrain à logements n\'est libre' },
  agri: { q: 'Des champs', ic: 'plante', un: 'Un champ', ouvrir: 'cultiver un champ', ter: 'Un terrain agricole', aide: 'des habitants à nourrir, des ventes aux cités voisines' },
  indus: { q: 'Des ateliers et des usines', ic: 'usine', un: 'Un atelier', ouvrir: 'ouvrir un atelier', ter: 'Un terrain industriel', aide: 'des ventes aux cités voisines, des bras disponibles, du courant' },
  commerce: { q: 'Des commerces', ic: 'don', un: 'Un commerce', ouvrir: 'ouvrir un commerce', ter: 'Un terrain à commerces', aide: 'des habitants plus nombreux et mieux payés, des visiteurs' },
  tourisme: { q: 'Des hôtels', ic: 'soleil', un: 'Un hôtel', ouvrir: 'ouvrir un hôtel', ter: 'Un terrain hôtelier', aide: 'des plages, des jardins, des monuments, des rues calmes' },
  bureaux: { q: 'Des bureaux', ic: 'job', un: 'Un immeuble de bureaux', ouvrir: 'ouvrir des bureaux', ter: 'Un terrain à bureaux', aide: 'des diplômés, une cité dense, de bons transports' }
};
W.liste = S => Object.keys(W.SECT).filter(s => Prog.open(S, 'dem', s));
const voie = S => S.count('mairie') ? 'une rue' : 'un chemin';
/* La demande qui décide vraiment des chantiers, reports compris */
W.dem = (S, s) => S.eff && S.eff[s] != null ? S.eff[s] : S.econ.demand[s] || 0;
/* Le prochain chantier, en jours, si rien ne change */
W.delai = function (S, s) {
  const d = W.dem(S, s); if (d <= .02) return null; const u = C.unite(S, s), z = D.ZONES.find(q => q && q.s === s); return Math.max(0, Math.ceil((z.cap[0] - u * .35 - (S.acc[s] || 0)) / (d * u / 30)));
};
const dans = j => j <= 1 ? 'd\'ici un jour' : j > 60 ? 'dans plus de deux mois' : 'dans ' + j + ' jours environ';

/* Une condition : v = 1 remplie, 0 passable, -1 manquante ; t : la condition ; d : où l'on en est ; f : quoi faire */
function terrain(S, s, T) {
  const n = T.pres.length, m = T.loin.length, x = W.SECT[s]; const d = n ? nb(n, 'case prête', 'cases prêtes') + (m ? ', ' + m + ' trop loin d\'' + voie(S) : '') + '.' : m ? nb(m, 'case réservée, mais trop loin', 'cases réservées, mais toutes trop loin') + '.' : S.free && S.free[s] ? 'Aucune case libre, mais des bâtiments peuvent encore grandir.' : 'Aucune case libre.';
  return { k: 'terrain', v: n ? 1 : !m && S.free && S.free[s] ? 0 : -1, t: x.ter + ', à deux cases au plus d\'' + voie(S), d, f: n ? null : m ? 'Tracez ' + voie(S) + ' à côté.' : 'Dessinez-en dans « Zones ».' };
}
function habitants(S, T) {
  const o = S.econ.out, l = [terrain(S, 'R', T)];
  if (S.fond) {
    const p = Math.max(0, Math.floor(C.toits(S) - S.pop)), v = Math.floor(C.vivres(S)), ok = S.pop + 3 <= C.vivres(S), A = Prog.open(S, 'zone', 'A'), I = Prog.open(S, 'zone', 'I');
    l.push({ k: 'toit', v: p >= 3 ? 1 : T.pres.length ? 0 : -1, t: 'Un toit libre', d: nb(p, 'place libre', 'places libres') + '. Une maison se bâtit d\'elle-même dès qu\'il en reste moins de dix.' });
    l.push({ k: 'vivres', v: ok ? 1 : -1, t: 'De quoi vivre', d: 'De quoi nourrir ' + v + ' personnes, vous êtes ' + Math.round(S.pop) + '.' + (A ? ' Un champ en nourrit trois de plus' + (I ? ', un atelier dix-sept.' : '.') : ''), f: ok ? null : A ? 'Réservez des champs' + (I ? ' ou un atelier' : '') + '.' : null }); return l;
  }
  const a = o.att || { rev: 0, serv: 0, cadre: 0, riv: 0 }, p = Math.max(0, Math.floor(S.G.housing * .985 - S.pop)), att = Math.round(o.file || 0), niv = (x, h, b) => x > h ? 1 : x > b ? 0 : -1;
  l.push({ k: 'toit', v: p >= 2 ? 1 : -1, t: 'Un logement libre', d: nb(p, 'place libre', 'places libres') + (att >= 2 ? ', ' + att + ' personnes en attente.' : '.'), f: p >= 2 ? null : 'Réservez des terrains à logements.' });
  l.push({ k: 'travail', v: o.u < .10 ? 1 : o.u < .18 ? 0 : -1, t: 'Du travail', d: 'Chômage à ' + pc(o.u) + '. Plus il est bas, plus on vient.', f: o.u < .10 ? null : 'Réservez des terrains aux entreprises qui en demandent.' });
  const r = a.rev + a.riv; l.push({ k: 'revenu', v: niv(r, -.06, -.22), t: 'Un niveau de vie correct', d: 'Salaires, prix, impôts et loyers réunis : ' + (r > .06 ? 'mieux qu\'ailleurs.' : r > -.06 ? 'comme ailleurs.' : r > -.22 ? 'un peu moins bien qu\'ailleurs.' : 'nettement moins bien qu\'ailleurs.') });
  if (Prog.open(S, 'cat', 'edu')) { const cv = [['edu', 'l\'école'], ['sante', 'les soins'], ['secu', 'la sécurité'], ['culture', 'la culture'], ['vert', 'les parcs']].filter(c => Prog.open(S, 'cat', { culture: 'cult' }[c[0]] || (c[0] === 'secu' ? 'sante' : c[0]))).sort((x, y) => S.G.cov[x[0]] - S.G.cov[y[0]]), w = cv[0]; l.push({ k: 'serv', v: niv(a.serv, -.04, -.14), t: 'Des services', d: a.serv > -.04 ? 'Ils suffisent à une cité de cette taille.' : 'Ils manquent encore' + (w ? '. Le plus faible : ' + w[1] + ', ' + pc(S.G.cov[w[0]]) + ' de la cité.' : '.') }); }
  const sec = o.short != null && o.short < .995; l.push({ k: 'cadre', v: sec ? -1 : niv(a.cadre, -.03, -.15), t: 'Un cadre agréable', d: sec ? 'L\'eau ou le courant manque.' : 'Verdure, air et trajets : ' + (a.cadre > .04 ? 'mieux que chez les voisines.' : a.cadre > -.03 ? 'comme chez les voisines.' : 'moins bien que chez les voisines.'), f: sec ? 'Ajoutez un château d\'eau ou une éolienne.' : null });
  return l;
}
function entreprises(S, s, T) {
  const e = S.econ, o = e.out, x = W.SECT[s], l = [terrain(S, s, T)];
  if (S.fond) { const v = Math.floor(C.vivres(S)), r = v - S.pop; l.push({ k: 'vivres', v: r < 20 ? 1 : 0, t: 'Des bouches à nourrir', d: 'De quoi nourrir ' + v + ' personnes, vous êtes ' + Math.round(S.pop) + '. ' + (r < 14 ? T.pres.length ? 'Les familles s\'y mettent elles-mêmes.' : 'Les familles s\'y mettront dès qu\'un terrain sera prêt.' : 'Rien ne presse encore.') }); return l; }
  const q = e.qs[s], ut = e.K[s] / (S.G.Kcap[s] + PRM.Kmin), rat = o.rat || [1, 1, 1], m = s === 'bureaux' ? rat[2] : Math.min(rat[0], rat[1]);
  l.push({ k: 'marge', v: q > 1.02 ? 1 : q > .94 ? 0 : -1, t: 'Une affaire qui rapporte', d: 'Le rendement couvre ' + pc(q) + ' du coût de l\'argent investi. Il faut dépasser 100 %. Ce qui aide : ' + x.aide + '.' });
  if (q > 1) l.push({ k: 'locaux', v: ut > .70 ? 1 : ut > .56 ? 0 : -1, t: 'Des locaux déjà bien remplis', d: 'Ils le sont à ' + pc(clamp(ut, 0, 1)) + '. On ne bâtit du neuf qu\'au-dessus de 55 %.' });
  l.push({ k: 'bras', v: m < .97 ? -1 : o.u < .04 ? 0 : 1, t: s === 'bureaux' ? 'Des diplômés à embaucher' : 'Des bras à embaucher', d: m < .97 ? 'Il en manque : des postes restent vides.' : 'Chômage à ' + pc(o.u) + '.', f: m < .97 ? s === 'bureaux' ? 'Développez les écoles.' : 'Logez plus de monde.' : null });
  if (Prog.open(S, 'cat', 'res') && o.short != null && o.short < .995) l.push({ k: 'reseau', v: -1, t: 'De l\'eau et du courant', d: 'Il en manque : les machines tournent au ralenti.', f: 'Ajoutez un château d\'eau ou une éolienne.' });
  if (Prog.open(S, 'sli', 'is')) { const p = e.partners.reduce((a, j) => a + j.is, 0) / e.partners.length, g = S.P.is - p; l.push({ k: 'impot', v: g > .04 ? -1 : g < .01 ? 1 : 0, t: 'Des impôts supportables', d: 'Impôt sur les sociétés : ' + pc(S.P.is) + ', contre ' + pc(p) + ' en moyenne chez les voisines.' }); }
  if (W.dem(S, s) - (e.demand[s] || 0) > .05) l.push({ k: 'report', v: 1, t: 'Des entrepreneurs en avance', d: 'Commerçants et hôteliers n\'ont pas encore leur place ici : ils se tournent vers les champs et les ateliers.' });
  return l;
}

/* Le verdict d'un secteur : et = 'oui' (cela vient), 'mou' (rien ne presse), 'non' (cela bloque) */
W.sect = function (S, s) {
  const T = C.terrains(S, s), o = S.econ.out, x = W.SECT[s], n = T.pres.length, m = T.loin.length; let et = 'mou', titre, cons = null, l;
  if (s === 'R' && C.attend(S)) return { s, q: x.q, ic: x.ic, et: 'mou', titre: 'Tout commence par la première maison.', cons: 'Dans « Zones », prenez les maisons et cliquez où vous voulez. Pour elle seule, un chemin se trace tout seul.', l: [], T };
  l = s === 'R' ? habitants(S, T) : entreprises(S, s, T); const c = k => l.find(q => q.k === k), libre = S.free && S.free[s];
  if (s === 'R') {
    const place = c('toit').v > 0;
    if (!place && !n && m) { et = 'non'; titre = 'Vos terrains à logements sont trop loin d\'' + voie(S) + '.'; }
    else if (!place && !n && !libre) { et = 'non'; titre = x.rien + '.'; }
    else if (S.fond) { if (c('vivres').v < 0) { et = 'non'; titre = 'Des familles hésitent : il n\'y a pas de quoi nourrir plus de monde.'; } else { et = 'oui'; titre = place ? 'Une famille arrive bientôt.' : 'Une maison se bâtit, une famille suivra.'; } }
    else if (o.mig < -.5) { et = 'non'; titre = 'Des habitants s\'en vont : environ ' + Math.max(1, Math.round(-o.mig)) + ' par mois.'; }
    else if (o.mig >= 1) { et = 'oui'; titre = 'Environ ' + nb(Math.round(o.mig), 'personne arrive', 'personnes arrivent') + ' chaque mois.'; }
    else if ((o.file || 0) >= 2) { et = 'oui'; titre = 'Des familles attendent la fin des chantiers.'; }
    else titre = 'Peu de monde vient en ce moment.';
  } else {
    const d = W.dem(S, s), j = W.delai(S, s);
    if (d > .02 && n) { et = 'oui'; titre = x.un + ' s\'installe ' + (S.fond && C.vivres(S) - S.pop < 14 ? 'd\'ici un jour' : dans(j)) + '.'; if (j > 60 && !S.fond) et = 'mou'; }
    else if (d > .02 && m) { et = 'non'; titre = 'On voudrait ' + x.ouvrir + ', mais vos terrains sont trop loin d\'' + voie(S) + '.'; }
    else if (d > .02 && libre) { et = 'mou'; titre = 'Les bâtiments en place s\'agrandissent, faute de terrain.'; }
    else if (d > .02) { et = 'non'; titre = 'On voudrait ' + x.ouvrir + ', mais aucun terrain n\'est prêt.'; }
    else if (d < -.45) { et = 'non'; titre = 'Personne n\'investit : l\'affaire ne rapporte pas assez.'; }
    else titre = c('marge') && c('marge').v > 0 && c('locaux') && c('locaux').v < 1 ? 'On remplit d\'abord les locaux qui existent.' : 'Il y en a assez pour l\'instant.';
  }
  const b = l.find(q => q.v < 0 && q.f) || null; if (b && et !== 'oui') cons = b.f; return { s, q: x.q, ic: x.ic, et, titre, cons, l, T };
};
/* Ce que voit une seule case réservée */
W.case = function (S, i) {
  const x = i % C.W, z = i / C.W | 0, zo = D.ZONES[S.zone[i]], ok = C.access(S, x, z), v = W.sect(S, zo.s), l = [{ k: 'rue', v: ok ? 1 : -1, t: ok ? 'Une rue à portée' : 'Trop loin d\'' + voie(S), d: ok ? null : 'Il en faut ' + voie(S).replace('une rue', 'une').replace('un chemin', 'un') + ' à deux cases au plus. Sans cela, rien ne se bâtira ici.' }];
  if (zo.s === 'R' && !S.fond) l.push({ k: 'air', v: S.fPol[i] > .3 ? -1 : S.fPol[i] > .12 ? 0 : 1, t: 'Un air respirable', d: S.fPol[i] > .12 ? 'Les fumées gênent : les familles choisissent d\'abord d\'autres cases.' : null });
  return { ok, titre: ok ? v.titre : 'Rien ne se bâtira ici sans ' + voie(S).split(' ')[1] + '.', et: ok ? v.et : 'non', l: l.concat(v.l.filter(q => q.k !== 'terrain')), n: v.T.pres.length };
};
/* Ce qui bloque le plus, en une phrase, ou rien : terrains trop loin, terrains absents, vivres */
W.frein = function (S) {
  if (C.attend(S) || !S.econ.out || S.prog.libre) return null; let best = null, p = 0; for (const s of W.liste(S)) { const v = W.sect(S, s), d = s === 'R' ? 1 : W.dem(S, s); if (v.et !== 'non' || s !== 'R' && d < .3) continue; const t = v.l.find(q => q.k === 'terrain'), w = (t.v < 0 ? v.T.loin.length ? 3 : 2 : s === 'R' ? 2.5 : 0) + (s === 'R' ? .4 : d * .2); if (w > p && w >= 2) { p = w; best = { s, ic: v.ic, t: v.titre, f: v.cons }; } } return best;
};
root.Why = W; if (typeof module !== 'undefined') module.exports = W;
})(typeof window !== 'undefined' ? window : globalThis);
