import sys,subprocess,numpy as np,soundfile as sf
sys.path.insert(0,'/home/claude/work/oldvoice'); import post
def load(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar','24000','-f','f32le','-'],capture_output=True).stdout,'f4').astype('f8').copy()
