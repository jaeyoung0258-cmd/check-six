import sys; sys.path.insert(0,'/home/claude/work/look')
import all as A
L, P = A.go(844, 390, dpr=1, gfx='2', name='stk', plan={'andong': [4.7]})
while L.ev("() => CODA.id") != 'strip': L.step(1, 30)
L.ev("() => draw_(true)")
for i in range(5):
    print(i, L.ev("() => [CODA.S.t.toFixed(3), Object.entries(trails).map(([k, v]) => k + v.length).join(), Object.entries(paths).map(([k, v]) => k + v.length).join(), Object.entries(soot).map(([k, v]) => k + v.length).join(), bits.length, fight.shots.length, !!SCENE.S.wake, fx.streaks.geometry.instanceCount, fx.puffs.geometry.instanceCount, burn.warp.children.length]")); P.append(L.shot(f'stk_{i}', 88))
    if i == 2: print(L.ev("() => { fx.streaks.visible = false; return 1; }"))
    L.step(1, 30)
A.sheet(P[-5:], L.out + 'stk.jpg', cols=3, w=690); L.close()
