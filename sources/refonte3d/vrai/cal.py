from base import *
import sys
from PIL import Image
o=Image.new('RGB',(4*300,150*len(sys.argv[1].split(','))))
for j,n in enumerate(sys.argv[1].split(',')):
    neuf(); el=ciel_hdr(n,0.,1.0); c=bpy.data.cameras.new('c'); c.type='PANO'; c.panorama_type='EQUIRECTANGULAR'; q=bpy.data.objects.new('c',c); q.rotation_euler=(math.pi/2,0,0); lier(q); bpy.context.scene.camera=q; outils.VUE='AgX'; rendre('/tmp/cal.png',1200,600,1,-1.); a=Image.open('/tmp/cal.png').convert('RGB').crop((0,120,1200,420)).resize((1200,300)); o2=Image.new('RGB',(1200,o.height if j else 300*len(sys.argv[1].split(',')))) if j==0 else o2; o2.paste(a,(0,300*j))
o2.save('/tmp/cal.jpg',quality=88)
