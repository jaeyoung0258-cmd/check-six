"""획의 시각 그림(p_*_t.png)에서 빠진 마침표를 채운다. 점은 선이 아니라서 시각이 안 들어간다. 바로 앞 글자가 끝난 시각을 준다
   python3 tools/plate/dots.py <쓰기 전 webp> <쓴 뒤 webp> <시각 png>"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as N
a, b = (np.array(Image.open(p).convert('L')).astype(int) for p in sys.argv[1:3]); T = np.array(Image.open(sys.argv[3]).convert('L')); ink = a - b > 40; l, n = N.label(ink & (T == 255)); k = 0
for i, s in enumerate(N.find_objects(l)):
    m = l == i + 1
    if m.sum() < 30: continue
    y, x = (s[0].start + s[0].stop) // 2, s[1].start; q = T[max(0, y - 46):y + 12, max(0, x - 60):x]; q = q[(q > 0) & (q < 255)]      # 왼쪽 위로 한 글자만큼
    if not len(q): continue
    T[N.binary_dilation(m, iterations=5) & (T == 255)] = min(250, int(q.max()) + 1); k += 1
Image.fromarray(T).save(sys.argv[3], optimize=True); print('점', k)
