# LE RENDU BD : plusieurs photos techniques de la même scène (formes, couleurs, lumière), puis l'encre et les aplats
from formes import *; import habits as H
def _brut(nom,noeud):  # matière qui n'émet qu'une valeur
    m=Mat(nom); return m,noeud(m)
def passe(kind,f,w,h,sun=(-.45,-.55,.70),spp=1,cache={}):
    s=bpy.context.scene; r=s.render; r.resolution_x,r.resolution_y,r.resolution_percentage=w,h,100; c=s.cycles; c.samples=spp; c.use_adaptive_sampling=False; c.use_denoising=False; c.max_bounces=0; c.diffuse_bounces=c.glossy_bounces=0; c.transparent_max_bounces=8; c.pixel_filter_type='BOX'; c.filter_width=.01 if spp==1 else 1.; r.film_transparent=True; s.view_settings.view_transform='Raw'; s.view_settings.look='None'; s.view_settings.exposure=0; r.image_settings.file_format='OPEN_EXR'; r.image_settings.color_depth='32'; r.image_settings.color_mode='RGBA'; r.filepath=f
    garde=[]
    for i,o in enumerate([o for o in s.objects if o.type in('MESH','FONT','CURVE')]):
        for sl in o.material_slots:
            m0=sl.material
            if m0 is None: continue
            garde.append((sl,m0)); img=m0.get('image'); key=(kind,m0.name,o.name if kind=='geo' else '')
            m=Mat('t_'+kind); al=None
            if img: tx=m.n('TexImage',{'image':bpy.data.images[img],'extension':'EXTEND'},Vector=m.coord('UV')); al=tx.outputs[1]
            if kind=='alb': src=(tx.outputs[0] if img else H.col(m)); x=m.n('Emission',Color=src,Strength=1.)
            elif kind=='norm': n=m.n('NewGeometry').outputs['Normal']; x=m.n('Emission',Color=m.n('VectorMath',{'operation':'MULTIPLY_ADD'},i0=n,i1=(.5,.5,.5),i2=(.5,.5,.5)).outputs[0],Strength=1.)
            elif kind=='geo':
                d=m.n('CameraData').outputs[1]; k=o.get('ligne',i+1); g={'brillant':1.,'or':1.,'miroir':1.,'plastique':.6,'peau':.35,'ciel':2.}.get(m0.get('genre',''),0.); x=m.n('Emission',Color=m.n('CombineXYZ',X=float((k*97)%1021)/1021.,Y=m.math('DIVIDE',d,50.),Z=g).outputs[0],Strength=1.)
            else: x=m.n('BsdfDiffuse',Color='#FFFFFF')
            if al is not None: x=m.n('MixShader',i0=m.math('GREATER_THAN',al,.5),i1=m.n('BsdfTransparent'),i2=x)
            sl.material=m.fin(x)
    lum=[]; w0=s.world
    if kind=='lum':
        for o in s.objects:
            if o.type=='LIGHT': o.hide_render=True
        L=soleil(sun,math.pi,'#FFFFFF',.3); lum.append(L); 
    wb=bpy.data.worlds.new('noir'); wb.use_nodes=True; [setattr(n.inputs[1],'default_value',0.) for n in wb.node_tree.nodes if n.type=='BACKGROUND']; s.world=wb
    t=time.time(); bpy.ops.render.render(write_still=True); s.world=w0
    for sl,m0 in garde: sl.material=m0
    for L in lum: bpy.data.objects.remove(L)
    im=bpy.data.images.load(f); im.colorspace_settings.name='Non-Color'; a=np.empty(w*h*4,np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); print('PASSE',kind,round(time.time()-t,1),'s',flush=True); return a.reshape(h,w,4)[::-1]
def srgb(x): x=np.clip(x,0,1); return np.where(x<=.0031308,x*12.92,1.055*x**(1/2.4)-.055)
def composer(P,sun=(-.45,-.55,.70),vue=(0,-1,0),ep=(5,2),encre='#14101E',ombre=('#6B5BD0',.62),trame=9,seuil=.30,fond=None,halo=None):
    import cv2; N=P['norm'][...,:3]*2-1; N/=np.maximum(np.linalg.norm(N,axis=-1,keepdims=True),1e-6); I=np.round(P['geo'][...,0]*1021).astype(np.int32); Z=P['geo'][...,1]*50; G=P['geo'][...,2]; A=P['geo'][...,3]>.5; I=np.where(A,I,-1); C=srgb(P['alb'][...,:3]); L=np.where(G>1.5,1.,P['lum'][...,0]); h,w=I.shape
    gros=np.zeros((h,w),bool); fin_=np.zeros((h,w),bool)
    for dy,dx in ((0,1),(1,0)):
        a=(slice(0,h-dy),slice(0,w-dx)); b=(slice(dy,h),slice(dx,w)); d=I[a]!=I[b]; same=~d&A[a]&A[b]; dz=np.abs(Z[a]-Z[b]); n=(N[a]*N[b]).sum(-1); g=d|(same&(dz>.10)); f=same&(n<.55)&~g; gros[a]|=g; fin_[a]|=f
    K=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1)); gros=cv2.dilate(gros.astype(np.uint8),K(ep[0]//2+0)); fin_=cv2.dilate(fin_.astype(np.uint8),K(max(1,ep[1]//2)))
    s=nrm(np.array(sun)); v=nrm(-np.array(vue,float)); H_=nrm(s+v); NH=(N*H_).sum(-1); lit=L>seuil
    y,x=np.mgrid[0:h,0:w]; t=trame*2; u=(x+y)/math.sqrt(2)/t; q=(x-y)/math.sqrt(2)/t; du=(u-np.round(u)); dq=(q-np.round(q)); r=np.sqrt(du*du+dq*dq); pen=np.clip((L-seuil)/.30,0,1); pts=lit&(r<.62*(1-pen)**.8*.75)&(pen<1)
    oc=hx(ombre[0]); O=C*(oc*ombre[1]+(1-ombre[1])*.72+.0); O=O*.92+oc*.05; X=np.where(lit[...,None],C,O); X=np.where(pts[...,None],O*.55+C*.45,X)
    ecl=lit&(G<1.5)&(((G>.9)&(NH>.955))|((G>.5)&(G<.9)&(NH>.975))|((G>.3)&(G<.5)&(NH>.988))); X=np.where(ecl[...,None],1.-(1.-C)*.12,X); V=(N*v).sum(-1); rim=(~lit)&(V<.34)&A&(G>.2)&(G<1.5); X=np.where(rim[...,None],np.clip(C*.86+np.array([.06,.10,.20]),0,1),X)
    e=hx(encre); T=(gros|fin_).astype(np.float32); X=X*(1-T[...,None])+e*T[...,None]; al=np.maximum(A.astype(np.float32),gros.astype(np.float32))
    if halo: m=cv2.dilate(al.astype(np.uint8),K(halo)).astype(np.float32); X=np.where((al>0)[...,None],X,1.); al=np.maximum(al,m)
    if fond is not None: X=X*al[...,None]+fond*(1-al[...,None]); al=np.ones_like(al)
    o=np.dstack([X*al[...,None],al]).astype(np.float32); o=cv2.resize(o,(w//2,h//2),interpolation=cv2.INTER_AREA); o[...,:3]/=np.maximum(o[...,3:],1e-4); return np.clip(o,0,1)
def rendre_bd(fichier,w,h,spp=5,sun=(-.45,-.55,.70),**k):
    from PIL import Image; t=time.time(); P={q:passe(q,'/tmp/bd_%s.exr'%q,w*2,h*2,sun,spp if q=='lum' else 1) for q in ('norm','alb','geo','lum')}; o=composer(P,sun=sun,**k); Image.fromarray((o*255+.5).astype(np.uint8),'RGBA').save(fichier); print('BD',os.path.basename(fichier),round(time.time()-t,1),'s',flush=True); return P
