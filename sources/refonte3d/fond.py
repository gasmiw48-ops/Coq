# LES CIELS DU JEU : ciel, soleil, nuages, collines, basilique et ville, vus de la caméra, sans la mer ni les colonnes
import sys; from outils import *; import scene2 as S2, nature as N
def rendre_ciel(k, q=1., ech=64):
    neuf(); tel=k=='tel'; tab=k=='table'; sun=(.0,1.,.050) if tel else (.10,1.,.070) if tab else (.0,1.,.060); mer=N.mer; N.mer=lambda *a,**b:None; S2.nature(sun,22 if tel else 24 if tab else 25,[],-43. if tab else -33.6,tel=tel); N.mer=mer
    if not tel:  # au-delà du cadre : quelques nuages de plus pour les écrans très larges
        mn=[m for m in bpy.data.materials if m.name.startswith('nuage')][0]; [N.nuage(p,e,g,mn) for p,e,g in (((-150,130,46),13.,11),((150,150,52),14.,12),((60,170,58),11.,13),((-75,170,60),12.,14))]
    soleil((sun[0]+.01,1.,.075),1.5,'#FF9A30',3.); soleil((-.45,-.8,.62),.9,'#FFE6CC',12.)
    lo0,lo1,la0,la1=(-21,21,0,31) if tel else (-48,48,0,30); c=bpy.data.cameras.new('cam'); c.type='PANO'; c.panorama_type='EQUIRECTANGULAR'; c.longitude_min,c.longitude_max,c.latitude_min,c.latitude_max=[math.radians(x) for x in (lo0,lo1,la0,la1)]; o=bpy.data.objects.new('cam',c); o.location=(0,-24.,4.4); o.rotation_euler=(math.pi/2,0,0); lier(o); bpy.context.scene.camera=o
    d=48 if tel else 34; l,h=round((lo1-lo0)*d*q),round((la1-la0)*d*q); s=bpy.context.scene; r=s.render; r.resolution_x,r.resolution_y=l,h; cy=s.cycles; cy.samples=ech; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.02; cy.use_denoising=True; cy.max_bounces=4; s.view_settings.view_transform='Raw'; r.image_settings.file_format='OPEN_EXR'; r.image_settings.color_depth='16'; r.filepath='/tmp/ciel_%s.exr'%k; t=time.time(); bpy.ops.render.render(write_still=True); print('RENDU ciel',k,l,h,round(time.time()-t,1),'s',flush=True); return lo0,lo1,la0,la1
def coder(k, qual=95):  # racine carrée, plafond 2,4 : tient dans une image ordinaire
    im=bpy.data.images.load('/tmp/ciel_%s.exr'%k); w,h=im.size; a=np.zeros(w*h*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(h,w,4)[::-1,:,:3]; print('max',a.max(),'moy',a.mean()); import cv2; a=cv2.GaussianBlur(a,(0,0),1.1); t=np.sqrt(np.clip(a/2.4,0,1));  from PIL import Image; q=(np.clip(t,0,1)*255+.5).astype(np.uint8); Image.fromarray(q).save(ICI+'jeu/ciel-%s.webp'%k,quality=qual,method=6); print('CIEL',k,q.shape,os.path.getsize(ICI+'jeu/ciel-%s.webp'%k)//1024,'Ko')
def rive(k, q=1., ech=48):  # la bande sous l'horizon, sur fond transparent : maisons et pied des collines
    V=np.array([(-900,-200,0),(900,-200,0),(900,900,0),(-900,900,0)],float); pl=maille('eau',V,np.array([(0,1,2,3)]),None); pl.is_holdout=True; [setattr(o,'hide_render',True) for o in bpy.data.objects if o.name.startswith('disque')]
    s=bpy.context.scene; c=s.camera.data; c.latitude_min,c.latitude_max=math.radians(-4),0.; d=48 if k=='tel' else 34; r=s.render; r.resolution_x=round((42 if k=='tel' else 96)*d*q); r.resolution_y=round(4*d*q); r.film_transparent=True; s.cycles.samples=ech; r.image_settings.color_mode='RGBA'; r.filepath='/tmp/rive_%s.exr'%k; bpy.ops.render.render(write_still=True); im=bpy.data.images.load('/tmp/rive_%s.exr'%k); w,h=im.size; a=np.zeros(w*h*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(h,w,4)[::-1]; al=a[...,3:]; rgb=a[...,:3]/np.maximum(al,1e-3); t=np.sqrt(np.clip(rgb/2.4,0,1)); from PIL import Image; import cv2
    # la couleur déborde sous le transparent : pas de liseré noir au bord
    m=(al[...,0]>.05).astype(np.uint8); u=(t*255+.5).astype(np.uint8); u=cv2.inpaint(u,1-m,3,cv2.INPAINT_TELEA) if m.any() else u; o=np.dstack([u,(np.clip(al[...,0],0,1)*255+.5).astype(np.uint8)]); Image.fromarray(o).save(ICI+'jeu/ciel-%s-rive.webp'%k,quality=90,method=6,exact=True); print('RIVE',k,o.shape,os.path.getsize(ICI+'jeu/ciel-%s-rive.webp'%k)//1024,'Ko')
if __name__=='__main__':
    if os.environ.get('RIVE'):
        for k in sys.argv[1].split(','): rendre_ciel(k,.05,1); rive(k)
        sys.exit()
    for k in sys.argv[1].split(','): rendre_ciel(k,float(sys.argv[2]) if len(sys.argv)>2 else 1.,int(sys.argv[3]) if len(sys.argv)>3 else 64); coder(k)
