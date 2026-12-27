/* ============================================================
   LA TABLE DES SCORES, NOUVELLE 3D
   Même mécanique que tableau3d.js (scores, jauges, crises, explosions) :
   ici, seulement ce qui se voit. Colonnes de noyer et de laiton, plaque
   d'émail, gros chiffres d'ivoire, règle 50 et 100.
   ============================================================ */
var TB3_E=1; /* tout est un peu plus grand dans la nouvelle 3D */
function tb3Mesures(neuf){ var I=neuf&&N3.info.table; TB3_E=neuf?1.266:1; TB3_L=neuf?I.l:1.96; TB3_H=neuf?I.h:1.62; TB3_P=neuf?I.p:1.12; TB3_PAS=neuf?2.98:2.36; TB3_S=neuf?I.S:TB3_H+.115; TB3_R=neuf?.80:.56; TB3_RL=neuf?.748:.5; TB3_COIF=neuf?.285:.17; }
function n3TablePrete(){ return n3Pret()&&!!N3.tableOk; }
function n3ChargerTable(){ if(N3.table) return N3.table; return N3.table=Promise.all([n3Paquet('table.bin'),n3Image('ciel-table.webp'),n3Image('ciel-table-rive.webp'),n3Decor()==='stade'?n3ChargerStade():null]).then(function(){ N3.tableOk=true; return true; },function(e){ if(window.console) console.info('nouvelle 3D : table absente',e&&e.message||e); return false; }); }
/* la même teinte, plus dense : le rendu délave les couleurs très claires */
function n3Franc(c){ var h={}, k=new THREE.Color(c); k.getHSL(h); k.setHSL(h.h,Math.min(1,h.s*1.25+.1),h.l*.80); return '#'+k.getHexString(); }
/* la table est ouverte avant que ses formes soient là : on garde la grille quelques secondes,
   plutôt que de montrer l'ancienne 3D puis de tout changer sous les yeux */
function n3TableVient(){
  if(n3TablePrete()||!n3Voulu()||N3.etat==='non'||N3.etat==='lourd'||N3.tableRatee||!N3.promesse) return false;
  if(!N3.tAtt){ N3.tAtt=Date.now(); var re=function(){ if(document.getElementById('tb3d')) monterTB3(); }; setTimeout(re,7100); n3Charger().then(function(ok){ return ok?n3ChargerTable():false; }).then(function(ok){ if(!ok) N3.tableRatee=true; re(); }); }
  return Date.now()-N3.tAtt<7000;
}
/* le décor de la table : celui que l'appareil a choisi. L'écran copié sur le PC suit le téléphone, même si le PC a l'autre décor */
function n3TableDecor(k){ N3.decTable=k==='stade'?'stade':'mer'; if(N3.decTable==='stade'&&!N3.stade&&n3Pret()) n3ChargerStade().then(function(ok){ if(ok&&document.getElementById('tb3d')) monterTB3(); }); }
function n3TableStade(){ return N3.decTable==='stade'&&!!N3.stade; }
function n3Rien(o){ o=o||{}; o.dispose=function(){}; return o; }
function n3ColScore(sc,j,lim){
  var I=N3.info.table, G=new THREE.Group(), la={value:new THREE.Vector4(0,0,0,0)}, U;
  var c={G:G,neuf:true,sc:sc,j:j,lim:lim,id:j.id,aff:0,affiche:null,niv:0,nivV:0,ag:0,ch:0,px:0,pz:0,vx:0,vz:0,tx:0,tz:0,tvx:0,tvz:0,crise:0,braise:0,fumeT:0,rec:0,recV:0,pulse:0,choc:0,gris:0,lampe:la};
  c.matL=n3Rien({emissiveIntensity:.8}); c.matA=n3Rien({emissiveIntensity:.5}); c.matM=n3Rien(); c.matG=n3Rien(); c.pilier=new THREE.Object3D(); G.add(c.pilier);
  c.matP=n3Matiere({lampe:la,mer:!sc.stade}); var corps=new THREE.Mesh(n3Geo('ts_fixe'),c.matP); corps.castShadow=corps.receiveShadow=true; G.add(corps);
  c.matE=n3Matiere({}); c.matE.userData.u.uTe.value.set(j.c); G.add(new THREE.Mesh(n3Geo('ts_barrette'),c.matE)); c.neon=new THREE.Mesh(n3Geo('ts_neon'),n3Lumiere(j.c,4)); G.add(c.neon);
  c.face=new THREE.Mesh(new THREE.PlaneGeometry(2.20,1.82),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false})); c.face.position.set(0,1.15,I.p/2+.068); c.face.renderOrder=2; G.add(c.face);
  c.matC=n3Matiere({}); c.chiffres=new THREE.Group(); c.chiffres.position.set(0,1.055,I.p/2+.050); c.nb=new THREE.Mesh(new THREE.BufferGeometry(),c.matC); c.nb.castShadow=true; c.chiffres.add(c.nb); G.add(c.chiffres);
  var J=c.J=new THREE.Group(); J.position.y=I.S; G.add(J); c.r0=t3hasard(j.id.length*7+j.n.length*3+j.n.charCodeAt(0))*6;
  c.matV=n3Verre(sc,0,I.hv); c.tube=new THREE.Mesh(n3Geo('ts_verre'),c.matV); c.tube.renderOrder=3; J.add(c.tube);
  c.matQ=tb3Liquide(sc,n3Franc(j.c),c.r0); c.liq=new THREE.Mesh(sc.geo.liquide,c.matQ); c.liq.frustumCulled=false; J.add(c.liq);
  /* la règle de laiton et ses deux plaques : la moitié, et la limite en rouge */
  c.grad=new THREE.Group(); J.add(c.grad); c.regle=new THREE.Mesh(n3Geo('ts_regle'),c.matP); c.grad.add(c.regle); c.pl=[[50,Math.round(lim/2),I.x50],[100,lim,I.x100]].map(function(v){ var g=new THREE.Group(), m=new THREE.Mesh(n3Geo('ts_pl'+v[0]),c.matP), t=n3MotMesh(String(v[1]),.27,v[0]===50?.36:.50,sc.matIv||(sc.matIv=n3Matiere({}))); t.position.set(v[2],0,.185); g.add(m); g.add(t); g.v=v[0]/100; c.grad.add(g); return g; });
  var C=c.coiffe=new THREE.Group(); C.position.y=sc.hp; J.add(C); var cp=new THREE.Mesh(n3Geo('ts_coiffe'),c.matP); cp.castShadow=true; C.add(cp); c.matS=n3Matiere({}); c.matS.userData.u.uTe.value.set(j.c); c.soupape=new THREE.Mesh(n3Geo('ts_pomme'),c.matS); c.soupape.castShadow=true; C.add(c.soupape); c.anneau=new THREE.Object3D();
  c.plafond=new THREE.Mesh(new THREE.CircleGeometry(.62,28),n3Lumiere('#FFE2B0',2.6)); c.plafond.rotation.x=Math.PI/2; c.plafond.position.y=-.056; C.add(c.plafond);
  var X=c.reste=new THREE.Group(); X.position.y=I.S; X.visible=false; G.add(X); c.matR=n3Verre(sc,-.31,.62); var mo=new THREE.Mesh(sc.geo.moignon,c.matR); mo.position.y=.31; X.add(mo); c.matB=new THREE.MeshBasicMaterial({color:'#FF5A1E'}); var br=new THREE.Mesh(sc.geo.braise,c.matB); br.rotation.x=-Math.PI/2; br.position.y=.02; X.add(br);
  c.bern=new THREE.Mesh(n3Geo('coquillages'),c.matP); G.add(c.bern);
  c.halo=new THREE.Sprite(new THREE.SpriteMaterial({map:tb3Halo(j.c),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending})); c.halo.scale.set(6.6,6.6,1); c.halo.position.set(0,I.h*.9,-1.1); G.add(c.halo);
  /* toucher une colonne : une boîte simple suffit */
  var z=new THREE.Mesh(new THREE.BoxGeometry(I.l,I.S+I.hv+.3,I.p),new THREE.MeshBasicMaterial({visible:false})); z.position.y=(I.S+I.hv+.3)/2; z.userData.col=c; G.add(z); c.cibles=[z];
  n3Hauteur(sc,c); sc.monde.add(G); tb3Face(c); tb3Nombre(c,0); return c;
}
/* une ou deux rangées : le verre et la règle raccourcissent, pas les chiffres */
function n3Hauteur(sc,c){ var k=sc.hp/N3.info.table.hv; c.tube.scale.y=k; c.regle.scale.y=k; c.pl.forEach(function(g){ g.position.y=(.09+(N3.info.table.hv-.14)*g.v)*k; }); if(!c.mort) c.coiffe.position.y=sc.hp; }
function n3Nombre(c,n){
  if(c.affiche===n) return; c.affiche=n; var s=(n<0?'-':'')+Math.abs(n), K=N3.nb||(N3.nb={}), q=K[s]; if(!q){ q=K[s]=n3Mot(s); N3.geo['nb'+s]=q.g; } c.nb.geometry=q.g; var h=Math.min(1.20,(N3.info.table.l-.58)/q.l); c.chiffres.scale.setScalar(h); c.echC=h;
}
/* le nom sur la barrette, les rôles dans des médaillons, le danger en bas */
function n3FaceScore(col){
  var j=col.j, lim=col.lim, W=1100, H=910, c=col.toile, hors=j.h&&(col.mort||!col.crise), ui='"Atkinson Hyperlegible","Segoe UI",sans-serif'; if(!c){ c=col.toile=document.createElement('canvas'); c.width=W; c.height=H; } var x=c.getContext('2d'); x.clearRect(0,0,W,H); x.textBaseline='middle';
  var bd=(j.b||'').trim(), L=[]; if(bd){ try{ L=Array.from(new Intl.Segmenter('fr',{granularity:'grapheme'}).segment(bd),function(s){ return s.segment; }).filter(function(s){ return s.trim(); }); }catch(e){ L=[bd]; } } L=L.slice(0,3); var y=155, r=74, X=W-128;
  L.slice().reverse().forEach(function(e){ x.fillStyle='#1B2658'; x.beginPath(); x.arc(X,y,r,0,7); x.fill(); x.lineWidth=9; x.strokeStyle='#C98A2E'; x.stroke(); x.lineWidth=2.5; x.strokeStyle='#FFE2A0'; x.beginPath(); x.arc(X,y,r+1,0,7); x.stroke(); x.fillStyle='#000'; x.textAlign='center'; x.font='88px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.fillText(e,X,y+7); X-=r*2+14; });
  var g0=70, d0=L.length?X+r-6:W-70; x.fillStyle=hors?'#3A3F55':'#0A1030'; x.textAlign='center'; tb3Texte(x,j.n.toUpperCase(),(g0+d0)/2,y+4,158,'800 condensed',d0-g0);
  y=812; if(j.g){ x.fillStyle='#FFD36B'; tb3Texte(x,'Vainqueur',W/2,y,104,'700',W-140,ui); } else if(j.h&&!hors){ x.fillStyle='#FF8A6E'; tb3Texte(x,'Ça déborde\u2026',W/2,y,98,'700',W-140,ui); } else if(j.h){ x.fillStyle='#8A90A6'; tb3Texte(x,'Éliminé',W/2,y,98,'700',W-140,ui); }
  else { var d=j.p!==''?j.p+' %':''; x.fillStyle='#F6E9CF'; x.textAlign=d?'left':'center'; tb3Texte(x,'mort dans '+Math.max(0,lim-j.t),d?74:W/2,y,90,'700',W-(d?370:140),ui); if(d){ x.textAlign='right'; x.fillStyle='#A9D9CC'; tb3Texte(x,d,W-74,y,90,'700',260,ui); } }
  if(!col.texF){ col.texF=new THREE.CanvasTexture(c); col.texF.colorSpace=THREE.SRGBColorSpace; col.texF.anisotropy=8; col.face.material.map=col.texF; col.face.material.needsUpdate=true; } col.texF.needsUpdate=true;
}
function n3PasColScore(sc,c,dt,T){
  var a=sc.uCiel.a.value, k=1-c.gris*.30, L=c.matL.emissiveIntensity, r=Math.max(0,c.aff/c.lim), dg=c.mort?0:Math.max(0,Math.min(1,(r-.8)/.12)), u=c.matS.userData.u, R=sc.rouge||(sc.rouge=new THREE.Color('#E0140A')), K=sc.coK||(sc.coK=new THREE.Color());
  c.neon.material.color.copy(c.neon.material.userData.c).multiplyScalar((1.1+L*2.2)*Math.max(.05,1-c.gris)); c.matP.color.setScalar(k); c.matE.color.setScalar(k*(1-c.gris*.25)); n3Griser(c,c.gris); u.uTe.value.set(c.j.c).lerp(R,dg); u.uEc.value=.05+dg*(.5+.5*Math.sin(T*6))*1.4+c.crise*2;
  c.lampe.value.set(c.G.position.x,c.G.position.y+TB3_S+sc.hp-.10,c.G.position.z,c.mort?0:(1.7+c.pulse*1.2)*(1.3-.3*a)); c.plafond.material.color.copy(c.plafond.material.userData.c).multiplyScalar(c.mort?.1:2.2+c.pulse); c.halo.material.opacity*=.55;
  c.bern.position.y=-c.G.position.y; c.bern.visible=!sc.stade&&c.G.position.y>.35;
}
/* un bord sombre derrière les lettres : lisibles sur le ciel comme sur la fumée */
function n3Contour(){
  if(N3.matCt) return N3.matCt; var m=N3.matCt=new THREE.MeshBasicMaterial({color:'#060A20',transparent:true}); m.onBeforeCompile=function(s){ s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.xy+=normalize(normal.xy+vec2(1e-5))*step(.05,length(normal.xy))*.060;transformed.z-=.12;'); }; return m;
}
/* les textes qui s'envolent (+12, Coq réussi, Éliminé) : de vraies lettres, face à la caméra */
function n3Bulle(sc,txt,coul,taille){
  var K=sc.matTx||(sc.matTx={}), m=K[coul]; if(!m){ m=K[coul]=n3Matiere({}); m.color.set({'#FF7A66':'#FF2A18','#7FE3C6':'#3BE0A8','#FFD36B':'#FFBE30','#FFE3B0':'#FFFFFF'}[coul]||coul); m.userData.u.uEc.value=.30; m.transparent=true; }
  var q=n3Mot(String(txt).replace('\u2212','-').replace('\u2026','...')), H=Math.min(.52*(taille||1),3/q.l), g=new THREE.Group(), o=new THREE.Group(), l=new THREE.Mesh(q.g,m), b=new THREE.Mesh(q.g,n3Contour()); o.scale.setScalar(H); b.renderOrder=19; l.renderOrder=20; b.onBeforeRender=function(R){ R.clearDepth(); }; o.add(b); o.add(l); g.add(o); g.userData.l=q.l*H; g.quaternion.copy(sc.cam.quaternion);
  g.material={map:{dispose:function(){}},dispose:function(){ q.g.dispose(); },set opacity(v){ o.scale.setScalar(Math.max(.001,H*v)); }}; return g;
}
/* le jus qui gicle brille comme un liquide, les étincelles éclairent, les éclats sont du verre */
function n3Gouttes(K){
  K.go.material.dispose(); K.go.material=new THREE.MeshStandardMaterial({color:'#fff',roughness:.10,envMapIntensity:1.2}); K.go.material.onBeforeCompile=function(s){ s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vColor*(max(vColor.r,max(vColor.g,vColor.b))>1.6?1.:.24);diffuseColor.rgb=min(diffuseColor.rgb,vec3(1.));'); };
  var e=K.ec.material; e.metalness=0; e.roughness=.03; e.envMapIntensity=2.4; e.opacity=.44; e.emissiveIntensity=0;
}
