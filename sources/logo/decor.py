# prolonge le décor du dessin (ciel, haie, bitume) pour les grands écrans et sous les pieds — le dessin lui-même n'est jamais modifié
import cv2,numpy as np
rng=np.random.default_rng(7); I=cv2.imread('/mnt/user-data/uploads/9502ca73-image.png').astype(np.float32); H,W=I.shape[:2]; a=np.load('reseaux.npz')['a']; fond=cv2.erode((a<.15).astype(np.uint8),np.ones((9,9)))
hsv=cv2.cvtColor(I.astype(np.uint8),cv2.COLOR_BGR2HSV); vert=((hsv[...,0]>28)&(hsv[...,0]<75)&(hsv[...,1]>70)).astype(np.float32); yy,xx=np.mgrid[0:H,0:W]
def patrons(m,n,k): # carrés de n px entièrement dans le masque
    s=cv2.boxFilter(m.astype(np.float32),-1,(n,n),normalize=True,anchor=(0,0),borderType=cv2.BORDER_CONSTANT); p=np.argwhere(s[:H-n,:W-n]>k); return p
def quilt(h,w,m,n=72,ov=26,k=.995):
    P=patrons(m,n,k); print('patrons',len(P)); o=np.zeros((h+n,w+n,3),np.float32); pas=n-ov; rampe=np.clip((np.arange(n)+1)/ov,0,1)
    for y in range(0,h,pas):
        for x in range(0,w,pas):
            c=P[rng.integers(0,len(P),48)]; best=None
            for (py,px) in c:
                q=I[py:py+n,px:px+n]; e=0
                if x: e+=np.abs(q[:,:ov]-o[y:y+n,x:x+ov]).mean()
                if y: e+=np.abs(q[:ov]-o[y:y+ov,x:x+n]).mean()
                if best is None or e<best[0]: best=(e,q)
            q=best[1]; b=np.ones((n,n),np.float32); 
            if x: b*=rampe[None]
            if y: b*=rampe[:,None]
            o[y:y+n,x:x+n]=o[y:y+n,x:x+n]*(1-b[...,None])+q*b[...,None]
    return o[:h,:w]
haie=quilt(760,900,fond*(cv2.blur(vert,(15,15))>.55)*(yy<700),64,24,.97)
clair=(I[...,2]>150)&(yy>862); sombre=(I[...,2]<125)&(yy>862)
sol=quilt(520,900,fond*clair,40,14,.9); ombre=quilt(520,900,fond*sombre,30,10,.85)
cv2.imwrite('/home/claude/sh/planche.png',np.hstack([haie[:520],sol,ombre]).astype(np.uint8)[:, ::2]); np.savez_compressed('decor.npz',haie=haie.astype(np.uint8),sol=sol.astype(np.uint8),ombre=ombre.astype(np.uint8))
