# Le paquet des jeux : la roue du folklore, la machine à pouvoirs, la machine des tirages
from sortie import *; from outils import *; import jeux3d as J, perso, matieres as M
import sortie as S
def sans_coq(pos=(0,0,0),rot=0.,ech=1.,parent=None,**k): return vide('coq_or',pos,(0,0,rot),ech,parent)   # la statue est ajoutée par le jeu
perso.poser=sans_coq; J.perso.poser=sans_coq
J.fut,J.perles,J.tour,J.arrondir,J.boite=S.fut,S.perles,S.tour,S.arrondir,S.boite
_cadre=J.cadre
def cadre(nom,l,h,r,ep,mat,parent,pos,plat=1.,n=8): return _cadre(nom,l,h,r,ep*(1.5 if nom=='neon' else 1.),mat,parent,pos,plat,6)
J.cadre=cadre
STAT={'ombre','nom','o','t'}  # les textes : lettres en relief
def texte_leger(): 
    for o in bpy.data.objects:
        if o.type=='FONT': o.data.resolution_u=3; o.data.bevel_resolution=1
def dos_en_moins(l):
    for x in l: k=x['N'][x['F']][:,:,1].min(1)<.9; x['F'],x['mi']=x['F'][k],x['mi'][k]
    return [x for x in l if len(x['F'])]
def main(f):
    P=Paquet(); info={}
    # ---------- la roue
    neuf(); B=D.matieres(); B.vernis=B.bois2; g=vide('jeu'); top=J.scene_roue(B,g); texte_leger(); bpy.context.view_layer.update(); tourne=[o for o in bpy.data.objects if o.name=='tourne'][0]; dans=set(o.name for o in tourne.children_recursive); aig=[o for o in bpy.data.objects if o.name=='aiguille'][0]; dansa=set(o.name for o in aig.children_recursive); centre=[o for o in bpy.data.objects if o.name=='centre'][0]
    a=recolter(g); fixe=[x for x in a if x['nom'] not in dans and x['nom'] not in dansa and base(x['nom']) not in('neon','ampoules')]; dos_en_moins([x for x in fixe if base(x['nom']) in('ombre','nom')]); tout=fondre([x for x in a if base(x['nom']) not in('neon','ampoules')]); occ=(tout['V'],tout['F'])
    ranger(P,'ro_fixe',fixe,occ,portee=1.1); nu(P,'ro_neon',[x for x in a if base(x['nom'])=='neon']); nu(P,'ro_ampoules',recolter(g,lambda n:n=='ampoules',centre))
    c=recolter(centre); tc=fondre([x for x in c if base(x['nom']) not in('neon','ampoules')]); ranger(P,'ro_fond',[x for x in c if x['nom'] in dans and base(x['nom']) in('fond','bague_int','grains')],(tc['V'],tc['F']),portee=.4)
    ai=recolter(aig); ranger(P,'ro_aiguille',ai,portee=.3,teintes={'rubis':('#C00A1A',.2,0.,1.,4)}); info['roue']=dict(zc=3.62,R=2.,top=round(float(top),4),aig=[round(float(v),4) for v in (aig.matrix_world.translation-g.matrix_world.translation)])
    # ---------- les deux machines
    for nom,fab in (('ma',J.machine_pouvoirs),('mb',J.machine_tirages)):
        neuf(); B=D.matieres(); g=vide('jeu'); h=fab(B,g); texte_leger(); bpy.context.view_layer.update(); bras=[o for o in bpy.data.objects if o.name=='bras'][0]; db=set(o.name for o in bras.children_recursive); a=recolter(g); hors={'ruban','vitre','ampoules','amp','amp2','fl','t','o','creux'}
        fixe=[x for x in a if base(x['nom']) not in hors and x['nom'] not in db]; tt=fondre([x for x in a if base(x['nom']) not in {'vitre','ruban','amp','amp2'}]); occ=(tt['V'],tt['F']); teint={'nuit':('#1B30A0',.40,0.,.35,4),'boule':('#C00A1A',.25,0.,1.,4),'fleche':('#C00A1A',.3,0.,1.,4)}
        ranger(P,nom+'_fixe',fixe,occ,portee=.9,teintes=teint); ranger(P,nom+'_creux',[x for x in a if base(x['nom'])=='creux'],portee=.5)
        nu(P,nom+'_amp1',[x for x in a if base(x['nom'])=='amp']); nu(P,nom+'_amp2',[x for x in a if base(x['nom'])=='amp2']); ranger(P,nom+'_bras',recolter(bras),portee=.25,teintes=teint); ranger(P,nom+'_fleches',[x for x in a if base(x['nom'])=='fl'],portee=.2,teintes=teint)
        info[nom]=dict(h=round(float(h),4),bras=[round(float(v),4) for v in bras.matrix_world.translation],inc=round(float(bras.rotation_euler.x),4))
    return P.ecrire(f,info=info)
if __name__=='__main__': main(ICI+'jeu/jeux.bin')
