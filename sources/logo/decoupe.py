import cv2,numpy as np,onnxruntime as ort
I=cv2.imread('/mnt/user-data/uploads/9502ca73-image.png'); H,W=I.shape[:2]
def net(m,taille,mu,sd,div255=False):
    s=ort.InferenceSession('/home/claude/caricature/modeles/%s.onnx'%m,providers=['CPUExecutionProvider']); x=cv2.cvtColor(cv2.resize(I,(taille,taille),interpolation=cv2.INTER_AREA if taille<W else cv2.INTER_CUBIC),cv2.COLOR_BGR2RGB).astype(np.float32); x/=255. if div255 else x.max()
    x=((x-np.array(mu,np.float32))/np.array(sd,np.float32)).astype(np.float32).transpose(2,0,1)[None]; y=s.run(None,{s.get_inputs()[0].name:x})[0][0,0]; y=(y-y.min())/(y.max()-y.min()); return cv2.resize(y,(W,H),interpolation=cv2.INTER_CUBIC)
a=net('anime',1024,(.485,.456,.406),(1,1,1)); b=net('seg',320,(.485,.456,.406),(.229,.224,.225)); np.savez_compressed('/home/claude/logo/reseaux.npz',a=a,b=b)
v=lambda m:cv2.resize((I*(.18+.82*np.clip(m,0,1))[...,None]).astype(np.uint8),(800,800),interpolation=cv2.INTER_AREA); cv2.imwrite('/home/claude/sh/planche.png',np.hstack([v(a),v(b)]))
