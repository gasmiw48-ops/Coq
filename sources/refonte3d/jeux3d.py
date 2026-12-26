# LA ROUE, LA MACHINE, LES TIRAGES, LA TABLE DES SCORES — mêmes matières que le menu
from outils import *; import matieres as M, decor as D, perso
from decor import cadre, fil, perles, fut, bernacles, L, P
from PIL import Image, ImageDraw, ImageFont, ImageEnhance
EMO='/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf'
def ft(s): return ImageFont.truetype(ICI+'polices/titre.ttf', s)
def emoji(e, t):  # un emoji en image, à la taille voulue
    f=ImageFont.truetype(EMO,109); im=Image.new('RGBA',(170,170),(0,0,0,0)); d=ImageDraw.Draw(im); d.text((85,85),e,font=f,embedded_color=True,anchor='mm'); b=im.getbbox(); im=im.crop(b) if b else im; k=t/max(im.size); a_=im.getchannel('A'); im=ImageEnhance.Brightness(ImageEnhance.Color(im.convert('RGB')).enhance(1.45)).enhance(.86).convert('RGBA'); im.putalpha(a_); return im.resize((max(1,round(im.width*k)),max(1,round(im.height*k))),Image.LANCZOS)
def debout(V, F): return V[:, [0, 2, 1]]*np.array([1,1,1]), F[:, ::-1]   # objet tourné autour de l'axe y (face à nous : y négatif)
def rond(nom, prof, mat, g, n=96, pos=(0,0,0)): V,F=tour(prof,n); V,F=debout(V,F); return maille(nom,V,F,mat,parent=g,pos=pos)

ROUE32=[('🖐️','Main généreuse'),('👑','Roi tyran'),('👀','Œil de lynx'),('🕶️','Dans le noir'),('🔒','Coq bridé'),('💥','Quitte ou double'),('🔄','Sens inverse'),('🤫','Dames muettes'),('💃','La valse'),('❤️','Roi béni'),('🤐','Silence d’or'),('🎯','Collage sauvage'),('🤏','Petite main'),('🔁','Pioche imposée'),('🎲','Fièvre noire'),('🔥','Coq de feu'),('🎺','La zorna'),('🌪️','Chaos total'),('💍','Les noces'),('🫳','Sous la table'),('🧨','Collage risqué'),('🗣️','Dames bavardes'),('🃏','Valets fous'),('👯','Paires bénies'),('⚡','Survoltées'),('⚓','Le Vieux-Port'),('✊','Rois en grève'),('🌠','Étoile filante'),('🏜️','Le mirage'),('🏟️','Le derby'),('🍿','La tchatche'),('🧳','Cousin du bled')]
TONS=['#C8261F','#EDA31A','#0F7A66','#22327C','#E0587A','#5E3FAE','#D9661A','#1F8FA8']

def socle(B, g, l, p, h, nom=None, neon='partie', taille=.40, z=0.):  # le même socle que les colonnes du menu, à la taille voulue
    s=vide('socle',(0,0,z),parent=g); objet('bois',boite(l,p,h,.15,8),B.bois,s)
    for zz,e in ((-.035,.115),(h-.075,.105)): objet('moulure',boite(l+.10,p+.10,e,.045,5),B.laiton,s,(0,0,zz))
    for zz in (.105,h-.105): objet('filet',boite(l+.03,p+.03,.022,.010,3),B.or_,s,(0,0,zz))
    if nom:
        yf=-p/2; hp=h-.42; objet('plaque',boite(l-.30,.06,hp,.028,4),B.nuit,s,(0,yf+.012,.21)); cadre('cadre',l-.27,hp+.03,.11,.030,B.laiton,s,(0,yf-.012,h/2)); cadre('neon',l-.40,hp-.10,.075,.0085,B.neon[neon],s,(0,yf-.022,h/2)); perles('vis',[(sx*(l/2-.075),yf-.004,h/2+sz*(hp/2-.03)) for sx in (1,-1) for sz in (1,-1)],.027,B.vis,s,(1,.5,1))
        texte('ombre',nom,taille,.016,.022,B.or_,s,(0,yf-.034,h/2-.005),large=l-.60); texte('nom',nom,taille,.032,.010,B.ivoire,s,(0,yf-.052,h/2-.005),large=l-.60)
    return s
def pied_pierre(B, g, r, z0, z1, graine=0, n=20, mer=None):  # gros pilier de calcaire sous une machine
    fut(z0,z1-.55,R=r*.80,n=n,creux=.07,mat=B.pierre,parent=g,graine=graine); V,F=tour(arrondir([(r*.78,z1-.62),(r*.82,z1-.55),(r*.82,z1-.46),(r*.86,z1-.40),(r*.93,z1-.25),(r,z1-.12),(r,z1),(.0001,z1)],.04,5),96); maille('chapiteau',V,F,B.pierre,parent=g)
    V,F=tour(arrondir([(r*.84-.05,z1-.60),(r*.84+.02,z1-.60),(r*.84+.05,z1-.545),(r*.84+.02,z1-.49),(r*.84-.05,z1-.49)],.02,5),96); maille('bague',V,F,B.laiton,parent=g)
    if mer is not None: bernacles(g,B,mer,R=r*.80+.02,n=190,graine=graine)

# ============================================================ LA ROUE DU FOLKLORE
def roue(B, g, R=2.0, angle=0.):
    r=vide('roue',parent=g); n=32; tr=vide('tourne',parent=r,rot=(0,angle,0)); ms=[M.email(c,None,'q%d'%i,1.,.5,.15) for i,c in enumerate(TONS)]
    rond('dos',arrondir([(.0001,.30),(R+.20,.30),(R+.30,.22),(R+.30,.0),(R+.0,-.0),(.0001,.0)],.05,5),B.bois2,r); rond('fond',[(.0001,-.02),(R+.05,-.02)],B.laiton,tr)
    for i in range(n):  # quartiers d'émail bombés
        a0,a1=2*np.pi*(i-.5)/n+.012,2*np.pi*(i+.5)/n-.012; a=np.linspace(a0,a1,11); q=np.array([.66,.70,.80,1.1,1.45,1.8,R-.06,R-.02]); A,Q=np.meshgrid(a,q); s=(A-(a0+a1)/2)/((a1-a0)/2); b=np.clip((Q-.66)/.06,0,1)*np.clip((R-.02-Q)/.06,0,1); y=-.05-.050*(1-s**4)*b**.5-.02*(1-s**2)*b; V=np.stack([Q*np.sin(A),y,Q*np.cos(A)],-1).reshape(-1,3); k=np.arange(V.shape[0]).reshape(8,11); F=np.stack([k[:-1,:-1],k[1:,:-1],k[1:,1:],k[:-1,1:]],-1).reshape(-1,4); maille('quartier',V,F[:, ::-1],ms[i%8],parent=tr)
        am=2*np.pi*(i+.5)/n; h=vide('ailette',(0,0,0),(0,am,0),parent=tr); objet('lame',boite(.020,.10,R-.70,.008,2),B.or_,h,(0,-.075,.69))
        # médaillon d'ivoire cerclé d'or
        am=2*np.pi*i/n; m=vide('med',(1.60*math.sin(am),-.125,1.60*math.cos(am)),(0,am,0),parent=tr); f=ICI+'cartes/emo%02d.png'%i
        if not os.path.exists(f): im=Image.new('RGB',(256,256),'#FFF3DC'); e=emoji(ROUE32[i][0],168); im.paste(e,((256-e.width)//2,(256-e.height)//2),e); im.save(f)
        t=np.linspace(0,2*np.pi,40,endpoint=False); V=np.vstack([[0,-.012,0],np.stack([.136*np.cos(t),0*t,.136*np.sin(t)],-1)]); uv=np.vstack([[.5,.5],np.stack([.5+.5*np.cos(t),.5+.5*np.sin(t)],-1)]); F=np.array([(0,1+j,1+(j+1)%40) for j in range(40)]); maille('emo',V,F,M.image(f,.3,.8,'emo%d'%i,.10),uv=uv,parent=m); rond('cercle',[(.128,.03),(.150,.02),(.156,-.004),(.146,-.022),(.132,-.012)],B.or_,m,40)
    rond('bague_int',arrondir([(.60,.0),(.60,-.13),(.64,-.165),(.70,-.15),(.72,-.10),(.72,.0)],.02,4),B.laiton,tr); perles('grains',[(.665*math.sin(a),-.165,.665*math.cos(a)) for a in np.linspace(0,2*np.pi,40,endpoint=False)],.022,B.or_,tr)
    # le tour : gros jonc de laiton et ampoules
    rond('jonc',arrondir([(R-.05,.0),(R-.05,-.13),(R-.02,-.17),(R+.05,-.18),(R+.09,-.24),(R+.24,-.24),(R+.31,-.17),(R+.35,-.05),(R+.35,.10),(R+.30,.16),(R+.1,.16)],.035,6),B.laiton,r,128)
    nb=32; al=B.lampe; et=M.lumiere('#FFB861',2.0,'ampoule2'); pos=[((R+.165)*math.sin(2*np.pi*(i+.5)/nb),-.27,(R+.165)*math.cos(2*np.pi*(i+.5)/nb)) for i in range(nb)]
    for k,mt in ((0,al),(1,et)): perles('ampoules',[p for i,p in enumerate(pos) if i%2==k],.062,mt,r)
    for p in pos: rond('culot',[(.050,.05),(.082,.045),(.090,.010),(.078,-.012),(.055,-.005)],B.or_,r,20,p)
    # le moyeu : émail nuit et coq doré en relief
    rond('moyeu',arrondir([(.61,-.02),(.60,-.10),(.52,-.150),(.30,-.185),(.0001,-.195)],.05,6),B.nuit,r); h=vide('relief',(-.03,-.20,-.36),parent=r,ech=(.60,.24,.60)); perso.poser((0,0,0),0.,1.,h,serre=.8,lacet=0.,tout=M.dore())
    # l'aiguille
    a=vide('aiguille',(0,-.36,R+.32),parent=r); cu=bpy.data.curves.new('aig','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=.05; cu.bevel_depth=.035; cu.bevel_resolution=4; s=cu.splines.new('BEZIER'); s.bezier_points.add(3); pts=[((0,-.60),(-.02,-.52),(.02,-.52)),((.21,.02),(.17,-.16),(.23,.16)),((0,.22),(.14,.23),(-.14,.23)),((-.21,.02),(-.23,.16),(-.17,-.16))]
    for b,(c,l_,r_) in zip(s.bezier_points,pts): b.co=c+(0,); b.handle_left=l_+(0,); b.handle_right=r_+(0,)
    s.use_cyclic_u=True; cu.materials.append(B.or_); lier(o:=bpy.data.objects.new('aig',cu),a); o.rotation_euler=(math.pi/2,0,0); V,F=tour([(math.sin(t)*.125+.0001,math.cos(t)*.075) for t in np.linspace(0,math.pi/2,12)],32); V,F=debout(V*np.array([1,1,-1]),F); maille('rubis',V,F,M.email('#D0101E',None,'rubis',1.),parent=a,pos=(0,-.085,.03)); return r
def scene_roue(B, g, nom='LA ROUE DU FOLKLORE'):
    R=2.0; zc=3.62; socle(B,g,3.7,1.5,.92,nom,'partie',.42)
    for s in (1,-1):  # montants de noyer et ferrures
        fil('montant',[(s*1.35,.42,.86),(s*1.10,.42,1.8),(s*.62,.42,2.95),(s*.20,.42,zc-.05)],.115,B.bois2,g,res=6); V,F=tour(arrondir([(.20,0),(.20,.16),(.15,.24),(.0001,.24)],.03,4),32); maille('sabot',V,F,B.laiton,parent=g,pos=(s*1.35,.42,.90))
    fil('traverse',[(-1.02,.42,2.0),(0,.42,2.06),(1.02,.42,2.0)],.07,B.laiton,g); rond('axe',arrondir([(.0001,.55),(.34,.55),(.36,.48),(.36,.25),(.0001,.25)],.03,4),B.laiton,g,48,(0,.06,zc)); c=vide('centre',(0,0,zc),parent=g); roue(B,c,R,math.radians(-4)); pied_pierre(B,g,1.75,-4.2,-.03,3,22); return zc+R+.33

# ============================================================ LES MACHINES À TIRER
def bande(f, lignes, larg=900, haut=200, taille=92, centre=False):  # le ruban d'ivoire du rouleau : une ligne par nom
    im=Image.new('RGB',(larg,haut*len(lignes)),'#FBF0D8'); d=ImageDraw.Draw(im)
    for i,(e,t,c) in enumerate(lignes):
        y=haut*i; d.rectangle((0,y,larg,y+3),fill='#CFA45A'); d.rectangle((0,y+haut-4,larg,y+haut-1),fill='#E7CF9E'); w=d.textlength(t,font=ft(taille)); tot=w+140; x=(larg-tot)/2 if centre else 70
        if len(e)==1 and e.isalpha(): d.ellipse((x,y+haut/2-54,x+108,y+haut/2+54),fill=c,outline='#C98F2E',width=6); d.text((x+54,y+haut/2-2),e,font=ft(72),fill='#0B0F1E',anchor='mm')
        else: q=emoji(e,112); im.paste(q,(int(x+54-q.width/2),int(y+haut/2-q.height/2)),q)
        k='#14204F'; d.text((x+140,y+haut/2-3),t,font=ft(taille),fill=k,anchor='lm')
    im.save(f); return f
def rouleau(B, g, f, n, l, rayon, pas, decal=0.):  # cylindre d'ivoire ; n lignes dans l'image, pas : hauteur d'une ligne ; decal : ligne au centre
    an=pas/rayon; t=np.linspace(-1.35,1.35,72); x=np.array([-l/2,l/2]); T,X=np.meshgrid(t,x,indexing='ij'); V=np.stack([X,-rayon*np.cos(T),-rayon*np.sin(T)],-1).reshape(-1,3); v=1-((T/an)+decal+.5)/n; uv=np.stack([X/l+.5,v],-1).reshape(-1,2); k=np.arange(len(V)).reshape(72,2); F=np.stack([k[:-1,0],k[:-1,1],k[1:,1],k[1:,0]],-1); m=M.image(f,.42,.25,'ruban_'+os.path.basename(f)); m.node_tree.nodes['Image Texture'].extension='REPEAT'; maille('ruban',V,F[:, ::-1],m,uv=uv,parent=g)
    for s in (1,-1): V,F=tour(arrondir([(rayon-.02,0),(rayon+.035,0),(rayon+.035,.05),(rayon-.02,.05)],.01,3),72); maille('flasque',V[:,[2,0,1]]*np.array([1,1,1]),F,B.laiton,parent=g,pos=(s*(l/2+.0)-(.05 if s<0 else 0),0,0))
def fenetre(B, g, z, l, h, f, n, pas, rayon, decal, yf, titre=None, fleches=True):  # une ouverture : creux sombre, rouleau, vitre, cadre de laiton
    e=vide('fenetre',(0,yf,z),parent=g); noir=Mat('noir'); noir=noir.fin(noir.bsdf(Base_Color='#0A0710',Roughness=.7));
    V=np.array([(-l/2,0,-h/2),(l/2,0,-h/2),(l/2,0,h/2),(-l/2,0,h/2),(-l/2,.55,-h/2-.1),(l/2,.55,-h/2-.1),(l/2,.55,h/2+.1),(-l/2,.55,h/2+.1)]); maille('creux',V,np.array([(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0),(4,7,6,5)]),noir,lisse=False,parent=e)
    c=vide('cyl',(0,rayon+.055,0),parent=e); rouleau(B,c,f,n,l-.06,rayon,pas,decal); cadre('cadre1',l+.10,h+.10,.12,.062,B.laiton,e,(0,-.02,0)); cadre('cadre2',l-.01,h-.01,.08,.020,B.or_,e,(0,-.045,0))
    v=objet('vitre',boite(l,.02,h,.005,1),B.verre,e,(0,-.012,-h/2)); v.visible_shadow=False
    for zz,w in ((h/2-.02,9.*l),(-h/2+.02,3.*l)): q=aire((0,0,0),(0,0,-1),.2,w,'#FFDDA8','RECTANGLE'); q.data.size=l*.9; q.data.size_y=.05; q.parent=e; q.location=(0,.02,zz); q.rotation_euler=(math.radians(-38 if zz>0 else 218),0,0)
    if fleches:
        for s in (1,-1): V=np.array([(0,-.05,0),(-s*.0,-.05,0)]); cu=bpy.data.curves.new('fl','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=.035; cu.bevel_depth=.025; cu.bevel_resolution=3; q=cu.splines.new('POLY'); q.points.add(2); [setattr(q.points[i],'co',p+(0,1)) for i,p in enumerate(((-s*.155,0),(s*.045,.125),(s*.045,-.125)))]; q.use_cyclic_u=True; cu.materials.append(M.email('#A80310',None,'fleche',1.)); o=bpy.data.objects.new('fl',cu); lier(o,e); o.location=(s*(l/2+.10),-.10,0); o.rotation_euler=(math.pi/2,0,0)
    if titre: yy=-.03; w=min(l,.20*len(titre)+.5); objet('pl',boite(w,.05,.27,.03,4),B.nuit,e,(0,yy,h/2+.20)); cadre('cp',w+.03,.30,.08,.018,B.or_,e,(0,yy-.022,h/2+.335)); texte('t',titre,.185,.012,.006,B.ivoire,e,(0,yy-.05,h/2+.335),large=w-.16)
    return e
def caisse(B, g, l, p, h, arche, trous=()):  # la caisse de noyer au fronton arrondi, bordée de laiton ; trous : (z, largeur, hauteur) des fenêtres
    def contour(m=0., n=26):
        w=l/2-m; pts=[(w,m),(w,h-arche)]; a=np.linspace(0,np.pi,n); pts+=[(w*math.cos(t),h-arche+(arche-m)*math.sin(t)**.8) for t in a[1:-1]]; return pts+[(-w,h-arche),(-w,m)]
    def plein(nom,m,ep,bis,mat,y):
        cu=bpy.data.curves.new(nom,'CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=ep/2-bis; cu.bevel_depth=bis; cu.bevel_resolution=5; s=cu.splines.new('POLY'); c=contour(m); s.points.add(len(c)-1); [setattr(s.points[i],'co',(x,z,0,1)) for i,(x,z) in enumerate(c)]; s.use_cyclic_u=True
        for zt,lt,ht in trous: t=cu.splines.new('POLY'); t.points.add(3); [setattr(t.points[i],'co',(x*(lt/2+bis+.012),zt+k*(ht/2+bis+.012),0,1)) for i,(x,k) in enumerate(((-1,-1),(-1,1),(1,1),(1,-1)))]; t.use_cyclic_u=True
        cu.materials.append(mat); o=bpy.data.objects.new(nom,cu); o.location=(0,y,0); o.rotation_euler=(math.pi/2,0,0); return lier(o,g)
    plein('caisse',.06,p,.06,B.bois,0); plein('face',.26,.06,.02,B.nuit,-p/2-.005)
    for m,ep,mat,y in ((.045,.075,B.laiton,-p/2+.0),(.23,.034,B.or_,-p/2-.030),(.045,.075,B.laiton,p/2)):
        c=contour(m,40); cu=bpy.data.curves.new('bord','CURVE'); cu.dimensions='3D'; cu.bevel_depth=ep; cu.bevel_resolution=5; s=cu.splines.new('POLY'); s.points.add(len(c)-1); [setattr(s.points[i],'co',(x,y,z,1)) for i,(x,z) in enumerate(c)]; s.use_cyclic_u=True; s.use_smooth=True; cu.materials.append(mat); lier(bpy.data.objects.new('bord',cu),g)
    c=contour(.135,60)[1:-1]; c=[q for q in c if q[1]>h-arche-.02]; d=np.cumsum([0]+[math.dist(a,b) for a,b in zip(c[:-1],c[1:])]); k=17; pos=[]
    for t in np.linspace(.02,.98,k): i=int(np.searchsorted(d,t*d[-1])); i=min(max(i,1),len(c)-1); u=(t*d[-1]-d[i-1])/(d[i]-d[i-1]+1e-9); pos.append((c[i-1][0]*(1-u)+c[i][0]*u,-p/2-.035,c[i-1][1]*(1-u)+c[i][1]*u))
    et=M.lumiere('#FFB861',2.2,'ampoule3'); perles('amp',pos[::2],.058,B.lampe,g); perles('amp2',pos[1::2],.058,et,g)
    for q in pos: rond('culot',[(.046,.03),(.076,.025),(.084,-.002),(.072,-.018),(.050,-.010)],B.or_,g,20,q)
    # soubassement et pieds
    objet('base',boite(l+.24,p+.24,.20,.07,6),B.laiton,g,(0,0,-.16)); objet('base2',boite(l+.10,p+.10,.10,.04,4),B.bois2,g,(0,0,.02))
def levier(B, g, x, z, baisse=0.):
    a=vide('levier',(x,-.05,z),parent=g); V,F=tour(arrondir([(.0001,0),(.27,0),(.27,.08),(.20,.14),(.13,.20),(.0001,.20)],.03,5),40); maille('rotule',V[:,[2,0,1]],F,B.laiton,parent=a); b=vide('bras',(.17,0,0),(math.radians(-16+baisse),0,0),parent=a); fil('tige',[(0,0,0),(.02,0,.5),(.05,0,1.0),(.05,0,1.42)],.050,B.acier,b); V,F=tour([(math.sin(t)*.19+.0001,-math.cos(t)*.19) for t in np.linspace(0,math.pi,26)],40); maille('boule',V,F,M.email('#D2131D',None,'boule',1.),parent=b,pos=(.05,0,1.56)); V,F=tour(arrondir([(.06,0),(.12,.01),(.12,.07),(.06,.09)],.012,4),30); maille('col',V,F,B.or_,parent=b,pos=(.05,0,1.33))
def bac(B, g, l, p, z, graine=0):  # le bac à jetons
    e=vide('bac',(0,-p/2-.02,z),parent=g); V,F=tour(arrondir([(.62,.0),(.70,.02),(.74,.10),(.70,.16),(.62,.14),(.56,.04),(.0001,.02)],.03,5),72); V[:,1]=np.where(V[:,1]>0,V[:,1]*.1,V[:,1]*.62); V[:,0]*=1.15; maille('coupelle',V,F,B.laiton,parent=e); rg=np.random.default_rng(graine)
    V0,F0=tour(arrondir([(.0001,-.018),(.105,-.018),(.112,-.008),(.112,.012),(.100,.018),(.085,.012),(.0001,.012)],.006,3),28)
    for i in range(24): q=maille('jeton',V0,F0,B.or_ if i%4 else B.cuivre,parent=e,pos=(rg.uniform(-.50,.50),-rg.uniform(.05,.27),.07+.022*(i//5)+rg.uniform(0,.02)),rot=(rg.uniform(-.5,.5),rg.uniform(-.5,.5),rg.uniform(0,6)))
POUV=[('🐺','LE LOUP SOLITAIRE','#7C9BF2'),('👻','LE FANTÔME','#B9C4E0'),('⚔️','LE DUEL','#4F6FE0'),('🤝','LE PACTE','#39B89F'),('🕺','L’AMBIANCEUR','#EE5C93')]
def machine_pouvoirs(B, g):
    l,p,h=3.3,1.5,4.15; pied_pierre(B,g,2.35,-4.5,-.16,5,26); caisse(B,g,l,p,h,1.05,[(1.92,2.46,1.52)]); f=bande(ICI+'cartes/pouvoirs.png',POUV,1040,200,92); fenetre(B,g,1.92,2.46,1.52,f,len(POUV),.50,1.02,2,-p/2-.045)
    t=vide('fronton',(0,-p/2-.05,3.12),parent=g); objet('pl',boite(2.30,.05,.42,.05,4),B.nuit,t,(0,0,-.21)); texte('o','POUVOIRS',.50,.02,.024,B.or_,t,(0,-.035,.0),large=2.1); texte('t','POUVOIRS',.50,.035,.010,B.ivoire,t,(0,-.055,.005),large=2.1); levier(B,g,l/2,1.55); bac(B,g,l,p,.42,2)
    return h
NOMS=[('S','SAMY','#2DF5C3'),('M','MOMO','#FF3BD1'),('J','JAZIL','#3BF3FF'),('H','HAMZA','#FFD23F')]
def machine_tirages(B, g):
    l,p,h=3.1,1.5,5.05; pied_pierre(B,g,2.25,-4.5,-.16,6,26); caisse(B,g,l,p,h,1.0,[(3.02-1.12*i,2.20,.58) for i in range(3)]); f=bande(ICI+'cartes/noms.png',NOMS,900,200,112,True)
    for i,(t,q) in enumerate((('QUI COMMENCE',1),('QUI DISTRIBUE',0),('QUI NOTE',2))): fenetre(B,g,3.02-1.12*i,2.20,.58,f,len(NOMS),.50,.62,q,-p/2-.045,t)
    e=vide('fronton',(0,-p/2-.05,4.24),parent=g); texte('o','TIRAGE AU SORT',.36,.02,.020,B.or_,e,(0,-.02,0),large=2.05); texte('t','TIRAGE AU SORT',.36,.035,.009,B.ivoire,e,(0,-.04,.004),large=2.05); levier(B,g,l/2,2.2); return h

# ============================================================ LA TABLE DES SCORES
import colorsys
def franc(c):  # la même teinte, plus dense (le rendu délave les couleurs très claires)
    r,g,b=[int(c[i:i+2],16)/255 for i in (1,3,5)]; h,s,v=colorsys.rgb_to_hsv(r,g,b); r,g,b=colorsys.hsv_to_rgb(h,min(1,s*1.35+.1),v*.86); return '#%02X%02X%02X'%tuple(round(x*255) for x in (r,g,b))
def medaillon(B, m, e):  # petit médaillon d'ivoire cerclé d'or avec un emoji
    f=ICI+'cartes/med_%s.png'%'_'.join('%x'%ord(q) for q in e)
    if not os.path.exists(f): im=Image.new('RGB',(256,256),'#FFF3DC'); q=emoji(e,160); im.paste(q,((256-q.width)//2,(256-q.height)//2),q); im.save(f)
    t=np.linspace(0,2*np.pi,40,endpoint=False); V=np.vstack([[0,-.012,0],np.stack([.136*np.cos(t),0*t,.136*np.sin(t)],-1)]); uv=np.vstack([[.5,.5],np.stack([.5+.5*np.cos(t),.5+.5*np.sin(t)],-1)]); maille('emo',V,np.array([(0,1+j,1+(j+1)%40) for j in range(40)]),M.image(f,.3,.8,'med',.10),uv=uv,parent=m); rond('cercle',[(.128,.03),(.150,.02),(.156,-.004),(.146,-.022),(.132,-.012)],B.or_,m,40)
def colonne_score(B, nom, score, c, x, y, z, rot, premier=False, info='', pct='', lim=100, ech=1., role=None):
    g=vide('score_'+nom,(x,y,z),(0,0,rot),ech); l,p,h=2.56,1.66,2.30; hv=1.62; fut((-1.4-z)/ech,-.60,mat=B.pierre,parent=g,graine=len(nom)+score)
    V,F=tour(arrondir([(.44,-.66),(.47,-.60),(.47,-.52),(.50,-.46),(.62,-.34),(.80,-.17),(.90,-.07),(.90,0),(.0001,0)],.03,5),72); maille('chapiteau',V,F,B.pierre,parent=g)
    for zz,r in ((-.60,.50),(-.27,.73)): V,F=tour(arrondir([(r-.05,zz-.045),(r+.012,zz-.045),(r+.035,zz),(r+.012,zz+.045),(r-.05,zz+.045)],.018,5),72); maille('bague',V,F,B.laiton,parent=g)
    socle(B,g,l,p,h); yf=-p/2; ne=M.lumiere(c,4.5,'neon_'+nom); em=M.email(c,None,'email_'+nom,1.,.5,.1); objet('plaque',boite(l-.26,.06,h-.40,.028,4),B.nuit,g,(0,yf+.012,.20)); cadre('cadre',l-.23,h-.37,.11,.030,B.laiton,g,(0,yf-.012,h/2)); cadre('neon',l-.36,h-.50,.075,.0095,ne,g,(0,yf-.022,h/2))
    # le nom sur une barrette d'émail à sa couleur, le score en gros chiffres d'ivoire cerclés d'or, les infos dessous
    zn=h-.545; objet('barrette',boite(l-.50,.05,.42,.04,4),em,g,(0,yf-.030,zn-.21)); cadre('cb',l-.48,.44,.07,.016,B.or_,g,(0,yf-.052,zn)); fo=Mat('encre'); fo=fo.fin(fo.bsdf(Base_Color='#0A1030',Roughness=.4,Coat_Weight=.5)); texte('nom',nom.upper(),.385,.012,.005,fo,g,((-.13 if role else 0),yf-.062,zn-.002),large=l-1.0)
    if role: m=vide('role',(l/2-.47,yf-.075,zn),parent=g,ech=1.12); medaillon(B,m,role)
    zs=.54+(zn-.21-.54)/2+.01; texte('so',str(score),1.20,.03,.036,B.or_,g,(0,yf-.045,zs-.005),large=l-.55); texte('s',str(score),1.20,.060,.016,B.ivoire,g,(0,yf-.075,zs),large=l-.55)
    for t_,x_,al in ((info,-(l/2-.33),'LEFT'),(pct,l/2-.33,'RIGHT')):
        if t_: o=texte('info',t_,.200,.010,.004,B.ivoire,g,(x_,yf-.045,.425)); o.data.align_x=al
    # la jauge
    zb=h+.045; R=.80; V,F=tour(arrondir([(.66,0),(1.0,0),(1.0,.06),(.95,.075),(.95,.115),(.90,.14),(.87,.19),(.82,.20),(.76,.20),(.74,.10),(.66,.09)],.018,5),96); maille('collier',V,F,B.laiton,parent=g,pos=(0,0,zb)); perles('rivets',[(.965*math.cos(a),.965*math.sin(a),zb+.072) for a in np.linspace(0,6.283,24,endpoint=False)],.020,B.or_,g)
    zv=zb+.13; t=np.linspace(0,1,26); re=R+.02*np.sin(np.pi*t)**.8-.02*np.clip((t-.93)/.07,0,1); ri=re-.040; pr=[(a,b*hv) for a,b in zip(re,t)]+[(re[-1]-.02,hv+.012)]+[(a,b*hv) for a,b in zip(ri[::-1],t[::-1])]; V,F=tour(pr+[pr[0]],96); maille('verre',V,F,B.verre,parent=g,pos=(0,0,zv))
    hl=.07+(hv-.12)*min(1,score/lim); rl=R-.052; a=np.linspace(0,2*np.pi,72,endpoint=False); q=[(.0001,0),(rl-.03,0),(rl,.03)]+[(rl,z_) for z_ in np.linspace(.05,max(.06,hl-.02),6)]; V,F=tour(q,72); n=len(V); rr=np.array([rl-.006,rl*.85,rl*.6,rl*.3,.0001]); A,Q=np.meshgrid(a,rr); Z=hl+.018*np.sin(A*2+score)*(Q/rl)**2+.012*np.sin(Q*14+A*3)+.03*np.clip((Q/rl-.93)/.07,0,1); W=np.stack([Q*np.cos(A),Q*np.sin(A),Z],-1).reshape(-1,3); k=np.arange(5*72).reshape(5,72); kj=np.roll(k,-1,1); G=np.stack([k[:-1],kj[:-1],kj[1:],k[1:]],-1).reshape(-1,4)+n; jo=np.stack([np.arange(n-72,n),np.roll(np.arange(n-72,n),-1),kj[0]+n,k[0]+n],-1); maille('liquide',np.vstack([V,W]),np.vstack([F,jo,G]),M.liquide(franc(c),.34,'liq_'+nom),parent=g,pos=(0,0,zv+.03))
    if score>8: rg=np.random.default_rng(score); bl=Mat('bulle'); bl=bl.fin(bl.bsdf(Base_Color='#FFFFFF',Roughness=.0,IOR=1.12,Transmission_Weight=1.,Emission_Color=c,Emission_Strength=.6)); perles('bulles',[(rg.uniform(-.5,.5),rg.uniform(-.55,.1),zv+rg.uniform(.10,hl)) for _ in range(int(5+score*.3))],.026,bl,g)
    # la règle graduée de laiton
    fil('regle',[(R+.115,-.12,zv+.05),(R+.115,-.12,zv+hv*.5),(R+.115,-.12,zv+hv-.02)],.017,B.or_,g)
    for v in range(0,101,10): z_=zv+.09+(hv-.14)*v/100; lo=.14 if v%50==0 else .075; objet('trait',boite(lo,.022,.022,.006,2),B.or_,g,(R+.115+lo/2,-.13,z_-.011))
    for v in (50,100):  # petites plaques d'émail : 50 et 100
        z_=zv+.09+(hv-.14)*v/100; lp_=.46 if v==50 else .60; xp=R+.27+lp_/2; objet('pl%d'%v,boite(lp_,.05,.32,.03,4),B.nuit if v==50 else M.email('#8E0710',None,'cent',1.,.5,0.),g,(xp,-.15,z_-.16)); cadre('cp%d'%v,lp_+.02,.34,.07,.014,B.or_,g,(xp,-.175,z_)); texte('n%d'%v,str(v),.27,.014,.007,B.ivoire,g,(xp,-.19,z_-.002))
    zc=zv+hv; V,F=tour(arrondir([(.70,-.05),(.84,-.05),(.90,-.03),(.92,.03),(.91,.085),(.85,.11),(.78,.115),(.70,.10)],.02,5),96); maille('bague_haut',V,F,B.laiton,parent=g,pos=(0,0,zc)); V,F=tour(arrondir([(.83,.09),(.80,.17),(.69,.225),(.54,.25),(.0001,.25)],.03,6),96); maille('couvercle',V,F,B.bois2,parent=g,pos=(0,0,zc)); V,F=tour(arrondir([(.49,.235),(.52,.262),(.49,.285),(.0001,.285)],.015,5),72); maille('plateau',V,F,B.laiton,parent=g,pos=(0,0,zc)); perles('rivets2',[(.91*math.cos(a),.91*math.sin(a),zc+.03) for a in np.linspace(0,6.283,20,endpoint=False)],.018,B.or_,g)
    V,F=tour([(.0001,-.052),(.62,-.052)],48); la=maille('lampe',V,F,B.lampe,parent=g,pos=(0,0,zc-.004)); la.visible_camera=False; q=bpy.data.lights.new('spot','SPOT'); q.energy=55; q.color=hexa('#FFDDAA',False); q.spot_size=math.radians(74); q.spot_blend=.6; q.shadow_soft_size=.22; o=bpy.data.objects.new('spot',q); o.location=(0,0,zc-.10); lier(o,g)
    if not premier: V,F=tour(arrondir([(.0001,.28),(.14,.285),(.10,.32),(.075,.36),(.10,.385),(.0001,.40)],.012,4),40); maille('col',V,F,B.or_,parent=g,pos=(0,0,zc)); V,F=tour([(math.sin(a)*.145+.0001,.52-math.cos(a)*.145) for a in np.linspace(0,math.pi,24)],40); maille('pomme',V,F,em,parent=g,pos=(0,0,zc))
    bernacles(g,B,(-z)/ech,graine=score+3); g['haut']=z+ech*(zc+.285); return g
