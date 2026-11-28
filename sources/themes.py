# Génère themes.css : les thèmes « café maghrébin » et « casino luxe ».
# Le thème « néon arcade » est le style d'origine de l'app (aucune surcharge).
import math, urllib.parse

def poly(pts,fill,sw=1.2,stroke='#1A0F08'):
    return '<polygon points="%s" fill="%s" stroke="%s" stroke-width="%s"/>'%(' '.join("%.1f,%.1f"%p for p in pts),fill,stroke,sw)
def star(cx,cy,r,ri,fill):
    return poly([(cx+(r if i%2==0 else ri)*math.cos(i*math.pi/8),cy+(r if i%2==0 else ri)*math.sin(i*math.pi/8)) for i in range(16)],fill)
def uri(svg): return "url(\"data:image/svg+xml,"+urllib.parse.quote(svg)+"\")"
T=80
z=[]
for (x,y) in [(0,0),(T,0),(0,T),(T,T)]:
    z.append(star(x,y,T*.42,T*.26,'#2B4BA6')); z.append(star(x,y,T*.18,T*.11,'#2F8F7A'))
z.append(poly([(T/2+a*T*.3,T/2+b*T*.3) for a,b in [(0,-1),(.32,-.32),(1,0),(.32,.32),(0,1),(-.32,.32),(-1,0),(-.32,-.32)]],'#C2523A',1))
ZELLIGE=uri('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#E9D7B1"/>%s</svg>'%''.join(z))
# casino : losanges damassés or sur vert
D='<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="#0F3B29"/>'+poly([(30,4),(56,30),(30,56),(4,30)],'none',1.2,'#C9A44C')+poly([(30,18),(42,30),(30,42),(18,30)],'#163F2D',1,'#8E7432')+'<circle cx="30" cy="30" r="3" fill="#C9A44C"/></svg>'
DAMAS=uri(D)

THEMES={
 'cafe':dict(motif=ZELLIGE,motifTaille='64px',
   bg='#2A170B',bg2='#3E2414',nuit='#120A05',txt='#F7EBD3',dim='#DCC7A3',dim2='#A98F6B',
   surf='rgba(240,200,140,.07)',surf2='rgba(240,179,58,.15)',line='rgba(201,160,78,.36)',line2='rgba(79,195,161,.5)',
   c='#4FC3A1',m='#D9633F',v='#5470D0',o='#F0B33A',vert='#4FC3A1',rouge='#D9633F',bleu='#4FA3D9',
   halo='rgba(255,170,80,.22)',fond1='rgba(42,23,11,.93)',fond2='rgba(18,10,5,.97)',
   disp="'El Messiri','Lalezar',Georgia,serif",titre="'Lalezar','El Messiri',Georgia,serif",
   or1='#FFF1CF',or2='#F0B33A',or3='#B8792A',ombre='#4A2A14',laiton='#C9A04E',orclair='#F6D58C',
   p1='#E07A4C',p2='#B6452C',p3='#6B2A18',s1='#45B394',s2='#2A7F68',s3='#18493C',
   badge='#2F8F7A',creme='#FFF6E2',sombre='rgba(26,15,8,.62)',fen1='#3A2212',fen2='#221309',splashbg='#1A0F09',
   nav=['#F0B33A','#4FC3A1','#E07A4C','#7E9BE6'],roue=['#2B4BA6','#C2523A','#2F8F7A','#E9A23B','#7B3F8C'],
   dos='#1E5446'),
 'casino':dict(motif=DAMAS,motifTaille='46px',
   bg='#0C2A1E',bg2='#123D2B',nuit='#050F0A',txt='#F6EEDC',dim='#D8C9A2',dim2='#9E9070',
   surf='rgba(212,175,55,.07)',surf2='rgba(212,175,55,.16)',line='rgba(212,175,55,.38)',line2='rgba(212,175,55,.6)',
   c='#3FB07A',m='#B3202A',v='#2C6E9B',o='#D4AF37',vert='#3FB07A',rouge='#C0283A',bleu='#3E8FC2',
   halo='rgba(255,230,160,.18)',fond1='rgba(10,36,25,.92)',fond2='rgba(4,14,9,.97)',
   disp="'Cinzel','Playfair Display',Georgia,serif",titre="'Cinzel','Playfair Display',Georgia,serif",
   or1='#FFF4CC',or2='#D4AF37',or3='#8E6E1C',ombre='#2A1E06',laiton='#D4AF37',orclair='#F2DC8C',
   p1='#C0283A',p2='#7E1020',p3='#3E0710',s1='#1F7A4D',s2='#0F4C2F',s3='#062A19',
   badge='#7E1020',creme='#FFF6E2',sombre='rgba(5,20,13,.66)',fen1='#123D2B',fen2='#071D13',splashbg='#06140D',
   nav=['#D4AF37','#3FB07A','#E0526A','#7FB6E0'],roue=['#B3202A','#151515'],
   dos='#7E1020'),
}

TPL='''
/* ---------- thème {nom} ---------- */
{R}{{
  --neon-c:{c}; --neon-m:{m}; --neon-v:{v}; --neon-o:{o};
  --bg:{bg}; --bg2:{bg2}; --nuit:{nuit};
  --surf:{surf}; --surf2:{surf2}; --line:{line}; --line2:{line2};
  --txt:{txt}; --dim:{dim}; --dim2:{dim2};
  --or:{o}; --vert:{vert}; --rouge:{rouge}; --bleu:{bleu}; --violet:{v};
  --disp:{disp};
  --lueur-c:0 0 10px {c}99; --lueur-m:0 0 12px {m}99; --lueur-o:0 0 12px {o}a6;
  --motif:{motif};
  --a1:{o};--a2:{m};--a3:{c};
  background:radial-gradient(110% 60% at 50% 0%,{halo} 0%,transparent 60%),linear-gradient(180deg,{fond1},{fond2}),var(--motif) 0 0/{motifTaille} {motifTaille};
  background-attachment:fixed}}
{R}[data-ambiance="partie"]{{--a1:{c};--a2:{o};--a3:{m}}}
{R}[data-ambiance="folklore"]{{--a1:{m};--a2:{o};--a3:{v}}}
{R}[data-ambiance="stats"]{{--a1:{v};--a2:{c};--a3:{o}}}
{R}[data-ambiance="profils"]{{--a1:{c};--a2:{o};--a3:{m}}}
{R} #decor{{background:linear-gradient(180deg,transparent 55%,{nuit}8c),radial-gradient(70% 40% at 50% 100%,{o}24,transparent 70%)}}
{R} #decor>*{{display:none!important}}
{R} #decor::after{{content:"";position:absolute;left:0;right:0;bottom:0;height:10px;background:linear-gradient(90deg,{laiton},{orclair},{laiton});opacity:.55}}
{R} #nav{{background:{nuit}f5;border-top:1px solid {line};box-shadow:0 -6px 30px {o}1f}}
{R} #nav .onglet:nth-child(4n+1){{--o:{nav0}!important}}
{R} #nav .onglet:nth-child(4n+2){{--o:{nav1}!important}}
{R} #nav .onglet:nth-child(4n+3){{--o:{nav2}!important}}
{R} #nav .onglet:nth-child(4n){{--o:{nav3}!important}}
{R} .btn-tourner{{background:linear-gradient(180deg,{orclair},{o} 45%,{m})!important;color:{ombre}!important;border-color:{or1}!important;box-shadow:0 6px 0 {p3},0 0 26px {o}66!important}}
{R} .mn-roue svg{{filter:drop-shadow(0 0 18px {o}59)!important}}
{roueCss}
/* accueil 3D */
{R} #splash.sp-3d{{background:{splashbg}}}
{R} #splash.sp-3d .arene{{display:none}}
{R} #splash.sp-3d::before{{content:"";position:absolute;inset:0;pointer-events:none;z-index:1;background:radial-gradient(75% 42% at 50% 38%,{nuit}b8,{nuit}40 75%,{nuit}73)}}
{R} #splash.sp-3d .t-haut span{{color:{orclair}!important;text-shadow:0 2px 0 {ombre},0 0 18px {o}80!important;font-family:{titre}}}
{R} #splash.sp-3d .t-bas{{font-family:{titre}!important;background:linear-gradient(180deg,{or1},{or2} 55%,{or3})!important;-webkit-background-clip:text!important;background-clip:text!important;color:transparent!important;filter:drop-shadow(0 4px 0 {ombre}) drop-shadow(0 0 22px {o}73)}}
{R} #splash.sp-3d .t-bas em{{color:inherit}}
{R} #splash.sp-3d .by{{background:{badge}!important;color:{creme}!important;box-shadow:0 0 0 3px {laiton},0 6px 18px rgba(0,0,0,.4)!important}}
{R} #splash.sp-3d .jouer{{background:linear-gradient(180deg,{p1},{p2})!important;color:{creme}!important;border:3px solid {orclair}!important;box-shadow:0 6px 0 {p3},0 0 30px {p1}73!important;font-family:{titre};letter-spacing:.14em}}
{R} #splash.sp-3d .enligne-btn{{background:linear-gradient(180deg,{s1},{s2});color:{creme};border-color:{orclair};box-shadow:0 5px 0 {s3},0 0 22px {s1}59}}
{R} #splash.sp-3d .sp-sec button{{background:{sombre}!important;border:2px solid {laiton}!important;color:{orclair}!important}}
{R} #splash.sp-3d .insere{{color:{orclair}!important;text-shadow:0 0 10px {o}99}}
{R} #splash.sp-3d .emblem{{filter:drop-shadow(0 0 16px {o}99)}}
/* jeu en ligne */
{R} #enligne{{background:radial-gradient(110% 60% at 50% 0%,{halo},transparent 60%),linear-gradient(180deg,{fond1},{fond2}),var(--motif) 0 0/{motifTaille} {motifTaille}}}
{R} .el-hero h1{{background:linear-gradient(90deg,{orclair},{p1},{s1});-webkit-background-clip:text;background-clip:text;font-family:{titre};font-weight:400;font-size:34px}}
{R} .el-btn.prim{{background:linear-gradient(180deg,{p1},{p2});border-color:{orclair};box-shadow:0 4px 0 {p3}}}
{R} .el-btn.coq{{background:linear-gradient(180deg,{orclair},{o});color:{ombre}}}
{R} .el-btn.colle{{background:{s1}24;border-color:{s1};color:{txt}}}
{R} .el-btn.colle.on{{background:{s1};color:{nuit}}}
{R} .el-btn.roue{{background:linear-gradient(90deg,{o},{m});color:{ombre}}}
{R} .el-bloc,{R} .el-j,{R} .el-moi,{R} .el-bl{{background:{sombre};border-color:{line}}}
{R} .el-codebox{{background:linear-gradient(135deg,{o}2e,{s1}24);border-color:{laiton}99}}
{R} .el-seg button.on{{background:{p1}38;border-color:{p1}}}
{R} .el-folkbar span{{background:{s1}2e;border-color:{s1}80}}
{R} .el-fen-in{{background:linear-gradient(180deg,{fen1},{fen2});border-color:{laiton}73}}
{R} .el-titre b,{R} .el-statut b{{color:{o}}}
{R} .elc.dos{{background:{dos} var(--motif) 0 0/22px 22px;border-color:{laiton};background-blend-mode:multiply}}
{R} .elc.dos span{{background:{dos};border-radius:50%;padding:2px}}
{R} .el-folkbtn{{background:{o}24;border-color:{laiton}}}
{R} .el-x{{background:{sombre};border-color:{line}}}
{R} .bloc{{background:linear-gradient(180deg,{bg2}d9,{nuit}c7);border-color:{line}}}
{R} .tete h1{{font-family:{disp}}}
'''

COMMUN='''/* ============================================================
   LES THÈMES : café maghrébin, casino luxe (le néon arcade est le style d'origine)
   ============================================================ */
canvas.sp3d{position:absolute;inset:0;width:100%;height:100%;display:block}
#splash .splash-in{position:relative;z-index:2}
.roue-boite.roue-3d .roue-svg,.roue-boite.roue-3d .roue-amp,.roue-boite.roue-3d .roue-fleche{opacity:0}
canvas.roue3d{position:absolute;inset:-6%;width:112%;height:112%;display:block;pointer-events:none}
.el-3d{position:relative;height:min(62vh,560px);margin:4px calc(-1*max(14px,env(safe-area-inset-left,0px)));overflow:hidden;touch-action:manipulation}
.el-3d canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.el-moi3d{text-align:center;font-size:13.5px;color:var(--dim);margin:2px 0 4px}
.el-moi3d b{color:var(--jc)}
.el-moi3d em{color:var(--or);font-style:normal;font-weight:800}
.th-l{display:grid;gap:8px}
.th{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:14px;cursor:pointer;text-align:left;
  border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);color:inherit;font:inherit}
.th.on{border-color:var(--or);box-shadow:0 0 0 1px var(--or),0 0 16px rgba(255,210,100,.2)}
.th i{flex:none;width:46px;height:46px;border-radius:12px;border:2px solid rgba(255,255,255,.25)}
.th b{display:block;font-size:14.5px}
.th small{color:var(--dim2);font-size:12px}
'''
out=COMMUN
for nom,p in THEMES.items():
    R='body[data-theme="%s"]'%nom
    roueCss='\n'.join('%s .mn-roue svg path:nth-of-type(%dn+%d){fill:%s!important}'%(R,len(p['roue']),(i+1)%len(p['roue']) or len(p['roue']),c) for i,c in enumerate(p['roue']))
    d=dict(p); d.update(R=R,nom=nom,roueCss=roueCss,nav0=p['nav'][0],nav1=p['nav'][1],nav2=p['nav'][2],nav3=p['nav'][3])
    out+=TPL.format(**d)
# vignettes du sélecteur de thème
out+='''.th i.cafe{background:#5A3419 %s 0 0/24px 24px;background-blend-mode:multiply}
.th i.casino{background:radial-gradient(circle at 50%% 40%%,#2A8A5A,#0F3B29)}
.th i.neon{background:linear-gradient(135deg,#FF3BD1,#3BF3FF 55%%,#FFD23F)}
'''%ZELLIGE
open('/home/claude/themes.css','w',encoding='utf-8').write(out)
print(len(out))
