/* Florin, pause pour lire. Quand un message mérite d'être lu ou qu'une réunion commence, le temps s'arrête tout seul, puis repart à la vitesse d'avant.
   Les fenêtres (palier, événement, cérémonie, vote) arrêtent déjà le temps : ici, on s'occupe de ce qui s'affiche sans fenêtre. */
(function (root) {
'use strict';
const L = root.Lire = { on: null, av: 0 };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/* Temps de lecture, en secondes : trois mots par seconde (environ 180 mots par minute), plus le temps de lever les yeux */
L.duree = t => clamp(1.8 + String(t).trim().split(/\s+/).length / 3, 3, 9);
/* Une étape de décompte. o : occupé par une fenêtre, un panneau ouvert depuis, ou la souris posée sur le message */
L.pas = function (q, dt, o) {
  if (o.pan) q.vu = 1; if (o.fen || o.pan) return false;
  if (q.vu && q.left > .8) q.left = .8; if (o.sur) return false; q.left -= dt; return q.left <= 0;
};
if (!root.UI || typeof document === 'undefined') { if (typeof module !== 'undefined') module.exports = L; return; }

const U = root.UI, h = U.h, Au = root.Audio2, Agd = root.Agd, D = root.Data, $ = id => document.getElementById(id), deja = {}, hm = H => { const x = Math.round((H % 24) * 60), a = Math.floor(x / 60), b = x % 60; return a + ' h' + (b ? ' ' + String(b).padStart(2, '0') : ''); };
let sur = false, elan = null;
const actif = () => root.Game.opt.lire !== 0 && U.S && !U.title && !U.pov && U.speed > 0 && !(root.Tuto && (root.Tuto.on || root.Tuto.calme));
function monte() {
  const e = $('lire'); if (e.firstChild) return e; e.addEventListener('click', ev => { if (ev.target.closest('button')) return; L.fin(); });
  const d = $('dr'); d.addEventListener('pointerover', ev => { if (ev.pointerType === 'mouse') sur = !ev.target.closest('#lire button'); }); d.addEventListener('pointerleave', () => { sur = false; }); return e;
}
/* k : « mot » (message), « carte » (dossier ou fiche), « rdv » (réunion) ; t : titre ; d : détail ; lu : texte à lire */
L.pause = function (k, t, d, lu) {
  if (!actif()) return false; const s = L.duree(lu || d || t), q = L.on; if (q) { q.left = Math.min(12, Math.max(q.left, 0) + s * .7); q.max = Math.max(q.max, q.left); q.vu = 0; if (k !== 'mot' && q.k === 'mot') { q.k = k; q.t = t; q.d = d; dessine(); } return true; }
  L.on = { k, t, d, left: s, max: s, pan: U.panel }; sur = false; dessine(); return true;
};
function dessine() {
  const q = L.on, e = monte(); e.textContent = ''; const i = h('i');
  e.append(h('div.lt', root.Icons.el('pause', 24), h('div', h('b', q.t), q.d ? h('small', q.d) : null)), h('div.jau', i), h('div.row', h('button.btn.sm.pri', { type: 'button', onclick: () => { Au.play('clic'); L.fin(); } }, 'Reprendre'), h('button.btn.sm', { type: 'button', onclick: () => { Au.play('clic'); U.setSpeed(0); } }, 'Rester en pause'))); e.hidden = false; $('dr').dataset.lit = q.k; elan = i; etat();
}
L.fin = function () { if (!L.on) return; L.on = null; elan = null; const e = $('lire'); e.hidden = true; e.textContent = ''; delete $('dr').dataset.lit; etat(); };
/* La fenêtre ou la carte a été ouverte ou écartée : il n'y a plus rien à attendre */
L.vu = () => { if (L.on) L.on.vu = 1; };
/* Les messages restent affichés tant que le temps est arrêté pour eux */
L.tient = () => !!L.on;
/* Boutons de vitesse : la pause s'allume, et la vitesse qui reprendra reste entourée */
let vue = ''; function etat() { const a = !!(U.S && !U.title && U.speed > 0 && (L.on || U.busy)), k = a + '|' + U.speed; if (k === vue) return; vue = k; const v = $('vit'); v.classList.toggle('auto', a); }
L.tick = function (dt) {
  const q = L.on; etat(); if (!q) return; if (!U.S || U.title || U.pov || !U.speed) return L.fin();
  if (L.pas(q, dt, { fen: U.busy, pan: U.panel && U.panel !== q.pan, sur })) { L.fin(); return; } if (!U.panel) q.pan = null; if (elan) elan.style.width = clamp(q.left / q.max, 0, 1) * 100 + '%';
};

/* ---------- Ce qui arrête le temps ----------------------------------------------------------------- */
/* Une alerte tombée pendant que le temps passe. La même alerte n'arrête pas le jeu deux fois en deux mois. */
L.alerte = function (t) { const S = U.S; if (!L.av || !S) return; const k = t.replace(/[\d\s.,]+/g, ' ').slice(0, 40), j = S.t * 30 + S.day; if (deja[k] != null && j >= deja[k] && j - deja[k] < 60) return; if (L.pause('mot', 'Le temps de lire', 'Une alerte vient de tomber.', t)) deja[k] = j; };
/* Un dossier sans fenêtre, ou une fiche « Comprendre » */
L.cartes = function () {
  const S = U.S; if (!S || !S.agd || !L.av) return; const l = S.agd.dos.filter(d => !d.seen && !d.lu); for (const d of l) { d.lu = 1; const q = Agd.DOS[d.q.k]; if (!q.pop) L.pause('carte', 'Un dossier vous attend', q.n(S, d.q), q.n(S, d.q) + ' ' + q.t(S, d.q)); }
  if (S.mail && S.mail.k === 'lex' && !S.mail.lu) { S.mail.lu = 1; const x = D.LEX.find(q => q.id === S.mail.id); if (x) L.pause('carte', 'Une idée à découvrir', x.n, x.n + ' ' + x.t.split(/(?<=\.) /)[0]); }
};
/* Une réunion prévue à l'agenda commence. Celles qui ouvrent une fenêtre (cérémonie, vote) arrêtent déjà le temps ; celles d'un adjoint se passent de vous. */
L.reunion = function (e) { const S = U.S, q = Agd.ACT[e.k]; if (!L.av || e.by || q.pop || e.k === 'repos') return; const n = Agd.label(S, e.k, e.a); L.pause('rdv', 'Votre rendez-vous commence', n + ', ' + hm(e.H) + ' à ' + hm(e.H + e.h), n); };
if (typeof module !== 'undefined') module.exports = L;
})(typeof window !== 'undefined' ? window : globalThis);
