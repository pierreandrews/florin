/* ============================================================================
   FLORIN — Graphiques (SVG), sans bibliothèque
   Couleurs : ordre fixe, contrôlé pour les daltonismes. Chaque graphique existe
   aussi en tableau. Un seul axe vertical par graphique.
   ========================================================================== */
(function (root) {
'use strict';
const NS = 'http://www.w3.org/2000/svg', Ch = {};
Ch.C = ['#E0506E', '#3D6FDB', '#E39A12', '#8A63D8', '#168A66'];
Ch.SECT = { tourisme: '#E0506E', commerce: '#3D6FDB', indus: '#E39A12', bureaux: '#8A63D8', agri: '#168A66', public: '#85779d', logement: '#b9aecb' };
Ch.GR = ['#E0506E', '#3D6FDB', '#E39A12', '#8A63D8'];
const INK = '#2b2140', MUT = '#6b5f82', GRID = '#e3dbee', BG = '#FBF8FD';
const s = (t, a, ...k) => { const e = document.createElementNS(NS, t); for (const q in a) e.setAttribute(q, a[q]); for (const c of k) if (c != null) e.append(c); return e; };
const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };
const num = (x, d) => x.toLocaleString('fr-FR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
Ch.num = num;
let tip; const showTip = (ev, rows, head) => { if (!tip) { tip = el('div', 'ctip'); document.body.append(tip); } tip.textContent = ''; if (head) tip.append(el('b', '', head)); for (const [c, n, v] of rows) { const r = el('div', 'ctr'); if (c) { const k = el('i'); k.style.background = c; r.append(k); } r.append(el('span', '', n), el('em', '', v)); tip.append(r); } tip.style.display = 'block'; const w = tip.offsetWidth, h = tip.offsetHeight; tip.style.left = Math.min(innerWidth - w - 8, Math.max(8, ev.clientX + 14)) + 'px'; tip.style.top = Math.max(8, Math.min(innerHeight - h - 8, ev.clientY - h - 10)) + 'px'; };
const hideTip = () => { if (tip) tip.style.display = 'none'; }; Ch.hideTip = hideTip; Ch.showTip = showTip;
const nice = (a, b, n) => { const r = b - a || 1, p = Math.pow(10, Math.floor(Math.log10(r / n))), m = r / n / p, st = (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p, t = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + 1e-9; v += st) t.push(Math.abs(v) < 1e-12 ? 0 : v); return t; };

/* Cadre commun : titre, légende, bascule tableau */
Ch.card = function (title, sub, opt) { // opt : legend [[couleur,nom]], draw(boîte), table() → [[…]]
  const c = el('figure', 'chart'), hd = el('figcaption'); const tt = el('div'); tt.append(el('strong', '', title)); if (sub) tt.append(el('small', '', sub)); hd.append(tt); const box = el('div', 'cbox');
  if (opt.table) { const b = el('button', 'lnk', 'Tableau'); b.type = 'button'; let on = false; b.onclick = () => { on = !on; b.textContent = on ? 'Graphique' : 'Tableau'; box.textContent = ''; if (on) box.append(Ch.table(opt.table())); else opt.draw(box); if (lg) lg.hidden = on; }; hd.append(b); }
  c.append(hd); let lg = null; if (opt.legend && opt.legend.length > 1) { lg = el('div', 'lgd'); for (const [col, n, dash] of opt.legend) { const k = el('span'); const i = el('i', dash ? 'dash' : ''); if (dash) i.style.borderColor = col; else i.style.background = col; k.append(i, document.createTextNode(n)); lg.append(k); } c.append(lg); } c.append(box); opt.draw(box); if (opt.note) c.append(el('p', 'cnote', opt.note)); return c;
};
Ch.table = function (rows) { const w = el('div', 'tw'), t = el('table'); rows.forEach((r, i) => { const tr = el('tr'); r.forEach((v, j) => tr.append(el(i && j ? 'td' : 'th', '', v))); t.append(tr); }); w.append(t); return w; };

/* Courbes : series [{n,c,d:[y],dash}], x : étiquettes */
Ch.line = function (box, o) {
  const W = o.w || 420, H = o.h || 150, L = o.left || 44, R = o.right || 12, T = 10, B = 20, n = Math.max(...o.series.map(q => q.d.length)); let lo = o.min != null ? o.min : Infinity, hi = o.max != null ? o.max : -Infinity; for (const q of o.series) for (const v of q.d) if (v != null && isFinite(v)) { if (o.min == null) lo = Math.min(lo, v); if (o.max == null) hi = Math.max(hi, v); } if (o.ref) { lo = Math.min(lo, o.ref.v); hi = Math.max(hi, o.ref.v); } if (!isFinite(lo)) { lo = 0; hi = 1; } if (hi - lo < 1e-9) { hi += Math.abs(hi) * .1 + 1e-3; lo -= Math.abs(lo) * .1; } const pad = (hi - lo) * .08; if (o.min == null) lo -= pad; if (o.max == null) hi += pad; if (o.zero && lo > 0) lo = 0;
  const X = i => L + (W - L - R) * (n < 2 ? .5 : (o.xs ? (o.xs[i] - o.xs[0]) / (o.xs[n - 1] - o.xs[0] || 1) : i / (n - 1))), Y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo)); const g = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'svg', role: 'img', 'aria-label': o.label || '' });
  let tl = null; for (const t of nice(lo, hi, o.ticks || 4)) { if (o.fmt(t) === tl) continue; tl = o.fmt(t); g.append(s('line', { x1: L, x2: W - R, y1: Y(t), y2: Y(t), stroke: GRID, 'stroke-width': 1 })); const x = s('text', { x: L - 6, y: Y(t) + 3.5, 'text-anchor': 'end', class: 'ax' }); x.textContent = o.fmt(t); g.append(x); }
  if (lo < 0 && hi > 0) g.append(s('line', { x1: L, x2: W - R, y1: Y(0), y2: Y(0), stroke: '#a99fbd', 'stroke-width': 1 }));
  const k = Math.max(1, Math.ceil(n / (o.xt || 6))); for (let i = 0; i < n; i += k) if (o.x[i] != null) { const x = s('text', { x: X(i), y: H - 5, 'text-anchor': i === 0 ? 'start' : i + k >= n ? 'end' : 'middle', class: 'ax' }); x.textContent = o.x[i]; g.append(x); }
  if (o.ref) { g.append(s('line', { x1: L, x2: W - R, y1: Y(o.ref.v), y2: Y(o.ref.v), stroke: MUT, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' })); const x = s('text', { x: L + 4, y: Y(o.ref.v) - 4, class: 'ax halo' }); x.textContent = o.ref.n; g.append(x); }
  if (o.vref != null) { const x = L + (W - L - R) * (o.vref.v - o.xs[0]) / (o.xs[n - 1] - o.xs[0] || 1); g.append(s('line', { x1: x, x2: x, y1: T, y2: H - B, stroke: MUT, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' })); const t = s('text', { x: x + (x > W * .7 ? -4 : 4), y: T + 8, 'text-anchor': x > W * .7 ? 'end' : 'start', class: 'ax' }); t.textContent = o.vref.n; g.append(t); }
  for (const q of o.series) { let d = '', pen = false; q.d.forEach((v, i) => { if (v == null || !isFinite(v)) { pen = false; return; } d += (pen ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); pen = true; }); g.append(s('path', { d, fill: 'none', stroke: q.c, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-dasharray': q.dash ? '5 4' : 'none' })); if (o.dots) q.d.forEach((v, i) => { if (v != null) g.append(s('circle', { cx: X(i), cy: Y(v), r: 3.5, fill: q.c, stroke: BG, 'stroke-width': 1.5 })); }); }
  const cr = s('line', { y1: T, y2: H - B, stroke: INK, 'stroke-width': 1, visibility: 'hidden' }); g.append(cr); const ds = o.series.map(q => { const c = s('circle', { r: 4, fill: q.c, stroke: BG, 'stroke-width': 2, visibility: 'hidden' }); g.append(c); return c; });
  const hit = s('rect', { x: L, y: 0, width: W - L - R, height: H, fill: 'transparent' }); g.append(hit); hit.addEventListener('pointermove', e => { const r = g.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * W; let i = 0, b = 1e9; for (let k = 0; k < n; k++) { const d = Math.abs(X(k) - px); if (d < b) { b = d; i = k; } } cr.setAttribute('x1', X(i)); cr.setAttribute('x2', X(i)); cr.setAttribute('visibility', 'visible'); o.series.forEach((q, j) => { const v = q.d[i]; if (v == null) ds[j].setAttribute('visibility', 'hidden'); else { ds[j].setAttribute('cx', X(i)); ds[j].setAttribute('cy', Y(v)); ds[j].setAttribute('visibility', 'visible'); } }); showTip(e, o.series.filter(q => q.d[i] != null).map(q => [q.c, q.n, (o.tfmt || o.fmt)(q.d[i])]), (o.xl || o.x)[i]); }); hit.addEventListener('pointerleave', () => { hideTip(); cr.setAttribute('visibility', 'hidden'); ds.forEach(c => c.setAttribute('visibility', 'hidden')); });
  box.append(g); return g;
};

/* Barres horizontales : rows [{n,v,c,t}] ; valeurs positives ou négatives */
Ch.bars = function (box, o) {
  const w = el('div', 'hbars'); const mx = o.max || Math.max(1e-9, ...o.rows.map(r => Math.abs(r.v))), neg = o.rows.some(r => r.v < -1e-9); for (const r of o.rows) { const l = el('div', 'hb'); l.append(el('span', 'hn', r.n)); const t = el('div', 'ht' + (neg ? ' neg' : '')), b = el('i'); const p = Math.min(1, Math.abs(r.v) / mx) * (neg ? 50 : 100); b.style.width = Math.max(.6, p) + '%'; b.style.background = r.c || (r.v < 0 ? '#E0506E' : o.c || '#168A66'); if (neg) { if (r.v < 0) { b.style.right = '50%'; b.className = 'l'; } else b.style.left = '50%'; } t.append(b); l.append(t, el('em', '', o.fmt(r.v))); l.addEventListener('pointermove', e => showTip(e, [[r.c || (r.v < 0 ? '#E0506E' : o.c || '#168A66'), r.n, (o.tfmt || o.fmt)(r.v)]], r.t)); l.addEventListener('pointerleave', hideTip); w.append(l); } box.append(w); return w;
};

/* Barre empilée 100 % : parts [{n,v,c}] */
Ch.stack = function (box, o) {
  const t = o.parts.reduce((a, p) => a + Math.max(0, p.v), 0) || 1, w = el('div', 'stk'); for (const p of o.parts) { if (p.v <= 0) continue; const i = el('i'); i.style.flex = (p.v / t) + ' 1 0'; i.style.background = p.c; const q = p.v / t; if (q > .11 && o.lab !== false) i.append(el('b', '', num(q * 100) + ' %')); i.addEventListener('pointermove', e => showTip(e, [[p.c, p.n, o.fmt(p.v) + ' (' + num(q * 100, 1) + ' %)']])); i.addEventListener('pointerleave', hideTip); w.append(i); } box.append(w); return w;
};
Ch.spark = function (d, c, w, h) { w = w || 84; h = h || 24; const g = s('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, class: 'spark', 'aria-hidden': 'true' }); if (d.length < 2) return g; let lo = Math.min(...d), hi = Math.max(...d); if (hi - lo < 1e-9) hi = lo + 1; g.append(s('path', { d: d.map((v, i) => (i ? 'L' : 'M') + (2 + (w - 6) * i / (d.length - 1)).toFixed(1) + ' ' + (h - 3 - (h - 6) * (v - lo) / (hi - lo)).toFixed(1)).join(''), fill: 'none', stroke: c || MUT, 'stroke-width': 2, 'stroke-linejoin': 'round' })); g.append(s('circle', { cx: w - 4, cy: h - 3 - (h - 6) * (d[d.length - 1] - lo) / (hi - lo), r: 2.5, fill: c || MUT })); return g; };
Ch.s = s; root.Charts = Ch;
})(window);
