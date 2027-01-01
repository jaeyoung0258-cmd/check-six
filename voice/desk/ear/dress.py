"""줄마다 어떤 소리로 입힐지. 내가 모는 비행기 안의 말은 mask, 남의 말은 radio"""
import sys; sys.path.insert(0,'/home/claude/work/oldvoice'); import post, book
T=book.T
QUIET=('n65','n66','n70','n71','n72')      # 싸우는 중에 겹쳐 나오는 속말
def kind(k):
    w=T[k][0]
    if k[0]=='n' or k in ('p4','p5','p6'): return 'talk',None
    if k[0]=='b': return 'room','hangar' if k in ('b11','b12','b13','b14','b15','b16') else 'tent' if k[1] in '2' else 'hut'
    m=k[1] if k[0]=='r' else 'g'; plane={'1':'t6','2':'merlin','3':'merlin','4':'merlin','5':'merlin','6':'jet','7':'merlin','8':'jet','g':'merlin'}[m] if k[0]!='p' else 'merlin'
    if k in ('r201','r202','r203','r204','r205','r206','r207','r208'): plane='t6'
    if w=='T': return 'radio','desk'
    me={'6':'S'}.get(m,'W'); return ('mask' if w==me else 'radio'),plane
def dress(k,y):
    a,b=kind(k)
    return post.talk(y) if a=='talk' else post.room(y,b) if a=='room' else post.mask(y,b) if a=='mask' else post.radio(y,b)
