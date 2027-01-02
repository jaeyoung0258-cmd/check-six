"""맞대결(연습 상대)에서의 균형. 따라가기 + 조준이 맞을 때 사격  python3 duel.py <경기 수> <port> <out>"""
import time, json, sys, os
from playwright.sync_api import sync_playwright
import seen      # 처음 온 사람에게 뜨는 창을 막는다
N, PORT, OUT = int(sys.argv[1]), int(sys.argv[2]), open(sys.argv[3], 'a')
THREE = open(os.path.join(os.environ.get('CS_LIB', '/home/claude/type/node_modules'), 'three/build/three.min.js'), 'rb').read()
JS = r'''async ([era,plane,fps,map])=>{
 if(!window.__vt){ window.__vt=performance.now(); window.__st=window.setTimeout.bind(window); performance.now=()=>__vt; const Q=window.__q=new Map(); let id=1e6; window.setTimeout=(f,ms=0,...a)=>{ Q.set(++id,{f,at:__vt+ms,a}); return id; }; window.setInterval=(f,ms=0,...a)=>{ Q.set(++id,{f,at:__vt+ms,a,ev:Math.max(4,ms)}); return id; }; window.clearTimeout=window.clearInterval=i=>{ Q.delete(i); }; }
 const nap=ms=>new Promise(r=>__st(r,ms)); const step=()=>{ __vt+=1000/fps; for(const [i,q] of [...__q]) if(q.at<=__vt&&__q.has(i)){ if(q.ev) q.at=__vt+q.ev; else __q.delete(i); try{ q.f(...q.a); }catch(e){ console.error(e); } } tick(__vt); };
 if(mode!=='menu'){ toMenu(); step(); } const S=MEET.S; MEET.own.era=era; MEET.own.duo=0; MEET.own.ride[era]=plane; MEET.own.arms=1; MEET.own.map=map;
 goPage('cover'); MEET.own.duo = 0; MEET.open(); for(let i=0;i<40;i++){ step(); await nap(20);} document.getElementById('mtSpar').click(); let g=0; while(!($('meet').classList.contains('ride')&&!PICKUI.busy)&&g++<900){ step(); await nap(20); } $('mtGo').click(); g=0; while(!(fight&&mode==='fight')&&g++<900){ step(); await nap(20); }
 S.away=true; let n=0, T=0, last=null, rounds=[], cuts=0, tot=0; let win=0, lose=0, draw=0, seen=null;
 while(T<700){ for(let i=0;i<3;i++){ step(); T+=1/fps; } if((n++)%6===0) await nap(1); if(!fight||mode!=='fight'){ if(mode==='end'||mode==='menu') break; continue; } S.away=true;
   if(fight!==last){ if(last){ cuts+=last.me.tug?.n||0; } last=fight; rounds.push([fight.me.type,fight.foe.type]); }
   if(fight.over&&seen!==fight){ seen=fight; const o=fight.over; o.win?win++:o.lose?lose++:draw++; tot+=o.t||0; }
 }
 return {era,plane,map:MAPS[map].id,rounds:rounds.length,types:rounds[0],win,lose,draw,avg:+(tot/Math.max(1,rounds.length)).toFixed(1),cuts,T:+T.toFixed(0),mode,v:document.getElementById('verdict').textContent}; }'''
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'])
    c = b.new_context(viewport={'width': 640, 'height': 360}, device_scale_factor=.4, locale='ko-KR'); errs = []
    def fresh():
        pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.route('**/three.min.js', lambda r: r.fulfill(body=THREE, content_type='text/javascript', headers={'access-control-allow-origin': '*'}))
        pg.goto(f'http://127.0.0.1:{PORT}/index.html', wait_until='commit')
        for k in range(120):
            time.sleep(.7)
            try:
                if pg.evaluate("document.body && document.body.classList.contains('ready')"): break
            except Exception: pass
        pg.evaluate("()=>{window.requestAnimationFrame=()=>0; renderer.render=()=>{};}"); time.sleep(.3); return pg
    pg = fresh(); halls = pg.evaluate("TABLE.HALLS.map(h => h.L)"); print(halls, flush=True)
    k = 0      # 맵은 경기마다 차례로 바꾼다
    for i in range(N):
        for e, L in enumerate(halls):
            for pl in L:
                t = time.time()
                try: r = pg.evaluate(JS, [e, pl, 30, k % 6]); k += 1; r['wall'] = round(time.time() - t, 1); OUT.write(json.dumps(r, ensure_ascii=False) + '\n'); OUT.flush(); print(r, flush=True) if i == 0 and e < 2 else None
                except Exception as ex: print('ERR', e, pl, str(ex)[:300], errs[-2:], flush=True); pg.close(); pg = fresh()
    print('done', errs[:3]); b.close()
