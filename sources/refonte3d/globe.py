# LE GLOBE DU JEU EN LIGNE : une mappemonde de cabinet, mers d'émail bleu, terres de laiton en relief, monture et pied tournés.
# Des fils de lumière relient des villes : les joueurs, chacun chez soi, à la même table.
import json, sys
from sortie import *; from outils import *
from mathutils import Vector
import sortie; _t2=sortie._t
R=.375; ZC=.690; PENTE=math.radians(23.4)
def sur(lon,lat,r=R): a,b=math.radians(lon),math.radians(lat); return np.array([r*math.cos(b)*math.sin(a),-r*math.cos(b)*math.cos(a),r*math.sin(b)])   # longitude 0 : face à nous (-y)
def terres(par, mat, h=.012, fin=.085):
    """chaque terre : une plaque bombée, assez découpée pour suivre la sphère, avec un bord arrondi"""
    import bmesh; from mathutils.geometry import tessellate_polygon
    for t in json.load(open(ICI+'terres.json')):
        b=[[Vector((x,y,0)) for x,y in q] for q in [t['e']]+t['t']]; pl=[p for q in b for p in q]; tr=tessellate_polygon(b); bm=bmesh.new(); vs=[bm.verts.new(p) for p in pl]
        for f in tr:
            try: bm.faces.new([vs[i] for i in f])
            except ValueError: pass
        for _ in range(7):
            e=[x for x in bm.edges if np.linalg.norm(sur(*x.verts[0].co[:2],1.)-sur(*x.verts[1].co[:2],1.))>fin*2.1]
            if not e: break
            bmesh.ops.subdivide_edges(bm,edges=e,cuts=1); bmesh.ops.triangulate(bm,faces=bm.faces[:])
        bm.verts.index_update(); V=[]; F=[]; bord=[e for e in bm.edges if len(e.link_faces)==1]; ib={v for e in bord for v in e.verts}
        for v in bm.verts: V.append(sur(v.co.x,v.co.y,R+(h*.62 if v in ib else h)))
        n=len(V); jupe={}; 
        for v in ib: jupe[v]=len(V); V.append(sur(v.co.x,v.co.y,R-.004))
        for f in bm.faces:
            i=[v.index for v in f.verts]; a,b_,c=[np.array(V[k]) for k in i]; F.append(i if np.dot(np.cross(b_-a,c-a),a)>0 else i[::-1])
        for e in bord:
            a,b_=e.verts; q=[a.index,b_.index,jupe[b_],jupe[a]]; A,B_,C=[np.array(V[k]) for k in q[:3]]; m=e.link_faces[0].calc_center_median(); ext=A-sur(m.x,m.y,R); q=q if np.dot(np.cross(B_-A,C-A),ext)>0 else q[::-1]; F+= [[q[0],q[1],q[2]],[q[0],q[2],q[3]]]
        bm.free(); maille('terre',np.array(V),np.array(F),mat,parent=par)
VILLES=[(5.4,43.3),(-73.9,40.7),(-46.6,-23.5),(55.4,25.2),(139.7,35.7),(-17.4,14.7),(103.8,1.3),(3.05,36.75),(28.,-26.2),(151.2,-33.9)]   # Marseille d'abord
LIENS=[(0,1),(0,3),(0,5),(5,2),(3,6),(6,4),(1,2),(0,8),(6,9)]
def arc(a,b,n=22):
    A,B=sur(*a,1.),sur(*b,1.); o=math.acos(max(-1,min(1,float(A@B)))); P=[]
    for t in np.linspace(0,1,n): d=(math.sin((1-t)*o)*A+math.sin(t*o)*B)/math.sin(o); P.append(d*(R+.012+(.045+.16*o/3.14)*math.sin(math.pi*t)**.8))
    return P
def main(f):
    neuf(); B=D.matieres(); P=Paquet(); mer=vide('g')
    # la boule : des mers d'émail
    V,F=_t2([(math.sin(a)*R+.0001,-math.cos(a)*R) for a in np.linspace(0,math.pi,34)],56); maille('mer',V,F,B.nuit,parent=mer); terres(mer,B.or_)
    # les méridiens : un filet gravé, deux fois
    l=recolter(mer); ranger(P,'globe_boule',l,portee=.10,ombre=.75,teintes={'nuit':('#0E4F9E',.26,0.,1.,4),'or':('#FFC34D',.17,1.,0.,2)})
    # les villes et les fils : lumière pure. u : où l'on est sur le fil ; v : quel fil
    q=vide('v'); V0,F0=_t2([(0.0001,1)]+[(math.sin(a),math.cos(a)) for a in np.linspace(.5,math.pi-.5,5)]+[(0.0001,-1)],10); Vs=[];Fs=[];U=[];k=0
    for i,(lo,la) in enumerate(VILLES): r=.024 if i==0 else .016; Vs.append(V0*r+sur(lo,la,R+.014)); Fs.append(tri(F0)+k); k+=len(V0); U.append(np.tile([2.,i/len(VILLES)],(len(V0),1)))
    for j,(a,b) in enumerate(LIENS):
        C=np.array(arc(VILLES[a],VILLES[b])); T=np.gradient(C,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); N=C/np.linalg.norm(C,axis=1,keepdims=True); S=np.cross(T,N); S/=np.linalg.norm(S,axis=1,keepdims=True); N=np.cross(S,T); m=6; an=np.arange(m)/m*2*np.pi; e=.0062
        W=(C[:,None]+e*(np.cos(an)[None,:,None]*S[:,None]+np.sin(an)[None,:,None]*N[:,None])).reshape(-1,3); ix=np.arange(len(W)).reshape(-1,m); jx=np.roll(ix,-1,1); G=np.stack([ix[:-1],jx[:-1],jx[1:],ix[1:]],-1).reshape(-1,4); Vs.append(W); Fs.append(tri(G)+k); k+=len(W); U.append(np.stack([np.repeat(np.linspace(0,1,len(C)),m),np.full(len(W),(j+.5)/len(LIENS))],-1))
    V=np.vstack(Vs); F=np.vstack(Fs); P.ajoute('globe_fils',V@VR.T,F,uv=np.vstack(U))
    # la monture : un arc de laiton gradué du pôle au pôle, penché comme la Terre ; le pied tourné, en noyer
    m=vide('m'); g2=vide('i',(0,0,ZC),(0,PENTE,0),parent=m); RA=R+.052
    pts=[]; nb=30
    for i in range(nb+1): a=math.radians(-90+180*i/nb); pts.append((RA*math.cos(a),0,RA*math.sin(a)))
    W=[];n=len(pts); sec=np.array([(-.016,-.024),(.016,-.024),(.020,0.),(.016,.024),(-.016,.024),(-.012,0.)])
    for x,_,z in pts: d=np.array([x,0,z])/RA; W+= [d*(RA+a)+np.array([0,b,0]) for a,b in sec]
    ix=np.arange(len(W)).reshape(n,6); jx=np.roll(ix,-1,1); G=np.stack([ix[:-1],ix[1:],jx[1:],jx[:-1]],-1).reshape(-1,4); maille('arc',np.array(W),G,B.laiton,parent=g2)
    for s in (1,-1): V,F=tour(arrondir([(.0001,.0),(.030,.0),(.036,.018),(.022,.034),(.030,.052),(.020,.072),(.0001,.078)],.008,4),24); V=V.copy(); V[:,2]=s*(RA-.006+V[:,2]); maille('pole',V,F if s>0 else F[:,::-1],B.or_,parent=g2); V,F=tour([(.012,R-.01),(.012,RA)],12); V=V.copy(); V[:,2]*=s; maille('axe',V,F if s>0 else F[:,::-1],B.or_,parent=g2)
    perles('graduation',[(RA*math.cos(a)*1.052,0,RA*math.sin(a)*1.052) for a in np.radians(np.arange(-75,76,15))],.0075,B.or_,g2)
    # le pied : il rejoint l'arc par-dessous
    bas=ZC-(RA+.006)
    V,F=tour(arrondir([(.0001,0),(.300,0),(.300,.028),(.262,.052),(.215,.060),(.150,.080),(.075,.112),(.046,.150),(.060,.178),(.046,.200),(.040,bas-.022),(.0001,bas-.022)],.014,5),56); maille('pied',V,F,B.bois2,parent=m)
    for z,r in ((.030,.292),(.060,.212),(.178,.062)): V,F=tour(arrondir([(r-.02,z-.011),(r+.006,z-.011),(r+.012,z),(r+.006,z+.011),(r-.02,z+.011)],.005,4),48); maille('bague',V,F,B.or_,parent=m)
    V,F=tour(arrondir([(.0001,bas-.034),(.048,bas-.034),(.060,bas-.014),(.050,bas+.012),(.0001,bas+.016)],.008,4),28); maille('coupelle',V,F,B.laiton,parent=m)
    a=recolter(m); v=fondre(a+[dict(x,V=x['V']+np.array([0,0,ZC])) for x in l if x['nom'].startswith('mer')]); ranger(P,'globe_pied',a,(v['V'],v['F']),portee=.35)
    return P.ecrire(f,info=dict(globe=dict(R=R,z=ZC,p=PENTE,villes=len(VILLES),liens=len(LIENS))))
if __name__=='__main__': main(sys.argv[1] if len(sys.argv)>1 else ICI+'jeu/globe.bin')
