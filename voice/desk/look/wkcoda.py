import sys, time; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
from wk import WK
from PIL import Image
D='/home/claude/work/out/'; url=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8130/index.html?1950'
K=WK(w=844,h=430); K.go(url); t=time.time(); err=0
time.sleep(2); K.ev("window.ERR=[]; addEventListener('error', e => ERR.push(String(e.message)+' '+e.filename+':'+e.lineno)); addEventListener('unhandledrejection', e => ERR.push('rej '+String(e.reason && e.reason.stack || e.reason))); const w=console.warn; console.warn=(...a)=>{ ERR.push('warn '+a.join(' ').slice(0,300)); w(...a); }; const q=console.error; console.error=(...a)=>{ ERR.push('err '+a.join(' ').slice(0,600)); q(...a); };")
while time.time()-t<240:
    time.sleep(4); r=K.ev("return document.body && document.body.className")
    if isinstance(r,str) and 'ready' in r: break
print('ready',round(time.time()-t), flush=True)
K.ev("if (!window.__raf) { window.__raf = window.requestAnimationFrame; window.requestAnimationFrame = f => f === tick ? 0 : __raf.call(window, f); window.__now = performance.now() + 1000; window.step_ = (n = 1, fps = 30) => { for (let i = 0; i < n; i++) { __now += 1000 / fps; tick(__now); } }; window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; const ME = makeEnvironment; makeEnvironment = r => { const q = renderer.render; renderer.render = R0; try { return ME(r); } finally { renderer.render = q; } }; }")
t=time.time()
while time.time()-t<240:
    time.sleep(3); K.ev("step_(1)"); r=K.ev("return [!!CODA.S.ready, PLATE.S.ready, YANG.S.ready, STRIP.S.ready, Object.keys(PLATE.T).length]")
    if isinstance(r,list) and r[0]: break
print('coda',r,round(time.time()-t), K.ev("return ERR.slice(0,8)"), flush=True)
P=[]; K.shot(D+'wk_cover.png'); P.append(D+'wk_cover.png')
K.ev("document.getElementById('ffLast').click(); draw_(false); step_(4);")
for id,u in (('home',8.2),('film',2.0),('board',4.0),('form',12.0),('andong',2.5),('strip',1.5),('strip',8.7)):
    if not (id=='strip' and u>5): K.ev(f"CODA.stop(); SCENE.S.state='coda'; draw_(false);")
    if id in ('film',): continue
    K.ev("const id=arguments[0]; if (CODA.id !== id) { window.WAITP = PLATE.S.ready ? Promise.resolve() : PLATE.fill(); }", id)
    for _ in range(60):
        if K.ev("return PLATE.S.ready"): break
        time.sleep(1)
    K.ev("const [id,u]=arguments; if (CODA.id !== id) CODA.begin([id]); let n=0; while (CODA.id===id && CODA.S.t<u-.12 && n++<900) step_(1,30); draw_(true); step_(3,30);", id, u); p=D+f'wk_{len(P):02d}.png'; K.shot(p); P.append(p); print(id,u,K.ev("return [CODA.id, CODA.S.t, gl_err_()]") if K.ev("window.gl_err_ = () => renderer.getContext().getError(); return 1") else '', flush=True); K.ev("draw_(false)")
print(K.ev("return ERR.slice(0,12)")); K.close()
im=[Image.open(p).convert('RGB') for p in P]; w=700; h=round(w*im[0].height/im[0].width); o=Image.new('RGB',(w*3,h*((len(im)+2)//3)))
for i,x in enumerate(im): o.paste(x.resize((w,h)),((i%3)*w,(i//3)*h))
o.save(D+'wk.jpg',quality=86)
