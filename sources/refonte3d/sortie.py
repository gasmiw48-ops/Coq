# De Blender vers le jeu : chaque objet devient des sommets avec leur couleur, leur matière, leur ombre et leur usure
import outils, numpy as np, math
QUALITE=[.55]
_t,_a,_b=outils.tour,outils.arrondir,outils.boite
def tour(p,n=64,ferme=False): return _t(p,max(10,int(round(n*QUALITE[0]/2))*2) if n>20 else n,ferme)
def arrondir(p,r=.02,n=5): return _a(p,r,3 if n>3 else n)
def boite(l,p,h,r=.1,seg=6):  # grandes faces recoupées : l'ombre douce a besoin de sommets
    import bmesh; me=_b(l,p,h,r,min(seg,3 if r>.03 else 2)); bm=bmesh.new(); bm.from_mesh(me)
    for _ in range(4):
        e=[x for x in bm.edges if x.calc_length()>.42]
        if not e: break
        bmesh.ops.subdivide_edges(bm,edges=e,cuts=1,use_grid_fill=True)
    bm.to_mesh(me); bm.free(); return me
outils.tour,outils.arrondir,outils.boite=tour,arrondir,boite
import decor as D; D.tour,D.arrondir,D.boite=tour,arrondir,boite
import bpy, lumiere as L
from paquet import Paquet, tri
from mathutils import Matrix
def fut(z0,z1,R=.45,n=14,creux=.055,mat=None,parent=None,graine=0):  # la colonne cannelée, en moins de points
    a=np.linspace(0,2*np.pi,n*6,endpoint=False); tam=1.08; z=[z0]; k=0
    while z0+k*tam<z1: b=z0+k*tam; z+=[b+q for q in (-.05,-.022,0.,.022,.05,.30,.55,.80) if z0<b+q<z1]; k+=1
    z=np.unique(np.round(z+[z1],4)); A,Z=np.meshgrid(a,z); c=(.5-.5*np.cos(A*n))**.55; r=R*(1+.045*np.cos((Z-z0)/(z1-z0)*np.pi*.5))-creux*(1-c); q=((Z-z0)/tam)%1.; dj=np.minimum(q,1-q)*tam; r-=.035*np.exp(-(dj/.022)**2)*(Z>z0+.1)*(Z<z1-.1); V=np.stack([r*np.cos(A),r*np.sin(A),Z],-1).reshape(-1,3); i=np.arange(len(V)).reshape(len(z),-1); j=np.roll(i,-1,1); F=np.stack([i[:-1],j[:-1],j[1:],i[1:]],-1).reshape(-1,4); return outils.maille('fut',V,F,mat,parent=parent)
D.fut=fut
def perles(nom,pts,r,mat,parent,ec=(1,1,1)):  # petites billes : peu de facettes suffisent
    V0,F0=_t([(0.0001,1)]+[(math.sin(a),math.cos(a)) for a in np.linspace(.42,math.pi-.42,4)]+[(0.0001,-1)],8); V=np.vstack([V0*r*np.array(ec)+np.array(p) for p in pts]); F=np.vstack([F0+i*len(V0) for i in range(len(pts))]); return outils.maille(nom,V,F,mat,parent=parent)
D.perles=perles
_tb=D.bernacles
def bernacles_leger(parent,B,zm,R=.47,n=90,graine=0):
    QUALITE.append(QUALITE[0]); D.tour=lambda p,n=64,ferme=False:_t(p[::2] if len(p)>8 else p,7,ferme); _tb(parent,B,zm,R,n,graine); D.tour=tour
D.bernacles=bernacles_leger
def lin(h): return np.array(outils.hexa(h)[:3])
def srgb(c): c=np.clip(c,0,1); return np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055)
# nom de matière -> couleur, rugosité, métal, vernis, grain (0 rien, 1 bois, 2 métal, 3 pierre, 4 émail)
MAT={'laiton':('#E9A83C',.20,1.,0.,2),'or':('#FFC34D',.13,1.,0.,2),'cuivre':('#D9743A',.22,1.,0.,2),'acier':('#AEB8C9',.24,1.,0.,2),'vis':('#B87A2A',.30,1.,0.,2),'dore':('#FFC14A',.17,1.,0.,2),
 'bois':('#8A3E18',.42,0.,1.,1),'noyer':('#5A2410',.42,0.,1.,1),'nuit':('#101F66',.35,0.,.55,4),'nacre':('#FFF4DE',.25,0.,.8,0),'pierre':('#F6E2BE',.72,0.,0.,3),'creme':('#F6E7C8',.35,0.,1.,4),'encre':('#0A1030',.4,0.,.5,0),'noir':('#0A0710',.7,0.,0.,0),
 'bernacle':('#D8CBB4',.8,0.,0.,3),'moule':('#10162E',.22,0.,.6,0),'blanc':('#FFFFFF',.35,0.,1.,4)}
def forme(o, inv):  # un objet Blender -> sommets, normales, triangles, uv, matières
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),depsgraph=dg); me.calc_loop_triangles(); nl=len(me.loop_triangles)
    if not nl: return None
    M=np.array(inv@o.matrix_world); V=np.zeros(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',V); V=V.reshape(-1,3)@M[:3,:3].T+M[:3,3]; T=np.zeros(nl*3,np.int32); me.loop_triangles.foreach_get('loops',T); lv=np.zeros(len(me.loops),np.int32); me.loops.foreach_get('vertex_index',lv); cn=np.zeros(len(me.loops)*3,np.float32); me.corner_normals.foreach_get('vector',cn); R=np.linalg.inv(M[:3,:3]).T; cn=cn.reshape(-1,3)@R.T; cn/=np.maximum(np.linalg.norm(cn,axis=1,keepdims=True),1e-9); mi=np.zeros(nl,np.int32); me.loop_triangles.foreach_get('material_index',mi)
    uv=None
    if me.uv_layers: uv=np.zeros(len(me.loops)*2,np.float32); me.uv_layers.active.data.foreach_get('uv',uv); uv=uv.reshape(-1,2)
    cle=np.hstack([lv[:,None],np.round(cn*40).astype(np.int64)]+([np.round(uv*4096).astype(np.int64)] if uv is not None else [])); _,pr,iv=np.unique(cle,axis=0,return_index=True,return_inverse=True); iv=iv.ravel(); F=iv[T].reshape(-1,3); V=V[lv[pr]]; N=cn[pr]
    if np.linalg.det(M[:3,:3])<0: F=F[:,::-1]
    ar=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1)>1e-9; r=dict(nom=o.name,V=V,N=N,F=F[ar],uv=uv[pr] if uv is not None else None,mat=[(m.name if m else '') for m in me.materials],mi=mi[ar]); bpy.data.meshes.remove(me); return r
def base(n): return n.rsplit('.',1)[0] if n[-3:].isdigit() and '.' in n else n
def sous(g): return [o for o in g.children_recursive if o.type in('MESH','CURVE','FONT') and not o.name.startswith('lampe')]
def recolter(g, garde=lambda n:True, orig=None):
    bpy.context.view_layer.update(); inv=(orig or g).matrix_world.inverted(); l=[]
    for o in sous(g):
        if garde(base(o.name)): f=forme(o,inv); f and l.append(f)
    return l
def fondre(l):
    n=np.cumsum([0]+[len(f['V']) for f in l]); return dict(V=np.vstack([f['V'] for f in l]),N=np.vstack([f['N'] for f in l]),F=np.vstack([f['F']+n[i] for i,f in enumerate(l)]),mat=np.concatenate([np.full(len(f['V']),base(f['mat'][f['mi'][0]]) if f['mat'] else '',object) for f in l]),uv=np.vstack([f['uv'] if f['uv'] is not None else np.zeros((len(f['V']),2)) for f in l]))
VR=np.array([[1,0,0],[0,0,1],[0,-1,0.]])  # Blender (z en haut) -> jeu (y en haut)
def habit(f, cache=None, portee=.9, n=96, teintes={}, ombre=1.):  # couleurs et matières de chaque sommet
    V,N,F=f['V'],f['N'],f['F']; sc=L.scene(*(cache if cache is not None else (V,F))); ao=L.occ(V,N,sc,n,portee); p=np.zeros(len(V)); p=L.pointe(V,N,F); c=np.zeros((len(V),3)); m=np.zeros((len(V),4))
    for k in set(f['mat']):
        s=f['mat']==k; h,ru,me,ve,g=teintes.get(k) or MAT.get(k) or MAT['blanc']; b=np.tile(lin(h),(s.sum(),1)); q=p[s][:,None]; ar=np.clip((q-.05)/.16,0,1); cr=np.clip((-q-.03)/.14,0,1); som=(1-ao[s])[:,None]
        if g==2: b=b*(1-.62*np.clip(cr+som*.55,0,1))+lin('#3A1C08')*.62*np.clip(cr+som*.55,0,1); b=b*(1-ar*.5)+lin('#FFE0A0')*ar*.5; ru=ru+.18*np.clip(som+cr,0,1)[:,0]-.04*ar[:,0]
        elif g==1: b=b*(1-ar*.45)+lin('#C87A3E')*ar*.45
        elif g==3: b=b*(1-ar*.35)+lin('#FFF6E6')*ar*.35; k2=np.clip(cr+som*.5,0,1)*.55; b=b*(1-k2)+lin('#7A5638')*k2
        elif g==4: b=b*(1-ar*.12)+1.*ar*.12*(k!='nuit')+b*ar*.12*(k=='nuit')
        c[s]=b; m[s]=np.stack([np.broadcast_to(ru,s.sum()),np.full(s.sum(),me),np.full(s.sum(),ve),np.full(s.sum(),g/8.)],-1)
    return np.hstack([srgb(c),(1-(1-ao)*ombre)[:,None]]),np.clip(m,0,1)
def endroit(l, cache=None):  # une forme retournée se voit de l'intérieur : on compare la place libre des deux côtés
    f=fondre(l); sc=L.scene(*(cache if cache is not None else (f['V'],f['F'])))
    for x in l:
        i=np.random.default_rng(1).choice(len(x['V']),min(400,len(x['V'])),replace=False); V,N=x['V'][i],x['N'][i]; a,b=L.occ(V,N,sc,24,1.2,.006).mean(),L.occ(V,-N,sc,24,1.2,.006).mean()
        g=(np.cross(x['V'][x['F'][:,1]]-x['V'][x['F'][:,0]],x['V'][x['F'][:,2]]-x['V'][x['F'][:,0]])*x['N'][x['F'][:,0]]).sum(1); 
        if np.median(g)<0: x['F']=x['F'][:,::-1]
        if b>a+.02: x['N']=-x['N']; x['F']=x['F'][:,::-1]; print('retourné :',x['nom'],round(a,2),round(b,2))
    return l
def ranger(P, nom, l, cache=None, uv=False, portee=.9, teintes={}, ombre=1., **info):
    endroit(l,cache); f=fondre(l); c,m=habit(f,cache,portee,96,teintes,ombre); return P.ajoute(nom,f['V']@VR.T,f['F'],f['N']@VR.T,col=c,mat=m,uv=f['uv'] if uv else None,**info)
def nu(P, nom, l, uv=False, **info): endroit(l); f=fondre(l); return P.ajoute(nom,f['V']@VR.T,f['F'],f['N']@VR.T,uv=f['uv'] if uv else None,**info)
