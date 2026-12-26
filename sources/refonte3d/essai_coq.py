from outils import *; import perso, matieres as M, sys
quoi = sys.argv[1:] or ['a','b']; s = neuf(); perso.poser(rot=math.radians(-58)); w = s.world.node_tree; w.nodes['Background'].inputs[0].default_value = hexa('#8FA6C8'); w.nodes['Background'].inputs[1].default_value = .55
sol = Mat('sol'); V,F = tour([(0.001,0),(3,0)],48); maille('sol',V,F,sol.fin(sol.bsdf(Base_Color='#C9B79A',Roughness=.6)))
aire((-2.2,-2.6,3.0),(0,0,.6),1.4,190,'#FFE3BE'); aire((2.6,1.8,1.6),(0,0,.7),1.0,230,'#FF9C52'); aire((2.5,-2.5,1.2),(0,0,.6),2.0,45,'#9FC4FF')
vues = {'a':((0,-4.4,1.05),(-.02,0,.66),118,700,800),'b':((0,-3.6,1.25),(.10,-.1,.98),250,700,620),'c':((-4.0,-1.8,1.1),(-.05,0,.66),112,700,800),'d':((3.8,-1.4,1.2),(0,0,.7),112,700,800)}
for q in quoi: p,v,f,l,h = vues[q]; camera(p,v,f); rendre(ICI+'sorties/coq_%s.png'%q,l,h,36,expo=.1)
