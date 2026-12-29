# LES MAQUETTES : la table (vue d'en haut) et le menu, dans chaque style. python3 scenes.py table|menu jouet|bd|nuit|pop [échantillons] [échelle]
import sys; sys.path.insert(0,'/home/claude/refonte3d/neo'); from formes import *; import habits as H, outils, bd
from habits import monde
D='/home/claude/refonte3d/neo/'; I=D+'img/'; L,HA=393,852
X=lambda x:(x-L/2)/100.; Y=lambda y:(HA/2-y)/100.
def cam_haut(ang=17.,H_=15.):  # regard droit vers le bas, décalé : le sol reste carré à l'écran, les choses hautes montrent leur flanc
    c=bpy.data.cameras.new('cam'); c.sensor_fit='VERTICAL'; c.sensor_height=36; c.lens=36*H_/(HA/100.); d=H_*math.tan(math.radians(ang)); c.shift_y=d/(HA/100.); o=bpy.data.objects.new('cam',c); o.location=(0,-d,H_); lier(o); bpy.context.scene.camera=o; return o
def sol_image(f,z=0.,x0=0,y0=0,x1=L,y1=HA,rug=.5,coat=.2,emi=0.):
    m=H.mat_image(I+f,'sol',rug,coat,emi); u=lambda x,y:(x/L,1-y/HA); return maille('sol',[(X(x0),Y(y1),z),(X(x1),Y(y1),z),(X(x1),Y(y0),z),(X(x0),Y(y0),z)],[(0,1,2,3)],m,uv=[u(x0,y1),u(x1,y1),u(x1,y0),u(x0,y0)],lisse=False)
def cartes(st,cote='#FFFFFF',ep=.035,emi=0.,rug=.32,coat=.45):
    dos=I+'dos_%s.png'%st; f=lambda n:I+'f_%s_%s.png'%(st,n); r=np.random.default_rng(3); k=dict(cote=cote,ep=ep,emi=emi,rug=rug,coat=coat)
    for i in range(4): H.carte(dos,X(158+60*i),Y(173),.50,r.uniform(-.03,.03),.012,**k)
    for i in range(4): H.carte(dos,X(62),Y(376+60*i),.50,math.pi/2+r.uniform(-.03,.03),.012,**k); H.carte(dos,X(331),Y(376+60*i),.50,-math.pi/2+r.uniform(-.03,.03),.012,**k)
    for i in range(9): H.carte(dos,X(150)+r.uniform(-.006,.006),Y(428)+r.uniform(-.006,.006),.76,r.uniform(-.012,.012),i*.036,**k)
    H.carte(f('8k'),X(236),Y(431),.76,.16,.002,**k); H.carte(f('3t'),X(246),Y(425),.76,-.20,.040,**k); H.carte(f('Rc'),X(243),Y(428),.76,-.05,.080,**k)
    for i,(im,a) in enumerate(((f('5p'),0),(f('Ac'),0),(dos,0),(dos,0))): H.carte(im,X(65.5+87.4*i),Y(669),.75,r.uniform(-.02,.02),.012,**k)
def boudin(x0,y0,x1,y1,r,coin,z,bandes,cols,n=900,seg=36,bosse=.05,plat=1.):  # un boudin gonflé qui fait le tour
    B=rr1((x1-x0)/100.,(y1-y0)/100.,coin,24); B=np.vstack([B,B[:1]]); l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(B,axis=0),axis=1))]; q=np.linspace(0,l[-1],n,endpoint=False); P=np.stack([np.interp(q,l,B[:,i]) for i in (0,1)],-1)+[X((x0+x1)/2),Y((y0+y1)/2)]; T=nrm(np.roll(P,-1,0)-np.roll(P,1,0)); N=np.stack([T[:,1],-T[:,0]],-1); u=q/l[-1]*bandes; f=u-np.floor(u); rr_=r*(1-bosse*(1-np.clip(np.sin(PI*f),0,1)**.35)); a=np.linspace(0,TAU,seg,endpoint=False)
    V=np.stack([P[:,None,0]+N[:,None,0]*rr_[:,None]*np.cos(a),P[:,None,1]+N[:,None,1]*rr_[:,None]*np.cos(a),z+plat*rr_[:,None]*np.sin(a)],-1).reshape(-1,3); i=np.arange(n*seg).reshape(n,seg); j=np.roll(i,-1,1); k=np.roll(i,-1,0); m=np.roll(j,-1,0); F=np.stack([i,j,m,k],-1).reshape(-1,4)[:,::-1]; c=np.array([hx(cols[int(b)%len(cols)]) for b in np.floor(u)]); return Su(V,F),np.repeat(c,seg,0)
def eau(w=700,h=1500,c1='#1C9BEF',c2='#1577DC',c3='#7FD8FF'):  # une mer de jeu vidéo : aplats et veines claires
    from scipy.ndimage import map_coordinates; r=np.random.default_rng(7); y,x=np.mgrid[0:h,0:w]/90.; P=r.uniform([-1,-1],[w/90.+1,h/90.+1],(230,2)); from scipy.spatial import cKDTree; dx=.22*np.sin(y*2.1+x)+.12*np.sin(x*3.7); dy=.22*np.cos(x*1.9-y)+.12*np.sin(y*4.1); d,_=cKDTree(P).query(np.stack([x+dx,y+dy],-1),k=2); e=d[...,1]-d[...,0]; v=1-ss(.03,.12,e); b=ss(.2,1.2,d[...,0]); C=mx(c1,c2,b)*(1-.55*v[...,None])+hx(c3)*.55*v[...,None]; from PIL import Image; Image.fromarray((C*255).astype(np.uint8)).save(I+'eau.png'); return I+'eau.png'
def ballon(r=.34):
    k=Corps(); S=globe(72,44); a=S.az/(TAU/6); c=np.where((np.floor(a).astype(int)%2==0)[:,None],hx('#FFFFFF'),np.array([hx(q) for q in ('#FF4F6D','#2E8BFF','#FFC933')])[(np.floor(a).astype(int)//2)%3]); c=np.where((S.el<.22)[:,None],hx('#FFFFFF'),c); S.V=S.V*r; k.a(S,c,'brillant'); return k
def canard():
    k=Corps(); k.a(mouler(lambda P:su(su(ell(P,(0,0,.17),(.21,.29,.17)),ell(P,(0,-.16,.42),(.155,.155,.150)),.07),cone(P,(0,.18,.20),(0,.33,.34),.09,.03),.06),((-.3,-.42,-.05),(.3,.45,.65)),.012),'#FFD21F','brillant'); k.a(mouler(lambda P:ell(P,(0,-.33,.40),(.075,.085,.032)),((-.12,-.45,.33),(.12,-.2,.47)),.008),'#FF7A1A','brillant'); [k.a(boule((.024,.018,.030),(s*.075,-.285,.47),14,10),'#17131F','brillant') for s in (-1,1)]; return k
def bombe(c='#FF3E9A'):  # une bombe de peinture
    k=Corps(); k.a(rev(arr2([(1e-3,0),(.10,0),(.112,.015),(.112,.40),(.095,.44),(.055,.455),(1e-3,.455)][::-1]),40),'#F2F2F7','plastique'); k.a(rev(arr2([(.1135,.07),(.1135,.36)][::-1]),40),c,'plastique'); k.a(rev(arr2([(1e-3,.45),(.050,.45),(.052,.53),(.040,.545),(1e-3,.545)][::-1]),28),'#17131F','plastique'); return k
def football(r=.26):
    k=Corps(); S=globe(300,190); ph=(1+5**.5)/2; V=np.array([p for a in (-1,1) for b in (-ph,ph) for p in ((0,a,b),(a,b,0),(b,0,a))],float); V=nrm(V); m=(S.d@V.T).max(1); c=np.where((m>.935)[:,None],hx('#17131F'),hx('#FFFFFF')); S.V=S.V*r; k.a(S,c,'plastique'); return k
def enceinte(c='#FFC629'):
    k=Corps(); k.a(boite2(.92,.34,.46,.09),'#17131F','plastique'); 
    for x in (-.26,.26): k.a(pose(rev(arr2([(1e-3,.012),(.10,.02),(.150,.035),(.175,.030),(.180,0)][::-1]),44),(x,-.165,0),(0,-1,0)),c,'plastique'); k.a(pose(rev(arr2([(1e-3,.05),(.05,.045),(.068,.02)][::-1]),36),(x,-.170,0),(0,-1,0)),'#FFFFFF','plastique')
    k.a(tube(cb([(-.36,0,.21),(-.33,0,.33),(0,0,.36),(.33,0,.33),(.36,0,.21)],40),.028,12),'#FF3E9A','plastique'); return k
def table(st,S=32,ech=2.):
    neuf(); H.style(st); cam_haut(); w,h=int(L*ech),int(HA*ech); f=D+'rendus/table_%s.png'%st
    if st=='jouet':
        outils.VUE='Khronos PBR Neutral'; monde('#7FC4FF','#BFE2FF','#6FA8EE',.50); soleil((-.50,.42,1.),2.9,'#FFF0D2',3.5)
        e=eau(); m=H.mat_image(e,'eau',.12,.6); maille('mer',[(-3.4,-6.2,-.42),(3.4,-6.2,-.42),(3.4,6.2,-.42),(-3.4,6.2,-.42)],[(0,1,2,3)],m,uv=[(0,0),(1,0),(1,1),(0,1)],lisse=False)
        sol_image('sol_jouet.png',0.,18,114,375,736,.62,.0)
        s,c=boudin(4,100,389,750,.165,.62,.03,22,['#FFFFFF','#FF4B5C']); maille('bouee',s.V,s.F,H.matiere('brillant'),col=li(c))
        H.monter(ballon(.27),(X(360),Y(122),.12),.6,rx=.7); H.monter(canard(),(X(356),Y(742),.06),.9,.72); cartes(st); rendre(f,w,h,S,-.05,look='None',bruit=.03)
    elif st=='bd':
        sol_image('sol_bd.png'); cartes(st,'#FFFDF6',.040)
        H.monter(football(.22),(X(197),Y(266),.22),.4,rx=.5)
        bd.rendre_bd(f,w,h,6,sun=(-.42,.40,.80),vue=(0,.29,-.95),ep=(7,4),trame=5,seuil=.22)
    elif st=='nuit':
        outils.VUE='Khronos PBR Neutral'; monde('#1A1250','#150D48','#080520',.35); sol_image('sol_nuit.png',0.,rug=.16,coat=1.,emi=.55)
        m=Mat('lignes'); x=m.n('TexImage',{'image':bpy.data.images.load(I+'sol_nuitL.png'),'extension':'EXTEND'},Vector=m.coord('UV')).outputs[0]; e=m.n('Emission',Color=x,Strength=5.); mt=m.fin(m.n('AddShader',i0=e,i1=m.n('BsdfTransparent'))); maille('lignes',[(X(0),Y(HA),.004),(X(L),Y(HA),.004),(X(L),Y(0),.004),(X(0),Y(0),.004)],[(0,1,2,3)],mt,uv=[(0,0),(1,0),(1,1),(0,1)],lisse=False)
        aire((0,2.,6.),(0,0,0),3.,240,'#EDE6FF'); aire((-3.4,.2,1.4),(0,-.3,0),1.2,130,'#FF2E9A'); aire((3.4,.2,1.4),(0,-.3,0),1.2,120,'#2EE88A'); aire((0,5.2,1.6),(0,2,0),1.2,130,'#2FA8FF'); aire((0,-5.4,2.2),(0,-2.2,0),1.6,170,'#FFB02E'); [setattr(o,'visible_glossy',False) for o in bpy.context.scene.objects if o.type=='LIGHT']; cartes(st,'#EDE8FF',.035,emi=.22,rug=.22,coat=.6); rendre(f,w,h,S,.10,look='None',bruit=.03)
    else:
        outils.VUE='Standard'; monde('#FFFFFF','#FFFFFF','#FFE7B0',.55); soleil((-.35,.55,1.),2.2,'#FFFFFF',9.); sol_image('sol_pop.png',0.,0,0,L,HA,.9,0.); cartes(st,'#FFFFFF',.05); rendre(f,w,h,S,0.,look='None',bruit=.03)
if __name__=='__main__':
    q,st=sys.argv[1],sys.argv[2]; S=int(sys.argv[3]) if len(sys.argv)>3 else 24; e=float(sys.argv[4]) if len(sys.argv)>4 else 2.
    if q=='table': table(st,S,e)
    else: import menus; menus.menu(st,S,e)
