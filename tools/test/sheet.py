import sys
from PIL import Image
L=sys.argv[1].split(','); c=int(sys.argv[2]) if len(sys.argv)>2 else 2; W0=int(sys.argv[3]) if len(sys.argv)>3 else 1920
im=[Image.open('/home/claude/work/out/'+f+'.png').convert('RGB') for f in L]; w,h=im[0].size; r=(len(im)+c-1)//c; W=Image.new('RGB',(w*c,h*r))
for i,a in enumerate(im): W.paste(a.resize((w,h)),((i%c)*w,(i//c)*h))
k=W0/W.size[0]; W.resize((W0,int(W.size[1]*k)),Image.LANCZOS).save('/home/claude/work/out/sheet.jpg',quality=88)
