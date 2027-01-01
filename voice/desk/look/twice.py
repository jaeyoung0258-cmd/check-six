"""끝까지 간 뒤 다시 하기. 두 번째에도 그림과 소리의 상태가 같은지"""
import sys; sys.path.insert(0,'/home/claude/work/look')
import all as A
L, P = A.go(844, 390, dpr=1, gfx='2', name='t1', plan={'end': [.2]})
L.g.wait_for_timeout(2700); L.ev("() => draw_(true)"); L.step(2); P = [L.shot('t2_00', 88)]
st = "() => [SCENE.S.state, SCENE.S.dark, document.getElementById('ffEnd').hidden, CODA.S.on, CODA.S.ready, PLATE.S.ready, Object.keys(PLATE.T).length, prefs.hour, groundAt === YANG.ground, world.group.visible, bus.sfx ? bus.sfx.gain.value : 'no ac', scene.children.length, craft.foe.root.children.length, craft.me.root.visible, craft.foe.root.visible]"
print('end', L.ev(st), flush=True)
def run(btn, plan, name, limit=100):
    L.ev("b => document.getElementById(b).click()", btn)
    for i in range(300):
        if L.ev("() => !!CODA.S.ready"): break
        L.step(1, 30); L.g.wait_for_timeout(80)
    print(name, 'ready', L.ev(st), flush=True); L.ev("() => draw_(false)"); done = {}; t = 0; seen = ''; rk = 0
    while t < limit:
        id, u = L.ev("() => { const P = fight.play; return CODA.S.on ? [CODA.id, CODA.S.t] : SCENE.S.state === 'end' ? ['end', 0] : [P.beat, P.t]; }")
        if id != seen: print(f'{t:6.2f} -> {id}', flush=True); seen = id
        if id == 'home' and u >= 4 and not rk: L.ev("() => document.getElementById('ffRock')?.dispatchEvent(new PointerEvent('pointerdown'))"); rk = 1
        w_ = plan.get(id, []); k = done.get(id, 0)
        if k < len(w_) and u >= w_[k] - .1: L.ev("() => draw_(true)"); L.step(3, 30); t += .1; P.append(L.shot(f'{name}_{len(P):02d}_{id}', 88)); done[id] = k + 1; L.ev("() => draw_(false)"); continue
        if id == 'end' or all(done.get(a, 0) >= len(b) for a, b in plan.items()): break
        L.step(1, 30); t += 1 / 30
run('ffTail', {'last': [1.0], 'fall': [3.0], 'home': [6.0], 'film': [2.0], 'board': [3.5], 'form': [9.0], 'strip': [1.5, 8.6]}, 't2')
for _ in range(60): 
    if L.ev("() => SCENE.S.state") == 'end': break
    L.step(5, 30)
L.g.wait_for_timeout(2700); L.ev("() => draw_(true)"); L.step(2); print('end2', L.ev(st)); L.ev("() => document.getElementById('ffAgain').click()"); L.step(30, 30); P.append(L.shot('t2_first', 88)); print('from start', L.ev(st), L.ev("() => [fight.play.beat, fight.play.t]"))
A.sheet(P, L.out + 'twice.jpg', cols=4, w=520); print('errs', L.errs[:5]); L.close()
