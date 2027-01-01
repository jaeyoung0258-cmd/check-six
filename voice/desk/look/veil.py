import sys; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); sys.path.insert(0,'/home/claude/work/look')
from coda import *
L = Lab(8130, '?1950', w=844, h=390, dpr=2, touch=True, ios=True, ls={'check-six-1950': {'gfx': '2'}}); L.g.set_default_timeout(400000); L.ready(t=400000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; }"); L.ev("() => { const ME = makeEnvironment; makeEnvironment = r => { const q = renderer.render; renderer.render = R0; try { return ME(r); } finally { renderer.render = q; } }; }"); L.step(2); L.ev("() => { draw_(false); SCENE.start(); SCENE.again('last'); }"); L.ev("async () => { await PLATE.load(); await YANG.load(); await STRIP.load(); }"); L.step(3)
L.ev("() => { SCENE.S.state='coda'; CODA.begin(['home']); }")
while L.ev("() => CODA.S.t") < 8.2: L.step(1, 30)
P=[]
for v in (0, 1): 
    L.ev("v => { veilU.value = v; draw_(true); }", v); L.step(2, 30); P.append(L.shot(f'veil{v}', 92))
L.ev("() => { veilU.value = 1; craft.me.root.traverse(o => { if (o.isMesh && o.userData.node === 'glass') window.GL = o; }); GL.material.envMapIntensity = 6; }"); L.step(2, 30); P.append(L.shot('veil2', 92))
print(L.ev("() => [GL.material.envMapIntensity, GL.material.envMap?.uuid, scene.environment?.uuid, GL.material.roughness, wxU.uWc.value.toArray(), airU.uSkyE.value.toArray(), wxU.uWx.value.toArray()]"))
from PIL import Image
o=Image.new('RGB',(1500,1200))
for i,p in enumerate(P): o.paste(Image.open(p).crop((560,130,1060,330)).resize((1000,400),3),(0,i*400))
o.save('/home/claude/work/out/veil.jpg'); print(L.errs[:3]); L.close()
