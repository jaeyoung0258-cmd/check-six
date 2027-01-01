# 소리 분류기(YAMNet)가 무엇으로 듣는지 본다. 사람 귀를 대신하지는 못하고, 전자음으로 들리는지 거르는 데만 쓴다
import sys, csv, numpy as np, soundfile as sf
from scipy.signal import resample_poly
from ai_edge_litert.interpreter import Interpreter
I=Interpreter('/tmp/w/yam/yamnet.tflite'); I.allocate_tensors(); i0=I.get_input_details()[0]['index']; o0=I.get_output_details()[0]['index']
NM=[r[2] for r in list(csv.reader(open('/tmp/w/yam/map.csv')))[1:]]
def hear(y,r):
    y=y if y.ndim==1 else y.mean(1); y=resample_poly(y,16000,r); y=y/np.abs(y).max()*.7; P=[]
    for a in range(0,max(1,len(y)-15600+1),7800): 
        x=y[a:a+15600].astype('f4'); x=np.pad(x,(0,15600-len(x))); I.set_tensor(i0,x[None] if len(I.get_input_details()[0]['shape'])==2 else x); I.invoke(); P.append(I.get_tensor(o0)[0].copy())
    return np.array(P)
if __name__=='__main__':
    for f in sys.argv[1:]:
        y,r=sf.read(f); P=hear(y,r); m=P.mean(0); t=np.argsort(-m)[:8]; print(f.split('/')[-1],'|',', '.join(f'{NM[k]} {m[k]:.2f}' for k in t),'| 콧노래',round(float(m[NM.index('Humming')]),3),'최고',round(float(P[:,NM.index('Humming')].max()),2))
