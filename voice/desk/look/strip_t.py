"""한 장면을 촘촘히 찍어 한 장에 늘어놓는다. python3 strip_t.py 장면 시작 끝 간격 [누르는 시각(0 이면 안 누름)] [이름]"""
import sys; sys.path.insert(0,'/home/claude/work/look')
from c3 import scene
import numpy as np
a=sys.argv; ts=[round(float(x),2) for x in np.arange(float(a[2]),float(a[3])+1e-6,float(a[4]))]
scene(a[1], ts, 844, 390, dpr=1, gfx='1', press=float(a[5]) if len(a)>5 else 4.0, name=a[6] if len(a)>6 else 'st', cols=3, lead=2)
