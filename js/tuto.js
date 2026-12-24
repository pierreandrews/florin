/* ============================================================================
   FLORIN — Visite guidée et conseils au fil du jeu
   Le joueur fait, le jeu regarde : chaque étape se valide par un geste. La visite du début
   tient en sept étapes ; chaque palier (paliers.js) apporte ensuite sa propre leçon.
   ========================================================================== */
(function (root) {
'use strict';
const D = root.Data, C = root.City, Sc = root.Scene, Ic = root.Icons, Au = root.Audio2, U = root.UI, Prog = root.Prog, Agd = root.Agd, { h, btn } = U, $ = id => document.getElementById(id), T = { calme: false, on: false };
const QUI = 'Capucine Laurier', face = () => Ic.portrait(4271, '#8a63d8', 64, QUI, 'elue'); let box = null, spot = null, cur = null, i = 0, base = {}, done = 0, last = 0, rep = 0;
const cam = () => [Sc.goal.x, Sc.goal.z, Sc.goal.view, Sc.goal.yaw], loin = () => cam().some((v, k) => Math.abs(v - base.cam[k]) > [1.2, 1.2, 1.5, .3][k]);

/* ---------- La visite du début : la première maison, une rue, des voisins ----------------------------------------- */
const cat = n => () => document.querySelector('#cats button[title="' + n + '"]'), nav = k => () => document.querySelector('#nav button[aria-label="' + U.NAV.find(n => n[0] === k)[2] + '"]'), outil = v => () => U.tool ? null : !$('items').hidden && [...$('items').children].find(e => e._it.v === v), zi = id => D.ZONES.findIndex(z => z && z.id === id), rues = S => S.road.reduce((a, r) => a + (r ? 1 : 0), 0), compte = (S, l) => S.zone.reduce((a, z) => a + (l.includes(z) ? 1 : 0), 0), nb = (S, c) => Object.keys(D.B).filter(k => D.B[k].cat === c).reduce((a, k) => a + S.count(k), 0), cout = c => Math.min(...Object.keys(D.B).filter(k => D.B[k].cat === c).map(k => D.B[k].cost));
/* s : ce qu'on éclaire ; s2 : la cible suivante, une fois le menu ouvert ; ok : le geste attendu, sinon un bouton « Suivant » ;
   plus : si l'étape coûte trop cher pour l'instant, on peut la remettre à plus tard */
const ETAPES = [
  { t: 'Bonjour ! Je dirige votre cabinet', x: () => 'Je m\'appelle ' + QUI + '. Enfin, quand il y en aura un : pour l\'instant, il y a une prairie, vous et moi. Cherchons un bel endroit. ' + (matchMedia('(pointer:coarse)').matches ? 'Glissez la carte ; à deux doigts, zoomez et tournez.' : 'Glissez la carte, zoomez, tournez avec A et E.'), ok: () => loin(), b: 'Déplacez la carte' },
  { t: 'La première maison', x: 'Près de l\'eau, à l\'orée du bois, au milieu des fleurs : c\'est vous qui choisissez. Ouvrez « Zones », prenez les maisons et cliquez sur la carte. Un chemin se tracera tout seul devant la porte.', s: cat('Zones'), s2: outil(1), ok: S => !S.fond || !!S.fond.ne, b: 'Posez la première maison' },
  { t: 'Un chemin', av: () => { U.pick(null); U.cat(null); }, x: 'Et voilà, le calendrier démarre. Une famille est en route. Prolongez le chemin pour en accueillir d\'autres : ouvrez « Voirie », prenez le chemin et glissez. C\'est la règle d\'or : rien ne se bâtit à plus de deux cases d\'un chemin, ni maison, ni champ, ni usine.', s: cat('Voirie'), s2: outil(1), ok: S => rues(S) >= base.ro + 4, b: 'Tracez quatre cases de chemin' },
  { t: 'Des voisins', av: () => { U.pick(null); U.cat(null); }, x: 'Les familles bâtissent elles-mêmes, à condition qu\'on leur ouvre des terrains. Revenez dans « Zones » et dessinez un rectangle de maisons le long du chemin, dans la partie claire. Une famille vient s\'il y a un toit libre et de quoi manger.', s: cat('Zones'), s2: outil(1), ok: S => compte(S, [1]) >= base.R + 4, b: 'Dessinez au moins quatre cases' },
  { t: 'D\'où vient cet argent ?', av: () => { U.pick(null); U.cat(null); }, x: S => { const q = root.Pret.of(S); return 'Pas de votre poche : la Caisse de l\'Archipel en a avancé ' + (q && q.part ? 'les trois quarts' : 'une partie') + '. Cette jauge dit ce que vous lui devez. À chaque famille qui s\'installe, elle descend, car la famille achète son terrain. ' + (q ? 'Dès ' + D.MONTHS[Math.floor(q.t0 + q.gr) % 12] + ', vous rendrez le reste, un peu chaque mois.' : ''); }, s: () => document.querySelector('#hud .st[title^="Dette"]') || $('hud'), si: S => !!root.Pret.of(S) },
  { t: 'Le temps passe', av: () => { U.pick(null); U.cat(null); }, x: () => 'Un jour dure ' + U.mn(U.jour()) + ', un mois ' + U.mn(U.jour() * 30) + '. Rien ne presse : construisez, regardez. Si vous attendez quelque chose, accélérez. La barre d\'espace met en pause, et on construit aussi pendant la pause. Quand il y a quelque chose à lire, le temps s\'arrête tout seul, puis repart.', s: () => $('vit'), ok: () => U.speed > 1, b: 'Essayez une vitesse plus élevée' },
  { t: 'La suite viendra en son temps', av: () => U.setSpeed(1), x: S => { const n = Prog.next(S); return 'Pas de champs, pas de mairie, pas d\'impôts : tout cela arrivera avec les habitants.' + (n && n.pop ? ' Prochain palier à ' + n.pop + ' habitants : « ' + n.n + ' ».' : '') + ' À chaque nouveauté, je reviendrai vous la montrer. Ce panneau annonce ce qui vient. Bonne chance !'; }, s: nav('chemin'), fin: 'Au travail' }
];
/* ---------- Une courte leçon à chaque palier ------------------------------------------------------------ */
const chere = c => S => S.econ.cash < cout(c) * 1.02;
const ouvre = (id, t) => () => { if (U.panel !== id || t) U.open(id, t || 0); };
const LECON = T.LECON = {
  champs: [
    { t: 'Des champs', x: 'Une nouvelle barre, A : on réclame de quoi manger. Dans « Zones », prenez l\'agriculture et dessinez quelques cases à deux cases au plus d\'un chemin. La cueillette nourrit vingt-deux personnes. Au-delà, chaque champ en nourrit trois de plus.', s: cat('Zones'), s2: outil(zi('A')), ok: S => compte(S, [zi('A')]) >= base.A + 3, b: 'Dessinez trois cases de champs' }
  ],
  ateliers: [
    { t: 'Des ateliers', x: 'La barre I compte les métiers qui manquent. Un atelier occupe plus de monde qu\'un champ, mais il fume : gardez cinq ou six cases entre lui et les chambres. Il lui faut aussi un chemin. Pour savoir ce qui retient une usine ou une famille, cliquez sur les barres : tout est expliqué.', s: cat('Zones'), s2: outil(zi('I')), ok: S => compte(S, [zi('I')]) > base.I, b: 'Dessinez une case d\'industrie' }
  ],
  mairie: [
    { t: 'Un toit pour décider', x: () => 'Ouvrez « Mairie » et posez l\'hôtel de ville au bord d\'un chemin, là où vous imaginez le centre. Il coûte ' + U.kf(D.B.mairie.cost) + ' et demande un carré libre de deux cases sur deux. Si tout est réservé, libérez de la place avec « Démolir ». C\'est de là que vous sortirez à pied, et c\'est là que l\'on viendra vous voir : le palier suivant en dépend.', s: cat('Mairie'), s2: outil('mairie'), ok: S => S.count('mairie') > 0, b: 'Construisez la mairie', plus: S => S.econ.cash < D.B.mairie.cost }
  ],
  jardins: [
    { t: 'Un peu de vert', x: 'Les arbres et les fleurs ne servent à rien, sauf à donner envie de rester. Ouvrez « Jardins », choisissez une plante et posez-la sur un terrain libre. Les cases colorées sont réservées aux maisons, aux champs et aux ateliers.', s: cat('Jardins'), s2: () => U.tool || $('items').hidden ? null : [...$('items').children].find(e => e._it.k === 'plante'), ok: S => S.stats.planted >= base.pl + 2 || nb(S, 'vert') > base.vert, b: 'Plantez deux arbres ou fleurs' },
    { t: 'Le moral des habitants', av: () => { U.pick(null); U.cat(null); }, x: 'Cette jauge vient d\'apparaître : la satisfaction, sur cent. Un clic dessus montre ce qui plaît et ce qui fâche. Sous 42, on commence à faire ses valises.', s: () => document.querySelector('#hud .st[title="Satisfaction moyenne"]') },
    { t: 'Descendre dans la rue', x: 'La cité se visite à pied, à hauteur d\'habitant. Sortez, parlez à quelqu\'un, puis revenez avec « Rentrer ». On apprend plus en dix minutes de marché qu\'en une heure de tableaux.', s: () => $('marche'), ok: () => base.pov && !root.Pov.on, b: 'Sortez de la mairie, puis revenez', plus: () => true }
  ],
  voisins: [
    { t: 'Votre journée a des heures', x: 'Construire est libre. Rencontrer, négocier ou parler en public prend des heures, et la journée en compte trois tranches. Cette barre les montre ; le petit cœur mesure votre énergie.', s: () => $('jour') },
    { t: 'Six cités vous regardent', x: 'Elles commercent, elles se jalousent, et personne ne s\'est encore présenté. Ouvrez « Cités voisines » : c\'est à vous d\'écrire les invitations.', s: nav('voisins'), ok: () => U.panel === 'voisins', b: 'Ouvrez « Cités voisines »' },
    { t: 'Organiser la rencontre', av: () => { if (U.panel !== 'voisins') U.open('voisins', 0); }, x: 'Choisissez les invités, la formule, le sujet et le jour. Sous chaque maire, une phrase dit à quoi il ou elle est sensible : trouvez ce qui plaira au plus grand nombre.', s: () => $('panel'), ok: S => S.riv.ren.st > 0, b: 'Envoyez les invitations', plus: () => true },
    { t: 'Le jour venu', av: () => U.close(), x: S => S.riv.ren.st === 1 ? 'La rencontre est inscrite à votre agenda. Préparez votre discours d\'ici là : deux heures de travail, et vous saurez ce que la salle a en tête. Ensuite, un mot à chaque maire.' : 'Prenez votre temps, mais pas trop : au bout de quelques mois, vos voisins se réuniront sans vous.', s: nav('agenda') }
  ],
  ecole: [
    { t: 'Une école', x: () => 'Une cité sans école reste pauvre longtemps. Dans « Savoir », prenez l\'école et posez-la près des maisons : le cercle montre les rues desservies. Elle coûte ' + U.kf(D.B.ecole.cost) + ', puis un peu chaque mois.', s: cat('Savoir'), s2: outil('ecole'), ok: S => S.count('ecole') > base.e, b: 'Construisez une école', plus: S => S.econ.cash < D.B.ecole.cost },
    { t: 'On vous attend pour le ruban', av: () => { U.pick(null); U.cat(null); }, x: 'Quand un bâtiment public ouvre, on vous invite à l\'inaugurer. Y aller prend quatre heures et vous devrez parler. Un bon discours se retient, un mauvais aussi.', s: () => $('jour') }
  ],
  courrier: [
    { t: 'Le courrier', x: 'Demandes, offres, querelles : chaque dossier s\'affiche à droite avec une échéance. Répondre prend une heure ou deux. Passé le délai, l\'affaire se règle sans vous, rarement à votre avantage.', s: () => $('mail').hidden ? $('jour') : $('mail') },
    { t: 'Le journal et les fiches', x: 'Tout ce qui se passe est noté dans « Journal et objectifs ». De temps en temps, une fiche « Comprendre » vous expliquera ce que vous êtes en train de vivre, avec les chiffres de chez vous.', s: nav('journal'), ok: () => U.panel === 'journal', b: 'Ouvrez le journal' }
  ],
  eau: [
    { t: 'Deux jauges de plus', x: 'L\'électricité et l\'eau, rapportées à ce que la cité demande. À cent, tout juste. En dessous, les ateliers s\'arrêtent et les maisons se vident. Gardez de l\'avance : chaque nouvel habitant en consomme.', s: () => document.querySelector('#hud .st[title^="Production d\'eau"]') || $('hud') },
    { t: 'Un château d\'eau, puis une éolienne', x: 'Ouvrez « Énergie & eau ». Commencez par la jauge la plus basse. Le charbon coûte moins cher au départ, et tout le monde le respire.', s: cat('Énergie & eau'), s2: () => U.tool || $('items').hidden ? null : outil(U.S.G.water < U.S.G.energy ? 'chateaudeau' : 'eolienne')(), ok: S => nb(S, 'res') > base.res, b: 'Construisez de quoi produire', plus: chere('res') }
  ],
  comptes: [
    { t: 'Où va l\'argent', x: 'Jusqu\'ici, tout tenait dans un carnet. Voici le vrai budget : ce qui rentre, ce qui sort, et ce qu\'il reste.', s: nav('budget'), ok: () => U.panel === 'budget', b: 'Ouvrez « Budget et règles »' },
    { t: 'Essayer une réforme', av: () => { U.S.prog.vu.ibudget = 1; U.open('budget', 0); }, x: 'Bougez un curseur. Au bas du panneau, le Cabinet annonce l\'effet probable sur les recettes, l\'emploi et le moral. Rien ne change tant que vous n\'appliquez pas : essayez sans crainte.', s: () => $('panel'), ok: () => !!document.querySelector('#pf .cab') || U.panel !== 'budget', b: 'Bougez un curseur', lire: 1 },
    { t: 'Doucement avec les impôts', av: () => U.close(), x: 'Un taux plus haut rapporte plus, jusqu\'au moment où l\'on travaille moins, où l\'on part ou où l\'on triche. Gardez trois mois de dépenses en caisse et vous dormirez bien.', s: () => document.querySelector('#hud .st[title^="Trésorerie"]') }
  ],
  commerce: [
    { t: 'Des boutiques', x: 'Une nouvelle barre, C, pour les commerces. Ils vivent de ce que les habitants dépensent : placez-les au milieu des maisons. Les petits immeubles arrivent aussi, pour loger plus de monde sur moins de terrain. Un terrain déjà pris se libère d\'abord avec « Démolir ».', s: cat('Zones'), s2: outil(zi('C')), ok: S => compte(S, [zi('C')]) >= base.C + 2, b: 'Dessinez deux cases de commerces' },
    { t: 'Le chômage', av: () => { U.pick(null); U.cat(null); }, x: 'Cette jauge compte ceux qui cherchent un emploi. Trop haute, il manque des entreprises ; trop basse, ce sont les bras qui manquent et les salaires grimpent. « Économie » donne le détail.', s: () => document.querySelector('#hud .st[title="Taux de chômage"]') }
  ],
  soins: [
    { t: 'Soigner, protéger', x: () => 'Un dispensaire allonge la vie, un commissariat calme les nuits. Chacun couvre les rues de son cercle, jusqu\'à saturation. Le dispensaire coûte ' + U.kf(D.B.dispensaire.cost) + '.', s: cat('Santé & sécurité'), s2: outil('dispensaire'), ok: S => nb(S, 'sante') > base.sante, b: 'Construisez un premier service', plus: chere('sante') },
    { t: 'Les imprévus', av: () => { U.pick(null); U.cat(null); }, x: 'Tempête, découverte, querelle : il se passera désormais des choses que vous n\'aviez pas prévues. Une réserve en caisse et des services en état font toute la différence.', s: () => $('jour') }
  ],
  loisirs: [
    { t: 'Donner envie de venir', x: 'Un marché couvert fait vivre le centre, un phare attire les curieux. Une barre T apparaît : dès qu\'on vient vous voir, il faut des chambres. Les hôtels se plaisent près de l\'eau et des jardins.', s: cat('Culture & loisirs'), s2: () => null, ok: () => !$('items').hidden && !!st('cult'), b: 'Ouvrez « Culture & loisirs »', lire: 1 },
    { t: 'Des hôtels', av: () => { U.pick(null); U.cat(null); }, x: 'Dans « Zones », dessinez une ou deux cases d\'hôtellerie au bord de l\'eau ou près d\'un parc.', s: cat('Zones'), s2: outil(zi('T')), ok: S => compte(S, [zi('T')]) > base.H, b: 'Dessinez une case d\'hôtellerie', plus: () => true }
  ],
  bureaux: [
    { t: 'Des bureaux', x: 'La barre B demande des bureaux. Ils paient bien, polluent peu et cherchent des diplômés : sans école, ils restent vides.', s: cat('Zones'), s2: outil(zi('B')), ok: S => compte(S, [zi('B')]) > base.B, b: 'Dessinez une case de bureaux', plus: () => true },
    { t: 'Que garantir à chacun ?', av: () => { U.pick(null); U.cat(null); }, x: 'Deux règles s\'ouvrent dans le budget. Le revenu minimum protège ceux qui n\'ont pas d\'emploi ; le salaire minimum, ceux qui en ont un. Trop bas, la pauvreté s\'installe ; trop haut, des postes disparaissent.', s: nav('budget'), ok: () => U.panel === 'budget', b: 'Ouvrez « Budget et règles »' },
    { t: 'Social et Normes', av: () => U.open('budget', 2), x: 'Deux onglets de plus, « Social » et « Normes ». Le Cabinet simule comme d\'habitude : regardez surtout la ligne du chômage et celle des inégalités.', s: () => $('pt') }
  ],
  relier: [
    { t: 'La circulation', x: 'Chaque route a une capacité. Quand elle déborde, tout le monde perd du temps et les entreprises aussi. Une avenue porte plus de monde, une rue piétonne en porte moins mais on y flâne, et le tram enlève des voitures.', s: cat('Transports'), ok: () => !$('items').hidden && !!st('trans'), b: 'Ouvrez « Transports »', lire: 1 },
    { t: 'Élargir une rue', av: () => { U.pick(null); U.cat(null); }, x: 'Pour transformer une rue, repassez dessus avec « Avenue fleurie » dans « Voirie ». Inutile de démolir.', s: cat('Voirie') }
  ],
  dette: [
    { t: 'D\'autres prêteurs', x: 'On peut maintenant emprunter au marché ou à une cité voisine. Le taux dépend de vos comptes, de votre passé et de vos relations. Un prêt qui finance une école se rembourse tout seul ; un prêt de confort se paie longtemps.', s: nav('dette'), ok: () => U.panel === 'dette', b: 'Ouvrez « Dette et prêts »' },
    { t: 'Et si l\'on ne paie pas ?', av: ouvre('dette', 3), x: 'C\'est possible : restructurer, ou faire défaut. Les prêteurs s\'en souviennent des années, la note tombe et les voisins ferment leur porte. À garder pour les très mauvais jours.', s: () => $('panel') }
  ],
  cantons: [
    { t: 'Voir plus grand', x: 'La carte est découpée en cantons, un seul est à vous. En rattacher un autre donne des terres et des habitants, avec leurs attentes. Il en faudra deux pour réunir un jour un Conseil.', s: nav('cantons'), ok: () => U.panel === 'cantons', b: 'Ouvrez « Cantons »' },
    { t: 'Le prix de l\'espace', av: ouvre('cantons'), x: 'Le panneau dit combien d\'habitants et d\'argent il faut pour le prochain rattachement. Dans le budget, vous trouverez aussi l\'impôt sur les sociétés, la progressivité et les règles du logement.', s: () => $('panel') }
  ],
  fetes: [
    { t: 'Jours fériés', x: 'Chaque jour férié plaît et coûte un peu de production. C\'est vous qui choisissez lesquels sont chômés, et la taille de la fête nationale.', s: nav('rue'), ok: () => U.panel === 'rue', b: 'Ouvrez « Fêtes et manifestations »' },
    { t: 'Quand la rue gronde', av: ouvre('rue'), x: 'Un mécontentement qui dure finit par défiler. Répondre tôt coûte moins cher que céder tard, et la police peut calmer une foule ou l\'enflammer. Retraites, chômage et santé se règlent désormais dans le budget.', s: () => $('panel') }
  ],
  labo: [
    { t: 'Mesurer avant de généraliser', x: 'Vos prévisions s\'appuient sur des moyennes tirées des études. Vos habitants réagissent peut-être autrement. Une expérience sur quelques centaines de foyers vous le dira.', s: nav('labo'), ok: () => U.panel === 'labo', b: 'Ouvrez le Laboratoire' },
    { t: 'Choisir la bonne question', av: ouvre('labo'), x: 'Commencez par la règle que vous comptez changer bientôt. Plus l\'échantillon est grand, plus la réponse est nette, et plus elle coûte.', s: () => $('panel') }
  ],
  conseil: [
    { t: 'Convaincre', x: 'Quand deux cantons sont rattachés, chacun élit un représentant. Vos lois et vos réformes passent alors au vote. Regardez les idées de chaque élu avant de déposer un texte.', s: nav('conseil'), ok: () => U.panel === 'conseil', b: 'Ouvrez « Conseil et lois »' },
    { t: 'Compter ses voix', av: ouvre('conseil'), x: 'Le pronostic s\'affiche avant le vote. On peut négocier un soutien, attendre, ou passer en force une fois par an : les élus et la rue vous le feront payer.', s: () => $('panel') }
  ],
  filieres: [
    { t: 'De proche en proche', x: 'Une cité apprend un métier voisin de ceux qu\'elle connaît déjà : du blé au pain, des fleurs au parfum. Choisissez une cible reliée à vos filières actives et financez-la.', s: nav('filieres'), ok: () => U.panel === 'filieres', b: 'Ouvrez « Filières »' }
  ],
  projets: [
    { t: 'Un devis n\'est pas une facture', x: 'Les grands chantiers dépassent presque toujours leur budget. Étudiez, provisionnez, comparez aux projets passés, puis signez. Le jour de l\'inauguration, toute la cité sera là.', s: nav('projets'), ok: () => U.panel === 'projets', b: 'Ouvrez « Grands projets »' }
  ]
};
const st = c => document.querySelector('#cats button.on') === cat({ cult: 'Culture & loisirs', trans: 'Transports' }[c])();

function build() { if (box) return; spot = h('div', { id: 'spot', hidden: true }); box = h('div.fr', { id: 'tuto', hidden: true, role: 'dialog', 'aria-label': 'Visite guidée' }); document.body.append(spot, box); addEventListener('resize', pose); }
let vise = null;
function cible() { if (!cur || U.tool && cur.s2) return null; let e = cur.s2 && cur.s2() || cur.s && cur.s(); if (e && !e.getClientRects().length && e.closest('#hud')) e = $('hud'); if (!e || !e.getClientRects().length) return null; if (vise !== cur) { vise = cur; if (innerWidth < 821 && e.closest('#hud,#nav,#cats,#items')) e.scrollIntoView({ block: 'nearest', inline: 'center' }); } return e; }
function pose() {
  if (!cur || box.hidden) return; box.classList.toggle('mini', !!U.tool && innerWidth < 620); const e = cible(), W = innerWidth, H = innerHeight, bw = box.offsetWidth, bh = box.offsetHeight, m = 16; if (!e) { spot.hidden = true; box.style.left = Math.max(8, U.tool && W >= 620 ? 88 : (W - bw) / 2) + 'px'; box.style.top = (U.tool ? W < 620 ? 116 : 78 : Math.max(80, H * .2)) + 'px'; return; } const r = e.getBoundingClientRect(), p = 7; spot.hidden = false; spot.style.cssText = `left:${r.left - p}px;top:${r.top - p}px;width:${r.width + 2 * p}px;height:${r.height + 2 * p}px`;
  let x, y; if (W < 620) { x = (W - bw) / 2; y = r.height > H * .5 ? H - bh - m : r.bottom + bh + 26 < H ? r.bottom + 18 : r.top - bh - 18; } else if (r.top > H * .6) { x = r.left + r.width / 2 - bw / 2; y = r.top - bh - 26; } else if (r.bottom + bh + 30 < H && r.width > r.height * 1.6) { x = r.left + r.width / 2 - bw / 2; y = r.bottom + 26; } else if (r.right + bw + 30 < W) { x = r.right + 26; y = r.top - 10; } else { x = r.left - bw - 26; y = r.top - 10; } box.style.left = Math.min(W - bw - m, Math.max(m, x)) + 'px'; box.style.top = Math.min(H - bh - m, Math.max(m, y)) + 'px';
}
function show(q, foot) { build(); cur = q; box.textContent = ''; box.append(h('div.tth', face(), h('div', h('h4', q.t), h('p', typeof q.x === 'function' ? q.x(U.S) : q.x))), h('div.ttf', foot)); box.hidden = false; box.classList.remove('ok'); pose(); }
function hide() { if (box) { box.hidden = true; spot.hidden = true; } cur = null; }

/* Une suite d'étapes : la visite du début (lec vide) ou la leçon d'un palier. Pendant une leçon, le temps s'arrête. */
let L = ETAPES, lec = null, vit = 0;
function etape() {
  const S = U.S, q = L[i]; if (!q) return fin(true); if (q.si && !q.si(S)) { i++; return etape(); } if (q.av) q.av(); base = { cam: cam(), R: compte(S, [1]), A: compte(S, [zi('A')]), I: compte(S, [zi('I')]), ro: rues(S), C: compte(S, [zi('C')]), B: compte(S, [zi('B')]), H: compte(S, [zi('T')]), e: S.count('ecole'), pl: S.stats.planted, res: nb(S, 'res'), vert: nb(S, 'vert'), sante: nb(S, 'sante'), pov: 0 }; done = 0; S.tuto = Object.assign(S.tuto || {}, { i, l: lec }); const der = i === L.length - 1, nx = () => { i++; etape(); };
  show(q, [h('small', (lec ? 'Leçon, ' : '') + (i + 1) + ' sur ' + L.length), h('div.sp'), q.ok && q.plus && q.plus(S) ? h('button.lnk', { type: 'button', onclick: nx }, der ? 'Plus tard' : 'Plus tard, la suite') : q.fin || !q.ok && der ? null : h('button.lnk', { type: 'button', onclick: () => fin() }, lec ? 'Passer la leçon' : 'Passer la visite'), q.ok ? h('span.tag.y', { id: 'tuq' }, q.b) : btn(q.fin || (der ? 'Compris' : 'Suivant'), nx, 'sm.pri')]);
}
function fin(ok) {
  hide(); T.on = T.calme = false; const S = U.S, v = lec; S.tuto = Object.assign(S.tuto || {}, { i: 0, l: null }); last = performance.now(); if (v) { T.vu(v); lec = null; if (!U.speed) U.setSpeed(vit || 1); if (ok) Au.play('loi'); return; }
  S.tuto.fin = 1; if (ok) S.prog.vu.ichemin = 1; if (ok && !rep) { Au.play('gagne'); U.toast('Visite terminée. Le prochain palier s\'ouvrira ' + (Prog.next(S) ? Prog.quandPal(S, Prog.next(S)) : 'bientôt') + '.', 'quest'); } else if (!ok) U.toast('Visite interrompue. Vous la retrouverez dans « Aide ».', 'info');
}
const pret = () => { build(); T.on = T.calme = true; U.close(); U.pick(null); U.cat(null); U.info(null); };
T.start = function (S, replay) { if (!replay && S.tuto && S.tuto.l && LECON[S.tuto.l]) return T.lecon(S.tuto.l, 0, S.tuto.i); rep = replay ? 1 : 0; L = ETAPES; lec = null; i = !replay && S.tuto && S.tuto.i || 0; if (i >= L.length) i = 0; pret(); etape(); };
/* La leçon d'un palier. Le jeu se met en pause, puis reprend à la vitesse d'avant. */
T.lecon = function (id, replay, j) { if (!LECON[id]) return T.vu(id); if (T.on) hide(); rep = replay ? 1 : 0; L = LECON[id]; lec = id; i = j || 0; vit = U.speed || vit || 1; pret(); U.setSpeed(0); etape(); };
/* Leçon vue ou refusée : les présentations des panneaux du palier n'ont plus lieu d'être */
T.vu = id => { const p = Prog.pal(id), S = U.S; S.tuto = S.tuto || {}; (S.tuto.lec = S.tuto.lec || {})[id] = 1; if (LECON[id] && p) for (const k of p.pan || []) S.prog.vu['i' + k] = 1; };
T.stop = () => { hide(); T.on = T.calme = false; lec = null; };

/* ---------- Conseils donnés une seule fois, quand la situation se présente -------------------------- */
const CONSEILS = [
  { id: 'dos', c: S => S.agd.dos.length, s: () => $('mail'), t: 'Un dossier vous attend', x: 'Une demande, une offre, une crise : vous avez une échéance. Passé le délai, l\'affaire se règle sans vous, rarement à votre avantage. Répondre prend une heure ou deux.' },
  { id: 'inv', c: S => S.agd.l.some(e => e.k === 'ceremonie'), s: () => $('jour'), t: 'Une cérémonie à l\'agenda', x: 'Vous prononcerez un discours. Dans « Agenda », vous pouvez le préparer deux heures avant : vous saurez alors ce que la salle a sur le cœur. Ce que vous direz sera jugé sur ce que les gens vivent.' },
  { id: 'pret', c: S => { const a = S.agd.l.find(e => e.k === 'ceremonie' && e.a.cer === 'rencontre'); return a && !a.a.prep && a.H - Agd.now(S) < 72 && a.H - Agd.now(S) > 12; }, s: () => nav('agenda')(), t: 'Vos invités arrivent bientôt', x: 'La rencontre a lieu dans moins de trois jours. Dans « Cités voisines », vous pouvez encore préparer votre discours et relire ce qui plaît à chaque maire.' },
  { id: 'place', c: S => S.econ.out && S.t > .5 && C.sature(S), s: cat('Voirie'), t: 'Plus de place au bord des chemins', x: 'Tout ce qui touche un chemin est déjà bâti, et un terrain pris garde son usage. Tracez un chemin sur une terre libre, ou libérez une ou deux cases avec « Démolir » pour prolonger celui-ci.' },
  { id: 'eau', c: S => Prog.open(S, 'cat', 'res') && S.econ.out && (S.G.water < 1.02 || S.G.energy < 1.02), s: () => cat('Énergie & eau')(), t: 'L\'eau ou le courant manque', x: 'Sans eau ni électricité, les maisons se vident et les ateliers s\'arrêtent. Ajoutez un château d\'eau, une éolienne ou un champ solaire dans « Énergie & eau ».' },
  { id: 'cash', c: S => Prog.open(S, 'pan', 'budget') && S.econ.out && S.econ.cash < (S.pop < 400 ? 150 : 900) && S.econ.out.bal < 0, s: () => $('hud'), t: 'La caisse se vide', x: 'Vous dépensez plus que vous n\'encaissez. Trois issues : relever une recette, réduire une dépense, ou attirer des entreprises en ouvrant des zones d\'emploi. Les bâtiments publics coûtent chaque mois.' },
  { id: 'avance', c: S => { const l = root.Pret.pret(S), q = root.Pret.of(S); return q && q.ouv && l && !(l.pause > 0) && l.left > 40 && S.econ.cash > Math.max(200, l.pay * 2.5) && S.econ.out && S.econ.out.bal - (S.econ.out.amort || 0) > -20; }, s: nav('dette'), t: 'Vous pouvez rendre plus tôt', x: 'La caisse se remplit. Dans « Dette et prêts », vous pouvez rembourser une partie de l\'emprunt en avance : moins d\'intérêts, et la dette finit plus vite. Rien ne vous y oblige, bâtir est aussi un bon usage.' },
  { id: 'cho', c: S => Prog.open(S, 'hud', 'u') && S.econ.out && S.econ.out.u > .13 && S.t > 3, s: () => $('dem'), t: 'Trop de bras, pas assez de postes', x: 'Le chômage grimpe. Ouvrez des zones de commerces, d\'ateliers ou de fermes selon ce que réclament les barres de demande.' },
  { id: 'nrj', c: S => Prog.open(S, 'fn', 'agenda') && S.agd.en < 45, s: () => $('jour'), t: 'Vous tirez sur la corde', x: 'Votre énergie baisse. Sous 35, chaque décision prend une heure de plus ; plus bas, le médecin s\'en mêle. Évitez les soirées, reposez-vous le dimanche, ou nommez un adjoint.' },
  { id: 'adj', c: S => Agd.seats(S) > S.agd.ad.length, s: nav('agenda'), t: 'Un poste d\'adjoint est à pourvoir', x: 'Dans « Agenda », onglet Équipe, choisissez quelqu\'un. Il tranchera des dossiers et vous représentera aux cérémonies pendant que vous gouvernez.' },
  { id: 'labo', c: S => Prog.open(S, 'pan', 'labo') && S.prog.age === 2 && S.t - S.prog.ageT > 9 && !S.prog.lab.run && !S.prog.lab.done, s: nav('labo'), t: 'Vos prévisions sont floues', x: 'Le Cabinet raisonne avec des moyennes tirées des études. Votre cité peut réagir autrement. Le Laboratoire lance des expériences pour en avoir le cœur net.' },
  { id: 'graine', c: S => S.prog.gr.length > 0, s: nav('chemin'), t: 'Une graine retrouvée', x: 'Il s\'en cache dans les rues. Douze graines font pousser une rose des vents dans votre herbier.' }
];
/* Appelé quatre fois par seconde par la boucle du jeu */
T.tick = function () {
  const S = U.S; if (!S || U.title) return; if (T.on) { if (root.Pov.on) { base.pov = 1; box.hidden = spot.hidden = true; return; } const cache = U.busy; box.hidden = cache; if (cache) { spot.hidden = true; return; } pose(); const q = L[i]; if (q && q.ok && !done && q.ok(S)) { done = 1; for (const b of box.querySelectorAll('.ttf .lnk')) b.remove(); Au.play('loi'); box.classList.add('ok'); const e = $('tuq'); if (q.lire) { if (e) e.replaceWith(btn(i === L.length - 1 ? 'Compris' : 'Suivant', () => { i++; etape(); }, 'sm.pri')); return; } if (e) { e.className = 'tag g'; e.textContent = 'Parfait'; } setTimeout(() => { if (!T.on || cur !== q) return; i++; etape(); }, 900); } return; }
  if (cur) { if (U.busy || root.Pov.on) { box.hidden = spot.hidden = true; } else { box.hidden = false; pose(); } return; } if (U.busy || root.Pov.on || U.panel || U.tool || root.Game.opt.cons === 0) return; const n = performance.now(); if (n - last < 25000) return; const v = S.tuto = S.tuto || {}; v.vu = v.vu || {}; for (const q of CONSEILS) if (!v.vu[q.id] && q.c(S)) { v.vu[q.id] = 1; last = n; Au.play('ouvre'); show(q, [h('small', 'Conseil'), h('div.sp'), h('button.lnk', { type: 'button', onclick: () => { root.Game.opt.cons = 0; root.Game.apply(); hide(); } }, 'Plus de conseils'), btn('Compris', () => { last = performance.now(); hide(); }, 'sm.pri')]); return; }
};
root.Tuto = T; void C; void D;
})(window);
