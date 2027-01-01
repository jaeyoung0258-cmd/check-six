"""임무마다 그리는 양과 기억. python3 tris.py [gfx]"""
import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
import mis; from lab2 import *
gfx = sys.argv[1] if len(sys.argv) > 1 else '3'
L = Lab(8130, '?1950', w=874, h=402, dpr=1, ios=True, ls={'check-six-1950': {'gfx': gfx}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; draw_(false); }"); L.ev(mis.BOT, mis.KIND['good']); L.step(2)
Q = sys.argv[2] if len(sys.argv) > 2 else '1,0,0,16;2,1,0,20;2,3,0,34;3,0,0,24;4,0,0,8;4,1,0,30;5,0,0,20;5,1,0,8;6,1,1,8;6,5,0,8;7,2,1,20;8,0,0,34'
for q in Q.split(';'):
    m, i, p, t = q.split(','); L.ev("([n, i, p]) => TOUR.start(n, i, p)", [int(m), int(i), int(p)]); L.step(int(float(t) * 60), 60)
    L.ev("() => { renderer.info.autoReset = false; renderer.info.reset(); draw_(true); }"); L.step(1, 30); r = L.ev("() => { draw_(false); const I = renderer.info; let px = 0; const seen = new Set(); const add_ = t => { if (!t || seen.has(t.uuid)) return; seen.add(t.uuid); const im = t.image; const w = im?.width || 0, h = im?.height || 0, d = im?.depth || 1; const b = t.type === THREE.HalfFloatType ? 8 : t.type === THREE.FloatType ? 16 : t.format === THREE.RGFormat ? 2 : t.format === THREE.RedFormat ? 1 : 4; px += w * h * d * b * (t.generateMipmaps ? 1.33 : 1); }; scene.traverse(o => { const M = o.material ? [].concat(o.material) : []; for (const k of M) { for (const n in k) if (k[n]?.isTexture) add_(k[n]); for (const n in k.uniforms || {}) { const v = k.uniforms[n].value; if (v?.isTexture) add_(v); } } }); return [I.render.calls, Math.round(I.render.triangles / 1000) + 'k', 'tex ' + I.memory.textures, 'geo ' + I.memory.geometries, Math.round(px / 1e6) + 'MB(장면 안 그림)', REALM.S.now?.world?.tris || '']; }"); print(q, r, L.errs[:1], flush=True)
L.close()
