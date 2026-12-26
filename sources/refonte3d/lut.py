# LA TABLE DES COULEURS : exactement le rendu de Blender (AgX, contraste fort), rangée dans une petite image
import bpy, numpy as np, os
from PIL import Image
N=33; s=bpy.context.scene; s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - High Contrast'; s.view_settings.exposure=0.; s.view_settings.gamma=1.
t=np.linspace(0,1,N); lin=.18*2.**(t*16.5-12.47); lin[0]=0.; B,G,R=np.meshgrid(lin,lin,lin,indexing='ij'); A=np.stack([R,G,B,np.ones_like(R)],-1)  # tranche = bleu, ligne = vert, colonne = rouge
I=np.concatenate([A[i] for i in range(N)],1).astype(np.float32)  # N lignes, N*N colonnes
im=bpy.data.images.new('lut',N*N,N,float_buffer=True,alpha=False); im.colorspace_settings.name='Linear Rec.709'; im.pixels.foreach_set(I.ravel()); im.update(); r=s.render.image_settings; r.file_format='PNG'; r.color_mode='RGB'; r.color_depth='16'; r.compression=90; s.render.dither_intensity=0; im.save_render('/tmp/lut16.png',scene=s)
import cv2; q=cv2.imread('/tmp/lut16.png',cv2.IMREAD_UNCHANGED)[::-1,:,::-1]; print(q.shape,q.dtype,q[N//2,N*(N//2)+N//2]/65535); Image.fromarray((q/257.+.5).astype(np.uint8)).save('/home/claude/refonte3d/jeu/lut.png',optimize=True); print(os.path.getsize('/home/claude/refonte3d/jeu/lut.png')//1024,'Ko'); g=[q[i,N*i+i]/65535 for i in range(0,N,4)]; print([np.round(x,3).tolist() for x in g])
