"""대사마다 바라는 세기. fight 장면이면 고함, 낮은 말이면 quiet"""
import sys,re; sys.path.insert(0,'/home/claude/work/oldvoice'); import book
QU=re.compile('낮|조용|나직|혼잣말|속삭|숨을 죽|비밀|부드럽|무겁|가라앉|담담|덤덤|평평')
def tone(k):
    s,h=book.LINES[k]
    if s['loud']: return 'shout'
    if k[0]=='n' or k in ('p4','p5','p6') or QU.search(h): return 'quiet'
    return 'plain'
