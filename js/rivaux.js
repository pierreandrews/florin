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
R.init = function (S) {
  C = root.City; S.riv = S.riv || { feed: [], claims: [], act: {} }; if (S.rank == null) S.rank = 7;
  for (const j of S.econ.partners) { const q = R.INIT[j.id]; if (j.gdp0 == null) Object.assign(j, { gdp0: j.gdp / (S.econ.frontier || 1), is0: j.is, amen0: j.amen, tb: j.tar, tour: 1, pop: q.pop, u: q.u, sat: q.sat, cy: 0, crise: 0, bg: 0, bleft: 0, dump: null, div: 0, mv: [], nx: S.t + 5 + Math.floor(rnd() * 12) }); }
};

/* ---------- Classement : construit comme l'IDH, moyenne géométrique de trois notes ---------- */
R.score = function (y, u, sat) {
  const a = clamp(Math.log(y / 12) / Math.log(100 / 12), .05, 1), b = clamp((.27 - u) / .24, .05, 1), c = clamp(sat / 100, .05, 1);
  return { a: a * 100, b: b * 100, c: c * 100, s: 100 * Math.cbrt(a * b * c) };
};
R.table = function (S) {
  const o = S.econ.out, l = S.econ.partners.map(j => { const y = j.gdp * (1 + j.cy) / j.pop; return Object.assign({ id: j.id, n: nm(j), col: D.CITIES[j.id].c, y, u: j.u, sat: j.sat }, R.score(y, j.u, j.sat)); });
  l.push(Object.assign({ id: null, n: S.name, col: '#e8485c', y: o.gdppc, u: o.u, sat: o.satAvg }, R.score(o.gdppc, o.u, o.satAvg))); return l.sort((a, b) => b.s - a.s);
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
  const w = R.INIT[j.id].w, l = []; let t = 0; for (const k in R.MOVES) { if (j.mv[0] && j.mv[0].k === k) continue; const v = Math.max(0, R.MOVES[k].u(S, j)) * (w[k] || .5), p = v * v; if (p > .01) { l.push([k, p]); t += p; } }
  if (!l.length) return; let r = rnd() * t; for (const [k, p] of l) { r -= p; if (r <= 0) { const q = R.MOVES[k], a = q.f(S, j); if (!a) return; note(S, j, k, q.n, a.x, a.y); return; } }
}
function note(S, j, k, n, x, y) { const m = { t: S.t, id: j.id, k, n, x, y }; j.mv.unshift(m); j.mv.length = Math.min(j.mv.length, 5); S.riv.feed.unshift(m); S.riv.feed.length = Math.min(S.riv.feed.length, 24); C.say(S, nm(j) + ' : ' + n.toLowerCase() + '. ' + x, 'riv'); }

/* ---------- Un mois chez les voisins --------------------------------------------------------- */
R.month = function (S) {
  R.init(S); const f = C.dif(S), e = S.econ, o = e.out;
  for (const j of e.partners) {
    // Conjoncture propre : choc commun (cycle mondial) et choc local persistant
    j.cy = clamp(j.cy * .95 + (rnd() + rnd() + rnd() - 1.5) * .020 * f.vol + .06 * e.cycle, -.16, .08);
    if (j.crise > 0) { j.crise--; j.cy = Math.min(j.cy, -.05); if (!j.crise) C.say(S, nm(j) + ' sort de la crise.', 'riv'); }
    else if (S.t > 14 && j.cy < -.035 && rnd() < .035 * f.vol) { j.crise = 14 + Math.floor(rnd() * 14); j.cy -= .05; note(S, j, 'crise', 'Crise économique', 'Commandes en chute, chômage en hausse.', 'Elle vous achète moins. Ses habitants regardent ailleurs.'); if (!S.queue.some(q => q.k === 'crise')) S.queue.push({ k: 'crise', id: j.id }); }
    if (j.bleft > 0 && --j.bleft <= 0) j.bg = 0; if (j.dump && --j.dump.left <= 0) { j.pr[j.dump.k] /= .94; j.dump = null; }
    // Emploi (loi d'Okun), bien-être et population suivent
    const q = R.INIT[j.id], lead = Math.log(j.gdp / (j.gdp0 * e.frontier)); j.u += (clamp(q.u - .75 * j.cy - .10 * lead, .025, .24) - j.u) * .15;
    j.sat += (clamp(q.sat + 130 * (j.amen - j.amen0) + 110 * j.cy + 40 * lead - 60 * (j.u - q.u), 15, 92) - j.sat) * .08; j.pop *= 1 + .0004 + .0010 * lead + .010 * (j.amen - j.amen0) / 12;
    if (S.t >= j.nx) { move(S, j); j.nx = S.t + Math.max(3, Math.round((6 + rnd() * 9) / f.agr)); }
  }
  // Créances sur les cités que vous avez aidées
  for (const c of S.riv.claims) { const j = C.partner(S, c.id); if (j.cy < -.10 && rnd() < .06) { c.left = 0; j.rel = Math.max(0, j.rel - 8); C.say(S, nm(j) + ' ne vous remboursera pas : la crise a vidé ses caisses.', 'warn'); continue; } e.cash += c.pay; if (--c.left === 0) C.say(S, nm(j) + ' a fini de vous rembourser.', 'eco'); } S.riv.claims = S.riv.claims.filter(c => c.left > 0);
  const tb = R.table(S), rk = tb.findIndex(x => !x.id) + 1; if (S.t > 6 && rk !== S.rank) { const up = rk < S.rank, o2 = tb[up ? rk : rk - 2]; C.say(S, up ? S.name + ' passe ' + R.ord(rk) + ' de l\'Archipel, devant ' + o2.n + '.' : S.name + ' recule au ' + rk + 'e rang : ' + o2.n + ' vous dépasse.', up ? 'quest' : 'riv'); } S.rank = rk;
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
