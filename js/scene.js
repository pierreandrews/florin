/* ============================================================================
   FLORIN — Scène : terrain, rues, bâtiments, flore, circulation, vues
   Traduit l'état de la cité (City) en instances pour le moteur de rendu (Gfx).
   ========================================================================== */
(function (root) {
'use strict';
const G = root.Gfx, C = root.City, D = root.Data, Md = root.Models, M = G.M, Mesh = G.Mesh;
const W = 64, SUB = 4, HW = 256, N = W * W, I = (x, z) => z * W + x, IN = C.IN, hash = C.hash;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
const Sc = { time: 0, view: 'none', ghost: [], cells: [], radius: null, sel: 0, tod: .42, dayCycle: true, quality: 1, zoning: false, hover: null };
const Vie = root.Vie;
let S = null, dB = true, dR = true, lastB = -9, st = {}, dyn = {}, walkers = [], cars = [], boats = [], birds = [], balloons = [], smokes = [], ov = new Uint8Array(N * 4), ovKey = '';
const DIR = [[0, 1], [1, 0], [0, -1], [-1, 0]];

/* ---------- Terrain ------------------------------------------------------------ */
function terrain() {
  const T = S.T, m = new Mesh(), e = .004, H = (i, j) => i < 0 || j < 0 || i >= HW || j >= HW ? -.4 : T.mat[j * HW + i] ? T.h[j * HW + i] : -.4, MT = (i, j) => i < 0 || j < 0 || i >= HW || j >= HW ? 0 : T.mat[j * HW + i];
  const mats = [0, M.GRASS, M.SAND, M.ROCK], u = 1 / SUB, white = [255, 255, 255];
  for (let j = 0; j < HW; j++) for (let i = 0; i < HW;) { const a = MT(i, j), h = H(i, j); let k = i + 1; while (k < HW && MT(k, j) === a && H(k, j) === h) k++; if (a) m.quad([i * u - e, h, (j + 1) * u + e], [k * u + e, h, (j + 1) * u + e], [k * u + e, h, j * u - e], [i * u - e, h, j * u - e], white, mats[a], 0, 255, [0, 1, 0]); i = k; }
  const wall = (horiz, s) => { for (let j = 0; j < HW; j++) for (let i = 0; i < HW;) { const x = horiz ? i : j, z = horiz ? j : i, a = MT(x, z), h = H(x, z), h2 = horiz ? H(x, z + s) : H(x + s, z); if (!a || h2 >= h) { i++; continue; } let k = i + 1; while (k < HW) { const X = horiz ? k : j, Z = horiz ? j : k; if (MT(X, Z) !== a || H(X, Z) !== h || (horiz ? H(X, Z + s) : H(X + s, Z)) !== h2) break; k++; }
    const p = ((horiz ? z : x) + (s > 0 ? 1 : 0)) * u, y = h2; if (horiz) { const n = [0, 0, s]; m.quad([i * u, y, p], [k * u, y, p], [k * u, h, p], [i * u, h, p], white, mats[a], 0, 255, n); } else { const n = [s, 0, 0]; m.quad([p, y, i * u], [p, y, k * u], [p, h, k * u], [p, h, i * u], white, mats[a], 0, 255, n); } i = k; } };
  wall(true, 1); wall(true, -1); wall(false, 1); wall(false, -1);
  G.define('_terrain', m, { layer: -2 }); G.instances('_terrain', [0, 0, 0, 0, 0, -99, 1, 0], 1);
  const w = new Mesh(); w.quad([-40, -.16, 104], [104, -.16, 104], [104, -.16, -40], [-40, -.16, -40], white, M.WATER, 0, 255, [0, 1, 0]); G.define('_eau', w, { layer: -1, noShadow: true }); G.instances('_eau', [0, 0, 0, 0, 0, -99, 1, 0], 1);
  G.setMap(T.dist);
}

/* ---------- Rues ----------------------------------------------------------------- */
const ASPH = [0, 0x918ca2, 0x9b95aa, 0], WALK = 0xeaddcb, PAVED = 0xeccfb4, PAVED2 = 0xdfb99c, LINE = 0xfdf6ea, TERRE = 0xd8b184, ORN = 0xb48a5e;
/* Un chemin de terre : bords irréguliers, deux ornières, quelques cailloux et des touffes */
function sente(m, x, z, con) {
  const cx = x + .5, cz = z + .5, q = (x0, z0, x1, z1, y, c, t) => m.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], c, t || 0), h = k => hash(x * 7 + k, z * 5 + 3, 29), w = .20; q(cx - w, cz - w, cx + w, cz + w, .0132, TERRE, M.SAND);
  DIR.forEach(([a, b], k) => { if (!con[k]) return; for (let s = 0; s < 3; s++) { const d0 = .2 + s * .1, d1 = d0 + .1, g = w + h(k * 6 + s) * .07 - .02, e = w + h(k * 6 + s + 3) * .07 - .02; if (a) q(cx + (a > 0 ? d0 : -d1), cz - g, cx + (a > 0 ? d1 : -d0), cz + e, .0132, TERRE, M.SAND); else q(cx - g, cz + (b > 0 ? d0 : -d1), cx + e, cz + (b > 0 ? d1 : -d0), .0132, TERRE, M.SAND); }
    for (const o of [-.095, .075]) if (a) q(a > 0 ? cx : x, cz + o, a > 0 ? x + 1 : cx, cz + o + .03, .0142, ORN); else q(cx + o, b > 0 ? cz : z, cx + o + .03, b > 0 ? z + 1 : cz, .0142, ORN); });
  for (let k = 0; k < 3; k++) { const X = cx + (h(40 + k) - .5) * .8, Z = cz + (h(50 + k) - .5) * .8, s = .012 + h(60 + k) * .014; if (h(70 + k) < .5) m.box(X - s, .01, Z - s, X + s, .02 + s, Z + s, 0xb9aa9a); else m.box(X - s, .01, Z - s, X + s, .05, Z + s, 0x6fb552, M.TUFT, 0, 80); }
}
function roads() {
  const m = new Mesh(), R = S.road, r = (x, z) => IN(x, z) ? R[I(x, z)] : 0; m.r = 777; m.rnd(); const lamps = [], strees = []; const K = Md.kit, ch = st.ch = !S.count('mairie'); // avant la mairie, les rues ne sont que des chemins de terre
  for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) {
    const t = r(x, z); if (!t) continue; const cx = x + .5, cz = z + .5, land = S.T.tile[I(x, z)] === 1, con = DIR.map(([a, b]) => r(x + a, z + b)), nc = con.filter(Boolean).length;
    if (!land) { m.box(x - .001, -.10, z - .001, x + 1.001, .012, z + 1.001, 0xc9b6a6); for (const [a, b] of [[.12, .12], [.88, .88], [.12, .88], [.88, .12]]) m.box(x + a - .05, -.6, z + b - .05, x + a + .05, -.1, z + b + .05, 0xa99a94); DIR.forEach(([a, b], k) => { if (con[k]) return; const s = .47; if (a) { m.box(cx + a * s - .02, .012, z, cx + a * s + .02, .13, z + 1, 0xf6ead6); } else m.box(x, .012, cz + b * s - .02, x + 1, .13, cz + b * s + .02, 0xf6ead6); }); }
    if (t === 3) { m.quad([x, .016, z + 1], [x + 1, .016, z + 1], [x + 1, .016, z], [x, .016, z], PAVED, M.PAVE); for (let k = 0; k < 4; k++) m.quad([x + .04 + k * .25, .0175, z + .98], [x + .16 + k * .25, .0175, z + .98], [x + .16 + k * .25, .0175, z + .02], [x + .04 + k * .25, .0175, z + .02], PAVED2, M.PAVE); const h = hash(x, z, 5); if (h < .45 && land) { const q = h < .22 ? [-.34, -.34] : [.34, -.34]; K.planter(m, cx + q[0], .016, cz + q[1], .2, .12, 5, Math.floor(h * 90) % 8); } else if (h < .7 && land) K.bench(m, cx + .36, cz, 1); if ((x + z) % 3 === 0) lamps.push([cx - .4, .016, cz + .4]); continue; }
    if (ch && t === 1 && land) { sente(m, x, z, con); continue; }
    m.quad([x, .014, z + 1], [x + 1, .014, z + 1], [x + 1, .014, z], [x, .014, z], ASPH[t], M.ROAD);
    const sw = t === 2 ? .13 : .17, hs = .042; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x0 = a ? x + 1 - sw : x, z0 = b ? z + 1 - sw : z; m.box(x0, .01, z0, x0 + sw, hs, z0 + sw, WALK, M.PAVE); }
    DIR.forEach(([a, b], k) => { if (con[k]) return; const x0 = a > 0 ? x + 1 - sw : a < 0 ? x : x + sw, x1 = a > 0 ? x + 1 : a < 0 ? x + sw : x + 1 - sw, z0 = b > 0 ? z + 1 - sw : b < 0 ? z : z + sw, z1 = b > 0 ? z + 1 : b < 0 ? z + sw : z + 1 - sw; m.box(x0, .01, z0, x1, hs, z1, WALK, M.PAVE); });
    const straightZ = con[0] && con[2] && nc === 2, straightX = con[1] && con[3] && nc === 2, y = .0165;
    if (t === 2 && (straightX || straightZ)) { const w = .075; if (straightX) { m.box(x, .01, cz - w, x + 1, .05, cz + w, 0x7cc95e, M.TUFT, 0, 90); for (let k = 0; k < 7; k++) m.flower(x + .07 + k * .143, .05, cz + (k % 2 ? .035 : -.035), .035, .026, (x * 3 + k) % 8); } else { m.box(cx - w, .01, z, cx + w, .05, z + 1, 0x7cc95e, M.TUFT, 0, 90); for (let k = 0; k < 7; k++) m.flower(cx + (k % 2 ? .035 : -.035), .05, z + .07 + k * .143, .035, .026, (z * 3 + k) % 8); } if ((x + z) % 2 === 0) strees.push([cx, .05, cz]); }
    else if (nc >= 3) DIR.forEach(([a, b], k) => { if (!con[k] || con[k] === 3) return; for (let q = 0; q < 5; q++) { const o = -.24 + q * .12; if (a) m.quad([cx + a * .42 - .06, y, cz + o + .035], [cx + a * .42 + .06, y, cz + o + .035], [cx + a * .42 + .06, y, cz + o - .035], [cx + a * .42 - .06, y, cz + o - .035], LINE); else m.quad([cx + o - .035, y, cz + b * .42 + .06], [cx + o + .035, y, cz + b * .42 + .06], [cx + o + .035, y, cz + b * .42 - .06], [cx + o - .035, y, cz + b * .42 - .06], LINE); } });
    else DIR.forEach(([a, b], k) => { if (!con[k]) return; for (const q of [.12, .38]) { if (a) m.quad([cx + a * q - .07, y, cz + .014], [cx + a * q + .07, y, cz + .014], [cx + a * q + .07, y, cz - .014], [cx + a * q - .07, y, cz - .014], LINE); else m.quad([cx - .014, y, cz + b * q + .07], [cx + .014, y, cz + b * q + .07], [cx + .014, y, cz + b * q - .07], [cx - .014, y, cz + b * q - .07], LINE); } });
    if ((x + z) % 2 === 0) lamps.push([cx - .42, hs, cz - .42]); if (t === 2 && (x + z) % 2 && land) { if (!con[0]) strees.push([cx, hs, cz + .44]); if (!con[2]) strees.push([cx, hs, cz - .44]); }
  }
  if (!m.f.length) m.box(0, -9, 0, .01, -9, .01, 0); Md.foot._rues = Md.footprint(m); G.define('_rues', m, { layer: -1 }); G.instances('_rues', [0, 0, 0, 0, 0, -99, 1, 0], 1); st.lamps = lamps; st.strees = strees;
  const L = new Uint8Array(HW * HW), spl = (x, z, r, v) => { const R2 = Math.ceil(r * SUB), cx = x * SUB, cz = z * SUB; for (let j = Math.max(0, Math.floor(cz - R2)); j < Math.min(HW, cz + R2); j++) for (let i = Math.max(0, Math.floor(cx - R2)); i < Math.min(HW, cx + R2); i++) { const d = Math.hypot(i + .5 - cx, j + .5 - cz) / SUB / r; if (d < 1) { const k = j * HW + i; L[k] = Math.min(255, L[k] + v * (1 - d) * (1 - d)); } } };
  for (const l of lamps) spl(l[0], l[2], 1.9, 235); for (const k in S.blds) { const o = S.blds[k]; if (o.zt === 'C' || o.zt === 'T') spl(o.x + .5, o.z + .8, 1.2, 90); else if (!o.zt && o.t !== 'eolienne' && o.t !== 'solaire') spl(o.x + o.w / 2, o.z + o.d / 2, o.w, 70); } G.setLight(L);
}

/* ---------- Bâtiments et flore ------------------------------------------------------ */
const lists = Sc.lists = {};
const put = (n, x, y, z, r, seed, t, s, f) => { (lists[n] || (lists[n] = [])).push(x, y, z, r, seed, t, s, f || 0); };
Sc.model = o => o.zt ? o.zt + '_' + o.l + '_' + (o.v % Md.VAR[o.zt]) : o.t;
const TREES = [null, 'arbre0', 'arbre1', 'cerisier', 'jacaranda', 'mimosa', 'sapin', 'sapin2', 'palmier', 'buisson'];
/* Un panneau par groupe de terrains voisins de même usage (au plus six cases par panneau), un pictogramme par case */
function terrains(l) {
  const loin = i => !C.access(S, i % W, i / W | 0); // trop loin d'une rue : la case est grise, et le groupe porte un panneau rouge
  st.lots = l.map(i => [i % W + .5, (i / W | 0) + .5, D.ZONES[S.zone[i]].id, loin(i) ? 7 : 0]); st.pans = []; const rest = new Set(l);
  for (const i of l) { if (!rest.has(i)) continue; const g = [], q = [i]; rest.delete(i); while (q.length && g.length < 6) { const j = q.shift(), x = j % W, z = j / W | 0; g.push(j); for (const [a, b] of DIR) { const n = IN(x + a, z + b) ? I(x + a, z + b) : -1; if (rest.has(n) && S.zone[n] === S.zone[i] && loin(n) === loin(i) && g.length + q.length < 6) { rest.delete(n); q.push(n); } } } for (const j of q) rest.add(j);
    const cx = g.reduce((s, j) => s + j % W, 0) / g.length, cz = g.reduce((s, j) => s + (j / W | 0), 0) / g.length, j = g.reduce((a, j) => Math.hypot(j % W - cx, (j / W | 0) - cz) < Math.hypot(a % W - cx, (a / W | 0) - cz) - 1e-6 ? j : a, g[0]); st.pans.push([j % W + .5, (j / W | 0) + .5, D.ZONES[S.zone[j]].id, loin(j) ? 7 : 0]); }
}
function statics() {
  for (const k in lists) lists[k].length = 0; smokes.length = 0; const lots = [], T = S.T, short = S.G ? clamp(1 - S.G.energy, 0, .8) : 0, lack = short > 0 ? short + .1 : 0;
  for (const k in S.blds) { const o = S.blds[k], cx = o.x + o.w / 2, cz = o.z + o.d / 2, n = Sc.model(o), f = o.id === Sc.sel ? 5 : o.ab ? 2 : o.s < lack ? 1 : 0; put(n, cx, 0, cz, o.r * Math.PI / 2, o.s, o.b, 1, f);
    const at = (px, py, pz, s) => { const a = o.r * Math.PI / 2, c = Math.cos(a), q = Math.sin(a); smokes.push(cx + c * px + q * pz, py, cz - q * px + c * pz, s); };
    if (!o.ab && f !== 1) { if (o.zt === 'I') { if (o.l < 3) at(.38, o.l === 1 ? .85 : 1.15, -.28, 1.2); else at(.42, .8, -.3, .7); } if (o.t === 'charbon') { at(.65, 1.6, -.6, 2.2); at(-.5, .95, -.62, 2.6); } if (o.zt === 'R1' && o.l < 3 && o.s < .4) st.chim = 1, (o.l === 1 ? at(.14, .6, -.19, .45) : at(-.26, .88, -.26, .45)), smokes[smokes.length - 1] = -smokes[smokes.length - 1]; } }
  for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) {
    const i = I(x, z), tl = T.tile[i]; if (S.bAt[i] || S.road[i]) continue; const t = S.tree[i], h = hash(x, z, 11), h2 = hash(x, z, 12), h3 = hash(x, z, 13);
    if (tl === 2) { if (h < .22 && T.dist[(z * SUB + 2) * HW + x * SUB + 2] < 30) { const rv = Math.abs(x + .5 - C.river(S.seed, z + .5)) < 3 && z > 14; if (rv) put(h < .1 ? 'nenuphar' : 'roseau', x + .5, h < .1 ? -.15 : -.2, z + .5, h2 * 6, h3, -99, 1.2, 0); } continue; }
    if (tl === 3) { const y = T.h[(z * SUB + 2) * HW + x * SUB + 2]; if (h < .5 && y < 2.2) put(h2 < .5 ? 'sapin' : 'sapin2', x + .5 + (h2 - .5) * .4, y, z + .5, h3 * 6, h, -99, .8 + h3 * .4, 0); else if (h > .9 && y < 2.6) put('rocher', x + .5, y, z + .5, h2 * 6, h3, -99, 1.5, 0); continue; }
    if (tl !== 1) continue; const y = T.h[(z * SUB + 2) * HW + x * SUB + 2], sand = T.mat[(z * SUB + 2) * HW + x * SUB + 2] === 2, zoned = S.zone[i];
    if (zoned) { put('lot_' + D.ZONES[zoned].id, x + .5, 0, z + .5, 0, h, -99, 1, C.access(S, x, z) ? 0 : 7); lots.push(i); continue; } // terrain réservé : on le dégage et on le balise
    if (t && t < 20) { const jx = (h2 - .5) * .34, jz = (h3 - .5) * .34; put(TREES[t], x + .5 + jx, y, z + .5 + jz, h * 6.28, h2, -99, .92 + h3 * .42, 0); if (h < .5 && t !== 8) put('fleur' + (h * 6 | 0) % 3, x + .3 + h2 * .4, y, z + .8, h3 * 6, h, -99, 1, 0); if (t < 6 && h > .55) put(TREES[t], x + .5 - jx * 1.6, y, z + .5 - jz * 1.6 + .2, h3 * 6.28, h3, -99, .7, 0); }
    else if (t === 20) { const c = Math.floor(h * 8); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) put('fleur1', x + .18 + a * .32, y, z + .18 + b * .32, (a + b) * 1.57, ((c + a) % 8) / 53 + .002, -99, 1.15, 0); put('buisson2', x + .5, y, z + .5, 0, h, -99, .8, 0); }
    else if (t === 21) { for (let k = 0; k < 6; k++) put(k % 3 ? 'fleur' + (k % 3) : 'touffe', x + hash(x, z, 30 + k), y, z + hash(x, z, 40 + k), k, hash(x, z, 50 + k), -99, 1.2, 0); }
    else if (t >= 22) put('fl' + t, x + .5, y, z + .5, Math.floor(h * 4) * Math.PI / 2, h2, -99, 1, 0);
    else if (sand) { if (h < .05) put('rocher', x + .5, y, z + .5, h2 * 6, h3, -99, 1, 0); else if (h < .12) put('touffe', x + h2, y, z + h3, 0, h, -99, 1.2, 0); }
    else if (!zoned) { if (h < .42) put('touffe', x + h2, y, z + h3, h * 9, h, -99, 1.1, 0); if (h > .30 && h < .58) put('touffe', x + h3, y, z + h, h * 5, h2, -99, .9, 0); if (h > .66 && h < .86) put('fleur' + Math.floor(h2 * 3), x + h3, y, z + h2, h * 9, h3, -99, 1.1, 0); if (h > .955) put('buisson', x + .5, y, z + .5, h2 * 6, h2, -99, .9, 0); if (h < .012) put('rocher', x + .5, y, z + .3, h2 * 6, h3, -99, 1.2, 0); }
  }
  for (const l of st.lamps || []) put('lampadaire', l[0], l[1], l[2], 0, hash(l[0] * 8 | 0, l[2] * 8 | 0), -99, 1, lack > .3 ? 1 : 0); for (const l of st.strees || []) put(hash(l[0] | 0, l[2] | 0) < .55 ? 'cerisier' : 'jacaranda', l[0], l[1], l[2], l[0], hash(l[0] | 0, l[2] | 0), -99, .55, 0);
  terrains(lots);
  for (const n in lists) G.instances(n, lists[n], lists[n].length / 8); Vie.refresh();
}

/* ---------- Vie : voitures, passants, bateaux, oiseaux ---------------------------------- */
const roadAt = (x, z, foot) => { if (!IN(x, z)) return false; const t = S.road[I(x, z)]; return t && (foot || t !== 3); };
function spawnAgent(foot) { if (!st.rl || !st.rl.length) return null; const fp = G.fp; for (let k = 0; k < (fp.on ? 60 : 20); k++) { const i = st.rl[Math.floor(Math.random() * st.rl.length)], x = i % W, z = i / W | 0; if (!roadAt(x, z, foot)) continue; if (fp.on) { const q = Math.hypot(x + .5 - fp.x, z + .5 - fp.z); if (q > 11 || q < 1.6 && fp.seen) continue; } const ds = [0, 1, 2, 3].filter(d => roadAt(x + DIR[d][0], z + DIR[d][1], foot)); if (!ds.length) continue; const nd = ds[Math.floor(Math.random() * ds.length)]; const a = { x, z, d: nd, nd, p: Math.random(), s: Math.random(), k: foot ? 'pieton' : Math.random() < (S.laws.includes('velo') ? .34 : .14) ? 'velo' : Math.random() < .1 ? 'bus' : Math.random() < .16 ? 'camion' : 'voiture', o: foot ? (Math.random() < .5 ? 1 : -1) * (.40 + Math.random() * .06) : .15 }; a.v = foot ? .13 + Math.random() * .08 : a.k === 'velo' ? .34 + Math.random() * .12 : .75 + Math.random() * .35; if (a.k === 'velo') a.o = .26; if (foot) { a.look = Md.look(a.s); a.dog = a.s * 13 % 1 < .09; a.pram = !a.dog && /^[hf]/.test(a.look) && a.s * 17 % 1 < .06; if (a.look[0] === 'k') a.v *= 1.25; if (a.look[0] === 'a') a.v *= .7; } return a; } return null; }
function step(a, dt, foot) {
  a.p += a.v * dt * (a.slow || 1); let g = 0; while (a.p >= 1 && g++ < 4) { a.p -= 1; a.x += DIR[a.nd][0]; a.z += DIR[a.nd][1]; a.d = a.nd; if (!roadAt(a.x, a.z, foot)) return false; const op = (a.d + 2) % 4, c = [0, 1, 2, 3].filter(d => d !== op && roadAt(a.x + DIR[d][0], a.z + DIR[d][1], foot)); a.nd = c.length ? (c.includes(a.d) && Math.random() < .55 ? a.d : c[Math.floor(Math.random() * c.length)]) : op; }
  const [dx, dz] = DIR[a.d], [ex, ez] = DIR[a.nd], o = a.o, cx = a.x + .5, cz = a.z + .5; const p0x = cx - dx * .5 - dz * o, p0z = cz - dz * .5 + dx * o, p2x = cx + ex * .5 - ez * o, p2z = cz + ez * .5 + ex * o; const c1x = a.d === a.nd ? (p0x + p2x) / 2 : cx - dz * o - ez * o, c1z = a.d === a.nd ? (p0z + p2z) / 2 : cz + dx * o + ex * o; const t = a.p, u = 1 - t;
  a.X = u * u * p0x + 2 * u * t * c1x + t * t * p2x; a.Z = u * u * p0z + 2 * u * t * c1z + t * t * p2z; const vx = u * (c1x - p0x) + t * (p2x - c1x), vz = u * (c1z - p0z) + t * (p2z - c1z); if (Math.abs(vx) + Math.abs(vz) > 1e-4) a.a = Math.atan2(vx, vz); return true;
}
const buf = {}; const push = Sc.push = (n, x, y, z, r, s, sc, f) => { const b = buf[n] || (buf[n] = { a: new Float32Array(8 * 1024), n: 0 }); if (b.n >= 1024) return; b.a.set([x, y, z, r, s, -99, sc, f || 0], b.n * 8); b.n++; };
function life(dt) {
  for (const k in buf) buf[k].n = 0; const night = G.amb ? G.amb.night : 0, cg = S.cong || 0, rl = st.rl ? st.rl.length : 0;
  const nc = st.ch ? 0 : Math.min(110, Math.round(Math.min(S.pop / 13, rl * .34) * (1 - .55 * night) * (S.laws.includes('velo') ? .7 : 1) * (1 - .3 * ((S.G && S.G.cov.transport) || 0)))), np = Math.min(G.fp.on ? 130 : 210, Math.round(Math.min(Math.max(60, S.pop / 5), rl * .9, S.pop * .7) * (1 - .72 * night) * (G.env.weather > .5 ? .6 : 1))), fp = G.fp.on ? G.fp : null, pl = fp && Sc.joueur ? fp : null;
  while (cars.length < nc) { const a = spawnAgent(false); if (!a) break; cars.push(a); } if (cars.length > nc) cars.length = nc; while (walkers.length < np) { const a = spawnAgent(true); if (!a) break; walkers.push(a); } if (walkers.length > np) walkers.length = np;
  const key = {}; for (const c of cars) { const k = I(c.x, c.z) * 4 + c.d; (key[k] || (key[k] = [])).push(c); } for (const k in key) { const l = key[k]; for (const c of l) { let s = 1 - .5 * cg; for (const e of l) if (e !== c && e.p > c.p && e.p - c.p < .32) s = Math.min(s, .25); if (block && (block.has(I(c.x, c.z)) || block.has(I(c.x + DIR[c.nd][0], c.z + DIR[c.nd][1])))) s = 0; if (pl && c.X != null) { const dx = pl.x - c.X, dz = pl.z - c.Z, f = dx * Math.sin(c.a || 0) + dz * Math.cos(c.a || 0), q = Math.abs(dx * Math.cos(c.a || 0) - dz * Math.sin(c.a || 0)); if (f > 0 && f < .42 && q < .12) s = 0; } c.slow = s; } }
  for (let i = cars.length; i--;) { const c = cars[i]; if (!step(c, dt, false) || block && crowd && crowd.t > .4 && block.has(I(c.x, c.z))) { cars.splice(i, 1); continue; } if (fp && Math.hypot(c.X - fp.x, c.Z - fp.z) > 15) { cars.splice(i, 1); continue; } if (c.k === 'velo') { push('velo', c.X, .015, c.Z, c.a || 0, c.s, 1.25); Vie.pnj(Md.look(c.s), c.X - Math.sin(c.a || 0) * .008, .036, c.Z - Math.cos(c.a || 0) * .008, c.a || 0, c.s, 1); } else push(c.k, c.X, .014, c.Z, c.a || 0, c.s, 1.5); }
  for (let i = walkers.length; i--;) { const c = walkers[i], bt = c.X != null ? Vie.bat(c, dt, pl) : -1; if (c.parti) { walkers.splice(i, 1); continue; } if (bt >= 0) { /* bousculé, en fuite ou occupé à filmer */ } else if (c.hold > 0) { c.hold -= dt; if (pl) c.a = Vie.turn(c.a || 0, Math.atan2(pl.x - c.X, pl.z - c.Z), dt * 7); } else if (!step(c, dt, true)) { walkers.splice(i, 1); continue; } if (fp && Math.hypot(c.X - fp.x, c.Z - fp.z) > 13) { walkers.splice(i, 1); continue; } const y = Vie.ok ? Vie.y(c.X, c.Z) : .042, a = c.a || 0; c.y = c.y == null ? y : lerp(c.y, y, Math.min(1, dt * 14)); Vie.pnj(c.look, c.X, c.y, c.Z, a, c.s, bt >= 0 ? bt : c.hold > 0 ? 7 : c.wave > 0 ? 4 : 1); if (c.wave > 0) c.wave -= dt; if (c.dog) push('chien', c.X + Math.sin(a) * .07 + Math.cos(a) * .035, c.y, c.Z + Math.cos(a) * .07 - Math.sin(a) * .035, a + Math.sin(Sc.time * 2 + c.s * 9) * .25, c.s, 1.2); if (c.pram) push('poussette', c.X + Math.sin(a) * .06, c.y, c.Z + Math.cos(a) * .06, a, c.s, 1.25); if (G.env.weather > .55) push('parapluie', c.X, c.y, c.Z, a, c.s, 1.25, 0); } if (fp) fp.seen = 1;
  { const cm = G.cam, v = cm.view; Vie.hr = Sc.hour != null ? Sc.hour * 24 : G.env.tod < .24 ? G.env.tod / .24 * 5 : G.env.tod < .80 ? 5 + (G.env.tod - .24) / .56 * 16 : 21 + (G.env.tod - .80) / .20 * 3; Vie.rain = G.env.weather; if (fp) Vie.frame(dt, fp.x, fp.z, 9.5, pl); else if (v < 30) Vie.frame(dt, cm.x, cm.z, Math.min(17, 5 + v * .55), null); else if (Vie.cere) Vie.cere.frame(dt, null); }
  if (!boats.length) for (let i = 0; i < 9; i++) boats.push({ a: Math.random() * 6.28, r: 30.5 + Math.random() * 9, v: (.010 + Math.random() * .010) * (i % 2 ? 1 : -1), k: i < 7 ? 'voilier' : 'cargo', s: Math.random() });
  for (const b of boats) { b.a += b.v * dt * (b.k === 'cargo' ? 1.1 : 1); const e = b.k === 'cargo' ? 37 : b.r, q = Math.pow(Math.pow(Math.abs(Math.cos(b.a)), 2.7) + Math.pow(Math.abs(Math.sin(b.a)), 2.7), -1 / 2.7), x = 32 + Math.cos(b.a) * e * q, z = 32 + Math.sin(b.a) * e * q, a2 = b.a + Math.sign(b.v) * .02, q2 = Math.pow(Math.pow(Math.abs(Math.cos(a2)), 2.7) + Math.pow(Math.abs(Math.sin(a2)), 2.7), -1 / 2.7); push(b.k, x, -.15 + Math.sin(Sc.time * 1.4 + b.s * 9) * .015, z, Math.atan2(32 + Math.cos(a2) * e * q2 - x, 32 + Math.sin(a2) * e * q2 - z), b.s, b.k === 'cargo' ? 1.6 : 1.5); }
  if (!birds.length) for (let f = 0; f < 3; f++) { const c = { x: 12 + Math.random() * 40, z: 14 + Math.random() * 36, a: Math.random() * 6, r: 5 + Math.random() * 6, v: .16 + Math.random() * .08 }; for (let i = 0; i < 5; i++) birds.push({ c, o: i, s: Math.random() }); }
  if (night < .6) for (const b of birds) { const c = b.c; if (b.o === 0) { c.a += c.v * dt; c.x += Math.sin(Sc.time * .05 + c.r) * dt * .3; } const a = c.a - Math.ceil(b.o / 2) * .07, r = c.r + (b.o % 2 ? 1 : -1) * Math.ceil(b.o / 2) * .32; push('oiseau', c.x + Math.cos(a) * r, 3.6 + Math.sin(Sc.time * 6 + b.s * 9) * .05, c.z + Math.sin(a) * r, Math.atan2(-Math.sin(a), Math.cos(a)), b.s, 1.3 + .3 * Math.sin(Sc.time * 9 + b.s * 20)); }
  const nb = S.econ.out && S.econ.out.nights > 900 ? Math.min(4, 1 + S.econ.out.nights / 4000 | 0) : 0; while (balloons.length < nb) balloons.push({ x: Math.random() * 64, z: 10 + Math.random() * 44, s: Math.random() }); for (const b of balloons) { b.x += dt * .22; b.z += dt * .06 * Math.sin(Sc.time * .1 + b.s * 9); if (b.x > 70) b.x = -6; if (night < .8) push('mongolfiere', b.x, 4.6 + b.s * 1.6 + Math.sin(Sc.time * .4 + b.s * 7) * .25, b.z, b.s * 6, b.s, 1.5); }
  if (S.count && st.aero) { const t = Sc.time * .035 % 1; if (t < .5) push('avion', lerp(-14, 78, t * 2), 6.5, 26 + 8 * t, Math.PI / 2 - .1, 0, 1.6); }
  const cold = G.env.season > 2.6 || G.env.season < .15; for (let i = 0; i < smokes.length; i += 4) { let s = smokes[i + 3]; if (s < 0) { if (!cold) continue; s = -s; } for (let k = 0; k < 3; k++) push('fumee', smokes[i], smokes[i + 1], smokes[i + 2], 0, (i * .37 + k / 3) % 1, s); }
  const se = G.env.season, w = G.env.weather, snow = se > 2.72 && se < 3.86; let kind = w > .4 ? (snow ? 2 : 3) : se > 3.8 || se < 1 ? 0 : se > 1.9 && se < 2.9 ? 1 : snow ? 2 : -1, nm = w > .4 ? Math.round(380 * w) : kind === 0 ? 90 : kind === 1 ? 80 : 60; if (kind >= 0) for (let i = 0; i < nm; i++) push('mote', 0, 0, 0, 0, i / nm + .001, kind === 3 ? 1.1 : 1.2, kind);
  // Pictogrammes et panneaux restent lisibles quel que soit l'angle : ils tournent avec la vue, sauf à pied
  if (st.lots) { const r = G.fp.on ? Math.PI / 4 : G.cam.yaw, sx = Math.sin(r) * .30, sz = Math.cos(r) * .30; for (const p of st.lots) push('marque_' + p[2], p[0], 0, p[1], r, 0, 1, p[3]); for (const p of st.pans) { push('panneau_' + p[2], p[0] - sx, 0, p[1] - sz, r, 0, 1, p[3]); if (p[3]) push('sansrue', p[0] - sx, .92 + .03 * Math.sin(Sc.time * 2.4 + p[0]), p[1] - sz, r, 0, 1.5, 0); } }
  rue(dt); if (root.Pov && root.Pov.draw) root.Pov.draw(push);
  for (const g of Sc.ghost) push(g.n, g.x, g.y || 0, g.z, g.r || 0, g.s == null ? .31 : g.s, 1, g.ok ? 3 : 4); for (const c of Sc.cells) push('curseur', c[0] + .5, 0, c[1] + .5, 0, 0, 1, c[2] === 2 ? 6 : c[2] ? 3 : 4);
  // Un même modèle peut être à la fois posé sur la carte et animé (aperçu avant de construire, décor de cérémonie) : les deux s'ajoutent
  for (const k in buf) { const b = buf[k], l = lists[k]; if (!l || !l.length) { G.instances(k, b.a, b.n); continue; } if (b.n) { const a = new Float32Array(l.length + b.n * 8); a.set(l); a.set(b.a.subarray(0, b.n * 8), l.length); G.instances(k, a, a.length / 8); b.m = 1; } else if (b.m) { b.m = 0; G.instances(k, l, l.length / 8); } }
}

/* ---------- La rue : cortèges, fêtes, feux d'artifice ---------------------------------------- */
let crowd = null, block = null, fetes = [], rockets = [], sparks = [], hold = 0;
const mairie = () => { for (const k in S.blds) if (S.blds[k].t === 'mairie') return S.blds[k]; return null; };
function route(from, to) { // plus court chemin sur les rues (parcours en largeur)
  const prev = new Int32Array(N).fill(-2), q = [from]; prev[from] = -1; for (let h = 0; h < q.length; h++) { const i = q[h]; if (i === to) break; const x = i % W, z = i / W | 0; for (const [a, b] of DIR) if (IN(x + a, z + b)) { const j = I(x + a, z + b); if (S.road[j] && prev[j] === -2) { prev[j] = i; q.push(j); } } } if (prev[to] === -2) return null; const p = []; for (let i = to; i !== -1; i = prev[i]) p.push([i % W + .5, (i / W | 0) + .5]); return p.reverse();
}
Sc.march = function (m) { // un cortège part d'une rue lointaine et rejoint l'hôtel de ville
  if (crowd || !S || !st.rl || !st.rl.length) return false; const h = mairie(); if (!h) return false; let to = -1, bd = 1e9; const hx = h.x + 1, hz = h.z + 1; for (let i = 0; i < N; i++) if (S.road[i]) { const d = Math.hypot(i % W + .5 - hx, (i / W | 0) + .5 - hz); if (d < bd) { bd = d; to = i; } } if (to < 0) return false;
  let best = null, bs = -1; for (let k = 0; k < 40; k++) { const i = st.rl[Math.floor(Math.random() * st.rl.length)]; if (!i) continue; const p = route(i, to); if (!p || p.length < 6 || p.length > 24) continue; let s = 0; for (const [x, z] of p) s += S.road[I(x | 0, z | 0)] === 2 ? 1.4 : 1; s = Math.min(p.length, 16) + s / p.length * 6 + Math.random() * 4; if (s > bs) { bs = s; best = p; } } if (!best) return false;
  crowd = root.Soc.crowd(S, m, best); crowd.hx = hx; crowd.hz = hz; crowd.k = m.k; block = new Set(best.map(([x, z]) => I(x | 0, z | 0))); return true;
};
Sc.suivre = () => { if (!crowd) return; const p = crowd.path, f = Math.max(0, ...crowd.L.filter(a => a.st !== 3).map(a => a.s)), [x, z] = along(p, clamp(f, 0, p.length - 1) * .8); Object.assign(Sc.goal, { x, z, view: 11 }); }; Sc.crowd = () => crowd; Sc.walkers = () => walkers; Sc.block = s => { block = s || (crowd ? block : null); if (s) cars = cars.filter(c => !s.has(I(c.x, c.z))); }; Sc.mairie = mairie; Sc.stopMarch = () => { crowd = null; block = null; };
const along = (p, s) => { const n = p.length - 1; s = clamp(s, 0, n - .001); const i = Math.floor(s), t = s - i, a = p[i], b = p[i + 1]; let dx = b[0] - a[0], dz = b[1] - a[1]; const q = t < .5 ? p[Math.max(0, i - 1)] : p[Math.min(n, i + 2)]; const e = t < .5 ? [(a[0] - q[0]) || 0, (a[1] - q[1]) || 0] : [(q[0] - b[0]) || 0, (q[1] - b[1]) || 0]; const w = Math.abs(t - .5); if (w > .3 && (e[0] || e[1])) { const k = (w - .3) * 2.5; dx = dx * (1 - k) + e[0] * k; dz = dz * (1 - k) + e[1] * k; } const l = Math.hypot(dx, dz) || 1; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, dx / l, dz / l]; };
function rue(dt) {
  if (crowd) { const c = crowd; root.Soc.stepCrowd(c, dt * (Sc.hour != null ? 1.7 : 1)); let first = null; for (const a of c.L) { if (a.s < 0 || a.st === 3) continue; const [x, z, dx, dz] = along(c.path, a.s), hop = Math.abs(Math.sin(Sc.time * (5 + a.v0 * 5) + a.seed * 30)) * (a.st === 1 ? .022 : .013), jx = a.st === 1 ? a.x * 1.35 : a.x, r = Math.atan2(dx, dz) + (a.st === 2 ? Math.PI : 0), X = x - dz * jx, Z = z + dx * jx; Vie.pnj(a.look || (a.look = a.seed * 31 % 1 < .12 ? 'synd' : Md.look(a.seed)), X, .02, Z, r, a.seed, a.st === 1 ? (a.sign === 1 ? 4 : a.seed * 77 % 1 < .5 ? 6 : 0) : 1, 1.3); if (a.sign === 1 && a.st < 2) push('pancarte', X + .02, .02 + hop, Z, r + (a.seed - .5) * .5, a.seed, 1.35); if (!first || a.s > first.s) first = a; }
    if (first && c.phase !== 'dispersion') { const [x, z, dx, dz] = along(c.path, first.s + .16); push('banderole', x, .02 + Math.abs(Math.sin(Sc.time * 4)) * .008, z, Math.atan2(dx, dz), .3, 1.35); }
    const pn = c.mai ? 0 : c.police, doc = c.doc; for (let k = 0; k < pn; k++) { let s, l; if (doc === 'ferme' && k < pn * .55) { s = c.len - .05 - (k % 2) * .07; l = ((k >> 1) / Math.max(1, pn * .27) - .5) * .8; } else { const f = first ? first.s : 0; s = f + .5 - (k >> 1) * (doc === 'dialogue' ? 1.5 : .8); l = (k % 2 ? 1 : -1) * .43; } if (s < 0) continue; const [x, z, dx, dz] = along(c.path, s); push('policier', x - dz * l, .035, z + dx * l, Math.atan2(dx, dz) + (doc === 'ferme' && k < pn * .55 ? Math.PI : l > 0 ? Math.PI / 2 : -Math.PI / 2) * (doc === 'dialogue' ? 0 : 1), hash(k, 3), 1.3, 10); }
    if (c.inc && c.ten > .22 && c.phase === 'rassemblement') { const [x, z] = c.path[c.path.length - 1]; for (let k = 0; k < 6; k++) push('fumee', x + (hash(k, 1) - .5) * .8, .1, z + (hash(k, 2) - .5) * .8, 0, k / 6, .7); }
    if (c.done) { crowd = null; block = null; } }
  for (const f of fetes) f.left -= dt; fetes = fetes.filter(f => f.left > 0); const fx = {}; for (const f of fetes) fx[f.fx] = Math.max(fx[f.fx] || 0, f.left); const h = Object.keys(fx).length || Sc.deco ? mairie() : null;
  if (h) { const n = [], hx = h.x + 1, hz = h.z + 1, flags = fx.nation || fx.drapeaux || fx.musique || fx.feu, noel = fx.noel; for (const i of st.rl) { const x = i % W, z = i / W | 0, d = Math.max(Math.abs(x + .5 - hx), Math.abs(z + .5 - hz)); if (d > 9 || S.T.tile[i] !== 1) continue; const zz = roadAt(x, z + 1, 1) && roadAt(x, z - 1, 1), xx = roadAt(x + 1, z, 1) && roadAt(x - 1, z, 1); if (zz === xx) continue; if ((x + z) % 2) continue; if (flags) push('fanions', x + .5, .03, z + .5, zz ? 0 : Math.PI / 2, hash(x, z), 1); else if (noel) push('guirlande', x + .5, .03, z + .5, zz ? 0 : Math.PI / 2, hash(x, z), 1); }
    if (flags) for (const [a, b] of [[-1.15, 1.15], [1.15, 1.15], [-1.15, -1.15], [1.15, -1.15]]) push('drapeau', hx + a, 0, hz + b, .3, .5, 1.25);
    if (noel) push('sapinnoel', hx + 1.5, 0, hz + 1.5, .3, .4, 1.25); if (fx.musique) for (let k = 0, q = 0; k < 40 && q < 6; k++) { const i = st.rl[Math.floor(hash(k, 77, S.t) * st.rl.length)], x = i % W, z = i / W | 0; if (Math.hypot(x - hx, z - hz) > 11) continue; q++; push('scene', x + .5, .03, z + .5, k, .5, 1); for (let p = 0; p < 9; p++) Vie.pnj(Md.look(hash(p, k, 2)), x + .5 + (hash(k, p) - .5) * .9, .03, z + .85 + hash(p, k) * .3, Math.PI, hash(p, k, 2), 8); for (let p = 0; p < 3; p++) Vie.pnj('musi', x + .32 + p * .18, .10, z + .48, 0, hash(k, p, 9), 11); }
    // Feu d'artifice : on attend la nuit
    if ((fx.nation || fx.feu) && (Sc.hour == null || Math.max(fx.nation || 0, fx.feu || 0) < 35) && G.amb && G.amb.night > .45) { hold -= dt; if (hold < 0) { hold = fx.nation ? .10 + Math.random() * .24 : .3 + Math.random() * .5; const a = Math.random() * 6.28, r = 1.5 + Math.random() * 3.5; const o = Sc.feuAt || { x: hx, z: hz }; rockets.push({ x: o.x + Math.cos(a) * r, z: o.z + Math.sin(a) * r, y: .3, t: 2.4 + Math.random() * 1.9, s: Math.random(), k: Math.random() }); } } }
  for (let i = rockets.length; i--;) { const r = rockets[i]; r.y += dt * 3.6; push('etincelle', r.x, r.y, r.z, 0, r.s, .8); push('etincelle', r.x, r.y - .09, r.z, 0, r.s, .5); if (r.y > r.t) { rockets.splice(i, 1); const n = 56, two = r.k > .6; for (let q = 0; q < n; q++) { const u = 1 - 2 * (q + .5) / n, a = q * 2.39996, w = Math.sqrt(1 - u * u), v = r.k < .3 ? 1.15 : .85 + .5 * Math.random(); sparks.push({ x: r.x, y: r.y, z: r.z, vx: Math.cos(a) * w * v, vy: u * v, vz: Math.sin(a) * w * v, l: 1, s: two && q % 2 ? (r.s + .31) % 1 : r.s }); } if (Sc.onBoom) Sc.onBoom(); } }
  for (let i = sparks.length; i--;) { const p = sparks[i]; p.l -= dt * .62; if (p.l <= 0) { sparks[i] = sparks[sparks.length - 1]; sparks.pop(); continue; } const d = Math.exp(-dt * 1.3); p.vx *= d; p.vz *= d; p.vy = p.vy * d - dt * .42; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; push('etincelle', p.x, p.y, p.z, p.l * 5, p.s, .8 + p.l * 1.3); }
}
Sc.fete = function (fx, dur) { if (!fx || fx === 'mai') return; if (Sc.hour != null) { fetes.push({ fx, left: dur || 70 }); return; } // à vitesse normale, la fête dure tout le jour et les fusées partent le soir
  fetes.push({ fx, left: dur || (fx === 'nation' ? 26 : fx === 'noel' ? 34 : 18) }); if (fx === 'nation' || fx === 'feu') Sc.nuit = 16; };
/* La lumière du ciel suit l'heure : à appeler quand on veut la bonne lumière tout de suite */
const todH = q => { const s = S ? Math.cos((S.t % 12 + S.day / 30 - 11.7) / 12 * 6.2832) : 0, a = (6.5 + 1.5 * s) / 24, b = (19.7 - 2.2 * s) / 24; return q < a ? q / a * .24 : q < b ? .24 + (q - a) / (b - a) * .56 : .80 + (q - b) / (1 - b) * .20; }; // aube vers 8 h en décembre, 5 h en juin ; nuit vers 17 h 30 et 22 h
Sc.caler = q => { Sc.nuit = 0; if (Sc.dayCycle) Sc.tod = todH(q); };
Sc.party = () => fetes.length || rockets.length || sparks.length;

/* ---------- Vues thématiques -------------------------------------------------------------- */
const RAMP = { bleu: [[232, 240, 252], [40, 84, 190]], vert: [[236, 246, 226], [22, 122, 84]], rouge: [[252, 238, 232], [186, 34, 66]], violet: [[242, 236, 252], [104, 62, 190]], ambre: [[254, 246, 222], [206, 110, 10]] };
Sc.RAMP = RAMP;
Sc.VIEWS = {
  none: { n: 'Vue normale' }, lv: { n: 'Valeur foncière', r: 'violet', a: 'Faible', b: 'Élevée', f: i => S.lv[i] }, pol: { n: 'Pollution', r: 'rouge', a: 'Air pur', b: 'Irrespirable', f: i => S.fPol[i] * 1.6 }, am: { n: 'Agrément', r: 'vert', a: 'Terne', b: 'Charmant', f: i => S.fAm[i] },
  edu: { n: 'Écoles', r: 'bleu', a: 'Mal desservi', b: 'Bien desservi', f: i => S.cov.edu[i] }, sante: { n: 'Santé', r: 'bleu', a: 'Mal desservi', b: 'Bien desservi', f: i => S.cov.sante[i] }, secu: { n: 'Sécurité', r: 'bleu', a: 'Mal desservi', b: 'Bien desservi', f: i => S.cov.secu[i] }, culture: { n: 'Culture', r: 'bleu', a: 'Mal desservi', b: 'Bien desservi', f: i => S.cov.culture[i] }, vert: { n: 'Parcs', r: 'vert', a: 'Mal desservi', b: 'Bien desservi', f: i => S.cov.vert[i] }, transport: { n: 'Tramways', r: 'bleu', a: 'Mal desservi', b: 'Bien desservi', f: i => S.cov.transport[i] },
  zones: { n: 'Zones' }, cantons: { n: 'Cantons' }
};
function overlay() {
  const T = S.T, v = Sc.VIEWS[Sc.view], th = v && v.f; for (let i = 0; i < N; i++) {
    let r = 0, g = 0, b = 0, a = 0; const own = S.cantons[T.canton[i]].on;
    if (th) { const q = clamp(v.f(i), 0, 1), [c0, c1] = RAMP[v.r]; r = lerp(c0[0], c1[0], q); g = lerp(c0[1], c1[1], q); b = lerp(c0[2], c1[2], q); a = own ? 225 : 90; }
    else if (Sc.view === 'cantons') { const c = D.CANTONS[T.canton[i]].c; [r, g, b] = c; a = own ? 150 : 70; const x = i % W, z = i / W | 0; for (const [p, q] of DIR) if (IN(x + p, z + q) && T.canton[I(x + p, z + q)] !== T.canton[i]) a = own ? 225 : 150; }
    else { const zi = S.zone[i]; if (zi && (Sc.zoning || Sc.view === 'zones' || !S.bAt[i])) { [r, g, b] = D.ZONES[zi].c; a = Sc.zoning || Sc.view === 'zones' ? 190 : 105; } else if (!own) { r = 196; g = 196; b = 226; a = 74; } else if (Sc.zoning === 2 && T.tile[i] === 1 && !S.road[i] && !S.bAt[i] && C.access(S, i % W, i / W | 0)) { r = 255; g = 250; b = 205; a = 120; } } // en zonage : la partie claire est à portée d'une rue
    if (Sc.radius && !th) { const x = i % W + .5, z = (i / W | 0) + .5, d = Math.hypot(x - Sc.radius.x, z - Sc.radius.z); if (d < Sc.radius.r) { const q = 1 - (d / Sc.radius.r) ** 2; r = lerp(r, 76, .8); g = lerp(g, 123, .8); b = lerp(b, 224, .8); a = Math.max(a, 40 + 120 * q); } }
    ov[i * 4] = r; ov[i * 4 + 1] = g; ov[i * 4 + 2] = b; ov[i * 4 + 3] = a;
  }
  G.setOverlay(ov); Sc.ovm = th || Sc.view === 'cantons' ? 2 : 1;
}
const voirie = () => { roads(); st.rl = []; for (let i = 0; i < N; i++) if (S.road[i]) st.rl.push(i); st.aero = S.count('aeroport'); dR = false; dB = true; lastB = -9; };
/* La liste de ce qui est posé, à jour même si rien n'a encore été dessiné (obstacles, scènes à pied) */
Sc.pret = function () { if (!S) return; if (dR) voirie(); if (dB) { statics(); dB = false; lastB = Sc.time; } };
Sc.dirty = function (all) { dB = true; if (all) dR = true; ovKey = ''; };

/* ---------- Entrée et boucle ----------------------------------------------------------------- */
Sc.goal = { x: 32, z: 40, view: 17, yaw: Math.PI / 4 };
Sc.attach = function (s) { S = s; Sc.S = s; Vie.reset(); Vie.cere = null; cars = []; walkers = []; boats = []; birds = []; balloons = []; crowd = null; block = null; fetes = []; rockets = []; sparks = []; terrain(); dB = dR = true; ovKey = ''; lastB = -9; const h = s.home || [32, 40]; Object.assign(Sc.goal, { x: h[0], z: h[1] }); Object.assign(G.cam, { x: h[0], z: h[1], view: Sc.goal.view, yaw: Sc.goal.yaw }); };
let wx = 0, wgoal = 0, wnext = 40;
Sc.frame = function (dt, speed) {
  if (!S) return; Sc.time += dt; C.now = () => Sc.time;
  const c = G.cam, g = Sc.goal, k = 1 - Math.exp(-dt * 9); g.x = clamp(g.x, 1, 63); g.z = clamp(g.z, 1, 63); g.view = clamp(g.view, 6.5, 62); c.x = lerp(c.x, g.x, k); c.z = lerp(c.z, g.z, k); c.view = lerp(c.view, g.view, k); c.yaw = lerp(c.yaw, g.yaw, 1 - Math.exp(-dt * 7)); if (Math.abs(c.yaw - g.yaw) < .001) c.yaw = g.yaw;
  if (Sc.nuit > 0) { const w = Sc.tod > .86 || Sc.tod < .10; if (!w && Sc.dayCycle) Sc.tod = (Sc.tod + dt * .16) % 1; else Sc.nuit -= dt; } else if (Sc.dayCycle && Sc.hour != null) { const w = todH(Sc.hour), gap = (w - Sc.tod + 1) % 1; Sc.tod = gap < .02 || gap > .98 ? w : (Sc.tod + Math.min(gap, dt * .16)) % 1; } else if (Sc.dayCycle && speed > 0) { const nightish = Sc.tod > .80 || Sc.tod < .24; Sc.tod = (Sc.tod + dt / (nightish ? 95 : 260)) % 1; } G.env.tod = Sc.fixTod != null ? Sc.fixTod : Sc.tod; G.env.season = (((S.t + S.day / 30 + 10) % 12) / 3); if (Sc.fixSeason != null) G.env.season = Sc.fixSeason;
  wnext -= dt * (speed > 0 ? 1 : 0); if (wnext < 0) { wgoal = wgoal ? 0 : Math.random() < (S.season === 1 ? .25 : .5) ? 1 : 0; wnext = wgoal ? 18 + Math.random() * 16 : 50 + Math.random() * 80; } wx += (wgoal - wx) * Math.min(1, dt * .25); G.env.weather = Sc.noRain ? 0 : wx;
  if (dR) voirie();
  if (dB && Sc.time - lastB > .12) { statics(); dB = false; lastB = Sc.time; } const key = Sc.view + '|' + Sc.zoning + '|' + (Sc.radius ? Sc.radius.x + ',' + Sc.radius.z + ',' + Sc.radius.r : '') + '|' + S.t; if (key !== ovKey) { overlay(); ovKey = key; }
  G.env.ov = G.fp.on ? 0 : Sc.ovm || 1; life(Math.min(dt, .05) * (G.fp.on ? 1 : speed > 0 ? Math.min(speed, 2) * .5 + .5 : .0)); G.render(Sc.time);
};
root.Scene = Sc;
})(window);
