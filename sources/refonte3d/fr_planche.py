import sys; from PIL import Image; import fruits, os
D=sys.argv[1] if len(sys.argv)>1 else '/home/claude/refonte3d/sorties/fruits'; K=[k for k in (sys.argv[2].split(',') if len(sys.argv)>2 else fruits.F) if os.path.exists(D+'/'+k+'.png')]; n=int(sys.argv[3]) if len(sys.argv)>3 else 5; T=Image.open(D+'/'+K[0]+'.png').width; o=Image.new('RGB',(n*T,((len(K)+n-1)//n)*T),(26,24,58))
for i,k in enumerate(K): im=Image.open(D+'/'+k+'.png').convert('RGBA'); o.paste(im,((i%n)*T,(i//n)*T),im)
o.save('/home/claude/sh/fruits.png'); print(o.size)
