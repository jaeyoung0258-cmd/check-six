"""자동 조종. 市場調査の時(2026-12-27)に使ったものと同じ手順: 따라가기(Shift)と 사격(Space)だけ、강화는 늘 첫 번째
  python3 bot.py <hold|aim> <回数> <fps> <秒> [port] [out.jsonl]
 hold  따라가기와 사격을 계속 누른다(처음 하는 사람)   aim  조준이 맞을 때만 쏜다"""
import time, json, sys, os
from playwright.sync_api import sync_playwright
import seen      # 처음 온 사람에게 뜨는 창을 막는다
KIND, N, FPS, LIM = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4]); PORT = int(sys.argv[5]) if len(sys.argv) > 5 else 8130; OUT = open(sys.argv[6], 'a') if len(sys.argv) > 6 else None; Q = os.environ.get('QUERY', ''); PRE = os.environ.get('PRE', '')
THREE = open(os.path.join(os.environ.get('CS_LIB', '/home/claude/type/node_modules'), 'three/build/three.min.js'), 'rb').read()
JS = r'''async ([kind,limit,fps])=>{
 const key=(t,c)=>window.dispatchEvent(new KeyboardEvent(t,{code:c,key:c,bubbles:true}));
 const nap=ms=>new Promise(r=>setTimeout(r,ms));
 let now=performance.now()+1000, T=0, first=null, lost=null, picks=0, ks=0; const out={kind}, log=[]; let nextLog=0; let dryT=0, liveT=0, dryAt=null, eraT={}, noT={}, maxEra=0, maxNo=0, dryRuns=[];
 const step=()=>{now+=1000/fps; tick(now); T+=1/fps;};
 document.getElementById('cvRun').click();
 let g=0; while(!(typeof fight!=='undefined'&&fight&&fight.run&&mode==='fight')&&g++<900){ step(); await nap(25); } for(let i=0;i<20;i++){step(); await nap(5);}
 const c0=clock; let ft=null; let n_=0, fire=false, chase=false, t0=T, last=T;
 while(T-t0<limit){
   for(let i=0;i<Math.max(1,Math.round(fps/10));i++) step(); if((n_++)%8===0) await nap(0);
   if(mode!=='fight'){ let w=0; while(mode!=='fight'&&mode!=='end'&&w++<160){ step(); await nap(25); } if(mode!=='fight'){ lost=T-t0; break; } }
   if(RU.pick){ if(fire){key('keyup','Space');fire=false;} if(chase){key('keyup','ShiftLeft');chase=false;} picks++; for(let i=0;i<30;i++)step(); key('keydown','Digit1'); key('keyup','Digit1'); let q=0; while((RU.pick||RU.busy||RU.ride)&&q++<240){ if(RU.ride&&q%20===0){ key('keydown','Digit1'); key('keyup','Digit1'); } step(); await nap(20); } last=T; continue; }
   if(!fight||!fight.run) continue;
   const m=fight.me, dt=T-last; last=T; liveT+=dt; if(!(m.ammo>0)){ dryT+=dt; if(dryAt===null) dryAt=T-t0; }
   if(!(fight.run.era in eraT)) eraT[fight.run.era]=+(T-t0).toFixed(1); if(!(fight.run.no in noT)) noT[fight.run.no]=+(T-t0).toFixed(1); maxEra=Math.max(maxEra,fight.run.era); maxNo=Math.max(maxNo,fight.run.no);
   if(T-t0>=nextLog){ nextLog+=15; log.push([Math.round(T-t0),fight.run.no,fight.run.kills,Math.round(m.ammo??-1),fight.them.filter(o=>o.alive).length,Math.round(m.hp??-1),Math.round(Math.hypot(...fight.foe.pos.map((v,i)=>v-m.pos[i])))]); }
   const k=fight.run?fight.run.kills:0; if(k>ks){ ks=k; if(first===null){ first=T-t0; ft=fight.t; } }
   if(!chase){ key('keydown','ShiftLeft'); chase=true; }
   let want=true;
   if(kind==='aim'){ const f=fight.foe; if(m&&f){ const d=[f.pos[0]-m.pos[0],f.pos[1]-m.pos[1],f.pos[2]-m.pos[2]], r=Math.hypot(...d); const c=(d[0]*m.f[0]+d[1]*m.f[1]+d[2]*m.f[2])/r; want=r<900&&c>.985; } }
   if(want&&!fire){ key('keydown','Space'); fire=true; } if(!want&&fire){ key('keyup','Space'); fire=false; }
 }
 if(fire) key('keyup','Space'); if(chase) key('keyup','ShiftLeft');
 out.fps=fps; out.first=first&&+first.toFixed(1); out.firstFight=ft&&+ft.toFixed(1); out.clock=+(clock-c0).toFixed(1); out.no=maxNo; out.era=maxEra; out.score=fight&&fight.run?Math.round(fight.run.score):null; out.lost=lost&&+lost.toFixed(1); out.kills=ks; out.picks=picks; out.end=+(T-t0).toFixed(1); out.mode=mode; out.dry=+dryT.toFixed(1); out.live=+liveT.toFixed(1); out.dryAt=dryAt&&+dryAt.toFixed(1); out.eraT=eraT; out.noT=noT; out.log=log; return out; }'''
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'])
    for i in range(N):
        c = b.new_context(viewport={'width': 640, 'height': 360}, device_scale_factor=.4, locale='ko-KR'); pg = c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.route('**/three.min.js', lambda r: r.fulfill(body=THREE, content_type='text/javascript', headers={'access-control-allow-origin': '*'}))
        if PRE: pg.add_init_script(PRE)
        pg.goto(f'http://127.0.0.1:{PORT}/index.html{Q}', wait_until='commit')
        for k in range(90):
            time.sleep(.7)
            try:
                if pg.evaluate("document.body && document.body.classList.contains('ready')"): break
            except Exception: pass
        pg.evaluate("()=>{window.requestAnimationFrame=()=>0; renderer.render=()=>{};}"); time.sleep(.3); t = time.time()
        try:
            r = pg.evaluate(JS, [KIND, LIM, FPS]); r['wall'] = round(time.time() - t, 1); r['errs'] = errs[:2]
            if OUT: OUT.write(json.dumps(r, ensure_ascii=False) + '\n'); OUT.flush()
            print({k: v for k, v in r.items() if k not in ('log', 'fps', 'mode', 'noT')}, flush=True)
        except Exception as e: print('ERR', str(e)[:300], errs[:2], flush=True)
        c.close()
    b.close()
