/* ============================================================================
   FLORIN — Icônes et portraits en pixels, dessinés à la main ou au hasard
   ========================================================================== */
(function (root) {
'use strict';
const PAL = { k: '#2b2140', w: '#ffffff', r: '#e8485c', R: '#b22f48', g: '#3fa66b', G: '#2a7d56', y: '#f4b73f', o: '#e98a3a', b: '#4c7be0', B: '#2f4fa8', v: '#8a63d8', p: '#f7a3c4', n: '#8a5b3c', N: '#c08a5c', s: '#cdc3dc', S: '#85779d', c: '#8fdcee', l: '#a9dd70' };
const A = {
  budget: '............|...kkkkkk...|..kyyyyyyk..|.kyywwyyyok.|.kywyyyyyok.|.kywykkyyok.|.kyyykyyyok.|.kyykkkyyok.|.kyyykyyyok.|..kooooook..|...kkkkkk...|............',
  eco: '............|.kk.........|.kk......rr.|.kk.....rrr.|.kk....rr.r.|.kk.rrrr....|.kkrr..bbb..|.kk....bbb..|.kk.gg.bbb..|.kk.gg.bbb..|.kkkkkkkkkk.|.kkkkkkkkkk.',
  dette: '............|.kkkkkkkkk..|.kwwwwwwwkk.|.kwSSSSwwwk.|.kwwwwwwwwk.|.kwSSSSSwwk.|.kwwwwwwwwk.|.kwSSSwrrwk.|.kwwwwrrrrk.|.kwwwwrrrrk.|.kkkkkkrrkk.|......r..r..',
  voisins: '......k.....|......kk....|......krk...|..kkk.krrk..|...kw.krrrk.|...kw.krrrrk|...kk.kkkkkk|.kkkkkkkkkk.|.knnnnnnnnk.|cckNNNNNNkcc|bbckkkkkkcbb|bbbbbbbbbbbb',
  conseil: '.....kk.....|...kkyykk...|.kkyyyyyykk.|kyyyyyyyyyyk|kkkkkkkkkkkk|..kwk..kwk..|..kwk..kwk..|..kwk..kwk..|..kwk..kwk..|.kkkkkkkkkk.|.kwwwwwwwwk.|kkkkkkkkkkkk',
  cantons: '............|.kkk..kkkkk.|kgggkkpppppk|kggggkpppppk|kggggkkppppk|kgggkbbkkkk.|.kkkbbbbkyyk|.kbbbbbkyyyk|.kbbbbkyyyyk|..kbbbkyyyk.|...kkk.kkk..|............',
  rue: '........kk..|......kkrk.y|....kkrrrk..|.kkkrrrrrkyy|krrrrrrrrk..|kwwrrrrrrkyy|kwwrrrrrrk..|.kkkrrrrrkyy|..kSkkrrrk..|..kSk.kkrk.y|...kk...kk..|............',
  societe: '............|..kkk..kkk..|.kNNNkknnnk.|.kNNNkknnnk.|..kkkkkkkk..|.krrrkkbbbk.|krrrrrbbbbbk|krrrrrbbbbbk|krrrrrbbbbbk|.kkkkkkkkkk.|............|............',
  journal: '............|kkkkkkkkkk..|kwwwwwwwwkk.|kwkkkkkkwksk|kwwwwwwwwksk|kwbbbwSSwksk|kwbbbwwwwksk|kwbbbwSSwksk|kwwwwwwwwksk|kwSSSSSSwksk|kkkkkkkkkkk.|............',
  options: '............|....kkkk....|.kk.kssk.kk.|.ksskssskssk|..ksssssssk.|.kkssk.kssk.|.kssk...kssk|.kkssk.kssk.|..ksssssssk.|.ksskssskssk|.kk.kssk.kk.|....kkkk....',
  aide: '............|...kkkkkk...|..kbbbbbbk..|.kbbwwwwbbk.|.kbwwbbwwbk.|.kbbbbbwwbk.|.kbbbbwwbbk.|.kbbbwwbbbk.|.kbbbbbbbbk.|.kbbbwwbbbk.|..kbbbbbbk..|...kkkkkk...',
  pop: '............|....kkkk....|...kNNNNk...|...kNNNNk...|...kNNNNk...|....kkkk....|...kkkkkk...|..krrrrrrk..|.krrrrrrrrk.|.krrrrrrrrk.|.krrrrrrrrk.|.kkkkkkkkkk.',
  smile: '............|...kkkkkk...|..kyyyyyyk..|.kyyyyyyyyk.|.kykyyyykyk.|.kykyyyykyk.|.kyyyyyyyyk.|.kykyyyykyk.|.kyykkkkyyk.|..kyyyyyyk..|...kkkkkk...|............',
  meh: '............|...kkkkkk...|..kooooook..|.koooooooook|.kokooookook|.kokooookook|.koooooooook|.koooooooook|.kookkkkoook|..kooooook..|...kkkkkk...|............',
  sad: '............|...kkkkkk...|..krrrrrrk..|.krrrrrrrrk.|.krkrrrrkrk.|.krkrrrrkrk.|.krrrrrrrrk.|.krrkkkkrrk.|.krkrrrrkrk.|..krrrrrrk..|...kkkkkk...|............',
  job: '............|....kkkk....|....k..k....|.kkkkkkkkkk.|.knnnnnnnnk.|.knnnnnnnnk.|.knnnyynnnk.|.kkkkyykkkk.|.knnnnnnnnk.|.knnnnnnnnk.|.kkkkkkkkkk.|............',
  bolt: '............|......kkkk..|.....kyyk...|....kyyk....|...kyyk.....|..kyyykkkk..|..kkkyyyyk..|....kyyyk...|...kyyyk....|...kyyk.....|..kykk......|..kk........',
  drop: '............|.....kk.....|....kbbk....|....kbbk....|...kbbbbk...|..kbcbbbbk..|..kcbbbbbk..|.kbcbbbbbbk.|.kbbbbbbbbk.|..kbbbbbbk..|...kbbbbk...|....kkkk....',
  play: '............|...kk.......|...kkkk.....|...kkkkk....|...kkkkkkk..|...kkkkkkkk.|...kkkkkkkk.|...kkkkkkk..|...kkkkk....|...kkkk.....|...kk.......|............',
  play2: '............|............|.kk...kk....|.kkk..kkk...|.kkkk.kkkk..|.kkkkkkkkkk.|.kkkkkkkkkk.|.kkkk.kkkk..|.kkk..kkk...|.kk...kk....|............|............',
  play3: '............|............|k...k...k...|kk..kk..kk..|kkk.kkk.kkk.|kkkkkkkkkkkk|kkkkkkkkkkkk|kkk.kkk.kkk.|kk..kk..kk..|k...k...k...|............|............',
  pause: '............|............|..kkk..kkk..|..kkk..kkk..|..kkk..kkk..|..kkk..kkk..|..kkk..kkk..|..kkk..kkk..|..kkk..kkk..|..kkk..kkk..|............|............',
  eye: '............|............|...kkkkkk...|..kwwwwwwk..|.kwwbbbbwwk.|kwwbbkkbbwwk|kwwbbkkbbwwk|.kwwbbbbwwk.|..kwwwwwwk..|...kkkkkk...|............|............',
  route: '............|..kkkkkkkk..|..kSSwwSSk..|..kSSwwSSk..|..kSSSSSSk..|..kSSwwSSk..|..kSSwwSSk..|..kSSSSSSk..|..kSSwwSSk..|..kSSwwSSk..|..kkkkkkkk..|............',
  zone: '............|.kkkk.kkkkk.|.kggk.kbbbk.|.kggk.kbbbk.|.kkkk.kbbbk.|......kkkkk.|.kkkkkk.kkk.|.kyyyyk.kpk.|.kyyyyk.kpk.|.kyyyyk.kpk.|.kkkkkk.kkk.|............',
  edu: '............|.....kk.....|...kkbbkk...|.kkbbbbbbkk.|kbbbbbbbbbbk|.kkbbbbbbkyk|...kkbbkk.y.|..kBkkkkBky.|..kBBBBBBky.|...kBBBBk...|....kkkk....|............',
  sante: '............|...kkkkkk...|...kwwwwk...|...kwrrwk...|.kkkwrrwkkk.|.kwwwrrwwwk.|.kwrrrrrrwk.|.kwrrrrrrwk.|.kwwwrrwwwk.|.kkkwrrwkkk.|...kwwwwk...|...kkkkkk...',
  vert: '............|....kkkk....|...kppppk...|.kkkppppkkk.|kpppkyykpppk|kpppyyyypppk|kpppkyykpppk|.kkkppppkkk.|...kppppk...|....kkkk.kk.|.....kgkkGk.|.....kgkkk..',
  cult: '............|..kkkkkkkk..|.kwwwwwwwwk.|.kwwwwwwwwk.|.kwkkwwkkwk.|.kwwwwwwwwk.|.kwwwwwwwwk.|.kwkwwwwkwk.|.kwwkkkkwwk.|..kwwwwwwk..|...kwwwwk...|....kkkk....',
  trans: '.....kk.....|...kkkkkk...|..krrrrrrk..|..krrrrrrk..|..kcccccck..|..kcccccck..|..kcccccck..|..krrrrrrk..|..kryrryrk..|..kkkkkkkk..|...k....k...|..kk....kk..',
  res: '............|.....k......|....kwk..k..|.k..kwk.kwk.|kwkkkwkkwk..|.kwwwkwwk...|..kkkwkk....|....kwk.....|....kwk.....|....kwk.....|...kkwkk....|...kkkkk....',
  bull: '............|........kkk.|.......kSSSk|......kSSSSk|.....kNkSSk.|....kNkkkk..|...kNk......|..kNk.......|.kNk........|kNk.........|kkk.........|............',
  plante: '............|....kkkk....|..kkllllkk..|.kllgllllgk.|.kglllgllgk.|.kgglllgggk.|..kggggggk..|...kkkkkk...|.....nn.....|.....nn.....|....knnk....|...kkkkkk...',
  main: '............|....kk......|...kwwk.....|...kwwk.....|...kwwkkk...|...kwwwwwkk.|.kkkwwwwwwwk|kwwkwwwwwwwk|.kwwwwwwwwwk|..kwwwwwwwk.|...kwwwwwk..|...kkkkkkk..',
  cal: '..k......k..|.kkkkkkkkkk.|.krrrrrrrrk.|.krrrrrrrrk.|.kkkkkkkkkk.|.kwwwwwwwwk.|.kwSwSwrrwk.|.kwwwwwrrwk.|.kwSwSwSwwk.|.kwwwwwwwwk.|.kkkkkkkkkk.|............',
  son: '............|......kk....|.....kbk..k.|....kbbk...k|.kkkbbbk.k.k|.kbbbbbk..kk|.kbbbbbk..kk|.kkkbbbk.k.k|....kbbk...k|.....kbk..k.|......kk....|............',
  muet: '............|......kk....|.....ksk....|....kssk....|.kkksssk.r.r|.ksssssk..r.|.ksssssk.r.r|.kkksssk....|....kssk....|.....ksk....|......kk....|............',
  star: '............|.....kk.....|....kyyk....|....kyyk....|.kkkyyyykkk.|.kyyyyyyyyk.|..kyyyyyyk..|...kyyyyk...|..kyyyyyyk..|..kyykkyyk..|..kkk..kkk..|............',
  info: '............|...kkkkkk...|..kyyyyyyk..|.kyyykkyyyk.|.kyyykkyyyk.|.kyyykkyyyk.|.kyyykkyyyk.|.kyyyyyyyyk.|.kyyykkyyyk.|..kyyyyyyk..|...kkkkkk...|............',
  lock: '............|....kkkk....|...kk..kk...|...k....k...|...k....k...|..kkkkkkkk..|..kyyyyyyk..|..kyykkyyk..|..kyykkyyk..|..kyyyyyyk..|..kkkkkkkk..|............',
  oui: '............|..........kk|.........kgk|........kgk.|.......kgk..|.kk...kgk...|kgk..kgk....|.kgkkgk.....|..kggk......|...kk.......|............|............',
  non: '............|.kk......kk.|.krk....krk.|..krk..krk..|...krkkrk...|....krrk....|....krrk....|...krkkrk...|..krk..krk..|.krk....krk.|.kk......kk.|............',
  soleil: '.....yy.....|.y...yy...y.|..y......y..|....yyyy....|...yyyyyy...|yy.yyyyyy.yy|yy.yyyyyy.yy|...yyyyyy...|....yyyy....|..y......y..|.y...yy...y.|.....yy.....',
  idee: '............|....kkkk....|...kyyyyk...|..kywyyyyk..|..kywyyyyk..|..kyyyyyyk..|...kyyyyk...|....kyyk....|....kkkk....|....kSSk....|....kkkk....|.....kk.....',
  hausse: '............|.......kkkkk|........gggk|.......ggggk|......ggkkgk|.k...ggk..kk|kgk.ggk.....|kgggggk.....|.kgggk......|..kgk.......|...k........|............',
  baisse: '............|...k........|..krk.......|.krrrk......|krrrrrk.....|krk.rrk.....|.k...rrk..kk|......rrkkrk|.......rrrrk|........rrrk|.......kkkkk|............',
  bateau: '......k.....|......kk....|......kwk...|......kwwk..|...kk.kwwwk.|..kwk.kwwwwk|.kwwk.kkkkkk|.kkkkkkkkkk.|.krrrrrrrrk.|cckrrrrrrkcc|bbckkkkkkcbb|bbbbbbbbbbbb',
  coeur: '............|..kk....kk..|.krrkkkkrrk.|krrrrkkrrrrk|krwrrrrrrrrk|krwrrrrrrrrk|krrrrrrrrrrk|.krrrrrrrrk.|..krrrrrrk..|...krrrrk...|....krrk....|.....kk.....',
  fleur: '............|....kkkk....|...krrrrk...|.kkkrrrrkkk.|krrrkyykrrrk|krrryyyyrrrk|krrrkyykrrrk|.kkkrrrrkkk.|...krrrrk...|....kkkk.kk.|.....kgkkGk.|.....kgkkk..',
  goutte: '............|.....kk.....|....kbbk....|....kbbk....|...kbbbbk...|..kbcbbbbk..|..kcbbbbbk..|.kbcbbbbbbk.|.kbbbbbbbbk.|..kbbbbbbk..|...kbbbbk...|....kkkk....',
  loupe: '............|...kkkk.....|..kccwck....|.kccwccck...|.kcwccccck..|.kccccccck..|.kcccccck...|..kcccck....|...kkkkkk...|.......knk..|........knk.|.........kk.',
  usine: '............|...ss..ss...|..ss..ss....|..kk..kk....|..kRk.kRk...|..kRk.kRk...|..kRkkkRkkk.|.krrrrrrrrk.|.krywrywryk.|.krywrywryk.|.krrrrrrrrk.|.kkkkkkkkkk.',
  maison: '............|.....kk.....|....krrk.kk.|...krrrrknk.|..krrrrrrnk.|.krrrrrrrrk.|.kkkkkkkkkk.|..kwwwwwwk..|..kwccwnnk..|..kwccwnnk..|..kwwwwnnk..|..kkkkkkkk..',
  don: '............|..kk....kk..|.kyyk..kyyk.|..kyykkyyk..|.kkkkyykkkk.|.krrryyrrrk.|.kkkkyykkkk.|..krryyrrk..|..krryyrrk..|..krryyrrk..|..krryyrrk..|..kkkkkkkk..',
  eclair: '............|......kkkk..|.....kyyk...|....kyyk....|...kyyk.....|..kyyykkkk..|..kkkyyyyk..|....kyyyk...|...kyyyk....|...kyyk.....|..kykk......|..kk........',
  chemin: '............|...kkkk.....|...krrrkkk..|...krrrrrk..|...krrrrrk..|...kkkkrrk..|...k...kkk..|...k........|..kkkkkkk...|.kggggggkkk.|kggggggggggk|kkkkkkkkkkkk',
  labo: '............|....kkkk....|.....ww.....|....kwwk....|....kwwk....|...kwwwwk...|...kwwwwk...|..kvvvvvvk..|..kvpvvpvk..|.kvvvvvvvvk.|.kvvpvvvvvk.|.kkkkkkkkkk.',
  filieres: '............|.kkk....kkk.|.kyk....krk.|.kkkkkkkkkk.|...k....k...|...k....k...|....kkkk....|....kggk....|....kkkk....|...k....k...|.kkkk..kkkk.|.kbbk..kvvk.',
  projets: '............|.k..........|.kkkkkkkkkk.|.kyyyyyyyyk.|.kkykkkkkkk.|..kyk.....k.|..kyk.....k.|..kyk....kkk|..kyk....krk|..kyk....kkk|.kkykk......|.kkkkkkkkkk.',
  marche: '.....kkk....|....kNNk....|....kNNk....|.....kkk....|....krrkk...|...krrrrkk..|...k.krrk.k.|.....kbbk...|....kbbkbk..|...kbk..kbk.|..kbk...kkk.|..kkk.......',
  disque: '............|.kkkkkkkkkk.|.kbwwwwwbbk.|.kbwwwkwbbk.|.kbwwwkwbbk.|.kbwwwwwbbk.|.kbbbbbbbbk.|.kbwwwwwwbk.|.kbwSSSSwbk.|.kbwwwwwwbk.|.kbwSSSSwbk.|.kkkkkkkkkk.',
  bull2: '............|........kk..|......kkrk..|....kkrrrk..|.kkkrrrrrk..|.krrrrrrrk.y|.krrrrrrrkyy|.krrrrrrrk.y|.kkkrrrrrk..|...kkkrrrk..|...kSkkkrk..|...kkk..kk..',
  note: '............|....kkkkkkk.|....kvvvvvk.|....kkkkkvk.|....kk..kvk.|....kk..kvk.|....kk..kvk.|.kkkkk.kkvk.|kvvvkkkvvvk.|kvvvkkvvvvk.|.kkk..kkkk..|............'
};
const cache = {};
const Ic = {};
Ic.names = Object.keys(A); Ic.raw = A;
Ic.url = function (n) { if (cache[n]) return cache[n]; const c = document.createElement('canvas'); c.width = c.height = 12; const g = c.getContext('2d'); (A[n] || A.info).split('|').forEach((r, y) => { for (let x = 0; x < 12; x++) if (PAL[r[x]]) { g.fillStyle = PAL[r[x]]; g.fillRect(x, y, 1, 1); } }); return cache[n] = c.toDataURL(); };
Ic.el = function (n, s, alt) { const i = document.createElement('img'); i.src = Ic.url(n); i.className = 'ic'; i.width = i.height = s || 24; i.alt = alt || ''; i.draggable = false; return i; };

/* ---------- Visages : le même habitant que dans la rue, vu de face ------------------------------------ */
const HATS = { h4: ['cap', '#ffffff'], h5: ['beret', '#5a4a62'], k3: ['cap', '#f4b73f'], ouv: ['dome', '#f4c83f'], chef: ['toque', '#faf6f0'], jard: ['paille', '#e9c878'], tour: ['paille', '#fff3d8'], jou: ['beret', '#b2433c'], pomp: ['dome', '#d9483f'], poli: ['kepi', '#1c2244'] };
Ic.face = function (k, s, size, bg) {
  const key = 'f' + k + s + (bg || ''); if (!cache[key]) {
    const o = root.Models.PNJ[k] || {}, PL = root.Gfx.PAL, f = Math.fround(s), H = v => '#' + v.toString(16).padStart(6, '0'), at = (l, m) => H(l[Math.floor(f * m) % l.length]), dk = (h, q) => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * q).toString(16).padStart(2, '0')).join(''); const c = document.createElement('canvas'); c.width = c.height = 24; const g = c.getContext('2d'), P = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const sk = at(PL.skin, 83), sd = dk(sk, .84), hr = o.hair != null ? H(o.hair) : at(PL.hair, 127), hd = dk(hr, .78), top = o.top != null ? H(o.top) : o.topM ? at(PL.bot, 67) : at(PL.car, 41), td = dk(top, .82), kid = k[0] === 'k', y = kid ? 1 : 0, b = bg || '#cfe6f2'; P(0, 0, 24, 24, b); P(0, 16, 24, 8, dk(b, .93)); for (let i = 0; i < 6; i++) P((i * 7 + Math.floor(f * 91)) % 24, (i * 5 + 2) % 15, 1, 1, dk(b, .9));
    const st = o.h || 'court'; if (st === 'long') P(5, 6, 14, 14, hd); if (st === 'carre') P(5, 6, 14, 10, hd); if (st === 'boucle') P(4, 4, 16, 9, hd); if (st === 'queue') P(17, 6, 3, 9, hd); if (st === 'couettes') { P(3, 7, 3, 7, hr); P(18, 7, 3, 7, hr); P(4, 7, 2, 1, '#e8485c'); P(18, 7, 2, 1, '#e8485c'); }
    P(4, 19, 16, 5, top); P(5, 18, 14, 1, top); P(4, 20, 2, 4, td); P(18, 20, 2, 4, td); P(10, 16, 4, 3, sd); if (o.open) { P(10, 18, 4, 6, '#fff8ec'); P(9, 18, 1, 6, td); P(14, 18, 1, 6, td); if (o.open === 2) { P(11, 19, 2, 5, o.tie ? H(o.tie) : '#b22f48'); } }
    P(6, 6, 12, 10, sk); P(7, 16, 10, 1, sk); P(5, 9, 1, 3, sd); P(18, 9, 1, 3, sd); P(7, 16, 10, 1, sd); if (st !== 'chauve') { P(6, 4, 12, 3, hr); P(5, 5, 1, 4, hr); P(18, 5, 1, 4, hr); P(6, 7, 2, 1, hr); if (st === 'court') P(14, 7, 4, 1, hr); if (st === 'carre') { P(6, 7, 12, 1, hr); P(5, 5, 1, 10, hr); P(18, 5, 1, 10, hr); } if (st === 'long') { P(6, 7, 5, 1, hr); P(5, 5, 1, 13, hr); P(18, 5, 1, 13, hr); } if (st === 'boucle') { P(5, 3, 14, 3, hr); P(4, 5, 2, 5, hr); P(18, 5, 2, 5, hr); P(7, 2, 10, 1, hr); } if (st === 'chignon') { P(9, 1, 6, 3, hr); P(6, 7, 3, 1, hr); } if (st === 'queue' || st === 'couettes') P(6, 7, 12, 1, hr); P(7, 4, 4, 1, dk(hr, 1.0)); } else { P(5, 8, 1, 4, hr); P(18, 8, 1, 4, hr); P(9, 6, 5, 1, dk(sk, 1)); }
    const ey = 10 + y; P(8, ey, 2, 2, '#ffffff'); P(14, ey, 2, 2, '#ffffff'); P(9, ey, 1, 2, '#2b2140'); P(14, ey, 1, 2, '#2b2140'); P(8, ey - 2, 2, 1, hd); P(14, ey - 2, 2, 1, hd); P(11, ey + 2, 2, 1, sd); P(10, 14, 4, 1, o.lip ? H(o.lip) : '#a8524a'); if (o.blush || kid) { P(7, 13, 2, 1, '#f2a08c'); P(15, 13, 2, 1, '#f2a08c'); }
    if (o.barbe) { P(6, 13, 12, 4, hr); P(10, 14, 4, 1, '#b2574a'); P(8, 17, 8, 1, hr); } if (o.moust) P(9, 13, 6, 1, hr); if (o.lun) { g.fillStyle = '#2b2140'; for (const x of [7, 13]) { P(x, ey - 1, 4, 1, '#2b2140'); P(x, ey + 2, 4, 1, '#2b2140'); P(x, ey, 1, 2, '#2b2140'); P(x + 3, ey, 1, 2, '#2b2140'); } P(11, ey, 2, 1, '#2b2140'); }
    const t = HATS[k]; if (t) { const [n, col] = t, cd = dk(col, .82); if (n === 'cap') { P(5, 2, 14, 5, col); P(5, 6, 16, 1, cd); } if (n === 'beret') { P(4, 3, 15, 3, col); P(6, 2, 11, 1, col); P(4, 5, 15, 1, cd); } if (n === 'dome') { P(5, 2, 14, 4, col); P(7, 1, 10, 1, col); P(4, 6, 16, 1, cd); P(11, 1, 2, 5, cd); } if (n === 'toque') { P(6, 0, 12, 5, col); P(7, 5, 10, 2, cd); } if (n === 'paille') { P(7, 1, 10, 4, col); P(2, 5, 20, 2, col); P(7, 4, 10, 1, k === 'jard' ? '#c84f58' : '#4c7be0'); P(2, 6, 20, 1, cd); } if (n === 'kepi') { P(5, 2, 14, 4, col); P(5, 5, 14, 1, '#dfe6ff'); P(6, 6, 12, 1, '#0f1226'); P(11, 3, 2, 2, '#f2c14a'); } }
    if (k === 'elu' || k === 'elue') { const cs = ['#3458c0', '#fff8ec', '#e2404f']; for (let i = 0; i < 14; i++) for (let j = 0; j < 3; j++) P(5 + i, 18 + Math.floor(i / 2.6) + j, 1, 1, cs[j]); } if (k === 'ouv') { P(6, 20, 2, 4, '#f8f4b0'); P(16, 20, 2, 4, '#f8f4b0'); } if (k === 'f4') P(7, 17, 10, 2, '#f4b73f'); if (k === 'jard') { P(7, 19, 2, 5, '#4f7a52'); P(15, 19, 2, 5, '#4f7a52'); } if (k === 'soig') { P(14, 21, 3, 1, '#3fbf7f'); P(15, 20, 1, 3, '#3fbf7f'); } cache[key] = c.toDataURL();
  } const i = document.createElement('img'); i.src = cache[key]; i.className = 'ic pt'; i.width = i.height = size || 48; i.alt = ''; i.draggable = false; return i;
};
/* Portrait d'une personne nommée : même visage que sa silhouette dans la rue */
Ic.portrait = function (seed, col, s, n, rk) { const f = root.Models.face(seed, n, rk), t = [1, 3, 5].map(i => Math.round(parseInt(col.slice(i, i + 2), 16) * .45 + 255 * .55).toString(16).padStart(2, '0')).join(''); return Ic.face(f.k, f.s, s, '#' + t); };
root.Icons = Ic;
})(window);
