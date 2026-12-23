/* Florin, négociations entre cités.
   Les voisines demandent à négocier : à deux, ou toutes ensemble à la Conférence de l'Archipel. Pour chaque
   demande : accepter, contre-proposer, refuser. Une contre-proposition refusée ramène à la demande, ou à rien.
   À plusieurs, un accord n'entre en vigueur que si cinq cités sur sept signent, et ne lie que les signataires
   (accords qui tiennent d'eux-mêmes : Barrett, 1994 ; jeu à deux étages, Putnam, 1988). Un engagement se tient :
   s'en écarter laisse deux mois pour revenir, puis coûte la confiance des autres (Axelrod, 1984).

   Une séance est une suite de nœuds { id, n, m, t, c, pos, opts: [{ n, d, off, f }], fin } : la scène à pied et la
   version rapide affichent les mêmes. Rien n'est écrit dans la partie avant la signature.                       */
(function (root) {
'use strict';
const E = root.Econ || require('./econ.js'), D = root.Data || require('./data.js'), Prog = root.Prog || require('./progres.js'), N = {}, clamp = E.clamp, rnd = Math.random;
const City = () => root.City, Riv = () => root.Riv, Mec = () => root.Mec, Agd = () => root.Agd, say = (S, t, k) => City().say(S, t, k || 'dip');
const pc = x => Math.round(x * 100) + ' %', r2 = x => Math.round(x * 100) / 100, kf = x => City().fmt(x), nm = id => D.CITIES[id].n, par = (S, id) => City().partner(S, id), our = (S, j) => j.our == null ? S.P.douane : j.our;
const et = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1], NB = ['aucune', 'une', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept'], cap = s => s.charAt(0).toUpperCase() + s.slice(1), low = s => s.charAt(0).toLowerCase() + s.slice(1), ouv = (S, k, x) => Prog.open(S, k, x);
const mois = n => n >= 60 ? 'cinq ans' : n >= 36 ? 'trois ans' : n >= 24 ? 'deux ans' : n >= 18 ? 'dix-huit mois' : 'un an';

N.init = function (S) { const r = S.riv; if (!r) return null; const q = r.nego = r.nego || {}; const d = { eng: [], hist: [], par: 0, seq: 1, nb: 0, der: {} }; for (const k in d) if (q[k] === undefined) q[k] = d[k]; return q; };
N.CER = /^(negociation|conference)$/; N.Q = 5; // signatures nécessaires, la vôtre comprise

/* ---------- Engagements ------------------------------------------------------------------------------------
   { u, k, ids, v, t0, t1, n } ; un effet durable passe par S.tmods, repéré par « nego ».                     */
function eng(S, o) { const q = N.init(S), e = Object.assign({ u: q.seq++, t0: S.t, t1: S.t + o.m }, o); delete e.mod; q.eng.push(e); if (o.mod) S.tmods.push({ n: o.n, m: o.mod, left: o.m, nego: e.u }); return e; }
/* Ce qui rend un engagement tenu ou non ; sans entrée, il se tient tout seul */
N.TIENT = {
  douane: (S, e) => e.ids.every(id => our(S, par(S, id)) <= e.v + .004), fisc: (S, e) => S.P.is >= e.v - .002, smic: (S, e) => S.P.smic >= e.v - .002, env: (S, e) => S.P.env >= e.v - .002, libre: S => S.P.immig >= 1,
  talents: (S, e) => !e.ids.some(id => (S.riv.act[id + 'talents'] || 0) > e.t0 + 12)
};
N.tient = (S, e) => !N.TIENT[e.k] || N.TIENT[e.k](S, e);
/* Ce qu'il reste à faire pour tenir parole ; vide quand tout est en règle */
N.faire = (S, e) => N.tient(S, e) ? '' : ({ douane: () => 'ramenez vos droits de douane à ' + pc(e.v) + ' ou moins', fisc: () => 'passez l\'impôt sur les sociétés à ' + pc(e.v) + ' au moins', smic: () => 'passez le salaire minimum à ' + pc(e.v) + ' au moins', env: () => 'passez les normes environnementales à ' + Math.round(e.v * 100) + ' au moins', libre: () => 'rouvrez la cité aux nouveaux habitants' }[e.k] || (() => ''))();
const lever = (S, e) => { const q = N.init(S); q.eng = q.eng.filter(x => x !== e); S.tmods = S.tmods.filter(t => t.nego !== e.u); };
/* Rompre : de fait (parole non tenue) ou en prévenant */
N.rompre = function (S, e, faute) {
  const q = N.init(S), k = S.dif === 'promenade' ? .5 : 1; lever(S, e); q.par = clamp(q.par - (faute ? 2 : 1), -6, 6); for (const id of e.ids) { const j = par(S, id); j.rel = Math.max(0, j.rel - (faute ? 9 : 5) * (.7 + D.CITIES[id].fierce) * k / (e.ids.length > 2 ? 1.6 : 1)); if (faute) j.nx = Math.min(j.nx, S.t + 2); }
  Mec().trust(S, (faute ? -1.6 : -.6) * k, faute ? 'Parole non tenue' : 'Engagement dénoncé'); say(S, (faute ? 'Parole non tenue' : 'Engagement dénoncé') + ' : ' + low(e.n) + '. ' + (e.ids.length > 2 ? 'Les signataires en prennent note.' : nm(e.ids[0]) + ' en prend note.'), 'warn');
};
/* Ce qu'une réforme ferait aux engagements en cours : à dire avant de la voter */
N.alerte = function (S, B) { if (!S.riv || !S.riv.nego) return ''; const P = S.P; S.P = B; const l = S.riv.nego.eng.filter(e => !N.tient(S, e)); S.P = P; const x = l.filter(e => N.tient(S, e)); return x.length ? 'Cette réforme romprait votre parole : ' + x.map(e => low(e.n) + ' (' + (e.ids.length > 2 ? 'Conférence de l\'Archipel' : nm(e.ids[0])) + ')').join(', ') + '.' : ''; };
/* Coups qu'une voisine s'est interdits */
N.bloque = (S, id, k) => !!(S.riv.nego && S.riv.nego.eng.some(e => e.ids.includes(id) && e.elle && e.elle.includes(k)));

/* ---------- À deux : ce que chacune peut demander --------------------------------------------------------------
   u : à quel point cela la travaille (0 : sans objet) ; x : les chiffres, fixés en s'asseyant ;
   con : deux contre-propositions, avec p, sa disposition à les accepter (0 à 1)                            */
const LOT = { metro: 'de fournitures', azur: 'd\'assurances', ferru: 'd\'acier', valdo: 'de blé et de vin', silic: 'de logiciels', rose: 'de rosiers' };
const BIEN = { metro: ['ses fournitures de bureau', 'Vos services écrivent au dos de vieilles affiches. Prenez nos fournitures, cela fera plus sérieux.'], azur: ['ses assurances', 'Une cité sans assurance, c\'est un bateau sans bouée. Signez chez nous, nos taux sont doux.'], ferru: ['son acier', 'Vos chantiers achètent leur acier au plus offrant. Prenez le nôtre. Il tient, lui.'], valdo: ['son blé et de son vin', 'On me dit que votre cantine sert du pain industriel. À une heure de nos moulins !'], silic: ['ses logiciels', 'Votre état civil tient dans un cahier à spirale. Il est temps de passer à nos logiciels.'], rose: ['ses rosiers', 'Vos massifs méritent mieux que des graines en sachet. Nos pépinières livrent sous huit jours.'] };
N.TH = {
  douane: {
    n: 'vos droits de douane', ic: 'dette', u: (S, j) => j.deal || j.emb ? 0 : clamp((our(S, j) - .02) * 18, 0, 1.7) * (.5 + .8 * D.CITIES[j.id].open), x: (S, j) => { const a = our(S, j); return { a, b: j.tar, v: Math.max(.01, r2(a * .4)), m: Math.max(.02, r2(a * .7)), bb: r2(j.tar * .5) }; },
    t: (S, j, x) => ({ metro: 'Nos exportateurs m\'écrivent tous les lundis.', azur: 'Un port vit de ce qui passe. Chez vous, tout s\'arrête à la guérite.', valdo: 'Mon vin arrive chez vous plus cher qu\'il n\'est parti de chez nous.', silic: 'Taxer un logiciel à la frontière, il fallait y penser.' }[j.id] || 'Vos douaniers font du zèle.') + ' ' + pc(x.a) + ' sur nos marchandises, c\'est trop. Descendez à ' + pc(x.v) + '.',
    c: () => 'Vous perdriez un peu de recettes. Vos habitants paieraient moins cher, vos entreprises auraient une concurrente de plus.',
    acc: { d: (S, j, x) => 'Ses produits paient ' + pc(x.v) + ' pendant trois ans', f(S, j, x) { j.our = x.v; eng(S, { k: 'douane', ids: [j.id], v: x.v, m: 36, n: 'Droits de douane à ' + pc(x.v) + ' au plus' }); } },
    con: [{ n: 'Baisser des deux côtés', d: (S, j, x) => 'Vous descendez à ' + pc(x.v) + ', elle passe de ' + pc(x.b) + ' à ' + pc(x.bb), p: (S, j) => .30 + .45 * D.CITIES[j.id].open - (j.dump ? .1 : 0), oui: 'Chacun un pas. Mes douaniers vont râler, les vôtres aussi. C\'est équitable.', f(S, j, x) { j.our = x.v; j.tar = x.bb; j.tb = Math.min(j.tb == null ? x.bb : j.tb, x.bb); eng(S, { k: 'douane', ids: [j.id], v: x.v, m: 36, n: 'Droits de douane baissés des deux côtés', elle: ['tarif'] }); } }, { n: 'Faire la moitié du chemin', d: (S, j, x) => 'Ses produits paieraient ' + pc(x.m), p: () => .62, oui: 'La moitié du chemin, c\'est mieux que le bout du quai. D\'accord.', f(S, j, x) { j.our = x.m; eng(S, { k: 'douane', ids: [j.id], v: x.m, m: 36, n: 'Droits de douane à ' + pc(x.m) + ' au plus' }); } }]
  },
  achats: {
    n: (S, j) => 'l\'achat de ' + BIEN[j.id][0], ic: 'bateau', u: (S, j) => j.emb ? 0 : { metro: .45, azur: .4, ferru: .75, valdo: .7, silic: .5, rose: .55 }[j.id] + clamp((j.u - .06) * 4, 0, .3), x: (S, j) => ({ c: Math.max(1, S.econ.gdpS * .009), b: j.tar, b1: r2(j.tar * .75), b2: r2(j.tar * .4) }),
    t: (S, j) => BIEN[j.id][1] + ' Deux ans, au prix du catalogue.', c: () => 'Payer plus cher que nécessaire, c\'est offrir un peu d\'argent public à une voisine. Reste à voir ce qu\'elle rend.',
    acc: { d: (S, j, x) => kf(x.c) + ' par mois pendant deux ans. Elle ramène ses droits de ' + pc(x.b) + ' à ' + pc(x.b1), f(S, j, x) { achat(S, j, x.c, 24, x.b1); } },
    con: [{ n: 'Contre une vraie baisse de ses droits', d: (S, j, x) => 'Même achat, mais ses droits tombent à ' + pc(x.b2), p: (S, j) => .28 + .4 * D.CITIES[j.id].open + clamp((j.u - .06) * 3, 0, .25), oui: 'Vous négociez comme si vous aviez dix fois plus d\'habitants. Entendu.', f(S, j, x) { achat(S, j, x.c, 24, x.b2); } }, { n: 'Un an à l\'essai', d: (S, j, x) => kf(x.c) + ' par mois pendant un an, sans contrepartie', p: () => .66, oui: 'Un an. Vous verrez, on ne revient pas en arrière.', f(S, j, x) { achat(S, j, x.c, 12, null); } }]
  },
  diplomes: {
    n: 'la reconnaissance de ses diplômes', ic: 'edu', u: (S, j) => ouv(S, 'cat', 'edu') && !j.emb ? { metro: .6, azur: .45, ferru: .5, valdo: .35, silic: .9, rose: .35 }[j.id] : 0, x: () => ({}),
    t: (S, j) => (j.id === 'ferru' ? 'Mes soudeurs ont vingt ans de métier, et vous leur demandez un certificat.' : j.id === 'silic' ? 'Nos ingénieurs repassent des examens chez vous. En quoi, d\'ailleurs ? En poterie ?' : 'Un diplôme de chez nous ne vaut rien chez vous. C\'est vexant.') + ' Reconnaissez nos diplômes, et laissez-les travailler.', c: () => 'Davantage de candidats à l\'installation, donc plus de monde pour les mêmes emplois. Vos habitants modestes sont partagés.',
    acc: { d: () => 'Plus de travailleurs s\'installent pendant trois ans. Les plus modestes s\'inquiètent un peu', f(S, j) { eng(S, { k: 'diplomes', ids: [j.id], m: 36, n: 'Diplômes de ' + nm(j.id) + ' reconnus', mod: { mig: .07, V2: .02, sat0: -.4 } }); } },
    con: [{ n: 'Contre des places pour vos apprentis', d: () => 'Elle forme aussi vos jeunes : votre main-d\'œuvre se qualifie plus vite', p: (S, j) => .40 + (j.id === 'silic' || j.id === 'ferru' ? .2 : 0), oui: 'Envoyez-les. Qu\'ils apportent leur déjeuner.', f(S, j) { eng(S, { k: 'diplomes', ids: [j.id], m: 36, n: 'Échange d\'apprentis avec ' + nm(j.id), mod: { mig: .07, V2: .02, form: .14, sat0: -.2 } }); } }, { n: 'Seulement les métiers qui manquent', d: () => 'Moins d\'arrivées, et personne ne s\'inquiète', p: () => .60, oui: 'Une petite porte vaut mieux qu\'un mur. Soit.', f(S, j) { eng(S, { k: 'diplomes', ids: [j.id], m: 36, n: 'Diplômes de ' + nm(j.id) + ', métiers en manque', mod: { mig: .035 } }); } }]
  },
  eau: {
    n: (S, j) => 'l\'achat de votre ' + (surplus(S) === 'en' ? 'électricité' : 'eau'), ic: 'res', u: (S, j) => ouv(S, 'cat', 'res') && surplus(S) && !j.emb && !N.init(S).eng.some(e => e.k === 'eau') ? { rose: 1, ferru: .8, azur: .6, metro: .5, valdo: .5, silic: .4 }[j.id] : 0, x: S => ({ k: surplus(S) || 'wa', c: S.econ.gdpS * .010, c2: S.econ.gdpS * .017, c3: S.econ.gdpS * .006 }),
    t: (S, j, x) => x.k === 'en' ? 'Vos éoliennes tournent, nos ampoules clignotent. Vendez-nous votre électricité, nous payons comptant.' : (j.id === 'rose' ? 'Une station balnéaire sans eau douce, cela commence à se savoir.' : 'Nos citernes sont basses, et les vôtres débordent.') + ' Vendez-nous de l\'eau. Nous payons comptant.', c: (S, j, x) => 'Vous en avez trop aujourd\'hui. Dans deux ans, avec plus d\'habitants, ce ne sera peut-être plus le cas.',
    acc: { d: (S, j, x) => 'Vous touchez ' + kf(x.c) + ' par mois pendant deux ans et cédez 12 % de votre production', f(S, j, x) { fluide(S, j, x, x.c, .12, 24); } },
    con: [{ n: 'Au juste prix', d: (S, j, x) => 'Même quantité, mais ' + kf(x.c2) + ' par mois', p: (S, j) => .36 + (j.id === 'rose' && surplus(S) === 'wa' || j.id === 'ferru' && surplus(S) === 'en' ? .2 : 0), oui: 'C\'est du vol. Où est-ce que je signe ?', f(S, j, x) { fluide(S, j, x, x.c2, .12, 24); } }, { n: 'Seulement le trop-plein', d: (S, j, x) => 'La moitié de la quantité, pour ' + kf(x.c3) + ' par mois', p: () => .68, oui: 'Quelques gouttes valent mieux que la soif. Merci.', f(S, j, x) { fluide(S, j, x, x.c3, .06, 24); } }]
  },
  tourisme: {
    n: 'une campagne touristique commune', ic: 'hotel', u: (S, j) => ouv(S, 'zone', 'T') && !j.emb ? { metro: .3, azur: .65, ferru: 0, valdo: .6, silic: .2, rose: .95 }[j.id] : 0, x: S => ({ c: Math.round(90 + S.econ.gdpS * .04) }),
    t: (S, j) => (j.id === 'rose' ? 'Seuls, nous nous volons nos touristes. Ensemble, nous volons ceux des autres.' : 'Vos fleurs, nos ' + (j.id === 'valdo' ? 'vins' : 'terrasses') + ' : une seule affiche suffirait.') + ' Vous payez l\'affiche, nous apportons le public.', c: () => 'La campagne attire des visiteurs dans les deux cités. La question est de savoir qui paie.',
    acc: { d: (S, j, x) => kf(x.c) + ' à votre charge. Davantage de visiteurs pendant dix-huit mois', cout: x => x.c, f(S, j, x) { pub(S, j, x.c, { tour: .08 }); } },
    con: [{ n: 'Moitié-moitié', d: (S, j, x) => 'Vous ne payez que ' + kf(x.c / 2), cout: x => x.c / 2, p: () => .52, oui: 'Moitié-moitié. Et votre nom en premier, par ordre alphabétique inversé.', f(S, j, x) { pub(S, j, x.c / 2, { tour: .08 }); } }, { n: 'Plutôt un festival, chez vous', d: (S, j, x) => kf(x.c * 1.3) + ', et vos habitants en profitent aussi', cout: x => x.c * 1.3, p: (S, j) => .50 + (j.id === 'azur' ? .15 : 0), oui: 'Un festival ! Je viens avec mes musiciens.', f(S, j, x) { pub(S, j, x.c * 1.3, { tour: .07, sat: .6 }); } }]
  },
  talents: {
    n: 'le débauchage de ses diplômés', ic: 'job', u: (S, j) => ouv(S, 'cat', 'sante') && !j.emb ? { metro: .6, azur: .4, ferru: .35, valdo: .3, silic: .85, rose: .2 }[j.id] + (chasse(S, j) ? .8 : 0) : 0, x: () => ({}),
    t: (S, j) => (chasse(S, j) ? 'Vous avez fait distribuer des prospectus devant nos écoles. Devant nos écoles !' : 'Vous grandissez vite, et je sais où l\'on va chercher des cadres quand on grandit vite.') + ' Engagez-vous à ne plus courtiser nos diplômés.', c: () => 'Vous renonceriez à l\'action « Attirer ses talents » contre elle.',
    acc: { d: () => 'Vous n\'attirez plus ses talents pendant deux ans', f(S, j) { eng(S, { k: 'talents', ids: [j.id], m: 24, n: 'Ne plus attirer les talents de ' + nm(j.id) }); } },
    con: [{ n: 'Que cela vaille pour les deux', d: () => 'Elle s\'interdit aussi les chasses aux talents', p: (S, j) => .46 + (j.id === 'silic' ? -.12 : .06), oui: 'Chacun garde ses cerveaux. Cela me paraît sain.', f(S, j) { eng(S, { k: 'talents', ids: [j.id], m: 24, n: 'Pas de débauchage, des deux côtés', elle: ['cadres'] }); } }, { n: 'Un an seulement', d: () => 'Même promesse, deux fois plus courte', p: () => .64, oui: 'Un an, c\'est court. Cela me laisse le temps de les augmenter.', f(S, j) { eng(S, { k: 'talents', ids: [j.id], m: 12, n: 'Ne plus attirer les talents de ' + nm(j.id) }); } }],
    non(S, j) { if (rnd() < .5) j.nx = Math.min(j.nx, S.t + 2); }
  },
  fisc: {
    n: 'la course aux baisses d\'impôt', ic: 'budget', u: (S, j) => ouv(S, 'sli', 'is') && j.is > .16 ? clamp(.45 + 4 * (j.is - S.P.is), .15, 1.5) : 0, x: (S, j) => { const v = clamp(r2(Math.max(S.P.is, Math.min(j.is, .22))), .10, .33); return { v, v2: Math.max(.08, r2(v - .05)), is: j.is }; },
    t: (S, j, x) => (S.P.is < j.is - .03 ? 'Vos impôts sont si bas que mes entreprises demandent leur chemin.' : 'Si vous baissez vos impôts, je baisse les miens, et à la fin personne ne paie l\'école.') + (S.P.is < x.v - .002 ? ' Remontez à ' + pc(x.v) + ' et restons-en là.' : ' Promettez de ne pas descendre sous ' + pc(x.v) + '.'), c: S => 'Votre impôt sur les sociétés est à ' + pc(S.P.is) + '. Vous perdriez la liberté de le baisser, et celle de vous en servir comme menace.',
    acc: { d: (S, j, x) => 'Impôt sur les sociétés à ' + pc(x.v) + ' au moins pendant trois ans' + (S.P.is < x.v - .002 ? ', donc une hausse à voter' : ''), f(S, j, x) { eng(S, { k: 'fisc', ids: [j.id], v: x.v, m: 36, n: 'Impôt sur les sociétés à ' + pc(x.v) + ' au moins' }); } },
    con: [{ n: 'Un plancher des deux côtés', d: (S, j, x) => 'Elle s\'interdit aussi de descendre sous ' + pc(x.is), p: () => .52, oui: 'Un plancher sous vos pieds, un plancher sous les miens. On dort mieux.', f(S, j, x) { eng(S, { k: 'fisc', ids: [j.id], v: x.v, m: 36, n: 'Plancher d\'impôt des deux côtés', elle: ['fisc'] }); } }, { n: 'Un plancher plus bas', d: (S, j, x) => pc(x.v2) + ' au lieu de ' + pc(x.v), p: () => .50, oui: 'Un plancher bas reste un plancher. Je prends.', f(S, j, x) { eng(S, { k: 'fisc', ids: [j.id], v: x.v2, m: 36, n: 'Impôt sur les sociétés à ' + pc(x.v2) + ' au moins' }); } }],
    non(S, j) { if (rnd() < .5) j.nx = Math.min(j.nx, S.t + 2); }
  },
  fumees: {
    n: 'vos fumées', ic: 'vert', u: (S, j) => j.id === 'ferru' ? 0 : clamp((S.econ.poll - 11) * .09, 0, 1.6) * Math.exp(-(j.dist - .9) * .5) * (j.id === 'rose' || j.id === 'valdo' ? 1.2 : 1), x: S => ({ p: Math.round(S.econ.poll), v: Math.max(8, Math.round(S.econ.poll * .82)), c: Math.round(60 + S.econ.gdpS * .22) }),
    t: (S, j, x) => (j.id === 'rose' ? 'Hier, un baigneur est ressorti de l\'eau en demandant ce qui brûlait.' : j.id === 'valdo' ? 'Mes vignes ont un goût de cheminée.' : 'Le vent tourne souvent de notre côté, et il ne vient pas les mains vides.') + ' Ramenez votre indice de pollution de ' + x.p + ' à ' + x.v + '.', c: () => 'Vos fumées ne s\'arrêtent pas à la limite de la commune. Dépolluer profite aux deux, et c\'est vous qui payez.',
    acc: { d: (S, j, x) => 'Pollution à ' + x.v + ' ou moins dans deux ans. On viendra mesurer', f(S, j, x) { eng(S, { k: 'cible', ids: [j.id], v: x.v, m: 24, n: 'Pollution ramenée à ' + x.v }); } },
    con: [{ n: 'Un fonds commun pour dépolluer', d: (S, j, x) => 'Vous versez ' + kf(x.c) + ', elle aussi. Vos ateliers émettent moins pendant trois ans', cout: x => x.c, p: (S, j) => .42 + (j.crise ? -.2 : .08), oui: 'De l\'argent plutôt que des promesses. Voilà qui se respire.', f(S, j, x) { payer(S, x.c); eng(S, { k: 'fonds', ids: [j.id], m: 36, n: 'Fonds commun contre les fumées', mod: { abat: .07 } }); } }, { n: 'Trois ans au lieu de deux', d: (S, j, x) => 'Même objectif, un an de plus', p: () => .64, oui: 'Trois ans. Je fais changer les serviettes en attendant.', f(S, j, x) { eng(S, { k: 'cible', ids: [j.id], v: x.v, m: 36, n: 'Pollution ramenée à ' + x.v }); } }]
  },
  pret: {
    n: 'un prêt de votre part', ic: 'dette', u: (S, j) => ouv(S, 'pan', 'budget') && S.econ.cash > S.econ.gdpS * 1.6 && !j.emb && !S.riv.claims.some(c => c.id === j.id) && (j.crise || j.cy < -.02) ? .8 + (j.crise ? .5 : 0) : 0, x: S => ({ a: Math.round(S.econ.gdpS * .4) }),
    t: (S, j, x) => 'L\'année est mauvaise et nos caisses sonnent creux. Prêtez-nous ' + kf(x.a) + ' à 2 %. Nous saurons nous en souvenir.', c: () => 'Une voisine qui se relève vous achètera davantage. Si la crise dure, elle peut aussi ne jamais rembourser.',
    acc: { d: (S, j, x) => kf(x.a) + ' à 2 % sur trois ans', cout: x => x.a, f(S, j, x) { preter(S, j, x.a, .02); } },
    con: [{ n: 'À 7 %', d: (S, j, x) => 'Même somme, au prix du risque', cout: x => x.a, p: (S, j) => .40 + (j.crise ? .2 : 0), oui: 'Sept. Vous avez appris vite. Nous n\'avons pas le choix.', f(S, j, x) { preter(S, j, x.a, .07); } }, { n: 'La moitié, à 2 %', d: (S, j, x) => kf(x.a / 2) + ' : un geste, sans vous mettre en danger', cout: x => x.a / 2, p: () => .66, oui: 'La moitié, c\'est déjà un toit. Merci.', f(S, j, x) { preter(S, j, x.a / 2, .02); } }]
  }
};
const chasse = (S, j) => { const v = S.riv.act[j.id + 'talents']; return !!v && v > S.t - 12; };
const surplus = S => { const G = S.G || {}, w = G.waD ? G.waS / G.waD : 0, e = G.enD ? G.enS / G.enD : 0; return w > 1.35 && w >= e ? 'wa' : e > 1.35 ? 'en' : null; };
const payer = (S, c) => { S.econ.cash -= c; S.econ.Ibac += c * .4; };
function achat(S, j, c, m, b) { if (b != null) { j.tar = Math.min(j.tar, b); j.tb = Math.min(j.tb == null ? b : j.tb, b); } eng(S, { k: 'achats', ids: [j.id], m, n: 'Achat ' + LOT[j.id] + ' à ' + nm(j.id), mod: { cost: c * 1000 / Math.max(60, S.pop) }, elle: b != null ? ['tarif'] : null }); }
function fluide(S, j, x, c, q, m) { eng(S, { k: 'eau', ids: [j.id], m, n: (x.k === 'en' ? 'Électricité vendue à ' : 'Eau vendue à ') + nm(j.id), mod: { rev: c * 1000 / Math.max(60, S.pop), [x.k === 'en' ? 'enV' : 'waV']: q } }); }
function pub(S, j, c, m) { payer(S, c); j.tour *= 1.03; eng(S, { k: 'tourisme', ids: [j.id], m: 18, n: 'Campagne commune avec ' + nm(j.id), mod: m }); }
function preter(S, j, a, r) { const i = r / 12, n = 36; S.econ.cash -= a; S.riv.claims.push({ id: j.id, a, left: n, pay: a * i / (1 - Math.pow(1 + i, -n)) }); if (j.crise) j.crise = Math.max(1, j.crise - 4); }

/* ---------- À plusieurs : la Conférence de l'Archipel --------------------------------------------------------------
   pos : ce que chaque cité en pense au départ (−1 contre, 1 pour) ; f : effets, pour les signataires et pour les autres */
N.MU = {
  impot: {
    n: 'un impôt minimum commun', ic: 'budget', chef: 'metro', si: S => ouv(S, 'sli', 'is'), pos: { metro: .6, azur: -.9, ferru: .35, valdo: .4, silic: -.45, rose: .25 }, x: () => ({ v: .18, w: .15 }),
    t: x => 'À force de baisser nos impôts pour nous voler des entreprises, plus personne ne peut réparer ses toits. Je propose ' + pc(x.v) + ' au minimum sur les bénéfices, partout.', c: S => 'Votre taux est à ' + pc(S.P.is) + '. Si les autres remontent, vos entreprises ont moins de raisons de partir.',
    d: (S, x, v) => 'Chaque signataire taxe les bénéfices à ' + pc(v) + ' au moins pendant cinq ans', f(S, sig, x, v, moi) { for (const j of sig) { j.is0 = Math.max(j.is0, v); j.is = Math.max(j.is, v); } if (moi) eng(S, { k: 'fisc', ids: sig.map(j => j.id), v, m: 60, n: 'Impôt minimum commun de ' + pc(v), elle: ['fisc'], multi: 1 }); }
  },
  air: {
    n: 'une charte de l\'air', ic: 'vert', chef: 'rose', si: () => true, pos: { metro: .05, azur: .1, ferru: -.9, valdo: .5, silic: .5, rose: .8 }, x: S => ({ e: ouv(S, 'sli', 'env'), v: ouv(S, 'sli', 'env') ? .40 : Math.max(8, Math.round(S.econ.poll * .85)), w: ouv(S, 'sli', 'env') ? .30 : Math.max(9, Math.round(S.econ.poll * .93)) }),
    t: () => 'Le vent ne lit pas les panneaux. Mettons-nous d\'accord sur des cheminées propres, chez tout le monde, y compris chez ceux qui toussent en m\'écoutant.', c: () => 'L\'air propre profite aussi à ceux qui ne signent pas. C\'est toute la difficulté.',
    d: (S, x, v) => x.e ? 'Normes environnementales à ' + Math.round(v * 100) + ' au moins pendant cinq ans. Aujourd\'hui : ' + Math.round(S.P.env * 100) : 'Votre pollution à ' + v + ' ou moins dans trois ans. Aujourd\'hui : ' + Math.round(S.econ.poll), f(S, sig, x, v, moi, k) { for (const j of sig) j.amen += .010 * k; S.tmods.push({ n: 'Air plus propre dans l\'Archipel', m: { amen: .005 * sig.length * k }, left: 60 }); if (moi) eng(S, x.e ? { k: 'env', ids: sig.map(j => j.id), v, m: 60, n: 'Charte de l\'air', multi: 1 } : { k: 'cible', ids: sig.map(j => j.id), v, m: 36, n: 'Charte de l\'air : pollution à ' + v, multi: 1 }); }
  },
  union: {
    n: 'une union douanière', ic: 'bateau', chef: 'azur', si: () => true, pos: { metro: .5, azur: .9, ferru: -.75, valdo: -.4, silic: .8, rose: .25 }, x: () => ({ v: .02, w: .05 }),
    t: x => 'Sept cités, sept douanes, sept tampons. Le même poisson paie trois fois avant d\'être mangé. ' + pc(x.v) + ' au plus entre signataires, et on n\'en parle plus.', c: () => 'Vous vendriez plus facilement, et vos ateliers les moins solides souffriraient de la concurrence.',
    d: (S, x, v) => 'Droits de douane à ' + pc(v) + ' au plus entre signataires pendant cinq ans', f(S, sig, x, v, moi) { for (const j of sig) { if (moi) { j.our = Math.min(our(S, j), v); j.tar = Math.min(j.tar, v); j.tb = Math.min(j.tb == null ? v : j.tb, v); } else if (!j.deal) j.tar = Math.min(.45, j.tar + .01); } if (moi) eng(S, { k: 'douane', ids: sig.map(j => j.id), v, m: 60, n: 'Union douanière', elle: ['tarif'], multi: 1 }); }
  },
  social: {
    n: 'un plancher social', ic: 'coeur', chef: 'ferru', si: S => ouv(S, 'sli', 'smic'), pos: { metro: .3, azur: -.6, ferru: .7, valdo: -.1, silic: .05, rose: .15 }, x: () => ({ v: .58, w: .50 }),
    t: () => 'On ne se fait pas concurrence sur le dos de ceux qui portent les caisses. Un salaire minimum décent, partout, et que le meilleur acier gagne.', c: S => 'Le vôtre est à ' + pc(S.P.smic) + ' du salaire médian. Au-delà d\'un certain niveau, il coûte des emplois peu qualifiés.',
    d: (S, x, v) => 'Salaire minimum à ' + pc(v) + ' du salaire médian au moins pendant cinq ans', f(S, sig, x, v, moi, k) { for (const j of sig) { j.sat += 2 * k; j.pr.indus *= 1 + .012 * k; j.pr.commerce *= 1 + .008 * k; } if (moi) eng(S, { k: 'smic', ids: sig.map(j => j.id), v, m: 60, n: 'Plancher social commun', mod: { sat0: .5 * k }, multi: 1 }); }
  },
  secours: {
    n: 'une caisse de secours mutuel', ic: 'dette', chef: 'rose', si: () => true, pos: { metro: -.45, azur: -.1, ferru: .5, valdo: .4, silic: -.2, rose: .75 }, x: S => ({ v: .008, w: .005 }),
    t: () => 'Un mauvais été chez nous, un haut-fourneau éteint chez vous : chacun coule dans son coin. Mettons un peu de côté, ensemble, chaque mois.', c: () => 'Une assurance : on paie quand tout va bien, on reçoit quand cela tourne mal.',
    d: (S, x, v) => kf(S.econ.gdpS * v) + ' par mois pendant cinq ans. En cas de coup dur, la caisse verse ' + kf(S.econ.gdpS * v * 75), f(S, sig, x, v, moi, k) { for (const j of sig) j.sec = S.t + 60; if (moi) eng(S, { k: 'secours', ids: sig.map(j => j.id), v, m: 60, n: 'Caisse de secours mutuel', mod: { cost: S.econ.gdpS * v * 1000 / Math.max(60, S.pop) }, multi: 1 }); }
  },
  libre: {
    n: 'la libre circulation', ic: 'pop', chef: 'silic', si: S => ouv(S, 'cat', 'edu'), pos: { metro: .4, azur: .6, ferru: -.45, valdo: -.6, silic: .9, rose: .15 }, x: () => ({ v: 1, w: .5 }),
    t: () => 'Une chercheuse a mis onze semaines à obtenir le droit de traverser la baie. À la nage, elle aurait mis une heure. Laissons les gens travailler où ils veulent.', c: () => 'Votre cité attirerait plus de monde. Vos diplômés pourraient aussi partir plus facilement.',
    d: (S, x, v) => v < 1 ? 'Permis simplifiés pour les saisonniers pendant cinq ans' : 'Chacun s\'installe où il veut entre signataires pendant cinq ans', f(S, sig, x, v, moi, k) { for (const j of sig) j.amen += .004 * v; if (moi) eng(S, { k: 'libre', ids: sig.map(j => j.id), v, m: 60, n: 'Libre circulation', mod: { mig: .12 * v, V1: .01 * v, sat0: -.3 * v }, multi: 1 }); }
  },
  mer: {
    n: 'des quotas de pêche', ic: 'bateau', chef: 'valdo', si: S => ouv(S, 'pan', 'journal') && S.mec && !S.mec.mer.pact && S.mec.mer.x < .85, pos: { metro: .1, azur: -.45, ferru: -.1, valdo: .5, silic: .3, rose: .45 }, x: () => ({ v: 1, w: .6 }),
    t: () => 'Mon grand-père rapportait des bars longs comme le bras. Moi, je rapporte des arêtes. Des quotas pour tous, et des contrôles.', c: S => 'Il reste ' + pc(S.mec.mer.x) + ' du poisson que la baie peut porter. Chaque cité gagne à pêcher un peu plus, et toutes y perdent à la fin.',
    d: (S, x, v) => v < 1 ? 'Repos de la baie au printemps. Un petit répit pour le poisson' : 'Un quota par cité, et le pacte de la mer entre en vigueur', f(S, sig, x, v, moi) { const q = S.mec.mer; if (v < 1) { q.x = Math.min(1, q.x + .12); return; } if (moi) { q.pact = S.t || 1; if (q.q > 0) q.q = 0; } else q.x = Math.min(1, q.x + .10); }
  }
};
const TX = (k, a) => a.multi ? N.MU[k] : N.TH[k], titre = (S, k, id) => { const q = id ? N.TH[k] : N.MU[k]; return typeof q.n === 'function' ? q.n(S, par(S, id)) : q.n; };

/* ---------- La séance ------------------------------------------------------------------------------------------------ */
N.multi = a => a.cer === 'conference';
N.begin = function (S, a) {
  const q = N.init(S), mu = N.multi(a), ids = mu ? S.econ.partners.filter(j => !j.emb).map(j => j.id) : [a.d.id], s = { S, a, multi: mu, ids, i: 0, res: [], rel: {}, vu: Object.assign({}, a.d.vu), prep: !!a.prep, x: {}, pos: {}, bonus: 0 };
  s.th = (a.d.th || []).filter(k => mu ? N.MU[k] && N.MU[k].si(S) : N.TH[k] && N.TH[k].u(S, par(S, a.d.id)) > 0); for (const k of s.th) { s.x[k] = mu ? N.MU[k].x(S) : N.TH[k].x(S, par(S, a.d.id)); if (mu) for (const id of ids) (s.pos[k] = s.pos[k] || {})[id] = N.MU[k].pos[id] + (rnd() - .5) * .3 + (k === 'secours' && par(S, id).crise ? .4 : 0); }
  const m = ids.reduce((t, id) => t + par(S, id).rel, 0) / Math.max(1, ids.length); s.amb = clamp(50 + (m - 50) * .6, 15, 85); s.leçon = !q.nb; return s;
};
const chef = id => ({ id, n: D.CITIES[id].leader, m: D.CITIES[id].role + ', ' + nm(id) }), sec = { id: 'sec', n: 'Votre secrétariat', m: 'à votre oreille' };
const bouge = (s, id, v) => { s.rel[id] = (s.rel[id] || 0) + v; }, amb = (s, v) => { s.amb = clamp(s.amb + v, 4, 96); };
/* Sait-on ce qu'elle acceptera ? Dossier préparé, conversation avant la séance, ou vieille connaissance */
N.sait = (s, id) => s.prep || !!s.vu[id] || par(s.S, id).rel >= 72;
N.chance = function (s, k, i) { const S = s.S, j = par(S, s.ids[0]), c = N.TH[k].con[i]; return clamp(c.p(S, j, s.x[k]) + (j.rel - 50) * .008 + N.init(S).par * .035 + (s.amb - 50) * .003 + (s.prep ? .06 : 0) + s.bonus, .05, .95); };
const dit = p => p > .72 ? 'Elle devrait accepter.' : p > .5 ? 'Elle peut accepter.' : p > .3 ? 'Elle hésitera.' : 'Elle refusera sans doute.';
const cher = (S, c, x) => c.cout && S.econ.cash < c.cout(x);

N.ouvre = function (s) {
  const S = s.S; if (!s.th.length) { for (const id of s.ids) bouge(s, id, 2); return { ...chef(s.ids[0]), t: 'Tout ce que j\'avais à vous demander est déjà réglé. Reste le café. Il est bon, d\'ailleurs.', opts: [{ n: 'Trinquer au café', f: () => N.clot(s) }] }; }
  const go = () => N.point(s), hi = { metro: 'J\'ai trois dossiers et quarante minutes. Commençons.', azur: 'Quelle vue ! On signerait n\'importe quoi ici. Enfin, vous, surtout.', ferru: 'Pas de discours. J\'ai des demandes, vous avez une table.', valdo: 'J\'ai apporté une bouteille. On l\'ouvrira si on s\'entend.', silic: 'J\'ai fait des fiches. Une par sujet, recto seulement.', rose: 'Vos massifs ont grandi. Vos ambitions aussi, me dit-on.' };
  const un = s.multi ? { ...chef('metro'), t: 'Sept cités, une seule table et ' + NB[s.th.length] + ' textes. Pour chacun, il faut cinq signatures. La vôtre compte autant que la mienne, profitez-en.', opts: [{ n: 'Ouvrir la séance', f: go }] } : { ...chef(s.ids[0]), t: hi[s.ids[0]], opts: [{ n: 'Je vous écoute', f: go }] };
  if (!s.leçon) return un; return { ...sec, t: 'Pour chaque demande, trois réponses : accepter, contre-proposer ou refuser. Si votre contre-proposition ne passe pas, il reste sa demande, ou rien. Un engagement signé dure des mois, et l\'on vous le rappellera.', c: 'Les engagements en cours se lisent dans « Cités voisines ».', opts: [{ n: 'C\'est noté', f: () => un }] };
};
N.point = function (s) { if (s.i >= s.th.length) return N.clot(s); return s.multi ? texte(s) : demande(s); };
const suite = s => { s.i++; return N.point(s); }, note = (s, k, st, n) => s.res.push({ k, st, n: cap(n) });

/* À deux */
function demande(s) {
  const S = s.S, k = s.th[s.i], q = N.TH[k], id = s.ids[0], j = par(S, id), x = s.x[k], T = titre(S, k, id), no = s.i + 1 + ' sur ' + s.th.length;
  const oui = () => { q.acc.f(S, j, x); bouge(s, id, 6); amb(s, 9); note(s, k, 'oui', T); return { ...chef(id), t: ['Parfait. Vous êtes quelqu\'un avec qui l\'on peut s\'entendre.', 'Voilà qui est réglé. J\'aime quand cela va vite.', 'Merci. Je le dirai chez nous, et je le dirai bien.'][s.i % 3], opts: [{ n: 'Poursuivre', f: () => suite(s) }] }; };
  const non = () => { bouge(s, id, -(2 + 4 * D.CITIES[id].fierce)); amb(s, -10); q.non && q.non(S, j); note(s, k, 'non', T); return { ...chef(id), t: D.CITIES[id].fierce > .55 ? 'Bien. Je retiens. J\'ai une excellente mémoire.' : ['Dommage. Nous en reparlerons.', 'Vous avez vos raisons. J\'aurai les miennes.'][s.i % 2], opts: [{ n: 'Poursuivre', f: () => suite(s) }] }; };
  const contre = () => ({ ...chef(id), sj: T, t: 'Je vous écoute. Que proposez-vous ?', opts: q.con.map((c, i) => ({ n: c.n, d: c.d(S, j, x) + '. ' + (cher(S, c, x) ? 'Trésorerie insuffisante.' : N.sait(s, id) ? dit(N.chance(s, k, i)) : 'Difficile de savoir ce qu\'elle en pensera.'), off: cher(S, c, x), f: () => propose(c, i) })).concat({ n: 'Revenir à sa demande', d: '', f: () => demande(s) }) });
  const propose = (c, i) => { if (rnd() < N.chance(s, k, i)) { c.f(S, j, x); bouge(s, id, 4); amb(s, 6); note(s, k, 'mi', c.n); return { ...chef(id), t: c.oui, opts: [{ n: 'Poursuivre', f: () => suite(s) }] }; } amb(s, -4); bouge(s, id, -.5); return { ...chef(id), sj: T, t: ['Non. J\'ai déjà fait un effort en venant jusqu\'ici. C\'est ma demande, ou rien.', 'Je ne peux pas rentrer avec cela. Ma demande, ou rien.', 'Joli essai. Ma demande, ou rien.'][s.i % 3], opts: [acc(), { n: 'Alors, rien', d: 'Rien ne change entre vous, sauf son humeur', f: non }] }; };
  const acc = () => ({ n: 'Accepter sa demande', d: q.acc.d(S, j, x) + (cher(S, q.acc, x) ? '. Trésorerie insuffisante' : ''), off: cher(S, q.acc, x), f: oui });
  return { ...chef(id), sj: 'Demande ' + no + ' : ' + T, t: q.t(S, j, x), c: q.c(S, j, x), opts: [Object.assign(acc(), { n: 'Accepter' }), { n: 'Contre-proposer', d: 'Une version qui vous convient mieux. Elle peut dire non', f: contre }, { n: 'Refuser', d: 'Rien ne change, et elle s\'en souviendra', f: non }] };
}

/* À plusieurs : avis de chacune selon le texte et votre position ; dv : effet d'un amendement */
N.avis = function (s, k, id, dv, st) { const p = s.pos[k][id]; return p + (dv && p < .1 ? dv : dv ? -.08 : 0) + .30 * (par(s.S, id).rel - 50) / 50 * (st == null ? 1 : st); };
const mot = v => v > .22 ? 'pour' : v < -.22 ? 'contre' : 'hésite';
N.tour = (s, k) => s.ids.map(id => ({ id, v: N.sait(s, id) || id === N.MU[k].chef ? mot(N.avis(s, k, id)) : '?' }));
function texte(s) {
  const S = s.S, k = s.th[s.i], q = N.MU[k], x = s.x[k], pres = s.ids.includes(q.chef) ? q.chef : s.ids.slice().sort((a, b) => s.pos[k][b] - s.pos[k][a])[0], no = s.i + 1 + ' sur ' + s.th.length, c2 = Math.round(80 + S.econ.gdpS * .25);
  const vote = (moi, v, dv, am) => { // dépouillement
    const sig = s.ids.filter(id => N.avis(s, k, id, dv, moi ? 1 : -1) + (rnd() - .5) * .16 > 0), n = sig.length + (moi ? 1 : 0), ok = n >= N.Q; if (!ok && am) { amb(s, -3); return { ...sec, sj: q.n, t: 'Votre amendement ne réunit que ' + (n < 2 ? 'votre voix' : NB[n] + ' signatures') + '. Il reste le texte d\'origine, ou rien.', pos: N.tour(s, k), opts: [{ n: 'Signer le texte d\'origine', d: q.d(S, x, x.v), f: () => vote(1, x.v, 0) }, { n: 'Alors, rien', d: 'Le texte peut passer sans vous', f: () => vote(0, x.v, 0) }] }; }
    if (ok) { if (dv > .3) payer(S, c2); q.f(S, sig.map(id => par(S, id)), x, v, moi, v === x.v ? 1 : .6); for (const e of N.init(S).eng) if (e.multi && !e.mk) e.mk = k; } for (const id of s.ids) { const p = s.pos[k][id], w = clamp(p * 5, -3, 3); bouge(s, id, moi ? w : -w * .8); } amb(s, ok ? moi ? 8 : -3 : -5); note(s, k, ok ? moi ? am ? 'mi' : 'oui' : 'sans' : 'non', q.n);
    const l = sig.map(nm), qui = l.concat(moi ? [S.name] : []); return { ...sec, sj: q.n, t: ok ? cap(NB[n]) + ' signatures : ' + et(qui) + '. ' + (moi ? 'L\'accord entre en vigueur entre les signataires.' : 'L\'accord entre en vigueur sans vous.') : (n ? cap(NB[n]) + (n > 1 ? ' signatures' : ' signature') + ' seulement' : 'Personne ne signe') + ', il en fallait ' + NB[N.Q] + '. Le texte est abandonné.', opts: [{ n: s.i + 1 < s.th.length ? 'Texte suivant' : 'Clore la séance', f: () => suite(s) }] };
  };
  const amende = () => ({ ...chef(pres), sj: q.n, t: 'Un amendement ? Allez-y, tout le monde écoute. Presque tout le monde.', pos: N.tour(s, k), opts: [{ n: 'Une version plus souple', d: q.d(S, x, x.w) + '. Les réticents se laisseront plus facilement tenter', f: () => vote(1, x.w, .28, 1) }, { n: 'Dédommager les réticents', d: 'Le texte entier, et ' + kf(c2) + ' de votre poche pour ceux qui y perdent' + (S.econ.cash < c2 ? '. Trésorerie insuffisante' : ''), off: S.econ.cash < c2, f: () => vote(1, x.v, .36, 1) }, { n: 'Revenir au texte', d: '', f: () => texte(s) }] });
  return { ...chef(pres), sj: 'Texte ' + no + ' : ' + q.n, t: q.t(x), c: q.c(S), pos: N.tour(s, k), opts: [{ n: 'Signer', d: q.d(S, x, x.v), f: () => vote(1, x.v, 0) }, { n: 'Contre-proposer', d: 'Un amendement, pour vous ou pour rallier les autres', f: amende }, { n: 'Refuser', d: 'Rien ne vous engage, mais les autres peuvent signer entre eux', f: () => vote(0, x.v, 0) }] };
}

/* Dernier mot, puis les comptes */
N.clot = function (s) {
  const g = s.res.filter(r => r.st === 'oui' || r.st === 'mi').length, n = s.res.length, id = s.ids[0]; return { ...chef(s.multi ? 'metro' : id), fin: 1, t: !n ? 'À bientôt, et gardez-moi de ces biscuits.' : s.multi ? (g ? 'Séance levée. ' + cap(NB[g]) + (g > 1 ? ' accords' : ' accord') + ' avec vous, et personne n\'a renversé son café. C\'est une bonne journée.' : 'Séance levée. On a beaucoup parlé. C\'est toujours cela.') : g === n ? 'Je repars les mains pleines, et vous aussi, j\'espère. À l\'année prochaine.' : g ? 'Tout n\'y est pas, mais l\'essentiel, si. À l\'année prochaine.' : 'Je rentre les mains vides. Le bateau sera plus léger, c\'est tout.', opts: [{ n: 'Se lever', f: null }] };
};
/* Tant que la séance n'est pas close, un départ laisse les demandes restantes sans réponse */
N.end = function (s, k) {
  if (s.fini) return s.fini; const S = s.S, q = N.init(S), mu = s.multi; k = k == null ? 1 : k; while (s.i < s.th.length && s.res.length < s.th.length) { const t = s.th[s.res.length]; note(s, t, 'non', titre(S, t, mu ? null : s.ids[0])); for (const id of s.ids) bouge(s, id, mu ? -1 : -3); s.i++; }
  const d = {}; for (const id of s.ids) { const j = par(S, id), v = (s.rel[id] || 0) * (s.rel[id] > 0 ? k : 1) + (s.amb - 50) / 25, a = j.rel; j.rel = clamp(j.rel + v, 0, 100); d[id] = Math.round((j.rel - a) * 10) / 10; }
  const g = s.res.filter(r => r.st === 'oui' || r.st === 'mi').length; if (g) Mec().trust(S, Math.min(1, .35 * g), mu ? 'Conférence de l\'Archipel' : 'Accord avec ' + nm(s.ids[0])); q.nb++; q.der[mu ? '*' : s.ids[0]] = S.t; for (const t of s.th) q.der[(mu ? '*' : '') + t] = S.t; q.hist.unshift({ t: S.t, id: mu ? null : s.ids[0], l: s.res.map(r => [r.n, r.st]) }); q.hist.length = Math.min(q.hist.length, 12);
  const n = s.res.length; say(S, (mu ? 'Conférence de l\'Archipel' : 'Négociation avec ' + nm(s.ids[0])) + ' : ' + (!n ? 'tout était déjà réglé' : g ? NB[g].replace(/^une$/, 'un') + (g > 1 ? ' accords' : ' accord') + ' sur ' + NB[n].replace(/^une$/, 'un') + (n > 1 ? ' sujets' : ' sujet') : 'aucun accord') + '.'); return s.fini = { res: s.res, d, g, n };
};
N.ST = { oui: ['Accepté', 'g'], mi: ['Compromis', 'g'], non: ['Rien', 'r'], sans: ['Signé sans vous', 'y'] };
/* Une séance sans affichage : adjoint, parties automatiques. how(s, nœud) renvoie le rang du choix */
N.joue = function (s, how) { let nd = N.ouvre(s), g = 0; while (nd && !nd.fin && g++ < 80) { let i = nd.opts.length > 1 ? how(s, nd) : 0; if (!nd.opts[i] || nd.opts[i].off) i = nd.opts.findIndex(o => !o.off); nd = nd.opts[i].f(); } return s; };
/* Prudence ordinaire : signer ce qui est gratuit, sinon proposer mieux, et ne pas revenir en arrière */
N.prudent = (s, nd) => { const o = nd.opts.map(x => x.n); if (o.includes('Contre-proposer')) return rnd() < .25 ? 0 : rnd() < .86 ? 1 : 2; if (o.includes('Revenir à sa demande') || o.includes('Revenir au texte')) return rnd() < .5 ? 0 : 1; return rnd() < .55 ? 0 : 1; };
N.auto = (S, a, how) => N.end(N.joue(N.begin(S, a), how || N.prudent));
/* Un adjoint négocie à votre place : des compromis, selon son talent */
N.deputy = function (S, a, ad) { const s = N.begin(S, a), sk = Agd().skill(S, ad, 'ext'); s.leçon = 0; s.bonus = (sk - .55) * .5; N.joue(s, (z, nd) => { const o = nd.opts.map(x => x.n); if (o.includes('Contre-proposer')) return 1; if (o.includes('Revenir à sa demande') || o.includes('Revenir au texte')) return o.includes('Revenir au texte') ? 0 : 1; return rnd() < sk ? 0 : 1; }); ad.x++; ad.c = Math.min(92, ad.c + .8); const r = N.end(s, .6); say(S, ad.n + ' a négocié à votre place : ' + (r.res.length ? r.res.map(x => low(x.n) + ', ' + low(N.ST[x.st][0])).join(' ; ') : 'rien à signaler') + '.'); return r; };
/* Dans les couloirs, avant de s'asseoir */
N.couloir = function (s, p, node) {
  const S = s.S, id = p.mai, c = D.CITIES[id], fin = t => node(t, null, 1); if (s.vu[id]) return fin('On se revoit à la table. Gardez-moi une place à l\'ombre.');
  const sonde = () => { s.vu[id] = 1; bouge(s, id, .5); if (!s.th.length) return fin('Oh, moi, je suis surtout là pour le buffet.'); if (s.multi) return fin('Entre nous ? ' + s.th.map(k => cap(N.MU[k].n) + ' : ' + { pour: 'je signe', contre: 'jamais', hésite: 'cela dépendra de la salle' }[mot(N.avis(s, k, id))]).join('. ') + '.'); const l = []; s.th.forEach(k => N.TH[k].con.forEach((q, i) => l.push([N.chance(s, k, i), q.n]))); l.sort((a, b) => b[0] - a[0]); const z = l[l.length - 1]; return fin('Entre nous ? « ' + l[0][1] + ' », je pourrais m\'en contenter. ' + (z[0] < .5 ? '« ' + z[1] + ' », en revanche, n\'y comptez pas trop.' : 'Je suis dans un bon jour, je crois.')); };
  return node('Avant de s\'asseoir, un peu d\'air. Vous vouliez me dire quelque chose ?', [{ n: 'Sonder', t: 'Entre nous, où pourriez-vous bouger ?', f: sonde }, { n: 'Détendre', t: 'Goûtez ces biscuits. Ils ont voté pour moi.', f: () => { s.vu[id] = s.vu[id] || 0; amb(s, 4); bouge(s, id, 1); return fin(c.fierce > .55 ? 'Je ne mange pas pendant le service. Bon. Un seul.' : 'Un biscuit électeur, voilà qui est nouveau.'); } }, { n: 'Prendre congé', t: 'À tout de suite.', f: () => fin('À tout de suite.') }]);
};

/* ---------- Quand et avec qui -------------------------------------------------------------------------------------------
   Une négociation à la fois, environ une par an ; une conférence tous les deux ans et demi, à partir du deuxième âge. */
N.why = function (S, a) { const l = (a.d.th || []).map(k => titre(S, k, N.multi(a) ? null : a.d.id)); if (N.multi(a)) return 'Les cités de l\'Archipel se retrouvent chez vous pour écrire des règles communes. À l\'ordre du jour : ' + et(l) + '.'; const c = D.CITIES[a.d.id]; return c.leader + ', de ' + c.n + ', demande à vous voir. ' + (l.length > 1 ? 'Au menu : ' : 'Un seul sujet : ') + et(l) + '.'; };
const libre = S => S.agd && !S.agd.dos.some(x => x.q.k === 'invit' && (N.CER.test(x.q.cer) || x.q.cer === 'rencontre')) && !S.agd.l.some(e => e.k === 'ceremonie' && (N.CER.test(e.a.cer) || e.a.cer === 'rencontre')) && S.agd.dos.length < 4;
N.sujets = function (S, j) { const q = N.init(S), l = []; for (const k in N.TH) { if (q.eng.some(e => e.ids.includes(j.id) && (e.k === k || k === 'fumees' && (e.k === 'cible' || e.k === 'fonds')))) continue; if (k === 'fisc' && q.eng.some(e => e.k === 'fisc') || k === 'douane' && q.eng.some(e => e.k === 'douane' && e.ids.includes(j.id))) continue; const u = N.TH[k].u(S, j) * (S.t - (q.der[k] == null ? -99 : q.der[k]) < 20 ? .35 : 1) * (.75 + .5 * rnd()); if (u > .25) l.push([k, u]); } return l.sort((a, b) => b[1] - a[1]); };
N.convoque = function (S, id, th) { // renvoie le dossier d'invitation
  const Dis = root.Dis; if (id) { const j = par(S, id), l = th ? th : N.sujets(S, j).slice(0, N.init(S).nb ? 3 : 2).map(x => x[0]); if (l.length) N.init(S).last = S.t; return l.length ? Dis.invite(S, 'negociation', { id, th: l }) : null; }
  const q = N.init(S), l = th || Object.keys(N.MU).filter(k => N.MU[k].si(S) && !q.eng.some(e => e.mk === k)).map(k => [k, rnd() * (S.t - (q.der['*' + k] == null ? -99 : q.der['*' + k]) < 40 ? .3 : 1)]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]); if (l.length) q.last = S.t; return l.length ? Dis.invite(S, 'conference', { th: l }) : null;
};
N.month = function (S) {
  const q = N.init(S); if (!q) return; const e = S.econ, o = e.out;
  for (const j of e.partners) if (j.sec > S.t && j.crise > 1 && rnd() < .35) j.crise--;
  for (const g of q.eng.slice()) {
    if (g.ids.length === 1 && par(S, g.ids[0]).emb) { lever(S, g); continue; }
    if (S.t >= g.t1) { lever(S, g); if (g.k === 'cible' && e.poll > g.v + .5) { S.tmods = S.tmods.filter(t => t.nego !== g.u); q.eng.push(g); N.rompre(S, g, true); continue; } q.par = clamp(q.par + (g.multi ? 1.5 : 1), -6, 6); for (const id of g.ids) { const j = par(S, id); j.rel = Math.min(100, j.rel + (g.multi ? 1 : 2.5)); } say(S, 'Engagement tenu jusqu\'au bout : ' + low(g.n) + '. Votre parole en sort grandie.'); continue; }
    if (N.tient(S, g)) { g.w = 0; g.ok = 1; } else { g.w = (g.w || 0) + 1; if (g.k === 'talents' || g.w > 3) { N.rompre(S, g, true); continue; } if (g.w === 1) say(S, (g.ok ? 'Vous ne respectez plus un engagement : ' : 'Un engagement attend toujours : ') + low(g.n) + '. Pour le tenir, ' + N.faire(S, g) + ' dans les deux mois.', 'warn'); }
    if (g.k === 'secours' && !(g.der > S.t - 24) && S.t > g.t0 + 2 && (e.cash < 0 || o.u > .15 || S.mec.ep)) { const v = e.gdpS * g.v * 75; g.der = S.t; e.cash += v; say(S, 'Coup dur : la caisse de secours mutuel vous verse ' + kf(v) + '.', 'eco'); }
  }
  if (!Riv().on(S) || !ouv(S, 'pan', 'budget') || !ouv(S, 'fn', 'agenda') || !o) return;
  if (q.nx == null) q.nx = S.t + 1 + Math.floor(rnd() * 3); if (q.nm == null && S.prog.age >= 2) q.nm = S.t + 5 + Math.floor(rnd() * 4); if (!libre(S) || S.t < 6 || q.last != null && S.t - q.last < 5) return; // jamais deux tables coup sur coup
  if (q.nm != null && S.t >= q.nm) { const r = N.convoque(S, null); q.nm = S.t + (r ? 26 + Math.floor(rnd() * 8) : 3); if (r) { q.nx = Math.max(q.nx, S.t + 6); return; } }
  if (S.t >= q.nx) { const l = e.partners.filter(j => !j.emb).map(j => { const t = N.sujets(S, j); return [j.id, t.slice(0, 3).reduce((a, x) => a + x[1], 0) * (S.t - (q.der[j.id] == null ? -99 : q.der[j.id]) < 22 ? .3 : 1) * (.7 + .6 * rnd())]; }).filter(x => x[1] > .5).sort((a, b) => b[1] - a[1]); const r = l.length && N.convoque(S, l[0][0]); q.nx = S.t + (r ? 11 + Math.floor(rnd() * 6) : 2); if (r) say(S, nm(l[0][0]) + ' demande à négocier. L\'invitation est sur votre bureau.'); }
};
/* Absence, report, refus poli */
N.rate = function (S, a, poli) { const l = N.multi(a) ? S.econ.partners.map(j => j.id) : [a.d.id], q = N.init(S); for (const id of l) { const j = par(S, id); j.rel = Math.max(0, j.rel - (poli ? 1.5 : 5) * (.7 + .6 * D.CITIES[id].fierce) / (l.length > 1 ? 1.6 : 1)); } q.der[N.multi(a) ? '*' : a.d.id] = S.t; say(S, poli ? (N.multi(a) ? 'La conférence se tiendra sans vous.' : nm(l[0]) + ' prend acte de votre refus de négocier.') : (N.multi(a) ? 'Six maires, sept chaises. Votre absence a occupé la moitié de la conférence.' : D.CITIES[l[0]].leader + ' a attendu une heure devant une table vide.'), poli ? 'dip' : 'warn'); };
N.reporte = function (S, a) { const q = N.init(S); if (N.multi(a)) q.nm = S.t + 4; else { q.nx = S.t + 3; const j = par(S, a.d.id); j.rel = Math.max(0, j.rel - .7); } say(S, 'Négociation repoussée de quelques mois.'); };
/* La liste des engagements, pour l'écran */
N.liste = (S, id) => N.init(S).eng.filter(e => !id || e.ids.includes(id));
N.mois = mois; root.Nego = N; if (typeof module !== 'undefined') module.exports = N;
})(typeof window !== 'undefined' ? window : globalThis);
