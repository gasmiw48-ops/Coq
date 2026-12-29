# LE MENU dans chaque style : le coq sur son socle, les autres modes autour, Marseille derrière
from formes import *; import habits as H, outils, bd; from habits import monde; import scenes as SC
D=SC.D; I=SC.I
def trophee():
    k=Corps(); k.a(boite2(.46,.46,.20,.05),'#3A2A8C','plastique'); k.p[-1][0].V[:,2]+=.10
    k.a(rev(arr2([(1e-3,.20),(.17,.20),(.175,.24),(.085,.30),(.070,.40),(.12,.46),(.26,.56),(.33,.74),(.345,.98),(.375,1.00),(.375,1.04),(.33,1.05),(.315,.98),(.29,.76),(.10,.60),(1e-3,.58)][::-1],.03,5),72),'#FFC21F','or')
    for s in (-1,1): k.a(tube(cb([(s*.31,0,.96),(s*.50,0,.97),(s*.57,0,.82),(s*.47,0,.66),(s*.27,0,.62)],34),.040,14),'#FFC21F','or')
    et=[((.15 if i%2==0 else .068)*math.cos(PI/2+i*PI/5),(.15 if i%2==0 else .068)*math.sin(PI/2+i*PI/5)) for i in range(10)]; k.a(pose(plaque(et,.05,.014),(0,-.325,.82),(0,-1,.12)),'#FFFFFF','plastique'); return k
def bouees(c1,c2,c3):  # un socle gonflable à deux étages
    k=Corps()
    for R,r,z,n in ((1.05,.27,.22,14),(.86,.23,.62,12)):
        a=np.linspace(0,TAU,n*30,endpoint=False); u=a/TAU*n; f=u-np.floor(u); rr_=r*(1-.07*(1-np.clip(np.sin(PI*f),0,1)**.35)); b=np.linspace(0,TAU,34,endpoint=False); q=R+rr_[:,None]*np.cos(b); V=np.stack([q*np.cos(a)[:,None],q*np.sin(a)[:,None],z+rr_[:,None]*np.sin(b)],-1).reshape(-1,3); i=np.arange(len(a)*34).reshape(len(a),34); j=np.roll(i,-1,1); m=np.roll(i,-1,0); o=np.roll(j,-1,0); c=np.where((np.floor(u).astype(int)%2==0)[:,None],hx(c1),hx(c2)); k.a(Su(V,np.stack([i,j,o,m],-1).reshape(-1,4)[:,::-1]),np.repeat(c,34,0),'brillant')
    k.a(rev(arr2([(1e-3,.76),(.70,.75),(.82,.70),(.86,.60),(.80,.50),(1e-3,.48)][::-1],.05,6),80),c3,'plastique'); return k
def bidon(c1,c2):  # un baril repeint
    k=Corps(); p=[(1e-3,0),(.74,0),(.78,.03),(.78,.08),(.75,.11),(.75,.40),(.79,.44),(.75,.48),(.75,.80),(.79,.84),(.75,.88),(.75,1.16),(.78,1.19),(.78,1.24),(.74,1.27),(.70,1.24),(1e-3,1.23)]; S=rev(arr2(p,.016,4)[::-1],88); z=S.V[:,2]; k.a(S,np.where(((z>.46)&(z<.86))[:,None],hx(c2),hx(c1)),'plastique'); return k
def eventail(st):  # trois cartes en éventail (objets séparés)
    g=vide('eventail')
    for i,(n,a) in enumerate((('8k',.42),('Ac',.05),('5p',-.34))): H.carte(I+'f_%s_%s.png'%(st,n),math.sin(-a)*.52,math.cos(a)*.52,.62,a,i*.045,ep=.04,parent=g,cote='#14101E' if st=='bd' else '#FFFFFF')
    return g
def roue(cols=('#FF4B5C','#FFC933','#2E8BFF','#23B84E','#A04BFF','#FF7A1F','#19C3C0','#FF6FAE')):
    k=Corps(); n=len(cols)
    for i,c in enumerate(cols): a=np.linspace(i*TAU/n+.0,(i+1)*TAU/n,14); P=np.vstack([[0,0],np.stack([.60*np.cos(a),.60*np.sin(a)],-1)]); k.a(pose(plaque(P,.10,.012),(0,.05,0),(0,-1,0)),c,'plastique')
    k.a(pose(rev(arr2([(.58,.0),(.58,.14),(.68,.15),(.70,.10),(.70,.0)][::-1],.02,5),90),(0,.06,0),(0,-1,0)),'#FFFFFF','plastique'); k.a(pose(rev(arr2([(1e-3,.20),(.10,.19),(.14,.14),(.14,.05)][::-1],.02,5),44),(0,.05,0),(0,-1,0)),'#FFC21F','or'); [k.a(boule(.030,(.64*math.cos(t),-.095,.64*math.sin(t)),12,8),'#FFC933','lueur') for t in np.linspace(0,TAU,16,endpoint=False)]
    k.a(pose(plaque(np.array([(-.09,.16),(.09,.16),(0,-.12)]),.08,.014),(0,-.06,.72),(0,-1,0)),'#17131F','plastique'); return k
def nuage(g=1,plat=.8):
    r=np.random.default_rng(g); B=[(-1.02,0,.02,.30),(-.52,.05,.22,.44),(.12,-.04,.34,.56),(.70,.04,.16,.42),(1.14,0,.0,.28)]; B=[(x*(1 if g%2 else -1),y,z*r.uniform(.8,1.2),q*r.uniform(.9,1.08)) for x,y,z,q in B]
    def f(P):
        d=None
        for x,y,z,q in B: e=ell(P,(x,y,z),(q*1.15,q*.8,q*plat)); d=e if d is None else su(d,e,.05)
        return su(np.maximum(d,-(P[...,2]+.12)),cone(P,(-1.0,0,-.04),(1.0,0,-.04),.17,.17),.05)
    k=Corps(); k.a(mouler(f,((-1.9,-.7,-.3),(1.9,.7,1.05)),.035),'#FFFFFF','nuage'); return k
def garde():  # la basilique, en jouet : bandes claires et rouges, tour, statue dorée
    k=Corps(); B=lambda l,p,h,x,y,z,c,r=.03: (lambda S:(setattr(S,'V',S.V+[x,y,z+h/2]),k.a(S,c,'plastique')))(boite2(l,p,h,r))
    for i in range(6): B(1.5,.72,.13,.35,0,.13*i,'#F7EBD6' if i%2 else '#E9C9A6')
    for i in range(12): B(.62,.62,.14,-.62,0,.14*i,'#F7EBD6' if i%2 else '#E08A72',.02)
    B(.72,.72,.08,-.62,0,1.68,'#F7EBD6'); B(.46,.46,.44,-.62,0,1.76,'#F0DCC0'); k.a(rev(arr2([(1e-3,2.52),(.10,2.48),(.20,2.34),(.24,2.20),(.24,2.18),(1e-3,2.18)][::-1],.02,4),32)); 
    return k
def garde2():
    k=Corps()
    def B(l,p,h,x,y,z,c,r=.03): S=boite2(l,p,h,r); S.V=S.V+[x,y,z+h/2]; k.a(S,c,'plastique')
    for i in range(6): B(1.55,.72,.13,.40,0,.13*i,'#FFF3DF' if i%2 else '#E9C9A6')
    k.a(dep(rev(arr2([(1e-3,.50),(.16,.47),(.29,.34),(.34,.12),(.34,0),(1e-3,0)][::-1],.03,5),40),.72,0,.78),'#C9D6E8','plastique')
    for i in range(12): B(.62,.62,.14,-.62,0,.14*i,'#FFF3DF' if i%2 else '#E58F78',.02)
    B(.74,.74,.08,-.62,0,1.68,'#FFF3DF'); B(.46,.46,.42,-.62,0,1.76,'#F0DCC0'); k.a(dep(rev(arr2([(1e-3,.36),(.13,.33),(.23,.20),(.27,0),(1e-3,0)][::-1],.03,5),36),-.62,0,2.18),'#C9D6E8','plastique')
    k.a(mouler(lambda P:su(cone(P,(-.62,0,2.50),(-.62,0,2.95),.11,.055),ell(P,(-.62,0,3.04),(.065,.065,.08)),.03),((-.85,-.2,2.4),(-.4,.2,3.2)),.012),'#FFC21F','or'); return k
def maisons(n=9,g=3,x0=-6.,l=1.25,cols=('#FFB36B','#FF8F7A','#FFD98A','#F7EBD6','#FFC9A3','#F2A0A0','#9CD8E8')):
    r=np.random.default_rng(g); k=Corps(); x=x0
    for i in range(n):
        w=l*r.uniform(.72,1.1); h=r.uniform(1.5,2.6); c=cols[r.integers(len(cols))]; S=boite2(w,.9,h,.04); S.V=S.V+[x+w/2,0,h/2]; k.a(S,c,'plastique'); S=boite2(w*1.06,1.0,.12,.03); S.V=S.V+[x+w/2,0,h+.05]; k.a(S,'#E0673F','plastique'); m=2 if w<1.05 else 3
        for a in range(m):
            for b in range(int(h/.52)): S=boite2(w/m*.42,.05,.26,.015); S.V=S.V+[x+w*(a+.5)/m,-.46,.36+.52*b]; k.a(S,'#3D6E9E' if r.random()<.75 else '#FFF6D8','plastique'); 
        x+=w*1.01
    return k
def colline(c1,c2,r=(7,4,3.4),g=1): S=globe(120,60); S.V=S.V*np.asarray(r); S.V[:,2]+=.28*(br(S.V,.9,g)-.5)*r[2]*.6; k=Corps(); k.a(S,mx(c1,c2,ss(.3,.75,br(S.V,.7,g+3))),'mat'); return k
def pointu_jouet(c1='#2E8BFF',c2='#FFFFFF',c3='#FF4B5C'):
    import salle as SA; f=SA.pointu(3.2,.62,c1,c2,c3); k=Corps(); [k.p.append((Su(p['V'],p['F']),p['c'],'plastique')) for p in f.o]; return k
def ciel_image(nom,f,w=900,h=1950):
    from PIL import Image; y,x=np.mgrid[0:h,0:w]; C=f(x/w,y/h); Image.fromarray((np.clip(C,0,1)*255).astype(np.uint8)).save(I+nom+'.png'); return I+nom+'.png'
def toile(f,y=60.,l=60.,h=80.,z=0.):  # le ciel : une grande image derrière, qui éclaire pas
    m=Mat('ciel'); im=bpy.data.images.load(f,check_existing=True); x=m.n('TexImage',{'image':im,'extension':'EXTEND'},Vector=m.coord('UV')).outputs[0]; mt=m.fin(m.n('Emission',Color=x,Strength=1.)); mt['image']=im.name; mt['genre']='ciel'; o=maille('ciel',[(-l/2,y,z-h/2),(l/2,y,z-h/2),(l/2,y,z+h/2),(-l/2,y,z+h/2)],[(0,1,2,3)],mt,uv=[(0,0),(1,0),(1,1),(0,1)],lisse=False); o.visible_shadow=False; o.visible_diffuse=False; return o
def cam(z=2.35,vz=2.05,d=12.,fov=33.): return camera((0,-d,z),(0,0,vz),36/(2*math.tan(math.radians(fov/2))))
def menu(st,S=24,ech=2.):
    neuf(); H.style(st); w,h=int(393*ech),int(852*ech); f=D+'rendus/menu_%s.png'%st
    if st=='jouet':
        outils.VUE='Khronos PBR Neutral'; monde('#9FD2FF','#E4F4FF','#6FBEF0',.82); soleil((-.55,-.62,.85),2.9,'#FFF0D2',3.); aire((3.5,3.5,5.),(0,0,2.),2.,500,'#FFFFFF'); cam()
        c=ciel_image('ciel_jouet',lambda x,y:mx('#2FA4F7','#BFEBFF',ss(.05,.62,y))); toile(c,70.,60.,130.,6.)
        e=SC.eau(1000,1600,'#19B7E8','#1296DC','#8FEBFF'); m=H.mat_image(e,'eau',.08,.8); 
        for i in range(-2,3):
            for j in range(0,6): maille('mer',[(-6+12*i,-8+16*j,0),(6+12*i,-8+16*j,0),(6+12*i,8+16*j,0),(-6+12*i,8+16*j,0)],[(0,1,2,3)],m,uv=[(0,0),(1,0),(1,1),(0,1)],lisse=False)
        H.monter(colline('#5CC46A','#8EDB72',(13,6,7.6)),(7.5,46,-1.)); H.monter(garde2(),(6.2,42,6.1),.25,1.75); H.monter(colline('#4DB88A','#7AD49A',(15,6,5.),4),(-9,48,-1.)); H.monter(maisons(16,3,-13.,1.5),(0,36,0.),0,1.15)
        for p,e_,g in (((-5.2,50,15.),2.7,1),((5.8,55,19.5),3.1,2),((-2.5,58,22.5),2.2,5)): H.monter(nuage(g),p,0,e_)
        H.monter(bouees('#FFCF0A','#FFFFFF','#FFF6DA'),(0,0,-.10)); H.monter(coq('wass',acc=('chaine','sacoche'),pas=.0125),(-.18,.10,.66),.26,1.50); H.monter(trophee(),(.70,-.50,.66),-.15,.86)
        H.monter(bouees('#23C26B','#FFFFFF','#EFFFF2'),(-2.45,3.4,-.10)); g=eventail(st); g.location=(-2.40,3.25,.70); g.rotation_euler=(1.35,0,.10); g.scale=(1.55,)*3
        H.monter(bouees('#F0479A','#FFFFFF','#FFEFF7'),(2.45,3.4,-.10)); H.monter(roue(),(2.42,3.35,1.62),-.10,1.25)
        H.monter(pointu_jouet(),(-3.9,15,.10),.35,1.1); rendre(f,w,h,S,.0,look='None',bruit=.03,rebonds=(6,3,3,4))
    elif st=='bd':
        cam(2.5,2.15); s0=(-.52,-.62,.62)
        def ciel(x,y):
            C=mx('#1E9BF0','#8FE0FF',ss(.0,.60,y)); a=np.arctan2(y-.40,(x-.62)*.46); r=np.hypot(y-.40,(x-.62)*.46); C=np.where(((np.floor(a/TAU*28)%2)==0)[...,None],C,C*.90+.10*hx('#FFFFFF')+.02); return np.where((r<.085)[...,None],hx('#FFE14A'),C)
        toile(ciel_image('ciel_bd',ciel),70.,60.*.62,130.*.62,8.)
        m=Mat('terrain'); 
        sol=Corps(); V=[]; 
        def dalle(x0,y0,x1,y1,c,z=0.): k=Corps(); k.a(Su([(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)],[(0,1,2,3)]),c,'sol'); o=H.monter(k).children; [q.__setitem__('ligne',5000) for q in o]; return o
        dalle(-30,-14,30,9.2,'#3448E0'); a=np.linspace(0,TAU,80); 
        def disque(x,y,r,c,z): k=Corps(); k.a(Su(np.vstack([[x,y,z],np.stack([x+r*np.cos(a),y+r*np.sin(a),0*a+z],-1)]),[(0,i,i+1) for i in range(1,80)]),c,'sol'); [q.__setitem__('ligne',5000) for q in H.monter(k).children]
        disque(0,.6,3.55,'#FFFFFF',.004); disque(0,.6,3.42,'#FFC629',.008); dalle(-30,5.0,30,9.2,'#14B8B0',.003); dalle(-30,4.9,30,5.05,'#FFFFFF',.006)
        k=Corps(); S=boite2(40,.4,2.5,.05); S.V+=[0,9.4,1.25]; k.a(S,'#F4EFE6','sol'); H.monter(k)
        q=maille('graff',[(-2.85,9.18,.30),(2.85,9.18,.30),(2.85,9.18,2.30),(-2.85,9.18,2.30)],[(0,1,2,3)],H.mat_image(I+'graff.png','sol'),uv=[(0,0),(1,0),(1,1),(0,1)],lisse=False); q['ligne']=5001
        k=Corps(); [k.a(tube([(x,9.45,2.4),(x,9.45,5.4)],.055,8),'#5B6B86','mat') for x in np.arange(-9,9.1,3.)]; k.a(tube([(-12,9.45,5.35),(12,9.45,5.35)],.055,8),'#5B6B86','mat'); H.monter(k)
        H.monter(colline('#58B368','#7CCB6A',(13,6,8.4)),(8.,48,-1.)); H.monter(garde2(),(6.0,42,7.1),.25,1.9); H.monter(maisons(13,5,-12.,1.9),(0,30,0.),0,1.45)
        for p,e_,g in (((-6.2,50,14.6),2.5,1),((-2.2,58,20.5),1.9,5)): H.monter(nuage(g),p,0,e_)
        H.monter(bidon('#F0342C','#FFFDF6'),(0,0,0),0,1.0); H.monter(coq('wass',acc=('chaine','sacoche'),pas=.0125),(-.04,.0,1.24),.26,1.42); H.monter(trophee(),(1.00,-1.25,0),-.15,.80)
        H.monter(bidon('#23B84E','#FFFDF6'),(-2.35,3.2,0),0,1.0); g=eventail(st); g.location=(-2.35,3.1,1.30); g.rotation_euler=(1.35,0,.10); g.scale=(1.45,)*3
        H.monter(bidon('#FF4F9A','#FFFDF6'),(2.35,3.2,0),0,1.0); H.monter(roue(),(2.35,3.2,2.10),-.10,1.18); H.monter(SC.football(.36),(-1.35,-1.5,.36),.4,rx=.5)
        bd.rendre_bd(f,w,h,5,sun=s0,vue=(0,1,-.03),ep=(8,4),trame=5,seuil=.24)
    elif st=='nuit':
        outils.VUE='Khronos PBR Neutral'; monde('#1A1250','#1C1160','#080520',.35); cam(2.2,2.15)
        k=Corps(); k.a(Su([(-30,-14,0),(30,-14,0),(30,60,0),(-30,60,0)],[(0,1,2,3)]),'#120A3C','sol'); g=H.monter(k); m=Mat('miroirsol'); mt=m.fin(m.bsdf(Base_Color='#0E0834',Roughness=.12,Specular_IOR_Level=.9,Coat_Weight=1.,Coat_Roughness=.05)); g.children[0].data.materials.clear(); g.children[0].data.materials.append(mt)
        def neon(P,r,c,f=7.): m=Mat('neon'); S=tube(P,r,10); maille('neon',S.V,S.F,m.fin(m.n('Emission',Color=c,Strength=f)))
        k=Corps(); k.a(rev(arr2([(1e-3,.60),(1.16,.60),(1.22,.54),(1.22,.34),(1.52,.32),(1.56,.27),(1.56,0),(1e-3,0)][::-1],.03,5),110),'#1E1266','brillant'); H.monter(k); neon(cercle(1.225,120,(0,0,.47),(0,0,1)),.022,'#FFB02E',10.); neon(cercle(1.565,120,(0,0,.16),(0,0,1)),.022,'#8A5BFF',10.); neon(cercle(2.6,120,(0,0,.01),(0,0,1)),.018,'#22E0FF',6.); neon(cercle(3.5,120,(0,0,.01),(0,0,1)),.012,'#FF3EA5',6.)
        for i,(n,x,y,z,a,e_) in enumerate((('championnat',0,2.9,3.05,0,2.55),('libre',-2.35,2.2,2.35,.42,1.75),('folklore',2.35,2.2,2.35,-.42,1.75))):
            c=H.carte(I+'mode_%s.png'%n,0,0,e_,0,0,ep=.06,emi=.75,rug=.15,coat=.8,cote='#8A5BFF'); c.location=(x,y,z); c.rotation_euler=(math.pi/2-.02,0,a)
        aire((-2.2,-6.,5.),(0,0,1.8),2.,420,'#FFF4E6'); aire((4.2,1.2,3.2),(0,0,1.8),1.4,1000,'#FF2E9A'); aire((-4.2,1.2,3.2),(0,0,1.8),1.4,1000,'#22C8FF'); aire((0,2.,7.),(0,0,1.8),1.6,500,'#A98BFF'); [setattr(o,'visible_glossy',False) for o in bpy.context.scene.objects if o.type=='LIGHT']
        H.monter(coq('wass',acc=('chaine','sacoche'),pas=.0125),(-.16,.05,.60),.26,1.50); H.monter(trophee(),(.86,-.45,.60),-.15,.80); rendre(f,w,h,S,.1,look='None',bruit=.03,rebonds=(6,3,4,4))
    else:
        bpy.context.scene.render.film_transparent=True; outils.VUE='Khronos PBR Neutral'; H.eclaire('jouet'); camera((0,-9.,1.2),(0,0,.86),36/(2*math.tan(math.radians(11.5)))); H.monter(coq('wass',acc=('chaine','sacoche'),pas=.0115),(0,0,0),.26); rendre(D+'rendus/menu_pop_coq.png',900,900,S,0.,look='None',bruit=.03)
