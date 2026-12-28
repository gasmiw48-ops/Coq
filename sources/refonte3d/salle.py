# LA TABLE DE JEU : table ovale en noyer et feutre, chevalets, sabot (pioche et défausse), lanterne, écharpe, couronne, étoile
# python3 salle.py -> jeu/salle.bin   |   python3 salle.py voir -> sh/salle.png (aperçu Cycles)
import bpy, sys, numpy as np, math; import fr_outils; from fr_outils import *; import fr_sortie as X, lumiere as L; from paquet import Paquet, sommets
VR=X.VR
BOIS=('#8A3E18',.40,0.,1.,1); NOYER=('#5E2611',.40,0.,1.,1); LAITON=('#E9A83C',.20,1.,0.,2); OR=('#FFC34D',.14,1.,0.,2); NUIT=('#12205E',.34,0.,.6,4); IVOIRE=('#F6E7C8',.32,0.,1.,4)
FEUTRE=('#0E5B50',.93,0.,0.,0)
EXP=2.  # 2 : ovale ; plus grand : rectangle aux coins ronds (table vue d'en haut)
def ov(a,b,n):  # ovale : points et normales
    if EXP!=2.:  # points à égale distance, sinon les coins manquent de matière
        t=np.linspace(0,TAU,8001); c,s=np.cos(t),np.sin(t); Q=np.stack([a*np.sign(c)*np.abs(c)**(2/EXP),b*np.sign(s)*np.abs(s)**(2/EXP)],-1); l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))]; q=np.linspace(0,l[-1],n,endpoint=False); P=np.stack([np.interp(q,l,Q[:,i]) for i in (0,1)],-1); u=np.abs(P)/[a,b]; return P,nrm(np.sign(P)*u**(EXP-1)/[a,b])
    t=np.linspace(0,TAU,n,endpoint=False); P=np.stack([a*np.cos(t),b*np.sin(t)],-1); N=nrm(np.stack([np.cos(t)/a,np.sin(t)/b],-1)); return P,N
def ceinture(a,b,prof,n=144):  # un profil (écart, hauteur) qui fait le tour de l'ovale
    P,N=ov(a,b,n); V=np.concatenate([np.c_[P+N*d,np.full(n,z)] for d,z in prof]); return Su(V,grille(len(prof),n)[:,::-1])
def arr(pts,r=.02,n=4):
    p=[np.array(q,float) for q in pts]; o=[p[0]]
    for a,b,c in zip(p[:-2],p[1:-1],p[2:]):
        u,v=a-b,c-b; lu,lv=np.linalg.norm(u),np.linalg.norm(v); q=min(r,lu*.48,lv*.48); A,B=b+u/max(lu,1e-9)*q,b+v/max(lv,1e-9)*q
        for t in np.linspace(0,1,n): o.append((1-t)**2*A+2*t*(1-t)*b+t*t*B)
    o.append(p[-1]); return o
def barre(L_,prof,n=2,bouts=True):  # un profil (y,z) étiré le long de x, bouts fermés
    p=np.array(prof,float); m=len(p); x=np.linspace(-L_/2,L_/2,n); V=np.concatenate([np.c_[np.full(m,q),p] for q in x]); F=[]; 
    for i in range(n-1):
        for j in range(m): k=(j+1)%m; F+=[(i*m+j,i*m+k,(i+1)*m+k),(i*m+j,(i+1)*m+k,(i+1)*m+j)]
    if bouts:
        c=p.mean(0); V=np.vstack([V,[[x[0],*c],[x[-1],*c]]]); a,b=len(V)-2,len(V)-1; F+=[(a,(j+1)%m,j) for j in range(m)]+[(b,(n-1)*m+j,(n-1)*m+(j+1)%m) for j in range(m)]
    return Su(V,np.array(F))
def table(a,b,rose=1.55):
    f=Fr(); n=144
    f.a(ceinture(a,b,arr([(-.265,.000),(-.255,.022),(-.05,.030),(.0,-.005),(.0,-.075)],.022,5),n),*BOIS)
    f.a(ceinture(a,b,arr([(-.30,-.012),(-.300,.022),(-.262,.026),(-.258,-.006)],.012,4),n),*LAITON)
    f.a(ceinture(a,b,arr([(-.02,-.070),(.035,-.075),(.050,-.115),(.030,-.150),(-.03,-.155)],.02,4),n),*LAITON)
    f.a(ceinture(a,b,arr([(-.05,-.15),(-.06,-.30),(-.10,-.42),(-.20,-.47)],.03,4),n),*NOYER)
    f.a(ceinture(a,b,arr([(-.16,-.45),(-.12,-.47),(-.115,-.51),(-.16,-.54),(-.40,-.55)],.015,4),n),*LAITON); f.a(ceinture(a,b,[(-.40,-.55),(-a*.62,-1.0)],n),*NOYER)
    # le feutre : des anneaux serrés, l'ombre douce a besoin de points
    P,N=ov(a,b,n); k=np.r_[np.linspace(0,.9,16)**.9,.94,.97,.985,1.]; Q=(P-N*.300)[None]*k[:,None,None]; V=np.c_[Q.reshape(-1,2),np.full(len(k)*n,-.004)]; r=np.repeat(k,n); c=mx('#138070','#0A4A42',ss(.1,1.,r)); c=c*(1-.10*(br(V,9.,3)-.5))[:,None]; f.a(Su(V,grille(len(k),n)),c,.93,0,0,0)
    f.a(ceinture(a*.88-.04,b*.88-.06,[(-.007,-.0036),(-.006,.0010),(.006,.0010),(.007,-.0036)],n),'#E0A23C',.30,1.,0.,2); f.a(ceinture(a*.88-.10,b*.88-.12,[(-.0035,-.0036),(-.003,.0006),(.003,.0006),(.0035,-.0036)],n),'#E0A23C',.30,1.,0.,2); f.o[-1]['plat']=f.o[-2]['plat']=True  # les filets d'or ne font pas d'ombre sur le drap
    if not rose: return f
    # la rose des vents, incrustée
    for q,(R,w) in ((0,(rose,.20)),(1,(rose*.70,.150))):
        for i in range(4):
            t=i*PI/2+(PI/4 if q else 0)+PI/2; u=np.array([math.cos(t),math.sin(t)]); v=np.array([-u[1],u[0]]); 
            for s,cc in ((1,('#E8B04A',.30,1.,0.,2)),(-1,('#5A2410',.45,0.,.5,1) if not q else ('#0B3E46',.5,0.,.3,4))): T=np.array([(0,0),u*w*.72+s*v*w*.72,u*R]); f.a(dep(plaque(T,.0075,.002),0,0,-.0045),*cc)
    for r,e in ((rose*.80,.0060),(rose*.86,.0030)): f.a(dep(rev([(r-e,0),(r-e*.8,.0055),(r+e*.8,.0055),(r+e,0)],96),0,0,-.0042),'#E0A23C',.30,1.,0.,2)
    return f
def chevalet(l=2.36):
    f=Fr(); d=arr([(-.17,.0),(-.175,.030),(-.150,.052),(-.058,.058),(-.050,.022),(-.018,.022),(-.008,.066),(.105,.090),(.150,.066),(.165,.0),(-.17,.0)],.014,4)[:-1]; S=barre(l,d,14); f.a(S,*BOIS)
    f.a(barre(l-.05,arr([(-.180,.008),(-.1845,.014),(-.1845,.0195),(-.180,.025),(-.172,.025),(-.172,.008),(-.180,.008)],.003,2)[:-1],2),*LAITON)
    for s in (-1,1):  # embouts de laiton
        p=np.array(d); c=np.array([-.005,.035]); q=c+(p-c)*1.09; f.a(dep(barre(.055,q,2),s*(l/2+.004),0,0),*LAITON); f.a(boule((.024,.024,.024),(s*(l/2+.050),-.01,.045),16,10),*OR)
    for x in np.linspace(-l/2+.14,l/2-.14,3): f.a(tube([(x,.070,.075),(x,.098,.150),(x,.128,.225)],.0105,9),*LAITON)
    f.a(tube([(-l/2+.07,.128,.228),(0,.128,.228),(l/2-.07,.128,.228)],.0135,10),*LAITON); [f.a(boule(.020,(s*(l/2-.07),.128,.228),14,9),*OR) for s in (-1,1)]
    g=Fr(); g.l(barre(l-.16,[(-.1865,.0325),(-.1865,.0415),(-.178,.0415),(-.178,.0325)],2),'#FFFFFF',1.); return f,g
# ---------- vue d'en haut : table aux coins ronds, plateau à plat, plaque du nom, socle du coq, ponton, pointu ----------
def table_haut(a,b):  # sans rose des vents : le nom du jeu est imprimé sur le drap (neuf-haut.js)
    global EXP; EXP=5.4 if a<b else 4.6; f=table(a,b,0); EXP=2.; return f
def rr0(l,h,r,n=7): return np.concatenate([np.stack([sx*(l/2-r)+r*np.cos(t),sy*(h/2-r)+r*np.sin(t)],-1) for sx,sy,a in ((1,1,0),(-1,1,PI/2),(-1,-1,PI),(1,-1,1.5*PI)) for t in [np.linspace(a,a+PI/2,n)]])
def cadre0(B,prof): m=len(B); N=nrm(np.roll(B,-1,0)-np.roll(B,1,0)); N=np.stack([N[:,1],-N[:,0]],-1); return Su(np.concatenate([np.c_[B+N*d,np.full(m,z)] for d,z in prof]),grille(len(prof),m)[:,::-1])
def plateau_haut():
    global INC; k=INC; INC=0.; f,i=sabot(); INC=k; return f,i
PLQ=(1.44,.50)
def plaque_haut():  # la plaque du nom : émail bleu nuit cerclé de laiton, le texte est écrit par le jeu
    f=Fr(); B=rr0(*PLQ,.12); f.a(cadre0(B,[(.030,-.03),(.036,.020),(.022,.046),(.0,.050),(-.018,.040),(-.022,.028)]),*LAITON); f.a(plaque(B*.985,.030,.004),*NUIT); f.a(cadre0(rr0(PLQ[0]-.085,PLQ[1]-.085,.085),[(-.004,.029),(-.003,.0345),(.003,.0345),(.004,.029)]),*OR)
    for x in (-1,1): f.a(boule((.017,.017,.011),(x*(PLQ[0]/2-.055),0,.034),10,7),*OR)
    return f
def socle_haut():  # le petit podium rond du coq
    f=Fr(); f.a(rev(arr([(1e-3,.085),(.300,.085),(.318,.070),(.340,.074),(.372,.070),(.384,.045),(.372,.020),(.400,.010),(.404,-.02)],.012,4)[::-1],56),*LAITON); f.a(rev([(1e-3,.0875),(.296,.0875),(.302,.083)][::-1],56),*NUIT); return f
def ponton(l,h,pas=.44):  # des planches usées par le sel, posées en travers
    f=Fr(); g=np.random.default_rng(5); n=int(round(h/pas)); C=['#8E867A','#7E766B','#9C9385','#6E675E','#867C6F']
    for i in range(n):
        y=-h/2+pas*(i+.5); e=pas/2-.016; d=arr([(-e,-.10),(-e,-.004),(-e+.016,.006),(e-.016,.006),(e,-.004),(e,-.10)],.008,2); S=barre(l*(1+.012*g.uniform(-1,1)),d,18); S.V[:,1]+=y; S.V[:,2]+=g.uniform(-.006,.006); c=mx(C[g.integers(5)],C[g.integers(5)],br(S.V*[.35,5,1],2.,i)); c=c*(.80+.34*br(S.V*[.25,8.,1.],3.,i+7))[:,None]; f.a(S,c,.82,0.,.0,1)
        for x in (-l/2+.35,0.,l/2-.35):
            for q in (-.10,.10): f.a(boule((.017,.017,.006),(x+g.uniform(-.01,.01),y+q,.007),8,5),'#4A3B30',.55,.6,0.,2)
    return f
def bitte():  # une bitte d'amarrage et son bout lové
    f=Fr(); f.a(rev(arr([(1e-3,.40),(.10,.40),(.155,.375),(.150,.325),(.095,.300),(.085,.12),(.13,.045),(.17,.03),(.175,.0)],.02,4)[::-1],36),'#1C2A5E',.32,.55,.7,4)
    for k in range(3): f.a(tube(np.c_[cercle(.105+.004*k,40,(0,0,.17+.048*k),(0,0,1))],.026,8),'#E9D9B4',.85,0.,0.,0)
    t=np.linspace(0,TAU*3.2,130); r=.22+.052*t/TAU; f.a(tube(np.stack([.36+r*np.cos(t),-.05+r*np.sin(t),np.full(130,.028)],-1),.027,8),'#E4D3AC',.85,0.,0.,0); return f
def pointu(L_=3.7,l=.68,c1='#1F62B8',c2='#F4EFE2',c3='#D8392B'):  # la barque marseillaise, pointue des deux bouts
    f=Fr(); n=44; t=np.linspace(0,1,n); x=(t-.5)*L_; w=l*np.clip(np.sin(PI*np.clip(t,0,1)),0,1)**.62; w[[0,-1]]=.012; z=.36+.20*np.abs(2*t-1)**2.4; k=11; a=np.linspace(-1,1,k)
    def coque(e,h0): W=np.maximum(w-e,.004); return np.concatenate([np.stack([np.full(k,X),a*W[i]*(1-.30*(1-np.abs(a))**0*0),(h0+(z[i]-h0)*np.abs(a)**2.6)],-1) for i,X in enumerate(x*(1-e*.25))])
    q=grille(n,k,False); V=coque(0,-.10); h=(V[:,2]+.1)/(.1+np.repeat(z,k)); cl=np.where((h>.80)[:,None],hx(c2),np.where((h>.70)[:,None],hx(c3),hx(c1))); f.a(Su(V,q),cl,.30,0.,.8,4); f.a(Su(coque(.045,-.04),q[:,::-1]),'#B98A55',.50,0.,.3,1)
    for s in (-1,1): f.a(tube(np.stack([x,s*np.maximum(w-.018,.0),z+.012],-1),.030,8),'#8A3E18',.36,0.,1.,1)
    for X,e in ((-1.05,.17),(-.15,.20),(.80,.18)): W=np.interp(X,x,w)-.05; S=barre(2*W,arr([(-e/2,-.02),(-e/2,.02),(e/2,.02),(e/2,-.02),(-e/2,-.02)],.01,2)[:-1],3); S.V=S.V[:,[1,0,2]]+[X,0,.24]; f.a(S,'#C99A62',.45,0.,.5,1)
    for i in range(5): S=barre(L_*.62,arr([(-.045,-.008),(-.045,.008),(.045,.008),(.045,-.008),(-.045,-.008)],.004,2)[:-1],2); S.V+=[0,(i-2)*.105,-.005]; f.a(S,'#A87A48',.55,0.,.2,1)
    for s in (-1,1):  # les avirons, rangés dedans
        P=np.array([(-1.15,s*.20,.285),(.95,s*.30,.30)]); f.a(tube(np.linspace(P[0],P[1],12),.020,8),'#E2C48C',.45,0.,.4,1); S=tube(np.linspace(P[1],P[1]+[.36,s*.015,.0],8),np.r_[.02,.045,.066,.074,.076,.072,.055,.02],10,.22,haut=(0,0,1.)); f.a(S,c3,.35,0.,.6,4)
    for s in (-1,1): f.a(boule((.05,.05,.075),(s*(L_/2-.02),0,.60),12,8),c3,.3,0.,.8,4)
    f.a(tube(cb([(1.55,0,.50),(1.35,.12,.30),(1.22,-.06,.24),(1.30,.05,.23),(1.18,.10,.24)],30),.018,7),'#E9D9B4',.85,0.,0.,0); return f
def boules():  # la partie de pétanque attend
    f=Fr(); 
    for x,y,s in ((0,0,1),(.30,.10,2),(.16,-.24,3)):
        S=globe(30,20,r=(.135,.135,.135)); d=repere((math.sin(s*2.1),math.cos(s*1.7),.5)); h=(S.V@d)[:,2]/.135; g=np.exp(-((np.abs(h)-.18)/.030)**2)+np.exp(-((np.abs(h)-.52)/.030)**2); S.V=S.V*(1-.018*g)[:,None]+[x,y,.13]; f.a(S,mx('#B9C2CE','#5E6672',g),.22,1.,0.,2)
    f.a(boule(.052,(.46,-.16,.050),16,10),'#E8392B',.35,0.,.9,4); return f
INC=.36   # le sabot penche vers nous
def sabot():
    f=Fr(); W,H=1.40,.98; co,si=math.cos(INC),math.sin(INC)
    def P(x,y,z=0.): return np.stack([x,y*co-z*si,.055+(y+H/2)*si+z*co],-1)  # le plan penché : y en remontant
    def rr(l,h,r,n=7): return np.concatenate([np.stack([sx*(l/2-r)+r*np.cos(t),sy*(h/2-r)+r*np.sin(t)],-1) for sx,sy,a in ((1,1,0),(-1,1,PI/2),(-1,-1,PI),(1,-1,1.5*PI)) for t in [np.linspace(a,a+PI/2,n)]])
    B=rr(W,H,.09); m=len(B); rg=[(B*[1.03,1.03],None),(B*[1.03,1.03],-.010),(B*[1.015,1.018],.012),(B*[.985,.982],.020)]; V=[]
    for q,z in rg: V.append(np.c_[q[:,0],q[:,1]*co,np.zeros(m)-.004] if z is None else P(q[:,0],q[:,1],z))
    f.a(Su(np.concatenate(V),grille(4,m)[:,::-1]),*BOIS)
    # le dessus, percé de deux puits
    from shapely.geometry import Polygon; from shapely import constrained_delaunay_triangles as cdt
    ux=.345; tr=[rr(.52,.72,.045)+[s*ux,.02] for s in (-1,1)]; pol=Polygon(B*[.985,.982],[t.tolist() for t in tr]); T=[np.array(g.exterior.coords)[:3] for g in cdt(pol).geoms]; V=np.concatenate(T); f.a(Su(P(V[:,0],V[:,1],.020),np.arange(len(V)).reshape(-1,3)),*BOIS)
    for t in tr:
        c=t.mean(0); g=(t-c); V=np.concatenate([P(*(c+g*k).T,z) for k,z in ((1.075,.018),(1.070,.034),(1.035,.040),(1.0,.034),(1.0,-.012))]); f.a(Su(V,grille(5,m)[:,::-1]),*LAITON); V=np.concatenate([P(*(c+g*k).T,-.012) for k in (1.0,.6,.02)]); f.a(Su(V,grille(3,m)[:,::-1]),*NUIT)
    for x in (-W/2+.055,W/2-.055):
        for y in (-H/2+.055,H/2-.055): f.a(boule((.020,.020,.012),P(np.array([x]),np.array([y]),np.array([.022]))[0],12,8),*OR)
    return f,dict(inc=INC,ux=ux,uy=.02,h=H)
def lanterne():
    f=Fr(); v=Fr(); e=Fr()
    f.a(rev(arr([(1e-3,0),(.215,0),(.225,.025),(.205,.055),(.150,.070),(.140,.110),(.165,.125),(.160,.150),(1e-3,.150)],.012,4),48),*LAITON); f.a(rev(arr([(.165,.560),(.185,.572),(.175,.605),(.120,.650),(.070,.690),(.055,.730),(.040,.745),(1e-3,.750)],.012,4)[::-1],48),*LAITON); f.a(rev([(1e-3,.556),(.165,.558)],32),*LAITON)
    for i in range(4): t=PI/4+i*PI/2; x,y=.158*math.cos(t),.158*math.sin(t); f.a(tube([(x,y,.140),(x,y,.35),(x,y,.565)],.0105,8),*LAITON)
    for z in (.27,.44): f.a(tube(cercle(.162,48,(0,0,z),(0,0,1)),.0070,7),*LAITON)
    a=np.linspace(-.35,PI+.35,22); f.a(tube(np.stack([.125*np.cos(a),0*a,.775+.115*np.sin(a)],-1),.0095,8),*OR); f.a(rev([(1e-3,.150),(.060,.152),(.066,.175),(.058,.205),(1e-3,.206)],24),*IVOIRE); f.a(tube([(0,0,.2),(.002,0,.225)],.005,6),'#1A0F08',.8,0,0)
    v.w(rev([(.140,.150),(.146,.25),(.146,.45),(.138,.558)],36),'#FFE9C4',.12)
    e.l(rev([(1e-3,.215),(.018,.228),(.027,.255),(.022,.290),(.010,.325),(1e-3,.352)],16),'#FFC46A',1.6); f.a(boule(.016,(0,0,.905),12,8),*OR); return f,v,e
def echarpe():  # autour du cou du coq (repère du coq : x devant, z en haut)
    f=Fr(); n=72; a=np.linspace(0,TAU,n,endpoint=False); c0=np.array([.140,0,.745]); d=nrm([.34,0,.94])
    for z,r,e,p in ((-.022,.158,.040,0.),(.028,.147,.036,1.3)): P=np.stack([r*np.cos(a),r*.94*np.sin(a),z+.012*np.sin(2*a+p)],-1); k=12; b=np.linspace(0,TAU,k,endpoint=False); R=e*(1+.10*np.cos(3*b)[None]+.06*np.sin(a*5+p)[:,None]); S=tube(np.vstack([P,P[:1]]),np.vstack([R,R[:1]]),k); f.a(pose(S,c0,d),'#FFFFFF',.88,0,0,4)
    for s,L_,o in ((1,.25,.06),(-1,.19,-.05)):
        P=cb([(.285,s*.030,.735),(.325,s*.045+o*.3,.665),(.318,s*.060+o,.600),(.300,s*.070+o*1.2,.735-L_)],16); w=np.interp(np.linspace(0,1,16),[0,.3,1],[.030,.045,.056]); S=tube(P,w,12,.30,haut=(1.,0,.2)); f.a(S,'#FFFFFF',.88,0,0,4)
        for q in np.linspace(-.040,.040,6): f.a(tube([P[-1]+[0,q,0],P[-1]+[.004,q*1.15,-.035]],[.0075,.0035],6),'#FFFFFF',.9,0,0,4)
    f.a(pose(globe(16,11,r=(.040,.046,.040)),(.285,.012,.742),(0,0,1)),'#FFFFFF',.88,0,0,4); return f
def couronne(r=.17,h=.20,n=7):  # pour celui qui a coqué
    f=Fr(); m=84; a=np.linspace(0,TAU,m,endpoint=False); z=np.linspace(0,1,7)[:,None]; H=h*(.42+.58*np.abs(np.cos(n*a/2))**1.6)[None]; ev=1+.16*z*(H/h); V=lambda e:np.stack([(r+e)*ev*np.cos(a)[None],(r+e)*ev*np.sin(a)[None],z*H],-1).reshape(-1,3); q=grille(7,m); f.a(Su(np.vstack([V(0),V(-.012)]),np.vstack([q[:,::-1],q+7*m])),*OR)
    f.a(tube(np.c_[(r-.006)*ev[-1]*np.cos(a),(r-.006)*ev[-1]*np.sin(a),H[0]][np.r_[0:m,0]],.012,7),*OR)
    for zz,e in ((.006,.021),(h*.30,.013)): f.a(tube(cercle(r+.006,56,(0,0,zz),(0,0,1)),e,8),*OR)
    for i in range(n): b=TAU*i/n; f.a(boule(.027,(r*1.17*math.cos(b),r*1.17*math.sin(b),h+.018),12,8),'#FFF8EA',.12,0,1.,0); b+=PI/n; f.a(pose(globe(8,6,r=(.020,.026,.013)),((r+.018)*math.cos(b),(r+.018)*math.sin(b),h*.155),(math.cos(b),math.sin(b),0)),['#D8101E','#1E5FE0'][i%2],.05,0,1.,0,dur=True)
    return f
def etoile(R=.20):
    f=Fr(); P=[((R if i%2==0 else R*.46)*math.cos(PI/2+i*PI/5),(R if i%2==0 else R*.46)*math.sin(PI/2+i*PI/5)) for i in range(10)]; V=np.vstack([np.c_[np.array(P),np.zeros(10)],[[0,0,R*.36]],[[0,0,-R*.36]]]); F=[(i,(i+1)%10,10) for i in range(10)]+[((i+1)%10,i,11) for i in range(10)]; S=pose(Su(V,np.array(F),dur=True),(0,0,0),(0,-1,0)); f.a(S,'#FFC034',.18,.6,1.,2); return f
def poser(P,nom,f,maxi=None,portee=.9,cache=None,**info):
    rng=np.random.default_rng(1); O=[]
    for p in f.o: V,F,c,m=X.souder(p['V'],p['F'],p['c'],p['m']); O.append(dict(V=V,F=F,c=c,m=m,plat=p.get('plat',False)))
    n0=np.cumsum([0]+[len(p['V']) for p in O]); VV=np.vstack([p['V'] for p in O]); sc=L.scene(VV,np.vstack([p['F']+n0[i] for i,p in enumerate(O)])); N=[]; F2=[]
    for i,p in enumerate(O): F=X.orienter(p['V'],p['F'],sc,rng); N.append(sommets(p['V'],F)); F2.append(F+n0[i])
    N=np.vstack(N); F=np.vstack(F2); sc=L.scene(VV,np.vstack([p['F']+n0[i] for i,p in enumerate(O) if not p['plat']])) if any(p['plat'] for p in O) else sc; ao=L.occ(VV,N,sc,96,portee); return P.ajoute(nom,VV@VR.T,F,N@VR.T,col=np.hstack([np.vstack([p['c'] for p in O]),ao[:,None]]),mat=np.clip(np.vstack([p['m'] for p in O]),0,1),**info)
def teint(P,nom,l):
    q=np.cumsum([0]+[len(p['V']) for p in l]); V=np.vstack([p['V'] for p in l]); G=np.vstack([p['F']+q[i] for i,p in enumerate(l)]); M=np.vstack([p['m'] for p in l]); P.ajoute(nom,V@VR.T,G,col=np.hstack([np.vstack([p['c'] for p in l]),np.clip(M[:,:1]/1.6,0,1)]))
TEL=(2.30,3.95); PC=(4.30,3.30); HTEL=(2.74,5.40); HPC=(5.40,3.46)
def haut(P):  # les formes de la vue d'en haut
    poser(P,'sa_haut_tel',table_haut(*HTEL),portee=.5); poser(P,'sa_haut_pc',table_haut(*HPC),portee=.5); f,i=plateau_haut(); poser(P,'sa_plaque',plaque_haut(),portee=.2); poser(P,'sa_socle',socle_haut(),portee=.25)
    poser(P,'sa_ponton',ponton(13.2,9.4),portee=.3); poser(P,'sa_bitte',bitte(),portee=.4); poser(P,'sa_pointu',pointu(),portee=.6); poser(P,'sa_boules',boules(),portee=.4); return dict(tel=list(HTEL),pc=list(HPC),plaque=list(PLQ),plateau=i)
def main():
    fr_outils.LEGER=True; P=Paquet(); poser(P,'sa_table_tel',table(*TEL,1.35),portee=.5); poser(P,'sa_table_pc',table(*PC,1.75),portee=.5); f,g=chevalet(); poser(P,'sa_chevalet',f,portee=.25); P.ajoute('sa_neon',g.e[0]['V']@VR.T,g.e[0]['F']); f,i=sabot(); poser(P,'sa_sabot',f,portee=.35); f,v,e=lanterne(); poser(P,'sa_lanterne',f,portee=.3); teint(P,'sa_lanterne_v',v.v); teint(P,'sa_lanterne_e',e.e); poser(P,'sa_echarpe',echarpe(),portee=.12); poser(P,'sa_couronne',couronne(),portee=.2); poser(P,'sa_etoile',etoile(),portee=.2)
    P.ecrire('jeu/salle.bin',info=dict(salle=dict(tel=list(TEL),pc=list(PC),sabot=i,chevalet=2.36,haut=haut(P))))
def voir():
    from outils import neuf, vide, camera, rendre; import fr_rendu as R; neuf(); R.studio()
    f=table(*TEL,1.35); f.o+=[dict(p,V=p['V']+[0,-.10,0]) for p in sabot()[0].o]; c,g=chevalet(); f.o+=[dict(p,V=p['V']+[0,-3.0,0]) for p in c.o]; f.e+=[dict(p,V=p['V']+[0,-3.0,0],m=p['m']*2) for p in g.e]; f.o+=[dict(p,V=p['V']@np.array([[.85,.5,0],[-.5,.85,0],[0,0,1.]])+[1.2,2.3,0]) for p in c.o]; f.o+=[dict(p,V=p['V']@np.array([[.85,-.5,0],[.5,.85,0],[0,0,1.]])+[-1.2,2.3,0]) for p in c.o]
    l,v,e=lanterne(); d=[-1.55,.55,0]; f.o+=[dict(p,V=p['V']+d) for p in l.o]; f.e+=[dict(p,V=p['V']+d,m=p['m']*2) for p in e.e]; f.v+=[dict(p,V=p['V']+d) for p in v.v]; f.o+=[dict(p,V=p['V']+[1.6,.6,.0]) for p in couronne().o]; f.o+=[dict(p,V=p['V']+[1.55,-.9,.25]) for p in etoile().o]; f.o+=[dict(p,V=p['V']+[1.2,-1.8,-.4]) for p in echarpe().o]
    R.monter(f); camera((0,-8.2,4.6),(0,-.2,.1),36/(2*math.tan(math.radians(25)))); rendre('/home/claude/sh/salle.png',700,900,24,.35,bruit=.03)
if __name__=='__main__': voir() if 'voir' in sys.argv else main()
