from outils import *; import decor as D, matieres as M, sys
s = neuf(); B = D.matieres(); w = s.world.node_tree; w.nodes['Background'].inputs[0].default_value = hexa('#7E93BE'); w.nodes['Background'].inputs[1].default_value = .6
for i,(k,n,c) in enumerate(D.MODES): D.colonne(B,k,n,(i-2)*2.75,0,.75,lampe=70)
sol = Mat('sol'); V,F = tour([(0.001,0),(14,0)],48); maille('sol',V,F,sol.fin(sol.bsdf(Base_Color='#1C4A55',Roughness=.12)))
aire((-7,-8,8),(0,0,2),4,1800,'#FFE3BE'); aire((8,5,4),(0,0,2),3,2200,'#FF9C52'); aire((6,-8,3),(0,0,2),5,350,'#9FC4FF')

camera((-3.6,-15,3.1),(-4.1,0,2.35),150); rendre(ICI+'sorties/col_a.png',900,1000,44,expo=.0)
camera((3.4,-15,3.1),(4.1,0,2.35),150); rendre(ICI+'sorties/col_b.png',900,1000,44,expo=.0)
