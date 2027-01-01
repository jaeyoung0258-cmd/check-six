import sys; sys.path.insert(0,'/home/claude/work/ear'); sys.path.insert(0,'/home/claude/work/oldvoice')
import ear,json,numpy as np,soundfile as sf,book
from scipy.signal import resample_poly
for n in sys.argv[1:]:
    x,r=sf.read(f'/home/claude/work/ear/sample_{n}.wav'); x=resample_poly(x,1,2).astype('f4'); print(n,[(k,round(float(ear.match(book.say(k),ear.hear(x[int(max(0,a-.1)*16000):int((a+d+.1)*16000)]))),2)) for a,d,k in json.load(open(f'/home/claude/work/ear/sample_{n}.json'))])
