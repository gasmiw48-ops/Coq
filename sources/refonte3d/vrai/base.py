# LES MAQUETTES RÉALISTES (29 décembre) : objets et matières scannés de Poly Haven (CC0), rendu Cycles
import sys,glob,fnmatch; sys.path[:0]=['/home/claude/refonte3d','/home/claude/refonte3d/neo','/home/claude/ph']
from outils import *; from fr_outils import *; import outils, ph
D='/home/claude/refonte3d/vrai/'; R=D+'rendus/'; LIB={}
def prendre(nom,motif='*',q='1k'):  # charge les formes d'un objet scanné, sans les poser
    k=(nom,motif,q)
    if k in LIB: return LIB[k]
    f=ph.modele(nom,q)
    with bpy.data.libraries.load(f,link=False) as (a,b): b.objects=[n for n in a.objects if fnmatch.fnmatch(n,motif)]
    LIB[k]=[o for o in b.objects if o and o.type=='MESH']; return LIB[k]
def mettre(o,p=(0,0,0),r=(0,0,0),e=1.,parent=None,nom=None):  # pose une copie (même maillage)
    c=o.copy(); c.animation_data_clear(); c.parent=None; c.matrix_world=Matrix.Identity(4); c.location=p; c.rotation_euler=r; c.scale=(e,)*3 if np.isscalar(e) else e; lier(c,parent); return c
def groupe(nom,motif='*',p=(0,0,0),rz=0.,e=1.,q='1k'):  # plusieurs morceaux qui gardent leur place
    g=vide(nom,p,(0,0,rz),e); O=prendre(nom,motif,q); c=np.mean([[o.location.x,o.location.y] for o in O[:1]],0)
    for o in O: k=o.copy(); k.parent=None; k.location=o.location-Vector((c[0],c[1],0)); lier(k,g)
    return g
def etude(m,f):  # applique f(arbre, nœud principal) une seule fois par matière
    if m is None or m.get('fait'): return
    m['fait']=1; t=m.node_tree; [f(t,n) for n in list(t.nodes) if n.type=='BSDF_PRINCIPLED']
def teinter(o,gain=(1.,1.,1.),sat=1.,rug=None,force=1.):  # éclaircit ou réchauffe la couleur scannée
    def f(t,n):
        i=n.inputs['Base Color']; 
        if i.is_linked:
            s=i.links[0].from_socket; h=t.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value=sat; t.links.new(s,h.inputs['Color']); m=t.nodes.new('ShaderNodeMix'); m.data_type='RGBA'; m.blend_type='MULTIPLY'; q=[x for x in m.inputs if x.type=='RGBA']; [x for x in m.inputs if x.type=='VALUE'][0].default_value=force; t.links.new(h.outputs[0],q[0]); q[1].default_value=(*gain,1.); t.links.new([x for x in m.outputs if x.type=='RGBA'][0],i)
        if rug is not None:
            r=n.inputs['Roughness']; [t.links.remove(l) for l in list(r.links)]; r.default_value=rug
    [etude(s.material,f) for s in o.material_slots]
def voiler(c,d0,d1,force=.9,emi=1.):  # la brume de l'air : plus c'est loin, plus c'est la couleur du ciel. À appeler en dernier.
    for m in bpy.data.materials:
        if not m.use_nodes or m.get('sansbrume') or m.users==0: continue
        t=m.node_tree; o=[n for n in t.nodes if n.type=='OUTPUT_MATERIAL' and n.inputs[0].is_linked]
        if not o: continue
        o=o[0]; s=o.inputs[0].links[0].from_socket; cd=t.nodes.new('ShaderNodeCameraData'); r=t.nodes.new('ShaderNodeMapRange'); r.interpolation_type='SMOOTHSTEP'; [setattr(r.inputs[i+1],'default_value',v) for i,v in enumerate((d0,d1,0.,force))]; t.links.new(cd.outputs['View Distance'],r.inputs[0]); lp=t.nodes.new('ShaderNodeLightPath'); mu=t.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; t.links.new(r.outputs[0],mu.inputs[0]); t.links.new(lp.outputs['Is Camera Ray'],mu.inputs[1]); e=t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=hexa(c); e.inputs[1].default_value=emi; x=t.nodes.new('ShaderNodeMixShader'); t.links.new(mu.outputs[0],x.inputs[0]); t.links.new(s,x.inputs[1]); t.links.new(e.outputs[0],x.inputs[2]); t.links.new(x.outputs[0],o.inputs[0])
def ciel_hdr(nom,az=0.,force=1.,q='4k',teinte=None,plafond=None,degrade=None):  # az : où tombe le soleil, en degrés, 0 = droit devant (+y), positif = à droite
    f=ph.hdri(nom,q); im=bpy.data.images.load(f,check_existing=True); w,h=im.size; a=np.empty(w*h*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(h,w,4)[...,:3].sum(-1); j,i=np.unravel_index(np.argmax(a),a.shape); u,v=(i+.5)/w,(j+.5)/h; el=(v-.5)*180; phi=(u-.5)*360  # u=.5 : -y dans Blender... mesuré ci-dessous
    s=bpy.context.scene.world; t=s.node_tree; t.nodes.clear(); o=t.nodes.new('ShaderNodeOutputWorld'); b=t.nodes.new('ShaderNodeBackground'); e=t.nodes.new('ShaderNodeTexEnvironment'); e.image=im; m=t.nodes.new('ShaderNodeMapping'); c=t.nodes.new('ShaderNodeTexCoord'); t.links.new(c.outputs['Generated'],m.inputs[0]); t.links.new(m.outputs[0],e.inputs[0]); t.links.new(e.outputs[0],b.inputs[0]); b.inputs[1].default_value=force
    if teinte: x=t.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; v=[i for i in x.inputs if i.type=='RGBA']; [i for i in x.inputs if i.type=='VALUE'][0].default_value=1.; t.links.new(e.outputs[0],v[0]); v[1].default_value=(*teinte,1.); t.links.new([i for i in x.outputs if i.type=='RGBA'][0],b.inputs[0])
    # Blender : u=.5 regarde +x ? direction = (cos, sin) avec phi=-(u-.5)*2pi depuis +x... atan2(y,-x)/(2pi)+.5
    ang=(u-.5)*2*math.pi; dx,dy=-math.cos(ang),math.sin(ang); sx,sy=math.sin(math.radians(az)),math.cos(math.radians(az)); rz=math.atan2(dy,dx)-math.atan2(sy,sx)+math.pi; m.inputs['Rotation'].default_value[2]=rz; t.links.new(b.outputs[0],o.inputs[0])
    if plafond: l=b.inputs[0].links[0].from_socket; x=t.nodes.new('ShaderNodeVectorMath'); x.operation='MINIMUM'; x.inputs[1].default_value=(plafond,)*3; t.links.new(l,x.inputs[0]); t.links.new(x.outputs[0],b.inputs[0])
    if degrade:  # ce que voit la caméra : les nuages du vrai ciel, avec les couleurs choisies (hauteur, couleur)
        l=b.inputs[0].links[0].from_socket; z=t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(c.outputs['Generated'],z.inputs[0]); r=t.nodes.new('ShaderNodeValToRGB'); e2=r.color_ramp
        while len(e2.elements)<len(degrade): e2.elements.new(.5)
        for q,(h_,k_) in zip(e2.elements,degrade): q.position=h_; q.color=hexa(k_)
        t.links.new(z.outputs[2],r.inputs[0]); bw=t.nodes.new('ShaderNodeRGBToBW'); t.links.new(l,bw.inputs[0]); mr=t.nodes.new('ShaderNodeMapRange'); [setattr(mr.inputs[i+1],'default_value',v) for i,v in enumerate((.12,1.5,.62,1.75))]; t.links.new(bw.outputs[0],mr.inputs[0]); mu=t.nodes.new('ShaderNodeVectorMath'); mu.operation='SCALE'; t.links.new(r.outputs[0],mu.inputs[0]); t.links.new(mr.outputs[0],mu.inputs['Scale']); lp=t.nodes.new('ShaderNodeLightPath'); mx_=t.nodes.new('ShaderNodeMix'); mx_.data_type='RGBA'; v=[i for i in mx_.inputs if i.type=='RGBA']; ou=t.nodes.new('ShaderNodeMath'); ou.operation='MAXIMUM'; t.links.new(lp.outputs['Is Camera Ray'],ou.inputs[0]); t.links.new(lp.outputs['Is Glossy Ray'],ou.inputs[1]); t.links.new(ou.outputs[0],[i for i in mx_.inputs if i.type=='VALUE'][0]); t.links.new(l,v[0]); t.links.new(mu.outputs[0],v[1]); t.links.new([i for i in mx_.outputs if i.type=='RGBA'][0],b.inputs[0])
    print('soleil du ciel : hauteur',round(el,1),'max',round(float(a.max()),1),flush=True); return el
def mer_vraie(y0=-6.,creux=.22,ech=30.,rep=9,vent=6.,c1='#0A6E78',c2='#04303F',rug=.045,graine=3,t=1.7,z=0.,bosse=.10,peu=None,ecume_d=0.):
    bpy.ops.mesh.primitive_plane_add(size=1); o=bpy.context.object; o.name='mer'; m=o.modifiers.new('o','OCEAN'); m.geometry_mode='GENERATE'; m.repeat_x=rep; m.repeat_y=rep; m.resolution=12; m.spatial_size=int(ech); m.wave_scale=creux; m.choppiness=1.; m.wind_velocity=vent; m.wave_scale_min=.01; m.random_seed=graine; m.time=t; o.location=(-ech*rep/2,y0,z)
    k=Mat('mer'); p=k.n('NewGeometry').outputs['Position']; f1=k.bruit(7.,5.,.6,.4,vec=p); f2=k.bruit(1.3,4.,.55,.3,vec=p); f3=k.bruit(22.,4.,.7,.6,vec=p); y=k.n('SeparateXYZ',Vector=p).outputs[1]
    c=k.mel(k.entre(k.math('ADD',y,k.math('MULTIPLY',f2,6.)),3.,30.),c1,c2) if peu is None else peu(k,p); c=k.mel(k.math('MULTIPLY',k.entre(f2,.42,.70),.35),c,m_(c1,1.55))
    ao=k.n('AmbientOcclusion',{'samples':8,'only_local':False},Distance=ecume_d).outputs['AO'] if ecume_d else None
    if ao is not None: e=k.math('SUBTRACT',1.,ao); e=k.math('MULTIPLY',k.entre(k.math('ADD',e,k.math('MULTIPLY',k.math('SUBTRACT',f1,.5),.55)),.20,.52),k.entre(f3,.34,.60)); c=k.mel(e,c,'#F6FBFF'); rg=k.math('MULTIPLY_ADD',e,.6,rug)
    else: rg=rug
    b=k.bsdf(Base_Color=c,Roughness=rg,IOR=1.33,Specular_IOR_Level=.5,Normal=k.bosse(k.math('ADD',f1,k.math('MULTIPLY',f2,.8)),bosse,.10)); o.data.materials.append(k.fin(b)); [setattr(q,'use_smooth',True) for q in o.data.polygons]; return o
def m_(c,g): q=hexa(c); return tuple(min(1.,x*g) for x in q[:3])+(1.,)
def cam(p,v,fov=36.,flou=None,ouv=2.8): return camera(p,v,36/(2*math.tan(math.radians(fov/2))),flou,ouv)
def sortir(nom,ech=2.,spp=48,expo=0.,look='AgX - Medium High Contrast',vue='AgX',bruit=.03,rebonds=(6,3,4,6),clamp=8.):
    outils.VUE=vue; s=bpy.context.scene; s.view_settings.gamma=1.; rendre(R+nom+'.png',int(393*ech),int(852*ech),spp,expo,look,bruit,rebonds,clamp)
def le_coq(p,rz,e,**k):  # le coq à vraies plumes
    import perso; return perso.poser(p,rz,e,**k)
def sol_scan(nom,taille,uv,p=(0,0,0),relief=.05,gain=(1,1,1),sat=1.,rug=None,q='2k',mouille=0.,sub=0,extra=None):  # un sol fait d'une matière scannée, relief réel si sub>0
    T=ph.texture(nom,q); m=Mat('sol_'+nom); v=m.n('Mapping',Vector=m.coord('UV'),Scale=(uv[0],uv[1],1.)).outputs[0]; im=lambda k,nc=True:(lambda x:(setattr(x.image.colorspace_settings,'name','Non-Color') if nc else None,x)[1])(m.n('TexImage',{'image':bpy.data.images.load(T[k],check_existing=True)},Vector=v)).outputs[0]
    c=im('Diffuse',False); h=m.n('HueSaturation',Color=c,Saturation=sat).outputs[0]; c=m.mel(1.,h,(*gain,1.),'MULTIPLY'); r=im('Rough') if 'Rough' in T else .6; d=im('Displacement')
    if mouille: fl=m.bruit(.55,4.,.6,.6,vec=m.n('NewGeometry').outputs['Position']); k=m.math('MULTIPLY',m.entre(m.math('SUBTRACT',fl,m.math('MULTIPLY',d,.35)),.18,.42),mouille); c=m.mel(m.math('MULTIPLY',k,.45),c,'#05060A'); r=m.math('ADD',m.math('MULTIPLY',r,m.math('SUBTRACT',1.,k)),m.math('MULTIPLY',k,.035))
    if rug is not None: r=m.math('MULTIPLY',r,rug)
    n=m.n('NormalMap',Color=im('nor_gl'),Strength=1. if not mouille else m.math('SUBTRACT',1.,m.math('MULTIPLY',k,.85))).outputs[0]; e={}
    if extra: c,e=extra(m,c)
    b=m.bsdf(Base_Color=c,Roughness=r,Normal=n,**e); mt=m.fin(b); w,l=taille
    if sub: X_,Y_=np.meshgrid(np.linspace(-w/2,w/2,sub),np.linspace(-l/2,l/2,int(sub*l/w))); ny,nx=X_.shape; V=np.stack([X_,Y_,0*X_],-1).reshape(-1,3); o=maille('sol',V,grille(ny,nx,False)[:,::-1],mt,uv=np.stack([X_/w+.5,Y_/l+.5],-1).reshape(-1,2),pos=p); t=bpy.data.textures.new('d','IMAGE'); 
    else: o=maille('sol',[(-w/2,-l/2,0),(w/2,-l/2,0),(w/2,l/2,0),(-w/2,l/2,0)],[(0,1,2,3)],mt,uv=[(0,0),(1,0),(1,1),(0,1)],pos=p,lisse=False)
    if sub:
        from PIL import Image; I_=np.asarray(Image.open(T['Displacement']).convert('L')).astype(np.float32)/255.; H_,W_=I_.shape; U=(X_/w+.5)*uv[0]%1.; Q=(Y_/l+.5)*uv[1]%1.; z=I_[((1-Q)*(H_-1)).astype(int),(U*(W_-1)).astype(int)]; z=(z-z.mean())*relief; me=o.data; co=V.copy(); co[:,2]=z.ravel(); me.vertices.foreach_set('co',co.astype(np.float32).ravel()); me.update()
    return o
def feu(p,l=.30,h=.62,force=13.,graine=0,c=('#C22A05','#FF7A14','#FFD061','#FFF6DA'),rz=0.):  # des flammes : une image de bruit étirée vers le haut, qui s'ajoute à la lumière
    m=Mat('feu'); x=m.n('SeparateXYZ',Vector=m.coord('UV')); u=m.math('MULTIPLY_ADD',x.outputs[0],2.,-1.); v=x.outputs[1]; q=m.n('CombineXYZ',X=m.math('MULTIPLY',u,1.5),Y=m.math('MULTIPLY_ADD',v,1.35,-3.1*graine),Z=graine*7.3).outputs[0]; w=m.bruit(1.7,2.,.5,.0,vec=q); n1=m.bruit(2.1,5.,.62,1.1,vec=q); u2=m.math('ADD',u,m.math('MULTIPLY',m.math('SUBTRACT',w,.5),m.math('MULTIPLY',v,1.5)))
    large=m.math('MULTIPLY',m.math('POWER',m.math('SUBTRACT',1.02,v),.75),.72); bord=m.math('SUBTRACT',1.,m.math('DIVIDE',m.math('ABSOLUTE',u2),m.math('MAXIMUM',large,.02))); k=m.math('ADD',m.math('SUBTRACT',m.math('MULTIPLY',bord,.95),m.math('MULTIPLY',v,.35)),m.math('MULTIPLY',m.math('SUBTRACT',n1,.5),1.7)); a=m.math('MULTIPLY',m.entre(k,.05,.55),m.entre(v,.0,.07)); co=m.rampe(k,(.05,c[0]),(.32,c[1]),(.62,c[2]),(1.,c[3])); mt=m.fin(m.n('MixShader',i0=a,i1=m.n('BsdfTransparent'),i2=m.n('Emission',Color=co,Strength=m.math('MULTIPLY',m.entre(k,.0,.9,.35,1.),force)))); mt['sansbrume']=1
    o=maille('feu',[(-l/2,0,0),(l/2,0,0),(l/2,0,h),(-l/2,0,h)],[(0,1,2,3)],mt,uv=[(0,0),(1,0),(1,1),(0,1)],pos=p,rot=(0,0,rz),lisse=False); o.visible_shadow=False; return o
def flamme(p,h=.09,l=.022,force=9.,c1='#FFF1C0',c2='#FF8A1E',graine=0):  # une bougie : une goutte lumineuse
    t=np.linspace(0,1,16); S=rev([(max(1e-4,l*math.sin(PI*x**.62)**1.15*(1-.15*x)),h*x) for x in t],18); m=Mat('flamme'); z=m.n('SeparateXYZ',Vector=m.coord('Generated')).outputs[2]; f=m.n('LayerWeight',Blend=.35).outputs[1]; e=m.n('Emission',Color=m.mel(m.entre(z,.20,.85),c1,c2),Strength=m.math('MULTIPLY',m.math('SUBTRACT',1.25,f),force)); mt=m.fin(m.n('MixShader',i0=m.math('MULTIPLY',f,.55),i1=e,i2=m.n('BsdfTransparent'))); mt['sansbrume']=1; o=maille('flamme',S.V,S.F,mt,pos=p); o.visible_shadow=False; return o
def monts(nom,p,r,graine=0,c1='#1E3A1A',c2='#4A6A2A',c3='#6E6048',n=(260,130),creux=1.):  # une montagne couverte de forêt, vue de loin
    S=globe(*n); d=S.d; k=br(d*[1.6,1.6,1.],1.4,graine,5); a=np.abs(br(d*[2.4,2.4,.6],2.6,graine+3,5)-.5)*2; S.V=d*np.asarray(r)*(1+.55*(k-.5)*creux-.30*a*creux)[:,None]; S.V[:,2]=S.V[:,2]*(1.+.35*(br(d*[3,3,0],1.3,graine+9,4)-.5)); m=Mat(nom); q=m.n('NewGeometry').outputs['Position']; g=m.bruit(.35/ max(1.,r[2]/30.),6.,.65,.3,vec=q); vo=m.n('TexVoronoi',Vector=q,Scale=1.5/max(1.,r[2]/30.)).outputs[0]; nz=m.n('SeparateXYZ',Vector=m.n('NewGeometry').outputs['Normal']).outputs[2]; c=m.mel(m.entre(g,.35,.65),c1,c2); c=m.mel(m.math('MULTIPLY',m.entre(nz,.42,.16),m.entre(g,.40,.60)),c,c3); return maille(nom,S.V,S.F,m.fin(m.bsdf(Base_Color=c,Roughness=.95,Specular_IOR_Level=.15,Normal=m.bosse(m.math('SUBTRACT',1.,vo),1.,1.2*r[2]/30.))),pos=p)
def bougies(o,force=1.,taille=1.):  # allume un chandelier posé : une flamme et une lueur par bougie
    me=o.data; ix=[i for i,q in enumerate(o.material_slots) if q.material and 'flame' in q.material.name]; C=np.array([np.mean([me.vertices[v].co for v in p.vertices],0) for p in me.polygons if p.material_index in ix]); G=[]
    for c in C:
        for g in G:
            if np.hypot(*(g[0][:2]-c[:2]))<.02: g.append(c); break
        else: G.append([c])
    bpy.context.view_layer.update(); M_=o.matrix_world; e=o.scale[0]
    for i,g in enumerate(G):
        c=np.mean(g,0); w=M_@Vector((c[0],c[1],c[2]-.012)); flamme(tuple(w),.050*e*taille,.0098*e*taille,11.,graine=i); point(tuple(w+Vector((0,0,.03*e))),force,'#FF9238',.012*e)
    for q in o.material_slots:
        m=q.material
        if m and 'flame' in m.name and not m.get('allume'): m['allume']=1; [setattr(n.inputs['Alpha'],'default_value',0.) or [m.node_tree.links.remove(l) for l in list(n.inputs['Alpha'].links)] for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED']; [setattr(n.inputs['Alpha'],'default_value',0.) for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED']
def point(p,watts,c='#FF9A3E',r=.05): l=bpy.data.lights.new('point','POINT'); l.energy=watts; l.color=hexa(c,False); l.shadow_soft_size=r; o=bpy.data.objects.new('point',l); o.location=p; o.visible_camera=False; o.visible_glossy=False; return lier(o)
def etincelles(n,bx,by,bz,r=(.003,.010),c='#FFC25A',force=22.,graine=1):
    g=np.random.default_rng(graine); m=Mat('etin'); mt=m.fin(m.n('Emission',Color=c,Strength=force)); mt['sansbrume']=1
    for i in range(n): S=boule(g.uniform(*r),(0,0,0),8,6); o=maille('etincelle',S.V,S.F,mt,pos=(g.uniform(*bx),g.uniform(*by),g.uniform(*bz))); o.visible_shadow=False; o.visible_diffuse=False
