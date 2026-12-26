/* ============================================================
   LA 3D DU COQ — ambiance café maghrébin (three.js)
   Trois scènes : l'accueil (table de café, thé, lanterne, cartes
   qui tombent), la roue du folklore, la table du jeu en ligne.
   Si la 3D ne se charge pas, l'app garde son affichage classique.
   ============================================================ */
var CAFE={bois:'#5A3419',boisClair:'#8E5A2E',majorelle:'#2B4BA6',menthe:'#2F8F7A',terracotta:'#C2523A',
  safran:'#F0B33A',laiton:'#C9A04E',creme:'#F4E6C8',nuit:'#140C08',vert:'#1E5446'};
var T3={etat:'rien',promesse:null,tex:{},scenes:[]};
var THEMES_APP=[
  {cle:'aube',nom:'Aube',txt:'La nuit qui se lève : on joue jusqu’au chant du coq'},
  {cle:'cafe',nom:'Café maghrébin',txt:'Bois, laiton, zellige et thé à la menthe'},
  {cle:'casino',nom:'Casino luxe',txt:'Tapis vert, acajou, or et jetons'},
  {cle:'neon',nom:'Néon arcade',txt:'Le style d’origine : nuit, néons rose et cyan'}];
/* nouveau look : on passe une fois tout le monde sur « Aube » (les anciens thèmes restent au choix) */
try{ if(!localStorage.getItem('coq:theme-v2')){ localStorage.setItem('coq:theme-v2','1'); localStorage.setItem('coq:theme','aube'); } }catch(e){}
function themeApp(){ var t=null; try{ t=localStorage.getItem('coq:theme'); }catch(e){} return /^(aube|cafe|casino|neon)$/.test(t||'')?t:'aube'; }
try{ document.body.setAttribute('data-theme',themeApp()); }catch(e){}
/* les couleurs de chaque thème pour la 3D */
var T3P={
  aube:{fond:'#0E1326',hemi:['#FFE2B0','#151C35'],dir:'#FFF0D8',ponct:'#F5B841',rim:'#F5B841',
    roue:['#E8483A','#F5B841','#2B7F70','#3D4E8C','#C9603E','#7C9BF2'],ampoule:'#FFD98A'},
  cafe:{fond:'#1A0F09',hemi:['#FFDDB0','#2A140A'],dir:'#FFE6C2',ponct:'#FFAA55',rim:'#C9A04E',
    roue:['#2B4BA6','#C2523A','#2F8F7A','#E9A23B','#7B3F8C','#D47A3A','#1E5446','#B8452E','#3F7FB5','#9C6B2F'],ampoule:'#FFB347'},
  casino:{fond:'#06140D',hemi:['#FFF1D0','#04110A'],dir:'#FFF4DC',ponct:'#FFE2A0',rim:'#D4AF37',
    roue:['#B3202A','#151515'],vertRoue:'#1E7A46',ampoule:'#FFE7A0'},
  neon:{fond:'#0B0420',hemi:['#B7A2FF','#12062E'],dir:'#E6DCFF',ponct:'#FF3BD1',rim:'#FF3BD1',
    roue:['#FF3BD1','#3BF3FF','#FFD23F','#9B5CFF','#2DF5C3'],ampoule:'#3BF3FF'}};
function t3p(){ return T3P[themeApp()]; }

function webglOk(){
  try{ var c=document.createElement('canvas'); return !!(window.WebGLRenderingContext&&(c.getContext('webgl2')||c.getContext('webgl'))); }
  catch(e){ return false; }
}
function charger3D(){
  if(T3.promesse) return T3.promesse;
  T3.promesse=new Promise(function(ok){
    if(!webglOk()){ T3.etat='non'; return ok(false); }
    if(window.THREE){ T3.etat='ok'; return ok(true); }
    var sources=[];
    if(/vercel\.app$/.test(location.hostname)) sources.push('/vendor/three.min.js');
    sources.push('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js');
    sources.push('https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.min.js');
    (function essai(i){
      if(i>=sources.length){ T3.etat='non'; return ok(false); }
      var s=document.createElement('script'); s.src=sources[i];
      var fini=false;
      s.onload=function(){ if(fini) return; fini=true; if(window.THREE){ T3.etat='ok'; ok(true); } else essai(i+1); };
      s.onerror=function(){ if(fini) return; fini=true; essai(i+1); };
      setTimeout(function(){ if(!fini){ fini=true; essai(i+1); } },7000);
      document.head.appendChild(s);
    })(0);
  });
  return T3.promesse;
}
function t3pret(){ return T3.etat==='ok'&&!!window.THREE; }
function t3ralenti(){ try{ return matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } }

/* ---------------- les textures dessinées à la main ---------------- */
function t3toile(w,h,dessin){
  var c=document.createElement('canvas'); c.width=w; c.height=h;
  dessin(c.getContext('2d'),w,h);
  var t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4;
  return t;
}
function t3hasard(n){ var x=Math.sin(n*12.9898)*43758.5453; return x-Math.floor(x); }
/* zellige : étoiles à huit branches, croix et petites étoiles */
function dessinZellige(x,w,h,pal){
  pal=pal||{fond:CAFE.creme,etoile:CAFE.majorelle,coeur:CAFE.menthe,croix:CAFE.terracotta,joint:'#2A1A10'};
  x.fillStyle=pal.fond; x.fillRect(0,0,w,h);
  var t=w/4;
  function etoile(cx,cy,r,coul){
    x.fillStyle=coul; x.beginPath();
    for(var i=0;i<16;i++){ var a=i*Math.PI/8, rr=i%2?r*0.62:r; x.lineTo(cx+rr*Math.cos(a),cy+rr*Math.sin(a)); }
    x.closePath(); x.fill(); x.strokeStyle=pal.joint; x.lineWidth=t*0.035; x.stroke();
  }
  function croix(cx,cy,r,coul){
    x.fillStyle=coul; x.beginPath();
    var p=[[0,-1],[.32,-.32],[1,0],[.32,.32],[0,1],[-.32,.32],[-1,0],[-.32,-.32]];
    p.forEach(function(q){ x.lineTo(cx+q[0]*r,cy+q[1]*r); }); x.closePath(); x.fill();
    x.strokeStyle=pal.joint; x.lineWidth=t*0.03; x.stroke();
  }
  for(var i=0;i<=4;i++) for(var j=0;j<=4;j++){
    etoile(i*t,j*t,t*0.42,pal.etoile); etoile(i*t,j*t,t*0.18,pal.coeur);
    croix(i*t+t/2,j*t+t/2,t*0.3,pal.croix);
  }
}
function texZellige(rep){
  var k='zel'+(rep||1);
  if(!T3.tex[k]){ T3.tex[k]=t3toile(512,512,function(x,w,h){ dessinZellige(x,w,h); });
    T3.tex[k].wrapS=T3.tex[k].wrapT=THREE.RepeatWrapping; T3.tex[k].repeat.set(rep||1,rep||1); }
  return T3.tex[k];
}
function texBois(){
  if(T3.tex.bois) return T3.tex.bois;
  T3.tex.bois=t3toile(512,512,function(x,w,h){
    var g=x.createLinearGradient(0,0,w,0); g.addColorStop(0,'#4A2A14'); g.addColorStop(.5,'#6B3F20'); g.addColorStop(1,'#4F2D16');
    x.fillStyle=g; x.fillRect(0,0,w,h);
    for(var i=0;i<140;i++){
      var y0=t3hasard(i)*h, amp=4+t3hasard(i+7)*10, f=0.004+t3hasard(i+3)*0.01;
      x.strokeStyle='rgba('+(30+t3hasard(i+1)*40|0)+','+(14+t3hasard(i+2)*20|0)+',6,'+(0.15+t3hasard(i+5)*0.3)+')';
      x.lineWidth=0.6+t3hasard(i+9)*1.8; x.beginPath();
      for(var X=0;X<=w;X+=8) x.lineTo(X,y0+Math.sin(X*f+i)*amp);
      x.stroke();
    }
    for(var k=0;k<6;k++){ var cx=t3hasard(k+50)*w, cy=t3hasard(k+60)*h;
      var r=x.createRadialGradient(cx,cy,1,cx,cy,18); r.addColorStop(0,'rgba(25,10,4,.6)'); r.addColorStop(1,'rgba(25,10,4,0)');
      x.fillStyle=r; x.beginPath(); x.ellipse(cx,cy,26,10,0,0,7); x.fill(); }
  });
  T3.tex.bois.wrapS=T3.tex.bois.wrapT=THREE.RepeatWrapping;
  return T3.tex.bois;
}
var T3_CW=256, T3_CH=372;
function arrondi(x,X,Y,w,h,r){ x.beginPath(); x.moveTo(X+r,Y); x.arcTo(X+w,Y,X+w,Y+h,r); x.arcTo(X+w,Y+h,X,Y+h,r); x.arcTo(X,Y+h,X,Y,r); x.arcTo(X,Y,X+w,Y,r); x.closePath(); }
function texDos(){
  var th=themeApp(), k='dos-'+th;
  if(T3.tex[k]) return T3.tex[k];
  if(th==='casino') return (T3.tex[k]=t3toile(T3_CW,T3_CH,function(x,w,h){
    x.fillStyle='#F6EEDC'; arrondi(x,0,0,w,h,22); x.fill();
    x.fillStyle='#7E1020'; arrondi(x,12,12,w-24,h-24,14); x.fill();
    x.save(); arrondi(x,12,12,w-24,h-24,14); x.clip(); x.strokeStyle='rgba(212,175,55,.55)'; x.lineWidth=2;
    for(var i=-h;i<w+h;i+=22){ x.beginPath(); x.moveTo(i,0); x.lineTo(i+h,h); x.stroke(); x.beginPath(); x.moveTo(i,h); x.lineTo(i+h,0); x.stroke(); }
    x.restore(); x.strokeStyle='#D4AF37'; x.lineWidth=4; arrondi(x,22,22,w-44,h-44,10); x.stroke();
    x.fillStyle='#F6EEDC'; x.beginPath(); x.arc(w/2,h/2,44,0,7); x.fill(); x.strokeStyle='#D4AF37'; x.lineWidth=5; x.stroke();
    x.font='52px serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('\u{1F413}',w/2,h/2+3); }));
  if(th==='neon') return (T3.tex[k]=t3toile(T3_CW,T3_CH,function(x,w,h){
    x.fillStyle='#F4E9FF'; arrondi(x,0,0,w,h,22); x.fill();
    var g=x.createLinearGradient(0,0,w,h); g.addColorStop(0,'#7A1FB8'); g.addColorStop(1,'#3A0F78');
    x.fillStyle=g; arrondi(x,10,10,w-20,h-20,16); x.fill();
    x.strokeStyle='rgba(59,243,255,.5)'; x.lineWidth=2;
    for(var i=20;i<w;i+=26){ x.beginPath(); x.moveTo(i,14); x.lineTo(i,h-14); x.stroke(); }
    for(var j=20;j<h;j+=26){ x.beginPath(); x.moveTo(14,j); x.lineTo(w-14,j); x.stroke(); }
    x.strokeStyle='#FF3BD1'; x.lineWidth=5; arrondi(x,20,20,w-40,h-40,10); x.stroke();
    x.font='60px serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('\u{1F413}',w/2,h/2+3); }));
  T3.tex[k]=t3toile(T3_CW,T3_CH,function(x,w,h){
    x.fillStyle=CAFE.laiton; arrondi(x,0,0,w,h,22); x.fill();
    x.save(); arrondi(x,10,10,w-20,h-20,16); x.clip();
    var c2=document.createElement('canvas'); c2.width=c2.height=256;
    dessinZellige(c2.getContext('2d'),256,256,{fond:CAFE.vert,etoile:'#2C7A66',coeur:CAFE.safran,croix:'#163E34',joint:'#0E2A23'});
    for(var i=0;i<w;i+=128) for(var j=0;j<h;j+=128) x.drawImage(c2,i,j,128,128);
    x.restore();
    x.strokeStyle=CAFE.creme; x.lineWidth=3; arrondi(x,18,18,w-36,h-36,12); x.stroke();
    x.fillStyle=CAFE.vert; x.beginPath(); x.arc(w/2,h/2,46,0,7); x.fill();
    x.strokeStyle=CAFE.laiton; x.lineWidth=5; x.stroke();
    x.font='54px serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('\u{1F413}',w/2,h/2+3);
  });
  return T3.tex[k];
}
/* feutre de casino, grille néon */
function texFeutre(){
  if(T3.tex.feutre) return T3.tex.feutre;
  T3.tex.feutre=t3toile(512,512,function(x,w,h){
    x.fillStyle='#1B6A43'; x.fillRect(0,0,w,h);
    for(var i=0;i<9000;i++){ var v=t3hasard(i)*40-20; x.fillStyle='rgba('+(v>0?255:0)+','+(v>0?255:0)+','+(v>0?255:0)+','+(Math.abs(v)/900)+')';
      x.fillRect(t3hasard(i+1)*w,t3hasard(i+2)*h,1.5,1.5); }
  });
  T3.tex.feutre.wrapS=T3.tex.feutre.wrapT=THREE.RepeatWrapping; return T3.tex.feutre;
}
function texGrille(){
  if(T3.tex.grille) return T3.tex.grille;
  T3.tex.grille=t3toile(256,256,function(x,w,h){
    x.fillStyle='#120634'; x.fillRect(0,0,w,h);
    x.strokeStyle='rgba(255,59,209,.85)'; x.lineWidth=3; x.strokeRect(0,0,w,h);
    x.strokeStyle='rgba(59,243,255,.35)'; x.lineWidth=1.5; x.beginPath(); x.moveTo(w/2,0); x.lineTo(w/2,h); x.moveTo(0,h/2); x.lineTo(w,h/2); x.stroke();
  });
  T3.tex.grille.wrapS=T3.tex.grille.wrapT=THREE.RepeatWrapping; return T3.tex.grille;
}
function texDamas(){
  if(T3.tex.damas) return T3.tex.damas;
  T3.tex.damas=t3toile(256,256,function(x,w,h){
    x.fillStyle='#0F3B29'; x.fillRect(0,0,w,h); x.strokeStyle='rgba(212,175,55,.55)'; x.lineWidth=3;
    for(var i=0;i<=2;i++) for(var j=0;j<=2;j++){ var cx=i*128,cy=j*128;
      x.beginPath(); x.moveTo(cx,cy-56); x.lineTo(cx+56,cy); x.lineTo(cx,cy+56); x.lineTo(cx-56,cy); x.closePath(); x.stroke();
      x.fillStyle='rgba(212,175,55,.6)'; x.beginPath(); x.arc(cx,cy,6,0,7); x.fill(); }
  });
  T3.tex.damas.wrapS=T3.tex.damas.wrapT=THREE.RepeatWrapping; return T3.tex.damas;
}
/* une pile de jetons de casino */
function t3jetons(coul,n){
  var g=new THREE.Group();
  var mat=new THREE.MeshStandardMaterial({color:coul,roughness:.45,metalness:.1});
  var bord=new THREE.MeshStandardMaterial({color:'#F6EEDC',roughness:.5});
  for(var i=0;i<n;i++){ var j=new THREE.Mesh(new THREE.CylinderGeometry(0.26,0.26,0.07,28),[mat,bord,bord]);
    j.position.set((t3hasard(i+n)-.5)*0.03,0.035+i*0.072,(t3hasard(i*3)-.5)*0.03); j.castShadow=true; g.add(j); }
  return g;
}
/* lampe de banquier : pied en laiton, abat-jour vert */
function t3lampe(){
  var g=new THREE.Group(), mat=t3laiton();
  var pied=new THREE.Mesh(new THREE.CylinderGeometry(0.25,0.3,0.08,24),mat);
  var tige=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,0.9,10),mat); tige.position.y=0.45;
  var abat=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.42,0.26,28,1,true,0,Math.PI),new THREE.MeshStandardMaterial({color:'#1F7A4D',emissive:'#0B3A22',side:THREE.DoubleSide,roughness:.3,metalness:.2}));
  abat.rotation.z=Math.PI/2; abat.rotation.y=Math.PI/2; abat.position.set(0,0.95,0.1);
  var lum=new THREE.PointLight('#FFE6B0',2.2,9,1.4); lum.position.set(0,0.82,0.15);
  g.add(pied,tige,abat,lum); g.userData.lum=lum;
  g.traverse(function(o){ if(o.isMesh) o.castShadow=true; });
  return g;
}
function texFace(c){
  var k='f'+c.r+c.s+c.c;
  if(T3.tex[k]) return T3.tex[k];
  T3.tex[k]=t3toile(T3_CW,T3_CH,function(x,w,h){
    x.fillStyle='#FBF4E2'; arrondi(x,0,0,w,h,22); x.fill();
    x.strokeStyle='#D9C79E'; x.lineWidth=4; arrondi(x,8,8,w-16,h-16,16); x.stroke();
    x.textAlign='center'; x.textBaseline='middle';
    if(c.r==='J'){
      var g=x.createLinearGradient(0,0,w,h); g.addColorStop(0,'#FFF1C9'); g.addColorStop(1,'#F6D6C6');
      x.fillStyle=g; arrondi(x,12,12,w-24,h-24,14); x.fill();
      x.fillStyle=CAFE.terracotta; x.font='900 36px Georgia,serif'; x.fillText('JOKER',w/2,64);
      x.font='110px serif'; x.fillText('\u{1F0CF}',w/2,h/2+10);
      x.fillStyle='#7A4A20'; x.font='800 30px Georgia,serif'; x.fillText('14',w/2,h-46);
      return;
    }
    if(c.r==='E'){
      var r=x.createRadialGradient(w/2,h/2,10,w/2,h/2,170); r.addColorStop(0,'#FFF3C0'); r.addColorStop(1,CAFE.safran);
      x.fillStyle=r; arrondi(x,12,12,w-24,h-24,14); x.fill();
      x.fillStyle='#8A5A00'; x.font='150px serif'; x.fillText('★',w/2,h/2);
      x.font='800 30px Georgia,serif'; x.fillText('15',w/2,h-46);
      return;
    }
    var coul=c.c==='r'?'#B3261E':'#1B1B1F';
    x.fillStyle=coul;
    x.font='900 54px Georgia,serif'; x.fillText(c.r,42,50);
    x.font='40px serif'; x.fillText(c.s,42,98);
    x.save(); x.translate(w-42,h-50); x.rotate(Math.PI); x.font='900 54px Georgia,serif'; x.fillText(c.r,0,0);
    x.font='40px serif'; x.fillText(c.s,0,-48); x.restore();
    if(c.r==='V'||c.r==='D'||c.r==='R'){
      x.fillStyle=c.c==='r'?'rgba(179,38,30,.1)':'rgba(27,27,31,.08)'; arrondi(x,62,90,w-124,h-180,12); x.fill();
      x.strokeStyle=coul; x.lineWidth=3; x.stroke();
      x.fillStyle=coul; x.font='900 96px Georgia,serif'; x.fillText(c.r,w/2,h/2-14);
      x.font='56px serif'; x.fillText(c.s,w/2,h/2+62);
    } else { x.font='130px serif'; x.fillText(c.s,w/2,h/2+8); }
  });
  return T3.tex[k];
}
function texVapeur(){
  if(T3.tex.vap) return T3.tex.vap;
  T3.tex.vap=t3toile(64,64,function(x){ var g=x.createRadialGradient(32,32,2,32,32,30);
    g.addColorStop(0,'rgba(255,248,235,.55)'); g.addColorStop(1,'rgba(255,248,235,0)'); x.fillStyle=g; x.fillRect(0,0,64,64); });
  return T3.tex.vap;
}

/* ---------------- les objets du café ---------------- */
function t3carte(face){
  var geo=T3.geoCarte||(T3.geoCarte=new THREE.BoxGeometry(0.9,1.3,0.014));
  var bord=T3.matBord||(T3.matBord=new THREE.MeshStandardMaterial({color:'#E8DCC0',roughness:.8}));
  var dos=new THREE.MeshStandardMaterial({map:texDos(),roughness:.55,metalness:.05});
  var fr=new THREE.MeshStandardMaterial({map:face?texFace(face):texDos(),roughness:.6});
  var m=new THREE.Mesh(geo,[bord,bord,bord,bord,fr,dos]);
  m.castShadow=true; m.receiveShadow=true;
  return m;
}
function t3laiton(){ return new THREE.MeshStandardMaterial({color:CAFE.laiton,metalness:.85,roughness:.32}); }
function t3verreThe(){
  var g=new THREE.Group();
  var prof=[[0.0,0],[0.17,0],[0.19,0.05],[0.2,0.15],[0.17,0.32],[0.2,0.48],[0.23,0.6]].map(function(p){ return new THREE.Vector2(p[0],p[1]); });
  var verre=new THREE.Mesh(new THREE.LatheGeometry(prof,28),new THREE.MeshPhysicalMaterial({color:'#FFFFFF',transparent:true,opacity:.28,
    roughness:.05,metalness:0,side:THREE.DoubleSide,clearcoat:1}));
  var the=new THREE.Mesh(new THREE.CylinderGeometry(0.19,0.165,0.36,24),new THREE.MeshStandardMaterial({color:'#B5651D',transparent:true,opacity:.85,roughness:.2,emissive:'#3A1A04'}));
  the.position.y=0.2;
  var mousse=new THREE.Mesh(new THREE.CylinderGeometry(0.19,0.19,0.02,24),new THREE.MeshStandardMaterial({color:'#E9C98A',roughness:.9}));
  mousse.position.y=0.385;
  var feuille=new THREE.Mesh(new THREE.SphereGeometry(0.06,8,6),new THREE.MeshStandardMaterial({color:'#3FA34D',roughness:.6}));
  feuille.scale.set(1.4,0.3,0.8); feuille.position.set(0.06,0.4,0.02);
  var deco=new THREE.Mesh(new THREE.TorusGeometry(0.2,0.012,6,28),t3laiton()); deco.rotation.x=Math.PI/2; deco.position.y=0.32;
  g.add(the,mousse,feuille,verre,deco);
  g.traverse(function(o){ if(o.isMesh) o.castShadow=true; });
  return g;
}
function t3theiere(){
  var g=new THREE.Group(), mat=t3laiton();
  var prof=[[0,0],[0.32,0],[0.36,0.06],[0.42,0.22],[0.4,0.42],[0.3,0.56],[0.2,0.62],[0.16,0.7],[0.2,0.74],[0.12,0.9],[0.04,0.98],[0,1.02]]
    .map(function(p){ return new THREE.Vector2(p[0],p[1]); });
  var corps=new THREE.Mesh(new THREE.LatheGeometry(prof,40),mat);
  var bec=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.07,0.6,12),mat); bec.position.set(0.5,0.48,0); bec.rotation.z=-1.0;
  var anse=new THREE.Mesh(new THREE.TorusGeometry(0.2,0.03,8,20,Math.PI*1.2),mat); anse.position.set(-0.42,0.42,0); anse.rotation.z=Math.PI*0.45;
  var bouton=new THREE.Mesh(new THREE.SphereGeometry(0.06,12,10),mat); bouton.position.y=1.04;
  g.add(corps,bec,anse,bouton);
  g.traverse(function(o){ if(o.isMesh) o.castShadow=true; });
  return g;
}
function t3lanterne(){
  var g=new THREE.Group(), mat=t3laiton();
  var prof=[[0,0],[0.18,0.02],[0.3,0.25],[0.32,0.5],[0.22,0.72],[0.12,0.8],[0.05,1.05],[0.02,1.3]].map(function(p){ return new THREE.Vector2(p[0],p[1]); });
  var cage=new THREE.Mesh(new THREE.LatheGeometry(prof,8),new THREE.MeshStandardMaterial({color:CAFE.laiton,metalness:.8,roughness:.35,wireframe:true}));
  var verre=new THREE.Mesh(new THREE.LatheGeometry(prof,8),new THREE.MeshStandardMaterial({color:'#FFB347',emissive:'#FF8A1C',emissiveIntensity:1.4,transparent:true,opacity:.55}));
  verre.scale.set(.96,.96,.96);
  var chaine=new THREE.Mesh(new THREE.CylinderGeometry(0.01,0.01,4,4),mat); chaine.position.y=3.3;
  var lum=new THREE.PointLight('#FFB65C',2.2,14,1.4); lum.position.y=0.45; lum.castShadow=false;
  g.add(verre,cage,chaine,lum); g.userData.lum=lum;
  return g;
}
function t3rendu(canvas,opts){
  var r=new THREE.WebGLRenderer({canvas:canvas,antialias:true,alpha:!!(opts&&opts.alpha),powerPreference:'low-power'});
  r.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
  r.outputColorSpace=THREE.SRGBColorSpace;
  r.toneMapping=THREE.ACESFilmicToneMapping; r.toneMappingExposure=1.05;
  if(opts&&opts.ombres){ r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap; }
  return r;
}
/* une boucle d'animation qui s'arrête quand la scène quitte l'écran */
function t3boucle(sc){
  var dernier=performance.now();
  function f(t){
    if(sc.fini) return;
    if(!document.body.contains(sc.canvas)){ t3detruire(sc); return; }
    var dt=Math.min(0.05,(t-dernier)/1000); dernier=t;
    if(!document.hidden){ sc.maj(dt,t/1000); sc.r.render(sc.scene,sc.cam); }
    requestAnimationFrame(f);
  }
  requestAnimationFrame(f);
}
function t3detruire(sc){
  if(!sc||sc.fini) return; sc.fini=true;
  try{ sc.r.dispose(); sc.r.forceContextLoss(); }catch(e){}
}
function t3taille(sc,w,h){
  if(sc.w===w&&sc.h===h) return; sc.w=w; sc.h=h;
  sc.r.setSize(w,h,false); sc.cam.aspect=w/h; sc.cam.updateProjectionMatrix();
}

/* ============================================================
   1. L'ACCUEIL : une table de café, le soir
   ============================================================ */
var T3_SPLASH=null;
function monterSplash3D(){
  var sp=document.getElementById('splash');
  if(!sp||sp.classList.contains('ap')||!t3pret()||sp.querySelector('canvas.sp3d')||(themeApp()==='neon'||themeApp()==='aube')) return;
  if(themeApp()==='casino') return monterSplashCasino(sp);
  var canvas=document.createElement('canvas'); canvas.className='sp3d';
  sp.insertBefore(canvas,sp.firstChild); sp.classList.add('sp-3d');
  var sc={canvas:canvas,r:t3rendu(canvas,{ombres:true}),scene:new THREE.Scene(),cam:new THREE.PerspectiveCamera(42,1,0.1,60)};
  var S=sc.scene; S.background=new THREE.Color('#1A0F09'); S.fog=new THREE.Fog('#1A0F09',9,22);
  /* le mur de zellige et l'arche */
  var mur=new THREE.Mesh(new THREE.PlaneGeometry(22,4.2),new THREE.MeshStandardMaterial({map:texZellige(5),roughness:.55,color:'#7A6450'}));
  texZellige(5).repeat.set(7,1.35); mur.position.set(0,1.6,-5); S.add(mur);
  var platre=new THREE.Mesh(new THREE.PlaneGeometry(22,10),new THREE.MeshStandardMaterial({color:'#7A4E32',roughness:.95}));
  platre.position.set(0,8.7,-5.01); S.add(platre);
  var frise=new THREE.Mesh(new THREE.BoxGeometry(22,0.18,0.1),t3laiton()); frise.position.set(0,3.72,-4.95); S.add(frise);
  /* la table en bois */
  var bois=texBois(); bois.repeat.set(2,1);
  var table=new THREE.Mesh(new THREE.BoxGeometry(12,0.22,10),new THREE.MeshStandardMaterial({map:bois,roughness:.6}));
  table.position.set(0,-0.11,2.4); table.receiveShadow=true; S.add(table);
  var tapis=new THREE.Mesh(new THREE.PlaneGeometry(4.6,2.4),new THREE.MeshStandardMaterial({map:texZellige(2),roughness:.7}));
  texZellige(2).repeat.set(3,1.5); tapis.rotation.x=-Math.PI/2; tapis.position.set(0,0.004,0.5); tapis.receiveShadow=true; S.add(tapis);
  var cadre=new THREE.Mesh(new THREE.PlaneGeometry(4.8,2.6),t3laiton()); cadre.rotation.x=-Math.PI/2; cadre.position.set(0,0.002,0.5); S.add(cadre);
  /* thé et lanterne */
  var theiere=t3theiere(); theiere.position.set(-2.9,0,-0.6); theiere.rotation.y=0.6; theiere.scale.setScalar(1.25); S.add(theiere);
  var v1=t3verreThe(); v1.position.set(2.7,0,0.2); S.add(v1);
  var v2=t3verreThe(); v2.position.set(3.25,0,-0.5); S.add(v2);
  var lant=t3lanterne(); lant.position.set(1.9,3.1,-1.4); S.add(lant);
  /* lumières chaudes */
  S.add(new THREE.HemisphereLight('#FFD9A8','#2A140A',0.65));
  var dir=new THREE.DirectionalLight('#FFE3B8',1.6); dir.position.set(-3,8,5); dir.castShadow=true;
  dir.shadow.mapSize.set(1024,1024); dir.shadow.camera.left=-6; dir.shadow.camera.right=6; dir.shadow.camera.top=6; dir.shadow.camera.bottom=-6;
  S.add(dir);
  /* la vapeur du thé */
  var vap=[];
  [v1,v2].forEach(function(v,k){ for(var i=0;i<6;i++){
    var s=new THREE.Sprite(new THREE.SpriteMaterial({map:texVapeur(),transparent:true,depthWrite:false}));
    s.userData={base:v.position.clone(),ph:i/6+k*0.37}; S.add(s); vap.push(s); } });
  /* les cartes qui tombent du ciel sur la table */
  var faces=[{r:'R',s:'♥',c:'r'},{r:'J',s:'',c:''},{r:'7',s:'♠',c:'n'},{r:'D',s:'♦',c:'r'},{r:'E',s:'',c:''},{r:'A',s:'♣',c:'n'},{r:'V',s:'♠',c:'n'},{r:'10',s:'♥',c:'r'}];
  var cartes=faces.map(function(f,i){
    var m=t3carte(f); S.add(m);
    m.userData={t:-i*1.1,duree:7.5,x:(t3hasard(i+3)-.5)*3.6,z:0.1+(t3hasard(i+8)-.5)*1.6,ry:(t3hasard(i+11)-.5)*1.4,spin:2+t3hasard(i)*3};
    return m;
  });
  sc.maj=function(dt,t){
    var w=canvas.clientWidth||innerWidth, h=canvas.clientHeight||innerHeight; t3taille(sc,w,h);
    var portrait=h>w;
    sc.cam.fov=portrait?52:40; sc.cam.updateProjectionMatrix();
    sc.cam.position.set(Math.sin(t*0.12)*0.5,portrait?5.0:3.0,portrait?8.8:7.2);
    sc.cam.lookAt(0,portrait?0.55:0.9,0);
    lant.userData.lum.intensity=2.0+Math.sin(t*7)*0.12+Math.sin(t*13.3)*0.08;
    lant.rotation.z=Math.sin(t*0.8)*0.04;
    vap.forEach(function(s){ var p=(t*0.25+s.userData.ph)%1;
      s.position.set(s.userData.base.x+Math.sin(p*6+s.userData.ph*9)*0.08,0.6+p*1.3,s.userData.base.z);
      s.scale.setScalar(0.25+p*0.6); s.material.opacity=(1-p)*0.7; });
    cartes.forEach(function(m){
      var u=m.userData; u.t+=t3ralenti()?dt*0.3:dt;
      var p=((u.t%u.duree)+u.duree)%u.duree;
      if(u.t<0){ m.visible=false; return; } m.visible=true;
      var chute=Math.min(1,p/1.6), e=1-Math.pow(1-chute,3);
      m.position.set(u.x*e+(1-e)*u.x*0.4,4.6*(1-e)+0.03+(p>1.6?0:0),u.z);
      m.rotation.set(-Math.PI/2+(1-e)*u.spin,0,u.ry+(1-e)*u.spin*0.6);
      var fondu=p>u.duree-0.8?(u.duree-p)/0.8:1;
      m.material[4].opacity=m.material[5].opacity=fondu; m.material[4].transparent=m.material[5].transparent=fondu<1;
      if(p<0.05){ u.x=(Math.random()-.5)*3.6; u.z=0.1+(Math.random()-.5)*1.6; u.ry=(Math.random()-.5)*1.4; }
    });
  };
  T3_SPLASH=sc; t3boucle(sc);
}

/* ============================================================
   2. LA ROUE DU FOLKLORE en 3D (elle suit la roue SVG cachée)
   ============================================================ */
function monterSplashCasino(sp){
  var canvas=document.createElement('canvas'); canvas.className='sp3d';
  sp.insertBefore(canvas,sp.firstChild); sp.classList.add('sp-3d');
  var sc={canvas:canvas,r:t3rendu(canvas,{ombres:true}),scene:new THREE.Scene(),cam:new THREE.PerspectiveCamera(42,1,0.1,60)};
  var S=sc.scene; S.background=new THREE.Color('#06140D'); S.fog=new THREE.Fog('#06140D',9,22);
  var dm=texDamas(); dm.repeat.set(9,4);
  var mur=new THREE.Mesh(new THREE.PlaneGeometry(22,12),new THREE.MeshStandardMaterial({map:dm,roughness:.8,color:'#8FA894'}));
  mur.position.set(0,4,-5); S.add(mur);
  var lambris=new THREE.Mesh(new THREE.BoxGeometry(22,1.4,0.2),new THREE.MeshStandardMaterial({map:texBois(),color:'#6B2A1A',roughness:.5}));
  lambris.position.set(0,0.6,-4.9); S.add(lambris);
  var filet=new THREE.Mesh(new THREE.BoxGeometry(22,0.08,0.24),t3laiton()); filet.position.set(0,1.32,-4.88); S.add(filet);
  var f=texFeutre(); f.repeat.set(3,3);
  var table=new THREE.Mesh(new THREE.BoxGeometry(12,0.22,10),new THREE.MeshStandardMaterial({map:f,roughness:.95}));
  table.position.set(0,-0.11,2.4); table.receiveShadow=true; S.add(table);
  var rebord=new THREE.Mesh(new THREE.BoxGeometry(12.4,0.3,0.5),new THREE.MeshStandardMaterial({map:texBois(),color:'#7A2E1C',roughness:.35}));
  rebord.position.set(0,0.0,-2.6); rebord.castShadow=true; S.add(rebord);
  var anneau=new THREE.Mesh(new THREE.RingGeometry(1.7,1.76,64),t3laiton()); anneau.rotation.x=-Math.PI/2; anneau.position.set(0,0.004,0.5); anneau.scale.set(1.5,1,1); S.add(anneau);
  [['#B3202A',8,-2.8,-0.5],['#151515',6,-2.3,-0.9],['#D4AF37',5,2.7,-0.4],['#1F5BA8',7,3.2,-0.9],['#F6EEDC',4,2.4,0.3]].forEach(function(j){
    var p=t3jetons(j[0],j[1]); p.position.set(j[2],0,j[3]); S.add(p); });
  var lampe=t3lampe(); lampe.position.set(-2.9,0,-1.7); lampe.rotation.y=0.5; lampe.scale.setScalar(1.3); S.add(lampe);
  S.add(new THREE.HemisphereLight('#FFF1D0','#04110A',0.6));
  var spot=new THREE.SpotLight('#FFF0CC',3.2,22,0.6,0.5,1.2); spot.position.set(0,8,3); spot.target.position.set(0,0,0.5); spot.castShadow=true;
  spot.shadow.mapSize.set(1024,1024); S.add(spot,spot.target);
  var faces=[{r:'A',s:'♠',c:'n'},{r:'R',s:'♥',c:'r'},{r:'D',s:'♠',c:'n'},{r:'J',s:'',c:''},{r:'V',s:'♦',c:'r'},{r:'E',s:'',c:''},{r:'10',s:'♣',c:'n'},{r:'7',s:'♥',c:'r'}];
  var cartes=faces.map(function(fc,i){ var m=t3carte(fc); S.add(m);
    m.userData={t:-i*1.1,duree:7.5,x:(t3hasard(i+3)-.5)*3.6,z:0.1+(t3hasard(i+8)-.5)*1.6,ry:(t3hasard(i+11)-.5)*1.4,spin:2+t3hasard(i)*3}; return m; });
  sc.maj=function(dt,t){
    var w=canvas.clientWidth||innerWidth, h=canvas.clientHeight||innerHeight; t3taille(sc,w,h);
    var portrait=h>w; sc.cam.fov=portrait?52:40; sc.cam.updateProjectionMatrix();
    sc.cam.position.set(Math.sin(t*0.12)*0.5,portrait?5.0:3.0,portrait?8.8:7.2); sc.cam.lookAt(0,portrait?0.55:0.9,0);
    lampe.userData.lum.intensity=2.1+Math.sin(t*5)*0.05;
    animerCartesSplash(cartes,dt);
  };
  T3_SPLASH=sc; t3boucle(sc);
}
function animerCartesSplash(cartes,dt){
  cartes.forEach(function(m){
    var u=m.userData; u.t+=t3ralenti()?dt*0.3:dt;
    var p=((u.t%u.duree)+u.duree)%u.duree;
    if(u.t<0){ m.visible=false; return; } m.visible=true;
    var chute=Math.min(1,p/1.6), e=1-Math.pow(1-chute,3);
    m.position.set(u.x*e+(1-e)*u.x*0.4,4.6*(1-e)+0.03,u.z);
    m.rotation.set(-Math.PI/2+(1-e)*u.spin,0,u.ry+(1-e)*u.spin*0.6);
    var fondu=p>u.duree-0.8?(u.duree-p)/0.8:1;
    m.material[4].opacity=m.material[5].opacity=fondu; m.material[4].transparent=m.material[5].transparent=fondu<1;
    if(p<0.05){ u.x=(Math.random()-.5)*3.6; u.z=0.1+(Math.random()-.5)*1.6; u.ry=(Math.random()-.5)*1.4; }
  });
}
var T3_ROUE=null;
function monterRoue3D(){
  var boite=document.getElementById('roueboite'), svg=document.getElementById('roue');
  if(!boite||!svg||!t3pret()) return;
  if(n3JeuxPrets()&&!mn3Ouvert()){ try{ n3MonterRoue(boite,svg); return; }catch(e){ if(window.console) console.warn('roue 3D',e); N3.jeuxOk=false; } }
  if(themeApp()==='neon') return;
  if(T3_ROUE&&!T3_ROUE.fini&&boite.contains(T3_ROUE.canvas)) { T3_ROUE.svg=svg; return; }
  if(T3_ROUE&&!T3_ROUE.fini&&T3_ROUE.canvas){ boite.appendChild(T3_ROUE.canvas); T3_ROUE.svg=svg; majTexRoue(T3_ROUE,svg); return; }
  var canvas=document.createElement('canvas'); canvas.className='roue3d';
  boite.appendChild(canvas); boite.classList.add('roue-3d');
  var sc={canvas:canvas,r:t3rendu(canvas,{alpha:true}),scene:new THREE.Scene(),cam:new THREE.PerspectiveCamera(35,1,0.1,30),svg:svg};
  var S=sc.scene;
  var disque=new THREE.Mesh(new THREE.CylinderGeometry(1,1,0.08,96),[
    new THREE.MeshStandardMaterial({color:CAFE.laiton,metalness:.85,roughness:.3}),
    new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.5}),
    new THREE.MeshStandardMaterial({color:CAFE.bois})]);
  disque.rotation.x=Math.PI/2;
  var pivot=new THREE.Group(); pivot.add(disque); S.add(pivot);
  var jante=new THREE.Mesh(new THREE.TorusGeometry(1.04,0.06,16,96),themeApp()==='casino'?new THREE.MeshStandardMaterial({map:texBois(),color:'#7A2E1C',roughness:.35}):t3laiton()); S.add(jante);
  var ampoules=[];
  for(var k=0;k<24;k++){ var a=k/24*Math.PI*2;
    var b=new THREE.Mesh(new THREE.SphereGeometry(0.035,10,8),new THREE.MeshStandardMaterial({color:'#FFF2D0',emissive:t3p().ampoule,emissiveIntensity:1}));
    b.position.set(Math.cos(a)*1.13,Math.sin(a)*1.13,0.03); S.add(b); ampoules.push(b); }
  var fleche=new THREE.Mesh(new THREE.ConeGeometry(0.09,0.26,4),new THREE.MeshStandardMaterial({color:CAFE.terracotta,metalness:.3,roughness:.4}));
  fleche.visible=false;
  var moyeu=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.14,0.14,24),t3laiton()); moyeu.rotation.x=Math.PI/2; moyeu.position.z=0.06; S.add(moyeu);
  S.add(new THREE.HemisphereLight('#FFE3B8','#2A140A',0.9));
  var dl=new THREE.DirectionalLight('#FFF1D8',1.4); dl.position.set(-2,3,4); S.add(dl);
  var pl=new THREE.PointLight('#FFB65C',1.2,8); pl.position.set(1.5,1.5,2); S.add(pl);
  sc.disque=disque; sc.pivot=pivot;
  majTexRoue(sc,svg);
  sc.maj=function(dt,t){
    var w=canvas.clientWidth||300, h=canvas.clientHeight||300; t3taille(sc,w,h);
    sc.cam.position.set(0,-0.42,3.95); sc.cam.lookAt(0,0.06,0);
    var ang=0;
    try{ var m=getComputedStyle(sc.svg).transform; if(m&&m!=='none'){ var v=m.match(/matrix\(([^)]+)\)/)[1].split(',').map(Number); ang=Math.atan2(v[1],v[0]); } }catch(e){}
    pivot.rotation.z=-ang;
    var vite=document.getElementById('roueboite'); var lance=vite&&/elance/.test(vite.className);
    ampoules.forEach(function(b,i){ b.material.emissiveIntensity=0.4+((Math.floor(t*(lance?14:3))+i)%3===0?1.4:0.2); });
  };
  T3_ROUE=sc; t3boucle(sc);
}
function majTexRoue(sc,svg){
  try{
    var clone=svg.cloneNode(true); clone.removeAttribute('style'); clone.setAttribute('width','512'); clone.setAttribute('height','512');
    clone.setAttribute('xmlns','http://www.w3.org/2000/svg');
    var P=t3p(), pal=P.roue, k=0, chemins=clone.querySelectorAll('path');
    chemins.forEach(function(pth){ pth.setAttribute('fill',(P.vertRoue&&k===0)?P.vertRoue:pal[k%pal.length]); k++; });
    clone.querySelectorAll('circle').forEach(function(c){ c.setAttribute('fill',P.fond); c.setAttribute('stroke',P.rim); });
    var txt=new XMLSerializer().serializeToString(clone);
    var img=new Image();
    img.onload=function(){
      var c=document.createElement('canvas'); c.width=c.height=512; var x=c.getContext('2d');
      x.fillStyle=CAFE.creme; x.fillRect(0,0,512,512); x.drawImage(img,0,0,512,512);
      var t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace;
      /* le dessus du cylindre est vu de face après rotation : on aligne le 0° du SVG (en haut) */
      t.center.set(.5,.5); t.rotation=0;
      sc.disque.material[1].map=t; sc.disque.material[1].needsUpdate=true;
      sc.cle=svg.innerHTML.length;
    };
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(txt);
  }catch(e){}
}

/* ---------------- branchement général ---------------- */
function apresRender3D(){
  if(!t3pret()) return;
  document.body.classList.toggle('n3-on',n3JeuxPrets());
  var tbo=!!document.getElementById('tb3d'); /* mode table ouvert : la toile est à lui */
  if(document.getElementById('roueboite')&&!(tbo&&n3Pret())) monterRoue3D();
  if(n3JeuxPrets()&&!tbo&&!mn3Ouvert()&&!document.querySelector('.mach3d')){ try{ n3HabillerMachines(); }catch(e){ if(window.console) console.warn('machine 3D',e); N3.jeuxOk=false; document.body.classList.remove('n3-on'); [].forEach.call(document.querySelectorAll('.mach3d'),function(b){ b.parentNode.removeChild(b); }); [].forEach.call(document.querySelectorAll('.n3-trio'),function(b){ b.classList.remove('n3-trio'); }); } }
  if(document.getElementById('fruitvue')) monterFruit3D();
  if(document.getElementById('tb3d')) monterTB3();
}
function policesCafe(){
  if(document.getElementById('polices-cafe')) return;
  var l=document.createElement('link'); l.id='polices-cafe'; l.rel='stylesheet';
  l.href='https://fonts.googleapis.com/css2?family=El+Messiri:wght@500;700&family=Lalezar&family=Cinzel:wght@600;800&family=Lilita+One&family=Nunito:wght@700;800;900&family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,600..800&family=Atkinson+Hyperlegible:wght@400;700&display=swap';
  document.head.appendChild(l);
}
function demarrer3D(){
  policesCafe();
  if(n3Voulu()&&webglOk()) setTimeout(n3Charger,60);
  charger3D().then(function(ok){
    document.body.classList.toggle('t3-ok',!!ok);
    if(!ok) return;
    monterSplash3D(); apresRender3D();
    /* le menu 3D se construit pendant que l'écran d'accueil s'affiche */
    /* la nouvelle 3D arrive en parallèle : on l'attend un peu, sinon l'ancienne prend la place */
    if(!window.__tb3Manuel) setTimeout(function(){ var fait=false; function va(){ if(fait) return; fait=true; if(document.getElementById('splash')&&!EL.ouvert) mn3Preparer(); } if(n3Voulu()&&mn3Voulu()){ n3Charger().then(va); setTimeout(va,9000); } else va(); },700);
    if(EL&&EL.ouvert) renderEL();
    /* quand la police du jeu arrive, on redessine les cartes avec elle */
    try{ document.fonts.load('80px "Lilita One"').then(function(){
      Object.keys(T3.tex).forEach(function(k){ if(/^(F3|D3)/.test(k)){ T3.tex[k].dispose(); delete T3.tex[k]; } });
      if(T3_TABLE&&!T3_TABLE.fini){ Object.keys(T3_TABLE.cartes).forEach(function(u){ T3_TABLE.cartes[u].userData.fk=null; });
        T3_TABLE.pile.material[2].map=texDos2(); T3_TABLE.pile.material[2].needsUpdate=true; if(EL.ouvert) placerTable3D(); }
    }); }catch(e){}
  });
}

/* changer de thème sans recharger l'app */
function changerTheme(cle){
  try{ localStorage.setItem('coq:theme',cle); }catch(e){}
  document.body.setAttribute('data-theme',cle);
  /* l'accueil */
  if(T3_SPLASH){ if(T3_SPLASH.canvas.parentNode) T3_SPLASH.canvas.parentNode.removeChild(T3_SPLASH.canvas); t3detruire(T3_SPLASH); T3_SPLASH=null; }
  var sp=document.getElementById('splash'); if(sp) sp.classList.remove('sp-3d');
  try{ mn3Liberer(); }catch(e){}
  /* la roue */
  if(T3_ROUE){ if(T3_ROUE.canvas.parentNode) T3_ROUE.canvas.parentNode.removeChild(T3_ROUE.canvas); t3detruire(T3_ROUE); T3_ROUE=null; }
  var rb=document.getElementById('roueboite'); if(rb) rb.classList.remove('roue-3d');
  if(t3pret()){ monterSplash3D(); apresRender3D(); }
  if(typeof EL!=='undefined'&&EL.ouvert) renderEL();
}
function reglagesThemeHTML(){
  var t=themeApp();
  return '<div style="margin:16px 0 8px"><b>Thème de l’app</b><br>'
    +'<span style="font-size:12.5px;color:var(--dim2)">Change les couleurs de l’app, la roue et la table du jeu en ligne.</span></div>'
    +'<div class="th-l">'+THEMES_APP.map(function(x){
      return '<button class="th'+(x.cle===t?' on':'')+'" data-theme-choix="'+x.cle+'"><i class="'+x.cle+'"></i><span><b>'+esc(x.nom)+'</b><small>'+esc(x.txt)+'</small></span></button>';
    }).join('')+'</div>';
}
