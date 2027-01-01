"""견본 2. 새 대사, 급한 연기"""
import sys,json,numpy as np,soundfile as sf
sys.path.insert(0,'/home/claude/work/ear'); sys.path.insert(0,'/home/claude/work/oldvoice')
from demo import load; import post,book,sample
from pack import dress,shout
R=post.R; K='/home/claude/work/keep/f1/'
def curves(C,D):
    G={}
    for k,r in C.items(): G.setdefault(book.LINES[k][0]['role'],[]).append((k,r[0][1]))
    return {w:post.curve([load(D+p) for k,p in L if not book.LINES[k][0]['loud']] or [load(D+p) for k,p in L],24000) for w,L in G.items()}
def src(C,D,k_=1.06):
    V=curves(C,D)
    def f(k):
        y=post.paint(load(D+C[k][0][1]),V[book.LINES[k][0]['role']],24000); h,p=dress(k); hot=book.LINES[k][0]['loud']
        return post.talk(y) if h=='talk' else post.room(y,p) if h=='room' else post.mask(y,p,1.5 if hot else 0,hot=hot,k=k_ if hot else 1) if h=='mask' else post.radio(y,p,1.5 if hot else 0,hot=hot,k=k_ if hot else 1)
    return f
if __name__=='__main__':
    C=json.load(open('/home/claude/work/ear/choose_f1.json'))
    sample.SC=[('b43',.45),('b46',.5),('gap',1.0),('r415',.10),('r416',.14),('r417',.07),('r418',.12),('r419',.16),('r420',.12),('r421',1.0),('gap',.8),('n41',.9)]
    y,ev=sample.build(src(C,K)); sf.write('/home/claude/work/ear/sample_4.wav',y,R); json.dump([(a,d,k) for a,d,k,_ in ev],open('/home/claude/work/ear/sample_4.json','w')); print(round(len(y)/R,1),'초',[(k,round(a,2),round(d,2)) for a,d,k,_ in ev])
