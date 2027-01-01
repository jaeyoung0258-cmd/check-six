"""폴더(들)의 녹음을 한꺼번에 재서 json 으로 남긴다. meas.py 나올이름 폴더…  이미 잰 건 다시 재지 않는다"""
import sys,os,json,glob,re
sys.path.insert(0,'/home/claude/work/ear'); sys.path.insert(0,'/home/claude/work/oldvoice')
import ear,book,who
O=f'/home/claude/work/ear/{sys.argv[1]}.json'; R=json.load(open(O)) if os.path.exists(O) else {}
F=[f for d in sys.argv[2:] for f in sorted(glob.glob(d+'/*.flac'))]
from concurrent.futures import ProcessPoolExecutor
def one(f):
    k=os.path.basename(f).split('_')[0]
    try: d=ear.measure(f,book.say(k)); d['emb']=[round(float(v),4) for v in who.emb(f)]; return f,d
    except Exception as e: return f,{'err':str(e)[:100]}
if __name__=='__main__':
    todo=[f for f in F if '/'.join(f.split('/')[-2:]) not in R]
    with ProcessPoolExecutor(2) as x:
        for f,d in x.map(one,todo,chunksize=4): R['/'.join(f.split('/')[-2:])]=d
    json.dump(R,open(O,'w'),ensure_ascii=False); print(len(todo),'개 새로 잼, 모두',len(R))
