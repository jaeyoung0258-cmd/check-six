"""장마다 다른 화면 전환에 쓸 장면. 기록이 그대로 하늘이 되도록, 앞의 기록과 뒤의 조종이 한 카메라로 이어진다"""
import sys,math; sys.path.insert(0,'/home/claude/tobe'); sys.path.insert(0,'/home/claude/reel')
import stage; stage.SITE='/home/claude/src/lb'
import film
from film import *
from scenes import B1,B3,SUNG,TONG,NIGHT,TU,WAIT
from rc import OLD
film.OUT='/home/claude/reel/'
# 새 작품에서는 옛 임무표를 읽지 않으므로 여기서만 불러온다
import os as _o; film.LIB="async()=>{ const L=f=>new Promise((r,x)=>{ const s=document.createElement('script'); s.src=f; s.onload=r; s.onerror=x; document.body.append(s); }); try{ DUTIES; }catch(e){ await L('missions.js'); DUTIES.tongyeong.duty.targets.forEach((q,i)=>{ q.s+=ROAD; }); await L('station.js').catch(()=>0); await L('shadow.js').catch(()=>0); } if(typeof kindsOf==='undefined') window.kindsOf=d=>[...new Set([d.foe,...Object.values(d.duty.foes||{}).map(F=>F.type).filter(Boolean)])]; return ("+film.LIB+")(); }"; film.LIB=film.LIB.replace("ROAD",_o.environ.get("ROAD","0"))
def path(x0,V,z0,VZ,ROL,T=5.2,dt=1/480,y=-9.0):
    """오르내리는 빠르기를 정해 주면 그대로 이어지는 길"""
    Z=[z0]
    for i in range(int(T/dt)+4): Z.append(Z[-1]+key(VZ,i*dt)*dt)
    def f(t): vz=key(VZ,t); d=norm([V,0,vz]); r=key(ROL,t); return dict(pos=[x0+V*t,y,Z[int(round(t/dt))]],f=d,u=up_l(d,r),V=V,n=1,w=(key(ROL,t+.02)-key(ROL,t-.02))/.04,thr=1)
    return f
me_g=path(-372,122,152,[[0,-45],[1.75,-45],[2.9,16],[5,9]],[[0,.03],[1.2,-.02],[2.4,0],[3.2,-.10],[5,-.04]])
def gun(t):
    q=me_g(t); f,u,p=q['f'],q['u'],q['pos']; k=key([[0,0],[2.35,0],[3.75,1]],t); o=key([[0,9],[2.35,9],[3.75,-15.5]],t); h=.2+3.9*k+2.6*math.sin(math.pi*k); a=add(add(p,mul(f,o)),mul(u,h)); g=norm(add(f,[0,0,-.09*k])); return dict(at=a,to=add(a,mul(g,100)),fov=key([[0,17],[1.9,20],[3.5,46]],t),rol=(-key([[0,.03],[1.2,-.02],[2.4,0],[3.2,-.10],[5,-.04]],t))*0)
SPOT=lambda x,y=0,z=2.2: (lambda t: dict(pos=[x,y,z],f=[1,0,0],u=[0,0,1],V=0,n=1,w=0))
G={'me':me_g,'x1':SPOT(39,-8),'x2':SPOT(74,-14)}
def rec(t):
    """정찰 사진처럼 똑바로 내려다보다가, 내려앉으며 내 비행기 뒤에 붙는다"""
    k=key([[0,0],[1.5,0],[4.0,1]],t); u=R5(t)['pos']; a0=[-30,0,560]; a1=[u[0]-16,-4.4,u[2]+8.4]; a=add(mul(a0,1-k),mul(a1,k)); a[2]+=math.sin(k*math.pi)*30; to0=[-30+.5,0,0]; to1=[0,3,6]; f0=[.02,0,-1]; f1=norm(sub(to1,a1)); f=norm(add(mul(f0,1-k),mul(f1,k))); return look(a,add(a,mul(f,100)),key([[0,34],[1.5,34],[4.0,46]],t))
R5=track(-190-122*4.0,122,0,[[0,170],[4.4,82]],[[0,.10],[2.4,-.05],[4.4,.03]],thr=1)
def tuc(t): k=key([[0,0],[1.75,0],[3.3,1]],t); return look([-44+205*t,-27+1.0*math.sin(t*1.1),2.6+.4*math.sin(t*1.7)],[-8+205*t,-1.6-4.4*k,3.0-2.6*k],19+23*k,.012*math.sin(t*1.3))
T10={'ward':drift([0,0,0],205,sway=(0,.3,.4,.01),T=5),'me':drift([-23,-19,-3],205,rol=.05,sway=(0,.5,.4,.03),T=4)}
def fl(t): return look([-347+88*t,-35,184],[0+20*t,-2,280-60*key([[0,0],[2.6,1]],t)],60)
T12={'me':drift([-330,-27,188],88,rol=-.18,sway=(0,.4,.3,.03),T=5)}
def hd(t): return look([215*t,0,0],[100+215*t,0,key([[0,.6],[2.2,1.6],[2.6,1.0]],t)],key([[0,13],[2.0,13],[2.6,42],[3.6,44]],t),key([[0,.0],[1.7,.02],[2.5,.02],[3.1,-.5],[3.8,-.85]],t))
HD=dict(me='f15k',foe='mig29',us=1,them=3,hour='noon',alt=5200,at=3,arms=True)
def onc(dx,y,z,tm,rol=0,V=170):
    """마주 오는 비행기. tm 초에 옆을 스친다"""
    return lambda t: dict(pos=[215*tm-V*(t-tm)+dx,key([[0,y*.35],[tm-.7,y*.5],[tm,y]],t),key([[0,z*.4],[tm,z]],t)],f=[-1,0,0.0],u=up_l([-1,0,0.0],key(rol,t)),V=V,n=1,w=0,thr=1)
T14={'foe':onc(0,2.7,1.5,2.5,[[0,0],[1.9,0],[2.45,-1.1]]),'f2':onc(110,-13,4.5,2.5,[[0,0],[2.2,0],[2.8,.8]])}
ALL={'gun':dict(set=TONG,ward=1,yaw=0,T=4.8,planes=G,guns=[burst('me',.45,2.2,rate=26,spread=.0035,aim=('x1',[0,0,0]),side=2.0,drop=-.2)],hits=[dict(on='x1',t0=.75,t1=2.1,every=1),dict(on='x2',t0=1.3,t1=2.2,every=2)],blast=[dict(on='x1',t=1.75,big=1.0)],cam=gun,js=OLD),
 'recon':dict(set=SUNG,ward=2,yaw=-.2,T=4.6,planes={'me':R5},cam=rec,js=OLD),
 'tu':dict(set=TU,base=B1,alt=6200,yaw=2.2,T=3.6,planes=T10,cam=tuc),
 'nvg':dict(set=NIGHT,ward=1,yaw=.6,T=3.6,planes=T12,cam=fl,js=WAIT),
 'head':dict(set=HD,base=B3,alt=4200,yaw=.4,T=3.6,planes=T14,cam=hd)}
if __name__=='__main__':
    import os; w,h=int(os.environ.get('W','960')),int(os.environ.get('HH','540')); only=[float(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else None
    film.run(list(ALL) if sys.argv[1]=='all' else sys.argv[1].split(','),ALL,w,h,only)
