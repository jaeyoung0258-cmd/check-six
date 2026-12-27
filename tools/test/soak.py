"""長く遊んだ時に、覚えている物が増え続けないか。小さな画面で本当に描きながら、自動で連続出撃を回す  python3 soak.py <分> <out>"""
import sys, json, time
from lab import *
MIN=float(sys.argv[1]); OUT_=sys.argv[2]; FPS=12
L=Lab(480,270,False,1,store={'dogfight-prefs':{'gfx':'0'},'dogfight-run':{'runs':5,'era':4,'best':9000,'learn':{k:1 for k in 'aim fire burst chase thr boom look shake swap order msl'.split()}}}); L.open(); L.wait(500); cdp=L.c.new_cdp_session(L.g); cdp.send('Performance.enable')
L.ev("""window.requestAnimationFrame=()=>0; window.T_=performance.now(); window.B=null; window.key=(t,c)=>dispatchEvent(new KeyboardEvent(t,{code:c,key:c,bubbles:true}));
window.GO=async (sec,fps)=>{ const nap=ms=>new Promise(r=>setTimeout(r,ms)); let n=sec*fps, idle=0; while(n-->0){ T_+=1000/fps; tick(T_); if(n%6===0) await nap(0);
 if(mode==='menu'){ if(!RU.busy&&!RU.R0){ RU.R0=1; B=B||{e:0,runs:0}; startRun(B.e%5); B.e++; B.runs++; } if(RU.ride&&n%5===0) $('rdGo').click(); await nap(12); if(++idle>900){ idle=0; RU.R0=0; } continue; } idle=0; RU.R0=0;
 if(mode==='end'){ if(n%20===0){ if(B.runs%3===0) toMenu(); else startRun((B.e++)%5), B.runs++; } await nap(8); continue; }
 if(RU.pick){ if(n%8===0){ key('keydown','Digit1'); key('keyup','Digit1'); } continue; } if(RU.ride&&n%5===0) $('rdGo').click(); if(RU.busy) { await nap(10); continue; }
 if(fight&&mode==='fight'){ if(!GRIP.S.chase&&n%10===0){ key('keydown','ShiftLeft'); key('keyup','ShiftLeft'); } const k=(n%24)<14; if(k!==B.f){ B.f=k; key(k?'keydown':'keyup','Space'); } if(n%200===0){ const m=bandList()[n/200%8|0]; if(m) doMove(m.id); } } }
 return [mode, B&&B.runs, fight?.run?.no, fight?.run?.era]; }; 0""")
f=open(OUT_,'w'); t0=time.time(); g=0
while g<MIN*60:
    r=L.g.evaluate(f'GO(60,{FPS})'); g+=60; cdp.send('HeapProfiler.collectGarbage'); m={q['name']:q['value'] for q in cdp.send('Performance.getMetrics')['metrics']}
    i=L.ev("({ geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures, prog: renderer.info.programs?.length, kits: Object.keys(kits).length, craft: Object.keys(craft).length, scene: (() => { let n = 0; scene.traverse(() => n++); inner.traverse(() => n++); fxScene.traverse(() => n++); return n; })(), clips: Object.keys(sndClips).length })")
    q=dict(min=g/60,wall=round(time.time()-t0),heap=round(m['JSHeapUsedSize']/1048576,1),nodes=int(m['Nodes']),lis=int(m['JSEventListeners']),st=r,**i,err=len(L.errs)); f.write(json.dumps(q)+'\n'); f.flush(); print(q,flush=True)
print(L.errs[:5]); L.close()
