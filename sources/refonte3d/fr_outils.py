# Petite boîte à outils des fruits : surfaces calculées, couleurs et matières posées sommet par sommet
import numpy as np, math
PI=math.pi; TAU=2*PI; LEGER=False  # LEGER : moins de points dans les feuilles et les plumes, pour le jeu
def hx(h): return np.array([int(h.lstrip('#')[i:i+2],16) for i in (0,2,4)])/255. if isinstance(h,str) else np.asarray(h,float)
def li(c): c=np.asarray(c,float); return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def mx(a,b,t): t=np.clip(np.asarray(t,float),0,1)[...,None]; return hx(a)*(1-t)+hx(b)*t
def deg(t,*s):  # dégradé : (position, couleur)...
    t=np.asarray(t,float); p=[x[0] for x in s]; C=np.array([hx(x[1]) for x in s]); return np.stack([np.interp(t,p,C[:,i]) for i in range(3)],-1)
def ss(a,b,x): t=np.clip((np.asarray(x,float)-a)/(b-a),0,1); return t*t*(3-2*t)
def nrm(v): v=np.asarray(v,float); return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def _vn(P):
    i=np.floor(P).astype(np.int64); f=P-i; f=f*f*(3-2*f); r=0.
    for d in range(8):
        a,b,c=d&1,(d>>1)&1,d>>2; h=((i[...,0]+a)*374761393+(i[...,1]+b)*668265263+(i[...,2]+c)*1274126177)&0xffffffff; h=((h^(h>>13))*1103515245)&0xffffffff; h=(h^(h>>16))/4294967295.; r=r+h*(f[...,0] if a else 1-f[...,0])*(f[...,1] if b else 1-f[...,1])*(f[...,2] if c else 1-f[...,2])
    return r
def br(P,f=1.,g=0,o=3):  # bruit doux 0..1
    P=np.asarray(P,float)*f+g*17.31+100.; r=0.; a=.5; s=0.
    for _ in range(o): r=r+a*_vn(P); s+=a; P=P*2.03+11.7; a*=.5
    return r/s
def fib(n,a=0.): i=np.arange(n)+.5; z=1-2*i/n; r=np.sqrt(1-z*z); t=i*2.399963+a; return np.stack([r*np.cos(t),r*np.sin(t),z],-1)
class Su:  # une surface : sommets, triangles et repères utiles pour la peindre
    def __init__(s,V,F,**k): s.V=np.asarray(V,float); s.F=np.asarray(F,int); s.F=s.F if s.F.shape[1]==3 else np.vstack([s.F[:,[0,1,2]],s.F[:,[0,2,3]]]); s.__dict__.update(k)
    def copie(s,V=None): k={a:b for a,b in s.__dict__.items() if a not in('V','F')}; return Su(s.V.copy() if V is None else V,s.F,**k)
def grille(m,n,ferme=True):  # m rangées de n points
    i=np.arange(m*n).reshape(m,n); j=np.roll(i,-1,1); a,b,c,d=i[:-1],j[:-1],j[1:],i[1:]; 
    if not ferme: a,b,c,d=a[:,:-1],b[:,:-1],c[:,:-1],d[:,:-1]
    return np.stack([a,d,c,b],-1).reshape(-1,4)
def globe(nu=64,nv=40,f=None,r=(1,1,1)):  # boule déformée ; f(d,az,el) rend un facteur ou des positions ; el=0 en haut
    el=np.linspace(0,PI,nv+2)[1:-1]; az=np.linspace(0,TAU,nu,endpoint=False); E,A=np.meshgrid(el,az,indexing='ij'); E=np.concatenate([[1e-3],E.ravel(),[PI-1e-3]]); A=np.concatenate([[0.],A.ravel(),[0.]])
    d=np.stack([np.sin(E)*np.cos(A),np.sin(E)*np.sin(A),np.cos(E)],-1); k=f(d,A,E) if f else 1.; V=k if np.ndim(k)==2 else d*np.asarray(r)*(np.asarray(k)[...,None] if np.ndim(k) else k)
    q=grille(nv,nu)+1; n=len(V); i=np.arange(nu); j=(i+1)%nu; F=np.vstack([np.stack([q[:,0],q[:,1],q[:,2]],-1),np.stack([q[:,0],q[:,2],q[:,3]],-1),np.stack([np.zeros(nu,int),1+i,1+j],-1),np.stack([np.full(nu,n-1),n-1-nu+j,n-1-nu+i],-1)]); return Su(V,F,d=d,az=A,el=E)
def rev(p,n=48,f=None):  # objet tourné (rayon, hauteur)
    p=np.asarray(p,float); a=np.linspace(0,TAU,n,endpoint=False); T,A=np.meshgrid(np.linspace(0,1,len(p)),a,indexing='ij'); R=np.repeat(p[:,:1],n,1); Z=np.repeat(p[:,1:2],n,1); 
    if f is not None: R=R*f(A,T)
    return Su(np.stack([R*np.cos(A),R*np.sin(A),Z],-1).reshape(-1,3),grille(len(p),n)[:,::-1],az=A.ravel(),t=T.ravel())
def cb(P,n=40):  # courbe douce par des points
    P=np.asarray(P,float); Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); t=np.linspace(0,len(P)-1-1e-6,n); i=t.astype(int); u=(t-i)[:,None]; a,b,c,d=Q[i],Q[i+1],Q[i+2],Q[i+3]; return .5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u**3)
def tube(P,R,k=12,plat=1.,haut=None):  # R : nombre, (n,) ou (n,k) ; plat : épaisseur dans l'autre sens
    P=np.asarray(P,float); n=len(P); R=np.asarray(R,float); R=np.broadcast_to(R[:,None] if R.ndim==1 else R,(n,k)); T=nrm(np.gradient(P,axis=0)); u=np.asarray(haut if haut is not None else ([0,0,1.] if abs(T[0][2])<.9 else [1.,0,0]),float); U=[]
    for i in range(n):
        if haut is not None: u=np.asarray(haut,float)
        u=u-T[i]*np.dot(u,T[i]); u=u/max(np.linalg.norm(u),1e-9); U.append(u)
    U=np.array(U); W=np.cross(T,U); a=np.linspace(0,TAU,k,endpoint=False); V=(P[:,None]+R[...,None]*(np.cos(a)[None,:,None]*W[:,None]+plat*np.sin(a)[None,:,None]*U[:,None])).reshape(-1,3); q=grille(n,k); i=np.arange(k); j=(i+1)%k; m=n*k
    F=np.vstack([q[:,[0,1,2]],q[:,[0,2,3]],np.stack([np.full(k,m),i,j],-1),np.stack([np.full(k,m+1),(n-1)*k+j,(n-1)*k+i],-1)]); tt=np.repeat(np.linspace(0,1,n),k); return Su(np.vstack([V,P[:1],P[-1:]]),F,t=np.concatenate([tt,[0.,1.]]),a=np.concatenate([np.tile(a,n),[0.,0.]]))
def boule(r=1.,p=(0,0,0),nu=14,nv=9): s=globe(nu,nv); s.V=s.V*np.asarray(r)+np.asarray(p); return s
def repere(d,t=0.):  # base dont le troisième axe suit d
    d=nrm(np.asarray(d,float)); u=np.array([0,0,1.]) if abs(d[2])<.95 else np.array([0,1.,0]); x=nrm(np.cross(u,d)); y=np.cross(d,x); c,s=math.cos(t),math.sin(t); return np.stack([x*c+y*s,-x*s+y*c,d],1)
def pose(S,p=(0,0,0),d=(0,0,1),t=0.,e=1.): return S.copie((S.V*np.asarray(e))@repere(d,t).T+np.asarray(p,float))
def rot(S,x=0.,y=0.,z=0.):
    for a,(i,j) in ((x,(1,2)),(y,(2,0)),(z,(0,1))):
        if a: V=S.V.copy(); c,s=math.cos(a),math.sin(a); V[:,i],V[:,j]=S.V[:,i]*c-S.V[:,j]*s,S.V[:,i]*s+S.V[:,j]*c; S=S.copie(V)
    return S
def dep(S,x=0.,y=0.,z=0.,e=1.): return S.copie(S.V*np.asarray(e)+np.array([x,y,z]))
def feuille(L=.62,l=.21,c=.22,pli=.35,n=16,ep=.014,dents=0.,bout=.75):  # le long de +x ; nervure au milieu
    n=max(7,n*5//8) if LEGER else n; t=np.linspace(0,1,n); w=l*np.sin(PI*t**bout)**.85*(1+dents*np.abs(np.sin(t*22))); y=np.array([-1,-.5,-.10,0,.10,.5,1.]) if LEGER else np.array([-1,-.62,-.25,-.05,0,.05,.25,.62,1.]); ny=len(y); T,Y=np.meshgrid(t,y,indexing='ij'); W=np.maximum(w,1e-3)[:,None]
    X=L*T; Z=c*4*T*(1-T)*L-.25*L*T**3*c*4+pli*W*np.abs(Y)**1.3-.03*np.exp(-(Y/.06)**2)*(1-T); V=np.stack([X,Y*W,Z],-1).reshape(-1,3); V2=V.copy(); V2[:,2]-=ep*np.maximum(.15,1-np.abs(Y.ravel())**6); m=len(V); q=grille(n,ny,False); return Su(np.vstack([V,V2]),np.vstack([q[:,::-1],q+m]),t=np.tile(T.ravel(),2),y=np.tile(np.abs(Y).ravel(),2),dessous=np.repeat([0.,1.],m))
def plaque(P,h=.06,b=.014):  # contour (x,y) découpé, bords biseautés, épaisseur en z
    from mathutils.geometry import tessellate_polygon; from mathutils import Vector
    P=np.asarray(P,float); n=len(P); ar=np.sum(P[:,0]*np.roll(P[:,1],-1)-np.roll(P[:,0],-1)*P[:,1]); P=P if ar>0 else P[::-1]; e=nrm(np.roll(P,-1,0)-P); no=np.stack([e[:,1],-e[:,0]],-1); m=nrm(no+np.roll(no,1,0)); k=1/np.maximum((m*no).sum(1),.45); I=P-m*(k*b)[:,None]
    T=np.array([[int(i) for i in t] for t in tessellate_polygon([[Vector((x,y,0)) for x,y in P]])]); V=np.vstack([np.c_[P,np.zeros(n)],np.c_[P,np.full(n,h-b)],np.c_[I,np.full(n,h)]]); i=np.arange(n); j=(i+1)%n; F=[np.stack([a*n+i,a*n+j,(a+1)*n+j,(a+1)*n+i],-1) for a in (0,1)]; F=np.vstack(F); F=np.vstack([F[:,[0,1,2]],F[:,[0,2,3]]]); x=V[T[:,1]]-V[T[:,0]]; y=V[T[:,2]]-V[T[:,0]]; s=(x[:,0]*y[:,1]-x[:,1]*y[:,0])>0; T[~s]=T[~s][:,::-1]; return Su(V,np.vstack([F,T+2*n,T[:,::-1]]),dur=True)
def calotte(lim,re,ri,nu=72,nv=22,f=None):  # une nappe posée sur le haut : lim(az) = jusqu'où elle descend
    az=np.linspace(0,TAU,nu,endpoint=False); m=lim(az); T=np.linspace(0,1,nv)[:,None]; E=np.maximum(T**.8*m[None],2e-3); A=np.repeat(az[None],nv,0); d=np.stack([np.sin(E)*np.cos(A),np.sin(E)*np.sin(A),np.cos(E)],-1); g=np.sqrt(np.clip(1-T**7,0,1)); R=ri+(re-ri)*g; V=d*R[...,None]; k=f(d.reshape(-1,3),A.ravel(),E.ravel()).reshape(nv,nu,-1) if f else 1.; return Su((V*k).reshape(-1,3),grille(nv,nu),az=A.ravel(),el=E.ravel(),t=np.repeat(T.ravel(),nu))
def cristal(r=.16,h=.6,p=.35,n=6,bis=.8): return rev([(1e-3,0),(r*.9,0),(r,h*.08),(r*bis,h*(1-p)),(1e-3,h)],n)
class Fr:  # un fruit : pièces opaques, pièces lumineuses, pièces de verre
    def __init__(s): s.o=[]; s.e=[]; s.v=[]
    def _p(s,S,c,m):
        n=len(S.V); C=np.broadcast_to(hx(c),(n,3)).copy(); M=np.stack([np.broadcast_to(np.asarray(x,float),(n,)) for x in m],-1); V,F=S.V,S.F
        if getattr(S,'dur',False): i=F.ravel(); V,C,M,F=V[i],C[i],M[i],np.arange(len(i)).reshape(-1,3)
        return dict(V=V,F=F,c=C,m=M,mince=hasattr(S,'dessous'))
    def a(s,S,c,ru=.30,me=0.,ve=.9,g=0,dur=False):
        if dur: S=S.copie(); S.dur=True
        s.o.append(s._p(S,c,(ru,me,ve,g/8.))); return S
    def l(s,S,c,f=1.): s.e.append(s._p(S,c,(f,0,0,0))); return S       # lumière
    def w(s,S,c,f=.35): s.v.append(s._p(S,c,(f,0,0,0))); return S      # verre
    def os(s,S,c='#FFC34D',ru=.17,dur=False): return s.a(S,c,ru,1.,0.,2,dur)   # or
    def ac(s,S,c='#C3CCDA',ru=.16,dur=False): return s.a(S,c,ru,1.,0.,2,dur)   # acier
    def fe(s,p,d,t=0.,e=1.,c1='#3FAE45',c2='#1C7A34',**k):  # feuille d'émail, nervure d'or
        L=k.pop('L',.62); F=feuille(L=L,**k); G=F.copie(); G.V=F.V.copy(); cl=hx(c1)*.45+hx('#B6EE62')*.55; q=mx(c1,c2,F.y*.45); q=q*(1-F.dessous[:,None])+(cl[None]*(1-.25*F.y[:,None]))*F.dessous[:,None]; n=np.exp(-(F.y/.07)**2)*(1-F.dessous); q=q*(1-n[:,None])+hx('#FFCB5A')*n[:,None]; s.a(axe(F,p,d,t,e),q,.30,n*(not LEGER),.9,5); s.o[-1]['clair']=True
def axe(S,p,d,t=0.,e=1.):  # l'axe x de la pièce suit d
    d=nrm(np.asarray(d,float)); z=np.array([0,0,1.]) if abs(d[2])<.96 else np.array([0,-1.,0]); y=nrm(np.cross(z,d)); z=np.cross(d,y); c,s=math.cos(t),math.sin(t); B=np.stack([d,y*c+z*s,-y*s+z*c],1); return S.copie((S.V*np.asarray(e))@B.T+np.asarray(p,float))
def eclair(x0=0.,ech=1.): P=np.array([(.10,.95),(-.34,.02),(-.05,.06),(-.22,-.95),(.36,.16),(.06,.13),(.30,.95)]); return P*ech+np.array([x0,0])
def rond2(r,n=40,rx=1.,ry=1.): a=np.linspace(0,TAU,n,endpoint=False); return np.stack([r*rx*np.cos(a),r*ry*np.sin(a)],-1)
def cercle(r,n=48,p=(0,0,0),d=(0,-1,0),rx=1.,ry=1.): a=np.linspace(0,TAU,n+1); B=repere(d); return (np.c_[r*rx*np.cos(a),r*ry*np.sin(a),0*a])@B.T+np.asarray(p,float)
