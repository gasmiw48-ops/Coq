/* ============================================================
   MENU 3D : LE COQ QUI DEVIENT FOU (idée de Wass)
   Trop de rotations à la suite : il devient fou et explose en plumes
   (ni feu ni flammes). Un œuf tombe du ciel, éclot, et un autre coq
   en sort, d'une autre couleur.
   ============================================================ */
var OE_SEUIL=8; /* rotations à la suite avant l'explosion */
/* roux (corps), collerette, collerette foncée, poitrail, bleu, vert */
var OE_ROBES=[['#B8481C','#F0A02E','#D9771F','#143F3B','#1E6F86','#1F8F77'],['#F2EADB','#FFFFFF','#E6D8BE','#CDBFA6','#B9C4D6','#DDE4EE'],['#2A2A38','#4B3F72','#33304E','#15151F','#2E5FA8','#1F8F77'],['#E8A81E','#FFE08A','#F2C04A','#8A4B12','#C8641E','#E0842A'],['#7C3FA8','#F58AC0','#D75C9E','#3B1E5E','#3E7BE0','#4FC3D9']];
function oeProfil(n,a,b){ var l=[]; for(var i=0;i<=n;i++){ var t=a+(b-a)*i/n; l.push(new THREE.Vector2(Math.max(0,Math.sin(t)*.155*(1-.13*Math.cos(t))),-Math.cos(t)*.2+.2)); } return l; }
/* une demi-coquille au bord en dents de scie */
function oeCoque(haut){ var m=1.72, g=new THREE.LatheGeometry(haut?oeProfil(12,m,Math.PI):oeProfil(12,0,m),32), p=g.attributes.position, y0=-Math.cos(m)*.2+.2; for(var i=0;i<p.count;i++) if(Math.abs(p.getY(i)-y0)<.002) p.setY(i,y0+oeDent(Math.atan2(p.getX(i),p.getZ(i)))); g.computeVertexNormals(); return g; }
function oeDent(a){ var k=((a/(Math.PI*2)*8)%1+1)%1; return (k<.5?k*4-1:3-k*4)*.022; }
function oeCreer(sc){
  var O=sc.oe={n:0,calme:0,plumes:[],etat:null,t:0,robe:0};
  O.mat=new THREE.MeshStandardMaterial({color:'#FFF1DA',roughness:.42,metalness:.02,emissive:'#FFD9A0',emissiveIntensity:.1,envMapIntensity:.8,side:THREE.DoubleSide});
  /* les plumes */
  var s=new THREE.Shape(); s.moveTo(0,-.5); s.bezierCurveTo(.2,-.25,.21,.2,0,.5); s.bezierCurveTo(-.21,.2,-.2,-.25,0,-.5); var g=new THREE.ShapeGeometry(s,7), p=g.attributes.position; for(var i=0;i<p.count;i++) p.setZ(i,.16*p.getY(i)*p.getY(i)*2-Math.abs(p.getX(i))*.35); g.computeVertexNormals();
  O.max=sc.qual>1?130:70; O.im=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({color:'#fff',roughness:.75,side:THREE.DoubleSide,envMapIntensity:.7}),O.max); O.im.count=0; O.im.frustumCulled=false; O.im.setColorAt(0,new THREE.Color('#fff')); sc.monde.add(O.im);
  /* le gros œuf qui éclot : deux coquilles et une fissure */
  O.gros=new THREE.Group(); O.bas=new THREE.Mesh(oeCoque(false),O.mat); O.haut=new THREE.Mesh(oeCoque(true),O.mat); O.bas.castShadow=O.haut.castShadow=true;
  var l=[], y0=-Math.cos(1.72)*.2+.2, r=Math.sin(1.72)*.155*(1-.13*Math.cos(1.72))+.002; for(i=0;i<32;i++){ var a=i/32*Math.PI*2; l.push(new THREE.Vector3(Math.sin(a)*r,y0+oeDent(a),Math.cos(a)*r)); }
  O.fis=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l,true,'catmullrom',.05),160,.0045,5,true),new THREE.MeshBasicMaterial({color:'#3A2412'})); O.nFis=O.fis.geometry.index.count; O.gros.add(O.bas); O.gros.add(O.haut); O.gros.add(O.fis); O.gros.visible=false; sc.monde.add(O.gros);
  /* les yeux fous */
  O.yeux=[1,-1].map(function(c){ var y=new THREE.Group(), b=new THREE.Mesh(new THREE.SphereGeometry(.064,20,14),new THREE.MeshStandardMaterial({color:'#fff',roughness:.25})), n=new THREE.Mesh(new THREE.SphereGeometry(.024,12,10),new THREE.MeshBasicMaterial({color:'#0B0B10'})); y.add(b); y.add(n); y.n=n; if(sc.coq.neuf){ y.position.set(.083,.134,c*.063); y.scale.setScalar(.78); } else y.position.set(.085,.06,c*.068); y.visible=false; y.ech=y.scale.x; sc.coq.tete.add(y); return y; });
  /* les matières du coq, pour changer sa robe */
  O.mats=OE_ROBES[0].map(function(h){ var k=new THREE.Color(h).getHex(), l=[]; sc.coq.traverse(function(o){ if(o.isMesh&&o.material.color&&o.material.color.getHex()===k&&l.indexOf(o.material)<0) l.push(o.material); }); return l; });
}
function oeRobe(sc,k){ sc.oe.robe=k; if(sc.coq.neuf){ n3Robe(sc.coq,k); return; } sc.oe.mats.forEach(function(l,i){ l.forEach(function(m){ m.color.set(OE_ROBES[k][i]); }); }); }
function oeSommet(sc,c){ var p=c.G.position; return sc.oeV=(sc.oeV||new THREE.Vector3()).set(p.x+c.J.position.x,p.y+tb3Sommet(c),p.z); }
/* tout remettre au calme : on ouvre une page, ou on rouvre le menu */
function oeCalmer(sc,vider){
  var O=sc.oe; if(!O) return; if(O.etat){ O.etat=null; sc.coqPose=true; sc.coqE.chant=0; if(!sc.coq.visible) sc.coqE.id=null; }
  O.n=0; O.gros.visible=false; O.yeux.forEach(function(y){ y.visible=false; }); sc.coq.scale.setScalar(MN3_CQ); sc.coq.rotation.x=sc.coq.rotation.z=0;
  if(vider){ O.plumes=[]; O.im.count=0; }
}
function oeTourne(sc){ var O=sc.oe; if(!O||sc.lent||O.etat||!sc.coqPose) return; O.n++; O.calme=0; if(O.n>=4) oePlumes(sc,sc.coq.position,O.n-2,.35); if(O.n>=OE_SEUIL) oeFou(sc); }
function oeFou(sc){ var O=sc.oe; O.etat='fou'; O.t=0; O.de=sc.coq.position.clone(); O.caq=0; sc.coqPose=false; sc.coqE.chant=0; sc.coqE.t=1; sc.coqE.id=MN3_MODES[sc.av].k; O.yeux.forEach(function(y){ y.visible=true; }); }
function oePlumes(sc,p,n,f){
  var O=sc.oe, R=OE_ROBES[O.robe]; for(var i=0;i<n;i++){ if(O.plumes.length>=O.max) O.plumes.shift(); var a=Math.random()*6.283, u=Math.random()*2-1, k=Math.sqrt(1-u*u), v=tb3Alea(3,11)*f;
    O.plumes.push({p:new THREE.Vector3(p.x+Math.cos(a)*k*.2,p.y+.55+u*.2,p.z+Math.sin(a)*k*.2),v:new THREE.Vector3(Math.cos(a)*k*v,u*v*.75+2.4*f,Math.sin(a)*k*v*.8+f),r:new THREE.Euler(a,u*3,a*2),w:tb3Alea(-9,9),ph:a,s:tb3Alea(.26,.56),c:new THREE.Color(R[Math.floor(Math.random()*6)]).lerp(new THREE.Color('#fff'),Math.random()*.25),t:0,l:tb3Alea(4.5,7.5)}); }
}
function oePas(sc,dt,T){
  var O=sc.oe; if(!O||sc.lent) return; var q=sc.coq, E=sc.coqE, c, h, i;
  O.calme+=dt; if(!O.etat&&O.calme>.9) O.n=Math.max(0,O.n-dt*1.6);
  /* étourdi : la tête tourne, de plus en plus */
  var e=O.etat?0:Math.max(0,Math.min(1,(O.n-3)/(OE_SEUIL-3))); if(e>0){ q.tete.rotation.y+=Math.sin(T*13)*.7*e; q.rotation.z=Math.sin(T*11)*.13*e; } else if(!O.etat) q.rotation.z=0;
  O.yeux.forEach(function(y,k){ if(!O.etat) y.visible=O.n>5; var a=T*(k?-15:11); y.n.position.set(.052,Math.sin(a)*.026,Math.cos(a)*.026); });
  if(O.etat) oeScene(sc,dt,T);
  /* les plumes : un grand souffle, puis elles descendent en se balançant */
  if(O.plumes.length||O.im.count){ var M=sc.m4,Q=sc.q,U=sc.un,n=0; O.plumes=O.plumes.filter(function(p){ p.t+=dt; var fr=Math.exp(-dt*2.6); p.v.x*=fr; p.v.z*=fr; p.v.y=p.v.y*fr-1.75*dt; var b=Math.min(1,p.t*.8); p.p.x+=(p.v.x+Math.cos(p.t*2.3+p.ph)*.75*b)*dt; p.p.y+=p.v.y*dt; p.p.z+=p.v.z*dt; p.w*=Math.exp(-dt*1.1); p.r.x+=p.w*dt; p.r.y+=p.w*.6*dt; p.r.z=Math.sin(p.t*2.3+p.ph)*.8; if(p.p.y<.03&&p.t<p.l){ p.p.y=.03; p.v.y=0; } return p.t<p.l; });
    O.plumes.forEach(function(p){ var k=p.s*Math.min(1,(p.l-p.t)/.8); O.im.setColorAt(n,p.c); O.im.setMatrixAt(n++,M.compose(p.p,Q.setFromEuler(p.r),U.set(k,k,k))); }); O.im.count=n; O.im.instanceMatrix.needsUpdate=true; if(O.im.instanceColor) O.im.instanceColor.needsUpdate=true; U.set(1,1,1); }
}
/* fou, boum, l'œuf qui tombe, l'éclosion */
function oeScene(sc,dt,T){
  var O=sc.oe, q=sc.coq, c=sc.cols[MN3_MODES[sc.av].k], h=oeSommet(sc,c), t=O.t+=dt, k; sc.actif=sc.temps+3;
  if(O.etat==='fou'){
    var fin=2.3, A=sc.debout?1.15:2.7, u=Math.min(1,t/.35), g=t>fin?Math.min(1,(t-fin)/.75):0, a=t*(5.5+t*1.3), am=(1-tb3Doux(g*2));
    k=sc.oeW||(sc.oeW=new THREE.Vector3()); k.set(h.x+Math.sin(a)*A*am,h.y+(sc.debout?.45:-1)+Math.sin(a*2.3)*(sc.debout?.4:.28)*am,h.z+(sc.debout?.7:2)+Math.cos(a*1.4)*.5*am); q.position.lerpVectors(O.de,k,tb3Doux(u));
    if(g>0){ q.position.x+=Math.sin(T*71)*.06*g; q.position.y+=Math.sin(T*83)*.05*g; }
    q.rotation.set(Math.sin(a*1.7)*.35*am,-1.05+(Math.cos(a)>0?0:-1.1)*am,Math.sin(a*2.1)*.5*am); q.scale.setScalar(MN3_CQ*(1+g*g*.55+Math.sin(T*24)*.03)); q.corps.scale.set(1,1+g*.25,1+g*.55);
    var b=Math.sin(T*42); q.ailes[0].rotation.x=-1.2-b*.9; q.ailes[1].rotation.x=1.2+b*.9; q.bec.rotation.z=-.45-.3*Math.sin(T*31); q.cou.rotation.z=Math.sin(T*19)*.3*am; q.tete.rotation.y=0;
    O.yeux.forEach(function(y){ y.scale.setScalar((1.15+g*.7)*y.ech); });
    if(Math.random()<dt*16) oePlumes(sc,q.position,1,.3);
    if(t>O.caq){ O.caq=t+Math.max(.09,.3-t*.09); mn3Son(g>0?'gonfle':'caquete',t); }
    if(g>=1){ oePlumes(sc,q.position,O.max,1); O.boum=q.position.clone(); q.visible=false; q.corps.scale.set(1,1,1); q.rotation.set(0,0,0); q.scale.setScalar(MN3_CQ); O.yeux.forEach(function(y){ y.visible=false; y.scale.setScalar(y.ech); }); sc.coqE.id=null; tb3Impact(sc,h.x,h.z,2.2); mn3Son('pouf'); vibrer([30,40,70]); O.etat='oeuf'; O.t=0; O.pas=0; O.sif=0; O.col=c.id; O.haut.position.set(0,0,0); O.haut.rotation.set(0,0,0); O.haut.visible=O.bas.visible=O.fis.visible=true; O.fis.geometry.setDrawRange(0,0); }
    return;
  }
  c=sc.cols[O.col]; h=oeSommet(sc,c); var G=O.gros, S=2.7;
  if(O.etat==='oeuf'){
    var d=t-1.1; G.visible=t>.3; if(t<=.3) return; if(!O.sif){ O.sif=1; mn3Son('siffle'); }
    /* il tombe du ciel, rebondit, puis remue trois fois : chaque fois la fissure avance */
    var u=(d+.8)/1.35, y=d<.55?10.5*(1-u*u):d<.95?Math.sin((d-.55)/.4*Math.PI)*.5:0, ec=d<.55?1.07:d<.7?1-Math.sin((d-.55)/.15*Math.PI)*.2:1; G.scale.set(S/Math.sqrt(ec),S*ec,S/Math.sqrt(ec)); G.position.set(h.x,h.y+y-.03,h.z);
    if(O.pas===0&&d>=.55){ O.pas=1; c.choc=.12; mn3Son('pose'); oePlumes(sc,G.position,6,.3); tb3Impact(sc,h.x,h.z,1.4); }
    var r=0; [1.25,1.85,2.4].forEach(function(s,i){ var w=d-s; if(w>0&&w<.42) r=Math.sin(w*42)*.16*(1+i*.5)*(1-w/.42); if(w>0&&O.pas===i+1){ O.pas=i+2; O.fis.geometry.setDrawRange(0,Math.floor(O.nFis*(i+1)/3/30)*30); mn3Son('crac'); } });
    G.rotation.set(0,-.45+(d<.55?(d-.55)*5:0),r+(d<.55?(d-.55)*.5:0));
    if(d>2.95){ O.etat='eclot'; O.t=0; O.v=new THREE.Vector3(.35,1.5,.25); O.fis.visible=false; oeRobe(sc,(O.robe+1)%OE_ROBES.length); oePlumes(sc,G.position,8,.35); q.visible=true; sc.coqE.id=O.col; sc.coqE.t=1; sc.coqE.peur=0; q.scale.setScalar(.2); mn3Son('eclot'); O.pas=0; }
    return;
  }
  /* éclot : la coquille saute, un autre coq grandit d'un coup et chante */
  G.position.set(h.x,h.y-.03,h.z); G.rotation.z=0; O.v.y-=4.6*dt; O.haut.position.addScaledVector(O.v,dt); O.haut.rotation.x+=dt*5; O.haut.rotation.z-=dt*6; k=Math.max(0,1-Math.max(0,t-.45)/.35); O.bas.visible=k>0; O.bas.scale.setScalar(Math.max(.01,k)); if(O.haut.position.y<-2.4) O.haut.visible=false;
  var x=Math.min(1,t/.95), el=1-Math.pow(2,-9*x)*Math.cos(x*10.5); q.scale.setScalar(Math.max(.2,MN3_CQ*(.3+.7*el))); q.position.y+=.25*(1-x); q.ailes[0].rotation.x=-Math.sin(T*26)*.8*(1-x); q.ailes[1].rotation.x=Math.sin(T*26)*.8*(1-x);
  if(t>.9&&!O.pas){ O.pas=1; sc.coqE.chant=.01; mn3Son('chante'); }
  if(t>2.9){ O.etat=null; O.n=0; G.visible=false; O.bas.scale.setScalar(1); q.scale.setScalar(MN3_CQ); sc.coqE.chant=0; sc.coqPose=true; }
}
