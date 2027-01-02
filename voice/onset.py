"""완성한 영상에서, 자막이 뜨는 때와 말소리가 나기 시작하는 때의 차이.  onset.py 녹음 영상폴더 어긋남"""
import sys, json, subprocess, numpy as np
cap, film, off = sys.argv[1], sys.argv[2], float(sys.argv[3]); R = 16000
x = np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'/home/user/snd/{cap}_v.webm','-af','aresample=async=1:first_pts=0','-f','f32le','-ac','1','-ar',str(R),'-'],capture_output=True).stdout,'f4').astype('f8')
e = np.sqrt(np.convolve(x*x, np.ones(320)/320, 'same')); th = np.percentile(e, 99)*.06
F = [v for v in json.load(open(f'/home/user/film/{film}/ev.json')) if len(v)==3]; out = []
for t0, i, d in F:
    a = int((t0+off-.25)*R); b = int((t0+off+d+.4)*R); k = np.where(e[a:b] > th)[0]
    if len(k): s = (a+k[0])/R-off; z = (a+k[-1])/R-off; out.append(s-t0); print(i, f'자막 {t0:.2f}  말 {s:.2f}~{z:.2f}  차이 {s-t0:+.2f}')
    else: print(i, '소리 없음', t0)
print('차이 평균 %.2f 최대 %.2f' % (np.mean(out), max(map(abs, out))))
