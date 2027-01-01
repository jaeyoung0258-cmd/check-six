"""필름 묶음을 24칸으로 본다. python3 fsheet.py 이름… 출력"""
import sys; from PIL import Image
L=sys.argv[1:-1]; w,h=288,216; S=Image.new('L',(8*w//2*2,3*h*len(L)))
for r,nm in enumerate(L):
    im=Image.open(f'/home/claude/work/out/{nm}.png').convert('L'); cols=im.size[0]//w; import os
    n=int(open(f'/home/claude/work/out/{nm}.txt').read()) if os.path.exists(f'/home/claude/work/out/{nm}.txt') else 117
    for i in range(24):
        k=int(i*(n-1)/23); S.paste(im.crop(((k%cols)*w,(k//cols)*h,(k%cols+1)*w,(k//cols+1)*h)),((i%8)*w,(r*3+i//8)*h))
S=S.resize((S.size[0]*2//3,S.size[1]*2//3)); S.save(sys.argv[-1],quality=84)
