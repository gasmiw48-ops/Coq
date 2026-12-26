# Les autres écrans : roue, machine à pouvoirs, tirages, table des scores
from outils import *; import decor as D, matieres as M, nature as N, jeux3d as J, perso, sys, os
def nature(sun, rayon, piliers, bx=-33.6, tel=True, creux=.32):
    N.ciel(sun); N.disque_soleil(sun,rayon=rayon); m=N.mer(piliers,creux=creux)
    if tel:
        N.colline('fond',150.,-190,190,[(-120,24,40),(-62,16,20),(70,14,18),(100,21,30),(150,28,44)],'#C9A68C','#6E7F56',(.90,60.,190.),4,30.); _,h=N.colline('garde2',78.,-60,60,[(-13.6,10.4,5.0),(-30,8,9),(18.5,6.4,4.6),(34,9,11)],'#E6BC8E','#5B7A46',(.62,40.,170.),9,18.); N.colline('socle',75.,-36,14,[(-10.1,9.6,7.0)],'#E6BC8E','#5B7A46',(.62,40.,170.),21,14.); N.bonne_mere((-12.6,95,h(-12.6)-.35),.66,(.50,40.,170.)); N.ville(74.,-60,62,60,lambda x:(2.3+1.1*math.sin(x*.21+1)+.6*math.sin(x*.53)) if abs(x)>7.5 else 0,(.80,40.,170.))
        nu=((-21,120,21.5),5.2,1),((17,130,25.5),6.,2),((-7,140,34),6.2,3),((24,120,14.5),4.2,4),((-27,140,13.),4.2,5),((14,150,41),5.,8),((-24,150,45),5.6,7)
    else:
        N.colline('fond',150.,-190,190,[(-120,24,40),(-62,16,20),(70,14,18),(100,21,30),(150,28,44)],'#C9A68C','#6E7F56',(.90,60.,190.),4,30.); _,h=N.colline('garde',92.,-120,120,[(bx+1.,14.6,12.5),(bx-24.4,8,14),(40,7.,8),(66,12.,14),(95,10,20)],'#D9B896','#5E7A4A',(.62,40.,170.),7,24.); N.bonne_mere((bx,114,h(bx)-.35),1.1,(.50,40.,170.)); N.ville(86.,-60,62,60,lambda x:(2.3+1.1*math.sin(x*.21+1)+.6*math.sin(x*.53)) if abs(x)>19 else 0,(.80,40.,170.))
        nu=((-70,130,30),13.,1),((62,130,34),14.,2),((-22,150,45),13.,3),((98,140,18),9.,4),((-110,140,17),10.,5),((22,160,27),9.,6)
    mn=N.mat_nuage(); [N.nuage(p,e,g,mn) for p,e,g in nu]; return m
def lumieres(sun, c, r, k=1.):  # c : centre du sujet, r : sa taille
    x,y,z=c; soleil((sun[0]+.01,1.,.075),1.5,'#FF9A30',3.)
    for p,t,w,q in (((x-1.6*r,y-2.4*r,z+1.4*r),1.0*r,46.,'#FFE6CC'),((x+1.8*r,y-2.2*r,z+.5*r),1.0*r,12.,'#BFD0FF'),((x-1.35*r,y+1.1*r,z+.9*r),.45*r,46.,'#FF8A34'),((x+1.25*r,y+1.0*r,z+1.0*r),.42*r,54.,'#FFA04A'),((x,y-3.6*r,z-.7*r),1.2*r,3.5,'#FFC9A0')): aire(p,c,t,w*r*r*k,q)
    co=bpy.data.collections.new('sans_mer'); co.objects.link(bpy.data.objects['mer']); [co.objects.link(o) for o in bpy.data.objects if o.name.startswith('vitre')]
    for q in co.collection_objects: q.light_linking.link_state='EXCLUDE'
    for o in bpy.data.objects:
        if o.type=='LIGHT' and o.data.type=='AREA' and o.parent is None: o.light_linking.receiver_collection=co
def monter(mode):
    neuf(); B=D.matieres(); g=vide('jeu')
    if mode=='roue':
        g.location=(0,0,2.2); h=J.scene_roue(B,g); perso.poser((-.05,-.02,2.2+h+.01),math.radians(-52),1.42,lacet=.62); sun=(.0,1.,.062); nature(sun,24,[(0,0,1.45)]); lumieres(sun,(0,0,6.),4.6); camera((0,-24.8,6.6),(0,0,5.72),67.2,24.6,2.0)
    elif mode=='machine':
        g.location=(0,0,2.4); h=J.machine_pouvoirs(B,g); perso.poser((-.03,.05,2.4+h-.02),math.radians(-52),.95,serre=.8,lacet=.5,tout=M.dore()); sun=(.0,1.,.060); nature(sun,24,[(0,0,1.95)]); lumieres(sun,(0,0,4.6),4.); camera((0,-19.6,5.6),(0,0,4.62),67.2,18.8,1.8)
    elif mode=='tirages':
        g.location=(0,0,2.2); h=J.machine_tirages(B,g); perso.poser((-.03,.05,2.2+h-.02),math.radians(-52),.85,serre=.8,lacet=.5,tout=M.dore()); sun=(.0,1.,.066); nature(sun,24,[(0,0,1.9)]); lumieres(sun,(0,0,4.8),4.2); camera((0,-20.2,5.8),(0,0,4.86),67.2,19.4,1.8)
    elif mode=='table':
        jo=[('Momo',0,'#FF3BD1','mort dans 100','64 %','▶️'),('Jazil',12,'#3BD8FF','mort dans 88','25 %','📱'),('Hamza',27,'#FFD23F','mort dans 73','6 %',None),('Samy',62,'#2DF5C3','mort dans 38','5 %','🃏')]; pi=[]
        for i,(n,s,c,a,b,ro) in enumerate(jo): x=(i-1.5)*2.98; y=.10*x*x*.5-.4; z=.62; q=J.colonne_score(B,n,s,c,x,y,z,-x*.030,premier=i==0,info=a,pct=b,role=ro); pi.append((x,y,.48)); i==0 and perso.poser((x-.02,y,q['haut']),math.radians(-50),1.42,lacet=.62)
        sun=(.10,1.,.070); nature(sun,24,pi,-43.,tel=False); lumieres(sun,(0,-.5,3.4),5.2,.85); c=camera((0,-18.0,4.95),(0,-.4,4.2),67.2,17.2,2.0); c.data.shift_x=-.095*16/9
if __name__=='__main__':
    mode=sys.argv[1]; q=float(sys.argv[2]); ech=int(sys.argv[3]); f=sys.argv[4]; monter(mode); l,h=(1920,1080) if mode=='table' else (1179,2556); b=os.environ.get('CADRE')
    if b: r=bpy.context.scene.render; r.use_border=True; r.use_crop_to_border=True; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=[float(x) for x in b.split(',')]
    rendre(ICI+'sorties/%s.png'%f,round(l*q),round(h*q),ech,expo=float(sys.argv[5]) if len(sys.argv)>5 else .3)
