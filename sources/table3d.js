/* ============================================================
   LA TABLE DU JEU EN LIGNE — version « jeu vidéo »
   Cartes modernes brillantes, mains debout en éventail, sol brillant
   avec reflets, halo central, flèches du sens du jeu, avatars des joueurs.
   ============================================================ */
var T3_TABLE=null;
var T3T={
  cafe:{a:'#FFC15E',b:'#D9572F',c:'#3D1206',sol:'#2A0D04',accent:'#FFD27A',dos:['#F26B3A','#F7B538'],embleme:'#2B4BA6'},
  casino:{a:'#4FE39A',b:'#10794A',c:'#031C10',sol:'#02160C',accent:'#F6DC8C',dos:['#B3203A','#5E0A1A'],embleme:'#D4AF37'},
  neon:{a:'#FF7AD9',b:'#7A1FB8',c:'#10042A',sol:'#0A0320',accent:'#3BF3FF',dos:['#8A2BE2','#22D3EE'],embleme:'#FF3BD1'}};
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
function texFace2(c){
  var k='F2'+c.r+c.s+c.c;
  if(T3.tex[k]) return T3.tex[k];
  T3.tex[k]=t3toile(C2W,C2H,function(x,w,h){
    bordBlanc(x,w,h);
    var g;
    if(c.r==='J'){ g=x.createLinearGradient(0,0,w,h); ['#FF3B5C','#FFB020','#2EC4B6','#4D7CFF','#B04DFF'].forEach(function(col,i){ g.addColorStop(i/4,col); }); }
    else if(c.r==='E'){ g=x.createRadialGradient(w/2,h/2,10,w/2,h/2,h*0.6); g.addColorStop(0,'#FFF3B0'); g.addColorStop(.55,'#FFC531'); g.addColorStop(1,'#E08A00'); }
    else if(c.c==='r'){ g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,'#FF5468'); g.addColorStop(1,'#C81E3A'); }
    else { g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,'#3E5687'); g.addColorStop(1,'#18223F'); }
    x.fillStyle=g; arrondi(x,16,16,w-32,h-32,24); x.fill();
    /* l'ovale blanc penché, comme une plaque */
    x.save(); x.translate(w/2,h/2); x.rotate(-0.42);
    x.fillStyle='#FFFFFF'; x.beginPath(); x.ellipse(0,0,w*0.36,h*0.36,0,0,7); x.fill();
    x.restore();
    var fond=c.r==='J'?'#B04DFF':c.r==='E'?'#E08A00':(c.c==='r'?'#D7263D':'#22305A');
    var fig={V:'VALET',D:'DAME',R:'ROI'}[c.r];
    if(c.r==='J'){ texteContour(x,'\u{1F0CF}',w/2,h/2-12,120,'#fff','rgba(0,0,0,0)',1); texteContour(x,'JOKER',w/2,h/2+70,46,'#fff',fond,10); }
    else if(c.r==='E'){ texteContour(x,'★',w/2,h/2,190,'#FFC531','#8A4B00',12); }
    else {
      texteContour(x,c.r,w/2,h/2-(fig?18:8),c.r==='10'?150:180,fond,'#FFFFFF',4);
      x.fillStyle=fond; x.font='64px serif'; x.textAlign='center'; x.textBaseline='middle';
      if(!fig) x.fillText(c.s,w/2,h/2+92);
      else { x.font='800 34px '+POLICE_JEU; x.fillText(fig+' '+c.s,w/2,h/2+86); }
    }
    /* les coins */
    var coin=c.r==='J'?'J':c.r==='E'?'★':c.r;
    texteContour(x,coin,52,58,58,'#FFFFFF','rgba(0,0,0,.45)',8);
    x.save(); x.translate(w-52,h-58); x.rotate(Math.PI); texteContour(x,coin,0,0,58,'#FFFFFF','rgba(0,0,0,.45)',8); x.restore();
    if(c.s){ x.font='34px serif'; x.fillStyle='#fff'; x.textAlign='center'; x.fillText(c.s,52,108);
      x.save(); x.translate(w-52,h-108); x.rotate(Math.PI); x.fillText(c.s,0,0); x.restore(); }
    brillance(x,w,h);
  });
  return T3.tex[k];
}
function texDos2(){
  var th=themeApp(), k='D2'+th;
  if(T3.tex[k]) return T3.tex[k];
  var P=t3t();
  T3.tex[k]=t3toile(C2W,C2H,function(x,w,h){
    bordBlanc(x,w,h);
    var g=x.createLinearGradient(0,0,w,h); g.addColorStop(0,P.dos[0]); g.addColorStop(1,P.dos[1]);
    x.fillStyle=g; arrondi(x,16,16,w-32,h-32,24); x.fill();
    x.save(); arrondi(x,16,16,w-32,h-32,24); x.clip();
    x.strokeStyle='rgba(255,255,255,.09)'; x.lineWidth=14;
    for(var i=-h;i<w+h;i+=40){ x.beginPath(); x.moveTo(i,0); x.lineTo(i+h*0.6,h); x.stroke(); }
    x.restore();
    x.save(); x.translate(w/2,h/2); x.rotate(-0.42);
    x.strokeStyle='#FFFFFF'; x.lineWidth=12; x.beginPath(); x.ellipse(0,0,w*0.34,h*0.3,0,0,7); x.stroke();
    x.fillStyle=P.embleme; x.beginPath(); x.ellipse(0,0,w*0.3,h*0.26,0,0,7); x.fill();
    x.restore();
    x.font='96px serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('\u{1F413}',w/2,h/2-26);
    x.save(); x.translate(w/2,h/2+62); x.rotate(-0.12); texteContour(x,'COQ',0,0,70,'#FFFFFF',P.dos[1],12); x.restore();
    brillance(x,w,h);
  });
  return T3.tex[k];
}
function matCarte(tex){
  return new THREE.MeshPhysicalMaterial({map:tex,roughness:.45,metalness:0,clearcoat:.3,clearcoatRoughness:.35,alphaTest:.5,transparent:false});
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
  var s=new THREE.Shape(), R=2.35, r=2.12, a0=0.25, a1=1.15;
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
  var r=t3rendu(canvas,{ombres:true,alpha:true}); r.setClearColor(0x000000,0); r.toneMappingExposure=1.18;
  var sc={canvas:canvas,r:r,scene:new THREE.Scene(),cam:new THREE.PerspectiveCamera(46,1,0.1,60),cartes:{},theme:themeApp(),ancres:{}};
  var S=sc.scene;
  /* le sol brillant : sombre au bord, transparent au centre (on voit le halo derrière et les reflets) */
  var alpha=texRadial('#9a9a9a','#000000',256);
  var sol=new THREE.Mesh(new THREE.PlaneGeometry(22,22),new THREE.MeshStandardMaterial({color:P.sol,transparent:true,opacity:.92,alphaMap:alpha,roughness:.18,metalness:.2,depthWrite:false}));
  sol.rotation.x=-Math.PI/2; sol.renderOrder=1; S.add(sol);
  var ombres=new THREE.Mesh(new THREE.PlaneGeometry(26,26),new THREE.ShadowMaterial({opacity:.32}));
  ombres.rotation.x=-Math.PI/2; ombres.position.y=0.002; ombres.receiveShadow=true; ombres.renderOrder=2; S.add(ombres);
  /* halo central et anneau */
  var halo=new THREE.Mesh(new THREE.PlaneGeometry(7,7),new THREE.MeshBasicMaterial({map:texRadial('rgba(255,255,255,.55)','rgba(255,255,255,0)'),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,color:P.a}));
  halo.rotation.x=-Math.PI/2; halo.position.set(0,0.004,0); halo.renderOrder=3; S.add(halo);
  var anneau=new THREE.Mesh(new THREE.RingGeometry(2.46,2.52,96),new THREE.MeshBasicMaterial({color:P.accent,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false}));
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
  zd.rotation.x=-Math.PI/2; zd.position.set(0.45,0.01,0.05); zd.userData.defausse=true; S.add(zd); sc.zoneDef=zd;
  var zt=new THREE.Mesh(new THREE.PlaneGeometry(26,26),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));
  zt.rotation.x=-Math.PI/2; zt.position.y=0.003; zt.userData.table=true; S.add(zt); sc.zoneTable=zt;
  /* lumières franches */
  S.add(new THREE.HemisphereLight('#FFFFFF','#3A2A40',1.15));
  var key=new THREE.DirectionalLight('#FFFFFF',1.7); key.position.set(-2.5,8,6); key.castShadow=true;
  key.shadow.mapSize.set(1024,1024); key.shadow.radius=4;
  ['left','bottom'].forEach(function(k){ key.shadow.camera[k]=-7; }); ['right','top'].forEach(function(k){ key.shadow.camera[k]=7; });
  S.add(key);
  var cont=new THREE.PointLight(P.a,1.4,14,1.2); cont.position.set(0,2.2,0); S.add(cont); sc.cont=cont;
  sc.ray=new THREE.Raycaster(); sc.ptr=new THREE.Vector2();
  brancherGestes3D(sc);
  sc.maj=function(dt,t){
    var w=canvas.clientWidth||360, h=canvas.clientHeight||480; t3taille(sc,w,h);
    var portrait=h>w*1.05;
    sc.cam.fov=portrait?54:42; sc.cam.updateProjectionMatrix();
    sc.cam.position.set(0,portrait?6.4:4.6,portrait?7.9:7.6); sc.cam.lookAt(0,0,portrait?0.75:0.2);
    fleches.rotation.z+=dt*0.25*(sc.sens||1);
    halo.material.opacity=0.85+Math.sin(t*1.6)*0.12;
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
  if(m.userData.debout&&m.visible&&!m.userData.sansReflet){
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
  sc.mesPlaces=eventail(moi,mien,{x:0,z:3.2},{x:0,z:1},1.2,1.0,0.75,function(i){ return et.phase==='depart'&&departVisible(i); });
  sc.ancres[moi]=null;
  /* les adversaires autour */
  var autres=et.joueurs.filter(function(j){ return j.id!==moi; }), n=autres.length;
  var angles={1:[0],2:[-38,38],3:[-74,0,74]}[n];
  if(!angles){ angles=[]; for(var k=0;k<n;k++) angles.push(-98+k*196/(n-1)); }
  var cz=-0.15, Rx=2.75, Rz=2.65;
  sc.hudJoueurs=[];
  autres.forEach(function(j,k){
    var phi=angles[k]*Math.PI/180, S={x:Rx*Math.sin(phi),z:cz-Rz*Math.cos(phi)};
    var L=Math.hypot(S.x,S.z-cz)||1, d={x:S.x/L,z:(S.z-cz)/L};
    var petit=n>3?0.6:0.7;
    eventail(j.id,et.mains[j.id]||[],S,d,petit,petit*0.62,0.5);
    sc.ancres[j.id]=new THREE.Vector3(S.x+d.x*0.7,1.75,S.z+d.z*0.7);
    sc.hudJoueurs.push(j.id);
    if(et.phase==='jeu'&&et.tour===j.id&&et.tenue)
      carte(et.tenue,{x:S.x-d.x*0.9,y:1.0,z:S.z-d.z*0.9,ry:Math.atan2(-d.x,-d.z),incl:0.6,s:0.7},null,false,{flotte:true});
  });
  /* la pioche, en diagonale */
  var hp=Math.max(0.02,et.pioche.length*0.006);
  sc.pile.scale.set(1,hp,1); sc.pile.position.set(-1.15,hp/2,-0.1); sc.pile.rotation.y=0.55; sc.pile.visible=et.pioche.length>0;
  var jouable=et.phase==='jeu'&&et.tour===moi&&et.etape==='debut'&&!et.pouvoir;
  sc.pile.material[2].emissive=new THREE.Color(jouable?'#665020':'#000000');
  /* la défausse éparpillée au centre */
  var dd=et.defausse, debut=Math.max(0,dd.length-8);
  for(var i=debut;i<dd.length;i++){
    var c=dd[i], a=t3hasard(c.u)*Math.PI*2, r=0.06+t3hasard(c.u+1)*0.34;
    carte(c,{x:0.45+Math.cos(a)*r,y:0.012+(i-debut)*0.012,z:0.05+Math.sin(a)*r*0.75,ry:(t3hasard(c.u+2)-.5)*2.4},null,true,{def:true});
  }
  /* ma carte piochée, levée devant moi */
  if(et.phase==='jeu'&&et.tenue&&et.tour===moi) carte(et.tenue,{x:1.55,y:1.15,z:1.0,incl:0.75,ry:-0.3,s:0.95},null,true,{flotte:true});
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
