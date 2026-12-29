# Le coq à vraies plumes, en cinq races, et ses portraits. python3 coqs.py embleme | portraits style noms taille échantillons
from base import *; import matieres as M, coq as K
def pelage(q,C,Z=None):
    l=np.clip((C@np.array([.3,.55,.15]))/.55,0,1.)[:,None]; r=np.random.default_rng(3).uniform(.92,1.06,(len(C),1)); H=lambda h:li(hx(h))
    if q=='blanc': return np.clip((H('#B9AE9C')*(1-l**.35)+H('#FFFDF8')*l**.35)*r*1.02,0,1)
    if q=='noir': return np.clip(H('#07070B')*(1-l)+H('#1D2230')*l+C*.05,0,1)
    if q=='gris': return np.clip(H('#23262C')*(1-l**.7)+H('#DADBDD')*l**.7,0,1)
    if q=='blond': return np.clip(H('#7A3E0E')*(1-l**.6)+H('#FFC766')*l**.6,0,1)
    return C
def coq_race(q='roux',pos=(0,0,0),rot=0.,ech=1.,parent=None,serre=1.,lacet=.55,regard=None):
    g=vide('coq',pos,(0,0,rot),ech,parent); m=K.coq(serre,lacet); pl=M.plume(); ch=M.chair(); co=M.corne() if q!='noir' else M.corne('#3A342E','#15110E'); gr=M.corne('#5A3A22','#1E120A','griffe',.3); ec=M.ecailles(); sous=Mat('sous'); sous=sous.fin(sous.bsdf(Base_Color=sous.n('VertexColor',{'layer_name':'Col'}),Roughness=.9)); pa=M.chair('#A80C12','#5E0208','paupiere'); ir={'blanc':0.,'gris':.05,'blond':.12,'noir':1.35}.get(q,1.)
    for n,t in m.items():
        V,F,C,U,I=t[:5]
        if n=='plumes': maille(n,V,F,pl,pelage(q,C),U,{'iri':np.clip(I*ir+(.35 if q=='noir' else 0),0,1),'met':t[5]*(1 if q in('roux','blond') else .2)},parent=g)
        elif n.startswith('oeil'): c=V.mean(0); s=1 if n.endswith('g') else -1; ca,sa=math.cos(lacet),math.sin(lacet); d=np.array([.62,s*.80,.06]); d=np.array([d[0]*ca-d[1]*sa,d[0]*sa+d[1]*ca,d[2]]); maille(n,V-c,F,M.oeil(tuple(d/np.linalg.norm(d))),parent=g,pos=tuple(c))
        elif n.startswith('paup'): modif(maille(n,V,F,pa,parent=g),'SOLIDIFY',thickness=.0045,offset=1.)
        elif n=='peau': maille(n,V,F,sous,pelage(q,C) if C is not None else None,parent=g)
        else: maille(n,V,F,{'crete':ch,'barbillons':ch,'joues':ch,'bec_haut':co,'bec_bas':co}.get(n,gr if n.startswith('griffes') else ec),parent=g)
    return g
RACES=dict(wass='roux',jazil='blanc',momo='noir',samy='gris',hamza='blond')
CIEL=dict(calanque=('table_mountain_2_puresky',62.,1.0,None,.6),chateau=('qwantani_moonrise_puresky',-60.,.25,None,.5),ile=('industrial_sunset_02_puresky',70.,1.0,(1.30,.86,.66),.3))
def portrait(st,q,T,S):
    neuf(); c=CIEL[st]; ciel_hdr(c[0],c[1],c[2],teinte=c[3]); s=bpy.context.scene; s.render.film_transparent=True; roi=q=='roi'
    g=vide('p',(0,0,0),(0,0,-PI/2-.62 if not roi else -PI/2+.34)); coq_race(RACES.get(q,'roux'),parent=g,serre=.85,lacet=-.22 if not roi else .42)
    if roi:
        import cartes3d as C3; f=Fr(); C3.LAC=.42; C3.roi(f,'#5A0810','#B0101C'); import fr_rendu as FR; FR.monter(f,vide('acc',(0,0,0),(0,0,0),1.,g))
    if st=='chateau': aire((-1.6,-2.2,1.5),(0,0,.95),.8,42,'#FFB067'); aire((1.8,1.2,1.8),(0,0,1.),.8,60,'#7FA8FF'); aire((.6,-3.,2.4),(0,0,.95),1.6,14,'#FFE6CC')
    elif st=='ile': aire((-1.8,-2.2,1.7),(0,0,.95),1.,30,'#FFD2A0'); aire((1.8,1.4,1.5),(0,0,1.),.8,70,'#FF8A3C')
    else: aire((-1.8,-2.4,1.9),(0,0,.95),1.2,40,'#FFF1DE'); aire((1.8,1.4,1.8),(0,0,1.),.8,16,'#FFE2B0')
    if roi: cam=camera((0,-3.6,1.10),(.02,0,.945),36/(2*math.tan(math.radians(7.4))))
    else: cam=camera((0,-3.6,1.02),(-.075,0,.935),36/(2*math.tan(math.radians(5.7))))
    outils.VUE='AgX'; rendre(R+'p_%s_%s.png'%(st,q),T,int(T*(1.42 if roi else 1.)),S,c[4]+.15,'AgX - Medium High Contrast',.03)
def embleme(T=1100):
    sys.path.insert(0,'/home/claude/refonte3d/neo'); import bd,habits as H,cv2; from PIL import Image
    neuf(); g=vide('p',(0,0,0),(0,0,PI)); m=K.coq(.9,0.); i=0
    for n,t in m.items(): o=maille(n,t[0],t[1],H.matiere('mat'),col=np.zeros((len(t[0]),3)),parent=g); o['ligne']=100+i; i+=1
    c=camera((0,-8,.62),(-.055,0,.62),50); c.data.type='ORTHO'; c.data.ortho_scale=1.50; P={k:bd.passe(k,'/tmp/e_%s.exr'%k,T*2,T*2) for k in ('norm','geo')}
    N=P['norm'][...,:3]*2-1; N/=np.maximum(np.linalg.norm(N,axis=-1,keepdims=True),1e-6); Z=P['geo'][...,1]*50; A=P['geo'][...,3]>.5; e=np.zeros(A.shape,bool)
    for dy,dx in ((0,1),(1,0)): a=(slice(0,A.shape[0]-dy),slice(0,A.shape[1]-dx)); b=(slice(dy,None),slice(dx,None)); e[a]|=A[a]&A[b]&((np.abs(Z[a]-Z[b])>.011)|((N[a]*N[b]).sum(-1)<.35))
    K_=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1)); e=cv2.dilate(e.astype(np.uint8),K_(1)); n,la,st,_=cv2.connectedComponentsWithStats(e); e=np.isin(la,np.flatnonzero(st[:,4]>90)&~0)&(la>0); a=A&~e; a=cv2.resize(a.astype(np.float32),(T,T),interpolation=cv2.INTER_AREA); Image.fromarray(np.dstack([np.full((T,T,3),255,np.uint8),(a*255).astype(np.uint8)])).save(D+'img/embleme.png'); print('emblème ok')
if __name__=='__main__':
    os.makedirs(D+'img',exist_ok=True)
    if sys.argv[1]=='embleme': embleme()
    else: [portrait(sys.argv[2],q,int(sys.argv[4]),int(sys.argv[5])) for q in sys.argv[3].split(',')]
