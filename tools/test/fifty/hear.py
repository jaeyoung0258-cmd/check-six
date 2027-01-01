"""임무를 실제 빠르기로 이어서 돌리며 소리의 크기를 잰다. 말이 엔진과 음악에 묻히는 줄, 소리가 끊기는 곳, 찢어지는 곳을 찾는다
  python3 hear.py '{"at": [3, 0, 0], "to": [4, 0], "cap": 420, "port": 8270}'
    at, to, cap 은 walk.py 와 같음(cap 은 초)   low 말이 뒤의 소리보다 이만큼(dB) 크지 않으면 적는다   gap 소리가 이만큼(초) 끊기면 적는다
  귀 대신 숫자로 보는 것이라, 적힌 줄은 직접 들어 보고 정할 것. 그림은 그리지 않는다. 다른 무거운 일과 나란히 돌리지 말 것"""
import sys, os, json, time, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
q = {"at": [1, 0, 0], "to": None, "cap": 420, "port": 8270, "low": 7, "gap": 1.5, "kind": "good", **json.loads(sys.argv[1])}; sys.argv = [sys.argv[0], '{}']
from lab2 import *; import mis, play1, walk
L = Lab(q['port'], '?1950&test', w=640, h=300, dpr=.3, ls={'check-six-1950': {'gfx': '0'}}); g = L.g; g.set_default_timeout(300000); L.ready(t=300000); L.ev("() => { post.draw = () => {}; WAR.take = () => { WAR.S.ask = null; }; }"); L.ev(play1.AUTO); L.ev("() => { AP.dodge = 1; AP.skill = 1; }"); L.ev(mis.BOT, mis.KIND[q['kind']]); L.ev(walk.HOOK); g.mouse.click(320, 20); g.wait_for_timeout(600)
L.ev("""async click => { await ac.audioWorklet.addModule('tools/test/fifty/tap.js'); const n = new AudioWorkletNode(ac, 'tap', { numberOfInputs: 6, numberOfOutputs: 1 }), band = s => { const a = ac.createBiquadFilter(), b = ac.createBiquadFilter(); a.type = 'highpass'; a.frequency.value = 350; b.type = 'lowpass'; b.frequency.value = 3400; s.connect(a); a.connect(b); return b; }, bed = ac.createGain(); bed.gain.value = .38; bus.hood.connect(bed); [bus.talk, bed, bus.out].forEach((s, i) => { s.connect(n, 0, i); band(s).connect(n, 0, i + 3); }); n.connect(ac.destination);
  window.LV = []; window.EV = []; window.WH = []; window.T0 = ac.currentTime; n.port.onmessage = e => LV.push(...e.data); let last = null, w = ''; const st = COMM.step; COMM.step = dt => { st(dt); const c = COMM.S.cur; if (c !== last) { if (last && EV.length) EV[EV.length - 1].b = ac.currentTime - T0; if (c) EV.push({ id: c.id || '', a: ac.currentTime - T0, b: 0, T: c.T }); last = c; } };
  setInterval(() => { click(); const k = TOUR.S.id + '.' + TOUR.S.i + ' ' + (SCENE.S.dark ? '받음' : CODA.S.on ? CODA.id : 'p' + WAR.S.n); if (k !== w && window.T0) { w = k; WH.push([+(ac.currentTime - T0).toFixed(2), k]); } }, 100); }""".replace('async click =>', 'async () => { const click = ' + walk.CLICK % 4 + '; await (async click =>') + ')(click); }')
L.ev("([n, i, p]) => TOUR.start(n, i, p)", q['at']); t0 = time.time(); end = '시간'
while time.time() - t0 < q['cap']:
    g.wait_for_timeout(1000); s = L.ev("() => [TOUR.S.id, TOUR.S.i, SCENE.S.state]")
    if q['to'] and s[:2] >= q['to'] or s[2] in ('end', 'cover'): end = '끝'; break
RAW, EV, WH = L.ev("() => [LV.map(x => [x[0] - T0, ...x.slice(1)]), EV, WH]"); n_ = max(1, int(RAW[-1][0] * 20) + 1); LV = [[] for _ in range(n_)]
for t, *x in RAW:
    if 0 <= (i := int((t - .025) * 20)) < n_: LV[i] = x
miss = sum(1 for x in LV if not x); print('못 잰 칸', miss, '/', n_) if miss > n_ * .05 else None
print(q['at'], end, round(time.time() - t0), '초, 잰 것', round(len(LV) * .05), '초', L.errs[:2]); L.close()
db = lambda x: 20 * math.log10(max(x, 1e-6)); rms = lambda L: math.sqrt(sum(x * x for x in L) / max(1, len(L))); at = lambda t: next((k for s, k in reversed(WH) if s <= t), ''); json.dump([LV, EV, WH], open(f"{os.environ.get('CS_OUT', 'work/out/')}hear_{q['at'][0]}.json", 'w'))
bad = 0
for e in EV:
    a, b = int(e['a'] * 20), int((e['b'] or e['a'] + e['T']) * 20); W = [x for x in LV[a:b] if len(x) > 5]; top = max([x[3][0] for x in W], default=0); A = [x for x in W if x[3][0] > top * .25]
    if not A: print('말소리가 안 남', e['id'], round(e['a'], 1), at(e['a'])); bad += 1; continue
    v, n = db(rms([x[3][0] for x in A])), db(rms([x[4][0] for x in A])); e['v'], e['n'] = v, n
    if v - n < q['low']: print(f"말이 묻힘 {e['id']} 말 {v:.0f} 뒤 {n:.0f} 차이 {v - n:.0f}dB  {e['a']:.1f}초 {at(e['a'])}"); bad += 1
S = [e['v'] - e['n'] for e in EV if 'v' in e]; print('말한 줄', len(S), '차이 가운데값', round(sorted(S)[len(S) // 2], 1) if S else '', '말 크기', [round(min(e['v'] for e in EV if 'v' in e)), round(max(e['v'] for e in EV if 'v' in e))] if S else '')
on = None
for i, x in enumerate(LV + [[[1, 1]] * 6]):
    if not x: continue
    dark = db(x[2][0]) < -52
    if dark and on is None: on = i
    if not dark and on is not None:
        if (i - on) * .05 >= q['gap']: print(f"소리 없음 {(i - on) * .05:.1f}초  {on * .05:.1f}초부터 {at(on * .05)} → {at(i * .05)}"); bad += 1
        on = None
peak = [(round(i * .05, 1), x[2][1]) for i, x in enumerate(LV) if len(x) > 2 and x[2][1] > .985]; print('찢어질 만큼 큰 곳', len(peak), peak[:6])
for (a, k), nx in zip(WH, WH[1:] + [[len(LV) * .05, '']]):
    X = [x[2][0] for x in LV[int(a * 20):int(nx[0] * 20)] if len(x) > 2]
    if len(X) > 30: print(f"  {k:14} {nx[0] - a:5.1f}초  크기 {db(rms(X)):.0f}dB  조용한 쪽 {db(sorted(X)[len(X) // 10]):.0f}")
print('적은 것', bad)
