/* ============================================================================
   FLORIN — L'emprunt de fondation
   ----------------------------------------------------------------------------
   Une cité neuve n'a presque rien en caisse. La Caisse de l'Archipel avance une part de
   chaque chantier (rues, terrains, bâtiments), jamais les dépenses courantes : on emprunte
   pour ce qui dure. Trois choses font baisser la dette :
     1. la vente des terrains : qui s'installe achète sa parcelle, équipée grâce à l'emprunt ;
     2. une mensualité constante, intérêts puis capital, après quelques mois sans rien payer ;
     3. les remboursements d'avance, quand on le décide.
   Une fois tout rendu, la ligne se ferme pour de bon. Les équations sont dans docs/MODELE.md.
   Ne dépend pas de l'affichage (testable avec node).
   ========================================================================== */
(function (root) {
'use strict';
const E = root.Econ || require('./econ.js'), D = root.Data || require('./data.js'), F = {}, W = 64;
const say = (S, t, k) => root.City && root.City.say(S, t, k), kf = x => root.City ? root.City.fmt(x) : Math.round(x) + ' kƒ';
F.ID = 'caisse'; F.NOM = 'Caisse de l\'Archipel'; F.C = '#8a63d8';
F.PARTS = [[0, 'Rien', 'rien'], [.5, 'La moitié', 'la moitié'], [.75, 'Trois quarts', 'les trois quarts']];
F.LIM = 10;                                                 // la Caisse avance de l'argent de mars à décembre
F.TER = { R1: 19, R2: 56, R3: 110, C: 30, B: 42, I: 34, A: 9, T: 38 }; // prix d'une parcelle équipée, en kƒ, avant valeur foncière
F.POSTES = { bat: 'Bâtiments publics', route: 'Chemins et rues', zone: 'Terrains préparés', sec: 'Caisse vide, avance d\'urgence' };

F.of = S => S.econ && S.econ.pret || null;
F.pret = S => S.econ.loans.find(l => l.id === F.ID) || null;
F.now = S => S.t + S.day / 30;
F.du = S => { const l = F.pret(S); return l ? l.left : 0; };
F.annuite = (x, r, n) => { const i = r / 12; return i < 1e-7 ? x / n : x * i / (1 - Math.pow(1 + i, -n)); };
F.debut = q => q.t0 + q.gr;                                 // mois de la première mensualité
F.terme = q => q.t0 + q.gr + q.dur;                         // mois où tout doit être rendu
/* La Caisse avance-t-elle encore ? */
F.ligne = S => { const q = F.of(S); return q && q.ouv && F.now(S) < q.t0 + F.LIM ? Math.max(0, q.cap - q.tire) : 0; };

F.init = function (S, d) {
  S.econ.pret = { cap: d.cap, taux: d.taux, gr: d.gr, dur: d.dur, part: .75, t0: S.t, ouv: 1, tire: 0, own: 0, vente: 0, vd: 0, rem: 0, ant: 0, int: 0, rep: 0, ech: 0, po: { route: 0, zone: 0, bat: 0, sec: 0 }, vl: [], hist: [] };
};
/* Qui paie quoi : la Caisse avance sa part tant qu'il reste de la place sur la ligne */
F.partage = function (S, cost) { const q = F.of(S), emp = q && cost > 0 ? Math.min(cost * q.part, F.ligne(S)) : 0; return { emp, own: cost - emp }; };
F.peut = (S, cost) => S.econ.cash >= F.partage(S, cost).own - 1e-9;
/* Paie un chantier. Renvoie la part empruntée. */
F.paye = function (S, cost, po) {
  const r = F.partage(S, cost), q = F.of(S); S.econ.cash -= r.own; if (q && q.ouv) q.own += r.own; if (r.emp > 0) tirer(S, r.emp, po); return r.emp;
};
const ouvrir = S => { const q = F.of(S), l = { n: S.econ.loanSeq++, id: F.ID, amount: 0, left: 0, rate: q.taux + q.rep * F.RETARD, pay: 0, t: S.t, years: q.dur / 12, pause: Math.max(0, F.debut(q) - F.now(S)) }; S.econ.loans.push(l); return l; };
function tirer(S, x, po) {
  const q = F.of(S), l = F.pret(S) || ouvrir(S); l.amount += x; l.left += x; q.tire += x; q.po[po] = (q.po[po] || 0) + x; caler(S, l);
  if (q.tire >= q.cap - .5 && !q.plein) { q.plein = 1; say(S, 'L\'emprunt de fondation est entièrement utilisé. Vos prochains chantiers se paient avec la caisse.', 'eco'); }
}
/* La mensualité qui solde l'emprunt à la date prévue. Une fois fixée, elle ne baisse plus : rembourser d'avance raccourcit l'emprunt. */
function caler(S, l) { const q = F.of(S); if (q.plan) return; const n = Math.max(6, F.terme(q) - Math.max(F.now(S), F.debut(q))), a = F.annuite(l.left, l.rate, n); l.pay = l.pause > 0 ? a : Math.max(l.pay, a); }

/* Une famille ou une entreprise s'installe : elle achète son terrain, une seule fois par case */
F.prix = (S, zt, i) => Math.max(1, Math.round((F.TER[zt] || 0) * (S.px || 1) * (.7 + .6 * (S.lv ? S.lv[i] : .5))));
F.vendre = function (S, o) {
  const q = F.of(S); if (!q || !q.ouv || !o.zt || !F.TER[o.zt]) return 0; const i = o.z * W + o.x; if (q.vl.includes(i)) return 0; q.vl.push(i);
  const p = F.prix(S, o.zt, i), l = F.pret(S), r = l ? Math.min(l.left, q.plan ? p / 2 : p) : 0; if (l) { l.left -= r; if (l.pause > 0) caler(S, l); if (l.left <= .5) solder(S, l); } S.econ.cash += p - r; q.vente += p; q.vd += r;
  if (!q.dit && r >= p - .5) { q.dit = 1; say(S, 'Un terrain vendu, ' + kf(p) + ' de dette en moins : qui s\'installe achète sa parcelle, et la somme va à la Caisse.', 'eco'); } return p;
};
const solder = (S, l) => { S.econ.loans = S.econ.loans.filter(x => x !== l); };

/* Rembourser d'avance, sans frais. Renvoie la somme versée. */
F.rendre = function (S, x) {
  const q = F.of(S), l = F.pret(S); if (!l) return 0; x = Math.min(x, l.left, Math.max(0, S.econ.cash)); if (x <= 0) return 0; S.econ.cash -= x; l.left -= x; q.rem += x; q.ant += x; if (l.left <= .5) solder(S, l); else if (l.pause > 0) caler(S, l); return x;
};
/* Fermer la ligne quand plus rien n'est dû : par choix, ou faute de place et de temps */
F.clore = function (S) {
  const q = F.of(S); if (!q || !q.ouv || F.du(S) > .5) return false; q.ouv = 0; q.fin = F.now(S); if (q.tire > 50) { S.econ.credit.score = Math.min(100, S.econ.credit.score + 8); S.queue.push({ k: 'pret', e: 'fin' }); } return true;
};

/* Ce qui reste à payer, mois par mois, si l'on continue ainsi. x : versement d'avance fait maintenant. */
F.plan = function (S, x) {
  const l = F.pret(S), r = []; if (!l) return { l: r, int: 0, n: 0 }; let left = l.left - (x || 0), pa = Math.ceil(l.pause - 1e-6), pay = l.pay, int = 0; const q = F.of(S), i = l.rate / 12; if (left <= .5) return { l: r, int: 0, n: 0 };
  for (let k = 0; k < 240 && left > .5; k++) { const c = left * i; int += c; if (pa > 0) { pa--; left += c; if (!pa) pay = F.annuite(left, l.rate, Math.max(6, F.terme(q) - F.debut(q))); r.push({ left, c, a: 0, p: 0 }); continue; } const a = Math.min(left, pay - c); if (a <= 0) break; left -= a; r.push({ left, c, a, p: a + c }); }
  return { l: r, int, n: r.length };
};
/* La mensualité du moment : intérêts d'abord, capital ensuite */
F.mens = function (S) { const l = F.pret(S); if (!l) return { p: 0, c: 0, a: 0 }; const c = l.left * l.rate / 12, p = Math.min(l.pay, l.left + c); return { p, c, a: p - c }; };

/* Ce qu'un emprunt de x de plus changera : p, en plus sur la mensualité ; m, mois ajoutés ; deb, mois où elle commencera (vide si elle court déjà) */
F.charge = function (S, x) {
  const q = F.of(S), t = F.now(S), l = F.pret(S), d = l ? l.pause : F.debut(q) - t, r = l ? l.rate : q.taux, n = Math.max(6, F.terme(q) - Math.max(t, F.debut(q))); if (d > 0 || !l) return { p: F.annuite(x, r, n), m: 0, deb: d > 0 ? D.MONTHS[Math.floor(t + d + 1e-3) % 12] : '' };
  const p = q.plan ? l.pay : Math.max(l.pay, F.annuite(l.left + x, r, n)), nb = (c, a) => { const i = r / 12, u = 1 - c * i / a; return u > 0 ? -Math.log(u) / Math.log(1 + i) : 99; }; return { p: p - l.pay, m: Math.max(0, nb(l.left + x, p) - nb(l.left, l.pay)), deb: '' };
};
/* La même chose en mots */
F.dit = function (S, x) { const m = F.charge(S, x), k = Math.round(m.m); return m.p >= .5 ? kf(Math.round(m.p)) + ' de plus par mois' + (m.deb ? ' dès ' + m.deb : '') : k > 0 ? 'mensualité inchangée, ' + k + ' mois de plus' : 'mensualité inchangée'; };

/* Chaque jour. a : ce qui était dû avant la journée d'économie */
F.avant = S => { const l = F.pret(S); return l ? { left: l.left, pause: l.pause, rate: l.rate, n: l.n } : null; };
F.jour = function (S, a, o) {
  const q = F.of(S); if (!q || !q.ouv) return; const l = F.pret(S), t = F.now(S);
  if (a) { const left = l ? l.left : 0, c = a.left * a.rate / 360; q.int += c; if (a.pause <= 0) q.rem += Math.max(0, a.left - left); }
  if (l && a && a.pause > 0 && !(l.pause > .001)) { l.pause = 0; l.pay = 0; caler(S, l); }
  if (!q.ech && S.t >= F.debut(q)) { q.ech = 1; if (l) S.queue.push({ k: 'pret', e: 'ech' }); }
  const vide = o && o.forced; if (S.econ.debt > 0 && !(S.prog && S.prog.ouv && S.prog.ouv.dette)) { const x = S.econ.debt, k = F.pret(S) || ouvrir(S); S.econ.debt = 0; k.left += x; k.amount += x; q.po.sec += x; caler(S, k); } // tant qu'aucun autre prêteur n'est ouvert, un trou de caisse s'ajoute à l'emprunt
  const m = F.pret(S); if (vide && m && !(m.pause > 0) && !q.plan) reporter(S, m); if (q.plan && m) { m.pause = 0; m.pay = Math.min(q.pm, Math.max(0, o.bal + (o.interest || 0)) / 2); }
  if (q.ech && !F.pret(S) && F.ligne(S) < 1) F.clore(S);
};
/* La caisse est vide : la Caisse de l'Archipel repousse trois mensualités, deux fois au plus. Le retard se paie.
   À la troisième, un plan : la mensualité devient la moitié de ce que gagne la cité, et la moitié des terrains vendus
   lui revient, pour qu'elle puisse bâtir de nouveau. On rembourse longtemps, mais on en sort. */
F.REP = 2; F.RETARD = .01;
function reporter(S, l) {
  const q = F.of(S); if (q.rep >= F.REP) { q.plan = 1; q.pm = l.pay; l.rate += F.RETARD; S.econ.credit.score = Math.max(0, S.econ.credit.score - 6); say(S, 'La cité ne peut plus suivre. Plan de sauvetage : désormais, la mensualité prend la moitié de ce que vous gagnez, et la moitié des terrains vendus vous revient.', 'warn'); return true; } q.rep++; l.pause = 3 - (S.day % 30) / 30; l.rate += F.RETARD; q.dur += 3; S.econ.credit.score = Math.max(0, S.econ.credit.score - 3);
  say(S, 'La caisse est vide : la mensualité ne passe pas. La Caisse de l\'Archipel attend trois mois, mais le taux monte à ' + (l.rate * 100).toFixed(1).replace('.', ',') + ' %.', 'warn'); return true;
}
F.mois = function (S) { const q = F.of(S); if (q && q.ouv) { q.hist.push(Math.round(F.du(S))); if (q.hist.length > 60) q.hist.shift(); } };

root.Pret = F; if (typeof module !== 'undefined') module.exports = F;
})(typeof window !== 'undefined' ? window : globalThis);
