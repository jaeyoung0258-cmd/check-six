from run import *
L=Lab(8130,'?1950',w=874,h=402,dpr=2,ios=True,ls={'check-six-1950':{'gfx':'3'}}); L.g.set_default_timeout(170000); L.ready(t=280000); L.hold(); L.ev(AUTO); L.ev("() => { AP.dodge = 1; AP.skill = 1; window.R0 = renderer.render.bind(renderer); window.draw_ = on => { renderer.render = on ? R0 : () => {}; }; }"); L.step(2)
L.ev("() => { SCENE.start(); draw_(false); }"); L.step(int(8.5*60),60); L.ev("() => draw_(true)"); L.step(2,60); P=[]
L.ev("() => { paused = true; for (const id of ['pad','ff','hud']) if ($(id)) $(id).style.display = 'none'; $('hold').hidden = true; }")
for k,(a,b,c,fov) in enumerate([(9,3.2,8,40),(10,1.2,-7,40),(-9,3,7,42),(7,-2.5,6,42)]):
    L.ev("""([a,b,c,fov]) => { const o = fight.foe, v = vis(o), p = local(v, [a, b, c]), f = norm(sub(v.pos || o.pos, p)); aimCamera(p, f, UP, fov); view.f = f; view.pos = p; light(p); post.cut(); for (let i = 0; i < 4; i++) paint(); }""",[a,b,c,fov]); P.append(L.shot(f'mig_{k}',92))
print(L.ev("() => [fight.foe.type, craft[fight.foe.slot].coat && 1, SCENE.red() && 1]"), L.errs[:2])
sheet(P,'work/out/mig.jpg',cols=2,w=874); L.close()
