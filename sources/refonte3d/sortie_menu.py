# Le paquet du menu : colonne, bocal, objets, lettres, coq
from sortie import *; import decor as _D;
_c=_D.cadre
def _cadre(nom,l,h,r,ep,mat,parent,pos,plat=1.,n=8): return _c(nom,l,h,r,ep*(1.5 if nom=='neon' else 1.),mat,parent,pos,plat,6)
_D.cadre=_cadre
from sortie import *; from outils import *; import coq_jeu
def lettres(P, B):  # chaque signe : contour d'or, face d'ivoire ; taille 1
    from fontTools.ttLib import TTFont
    F=TTFont(ICI+'polices/titre.ttf'); cm=F.getBestCmap(); hm=F['hmtx']; u=F['head'].unitsPerEm; signes="ABCDEFGHIJKLMNOPQRSTUVWXYZÀÂÄÇÉÈÊËÎÏÔÖÙÛÜŒÑ0123456789'’-.!?&+:"; av={}
    for i,s in enumerate(signes):
        if ord(s) not in cm: continue
        g=vide('g'); 
        for nom,pr,bi,m,y in (('ombre',.040,.052,B.or_,0.),('nom',.080,.022,B.ivoire,-.045)):
            cu=bpy.data.curves.new(nom,'FONT'); cu.body=s; cu.font=bpy.data.fonts.load(ICI+'polices/titre.ttf',check_existing=True); cu.size=1.; cu.align_x='LEFT'; cu.align_y='CENTER' if False else 'TOP_BASELINE'; cu.extrude=pr; cu.bevel_depth=bi; cu.bevel_resolution=1 if nom=='nom' else 0; cu.resolution_u=4; cu.offset=-bi*.5; cu.materials.append(m); o=bpy.data.objects.new(nom,cu); o.rotation_euler=(math.pi/2,0,0); o.location=(0,y,0); lier(o,g)
        l=recolter(g); bpy.data.objects.remove(g)
        if not l: continue
        for x in l: k=x['N'][x['F']][:,:,1].min(1)<.9; x['F'],x['mi']=x['F'][k],x['mi'][k]  # le dos des lettres ne se voit jamais
        av[s]=hm[cm[ord(s)]][0]/u; ranger(P,'g_'+s,l,portee=.12,ombre=.6); [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type=='FONT']
    b=F['OS/2']; return dict(av=av,cap=getattr(b,'sCapHeight',700)/u)
def main(f):
    neuf(); B=D.matieres(); P=Paquet(); t=dict(info={})
    g=D.colonne(B,'partie','X',0,0,0,0,1.,0,True,-8.2,False); bpy.context.view_layer.update(); HL=D.H+.045+.13+D.HV; tout=fondre(recolter(g,lambda n:n not in('nom','ombre','neon','verre','gelee','lampe','vase','anse','volute','etoile','billes') )); occ=(tout['V'],tout['F'])
    corps={'fut','chapiteau','bague','socle','moulure','filet','plaque','cadre','vis','collier','rivets'}
    l=[x for x in recolter(g) if base(x['nom']) in corps and not (base(x['nom'])=='socle' and x['V'][:,2].min()>1.)]; ranger(P,'col_corps',l,occ)
    ne=[x for x in recolter(g) if base(x['nom'])=='neon']; ne[0]['V'][:,1]-=.007; nu(P,'col_neon',ne); nu(P,'col_gelee',[x for x in recolter(g) if base(x['nom'])=='gelee']); nu(P,'col_verre',[x for x in recolter(g) if base(x['nom'])=='verre'])
    h=vide('pivot',(0,0,HL)); bpy.context.view_layer.update(); av=(tout['V']-np.array([0,0,HL]),tout['F']); ranger(P,'col_coiffe',recolter(g,lambda n:n in('bague_haut','couvercle','plateau','rivets2'),h),av); ranger(P,'col_pomme',recolter(g,lambda n:n in('col','pomme'),h),av,teintes={'email_partie':MAT['blanc']}); t['info'].update(HL=HL,HV=D.HV,RV=D.RV,L=D.L,P=D.P,H=D.H,ZB=D.H+.045)
    # les objets des bocaux, chacun à son échelle dans le bocal, posé sur le fond lumineux
    tn={'email_'+k:(c,.35,0.,1.,4) for k,_,c in D.MODES}; [tn.update({'quartier%d'%i:(c,.32,0.,1.,4)}) for i,c in enumerate(['#E8483A','#F5B841','#2B9F8A','#4F6FE0','#EE5C93','#8E5BD8','#F28A2E','#39B89F'])]
    q=vide('a'); D.coupe(B,q,'partie'); ranger(P,'coupe',recolter(q,lambda n:n!='volute'),portee=.5)
    q=vide('b'); r=D.roue(B,q,'folklore'); r.location=(0,0,0); tou={'quartier','rayon','moyeu','jante'}; a=recolter(q); v=fondre([x for x in a if base(x['nom'])!='ampoules']); ranger(P,'proue_tourne',[x for x in a if base(x['nom']) in tou],(v['V'],v['F']),teintes=tn,portee=.3); ranger(P,'proue_pied',[x for x in a if base(x['nom']) in('pied','base')],(v['V'],v['F']),portee=.4); am=[x for x in a if base(x['nom'])=='ampoules']; nu(P,'proue_ampoules',am)
    q=vide('c'); D.pions(B,q,'profils'); a=recolter(q); un=[]
    for n in('pion','tete','bague'): un.append([x for x in a if base(x['nom'])==n][0])
    # le premier pion, ramené au centre
    cx=np.array([-.36,-.06,.02]); e=1.45
    for x in un: x['V']=(x['V']-cx)/e
    ranger(P,'pion',un,portee=.25,teintes={'pion0':MAT['blanc']})
    q=vide('d'); r=D.rouages(B,q,'reglages'); r.location=(0,0,0); a=recolter(q); en=[x for x in a if base(x['nom'])=='eng']; ax=[x for x in a if base(x['nom'])=='axe']
    for i,x in enumerate(en): c=x['V'].mean(0); o=[o for o in bpy.data.objects if o.name==x['nom']][0]; phi=-o.rotation_euler.y; V=x['V']-np.array(o.location); ca,sa=math.cos(phi),math.sin(phi); R=np.array([[ca,0,sa],[0,1,0],[-sa,0,ca]]).T; x['V']=V@R.T; x['N']=x['N']@R.T; k=ax[i]; k['V']=k['V']-np.array(o.location); ranger(P,'eng%d'%i,[x],portee=.2); ranger(P,'axe%d'%i,[k],portee=.2); t['info']['eng%d'%i]=[round(float(y),5) for y in (o.location.x,o.location.z)]
    ranger(P,'eng_bati',[x for x in a if base(x['nom']) in('bati','base')],portee=.4)
    q=vide('e'); D.cartes(B,q,'libre'); a=recolter(q); ranger(P,'cartes_base',[x for x in a if base(x['nom'])=='base'],portee=.3)
    import nature as N
    q=vide('h'); N.gabian((0,0,0),1.,1.,0.); g2=[o for o in bpy.data.objects if o.name=='gabian'][0]; a=recolter(g2); tg={'gabian':('#FFF6EA',.6,0.,0.,0)}
    ranger(P,'gab_corps',[x for x in a if base(x['nom'])=='corps'],teintes=tg)
    ai=[x for x in a if base(x['nom'])=='aile'][0]; V=ai['V']; n=14; y=np.linspace(0,1,n); prof=np.interp(y,[0,.3,.6,1],[.26,.24,.16,.02]); av=.13-.16*y+.12*np.sin(y*3.); W=np.vstack([np.stack([av,y*1.1,0*y+.045*np.sin(y*np.pi)],-1),np.stack([av-prof*.45,y*1.1,.02+.055*np.sin(y*np.pi)],-1),np.stack([av-prof,y*1.1,0*y],-1)]); F=np.vstack([[(i+k*n,i+1+k*n,i+1+(k+1)*n,i+(k+1)*n) for i in range(n-1)] for k in (0,1)]); 
    from paquet import sommets; Ft=tri(F); Nw=sommets(W,Ft); s_=np.sign(Nw[:,2].mean()); w=dict(nom='aile',V=W,N=Nw*s_,F=Ft if s_>0 else Ft[:,::-1],uv=None,mat=['gabian'],mi=np.zeros(len(Ft),int)); c_=np.tile(srgb(lin('#FFF6EA')),(len(W),1)); c_[y.repeat(1).tolist() and np.tile(y>.86,3)]=.12; P.ajoute('gab_aile',W@VR.T,w['F'],w['N']@VR.T,col=np.hstack([c_,np.ones((len(W),1))]),mat=np.tile([.6,0,0,0],(len(W),1)))
    q=vide('i'); D.bernacles(q,B,0.,R=.465,n=70,graine=1); ranger(P,'coquillages',recolter(q),portee=.08)
    t['info'].update(lettres(P,B)); coq_jeu.ranger(P)
    t['info'].update(ciel_tel=[-21,21,0,31],ciel_pc=[-48,48,0,30])
    return P.ecrire(f,**t)
if __name__=='__main__': import sys; main(sys.argv[1] if len(sys.argv)>1 else ICI+'jeu/menu.bin')
