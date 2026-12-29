# LA TABLE VUE D'EN HAUT, en réaliste : python3 tables.py calanque|chateau|ile [échelle] [échantillons]
from base import *
I=D+'img/'; L,HA=393,852; X=lambda x:(x-L/2)/100.; Y=lambda y:(HA/2-y)/100.
def cam_haut(ang=17.,H_=15.): c=bpy.data.cameras.new('cam'); c.sensor_fit='VERTICAL'; c.sensor_height=36; c.lens=36*H_/(HA/100.); d=H_*math.tan(math.radians(ang)); c.shift_y=d/(HA/100.); o=bpy.data.objects.new('cam',c); o.location=(0,-d,H_); lier(o); bpy.context.scene.camera=o
def timg(m,f,nc=False,vec=None): x=m.n('TexImage',{'image':bpy.data.images.load(f,check_existing=True),'extension':'EXTEND'},Vector=vec if vec is not None else m.coord('UV')); x.image.colorspace_settings.name='Non-Color' if nc else 'sRGB'; return x
MC={}
def mat_carte(f,masque=None,or_='#FFC868',rug=.42):
    if (f,masque) in MC: return MC[(f,masque)]
    m=Mat('carte'); x=timg(m,I+f+'.png'); c=x.outputs[0]; k=timg(m,I+masque+'.png',True).outputs[0] if masque else 0.; g=m.bruit(420.,2.,.5,vec=m.coord('UV')); b=m.bsdf(Base_Color=m.mel(k,c,or_) if masque else c,Metallic=k,Roughness=m.math('SUBTRACT',rug,m.math('MULTIPLY',k,.20)) if masque else rug,Specular_IOR_Level=.4,Coat_Weight=.10,Coat_Roughness=.25,Normal=m.bosse(m.math('ADD',m.math('MULTIPLY',g,.25),m.math('MULTIPLY',k,.9)) if masque else g,.12,.004)); r=m.fin(m.n('MixShader',i0=m.math('GREATER_THAN',x.outputs[1],.5),i1=m.n('BsdfTransparent'),i2=b)); MC[(f,masque)]=r; return r
def carte(f,x,y,w,rz=0.,z=0.,ep=.030,masque=None,or_='#FFC868',penche=(0,0)):
    from neo_formes import plaque_ronde
    h=w*1.4; g=vide('carte',(x,y,z),(penche[0],penche[1],rz)); S=plaque_ronde(w,h,w*.076,ep)
    if 'tranche' not in MC: m=Mat('tranche'); MC['tranche']=m.fin(m.bsdf(Base_Color='#EDE6D8',Roughness=.7))
    maille('tranche',S.V,S.F,MC['tranche'],parent=g,lisse=False); maille('face',[(-w/2,-h/2,ep+.0007),(w/2,-h/2,ep+.0007),(w/2,h/2,ep+.0007),(-w/2,h/2,ep+.0007)],[(0,1,2,3)],mat_carte(f,masque,or_),uv=[(0,0),(1,0),(1,1),(0,1)],parent=g,lisse=False); return g
def jeu(st,z=0.,or_='#FFC868'):
    dos=dict(f='vd_'+st,masque='vd_m',or_=or_); r=np.random.default_rng(5); q=lambda a=.035:r.uniform(-a,a); 
    for i in range(4): carte(x=X(158+60*i),y=Y(173),w=.50,rz=q(),z=z+.004,**dos)
    for i in range(4): carte(x=X(62),y=Y(376+60*i),w=.50,rz=PI/2+q(),z=z+.004,**dos); carte(x=X(331),y=Y(376+60*i),w=.50,rz=-PI/2+q(),z=z+.004,**dos)
    for i in range(12): carte(x=X(150)+q(.010),y=Y(428)+q(.010),w=.76,rz=q(.022),z=z+i*.0305,**dos)
    carte('vf_8k',X(236),Y(431),.76,.18,z+.002); carte('vf_3t',X(247),Y(424),.76,-.22,z+.034); carte('vf_%s_Rc'%st,X(243),Y(428),.76,-.06,z+.066)
    for i,f in enumerate(('vf_5p','vf_Ac',None,None)): carte(x=X(65.5+87.4*i),y=Y(669),w=.75,rz=q(.022),z=z+.004,**(dict(f=f) if f else dos))
def plan(z,mat,x0=0,y0=0,x1=L,y1=HA,nom='plan'): u=lambda x,y:(x/L,1-y/HA); return maille(nom,[(X(x0),Y(y1),z),(X(x1),Y(y1),z),(X(x1),Y(y0),z),(X(x0),Y(y0),z)],[(0,1,2,3)],mat,uv=[u(x0,y1),u(x1,y1),u(x1,y0),u(x0,y0)],lisse=False)
def calanque(ech,spp):
    neuf(); cam_haut(); ciel_hdr('table_mountain_2_puresky',-60.,.75,plafond=6.); soleil((-.42,.34,1.),3.6,'#FFF0D8',13.).visible_glossy=False
    # le fond : sable blond ridé, vu à travers une eau qui le déforme
    T=ph.texture('aerial_beach_01','2k'); m=Mat('fond'); p=m.n('NewGeometry').outputs['Position']; n1=m.n('TexNoise',Vector=p,Scale=1.1,Detail=3.,Roughness=.5,Distortion=.6); dv=m.n('VectorMath',{'operation':'MULTIPLY_ADD'},i0=n1.outputs[1],i1=(.34,.34,0),i2=p).outputs[0]; v=m.n('Mapping',Vector=dv,Scale=(.17,.17,.17)).outputs[0]
    c=m.n('TexImage',{'image':bpy.data.images.load(T['Diffuse'],check_existing=True)},Vector=v).outputs[0]; h=m.n('TexImage',{'image':bpy.data.images.load(T['Displacement'],check_existing=True)},Vector=v); h.image.colorspace_settings.name='Non-Color'; c=m.mel(1.,m.n('HueSaturation',Color=c,Saturation=.7).outputs[0],(3.4,3.32,3.12,1.),'MULTIPLY')
    prof=m.bruit(.23,3.,.5,.5,vec=p); y=m.n('SeparateXYZ',Vector=p); d=m.math('ADD',m.entre(prof,.35,.68),m.math('MULTIPLY',y.outputs[1],.045)); eau=m.rampe(d,(.0,'#CDF3FA'),(.35,'#7BD8F0'),(.7,'#28A8E2'),(1.,'#0E72B6')); c=m.mel(1.,c,eau,'MULTIPLY')
    # les reflets du soleil au fond
    def caust(e,g): w=m.n('TexNoise',Vector=p,Scale=e*.8,Detail=2.,Distortion=.3).outputs[1]; q=m.n('VectorMath',{'operation':'MULTIPLY_ADD'},i0=w,i1=(.55/e*1.6,)*3,i2=p).outputs[0]; q=m.n('VectorMath',{'operation':'ADD'},i0=q,i1=(g*7.1,g*3.3,0)).outputs[0]; vo=m.n('TexVoronoi',{'feature':'DISTANCE_TO_EDGE','voronoi_dimensions':'2D'},Vector=q,Scale=e).outputs[0]; return m.math('POWER',m.math('SUBTRACT',1.,m.entre(vo,.0,.17,doux=False)),3.2)
    k=m.math('ADD',m.math('MULTIPLY',caust(1.55,1),.85),m.math('MULTIPLY',caust(2.7,2),.45)); k=m.math('MULTIPLY',k,m.entre(m.bruit(.5,2.,.5,vec=p),.30,.62,.35,1.)); c=m.mel(m.math('MINIMUM',m.math('MULTIPLY',k,.75),1.),c,m.mel(.62,eau,'#FFFFFF')); mt=m.fin(m.bsdf(Base_Color=c,Roughness=.9,Specular_IOR_Level=.1,Emission_Color=c,Emission_Strength=m.math('MULTIPLY',k,.55),Normal=m.bosse(h.outputs[0],.5,.06))); mt['sansbrume']=1; plan(-.74,mt,-160,-160,L+160,HA+160,'fond')
    B=prendre('boulder_01')[0]; teinter(B,(2.7,2.5,2.2),.55); N=prendre('namaqualand_boulder_05')[0]; teinter(N,(2.0,1.95,1.8),.5); C=prendre('rock_07')[0]; teinter(C,(1.7,1.65,1.5),.6)
    for o,x,y_,z,r,e in ((B,8,58,-.98,.4,.92),(N,382,78,-.86,1.7,1.10),(B,392,800,-1.04,2.6,1.05),(N,2,820,-.90,.3,1.0),(C,66,20,-.76,1.,2.0),(C,322,26,-.78,2.4,2.6),(C,190,842,-.80,.7,2.4),(C,330,846,-.78,2.,1.8),(N,196,-16,-.94,2.2,1.2)): mettre(o,(X(x),Y(y_),z),(0,0,r),e)
    # la surface de l'eau : presque invisible, des éclats
    m=Mat('surface'); p=m.n('NewGeometry').outputs['Position']; f1=m.bruit(1.5,4.,.55,.8,vec=p); f2=m.bruit(5.5,3.,.6,.5,vec=p); nn=m.bosse(m.math('ADD',f1,m.math('MULTIPLY',f2,.22)),.55,.30); fr=m.n('Fresnel',IOR=1.33,Normal=nn).outputs[0]; ao=m.n('AmbientOcclusion',{'samples':8},Distance=.22).outputs['AO']; e_=m.math('MULTIPLY',m.entre(m.math('ADD',m.math('SUBTRACT',1.,ao),m.math('MULTIPLY',m.math('SUBTRACT',f2,.5),.7)),.26,.52),m.entre(m.bruit(14.,4.,.7,vec=p),.36,.58)); s1=m.n('MixShader',i0=fr,i1=m.n('BsdfTransparent',Color='#F2FFFD'),i2=m.n('BsdfGlossy',Color='#FFFFFF',Roughness=.03,Normal=nn)); mt=m.fin(m.n('MixShader',i0=m.math('MULTIPLY',e_,.85),i1=s1,i2=m.n('BsdfDiffuse',Color='#F8FCFF'))); o=plan(-.40,mt,-160,-160,L+160,HA+160,'surface'); o.visible_shadow=False
    # la table de verre et ses tracés dépolis
    from shapely.geometry import Point; m=Mat('verre3'); lp=m.n('LightPath'); nz=m.n('SeparateXYZ',Vector=m.n('NewGeometry').outputs['Normal']).outputs[2]; t=m.n('BsdfTransparent',Color='#EAF8F6'); g=m.n('MixShader',i0=m.math('MULTIPLY',m.n('Fresnel',IOR=1.5).outputs[0],.35),i1=t,i2=m.n('BsdfGlossy',Color='#FFFFFF',Roughness=.02)); bo=m.n('MixShader',i0=.55,i1=t,i2=m.n('Emission',Color='#C9FFF4',Strength=.85)); g=m.n('MixShader',i0=m.math('GREATER_THAN',m.math('ABSOLUTE',nz),.9),i1=bo,i2=g); mt=m.fin(m.n('MixShader',i0=m.math('MAXIMUM',lp.outputs['Is Shadow Ray'],lp.outputs['Is Diffuse Ray']),i1=g,i2=t)); 
    from neo_formes import rr1
    B_=rr1(3.79,6.44,.16,12); nb=len(B_); N_=nrm(np.roll(B_,-1,0)-np.roll(B_,1,0)); N_=np.stack([N_[:,1],-N_[:,0]],-1); pr=[(-.016,-.088),(0.,-.072),(0.,-.018),(-.016,-.002)]; V=np.concatenate([np.c_[B_+N_*d,np.full(nb,z)] for d,z in pr]+[[[0,0,-.088],[0,0,-.002]]]); F=grille(4,nb)[:,::-1]; F=np.vstack([F[:,[0,1,2]],F[:,[0,2,3]],[(4*nb,(j+1)%nb,j) for j in range(nb)],[(4*nb+1,3*nb+j,3*nb+(j+1)%nb) for j in range(nb)]]); maille('verre',V+[X(196.5),Y(425),0],F,mt,lisse=False)
    m=Mat('depoli'); k=timg(m,I+'trace_calanque.png',True).outputs[0]; mt=m.fin(m.n('MixShader',i0=m.math('MULTIPLY',k,.92),i1=m.n('BsdfTransparent'),i2=m.bsdf(Base_Color='#FFFFFF',Roughness=.8,Emission_Color='#FFFFFF',Emission_Strength=.12))); o=plan(.0012,mt,nom='trace'); o.visible_shadow=False
    jeu('calanque',.002,'#E9F3F7'); sortir('t_calanque',ech,spp,.25,'AgX - Medium High Contrast',rebonds=(8,3,4,8))
def chateau(ech,spp):
    neuf(); cam_haut(); ciel_hdr('qwantani_moonrise_puresky',-140.,.05); 
    def extra(m,c):
        k=timg(m,I+'trace_chateau.png',True,vec=m.coord('UV')).outputs[0]; g=m.bruit(26.,4.,.7,vec=m.n('NewGeometry').outputs['Position']); k=m.math('MULTIPLY',k,m.entre(g,.28,.50,.35,1.)); return m.mel(k,c,'#FFC56A'),dict(Emission_Color='#FFA63A',Emission_Strength=m.math('MULTIPLY',k,2.1),Metallic=m.math('MULTIPLY',k,.8))
    o=sol_scan('grey_cartago_03',(L/100.,HA/100.),(1.55,3.36),(0,0,0),.0,(1.25,1.22,1.25),.45,mouille=.55,extra=extra)
    for x0,y0,x1,y1 in ((-120,-60,0,HA+60),(L,-60,L+120,HA+60)): pass
    Q=prendre('brass_candleholders'); G=[o for o in Q if '_03' in o.name][0]; M_=[o for o in Q if '_02' in o.name][0]; P_=[o for o in Q if '_01' in o.name][0]
    for o,x,y,r,e in ((G,34,58,.4,1.7),(M_,362,52,1.1,2.1),(P_,374,232,0,1.9),(P_,20,612,0,1.6),(M_,372,778,2.2,1.9),(P_,16,776,.5,2.0)):
        bougies(mettre(o,(X(x),Y(y),0),(0,0,r),e),{G:7.,M_:11.}.get(o,20.),1.35)
    C=prendre('Lantern_01'); 
    # la lune par une fenêtre à croisillons
    l=bpy.data.lights.new('lune','SPOT'); l.energy=15000; l.color=hexa('#8DB2FF',False); l.spot_size=math.radians(34); l.shadow_soft_size=.16; q=bpy.data.objects.new('lune',l); q.location=(7.5,7.5,11.); q.rotation_euler=(Vector((.25,.1,0))-Vector(q.location)).to_track_quat('-Z','Y').to_euler(); lier(q)
    m=Mat('noir'); mt=m.fin(m.bsdf(Base_Color='#000000',Roughness=1.)); u=(Vector((.25,.1,0))-Vector(q.location)).normalized(); c0=Vector(q.location)+u*5.; B=u.to_track_quat('-Z','Y').to_matrix(); f=vide('fenetre',tuple(c0),B.to_euler())
    for i in range(3): a=-.62+i*.62; [setattr(objet('b',boite(.05,2.8,.05,.01,2),mt,f,(a,0,0)),'visible_camera',False)]; [setattr(objet('b',boite(2.6,.05,.05,.01,2),mt,f,(0,-.85+i*.85,0)),'visible_camera',False)]
    for dx,dy,l_,h_ in ((-2.6,0,2.7,8),(2.6,0,2.7,8),(0,-2.95,8,3.),(0,2.95,8,3.)): objet('c',boite(l_,h_,.05,.01,2),mt,f,(dx,dy,0)).visible_camera=False
    aire((-1.5,-2.0,7.),(0,0,0),3.,34,'#CFD8FF'); etincelles(26,(-1.7,1.7),(-3.6,3.9),(.5,2.2),(.005,.014),'#FFC46A',10.)
    jeu('chateau',.0,'#FFC868'); sortir('t_chateau',ech,spp,.60,'AgX - Medium High Contrast',clamp=5.)
def ile(ech,spp):
    neuf(); cam_haut(); ciel_hdr('industrial_sunset_02_puresky',-75.,.8,teinte=(1.25,.88,.70)); soleil((-1.,.32,.62),4.4,'#FFC08A',2.6)
    sol_scan('coast_sand_02',(7.,11.),(1.6,2.5),(0,0,-.10),.16,(1.75,1.45,1.12),.95,sub=620)
    # une carte des calanques dépliée sur le sable
    nx,ny=300,520; Xg,Yg=np.meshgrid(np.linspace(-1.90,1.90,nx),np.linspace(-3.24,3.24,ny)); P=np.stack([Xg,Yg,0*Xg],-1).reshape(-1,3); bx,by=1.90-np.abs(P[:,0]),3.24-np.abs(P[:,1]); q=lambda v,n,T:np.abs(((v/T*n)%2)-1)*2-1; z=.050+.014*q(P[:,0]+1.90,4,3.80)*np.minimum(1,1)+.012*q(P[:,1]+3.24,6,6.48)+.016*(br(P,1.6,3,3)-.5); co=np.exp(-(np.hypot(bx,by)/.24)**2); z=z+co*np.where(P[:,0]*P[:,1]>0,.13,.08); z=z+.05*np.exp(-(by/.10)**2)*(br(P,1.1,8)-.35); P[:,2]=z
    m=Mat('map'); mt=m.fin(m.bsdf(Base_Color=m.mel(m.math('MULTIPLY',timg(m,I+'trace_ile.png',True,vec=m.n('Mapping',Vector=m.n('NewGeometry').outputs['Position'],Location=(.5,.5,0),Scale=(100./L,100./HA,1.)).outputs[0]).outputs[0],m.entre(m.bruit(14.,6.,.75,vec=m.n('NewGeometry').outputs['Position']),.32,.46,.25,.95)),timg(m,I+'map.png').outputs[0],'#C2331B'),Roughness=.82,Specular_IOR_Level=.25,Normal=m.bosse(timg(m,I+'map_h.png',True).outputs[0],.55,.05))); o=maille('map',P,grille(ny,nx,False)[:,::-1],mt,uv=np.stack([Xg/3.80+.5,Yg/6.48+.5],-1).reshape(-1,2),pos=(X(196.5),Y(425),0)); modif(o,'SOLIDIFY',thickness=.006,offset=-1.)
    W=prendre('fern_02'); C=prendre('calathea_orbifolia_01'); A=prendre('anthurium_botany_01'); [teinter(o,(1.35,1.4,1.0),1.1) for o in W+C+A]
    for o,x,y_,r,e in ((A[0],-14,40,.2,1.75),(W[1],372,18,2.4,2.0),(C[0],404,96,1.2,1.9),(W[2],-6,842,.6,2.0),(A[1],396,838,3.6,1.9),(C[1],24,-16,2.,1.9),(W[0],330,862,5.,2.0),(C[2],398,770,.4,1.4)): mettre(o,(X(x),Y(y_),-.12),(0,0,r),e)
    J=prendre('binoculars'); [mettre(o,(X(60),Y(34),.0),(0,0,.5),5.2) for o in J]; S=prendre('lambis_shell'); [mettre(o,(X(300),Y(806),.02),(0,0,2.2),5.) for o in S]
    dl=np.array([-1.,.32,.62]); dl/=np.linalg.norm(dl)  # l'ombre des feuilles, hors champ
    for (tx,ty),h_,r_,e_,mo in (((-1.35,2.75),3.6,.3,1.9,'*leaves_d'),((1.55,.95),3.8,2.0,1.7,'*leaves_c'),((-1.5,-1.55),3.4,4.1,1.5,'*leaves_c'),((1.3,-3.6),3.2,1.1,1.6,'*leaves_a')):
        for o in prendre('pachira_aquatica_01',mo): q=mettre(o,tuple(np.array([tx,ty,0.])+dl*h_/dl[2]-np.array([0,0,.6*e_])),(.5,.3,r_),e_); q.visible_camera=False; q.visible_glossy=False
    jeu('ile',.075,'#F3E3C0'); sortir('t_ile',ech,spp,.15,'AgX - Medium High Contrast')
if __name__=='__main__': globals()[sys.argv[1]](float(sys.argv[2]) if len(sys.argv)>2 else 1.,int(sys.argv[3]) if len(sys.argv)>3 else 16)
