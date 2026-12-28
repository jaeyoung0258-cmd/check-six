"""마지막 20초. 새벽 한강 위에서 마지막 미사일 옆에 날개를 댄다"""
import sys,os,math,json,time,base64,threading,http.server; sys.path.insert(0,'/home/claude/tobe'); sys.path.insert(0,'/home/claude/reel')
import stage; stage.SITE='/home/claude/src/lb'
import film
from film import *
from rc import OLD
from scenes import B1,B3
OUT='/home/claude/fin/raw/'
SUN=[float(x) for x in os.environ.get('SUN','112,1.3').split(',')]; EXP=float(os.environ.get('EXP','2.5'))
film.LIB="async()=>{ await Promise.all(["+"'p51','f4e','kf21','yak9p'"+"].map(needKit)); HOURS.dawn=[%g,%g,'']; EXPO.dawn=%g; return ("%(*SUN,EXP)+film.LIB+")(); }"
CITY=open('city.js',encoding='utf8').read(); MIS=open('missile.js',encoding='utf8').read(); SPO=open('spout.js',encoding='utf8').read()
A=5.69-math.pi; B0=[6434+math.sin(5.69)*7000,-4868-math.cos(5.69)*7000]            # 물길 끝에서 거꾸로 내려간다
CQ=dict(x0=B0[0],z0=B0[1],a=A,l0=-600,l1=9500,hub=5200,rows=9,seed=11,lit=.10,glow=.55,br=[2750,4450,6100],tall=[[6900,900,520,64],[4700,-760,250,46]])
SET=dict(me='kf21',foe='kf21',us=1,them=1,hour='dawn',alt=300,at=0,arms=True)
JS="()=>{ (%s)(); (%s)(1.25); (%s)(); return (%s)(%s); }"%(OLD.replace('airU.uOld.value=1','airU.uOld.value=0'),MIS,SPO,CITY,json.dumps(CQ))
def W(p,b=B0,a=A,alt=0): return [b[0]+math.sin(a)*p[0]+math.cos(a)*p[1],alt+p[2],b[1]-math.cos(a)*p[0]+math.sin(a)*p[1]]
def run(names,ALL,w,h,only=None):
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']); pg=b.new_page(viewport={'width':w,'height':h}); er=[]; pg.on('pageerror',lambda e: er.append(str(e)[:300])); pg.on('console',lambda m: m.type=='error' and er.append(m.text[:300])); pg.set_default_timeout(300000); pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html',wait_until='commit')
        for i in range(90):
            time.sleep(.8)
            try:
                if pg.evaluate("document.body && document.body.classList.contains('ready')"): break
            except Exception: pass
        pg.evaluate(film.LIB); pg.evaluate(film.STEP); last=None
        for name in names:
            C=ALL[name]; t0=time.time(); key_=json.dumps([C['set'],C.get('js','')[:40]],sort_keys=True)
            if key_!=last: print(name,pg.evaluate('q=>ST.set(q)',C['set']),pg.evaluate(C['js']) if C.get('js') else '',flush=True); last=key_
            FR=frames(C); d=OUT+name; os.makedirs(d,exist_ok=True); [os.remove(f'{d}/{f}') for f in os.listdir(d)]
            pre=C.get('pre'); 
            def pose(i):
                if pre: pg.evaluate(*pre(i/24))
            pose(0); f0=dict(FR[0],skip=1,n=5); pg.evaluate('F=>ST.step(F)',f0); pg.evaluate('F=>ST.step(F)',dict(f0,i=1,dt=1e-4)); pick=range(len(FR)) if only is None else [int(q*(len(FR)-1)) for q in only]
            for i in range(len(FR)):
                F=dict(FR[i]); F['i']=i+1; pose(i)
                if only is not None: F['n']=4 if i in pick else -1; F['skip']=0 if i in pick else 1
                r=pg.evaluate('F=>ST.step(F)',F)
                if r: open(f'{d}/{i:04d}.jpg','wb').write(base64.b64decode(r.split(',')[1]))
            print(name,len(os.listdir(d)),round(time.time()-t0),'s',er[:3],flush=True)
        b.close()
CM="q=>{ const g=scene.getObjectByName('cm'); if(!g) return; g.visible=!q.hide; g.position.set(...q.p); const f=new THREE.Vector3(...q.f).normalize(), u=new THREE.Vector3(...q.u), r=new THREE.Vector3().crossVectors(f,u).normalize(); u.crossVectors(r,f); g.matrixAutoUpdate=true; g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(r,u,f.clone().negate())); if(window.SPOUT) SPOUT(q.w,q.wt); for(const o of fight.all) trails[o.slot]=[]; }"
def cm(path):
    def pre(t):
        q=path(t); p=q['pos']; f=q.get('f',[1,0,0]); ro=q.get('rol',0); w=lambda v:[math.sin(A)*v[0]+math.cos(A)*v[1],v[2],-math.cos(A)*v[0]+math.sin(A)*v[1]]; f=norm(f); r=norm(cross(f,[0,0,1])); u=cross(r,f); u=[u[i]*math.cos(ro)-r[i]*math.sin(ro) for i in range(3)]; return (CM,dict(p=W(p),f=w(f),u=w(u),hide=q.get('hide',False),w=W(q['w']) if q.get('w') else None,wt=q.get('wt',0)))
    return pre
cross=lambda a,b:[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
V=232.0
M0=lambda t: dict(pos=[1650+V*t,8+1.2*math.sin(t*1.3),66+1.0*math.sin(t*1.9+.4)],f=[1,0,.004*math.sin(t*2)],rol=.02*math.sin(t*2.2))
def a1me(t): k=key([[0,0],[3.4,1]],t); f=1650+V*t-118+66*k; return dict(pos=[f,-3.5+2.2*math.sin(t*.9),70+1.4*math.sin(t*1.2)],f=[1,0,-.012],u=up_l([1,0,-.012],.06*math.sin(t*1.5)-.05),V=V+20,n=1,w=.02,thr=1)
def a1cam(t): q=a1me(t)['pos']; return look([q[0]-27+1.5*t,q[1]-4.6,q[2]+4.9],[q[0]+90,q[1]+7,q[2]-3],46,.01*math.sin(t*1.1))
def a2me(t): k=key([[0,0],[3.0,1]],t); m=M0(t+3.4)['pos']; return dict(pos=[m[0]+1.2,m[1]-19+10.6*k,m[2]-5.6+3.7*k+.18*math.sin(t*2.6)],f=[1,0,0],u=up_l([1,0,0],.05*math.sin(t*1.7)+.03),V=V,n=1,w=.03,thr=.9)
def a2cam(t): m=M0(t+3.4)['pos']; return look([m[0]+15-3.6*t,m[1]+17-1.1*t,m[2]+1.2+.5*t],[m[0]-1.5,m[1]-5.0,m[2]-1.3],40,.012)
gone=lambda t: dict(pos=[-9000,0,3000],f=[1,0,0],u=[0,0,1],V=V,n=1,w=0)
def a1ha(t): f=1650+V*t+30; return dict(pos=[f,-46-1.5*t,92+1.2*math.sin(t)],f=[1,0,0],u=up_l([1,0,0],-.10+.05*math.sin(t*1.1)),V=V,n=1,w=0,thr=1)
ALL={'a1':dict(set=SET,base=B0,alt=0,yaw=A,T=3.4,planes={'me':a1me,'foe':a1ha},cam=a1cam,js=JS,pre=cm(M0)),
 'a2':dict(set=SET,base=B0,alt=0,yaw=A,T=3.8,planes={'me':a2me,'foe':gone},cam=a2cam,js=JS,pre=cm(lambda t:M0(t+3.4)))}
# --- 날개를 대고 넘긴다
def roll(t): return -key([[0,.02],[1.35,.05],[1.8,-.50],[2.3,-1.8],[2.9,-3.1],[4,-3.6]],t)
def a3mis(t):
    m=M0(t+7.2); p=m['pos']; k=max(0,t-1.75); return dict(pos=[p[0]-1.2*k*k,p[1]+2.4*k*k,p[2]-3.4*k*k],f=[1,.02*k,-.16*k],rol=roll(t))
def a3me(t):
    m=M0(t+7.2)['pos']; k=max(0,t-1.95); g=key([[0,0],[1.0,1]],t); return dict(pos=[m[0]+1.7,m[1]-7.35+.35*g+.10*math.sin(t*2)-1.7*k*k,m[2]-1.35+.62*g+.05*math.sin(t*3.1)+1.5*k*k],f=[1,-.02*k,.05*k],u=up_l([1,0,0],key([[0,.02],[1.3,.0],[1.8,-.13],[2.4,-.34],[3.4,-.75]],t)),V=V,n=1.2,w=-.1,thr=.95)
def a3cam(t):
    m=M0(t+7.2)['pos']; k=max(0,t-1.95); return look([m[0]-8.4-1.2*k,m[1]-3.6-.6*k,m[2]+1.15+.9*k],[m[0]+4-2.0*k,m[1]-1.7+1.2*k*k,m[2]-.35-2.9*k*k],key([[0,31],[1.4,27],[3.2,47]],t),0)
HIT=[4310,30,0]; TH=1.15
def a4mis(t):
    w=dict(w=HIT,wt=t-TH)
    if t>=TH: return dict(pos=[0,0,-50],hide=True,**w)
    k=TH-t; return dict(pos=[HIT[0]-V*.93*k,HIT[1]-9*k,HIT[2]+58*k+7*k*k],f=[1,.04,-.28],rol=2.9+t*2.2)
def a4me(t): k=t-TH; q=max(0,k-.35); return dict(pos=[HIT[0]-118+V*k,-7-5*max(0,k),23+34*q*q+3*max(0,k)],f=norm([1,-.02,.02+.30*q]),u=up_l([1,0,.1],key([[0,-.06],[1.2,-.12],[2.0,-.62],[3.4,-1.05]],t)),V=V,n=2.5,w=-.1,thr=1)
def a4cam(t): return look([HIT[0]-78+2.5*t,52-1.6*t,4.0+.5*t],[HIT[0]-4,key([[0,16],[1.1,24],[4.4,14]],t),key([[0,17],[1.2,15],[2.4,24],[4.4,27]],t)],key([[0,38],[1.2,42],[4.4,52]],t))
def a5p(t): return [4700+V*t*.55,-255-22*t,150+30*t]
def a5me(t): p=a5p(t); return dict(pos=[p[0]-24,p[1]+19,p[2]-4],f=norm([1,-.10,.24]),u=up_l([1,0,.2],-.30),V=V,n=1,w=0,thr=1)
def a5ha(t): return dict(pos=a5p(t),f=norm([1,-.10,.24]),u=up_l([1,0,.2],-.26),V=V,n=1,w=0,thr=1)
def a5cam(t): return look([4330+5*t,120,92+2.5*t],[4330+700,120-330,96+34],38)
ALL.update({'a3':dict(set=SET,base=B0,alt=0,yaw=A,T=3.5,planes={'me':a3me,'foe':gone},cam=a3cam,js=JS,pre=cm(a3mis)),
 'a4':dict(set=SET,base=B0,alt=0,yaw=A,T=4.4,planes={'me':a4me,'foe':gone},cam=a4cam,js=JS,pre=cm(a4mis)),
 'a5':dict(set=SET,base=B0,alt=0,yaw=A,T=5.6,planes={'me':a5me,'foe':a5ha},cam=a5cam,js=JS,pre=cm(lambda t:dict(pos=[0,0,-50],hide=True)))})
# --- 네 대가 한 편대로
FOUR=dict(me='kf21',foe='p51',us=1,them=3,hour='dawn',alt=3400,at=3,arms=False,duty=dict(kind='hold',T=110,slash=1300,foes={'1':{'type':'p51'},'2':{'type':'f4e'}}))
JF=OLD.replace('airU.uOld.value=1','airU.uOld.value=0')
v4=150.0
def fl(x,y,z,ph=0,rol=0): return lambda t: dict(pos=[x+v4*t+.5*math.sin(t*.7+ph),y+.35*math.sin(t*.9+ph*2),z+.30*math.sin(t*1.1+ph)],f=[1,0,.003*math.sin(t+ph)],u=up_l([1,0,0],rol+.025*math.sin(t*.8+ph)),V=v4,n=1,w=0,thr=.7)
NOT="()=>{ for(const o of fight.all) trails[o.slot]=[]; }"
pn=lambda t:(NOT,None)
LEAD,TWO,THREE,ME=(0,0,0),(-12.5,12.5,-1.2),(-17,-16.5,-1.4),(-35,-35,-2.6)
R4={'foe':(LEAD,.1),'f3':(TWO,1.2),'f2':(THREE,2.3),'me':(ME,3.1)}
def join(name,t0,t1,dx,dy,dz,rol=0):
    """t0 에서 t1 사이에 편대로 들어온다"""
    (x,y,z),ph=R4[name]; g=fl(x,y,z,ph)
    def f(t):
        q=g(t); k=1-key([[t0,0],[t1,1]],t); q['pos']=[q['pos'][0]+dx*k,q['pos'][1]+dy*k,q['pos'][2]+dz*k]; q['u']=up_l([1,0,0],rol*math.sin(math.pi*(1-k))+.025*math.sin(t*.8+ph)); return q
    return f
S4=lambda n: fl(*R4[n][0],R4[n][1])
far=lambda t: dict(pos=[-6000,0,-2500],f=[1,0,0],u=[0,0,1],V=v4,n=1,w=0)
C=dict(set=FOUR,base=B3,yaw=1.3,alt=3400,js=JF,pre=pn); ALL.pop('c4',None)
def bank(t):
    return key([[0,0],[2.4,-.42],[5.6,-.42],[8.0,0]],t)
def bk(name):
    (x,y,z),ph=R4[name]
    def f(t):
        r=bank(t); c,s_=math.cos(r),math.sin(r); return dict(pos=[x+v4*t,y*c+z*s_,z*c-y*s_*1.0+0*t],f=[1,0,0],u=up_l([1,0,0],r),V=v4,n=1.2,w=0,thr=.8)
    return f
ALL.update({
 # 1 구름 위에 KF-21 혼자. 6초쯤 앞쪽 아래 구름에서 무스탕 한 대가 올라온다
 'c1':dict(C,T=9.2,planes={'me':fl(0,0,0,.4),'foe':(lambda t: dict(pos=[34+v4*t-9*key([[2.8,0],[8.0,1]],t),25-8.5*key([[3.2,0],[8.2,1]],t),-44+43.4*key([[2.2,0],[7.4,1]],t)],f=[1,0,.03*key([[2.2,1],[7.4,0]],t)],u=up_l([1,0,0],.10*math.sin(t*.8)-.16*key([[2.2,1],[7.8,0]],t)),V=v4,n=1,w=0,thr=.9)),'f2':far,'f3':far},cam=lambda t: look([-25+v4*t+.6*t,-10.5+.30*t,3.6+.08*t],[24+v4*t,key([[2.4,6.5],[7.8,10.5]],t),2.6],key([[2.4,47],[8.4,40]],t))),
 # 2 앞에 선 무스탕 옆. 뒤에서 두 번째 무스탕이 들어온다
 'c2':dict(C,T=9.0,planes={'foe':S4('foe'),'f3':join('f3',1.2,6.2,-34,16,-15,-.22),'f2':far,'me':far},cam=lambda t: look([10.5+v4*t-.42*t,-11.8-.10*t,2.1+.16*t],[-6.5+v4*t,5.0,-.5],44)),
 # 3 팬텀이 왼쪽에서 붙고 카메라가 물러나면 네 대다
 'c3':dict(C,T=8.7,planes={'foe':S4('foe'),'f3':S4('f3'),'f2':join('f2',.2,4.4,-24,-9,-5,.22),'me':join('me',3.4,8.2,-40,-22,-7,.22)},cam=lambda t: (lambda k: look([2+v4*t+10*k,-33-37*k,2.2+7*k],[-9+v4*t-8*k,-3-12*k,-.9],40+1*k))(key([[2.4,0],[8.6,1]],t))),
 # 4 정면
 'c4':dict(C,T=8.7,planes={n:S4(n) for n in R4},cam=lambda t: look([50+v4*t-2.6*t,4-1.5*t,-3.4+.62*t],[-15+v4*t,-10,.2],39)),
 # 5 선생님의 야크가 할아버지 옆으로 들어와 날개를 두 번 흔든다
 'c5':dict(C,set=dict(FOUR,duty=dict(FOUR['duty'],foes={'1':{'type':'p51'},'2':{'type':'yak9p'}})),T=8.3,planes={'foe':S4('foe'),'f3':S4('f3'),'f2':(lambda t: (lambda k,r: dict(pos=[4.5+v4*t-34*(1-k),-14.5-13*(1-k)+.3*math.sin(t*.9),.6-7*(1-k)+.25*math.sin(t*1.2)],f=[1,0,0],u=up_l([1,0,0],r),V=v4,n=1,w=0,thr=.8))(key([[.3,0],[4.5,1]],t),(.42*math.sin((t-4.9)*math.pi*2/1.15) if 4.9<t<7.2 else .02*math.sin(t)))),'me':fl(-60,-62,-6,3.1)},cam=lambda t: look([7.5+v4*t-.25*t,12.6-.2*t,2.5+.10*t],[-3+v4*t+.3*t,-9.5,-.2],43)),
 # 6 위에서 내려다보며 같이 기운다
 'c6':dict(C,T=8.0,planes={n:bk(n) for n in R4},cam=lambda t: look([-52+v4*t+2.2*t,-30+1.2*t,74-1.2*t],[-20+v4*t,-12.5,-4],48)),
 # 8 해 쪽으로 멀어진다
 'c8':dict(C,yaw=1.955,T=10.6,planes={n:(lambda n: (lambda t,g=S4(n): dict(g(t),pos=[g(t)['pos'][0]+8*t+3.0*t*t,g(t)['pos'][1],g(t)['pos'][2]+.55*t*t])))(n) for n in R4},cam=lambda t: look([-74+v4*t,-13,-1.5],[20+v4*t,-11,5+1.7*t],42))})
# 6 서울 위를 지난다
SC=dict(FOUR,alt=300,at=0); L0=2300
ALL['c7']=dict(set=SC,base=B0,alt=330,yaw=A,T=8.0,js=JS,planes={n:(lambda n:(lambda t,g=S4(n): dict(g(t),pos=[L0+g(t)['pos'][0],g(t)['pos'][1]-40,g(t)['pos'][2]])))(n) for n in R4},pre=cm(lambda t: dict(pos=[0,0,-60],hide=True)),cam=lambda t: look([L0+v4*t-96+1.6*t,-40-41+1.4*t,25-.7*t],[L0+v4*t+18,-40-10,-7],47))
if __name__=='__main__':
    w,h=int(os.environ.get('W','960')),int(os.environ.get('HH','540')); run(list(ALL) if sys.argv[1]=='all' else sys.argv[1].split(','),ALL,w,h,[float(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else None)
