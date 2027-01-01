"""한 녹음의 소리 덩어리와 글자 시각. seg.py 파일…"""
import sys,numpy as np; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear']
import ear,chop
from scipy.signal import resample_poly
def blocks(x,r=24000,gap=.16,th=-30):
    n=int(r*.01); e=20*np.log10(np.sqrt((x[:len(x)//n*n].reshape(-1,n)**2).mean(1)+1e-12)); top=np.percentile(e,97); on=e>top+th; i=np.where(on)[0]; B=[]; 
    for j in i:
        if B and j-B[-1][1]<=gap*100: B[-1][1]=j
        else: B.append([j,j])
    return [(round(a*.01,2),round((b+1)*.01,2),round(float(e[a:b+1].max()-top),0),round(float(np.percentile(e[a:b+1],90)),0)) for a,b in B if b-a>=4]
if __name__=='__main__':
    for p in sys.argv[1:]:
        x=ear.load('/home/claude/work/vox/voice/duet/'+p+'.flac',24000); print(p,round(len(x)/24000,2),'초'); T=chop.times(resample_poly(x,2,3).astype('f4')); print('   덩어리',' '.join(f'{a}~{b}({c:.0f},{d:.0f})' for a,b,c,d in blocks(x))); print('   글자',' '.join(f'{c}{t:.1f}' for c,t in T))
