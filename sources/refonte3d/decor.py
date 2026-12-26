# LE DÉCOR : colonnes, bocaux, objets, mer, Marseille, ciel
from outils import *; import matieres as M
from skimage import measure
RG = np.random.default_rng(12)
MODES = [('partie','CHAMPIONNAT','#F5B841'),('folklore','FOLKLORE','#EE5C93'),('profils','PROFILS','#A48BF0'),('reglages','RÉGLAGES','#7C9BF2'),('libre','PARTIE LIBRE','#39B89F')]
L,P,H = 2.02,1.66,1.02; RV,HV = .76,1.45
class Boite: pass
def matieres():
    B = Boite(); B.pierre = M.pierre(); B.bois = M.bois('#8A3E18','#34110A'); B.bois2 = M.bois('#5A2410','#200A05','noyer',.8); B.laiton = M.laiton(); B.or_ = M.laiton('#FFC34D',.13,.3,'or'); B.cuivre = M.laiton('#D9743A',.22,.5,'cuivre'); B.acier = M.laiton('#AEB8C9',.24,.4,'acier')
    B.nuit = M.email('#101F66','#060C2E','nuit',.55,.4,0.); B.verre = M.verre(); B.ivoire = M.nacre(); B.velours = M.velours('#7A0F1E'); B.creme = M.email('#F6E7C8','#D9BE8E','creme'); B.vis = M.laiton('#B87A2A',.3,.8,'vis')
    B.c = {k:c for k,_,c in MODES}; B.email = {k:M.email(c, None, 'email_'+k) for k,_,c in MODES}; B.gelee = {k:M.gelee(c, 1.1, 'gelee_'+k) for k,_,c in MODES}; B.neon = {k:M.lumiere(c, 5., 'neon_'+k) for k,_,c in MODES}; B.lampe = M.lumiere('#FFE2B0', 9., 'lampe'); return B

def cadre(nom, l, h, r, ep, mat, parent, pos, plat=1., n=8):  # moulure rectangulaire aux coins ronds, dans le plan x-z
    cu = bpy.data.curves.new(nom,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=ep; cu.bevel_resolution=4; pts=[]
    for sx,sz,a0 in ((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
        for i in range(n+1): a=math.radians(a0+90*i/n); pts.append((sx*(l/2-r)+r*math.cos(a),0,sz*(h/2-r)+r*math.sin(a)))
    s=cu.splines.new('POLY'); s.points.add(len(pts)-1); [setattr(s.points[i],'co',p+(1,)) for i,p in enumerate(pts)]; s.use_cyclic_u=True; s.use_smooth=True; cu.materials.append(mat); o=bpy.data.objects.new(nom,cu); o.location=pos; o.scale=(1,plat,1); return lier(o,parent)
def fil(nom, pts, ep, mat, parent, cyc=False, res=4, rayons=None):  # tube qui suit une courbe
    cu=bpy.data.curves.new(nom,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=ep; cu.bevel_resolution=res; cu.use_fill_caps=True; s=cu.splines.new('NURBS'); s.points.add(len(pts)-1); s.order_u=4; s.use_endpoint_u=not cyc; s.use_cyclic_u=cyc; cu.resolution_u=8
    for i,p in enumerate(pts): s.points[i].co=tuple(p)+(1,); s.points[i].radius=1 if rayons is None else rayons[i]
    cu.materials.append(mat); o=bpy.data.objects.new(nom,cu); return lier(o,parent)
def perles(nom, pts, r, mat, parent, ec=(1,1,1)):  # rivets, perles, clous
    V0,F0=tour([(0.0001,1)]+[(math.sin(a),math.cos(a)) for a in np.linspace(.15,math.pi-.15,9)]+[(0.0001,-1)],14); V=np.vstack([V0*r*np.array(ec)+np.array(p) for p in pts]); F=np.vstack([F0+i*len(V0) for i in range(len(pts))]); return maille(nom,V,F,mat,parent=parent)

def fut(z0, z1, R=.45, n=14, creux=.055, mat=None, parent=None, graine=0):  # colonne de pierre cannelée, en tambours, un peu usée
    rg=np.random.default_rng(graine); nz=max(24,int((z1-z0)*26)); a=np.linspace(0,2*np.pi,n*16,endpoint=False); z=np.linspace(z0,z1,nz); A,Z=np.meshgrid(a,z); c=(.5-.5*np.cos(A*n))**.55; r=R*(1+.045*np.cos((Z-z0)/(z1-z0)*np.pi*.5))-creux*(1-c)
    tam=1.08; q=((Z-z0)/tam)%1.; dj=np.minimum(q,1-q)*tam; r-=.035*np.exp(-(dj/.022)**2)*(Z>z0+.1)*(Z<z1-.1)
    ph=rg.uniform(0,6.28,(10,2)); us=sum(np.sin(A*(2+i)+ph[i,0]+Z*(1.7+i*.8))*np.sin(Z*(2.3+i*1.3)+ph[i,1])/(1+i*.6) for i in range(10)); r-=.018*np.clip(us-.6,0,3)*c
    V=np.stack([r*np.cos(A),r*np.sin(A),Z],-1).reshape(-1,3); i=np.arange(len(V)).reshape(nz,-1); j=np.roll(i,-1,1); F=np.stack([i[:-1],j[:-1],j[1:],i[1:]],-1).reshape(-1,4); return maille('fut',V,F,mat,parent=parent)

def bernacles(parent, B, zm, R=.47, n=90, graine=0):  # coquillages et moules, là où la mer monte
    rg=np.random.default_rng(graine+50); bl=Mat('bernacle'); bl=bl.fin(bl.bsdf(Base_Color='#D8CBB4',Roughness=.8)); mo=Mat('moule'); mo=mo.fin(mo.bsdf(Base_Color='#10162E',Roughness=.22,Coat_Weight=.6,Coat_Roughness=.1))
    V0,F0=tour([(1.,0),(.82,.45),(.52,.85),(.40,.80),(.30,.45),(.0001,.40)],9); Vs,Fs=[],[]; k=0
    for i in range(n):
        a=rg.uniform(0,6.283); z=zm+abs(rg.normal(0,.20))+.02; s=rg.uniform(.014,.036); N=np.array([math.cos(a),math.sin(a),0]); X=np.array([-N[1],N[0],0]); Y=np.array([0,0,1.]); Q=V0*s*np.array([1,1,rg.uniform(.8,1.4)]); Vs.append(Q[:,:1]*X+Q[:,1:2]*Y+Q[:,2:]*N+N*(R-.022)+np.array([0,0,z])); Fs.append(F0+k); k+=len(V0)
    maille('bernacles',np.vstack(Vs),np.vstack(Fs),bl,parent=parent)
    V0,F0=tour([(0.0001,1)]+[(math.sin(a)*(1+.25*math.cos(a)),math.cos(a)) for a in np.linspace(.2,math.pi-.2,9)]+[(0.0001,-1)],12); Vs,Fs=[],[]; k=0
    for g in range(9):
        a0=rg.uniform(0,6.283); z0=zm+rg.uniform(-.02,.16)
        for i in range(9): a=a0+rg.normal(0,.13); z=z0+rg.normal(0,.05); s=rg.uniform(.030,.050); N=np.array([math.cos(a),math.sin(a),0]); X=np.array([-N[1],N[0],0]); t=rg.uniform(-.9,.9); U=np.cos(t)*np.array([0,0,1.])+np.sin(t)*X; W=np.cross(N,U); Q=V0*s*np.array([.42,.34,1.]); Vs.append(Q[:,:1]*W+Q[:,1:2]*N+Q[:,2:]*U+N*(R-.005)+np.array([0,0,z])); Fs.append(F0+k); k+=len(V0)
    maille('moules',np.vstack(Vs),np.vstack(Fs),mo,parent=parent)

# ---------- les objets dans les bocaux ----------
def coupe(B, par, k):
    g=vide('coupe',parent=par); p=arrondir([(.0001,0),(.30,0),(.30,.05),(.25,.07),(.25,.115),(.17,.135),(.075,.20),(.055,.30),(.10,.335),(.10,.365),(.055,.385),(.12,.42),(.27,.52),(.345,.68),(.375,.88),(.405,.905),(.405,.945),(.375,.955),(.350,.93),(.315,.70),(.24,.55),(.0001,.47)],.022,5); V,F=tour(p,72)
    r=np.hypot(V[:,0],V[:,1]); a=np.arctan2(V[:,1],V[:,0]); w=np.clip((V[:,2]-.42)/.06,0,1)*np.clip((.66-V[:,2])/.08,0,1)*(r>.10); V[:,:2]*=(1+.035*w*np.cos(a*18))[:,None]; maille('vase',V,F,B.or_,parent=g)
    for s in (1,-1): fil('anse',[(s*.34,0,.86),(s*.44,0,.90),(s*.57,0,.86),(s*.60,0,.72),(s*.52,0,.58),(s*.40,0,.54),(s*.30,0,.56),(s*.27,0,.60)],.030,B.or_,g,rayons=[1.1,1.,.95,1.,1.,.9,.75,.5]); perles('volute',[(s*.275,0,.605),(s*.60,0,.905)],.036,B.or_,g)
    V=[];n=5
    for i in range(10): a=math.pi/2+i*math.pi/5; q=.115 if i%2==0 else .052; V.append((math.cos(a)*q,-.0,math.sin(a)*q))
    pts=V+[(0,-.045,0)]; F=[(i,(i+1)%10,10) for i in range(10)]; e=maille('etoile',np.array(pts),np.array(F)[:,::-1],B.ivoire,lisse=False,parent=g,pos=(0,-.372,.745),rot=(math.radians(-9),0,0)); modif(e,'BEVEL',width=.006,segments=3,limit_method='ANGLE')
    me=boite(.52,.52,.13,.03); objet('socle',me,B.bois2,g,(0,0,-.13)); perles('billes',[(.355*math.cos(a),.355*math.sin(a),.925) for a in np.linspace(0,6.283,40,endpoint=False)] if False else [(.40*math.cos(a),.40*math.sin(a),.955) for a in np.linspace(0,6.283,44,endpoint=False)],.016,B.or_,g); return g
def roue(B, par, k):
    g=vide('roue',parent=par,pos=(0,0,.60)); cs=['#E8483A','#F5B841','#2B9F8A','#4F6FE0','#EE5C93','#8E5BD8','#F28A2E','#39B89F']; n=len(cs); ms=[M.email(c,None,'quartier%d'%i) for i,c in enumerate(cs)]
    for i in range(n):
        a=np.linspace(2*np.pi*i/n+.02,2*np.pi*(i+1)/n-.02,14); r=np.array([.09,.13,.40,.435]); y=np.array([-.05,-.062,-.062,-.045]); R_,A=np.meshgrid(r,a,indexing='ij'); Y=np.repeat(y[:,None],14,1); V=np.stack([R_*np.cos(A),Y,R_*np.sin(A)],-1).reshape(-1,3); q=np.arange(4*14).reshape(4,14); F=np.stack([q[:-1,:-1],q[:-1,1:],q[1:,1:],q[1:,:-1]],-1).reshape(-1,4); maille('quartier',V,F,ms[i],parent=g)
    V,F=tour(arrondir([(.0001,.05),(.50,.05),(.52,.03),(.52,-.05),(.49,-.075),(.445,-.075),(.435,-.045),(.0001,-.045)],.012,4),72); V=V[:,[0,2,1]]; maille('jante',V,F[:,::-1],B.laiton,parent=g)
    perles('ampoules',[(.482*math.cos(a),-.078,.482*math.sin(a)) for a in np.linspace(0,6.283,16,endpoint=False)],.021,B.lampe,g); V,F=tour(arrondir([(.0001,-.13),(.05,-.125),(.085,-.09),(.095,-.05),(.0001,-.05)],.012,4),36); maille('moyeu',V[:,[0,2,1]],F[:,::-1],B.or_,parent=g)
    for i in range(n): a=2*np.pi*i/n; fil('rayon',[(.09*math.cos(a),-.066,.09*math.sin(a)),(.25*math.cos(a),-.066,.25*math.sin(a)),(.43*math.cos(a),-.060,.43*math.sin(a))],.008,B.or_,g)
    for s in (1,-1): fil('pied',[(s*.02,.06,.0),(s*.14,.06,-.28),(s*.30,.06,-.58)],.028,B.bois2,g)
    objet('base',boite(.74,.36,.07,.03),B.bois2,g,(0,.02,-.62)); return g
def pions(B, par, k):
    g=vide('pions',parent=par); p=arrondir([(.0001,0),(.15,0),(.155,.04),(.13,.07),(.115,.085),(.07,.15),(.052,.26),(.095,.285),(.095,.305),(.055,.325)],.012,4); V,F=tour(p,40); T,G=tour([(math.sin(a)*.092+.0001,.40-math.cos(a)*.092) for a in np.linspace(0,math.pi,18)],40)
    for i,(x,y,c,e) in enumerate(((-.36,-.06,'#39B89F',1.),(-.12,-.26,'#F5B841',1.12),(.16,-.24,'#EE5C93',1.12),(.38,-.02,'#7C9BF2',1.),(.02,.16,'#E8483A',1.25),(-.24,.24,'#8E5BD8',1.05),(.28,.28,'#F28A2E',1.))): m=M.email(c,None,'pion%d'%i); q=vide('p',(x,y,.02),ech=1.45*e,parent=g); maille('pion',V,F,m,parent=q); maille('tete',T,G,m,parent=q); maille('bague',*tour([(.1,.292),(.112,.298),(.1,.304)],36),B.or_,parent=q)
    return g
def engrenage(n, r, ep, trous=5):
    m=2*r/n; re,ri=r+m*.85,r-m*1.0; a=[];p=2*math.pi/n
    for i in range(n):
        for t,q in ((-.5,ri),(-.30,ri),(-.17,re),(.17,re),(.30,ri)): a.append((math.cos((i+t)*p)*q,math.sin((i+t)*p)*q))
    cu=bpy.data.curves.new('eng','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=ep/2; cu.bevel_depth=.010; cu.bevel_resolution=2
    def poly(pts): s=cu.splines.new('POLY'); s.points.add(len(pts)-1); [setattr(s.points[i],'co',(x,y,0,1)) for i,(x,y) in enumerate(pts)]; s.use_cyclic_u=True
    poly(a); poly([(math.cos(t)*r*.17,math.sin(t)*r*.17) for t in np.linspace(0,6.283,24,endpoint=False)])
    for i in range(trous): c=(i+.5)/trous*2*math.pi; poly([(math.cos(c)*r*.56+math.cos(t)*r*.17,math.sin(c)*r*.56+math.sin(t)*r*.17) for t in np.linspace(0,6.283,24,endpoint=False)])
    return cu
def rouages(B, par, k):
    g=vide('rouages',parent=par,pos=(0,0,.62)); f1,f2=.66,-.72; A=(16,.33,-.12,-.03); b=(10,.206); c=(8,.165); B_=(A[2]+math.cos(f1)*(A[1]+b[1]),A[3]+math.sin(f1)*(A[1]+b[1])); C_=(A[2]+math.cos(f2)*(A[1]+c[1]),A[3]+math.sin(f2)*(A[1]+c[1]))
    for (n,r,x,z,t,m,y,phi) in ((16,.33,A[2],A[3],5,B.laiton,0,0),(10,.206,B_[0],B_[1],4,B.cuivre,0,f1+math.pi+math.pi/10+f1*1.6),(8,.165,C_[0],C_[1],0,B.acier,0,f2+math.pi+math.pi/8+f2*2)):
        cu=engrenage(n,r,.11,t); cu.materials.append(m); o=bpy.data.objects.new('eng',cu); o.location=(x,y,z); o.rotation_euler=(math.pi/2,0,0); o.rotation_euler.rotate(Euler((0,0,0))); lier(o,g); o.rotation_euler=(math.pi/2,-phi,0); V,F=tour(arrondir([(.0001,-.10),(r*.12,-.10),(r*.17,-.08),(r*.17,.08),(.0001,.08)],.01,4),24); maille('axe',V[:,[0,2,1]],F[:,::-1],B.or_,parent=g,pos=(x,y,z))
    fil('bati',[(-.12,.10,-.03),(-.12,.10,-.35),(-.12,.10,-.62)],.035,B.bois2,g); objet('base',boite(.74,.36,.07,.03),B.bois2,g,(0,.05,-.62)); return g
def cartes(B, par, k):
    from PIL import Image, ImageDraw, ImageFont
    g=vide('cartes',parent=par,pos=(0,0,.10)); ft=lambda s:ImageFont.truetype(ICI+'polices/titre.ttf',s); dj=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
    L_=[('7','♣','#17203F'),('D','♦','#D8202E'),('A','♠','#17203F'),('R','♥','#D8202E'),('10','♣','#17203F')]
    for i,(v,s,c) in enumerate(L_):
        im=Image.new('RGB',(500,725),'#FBF3E2'); d=ImageDraw.Draw(im); d.rounded_rectangle((16,16,484,709),34,outline='#D9A441',width=5); d.text((78,92),v,font=ft(120),fill=c,anchor='mm'); d.text((78,190),s,font=dj(84),fill=c,anchor='mm'); d.text((250,380),s,font=dj(290),fill=c,anchor='mm'); t=Image.new('RGBA',(160,230),(0,0,0,0)); e=ImageDraw.Draw(t); e.text((78,80),v,font=ft(120),fill=c,anchor='mm'); e.text((78,178),s,font=dj(84),fill=c,anchor='mm'); t=t.rotate(180); im.paste(t,(344,482),t); f=ICI+'cartes/c%d.png'%i; im.save(f)
        m=Mat('carte%d'%i); x=m.n('TexImage',{'image':bpy.data.images.load(f)},Vector=m.coord('UV')); m=m.fin(m.bsdf(Base_Color=x.outputs[0],Roughness=.32,Coat_Weight=.35,Coat_Roughness=.12)); l,h=.52,.755; q=i-2; an=-q*.23
        pts=[]
        for sx,sz,a0 in ((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
            for j in range(7): a=math.radians(a0+15*j); pts.append((sx*(l/2-.04)+.04*math.cos(a),sz*(h/2-.04)+.04*math.sin(a)))
        n=len(pts); V=np.array([(x_,-.007,z_) for x_,z_ in pts]+[(x_,.007,z_) for x_,z_ in pts]); me=bpy.data.meshes.new('carte'); me.from_pydata(V.tolist(),[],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(j,j+n,(j+1)%n+n,(j+1)%n) for j in range(n)]); u=me.uv_layers.new(name='UVMap')
        for lo in me.loops: x_,_,z_=me.vertices[lo.vertex_index].co; u.data[lo.index].uv=(x_/l+.5,z_/h+.5)
        me.materials.append(m); o=bpy.data.objects.new('carte',me); o.location=(math.sin(-an)*.62,.05-.028*i,math.cos(an)*.62-.12+.0); o.rotation_euler=(math.radians(6),-an,0) ; o.rotation_euler=(math.radians(7),an*-1,0); lier(o,g)
    objet('base',boite(.62,.34,.10,.03),B.bois2,g,(0,0,-.08)); return g
OBJ={'partie':coupe,'folklore':roue,'profils':pions,'reglages':rouages,'libre':cartes}

def colonne(B, k, nom, x, y, z, rot=0., ech=1., lampe=60., pomme=True, bas=-1.6, detail=True):
    g=vide('col_'+k,(x,y,z),(0,0,rot),ech); i=[m[0] for m in MODES].index(k)
    fut((bas-z)/ech,-.60,mat=B.pierre,parent=g,graine=i)
    # chapiteau de pierre et bagues de laiton
    V,F=tour(arrondir([(.44,-.66),(.47,-.60),(.47,-.52),(.50,-.46),(.60,-.34),(.76,-.17),(.84,-.07),(.84,0),(.0001,0)],.03,5),72); maille('chapiteau',V,F,B.pierre,parent=g)
    for zz,r in ((-.60,.50),(-.27,.70)): V,F=tour(arrondir([(r-.05,zz-.045),(r+.012,zz-.045),(r+.035,zz),(r+.012,zz+.045),(r-.05,zz+.045)],.018,5),72); maille('bague',V,F,B.laiton,parent=g)
    # le socle : noyer verni, moulures et coins de laiton
    objet('socle',boite(L,P,H,.15,8),B.bois,g)
    for zz,e in ((-.035,.115),(H-.075,.105)): objet('moulure',boite(L+.10,P+.10,e,.045,5),B.laiton,g,(0,0,zz))
    for zz in (.105,H-.105): objet('filet',boite(L+.030,P+.030,.022,.010,3),B.or_,g,(0,0,zz))
    # la plaque : émail nuit, cadre de laiton, filet à la couleur du mode, lettres d'ivoire cerclées d'or
    yf=-P/2; pl=boite(L-.30,.06,.60,.028,4); objet('plaque',pl,B.nuit,g,(0,yf+.012,.21)); cadre('cadre',L-.27,.63,.11,.030,B.laiton,g,(0,yf-.012,.51)); cadre('neon',L-.40,.50,.075,.0085,B.neon[k],g,(0,yf-.022,.51)); 
    perles('vis',[(sx*(L/2-.075),yf-.004,.51+sz*.27) for sx in (1,-1) for sz in (1,-1)],.027,B.vis,g,(1,.5,1))
    texte('ombre',nom,.40,.016,.022,B.or_,g,(0,yf-.034,.505),large=L-.60); texte('nom',nom,.40,.032,.010,B.ivoire,g,(0,yf-.052,.505),large=L-.60)
    # le bocal
    zb=H+.045; V,F=tour(arrondir([(.62,0),(.93,0),(.93,.06),(.885,.075),(.885,.115),(.85,.14),(.82,.19),(.78,.20),(.72,.20),(.70,.10),(.62,.09)],.018,5),96); maille('collier',V,F,B.laiton,parent=g,pos=(0,0,zb)); n=22; perles('rivets',[(.90*math.cos(a),.90*math.sin(a),zb+.072) for a in np.linspace(0,6.283,n,endpoint=False)],.020,B.or_,g)
    V,F=tour(arrondir([(.0001,.075),(.70,.075),(.70,.185),(.66,.215),(.0001,.215)],.03,5),72); maille('gelee',V,F,B.gelee[k],parent=g,pos=(0,0,zb)); zv=zb+.13; hv=HV
    t=np.linspace(0,1,26); re=RV+.030*np.sin(np.pi*t)**.8-.02*np.clip((t-.93)/.07,0,1); ri=re-.040; pr=[(a,b*hv) for a,b in zip(re,t)]+[(re[-1]-.02,hv+.012)]+[(a,b*hv) for a,b in zip(ri[::-1],t[::-1])]; V,F=tour(pr+[pr[0]],96); maille('verre',V,F,B.verre,parent=g,pos=(0,0,zv))
    zc=zv+hv; V,F=tour(arrondir([(.66,-.05),(.80,-.05),(.85,-.03),(.87,.03),(.86,.085),(.81,.11),(.74,.115),(.66,.10)],.02,5),96); maille('bague_haut',V,F,B.laiton,parent=g,pos=(0,0,zc)); V,F=tour(arrondir([(.79,.09),(.76,.17),(.66,.225),(.52,.25),(.0001,.25)],.03,6),96); maille('couvercle',V,F,B.bois2,parent=g,pos=(0,0,zc)); V,F=tour(arrondir([(.47,.235),(.50,.262),(.47,.285),(.0001,.285)],.015,5),72); maille('plateau',V,F,B.laiton,parent=g,pos=(0,0,zc)); perles('rivets2',[(.862*math.cos(a),.862*math.sin(a),zc+.03) for a in np.linspace(0,6.283,18,endpoint=False)],.018,B.or_,g)
    V,F=tour([(.0001,-.052),(.60,-.052)],48); la=maille('lampe',V,F,B.lampe,parent=g,pos=(0,0,zc-.004)); la.visible_camera=False
    if pomme: V,F=tour(arrondir([(.0001,.28),(.14,.285),(.10,.32),(.075,.36),(.10,.385),(.0001,.40)],.012,4),40); maille('col',V,F,B.or_,parent=g,pos=(0,0,zc)); V,F=tour([(math.sin(a)*.145+.0001,.52-math.cos(a)*.145) for a in np.linspace(0,math.pi,24)],40); maille('pomme',V,F,B.email[k],parent=g,pos=(0,0,zc))
    o=OBJ[k](B,g,k); o.location=(o.location[0],o.location[1],o.location[2]+zb+.215+(.13 if k=='partie' else .0)); o.scale=(1.12 if k=='partie' else 1.08,)*3
    if lampe: l=bpy.data.lights.new('spot','SPOT'); l.energy=lampe; l.color=hexa('#FFDDAA',False); l.spot_size=math.radians(74); l.spot_blend=.6; l.shadow_soft_size=.22; q=bpy.data.objects.new('spot',l); q.location=(0,0,zc-.10); lier(q,g)
    if detail: bernacles(g,B,(-z)/ech,graine=i)
    g['haut']=z+ech*(zc+.285); return g
