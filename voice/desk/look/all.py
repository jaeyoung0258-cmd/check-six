"""표지에서 '마지막 장면부터'를 눌러 끝까지. 장면마다 몇 장씩 찍는다"""
import sys; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
from coda import *
def go(w=844, h=390, dpr=1, gfx='2', name='all', plan=None, press=4.0, fps=30, ios=True, shots=True, limit=110):
    L = Lab(8130, '?1950', w=w, h=h, dpr=dpr, touch=True, ios=ios, ls={'check-six-1950': {'gfx': gfx}}); L.g.set_default_timeout(400000); L.ready(t=400000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; }"); L.ev("() => { const ME = makeEnvironment; makeEnvironment = r => { const q = renderer.render; renderer.render = R0; try { return ME(r); } finally { renderer.render = q; } }; }"); L.ev(BOT, {}); L.step(3)
    P = [L.shot(f'{name}_cover', 88)]; print('cover', L.ev("() => [SCENE.S.state, document.getElementById('ffLast').hidden, CODA.S.ready]"), flush=True)
    T = time.time()
    for i in range(400):
        if L.ev("() => !!CODA.S.ready"): break
        L.step(1, fps); L.g.wait_for_timeout(120)
    print('ready', round(time.time() - T), L.ev("() => [CODA.S.ready, PLATE.S.ready, YANG.S.ready, STRIP.S.ready, Object.keys(FOLEY.S.buf).join()]"), flush=True)
    L.ev("() => { document.getElementById('ffLast').click(); draw_(false); }")
    plan = plan or {'last': [1.0], 'sign': [1.3], 'fall': [2.5, 7.5], 'home': [2.0, 5.5, 9.5], 'film': [.3, 1.6, 3.2], 'board': [.2, 3.4, 5.6], 'form': [2.5, 9.0, 15.0], 'andong': [3.0], 'strip': [1.6, 5.0, 8.7], 'end': [.4, 3.0]}
    done = {}; t = 0; T = time.time(); rk = False; seen = ''; t_end = 0
    while t < limit:
        q = L.ev("() => { const P = fight.play; return CODA.S.on ? [CODA.id, CODA.S.t] : SCENE.S.state === 'end' ? ['end', 0] : [P.beat, P.t]; }"); id, u = q
        if id == 'end': t_end += 1 / fps; u = t_end
        if id != seen: print(f'{t:6.2f} -> {id}', flush=True); seen = id
        if id == 'home' and u >= press and not rk: L.ev("() => document.getElementById('ffRock')?.dispatchEvent(new PointerEvent('pointerdown'))"); rk = True
        w_ = plan.get(id, []); k = done.get(id, 0)
        if k < len(w_) and u >= w_[k] - 3 / fps:
            L.ev("() => draw_(true)"); L.step(3, fps); t += 3 / fps; P.append(L.shot(f'{name}_{len(P):02d}_{id}', 90)); done[id] = k + 1; L.ev("() => draw_(false)")
            if id == 'end': t_end += 3 / fps
            continue
        if id == 'end' and k >= len(w_) or all(done.get(k_, 0) >= len(v) for k_, v in plan.items()): break
        L.step(1, fps); t += 1 / fps
    sheet(P, L.out + name + '.jpg', cols=4, w=520); print('errs', L.errs[:6], round(time.time() - T)); return L, P
if __name__ == '__main__':
    import os, json
    a = sys.argv; pl = json.loads(os.environ['PLAN']) if os.environ.get('PLAN') else None; L, P = go(*(int(x) for x in a[1:3]), plan=pl, dpr=float(a[3]) if len(a) > 3 else 1, gfx=a[4] if len(a) > 4 else '2', name=a[5] if len(a) > 5 else 'all'); L.close()
