/* ============================================================================
   FLORIN — L'emprunt de fondation, à l'écran
   Le panneau « Fondation », la première mensualité, le bilan une fois tout rendu.
   Les calculs sont dans pret.js : ici, on les montre.
   ========================================================================== */
(function (root) {
'use strict';
const E = root.Econ, D = root.Data, C = root.City, Sc = root.Scene, Ic = root.Icons, Ch = root.Charts, Au = root.Audio2, U = root.UI, Prog = root.Prog, F = root.Pret, P = root.Panels, { h, num, pct, kf, sg, btn } = U;
const VERT = '#168A66', GRIS = '#d9cfe6', OCRE = '#E39A12', autres = S => Prog.open(S, 'fn', 'prets'), mois = t => D.MONTHS[Math.floor(t + 1e-3) % 12], s = (n, a, b) => num(n) + ' ' + (n > 1 ? b || a + 's' : a);
const kv = l => h('dl.kv', l.filter(Boolean).map(([a, b, c]) => [h('dt' + (c ? '.tot' : ''), a), h('dd' + (c ? '.tot' : ''), b)])), kpi = l => h('div.kp', l.map(([n, v, d]) => h('div', h('small', n), h('b', v), d ? h('small', d) : null)));
/* Une barre partagée en morceaux, et dessous ce que vaut chacun */
function barre(l) { l = l.filter(q => q[2] > .5); const b = h('div'); Ch.stack(b, { parts: l.map(([c, n, v]) => ({ c, n, v })), fmt: kf, lab: false }); return h('div', b, h('div.leg', l.map(([c, n, v]) => h('div', h('i', { style: 'background:' + c }), h('span', n), h('b', kf(v)))))); }
/* Le principe, en trois images : le même dessin à l'accueil, dans le panneau et dans la visite */
U.trois = S => { const q = F.of(S), p = F.PARTS.find(x => x[0] === q.part) || F.PARTS[2]; return h('ol.trois', [['route', 'On bâtit', q.part ? 'La Caisse de l\'Archipel avance ' + p[2] + ' du prix. La cité paie le reste.' : 'La cité paie tout, sans emprunter.'], ['maison', 'On s\'installe', 'Chaque famille, chaque atelier achète son terrain. Cet argent fait baisser la dette.'], ['cal', 'On rembourse', 'Dès ' + mois(F.debut(q)) + ', une somme chaque mois, jusqu\'à ne plus rien devoir.']].map(([ic, t, x], i) => h('li', Ic.el(ic, 36), h('div', h('b', i + 1 + '. ' + t), h('small', x))))); };

/* ---------- Le panneau ---------------------------------------------------------------------------------- */
const V = P.dette;
P.dette = {
  sub: S => 'Dette totale : ' + kf(E.debtTotal(S.econ)) + (autres(S) ? ', soit ' + pct(S.econ.out.debtR, 0) + ' du PIB' : ''),
  tabs: S => { const o = autres(S); return [F.of(S) ? 'Fondation' : null, o ? 'Situation' : null, o ? 'Emprunter' : null, o ? 'Restructurer' : null]; }, // un onglet vide n'est pas encore ouvert
  draw(b, S, t) { if (t === 0 && F.of(S)) fondation(b, S); else V.draw(b, S, t - 1); }
};
function fondation(b, S) {
  const q = F.of(S), l = F.pret(S), e = S.econ, o = e.out, m = F.mens(S), li = F.ligne(S), pl = F.plan(S), rendu = q.vd + q.rem, now = F.now(S), loin = l && !(pl.n && pl.l[pl.n - 1].left < 1); if (!q.ouv) return bilan(b, S);
  if (q.tire < 1) { b.append(h('p', 'La cité démarre avec peu d\'argent. Plutôt que d\'attendre des années, elle emprunte pour bâtir, puis rend la somme avec ce que rapportent les habitants.'), h('div.box', U.trois(S)), part(S, li), lexique(q)); return; }
  b.append(kpi([['Reste à rendre', kf(F.du(S)), l ? 'taux ' + pct(l.rate) + ' par an' : 'plus rien'], l && l.pause > 0 ? ['Première mensualité', mois(now + l.pause), kf(m.p) + ' par mois'] : ['Mensualité', l ? kf(m.p) : 'aucune', !l ? '' : q.plan ? 'la moitié de vos gains' : 'jusqu\'au bout'], ['Dette soldée vers', loin ? 'dans longtemps' : l ? mois(now + pl.n) : 'c\'est fait', loin ? 'il faut gagner plus' : l ? 'an ' + (Math.floor((now + pl.n + 1e-3) / 12) + 1) + ', sans nouvel emprunt' : '']]));
  if (q.plan && l) b.append(h('div.box', { style: 'background:#ffe6ea' }, h('b', 'Plan de sauvetage. '), 'La Caisse prend la moitié de ce que gagne la cité, et vous laisse la moitié des terrains vendus. Servez-vous-en pour ouvrir des terrains : chaque famille qui s\'installe rapporte et allège la dette.'));
  if (l) mensualite(b, S, q, l, o, m, now); else b.append(h('div.box', { style: 'background:#e9f8ef' }, h('b', 'Vous ne devez plus rien. '), li > 1 ? 'La Caisse peut encore avancer ' + kf(li) + ' jusqu\'en ' + mois(q.t0 + F.LIM - .01) + '. Sans projet à payer, vous pouvez en rester là.' : 'L\'emprunt se ferme.', li > 1 ? h('div.row', { style: 'margin-top:10px' }, btn('Fermer l\'emprunt', () => { if (F.clore(S)) { U.hud(); U.draw(true); U.queue(); } }, 'pri')) : null));
  if (l) avance(b, S, l, pl); b.append(part(S, li));
  b.append(h('h3', 'Le chemin de la dette'), h('div.box', barre([[VERT, 'Déjà rendu', rendu], [F.C, 'Reste à rendre', F.du(S)], [GRIS, 'Encore disponible', li]]))); courbe(b, S, q, l, pl, now); detail(b, q); b.append(lexique(q, l));
}
/* La mensualité ouverte en deux, puis ce que la cité gagne en face */
function mensualite(b, S, q, l, o, m, now) {
  const gagne = Math.round(o.bal + (o.interest || 0)), net = gagne - Math.round(m.p), dif = l.pause > 0;
  b.append(h('h3', dif ? 'Rien à payer avant ' + mois(now + l.pause) : 'Votre mensualité, de l\'intérieur'));
  if (dif) b.append(h('div.box', h('p', { style: 'margin:0' }, 'La Caisse vous laisse le temps de vous installer. Mais l\'argent emprunté se loue dès le premier jour : ', h('b', kf(l.left * l.rate / 12) + ' d\'intérêts'), ' s\'ajoutent à la dette ce mois-ci.')));
  else b.append(h('div.box', barre([[F.C, 'Capital : la dette baisse', m.a], [OCRE, 'Intérêts : le prix de l\'attente', m.c]]), h('p.mut', { style: 'margin:8px 0 0' }, 'Les intérêts se comptent sur ce qui reste dû. La dette fond, ils fondent aussi, et chaque mois un peu plus de la mensualité va au capital.')));
  b.append(h('div.box', { style: 'background:' + (net >= 0 ? '#e9f8ef' : '#fff5d8') }, kv([['La cité gagne chaque mois', sg(gagne, kf)], [dif ? 'La mensualité prendra' : 'La mensualité', '−' + kf(m.p)], [dif ? 'Il restera' : 'Il reste', sg(net, kf), 1]]), h('p', { style: 'margin:8px 0 0' }, net >= 0 ? 'Vos recettes couvrent l\'emprunt. C\'est le signe d\'une dette que l\'on peut porter.' : S.econ.cash > -net * 3 ? 'Les recettes ne suffisent pas encore : la caisse complète. De nouveaux habitants, des champs et des ateliers combleront l\'écart.' : 'Attention : à ce rythme la caisse sera vide. Ouvrez des terrains, faites une pause dans les chantiers. ' + (q.rep < F.REP ? 'Si rien ne va, la Caisse attendra trois mois, à un taux plus haut.' : 'La Caisse n\'attendra plus.'))));
}
/* Rembourser d'avance : ce que l'on y gagne, calculé pour de vrai */
function avance(b, S, l, pl) {
  const c = Math.floor(S.econ.cash), ok = [50, 100, 200, 400].filter(x => x < l.left - 5 && x <= c).slice(-3); if (c >= l.left && l.left > .5) ok.push(l.left); b.append(h('h3', 'Rendre plus tôt'));
  if (!ok.length) { b.append(h('div.box', 'Dès que la caisse dépassera ' + kf(Math.min(50, Math.ceil(l.left))) + ', vous pourrez rendre une partie de la dette en avance, sans frais.')); return; }
  b.append(h('div.box', h('p', { style: 'margin:0 0 8px' }, 'Sans frais. Ce qui est rendu ne coûte plus d\'intérêts.'), ok.map(x => { const r = F.plan(S, x), tout = x >= l.left - .5, gm = pl.n - r.n, gi = pl.int - r.int; return h('div.row.av', btn(tout ? 'Tout rendre, ' + kf(x) : 'Rendre ' + kf(x), () => rendre(S, x), tout ? 'sm.pri' : 'sm'), h('small', num(gi, gi < 10 ? 1 : 0) + ' kƒ d\'intérêts en moins' + (gm > 0 && !tout ? ', fini ' + num(gm) + ' mois plus tôt' : ''))); }), h('small', { style: 'display:block;margin-top:8px' }, 'Gardez tout de même de quoi payer un imprévu et votre part du prochain chantier.')));
}
function rendre(S, x) { const y = F.rendre(S, x); if (!y) { Au.play('erreur'); return; } Au.play('piece'); U.toast(F.pret(S) ? kf(y) + ' rendus en avance. Il reste ' + kf(F.du(S)) + '.' : 'Vous avez tout rendu à la Caisse de l\'Archipel.', 'quest'); if (!F.pret(S) && F.ligne(S) < 1) F.clore(S); U.hud(); U.draw(); }
/* La part empruntée des prochains chantiers */
function part(S, li) {
  const q = F.of(S), seg = h('div.seg'); if (li < 1) return h('div.box', q.tire >= q.cap - 1 ? 'L\'emprunt est utilisé en entier. Les prochains chantiers se paient avec la caisse.' : 'La Caisse n\'avance plus d\'argent depuis ' + mois(q.t0 + F.LIM) + '. Les prochains chantiers se paient avec la caisse.');
  for (const [v, n] of F.PARTS) seg.append(h('button' + (v === q.part ? '.on' : ''), { type: 'button', 'aria-pressed': String(v === q.part), onclick: () => { Au.play('clic'); q.part = v; U.mark(); U.draw(); } }, n)); const x = D.B[S.count('mairie') ? 'ecole' : 'mairie'], r = F.partage(S, x.cost);
  return h('div', h('h3', 'Vos prochains chantiers'), h('div.box', h('p', { style: 'margin:0 0 8px' }, 'Quelle part emprunter sur les rues, les terrains et les bâtiments ?'), seg, h('p.mut', { style: 'margin:10px 0 0' }, 'Par exemple, « ' + x.n + ' », ' + kf(x.cost) + ' : ' + (r.emp > 0 ? kf(r.own) + ' de la caisse et ' + kf(r.emp) + ' empruntés : ' + F.dit(S, r.emp) + '.' : 'tout vient de la caisse.') + ' La Caisse peut encore avancer ' + kf(li) + ', jusqu\'en ' + mois(q.t0 + F.LIM - .01) + '. Les salaires, les plantes et l\'entretien ne s\'empruntent jamais.')));
}
/* Ce qu'on a dû, et ce qu'on devra si l'on n'emprunte plus */
function courbe(b, S, q, l, pl, now) {
  const T = [q.t0], A = [0]; q.hist.forEach((v, i) => { T.push(q.t0 + 1 + i); A.push(v); }); if (q.ouv) { if (now > T[T.length - 1] + .05) { T.push(now); A.push(0); } A[A.length - 1] = F.du(S); } else if (now > T[T.length - 1]) { T.push(now); A.push(0); } else A[A.length - 1] = 0; const B = A.map(() => null); if (l) { B[B.length - 1] = A[A.length - 1]; pl.l.forEach((r, i) => { T.push(now + 1 + i); A.push(null); B.push(r.left); }); } if (T.length < 3) return;
  const ser = [{ n: 'Dette', c: F.C, d: A }]; if (l) ser.push({ n: 'Si vous n\'empruntez plus', c: F.C, d: B, dash: 1 }); const xl = T.map(t => U.date(t));
  b.append(Ch.card('Dette, mois après mois', 'kƒ', { legend: ser.map(z => [z.c, z.n, z.dash]), draw: x => Ch.line(x, { x: T.map(t => mois(t)), xs: T, xl, fmt: v => num(v), tfmt: kf, xt: 6, min: 0, series: ser, label: 'Dette de fondation, mois après mois' }), table: () => [['Date', 'Dette', 'Prévision'], ...T.map((t, i) => [xl[i], A[i] == null ? '' : kf(A[i]), B[i] == null || A[i] != null ? '' : kf(B[i])])] }));
}
function detail(b, q) {
  b.append(h('div.duo', h('div.box', h('b', 'Ce que l\'emprunt a payé'), kv(Object.keys(F.POSTES).filter(k => q.po[k] > .5).map(k => [F.POSTES[k], kf(q.po[k])]))), h('div.box', h('b', 'Ce qui l\'a fait baisser'), kv([['Terrains vendus', kf(q.vd)], q.rem - q.ant > .5 ? ['Mensualités', kf(q.rem - q.ant)] : null, q.ant > .5 ? ['Rendu en avance', kf(q.ant)] : null]))));
}
const lexique = (q, l) => h('details.box.lex', h('summary', h('b', 'Les mots de l\'emprunt')), h('dl.mots', [['Capital', 'La somme empruntée, qu\'il faut rendre.'], ['Intérêts', 'Le loyer de cet argent, ' + pct(l ? l.rate : q.taux) + ' par an de ce qui reste dû.'], ['Mensualité', 'Ce que l\'on verse chaque mois : les intérêts d\'abord, le reste en capital.'], ['Différé', 'Les premiers mois sans rien payer. Les intérêts s\'ajoutent à la dette.'], ['Apport', 'La part que la cité paie elle-même. Sans apport, pas de prêt.']].map(([a, x]) => [h('dt', a), h('dd', x)])));

/* ---------- Une fois tout rendu --------------------------------------------------------------------------- */
const zones = S => { const n = {}; for (const b of Object.values(S.blds)) if (b.zt) n[b.zt] = (n[b.zt] || 0) + 1; return n; };
function legs(S) {
  const n = zones(S), R = (n.R1 || 0) + (n.R2 || 0) + (n.R3 || 0), l = []; if (R) l.push(s(R, 'maison')); if (n.A) l.push(s(n.A, 'champ')); if (n.I) l.push(s(n.I, 'atelier')); if (n.C) l.push(s(n.C, 'commerce')); const p = Object.keys(D.B).filter(k => S.count(k)).map(k => D.B[k].n.toLowerCase() + (S.count(k) > 1 ? ' (' + num(S.count(k)) + ')' : '')); return { l: l.length > 1 ? l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1] : l[0] || 'des rues', p: p.slice(0, 6).join(', ') + (p.length > 6 ? '…' : '') };
}
const comptes = q => [['Emprunté', kf(q.tire + q.po.sec)], ['Intérêts payés', kf(q.int), pct(q.int / Math.max(1, q.tire), 1) + ' de la somme'], ['Rendu en', num(Math.max(1, Math.round((q.fin || q.t0) - q.t0))) + ' mois']];
const sources = q => barre([[VERT, 'Terrains vendus aux habitants', q.vd], [F.C, 'Mensualités', q.rem - q.ant], [OCRE, 'Rendu en avance', q.ant]]);
function bilan(b, S) {
  const q = F.of(S); if (q.tire < 1) { b.append(h('div.box', 'Vous avez fondé la cité sans emprunter à la Caisse de l\'Archipel.')); return; }
  b.append(h('p', 'L\'emprunt de fondation est remboursé depuis ' + U.date(q.fin).toLowerCase() + '. Les rues et les maisons, elles, sont toujours là.'), kpi(comptes(q)), h('h3', 'D\'où est venu l\'argent'), h('div.box', sources(q))); courbe(b, S, q, null, null, q.fin); detail(b, q); if (!autres(S)) b.append(h('p.mut', 'D\'autres prêteurs se présenteront ' + Prog.quand(S, 'fn', 'prets') + '.')); b.append(lexique(q));
}

/* ---------- Deux fenêtres ---------------------------------------------------------------------------------- */
U.POP.pret = function (q) {
  const S = U.S, p = F.of(S), l = F.pret(S); if (!p) return;
  if (q.e === 'ech') {
    if (!l) return; const m = F.mens(S), g = Math.round(S.econ.out.bal + (S.econ.out.interest || 0)); m.p = Math.round(m.p); Au.play('cloche');
    U.dialog({ ic: 'dette', title: 'La première mensualité', sub: 'Caisse de l\'Archipel', text: 'Le délai est passé, il faut commencer à rendre. Ce mois-ci, ' + kf(m.p) + ' quitteront la caisse. En voici le contenu :', body: h('div', h('div.box', barre([[F.C, 'Capital : la dette baisse', m.a], [OCRE, 'Intérêts : le prix de l\'attente', m.c]])), h('p', { style: 'margin:0' }, 'La cité gagne ' + kf(Math.max(0, g)) + ' par mois. ' + (g >= m.p ? 'Elle peut payer, et il lui restera ' + kf(g - m.p) + '.' : 'Il manque ' + kf(m.p - g) + ', que la caisse complétera le temps que la cité grandisse.') + ' Quand vous aurez de l\'avance, vous pourrez rendre plus tôt.')), fin: [{ t: 'Voir l\'emprunt', f: () => U.open('dette', 0) }, { t: 'Compris', c: 'pri' }] }); return;
  }
  Au.play('gagne'); Sc.fete('feu', 10); U.deploie(true); const n = legs(S);
  U.dialog({ lg: 1, ic: 'star', title: S.name + ' ne doit plus rien', sub: 'Emprunt de fondation remboursé', text: 'La dette est partie, ce qu\'elle a permis de bâtir reste : ' + n.l + '.' + (n.p ? ' Et pour tout le monde : ' + n.p + '.' : ''), body: h('div', kpi(comptes(p)), h('div.box', h('b', 'D\'où est venu l\'argent'), sources(p)), h('p', { style: 'margin:0' }, 'Vous avez payé ' + kf(p.int) + ' d\'intérêts pour bâtir tout de suite plutôt qu\'attendre d\'avoir la somme. Le pari tient quand ce que l\'on bâtit rapporte plus que ce que coûte l\'emprunt. Votre réputation de payeur monte à ' + num(S.econ.credit.score) + '/100 : les prochains prêteurs la regarderont.')), fin: [{ t: 'Voir le détail', f: () => U.open('dette', 0) }, { t: 'Continuer', c: 'pri' }] });
};
void C;
})(window);
