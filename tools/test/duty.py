"""임무 자동 조종. 따라가기 + 조준이 맞을 때 사격, 미사일은 잠기면. 판정은 게임 그대로
  python3 duty.py <aim|hold> <回数> <port> <out.jsonl> [任務id,...]"""
import time, json, sys, os
from playwright.sync_api import sync_playwright
import seen      # 처음 온 사람에게 뜨는 창을 막는다
KIND, N, PORT, OUT = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), open(sys.argv[4], 'a'); ONLY = sys.argv[5].split(',') if len(sys.argv) > 5 else None
THREE = open(os.path.join(os.environ.get('CS_LIB', '/home/claude/type/node_modules'), 'three/build/three.min.js'), 'rb').read()
JS = r'''async ([kind,id,fps])=>{
 const key=(t,c)=>window.dispatchEvent(new KeyboardEvent(t,{code:c,key:c,bubbles:true})), nap=ms=>new Promise(r=>setTimeout(r,ms));
 window.__now=(window.__now||performance.now()+1000); const step=()=>{__now+=1000/fps; tick(__now);};
 if(mode!=='menu'){ toMenu(); step(); } goPage('duty'); pickDuty(id,true); let g=0; while(document.getElementById('opGo').disabled&&g++<1500){ step(); await nap(20); }
 launchDuty(); g=0; while(!(fight&&mode==='fight')&&g++<600){ step(); await nap(5); }
 let fire=false, chase=false, n=0, fox=0, dry=0, T=0; const lim=(fight.duty.T||200)+60; let last=fight;
 while(T<lim){ for(let i=0;i<3;i++){ step(); T+=1/fps; } if((n++)%10===0) await nap(0); if(!fight||mode!=='fight'){ break; } last=fight; if(fight.over) { if(fire){key('keyup','Space');fire=false;} continue; }
   const m=fight.me, f=fight.foe; if(!(m.ammo>0)) dry+=3/fps; if(!chase){ key('keydown','ShiftLeft'); chase=true; }
   let want=true; if(kind==='aim'){ const s=aimAt(m,f,0); want=f.alive&&s.r<(onSurf(f)?1500:900)&&s.err<.16; } if(fight.duty.kind==='shadow') want=false;
   if(want&&!fire){ key('keydown','Space'); fire=true; } if(!want&&fire){ key('keyup','Space'); fire=false; }
   if(fight.duty.kind!=='shadow'&&cue.ok===2||(typeof GROUND!=='undefined'&&GROUND.aiming()&&n%8===0)){ key('keydown','KeyF'); key('keyup','KeyF'); fox++; }
   if(inbound(fight,m)&&n%6===0){ key('keydown','KeyG'); key('keyup','KeyG'); }
 }
 if(fire) key('keyup','Space'); if(chase) key('keyup','ShiftLeft'); const w=last, o=w.over||{};
 return {id,kind,ok:!!o.duty?.ok,why:o.duty?.why||'',t:+(o.t||w.t).toFixed(1),kills:w.kills.filter(k=>k.of.team&&k.tag==='me').length,mates:w.kills.filter(k=>k.of.team&&k.tag==='mate').length,lost:w.kills.filter(k=>!k.of.team).length,dry:+dry.toFixed(1),refit:w.refit||0}; }'''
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
    pg = fresh(); ids = ONLY or pg.evaluate("OPS_LIST")
    for i in range(N):
        for d in ids:
            t = time.time()
            try: r = pg.evaluate(JS, [KIND, d, 30]); r['wall'] = round(time.time() - t, 1); OUT.write(json.dumps(r, ensure_ascii=False) + '\n'); OUT.flush()
            except Exception as e: print('ERR', d, str(e)[:300], errs[-2:], flush=True); pg.close(); pg = fresh()
    print('done', errs[:3]); b.close()
