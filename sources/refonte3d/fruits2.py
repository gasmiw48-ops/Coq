# DIX-SEPT FRUITS DE PLUS (28 décembre) : même atelier, mêmes matières ; chacun montre son nom et son pouvoir (vue de face : -y ; haut : z)
import fr_outils; from fr_outils import *; from fruits import F,fruit,sur,tige,boules,flamme,anneau,oeil2,plume3
CUIR='#8A451C'
def rr(w,h,r,n=5): return np.array([(cx+r*math.cos(a),cy+r*math.sin(a)) for cx,cy,a0 in ((w/2-r,h/2-r,0),(-w/2+r,h/2-r,PI/2),(-w/2+r,-h/2+r,PI),(w/2-r,-h/2+r,1.5*PI)) for a in np.linspace(a0,a0+PI/2,n)])
def coeur(e=1.,n=44): t=np.linspace(0,TAU,n,endpoint=False); return np.stack([16*np.sin(t)**3,13*np.cos(t)-5*np.cos(2*t)-2*np.cos(3*t)-np.cos(4*t)+2.5],-1)*e/17.
def etoile(a,b,n=5,t=PI/2): return np.array([((a if i%2==0 else b)*math.cos(t+i*PI/n),(a if i%2==0 else b)*math.sin(t+i*PI/n)) for i in range(2*n)])
def plan(P,p=(0,0,0),d=(0,-1,0),t=0.): P=np.asarray(P,float); return np.c_[P,np.zeros(len(P))]@repere(d,t).T+np.asarray(p,float)
def boucle(P,e,k=8,**o): P=np.asarray(P,float); return tube(np.vstack([P,P[:1]]),e,k,**o)
def trait(f,P,e=.022,c='#5A1020',n=18,fin=.35): t=np.linspace(-1,1,n); f.a(tube(cb(P,n),e*(1-(1-fin)*np.abs(t)**2.5),8),c,.3,0,.6)
def brille(f,x,z,r,c='#FFF0B0',y=-.45,force=1.2): f.l(pose(plaque(etoile(r,r*.27,4),.014,.004),(x,y,z),(0,-1,0)),c,force)
def joue(f,p,d,r=.09,c='#F0607A'): f.a(pose(boule((r,r*.62,r*.30),(0,0,0),14,9),p,d),c,.5,0,.2)
def carte(f,p,d=(0,-1,0),t=0.,e=1.,face=False):  # une petite carte du jeu : dos bleu nuit et or, ou un as de cœur
    q=lambda S:pose(S,p,d,t,e); f.a(q(plaque(rr(.62,.88,.085),.036,.010)),'#FFF8E8',.22,0,1.)
    if face: f.a(q(dep(plaque(coeur(.20),.016,.005),0,-.01,.034)),'#E01A34',.14,0,1.); [f.a(q(dep(plaque(coeur(.052,24)*[1,s],.010,.003),-.215*s,.33*s,.034)),'#E01A34',.2,0,.8) for s in (1,-1)]
    else: f.a(q(dep(plaque(rr(.50,.76,.05),.014,.004),0,0,.034)),'#1B2C80',.18,0,1.,4); f.os(q(boucle(np.c_[rr(.43,.69,.035),np.full(20,.052)],.010,6))); f.os(q(dep(plaque(np.array([(0,-.19),(.13,0),(0,.19),(-.13,0)]),.016,.006),0,0,.046)))
def couronne(f,p=(0,0,0),r=.5,h=.40,n=8,ev=1.22,c='#FFC34D',pl=(1,1)):  # couronne à pointes, boules et pierres
    A=np.linspace(0,TAU,n*12,endpoint=False); T=np.abs(np.mod(A*n/TAU,1)-.5)*2; z=h*(.46+.54*(1-T)**1.0); L=[]
    for q,k in ((1.,0),(1.+(ev-1)*.45,.45),(ev,1.),(ev-.055,1.),(.93,0)): L.append(np.stack([r*q*np.cos(A)*pl[0],r*q*np.sin(A)*pl[1],z*k if k==1. else np.full(len(A),h*k)],-1))
    f.a(dep(Su(np.concatenate(L),grille(5,len(A))),*p),c,.15,1.,0.,2)
    for i in range(n):
        a=TAU*(i+.5)/n; f.os(boule(h*.115,np.array([r*ev*math.cos(a)*pl[0],r*ev*math.sin(a)*pl[1],h*1.05])+p,12,9)); b=TAU*i/n; q=np.array([r*1.055*math.cos(b)*pl[0],r*1.055*math.sin(b)*pl[1],h*.215]); f.a(pose(boule((h*.12,h*.15,h*.07),(0,0,0),12,8),q+p,(math.cos(b),math.sin(b),-.15)),['#E01A34','#1F6FE0','#12A86A'][i%3],.04,0,1.)
    f.os(dep(anneau(r*1.0,h*.055,n*8,8,(0,0,h*.03),rx=pl[0],ry=pl[1]),*p)); f.os(dep(anneau(r*1.09,h*.035,n*8,8,(0,0,h*.42),rx=pl[0],ry=pl[1]),*p))
def nuage(f,p,e=1.,c1='#E4ECFF',c2='#FFFFFF',g=0):
    for x,y,z,r in ((0,0,0,.20),(-.22,.02,-.04,.14),(.23,.0,-.03,.15),(.09,-.04,.10,.15),(-.10,.03,.09,.13),(.38,.02,-.06,.09),(-.36,.02,-.07,.08)): b=boule((r,r*.8,r*.86),(x,y,z),14,10); f.a(dep(b,*p,e=e),mx(c1,c2,ss(-.12,.16,b.V[:,2])),.9,0,0)
def zed(e): return np.array([(-.5,.5),(.5,.5),(.5,.30),(-.14,-.30),(.5,-.30),(.5,-.5),(-.5,-.5),(-.5,-.30),(.14,.30),(-.5,.30)])*e

@fruit
def fr_mira():  # mirabelle voyageuse : bouclée comme une valise, des autocollants, et l'avion qui part
    f=Fr(); R=np.array([1.02,.92,.96]); s=globe(84,56,lambda d,A,E:d*R*(1-.05*np.exp(-(np.abs(np.mod(A+PI/2+PI,TAU)-PI)/.14)**1.5)*np.sin(E)**.5)[:,None]); n=br(s.d,15.,3,2); k=ss(.0,1.,s.d[:,0]*.75+s.d[:,2]*.35+.25*(br(s.d,2.2,5)-.5)); c=mx('#F0A019','#FFE06A',.55+.45*s.d[:,2]); c=mx(c,'#F2602E',k*.65); c=mx(c,'#B83A1A',ss(.70,.80,n)*k*.8); f.a(s,c,.24,0,1.,4)
    for x in (-.50,.50):  # les sangles de cuir et leurs boucles d'or
        r=math.sqrt(1-(x/1.02)**2); a=np.linspace(0,TAU,80,endpoint=False); P=np.stack([np.full(80,x),-np.cos(a)*.92*r*1.012,np.sin(a)*.96*r*1.012],-1); f.a(boucle(P,.024,12,plat=4.0,haut=(1,0,0)),CUIR,.42,0,.5,1)
        for dx in (-.066,.066): f.a(boucle(P*[1,1.030,1.030]+[dx,0,0],.0075,5),'#FFDFA0',.6,0,.1)
        q=np.array([x,-.92*r*1.05,.02]); f.os(tube(np.vstack([plan(rr(.31,.24,.05),q,(0,-1,.03)),plan(rr(.31,.24,.05),q,(0,-1,.03))[:1]]),.026,8)); f.os(tube([q+[0,-.02,-.12],q+[0,-.03,.12]],.016,8))
    P=cb([(-.30,0,.88),(-.31,0,1.10),(-.17,0,1.27),(.17,0,1.27),(.31,0,1.10),(.30,0,.88)],40); f.a(tube(P,.062,12),CUIR,.4,0,.6,1)
    for x in (-.30,.30): f.os(pose(rev([(.125,0),(.125,.05),(.085,.085),(1e-3,.085)],20),(x,0,.885),(x*.35,0,1))); f.os(anneau(.066,.020,24,7,(x*1.03,0,1.06),(x*-.1,0,1)))
    def auto(az,l,q,c1,S,c2):
        f.a(sur(plaque(rond2(q,30),.020,.007),1.0,az,l,R),'#FFFBF0',.35,0,.6); f.a(sur(dep(plaque(rond2(q*.84,30),.010,.004),0,0,.017),1.0,az,l,R),c1,.3,0,.8); f.a(sur(dep(plaque(S*q,.012,.004),0,0,.026),1.0,az,l,R),c2,.3,0,.8)
    AV=np.array([(0,.68),(.10,.42),(.12,.16),(.62,-.14),(.62,-.28),(.12,-.12),(.08,-.42),(.24,-.56),(.24,-.66),(0,-.58),(-.24,-.66),(-.24,-.56),(-.08,-.42),(-.12,-.12),(-.62,-.28),(-.62,-.14),(-.12,.16),(-.10,.42)])
    auto(.02,-.36,.235,'#1F7FE0',etoile(.60,.36,8),'#FFD23A'); auto(-.02,.34,.195,'#E0243A',AV,'#FFFFFF'); auto(-1.02,.10,.19,'#12A08A',coeur(.52),'#FFF3D0'); auto(1.04,-.22,.20,'#7A3BD0',etoile(.62,.26),'#FFE28A')
    f.fe((.30,.14,.92),(.85,.10,.50),.3,1.,L=.50,l=.17)
    A=np.array([1.02,-.42,1.02]); D=np.array([.74,-.30,.42]); B=[(rot(rev(cb([(1e-3,-.52,0),(.055,-.46,0),(.095,-.24,0),(.10,.12,0),(.075,.36,0),(1e-3,.50,0)],22)[:,:2],16),y=PI/2),'#FFFFFF'),(dep(plaque(np.array([(.16,0),(-.10,.66),(-.24,.66),(-.12,0),(-.24,-.66),(-.10,-.66)]),.035,.010),0,0,-.02),'#E9EFFB'),(dep(plaque(np.array([(-.34,0),(-.48,.24),(-.56,.24),(-.50,0),(-.56,-.24),(-.48,-.24)]),.026,.008),0,0,0),'#E9EFFB'),(dep(rot(plaque(np.array([(-.30,.05),(-.52,.32),(-.60,.32),(-.50,.05)]),.026,.008),x=PI/2),0,.013,0),'#E0243A')]
    for S,c in B: f.a(axe(S,A,D,-.35,.62),c,.12,0,1.)
    for i in range(9): t=i/9.; f.l(boule(.030*(1-.55*t),(A[0]-.34-.52*t,-.42-.02*i*.3,A[2]-.16-.20*t+.30*t*t),8,6),'#FFFFFF',1.3)
    return f
@fruit
def fr_duri():  # durian puant : la coque de pointes s'ouvre, la puanteur monte, même la mouche hésite
    f=Fr(); R=np.array([.88,.82,.98])
    def ouv(d): u=np.arctan2(d[:,0],-d[:,1]); l=np.arcsin(np.clip(d[:,2],-1,1)); return np.where(np.abs(l)<1.12,np.abs(u-.04-.10*np.sin(l*2))/(.56*np.cos(np.clip(l/1.12,-1,1)*PI/2)**.8+.02),9.)
    def co(d,A,E): k=ss(1.06,.86,ouv(d)); co.k=k; return d*R*(1-.20*k)[:,None]
    s=globe(110,74,co); f.a(s,mx(mx('#5E6E1A','#93A032',br(s.d,5.,3)),'#FFF2C8',ss(.15,.6,co.k)),.42,0,.4,4)
    for i,d in enumerate(fib(250,.3)):
        if ouv(d[None])[0]<1.14: continue
        n=nrm(d/R); S=rev([(.118,-.05),(.082,.045),(.040,.135),(1e-3,.225)],6); f.a(pose(S,d*R*.985,nrm(n+[0,0,.10]),i*1.1),deg(np.repeat([0,.35,.7,1.],6),(0,'#5F6F1C'),(.5,'#A3AE3A'),(1,'#F0E68C')),.38,0,.5,dur=True)
    l=np.linspace(-1.08,1.08,46); w=.56*np.cos(l/1.12*PI/2)**.8+.02; E=[]
    for q in (1,-1): u=.04+.10*np.sin(l*2)+q*w; E.append(np.stack([np.cos(l)*np.sin(u),-np.cos(l)*np.cos(u),np.sin(l)],-1)*R*1.01)
    f.a(boucle(np.vstack([E[0],E[1][::-1]]),.034,8),mx('#D8CF7A','#FFF6D0',.5),.35,0,.6)
    for x,z,r in ((.02,.46,.235),(.10,-.02,.275),(-.02,-.48,.225)): b=globe(34,24,lambda d,A_,E_:d*[r,.24,r*1.06]*(1+.05*np.cos(3*A_+z*9))[:,None]); f.a(dep(b,x,-.60,z),mx('#F0A81E','#FFE36A',.5+.5*b.d[:,2]),.14,0,1.,4)
    tige(f,(0,0,.93),.56,.085,.05,'#6A561E')
    P=np.array([.045,-.05,1.23]); t0=.12  # la pince à linge, vue de face, mord la tige
    for q in (1,-1): B=plaque(np.array([(-.26,.010),(-.13,.010),(-.085,.062),(.030,.062),(.075,.010),(.36,.010),(.86,.10),(.86,.205),(.40,.190),(-.10,.180),(-.26,.115)])*[1,q],.17,.016); f.a(pose(dep(B,0,0,-.085),P,(0,-1,0),t0),mx('#C98A42','#F6D49A',.62+.30*q),.55,0,.2,1)
    a=np.linspace(0,TAU,30,endpoint=False); u=repere((0,-1,0),t0); W3=lambda L:np.asarray(L,float)@u.T+P
    for h in (.095,.115): f.ac(boucle(W3(np.stack([.24+.082*np.cos(a),.082*np.sin(a),0*a+h],-1)),.017,7),'#E4EAF4',.12)
    for q in (1,-1): f.ac(tube(W3([(.24-.07,.05*q,.105),(.10,.150*q,.105),(.10,.205*q,.09),(.10,.215*q,-.05)]),.016,7),'#E4EAF4',.12)
    for i,(x,z,h,a) in enumerate(((-1.16,.02,.98,.085),(-.90,.42,.98,.085),(1.12,-.10,.98,.085),(1.36,-.46,.98,.085))): t=np.linspace(0,1,40); Q=np.stack([x*(1+.06*t)+a*np.sin(t*11+.4),np.full(40,-.40),z+h*t],-1); f.l(tube(Q,.056*np.sin(PI*np.clip(t*.94+.03,0,1))**.6+.003,8,.6),deg(np.concatenate([np.repeat(t,8),[0,1]]),(0,'#7FBF1E'),(.5,'#B8F03A'),(1,'#E6FF9A')),.95)
    for p,e in (((-.62,-.5,1.40),1.),((1.06,-.5,1.12),.85)):
        p=np.array(p); f.a(boule((.075*e,.062*e,.062*e),p,12,9),'#1A1626',.12,0,1.); f.a(boule(.046*e,p+[-.075*e,-.02,.02],10,7),'#C8202E',.1,0,1.)
        for q in (-1,1): f.a(axe(feuille(.17*e,.055*e,.1,.1,8,.006),p+[0,0,.04*e],(.45,q*.55-.1,.80)),'#DDEBFF',.1,0,1.)
    return f
@fruit
def fr_kumq():  # kumquat minuscule : si petit qu'il tient dans un dé à coudre
    f=Fr(); r=lambda z:np.interp(z,[-1.0,-.84,.02],[.50,.56,.70]); S=rev([(1e-3,-1.05),(.40,-1.05),(.50,-1.0),(.56,-.86),(.70,.02),(.745,.05),(.755,.13),(.72,.17),(.66,.15),(.64,.05),(.50,-.76),(1e-3,-.78)],72); f.a(S,'#EEF2F8',.30,.82,.3,2)
    for j in range(6):
        z=-.80+j*.115
        for i in range(24): a=TAU*(i+.5*(j%2))/24; q=np.array([r(z)*math.cos(a),r(z)*math.sin(a),z]); f.a(pose(boule((.028,.028,.010),(0,0,0),9,6),q*[1.001,1.001,1],(math.cos(a),math.sin(a),-.15)),'#3E4658',.22,.8,0.,2)
    f.os(anneau(.752,.032,80,9,(0,0,.10))); f.os(anneau(.665,.020,80,8,(0,0,-.13)))
    C=np.array([0,0,.60]); s=globe(72,50,lambda d,A,E:d*[.56,.55,.64]*(1-.022*ss(.55,.76,br(d,13.,2,2)))[:,None]); f.a(dep(s,*C),mx(mx('#F06A0C','#FFA02A',.5+.5*s.d[:,2]),'#D85A08',ss(.5,.76,br(s.d,13.,2,2))*.6),.22,0,1.,4)
    for x in (-1,1): oeil2(f,(x*.195,-.505,.70),(x*.30,-1,.12),.118,e=1.15); joue(f,(x*.36,-.415,.52),(x*.8,-1,-.1),.075)
    trait(f,[(-.085,-.555,.545),(0,-.565,.500),(.085,-.555,.545)],.020,'#7A2408'); f.a(boule((.05,.05,.03),(0,0,1.235),12,8),'#3F7A2A',.5,0,.3); tige(f,(0,0,1.24),.17,.035,.05,'#5A6A24')
    f.fe((.02,-.02,1.28),(.90,-.30,.42),.3,1.,L=.52,l=.17); f.fe((.0,-.02,1.28),(-.86,-.36,.34),-.3,1.,L=.46,l=.15)
    N0,N1=np.array([1.12,-.34,-1.05]),np.array([.86,-.30,1.02]); t=np.linspace(0,1,30); f.ac(tube(N0+(N1-N0)*t[:,None],np.interp(t,[0,.10,.8,1],[.003,.026,.034,.030]),10),'#E4EAF4',.08); d=nrm(N1-N0); a=np.linspace(0,TAU,28,endpoint=False); f.ac(boucle(N1+d*.10+np.outer(np.cos(a)*.13,d)+np.outer(np.sin(a)*.048,[1,0,.1]),.022,8),'#E4EAF4',.08)
    Q=cb([N1+d*.10+[0,.05,0],N1+d*.10+[.06,-.10,-.04],(1.12,-.42,.62),(.86,-.62,.20),(1.06,-.60,-.30),(.66,-.80,-.52),(0,-.86,-.46),(-.60,-.62,-.56),(-.92,-.20,-.70),(-1.14,-.30,-.98),(-.84,-.52,-1.04)],120); q=Q.copy(); f.a(tube(q,.019,7),'#E01A34',.5,0,.4)
    return f
@fruit
def fr_nois():  # noisette cachette : la coque s'ouvre comme un coffre, une carte s'y cache
    f=Fr(); p=cb([(1e-3,-.98,0),(.44,-.94,0),(.77,-.66,0),(.92,-.22,0),(.91,.14,0),(.80,.48,0),(.56,.78,0),(.26,.98,0),(.07,1.10,0),(1e-3,1.13,0)],70)[:,:2]; zc=.16; rc=float(np.interp(zc,p[:,1],p[:,0])); H=np.array([0,rc*.96,zc]); an=-.66
    def bois(S): a=np.arctan2(S.V[:,1],S.V[:,0]); v=br(np.stack([np.cos(a)*7,np.sin(a)*7,S.V[:,2]*.7],-1),1.,3); return mx(mx('#7A3E14','#C98440',ss(.25,.75,v)),'#F0C98A',ss(-.62,-.90,S.V[:,2])*.75+ss(.95,1.12,S.V[:,2])*.4)
    b=rev(np.vstack([p[p[:,1]<zc],[(rc,zc)]]),84); f.a(b,bois(b),.30,0,.9,1); f.os(anneau(rc*.985,.045,84,10,(0,0,zc))); f.a(rev([(1e-3,-.12),(.60,-.08),(.80,.05),(rc*.96,zc+.02)],64),'#8A1230',.8,0,.1)
    def couvercle(S): return dep(rot(dep(S,*(-H)),x=an),*H)
    L=rev(np.vstack([[(rc,zc)],p[p[:,1]>zc]]),84); f.a(couvercle(L),bois(L),.30,0,.9,1); f.os(couvercle(anneau(rc*.985,.045,84,10,(0,0,zc+.03)))); I=rev([(rc*.95,zc+.02),(.74,zc+.16),(.40,zc+.30),(1e-3,zc+.36)],64); f.a(couvercle(I),'#A31A3C',.8,0,.1)
    carte(f,(.20,.16,.56),(.14,-1,.22),-.26,.98); carte(f,(-.10,-.10,.54),(-.10,-1,.16),.16,1.04,True)
    for x in (-.34,.34): f.os(tube(cb([H+[x,-.02,-.16],H+[x,.07,0],H+[x,.02,.14]],12),.045,8))
    q=np.array([0,-rc*.99,zc-.20]); f.os(pose(plaque(rr(.36,.32,.07),.15,.030),q,(0,-1,-.04))); f.a(pose(boule((.040,.040,.012),(0,.03,.155),12,8),q,(0,-1,-.04)),'#2A1408',.4,0,.2); f.a(pose(dep(plaque(np.array([(-.018,0),(.018,0),(.032,-.10),(-.032,-.10)]),.010,.003),0,.03,.150),q,(0,-1,-.04)),'#2A1408',.4,0,.2)
    a=np.linspace(0,PI,18); f.ac(tube(np.vstack([[(q[0]+.105,q[1]-.075,q[2]+.13)],np.stack([q[0]+.105*np.cos(a),np.full(18,q[1]-.075),q[2]+.24+.105*np.sin(a)],-1),[(q[0]-.105,q[1]-.075,q[2]+.20)]]),.030,9))
    for i in range(11): a=TAU*i/11+.14; d=np.array([math.cos(a),math.sin(a),0]); F_=feuille(.74,.29,.34,.35,14,.018,dents=.28,bout=.62); f.a(axe(F_,d*(.52+.03*(i%2))+[0,0,-.97],d*.62+[0,0,.80],PI),mx(mx('#3F8E2E','#8CCB45',F_.t),'#2C6A22',F_.y*.4),.42,0,.4,5)
    return f
@fruit
def fr_anan():  # ananas couronné : écailles d'or, couronne royale, l'air très satisfait
    f=Fr(); R=np.array([.76,.74,.94]); s=globe(60,44,r=R); f.a(s,mx('#D98A12','#F8C23A',.5+.5*s.d[:,2]),.34,0,.7,4)
    for j in range(11):
        z=-.90+j*.165; q=math.sqrt(max(.02,1-z*z)); m=max(6,int(round(15*q)))
        m=15 if q>.62 else m
        for i in range(m):
            a=TAU*(i+.5*(j%2))/m; p=np.array([q*math.cos(a),q*math.sin(a),z]); P=p*R
            if P[1]<-.40 and abs(P[0])<.44 and -.16<P[2]<.36: continue
            n=nrm(p/R); e=(q*TAU*.75/m)/.30; S=rev([(.158,-.02),(.128,.045),(.050,.075),(.030,.10),(1e-3,.125)],4); f.a(pose(S,P*.985,n,0,(e,1.02,1.)),deg(np.repeat([0,.35,.72,.88,1.],4),(0,'#8A4A08'),(.35,'#F2A81E'),(.72,'#FFD75A'),(1,'#6A8A1E')),.26,0,.9,dur=True)
    for x in (-1,1): oeil2(f,(x*.205,-.715,.17),(x*.26,-1,.10),.135,e=1.12); joue(f,(x*.40,-.60,-.03),(x*.7,-1,-.05),.075,'#F2683A'); trait(f,[(x*.10,-.745,.355),(x*.21,-.735,.405),(x*.33,-.685,.375)],.026,'#6A3408')
    trait(f,[(-.13,-.755,-.055),(0,-.775,-.115),(.13,-.755,-.055)],.024,'#7A2E0A')
    for k,(n,h,L,e) in enumerate(((6,.95,.98,.16),(8,.62,.92,.17),(9,.26,.72,.16))):
        for i in range(n): a=TAU*(i+.5*(k%2))/n+.2; F_=feuille(L,e,.10+.16*k,.42,14,.018,bout=.52); f.a(axe(F_,(.13*math.cos(a),.13*math.sin(a),1.02),(math.cos(a),math.sin(a),h*2.6)),mx(deg(F_.t,(0,'#1E7A4A'),(.6,'#3FAE5A'),(1,'#B6E05A')),'#17603A',F_.y*.35),.30,0,.8,5)
    couronne(f,(0,0,.76),.50,.44,8,1.20); A=np.linspace(0,TAU,27)[:-1]
    for i,a in enumerate(A): f.a(boule(.080,(.515*math.cos(a),.505*math.sin(a),.745),9,7),'#FFFDF6',.9,0,0); (i%3==1) and f.a(boule((.022,.022,.034),(.590*math.cos(a),.580*math.sin(a),.735),6,5),'#1A1420',.8,0,0)
    for x,z,r in ((-1.02,.98,.085),(1.0,1.18,.07),(1.06,-.30,.06)): brille(f,x,z,r,'#FFE9A0')
    return f
@fruit
def fr_frai():  # fraise Cupidon : un cœur, des ailes, une flèche d'or
    f=Fr()
    def H(d): x,y,z=d[...,0],d[...,1],d[...,2]; k=1-.40*np.maximum(0,-z)**1.6; return np.stack([1.02*x*k,.70*y*(1-.25*np.maximum(0,-z)**2),.86*z+.56*np.sqrt(np.abs(x)+.015)*(1-.55*np.maximum(0,-z))-.30-.14*np.maximum(0,-z)**4],-1)
    s=globe(100,70,lambda d,A,E:H(d)); f.a(s,mx(mx('#B80A20','#F0263A',.55+.45*s.d[:,2]),'#FF7A6A',ss(.25,.9,-s.d[:,1]*.45-s.d[:,0]*.5+s.d[:,2]*.45)*.45),.14,0,1.,4)
    for d in fib(150,.2):
        if d[2]>.86: continue
        p=H(d); e=.01; T=nrm(np.cross(H(nrm(d+[0,0,e]))-p,H(nrm(d+np.cross(d,[0,0,1.])*e))-p)); T=T if T@d>0 else -T; f.a(pose(boule((.022,.034,.014),(0,0,0),8,6),p+T*.004,T),'#FFD766',.25,.35,.8)
    f.a(boule((.13,.13,.07),(0,0,.68),12,8),'#3F8A2E',.5,0,.3); tige(f,(0,0,.78),.36,.055,.10,'#4E8A2E')
    for i in range(7): a=TAU*i/7+.3; f.fe((0,0,.70),(math.cos(a)*.9,math.sin(a)*.9,.50),0,1.,L=.62,l=.19,c=.40,c1='#46B04A',c2='#1E7A36')
    for x in (-1,1):
        for i in range(6): plume3(f,(x*.74,.16+.03*i,.22-.075*i),(x*(.66+.06*i),.10,.72-.24*i),.86-.075*i,.150,['#FFFFFF','#FFFFFF','#FFF4F8','#FFECF3','#FFE4EE','#FFDCE8'][i],['#FFFFFF','#FFF2F6','#FFE2EC','#FFD2E0','#FFC4D6','#FFB8CE'][i],x*1.25,.18)
        f.a(dep(globe(20,14,r=(.15,.22,.26)),x*.76,.12,.10),'#FFF6FA',.5,0,.5)
    A,B=np.array([-1.42,-.46,-.10]),np.array([1.40,.02,-.66]); D=nrm(B-A); f.os(tube([A,A+(B-A)*.33,A+(B-A)*.66,B],.034,10),ru=.12); f.a(axe(rot(plaque(coeur(.20)*[1,1],.075,.026),z=PI/2),B-D*.02-np.array([0,.03,0]),D,PI/2),'#FF3A5A',.10,.1,1.)
    for i in range(3):
        for j in range(4): t=TAU*i/3+.5; u=nrm(np.cross(D,[0,1.,0])); w=np.cross(D,u); q=u*math.cos(t)+w*math.sin(t); F_=feuille(.24,.060,.05,.1,8,.012,bout=.6); f.a(axe(F_,A+D*(.02+.085*j),q*.8-D*.62),mx('#FFFFFF','#FF5A78',(j%2)*1.*np.ones(len(F_.V))),.35,0,.6)
    f.a(boule(.05,A,10,7),'#FF5A78',.2,0,1.)
    for x,z,r in ((-.95,1.12,.105),(.98,1.18,.085),(.02,1.42,.07)): f.l(pose(plaque(coeur(r,30),.03,.010),(x,-.35,z),(0,-1,0),.15*x),'#FF6A8E',1.1)
    return f
@fruit
def fr_papa():  # papaye voleuse : le bandeau sur les yeux, un cadeau pas vraiment gratuit
    f=Fr(); p=cb([(1e-3,-1.05,0),(.44,-.99,0),(.77,-.60,0),(.83,-.18,0),(.68,.30,0),(.50,.66,0),(.37,.90,0),(.17,1.05,0),(1e-3,1.07,0)],70)[:,:2]; O=np.array([-.10,-.36]); rz=lambda z:np.interp(z,p[:,1],p[:,0]); D=.88
    A=np.linspace(0,TAU,110,endpoint=False); T,U=np.meshgrid(np.arange(len(p)),A,indexing='ij'); X=p[T,0]*np.cos(U); Y=p[T,0]*np.sin(U)*D; Z=p[T,1]; e=np.where(Y<0,np.hypot((X-O[0])/.44,(Z-O[1])/.50),9); k=ss(1.04,.80,e); V=np.stack([X*(1-.0*k),Y+.24*k,Z],-1).reshape(-1,3); s=Su(V,grille(len(p),110)[:,::-1]); e=e.ravel(); n=br(V,2.2,4)
    c=mx('#FF8A1E','#FFC23A',.35+.5*n+.2*V[:,2]); c=mx(c,'#6FB03A',ss(.30,.98,V[:,2]+.35*(n-.5))*.9); c=mx(c,'#FFD79A',ss(1.10,1.0,e)); c=mx(c,'#FF6A2E',ss(1.0,.88,e)); c=mx(c,'#D8401A',ss(.85,.35,e)); f.a(s,c,.22,0,1.,4)
    rng=np.random.default_rng(4); L=[]
    for _ in range(900):
        q=rng.uniform(-1,1,2)*[.36,.41]
        if np.hypot(q[0]/.36,q[1]/.41)<1 and all(np.hypot(*(q-w))>.088 for w in L): L.append(q)
    for i,q in enumerate(L): x,z=O+q; y=-math.sqrt(max(.01,1-(x/rz(z))**2))*rz(z)*D+.20; f.a(boule((.056,.050,.060),(x,y-.02*(i%2),z),12,8),'#17141C' if i%4 else '#2E2A38',.06,0,1.)
    m=[(z,rz(z)*1.035) for z in np.linspace(.24,.62,8)]; b=rev([(m[0][1]*.97,m[0][0]-.015)]+[(r,z) for z,r in m]+[(m[-1][1]*.96,m[-1][0]+.015)],90); b.V[:,1]*=D; b.V[:,2]+=.03*np.cos(np.arctan2(b.V[:,1],b.V[:,0])*2); f.a(b,'#17121F',.55,0,.4)
    for x in (-1,1):
        z=.43; r=rz(z)*1.03; y=-math.sqrt(1-(x*.225/r)**2)*r*D; oeil2(f,(x*.225,y+.005,z),(x*.36,-1,.10),.135,e=.92); trait(f,[(x*.09,y-.055,z+.135),(x*.22,y-.050,z+.165),(x*.36,y+.030,z+.150)],.024,'#17121F'); f.a(axe(feuille(.44,.095,.25,.2,10,.02,bout=.8),(.56,.16,.44),(.80,.20*x-.12,-.18-.36*(x+1)/2)),'#17121F',.55,0,.3)
    f.a(boule((.085,.10,.085),(.575,.12,.43),12,9),'#2A2236',.5,0,.4); trait(f,[(-.13,-.535,.145),(.02,-.565,.105),(.17,-.525,.175)],.022,'#7A2408')
    f.a(rev([(.12,1.02),(.13,1.07),(.09,1.12),(1e-3,1.12)],20),'#7A5A24',.7,0,.1); f.fe((.05,-.02,1.10),(.85,-.3,.45),.3,1.,L=.56,l=.18); f.fe((-.02,0,1.10),(-.7,-.3,.6),-.3,.8,L=.5,l=.17)
    q=np.array([.80,-.66,-1.04]); G=lambda S:dep(rot(S,z=.38),*q)  # le cadeau
    f.a(G(plaque(rr(.54,.50,.04),.42,.02)),'#7A2BC4',.22,0,1.,4); f.a(G(dep(plaque(rr(.60,.56,.05),.13,.02),0,0,.40)),'#8F3BDC',.20,0,1.,4)
    for w,h in ((.62,.13),(.13,.58)): f.os(G(dep(plaque(rr(w,h,.02),.545,.010),0,0,-.004)),ru=.2)
    for x in (-1,1): a=np.linspace(0,TAU,26,endpoint=False); f.os(G(boucle(np.stack([x*(.15-.15*np.cos(a)),.0*a,.60+.10*np.sin(a)+.05*(1-np.cos(a))],-1),.030,8,plat=1.7,haut=(0,1,0))),ru=.2)
    f.os(G(boule((.055,.055,.05),(0,0,.575),10,8)),ru=.2); return f
@fruit
def fr_lime():  # citron vert acide : il bouche une fiole où une couronne se dissout
    f=Fr(); f.vitre=('#CFFFD0',.42)
    G=[(1e-3,-1.10),(.86,-1.10),(.96,-1.04),(.97,-.95),(.90,-.80),(.42,-.02),(.34,.14),(.33,.32),(.42,.36),(.42,.42)]; q=cb([(a,b,0) for a,b in G],60)[:,:2]; f.w(rev(q,64),'#D8FFE0',.34)
    N=lambda z:np.interp(z,[-1.04,-.95,-.80,-.30],[.86,.88,.82,.52]); z=np.linspace(-1.04,-.36,18); lq=rev(np.vstack([[(1e-3,-1.04)],np.stack([N(z)*.985,z],-1),[(N(-.36)*.96,-.345),(1e-3,-.345)]]),64); f.l(lq,deg(lq.V[:,2],(-1.04,'#2E9A10'),(-.7,'#6ADB1A'),(-.36,'#D4FF4A')),.62)
    rng=np.random.default_rng(5)
    for i in range(34):
        z=rng.uniform(-.98,-.36); a=rng.uniform(PI+.2,TAU-.2); r=N(z)*1.0; f.l(boule(.018+.030*rng.random(),(r*math.cos(a)*.98,r*math.sin(a)*1.0,z),8,6),'#F2FFB0',1.05)
    for x,z,r in ((.06,-.18,.055),(-.10,-.05,.040),(.05,.12,.036),(-.05,.24,.028)): f.l(boule(r,(x,-.12,z),9,7),'#E8FF9A',.9)
    g=Fr(); couronne(g,(0,0,0),.34,.36,6,1.18); 
    for pc in g.o:  # la couronne penche et fond par le bas
        V=pc['V']; m=np.maximum(0,.16-V[:,2]); V[:,2]-=m*.55*(1+np.sin(V[:,0]*21)); V[:,0]*=1+m*1.6; V[:,1]*=1+m*1.6; pc['V']=dep(rot(Su(V,pc['F']),y=.30,x=.10),-.10,-.62,-.86).V; f.o.append(pc)
    for x,y,z,r in ((-.42,-.78,-.90,.05),(.30,-.80,-.95,.06),(.46,-.70,-.80,.04)): f.os(boule((r,r*.7,r*1.15),(x,y,z),10,8))
    s=globe(80,54,lambda d,A,E:np.stack([d[:,0]*.60,d[:,1]*.58,d[:,2]*.56+.12*np.sign(d[:,2])*np.abs(d[:,2])**10],-1)*(1-.020*ss(.52,.76,br(d,13.,2,2)))[:,None]); n=br(s.d,13.,2,2); C=np.array([0,-.02,.86]); f.a(dep(rot(s,y=.10),*C),mx(mx('#2F8A12','#9ADB2E',.45+.45*s.d[:,2]+.4*(br(s.d,2.4,4)-.5)),'#1E6A0E',ss(.5,.76,n)*.5),.20,0,1.,4)
    for x in (-1,1):  # les yeux plissés par l'acide
        P=[(x*.33,-.50,1.04),(x*.13,-.575,.955),(x*.34,-.51,.885)]; f.a(tube(np.vstack([np.linspace(P[0],P[1],8),np.linspace(P[1],P[2],8)[1:]]),.030,8),'#143A08',.3,0,.6); joue(f,(x*.40,-.44,.78),(x*.9,-1,-.1),.075,'#F2D23A')
    t=np.linspace(-1,1,26); f.a(tube(np.stack([t*.17,-.575+.03*t*t,.715+.028*np.sin(t*9.)],-1),.024,8),'#143A08',.3,0,.6)
    e=tige(f,(.06,0,1.42),.16,.045,.06,'#5A6A24'); f.fe((.08,-.02,1.52),(.90,-.35,.35),.3,1.,L=.56,l=.18); f.fe((.05,0,1.52),(-.75,-.30,.55),-.3,.85,L=.5,l=.16); return f
@fruit
def fr_cara():  # carambole étoilée : une tranche d'étoile, et sa traîne de comète
    f=Fr(); L5=lambda a:.56+.46*(.5+.5*np.cos(5*a))**1.25; t0=.20
    def co(d,A,E):
        a=np.arctan2(d[:,0],d[:,2]); q=np.hypot(d[:,0],d[:,2]); r=L5(a); y=d[:,1]*.50; av=ss(-.16,-.40,d[:,1]); y=np.maximum(y,-.245-.012*np.cos(q*0)); co.a,co.q,co.f=a,q,np.where(d[:,1]*.50<-.243,1.,0.); return np.stack([d[:,0]*r,y,d[:,2]*r],-1)
    el=globe(180,120,co); a,q,av=co.a,co.q,co.f; c=mx(mx('#F2C400','#FFE81E',.5+.5*np.cos(5*a)),'#A8C61E',.45*(.5-.5*np.cos(5*a))); ch=deg(q,(0,'#FFFDE0'),(.35,'#FFF7A8'),(.70,'#FFEE4A'),(1,'#FFE01E')); c=c*(1-av[:,None])+ch*av[:,None]; f.a(rot(el,y=t0),c,.10,0,1.)
    A=np.linspace(0,TAU,120,endpoint=False); K_=(.02,.22,.45,.66,.82); Fa=Su(np.concatenate([np.stack([np.sin(A)*L5(A)*k,np.full(120,-.2615),np.cos(A)*L5(A)*k],-1) for k in K_]),grille(5,120)[:,::-1]); f.l(rot(Fa,y=t0),deg(np.repeat(K_,120),(0,'#FFFBE2'),(.45,'#FFF39A'),(.70,'#FFE64A'),(.82,'#F6CE1E')),.60)   # la chair éclaire un peu
    C5=lambda k:np.stack([np.sin(A)*L5(A)*k,np.full(120,-.262),np.cos(A)*L5(A)*k],-1); f.a(rot(boucle(C5(.835),.016,6),y=t0),'#D9B400',.2,0,.9)   # le bord de la tranche et ses cinq nervures
    for i in range(5):
        a=TAU*i/5; r=np.linspace(.09,.74,10); f.a(rot(tube(np.stack([math.sin(a)*r,np.full(10,-.268),math.cos(a)*r],-1),np.interp(r,[.09,.4,.74],[.016,.026,.006]),7),y=t0),'#FFFFF2',.15,0,1.)
        for w in (-1,1): b_=a+w*.30; r=np.linspace(.16,.44,7); f.a(rot(tube(np.stack([np.sin(a+w*.30*(r-.10)/.34)*r,np.full(7,-.265),np.cos(a+w*.30*(r-.10)/.34)*r],-1),.007,5),y=t0),'#FFFBD0',.2,0,.8)
    for i in range(5):
        a=TAU*(i+.5)/5+0; p=np.array([math.sin(a)*.27,-.272,math.cos(a)*.27]); S=pose(boule((.040,.022,.088),(0,0,0),12,9),(0,0,0)); S=rot(S,y=a); f.a(rot(dep(S,*p),y=t0),'#6A3A12',.12,0,1.)
    f.l(rot(boule((.055,.02,.055),(0,-.272,0),12,8),y=t0),'#FFFDF0',.9)
    for (x0,z0,x1,z1,r,cl) in ((.10,.26,1.62,1.30,.22,('#FFF6C0','#FFD23A','#FF8A1E','#FF4E7A')),(.30,.02,1.78,.80,.17,('#FFF0A0','#FFB51F','#FF6A3A','#C23BD0')),(-.10,.40,1.08,1.60,.17,('#FFF6C0','#FFE14A','#FFA01E','#FF5A5A')),(.30,-.24,1.72,.28,.12,('#FFF0A0','#FFC22E','#FF6A6A','#8A4BE0'))):
        t=np.linspace(0,1,34); P=np.stack([x0+(x1-x0)*t,np.full(34,.34),z0+(z1-z0)*t+.10*np.sin(PI*t)],-1); T=tube(P,np.maximum(r*(1-t)**1.15,.002),12,.45,haut=(0,1,0)); f.l(T,deg(T.t,(0,cl[0]),(.3,cl[1]),(.65,cl[2]),(1,cl[3])),1.05)
    for x,z,r,k in ((-.98,.92,.115,.3),(1.26,-.52,.10,.0),(-1.12,-.44,.075,.5),(.30,1.52,.07,.2),(-.62,-1.10,.065,.1)): f.l(pose(plaque(etoile(r,r*.45),.035,.010),(x,-.30,z),(0,-1,0),k),'#FFE45C',1.15)
    return f
@fruit
def fr_phys():  # physalis lanterne : la robe de papier s'ouvre, le fruit éclaire
    f=Fr(); W=.56; f.ang=-.30
    def forme(d): q=1-.055*np.abs(np.cos(2.5*(np.arctan2(d[...,1],d[...,0])+PI/2)))**.6; z=d[...,2]; return np.stack([d[...,0]*.92*q,d[...,1]*.90*q,z*.92-.36*np.maximum(0,-z)**5+.05*np.maximum(0,z)**4],-1)
    nu,nv=130,70; az=np.linspace(-PI/2+W,-PI/2+TAU-W,nu); el=np.linspace(.03,PI-.02,nv); E,A=np.meshgrid(el,az,indexing='ij'); fer=ss(.10,.62,E)*ss(PI-.12,PI-.75,E); A2=-PI/2+PI+(A-(-PI/2+PI))*(PI-W*fer)/(PI-W); d=np.stack([np.sin(E)*np.cos(A2),np.sin(E)*np.sin(A2),np.cos(E)],-1); V=forme(d); b=ss(.0,.10,np.minimum(A-az[0],az[-1]-A)/PI); V=V*(1+.10*(1-b)*fer)[...,None]
    s5=np.abs(np.mod((A2+PI/2)*5/TAU+.5,1)-.5)*2; v1=np.exp(-((s5)/.07)**2); v2=np.exp(-((np.mod(E*4.4-s5*.75,1)-.5)/.07)**2)*ss(.04,.16,s5); v3=np.exp(-((np.mod(E*8.8+s5*1.9,1)-.5)/.10)**2)*.5*ss(.10,.3,s5); n=br(d,3.,6); C=mx(mx('#E8621A','#FFA83A',.25+.75*n),'#FFE0A0',np.clip(v1+v2*.75+v3*.55,0,1)*.85); C=mx(C,'#C23A10',ss(2.45,3.1,E)*.6)
    q=grille(nv,nu,False); f.a(Su(V.reshape(-1,3),q[:,::-1]),C.reshape(-1,3),.45,0,.5); f.a(Su((V*.975).reshape(-1,3),q),mx('#FF6E14','#FFA03A',(.3+.7*n)).reshape(-1,3),.6,0,.15)
    for k in (0,-1): f.a(tube(V[2:-2,k],.026,7),'#FFB84A',.35,0,.6)
    for i in range(1,5): a=-PI/2+TAU*i/5; e_=np.linspace(.08,PI-.08,40); d_=np.stack([np.sin(e_)*math.cos(a),np.sin(e_)*math.sin(a),np.cos(e_)],-1); f.a(tube(forme(d_)*1.004,.020,6),'#D8501A',.4,0,.5)
    b=globe(60,40,r=(.50,.50,.50)); vu=np.clip(b.d@nrm(np.array([-.12,-1.,.18])),0,1); f.l(dep(b,0,-.02,-.02),deg(vu,(0,'#D84200'),(.50,'#FF7A0E'),(.82,'#FFAE2E'),(1,'#FFE9A0')),.80); f.l(boule((.085,.03,.055),(-.17,-.475,.20),12,8),'#FFFFFF',1.4)
    f.os(rev([(.20,.90),(.215,.95),(.15,1.02),(.07,1.05),(1e-3,1.05)],30)); f.os(anneau(.10,.026,30,8,(0,0,1.155),(0,1,0))); f.a(tube(cb([(0,0,1.26),(.02,0,1.44),(.20,0,1.60),(.46,0,1.58),(.60,0,1.44)],24),np.linspace(.050,.030,24),9),'#6A4320',.55,0,.25,1); f.fe((.34,-.02,1.60),(.75,-.30,.45),.3,1.,L=.46,l=.15)
    f.os(boule((.075,.075,.070),(0,0,-1.31),14,9)); f.os(rev([(.05,-1.44),(.075,-1.40),(.05,-1.36)],16))
    for i in range(14): a=TAU*i/14; f.a(tube([(.045*math.cos(a),.045*math.sin(a),-1.42),(.062*math.cos(a),.062*math.sin(a),-1.58),(.080*math.cos(a),.080*math.sin(a),-1.74)],[.015,.013,.010],6),'#D01E34' if i%2 else '#F04A4A',.5,0,.2)
    for i in range(8): a=TAU*i/8+.2; u=np.array([math.cos(a),0,math.sin(a)]); f.l(tube([u*1.14+[0,-.15,-.05],u*(1.30+.08*(i%2))+[0,-.15,-.05]],[.020,.004],6),'#FFD27A',1.1)
    return f
@fruit
def fr_yuzu():  # yuzu chanceux : clin d'œil, fer à cheval et trèfle à quatre feuilles
    f=Fr(); R=np.array([1.0,.94,.90]); bo=lambda d:1+.055*(br(d,3.4,2,2)-.5)-.028*ss(.52,.76,br(d,15.,3,2))-.10*np.exp(-((1-d[...,2])/.05)**1.0); s=globe(110,76,lambda d,A,E:d*R*bo(d)[:,None]); n=br(s.d,15.,3,2); f.a(s,mx(mx('#F0AE0E','#FFE24A',.5+.42*s.d[:,2]+.5*(br(s.d,2.6,7)-.5)),'#D89008',ss(.5,.78,n)*.55),.26,0,.9,4)
    oeil2(f,(-.27,-.865,.26),(-.28,-1,.20),.155,e=1.12); a=np.linspace(.35,PI-.35,16); f.a(tube(np.stack([.30+.150*np.cos(a),-.905+.05*np.cos(a)*0-.0*a,.215+.085*np.sin(a)],-1),.028,8),'#3A1E08',.3,0,.6)
    for q in (2,8,13): p=np.array([.30+.150*math.cos(a[q]),-.905,.215+.085*math.sin(a[q])]); f.a(tube([p,p+[(8-q)*.008,-.02,.065]],[.015,.005],6),'#3A1E08',.3,0,.5)
    for x in (-1,1): joue(f,(x*.52,-.755,.03),(x*.7,-1,-.02),.10,'#FF8A5A')
    trait(f,[(-.13,-.925,.02),(.02,-.945,-.045),(.19,-.905,.045)],.024,'#7A2E0A')
    a=np.linspace(-1.12,PI+1.12,40); U_=np.vstack([np.stack([.300*np.cos(a),-.315*np.sin(a)],-1),np.stack([.165*np.cos(a[::-1]),-.185*np.sin(a[::-1])],-1)]); U_=np.c_[U_[:,0]*1.0,U_[:,1]]; az,la=.46,-.47   # le fer à cheval, épinglé en bas à droite
    f.os(sur(rot(plaque(U_[::-1],.085,.026),z=.30),1.0,az,la,R),ru=.13)
    for q in (-.55,.02,.60,PI-.60,PI-.02,PI+.55): c0,s0=math.cos(.30),math.sin(.30); x_,y_=.232*math.cos(q),-.250*math.sin(q); f.a(sur(dep(boule((.026,.026,.012),(0,0,0),9,6),x_*c0-y_*s0,x_*s0+y_*c0,.086),1.0,az,la,R),'#5A3408',.4,.3,.3)
    T=np.array([.05,-.10,.98]); tige(f,(.0,0,.78),.24,.040,.05,'#5A8A2E'); O=np.array([.10,-.16,1.24])   # le trèfle
    for i in range(4):
        t=PI/4+i*PI/2; u=np.array([math.cos(t),0,math.sin(t)]); q=coeur(.31,40); S=plaque(q+[0,.268],.034,.014); v=S.V.copy(); rr_=np.hypot(v[:,0],v[:,1]); v[:,2]+=.20*rr_**2*1.0-.10*np.exp(-(v[:,0]/.045)**2)*(v[:,2]>.01)*.16; S=S.copie(v); S=rot(S,z=t-PI/2); w=np.exp(-(np.abs(rr_-.32)/.050)**2); f.a(pose(S,O,(.05,-1,.16)),mx(mx('#0E6A2A','#2FA83E',ss(.1,.6,rr_)),'#A6E07A',w*.6),.26,0,.9,5)
    f.a(tube(cb([O+[0,.03,0],O+[-.02,.05,-.18],(.03,0,.86)],12),.026,7),'#3F9A3A',.4,0,.5)
    for x,z,k,e in ((-1.12,.72,.5,.150),(1.22,.62,-.4,.135),(1.10,-.72,.3,.115)):
        p=np.array([x,-.35,z]); D=nrm(np.array([k,-1,.15])); f.os(pose(rev([(1e-3,-e*.13),(e,-e*.13),(e*1.04,0),(e,e*.13),(e*.84,e*.10),(1e-3,e*.10)],32),p,D)); f.os(pose(dep(plaque(etoile(e*.52,e*.23),e*.10,e*.03),0,0,e*.08),p,D),'#FFE08A')
    return f
@fruit
def fr_poir():  # poire aveugle : le bandeau noué, elle cherche sa carte
    f=Fr(); p=cb([(1e-3,-1.0,0),(.40,-.99,0),(.78,-.72,0),(.88,-.32,0),(.74,.12,0),(.50,.46,0),(.40,.74,0),(.30,.95,0),(.12,1.05,0),(1e-3,1.03,0)],70)[:,:2]; rz=lambda z:np.interp(z,p[:,1],p[:,0]); s=rev(p,90,lambda A,T:1+.018*np.sin(3*A+1)*np.sin(PI*T)); n=br(s.V,2.3,5); m=br(s.V,17.,2,2); c=mx('#8FB82A','#E2E86A',.25+.75*n); c=mx(c,'#F0A03A',ss(.35,1.,s.V[:,0]*.8-s.V[:,1]*.35-s.V[:,2]*.25+.4*(n-.5))*.65); c=mx(c,'#7A7A1E',ss(.66,.76,m)*.6); f.a(s,c,.24,0,.9,4)
    zb=.30; H=.185; a=np.linspace(0,TAU,96,endpoint=False); L=[]
    for k,(u,e) in enumerate(((-1,.0),(-1.,.045),(-.55,.062),(0,.055),(.55,.066),(1.,.045),(1.,.0))): z=zb+u*H+.055*np.sin(a+.6)+.018*np.sin(a*5+k); r=rz(z)+e+.010*np.sin(a*9+u*6); L.append(np.stack([r*np.cos(a),r*np.sin(a),z],-1))
    V=np.concatenate(L); S=Su(V,grille(7,96)); po=np.zeros(len(V)); G=np.arctan2(V[:,1],V[:,0]); 
    for i in range(16):
        for j in (0,1): az=TAU*(i+.5*j)/16; zz=zb+(-.09+.18*j)+.055*math.sin(az+.6); po=np.maximum(po,ss(.060,.046,np.hypot((np.mod(G-az+PI,TAU)-PI)*.60,V[:,2]-zz)))
    f.a(S,'#D81E38',.62,0,.2)
    for i in range(18):
        for j in (0,1):
            az=TAU*(i+.5*j)/18; zz=zb+(-.085+.17*j)+.055*math.sin(az+.6); r=rz(zz)+.064; q=np.array([r*math.cos(az),r*math.sin(az),zz]); f.a(pose(boule((.040,.040,.010),(0,0,0),12,6),q,(math.cos(az),math.sin(az),.35)),'#FFF6EC',.6,0,.2)
    K=np.array([.66,-.10,.36]); f.a(boule((.115,.13,.12),K,14,10),'#C0162E',.6,0,.2)   # le nœud
    for d_,t_,L_,l_ in (((.86,-.20,.46),.9,.50,.17),((.95,-.25,-.10),-.6,.46,.16),((.50,-.25,-.90),.3,.72,.13),((.86,-.20,-.72),-.3,.66,.13)): F_=feuille(L_,l_,.20,.5,12,.022,bout=.60); f.a(axe(F_,K,d_,t_),mx('#D81E38','#F04A5E',F_.t*.6),.6,0,.2)
    for x in (-1,1):
        zz=.315+.055*math.sin(-PI/2+x*.36+.6); r=rz(zz)+.045; q=np.array([r*math.sin(x*.40),-r*math.cos(x*.40),zz]); f.a(pose(boule((.135,.115,.060),(0,0,0),20,12),q,(math.sin(x*.40),-math.cos(x*.40),.25)),'#E22A44',.60,0,.2)
        r2=rz(.565)+.012; P=[(r2*math.sin(x*b),-r2*math.cos(x*b),z_) for b,z_ in ((.18,.610),(.42,.590),(.70,.525))]; trait(f,P,.032,'#4A3A0E',fin=.5)
    f.a(boule((.060,.035,.070),(0,-.835,-.13),14,10),'#5A1A1A',.3,0,.5); f.a(boule((.040,.02,.030),(0,-.860,-.165),10,7),'#E8506A',.3,0,.5)
    for x in (-1,1): joue(f,(x*.30,-.755,-.06),(x*.5,-1,.05),.085,'#F0805A')
    e=tige(f,(0,0,1.05),.30,.050,.09); f.fe((.05,-.01,1.20),(.88,-.32,.36),.3,1.,L=.62,l=.20); f.fe((.03,0,1.16),(-.75,-.35,.50),-.3,.75,L=.5,l=.17)
    P=cb([(-.12,0,.23),(-.05,0,.33),(.08,0,.33),(.13,0,.22),(.06,0,.12),(.0,0,.05),(0,0,-.05)],30)
    for x,z,e,k in ((-1.02,.86,1.,.22),(1.10,1.10,.72,-.25)): u=repere((0,-1,0),k); Q=(np.c_[P[:,0],P[:,2],0*P[:,0]]*e)@u.T+[x,-.35,z]; f.l(tube(Q,.036*e,8),'#FFE08A',1.1); f.l(boule(.044*e,np.array([0,-.17*e,0])@u.T+[x,-.35,z],9,7),'#FFE08A',1.1)
    return f
@fruit
def fr_jacq():  # jacquier géant : un village à ses pieds, la tête dans les nuages
    f=Fr(); R=np.array([.86,.82,1.12]); s=globe(70,54,r=R); f.a(dep(s,0,0,.16),mx('#5E7A1E','#A9B83A',.5+.5*s.d[:,2]),.5,0,.3,4)
    for i,d in enumerate(fib(420,.2)):
        if d[2]<-.93: continue
        n=nrm(d/R); S=rev([(.082,-.03),(.066,.030),(.030,.066),(1e-3,.078)],6); f.a(pose(S,d*R+[0,0,.16],n,i*.9),deg(np.repeat([0,.4,.75,1.],6),(0,'#6A8420'),(.5,'#B4C24A'),(1,'#F2E88A')) if i%7 else mx('#8A7A1E','#E8C85A',np.repeat([0,.4,.75,1.],6)),.36,0,.6,dur=True)
    f.a(tube(cb([(0,0,1.22),(.02,0,1.42),(.16,.0,1.56),(.40,0,1.60)],16),np.linspace(.13,.075,16),10),'#6A4A22',.7,0,.1,1); f.fe((.10,-.02,1.46),(.90,-.30,.22),.3,1.,L=.60,l=.22); f.fe((.05,0,1.42),(-.80,-.35,.42),-.3,1.,L=.56,l=.20)
    a=np.linspace(0,TAU,72,endpoint=False); I=rev([(1e-3,-1.30),(.62,-1.28),(1.06,-1.12),(1.20,-.98),(1.18,-.92),(.90,-.88),(1e-3,-.86)],72,lambda A,T:1+.05*np.sin(5*A+1)+.03*np.sin(11*A)); f.a(I,deg(I.V[:,2],(-1.30,'#7A5A34'),(-1.02,'#B08A54'),(-.94,'#5FA03A'),(-.86,'#7CC24A')),.85,0,.05,3)
    def maison(x,y,e,t,m,to):
        q=lambda S:dep(rot(dep(S,e=e),z=t),x,y,-.90); mur=lambda w,h,px,pz:dep(pose(plaque(rr(w,h,.004,2),.010,.003),(0,0,0),(0,-1,0)),px,-.084,pz)
        f.a(q(plaque(rr(.20,.17,.008,2),.15,.006)),m,.8,0,.05); f.a(q(Su([(-.12,-.105,.145),(.12,-.105,.145),(.12,.105,.145),(-.12,.105,.145),(-.12,0,.255),(.12,0,.255)],np.array([(0,1,5),(0,5,4),(2,3,4),(2,4,5),(0,4,3),(1,2,5),(0,3,2),(0,2,1)]))),to,.7,0,.1,dur=True); f.a(q(mur(.045,.080,-.035,.040)),'#5A3A1E',.6,0,.1); f.l(q(mur(.040,.040,.045,.085)),'#FFD27A',1.1)
    for x,y,e,t,m,to in ((-.78,-.58,1.15,.25,'#FFF1DC','#D8502A'),(-.42,-.86,1.05,-.10,'#FBE0B8','#C8401E'),(.02,-.95,1.25,.06,'#FFF6E8','#E0603A'),(.46,-.84,1.0,.12,'#F6D9C2','#B8401E'),(.82,-.56,1.15,-.30,'#FFEFD8','#D8502A')): maison(x,y,e,t,m,to)
    for x,y,e in ((-1.0,-.28,1.),(-.60,-.80,.75),(-.18,-.98,.70),(.26,-.98,.8),(.66,-.78,.75),(1.02,-.22,1.05)): f.a(tube([(x,y,-.92),(x,y,-.80)],.016*e,6),'#6A4320',.8,0,0); f.a(dep(rev([(1e-3,0),(.085,.01),(.060,.11),(.070,.12),(.040,.21),(1e-3,.31)],9),x,y,-.82,(e,e,e)),'#2E7A3A',.7,0,.1)
    for p,e in (((-.98,-.42,.62),1.10),((1.02,-.36,.92),1.),((.72,-.74,.16),.72),((-.66,-.70,1.14),.62)): nuage(f,p,e)
    return f
@fruit
def fr_quet():  # quetsche assurance : bien à l'abri, la pluie rebondit
    f=Fr(); R=np.array([.70,.66,.86]); C=np.array([0,0,-.34]); s=globe(84,60,lambda d,A,E:d*R*(1-.085*np.exp(-(np.abs(np.mod(A-PI/2-.9+PI,TAU)-PI)/.15)**1.5)*np.sin(E)**.4)[:,None]); n=br(s.d,2.6,4); f.a(dep(s,*C),mx(mx('#2A1470','#6A3AC8',.45+.45*s.d[:,2]+.4*(n-.5)),'#A9A0F0',ss(.52,.80,br(s.d,3.2,9)+.12*s.d[:,2])*.55),.16,0,1.,4)
    for x in (-1,1):
        a=np.linspace(.30,PI-.30,16); P=np.stack([x*.235+.125*np.cos(a),0*a,-.24+.080*np.sin(a)],-1); P[:,1]=-np.sqrt(np.clip(1-(P[:,0]/.70)**2-((P[:,2]+.34)/.86)**2,0,1))*.66-.014; f.a(tube(P,.024,8),'#F4EEFF',.3,0,.6); joue(f,(x*.40,-.525,-.42),(x*.7,-1,0),.080,'#F06AA0')
    trait(f,[(-.115,-.655,-.40),(0,-.675,-.455),(.115,-.655,-.40)],.022,'#F4EEFF')
    N=8; Zp=.62; nu=N*14; nv=22; az=np.linspace(0,TAU,nu,endpoint=False); T=np.linspace(0,1,nv); E,A=np.meshgrid(T,az,indexing='ij'); sc_=np.abs(np.mod(A*N/TAU,1)-.5)*2; RR=1.30*np.sin(E*1.30)/math.sin(1.30)*(1-.085*(1-sc_**2)*E**1.6); ZZ=Zp+.62*np.cos(E*1.30)-.62*math.cos(1.30)+.085*(1-sc_**2)*E**3; V=np.stack([RR*np.cos(A),RR*np.sin(A)*.92,ZZ],-1); k=np.floor(A*N/TAU).astype(int)%2; c=np.where(k[...,None]==0,hx('#1F6FE0'),hx('#F6F2FF')); c=c*(1-.22*np.exp(-((1-sc_)/.07)**2))[...,None]
    q=grille(nv,nu); 
    c=c; f.a(Su(V.reshape(-1,3),q[:,::-1]),c.reshape(-1,3),.30,0,.8); f.a(Su((V-[0,0,.022]).reshape(-1,3),q),(c*.72).reshape(-1,3),.6,0,.2)
    for i in range(N):
        j=i*14; f.os(tube(V[1:,j]+[0,0,.010],.014,6)); f.os(boule(.032,V[-1,j]+[0,0,-.01],9,7)); f.os(tube([V[13,j]-[0,0,.03],(0,0,Zp+.10)],.010,5))
    f.os(tube([(0,0,.40),(0,0,Zp+.62)],.034,10)); f.os(rev([(.05,Zp+.44),(.075,Zp+.47),(.035,Zp+.55),(.028,Zp+.64),(1e-3,Zp+.74)],16)); f.a(boule((.12,.12,.05),(0,0,.50),12,8),'#3F7A2A',.5,0,.3); f.fe((.02,-.02,.50),(.86,-.42,.05),.3,1.,L=.44,l=.15); f.fe((-.02,-.02,.50),(-.84,-.42,.05),-.3,1.,L=.44,l=.15)
    G=lambda e:rev([(1e-3,-.085*e),(.042*e,-.065*e),(.052*e,-.030*e),(.036*e,.020*e),(1e-3,.115*e)],12)
    for x,z,e in ((-1.16,1.30,1.),(-.66,1.56,1.15),(.02,1.72,.9),(.62,1.60,1.1),(1.18,1.34,1.),(-1.42,.62,.9),(1.44,.66,1.),(-1.30,-.02,.85),(1.30,-.06,.9)): f.a(dep(G(e*1.25),x,-.30,z),mx('#2E9AF0','#BFE8FF',.6),.04,0,1.)
    for x,z,k in ((-.86,1.12,1),(.44,1.32,-1),(.98,1.02,-1)): [f.l(boule(.022,(x+q_*.085,-.42,z+.09-abs(q_)*.035),7,5),'#CFEFFF',1.1) for q_ in (-1,0,1)]
    return f
@fruit
def fr_ramb():  # ramboutan ébouriffé : la tornade lui a tout mélangé, même ses cartes
    f=Fr(); R=np.array([.74,.72,.78]); s=globe(70,50,r=R); f.a(s,mx('#A80E1E','#F0344A',.5+.5*s.d[:,2]),.26,0,1.,4)
    for i,d in enumerate(fib(230,.1)):
        if d[1]<-.55 and abs(d[0])<.62 and -.42<d[2]<.52: continue
        n=nrm(d/R); w=nrm(np.cross([0,0,1.],n)+1e-6); up=np.array([0,0,1.]); l=.40+.10*math.sin(i*2.3); P=cb([d*R*.97,d*R+n*l*.45+w*l*.10,d*R+n*l*.80+w*l*.45+up*.06,d*R+n*l*.90+w*l*.95+up*.16,d*R+n*l*.72+w*l*1.30+up*.27],13); T=tube(P,.034*(1-np.linspace(0,1,13)**1.5)+.004,6); f.a(T,deg(T.t,(0,'#C81428'),(.45,'#F0405A'),(.78,'#D8C24A'),(1,'#9BE05A')),.35,0,.6)
    for x in (-1,1): oeil2(f,(x*.225,-.655,.12),(x*.28,-1,.10),.175 if x<0 else .145,e=1.10)
    f.a(boule((.075,.05,.095),(.0,-.715,-.22),14,10),'#4A0A14',.3,0,.5); f.a(boule((.048,.03,.036),(0,-.752,-.262),10,7),'#FF7A8A',.3,0,.5); trait(f,[(-.40,-.60,.345),(-.25,-.665,.40),(-.10,-.69,.36)],.026,'#5A0A14'); trait(f,[(.10,-.69,.33),(.22,-.675,.385),(.36,-.62,.35)],.026,'#5A0A14')
    for z,r,e,k in ((-1.02,.46,.026,.3),(-.62,1.10,.032,1.4),(.10,1.42,.034,2.7),(.78,1.30,.030,4.1),(1.22,.96,.024,5.2)): t=np.linspace(k,k+4.6,70); f.l(tube(np.stack([r*np.cos(t),r*np.sin(t)*.62,z+.16*np.linspace(0,1,70)+.05*np.sin(t)],-1),e*np.sin(PI*np.linspace(.02,.98,70))**.6,8,.7),'#DDF1FF',.85)
    for p,d_,t_,e,fa in (((-1.24,-.42,.46),(-.45,-1,.25),.55,.60,False),((1.22,-.46,.20),(.35,-1,-.15),-.45,.62,True),((.72,-.40,1.24),(.20,-1,.35),.30,.52,False),((-.72,-.62,-.92),(-.25,-1,-.30),-.70,.54,False)): carte(f,p,d_,t_,e,fa)
    return f
@fruit
def fr_coro():  # corossol somnifère : la joue sur l'oreiller, il ronfle
    f=Fr(); t0=.42; K=np.array([.05,-.05,.16])
    def H(d): x,y,z=d[...,0],d[...,1],d[...,2]; k=1-.24*np.maximum(0,-z)**1.6; return np.stack([.80*x*k+.10*np.maximum(0,-z)**2,.72*y*k,.96*z+.12*np.sqrt(np.abs(x)+.02)-.05],-1)
    M=lambda S:dep(rot(S,y=t0),*K); s=globe(90,64,lambda d,A,E:H(d)*(1+.03*(br(d,2.2,3)-.5))[:,None]); n=br(s.d,4.,6); f.a(M(s),mx('#2E7A3A','#8CC85A',.30+.45*s.d[:,2]*.6+.5*n),.40,0,.6,4)
    for i,d in enumerate(fib(150,.5)):
        if d[1]<-.45 and abs(d[0])<.62 and -.42<d[2]<.42: continue
        p=H(d); q=nrm(d/np.array([.8,.72,.96])); u=nrm(q+[0,0,-.55]); f.a(M(tube(cb([p-q*.02,p+q*.075,p+q*.12+u*.06,p+q*.11+u*.14],8),[.052,.046,.038,.030,.022,.014,.008,.002],7)),mx('#4E9A3A','#D8EE9A',np.r_[np.repeat(np.linspace(0,1,8),7),0,1]),.40,0,.5)
    G=lambda x,z,o=.012:(lambda y:np.array([x,y-o,z]))(-.72*math.sqrt(max(0,1-(x/.80)**2-(z/.98)**2)))
    for x in (-1,1):
        a=np.linspace(PI+.25,TAU-.25,18); P=np.array([G(x*.27+.140*math.cos(q),.10+.085*math.sin(q)) for q in a]); f.a(M(tube(P,.024,8)),'#143A1E',.3,0,.6)
        for q in (3,8,14): f.a(M(tube([P[q],P[q]+[(q-8.5)*.007,-.02,-.060]],[.014,.004],6)),'#143A1E',.3,0,.5)
        f.a(M(dep(boule((.090,.03,.055),(0,0,0),12,9),*G(x*.45,-.09))),'#F08A7A',.5,0,.2)
    f.a(M(dep(boule((.058,.035,.070),(0,0,0),14,10),*G(.0,-.19))),'#3A1420',.3,0,.5); f.l(M(dep(boule((.095,.085,.095),(0,0,0),18,12),*(G(.10,-.23)+[.05,-.07,-.02]))),'#CFEFFF',.55)   # la bulle du dormeur
    f.a(M(tube(cb([(0,0,.90),(.02,0,1.08),(.12,0,1.22),(.28,0,1.26)],14),np.linspace(.075,.045,14),9)),'#6A4320',.6,0,.2,1); f.a(M(axe(feuille(.56,.19,.24),(.12,-.02,1.18),(.75,-.35,-.45),.3)),'#4FA83E',.3,0,.8,5)
    # l'oreiller
    X=globe(100,60,lambda d,A,E:np.stack([np.sign(d[:,0])*np.abs(d[:,0])**.62*1.34,np.sign(d[:,1])*np.abs(d[:,1])**.62*.86,d[:,2]*.36*(1-.30*np.abs(d[:,0])**4)*(1-.2*np.abs(d[:,1])**4)],-1)); v=X.V; cr=np.exp(-(((v[:,0]-.35)/.62)**2+((v[:,1]+.05)/.55)**2)); v[:,2]-=.17*cr*(v[:,2]>0); X=X.copie(v+[0,0,-.98]); ra=(np.sin(X.V[:,0]*13.)>.35); f.a(X,mx('#F4F0FF','#7FA8F0',ra*.75),.75,0,.1)
    a=np.linspace(0,TAU,90,endpoint=False); f.os(boucle(np.stack([np.sign(np.cos(a))*np.abs(np.cos(a))**.62*1.345,np.sign(np.sin(a))*np.abs(np.sin(a))**.62*.865,np.full(90,-.98)],-1),.026,7))
    for x in (-1,1): f.a(boule((.07,.06,.06),(x*1.36,-.62,-.98),12,8),'#FFC34D',.2,1.,0.,2); f.a(boule((.07,.06,.06),(x*1.36,.62,-.98),12,8),'#FFC34D',.2,1.,0.,2)
    for x,z,e,k in ((.98,.62,.20,.10),(1.22,1.02,.28,-.08),(.96,1.48,.37,.12)): f.l(pose(plaque(zed(e),.045,.012),(x,-.35,z),(0,-1,0),k),'#CFE0FF',1.1)
    return f
@fruit
def fr_acer():  # acérola vitaminée : elle soulève sa barre, bandeau au front
    f=Fr(); bo=lambda d:1+.045*np.cos(3*(np.arctan2(d[...,1],d[...,0])+PI/2))*np.sqrt(np.clip(1-d[...,2]**2,0,1)); R=np.array([.84,.80,.76]); C=np.array([0,0,-.30]); s=globe(84,56,lambda d,A,E:d*R*bo(d)[:,None]-np.stack([0*A,0*A,.10*np.exp(-((1-d[:,2])/.06))],-1)); f.a(dep(s,*C),mx(mx('#A80814','#F02434',.5+.5*s.d[:,2]),'#FF8A5A',ss(.3,1,-s.d[:,1]*.4-s.d[:,0]*.5+s.d[:,2]*.4)*.5),.12,0,1.,4)
    y=lambda x,z:-.80*math.sqrt(max(0,1-(x/.84)**2-((z+.30)/.76)**2))*1.03
    for x in (-1,1): oeil2(f,(x*.235,y(.235,-.22)+.01,-.22),(x*.28,-1,.05),.140,e=1.05); trait(f,[(x*.08,y(.08,-.06)-.03,-.085),(x*.22,y(.22,-.04)-.03,-.035),(x*.40,y(.40,-.03)-.02,.015)],.034,'#5A0A10'); joue(f,(x*.47,y(.47,-.42)+.01,-.42),(x*.7,-1,-.1),.085,'#FF9A7A')
    Q=[(-.15,y(.15,-.47)-.012,-.46),(0,y(0,-.52)-.016,-.525),(.17,y(.17,-.45)-.012,-.44)]; trait(f,Q,.028,'#5A0A10'); f.a(boule((.085,.03,.030),(.01,y(0,-.49)-.010,-.487),12,7),'#FFFFFF',.2,0,.8)
    a=np.linspace(0,TAU,90,endpoint=False); L=[]; zb=.085
    for u,e in ((-1,.0),(-1.,.040),(0,.062),(1.,.040),(1.,.0)): z=np.full(90,zb+u*.085); q=np.sqrt(np.clip(1-((z+.30)/.76)**2,0,1)); L.append(np.stack([(.84*q*1.03+e)*np.cos(a),(.80*q*1.03+e)*np.sin(a),z],-1))
    S=Su(np.concatenate(L),grille(5,90)); f.a(S,mx('#FFFFFF','#1F6FE0',np.repeat([0,0,1.,0,0],90)*0+(np.abs(S.V[:,2]-zb)<.03)*1.),.85,0,.05)
    B=np.array([0,-.06,1.12]); f.ac(tube([B-[1.18,0,0],B+[1.18,0,0]],.040,12),'#E4EAF4',.12)   # la barre et ses acérolas
    for x in (-1,1):
        for h,r in ((.86,.10),(1.10,.085)): f.os(axe(rot(rev([(.0405,-.03),(r,-.03),(r,.03),(.0405,.03)],24),y=PI/2),B+[x*h,0,0],(1,0,0)))
        b=globe(40,28,lambda d,A,E:d*[.30,.30,.29]*bo(d)[:,None]); f.a(dep(b,*(B+[x*1.30,0,0])),mx('#B00A18','#FF3A44',.5+.5*b.d[:,2]),.12,0,1.,4); f.fe(B+[x*1.30,0,.27],(x*.7,-.35,.55),.3*x,1.,L=.30,l=.10)
        P=cb([(x*.70,-.10,-.16),(x*1.02,-.18,-.10),(x*1.10,-.20,.22),(x*.84,-.16,.62),(x*.66,-.12,1.02)],34); t=np.linspace(0,1,34); f.a(tube(P,.060+.075*np.exp(-((t-.30)/.13)**2)+.040*np.exp(-((t-.66)/.12)**2),12),mx('#3F8A2E','#8CCB45',np.r_[np.repeat(t,12),0,1]),.32,0,.8)   # les bras : deux tiges qui gonflent
        f.a(boule((.125,.13,.115),B+[x*.64,-.03,0],14,10),'#7CC24A',.3,0,.8)
        for q in range(3): f.a(boule((.036,.05,.050),B+[x*(.565+.075*q),-.135,-.02],9,7),'#8FD45A',.3,0,.8)
    f.fe((.02,0,.38),(.80,-.45,.30),.3,1.,L=.42,l=.15); f.fe((-.02,0,.38),(-.80,-.45,.30),-.3,1.,L=.42,l=.15); tige(f,(0,0,.40),.18,.035,.04,'#5A8A2E')
    for x,z,k,c1 in ((-1.06,-.82,.55,'#F0B81E'),(1.10,-.86,-.50,'#1F9AE0')):   # les gélules
        d_=np.array([math.cos(k),-.15,math.sin(k)]); p=np.array([x,-.30,z]); c_=rev(cb([(1e-3,-.20,0),(.060,-.185,0),(.082,-.12,0),(.084,.12,0),(.060,.185,0),(1e-3,.20,0)],26)[:,:2],20); f.a(pose(c_,p,d_),mx('#FFFFFF',c1,(c_.V[:,2]>0)*1.),.08,0,1.); f.a(pose(rev([(.0855,-.008),(.0875,0),(.0855,.008)],20),p,d_),'#FFFFFF',.2,0,.8)
    return f
