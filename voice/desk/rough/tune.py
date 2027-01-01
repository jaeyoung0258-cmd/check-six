import sys,numpy as np,itertools; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
import warmix as Z,ear; from scipy.signal import resample_poly; from concurrent.futures import ProcessPoolExecutor
T='/home/claude/work/vox/voice/talk/b1.flac'; V='/home/claude/work/vox/voice/duet/'
S=[(T,.23,1.55,'원호 뒤 빨간 코'),(T,3.12,4.55,'더 더 꺾어 안 떨어진다'),(T,7.59,8.79,'간다 그대로 똑바로 가'),(T,10.23,11.6,'나 믿고 가 속도 줄이지 마'),(T,13.71,14.43,'못 비켜 인마'),(T,17.27,18.28,'조종간이 안 먹는다'),(T,19.94,20.74,'덮개가 안 열려'),(V+'x1/2_05_D.flac',0,2.01,'간다 그대로 똑바로 가'),(V+'w1/1_07_D.flac',0,2.08,'나 믿고 가 속도 줄이지 마'),(V+'w1/0_02_D.flac',.03,2.91,'더 더 꺾어 안 떨어진다'),(V+'x2/2_12_D.flac',.03,1.31,'조종간이 안 먹어')]
def one(a):
    sh,fat,un,dp=a; m=[]
    for p,x,y,w in S: z=Z.wire(Z.cut(p,[(x,y,0,1,0)],dp),0,0,.15,sh=sh,fat=fat,under=un); m.append(ear.match(w,ear.hear(resample_poly(z,1,2).astype('f4'))))
    return a,round(float(np.mean(m[:7])),3),round(float(np.mean(m[7:])),3)
if __name__=='__main__':
    G=[(0,.8,-19,1.08),(.5,.8,-19,1.08),(.9,.8,-19,1.08),(.5,.45,-19,1.08),(.5,.8,-15,1.08),(.5,1.2,-22,1.08),(0,1.2,-22,1.0),(.3,1.2,-22,1.04)]
    with ProcessPoolExecutor(2) as x:
        for r in x.map(one,G): print(*r,flush=True)
