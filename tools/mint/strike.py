#!/usr/bin/env python3
"""勲章を打つ。面の絵 medals/型.webp と、mint.js の DATA(形・金属・色・綬)を書く。勲章を足す時や、絵を直す時に走らせる

  python3 tools/test/serve.py 8130 . &
  python3 tools/mint/relief.py                 機体の浮き彫りの元。CS_MINT(初めは /tmp/check-six-mint)に置く。1度作れば使い回せる
  python3 tools/mint/strike.py [型 ...]        型を選ばなければ全部
  python3 tools/mint/sheet.py                  一覧と知らせに使う小さな絵 medals.webp
  python3 tools/stamp.py
足す時は、medals.js の MEDALS と MDL、ここの @die の関数と RIB に同じ名前で書く。並びは MDL の順(横に6つずつ)
字は英語だけ。小さくて読めないので、名前と条件は画面の方に各言語で出す
"""
import json, os, re, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from die import *
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RUST = (.17, .040, .010)
NAVY, RED, TEAL, GREEN, BLACK, WHITE, ORANGE, VIOLET, SKY, WINE, SAND = (.012, .035, .16), (.24, .010, .016), (.004, .10, .11), (.010, .085, .030), (.010, .011, .014), (.62, .64, .62), (.50, .115, .008), (.045, .014, .13), (.03, .16, .38), (.11, .006, .03), (.42, .27, .11)
D = {}
def die(f): D[f.__name__] = f; return f
@die
def first(): d = coin('CHECK SIX', 'FIRST KILL'); d.stamp('over_f86', at=(.02, .02), size=.80, turn=52); return d, circle(), 'bronze', 'gold', NAVY
@die
def ace():
    P = star_pts(5, .985, .46); d = Die(.13); star_facets(d, 5, .985, .46, .60); medallion(d, .50, n=30, bead=54); d.stamp('top_f5e', at=(0, .03), size=.60); [d.raise_(poly(star_pts(5, .062, .025, 90, (.72 * C(rad(90 + 72 * i)), .72 * Sn(rad(90 + 72 * i))))), .012, .03, rough=.12, metal=1, shade=.4) for i in range(5)]; return d, rounded(P, .02, 3), 'silver', 'gold', NAVY
@die
def thirty():
    P = star_pts(8, .985, .66); d = Die(.13); star_facets(d, 8, .985, .66, .58); medallion(d, .66, field='', bead=0, metal=0); m = disc(.60); field(d, m, 1); leafs(d, .49, -76, 62, 12); leafs(d, .49, 256, 118, 12); M = line_text('30', 0, -.02, .40, .10); d.raise_(M, .03, .022, rough=.16, metal=1, enamel=0, shade=.6); d.raise_(poly(star_pts(5, .075, .030, 90, (0, .37))), .014, .03, rough=.12, metal=1, enamel=0); return d, P, 'gold', 'gold', RED
@die
def link():
    d = coin('HAT TRICK', 'THREE IN A ROW', n=40)
    for i, (x, y, s) in enumerate([(-.25, .22, .46), (.02, -.01, .46), (.29, -.24, .46)]): d.stamp('top_mig21', at=(x, y), size=s, turn=-45, metal=i % 2 ^ 1)
    return d, scallop(20), 'silver', 'gold', WINE
@die
def four():
    P = star_pts(4, .985, .60, 90); d = Die(.13); star_facets(d, 4, .985, .60, .56); medallion(d, .66, field='', bead=0); m = disc(.60); field(d, m, 1); rays(d, 24, .10, .05, .60)
    for a in range(4): t = a * 90; d.stamp('top_mig29', at=(.375 * C(rad(t)), .375 * Sn(rad(t))), size=.235, turn=t - 90, metal=1, edge=.008)
    d.raise_(disc(.13), .02, .01, rough=.12, metal=0, enamel=0); star_facets(d, 5, .115, .046, .7); return d, P, 'gold', 'white', NAVY
@die
def far():
    d = coin('LONG SHOT', 'OVER 500 METERS', 'rings'); trail(d, [(-.60, -.40), (-.44, -.29)], .016); trail(d, [(-.36, -.235), (-.20, -.125)], .013); trail(d, [(-.13, -.08), (.00, .01)], .010); sight(d, .20, .15, .19); d.stamp('top_mig15', at=(.20, .15), size=.150, turn=-60, metal=0, edge=.006); return d, circle(), 'bronze', 'gold', TEAL
@die
def near(): d = coin('POINT BLANK', 'INSIDE 80 METERS', 'stipple'); d.stamp('front_mig15', at=(0, .30), size=1.62, crop=disc(.690), metal=1, tilt=.95); return d, circle(), 'bronze', 'silver', RED
@die
def face(): d = coin('HEAD ON', 'WHO BLINKS FIRST', n=40); d.stamp('q_mig29', at=(.24, .17), size=.44, turn=-14, flip=True, metal=0); d.stamp('q_f16c', at=(-.20, -.14), size=.50, turn=16, metal=1); return d, circle(), 'bronze', 'gold', BLACK
@die
def side(): d = coin('DEFLECTION', 'LEAD THE TARGET', 'rings'); d.stamp('side_mig17', at=(-.10, -.06), size=.56, turn=12, metal=1); sight(d, .42, .26, .12, 0); return d, circle(), 'bronze', 'gold', GREEN
@die
def inv():
    d = coin('UPSIDE DOWN', 'INVERTED KILL', 'stipple'); m = disc(.675); q = Die(.5); stipple(q, m, .30); ridge(q, [(-.42, -.30), (-.08, -.16), (.30, -.24), (.60, -.38), (-.66, -.38)], -.70, m, seed=4)      # 下に作った山を裏返して、空のあるはずの所に掛ける
    for a in ('gx', 'gy', 'ao', 'mo', 'ro'): z = getattr(q, a)[::-1]; z = -z if a == 'gy' else z; w = (m > .5) & (Y > .12); getattr(d, a)[w] = z[w]
    d.stamp('side_f4e', at=(0, -.16), size=.70, turn=172, metal=1); return d, circle(), 'bronze', 'gold', NAVY
@die
def dirt():
    d = coin('MANEUVER KILL', 'INTO THE GROUND', 'stipple'); m = disc(.675); ridge(d, [(-.44, -.10), (-.10, .02), (.36, -.06), (.62, -.20), (-.66, -.22)], -.52, m, seed=9); burst(d, .20, -.30, 11, .30, .13, 1, 12); burst(d, .20, -.30, 9, .15, .07, 0, 30); trail(d, curve((-.46, .46), (-.08, .44), (.10, .10)), .030, 0); d.stamp('over_mig17', at=(.02, .14), size=.50, turn=-22, metal=1); return d, circle(), 'bronze', 'gold', RUST
@die
def low(): d = coin('ON THE DECK', 'BELOW 100 METERS', 'rays', n=36); m = disc(.675); d.bake(); sea(d, -.10, m); d.stamp('side_f5e', at=(.02, .06), size=.64, turn=4, metal=1); return d, circle(), 'bronze', 'gold', SKY
@die
def dodge():
    P = rounded(hexa, .06); d = Die(.13); M, q = rim(d, P, .06, .04); d.add(-.012 * ss(.06, .075, q)); d.bake(); rays(d, 42, .13, .05, 1.); field(d, ss(.066, .076, q), 1)
    for p0, p1, p2 in (((-.72, -.34), (-.30, -.42), (-.16, -.72)), ((.72, -.36), (.52, .06), (.70, .34)), ((-.74, .30), (-.40, .36), (-.24, .74))): trail(d, curve(p0, p1, p2), .014, 1); a = np.arctan2(p2[1] - p1[1], p2[0] - p1[0]); missile(d, p2[0] + .02 * C(a), p2[1] + .02 * Sn(a), a, .26, 0)
    d.stamp('over_f16c', at=(.02, .02), size=.66, turn=28, metal=1); return d, P, 'silver', 'gold', NAVY
CRACK = [(.965, .10), (.60, .02), (.44, .16), (.22, -.02), (.08, .10), (-.06, -.06)]
@die
def edge():
    d = coin('BY A THREAD', 'STILL FLYING', 'stipple', pip=False); d.stamp('top_f86', at=(-.06, -.04), size=.62, turn=0, metal=1); P = np.array(CRACK); im = Image.new('L', (N, N), 0); dr = ImageDraw.Draw(im); q = lambda p: ((p[0] + 1) / 2 * N, (1 - p[1]) / 2 * N)
    for (a, b), w in zip(zip(CRACK[:-1], CRACK[1:]), (30, 24, 18, 13, 8)): dr.line([q(a), q(b)], fill=255, width=w)
    for a, b, w in (((.44, .16), (.52, .42), 12), ((.52, .42), (.44, .58), 7), ((.22, -.02), (.30, -.30), 10), ((.30, -.30), (.22, -.44), 6), ((.60, .02), (.70, -.16), 9)): dr.line([q(a), q(b)], fill=255, width=w)
    k = G((np.asarray(im) > 128).astype(np.float32), 1.0); gx, gy = grad(G(np.minimum(dist(k > .5), .012), 1) * 1.); s = k; d.gx = lerp(d.gx, -gx * 1.8, s); d.gy = lerp(d.gy, -gy * 1.8, s); d.ao *= lerp(1, .10, s); d.ro = lerp(d.ro, .6, s); d.en *= 1 - s; d.mo *= 1 - s
    chip = [(.965 * C(rad(a)), .965 * Sn(rad(a))) for a in np.linspace(33, 360 + 6, 84)] + [(.80, .13), (.71, .24), (.76, .36)]; return d, chip, 'steel', 'silver', WINE
@die
def clean():
    P = shield; d = Die(.06); M, q = rim(d, P, .055, .04); torus_ = .020 * np.sqrt(np.clip(1 - np.abs((q - .115) / .014) ** 2, 0, 1)); d.add(torus_); d.bake(); field(d, ss(.062, .068, q) * ss(.102, .098, q), 1); inner = q > .135; a = np.where(X > 0, 1, -1); up = Y > .02; d.gx[inner] = (a * np.where(up, -.30, -.42))[inner]; d.gy[inner] = np.where(up, .26, -.34)[inner]; d.ro[inner] = .02; d.stamp('front_f15k', at=(0, .02), size=.70, metal=1); M2 = line_text('UNTOUCHED', 0, -.36, .10, .12); d.raise_(M2, .012, .007, rough=.18, metal=1, shade=.4); return d, P, 'silver', 'gold', WHITE
@die
def thrift():
    d = Die(.13); torus(d, .925, .038, .04, 2.4); torus(d, .876, .011, .012); d.bake(); m = disc(.865); field(d, m, 1); 
    for i in range(12): a = i * np.pi / 6 + np.pi / 2; shell(d, .27 * C(a), .27 * Sn(a), a, .56)
    M = disc(.30); d.raise_(M, .03, .014, rough=.12, metal=0, enamel=0, shade=.7); torus(d, .275, .020, .024); d.bake(); rays(d, 30, .15, .03, .25); d.raise_(line_text('60', 0, 0, .24, .08), .022, .014, rough=.16, metal=1, shade=.6); return d, circle(), 'silver', 'gold', GREEN
@die
def save(): d = coin('WINGMAN SAVED', 'NEVER ALONE'); d.stamp('top_f5e', at=(-.24, -.16), size=.44, turn=-24, metal=0); d.stamp('top_f5e', at=(.17, .10), size=.62, turn=-24, metal=1); return d, circle(), 'bronze', 'gold', TEAL
@die
def pair():
    d = coin('IN SYNC', 'TWO SHIP', n=36); trail(d, curve((-.52, -.44), (.02, -.20), (.30, .30)), .020, 0); trail(d, curve((.52, -.44), (-.02, -.20), (-.30, .30)), .020, 1); d.stamp('top_kf21', at=(-.25, .20), size=.42, turn=30, metal=1); d.stamp('top_kf21', at=(.25, .20), size=.42, turn=-30, metal=0); return d, circle(), 'bronze', 'gold', SKY
@die
def prop():
    d = coin('PROPS STRIKE BACK', 'PISTON POWER', n=40)
    for i in range(4): t = rad(45 + 90 * i); u, v = X * C(t) + (Y + .02) * Sn(t), -X * Sn(t) + (Y + .02) * C(t); w = .050 * np.sqrt(np.clip(np.sin(np.clip((u - .04) / .58, 0, 1) * np.pi) ** .55, 0, 1)); M = (np.abs(v) < w) & (u > .05) & (u < .62); d.raise_(M.astype(np.float32), .012, .02, rough=.2, metal=0, enamel=0, shade=.5); tw = M * .30 * np.sign(1); d.gx += -Sn(t) * tw * .7; d.gy += C(t) * tw * .7
    d.stamp('front_p51', at=(0, -.02), size=.84, metal=1); return d, scallop(24), 'silver', 'gold', NAVY
@die
def types():
    P = star_pts(10, .985, .74); d = Die(.13); star_facets(d, 10, .985, .74, .5); medallion(d, .745, field='', bead=88); m = disc(.665); field(d, m, 1); d.gx *= 1; 
    for i, k in enumerate(('p51', 'f86', 'f4e', 'f16c', 'kf21')): a = 90 + 72 * i; d.stamp('top_' + k, at=(.405 * C(rad(a)), .405 * Sn(rad(a))), size=.265, turn=a - 90, metal=1, edge=.008)
    d.raise_(disc(.13), .02, .01, rough=.12, metal=0, enamel=0); star_facets(d, 5, .115, .046, .7); return d, P, 'gold', 'white', GREEN
@die
def fleet():
    P = star_pts(16, .985, .80); d = Die(.13); star_facets(d, 16, .985, .80, .5); medallion(d, .80, field='', bead=0); m = disc(.745); field(d, m, 1); L = ['p51', 'f86', 'f5a', 'f4d', 'a37', 'f5e', 'f16c', 'f15k', 'fa50', 'f35a', 'kf21', 'mig15', 'mig21', 'mig29']
    for i, k in enumerate(L): a = 90 + 360 / len(L) * i; d.stamp('top_' + k, at=(.585 * C(rad(a)), .585 * Sn(rad(a))), size=.135, turn=a - 90, metal=1, edge=.006, shade=.6)
    d.raise_(disc(.415), .03, .014, rough=.12, metal=0, enamel=0, shade=.7); torus(d, .39, .020, .026); beads(d, .352, 48, .010); d.bake(); rays(d, 32, .15, .03, .33); star_facets(d, 5, .31, .125, .72); d.mo = lerp(d.mo, 1, poly(star_pts(5, .31, .125))); return d, P, 'gold', 'white', NAVY
@die
def ops():
    P = star_pts(8, .985, .66); d = Die(.13); star_facets(d, 8, .985, .66, .58); medallion(d, .62, field='', bead=70); m = disc(.545); field(d, m, 1); star_facets(d, 4, .52, .10, .8, 90); d.mo = lerp(d.mo, 1, poly(star_pts(4, .52, .10))); d.en *= 1 - poly(star_pts(4, .52, .10)); return d, P, 'gold', 'gold', TEAL
def badge(en, turn=0):
    P = rounded(hexa, .06); d = Die(.13); M, q = rim(d, P, .055, .04); d.add(.018 * np.sqrt(np.clip(1 - np.abs((q - .100) / .012) ** 2, 0, 1))); d.bake(); field(d, ss(.118, .124, q), 1); return d, P, q
FV = {'N': (0, -.52, .34), 'B': (0, .0, .27), 'F': (0, .26, .17), 'E': (-.21, .03, .13), 'L': (-.54, -.04, .0), 'K': (-.29, -.31, .05), 'O': (-.50, .24, .02), 'T': (-.46, .68, .05), 'I': (-.13, .32, .09), 'C': (0, -.60, .10)}
@die
def fox():
    d, P, q = badge(ORANGE); facets(d, FV, [('N', 'B', 'E'), ('N', 'E', 'K'), ('E', 'L', 'K'), ('E', 'O', 'L'), ('E', 'B', 'F'), ('E', 'F', 'I'), ('E', 'I', 'O'), ('O', 'I', 'T'), ('N', 'K', 'C')], at=(0, -.01), size=.92)
    for s in (1, -1): e = poly([(s * x * .92, y * .92 - .01) for x, y in ((-.40, .31), (-.24, .335), (-.42, .56))]); d.en = lerp(d.en, 1, e); d.ro = lerp(d.ro, .05, e); d.gx *= 1 - e; d.gy *= 1 - e; w = poly([(s * x * .92, y * .92 - .01) for x, y in ((-.09, -.035), (-.27, .035), (-.30, .075), (-.13, .035))]); d.ao *= 1 - .96 * w; d.gx *= 1 - w; d.gy *= 1 - w
    w = poly([(-.055 * .92, -.47 * .92), (.055 * .92, -.47 * .92), (0, -.55 * .92)]); d.ao *= 1 - .92 * w; return d, P, 'steel', 'gold', ORANGE
@die
def honcho(): d, P, q = badge(WINE); star_facets(d, 12, .72, .40, .62); S = poly(star_pts(12, .72, .40)); d.en *= 1 - S; d.mo *= 1 - S; d.ro = lerp(d.ro, .16, S); d.ao *= 1 - .6 * G(S, 12) * (1 - S); d.stamp('front_mig15', at=(0, .10), size=.88, metal=1, rough=.26); return d, P, 'steel', 'gold', WINE
@die
def twins(): d, P, q = badge(GREEN); d.stamp('over_mig21', at=(-.21, -.02), size=.60, turn=62, metal=1); d.stamp('over_mig21', at=(.21, -.02), size=.60, turn=-62, flip=True, metal=0); [d.raise_(poly(star_pts(5, .075, .030, 90, (x, .60))), .014, .03, rough=.12, metal=m, enamel=0) for x, m in ((-.12, 1), (.12, 0))]; return d, P, 'steel', 'gold', GREEN
@die
def shade():
    d, P, q = badge(VIOLET); mo = (disc(.56, (-.03, .04)) - disc(.50, (.17, .13))).clip(0, 1); d.raise_(mo, .035, .06, rough=.30, metal=1, enamel=0, shade=.5); g = np.random.default_rng(5)
    for _ in range(26): x, y = g.uniform(-.7, .7, 2); s = g.uniform(.006, .013); (np.hypot(x + .03, y - .04) > .58 or np.hypot(x - .17, y - .13) < .42) and abs(x) < .70 and d.raise_(disc(s, (x, y)), .006, s, rough=.1, metal=1, enamel=0, shade=0)
    d.stamp('over_mig29', at=(.14, -.10), size=.66, turn=36, metal=0, rough=.30, shade=.9); return d, P, 'steel', 'silver', VIOLET
@die
def tutor():
    d, P, q = badge(TEAL); leafs(d, .60, -78, 40, 12, .092); leafs(d, .60, 258, 140, 12, .092); d.stamp('front_mig29', at=(0, .22), size=.66, metal=0, rough=.26)
    for i in range(3): y = -.10 - .13 * i; d.raise_(poly([(-.27, y + .10), (0, y - .06), (.27, y + .10), (.27, y + .03), (0, y - .13), (-.27, y + .03)]), .016, .02, rough=.18, metal=1, enamel=0, shade=.5)
    return d, P, 'steel', 'gold', TEAL
# ---------- 綬の色 ----------
RIB = dict(first='n4 w1 r2 w1 n4', ace='w1 n2 y1 n3 y1 n2 w1', thirty='r3 d1 r1 d2 r1 d1 r3', link='m2 w1 m1 w1 m1 w1 m2', four='n2 d1 n1 w2 n1 d1 n2', far='t4 w1 t1 w1 t4', near='r5 k2 r5', face='k3 r2 y1 r2 k3', side='g3 y1 g2 w1 g2 y1 g3', inv='w2 n2 w1 n4 w1 n2 w2', dirt='b3 o1 b2 o1 b2 o1 b3', low='s4 w1 n2 w1 s4', dodge='n3 y1 w1 y1 n1 y1 w1 y1 n3', edge='e2 m5 e1 m1 e1', clean='w4 s1 w2 s1 w4', thrift='g2 d2 g3 d2 g2', save='t2 w2 t2 r1 t2 w2 t2', pair='s3 w1 s2 y2 s2 w1 s3', prop='n2 e2 n2 w1 n2 e2 n2', types='g2 r1 y1 n1 w1 k1 g2', fleet='n1 d2 n1 d1 r2 d1 n1 d2 n1', ops='t3 d1 t1 d1 t1 d1 t3', fox='k2 o4 w1 o4 k2', honcho='k1 m3 e1 m2 e1 m3 k1', twins='k2 g3 d1 k1 e1 g3 k2', shade='k3 v3 e1 v3 k3', tutor='k2 t3 d1 t1 d1 t3 k2')

def maps(d, k, n=512, q=90):
    """左半分は法線(R G)と陰(B)、右半分は七宝・2つ目の金属・粗さ"""
    nn, ao, en, mo, ro = d.maps(n); b = lambda a: np.clip(np.round(a * 255), 0, 255).astype(np.uint8); L = np.stack([b(nn[..., 0] * .5 + .5), b(nn[..., 1] * .5 + .5), b(ao)], -1); Q = np.stack([b(en), b(mo), b(ro)], -1); p = f'{ROOT}/medals/{k}.webp'; Image.fromarray(np.concatenate([L, Q], 1)).save(p, quality=q, method=6, use_sharp_yuv=True); return os.path.getsize(p)
if __name__ == '__main__':
    p = ROOT + '/mint.js'; s = open(p, encoding='utf8').read()
    for k in sys.argv[1:] or D:
        d, P, m1, m2, en = D[k](); z = maps(d, k); n = len(P); shape = 0 if n == 96 else 20 if n == 240 else 24 if n == 288 else [round(round(float(v), 4) * 1000) for q in P for v in q]; row = f"  {k}: {{ s: {json.dumps(shape, separators=(',', ':'))}, a: '{m1}', b: '{m2}', e: {json.dumps(en, separators=(',', ':'))}, r: '{RIB[k]}' }}"
        old = re.search(rf"^  {k}: \{{ s: .*? \}}(?=,?$)", s, re.M); s = s[:old.start()] + row + s[old.end():] if old else s.replace("\n};\nconst METAL", ",\n" + row + "\n};\nconst METAL", 1); print(k, z, 'bytes')
    open(p, 'w', encoding='utf8').write(s)
