"""WebKit 로 처음부터 끝까지 한 번 돌린다. 그리기는 찍을 때만"""
import sys, time
from wk import WK
from play1 import AUTO
K=WK(w=1000,h=560); K.go('http://127.0.0.1:8130/index.html?1950'); t=time.time()
while time.time()-t<150:
    time.sleep(2); r=K.ev("return document.body ? document.body.className : ''")
    if isinstance(r,str) and 'ready' in r: break
print('준비', round(time.time()-t,1)); 
K.ev("window.ERR=[]; addEventListener('error',e=>ERR.push(String(e.message)+' '+e.filename+':'+e.lineno)); addEventListener('unhandledrejection',e=>ERR.push('p '+(e.reason&&e.reason.stack||e.reason))); const ce=console.error; console.error=(...a)=>{ERR.push('c '+a.map(x=>x&&x.stack||x).join(' ').slice(0,400)); ce(...a)}; return 1")
print(K.ev("return [level, few, W, H, devicePixelRatio, renderer.domElement.width, renderer.domElement.height, POWER.S.quick|0, POWER.S.ms|0]"))
K.ev("window.__raf = window.requestAnimationFrame; window.requestAnimationFrame = f => f === tick ? 0 : __raf.call(window, f); window.__now = performance.now() + 1000; window.step_ = (n = 1, fps = 60) => { for (let i = 0; i < n; i++) { __now += 1000 / fps; tick(__now); } }; window.R0 = renderer.render.bind(renderer); window.draw_ = on => { renderer.render = on ? R0 : () => {}; }; return 1")
K.ev("("+AUTO+")(); AP.dodge = 1; AP.skill = 1; return 1"); K.ev("wake(); return 1"); time.sleep(2)
print('소리', K.ev("return [typeof ac !== 'undefined' && ac && ac.state, ac && ac.sampleRate, Object.entries(SCORE.S.buf).map(([k, b]) => k + ':' + b.duration.toFixed(2))]"))
K.shot('work/out/wk_00.png'); K.ev("SCENE.start(); return 1"); n=0; T=0
for i in range(44):
    K.ev("draw_(false); step_(156); draw_(true); step_(3); return 1"); T+=159/60; n+=1; s=K.ev("return [fight.play.beat, fight.play.t.toFixed(1), fight.me.hp|0, fight.play.armor|0, SCENE.S.state, ERR.length]"); 
    if i%2==0 or s[0] in ('joust','kill'): K.shot(f'work/out/wk_{n:02d}.png')
    if i%6==0 or s[0]=='kill': print(round(T,1), s)
    if s[4]=='end': break
print(K.ev("return ERR.slice(0,6)")); K.close()
