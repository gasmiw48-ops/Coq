# LA NATURE : mer, soleil levant, nuages sculptés, collines de Marseille et Notre-Dame de la Garde
from outils import *; import matieres as M
from skimage import measure

def ciel(sun, bas='#FFB45E', bas2='#F2735C', milieu='#D85C8E', haut='#5A55B8', zenith='#1C2C86', force=1., lueur='#FF9A3C'):
    s=bpy.context.scene; t=s.world.node_tree; t.nodes.clear(); m=Mat.__new__(Mat); m.t=t; m.o=t.nodes.new('ShaderNodeOutputWorld'); d=m.n('TexCoord').outputs['Generated']; z=m.n('SeparateXYZ',Vector=d).outputs[2]; k=m.n('VectorMath',{'operation':'DOT_PRODUCT'},i0=d,i1=tuple(Vector(sun).normalized())).outputs[1]
    pres=m.entre(k,.55,1.); hb=m.mel(pres,bas2,bas); c=m.mel(m.entre(z,.0,.14),hb,milieu); c=m.mel(m.entre(z,.10,.30),c,haut); c=m.mel(m.entre(z,.24,.7),c,zenith)
    g=m.math('POWER',m.math('MAXIMUM',k,0.),420.); g2=m.math('POWER',m.math('MAXIMUM',k,0.),40.); c=m.mel(m.math('MULTIPLY',g,.8),c,lueur,'ADD'); c=m.mel(m.math('MULTIPLY',g2,.34),c,lueur,'ADD')
    b=m.n('Background',Color=c,Strength=force); t.links.new(b.outputs[0],m.o.inputs[0])

def disque_soleil(sun, dist=400., rayon=17., force=1.75, c1='#FFB02E', c2='#FF6A14'):
    v=Vector(sun).normalized(); m=Mat('soleil'); p=m.coord(); r=m.n('VectorMath',{'operation':'LENGTH'},i0=p).outputs['Value']; m=m.fin(m.n('Emission',Color=m.rampe(m.math('DIVIDE',r,rayon),(0.,c1),(.75,c1),(1.,c2)),Strength=force))
    V,F=tour([(.0001,0),(rayon,0)],96); o=maille('disque',V,F,m,pos=tuple(v*dist)); o.rotation_euler=(-v).to_track_quat('Z','Y').to_euler(); o.visible_shadow=False; o.visible_diffuse=False; return o

def mer(piliers, soleil_x=0., creux=.32, graine=3, c1='#0B5A66', c2='#04252F', c3='#2FA89A'):
    bpy.ops.mesh.primitive_plane_add(size=1); o=bpy.context.object; o.name='mer'; m=o.modifiers.new('o','OCEAN'); m.geometry_mode='GENERATE'; m.repeat_x=9; m.repeat_y=9; m.resolution=11; m.spatial_size=26; m.wave_scale=creux; m.choppiness=1.15; m.wind_velocity=5.5; m.wave_scale_min=.02; m.random_seed=graine; m.time=2.4; o.location=(-26*4.5,-26*1.6,0)
    for p in o.data.polygons: p.use_smooth=True
    k=Mat('mer'); pos=k.n('NewGeometry').outputs['Position']; x=k.n('SeparateXYZ',Vector=pos); z=x.outputs[2]; xy=k.n('CombineXYZ',X=x.outputs[0],Y=x.outputs[1]).outputs[0]
    fin1=k.bruit(5.5,6.,.6,.3,vec=pos); fin2=k.bruit(1.6,4.,.55,.2,vec=pos); d=None
    for (px,py,r) in piliers:
        q=k.math('SUBTRACT',k.n('VectorMath',{'operation':'DISTANCE'},i0=xy,i1=(px,py,0)).outputs['Value'],r); d=q if d is None else k.math('MINIMUM',d,q)
    br=k.math('MULTIPLY',k.math('SUBTRACT',fin1,.5),.55); e=k.math('ADD',d,br); ecume=k.math('MULTIPLY',k.entre(e,.34,.06),.95); an=k.math('ABSOLUTE',k.math('SUBTRACT',k.math('ADD',e,k.math('MULTIPLY',fin2,.35)),.92)); ecume=k.math('MAXIMUM',ecume,k.math('MULTIPLY',k.entre(an,.085,.0),.42))
    crete=k.math('MULTIPLY',k.entre(z,.16,.30),k.entre(fin1,.52,.70)); ecume=k.math('MAXIMUM',ecume,k.math('MULTIPLY',crete,.55)); base=k.mel(k.entre(z,-.18,.24),c2,c1); base=k.mel(k.math('MULTIPLY',k.entre(z,.04,.30),.55),base,c3); base=k.mel(k.entre(d,1.4,.1,0.,.55),base,c3)
    c=k.mel(ecume,base,'#FFF4E6'); n=k.bosse(k.math('ADD',fin1,k.math('MULTIPLY',fin2,.6)),.20,.05); b=k.bsdf(Base_Color=c,Roughness=k.math('MULTIPLY_ADD',ecume,.55,.045),IOR=1.33,Specular_IOR_Level=.62,Coat_Weight=.35,Coat_Roughness=.02,Subsurface_Weight=.12,Subsurface_Radius=(.2,.8,.7),Subsurface_Scale=.4,Normal=n); o.data.materials.append(k.fin(b)); return o

def nuage(pos, ech, graine, mat, etire=(1.35,.9,1.15), n=46):  # un nuage rond, à fond plat, comme sculpté
    rg=np.random.default_rng(graine); C=[];
    for i in range(n): a=rg.uniform(-1,1); h=(1-a*a)**.7; C.append((a*1.25,rg.uniform(-.35,.35)*h,rg.uniform(0,.80)*h*rg.uniform(.3,1.),rg.uniform(.16,.40)*(.50+.70*h)))
    C=np.array(C); mi=np.array([-1.9,-1.1,-.55]); ma=np.array([1.9,1.1,1.35]); p=.045; ax=[np.arange(mi[i],ma[i],p) for i in range(3)]; G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).astype(np.float32); d=np.full(G.shape[:3],9.,np.float32)
    for c in C: q=np.linalg.norm(G-c[:3],axis=-1)-c[3]; h=np.clip(.5+.5*(d-q)/.05,0,1); d=d*(1-h)+q*h-.05*h*(1-h)
    ph=rg.uniform(0,6.28,(12,3)); b=0
    for i in range(12): f=3.2+i*1.15; b=b+np.sin(G[...,0]*f+ph[i,0])*np.sin(G[...,1]*f*1.1+ph[i,1])*np.sin(G[...,2]*f*.95+ph[i,2])/(1+i*.35)
    d=d-.040*b; d=np.maximum(d,-(G[...,2]+.16)+.05*np.sin(G[...,0]*5+ph[0,0])); V,F,_,_=measure.marching_cubes(d,0,spacing=(p,)*3); return maille('nuage',V+mi,F[:,::-1],mat,pos=pos,ech=tuple(ech*e for e in etire),rot=(0,0,rg.uniform(-.3,.3)))
def mat_nuage(c='#FFE4D6', ombre='#A878B8', bord='#FFB46A'):
    m=Mat('nuage'); n=m.n('NewGeometry').outputs['Normal']; z=m.n('SeparateXYZ',Vector=n).outputs[2]; f=m.n('LayerWeight',Blend=.3).outputs[1]; b=m.bsdf(Base_Color=c,Roughness=1.,Subsurface_Weight=.6,Subsurface_Radius=(1.,.7,.6),Subsurface_Scale=2.5,Emission_Color=m.mel(m.math('POWER',f,2.),m.mel(m.entre(z,-.6,.8),ombre,'#E8B4C4'),bord),Emission_Strength=.42); return m.fin(b)

def brume(m, coul, force, d0, d1, c='#E99A86'):  # plus c'est loin, plus la couleur du ciel gagne
    p=m.n('NewGeometry').outputs['Position']; y=m.n('SeparateXYZ',Vector=p).outputs[1]; k=m.entre(y,d0,d1,0.,force,False); b=m.bsdf(Base_Color=coul,Roughness=.9); e=m.n('Emission',Color=c,Strength=.85); return m.n('MixShader',i0=k,i1=b,i2=e)
def colline(nom, y, x0, x1, bosses, coul, vert, voile, graine=0, prof=26., c='#E8A08E', nx=260, ny=60):  # bosses : (x, hauteur, largeur)
    rg=np.random.default_rng(graine); X,Y=np.meshgrid(np.linspace(x0,x1,nx),np.linspace(0,1,ny)); H=sum(h*np.exp(-((X-bx)/w)**2) for bx,h,w in bosses); ph=rg.uniform(0,6.28,(14,2)); R_=sum(np.abs(np.sin(X*(.05+.045*i)+ph[i,0]+Y*(1.5+i)))*(1./(1+i*.45)) for i in range(14)); R_=(R_-R_.mean())/R_.std(); Z=H*np.sin(np.clip(Y*1.05,0,1)*np.pi*.5)**.85*(1+.055*R_)+R_*.22*(H/ (H.max()+1e-6)); V=np.stack([X,y+Y*prof,Z-.35],-1).reshape(-1,3); i=np.arange(nx*ny).reshape(ny,nx); F=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)
    m=Mat(nom); p=m.n('NewGeometry').outputs['Position']; g=m.bruit(.16,8.,.62,.4,vec=p); g2=m.bruit(.7,5.,.6,vec=p); nz=m.n('SeparateXYZ',Vector=m.n('NewGeometry').outputs['Normal']).outputs[2]; k=m.mel(m.math('MULTIPLY',m.entre(g,.42,.62),m.entre(nz,.25,.7)),coul,vert); k=m.mel(m.math('MULTIPLY',m.entre(g2,.5,.7),.35),k,'#8A6A50'); o=maille(nom,V,F,m.fin(brume(m,k,voile[0],voile[1],voile[2],c))); return o,(lambda x:sum(h*math.exp(-((x-bx)/w)**2) for bx,h,w in bosses))

def ville(y, x0, x1, n, haut, voile, graine=1, c='#EFA184'):  # façades du Vieux-Port, toits de tuile, fenêtres allumées
    rg=np.random.default_rng(graine); tons=['#F3D9B1','#EBC08E','#E8A987','#F6E6CB','#DDA27A','#F0CBA6']; mt=[]
    for i,t in enumerate(tons):
        m=Mat('facade%d'%i); p=m.n('NewGeometry').outputs['Position']; b=m.n('TexBrick',{'offset':0.},Vector=m.n('Mapping',Vector=m.n('CombineXYZ',X=m.n('SeparateXYZ',Vector=p).outputs[0],Y=m.n('SeparateXYZ',Vector=p).outputs[2]).outputs[0]),Scale=1.); [m.met(b,k,v) for k,v in dict(Mortar_Size=.17,Mortar_Smooth=.0,Brick_Width=.62,Row_Height=.78,Bias=0.).items()]; fen=m.math('SUBTRACT',1.,b.outputs[1]); al=m.n('TexWhiteNoise',{'noise_dimensions':'3D'},Vector=m.n('VectorMath',{'operation':'SNAP'},i0=p,i1=(.62,50.,.78))).outputs[0]; k=m.mel(m.math('MULTIPLY',fen,.0),t,t)
        em=m.n('Emission',Color='#FFC978',Strength=3.2); s=brume(m,t,voile[0],voile[1],voile[2],c); q=m.n('MixShader',i0=m.math('MULTIPLY',fen,m.math('GREATER_THAN',al,.72)),i1=s,i2=em); mt.append(m.fin(q))
    tu=Mat('tuiles'); tu=tu.fin(brume(tu,'#B4532E',voile[0],voile[1],voile[2],c)); x=x0
    while x<x1:
        l=rg.uniform(1.5,3.0); h=rg.uniform(.65,1.25)*haut(x); 
        if h>.7 and haut(x+l/2)>0: objet('maison',boite(l*.97,3.,h,.03,1),mt[rg.integers(len(mt))],pos=(x+l/2,y+rg.uniform(-.8,.8),-.3)); V=np.array([(-l/2-.08,-1.7,0),(l/2+.08,-1.7,0),(l/2+.08,1.7,0),(-l/2-.08,1.7,0),(-l/2-.08,0,.62),(l/2+.08,0,.62)]); maille('toit',V,np.array([(0,1,5,4),(2,3,4,5)]),tu,lisse=False,pos=(x+l/2,y,h-.3))
        x+=l
def bonne_mere(pos, ech, voile, c='#E8A08E'):  # la basilique et sa statue dorée
    g=vide('bonne_mere',pos,(0,0,math.radians(-52)),ech); a=Mat('rayures'); z=a.n('SeparateXYZ',Vector=a.coord()).outputs[2]; k=a.math('GREATER_THAN',a.math('FRACT',a.math('MULTIPLY',z,2.3)),.55); a=a.fin(brume(a,a.mel(k,'#F8E9D0','#D0A586'),voile[0],voile[1],voile[2],c)); o=Mat('dore'); o=o.fin(o.bsdf(Base_Color='#FFC54A',Metallic=1.,Roughness=.25,Emission_Color='#FFB23A',Emission_Strength=2.2))
    objet('nef',boite(2.2,6.,2.6,.05,2),a,g,(0,2.4,0)); objet('tour',boite(1.7,1.7,4.6,.05,2),a,g,(0,-1.,0)); objet('clocher',boite(1.25,1.25,1.5,.04,2),a,g,(0,-1.,4.6)); V,F=tour([(.0001,1.25),(.35,1.1),(.62,.75),(.72,.3),(.72,0)],32); maille('dome',V,F,a,parent=g,pos=(0,3.4,2.6),ech=1.35); maille('base',*tour([(.50,0),(.42,.5),(.30,.75),(.0001,.75)],24),a,parent=g,pos=(0,-1.,6.1),ech=1.15)
    maille('statue',*tour(arrondir([(.27,0),(.20,.6),(.15,1.05),(.19,1.35),(.10,1.5),(.13,1.66),(.0001,1.80)],.05,4),20),o,parent=g,pos=(0,-1.,6.9),ech=1.55); w=Mat('fort'); q=w.coord(); f=w.bruit(1.6,5.,.6,vec=q); w=w.fin(brume(w,w.mel(w.entre(f,.35,.7),'#E8CBA0','#C79C74'),voile[0],voile[1],voile[2],c))
    objet('mur',boite(5.6,8.2,1.1,.1,2),w,g,(0,1.2,-1.0))
    # le fort sous la basilique : des murs en pente qui plongent dans la colline
    for (l0,p0,z0,l1,p1,z1) in ((6.6,9.4,-.9,8.0,11.0,-3.0),(8.6,11.6,-2.9,9.8,12.8,-6.)):
        V=[(sx*a/2,sy*b/2+1.2,z) for a,b,z in ((l0,p0,z0),(l1,p1,z1)) for sx,sy in ((-1,-1),(1,-1),(1,1),(-1,1))]; F=[(3,2,1,0)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)]; o=maille('fort',np.array(V),np.array(F),w,lisse=False,parent=g); modif(o,'BEVEL',width=.12,segments=2)
    return g
def gabian(pos, ech, bat, cap_):
    m=Mat('gabian'); m=m.fin(m.bsdf(Base_Color='#FFF8EE',Roughness=.6,Emission_Color='#FFD9C0',Emission_Strength=.25)); g=vide('gabian',pos,(0,0,cap_),ech); V,F=tour([(math.sin(a)*.10*(1.15-.3*math.cos(a))+.0001,-math.cos(a)*.36) for a in np.linspace(0,math.pi,16)],16); maille('corps',V[:,[2,0,1]],F,m,parent=g)
    for s in (1,-1):
        n=14; t=np.linspace(0,1,n); y=s*(.05+1.05*t); zz=np.sin(t*1.9)*.34*bat-t**2*.12*bat; av=.13-.10*t+.10*np.sin(t*3.0); la=.24*(1-t**2.2)+.015; V=np.concatenate([np.stack([av,y,zz],-1),np.stack([av-la,y,zz-.01],-1)]); F=np.array([(i,i+1,i+1+n,i+n) for i in range(n-1)]); maille('aile',V,F,m,parent=g)
    return g
