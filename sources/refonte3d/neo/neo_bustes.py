# portraits : python3 neo_bustes.py style taille échantillons [noms]
import sys; sys.path.insert(0,'/home/claude/refonte3d/neo'); from formes import *; import habits as H, outils
A=dict(wass=('chaine',),jazil=('bob',),momo=('lunettes','chaine'),samy=('casquette',),hamza=('bandeau','lunettes','miroir'),roi=('couronne',))
st,T,S=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); outils.VUE='Khronos PBR Neutral'
for q in (sys.argv[4].split(',') if len(sys.argv)>4 else A):
    neuf(); H.style(st); bpy.context.scene.render.film_transparent=True; H.monter(coq('wass' if q=='roi' else q,buste=True,acc=A[q],pas=.011),rz=.30 if q!='roi' else .22); H.eclaire(st)
    camera((0,-6.,1.50),(0.02,0,1.13),205)
    if st=='bd':
        import bd; bd.rendre_bd('/home/claude/refonte3d/neo/rendus/bd_%s.png'%q,T,T,vue=(0,1,-.06),ep=(9,4),halo=None); continue
    rendre('/home/claude/refonte3d/neo/rendus/%s_%s.png'%(st,q),T,T,S,0.,look='None',bruit=.04)
