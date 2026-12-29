# L'ÎLE SAUVAGE : campement au bord de l'eau, feu, jungle, ciel orange
from base import *
def scene(ech=1.,spp=24,nom='menu3'):
    neuf(); ciel_hdr(os.environ.get('CIEL','industrial_sunset_02_puresky'),float(os.environ.get('AZ','6')),1.0,teinte=(1.18,.80,.62),degrade=((0.,'#FFC46A'),(.05,'#FF9A4E'),(.13,'#F0697A'),(.26,'#A2508E'),(.45,'#4C437F'),(1.,'#23305F')))
    def eau_(k,p): return k.mel(k.entre(k.n('SeparateXYZ',Vector=p).outputs[1],8.,70.),'#1F6E6E','#0F3A55')
    mer_vraie(4.,.22,40.,9,6.,'#1F6E6E','#0F3A55',.05,bosse=.16,peu=eau_,z=-.36,ecume_d=.9)
    sol_scan('coast_sand_02',(34,18),(9,4.8),(0,1.6,0),.06,(1.75,1.45,1.12),.95,sub=520).rotation_euler=(-.052,0,0)
    monts('mont1',(-46,150,-6),(52,34,44),1,'#16381A','#3F7030','#5C5A40'); monts('mont2',(64,215,-8),(62,40,66),5,'#16381A','#3F7030','#5C5A40'); monts('mont3',(6,330,-10),(90,40,58),8); monts('ilot',(22,95,-4),(15,9,15),12,'#1A4420','#4A7E34','#5C5A40')
    J=prendre('island_tree_01','island_tree_01_LOD1')[0]; U=prendre('searsia_burchellii','*_LOD2'); C=prendre('calathea_orbifolia_01'); A=prendre('anthurium_botany_01'); W=prendre('fern_02'); 
    for o in C+A+W+U+[J]+prendre('pachira_aquatica_01')+prendre('potted_plant_02'): teinter(o,(1.25,1.3,.95),1.1)
    mettre(J,(-3.0,6.2,-.3),(0,0,.6),1.25); mettre(U[0],(3.2,7.0,-.4),(0,0,1.),1.05); mettre(U[1],(-3.9,9.5,-.5),(0,0,2.),1.3)
    groupe('pachira_aquatica_01','*_c',(-1.22,1.05,-.30),.4,1.35); groupe('pachira_aquatica_01','*_d',(1.72,2.6,-.35),2.2,1.25)
    for o,p,r,e in ((W[1],(-.66,-.95,.04),.2,1.05),(W[2],(.74,-1.05,.06),2.0,1.0),(C[0],(-.86,.55,.0),1.,1.25),(A[0],(1.12,1.45,-.05),2.6,1.2),(W[0],(-1.2,2.6,-.1),1.6,2.0),(W[1],(1.55,3.4,-.12),.5,2.0),(C[1],(-1.7,3.2,-.1),1.,2.4),(A[1],(-.95,1.7,-.03),.7,1.2)): mettre(o,p,(0,0,r),e)
    groupe('wooden_military_crate',p=(.03,.50,-.01),rz=.26,e=1.0) if 0 else [mettre(o,(.03,.50,.0),(0,0,.26),1.0) for o in prendre('wooden_military_crate','wooden_military_crate')]
    X=prendre('wooden_military_crate','*_lid')[0]; l=mettre(X,(.03-.22*math.sin(.26)*0,.50,.41),(0,0,.26),1.0); l.location=(.03-math.sin(.26)*.23,.50+math.cos(.26)*.23,.42)
    le_coq((.04,.47,.47),-2.62,.98,lacet=.42)
    P=prendre('stone_fire_pit')[0]; fx,fy=.86,2.05; mettre(P,(fx,fy,-.10),(0,0,.5),.62); D_=prendre('dry_branches_medium_01')
    for i in range(5): a=i*1.25; mettre(D_[i%len(D_)],(fx+.10*math.cos(a),fy+.10*math.sin(a),.06),(1.0,.0,a),.36)
    for i in range(4): feu((fx+(-.05,.06,.0,.02)[i],fy-.10+.07*i,.02),(.34,.30,.44,.30)[i],(.62,.50,.80,.95)[i],9.,i+1)
    point((fx,fy-.12,.40),70,'#FF7A24',.16); etincelles(30,(fx-.35,fx+.25),(1.5,2.4),(.5,2.1),(.0018,.005),'#FF9A3A',26.)
    aire((-2.2,-3.2,2.6),(.1,.4,1.),1.6,60,'#FFE2C8'); 
    cam((0,-2.95,1.12),(.0,.4,1.14),54.,3.35,2.6); voiler('#D98270',30.,700.,.70,.62); sortir(nom,ech,spp,float(os.environ.get('EXPO','.40')))
if __name__=='__main__': scene(float(sys.argv[1]) if len(sys.argv)>1 else 1.,int(sys.argv[2]) if len(sys.argv)>2 else 24,*(sys.argv[3:4]))
