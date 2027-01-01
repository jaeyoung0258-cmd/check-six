from moon import *
L = lab(); L.ev(HIDE); L.ev("() => { SCENE.start(); draw_(false); }"); L.step(int(8.5 * 60), 60)
print('me', L.ev(MOON, dict(slot='me', moons=[[.95, 3.7, .95, 1], [.95, -3.7, .95, 1]], col='#c0141c')))
print('foe', L.ev("([f, c]) => (0, eval)('(' + f + ')')({ ...c, slot: fight.foe.slot })", [MOON.strip(), dict(moons=[[-.6, 3.3, .9, 1], [-.6, -3.3, .9, 1]], col='#c0141c')]))
print(L.errs[:3]); L.close()
