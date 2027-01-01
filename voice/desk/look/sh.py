"""찍어 둔 장면 모아 보기. python3 sh.py 이름 처음 끝 [칸 수] [너비]"""
import sys,glob,os
from PIL import Image
n,a,b=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); c=int(sys.argv[4]) if len(sys.argv)>4 else 2; w=int(sys.argv[5]) if len(sys.argv)>5 else 760
L=[f'/home/claude/work/out/{n}_{i:02d}.jpg' for i in range(a,b+1)]; L=[l for l in L if os.path.exists(l)]; I=[Image.open(l).convert('RGB') for l in L]; h=round(I[0].height*w/I[0].width); S=Image.new('RGB',(w*c,h*(-(-len(I)//c))))
for i,q in enumerate(I): S.paste(q.resize((w,h),Image.LANCZOS),((i%c)*w,(i//c)*h))
S.save(f'/home/claude/work/out/{n}_sh.jpg',quality=85); print(len(I),S.size)
