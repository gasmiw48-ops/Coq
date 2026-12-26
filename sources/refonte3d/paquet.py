# LE PAQUET DU JEU : des formes 3D rangées serré (écarts, octets triés, gzip) ; lu par neuf3d.js
import numpy as np, json, gzip, struct
def sommets(V, F):  # normales lisses
    V=np.asarray(V,float); a,b,c=V[F[:,0]],V[F[:,1]],V[F[:,2]]; n=np.cross(b-a,c-a); N=np.zeros_like(V)
    for i in range(3): np.add.at(N,F[:,i],n)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
def tri(F): F=np.asarray(F); return F if F.shape[1]==3 else np.vstack([F[:,[0,1,2]],F[:,[0,2,3]]])
def _plans(A):  # A entier (n,k) -> écarts entre voisins, zigzag, octets triés par rang
    A=np.asarray(A); b=A.dtype.itemsize; t={1:np.int8,2:np.int16,4:np.int32}[b]; d=np.diff(A.astype(np.int64),axis=0,prepend=np.zeros((1,A.shape[1]),np.int64)).astype(t); z=((d.astype(np.int64)<<1)^(d.astype(np.int64)>>(8*b-1))).astype({1:np.uint8,2:np.uint16,4:np.uint32}[b])
    return z.T.copy().view(np.uint8).reshape(-1,b).T.tobytes()
class Paquet:
    def __init__(s): s.t=[]; s.b=[]; s.n=0
    def _met(s, d, nom, A): o=_plans(A); d['a'][nom]=[s.n,A.shape[1],{1:'b',2:'h',4:'i'}[A.dtype.itemsize]]; s.b.append(o); s.n+=len(o)
    def ajoute(s, nom, V, F, N=None, col=None, mat=None, uv=None, ext=None, os=None, poids=None, V2=None, N2=None, **info):
        V=np.asarray(V,np.float64); F=tri(F).astype(np.int64); N=sommets(V,F) if N is None else np.asarray(N,float)
        # sommets dans l'ordre où les triangles les demandent
        u,pr=np.unique(F.ravel(),return_index=True); o=u[np.argsort(pr)]; inv=np.full(len(V),-1); inv[o]=np.arange(len(o)); F=inv[F]; g=lambda A:None if A is None else np.asarray(A)[o]
        V,N,col,mat,uv,ext,os,poids,V2,N2=[g(A) for A in (V,N,col,mat,uv,ext,os,poids,V2,N2)]; d=dict(n=nom,v=len(V),i=len(F)*3,a={},**info); s.t.append(d); T=V if V2 is None else np.vstack([V,V2]); m=T.min(0); e=np.maximum(T.max(0)-m,1e-9); d['m']=[round(float(x),6) for x in m]; d['e']=[round(float(x),6) for x in e]
        q=lambda A:np.clip(np.round((A-m)/e*65535),0,65535).astype(np.uint16); nn=lambda A:np.clip(np.round(A*127),-127,127).astype(np.int8).view(np.uint8); oc=lambda A:np.clip(np.round(np.asarray(A)*255),0,255).astype(np.uint8)
        s._met(d,'f',F.astype(np.uint16 if len(V)<65536 else np.uint32).reshape(-1,1)); s._met(d,'p',q(V)); s._met(d,'n',nn(N))
        if col is not None: s._met(d,'c',oc(col))
        if mat is not None: s._met(d,'m',oc(mat))
        if ext is not None: s._met(d,'x',oc(ext))
        if uv is not None: um=uv.min(0); ue=np.maximum(uv.max(0)-um,1e-9); d['um']=[float(x) for x in um]; d['ue']=[float(x) for x in ue]; s._met(d,'u',np.round((uv-um)/ue*65535).astype(np.uint16))
        if os is not None: s._met(d,'o',os.astype(np.uint8)); s._met(d,'w',oc(poids))
        if V2 is not None: s._met(d,'p2',q(V2)); s._met(d,'n2',nn(N2))
        return d
    def ecrire(s, f, **info):
        t=json.dumps(dict(m=s.t,**info),separators=(',',':'),ensure_ascii=False).encode(); t+=b' '*(-len(t)%4); brut=struct.pack('<4sI',b'COQ1',len(t))+t+b''.join(s.b); z=gzip.compress(brut,9,mtime=0); open(f,'wb').write(z); print('PAQUET',f.split('/')[-1],len(s.t),'formes,',sum(d['i'] for d in s.t)//3,'triangles,',sum(d['v'] for d in s.t),'sommets,',round(len(brut)/1024),'Ko ->',round(len(z)/1024),'Ko'); return len(z)
