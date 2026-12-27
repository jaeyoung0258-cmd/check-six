#!/usr/bin/env python3
"""ポータル版の機体の絵を作る。実物の国籍標識・部隊の印・国や空軍の名前を消し、決まった国の物ではない印に描き替えて plain/ に置く

  pip install opencv-python numpy
  python3 tools/plain_marks.py [機種…]

planes/<機種>.webp(色)と <機種>_d.webp(標識だけの層。塗装を替えた時に写す)を読む。場所は _d の画素(1024)で書いてある
  ROUND  丸い標識。胴や翼の形に合わせて歪んで描かれているので、その歪みを円と帯(星)から読み取り、同じ歪みで新しい印を描く
         青の側は 丸に白い菱形、赤の側は 白い縁の菱形。目立たない灰色の標識は、元の濃さのまま菱形を抜く
  WIPE   消す所。[x0, y0, x1, y1]、後ろに 'dark' があれば、その中の暗い画素だけ(下に灯りの帯がある所)
P-51 と F-86 は塗っていない金属なので、標識の形が光沢(_m)と高さ(_h)の絵にもある。そちらも直す
"""
import cv2, numpy as np, os, sys
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); os.makedirs('plain', exist_ok=True)
STAR = {'il10': [[371, 52, 433, 112], [590, 222, 652, 282], [141, 371, 213, 442], [810, 371, 882, 442], [141, 531, 213, 602], [810, 531, 882, 602]], 'mig15': [[230, 50, 317, 101], [706, 220, 793, 271], [121, 537, 205, 621], [818, 537, 902, 621]], 'mig17': [[184, 44, 263, 96], [760, 214, 839, 266], [128, 525, 208, 591], [815, 525, 895, 591]], 'mig19s': [[336, 44, 392, 85], [631, 214, 687, 255], [113, 525, 198, 603], [825, 525, 910, 603]],
        'su7': [[298, 50, 346, 97], [677, 220, 725, 267], [125, 509, 214, 612], [809, 509, 898, 612]], 'a5': [[273, 50, 319, 91], [704, 220, 750, 261], [129, 526, 213, 603], [810, 526, 894, 603]], 'mig23': [[194, 48, 239, 91], [784, 218, 829, 261], [130, 371, 205, 446], [818, 371, 893, 446], [130, 531, 205, 606], [818, 531, 893, 606]], 'su25': [[132, 157, 169, 198], [490, 277, 527, 318]], 'mig29': [[226, 387, 314, 432], [709, 387, 797, 432], [226, 547, 314, 592], [709, 547, 797, 592], [31, 704, 135, 727], [376, 704, 480, 727]]}
ROUND = {'p51': [[632, 81, 803, 176], [632, 220, 803, 317], [53, 604, 169, 732], [598, 604, 714, 732]], 'f86': [[726, 106, 791, 132], [726, 267, 791, 293], [68, 618, 142, 718], [626, 618, 698, 718]], 'f5a': [[195, 55, 270, 101], [753, 225, 828, 271], [85, 351, 288, 442], [85, 511, 288, 602]], 'f4d': [[502, 56, 587, 97], [436, 226, 521, 267], [199, 367, 367, 440], [199, 540, 367, 608]], 'f4e': [[502, 56, 587, 97], [436, 226, 521, 267], [199, 367, 367, 440], [199, 540, 367, 608]],
         'f5e': [[290, 63, 369, 100], [655, 233, 734, 270], [79, 340, 302, 442], [79, 500, 302, 602]], 'f16c': [[122, 32, 180, 55], [843, 202, 901, 225], [129, 378, 262, 428], [129, 538, 262, 588]], 'f15k': [[147, 51, 199, 73], [824, 51, 876, 73], [102, 545, 160, 572], [102, 745, 160, 772]], 'fa50': [[124, 22, 192, 48], [831, 192, 899, 218], [70, 381, 185, 434], [70, 541, 185, 594]], 'f35a': [[134, 390, 293, 425], [134, 550, 293, 585], [379, 821, 433, 837], [590, 821, 644, 837]],
         'kf21': [[124, 381, 248, 429], [124, 553, 248, 582], [109, 787, 301, 804], [722, 787, 914, 804]]}
WIPE = {'p51': [[800, 737, 825, 762], [942, 737, 967, 762]], 'f86': [[388, 98, 580, 124], [388, 274, 580, 300], [798, 790, 860, 809], [933, 790, 993, 809]], 'f5a': [[743, 66, 838, 86], [185, 236, 280, 256], [712, 350, 939, 443], [712, 510, 939, 603], [118, 682, 222, 693.5], [288, 682, 387, 693.5]],
        'f4d': [[812, 54, 938, 106, 'dark'], [85, 224, 211, 276, 'dark'], [84, 703, 150, 714.5], [354, 703, 421, 714.5], [104, 735, 124.5, 749], [318, 735, 334.5, 749]], 'f4e': [[835, 67, 924, 102, 'dark'], [99, 237, 188, 272, 'dark'], [78, 721, 134, 733.5], [315, 721, 364.5, 733.5], [126, 736, 145, 749], [339, 736, 356, 749]],
        'f5e': [[369.3, 85, 494, 98.5], [530, 255, 654.8, 268.5], [765, 74, 811, 111], [212, 244, 258, 281], [704, 45, 758, 84], [265, 215, 319, 254], [704, 346, 945, 443], [704, 506, 945, 603], [80, 682, 180, 693.3], [330, 682, 432, 693.3], [100, 716.8, 133, 728], [376, 716.8, 413, 728]],
        'f16c': [[0, 732, 34, 750], [364, 732, 408, 741.3], [364, 741.3, 386, 750]], 'f15k': [[600, 397, 661, 408.3], [628, 408.3, 655.6, 421], [808, 397, 869, 408.3], [850, 408.3, 876.5, 421], [943, 146, 973, 173], [610, 231, 640, 258]], 'fa50': [[696, 85, 772, 95.6], [250, 254, 327, 265.6], [119, 749, 166, 770], [344, 749, 387, 770], [384, 749, 396.5, 757]],
        'f35a': [[716, 102, 781, 118], [243, 272, 307, 288], [70, 705, 208, 741], [303, 705, 441, 741]], 'kf21': [[753, 107.4, 833, 118], [192, 277.4, 271, 288], [38, 724, 162, 751], [343, 724, 470, 751]], 'mig21': [[169, 68, 227, 108], [132, 242, 189, 282]]}
METAL = {'p51', 'f86'}; G = 3        # G 描く時の細かさ

def ellipse(M):      # 塗られた所を楕円とみなす。中心と、円をその形へ移す行列
    y, x = np.nonzero(M); c = np.array([x.mean(), y.mean()]); d = np.stack([x, y], 1) - c; S = d.T @ d / len(d) * 4; return c, S
def frame(S, u):     # u の向きと、それに対する(歪む前は直角だった)向き
    E = np.linalg.inv(S); u = u / np.sqrt(u @ E @ u); v = np.array([-(E @ u)[1], (E @ u)[0]]); v = v / np.sqrt(v @ E @ v); return u, v
DISC = {'p51': .56, 'f86': .47, 'f5a': .53, 'f5e': .53, 'f4d': .50, 'f4e': .50, 'f16c': .50, 'f15k': .46, 'fa50': .45, 'f35a': .50, 'kf21': .45}      # 帯の端までの長さのうち、丸が占める割合
def band_axis(A, share):    # 青の側。両脇の帯の端から横の向きを読み、丸の分だけを切り出して楕円を当てる
    m = A > 40; c, S = ellipse(m); u = np.linalg.eigh(S)[1][:, 1]; y, x = np.nonzero(m); p = np.stack([x, y], 1).astype(float)
    for _ in range(4): E = np.linalg.inv(S); t = (p - c) @ E @ u / (u @ E @ u); hi, lo = np.percentile(t, [99.7, .3]); mid, top = (hi + lo) / 2, (hi - lo) / 2; c = c + u * mid; t = t - mid; u = p[t > top * .82].mean(0) - p[t < -top * .82].mean(0); u = u / np.hypot(*u); top_ = top
    q = p[np.abs(t) < top_ * share]; c = q.mean(0); d = q - c; return c, d.T @ d / len(d) * 4, u
def star_axis(im, A):       # 赤の側。星の角の向きを読む
    c, S = ellipse(A > 90); w, V = np.linalg.eigh(S); M = V * np.sqrt(w); red = (im[..., 2] > 110) & (im[..., 1] < 90) & (im[..., 0] < 90) & (A > 90); y, x = np.nonzero(red); d = (np.stack([x, y], 1) - c) @ np.linalg.inv(M).T; r = np.hypot(*d.T); k = r < .62; t = np.arctan2(d[k, 1], d[k, 0]); a = np.angle(np.sum(r[k] ** 3 * np.exp(5j * t))) / 5
    up = min((M @ np.array([np.cos(a + i * np.pi * 2 / 5), np.sin(a + i * np.pi * 2 / 5)]) for i in range(5)), key=lambda p: -abs(p[1]) / np.hypot(*p)); u, v = frame(S, up); return c, S, v      # 上の向きに対して横
def poly(shape, c, u, v, pts, k):      # 円の中の座標で書いた形を、歪ませて塗る。0〜1
    m = np.zeros((shape[0] * G, shape[1] * G), np.uint8); p = (np.array([c + a * u + b * v for a, b in pts]) + .5) * k * G - .5; cv2.fillPoly(m, [np.round(p * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); return cv2.resize(m, (shape[1], shape[0]), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
CIRCLE = [(np.cos(t), np.sin(t)) for t in np.linspace(0, 2 * np.pi, 72, endpoint=False)]; gem = lambda a, b: [(a, 0), (0, b), (-a, 0), (0, -b)]
over = lambda im, m, col, a=1.: im * (1 - m[..., None] * a) + np.array(col, np.float32) * m[..., None] * a

def plain(id):
    P = f'planes/{id}'; base = cv2.imread(P + '.webp').astype(np.float32); D = cv2.imread(P + '_d.webp', cv2.IMREAD_UNCHANGED); K = base.shape[0] // 1024; A = D[..., 3].copy(); gone = np.zeros(A.shape, np.uint8); jobs = []
    for q in WIPE.get(id, []):
        x0, y0, x1, y1 = [int(round(v)) for v in q[:4]]; m = A[y0:y1, x0:x1] > 6
        if len(q) > 4: m &= D[y0:y1, x0:x1, :3].max(2) < 118; m = cv2.dilate(m.astype(np.uint8), np.ones((2, 2), np.uint8)) > 0
        gone[y0:y1, x0:x1][m] = 1
    for blue, L in ((True, ROUND.get(id, [])), (False, STAR.get(id, []))):
        for b in L:
            x0, y0, x1, y1 = b[0] - 6, b[1] - 6, b[2] + 6, b[3] + 6; x0, y0 = max(0, x0), max(0, y0); s = np.s_[y0:y1, x0:x1]; a = A[s].copy(); a[:, :max(0, b[0] - x0 - 2)] = 0; a[:, b[2] - x0 + 2:] = 0; o = np.array([x0, y0], float); c, S, u = band_axis(a, DISC[id]) if blue else star_axis(D[s][..., :3], a); u, v = frame(S, u); jobs.append((blue, s, c, u, v, a)); gone[s][a > 6] = 1
    # 色は、元の標識から取る
    big = cv2.resize(gone * 255, None, fx=K, fy=K, interpolation=cv2.INTER_LINEAR); hole = cv2.dilate((big > 20).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * K + 3, 2 * K + 3))); out = fill(base, hole); dec = D.astype(np.float32); dec[..., 3][gone > 0] = 0
    for blue, s, c, u, v, a in jobs:
        S2 = np.s_[s[0].start * K:s[0].stop * K, s[1].start * K:s[1].stop * K]; Z, z = out[S2], dec[s]; src, sd = base[S2], D[s][..., :3].astype(np.float32); m2, m1 = poly(Z.shape, c, u, v, CIRCLE, K), poly(z.shape, c, u, v, CIRCLE, 1); core2, core1 = src[m2 > .98], sd[(m1 > .98) & (a > 150)]
        hot = lambda C, k, o_: C[(C[:, k] > 95) & (C[:, k] - C[:, o_].min(1) > 55)] if len(C) else C      # 色の付いた画素
        if blue:
            B2, B1 = hot(core2, 0, [2]), hot(core1, 0, [2]); vivid = len(B2) > len(core2) * .12; col2 = np.median(B2, 0) if vivid else np.median(core2, 0); col1 = np.median(B1, 0) if vivid and len(B1) else np.median(core1, 0); d2, d1 = poly(Z.shape, c, u, v, gem(.66, .40), K), poly(z.shape, c, u, v, gem(.66, .40), 1)
            if vivid: Z[:] = over(over(over(Z, poly(Z.shape, c, u * 1.09, v * 1.09, CIRCLE, K), (232, 238, 238), .94), m2, col2, .96), d2, (232, 238, 238), .96); full = poly(z.shape, c, u * 1.09, v * 1.09, CIRCLE, 1); z[..., :3] = over(over(over(z[..., :3], np.ones_like(m1), (232, 238, 238)), m1, col1), d1, (232, 238, 238)); z[..., 3] = np.maximum(z[..., 3], full * 255)
            else: k2, k1 = m2 * (1 - d2), m1 * (1 - d1); Z[:] = over(Z, k2, col2, .96); near_ = m1 > 0; z[..., :3][near_] = col1; z[..., 3] = np.maximum(z[..., 3], k1 * np.percentile(a, 97))
        else:
            R2, R1 = hot(core2, 2, [0, 1]), hot(core1, 2, [0, 1]); r2, r1 = np.median(R2, 0), np.median(R1, 0); w = (226, 232, 236); f2, f1 = poly(Z.shape, c, u, v, gem(1.12, .92), K), poly(z.shape, c, u, v, gem(1.12, .92), 1); Z[:] = over(over(Z, f2, w, .95), poly(Z.shape, c, u, v, gem(.80, .64), K), r2, .96); z[..., :3][f1 > 0] = w; z[..., :3] = over(z[..., :3], poly(z.shape, c, u, v, gem(.80, .64), 1), r1); z[..., 3] = np.maximum(z[..., 3], f1 * 255)
    cv2.imwrite(f'plain/{id}.webp', np.clip(out, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 80]); cv2.imwrite(f'plain/{id}_d.webp', np.clip(dec, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 86])
    if id in METAL:      # 塗った丸の中はそのまま、外へはみ出した帯と字だけを、まわりの金属に合わせる
        keep = np.zeros(A.shape, np.float32)
        for blue, s, c, u, v, a in jobs: keep[s] = np.maximum(keep[s], poly(a.shape, c, u * 1.09, v * 1.09, CIRCLE, 1))
        for t in ('_m', '_h'):
            q = cv2.imread(P + t + '.webp').astype(np.float32); k = q.shape[0] // 1024; h = cv2.dilate((cv2.resize(gone * 255, None, fx=k, fy=k, interpolation=cv2.INTER_LINEAR) > 12).astype(np.uint8), np.ones((4 * k + 1, 4 * k + 1), np.uint8)); f = fill(q, h) if t == '_m' else np.where(h[..., None] > 0, np.percentile(q, 80), q); w = cv2.resize(keep, None, fx=k, fy=k)[..., None] if t == '_m' else 0; cv2.imwrite(f'plain/{id}{t}.webp', np.clip(q * w + f * (1 - w), 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 82])
    print(id, [f'{f}:{os.path.getsize("plain/" + f) // 1024}' for f in sorted(os.listdir('plain')) if f.startswith((id + '.', id + '_'))])

def fill(im, hole):      # まわりの色でふさぐ。そのままだとのっぺりするので、近くの汚れの細かな濃淡を少し戻す
    out = im.copy(); n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.dilate(hole, np.ones((25, 25), np.uint8)))
    for i in range(1, n):
        x, y, w, h, _ = st[i]; p = 40; s = np.s_[max(0, y - p):y + h + p, max(0, x - p):x + w + p]; c, m = im[s], hole[s]; f = cv2.inpaint(np.clip(c, 0, 255).astype(np.uint8), m, 7, cv2.INPAINT_TELEA).astype(np.float32); fine = np.clip(f - cv2.GaussianBlur(f, (0, 0), 6), -9, 9); up = fine[::-1]; mu = (m[::-1] == 0) & (m > 0); f[mu] += up[mu] * .6; out[s] = np.where(m[..., None] > 0, f, c)
    return out
for id in sys.argv[1:] or [*ROUND, *STAR, 'mig21']: plain(id)
