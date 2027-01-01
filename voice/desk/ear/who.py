"""목소리 지문. 같은 배역이 같은 사람으로 들리는지 본다"""
import numpy as np, sherpa_onnx, subprocess
E=sherpa_onnx.SpeakerEmbeddingExtractor(sherpa_onnx.SpeakerEmbeddingExtractorConfig(model='/home/claude/work/spk/3dspeaker_speech_eres2netv2_sv_zh-cn_16k-common.onnx',num_threads=2,provider='cpu'))
def load(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,'f4').copy()
def emb(p):
    x=load(p) if isinstance(p,str) else p
    if len(x)<24000: x=np.tile(x,int(np.ceil(24000/max(1,len(x)))))
    s=E.create_stream(); s.accept_waveform(16000,x); s.input_finished(); v=np.array(E.compute(s)); return v/np.linalg.norm(v)
