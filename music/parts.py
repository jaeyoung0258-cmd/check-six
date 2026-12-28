"""아리랑을 사람 하나하나의 악보로 나눈다. 활 든 사람 스물두 명, 부는 사람 아홉 명.  python parts.py → parts.json"""
import sys,json,os; sys.path.insert(0,'/home/claude/orch'); H=os.path.dirname(os.path.abspath(__file__))
from beats import T,D,END
m1=[(0,1.5,60),(1.5,.5,62),(2,.5,60),(2.5,.5,62)]; m2=[(0,1.5,65),(1.5,.5,67),(2,.5,65),(2.5,.5,67)]; m3=[(0,1,69),(1,.5,67),(1.5,.5,69),(2,.5,65),(2.5,.5,62)]
m6=[(0,.5,69),(.5,.5,67),(1,.5,65),(1.5,.5,62),(2,.5,60),(2.5,.5,62)]; m7=[(0,1.5,65),(1.5,.5,67),(2,1,65)]; m8=[(0,3,65)]; m9=[(0,1.5,72),(1.5,.5,72),(2,1,72)]; m10=[(0,1,72),(1,1,69),(2,1,67)]
MEL=[m1,m2,m3,m1,m2,m6,m7,m8,m9,m10,m3,m1,m2,m6,m7,m8]
CH={'F':(41,[41,48],[57,60],[65,69,72]),'F/A':(33,[45,53],[60,57],[65,69,72]),'Dm':(38,[45,50],[57,62],[65,69,74]),'C/E':(40,[43,52],[55,60],[64,67,72]),'Bb':(34,[46,53],[58,62],[65,70,74]),'C':(36,[43,48],[55,60],[64,67,72]),
 'C7s':(36,[46,48],[58,60],[65,67,70]),'Bb/F':(41,[46,53],[58,62],[65,70,74]),'Am7':(33,[45,52],[55,60],[64,67,69]),'D7':(38,[45,50],[54,60],[62,66,69]),'D7s':(38,[45,50],[55,60],[62,67,69])}
H1=[[(0,'F')],[(0,'F/A')],[(0,'Dm')],[(0,'C/E')],[(0,'F')],[(0,'Bb'),(1.5,'C')],[(0,'Bb/F'),(1.5,'F')],[(0,'F')],[(0,'F/A')],[(0,'Bb')],[(0,'Dm')],[(0,'Am7'),(1.5,'C')],[(0,'Bb')],[(0,'F/A'),(1.5,'C7s')],[(0,'Dm'),(1.5,'Bb')],[(0,'F'),(1,'D7s'),(2,'D7')]]
H2=[[(0,'F')],[(0,'F/A')],[(0,'Dm')],[(0,'C/E')],[(0,'F')],[(0,'Bb'),(1.5,'C')],[(0,'Bb/F'),(1.5,'F')],[(0,'F'),(2,'C/E')],[(0,'Dm')],[(0,'Bb')],[(0,'F/A'),(2,'Dm')],[(0,'C')],[(0,'F/A'),(1.5,'Bb')],[(0,'F'),(1.5,'C7s')],[(0,'Dm'),(1.5,'Bb')],[(0,'F')]]
k=lambda b: 0 if b<17 else 2
def ch(b):
    L=H1[b-1] if b<17 else H2[b-17]; return [(s,(L[i+1][0] if i+1<len(L) else 3)-s,CH[c]) for i,(s,c) in enumerate(L)]
P={}
def put(n,L): P.setdefault(n,[]).extend(L)
def mel(n,bars,up): [put(n,[(b,s,d,p+up+k(b))]) for b in bars for s,d,p in MEL[(b-1)%16]]
def tone(n,bars,get,up=0): [put(n,[(b,s,d,get(c)+up+k(b))]) for b in bars for s,d,c in ch(b)]
R=lambda a,b: range(a,b+1)
low=lambda p: [(32,0,3,p)]
def under(n,bars,up):
    """가락 아래로 따라가는 화음"""
    for b in bars:
        C=ch(b)
        for s,d,p in MEL[(b-1)%16]:
            c=[x for x in C if x[0]<=s+1e-6][-1][2]; S={q%12 for q in [c[0],*c[1],*c[2],*c[3]]}; h=p-3
            while h%12 not in S: h-=1
            put(n,[(b,s,d,h+up+k(b))])
# 바이올린
mel('solo',R(9,12),0)
mel('vn1',R(13,24),12); tone('vn1',R(25,28),lambda c:c[3][2]); mel('vn1',R(29,31),12); put('vn1',low(79))
tone('vn2',R(9,12),lambda c:c[3][0]); mel('vn2',R(13,20),0); under('vn2',R(21,24),12); tone('vn2',R(25,28),lambda c:c[3][1]); under('vn2',R(29,31),12); put('vn2',low(74))
tone('va1',R(5,16),lambda c:c[2][1]); mel('va1',R(17,20),0); tone('va1',R(21,28),lambda c:c[2][1]); mel('va1',R(29,31),0); put('va1',low(67))
tone('va2',R(5,32),lambda c:c[2][0])
tone('vc1',R(3,8),lambda c:c[1][1])
put('vc1',[(9,0,1.5,57),(9,1.5,1.5,60),(10,0,1.5,62),(10,1.5,1.5,58),(11,0,2,57),(11,2,1,53),(12,0,1.5,55),(12,1.5,1.5,52)])
mel('vc1',R(13,24),-12); tone('vc1',R(25,26),lambda c:c[1][1]); mel('vc1',R(27,31),-12); put('vc1',low(55))
tone('vc2',R(3,32),lambda c:c[1][0]); tone('db',R(5,32),lambda c:c[0])
# 관
mel('fl',R(13,24),12); mel('fl',R(29,31),12); put('fl',low(79))
HC=[(9,0,1.5,57),(9,1.5,1.5,60),(10,0,1.5,62),(10,1.5,1.5,58),(11,0,2,57),(11,2,1,53),(12,0,1.5,55),(12,1.5,1.5,52),(13,0,1.5,53),(13,1.5,1.5,58),(14,0,1.5,57),(14,1.5,1.5,55),(15,0,1.5,57),(15,1.5,1.5,58),(16,0,1,57),(16,1,1,60),(16,2,1,62)]
put('hn1',[h for h in HC if h[0]>=13]); tone('hn1',R(17,24),lambda c:c[2][1]); mel('hn1',R(25,28),0); tone('hn1',R(29,32),lambda c:c[2][1])
tone('hn2',R(13,24),lambda c:c[3][0]); tone('hn2',R(29,32),lambda c:c[3][0])
mel('tp1',R(17,24),0); mel('tp1',R(29,31),0); put('tp1',low(67)); under('tp2',R(21,24),0); under('tp2',R(29,31),0); put('tp2',low(62))
tone('tb1',R(17,24),lambda c:c[2][0]); tone('tb1',R(29,32),lambda c:c[2][0]); tone('tb2',R(17,24),lambda c:c[1][1]); tone('tb2',R(29,32),lambda c:c[1][1]); tone('tu',R(17,24),lambda c:c[0] if c[0]>=33 else c[0]+12); tone('tu',R(29,32),lambda c:c[0])
GM=dict(solo=40,vn1=40,vn2=40,va1=41,va2=41,vc1=42,vc2=42,db=43,fl=73,hn1=60,hn2=60,tp1=56,tp2=56,tb1=57,tb2=57,tu=58); MAN=dict(solo=1,vn1=6,vn2=5,va1=3,va2=2,vc1=3,vc2=2,db=2,fl=1,hn1=2,hn2=1,tp1=1,tp2=1,tb1=1,tb2=1,tu=1)
BREATH={4,8,12,20,24,28}; O=[]
for n,L in P.items():
    L.sort(key=lambda q:(q[0],q[1])); N=[]
    for b,s,d,p in L:
        a=T(b,s); e=a+(D(b,s,d) if b<32 else 4.6)
        # 화음을 받치는 자리에서 같은 음이 이어지면 활을 안 바꾸고 이어서 낸다
        if N and N[-1][2]==p and abs(N[-1][1]-a)<.02 and d>=1.5 and N[-1][3]>=1.5 and e-N[-1][0]<5.6: N[-1][1]=e; continue
        N.append([a,e,p,d,b])
    for q in N:
        if q[4] in BREATH and abs(q[1]-T(q[4]+1))<.03 and n not in('db','vc2','va2'): q[1]-=.14
    O.append(dict(name=n,gm=GM[n],men=MAN[n],notes=[[round(a,4),round(e,4),p] for a,e,p,_,_ in N]))
json.dump(dict(end=END,parts=O),open(H+'/parts.json','w')); print({o['name']:(o['men'],len(o['notes']),min(x[2] for x in o['notes']),max(x[2] for x in o['notes'])) for o in O},'모두',sum(o['men'] for o in O))
