import sys,numpy as np,soundfile as sf; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/oldvoice','/home/claude/work/ear']; import emo,sol,post,ear
from scipy.signal import resample_poly
V='/home/claude/work/vox/voice/'; X='ko-kr-'
CUE={'r416':'vc_r4x/r415_2','r419':'kA_r4x/r418_6','r421':'kA_r4x/r420_1','r217':'kA_r2d/r216_3','r707':'kA_r7y/r706_3','r710':'kA_r7k/r709_3','r417':'vc_r4s/r416_1','r418':'vc_r4s/r416_2'}
H={}
for k,p in CUE.items():
    y,r=sf.read(V+'live/'+p+'.flac'); z=post.radio(y,'merlin',1.5,hot=1); z=resample_poly(z,1,2); sf.write(V+f'clip/cue_{k}.flac',(z/np.abs(z).max()*.8).astype('f4'),16000); H[k]=f'clip/cue_{k}.flac'
W=set('r416 r419 r421 r217 r313 r505 r507 r707 r710 r718 r413 r220 r514 r722 r513 n41 n43 n52 n77 n33 b73'.split()); D=set('r415 r417 r418 r420 r218 r219'.split())
J=emo.jobs('e1',{'won':'Algenib','tell':'Algenib'},only=W)+emo.jobs('e2',{'won':'Algenib'},only=set(H)&W,hear=H)
for i,v in enumerate(['Puck','Fenrir','Sadaltager',X+'podcaster-10','Alnilam','Enceladus']): J+=emo.jobs(f'f{i+1}',{'deok':v},only=D)
sol.write(J); print(J[0]['system'][:1800]); print(J[0]['turns'][1]['say'])
