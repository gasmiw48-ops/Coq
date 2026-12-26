# Occlusion ambiante par sommet (rayons embree) et usure des arêtes
import numpy as np
def scene(V, F):
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    s=rs.EmbreeScene(); TriangleMesh(s,np.asarray(V,np.float32)[np.asarray(F)].astype(np.float32)); return s
def rayons(n):  # directions réparties en cosinus
    i=np.arange(n)+.5; r=np.sqrt(i/n); a=i*2.399963; return np.stack([r*np.cos(a),r*np.sin(a),np.sqrt(np.maximum(0,1-r*r))],-1)
def occ(V, N, sc, n=64, portee=.8, eps=.004, puiss=1., double=False):
    V=np.asarray(V,np.float32); N=np.asarray(N,np.float32); D=rayons(n).astype(np.float32); t=np.where(np.abs(N[:,:1])>.8,[[0,1.,0]],[[1.,0,0]]); T=np.cross(N,t); T/=np.maximum(np.linalg.norm(T,axis=1,keepdims=True),1e-9); B=np.cross(N,T); o=np.zeros(len(V))
    for i in range(0,len(V),20000):
        s=slice(i,i+20000); d=(D[None,:,0,None]*T[s][:,None]+D[None,:,1,None]*B[s][:,None]+D[None,:,2,None]*N[s][:,None]).reshape(-1,3).astype(np.float32); p=np.repeat(V[s]+N[s]*eps,n,0).astype(np.float32); h=sc.run(p,d,query='DISTANCE').reshape(-1,n); o[s]=(np.clip(1-h/portee,0,1)**.7*(h<portee)).mean(1)
    return np.clip(1-o,0,1)**puiss
def pointe(V, N, F):  # >0 : arête qui dépasse, <0 : creux
    E=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); E=np.vstack([E,E[:,::-1]]); d=V[E[:,1]]-V[E[:,0]]; l=np.maximum(np.linalg.norm(d,axis=1),1e-9); k=-(d/l[:,None]*N[E[:,0]]).sum(1); s=np.bincount(E[:,0],k,len(V)); c=np.bincount(E[:,0],minlength=len(V)); return s/np.maximum(c,1)
