/* image d'intention du jeu en ligne : la table au Vieux-Port, vue de ta place */
window.__concept=function(o){
  var sc=MN3, S=sc.scene, G=new THREE.Group(), haut=1.5; S.add(G); G.position.y=haut; sc.concept=G;
  Object.keys(sc.cols).forEach(function(k){ sc.cols[k].G.visible=false; }); if(sc.coq) sc.coq.visible=false; if(sc.spot) sc.spot.visible=false; sc.feu.intensity=0;
  var M=function(c,r,m,e){ return new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m||0,envMapIntensity:e===undefined?.7:e}); };
  /* la table ovale en bois, bordure en laiton, tapis */
  var RX=o.rx, RZ=o.rz;
  function ovale(rx,rz,n){ var s=new THREE.Shape(); for(var i=0;i<=(n||96);i++){ var a=i/(n||96)*Math.PI*2, c=Math.cos(a), q=Math.sin(a), e=.86, x=Math.sign(c)*Math.pow(Math.abs(c),e)*rx, z=Math.sign(q)*Math.pow(Math.abs(q),e)*rz; s[i?'lineTo':'moveTo'](x,z); } return s; }
  function plateau(rx,rz,y,ep,mat,bis){ var g=new THREE.ExtrudeGeometry(ovale(rx,rz),{depth:ep,bevelEnabled:true,bevelThickness:bis||.05,bevelSize:bis||.05,bevelSegments:4,curveSegments:8}); g.rotateX(Math.PI/2); var m=new THREE.Mesh(g,mat); m.position.y=y; m.receiveShadow=true; m.castShadow=true; G.add(m); return m; }
  var tb=texBois(); tb.repeat.set(.16,.16); tb.needsUpdate=true; plateau(RX+.42,RZ+.42,-.1,.3,new THREE.MeshStandardMaterial({map:tb,color:'#C98B55',roughness:.42,envMapIntensity:.9}),.09);
  plateau(RX+.1,RZ+.1,.02,.03,M('#D9A441',.28,.9,1.1),.02);
  var tz=document.createElement('canvas'); tz.width=tz.height=512; var x=tz.getContext('2d'); x.fillStyle='#123A46'; x.fillRect(0,0,512,512); for(var i=0;i<26000;i++){ x.fillStyle='rgba('+(Math.random()<.5?'255,255,255':'0,0,0')+','+(Math.random()*.07)+')'; x.fillRect(Math.random()*512,Math.random()*512,2,2); }
  var tt=new THREE.CanvasTexture(tz); tt.colorSpace=THREE.SRGBColorSpace; tt.wrapS=tt.wrapT=THREE.RepeatWrapping; tt.repeat.set(.45,.45); plateau(RX,RZ,.045,.03,new THREE.MeshStandardMaterial({map:tt,roughness:.93,envMapIntensity:.35}),.012);
  var or=M('#E0B153',.35,.85,1.1);
  /* le liseré et la rosace du tapis */
  function anneau(rx,rz,ep,y){ var s=ovale(rx,rz), h=new THREE.Path(ovale(rx-ep,rz-ep).getPoints(96)); s.holes.push(h); var g=new THREE.ShapeGeometry(s,8); g.rotateX(-Math.PI/2); var m=new THREE.Mesh(g,or); m.position.y=y; m.receiveShadow=true; G.add(m); }
  anneau(RX-.22,RZ-.22,.03,.0605); anneau(RX-.3,RZ-.3,.012,.0605);
  /* les cartes */
  var Y0=.066;
  function carte(f,x,y,z,ry,rx,rz){ var m=t3carte2(f); m.scale.setScalar(.72); m.material=m.material.map(function(a){ var b=a.clone(); b.color.multiplyScalar(.86); b.envMapIntensity=.35; return b; }); m.rotation.order='YXZ'; m.position.set(x,y,z); m.rotation.set((rx===undefined?-Math.PI/2:rx),ry||0,rz||0); m.receiveShadow=true; G.add(m); return m; }
  function dos(x,z,ry,y){ var m=carte(null,x,(y||Y0),z,0,undefined,0); m.rotation.set(-Math.PI/2,0,ry||0,'XYZ'); return m; }
  function face(f,x,z,ry,y){ var m=carte(f,x,(y||Y0),z,0,undefined,0); m.rotation.set(-Math.PI/2,0,ry||0,'XYZ'); return m; }
  /* ma rangée, les rangées des autres */
  o.moi.forEach(function(c){ dos(c[0],c[1],c[2]); });
  o.autres.forEach(function(p){ p.cartes.forEach(function(c){ dos(c[0],c[1],c[2]); }); });
  /* la pioche (une vraie pile) et la défausse */
  for(var k=0;k<26;k++) dos(o.pioche[0]+(Math.random()-.5)*.025,o.pioche[1]+(Math.random()-.5)*.025,(Math.random()-.5)*.03,Y0+k*.0105);
  [[{r:'7',s:'\u2660',c:'n'},.5],[{r:'4',s:'\u2666',c:'r'},-.35],[{r:'V',s:'\u2663',c:'n'},.12],[{r:'9',s:'\u2665',c:'r'},-.08]].forEach(function(c,k){ face(c[0],o.defausse[0]+(k-1.5)*.03,o.defausse[1]+(k%2)*.04,c[1],Y0+k*.011); });
  /* les joueurs : des coqs assis, une écharpe à leur couleur, deux mains gantées */
  var gant=function(c){ return new THREE.MeshStandardMaterial({color:c,roughness:.62,envMapIntensity:.55}); };
  function manche(m,c){ var g=new THREE.Mesh(new THREE.CylinderGeometry(.034,.044,.075,28,1),gant(c)); g.rotation.x=Math.PI/2; g.position.set(0,.0,.045); g.castShadow=true; m.add(g); var b=new THREE.Mesh(new THREE.TorusGeometry(.0385,.0085,12,32),M('#FFF7EA',.7)); b.position.set(0,0,.012); b.castShadow=true; m.add(b); }
  function main(c,k,pos,rot,pose,ech){ var h=main3(gant('#F6EFE4'),k), g=new THREE.Group(); h.pose(pose); g.add(h); manche(g,c); g.position.fromArray(pos); g.rotation.set(rot[0],rot[1],rot[2],'YXZ'); g.scale.setScalar(ech||9.4); G.add(g); return g; }
  o.autres.forEach(function(p){
    var c=tb3Coq(); c.scale.setScalar(p.t); c.position.set(p.x,p.y,p.z); c.rotation.y=p.ry; G.add(c);
    c.traverse(function(q){ if(q.isMesh) q.castShadow=true; });
    var e=new THREE.Mesh(new THREE.TorusGeometry(.155,.045,14,40),gant(p.c)); e.scale.set(1,1,1.25); e.rotation.x=Math.PI/2; e.position.set(.0,.1,0); c.cou.add(e); if(p.pench) c.cou.rotation.z=p.pench; if(p.tourne) c.tete.rotation.y=p.tourne; if(p.bec&&c.bec) c.bec.rotation.z=-p.bec;
    p.mains.forEach(function(m){ main(p.c,m[0],m[1],m[2],m[3]); });
    /* le prénom, en plaque de laiton sur le bord de la table */
    var cv=document.createElement('canvas'); cv.width=512; cv.height=128; var q=cv.getContext('2d'); q.fillStyle=p.c; q.beginPath(); q.roundRect(4,4,504,120,60); q.fill(); q.fillStyle='#0E1326'; q.font='800 78px "Bricolage Grotesque",sans-serif'; q.textAlign='center'; q.textBaseline='middle'; q.fillText(p.n,256,68); var tx=new THREE.CanvasTexture(cv); tx.colorSpace=THREE.SRGBColorSpace; tx.anisotropy=8;
    var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,transparent:true,depthTest:false})); sp.scale.set(p.pl[3]||1.5,(p.pl[3]||1.5)/4,1); sp.position.set(p.pl[0],p.pl[1],p.pl[2]); sp.renderOrder=20; G.add(sp);
  });
  /* ma main tire une carte de la pioche vers moi */
  (o.mesMains||[]).forEach(function(m){ var g=main(m[0],m[1],m[2],m[3],m[4],m[5]), t=m[6]; if(!t) return;
    /* la carte passe exactement entre le pouce et l'index */
    G.updateMatrixWorld(true); var os=g.children[0].os, a=new THREE.Vector3(), b=new THREE.Vector3(); os[4].getWorldPosition(a); os[9].getWorldPosition(b); a.add(b).multiplyScalar(.5); G.worldToLocal(a);
    var c=carte(t.f,0,0,0,0,undefined,0); c.rotation.set(t.r[0],t.r[1],t.r[2],'YXZ'); c.position.copy(a).sub(new THREE.Vector3(t.coin[0]*.648,t.coin[1]*.936,0).applyEuler(c.rotation)); });
  /* une carte de ma rangée soulevée par un bord */
  (o.levees||[]).forEach(function(c){ var m=carte(c.f,0,0,0,0,undefined,0), q=new THREE.Group(); G.remove(m); q.add(m); m.position.set(0,.468,0); m.rotation.set(0,0,0); q.position.set(c.p[0],Y0+.01,c.p[1]); q.rotation.set(-Math.PI/2+c.a,c.ry||0,0,'YXZ'); G.add(q); });
  /* le coup sur la table : des ondes, et le cri */
  if(o.coup){ [[.55,.05,.95],[1.05,.035,.6],[1.6,.022,.32]].forEach(function(k){ var g=new THREE.RingGeometry(k[0],k[0]+k[1]*2.4,72); g.rotateX(-Math.PI/2); var m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:'#FFC95A',transparent:true,opacity:k[2],depthWrite:false})); m.position.set(o.coup[0],Y0+.012,o.coup[1]); G.add(m); });
    var pl=new THREE.PointLight('#FFB347',9,5,1.6); pl.position.set(o.coup[0],.7,o.coup[1]); G.add(pl); }
  if(o.cri){ var cv=document.createElement('canvas'); cv.width=1024; cv.height=420; var q=cv.getContext('2d'); q.font='800 330px "Bricolage Grotesque",sans-serif'; q.textAlign='center'; q.textBaseline='middle'; q.lineJoin='round'; q.lineWidth=46; q.strokeStyle='#A82D22'; q.strokeText('COQ !',512,215); q.fillStyle='#FFF3E0'; q.fillText('COQ !',512,215);
    var tx=new THREE.CanvasTexture(cv); tx.colorSpace=THREE.SRGBColorSpace; var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,transparent:true,depthTest:false,rotation:.07})); sp.scale.set(o.cri[3],o.cri[3]*.41,1); sp.position.set(o.cri[0],o.cri[1],o.cri[2]); sp.renderOrder=30; G.add(sp); }
  /* une lanterne au-dessus de la table */
  var l=new THREE.SpotLight('#FFD9A0',o.lampe||230,26,.62,.75,1.7); l.position.set(-1.2,9.5,2.2); l.target.position.set(0,0,-.4); l.castShadow=true; l.shadow.mapSize.set(2048,2048); l.shadow.bias=-.0004; l.shadow.normalBias=.02; l.shadow.radius=5; G.add(l); G.add(l.target);
  sc.cle.intensity=o.cle===undefined?.55:o.cle; sc.contre.intensity=1.6;
  sc.aube=sc.aubeV=o.heure;
};
window.__conceptVoir=function(o){
  var sc=MN3, C=sc.cam; tb3Tailles(sc); sc.temps=o.T||3; if(sc.uCiel){ sc.uCiel.t.value=sc.temps; sc.uCiel.a.value=o.heure; } if(sc.uMer){ sc.uMer.t.value=sc.temps; sc.uMer.a.value=o.heure; }
  try{ sc.aubeV=sc.aube=o.heure; tb3PasCiel(sc,.016,sc.temps); sc.aube=o.heure; mn3PasDecor(sc,.016,sc.temps); }catch(e){}
  sc.cle.intensity=o.cle===undefined?.55:o.cle;
  C.clearViewOffset(); C.fov=o.fov; C.aspect=sc.w/sc.h; C.position.fromArray(o.oeil); C.lookAt(o.vers[0],o.vers[1],o.vers[2]); if(o.roulis) C.rotateZ(o.roulis); C.updateProjectionMatrix(); C.updateMatrixWorld(true);
  sc.r.shadowMap.needsUpdate=true; tb3Rendre(sc); tb3Rendre(sc);
};
