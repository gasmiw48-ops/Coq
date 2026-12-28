# MARSEILLE LA NUIT : le Vieux-Port vu du quai, après la pluie. Fenêtres allumées, enseignes au néon, bateaux, grande roue,
# la Bonne Mère dorée sur sa colline et la lune. Vu de la caméra du menu, rangé comme le stade. python3 nuit.py tel,pc [taille] [échantillons]
import sys; from panier import *; import panier as PA
MUR,DUR,LUM,FEU,TIS,BOU,NEO,HAL=[Tas() for _ in range(8)]
def bloc(O,U,w,h,c,g,rdc=None,allume=.52):  # un immeuble du quai : façade claire, rangées de fenêtres, toit de zinc
    O=np.asarray(O,float); U=np.asarray(U,float); N=np.cross(U,Z); N=N if N[1]<0 else -N; col=H(c); MUR.pave(O-N*12,U*w,N*12,Z*h,col,sans=(0,)); nc=max(3,int(round(w/2.35))); ne=max(3,int((h-5.)/3.35)); eh=(h-5.)/ne
    for z in (4.6,h-.9): DUR.pave(O+Z*z,U*w,N*.35,Z*.30,col*1.12)
    DUR.pave(O+Z*h-U*.1,U*(w+.2),N*.5,Z*.35,H('#8A7C72')); MUR.maille(np.array([O+Z*h,O+U*w+Z*h,O+U*w+Z*(h+2.4)-N*2.2,O+Z*(h+2.4)-N*2.2]),[(0,1,2,3)],H('#4A4654'))
    for e in range(ne):
        for k in range(nc):
            uc=w*(k+.5)/nc; zc=5.+eh*(e+.48); a=1.02; b=eh*.62; P=lambda u,zz,n:O+U*(uc+u)+Z*(zc+zz)+N*n; lit=g.random()<allume; r=g.random(); co=['#FFC46A','#FFB04A','#FFE0A4','#FFD08A','#A8D8FF','#FF9A5A'][0 if r<.34 else 1 if r<.56 else 2 if r<.76 else 3 if r<.90 else 4 if r<.96 else 5]
            for x0,x1,z0,z1 in ((-a/2-.14,a/2+.14,b/2,b/2+.16),(-a/2-.18,a/2+.18,-b/2-.16,-b/2),(-a/2-.13,-a/2,-b/2,b/2),(a/2,a/2+.13,-b/2,b/2)): DUR.pave(P(x0,z0,0),U*(x1-x0),Z*(z1-z0),N*.09,col*1.18)
            q=[P(-a/2,-b/2,.03),P(a/2,-b/2,.03),P(a/2,b/2,.03),P(-a/2,b/2,.03)]
            if lit: LUM.faces([q],H(co)*(.35+1.0*g.random()**1.4)); DUR.pave(P(-.03,-b/2,.04),U*.06,Z*b,N*.05,H('#3A2C26')); (g.random()<.30) and DUR.faces([[P(-a/2,-b/2,.045),P(-a/2+a*(.3+.4*g.random()),-b/2,.045),P(-a/2+a*.4,b/2,.045),P(-a/2,b/2,.045)]],H('#B0603A')*.6)
            else: DUR.faces([q],H('#141B34')); 
            if g.random()<.5: [DUR.pave(P(s*(a/2+.12)-(0 if s>0 else a*.42),-b/2,.10),U*a*.42,Z*b,N*.05,H(['#4E6A86','#5E7A6E','#7A7F92'][int(uc*3)%3])*.8) for s in (-1,1)]
    if rdc:
        c1,c2=rdc; n=max(2,int(w/4.2))
        for i in range(n): u0=w*(i+.08)/n; ww=w*.84/n; LUM.faces([[O+U*u0+N*.12+Z*.5,O+U*(u0+ww)+N*.12+Z*.5,O+U*(u0+ww)+N*.12+Z*3.0,O+U*u0+N*.12+Z*3.0]],H(['#FFC46A','#FFD58A','#FFB45A'][i%3])*(1.1+.5*g.random())); [DUR.pave(O+U*(u0+ww*j/3-.05)+N*.13+Z*.5,U*.1,N*.06,Z*2.5,H('#2A1E1A')) for j in range(4)]
        m=int(w/.9); [TIS.faces([[O+U*(w*i/m)+Z*4.2+N*.1,O+U*(w*(i+1)/m)+Z*4.2+N*.1,O+U*(w*(i+1)/m)+Z*3.2+N*1.9,O+U*(w*i/m)+Z*3.2+N*1.9]],H(c1 if i%2 else c2)) for i in range(m)]
def lettres(mot,O,ech,coul,force=3.6,vertical=False,ep=.055):  # une enseigne au néon sur son panneau sombre : la lettre pleine, douce, et son tube
    for fill,fo,b in (('BOTH',.85,0.),('NONE',force,ep)):
        cu=bpy.data.curves.new('n_'+mot,'FONT'); cu.body='\n'.join(mot) if vertical else mot; cu.font=bpy.data.fonts.load(ICI+'polices/titre.ttf',check_existing=True); cu.size=ech; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.fill_mode=fill; cu.bevel_depth=b; cu.bevel_resolution=2; cu.resolution_u=4; cu.space_line=.82; cu.space_character=1.06; m=Mat('neon_'+mot+fill); cu.materials.append(m.fin(m.n('Emission',Color=coul,Strength=fo)))
        o=bpy.data.objects.new('n_'+mot,cu); o.location=np.asarray(O)-np.array([0,.02 if fill=='NONE' else 0,0]); o.rotation_euler=(PI/2,0,0); lier(o)
    bpy.context.view_layer.update(); l,h=o.dimensions.x+ech*.55,o.dimensions.y+ech*.42; DUR.pave((O[0]-l/2,O[1]+.12,O[2]-h/2),(l,0,0),(0,.35,0),(0,0,h),H('#120F1E')); neon([(O[0]-l/2,O[1]+.05,O[2]-h/2),(O[0]+l/2,O[1]+.05,O[2]-h/2),(O[0]+l/2,O[1]+.05,O[2]+h/2),(O[0]-l/2,O[1]+.05,O[2]+h/2),(O[0]-l/2,O[1]+.05,O[2]-h/2)],coul,.05)
def neon(Q,c,r=.12): NEO.tube(Q,r,H(c),6)
def cercle3(c,r,n=90,a0=0.,a1=2*PI): a=np.linspace(a0,a1,n); return np.stack([c[0]+r*np.cos(a),np.full(n,c[1]),c[2]+r*np.sin(a)],-1)
def bateau(x,y,L,g,s=1):
    c=H(['#F2F4F8','#E8EDF4','#2A4A7A','#F4F0E6','#C8423A'][g.integers(5)]); t=np.linspace(0,1,9); w=L*.16*np.sin(np.clip(t*1.35+.30,0,PI))**.7; X=x+s*(t-.5)*L; b0=np.stack([X,y-w,np.full(9,1.05)+t**2*.55],-1); b1=np.stack([X,y+w,np.full(9,1.05)+t**2*.55],-1); q=np.stack([X*.96+x*.04,np.full(9,y),np.full(9,.02)],-1)
    for A,B in ((b0,q),(q,b1),(b1,b0)): DUR.faces(np.stack([A[:-1],A[1:],B[1:],B[:-1]],1),c*.55)
    DUR.pave((x-L*.18*s,y-L*.07,1.3),(L*.32*s,0,0),(0,L*.14,0),(0,0,.85),H('#DCE2EC')*.6)
    if g.random()<.55: LUM.faces([[(x-L*.15,y-L*.075,1.55),(x+L*.10,y-L*.075,1.55),(x+L*.10,y-L*.075,1.95),(x-L*.15,y-L*.075,1.95)]],H('#FFD08A')*1.2)
    h=L*(1.25+.5*g.random()); DUR.tube([(x,y,1.2),(x,y,1.2+h)],.075,H('#D8DEE8')*.7,5); DUR.tube([(x,y,2.6),(x-s*L*.42,y,2.5)],.11,H('#3A5A8A')*.8,5); 
    for e in (-.48,.5): DUR.tube([(x,y,1.1+h),(x+s*L*e,y,1.35)],.018,H('#C8D0DC')*.5,3)
    if g.random()<.6: BOU.boule((x,y,1.35+h),.14,H(['#FFFFFF','#FF5A4A','#6AFFB0'][g.integers(3)]),6,4)
def port(T=False):  # T : l'image du téléphone, étroite. La roue à gauche, la Bonne Mère à droite, les toits bas : on ne voit que jusqu'à 11 degrés de haut (8 sur PC)
    g=np.random.default_rng(5); FA=['#C9A98A','#B99A86','#D8C09A','#A88C84','#CDB48E','#BFA0A0','#D2B894']
    # le quai d'en face : les immeubles, plus bas au milieu pour laisser voir la colline
    y=78.; x=-120.; i=0; RD=[('#C8343A','#F6EEDC'),('#1F5FA8','#F6EEDC'),('#2E7A4E','#F6EEDC'),('#E09A2A','#F6EEDC'),None]
    while x<122:
        w=g.uniform(9,14.5); cx=x+w/2; h=(9.9+3.0*g.random()+13.*ss_(17,40,abs(cx))) if T else (8.9+2.9*g.random()-1.3*(12<cx<48)+10.*ss_(50,82,abs(cx))); bloc((x,y+g.uniform(-.4,.4),0),(1,0,0),w-.05,h,FA[g.integers(7)],g,RD[g.integers(5)] if abs(cx)<95 else None); x+=w; i+=1
    # les enseignes
    if T: lettres('BAR DU COQ',(-2.6,76.6,6.3),2.5,'#FF3FA0'); lettres('BY WASS',(9.4,76.6,6.2),1.9,'#36D8FF'); lettres('HOTEL',(16.2,76.3,8.6),2.0,'#FF5A3A',vertical=True); lettres('KARAOKÉ',(-32.,76.6,6.3),2.6,'#B36BFF'); lettres('PIZZA',(33,76.6,6.2),2.7,'#5AFF9A')
    else:
     lettres('BAR DU COQ',(-9.5,76.6,6.3),3.0,'#FF3FA0'); lettres('BY WASS',(21.,76.6,6.2),2.6,'#36D8FF'); lettres('HOTEL',(46.5,76.4,9.6),2.2,'#FF5A3A',vertical=True); lettres('KARAOKÉ',(-45.,76.6,6.3),2.6,'#B36BFF'); lettres('PIZZA',(66,76.6,6.2),2.7,'#5AFF9A'); lettres('LOTO',(-72,76.6,6.2),2.6,'#FFD24A')
    x0=-22.6 if T else 3.3; DUR.pave((x0,76.75,4.1),(6.0,0,0),(0,.3,0),(0,0,4.9),H('#120F1E')); neon([(x0,76.6,4.1),(x0+6,76.6,4.1),(x0+6,76.6,9.),(x0,76.6,9.),(x0,76.6,4.1)],'#FF3FA0',.06)
    # un coq de néon, à côté du bar
    cq=np.array([x0+3.2,76.5,6.4]); s=.92; co=lambda P:[cq+np.array([a*s,0,b*s]) for a,b in P]; neon(co([(-1.6,.2),(-1.1,-.9),(.2,-1.3),(1.2,-.6),(1.35,.6),(1.0,1.5),(1.6,1.6),(1.1,1.9),(.6,1.7),(.4,.8),(-.4,.5),(-1.6,.2)]),'#FFC24A',.085); neon(co([(-1.6,.2),(-2.3,1.1),(-2.0,1.9),(-1.4,1.2)]),'#FF5A3A',.085); neon(co([(.55,1.9),(.7,2.4),(.95,2.0),(1.15,2.35),(1.25,1.95)]),'#FF3A4A',.08); neon(co([(-.1,-1.3),(-.1,-2.0)]),'#FFC24A',.07); neon(co([(.5,-1.2),(.5,-2.0)]),'#FFC24A',.07)
    # la grande roue
    C,R=(np.array([-12.8,70.,13.6]),9.2) if T else (np.array([-27.7,70.,12.9]),9.3); r0=R/12.8; cols=['#FF4FA8','#4FD8FF','#FFD24A','#8A6BFF']
    for r,dy in ((R,-.9),(R,.9),(R*.93,-.9)): NEO.tube(cercle3(C+[0,dy,0],r,120),.10,H('#7FE6FF' if dy<0 else '#4A5AC8'),5)
    for k in range(20):
        a=2*PI*k/20; p=C+np.array([R*math.cos(a),0,R*math.sin(a)]); NEO.tube([C+[0,-.9,0],p+[0,-.9,0]],.055,H(cols[k%4]),4); DUR.boule(p-Z*1.15*r0,(.95*r0,.95*r0,1.05*r0),H(['#E8486A','#3A8AD8','#F2B83A','#7A5AD8'][k%4])*.7,9,6); LUM.faces([[p+np.array([-.62,-.98,-1.35])*r0,p+np.array([.62,-.98,-1.35])*r0,p+np.array([.62,-.98,-.75])*r0,p+np.array([-.62,-.98,-.75])*r0]],H('#FFE0A0')*1.2)
        for q in np.linspace(.18,.96,9): BOU.boule(C+[0,-1.05,0]+np.array([R*q*math.cos(a),0,R*q*math.sin(a)]),.115,H(cols[(k+int(q*9))%4]),5,3)
    NEO.tube(cercle3(C+[0,-1.1,0],2.1*r0,40),.16,H('#FF4FA8'),6); [DUR.tube([C+[0,dy,0],C+np.array([dx*r0,dy*2,-C[2]])],.42*r0,H('#C8D2E8')*.6,7) for dx in (-6.5,6.5) for dy in (-1.4,1.4)]
    # les bateaux, sur trois rangs, et les pontons
    for yy,dx,L0 in ((60.,6.6,6.2),(48.,8.4,7.4),(35.5,11.5,8.6)):
        x=-95.+g.random()*4
        while x<95: bateau(x,yy+g.uniform(-1,1),L0*g.uniform(.8,1.2)*(.72 if T else 1),g,1 if g.random()<.5 else -1); x+=dx*g.uniform(.75,1.3)
        DUR.pave((-100,yy+3.4,.35),(200,0,0),(0,1.1,0),(0,0,.25),H('#6A5A4E')*.6); [BOU.boule((q,yy+3.9,1.0),.16,H('#FFE0A0'),6,4) for q in np.arange(-90,91,15.)]
    # le bord du quai, ses bittes d'amarrage, ses réverbères, des gens qui marchent
    MUR.pave((-120,12.6,-.2),(240,0,0),(0,1.9,0),(0,0,.55),H('#B8AFA6')); [DUR.tube([(q,13.4,.3),(q,13.4,1.0),(q,13.4,1.12)],[.24,.20,.34],H('#2A2C38'),8) for q in np.arange(-72,73,9.)]
    for q in ((-10.6,-20,10.9,20,33,-33) if T else (-41,-24.5,-9.8,8.6,27.8,44,60,-60)):
        DUR.tube([(q,13.2,.3),(q,13.2,9.2)],[.17,.10],H('#1E2230'),7); [DUR.tube([(q,13.2,9.2),(q+e*.7,13.0,9.9),(q+e*1.5,12.8,9.7)],.06,H('#1E2230'),5) for e in (-1,1)]; [BOU.boule((q+e*1.5,12.8,9.35),(.36,.36,.44),H('#FFD590'),9,6) for e in (-1,1)]
    n=26; XX=g.uniform(-24,24,n) if T else g.uniform(-55,55,n); PP=np.c_[XX,g.uniform(15.0,16.0,n)*0+13.6,np.full(n,.35)]; aa=g.choice([-1.4,1.4,0.,3.1],n)+g.normal(0,.2,n); NN=np.c_[np.sin(aa),-np.cos(aa),np.zeros(n)]; DD=np.c_[np.cos(aa),np.sin(aa),np.zeros(n)]; V,F,Co=gens(PP,NN,DD,np.array([H(c) for c in ('#2A3350','#7A2A3A','#D8D2C4','#1E2230','#3A5A7A')])[g.integers(5,size=n)],H('#C89A7A')*g.uniform(.4,1.,(n,1)),np.full(n,2.5),g.random(n)<.05); maille('gens',V,F,S.mat_col('gens',.85,.02),Co)
    # la colline et la Bonne Mère, dorée
    a=np.linspace(-1,1,90); CX,CY=(30.,330.) if T else (90.,330.); h=(37*np.exp(-(a*2.7)**2)+17*np.exp(-((a-.52)*2.6)**2)+15*np.exp(-((a+.62)*2.6)**2)+1.6*np.sin(a*23)+4) if T else 32.*np.exp(-(a*2.9)**2)+14*np.exp(-((a-.56)*2.6)**2)+13*np.exp(-((a+.60)*2.4)**2)+1.6*np.sin(a*23)+4
    for i in range(89): MUR.faces([[(CX+a[i]*210,CY,-2),(CX+a[i+1]*210,CY,-2),(CX+a[i+1]*210,CY+30,h[i+1]),(CX+a[i]*210,CY+30,h[i])]],H('#2C3556'))
    for _ in range(2600 if T else 3000):
        u=g.normal(0,.42); 
        if abs(u)>1: continue
        z=np.interp(u,a,h)*(g.random()**.8)*.92; BOU.boule((CX+u*210,CY+30*z/np.interp(u,a,h)-4,z),.26+.22*g.random(),H(['#FFC46A','#FFDFA0','#FF9A4A','#BFE0FF'][g.integers(4)])*g.uniform(.10,.55),5,3)
    k=.765 if T else .70; b0=np.array([(CX+4)/k,(CY+22.)/k,(45.4 if T else 40.5)/k]); OR=Tas()
    def q(o,s_,c='#F2CE8E',ra='#B98E5A'):  # la pierre en bandes claires et foncées, éclairée par en bas
        n_=max(3,int(s_[2]/.9)); 
        for i in range(n_): f_=1.12-.42*(i/n_); OR.pave(b0+np.array([o[0],o[1],o[2]+s_[2]*i/n_])*k,(s_[0]*k,0,0),(0,s_[1],0),(0,0,s_[2]*k/n_),(H(c) if i%2==0 else H(c)*.5+H(ra)*.5)*f_)
    q((-17,0,-7),(34,8,8)); q((-10,-1,1),(21,8,8)); q((-10,-2,1),(5.8,8,21)); q((-9.2,-2.3,22),(4.2,6,4.4)); OR.boule(b0+np.array([5.5,0,10])*k,np.array([4.9,3,4.9])*k,H('#C8B08A')*.8,18,10); [OR.tube([b0+np.array([5.5+4.95*math.sin(t_)*math.cos(q_),-3.1*math.sin(t_)*abs(math.sin(q_))-.2,10+4.95*math.cos(t_)])*k for t_ in np.linspace(.05,1.6,9)],.16,H('#F2D8A4'),4) for q_ in np.linspace(.15,PI-.15,7)]; OR.tube([b0+np.array([5.5,-.5,14.8])*k,b0+np.array([5.5,-.5,17.2])*k],[.5,.12],H('#FFD88A'),6); [q((-16+3.6*i,-.6,-6.6),(1.5,1,4.6),'#6A5238','#5A4630') for i in range(9)]; [DUR.pave(b0+np.array([-9.0+1.55*i,-2.3,4+0*i])*k,(.75*k,0,0),(0,.4,0),(0,0,3.4*k),H('#3A2A22')) for i in range(3)]; [DUR.pave(b0+np.array([-2.5+2.7*i,-1.3,2.6])*k,(1.3*k,0,0),(0,.4,0),(0,0,3.6*k),H('#3A2A22')) for i in range(4)]
    ST=Tas(); ST.tube([b0+np.array([-7.1,-1,26.2])*k,b0+np.array([-7.1,-1,28.4])*k,b0+np.array([-7.1,-1,31.2])*k,b0+np.array([-7.1,-1,33.0])*k],[1.9,1.6,1.25,.75],H('#FFC83A'),9); ST.boule(b0+np.array([-7.1,-1,33.9])*k,1.0,H('#FFC83A'),9,6); ST.tube([b0+np.array([-6.4,-2,31.4])*k,b0+np.array([-5.2,-2.2,32.4])*k],.55,H('#FFC83A'),6)
    # le fort, à droite
    MUR.pave((94,60,0),(34,0,0),(0,20,0),(0,0,15),H('#C9A878')); MUR.pave((99,58,0),(11,0,0),(0,11,0),(0,0,30),H('#D8B684')); [MUR.pave((99+i*2.3,57.8,30),(1.3,0,0),(0,1.3,0),(0,0,1.7),H('#D8B684')) for i in range(5)]
    # les matières
    m=Mat('mur'); c=attrib(m); p=m.coord(); f=m.math('MULTIPLY',m.entre(m.bruit(.3,5.,.6,vec=p),.3,.72,.62,1.08),m.entre(m.bruit(1.,4.,.6,vec=m.n('Mapping',Vector=p,Scale=(1.6,1.6,.13)).outputs[0]),.34,.70,.78,1.06)); mul=m.n('VectorMath',{'operation':'SCALE'},Vector=c); m.t.links.new(f,mul.inputs['Scale']); mur=m.fin(m.bsdf(Base_Color=mul.outputs[0],Roughness=.92))
    def em(nom,f_): m=Mat(nom); return m.fin(m.n('Emission',Color=attrib(m),Strength=f_))
    MUR.pose('murs',mur); DUR.pose('details',S.mat_col('details',.6,.0)); LUM.pose('vitres',em('vitre',2.0)); TIS.pose('tissus',S.mat_col('tissus',.85,.06)); BOU.pose('ampoules',em('ampoule',5.5),True); NEO.pose('neons',em('neon',2.9),True); OR.pose('bm',S.mat_col('bm',.8,.85),False); ST.pose('statue',S.mat_col('statue',.4,1.7),True); print('FACES',[x.n//4 for x in (MUR,DUR,LUM,BOU,NEO)],flush=True)
    # l'eau du port : un miroir noir qui frissonne
    m=Mat('eau'); p=m.n('Mapping',Vector=m.coord(),Scale=(.55,1.9,1.)).outputs[0]; b=m.math('ADD',m.bruit(1.3,4.,.55,vec=p),m.math('MULTIPLY',m.bruit(.35,2.,.5,vec=p),.8)); eau=m.fin(m.bsdf(Base_Color='#030814',Roughness=.09,Specular_IOR_Level=.8,Normal=m.bosse(b,.30,.35))); maille('eau',np.array([(-500,14.3,0),(500,14.3,0),(500,300,0),(-500,300,0)],float),np.array([(0,1,2,3)]),eau)
    sol=maille('quai',np.array([(-400,-200,.0),(400,-200,.0),(400,12.7,.0),(-400,12.7,.0)],float),np.array([(0,1,2,3)]),uni('quai','#1A1C26',.35))
    # la nuit : du violet au bas, le bleu profond, la lune et les étoiles (les étoiles vivantes sont dans le jeu)
    w=bpy.context.scene.world.node_tree; w.nodes.clear(); m=Mat.__new__(Mat); m.t=w; m.o=w.nodes.new('ShaderNodeOutputWorld'); v=m.n('TexCoord').outputs['Generated']; z=m.n('SeparateXYZ',Vector=v).outputs[2]; ci=m.rampe(z,(0.,'#8A4A5E'),(.05,'#6A3E72'),(.14,'#3A2E78'),(.30,'#1A1E5A'),(.60,'#0A0F38')); mp=m.n('Mapping',Vector=v,Scale=(2.4,2.4,10.)).outputs[0]; nu=m.entre(m.bruit(1.3,6.,.55,vec=mp),.50,.74); fo=m.mel(m.math('MULTIPLY',nu,.42),ci.outputs[0],'#5A4A8E'); w.links.new(m.n('Background',Color=fo,Strength=.34).outputs[0],m.o.inputs[0])
    lu=np.array([-1.0,10.35]) if T else np.array([4.9,7.6]); d=np.array([math.sin(math.radians(lu[0]))*math.cos(math.radians(lu[1])),math.cos(math.radians(lu[0]))*math.cos(math.radians(lu[1])),math.sin(math.radians(lu[1]))]); m=Mat('lune'); q=m.entre(m.bruit(2.2,5.,.6,vec=m.coord(ech=.09)),.40,.62,.50,1.); lm=m.fin(m.n('Emission',Color='#FFF0D6',Strength=m.math('MULTIPLY',q,1.75))); V,F=[],[]; L_=Tas(); L_.boule(np.array(S.CAM)+d*900,10.5 if T else 11.5,H('#FFFFFF'),40,24); L_.pose('lune',lm,True)
    soleil((.45,-.8,.7),.34,'#8FA8FF',4.); aire((0,52,3),(0,78,12),70,1500,'#FFB070'); aire((0,6,16),(0,48,1),60,5200,'#C8D4FF'); return sol
def ss_(a,b,x): t=min(1,max(0,(x-a)/(b-a))); return t*t*(3-2*t)
def ranger(nom,k,q,seuil=1.7):
    lo0,lo1,la0,la1,d0=CADRES[k]; d=d0*q; a=np.load('/tmp/%s_%s.npy'%(nom,k)); b=np.load('/tmp/%s_%s_rive.npy'%(nom,k)); h=len(a); al=b[...,3:]; T=halo(np.concatenate([a,b[...,:3]]).astype(np.float32),d,seuil); a,b=T[:h],T[h:]; q8=lambda x:(np.clip(np.sqrt(np.clip(x/2.4,0,1)),0,1)*255+.5).astype(np.uint8); Image.fromarray(q8(a)).save(ICI+'jeu/%s-%s.webp'%(nom,k),quality=86,method=6); m=(al[...,0]>.05).astype(np.uint8); u=cv2.inpaint(q8(b),1-m,3,cv2.INPAINT_TELEA); Image.fromarray(np.dstack([u,(np.clip(al[...,0],0,1)*255+.5).astype(np.uint8)])).save(ICI+'jeu/%s-%s-rive.webp'%(nom,k),quality=86,method=6,exact=True)
    for n in ('%s-%s'%(nom,k),'%s-%s-rive'%(nom,k)): print('IMAGE',n,Image.open(ICI+'jeu/%s.webp'%n).size,os.path.getsize(ICI+'jeu/%s.webp'%n)//1024,'Ko')
if __name__=='__main__':
    if sys.argv[1]!='finir':
        q=float(sys.argv[2]) if len(sys.argv)>2 else 1.; ech=int(sys.argv[3]) if len(sys.argv)>3 else 40; t=time.time()
        for k in sys.argv[1].split(','):
            neuf(); terre=port(k=='tel'); print('SCENE',k,round(time.time()-t,1),'s',flush=True)
            lo0,lo1,la0,la1,d=CADRES[k]; terre.is_holdout=False; S.vue(k,la0,la1,round((lo1-lo0)*d*q),round((la1-la0)*d*q)); np.save('/tmp/nuit_%s.npy'%k,S.tirer('/tmp/nuit_%s.exr'%k,ech)[...,:3]); terre.is_holdout=True; S.vue(k,-4,0,round((lo1-lo0)*d*q),round(4*d*q)); np.save('/tmp/nuit_%s_rive.npy'%k,S.tirer('/tmp/nuit_%s_rive.exr'%k,ech,True))
    q=float(sys.argv[3 if sys.argv[1]=='finir' else 2]) if len(sys.argv)>2 else 1.
    for k in sys.argv[2 if sys.argv[1]=='finir' else 1].split(','): ranger('nuit',k,q)
