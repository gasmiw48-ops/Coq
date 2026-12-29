# NOUVEAU STYLE (29 décembre) : formes rondes et pleines, une seule base pour plusieurs habillages
import sys; sys.path.insert(0,'/home/claude/refonte3d')
from outils import *; from fr_outils import *; from skimage.measure import marching_cubes
# ---------- formes fondues (distances) ----------
def ell(P,c,r): q=(P-np.asarray(c))/np.asarray(r); k0=np.linalg.norm(q,axis=-1); k1=np.linalg.norm(q/np.asarray(r),axis=-1); return k0*(k0-1)/np.maximum(k1,1e-6)
def cone(P,a,b,ra,rb):  # capsule dont le rayon change
    a,b=np.asarray(a,float),np.asarray(b,float); d=b-a; t=np.clip(((P-a)@d)/max(d@d,1e-9),0,1); return np.linalg.norm(P-a-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t)
def su(a,b,k=.05): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def ss_(a,b,k=.02): return -su(-a,b,k)   # a moins b, bord doux
def inter(a,b,k=.02): return -su(-a,-b,k)
def chaine(P,pts,rs,k=.03):
    d=None
    for i in range(len(pts)-1): q=cone(P,pts[i],pts[i+1],rs[i],rs[i+1]); d=q if d is None else su(d,q,k)
    return d
def mouler(f,bb,pas=.012):
    a,b=np.array(bb[0],float),np.array(bb[1],float); n=np.ceil((b-a)/pas).astype(int)+1; ax=[a[i]+pas*np.arange(n[i]) for i in range(3)]; G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3); d=np.concatenate([f(g) for g in np.array_split(G,max(1,len(G)//400000))]).reshape(n); V,F,_,_=marching_cubes(d,0.,spacing=(pas,)*3); return Su(V+a,F[:,::-1])
class Corps:  # une liste de pièces : surface, couleur, genre de matière
    def __init__(s): s.p=[]
    def a(s,S,c,g='plastique'): n=len(S.V); s.p.append((S,np.broadcast_to(hx(c),(n,3)).copy(),g)); return S
    def place(s,e=1.,rz=0.,p=(0,0,0),rx=0.,ry=0.):
        r=Corps()
        for S,c,g in s.p: S2=rot(S.copie(S.V*e),rx,ry,rz); S2.V=S2.V+np.asarray(p,float); r.p.append((S2,c,g))
        return r
    def __add__(s,o): r=Corps(); r.p=s.p+o.p; return r
# ---------- le coq ----------
PAL=dict(wass=dict(tete='#FFA21F',tete2='#FF6A1A',corps='#2C39A8',corps2='#1B2478',aile='#17B7B0',aile2='#0B7F92',queue=['#17B7B0','#2F6BFF','#6A3DF0','#17B7B0','#2F6BFF'],pied='#FFFFFF',accent='#F03A3A'),
 jazil=dict(tete='#2FA8FF',tete2='#1B6FF0',corps='#F4F7FF',corps2='#C9D6F5',aile='#1B6FF0',aile2='#1348B8',queue=['#1B6FF0','#5CC8FF','#1348B8','#5CC8FF','#1B6FF0'],pied='#FFD23A',accent='#FFD23A'),
 momo=dict(tete='#FF6FAE',tete2='#F23B86',corps='#5A2BC9',corps2='#3B1893',aile='#F23B86',aile2='#B71C63',queue=['#F23B86','#A04BFF','#FF9AC6','#A04BFF','#F23B86'],pied='#FFFFFF',accent='#FFD23A'),
 samy=dict(tete='#5AD04A',tete2='#1FA34A',corps='#FFF4DC',corps2='#E8D3A6',aile='#1FA34A',aile2='#0F6E3A',queue=['#1FA34A','#B7E83C','#0F8F5A','#B7E83C','#1FA34A'],pied='#FF5A3C',accent='#FF5A3C'),
 hamza=dict(tete='#FFD23A',tete2='#FFA21F',corps='#D9303C',corps2='#9E1626',aile='#FFA21F',aile2='#D96A0B',queue=['#D9303C','#FFD23A','#FF7A1A','#FFD23A','#D9303C'],pied='#1B2478',accent='#1B2478'))
def coq(qui='wass',buste=False,pas=.012,humeur='sur',acc=(),bras='hanches'):
    C=PAL[qui]; k=Corps(); T=np.array([0,-.045,1.13]); chap='bob' in acc or 'casquette' in acc
    f=lambda P:su(su(ell(P,(0,.03,.50),(.335,.330,.345)),cone(P,(0,.01,.72),(0,-.03,1.00),.245,.235),.14),ell(P,T,(.290,.272,.268)),.10)
    S=mouler(f,((-.42,-.42,.10),(.42,.45,1.48)),pas); z=S.V[:,2]; c=mx(C['corps2'],C['corps'],ss(.18,.55,z)); h=ss(.735,.745,z); c=c*(1-h[:,None])+mx(C['tete2'],C['tete'],ss(.72,1.10,z))*h[:,None]; k.a(S,c,'peau')
    # la collerette : une jupe de grosses plumes arrondies
    n=11
    for r0,r1,z0,z1,dec,m in ((.262,.352,.99,.665,0.,0.),(.255,.312,1.04,.80,.5,.45)):
        a=np.linspace(0,TAU,n*24,endpoint=False); t=np.linspace(0,1,15)[:,None]; lob=np.abs(np.cos((a*n/2)+dec*PI))**.55; L=(z0-z1)*(.62+.38*lob)[None]; R=r0+(r1-r0)*np.sin(t*PI/2)**1.2+.014*lob[None]*t; Z=z0-L*t; e=.018; cx=.0; cy=.012-.055*(1-t)*0-.03*ss(.7,1.05,Z)
        V=np.concatenate([np.stack([R*np.cos(a),R*np.sin(a)+cy,Z],-1).reshape(-1,3),np.stack([(R-e)*np.cos(a),(R-e)*np.sin(a)+cy,Z+e*.3*t],-1).reshape(-1,3)]); q=grille(15,len(a)); N=15*len(a); i=np.arange(len(a)); j=(i+1)%len(a); b=14*len(a); bord=np.stack([b+i,b+j,N+b+j,N+b+i],-1); S=Su(V,np.vstack([q[:,::-1],q+N,bord])); tt=np.tile(np.repeat(t[:,0],len(a)),2); k.a(S,mx(mx(C['tete'],'#FFFFFF',.10*m),mx(C['tete2'],C['corps'],.0),ss(.15,1.,tt)),'peau')
    # la crête : des bulles qui se touchent
    cr=[((0,-.215,1.365),.072),((0,-.115,1.465),.098),((0,.025,1.485),.105),((0,.150,1.415),.088),((0,.225,1.300),.062)]
    if chap: cr=[((0,-.085,1.545),.072),((0,.030,1.575),.082),((0,.130,1.530),.062)]
    def crete(P):
        d=cone(P,(0,-.17,1.31),(0,.16,1.28),.060,.055) if not chap else cone(P,(0,-.04,1.44),(0,.08,1.44),.050,.050)
        for (p,r) in cr: d=su(d,ell(P,p,(r*.62,r,r*1.12)),.045)
        return d
    k.a(mouler(crete,((-.12,-.34,1.18),(.12,.34,1.70)),pas*.85),'#F2263A','peau')
    k.a(mouler(lambda P:su(ell(P,(.052,-.292,.955),(.050,.040,.088)),ell(P,(-.052,-.292,.955),(.050,.040,.088)),.02),((-.14,-.38,.82),(.14,-.18,1.08)),pas*.8),'#F2263A','peau')
    # le bec : gros, court, un coin relevé
    def bec(P):
        X=np.abs(P[...,0]); h=su(ell(P,(0,-.330,1.095),(.092,.150,.070)),ell(P,(0,-.440,1.062),(.034,.050,.046)),.05); b=ell(P,(0,-.310,1.040),(.066,.110,.040)); return h,b
    k.a(mouler(lambda P:bec(P)[0],((-.14,-.54,.96),(.14,-.12,1.22)),pas*.7),'#FFC21A','brillant'); k.a(mouler(lambda P:bec(P)[1],((-.12,-.46,.96),(.12,-.12,1.12)),pas*.7),'#F09A0A','brillant')
    # les yeux
    for s in (-1,1):
        o=np.array([s*.118,-.232,1.195]); d=nrm(np.array([s*.30,-1,.05])); r=(.092,.112,.052); S=globe(40,26); S=pose(S.copie(S.V*[.094,.116,.056]),o,d); S.V=S.V; k.a(S,'#FFFFFF','brillant')
        reg=np.array([-s*.016,0,-.004]); S=pose(globe(30,20).copie(globe(30,20).V*[.052,.066,.022]),o+d*.043+reg,d); k.a(S,'#120C1E','brillant'); k.a(boule((.016,.012,.018),o+d*.066+reg+np.array([.018,0,.030]),14,10),'#FFFFFF','lueur')
        # paupière lourde : une coque coupée en biais
        inc=s*(-.42 if humeur=='sur' else (.10 if humeur=='cool' else -.70)); bas=.030 if humeur=='sur' else (.0 if humeur=='cool' else .022); B=repere(d); 
        def pau(P,o=o,B=B,inc=inc,bas=bas): q=(P-o)@B; e=ell(q,(0,0,0),(.104,.126,.066)); pl=-(q[:,1]-bas+math.tan(inc)*q[:,0]*(1)); return inter(e,pl,.012)
        if not chap: k.a(mouler(pau,(o-.16,o+.16),pas*.6),mx(C['tete2'],C['tete'],.25),'peau')
        a_=o+B@np.array([-.085,bas+.055+math.tan(inc)*.085,.055]); b_=o+B@np.array([.085,bas+.055-math.tan(inc)*.085,.055])
        if not chap: k.a(mouler(lambda P:cone(P,a_,b_,.020,.027),(np.minimum(a_,b_)-.05,np.maximum(a_,b_)+.05),pas*.6),'#3A1408','mat')
    # la queue : un éventail de grosses plumes qui retombent vers l'extérieur
    base=np.array([0,.25,.50]); Q=[(-1.30,.54,.62),(1.30,.54,.62),(-.88,.80,.86),(.88,.80,.86),(-.40,1.10,1.02),(.40,1.10,1.02)]
    for i,(x,l,h) in enumerate(Q if not buste else []):
        sx,cx_=math.sin(x),math.cos(x); g_=1. if x>0 else (-1. if x<0 else .0); y0=.05*(i//2)
        P=cb([base+[0,0,0],base+[sx*l*.42,.10+y0,cx_*l*.46+.05],base+[sx*l*.86+g_*.06,.17+y0,cx_*l*.86+.06],base+[sx*l*1.12+g_*.20,.20+y0,cx_*l*.93+.02],base+[sx*l*1.18+g_*.34,.20+y0,cx_*l*.76-.09]],36); t=np.linspace(0,1,36); w=np.interp(t,[0,.22,.60,.84,.95,1],[.040,.078,.122,.118,.075,.012]); S=tube(P,w,20,.36,haut=(0,1.,0)); q=C['queue'][i//2 if i<6 else 3]; k.a(S,mx(mx(q,'#000030',.35),q,ss(.05,.60,S.t)),'peau')
    # les ailes : des bras
    for s in (-1,1):
        if bras=='hanches': J=[(s*.285,.02,.735),(s*.455,.03,.600),(s*.375,-.115,.440)]; D=[(s*.300,-.215,.455),(s*.290,-.205,.395),(s*.305,-.165,.345)]
        elif bras=='pouce' and s>0: J=[(s*.285,.02,.735),(s*.47,-.09,.640),(s*.50,-.24,.80)]; D=[(s*.46,-.28,.93),(s*.54,-.29,.90),(s*.60,-.25,.85)]
        else: J=[(s*.285,.02,.735),(s*.405,.02,.560),(s*.400,-.03,.400)]; D=[(s*.375,-.075,.285),(s*.415,-.02,.270),(s*.430,.045,.290)]
        def aile(P,J=J,D=D):
            d=chaine(P,J,[.098,.088,.080],.05)
            for q in D: d=su(d,cone(P,J[-1],q,.052,.036),.022)
            return d
        A=np.array(J+D); S=mouler(aile,(A.min(0)-.13,A.max(0)+.13),pas); t=np.clip(np.linalg.norm(S.V-np.array(J[0]),axis=1)/.55,0,1); k.a(S,mx(C['aile'],C['aile2'],ss(.25,1.,t)),'peau')
    if not buste:
        for s in (-1,1):
            k.a(mouler(lambda P:su(cone(P,(s*.140,.02,.26),(s*.150,.0,.10),.075,.034),cone(P,(s*.150,.0,.12),(s*.152,-.01,.05),.034,.034),.03),((s*.15-.12,-.12,.02),(s*.15+.12,.14,.36)),pas*.8),'#FFB81C','brillant')
            # des baskets
            def sk(P): x=P-np.array([s*.155,0,0]); d=su(ell(x,(0,-.095,.062),(.086,.130,.058)),ell(x,(0,.030,.085),(.074,.086,.078)),.05); return np.maximum(d,-(P[:,2]-.022))
            def sem(P): x=P-np.array([s*.155,0,0]); q=np.sqrt((x[:,0]/.096)**2+((x[:,1]+.045)/.192)**2); return np.maximum((q-1)*.094,np.abs(x[:,2]-.022)-.022)
            k.a(mouler(sk,((s*.155-.12,-.27,-.01),(s*.155+.12,.16,.19)),pas*.6),C['pied'],'brillant'); k.a(mouler(lambda P:sem(P)-.006,((s*.155-.13,-.28,-.02),(s*.155+.13,.18,.07)),pas*.6),'#F7F7FF' if C['pied']!='#FFFFFF' else C['accent'],'mat')
            for j in range(3): y=-.055-.040*j; k.a(tube([(s*.155-.040,y,.121-.006*j),(s*.155,y-.004,.130-.006*j),(s*.155+.040,y,.121-.006*j)],.0085,8),C['accent'] if C['pied']=='#FFFFFF' else '#FFFFFF','mat')
    if 'chaine' in acc:
        a=np.linspace(0,TAU,120,endpoint=False); P=np.stack([.345*np.cos(a),.345*np.sin(a)+.01,.742-.085*(.5-.5*np.sin(a))**1.4*1.0],-1)
        for i in range(0,120,3): p=P[i]; d=nrm(P[(i+1)%120]-P[i-1]); k.a(pose(rot(globe(12,8,r=(.021,.021,.026)),0),p,d),'#FFC83A','or')
        k.a(pose(rev(arr2([(1e-3,.026),(.060,.026),(.074,.018),(.078,0),(.074,-.018),(1e-3,-.018)]),44),(0,-.362,.575),(0,-1,.14)),'#FFC83A','or'); et=[((.050 if i%2==0 else .023)*math.cos(PI/2+i*PI/5),(.050 if i%2==0 else .023)*math.sin(PI/2+i*PI/5)) for i in range(10)]; k.a(pose(dep(plaque(et,.012,.003),0,0,.026),(0,-.362,.575),(0,-1,.14)),'#FFF3C0','or')
    if 'lunettes' in acc:
        for s in (-1,1):
            o=np.array([s*.118,-.300,1.185]); d=nrm(np.array([s*.26,-1,.04])); B=repere(d); r=rr1(.205,.140,.055); q=plaque(r,.030,.010); S=pose(q,o,d); k.a(S,'#0D0B16','brillant'); k.a(pose(dep(plaque(r*.86,.006,.002),0,0,.030),o,d),mx('#FF5A7A','#FFB03A',.5) if 'miroir' in acc else '#1A1630','miroir')
            k.a(tube([o+B@np.array([s*-.100,.02,.012]),np.array([s*.258,-.150,1.200]),np.array([s*.236,-.070,1.20])],.013,9),'#0D0B16','brillant')
        k.a(tube([(-.03,-.327,1.200),(0,-.332,1.207),(.03,-.327,1.200)],.013,9),'#0D0B16','brillant')
    if 'bob' in acc:  # chapeau de pêcheur
        c=C['accent'] if qui!='wass' else '#F03A3A'; S=rev(arr2([(1e-3,.205),(.175,.200),(.222,.172),(.262,.020),(.385,-.075),(.378,-.092),(.250,-.012),(.240,-.02)]),72); S=rot(S,-.07,-.05); S.V=S.V+[0,.0,1.340]; k.a(S,c,'tissu'); S=rot(rev(arr2([(.2655,.020),(.272,.030),(.2585,.075),(.2525,.070)]),72),-.07,-.05); S.V=S.V+[0,.0,1.340]; k.a(S,'#FFFFFF','tissu')
    if 'casquette' in acc:
        c=C['accent']; S=globe(60,36,lambda d,A,E:np.stack([d[:,0]*.292,d[:,1]*.292,np.where(d[:,2]>0,d[:,2]*.215,d[:,2]*.012)],-1)); S=rot(S,-.05); S.V=S.V+[0,.01,1.318]; k.a(S,c,'tissu'); a=np.linspace(-1.05,1.05,30); r=np.linspace(0,1,8)[:,None]; X=np.sin(a)*(.285+.02*r); Y=-np.cos(a)*.285-r*.225*np.sqrt(np.clip(1-(a/1.052)**2,0,1)); Z=.004-.030*r-.050*(np.sin(a)**2)*r; V=np.stack([X+0*r,Y,Z+0*X],-1).reshape(-1,3); q=grille(8,30,False); V=np.vstack([V,V-[0,0,.016]]); bo=[i for i in range(30)]; S=Su(V,np.vstack([q[:,::-1],q+240])); S=rot(S,-.05); S.V=S.V+[0,.01,1.330]; k.a(S,mx(c,'#000000',.12),'tissu'); k.a(boule((.024,.024,.014),(0,.03,1.535),14,10),mx(c,'#000000',.2),'tissu')
    if 'bandeau' in acc:
        a=np.linspace(0,TAU,90); k.a(tube(np.stack([.229*np.cos(a),.216*np.sin(a)-.043,1.300-.014*np.sin(a)],-1),.034,14,1.),'#FFFFFF','tissu'); [k.a(tube(np.stack([.262*np.cos(b),.249*np.sin(b)-.043,1.300-.014*np.sin(b)+dz],-1),.0065,6),C['accent'],'tissu') for b in [np.linspace(0,TAU,90)] for dz in (-.010,.012)]
    if 'sacoche' in acc:
        P=cb([(-.235,-.13,.765),(-.10,-.305,.690),(.12,-.350,.520),(.300,-.215,.400),(.345,.0,.36)],40); k.a(tube(P,.021,10,.45,haut=(0,-1,0)),'#15131F','tissu'); b=boite2(.215,.075,.165,.030); b=rot(b,0,0,.62); b.V=b.V+[.250,-.300,.365]; k.a(b,'#1C1930','tissu'); et=[((.030 if i%2==0 else .014)*math.cos(PI/2+i*PI/5),(.030 if i%2==0 else .014)*math.sin(PI/2+i*PI/5)) for i in range(10)]; k.a(pose(plaque(et,.010,.003),(.250+math.sin(.62)*.036,-.300-math.cos(.62)*.036,.352),(math.sin(.62),-math.cos(.62),0)),'#FFC83A','or')
    if 'couronne' in acc:
        n=5; m=100; a=np.linspace(0,TAU,m,endpoint=False); z=np.linspace(0,1,9)[:,None]; H=.21*(.45+.55*np.abs(np.cos(n*a/2))**1.3)[None]; ev=1+.14*z; r=.215
        V=lambda e:np.stack([(r+e)*ev*np.cos(a)[None],(r+e)*ev*np.sin(a)[None],z*H],-1).reshape(-1,3); q=grille(9,m); i=np.arange(m); j=(i+1)%m; b=8*m; N=9*m; S=Su(np.vstack([V(0),V(-.022)]),np.vstack([q[:,::-1],q+N,np.stack([b+i,b+j,N+b+j,N+b+i],-1)])); P=lambda S:(lambda T_:(setattr(T_,'V',T_.V+[0,.0,1.345]),T_)[1])(rot(S,.10,.0)); k.a(P(S),'#FFC83A','or'); k.a(P(tube(cercle(r+.006,90,(0,0,.012),(0,0,1)),.024,10)),'#FFC83A','or')
        for i in range(n): b=TAU*i/n; k.a(P(boule(.034,((r*1.14)*math.cos(b),(r*1.14)*math.sin(b),.225),16,11)),['#F03A3A','#2F6BFF'][i%2],'brillant'); b+=PI/n; k.a(P(boule((.026,.026,.030),((r+.018)*math.cos(b),(r+.018)*math.sin(b),.060),14,10)),['#2F6BFF','#F03A3A'][i%2],'brillant')
    return k
def arr2(p,r=.014,n=4): return arrondir(p,r,n)
def rr1(l,h,r,n=8): return np.concatenate([np.stack([sx*(l/2-r)+r*np.cos(t),sy*(h/2-r)+r*np.sin(t)],-1) for sx,sy,a in ((1,1,0),(-1,1,PI/2),(-1,-1,PI),(1,-1,1.5*PI)) for t in [np.linspace(a,a+PI/2,n)]])
def boite2(l,p,h,r=.03,n=6):  # boîte aux arêtes rondes, centrée
    B=rr1(l,p,min(r,l*.49,p*.49),n); m=len(B); N=nrm(np.roll(B,-1,0)-np.roll(B,1,0)); N=np.stack([N[:,1],-N[:,0]],-1); a=np.linspace(0,PI/2,n); pr=[(-r+r*math.sin(x),-h/2+r-r*math.cos(x)) for x in a]+[(-r+r*math.cos(x),h/2-r+r*math.sin(x)) for x in a]; V=np.concatenate([np.c_[B+N*d,np.full(m,z)] for d,z in pr]); F=grille(len(pr),m)[:,::-1]; F=np.vstack([F[:,[0,1,2]],F[:,[0,2,3]]]); i=np.arange(m); j=(i+1)%m; V=np.vstack([V,[[0,0,-h/2],[0,0,h/2]]]); k=(len(pr)-1)*m; c=len(V); return Su(V,np.vstack([F,np.stack([np.full(m,c-2),j,i],-1),np.stack([np.full(m,c-1),k+i,k+j],-1)]))
