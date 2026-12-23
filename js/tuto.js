/* ============================================================================
   FLORIN — Visite guidée et conseils au fil du jeu
   Le joueur fait, le jeu regarde : chaque étape se valide par un geste.
   ========================================================================== */
(function (root) {
'use strict';
const D = root.Data, C = root.City, Sc = root.Scene, Ic = root.Icons, Au = root.Audio2, U = root.UI, Prog = root.Prog, Agd = root.Agd, { h, btn } = U, $ = id => document.getElementById(id), T = { calme: false, on: false };
const QUI = 'Capucine Laurier', face = () => Ic.portrait(4271, '#8a63d8', 64, QUI, 'elue'); let box = null, spot = null, cur = null, i = 0, base = {}, done = 0, last = 0, rep = 0;
const zones = S => S.zone.reduce((a, z) => a + (z > 0 ? 1 : 0), 0), cam = () => [Sc.goal.x, Sc.goal.z, Sc.goal.view, Sc.goal.yaw], loin = () => cam().some((v, k) => Math.abs(v - base.cam[k]) > [1.2, 1.2, 1.5, .3][k]);

/* s : ce qu'on éclaire ; ok : le geste attendu, sinon un bouton « Suivant » */
const ETAPES = [
  { t: 'Bonjour ! Je dirige votre cabinet', x: () => 'Je m\'appelle ' + QUI + '. Quelques gestes suffisent pour prendre la cité en main, je vous les montre. Commencez par regarder autour de vous : glissez la carte, zoomez avec la molette ou deux doigts, tournez avec Q et E.', ok: () => loin(), b: 'Déplacez la carte' },
  { t: 'Loger du monde', x: 'Les habitants construisent eux-mêmes, à condition qu\'on leur ouvre des terrains. Ouvrez « Zones », choisissez les maisons, puis dessinez un rectangle le long d\'une rue.', s: () => document.querySelector('#cats button[title="Zones"]'), s2: () => U.tool ? null : !$('items').hidden && $('items').children[0], ok: S => zones(S) >= base.z + 4, b: 'Dessinez au moins quatre cases' },
  { t: 'Lire la demande', x: 'Ces barres disent ce qui manque. Vers le haut, on en réclame ; vers le bas, il y en a trop. L pour logements, C commerces, B bureaux, I industrie, A agriculture, T hôtels. Suivez-les et vos quartiers se rempliront.', s: () => $('dem'), av: () => { U.pick(null); U.cat(null); } },
  { t: 'Le temps passe', x: 'Un jour dure une minute, un mois une demi-heure. Les flèches accélèrent, la barre d\'espace met en pause, et vous pouvez construire pendant la pause. Passez en vitesse rapide.', s: () => $('vit'), ok: () => U.speed > 1, b: 'Choisissez une vitesse plus élevée' },
  { t: 'Instruire', x: 'Une cité sans école reste pauvre longtemps. Dans « Savoir », prenez l\'école et posez-la près des maisons : le cercle montre les rues desservies.', s: () => document.querySelector('#cats button[title="Savoir"]'), s2: () => U.tool ? null : !$('items').hidden && [...$('items').children].find(e => e._it.v === 'ecole'), ok: S => S.count('ecole') > base.e, b: 'Construisez une école' },
  { t: 'Vos comptes', x: 'La trésorerie, les habitants, leur moral, l\'emploi, l\'énergie et l\'eau tiennent sur cette ligne. Cliquez un chiffre pour en savoir plus. S\'il rougit, occupez-vous-en.', s: () => $('hud') },
  { t: 'Fixer les règles', x: 'Impôts, services, aides, normes : tout se règle dans « Budget et règles ». C\'est ici que se joue l\'économie de la cité.', s: () => document.querySelector('#nav button[aria-label="Budget et règles"]'), ok: () => U.panel === 'budget', b: 'Ouvrez le budget' },
  { t: 'Essayer une réforme', x: 'Bougez un curseur. Au bas du panneau, le Cabinet annonce l\'effet probable sur le PIB, l\'emploi, les comptes et le moral. Rien ne change tant que vous n\'appliquez pas la réforme, alors essayez.', s: () => $('panel'), av: () => { U.S.prog.vu.ibudget = 1; if (U.panel !== 'budget') U.open('budget', 0); }, ok: () => !!document.querySelector('#pf .cab') || U.panel !== 'budget', b: 'Bougez un curseur', lire: 1 },
  { t: 'Votre journée', x: 'Construire est libre. Décider prend des heures : elles sont écrites sur les boutons. Si vous êtes pris, la décision attend le créneau suivant. Le petit cœur mesure votre énergie.', s: () => $('jour'), av: () => U.close() },
  { t: 'Descendre dans la rue', x: 'La cité se visite à pied. Rien ne remplace une conversation sur le marché. Sortez, parlez à quelqu\'un, puis revenez avec « Rentrer ».', s: () => $('marche'), ok: () => base.pov && !root.Pov.on, b: 'Sortez de la mairie, puis revenez' },
  { t: 'Voir le cap', x: 'Ce panneau dit où vous allez : cinq âges, des objectifs, une vocation à choisir à chaque étape. Le reste s\'ouvrira peu à peu. Je reviendrai quand il y aura du nouveau. Bonne chance !', s: () => document.querySelector('#nav button[aria-label="Cap et progrès"]'), fin: 'Terminer la visite' }
];

function build() { if (box) return; spot = h('div', { id: 'spot', hidden: true }); box = h('div.fr', { id: 'tuto', hidden: true, role: 'dialog', 'aria-label': 'Visite guidée' }); document.body.append(spot, box); addEventListener('resize', pose); }
function cible() { if (!cur || U.tool && cur.s2) return null; const e = cur.s2 && cur.s2() || cur.s && cur.s(); if (!e || !e.getClientRects().length) return null; return e; }
function pose() {
  if (!cur || box.hidden) return; const e = cible(), W = innerWidth, H = innerHeight, bw = box.offsetWidth, bh = box.offsetHeight, m = 16; if (!e) { spot.hidden = true; box.style.left = Math.max(8, U.tool ? 88 : (W - bw) / 2) + 'px'; box.style.top = (U.tool ? 78 : Math.max(80, H * .2)) + 'px'; return; } const r = e.getBoundingClientRect(), p = 7; spot.hidden = false; spot.style.cssText = `left:${r.left - p}px;top:${r.top - p}px;width:${r.width + 2 * p}px;height:${r.height + 2 * p}px`;
  let x, y; if (r.top > H * .6) { x = r.left + r.width / 2 - bw / 2; y = r.top - bh - 26; } else if (r.bottom + bh + 30 < H && r.width > r.height * 1.6) { x = r.left + r.width / 2 - bw / 2; y = r.bottom + 26; } else if (r.right + bw + 30 < W) { x = r.right + 26; y = r.top - 10; } else { x = r.left - bw - 26; y = r.top - 10; } box.style.left = Math.min(W - bw - m, Math.max(m, x)) + 'px'; box.style.top = Math.min(H - bh - m, Math.max(m, y)) + 'px';
}
function show(q, foot) { build(); cur = q; box.textContent = ''; box.append(h('div.tth', face(), h('div', h('h4', q.t), h('p', typeof q.x === 'function' ? q.x(U.S) : q.x))), h('div.ttf', foot)); box.hidden = false; box.classList.remove('ok'); pose(); }
function hide() { if (box) { box.hidden = true; spot.hidden = true; } cur = null; }

function etape() {
  const S = U.S, q = ETAPES[i]; if (!q) return fin(true); if (q.av) q.av(); base = { cam: cam(), z: zones(S), e: S.count('ecole'), pov: 0 }; done = 0; S.tuto = Object.assign(S.tuto || {}, { i });
  show(q, [h('small', (i + 1) + ' sur ' + ETAPES.length), h('div.sp'), q.fin ? null : h('button.lnk', { type: 'button', onclick: () => fin() }, 'Passer la visite'), q.ok ? h('span.tag.y', { id: 'tuq' }, q.b) : btn(q.fin || 'Suivant', () => { i++; etape(); }, 'sm.pri')]);
}
function fin(ok) { hide(); T.on = T.calme = false; const S = U.S; S.tuto = Object.assign(S.tuto || {}, { i: 0, fin: 1 }); last = performance.now(); if (ok && !rep) { Au.play('gagne'); U.toast('Visite terminée. Les conseils continueront au fil du jeu.', 'quest'); } else if (!ok) U.toast('Visite interrompue. Vous pouvez la reprendre dans « Partie et réglages ».', 'info'); }
T.start = function (S, replay) { build(); rep = replay ? 1 : 0; i = !replay && S.tuto && S.tuto.i || 0; T.on = T.calme = true; U.close(); U.pick(null); U.cat(null); U.info(null); etape(); };
T.stop = () => { hide(); T.on = T.calme = false; };

/* ---------- Conseils donnés une seule fois, quand la situation se présente -------------------------- */
const nav = k => () => document.querySelector('#nav button[aria-label="' + U.NAV.find(n => n[0] === k)[2] + '"]');
const CONSEILS = [
  { id: 'dos', c: S => S.agd.dos.length, s: () => $('mail'), t: 'Un dossier vous attend', x: 'Une demande, une offre, une crise : vous avez une échéance. Passé le délai, l\'affaire se règle sans vous, rarement à votre avantage. Répondre prend une heure ou deux.' },
  { id: 'inv', c: S => S.agd.l.some(e => e.k === 'ceremonie'), s: () => $('jour'), t: 'Une cérémonie à l\'agenda', x: 'Vous prononcerez un discours. Dans « Agenda », vous pouvez le préparer deux heures avant : vous saurez alors ce que la salle a sur le cœur. Ce que vous direz sera jugé sur ce que les gens vivent.' },
  { id: 'eau', c: S => S.econ.out && (S.G.water < 1.02 || S.G.energy < 1.02), s: () => document.querySelector('#cats button[title="Énergie & eau"]'), t: 'L\'eau ou le courant manque', x: 'Sans eau ni électricité, les maisons se vident et les ateliers s\'arrêtent. Ajoutez un château d\'eau, une éolienne ou un champ solaire dans « Énergie & eau ».' },
  { id: 'cash', c: S => S.econ.out && S.econ.cash < 900 && S.econ.out.bal < 0, s: () => $('hud'), t: 'La caisse se vide', x: 'Vous dépensez plus que vous n\'encaissez. Trois issues : relever une recette, réduire une dépense, ou attirer des entreprises en ouvrant des zones d\'emploi. Les bâtiments publics coûtent chaque mois.' },
  { id: 'cho', c: S => S.econ.out && S.econ.out.u > .13 && S.t > 3, s: () => $('dem'), t: 'Trop de bras, pas assez de postes', x: 'Le chômage grimpe. Ouvrez des zones de commerces, d\'ateliers ou de fermes selon ce que réclament les barres de demande.' },
  { id: 'nrj', c: S => S.agd.en < 45, s: () => $('jour'), t: 'Vous tirez sur la corde', x: 'Votre énergie baisse. Sous 35, chaque décision prend une heure de plus ; plus bas, le médecin s\'en mêle. Évitez les soirées, reposez-vous le dimanche, ou nommez un adjoint.' },
  { id: 'adj', c: S => Agd.seats(S) > S.agd.ad.length, s: nav('agenda'), t: 'Un poste d\'adjoint est à pourvoir', x: 'Dans « Agenda », onglet Équipe, choisissez quelqu\'un. Il tranchera des dossiers et vous représentera aux cérémonies pendant que vous gouvernez.' },
  { id: 'labo', c: S => Prog.open(S, 'pan', 'labo') && S.prog.age === 2 && S.t - S.prog.ageT > 3 && !S.prog.lab.run && !S.prog.lab.done, s: nav('labo'), t: 'Vos prévisions sont floues', x: 'Le Cabinet raisonne avec des moyennes tirées des études. Votre cité peut réagir autrement. Le Laboratoire lance des expériences pour en avoir le cœur net.' },
  { id: 'graine', c: S => S.prog.gr.length > 0, s: nav('chemin'), t: 'Une graine retrouvée', x: 'Il s\'en cache dans les rues. Douze graines font pousser une rose des vents dans votre herbier.' }
];
/* Appelé quatre fois par seconde par la boucle du jeu */
T.tick = function () {
  const S = U.S; if (!S || U.title) return; if (T.on) { if (root.Pov.on) { base.pov = 1; box.hidden = spot.hidden = true; return; } const cache = U.busy; box.hidden = cache; if (cache) { spot.hidden = true; return; } pose(); const q = ETAPES[i]; if (q && q.ok && !done && q.ok(S)) { done = 1; Au.play('loi'); box.classList.add('ok'); const e = $('tuq'); if (q.lire) { if (e) e.replaceWith(btn('Suivant', () => { i++; etape(); }, 'sm.pri')); return; } if (e) { e.className = 'tag g'; e.textContent = 'Parfait'; } setTimeout(() => { if (!T.on) return; i++; etape(); }, 900); } return; }
  if (cur) { if (U.busy || root.Pov.on) { box.hidden = spot.hidden = true; } else { box.hidden = false; pose(); } return; } if (U.busy || root.Pov.on || U.panel || U.tool || root.Game.opt.cons === 0) return; const n = performance.now(); if (n - last < 25000) return; const v = S.tuto = S.tuto || {}; v.vu = v.vu || {}; for (const q of CONSEILS) if (!v.vu[q.id] && q.c(S)) { v.vu[q.id] = 1; last = n; Au.play('ouvre'); show(q, [h('small', 'Conseil'), h('div.sp'), h('button.lnk', { type: 'button', onclick: () => { root.Game.opt.cons = 0; root.Game.apply(); hide(); } }, 'Plus de conseils'), btn('Compris', () => { last = performance.now(); hide(); }, 'sm.pri')]); return; }
};
/* Nouvel âge : montrer ce qui vient de s'ouvrir */
T.age = function (a) { const l = Prog.OUV[a] || []; if (!l.length || root.Game.opt.cons === 0) return; setTimeout(() => { if (U.title || root.Pov.on) return; show({ s: () => $('nav'), t: 'De nouveaux outils', x: 'Votre rail s\'est agrandi : ' + l.map(k => U.NAV.find(n => n[0] === k)[2]).join(', ') + '. Chacun se présente à la première ouverture. Prenez-les un par un.' }, [h('div.sp'), btn('Compris', () => { last = performance.now(); hide(); }, 'sm.pri')]); }, 1400); };
root.Tuto = T; void C; void D;
})(window);
