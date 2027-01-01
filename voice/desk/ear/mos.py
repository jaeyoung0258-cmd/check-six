"""합성 음성의 자연스러움을 재는 두 자. UTMOS22, SCOREQ(합성 음성용)"""
import numpy as np, onnxruntime as ort, subprocess
o=ort.SessionOptions(); o.intra_op_num_threads=2; D='/home/claude/work/mos/'
U=ort.InferenceSession(D+'utmos22.onnx',o,providers=['CPUExecutionProvider']); Q=ort.InferenceSession(D+'scoreq_syn.onnx',o,providers=['CPUExecutionProvider'])
def load(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,'f4').copy()
def prep(x):
    n=160; e=np.sqrt((x[:len(x)//n*n].reshape(-1,n)**2).mean(1)); on=np.where(e>e.max()*.03)[0]; x=x[max(0,on[0]-10)*n:(on[-1]+15)*n]; x=x*(.08/np.sqrt((x**2).mean())); return np.clip(x,-1,1).astype('f4')
def score(p):
    x=prep(load(p) if isinstance(p,str) else p); return round(float(np.ravel(U.run(None,{U.get_inputs()[0].name:x[None]})[0])[0]),2),round(float(np.ravel(Q.run(None,{Q.get_inputs()[0].name:x[None,None]})[0])[0]),2)
