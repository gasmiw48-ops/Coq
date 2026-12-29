# LA CALANQUE : le coq sur un rocher face à la mer, fin de journée
from base import *
AZ=float(os.environ.get('AZ','62'))
def scene(ech=1.,spp=24,nom='menu1',ciel='table_mountain_2_puresky'):
    neuf(); el=ciel_hdr(ciel,AZ,1.0); 
    mer_vraie(-5.,.40,36.,9,7.,'#0B7F86','#064A66',.05,bosse=.20,ecume_d=.75)
    F=prendre('coastal_cliff_02','*LOD3')[0]; teinter(F,(3.0,2.85,2.6),.55)
    for p,r,e in (((-17.5,70,-3.),1.30,(1.6,1.6,2.5)),((-27,128,-4.),1.05,(2.0,2.0,3.9)),((27,132,-4.),-1.25,(1.9,1.9,3.0)),((52,235,-5.),-.75,(2.8,2.8,4.6)),((-62,250,-6.),.55,(2.8,2.8,5.2))): mettre(F,p,(0,0,r),e)
    P=prendre('pine_tree_01','pine_tree_01_[abc]_LOD2'); [teinter(o,(1.05,1.12,.80),1.05) for o in P]; g=np.random.default_rng(4)
    for i in range(16): y=g.uniform(48,96); mettre(P[i%3],(-17.5-.24*(y-70)-3.5+g.uniform(-2,2),y,19.5+g.uniform(-1.5,.5)),(0,0,g.uniform(0,6)),g.uniform(.30,.48))
    O=prendre('island_tree_01','island_tree_01_LOD1')[0]; teinter(O,(1.15,1.15,.9),.95); mettre(O,(-2.55,3.6,-.95),(0,-.10,2.2),1.05)
    B=prendre('boulder_01')[0]; teinter(B,(3.3,3.1,2.8),.5); mettre(B,(.10,.55,-.98),(0,0,.5),(1.75,1.55,1.60)); mettre(B,(-1.7,2.7,-1.15),(0,0,2.1),(2.3,1.9,1.5)); mettre(B,(2.35,4.6,-.98),(0,0,4.0),(1.8,1.6,1.3)); mettre(B,(1.35,-1.25,-1.06),(0,0,3.2),(1.2,1.1,1.05))
    le_coq((.10,.40,.33),-2.62,1.05,lacet=.42); aire((-2.4,-3.6,2.6),(.1,.4,1.),1.6,95,'#FFE9D2'); aire((2.6,-2.6,1.2),(.1,.4,.9),1.6,26,'#BFD8FF')
    cam((0,-2.95,1.28),(.0,.4,1.02),54.,3.35,3.2); voiler('#D9DDE6',60.,520.,.72,.85); sortir(nom,ech,spp,float(os.environ.get('EXPO','.75')))
if __name__=='__main__': scene(float(sys.argv[1]) if len(sys.argv)>1 else 1.,int(sys.argv[2]) if len(sys.argv)>2 else 24,*(sys.argv[3:5]))
