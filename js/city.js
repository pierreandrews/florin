/* ============================================================================
   FLORIN — La cité : terrain, construction, croissance, cantons, politique,
   diplomatie. Aucune dépendance à l'affichage (testable avec node).
   ========================================================================== */
(function (root) {
'use strict';
const E = root.Econ || require('./econ.js'), D = root.Data || require('./data.js'); if (!D.LEX) require('./savoir.js');
const Soc = root.Soc || require('./societe.js'), Riv = root.Riv || require('./rivaux.js'), Mec = root.Mec || require('./mecanismes.js'), Prog = root.Prog || require('./progres.js'), PAL = D.PAL || require('./paliers.js'), Dis = root.Dis || require('./discours.js'), Pret = root.Pret || require('./pret.js'), Agd = root.Agd || require('./agenda.js'), Frq = root.Frq || require('./frasques.js'), Nego = root.Nego || require('./nego.js');
const C = {}, W = C.W = 64, N = W * W, SUB = 4, HW = W * SUB;
const clamp = E.clamp, I = (x, z) => z * W + x, IN = (x, z) => x >= 0 && z >= 0 && x < W && z < W;
const hash = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + (c || 0) * 2147483647) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
C.hash = hash;
const ZI = id => D.ZONES.findIndex(q => q && q.id === id);
const pick = a => a[Math.floor(Math.random() * a.length)];
C.fmt = x => { const a = Math.abs(x), s = x < 0 ? '−' : ''; if (a >= 1e6) return s + (a / 1e6).toFixed(a >= 1e7 ? 1 : 2).replace('.', ',') + ' Mdƒ'; if (a >= 1e4) return s + (a / 1e3).toFixed(1).replace('.', ',') + ' Mƒ'; if (a >= 1e3) return s + (a / 1e3).toFixed(2).replace('.', ',') + ' Mƒ'; return s + Math.round(a) + ' kƒ'; };
C.on = {};                                   // rappels vers l'interface : say, built, popup, dirty
const emit = (k, ...a) => { if (C.on[k]) C.on[k](...a); };

/* ---------- Terrain ----------------------------------------------------------- */
function noise(seed) {
  const h = (x, y) => hash(x, y, seed), s = t => t * t * (3 - 2 * t);
  const v = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = s(x - i), g = s(y - j); return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g; };
  return (x, y) => v(x, y) * .55 + v(x * 2.1 + 9, y * 2.1 + 3) * .28 + v(x * 4.3 + 1, y * 4.3 + 7) * .17;
}
C.river = (seed, z) => 38 + 5.5 * Math.sin(z * .11 + hash(seed, 1) * 6) + 2.2 * Math.sin(z * .27 + hash(seed, 2) * 6);
C.terrain = function (seed) {
  const n = noise(seed), h = new Float32Array(HW * HW), mat = new Uint8Array(HW * HW); // mat : 0 eau, 1 herbe, 2 sable, 3 roche
  const mx = 26 + hash(seed, 5) * 12;
  for (let j = 0; j < HW; j++) for (let i = 0; i < HW; i++) {
    const x = (i + .5) / SUB, z = (j + .5) / SUB, u = Math.abs(x - 32) / 32, v = Math.abs(z - 32) / 32;
    const r = Math.pow(Math.pow(u, 2.7) + Math.pow(v, 2.7), 1 / 2.7), e = .80 - r + (n(x * .11, z * .11) - .5) * .42; const k = j * HW + i;
    const riv = Math.abs(x - C.river(seed, z)), rw = .75 + .9 * clamp((z - 14) / 44, 0, 1);
    if (e < 0) { mat[k] = 0; h[k] = -.3; continue; }
    const dm = Math.hypot((x - mx) / 1.7, z - 9.5) + (n(x * .23 + 50, z * .23) - .5) * 6.5; let mh = 0;
    if (dm < 6.3 && e > .05) mh = Math.floor(clamp((6.3 - dm) * .68, 0, 4.2) * 4) / 4;
    if (mh <= 0 && riv < rw && z > 11) { mat[k] = 0; h[k] = -.3; continue; }
    if (mh > 0) { mat[k] = 3; h[k] = mh; } else if (e < .055 || (riv < rw + .3 && z > 44)) { mat[k] = 2; h[k] = -.03; } else { mat[k] = 1; h[k] = 0; }
  }
  // Distance au rivage (pour l'écume et les couleurs de l'eau)
  const d = new Float32Array(HW * HW).fill(1e3); for (let k = 0; k < HW * HW; k++) if (mat[k]) d[k] = 0;
  const pass = (a, b, st) => { for (let j = a; j !== b; j += st) for (let i = a; i !== b; i += st) { const k = j * HW + i; let m = d[k]; const f = (di, dj, c) => { const x = i + di, y = j + dj; if (x >= 0 && y >= 0 && x < HW && y < HW) m = Math.min(m, d[y * HW + x] + c); }; f(-st, 0, 1); f(0, -st, 1); f(-st, -st, 1.41); f(st, -st, 1.41); d[k] = m; } };
  pass(0, HW, 1); pass(HW - 1, -1, -1); const dist = new Uint8Array(HW * HW); for (let k = 0; k < HW * HW; k++) dist[k] = clamp(d[k] / SUB / 8 * 255, 0, 255);
  const tile = new Uint8Array(N), canton = new Uint8Array(N), sea = new Uint8Array(N); // tile : 0 eau, 1 constructible, 2 rive (pont possible), 3 roche
  for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) {
    let w = 0, ro = 0; for (let a = 0; a < SUB; a++) for (let b = 0; b < SUB; b++) { const m = mat[(z * SUB + a) * HW + x * SUB + b]; if (!m) w++; if (m === 3) ro++; }
    tile[I(x, z)] = ro ? 3 : w === 16 ? 0 : w ? 2 : 1;
    let best = 1e9, c = 0; const wx = (n(x * .15 + 80, z * .15) - .5) * 9, wz = (n(x * .15, z * .15 + 80) - .5) * 9; D.CANTONS.forEach((q, i) => { const dd = Math.hypot(q.x - x - wx, q.z - z - wz) * (i === 0 ? .54 : 1); if (dd < best) { best = dd; c = i; } }); canton[I(x, z)] = c;
  }
  for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) if (tile[I(x, z)] === 1) { let m = 9; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (IN(x + a, z + b) && tile[I(x + a, z + b)] === 0) m = Math.min(m, Math.max(Math.abs(a), Math.abs(b))); sea[I(x, z)] = m; } else sea[I(x, z)] = 9;
  return { h, mat, dist, tile, canton, sea, seed };
};

/* ---------- Nouvelle partie ------------------------------------------------------ */
/* ---------- Difficulté : mêmes équations partout, conditions différentes -------------------- */
C.dif = S => D.DIFF[S.dif] || D.DIFF.exigeant;
C.unify = S => { if (!D.DIFF[S.dif]) S.dif = 'equilibre'; const d = E.defaultPolicy(); for (const k in d) if (S.P[k] == null) S.P[k] = d[k]; const o = S.econ && S.econ.out; if (o && o.spend && o.spend.soins == null) o.spend.soins = 0; }; // parties commencées avant l'ajout d'un réglage
C.create = function (opt) {
  opt = opt || {}; const seed = opt.seed || 1 + Math.floor(Math.random() * 9999);
  const S = {
    v: 1, seed, name: opt.name || pick(D.NAMES), mayor: opt.mayor || 'Vous', t: 0, day: 0, zone: new Uint8Array(N), road: new Uint8Array(N), tree: new Uint8Array(N), bAt: new Int32Array(N), blds: {}, bid: 1,
    P: E.defaultPolicy(), econ: null, G: null, laws: [], tmods: [], cantons: D.CANTONS.map((c, i) => ({ on: i === 0, rep: null, laws: [], ask: null, sat: 55, pop: 0, budget: 0, last: 0 })),
    pol: { on: false, dec: 0, next: 0, mid: 0, force: 0, camp: 0, locked: [], terms: 1, votes: {}, share: null }, log: [], queue: [], quest: 0, stats: { zoned: 0, planted: 0, reforms: 0, built: 0 }, hist: [], acc: {}, evCool: 6, free: {}, tut: 0, dif: opt.dif || 'exigeant', eps: 0
  }; if (opt.vitrine) S.vitrine = 1; else if (!opt.hameau) S.fond = { ar: .12, ch: .1, nf: 0, ne: 0, faim: 0 }; // vitrine : bourg déjà bâti, décor de l'accueil ; hameau : village de 84 habitants, pour les bancs d'essai
  return C.attach(S, true);
};
/* ---------- Prix des travaux ---------------------------------------------------------------------------
   Une école se bâtit avec des salaires et des matériaux, et le bâtiment ne gagne guère en productivité
   (Baumol, 1967 ; Goolsbee & Syverson, 2023). Son prix suit donc pour moitié les salaires, pour moitié les prix. */
const TARIF = () => Object.values(D.B).concat(D.ROADS, D.ZONES, C.PLANTS, D.NEWPL || [], D.ANNEX).filter(x => x && x.cost < 1e8); const joli = x => x < 100 ? Math.max(1, Math.round(x)) : x < 1000 ? Math.round(x / 5) * 5 : Math.round(x / 50) * 50;
C.pxNow = S => { const o = S.econ && S.econ.out; return o && o.wMean ? Math.sqrt(o.wMean * o.cpi) : 1.67; };
C.tarifs = function (S) { const p = S.px || 1; for (const x of TARIF()) { if (x.c0 == null) x.c0 = x.cost; x.cost = Math.abs(p - 1) < .02 ? x.c0 : x.c0 > 0 ? joli(x.c0 * p) : x.c0; } };
C.pxMonth = function (S) { if (!S.px0) S.px0 = 1.67; const v = clamp(C.pxNow(S) / S.px0, .8, 8); S.px = (S.px || 1) + (v - (S.px || 1)) * .12; C.tarifs(S); };
C.attach = function (S, fresh) {
  S.T = C.terrain(S.seed); S.lv = new Float32Array(N); S.fPol = new Float32Array(N); S.fAm = new Float32Array(N); S.cov = {}; for (const k of ['edu', 'sante', 'secu', 'culture', 'vert', 'transport']) S.cov[k] = new Float32Array(N);
  C.tarifs(S); C.unify(S); Soc.init(S); Mec.init(S); S.count = id => { let n = 0; for (const k in S.blds) if (S.blds[k].t === id) n++; return n; };
  Object.defineProperty(S, 'pop', { get: () => S.econ ? S.econ.J + S.econ.A[0] + S.econ.A[1] + S.econ.A[2] + S.econ.S : 0, configurable: true });
  Object.defineProperty(S, 'month', { get: () => S.t % 12, configurable: true }); Object.defineProperty(S, 'year', { get: () => Math.floor(S.t / 12) + 1, configurable: true });
  Object.defineProperty(S, 'season', { get: () => Math.floor(((S.t + 10) % 12) / 3), configurable: true }); // mars = printemps
  if (fresh) { S.t = 2; plantWild(S); if (S.vitrine) bourg(S); else if (S.fond) terre(S); else hameau(S); C.fields(S); S.G = C.aggregate(S); warm(S, S.fond ? VILLAGE : null); S.px = 1; S.px0 = C.pxNow(S); if (S.fond) sommeil(S); }
  else { C.fields(S); S.G = C.aggregate(S); }
  Riv.init(S, fresh); Nego.init(S); Prog.init(S, fresh); Dis.init(S); Agd.init(S); for (const e of S.agd.l) if (e.go && !e.by && Agd.ACT[e.k].pop && e.H + e.h > Agd.now(S) && !S.queue.some(q => q.k === 'agd' && q.id === e.id)) S.queue.push({ k: 'agd', id: e.id });
  return S;
};
function plantWild(S) {
  const n = noise(S.seed + 7), T = S.T;
  for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) { const i = I(x, z); if (T.tile[i] !== 1) continue; const f = n(x * .16, z * .16), r = hash(x, z, S.seed); const nearM = z < 20;
    if (T.mat[(z * SUB + 2) * HW + x * SUB + 2] === 2) { if (r < .16) S.tree[i] = 8; continue; }
    if (f > .56 && r < .72) S.tree[i] = nearM ? (r < .5 ? 6 : 7) : r < .42 ? 1 : r < .60 ? 2 : r < .67 ? 3 : 9; else if (r < .07) S.tree[i] = 1 + Math.floor(hash(x, z, 3) * 5); else if (r > .955) S.tree[i] = 9; }
}
/* Pose un bâtiment sur la case libre la plus proche de l'emplacement voulu */
function poser(S, id, x, z, R) { const l = []; for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) l.push([Math.hypot(a, b), x + a, z + b]); l.sort((a, b) => a[0] - b[0]); const [w, d] = C.size(id, 0); for (const [, X, Z] of l) if (C.canPlace(S, id, X, Z).ok && C.access(S, X, Z, w, d)) { let f = 1; for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) if (S.zone[I(X + a, Z + b)]) f = 0; if (f) { C.place(S, id, X, Z, true); return true; } } return false; }
/* ---------- La fondation ------------------------------------------------------------------------------
   Une partie commence sur une terre vide. Le temps attend la première maison ; ensuite les familles arrivent
   une à une, tant qu'il y a un toit et de quoi vivre. À partir de C.FOND habitants, le marché du logement et les
   migrations du moteur prennent le relais. */
C.FOND = 120; const VIVRES = 22, NOMS = ['Laurier', 'Bruyère', 'Tilleul', 'Genêt', 'Sorbier', 'Pervenche', 'Églantier', 'Romarin', 'Marjolaine', 'Aubépine', 'Verveine', 'Noisetier'];
/* Un beau site où ouvrir la carte : de la place, l'eau pas loin, une clairière */
function terre(S) {
  const T = S.T, ok = (x, z) => IN(x, z) && T.tile[I(x, z)] === 1 && T.canton[I(x, z)] === 0; let best = -1e9, h = [31, 41];
  for (let z = 28; z < 54; z++) for (let x = 16; x < 48; x++) { if (!ok(x, z)) continue; let s = -Math.hypot(x - 31, z - 41) * .8 + (T.sea[I(x, z)] < 9 ? 6 : 0); for (let a = -9; a <= 9; a += 2) for (let b = -9; b <= 9; b += 2) if (ok(x + a, z + b)) s += .9; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) s += ok(x + a, z + b) ? S.tree[I(x + a, z + b)] ? 0 : .8 : -2; if (s > best) { best = s; h = [x, z]; } }
  S.home = [h[0] + .5, h[1] + .5];
}
/* Avant les premiers habitants, l'économie dort : elle a les prix et les salaires d'un village ordinaire de
   l'Archipel, mais ni bras, ni murs, ni machines. */
const VILLAGE = { pop: 84, K: { agri: 1760, indus: 1100, commerce: 1400, bureaux: 0, tourisme: 0 } };
function sommeil(S) { const e = S.econ, o = e.out, z = E.newState(4, null); e.J = e.S = 0; e.A = [0, 0, 0]; for (const k of ['K', 'H', 'Ystar', 'wealth', 'yd', 'Hinv']) e[k] = z[k]; e.Ibac = e.Iprev = 0; e.file = 0; e.sat = [62, 62, 62, 62]; o.pop = 0; o.bal = 0; o.satAvg = 62; // on arrive plein d'espoir
  e.demand = { R: 1, agri: 0, indus: 0, commerce: 0, bureaux: 0, tourisme: 0 }; S.hist = []; record(S); }
const maisons = S => { let n = 0; for (const k in S.blds) { const o = S.blds[k]; if (o.zt && o.zt[0] === 'R' && !o.ab) n += C.capOf(o); } return n; };
C.toits = maisons;
C.attend = S => !!S.fond && S.pop < 1 && !maisons(S); // rien n'est bâti : le calendrier attend
/* De quoi vivre : la cueillette et la pêche pour quelques familles, puis les champs et les ateliers */
C.vivres = S => { let k = 0; for (const j in S.blds) { const o = S.blds[j]; if (o.zt && o.zt[0] !== 'R' && !o.ab) k += C.capOf(o); } return VIVRES + k / 66; };
/* Les fondateurs arrivent avec leurs outils et leurs bras : un champ ou un atelier tourne dès qu'il est ouvert */
function outiller(S) { const e = S.econ, R = E.PRM; for (const k of ['agri', 'indus']) { const d = .92 * S.G.Kcap[k] + R.Kmin - e.K[k]; if (d <= 0) continue; const y = d * R.uc0 / 12 / R.alpha[k]; e.K[k] += d; e.Ystar[k] += y; e.H[k] += y * (1 - R.alpha[k]) / R.W0; } }
/* La première maison se pose où l'on veut. S'il n'y a pas de rue à côté, un chemin se trace devant la porte. */
C.fonder = function (S) {
  if (!S.fond) return false; if (S.fond.ne && S.pop < 1 && !maisons(S)) S.fond.ne = 0; // la première maison a été démolie avant l'arrivée des siens
  if (S.fond.ne) return false; const l = []; for (let i = 0; i < N; i++) if (S.zone[i] && D.ZONES[S.zone[i]].s === 'R' && !S.bAt[i]) l.push([i % W, i / W | 0]); if (!l.length) return false; let p = l.find(c => C.access(S, c[0], c[1]));
  if (!p) { let bs = 0, bl = null; for (const [x, z] of l.slice(0, 40)) for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const m = []; for (let k = -2; k <= 2; k++) { const X = x + dx + dz * k, Z = z + dz + dx * k; if (IN(X, Z) && S.T.tile[I(X, Z)] === 1 && C.canRoad(S, X, Z) && !S.zone[I(X, Z)]) m.push([X, Z, k]); else if (k < 0) m.length = 0; else break; } if (m.length > bs && m.some(c => c[2] === 0)) { bs = m.length; bl = m; p = [x, z]; } } if (!bl) return false; for (const [x, z] of bl) { S.road[I(x, z)] = 1; S.tree[I(x, z)] = 0; } }
  addZonedN(S, I(p[0], p[1]), 1); S.fond.ne = 1; S.fond.ar = .12; S.home = [p[0] + .5, p[1] + .5]; C.fields(S); S.G = C.aggregate(S); say(S, 'La première maison de ' + S.name + ' est debout. Une charrette approche.', 'quest'); return true;
};
function famille(S, vac) {
  const e = S.econ, F = S.fond, un = !F.nf, n = un ? 6 : Math.min(Math.floor(vac), F.nf === 1 ? 4 + Math.floor(Math.random() * 2) : 3 + Math.floor(Math.random() * 3)), m = un ? [2, 1.6, 1, .4, 1] : [.30, .37, .20, .05, .08].map(x => x * n); // familles jeunes, peu de diplômés
  e.J += m[0]; for (let q = 0; q < 3; q++) e.A[q] += m[1 + q]; e.S += m[4]; F.nf++; const nom = NOMS[Math.floor(hash(F.nf, 3, S.seed) * 4 + F.nf * 5) % NOMS.length];
  if (un) say(S, 'La famille ' + nom + ' pose ses malles : six habitants, trois générations. ' + S.name + ' existe.', 'quest'); else if (F.nf < 5) say(S, 'La famille ' + nom + ' s\'installe : ' + n + ' habitants de plus.', 'eco'); emit('famille', n);
}
/* Les terrains réservés d'un secteur, encore vides : ceux qu'une rue dessert, et ceux qui en sont trop loin */
C.terrains = (S, s) => { const pres = [], loin = []; for (let i = 0; i < N; i++) if (S.zone[i] && !S.bAt[i] && D.ZONES[S.zone[i]].s === s) (C.access(S, i % W, i / W | 0) ? pres : loin).push(i); return { pres, loin }; };
const hate = S => S.pop < 14 ? .4 : S.pop < 60 ? .65 : 1; // les tout premiers jours vont plus vite
/* Les pionniers montent eux-mêmes leurs premiers champs et ateliers, dès que les réserves baissent */
function defricher(S, dt) {
  const F = S.fond; F.bt = (F.bt || 0) - dt; if (F.bt > 0 || S.pop < 1) return; F.bt = .5 + Math.random() * .4; const v = C.vivres(S) - S.pop; if (v >= 14) return; const a = C.terrains(S, 'agri').pres, b = C.terrains(S, 'indus').pres, l = b.length && (v < 5 || !a.length) ? b : a;
  if (l.length) addZonedN(S, l[Math.floor(Math.random() * l.length)], 1);
}
function pionniers(S, dt) {
  const F = S.fond; if (!F.ne && !C.fonder(S) && !maisons(S)) return; F.ch -= dt; F.ar -= dt; F.faim = Math.max(0, F.faim - dt); let cap = maisons(S); const lots = []; for (let i = 0; i < N; i++) if (S.zone[i] === 1 && !S.bAt[i] && C.access(S, i % W, i / W | 0)) lots.push(i); S.free.R = lots.length > 0; S.lots = S.lots || {}; S.lots.R = lots.length;
  if (F.ch <= 0) { F.ch = (.5 + Math.random() * .4) * hate(S); if (lots.length && cap - S.pop < 10) { let b = lots[0], bs = -9; for (const i of lots) { const s = S.lv[i] - S.fPol[i] + Math.random() * .25; if (s > bs) { bs = s; b = i; } } addZonedN(S, b, 1); cap += D.ZONES[1].cap[0]; } }
  if (F.ar <= 0) { const vac = cap - S.pop; F.ar = (.45 + Math.random() * .6) * hate(S); if (vac >= 3) { if (F.nf && S.pop + 3 > C.vivres(S)) { if (!F.faim) { F.faim = 8; say(S, 'Des familles hésitent à venir : il n\'y a pas de quoi nourrir plus de monde. Ouvrez des champs ou des ateliers.', 'warn'); } } else famille(S, vac); } }
  defricher(S, dt); if (S.pop >= C.FOND) S.fond = 0;
}
/* Village déjà bâti, pour les bancs d'essai : une rue, une ruelle, une petite mairie, une place, une dizaine de maisons et des champs.
   Le plan est retourné au hasard selon la carte, pour que deux parties ne se ressemblent pas. */
const PLAN = {
  rue: [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map(a => [a, 0]).concat([[1, 1], [1, 2], [1, 3], [1, 4]]), mairie: [[-2, -2], [-1, -2], [-2, -1], [-1, -1]], place: [[0, -1]],
  C: [[0, 1], [2, 1]], R1: [[1, -1], [2, -1], [4, -1], [-2, 1], [-4, 1], [4, 1], [0, 2], [2, 2], [0, 3], [2, 3], [-4, -1]],
  A: [[-6, -1], [-6, -2], [-6, 1], [-5, 2], [-4, 2], [-3, 2], [-5, -2], [-4, -2]], I: [[6, 1]]
};
function hameau(S) {
  const T = S.T, ok = (x, z) => IN(x, z) && T.tile[I(x, z)] === 1 && T.canton[I(x, z)] === 0, P = [PLAN.rue, PLAN.mairie, PLAN.place, PLAN.C, PLAN.R1, PLAN.A, PLAN.I], pd = [9, 9, 6, 6, 4, 2, 4]; let best = -1e9, q = null, bx = 30, bz = 40;
  const tour = (v, x, z) => (a, b) => { const c = v & 1 ? -a : a, d = v & 2 ? -b : b; return v & 4 ? [x + d, z + c] : [x + c, z + d]; };
  for (let z = 28; z < 54; z++) for (let x = 16; x < 48; x++) { if (!ok(x, z)) continue; let l = -Math.hypot(x - 31, z - 41) * .8; for (let a = -9; a <= 9; a += 2) for (let b = -9; b <= 9; b += 2) if (ok(x + a, z + b)) l += .9; for (let v = 0; v < 8; v++) { const g = tour(v, x, z); let s = l + hash(v, 21, S.seed) * 4; for (let k = 0; k < P.length; k++) for (const [a, b] of P[k]) if (ok(...g(a, b))) s += pd[k]; if (s > best) { best = s; q = g; bx = x; bz = z; } } }
  S.home = [bx + .5, bz + .5]; for (const [a, b] of PLAN.rue) { const [x, z] = q(a, b); if (ok(x, z)) { S.road[I(x, z)] = 1; S.tree[I(x, z)] = 0; } }
  const m = PLAN.mairie.map(([a, b]) => q(a, b)); poser(S, 'mairie', Math.min(...m.map(c => c[0])), Math.min(...m.map(c => c[1])), 7); poser(S, 'place', ...q(...PLAN.place[0]), 4);
  // Chaque parcelle va à sa place, ou sur la case libre la plus proche si la mer ou la rivière l'occupe
  const libre = (x, z) => ok(x, z) && !S.road[I(x, z)] && !S.bAt[I(x, z)] && C.access(S, x, z);
  for (const id of ['C', 'R1', 'I', 'A']) for (const [a, b] of PLAN[id]) { let [x, z] = q(a, b); if (!libre(x, z)) { let d = 1e9, c = null; for (let X = bx - 10; X <= bx + 10; X++) for (let Z = bz - 10; Z <= bz + 10; Z++) if (libre(X, Z) && Math.hypot(X - x, Z - z) < d) { d = Math.hypot(X - x, Z - z); c = [X, Z]; } if (!c) continue; [x, z] = c; } const i = I(x, z); S.zone[i] = ZI(id); S.tree[i] = 0; addZoned(S, i, 1); }
}
/* Un bourg déjà bâti d'environ 450 habitants : écran d'accueil et bancs d'essai */
function bourg(S) {
  const T = S.T, ok = (x, z) => IN(x, z) && T.tile[I(x, z)] === 1 && T.canton[I(x, z)] === 0; let best = -1e9, bx = 30, bz = 40;
  for (let z = 30; z < 52; z++) for (let x = 18; x < 46; x++) { let s = 0; for (let a = -11; a <= 11; a++) for (let b = -8; b <= 8; b++) if (ok(x + a, z + b)) s += Math.abs(a) < 8 && Math.abs(b) < 6 ? 1.6 : 1; s -= Math.hypot(x - 31, z - 41) * 1.2; if (s > best) { best = s; bx = x; bz = z; } }
  const road = (x0, z0, x1, z1, t) => { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) if (ok(bx + x, bz + z) && !S.road[I(bx + x, bz + z)]) { S.road[I(bx + x, bz + z)] = t || 1; S.tree[I(bx + x, bz + z)] = 0; } };
  road(-10, 0, 10, 0, 2); road(-10, -5, 10, -5); road(-10, 5, 10, 5); for (const x of [-10, -5, 0, 5, 10]) road(x, -5, x, 5); road(-5, 5, -5, 9); road(5, 5, 5, 9);
  S.home = [bx + .5, bz + .5]; const put = (id, x, z) => { if (!S.count(id) && C.canPlace(S, id, bx + x, bz + z).ok) C.place(S, id, bx + x, bz + z, true); };
  poser(S, 'mairie', bx - 3, bz - 2, 8); put('place', -4, -1); put('parc', -1, -1); put('dispensaire', 1, -3); for (const [a, b] of [[-1, -4], [4, -4], [6, -4]]) put('chateaudeau', a, b); for (const [a, b] of [[-4, -7], [3, -7], [-7, -7], [8, 7], [-8, 7]]) put('eolienne', a, b);
  const free = (x, z) => ok(x, z) && !S.road[I(x, z)] && !S.bAt[I(x, z)] && !S.zone[I(x, z)] && C.access(S, x, z);
  const z = (id, x0, z0, x1, z1) => { const zi = ZI(id); for (let b = z0; b <= z1; b++) for (let a = x0; a <= x1; a++) if (free(bx + a, bz + b)) { S.zone[I(bx + a, bz + b)] = zi; S.tree[I(bx + a, bz + b)] = 0; } };
  z('C', -4, 1, 4, 1); z('B', 1, -2, 4, -1); z('R1', -9, -4, -6, -1); z('R1', -9, 1, -6, 4); z('R1', 6, -4, 9, -1); z('R1', 6, 1, 9, 4); z('R1', -4, 3, 4, 4); z('R1', -4, -4, -2, -3);
  let pop = 0; const grow1 = (i, l) => { const o = addZoned(S, i, l); return C.capOf(o); };
  for (let i = 0; i < N; i++) if (S.zone[i] && !S.bAt[i] && D.ZONES[S.zone[i]].s === 'R' && hash(i, 4, S.seed) < .86) pop += grow1(i, hash(i, 9) < .28 ? 2 : 1);
  // Emplois : assez de capital pour occuper les habitants
  for (const [id, need, near] of [['C', 16, 1], ['B', 11.5, 1], ['T', 3.4, 0], ['I', 23, 0], ['A', 14, 0]]) {
    const zi = ZI(id), l = []; let k = 0; for (let i = 0; i < N; i++) { const x = i % W, y = i / W | 0; if (!S.bAt[i] && (S.zone[i] === zi || free(x, y))) l.push([Math.hypot(x - bx, y - bz) * (near ? 1 : id === 'A' ? -.3 : -.6) + (S.zone[i] === zi ? -50 : 0) - (id === 'T' && T.sea[i] < 4 ? 20 : 0) + (id === 'I' ? (x - bx) * -.8 : id === 'A' ? (x - bx) * .8 : 0) + hash(x, y) * 2, i]); }
    l.sort((a, b) => a[0] - b[0]); for (const [, i] of l) { if (k >= need * pop) break; S.zone[i] = zi; S.tree[i] = 0; k += grow1(i, need * pop - k > 1500 && hash(i, 12) < (id === 'A' ? .7 : .4) ? 2 : 1); }
  }
}
function warm(S, sup) { // sup : village supposé, quand la carte est encore vide
  const compte = () => { S.G = C.aggregate(S); if (sup) { S.G.housing = sup.pop * 1.05; S.G.Kcap = Object.assign({}, sup.K); } }; compte(); let pop = S.G.housing * .95; S.econ = E.newState(pop, S.G.Kcap); S.econ.cash = 7000; const v = S.vitrine; if (!v) S.econ.A = [pop * .37, pop * .185, pop * .055]; // peu de diplômés dans un hameau : ils viendront avec l'école et les bureaux
  const save = S.t;
  for (let k = 0; k < 36; k++) { compte(); if (S.econ.out) S.econ.Ibac += Math.max(0, S.econ.out.bal) * (v ? 1.15 : .5); S.econ.file = 0; E.step(S.econ, S.G, S.P); const e = S.econ, n = S.pop, f = pop / n; e.J *= f; e.S *= f; e.A = e.A.map(a => a * f); e.cash = 7000; e.debt = 0; }
  S.econ.t = 0; S.econ.credit = { score: 60, defaults: [], onTime: 0, missed: 0 }; S.econ.frontier = 1; S.econ.know = 0; S.t = save; S.econ.ref = null; S.hist = []; const f = C.dif(S); S.econ.cash = S.fond ? f.cash : f.bourg[0]; S.econ.debt = S.fond ? 0 : f.bourg[1] * S.econ.gdpS * 12; S.econ.cred = f.cred; if (S.fond) Pret.init(S, f.pret); record(S); // terre vide : un petit apport et une ligne d'emprunt ; village d'essai : ses comptes d'avant
}

/* ---------- Construction ------------------------------------------------------------ */
/* Pendant la fondation, la Caisse de l'Archipel avance une part de chaque chantier (pret.js) */
C.paye = (S, cost, po) => Pret.paye(S, cost, po); C.peut = (S, cost) => Pret.peut(S, cost);
C.preteur = id => id === Pret.ID ? { n: Pret.NOM, c: Pret.C } : D.CITIES[id];
C.size = (id, r) => { const b = D.B[id]; return r % 2 ? [b.d, b.w] : [b.w, b.d]; };
C.access = (S, x, z, w, d) => { w = w || 1; d = d || 1; for (let a = -2; a < w + 2; a++) for (let b = -2; b < d + 2; b++) { const X = x + a, Z = z + b; if (IN(X, Z) && S.road[I(X, Z)]) return true; } return false; };
C.owned = (S, x, z) => IN(x, z) && S.cantons[S.T.canton[I(x, z)]].on;
C.unlocked = (S, id) => { const b = D.B[id]; return !(b.pop && S.pop < b.pop && !(S.seen && S.seen[id])); };
C.canPlace = function (S, id, x, z, rot) {
  const b = D.B[id], [w, d] = C.size(id, rot || 0); let coast = false;
  if (b.uniq && S.count(id)) return { ok: false, no: 'Déjà construit : ce bâtiment est unique.' };
  for (let a = 0; a < w; a++) for (let c = 0; c < d; c++) { const X = x + a, Z = z + c, i = I(X, Z); if (!IN(X, Z) || S.T.tile[i] !== 1) return { ok: false, no: 'Terrain non constructible.' }; if (!C.owned(S, X, Z)) return { ok: false, no: "Ce canton n'est pas encore rattaché à la cité." }; if (S.road[i]) return { ok: false, no: 'Une rue occupe la place.' }; if (S.zone[i]) return { ok: false, no: C.pris(S, X, Z) }; if (S.bAt[i] && !S.blds[S.bAt[i]].zt) return { ok: false, no: 'Un équipement occupe la place.' }; if (S.T.sea[i] <= 2) coast = true; }
  if (b.coast && !coast) return { ok: false, no: "À construire au bord de l'eau." };
  if (S.econ && !C.access(S, x, z, w, d)) return { ok: false, no: "Trop loin d'une rue (deux cases au plus)." };
  return { ok: true };
};
function rotTo(S, x, z, w, d) { // façade vers la rue la plus proche
  let best = 9, r = 0; const chk = (X, Z, k, dist) => { if (IN(X, Z) && S.road[I(X, Z)] && dist < best) { best = dist; r = k; } };
  for (let q = 1; q <= 2; q++) { for (let a = 0; a < w; a++) { chk(x + a, z + d - 1 + q, 0, q); chk(x + a, z - q, 2, q + .1); } for (let a = 0; a < d; a++) { chk(x + w - 1 + q, z + a, 1, q + .05); chk(x - q, z + a, 3, q + .15); } } return r;
}
C.place = function (S, id, x, z, free, rot) {
  const b = D.B[id], sq = b.w === b.d; let r = rot == null ? 0 : rot; const [w, d] = C.size(id, r); if (sq && rot == null) r = rotTo(S, x, z, w, d);
  for (let a = 0; a < w; a++) for (let c = 0; c < d; c++) { const i = I(x + a, z + c); if (S.bAt[i]) remove(S, S.bAt[i]); S.zone[i] = 0; S.tree[i] = 0; }
  const o = { id: S.bid++, t: id, x, z, w, d, r, s: Math.random(), b: C.now ? C.now() : -99 }; S.blds[o.id] = o; for (let a = 0; a < w; a++) for (let c = 0; c < d; c++) S.bAt[I(x + a, z + c)] = o.id;
  if (!free) { C.fields(S); C.paye(S, b.cost, 'bat'); S.econ.Ibac += b.cost; S.stats.built++; const cn = S.cantons[S.T.canton[I(x, z)]]; if (cn.ask && cn.ask.b === id && cn.rep) { cn.rep.loy = Math.min(100, cn.rep.loy + 14); say(S, cn.rep.n + ' vous remercie : la promesse faite au canton est tenue.', 'pol'); cn.ask = null; } }
  if (!free && S.dis) Dis.built(S, o); emit('built', o); return o;
};
function remove(S, id) { const o = S.blds[id]; if (!o) return; for (let a = 0; a < o.w; a++) for (let c = 0; c < o.d; c++) S.bAt[I(o.x + a, o.z + c)] = 0; delete S.blds[id]; }
C.bulldoze = function (S, x, z) {
  if (!C.owned(S, x, z)) return false; const i = I(x, z); if (S.bAt[i]) { const o = S.blds[S.bAt[i]]; if (o.t === 'mairie') { say(S, "On ne démolit pas l'hôtel de ville !", 'warn'); return false; } remove(S, o.id); S.econ.cash -= 5; if (o.zt) S.zone[i] = 0; S._fields = 1; return true; }
  if (S.road[i]) { S.road[i] = 0; S.econ.cash -= 2; return true; } if (S.zone[i]) { S.zone[i] = 0; return true; } if (S.tree[i]) { S.tree[i] = 0; return true; } return false;
};
/* Un terrain prévu pour un usage le garde. Pour en changer, on le libère d'abord avec « Démolir » : la règle vaut
   pour les zones, les rues, les équipements et les plantations, que le terrain soit bâti ou encore vide. */
C.pris = (S, x, z) => { const i = IN(x, z) ? I(x, z) : -1; return i >= 0 && S.zone[i] ? (S.bAt[i] ? 'Terrain occupé : ' : 'Terrain réservé : ') + D.ZONES[S.zone[i]].n.toLowerCase() + '. Pour en changer, libérez-le avec « Démolir ».' : null; };
C.canZone = (S, x, z, zi) => (!S.zone[I(x, z)] || S.zone[I(x, z)] === zi) && C.owned(S, x, z) && S.T.tile[I(x, z)] === 1 && !S.road[I(x, z)] && !(S.bAt[I(x, z)] && !S.blds[S.bAt[I(x, z)]].zt);
C.setZone = function (S, x, z, zi) { const i = I(x, z); if (!C.canZone(S, x, z, zi) || S.zone[i] === zi) return 0; S.zone[i] = zi; S.tree[i] = 0; C.paye(S, D.ZONES[zi].cost, 'zone'); S.stats.zoned++; S._fields = 1; return D.ZONES[zi].cost; };
C.canRoad = (S, x, z) => C.owned(S, x, z) && !S.zone[I(x, z)] && S.T.tile[I(x, z)] !== 3 && !(S.bAt[I(x, z)] && !S.blds[S.bAt[I(x, z)]].zt) && (S.T.tile[I(x, z)] !== 0 || S.T.sea !== null && bridgeable(S, x, z));
/* Plus rien à bâtir : tout ce qui touche une rue est construit, et il ne reste aucune case libre à portée */
C.sature = S => { let v = 0, n = 0; for (let i = 0; i < W * W; i++) if (S.zone[i]) { n++; if (!S.bAt[i]) v++; } if (v > n * .06) return false; // une poignée de terrains en attente ne compte pas
  for (let i = 0; i < W * W; i++) { const x = i % W, z = i / W | 0; if (!S.zone[i] && !S.bAt[i] && C.canZone(S, x, z, 1) && C.access(S, x, z)) return false; } return true; };
function bridgeable(S, x, z) { // pont : une rive à 3 cases au plus de chaque côté
  const land = (dx, dz) => { for (let k = 1; k <= 3; k++) if (IN(x + dx * k, z + dz * k) && S.T.tile[I(x + dx * k, z + dz * k)] === 1) return true; return false; }; return land(1, 0) && land(-1, 0) || land(0, 1) && land(0, -1);
}
C.roadCost = (S, x, z, t) => D.ROADS[t].cost * (S.T.tile[I(x, z)] !== 1 ? 6 : 1);
C.setRoad = function (S, x, z, t) { const i = I(x, z); if (!C.canRoad(S, x, z) || S.road[i] === t) return 0; if (S.bAt[i]) remove(S, S.bAt[i]); const c = C.roadCost(S, x, z, t); S.zone[i] = 0; S.tree[i] = 0; S.road[i] = t; C.paye(S, c, 'route'); S.econ.Ibac += c; S._fields = 1; return c; };
C.PLANTS = [{ k: 1, n: 'Chêne', cost: 4 }, { k: 3, n: 'Cerisier', cost: 7 }, { k: 4, n: 'Jacaranda', cost: 8 }, { k: 5, n: 'Mimosa', cost: 7 }, { k: 6, n: 'Sapin', cost: 4 }, { k: 20, n: 'Parterre fleuri', cost: 12 }, { k: 21, n: 'Prairie sauvage', cost: 5 }];
C.canPlant = (S, x, z) => C.owned(S, x, z) && S.T.tile[I(x, z)] === 1 && !S.road[I(x, z)] && !S.bAt[I(x, z)] && !S.zone[I(x, z)];
C.plant = function (S, x, z, k) { const i = I(x, z); if (!C.canPlant(S, x, z) || S.tree[i] === k) return 0; S.tree[i] = k; const c = C.PLANTS.concat(D.NEWPL).find(p => p.k === k).cost * (Prog.voc(S, 'villejardin') ? .5 : 1); S.econ.cash -= c; S.stats.planted++; S._fields = 1; return c; };

/* ---------- Croissance spontanée -------------------------------------------------------- */
function addZoned(S, i, l) { const q = D.ZONES[S.zone[i]], x = i % W, z = i / W | 0; if (S.bAt[i]) remove(S, S.bAt[i]); const id = S.bid++, o = { id, t: q.id, zt: q.id, zI: S.zone[i], x, z, w: 1, d: 1, r: rotTo(S, x, z, 1, 1), l, s: Math.random(), v: Math.floor(hash(x, z, id) * 60), b: C.now ? C.now() : -99 }; S.blds[id] = o; S.bAt[i] = id; S.tree[i] = 0; return o; }
C.capOf = o => o.zt ? D.ZONES[o.zI].cap[o.l - 1] : 0;
function maxLevel(S, i) { const lv = S.lv[i], c = S.cantons[S.T.canton[i]]; let m = lv > .60 ? 3 : lv > .43 ? 2 : 1; const q = D.ZONES[S.zone[i]]; if (q.id === 'A') m = lv > .3 ? 3 : 2; if (q.id === 'I') m = S.pop > 1500 ? 3 : 2; if (S.pop < 700) m = Math.min(m, 2); for (const l of c.laws) if (D.CLAWS[l].cap) m = Math.min(m, D.CLAWS[l].cap); return m; }
/* Ce qu'une demande pleine bâtit en un mois : des places de logement, ou des locaux en milliers de florins */
C.unite = (S, s) => s === 'R' ? S.pop * .045 + 20 : S.G.Kcap[s] * .05 + 420 + 900 * Math.exp(-S.pop / 500);
function grow(S, sector, d, days) {
  // accumulateur de demande → nouvelles constructions, agrandissements ou départs
  const isR = sector === 'R', unit = C.unite(S, sector), a = S.acc; a[sector] = clamp((a[sector] || 0) + d * unit / 30 * days, -unit * 1.5, unit * 2.5);
  const zi = isR ? [1, 2, 3] : [D.ZONES.findIndex(q => q && q.s === sector)]; let guard = 0, built = 0;
  const lots = [], ups = [], ab = []; for (let i = 0; i < N; i++) if (zi.includes(S.zone[i])) { const o = S.bAt[i] ? S.blds[S.bAt[i]] : null; if (!o) { if (C.access(S, i % W, i / W | 0)) lots.push(i); } else if (o.ab) ab.push(i); else if (o.l < maxLevel(S, i)) ups.push(i); }
  S.free[sector] = lots.length + ab.length + ups.length * .5 > 1; S.lots = S.lots || {}; S.lots[sector] = lots.length;
  while (a[sector] > 0 && guard++ < 12) {
    if (ab.length) { const i = ab.pop(), o = S.blds[S.bAt[i]]; if (C.capOf(o) > a[sector] * 1.6 && a[sector] < unit) break; o.ab = 0; a[sector] -= C.capOf(o); emit('dirty'); continue; }
    const up = ups.length && (!lots.length || Math.random() < .42); const L = up ? ups : lots; if (!L.length) break; let best = -1, bs = -1e9;
    for (let k = 0; k < Math.min(14, L.length); k++) { const j = Math.floor(Math.random() * L.length), i = L[j]; const s = (sector === 'indus' || sector === 'agri' ? -.3 : 1) * S.lv[i] - (isR ? S.fPol[i] * 1.2 : 0) + Math.random() * .35; if (s > bs) { bs = s; best = j; } }
    const i = L.splice(best, 1)[0], q = D.ZONES[S.zone[i]], o = up ? S.blds[S.bAt[i]] : null; const l = up ? o.l + 1 : (maxLevel(S, i) > 1 && Math.random() < .3 ? 2 : 1); const add = q.cap[l - 1] - (up ? q.cap[o.l - 1] : 0);
    if (add > a[sector] + unit * .35) { if (up) continue; if (l > 1 && q.cap[0] <= a[sector] + unit * .35) { addZonedN(S, i, 1); a[sector] -= q.cap[0]; built += q.cap[0]; continue; } break; }
    if (up) { o.l = l; o.b = C.now ? C.now() : -99; } else addZonedN(S, i, l); a[sector] -= add; built += add; emit('dirty');
  }
  while (d < -.45 && a[sector] < -unit * 1.3 && guard++ < 3) { let w = null; for (let k = 0; k < 20; k++) { const ks = S._ids || (S._ids = Object.keys(S.blds)); const o = S.blds[pick(ks)]; if (o && o.zt && zi.includes(o.zI) && !o.ab && (!w || S.lv[I(o.x, o.z)] < S.lv[I(w.x, w.z)])) w = o; } if (!w) break; w.ab = 1; a[sector] += C.capOf(w) + unit; emit('dirty'); }
  if (isR && built) S.econ.Hinv = (S.econ.Hinv || 0) + built * E.PRM.Hcost;
}
function addZonedN(S, i, l) { S._ids = null; S._fields = 1; const o = addZoned(S, i, l), p = Pret.vendre(S, o); emit('built', o); if (p) emit('terrain', p, o); return o; }

/* ---------- Champs spatiaux ----------------------------------------------------------------- */
function splat(f, cx, cz, r, k, sat) { const R = Math.ceil(r); for (let z = Math.max(0, Math.floor(cz - R)); z <= Math.min(W - 1, cz + R); z++) for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(W - 1, cx + R); x++) { const d = Math.hypot(x + .5 - cx, z + .5 - cz) / r; if (d >= 1) continue; const v = k * (1 - d * d); const i = I(x, z); f[i] = sat ? 1 - (1 - f[i]) * (1 - v) : f[i] + v; } }
C.fields = function (S) {
  const { T } = S, P = S.P; S.fPol.fill(0); S.fAm.fill(0); for (const k in S.cov) S.cov[k].fill(0); const abat = S.econ && S.econ.out ? S.econ.out.abat : .3; let jobs = 0, jx = 0, jz = 0, roadCap = 0, fl = 0; const jc = new Float32Array(64);
  for (const k in S.blds) { const o = S.blds[k], cx = o.x + o.w / 2, cz = o.z + o.d / 2; if (o.zt) { if (o.ab) { splat(S.fAm, cx, cz, 2.5, -.12); continue; } const K = C.capOf(o); if (o.zt === 'I') splat(S.fPol, cx, cz, 5.5, (.16 + .13 * o.l) * (1 - abat)); if (o.zt === 'A') splat(S.fAm, cx, cz, 3, .03); if (o.zt[0] !== 'R') { const j = K / 95; jobs += j; jx += j * cx; jz += j * cz; jc[(cz >> 3) * 8 + (cx >> 3)] += j; } if (o.zt === 'C') splat(S.fAm, cx, cz, 4, .03 * o.l); }
    else { const b = D.B[o.t]; if (b.svc) splat(S.cov[b.svc], cx, cz, b.r, b.k, true); if (b.am) splat(S.fAm, cx, cz, 6, b.am); if (b.pol) splat(S.fPol, cx, cz, 9, b.pol * (1 - .5 * abat)); if (b.jobs) { const j = b.jobs[0] + b.jobs[1] + b.jobs[2]; jc[(cz >> 3) * 8 + (cx >> 3)] += j; } } }
  let trees = 0; for (let i = 0; i < N; i++) { const t = S.tree[i], x = i % W, z = i / W | 0; if (t && S.cantons[T.canton[i]].on) { if (t >= 20) { fl++; splat(S.fAm, x + .5, z + .5, 3, .07); } else { trees++; splat(S.fAm, x + .5, z + .5, 2.5, .022); splat(S.fPol, x + .5, z + .5, 2, -.012); } } if (S.road[i]) { const r = D.ROADS[S.road[i]]; roadCap += r.cap; if (r.am) splat(S.fAm, x + .5, z + .5, 2.5, r.am * .22); if (r.cap > .5) splat(S.fPol, x + .5, z + .5, 1.6, .012); } }
  S.cantons.forEach((c, k) => { let a = 0, p = 0; for (const l of c.laws) { a += D.CLAWS[l].am || 0; p += D.CLAWS[l].po || 0; } if (a || p) for (let i = 0; i < N; i++) if (T.canton[i] === k) { S.fAm[i] += a; S.fPol[i] += p; } });
  // Accessibilité à l'emploi (Hansen, 1959), sur une grille grossière
  S.jobs = jobs; S.jc = jc; S.trees = trees; S.fl = fl; S.roadCap = roadCap; const acc = new Float32Array(64); let am = 1e-6; for (let a = 0; a < 64; a++) { let s = 0; for (let b = 0; b < 64; b++) if (jc[b]) s += jc[b] * Math.exp(-Math.hypot((a & 7) - (b & 7), (a >> 3) - (b >> 3)) * 8 / 9); acc[a] = s; am = Math.max(am, s); } S.acc8 = acc;
  for (let i = 0; i < N; i++) { const x = i % W, z = i / W | 0; S.fPol[i] = clamp(S.fPol[i], 0, 1); S.fAm[i] = clamp(S.fAm[i], -.6, 1.2); const c = acc[(z >> 3) * 8 + (x >> 3)] / am, sea = T.sea[i] <= 3 ? .10 : 0; const sv = (S.cov.edu[i] + S.cov.sante[i] + S.cov.secu[i] + S.cov.culture[i] + S.cov.transport[i] + S.cov.vert[i]) / 6;
    S.lv[i] = clamp(.17 + .20 * c + .36 * Math.min(1, S.fAm[i]) + .34 * sv + sea - .45 * S.fPol[i] + .10 * clamp(Math.log((S.pop || 400) / 800) / 3, -.3, 1), 0, 1); }
};

/* Un service de proximité ajuste son personnel à la population desservie : une école de hameau n'a qu'une classe */
C.petit = b => !!b.svc && b.w * b.d <= 2 && b.cap <= 3000;
C.effectif = (b, pop, cap) => b.uniq && b.cat === 'x' ? .4 + .6 * Math.min(1, pop / 450) : C.petit(b) ? .3 + .7 * Math.pow(Math.min(1, pop / Math.max(1, cap || b.cap)), .7) : 1;
/* ---------- Agrégation vers le moteur économique ------------------------------------------------ */
C.aggregate = function (S) {
  const pop = Math.max(S.pop, 1) || 1, P = S.P, G = { Kcap: { agri: 0, indus: 0, commerce: 0, bureaux: 0, tourisme: 0 }, housing: 0, tilesRes: 0, univ: 0, dirty: 0, attract: 4, mod: {}, svc: {}, cov: {} };
  const covS = {}, capS = {}, CAT = { edu: 'edu', sante: 'sante', vert: 'culture', cult: 'culture', trans: 'autre', res: 'autre', x: 'autre', proj: 'autre' }; let en = 260, wa = 200, acc = .72, am = 0, wt = 0, clean = 0, creche = 0, sen = 0; const dist = [0, 0];
  const cp = {}; for (const k in S.blds) { const b = D.B[S.blds[k].t]; if (b && C.petit(b)) cp[b.svc] = (cp[b.svc] || 0) + b.cap; }
  const add = (k, v) => G.mod[k] = (G.mod[k] || 0) + v; for (const k of ['edu', 'sante', 'secu', 'culture', 'autre']) G.svc[k] = { jobs: [0, 0, 0], op: 0 };
  for (const k in S.blds) { const o = S.blds[k]; if (o.zt) { if (o.ab) continue; const c = C.capOf(o), i = I(o.x, o.z); if (o.zt[0] === 'R') { G.housing += c; G.tilesRes++; wt += c; am += c * S.fAm[i] - c * S.fPol[i] * .8; for (const s in S.cov) covS[s] = (covS[s] || 0) + c * S.cov[s][i]; const a = (o.z >> 3) * 8 + (o.x >> 3); let num = 0, den = 1e-6; for (let b = 0; b < 64; b++) if (S.jc && S.jc[b]) { const dd = Math.hypot((a & 7) - (b & 7), (a >> 3) - (b >> 3)) * 8, w = S.jc[b] * Math.exp(-dd / 9); num += w * dd; den += w; } dist[0] += c * num / den; dist[1] += c; } else G.Kcap[D.ZONES[o.zI].s] += c; }
    else { const b = D.B[o.t], cat = b.svc === 'secu' ? 'secu' : CAT[b.cat], f = P[{ edu: 'fEdu', sante: 'fSante', secu: 'fSecu', culture: 'fCulture', autre: 'fEntretien' }[cat]]; const sv = G.svc[cat], ef = C.effectif(b, pop, cp[b.svc]); for (let q = 0; q < 3; q++) sv.jobs[q] += b.jobs[q] * ef; sv.op += b.op * ef; if (b.svc) capS[b.svc] = (capS[b.svc] || 0) + b.cap * (b.svc === 'transport' ? 1 : .6 + .4 * f); if (b.en) en += b.en; if (b.wa) wa += b.wa; if (b.dirty) G.dirty += b.dirty; if (b.clean) clean += b.clean; if (b.univ) G.univ += b.univ; if (b.att) G.attract += b.att * Math.pow(P.fCulture, .4); if (b.acc) acc += b.acc; if (b.know) add('know', b.know); if (b.creche) creche += b.cap; if (b.sen) sen += b.cap; if (b.mods) for (const m in b.mods) add(m, b.mods[m]); } }
  const ld = k => S.laws.includes(k); let transLaw = 0, enL = 1; for (const l of S.laws) { const q = D.LAWS[l]; for (const m in q.m) add(m, q.m[m]); add('cost', q.cost || 0); if (q.trans) transLaw += q.trans; if (q.energy) enL += q.energy; }
  for (const t of S.tmods) for (const m in t.m) add(m, t.m[m]);
  const tot = Math.max(1, S.cantons.filter(c => c.on).reduce((a, c) => a + c.pop, 0)); for (const c of S.cantons) if (c.on) for (const l of c.laws) { const q = D.CLAWS[l], w = c.pop / tot; if (q.m) for (const m in q.m) add(m, q.m[m] * w); if (q.att) G.attract += q.att * (.4 + w); if (q.cost) add('cost', q.cost * w); if (q.sat) add('sat', q.sat * w); if (q.crime) add('crime', q.crime * w); }
  if (S.pol.on && S.pol.dec) { add('sat', S.pol.dec * 1.2); add('cost', S.pol.dec * 4); }
  const F = { edu: 'fEdu', sante: 'fSante', secu: 'fSecu', culture: 'fCulture' };
  for (const s of ['edu', 'sante', 'secu', 'culture', 'vert', 'transport']) { const field = (covS[s] || 0) / Math.max(wt, 1), cr = Math.min(1, (capS[s] || 0) / pop); G.cov[s] = clamp(field * Math.pow(cr, .75) * Math.pow(F[s] ? P[F[s]] : 1, .5), 0, 1.15); }
  G.cov.vert = clamp(G.cov.vert + Math.min(.35, (S.trees * .8 + S.fl * 2) / (pop * .12 + 60)), 0, 1.1); G.cov.transport = clamp(G.cov.transport + .08 + transLaw, 0, 1.1); if (creche) add('part', .02 * Math.min(1, creche / (pop * .5))); if (sen) add('sat3', 7 * Math.min(1, sen / (pop * .22)));
  const eg = (S.econ && S.econ.out ? S.econ.out.L : pop * .4) * .35; en *= 1 - (G.mod.enV || 0); wa *= 1 - (G.mod.waV || 0); G.energy = en / ((pop + eg) * enL); G.water = wa / pop; G.enS = en; G.enD = (pop + eg) * enL; G.waS = wa; G.waD = pop;
  G.dirty = Math.max(0, G.dirty * (en > 0 ? Math.min(1, 1.15 / Math.max(.3, G.energy)) : 1) - clean * .6);
  const beach = 6; G.attract += beach + Math.min(26, S.fl * .22 + (S.trees || 0) * .025); G.amenity = clamp((wt ? am / wt : .2) * .75, -.5, .8); G.access = acc; const cong = clamp(Mec.traffic(S, pop, pop / Math.max(60, S.roadCap * 34)) - .55, 0, 1) * .55; Mec.mods(S, G, add); Prog.mods(S, G, add); Agd.mods(S, G, add); S.cong = cong; G.commute = clamp((dist[1] ? dist[0] / dist[1] / 34 : .15) * (1 - .45 * G.cov.transport) + cong * (1 - .4 * G.cov.transport) - .05 * (G.mod.velo || 0), 0, .9);
  // Entretien des rues et renouvellement du patrimoine public (4,5 % de sa valeur par an : ordre de grandeur du FMI pour les pays riches)
  let roads = 0, patr = 0; for (let i = 0; i < N; i++) if (S.road[i]) { roads += D.ROADS[S.road[i]].up; patr += D.ROADS[S.road[i]].c0 || D.ROADS[S.road[i]].cost; } for (const k in S.blds) { const b = D.B[S.blds[k].t]; if (b) patr += b.c0 || b.cost; } const px = S.px || 1; G.px = px; G.patr = patr * px; G.roads = (roads + patr * .045 / 12) * px; G.trees = (S.trees || 0) + S.fl * .5;
  const j = [0, 0, 0]; let op = 0; for (const k in G.svc) { const f = P[{ edu: 'fEdu', sante: 'fSante', secu: 'fSecu', culture: 'fCulture', autre: 'fEntretien' }[k]]; for (let q = 0; q < 3; q++) j[q] += G.svc[k].jobs[q] * f; op += G.svc[k].op * f; } G.pubJobs = j.map(x => x + pop * .004); op *= px; G.opFix = op; G.opGdp = .045 * clamp((pop - 800) / 4000, 0, 1); G.pubOp = op + pop * .035 * px + (S.econ && S.econ.gdpS ? S.econ.gdpS * G.opGdp : 0); G.free = Object.assign({ R: 1, agri: 1, indus: 1, commerce: 1, bureaux: 1, tourisme: 1 }, S.free); G.P0 = Object.assign({}, P); G.dot = C.dif(S).dot; return G;
};

/* ---------- Temps qui passe ------------------------------------------------------------------------ */
C.advance = function (S, days) { // days : fraction de jour (30 jours par mois). Le jour J commence quand S.day atteint J − 1
  if (S.fond) { if (S.stats.zoned) C.fonder(S); if (C.attend(S)) return false; for (let d = days; d > 0 && S.fond; d -= .25) pionniers(S, Math.min(d, .25)); if (S.fond) { quests(S); Prog.palDay(S); } }
  let d0 = Math.floor(S.day), over = false; S.day += days; const n = Math.floor(S.day) - d0;
  for (let k = 1; k <= n; k++) { if (d0 + k >= 30) { S.day -= 30; d0 -= 30; month(S); over = true; } daily(S, d0 + k + 1); }
  Agd.tick(S); return over;
};
/* Un jour : l'économie avance d'un trentième de mois, les chantiers aussi. Les rendez-vous
   mensuels sont répartis dans le mois pour que chaque semaine apporte quelque chose. */
function daily(S, d) {
  if (S.pop < 1) return; Soc.day(S, d); Mec.day(S, d); Prog.day(S, d); Agd.day(S, d); Dis.day(S, d); {
    if (S._fields || d % 10 === 0) { C.fields(S); S._fields = 0; }
    S.G = C.aggregate(S); if (S.fond) outiller(S); const e = S.econ, prev = e.out, du = Pret.avant(S), o = E.day(e, S.G, S.P, { eps: S.eps || 0 }); Pret.jour(S, du, o); const dm = e.demand;
    // Tant que commerces, hôtels ou bureaux n'ont pas de place au village, ceux qui veulent entreprendre se rabattent sur les ateliers et les champs
    const clos = ['commerce', 'bureaux', 'tourisme'].reduce((a, s) => a + (Prog.open(S, 'dem', s) ? 0 : Math.max(0, dm[s] || 0)), 0) * C.REPORT;
    if (S.fond) { const v = C.vivres(S) - S.pop; dm.R = S.G.housing - S.pop < 10 ? 1 : .3; dm.agri = v < 20 ? 1 : Math.min(dm.agri, .15); dm.indus = v < 12 ? .8 : Math.min(dm.indus, .3); } // les pionniers bâtissent eux-mêmes leurs maisons
    for (const s of ['R', 'agri', 'indus', 'commerce', 'bureaux', 'tourisme']) { const d0 = dm[s] || 0, d1 = clos && (s === 'agri' || s === 'indus') && d0 > -.3 ? Math.min(1.6, d0 + clos) : d0; (S.eff = S.eff || {})[s] = d1; if (!(S.fond && s === 'R')) grow(S, s, d1, 1); }
    if (o.repaid) for (const id of o.repaid) say(S, 'Prêt de ' + C.preteur(id).n + ' entièrement remboursé. Votre réputation en profite.', 'eco');
    if (o.forced && !(prev && prev.forced) && !(S.fcd > S.t) && !(Pret.pret(S) && Pret.pret(S).pause > 0)) { S.fcd = S.t + 3; say(S, "Trésorerie à sec : emprunt d'urgence sur le marché.", 'warn'); } if (o.arrears && !(prev && prev.arrears)) say(S, 'Plus de crédit et plus de trésorerie : salaires et pensions sont versés en retard.', 'warn');
  }
  if (d === 6) events(S); if (d === 11) { cantonStats(S); politics(S); } if (d === 16) diplomacy(S); if (d === 21) Riv.month(S); if (d === 23) Nego.month(S); quests(S); if (d === 25) advice(S);
  courrier(S); emit('day', S, d);
}
/* Dossiers du maire et fiches « Comprendre » : au plus un à la fois, sans arrêter le jeu */
C.pace = 1; C.REPORT = .8;
function courrier(S) {
  if (!Prog.open(S, 'fn', 'mail')) return; const T = S.t * 30 + Math.floor(S.day), o = S.econ.out; S.lex = S.lex || {}; if (S.mail && T > S.mail.until) { S.mail = null; S.mailT = T + 3; } if (S.mail || T < (S.mailT || 0) || !o) return;
  if (S.t > 2 && T >= (S.lexT || 0)) { const l = D.LEX.find(x => !S.lex[x.id] && x.c(S, o)); if (l) { S.lex[l.id] = 1; S.lexT = T + 24; S.mail = { k: 'lex', id: l.id, until: T + 10 * Math.max(1, C.pace) }; return; } }
  if (S.agd.dos.filter(x => x.q.k === 'mail').length < 2 && Math.random() < .15 / Math.pow(Math.max(1, C.pace), .8)) { S.mailL = S.mailL || []; const l = D.MAIL.filter(x => !S.mailL.includes(x.id) && (!x.c || x.c(S, o))); if (!l.length) return; const m = pick(l); S.mailL.push(m.id); if (S.mailL.length > 10) S.mailL.shift(); S.mailT = T + 3; Agd.put(S, { k: 'mail', id: m.id }, 7 + 3 * C.pace); }
}
C.receivership = function (S) {
  const e = S.econ, g = e.gdpS * 12; if (e.debt > .4 * g) E.defaultOn(e, 'marche', clamp(1 - .45 * g / e.debt, .3, .85)); if (e.cash < 0) { e.debt += -e.cash; e.cash = 0; } e.cash += g * .04; e.debt += g * .04;
  const P = S.P; P.tva = Math.min(.3, P.tva + .03); P.ir = Math.min(.5, P.ir + .03); P.ubi = 0; P.retr = Math.min(P.retr, .5); P.rsa = Math.min(P.rsa, .35); P.chom = Math.min(P.chom, .55); for (const k of ['fEdu', 'fSante', 'fSecu', 'fCulture', 'fEntretien']) P[k] = Math.min(P[k], .8); P.subv = 0; P.rd = Math.min(P.rd, .05);
  e.sat = e.sat.map(x => Math.max(2, x - 12)); S.G = C.aggregate(S); say(S, 'Mise sous tutelle : Métropolia restructure la dette et impose un plan de rigueur.', 'warn');
};
C.snap = function (S) { const o = S.econ.out; return { t: S.t + Math.floor(S.day) / 30, pop: o.pop, gdp: o.gdpA, pc: o.gdppc, u: o.u, infl: o.infl, gini: o.gini, pov: o.pov, debt: o.debtR, bal: o.balR, sat: o.satAvg, poll: o.poll, x: o.X, m: o.M, R: o.R, w: o.wMean, night: o.nights, rate: o.rate, C: o.C, I: o.I, Gc: o.Gc, cash: S.econ.cash, rk: S.rank }; };
function record(S) { if (!S.econ.out) return; const r = C.snap(S); r.t = S.t; S.hist.push(r); if (S.hist.length > 720) S.hist.splice(0, 12); }
function month(S) {
  S.t++; S._ids = null; for (const t of S.tmods) t.left--; S.tmods = S.tmods.filter(t => t.left > 0);
  S.eps = (Math.random() + Math.random() + Math.random() - 1.5) * .012 * C.dif(S).vol; E.monthEnd(S.econ); S._fields = 1; const o = S.econ.out; record(S);
  if (S.laws.includes('regle') && o.balS < -.03) S.econ.sat = S.econ.sat.map(x => x - .5);
  // Insolvabilité : Métropolia prend la main sur les comptes
  if ((o.debtR > 2.4 && !(Pret.of(S) && Pret.of(S).ouv) || (o.arrears || 0) > 5 * o.T) && !(S.tut > S.t)) { S.tut = S.t + 60; C.receivership(S); S.queue.push({ k: 'tutelle' }); emit('popup'); }
  Pret.mois(S); C.pxMonth(S); Soc.month(S); Mec.month(S); Prog.month(S); Agd.month(S); Frq.month(S); emit('month', S, o);
}
function say(S, txt, k) { S.log.unshift({ t: S.t, txt, k: k || 'info' }); if (S.log.length > 80) S.log.pop(); emit('say', txt, k); }
C.say = say;
function advice(S) {
  const ouv = (k, id) => Prog.open(S, k, id);
  const o = S.econ.out, G = S.G, w = (k, t) => { S.warn = S.warn || {}; if ((S.warn[k] || -99) < S.t - 14) { S.warn[k] = S.t; say(S, t, 'warn'); } }; const d = S.econ.demand;
  if (!ouv('cat', 'res')) { /* le puits et la vieille ligne suffisent encore */ } else if (G.energy < 1) w('en', "L'électricité manque : ajoutez une éolienne ou un champ solaire."); else if (G.energy < 1.08) w('en2', "Le réseau électrique approche de la saturation."); if (ouv('cat', 'res') && G.water < 1) w('wa', "L'eau manque : construisez un château d'eau.");
  if (d.R > .35 && !S.free.R) w('R', 'Des familles cherchent un logement, mais aucun terrain résidentiel n\'est disponible.'); for (const s of E.SECT) if (d[s] > .4 && !S.free[s] && ouv('dem', s)) w(s, 'Demande de locaux : ' + E.SECT_NAME[s].toLowerCase() + '. Tracez de nouvelles zones.');
  if (ouv('cat', 'edu') && G.cov.edu < .22) w('edu', "Les écoles manquent : la productivité de demain en dépend."); if (ouv('cat', 'sante') && G.cov.sante < .2) w('sante', "L'accès aux soins est insuffisant."); if (ouv('cat', 'trans') && S.cong > .2) w('cong', 'La circulation sature. Avenues, tramways ou plan vélo peuvent aider.'); if (ouv('hud', 'u') && o.u > .12) w('u', 'Le chômage dépasse 12 %. Régime dominant : ' + ({ keynesien: 'demande insuffisante', classique: 'coût du travail ou capital insuffisant', contenu: 'pénurie de main-d\'œuvre' })[o.regime] + '.');
}
function quests(S) { const q = D.QUESTS[S.quest]; if (q && q.g(S) >= q.t) { S.quest++; S.econ.cash += q.r; say(S, 'Objectif atteint : ' + q.n + '. Récompense : ' + C.fmt(q.r) + '.', 'quest'); emit('quest', q); } }

/* ---------- Cantons -------------------------------------------------------------------------------------- */
function cantonStats(S) {
  const cap = S.cantons.map(() => 0), hi = S.cantons.map(() => 0), po = S.cantons.map(() => 0), am = S.cantons.map(() => 0), sv = S.cantons.map(() => ({ edu: 0, sante: 0, secu: 0, culture: 0, vert: 0, transport: 0 })); let tot = 0;
  for (const k in S.blds) { const b = S.blds[k]; if (!b.zt || b.zt[0] !== 'R' || b.ab) continue; const i = I(b.x, b.z), c = S.T.canton[i], q = C.capOf(b); cap[c] += q; tot += q; hi[c] += q * S.lv[i]; po[c] += q * S.fPol[i]; am[c] += q * S.fAm[i]; for (const s in S.cov) sv[c][s] += q * S.cov[s][i]; }
  const o = S.econ.out; S.cantons.forEach((c, k) => { const n = cap[k] || 1; c.pop = tot ? S.pop * cap[k] / tot : 0; c.lv = hi[k] / n; c.poll = po[k] / n; c.am = am[k] / n; c.cov = {}; for (const s in sv[k]) c.cov[s] = sv[k][s] / n;
    const h = clamp((c.lv - .25) / .5, 0, 1); const m = [o.pers[0] * (1.5 - h), o.pers[1], o.pers[2] * (.3 + 1.4 * h), o.pers[3]], s = m.reduce((a, b) => a + b, 0) || 1; c.mix = m.map(x => x / s);
    let v = 0; c.mix.forEach((x, g) => v += x * S.econ.sat[g]); v += 14 * (c.am - .08) - 22 * (c.poll - .08) + 12 * ((c.cov.edu + c.cov.sante + c.cov.secu) / 3 - .42); for (const l of c.laws) v += D.CLAWS[l].sat || 0; c.sat += (clamp(v, 2, 98) - c.sat) * .25; });
}
C.annexReq = S => D.ANNEX[S.cantons.filter(c => c.on).length - 1] || { pop: 1e9, cost: 1e9 };
C.annex = function (S, k) { const r = annex0(S, k); if (r) Dis.invite(S, 'annexion', { canton: k }); return r; };
function annex0(S, k) { const q = D.CANTONS[k], c = S.cantons[k], a = C.annexReq(S); if (c.on || S.pop < a.pop || S.econ.cash < a.cost || !C.neighbors(S, k)) return false; S.econ.cash -= a.cost; c.on = true; if (S.pol.on) elect(S, k); say(S, 'Le canton « ' + q.n + ' » rejoint la cité !', 'pol'); emit('dirty', true); return true; };
C.neighbors = (S, k) => { for (let i = 0; i < N; i++) if (S.T.canton[i] === k && S.T.tile[i]) { const x = i % W, z = i / W | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [3, 0], [0, 3], [-3, 0], [0, -3]]) if (IN(x + a, z + b)) { const j = I(x + a, z + b); if (S.T.canton[j] !== k && S.cantons[S.T.canton[j]].on && S.T.tile[j]) return true; } } return false; };

/* Vote probabiliste (Lindbeck & Weibull, 1987) : composition sociale, conjoncture, idées */
C.polls = function (S, c) {
  const o = S.econ.out, m = c && c.mix || [.4, .3, .15, .15], P = S.P, dv = S.pol.votes; const u = o.u, poll = c ? c.poll * 100 : o.poll;
  const s = { coquelicot: .9 * m[0] + .5 * m[1] + 4 * (u - .07) + 4 * (o.gini - .27), bleuet: 1.3 * m[2] + .9 * m[3] + 1.5 * (o.taxR - .33) + 1.2 * Math.max(0, o.debtR - .5), tournesol: .8 * m[1] + .9 * m[2] + .012 * (o.satAvg - 50), canopee: .7 * m[2] + .5 * m[1] + .010 * (poll - 15), chardon: .75 * m[0] + .8 * m[3] + 3 * (u - .07) + .15 * (P.immig - 1) + .008 * (45 - o.satAvg) };
  let t = 0; const r = {}; for (const k in s) { r[k] = Math.exp(2.6 * (s[k] + (dv[k] || 0) * .02)); t += r[k]; } for (const k in r) r[k] /= t; return r;
};
function elect(S, k) {
  const c = S.cantons[k], p = C.polls(S, c); let best = null, bs = -1; for (const id in p) { const s = p[id] * (.65 + .7 * Math.random()) * (c.rep && c.rep.p === id ? 1.18 : 1); if (s > bs) { bs = s; best = id; } }
  if (c.rep && c.rep.p === best && Math.random() < .75) { c.rep.terms++; return c.rep; }
  const tr = pick(D.TRAITS); c.rep = { n: pick(D.FIRST) + ' ' + pick(D.LAST), p: best, tr: tr.id, loy: clamp(48 + (tr.loy || 0) + (Math.random() - .5) * 14 + (S.econ.out.satAvg - 50) * .3, 5, 95), seed: Math.floor(Math.random() * 1e6), terms: 1, deal: 0 }; c.ask = null; return c.rep;
}
const partyOf = r => D.PARTIES[r.p], traitOf = r => D.TRAITS.find(t => t.id === r.tr);
/* Intentions de vote : v = vecteur idéologique, x = {cost, impact:[par groupe], target:canton} */
C.whip = function (S, v, x) {
  x = x || {}; const pop = S.econ.out.satAvg; return S.cantons.map((c, k) => { if (!c.on || !c.rep) return null; const p = partyOf(c.rep), t = traitOf(c.rep);
    const ideo = 1.25 * (v.e || 0) * p.e + 1.0 * (v.g || 0) * p.g + 1.0 * (v.o || 0) * p.o; let loc = 0; if (x.impact) c.mix.forEach((m, g) => loc += m * clamp(x.impact[g] / 6, -1.5, 1.5)); if (x.cost) loc -= x.cost * .018 * (1 + (t.cost || 0) * 3);
    const parts = { 'Idées': ideo * (t.ideo || 1), 'Intérêt du canton': loc * (t.local || 1), 'Loyauté': (c.rep.loy - 50) / 55, 'Votre popularité': (pop - 48) / 90, 'Pression de la rue': -Math.min(.45, (S.soc.street || 0) * 18) * ((v.e || 0) > .15 ? 1 : .3), 'Accord conclu': c.rep.deal > 0 ? .9 + (t.deal || 0) : 0 }; let s = 0; for (const q in parts) s += parts[q]; return { k, c, p: 1 / (1 + Math.exp(-3 * s)), parts }; }).filter(Boolean);
};
C.vote = function (S, v, x) { const w = C.whip(S, v, x), r = w.map(q => ({ k: q.k, n: q.c.rep.n, p: q.c.rep.p, seed: q.c.rep.seed, yes: Math.random() < q.p })); const y = r.filter(q => q.yes).length; for (const q of w) if (q.c.rep.deal > 0) q.c.rep.deal--; return { list: r, yes: y, no: r.length - y, pass: y * 2 >= r.length }; }; // voix prépondérante de la mairie
C.bargain = function (S, k) { const c = S.cantons[k]; const cost = Math.round(120 + S.econ.gdpS * .012 * (1.4 - c.rep.loy / 100)); if (S.econ.cash < cost || c.rep.deal > 0) return false; S.econ.cash -= cost; S.econ.Ibac += cost; c.rep.deal = 2; c.rep.loy = Math.min(100, c.rep.loy + 3); return cost; };
C.bargainCost = (S, k) => Math.round(120 + S.econ.gdpS * .012 * (1.4 - S.cantons[k].rep.loy / 100));

/* Réforme budgétaire → vecteur idéologique */
C.reformVector = function (a, b) {
  const v = { e: 0, g: 0, o: 0 }; const n = k => (b[k] - a[k]) / (E.POLICY[k].max - E.POLICY[k].min); let mag = 0;
  const W2 = { ir: -1.1, prog: -1, cot: -.6, is: -1.2, tva: -.2, fonc: -.5, ifi: -1, rsa: -1, chom: -.9, retr: -.5, soins: -.8, age: .9, famille: -.4, apl: -.5, ubi: -1.4, smic: -1, heures: .8, epl: -.9, loyers: -1, hlm: -.8, audit: -.35, meubles: -.35, apport: -.1, peage: -.1, licences: -.3, constr: -.2, fEdu: -.4, fSante: -.4, fSecu: .3, fCulture: -.2, fEntretien: -.1, rd: .2, subv: -.1 };
  for (const k in W2) { v.e += W2[k] * n(k) * 1.6; mag += Math.abs(n(k)); } v.g = 1.6 * (n('carbone') + n('env')) + .3 * n('constr') + 1.1 * n('peage'); v.o = -2 * n('douane') + .7 * (b.immig - a.immig); mag += Math.abs(n('carbone')) + Math.abs(n('env')) + Math.abs(n('douane')) + Math.abs(b.immig - a.immig) * .4;
  for (const k in v) v[k] = clamp(v[k], -1.2, 1.2); v.mag = mag; return v;
};
C.applyPolicy = function (S, P) { Soc.reform(S, S.P, P); Prog.reform(S, S.P, P); S.P = Object.assign({}, P); S.stats.reforms++; C.fields(S); S.G = C.aggregate(S); emit('dirty'); };
C.passLaw = function (S, id) { S.laws.push(id); const q = D.LAWS[id]; if (q.rel) for (const j of S.econ.partners) j.rel = clamp(j.rel + q.rel * 60, 0, 100); C.fields(S); S.G = C.aggregate(S); emit('dirty'); };
C.repeal = function (S, id) { S.laws = S.laws.filter(x => x !== id); S.G = C.aggregate(S); };
C.force = function (S, res) { Soc.forced(S); Mec.trust(S, -6, 'Passage en force'); S.pol.force = S.t + 12; S.econ.sat = S.econ.sat.map(x => x - 6); for (const r of res) if (!r.yes) S.cantons[r.k].rep.loy = Math.max(0, S.cantons[r.k].rep.loy - 14); else S.cantons[r.k].rep.loy = Math.max(0, S.cantons[r.k].rep.loy - 3); say(S, 'Passage en force : le texte est adopté sans vote. La rue gronde.', 'pol'); };

function politics(S) {
  const p = S.pol, on = S.cantons.filter(c => c.on); for (const k in p.votes) p.votes[k] *= .97;
  if (!p.on) { if (S.prog.age >= 3 && on.length >= 2) { p.on = true; p.next = S.t + 48; p.mid = S.t + 24; S.cantons.forEach((c, k) => { if (c.on) elect(S, k); }); S.queue.push({ k: 'charte' }); emit('popup'); } return; }
  S.cantons.forEach((c, k) => { if (!c.on) return; if (!c.rep) elect(S, k); const r = c.rep; r.loy = clamp(r.loy + ((c.sat - 50) * .02) + (S.pol.dec - .8) * .12 + (50 - r.loy) * .008, 0, 100);
    if (c.ask && S.t > c.ask.until) { r.loy = Math.max(0, r.loy - 10); say(S, r.n + ' attendait toujours : ' + D.B[c.ask.b].n.toLowerCase() + ' à ' + D.CANTONS[k].n + '. La confiance s\'effrite.', 'pol'); c.ask = null; }
    if (!c.ask && c.pop > 120 && Math.random() < .05) { const need = [['edu', 'ecole'], ['sante', 'dispensaire'], ['secu', 'police'], ['vert', 'parc'], ['culture', 'biblio'], ['transport', 'tram']].map(q => [c.cov[q[0]], q[1]]).sort((a, b) => a[0] - b[0])[0]; if (need[0] < .55) { c.ask = { b: need[1], until: S.t + 18 }; say(S, r.n + ' (' + D.CANTONS[k].n + ') réclame : ' + D.B[need[1]].n.toLowerCase() + '.', 'pol'); } }
    if (S.t - c.last > 9 && c.laws.length < 4 && c.pop > 60 && Math.random() < .10) { const pr = D.PARTIES[r.p]; let best = null, bs = -9; for (const id in D.CLAWS) { if (c.laws.includes(id)) continue; const q = D.CLAWS[id], v = q.v; let s = 1.2 * (v.e || 0) * pr.e + (v.g || 0) * pr.g + (v.o || 0) * pr.o + Math.random() * .6 + (id === 'toits' || id === 'zone30' ? c.poll * 2 : 0) + (id === 'veille' ? .5 - c.cov.secu : 0); if (s > bs) { bs = s; best = id; } } c.last = S.t; if (best) { if (p.dec === 0) { S.queue.push({ k: 'claw', c: k, id: best }); emit('popup'); } else { c.laws.push(best); say(S, D.CANTONS[k].n + ' adopte sa loi « ' + D.CLAWS[best].n + ' ».', 'pol'); } } }
    if (p.dec) { c.budget += S.econ.out.T * .012 * p.dec * (c.pop / Math.max(S.pop, 1)); works(S, k); } });
  if (p.dec) S.econ.cash -= S.econ.out.T * .012 * p.dec;
  if (S.t === p.next - 6) { say(S, 'Élection municipale dans six mois. Les candidats se préparent.', 'pol'); S.queue.push({ k: 'campagne' }); emit('popup'); }
  if (S.t >= p.mid) { p.mid += 48; S.cantons.forEach((c, k) => { if (c.on) elect(S, k); }); say(S, 'Élections cantonales : le Conseil est renouvelé.', 'pol'); emit('cantonales'); }
  if (S.t >= p.next) { p.next += 48; const o = S.econ.out; const vt = C.voteParts(S), base = 50 + Object.values(vt).reduce((a, x) => a + x, 0) + (Math.random() - .5) * 7, my = clamp(base, 12, 88); const pl = C.polls(S, null); let opp = 'bleuet', bs = 0; for (const k in pl) if (pl[k] > bs) { bs = pl[k]; opp = k; } p.camp = 0; p.share = my; S.queue.push({ k: 'election', my, opp, win: my >= 50, vt }); Prog.election(S, my >= 50); if (my >= 50) p.terms++; emit('popup'); }
}
function works(S, k) { // travaux décidés par le canton : fleurs, arbres, petits parcs
  const c = S.cantons[k]; let g = 0; const pr = D.PARTIES[c.rep.p]; while (c.budget > 14 && g++ < 3) { const l = []; for (let q = 0; q < 60; q++) { const i = Math.floor(Math.random() * N); if (S.T.canton[i] === k && S.T.tile[i] === 1 && !S.road[i] && !S.bAt[i] && !S.zone[i] && !S.tree[i] && C.access(S, i % W, i / W | 0)) { l.push(i); break; } } if (!l.length) return; if (c.budget > 260 && Math.random() < .3) { C.place(S, 'parc', l[0] % W, l[0] / W | 0, true); c.budget -= 220; } else { S.tree[l[0]] = Math.random() < .5 + pr.g * .2 ? 20 : 3 + Math.floor(Math.random() * 3); c.budget -= 14; } emit('dirty'); }
}
/* Vote pour ou contre le maire : le mandat compte, la dernière année compte davantage (Healy & Lenz, 2014) ;
   la parole tenue et la confiance font le reste. */
C.voteParts = function (S) {
  const o = S.econ.out, h = S.hist, l = h[h.length - 1], y = h[Math.max(0, h.length - 13)], g = l && y && y.pc ? clamp(l.pc / y.pc - 1 - .03, -.08, .08) : 0, du = l && y ? clamp(l.u - y.u, -.05, .05) : 0;
  return { 'Satisfaction des habitants': (o.satAvg - 46) * 1.05, 'Économie de la dernière année': 45 * g - 45 * du, 'Promesses': Prog.promVote(S), 'Confiance': (S.mec.tr - 50) * .14, 'Campagne et discours': S.pol.camp };
};
C.coalition = function (S, opp) { const pr = D.PARTIES[opp]; const l = Object.keys(D.LAWS).filter(k => !S.laws.includes(k)).map(k => { const v = D.LAWS[k].v; return [k, 1.2 * (v.e || 0) * pr.e + (v.g || 0) * pr.g + (v.o || 0) * pr.o]; }).sort((a, b) => b[1] - a[1]).slice(0, 2).map(q => q[0]); for (const k of l) C.passLaw(S, k); S.pol.locked = l.map(k => ({ k, until: S.t + 24 })); S.econ.sat = S.econ.sat.map(x => x + 4); say(S, 'Coalition avec ' + pr.n + ' : ' + l.map(k => '« ' + D.LAWS[k].n + ' »').join(' et ') + ' entrent en vigueur.', 'pol'); return l; };

/* ---------- Diplomatie --------------------------------------------------------------------------------------- */
C.partner = (S, id) => S.econ.partners.find(j => j.id === id);
C.dealScore = (S, id) => { const j = C.partner(S, id), q = D.CITIES[id], our = j.our == null ? S.P.douane : j.our; const parts = { 'Relations': j.rel, 'Ouverture de la cité': 26 * q.open, 'Vos droits de douane': -90 * Math.max(0, our - .03), 'Intérêt pour votre marché': Math.min(14, S.econ.gdpS * 12 / j.gdp * 60), 'Contentieux': j.sanction ? -30 : 0 }; let s = 0; for (const k in parts) s += parts[k]; return { s, need: 72, parts }; };
C.PACTS = {
  libre: { n: 'Accord de libre-échange', cost: 0, need: 72, d: 'Droits de douane supprimés des deux côtés, 12 % d\'échanges en plus.' }, jumelage: { n: 'Jumelage culturel', cost: 250, need: 58, d: 'Relations durablement meilleures, davantage de visiteurs.', m: { tour: .04 } },
  science: { n: 'Programme de recherche commun', cost: 900, need: 66, d: 'Le savoir circule entre vos universités.', m: { know: .003 } }, travail: { n: 'Libre circulation des travailleurs', cost: 0, need: 64, d: 'Davantage de candidats à l\'installation.', m: { mig: .06 } } };
C.pact = function (S, id, k) { const j = C.partner(S, id), q = C.PACTS[k], sc = C.dealScore(S, id).s; if (S.econ.cash < q.cost || j.emb) return { ok: false, no: j.emb ? 'Embargo en cours.' : 'Trésorerie insuffisante.' }; if (j.cool > S.t) return { ok: false, no: 'Négociations closes pour ' + (j.cool - S.t) + ' mois.' }; if (sc < q.need) { j.cool = S.t + 5; j.rel = Math.max(0, j.rel - 1); return { ok: false, no: D.CITIES[id].leader + ' décline poliment.' }; } S.econ.cash -= q.cost; if (k === 'libre') { j.deal = true; j.our = 0; j.tar0 = j.tar; j.tar = 0; j.rel = Math.min(100, j.rel + 8); } else { j.pacts = j.pacts || {}; j.pacts[k] = 1; j.rel = Math.min(100, j.rel + 6); S.tmods.push({ n: q.n + ' · ' + D.CITIES[id].n, m: q.m, left: 1e6, pact: id + k }); } say(S, q.n + ' signé avec ' + D.CITIES[id].n + '.', 'dip'); Dis.invite(S, 'accord', { id }); return { ok: true }; };
C.setTariff = function (S, id, v) { const j = C.partner(S, id); if (j.deal) { j.deal = false; j.tar = j.tar0 || .06; j.rel = Math.max(0, j.rel - 18); say(S, 'Vous dénoncez l\'accord avec ' + D.CITIES[id].n + '.', 'dip'); } const old = j.our == null ? S.P.douane : j.our; j.our = v; if (v > old + .02) j.rel = Math.max(0, j.rel - (v - old) * 90 * (.6 + D.CITIES[id].fierce)); else if (v < old - .02) j.rel = Math.min(100, j.rel + (old - v) * 40); };
C.gift = function (S, id) { const j = C.partner(S, id), c = Math.round(100 + S.econ.gdpS * .02); if (S.econ.cash < c || j.gift > S.t) return false; S.econ.cash -= c; j.gift = S.t + 6; j.rel = Math.min(100, j.rel + 7); return c; };
C.embargo = function (S, id) { const j = C.partner(S, id); j.emb = !j.emb; if (j.emb) { j.rel = Math.max(0, j.rel - 40); if (j.deal) { j.deal = false; j.our = null; j.tar = .1; } say(S, 'Embargo décrété contre ' + D.CITIES[id].n + '.', 'dip'); } else { j.rel = Math.min(100, j.rel + 10); say(S, 'Embargo levé contre ' + D.CITIES[id].n + '.', 'dip'); } };
function diplomacy(S) {
  const o = S.econ.out; S.econ.partners.forEach((j, i) => { const q = D.CITIES[j.id]; const our = j.our == null ? S.P.douane : j.our, pc = j.pacts ? Object.keys(j.pacts).length : 0; const tgt = 50 + (j.deal ? 14 : 0) + pc * 7 - (our > .1 ? (our - .1) * 120 * q.fierce : 0) - (j.sanction ? 18 : 0) - (j.emb ? 40 : 0); j.rel = clamp(j.rel + (tgt - j.rel) * .012 + (Math.random() - .5) * .8, 0, 100);
    if (j.rel < 18 && !j.emb && j.deal) { j.deal = false; j.our = null; j.tar = j.tar0 || .08; say(S, q.n + ' rompt votre accord commercial.', 'dip'); } if (our > .18 && !j.ret && Math.random() < .12 * q.fierce) { j.ret = 1; j.tar = Math.min(.45, j.tar + .10); say(S, q.n + ' riposte à vos droits de douane : +10 points sur vos exportations.', 'dip'); } if (j.ret && our < .10) { j.ret = 0; j.tar = Math.max(.02, j.tar - .10); say(S, q.n + ' lève ses mesures de rétorsion.', 'dip'); }
    if (!j.deal && !j.emb && S.t > 8 && Riv.on(S) && C.dealScore(S, j.id).s > 80 && Math.random() < .018) { S.queue.push({ k: 'offre', id: j.id }); emit('popup'); } });
}

/* ---------- Événements ------------------------------------------------------------------------------------------ */
C.api = S => ({
  k: x => { S.econ.cash += x * S.econ.gdpS / 100; if (x < 0) S.econ.Ibac -= x * .6 * S.econ.gdpS / 100; },
  cash: x => { S.econ.cash += x; if (S.econ.cash < 0 && S.econ.exclu <= 0) { S.econ.debt -= S.econ.cash; S.econ.cash = 0; } if (x < 0) S.econ.Ibac += -x * .6; }, gdp: () => S.econ.gdpS * 12, mod: (n, m, left) => S.tmods.push({ n, m, left }), sat: (v, g) => { if (g == null) S.econ.sat = S.econ.sat.map(x => clamp(x + v, 2, 98)); else S.econ.sat[g] = clamp(S.econ.sat[g] + v, 2, 98); }, satB: v => S.econ.satB = clamp(S.econ.satB + v, 2, 98),
  rel: (id, v) => { const j = C.partner(S, id); j.rel = clamp(j.rel + v, 0, 100); }, cycle: v => S.econ.cycle = clamp(S.econ.cycle + v, -.12, .1), works: x => { S.econ.cash -= x; S.econ.Ibac += x; if (S.econ.cash < 0 && S.econ.exclu <= 0) { S.econ.debt -= S.econ.cash; S.econ.cash = 0; } }, people: f => { const e = S.econ; e.J *= 1 + f; e.S *= 1 + f * .5; e.A[0] *= 1 + f * 1.4; e.A[1] *= 1 + f * .6; }, vote: (p, v) => S.pol.votes[p] = (S.pol.votes[p] || 0) + v, infra: v => S.econ.infra = clamp(S.econ.infra + v, .4, 1.4), loy: v => S.cantons.forEach(c => { if (c.rep) c.rep.loy = clamp(c.rep.loy + v, 0, 100); }), tariff: (id, v) => { C.partner(S, id).our = v; C.partner(S, id).deal = false; }, trust: (v, why) => Mec.trust(S, v, why), credit: v => S.econ.credit.score = clamp(S.econ.credit.score + v, 0, 100), flowers: () => S.fl + S.trees * .15 + S.count('jardin') * 12 + S.count('parc') * 4, say: t => say(S, t, 'info')
});
function events(S) { if (!Prog.open(S, 'fn', 'evt') || S.evCool-- > 0) return; if (Math.random() > .5) return; S.evDone = S.evDone || {}; const l = D.EVENTS.filter(e => (S.evDone[e.id] || -99) < S.t - 40 && e.c(S)); if (!l.length) return; let t = 0; for (const e of l) t += e.w; let r = Math.random() * t; for (const e of l) { r -= e.w; if (r <= 0) { S.evDone[e.id] = S.t; S.evCool = 1; S.queue.push({ k: 'event', id: e.id }); emit('popup'); return; } } }
C.choose = function (S, id, i) { const e = D.EVENTS.find(x => x.id === id); e.ch[i].f(C.api(S)); };

/* ---------- Sauvegarde ------------------------------------------------------------------------------------------- */
const enc = a => { let s = ''; for (const v of a) s += String.fromCharCode(48 + v); return s; }, dec = s => { const a = new Uint8Array(N); for (let i = 0; i < N; i++) a[i] = s.charCodeAt(i) - 48; return a; };
C.save = function (S) { const o = {}; for (const k of ['v', 'seed', 'name', 'mayor', 't', 'day', 'bid', 'P', 'laws', 'tmods', 'cantons', 'pol', 'log', 'queue', 'quest', 'stats', 'hist', 'acc', 'evCool', 'evDone', 'free', 'tut', 'warn', 'home', 'fond', 'seen', 'nCit', 'soc', 'dif', 'eps', 'fcd', 'riv', 'rank', 'mail', 'mailT', 'mailL', 'lex', 'lexT', 'mec', 'prog', 'dis', 'agd', 'tuto', 'px', 'px0']) o[k] = S[k]; o.econ = S.econ; o.zone = enc(S.zone); o.road = enc(S.road); o.tree = enc(S.tree); o.blds = Object.values(S.blds).map(b => { const c = Object.assign({}, b); delete c.b; return c; }); return JSON.stringify(o); };
C.load = function (txt) { const o = JSON.parse(txt); if (!o || o.v !== 1) throw new Error('Sauvegarde illisible'); o.zone = dec(o.zone); o.road = dec(o.road); o.tree = dec(o.tree); o.bAt = new Int32Array(N); const b = {}; for (const x of o.blds) { x.b = -99; b[x.id] = x; for (let a = 0; a < x.w; a++) for (let c = 0; c < x.d; c++) o.bAt[I(x.x + a, x.z + c)] = x.id; } o.blds = b; return C.attach(o, false); };
C.I = I; C.IN = IN; C.N = N; C.SUB = SUB; C.HW = HW; C.ZI = ZI;
root.City = C;
if (typeof module !== 'undefined') module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
