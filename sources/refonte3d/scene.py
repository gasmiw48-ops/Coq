from outils import *; import decor as D, matieres as M, nature as N, perso, sys, json
def monter(mode='tel', serre=1.):
    s=neuf(); B=D.matieres(); tel=mode=='tel'; k=[m[0] for m in D.MODES]; nom={m[0]:m[1] for m in D.MODES}
    # (clé, x, y, hauteur, rotation, échelle)
    if tel: pl=[('partie',0,-1.7,.62,0,1.),('folklore',2.08,.9,2.35,-.20,.96),('libre',-2.08,.9,2.35,.20,.96),('profils',1.68,4.2,6.05,-.12,.92),('reglages',-1.68,4.2,6.05,.12,.92)]
    else: pl=[('partie',0,-2.7,.75,0,1.),('folklore',4.45,-.6,1.0,-.26,1.),('libre',-4.45,-.6,1.0,.26,1.),('profils',2.75,3.4,2.55,-.15,.95),('reglages',-2.75,3.4,2.55,.15,.95)]
    cols={}
    for (c,x,y,z,r,e) in pl: cols[c]=D.colonne(B,c,nom[c],x,y,z,r,e,lampe=85 if c=='partie' else 60,pomme=c!='partie',bas=-1.4)
    f=cols['partie']; xc,yc=pl[0][1],pl[0][2]; perso.poser((xc-.02,yc+.02,f['haut']),math.radians(-52),2.0 if tel else 2.05,serre=serre,lacet=.62)
    sun=(.004,1.,.044) if tel else (.006,1.,.060); N.ciel(sun); N.disque_soleil(sun,rayon=22 if tel else 26)
    N.mer([(x,y,.46*e) for (_,x,y,z,r,e) in pl])
    v=(.72,60.,190.); _,h=N.colline('fond',150.,-190,190,[(-120,24,40),(-62,16,20),(70,14,18),(100,21,30),(150,28,44)],'#C9A68C','#6E7F56',(.90,60.,190.),4,30.)
    _,h=N.colline('garde',92.,-120,120,[(-32.6,14.6,12.5),(-58,8,14),(40,7.,8),(66,12.,14),(95,10,20)],'#D9B896','#5E7A4A',(.62,40.,170.),7,24.)
    xb=-12.6 if tel else -33.6; 
    if tel: _,h=N.colline('garde2',78.,-60,60,[(-13.6,10.4,5.0),(-30,8,9),(18.5,6.4,4.6),(34,9,11)],'#E6BC8E','#5B7A46',(.62,40.,170.),9,18.)
    N.bonne_mere((xb,(78+17 if tel else 92+22),h(xb)-.35),.66 if tel else 1.1,(.50,40.,170.)); N.ville(74. if tel else 86.,-60,62,60,lambda x:(2.3+1.1*math.sin(x*.21+1)+.6*math.sin(x*.53)) if abs(x)>(7.5 if tel else 19) else 0,(.80,40.,170.))
    mn=N.mat_nuage(); 
    for p,e,g in (((-21,120,21.5),5.2,1),((17,130,25.5),6.,2),((-7,140,34),6.2,3),((24,120,14.5),4.2,4),((-27,140,13.),4.2,5),((14,150,41),5.,8),((-24,150,45),5.6,7),((3,160,20.),3.0,9)) if tel else (((-70,130,30),13.,1),((62,130,34),14.,2),((-22,150,45),13.,3),((98,140,18),9.,4),((-110,140,17),10.,5),((22,160,27),9.,6)): N.nuage(p,e,g,mn)
    for p,e,b,c in (((-1.9,30,14.2),1.15,1.,.4),((3.9,36,16.6),1.05,-.5,.7),((.6,44,19.4),1.0,.8,.2)) if tel else (((-7,30,11.5),1.2,1.,.4),((9.5,36,13.),1.1,-.5,.7),((3,44,15.4),1.0,.8,.2)): N.gabian(p,e,b,c)
    # lumières : le soleil derrière, une grande lumière douce devant, comme sur un plateau de cinéma
    soleil((sun[0]+.01,1.,.075),1.5,'#FF9A30',3.); aire((-7.5,-13,10.5),(0,0,4.),4.5,2500,'#FFE6CC'); aire((8.5,-12,6.5),(0,0,3.5),5.,650,'#BFD0FF'); aire((-6.5,3.5,8.5),(xc,yc,5.2 if tel else 5.4),2.2,2500,'#FF8A34'); aire((6.0,3.0,9.0),(xc,yc,5.2 if tel else 5.4),2.0,2900,'#FFA04A'); aire((0,-20,.8),(0,-1,3.),6.,140,'#FFC9A0')
    co=bpy.data.collections.new('sans_mer'); co.objects.link(bpy.data.objects['mer']); co.collection_objects[0].light_linking.link_state='EXCLUDE'
    for o in bpy.data.objects:
        if o.type=='LIGHT' and o.data.type=='AREA': o.light_linking.receiver_collection=co
    if tel: camera((0,-25.6,4.75),(0,-1.7,4.02),67.2,23.8,1.5)
    else: camera((0,-21.5,4.3),(0,-1.7,3.22),67.2,19.4,1.5)
    return cols
if __name__=='__main__':
    import os; mode=sys.argv[1]; q=float(sys.argv[2]); ech=int(sys.argv[3]); f=sys.argv[4]; monter(mode); l,h=(1179,2556) if mode=='tel' else (1920,1080); b=os.environ.get('CADRE')
    if b: r=bpy.context.scene.render; r.use_border=True; r.use_crop_to_border=True; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=[float(x) for x in b.split(',')]
    rendre(ICI+'sorties/%s.png'%f,round(l*q),round(h*q),ech,expo=float(sys.argv[5]) if len(sys.argv)>5 else 0.)
