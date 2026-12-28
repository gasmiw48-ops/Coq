/* ============================================================
   LE MENU EN 3D
   Même mer, même ciel, mêmes colonnes que le mode table. Six colonnes en
   rond, un objet vivant dans chaque verre : la coupe, le globe du jeu en
   ligne, la roue du folklore, les pions des joueurs, les rouages, les cartes. On glisse pour faire
   tourner, on touche une colonne : le coq s'y pose, le couvercle saute,
   la caméra plonge et la page s'ouvre.
   Le verre bout quand une partie est en cours, la coupe porte le nom du
   premier, les pions ont la couleur des joueurs, le ciel suit l'heure.
   ============================================================ */
var MN3=null, MN3_RATE=false;
var MN3_L=2.02, MN3_H=1.02, MN3_P=1.66, MN3_S=MN3_H+.115, MN3_R=.76, MN3_RL=.69, MN3_HP=1.72, MN3_N=6, MN3_PAS=Math.PI*2/MN3_N;
/* les mesures changent avec la nouvelle 3D (neuf3d.js) : bas et hauteur du verre, taille du coq */
var MN3_CQ=1.3;
function mn3Mesures(neuf){ MN3_S=neuf?1.195:MN3_H+.115; MN3_HP=neuf?1.45:1.72; MN3_CQ=neuf?1.85:1.3; }
/* l'ordre autour du rond : le premier est devant quand rien n'est en cours.
   y et d : où la caméra plonge (hauteur de l'objet, distance) */
var MN3_MODES=[
  {k:'partie',n:'Championnat',c:'#F5B841',y:1.9,d:3.7},
  {k:'enligne',n:'En ligne',c:'#3CC8E6',y:1.92,d:3.7},
  {k:'folklore',n:'Folklore',c:'#EE5C93',y:1.98,d:3.3},
  {k:'profils',n:'Profils',c:'#A48BF0',y:1.62,d:5},
  {k:'reglages',n:'Réglages',c:'#7C9BF2',y:1.98,d:3.6},
  {k:'libre',n:'Partie libre',c:'#39B89F',y:1.95,d:4.8}];
function mn3Voulu(){ try{ return localStorage.getItem('coq:menu3d')!=='0'; }catch(e){ return true; } }
function mn3Regler(oui){ try{ localStorage.setItem('coq:menu3d',oui?'1':'0'); }catch(e){} }
function mn3Possible(){ return !MN3_RATE&&T3.etat!=='non'; }
function mn3Ouvert(){ return !!(MN3&&MN3.montre); }
function mn3Rang(k){ for(var i=0;i<MN3_N;i++) if(MN3_MODES[i].k===k) return i; return -1; }

/* ---------- ce que chaque colonne raconte ---------- */
function mn3Infos(){
  function mene(p,nomDe){ try{ if(!p.manches.length) return ''; var t=cumuls(p), l=p.joueurs.slice().sort(function(a,b){ return t[a]-t[b]; }); return ', '+nomDe(l[0])+' mène avec '+t[l[0]]; }catch(e){ return ''; } }
  var nom=function(id){ var j=joueur(D,id); return j?j.nom:'?'; }, o={}, s=function(n){ return n>1?'s':''; };
  /* championnat */
  try{
    var live=partieLive(), np=partiesJouees(D).length, tete=classement(D).filter(function(x){ return x.j>0; })[0];
    if(live&&!live.p.fait) o.partie={live:1,m:live.p.manches.length+1,info:'Journée '+live.jr.num+', partie '+live.p.num+' : manche '+(live.p.manches.length+1)+mene(live.p,nom),court:'Manche '+(live.p.manches.length+1),act:'Reprendre la partie'};
    else o.partie={info:tete?tete.nom+' mène la saison avec '+tete.pts+' point'+s(tete.pts):'Aucune partie jouée cette saison',court:tete?tete.nom+' en tête':'Nouvelle saison',act:'Jouer le championnat'};
    o.partie.tete=tete?tete.nom:'';
  }catch(e){}
  /* folklore */
  try{
    var F=folkloreEtat().partie, nb=REGLES.length;
    if(F&&F.joueurs.length&&!F.fait){ var npv=(F.regles||[]).length; o.folklore={live:1,m:F.manches.length+1,info:'Manche '+(F.manches.length+1)+' en cours'+(npv?', '+npv+' pouvoir'+s(npv)+' en jeu':''),court:'Manche '+(F.manches.length+1),act:'Reprendre le folklore'}; }
    else o.folklore={info:nb+' pouvoirs à tirer à la roue',court:nb+' pouvoirs',act:'Jouer en folklore'};
  }catch(e){}
  /* partie libre */
  try{
    var L=libreEtat(), p=L.partie;
    if(p&&!p.fait) o.libre={live:1,m:p.manches.length+1,info:'Manche '+(p.manches.length+1)+' en cours'+mene(p,nom),court:'Manche '+(p.manches.length+1),act:'Reprendre la partie libre'};
    else { var h=(L.historique||[]).length; o.libre={info:h?h+' partie'+s(h)+' libre'+s(h)+' au compteur':'Pour le plaisir, hors championnat',court:'Hors championnat',act:'Jouer une partie libre'}; }
  }catch(e){}
  /* en ligne */
  try{ var ec=elLS('coq:el:partie'), em=emDernier(); o.enligne=ec?{live:1,m:1,info:'Table '+ec+' : ta partie continue',court:'Table '+ec,act:'Revenir à la table'}:{info:'Avec tes amis, ou contre des robots',court:'De 2 à '+COQ_MAX+' joueurs',act:'Jouer en ligne'}; }catch(e){}
  /* profils */
  try{
    var mx=null; D.joueurs.forEach(function(j){ var x=xpDe(j.id).xp; if(!mx||x>mx.x) mx={x:x,j:j}; });
    var nv=mx&&mx.x?niveauDe(mx.x):null, nj=D.joueurs.length;
    o.profils={info:nj?(nv?nj+' joueur'+s(nj)+', '+mx.j.nom+' au niveau '+nv.n:nj+' joueur'+s(nj)):'Ajoute tes joueurs, leurs stats arrivent ici',court:nj?nj+' joueur'+s(nj):'À créer',act:'Voir les profils',roi:nv?mx.j.id:null};
  }catch(e){}
  /* réglages */
  var lie=false; try{ lie=!!SYNC.code; }catch(e){}
  o.reglages={info:lie?'Téléphone et PC reliés':'Joueurs, son, téléphone relié au PC',court:lie?'Appareils reliés':'Joueurs, son, synchro',act:'Ouvrir les réglages'};
  MN3_MODES.forEach(function(m){ if(!o[m.k]) o[m.k]={info:'',court:'',act:m.n}; });
  return o;
}
/* le ciel suit l'heure : nuit étoilée, aube, plein soleil */
function mn3Heure(){ var d=new Date(), h=d.getHours()+d.getMinutes()/60; return h<5.5||h>=22?.05:h<7?.05+(h-5.5)/1.5*.7:h<9?.75+(h-7)/2*.2:h<18?.95:h<20.5?.95-(h-18)/2.5*.4:.55-(h-20.5)/1.5*.5; }

/* ============================================================
   LES BRIQUES
   ============================================================ */
/* plusieurs formes en une seule : un seul dessin par objet */
function mn3Fondre(l){
  var n=0,k=0,L=l.map(function(o){ var g=o.g.index?o.g.toNonIndexed():o.g; n+=g.attributes.position.count; return {p:g.attributes.position,q:g.attributes.normal,m:o.m||new THREE.Matrix4()}; });
  var P=new Float32Array(n*3),N=new Float32Array(n*3),v=new THREE.Vector3(),mn=new THREE.Matrix3();
  L.forEach(function(o){ mn.getNormalMatrix(o.m); for(var i=0;i<o.p.count;i++,k+=3){ v.fromBufferAttribute(o.p,i).applyMatrix4(o.m); P[k]=v.x;P[k+1]=v.y;P[k+2]=v.z; v.fromBufferAttribute(o.q,i).applyMatrix3(mn).normalize(); N[k]=v.x;N[k+1]=v.y;N[k+2]=v.z; } });
  var b=new THREE.BufferGeometry(); b.setAttribute('position',new THREE.BufferAttribute(P,3)); b.setAttribute('normal',new THREE.BufferAttribute(N,3)); return b;
}
function mn3M(x,y,z,rx,ry,rz,s){ return new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx||0,ry||0,rz||0)),new THREE.Vector3(s||1,s||1,s||1)); }
/* le nom de la colonne, en vraies lettres en relief */
function mn3Nom(t){
  var gl=t.split('').map(function(c){ return c===' '?{av:.24}:tb3Glyphe(c); }), L=gl.reduce(function(a,g){ return a+g.av; },0), X=-L/2, l=[];
  gl.forEach(function(g){ if(g.g) l.push({g:g.g,m:mn3M(X+g.av/2,0,0)}); X+=g.av; });
  return {g:mn3Fondre(l),l:L};
}
function mn3Mat(c,r,m,e){ return new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,envMapIntensity:e||1.15}); }
function mn3Tour(p,n){ return new THREE.LatheGeometry(p.map(function(q){ return new THREE.Vector2(q[0],q[1]); }),n||40); }
function mn3Etoile(r,ep){ var s=new THREE.Shape(); for(var i=0;i<10;i++){ var a=Math.PI/2+i*Math.PI/5, q=i%2?r*.45:r; s[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q); } s.closePath(); return new THREE.ExtrudeGeometry(s,{depth:ep,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:2}); }

/* ---------- la coupe du championnat ---------- */
function mn3Coupe(sc,c){
  var g=new THREE.Group(), or=mn3Mat('#FFC552',.2,.82,2.1), nuit=mn3Mat('#141B38',.35,.3), T=new THREE.Group(); g.add(T);
  function a(geo,m,x,y,z){ var o=new THREE.Mesh(geo,m); o.position.set(x||0,y||0,z||0); o.castShadow=true; T.add(o); return o; }
  or.emissive.set('#9A5E10'); or.emissiveIntensity=.42;
  a(mn3Tour([[0,0],[.21,0],[.215,.035],[.16,.065],[.065,.11],[.045,.16],[.085,.2],[.045,.24],[.06,.29],[.17,.34],[.285,.46],[.35,.62],[.365,.8],[.392,.84],[.38,.862],[.35,.85],[.33,.8],[.315,.63],[.25,.49],[.13,.39],[0,.36]],56),or,0,.2,0);
  var an=[1,-1].map(function(s){ var cu=new THREE.CatmullRomCurve3([[.345,.78],[.5,.83],[.585,.7],[.53,.54],[.38,.47],[.29,.47]].map(function(p){ return new THREE.Vector3(p[0]*s,p[1],0); })); return {g:new THREE.TubeGeometry(cu,30,.03,10)}; });
  a(mn3Fondre(an),or,0,.2,0);
  a(mn3Fondre([{g:mn3Etoile(.125,.03),m:mn3M(0,.63,.335,-.1)},{g:mn3Etoile(.125,.03),m:mn3M(0,.63,-.335,-.1,Math.PI)}]),or,0,.2,0);
  a(new THREE.CylinderGeometry(.27,.31,.2,48),nuit,0,.1,0); a(mn3Fondre([{g:new THREE.TorusGeometry(.305,.018,8,48),m:mn3M(0,.012,0,Math.PI/2)},{g:new THREE.TorusGeometry(.272,.014,8,48),m:mn3M(0,.198,0,Math.PI/2)}]),or);
  /* la plaque : le nom du premier de la saison */
  var toile=document.createElement('canvas'); toile.width=360; toile.height=104; var tex=new THREE.CanvasTexture(toile); tex.colorSpace=THREE.SRGBColorSpace; tex.anisotropy=8;
  var pl=[0,Math.PI].map(function(r){ var m=new THREE.Mesh(new THREE.CylinderGeometry(.287,.302,.118,24,1,true,-.62,1.24),new THREE.MeshStandardMaterial({map:tex,roughness:.3,metalness:.55,envMapIntensity:1.1,emissive:'#fff',emissiveMap:tex,emissiveIntensity:.22})); m.position.y=.102; m.rotation.y=r; T.add(m); return m; });
  g.nom=function(s){ s=(s||'Le Coq'); if(g.ecrit===s) return; g.ecrit=s; var x=toile.getContext('2d'), gr=x.createLinearGradient(0,0,0,104); gr.addColorStop(0,'#FFE7A8'); gr.addColorStop(.5,'#D9A63A'); gr.addColorStop(1,'#F6D27A'); x.fillStyle=gr; x.fillRect(0,0,360,104); x.strokeStyle='#7A5312'; x.lineWidth=5; x.strokeRect(9,9,342,86); x.fillStyle='#3B2606'; x.textAlign='center'; x.textBaseline='middle'; tb3Texte(x,s,180,55,66,'800 condensed',318); tex.needsUpdate=true; };
  g.repeindre=function(){ var s=g.ecrit; g.ecrit=null; g.nom(s); };
  /* un éclat qui se promène sur le bord */
  var ec=new THREE.Sprite(new THREE.SpriteMaterial({map:tb3Halo('#FFF3C4'),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})); g.add(ec);
  g.scale.setScalar(1.24);
  var tourne=0; g.pas=function(dt,t,act,ev){ tourne+=dt*ev*9; T.rotation.y=Math.sin(t*.55)*.75+tourne; T.position.y=Math.sin(t*1.3)*.025; var p=(t*.32)%1, a=p*6.283, k=Math.max(0,Math.sin(p*Math.PI*6)); ec.position.set(Math.cos(a)*.38,1.04+T.position.y,Math.sin(a)*.38); ec.scale.setScalar(.06+k*(.3+ev*.8)); ec.material.opacity=k*(.35+.65*act); };
  return g;
}
/* ---------- la roue du folklore ---------- */
function mn3Roue(sc,c){
  var g=new THREE.Group(), n=12, coul=themeApp()==='aube'?['#E8483A','#F5B841','#2B7F70','#3D4E8C']:null, or=mn3Mat('#E2A93C',.26,.92,1.3);
  var tex=tb3Toile(768,768,function(x,w){ var R=w/2;
    for(var i=0;i<n;i++){ var r=REGLES[(i*3)%REGLES.length], a0=i/n*Math.PI*2-Math.PI/2, a1=a0+Math.PI*2/n; x.beginPath(); x.moveTo(R,R); x.arc(R,R,R,a0,a1); x.closePath(); x.fillStyle=coul?coul[i%4]:r.c; x.fill(); x.lineWidth=7; x.strokeStyle='rgba(255,244,220,.75)'; x.stroke();
      x.save(); x.translate(R,R); x.rotate((a0+a1)/2+Math.PI/2); x.textAlign='center'; x.textBaseline='middle'; x.fillStyle='#000'; x.font='92px sans-serif'; x.fillText(r.emo,0,-R*.7); x.restore(); }
    var o=x.createRadialGradient(R,R,R*.1,R,R,R); o.addColorStop(0,'rgba(0,0,0,.3)'); o.addColorStop(.35,'rgba(0,0,0,0)'); o.addColorStop(.92,'rgba(0,0,0,0)'); o.addColorStop(1,'rgba(0,0,0,.35)'); x.fillStyle=o; x.fillRect(0,0,w,w); });
  var D3=new THREE.Group(); D3.position.y=.76; g.add(D3);
  var face=new THREE.MeshStandardMaterial({map:tex,roughness:.42,metalness:.05,emissive:'#fff',emissiveMap:tex,emissiveIntensity:.14});
  var di=new THREE.Mesh(new THREE.CylinderGeometry(.56,.56,.07,64),[or,face,face]); di.rotation.x=Math.PI/2; di.castShadow=true; D3.add(di);
  var ja=new THREE.Mesh(new THREE.TorusGeometry(.57,.05,12,64),or); ja.castShadow=true; D3.add(ja);
  D3.add(new THREE.Mesh(mn3Fondre([{g:new THREE.CylinderGeometry(.11,.13,.13,32),m:mn3M(0,0,0,Math.PI/2)},{g:mn3Etoile(.075,.02),m:mn3M(0,0,.065)}]),or));
  /* les ampoules du bord : une sur deux */
  var b=[[],[]]; for(var i=0;i<16;i++){ var a=i/16*Math.PI*2; b[i%2].push({g:new THREE.SphereGeometry(.03,10,8),m:mn3M(Math.cos(a)*.57,Math.sin(a)*.57,.045)}); }
  var lu=b.map(function(l){ var m=new THREE.MeshBasicMaterial({color:'#FFE9B0'}); D3.add(new THREE.Mesh(mn3Fondre(l),m)); return m; });
  /* le pied et le doigt qui montre */
  var pied=new THREE.Mesh(mn3Fondre([{g:new THREE.CylinderGeometry(.022,.03,.86,10),m:mn3M(-.17,.36,-.1,0,0,-.4)},{g:new THREE.CylinderGeometry(.022,.03,.86,10),m:mn3M(.17,.36,-.1,0,0,.4)},{g:new THREE.CylinderGeometry(.42,.46,.05,40),m:mn3M(0,-.02,0)}]),mn3Mat('#2A3670',.35,.5)); g.add(pied);
  var fl=new THREE.Mesh(new THREE.ConeGeometry(.07,.17,4),new THREE.MeshStandardMaterial({color:'#FFF3DC',emissive:'#FFB45C',emissiveIntensity:.6,roughness:.3})); fl.rotation.set(Math.PI,Math.PI/4,0); fl.scale.z=.5; fl.position.set(0,1.385,.05); g.add(fl);
  var v=.5, tour=4.5, d0=0; g.scale.setScalar(1.02);
  g.pas=function(dt,t,act,ev){ tour-=dt; if(tour<0){ tour=6.5+Math.random()*3; if(act>.4) v=8.5; } v+=((.35+act*.25)-v)*Math.min(1,dt*.75); D3.rotation.z-=(v+ev*17)*dt;
    var s=Math.floor(D3.rotation.z/(Math.PI*2/n)); if(s!==d0){ d0=s; fl.rotation.z=.32; } fl.rotation.z*=Math.pow(.0004,dt);
    var q=Math.floor(t*(v>2||ev?9:2.4))%2; lu[0].color.setScalar(q?1.9:.35).multiply(new THREE.Color(1,.82,.5)); lu[1].color.setScalar(q?.35:1.9).multiply(new THREE.Color(1,.82,.5)); g.rotation.y=Math.sin(t*.5)*.28*(1-ev); };
  return g;
}
/* ---------- les rouages des réglages ---------- */
function mn3Engrenage(n,r,ep,trous){
  var s=new THREE.Shape(), m=2*r/n, re=r+m*.88, ri=r-m*1.02, p=Math.PI*2/n;
  for(var i=0;i<n;i++) [[-.5,ri],[-.29,ri],[-.17,re],[.17,re],[.29,ri]].forEach(function(q,k){ var a=(i+q[0])*p; s[i||k?'lineTo':'moveTo'](Math.cos(a)*q[1],Math.sin(a)*q[1]); }); s.closePath();
  function rond(x,y,q){ var h=new THREE.Path(); h.absarc(x,y,q,0,Math.PI*2,true); s.holes.push(h); }
  rond(0,0,r*.2); for(i=0;i<trous;i++){ var a=(i+.5)/trous*Math.PI*2; rond(Math.cos(a)*r*.55,Math.sin(a)*r*.55,r*(trous>4?.17:.16)); }
  var g=new THREE.ExtrudeGeometry(s,{depth:ep-.03,bevelEnabled:true,bevelThickness:.015,bevelSize:.012,bevelOffset:-.012,bevelSegments:2,curveSegments:14}); g.translate(0,0,-ep/2+.015); return g;
}
function mn3Rouages(sc,c){
  var g=new THREE.Group(), M=new THREE.Group(); g.add(M); M.position.set(.02,.74,0);
  var acier=mn3Mat('#C4D3FF',.26,.7,1.9), or=mn3Mat('#FFC04E',.26,.75,1.9), bleu=mn3Mat('#5F82FF',.32,.45,1.6); [[acier,'#5468B0'],[or,'#8A5410'],[bleu,'#2A46B8']].forEach(function(q){ q[0].emissive.set(q[1]); q[0].emissiveIntensity=.4; });
  /* même module partout : les dents s'emboîtent vraiment */
  var A={n:16,r:.4,x:-.17,y:-.04}, B={n:10,r:.25}, C={n:8,r:.2}, f1=.66, f2=-.72;
  B.x=A.x+Math.cos(f1)*(A.r+B.r); B.y=A.y+Math.sin(f1)*(A.r+B.r); C.x=A.x+Math.cos(f2)*(A.r+C.r); C.y=A.y+Math.sin(f2)*(A.r+C.r);
  [[A,acier,6,.13],[B,or,5,.13],[C,bleu,0,.13]].forEach(function(q){ var o=q[0], m=new THREE.Mesh(mn3Engrenage(o.n,o.r,q[3],q[2]),q[1]); m.position.set(o.x,o.y,0); m.castShadow=true; M.add(m); o.m=m;
    var ax=new THREE.Mesh(new THREE.CylinderGeometry(o.r*.17,o.r*.17,.24,20),q[1]===or?acier:or); ax.rotation.x=Math.PI/2; ax.position.copy(m.position); M.add(ax); });
  /* un petit tableau de bord : le bâti */
  var ba=new THREE.Mesh(mn3Fondre([{g:new THREE.CylinderGeometry(.44,.48,.06,40),m:mn3M(0,-.8,0)},{g:new THREE.CylinderGeometry(.03,.04,.75,12),m:mn3M(-.16,-.42,-.12)}]),mn3Mat('#22306A',.35,.55)); M.add(ba);
  var th=0; g.scale.setScalar(1.06);
  g.pas=function(dt,t,act,ev){ th+=dt*(.25+act*.55+ev*8); A.m.rotation.z=th; B.m.rotation.z=f1+Math.PI+Math.PI/B.n-(th-f1)*A.n/B.n; C.m.rotation.z=f2+Math.PI+Math.PI/C.n-(th-f2)*A.n/C.n; M.rotation.y=Math.sin(t*.6)*.34*(1-ev); };
  return g;
}
/* ---------- le globe du jeu en ligne ---------- */
function mn3Globe(sc,c){
  var g=new THREE.Group(), A=new THREE.Group(), B=new THREE.Group(), or=mn3Mat('#FFC04E',.26,.75,1.9); A.position.y=.72; A.rotation.z=-.41; g.add(A); A.add(B); or.emissive.set('#8A5410'); or.emissiveIntensity=.35;
  var bo=new THREE.Mesh(new THREE.SphereGeometry(.38,40,28),mn3Mat('#1B63B8',.28,.15,1.4)); bo.castShadow=true; B.add(bo);
  /* les méridiens et les parallèles, puis des villes reliées */
  var l=[0,1,2].map(function(i){ return {g:new THREE.TorusGeometry(.384,.007,6,56),m:mn3M(0,0,0,0,i*Math.PI/3,0)}; }).concat([-.6,0,.6].map(function(a){ return {g:new THREE.TorusGeometry(.384*Math.cos(a),.007,6,56),m:mn3M(0,.384*Math.sin(a),0,Math.PI/2)}; })); B.add(new THREE.Mesh(mn3Fondre(l),or));
  var lu=new THREE.MeshBasicMaterial({color:new THREE.Color(1.9,1.5,.8)}), V=[[.1,.75],[-1.29,.71],[-.81,-.41],[.97,.44],[2.44,.62],[1.8,.02]].map(function(q){ return new THREE.Vector3(Math.cos(q[1])*Math.sin(q[0]),Math.sin(q[1]),Math.cos(q[1])*Math.cos(q[0])); });
  B.add(new THREE.Mesh(mn3Fondre(V.map(function(v){ return {g:new THREE.SphereGeometry(.024,10,8),m:mn3M(v.x*.39,v.y*.39,v.z*.39)}; }).concat([[0,1],[0,2],[0,3],[3,4],[3,5]].map(function(q){ var a=V[q[0]], b=V[q[1]], p=a.clone().multiplyScalar(.39), r=b.clone().multiplyScalar(.39), m=a.clone().add(b).normalize().multiplyScalar(.56); return {g:new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p,m,r),20,.007,5)}; }))),lu));
  A.add(new THREE.Mesh(new THREE.TorusGeometry(.45,.022,8,48,Math.PI),or)); A.children[1].rotation.z=-Math.PI/2;
  g.add(new THREE.Mesh(mn3Fondre([{g:mn3Tour([[0,0],[.3,0],[.29,.04],[.12,.08],[.05,.14],[.05,.27],[0,.27]],40)}]),mn3Mat('#22306A',.35,.55))); g.scale.setScalar(1.06);
  g.pas=function(dt,t,act,ev){ B.rotation.y+=dt*(.28+act*.3+ev*7); var k=.7+.5*Math.sin(t*3); lu.color.setRGB(1.5+k,1.15+k*.7,.6+k*.5); }; return g;
}
/* ---------- les pions des profils ---------- */
function mn3Pions(sc,c){
  var g=new THREE.Group(), P=new THREE.Group(); g.add(P);
  var ra=new THREE.Mesh(new THREE.CylinderGeometry(.6,.56,.08,56),mn3Mat('#1B2550',.4,.35)), ce=new THREE.Mesh(new THREE.TorusGeometry(.6,.022,8,64),mn3Mat('#EDB44A',.28,.9,1.3)); ra.position.y=.04; ra.receiveShadow=true; ce.rotation.x=Math.PI/2; ce.position.y=.08; P.add(ra); P.add(ce);
  var geo=mn3Fondre([{g:mn3Tour([[0,0],[.135,0],[.14,.03],[.115,.065],[.066,.13],[.05,.23],[.088,.262],[.052,.288],[0,.29]],30)},{g:new THREE.SphereGeometry(.094,24,18),m:mn3M(0,.37,0)}]);
  var cour=new THREE.Mesh(mn3Fondre([{g:new THREE.CylinderGeometry(.078,.07,.045,20)}].concat([0,1,2,3,4].map(function(i){ var a=i/5*Math.PI*2; return {g:new THREE.ConeGeometry(.024,.085,6),m:mn3M(Math.cos(a)*.064,.055,Math.sin(a)*.064)}; }))),mn3Mat('#FFD15C',.2,.95,1.5));
  var L=[], cle='';
  g.joueurs=function(js,roi){ var k=js.map(function(j){ return j.id+j.couleur; }).join()+roi; if(k===cle) return; cle=k; L.forEach(function(o){ P.remove(o.m); o.m.material.dispose(); }); if(cour.parent) cour.parent.remove(cour);
    var l=js.slice(0,8); if(!l.length) l=['#5E6A94','#5E6A94','#5E6A94','#5E6A94'].map(function(x,i){ return {id:'v'+i,couleur:x}; });
    var n=l.length, R=n===1?0:n===2?.3:.41, e=n>6?1.12:n>4?1.38:1.6;
    L=l.map(function(j,i){ var a=i/n*Math.PI*2, m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:j.couleur,roughness:.28,metalness:.12,envMapIntensity:1.1,emissive:j.couleur,emissiveIntensity:.16})); m.castShadow=true; m.scale.setScalar(e); m.position.set(Math.sin(a)*R,.08,Math.cos(a)*R); P.add(m); if(j.id===roi){ cour.position.set(0,.47,0); m.add(cour); } return {m:m,a:a,R:R,i:i}; }); };
  g.scale.setScalar(1.12);
  g.pas=function(dt,t,act,ev){ P.rotation.y+=dt*(.22+act*.3+ev*4.5); var n=L.length; L.forEach(function(o){ var q=((t*1.5-o.i/n*4)%4+4)%4, s=q<.55?Math.sin(q/.55*Math.PI):0, r=o.R+ev*.12; o.m.position.set(Math.sin(o.a)*r,.08+s*.2*(.25+act*.75)+ev*(.22+.22*Math.sin(t*9+o.i*1.7)),Math.cos(o.a)*r); o.m.scale.y=o.m.scale.x*(1+s*.08); }); };
  return g;
}
/* ---------- les cartes de la partie libre ---------- */
function mn3Cartes(sc,c){
  var g=new THREE.Group(), E=new THREE.Group(); g.add(E); E.position.y=.22;
  var geo=new THREE.PlaneGeometry(.6,.87), dos=new THREE.MeshStandardMaterial({map:texDos2(),alphaTest:.5,roughness:.5,emissive:'#fff',emissiveMap:texDos2(),emissiveIntensity:.1});
  var L=[{r:'7',s:'\u2663',c:'n'},{r:'D',s:'\u2666',c:'r'},{r:'J',s:'',c:'n'},{r:'R',s:'\u2665',c:'r'},{r:'A',s:'\u2660',c:'n'}].map(function(q,i){
    var t=texFace2(q), m=new THREE.Group(), a=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:t,alphaTest:.5,roughness:.5,emissive:'#fff',emissiveMap:t,emissiveIntensity:.1})), b=new THREE.Mesh(geo,dos); a.castShadow=true; b.rotation.y=Math.PI; a.position.z=.004; b.position.z=-.004; m.add(a); m.add(b); m.dos=b; E.add(m); return m; });
  g.scale.setScalar(1.02);
  /* l'éventail respire ; choisi, les cartes s'envolent en spirale */
  g.pas=function(dt,t,act,ev){ var o=.17+act*.035+.03*Math.sin(t*1.1), R=.62, e=tb3Doux(ev); E.rotation.y=Math.sin(t*.55)*(.3+.25*act)*(1-e)+e*2; E.position.y=.22+Math.sin(t*1.4)*.03;
    L.forEach(function(m,i){ m.dos.visible=ev>0; var k=i-2, a=k*o, h=i*1.257+e*5.5, r=e*.85; m.position.set(Math.sin(a)*R*(1-e)+Math.sin(h)*r,(Math.cos(a)*R-R+.47)*(1-e)+e*(.35+i*.24),(i*.02-.04)*(1-e)+Math.cos(h)*r); m.rotation.set(e*.5*Math.sin(t*5+i),e*(h+Math.PI*.1),-a*(1-e)+e*.3*Math.sin(t*4+i*2)); }); };
  return g;
}

/* ---------- le pointu et les gabians ---------- */
function mn3Bateau(){
  var g=new THREE.Group(), n=18, m=12, P=[],U=[],I=[], i,j;
  for(i=0;i<=n;i++){ var u=i/n, w=.36*Math.pow(Math.max(0,Math.sin(Math.PI*Math.min(1,Math.max(0,u*.96+.02)))),.62), h=.26+.24*Math.pow(2*u-1,4), k=.34*Math.pow(Math.sin(Math.PI*(u*.9+.05)),.5); for(j=0;j<=m;j++){ var a=Math.PI*j/m; P.push((u-.5)*2.3,h-Math.pow(Math.sin(a),.8)*(k+h*.55),-Math.cos(a)*w); U.push(u,j/m); } }
  for(i=0;i<n;i++) for(j=0;j<m;j++){ var q=i*(m+1)+j; I.push(q,q+1,q+m+1,q+1,q+m+2,q+m+1); }
  var ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); ge.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); ge.setIndex(I); ge.computeVertexNormals();
  var peint=tb3Toile(64,256,function(x){ x.fillStyle='#2F7FC4'; x.fillRect(0,0,64,256); x.fillStyle='#FFF6E4'; x.fillRect(0,0,64,34); x.fillRect(0,222,64,34); x.fillStyle='#E8483A'; x.fillRect(0,34,64,18); x.fillRect(0,204,64,18); });
  var co=new THREE.Mesh(ge,new THREE.MeshStandardMaterial({map:peint,side:THREE.DoubleSide,roughness:.5})); co.castShadow=true; g.add(co);
  var bois=mn3Mat('#A8703A',.6,.05,.7), B=function(l,h,p,x,y,z){ return {g:new THREE.BoxGeometry(l,h,p),m:mn3M(x,y,z)}; };
  g.add(new THREE.Mesh(mn3Fondre([B(.16,.04,.62,-.45,.2,0),B(.16,.04,.66,.25,.2,0),{g:new THREE.CylinderGeometry(.022,.032,1.5,10),m:mn3M(.12,.85,0)},{g:new THREE.CylinderGeometry(.012,.022,2.25,8),m:mn3M(.02,1.22,.03,0,0,-.86)}]),bois));
  /* la voile latine */
  var s=new THREE.Shape(); s.moveTo(-.83,.5); s.quadraticCurveTo(.05,1.05,.87,1.95); s.quadraticCurveTo(.52,1.1,.62,.36); s.quadraticCurveTo(-.05,.3,-.83,.5);
  var tv=tb3Toile(512,512,function(x){ x.fillStyle='#F7ECD4'; x.fillRect(0,0,512,512); x.strokeStyle='rgba(150,110,60,.28)'; x.lineWidth=3; for(var k=0;k<7;k++){ x.beginPath(); x.moveTo(k*86,0); x.lineTo(k*86-60,512); x.stroke(); } x.font='150px sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillStyle='#000'; x.fillText('\u{1F413}',330,318); });
  var vg=new THREE.ShapeGeometry(s,14), vp=vg.attributes.position, vu=vg.attributes.uv; for(i=0;i<vp.count;i++){ var X=(vp.getX(i)+.83)/1.7, Y=(vp.getY(i)-.3)/1.65; vu.setXY(i,X,Y); vp.setZ(i,.05+.2*Math.sin(Math.min(1,Math.max(0,X))*Math.PI)*Math.max(0,1-Y)); } vg.computeVertexNormals();
  g.add(new THREE.Mesh(vg,new THREE.MeshStandardMaterial({map:tv,side:THREE.DoubleSide,roughness:.8,emissive:'#FFE3B0',emissiveIntensity:.12})));
  var la=new THREE.Mesh(new THREE.SphereGeometry(.055,12,10),new THREE.MeshBasicMaterial({color:new THREE.Color(2.2,1.35,.5)})); la.position.set(-1.02,.72,0); g.add(la);
  var ha=new THREE.Sprite(new THREE.SpriteMaterial({map:tb3Halo('#FFC46B'),transparent:true,opacity:.6,depthWrite:false,blending:THREE.AdditiveBlending})); ha.position.copy(la.position); ha.scale.setScalar(1.1); g.add(ha); g.halo=ha;
  return g;
}
function mn3Gabian(){
  var g=new THREE.Group(), M=new THREE.MeshBasicMaterial({color:'#E9EDF7',side:THREE.DoubleSide}); g.mat=M;
  var c=new THREE.Mesh(new THREE.SphereGeometry(.1,10,8),M); c.scale.set(2.1,.62,.62); g.add(c);
  g.ailes=[1,-1].map(function(s){ var b=new THREE.BufferGeometry(); b.setAttribute('position',new THREE.Float32BufferAttribute([.09,0,0,-.12,0,0,.02,.09,.42*s, -.12,0,0,-.14,.07,.42*s,.02,.09,.42*s, .02,.09,.42*s,-.14,.07,.42*s,-.24,.0,.95*s],3)); b.computeVertexNormals(); var p=new THREE.Mesh(b,M); g.add(p); return p; });
  return g;
}

/* ============================================================
   UNE COLONNE
   ============================================================ */
function mn3Geometries(sc){
  var h=MN3_HP;
  var bd=tb3Boite(MN3_L+.05,.05,MN3_P+.05,.022), an=[]; for(var i=0;i<8;i++) an.push({g:new THREE.CylinderGeometry(.436,.436,.05,40,1,true),m:mn3M(0,-.82-i*.62,0)});
  sc.geo={corps:mn3Fondre([{g:tb3Boite(MN3_L,MN3_H,MN3_P,.12)},{g:mn3Tour([[.43,-.62],[.45,-.5],[.52,-.34],[.68,-.16],[.8,-.03],[.8,0],[0,0]],48)},{g:tb3Boite(MN3_L+.06,.065,MN3_P+.06,.03),m:mn3M(0,MN3_H+.05,0)}]),pilier:mn3Mat3(),raies:mn3Fondre(an),bande:mn3Fondre([{g:bd,m:mn3M(0,.035,0)},{g:bd,m:mn3M(0,MN3_H+.005,0)}]),
    tube:new THREE.CylinderGeometry(MN3_R,MN3_R,h,56,1,true,Math.PI),liquide:tb3GeoLiquide(MN3_RL),collier:new THREE.TorusGeometry(MN3_R+.018,.05,12,56),
    coiffe:mn3Tour([[0,TB3_COIF+.075],[.12,TB3_COIF+.07],[.42,TB3_COIF+.035],[MN3_R-.1,TB3_COIF-.02],[MN3_R-.02,TB3_COIF-.06],[MN3_R+.05,.05],[MN3_R+.05,0],[MN3_R-.06,0],[0,.01]],56),anneau:new THREE.TorusGeometry(MN3_R+.055,.034,12,56),soupape:new THREE.SphereGeometry(.12,20,12)};
}
/* le mât cannelé qui porte la colonne */
function mn3Mat3(){ var s=new THREE.Shape(), n=14; for(var i=0;i<n*4;i++){ var a=i/(n*4)*Math.PI*2, r=i%4<2?.42:.385; s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r); } s.closePath(); var g=new THREE.ExtrudeGeometry(s,{depth:1,bevelEnabled:false}); g.translate(0,0,-.5); g.rotateX(Math.PI/2); return g; }
function mn3Colonne(sc,md,i){
  var P=tb3pal(), G=new THREE.Group(), K=sc.geo;
  var c={G:G,sc:sc,id:md.k,i:i,md:md,j:{c:md.c,n:md.n},lim:100,aff:0,niv:0,nivV:0,but:.2,ag:0,ch:0,px:0,pz:0,vx:0,vz:0,tx:0,tz:0,tvx:0,tvz:0,tour:0,choc:0,av:0,survol:0,ev:0,nais:9,r0:i*1.7+1};
  c.matP=new THREE.MeshStandardMaterial({color:P.pied,roughness:.32,metalness:.38,envMapIntensity:.95});
  c.matL=new THREE.MeshStandardMaterial({color:md.c,emissive:md.c,emissiveIntensity:.8,roughness:.4,envMapIntensity:.3});
  c.matR=new THREE.MeshBasicMaterial({color:md.c,transparent:true,opacity:.4,depthWrite:false,blending:THREE.AdditiveBlending});
  var corps=new THREE.Mesh(K.corps,c.matP); corps.castShadow=corps.receiveShadow=true; G.add(corps);
  c.pilier=new THREE.Mesh(K.pilier,c.matP); G.add(c.pilier);
  G.add(new THREE.Mesh(K.raies,c.matR));
  G.add(new THREE.Mesh(K.bande,c.matL));
  c.face=new THREE.Mesh(new THREE.PlaneGeometry(MN3_L,MN3_H),new THREE.MeshBasicMaterial({transparent:true,toneMapped:false,depthWrite:false})); c.face.position.set(0,MN3_H/2,MN3_P/2+.012); G.add(c.face);
  c.matN=new THREE.MeshStandardMaterial({color:'#FFF6E4',roughness:.26,metalness:.12,emissive:'#FFE9C4',emissiveIntensity:.3,envMapIntensity:1.1});
  c.nom=new THREE.Mesh(new THREE.BufferGeometry(),c.matN); c.nom.castShadow=true; G.add(c.nom); mn3Nommer(c);
  /* le verre et ce qu'il y a dedans */
  var J=c.J=new THREE.Group(); J.position.y=MN3_S; G.add(J);
  c.matV=tb3Verre(); c.tube=new THREE.Mesh(K.tube,c.matV); c.tube.position.y=MN3_HP/2; c.tube.renderOrder=3; J.add(c.tube);
  c.matQ=tb3Liquide(sc,md.c,c.r0); c.liq=new THREE.Mesh(K.liquide,c.matQ); c.liq.frustumCulled=false; J.add(c.liq);
  c.matM=new THREE.MeshStandardMaterial({color:'#E0AC48',metalness:.82,roughness:.28,envMapIntensity:1.5,emissive:'#7A4E14',emissiveIntensity:.3});
  var co=new THREE.Mesh(K.collier,c.matM); co.rotation.x=Math.PI/2; co.position.y=.03; J.add(co);
  var C=c.coiffe=new THREE.Group(); C.position.y=MN3_HP; J.add(C);
  var cp=new THREE.Mesh(K.coiffe,c.matM); cp.castShadow=true; C.add(cp);
  var an=new THREE.Mesh(K.anneau,c.matL); an.rotation.x=Math.PI/2; an.position.y=.03; C.add(an);
  c.soupape=new THREE.Mesh(K.soupape,c.matL); c.soupape.position.y=TB3_COIF+.05; c.soupape.scale.y=.8; C.add(c.soupape);
  c.obj={partie:mn3Coupe,enligne:mn3Globe,folklore:mn3Roue,profils:mn3Pions,reglages:mn3Rouages,libre:mn3Cartes}[md.k](sc,c); c.objE=c.obj.scale.x; J.add(c.obj);
  c.halo=new THREE.Sprite(new THREE.SpriteMaterial({map:tb3Halo(md.c),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending})); c.halo.scale.set(6.2,6.2,1); c.halo.position.set(0,MN3_H+.9,-1.1); G.add(c.halo);
  /* une zone de touche généreuse, invisible */
  c.zone=new THREE.Mesh(new THREE.BoxGeometry(MN3_L+.1,MN3_S+MN3_HP+.5,MN3_P),new THREE.MeshBasicMaterial({visible:false})); c.zone.position.y=(MN3_S+MN3_HP+.5)/2; c.zone.userData.col=c; G.add(c.zone);
  sc.monde.add(G); return c;
}
function mn3Nommer(c){ if(c.neuf){ var q=n3Mot(c.md.n), k=Math.min(.40,(MN3_L-.60)/q.l); c.nom.geometry.dispose(); c.nom.geometry=q.g; c.nomB=c.nomE=k; c.nom.scale.setScalar(k); c.nom.position.set(0,.51,MN3_P/2+.034); return; } var n=mn3Nom(c.md.n), h=Math.min(.4,(MN3_L-.3)/n.l); c.nom.geometry.dispose(); c.nom.geometry=n.g; c.nom.scale.setScalar(h); c.nomE=h; }
/* le panneau derrière le nom : filet de couleur, et une ligne d'info quand il y a la place */
function mn3Face(sc,c){
  if(c.neuf) return n3Face(sc,c);
  var W=808,H=408,t=c.toile, f=c.info||{}, large=!sc.debout, cle=[f.court,f.live,large].join('|'); if(c.faceCle===cle) return; c.faceCle=cle;
  if(!t){ t=c.toile=document.createElement('canvas'); t.width=W; t.height=H; }
  var x=t.getContext('2d'); x.clearRect(0,0,W,H); var gr=x.createLinearGradient(0,0,0,H); gr.addColorStop(0,'rgba(255,255,255,.12)'); gr.addColorStop(.55,'rgba(255,255,255,.02)'); gr.addColorStop(1,'rgba(0,0,0,.24)');
  arrondi(x,20,20,W-40,H-40,30); x.fillStyle=gr; x.fill(); x.globalAlpha=.7; x.lineWidth=5; x.strokeStyle=c.md.c; x.stroke(); x.globalAlpha=1;
  var bas=large||f.live; c.nomY=bas?.6:.5; x.textBaseline='middle'; x.textAlign='center';
  if(f.live){ var s=large?'En cours, '+(f.court||'').toLowerCase():'En cours', tl=large?46:64; x.font='700 '+tl+'px "Atkinson Hyperlegible","Segoe UI",sans-serif'; var w=Math.min(W-150,x.measureText(s).width); x.fillStyle='#FF6A55'; x.beginPath(); x.arc(W/2-w/2-8,H-92,tl*.24,0,7); x.fill(); x.fillStyle='#FFE3D4'; x.fillText(s,W/2+20,H-90,W-150); }
  else if(large){ x.fillStyle='#D7DBEA'; tb3Texte(x,f.court||'',W/2,H-90,46,'700',W-90,'"Atkinson Hyperlegible","Segoe UI",sans-serif'); }
  if(!c.texF){ c.texF=new THREE.CanvasTexture(t); c.texF.colorSpace=THREE.SRGBColorSpace; c.texF.anisotropy=8; c.face.material.map=c.texF; c.face.material.needsUpdate=true; } c.texF.needsUpdate=true;
  c.nom.position.set(0,MN3_H*c.nomY,MN3_P/2-.012);
}

/* ============================================================
   LA SCÈNE : préparée en petites étapes pendant l'écran d'accueil
   ============================================================ */
function mn3Creer(boite){
  mn3Mesures(n3Pret()); N3.pourMenu=true; var sc; try{ sc=tb3Base(boite); } finally{ N3.pourMenu=false; } sc.canvas.className='mn3-c'; sc.menu=true; sc.S=MN3_S; sc.hp=MN3_HP; sc.ang=0; sc.angB=0; sc.angV=0; sc.av=0; sc.W=2; sc.D=1.6; sc.E=5; sc.bulles=[]; sc.sx=0; sc.sy=0; sc.mx=0; sc.my=0; sc.t0=-99; sc.coq.scale.setScalar(MN3_CQ); sc.aubeV=sc.aube=sc.terre?1:mn3Heure(); sc.rayon=null; sc.montre=false;
  sc.etapes=[function(){ if(sc.neuf) sc.geo={liquide:tb3GeoLiquide(MN3_RL)}; else mn3Geometries(sc); }].concat(MN3_MODES.map(function(m,i){ return function(){ sc.cols[m.k]=sc.neuf?n3Colonne(sc,m,i):mn3Colonne(sc,m,i); sc.ordre.push(m.k); }; })).concat([
    function(){ sc.bateau=mn3Bateau(); sc.monde.add(sc.bateau); sc.gabians=[0,1,2,3].map(function(i){ var o=sc.neuf?n3Gabian():mn3Gabian(); o.userData={p:i*1.31,r:7+i*1.9,h:6.2+(i%3)*.9,v:.13+.03*(i%2)}; sc.scene.add(o); return o; }); mn3Donnees(sc); mn3Cadrer(sc); },
    function(){ oeCreer(sc); },
    sc.neuf?n3Programmes(sc):function(){ /* les programmes de la carte graphique se préparent sans bloquer */ try{ sc.r.setRenderTarget(sc.post.im); sc.r.compile(sc.scene,sc.cam); sc.r.setRenderTarget(null); }catch(e){} },
    function(){ if(!window.__tb3Manuel){ mn3Pas(sc,.016); tb3Rendre(sc); } }]);
  mn3Gestes(sc);
  try{ sc.obs=new ResizeObserver(function(){ sc.cadreSale=true; }); sc.obs.observe(sc.neuf?sc.boite:sc.canvas); }catch(e){}
  sc.canvas.addEventListener('webglcontextlost',function(){ if(!sc.fini) sc.perdu=true; });
  try{ Promise.all([document.fonts.load('800 80px "Bricolage Grotesque"','Championnat'),document.fonts.load('700 40px "Atkinson Hyperlegible"')]).then(function(){
    if(sc.fini) return; sc.etapes.push(function(){ Object.keys(TB3_GL).forEach(function(k){ TB3_GL[k].g.dispose(); delete TB3_GL[k]; }); Object.keys(sc.cols).forEach(function(k){ var c=sc.cols[k]; mn3Nommer(c); c.faceCle=null; mn3Face(sc,c); }); if(sc.cols.partie) sc.cols.partie.obj.repeindre(); if(sc.neuf&&sc.cols.libre) sc.cols.libre.obj.repeindre(); sc.cadreSale=true; }); mn3Etapes(sc); }); }catch(e){}
  mn3Boucle(sc); return sc;
}
function mn3Etapes(sc){ if(sc.enEtape||sc.fini) return; sc.enEtape=true; (function f(){ if(sc.fini) return; var e=sc.etapes.shift(); if(!e){ sc.enEtape=false; sc.pret=true; return; } try{ if(e()===true) sc.etapes.unshift(e); }catch(x){ mn3Rater(sc,x); return; } setTimeout(f,window.__tb3Manuel?0:16); })(); }
function mn3Finir(sc){ while(sc.etapes.length){ var e=sc.etapes.shift(); while(e()===true){} } sc.pret=true; }
/* le menu est-il prêt à s'ouvrir sans figer l'écran ? (sinon on lance ou on continue sa préparation) */
function mn3Attente(){ if(!mn3Voulu()||!mn3Possible()||!t3pret()) return false; if(MN3&&(!!MN3.neuf!==n3Pret()||(MN3.decorK||'mer')!==n3DecorMenu())&&!MN3.montre) mn3Detruire(MN3); var sc=MN3||mn3Preparer(); return !!sc&&!sc.pret; }
function mn3Rater(sc,e){ MN3_RATE=true; if(window.console) console.warn('menu 3D',e); mn3Detruire(sc); }
function mn3Preparer(){
  if(MN3||!mn3Voulu()||!mn3Possible()||!t3pret()) return MN3;
  try{ MN3=mn3Creer(mn3Boite().firstChild); mn3Etapes(MN3); }catch(e){ MN3_RATE=true; MN3=null; if(window.console) console.warn('menu 3D',e); }
  return MN3;
}
function mn3Donnees(sc){
  var I=mn3Infos(); sc.infos=I;
  Object.keys(sc.cols).forEach(function(k){ var c=sc.cols[k]; c.info=I[k]; c.but=I[k].live?Math.min(.5,.24+I[k].m*.03):.17; mn3Face(sc,c); });
  if(sc.cols.partie) sc.cols.partie.obj.nom(I.partie.tete); if(sc.cols.profils) sc.cols.profils.obj.joueurs(D.joueurs,I.profils.roi);
  MN3_MODES.forEach(function(m){ var b=document.querySelector('#menu3d [data-mn3-mode="'+m.k+'"]'); if(b) b.textContent=m.n+(I[m.k].live?', partie en cours':'')+(I[m.k].info?' : '+I[m.k].info:''); });
}

/* ---------- la place des colonnes et la caméra ----------
   vu de face, le rond devient une ellipse ; sur un écran debout le fond monte en gradins */
function mn3Slot(sc,a){ if(sc.neuf) return n3Slot(sc,a); var c=Math.cos(a), s=Math.sin(a); return {x:sc.W*s+Math.pow((1-c)/2,4)*1.6*(sc.k3||0),y:.2+sc.E*(1-c)/2,z:sc.D*c,ry:-s*.2,av:tb3Doux((c-.4)/.6)}; }
function mn3Cadrer(sc){
  tb3Tailles(sc);
  var el=document.getElementById('menu3d'), R=sc.canvas.getBoundingClientRect(), haut=0, bas=R.height, g=0;
  if(el){ var h=el.querySelector('.mn3-haut'), b=el.querySelector('.mn3-bas'), q; if(h){ q=h.getBoundingClientRect(); if(q.height) haut=q.bottom-R.top; } if(b){ q=b.getBoundingClientRect(); if(q.height){ if(q.width<R.width*.5&&q.left<R.width*.1) g=q.right-R.left; else bas=q.top-R.top; } } }
  /* écran large : les deux boutons sont dans les coins, la scène peut monter entre eux */
  if(R.width>(bas-haut)*1.45) haut=Math.min(haut,8);
  var L=sc.libre={x:g,y:haut,w:Math.max(160,R.width-g),h:Math.max(140,bas-haut)}, a=tb3Doux((L.w/L.h-.6)/(1.75-.6)), debout=a<.35;
  sc.k3=a; if(sc.neuf) n3Cadre(sc,R.width/R.height);
  sc.W=1.98+(4.55-1.98)*a; sc.D=1.7+(2.7-1.7)*a; sc.E=5.9+(1.7-5.9)*a; if(debout!==sc.debout){ sc.debout=debout; Object.keys(sc.cols).forEach(function(k){ mn3Face(sc,sc.cols[k]); }); }
  var pts=[]; for(var i=0;i<MN3_N;i++){ var p=mn3Slot(sc,i*MN3_PAS); [-1,1].forEach(function(s){ (sc.neuf?[i?-.05:-.25,MN3_S+MN3_HP+.285+(i?.30:2.28)]:[i?-.05:-.3,MN3_S+MN3_HP+TB3_COIF+(i?.12:1.35)]).forEach(function(y){ var x=p.x+s*(MN3_L/2+.06); pts.push(new THREE.Vector3(x,p.y+y,p.z+MN3_P/2)); if(sc.neuf) pts.push(new THREE.Vector3(-x,p.y+y,p.z+MN3_P/2)); /* la colonne choisie reste au milieu, même si la ronde penche d'un côté */ }); }); }
  sc.base=tb3Viser(sc,pts,sc.neuf?(debout?.004:.03):debout?.06:.085,1); if(!sc.vue) sc.vue=Object.assign({},sc.base);
  var s=sc.cle.shadow.camera; s.left=-7; s.right=7; s.top=11; s.bottom=-6; s.near=1; s.far=34; s.updateProjectionMatrix();
}

/* ---------- une image ---------- */
function mn3Pas(sc,dt){
  sc.temps+=dt; var T=sc.temps, L=sc.lent, V=sc.choix;
  if(sc.cadreSale){ sc.cadreSale=false; mn3Cadrer(sc); }
  var f=sc.file.filter(function(e){ return e.t<=T; }); if(f.length){ sc.file=sc.file.filter(function(e){ return e.t>T; }); f.forEach(function(e){ try{ e.f(); }catch(x){} }); }
  tb3PasCiel(sc,dt,T);
  /* le rond : le doigt le tient, sinon il glisse jusqu'à sa place */
  if(!sc.main){ var d=sc.angB-sc.ang; sc.ang+=L?d:d*(1-Math.exp(-dt*(V?7.5:6.2))); }
  var fr=((Math.round(-sc.ang/MN3_PAS)%MN3_N)+MN3_N)%MN3_N; if(fr!==sc.av){ sc.av=fr; sc.avT=T; mn3Panneau(sc); if(sc.montre&&!V){ mn3Son('cran'); oeTourne(sc); } }
  if(sc.coqPose&&!V&&T-(sc.avT||0)>.09) mn3Percher(sc,MN3_MODES[sc.av].k);
  sc.tour=T-sc.t0>1.1||L?MN3_MODES[sc.av].k:null;
  if(V){ V.t+=dt; var k=Math.min(1,V.t/V.d); sc.cols[V.id].ev=k; if(k>V.voile&&!V.vu){ V.vu=true; mn3Voile(V.id); } if(k>=1&&!V.fin){ V.fin=true; mn3Arriver(sc); } }
  Object.keys(sc.cols).forEach(function(q){ mn3PasColonne(sc,sc.cols[q],dt,T); });
  if(sc.neuf){ var ip=0; Object.keys(sc.cols).forEach(function(q){ var g=sc.cols[q].G; sc.pil[ip++].set(g.position.x,g.position.z,g.visible?.46*g.scale.x:0,g.position.y); }); }
  tb3PasCoq(sc,dt,T); oePas(sc,dt,T); tb3PasParticules(sc,dt); tb3PasProjecteur(sc,dt,T); sc.spot.material.uniforms.k.value*=sc.neuf?.10*Math.max(0,1-sc.aube*1.4):.5-.3*sc.aube; if(sc.conf) tb3PasConfettis(sc,dt,T);
  /* la lumière de la colonne choisie éclaire ses voisines et l'eau */
  var a=sc.cols[MN3_MODES[sc.av].k]; if(a){ sc.feu.color.lerp(sc.tmpC||(sc.tmpC=new THREE.Color()),0).set(a.md.c); sc.feu.position.set(a.G.position.x,a.G.position.y+MN3_S+MN3_HP*.55,a.G.position.z+1.5); sc.feu.distance=9; sc.feu.intensity+=(((6-3.6*sc.aube)*a.av+a.ev*14)*(sc.neuf?.35:1)-sc.feu.intensity)*Math.min(1,dt*5); }
  mn3PasDecor(sc,dt,T); mn3PasCamera(sc,dt,T);
}
function mn3PasColonne(sc,c,dt,T){
  var p=mn3Slot(sc,sc.ang+c.i*MN3_PAS), G=c.G, L=sc.lent, ev=c.ev, V=sc.choix;
  /* elles sortent de la mer l'une après l'autre */
  var sort=0, q=T-sc.t0-c.nais; if(!L&&q<1.15){ var e=q<=0?0:1-Math.pow(1-Math.min(1,q/1.15),3); e+=q>0?Math.sin(Math.min(1,q/1.15)*Math.PI)*.05:0; sort=-(p.y+MN3_S+MN3_HP+.7)*(1-e); if(q>0&&!c.jailli&&p.y+sort+MN3_S+MN3_HP>.1){ c.jailli=true; mn3Gerbe(sc,p.x,p.z,1); tb3Impact(sc,p.x,p.z,1.7); mn3Son('jaillit',c.i); } }
  G.visible=!(q<0&&!L); c.av+=(p.av-c.av)*(L?1:Math.min(1,dt*9)); c.survol+=((sc.survol===c.id&&!V?1:0)-c.survol)*Math.min(1,dt*10);
  var s=1+.07*c.av+.025*c.survol; G.position.set(p.x,p.y+sort+c.survol*.06,p.z); G.rotation.y=p.ry; G.scale.setScalar(s);
  if(Math.abs(p.x-c.px)>.012&&Math.random()<dt*8) tb3Impact(sc,p.x,p.z,.4);
  var pr=Math.max(.02,G.position.y/s+1.4); c.pilier.scale.y=pr; c.pilier.position.y=-pr/2-.3;
  mn3PasVerre(sc,c,dt,T);
  c.obj.pas(dt,T+c.i*1.3,c.av,ev);
  /* choisi : le couvercle saute, l'objet monte et grossit */
  var o=tb3Doux(ev*1.5), nv=c.niv*MN3_HP; c.obj.position.y=(c.neuf?c.y0+(c.live?Math.max(0,nv-.20)+Math.sin(T*1.7+c.r0)*.015:0):Math.max(.05,nv-.12+Math.sin(T*1.7+c.r0)*.02))+o*.75; c.obj.scale.setScalar(c.objE*(1+o*.38+c.survol*.03));
  c.coiffe.position.y=MN3_HP+(ev>0?Math.pow(Math.min(1,ev*1.25),1.7)*5.2:c.live*.02*Math.abs(Math.sin(T*19))); c.coiffe.rotation.z=ev*1.1; c.coiffe.rotation.x=-ev*.7; c.soupape.visible=!(sc.coqE.id===c.id&&sc.coq.visible);
  c.matV.uniforms.o.value=1-tb3Doux((ev-.3)*2)*.75;
  c.matL.emissiveIntensity=.62+c.av*.75+c.survol*.6+ev*1.2+(c.live?.35+.35*Math.sin(T*4.4):0); c.matN.emissiveIntensity=.2+c.av*.34+c.survol*.25; c.matR.opacity=.2+.4*c.av+c.survol*.25;
  c.nom.scale.setScalar(c.nomE*(1+c.choc*.6)); c.choc*=Math.pow(.0005,dt);
  c.halo.material.opacity+=((.035+(.15-.08*sc.aube)*c.av+.16*c.survol+ev*.4+(c.live?.08*Math.sin(T*4.4):0))-c.halo.material.opacity)*Math.min(1,dt*5);
  if(c.neuf) n3PasColonne(sc,c,dt,T);
}
/* le liquide : il penche quand la colonne bouge, il bout quand une partie est en cours */
function mn3PasVerre(sc,c,dt,T){
  var u=c.matQ.uniforms, g=c.G.position, L=sc.lent, d=Math.max(dt,.004), B=function(v,m){ return Math.max(-m,Math.min(m,v)); };
  c.live=c.info&&c.info.live?1:0;
  if(L){ c.niv=c.but; c.nivV=0; } else { c.nivV+=((c.but-c.niv)*70-c.nivV*9.5)*dt; c.niv=B(c.niv+c.nivV*dt,.98); if(c.niv<0){ c.niv=0; c.nivV=0; } }
  var vx=(g.x-c.px)/d, vz=(g.z-c.pz)/d, ax=(vx-c.vx)/d, az=(vz-c.vz)/d; c.px=g.x; c.pz=g.z; c.vx=vx; c.vz=vz;
  c.tvx+=(-c.tx*85-c.tvx*3.2+B(ax,26)*.8)*dt; c.tvz+=(-c.tz*85-c.tvz*3.2+B(az,26)*.8)*dt; c.tx=B(c.tx+c.tvx*dt,.3); c.tz=B(c.tz+c.tvz*dt,.3);
  c.ag=Math.max(c.ag-dt*.7,Math.min(1,Math.abs(c.nivV)*2.2+(Math.abs(c.tx)+Math.abs(c.tz))*1.2)); if(L) c.ag=0;
  u.h.value=Math.max(.0001,c.niv*MN3_HP); c.liq.visible=c.niv>.004; u.ag.value=Math.min(1,c.ag+c.live*.7+c.ev); u.ch.value=c.live*.18; u.pe.value.set(c.tx,c.tz); u.ec.value=.62+c.av*.16+c.ev*.7;
}
function mn3Gerbe(sc,x,z,f){ if(sc.lent) return; var n=Math.round((sc.qual>1?26:14)*f); for(var i=0;i<n;i++){ if(sc.gouttes.length>=sc.nGouttes) sc.gouttes.shift(); var a=Math.random()*6.283, k=.75+Math.random()*.4; sc.gouttes.push({p:new THREE.Vector3(x+Math.cos(a)*k,.05,z+Math.sin(a)*k),v:new THREE.Vector3(Math.cos(a)*tb3Alea(.5,2.1),tb3Alea(2.4,5.6)*f,Math.sin(a)*tb3Alea(.5,2.1)),s:tb3Alea(.02,.055),c:sc.stade?new THREE.Color(.05+Math.random()*.10,.22+Math.random()*.25,.03):new THREE.Color(.62,.76,1.05),vie:9,t:0,g:9.8}); } }
function mn3Percher(sc,id){
  var E=sc.coqE; if(E.id===id) return; var av=E.id; E.de=sc.coq.visible?sc.coq.position.clone():null; E.id=id; E.t=0; sc.coq.visible=true; if(!E.de){ var p=sc.cols[id].G.position; E.de=new THREE.Vector3(p.x-6,p.y+8,p.z-4); } if(sc.lent) E.t=1;
  if(av&&!sc.lent){ mn3Son('ailes'); }
}
function mn3PasDecor(sc,dt,T){
  var b=sc.bateau; if(b){ var k=sc.debout?.42:1, u=T*.028+.8, x=Math.sin(u)*12*k, s=Math.cos(u)>=0?1:-1; b.userData.s=b.userData.s===undefined?s:b.userData.s+(s-b.userData.s)*Math.min(1,dt*1.2);
    b.position.set(x,-.02+Math.sin(T*1.25)*.05,(sc.debout?-23:-15)-Math.cos(u*1.7)*2); b.rotation.set(Math.sin(T*1.1)*.05,(1-b.userData.s)*Math.PI/2,Math.sin(T*.9)*.04); b.scale.setScalar(sc.debout?1.25:1.7); b.halo.material.opacity=.35+.4*(1-sc.aube); if(!sc.lent&&Math.random()<dt*1.2) tb3Impact(sc,x,b.position.z,.35); }
  (sc.gabians||[]).forEach(function(g){ var q=g.userData, a=T*q.v+q.p*2, bt=Math.sin(T*(5+q.p)+q.p)*(Math.sin(T*.6+q.p*3)>-.2?1:.12); g.position.set(Math.cos(a)*q.r*(sc.debout?.5:1.1),q.h+(sc.debout?3.4:.4)+Math.sin(T*.7+q.p)*.4,-17+Math.sin(a)*q.r*.5); g.rotation.y=-a-Math.PI/2; g.rotation.z=.12*Math.sin(T*.5+q.p); g.ailes[0].rotation.x=-bt*.55; g.ailes[1].rotation.x=bt*.55; g.mat.color.setRGB(.3+.65*sc.aube,.33+.6*sc.aube,.45+.52*sc.aube); });
}
function mn3PasCamera(sc,dt,T){
  var B=sc.base, V=sc.vue, N=sc.choix; if(!B||!V) return; var cl=['x','y','z','d','pit','ox','oy'];
  if(N){ var c=sc.cols[N.id], p=c.G.position, k=Math.min(1,N.t/N.d), e=k<1?1-Math.pow(1-tb3Doux(k),1.35):1, hb=p.y+(MN3_S+c.md.y)*c.G.scale.y;
    var but={x:p.x,y:hb,z:p.z,d:c.md.d*(sc.debout?1:.82),pit:.05,ox:0,oy:0}; cl.forEach(function(q){ V[q]=N.v0[q]+(but[q]-N.v0[q])*e; }); }
  else { var z=Math.min(1,dt*(sc.t0+2.6>T?1.9:3)); cl.forEach(function(q){ V[q]+=(B[q]-V[q])*z; }); }
  sc.sx+=(sc.mx-sc.sx)*Math.min(1,dt*3); sc.sy+=(sc.my-sc.sy)*Math.min(1,dt*3);
  if(!sc.main) sc.pit*=1-Math.min(1,dt*2.2);
  var os=sc.lent||N?0:1, yaw=(Math.sin(T*.21)*.035+sc.sx*.075)*(N?1-Math.min(1,N.t/N.d):1)*(sc.lent?0:1), pit=Math.max(sc.neuf?-.02:.02,V.pit+sc.pit+(Math.sin(T*.27+1)*.012-sc.sy*.03)*os), C=sc.cam, d=V.d;
  C.position.set(V.x+Math.sin(yaw)*Math.cos(pit)*d,Math.max(.35,V.y+Math.sin(pit)*d),V.z+Math.cos(yaw)*Math.cos(pit)*d); C.lookAt(V.x,V.y,V.z);
  C.setViewOffset(sc.w,sc.h,Math.round(V.ox*10)/10,Math.round(V.oy*10)/10,sc.w,sc.h); C.updateMatrixWorld(true);
}

/* ---------- tourner, choisir ---------- */
function mn3Tourner(sc,i){ var b=-i*MN3_PAS, t=Math.PI*2; sc.angB=b+Math.round((sc.ang-b)/t)*t; sc.actif=sc.temps+8; }
function mn3Pousser(n){ var sc=MN3; if(!mn3Ouvert()||sc.choix) return; var i=Math.round(-sc.angB/MN3_PAS)+n; sc.angB=-i*MN3_PAS; sc.actif=sc.temps+8; }
function mn3Choisir(id){
  var sc=MN3, i=mn3Rang(id); if(!mn3Ouvert()||sc.choix||i<0) return;
  try{ localStorage.setItem('coq:menu3d-der',id); }catch(e){}
  retour('choix'); var loin=Math.abs(((Math.round(-sc.ang/MN3_PAS)-i)%MN3_N+MN3_N)%MN3_N)>0; mn3Tourner(sc,i); sc.survol=null; sc.canvas.style.cursor='';
  if(sc.lent){ sc.choix={id:id,t:0,d:.01,voile:2,v0:Object.assign({},sc.vue)}; mn3Voile(id); mn3Arriver(sc); return; }
  oeCalmer(sc);
  var d=(rapide()?.55:1.05)+(loin?.3:0); sc.choix={id:id,t:0,d:d,voile:.7,v0:Object.assign({},sc.vue)}; sc.coqE.peur=1; mn3Percher(sc,id); mn3Son('plonge',d); document.getElementById('menu3d').classList.add('part');
  /* même si l'appareil rame, la page s'ouvre */
  var N=sc.choix; setTimeout(function(){ if(MN3===sc&&sc.choix===N&&!N.fin){ N.fin=true; mn3Arriver(sc); } },window.__tb3Manuel?6e4:d*1000+1400);
}
function mn3Voile(id){ var el=document.getElementById('menu3d'); if(!el) return; el.style.setProperty('--c',MN3_MODES[mn3Rang(id)].c); el.classList.add('voile'); }
/* la caméra est dans l'objet : on pose la page dessous, puis le voile se lève */
function mn3Arriver(sc){
  var id=sc.choix.id; mn3Voile(id);
  setTimeout(function(){ confirmer=null; try{ statsQui=null; }catch(e){}
    /* le jeu en ligne s'ouvre par-dessus : quand on le quitte, le menu est toujours là */
    if(id==='enligne'){ ouvrirEnLigne(elLS('coq:el:partie')||undefined); mn3Reposer(sc); return; }
    vue=id; render(); window.scrollTo(0,0); mn3Fermer(); },sc.lent?0:140);
}

/* la colonne se referme derrière la page ouverte par-dessus */
function mn3Reposer(sc){
  var el=document.getElementById('menu3d'); sc.choix=null; sc.file=[]; Object.keys(sc.cols).forEach(function(k){ sc.cols[k].ev=0; }); sc.coqE.peur=0; sc.coqE.id=null; mn3Percher(sc,MN3_MODES[sc.av].k); sc.coqE.t=1; oeCalmer(sc,true);
  if(sc.base) sc.vue=Object.assign({},sc.base); if(el) el.className='montre';
}
/* en revenant du jeu en ligne : les colonnes racontent la suite */
function mn3Rafraichir(){ if(!mn3Ouvert()) return; try{ mn3Donnees(MN3); mn3Panneau(MN3); MN3.actif=MN3.temps+8; }catch(e){} }

/* ============================================================
   OUVRIR, FERMER, LIBÉRER
   ============================================================ */
function mn3Boite(){
  var el=document.getElementById('menu3d'); if(el) return el;
  el=document.createElement('div'); el.id='menu3d'; el.className='prep'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','Menu du Coq');
  el.innerHTML='<div class="mn3-scene" aria-hidden="true"></div>'
    +'<div class="mn3-haut"><button class="mn3-b" data-mn3-accueil="1">\u2039 Accueil</button><button class="mn3-b" data-tiroir="1">Tout le menu</button></div>'
    +'<div class="mn3-liste" role="group" aria-label="Choisir un mode">'+MN3_MODES.map(function(m){ return '<button data-mn3-mode="'+m.k+'">'+m.n+'</button>'; }).join('')+'</div>'
    +'<div class="mn3-bas"><p class="mn3-info" aria-live="polite"></p><div class="mn3-l"><button class="mn3-f" data-mn3-tour="-1" aria-label="Colonne précédente">\u2039</button><button class="mn3-ok" data-mn3-ok="1"></button><button class="mn3-f" data-mn3-tour="1" aria-label="Colonne suivante">\u203A</button></div></div>'
    +'<div class="mn3-voile" aria-hidden="true"></div>';
  document.body.appendChild(el); return el;
}
function mn3Panneau(sc){
  var el=document.getElementById('menu3d'); if(!el||!sc.infos) return; var m=MN3_MODES[sc.av], f=sc.infos[m.k], i=el.querySelector('.mn3-info'), b=el.querySelector('.mn3-ok');
  el.style.setProperty('--c',m.c); i.textContent=f.info; b.textContent=f.act; i.classList.remove('neuf'); void i.offsetWidth; i.classList.add('neuf');
}
/* devant : la partie en cours, sinon la dernière colonne choisie */
function mn3Devant(sc){ for(var i=0;i<MN3_N;i++) if(sc.infos[MN3_MODES[i].k].live) return i; var d=null; try{ d=localStorage.getItem('coq:menu3d-der'); }catch(e){} return Math.max(0,mn3Rang(d)); }
function mn3Ouvrir(o){
  o=o||{}; if(!mn3Voulu()||!mn3Possible()||!t3pret()) return false; if(mn3Ouvert()) return true;
  if(MN3&&(MN3.theme!==themeApp()||MN3.perdu||!!MN3.neuf!==n3Pret()||(MN3.decorK||'mer')!==n3DecorMenu())) mn3Detruire(MN3);
  var sc=MN3||mn3Preparer(); if(!sc) return false;
  try{ mn3Finir(sc); clearTimeout(sc.gc); mn3Donnees(sc); }catch(e){ mn3Rater(sc,e); return false; }
  if(sc.neuf) n3Prendre(sc,'mn3-c');
  var el=mn3Boite(), i=o.vers?Math.max(0,mn3Rang(o.vers)):mn3Devant(sc), intro=!!o.intro&&!sc.lent;
  sc.choix=null; sc.file=[]; sc.main=0; sc.survol=null; sc.ang=sc.angB=-i*MN3_PAS; sc.av=i; sc.aubeV=sc.terre?1:mn3Heure(); sc.montre=true; sc.actif=sc.temps+12; sc.cad={n:0,s:0}; sc.coqE.peur=0; tb3Confettis(sc,false); oeCalmer(sc,true);
  Object.keys(sc.cols).forEach(function(k){ var c=sc.cols[k], r=Math.min((c.i-i+MN3_N)%MN3_N,(i-c.i+MN3_N)%MN3_N); c.ev=0; c.jailli=false; c.nais=intro?.25+(3-r)*.17+(((c.i-i+MN3_N)%MN3_N)>3?.08:0):-9; c.niv=intro?0:c.but; c.av=c.i===i?1:0; });
  el.className='montre'+(intro?' intro':''); document.body.classList.add('en-menu3d'); ['app','nav'].forEach(function(x){ var e=document.getElementById(x); if(e) e.inert=true; });
  sc.vue=null; mn3Cadrer(sc); mn3Panneau(sc); var B=sc.base;
  if(intro){ sc.t0=sc.temps; sc.coqPose=false; sc.coq.visible=false; sc.coqE.id=null; sc.vue=Object.assign({},B,{d:B.d*1.7,pit:B.pit+.3,y:B.y-.5}); sc.aube=sc.terre?(sc.stade?.06:.72):Math.max(0,sc.aubeV-.12);
    tb3A(sc,1.35,function(){ sc.coqPose=true; mn3Percher(sc,MN3_MODES[sc.av].k); }); tb3A(sc,2.75,function(){ if(!sc.choix){ sc.coqE.chant=.01; mn3Son('chante'); } }); tb3A(sc,4.6,function(){ sc.coqE.chant=0; }); }
  else { sc.t0=-99; sc.coqPose=true; sc.coqE.chant=0; sc.coqE.id=null; sc.coq.visible=false; mn3Percher(sc,MN3_MODES[i].k); sc.coqE.t=1; if(!sc.lent) sc.vue=Object.assign({},B,{d:B.d*.7,pit:B.pit-.05}); }
  var ok=el.querySelector('.mn3-ok'); try{ if(!matchMedia('(pointer:coarse)').matches) ok.focus({preventScroll:true}); }catch(e){}
  return true;
}
function mn3Fermer(o){
  var sc=MN3, el=document.getElementById('menu3d'); if(!sc||!sc.montre) return; sc.montre=false; sc.choix=null;
  document.body.classList.remove('en-menu3d'); ['app','nav'].forEach(function(x){ var e=document.getElementById(x); if(e) e.inert=false; });
  if(el){ el.classList.add('sort'); setTimeout(function(){ if(!sc.montre){ el.className='prep'; n3Rendormir(sc); } },o&&o.sec?0:430); }
  clearTimeout(sc.gc); sc.gc=setTimeout(function(){ if(!sc.montre) mn3Detruire(sc); },40000);
}
function mn3Liberer(){ if(!MN3) return; if(MN3.montre) mn3Fermer({sec:true}); mn3Detruire(MN3); }
function mn3Detruire(sc){
  if(!sc||sc.fini) return; sc.fini=true; clearTimeout(sc.gc); if(MN3===sc) MN3=null; try{ if(sc.oterGestes) sc.oterGestes(); }catch(e){} try{ if(sc.obs) sc.obs.disconnect(); }catch(e){}
  if(sc.neuf){ n3Vider(sc); return; }
  try{ ['im','ref','a','b'].forEach(function(k){ sc.post[k].dispose(); }); sc.r.dispose(); sc.r.forceContextLoss(); }catch(e){}
  if(sc.canvas.parentNode) sc.canvas.parentNode.removeChild(sc.canvas);
}
/* l'appareil ne suit pas : on rend le menu classique, déjà prêt derrière */
function mn3Abandon(sc){
  /* la nouvelle 3D est trop lourde ici : on repasse à l'ancienne sans quitter le menu */
  if(sc.neuf){ var ou=MN3_MODES[sc.av].k, la=sc.montre; N3.etat='lourd'; mn3Fermer({sec:true}); mn3Detruire(sc); if(la&&mn3Ouvrir({vers:ou})){ toast('Graphismes allégés pour garder un menu fluide'); return; } }
  MN3_RATE=true; if(sc.montre) mn3Fermer({sec:true}); mn3Detruire(sc); try{ if(vue!=='menu'){ vue='menu'; render(); } toast('Le menu 3D est trop lourd pour cet appareil : voici le menu normal'); }catch(e){} }
function mn3Boucle(sc){
  var der=performance.now();
  requestAnimationFrame(function f(t){
    if(sc.fini) return; requestAnimationFrame(f); if(window.__tb3Manuel) return;
    if(!sc.montre||(sc.neuf&&sc.toile.hote!==sc)||document.hidden||(typeof EL!=='undefined'&&EL.ouvert)||document.querySelector('#modale .ov,#tiroir.ouvert')){ der=t; return; }
    if(sc.perdu){ var v=MN3_MODES[sc.av].k; mn3Fermer({sec:true}); mn3Detruire(sc); mn3Ouvrir({vers:v}); return; }
    var brut=t-der, calme=sc.temps>sc.actif&&!sc.main&&!sc.choix; if(brut<n3Pas(sc,calme)) return; der=t;
    if(sc.neuf){ if(!calme&&!sc.choix&&n3Cadence(sc,brut,!sc.main)==='lourd'){ mn3Abandon(sc); return; } }
    else if(!calme&&brut<400&&!sc.choix&&!window.__tb3Patient){ sc.cad.n++; sc.cad.s+=brut; if(sc.cad.n>=45){ var m=sc.cad.s/45; sc.cad={n:0,s:0}; if(m>31){ if(sc.qual>0){ sc.qual--; sc.cadreSale=true; } else if(m>95){ mn3Abandon(sc); return; } } } }
    try{ mn3Pas(sc,Math.min(.06,brut/1000)); tb3Rendre(sc); }catch(e){ if(n3Lache(sc)) return; if(window.console) console.warn('menu 3D',e); mn3Abandon(sc); }
  });
}

/* ---------- les gestes ---------- */
function mn3Viseur(sc,e,doigt){ if(sc.neuf) return n3Viser(sc,e,doigt); var r=sc.canvas.getBoundingClientRect(), l=[]; sc.ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},sc.cam); Object.keys(sc.cols).forEach(function(k){ l.push(sc.cols[k].zone); }); var x=sc.ray.intersectObjects(l,false)[0]; return x?x.object.userData.col.id:null; }
/* La boîte du menu reste la même quand la scène est refaite (décor changé, longue pause) : les gestes partent avec leur scène.
   Sinon l'ancienne, invisible, répondait la première et ouvrait un autre pilier que celui qu'on touchait. */
function mn3Gestes(sc){
  var c=sc.neuf?sc.boite:sc.canvas, P=null, R={t:0,pas:0,haut:0}; c.style.touchAction='none';   /* la nouvelle 3D partage sa toile : les gestes s'accrochent à la boîte */
  if(c.mn3Oter) c.mn3Oter(); var mis=[]; function sur(t,f,o){ var g=function(e){ if(sc.fini||MN3!==sc||!sc.montre) return; f(e); }; c.addEventListener(t,g,o); mis.push([t,g,o]); }
  sc.oterGestes=c.mn3Oter=function(){ mis.forEach(function(m){ c.removeEventListener(m[0],m[1],m[2]); }); mis=[]; P=null; c.style.cursor=''; if(c.mn3Oter===sc.oterGestes) c.mn3Oter=null; };
  /* le pilier choisi est celui qu'on voit sous le doigt au moment où on appuie, même si la ronde tourne encore */
  sur('pointerdown',function(e){ if(sc.choix||e.button>0||P&&P.id===e.pointerId&&(P=null)) return; if(P){ if(performance.now()-P.t<1500) return; P=null; } P={id:e.pointerId,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,b:0,v:0,t:performance.now(),quoi:mn3Viseur(sc,e,true),ang:sc.ang}; try{ c.setPointerCapture(e.pointerId); }catch(x){} sc.main=1; sc.actif=sc.temps+8; });
  sur('pointermove',function(e){
    var r=sc.canvas.getBoundingClientRect(); if(!r.width||!r.height) return; if(e.pointerType==='mouse'){ if(P&&P.id===e.pointerId&&!e.buttons){ lacher(e,true); } sc.mx=(e.clientX-r.left)/r.width*2-1; sc.my=(e.clientY-r.top)/r.height*2-1; sc.actif=sc.temps+4; if(!P&&!sc.choix){ sc.survol=mn3Viseur(sc,e); c.style.cursor=sc.survol?'pointer':'grab'; } }
    if(!P||P.id!==e.pointerId) return; var dx=e.clientX-P.x, dy=e.clientY-P.y, t=performance.now(); P.b=Math.max(P.b,Math.hypot(e.clientX-P.x0,e.clientY-P.y0)); if(P.b<=(e.pointerType==='mouse'?9:11)) return; c.style.cursor='grabbing';
    var k=MN3_PAS/Math.max(120,Math.min(320,r.width*.36)); sc.ang+=dx*k; P.v=P.v*.7+dx*k/Math.max(.004,(t-P.t)/1000)*.3; sc.pit=Math.max(-.1,Math.min(.3,sc.pit+dy*.0016)); P.x=e.clientX; P.y=e.clientY; P.t=t; });
  function lacher(e,perdu){ if(!P||P.id!==e.pointerId) return; var q=P; P=null; sc.main=0; c.style.cursor=''; sc.actif=sc.temps+8;
    if(!perdu&&e.type==='pointerup'&&q.b<=(e.pointerType==='mouse'?9:11)){ sc.angB=sc.ang; mn3Tourner(sc,sc.av); if(q.quoi) mn3Choisir(q.quoi); return; }
    var v=perdu||performance.now()-q.t>90?0:Math.max(-7,Math.min(7,q.v)); sc.angB=Math.round((sc.ang+v*.16)/MN3_PAS)*MN3_PAS; }
  sur('pointerup',lacher); sur('pointercancel',lacher); sur('pointerleave',function(){ sc.survol=null; sc.mx=sc.my=0; });
  /* la molette : un cran, un pilier. Le pavé tactile envoie encore des crans tout seul après le geste : on ne compte que ceux qui repartent */
  sur('wheel',function(e){ e.preventDefault(); if(P) return; var t=performance.now(), d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY, a=Math.abs(d)*(e.deltaMode===1?33:e.deltaMode===2?300:1), neuf=t-R.t>170, n=neuf||a>R.haut*1.35&&a>12||Math.abs(a-R.haut)<.5&&a>=60; R.t=t; R.haut=neuf?a:Math.max(a,R.haut*.90); if(a<6||!n||t-R.pas<230) return; R.pas=t; mn3Pousser(d>0?1:-1); },{passive:false});
}
/* au clavier : flèches pour tourner, Entrée pour ouvrir, 1 à 6, Échap pour l'accueil */
function mn3Touche(e){
  if(e.key==='ArrowLeft'){ e.preventDefault(); mn3Pousser(-1); } else if(e.key==='ArrowRight'){ e.preventDefault(); mn3Pousser(1); }
  else if(/^[1-6]$/.test(e.key)){ e.preventDefault(); mn3Choisir(MN3_MODES[Number(e.key)-1].k); }
  else if((e.key==='Enter'||e.key===' ')&&!(e.target&&e.target.tagName==='BUTTON')){ e.preventDefault(); mn3Choisir(MN3_MODES[MN3.av].k); }
  else if(e.key==='Escape'){ e.preventDefault(); mn3VersAccueil(); }
}
function mn3VersAccueil(){ retour('clic'); retourAccueil(); mn3Fermer({sec:true}); }
document.addEventListener('click',function(e){
  var q=function(s){ return e.target.closest&&e.target.closest(s); }, b;
  if(b=q('[data-menu3d-ouvrir]')){ if(!mn3Ouvrir({retour:true})) toast('Le menu 3D n’est pas disponible ici'); return; }
  if(b=q('[data-menu3d-regler]')){ mn3Regler(!mn3Voulu()); if(mn3Voulu()) MN3_RATE=false; else mn3Liberer(); retour('choix'); render(); return; }
  if(b=q('[data-neuf3d-regler]')){ n3Regler(!n3Voulu()); if(n3Voulu()) n3Charger(); try{ mn3Liberer(); }catch(x){} retour('choix'); render(); return; }
  if(!mn3Ouvert()) return;
  if(b=q('[data-mn3-mode]')){ mn3Choisir(b.getAttribute('data-mn3-mode')); return; }
  if(q('[data-mn3-ok]')){ mn3Choisir(MN3_MODES[MN3.av].k); return; }
  if(b=q('[data-mn3-tour]')){ mn3Pousser(Number(b.getAttribute('data-mn3-tour'))); return; }
  if(q('[data-mn3-accueil]')){ mn3VersAccueil(); return; }
  if(q('#menu3d [data-tiroir]')){ var ti=document.getElementById('tiroir'); if(!ti||ti.className!=='ouvert') ouvrirTiroir(); return; }   /* ce bouton naît après l'affichage de la page : personne ne l'avait branché */
  /* une page choisie dans le menu latéral : on y va */
  if(q('[data-ti-vue],[data-ti-act]')) mn3Fermer();
});
document.addEventListener('focusin',function(e){ if(!mn3Ouvert()||MN3.choix) return; var b=e.target.closest&&e.target.closest('[data-mn3-mode]'); if(b) mn3Tourner(MN3,mn3Rang(b.getAttribute('data-mn3-mode'))); });

/* ---------- les sons ---------- */
function mn3Son(nom,k){ try{ if(typeof sonAilleurs==='function'&&sonAilleurs()) return; if(typeof sonOk!=='undefined'&&!sonOk) return; reveillerAudio(); if(!audio) return;
  if(nom==='cran'){ note(720,.035,'triangle',.05); note(1080,.03,'sine',.025,.02); }
  else if(nom==='ailes'){ [0,.09,.18].forEach(function(t){ souffle(.06,.035,t); }); }
  else if(nom==='jaillit'){ souffle(.5,.09); glisse(70+k*9,190+k*16,.5,'sine',.1); }
  else if(nom==='plonge'){ glisse(170,980,k*.85,'sine',.07); souffle(k*.8,.06,.05); glisse(900,160,.14,'triangle',.1); }
  else if(nom==='siffle') glisse(1900,520,1.3,'sine',.07);
  else if(nom==='caquete'){ glisse(520+k*130+Math.random()*120,860+k*150,.07,'sawtooth',.028); glisse(860+k*150,430,.06,'triangle',.07,.06); }
  else if(nom==='gonfle') glisse(300+k*200,420+k*260,.1,'triangle',.09);
  else if(nom==='pouf'){ glisse(240,70,.22,'sine',.22); souffle(.55,.13); souffle(1.1,.05,.18); }
  else if(nom==='pose'){ note(190,.07,'triangle',.16); note(310,.05,'sine',.08,.02); }
  else if(nom==='crac'){ [0,.035,.08].forEach(function(t,i){ note(1500-i*260,.02,'square',.045,t); }); souffle(.05,.06); }
  else if(nom==='eclot'){ souffle(.14,.09); [0,.13,.26].forEach(function(t){ glisse(1500,2300,.08,'sine',.07,t+.1); }); }
  else if(nom==='chante') SONS.cocorico();
}catch(e){} }

/* ---------- le réglage et l'entrée depuis le menu classique ---------- */
function reglagesMenu3DHTML(){ if(T3.etat==='non') return ''; return bloc('<div class="switch"><span>Menu en 3D<br><span style="font-size:12.5px;color:var(--dim2)">les six colonnes, dans le décor que tu choisis, après « Jouer »</span></span><button class="tog '+(mn3Voulu()?'on':'')+'" data-menu3d-regler="1" aria-label="Menu en 3D"><i></i></button></div>'); }
function reglagesNeuf3DHTML(){ if(T3.etat==='non'||N3.etat==='non') return ''; return bloc('<div class="switch"><span>Nouveaux graphismes 3D<br><span style="font-size:12.5px;color:var(--dim2)">bois verni, laiton, verre et vrai coq à plumes ; à couper si ton appareil chauffe'+(n3MesureTexte()?'<br>'+n3MesureTexte():'')+'</span></span><button class="tog '+(n3Voulu()?'on':'')+'" data-neuf3d-regler="1" aria-label="Nouveaux graphismes 3D"><i></i></button></div>'); }
function boutonMenu3D(){ return mn3Voulu()&&mn3Possible()&&t3pret()?'<button class="btn mn3-retour" data-menu3d-ouvrir="1">Voir le menu en 3D</button>':''; }

/* banc d'essai */
window.__vue=function(){ return vue; };
window.__MN3__={ ronde:function(r){ if(r){ N3_RONDE=r; N3_RC=null; if(MN3) MN3.cadreSale=true; } return N3_RONDE; }, scene:function(){ return MN3; }, viser:function(e){ return mn3Viseur(MN3,e,true); }, pret:function(){ return !!(MN3&&MN3.pret); }, ouvrir:function(o){ return mn3Ouvrir(o); }, choisir:function(k){ mn3Choisir(k); }, pousser:function(n){ mn3Pousser(n); }, fermer:function(){ mn3Fermer(); },
  pas:function(s,f){ f=f||30; var n=Math.round(s*f); for(var i=0;i<n&&MN3;i++) mn3Pas(MN3,1/f); }, rendre:function(){ if(MN3) tb3Rendre(MN3); }, heure:function(v){ MN3.aubeV=MN3.aube=v; }, preparer:function(){ return !!mn3Preparer(); } };
