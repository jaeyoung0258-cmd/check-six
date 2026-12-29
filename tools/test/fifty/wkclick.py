import sys, time
from wk import WK
from play1 import AUTO
K=WK(w=1000,h=560); K.go('http://127.0.0.1:8130/index.html?1950'); t=time.time()
while time.time()-t<150:
    time.sleep(2); r=K.ev("return document.body ? document.body.className : ''")
    if isinstance(r,str) and 'ready' in r: break
K.ev("window.ERR=[]; addEventListener('error',e=>ERR.push(String(e.message)+' '+e.filename+':'+e.lineno)); addEventListener('unhandledrejection',e=>ERR.push('p '+(e.reason&&e.reason.stack||e.reason))); renderer.render = () => {}; ("+AUTO+")(); AP.dodge = 1; AP.skill = 1; return 1")
print(K.call('POST',f'/session/{K.id}/actions',{'actions':[{'type':'pointer','id':'m','parameters':{'pointerType':'mouse'},'actions':[{'type':'pointerMove','duration':0,'x':500,'y':260},{'type':'pointerDown','button':0},{'type':'pause','duration':60},{'type':'pointerUp','button':0}]}]}))
time.sleep(1); print(K.ev("return [SCENE.S.state, ac && ac.state, ac && ac.sampleRate, fight.play.beat, SCORE.S.cur]"))
last=None; t0=time.time()
while time.time()-t0<112:
    time.sleep(.5); s=K.ev("return [fight.play.beat, SCORE.S.cur, SCORE.S.on.length, SCENE.S.state, ac && ac.state, ERR.length]"); k=(s[0],s[1],s[3])
    if k!=last: print(round(time.time()-t0,1), s, K.ev("return ac && [+ac.currentTime.toFixed(2), +SCORE.S.t0.toFixed(2)]")); last=k
    if s[3]=='end': break
print(K.ev("return ERR.slice(0,5)")); K.close()
