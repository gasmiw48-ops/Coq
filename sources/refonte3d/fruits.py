# LES FRUITS DÉFENDUS : chacun est sculpté d'après son nom et son pouvoir (vue de face : -y ; haut : z)
import fr_outils; from fr_outils import *
F={}
def fruit(f): F[f.__name__[3:]]=f; return f
def sur(S,R,az=0.,lat=0.,r=(1,1,1)):  # un ornement plat (x à droite, y en haut, z vers nous) épouse la boule
    x,y,z=S.V.T; a=az+x/R; b=lat+y/R; q=R+z; return S.copie(np.stack([q*np.cos(b)*np.sin(a),-q*np.cos(b)*np.cos(a),q*np.sin(b)],-1)*np.asarray(r))
def tige(f,p=(0,0,.95),h=.34,r=.055,pl=.10,c='#6A4320',g=0.):  # petite tige courbe
    p=np.asarray(p,float); P=cb([p-[0,0,.10],p+[0,0,h*.35],p+[pl*.5,g,h*.72],p+[pl,g,h]],14); t=np.linspace(0,1,14); s=tube(P,r*(1.25-.75*t+.75*ss(.86,1,t)),9); f.a(s,mx(c,'#A97843',ss(.8,1,s.t)),.55,0,.25); return P[-1]
def boules(f,P,R,c,ru=.25,ve=1.,nu=12,nv=8,**k):
    for i,p in enumerate(P): f.a(boule(R[i] if np.ndim(R) else R,p,nu,nv),c[i] if isinstance(c,(list,np.ndarray)) and np.ndim(c)==2 else (c(i) if callable(c) else c),ru,0,ve,**k)
def flamme(f,P,r,c=('#FFF3B0','#FFC22E','#FF6A12','#D61E0A'),force=1.,k=10,n=26,plat=1.):
    P=cb(P,n); t=np.linspace(0,1,n); s=tube(P,np.maximum(r*np.sin(PI*np.clip(t*.93+.07,0,1)**.62)**.9,1e-3),k,plat); f.l(s,deg(s.t,(0,c[0]),(.28,c[1]),(.62,c[2]),(1,c[3])),force); return s
def anneau(r,e,n=56,k=10,p=(0,0,0),d=(0,0,1),rx=1.,ry=1.): P=cercle(r,n,p,d,rx,ry)[:-1]; T=np.vstack([P,P[:1]]); return tube(T,e,k)

@fruit
def fr_mera():  # piment ardent : un gros piment qui flambe
    f=Fr(); P=cb([(.42,0,.98),(.34,0,.55),(.10,0,.02),(-.16,0,-.55),(-.58,0,-.92),(-1.02,0,-.80)],60); t=np.linspace(0,1,60); a=np.linspace(0,TAU,30,endpoint=False); R=np.interp(t,[0,.06,.25,.5,.72,.9,1],[.30,.44,.52,.45,.29,.12,.01]); R=R[:,None]*(1+.055*np.cos(3*a+1.)[None]*(1-t[:,None])); s=tube(P,R,30)
    c=deg(s.t,(0,'#B50D08'),(.35,'#E0200A'),(.62,'#FF5A10'),(.85,'#FFB020'),(1,'#FFE66A')); f.a(s,c*(1-.18*(br(s.V,3.2,1)>.62)[:,None]),.20,0,1.,4)
    for i in range(6): q=i*TAU/6; f.fe(np.array([.42,0,1.02]),np.array([math.cos(q)*.9,math.sin(q)*.9,-.62]),0,.62,L=.72,l=.30,c=.30,pli=.10,c1='#2E9A3A',c2='#145A22')
    T=cb([(.42,0,.95),(.45,0,1.22),(.60,0,1.46),(.86,.02,1.52)],16); s=tube(T,.085*(1.2-.5*np.linspace(0,1,16)),10); f.a(s,mx('#2E8A35','#8BC34A',s.t),.4,0,.6)
    for p,r in (([(-.30,.10,-.30),(-.62,.12,.05),(-.52,.10,.45),(-.80,.06,.92)],.17),([(-.05,.22,.10),(-.28,.26,.55),(-.12,.22,.95),(-.30,.16,1.42)],.19),([(-.62,.08,-.72),(-.98,.06,-.42),(-.94,.04,-.05),(-1.18,0,.34)],.13),([(-.95,0,-.80),(-1.24,0,-.70),(-1.30,0,-.40),(-1.52,0,-.14)],.09),([(.62,.18,.05),(.86,.16,.42),(.78,.12,.78),(.98,.08,1.12)],.12),([(.40,.20,-.35),(.70,.20,-.12),(.72,.16,.18),(.90,.10,.46)],.10)): flamme(f,p,r,plat=.7)
    boules(f,[(-.62,-.05,1.28),(.20,.05,1.55),(-1.34,0,.62),(1.08,0,1.42)],[.045,.035,.04,.03],'#FF9A20'); f.o,f.e=f.o[:-4],f.e+[dict(x,m=np.tile([1.6,0,0,0],(len(x['V']),1))) for x in f.o[-4:]]; return f
@fruit
def fr_hie():  # mangue givrée : la neige coule dessus, glaçons et cristaux
    f=Fr(); corps=lambda d,A,E:(d*[.95,.82,1.10])+np.stack([-.30*np.maximum(0,-d[:,2])**2+.05*np.maximum(0,d[:,2])**2,0*d[:,0],0*d[:,0]],-1); s=globe(72,46,corps); t=s.V[:,2]; c=deg(t,(-1.1,'#FF6F7E'),(-.45,'#FFA24A'),(.15,'#FFC861'),(.7,'#BFE9F5')); g=ss(.45,.75,br(s.V,3.4,3)+.22*t); f.a(s,mx(c,'#E4F8FF',g*.85),.16+.25*g,0,1.,4)
    lim=lambda a:1.02+.20*np.sin(3*a+.6)+.13*np.sin(7*a+2.)+.07*np.sin(12*a); n=calotte(lim,1.115,.98,84,26); V=n.V*[.93,.82,1.10]; V=V*(1+.030*(br(V,5.5,5)-.5))[:,None]; n=n.copie(V); f.a(n,mx('#FFFFFF','#BFE6FA',ss(.55,1,n.t)*.75),.55,0,.35)
    for i,a in enumerate(np.linspace(0,TAU,17)[:-1]+.1):
        e=float(lim(np.array([a]))[0]); 
        if e<1.06: continue
        d=np.array([math.sin(e)*math.cos(a)*.93,math.sin(e)*math.sin(a)*.82,math.cos(e)*1.10])*1.05; h=.20+.17*((i*7)%5)/4; f.a(pose(rev([(1e-3,-h),(.018,-h*.8),(.042,-h*.3),(.052,.02),(1e-3,.05)],8),d),deg(np.linspace(0,1,40),(0,'#FFFFFF'),(1,'#A9DDF5')),.05,0,1.)
    for p,d,r,h in (((.10,-.10,1.02),(.10,-.12,1),.15,.70),((-.16,-.05,1.0),(-.55,-.15,1),.11,.50),((.34,-.05,.94),(.75,-.1,1),.12,.52),((.05,-.28,.95),(-.05,-.8,1),.085,.36),((-.30,.10,.92),(-.95,.1,.7),.075,.34)): f.a(pose(cristal(r,h),p,d),mx('#3FA9F0','#DDF6FF',np.repeat([0,0,.25,.75,1.],6)),.04,0,1.,dur=True)
    return f
@fruit
def fr_goro():  # grenade éclair : émail bleu nuit, graines électriques, éclairs d'or
    f=Fr(); O=np.array([.36,-.10])
    def m(d,A,E): x=(d[:,0]-O[0])/.38; z=(d[:,2]-O[1])/.60; k=np.where(d[:,1]<0,ss(1.06,.86,np.sqrt(x*x+z*z)),0); return (1+.022*np.cos(6*A)*np.sin(E)**2)*(1-.20*k)
    s=globe(96,64,m); x=(s.d[:,0]-O[0])/.38; z=(s.d[:,2]-O[1])/.60; q=np.where(s.d[:,1]<0,np.sqrt(x*x+z*z),9); c=deg(s.d[:,2],(-1,'#3A1A8C'),(0,'#1F3FC0'),(1,'#1B2E92')); c=mx(c,'#FFF0B8',ss(1.10,.98,q)); c=mx(c,'#D9820F',ss(.92,.80,q)); f.a(s,c,.22,0,1.,4)
    r=cercle(1.,48,(0,0,0),(0,-1,0),.385,.60)[:-1]; y=-np.sqrt(np.maximum(0,1-(r[:,0]+O[0])**2-(r[:,2]+O[1])**2)); T=np.stack([r[:,0]+O[0],y*1.005,r[:,2]+O[1]],-1); f.os(tube(np.vstack([T,T[:1]]),.034,9))
    k=0
    for i in range(-4,5):
        for j in range(-6,7):
            X=(i+(j%2)*.5)*.115+O[0]; Z=j*.100+O[1]; e=math.hypot((X-O[0])/.34,(Z-O[1])/.56)
            if e<1.: Y=-math.sqrt(max(0,1-X*X-Z*Z))*(.86+.06*(1-e)); k+=1; f.l(boule((.060,.052,.062),(X,Y,Z),9,7),['#FFE24A','#FFB51F','#FFF2A0'][k%3],1.25)
    C=rev([(.20,.93),(.27,1.0),(.30,1.10),(.27,1.10),(.22,1.02),(.14,.99),(1e-3,.98)],40); f.os(C)
    for i in range(6): a=i*TAU/6+.3; d=np.array([math.cos(a),math.sin(a),0]); f.os(axe(feuille(.42,.13,.02,.2,10,.02),d*.26+[0,0,1.06],d*.62+[0,0,1]))
    for a,l,e in ((-.52,.02,.56),(1.45,.10,.40),(2.6,.1,.44),(-1.75,-.05,.40)): f.os(sur(plaque(eclair(0,e),.075,.020),1.0,a,l),ru=.14)
    for P in ([(-.62,-.62,1.18),(-.92,-.55,.92),(-.84,-.62,.70),(-1.24,-.42,.36),(-1.10,-.48,.14),(-1.36,-.28,-.22)],[(1.02,-.52,-.52),(1.24,-.36,-.28),(1.16,-.42,-.08),(1.40,-.22,.30)]): P=np.array(P); n=8*len(P); t=np.linspace(0,len(P)-1,n); L=np.stack([np.interp(t,np.arange(len(P)),P[:,i]) for i in range(3)],-1); f.l(tube(L,.026*np.sin(PI*np.linspace(.04,.96,n))**.5,6),'#FFF6B0',2.2)
    return f
@fruit
def fr_yami():  # mûre noire : des grains qui avalent la lumière, un anneau de trou noir
    f=Fr(); f.a(globe(24,16,r=(.74,.74,.90)),'#0A0414',.5,0,.2)
    for i,d in enumerate(fib(78)):
        p=d*[.80,.80,1.0]; b=boule(.198,p,12,9); n=nrm(b.V-p); c=mx('#12061F','#5A1FC0',ss(.2,1.,-(n*d).sum(1)*-1*0+ss(.35,.95,1-(n*d).sum(1)))*.75); c=mx(c,'#2A0F52',.35*((i*5)%7)/6); f.a(b,c,.10,0,1.)
        if i%5==2 and d[1]<.3: f.l(boule(.016,p+d*.200+np.array([.03,0,.04]),6,5),'#E9D6FF',2.)
    t=np.linspace(0,TAU,110); B=repere((.30,-.42,.86)); 
    for r,e,c in ((1.36,.030,'#A95CFF'),(1.47,.016,'#FF7AD9'),(1.27,.012,'#5E7BFF')): f.l(tube((np.c_[r*np.cos(t),r*np.sin(t),0*t])@B.T,e*(.55+.45*np.sin(t*1.+1.)**2),7,.5),c,1.7)
    for i in range(6): a=i*TAU/6; f.fe((0,0,.95),(math.cos(a),math.sin(a),.12),0,.62,L=.62,l=.20,c=.18,c1='#2F6B3A',c2='#123018')
    P=cb([(0,0,.92),(.04,0,1.20),(.20,.02,1.42),(.46,.02,1.50)],20); s=tube(P,.055*(1.25-.6*np.linspace(0,1,20)),9); f.a(s,mx('#2C1836','#6A3A70',s.t),.4,0,.5)
    for i,(k,d) in enumerate(((6,(-1,-.2,.5)),(10,(.7,-.5,.9)),(14,(-.3,-.5,1.)),(16,(.6,.3,-1.)))): f.a(pose(rev([(.035,-.02),(.022,.05),(1e-3,.15)],7),P[k],d),'#8A4A8E',.3,0,.8)
    return f
@fruit
def fr_pika():  # citron flash : un citron qui éclaire, collerette de rayons d'or
    f=Fr(); s=globe(84,60,lambda d,A,E:np.stack([d[:,0]*.80,d[:,1]*.80,d[:,2]*.92+.24*np.sign(d[:,2])*np.abs(d[:,2])**9],-1)); n=br(s.d,13.,2,2); V=s.V*(1-.030*ss(.52,.75,n))[:,None]; s=s.copie(V); c=deg(s.d[:,2],(-1,'#F7B500'),(-.2,'#FFD91A'),(.75,'#FFE83C'),(1,'#B7CF2C')); c=c*(1-.13*ss(.5,.78,n))[:,None]; f.a(rot(s,y=.42),c,.26,0,.9,4)
    for i in range(20):
        a=i*TAU/20+.08; g=i%2; r0,r1,l=(1.02,1.62,.085) if g else (1.02,1.36,.070); T=np.array([(-l,0),(l,0),(0,r1-r0)]); S=plaque(T,.045,.012); d=np.array([math.sin(a),0,math.cos(a)]); B=np.stack([np.array([math.cos(a),0,-math.sin(a)]),d,np.array([0,-1.,0])],1); S=S.copie(S.V@B.T+d*r0+[0,.16,0]); f.os(S) if g else f.l(S,'#FFF0A0',1.5)
    f.os(tube(np.vstack([cercle(1.,72,(0,.14,0),(0,-1,0))]),.045,9)); u=np.array([math.sin(.42),0,math.cos(.42)]); e=tige(f,u*1.10,.16,.05,.05); f.fe(u*1.16,(.95,-.35,.45),.3,1.,L=.66,l=.21); f.fe(u*1.14,(-.55,-.5,.62),-.2,.8,L=.5,l=.17)
    for x,z,r in ((-.95,1.12,.07),(1.18,-.92,.055),(-1.15,-.72,.05)):
        S=[(r*(1. if i%2==0 else .24)*math.cos(i*PI/4),r*(1. if i%2==0 else .24)*math.sin(i*PI/4)) for i in range(8)]; f.l(pose(plaque(np.array(S)*1.9,.03,.008),(x,-.35,z),(0,-1,0)),'#FFFBE0',2.2)
    return f
@fruit
def fr_mane():  # kiwi miroir : la tranche est un miroir d'argent serti d'or
    f=Fr(); s=globe(72,40,lambda d,A,E:np.stack([d[:,0]*1.02,np.where(d[:,1]>0,d[:,1]*.80,d[:,1]*.10),d[:,2]*1.02],-1)); n=br(s.d,9.,4); f.a(s,mx('#5E3B16','#A9763A',ss(.3,.75,n)),.75,0,.10)
    for i,d in enumerate(fib(420)):
        if d[1]>.10: p=d*[1.02,.80,1.02]; f.a(pose(rev([(.012,0),(1e-3,.085)],4),p,nrm(d+.35*np.array([math.sin(i),math.cos(i*2.),math.sin(i*3.)]))),mx('#B98A4C','#6E4619',.5+.5*math.sin(i*1.7)),.7,0,.1)
    f.os(tube(cercle(1.0,80,(0,-.10,0),(0,-1,0)),.060,12)); X=rev([(1e-3,.060),(.20,.062),(.60,.052),(.90,.020),(.97,-.03)],72); f.ac(pose(X,(0,-.10,0),(0,-1,0)),'#D5DEEA',.035)
    D=pose(rev([(.985,0),(.97,.034),(.86,.052),(.84,.030)],72),(0,-.10,0),(0,-1,0)); f.a(D,mx('#4E9A1C','#A6DB3C',.5+.5*np.cos(D.az*24)),.16,0,1.,4)
    for i in range(24): a=i*TAU/24; q=np.array([math.cos(a),0,math.sin(a)]); f.a(tube([q*.36+[0,-.166,0],q*.82+[0,-.148,0]],[.006,.017],6),'#8FD02E',.16,0,1.); f.a(pose(boule((.030,.058,.022),(0,0,0),9,7),q*(.43 if i%2 else .52)+np.array([0,-.172,0]),(0,-1,0),a-PI/2),'#0B0A10',.08,0,1.)
    s=pose(rev([(1e-3,.075),(.12,.070),(.20,.045),(.235,.0)],36,lambda A,T:1+.10*np.cos(8*A)),(0,-.145,0),(0,-1,0)); f.a(s,'#FFF6DC',.12,0,1.); e=tige(f,(.02,.10,.98),.22,.05,.07); f.fe((.02,.08,1.06),(.9,-.4,.42),.3,1.,L=.6,l=.2); return f
@fruit
def fr_jiki():  # prune aimant : deux pôles, un fer à cheval et ses arcs
    f=Fr(); s=globe(88,56,lambda d,A,E:(1-.09*np.exp(-(np.abs(np.mod(A+PI/2+PI,TAU)-PI)/.16)**1.5)*(d[:,2]>-1.)*np.sin(E)**.5)*(1-.05*np.maximum(0,d[:,2])**8)); g=ss(-.02,.02,s.d[:,0]); n=.12*(br(s.d,2.6,7)-.5); c=mx(mx('#3A0710','#E0182C',.62+.38*s.d[:,2]*.6+n),mx('#0A1540','#1D47C8',.62+.38*s.d[:,2]*.6+n),g); f.a(s,c,.17,0,1.,4)
    b=tube(cercle(1.0,80,(0,0,0),(1,0,0)),.10,4,.30); f.ac(b,ru=.24)
    for a in np.linspace(-2.6,2.6,9): q=np.array([0,-math.cos(a),math.sin(a)]); f.os(pose(rev([(.052,0),(.052,.030),(.036,.046),(1e-3,.046)],6),q*1.025,q),dur=True)
    f.fe((.12,-.10,.98),(.9,-.45,.25),.35,1.,L=.62,l=.20); f.fe((-.10,-.08,.98),(-.85,-.5,.30),-.3,.85,L=.55,l=.18)
    U=np.array([(-.34,0,1.86),(-.34,0,1.52)]+[(.34*math.cos(a),0,1.36+.34*math.sin(a)) for a in np.linspace(PI,TAU,14)]+[(.34,0,1.52),(.34,0,1.86)]); U=cb(U,64); U=U*[.86,1,.80]+[0,0,.18]; s=tube(U,.120,14,.82,haut=(0,1.,0)); f.a(s,mx(mx('#D01226','#D01226',s.t),'#1C46C4',ss(.49,.51,s.t)),.18,0,1.,4)
    for x in (-.292,.292): f.ac(dep(rev([(.132,0),(.134,.02),(.134,.17),(.120,.195),(1e-3,.195)],24),x,0,1.56,(1,.85,1)))
    f.os(tube(cercle(.15,28,(0,0,1.0),(0,0,1)),.045,8))
    for k,h in ((0,.30),(1,.42),(2,.20)):
        t=np.linspace(0,1,34); J=np.sin(t*39+k*2.)*.035*np.sin(PI*t); P=np.stack([-.29+.58*t,J*(1 if k else -1)-.02*k,1.78+h*np.sin(PI*t)+J],-1); f.l(tube(P,.017,6),['#5FC8FF','#FFF3B0','#FFC22E'][k],1.4)
    return f
@fruit
def fr_suke():  # litchi fantôme : il sort de sa coque
    f=Fr(); lim=lambda A:1.36+.11*np.sin(5*A+.5)+.07*np.sin(9*A+1.)
    def co(d,A,E): e=lim(A)+(PI-lim(A))*(E/PI); D=np.stack([np.sin(e)*np.cos(A),np.sin(e)*np.sin(A),np.cos(e)],-1); q=fib(170); m=np.sort(D@q.T,1)[:,::-1]; k=1-ss(0,.085,np.arccos(np.clip(m[:,0],-1,1))); co.k=k; return D*(1.0+.075*k)[:,None]
    s=globe(96,54,co); f.a(s,mx('#8E1534','#FF5A78',co.k*.95),.34,0,.5); s2=globe(72,24,lambda d,A,E:co(d,A,E)/(1.0+.075*co.k)[:,None]*.945); f.a(s2,'#FFE0DC',.4,0,.3)
    A=np.linspace(0,TAU,90); e=lim(A); f.a(tube(np.stack([np.sin(e)*np.cos(A),np.sin(e)*np.sin(A),np.cos(e)],-1)*.99,.048,8),'#FFD5D0',.3,0,.7)
    p=np.array([(.80,-.35),(.86,0),(.84,.36),(.72,.74),(.52,1.02),(.26,1.17),(1e-3,1.22)]); P=np.c_[cb(np.c_[p,0*p[:,0]],34)[:,:2]]; g=rev(P,56,lambda a,T:1+.025*np.sin(3*a+T*5)); V=g.V.copy(); z=np.maximum(0,V[:,2]-.55); V[:,0]+=.20*z*z*1.4; g=g.copie(V); f.a(g,deg(V[:,2],(-.2,'#D8F1FF'),(.5,'#F7FCFF'),(1.2,'#FFFFFF')),.18,0,1.)
    T=cb([(.12,0,1.14),(.20,0,1.34),(.40,0,1.42),(.54,0,1.30)],18); f.a(tube(T,.13*(1-np.linspace(0,1,18)**1.4)+.004,12),'#FFFFFF',.18,0,1.)
    for x in (-.24,.30): f.a(boule((.098,.05,.150),(x,-.775,.52),16,12),'#120A20',.04,0,1.); f.l(boule(.030,(x+.03,-.828,.58),8,6),'#FFFFFF',1.4)
    f.a(boule((.070,.04,.050),(.03,-.838,.26),14,10),'#7A1230',.1,0,1.)
    for x in (-.46,.50): f.a(boule((.090,.03,.052),(x,-.705,.33),12,9),'#FFA9BE',.4,0,.3)
    for q in ([(-.80,-.12,.22),(-1.02,-.24,.42),(-1.14,-.26,.70)],[(.82,-.12,.20),(1.06,-.24,.34),(1.24,-.26,.24)]): f.a(tube(cb(q,14),.115*(1-.55*np.linspace(0,1,14)),12),'#F4FBFF',.18,0,1.)
    f.a(boule((.063,.063,.063),(-1.14,-.26,.70),12,9),'#F4FBFF',.18,0,1.); f.a(boule((.063,)*3,(1.24,-.26,.24),12,9),'#F4FBFF',.18,0,1.); return f
@fruit
def fr_ope():  # melon chirurgien : la tranche sort au bistouri, fils de suture
    f=Fr(); w=.52; q=fib(150); 
    def filet(d): m=np.sort(np.arccos(np.clip(d@q.T,-1,1)),1); return 1-ss(.0,.055,m[:,1]-m[:,0])
    def peau(d): k=filet(d); a=np.arctan2(d[:,1],d[:,0]); co=np.abs(np.cos(5*a)); return mx(mx('#5F9A3C','#8FC25A',.5+.5*d[:,2]),'#F2E9C4',k*.9)*(1-.22*np.exp(-(co/.14)**2)*(1-k*.6))[:,None]
    def quartier(a0,a1,nu,dec=np.zeros(3),R=1.,rt=None):
        el=np.linspace(1e-3,PI-1e-3,46); az=np.linspace(a0,a1,nu); E,A=np.meshgrid(el,az,indexing='ij'); d=np.stack([np.sin(E)*np.cos(A),np.sin(E)*np.sin(A),np.cos(E)],-1).reshape(-1,3); m=1+.018*filet(d)-.035*np.exp(-(np.abs(np.cos(5*A.ravel()))/.16)**2); L=[(Su(d*m[:,None],grille(46,nu,False)),peau(d),.48,.35)]
        for az in (a0,a1):
            r=np.linspace(0,1,13); E,Q=np.meshgrid(el,r,indexing='ij'); u=np.stack([np.sin(E)*Q*math.cos(az),np.sin(E)*Q*math.sin(az),np.cos(E)*Q],-1).reshape(-1,3); Q=Q.ravel(); g=.05*br(u,9.,2); L.append((Su(u*.985,grille(46,13,False)),deg(Q+g-.025,(0,'#FFD98A'),(.42,'#FFB04A'),(.80,'#FF8A2A'),(.90,'#F7C85A'),(.95,'#CFE07A'),(1,'#7FB24A')),.22,.9))
        for S,c,ru,ve in L: S=S if rt is None else rot(S,*rt); f.a(dep(S,*dec),c,ru,0,ve)
    c=-PI/2+.10; quartier(c+w,c-w+TAU,76); quartier(c-w*.93,c+w*.93,18,np.array([.16,-.78,.22]),rt=(-.20,.10,0))
    for s in (-1,1):
        a=c+s*w
        for e in np.linspace(.42,PI-.42,8): u=np.array([math.sin(e)*math.cos(a),math.sin(e)*math.sin(a),math.cos(e)]); t=np.array([-math.sin(a),math.cos(a),0])*s; f.ac(tube(cb([u*.93-t*.02,u*1.05+t*.02,u*1.045+t*.10,u*.985+t*.13],10),.015,7),'#BFE6FF',.12)
    P=np.array([(-.08,.24),(.08,.24),(.08,.08),(.24,.08),(.24,-.08),(.08,-.08),(.08,-.24),(-.08,-.24),(-.08,-.08),(-.24,-.08),(-.24,.08),(-.08,.08)]); f.a(pose(plaque(P*1.10,.10,.022),(.27,-1.755,.34),(.10,-1,.20)),'#E3122A',.14,0,1.)
    for i in range(9): u=np.array([math.cos(c)*0,0,0]); 
    e=tige(f,(0,.1,.96),.30,.075,.14,'#5E7A32'); f.fe((0,.1,1.05),(-.9,-.3,.45),0,1.,L=.62,l=.26,dents=.12); return f
@fruit
def fr_gura():  # coco séisme : fendue par la secousse, le blanc apparaît
    f=Fr(); zz=lambda A:.16*np.interp(np.mod(A*11/TAU,1.),[0,.5,1],[-1,1,-1])*(1+.5*np.sin(A*3+1))+.05*np.sin(A*2)
    def moitie(haut,dz,rt):
        def m(d,A,E):
            z0=np.arcsin(np.clip(zz(A),-1,1)); e0=PI/2-z0; e=(E/PI)*e0 if haut else e0+(PI-e0)*(E/PI); D=np.stack([np.sin(e)*np.cos(A),np.sin(e)*np.sin(A),np.cos(e)],-1); m.D=D; return D
        s=globe(110,34,m); D=m.D; n=br(D*[9,9,1.6],1.,1,4); fi=br(np.c_[np.arctan2(D[:,1],D[:,0])*14,D[:,2]*2.2,0*D[:,0]],1.,2,3); k=1+.045*(fi-.5)+.03*(n-.5); c=mx('#3A1E0C','#A06A34',ss(.25,.8,fi*.7+n*.3)); S=s.copie(D*k[:,None]); b=(s.el>PI*.985) if haut else (s.el<PI*.015); f.a(dep(rot(S,*rt),0,0,dz),c,.72,0,.12)
        A=np.linspace(0,TAU,111); z=zz(A); r=np.sqrt(1-z*z); Q=np.linspace(1,.70,5); V=np.concatenate([np.stack([r*q*np.cos(A),r*q*np.sin(A),z*(1 if i<4 else .8)+(-.02 if haut else .02)*(i>0)],-1) for i,q in enumerate(Q)]); W=Su(V,grille(5,111,False)); t=np.repeat(np.arange(5),111); f.a(dep(rot(W,*rt),0,0,dz),np.array([hx('#6A3C18'),hx('#F2E6CE'),hx('#FFFDF6'),hx('#FFFFFF'),hx('#EFE7DA')])[t],.35,0,.6)
        g=globe(48,22,lambda d,A,E:d*[.72,.72,.72]); g=g.copie(np.where((g.V[:,2:]>-.0)==haut,g.V,g.V*[1,1,.02])); f.a(dep(rot(g,*rt),0,0,dz),'#F4EEE2',.35,0,.6)
    moitie(True,.24,(-.10,.13,0)); moitie(False,-.12,(0,0,0)); f.l(globe(40,20,r=(.60,.60,.42)),'#FFD9A0',.9)
    for i in range(15): a=i*TAU/15+.3; r=1.16+.22*((i*7)%5)/4; e=.05+.06*((i*3)%4)/3; f.a(rot(dep(globe(6,4,r=(e,e*.7,e*.8)),r*math.cos(a),r*math.sin(a),.07+.18*math.sin(i*2.1)),0,0,0),['#6A3C18','#FFF6E6','#8A5526'][i%3],.6,0,.2,dur=True)
    for x,z in ((-.24,.58),(.24,.58),(0,.30)): p=nrm(np.array([x,-math.sqrt(1-x*x-z*z),z])); f.a(rot(dep(pose(rev([(.105,-.03),(.105,.02),(.078,.012),(.06,-.03),(1e-3,-.035)],22),p*1.0,p),0,0,.0),0,0,0) and dep(rot(pose(rev([(.108,-.03),(.108,.030),(.078,.018),(.06,-.02),(1e-3,-.025)],22),p*1.0,p),-.10,.13,0),0,0,.24),'#1C0D05',.35,0,.6)
    for A0,l0,s in ((-.75,-.42,1),(.62,-.48,-1),(-.15,-.62,1)):
        t=np.linspace(0,1,14); z=np.where(np.arange(14)%2,1,-1)*.045; P=np.stack([A0*0+t*.62*s,z-.30*t,0*t+.012],-1); V=sur(Su(P,np.zeros((1,3),int)),1.0,A0,l0).V+[0,0,-.12]; f.a(tube(V,.024*(1-t*.8),6),'#120904',.8,0,0)
    return f
@fruit
def fr_kenbun():  # datte voyante : un grand œil d'or dans une datte ambrée
    f=Fr(); s=globe(84,60,lambda d,A,E:d*np.array([.78,.72,1.12])*(1+.045*(br(np.c_[np.cos(A)*3.2,np.sin(A)*3.2,d[:,2]*.9],1.,3,3)-.5)*2*np.sin(E))[:,None]); n=br(np.c_[s.d[:,0]*4,s.d[:,1]*4,s.d[:,2]*1.1],1.,3,3); f.a(s,mx('#4A1605','#C4621A',ss(.25,.8,n)*.8+.2*ss(-.5,1.,s.d[:,2])),.16,0,1.,4)
    o=np.array([0,-.52,.10]); f.a(boule((.475,.30,.40),o,40,26),'#FFF8EC',.05,0,1.); I=pose(rev([(1e-3,.062),(.10,.060),(.20,.046),(.262,.018),(.272,-.02)],44),o+[0,-.262,0],(0,-1,0)); q=np.hypot(I.V[:,0],I.V[:,2]-.10); a=np.arctan2(I.V[:,2]-.10,I.V[:,0]); f.a(I,mx(deg(q,(0,'#7A2C00'),(.12,'#E07A00'),(.20,'#FFC928'),(.25,'#FFE98A'),(.27,'#3A1400')),'#7A3200',.35*(np.cos(a*15)>.3)*(q<.24)),.05,.25,1.)
    f.a(boule((.062,.035,.170),o+[0,-.310,0],18,14),'#080309',.03,0,1.); f.l(boule((.040,.02,.055),o+[.075,-.330,.10],10,8),'#FFFFFF',1.3)
    for h in (1,-1):
        t=np.linspace(-1,1,40); P=np.stack([.53*t,-.70-.13*(1-t*t)+.12*t*t*t*t,.10+h*.36*(1-np.abs(t)**2.2)],-1); f.a(tube(P,.085*(1-.75*np.abs(t)**3)+.004,10),'#7A2C0A' if h>0 else '#6A2408',.18,0,1.,4); f.os(tube(P+np.array([0,-.075,-h*.045]),.017*(1-.6*np.abs(t)**3),7))
    for i in range(9): a=PI*(.12+.76*i/8); L=.34 if i%2==0 else .22; d=np.array([math.cos(a),0,math.sin(a)]); f.os(axe(rot(rev([(.030,0),(.036,.06),(1e-3,1.)],8),y=PI/2),np.array([.60*math.cos(a),-.60+.10*abs(math.cos(a)),.16+.50*math.sin(a)]),d+np.array([0,-.22,0]),0,(L,1,1)))
    for i in range(6): a=i*TAU/6; f.fe((0,0,1.08),(math.cos(a),math.sin(a),-.10),0,.62,L=.55,l=.24,c=.12,c1='#D59A3A',c2='#7A4A12')
    tige(f,(0,0,1.10),.30,.06,.10); return f
@fruit
def fr_toki():  # cerise sablier : deux cerises de verre, le sable d'or coule de l'une à l'autre
    f=Fr(); f.vitre=('#FF2A48',.40); L=np.linspace(0,PI,30); 
    for s in (1,-1): f.w(dep(globe(48,30,r=(.60,.60,.60)),0,0,s*.60),'#FFB4BE',.30)
    f.w(rev([(.16,-.10),(.10,0),(.16,.10)],24),'#FFB4BE',.30)
    C=rev([(1e-3,.10),(.10,.22),(.30,.40),(.47,.60),(.50,.70),(.40,.72),(1e-3,.60)],40); f.a(C,mx('#FFE27A','#FFB52E',br(C.V,16.,2)),.6,0,.2); B=rev([(1e-3,-.60),(.16,-.72),(.34,-.92),(.45,-.98),(.38,-1.08),(1e-3,-1.17)],40); f.a(B,mx('#FFE27A','#FFB52E',br(B.V,16.,3)),.6,0,.2); f.a(tube([(0,0,.14),(0,0,-.30),(0,0,-.64)],[.030,.020,.020],8),'#FFCB45',.4,.4,.3)
    for z,s in ((1.20,1),(-1.20,-1)):
        p=[(1e-3,-.03),(.50,-.03),(.66,-.03),(.70,0),(.66,.05),(.56,.06),(.52,.11),(.30,.13),(1e-3,.13)]; R=rev(p,56); R.V[:,2]*=s; f.a(dep(R,0,0,z),mx('#5A2410','#9A4A1E',br(R.V*[1,6,6],2.,1)),.30,0,1.,1); f.os(dep(tube(cercle(.685,56,(0,0,0),(0,0,1)),.034,9),0,0,z+.0*s))
    for i in range(3): a=i*TAU/3+.52; x,y=.60*math.cos(a),.60*math.sin(a); f.os(dep(rev([(.045,-1.18),(.050,-1.05),(.030,-.95),(.045,-.55),(.030,-.35),(.052,0),(.030,.35),(.045,.55),(.030,.95),(.050,1.05),(.045,1.18)],12),x,y,0))
    for x in (-.16,.16): P=cb([(x*.6,0,1.30),(x*1.4,0,1.55),(x*.8,.02,1.82),(.10,.02,2.02)],18); f.a(tube(P,.036,8),'#5E8A2E',.4,0,.6)
    f.fe((.10,.02,1.98),(.95,-.30,.10),.3,1.,L=.72,l=.24); f.fe((.10,.02,1.98),(-.8,-.4,.35),-.2,.8,L=.55,l=.19); return f
@fruit
def fr_hebi():  # figue vipère : le serpent s'enroule autour de la figue
    f=Fr(); p=cb([(1e-3,0,-1.0),(.45,0,-.93),(.86,0,-.55),(.92,0,-.12),(.70,0,.32),(.36,0,.70),(.17,0,1.0),(.13,0,1.22)],46)[:,[0,2]]; s=rev(p,72,lambda A,T:1+.022*np.cos(9*A)*np.sin(PI*T)); z=s.V[:,2]; f.a(s,mx(deg(z,(-1,'#7A1E6E'),(-.3,'#4A1460'),(.4,'#3E6A2C'),(1.2,'#A8C84A')),'#C77AD0',.30*(np.cos(9*s.az)>.75)*ss(-1,.6,-z+.3)),.22,0,1.,4)
    n=170; t=np.linspace(0,1,n); a=-PI/2+.55+TAU*1.92*(t-1); h=-.86+1.72*t**1.02; rr=np.interp(h,p[:,1],p[:,0]); e=.118*np.interp(t,[0,.12,.5,.86,.94,1],[.08,.55,1.,1.05,.85,.95]); P=np.stack([(rr+e*.86)*np.cos(a),(rr+e*.86)*np.sin(a),h],-1); q=cb([P[-6],P[-1],P[-1]+[.12,-.10,.22],P[-1]+[.05,-.26,.42],P[-1]+[-.02,-.52,.40]],34); P=np.vstack([P[:-6],q]); e=np.concatenate([e[:-6],np.linspace(.115,.105,34)]); k=16; S=tube(P,e,k,.92); m=len(P); i=np.repeat(np.arange(m),k); i=np.concatenate([i,[0,m-1]]); w=np.cumsum(np.r_[0,np.linalg.norm(np.diff(P,axis=0),axis=1)])[i]; lo=np.abs(np.mod(w/.30,1)-.5)*2; do=np.cos(S.a-PI/2)
    c=mx('#1E8A3A','#C8F04A',ss(.50,.62,lo*.6+.4*np.abs(np.sin(S.a)))); c=mx(c,'#0C3A1A',ss(.12,.02,np.abs(lo*.6+.4*np.abs(np.sin(S.a))-.52))); f.a(S,c,.20,0,1.,4)
    H=q[-1]; d=nrm(q[-1]-q[-4]); T=globe(30,22,lambda u,A,E:np.stack([u[:,0]*.200*(1+.25*np.maximum(0,u[:,1])),u[:,1]*.29,u[:,2]*.135],-1)); T=dep(rot(T,x=.10),*(H+np.array([0,-.12,.03]))); f.a(T,mx('#1E8A3A','#B8E84A',ss(.0,.10,T.V[:,2]-H[2]-.03)*.45),.18,0,1.,4)
    for x in (-1,1): c0=H+np.array([x*.135,-.22,.115]); f.a(boule(.070,c0,16,11),'#FFD21A',.05,.1,1.); f.a(boule((.016,.020,.052),c0+[x*.018,-.058,.006],8,7),'#0A0508',.05,0,1.); f.a(boule((.014,.010,.012),H+[x*.045,-.405,.055],6,5),'#0A2A10',.3,0,.5)
    for x in (-1,1): f.a(tube(cb([H+[0,-.38,-.02],H+[0,-.54,-.04],H+[x*.05,-.64,-.01]],10),[.020]*8+[.012,.004],6),'#F0143C',.2,0,1.)
    e=tige(f,(0,0,1.18),.20,.055,-.10); f.fe((0,.05,1.20),(.8,.5,.35),0,.9,L=.62,l=.28,dents=.25); return f
@fruit
def fr_ame():  # raisin bonbon : une grappe de berlingots
    f=Fr(); C=[('#F0186E','#FFF2F6'),('#0FA4E8','#F2FBFF'),('#FF8A00','#FFE14A'),('#7A2FF0','#F1E4FF'),('#12B868','#EFFFF4')]; B=[]
    for z,n,y in ((.55,4,0),(.55,3,.30),(.55,3,-.30),(.16,3,-.36),(.16,4,-.02),(.16,2,.30),(-.24,3,-.16),(-.24,2,.20),(-.24,2,-.46),(-.62,2,-.14),(-.62,1,.18),(-.62,1,-.42),(-.98,1,-.12)):
        for i in range(n): B.append(((i-(n-1)/2)*.44+.03*math.sin(i*5+z*9),y,z+.04*math.sin(i*3.1+y*7)))
    for i,p in enumerate(B):
        g=globe(40,17); a,b=C[(i*3+i//4)%5]; k=ss(-.05,.25,np.sin(g.az*4+g.el*2.2)); c=mx(a,b,k); g=rot(g,x=(i*1.3)%3,y=(i*.7)%2,z=i*2.); f.a(dep(g,*p,(.238,)*3),c,.07,0,1.)
    for j,(p,s) in enumerate((((-.86,-.05,.60),-1),((.88,-.02,.58),1),((.66,-.10,-.26),1))):
        for k in (0,): N=rev([(.035,0),(.05,.05),(.13,.20),(.19,.30),(.17,.31),(.02,.10),(1e-3,.06)],26,lambda A,T:1+.22*np.cos(9*A)*T); f.a(axe(rot(N,y=PI/2),p,(s,-.05,.12 if j<2 else -.1)),mx(C[j][0],'#FFFFFF',.35+.35*np.cos(9*N.az)),.10,0,1.)
    e=tige(f,(0,0,.70),.52,.055,.10,'#5E8A2E'); f.fe((0,0,.92),(-.92,-.35,.22),.15,1.15,L=.80,l=.34,dents=.30,bout=.62); f.fe((.04,0,1.02),(.92,-.30,.30),-.1,.9,L=.66,l=.28,dents=.30,bout=.62)
    t=np.linspace(0,1,46); a=t*TAU*2.1; r=.035+.150*(1-t); P=np.stack([.62+r*np.cos(a)*(1-0*t),-.1+0*t,1.05+.5*t*0+r*np.sin(a)+.26],-1); s=tube(P,.030,8); f.a(s,mx('#FF3F8E','#FFFFFF',ss(-.2,.2,np.sin(s.t*60))),.08,0,1.); return f
@fruit
def fr_fusen():  # pastèque ballon : elle flotte au bout de sa ficelle
    f=Fr(); p=cb([(1e-3,0,1.0),(.42,0,.92),(.82,0,.58),(.97,0,.10),(.84,0,-.40),(.52,0,-.82),(.20,0,-1.10),(.075,0,-1.20)],52)[:,[0,2]]; s=rev(p,96); A=s.az; z=s.V[:,2]; j=np.sin(z*13+3*np.sin(A*3))*.13+np.sin(z*29+A*2)*.06; k=np.cos(8*A+j*3.2); c=mx('#0F6B2E','#7ED348',ss(.05,.32,k)); c=mx(c,'#CFF08A',ss(.78,.98,k)*.8); f.a(s,c,.07,0,1.)
    K=rev([(.070,-1.18),(.060,-1.22),(.10,-1.28),(.17,-1.36),(.155,-1.375),(.05,-1.30),(1e-3,-1.29)],24,lambda a,T:1+.12*np.cos(6*a)*T); f.a(K,'#E8203E',.12,0,1.); f.os(tube(cercle(.072,20,(0,0,-1.215),(0,0,1)),.024,7))
    P=cb([(0,0,-1.28),(.10,0,-1.52),(-.10,0,-1.76),(.06,0,-2.00),(.02,0,-2.14)],40); f.os(tube(P,.015,6),c='#FFE2A0')
    T=np.array([(-.30,.10),(-.21,.03),(-.11,-.01),(0,-.025),(.11,-.01),(.21,.03),(.30,.10),(.02,.52),(-.02,.52)])*[1,-1]; r=pose(plaque(T,.12,.014),(.02,.06,-2.12),(0,-1,0)); f.a(r,'#1D8A3A',.2,0,1.); T2=np.array([(-.265,.135),(-.19,.075),(-.10,.040),(0,.028),(.10,.040),(.19,.075),(.265,.135),(.02,.50),(-.02,.50)])*[1,-1]; f.a(pose(plaque(T2,.135,.010),(.02,.068,-2.12),(0,-1,0)),'#FF3B52',.25,0,.9)
    for x,z in ((-.10,-2.27),(.05,-2.25),(.14,-2.30),(-.02,-2.36),(.03,-2.47)): f.a(boule((.016,.012,.028),(x+.02,-.072,z),7,6),'#160808',.1,0,1.)
    return f
@fruit
def fr_moku():  # olive fumée : la fumée sort du piment
    f=Fr(); s=globe(64,44,lambda d,A,E:d*[.74,.74,.94]*(1-.22*np.exp(-(E/.24)**2))[:,None]); n=br(s.d,5.,5); c=mx('#4E6414','#B3BE3C',.30+.45*ss(-1,1,s.d[:,2])+.5*(n-.5)); c=c*(1-.6*np.exp(-(s.el/.23)**4))[:,None]; f.a(rot(s,y=-.36),c,.12,0,1.,4); u=np.array([-math.sin(.36),0,math.cos(.36)]); f.a(pose(boule((.17,.17,.13),(0,0,0),18,12),u*.76,u),'#D8231C',.15,0,1.)
    rng=np.random.default_rng(4); P=[]   # la fumée monte en volutes, des boules de tailles mêlées
    for i in range(15):
        t=i/14; a=-.6+t*4.4; r=.06+.40*t; c=u*.86+np.array([r*math.cos(a)*.9+.34*t,-.22*math.sin(a)*t-.05,1.05*t**.8]); R=.13+.24*math.sin(PI*min(1,.12+t*.86))
        P.append((c,R)); m=2+int(3*t)
        for q in range(m): b=rng.random()*TAU; P.append((c+np.array([math.cos(b),.7*math.sin(b),.55*rng.random()-.2])*R*.80,R*(.45+.35*rng.random())))
    for i,(p,r) in enumerate(P): g=boule(r,p,14,9); f.a(g,mx('#6E5A9C','#F6F1FF',ss(-.9,.7,(g.V-p)[:,2]/r)*.75+.30*np.clip((p[2]-.7)/1.1,0,1)),.85,0,0)
    for q,r in (((-.95,-.3,.30),.10),((-.80,-.25,.62),.07),((1.02,-.1,.55),.08)): f.a(boule(r,q,12,9),'#D9CFF0',.85,0,0)
    f.fe(u*.70+[-.22,-.25,0],(-.92,-.25,-.10),.2,1.,L=.80,l=.13,c=.2,c1='#8AA04A',c2='#55682A'); f.fe(u*.60+[-.30,-.30,-.05],(-.75,-.45,-.60),.2,.9,L=.72,l=.12,c=.2,c1='#8AA04A',c2='#55682A'); return f
@fruit
def fr_memo():  # abricot mémoire : à la place du noyau, un cerveau
    f=Fr(); lim=lambda A:1.30+.05*np.sin(2*A)
    def co(d,A,E): e=lim(A)+(PI-lim(A))*(E/PI); D=np.stack([np.sin(e)*np.cos(A),np.sin(e)*np.sin(A),np.cos(e)],-1); co.D=D; return D*(1-.07*np.exp(-(np.abs(np.mod(A+PI/2+PI,TAU)-PI)/.13)**1.5)*ss(0,.5,np.sin(e)))[:,None]
    s=globe(80,40,co); D=co.D; f.a(s,mx(mx('#FF9A2E','#FFC45A',.5+.5*D[:,2]),'#E8452E',ss(.35,.9,D[:,0]*.7-D[:,1]*.35)*.6),.42,0,.35)
    A=np.linspace(0,TAU,81); V=np.concatenate([np.stack([r*np.sin(lim(A))*np.cos(A),r*np.sin(lim(A))*np.sin(A),r*np.cos(lim(A))+h],-1) for r,h in ((1.,0),(.985,.03),(.93,.045),(.80,.03),(.76,-.10))]); f.a(Su(V,grille(5,81,False)),mx('#FFB23E','#FFE3A6',np.repeat([0,.3,.8,1.,.6],81)),.25,0,.9)
    def cv(d,A,E): x=d[:,0]; w=br(d,2.1,2,2)*2.4+br(d,4.2,8,2)*.9; g=np.abs(np.sin(w*PI*2.1+np.abs(x)*5)); k=1-np.exp(-(np.abs(x)/.055)**2); cv.g=g*k; return np.stack([d[:,0]*.80,d[:,1]*.76,d[:,2]*.80+.30],-1)+d*(.085*(g**.7-.6)*k-.12*(1-k))[:,None]
    b=globe(150,84,cv); f.a(b,mx('#C42A60','#FFB8CE',ss(.05,.75,cv.g)),.22,0,1.)
    for i,d in enumerate(fib(26)):
        if d[2]>.05 and abs(d[0])>.12: p=np.array([d[0]*.80,d[1]*.76,d[2]*.80+.30])+d*.055; f.l(boule(.030,p,9,7),['#FFE24A','#7FF0FF'][i%2],1.5); 
    N=[np.array([d[0]*.80,d[1]*.76,d[2]*.80+.30])+d*.045 for d in fib(26) if d[2]>.05 and abs(d[0])>.12]
    for i in range(len(N)-3):
        p,q=N[i],N[i+3]
        if np.linalg.norm(p-q)<.62 and p[0]*q[0]>0: m=(p+q)/2; c=np.array([0,0,.3]); m=c+nrm(m-c)*(.5*(np.linalg.norm(p-c)+np.linalg.norm(q-c))+.02); f.os(tube(cb([p,m,q],12),.011,6))
    f.fe((.55,.60,.35),(.75,.25,.55),.2,1.,L=.72,l=.27); f.fe((.50,.62,.35),(-.1,.5,.9),0,.8,L=.6,l=.22); return f
@fruit
def fr_ishi():  # amande de pierre : taillée dans le calcaire, réparée à l'or, un peu de mousse
    f=Fr(); s=globe(18,13,lambda d,A,E:np.stack([d[:,0]*.82*(1-.42*np.maximum(0,d[:,2])**2.2),d[:,1]*.62*(1-.35*np.maximum(0,d[:,2])**2.),d[:,2]*1.12+.12*np.maximum(0,d[:,2])**6],-1)); s.V=s.V*(1+.13*(br(s.d,2.6,4,2)-.5))[:,None]; g=globe(74,54,lambda d,A,E:np.stack([d[:,0]*.80*(1-.42*np.maximum(0,d[:,2])**2.2),d[:,1]*.60*(1-.35*np.maximum(0,d[:,2])**2.),d[:,2]*1.12+.12*np.maximum(0,d[:,2])**6],-1)); q=fib(46,.4); dd=g.d@q.T; i=dd.argmax(1); tail=np.sort(dd,1)[:,::-1]; bord=ss(-.012,.050,tail[:,0]-tail[:,1]); fa=np.array([.5+.5*math.sin(j*12.9) for j in range(46)])[i]
    n=br(g.V,7.,2,4); V=g.V*(1+.055*(fa-.5)-.045*(1-bord)+.03*(n-.5))[:,None]; g=g.copie(V); c=mx('#6F675C','#C9BFAE',.18+.45*fa+.55*(n-.25)); c=mx('#2E2822',c,.25+.75*bord); mo=ss(.52,.66,br(g.V,2.7,9,3)+.24*g.d[:,2]-.02); f.a(g,mx(c,mx('#3E6E22','#9CC63C',n),mo),.78,0,0,3)
    for k,(a0,l0) in enumerate(((.10,.62),(-.42,.25),(.52,-.05))):
        t=np.linspace(0,1,26); a=a0+.34*np.sin(t*5+k*2)*t+(.20 if k%2 else -.16)*t; l=l0-t*(1.15-.2*k); d=np.stack([np.cos(l)*np.sin(a),-np.cos(l)*np.cos(a),np.sin(l)],-1); j=(g.d@d.T).argmax(0); P=g.V[j]*1.004; P=np.vstack([P[:1],(P[:-2]+P[1:-1]*2+P[2:])/4,P[-1:]]); f.os(tube(P,.026*np.sin(PI*np.linspace(.08,.97,26))**.6+.004,7),ru=.12)
        if k<2: b=[P[10],P[10]+(P[14]-P[10])*.4+[.14*(1 if k else -1),-.01,.02],P[14]+[.26*(1 if k else -1),.06,.02]]; f.os(tube(cb(b,12),np.linspace(.018,.004,12),6),ru=.12)
    rng=np.random.default_rng(3)
    for i in np.where(mo>.9)[0][::9]: f.a(boule(.035+.035*rng.random(),g.V[i],8,6),mx('#4E7E2A','#B5D94E',rng.random()),.9,0,0)
    for i in range(5): a=i*2.4; f.a(rot(dep(globe(6,4,r=(.10,.08,.07)),.80*math.cos(a),-.45+.35*math.sin(a),-1.12),0,0,0),'#8E8474',.8,0,0,3,dur=True)
    return f
def oeil2(f,p,d,r=.10,iris='#120A20',blanc=True,e=1.):  # un œil vif, posé sur la peau
    d=nrm(np.asarray(d,float)); p=np.asarray(p,float)
    if blanc: f.a(pose(boule((r,r*1.12*e,r*.55),(0,0,0),18,12),p,d),'#FFFDF6',.05,0,1.)
    f.a(pose(boule((r*.60,r*.72*e,r*.36),(0,0,0),16,10),p+d*r*.30,d),iris,.04,0,1.); f.l(boule(r*.17,p+d*r*.62+np.array([r*.18,0,r*.26]),7,5),'#FFFFFF',1.3)
def plume3(f,p,d,L=.6,l=.12,c1='#1F6FE0',c2='#7FE3FF',t=0.,c=.25,bord=True):  # plume d'émail au rachis d'or
    F=feuille(L,l,c,.18,18,.016,bout=.95); k=np.exp(-(F.y/.10)**2)*(1-F.dessous); q=mx(c1,c2,ss(.15,1,F.t)*.9+.1*F.y); q=q*(1-.22*(np.sin(F.t*60+F.y*7)>.3)[:,None]); q=q*(1-k[:,None])+hx('#FFC94A')*k[:,None]; f.a(axe(F,p,d,t),q,.24,k*(not fr_outils.LEGER),.9,5)
@fruit
def fr_tori():  # pêche du coq : crête, bec, ailes et queue de fête
    f=Fr(); f.ang=.62; s=globe(84,56,lambda d,A,E:d*(1-.085*np.exp(-(np.abs(np.mod(A-PI/2+PI,TAU)-PI)/.15)**1.5)*np.sin(E)**.4)[:,None]*[.96,.96,.98]+np.stack([0*A,0*A,-.10*np.maximum(0,-d[:,2])**7],-1)); d=s.d; k=ss(-.3,.9,-d[:,1]*.30+d[:,0]*.35+.35*d[:,2]+.35*(br(d,2.4,2)-.3)); c=mx('#FFB65E','#FF4E63',k); c=mx(c,'#FFE3B0',ss(.3,1,-d[:,2])*.45); f.a(s,c,.46,0,.25)
    for y,z,r in ((-.62,.98,.17),(-.36,1.24,.24),(-.02,1.32,.26),(.30,1.18,.21)): f.a(rot(dep(globe(20,14,r=(.115,r*.92,r*1.25)),0,0,0),x=(y+.1)*-.55).copie(rot(globe(20,14,r=(.115,r*.92,r*1.25)),x=(y+.1)*-.55).V+[0,y,z]),mx('#B80C1A','#FF3A32',np.linspace(1,0,282)),.15,0,1.)
    f.a(dep(rot(globe(24,14,r=(.12,.62,.20)),x=-.10),0,-.14,.96),'#C80F1D',.15,0,1.)
    for h,z in ((1,.10),(-1,-.045)): b=rev([(.190,0),(.175,.12),(.105,.30),(1e-3,.46 if h>0 else .32)],20); b.V[:,1]*=.62; f.a(axe(rot(b,y=PI/2),(0,-.90,.06+z*.6),(0,-1,-.10 if h>0 else -.30)),mx('#FFC02E','#FF8A00',.35 if h>0 else .9),.13,.0,1.)
    for x in (-.085,.085): f.a(boule((.085,.065,.175),(x,-.955,-.27),14,10),'#DA1722',.13,0,1.)
    for x in (-1,1):
        oeil2(f,(x*.37,-.84,.32),(x*.36,-.9,.24),.165,e=1.15); f.a(tube(cb([(x*.20,-.90,.56),(x*.38,-.86,.60),(x*.54,-.72,.52)],10),.040*np.sin(PI*np.linspace(.12,.88,10)),8),'#8A2A1E',.3,0,.5)
        for i in range(6): plume3(f,(x*.90,-.02+.02*i,.28-.085*i),(x*(.62+.05*i),.10,.62-.27*i),.80-.055*i,.150,['#1246B0','#1553C8','#1F86E8','#17A9B8','#1FBF8A','#8FD84A'][i],['#3FA0FF','#4FC3FF','#9BE8FF','#9FF5E6','#D2FFC2','#F6FFB0'][i],x*1.25,.16)
        f.a(dep(globe(24,16,r=(.16,.34,.30)),x*.90,.02,.12),mx('#FF6A3E','#FFB45E',.5),.4,0,.4)
    for i in range(9): a=(i-4)/4.; plume3(f,(a*.22,.72,.30-.15*abs(a)),(a*.95,.62,1.15-.62*abs(a)),1.55-.30*abs(a),.200,['#0B5E4A','#0E8A5E','#1553C8','#0FA08A','#C8102E','#0FA08A','#1553C8','#0E8A5E','#0B5E4A'][i],['#3FE0A0','#B8F06A','#5AC8FF','#7FFFE0','#FFB23E','#7FFFE0','#5AC8FF','#B8F06A','#3FE0A0'][i],1.1,.30)
    return f
@fruit
def fr_ryu():  # pitaya dragon : écailles, cornes d'or et regard de braise
    f=Fr(); f.a(globe(64,42,r=(.80,.78,1.0)),mx('#C2125E','#FF3F8E',.5+.5*globe(64,42).d[:,2]),.24,0,1.,4); n=0
    for r in range(6):
        z=-.80+r*.31; m=[7,9,10,10,9,7][r]
        for i in range(m):
            a=TAU*(i+.5*(r%2))/m+.05; q=math.sqrt(max(.05,1-z*z)); p=np.array([.80*q*math.cos(a),.78*q*math.sin(a),z])
            if p[1]<-.50 and -.12<z<.40 and abs(p[0])<.55: continue
            o=nrm(p*[1.55,1.6,1.]); u=nrm(o*(.62+.08*r)+np.array([0,0,1.05])); F=feuille(.40+.05*r*(r<5),.165,.30,.35,12,.022,bout=.62); c=deg(F.t,(0,'#E01F72'),(.45,'#F0508E'),(.72,'#9BD04A'),(1,'#45C257')); f.a(axe(F,p*.95,u,0),c,.24,0,1.,5); n+=1
    for i in range(6): a=TAU*i/6; f.a(axe(feuille(.62,.13,.35,.3,12,.02,bout=.6),(.16*math.cos(a),.16*math.sin(a),.86),(.45*math.cos(a),.45*math.sin(a),1)),deg(feuille(.62,.13,.35,.3,12,.02,bout=.6).t,(0,'#E8307E'),(.5,'#8CCB45'),(1,'#3FAE45')),.24,0,1.,5)
    for x in (-1,1):
        P=cb([(x*.34,-.40,.70),(x*.56,-.50,.98),(x*.60,-.42,1.30),(x*.44,-.36,1.56)],26); t=np.linspace(0,1,26); f.os(tube(P,(.105*(1-t**1.5)+.004)*(1+.10*np.sin(t*44)*(t<.75)),12),ru=.15)
        E=pose(boule((.155,.105,.075),(0,0,0),20,13),(x*.31,-.735,.17),(x*.34,-1,.12),x*.28); f.a(E,'#FFC21A',.05,.05,1.); f.a(pose(boule((.026,.092,.04),(0,0,0),10,8),(x*.316,-.792,.175),(x*.34,-1,.12),x*.10),'#120308',.04,0,1.); f.l(boule(.022,(x*.316+.05,-.835,.225),7,5),'#FFFFFF',1.3)
        f.a(tube(cb([(x*.08,-.80,.26),(x*.30,-.83,.36),(x*.52,-.70,.40)],14),.052*(1-.6*np.abs(np.linspace(-1,1,14))**2),9,.7),'#A80E50',.24,0,1.)
        f.a(boule((.030,.02,.022),(x*.085,-.815,-.085),8,6),'#5A0628',.3,0,.5)
        T=rev([(.040,0),(.030,.07),(1e-3,.16)],8); f.a(axe(rot(T,y=PI/2),(x*.17,-.775,-.235),(0,-.15,-1)),'#FFF8E8',.12,0,1.)
    f.a(tube(cb([(-.32,-.735,-.20),(-.12,-.795,-.245),(.12,-.795,-.245),(.32,-.735,-.20)],18),.022,7),'#7A0A3A',.3,0,.6)
    return f
@fruit
def fr_mitsu():  # coing miel : le miel coule, l'abeille arrive
    f=Fr(); p=cb([(1e-3,0,-.92),(.40,0,-.98),(.84,0,-.66),(.96,0,-.18),(.78,0,.30),(.50,0,.66),(.34,0,.92),(.14,0,1.0),(1e-3,0,.94)],56)[:,[0,2]]; s=rev(p,80,lambda A,T:1+.045*np.cos(5*A+.4)*np.sin(PI*T)); n=br(s.V,2.6,6); f.a(s,mx(mx('#F2B81E','#FFE45A',.3+.7*n),'#A9C23A',ss(.5,1.,s.V[:,2])*.55),.26,0,.9,4)
    R=lambda z:np.interp(z,p[::-1,1] if p[0,1]>p[-1,1] else np.sort(p[:,1]),p[np.argsort(p[:,1]),0]); nu=110; A=np.linspace(0,TAU,nu,endpoint=False); lim=.40-.34*np.maximum(0,np.sin(A*4+.6))**2.-.62*np.maximum(0,np.sin(A*4+.6))**9*(.45+.55*np.sin(A*1.5+2.)**2)-.10*np.sin(A*9); nv=24; T=np.linspace(0,1,nv)[:,None]; Z=.985+(lim[None]-.985)*T**.9; r=R(Z)*(1+.045*np.cos(5*A+.4)[None]*np.sin(PI*(Z+1)/2)); ep=.050+.050*np.exp(-((T-.90)/.10)**2); ep=ep*np.sqrt(np.clip(1-T**14,0,1)); r=r*(T>0)+ep; r[0]=.02; H=Su(np.stack([r*np.cos(A),r*np.sin(A),Z+.03*(1-T)],-1).reshape(-1,3),grille(nv,nu)); f.a(H,deg(np.repeat(T.ravel(),nu),(0,'#FFB52E'),(.6,'#F08A0A'),(1,'#C85A00')),.03,0,1.)
    for a,z in ((-1.9,-.62),(-.55,-.80)): f.a(boule((.055,.055,.085),(1.02*R(z)*math.cos(a),1.02*R(z)*math.sin(a),z),12,10),'#E07A08',.03,0,1.)
    e=tige(f,(0,0,1.0),.26,.055,-.08); f.fe((0,0,1.10),(-.9,-.35,.35),.2,1.,L=.62,l=.24)
    ro=np.argsort(p[:,1]); RZ=lambda z:np.interp(z,p[ro,1],p[ro,0]); h=.150  # des alvéoles d'or posées sur la peau
    for i,(x,y) in enumerate(((0,0),(1,0),(.5,.866),(-.5,.866),(-1,0),(-.5,-.866),(.5,-.866),(1.5,-.866),(1.5,.866))):
        X,Z=.20+x*h*1.76,-.38+y*h*1.76; g=lambda X,Z:np.array([X,-math.sqrt(max(.02,RZ(Z)**2-X*X)),Z]); P=g(X,Z); d=nrm(np.cross(g(X+.03,Z)-P,g(X,Z+.03)-P)); d=d if d[1]<0 else -d; C=cercle(h,6,P+d*.035,d); f.os(tube(np.vstack([C[:-1],C[:1]]),.026,6)); f.a(pose(rev([(1e-3,.030),(h*.90,.012),(h*.92,-.04)],6),P,d),['#FFA41E','#FFC84A','#C86A08'][i%3],.05,0,1.)
    b=np.array([.98,-.42,.98]); B=globe(28,20,r=(.225,.165,.165)); f.a(dep(rot(B,y=.25),*b),mx('#FFC91F','#1A0F08',ss(.10,.28,np.sin(B.V[:,0]*27+1.3))),.30,0,.7); f.a(boule(.125,b+[-.25,-.02,.07],16,11),'#1A0F08',.2,0,.9)
    for y in (-.055,.055): f.a(boule((.035,.03,.045),b+[-.35,y,.09],10,7),'#FFFFFF',.05,0,1.); f.a(boule((.018,.02,.026),b+[-.38,y,.09],8,6),'#0A0508',.05,0,1.); f.a(tube(cb([b+[-.29,y,.17],b+[-.38,y*1.6,.27],b+[-.45,y*2,.27]],8),.010,5),'#1A0F08',.3,0,.5)
    for s in (-1,1): W=globe(20,10,r=(.13,.26,.014)); f.w(dep(rot(W,x=s*.55,z=s*-.2),*(b+[.02,s*.20,.22])),'#E8F6FF',.45)
    t=np.linspace(0,1,24); 
    for i in range(7): f.l(boule(.016,b+[.32+.10*i,.06*i,-.10*i+.16*math.sin(i*.9)],6,5),'#FFD25A',1.)
    return f
@fruit
def fr_nami():  # orange tsunami : on regarde dans le rouleau, l'orange au milieu
    f=Fr(); O=np.array([.10,-.12,-.12]); s=globe(84,56,r=(.70,.70,.68)); n=br(s.d,15.,3,2); s.V=s.V*(1-.026*ss(.55,.8,n))[:,None]+O; f.a(s,mx(mx('#FF7A0A','#FFA826',.4+.6*br(s.d,2.,2)),'#D85500',ss(.55,.85,n)*.7),.24,0,1.,4); tige(f,O+[0,0,.66],.12,.05,.03); f.fe(O+[0,0,.72],(.85,-.4,.40),.2,1.,L=.55,l=.20)
    C=cb([(1.35,0,-.74),(.55,0,-1.02),(-.45,0,-1.00),(-1.12,0,-.45),(-1.25,0,.35),(-.86,0,1.06),(-.12,0,1.38),(.58,0,1.20),(.92,0,.78),(.84,0,.44)],110); t=np.linspace(0,1,110); k=36; a=np.linspace(0,TAU,k,endpoint=False)
    R=np.interp(t,[0,.1,.28,.45,.62,.78,.90,1],[.05,.17,.27,.31,.25,.17,.10,.03]); Y=np.interp(t,[0,.12,.3,.5,.7,.86,1],[.30,.62,.80,.82,.74,.60,.40]); T=nrm(np.gradient(C,axis=0)); W=np.stack([-T[:,2],0*t,T[:,0]],-1); ri=1+.10*np.cos(a*9+t[:,None]*5)*np.interp(t,[0,.2,1],[0,1,1])[:,None]
    V=(C[:,None]+W[:,None]*(R[:,None]*ri*np.cos(a))[...,None]+np.array([0,1.,0])*(Y[:,None]*np.sin(a)*(1+.06*np.cos(a*9+t[:,None]*5)))[...,None]).reshape(-1,3); S=Su(V,grille(110,k)); tt=np.repeat(t,k); aa=np.tile(a,110); st=.5+.5*np.cos(aa*9+tt*5+1.6*(br(V,2.2,1)-.5)); c=deg(tt,(0,'#0A4488'),(.30,'#0A57A6'),(.62,'#1C8FD2'),(.86,'#6FD3F2'),(1,'#E8FBFF')); c=mx(c,'#E4FAFF',ss(.70,.95,st)*ss(.18,.75,tt)*.85); c=mx(c,'#062E66',ss(.40,.05,st)*.40); f.a(S,c,.06,0,1.)
    rng=np.random.default_rng(8); L=V.reshape(110,k,3)
    for i in range(0,k):  # l'écume au bout du rouleau, en griffes rondes
        for m,(u,q) in enumerate(((109,.075),(105,.105),(100,.085))): p=L[u,i]; f.a(boule(q*(.75+.5*rng.random()),p+rng.normal(0,.022,3)+[.03,0,-.02],9,6),'#FFFFFF' if m<2 else '#E6F8FF',.5,0,.4)
    for i in range(9): y=(i-4)/4*.40; b=np.array([.86+.05*math.sin(i*2.),y,.42]); f.a(tube(cb([b,b+[.05,-.02,-.12],b+[-.02,-.03,-.24],b+[-.12,-.03,-.30]],9),[.055,.05,.045,.04,.034,.028,.022,.014,.005],7),'#FFFFFF',.5,0,.4)
    for i in range(26): x=-1.0+2.35*rng.random(); f.a(boule(.05+.06*rng.random(),(x,-.72+.10*rng.random()-.10*math.cos(x),-1.02+.05*rng.random()+(.10 if x<-.5 else 0)),9,6),'#F4FCFF',.5,0,.4)
    for i in range(14): g=rng.random()*1.9-.2; f.a(boule(.020+.030*rng.random(),(-.35+1.35*math.cos(g)+.1*rng.normal(),-.35+.25*rng.normal(),.45+1.18*math.sin(g)+.05*rng.normal()),9,7),'#BFF0FF',.04,0,1.)
    return f
@fruit
def fr_kage():  # myrtille ombre : un masque de Venise dans l'ombre
    f=Fr(); s=globe(84,56,lambda d,A,E:1-.16*np.exp(-(E/.30)**2)); f.a(s,mx(mx('#141A44','#3B4FA8',.35+.5*s.d[:,2]*.6+.6*(br(s.d,3.,2)-.4)),'#A9B8E8',ss(.55,.85,br(s.d,2.2,7))*.35*ss(-.2,.8,s.d[:,2])),.30,0,.7,4)
    for i in range(5): a=i*TAU/5+.3; f.a(axe(feuille(.40,.20,.45,.2,10,.03,bout=.55),(.12*math.cos(a),.12*math.sin(a),.86),(math.cos(a),math.sin(a),.75)),mx('#0E1236','#3E4E9A',feuille(.40,.20,.45,.2,10,.03,bout=.55).t),.35,0,.6)
    def masque(sx): 
        P=cb([(0,.17),(.22,.26),(.55,.30),(.90,.52),(.98,.40),(.90,.06),(.68,-.20),(.36,-.27),(.14,-.12),(0,-.20)],46)[:,:2] if False else cb([(0,.17,0),(.22,.26,0),(.55,.30,0),(.90,.52,0),(.98,.40,0),(.90,.06,0),(.68,-.20,0),(.36,-.27,0),(.14,-.12,0),(0,-.20,0)],46)[:,:2]; return P*[sx,1]
    R=1.05; O=cb([(.20,.03,0),(.40,.13,0),(.66,.13,0),(.58,-.03,0),(.38,-.09,0),(.24,-.05,0),(.20,.03,0)],30)[:,:2]
    from matplotlib.path import Path
    for sx,c in ((-1,'#C8102E'),(1,'#14121E')):
        P=masque(sx); g=np.stack(np.meshgrid(np.linspace(0,1.02,60),np.linspace(-.30,.56,52),indexing='ij'),-1); q=g.reshape(-1,2)*[sx,1]; k=Path(P).contains_points(q,radius=.0)|Path(P).contains_points(q,radius=.012*sx)|Path(P).contains_points(q,radius=-.012*sx); 
        i=np.arange(60*52).reshape(60,52); F4=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4); F4=F4[k[F4].all(1)]; z=.045+.05*np.exp(-(q[:,0]/.10)**2)*(q[:,1]<.16); f.a(sur(Su(np.c_[q,z],F4),R-.02,0,.06),c,.10,0,1.,4)
        for C,r in ((P,.026),(np.vstack([O*[sx,1]]),.024)): zc=.055+.05*np.exp(-(C[:,0]/.10)**2)*(C[:,1]<.16); f.os(tube(sur(Su(np.c_[C,zc],np.zeros((1,3),int)),R-.02,0,.06).V,r,8))
        E=plaque(O[:-1]*[sx,1],.012,.002); f.a(sur(dep(E,0,0,.048),R-.02,0,.06),'#050308',.5,0,.2); p=sur(Su(np.array([[.43*sx,.03,.075]]),np.zeros((1,3),int)),R-.02,0,.06).V[0]; f.l(boule((.075,.03,.036),p,14,9),'#FF3A2A' if sx<0 else '#FFC22E',1.2)
        for j in range(3): d=sur(Su(np.array([[(.62+.12*j)*sx,.30-.10*j,.075]]),np.zeros((1,3),int)),R-.02,0,.06).V[0]; f.a(boule(.034,d,10,7),['#FFD25A','#FFFFFF','#FFD25A'][j],.06,.2,1.)
    for j,(a,L) in enumerate(((1.10,.95),(1.32,1.05),(.88,.80))): plume3(f,(.78,-.55,.50),(math.cos(a)*.9,-.05+.1*j,math.sin(a)),L,.13,['#7A0A1E','#C8102E','#E8364A'][j],['#E8364A','#FF7A6A','#FFB09A'][j],0,.45)
    for a0,h,k in ((-2.5,.95,1),(-.55,.85,-1)): P=cb([(.95*math.cos(a0+k*.35*t)*(1+.35*t),.95*math.sin(a0+k*.35*t)*(1+.2*t),-.88+h*t-.12*math.sin(t*5)) for t in np.linspace(0,1,6)],26); f.a(tube(P,.10*(1-np.linspace(0,1,26))**.8+.003,9),mx('#1A1030','#6A3AB0',np.r_[np.repeat(np.linspace(0,1,26),9),0,1]),.35,0,.5)
    return f
@fruit
def fr_doku():  # kaki poison : le venin coule, un crâne veille
    f=Fr(); s=globe(84,54,lambda d,A,E:d*[1.02,.98,.86]*(1+.055*np.cos(4*A+PI/4*0)*np.sin(E)**2)[:,None]*(1-.10*np.exp(-(E/.35)**2))[:,None]); f.a(s,mx('#2A0A4A','#8A2FD0',.40+.45*s.d[:,2]*.7+.5*(br(s.d,2.6,4)-.45)),.13,0,1.,4)
    lim=lambda a:.78+.34*np.maximum(0,np.sin(a*4.+.4))**2+.55*np.maximum(0,np.sin(a*4.+.4))**10*(.4+.6*np.sin(a*1.5+1.)**2)+.07*np.sin(a*11); n=calotte(lim,1.05,.96,110,26); ep=1+.05*np.exp(-((n.t-.9)/.10)**2); V=n.V*ep[:,None]; r=np.linalg.norm(V,axis=1); d=V/r[:,None]; az=np.arctan2(d[:,1],d[:,0]); el=np.arccos(np.clip(d[:,2],-1,1)); V=d*r[:,None]*[1.02,.98,.86]*(1+.055*np.cos(4*az)*np.sin(el)**2)[:,None]*(1-.10*np.exp(-(el/.35)**2))[:,None]; f.a(n.copie(V),deg(n.t,(0,'#2FA81A'),(.6,'#5CE02A'),(1,'#C8FF5A')),.03,0,1.)
    for i in range(4): a=i*TAU/4+PI/4; F=feuille(.72,.34,.22,.10,16,.024,bout=.70,dents=.10); f.a(axe(F,(.08*math.cos(a),.08*math.sin(a),.80),(math.cos(a),math.sin(a),.10)),mx('#2A7A34','#7CC84A',F.t*.6+.4*F.y),.34,0,.7,4)
    f.a(tube([(0,0,.76),(0,0,.90),(.02,0,1.02)],[.085,.060,.075],10),'#3A2A18',.5,0,.4)
    o=np.array([0,-.955,-.10]); K=globe(44,30,lambda d,A,E:np.stack([d[:,0]*(.30-.075*ss(.05,-.6,d[:,2])),d[:,1]*.15,d[:,2]*.30],-1)); f.a(K.copie(K.V+o),'#FFF6E0',.25,0,.9)
    for x in (-.115,.115): f.a(boule((.082,.055,.088),o+[x,-.125,.0],16,11),'#1E0634',.15,0,.8); f.l(boule((.026,.02,.026),o+[x,-.172,.0],9,7),'#8CFF3A',1.4)
    f.a(boule((.030,.03,.045),o+[0,-.142,-.115],8,6),'#1E0634',.2,0,.6)
    for x in (-.115,-.040,.040,.115): f.a(boule((.036,.055,.062),o+[x,-.075,-.295],10,8),'#FFF6E0',.2,0,.9)
    for x,z,r in ((-1.15,.62,.10),(-1.30,.22,.065),(1.18,.70,.12),(1.34,.30,.07),(1.05,1.05,.06),(-.98,.98,.055)): f.w(boule(r,(x,-.25,z),18,12),'#8CFF4A',.40); f.l(boule(r*.18,(x-.35*r,-.25-r*.8,z+.40*r),6,5),'#F2FFE0',1.2)
    for x,z in ((-.52,-1.02),(.60,-1.10)): f.a(boule((.055,.055,.085),(x,-.5,z),12,10),'#7CF03A',.03,0,1.)
    return f
@fruit
def fr_kaze():  # clémentine mistral : le vent la pèle
    f=Fr(); s=globe(100,44,lambda d,A,E:d*[.83,.83,.74]*(1-.085*(1-np.abs(np.cos(5*A+.3))**.35)*np.sin(E)**.6)[:,None]); k=1-np.abs(np.cos(5*s.az+.3))**.35; f.a(s,mx(mx('#FF9A1E','#FFB84A',br(s.d,6.,2)),'#FFF0D0',ss(.35,.9,k)*.8+.35*ss(.75,.9,br(s.d*[8,8,2],1.,5))),.20,0,1.)
    lim=lambda A:1.42+.16*np.sin(A*1+.6)+.05*np.sin(5*A)
    def pe(d,A,E): e=lim(A)+(PI-lim(A))*(E/PI); D=np.stack([np.sin(e)*np.cos(A),np.sin(e)*np.sin(A),np.cos(e)],-1); pe.D=D; n=br(D,15.,3,2); pe.n=n; return D*[.92,.92,.83]*(1-.022*ss(.55,.8,n))[:,None]
    q=globe(90,34,pe); f.a(q,mx('#FF8A10','#D85A00',ss(.55,.85,pe.n)*.6),.26,0,.95,4); A=np.linspace(0,TAU,91); e=lim(A); C=np.stack([np.sin(e)*np.cos(A),np.sin(e)*np.sin(A),np.cos(e)],-1); f.a(tube(C*[.885,.885,.80],.042,8),'#FFF3DC',.5,0,.3)
    n=150; t=np.linspace(0,1,n); a=lim(0)*0+.6-TAU*1.55*t; rad=.93+.20*np.sin(PI*t)+.55*t**2; z=.10+1.05*t+.10*np.sin(t*9); P=np.stack([rad*np.cos(a)+.30*t**2,rad*np.sin(a),z],-1); L=.17*np.sin(PI*np.clip(t*.92+.05,0,1))**.5; T=nrm(np.gradient(P,axis=0)); up=nrm(np.stack([.35*np.cos(a),.35*np.sin(a),1+0*a],-1)); up=nrm(up-T*(up*T).sum(1)[:,None]); N=np.cross(T,up); w=np.linspace(-1,1,7)
    for s_,c in ((1,'#FF8A10'),(-1,'#FFF0D8')): V=(P[:,None]+up[:,None]*(L[:,None]*w)[...,None]+N[:,None]*(s_*.014+.06*(w**2)*L[:,None])[...,None]).reshape(-1,3); sgn=1 if np.sum(N[10]*np.r_[P[10][:2],0])>0 else -1; f.a(Su(V,grille(n,7,False)),c if sgn>0 else ('#FFF0D8' if c=='#FF8A10' else '#FF8A10'),.35,0,.6)
    for r0,z0,h,ph,c in ((1.28,-.50,.50,2.2,'#8FF0D0'),(1.42,.05,.62,4.2,'#DFFBF0'),(1.20,-.85,.30,.4,'#4FD6A8')): t=np.linspace(0,1,70); a=ph-TAU*.72*t; P=np.stack([r0*np.cos(a),r0*np.sin(a)*.9,z0+h*t+.05*np.sin(t*8)],-1); f.l(tube(P,.030*np.sin(PI*np.linspace(.02,.98,70))**.8+.002,7,.6),c,.95)
    for p,d,L in (((1.20,-.55,1.00),(.6,-.3,.6),.44),((-1.15,-.50,.70),(-.6,-.2,.7),.40),((.55,-.6,1.55),(.8,-.1,.4),.36),((-.72,-.3,1.42),(-.3,-.3,.8),.34)): f.fe(p,d,.5,1.,L=L,l=.15)
    return f
@fruit
def fr_bari():  # châtaigne bouclier : la bogue hérissée porte un écu d'émail
    f=Fr(); f.a(globe(40,26,r=(.80,.80,.78)),'#4A5A1C',.7,0,.1); D=fib(360)
    for i,d in enumerate(D):
        if d[1]<-.70 : continue
        h=.34+.14*((i*7)%5)/4; q=nrm(d+.22*np.array([math.sin(i*1.7),math.cos(i*2.3),math.sin(i*3.1)])); f.a(pose(rev([(.040,-.06),(.028,h*.45),(1e-3,h)],5),d*[.80,.80,.78],q),deg(np.r_[np.zeros(5),np.full(5,.45),np.ones(5)],(0,'#55681E'),(.45,'#9DB23A'),(1,'#F2E08A')),.45,0,.4)
    for x,z,g in ((-.42,.60,.20),(.42,.60,-.20)): c=globe(40,28,lambda d,A,E:np.stack([d[:,0]*.36,d[:,1]*.30,d[:,2]*.36+.10*np.maximum(0,d[:,2])**5],-1)); f.a(dep(rot(c,y=-g),x,-.42,z),mx('#4A1806','#A8481A',.45+.4*c.d[:,2]+.4*(br(c.d*[6,6,1],1.,3)-.5)),.08,0,1.,4)
    P=cb([(0,.66,0),(.30,.58,0),(.60,.62,0),(.62,.20,0),(.52,-.22,0),(.28,-.58,0),(0,-.80,0),(-.28,-.58,0),(-.52,-.22,0),(-.62,.20,0),(-.60,.62,0),(-.30,.58,0),(0,.66,0)],90)[:-1,:2]; o=(0,-.90,-.10); d=(0,-1,.06)
    f.os(pose(plaque(P*1.13,.13,.040),o,d)); B=plaque(P*.93,.055,.020); f.a(pose(dep(B,0,0,.13),o,d),mx('#0B4FC8','#3FC0FF',ss(-.8,.7,np.asarray(B.V[:,1]))),.10,0,1.,4)
    H=[(r*(1. if i%2==0 else .42)*math.cos(PI/2+i*PI/5),r*(1. if i%2==0 else .42)*math.sin(PI/2+i*PI/5)) for r in (.30,) for i in range(10)]; f.os(pose(dep(plaque(np.array(H),.055,.018),0,.08,.18),o,d),ru=.12)
    for x,y in ((0,.60),(.52,.50),(-.52,.50),(.44,-.24),(-.44,-.24),(0,-.68)): f.os(pose(dep(boule(.040,(0,0,0),10,7),x,y,.15),o,d))
    for p,r,t in (((1.32,-.55,.62),.30,.4),((-1.34,-.50,.30),.26,-.4),((1.22,-.60,-.62),.22,.5),((-1.12,-.55,-.72),.20,-.5),((-.95,-.4,1.12),.18,-.3)):
        q=nrm(np.array([p[0]*.5,-1,p[2]*.3])); C=cercle(r,6,p,q); f.w(pose(rev([(1e-3,.02),(r*.95,.02),(r*.95,-.02),(1e-3,-.02)],6),p,q),'#5CD8FF',.5); f.l(tube(np.vstack([C[:-1],C[:1]]),.020,6),'#7FEBFF',1.1)
    return f
@fruit
def fr_yomi():  # pomme phénix : elle renaît de ses braises
    f=Fr(); p=cb([(1e-3,0,-.72),(.22,0,-.82),(.52,0,-.80),(.82,0,-.42),(.96,0,.12),(.84,0,.58),(.50,0,.80),(.20,0,.72),(1e-3,0,.58)],60)[:,[0,2]]; s=rev(p,84,lambda A,T:1+.028*np.cos(5*A)*(1-T)**.6); z=s.V[:,2]; n=br(np.c_[np.cos(s.az)*5,np.sin(s.az)*5,z*.7],1.,2,3); f.a(s,mx(deg(z,(-.8,'#FFB51E'),(-.2,'#FF6A12'),(.5,'#E01414'),(.9,'#8A0610')),'#FFD24A',ss(.55,.8,n)*.55),.07,0,1.,4)
    e=tige(f,(0,0,.66),.36,.050,.10,'#4A2A12')
    for i in range(3): a=(i-1)*.55; flamme(f,[(.02+.05*(i-1),0,.98),(.10*(i-1)+.05,-.02,1.22),(.30*(i-1),0,1.48),(.24*(i-1)+.10,0,1.78-.16*abs(i-1))],.105,plat=.7,force=.95)
    for x in (-1,1):
        for i in range(8):
            t=i/7; a=.95-1.75*t; L=1.10-.42*t; F=feuille(L,.155-.03*t,.30,.10,20,.018,bout=1.05); q=deg(F.t,(0,'#FFE27A'),(.30,'#FFB51E'),(.62,'#FF5A12'),(1,'#C8102E')); k=np.exp(-(F.y/.10)**2)*(1-F.dessous); q=q*(1-k[:,None])+hx('#FFE9A0')*k[:,None]; f.a(axe(F,(x*(.74+.03*i),.16+.03*i,.34-.115*i),(x*math.cos(a),.22,math.sin(a)),x*1.15),q,.20,0,1.,5)
        for i in range(5): t=i/4; a=1.15-1.2*t; F=feuille(.56-.10*t,.115,.25,.10,14,.018); f.a(axe(F,(x*(.78+.02*i),.02+.02*i,.36-.12*i),(x*math.cos(a),.02,math.sin(a)),x*1.15),deg(F.t,(0,'#FFF3B0'),(.5,'#FFC93A'),(1,'#FF8A1E')),.20,0,1.,5)
        flamme(f,[(x*.30,.18,-.72),(x*.52,.20,-1.00),(x*.36,.18,-1.28),(x*.62,.16,-1.55)],.10,plat=.7,force=.95)
    flamme(f,[(0,.16,-.76),(.08,.18,-1.08),(-.10,.18,-1.38),(.04,.16,-1.74)],.13,plat=.7,force=.95)
    for i in range(9): a=i*2.4; f.l(boule(.022+.012*(i%3),(1.15*math.cos(a),-.3,-.9+.30*i),7,5),['#FFC22E','#FF7A1E','#FFF0A0'][i%3],1.1)
    return f
@fruit
def fr_haki():  # figue sultane : turban, aigrette et rubis
    f=Fr(); p=cb([(1e-3,0,-1.0),(.45,0,-.94),(.88,0,-.56),(.96,0,-.10),(.80,0,.30),(.56,0,.58),(.46,0,.74)],44)[:,[0,2]]; s=rev(p,84,lambda A,T:1+.020*np.cos(12*A)*np.sin(PI*T)); f.a(s,mx(mx('#2A0A3E','#7A2A8E',.45+.5*s.V[:,2]*.5+.5*(br(s.V,2.6,2)-.5)),'#C98AD8',.25*(np.cos(12*s.az)>.8)),.16,0,1.,4)
    for i in range(7):  # étoiles à huit branches, comme un zellige
        a=(i-3)*.62; r=.205; H=[(r*(1 if k%2==0 else .70)*math.cos(k*PI/8+PI/8*0),r*(1 if k%2==0 else .70)*math.sin(k*PI/8)) for k in range(16)]; R=.965; l=-.30; f.os(sur(plaque(np.array(H),.045,.012),R,a,l),ru=.12); f.a(sur(dep(boule((.085,.085,.045),(0,0,0),12,8),0,0,.036),R,a,l),['#E0142E','#0FA08A'][i%2],.05,0,1.)
    A=np.linspace(0,TAU,97)
    for z in (-.505,-.075): R=np.interp(z,p[:,1],p[:,0])+.012; f.os(tube(np.stack([R*np.cos(A),R*np.sin(A),0*A+z],-1),.022,7))
    for i,(z,R,e,ph) in enumerate(((.62,.66,.175,0.),(.80,.70,.185,1.9),(.99,.62,.180,3.6),(1.16,.46,.165,5.))): t=np.linspace(0,TAU,73); k=16; a2=np.linspace(0,TAU,k,endpoint=False); P=np.stack([R*np.cos(t),R*np.sin(t),z+.075*np.sin(t+ph)],-1); S=tube(P,(e*(1+.07*np.cos(4*a2)[None]+.05*np.sin(t*3+ph)[:,None])),k); f.a(S,mx('#FFFDF4','#D9C6A4',.5-.5*np.cos(4*S.a)),.55,0,.25)
    f.a(globe(40,20,r=(.44,.44,.36)).copie(globe(40,20,r=(.44,.44,.36)).V+[0,0,1.18]),mx('#C8102E','#7A0A1E',.4),.35,0,.6)
    for r,e in ((.185,.030),(.235,.016)): f.os(tube(cercle(r,40,(0,-.86,.86),(0,-1,.18),rx=.82),e,8))
    G=globe(9,6,r=(.150,.075,.182)); f.a(rot(G,x=.0).copie(G.V+[0,-.88,.86]),mx('#8A0418','#FF2A48',.5+.5*G.d[:,2]),.03,0,1.,dur=True)
    for i in range(12): a=i*TAU/12; f.a(boule(.026,(.212*math.sin(a),-.89-.0*math.cos(a),.86+.255*math.cos(a)),8,6),'#FFFDF6',.10,0,1.)
    for j,(a,L) in enumerate(((1.45,.98),(1.75,.80),(1.18,.80))): plume3(f,(0,-.78,1.05),(math.cos(a),.10,math.sin(a)),L,.13,['#F4F0E4','#E8DCC0','#E8DCC0'][j],['#FFFFFF','#FFF3D0','#FFF3D0'][j],0,.45)
    P=cb([(.62,-.10,.62),(.92,-.16,.30),(.98,-.20,-.10),(1.10,-.22,-.45)],24); f.a(tube(P,np.interp(np.linspace(0,1,24),[0,.3,1],[.13,.16,.09]),12,.45),'#F6EBD2',.55,0,.2); f.os(tube([P[-1]+[0,0,.02],P[-1]+[.01,0,-.05]],[.10,.085],12,.45))
    return f
# ---------- les six fruits validés par Wass le 26 décembre 2026 ----------
def fleche3(f,P,r,c='#FFC34D'):  # une flèche d'or qui suit une courbe
    P=np.asarray(P,float); f.os(tube(P[:-1],r,12),c); d=nrm(P[-1]-P[-3]); f.os(pose(rev([(1e-3,-.01),(r*2.7,0),(r*2.75,r*.5),(1e-3,r*5.2)],22),P[-2],d),c)
@fruit
def fr_futa():  # nectarine double : deux nectarines collées, qui rejouent
    f=Fr()
    for s in (-1,1):
        g=globe(76,50,lambda d,A,E:d*(1-.080*np.exp(-(np.abs(np.mod(A+PI/2+PI,TAU)-PI)/.14)**1.5)*np.sin(E)**.4-.10*np.exp(-(E/.30)**2))[:,None]*[.80,.78,.80]); g=rot(g,y=s*.20,z=s*.34); d=g.V/.8; n=br(d,2.6,3+s); k=ss(-.35,.75,d[:,2]*.55-d[:,1]*.30+s*d[:,0]*.25+.55*(n-.45)); c=mx('#FFC04A','#F0382E',k); c=mx(c,'#B3101E',ss(.72,1.,k)*.55); f.a(dep(g,s*.50,0,-.05+.05*s),c,.10,0,1.,4)
        oeil2(f,(s*.50+.18*s-.13,-.70,.12+.05*s),(s*.10-.06,-1,.10),.115,e=1.2); oeil2(f,(s*.50+.18*s+.13,-.70,.12+.05*s),(s*.10+.06,-1,.10),.115,e=1.2); f.a(tube(cb([(s*.66-.11,-.735,-.10+.05*s),(s*.66,-.755,-.165+.05*s),(s*.66+.11,-.735,-.10+.05*s)],12),.020,8),'#6A0A14',.3,0,.6)
    for s in (-1,1): f.a(tube(cb([(s*.44,0,.62),(s*.34,0,.86),(s*.10,0,1.04),(0,0,1.12)],16),.045,9),'#6A4420',.5,0,.5)
    f.a(boule(.075,(0,0,1.12),14,10),'#6A4420',.5,0,.5); f.fe((0,0,1.12),(-.95,-.35,.25),.2,1.,L=.70,l=.25); f.fe((0,0,1.12),(.95,-.35,.25),-.2,1.,L=.70,l=.25)
    for a0 in (.42,PI+.42): t=np.linspace(a0,a0+2.05,44); fleche3(f,np.stack([1.56*np.cos(t),0*t+.42,.06+1.38*np.sin(t)],-1),.060)   # la flèche « on rejoue » fait le tour
    return f
@fruit
def fr_sube():  # banane glissante : la peau s'ouvre, la flaque brille
    f=Fr(); P=cb([(.30,0,-.62),(.10,0,-.20),(.02,0,.30),(.16,0,.82),(.44,0,1.22)],60); t=np.linspace(0,1,60); R=np.interp(t,[0,.08,.5,.88,1],[.20,.27,.29,.20,.05]); S=tube(P,(R[:,None]*(1+.035*np.cos(5*np.linspace(0,TAU,40,endpoint=False)))[None]),40); f.a(S,mx('#FFF1C2','#FFE08A',br(S.V,5.,2)),.38,0,.5); f.a(boule((.055,.055,.05),P[-1]+[.02,0,.02],10,8),'#6A4A1E',.6,0,.2)
    for i in range(4):  # quatre pans de peau
        a=-PI/2+.55+i*PI/2; u=np.array([math.cos(a),math.sin(a),0]); Q=cb([np.array([.27,0,-.50])+u*.20,np.array([.24,0,-.18])+u*.46,np.array([.24,0,-.36])+u*.92,np.array([.24,0,-.86])+u*1.22],26); T=nrm(np.gradient(Q,axis=0)); v=np.array([-u[1],u[0],0]); N=np.cross(T,v); w=np.interp(np.linspace(0,1,26),[0,.25,.7,1],[.20,.27,.20,.02]); y=np.linspace(-1,1,9)
        V=(Q[:,None]+v*(w[:,None]*y)[...,None]+N[:,None]*(-.10*(w[:,None]/.27)*(1-y**2))[...,None]).reshape(-1,3); V2=(Q[:,None]+v*(w[:,None]*y*.97)[...,None]+N[:,None]*(.030-.10*(w[:,None]/.27)*(1-y**2))[...,None]).reshape(-1,3); q=grille(26,9,False); tt=np.repeat(np.linspace(0,1,26),9); f.a(Su(V,q),mx(mx('#FFD21E','#FFB400',br(V,3.,4)),'#7A5A1A',ss(.90,1.,tt)),.18,0,1.,4); f.a(Su(V2,q[:,::-1]),'#FFE58C',.42,0,.3)
    f.a(rot(boule((.12,.12,.16),(0,0,0),14,10),x=0).copie(boule((.12,.12,.16),(.30,0,-.80),14,10).V),mx('#FFD21E','#8A8A2A',.35),.3,0,.6)
    r=np.linspace(0,1,14); A=np.linspace(0,TAU,90,endpoint=False); L=1.36*(1+.10*np.sin(3*A+.6)+.06*np.sin(5*A)); X=.18+(r[:,None]*L*np.cos(A)).ravel(); Y=(r[:,None]*L*.92*np.sin(A)).ravel(); Z=-1.02+.065*np.sqrt(np.clip(1-r**6,0,1))[:,None]*np.ones(90); f.a(Su(np.c_[X,Y,Z.ravel()],grille(14,90)),mx('#48C8F4','#D4F6FF',np.repeat(r,90)**3*.6),.02,0,1.); f.a(Su(np.c_[X,Y,np.full(len(X),-1.045)],grille(14,90)),'#2A7AA8',.2,0,1.)
    for i in range(5): b=i*TAU/5+.3; f.a(pose(plaque(np.array([(math.cos(PI/2+k*PI/5)*(.115 if k%2==0 else .050),math.sin(PI/2+k*PI/5)*(.115 if k%2==0 else .050)) for k in range(10)]),.040,.012),(.40+.55*math.cos(b),.42*math.sin(b),1.36+.10*math.sin(b)),(.2*math.cos(b),-1,.1)),'#FFC22E',.15,.4,1.,2)
    for s in (-1,1): oeil2(f,(.055+s*.105,-.275,.50),(s*.10,-1,.08),.085,e=1.35)
    f.a(boule((.055,.03,.075),(.055,-.285,.27),12,9),'#7A1420',.3,0,.6); return f
@fruit
def fr_hane():  # pamplemousse boomerang : la moitié rose, et le boomerang qui revient
    f=Fr(); n=80; g=globe(n,40,lambda d,A,E:1-.012*ss(.5,.8,br(d,16.,3,2))); V=g.V.copy(); V[:,1]=np.where(V[:,1]<-.12,-.12,V[:,1]); f.a(g.copie(V),mx('#FFB03A','#FF8A3E',br(g.d,3.,2)),.26,0,1.,4); y=-.125
    def rd(r0,r1,c,z,ru=.3,ve=.8): r=np.linspace(r0,r1,4); A=np.linspace(0,TAU,96,endpoint=False); f.a(Su(np.c_[(r[:,None]*np.cos(A)).ravel(),np.full(4*96,z),(r[:,None]*np.sin(A)).ravel()],grille(4,96)),c,ru,0,ve)
    rd(.0001,.985,'#FFE9C8',y-.004,.5,.3)
    for i in range(11):  # les quartiers roses, gonflés et brillants
        a0=TAU*i/11+.035; a1=TAU*(i+1)/11-.035; q=np.linspace(0,1,12); w=np.linspace(0,1,9); r=.10+.78*q; A=a0+(a1-a0)*w; e=.085*np.sqrt(np.clip(np.sin(PI*np.clip(q,.001,.999))[:,None]**.7*np.sin(PI*np.clip(w,.001,.999))[None]**.8,0,1)); p=.5*(a0+a1); s=(A[None]-p)*(r[:,None])*.96; U=np.stack([r[:,None]*np.cos(p)*1.0-s*np.sin(p),y-.004-e,r[:,None]*np.sin(p)+s*np.cos(p)],-1).reshape(-1,3); f.a(Su(U,grille(12,9,False)),mx('#E8284A','#FF7A86',.25+.75*br(U*[1,1,1],9.,3)),.06,0,1.,4)
    f.a(pose(rev([(1e-3,.03),(.085,.02),(.10,0)],24),(0,y-.01,0),(0,-1,0)),'#FFF0D8',.4,0,.5)
    t=np.linspace(-1,1,44); P=np.stack([1.18*t,-.62+.30*np.abs(t)**2-.05,-.62+.62*np.abs(t)**1.5+.10*t],-1); w=np.interp(np.abs(t),[0,.75,.94,1],[.185,.165,.13,.02]); S=tube(P,w,16,.30,haut=(0,-1.,.25)); k=np.abs(np.r_[np.repeat(t,16),-1,1]); c=mx('#A8481A','#7A2C0E',br(S.V*[2,8,8],1.,3)); c=np.where((np.abs(k-.62)<.075)[:,None],hx('#FFF2D8'),c); c=np.where((np.abs(k-.40)<.045)[:,None],hx('#12A08A'),c); c=np.where((k>.82)[:,None],hx('#E0202E'),c); f.a(S,c,.22,0,1.,1)
    for a0,a1 in ((-.10,1.05),(PI-.10,PI+1.05)):
        for j,r in enumerate((1.20,1.31,1.42)): a=np.linspace(a0+.10*j,a1-.16*j,34); f.l(tube(np.stack([r*np.cos(a),0*a-.42,-.25+r*.80*np.sin(a)],-1),.024*np.linspace(1,.08,34)**.8+.002,7),['#FFF0B8','#FF9AB0','#8FF0E0'][j],1.0)
    f.fe((.05,.10,.98),(.75,-.35,.55),.2,1.,L=.60,l=.22); tige(f,(0,.12,.96),.16,.05,.04); return f
@fruit
def fr_toge():  # figue de barbarie : la raquette, les fruits rouges et les épines d'or
    f=Fr(); s=globe(72,50,lambda d,A,E:np.stack([d[:,0]*(.86+.06*d[:,2]),d[:,1]*.30,d[:,2]*1.10],-1)); f.a(s,mx('#2E7A3A','#8CCB5A',.45+.35*s.d[:,2]+.5*(br(s.d,3.,2)-.5)),.34,0,.6,4)
    def epines(c,n,L=.20,k=3):
        c=np.asarray(c,float); n=nrm(np.asarray(n,float)); f.a(pose(boule((.036,.036,.018),(0,0,0),10,7),c,n),'#F2E3B0',.6,0,.2)
        for i in range(k): a=i*TAU/k+c[0]*9; u=nrm(n+.42*(repere(n)@np.array([math.cos(a),math.sin(a),0]))); f.os(pose(rev([(.0115,0),(.008,L*.5),(1e-3,L)],6),c,u),'#FFDf8A',.2)
    for i in range(-2,3):
        for j in range(-3,4):
            x=.29*i+(.145 if j%2 else 0); z=.255*j; 
            if (x/.84)**2+(z/1.08)**2>.80 or (abs(x)<.36 and -.30<z<.34): continue
            y=-.30*math.sqrt(max(0,1-(x/.86)**2-(z/1.1)**2)); epines((x,y,z),(x*.5,-1,z*.35),.21,3)
    for x,z,g,e in ((-.52,1.00,.42,.92),(.02,1.24,.0,1.10),(.56,.98,-.44,.94),(.92,.40,-1.05,.72)):  # les fruits
        u=np.array([-math.sin(g),0,math.cos(g)]); b=globe(40,28,lambda d,A,E:np.stack([d[:,0]*.235,d[:,1]*.225,d[:,2]*.33-.05*np.exp(-(E/.45)**2)],-1)); b=rot(b,y=-g); f.a(dep(b,x,-.02,z,e),mx('#C8143A','#FF7A2E',ss(-.6,.9,-b.d[:,2]+.6*(br(b.d,3.,4)-.4))),.14,0,1.,4); o=np.array([x,-.02,z])
        for q in range(9): a=q*2.4; h=-.18+.05*q; r=.225*math.sqrt(max(.05,1-(h/.33)**2)); p=rot(Su(np.array([[r*math.cos(a),r*math.sin(a),h]]),np.zeros((1,3),int)),y=-g).V[0]*e+o; p[1]<.05 and epines(p,p-o,.115,2)
        if e>1: 
            for q in range(9): a=TAU*q/9; F=feuille(.24,.085,.40,.25,10,.012,bout=.9); f.a(axe(F,o+u*.30*e+[.03*math.cos(a),.03*math.sin(a),0],(math.cos(a),math.sin(a),.95)),mx('#FF5AA8','#FFE24A',ss(.0,.8,1-F.t)),.35,0,.5,5)
    for s_ in (-1,1): oeil2(f,(s_*.17,-.285,.10),(s_*.06,-1,.02),.115,e=1.05); f.a(tube(cb([(s_*.05,-.385,.215),(s_*.17,-.40,.275),(s_*.30,-.365,.31)],10),.028*(1-.4*np.abs(np.linspace(-1,1,10))**2),8),'#14401E',.4,0,.4)
    f.a(tube(cb([(-.11,-.305,-.13),(0,-.32,-.085),(.11,-.305,-.13)],12),.020,8),'#14401E',.4,0,.4); return f
@fruit
def fr_yoru():  # cassis couvre-feu : il dort, bonnet sur la tête, la lune veille
    f=Fr(); s=globe(80,54,r=(.92,.90,.90)); f.a(s,mx(mx('#0C0A26','#3A2A86',.35+.5*s.d[:,2]*.6+.6*(br(s.d,2.6,2)-.4)),'#8A7AE0',ss(.62,.9,br(s.d,2.,6))*.25),.10,0,1.,4)
    for i in range(7): a=i*TAU/7; f.a(axe(feuille(.26,.09,.3,.3,8,.02,bout=.6),(.10*math.cos(a),.10*math.sin(a)-.0,-.86),(math.cos(a),math.sin(a),-.75)),'#4A3A1E',.7,0,.1)
    for x in (-1,1):  # paupières closes
        a=np.linspace(PI+.25,TAU-.25,18); P=np.stack([x*.30+.150*np.cos(a),0*a-.90,.02+.095*np.sin(a)],-1); P[:,1]=-np.sqrt(np.clip(1-(P[:,0]/.92)**2-(P[:,2]/.90)**2,0,1))*.90-.012; f.a(tube(P,.022,8),'#EDE6FF',.3,0,.6)
        for q in (3,8,14): f.a(tube([P[q],P[q]+[(q-8.5)*.007,-.02,-.055]],[.013,.004],6),'#EDE6FF',.3,0,.5)
        f.a(boule((.085,.03,.055),(x*.50,-.755,-.16),12,9),'#E05A9A',.5,0,.2)
    f.a(boule((.045,.03,.055),(0,-.905,-.20),12,9),'#2A0E3A',.3,0,.5)
    u=.20; P=cb([(0,0,.52),(.02,.02,.96),(.26,.06,1.36),(.66,.0,1.40),(.94,-.10,1.08)],60); t=np.linspace(0,1,60); R=np.interp(t,[0,.10,.35,.7,1],[.80,.70,.42,.20,.06]); k=36; S=tube(P,R[:,None]*(1+.03*np.cos(9*np.linspace(0,TAU,k,endpoint=False)+3)[None]),k); st=np.cos(S.t*34)>0; f.a(S,mx('#2C4FD0','#F2ECFF',st*1.),.75,0,.1)
    A=np.linspace(0,TAU,33); 
    for i in range(30): a=TAU*i/30; f.a(boule(.110,(.80*math.cos(a),.785*math.sin(a),.50+.02*math.sin(5*a)),10,7),mx('#E6DEFA','#FFFFFF',.5+.5*math.sin(i*2.1)),.9,0,0)
    for i in range(16): d=fib(16)[i]; f.a(boule(.085,np.array([.96,-.10,.98])+d*.075,9,7),'#FFFFFF',.9,0,0)
    a=np.linspace(-1.95,1.95,40); L=np.r_[np.stack([.40*np.cos(a),.40*np.sin(a)],-1),np.stack([-.10+.34*np.cos(a[::-1]*.80)*.82+.02,.355*np.sin(a[::-1]*.995)],-1)]; f.a(pose(rot(plaque(L*[-1,1],.11,.030),z=.35),(-1.02,-.35,.98),(.15,-1,.05)),'#FFC83A',.16,.55,1.,2)
    for x,z,e in ((-1.30,.40,.075),(-.72,1.42,.060),(1.28,.62,.065),(1.18,-.42,.055)): f.l(pose(plaque(np.array([(math.cos(q*PI/4)*(e if q%2==0 else e*.30),math.sin(q*PI/4)*(e if q%2==0 else e*.30)) for q in range(8)]),.012,.003),(x,-.45,z),(0,-1,0)),'#FFF0B0',1.1)
    return f
@fruit
def fr_kawa():  # mangoustan troqueur : la coque s'ouvre, les flèches échangent
    f=Fr(); lim=lambda A:1.36+.03*np.sin(6*A)
    def co(d,A,E): e=lim(A)+(PI-lim(A))*(E/PI); D=np.stack([np.sin(e)*np.cos(A),np.sin(e)*np.sin(A),np.cos(e)],-1); return D*[.95,.95,.86]
    s=globe(72,36,co); f.a(s,mx('#3A0C38','#8A2A66',.35+.5*br(s.V,2.6,3)+.2*s.V[:,2]),.20,0,1.,4); A=np.linspace(0,TAU,73); e=lim(A); V=np.concatenate([np.stack([r*.95*np.sin(e)*np.cos(A),r*.95*np.sin(e)*np.sin(A),.86*np.cos(e)+h],-1) for r,h in ((1.,0),(.985,.03),(.90,.045),(.80,.02),(.74,-.10))]); f.a(Su(V,grille(5,73,False)),mx('#A83A5A','#F2B0B8',np.repeat([0,.3,.8,1.,.6],73)),.35,0,.6)
    for i in range(6):  # les quartiers blancs
        a=TAU*i/6+.2; b=globe(30,22,lambda d,A_,E:np.stack([d[:,0]*.325*(1+.22*d[:,2]*0),d[:,1]*.245*(1-.25*d[:,0]),d[:,2]*.40],-1)); f.a(dep(rot(b,z=a),.40*math.cos(a),.40*math.sin(a),.24),mx('#EFE6DA','#FFFFFF',.55+.45*b.d[:,2]),.10,0,1.)
    H=np.array([0,.04,1.16]); g=globe(60,26,lambda d,A_,E:(lambda q:np.stack([np.sin(q)*np.cos(A_)*.90,np.sin(q)*np.sin(A_)*.90,np.cos(q)*.80-.42],-1))(E/PI*1.22)); g=rot(g,y=-.22); f.a(dep(g,*H),mx('#3A0C38','#8A2A66',.35+.5*br(g.V,2.6,5)),.20,0,1.,4); g2=globe(60,20,lambda d,A_,E:(lambda q:np.stack([np.sin(q)*np.cos(A_)*.82,np.sin(q)*np.sin(A_)*.82,np.cos(q)*.70-.42],-1))(E/PI*1.24)); g2=rot(g2,y=-.22); f.a(dep(Su(g2.V,g2.F[:,::-1]),*H),'#D8788A',.5,0,.2)
    tp=H+rot(Su(np.array([[0,0,.38]]),np.zeros((1,3),int)),y=-.22).V[0]; f.a(tube(cb([tp,tp+[-.05,0,.14],tp+[-.03,0,.26]],10),.055,9),'#6A4A22',.5,0,.4)
    for i in range(4): a=PI/4+i*PI/2; f.a(axe(feuille(.36,.17,.25,.10,14,.026,bout=.62),tp+[.03*math.cos(a),.03*math.sin(a),0],(math.cos(a),math.sin(a),-.12)),mx('#3FAE45','#B8D85A',feuille(.36,.17,.25,.10,14,.026,bout=.62).t*.7),.34,0,.7,5)
    for sx in (1,-1): t=np.linspace(-.95,.95,40); fleche3(f,np.stack([sx*(.42+1.02*np.cos(t)),0*t-.10,.52+sx*-.92*np.sin(t)],-1),.062,'#FFC34D' if sx>0 else '#4FD8C6')   # une descend, l'autre monte
    return f
import fruits2  # les dix-sept du 28 décembre
