"""撮った絵を並べて1枚に。 python3 sheet.py 出力名 列数 幅 名前..."""
import cv2, os, sys, numpy as np
OUT = os.environ.get('CS_OUT', '/home/claude/work/out/')
out, cols, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); L = []
for n in sys.argv[4:]:
    i = cv2.imread(f'{OUT}{n}.jpg')
    if i is None: print('none', n); continue
    h = round(i.shape[0] * w / i.shape[1]); i = cv2.resize(i, (w, h), interpolation=cv2.INTER_AREA); cv2.putText(i, n, (8, h - 8), 0, .5, (0, 0, 0), 3, cv2.LINE_AA); cv2.putText(i, n, (8, h - 8), 0, .5, (0, 255, 255), 1, cv2.LINE_AA); L.append(i)
H = max(i.shape[0] for i in L); L = [cv2.copyMakeBorder(i, 0, H - i.shape[0] + 6, 0, 6, cv2.BORDER_CONSTANT, value=(60, 60, 60)) for i in L]
while len(L) % cols: L.append(np.full_like(L[0], 60))
cv2.imwrite(f'{OUT}{out}.jpg', np.vstack([np.hstack(L[k:k + cols]) for k in range(0, len(L), cols)]), [1, 86])
