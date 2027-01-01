"""나누어 그린 조각을 받아 잇고, 이음매가 어긋나지 않는지 본다.  filmjoin.py 작업번호 이름"""
import sys,os,subprocess,json,glob,numpy as np; from PIL import Image
run,name=sys.argv[1:3]; D=f'/home/claude/work/film/{name}'; os.makedirs(D,exist_ok=True)
subprocess.run(['rm','-rf',D]); os.makedirs(D); subprocess.run(['gh','run','download','-R','jaeyoung0258-cmd/check-six',run,'-D',D],check=True)
V=sorted(glob.glob(D+'/part-*/v_*.mp4'),key=lambda f:int(f.split('_')[-1][:-4])); print(len(V),'조각')
def fr(f,k):      # k 0 첫 장, -1 끝 장
    n=int(subprocess.run(['ffprobe','-v','error','-count_packets','-select_streams','v','-show_entries','stream=nb_read_packets','-of','csv=p=0',f],capture_output=True,text=True).stdout.strip().strip(',')); i=k if k>=0 else n+k
    w,h=[int(v) for v in subprocess.run(['ffprobe','-v','error','-show_entries','stream=width,height','-of','csv=p=0',f],capture_output=True,text=True).stdout.strip().split(',')[:2]]
    b=subprocess.run(['ffmpeg','-v','error','-i',f,'-vf',f'select=eq(n\\,{i})','-vsync','0','-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout; return np.frombuffer(b,'u1').reshape(h,w,3).astype(float),n
for a,b in zip(V,V[1:]):
    A2,n=fr(a,-2); A,_=fr(a,-1); B,_=fr(b,0); print(os.path.basename(a),n,'장. 안쪽 차이',round(float(np.abs(A-A2).mean()),2),'이음매 차이',round(float(np.abs(A-B).mean()),2))
open(D+'/list.txt','w').write(''.join(f"file '{f}'\n" for f in V)); subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',D+'/list.txt','-c','copy',D+'/all.mp4'],check=True)
E=json.load(open(max(glob.glob(D+'/part-*/ev_*.json'),key=lambda f:int(f.split('_')[-1][:-5])))); json.dump(E,open(D+'/ev.json','w'),ensure_ascii=False); print(E[-1]); print(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',D+'/all.mp4'],capture_output=True,text=True).stdout)
