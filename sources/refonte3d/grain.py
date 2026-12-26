# LE GRAIN DES MATIÈRES : quatre motifs qui se répètent sans couture (bois, métal, pierre, émail) + leur relief, en gris dans une seule image
import numpy as np, cv2
from PIL import Image
N=1024; rg=np.random.default_rng(8); fx=np.fft.fftfreq(N)*N; FU,FV=np.meshgrid(fx,fx,indexing='xy')
def bruit(f): b=np.fft.fft2(rg.normal(size=(N,N))); x=np.real(np.fft.ifft2(b*f)); return (x-x.mean())/x.std()   # se répète tout seul
def ani(au,av,p=1.5): return bruit(1./(1+(FU/au)**2+(FV/av)**2)**p*((FU!=0)|(FV!=0)))
def bande(f0,l,au=1.,av=1.): r=np.hypot(FU/au,FV/av); return bruit(np.exp(-((r-f0)/l)**2))
def n01(x,a=2.,b=98.): lo,hi=np.percentile(x,[a,b]); return np.clip((x-lo)/(hi-lo),0,1)
def lis(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def fbm(p=1.6,f0=2.): r=np.hypot(FU,FV); return bruit(np.where(r>0,1./np.maximum(r,f0)**p,0))
v=np.arange(N)[:,None]/N; u=np.arange(N)[None,:]/N
# bois : cernes déformées, veines fines, pores courts dans le sens du fil (horizontal)
d=ani(1.2,3.,1.2)*.036+ani(3.,10.,1.4)*.008; ph=(v*7+d*7)%1.; cern=lis(0.,.80,ph)*(1-lis(.86,1.,ph)); ph2=(v*19+d*16)%1.; cern2=lis(0.,.8,ph2)*(1-lis(.85,1.,ph2)); fil=n01(ani(3.,120.,1.2)); gros=n01(ani(1.5,7.)); pores=lis(1.55,2.4,ani(16.,260.,1.1)); bois=np.clip(.10+.34*cern+.14*cern2+.34*fil+.22*gros-.42*pores,0,1); bois=n01(bois,.5,99.5); boish=n01(.5*fil+.25*cern-1.3*pores,.3,99.7)
# métal : traces de doigts, fines rayures en tous sens
tr=n01(fbm(1.7,3.)); ray=np.zeros((N,N),np.float32)
for i in range(420):
    a=rg.uniform(0,np.pi); l=rg.uniform(60,520); c=rg.uniform(0,N,2); t=float(rg.uniform(.25,1.)); k=np.zeros((N,N),np.float32) if False else None; p0=c-np.array([np.cos(a),np.sin(a)])*l/2; p1=c+np.array([np.cos(a),np.sin(a)])*l/2
    for ox in (-N,0,N):
        for oy in (-N,0,N):
            if max(p0[0],p1[0])+ox<0 or min(p0[0],p1[0])+ox>N or max(p0[1],p1[1])+oy<0 or min(p0[1],p1[1])+oy>N: continue
            cv2.line(ray,(int((p0[0]+ox)*16),int((p0[1]+oy)*16)),(int((p1[0]+ox)*16),int((p1[1]+oy)*16)),t,1,cv2.LINE_AA,4)
metal=np.clip(.62*tr+.38*n01(fbm(1.2,12.)),0,1); metal=n01(metal,.5,99.5); metalh=np.clip(.55+.10*(n01(bande(60,40))-.5)-.42*ray,0,1)
# pierre : calcaire chaud, taches larges, petits trous
P=rg.uniform(0,N,(700,2)); pt=np.ones((N,N),np.float32)*9.
for x,y in P:
    r=rg.uniform(1.6,6.5)*(1 if rg.random()<.86 else 1.8); R=int(r*2.4)+2; X=(np.arange(int(x)-R,int(x)+R+1)); Y=(np.arange(int(y)-R,int(y)+R+1)); q=np.hypot(X[None]-x,(Y[:,None]-y)*rg.uniform(.8,1.3))/r; ii=np.ix_(Y%N,X%N); pt[ii]=np.minimum(pt[ii],q)
trou=1-lis(.45,1.35,pt+.25*bande(50,30)); tache=n01(fbm(1.55,2.)); gr=n01(fbm(.9,30.)); pierre=np.clip(.22+.60*tache+.14*gr-.30*trou,0,1); pierre=n01(pierre,.5,99.5); pierreh=np.clip(.62+.24*(tache-.5)+.16*(gr-.5)-.40*trou,0,1)
# émail : nuages doux sous le verre
email=n01(fbm(2.,2.)); emailh=np.clip(.5+.10*n01(bande(9,7))+.05*(n01(bande(160,90))-.5),0,1)
im=np.vstack([np.hstack([bois,metal,pierre,email]),np.hstack([boish,metalh,pierreh,emailh])]); im=(im*255+.5).astype(np.uint8); Image.fromarray(im).save('jeu/grain.webp',quality=66,method=6); Image.fromarray(im).resize((2048,1024)).save('sorties/grain.png'); import os; print(im.shape,os.path.getsize('jeu/grain.webp')//1024,'Ko')
