import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
w, h = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (844, 390)
L = Lab(8130, '?1950', w=w, h=h, dpr=2, touch=True, ios=True, ls={'check-six-1950': {'gfx': '2'}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.g.wait_for_timeout(3500); L.shot('cover', 92); print(L.errs[:4]); L.close()
