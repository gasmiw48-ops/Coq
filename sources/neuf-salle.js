/* ============================================================
   LA TABLE DE JEU EN 3D (jeu en ligne)
   Une table ovale de noyer au-dessus de l'eau, au Vieux-Port. Chacun a ses
   cartes debout sur un chevalet ; les adversaires sont des coqs perchés sur
   leur colonne, ils prennent les cartes avec le bec.
   Les règles restent dans coqmoteur.js et les clics dans enligne.js : ici on
   montre l'état de la table et on traduit les gestes. Formes : 3d/salle.bin
   (sculptées par refonte3d/salle.py), figures : 3d/figures.webp.
   ============================================================ */
/* ?salle=0 : l'ancienne table, pour comparer ou dépanner */
var SA_ESSAI=!/[?&]salle=0/.test(location.search);
var SA={W:.45,H:.65,E:.009,Y:2.1,p:null,ok:false,non:!SA_ESSAI,t0:0,doigt:null,attente:null,NC:7,NL:8,DOS:54};
var SA_INC=.628; /* penchant des cartes sur leur chevalet */

/* ---------- chargement ---------- */
function n3ChargerSalle(){
  return SA.p||(SA.p=n3Charger().then(function(ok){ if(!ok) throw new Error('nouvelle 3D absente'); return Promise.all([n3Paquet('salle.bin'),n3Leger(),n3Image('figures.webp'),saPolice()]); }).then(saDessiner).then(function(){ SA.ok=true; if(EL.ouvert) renderEL(); return true; },function(e){ SA.non=true; if(window.console) console.info('table de jeu 3D absente',e&&e.message||e); if(EL.ouvert) renderEL(); return false; }));
}
function saPolice(){ return new Promise(function(ok){ var f=false; function fin(){ if(!f){ f=true; ok(); } } setTimeout(fin,1600); try{ document.fonts.load('800 60px "Bricolage Grotesque"').then(fin,fin); }catch(e){ fin(); } }); }
/* « prete », « attente » (elle arrive) ou « non » : dans ce cas l'ancienne table prend la place */
function saEtat(){
  if(!n3Voulu()||SA.non||N3.etat==='non'||N3.etat==='lourd'||T3.etat==='non') return 'non'; if(SA.ok&&n3Pret()) return 'prete';
  if(!SA.t0){ SA.t0=Date.now(); setTimeout(function(){ if(EL.ouvert&&!SA.ok) renderEL(); },10100); } n3ChargerSalle(); return Date.now()-SA.t0>10000?'non':'attente';
}

/* les images de l'accueil, du salon et du bilan */
function saImage(n){ return N3_FI[n+'.webp']||'3d/'+n+'.webp'; }
function saPortrait(j){ return saImage('pq-'+saNumero(j)); }
/* la photo du compte ; en attendant, le portrait de son coq */
function saPhoto(j){ return j.photo||saPortrait(j); }
/* une petite carte à plat, découpée dans les vraies faces ; tant qu'elles ne sont pas dessinées, l'ancienne */
function saMini(c){ if(!SA.mini) return elCarte(c,'mini'); var i=saCase(c); return '<i class="sa-mini" style="background-position:'+(i%SA.NC)/(SA.NC-1)*100+'% '+Math.floor(i/SA.NC)/(SA.NL-1)*100+'%"></i>'; }
function saVignettes(c){ try{ var p=document.createElement('canvas'); p.width=SA.NC*96; p.height=SA.NL*139; p.getContext('2d').drawImage(c,0,0,p.width,p.height); p.toBlob(function(b){ if(!b) return; document.documentElement.style.setProperty('--sa-cartes','url("'+URL.createObjectURL(b)+'")'); SA.mini=true; },'image/jpeg',.9); }catch(e){} }

/* ---------- le jeu de cartes : toutes les faces dans une seule image ---------- */
function saCase(c){ if(!c) return SA.DOS; if(c.r==='J') return 52; if(c.r==='E') return 53; return COQ_RANGS.indexOf(c.r)*4+['\u2660','\u2665','\u2666','\u2663'].indexOf(c.s); }
function saSigne(x,s,X,Y,t){ /* pique, coeur, carreau, trèfle, dessinés au trait : pareils sur tous les téléphones */
  x.save(); x.translate(X,Y); x.scale(t/100,t/100); x.beginPath();
  if(s==='\u2665'){ x.moveTo(0,46); x.bezierCurveTo(-60,4,-50,-46,-24,-46); x.bezierCurveTo(-8,-46,0,-34,0,-24); x.bezierCurveTo(0,-34,8,-46,24,-46); x.bezierCurveTo(50,-46,60,4,0,46); }
  else if(s==='\u2666'){ x.moveTo(0,-52); x.quadraticCurveTo(14,-20,38,0); x.quadraticCurveTo(14,20,0,52); x.quadraticCurveTo(-14,20,-38,0); x.quadraticCurveTo(-14,-20,0,-52); }
  else if(s==='\u2660'){ x.moveTo(0,-50); x.bezierCurveTo(12,-26,46,-10,46,16); x.bezierCurveTo(46,38,18,40,6,24); x.quadraticCurveTo(8,42,20,50); x.lineTo(-20,50); x.quadraticCurveTo(-8,42,-6,24); x.bezierCurveTo(-18,40,-46,38,-46,16); x.bezierCurveTo(-46,-10,-12,-26,0,-50); }
  else if(s==='\u2663'){ x.arc(0,-24,22,0,7); x.moveTo(46,12); x.arc(24,12,22,0,7); x.moveTo(-2,12); x.arc(-24,12,22,0,7); x.moveTo(-8,-8); x.lineTo(8,-8); x.quadraticCurveTo(6,36,20,50); x.lineTo(-20,50); x.quadraticCurveTo(-6,36,-8,-8); }
  else { for(var k=0;k<10;k++){ var r=k%2?21:50, a=-Math.PI/2+k*Math.PI/5; x[k?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a)); } x.closePath(); }
  x.fill(); x.restore();
}
function saRond(x,X,Y,w,h,r){ x.beginPath(); x.moveTo(X+r,Y); x.arcTo(X+w,Y,X+w,Y+h,r); x.arcTo(X+w,Y+h,X,Y+h,r); x.arcTo(X,Y+h,X,Y,r); x.arcTo(X,Y,X+w,Y,r); x.closePath(); }
function saFace(x,i){ /* une face dans une case de 292 x 422 */
  var w=292, h=422, g, fig=N3.img.figures, r=i<52?COQ_RANGS[i>>2]:i===52?'J':i===53?'E':'', s=i<52?['\u2660','\u2665','\u2666','\u2663'][i&3]:'', rouge=(i&3)===1||(i&3)===2, c=i===52?'#7A2BC4':i===53?'#C98200':rouge?'#CE1126':'#161B38', pol='"Bricolage Grotesque","Arial Narrow",Arial,sans-serif';
  g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,'#FFFDF6'); g.addColorStop(1,'#F5EAD3'); x.fillStyle=g; x.fillRect(0,0,w,h);
  if(i===54){ x.save(); saRond(x,9,9,w-18,h-18,20); x.clip(); x.drawImage(fig,8*280,0,280,416,7,7,w-14,h-14); x.restore(); return; }
  var k=r==='V'||r==='D'||r==='R'?({V:0,D:2,R:4}[r]+(rouge?1:0)):i===52?6:i===53?7:-1;
  function coin(){ var X=39, n=r==='J'?'J':r; x.fillStyle=c; x.textAlign='center'; x.textBaseline='middle'; if(i===53){ saSigne(x,'*',X,50,62); return; } x.font='800 condensed '+(n==='10'?64:76)+'px '+pol; x.save(); x.translate(X,48); if(n==='10') x.scale(.82,1); x.fillText(n,0,0); x.restore(); if(s) saSigne(x,s,X,106,44); else if(i===52) saSigne(x,'*',X,104,38); }
  if(k>=0){
    x.save(); saRond(x,13,13,w-26,h-26,22); x.clip(); x.drawImage(fig,k*280,0,280,416,10,5,w-20,h-10); x.restore(); x.strokeStyle='#C99A3C'; x.lineWidth=3; saRond(x,13,13,w-26,h-26,22); x.stroke();
    [0,1].forEach(function(b){ x.save(); if(b){ x.translate(w,h); x.rotate(Math.PI); } x.fillStyle='#FFFBF0'; x.beginPath(); x.moveTo(0,0); x.lineTo(78,0); x.lineTo(78,112); x.quadraticCurveTo(78,142,48,142); x.lineTo(0,142); x.closePath(); x.fill(); x.strokeStyle='#C99A3C'; x.lineWidth=3; x.beginPath(); x.moveTo(78,13); x.lineTo(78,112); x.quadraticCurveTo(78,142,48,142); x.lineTo(13,142); x.stroke(); coin(); x.restore(); }); return;
  }
  x.strokeStyle='rgba(201,154,60,.55)'; x.lineWidth=2.4; saRond(x,10,10,w-20,h-20,20); x.stroke();
  [0,1].forEach(function(b){ x.save(); if(b){ x.translate(w,h); x.rotate(Math.PI); } coin(); x.restore(); });
  var n=r==='A'?1:Number(r), pts=PIPS[n]||[]; g=x.createLinearGradient(0,60,0,h-60); g.addColorStop(0,rouge?'#E8243A':'#2C3560'); g.addColorStop(1,rouge?'#B00C1E':'#0D1026'); x.fillStyle=g;
  if(n===1){ x.save(); x.strokeStyle='rgba(201,154,60,.7)'; x.lineWidth=3; for(var a=0;a<24;a++){ x.beginPath(); x.moveTo(w/2+82*Math.cos(a*Math.PI/12),h/2+82*Math.sin(a*Math.PI/12)); x.lineTo(w/2+(a%2?94:104)*Math.cos(a*Math.PI/12),h/2+(a%2?94:104)*Math.sin(a*Math.PI/12)); x.stroke(); } x.restore(); saSigne(x,s,w/2,h/2,128); return; }
  pts.forEach(function(p){ var X=w*(.5+(p[0]-.5)*(n>3?.88:.8)), Y=h*(.5+(p[1]-.5)*(n>8?1.13:1.02)); x.save(); x.translate(X,Y); if(p[1]>.55) x.rotate(Math.PI); saSigne(x,s,0,0,n>8?47:n>6?52:62); x.restore(); });
}
function saDessiner(){
  var c=document.createElement('canvas'), x, i=0; c.width=SA.NC*292; c.height=SA.NL*422; x=c.getContext('2d'); x.fillStyle='#FBF4E4'; x.fillRect(0,0,c.width,c.height);
  return new Promise(function(ok,non){ (function tranche(){ try{ for(var k=0;k<5&&i<55;k++,i++){ x.save(); x.translate((i%SA.NC)*292,Math.floor(i/SA.NC)*422); x.beginPath(); x.rect(0,0,292,422); x.clip(); saFace(x,i); x.restore(); } }catch(e){ return non(e); }
    if(i<55) setTimeout(tranche,0); else { var t=N3.tex.cartes=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.flipY=false; t.anisotropy=8; t.generateMipmaps=true; t.minFilter=THREE.LinearMipmapLinearFilter; saVignettes(c); ok(); } })(); });
}
/* une carte aux coins ronds : dessus, dessous et tranche ; toutes les cartes de la table se dessinent d'un coup */
function saGeoCarte(){
  var W=SA.W/2, H=SA.H/2, r=.036, z=SA.E/2, B=[], P=[], N=[], U=[], C=[], I=[], k, i, n; [[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]].forEach(function(q){ for(i=0;i<6;i++){ var a=(q[2]+i/5)*Math.PI/2; B.push([q[0]*(W-r)+r*Math.cos(a),q[1]*(H-r)+r*Math.sin(a),Math.cos(a),Math.sin(a)]); } }); n=B.length;
  for(k=0;k<2;k++){ var b=P.length/3, s=k?-1:1; P.push(0,0,s*z); N.push(0,0,s); U.push(.5,.5); C.push(k); B.forEach(function(p){ P.push(p[0],p[1],s*z); N.push(0,0,s); U.push(.5+s*p[0]/SA.W,.5+p[1]/SA.H); C.push(k); }); for(i=0;i<n;i++){ var j=(i+1)%n; if(k) I.push(b,b+1+j,b+1+i); else I.push(b,b+1+i,b+1+j); } }
  var e=P.length/3; B.forEach(function(p){ [z,-z].forEach(function(h){ P.push(p[0],p[1],h); N.push(p[2],p[3],0); U.push(.5,.5); C.push(2); }); }); for(i=0;i<n;i++){ var q=(i+1)%n; I.push(e+i*2,e+i*2+1,e+q*2,e+q*2,e+i*2+1,e+q*2+1); }
  var g=new THREE.BufferGeometry(), F=THREE.Float32BufferAttribute; g.setAttribute('position',new F(P,3)); g.setAttribute('normal',new F(N,3)); g.setAttribute('uv',new F(U,2)); g.setAttribute('aCote',new F(C,1)); g.setIndex(I); return g;
}
function saMatCarte(){
  var m=new THREE.MeshPhysicalMaterial({color:'#EFEAE2',roughness:.52,metalness:0,clearcoat:.22,clearcoatRoughness:.24,envMapIntensity:.34,specularIntensity:.45}), u={tCa:{value:N3.tex.cartes}};
  m.onBeforeCompile=function(s){ s.uniforms.tCa=u.tCa; s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aCote,aFace;attribute vec4 aLum;attribute vec2 aMo;varying vec2 vUc,vMo;varying float vCo,vFa;varying vec4 vLu;').replace('#include <begin_vertex>','#include <begin_vertex>\nvUc=uv;vCo=aCote;vFa=aFace;vLu=aLum;vMo=aMo;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D tCa;varying vec2 vUc,vMo;varying float vCo,vFa;varying vec4 vLu;').replace('#include <map_fragment>','if(vCo<1.5){float id=vCo<.5?floor(vFa+.01):54.;vec2 ce=vec2(mod(id,7.),floor(id/7.+.01));diffuseColor.rgb*=textureGrad(tCa,(ce+vec2(clamp(vUc.x,.004,.996),1.-clamp(vUc.y,.004,.996)))/vec2(7.,8.),dFdx(vec2(vUc.x,-vUc.y))/vec2(7.,8.),dFdy(vec2(vUc.x,-vUc.y))/vec2(7.,8.)).rgb;}else diffuseColor.rgb*=vec3(.93,.86,.70);')
      .replace('#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replace(/receiveShadow/g,'(receiveShadow&&vMo.y>.01)')).replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directDiffuse*=1.-.38*vMo.x;reflectedLight.directSpecular*=.22;clearcoatSpecularDirect*=.22;').replace('#include <emissivemap_fragment>','if(vLu.a>0.){vec2 bo=min(vUc,1.-vUc)*vec2(.45,.65);float b=vCo<1.5?1.-smoothstep(.0,.045,min(bo.x,bo.y)):1.;totalEmissiveRadiance+=vLu.rgb*vLu.a*(.02+1.9*b)+diffuseColor.rgb*vLu.a*.20;}'); s.fragmentShader=n3Alleger(s.fragmentShader).replace(/directLight\.color\*=(getShadow\(.+?\));/,'directLight.color*=mix(1.,$1,vMo.y);'); };
  m.customProgramCacheKey=function(){ return 'sacarte'; }; return m;
}

/* ---------- le plan de table : téléphone debout ou écran large, de 1 à 7 adversaires ---------- */
/* chaque place : chevalet x, z, tourné de a, à l'échelle e ; colonne du coq X, Z, échelle S, hauteur de son plateau */
var SA_TEL={1:[[0,-2.75,0,1,0,-4.75,0.92,1.4]],2:[[-1.08,-2.55,0.2,0.86,-1.18,-4.55,0.8,1.24],[1.08,-2.55,-0.2,0.86,1.18,-4.55,0.8,1.24]],3:[[-1.2,-1.64,0.46,0.8,-1.78,-3.35,0.68,0.94],[0,-3.02,0,0.8,0,-4.75,0.72,1.16],[1.2,-1.64,-0.46,0.8,1.78,-3.35,0.68,0.94]],4:[[-1.3,-1.24,0.54,0.6,-1.86,-2.95,0.54,0.96],[-0.63,-3.02,0.1,0.58,-0.7,-4.7,0.56,1.14],[0.63,-3.02,-0.1,0.58,0.7,-4.7,0.56,1.14],[1.3,-1.24,-0.54,0.6,1.86,-2.95,0.54,0.96]],5:[[-1.36,-0.92,0.6,0.5,-1.86,-2.45,0.46,0.9],[-1,-2.42,0.3,0.5,-1.26,-4.15,0.48,1.02],[0,-3.22,0,0.52,0,-5.05,0.5,1.18],[1,-2.42,-0.3,0.5,1.26,-4.15,0.48,1.02],[1.36,-0.92,-0.6,0.5,1.86,-2.45,0.46,0.9]],6:[[-1.38,-0.74,0.62,0.46,-1.9,-2.1,0.42,0.86],[-1.22,-2.05,0.4,0.46,-1.6,-3.75,0.44,0.98],[-0.52,-3.1,0.12,0.46,-0.62,-5,0.46,1.14],[0.52,-3.1,-0.12,0.46,0.62,-5,0.46,1.14],[1.22,-2.05,-0.4,0.46,1.6,-3.75,0.44,0.98],[1.38,-0.74,-0.62,0.46,1.9,-2.1,0.42,0.86]],7:[[-1.4,-0.62,0.62,0.42,-1.79,-1.8,0.38,0.84],[-1.34,-1.76,0.46,0.42,-1.8,-3.25,0.4,0.94],[-0.88,-2.8,0.24,0.42,-1.1,-4.65,0.42,1.06],[0,-3.38,0,0.44,0,-5.4,0.44,1.2],[0.88,-2.8,-0.24,0.42,1.1,-4.65,0.42,1.06],[1.34,-1.76,-0.46,0.42,1.8,-3.25,0.4,0.94],[1.4,-0.62,-0.62,0.42,1.79,-1.8,0.38,0.84]]};
var SA_PC={1:[[0,-2,0,1.05,0,-4.1,1,1.58]],2:[[-1.62,-1.85,0.2,1,-1.8,-4,0.95,1.48],[1.62,-1.85,-0.2,1,1.8,-4,0.95,1.48]],3:[[-2.72,-0.95,0.55,0.98,-4.1,-2.95,0.92,1.28],[0,-2.12,0,0.98,0,-4.1,0.94,1.5],[2.72,-0.95,-0.55,0.98,4.1,-2.95,0.92,1.28]],4:[[-3.05,-0.55,0.66,0.92,-4.75,-2.2,0.84,1.1],[-1.22,-2,0.16,0.92,-1.55,-4.2,0.86,1.4],[1.22,-2,-0.16,0.92,1.55,-4.2,0.86,1.4],[3.05,-0.55,-0.66,0.92,4.75,-2.2,0.84,1.1]],5:[[-3.18,-0.3,0.72,0.86,-5,-1.85,0.76,0.98],[-1.98,-1.62,0.34,0.86,-2.75,-3.7,0.78,1.22],[0,-2.22,0,0.88,0,-4.5,0.8,1.36],[1.98,-1.62,-0.34,0.86,2.75,-3.7,0.78,1.22],[3.18,-0.3,-0.72,0.86,5,-1.85,0.76,0.98]],6:[[-3.24,-0.12,0.76,0.78,-5.05,-1.45,0.68,0.93],[-2.42,-1.28,0.46,0.78,-3.6,-3.2,0.7,1.1],[-0.9,-2.12,0.12,0.78,-1.25,-4.5,0.72,1.26],[0.9,-2.12,-0.12,0.78,1.25,-4.5,0.72,1.26],[2.42,-1.28,-0.46,0.78,3.6,-3.2,0.7,1.1],[3.24,-0.12,-0.76,0.78,5.05,-1.45,0.68,0.93]],7:[[-3.28,0.02,0.8,0.72,-5,-1.25,0.6,0.88],[-2.7,-1.02,0.54,0.72,-4.1,-2.8,0.63,1.03],[-1.52,-1.86,0.24,0.72,-2.25,-4.2,0.66,1.17],[0,-2.22,0,0.74,0,-4.8,0.68,1.27],[1.52,-1.86,-0.24,0.72,2.25,-4.2,0.66,1.17],[2.7,-1.02,-0.54,0.72,4.1,-2.8,0.63,1.03],[3.28,0.02,-0.8,0.72,5,-1.25,0.6,0.88]]};
function saPlaces(sc,n){ if(sc.aer) return saPlacesHaut(sc,n); var T=sc.tel?SA_TEL:SA_PC; return T[Math.max(1,Math.min(7,n))]; }
function saQ(){ return new THREE.Quaternion(); }
var SA_X=null, SA_YY=null, SA_ZZ=null;
function saAxes(){ if(SA_X) return; SA_X=new THREE.Vector3(1,0,0); SA_YY=new THREE.Vector3(0,1,0); SA_ZZ=new THREE.Vector3(0,0,1); SA.demi=saQ().setFromAxisAngle(SA_YY,Math.PI); }
/* une carte sur un chevalet */
function saPoseSlot(ch,i,n,face,haut){
  if(N3.sSalle&&N3.sSalle.aer) return saPoseHaut(ch,i,n,face,haut);
  var pas=n>4?2.26/n:.565, dx=(i-(n-1)/2)*pas, e=ch.e, h=(haut||0), y=.288+h*Math.cos(SA_INC), z=-.157-h*Math.sin(SA_INC)+(n>4?i*.012:0), c=Math.cos(ch.a), s=Math.sin(ch.a), q=saQ().setFromAxisAngle(SA_YY,ch.a).multiply(saQ().setFromAxisAngle(SA_X,-SA_INC)); if(!face) q.multiply(SA.demi);
  return {p:new THREE.Vector3(ch.x+(dx*c+z*s)*e,SA.Y+y*e,ch.z+(-dx*s+z*c)*e),q:q,s:e};
}
/* une carte dans le sabot : côté pioche (-1) ou défausse (1), k-ième de la pile */
function saPoseTas(sc,cote,k,ep,dx,dy,r,face){
  if(sc.aer) return saPoseTasHaut(sc,cote,k,ep,dx,dy,r,face);
  var S=N3.info.salle.sabot, i=S.inc, e=sc.sabotE, zn=.0-.012+SA.E/2+k*ep, y=S.uy+(dy||0), q=saQ().setFromAxisAngle(SA_X,-(Math.PI/2-i)); q.multiply(saQ().setFromAxisAngle(SA_ZZ,r||0)); if(!face) q.multiply(SA.demi);
  return {p:new THREE.Vector3((cote*S.ux+(dx||0))*e,SA.Y+(.055+(y+S.h/2)*Math.sin(i)+zn*Math.cos(i))*e,sc.sabotZ+(-(y*Math.cos(i))+zn*Math.sin(i))*e),q:q,s:e};
}

/* une carte du marché, à plat entre le plateau et ma main */
function saPoseMarche(sc,i){
  var e=sc.aer?sc.sabotE*(sc.tel?.60:.62):.62, z=sc.aer?sc.sabotZ+(sc.tel?.50*sc.sabotE+.47*e+.06:0):sc.sabotZ+1.05, x=(i-1)*(SA.W*1.16)*e, q=saQ().setFromAxisAngle(SA_X,-Math.PI/2);
  if(sc.aer&&!sc.tel){ x=1.02*sc.sabotE+(.62+i*SA.W*1.14)*e; z=sc.sabotZ; } if(!sc.aer) q=saQ().setFromAxisAngle(SA_X,-(Math.PI/2-.34));
  return {p:new THREE.Vector3(x,SA.Y+(sc.aer?.05:.16),z),q:q,s:e};
}
/* ---------- la scène ---------- */
function saScene(boite){
  saAxes(); var sc=n3Scene(boite,{y:SA.Y,h:6,l:5,p:.3,g:SA.Y,pied:.01}), g=sc.g, i; sc.salle=sc.sansReflet=true; sc.pil[0].z=0; N3.sSalle=sc; sc.c={}; sc.adv={}; sc.bul=[]; sc.on=[]; sc.sec=0; sc.tel=null; sc.sabotZ=0; sc.sabotE=1;
  var s=sc.cle.shadow.camera; s.left=-5.4; s.right=5.4; s.top=5; s.bottom=-5; s.updateProjectionMatrix(); sc.cle.position.set(-4.6,SA.Y+9.4,5.2); sc.cle.shadow.mapSize.set(1536,1536);
  sc.lampe={value:new THREE.Vector4(0,0,0,0)}; sc.matB=n3Matiere({lampe:sc.lampe}); sc.matC=n3Matiere({mer:true});
  function pose(nom,m,om){ var o=new THREE.Mesh(n3Geo(nom),m||sc.matB); o.receiveShadow=true; o.castShadow=om!==false; g.add(o); return o; }
  sc.tables={tel:pose('sa_table_tel'),pc:pose('sa_table_pc')}; sc.sabot=pose('sa_sabot'); sc.lant=new THREE.Group(); g.add(sc.lant); var l=pose('sa_lanterne'); sc.lant.add(l); sc.flamme=new THREE.Mesh(n3Geo('sa_lanterne_e'),n3FruitLueur()); sc.lant.add(sc.flamme); sc.verreL=new THREE.Mesh(n3Geo('sa_lanterne_v'),n3FruitVerre(sc)); sc.verreL.renderOrder=3; sc.lant.add(sc.verreL);
  sc.moi=saChevalet(sc); /* mon chevalet */
  /* toutes les cartes en un seul dessin */
  var N=130, geo=saGeoCarte(), M=sc.cartes3=new THREE.InstancedMesh(geo,saMatCarte(),N); geo.setAttribute('aFace',new THREE.InstancedBufferAttribute(new Float32Array(N).fill(54),1)); geo.setAttribute('aLum',new THREE.InstancedBufferAttribute(new Float32Array(N*4),4)); geo.setAttribute('aMo',new THREE.InstancedBufferAttribute(new Float32Array(N*2),2)); M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); M.frustumCulled=false; M.castShadow=M.receiveShadow=true; M.count=0; M.renderOrder=-4; sc.monde.add(M); /* les cartes d'abord, la table ensuite : on ne peint pas ce qu'elles cachent */ sc.tables.tel.renderOrder=sc.tables.pc.renderOrder=2;
  /* l'onde du toc toc, le halo de la défausse */
  sc.onde=new THREE.Mesh(new THREE.PlaneGeometry(2.4,2.4),new THREE.MeshBasicMaterial({map:saAnneau(),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending})); sc.onde.rotation.x=-Math.PI/2; sc.onde.position.y=.02; g.add(sc.onde);
  sc.hal=new THREE.Sprite(new THREE.SpriteMaterial({map:tb3Halo('#FFC45A'),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending})); sc.hal.scale.set(1.5,1.5,1); g.add(sc.hal);
  sc.cadre3=function(){ saCadre(sc); }; sc.camera3=function(T){ saCamera(sc,T); saTransition(sc); }; sc.pas3=function(dt,T){ saPas(sc,dt,T); }; return sc;
}
function saAnneau(){ if(SA.ann) return SA.ann; var c=document.createElement('canvas'), x=c.getContext('2d'), g; c.width=c.height=256; g=x.createRadialGradient(128,128,60,128,128,128); g.addColorStop(0,'rgba(255,190,80,0)'); g.addColorStop(.55,'rgba(255,190,80,.16)'); g.addColorStop(.80,'rgba(255,214,130,.75)'); g.addColorStop(.86,'rgba(255,244,214,1)'); g.addColorStop(.92,'rgba(255,200,100,.45)'); g.addColorStop(1,'rgba(255,190,80,0)'); x.fillStyle=g; x.fillRect(0,0,256,256); SA.ann=new THREE.CanvasTexture(c); SA.ann.colorSpace=THREE.SRGBColorSpace; return SA.ann; }
function saChevalet(sc,coul){ var G=new THREE.Group(), m=new THREE.Mesh(n3Geo('sa_chevalet'),sc.matB), n=new THREE.Mesh(n3Geo('sa_neon'),n3Lumiere(coul||'#FFC45A',1)); m.castShadow=m.receiveShadow=true; G.add(m); G.add(n); sc.g.add(G); return {G:G,m:m,neon:n,x:0,z:0,a:0,e:1,feu:0}; }
function saPlacer(ch,p){ ch.x=p[0]; ch.z=p[1]; ch.a=p[2]; ch.e=p[3]; ch.G.position.set(p[0],0,p[1]); ch.G.rotation.y=p[2]; ch.G.scale.setScalar(p[3]); }
/* la couleur d'un joueur donne son coq : le même plumage et la même écharpe sur tous les téléphones */
function saNumero(j){ return Math.max(0,COQ_COULEURS.indexOf(j.coul)); }
/* un adversaire : sa colonne à son nom, son coq, son écharpe */
function saAdversaire(sc,j,k){
  var G=new THREE.Group(), A={id:j.id,G:G,k:k,r0:k*2.1+.7,e:{}}, m=A.corps3=new THREE.Mesh(n3Geo('col_corps'),sc.matC); m.receiveShadow=true; m.renderOrder=4; G.add(m); A.neon=new THREE.Mesh(n3Geo('col_neon'),n3Lumiere(j.coul,2)); A.gelee=new THREE.Mesh(n3Geo('col_gelee'),n3Lumiere(j.coul,.4)); G.add(A.neon); G.add(A.gelee);
  var q=n3Mot(j.nom), t=Math.min(.30,1.36/q.l); A.nom=new THREE.Mesh(q.g,n3Matiere({})); A.nom.material.userData.u.uEc.value=.10; A.nom.scale.setScalar(t); A.nom.position.set(0,.615,MN3_P/2+.034); G.add(A.nom);
  A.face=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.22),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false})); A.face.position.set(0,.366,MN3_P/2+.03); G.add(A.face);
  var q3=A.coq=n3Coq(sc), d=N3.f.coq_corps, P=d.piv, ix={}; d.noms.forEach(function(n,i){ ix[n]=i; }); n3Robe(q3,saNumero(j)); q3.scale.setScalar(1.36); q3.position.y=1.27; G.add(q3);
  var me=n3Matiere({}); me.userData.u.uTe.value.set(n3Franc(j.coul)); var ec=A.echarpe=new THREE.Mesh(n3Geo('sa_echarpe'),me), pc=P[ix.cou]; ec.position.set(-pc[0],-pc[1],-pc[2]); q3.cou.add(ec);
  var pt=P[ix.tete], cr=A.cour=new THREE.Mesh(n3Geo('sa_couronne'),sc.matB); cr.scale.setScalar(.60); cr.position.set(.222-pt[0],1.085-pt[1],-pt[2]); cr.rotation.z=-.10; cr.visible=false; q3.tete.add(cr);
  var et=A.etoile=new THREE.Mesh(n3Geo('sa_etoile'),sc.matB); et.visible=false; et.position.y=3.35; et.scale.setScalar(1.5); G.add(et);
  sc.g.add(G); A.ch=saChevalet(sc,j.coul); return A;
}
function saAdvPlacer(sc,A,p){ if(sc.aer){ saAdvPlacerHaut(sc,A,p); return; } p=p.slice(); p[3]*=.90; A.plqG=null; A.S=p[6]; A.x=p[4]; A.z=p[5]; A.haut=p[7]||.62; A.G.position.set(p[4],A.haut-1.26*p[6],p[5]); A.G.scale.setScalar(p[6]); A.G.rotation.y=Math.atan2(-p[4],7.5-p[5])*.55; saPlacer(A.ch,p); }
function saEcrire(A,txt,vif){
  if(A.txt===txt+vif) return; A.txt=txt+vif; var t=A.toile; if(!t){ t=A.toile=document.createElement('canvas'); t.width=720; t.height=106; A.tex=new THREE.CanvasTexture(t); A.tex.colorSpace=THREE.SRGBColorSpace; A.tex.anisotropy=8; A.face.material.map=A.tex; A.face.material.needsUpdate=true; }
  var x=t.getContext('2d'); x.clearRect(0,0,720,106); x.textAlign='center'; x.textBaseline='middle'; x.fillStyle=vif?'#FFD98A':'#F6E9D0'; x.font='700 84px "Atkinson Hyperlegible","Segoe UI",sans-serif'; x.fillText(txt,360,56); A.tex.needsUpdate=true;
}
/* ---------- la caméra : assis à sa place ---------- */
function saCadre(sc){
  tb3Tailles(sc); var r=sc.w/sc.h, tel=r<1.08; sc.cam.aspect=r; var ht=saVue()==='haut'; if(sc.tel!==tel||sc.aer!==ht){ sc.tel=tel; sc.aer=ht; sc.planN=-1; sc.tasM=null; } saMontrer(sc);
  if(ht){ saCadreHaut(sc); if(EL.etat) saSync(EL.etat,EL.moi); saDetails(sc); return; }
  sc.tables.tel.visible=tel; sc.tables.pc.visible=!tel; sc.sabotZ=tel?.04:-.02; sc.sabotE=tel?1.16:1.08; sc.sabot.position.z=sc.sabotZ; sc.sabot.scale.setScalar(sc.sabotE); sc.lant.position.set(tel?-1.22:-2.05,0,tel?1.12:2.45); sc.lant.scale.setScalar(tel?.78:.80); sc.hal.position.set(.345,.45,sc.sabotZ);
  saPlacer(sc.moi,tel?[0,3.40,0,.95]:[0,2.02,0,1.0]);
  /* quatre cartes doivent tenir en largeur : on élargit le champ sur les écrans très étroits */
  var f=tel?2*Math.atan(Math.max(.470,1.185/(4.62*r)))*180/Math.PI:2*Math.atan(Math.max(.384,.655/r))*180/Math.PI; sc.cam.fov=sc.fovA=Math.min(68,f); sc.vue3=tel?{y:3.02,z:7.25,p:.352}:{y:2.45,z:7.35,p:.185}; sc.cam.near=.3; sc.cam.updateProjectionMatrix(); if(EL.etat) saSync(EL.etat,EL.moi); saDetails(sc);
}
/* de loin, une forme se contente de moins de triangles : l'écart reste sous un demi-pixel de l'écran */
function saDetails(sc){
  if(sc.aer){ saDetailsHaut(sc); return; } var v=sc.vue3; if(!v||!sc.w) return; var H=sc.h*Math.min(sc.d||1,1.5)/(2*Math.tan(sc.cam.fov*Math.PI/360)); function px(x,y,z){ return H/Math.max(1.5,Math.hypot(x,y-v.y,z-v.z)); }
  Object.keys(sc.adv).forEach(function(k){ var A=sc.adv[k], p; if(!A.S) return; p=px(A.x,A.haut+A.S,A.z)*A.S; n3Assortir(A.corps3,'col_corps',p); n3Assortir(A.coq.peau,'coq_corps',p*1.36); n3Assortir(A.echarpe,'sa_echarpe',p*1.36); n3Assortir(A.ch.m,'sa_chevalet',px(A.ch.x,.2,A.ch.z)*A.ch.e); });
}
function saCamera(sc,T){
  if(sc.aer){ saCameraHaut(sc,T); return; }
  var C=sc.cam, v=sc.vue3, l=sc.lent?0:1, k=sc.sec; sc.sec*=.86; C.fov=sc.fovA||C.fov; C.position.set(Math.sin(T*.21)*.05*l+(sc.px||0)*.12+(k>.002?Math.sin(T*71)*k*.08:0),SA.Y+v.y+Math.sin(T*.17+1)*.025*l+(k>.002?Math.sin(T*57)*k*.06:0),v.z); var p=v.p+(sc.py||0)*.02; C.lookAt(C.position.x*.35,C.position.y-Math.tan(p)*10,C.position.z-10); var dy=sc.tel?Math.round(Math.max(0,(sc.w<350?128:112)-.155*sc.h)):0; if(dy) C.setViewOffset(sc.w,sc.h,0,dy,sc.w,sc.h); else { C.clearViewOffset(); C.updateProjectionMatrix(); } C.updateMatrixWorld(true);
}
/* plusieurs cartes côte à côte devant mes yeux, sans qu'elles se touchent : k-ième sur n, taille voulue m */
function saRang(k,n,m,y){ var sc=N3.sSalle, C=sc.cam, d=2.65; if(sc.aer) m*=Math.tan(C.fov*Math.PI/360)/(sc.tel?.47:.384); var L=Math.tan(C.fov*Math.PI/360)*d*C.aspect, s=Math.min(m,2*L*.94/(n*SA.W*1.07)); return [(k-(n-1)/2)*SA.W*1.07*s/L,y,d,s,-.10]; }
/* une place devant mes yeux : x, y de -1 à 1 dans l'image, d : distance */
function saDevant(sc,x,y,d,s,inc){
  var C=sc.cam, t=Math.tan(C.fov*Math.PI/360)*d, p=new THREE.Vector3(x*t*C.aspect,y*t,-d).applyMatrix4(C.matrixWorld), q=C.quaternion.clone(); if(inc) q.multiply(saQ().setFromAxisAngle(SA_X,inc)); return {p:p,q:q,s:s};
}

/* ============================================================
   L'ÉTAT DE LA PARTIE -> LES CARTES À LEUR PLACE
   ============================================================ */
/* le cousin du bled a sa place à table : un coq qui ne joue pas */
function saJoueurs(et){ if(!et.mains||!et.mains.cousin||et.phase==='bilan'||et.phase==='finpartie') return et.joueurs; var pris=et.joueurs.map(function(j){ return j.coul; }); return et.joueurs.concat([{id:'cousin',nom:'Le cousin',coul:COQ_COULEURS.slice().reverse().filter(function(c){ return pris.indexOf(c)<0; })[0],score:0,cousin:true}]); }
function saJ(id){ return saJoueurs(EL.etat).filter(function(j){ return j.id===id; })[0]||{id:id,nom:'',coul:COQ_COULEURS[0]}; }
/* un joker devenu une figure montre cette figure : il devient vraiment la carte */
function saFaceDe(c){ var f=c&&c.r==='J'&&c.f; return f?saCase({r:f.r,s:f.s||(f.c==='r'?'\u2665':'\u2660')}):saCase(c); }
function saSync(et,moi){
  var sc=N3.sSalle; if(!sc||sc.fini||!et||sc.tel===null) return; var J=saJoueurs(et), autres=J.filter(function(j){ return j.id!==moi; }), n=autres.length, vus={}, fin=(et.phase==='bilan'||et.phase==='finpartie')&&!!et.bilan, b=fin?et.bilan:null;
  /* on commence après moi : le tour de table se lit dans l'ordre */
  var im=J.map(function(j){ return j.id; }).indexOf(moi); if(im>=0) autres=J.slice(im+1).concat(J.slice(0,im));
  var cle=autres.map(function(j){ return j.id+j.nom+j.coul; }).join()+sc.tel+sc.aer; if(sc.aer&&saMargesBougent(sc)){ saCadreHaut(sc); sc.planN=-1; } if(sc.planN!==cle){ sc.planN=cle; var pl=saPlaces(sc,n), g={}; autres.forEach(function(j,k){ var A=sc.adv[j.id]||saAdversaire(sc,j,k); g[j.id]=A; saAdvPlacer(sc,A,pl[k]); }); Object.keys(sc.adv).forEach(function(id){ if(!g[id])saRetirer(sc,sc.adv[id]); }); sc.adv=g; saMontrer(sc); saDetails(sc); }
  if(SA.loupe&&!saLoupePossible(et,moi)) SA.loupe=null;
  var montre=et.vus&&et.vus[moi], ech=et.echange&&et.echange.u||[], dep=et.phase==='depart', d=EL.depart;
  /* l'heure de retourner les cartes : voir neuf-comptes.js */
  if(fin&&(!sc.revele||sc.revele.m!==et.manche)) saComptesDebut(sc,et); else if(!fin) saComptesFin(sc);
  function poser(c,P,o){
    var e=sc.c[c.u]; if(!e){ var q=saPoseTas(sc,-1,SA.tas||1,.0068,0,0,0,false); e=sc.c[c.u]={u:c.u,p:q.p,q:q.q,s:q.s,fc:SA.DOS,l:[0,0,0,0]}; if(SA.attente&&o.tenue){ e.p=SA.attente.p.clone(); e.q=SA.attente.q.clone(); e.s=SA.attente.s; } }
    vus[c.u]=1; saEchangee(sc,e,o); e.slot=o.slot||null; e.lieu=o.lieu; e.sel=o.sel||0; e.flotte=!!o.flotte; e.cam=o.cam||null; e.z=o.z||0;
    var face=o.face?saFaceDe(c):SA.DOS; if(face!==SA.DOS) e.fc=face; e.cache=face===SA.DOS;
    var cl=o.cle||[P.p.x,P.p.y,P.p.z,P.s,P.q.x,P.q.y,P.q.z].map(function(v){ return v.toFixed(3); }).join(); if(e.cle!==cl){ var di=e.p.distanceTo(P.p); e.cle=cl; e.hold=null; e.a={t:-(o.retard||0),d:o.duree||Math.min(.62,.26+di*.075),p:e.p.clone(),q:e.q.clone(),s:e.s,arc:o.arcMax?Math.min(o.arcMax,Math.hypot(e.p.x-P.p.x,e.p.z-P.p.z)*.42):o.arc===undefined?Math.min(.55,di*.13):o.arc}; e.but=P; if(o.son&&di>.3) saSon(o.son,(o.retard||0)*1000,P.p.x/3.4); } else if(o.lieu==='defausse') e.but=P;
  }
  sc.jouableM=elPeutPiocher(et);
  J.forEach(function(j){
    var m=fin&&b.mains&&b.mains[j.id]||et.mains[j.id]||[], pen=fin&&sc.revele.penal===j.id&&b.penal, pen2=pen&&b.penal2, ch=j.id===moi?sc.moi:sc.adv[j.id]&&sc.adv[j.id].ch, k=im<0?0:autres.indexOf(j)+1; if(!ch) return; if(pen) m=m.concat(pen2?[pen,pen2]:[pen]); ch.n=m.filter(Boolean).length;
    var ord=-1; m.forEach(function(c,i){ if(!c) return; ord++; var ref=j.id+':'+i, o={slot:ref,lieu:'main',son:'carte'}, P;
      /* une carte regardée : le serveur n'envoie sa face que dans « vus », pas dans la main */
      var regardee=montre&&montre.filter(function(v){ return v.j===j.id&&v.i===i; })[0]; if(regardee&&regardee.c&&regardee.c.r) c=regardee.c;
      if(regardee){ var nm=montre.length, im2=montre.map(function(v){ return v.j+v.i; }).indexOf(j.id+i); o.cam=saRang(im2,nm,sc.tel?1.72:1.5,.05); o.face=true; o.cle='vu'+ref+sc.tel+sc.aer; o.flotte=true; P=saDevant(sc,o.cam[0],o.cam[1],o.cam[2],o.cam[3],o.cam[4]); }
      else if(dep&&j.id===moi&&departVisible(i)){ var ch2=d.choix.slice().sort(), q=ch2.indexOf(i), nq=ch2.length; o.cam=saRang(q,nq,sc.tel?1.5:1.3,.02); o.face=true; o.cle='dep'+ref+sc.tel+sc.aer; P=saDevant(sc,o.cam[0],o.cam[1],o.cam[2],o.cam[3],o.cam[4]); }
      else if(SA.loupe===j.id&&et.phase==='jeu'){ var lo=m.map(function(x,h){ return x?h:-1; }).filter(function(h){ return h>=0; }); o.cam=saRang(lo.indexOf(i),lo.length,1.3,.02); o.cle='loupe'+ref+sc.tel+sc.aer; o.flotte=true; P=saDevant(sc,o.cam[0],o.cam[1],o.cam[2],o.cam[3],o.cam[4]); P.q.multiply(SA.demi); }
      else { var sel=dep&&j.id===moi&&d&&d.manche===et.manche&&!d.fait&&d.choix.indexOf(i)>=0||EL.sel&&(EL.sel.slot1&&EL.sel.slot1.j===j.id&&EL.sel.slot1.i===i||EL.sel.slot&&EL.sel.slot.j===j.id&&EL.sel.slot.i===i); o.sel=sel?1:0; var sac=!fin&&!!(c.r&&(et.montree&&et.montree.u===c.u||et.visibles&&et.visibles.indexOf(c.u)>=0)), vuc=fin&&(c===pen||c===pen2?1:sc.revele.vu[ref]||0); o.face=!!vuc||sac; P=saPoseSlot(ch,ord,ch.n,!!vuc||sac,sel?.17:0); if(fin){ o.arc=vuc===2?(sc.aer?.85:.45):c===pen||c===pen2?.6:.24; o.duree=vuc===2?.72:c===pen||c===pen2?.8:.42; o.son=null; } }
      o.vise=cibleSlot(j.id,i); poser(c,P,o); var e=sc.c[c.u]; e.cible=o.vise&&(!o.cam||SA.loupe===j.id); e.ech=ech.indexOf(c.u)>=0; });
  });
  /* la datte voyante : la carte du dessus de la pioche vient se montrer */
  if(montre&&montre[0]&&montre[0].j==='pioche'){ var cv=saRang(0,1,sc.tel?1.72:1.5,.05); poser(montre[0].c,saDevant(sc,cv[0],cv[1],cv[2],cv[3],cv[4]),{lieu:'vue',face:true,cam:cv,flotte:true,cle:'vupioche'+sc.tel+sc.aer,son:'carte'}); }
  /* la carte tenue */
  if(et.phase==='jeu'&&et.tenue&&sc.aer){ var Ah=sc.adv[et.tour], mt=et.tour===moi; if(mt||Ah) poser(et.tenue,mt?saPoseTenue(sc):saPoseTenueAutre(sc,Ah),{lieu:mt?'tenue':'bec',tenue:true,face:mt&&!et.noir&&!!et.tenue.r,flotte:true,duree:mt?undefined:.55,son:mt&&SA.attente?null:'carte'}); SA.attente=null; if(mt&&SA.doigt&&SA.doigt.actif&&SA.doigt.quoi==='pioche') SA.doigt.u=et.tenue.u; }
  else if(et.phase==='jeu'&&et.tenue){ if(et.tour===moi){ var w=sc.tel?[0,-.285,2.75,.93,-.16]:[Math.min(.44,.72/(sc.w/sc.h)),-.32,3.1,1.12,-.10]; poser(et.tenue,saDevant(sc,w[0],w[1],w[2],w[3],w[4]),{lieu:'tenue',tenue:true,face:!et.noir&&!!et.tenue.r,cam:w,cle:'tenue'+sc.tel+!!et.noir,flotte:true,son:SA.attente?null:'carte'}); SA.attente=null; if(SA.doigt&&SA.doigt.actif&&SA.doigt.quoi==='pioche') SA.doigt.u=et.tenue.u; /* tirée de la pioche : elle se retourne sous le doigt et continue de le suivre */ }
    else { var A=sc.adv[et.tour]; if(A) poser(et.tenue,saPoseBec(sc,A),{lieu:'bec',tenue:true,cle:'bec'+et.tour+sc.tel,duree:.55,arc:.35,son:'carte'}); } }
  /* le marché : trois cartes retournées devant le plateau, on en prend une au lieu de piocher */
  if(et.phase==='jeu'&&et.marche) et.marche.forEach(function(c,i){ if(!c) return; poser(c,saPoseMarche(sc,i),{slot:'marche:'+i,lieu:'marche',face:true,cle:'mar'+i+sc.tel+sc.aer+sc.sabotZ,son:'carte'}); sc.c[c.u].cible=sc.jouableM; });
  /* la défausse : les dernières cartes, un peu de travers */
  var dd=et.defausse||[], K=7, i0=Math.max(0,dd.length-K); dd.slice(i0).forEach(function(c,i){ var h=t3hasard(c.u), h2=t3hasard(c.u+7), la=!!sc.c[c.u]; poser(c,saPoseTas(sc,1,i,.0105,(h-.5)*.05,(h2-.5)*.05,(h-.5)*.34,true),{lieu:'defausse',face:true,cle:'d'+c.u,arcMax:.38,son:'pose',z:i}); if(c.r==='J') fxMue(sc,sc.c[c.u],saFaceDe(c),la); });
  sc.dessus=dd.length?dd[dd.length-1].u:0;
  /* la pioche était finie : les cartes de la défausse y retournent, face cachée */
  var np=et.pioche?et.pioche.length:0, remele=et.phase==='jeu'&&sc.pioM===et.manche&&np>(sc.pioN||0)+2, kr=0; sc.pioN=np; sc.pioM=et.manche;
  Object.keys(sc.c).forEach(function(u){ var e=sc.c[u]; if(vus[u]||e.part) return; if(!remele||e.lieu!=='defausse'){ delete sc.c[u]; return; }
    e.part=true; e.slot=null; e.lieu='part'; e.cible=e.ech=e.flotte=false; e.sel=0; e.cam=null; e.cache=true; e.but=saPoseTas(sc,-1,10+kr,.0068,0,0,0,false); e.a={t:-.07*kr++,d:.55,p:e.p.clone(),q:e.q.clone(),s:e.s,arc:.55}; });
  SA.tas=Math.min(40,et.pioche?et.pioche.length:0); sc.jouable=elPeutPiocher(et); sc.decide=et.phase==='jeu'&&et.tour===moi&&et.etape==='decider'&&!et.pouvoir;
  /* colonnes, couronne, étoiles, lumières */
  sc.moi.feu=et.phase==='jeu'&&et.tour===moi?1:0; var mj=coqJ(et,moi); if(mj) sc.moi.neon.material.userData.c.set(mj.coul);
  autres.forEach(function(j){ var A=sc.adv[j.id]; if(!A) return; if(j.cousin){ A.ch.feu=0; A.cour.visible=A.etoile.visible=false; if(sc.aer) saEcrireHaut(A,j,{pts:0,cousin:true}); else saEcrire(A,'on peut le coller',0); return; } A.ch.feu=et.phase==='jeu'&&et.tour===j.id?1:0; A.cour.visible=!!(et.coq&&et.coq.par===j.id); A.etoile.visible=!!et.bloques[j.id]&&et.bloques[j.id]!=='tortue'; A.mort=!!j.elimine; A.pret=dep&&!!et.prets[j.id]; var pts=fin&&b&&b.scores&&sc.revele&&!sc.revele.fait[j.id]?j.score-(b.scores[j.id]||0):j.score; if(sc.aer) saEcrireHaut(A,j,{pts:pts,vif:A.ch.feu,mort:j.elimine&&pts===j.score,coq:A.cour.visible,bloque:A.etoile.visible,pret:A.pret,parti:!!j.parti,absent:et.phase==='jeu'&&coqAbsent(et,j.id)}); else saEcrire(A,j.elimine&&pts===j.score?'éliminé':dep&&et.prets[j.id]?'prêt':pts+(Math.abs(pts)>1?' points':' point'),A.ch.feu); });
  saEvenements(sc,et,moi); saGeste(sc,et); saSort(sc,et); saPouvoirVu(sc,et); saRetenir(sc,et); fxSync(sc,et); sc.actif=sc.temps+6;
}
/* le bec du coq : là où il tient une carte */
function saPoseBec(sc,A){ A.G.updateMatrixWorld(true); var v=new THREE.Vector3(.62,1.02,.02), a=A.G.rotation.y+(A.coq.rotation.y||0); v.multiplyScalar(1.36); v.applyAxisAngle(SA_YY,A.coq.rotation.y); v.y+=1.27; v.applyMatrix4(A.G.matrixWorld); v.z+=.18; return {p:v,q:saQ().setFromAxisAngle(SA_YY,A.G.rotation.y*.6).multiply(saQ().setFromAxisAngle(SA_X,-.30)).multiply(SA.demi),s:A.ch.e}; }

/* ---------- ce qui vient de se passer : on lit le journal de la partie ---------- */
function saEvenements(sc,et,moi){
  var l=et.journal||[], der=l.length?l[l.length-1].h:0, pre=sc.jh===undefined; if(pre){ sc.jh=der; sc.jn=l.length; return; }
  l.filter(function(x){ return x.h>sc.jh; }).slice(-4).forEach(function(x,k){ setTimeout(function(){ if(sc.fini) return;
    var qui=null; et.joueurs.forEach(function(j){ if(x.t.indexOf(j.nom)>=0&&(!qui||x.t.indexOf(j.nom)<x.t.indexOf(qui.nom))) qui=j; }); var A=qui&&sc.adv[qui.id];
    var seul=/^\u{1F451} Roi noir : .*pioche/u.test(x.t)?'roinoir':/^★ Étoile : .* ne jouera pas/.test(x.t)?'etoile':null; if(seul){ if(sc.pvDit===seul) sc.pvDit=null; else saNommer(sc,seul); }
    if(fxJournal(sc,et,x)){ sc.eclat=1; return; }
    if(x.ty==='coq') saToc(sc,et.coq?et.coq.par:qui&&qui.id);
    else if(x.ty==='colle'){ saTexte(sc,'COLLÉ !','#7FE3C6',saLieu(sc,'defausse'),1.1); n3Gerbe(sc,saLieu(sc,'defausse'),34,.62,['#7FE3C6','#FFF0C0','#FFD25A']); if(A) A.e.joie=1; saSon('colle'); }
    else if(x.ty==='rate'||x.ty==='tard'){ setTimeout(function(){ if(sc.fini) return; saTexte(sc,x.ty==='tard'?'TROP TARD':'RATÉ','#FF7A66',saLieu(sc,'defausse'),sc.aer?(sc.tel?.62:.9):1.1); if(A) A.e.honte=1; saSon('rate'); },420); }
    else if(x.ty==='fin') saTexte(sc,'DERNIÈRE CHANCE !','#FFD36B',saCentre(sc),sc.aer?(sc.tel?.62:.92):1.0,2.2);
    else if(x.ty==='melange'){ saTexte(sc,'ON REMÉLANGE','#8AE6FF',saCentre(sc),sc.aer?(sc.tel?.58:.88):1.0,1.9); saSon('melange'); }
    else if(x.ty==='folk'&&/^La valse/.test(x.t)){ saTexte(sc,'LA VALSE !','#FF9AD0',saCentre(sc),sc.aer?(sc.tel?.7:1.0):1.1,2.0); saSon('annonce'); }
    else if(x.ty==='folk'&&saGrosMot(x.t)){ var gm=saGrosMot(x.t); saTexte(sc,gm[0],gm[1],saCentre(sc),sc.aer?(sc.tel?.56:.86):1.0,2.0); saSon('annonce'); if(A&&gm[2]) A.e[gm[2]]=1; }
    else if(x.ty==='fruit'){ sc.eclat=1; saSon('pouvoir'); if(A) A.e.joie=1; }
    else if(x.ty==='folk'&&/^\u2696/.test(x.t)){ saTexte(sc,'OBJECTION !','#8AE6FF',saCentre(sc),sc.aer?(sc.tel?.62:.9):1.0,1.9); saSon('annonce'); }
    else if(x.ty==='etoile'){ if(A) A.e.joie=0; }
    else if(x.ty==='pouvoir'){ sc.eclat=1; if(A) A.e.joie=.6; }
    else if(x.ty==='manche'&&/gagne/.test(x.t)&&A) A.e.chant=.01;
  },k*260); }); sc.jh=der;
}
/* les moments forts des nouveaux pouvoirs */
var SA_MOTS=[[/ Un 8 !$/,'ENCORE !','#8AE6FF'],[/ Un 5 :/,'DEMI-TOUR !','#7FE3C6'],[/chaises musicales/,'ON CHANGE DE PLACE !','#FF9AD0'],[/^\u{1F925} Pris !/u,'MENTEUR !','#FF7A66'],[/disait la vérité/,'C\u2019ÉTAIT VRAI !','#7FE3C6'],[/passe la bombe/,'LA BOMBE !','#FF7A66'],[/au marché\.$/,'AU MARCHÉ','#7FE3C6'],[/cadeau empoisonné/,'CADEAU !','#FFD36B'],[/Piqûre de rappel/,'RAPPEL !','#8AE6FF'],[/porte-bonheur/,'PORTE-BONHEUR !','#7FE3C6'],[/passe son premier tour/,'LA TORTUE','#7FE3C6'],[/Réponse : oui/,'OUI !','#7FE3C6'],[/Réponse : non/,'NON !','#FF7A66']];
function saGrosMot(t){ for(var i=0;i<SA_MOTS.length;i++) if(SA_MOTS[i][0].test(t)) return [SA_MOTS[i][1],SA_MOTS[i][2]]; return null; }
function saLieu(sc,q){ if(q==='defausse'){ var p=saPoseTas(sc,1,8,.0068,0,0,0,true).p; return p; } var A=sc.adv[q]; if(sc.aer) return A?new THREE.Vector3(A.ch.x,SA.Y+.5,A.ch.z):new THREE.Vector3(0,SA.Y+.5,sc.moi.z-.3); if(A) return new THREE.Vector3(A.x,SA.Y+A.haut+1.9*A.S*1.0,A.z+.4); return new THREE.Vector3(sc.moi.x,SA.Y+.7,sc.moi.z); }
function saToc(sc,id){ sc.tocs=[0,.19,.38]; sc.tocT=0; sc.tocQ=id; if(!(SO.tocT&&Date.now()-SO.tocT<1700)) saSon('toc'); var A=sc.adv[id]; if(A){ A.e.pique=1; A.e.chant=.01; } var p=sc.aer?new THREE.Vector3(0,SA.Y+.9,sc.sabotZ):A?saLieu(sc,id):saDevant(sc,0,.12,5.2,1).p; setTimeout(function(){ if(sc.fini) return; var h=sc.fx&&sc.fx.ok&&id; if(h){ fxCoq(sc,id); saSon('chant'); p=p.clone(); if(sc.aer) p.z+=sc.tel?1.25:1.05; else p=saDevant(sc,0,sc.tel?-.27:-.25,5.2,1).p; } saTexte(sc,'COQ !','#FFD36B',p,sc.aer?(sc.tel?(h?1.15:1.7):(h?1.5:2.1)):h?(sc.tel?1.0:.72):A?1.5:2.0,2.4); if(!h) n3Gerbe(sc,p,60,1.0,['#FFD25A','#FFF0C0','#FF9A4A']); },420); }
function saTexte(sc,t,c,p,taille,duree){ var p0=p.clone(); sc.bul.forEach(function(B){ if(B.p0&&B.p0.distanceTo(p0)<.5) B.t=Math.max(B.t,B.d-.10); }); /* jamais deux textes l'un sur l'autre */ if(sc.aer) p=p.clone(), p.y+=.35; var b=n3Bulle(sc,t,c,taille); b.position.copy(p); sc.monde.add(b); sc.bul.push({g:b,t:0,d:duree||1.5,y:p.y,p0:p0}); sc.actif=sc.temps+3; }
var SA_SONS={};   /* les sons de la table : neuf-sons.js */

/* ============================================================
   LE MOUVEMENT : appelé à chaque image
   ============================================================ */
function saDoux(t){ return t<=0?0:t>=1?1:t<.5?4*t*t*t:1-Math.pow(2-2*t,3)/2; }
function saPas(sc,dt,T){
  var et=EL.etat, D=SA.doigt, n=0, M=sc.cartes3, G=M.geometry, fa=G.attributes.aFace.array, lu=G.attributes.aLum.array, mo=G.attributes.aMo.array, m4=sc.m4b||(sc.m4b=new THREE.Matrix4()), sv=sc.svb||(sc.svb=new THREE.Vector3()), vp=sc.vpb||(sc.vpb=new THREE.Vector3()), k, i; if(!et) return;
  function pousser(p,q,s,fc,l0,l1,l2,l3,m0,m1){ if(n>=M.instanceMatrix.count) return; m4.compose(p,q,sv.set(s,s,s)); M.setMatrixAt(n,m4); fa[n]=fc; lu[n*4]=l0; lu[n*4+1]=l1; lu[n*4+2]=l2; lu[n*4+3]=l3; mo[n*2]=m0; mo[n*2+1]=m1; n++; }
  var tour=saTour(sc); saSortPas(sc,et,dt);
  var vol=!!((D&&D.actif)||SA.attente); /* une carte vole : les ombres suivent de près */
  /* la pioche : un vrai paquet ; quand c'est à moi, la carte du dessus se soulève un peu et s'entoure d'or, sans clignoter */
  sc.pk=(sc.pk||0)+((sc.jouable&&!(D&&D.quoi==='pioche'&&D.actif)?1:0)-(sc.pk||0))*Math.min(1,dt*7); if(sc.pk<.01) sc.pk=0;
  var pul=.5+.5*Math.sin(T*4.2); for(i=0;i<(SA.tas||0);i++){ var h=t3hasard(i*3+1), P=saTasMemo(sc,i,h), der=i===SA.tas-1&&sc.pk>0; if(der){ vp.copy(P.p); vp.y+=.034*sc.pk; vp.z+=sc.aer?0:.02*sc.pk; pousser(vp,P.q,P.s,SA.DOS,1,.72,.22,(sc.aer?.15:.6)*sc.pk,1,1); if(sc.aer) tour(vp,P.q,P.s,SA_OR,.95*sc.pk); } else pousser(P.p,P.q,P.s,SA.DOS,0,0,0,0,1,1); }
  for(k in sc.c){ var e=sc.c[k], a=e.a, u, tenu=!!(D&&D.actif&&D.u===e.u), bouge=!!a||tenu||!!(e.hold&&T<e.hold.t);
    if(e.cam&&e.but){ var w=saDevant(sc,e.cam[0],e.cam[1],e.cam[2],e.cam[3],e.cam[4]); if(e.cache) w.q.multiply(SA.demi); e.but.p.copy(w.p); e.but.q.copy(w.q); }
    if(D&&D.actif&&D.u===e.u){ /* sous le doigt : elle suit, et se penche avec la vitesse */
      var c=saPoseDoigt(sc,D); e.p.lerp(c.p,Math.min(1,dt*22)); var qz=saQ().setFromAxisAngle(SA_ZZ,Math.max(-.26,Math.min(.26,-D.vx*.035))); c.q.multiply(qz); if(e.cache) c.q.multiply(SA.demi); e.q.slerp(c.q,Math.min(1,dt*14)); e.s+=(D.ech-e.s)*Math.min(1,dt*12); e.a=null; }
    else if(a){ a.t+=dt; if(a.t>=0){ vol=true; u=Math.min(1,a.t/a.d); var z=saDoux(u); e.p.lerpVectors(a.p,e.but.p,z); e.p.y+=Math.sin(Math.PI*z)*a.arc; e.q.slerpQuaternions(a.q,e.but.q,z); e.s=a.s+(e.but.s-a.s)*z; if(u>=1){ if(e.part){ delete sc.c[k]; continue; } e.a=null; if(e.cache) e.fc=SA.DOS; } } }
    else if(e.hold&&T<e.hold.t){ var P9=e.hold.P; e.p.lerp(P9.p,Math.min(1,dt*13)); e.q.slerp(P9.q,Math.min(1,dt*13)); e.s+=(P9.s-e.s)*Math.min(1,dt*13); }
    else if(e.but){ if(e.cam){ e.p.copy(e.but.p); e.q.copy(e.but.q); } else { if(e.p.distanceToSquared(e.but.p)>4e-6) bouge=vol=true; e.p.lerp(e.but.p,Math.min(1,dt*12)); e.q.slerp(e.but.q,Math.min(1,dt*12)); } e.s=e.but.s; if(e.cache) e.fc=SA.DOS; }
    vp.copy(e.p); if(e.geste) saGestePas(sc,e,dt,vp); if(e.flotte&&!a) vp.y+=Math.sin(T*2.1)*.018*(sc.lent?0:1); var l=e.l, but=0, r=1,g=.72,bl=.2;
    if(e.sel) but=1; else if(e.cible){ but=.42+.34*pul; if(!e.a&&!sc.lent) vp.y+=.012+.012*Math.sin(T*4.2+(e.u%5)); } else if(e.ech){ but=.35+.2*pul; r=.8; g=.85; bl=1; } if(D&&D.actif&&D.cible&&D.cible===e.slot) { but=1.3; r=.5; g=1; bl=.75; }
    if(sc.aer) but*=e.sel?.35:.14; if(sc.aer&&saHausser(sc,e,vp,dt)) bouge=vol=true; if(!(e.fx&&e.fx.k==='valet'&&e.a)) saTourCarte(sc,tour,e,vp,T,pul,D);
    l[0]+=(r-l[0])*.2; l[1]+=(g-l[1])*.2; l[2]+=(bl-l[2])*.2; l[3]+=(but-l[3])*Math.min(1,dt*10); var X=e.fx&&fxCarte(sc,e,dt,vp); /* une carte en mouvement ne reçoit pas d'ombre : celle qu'elle a laissée derrière elle lui retomberait dessus, et elle clignoterait en se posant */
    if(e.mo===undefined){ e.mo=1; e.mp=1; } if(bouge||e.cam||e.flotte||X) e.mo=Math.max(0,e.mo-dt/.09); else e.mo=Math.min(1,e.mo+dt/.32); e.mp+=((e.lieu==='defausse'?1:0)-e.mp)*Math.min(1,dt*7);
    pousser(vp,X?X.q:e.q,X?X.s:e.s,X?X.f:e.fc,l[0],l[1],l[2],l[3]>.01?l[3]:0,e.mp,e.mo);
  }
  /* la carte qu'on tire de la pioche, avant que la table réponde */
  if(SA.attente){ var A2=SA.attente; if(D&&D.actif&&D.quoi==='pioche'){ var c2=saPoseDoigt(sc,D); c2.q.multiply(SA.demi); A2.p.lerp(c2.p,Math.min(1,dt*22)); A2.q.slerp(c2.q,Math.min(1,dt*10)); A2.s+=(D.ech-A2.s)*Math.min(1,dt*10); } pousser(A2.p,A2.q,A2.s,SA.DOS,0,0,0,0,0,0); if((A2.t+=dt)>4) SA.attente=null; }
  saTourDefausse(sc,tour,et,D,dt); tour.fin(T);
  M.count=n; M.instanceMatrix.needsUpdate=true; G.attributes.aFace.needsUpdate=true; G.attributes.aLum.needsUpdate=G.attributes.aMo.needsUpdate=true;
  /* lumières : le chevalet de celui qui joue, la lanterne */
  [sc.moi].concat(Object.keys(sc.adv).map(function(id){ return sc.adv[id].ch; })).forEach(function(c){ c.lu=(c.lu||0)+(c.feu-(c.lu||0))*Math.min(1,dt*6); c.neon.material.color.copy(c.neon.material.userData.c).multiplyScalar(.18+c.lu*(3.2+1.6*Math.sin(T*4.2))); });
  var fl=1+.10*Math.sin(T*11)+.06*Math.sin(T*17+1), nu=1-sc.uCiel.a.value; sc.flamme.material.uniforms.f.value=2.0*fl; sc.flamme.scale.set(1,1+.05*Math.sin(T*9),1); if(sc.lant.visible) sc.lampe.value.set(sc.lant.position.x,SA.Y+.30,sc.lant.position.z,(.55+1.5*nu)*fl*(sc.aer?.7:1)); else sc.lampe.value.set(0,SA.Y+2.2,sc.sabotZ,2.4*nu);
  var hb=!sc.aer&&(sc.decide||(D&&D.actif&&D.cible==='defausse')); sc.hal.material.opacity+=((hb?(D&&D.cible==='defausse'?.75:.30+.12*pul):0)-sc.hal.material.opacity)*Math.min(1,dt*8);
  if(sc.aer) saPasHaut(sc,dt,T); saComptes(sc,et,dt);
  /* toc toc : la table tremble, une onde part */
  if(sc.tocs){ sc.tocT+=dt; while(sc.tocs.length&&sc.tocT>=sc.tocs[0]){ sc.tocs.shift(); sc.sec=1; sc.ondeT=0; var A3=sc.adv[sc.tocQ]; sc.onde.position.set(A3?A3.ch.x:sc.moi.x,.02,A3?A3.ch.z:sc.moi.z-1.2); } if(!sc.tocs.length&&sc.tocT>1.4) sc.tocs=null; }
  if(sc.ondeT!==undefined&&sc.ondeT<1){ sc.ondeT+=dt*1.25; sc.onde.scale.setScalar(.2+sc.ondeT*4.2); sc.onde.material.opacity=.9*Math.pow(1-Math.min(1,sc.ondeT),2); }
  sc.vol=vol; Object.keys(sc.adv).forEach(function(id){ saPasCoq(sc,sc.adv[id],dt,T); });
  for(i=sc.bul.length-1;i>=0;i--){ var B=sc.bul[i]; B.t+=dt; var v=B.t/B.d; if(v>=1){ sc.monde.remove(B.g); B.g.material.dispose(); sc.bul.splice(i,1); continue; } B.g.quaternion.copy(sc.cam.quaternion); B.g.position.y=B.y+.30*saDoux(Math.min(1,B.t*2.2))+.10*B.t; B.g.material.opacity=v<.14?Math.sin(v/.14*Math.PI*.5)*1.08:v>.78?1-(v-.78)/.22:1; sc.actif=T+1; }
  if(D||SA.attente||(et.phase==='jeu'&&et.tour===EL.moi)) sc.actif=Math.max(sc.actif,T+1.5); fxPas(sc,dt,T);
}
function saTasMemo(sc,i,h){ var c=sc.tasM||(sc.tasM={}), k=i+'|'+sc.tel+sc.aer+sc.sabotZ+'|'+sc.sabotE; return c[k]||(c[k]=saPoseTas(sc,-1,i,.0068,(h-.5)*.012,(t3hasard(i+90)-.5)*.012,(h-.5)*.05,false)); }
/* un coq adverse : il respire, regarde le jeu, pioche du bec, toque et chante */
function saPasCoq(sc,A,dt,T){
  var q=A.coq, E=A.e, t=T+A.r0*3, ac=A.ch.feu, et=EL.etat, tient=et&&et.phase==='jeu'&&et.tour===A.id&&et.tenue?1:0; E.act=(E.act||0)+(ac-(E.act||0))*Math.min(1,dt*4); E.tient=(E.tient||0)+(tient-(E.tient||0))*Math.min(1,dt*5);
  ['joie','honte','pique'].forEach(function(k){ if(E[k]>0) E[k]=Math.max(0,E[k]-dt*(k==='pique'?1.7:.62)); });
  var ch=0; if(E.chant>0){ E.chant+=dt; ch=E.chant<2.2?Math.sin(Math.min(1,E.chant/2.0)*Math.PI):0; if(E.chant>2.6) E.chant=0; }
  var pic=E.pique>0?Math.abs(Math.sin((1-E.pique)*Math.PI*3)):0, jo=E.joie||0, ho=E.honte||0, bat=jo>.02?Math.sin(T*24)*jo:0, vers=Math.atan2(-A.x*.25,1)*0;
  /* de trois quarts, tourné vers la table ; quand c'est à lui il se penche sur ses cartes */
  var cap=-Math.PI/2+(A.x>0?-.62:A.x<0?.62:.62)+Math.sin(t*.31)*.10-E.act*.10*(A.x>0?-1:1); q.rotation.y+=(cap-q.rotation.y)*Math.min(1,dt*4); q.position.y=(sc.aer?A.coqY:1.27)+Math.abs(Math.sin(jo*Math.PI*3))*.28*jo;
  q.ailes[0].rotation.x=-jo*.9-bat*.7-ch*.35-pic*.25; q.ailes[1].rotation.x=jo*.9+bat*.7+ch*.35+pic*.25;
  q.cou.rotation.z=ch*.5-pic*.95-E.act*.16-ho*.55+Math.sin(t*1.7)*.03; q.cou.scale.y=1+ch*.16; q.tete.rotation.z=ch*.42+pic*.2+E.act*.05-E.tient*.10; q.tete.rotation.y=(Math.sin(t*.9)*.30*(Math.sin(t*.31)>0?1:.25)+(ho>.05?Math.sin(T*16)*.35*ho:0))*(1-E.tient);
  q.bec.rotation.z=-ch*(.55+.12*Math.sin(T*30))-E.tient*.10; q.corps.rotation.z=ch*.14-E.act*.05+Math.sin(t*1.2)*.012; q.queue.rotation.z=Math.sin(t*1.3)*.04-ch*.15; q.barb.forEach(function(b){ b.rotation.z=Math.sin(t*4)*.07+ch*.3+pic*.4; });
  var o={temps:t,coqE:{chant:E.chant||0}}; n3FinCoq(o,q,t); q.rotation.x+=((sc.aer?-.52:0)-q.rotation.x)*Math.min(1,dt*8); if(A.mort){ q.visible=false; } else q.visible=true;
  A.lu=(A.lu===undefined?0:A.lu)+(ac-(A.lu||0))*Math.min(1,dt*5); A.neon.material.color.copy(A.neon.material.userData.c).multiplyScalar(A.mort?.15:1.1+A.lu*(2.6+1.2*Math.sin(T*4.2))); A.gelee.material.color.copy(A.gelee.material.userData.c).multiplyScalar(A.mort?.05:.20+A.lu*.5);
  if(A.etoile.visible){ A.etoile.rotation.y=T*1.8; A.etoile.position.y=3.35+Math.sin(T*2.2)*.05; } if(jo>.05||ch>.05||pic>.05){ sc.actif=T+1; sc.vol=true; }
}

/* ============================================================
   LES GESTES
   Glisser de la pioche vers soi : piocher. Poser la carte tenue sur une des
   siennes : échanger ; sur la défausse : jeter. Glisser une carte sur la
   défausse : coller. Deux tapes sur la table : coquer. Toucher marche aussi.
   ============================================================ */
function saEcran(sc,p){ var v=sc.v3.copy(p).project(sc.cam); return {x:(v.x+1)/2*sc.w,y:(1-v.y)/2*sc.h,z:v.z}; }
/* la carte touchée : on lance un rayon, avec un peu de tolérance pour le doigt */
function saViser(sc,X,Y,saufU){
  var ray=sc.ray, inv=sc.invb||(sc.invb=new THREE.Matrix4()), o=new THREE.Vector3(), d=new THREE.Vector3(), l=[], k, m=new THREE.Matrix4(); ray.setFromCamera({x:X/sc.w*2-1,y:1-Y/sc.h*2},sc.cam);
  function essai(p,q,s,quoi,tol,bonus){ m.compose(p,q,sc.un.set(s,s,s)); inv.copy(m).invert(); o.copy(ray.ray.origin).applyMatrix4(inv); d.copy(ray.ray.direction).transformDirection(inv); if(Math.abs(d.z)<.02) return; var t=-o.z/d.z; if(t<0) return; var x=Math.abs(o.x+d.x*t)-SA.W/2, y=Math.abs(o.y+d.y*t)-SA.H/2, hors=Math.max(0,x,y), di=p.distanceTo(sc.cam.position), px=di*Math.tan(sc.cam.fov*Math.PI/360)*2/sc.h/s; if(hors>tol*px) return; l.push(Object.assign({hors:hors/px,di:di-(bonus||0)},quoi)); }
  for(k in sc.c){ var e=sc.c[k]; if(e.u===saufU) continue; if(e.lieu==='main') essai(e.p,e.q,e.s,{quoi:'slot',ref:e.slot,u:e.u},11); else if(e.lieu==='marche') essai(e.p,e.q,e.s,{quoi:'marche',i:Number(e.slot.split(':')[1]),u:e.u},14); else if(e.lieu==='tenue') essai(e.p,e.q,e.s,{quoi:'tenue',u:e.u},6,2); else if(e.lieu==='defausse'&&e.u===sc.dessus) essai(e.p,e.q,e.s*1.15,{quoi:'defausse'},16); }
  var P=saTasMemo(sc,Math.max(0,(SA.tas||1)-1),.5); essai(P.p,P.q,P.s*1.15,{quoi:'pioche'},16); if(!sc.dessus){ var Q=saPoseTas(sc,1,0,0,0,0,0,true); essai(Q.p,Q.q,Q.s*1.15,{quoi:'defausse'},16); }
  /* le coq compte pour son joueur */
  if(sc.aer) saViserHaut(sc,X,Y,l); else Object.keys(sc.adv).forEach(function(id){ var A=sc.adv[id], p=saEcran(sc,new THREE.Vector3(A.x,SA.Y+A.haut+.85*A.S,A.z)), h=saEcran(sc,new THREE.Vector3(A.x,SA.Y+A.haut+1.9*A.S,A.z)), r=Math.abs(h.y-p.y)*.72; if(Math.abs(X-p.x)<r&&Math.abs(Y-p.y)<r*1.5) l.push({quoi:'coq',id:id,hors:3,di:60}); });
  l.sort(function(a,b){ return Math.round(a.hors/3)-Math.round(b.hors/3)||a.di-b.di; }); return l[0]||{quoi:'table'};
}
/* où tombe la carte qu'on lâche : on regarde le doigt et le centre de la carte, le plus proche gagne */
function saDepot(sc,D){
  var P=[[D.x,D.y,0],[D.x,D.y-D.h*.52,sc.tel?10:14]], best=null, k, e; function loin(p){ return Math.min.apply(null,P.map(function(q){ return Math.hypot(p.x-q[0],p.y-q[1])+q[2]; })); }
  for(k in sc.c){ e=sc.c[k]; if(e.u===D.u||e.lieu!=='main') continue; var d=loin(saEcran(sc,e.p)); if(d<(sc.aer?Math.max(24,.46*e.s*sc.vueH.pxu):sc.w*(sc.tel?.17:.055))&&(!best||d<best.d)) best={ref:e.slot,d:d}; }
  /* jeter ne se rattrape pas : il faut être vraiment sur la défausse, et avoir bougé pour de bon */
  var dd=loin(saEcran(sc,saLieu(sc,'defausse'))), R=sc.aer?.52*sc.sabotE*sc.vueH.pxu:sc.w*(sc.tel?.135:.055); if(dd<R&&Math.hypot(D.x-D.x0,D.y-D.y0)>28&&(!best||dd<best.d)) return 'defausse'; return best?best.ref:null;
}
function saGestes(boite){
  if(boite.__salle) return; boite.__salle=true;
  function lieu(e){ var r=boite.getBoundingClientRect(); return {x:e.clientX-r.left,y:e.clientY-r.top}; }
  function moiSlot(ref){ return ref&&ref.indexOf(EL.moi+':')===0; }
  boite.addEventListener('pointerdown',function(e){ var sc=N3.sSalle; if(!sc||sc.fini||SA.doigt||!EL.etat) return; var p=lieu(e), v=saViser(sc,p.x,p.y), ma=document.querySelector('.sa-main'); if(ma) ma.remove(); SA.doigt={id:e.pointerId,x:p.x,y:p.y,x0:p.x,y0:p.y,t:performance.now(),v:v,quoi:v.quoi,ref:v.ref,u:v.u,vx:0,h:sc.h*.15,nx:0,ny:0,prof:sc.tel?2.75:3.1,ech:sc.tel?.93:.92}; if(sc.aer) saPriseHaut(sc,SA.doigt); try{ boite.setPointerCapture(e.pointerId); }catch(x){} sc.actif=sc.temps+6; });
  boite.addEventListener('pointermove',function(e){
    var sc=N3.sSalle, D=SA.doigt, p=lieu(e); if(!sc||sc.fini) return; if(e.pointerType==='mouse'&&!D){ sc.px=p.x/sc.w*2-1; sc.py=p.y/sc.h*2-1; var v=saViser(sc,p.x,p.y); boite.style.cursor=v.quoi==='table'?'':'pointer'; return; }
    if(!D||D.id!==e.pointerId) return; D.vx=D.vx*.7+(p.x-D.x)*.3; D.x=p.x; D.y=p.y; D.nx=p.x/sc.w*2-1; D.ny=1-(p.y-D.h*.35)/sc.h*2; sc.actif=sc.temps+6;
    if(!D.actif&&Math.hypot(p.x-D.x0,p.y-D.y0)>10) saDebutGlisse(sc,D);
    if(D.actif) D.cible=saDepot(sc,D);
  });
  function fin(e){ var sc=N3.sSalle, D=SA.doigt; if(!D||D.id!==e.pointerId) return; SA.doigt=null; if(!sc||sc.fini) return; if(e.type==='pointercancel'){ saRetour(sc,D); return; } if(D.actif) saLacher(sc,D); else saTape(sc,D); }
  boite.addEventListener('pointerup',fin); boite.addEventListener('pointercancel',fin); boite.addEventListener('pointerleave',function(){ var sc=N3.sSalle; if(sc){ sc.px*=.5; sc.py*=.5; } });
}
function saDebutGlisse(sc,D){
  var et=EL.etat, p=et.pouvoir, moi=EL.moi;
  if(D.quoi==='pioche'){ if(!sc.jouable){ if(!D.dit&&et.phase==='jeu'){ D.dit=1; toucherPioche(); } return; } var P=saTasMemo(sc,Math.max(0,SA.tas-1),.5); SA.attente={p:P.p.clone(),q:P.q.clone(),s:P.s,t:0}; D.actif=true; saSon('carte'); jouer({type:'piocher'}).then(function(ok){ if(!ok) SA.attente=null; }); return; }
  if(D.quoi==='tenue'){ if(sc.decide) D.actif=true; else if(!D.dit&&et.phase==='jeu'&&et.tour===moi&&p){ D.dit=1; elAttends(et); } return; }
  if(D.quoi==='slot'){ if(et.phase!=='jeu'&&et.phase!=='depart') return; var mien=D.ref.indexOf(moi+':')===0; if(et.phase==='depart'&&(!mien||(EL.depart&&EL.depart.manche===et.manche&&EL.depart.fin&&!EL.depart.fait))) return; /* on ne déplace rien pendant qu'on regarde */ if(et.vus&&et.vus[moi]) return; D.actif=true; saSon('carte'); }
}
function saRetour(sc,D){ if(SA.attente&&D.quoi==='pioche') return; var e=sc.c[D.u]; if(e&&e.hold) return; if(e) e.cle=null; saSync(EL.etat,EL.moi); }
/* la carte est lâchée */
function saLacher(sc,D){
  saTenir(sc,D);
  var et=EL.etat, moi=EL.moi, c=saDepot(sc,D), p=et.pouvoir, mienne=c&&c!=='defausse'&&c.indexOf(moi+':')===0;
  if(D.quoi==='pioche'||D.quoi==='tenue'){
    var suite=function(){ var t=EL.etat; if(!t||t.tour!==moi||t.etape!=='decider') return false; if(t.pouvoir){ saRetour(sc,D); if(c) elAttends(t); return true; } if(c==='defausse') jouer({type:'jeter'}).then(function(ok){ if(!ok) saSync(EL.etat,moi); }); else if(mienne) jouer({type:'echanger',i:Number(c.split(':')[1])}); else saRetour(sc,D); return true; };
    saAideVue(); if(D.quoi==='tenue'||!suite()){ if(D.quoi==='pioche'){ var n=0, h=setInterval(function(){ if(suite()||++n>40) clearInterval(h); },60); } else suite(); } return;
  }
  var ref=D.ref, a=ref.split(':'), slot={j:a[0],i:Number(a[1])}, cc=et.mains[slot.j]&&et.mains[slot.j][slot.i], aMoi=slot.j===moi; saRetour(sc,D); if(!cc) return;
  var b=c&&c!=='defausse'?{j:c.split(':')[0],i:Number(c.split(':')[1])}:null;
  if(p&&p.par===moi&&(p.type==='valetnoir'||p.type==='valetrouge')&&b&&b.j!==slot.j){ EL.sel=null; jouer({type:'pouvoir',slot1:Object.assign({u:cc.u},slot),slot2:elVise(b)}); return; }
  if(p&&p.par===moi&&p.type==='don'&&aMoi&&b&&b.j===p.a){ toucherSlot(ref); return; }   /* je lui pose ma carte dans la main */
  if(c==='defausse'&&et.phase==='jeu'){ elColler(slot,cc.u); return; }
  if(aMoi&&b&&b.j===moi&&b.i!==slot.i&&(et.phase==='jeu'||et.phase==='depart')){ jouer({type:'ranger',de:slot.i,vers:b.i}); }
}
/* choisir une carte précise chez un adversaire : dames, valets, coller la carte d'un autre */
function saLoupePossible(et,moi){ var p=et.pouvoir, E=efEtape(); if(E&&et.phase==='jeu') return /^(autre|carte|cousin)$/.test(E.q); return et.phase==='jeu'&&!(et.vus&&et.vus[moi])&&(p?p.par===moi&&/^(damenoire|valet)/.test(p.type):!!et.defausse.length); }
function saLoupe(sc,v){
  var et=EL.etat, id=v.quoi==='slot'?v.ref.split(':')[0]:v.quoi==='coq'?v.id:null; if(SA.loupe){ var l=SA.loupe; SA.loupe=null; if(id===l&&v.quoi==='slot') return false; saSync(et,EL.moi); return true; }
  if(!sc.tel||et.joueurs.length<5||!id||id===EL.moi||!et.mains[id]||!et.pouvoir&&!efEtape()||!saLoupePossible(et,EL.moi)||!cibleSlot(id,0)&&!cibleSlot(id,1)&&!cibleSlot(id,2)&&!cibleSlot(id,3)) return false; if(et.mains[id].filter(Boolean).length<2&&v.quoi==='slot') return false; SA.loupe=id; saSon('carte'); saSync(et,EL.moi); return true;
}
/* une simple tape : comme avant */
function saTape(sc,D){
  var v=D.v, et=EL.etat, m=performance.now(), p=et.pouvoir; if(v.quoi!=='table') sc.tapT=0; if(saLoupe(sc,v)) return;
  if(v.quoi==='slot'){ toucherSlot(v.ref); return; } if(v.quoi==='marche'){ toucherMarche(v.i); return; } if(v.quoi==='pioche'){ toucherPioche(); return; } if(v.quoi==='defausse'){ toucherDefausse(); return; } if(v.quoi==='tenue') return;
  if(v.quoi==='coq'&&efEtape()&&/^(joueur|voisin)$/.test(efEtape().q)){ efToucher({j:v.id,i:-1}); return; }
  if(v.quoi==='coq'&&p&&p.par===EL.moi&&(p.type==='roinoir'||p.type==='etoile')){ EL.sel=null; jouer({type:'pouvoir',cible:v.id}); return; }
  if(sc.tapT&&m-sc.tapT<430){ sc.tapT=0; toquerTable(); return; } sc.tapT=m; if(EL.sel){ EL.sel=null; renderEL(); }
}

/* ============================================================
   DANS LA PAGE
   ============================================================ */
/* la boîte de la 3D ne bouge jamais : la page se redessine par-dessus */
function saFond(box){ var f=box.querySelector(':scope > .sa-fond'); if(!f){ f=document.createElement('div'); f.className='sa-fond'; box.insertBefore(f,box.firstChild); } return f; }
function saEnJeu(){ return !!(EL.ouvert&&EL.etat&&EL.code&&EL.etat.phase!=='salon'&&coqJ(EL.etat,EL.moi)); }
function saAfficher(box){
  var f=box.querySelector(':scope > .sa-fond'); if(!saEnJeu()||saEtat()==='non'){ if(f){ f.parentNode.removeChild(f); if(N3.sSalle){ n3Finir(N3.sSalle); } } box.classList.remove('salle','sa-attend','haut'); return false; }
  f=saFond(box); box.classList.add('salle'); box.classList.toggle('haut',saVue()==='haut'); box.classList.toggle('sa-attend',saEtat()!=='prete'); if(saEtat()!=='prete') return true;
  try{ var sc=N3.sSalle; if(sc&&(sc.fini||sc.toile.perdu)){ if(!sc.fini) n3Finir(sc); sc=null; } if(!sc) sc=saScene(f); saGestes(f); n3Loger(sc,f); if(sc.tel===null) saCadre(sc); else saSync(EL.etat,EL.moi); }catch(e){ if(window.console) console.warn('table de jeu 3D',e); SA.non=true; if(N3.sSalle) n3Finir(N3.sSalle); box.classList.remove('salle','sa-attend'); if(f.parentNode) f.parentNode.removeChild(f); setTimeout(renderEL,0); return false; } return true;
}
/* on quitte la table : la toile retourne au menu */
function saFermer(){ var sc=N3.sSalle, b=document.getElementById('enligne'), f=b&&b.querySelector('.sa-fond'); soFondArreter(); if(sc) n3Finir(sc); if(f) f.parentNode.removeChild(f); if(b) b.classList.remove('salle','sa-attend'); SA.doigt=SA.attente=SA.loupe=null; try{ if(mn3Ouvert()&&MN3.neuf&&!MN3.fini) n3Prendre(MN3,'mn3-c'); else apresRender3D(); }catch(e){} }
/* les premières fois, un doigt montre le geste : de la pioche vers soi, puis sur sa carte */
function saAide(){
  var sc=N3.sSalle, n=0, a, b; try{ n=Number(localStorage.getItem('coq:sa:aide'))||0; }catch(e){} if(n>=3||!sc||sc.tel===null||!sc.w||!(sc.jouable||sc.decide)||SA.doigt||EL.sel||EL.etat.vus&&EL.etat.vus[EL.moi]) return ''; saCamera(sc,sc.temps||0);
  a=saEcran(sc,sc.jouable?saTasMemo(sc,Math.max(0,(SA.tas||1)-1),.5).p:sc.aer?saPoseTenue(sc).p:saDevant(sc,sc.tel?0:.44,sc.tel?-.285:-.32,2.75,1).p); b=sc.jouable?(sc.aer?saEcran(sc,saPoseTenue(sc).p):{x:sc.w*(sc.tel?.5:.72),y:sc.h*.64}):saEcran(sc,saPoseSlot(sc.moi,1,Math.max(2,sc.moi.n||4),false).p);
  return '<div class="sa-main" aria-hidden="true" style="left:'+Math.round(a.x)+'px;top:'+Math.round(a.y)+'px;--dx:'+Math.round(b.x-a.x)+'px;--dy:'+Math.round(b.y-a.y)+'px"><svg viewBox="0 0 48 60" width="44" height="55"><path d="M17 4a5 5 0 0 1 10 0v21l1-1a4.6 4.6 0 0 1 8 2l.6 1a4.4 4.4 0 0 1 7.4 3v11c0 9-6.6 17-17 17-8 0-12-3.600-15.500-10L4.600 35a4.700 4.700 0 0 1 7.600-5.200L17 35z" fill="#FFF6E4" stroke="#141A36" stroke-width="2.600" stroke-linejoin="round"/></svg></div>';
}
function saAideVue(){ try{ var n=Number(localStorage.getItem('coq:sa:aide'))||0; if(n<3) localStorage.setItem('coq:sa:aide',n+1); }catch(e){} }
/* pour les tests */
if(/[?&]local=1/.test(location.search)) window.__salle={sa:SA,ouvrir:function(){ ouvrirEnLigne(); },robots:function(n){ jouerRobots(n); },rejoindre:function(c){ return rejoindreTable(c); },el:function(){ return EL; }, toucher:function(ref){ toucherSlot(ref); }, marche:function(i){ toucherMarche(i); }, reste:function(){ return departReste(EL.etat); }, folk:function(s){ efToucher(s); }, joue:function(x){ return jouer(x); }, cible:function(j,i){ return cibleSlot(j,i); }, seuls:function(n,v,g){ var r=renderEL; renderEL=function(){}; RO.vite=v||.004; jouerRobots(n,!!g); if(g){ roJouer(EL.moi,{type:'regles',regles:g}); roJouer(EL.moi,{type:'demarrer'}); } RO.l[EL.moi]={sur:.8,vu:{},tours:0}; RO.cle=null; roReflechir(); return function(){ renderEL=r; RO.vite=1; }; },dormir:function(){ RO.l={}; RO.minuteurs.forEach(clearTimeout); },jouer:function(id,x){ return id===EL.moi?jouer(x):roJouer(id,x); },mettre:function(f){ var e=coqClone(EL.etat); f(e); EL.etat=e; EL.version++; renderEL(); },etat:saEtat,victoire:function(id){ fxVictoire(N3.sSalle,id); },scene:function(){ return N3.sSalle; },pas:function(s,f){ f=f||30; for(var i=0;i<s*f;i++) n3PasScene(N3.sSalle,1/f); },rendre:function(){ n3Rendre(N3.sSalle); },portrait:function(k){ /* un coq seul, de près : pour fabriquer les images du salon */ var sc=N3.sSalle, e=EL.etat, j=e.joueurs[1]; if(sc.pk!==k){ sc.pk=k; Object.keys(sc.adv).forEach(function(id){ saRetirer(sc,sc.adv[id]); }); sc.adv={}; e.joueurs=e.joueurs.slice(0,2); j.coul=COQ_COULEURS[k]; sc.planN=null; saSync(e,EL.moi); }
  var A=sc.adv[j.id]; sc.camera3=function(){ var C=sc.cam, h=SA.Y+A.haut+1.28*A.S; C.position.set(A.x+.55,h+.30,A.z+4.6); C.fov=27; C.lookAt(A.x+.03,h+.06,A.z); C.clearViewOffset(); C.updateProjectionMatrix(); C.updateMatrixWorld(true); }; },ecran:function(A){ var sc=N3.sSalle, r=sc.boite.getBoundingClientRect(), v=saEcran(sc,new THREE.Vector3(A.x,SA.Y+A.haut+1.1*A.S,A.z)); return {x:r.left+v.x,y:r.top+v.y}; },ou:function(q){ var sc=N3.sSalle, r=sc.boite.getBoundingClientRect(), p; if(q==='pioche') p=saTasMemo(sc,Math.max(0,SA.tas-1),.5).p; else if(q==='defausse') p=saLieu(sc,'defausse'); else for(var k in sc.c) if(sc.c[k].slot===q||sc.c[k].lieu===q) p=sc.c[k].p; if(!p) return null; var v=saEcran(sc,p); return {x:r.left+v.x,y:r.top+v.y}; }};
