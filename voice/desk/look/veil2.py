import sys; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); sys.path.insert(0,'/home/claude/work/look')
from coda import *
L = Lab(8130, '?1950', w=844, h=390, dpr=2, touch=True, ios=True, ls={'check-six-1950': {'gfx': '2'}}); L.g.set_default_timeout(400000); L.ready(t=400000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; }"); L.step(2); L.ev("() => { draw_(false); SCENE.start(); SCENE.again('last'); }"); L.ev("async () => { await PLATE.load(); await YANG.load(); await STRIP.load(); }"); L.step(3)
L.ev("() => { SCENE.S.state='coda'; CODA.begin(['home']); }")
while L.ev("() => CODA.S.t") < 8.2: L.step(1, 30)
P=[]
L.ev("() => { craft.me.root.traverse(o => { if (o.isMesh && o.userData.node === 'glass') window.GL = o; }); window.OB = GL.material.onBeforeCompile; }")
for i, out in enumerate(['vec4(reflectedLight.indirectSpecular*10.,1.)', 'vec4(getIBLRadiance(normalize(vViewPosition),normal,.03),1.)', 'vec4(normal*.5+.5,1.)']):
    L.ev("""([i, out]) => { const m = GL.material; m.onBeforeCompile = s => { OB(s); s.fragmentShader = s.fragmentShader.replace('gl_FragColor=vec4((min(spec,vec3(60.))+body)*rim,a*rim);', 'gl_FragColor=' + out + ';'); window.FS = s.fragmentShader; }; m.customProgramCacheKey = () => 'dbg' + i; m.needsUpdate = true; draw_(true); }""", [i, out]); L.step(2, 30); P.append(L.shot(f'veil{i}', 92)); print(L.ev("() => [FS.includes('indirectSpecular*10.'), FS.length]"))
from PIL import Image
o=Image.new('RGB',(1000,1200))
for i,p in enumerate(P): o.paste(Image.open(p).crop((560,130,1060,330)).resize((1000,400),3),(0,i*400))
o.save('/home/claude/work/out/veil.jpg'); print(L.errs[:3]); L.close()
