# LES FIGURES DES CARTES : le coq en valet, dame, roi (noir et rouge), joker, étoile, et le dos du jeu
# python3 cartes3d.py [noms|tout] [largeur] [échantillons] ; sorties/cartes/<nom>.png
import sys, os; from outils import *; import matieres as M, coq as K, perso; from fr_outils import *; import fr_rendu as R
from mathutils import Vector
LAC=.42
def T(S): S=S.copie(); S.V=K.tourner(S.V,LAC); return S          # suit la tête du coq
def couronne(f,p,r,h,n=7,c='#FFC34D',gem=('#D8101E','#1E5FE0'),incl=0.,perle=True):
    m=112; a=np.linspace(0,TAU,m,endpoint=False); z=np.linspace(0,1,9)[:,None]; H=h*(.42+.58*np.abs(np.cos(n*a/2))**1.6)[None]; ev=1+.16*z*(H/h)
    V=lambda e:np.stack([(r+e)*ev*np.cos(a)[None],(r+e)*ev*np.sin(a)[None],z*H],-1).reshape(-1,3); q=grille(9,m); pl=lambda S:T(dep(rot(S,y=incl),*p))
    f.os(pl(Su(np.vstack([V(0),V(-.007)]),np.vstack([q[:,::-1],q+9*m]))),c); f.os(pl(tube(np.c_[(r-.0035)*ev[-1]*np.cos(a)*1.0,(r-.0035)*ev[-1]*np.sin(a),H[0]][np.r_[0:m,0]],.0075,7)),c)
    for zz,e in ((.004,.0125),(h*.30,.0080)): f.os(pl(tube(cercle(r+.004,72,(0,0,zz),(0,0,1)),e,8)),c)
    for i in range(n): b=TAU*i/n; f.a(pl(boule(.0165,((r*1.17)*math.cos(b),(r*1.17)*math.sin(b),h+.012),14,10)),'#FFF8EA' if perle else gem[i%2],.12,0,1.); b+=PI/n; f.a(pl(pose(globe(8,6,r=(.013,.017,.008)),((r+.010)*math.cos(b),(r+.010)*math.sin(b),h*.155),(math.cos(b),math.sin(b),0))),gem[i%2],.04,0,1.,dur=True)
def autour(z,k=0.):  # le cou : centre, axe et rayon à la hauteur z (0 = base, 1 = sous la tête)
    A,B=np.array([.085,0,.665]),np.array([.200,0,.880]); d=nrm(B-A); return A+(B-A)*z,d
def anneau_cou(z,r,prof,n=96,ftor=None):  # une collerette tournée autour du cou
    c,d=autour(z); return pose(rev([(r+x,y) for x,y in prof],n,ftor),c,d)
def roi(f,c1,c2):
    couronne(f,(.236,0,1.052),.098,.125,7,gem=(c2,'#FFFFFF' if c2!='#D8101E' else '#1E5FE0'),incl=.10)
    a=np.linspace(0,TAU,40,endpoint=False); c,d=autour(.20); S=pose(rev([(.125+.062*math.cos(t),.058*math.sin(t)) for t in np.linspace(-PI,PI,18)],96),c,d); n=br(S.V,38.,3); S.V=S.V+nrm(S.V-c)*(.010*(n-.5))[:,None]; f.a(T(S),mx('#EDE4D2','#FFFFFF',n),.85,0,0)
    q=np.random.default_rng(3)
    for i in range(26): t=q.random()*TAU; u=(q.random()-.5)*1.5+.45; p=np.array([(.125+.064*math.cos(u))*math.cos(t),(.125+.064*math.cos(u))*math.sin(t),.060*math.sin(u)]); f.a(T(pose(boule((.0075,.0075,.014),p,8,6),c,d)),'#14101C',.6,0,.2)
    S=anneau_cou(.0,.0,[(.115,.03),(.19,-.02),(.27,-.12),(.335,-.27),(.36,-.45)],110,lambda A,t:1+.045*np.cos(13*A)*t); f.a(T(S),mx(c1,c2,.35+.35*np.cos(13*S.az)*S.t),.55,0,.15); f.os(T(dep(rot(boule((.026,.026,.026),(0,0,0),16,11)),.245,0,.70)))
def dame(f,c1,c2):
    n=60; t=np.linspace(-1.75,1.75,n); H=.030+.088*np.exp(-(t/.55)**2)+.018*np.cos(t*9)*(np.abs(t)<1.5); r=.099; pl=lambda S:T(dep(rot(S,y=.16),.236,0,1.050)); z=np.linspace(0,1,6)[:,None]; V=lambda e:np.stack([(r+e)*np.cos(t)[None]*(1+.10*z),(r+e)*np.sin(t)[None]*(1+.10*z),z*H[None]],-1).reshape(-1,3); q=grille(6,n,False)
    f.os(pl(Su(np.vstack([V(0),V(-.006)]),np.vstack([q[:,::-1],q+6*n])))); f.os(pl(tube(np.c_[(r-.003)*np.cos(t)*1.10,(r-.003)*np.sin(t)*1.10,H],.0065,7))); f.os(pl(tube(np.c_[(r+.002)*np.cos(t),(r+.002)*np.sin(t),0*t+.004],.0095,8)))
    f.a(pl(pose(globe(10,7,r=(.018,.025,.012)),(r+.020,0,.060),(1,0,.1))),c2,.04,0,1.,dur=True)
    for s in (-1.2,-.62,.62,1.2): f.a(pl(boule(.0125,((r+.014)*math.cos(s),(r+.014)*math.sin(s),.030),12,9)),'#FFF8EA',.10,0,1.)
    for z,m,k in ((.62,24,.0165),(.42,26,.019)):
        c,d=autour(z); rr=.110+.030*(.62-z)*5*.5
        for i in range(m): b=TAU*i/m; p=np.array([rr*math.cos(b),rr*math.sin(b),-.010*math.cos(b)]); f.a(T(pose(boule(k,p,12,9),c,d)),'#FFF4E4',.10,0,1.)
    c,d=autour(.30); f.a(T(pose(rot(globe(14,9,r=(.032,.024,.040))),c+np.array([.150,0,-.075]),(1,0,0))),c2,.04,0,1.,dur=True); o=np.array([.190,-.092,1.045])   # la rose, sur le côté
    for i in range(16): b=i*2.4; r2=.010+.0095*math.sqrt(i)*1.0; u=np.array([.25,-1,.35]); B=repere(u); p=o+B@np.array([r2*math.cos(b)*1.25,r2*math.sin(b)*1.25,.030-.0018*i]); f.a(T(pose(globe(12,8,r=(.021,.021,.0085)),p,nrm(B@np.array([math.cos(b)*(.3+.05*i),math.sin(b)*(.3+.05*i),1.])))),mx(c2,'#FFD8E0',.10+.018*i),.45,0,.3)
    for s in (-1,1): f.fe(o+[-.02,.0,-.01],(-.6,-.5,.6*s),0,1.,L=.11,l=.036); f.o[-1]['V']=K.tourner(f.o[-1]['V'],LAC)
    S=anneau_cou(.0,.0,[(.118,.05),(.20,.02),(.29,-.10),(.35,-.26),(.37,-.45)],120,lambda A,t:1+.035*np.cos(16*A)*t); f.a(T(S),mx(c1,c2,.45+.35*np.cos(16*S.az)*S.t),.45,0,.3)
def valet(f,c1,c2):
    S=globe(56,34,lambda d,A,E:np.stack([d[:,0]*.158,d[:,1]*.150,np.where(d[:,2]>0,d[:,2]*.070,d[:,2]*.022)],-1)); n=br(S.V,14.,2); pl=lambda S:T(dep(rot(S,y=.20,x=-.16),.205,.012,1.105)); f.a(pl(S),mx(c1,c2,.30+.5*n),.75,0,.1); f.os(pl(tube(cercle(.108,64,(.012,0,-.020),(0,0,1)),.0135,9))); f.a(pl(boule(.017,(0,0,.074),12,9)),'#FFC34D',.17,1.,0.,2)
    f.a(pl(pose(globe(10,7,r=(.020,.020,.012)),(.108,.045,.004),(1,.4,.1))),'#FFF6E0',.05,0,1.,dur=True)
    F=feuille(.46,.060,.28,.16,34,.006,bout=.85); k=np.exp(-(F.y/.10)**2)*(1-F.dessous); q=mx('#FFFDF6',c2,ss(.45,1,F.t)*.8); q=q*(1-.16*(np.sin(F.t*90+F.y*8)>.3)[:,None]); q=q*(1-k[:,None])+hx('#FFC94A')*k[:,None]; f.a(pl(axe(F,(.075,.075,.012),(-.62,.40,.95),1.2)),q,.35,k,.7)
    c,d=autour(.34); m=240; rr=np.linspace(.085,.205,9)[:,None]; A=np.linspace(0,TAU,m,endpoint=False)[None]; w=(rr-.085)/.12; V=lambda e:np.stack([rr*np.cos(A),rr*np.sin(A),.030*w*np.cos(22*A)+e-.03*w*w],-1).reshape(-1,3); q=grille(9,m); S=pose(Su(np.vstack([V(.004),V(-.004)]),np.vstack([q[:,::-1],q+9*m])),c,d); f.a(T(S),mx('#D9CDB8','#FFFFFF',.5+.5*np.tile(np.cos(22*A)*w,(2,1)).ravel()),.6,0,.1)
    e=np.c_[.2055*np.cos(A[0]),.2055*np.sin(A[0]),.030*np.cos(22*A[0])-.03]; f.os(T(pose(tube(e[np.r_[0:m,0]],.0045,6),c,d)))
    S=anneau_cou(.0,.0,[(.118,.05),(.19,.02),(.27,-.10),(.33,-.26),(.35,-.45)],100); st=(np.cos(12*S.az)>0); f.a(T(S),mx(c1,c2,st*1.),.5,0,.25)
def joker(f,c1,c2):
    pl=lambda S:T(dep(rot(S,y=.12),.225,0,1.075)); f.os(pl(tube(cercle(.108,64,(0,0,-.012),(0,0,1)),.0135,9)))
    for i,(a,c,L) in enumerate(((-1.35,c1,.36),(1.45,c2,.36),(PI,'#FFC22E',.34),(.0,'#12B886',.26))):
        h=np.array([math.cos(a),math.sin(a),0]); P=cb([(0,0,.0),h*.035+[0,0,.095],h*.120+[0,0,.165],h*(.10+L*.42)+[0,0,.150],h*(.10+L*.60)+[0,0,.055]],30); t=np.linspace(0,1,30); f.a(pl(tube(P,np.interp(t,[0,.25,.6,1],[.108,.085,.052,.014]),18)),c,.40,0,.5); f.a(pl(boule(.0245,P[-1]+[0,0,-.016],16,11)),'#FFC34D',.17,1.,0.,2); f.a(pl(boule((.004,.026,.004),P[-1]+[0,0,-.022],8,6)),'#3A1C08',.4,0,.2)
    for j in range(8):
        b=TAU*j/8; c,d=autour(.22); L=.20; w=.062; t=np.linspace(0,1,10)[:,None]; y=np.linspace(-1,1,7)[None]; X=.10+L*t; Y=w*(1-t)**.8*y+0*t; Z=.02-.16*t**1.5+.012*(1-y*y); V=np.stack([X+0*y,Y,Z+0*X],-1).reshape(-1,3); q=grille(10,7,False); V=np.vstack([V,V-[0,0,.010]]); S=pose(rot(Su(V,np.vstack([q[:,::-1],q+70])),z=b),c,d); f.a(T(S),[c1,'#FFC22E',c2,'#12B886'][j%4],.45,0,.4); f.a(T(pose(rot(boule(.020,(.10+L,0,-.145),14,10),z=b),c,d)),'#FFC34D',.17,1.,0.,2)
def etoile(f):
    n=5; P=[]; 
    for i in range(10): r=.36 if i%2==0 else .165; P.append((r*math.cos(PI/2+i*PI/5),r*math.sin(PI/2+i*PI/5)))
    P=np.array(P); V=np.vstack([np.c_[P,0*P[:,:1]],[[0,0,.150]],[[0,0,-.05]]]); F=[(i,(i+1)%10,10) for i in range(10)]+[((i+1)%10,i,11) for i in range(10)]; S=Su(V,np.array(F),dur=True); f.a(pose(S,(0,-.10,.86),(0,-1,.05)),'#FFB81C',.16,.35,1.,2); f.a(pose(boule((.060,.060,.034),(0,0,.140),20,12),(0,-.10,.86),(0,-1,.05)),'#FF2A3A',.04,0,1.)
    for i in range(12): a=i*TAU/12+.13; f.l(pose(plaque(np.array([(math.cos(k*PI/4)*(.034 if k%2==0 else .010),math.sin(k*PI/4)*(.034 if k%2==0 else .010)) for k in range(8)])*(1.2 if i%2 else .75),.004,.001),(.47*math.cos(a)*.80,-.08,.86+.47*math.sin(a)*1.05),(0,-1,0)),'#FFF0B8',1.2)
CARTE={'vn':('#141B4E','#3A55C8'),'vr':('#8A0C1A','#E8303A'),'dn':('#1B1450','#6A4AD0'),'dr':('#A01238','#FF5A7A'),'rn':('#0C1640','#2A6AE0'),'rr':('#7A0A12','#D8101E')}
FOND={'n':('#0B1440','#3B5BD8','#7FB0FF'),'r':('#4E0510','#D02430','#FF9A5A'),'j':('#2A0A4E','#8A35D8','#FF8AE0'),'e':('#04384A','#0F9AA0','#9FF5D8')}
def fond(k):  # émail en soleil derrière le coq
    a,b,c=FOND[k]; f=Fr(); n=48; r=np.array([0,.12,.3,.55,.9,1.3]); A=np.linspace(0,TAU,n*2,endpoint=False); X=(r[:,None]*np.cos(A)).ravel(); Z=(r[:,None]*np.sin(A)).ravel(); f.a(Su(np.c_[X,0*X+.52,Z+.90],grille(6,n*2)[:,::-1]),deg(np.repeat(r,n*2),(0,c),(.28,b),(1.,a),(1.3,a)),.25,0,1.)
    for i in range(24): t=TAU*i/24; L=1.25; w=.030 if i%2==0 else .014; p=np.array([(.30,-w*.35),(L,-w*1.9),(L,w*1.9),(.30,w*.35)]); f.a(pose(rot(plaque(p,.010,.003),z=t),(0,.505,.90),(0,-1,0)),mx(b,c,.45),.25,0,1.)
    return f
def eclairage():
    s=bpy.context.scene; w=s.world; n=w.node_tree; n.nodes.clear(); o=n.nodes.new('ShaderNodeOutputWorld'); b=n.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value=hexa('#8A86C8'); b.inputs[1].default_value=.55; n.links.new(b.outputs[0],o.inputs[0])
    aire((-1.7,-2.4,2.7),(0,0,.95),1.3,62,'#FFF0DC'); aire((2.2,-1.8,1.1),(0,0,.9),1.3,20,'#B9C8FF'); aire((1.6,1.0,2.2),(0,0,1.0),.7,46,'#FFB25A'); aire((-1.8,.7,1.5),(0,0,.9),.7,34,'#9AB4FF'); aire((.5,-3.4,3.4),(0,0,.9),2.2,46,'#FFF2DE')
def figure(nom,W,S):
    neuf(); eclairage(); k={'jo':'j','et':'e'}.get(nom,nom[-1]); R.monter(fond(k)); f=Fr()
    if nom=='et': etoile(f); R.monter(f)
    else:
        c1,c2=CARTE.get(nom,('#6A1FC0','#FF4FA8')); {'v':valet,'d':dame,'r':roi,'j':joker}[nom[0]](f,c1,c2); g=vide('p',(-.035,.03,0),(0,0,-PI/2+.30)); perso.poser((0,0,0),0.,1.,g,serre=.85,lacet=LAC); R.monter(f,vide('acc',(0,0,0),(0,0,0),1.,g))
    cam=camera((0,-3.6,1.10),(.03,0,{'et':.86,'jo':.965}.get(nom,.945)),36/(2*math.tan(math.radians({'et':8.6,'jo':8.0}.get(nom,7.4))))); rendre(ICI+'sorties/cartes/%s.png'%nom,W,int(W*624/420),S,.62,bruit=.03)
def dos(W,S):
    neuf(); s=bpy.context.scene; eclairage(); f=Fr(); L,H=1.,1.445; pl=lambda S,z=0.:pose(dep(S,0,0,z),(0,0,0),(0,-1,0)); f.a(pl(plaque(np.array([(-L/2,-H/2),(L/2,-H/2),(L/2,H/2),(-L/2,H/2)]),.02,.001)),'#FFF6E4',.35,0,.8)
    def rr(l,h,r,n=10): return np.concatenate([np.stack([sx*(l/2-r)+r*np.cos(t),sy*(h/2-r)+r*np.sin(t)],-1) for sx,sy,a in ((1,1,0),(-1,1,PI/2),(-1,-1,PI),(1,-1,1.5*PI)) for t in [np.linspace(a,a+PI/2,n)]])
    g=np.stack(np.meshgrid(np.linspace(-.45,.45,60),np.linspace(-.672,.672,90),indexing='ij'),-1).reshape(-1,2); q=np.abs(g)-np.array([.45-.05,.672-.05]); f.a(pl(plaque(rr(.90,1.345,.05),.012,.004),.02),'#101F78',.16,0,1.)
    for l,h,r,e in ((.90,1.345,.05,.0085),(.835,1.28,.035,.0040)): P=rr(l,h,r); f.os(pl(Su(*(lambda t:(t.V,t.F))(tube(np.c_[P,0*P[:,:1]+.034][np.r_[0:len(P),0]],e,8)))))
    from shapely.geometry import Polygon, LineString, box
    bord=box(-.405,-.628,.405,.628); rond=Polygon(rond2(.292,80)); lignes=[]
    p=.135  # un zellige : étoiles à huit branches et croix, en fil d'or
    for i in range(-4,5):
        for j in range(-6,7):
            c=np.array([i*p*1.414,j*p*1.414]); st=np.array([c+p*(.707 if k%2==0 else .541)*np.array([math.cos(k*PI/8),math.sin(k*PI/8)]) for k in range(17)]); lignes.append(LineString(st))
    for g_ in lignes:
        x=g_.intersection(bord).difference(rond)
        for u in (getattr(x,'geoms',[x]) if not x.is_empty else []):
            c=np.array(u.coords)
            if len(c)>1: f.os(pl(tube(np.c_[c,0*c[:,:1]+.034],.0032,5)),'#F0B23A')
    f.a(pl(rev([(.0001,.0),(.262,.0),(.275,-.004)][::-1],80),.040),'#16309A',.12,0,1.); 
    for r,e in ((.283,.0100),(.247,.0042)): f.os(pl(tube(cercle(r,90,(0,0,.040),(0,0,1)),e,9)))
    for i in range(32): t=TAU*i/32; f.os(pl(boule(.0062,(.265*math.cos(t),.265*math.sin(t),.042),8,6)))
    for i in range(24): t=TAU*i/24; a,b=.085,.235 if i%2==0 else .200; f.os(pl(pose(rot(plaque(np.array([(a,-.004),(b,-.0005),(b,.0005),(a,.004)]),.004,.001),z=t),(0,0,.040))),'#D9942A')
    R.monter(f); h=vide('coq_or',(-.012,-.050,-.205),(0,0,0),(.335,.10,.335)); perso.poser((0,0,0),0.,1.,h,serre=.8,lacet=0.,tout=M.dore())
    cam=camera((0,-9,0),(0,0,0),50); cam.data.type='ORTHO'; cam.data.ortho_scale=1.372; rendre(ICI+'sorties/cartes/dos.png',W,int(round(W*1.372/.927)),S,.45,bruit=.03)
if __name__=='__main__':
    a=sys.argv[1:]; N=['vn','vr','dn','dr','rn','rr','jo','et','dos'] if not a or a[0]=='tout' else a[0].split(','); W=int(a[1]) if len(a)>1 else 210; S=int(a[2]) if len(a)>2 else 12; os.makedirs(ICI+'sorties/cartes',exist_ok=True)
    for n in N: dos(W,S) if n=='dos' else figure(n,W,S)
