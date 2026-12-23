/* ============================================================================
   FLORIN — Mécanismes lents et crises
   ----------------------------------------------------------------------------
   Ce qui se construit ou se dégrade sur des années : confiance, marché immobilier,
   ségrégation et ascenseur social, trafic induit, mer partagée, vague de robots,
   épidémie, canicules. Le moteur (econ.js) garde ses équations ; ce fichier lui
   transmet des modificateurs, comme les lois ou les événements.
   Sources et réglages : docs/MODELE.md, sections 10 à 12.
   Ne dépend pas de l'affichage (testable avec node).
   ========================================================================== */
(function (root) {
'use strict';
const E = root.Econ || require('./econ.js'), D = root.Data || require('./data.js'), M = {}, clamp = E.clamp, rnd = () => Math.random();
const City = () => root.City, say = (S, t, k) => City() && City().say(S, t, k), pol = (S, k) => S.P[k] == null ? E.POLICY[k].d : S.P[k];

M.init = function (S) {
  const q = S.mec = S.mec || {}; const d = { tr: 50, par: 0, why: [], im: null, ep: null, epT: -99, heat: null, rob: 0, robOn: 0, robRep: null, mer: { x: .75, q: 1, pact: 0, e: { azur: 1, rose: .8, valdo: .7, ferru: .9 } }, seg: .2, ige: .3, cp: null, pea: 0, later: [], h: [] };
  for (const k in d) if (q[k] === undefined) q[k] = d[k]; if (!q.im) q.im = { p: 1, e: 0, x: 0, cr: .45, f0: null, bust: 0, sev: 0, hist: [] }; return q;
};

/* ---------- Confiance (capital social) ------------------------------------------------------
   Jauge de 0 à 100. Elle monte lentement et tombe vite : parole tenue, comptes ouverts et
   justice sociale d'un côté ; passages en force, scandales et promesses oubliées de l'autre.   */
M.trust = function (S, v, why) { const q = S.mec; q.tr = clamp(q.tr + v, 2, 98); if (why) { q.why.unshift({ t: S.t, v: Math.round(v * 10) / 10, n: why }); if (q.why.length > 14) q.why.pop(); } };
M.trustTarget = function (S) {
  const o = S.econ.out; if (!o) return { v: 50, parts: {} };
  const parts = { 'Satisfaction des habitants': .34 * (o.satAvg - 52), 'Inégalités': -70 * clamp(o.gini - .27, -.08, .2), 'Sécurité': -16 * clamp(o.crime - .25, -.2, .6), 'Écoles': 9 * (S.G.cov.edu - .5), 'Parole tenue': S.mec.par, 'Partage du pouvoir': S.pol.on ? 3 * (S.pol.dec - 1) : 0, 'Paiements en retard': o.arrears ? -14 : 0, 'Défauts passés': -8 * Math.min(1, S.econ.credit.defaults.filter(x => S.econ.t - x.t < 60).length) };
  let v = 50; for (const k in parts) v += parts[k]; return { v: clamp(v, 5, 95), parts };
};

/* ---------- Immobilier : prix extrapolatifs et crédit --------------------------------------------
   Le prix suit la valeur d'usage (loyer, taux), plus ce que les acheteurs espèrent gagner. Quand
   l'apport exigé est faible, l'espoir l'emporte et le marché part en vagues (Glaeser & Nathanson,
   2017). Une bulle à crédit laisse une récession plus longue (Jordà, Schularick & Taylor, 2015).    */
M.fund = S => S.econ.R / (E.PRM.R0 * (S.econ.frontier || 1)) * Math.pow((E.PRM.rstar + .047) / Math.max(.02, S.econ.rate + .037), .5);
M.immo = function (S, eps) {
  const q = S.mec.im, f = M.fund(S), kap = clamp(1.20 - 2 * pol(S, 'apport') + (S.prog && S.prog.voc.includes('finance') ? .12 : 0), 0, 1.35) * (1 - .30 * (q.mem || 0)), h = 1.5 * kap; q.mem = (q.mem || 0) * .9885; if (!q.f0) q.f0 = f; const L = Math.log(f / q.f0), P = Math.log(q.p), x = P - L;
  let g = .10 * (h * q.e - x) + (eps == null ? (rnd() - .5) * .011 : eps); g = clamp(g, -.05, .035); if (q.bust > 0) { q.bust--; if (q.fall > 0) { q.fall--; g = -q.sev * .11; } }
  q.e = clamp(.85 * q.e + .15 * 12 * g, -.22, .26); q.p = Math.exp(P + g); q.x = Math.log(q.p) - L; q.g = g; q.cr += (.42 * kap * Math.pow(q.p / Math.exp(L), .9) - q.cr) * .035;
  if (!q.bust && q.x > .17 && !(q.al > S.t)) { q.al = S.t + 20; say(S, 'Les prix des logements montent bien plus vite que les loyers. Les acheteurs comptent revendre plus cher.', 'warn'); }
  if (!q.bust && q.x > .235 && (g < .001 || q.x > .46)) { q.sev = clamp(q.x * (.5 + q.cr), .08, .55); q.bust = 48; q.fall = 9; q.mem = 1; q.e = -.12; q.nk = (q.nk || 0) + 1; S.queue.push({ k: 'krach', sev: q.sev, cr: q.cr }); say(S, 'Krach immobilier : les prix se retournent, les ménages endettés serrent leurs dépenses.', 'warn'); }
  q.hist.push([S.t, Math.round(q.p * 1000) / 1000, Math.round(Math.exp(L) * 1000) / 1000]); if (q.hist.length > 180) q.hist.shift();
};

/* ---------- Épidémie : modèle SIR au jour le jour ----------------------------------------------------
   Kermack & McKendrick ; les gens se protègent d'eux-mêmes et les mesures creusent la récession tout
   en sauvant des vies (Eichenbaum, Rebelo & Trabandt, 2021). Le respect des consignes suit la confiance
   (Bargain & Aminjonov, 2020).                                                                             */
M.MES = [{ n: 'Informer', d: 'Affiches et numéro d\'appel.', c: 0 }, { n: 'Gestes et jauges', d: 'Masques, distances, spectacles réduits.', c: .24 }, { n: 'Fermetures ciblées', d: 'Cafés, écoles et marchés ferment.', c: .46 }, { n: 'Confinement', d: 'On sort pour l\'essentiel.', c: .72 }];
M.epiStart = function (S) { S.mec.ep = { d: 0, t0: S.t, s: .9988, i: .0012, r: 0, dead: 0, dd: 0, mes: 0, fat: 0, vac: 0, peak: 0, parole: 0, h: [] }; S.mec.epT = S.t; S.queue.push({ k: 'epidemie' }); say(S, 'Une fièvre inconnue circule sur les quais. Les premiers malades sont hospitalisés.', 'warn'); };
M.obey = S => { const e = S.mec.ep; return clamp(.30 + .75 * S.mec.tr / 100 + (e ? e.parole : 0) - (e ? e.fat : 0), .12, 1); };
M.epiDay = function (S) {
  const q = S.mec, e = q.ep, G = S.G; if (!e) return; e.d++; const obs = M.obey(S), cut = M.MES[e.mes].c * obs, vol = .28 * Math.min(1, e.i / .035), c = (1 - cut) * (1 - vol);
  e.fat = clamp(e.fat + (e.mes >= 2 ? .0011 * (e.mes - 1) : -.0015), 0, .4); const Rt = 2.6 * c * e.s; e.Rt = Rt; const ni = Math.min(e.s, 2.6 / 8 * c * e.s * e.i), out = e.i / 8; const delay = 190 - 55 * Math.min(1, G.univ) - 25 * Math.min(1, S.count('recherche'));
  if (e.d === Math.round(delay)) { e.vacOn = 1; say(S, 'Un vaccin est prêt. Les centres ouvrent demain.', 'info'); } const v = e.vacOn ? Math.min(e.s, .0075 * (.4 + .6 * q.tr / 100)) : 0; e.vac += v; e.s -= ni + v; e.i += ni - out; e.r += out + v;
  const lits = .0012 + .0050 * clamp(G.cov.sante, 0, 1.1), besoin = e.i * .045; e.sat = besoin / lits; const ifr = .0055 * (1 + 1.4 * clamp(e.sat - 1, 0, 1.5)); const N = S.pop, dd = out * ifr * N; e.dd = dd; e.dead += dd; const s = S.econ; s.S = Math.max(1, s.S - dd * .8); for (let g = 0; g < 3; g++) s.A[g] = Math.max(1, s.A[g] - dd * .2 / 3); e.peak = Math.max(e.peak, e.i); e.stop = 1 - c; if (e.d % 3 === 0) e.h.push([e.d, Math.round(e.i * 1e5) / 1e5, e.mes]);
  if (e.d > 45 && e.i < .0005) { q.epL = { t: S.t, d: e.d, dead: e.dead, peak: e.peak, touch: 1 - e.s - e.vac }; q.ep = null; q.epT = S.t; S.queue.push({ k: 'epifin' }); say(S, 'L\'épidémie est terminée. ' + Math.round(e.dead) + ' habitants y ont laissé la vie.', 'info'); M.trust(S, e.dead / N < .002 ? 4 : e.dead / N > .004 ? -5 : 0, 'Gestion de l\'épidémie'); }
};
M.epiSet = function (S, k) { const e = S.mec.ep; if (!e || e.mes === k) return; const up = k > e.mes; e.mes = k; say(S, 'Nouvelle consigne sanitaire : ' + M.MES[k].n.toLowerCase() + '.', 'info'); if (up && k >= 2) M.trust(S, -1, 'Restrictions sanitaires'); };

/* ---------- Canicule : la chaleur use les corps et les ateliers, les arbres rafraîchissent ---------------
   −2 % de production d'usine par degré (Somanathan et al., 2021) ; −0,4 °C et un tiers des décès évités
   pour 30 % de couvert arboré (Iungman et al., 2023) ; effet fort au-delà de 40 % (Ziter et al., 2019).     */
M.canopy = S => clamp((S.trees || 0) / Math.max(40, ((S.G && S.G.tilesRes) || 40) * 2.1 + (S.jobs || 0) * .05), 0, .7);
M.cool = c => .4 * Math.min(1, c / .3) + (c > .4 ? 1.6 * (c - .4) / .3 : 0);
M.heatDay = function (S, d) {
  const q = S.mec; if (q.heat) { q.heat.left--; if (q.heat.left <= 0) { const h = q.heat; q.heat = null; say(S, 'La canicule est passée. ' + (h.save >= 1 ? 'Les arbres ont évité environ ' + Math.round(h.save) + ' décès.' : 'Peu d\'ombre en ville : les anciens ont souffert.'), 'info'); } return; }
  if (S.month >= 5 && S.month <= 7 && d === 4 && S.t > 10 && rnd() < .16 + .010 * Math.min(30, S.year)) { const c = M.canopy(S), deg = 2 + rnd() * 3.5, net = Math.max(.3, deg - M.cool(c)); const n0 = S.econ.S * .00032 * deg * 10; q.heat = { left: 8 + Math.floor(rnd() * 12), deg, net, c, save: n0 * Math.min(.6, c / .3 / 3) }; S.econ.S -= n0 * (1 - Math.min(.6, c / .3 / 3)); say(S, 'Canicule : ' + (deg + 31).toFixed(0) + ' °C à l\'ombre. ' + (c > .3 ? 'Vos rues plantées gardent un peu de fraîcheur.' : 'Les rues sans arbres deviennent des fours.'), 'warn'); q.nh = (q.nh || 0) + 1; }
};

/* ---------- Robots : gains de productivité, emplois déplacés (Acemoglu & Restrepo, 2020) -------------------- */
M.robots = function (S) { const q = S.mec; if (!q.robOn) { if (S.pop > 2500 && S.t > 60 && S.econ.out.va.indus > .06 * S.econ.out.gdp) { q.robOn = S.t; S.queue.push({ k: 'robots' }); } return; } const max = q.robRep === 'taxe' ? 3.2 : 6, d = .055 * (q.rob + .25) * (1 - q.rob / max); q.dr = d * 12; q.rob = clamp(q.rob + d, 0, max); };

/* ---------- La mer commune : une ressource, cinq flottes (Levhari & Mirman, 1980) ----------------------------- */
M.PECHE = [{ n: 'Prudente', e: .55 }, { n: 'Habituelle', e: 1 }, { n: 'Intensive', e: 1.7 }];
M.mer = function (S) {
  const q = S.mec.mer, my = q.pact ? Math.min(M.PECHE[q.q].e, q.q === 2 ? 1.7 : .55) : M.PECHE[q.q].e; let tot = my; const cs = S.econ.partners.filter(j => q.e[j.id] != null);
  for (const j of cs) { let e = q.e[j.id]; if (q.pact) { if (j.ch) { e = 1.4; if (rnd() < .22) { j.ch = 0; j.rel = Math.max(0, j.rel - 4); say(S, D.CITIES[j.id].n + ' est prise à pêcher au-delà de son quota. Elle rentre dans le rang.', 'dip'); } } else { e = .5; if (rnd() < clamp(.0016 * (62 - j.rel), .001, .05)) j.ch = 1; } } else e *= 1 + .35 * clamp(.5 - q.x, -.3, .5); tot += e; }
  q.x = clamp(q.x + .050 * q.x * (1 - q.x) - .0088 * tot * q.x, .01, 1); q.catch = my * q.x; if (q.pact && q.q === 2 && rnd() < .15) { q.pact = 0; for (const j of cs) { j.rel = Math.max(0, j.rel - 10); j.ch = 0; } M.trust(S, -2, 'Quota de pêche violé'); say(S, 'Vos chaluts sont surpris hors quota. Le pacte de la mer est rompu, les voisins sont furieux.', 'dip'); }
  if (q.x < .18 && !(q.al > S.t)) { q.al = S.t + 24; say(S, 'Les filets remontent presque vides : la mer s\'épuise. Une entente avec les cités côtières serait la seule issue.', 'warn'); }
};
M.merScore = S => { const l = S.econ.partners.filter(j => S.mec.mer.e[j.id] != null && !j.emb); return l.reduce((a, j) => a + j.rel, 0) / 4 + (S.mec.mer.x < .4 ? 10 : 0) + (S.mec.mer.q === 0 ? 5 : 0); };
M.merPact = function (S) { const q = S.mec.mer; if (q.pact) return true; if (q.cool > S.t) return false; if (M.merScore(S) < 58) { q.cool = S.t + 6; say(S, 'Les cités côtières ne se font pas assez confiance pour limiter leurs pêches.', 'dip'); return false; } q.pact = S.t || 1; if (q.q > 0) q.q = 0; S.econ.partners.forEach(j => { if (q.e[j.id] != null) j.rel = Math.min(100, j.rel + 4); }); M.trust(S, 2, 'Pacte de la mer'); say(S, 'Pacte de la mer signé : chacun son quota, et des contrôles croisés.', 'dip'); return true; };

/* ---------- Ségrégation et ascenseur social ---------------------------------------------------------------------- */
M.segreg = function (S) {
  const p = new Float32Array(64), r = new Float32Array(64), C = City(); let P = 1e-6, R = 1e-6; for (const k in S.blds) { const b = S.blds[k]; if (!b.zt || b.zt[0] !== 'R' || b.ab) continue; const c = C.capOf(b), h = clamp((S.lv[C.I(b.x, b.z)] - .25) / .5, 0, 1), a = (b.z >> 3) * 8 + (b.x >> 3), hp = c * (1.5 - h), hr = c * (.3 + 1.4 * h); p[a] += hp; r[a] += hr; P += hp; R += hr; }
  let s = 0; for (let i = 0; i < 64; i++) s += Math.abs(p[i] / P - r[i] / R); const q = S.mec; q.seg = clamp(.5 * s * 2.2 * (1 - .8 * S.P.hlm), 0, .9); q.ige = clamp(.13 + .9 * (S.econ.out.gini - .20) + .40 * q.seg, .05, .85);
};

/* ---------- Circulation : une route neuve remplit la rue suivante (Duranton & Turner, 2011) ------------------------ */
M.traffic = function (S, pop, ratio) { // ratio : habitants rapportés à la capacité des rues
  const q = S.mec, cp = S.roadCap / Math.max(60, pop); if (q.cp == null) q.cp = cp; const ind = Math.pow(clamp(q.cp / .0535, .5, 2.2), .7), pe = 1 - .22 * Math.min(1, pol(S, 'peage') / 2.5); return ratio * ind * pe;
};

/* ---------- Cagnotte : l'argent qui dort se voit -----------------------------------------------------------------------
   Au-delà de cinq mois de dépenses en réserve, une grande cité cotise pour les autres, sur le principe du fonds de
   péréquation français (FPIC, 2012), et ses habitants demandent à quoi servent leurs impôts. Taux : réglage de jeu.      */
M.CAG = 5;
M.dort = S => { const o = S.econ && S.econ.out; return o && S.pop > 2500 && S.t > 48 ? Math.max(0, S.econ.cash / Math.max(1, o.G)) : 0; };
M.cagnotte = function (S) {
  const q = S.mec, m = M.dort(S), k = City().fmt; q.lev = 0; if (m <= M.CAG) return; const x = S.econ.cash - M.CAG * S.econ.out.G; q.lev = .05 * x; S.econ.cash -= q.lev; q.levT = (q.levT || 0) + q.lev;
  if (!(q.cgA > S.t)) { q.cgA = S.t + 18; say(S, 'La Gazette : « ' + k(S.econ.cash) + ' dorment à la mairie ». On réclame des travaux ou une baisse d\'impôts, et l\'Archipel prélève ' + k(q.lev) + ' pour les cités moins riches.', 'warn'); }
};

/* ---------- Ce que tout cela change dans le modèle ------------------------------------------------------------------- */
M.mods = function (S, G, add) {
  const q = S.mec; if (!q) return; const tr = q.tr / 100 - .5, im = q.im; G.trust = q.tr / 100; add('tfp', .045 * tr); add('satB', 8 * tr);
  if (im.x) { add('housing', clamp(.45 * im.x, -.15, .2)); add('cons', clamp(.05 * im.x, -.015, .025)); add('sat0', -5 * Math.max(0, im.x)); add('sat1', -4 * Math.max(0, im.x)); } const ap = pol(S, 'apport') - .10; if (ap) { add('housing', -.18 * ap); add('sat1', -6 * ap); } if (im.bust > 0) { const k = im.sev * im.bust / 48; add('cons', -.13 * k); add('conf', -.55 * k); add('housing', -.5 * k); }
  const dm = M.dort(S); if (dm > M.CAG) add('sat', -Math.min(6, 2.4 * Math.log(dm / M.CAG)));
  const e = q.ep; if (e) { const st = clamp(e.stop || 0, 0, .9); add('cons', -.30 * st); add('part', -.075 * st - .8 * e.i); add('tour', -.85 * Math.min(1, st * 1.3)); add('tfp', -.03 * st); add('sat', -7 * st - 3 * Math.min(1, e.i / .04)); add('conf', -.12 * st); }
  if (q.heat) { add('tfp_indus', -.02 * q.heat.net); add('tfp_agri', -.025 * q.heat.net); add('tfp_commerce', -.01 * q.heat.net); add('sat3', -1.2 * q.heat.net); add('sat', -.6 * q.heat.net); }
  if (q.rob > 0) { const f = q.robRep === 'former' ? .5 : 1; add('tfp_indus', .013 * q.rob); add('unat', .002 * q.rob * f); add('w0', -.0042 * (q.dr || 0) * f); if (q.robRep === 'former') { add('cost', 3); add('form', .25); } if (q.robRep === 'taxe') { add('rev', 2.2 * q.rob); add('satB', -5); } }
  add('tfp_agri', .06 * ((q.mer.catch == null ? .5 : q.mer.catch) - .5)); add('mob', clamp(-.55 * (q.ige - .30), -.2, .15));
  const pe = pol(S, 'peage'); if (pe > 0) { const a = clamp(q.pea / 18, 0, 1); add('sat', -.55 * pe * (1 - a) + .30 * Math.min(pe, 3) * a * Math.min(1, (S.cong || 0) * 4 + .3)); } // l'opinion se retourne quand les rues respirent
};

/* ---------- Horloge ------------------------------------------------------------------------------------------------------ */
M.day = function (S, d) {
  const q = S.mec; if (!S.econ.out) return; const t = M.trustTarget(S); q.tr = clamp(q.tr + (t.v - q.tr) * .0022, 2, 98); M.epiDay(S); M.heatDay(S, d); const T = S.t * 30 + d; for (const l of q.later.slice()) if (T >= l.at) { q.later.splice(q.later.indexOf(l), 1); const f = D.LATER && D.LATER[l.id]; if (f) f(City().api(S), S); }
  if (d === 8) { M.immo(S); M.mer(S); } if (d === 9) { M.segreg(S); M.robots(S); }
};
M.month = function (S) {
  const q = S.mec, o = S.econ.out; q.par *= .985; q.cp += (S.roadCap / Math.max(60, S.pop) - q.cp) * .05; q.pea = pol(S, 'peage') > 0 ? q.pea + 1 : Math.max(0, q.pea - 3);
  if (o.arrears) M.trust(S, -1.5, 'Paiements en retard'); M.cagnotte(S); const age = S.prog ? S.prog.age : 3; if (!q.ep && S.t - q.epT > 110 && S.t > 34 && age >= 2 && S.pop > 1300 && rnd() < .011 * (1 + .5 * Math.min(1, S.count('aeroport') + S.count('port') * .5))) M.epiStart(S);
  q.h.push([S.t, Math.round(q.tr * 10) / 10, Math.round(q.mer.x * 1000) / 1000, Math.round(q.seg * 1000) / 1000, Math.round((o.ev || 0) * 1000) / 1000]); if (q.h.length > 240) q.h.shift();
};
root.Mec = M; if (typeof module !== 'undefined') module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
