# Les matières de chaque style, posées sur les mêmes formes
from formes import *
ST='jouet'; CACHE={}
def style(s): global ST; ST=s; CACHE.clear()
def col(m): return m.n('VertexColor',{'layer_name':'Col'}).outputs[0]
def matiere(g):
    if (ST,g) in CACHE: return CACHE[(ST,g)]
    m=Mat(ST+'_'+g); c=col(m)
    if g=='lueur': r=m.fin(m.n('Emission',Color=c,Strength=1.6))
    elif g=='or': r=m.fin(m.bsdf(Base_Color=c,Metallic=.82,Roughness=.27,Coat_Weight=.5,Coat_Roughness=.08,Emission_Color=c,Emission_Strength=.30 if ST=='nuit' else .10))
    elif g=='nuage': r=m.fin(m.bsdf(Base_Color=c,Roughness=.9,Subsurface_Weight=.3,Subsurface_Scale=.4,Emission_Color='#DDF1FF',Emission_Strength=.22))
    elif g=='miroir': r=m.fin(m.bsdf(Base_Color=c,Metallic=.9,Roughness=.06,Coat_Weight=1.,Coat_Roughness=.02))
    elif g=='brillant': r=m.fin(m.bsdf(Base_Color=c,Roughness=.16,Specular_IOR_Level=.55,Coat_Weight=.8,Coat_Roughness=.04,Subsurface_Weight=.08,Subsurface_Radius=(1.,.6,.4),Subsurface_Scale=.03))
    elif g=='tissu': r=m.fin(m.bsdf(Base_Color=c,Roughness=.8,Sheen_Weight=.4,Sheen_Roughness=.4))
    elif g=='mat': r=m.fin(m.bsdf(Base_Color=c,Roughness=.6))
    elif g=='peau': r=m.fin(m.bsdf(Base_Color=c,Roughness=.36,Specular_IOR_Level=.45,Coat_Weight=.25,Coat_Roughness=.18,Subsurface_Weight=.22,Subsurface_Radius=(1.,.55,.35),Subsurface_Scale=.05))
    else: r=m.fin(m.bsdf(Base_Color=c,Roughness=.30,Specular_IOR_Level=.5,Coat_Weight=.35,Coat_Roughness=.10))
    r['genre']=g; CACHE[(ST,g)]=r; return r
def monter(k,p=(0,0,0),rz=0.,e=1.,rx=0.,ry=0.,parent=None,nom='piece'):
    g=vide(nom,p,(rx,ry,rz),e,parent)
    for S,c,ge in k.p: maille(nom+'_'+ge,S.V,S.F,matiere(ge),col=li(c),parent=g,lisse=not getattr(S,'dur',False))
    return g
def monde(haut,horizon,bas,force=1.):
    w=bpy.context.scene.world; n=w.node_tree; n.nodes.clear(); o=n.nodes.new('ShaderNodeOutputWorld'); b=n.nodes.new('ShaderNodeBackground'); t=n.nodes.new('ShaderNodeTexCoord'); x=n.nodes.new('ShaderNodeSeparateXYZ'); r=n.nodes.new('ShaderNodeValToRGB'); mr=n.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-1; n.links.new(t.outputs['Generated'],x.inputs[0]); n.links.new(x.outputs[2],mr.inputs[0]); n.links.new(mr.outputs[0],r.inputs[0]); e=r.color_ramp; e.elements[0].position=.30; e.elements[0].color=hexa(bas); e.elements[1].position=.95; e.elements[1].color=hexa(haut); q=e.elements.new(.52); q.color=hexa(horizon); n.links.new(r.outputs[0],b.inputs[0]); b.inputs[1].default_value=force; n.links.new(b.outputs[0],o.inputs[0])
def fond(c):
    monde('#BFE6FF','#FFFFFF','#7FA8D8',.75); aire((-3.6,-5.,6.),(0,0,.7),2.6,620,'#FFF4E2'); aire((4.5,-3.2,2.2),(0,0,.7),3.4,150,'#CFE4FF'); aire((3.2,4.2,3.4),(0,0,.9),1.8,520,'#FFFFFF'); aire((-3.4,4.0,2.0),(0,0,.9),1.8,300,'#8FE0FF')
    m=Mat('sol'); mt=m.fin(m.bsdf(Base_Color=c,Roughness=.55)); bpy.ops.mesh.primitive_plane_add(size=60); bpy.context.object.data.materials.append(mt); bpy.ops.mesh.primitive_plane_add(size=60,location=(0,9,0),rotation=(math.pi/2,0,0)); bpy.context.object.data.materials.append(mt)
def eclaire(st):
    if st=='jouet': monde('#BFE6FF','#FFFFFF','#8FA8E8',.75); aire((-3.6,-5.,6.),(0,0,.9),2.6,600,'#FFF4E2'); aire((4.5,-3.2,2.2),(0,0,.9),3.4,150,'#CFE4FF'); aire((3.2,4.2,3.4),(0,0,1.),1.8,620,'#FFFFFF'); aire((-3.4,4.0,2.0),(0,0,1.),1.8,420,'#8FE0FF')
    elif st=='nuit': monde('#1A1250','#2A1C78','#0C0830',.55); aire((-2.6,-5.,4.6),(0,0,1.),2.2,300,'#F2ECFF'); aire((4.2,1.6,2.2),(0,0,1.),1.6,900,'#FF2E9A'); aire((-4.2,1.8,2.4),(0,0,1.),1.6,900,'#22C8FF'); aire((0,4.2,4.4),(0,0,1.2),1.4,420,'#8A5BFF')
def mat_image(f,genre='carte',rug=.32,coat=.45,emi=0.):
    k=(ST,f,genre,emi)
    if k in CACHE: return CACHE[k]
    im=bpy.data.images.load(f,check_existing=True); m=Mat('img_'+os.path.basename(f)[:-4]); x=m.n('TexImage',{'image':im,'extension':'EXTEND'},Vector=m.coord('UV')); b=m.bsdf(Base_Color=x.outputs[0],Roughness=rug,Coat_Weight=coat,Coat_Roughness=.10,Emission_Color=x.outputs[0],Emission_Strength=emi); r=m.fin(m.n('MixShader',i0=m.math('GREATER_THAN',x.outputs[1],.5),i1=m.n('BsdfTransparent'),i2=b)); r['image']=im.name; r['genre']=genre; CACHE[k]=r; return r
LIGNE=[2000]
def carte(img,x,y,w,rz=0.,z=0.,ep=.035,incl=0.,cote='#FFFFFF',parent=None,h=None,emi=0.,rug=.32,coat=.45):  # x,y : centre ; w : largeur
    h=h or w*1.4; r=w*.124; LIGNE[0]+=7; g=vide('carte',(x,y,z),(incl,0,rz),1.,parent); S=plaque(rr1(w,h,r,8),ep,min(ep*.3,.008)); o=maille('tranche',S.V,S.F,matiere('plastique'),col=li(np.broadcast_to(hx(cote),(len(S.V),3))),parent=g,lisse=False); o['ligne']=LIGNE[0]
    q=maille('image',[(-w/2,-h/2,ep+.0008),(w/2,-h/2,ep+.0008),(w/2,h/2,ep+.0008),(-w/2,h/2,ep+.0008)],[(0,1,2,3)],mat_image(img,emi=emi,rug=rug,coat=coat),uv=[(0,0),(1,0),(1,1),(0,1)],parent=g,lisse=False); q['ligne']=LIGNE[0]; return g
