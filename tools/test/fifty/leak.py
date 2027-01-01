"""임무를 차례로 오가며 쌓이는 것이 있는지 잰다. 폰에서 오래 하다가 튕기는 일을 막으려고
  python3 leak.py 8160 2 '[[1,2,0],[3,1,0]]'      포트, 몇 바퀴, 들를 곳(안 적으면 여덟 임무의 나는 곳과 이야기)
  기하, 그림, 셰이더의 수와, 그림이 차지하는 어림 크기(MB), 풀어 둔 소리의 크기(MB), 자바스크립트가 쓰는 크기(MB)를 적는다. 두 번째 바퀴에서 첫 바퀴보다 늘면 새는 것"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lab2 import *
port, N = int(sys.argv[1]), int(sys.argv[2]) if len(sys.argv) > 2 else 2
AT = json.loads(sys.argv[3]) if len(sys.argv) > 3 else [[0, 0, 0], [1, 2, 0], [2, 2, 0], [2, 5, 0], [3, 1, 0], [4, 2, 0], [4, 2, 1], [5, 1, 0], [6, 3, 0], [6, 5, 0], [6, 8, 0], [7, 2, 0], [8, 1, 0]]
HOOK = """() => { window.SND = 0; window.BUF = new Set(); const reg = new FinalizationRegistry(n => { SND -= n; }); const A = (window.AudioContext || window.webkitAudioContext).prototype, B = BaseAudioContext.prototype, d = B.decodeAudioData, c = B.createBuffer;
 const put = b => { const n = b.length * b.numberOfChannels * 4; SND += n; reg.register(b, n); return b; }; B.decodeAudioData = function (...a) { return d.apply(this, a).then(put); }; B.createBuffer = function (...a) { return put(c.apply(this, a)); };
 window.texMB = () => { const seen = new Set(); let s = 0; const one = t => { if (!t || !t.isTexture || seen.has(t)) return; seen.add(t); const p = renderer.properties.get(t); if (!p.__webglInit && !p.__webglTexture) return; const im = Array.isArray(t.image) ? t.image[0] : t.image, w = im?.width || 0, h = im?.height || 0, k = (Array.isArray(t.image) ? t.image.length : 1) * (im?.depth || 1); s += w * h * k * (t.type === 1016 ? 8 : t.type === 1015 ? 16 : 4) * (t.generateMipmaps ? 1.33 : 1); };
  const mat = m => { for (const k in m) one(m[k]); for (const k in m.uniforms || {}) one(m.uniforms[k]?.value); }; scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(mat); }); one(scene.environment); one(scene.background); return s / 1048576; }; }"""
L = Lab(port, '?1950&test', w=844, h=390, dpr=.5, ios=True, ls={'check-six-1950': {'gfx': '1'}}); L.g.set_default_timeout(600000)
L.ready(t=600000); L.hold(); L.ev(HOOK); L.step(2); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; draw_(false); }")
cdp = L.g.context.new_cdp_session(L.g)
def read():
    cdp.send('HeapProfiler.collectGarbage'); L.g.wait_for_timeout(150); cdp.send('HeapProfiler.collectGarbage'); h = cdp.send('Runtime.getHeapUsage')
    m = L.ev("() => { const i = renderer.info; return [i.memory.geometries, i.memory.textures, i.programs.length, Math.round(texMB()), Math.round(SND / 1048576)]; }"); return m + [round(h['usedSize'] / 1048576), round(h.get('backingStorageSize', 0) / 1048576)]
print('바퀴 자리 | 기하 그림 셰이더 그림MB 소리MB 자바MB 배열MB'); print('처음', read(), flush=True)
for r in range(N):
    for n, i, p in AT:
        L.ev("([n, i, p]) => { CODA.stop(); TOUR.start(n, i, p); }", [n, i, p]); k = 0
        while not L.ev("() => !SCENE.S.dark && (CODA.S.on || fight && WAR.S.on && fight.play.run)") and k < 900: L.g.wait_for_timeout(50); L.step(1); k += 1
        for _ in range(3): L.step(20, 30); L.ev("() => draw_(true)"); L.step(1, 30); L.ev("() => draw_(false)")          # 그려야 그림이 올라가니, 세 장만 그린다
        print(r + 1, n, i, p, '|', *read(), flush=True)
print('오류', L.errs[:3]); L.close()
