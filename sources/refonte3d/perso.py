# pose le coq dans la scène
from outils import *; import matieres as M, coq as K
def poser(pos=(0,0,0), rot=0., ech=1., parent=None, serre=1., lacet=.55, regard=(1.,0.,.05), tout=None):  # tout : une seule matière (statue dorée)
    g = vide('coq', pos, (0,0,rot), ech, parent); m = K.coq(serre, lacet); pl = M.plume(); ch = M.chair(); co = M.corne(); gr = M.corne('#5A3A22','#1E120A','griffe',.3); ec = M.ecailles()
    sous = Mat('sous'); sous = sous.fin(sous.bsdf(Base_Color=sous.n('VertexColor', {'layer_name':'Col'}), Roughness=.9)); pa = M.chair('#A80C12','#5E0208','paupiere')
    for n,t in m.items():
        V,F,C,U,I = t[:5]
        if tout: maille(n,V,F,tout,parent=g); continue
        if n=='plumes': o = maille(n,V,F,pl,C,U,{'iri':I,'met':t[5]},parent=g)
        elif n.startswith('oeil'):
            c = V.mean(0); s = 1 if n.endswith('g') else -1; ca,sa = math.cos(lacet),math.sin(lacet); d = np.array([.62, s*.80, .06]); d = np.array([d[0]*ca-d[1]*sa, d[0]*sa+d[1]*ca, d[2]]); o = maille(n,V-c,F,M.oeil(tuple(d/np.linalg.norm(d))),parent=g,pos=tuple(c))
        elif n.startswith('paup'): o = maille(n,V,F,pa,parent=g); modif(o,'SOLIDIFY',thickness=.0045,offset=1.)
        elif n=='peau': o = maille(n,V,F,sous,C,parent=g)
        else: o = maille(n,V,F,{'crete':ch,'barbillons':ch,'joues':ch,'bec_haut':co,'bec_bas':co}.get(n, gr if n.startswith('griffes') else ec),parent=g)
    return g
