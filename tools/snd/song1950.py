# 曲。mk_score.py が読み込む。ニ短調で書いて tr で移す(初めは1音低いハ短調、谷の終わりからニ短調、最後はニ長調)
GAIN.update(dict(vcst=12.5,vast=9,cbst=12,vn1st=12.5,vn2st=12,vn1=15,vn2=13,va=8,vc=9.5,cb=10,vn1m=14,vn2m=12,vam=8,vcm=10,cbm=10,vn1t=12,vn2t=11,vat=8,vct=8,cbt=8,hn=11.5,hnm=12,tb=12,tbm=13,tbs=12,tp=15,tpm=13.5,tps=13,tu=10,tum=11,ch=16,chl=11,timp=14,drum=15,cym=12,bell=9))
WET.update(dict(vcst=.26,vast=.28,cbst=.18,vn1st=.34,vn2st=.34,hn=.50,hnm=.46,tb=.36,tbm=.34,tbs=.32,tp=.42,tpm=.40,tu=.24,tum=.24,ch=.62,chl=.58,timp=.40,drum=.30,cym=.34,bell=.6,cb=.22,cbm=.2,vn1=.42,vn2=.42,va=.38,vc=.34,vn1t=.44,vn2t=.44))
LO.update(dict(cbst=34,cb=34,cbm=34,cbt=34,tu=36,tum=36,drum=26,timp=40,vn1=190,vn2=180,vn1st=200,vn2st=190,vn1t=220,vn2t=200,ch=110,chl=110,cym=260,tp=170,tpm=170,hn=90,hnm=90,va=120,vast=130,vat=130))
SHELF.update(dict(vcst=(2400,4.5),vast=(2600,3.5),cbst=(1500,5),vn1st=(4000,2),vn2st=(4000,2),drum=(1800,8),timp=(1500,3),chl=(2600,6),ch=(2600,6),tb=(1500,4),tbm=(1500,4),tum=(1200,3),hn=(1800,3),hnm=(1800,3),tp=(3000,2),tpm=(3000,2)))
OST={'Dm':'d3 d3 f3 d3 d3 a3 g3 f3','Am/C':'c3 c3 e3 c3 c3 a3 g3 e3','Bb':'a#2 a#2 d3 a#2 a#2 f3 d#3 d3','Gm':'g2 g2 a#2 g2 g2 d3 c3 a#2','Dm/F':'f2 f2 a2 f2 f2 d3 c3 a2','Em7b5':'g2 g2 a#2 g2 g2 e3 d3 a#2','Asus':'a2 a2 d3 a2 a2 e3 d3 e3','A':'a2 a2 c#3 a2 a2 e3 d3 c#3','C':'c3 c3 e3 c3 c3 g3 f3 e3','F':'f2 f2 a2 f2 f2 c3 a#2 a2'}
ROOT={'Dm':'d2','Am/C':'c2','Bb':'a#1','Gm':'g1','Dm/F':'f1','Em7b5':'g1','Asus':'a1','A':'a1','C':'c2','F':'f1'}
TRI={'Dm':('d3','a3','f4'),'Am/C':('c3','a3','e4'),'Bb':('a#2','f3','d4'),'Gm':('g2','a#3','d4'),'Dm/F':('f3','a3','d4'),'Em7b5':('g2','a#3','e4'),'Asus':('a2','a3','d4'),'A':('a2','a3','c#4'),'C':('c3','g3','e4'),'F':('f2','a3','c4')}
LOWB={'Dm':('d3','a3','d4'),'Am/C':('c3','e3','a3'),'Bb':('a#2','f3','a#3'),'Gm':('g2','d3','a#3'),'Dm/F':('f2','d3','a3'),'Em7b5':('g2','e3','a#3'),'Asus':('a2','e3','d4'),'A':('a2','e3','c#4'),'C':('c3','g3','c4'),'F':('f2','c3','a3')}
ARP={'Dm':'a4 d5 f5 d5 a5 f5 d5 f5','Am/C':'a4 c5 e5 c5 a5 e5 c5 e5','Bb':'a#4 d5 f5 d5 a#5 f5 d5 f5','Gm':'g4 a#4 d5 a#4 g5 d5 a#4 d5','Dm/F':'a4 d5 f5 d5 a5 f5 d5 f5','Em7b5':'g4 a#4 e5 a#4 g5 e5 a#4 e5','Asus':'a4 d5 e5 d5 a5 e5 d5 e5','A':'a4 c#5 e5 c#5 a5 e5 c#5 e5'}
PROG=['Dm','Am/C','Bb','Gm','Dm/F','Em7b5','Asus','A']
THEME=['a3:1 d4:1.5 e4:.5 f4:1','a4:3 g4:.5 f4:.5','f4:1 e4:1 d4:1 f4:1','a#4:3 a4:.5 g4:.5','a4:2 f4:1 a4:1','g4:1.5 f4:.5 e4:2','d4:1 e4:1 g4:1 f4:1','e4:4']
ALTO=['f4:4','e5:4','a#4:4','d5:2 g5:2','d5:4','a#4:2 a#4:2','a4:4','a4:2 c#5:2']      # アルト(女声の低い方。1オクターブ上の主題の下)
def ost(S,b,ch,tr,v=1.,viola=True,bass=True):
    for i,p in enumerate(OST[ch].split()):
        ac=i in (0,3,6); S.note('vcst',b*4+i*.5,.45,m(p)+tr,(118 if ac else 88)*v,.005)
        if viola: S.note('vast',b*4+i*.5,.45,m(p)+12+tr,(104 if ac else 76)*v,.007)
        if bass and ac: S.note('cbst',b*4+i*.5,.9,m(ROOT[ch])+tr+(12 if m(ROOT[ch])+tr<28 else 0),116*v,.005)
def arp(S,b,ch,tr,v=78,k='vn2st'):
    for i,p in enumerate((ARP[ch].split())*2): S.note(k if i%2 else ('vn1st' if k=='vn2st' else k),b*4+i*.25,.22,m(p)+tr,v+(14 if i%4==0 else 0),.006)
def pad(S,k,b,d,ps,tr,v): 
    for p in ps: S.note(k,b*4,d,m(p)+tr,v,.012)
def stab(S,b,ch,tr,at=(0,1.5,3),d=.5,v=116,tp=False):
    for t in at:
        for p in LOWB[ch]: S.note('tbs' if d<.7 else 'tbm',b*4+t,d,m(p)+tr,v)
        S.note('tum',b*4+t,d,m(ROOT[ch])+12+tr,v)
        if tp:
            for p in TRI[ch][1:]: S.note('tps',b*4+t,d,m(p)+12+tr,v-8)
def timp(S,b,ch,tr,at=(0,1.5,3),v=112):
    r=m(ROOT[ch])+12+tr
    while r>50: r-=12
    for t in at: S.note('timp',b*4+t,.8,r,v)
def crash(S,b,v=118,at=0): S.note('cym',b*4+at,4,'g3',v,.002)
BIG='9..4..8..3..7.5.'; BIG2='9.35.38..46.8353'; SN1='..2...2...2...2.'; SN2='2.2282.22.2282.2'; SN3='32248224322482.4'
def both(S,b,big=BIG,sn=None,v=112,sv=84): drums(S,b,big,v); (drums(S,b,sn,sv,'c#3') if sn else None)

SONG={}
# 1. 入りの4小節
S=Song(4); tr=-2; S.fx+=[(boom(0,70,31,1.5,.35,1),.85,.25),(rise(BAR*2.2,BAR*4),.55,.5),(boom(BAR*2,66,34,.9,.3,4),.5,.2)]
pad(S,'tbm',0,5,('d2','a2','d3'),tr,122); pad(S,'tum',0,5,('d2',),tr,120); pad(S,'cbm',0,7,('d2',),tr,112); pad(S,'vct',0,16,('d3','a3'),tr,96); pad(S,'vn1t',0,16,('a5',),tr,92); pad(S,'vn2t',0,16,('d5',),tr,92); pad(S,'vat',0,16,('d4',),tr,90)
S.auto={'vn1t':[(0,.10),(8,.35),(15.8,1.3),(16,0)],'vn2t':[(0,.10),(8,.35),(15.8,1.3),(16,0)],'vat':[(0,.12),(8,.4),(15.8,1.2),(16,0)],'vct':[(0,.35),(8,.5),(15.8,1.1),(16,0)]}
crash(S,0,96); drums(S,2,'9.....7.....7...',116); drums(S,3,'9..6..8.57688999',118); drums(S,3,'........24567899',96,'c#3')
for i in range(24): S.note('timp',10+i*.25,.3,m('d2')+tr,34+i*3.4,.004)
S.line('hn',2,'a3:1 d4:1.5 e4:.5 f4:1',98,1.02,tr); S.line('hn',3,'a4:3.6',lambda t:112,1,tr); S.line('tpm',3,'r:2 a4:1 a4:.5 a4:.5',108,.9,tr)
SONG['in']=S
# 2. 雲の上。8小節を2度、2度目にホルンが主題の頭を吹く
S=Song(16); crash(S,0); crash(S,8)
for b in range(16):
    ch=PROG[b%8]; two=b>=8; ost(S,b,ch,tr,1. if two else .94); both(S,b,BIG2 if two else BIG,SN2 if two else SN1,114,80 if two else 66)
    if not two:
        if b%2==0: stab(S,b,ch,tr,(0,1.5,3),.45,110)
        else: pad(S,'tb',b,3.6,LOWB[ch],tr,88)
    else: stab(S,b,ch,tr,(0,1.5,3) if b%2==0 else (0,1.5,2.5,3,3.5),.42,114,b>=12); timp(S,b,ch,tr); arp(S,b,ch,tr,64)
for b in (4,5,6,7): pad(S,'vn1t',b,4,(TRI[PROG[b]][2],),tr+12,88+b*3)
S.line('vn1m',3,'r:2 '+' '.join(f'{p}:.25' for p in 'g4 a4 a#4 c5 d5 e5 f5 g5'.split()),100,.9,tr); S.line('vn1m',7,'r:2 '+' '.join(f'{p}:.25' for p in 'a4 b4 c#5 d5 e5 f5 g5 a5'.split()),112,.9,tr)
for k,v in (('hn',112),('hnm',92)): S.line(k,8,THEME[0],v,1.02,tr); S.line(k,9,'a4:3.8',v,1,tr); S.line(k,12,THEME[4],v,1.02,tr); S.line(k,13,THEME[5],v,1.02,tr); S.line(k,14,'d4:1 e4:1 g4:1 f4:1',v+4,1.02,tr); S.line(k,15,'e4:2 a4:1.9',v+8,1,tr)
S.line('vn1',10,'r:1 f5:1 g5:1 a5:1 a#5:3 a5:.5 g5:.5',104,1.03,tr); S.line('vn2',10,'r:1 d5:1 e5:1 f5:1 g5:3 f5:.5 d5:.5',100,1.03,tr); S.line('vn1',14,'d5:1 e5:1 g5:1 f5:1 e5:2 a5:2',110,1.03,tr); S.line('tpm',15,'r:2 e5:.5 e5:.5 a5:1',112,.92,tr)
drums(S,15,'9..5..8.56788999',118); drums(S,15,'2.2282.245678999',92,'c#3'); drums(S,7,'9..5..8..5678899',112); S.note('cym',14*4,8,'e3',92)
SONG['one']=S
# 3. 雲の中へ。駆け下りる弦と、ふくらむ音
S=Song(4); S.fx+=[(rise(0,BAR*4,8000,5),.75,.6),(boom(0,60,28,1.6,.2,6),.6,.3)]
run='a5 g5 f5 e5 d5 c5 a#4 a4 g5 f5 e5 d5 c5 a#4 a4 g4 f5 e5 d5 c5 a#4 a4 g4 f4 e5 d5 c5 a#4 a4 g4 f4 e4'.split()
for i,p in enumerate(run): S.note('vn1st',i*.25,.22,m(p)+tr,104-i*.6,.005); S.note('vn2st',i*.25,.22,m(p)-5+tr,92-i*.6,.006); S.note('vast',i*.25,.22,m(p)-12+tr,96,.006)
pad(S,'tb',0,8,('a2','e3','g3'),tr,96); pad(S,'tb',2,8,('a2','e3','a3','c#4'),tr,110); pad(S,'tu',0,16,('a2',),tr,96); pad(S,'cbt',0,16,('a1',),tr,104); pad(S,'vct',0,16,('a2','e3'),tr,100); pad(S,'chl',1,12,('a2','e3','a3'),tr,96); pad(S,'chl',2,8,('g4','c#5'),tr,92); pad(S,'vn1t',2,8,('a5',),tr,100); pad(S,'vn2t',2,8,('c#5','e5'),tr,96)
S.auto={'chl':[(0,.2),(6,.45),(14,1.15),(16,1.3)],'vn1t':[(8,.3),(15,1.2),(16,1.2)],'vn2t':[(8,.3),(15,1.2),(16,1.2)],'tb':[(0,.55),(8,.7),(15,1.25),(16,1.25)]}
for b,p in enumerate(('9.....6.....6...','9.....7...6.6...','9...7...7.7.7.7.','8.6.7.6.78788999')): drums(S,b,p,110)
for i in range(32): S.note('drum',8+i*.25,.2,'c#3',38+i*2.4,.004); S.note('timp',8+i*.25,.3,m('a2')+tr-0,40+i*2.2,.004)
SONG['dive']=S
# 4. 谷。男声とホルン、次は女声も、最後の8小節は1音上がる
S=Song(24)
S.fx+=[(boom(0,72,30,1.7,.4,7),.9,.25),(boom(BAR*8,72,30,1.5,.35,8),.75,.25),(boom(BAR*16,76,32,1.7,.4,9),.95,.25),(rise(BAR*14.5,BAR*16),.5,.5),(rise(BAR*7,BAR*8),.35,.5)]
for b in range(24):
    g=b//8; t_=-2 if g<2 else 0; ch=PROG[b%8]; ost(S,b,ch,t_,.98 if g==0 else 1.03); both(S,b,BIG2,SN2 if g==0 else SN3,116+g*3,78+g*7); timp(S,b,ch,t_,(0,1.5,3),108+g*5); arp(S,b,ch,t_,58+g*9)
    stab(S,b,ch,t_,(0,1.5,3) if g==0 else (0,1.5,2.5,3),.42,106+g*5,g==2)
    pad(S,'tb',b,3.9,LOWB[ch],t_,84+g*8); pad(S,'chl' if g else 'ch',b,4.05,TRI[ch],t_,90+g*8) if g else None; pad(S,'cb',b,4,(m(ROOT[ch])+(12 if m(ROOT[ch])+t_<28 else 0),),t_,96)
    pad(S,'va',b,4.05,(TRI[ch][1],TRI[ch][2]),t_,84+g*6)
for g in range(3):
    t_=-2 if g<2 else 0
    for i,x in enumerate(THEME):
        b=g*8+i; S.line('hn',b,x,112+g*3,1.03,t_); S.line('hnm',b,x,92+g*6,1.0,t_)
        if g==0: S.line('chl',b,x,116,1.05,t_-12,.012); S.line('ch',b,x,116,1.05,t_-12,.012); S.line('vcm',b,x,100,1.02,t_)
        else: S.line('chl',b,x,116+g*3,1.05,t_+12,.012); S.line('ch',b,x,118,1.05,t_+12,.012); S.line('chl',b,ALTO[i],100+g*4,1.04,t_,.012); S.line('vn1',b,x,112+g*4,1.03,t_+12); S.line('vn2',b,x,104+g*4,1.03,t_); (S.line('tpm',b,x,108,1.0,t_+(12 if i not in (3,) else 0)) if g==2 or i in (4,5,6,7) else None)
    crash(S,g*8,122); (crash(S,g*8+4,104) if g else None)
S.line('vn1m',7,'r:2 '+' '.join(f'{p}:.25' for p in 'a4 b4 c#5 d5 e5 f5 g5 a5'.split()),112,.9,-2); S.line('tpm',7,'r:2 e5:.5 e5:.5 a5:1',112,.92,-2)
for i,p in enumerate('g4 a4 b4 c5 d5 e5 f#5 g5'.split()): S.note('vn1m',15*4+2+i*.25,.24,m(p),116); S.note('vn2m',15*4+2+i*.25,.24,m(p)-12,108)
for b in (7,15,23): drums(S,b,'9..5..8.67889999',120); drums(S,b,'2.2282.256788999',100,'c#3')
SONG['gorge']=S
# 5. 峠を越えて雲の上へ。1小節ごとに上がる
S=Song(4); S.fx+=[(rise(0,BAR*4,9500,11),.8,.6)]; up=[('Bb','d5','a#5'),('C','e5','c5'),('Dm/F','f5','a5'),('A','e5','a5')]
for b,(ch,a,c) in enumerate(up):
    ost(S,b,ch if ch in OST else 'Dm',0,1.05); pad(S,'chl',b,4.05,TRI[ch],0,112+b*4); pad(S,'chl',b,4.05,(a,c),0,116+b*3); pad(S,'ch',b,4.05,(a,c),0,118); pad(S,'tb',b,4,LOWB[ch],0,104+b*5); pad(S,'tu',b,4,(m(ROOT[ch])+12,),0,108); pad(S,'hn',b,4,(a if m(a)<74 else m(a)-12,),0,116); drums(S,b,('9..5..8..5..7.5.','9..5..8..6..7.7.','9.6.7.6.8.7.8.7.','8787878899999999')[b],120)
    pad(S,'vn2t',b,4,(m(a)+12,),0,108)
sc='d4 e4 f4 g4 a4 a#4 c5 d5 e4 f4 g4 a4 a#4 c5 d5 e5 f4 g4 a4 a#4 c5 d5 e5 f5 g4 a4 a#4 c5 d5 e5 f5 g5 a4 a#4 c5 d5 e5 f5 g5 a5 a#4 c5 d5 e5 f5 g5 a5 a#5 a4 b4 c#5 d5 e5 f5 g5 a5 b4 c#5 d5 e5 f5 g5 a5 b5'.split()
for i,p in enumerate(sc): S.note('vn1m' if i%2 else 'vn1st',i*.25,.24,m(p),92+i*.45,.004); S.note('vast',i*.25,.24,m(p)-12,92+i*.3,.005)
for i in range(64): S.note('drum',i*.25,.2,'c#3',40+i*1.35,.004); (S.note('timp',i*.25,.3,'a2',36+i*1.4,.004) if i>=16 else None)
S.line('tpm',2,'a4:1 d5:1 e5:1 f5:1 a5:3.9',112,.98); crash(S,0,112); S.note('cym',8,8,'e3',110); S.auto={'chl':[(0,.8),(15.5,1.25),(16,1.25)],'vn2t':[(0,.5),(16,1.3)]}
SONG['rise']=S
# 6. 正面の勝負。息を止めたような高い合唱と、心臓の音だけ
S=Song(4)
for b in range(4): S.fx+=[(boom(b*BAR,58,36,.42,.10,20+b),.62,.12),(boom(b*BAR+B*.62,54,34,.38,.07,30+b),.42,.12),(boom(b*BAR+2*B,58,36,.42,.10,40+b),.55,.12),(boom(b*BAR+2.62*B,54,34,.38,.07,50+b),.38,.12)]
pad(S,'cbt',0,16.2,('d2',),0,84); pad(S,'vct',0,16.2,('a2',),0,80); pad(S,'vn1t',0,16.2,('a5',),0,82); pad(S,'vn2t',0,16.2,('d5',),0,76); pad(S,'chl',0,16.3,('a4','a5'),0,84); pad(S,'chl',0,16.3,('d3','a3'),0,72)
for i in range(32): S.note('vast',i*.5,.3,'d4' if i%4 else 'a4',58 if i%4 else 74,.004)
S.auto={'chl':[(0,.75),(8,1.0),(12,.95),(16,.75)],'vn1t':[(0,.8),(8,1.0),(16,.8)]}
SONG['joust']=S
# 7. 爆発
S=Song(2); S.tail=4.5; S.fx+=[(boom(0,96,24,2.6,1.0,60),1.35,.5),(boom(.02,140,40,.7,1.2,61),.8,.5),(rise(1.35,3.35,9000,62),.6,.7)]
pad(S,'tbm',0,1.2,('d2','a2','d3'),0,126); pad(S,'tum',0,1.4,('d2',),0,126); pad(S,'chl',0,1.1,('d3','a3','d4','a4','d5','a5'),0,122); pad(S,'hnm',0,1.1,('d4','a4'),0,122); pad(S,'cbm',0,2,('d2',),0,122); crash(S,0,127); S.note('cym',0,6,'g3',127); S.note('cym',0,6,'a3',120)
for k,v in (('c3',127),): [S.note('drum',t,1,k,v,.001) for t in (0,.02,.05)]
S.note('timp',0,2,'d2',126,.001); pad(S,'chl',.9,5.2,('a3','e4','a4','e5'),0,92); S.auto={'chl':[(0,1.1),(3.3,1),(3.6,.12),(8.4,1.1),(9,0),(20,0)]}
SONG['kill']=S
# 8. 抜けた後。同じ主題、長調
Bf=.60; S=Song(12,Bf,6.5); PM=['D','A/C#','Bm','G','D/F#','Em7','Asus','A','D','G/D','D','D']
THM=['a3:1 d4:1.5 e4:.5 f#4:1','a4:3 g4:.5 f#4:.5','f#4:1 e4:1 d4:1 f#4:1','b4:3 a4:.5 g4:.5','a4:2 f#4:1 a4:1','g4:1.5 f#4:.5 e4:2','d4:1 e4:1 g4:1 f#4:1','e4:2 a4:2']
RM=dict(zip(['D','A/C#','Bm','G','D/F#','Em7','Asus','A','G/D'],['d2','c#2','b1','g1','f#1','e2','a1','a1','d2'])); VM={'D':('d3','a3','d4'),'A/C#':('c#3','a3','e4'),'Bm':('b2','f#3','d4'),'G':('g2','d3','b3'),'D/F#':('f#3','a3','d4'),'Em7':('e3','g3','d4'),'Asus':('a2','e3','d4'),'A':('a2','e3','c#4'),'G/D':('d3','g3','b3')}
AL=['f#4:4','e5:4','d5:4','d5:2 g5:2','d5:4','b4:4','a4:4','a4:2 c#5:2']; AM={'D':'d3 a3 d4 f#4 a4 f#4 d4 a3','A/C#':'c#3 a3 c#4 e4 a4 e4 c#4 a3','Bm':'b2 f#3 b3 d4 f#4 d4 b3 f#3','G':'g2 d3 g3 b3 d4 b3 g3 d3','D/F#':'f#2 d3 f#3 a3 d4 a3 f#3 d3','Em7':'e3 b3 e4 g4 b4 g4 e4 b3','Asus':'a2 e3 a3 d4 e4 d4 a3 e3','A':'a2 e3 a3 c#4 e4 c#4 a3 e3','G/D':'d3 g3 b3 d4 g4 d4 b3 g3'}
S.fx+=[(boom(0,80,30,2.0,.5,70),.95,.3),(boom(Bf*16,76,30,1.6,.35,71),.7,.3),(boom(Bf*32,80,29,2.2,.5,72),.95,.3),(rise(Bf*29,Bf*32,8500,73),.45,.6)]
for b,ch in enumerate(PM):
    v=112 if b<8 else 118-(b-8)*7; hold=b==11; r=m(RM[ch]); r=r+12 if r<28 else r
    if b<10: 
        for i,p in enumerate(AM[ch].split()): S.note('vcm' if i%2==0 else 'vam',b*4+i*.5,.56,m(p),86+(12 if i%4==0 else 0)-max(0,b-8)*10); S.note('vn2st',b*4+i*.5,.5,m(p)+12,62-max(0,b-8)*8); S.note('vn2st',b*4+i*.5+.25,.4,m(AM[ch].split()[(i+2)%8])+12,52-max(0,b-8)*8)
    if b<10: L=4.05; [pad(S,k,b,L,q,0,w) for k,q,w in (('tb',VM[ch],v-10),('tu',(r+12 if r<36 else r,),v-8),('cb',(r,),v-4),('chl',VM[ch],v-6),('va',VM[ch][1:],v-16))]
for i,x in enumerate(THM):
    S.line('chl',i,x,120,1.05,12,.014); S.line('ch',i,x,120,1.05,12,.014); S.line('chl',i,AL[i],108,1.04,0,.014); S.line('hn',i,x,118,1.03); S.line('hnm',i,x,104,1.0); S.line('vn1',i,x,120,1.03,12); S.line('vn1m',i,x,96,1.0,12); S.line('vn2',i,x,112,1.03); S.line('tp',i,x,112 if i>=4 else 96,1.02,12 if i!=3 else 0); (S.line('tpm',i,x,100,1.0,12 if i!=3 else 0) if i>=4 else None)
for k,q,w in (('chl',('f#4','a4','d5','f#5'),118),('ch',('a4','d5','f#5','a5'),114),('hn',('d4','a4'),116),('tp',('d5','a5'),112),('vn1',('d6','a5'),116),('vn2',('f#5','d5'),112)): pad(S,k,8,4.1,q,0,w)
for k,q,w in (('chl',('g4','b4','d5','g5'),108),('ch',('b4','d5','g5'),104),('hn',('d4','b4'),104),('vn1',('d6','b5'),106),('vn2',('g5','d5'),102)): pad(S,k,9,4.1,q,0,w)
for k,q,w in (('chl',('d3','a3','f#4','a4','d5','f#5'),106),('ch',('a4','d5','f#5'),102),('hn',('d4','a4'),96),('tb',('d3','a3','d4'),92),('tu',('d2',),92),('cb',('d2',),98),('vc',('d3','a3'),96),('va',('f#4','d4'),94),('vn1',('d6','a5'),100),('vn2',('f#5','d5'),96)): pad(S,k,10,9.5,q,0,w)
for b in range(8): drums(S,b,('9.....5.8...4...','9.....5.8...5.6.')[b%2],116); timp(S,b,'Dm',0,(0,),0) if False else S.note('timp',b*4,1.6,(m(RM[PM[b]])-1)%12+37,116); (S.note('timp',b*4+3,.5,(m(RM[PM[b]])-1)%12+37,92),S.note('timp',b*4+3.5,.5,(m(RM[PM[b]])-1)%12+37,100))
drums(S,3,'9.....5.8..5.788',118); drums(S,7,'9...6...8.6.8899',120); drums(S,7,'........24567899',92,'c#3'); drums(S,8,'9...............',124); drums(S,10,'7...............',110)
for i in range(32): S.note('timp',32+i*.25,.4,'d3',96-i*1.6,.004)
for b,v in ((0,124),(4,112),(8,124)): crash(S,b,v)
for b,p in ((0,'d5'),(2,'b4'),(4,'d5'),(6,'e5'),(8,'d5'),(8.5,'a4'),(9,'g4'),(10,'d5')): S.note('bell',b*4,3,p,104)
S.auto={k:[(0,1),(40,1),(46,.75),(50,.25),(56,0),(80,0)] for k in ('chl','ch','hn','tb','tu','cb','vc','va','vn1','vn2')}
SONG['out']=S
R={}
for k,S in SONG.items(): R[k]=mix(S,k,{})
