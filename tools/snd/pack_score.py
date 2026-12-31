"""区切りを mp3 に縮めて1つのファイルにつなぎ、score.js の目次を埋める。python3 pack_score.py 区切りの所 ゲームの所"""
import json, os, re, subprocess, sys, wave
import numpy as np
D,G=sys.argv[1],sys.argv[2]; info=json.load(open(os.path.join(D,'info.json'))); PRE=.1; blob=b''; cut={}
LOOP={'one':(0,''),'gorge':(16,''),'joust':(0,'')}; NEXT={'in':'one','rise':'joust'}
for k in ['in','one','dive','gorge','rise','joust','kill','out']:
    w=wave.open(os.path.join(D,k+'.wav')); sr=w.getframerate(); x=w.readframes(w.getnframes()); w.close(); p=f'/tmp/_{k}.wav'; o=wave.open(p,'wb'); o.setnchannels(2); o.setsampwidth(2); o.setframerate(sr); o.writeframes(b'\0'*(int(PRE*sr)*4)+x); o.close()
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',p,'-c:a','libmp3lame','-b:a','144k','-joint_stereo','1','-map_metadata','-1',f'/tmp/_{k}.mp3'],check=True); b=open(f'/tmp/_{k}.mp3','rb').read(); lp=LOOP.get(k,(-1,NEXT.get(k,''))); cut[k]=[len(blob),len(b),info[k]['T'],lp[0]]+([lp[1]] if lp[1] else []); blob+=b
open(os.path.join(G,'war/score.mp3'),'wb').write(blob); s=open(os.path.join(G,'score.js'),encoding='utf8').read(); s,n=re.subn(r'const CUT = \{.*?\};','const CUT = { '+', '.join(f"{k}: {json.dumps(v)}" for k,v in cut.items())+' };',s,flags=re.S); assert n==1; open(os.path.join(G,'score.js'),'w',encoding='utf8').write(s); print(len(blob)//1024,'KB',cut)
