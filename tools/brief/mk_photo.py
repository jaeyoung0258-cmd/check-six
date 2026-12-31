"""브리핑에 쓰는 사진 두 장. 게임 안에서 찍은 그림을 1950년대 흑백 인화로 바꾸고, 빨간 색연필로 표시한다
  python3 mk_photo.py 미그.jpg 다리.jpg 출력폴더"""
import sys, math
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter
W, H = 960, 720; r = np.random.default_rng(5)
def bw(im, box, gamma=1.0, lo=2, hi=98.5, blur=1.2, grain=.055, vig=.35, warm=(1.0, .985, .94)):
    a = np.asarray(im.crop(box).convert('RGB').resize((W, H), Image.LANCZOS), np.float32) / 255; g = a @ np.array([.42, .42, .16], np.float32); g = gaussian_filter(g, blur); p, q = np.percentile(g, lo), np.percentile(g, hi); g = np.clip((g - p) / (q - p), 0, 1) ** gamma; g = g * g * (3 - 2 * g) * .55 + g * .45
    n = gaussian_filter(r.standard_normal((H, W)).astype(np.float32), .9); n /= n.std(); g = np.clip(g + n * grain * (.6 + .8 * g * (1 - g) * 2), 0, 1); y, x = np.mgrid[0:H, 0:W]; d = np.hypot((x / W - .5) * 1.25, y / H - .5); g *= 1 - vig * np.clip(d - .25, 0, 1) * 1.6; g = .055 + g * .86
    for _ in range(26):
        x0, y0 = r.random(2) * [W, H]; L = r.random() * 60 + 8; an = r.random() * 6.28; cv2.line(g, (int(x0), int(y0)), (int(x0 + L * math.cos(an)), int(y0 + L * math.sin(an))), float(r.choice([.82, .2])), 1, cv2.LINE_AA)
    return np.clip(g[..., None] * np.array(warm, np.float32), 0, 1)
def crayon(a, P, w=11):
    m = np.zeros((H, W), np.float32); q = np.int32(np.array(P) * 16); cv2.polylines(m, [q], False, 1.0, w, cv2.LINE_AA, 4); n = gaussian_filter(r.standard_normal((H, W)).astype(np.float32), 1.3); n /= n.std(); m = gaussian_filter(m, .8) * np.clip(.80 + .34 * n, 0, 1); return a * (1 - m[..., None] * .93) + np.array([.60, .055, .045], np.float32) * m[..., None] * .93
ring = lambda cx, cy, a, b, t=0, over=1.08: [(cx + a * math.cos(u) * (1 + .03 * math.sin(2 * u + 1)) * math.cos(t) - b * math.sin(u) * math.sin(t), cy + a * math.cos(u) * math.sin(t) + b * math.sin(u) * (1 + .04 * math.cos(3 * u)) * math.cos(t)) for u in np.linspace(-2.2, -2.2 + 2 * math.pi * over, 90)]
red, br, out = sys.argv[1:4]; F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf', 21)
R = Image.open(red); w, h = R.size; k = w / 820; box = [int(v * k) for v in (190, 118, 190 + 540, 118 + 405)]; a = bw(R, box, 1.05, blur=1.9, grain=.075); s = W / 540; a = crayon(a, ring((648 - 190) * s, (271 - 118) * s, 66, 72, .1)); a = crayon(a, [((648 - 190) * s + 62, (271 - 118) * s - 42), ((648 - 190) * s + 96, (271 - 118) * s - 92)]); Image.fromarray((np.sqrt(np.clip(a, 0, 1) ** 2) * 255).astype(np.uint8)).save(out + '/ph_red.webp', quality=82, method=6)
B = Image.open(br); w, h = B.size; k = w / 820; cx, cy = 372, 318; box = [int(v * k) for v in (cx - 200, cy - 150, cx + 200, cy + 150)]; a = bw(B, box, .72, lo=1, hi=99.2, blur=1.0, grain=.05, vig=.25); s = W / 400
a = crayon(a, ring((365 - cx + 200) * s, (300 - cy + 150) * s, 300, 78, -1.02)); im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)); d = ImageDraw.Draw(im)
for x, y, dx, dy in ((W // 2, 0, 0, 26), (W // 2, H, 0, -26), (0, H // 2, 26, 0), (W, H // 2, -26, 0)): d.line([x, y, x + dx, y + dy], fill=(236, 232, 220), width=3)
d.rectangle([0, H - 34, W, H], fill=(20, 19, 18)); d.text((16, H - 29), 'R-114   9 JAN 52   0940I   12000FT   1:9000', font=F, fill=(222, 216, 200)); im.save(out + '/ph_br.webp', quality=82, method=6)
