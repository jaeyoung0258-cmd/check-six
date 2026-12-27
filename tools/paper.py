#!/usr/bin/env python3
"""1권の紙(갱지)を作る。藁や古紙の繊維が残った、くすんだ緑がかった灰色の紙。出力は paper.webp

  pip install numpy opencv-python-headless pillow
  python3 tools/paper.py
"""
import os
import cv2, numpy as np
from PIL import Image
W, H = 1600, 900; rng = np.random.default_rng(4283); BASE = np.array([211, 216, 196], np.float32)
def cloud(size, amp):      # なめらかなむら
    n = rng.normal(size=(max(2, H // size), max(2, W // size))).astype(np.float32); return cv2.resize(n, (W, H), interpolation=cv2.INTER_CUBIC) * amp
L = cloud(260, 2.6) + cloud(90, 1.9) + cloud(26, 1.3) + cloud(5, .9) + rng.normal(size=(H, W)).astype(np.float32) * 1.5
# 繊維。短く曲がった線を、明るい物と暗い物で散らす
S = 4; light, dark = (np.zeros((H * 2, W * 2), np.uint8) for _ in range(2))
for i in range(1900):
    p = rng.random(2) * (W * 2, H * 2); a = rng.random() * 6.28; n = int(6 + rng.gamma(2, 5)); bend = rng.normal() * .06; q = [p.copy()]
    for _ in range(n): a += bend + rng.normal() * .16; p = p + np.array([np.cos(a), np.sin(a)]) * 5.2; q.append(p.copy())
    pts = (np.array(q) * 16).astype(np.int32).reshape(-1, 1, 2); cv2.polylines(light if rng.random() < .5 else dark, [pts], False, int(60 + rng.random() * 150), 1 + (rng.random() < .16), cv2.LINE_AA, 4)
for layer, amp in ((light, 13), (dark, -15)): L += cv2.GaussianBlur(cv2.resize(layer, (W, H), interpolation=cv2.INTER_AREA), (0, 0), .45).astype(np.float32) / 255 * amp * 2
# 小さなしみと、手で触れた縁の汚れ
for _ in range(420): x, y = rng.integers(0, W), rng.integers(0, H); cv2.circle(L, (int(x), int(y)), int(1 + rng.random() * 1.6), float(L[y, x] - 9 - rng.random() * 16), -1, cv2.LINE_AA)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); edge = np.minimum(np.minimum(xx, W - xx) / 150, np.minimum(yy, H - yy) / 120) + cloud(70, .10); L -= np.clip(1 - edge, 0, 1) ** 2 * 17
rgb = BASE + L[..., None] * np.array([1, 1, 1.05], np.float32); rgb[..., 2] -= np.clip(1 - edge, 0, 1) ** 2 * 7
out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'paper.webp'); Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).save(out, quality=74, method=6); print(os.path.getsize(out), 'bytes')
