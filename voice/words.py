"""녹음 전체를 받아쓰며 글자마다 시작하는 때를 얻는다.  words.py 녹음 [녹음 …]"""
import sys, os, json, numpy as np, sherpa_onnx, glob
sys.path.insert(0, '/home/user/wt/k50/tools/voice')
from cut import load
D = '/home/user/asr/ko/sherpa-onnx-zipformer-korean-2024-06-24'
def rec():
    f = lambda k: sorted(glob.glob(f'{D}/{k}*.onnx'), key=lambda p: 'int8' in p)[0]
    return sherpa_onnx.OfflineRecognizer.from_transducer(encoder=f('encoder'), decoder=f('decoder'), joiner=f('joiner'), tokens=f'{D}/tokens.txt', num_threads=3, decoding_method='modified_beam_search')
def hear(r, x, sr=16000):
    s = r.create_stream(); s.accept_waveform(sr, x.astype('f4')); r.decode_stream(s); return s.result
if __name__ == '__main__':
    r = rec()
    for f in sys.argv[1:]:
        x = load(f, 16000); q = hear(r, x); print(f, q.text); print([(t, round(s, 2)) for t, s in zip(q.tokens, q.timestamps)])
