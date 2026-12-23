#!/usr/bin/env python3
"""Fabrique « Florin Pixel », la police du jeu, à partir de dessins 5 x 7.
Usage : python3 outils/police.py   ->   css/police.css (police intégrée en base64)
Nécessite fontTools (pip install fonttools)."""
import base64, io, os
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

U = 100  # unités par pixel
G = {}
def g(ch, rows, base=0):
    """rows : lignes de haut en bas ; base : nombre de lignes sous la ligne de base"""
    G[ch] = (rows.split(), base)

g('A', '.XXX. X...X X...X XXXXX X...X X...X X...X'); g('B', 'XXXX. X...X X...X XXXX. X...X X...X XXXX.')
g('C', '.XXX. X...X X.... X.... X.... X...X .XXX.'); g('D', 'XXXX. X...X X...X X...X X...X X...X XXXX.')
g('E', 'XXXXX X.... X.... XXXX. X.... X.... XXXXX'); g('F', 'XXXXX X.... X.... XXXX. X.... X.... X....')
g('G', '.XXX. X...X X.... X.XXX X...X X...X .XXX.'); g('H', 'X...X X...X X...X XXXXX X...X X...X X...X')
g('I', 'XXX .X. .X. .X. .X. .X. XXX'); g('J', '...X ...X ...X ...X X..X X..X .XX.')
g('K', 'X...X X..X. X.X.. XX... X.X.. X..X. X...X'); g('L', 'X... X... X... X... X... X... XXXX')
g('M', 'X...X XX.XX X.X.X X.X.X X...X X...X X...X'); g('N', 'X...X XX..X X.X.X X..XX X...X X...X X...X')
g('O', '.XXX. X...X X...X X...X X...X X...X .XXX.'); g('P', 'XXXX. X...X X...X XXXX. X.... X.... X....')
g('Q', '.XXX. X...X X...X X...X X.X.X X..X. .XX.X'); g('R', 'XXXX. X...X X...X XXXX. X.X.. X..X. X...X')
g('S', '.XXXX X.... X.... .XXX. ....X ....X XXXX.'); g('T', 'XXXXX ..X.. ..X.. ..X.. ..X.. ..X.. ..X..')
g('U', 'X...X X...X X...X X...X X...X X...X .XXX.'); g('V', 'X...X X...X X...X X...X X...X .X.X. ..X..')
g('W', 'X...X X...X X...X X.X.X X.X.X X.X.X .X.X.'); g('X', 'X...X X...X .X.X. ..X.. .X.X. X...X X...X')
g('Y', 'X...X X...X .X.X. ..X.. ..X.. ..X.. ..X..'); g('Z', 'XXXXX ....X ...X. ..X.. .X... X.... XXXXX')

g('a', '.XXX. ....X .XXXX X...X .XXXX'); g('b', 'X.... X.... XXXX. X...X X...X X...X XXXX.')
g('c', '.XXX X... X... X... .XXX'); g('d', '....X ....X .XXXX X...X X...X X...X .XXXX')
g('e', '.XXX. X...X XXXXX X.... .XXXX'); g('f', '..XX .X.. XXXX .X.. .X.. .X.. .X..')
g('g', '.XXXX X...X X...X X...X .XXXX ....X .XXX.', 2); g('h', 'X.... X.... XXXX. X...X X...X X...X X...X')
g('i', 'X . X X X X X'); g('j', '..X ... ..X ..X ..X ..X ..X XX.', 1)
g('k', 'X... X... X..X X.X. XX.. X.X. X..X'); g('l', 'X. X. X. X. X. X. .X')
g('m', 'XX.X. X.X.X X.X.X X.X.X X.X.X'); g('n', 'XXXX. X...X X...X X...X X...X')
g('o', '.XXX. X...X X...X X...X .XXX.'); g('p', 'XXXX. X...X X...X X...X XXXX. X.... X....', 2)
g('q', '.XXXX X...X X...X X...X .XXXX ....X ....X', 2); g('r', 'X.XX XX.. X... X... X...')
g('s', '.XXX X... .XX. ...X XXX.'); g('t', '.X.. .X.. XXXX .X.. .X.. .X.. ..XX')
g('u', 'X...X X...X X...X X...X .XXXX'); g('v', 'X...X X...X X...X .X.X. ..X..')
g('w', 'X...X X.X.X X.X.X X.X.X .X.X.'); g('x', 'X...X .X.X. ..X.. .X.X. X...X')
g('y', 'X...X X...X X...X X...X .XXXX ....X .XXX.', 2); g('z', 'XXXX ...X .XX. X... XXXX')

g('0', '.XXX. X...X X..XX X.X.X XX..X X...X .XXX.'); g('1', '..X.. .XX.. ..X.. ..X.. ..X.. ..X.. .XXX.')
g('2', '.XXX. X...X ....X ..XX. .X... X.... XXXXX'); g('3', '.XXX. X...X ....X ..XX. ....X X...X .XXX.')
g('4', '...X. ..XX. .X.X. X..X. XXXXX ...X. ...X.'); g('5', 'XXXXX X.... XXXX. ....X ....X X...X .XXX.')
g('6', '..XX. .X... X.... XXXX. X...X X...X .XXX.'); g('7', 'XXXXX ....X ...X. ..X.. ..X.. .X... .X...')
g('8', '.XXX. X...X X...X .XXX. X...X X...X .XXX.'); g('9', '.XXX. X...X X...X .XXXX ....X ...X. .XX..')

g('.', 'X'); g(',', '.X .X X.', 2); g(':', 'X . . . X'); g(';', '.X .. .. .. .X X.', 1); g('!', 'X X X X X . X'); g('?', '.XXX. X...X ....X ...X. ..X.. ..... ..X..')
g('-', 'XXX . .'.replace(' .', ' ...')); g('−', 'XXXX .... ....'); g('–', 'XXXX .... ....'); g('—', 'XXXXXX ...... ......'); g('+', '..X.. ..X.. XXXXX ..X.. ..X..'); g('=', 'XXXX .... XXXX ....')
g('/', '....X ....X ...X. ..X.. .X... X.... X....'); g('%', 'XX..X XX..X ...X. ..X.. .X... X..XX X..XX'); g('(', '.X X. X. X. X. X. .X'); g(')', 'X. .X .X .X .X .X X.')
g("'", 'X X X . . . .'); g('’', '.X .X X. .. .. .. ..'); g('"', 'X.X X.X X.X ... ... ... ...'); g('«', '.X.X X.X. .X.X .... .'.replace(' .', ' ....', 0).rsplit(' ', 1)[0]); g('»', 'X.X. .X.X X.X. ....')
g('·', 'X . .'); g('…', 'X.X.X'); g('&', '.XX.. X..X. X..X. .XX.. X.X.X X..X. .XX.X'); g('*', 'X.X .X. X.X ... ... ...'); g('°', '.X. X.X .X. ... ... ... ...'); g('#', '.X.X. XXXXX .X.X. .X.X. XXXXX .X.X.')
g('<', '...X ..X. .X.. X... .X.. ..X. ...X'); g('>', 'X... .X.. ..X. ...X ..X. .X.. X...'); g('_', 'XXXXX', 1); g('×', 'X...X .X.X. ..X.. .X.X. X...X'); g('²', 'XX. ..X .X. XXX ... ... ...'); g('₂', 'XX. ..X .X. XXX', 1)
g('ƒ', '..XX. .X... .X... XXXX. .X... .X... .X... X....', 1); g('€', '..XXX .X... XXXX. .X... XXXX. .X... ..XXX')
g('→', '..X.. ...X. XXXXX ...X. ..X..'); g('▲', '..X.. .XXX. XXXXX .....'); g('▼', 'XXXXX .XXX. ..X.. .....'); g('★', '..X.. ..X.. XXXXX .XXX. .X.X.'); g('œ', '.XXXXX. X..X..X X..XXXX X..X... .XXXXXX'); g('Œ', '.XXXXXX X..X... X..X... X..XXX. X..X... X..X... .XXXXXX')
g('σ', '.XXXX X..X. X...X X...X .XXX.'); g('τ', 'XXXX .X.. .X.. .X.. ..X.'); g('λ', 'X.... .X... ..X.. .X.X. X...X'); g('ı', 'X X X X X')

ACC = {'`': ['X.', '.X'], '´': ['.X', 'X.'], '^': ['.X.', 'X.X'], '¨': ['X.X'], '~': ['.X.X', 'X.X.']}
def acc(ch, base, a, up):
    rows, b = G[base]; w = max(map(len, rows)); A = ACC[a]; aw = len(A[0]); W = max(w, aw); o = (W - w) // 2; oa = (W - aw + (1 if a == '´' else 0)) // 2
    top = [('.' * oa + r).ljust(W, '.') for r in A]; h = len(rows) - b; pad = max(0, (7 if up else 5) + (1 if not up or len(A) == 1 else 0) - h)
    G[ch] = (top + ['.' * W] * pad + [('.' * o + r).ljust(W, '.') for r in rows], b)
for ch, b, a in [('à', 'a', '`'), ('â', 'a', '^'), ('é', 'e', '´'), ('è', 'e', '`'), ('ê', 'e', '^'), ('ë', 'e', '¨'), ('î', 'ı', '^'), ('ï', 'ı', '¨'), ('ô', 'o', '^'), ('ù', 'u', '`'), ('û', 'u', '^'), ('ü', 'u', '¨')]: acc(ch, b, a, False)
for ch, b, a in [('À', 'A', '`'), ('Â', 'A', '^'), ('É', 'E', '´'), ('È', 'E', '`'), ('Ê', 'E', '^'), ('Î', 'I', '^'), ('Ô', 'O', '^'), ('Û', 'U', '^')]: acc(ch, b, a, True)
for ch, b in [('ç', 'c'), ('Ç', 'C')]:
    r, _ = G[b]; w = len(r[0]); G[ch] = (r + ['..X'.ljust(w, '.'), '.X.'.ljust(w, '.')], 2)

def build(bold):
    names, cmap, glyphs, adv = ['.notdef', 'space', 'nbsp', 'nnbsp'], {32: 'space', 0xA0: 'nbsp', 0x202F: 'nnbsp'}, {}, {}
    e = TTGlyphPen(None).glyph(); 
    for n, w in [('.notdef', 4), ('space', 3), ('nbsp', 3), ('nnbsp', 2)]: glyphs[n] = e; adv[n] = (w * U, 0)
    x = 45 if bold else 0
    for ch, (rows, base) in G.items():
        n = 'u%04X' % ord(ch); names.append(n); cmap[ord(ch)] = n; pen = TTGlyphPen(None); W = max(map(len, rows))
        for i, r in enumerate(rows):
            y = (len(rows) - i - 1 - base) * U; j = 0
            while j < len(r):
                if r[j] != 'X': j += 1; continue
                k = j
                while k < len(r) and r[k] == 'X': k += 1
                x0, x1, y0, y1 = j * U, k * U + x, y - 1, y + U + 1
                pen.moveTo((x0, y0)); pen.lineTo((x0, y1)); pen.lineTo((x1, y1)); pen.lineTo((x1, y0)); pen.closePath(); j = k
        glyphs[n] = pen.glyph(); adv[n] = ((W + 1) * U + x, 0)
    fb = FontBuilder(1000, isTTF=True); fb.setupGlyphOrder(names); fb.setupCharacterMap(cmap); fb.setupGlyf(glyphs)
    for n in names:
        gl = fb.font['glyf'][n]; adv[n] = (adv[n][0], gl.xMin if gl.numberOfContours else 0)
    fb.setupHorizontalMetrics(adv); fb.setupHorizontalHeader(ascent=950, descent=-250); fb.setupNameTable({'familyName': 'Florin Pixel', 'styleName': 'Bold' if bold else 'Regular'})
    fb.setupOS2(sTypoAscender=950, sTypoDescender=-250, sTypoLineGap=0, usWinAscent=950, usWinDescent=250, sxHeight=500, sCapHeight=700, usWeightClass=700 if bold else 400); fb.setupPost()
    b = io.BytesIO(); fb.save(b); return base64.b64encode(b.getvalue()).decode()

here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, '..', 'css', 'police.css')
with open(out, 'w') as f:
    f.write('/* Police « Florin Pixel », dessinée pour le jeu. Fichier produit par outils/police.py */\n')
    for bold, w in [(False, 400), (True, 700)]: f.write("@font-face{font-family:'Florin Pixel';font-weight:%d;font-display:block;src:url(data:font/ttf;base64,%s) format('truetype')}\n" % (w, build(bold)))
print(len(G), 'glyphes,', os.path.getsize(out) // 1024, 'Ko')
