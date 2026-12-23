/* Florin — vérifications du moteur. Lancer : node tests/econ.test.js
   Aucune dépendance. Dure quelques secondes. */
const path = require('path'), R = f => require(path.join(__dirname, '..', 'js', f));
const E = globalThis.Econ = R('econ.js'), D = globalThis.Data = R('data.js'), Soc = globalThis.Soc = R('societe.js'), C = globalThis.City = R('city.js'), Riv = globalThis.Riv || R('rivaux.js');
const A = globalThis.Agd; let ok = 0, ko = 0; const T = (nom, vrai, detail) => { vrai ? ok++ : ko++; console.log((vrai ? 'OK  ' : 'KO  ') + nom + (detail ? '  [' + detail + ']' : '')); };
const sum = o => Object.values(o).reduce((a, x) => a + x, 0), clone = x => JSON.parse(JSON.stringify(x, (k, v) => k === 'out' ? undefined : v));
const f1 = x => (x * 100).toFixed(1) + ' %', avg = (l, f) => l.reduce((a, o) => a + f(o), 0) / l.length;
function base(pop = 3000, mois = 120) { const G = E.neutralGrid(pop), s = E.newState(pop, G.Kcap), P = E.defaultPolicy(); s.cash = 5e4; for (let i = 0; i < mois; i++) E.step(s, G, P); return { s, G, P }; }
const B = base(), sim = (dP, m) => E.simulate(B.s, B.G, Object.assign({}, B.P, dP), m, 1).path;

// 1. Comptabilité
{ const s = clone(B.s), G = clone(B.G); let em = 0, et = 0, eg = 0, ec = 0; for (let i = 0; i < 60; i++) { const c0 = s.cash, o = E.step(s, G, B.P); em = Math.max(em, Math.abs(o.gdpProd / o.gdpExp - 1)); et = Math.max(et, Math.abs(sum(o.rev) - o.T)); eg = Math.max(eg, Math.abs(sum(o.spend) - o.G)); ec = Math.max(ec, Math.abs(s.cash - c0 - o.bal + o.amort)); }
  T('PIB par la production et par la dépense concordent', em < .05, 'écart max ' + f1(em)); T('Recettes = somme des lignes', et < 1e-6); T('Dépenses = somme des lignes', eg < 1e-6); T('Variation de trésorerie = solde − amortissement', ec < 1e-6); }
// 2. Robustesse : chaque curseur à ses extrêmes pendant 5 ans
{ const bad = []; for (const k in E.POLICY) for (const v of [E.POLICY[k].min, E.POLICY[k].max]) { const o = sim({ [k]: v }, 60).pop(); if (![o.gdp, o.u, o.gini, o.cpi, o.pop, o.satAvg, o.T].every(isFinite) || o.u < 0 || o.u > 1 || o.gini < 0 || o.gini > 1) bad.push(k + '=' + v); }
  T('Aucune valeur aberrante aux extrêmes de tous les curseurs', !bad.length, bad.join(', ') || Object.keys(E.POLICY).length + ' curseurs'); }
// 3. Signes attendus par la théorie
const r = (dP, m, f) => { const l = sim(dP, m).slice(-6), z = sim({}, m).slice(-6); return [avg(l, f), avg(z, f)]; };
{ let [a, b] = r({ tva: B.P.tva + .05 }, 12, o => o.cpi); T('TVA +5 pts : les prix montent, de moins de 5 pts', a > b && a / b < 1.06, f1(a / b - 1)); [a, b] = r({ tva: B.P.tva + .05 }, 24, o => o.rev.tva); T('TVA +5 pts : sa recette augmente', a > b);
  [a, b] = r({ is: B.P.is + .10 }, 36, o => o.I); T('IS +10 pts : l\'investissement recule', a < b, f1(a / b - 1));
  [a, b] = r({ rsa: B.P.rsa + .10 }, 12, o => o.pov); T('Revenu minimum +10 pts : la pauvreté recule', a < b, f1(b) + ' → ' + f1(a));
  [a, b] = r({ prog: .30 }, 24, o => o.gini); T('Progressivité doublée : le Gini recule', a < b, b.toFixed(3) + ' → ' + a.toFixed(3));
  [a, b] = r({ carbone: 120 }, 36, o => o.emis); T('Taxe carbone à 120 : les émissions reculent', a < b, f1(a / b - 1));
  [a, b] = r({ douane: B.P.douane + .20 }, 24, o => o.X); T('Droits de douane +20 pts : les exportations reculent aussi (Lerner)', a < b, f1(a / b - 1)); }
{ const l = E.laffer(B.s, B.G, B.P, 'ir', 48, 11), i = l.reduce((m, p, k) => p.tot > l[m].tot ? k : m, 0); T('Courbe de Laffer : la recette totale culmine avant le taux maximal', i > 0 && i < l.length - 1, 'sommet vers ' + f1(l[i].x)); }
{ const e = v => avg(sim({ smic: v }, 36).slice(-12), o => o.uq[0]); const a = e(.4), b = e(.62), c = e(.9); T('Salaire minimum : presque neutre à 62 % du médian, destructeur à 90 %', b < a + .015 && c > a + .03, [a, b, c].map(f1).join(' / ')); }
// 4. Dette
{ const s = clone(B.s), t0 = E.loanOffer(s, 'azur', 1000, 10).rate; const d = clone(s); d.debt = d.gdpS * 12 * 1.2; const t1 = E.loanOffer(d, 'azur', 1000, 10).rate; T('Le taux monte avec la dette', t1 > t0, f1(t0) + ' → ' + f1(t1));
  const f = E.borrow(s, 'azur', 1000, 10), n = s.loans.length && s.loans[0].n, r0 = E.spread(s), c = E.defaultOn(s, n, .4); T('Le défaut ferme le crédit et renchérit la dette', f.ok && c && s.exclu > 0 && E.spread(s) > r0, s.exclu + ' mois, prime ' + f1(r0) + ' → ' + f1(E.spread(s)));
  const z = clone(B.s), g = clone(B.G); E.borrow(z, 'azur', 1000, 5); for (let i = 0; i < 61; i++) E.step(z, g, B.P); T('Un prêt sur 5 ans est soldé en 60 mensualités', z.loans.length === 0); }
{ const j = JSON.stringify(B.s); sim({ ir: .3 }, 24); T('La simulation ne modifie pas la partie en cours', JSON.stringify(B.s) === j); }
// 5. Partie réelle : ville, sauvegarde, calendrier
{ const S = C.create({ seed: 7, name: 'Essai', hameau: 1 }); for (let i = 0; i < 24 * 30; i++) C.advance(S, 1); const Z = C.load(C.save(S)); T('Une ville laissée à elle-même deux ans reste viable', S.pop > 110 && isFinite(S.econ.cash), Math.round(S.pop) + ' habitants'); T('Sauvegarde puis chargement : même ville', Math.abs(Z.pop - S.pop) < 1e-6 && Z.t === S.t);
  const cal = Soc.calendar(S); T('Onze jours fériés, dates valides toute l\'année', cal.filter(c => !c.fete).length === 11 && cal.every(c => c.m >= 0 && c.m < 12 && c.d >= 1 && c.d <= 30)); T('Pâques tombe juste (2023 à 2026)', [[2023, 3, 10], [2024, 3, 1], [2025, 3, 21], [2026, 3, 6]].every(([y, m, d]) => { const p = Soc.HOL.find(h => h.id === 'paques').at(y); return p[0] === m && p[1] === d; }));
  let x = 1; const rnd = () => (x = x * 16807 % 2147483647) / 2147483647; const m = { k: 'retraites', J: 1.1, days: [], org: 'syndicats' }, l = Soc.turnout(S, m, { rnd, n: 6000 }).funnel; T('Entonnoir de mobilisation : chaque étape perd du monde', l[0] > l[1] && l[1] > l[2] && l[2] > l[3], l.map(f1).join(' > ')); }
// 6. Pas journalier, niveaux, rivales, dossiers
{ const a = clone(B.s), b = clone(B.s), Ga = clone(B.G), Gb = clone(B.G); for (let m = 0; m < 24; m++) { E.step(a, Ga, B.P, { eps: 0 }); for (let d = 0; d < 30; d++) E.day(b, Gb, B.P, { eps: 0 }); E.monthEnd(b); } const e = [b.gdpS / a.gdpS - 1, b.cpi / a.cpi - 1];
  T('Trente petits pas d\'un jour donnent la même cité qu\'un pas d\'un mois', e.every(x => isFinite(x) && Math.abs(x) < .01), 'après 2 ans, PIB ' + f1(e[0]) + ', prix ' + f1(e[1])); }
{ const [a, b] = r({ soins: .5 }, 24, o => o.spend.soins); T('Assurance maladie réduite : la dépense baisse', a < b, f1(a / b - 1)); const [c, d] = r({ soins: .5 }, 24, o => o.satAvg); T('Assurance maladie réduite : la satisfaction baisse aussi', c < d, d.toFixed(1) + ' → ' + c.toFixed(1)); }
{ const mk = dif => C.create({ seed: 7, name: 'Essai', dif, hameau: 1 }), l = ['promenade', 'equilibre', 'exigeant', 'impitoyable'].map(mk), q = l.map(S => S.econ.cash - S.econ.debt); T('Chaque niveau démarre avec moins de moyens que le précédent', q[0] > q[1] && q[1] > q[2] && q[2] > q[3], q.map(x => Math.round(x)).join(' > ')); T('Les équations ne changent pas avec le niveau', new Set(l.map(S => JSON.stringify(S.P))).size === 1); }
{ const go = is => { const s = clone(B.s), G = clone(B.G), P = Object.assign({}, B.P, { is }); for (let i = 0; i < 48; i++) E.step(s, G, P, { eps: 0 }); return s.partners.reduce((x, j) => x + j.is, 0) / s.partners.length; }, bas = go(.10), haut = go(.40); T('Impôt sur les sociétés : les rivales suivent en partie', bas < haut && haut - bas < .30, f1(bas) + ' contre ' + f1(haut)); }
{ const S = C.create({ seed: 3, name: 'Essai', dif: 'exigeant', hameau: 1 }); for (let i = 0; i < 24 * 30; i++) { C.advance(S, 1); S.queue = []; } const l = Riv.table(S); T('Sept cités classées, rivales actives', l.length === 7 && l.every((x, i) => isFinite(x.s) && (!i || l[i - 1].s >= x.s)) && S.riv.feed.length > 0, S.riv.feed.length + ' coups en deux ans');
  const bad = []; for (const m of D.MAIL) for (let i = 0; i < 2; i++) { A.DOS.mail.ch(S, { id: m.id })[i].run(); if (!isFinite(S.econ.cash) || S.econ.sat.some(x => !isFinite(x))) bad.push(m.id + i); } T('Chaque réponse aux dossiers s\'applique', !bad.length, D.MAIL.length + ' dossiers ' + bad.join(' ')); T('Chaque fiche « Comprendre » se remplit', D.LEX.every(x => !/NaN|undefined/.test(x.ici(S, S.econ.out)))); }
{ const S = C.create({ seed: 7, name: 'Essai', hameau: 1 }), o = JSON.parse(C.save(S)); delete o.P.soins; delete o.dif; delete o.riv; const Z = C.load(JSON.stringify(o)); for (let i = 0; i < 40; i++) C.advance(Z, 1); T('Une partie d\'avant les niveaux se recharge et avance', Z.dif === 'equilibre' && Z.P.soins > 0 && isFinite(Z.econ.out.gdp)); }
console.log('\n' + ok + ' réussis, ' + ko + ' échoués'); process.exit(ko ? 1 : 0);
