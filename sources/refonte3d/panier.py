# LE PANIER, FIN D'APRÈS-MIDI : une place du vieux quartier où l'on joue à la pétanque. Façades ocre et roses, volets bleus,
# linge aux fenêtres, platanes, guirlandes, l'escalier et son clocher, la Bonne Mère au loin. Vu de la caméra du menu, rangé comme le stade.
# python3 panier.py tel,pc [taille] [échantillons] ; python3 panier.py finir tel,pc [taille]
import sys; from outils import *; import cv2; from PIL import Image, ImageDraw, ImageFont
import stade as S; from stade import gens, H, attrib, uni, mat_image, halo, fbm
PI=math.pi; rng=np.random.default_rng(21); S.CADRES={'tel':(-21,21,0,20,48),'pc':(-48,48,0,20,40)}; S.CAM=(0.,-50.,4.4); CADRES=S.CADRES; Z=np.array([0,0,1.])
class Tas:  # des faces de couleur, posées en vrac
    def __init__(s): s.V=[]; s.F=[]; s.C=[]; s.n=0
    def faces(s,P,c):  # P : (m,4,3)
        P=np.asarray(P,float).reshape(-1,4,3); m=len(P); c=np.broadcast_to(np.asarray(c,float),(m,3)); s.V.append(P.reshape(-1,3)); s.F.append(np.arange(m*4).reshape(-1,4)+s.n); s.C.append(np.repeat(c,4,0)); s.n+=m*4
    def pave(s,O,A,B,C,c,sans=()):  # une boîte : un coin et trois arêtes
        O,A,B,C=[np.asarray(x,float) for x in (O,A,B,C)]; f=[[O,O+B,O+A+B,O+A],[O+C,O+A+C,O+A+B+C,O+B+C],[O,O+A,O+A+C,O+C],[O+B,O+B+C,O+A+B+C,O+A+B],[O,O+C,O+B+C,O+B],[O+A,O+A+B,O+A+B+C,O+A+C]]; s.faces([q for i,q in enumerate(f) if i not in sans],c)
    def maille(s,V,F,c): V=np.asarray(V,float); s.V.append(V); s.F.append(np.asarray(F)+s.n); s.C.append(np.broadcast_to(np.asarray(c,float),(len(V),3))); s.n+=len(V)
    def tube(s,Q,r,c,n=6):
        Q=np.asarray(Q,float); r=np.broadcast_to(np.asarray(r,float),(len(Q),)); d=np.gradient(Q,axis=0); d/=np.linalg.norm(d,axis=1)[:,None]+1e-9; h=np.where(np.abs(d[:,2:])>.9,np.array([1.,0,0]),Z); a=np.cross(d,h); a/=np.linalg.norm(a,axis=1)[:,None]+1e-9; b=np.cross(a,d); t=np.arange(n)/n*2*PI; V=Q[:,None]+r[:,None,None]*(np.cos(t)[None,:,None]*a[:,None]+np.sin(t)[None,:,None]*b[:,None]); i=np.arange(len(Q)*n).reshape(-1,n); j=np.roll(i,-1,1); c=np.asarray(c,float); s.maille(V.reshape(-1,3),np.stack([i[:-1],j[:-1],j[1:],i[1:]],-1).reshape(-1,4),np.repeat(c,n,0) if c.ndim==2 else c)
    def eventail(s,O,B,c,ferme=False):  # un centre et son bord (le centre est doublé : des vraies faces à quatre coins)
        O=np.asarray(O,float); B=np.asarray(B,float); n=len(B); d=(B[n//2]-O)*1e-3; F=[(0,i+2,(i+1)%n+2,1) for i in range(n if ferme else n-1)]; s.maille(np.vstack([[O],[O+d],B]),F,c)
    def boule(s,p,r,c,n=8,m=5): a=np.arange(n)/n*2*PI; b=np.linspace(0,PI,m+2)[1:-1]; V=np.concatenate([np.stack([np.sin(q)*np.cos(a),np.sin(q)*np.sin(a),np.full(n,np.cos(q))],-1) for q in b]); i=np.arange(n*m).reshape(m,n); j=np.roll(i,-1,1); F=np.stack([i[:-1],i[1:],j[1:],j[:-1]],-1).reshape(-1,4); s.maille(np.asarray(p)+V*np.asarray(r),F,c)
    def pose(s,nom,mat,lisse=False): 
        if s.n: return maille(nom,np.concatenate(s.V),np.concatenate(s.F),mat,np.concatenate(s.C),lisse=lisse)
MUR,DUR,LUM,FEU,TIS,BOU=[Tas() for _ in range(6)]   # murs, détails, lumière, feuillage, tissus, boules lumineuses
FAC=['#E9A24B','#E69C86','#F4DFB4','#D2764C','#F3C766','#E8B98F','#DB8A6A','#F1E3C4','#E7A9A0','#EBB35C']; VOL=['#3E7FB0','#4E8A6A','#8FA3C4','#A14A4A','#2F6A8E','#6FA08A','#5C7FA8']; TUI=['#C2573A','#A8432E','#D06C48']
def melc(a,b,t): return np.asarray(a)*(1-t)+np.asarray(b)*t
def fenetre(O,U,N,uc,zc,w,h,vol,etat,allume,cadre='#F5E8CC'):
    P=lambda u,z,n:O+U*(uc+u)+Z*(zc+z)+N*n; c=H(cadre)
    for (a,b,e,f) in ((-w/2-.17,w/2+.17,h/2,h/2+.20),(-w/2-.24,w/2+.24,-h/2-.20,-h/2),(-w/2-.17,-w/2,-h/2,h/2),(w/2,w/2+.17,-h/2,h/2)): DUR.pave(P(a,e,0),U*(b-a),Z*(f-e),N*(.10 if e<h/2-.1 or a>-w/2-.2 else .10),c)
    q=[P(-w/2,-h/2,.02),P(w/2,-h/2,.02),P(w/2,h/2,.02),P(-w/2,h/2,.02)]
    (LUM if allume else DUR).faces([q],H('#FFC873')*(.75+.5*rng.random()) if allume else H('#2E3A52')*(.7+.5*rng.random()))
    for a,b,e,f in ((-.035,.035,-h/2,h/2),(-w/2,w/2,h*.12-.03,h*.12+.03)): DUR.pave(P(a,e,.02),U*(b-a),Z*(f-e),N*.05,H('#F4EEE0')*.92)
    if etat=='sans': return
    cv=H(vol)*(.88+.24*rng.random())
    for s in (-1,1):
        lw=w*.52; 
        if etat=='ferme': A=P(s*w/2,-h/2-.03,.09); D=-s*U*lw*.98
        else: an=(.10+.35*rng.random()) if etat=='ouvert' else .9+.6*rng.random(); A=P(s*(w/2+.05),-h/2-.03,.10); D=s*U*lw*math.cos(an)+N*lw*math.sin(an)
        E=np.cross(D/np.linalg.norm(D),Z); E=E if E@N>0 else -E; DUR.pave(A,D,Z*(h+.06),E*.06,cv)
        n=max(6,int(h/.22)); 
        for i in range(n): z=(i+.5)/n*(h-.25)+.12; DUR.faces([[A+D*.12+Z*z+E*.066,A+D*.88+Z*z+E*.066,A+D*.88+Z*(z+.07)+E*.066,A+D*.12+Z*(z+.07)+E*.066]],cv*.55)
def linge(P0,P1,n,creux=.5,coul=None):  # du linge sur un fil
    P0,P1=np.asarray(P0,float),np.asarray(P1,float); t=np.linspace(0,1,24); Q=P0+(P1-P0)*t[:,None]-Z*(creux*4*t*(1-t))[:,None]; DUR.tube(Q,.025,H('#E8E0D0')*.7,4); D=(P1-P0); L=np.linalg.norm(D); D/=L; N=np.cross(D,Z); x=.05
    C=['#FFFFFF','#8FD0F2','#F4F0E4','#E8483A','#F5C04A','#2F6FB4','#F2F6FA','#E79AB0','#7FB48A','#FFFFFF']
    for i in range(n):
        w=(.9+.9*rng.random())/L; x+=.02+.03*rng.random()
        if x+w>.97: break
        h=1.0+1.1*rng.random(); c=H(C[rng.integers(len(C))])*(.85+.2*rng.random()); m,k=7,5; u=np.linspace(x,x+w,m); v=np.linspace(0,1,k); W=np.zeros((k,m,3)); ph=rng.random()*6
        for a in range(k):
            for b in range(m): z=creux*4*u[b]*(1-u[b]); W[a,b]=P0+(P1-P0)*u[b]-Z*(z+v[a]*h)+N*(.13*math.sin(b*1.5+ph)*v[a]+.18*v[a]*math.sin(ph))
        ty=rng.integers(3); 
        if ty==0: W[1:,0]+=(P1-P0)*w*.22; W[1:,-1]-=(P1-P0)*w*.22; W[1,0]-=(P1-P0)*w*.30; W[1,-1]+=(P1-P0)*w*.30   # un tee-shirt
        i_=np.arange(k*m).reshape(k,m); F=np.stack([i_[:-1,:-1],i_[:-1,1:],i_[1:,1:],i_[1:,:-1]],-1).reshape(-1,4); TIS.maille(W.reshape(-1,3),F,c); x+=w
def guirlande(P0,P1,n,creux=2.,r=.17):
    P0,P1=np.asarray(P0,float),np.asarray(P1,float); t=np.linspace(0,1,40); f=lambda t:P0+(P1-P0)*np.atleast_1d(t)[:,None]-Z*(creux*4*t*(1-t))[...,None] if np.ndim(t) else P0+(P1-P0)*t-Z*creux*4*t*(1-t); DUR.tube(f(t),.035,H('#3A2E2A'),4)
    for i in range(n): p=f((i+.5)/n); BOU.boule(p-Z*.24,(r,r,r*1.15),H(['#FFD98A','#FFC65A','#FFE7B4'][i%3]),9,6); DUR.boule(p-Z*.05,(.07,.07,.09),H('#3A2E2A'),5,3)
def enseigne(O,U,N,uc,z,w,h,mot,fond,enc,force=.75):
    f='/tmp/ens_%s.png'%mot.replace(' ','_').replace("'",''); l=1024; k=int(l*h/w); im=Image.new('RGB',(l,k),fond); d=ImageDraw.Draw(im); t=int(k*.70); F=ImageFont.truetype(ICI+'polices/titre.ttf',t)
    while d.textlength(mot,font=F)>l*.90: t-=4; F=ImageFont.truetype(ICI+'polices/titre.ttf',t)
    d.rectangle((8,8,l-9,k-9),outline=enc,width=6); d.text((l/2,k*.52),mot,font=F,fill=enc,anchor='mm'); im.save(f); P=lambda u,zz:O+U*(uc+u)+Z*zz+N*.30; s=1 if np.cross(U,Z)@N>0 else -1
    V=np.array([P(-w/2,z),P(w/2,z),P(w/2,z+h),P(-w/2,z+h)]); uv=np.array([[0,0],[1,0],[1,1],[0,1]],float); maille('ens',V,np.array([[0,1,2,3]]),mat_image('ens_'+mot,f,force),uv=uv,lisse=False); DUR.pave(P(-w/2-.12,z-.12)-N*.28,U*(w+.24),Z*(h+.24),N*.24,H('#4A2E1E'))
def store(O,U,N,uc,z,w,av,c1,c2):  # un store à rayures
    n=int(w/.62); 
    for i in range(n):
        a,b=uc-w/2+w*i/n,uc-w/2+w*(i+1)/n; c=H(c1 if i%2 else c2); A,B_=O+U*a+Z*z+N*.08,O+U*b+Z*z+N*.08; TIS.faces([[A,B_,B_+N*av-Z*.95,A+N*av-Z*.95]],c); m=(a+b)/2; TIS.faces([[A+N*av-Z*.95,B_+N*av-Z*.95,B_+N*av-Z*1.32,A+N*av-Z*1.32]],c*.92)
def facade(O,U,w,h,c,vol,boutique=None,g=None,prof=9.):
    g=g or rng; O=np.asarray(O,float); U=np.asarray(U,float); U/=np.linalg.norm(U); N=np.cross(U,Z); N=N if N@(np.array([0,-20.,0])-O)>0 else -N; col=H(c); MUR.pave(O-N*prof,U*w,N*prof,Z*h,col,sans=(0,))
    rdc=5.0; MUR.pave(O,U*w,N*.10,Z*(rdc-.5),col*.80); DUR.pave(O+Z*(rdc-.5),U*w,N*.20,Z*.26,H('#F0DFC0')*.95)     # le soubassement et son bandeau
    # la génoise et les tuiles
    for i,(zz,e) in enumerate(((h-.62,.18),(h-.38,.34),(h-.14,.52))): DUR.pave(O+Z*zz-U*.05,U*(w+.1),N*e,Z*.20,H('#EBD2AC' if i%2==0 else '#C98B66'))
    m=int(w/.42)
    for i in range(m): q=O+U*(w*(i+.5)/m)+Z*(h+.10); DUR.tube([q-N*2.2+Z*.75,q+N*.72-Z*.02],.215,H(TUI[g.integers(3)])*(.8+.35*g.random()),7)
    MUR.pave(O+Z*h-N*prof,U*w,N*prof,Z*.12,H('#8A3A28'))
    if g.random()<.8: a=.2+.6*g.random(); MUR.pave(O+U*w*a+Z*h-N*2.6,U*1.1,N*.9,Z*(1.6+g.random()),H('#D9A27A')); [DUR.tube([O+U*(w*a+.3+.5*j)+Z*(h+1.6)-N*2.2,O+U*(w*a+.3+.5*j)+Z*(h+2.9)-N*2.2],.15,H('#B5573A'),6) for j in (0,1)]
    nc=max(2,int(round(w/3.3))); ne=max(1,int((h-rdc-1.0)/4.5)); eh=(h-rdc-1.0)/ne
    for e in range(ne):
        for k in range(nc):
            uc=w*(k+.5)/nc; wh=min(2.5,eh*.56)*(1-.06*e); zc=rdc+eh*(e+.50); r=g.random(); et='ouvert' if r<.66 else 'ferme' if r<.84 else 'entre'; fenetre(O,U,N,uc,zc,1.32,wh,vol,et,g.random()<.20 and et!='ferme')
            if e in (0,1) and g.random()<.34:   # un balcon et ses géraniums
                A=O+U*(uc-1.25)+Z*(zc-wh/2-.42); DUR.pave(A,U*2.5,N*.95,Z*.16,H('#E6D2B0')); 
                for i in range(13): q=A+U*(2.5*i/12)+N*.9+Z*.16; DUR.tube([q,q+Z*.98],.026,H('#22242E'),4)
                DUR.tube([A+N*.9+Z*1.16,A+N*.9+U*2.5+Z*1.16],.045,H('#22242E'),5)
                for i in range(26): FEU.boule(A+U*(2.5*g.random())+N*(.93+.12*g.random())+Z*(.45+.75*g.random()),.10+.07*g.random(),H(['#E0283A','#F0506A','#3E7A3A','#4E8A3E'][g.integers(4)]),5,3)
            elif g.random()<.16 and not (boutique and e==0): linge(O+U*(uc-1.4)+N*.55+Z*(zc-wh/2-.1),O+U*(uc+1.4)+N*.55+Z*(zc-wh/2-.1),3,.12)
    DUR.tube([O+U*.12+N*.14+Z*.2,O+U*.12+N*.14+Z*(h-.7)],.09,H('#9A8A78'),6)
    if boutique:
        mot,fo,en,c1,c2=boutique; LUM.faces([[O+U*(w*.10)+N*.14+Z*.9,O+U*(w*.66)+N*.14+Z*.9,O+U*(w*.66)+N*.14+Z*3.1,O+U*(w*.10)+N*.14+Z*3.1]],H('#FFC870')*.95); 
        for i in range(5): DUR.pave(O+U*(w*(.10+.14*i)-.05)+N*.13+Z*.9,U*.10,N*.08,Z*2.2,H('#5A3420'))
        DUR.pave(O+U*(w*.72)+N*.10+Z*0.,U*(w*.18),N*.10,Z*3.0,H('#6A3A22')); LUM.faces([[O+U*(w*.75)+N*.22+Z*1.5,O+U*(w*.87)+N*.22+Z*1.5,O+U*(w*.87)+N*.22+Z*2.7,O+U*(w*.75)+N*.22+Z*2.7]],H('#FFC870')*.8); store(O,U,N,w/2,4.05,w*.88,1.9,c1,c2); enseigne(O,U,N,w/2,4.35,w*.72,.98,mot,fo,en)
    else:
        for u,ww in ((.28,1.7),(.72,1.5)):   # deux portes voûtées
            a=np.linspace(0,PI,11); q=O+U*(w*u)+N*.12; V=[q+U*(ww/2*math.cos(x))+Z*(2.3+ww/2*math.sin(x)) for x in a]; cc=H(['#5A3622','#2F5A6E','#7A3A2A','#3E5E46'][g.integers(4)]); DUR.eventail(q+Z*2.3,V,cc); DUR.pave(q-U*ww/2,U*ww,N*.05,Z*2.3,cc); DUR.tube([q+U*((ww/2+.12)*math.cos(x))+Z*(2.3+(ww/2+.12)*math.sin(x)) for x in a],.13,H('#EBD8B4'),5); DUR.pave(q-U*(ww/2+.24),U*.24,N*.10,Z*2.3,H('#EBD8B4')); DUR.pave(q+U*(ww/2),U*.24,N*.10,Z*2.3,H('#EBD8B4')); DUR.pave(q-U*.03,U*.06,N*.09,Z*2.3,cc*.6)
def platane(x,y,h,R,n,g):
    P=np.array([x,y,0.]); t=np.linspace(0,1,16); ti=np.stack([x+.5*np.sin(t*2.4+g)*t,y+.3*np.cos(t*3+g)*t,h*t],-1); r=1.15*(1-.45*t)*(1+.35*np.exp(-t*14)); nn=14; tb=Tas(); tb.tube(ti,r,H('#B9A88A'),nn); V=tb.V[0]; q=np.sin(V[:,2]*1.7+V[:,0]*3.1+g)+np.sin(V[:,2]*3.3-V[:,1]*4.+2*g)+.8*np.sin(V[:,0]*5+V[:,1]*3.); C=np.where((q>.55)[:,None],H('#EDE2C4'),np.where((q<-.75)[:,None],H('#7F7658'),H('#B5A683'))); DUR.maille(V,tb.F[0],C); som=ti[-1]; bouts=[]
    rr=np.random.default_rng(int(g*10)+3)
    for i in range(9):
        a=i*2*PI/9+rr.random()*.5; l=R*(.55+.45*rr.random()); b=som+np.array([math.cos(a)*l,math.sin(a)*l*.8,R*(.15+.75*rr.random())]); s=np.linspace(0,1,8)[:,None]; Q=ti[-3]+(b-ti[-3])*s+Z*(1.6*np.sin(s*PI))*.8; DUR.tube(Q,.42*(1-s[:,0]*.8),H('#C2B391'),7); bouts.append(b)
    bouts+= [som+np.array([0,0,R*.9]),som+np.array([R*.4,0,R*.7]),som+np.array([-R*.4,0,R*.75])]; C0=np.array(bouts); k=rr.integers(len(C0),size=n); d=rr.normal(size=(n,3)); d/=np.linalg.norm(d,axis=1)[:,None]; ray=R*.40*(rr.random(n)**.42)[:,None]; c=C0[k]+d*ray*np.array([1.15,1.,.82]); a=rr.normal(size=(n,3)); a/=np.linalg.norm(a,axis=1)[:,None]; no=nrm3(d*.8+a*.7+Z*.35); u=nrm3(np.cross(no,a)); v=np.cross(no,u); s=(.26+.30*rr.random(n))[:,None]; P4=np.stack([c-u*s,c-v*s*.62,c+u*s*1.15,c+v*s*.62],1); cc=np.where(rr.random((n,1))<.12,H('#E0C84A'),np.where(rr.random((n,1))<.5,H('#6FA83A'),H('#4C8A34')))*(.62+.62*rr.random((n,1))); FEU.faces(P4,cc)
def nrm3(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def parasol(x,y,c1,c2):
    DUR.tube([(x,y,0),(x,y,4.6)],.07,H('#E8E0D0'),6); n=8; a=np.arange(n)/n*2*PI
    for i in range(n): j=(i+1)%n; p=lambda q:np.array([x+2.35*math.cos(q),y+2.35*math.sin(q),3.75]); T_=np.array([x,y,4.75]); TIS.faces([[T_,p(a[i]),p(a[j]),T_+(p(a[j])-T_)*1e-3]],H(c1 if i%2 else c2)); TIS.faces([[p(a[i]),p(a[j]),p(a[j])-Z*.34,p(a[i])-Z*.34]],H(c1 if i%2 else c2)*.9)
    DUR.tube([(x,y,.05),(x,y,1.35)],.06,H('#3A3A44'),5); DUR.eventail([x,y,1.42],[[x+.95*math.cos(q),y+.95*math.sin(q),1.38] for q in np.linspace(0,2*PI,13)[:-1]],H('#D8DCE4'),True)
    for q in (.6,2.4,4.2): X,Y=x+1.7*math.cos(q),y+1.7*math.sin(q); DUR.pave((X-.35,Y-.35,.75),(.7,0,0),(0,.7,0),(0,0,.08),H('#C8553A')); DUR.pave((X-.35,Y+.30,.8),(.7,0,0),(0,.06,0),(0,0,1.),H('#C8553A')); [DUR.tube([(X+a_,Y+b_,0),(X+a_,Y+b_,.78)],.035,H('#3A3A44'),4) for a_ in (-.3,.3) for b_ in (-.3,.3)]
def place():
    g=np.random.default_rng(8); B1=('BAR DU COQ','#7A1E1A','#FFE3A6','#D83A2E','#FFF6E4'); B2=("LA BOULE D'OR",'#143A5A','#FFD98A','#2F7FB4','#FFFFFF'); B3=('CHEZ FANNY','#2E5A3E','#FFF0C8','#4E9A5E','#FFF6E4'); B4=('BOULANGERIE','#F2DDB0','#7A2E1A','#F0B23A','#FFF6E4'); B5=('LIMONADE','#F5C04A','#5A2A1A','#F5C04A','#FFFFFF')
    # le fond de la place, de gauche à droite ; un escalier au milieu, une trouée à droite
    y=31.
    for x0,w,h,c,v,b in ((-62,9,25,3,0,None),(-53,8.5,21,2,1,None),(-44.5,9.5,26,0,4,B4),(-35,8,22.5,8,2,None),(-27,11,20.5,4,0,B1),(-16,10.6,24.5,1,5,None),(5.6,9.6,23,2,3,None),(15.2,10.8,20,3,0,B3),(41.,9.5,22,9,4,B5),(50.5,10,26,1,1,None)): facade((x0,y+g.uniform(-.5,.5),0),(1,0,0),w,h,FAC[c],VOL[v],b,g)
    for s in (-1,1):   # les deux côtés de la place
        yy=31.
        for i,(w,h,c,v,b) in enumerate(((10,23,5,1,None),(10.5,20,0,2,B2 if s>0 else None),(9.5,25,7,0,None),(11,21,6,5,None),(12,24,3,4,None),(12,22,2,0,None))): facade((s*62-s*i*.6,yy,0),(0,-1,0),w,h,FAC[(c+(3 if s>0 else 0))%10],VOL[v],b,g); yy-=w
    # l'escalier qui monte, ses maisons étroites et le clocher
    for i in range(16): MUR.pave((-5.4,y+i*1.5,0),(11.0,0,0),(0,1.5,0),(0,0,.46*(i+1)),H('#E9D3A6')*(.92+.12*(i%2)))
    for s,L in ((-1,((9,22,8,3),(9,26,0,1),(9,23,2,0))),(1,((9,21,4,5),(10,25,1,2),(9,24,7,4)))):
        yy=y+.6
        for k,(w,h,c,v) in enumerate(L): z0=.46*min(16,(yy-y)/1.5); facade((s*5.5,yy,z0*.6),(0,1,0),w,h-2,FAC[c],VOL[v],None,g,prof=6.); yy+=w
    for i in range(3): DUR.tube([(4.9*(-1)**i,y+3+i*7,1.2+i*2),(4.9*(-1)**i,y+3+i*7,6.4+i*2)],.09,H('#23262E'),6); BOU.boule((4.9*(-1)**i,y+3+i*7,6.9+i*2),.36,H('#FFD890'),9,6)
    T0=np.array([-7.2,84.,0]); MUR.pave(T0,(11,0,0),(0,11,0),(0,0,36),H('#EBC893')); 
    for z in (11,20,29,35.4): DUR.pave(T0-np.array([.4,.4,0])+Z*z,(11.8,0,0),(0,11.8,0),(0,0,.7),H('#F6E3BC'))
    for u in (3.1,7.9):
        a=np.linspace(0,PI,11); q=T0+np.array([u,-.06,31.]); DUR.eventail(q,[q+np.array([1.25*math.cos(x),0,1.25*math.sin(x)]) for x in a],H('#4A3428')); DUR.pave(q-np.array([1.25,0,1.5]),(2.5,0,0),(0,.05,0),(0,0,1.5),H('#4A3428'))
    a=np.linspace(0,2*PI,25)[:-1]; q=T0+np.array([5.5,-.10,24.6]); DUR.eventail(q,[q+np.array([2.1*math.cos(x),0,2.1*math.sin(x)]) for x in a],H('#FFF8E8'),True); DUR.tube([q+np.array([2.1*math.cos(x),-.05,2.1*math.sin(x)]) for x in np.linspace(0,2*PI,25)],.17,H('#B0762A'),6); DUR.tube([q+[0,-.1,0],q+[0,-.1,1.6]],.10,H('#2A2020'),5); DUR.tube([q+[0,-.1,0],q+[1.0,-.1,-.3]],.12,H('#2A2020'),5)
    s0=T0+np.array([5.5,5.5,36.1]); n=8; an=np.arange(n)/n*2*PI+PI/8; DUR.eventail(s0+Z*15,[s0+np.array([5.2*math.cos(x),5.2*math.sin(x),0]) for x in an],H('#B9603F'),True); DUR.tube([s0+Z*14.6,s0+Z*18.5],.11,H('#3A3030'),5); DUR.tube([s0+Z*17.2-np.array([.9,0,0]),s0+Z*17.2+np.array([.9,0,0])],.10,H('#3A3030'),5)
    # le linge en travers de l'escalier, les guirlandes, les réverbères
    for yy,z,c in ((34.5,13.6,.9),(39,17.,1.),(45,15.2,.8),(52,19.5,1.),(36.5,9.6,.7)): linge((-5.4,yy,z),(5.4,yy+.6,z+.5),7,c)
    guirlande((-20.5,6,15.5),(21.5,9,15.8),26,3.0); guirlande((-20.5,6,14.8),(-6,30.6,17.5),15,1.6); guirlande((21.5,9,15),(7,30.6,17.2),13,1.5); guirlande((-44,-8,14.5),(-20.5,6,15),18,2.4); guirlande((21.5,9,15),(46,-6,14.5),18,2.4); guirlande((-62,18,16),(-44,-8,15),16,2.); guirlande((46,-6,15),(61,16,16),14,2.)
    for x,yy in ((-9.5,29.2),(9.,29.2),(-30,28.6),(27.,28.6),(-50,27),(50,27)):
        DUR.tube([(x,yy,0),(x,yy,7.2)],.11,H('#23303A'),7); DUR.tube([(x,yy,7.2),(x+.5,yy-.3,7.9),(x+1.1,yy-.6,7.7)],.06,H('#23303A'),5); BOU.boule((x+1.1,yy-.6,7.25),(.32,.32,.40),H('#FFE0A0'),9,6)
    for x,yy,h,R,n,k in ((-20.5,6.,15.2,7.8,17000,.4),(21.5,9.,15.6,7.6,17000,2.1),(-44.,-8.,14.,9.,15000,3.3),(46.,-6.,14.,9.,15000,4.9)): platane(x,yy,h,R,n,k)
    for x,yy,a,b in ((-31,25.5,'#D83A2E','#FFF6E4'),(-26,23.6,'#FFF6E4','#D83A2E'),(-21,26,'#D83A2E','#FFF6E4'),(17.5,25.4,'#4E9A5E','#FFF6E4'),(23,24.2,'#FFF6E4','#4E9A5E'),(44,24.5,'#F5C04A','#FFFFFF'),(-40,24.6,'#F0B23A','#FFF6E4')): parasol(x,yy,a,b)
    for x in np.arange(-58,58,3.9): DUR.pave((x,19.3,0),(3.75,0,0),(0,.35,0),(0,0,.62),H('#8A5A34')*(.85+.3*g.random()))     # les madriers du terrain
    for x in (-12.5,12.): DUR.pave((x-2,21.6,1.05),(4,0,0),(0,1.,0),(0,0,.14),H('#7A4A2A')); DUR.pave((x-2,22.5,1.2),(4,0,0),(0,.12,0),(0,0,1.1),H('#7A4A2A')); [DUR.pave((x+a_,21.7,0),(.18,0,0),(0,.8,0),(0,0,1.05),H('#2A3038')) for a_ in (-1.8,1.6)]
    # les gens du quartier autour du terrain
    n=44; X=np.r_[g.uniform(-52,-8,20),g.uniform(8,52,20),g.uniform(-4,4,4)]; Y=np.r_[g.uniform(20.6,23.6,40),g.uniform(24,28,4)]; PP=np.c_[X,Y,np.zeros(n)]; aa=g.uniform(-.6,.6,n); NN=np.c_[np.sin(aa),-np.cos(aa),np.zeros(n)]; DD=np.c_[np.cos(aa),np.sin(aa),np.zeros(n)]; Cc=np.array([H(c) for c in ('#F4F0E4','#2F6FB4','#E8483A','#F5C04A','#8FD0F2','#4E8A6A','#C98AA0','#33384A')])[g.integers(8,size=n)]; V,F,Co=gens(PP,NN,DD,Cc,H('#E8B48E')*g.uniform(.42,1.05,(n,1)),np.full(n,2.62)*g.uniform(.97,1.03,n),g.random(n)<.10); maille('gens',V,F,S.mat_col('gens',.85,.02),Co); hh=g.uniform(2.55,2.95,n)*0+2.62
    for i in range(n):   # des cheveux, des casquettes, des bérets
        q=PP[i]+Z*(hh[i]*.925); r=g.random(); DUR.boule(q,(.36,.37,.26),H(['#2A1E18','#6A5A50','#C9C4BC','#1A1614'][g.integers(4)] if r<.55 else ['#2F4A6E','#E8E0CC','#8A2A24','#33384A'][g.integers(4)]),9,5)
        if r>=.55 and r<.85: DUR.pave(q+NN[i]*.22-DD[i]*.24-Z*.03,DD[i]*.48,NN[i]*.30,Z*.05,H('#2F4A6E'))
    # la Bonne Mère, dans la brume
    hz=lambda c,t:melc(H(c),H('#C9D3E4'),t); LO=Tas(); a=np.linspace(-1,1,60); CX,CY=163.,330.; h=62*np.exp(-(a*1.7)**2)+6*np.sin(a*9)+9; 
    for i in range(59): LO.faces([[(CX+a[i]*150,CY,-2),(CX+a[i+1]*150,CY,-2),(CX+a[i+1]*150,CY,h[i+1]),(CX+a[i]*150,CY,h[i])]],hz('#6E8F5E',.34))
    k=.80; b0=np.array([CX,CY-3,68.]); LO.pave(b0+np.array([-15,0,-8])*k,np.array([30,0,0])*k,np.array([0,8,0]),np.array([0,0,10])*k,hz('#EBCB92',.12)); LO.pave(b0+np.array([-9,-1,2])*k,np.array([20,0,0])*k,np.array([0,8,0]),np.array([0,0,7])*k,hz('#F6E0B4',.10)); LO.pave(b0+np.array([-9,-2,2])*k,np.array([5.4,0,0])*k,np.array([0,8,0]),np.array([0,0,19])*k,hz('#F8E6BE',.08)); LO.pave(b0+np.array([-8.3,-2.2,21])*k,np.array([4.,0,0])*k,np.array([0,6,0]),np.array([0,0,4])*k,hz('#EBCB92',.12)); LO.tube([b0+np.array([-6.3,-1,25])*k,b0+np.array([-6.3,-1,27.5])*k,b0+np.array([-6.3,-1,31])*k],[1.8,1.5,.5],hz('#FFC84A',.08),8); LO.boule(b0+np.array([5,0,10])*k,np.array([4.6,3,4.6])*k,hz('#D8BE92',.15),12,7)
    bru=S.mat_col('loin',1.,.10)
    # les matières
    m=Mat('mur'); c=attrib(m); p=m.coord(); t1=m.entre(m.bruit(.22,5.,.62,vec=p),.30,.72,.74,1.10); q=m.n('Mapping',Vector=p,Scale=(1.6,1.6,.13)).outputs[0]; t2=m.entre(m.bruit(1.,4.,.6,vec=q),.34,.70,.80,1.06); t3=m.entre(m.bruit(3.2,5.,.6,vec=p),.35,.75,.93,1.05); f=m.math('MULTIPLY',m.math('MULTIPLY',t1,t2),t3); mul=m.n('VectorMath',{'operation':'SCALE'},Vector=c); m.t.links.new(f,mul.inputs['Scale']); mur=m.fin(m.bsdf(Base_Color=mul.outputs[0],Roughness=.92,Normal=m.bosse(m.bruit(7.,5.,.65,vec=p),.25,.05)))
    m=Mat('feuille'); c=attrib(m); feu=m.fin(m.n('MixShader',i0=.42,i1=m.bsdf(Base_Color=c,Roughness=.55),i2=m.n('BsdfTranslucent',Color=c)))
    m=Mat('tissu'); c=attrib(m); tis=m.fin(m.n('MixShader',i0=.35,i1=m.bsdf(Base_Color=c,Roughness=.85),i2=m.n('BsdfTranslucent',Color=c)))
    m=Mat('vitre'); c=attrib(m); vit=m.fin(m.n('Emission',Color=c,Strength=1.9)); m=Mat('ampoule'); c=attrib(m); amp=m.fin(m.n('Emission',Color=c,Strength=9.))
    MUR.pose('murs',mur); DUR.pose('details',S.mat_col('details',.75,.0)); LUM.pose('vitres',vit); FEU.pose('feuilles',feu); TIS.pose('tissus',tis,True); BOU.pose('ampoules',amp,True); LO.pose('loin',bru); print('FACES',[x.n//4 for x in (MUR,DUR,LUM,FEU,TIS,BOU)],flush=True)
    sol=maille('terre',np.array([(-400,-200,-.02),(400,-200,-.02),(400,500,-.02),(-400,500,-.02)],float),np.array([(0,1,2,3)]),uni('terre','#D9AE74',.95))
    # le ciel d'été, tiède au bas ; un soleil de six heures du soir, dans le dos à gauche
    w=bpy.context.scene.world.node_tree; w.nodes.clear(); m=Mat.__new__(Mat); m.t=w; m.o=w.nodes.new('ShaderNodeOutputWorld'); v=m.n('TexCoord').outputs['Generated']; z=m.n('SeparateXYZ',Vector=v).outputs[2]; ci=m.rampe(z,(0.,'#FFD9A6'),(.06,'#FFDDB4'),(.16,'#C6DDF0'),(.30,'#7DB8EA'),(.60,'#3A7FD0')); mp=m.n('Mapping',Vector=v,Scale=(3.,3.,11.)).outputs[0]; nu=m.entre(m.bruit(1.15,6.,.55,vec=mp),.52,.70); nu=m.math('MULTIPLY',nu,m.entre(z,.02,.10)); fo=m.mel(m.math('MULTIPLY',nu,.80),ci.outputs[0],'#FFF1DE'); w.links.new(m.n('Background',Color=fo,Strength=.92).outputs[0],m.o.inputs[0])
    soleil((-.62,-1.,.62),4.2,'#FFD29A',1.2); return sol
if __name__=='__main__':
    if sys.argv[1]!='finir':
        q=float(sys.argv[2]) if len(sys.argv)>2 else 1.; ech=int(sys.argv[3]) if len(sys.argv)>3 else 40; t=time.time(); neuf(); terre=place(); print('SCENE',round(time.time()-t,1),'s',flush=True)
        for k in sys.argv[1].split(','):
            lo0,lo1,la0,la1,d=CADRES[k]; terre.is_holdout=False; S.vue(k,la0,la1,round((lo1-lo0)*d*q),round((la1-la0)*d*q)); np.save('/tmp/panier_%s.npy'%k,S.tirer('/tmp/panier_%s.exr'%k,ech)[...,:3]); terre.is_holdout=True; S.vue(k,-4,0,round((lo1-lo0)*d*q),round(4*d*q)); np.save('/tmp/panier_%s_rive.npy'%k,S.tirer('/tmp/panier_%s_rive.exr'%k,ech,True))
    q=float(sys.argv[3 if sys.argv[1]=='finir' else 2]) if len(sys.argv)>2 else 1.
    for k in sys.argv[2 if sys.argv[1]=='finir' else 1].split(','):
        lo0,lo1,la0,la1,d0=CADRES[k]; d=d0*q; a=np.load('/tmp/panier_%s.npy'%k); b=np.load('/tmp/panier_%s_rive.npy'%k); h=len(a); al=b[...,3:]; T=halo(np.concatenate([a,b[...,:3]]).astype(np.float32),d,1.6); a,b=T[:h],T[h:]; q8=lambda x:(np.clip(np.sqrt(np.clip(x/2.4,0,1)),0,1)*255+.5).astype(np.uint8); Image.fromarray(q8(a)).save(ICI+'jeu/panier-%s.webp'%k,quality=86,method=6)
        m=(al[...,0]>.05).astype(np.uint8); u=cv2.inpaint(q8(b),1-m,3,cv2.INPAINT_TELEA); Image.fromarray(np.dstack([u,(np.clip(al[...,0],0,1)*255+.5).astype(np.uint8)])).save(ICI+'jeu/panier-%s-rive.webp'%k,quality=86,method=6,exact=True)
        for n in ('panier-%s'%k,'panier-%s-rive'%k): print('IMAGE',n,Image.open(ICI+'jeu/%s.webp'%n).size,os.path.getsize(ICI+'jeu/%s.webp'%n)//1024,'Ko')
