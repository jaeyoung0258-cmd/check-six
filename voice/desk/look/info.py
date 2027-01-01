import sys; sys.path.insert(0,'/home/claude/work/look')
import all as A
L, P = A.go(844, 390, dpr=1, gfx=sys.argv[1] if len(sys.argv)>1 else '2', name='inf', plan={'home': [.1]})
def count(tag): print(tag, L.ev("() => { draw_(true); const I = renderer.info; const r0 = R0; let calls = 0, tris = 0; I.autoReset = false; I.reset(); step_(1, 30); return ['calls', I.render.calls, 'tris', I.render.triangles, 'tex', I.memory.textures, 'geo', I.memory.geometries, 'prog', I.programs.length]; }"), flush=True)
count('home'); L.ev("() => draw_(false)")
for id, u in (('film', 1.0), ('board', 1.), ('form', 3.), ('andong', 1.), ('strip', 1.5), ('strip', 6.0)):
    while L.ev("() => CODA.id") != id or L.ev("() => CODA.S.t") < u: L.step(1, 30)
    count(id); L.ev("() => draw_(false)")
print(L.errs[:3]); L.close()
