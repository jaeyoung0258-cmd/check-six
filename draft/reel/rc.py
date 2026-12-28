"""흑백 자료화면 견본. 세 컷: 나란히 나는 세 대, 바다로 내려가는 편대, 조종이 시작되는 뒷모습"""
import sys; sys.path.insert(0,'/home/claude/tobe')
import stage; stage.SITE='/home/claude/src/lb'
import film
from film import *
from scenes import B1,B3
film.OUT='/home/claude/reel/'
S=dict(me='p51',foe='yak9p',us=3,them=1,hour='noon',alt=1150,at=1)
V=124
OLD="()=>{ try{ airU.uOld.value=1; }catch(e){ return String(e); } document.querySelectorAll('body>*:not(canvas)').forEach(e=>{ if(!e.querySelector('canvas')&&e.tagName!=='SCRIPT') e.style.visibility='hidden'; }); return 1; }"
def ra(t): return look([64+V*t,-58+3.2*t,-5.5],[2+V*t,2,2.0],15.5,.02)
A={'me':drift([0,0,0],V,rol=.02,sway=(0,.5,.5,.05),T=4.4),'m2':drift([-15,17,2.6],V,rol=.03,sway=(.8,.7,.7,.06),ph=1.3,T=5.1),'m3':drift([16,-15,3.6],V,rol=.02,sway=(.7,.6,.6,.05),ph=2.6,T=4.7)}
def rb(t): return look([-46+V*.985*t,10,17-1.2*t],[70+V*t,-3-6*t,-2.5-6*t],22.5,-.03)
B={'m3':flown([44,-9,3],[[0,124],[3,150]],[[0,-.05],[.5,-1.05],[1.7,-1.25],[3,-.7]],[[0,1],[.6,1.1],[1.4,1.5],[3,1.7]],3.2),'me':flown([18,3,0],[[0,124],[3,146]],[[0,0],[.95,0],[1.6,-.98],[2.6,-1.18],[3,-.9]],[[0,1],[1.2,1.05],[2.0,1.4],[3,1.6]],3.2),'m2':flown([2,20,2.4],[[0,124],[3,142]],[[0,.04],[1.5,.04],[2.2,-.92],[3,-1.1]],[[0,1],[1.9,1.05],[3,1.5]],3.2)}
def rc(t): return look([-15.5+V*t,1.7,4.1],[60+V*t,1.2,-1.4],key([[0,38],[1.2,38],[3.0,47]],t),0)
C={'me':drift([0,0,0],V,rol=[[0,0],[3.0,0],[4.6,-.16],[6,-.10]],sway=(0,.35,.3,.05),T=4.6),'m2':drift([27,25,3.4],V,rol=[[0,.02],[2.6,.02],[3.2,.34],[3.8,-.30],[4.4,.22],[5.2,0]],sway=(1.2,1.0,.8,.05),ph=.9,T=5.3)}
ALL={'ra':dict(set=S,base=[-3400,-9800],alt=1150,yaw=.55,T=3.4,planes=A,cam=ra,js=OLD),'rb':dict(set=S,base=[-3000,-9000],alt=1150,yaw=.40,T=3.0,planes=B,cam=rb,js=OLD),'rc':dict(set=S,base=[-3400,-9800],alt=900,yaw=.55,T=6.2,planes=C,cam=rc,js=OLD)}
if __name__=='__main__':
    import os; w,h=int(os.environ.get('W','960')),int(os.environ.get('HH','540')); only=[float(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else None
    film.run(list(ALL) if sys.argv[1]=='all' else sys.argv[1].split(','),ALL,w,h,only)
