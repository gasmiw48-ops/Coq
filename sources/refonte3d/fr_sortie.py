# Les fruits vers le jeu : un petit paquet par fruit (fr-<cle>.bin) + les vignettes ; python3 fr_sortie.py [cles|tout]
import bpy, sys, os, numpy as np; import fr_outils; fr_outils.LEGER=True; import fruits, lumiere as L; from paquet import Paquet, sommets
VR=np.array([[1,0,0],[0,0,1],[0,-1,0.]])
def souder(V,F,c,m):  # sommets en double fusionnés (même place, même couleur, même matière)
    k=np.hstack([np.round(V*2e4),np.round(c*255),np.round(m*255)]).astype(np.int64); _,pr,iv=np.unique(k,axis=0,return_index=True,return_inverse=True); iv=iv.ravel(); F=iv[F]; ok=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2]); return V[pr],F[ok],c[pr],m[pr]
def alleger(p,but):  # moins de triangles là où la forme est lisse, la peinture suit
    V,F,c,m=p['V'],p['F'],p['c'],p['m']; n=len(F)
    if n<=but or n<220 or p.get('mince'): return p
    me=bpy.data.meshes.new('x'); me.from_pydata(V.tolist(),[],F.tolist()); me.update(); o=bpy.data.objects.new('x',me); bpy.context.scene.collection.objects.link(o); d=o.modifiers.new('d','DECIMATE'); d.ratio=max(.12,but/n); d.use_collapse_triangulate=True
    q=me.color_attributes.new('q','FLOAT_COLOR','POINT'); q.data.foreach_set('color',np.hstack([c,m[:,:1]]).astype(np.float32).ravel()); w=me.color_attributes.new('w','FLOAT_COLOR','POINT'); w.data.foreach_set('color',np.hstack([m[:,1:4],np.ones((len(m),1))]).astype(np.float32).ravel())
    dg=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(dg).to_mesh(); e.calc_loop_triangles(); V2=np.zeros(len(e.vertices)*3,np.float32); e.vertices.foreach_get('co',V2); T=np.zeros(len(e.loop_triangles)*3,np.int32); e.loop_triangles.foreach_get('vertices',T); a=np.zeros(len(e.vertices)*4,np.float32); b=a.copy(); e.color_attributes['q'].data.foreach_get('color',a); e.color_attributes['w'].data.foreach_get('color',b); a,b=a.reshape(-1,4),b.reshape(-1,4); bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
    return dict(V=V2.reshape(-1,3).astype(float),F=T.reshape(-1,3),c=np.clip(a[:,:3],0,1).astype(float),m=np.clip(np.hstack([a[:,3:4],b[:,:3]]),0,1).astype(float))
def lisse(V,F,N,ang=.55):  # une arête franche reste franche
    fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); fn/=np.maximum(np.linalg.norm(fn,axis=1,keepdims=True),1e-12); return fn
def dedans(V,F,N,sc,rng):
    i=rng.choice(len(V),min(300,len(V)),replace=False); return L.occ(V[i],N[i],sc,24,1.2,.006).mean(),L.occ(V[i],-N[i],sc,24,1.2,.006).mean()
def orienter(V,F,sc,rng):  # chaque morceau regarde dehors : par son volume s'il est fermé, sinon du côté où il y a de la place
    import bmesh; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
    bm=bmesh.new(); v=[bm.verts.new(x) for x in V.tolist()]; ok=[]
    for i,t in enumerate(F.tolist()):
        try: bm.faces.new([v[a] for a in t]); ok.append(i)
        except ValueError: pass
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.verts.index_update(); F=np.array([[a.index for a in q.verts] for q in bm.faces]); bm.free()
    n,l=cc(coo_matrix((np.ones(len(F)*2),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),shape=(len(V),len(V))),False); lf=l[F[:,0]]; N=sommets(V,F); E=np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); u,iv,nb=np.unique(E,axis=0,return_inverse=True,return_counts=True); bord=(nb[iv.ravel()]!=2).reshape(3,-1).any(0)
    for k in np.unique(lf):
        s=lf==k; G=F[s]; c=V[G.ravel()].mean(0)
        if bord[s].mean()<.02: bon=np.einsum('ij,ij->',V[G[:,0]]-c,np.cross(V[G[:,1]]-c,V[G[:,2]]-c))>0
        else:
            w=np.unique(G); w=rng.choice(w,min(160,len(w)),replace=False); bon=L.occ(V[w],N[w],sc,48,30.,.005).mean()+.004>=L.occ(V[w],-N[w],sc,48,30.,.005).mean()  # le dehors, c'est là où les rayons s'échappent
        if not bon: F[s]=G[:,::-1]
    return F
def fruit(k,maxi=15000):
    f=fruits.F[k](); tot=sum(len(p['F']) for p in f.o); rng=np.random.default_rng(1); O=[]
    for p in f.o:
        n=len(p['F']); V,F,c,m=souder(p['V'],p['F'],p['c'],p['m']) if n else (p['V'],p['F'],p['c'],p['m']); O.append(alleger(dict(V=V,F=F,c=c,m=m,mince=p.get('mince')),int(n*min(1,maxi/tot)**(1.15 if n>1500 else .85))))
    n0=np.cumsum([0]+[len(p['V']) for p in O]); VV=np.vstack([p['V'] for p in O]); FF=np.vstack([p['F']+n0[i] for i,p in enumerate(O)]); sc=L.scene(VV,FF); NN=[]; F2=[]
    for i,p in enumerate(O): F=orienter(p['V'],p['F'],sc,rng); NN.append(sommets(p['V'],F)); F2.append(F+n0[i])
    for i,p in enumerate(O):  # une pointe trop fine n'a pas de normale : elle prend celle du point voisin
        n=np.linalg.norm(NN[i],axis=1)>.5
        if not n.all() and n.any(): from scipy.spatial import cKDTree; NN[i][~n]=NN[i][n][cKDTree(p['V'][n]).query(p['V'][~n])[1]]
    N=np.vstack(NN); F=np.vstack(F2); c=np.vstack([p['c'] for p in O]); m=np.vstack([p['m'] for p in O]); ao=L.occ(VV,N,sc,96,.9); cl=np.concatenate([np.full(len(p['V']),bool(q.get('clair'))) for p,q in zip(O,f.o)]); ao=np.where(cl,np.maximum(ao,.82),ao); an=getattr(f,'ang',0.)
    P=Paquet(); W=VV[:]; P.ajoute('fr_'+k,W@VR.T,F,N@VR.T,col=np.hstack([c,ao[:,None]]),mat=np.clip(m,0,1))
    for p in f.v:
        if hasattr(f,'vitre'): from fr_outils import hx; p['c'][:]=hx(f.vitre[0]); p['m'][:,0]=f.vitre[1]
    for nom,l in (('fr_%s_e'%k,f.e),('fr_%s_v'%k,f.v)):
        if not l: continue
        q=np.cumsum([0]+[len(p['V']) for p in l]); V=np.vstack([p['V'] for p in l]); G=np.vstack([p['F']+q[i] for i,p in enumerate(l)]); M=np.vstack([p['m'] for p in l]); P.ajoute(nom,V@VR.T,G,col=np.hstack([np.vstack([p['c'] for p in l]),np.clip(M[:,:1]/1.6,0,1)]))
    A=np.vstack([p['V'] for p in f.o+f.e+f.v]); P.ecrire('jeu/fr-%s.bin'%k,info={'fr_'+k:dict(angle=round(an,3),bas=round(float(A[:,2].min()),3),haut=round(float(A[:,2].max()),3),large=round(float(np.percentile(np.hypot(A[:,0],A[:,1]),99.5)),3))})
if __name__=='__main__':
    a=sys.argv[1] if len(sys.argv)>1 else 'tout'
    for k in (list(fruits.F) if a=='tout' else a.split(',')): fruit(k)
