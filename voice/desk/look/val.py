import sys; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
from coda import *
L = Lab(8130, '?1950', w=400, h=200, dpr=1, touch=True, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.g.set_default_timeout(400000); L.ready(t=400000); L.hold(); L.ev("() => { renderer.render = () => {}; }"); L.step(2); L.ev("() => { SCENE.start(); SCENE.again('last'); }"); L.ev("async () => { await PLATE.load(); await YANG.load(); await STRIP.load(); }"); L.step(2); L.ev("() => { SCENE.S.state='coda'; CODA.begin(['strip']); }"); L.step(1)
print(L.ev("() => { const r=a=>[...a].map(v=>+v.toFixed(3)), o={}; for (const el of [9,12.5,16,20]) { HOURS.andong=[128,el,'']; aimSun('andong'); const A=makeAir(); o[el]=[r(A.sunAt(0)), r(A.skyAt(0))]; } return o; }"))
print(L.ev("() => ({wc:wxU.uWc.value.toArray(), wfc:wxU.uWfc.value.toArray(), sunE:airU.uSunE.value.toArray(), skyE:airU.uSkyE.value.toArray(), soot:Object.keys(soot), exp:EXPO.andong})"))
L.close()
