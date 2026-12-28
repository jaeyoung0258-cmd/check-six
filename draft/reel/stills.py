"""자료화면 자리마다 쓸 정지 그림. 게임 화면을 그 시대 필름처럼"""
import sys; sys.path.insert(0,'/home/claude/tobe')
import stage; stage.SITE='/home/claude/src/lb'
import film
from film import *
from rc import OLD
film.OUT='/home/claude/reel/'
HIDE=OLD.replace('airU.uOld.value=1','airU.uOld.value=0'); D51=dict(me='p51',foe='yak9p',us=3,them=1,hour='dusk',alt=700,at=1); PH=dict(me='f4e',foe='mig21',us=3,them=1,hour='noon',alt=1500,at=1,arms=False); PL=dict(PH,hour='dusk')
ALL={
 'q2':dict(set=D51,js=OLD,base=[-3000,-9000],alt=420,yaw=.40,T=1.0,planes={'me':drift([0,0,0],120,rol=.05),'m2':drift([-13,14,2],120,rol=.06),'m3':drift([-12,-13.5,2.6],120,rol=.03)},cam=lambda t: look([-78+120*t,-3,-2.0],[60+120*t,0,5],24)),
 'q3':dict(set=PH,js=HIDE,base=[-5200,5200],alt=1500,yaw=.7,T=1.0,planes={'me':drift([0,0,0],190,rol=-.10,thr=.7),'m2':drift([-14,-13,1.5],190,rol=-.11,thr=.7),'m3':drift([-28,-26,3],190,rol=-.09,thr=.7)},cam=lambda t: look([95+190*t,-70,-15],[-2+190*t,-18.4,1.6],18.5)),
 'q6':dict(set=PL,js=HIDE,base=[-5200,5200],alt=1300,yaw=2.1,T=1.0,planes={'me':drift([0,0,0],190,rol=.10,thr=.7),'m2':drift([-3,24,1.5],190,rol=.08,thr=.7)},cam=lambda t: look([-70+190*t,-42,12],[6+190*t,15.2,1.5],20.5))}
if __name__=='__main__': film.run(list(ALL),ALL,960,540,[.6])
