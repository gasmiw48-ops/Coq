# LE CHÂTEAU, LA NUIT : cour de pierre mouillée, lanternes, lune
from base import *
def fenetre(x,y,z,l=.42,h=1.1,f=9.,rz=0.): m=Mat('fen'); g=m.bruit(2.2,2.,.5,vec=m.coord()); mt=m.fin(m.n('Emission',Color='#FFA646',Strength=m.math('MULTIPLY',m.entre(g,.2,.7,.5,1.2),f))); B=rr0_(l,h); o=maille('fenetre',np.c_[B[:,0],0*B[:,0],B[:,1]],[(0,i,i+1) for i in range(1,len(B)-1)],mt,pos=(x,y,z),rot=(0,0,rz)); return o
def rr0_(l,h): a=np.linspace(0,PI,14); return np.vstack([[(-l/2,-h/2),(l/2,-h/2)],np.stack([l/2*np.cos(a),h/2-l*.2+l*.9*np.sin(a)],-1)])
def scene(ech=1.,spp=24,nom='menu2'):
    neuf(); ciel_hdr('qwantani_moonrise_puresky',-9.,float(os.environ.get('CIEL','.10')))
    N=lambda n:prendre('modular_fort_01','modular_fort_01_'+n)[0]
    for n in ('tower_round','wall_thin_gate_01','wall_thick_straight_01','wall_thin_straight_02','wall_walkway_straight_01','wall_thin_straight_01'): teinter(N(n),(1.25,1.2,1.15),.8)
    mettre(N('wall_thin_gate_01'),(1.1,24,0),(0,0,math.pi/2)); mettre(N('wall_thin_straight_02'),(-9.9,24,0),(0,0,math.pi/2)); mettre(N('tower_round'),(11.5,31,0),(0,0,.4),1.18); mettre(N('tower_round'),(-5.2,43,0),(0,0,1.2),(1.05,1.05,2.0)); mettre(N('tower_round'),(5.6,58,0),(0,0,2.2),(.8,.8,2.7)); mettre(N('wall_thick_straight_01'),(-7.2,12.,0),(0,0,0)); mettre(N('wall_thick_straight_01'),(8.6,13.0,0),(0,0,math.pi))
    for x,y,z in ((-6.4,34.4,16.),(-3.6,34.6,19.5),(-5.1,34.3,22.4),(5.0,51.2,24.),(6.6,51.4,28.),(3.9,51.6,30.5),(10.6,21.4,9.)): fenetre(x,y,z,.55,1.5,16.)
    sol_scan('cobblestone_floor_08',(40,60),(13,19.5),(0,18,0),.05,(.75,.78,.85),.6,mouille=1.,sub=800)
    S=boite(1.02,.92,.40,.05,5); m=Mat('pierre2'); T=ph.texture('large_sandstone_blocks_01','2k'); v=m.n('Mapping',Vector=m.coord('Object'),Scale=(.8,.8,.8)).outputs[0]; bx=m.n('TexImage',{'image':bpy.data.images.load(T['Diffuse'],check_existing=True),'projection':'BOX','projection_blend':.2},Vector=v).outputs[0]; nm=m.n('TexImage',{'image':bpy.data.images.load(T['Displacement'],check_existing=True),'projection':'BOX','projection_blend':.2},Vector=v).outputs[0]; mt=m.fin(m.bsdf(Base_Color=m.mel(1.,bx,(1.1,1.05,1.,1.),'MULTIPLY'),Roughness=.75,Normal=m.bosse(nm,.7,.03))); objet('socle',S,mt,pos=(.05,.45,0),rot=(0,0,.35))
    le_coq((.05,.42,.40),-2.62,1.0,lacet=.42)
    L=prendre('wooden_lantern_01')[0]; Q=prendre('brass_candleholders')
    for p,r,e in (((-.56,-.10,0),.4,.78),((-1.05,3.4,0),1.,1.1),((1.35,5.2,0),1.6,1.1)): groupe('wooden_lantern_01',p=p,rz=r,e=e); flamme((p[0],p[1],p[2]+.12*e),.085*e,.016*e,14.); point((p[0],p[1],p[2]+.24*e),(13 if p[1]<1 else 60)*e,'#FF9238',.04)
    B=[o for o in Q if o.name.startswith('brass_candleholder_03')][0]; bougies(mettre(B,(.66,1.02,0),(0,0,.5),1.05),2.6,1.25)
    aire((1.1,29.,2.4),(1.0,14,.6),3.0,5200,'#FF8A34'); aire((-2.0,-3.4,2.8),(.1,.4,1.),1.5,62,'#FFE0C0'); aire((2.6,3.9,3.6),(.05,.4,1.),1.0,240,'#8FB4FF')
    for x in (-5.1,6.3): feu((x,17.,3.1),.9,1.5,12.,int(x)+9); point((x*.95,16.6,3.4),420,'#FF8A34',.15)
    etincelles(46,(-.75,.75),(-.5,3.2),(.15,2.4),(.0022,.0062)); 
    cam((0,-2.95,.86),(.0,.4,1.13),54.,3.35,2.4); voiler('#1C2B52',8.,85.,.60,.42); sortir(nom,ech,spp,float(os.environ.get('EXPO','.7')),clamp=5.)
if __name__=='__main__': scene(float(sys.argv[1]) if len(sys.argv)>1 else 1.,int(sys.argv[2]) if len(sys.argv)>2 else 24,*(sys.argv[3:4]))
