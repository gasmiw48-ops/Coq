# une carte topographique moderne des calanques (relief inventé), papier plié : img/map.png + img/map_h.png
import numpy as np, cv2, sys; sys.path[:0]=['/home/claude/refonte3d']; from fr_outils import br,hx,mx,ss
from PIL import Image, ImageDraw, ImageFont
W,H=1572,2680; y,x=np.mgrid[0:H,0:W].astype(float); P=np.stack([x/W*3.2,y/W*3.2,0*x],-1); r=np.stack([br(P,.55,3,3),br(P,.55,9,3)],-1)-.5; Q=P.copy(); Q[...,:2]+=r*1.3; h=br(Q,.85,5,5); rid=1-np.abs(br(Q,1.25,8,5)-.5)*2; h=.62*h+.38*rid; cote=.50+.20*np.sin(y/H*5.2+.8)*1.0; e=(x/W-cote)*.62+ (h-.56)*1.05; h=e  # terre à droite, mer à gauche
g=np.hypot(cv2.Sobel(h,cv2.CV_64F,1,0,ksize=3)/8,cv2.Sobel(h,cv2.CV_64F,0,1,ksize=3)/8)+1e-7
def ligne(n,ep): v=h*n; d=np.abs(v-np.round(v))/(g*n); return np.clip(ep+.5-d,0,1)
mer=h<0; C=np.where(mer[...,None],mx('#9CC9D6','#CFE5E6',ss(-.42,0.,h)),mx('#F3EAD0','#E5D3A6',ss(.0,.42,h))); foret=ss(.50,.60,br(P,1.7,31,4))*(~mer)*ss(.015,.05,h); C=C*(1-.42*foret[...,None])+hx('#B9CD96')*.42*foret[...,None]
gx,gy=cv2.Sobel(h,cv2.CV_64F,1,0,ksize=5),cv2.Sobel(h,cv2.CV_64F,0,1,ksize=5); omb=np.clip((-gx-gy)/np.percentile(np.abs(gx)+np.abs(gy),96),-1,1)*(~mer); C=C*(1+.13*cv2.GaussianBlur(omb,(0,0),2.2))[...,None]
l=ligne(46,.35)*(~mer); C=C*(1-.42*l[...,None])+hx('#A8743C')*.42*l[...,None]; l=ligne(9.2,1.0)*(~mer); C=C*(1-.62*l[...,None])+hx('#96602A')*.62*l[...,None]; l=ligne(20,.35)*mer; C=C*(1-.30*l[...,None])+hx('#4E93AC')*.30*l[...,None]
d=np.abs(h)/g; l=np.clip(2.4-d,0,1); C=C*(1-.85*l[...,None])+hx('#3D5D6A')*.85*l[...,None]
for k in range(1,8): 
    for a,n in ((x,W),(y,W)): m=np.clip(1.2-np.abs(a-k*n/4.),0,1); C=C*(1-.22*m[...,None])+hx('#5B6470')*.22*m[...,None]
im=Image.fromarray((np.clip(C,0,1)*255).astype(np.uint8)); dr=ImageDraw.Draw(im); f=lambda s,b='Regular':ImageFont.truetype('/usr/share/fonts/truetype/google-fonts/Poppins-%s.ttf'%b,s)
for t,X,Y,s,c,b in (('Calanque de Sormiou',.27,.215,30,'#2D5C70','Italic'),('Morgiou',.71,.318,34,'#2D5C70','Italic'),('Sugiton',.29,.315,30,'#2D5C70','Italic'),('En-Vau',.37,.655,32,'#2D5C70','Italic'),('Marseille',.72,.208,58,'#2B2620','Bold'),('Cassis',.74,.979,34,'#2B2620','Bold'),('Col de la Gineste  327',.80,.362,23,'#4A3A22','Regular'),('Mont Puget  563',.80,.262,24,'#4A3A22','Regular'),('Port-Miou',.27,.979,26,'#2D5C70','Italic')): dr.text((X*W,Y*H),t,font=f(s,b),fill=c,anchor='mm')
A=np.asarray(im).astype(float)/255; pl=np.zeros((H,W)); 
for k in (1,2,3): m=np.exp(-((x-k*W/4)/5.)**2); pl+=m*(1 if k%2 else -1)
for k in range(1,6): m=np.exp(-((y-k*H/6)/5.)**2); pl+=m*(1 if k%2 else -1)
us=np.clip(np.abs(pl),0,1)*ss(.35,.65,br(P,9.,3,4)); A=A*(1-.45*us[...,None])+.96*.45*us[...,None]; gr=br(P,60.,2,2)-.5; A=A*(1+.06*gr)[...,None]*(1-.10*ss(.45,.8,br(P,.8,17,4)))[...,None]
Image.fromarray((np.clip(A,0,1)*255).astype(np.uint8)).save('img/map.png'); cv2.imwrite('img/map_h.png',((np.clip(.5+.32*pl+.10*(br(P,3.,41,4)-.5),0,1))*65535).astype(np.uint16)); im=Image.open('img/map.png').resize((393,670)); im.save('/tmp/map.jpg'); print('carte ok')
