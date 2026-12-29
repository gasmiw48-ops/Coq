# la touche finale : exposition, halo des lumières, couleur, bords un peu plus sombres. python3 finir.py
import numpy as np, cv2, os
from PIL import Image
R='/home/claude/refonte3d/vrai/rendus/'
#            lumière halo seuil satur contraste vignette
K={'menu1':(1.10,.10,.80,1.14,1.05,.16),'menu2':(1.12,.42,.62,1.10,1.04,.22),'menu3':(1.12,.26,.74,1.14,1.05,.18),'t_calanque':(1.20,.02,.90,1.16,1.10,.12),'t_chateau':(1.12,.55,.42,1.12,1.06,.30),'t_ile':(1.08,.03,.90,1.10,1.05,.14)}
def finir(n):
    g,b,s,sa,co,v=K[n]; a=np.asarray(Image.open(R+n+'.png').convert('RGB')).astype(np.float32)/255.; x=a**2.2*g; h,w=x.shape[:2]; l=x@np.array([.25,.65,.10]); chaud=np.clip((x[...,0]-x[...,2])*2.4,0,1) if n in('t_chateau','menu2','menu3') else 1.; m=(np.clip((l-s**2.2)/(1-s**2.2),0,1)*chaud)[...,None]*x; B=sum(cv2.GaussianBlur(m,(0,0),w*q)*p for q,p in ((.006,.5),(.022,.7),(.07,.8))); x=x+B*b*2.; x=x/(1+np.maximum(x-.82,0)*.9); x=np.clip(x,0,1)**(1/2.2); gris=(x@np.array([.3,.59,.11]))[...,None]; x=gris+(x-gris)*sa; x=.5+(x-.5)*co if co!=1 else x; y,X=np.mgrid[0:h,0:w]; d=np.hypot((X/w-.5)*1.05,(y/h-.5)*.95)/.70; x=x*(1-v*np.clip(d,0,1.2)**2.6)[...,None]; Image.fromarray((np.clip(x,0,1)*255+.5).astype(np.uint8)).save(R+'f_'+n+'.png')
import sys
for n in (sys.argv[1].split(',') if len(sys.argv)>1 else K): finir(n)
