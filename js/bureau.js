/* ============================================================================
   FLORIN — Le bureau du maire : la journée en cours, les dossiers, les séances
   Tout ce qui relie l'agenda (agenda.js) à l'écran. Complète ui.js.
   ========================================================================== */
(function (root) {
'use strict';
const E = root.Econ, D = root.Data, C = root.City, Agd = root.Agd, Dis = root.Dis, Prog = root.Prog, Mec = root.Mec, Sc = root.Scene, Ic = root.Icons, Ch = root.Charts, Au = root.Audio2, U = root.UI, { h, num, pct, kf, btn } = U, clamp = E.clamp, $ = id => document.getElementById(id);
const low = t => /^[A-ZÉ]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1), cap = t => t.charAt(0).toUpperCase() + t.slice(1), H = x => num(x, x % 1 ? 1 : 0) + ' h', POP = U.POP, hh = x => H(Math.round(x * 2) / 2);
U.heures = H;

/* ---------- Demander une décision ------------------------------------------------------------
   Libre : elle se règle tout de suite. Occupé : elle attend le prochain créneau, et le message
   propose de gagner du temps (ce soir, ou un adjoint).                                          */
U.act = function (k, a, o) { const S = U.S; o = o || {}; const r = Agd.ask(S, k, a || {}, o.ask); if (!r.ok) { Au.play('erreur'); if (r.late) plein(k, a || {}, r); else U.toast(r.no, 'warn'); } else suite(r, o); return r; };
U.tps = (k, a) => H(Agd.hours(U.S, k, a || {}));
/* Bouton qui coûte des heures : le prix en temps est écrit dessus */
U.btnT = function (t, k, a, c, o) { o = o || {}; const f = () => typeof a === 'function' ? a() : a || {}; return btn([t, h('i.tps', U.tps(k, f()))], () => { const r = U.act(k, f(), o); if (r.ok && o.tab) o.tab(); }, c, Object.assign({ title: 'Temps demandé : ' + U.tps(k, f()) + ' de votre journée' }, o.at)); };
function suite(r, o) {
  o = o || {}; if (r.now) { const q = r.r; if (q && q.ok === 0) { Au.play('refus'); U.toast(q.no, 'warn'); } else if (q && q.pop) U.queue(); else { if (r.e || o.snd) Au.play(q && q.snd || 'loi'); Sc.dirty(true); if (o.fin) o.fin(q); } } else if (r.e) { Au.play('clic'); inscrit(r.e); }
  U.hud(); U.refresh();
}
const place = (S, e) => { S.agd.l.push(e); S.agd.l.sort((x, y) => x.H - y.H); };
/* Changer l'heure ou la personne d'un rendez-vous déjà pris */
U.replan = function (e, o) { const S = U.S; if (e.go) return false; S.agd.l = S.agd.l.filter(x => x !== e); const r = Agd.ask(S, e.k, e.a, Object.assign({ until: e.until }, o)); if (!r.ok) { place(S, e); Au.play('erreur'); U.toast(r.no, 'warn'); U.refresh(); return false; } suite(r); return true; };
const soir = (S, e) => { const x = Agd.free(S, e.h, { plus: 1 }); return x != null && x < e.H - 1 && (e.until == null || x <= e.until) ? x : null; };
function inscrit(e) {
  const S = U.S, l = [], n = Agd.now(S); if (!e.by) { const x = soir(S, e); if (x != null) l.push({ t: cap(Agd.when(S, x)), d: 'Soir ou jour de repos : bien plus fatigant', f: () => U.replan(e, { plus: 1 }) }); const b = Agd.best(S, e.k, e.a, e.until); if (b && b.H < e.H - 1) l.push({ t: 'Confier à ' + b.ad.n.split(' ')[0], d: b.ad.n + ', ' + num(b.c * 100) + ' % de maîtrise', f: () => U.replan(e, { by: b.by }) }); }
  U.toast(e.n + (e.by ? ' : confié à ' + S.agd.ad[e.by - 1].n + ', ' : ' : inscrit ') + Agd.when(S, e.H) + '.', 'agd', l); void n;
}
/* L'agenda ne permet pas de répondre à temps : trois issues, dont aucune n'est gratuite */
function plein(k, a, r, until, again) {
  const S = U.S, l = [], hrs = Agd.hours(S, k, a), x = Agd.free(S, hrs, { plus: 1 }), go = o => { const q = Agd.ask(S, k, a, Object.assign({ until }, o)); if (q.ok) { if (again) again(); suite(q); } else U.toast(q.no, 'warn'); };
  if (x != null && (until == null || x <= until)) l.push({ t: 'Travailler ' + Agd.when(S, x), d: 'Soir ou jour de repos : bien plus fatigant', c: 'pri', f: () => go({ plus: 1 }) }); const b = Agd.best(S, k, a, until); if (b) l.push({ t: 'Confier à ' + b.ad.n, d: cap(Agd.when(S, b.H)) + '. Maîtrise du sujet : ' + num(b.c * 100) + ' %', f: () => go({ by: b.by }) });
  U.dialog({ ic: 'cal', title: 'L\'agenda est plein', text: r.no + (l.length ? '' : ' Personne ne peut s\'en charger d\'ici là. Déplacez un rendez-vous dans « Agenda ».'), ch: l, fin: [{ t: 'Ouvrir l\'agenda', f: () => U.open('agenda', 0) }, { t: 'Revenir' }] });
}

/* ---------- Un dossier à trancher --------------------------------------------------------------- */
U.dossier = function (d) {
  root.Lire.vu(); const S = U.S, q = Agd.DOS[d.q.k]; d.seen = 1; if (!Agd.valid(S, d)) { S.agd.dos = S.agd.dos.filter(x => x !== d); U.toast('Ce dossier n\'a plus d\'objet.', 'info'); return U.hud(); }
  const ch = q.ch(S, d.q); let pri = 0; U.dialog({ ic: q.ic(S, d.q), title: q.n(S, d.q), sub: 'Réponse attendue avant ' + Agd.when(S, d.until), text: q.t(S, d.q), ch: ch.map((c, i) => { const hr = c.self || c.h === 0 ? 0 : Agd.hours(S, 'dossier', { q: d.q, i }), at = hr ? Agd.free(S, hr) : null, off = !!c.off; const p = !pri && !off; if (p) pri = 1; return { t: c.t, d: c.d, off, c: p ? 'pri' : '', tag: c.self ? '' : hr ? H(hr) + (at != null && at > Agd.now(S) + .02 ? ', ' + Agd.when(S, at) : ', maintenant') : 'sans délai', f: () => tranche(d, i) }; }), fin: [{ t: 'Décider plus tard' }] });
};
function tranche(d, i) { const S = U.S, r = Agd.decide(S, d.id, i); if (r.ok) { if (r.e) suite(r); else { Au.play('loi'); U.hud(); U.refresh(); } return; } if (r.late) return plein('dossier', { q: d.q, i }, r, d.until, () => { S.agd.dos = S.agd.dos.filter(x => x !== d); }); Au.play('erreur'); U.toast(r.no, 'warn'); U.refresh(); }

/* ---------- Boîte de droite : le dossier le plus pressé et les fiches « Comprendre » -------------- */
let tk = ''; U.trayKey = () => { tk = ''; };
U.tray = function () {
  const S = U.S, e = $('mail'), l = S.agd.dos.slice().sort((a, b) => a.until - b.until), lex = S.mail && S.mail.k === 'lex' ? D.LEX.find(x => x.id === S.mail.id) : null, n = Agd.now(S), d = l[0], hl = d ? Math.max(0, d.until - n) : 0; const k = l.map(x => x.id).join() + '|' + (lex ? lex.id : '') + '|' + (d ? Math.ceil(hl / 4) : ''); if (k === tk) return; tk = k; e.textContent = ''; e.hidden = !d && !lex;
  if (d) { const q = Agd.DOS[d.q.k], p = clamp(hl / Math.max(1, d.until - (d.t0 || d.until - 72)), 0, 1); e.append(h('button.dosb', { type: 'button', onclick: () => { Au.play('ouvre'); U.dossier(d); } }, Ic.el(q.ic(S, d.q), 24), h('div', h('b', q.n(S, d.q)), h('small', 'Réponse avant ' + Agd.when(S, d.until)), h('div.jau', h('i', { style: 'width:' + p * 100 + '%;background:' + (p < .25 ? '#e8485c' : '#4c7be0') })))), h('div.row.mb', btn('Répondre', () => U.dossier(d), 'sm.pri'), l.length > 1 ? btn('Les ' + l.length + ' dossiers', () => U.open('agenda', 2), 'sm') : null)); }
  if (lex) { const done = () => { root.Lire.vu(); S.mail = null; tk = ''; U.tray(); }; e.append(h('div', { className: d ? 'lxs' : '' }, h('div.row', { style: 'flex-wrap:nowrap;align-items:flex-start' }, Ic.el('idee', 24), h('div', h('b', lex.n), h('small', lex.t.split(/(?<=\.) /)[0]))), h('div.row.mb', btn('Comprendre', () => { root.Panels.fiche = lex.id; done(); U.open('aide', 1); }, 'sm'), btn('Plus tard', done, 'sm')))); }
  U.badge('agenda', l.some(x => !x.seen) && U.panel !== 'agenda');
};

/* ---------- La journée en un coup d'œil ------------------------------------------------------------ */
let J = null, jk = ''; const CO = { rout: '#a99fbd', act: '#4c7be0', cer: '#f4b73f', repos: '#8fd26a' }; U.CO = CO;
const colE = e => !e ? CO.rout : e.k === 'ceremonie' ? CO.cer : e.k === 'repos' ? CO.repos : CO.act;
U.strip = function () {
  const S = U.S, q = S.agd, b = $('jour'); if (!q || !b) return; if (!J) { J = { t: h('b'), s: h('small'), bar: h('div.jb'), en: h('i'), enb: null }; J.enb = h('div.jen', Ic.el('coeur', 12), h('div.jau', J.en)); b.textContent = ''; b.append(h('button.jh', { type: 'button', title: 'Ouvrir l\'agenda', hidden: !Prog.open(S, 'fn', 'agenda'), onclick: () => { Au.play('ouvre'); U.open('agenda', 0); } }, h('div', J.t, J.s), J.bar, J.enb), h('button.jw', { hidden: !Prog.open(S, 'fn', 'marche'), type: 'button', id: 'marche', title: 'Descendre dans la rue', 'aria-label': 'Descendre dans la rue', onclick: () => { Au.play('clic'); root.Pov.walk(); } }, Ic.el('marche', 36), h('span', 'Sortir'))); }
  b.hidden = !Prog.open(S, 'fn', 'marche') && !Prog.open(S, 'fn', 'agenda'); b.classList.toggle('seul', !Prog.open(S, 'fn', 'agenda')); const n = Agd.now(S), T = Agd.T(S), hr = n - T * 24, l = Agd.busy(S, T, 0), c = l.find(x => x[0] <= n + 1e-6 && x[1] > n + 1e-6), nx = l.find(x => x[0] > n), off = Agd.off(S, T), dt = Agd.date(T); const slow = U.speed < 30; J.t.textContent = c ? (c[2] ? c[2].n : 'Parapheurs') : hr < 8 ? 'La journée commence à 8 h' : off ? (Agd.wd(T) === 6 ? 'Dimanche, repos' : 'Jour férié') : hr >= 18 && !nx ? 'Journée terminée' : 'Libre' + (nx ? ' jusqu\'à ' + H(nx[0] - T * 24) : ''); J.s.textContent = cap(Agd.WD[Agd.wd(T)]) + ' ' + (dt.d === 1 ? '1er' : dt.d) + (c ? ', pris jusqu\'à ' + hh((c[1] - n > 24 ? c[1] : c[1] - T * 24) % 24 || 24) : slow ? ', ' + Math.floor(hr) + ' h' : '');
  J.en.style.width = q.en + '%'; J.en.style.background = q.en > 60 ? '#3fa66b' : q.en > 34 ? '#f4b73f' : '#e8485c'; J.enb.title = 'Énergie : ' + num(q.en) + '/100. Sous 35, chaque décision prend une heure de plus.'; b.classList.toggle('al', q.en < 35);
  const T0 = slow ? T : T - Agd.wd(T), k = (slow ? 'j' : 's') + T0 + '|' + q.l.map(e => e.id + '.' + e.H + '.' + e.h).join() + '|' + Object.keys(q.skip).length + '|' + S.prog.age + q.ad.length; if (k !== jk) { jk = k; J.bar.textContent = ''; J.bar.className = 'jb' + (slow ? '' : ' sem'); const day = (x, w) => { const e = h('div', { className: 'jd' + (Agd.off(S, x) ? ' off' : '') }), z = H0 => (H0 - 8) / 15 * 100; for (const [a, d2] of Agd.SL) e.append(h('i.sl0', { style: `left:${z(a)}%;width:${z(d2) - z(a)}%` })); for (const [a, d2, ev] of Agd.busy(S, x, 0)) { const p = clamp(z(a - x * 24), 0, 100), r = clamp(z(d2 - x * 24), 0, 100); e.append(h('i.ev', { title: ev ? ev.n : 'Parapheurs', style: `left:${p}%;width:${Math.max(1, r - p)}%;background:${colE(ev)}` })); } if (w) e.title = Agd.WD[Agd.wd(x)]; return e; }; if (slow) J.bar.append(day(T), J.now = h('u')); else { for (let i = 0; i < 7; i++) J.bar.append(day(T0 + i, 1)); J.now = null; } } if (J.now) J.now.style.left = clamp((hr - 8) / 15 * 100, 0, 100) + '%'; else for (let i = 0; i < 7; i++) J.bar.children[i].classList.toggle('auj', T0 + i === T);
};
U.stripReset = () => { J = null; jk = ''; tk = ''; };

/* ---------- Séances : ce qui demande votre présence à l'écran ---------------------------------------- */
const run = (S, e, snd) => { const r = Agd.ACT[e.k].run(S, e.a); Au.play(snd || 'loi'); Sc.dirty(); U.hud(); U.refresh(); return r; }, rend = (S, e, x) => { Agd.finish(S, e.id, x || 1); U.hud(); U.refresh(); };
const imp = q => E.GROUPS.map((_, g) => ((q.m || {}).sat || 0) + ((q.m || {})['sat' + g] || 0));
const SE = {
  reforme(S, e) {
    const B = Object.assign({}, S.P, e.a.P), ch = Object.keys(B).filter(k => B[k] !== S.P[k]); if (!ch.length) return rend(S, e, .5); const i = root.Panels.impactOf(S, B), txt = ch.map(k => { const p = E.POLICY[k]; return k === 'subvS' ? 'Secteur aidé : ' + E.SECT_NAME[B[k]].toLowerCase() : p.n + ' : ' + U.val(p, S.P[k]) + ' → ' + U.val(p, B[k]); }).join(' ; ') + '.', al = root.Nego.alerte(S, B);
    U.council({ title: 'Réforme budgétaire', text: txt + (al ? ' ' + al : ''), v: C.reformVector(S.P, B), x: { impact: i.sat, cost: -i.d(o => o.bal) / Math.max(S.pop, 1) * 1000 }, ok: () => run(S, e), no: () => rend(S, e) });
  },
  loi(S, e) { const q = D.LAWS[e.a.id]; if (S.laws.includes(e.a.id)) return rend(S, e, .5); U.council({ title: q.n, text: q.d, v: q.v, x: { impact: imp(q), cost: q.cost }, ok: () => run(S, e), no: () => rend(S, e) }); },
  abroger(S, e) { const q = D.LAWS[e.a.id]; if (!S.laws.includes(e.a.id)) return rend(S, e, .5); U.council({ title: 'Abroger « ' + q.n + ' »', text: q.d, v: { e: -(q.v.e || 0), g: -(q.v.g || 0), o: -(q.v.o || 0) }, x: { impact: imp(q).map(x => -x), cost: -q.cost }, ok: () => run(S, e), no: () => rend(S, e) }); },
  ceremonie(S, e) {
    const O = root.Game.opt, a = e.a, c = Dis.CER[a.cer], ng = root.Nego.CER.test(a.cer); if (O.cer === 'pov') return root.Pov.cer(e); if (O.cer === 'vite') return ng ? table(S, e) : vite(S, e); Au.play('cloche'); const keep = h('input', { type: 'checkbox' }), sv = v => { if (keep.checked) { O.cer = v; root.Game.apply(); } };
    U.dialog({ ic: 'bull2', title: Dis.title(S, a), sub: 'Maintenant, ' + H(e.h) + ' prévues', text: Dis.why(S, a), body: h('p.mut', ng ? 'Pour chaque demande, vous pourrez accepter, contre-proposer ou refuser.' : c.g > .8 ? 'L\'occasion est grave. Le ton comptera autant que les mots.' : c.g < .2 ? 'On est venu pour s\'amuser. Personne n\'attend un cours d\'économie.' : 'Les habitants jugeront ce que vous dites à la lumière de ce qu\'ils vivent.'), ch: [{ t: 'Entrer en scène', d: ng ? 'À pied, à la première personne, jusqu\'à votre chaise. On se parle mieux avant de s\'asseoir' : 'À pied, à la première personne : la foule, la tribune, les conversations', c: 'pri', f: () => { sv('pov'); root.Pov.cer(e); } }, { t: ng ? 'Négocier au bureau' : 'Discours rapide', d: ng ? 'Les mêmes demandes et les mêmes réponses, sans la promenade' : 'Les mêmes choix, sans la promenade. L\'affaire est réglée en deux heures', f: () => { sv('vite'); ng ? table(S, e) : vite(S, e); } }, { t: 'Se faire excuser', d: 'Votre chaise restera vide', f: () => { S.agd.l = S.agd.l.filter(x => x !== e); Dis.missed(S, a); U.hud(); U.refresh(); } }] });
    const f = $('dial'); f.append(h('label.row', { style: 'margin-top:14px;font-size:13px' }, keep, 'Ne plus me demander (réglable dans « Partie et réglages »)'));
  }
};
let pick = null; addEventListener('keydown', ev => { if (!pick || !/^(Digit|Numpad)[1-9]$/.test(ev.code)) return; ev.preventDefault(); if (pick.pick) pick.pick(+ev.code.slice(-1) - 1); });
function vite(S, e) {
  const ses = Dis.begin(S, e.a), b = h('div.spq'), me = pick = {}; U.dialog({ lg: 1, ic: 'bull2', title: Dis.title(S, e.a), sub: 'Discours rapide', body: b }); root.Pov.speech(b, ses, { me, k: 'elu', done: () => { pick = null; const r = Dis.end(ses); Au.play(r.v > .35 ? 'loi' : r.v < -.25 ? 'refus' : 'clic'); b.textContent = ''; if (e.a.cer === 'rencontre' && !r.rien) return motsRen(S, e, ses, r, b); b.append(root.Pov.report(ses, r), h('div.fin', btn('Retour au bureau', () => { U.shut(); root.Pov.fin(e, 2); U.refresh(); }, 'pri'))); b.querySelector('.pri').focus({ preventScroll: true }); } });
}
/* La même négociation, sans la promenade */
function table(S, e) {
  const Po = root.Pov, s = root.Nego.begin(S, e.a), b = h('div.spq'), me = pick = {}; U.dialog({ lg: 1, ic: 'conseil', title: Dis.title(S, e.a), sub: 'Négociation au bureau', body: b });
  Po.table(s, { show: (q, l) => { b.textContent = ''; const op = h('div.op', l.map((x, i) => h('button.btn', { type: 'button', disabled: !!x.off, onclick: () => { Au.play('clic'); x.f(); } }, h('kbd', String(i + 1)), h('div', h('b', x.n), x.t ? h('small', x.t) : null)))); b.append(q.sj ? h('p.sj', q.sj.charAt(0).toUpperCase() + q.sj.slice(1)) : '', h('div.qu', Ic.face(q.k, q.s, 72), h('div', h('b', q.n), h('small', { style: 'display:block' }, q.m), h('p.tx', q.t))), q.pos ? Po.pos(q.pos) : '', q.c ? h('p.ctx', q.c) : '', op); me.pick = i => { if (l[i] && !l[i].off) { Au.play('clic'); l[i].f(); } }; const f = op.querySelector('button:not([disabled])'); f && f.focus({ preventScroll: true }); }, fait: r => Au.play(r.st === 'non' ? 'murmure' : 'loi'), done: () => { pick = null; const r = root.Nego.end(s); Au.play(r.g ? 'gagne' : 'refus'); b.textContent = ''; b.append(Po.compte(s, r), h('div.fin', btn('Retour au bureau', () => { U.shut(); Po.fin(e, 2); U.refresh(); }, 'pri'))); b.querySelector('.pri').focus({ preventScroll: true }); } });
}
/* Un mot avec chaque maire, sans la promenade */
function motsRen(S, e, ses, r, b) {
  const l = e.a.d.ids.filter(id => S.riv.ren.mot[id] == null), fin = () => { b.textContent = ''; b.append(root.Pov.report(ses, r), h('div.fin', btn('Retour au bureau', () => { U.shut(); root.Pov.fin(e, 3); U.refresh(); }, 'pri'))); b.querySelector('.pri').focus({ preventScroll: true }); };
  const go = i => { const id = l[i]; if (!id) return fin(); const m = root.Riv.MOT[id], c = D.CITIES[id], nx = () => go(i + 1); b.textContent = ''; b.append(h('p.mut', 'Un mot avec chaque maire, ' + (i + 1) + ' sur ' + l.length), h('div.qu', Ic.portrait(c.n.length * 977 + c.leader.length * 31, c.c, 72, c.leader, 'elu'), h('div', h('b', c.leader + ', ' + c.n), h('p.tx', m.t))), h('div.op', m.o.map((o, k) => btn([h('div', h('b', o[0]), h('small', '« ' + o[1] + ' »'))], () => { const x = root.Riv.dire(S, id, k); b.textContent = ''; b.append(h('div.qu', Ic.portrait(c.n.length * 977 + c.leader.length * 31, c.c, 72, c.leader, 'elu'), h('div', h('b', c.leader), h('p.tx', x ? x[3] : ''))), h('div.fin', btn(i + 1 < l.length ? 'Au suivant' : 'Conclure', nx, 'pri'))); b.querySelector('.pri').focus({ preventScroll: true }); }))), h('div.fin', btn('Passer', fin, 'sm'))); b.querySelector('.op button').focus({ preventScroll: true }); }; go(0);
}
POP.agd = q => { const S = U.S, e = S.agd.l.find(x => x.id === q.id); if (e && SE[e.k]) SE[e.k](S, e); };

/* ---------- Grands moments ------------------------------------------------------------------------------- */
POP.age = function () {
  const S = U.S, q = S.prog, a = q.age + 1, A = D.AGES[a], V = D.VOC[a]; if (!A || !V) { q.ask = 0; return; } q.ask = 1; Au.play('gagne'); const nv = D.PAL.filter(p => p.age === a), sl = Object.keys(Prog.SLI).filter(k => Prog.SLI[k] === a);
  const go = v => { U.shut(); Prog.passAge(S, v.id); U.nav(true); Sc.fete('feu', 14); Au.play('gagne'); U.hud(); U.close(); };
  U.dialog({ lg: 1, ic: 'star', title: S.name + ' devient ' + ({ 2: 'une ville', 3: 'une cité', 4: 'une métropole', 5: 'une légende' })[a], sub: 'Âge ' + a + ' sur 5 : ' + A.n, text: A.d + ' Quelle sera sa vocation ? Ce choix est définitif.', body: h('div', h('div.voc', V.map(v => h('button.card', { type: 'button', onclick: () => go(v) }, Ic.el(v.ic, 48), h('h4', v.n), h('p', v.d), h('p.up', v.pro), h('p.dn', v.con)))), nv.length || sl.length ? h('p.mut', (nv.length ? 'Nouveaux paliers, un par un : ' + nv.map(p => low(p.n)).join(', ') + '. ' : '') + (sl.length ? 'Nouveaux leviers dès maintenant : ' + sl.map(k => low(E.POLICY[k].n)).join(', ') + '.' : '')) : null, h('p.mut', 'La cité reçoit ' + kf(Math.round(S.econ.gdpS * .5)) + ' pour fêter l\'événement.')), fin: [{ t: 'Y réfléchir', f: () => U.toast('Vous pourrez choisir quand vous voudrez, dans « Cap et progrès ».', 'quest') }] });
};
/* Palier atteint : dire ce qui s'ouvre, puis proposer la leçon */
POP.palier = function (q) {
  const S = U.S, p = Prog.pal(q.id); if (!p) return; U.deploie(true); Au.play('gagne'); if (root.Game.opt.cons === 0) { U.toast('Palier atteint : ' + p.n + '. ' + p.d, 'pal'); root.Lire.pause('mot', 'Nouveau palier', p.n, p.n + ' ' + p.d); return; } const nx = Prog.next(S), k = D.PAL.indexOf(p) + 1;
  U.dialog({ ic: p.ic, title: p.n, sub: 'Palier ' + k + ' sur ' + D.PAL.length + (p.pop ? ', ' + num(S.pop) + ' habitants' : ''), text: p.d, body: h('div', h('div.ouv', p.l.map(t => h('span.tag.g', t))), nx ? h('p.mut', 'Le suivant s\'ouvrira ' + Prog.quandPal(S, nx) + '.') : h('p.mut', 'C\'était le dernier. La cité est entre vos mains.')), fin: [{ t: 'Je me débrouille', f: () => root.Tuto.vu(p.id) }, { t: 'Montrez-moi', c: 'pri', f: () => root.Tuto.lecon(p.id) }] });
};
POP.krach = q => { const S = U.S; Au.play('refus'); U.dialog({ ic: 'baisse', title: 'Le marché immobilier se retourne', text: 'Les prix montaient parce qu\'ils montaient. Ils baissent maintenant pour la même raison. Les ménages endettés réduisent leurs achats, les chantiers s\'arrêtent.', body: h('div.kp', h('div', h('small', 'Surévaluation corrigée'), h('b', pct(q.sev, 0))), h('div', h('small', 'Crédit immobilier'), h('b', pct(q.cr, 0) + ' du PIB')), h('div', h('small', 'Durée probable'), h('b', '4 ans'))), fin: [{ t: 'Voir le marché', f: () => U.open('eco', 4) }, { t: 'Prendre note', c: 'pri' }] }); void S; };
POP.epifin = () => { const S = U.S, e = S.mec.epL; if (!e) return; Au.play('cloche'); U.dialog({ ic: 'coeur', title: 'L\'épidémie est terminée', text: e.dead / S.pop < .002 ? 'La cité a tenu. On vous le dit dans la rue, et on le pense.' : e.dead / S.pop > .004 ? 'Le bilan est lourd. Chaque quartier a ses absents.' : 'La vie reprend, un peu plus prudente.', body: h('div.kp', h('div', h('small', 'Durée'), h('b', num(e.d) + ' jours')), h('div', h('small', 'Habitants touchés'), h('b', pct(clamp(e.touch, 0, 1), 0))), h('div', h('small', 'Décès'), h('b', num(e.dead)))), fin: [{ t: 'Tourner la page', c: 'pri' }] }); };
POP.labo = () => { const S = U.S, r = S.prog.lab.pub[0]; if (!r) return; const q = E.HID[r.k]; Au.play('gagne'); const up = r.m > r.m0 + r.sd * .3, dn = r.m < r.m0 - r.sd * .3; U.dialog({ ic: 'labo', title: 'Résultat de l\'expérience', sub: Prog.EXP[r.k].n, body: h('div', root.Panels.croit(S, r.k, r), h('p.txt', up ? 'L\'effet mesuré est plus fort qu\'attendu. ' + q.z + '.' : dn ? 'L\'effet mesuré est plus faible qu\'attendu. ' + q.a + '.' : 'La mesure confirme ce que le Cabinet pensait.', ' Les prévisions de vos réformes en tiennent compte dès maintenant.')), fin: [{ t: 'Ouvrir le Laboratoire', f: () => U.open('labo', 1) }, { t: 'Continuer', c: 'pri' }] }); };
{ const el = POP.election; POP.election = function (q) { el(q); if (!q.vt) return; const d = $('dial').querySelector('.stk'); if (d) d.after(h('div.box', h('small', 'Ce qui a fait ce score, en points autour de 50'), h('dl.kv', { style: 'margin-top:6px' }, Object.entries(q.vt).map(([n, v]) => [h('dt', n), h('dd', (v > 0 ? '+' : v < 0 ? '−' : '') + num(Math.abs(v), 1))])))); }; }

/* File d'attente : séances et annonces d'abord, puis les dossiers importants, une seule fois chacun */
U.queue = function () {
  const S = U.S; if (U.busy || U.title || U.pov || !S || root.Tuto && root.Tuto.calme) return; const q = S.queue.shift(); if (q) { if (Agd.DOS[q.k]) { Agd.put(S, q); return; } if (POP[q.k]) POP[q.k](q); return; }
  const d = S.agd.dos.find(x => !x.seen && Agd.DOS[x.q.k].pop); if (d) { d.seen = 1; if (!Agd.valid(S, d)) return; Au.play('alerte'); U.dossier(d); }
};
void Ch; void Mec;
})(window);
