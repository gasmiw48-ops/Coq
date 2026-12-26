# Le paquet de la table des scores : une colonne à jauge, en morceaux
from sortie import *; from outils import *; import jeux3d as J, sortie as S
J.fut,J.perles,J.tour,J.arrondir,J.boite=S.fut,S.perles,S.tour,S.arrondir,S.boite
_cadre=J.cadre
def cadre(nom,l,h,r,ep,mat,parent,pos,plat=1.,n=8): return _cadre(nom,l,h,r,ep*(1.5 if nom=='neon' else 1.),mat,parent,pos,plat,6)
J.cadre=cadre
def main(f):
    neuf(); B=D.matieres(); P=Paquet(); g=J.colonne_score(B,'X',0,'#FFFFFF',0,0,8.,0,False,'','',100,1.,None); bpy.context.view_layer.update(); h,hv=2.30,1.62; S_=h+.045+.13; HL=S_+hv; tn={'email_X':MAT['blanc'],'cent':('#8E0710',.35,0.,1.,4)}
    a=recolter(g); b=lambda x:base(x['nom']); tt=fondre([x for x in a if b(x) not in {'verre','liquide','neon','bulles','lampe','nom','so','s','n50','n100','info','bernacles','moules'}]); occ=(tt['V'],tt['F'])
    dec=lambda dx,dz:((tt['V']-np.array([dx,0,dz])),tt['F'])
    def bouge(l,dx,dz):
        for x in l: x['V']=x['V']-np.array([dx,0,dz])
        return l
    ranger(P,'ts_fixe',[x for x in a if b(x) in {'fut','chapiteau','bague','bois','moulure','filet','plaque','cadre','cb','collier','rivets'}],occ,teintes=tn); ranger(P,'ts_barrette',[x for x in a if b(x)=='barrette'],occ,teintes=tn,portee=.12); nu(P,'ts_neon',[x for x in a if b(x)=='neon']); nu(P,'ts_verre',bouge([x for x in a if b(x)=='verre'],0,S_))
    ranger(P,'ts_regle',bouge([x for x in a if b(x) in{'regle','trait'}],0,S_),dec(0,S_),portee=.1)
    for v,lp in ((50,.46),(100,.60)): z=S_+.09+(hv-.14)*v/100; ranger(P,'ts_pl%d'%v,bouge([x for x in a if b(x) in{'pl%d'%v,'cp%d'%v}],0,z),dec(0,z),teintes=tn,portee=.2); 
    ranger(P,'ts_coiffe',bouge([x for x in a if b(x) in{'bague_haut','couvercle','plateau','rivets2'}],0,HL),dec(0,HL)); ranger(P,'ts_pomme',bouge([x for x in a if b(x) in{'col','pomme'}],0,HL),dec(0,HL),teintes=tn)
    return P.ecrire(f,info=dict(ciel_table=[-48,48,0,30],table=dict(h=h,hv=hv,S=S_,l=2.56,p=1.66,x50=.80+.27+.23,x100=.80+.27+.30)))
if __name__=='__main__': main(ICI+'jeu/table.bin')
