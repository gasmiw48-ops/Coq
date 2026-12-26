import cv2,numpy as np
rng=np.random.default_rng(11); I=cv2.imread('/mnt/user-data/uploads/9502ca73-image.png').astype(np.float32); H,W=I.shape[:2]; a=np.clip(np.load('reseaux.npz')['a'],0,1); D=np.load('decor.npz'); haie,sol,ombre=[D[k].astype(np.float32) for k in ('haie','sol','ombre')]; haie=haie[6:-6,6:-6]; sol=sol[10:-10,10:-10]
# les petits éclats clairs disparaissent du bitume à l'ombre
o=ombre[10:-10,14:-14]; k=o.max(2); m=cv2.dilate((k>cv2.medianBlur(k.astype(np.uint8),31).astype(np.float32)+34).astype(np.uint8),np.ones((7,7))); ombre=np.where(cv2.GaussianBlur(m.astype(np.float32),(0,0),2)[...,None]>.08,np.roll(o,(97,61),(0,1)),o); k=ombre.max(2); m=cv2.dilate((k>cv2.medianBlur(k.astype(np.uint8),31).astype(np.float32)+34).astype(np.uint8),np.ones((7,7))); ombre=np.where(m[...,None]>0,np.median(o.reshape(-1,3),0),ombre)
hsv=cv2.cvtColor(I.astype(np.uint8),cv2.COLOR_BGR2HSV); bleu=(hsv[...,0]>98)&(hsv[...,0]<118)&(hsv[...,1]>170)&(a<.1)
def tuile(t,h,w,oy=0,ox=0):
    y=(np.arange(h)+oy)%(2*t.shape[0]-2); x=(np.arange(w)+ox)%(2*t.shape[1]-2); y=np.where(y<t.shape[0],y,2*t.shape[0]-2-y); x=np.where(x<t.shape[1],x,2*t.shape[1]-2-x); return t[y][:,x]
def bruit(n,s,amp,seed):
    r=np.random.default_rng(seed).normal(0,1,n+8*int(s)); g=cv2.GaussianBlur(r[None].astype(np.float32),(0,0),s)[0][4*int(s):][:n]; return g/g.std()*amp
ciel=np.array([np.median(I[y][bleu[y]],0) if bleu[y].sum()>25 else [np.nan]*3 for y in range(H)]); ys=np.where(~np.isnan(ciel[:,0]))[0]; ys=ys[ys<300]; cof=[np.polyfit(ys,ciel[ys,c],2) for c in range(3)]; cielde=lambda y: np.stack([np.polyval(k,np.clip(y,-140,300)) for k in cof],-1)
# un nuage du dessin, réutilisé
N=I[12:112,0:196]; s=(N.max(2)-N.min(2))/N.max(2); na=cv2.GaussianBlur(np.clip((.72-s)/.4,0,1),(0,0),1.1)*(a[12:112,0:196]<.2)
def nuage(P,x,y,k,f):
    n=cv2.resize(N,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC); q=cv2.resize(na.astype(np.float32),(n.shape[1],n.shape[0])); 
    if f: n,q=n[:,::-1],q[:,::-1]
    h,w=q.shape; x0,y0=max(0,x),max(0,y); x1,y1=min(P.shape[1],x+w),min(P.shape[0],y+h)
    if x1<=x0 or y1<=y0: return
    b=q[y0-y:y1-y,x0-x:x1-x][...,None]; P[y0:y1,x0:x1]=P[y0:y1,x0:x1]*(1-b)+n[y0-y:y1-y,x0-x:x1-x]*b
def silhouette(P,Y,top,ox,oy,flou=1.2): # feuillage découpé : le bord suit les feuilles
    h,w=P.shape[:2]; t=tuile(haie,h,w,oy,ox); g=cv2.GaussianBlur(cv2.cvtColor(t.astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32),(0,0),2.2); g=(g-g.mean())/g.std(); d=Y[:,None]-top[None]+g*15; m=cv2.GaussianBlur((d>0).astype(np.float32),(0,0),flou)[...,None]; return P*(1-m)+t*m
def prolonge(P,ox,oy): # referme les bras, les mains et les semelles coupés par le bord du dessin
    for cote in ('g','d','b'):
        L=H if cote!='b' else W; col=a[:,1] if cote=='g' else a[:,W-2] if cote=='d' else a[H-2]; on=(col>.5).astype(np.uint8); i=0
        while i<L:
            if not on[i]: i+=1; continue
            j=i
            while j<L and on[j]: j+=1
            n=j-i
            if n>(60 if cote!='b' else 26):
                w=int(np.clip(n*.07,7,20)) if cote!='b' else 9; t=np.arange(n); e=(w*np.sqrt(np.clip(1-((t-n/2+.5)/(n/2))**2,0,1))).astype(int)
                for q in range(n):
                    for p in range(e[q]+6):
                        coul=np.array([16,11,11],np.float32) if p>=e[q] else (I[i+q,2] if cote=='g' else I[i+q,W-3] if cote=='d' else I[H-3,i+q])
                        y,x=(oy+i+q,ox-1-p) if cote=='g' else (oy+i+q,ox+W+p) if cote=='d' else (oy+H+p,ox+i+q)
                        if 0<=y<P.shape[0] and 0<=x<P.shape[1]: P[y,x]=coul
            i=j
    return P
rang=lambda y0,y1: np.array([np.median(I[y][(a[y]<.1)],0) for y in range(y0,y1)])
def bitume(P,Y,X,ox,nuit): # Y : 0 = bas du dessin ; le soleil laisse des taches près des pieds, puis l'ombre gagne
    h,w=P.shape[:2]; l=tuile(sol,h,w,40,ox); o=tuile(ombre,h,w,40,ox+60); r=bruit(w,70,1,5); bord=cv2.blur((I[H-14:H-2].max(2)>150).astype(np.float32)*(a[H-14:H-2]<.3),(41,1)).max(0)
    base=np.full(w,.5,np.float32); base[max(0,-0):]=.5; 
    x=np.arange(w)-ox; dedans=(x>=0)&(x<W); base=np.where(dedans,np.interp(x,np.arange(W),bord),.75+.0*r)
    m=np.zeros((h,w),np.float32)
    for k in range(h):
        y=Y[k]; dec=int(max(0,y)*.55); b=np.roll(base,dec); m[k]=np.clip((b+.18*r*np.clip(y/120,0,1)-max(0,y)/nuit-.32)*5,0,1)
    m=cv2.GaussianBlur(m,(0,0),2.4)[...,None]; return l*m+o*(1-m)
# --- le sol du téléphone, juste sous le dessin
h=1500; Y=np.arange(h).astype(np.float32); P=bitume(np.zeros((h,W,3),np.float32),Y,None,0,330); g=np.interp(Y,[0,260,700,1500],[1,.86,.6,.34])[:,None,None]; P=P*g+np.array([40,22,18],np.float32)*(1-g)*.55
Q=np.zeros((H+h,W,3),np.float32); Q[H:]=P; Q=prolonge(Q,0,0); P=Q[H:]; cv2.imwrite('sol.png',P.clip(0,255).astype(np.uint8))
# --- le ciel au-dessus (barre d'état de l'iPhone) : on part de la première ligne du dessin, couleurs et feuilles comprises
h=210; Y=np.arange(h).astype(np.float32)-h; x=np.arange(W); libre=((hsv[:4,:,0]>98)&(hsv[:4,:,0]<118)&(hsv[:4,:,1]>200)).all(0); base=np.stack([np.interp(x,x[libre],I[:4,:,c].mean(0)[libre]) for c in range(3)],-1); base=cv2.GaussianBlur(base[None].astype(np.float32),(0,0),26,borderType=cv2.BORDER_REPLICATE)[0]
P=(base[None]+(cielde(Y)-cielde(np.zeros(1)))[:,None]).astype(np.float32); vert2=(hsv[...,0]>24)&(hsv[...,0]<92)|(hsv[...,2]<120); vert2[:, :560]=False; vert2[:,1010:]=False; feuille=vert2[:3].mean(0)>.5
pl=cv2.morphologyEx(feuille.astype(np.uint8)[None],cv2.MORPH_CLOSE,np.ones((1,15),np.uint8))[0]; i=0; runs=[]
while i<W:
    if not pl[i]: i+=1; continue
    j=i
    while j<W and pl[j]: j+=1
    runs.append((j-i,i,j)); i=j
n,i,j=max(runs); c=(x-(i+j-1)/2)/((j-i)/2+2); top=np.where(np.abs(c)<1,-.6*(j-i)/2*np.sqrt(np.clip(1-c**2,0,1)),60); print('cime',i,j)
t=tuile(haie,h,W,90,480); g=cv2.GaussianBlur(cv2.cvtColor(t.astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32),(0,0),2.2); g=(g-g.mean())/g.std(); d=Y[:,None]-(top+bruit(W,16,4,3))[None]+g*11*np.clip(-Y[:,None]/30,0,1); m=((d>0)&(np.abs(c)<1)[None]).astype(np.uint8)
nb,lab=cv2.connectedComponents(m); garde=np.unique(lab[-1][m[-1]>0]); m=np.isin(lab,garde[garde>0]).astype(np.float32) # pas de feuilles qui flottent
for r in range(26): # tout près du bord, les vraies feuilles du dessin en miroir (jamais le ciel vu au travers)
    k=np.clip(1.2-r/20,0,1)*vert2[r].astype(np.float32); t[h-1-r]=t[h-1-r]*(1-k[:,None])+I[r]*k[:,None]
m=cv2.GaussianBlur(m,(0,0),1.0)[...,None]; P=P*(1-m)+t*m; f0=feuille.astype(np.uint8)[None].copy(); f0[:,i:j]=0
for r in range(14): # les petites pointes coupées par le bord se referment en quelques points
    e=cv2.erode(f0,np.ones((1,2*r+1),np.uint8))[0].astype(np.float32); e=cv2.GaussianBlur(e[None],(0,0),.7)[0][:,None]; P[h-1-r]=P[h-1-r]*(1-e)+I[min(r,2)]*e
cv2.imwrite('haut.png',P.clip(0,255).astype(np.uint8))
# --- le panorama du PC : même échelle que le dessin, le dessin se pose au milieu
LW,LH=4000,1910; ox=(LW-W)//2; Y=np.arange(LH).astype(np.float32); P=cielde(Y)[:,None].repeat(LW,1).astype(np.float32)
for x,y,k,f in ((-60,60,2.1,0),(420,250,1.3,1),(900,30,1.7,0),(2760,170,1.6,1),(3260,20,2.3,0),(3720,240,1.4,1)): nuage(P,x,y,k,f)
top=292+bruit(LW,120,52,21)+bruit(LW,30,15,22); X=np.arange(LW); top=np.where(X<ox,top+(272-top)*np.clip(1-(ox-X)/160,0,1),top); top=np.where(X>=ox+W,top+(262-top)*np.clip(1-(X-ox-W)/160,0,1),top); P=silhouette(P,Y,top,130,20)
b=np.clip((Y-690)/150,0,1)[:,None,None]; P=P*(1-b*.55); y0=838; bord=rang(y0-10,y0+22); 
for k in range(32): P[y0-10+k]=bord[k]*(.96+.04*np.sin(X*.05+k)[:,None])
gauche=np.array([np.median(I[y,0:46],0) for y in range(820,862)]); mel=np.clip((ox+90-X)/60.,0,1)[:,None]*np.clip((X-(ox-900))/500.,0,1)[:,None]
for k in range(42): P[820+k]=P[820+k]*(1-mel)+gauche[k]*(.97+.03*np.sin(X*.05+k)[:,None])*mel
G=bitume(np.zeros((LH-y0-22,LW,3),np.float32),np.arange(y0+22,LH).astype(np.float32)-H,None,ox,420); n=H-y0-22; clair=tuile(sol,n,LW,40,ox); q=np.clip((np.arange(n)-(n-26))/22.,0,1)[:,None,None]; z=np.zeros((1,LW,1),np.float32); z[:,ox-4:ox+W+4]=1; z=cv2.GaussianBlur(z[0],(1,1),0).reshape(1,LW,1); G[:n]=G[:n]*(1-z*(1-q))+clair*z*(1-q); g=np.interp(np.arange(LH-y0-22)+y0+22-H,[0,300,660],[1,.8,.55])[:,None,None]; P[y0+22:]=G*g+np.array([40,22,18],np.float32)*(1-g)*.5
P=prolonge(P,ox,0)
# le dessin est posé tel quel ; seuls les premiers pixels du décor (jamais les personnages) sont fondus sur les côtés
f=np.ones((H,W),np.float32); t=np.arange(70)/70.; f[:,:70]=t; f[:,-70:]=np.minimum(f[:,-70:],t[::-1]); perso=cv2.GaussianBlur(cv2.dilate((a>.2).astype(np.uint8),np.ones((9,9))).astype(np.float32),(0,0),2.5); f=np.maximum(f,np.clip(perso*1.5,0,1))[...,None]
P[:H,ox:ox+W]=I*f+P[:H,ox:ox+W]*(1-f); im=P.clip(0,255).astype(np.uint8)
from PIL import Image; import os
def ecrit(n,im,l,q): j=Image.fromarray(cv2.cvtColor(im,cv2.COLOR_BGR2RGB)); j=j.resize((l,round(im.shape[0]*l/im.shape[1])),Image.LANCZOS); os.makedirs('/home/claude/accueil',exist_ok=True); j.save('/home/claude/accueil/'+n,quality=q,method=6); print(n,j.size,os.path.getsize('/home/claude/accueil/'+n)//1024,'Ko')
ecrit('pc.webp',im,2560,76); ecrit('bande.webp',I.astype(np.uint8),1254,84); ecrit('sol.webp',cv2.imread('sol.png'),760,58); ecrit('haut.webp',cv2.imread('haut.png'),760,72)
cv2.imwrite('/home/claude/sh/planche.png',cv2.resize(im,(1600,int(1600*LH/LW)),interpolation=cv2.INTER_AREA))
