/* Florin — vérifications du départ au hameau, des paliers et de la première rencontre.
   Lancer : node tests/paliers.test.js */
const path = require('path'), R = f => require(path.join(__dirname, '..', 'js', f));
globalThis.Econ = R('econ.js'); globalThis.Data = R('data.js'); globalThis.Soc = R('societe.js'); globalThis.City = R('city.js');
const { Econ: E, Data: D, City: C, Prog, Dis, Riv, Agd: A } = globalThis; let ok = 0, ko = 0; const T = (nom, vrai, detail) => { vrai ? ok++ : ko++; console.log((vrai ? 'OK  ' : 'KO  ') + nom + (detail ? '  [' + detail + ']' : '')); };
let sd = 5; Math.random = () => (sd = sd * 16807 % 2147483647) / 2147483647;
const neuf = o => C.create(Object.assign({ seed: 7, name: 'Essai', dif: 'equilibre' }, o)), jours = (S, n, f) => { for (let i = 0; i < n * 24; i++) { C.advance(S, 1 / 24); f && f(S); } }, libre = p => !p.pop || p.id === 'rues';

// 1. Le hameau
{ const l = [1, 7, 42, 123, 777, 2024, 5555, 9001].map(seed => neuf({ seed })), h = l.map(S => Math.round(S.pop));
  T('Une partie commence dans un hameau', h.every(p => p > 60 && p < 110), h.join(', '));
  T('La mairie et les champs sont là', l.every(S => S.count('mairie') === 1 && S.zone.some(z => z === D.ZONES.findIndex(q => q && q.id === 'A')))); }
// 2. Tout est rangé dans les paliers, une seule fois
{ const S = neuf(), P = D.PAL, pops = P.filter(p => p.pop).map(p => p.pop); T('Les seuils montent', pops.every((x, i) => !i || x > pops[i - 1]), pops.join(' '));
  const vus = {}; for (const p of P) for (const k of ['pan', 'cat', 'zone', 'route', 'dem', 'hud', 'sli', 'fn']) for (const x of p[k] || []) (vus[k + ':' + x] = vus[k + ':' + x] || []).push(p.id);
  T('Aucune fonction annoncée deux fois', Object.values(vus).every(l => l.length === 1), Object.entries(vus).filter(([, l]) => l.length > 1).map(x => x.join(' ')).join(', '));
  const oubli = [...D.CATS.map(c => 'cat:' + c[0]), ...D.ZONES.map(z => z && !z.pop && 'zone:' + z.id)].filter(k => k && !vus[k]); T('Aucune catégorie ni zone oubliée', !oubli.length, oubli.join(', '));
  const sl = Object.keys(E.POLICY).filter(k => !vus['sli:' + k] && Prog.SLI[k] == null && k !== 'subvS'); T('Tous les réglages ont un moment d\'ouverture', !sl.length, sl.join(', '));
  T('Au départ, seulement l\'essentiel', ['chemin', 'options', 'aide'].every(k => Prog.open(S, 'pan', k)) && !['budget', 'voisins', 'agenda', 'journal', 'dette', 'conseil'].some(k => Prog.open(S, 'pan', k)) && Prog.open(S, 'zone', 'R1') && !Prog.open(S, 'zone', 'C')); }
// 3. Les paliers s'ouvrent un par un, avec un temps de répit
{ const S = neuf(), vu = []; let t = 0; for (; t < 160; t++) { const e = S.econ, f = 420 / S.pop; e.J *= f; e.S *= f; e.A = e.A.map(x => x * f); jours(S, 1); while (S.queue.length) { const q = S.queue.shift(); if (q.k === 'palier') vu.push([q.id, t]); } } const ec = vu.slice(1).map((x, i) => x[1] - vu[i][1]);
  T('Un palier à la fois, jamais deux coup sur coup', vu.length > 6 && ec.every(e => e >= Prog.PAUSE), vu.map(x => x.join(' j')).join(', ')); T('Dans l\'ordre prévu', vu.every((x, i) => !i || x[0] === 'dette' || vu[i - 1][0] === 'dette' || D.PAL.findIndex(p => p.id === x[0]) > D.PAL.findIndex(p => p.id === vu[i - 1][0])));
  const Z = C.load(C.save(S)); T('La sauvegarde garde les paliers ouverts', JSON.stringify(Z.prog.ouv) === JSON.stringify(S.prog.ouv)); S.prog.libre = 1; T('« Toutes ouvertes » ouvre tout', Prog.open(S, 'pan', 'dette') && Prog.open(S, 'zone', 'B') && Prog.open(S, 'fn', 'mouv')); }
// 4. Une partie d'avant les paliers garde ce qu'elle avait
{ const S = neuf({ vitrine: 1 }); S.prog.age = 2; const o = JSON.parse(C.save(S)); const f = x => { if (x && typeof x === 'object') { if (x.ouv && x.palT != null) { delete x.ouv; delete x.palT; } Object.values(x).forEach(f); } }; f(o); if (o.riv) delete o.riv.ren; const q = o.quest; o.quest = 3; const Z = C.load(JSON.stringify(o)); T('Ancienne sauvegarde : tout reste ouvert, les voisins sont connus', Prog.open(Z, 'pan', 'budget') && Prog.open(Z, 'pan', 'labo') && Riv.on(Z) && Z.quest > 0 && Z.quest < D.QUESTS.length, 'objectif « ' + D.QUESTS[Z.quest].n + ' »'); }
// 5. Rencontrer les voisins
const invite = (S, r) => { S.prog.ouv.jardins = S.prog.ouv.voisins = 1; const H = Dis.slots(S, 4, 4, 5)[0]; return Riv.renPlan(S, Object.assign({ ids: ['valdo', 'rose', 'azur'], f: 'banquet', s: 'terroir', H }, r)); };
{ const S = neuf(), rel = () => Object.fromEntries(S.econ.partners.map(j => [j.id, j.rel])), r0 = rel(), c0 = S.econ.cash; T('Avant la rencontre, les rivales sont discrètes', !Riv.on(S)); const r = invite(S); T('Les invitations se paient et s\'inscrivent à l\'agenda', r.ok && S.econ.cash < c0 && S.riv.ren.st === 1 && S.agd.l.some(e => e.k === 'ceremonie' && e.a.cer === 'rencontre'), Math.round(c0 - S.econ.cash) + ' kƒ');
  let fait = 0; for (let i = 0; i < 12 * 24 && !fait; i++) { C.advance(S, 1 / 24); while (S.queue.length) { const q = S.queue.shift(); if (q.k === 'agd') { const e = S.agd.l.find(x => x.id === q.id); if (e && e.k === 'ceremonie' && e.a.cer === 'rencontre') { Dis.auto(S, e.a, Dis.smart); fait = 1; } } } } const r1 = rel(); T('Les invités repartent mieux disposés, les absents vexés', fait && S.riv.ren.st === 2 && Riv.on(S) && ['valdo', 'rose', 'azur'].every(k => r1[k] > r0[k]) && ['metro', 'ferru', 'silic'].every(k => r1[k] < r0[k]), Object.keys(r1).map(k => k + ' ' + Math.round(r1[k] - r0[k])).join(', ')); }
{ const S = neuf(); S.econ.cash = 5; const r = invite(S); T('Sans argent, pas de banquet', !r.ok && S.riv.ren.st === 0, r.no); }
{ const S = neuf(); invite(S); const r0 = S.econ.partners.map(j => j.rel); jours(S, 40, s => { while (s.queue.length) s.queue.shift(); }); T('Oublier ses invités se paie, et il faut les réinviter', S.riv.ren.st === 0 && !Riv.on(S) && S.econ.partners.some((j, i) => j.rel < r0[i])); }
{ const S = neuf(); S.prog.ouv.jardins = S.prog.ouv.voisins = 1; for (let i = 0; i < 9 * 30; i++) C.advance(S, 1); T('Ne jamais inviter : les voisins finissent par se réunir sans vous', Riv.on(S) && !!S.riv.ren.sans); }
{ const S = neuf(), ids = S.econ.partners.map(j => j.id), pref = {}; for (const id of ids) { let m = -99; for (const f in Riv.FORM) for (const s in Riv.SUJET) { const g = Riv.renGain(S, { ids, f, s }, id); if (g > m) { m = g; pref[id] = f + ' et ' + s; } } } T('Aucune formule ne convient à toutes les cités', new Set(Object.values(pref)).size >= 3, ids.map(i => i + ' : ' + pref[i]).join(', '));
  const seul = Riv.renGain(S, { ids: ['valdo'], f: 'table', s: 'terroir' }, 'valdo'), six = Riv.renGain(S, { ids, f: 'table', s: 'terroir' }, 'valdo'); T('Plus la table est longue, moins chacun compte', seul > six, seul.toFixed(1) + ' contre ' + six.toFixed(1)); }
// 6. Le marché du travail au hameau
{ const l = [7, 42, 777].map(seed => { const S = neuf({ seed }); let m = 0; for (let i = 0; i < 180; i++) { C.advance(S, 1); if (i > 20) m = Math.max(m, S.econ.out.u); } return m; }); T('Six mois sans rien faire : le chômage reste supportable', l.every(u => u < .35), l.map(u => Math.round(u * 100) + ' %').join(', ')); }
// 7. Taille des voisines (leur croissance est vérifiée dans voisins.test.js)
{ const S = neuf(), p = S.econ.partners.map(j => Math.round(j.pop)); T('Les voisines commencent plus petites, elles aussi', p.every(x => x > 1200 && x < 11e3), p.join(', ')); }
console.log('\n' + ok + ' réussis, ' + ko + ' échoués'); process.exit(ko ? 1 : 0);
