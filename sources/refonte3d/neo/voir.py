import sys; sys.path.insert(0,'/home/claude/refonte3d/neo'); from formes import *; import habits as H
import outils; outils.VUE='Khronos PBR Neutral'; neuf(); quoi=sys.argv[1:] or ['wass']; 
H.style('jouet'); A=dict(wass=('chaine','sacoche'),jazil=('bob',),momo=('lunettes',),samy=('casquette',),hamza=('bandeau','lunettes','miroir'))
for i,q in enumerate(quoi): H.monter(coq(q,acc=A[q],humeur='sur',bras='hanches'),p=((i-(len(quoi)-1)/2)*1.35,0,0),rz=.32)
H.fond('#59C6F2'); camera((0,-7.2,1.75),(0,0,.86),85 if len(quoi)>1 else 100); n=len(quoi); rendre('/home/claude/refonte3d/neo/rendus/coq.png',int((420*n if n>1 else 480)),570,14,0.,look='None',bruit=.04)
