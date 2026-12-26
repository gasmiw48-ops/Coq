# LA ROUE ET LA MACHINE EN IMAGES : rendues une fois pour toutes, très nettes ; dans l'app seules les parties qui tournent bougent
# python3 nette.py [roue|cadre|levier|tout] [échantillons]
import sys, os; from outils import *; import matieres as M, decor as D, jeux3d as J; from PIL import Image, ImageFilter; import numpy as np
O=ICI+'sorties/nette/'; os.makedirs(O,exist_ok=True)
def studio(fort=1.):  # grand studio doux : l'or a besoin de choses à refléter
    s=bpy.context.scene; s.render.film_transparent=True; n=s.world.node_tree; n.nodes.clear(); o=n.nodes.new('ShaderNodeOutputWorld'); b=n.nodes.new('ShaderNodeBackground'); t=n.nodes.new('ShaderNodeTexCoord'); x=n.nodes.new('ShaderNodeSeparateXYZ'); r=n.nodes.new('ShaderNodeValToRGB'); mr=n.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-1; n.links.new(t.outputs['Generated'],x.inputs[0]); n.links.new(x.outputs[2],mr.inputs[0]); n.links.new(mr.outputs[0],r.inputs[0])
    e=r.color_ramp; e.elements[0].position=0; e.elements[0].color=hexa('#2A1830'); e.elements[1].position=1; e.elements[1].color=hexa('#FFE9CF'); q=e.elements.new(.52); q.color=hexa('#B98A78'); n.links.new(r.outputs[0],b.inputs[0]); b.inputs[1].default_value=.75*fort; n.links.new(b.outputs[0],o.inputs[0])
def lampes(k):  # k : taille de la scène
    aire((-3.2*k,-4.5*k,4.6*k),(0,0,0),2.6*k,520*k*k,'#FFF3E2'); aire((4.2*k,-3.6*k,1.0*k),(0,0,0),2.2*k,150*k*k,'#CFDBFF'); aire((0,-5*k,-3.6*k),(0,0,0),2.4*k,90*k*k,'#FFB98A')
def droit(l,h,t,s,f,dy=0.,dx=0.):  # vue de face, sans perspective
    c=camera((dx,-12,dy),(dx,0,dy),50); c.data.type='ORTHO'; c.data.ortho_scale=h; rendre(f,t,int(round(t*h/l)),s,.18,bruit=.02)
def roue(S):
    neuf(); studio(); B=D.matieres(); B.vernis=B.bois2; g=vide('jeu'); J.roue(B,g,2.0,0.); bpy.context.view_layer.update(); lampes(1.)
    dans=lambda n:set(o.name for o in [x for x in bpy.data.objects if x.name==n][0].children_recursive); tr=dans('tourne'); ai=dans('aiguille')
    for o in list(bpy.data.objects):
        if (o.name in tr and o.name.split('.')[0] not in('bague_int','grains')) or o.name.split('.')[0]=='dos': bpy.data.objects.remove(o)
    amp=[o for o in bpy.data.objects if o.name.split('.')[0]=='ampoules']; m=Mat('eteint'); et=m.fin(m.bsdf(Base_Color='#B9762C',Roughness=.12,Coat_Weight=1.,Emission_Color=hexa('#FF9A3A'),Emission_Strength=.16)); al=M.lumiere('#FFE0A8',9.,'allume')
    A=[bpy.data.objects[n] for n in ai if n in bpy.data.objects]
    for o in A: o.hide_render=True
    for nom,on in (('eteint',(0,0)),('a',(1,0)),('b',(0,1))):
        for o,k in zip(amp,on): o.data.materials.clear(); o.data.materials.append(al if k else et)
        droit(5.0,5.0,1300,S,O+'roue-%s.png'%nom)
    for o in bpy.data.objects:
        if o.type in('MESH','CURVE','FONT'): o.hide_render=o not in A
    droit(1.2,1.2,420,S,O+'aiguille.png',2.40)
def cadre(S):  # un cadre à étirer : noyer, laiton, filet d'or ; coins ronds
    from fr_outils import nrm
    neuf(); studio(); B=D.matieres(); lampes(.7); g=vide('g'); L=2.0
    def moulure(nom,prof,mat,r=.22):  # profil (écart vers l'extérieur, relief)
        n=24; c=L/2-r; T=[]; N=[]
        for i,(sx,sz) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
            for a in np.linspace(i*np.pi/2,(i+1)*np.pi/2,n): T.append((sx*c+r*np.cos(a),sz*c+r*np.sin(a))); N.append((np.cos(a),np.sin(a)))
        T,N=np.array(T),np.array(N); V=np.concatenate([np.c_[T[:,0]+N[:,0]*d,np.full(len(T),-y),T[:,1]+N[:,1]*d] for d,y in prof]); m=len(T); i=np.arange(len(prof)*m).reshape(len(prof),m); j=np.roll(i,-1,1); F=np.stack([i[:-1],j[:-1],j[1:],i[1:]],-1).reshape(-1,4); return maille(nom,V,F,mat,parent=g)
    moulure('noyer',arrondir([(-.20,.0),(-.20,.11),(-.02,.15),(.0,.0)],.05,8),B.bois); moulure('jonc',arrondir([(-.035,.10),(-.030,.185),(.045,.185),(.06,.10),(.055,-.05)],.035,8),B.laiton); moulure('levre',arrondir([(-.275,-.02),(-.272,.075),(-.215,.125),(-.185,.105),(-.180,.05)],.028,8),B.laiton); moulure('filet',arrondir([(-.128,.10),(-.122,.150),(-.100,.150),(-.094,.10)],.010,6),B.or_)
    droit(2.2,2.2,900,S,O+'cadre.png')
def levier(S):
    neuf(); studio(); lampes(.45); B=D.matieres(); g=vide('g'); V,F=tour([(math.sin(t)*.30+.0001,-math.cos(t)*.30) for t in np.linspace(0,math.pi,40)],64); maille('boule',V,F,M.email('#D0101E',None,'boule',1.),parent=g); droit(.72,.72,260,S,O+'boule.png')
    for o in list(bpy.data.objects):
        if o.name.startswith('boule'): bpy.data.objects.remove(o)
    V,F=tour(arrondir([(.0001,.20),(.10,.20),(.12,.16),(.12,.10),(.19,.08),(.21,.03),(.21,-.03),(.19,-.08),(.12,-.10),(.12,-.16),(.10,-.20),(.0001,-.20)],.03,6),64); maille('pied',V[:,[2,1,0]]*np.array([1,1,1]),F,B.laiton,parent=g); droit(.56,.56,220,S,O+'pied.png')
def assembler():
    def L(n): return np.asarray(Image.open(O+n+'.png').convert('RGBA')).astype(np.float32)/255.
    b=L('roue-eteint'); H,W=b.shape[:2]; yy,xx=np.mgrid[0:H,0:W]; u=(xx-W/2+.5)/(W/5.),(yy-H/2+.5)/(W/5.); r=np.hypot(*u)
    # l'ombre de la jante et du moyeu sur le disque, et un reflet de verre très léger
    al=Image.fromarray((b[...,3]*255).astype(np.uint8)); so=np.asarray(al.filter(ImageFilter.GaussianBlur(16))).astype(np.float32)/255.; so=np.roll(so,14,0)*.62*(r<2.02); rf=np.clip(1-np.hypot(u[0]+.55,(u[1]+1.15)*1.25)/1.55,0,1)**1.6*.20*(r<1.97)
    a0=b[...,3]; a1=so*(1-a0); a2=rf*(1-a0)*(1-a1); A=a0+a1+a2; rgb=(b[...,:3]*a0[...,None]+a2[...,None])/np.maximum(A,1e-6)[...,None]; o=np.dstack([rgb,A]); im=Image.fromarray((np.clip(o,0,1)*255+.5).astype(np.uint8)); im=im.resize((1120,1120),Image.LANCZOS); im.save(O+'rn-cadre.webp',quality=86,method=6,alpha_quality=92)
    for k in 'ab':
        x=L('roue-'+k); d=np.abs(x[...,:3]*x[...,3:]-b[...,:3]*b[...,3:]).max(-1); g=np.asarray(Image.fromarray((np.clip((d-.07)*2.6,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))).astype(np.float32)/255.; ha=np.asarray(Image.fromarray(((d>.35)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(15))).astype(np.float32)/255.; h=np.clip(ha*1.15,0,.75); c=np.array([1.,.78,.42]); a=np.clip(g+h*(1-g),0,1); rgb=(x[...,:3]*g[...,None]+c*(h*(1-g))[...,None])/np.maximum(a,1e-6)[...,None]; im=Image.fromarray((np.clip(np.dstack([rgb,a]),0,1)*255+.5).astype(np.uint8)).resize((840,840),Image.LANCZOS); im.save(O+'rn-amp-%s.webp'%k,quality=78,method=6,alpha_quality=80)
    x=Image.open(O+'aiguille.png').convert('RGBA'); s=Image.new('RGBA',x.size,(0,0,0,0)); al=x.getchannel('A').filter(ImageFilter.GaussianBlur(9)).point(lambda v:int(v*.5)); s.paste((10,4,20,255),(0,12),al); s.alpha_composite(x); s.resize((320,320),Image.LANCZOS).save(O+'rn-aiguille.webp',quality=88,method=6)
    Image.open(O+'cadre.png').convert('RGBA').resize((720,720),Image.LANCZOS).save(O+'rn-cadre-m.webp',quality=88,method=6); Image.open(O+'boule.png').convert('RGBA').resize((200,200),Image.LANCZOS).save(O+'rn-boule.webp',quality=88,method=6); Image.open(O+'pied.png').convert('RGBA').resize((160,160),Image.LANCZOS).save(O+'rn-pied.webp',quality=88,method=6)
    print({f:os.path.getsize(O+f)//1024 for f in sorted(os.listdir(O)) if f.endswith('.webp')})
if __name__=='__main__':
    q=sys.argv[1] if len(sys.argv)>1 else 'tout'; S=int(sys.argv[2]) if len(sys.argv)>2 else 24
    if q in('roue','tout'): roue(S)
    if q in('cadre','tout'): cadre(S)
    if q in('levier','tout'): levier(S)
    assembler()
