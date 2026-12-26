# LE COQ DU JEU : la même sculpture, allégée, avec un squelette (cou, tête, bec, queue, barbillons, paupières) et des ailes qui s'ouvrent
import numpy as np, coq as K, math
from coq import lisse, norm, mel, C, hexa
from paquet import tri, sommets
import fast_simplification as fs
OS=['racine','corps','cou','tete','bec','queue','barbg','barbd','paupg','paupd']
PIV={'racine':(0,0,0),'corps':(0,0,0),'cou':(.115,0,.60),'tete':(.215,0,.90),'bec':(.300,0,.985),'queue':(-.235,0,.60),'barbg':(.312,.024,.965),'barbd':(.312,-.024,.965),'paupg':(.284,.0525,1.012),'paupd':(.284,-.0525,1.012)}
CHAUD=dict(plastron=0,camail=1,tete=1,reins=1,croupe=0,cuisse=0)
def srgb(c): c=np.clip(c,0,1); return np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055)
def grossir(V): return K.tourner(V,0.,1.2)
def alleger(V, F, n):  # moins de triangles, même forme
    F=tri(F); V=np.asarray(V,np.float32); 
    if len(F)>n: V,F=fs.simplify(V,F.astype(np.int32),target_reduction=1-n/len(F)); 
    return np.asarray(V,float),np.asarray(F)
def poids_cou(s):  # du corps vers la tête, le long de la ligne de vie
    t=lisse(.30,.17,s); c=lisse(.60,.38,s)*(1-t); return np.stack([1-t-c,c,t],-1)
class Leger(K.Plumes):
    """Chaque plume garde son os ; les plumes d'aile ont deux poses : repliée et ouverte."""
    def __init__(s): super().__init__(); s.os=[]; s.po=[]; s.z=[]; s.V2=[]; s.quoi=('corps',None,0.); s.pose2=None
    TAILLE={'ronde':(5,3),'lance':(6,3),'longue':(8,3),'faucille':(10,3)}
    def _note(s, n): o,p,z=s.quoi; s.os.append(np.tile(np.array(o),(n,1))); s.po.append(np.tile(np.array(p,float),(n,1))); s.z.append(np.full(n,z,float))
    def ajoute(s, pos, X, N, L, W, forme, couleur, iri=0., courbe=.12, creux=.18, nu=9, nv=5, dent=.05, met=0.):
        nu,nv=s.TAILLE[forme]; W=W*1.10; st=K.R.bit_generator.state; super().ajoute(pos,X,N,L,W,forme,couleur,iri,courbe,creux,nu,nv,0.,met); n=nu*nv; s._note(n)
        if s.pose2 is not None: b=(s.V[-1],s.n); K.R.bit_generator.state=st; p,x,nn,k=s.pose2; super().ajoute(p,x,nn,L*k,W*1.15,forme,couleur,iri,courbe*.6,creux*.6,nu,nv,0.,met); v2=s.V.pop(); s.F.pop(); s.C.pop(); s.UV.pop(); s.I.pop(); s.M.pop(); s.n=b[1]; s.V2.append(v2)
    def ruban(s, pts, N0, W, forme, couleur, iri=1., creux=.35, nv=7): i=np.round(np.linspace(0,len(pts)-1,15 if len(pts)>20 else 9)).astype(int); super().ruban(np.asarray(pts)[i],N0,W*1.05,forme,couleur,iri,creux,3); s._note(len(i)*3)
def habiller(V, F, serre=.86):
    """Même semis que la grande sculpture : on détourne seulement la classe des plumes et les étiquettes."""
    pl=Leger(); ailes=[]; src=open(K.__file__).read(); a=src.index("def habiller("); b=src.index("# ---------- crête, barbillons"); code=src[a:b]
    code=code.replace("pl = Plumes()","pl = PL").replace("        p, n, t, k = P[i], N[i], T[i].copy(), z[i]; j = R.normal(0, 1, 3)","        p, n, t, k = P[i], N[i], T[i].copy(), z[i]; j = R.normal(0, 1, 3); PL.quoi = ETIQ(k, s[i])").replace("def habiller(V, F, serre=1.):","def habiller2(V, F, serre=1.):")
    code=code.replace("    for c in (1, -1):\n        def aile(","    for c in (1, -1):\n        AILE(c)\n        def aile(",1)
    # la seconde pose : l'aile ouverte, étalée sur le côté
    code=code.replace("        for i in range(6): pl.ajoute(aile(","        for i in range(6): PL.pose2 = PRIM(c, i); pl.ajoute(aile(").replace("        for i in range(11): b = i / 10; pl.ajoute(aile(","        for i in range(11): b = i / 10; PL.pose2 = REMI(c, b); pl.ajoute(aile(").replace("b = (i + (.5 if rang % 2 else 0)) / n; pl.ajoute(","b = (i + (.5 if rang % 2 else 0)) / n; PL.pose2 = COUV(c, a, b, rang); pl.ajoute(")
    code=code.replace("    # la queue : éventail droit","    QUEUE()\n    # la queue : éventail droit")
    E=np.array([.075,0.,.585])  # l'épaule
    def etiq(k, s): w=poids_cou(np.array([s]))[0] if k in('camail','tete') else np.array([1.,0,0]); w=np.array([0,0,1.]) if k=='tete' else w; return ((1,2,3,0),(w[0],w[1],w[2],0),CHAUD.get(k,0))
    def aile(c): ailes.append((c,pl.n,len(pl.V))); pl.quoi=((0,0,0,0),(1,0,0,0),0.)
    def base(c, e, r, h=0.): return E+np.array([-r,c*(.075+e),h+.10*e*e+.03*math.sin(e*7)])  # e : le long de l'aile, r : vers l'arrière
    def dirs(c, an, bas=0.): d=np.array([-math.cos(an),c*math.sin(an),-bas]); n=np.array([.10,-c*.10,1.]); return d/np.linalg.norm(d),n/np.linalg.norm(n)
    def prim(c, i): e=.36+.018*i; d,n=dirs(c,math.radians(28+11.5*i),.02); return base(c,e,.055-.006*i,-.004),d,n,1.55
    def remi(c, b): d,n=dirs(c,math.radians(2+24*b),.03); return base(c,.02+.335*b,.075,-.002*b),d,n,.98+.18*b
    def couv(c, a, b, rang): d,n=dirs(c,math.radians(4+34*b),.02); return base(c,.01+.42*b,(.085-.105*(a+.03)*-1*.0)-(.30-a)*.30,.010+.004*rang),d,n,1.15
    def queue(): pl.pose2=None; ailes.append((0,pl.n,len(pl.V))); pl.quoi=((5,1,0,0),(1,0,0,0),0.)
    esp=dict(K.__dict__); esp.update(PL=pl,ETIQ=etiq,AILE=aile,PRIM=prim,REMI=remi,COUV=couv,QUEUE=queue); exec(code,esp); esp['habiller2'](V,F,serre); K.zone_peau=esp['zone_peau']; return pl,ailes
def fabriquer(bavard=True):
    K.R=np.random.default_rng(4); V,F=K.tailler(K.corps,(-.42,-.30,.18),(.42,.30,1.12),.0085); pl,ail=habiller(V,F); f=[]; ajoute=lambda **k:f.append(k)
    dec=np.cumsum([0]+[len(v) for v in pl.V]); fin=lambda n0,n1:slice(n0,n1); tot=dict(V=np.vstack(pl.V),C=np.vstack(pl.C),UV=np.vstack(pl.UV),I=np.concatenate(pl.I),M=np.concatenate(pl.M),Z=np.concatenate(pl.z),O=np.vstack(pl.os),W=np.vstack(pl.po)); FF=np.vstack(pl.F)
    na,nb,nq=ail[0][1],ail[1][1],ail[2][1]; V2=np.vstack(pl.V2)
    def part(sel, F_, nom, V2_=None):
        q=np.flatnonzero(sel); inv=np.full(len(sel),-1); inv[q]=np.arange(len(q)); Fp=tri(F_[sel[F_[:,0]]]); Fp=inv[Fp]; v=grossir(tot['V'][q]); iri,me=tot['I'][q],tot['M'][q]; ru=np.clip(.46-.19*iri-.14*me,.18,1); r=dict(nom=nom,V=v,F=Fp,N=sommets(v,Fp),C=tot['C'][q],R=ru,M=.35*iri+.62*me,K=np.zeros(len(q)),I=iri,Z=tot['Z'][q],P=np.ones(len(q)),UV=tot['UV'][q],O=tot['O'][q],W=tot['W'][q])
        if V2_ is not None: r['V2']=V2_; r['N2']=sommets(V2_,Fp)
        return r
    i=np.arange(len(tot['V'])); corps=part((i<na)|(i>=nq),FF,'plumes'); af=[]
    for (c,a,_),b,(d0,d1) in zip(ail[:2],(nb,nq),((0,nb-na),(nb-na,nq-na))): af.append(part((i>=a)&(i<b),FF,'aile_g' if c>0 else 'aile_d',V2[d0:d1]))
    # la peau et le reste : beaucoup moins de triangles
    M=[]
    def morceau(nom, v, fa, n, coul, rug, coat, os, po=None, zone=1., met=0., var=0.):
        v,fa=alleger(v,fa,n); N=sommets(v,fa); v2=grossir(v); m=len(v); c=np.tile(np.asarray(coul,float),(m,1)) if np.ndim(coul)==1 else coul(v); O=np.zeros((m,4),int); W=np.zeros((m,4)); 
        if po is None: O[:,0]=os; W[:,0]=1
        else: O[:]=(1,2,3,0); W[:,:3]=po(v)
        M.append(dict(nom=nom,V=v2,F=fa,N=sommets(v2,fa),C=c,R=np.full(m,rug),M=np.full(m,met),K=np.full(m,coat),I=np.zeros(m),Z=np.full(m,zone),P=np.zeros(m),UV=np.tile([0.,.5],(m,1)),O=O,W=W))
    def cpeau(v):
        e=1e-3; N=norm(np.stack([K.corps(v+np.eye(3)[i]*e)-K.corps(v-np.eye(3)[i]*e) for i in range(3)],-1)); z,_,_=K.zone_peau(v,N); t=dict(plastron=C['nuit'],camail=C['brun'],tete=C['roux']*.55,reins=C['brun'],croupe=C['nuit'],cuisse=C['noir'],nu=hexa('#7A0A10')); return np.array([t[q] for q in z])
    morceau('peau',V,F,5200,cpeau,.9,0,1,lambda v:poids_cou(K.sur_ligne(v)[0])); rouge,rs=hexa('#B80510'),hexa('#6E0109'); jaune,js=hexa('#F3B544'),hexa('#C97A1C')
    bas=lambda a,b,z0,z1:(lambda v:mel(b,a,lisse(z0,z1,v[:,2])))
    for n,g,a,b,p,q,co,ru,ct,o in (('crete',K.crete,(.07,-.05,.98),(.39,.05,1.24),.0032,1700,bas(rouge,rs,1.02,1.12),.42,.30,3),('joues',K.joues,(.19,-.09,.92),(.36,.09,1.06),.0032,900,rouge,.5,.15,3),('bec_haut',K.bec(True),(.27,-.05,.94),(.45,.05,1.05),.0026,700,lambda v:mel(jaune,js,lisse(.37,.41,v[:,0])),.28,.5,3),('bec_bas',K.bec(False),(.27,-.05,.93),(.42,.05,1.0),.0026,420,js,.3,.4,4)): v,fa=K.tailler(g,a,b,p); morceau(n,v,fa,q,co,ru,ct,o)
    v,fa=K.tailler(K.barbillons,(.26,-.08,.82),(.37,.08,.99),.0032); fa=tri(fa)
    for s,o in ((1,6),(-1,7)): sel=(v[fa][:,:,1].mean(1)*s>0); u=np.unique(fa[sel]); inv=np.full(len(v),-1); inv[u]=np.arange(len(u)); morceau('barbillon',v[u],inv[fa[sel]],480,bas(rouge,rs,.86,.93),.40,.35,o)
    for c in (1,-1):
        v,fa=K.tailler(K.patte(c),(-.10,c*.10-.11,-.01),(.17,c*.10+.11,.33),.0045); morceau('patte',v,fa,1100,lambda v:mel(hexa('#F6B93C'),hexa('#B8701A'),.5+.5*np.sin(v[:,2]*150)*lisse(.05,.08,v[:,2])*.6),.38,.3,0); v,fa=K.tailler(K.griffes(c),(-.13,c*.10-.12,-.03),(.20,c*.10+.12,.05),.0030); morceau('griffes',v,fa,420,hexa('#3A2412'),.3,.5,0)
        # l'œil : iris ambré peint sur la bille, pupille qui regarde un peu vers l'avant
        v,fa=K.sphere((.284,c*.0525,1.012),.0325,30); d=np.array([.62,c*.80,.06]); d/=np.linalg.norm(d); an=np.arccos(np.clip((v-v.mean(0))@d/np.linalg.norm(v-v.mean(0),axis=1),-1,1))
        # anneaux de sommets placés sur les bords de l'iris : le dessin reste net
        e1=norm(np.cross(d,[0,0,1.])); e2=np.cross(d,e1); ra=[0,.36,.40,.402,.55,.74,.80,.802,.88,.90,1.25,1.7,2.2,math.pi]; ph=np.linspace(0,2*np.pi,28,endpoint=False); ctr=np.array([.284,c*.0525,1.012]); v=np.vstack([ctr+.0325*(math.cos(a)*d+math.sin(a)*(np.cos(ph)[:,None]*e1+np.sin(ph)[:,None]*e2)) for a in ra]); i_=np.arange(len(v)).reshape(len(ra),28); j_=np.roll(i_,-1,1); fa=np.stack([i_[:-1],i_[1:],j_[1:],j_[:-1]],-1).reshape(-1,4); tc=[hexa(h) for h in ('#050404','#050404','#050404','#8A2A04','#F08A12','#FFC23A','#7A2A06','#140806','#140806','#F7EFE2','#F7EFE2','#EADCCB','#EADCCB','#EADCCB')]; cc=np.repeat(np.array(tc),28,0); a,b=v[fa[:,1]]-v[fa[:,0]],v[fa[:,2]]-v[fa[:,0]]
        if (np.cross(a,b)*(v[fa[:,0]]-ctr)).sum()<0: fa=fa[:,::-1]
        morceau('oeil',v,fa,10**6,lambda _:cc,.22,1.,3)
        for n,ang,o in (((.50,c*.10,.86),50,8 if c>0 else 9),((.35,c*.30,-.89),34,3)):
            n=norm(np.array(n)); e1=norm(np.cross(n,[0,0,1.])); e2=np.cross(n,e1); th=np.radians(np.append(np.linspace(0,ang,9),[ang+.6])); ra2=np.append(np.full(9,.0355),.0326); ph=np.linspace(0,2*np.pi,32,endpoint=False); v=((np.cos(th)[:,None,None]*n+np.sin(th)[:,None,None]*(np.cos(ph)[None,:,None]*e1+np.sin(ph)[None,:,None]*e2))*ra2[:,None,None]).reshape(-1,3)+ctr; i_=np.arange(len(v)).reshape(len(th),32); j_=np.roll(i_,-1,1); fa=np.stack([i_[:-1],i_[1:],j_[1:],j_[:-1]],-1).reshape(-1,4)
            if (np.cross(v[fa[:,1]]-v[fa[:,0]],v[fa[:,2]]-v[fa[:,0]])*(v[fa[:,0]]-ctr)).sum()<0: fa=fa[:,::-1]
            morceau('paupiere',v,fa,10**6,hexa('#A80C12'),.5,.1,o)
    return corps,af,M
def fondre(l):  # plusieurs morceaux en une seule forme
    o={}; n=np.cumsum([0]+[len(m['V']) for m in l]); 
    for k in ('V','N','C','R','M','K','I','Z','P','UV','O','W'): o[k]=np.concatenate([m[k] for m in l])
    o['F']=np.vstack([m['F']+n[i] for i,m in enumerate(l)]); return o
def ranger(P):  # le coq dans le paquet : corps (squelette) et deux ailes (deux poses)
    import lumiere as L
    c,a,m=fabriquer(); f=fondre([c]+m); T=np.vstack([f['V']]+[x['V'] for x in a]); n=len(f['V']); G=np.vstack([f['F'],a[0]['F']+n,a[1]['F']+n+len(a[0]['V'])]); sc=L.scene(T,G); VR=np.array([[1,0,0],[0,0,1],[0,-1,0.]]); PV=grossir(np.array([PIV[o] for o in OS],float))@VR.T
    for nom,x in (('coq_corps',f),('coq_aile_g',a[0]),('coq_aile_d',a[1])):
        ao=L.occ(x['V'],x['N'],sc,64,.16,.006); ao=np.clip(.30+.70*ao**.9,0,1); k=dict(col=np.hstack([srgb(x['C']),ao[:,None]]),mat=np.stack([x['R'],x['M'],x['K'],np.zeros(len(ao))],-1),ext=np.stack([x['I'],x['Z'],x['P'],np.zeros(len(ao))],-1),uv=x['UV'])
        if nom=='coq_corps': P.ajoute(nom,x['V']@VR.T,x['F'],x['N']@VR.T,os=x['O'],poids=x['W'],piv=np.round(PV,5).tolist(),noms=OS,**k)
        else: P.ajoute(nom,x['V']@VR.T,x['F'],x['N']@VR.T,V2=x['V2']@VR.T,N2=x['N2']@VR.T,piv=[.060,.590,-.105 if nom.endswith('g') else .105],**k)
if __name__=='__main__':
    import time; t=time.time(); c,a,m=fabriquer(); print('plumes',len(c['V']),len(c['F']),'ailes',[(len(x['V']),len(x['F'])) for x in a],'reste',[(x['nom'],len(x['F'])) for x in m],round(time.time()-t,1),'s')
