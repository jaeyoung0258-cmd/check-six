"""게임 소리를 실제 시간으로 녹음하면서, 어느 말이 언제 나왔는지 같이 적는다.  mixcap.py 임무 줄 구간 초 이름"""
import sys, os, base64, json, subprocess; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
from lab2 import *; import mis
m,i,p=map(int,sys.argv[1:4]); secs=float(sys.argv[4]); tag=sys.argv[5]; O='/home/claude/work/snd/'
L=Lab(8130,'?1950&test',w=640,h=300,ls={'check-six-1950':{'gfx':'0'}}); L.g.set_default_timeout(300000); L.ready(t=300000); L.ev(mis.BOT,mis.KIND[os.environ.get('KIND','good')]); L.ev("() => { post.draw = () => {}; }"); L.g.mouse.click(420,200); L.g.wait_for_timeout(500)
L.ev("""() => { window.EV = []; const st = COMM.step; let last = null; COMM.step = dt => { st(dt); const c = COMM.cur; if (c === last) return; if (last) EV[EV.length - 1].end = ac.currentTime - T0; if (c) EV.push({ id: c.id, at: ac.currentTime - T0, T: c.T, n: c.n || 0 }); last = c; };
 const d = ac.createMediaStreamDestination(); bus.out.connect(d); const r = new MediaRecorder(d.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 192000 }), C = []; r.ondataavailable = e => C.push(e.data); window.T0 = 0; r.onstart = () => { window.T0 = ac.currentTime; }; r.start(500); window.RC = { r, C }; }""")
L.ev("([m,i,p]) => TOUR.start(m,i,p)",[m,i,p]); L.g.wait_for_timeout(int(secs*1000))
b=L.ev("async () => { await new Promise(r => { RC.r.onstop = r; RC.r.stop(); }); const u = new Uint8Array(await new Blob(RC.C).arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }")
open(f'{O}{tag}.webm','wb').write(base64.b64decode(b)); E=L.ev("() => EV"); json.dump(E,open(f'{O}{tag}.json','w')); print(L.errs[:2],[(e['id'],round(e['at'],1),round(e['T'],1)) for e in E]); L.close()
