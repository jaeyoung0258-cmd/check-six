import sys; from s2 import *; from stac import find
from PIL import Image, ImageDraw
box = [float(v) for v in sys.argv[1].split(',')]; name = sys.argv[2]; IDS = sys.argv[3:]; T = []
for i in IDS:
    try: a = peek(i, box, 620); im = Image.fromarray(a.astype('uint8')); ImageDraw.Draw(im).text((8, 8), i, fill=(255, 40, 40)); T.append(im)
    except Exception as e: print(i, e)
w = max(t.width for t in T); h = max(t.height for t in T); c = min(4, len(T)); r = -(-len(T) // c); S = Image.new('RGB', (w * c, h * r))
for k, t in enumerate(T): S.paste(t, ((k % c) * w, (k // c) * h))
S.save(f'/home/claude/work/out/{name}.jpg', quality=86); print(S.size)
