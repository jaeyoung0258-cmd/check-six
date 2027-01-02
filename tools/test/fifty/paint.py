"""임무마다 비행기가 무슨 칠을 입고 나오는지 본다. 기체는 자리마다 돌려 쓰므로, 앞 임무의 칠이 남아 있으면 엉뚱한 비행기가 형의 빨간 코로 나온다. 그리지 않아서 1분이면 끝난다.
paint.py [포트]   '형'(빨간 코, 325)은 형의 미그에만, '맨'(맨 금속)은 다른 미그에만 나오고, 무스탕은 모두 '파랑'(파란 코)이어야 한다. 아니면 !! 를 붙인다"""
import sys, time
from lab2 import Lab
port = int(sys.argv[1]) if len(sys.argv) > 1 else 8134; t0 = time.time()
# 형의 미그가 있는 자리
RED = "(w => { const D = WAR.S.D, r = []; for (const o of w.all) if (craft[o.slot]?.id === 'mig15' && (o === w.red || o === w.mig || D.me === 'mig15' && o === w.me || D === TOUR.M[0].line[0].fly && o === w.foe)) r.push(o.slot); return r; })"
L = Lab(port, '?1950&test', w=480, h=222, dpr=.5, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.g.set_default_timeout(60000); L.ready(t=60000); L.hold(); L.ev("() => { post.draw = () => {}; }")
LOOK = """() => { const w = fight, red = """ + RED + """(w), out = []; for (const o of w.all) { const c = craft[o.slot]; if (c?.id !== 'mig15' && c?.id !== 'p51') continue; const B = c.id === 'mig15' ? [0, 1, 2].map(i => SCENE.bareOf(c.kit, i).map) : [], nm = m => m === c.kit.skin.map ? '원래' : c.id === 'mig15' && m === SCENE.redMap() ? '형' : c.id === 'p51' && m === SCENE.blueMap() ? '파랑' : B.includes(m) ? '맨' + ['608', '417', '922'][B.indexOf(m)] : '?', set = new Set(); c.root.traverse(q => { if (q.isMesh && q.material?.map && q.material !== c.kit.glass) set.add(nm(q.material.map)); }); const s = [...set].join('+'), bad = c.id === 'mig15' ? red.includes(o.slot) ? s !== '형' : !/^맨...$/.test(s) : s !== '파랑'; out.push((bad ? '!! ' : '') + o.slot + ' ' + c.id + ' ' + s); } return out; }"""
bad = 0
LIST = L.ev("() => Object.entries(TOUR.M).flatMap(([n, m]) => m.line.map((q, i) => q.fly ? [+n, i] : 0)).filter(Boolean)")
for n, i in LIST + [[0, 0], [8, 1]]:      # 끝의 둘은 첫 화면(형의 미그가 떠 있다)에서 바로 8번을 고른 때
    L.ev("() => { for (const s in craft) if (craft[s]?.id === 'mig15') SCENE.nose(fight, { slot: s, p: AIRCRAFT.mig15 }); }")      # 앞 임무의 미그를 모두 형의 칠로 더럽혀 놓고 시작한다
    L.ev("([n, i]) => { try { CODA.stop(); } catch {} TOUR.start(n, i, 0); }", [n, i]); k = 0
    while not L.ev("([n, i]) => !SCENE.S.dark && fight && WAR.S.on && fight.play.run && WAR.S.D === TOUR.M[n].line[i].fly", [n, i]) and k < 300: L.g.wait_for_timeout(30); L.step(1); k += 1
    r = L.ev(LOOK); b = [x for x in r if x.startswith('!!')]; bad += len(b); print(n, i, '들어가지 못함' if k >= 300 else '', '문제 ' + str(b) if b else '', ', '.join(r), flush=True)
print('엉뚱한 칠', bad, '오류', L.errs[:3], round(time.time() - t0), '초'); L.close(); sys.exit(1 if bad or L.errs else 0)
