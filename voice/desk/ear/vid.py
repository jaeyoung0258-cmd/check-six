import json,subprocess,sys,os,numpy as np,soundfile as sf
from PIL import Image,ImageDraw,ImageFont
sys.path.insert(0,'/home/claude/work/oldvoice'); import book
F='/usr/share/fonts/opentype/noto/NotoSansCJK-%s.ttc'; f=lambda w,s: ImageFont.truetype(F%w,s,index=1)
WHO={'C':('최 소령','#d9c38a'),'D':('덕수','#ffb27a'),'W':('원호','#8fd0ff'),'w':('원호','#c9d4e2'),'H':('형','#c9b8ff'),'S':('형','#c9b8ff'),'s':('형','#c9b8ff'),'O':('기택','#a8e6b0'),'T':('관제','#d0d0d0'),'B':('폭격조','#e0a0a0')}
def frame(label,small,line,who,n,total,p):
    im=Image.new('RGB',(1280,720),'#0a1322'); d=ImageDraw.Draw(im); d.text((70,58),label,font=f('Bold',50),fill='#ffffff'); d.text((72,130),small,font=f('Regular',27),fill='#8ea0b8')
    for i in range(total): d.rounded_rectangle((70+i*64,650,70+i*64+48,658),4,fill='#8fd0ff' if i==n else '#26364e')
    if line:
        nm,c=WHO[who]; d.text((640,330),nm,font=f('Bold',30),fill=c,anchor='mm'); L=[line]
        if d.textlength(line,font=f('Medium',46))>1100:
            m=min((i for i,ch in enumerate(line) if ch==' '),key=lambda i:abs(i-len(line)/2)-(5 if line[i-1] in '.,?!' else 0)); L=[line[:m],line[m+1:]]
        for i,s in enumerate(L): d.text((640,400+i*66),s,font=f('Medium',46),fill='#ffffff',anchor='mm')
    im.save(p)
def make(out,parts):
    tmp='/tmp/vid_'; os.makedirs(tmp,exist_ok=True); lst=open(tmp+'/l.txt','w'); A=[]; r=32000; n=0
    for i,(tag,label,small) in enumerate(parts):
        x,_=sf.read(f'sample_{tag}.wav'); ev=json.load(open(f'sample_{tag}.json')); pre=1.6; A+=[np.zeros(int(pre*r)),x,np.zeros(int(.5*r))]; T=pre+len(x)/r+.5; cuts=[(0,None)]
        for a,d,k in ev: cuts+=[(pre+a-.05,k),(pre+a+d+.12,None)]
        cuts=[c for j,c in enumerate(cuts) if j+1>=len(cuts) or cuts[j+1][0]-c[0]>.09]; cuts.append((T,None))
        for (a,k),(b,_) in zip(cuts,cuts[1:]):
            p=f'{tmp}/{n}.png'; n+=1; frame(label,small,book.T[k][1] if k else '',book.T[k][0] if k else '',i,len(parts),p); lst.write(f"file '{p}'\nduration {b-a:.3f}\n")
    lst.write(f"file '{p}'\n"); lst.close(); sf.write(tmp+'/a.wav',np.concatenate(A),r)
    subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',tmp+'/l.txt','-i',tmp+'/a.wav','-vf','fps=25,format=yuv420p','-c:v','libx264','-preset','medium','-crf','26','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',out],check=True)
if __name__=='__main__': make('/home/claude/work/out/voice_sample_1.mp4',[('1','1번. 지금 게임에 들어 있는 소리','승호리 브리핑과 공중전, 이야기'),('2','2번. 새로 녹음한 배역 가','승호리 브리핑과 공중전, 이야기'),('3','3번. 새로 녹음한 배역 나','승호리 브리핑과 공중전, 이야기')])
