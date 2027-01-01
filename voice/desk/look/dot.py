import sys; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
from coda import *
L = Lab(8130, '?1950', w=844, h=390, dpr=1, touch=True, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.g.set_default_timeout(400000); L.ready(t=400000); L.hold(); L.ev("() => { renderer.render = () => {}; }"); L.step(2); L.ev("() => { SCENE.start(); SCENE.again('last'); }"); L.ev("async () => { await PLATE.fill(); await YANG.load(); await STRIP.load(); }"); L.step(2); L.ev("() => { SCENE.S.state = 'coda'; CODA.begin(['home']); }")
for i in range(13):
    L.step(30, 30); print(L.ev("() => { const h = YANG.height(2, 5), a = spot([2, h, 5]), b = spot([2, h + 1.95, 5]), c = spot([12, h, 5]), d = len(sub([2, h, 5], view.pos)); return `${CODA.S.t.toFixed(1)}s 거리 ${d.toFixed(0)}m 흰 점 키 ${(a.y - b.y).toFixed(1)}px 10m=${Math.hypot(c.x - a.x, c.y - a.y).toFixed(0)}px 화면 자리 ${a.x.toFixed(0)},${a.y.toFixed(0)}`; }"))
L.close()
