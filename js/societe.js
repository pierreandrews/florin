/* ============================================================================
   FLORIN — La rue : fêtes nationales, jours fériés et manifestations
   ----------------------------------------------------------------------------
   Calibré sur des comptages réels (voir Soc.DATA et docs/MODELE.md) :
     · pic de participation : 1,9 % de la population en 2010 comme en 2023 (Intérieur) ;
     · usure d'environ 8 % par journée d'action, bruit log-normal d'écart-type 0,40 ;
     · passage en force : participation multipliée par 2,3 (15 → 23 mars 2023) ;
     · rapport entre comptages syndical et ministériel : 2,8 en médiane.
   Comportements : modèle SIMCA (van Zomeren, Postmes & Spears, 2008), seuils de
   Granovetter (1978), entonnoir de Klandermans & Oegema (1987), risque perçu
   d'Epstein (2002), identité sociale élaborée (Reicher ; Stott & Drury).
   Ce fichier ne dépend pas de l'affichage.
   ========================================================================== */
(function (root) {
'use strict';
const E = root.Econ || require('./econ.js'), D = root.Data || require('./data.js');
const Soc = {}, clamp = E.clamp;
const gauss = r => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185 * r()); };

/* ---------- Séries réelles (milliers de manifestants, France entière) --------------- */
Soc.DATA = {
  r2023: { n: 'Retraites 2023', pop: 68000, d: ['19 janv.', '31 janv.', '7 févr.', '11 févr.', '16 févr.', '7 mars', '11 mars', '15 mars', '23 mars', '28 mars', '6 avr.', '13 avr.', '1er mai', '6 juin'], int: [1120, 1270, 757, 963, 440, 1280, 368, 480, 1089, 740, 570, 380, 782, 281], syn: [2000, 2800, 2000, 2500, 1300, 3500, 1000, 1700, 3500, 2000, 2000, 1500, 2300, 900], src: "Ministère de l'Intérieur et CGT, relevés sur Wikipédia, « Mouvement social contre le projet de réforme des retraites en France de 2023 »" },
  r2010: { n: 'Retraites 2010', pop: 64600, d: ['24 juin', '7 sept.', '23 sept.', '2 oct.', '12 oct.', '16 oct.', '19 oct.', '28 oct.', '6 nov.', '23 nov.'], int: [797, 1120, 997, 899, 1230, 825, 1100, 560, 375, 52], syn: [1920, 2735, 3000, 3000, 3500, 3000, 3500, 2000, 1200, null], src: "Ministère de l'Intérieur et syndicats, relevés sur Wikipédia, « Mouvement social contre la réforme des retraites en France de 2010 »" },
  gj: { n: 'Gilets jaunes 2018-2019', pop: 67000, d: ['acte 1', 'acte 2', 'acte 3', 'acte 4', 'acte 7', 'acte 8', 'acte 11', 'acte 13', 'acte 16', 'acte 18', 'acte 19'], int: [287, 106, 136, 125, 32, 50, 69, 51.4, 39.3, 32.3, 40.5], syn: null, src: "Ministère de l'Intérieur, chiffres cités par Slate, Europe 1, Public Sénat et Hespress. Actes sans chiffre retrouvé : omis" }
};
/* Journées de grève pour 1 000 salariés, secteur privé (Dares, Insee, Éditions Tissot) */
Soc.GREVES = [[2015, 69], [2016, 131], [2018, 107], [2019, 161], [2021, 58], [2022, 99], [2023, 171], [2024, 62]];
Soc.PRM = { b: { inj: .28, eff: .28, id: .21, idInj: .26, idEff: .19 }, fatigue: .080, bruit: .40, force: 2.27, ratio: 2.84, ratioSd: .22, violence: .05, jour: .0008, gap: 10 };

/* ---------- Calendrier : onze jours fériés légaux, comme en France (Code du travail, L3133-1) ---- */
const paques = y => { const a = y % 19, b = y / 100 | 0, c = y % 100, d = b >> 2, e = b % 4, f = (b + 8) / 25 | 0, g = (b - f + 1) / 3 | 0, h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = (a + 11 * h + 22 * l) / 451 | 0, n = h + l - 7 * m + 114; return [(n / 31 | 0) - 1, n % 31 + 1]; };
const ML = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], plus = ([m, d], k) => { d += k; while (d < 1) { m--; d += ML[m]; } while (d > ML[m]) { d -= ML[m]; m++; } return [m, d]; };
Soc.HOL = [
  { id: 'an', n: "Jour de l'An", at: () => [0, 1], d: "Vœux, soupe à l'oignon et feux d'artifice à minuit.", fx: 'feu' },
  { id: 'paques', n: 'Lundi de Pâques', at: y => plus(paques(y), 1), d: 'Chasse aux œufs dans les jardins publics.' },
  { id: 'travail', n: 'Fête du Travail', at: () => [4, 1], d: 'Muguet et défilé syndical. Le seul jour obligatoirement chômé.', fx: 'mai' },
  { id: 'mai8', n: 'Victoire du 8 Mai', at: () => [4, 8], d: 'Gerbes et drapeaux au monument aux morts.', fx: 'drapeaux' },
  { id: 'ascension', n: 'Ascension', at: y => plus(paques(y), 39), d: 'Un jeudi : la cité entière rêve de pont.' },
  { id: 'pentecote', n: 'Lundi de Pentecôte', at: y => plus(paques(y), 50), d: 'Chômé, travaillé, ou converti en journée de solidarité.', sol: 1 },
  { id: 'nation', n: 'Fête nationale', at: () => [6, 14], d: "Défilé, bal des pompiers, feu d'artifice le soir.", fx: 'nation' },
  { id: 'aout', n: 'Assomption', at: () => [7, 15], d: 'Plages pleines et rideaux baissés.' },
  { id: 'toussaint', n: 'Toussaint', at: () => [10, 1], d: 'Les chrysanthèmes fleurissent les cimetières.' },
  { id: 'armistice', n: 'Armistice du 11 Novembre', at: () => [10, 11], d: "Une minute de silence à onze heures.", fx: 'drapeaux' },
  { id: 'noel', n: 'Noël', at: () => [11, 25], d: 'Sapin géant et guirlandes dans les rues.', fx: 'noel' }
];
Soc.FETES = [ // fêtes populaires travaillées
  { id: 'carnaval', n: 'Carnaval', at: y => plus(paques(y), -47), d: 'Chars, confettis et masques.', fx: 'feu', left: { tour: .05 } }, { id: 'cite', n: 'Fondation de la cité', at: () => [2, 1], d: 'La mairie ouvre ses portes.', fx: 'drapeaux' }, { id: 'musique', n: 'Fête de la Musique', at: () => [5, 21], d: 'Un orchestre à chaque coin de rue.', fx: 'musique', left: { tour: .06, sat: .5 } }
];
Soc.NAT = [ { n: 'Sobre', d: 'Levée des couleurs et discours', c: .010, sat: .5, tour: .02 }, { n: 'Populaire', d: 'Défilé, bal des pompiers, feu d\'artifice', c: .045, sat: 2, tour: .08 }, { n: 'Grandiose', d: 'Parade navale, concert géant, feu royal', c: .16, sat: 3.2, tour: .20 } ];
Soc.year = S => 2026 + Math.floor(S.t / 12);
Soc.calendar = function (S) { const y = Soc.year(S), l = []; for (const h of Soc.HOL) { const [m, d] = h.at(y); l.push({ h, m, d: Math.min(d, 30), on: S.soc.hol[h.id], off: S.soc.hol[h.id] === 1 }); } for (const h of Soc.FETES) { const [m, d] = h.at(y); l.push({ h, m, d: Math.min(d, 30), fete: true }); } return l.sort((a, b) => a.m - b.m || a.d - b.d); };
Soc.nOff = S => Object.values(S.soc.hol).filter(v => v === 1).length;
/* Changer le statut d'un jour férié : 0 travaillé, 1 chômé, 2 journée de solidarité */
Soc.setHol = function (S, id, v) { const o = S.soc.hol[id]; if (o === v) return; S.soc.hol[id] = v; const h = Soc.HOL.find(q => q.id === id); if (o === 1) { Soc.anger(S, 'feries', id === 'travail' ? 1.5 : id === 'noel' || id === 'nation' ? 1.1 : .75, [1, .9, .4, .35], { hol: { [id]: 1 } }); S.econ.sat = S.econ.sat.map((x, g) => x - (g < 2 ? 4 : 2) * (id === 'travail' || id === 'noel' ? 1.6 : 1)); S.econ.satB += 1.5; root.City && City.say(S, h.n + (v === 2 ? ' devient journée de solidarité.' : ' n\'est plus un jour chômé.'), 'soc'); } else if (v === 1) { S.econ.sat = S.econ.sat.map((x, g) => x + (g < 3 ? 2 : 1)); S.econ.satB -= 1.5; root.City && City.say(S, h.n + ' redevient un jour chômé.', 'soc'); } };

/* ---------- Motifs de contestation ---------------------------------------------------- */
// g : exposition des quatre groupes ; org : qui appelle ; keys : curseurs dont le recul calme la rue
Soc.MOTIFS = {
  retraites: { n: 'Retraites', g: [1, 1, .45, .8], org: 'syndicats', keys: ['age', 'retr'], sl: ['Métro, boulot, tombeau : non merci', 'La retraite avant la compost', 'Soixante-quatre fleurs, pas une bougie de plus', 'On veut faner tranquilles'] },
  pouvoir: { n: "Pouvoir d'achat", g: [1, .75, .1, .6], org: 'collectif', keys: ['tva', 'carbone', 'ir', 'smic', 'rsa', 'apl', 'chom', 'cot'], sl: ['Fin du mois, fin du bouquet', 'On a les poches en jachère', 'Rendez-nous la monnaie du pétale', 'Le pain augmente, la patience baisse'] },
  emploi: { n: 'Emploi', g: [1, .7, .25, .1], org: 'syndicats', keys: ['chom', 'epl', 'heures'], sl: ["Du boulot, pas des boniments", 'Nos emplois ne poussent pas en pot', 'Embauchez avant la floraison'] },
  logement: { n: 'Logement', g: [1, .8, .2, .3], org: 'collectif', keys: ['loyers', 'hlm', 'apl', 'constr'], sl: ['Un toit, pas un pot de fleurs', 'Loyers en fleurs, locataires en pleurs', 'Quatre murs pour tout le monde'] },
  climat: { n: 'Climat', g: [.4, .8, 1, .4], org: 'collectif', keys: ['env', 'carbone'], sl: ['Moins de fumée, plus de fleurs', 'Les abeilles sont en grève', "Il n'y a pas de cité B"] },
  services: { n: 'Écoles et hôpitaux', g: [.8, 1, .5, .7], org: 'syndicats', keys: ['fEdu', 'fSante', 'fSecu', 'fCulture'], sl: ['Des lits, des livres, du respect', 'On ne soigne pas avec des promesses', "L'école n'est pas une friche"] },
  feries: { n: 'Jours fériés', g: [1, .9, .4, .3], org: 'syndicats', keys: [], sl: ['Touche pas à mon pont', 'Rendez-nous notre lundi', "Le muguet ne pousse pas à l'usine"] },
  fiscal: { n: 'Ras-le-bol fiscal', g: [.1, .4, 1, .3], org: 'collectif', keys: ['is', 'ifi', 'prog', 'fonc', 'ir'], sl: ['Trop de sécateur tue la fleur', 'On ne tond pas une pelouse déjà rase', 'Laissez-nous de quoi semer'] },
  egalite: { n: 'Inégalités', g: [1, .6, .1, .3], org: 'syndicats', keys: ['prog', 'ifi', 'rsa'], sl: ['Partagez le jardin', 'Même soleil pour tous les pétales'] },
  democratie: { n: 'Démocratie', g: [.7, .9, .7, .4], org: 'collectif', keys: [], sl: ['Le Conseil vote, la mairie écoute', 'Pas de loi sans la voix des cantons', 'On a voté, comptez-nous'] },
  epargne: { n: 'Épargne spoliée', g: [.2, .5, 1, 1], org: 'collectif', keys: [], sl: ['Rendez-nous nos économies', 'Mon bas de laine a fondu'] }
};
Soc.DOCTRINES = {
  dialogue: { n: 'Désescalade', d: "Agents de liaison, police en retrait, interventions ciblées. L'identité du cortège reste pacifique.", v: .45, id: -.05, peur: .25, cout: 1.15 },
  classique: { n: 'Encadrement classique', d: 'Cortège escorté, intervention en cas de dégradations.', v: 1, id: 0, peur: .5, cout: 1 },
  ferme: { n: 'Fermeté', d: "Nasses et dispersions. Dissuade les plus prudents, mais des charges jugées illégitimes soudent la foule contre la police.", v: 2.6, id: .42, peur: .72, cout: 1.4 }
};

/* ---------- État ------------------------------------------------------------------------ */
Soc.init = function (S) { if (!S.soc) S.soc = { hol: {}, nat: 1, doc: 'classique', anger: {}, eff: 0, id: [0, 0, 0, 0], list: [], past: [], seq: 1, days: 0, hist: [] }; for (const h of Soc.HOL) if (S.soc.hol[h.id] == null) S.soc.hol[h.id] = 1; return S.soc; };
Soc.anger = function (S, k, v, g, undo) { const a = S.soc.anger[k] || (S.soc.anger[k] = { s: 0, x: 0, undo: null }); a.x = clamp(a.x + v, 0, 3.2); if (undo) a.undo = Object.assign({}, undo, a.undo || {}); };
Soc.level = (S, k) => { const a = S.soc.anger[k]; return a ? a.s + a.x : 0; };

/* Une réforme crée des perdants : la colère vient de la perte ressentie, pas du niveau */
Soc.reform = function (S, A, B, forced) {
  if (!S.soc) return; const d = k => B[k] - A[k], un = ks => { const u = {}; for (const k of ks) if (Math.abs(d(k)) > 1e-9) u[k] = A[k]; return u; }, add = (m, v, ks) => { if (v > .05) Soc.anger(S, m, v, null, { P: un(ks) }); };
  add('retraites', Math.max(0, d('age')) * .60 + Math.max(0, -d('retr')) * 14, ['age', 'retr']);
  add('pouvoir', Math.max(0, d('tva')) * 16 + Math.max(0, d('carbone')) * .013 + Math.max(0, d('ir')) * 11 + Math.max(0, -d('smic')) * 9 + Math.max(0, -d('rsa')) * 6 + Math.max(0, -d('apl')) * 5 + Math.max(0, -d('ubi')) * 3.2 + Math.max(0, -d('famille')) * 4, ['tva', 'carbone', 'ir', 'smic', 'rsa', 'apl', 'ubi', 'famille']);
  add('emploi', Math.max(0, -d('chom')) * 7 + Math.max(0, -d('epl')) * 1.9 + Math.max(0, d('heures')) * .22, ['chom', 'epl', 'heures']);
  add('services', Math.max(0, -d('soins')) * 7 + (Math.max(0, -d('fEdu')) + Math.max(0, -d('fSante'))) * 3 + (Math.max(0, -d('fSecu')) + Math.max(0, -d('fCulture'))) * 1.3, ['soins', 'fEdu', 'fSante', 'fSecu', 'fCulture']);
  add('fiscal', Math.max(0, d('is')) * 7 + Math.max(0, d('ifi')) * 60 + Math.max(0, d('prog')) * 5 + Math.max(0, d('fonc')) * 6, ['is', 'ifi', 'prog', 'fonc']); add('climat', Math.max(0, -d('env')) * 1.8 + Math.max(0, -d('carbone')) * .007, ['env', 'carbone']); add('logement', Math.max(0, -d('loyers')) * 1.6 + Math.max(0, -d('hlm')) * 4, ['loyers', 'hlm']);
  // Revenir en arrière désamorce
  for (const m of S.soc.list) if (m.on && m.undo && m.undo.P) { const ks = Object.keys(m.undo.P); if (ks.length && ks.every(k => Math.abs(B[k] - m.undo.P[k]) < 1e-6)) Soc.end(S, m, 'retrait'); }
};
/* Passage en force : l'effet mesuré après le 16 mars 2023 (article 49.3) */
Soc.forced = function (S) { if (!S.soc) return; Soc.anger(S, 'democratie', .85); for (const m of S.soc.list) if (m.on) { m.boost = Soc.PRM.force; m.J += .06; } S.soc.id = S.soc.id.map(x => Math.min(1.1, x + .05)); };

/* ---------- Le choix individuel ----------------------------------------------------------
   3 000 personnes fictives. Chacune ressent une injustice, estime l'efficacité de l'action,
   s'identifie plus ou moins au groupe ; elle ne descend dans la rue que si elle est au
   courant, si l'envie dépasse les coûts, et si assez de monde y va déjà (son seuil).        */
Soc.turnout = function (S, m, o) {
  o = o || {}; const r = o.rnd || Math.random, b = Soc.PRM.b, n = o.n || 3000, out = S.econ.out, pers = out ? out.pers : [100, 80, 40, 60], tot = pers.reduce((a, x) => a + x, 0), doc = Soc.DOCTRINES[S.soc.doc], q = Soc.MOTIFS[m.k];
  const reach = clamp((m.org === 'syndicats' ? .62 : .52) + (S.laws.includes('branche') ? .06 : 0) + .1 * Math.min(1, m.days.length / 3), .3, .85), mot = new Float32Array(n), thr = new Float32Array(n), inf = new Uint8Array(n), fear = new Float32Array(n); let symp = 0, aware = 0, will = 0;
  for (let i = 0; i < n; i++) { let u = r() * tot, g = 0; while (g < 3 && u > pers[g]) { u -= pers[g]; g++; } const id = (S.soc.id[g] || 0) + (m.id0 || 0) + gauss(r), zi = m.J * q.g[g] + gauss(r) * .9 + b.idInj * id, ze = S.soc.eff + (m.F || 0) + gauss(r) * .9 + b.idEff * id; const x = b.inj * zi + b.eff * ze + b.id * id + gauss(r) * .52; if (zi > .15) symp++; mot[i] = x; inf[i] = r() < reach ? 1 : 0; if (zi > .15 && inf[i]) aware++; thr[i] = clamp(.5 + .35 * gauss(r), 0, 2); fear[i] = r() * doc.peur; }
  // Équilibre des seuils : on y va si assez de semblables y vont
  let share = .012, police = .004 * doc.cout; const cost = 1.83 + (o.rain ? .11 : 0) + (m.ban ? .16 : 0) - (o.fete ? .12 : 0);
  for (let k = 0; k < 14; k++) { let c = 0; const P = 1 - Math.exp(-2.3 * police / Math.max(share, .0004)), soc = Math.min(.42, Math.sqrt(share) * 1.9); for (let i = 0; i < n; i++) if (inf[i] && mot[i] + soc * (1.2 - thr[i]) > cost + fear[i] * P * .34) c++; const s2 = c / n; if (Math.abs(s2 - share) < .0002) { share = s2; break; } share = share * .45 + s2 * .55; }
  for (let i = 0; i < n; i++) if (inf[i] && mot[i] > cost * .56) will++;
  return { share, funnel: [symp / n, aware / n, will / n, share] };
};

/* ---------- Vie d'un mouvement ---------------------------------------------------------------- */
const pick = a => a[Math.floor(Math.random() * a.length)];
Soc.start = function (S, k, opt) {
  const q = Soc.MOTIFS[k], a = S.soc.anger[k] || { s: 0, x: 0 }; const m = Object.assign({ id: S.soc.seq++, k, n: q.n, org: q.org, t0: S.t, J: Soc.level(S, k), F: 0, id0: 0, days: [], next: 0, on: true, undo: a.undo, sl: q.sl[Math.floor(Math.random() * q.sl.length)], inc: 0, ban: 0, boost: 0, nego: 0 }, opt || {});
  S.soc.list.push(m); return m;
};
Soc.act = function (S, m, day) { // une journée d'action
  const p = Soc.PRM, rain = Math.random() < (S.season === 1 ? .18 : .32), base = Soc.turnout(S, m, { rain }), k = m.days.length; let s = base.share * Math.exp(-p.fatigue * Math.max(0, k - (m.k0 || 0))) * Math.exp(gauss(Math.random) * p.bruit * .75 - .05); if (m.boost) { s *= m.boost; m.boost = 0; m.k0 = k; } s = clamp(s, 0, .30);
  const N = Math.max(3, Math.round(S.pop * s)), int = Math.max(2, Math.round(N * (.92 + .12 * Math.random()))), syn = Math.max(int, Math.round(int * p.ratio * Math.exp(gauss(Math.random) * p.ratioSd) / 5) * 5);
  const doc = Soc.DOCTRINES[S.soc.doc]; const pv = clamp(p.violence * doc.v * (m.org === 'collectif' ? 1.5 : 1) * (m.ban ? 2.2 : 1) * (1 + 1.6 * clamp(S.soc.id[0] + m.id0, 0, 1.5)) * (N < 25 ? .3 : 1), .002, .6), inc = Math.random() < pv; const d = { t: S.t, d: day, N, int, syn, rain, inc, s, f: base.funnel };
  m.days.push(d); S.soc.days += N; S.soc._jint = (S.soc._jint || 0) + N * (m.org === 'syndicats' ? 1.5 : .5);
  S.soc.id = S.soc.id.map((x, g) => clamp(x + .004 * Soc.MOTIFS[m.k].g[g] + (inc ? doc.id * .30 : doc.id * .035), -.3, 1.1));
  if (inc) { m.inc++; const c = Math.round(20 + S.econ.gdpS * 12 * .0006 * (1 + Math.random())); d.cost = c; S.econ.cash -= c; S.econ.Ibac += c * .7; S.tmods.push({ n: 'Heurts en ville', m: { tour: -.06, sat: -.8 }, left: 2 }); if (S.soc.doc === 'ferme') S.econ.sat[0] = Math.max(2, S.econ.sat[0] - 1.5); }
  S.econ.cash -= Math.round(N * .02 * doc.cout); m.last = d; Soc.on && Soc.on('manif', S, m, d); return d;
};
Soc.end = function (S, m, why) {
  if (!m.on) return; m.on = false; m.why = why; m.t1 = S.t; const win = why === 'retrait' || why === 'accord'; S.soc.eff = clamp(S.soc.eff + (why === 'retrait' ? .40 : why === 'accord' ? .20 : -.22), -.8, 1); const a = S.soc.anger[m.k]; if (a) { a.x *= win ? .08 : .45; a.undo = null; a.cool = S.t + (win ? 14 : 9); } if (win) S.econ.sat = S.econ.sat.map((x, g) => x + 3 * Soc.MOTIFS[m.k].g[g]);
  S.soc.past.unshift({ k: m.k, n: m.n, t0: m.t0, t1: S.t, why, max: Math.max(0, ...m.days.map(d => d.int)), maxs: Math.max(0, ...m.days.map(d => d.s)), nd: m.days.length, inc: m.inc }); if (S.soc.past.length > 30) S.soc.past.pop(); S.soc.list = S.soc.list.filter(x => x !== m);
  root.City && City.say(S, { retrait: 'Vous retirez le texte. Le mouvement « ' + m.n + ' » crie victoire.', accord: 'Accord signé avec les organisateurs : le mouvement « ' + m.n + ' » suspend ses actions.', usure: 'Le mouvement « ' + m.n + ' » s\'éteint, faute de participants.' }[why], 'soc');
};
/* Réponses possibles du maire */
Soc.REPLY = {
  retrait: { n: 'Retirer la mesure', c: (S, m) => !!(m.undo && (m.undo.P && Object.keys(m.undo.P).length || m.undo.hol)), d: 'La rue se vide. Le prochain mouvement se sentira plus fort.' },
  nego: { n: 'Négocier', c: (S, m) => m.nego < 2, d: 'Un compromis à mi-chemin, ou une enveloppe de 0,8 % du PIB. Deux tours au maximum.' },
  debat: { n: 'Ouvrir un grand débat', c: (S, m) => !m.debat, d: 'Deux mois de réunions publiques. La colère baisse un peu, et vous gagnez du temps.' },
  interdire: { n: 'Interdire les cortèges', c: (S, m) => !m.ban, d: "Moins de monde, mais deux fois plus de risques d'affrontements." }
};
Soc.reply = function (S, m, k) {
  if (!Soc.REPLY[k] || !Soc.REPLY[k].c(S, m)) return false; const City = root.City, a = S.soc.anger[m.k] || { s: 0, x: 0 };
  if (k === 'retrait') { if (m.undo.P) { const P = Object.assign({}, S.P, m.undo.P); S.P = P; } if (m.undo.hol) for (const h in m.undo.hol) S.soc.hol[h] = 1; S.econ.sat[2] = Math.max(2, S.econ.sat[2] - 3); Soc.end(S, m, 'retrait'); }
  if (k === 'nego') { m.nego++; const ks = m.undo && m.undo.P ? Object.keys(m.undo.P) : []; if (ks.length) { const P = Object.assign({}, S.P); for (const q of ks) { const st = E.POLICY[q].st; P[q] = Math.round((S.P[q] + m.undo.P[q]) / 2 / st) * st; } S.P = P; } else { const c = S.econ.gdpS * 12 * .008; S.econ.cash -= c; S.econ.Ibac += c * .5; S.econ.sat[0] += 2; S.econ.sat[1] += 2; } m.J *= .55; a.x *= .55; if (m.J < .75 || Math.random() < .45) Soc.end(S, m, 'accord'); else City && City.say(S, 'Les organisateurs jugent la proposition insuffisante. Ils restent mobilisés.', 'soc'); }
  if (k === 'debat') { m.debat = 1; m.J *= .78; m.pause = S.t + 2; S.econ.cash -= Math.round(S.pop * .05); S.econ.sat = S.econ.sat.map(x => x + 1); S.soc.id = S.soc.id.map(x => x * .85); City && City.say(S, 'Le grand débat commence : réunions publiques et cahiers de doléances dans chaque canton.', 'soc'); }
  if (k === 'interdire') { m.ban = 1; m.J += .18; S.econ.sat = S.econ.sat.map(x => x - 1.5); S.soc.id = S.soc.id.map(x => Math.min(1.6, x + .12)); City && City.say(S, 'Les cortèges du mouvement « ' + m.n + ' » sont interdits.', 'soc'); } return true;
};

/* ---------- Horloge ------------------------------------------------------------------------------ */
const ouv = S => !root.Prog || root.Prog.open(S, 'fn', 'mouv'); // on ne défile pas dans un hameau
Soc.day = function (S, d) { // d : jour du mois, 1 à 30
  if (!S.soc) return; const y = Soc.year(S);
  if (S.soc._cal !== S.t) { S.soc._cal = S.t; S.soc._today = Soc.calendar(S).filter(c => c.m === S.month); }
  for (const c of S.soc._today) if (c.d === d && (c.fete || S.soc.hol[c.h.id] >= 0)) { const h = c.h, off = c.off; if (h.left) S.tmods.push({ n: h.n, m: h.left, left: 1 });
    if (h.id === 'nation' && off) { const q = Soc.NAT[S.soc.nat], cost = Math.round(q.c * S.pop); S.econ.cash -= cost; S.econ.Ibac += cost * .7; S.tmods.push({ n: 'Fête nationale', m: { sat: q.sat, tour: q.tour }, left: 2 }); S.soc.id = S.soc.id.map(x => x * .95); }
    if (h.id === 'travail' && ouv(S)) { const m = { k: 'emploi', J: .55 + .3 * Soc.level(S, 'emploi'), F: 0, id0: .25, days: [], org: 'syndicats', n: 'Fête du Travail', sl: 'Bon muguet, bons salaires', on: true, mai: 1 }; const s = Soc.turnout(S, m, { fete: 1 }).share, N = Math.max(8, Math.round(S.pop * s)); const D1 = { t: S.t, d, N, int: N, syn: Math.round(N * Soc.PRM.ratio), s, rain: false, inc: false }; m.days.push(D1); m.last = D1; Soc.on && Soc.on('manif', S, m, D1); }
    Soc.on && Soc.on('fete', S, h, off); }
  for (const m of S.soc.list.slice()) if (m.on && !(m.pause > S.t)) { m.next--; if (m.next <= 0) { Soc.act(S, m, d); m.next = Math.max(4, Math.round((m.org === 'collectif' ? 7 : Soc.PRM.gap) * (.6 + .8 * Math.random()))); const l = m.days.slice(-2); if (m.days.length >= 2 && (l.every(x => x.s < .0034) || l.every(x => x.N < 3)) || m.days.length > 26) Soc.end(S, m, 'usure'); } }
};
Soc.month = function (S) {
  const Q = Soc.init(S), o = S.econ.out; if (!o) return; const A = Q.anger, set = (k, v) => { const a = A[k] || (A[k] = { s: 0, x: 0, undo: null }); a.s += (clamp(v, 0, 2.2) - a.s) * .16; };
  const real = o.real ? o.real[0] * .6 + o.real[1] * .4 : 1; Q.rr = Q.rr ? Q.rr + (real - Q.rr) * .06 : real; const fall = -Math.log(real / Q.rr); // privation relative : le revenu comparé à l'habitude
  const lack = c => Math.max(0, .42 - c), st = (S.pop > 900 ? 1 : .5);
  set('pouvoir', (fall * 9 + Math.max(0, o.infl - .05) * 7) * st); set('emploi', (o.u - .10) * 13 * st); set('logement', (o.burdenQ1 - .40) * 7 * st); set('climat', (o.poll - 28) / 24); set('services', (lack(S.G.cov.edu) + lack(S.G.cov.sante)) * 2.2 * st + (o.arrears ? 1.4 : 0)); set('egalite', (o.gini - .34) * 14); set('fiscal', (o.taxR - .52) * 9);
  if (S.econ.credit.defaults.some(x => x.t === S.econ.t - 1 && x.id === 'marche')) Soc.anger(S, 'epargne', 1.8);
  for (const k in A) { A[k].x *= .93; if (A[k].x < .02) { A[k].x = 0; } } Q.eff *= .985; Q.id = Q.id.map(x => x * .975);
  for (const m of Q.list) { m.J += (Soc.level(S, m.k) - m.J) * .26; }
  // Naissance d'un mouvement : la participation attendue doit valoir le déplacement
  if (Q.list.length < 2 && S.t > 6 && ouv(S)) for (const k in Soc.MOTIFS) { const J = Soc.level(S, k), a = A[k]; if (J < .7 || Q.list.some(m => m.k === k) || (a && a.cool > S.t)) continue; const probe = { k, J, F: 0, id0: 0, days: [], org: Soc.MOTIFS[k].org }, s = Soc.turnout(S, probe, { n: 1500 }).share; if (s > .003 && Math.random() < clamp(s * 45, .08, .85)) { const m = Soc.start(S, k); m.next = 2 + Math.floor(Math.random() * 6); root.City && City.say(S, (m.org === 'syndicats' ? "L'intersyndicale appelle" : 'Un collectif citoyen appelle') + ' à manifester. Motif : ' + m.n.toLowerCase() + '.', 'soc'); if (s > .008) { S.queue.push({ k: 'manif', id: m.id }); Soc.on && Soc.on('popup'); } if (Q.list.length >= 2) break; } }
  // Grèves et cortèges : heures perdues, un peu de désorganisation autour
  const lost = (Q._jint || 0) / Math.max(1, o.L * 21); Q.jint = lost; Q._jint = 0; Q.hist.push(Math.round(lost * o.L * 21)); if (Q.hist.length > 24) Q.hist.shift(); if (lost > .0002) S.tmods.push({ n: 'Grèves et cortèges', m: { tfp: -Math.min(.05, lost * 1.8), tour: -Math.min(.12, lost * 3) }, left: 1 });
  if (Q.list.length) { const s = Math.max(...Q.list.map(m => m.last ? m.last.s : 0)); Q.street = s; for (const c of S.cantons) if (c.rep) c.rep.loy = clamp(c.rep.loy - s * 45, 0, 100); } else Q.street = (Q.street || 0) * .6;
  // Jours fériés du mois : 0,08 point de PIB annuel par jour ouvré en plus ou en moins (Insee)
  const off = Soc.calendar(S).filter(c => c.m === S.month && c.off).length, sol = Q.hol.pentecote === 2 ? 1 : 0; S.tmods = S.tmods.filter(t => t.n !== 'Jours fériés'); const k = -(off - 11 / 12) * Soc.PRM.jour * 12, n = Soc.nOff(S); S.tmods.push({ n: 'Jours fériés', m: { tfp: k, tour: .035 * (off - 11 / 12), sat: .55 * (n - 11) - .3 * sol, rev: sol * .02 * (o.gdppc || 30) }, left: 1 });
};
/* Journées de grève pour 1 000 salariés sur douze mois, comparables à la série de la Dares */
Soc.jint = S => { const h = S.soc.hist.slice(-12).reduce((a, x) => a + x, 0); return S.econ.out ? h / S.econ.out.L * 1000 : 0; };

/* ---------- Dynamique du cortège (échelle de la rue) -------------------------------------------------
   Vitesse selon la densité : Weidmann (1993), v = 1,34·(1 − exp(−1,913·(1/ρ − 1/5,4))).
   On marche en petits groupes d'affinité (Moussaïd et al., 2010). Pas de « contagion » ni de foule
   irrationnelle : la tension naît de la perception d'une action policière illégitime et
   indifférenciée, et le cortège se régule lui-même quand il la juge légitime (Stott & Drury).          */
Soc.V0 = 1.34; Soc.speed = rho => rho < .05 ? 1.34 : clamp(1.34 * (1 - Math.exp(-1.913 * (1 / rho - 1 / 5.4))), 0, 1.34);
Soc.crowd = function (S, m, path) {
  const n = clamp(m.last.N, 4, 420), L = [], W = 24; let i = 0, g = 0, s = 0; while (i < n) { const u = Math.random(), k = u < .33 ? 1 : u < .62 ? 2 : u < .85 ? 3 : 4; const gx = (Math.random() - .5) * .52; for (let q = 0; q < k && i < n; q++, i++) L.push({ s: -s * (1 / 34) - Math.random() * .05, x: clamp(gx + (q - (k - 1) / 2) * .075, -.31, .31), g, v0: .62 + .1 * Math.random() - .02 * k, id: .4 + .4 * Math.random(), ten: 0, seed: Math.random(), sign: i < 5 ? 2 : Math.random() < .14 ? 1 : 0, st: 0 }); s += k; g++; }
  return { m, path, L, len: path.length - 1, t: 0, doc: S.soc.doc, inc: m.last.inc, phase: 'marche', W, police: Math.max(2, Math.round(n * .10 * Soc.DOCTRINES[S.soc.doc].cout)), mai: m.mai, done: 0, ten: 0 };
};
Soc.stepCrowd = function (c, dt) {
  c.t += dt; const bin = {}, doc = Soc.DOCTRINES[c.doc]; for (const a of c.L) { const k = Math.floor(a.s * 2); bin[k] = (bin[k] || 0) + 1; } let arr = 0, out = 0, ten = 0; const end = c.len - .4;
  for (const a of c.L) { const k = Math.floor(a.s * 2), rho = ((bin[k + 1] || 0) * .7 + (bin[k] || 0) * .3) / (c.W * .5), v = Math.min(a.v0, Soc.speed(rho));
    if (a.st === 0) { a.s += v * dt * .85; if (a.s >= end - (a.seed * Math.min(3, c.L.length / 45))) { a.st = 1; a.s = Math.min(a.s, end); } }
    if (a.st === 1) arr++; if (a.st === 2) { out++; a.s -= 1.1 * dt * (.7 + .5 * a.seed); if (a.s < -4) a.st = 3; } if (a.st === 3) out++;
    // Tension : identité partagée × police perçue comme illégitime, freinée par l'autorégulation
    const near = a.st === 1 ? 1 : .35, ill = c.doc === 'ferme' ? .9 : c.doc === 'classique' ? .35 : .08, push = (c.inc ? 1 : .25) * ill * a.id * near, calm = .55 * (1 - ill) + .15; a.ten = clamp(a.ten + (push * (1 - a.ten) - calm * a.ten) * dt * .35, 0, 1); a.id = clamp(a.id + (ill > .5 ? .03 : -.005) * dt, 0, 1); ten += a.ten; }
  c.ten = ten / Math.max(1, c.L.length); if (c.phase === 'marche' && arr >= c.L.length * .85) { c.phase = 'rassemblement'; c.t2 = c.t; } if (c.phase === 'rassemblement' && c.t - c.t2 > 14) { c.phase = 'dispersion'; for (const a of c.L) if (a.st < 2) a.st = 2; } if (c.phase === 'dispersion' && c.L.every(a => a.st === 3)) c.done = 1; if (c.t > 160) c.done = 1; return c;
};
root.Soc = Soc; if (typeof module !== 'undefined') module.exports = Soc;
})(typeof window !== 'undefined' ? window : globalThis);
