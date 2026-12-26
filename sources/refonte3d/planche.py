import sys; from PIL import Image
i=[Image.open('/home/claude/refonte3d/sorties/%s.png'%k).convert('RGB') for k in sys.argv[2:]]; h=int(sys.argv[1]); i=[x.resize((round(x.width*h/x.height),h),Image.LANCZOS) for x in i]; p=Image.new('RGB',(sum(x.width+6 for x in i),h)); a=0
for x in i: p.paste(x,(a,0)); a+=x.width+6
p.save('/home/claude/refonte3d/sorties/planche.png'); print(p.size)
