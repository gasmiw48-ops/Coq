/* ============================================================
   LA TABLE DU JEU EN LIGNE — version « jeu vidéo »
   Cartes modernes brillantes, mains debout en éventail, sol brillant
   avec reflets, halo central, flèches du sens du jeu, avatars des joueurs.
   ============================================================ */
var T3_TABLE=null;
var T3T={
  cafe:{a:'#FFC15E',b:'#D9572F',c:'#3D1206',sol:'#2A0D04',accent:'#FFD27A',dos:['#B2452A','#8E2A1A'],embleme:'#2B4BA6',fond:'#1A0D06'},
  casino:{a:'#4FE39A',b:'#10794A',c:'#031C10',sol:'#02160C',accent:'#F6DC8C',dos:['#B3203A','#7E1020'],embleme:'#D4AF37',fond:'#04140C'},
  neon:{a:'#FF7AD9',b:'#7A1FB8',c:'#10042A',sol:'#0A0320',accent:'#3BF3FF',dos:['#8A2BE2','#4B1A8C'],embleme:'#FF3BD1',fond:'#0B0420'}};
function t3t(){ return T3T[themeApp()]||T3T.cafe; }
var C2W=320, C2H=464, POLICE_JEU='"Lilita One","Arial Black",Impact,sans-serif';

/* ---------- les cartes, dessin moderne ---------- */
function bordBlanc(x,w,h){
  x.clearRect(0,0,w,h);
  x.fillStyle='#FFFFFF'; arrondi(x,0,0,w,h,34); x.fill();
}
function brillance(x,w,h){
  var g=x.createLinearGradient(0,0,w*0.6,h*0.7);
  g.addColorStop(0,'rgba(255,255,255,.35)'); g.addColorStop(.45,'rgba(255,255,255,.06)'); g.addColorStop(.5,'rgba(255,255,255,0)');
  x.save(); arrondi(x,16,16,w-32,h-32,24); x.clip(); x.fillStyle=g; x.fillRect(0,0,w,h); x.restore();
}
function texteContour(x,t,X,Y,taille,coul,contour,ep){
  x.font=taille+'px '+POLICE_JEU; x.textAlign='center'; x.textBaseline='middle';
  x.lineJoin='round'; x.lineWidth=ep||taille*0.16; x.strokeStyle=contour; x.strokeText(t,X,Y);
  x.fillStyle=coul; x.fillText(t,X,Y);
}
/* ---------- cartes classiques ---------- */
var PIPS={1:[[.5,.5]],2:[[.5,.2],[.5,.8]],3:[[.5,.2],[.5,.5],[.5,.8]],4:[[.3,.2],[.7,.2],[.3,.8],[.7,.8]],
  5:[[.3,.2],[.7,.2],[.5,.5],[.3,.8],[.7,.8]],6:[[.3,.2],[.7,.2],[.3,.5],[.7,.5],[.3,.8],[.7,.8]],
  7:[[.3,.2],[.7,.2],[.5,.35],[.3,.5],[.7,.5],[.3,.8],[.7,.8]],
  8:[[.3,.2],[.7,.2],[.5,.35],[.3,.5],[.7,.5],[.5,.65],[.3,.8],[.7,.8]],
  9:[[.3,.2],[.7,.2],[.3,.4],[.7,.4],[.5,.5],[.3,.6],[.7,.6],[.3,.8],[.7,.8]],
  10:[[.3,.2],[.7,.2],[.5,.3],[.3,.4],[.7,.4],[.3,.6],[.7,.6],[.5,.7],[.3,.8],[.7,.8]]};
function texFace2(c){
  var k='F3'+c.r+c.s+c.c;
  if(T3.tex[k]) return T3.tex[k];
  T3.tex[k]=t3toile(C2W,C2H,function(x,w,h){
    x.clearRect(0,0,w,h);
    x.fillStyle='#FFFFFF'; arrondi(x,0,0,w,h,26); x.fill();
    x.strokeStyle='#D8D8D8'; x.lineWidth=3; arrondi(x,2,2,w-4,h-4,24); x.stroke();
    var coul=c.c==='r'?'#C8102E':'#111111';
    x.textAlign='center'; x.textBaseline='middle';
    function coin(txt,sym,col){
      x.fillStyle=col; x.font='bold 50px Georgia,"Times New Roman",serif'; x.fillText(txt,36,44);
      if(sym){ x.font='38px serif'; x.fillText(sym,36,88); }
      x.save(); x.translate(w-36,h-44); x.rotate(Math.PI); x.font='bold 50px Georgia,"Times New Roman",serif'; x.fillText(txt,0,0);
      if(sym){ x.font='38px serif'; x.fillText(sym,0,-44); } x.restore();
    }
    if(c.r==='J'){
      coin('J','',' #7A1FA0'.trim());
      x.strokeStyle='#7A1FA0'; x.lineWidth=3; x.strokeRect(64,70,w-128,h-140);
      x.font='120px serif'; x.fillText('\u{1F0CF}',w/2,h/2-20);
      x.fillStyle='#7A1FA0'; x.font='bold 40px Georgia,serif'; x.fillText('JOKER',w/2,h/2+90);
      x.font='bold 22px Georgia,serif'; x.fillText('14 points',w/2,h/2+126);
      return;
    }
    if(c.r==='E'){
      coin('★','','#B8860B');
      x.strokeStyle='#B8860B'; x.lineWidth=3; x.strokeRect(64,70,w-128,h-140);
      x.fillStyle='#E0A800'; x.font='170px serif'; x.fillText('★',w/2,h/2-10);
      x.fillStyle='#8A6100'; x.font='bold 34px Georgia,serif'; x.fillText('ÉTOILE',w/2,h/2+100);
      return;
    }
    coin(c.r,c.s,coul);
    x.fillStyle=coul;
    var fig={V:'\u{1F482}',D:'\u{1F478}',R:'\u{1F934}'}[c.r];
    if(fig){
      /* figure : cadre, personnage en double comme sur les vraies cartes */
      var X0=64,Y0=64,W0=w-128,H0=h-128;
      x.fillStyle=c.c==='r'?'#FFF1F1':'#F2F4F8'; x.fillRect(X0,Y0,W0,H0);
      x.strokeStyle=coul; x.lineWidth=4; x.strokeRect(X0,Y0,W0,H0);
      x.strokeStyle='#C9A227'; x.lineWidth=2; x.strokeRect(X0+7,Y0+7,W0-14,H0-14);
      x.beginPath(); x.moveTo(X0,Y0+H0); x.lineTo(X0+W0,Y0); x.strokeStyle='rgba(0,0,0,.12)'; x.lineWidth=2; x.stroke();
      x.font='92px serif'; x.fillText(fig,w/2,Y0+H0*0.27);
      x.save(); x.translate(w/2,Y0+H0*0.73); x.rotate(Math.PI); x.fillText(fig,0,0); x.restore();
      x.fillStyle=coul; x.font='40px serif'; x.fillText(c.s,X0+30,Y0+32);
      x.save(); x.translate(X0+W0-30,Y0+H0-32); x.rotate(Math.PI); x.fillText(c.s,0,0); x.restore();
      return;
    }
    var n=c.r==='A'?1:Number(c.r), pts=PIPS[n]||[];
    var taille=n===1?150:(n>=9?52:58);
    pts.forEach(function(p){
      var X=w*(0.22+p[0]*0.56), Y=h*(0.13+p[1]*0.74);
      x.save(); x.translate(X,Y); if(p[1]>0.55) x.rotate(Math.PI);
      x.font=taille+'px serif'; x.fillText(c.s,0,0); x.restore();
    });
  });
  return T3.tex[k];
}
function texDos2(){
  var th=themeApp(), k='D3'+th;
  if(T3.tex[k]) return T3.tex[k];
  var P=t3t();
  T3.tex[k]=t3toile(C2W,C2H,function(x,w,h){
    x.clearRect(0,0,w,h);
    x.fillStyle='#FFFFFF'; arrondi(x,0,0,w,h,26); x.fill();
    x.fillStyle=P.dos[1]; arrondi(x,16,16,w-32,h-32,14); x.fill();
    /* le treillis fin des dos classiques */
    x.save(); arrondi(x,16,16,w-32,h-32,14); x.clip();
    x.strokeStyle='rgba(255,255,255,.28)'; x.lineWidth=1.6;
    for(var i=-h;i<w+h;i+=14){ x.beginPath(); x.moveTo(i,0); x.lineTo(i+h,h); x.stroke(); x.beginPath(); x.moveTo(i,h); x.lineTo(i+h,0); x.stroke(); }
    x.restore();
    x.strokeStyle='#FFFFFF'; x.lineWidth=4; arrondi(x,26,26,w-52,h-52,10); x.stroke();
    x.fillStyle=P.dos[1]; x.beginPath(); x.arc(w/2,h/2,52,0,7); x.fill();
    x.strokeStyle='#FFFFFF'; x.lineWidth=4; x.stroke();
    x.font='62px serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('\u{1F413}',w/2,h/2+3);
  });
  return T3.tex[k];
}
function matCarte(tex){
  return new THREE.MeshStandardMaterial({map:tex,roughness:.62,metalness:0,alphaTest:.5,transparent:false});
}
function t3carte2(face){
  var geo=T3.geoCarte2||(T3.geoCarte2=new THREE.BoxGeometry(0.9,1.3,0.012));
  var bord=T3.matBord2||(T3.matBord2=new THREE.MeshStandardMaterial({color:'#F2F2F2',roughness:.5}));
  var m=new THREE.Mesh(geo,[bord,bord,bord,bord,matCarte(face?texFace2(face):texDos2()),matCarte(texDos2())]);
  m.castShadow=true;
  return m;
}
/* textures du sol et des effets */
function texRadial(coulCentre,coulBord,taille){
  return t3toile(taille||256,taille||256,function(x,w,h){
    var g=x.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2); g.addColorStop(0,coulCentre); g.addColorStop(1,coulBord);
    x.fillStyle=g; x.fillRect(0,0,w,h); });
}
function flecheSens(coul){
  var s=new THREE.Shape(), R=2.85, r=2.62, a0=0.25, a1=1.15;
  s.absarc(0,0,R,a0,a1,false);
  s.lineTo(Math.cos(a1+0.16)*(R+r)/2,Math.sin(a1+0.16)*(R+r)/2);
  s.lineTo(Math.cos(a1)*r,Math.sin(a1)*r);
  s.absarc(0,0,r,a1,a0,true);
  var geo=new THREE.ShapeGeometry(s,24);
  return new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:coul,transparent:true,opacity:.42,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
}

/* ---------- la scène ---------- */
var MREF=null;
function tableScene(){
  if(T3_TABLE&&!T3_TABLE.fini&&T3_TABLE.theme===themeApp()) return T3_TABLE;
  if(T3_TABLE&&!T3_TABLE.fini){ if(T3_TABLE.canvas.parentNode) T3_TABLE.canvas.parentNode.removeChild(T3_TABLE.canvas); t3detruire(T3_TABLE); }
  MREF=MREF||new THREE.Matrix4().makeScale(1,-1,1);
  var P=t3t();
  var canvas=document.createElement('canvas'); canvas.className='el-canvas3d';
  var r=t3rendu(canvas,{ombres:true}); r.toneMappingExposure=1.0;
  var sc={canvas:canvas,r:r,scene:new THREE.Scene(),cam:new THREE.PerspectiveCamera(46,1,0.1,60),cartes:{},theme:themeApp(),ancres:{}};
  var S=sc.scene;
  /* le décor de la table selon le thème */
  S.background=new THREE.Color(P.fond); S.fog=new THREE.Fog(P.fond,11,22);
  var TH=themeApp(), dessus;
  if(TH==='cafe'){
    var bois=texBois(); bois.repeat.set(6,9);
    dessus=new THREE.Mesh(new THREE.PlaneGeometry(30,40),new THREE.MeshStandardMaterial({map:bois,roughness:.55}));
    var tapis=new THREE.Mesh(new THREE.PlaneGeometry(5.6,3.4),new THREE.MeshStandardMaterial({map:texZellige(3),roughness:.7}));
    tapis.rotation.x=-Math.PI/2; tapis.position.set(0,0.003,0.1); tapis.receiveShadow=true; S.add(tapis);
    var cadre=new THREE.Mesh(new THREE.PlaneGeometry(5.8,3.6),t3laiton()); cadre.rotation.x=-Math.PI/2; cadre.position.set(0,0.002,0.1); S.add(cadre);
    var v=t3verreThe(); v.position.set(3.0,0,-3.6); v.scale.setScalar(1.2); S.add(v);
    var th=t3theiere(); th.position.set(-3.0,0,-3.7); th.rotation.y=0.9; S.add(th);
  } else if(TH==='casino'){
    var f=texFeutre(); f.repeat.set(8,11);
    dessus=new THREE.Mesh(new THREE.PlaneGeometry(30,40),new THREE.MeshStandardMaterial({map:f,roughness:.95}));
    var an=new THREE.Mesh(new THREE.RingGeometry(1.5,1.56,80),t3laiton()); an.rotation.x=-Math.PI/2; an.position.set(0,0.004,0.1); an.scale.set(1.45,1,1); S.add(an);
    [['#B3202A',8,3.0,-3.4],['#151515',6,3.4,-2.9],['#D4AF37',7,-3.0,-3.4],['#1F5BA8',5,-3.4,-2.9]].forEach(function(j){
      var pj=t3jetons(j[0],j[1]); pj.position.set(j[2],0,j[3]); S.add(pj); });
  } else {
    var gr=texGrille(); gr.repeat.set(30,40);
    dessus=new THREE.Mesh(new THREE.PlaneGeometry(30,40),new THREE.MeshStandardMaterial({map:gr,roughness:.85,emissive:'#1A0638'}));
  }
  dessus.rotation.x=-Math.PI/2; dessus.receiveShadow=true; S.add(dessus);
  /* halo central et anneau */
  var halo=new THREE.Mesh(new THREE.PlaneGeometry(7,7),new THREE.MeshBasicMaterial({map:texRadial('rgba(255,255,255,.55)','rgba(255,255,255,0)'),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,color:P.a}));
  halo.rotation.x=-Math.PI/2; halo.position.set(0,0.004,0); halo.renderOrder=3; S.add(halo);
  var anneau=new THREE.Mesh(new THREE.RingGeometry(2.96,3.02,96),new THREE.MeshBasicMaterial({color:P.accent,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false}));
  anneau.rotation.x=-Math.PI/2; anneau.position.y=0.006; anneau.renderOrder=3; S.add(anneau);
  var fleches=new THREE.Group(); fleches.rotation.x=-Math.PI/2; fleches.position.y=0.008;
  var f1=flecheSens(P.accent), f2=flecheSens(P.accent); f2.rotation.z=Math.PI; fleches.add(f1,f2); fleches.renderOrder=3; S.add(fleches);
  sc.fleches=fleches;
  /* la pioche */
  var mb=T3.matBord2||new THREE.MeshStandardMaterial({color:'#F2F2F2',roughness:.5});
  var pile=new THREE.Mesh(new THREE.BoxGeometry(0.9,1,1.3),[mb,mb,matCarte(texDos2()),mb,mb,mb]);
  pile.castShadow=true; pile.userData.pioche=true; S.add(pile); sc.pile=pile;
  /* zones invisibles pour toucher */
  var zd=new THREE.Mesh(new THREE.PlaneGeometry(1.7,1.7),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));
  zd.rotation.x=-Math.PI/2; zd.position.set(0.75,0.01,0.1); zd.userData.defausse=true; S.add(zd); sc.zoneDef=zd;
  var zt=new THREE.Mesh(new THREE.PlaneGeometry(26,26),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));
  zt.rotation.x=-Math.PI/2; zt.position.y=0.003; zt.userData.table=true; S.add(zt); sc.zoneTable=zt;
  /* lumières franches */
  S.add(new THREE.HemisphereLight('#FFF4E2','#2A1A10',0.85));
  var key=new THREE.DirectionalLight('#FFFFFF',1.7); key.position.set(-2.5,8,6); key.castShadow=true;
  key.shadow.mapSize.set(1024,1024); key.shadow.radius=4;
  ['left','bottom'].forEach(function(k){ key.shadow.camera[k]=-7; }); ['right','top'].forEach(function(k){ key.shadow.camera[k]=7; });
  S.add(key);
  var cont=new THREE.PointLight(P.a,1.4,14,1.2); cont.position.set(0,2.2,0); S.add(cont); sc.cont=cont;
  sc.ray=new THREE.Raycaster(); sc.ptr=new THREE.Vector2();
  brancherGestes3D(sc);
  sc.maj=function(dt,t){
    var w=canvas.clientWidth||360, h=canvas.clientHeight||480; t3taille(sc,w,h);
    var portrait=h>w*1.05, large=w>h*1.08;
    sc.large=large;
    if(sc.etat&&sc.largeUtilise!==large&&w>0&&canvas.clientWidth>0) syncTable3D(sc.etat,sc.moi);
    sc.cam.fov=portrait?49:42; sc.cam.updateProjectionMatrix();
    sc.cam.position.set(0,portrait?8.6:6.0,portrait?10.4:9.2); sc.cam.lookAt(0,0,portrait?1.55:0.9);
    fleches.rotation.z+=dt*0.25*(sc.sens||1);
    halo.material.opacity=0.35+Math.sin(t*1.6)*0.08;
    Object.keys(sc.cartes).forEach(function(k){ animerCarte2(sc,sc.cartes[k],dt,t); });
    majHud(sc,t);
  };
  T3_TABLE=sc; t3boucle(sc);
  return sc;
}

/* ---------- les poses et les animations ---------- */
var QY=null;
function quatPose(o){
  /* q = lacet · inclinaison · roulis · (face ou dos tourné vers celui qui regarde) */
  var q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),o.ry||0);
  q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-(o.incl==null?Math.PI/2:o.incl)));
  if(o.roul) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),o.roul));
  if(!o.face) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI));
  return q;
}
function cle2(o){ return [o.x,o.y,o.z,o.ry||0,o.incl==null?9:o.incl,o.roul||0,o.s||1].map(function(v){ return (+v).toFixed(3); }).join()+(o.face?'f':'d'); }
function poser2(m,o){
  var cle=cle2(o); if(m.userData.cle===cle) return; m.userData.cle=cle;
  var vers=new THREE.Vector3(o.x,o.y,o.z), dist=m.position.distanceTo(vers);
  m.userData.anim={t:0,duree:Math.min(0.7,0.26+dist*0.07),de:m.position.clone(),vers:vers,qde:m.quaternion.clone(),qvers:quatPose(o),
    sde:m.scale.x,svers:o.s||1,saut:Math.min(1.1,dist*0.16)};
  m.userData.debout=o.incl!=null&&o.incl<1.2;
}
function animerCarte2(sc,m,dt,t){
  var a=m.userData.anim;
  if(a&&a.t<1){
    a.t=Math.min(1,a.t+dt/a.duree);
    var e=a.t<.5?4*a.t*a.t*a.t:1-Math.pow(-2*a.t+2,3)/2;
    m.position.lerpVectors(a.de,a.vers,e); m.position.y+=Math.sin(Math.PI*e)*a.saut;
    m.quaternion.slerpQuaternions(a.qde,a.qvers,e);
    var s=a.sde+(a.svers-a.sde)*e; m.scale.set(s,s,s);
  } else if(a){
    m.position.y=a.vers.y+(m.userData.cible?0.12+Math.sin(t*5)*0.04:0)+(m.userData.flotte?Math.sin(t*2)*0.05:0);
  }
  var l=m.userData.cible?0.07+Math.sin(t*6)*0.04:0, r=l, g=l*0.8, b=l*0.3;
  if(!l&&m.userData.echange){ var l2=0.14+Math.sin(t*3)*0.05; r=l2; g=l2; b=l2*0.85; }
  m.material[4].emissive.setRGB(r,g,b); m.material[5].emissive.setRGB(r,g,b);
  /* le reflet sur le sol brillant */
  var rf=m.userData.reflet;
  if(false){
    if(!rf){ rf=new THREE.Mesh(m.geometry,[m.material[0],m.material[0],m.material[0],m.material[0],
        new THREE.MeshBasicMaterial({map:m.material[4].map,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}),
        new THREE.MeshBasicMaterial({map:m.material[5].map,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false})]);
      rf.matrixAutoUpdate=false; rf.renderOrder=0; sc.scene.add(rf); m.userData.reflet=rf; }
    if(rf.material[4].map!==m.material[4].map){ rf.material[4].map=m.material[4].map; rf.material[4].needsUpdate=true; }
    m.updateMatrixWorld(true); rf.matrix.multiplyMatrices(MREF,m.matrixWorld); rf.visible=true;
  } else if(rf) rf.visible=false;
}
function retirerCarte(sc,u){
  var m=sc.cartes[u]; if(!m) return;
  sc.scene.remove(m); if(m.userData.reflet) sc.scene.remove(m.userData.reflet);
  m.material[4].dispose(); m.material[5].dispose(); delete sc.cartes[u];
}

/* ---------- placer le jeu ---------- */
function syncTable3D(et,moi){
  var sc=tableScene(), vus={}, P=t3t();
  sc.sens=coqA(et,'inverse')?-1:1;
  var ech=et.echange&&et.echange.u?et.echange.u:[];
  function carte(c,o,slot,face,extra){
    if(!c) return;
    var m=sc.cartes[c.u];
    if(!m){ m=t3carte2(null); var pp=sc.pile.position; m.position.set(pp.x,(sc.pile.scale.y||0.1)+0.05,pp.z);
      m.quaternion.copy(quatPose({ry:0.5,face:false})); sc.scene.add(m); sc.cartes[c.u]=m; }
    var fk=face?(c.r+c.s+c.c):'dos';
    if(m.userData.fk!==fk){ m.userData.fk=fk; m.material[4].map=face?texFace2(c):texDos2(); m.material[4].needsUpdate=true; }
    m.userData.slot=slot||null; m.userData.surDef=!!(extra&&extra.def); m.userData.flotte=!!(extra&&extra.flotte);
    m.userData.sansReflet=!!(slot&&slot.indexOf(moi+':')===0)||!!(extra&&extra.flotte);
    m.userData.cible=!!(slot&&cibleSlot(slot.split(':')[0],Number(slot.split(':')[1])));
    m.userData.echange=ech.indexOf(c.u)>=0;
    m.visible=true; o.face=!!face; poser2(m,o); vus[c.u]=1;
  }
  /* un éventail de cartes debout, tourné vers le centre (S = place, d = centre → place) */
  function eventail(id,main,S,d,ech2,esp,incl,montrer){
    var n=main.length, ry=id===moi?0:Math.atan2(-d.x,-d.z), px=d.z, pz=-d.x, places=[];
    main.forEach(function(c,i){
      var k=i-(n-1)/2, x=S.x-k*esp*px, z=S.z-k*esp*pz;
      var recul=k*k*0.03, H=1.3*ech2/2*Math.cos(incl);
      x+=d.x*recul; z+=d.z*recul;
      places.push({i:i,x:x,z:z});
      carte(c,{x:x,y:H+0.01,z:z,ry:ry,incl:incl,roul:-k*0.06*(id===moi?1:-1),s:ech2},id+':'+i,montrer&&montrer(i));
    });
    return places;
  }
  /* moi, en bas : grandes cartes debout, dos vers moi */
  var mien=et.mains[moi]||[];
  sc.mesPlaces=eventail(moi,mien,{x:0,z:3.75},{x:0,z:1},0.95,1.1,0.75,function(i){ return et.phase==='depart'&&departVisible(i); });
  sc.ancres[moi]=null;
  /* les adversaires autour */
  var autres=et.joueurs.filter(function(j){ return j.id!==moi; }), n=autres.length;
  /* écran large (PC) : les adversaires s'étalent sur la largeur */
  var cw=sc.canvas?sc.canvas.clientWidth:0, ch=sc.canvas?sc.canvas.clientHeight:0;
  var large=cw>0?cw>ch*1.08:!!sc.large; sc.largeUtilise=large;
  var angles=(large?{1:[0],2:[-46,46],3:[-78,0,78]}:{1:[0],2:[-38,38],3:[-74,0,74]})[n];
  if(!angles){ angles=[]; for(var k=0;k<n;k++) angles.push(-98+k*196/(n-1)); }
  var cz=0.0, Rx=large?3.7:3.0, Rz=large?3.4:3.5;
  sc.hudJoueurs=[];
  autres.forEach(function(j,k){
    var phi=angles[k]*Math.PI/180, S={x:Rx*Math.sin(phi),z:cz-Rz*Math.cos(phi)};
    var L=Math.hypot(S.x,S.z-cz)||1, d={x:S.x/L,z:(S.z-cz)/L};
    eventail(j.id,et.mains[j.id]||[],S,d,0.95,n>3?0.88:1.08,0.5);
    sc.ancres[j.id]=new THREE.Vector3(S.x+d.x*0.7,1.75,S.z+d.z*0.7);
    sc.hudJoueurs.push(j.id);
    if(et.phase==='jeu'&&et.tour===j.id&&et.tenue)
      carte(et.tenue,{x:S.x-d.x*1.0,y:1.1,z:S.z-d.z*1.0,ry:Math.atan2(-d.x,-d.z),incl:0.6,s:0.95},null,false,{flotte:true});
  });
  /* la pioche, en diagonale */
  var hp=Math.max(0.02,et.pioche.length*0.006);
  sc.pile.scale.set(1,hp,1); sc.pile.position.set(-1.45,hp/2,0.1); sc.pile.rotation.y=0.55; sc.pile.visible=et.pioche.length>0;
  var jouable=et.phase==='jeu'&&et.tour===moi&&et.etape==='debut'&&!et.pouvoir;
  sc.pile.material[2].emissive=new THREE.Color(jouable?'#665020':'#000000');
  /* la défausse éparpillée au centre */
  var dd=et.defausse, debut=Math.max(0,dd.length-8);
  for(var i=debut;i<dd.length;i++){
    var c=dd[i], a=t3hasard(c.u)*Math.PI*2, r=0.06+t3hasard(c.u+1)*0.34;
    carte(c,{x:0.75+Math.cos(a)*r,y:0.012+(i-debut)*0.012,z:0.1+Math.sin(a)*r*0.75,ry:(t3hasard(c.u+2)-.5)*2.4},null,true,{def:true});
  }
  /* ma carte piochée, levée devant moi */
  if(et.phase==='jeu'&&et.tenue&&et.tour===moi) carte(et.tenue,{x:0,y:0.95,z:5.35,incl:0.85,s:1.0},null,true,{flotte:true});
  Object.keys(sc.cartes).forEach(function(u){ if(!vus[u]) retirerCarte(sc,u); });
  sc.etat=et; sc.moi=moi;
  return sc;
}

/* ---------- les avatars des joueurs (HTML par-dessus la 3D) ---------- */
function majHud(sc,t){
  var hud=document.getElementById('elhud'); if(!hud||!sc.etat) return;
  var et=sc.etat, r=sc.canvas.getBoundingClientRect(), W=r.width, H=r.height;
  (sc.hudJoueurs||[]).forEach(function(id){
    var el=hud.querySelector('[data-hud="'+id+'"]'), a=sc.ancres[id]; if(!el||!a) return;
    var v=a.clone().project(sc.cam), x=(v.x+1)/2*W, y=(1-v.y)/2*H;
    x=Math.max(40,Math.min(W-40,x)); y=Math.max(34,Math.min(H-80,y));
    var tr='translate('+Math.round(x)+'px,'+Math.round(y)+'px)';
    if(el.style.transform!==tr) el.style.transform=tr;
  });
}
function hudHTML(et,moi){
  var autres=et.joueurs.filter(function(j){ return j.id!==moi; });
  function un(j,cls){
    var nb=(et.mains[j.id]||[]).filter(Boolean).length, tour=et.phase==='jeu'&&et.tour===j.id;
    var badges=(et.coq&&et.coq.par===j.id?'<i class="hb coq">\u{1F413}</i>':'')+(et.bloques[j.id]?'<i class="hb">★</i>':'')
      +(et.pouvoir&&et.pouvoir.par===j.id?'<i class="hb pv">✨</i>':'')+(j.elimine?'<i class="hb">\u{1F480}</i>':'');
    return '<div class="hud '+(cls||'')+(tour?' actif':'')+(j.elimine?' out':'')+'" data-hud="'+j.id+'" style="--jc:'+j.coul+'">'
      +'<div class="hud-av"><span>'+esc((j.nom||'?').charAt(0).toUpperCase())+'</span><b class="hud-nb">'+nb+'</b></div>'
      +'<div class="hud-t"><div class="hud-n">'+esc(j.nom)+'</div><div class="hud-s">'+j.score+' pts'+badges+'</div></div></div>';
  }
  return '<div class="el-hud" id="elhud">'+autres.map(function(j){ return un(j); }).join('')+un(coqJ(et,moi),'moi')+'</div>';
}
/* installe la toile 3D dans l'emplacement prévu par l'écran du jeu */
function placerTable3D(){
  var place=document.getElementById('el3d');
  if(!place||!t3pret()||!EL.etat) return false;
  var P=t3t();
  place.style.setProperty('--t3a',P.a); place.style.setProperty('--t3b',P.b); place.style.setProperty('--t3c',P.c);
  var sc=syncTable3D(EL.etat,EL.moi);
  if(sc.canvas.parentNode!==place) place.insertBefore(sc.canvas,place.firstChild);
  if(!place.querySelector('#elhud')) place.insertAdjacentHTML('beforeend',hudHTML(EL.etat,EL.moi));
  return true;
}

/* ---------- les gestes : toucher, glisser, toquer ---------- */
function brancherGestes3D(sc){
  var canvas=sc.canvas, depart=null, glisse=null, plan=new THREE.Plane(new THREE.Vector3(0,1,0),0), pt=new THREE.Vector3();
  function viser(e){ var r=canvas.getBoundingClientRect(); sc.ptr.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1); sc.ray.setFromCamera(sc.ptr,sc.cam); }
  canvas.addEventListener('pointerdown',function(e){
    depart={x:e.clientX,y:e.clientY}; glisse=null; viser(e);
    var mes=Object.keys(sc.cartes).map(function(k){ return sc.cartes[k]; }).filter(function(m){ return m.userData.slot&&m.userData.slot.indexOf(EL.moi+':')===0; });
    var h=sc.ray.intersectObjects(mes,false)[0]; if(h) depart.carte=h.object;
  });
  canvas.addEventListener('pointermove',function(e){
    if(!depart||!depart.carte) return;
    if(!glisse&&Math.abs(e.clientX-depart.x)+Math.abs(e.clientY-depart.y)>14){
      var et=EL.etat; if(!et||(et.phase!=='jeu'&&et.phase!=='depart')) return;
      glisse={m:depart.carte,de:Number(depart.carte.userData.slot.split(':')[1])};
      try{ canvas.setPointerCapture(e.pointerId); }catch(x){}
    }
    if(glisse){ viser(e); if(sc.ray.ray.intersectPlane(plan,pt)){ var m=glisse.m; if(m.userData.anim) m.userData.anim.t=1; m.userData.anim=null; m.position.set(pt.x,0.9,pt.z); } e.preventDefault(); }
  });
  canvas.addEventListener('pointerup',function(e){
    if(glisse){
      var g=glisse, best=null, bd=9; glisse=null; depart=null;
      (sc.mesPlaces||[]).forEach(function(p){ var dd=Math.abs(p.x-g.m.position.x)+Math.abs(p.z-g.m.position.z)*0.4; if(dd<bd){ bd=dd; best=p; } });
      g.m.userData.cle=null;
      if(best&&best.i!==g.de&&bd<0.8) jouer({type:'ranger',de:g.de,vers:best.i}); else placerTable3D();
      return;
    }
    if(!depart||Math.abs(e.clientX-depart.x)+Math.abs(e.clientY-depart.y)>12) return; depart=null;
    viser(e);
    var objs=Object.keys(sc.cartes).map(function(k){ return sc.cartes[k]; }).filter(function(m){ return m.visible&&(m.userData.slot||m.userData.surDef); });
    objs.push(sc.pile,sc.zoneDef,sc.zoneTable);
    var hit=sc.ray.intersectObjects(objs,false)[0];
    if(!hit) return;
    var o=hit.object, maint=performance.now();
    if(o.userData.slot){ sc.dernierTap=0; toucherSlot(o.userData.slot); return; }
    if(o.userData.pioche){ sc.dernierTap=0; toucherPioche(); return; }
    if(o.userData.defausse||o.userData.surDef){ sc.dernierTap=0; toucherDefausse(); return; }
    if(sc.dernierTap&&maint-sc.dernierTap<420){ sc.dernierTap=0; toquerTable(); return; }
    sc.dernierTap=maint;
    if(EL.sel){ EL.sel=null; renderEL(); }
  });
}
/* pour les tests (mode local seulement) */
if(/[?&]local=1/.test(location.search)) window.__coqPos=function(quoi){
  var sc=T3_TABLE; if(!sc) return null;
  var o=null, r=sc.canvas.getBoundingClientRect();
  if(quoi==='pioche') o=sc.pile; else if(quoi==='defausse') o=sc.zoneDef;
  else if(quoi==='table') return {x:r.left+r.width*0.08,y:r.top+r.height*0.5};
  else Object.keys(sc.cartes).forEach(function(k){ if(sc.cartes[k].userData.slot===quoi) o=sc.cartes[k]; });
  if(!o) return null;
  var v=o.position.clone().project(sc.cam);
  return {x:r.left+(v.x+1)/2*r.width,y:r.top+(1-v.y)/2*r.height};
};
