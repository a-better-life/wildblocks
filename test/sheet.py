import sys
from PIL import Image
out,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); I=[Image.open(f).convert('RGB') for f in sys.argv[4:]]
h=int(w*I[0].height/I[0].width); rows=-(-len(I)//cols); o=Image.new('RGB',(cols*w,rows*h))
for i,m in enumerate(I): o.paste(m.resize((w,h)),((i%cols)*w,(i//cols)*h))
o.save(out,quality=86)
