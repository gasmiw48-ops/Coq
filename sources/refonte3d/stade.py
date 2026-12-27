# LE STADE : tribunes bleues et blanches, grand toit blanc en vagues, projecteurs, drapeaux et fumigènes,
# vus de la caméra du menu et rangés comme les ciels (fond.py) : une image au-dessus de l'horizon, une bande dessous.
# Aucun logo, aucune devise, aucun sponsor de club : les panneaux ne parlent que du jeu.
import sys; from outils import *; import cv2; from PIL import Image, ImageDraw, ImageFont
A,B,YC,EX=62.,48.,2.,3.2; CAM=(0.,-50.,4.4); PI=math.pi; rng=np.random.default_rng(13)
CADRES={'tel':(-21,21,0,20,48),'pc':(-48,48,0,20,40)}
def brut(t,o): c,s=np.cos(t),np.sin(t); return np.stack([(A+o)*np.sign(c)*np.abs(c)**(2/EX),YC+(B+o)*np.sign(s)*np.abs(s)**(2/EX)],-1)
_t=np.linspace(-.35,PI+.35,24001); _p=brut(_t,0.); _l=np.degrees(np.arctan2(_p[:,0],_p[:,1]-CAM[1])); _g=(np.abs(_l)<57)&(_p[:,1]>CAM[1]+8); _t,_p=_t[_g],_p[_g]; _s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(_p,axis=0),axis=1))]; LONG=_s[-1]; MIL=np.interp(PI/2,_t,_s)
def pt(s,o): return brut(np.interp(s,_s,_t),o)          # s : longueur le long de la ligne
def vers(s): d=pt(s+.05,0.)-pt(s-.05,0.); d/=np.linalg.norm(d,axis=-1,keepdims=True); n=np.stack([d[...,1],-d[...,0]],-1); return np.where((n*(np.array([0,YC])-pt(s,0.))).sum(-1,keepdims=True)>0,n,-n),d   # vers la pelouse, et le long
def nappe(nom,prof,s,mat,col=None,lisse=False,uvs=1.,z=None):
    P=np.array(prof,float); m,n=len(P),len(s); V=np.zeros((m,n,3)); 
    for i,(o,h) in enumerate(P): V[i,:,:2]=pt(s,o); V[i,:,2]=h if z is None else h+z[i]
    i=np.arange(m*n).reshape(m,n); F=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4); uv=np.stack([np.tile(-s/uvs,m),np.repeat(np.linspace(0,1,m),n)],-1); return maille(nom,V.reshape(-1,3),F,mat,None if col is None else np.asarray(col).reshape(-1,3),uv,lisse=lisse)
def attrib(m,nom='Col'): return m.n('Attribute',{'attribute_name':nom}).outputs[0]
def mat_col(nom,rug=.8,emi=0.): m=Mat(nom); c=attrib(m); return m.fin(m.bsdf(Base_Color=c,Roughness=rug,Emission_Color=c,Emission_Strength=emi))
def uni(nom,c,rug=.7,emi=0.,ce=None): m=Mat(nom); return m.fin(m.bsdf(Base_Color=c,Roughness=rug,Emission_Color=ce or c,Emission_Strength=emi))
H=lambda c:np.array(hexa(c,False))
BLEU,CIEL_,BLANC,NUIT=H('#1B5FB8'),H('#3FB2EA'),H('#EEF3FA'),H('#0E1A44')
# ---------- les panneaux lumineux ----------
def bande(fichier,mots,l,h,taille):
    im=Image.new('RGB',(l,h)); d=ImageDraw.Draw(im); f=ImageFont.truetype(ICI+'polices/titre.ttf',taille); x=0; k=0
    while x<l:
        t,fond,enc=mots[k%len(mots)]; w=int(d.textlength(t,font=f))+int(h*2.2); d.rectangle((x,0,x+w,h),fill=fond); d.text((x+w/2,h*.52),t,font=f,fill=enc,anchor='mm'); x+=w; k+=1
    im.save(fichier); return fichier
def mat_image(nom,f,force): m=Mat(nom); im=bpy.data.images.load(f); u=m.n('TexCoord').outputs['UV']; t=m.n('TexImage',{'image':im,'extension':'REPEAT'},Vector=u).outputs[0]; return m.fin(m.n('Emission',Color=t,Strength=force))
# ---------- les gens ----------
def gens(P,N,D,col,peau,haut,bras):  # P : pieds ; N : vers la pelouse ; D : le long ; un corps, une tête, parfois des bras levés
    n=len(P); a=np.arange(6)/6*2*PI; Z=np.array([0,0,1.]); base=[]; 
    for z,rx,ry in ((0,.21,.15),(.34,.25,.17),(.60,.22,.14),(.70,.07,.07)): base.append(np.stack([rx*np.cos(a),ry*np.sin(a),np.full(6,z)],-1))
    T=np.concatenate(base); i=np.arange(24).reshape(4,6); j=np.roll(i,-1,1); Ft=np.stack([i[:-1],j[:-1],j[1:],i[1:]],-1).reshape(-1,4)
    b=np.linspace(0,PI,5)[1:-1]; Te=np.concatenate([np.stack([.115*np.sin(q)*np.cos(a),.12*np.sin(q)*np.sin(a),np.full(6,.86-.14*np.cos(q))],-1) for q in b]+[np.array([[0,0,.72],[0,0,1.0]])]); k=np.arange(18).reshape(3,6); l=np.roll(k,-1,1); Fh=np.concatenate([np.stack([k[:-1],l[:-1],l[1:],k[1:]],-1).reshape(-1,4),np.array([[18,2,1,0],[18,4,3,2],[18,0,5,4],[19,12,13,14],[19,14,15,16],[19,16,17,12]])])
    def poser(M,F,sel,C):
        q=np.where(sel)[0]; V=P[q][:,None]+(D[q][:,None]*M[None,:,0:1]+N[q][:,None]*M[None,:,1:2]+Z*M[None,:,2:3])*haut[q][:,None,None]; f=(F[None]+(np.arange(len(q))*len(M))[:,None,None]).reshape(-1,4); return V.reshape(-1,3),f,np.repeat(C[q],len(M),0)
    tous=np.ones(n,bool); L=[poser(T,Ft,tous,col),poser(Te,Fh,tous,peau)]
    for s in (-1,1):
        M=np.array([[s*.20,0,.56],[s*.27,0,.52],[s*.27,.06,.56],[s*.36,.02,1.08],[s*.43,.02,1.05],[s*.41,.08,1.08]]); L.append(poser(M,np.array([[0,1,4,3],[1,2,5,4],[2,0,3,5]]),bras,col))
    V,F,C=[],[],[]; o=0
    for v,f,c in L: V.append(v); F.append(f+o); C.append(c); o+=len(v)
    F=np.concatenate(F); return np.concatenate(V),F,np.concatenate(C)
def stade():
    s=np.arange(0,LONG,.8); beton=uni('beton','#5B6A8C',.9); 
    # l'anneau autour de la pelouse et les panneaux
    f1=bande('/tmp/leds.png',[('LE JEU DU COQ','#0B1440','#FFFFFF'),('BY WASS','#1C86D6','#FFFFFF'),('TOC TOC TOC','#F4F7FC','#12205A'),('COQ !','#F2A81E','#141A40'),('LE JEU DU COQ','#1C86D6','#FFFFFF'),('MARSEILLE','#0B1440','#8FD6FF')],4096,96,74)
    nappe('leds',[(2.2,.04),(2.2,1.12)],s,mat_image('leds',f1,1.25),uvs=48.); nappe('dos',[(2.25,0.),(2.6,1.12),(2.9,0.)],s,uni('dos','#1A2342'))
    f2=bande('/tmp/ruban.png',[('LE JEU DU COQ','#07103A','#BFE3FF'),('ALLEZ LE COQ','#07103A','#FFFFFF')],4096,64,46)
    G=[(5.2,1.35,13,.88,.34),(18.6,7.4,18,.86,.50)]; sf=np.arange(0,LONG,.5)
    P,N,D,C,K,Hh,Br=[],[],[],[],[],[],[]; fin=[]
    for g,(o0,z0,n,dt,dz) in enumerate(G):
        prof=[]
        for i in range(n): prof+= [(o0+i*dt,z0+i*dz),(o0+(i+1)*dt,z0+i*dz),(o0+(i+1)*dt,z0+(i+1)*dz)]
        fin.append(prof[-1]); bloc=np.floor((sf-MIL)/11.5+.5).astype(int); c=np.where((bloc%2==0)[:,None],BLEU*.75,BLANC*.62); col=np.tile(c,(len(prof),1,1)); alle=np.abs((sf-MIL)/11.5+.5-np.round((sf-MIL)/11.5+.5))*11.5<.55; col[:,alle]=H('#8D99B4')*.8; nappe('gradins%d'%g,prof,sf,mat_col('gradins%d'%g,.7,.02),col)
        nappe('mur%d'%g,[(o0,0. if g==0 else fin[0][1]),(o0,z0)],s,uni('mur%d'%g,'#1B2A5E',.6))
        for i in range(n):
            q=np.arange(rng.uniform(0,.6),LONG,.60); q=q+rng.uniform(-.10,.10,len(q)); a=np.abs((q-MIL)/11.5+.5-np.round((q-MIL)/11.5+.5))*11.5; q=q[(a>.75)&(rng.random(len(q))<.95)]; b=np.floor((q-MIL)/11.5+.5).astype(int); xy=pt(q,o0+i*dt+.42); nn,dd=vers(q)
            P.append(np.c_[xy,np.full(len(q),z0+i*dz)]); N.append(np.c_[nn,np.zeros(len(q))]); D.append(np.c_[dd,np.zeros(len(q))]); r=rng.random(len(q)); 
            # chaque bloc a sa couleur, et une vague traverse la tribune
            vague=np.sin((q-MIL)/9.+i*.42+g*1.7)>.15; pb=np.where(vague,.74,.12); cl=np.where((r<pb)[:,None],BLANC,np.where((r<pb+.55*(1-pb))[:,None],CIEL_,np.where((r<pb+.88*(1-pb))[:,None],BLEU,H('#F08A2A')))); C.append(cl*rng.uniform(.62,1.,(len(q),1))); K.append(H('#E8B48E')*rng.uniform(.35,1.05,(len(q),1))); Hh.append(rng.uniform(.92,1.12,len(q))); Br.append(rng.random(len(q))<.22)
    P,N,D,C,K,Hh,Br=[np.concatenate(x) for x in (P,N,D,C,K,Hh,Br)]; V,F,Co=gens(P,N,D,C,K,Hh,Br); maille('foule',V,F,mat_col('foule',.85,.05),Co); print('GENS',len(P),'faces',len(F),flush=True)
    o1,z1=fin[0]; nappe('ruban',[(o1+.02,z1+.25),(o1+.02,z1+1.35)],s,mat_image('ruban',f2,1.1),uvs=70.); nappe('anneau',[(o1,z1),(o1,z1+.25)],s,uni('anneau','#E8EEF6',.5)); nappe('anneau2',[(o1+.02,z1+1.35),(o1+.9,z1+1.5),(18.6,7.4)],s,uni('anneau2','#D5DEEC',.5))
    # le fond des tribunes, dans l'ombre du toit
    nappe('fond',[(fin[1][0]+.2,fin[1][1]-.5),(fin[1][0]+1.6,fin[1][1]+3.2)],s,uni('fond','#16224E',.8,.10,'#2C4C9A'))
    # le grand toit blanc : une nappe qui ondule tout autour
    R=np.array([(36.4,17.4),(34.5,19.2),(30.,20.9),(24.,21.7),(17.,21.3),(11.,19.9),(6.6,18.0)]); k=np.linspace(0,len(R)-1,40); from scipy.interpolate import CubicSpline; pr=CubicSpline(np.arange(len(R)),R)(k); e=np.linspace(0,1,40)
    def onde(q): x=q-MIL; return 2.15*np.sin(x*2*PI/35.+.9)+.60*np.sin(x*2*PI/17.5+1.9)
    st=np.arange(0,LONG,.4); z=np.array([onde(st)*t**1.35 for t in e]); m=Mat('toile'); u=m.n('SeparateXYZ',Vector=m.n('TexCoord').outputs['UV']).outputs[1]; ce=m.rampe(u,(0.,'#2C5FB4'),(.45,'#8FC0F0'),(.85,'#F2F8FF'),(1.,'#FFFFFF')); nappe('toit',pr,st,m.fin(m.bsdf(Base_Color='#F1F5FB',Roughness=.6,Emission_Color=ce,Emission_Strength=.42)),lisse=True,z=z)
    acier=uni('acier','#DCE6F4',.35,.10,'#BFD8FF')
    def tube(nom,Q,r,mat,n=7):
        Q=np.asarray(Q,float); d=np.gradient(Q,axis=0); d/=np.linalg.norm(d,axis=1)[:,None]+1e-9; h=np.array([0,0,1.]); a=np.cross(d,h); a/=np.linalg.norm(a,axis=1)[:,None]+1e-9; b=np.cross(a,d); t=np.arange(n)/n*2*PI; V=Q[:,None]+r*(np.cos(t)[None,:,None]*a[:,None]+np.sin(t)[None,:,None]*b[:,None]); i=np.arange(len(Q)*n).reshape(-1,n); j=np.roll(i,-1,1); return V.reshape(-1,3),np.stack([i[:-1],j[:-1],j[1:],i[1:]],-1).reshape(-1,4)
    def tas(nom,L,mat,**kw):
        V,F=[],[]; o=0
        for v,f in L: V.append(v); F.append(f+o); o+=len(v)
        return maille(nom,np.concatenate(V),np.concatenate(F),mat,**kw)
    L=[]
    for q in np.arange(2.,LONG-1,5.5): L.append(tube('',np.array([[*pt(np.array([q]),o)[0],h+onde(q)*t**1.35-.16] for (o,h),t in zip(pr[::2],e[::2])]),.10,None,6))
    for j in (13,26): L.append(tube('',np.c_[pt(st[::3],pr[j,0]),pr[j,1]+onde(st[::3])*e[j]**1.35-.2],.09,None,6))
    tas('arceaux',L,acier); lv=np.c_[pt(st[::2],pr[-1,0]),pr[-1,1]+onde(st[::2])]; tas('levre',[tube('',lv,.24,None,9)],acier)
    # les projecteurs, serrés par quatre sous le bord du toit
    L=[]; L2=[]
    for q in np.arange(3.5,LONG-2,8.25):
        for dx in (-1.65,-.55,.55,1.65):
            c=pt(np.array([q+dx]),pr[-1,0]-.35)[0]; nn,dd=vers(np.array([q+dx])); h=pr[-1,1]+onde(q+dx)-.55; n3=np.array([*nn[0],-.42]); n3/=np.linalg.norm(n3); d3=np.array([*dd[0],0.]); u3=np.cross(n3,d3); a=np.arange(12)/12*2*PI; O=np.array([*c,h]); r=.36; an=O+r*(np.cos(a)[:,None]*d3+np.sin(a)[:,None]*u3); V=np.concatenate([an+n3*.12,[O+n3*.12]]); L.append((V,np.stack([np.full(12,12),np.arange(12),np.roll(np.arange(12),-1)],-1))); an2=O+(r+.08)*(np.cos(a)[:,None]*d3+np.sin(a)[:,None]*u3); V2=np.concatenate([an2+n3*.10,an2-n3*.30]); i=np.arange(12); L2.append((V2,np.stack([i,np.roll(i,-1),np.roll(i,-1)+12,i+12],-1)))
    tas('lampes',L,uni('lampes','#FFFFFF',.5,26.,'#EAF3FF'),lisse=False); tas('boites',L2,uni('boites','#27345E',.5),lisse=False)
    # les drapeaux
    L=[]; Cf=[]; Lm=[]
    for _ in range(190):
        g,(o0,z0,n,dt,dz)=list(enumerate(G))[int(rng.random()<.45)]; i=rng.integers(1,n-3); q=rng.uniform(4,LONG-4); nn,dd=vers(np.array([q])); O=np.array([*pt(np.array([q]),o0+i*dt+.3)[0],z0+i*dz+.8]); d3=np.array([*dd[0],0.])*rng.choice([-1,1]); inc=rng.uniform(-.35,.35); up=np.array([0,0,1.])*math.cos(inc)+d3*math.sin(inc); w,h=rng.uniform(1.7,3.1),rng.uniform(1.1,1.9); m=rng.uniform(1.6,2.6); X,Y=np.meshgrid(np.linspace(0,1,16),np.linspace(0,1,7)); ph=rng.uniform(0,6.28); on=np.sin(X*7.5+ph+Y*.8)*.22*X**.6; n3=np.array([*nn[0],0.]); V=O+up*(m+Y[...,None]*h)+d3*(X[...,None]*w)+n3*(on[...,None]+.1)-np.array([0,0,1.])*(X[...,None]**1.6*.30); k=np.arange(112).reshape(7,16); L.append((V.reshape(-1,3),np.stack([k[:-1,:-1],k[:-1,1:],k[1:,1:],k[1:,:-1]],-1).reshape(-1,4)))
        ty=rng.integers(5); c1,c2=[(BLANC,CIEL_),(CIEL_,BLANC),(BLEU,BLANC),(CIEL_,CIEL_),(BLANC,H('#F08A2A'))][ty]; cc=np.where(((X>.5) if ty%2 else (Y>.5))[...,None],c1,c2); Cf.append(cc.reshape(-1,3)*(.80+.25*np.cos(X*7.5+ph+Y*.8)).reshape(-1,1)); Lm.append(tube('',np.array([O-up*.3,O+up*(m*.5),O+up*(m+h+.1)]),.035,None,5))
    V,F=[],[]; o=0
    for v,f in L: V.append(v); F.append(f+o); o+=len(v)
    maille('drapeaux',np.concatenate(V),np.concatenate(F),mat_col('drapeaux',.8,.10),np.concatenate(Cf)); tas('mats',Lm,acier)
    # la nuit qui tombe
    w=bpy.context.scene.world.node_tree; w.nodes.clear(); m=Mat.__new__(Mat); m.t=w; m.o=w.nodes.new('ShaderNodeOutputWorld'); z=m.n('SeparateXYZ',Vector=m.n('TexCoord').outputs['Generated']).outputs[2]; c=m.rampe(z,(0.,'#C46A94'),(.15,'#8A5CB4'),(.22,'#4F4BAA'),(.34,'#232E80'),(.6,'#0D1748')); w.links.new(m.n('Background',Color=c,Strength=.62).outputs[0],m.o.inputs[0])
    soleil((-.25,-1.,.95),2.5,'#F2F5FF',6.); soleil((.55,-.7,.55),.9,'#BFD8FF',8.)
    aire((0,20,2),(0,60,12),70,5200,'#CFE8C8')
def vue(k,la0,la1,l,h):
    lo0,lo1=CADRES[k][:2]; c=bpy.data.cameras.new('cam'); c.type='PANO'; c.panorama_type='EQUIRECTANGULAR'; c.longitude_min,c.longitude_max,c.latitude_min,c.latitude_max=[math.radians(x) for x in (lo0,lo1,la0,la1)]; o=bpy.data.objects.new('cam',c); o.location=CAM; o.rotation_euler=(PI/2,0,0); lier(o); s=bpy.context.scene; s.camera=o; s.render.resolution_x,s.render.resolution_y=l,h
def tirer(f,ech,alpha=False):
    s=bpy.context.scene; r=s.render; cy=s.cycles; cy.samples=ech; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.03; cy.use_denoising=True; cy.max_bounces=3; cy.sample_clamp_indirect=4.; r.film_transparent=alpha; s.view_settings.view_transform='Raw'; r.image_settings.file_format='OPEN_EXR'; r.image_settings.color_mode='RGBA'; r.image_settings.color_depth='16'; r.filepath=f; t=time.time(); bpy.ops.render.render(write_still=True); im=bpy.data.images.load(f); w,h=im.size; a=np.zeros(w*h*4,np.float32); im.pixels.foreach_get(a); print('RENDU',f,w,h,round(time.time()-t,1),'s',flush=True); return a.reshape(h,w,4)[::-1].copy()
# ---------- la touche finale : halos des projecteurs, fumigènes, rangement ----------
def fbm(h,w,ech,g,oct=5):
    o=np.zeros((h,w),np.float32); r=np.random.default_rng(g); am=1.; t=0.
    for i in range(oct): n=r.random((max(2,int(h/ech*2**i)+3),max(2,int(w/ech*2**i)+3))).astype(np.float32); o+=am*cv2.resize(n,(w,h),interpolation=cv2.INTER_CUBIC); t+=am; am*=.55
    return o/t
def halo(a,d,bord=2.2):
    e=np.clip(a-bord,0,8.); o=a.copy()
    for sg,p in ((.10,.55),(.45,.34),(1.5,.20),(4.,.10)):
        k=max(1,int(sg*d/3)); b=cv2.resize(e,(max(2,e.shape[1]//k),max(2,e.shape[0]//k)),interpolation=cv2.INTER_AREA); b=cv2.GaussianBlur(b,(0,0),max(.6,sg*d/k),borderType=cv2.BORDER_REPLICATE); o+=cv2.resize(b,(e.shape[1],e.shape[0]),interpolation=cv2.INTER_CUBIC)*p*(1+sg)
    return o
def fumee(a,k,d,lon,lat,large,haut,coul,force,g,vent=.0):  # un fumigène : il part d'un point, s'élargit et se déchire
    lo0,lo1,la0,la1=k; h,w=a.shape[:2]; Y,X=np.mgrid[0:h,0:w].astype(np.float32); lo=lo0+X/w*(lo1-lo0); la=la1-Y/h*(la1-la0); n1=fbm(h,w,2.*d,g)-.5; n2=fbm(h,w,2.*d,g+50)-.5; lo=lo+n1*2.6; la=la+n2*1.7; t=np.clip((la-lat)/haut,0,1.3); cx=lon+vent*t*large; r=large*(.12+.88*np.power(np.clip(t,0,1),.65)); q=np.abs(lo-cx)/r
    m=np.clip((1-q)*1.9,0,1)**1.2*np.clip((la-lat)/(.05*haut),0,1)*np.clip(1.45-t*1.45,0,1); de=fbm(h,w,1.3*d,g+90); m=np.clip(m*(.62+2.6*(de-.42)),0,1)*force; lum=.55+1.*fbm(h,w,.75*d,g+7); c=H(coul)[None,None]*lum[...,None]; return a*(1-m[...,None])+c*m[...,None]
def finir(k,q=1.):
    lo0,lo1,la0,la1,d0=CADRES[k]; d=d0*q; a=np.load('/tmp/stade_%s.npy'%k); b=np.load('/tmp/stade_%s_rive.npy'%k); h=len(a); al=b[...,3:]; T=np.concatenate([a,b[...,:3]]); C=(lo0,lo1,la0-4,la1)
    B1,B2,O1='#3FA9EC','#EEF4FD','#F58A3C'
    F=[(-4.6,.5,2.2,5.6,B1,.93,3,.5),(3.9,.3,2.,5.2,B2,.84,11,-.4),(-10.6,.2,2.6,6.4,B2,.84,21,.3),(10.2,.5,2.6,6.4,B1,.93,31,-.5),(15.2,.2,2.,5.6,O1,.80,41,.2),(-16.4,.4,2.4,6.,B1,.9,51,.3)] if k=='tel' else [(-6.2,.5,2.2,5.8,B1,.93,3,.5),(7.0,.4,2.2,5.6,B2,.84,11,-.4),(-14.2,.3,2.8,6.8,B2,.84,21,.3),(15.4,.4,2.8,6.8,B1,.93,31,-.5),(22.6,.2,2.4,6.,O1,.78,41,.2),(-23.6,.3,3.,7.2,B1,.88,51,.2),(31.5,.2,3.,7.2,B2,.84,61,-.2),(-33.,.2,3.,7.2,B2,.80,71,.2),(41.,.2,3.,7.2,B1,.88,81,-.2),(-42.,.2,3.,7.2,O1,.7,91,.2)]
    for f in F: T=fumee(T,C,d,*f)
    # les torches : un point très clair au pied de la fumée
    h2,w2=T.shape[:2]; Y,X=np.mgrid[0:h2,0:w2].astype(np.float32); lo=lo0+X/w2*(lo1-lo0); la=la1-Y/h2*(la1-la0+4)
    for f in F: r=np.hypot(lo-f[0],la-f[1]-.12); T+=np.exp(-(r/.085)**2)[...,None]*np.array([14.,9.,5.])+np.exp(-(r/.5)**1.3)[...,None]*np.array([.55,.24,.10])
    T=halo(T,d); a,b=T[:h],T[h:]; q8=lambda x:(np.clip(np.sqrt(np.clip(x/2.4,0,1)),0,1)*255+.5).astype(np.uint8); Image.fromarray(q8(a)).save(ICI+'jeu/stade-%s.webp'%k,quality=88,method=6)
    m=(al[...,0]>.05).astype(np.uint8); u=q8(b); u=cv2.inpaint(u,1-m,3,cv2.INPAINT_TELEA); Image.fromarray(np.dstack([u,(np.clip(al[...,0],0,1)*255+.5).astype(np.uint8)])).save(ICI+'jeu/stade-%s-rive.webp'%k,quality=88,method=6,exact=True)
    for n in ('stade-%s'%k,'stade-%s-rive'%k): print('IMAGE',n,Image.open(ICI+'jeu/%s.webp'%n).size,os.path.getsize(ICI+'jeu/%s.webp'%n)//1024,'Ko')
if __name__=='__main__':
    if sys.argv[1]=='finir': [finir(k,float(sys.argv[3]) if len(sys.argv)>3 else 1.) for k in sys.argv[2].split(',')]; sys.exit()
    q=float(sys.argv[2]) if len(sys.argv)>2 else 1.; ech=int(sys.argv[3]) if len(sys.argv)>3 else 40; t=time.time(); neuf(); stade(); print('SCENE',round(time.time()-t,1),'s',flush=True)
    for k in sys.argv[1].split(','):
        lo0,lo1,la0,la1,d=CADRES[k]; vue(k,la0,la1,round((lo1-lo0)*d*q),round((la1-la0)*d*q)); np.save('/tmp/stade_%s.npy'%k,tirer('/tmp/stade_%s.exr'%k,ech)[...,:3])
        sol=maille('sol',np.array([(-900,-200,0),(900,-200,0),(900,900,0),(-900,900,0)],float),np.array([(0,1,2,3)])); sol.is_holdout=True; vue(k,-4,0,round((lo1-lo0)*d*q),round(4*d*q)); np.save('/tmp/stade_%s_rive.npy'%k,tirer('/tmp/stade_%s_rive.exr'%k,ech,True)); bpy.data.objects.remove(sol); finir(k,q)
