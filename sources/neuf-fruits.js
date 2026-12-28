/* ============================================================
   LES FRUITS DÉFENDUS, NOUVELLE 3D
   51 fruits sculptés un par un (sources/refonte3d/fruits.py et fruits2.py). La liste montre
   leurs photos (3d/fv-<cle>.webp) ; la fiche montre le vrai objet, posé
   au-dessus d'une colonne, qu'on tourne au doigt (3d/fr-<cle>.bin, chargé à la
   demande). Si un fichier manque, l'ancien fruit prend sa place.
   ============================================================ */
function n3FruitPhoto(cle){ var f=N3_FI['fv-'+cle+'.webp']; return f&&n3Voulu()&&!(N3.sansPhoto&&N3.sansPhoto[cle])?f:null; }
/* une photo qui n'arrive pas : l'ancienne vignette */
document.addEventListener('error',function(e){ var i=e.target, c=i&&i.getAttribute&&i.getAttribute('data-fv'), s; if(!c) return; (N3.sansPhoto=N3.sansPhoto||{})[c]=1; i.removeAttribute('data-fv'); try{ s=fruitVignette(fruitDe(c)); }catch(x){} if(s) i.src=s; else i.style.visibility='hidden'; },true);
document.addEventListener('load',function(e){ var i=e.target; if(i&&i.getAttribute&&i.getAttribute('data-fv')) i.classList.add('pret'); },true);

function n3ChargerFruit(cle){ var L=N3.fruits||(N3.fruits={}); return L[cle]||(L[cle]=n3Paquet('fr-'+cle+'.bin').then(function(){ return true; },function(e){ delete L[cle]; if(window.console) console.info('fruit 3D absent',cle,e&&e.message||e); return false; })); }
/* lumière et verre teintés : la couleur vient des sommets */
function n3FruitLueur(){ return new THREE.ShaderMaterial({uniforms:{t:{value:0},f:{value:1.7}},vertexShader:'attribute vec4 aC;varying vec4 vC;void main(){vC=aC;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec4 vC;uniform float t,f;void main(){vec3 c=mix(vC.rgb/12.92,pow((vC.rgb+.055)/1.055,vec3(2.4)),step(vec3(.04045),vC.rgb));gl_FragColor=vec4(c*vC.a*1.6*f*(.90+.10*sin(t*3.1)),1.);}'}); }
function n3FruitVerre(sc){
  var C=sc.uCiel; return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{tFond:C.tFond,zFond:C.zFond,a:C.a,rS:C.rS,dS:C.dS},
    vertexShader:'attribute vec4 aC;varying vec4 vC;varying vec3 vN,vP;void main(){vC=aC;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:'precision highp float;varying vec4 vC;varying vec3 vN,vP;'+N3_CIEL+'vec3 lam(vec3 d){vec3 c=vec3(0.);'+N3.lampes+'return c;}void main(){vec3 V=normalize(cameraPosition-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;float nv=max(dot(N,V),0.),F=.04+.96*pow(1.-nv,5.);vec3 R=reflect(-V,N),S=n3Ciel(normalize(vec3(R.x,abs(R.y)+.01,R.z)),2.5);S=mix(S*vec3(.25,.35,.6),S,step(0.,R.y))+lam(R)*1.5;vec3 t=pow(vC.rgb,vec3(2.2));float bo=pow(1.-nv,1.7),al=clamp(vC.a*1.6*(.45+1.05*bo),0.,.94);vec3 k=S*F*1.1+t*al*(.55+.75*bo)*mix(.55,1.15,a);al=clamp(al+F*.25,0.,1.);gl_FragColor=vec4(k,al);}'});
}
function n3PoserFruit(sc,cle){
  var fr=fruitDe(cle), I=N3.info['fr_'+cle], G=sc.fruitG, c=fr.d.lueur||fr.d.c1, k, m; while(G.children.length) G.remove(G.children[0]);
  k=Math.min(2.50/(I.haut-I.bas),1.34/I.large); sc.fruitK=k; sc.fruitH=(I.haut-I.bas)*k;
  m=new THREE.Mesh(n3Geo('fr_'+cle),sc.matF); m.castShadow=true; G.add(m); /* pas d'ombre portée sur lui-même : l'ombre douce est déjà peinte dans ses sommets */
  if(N3.f['fr_'+cle+'_e']) G.add(new THREE.Mesh(n3Geo('fr_'+cle+'_e'),sc.matE)); if(N3.f['fr_'+cle+'_v']){ m=new THREE.Mesh(n3Geo('fr_'+cle+'_v'),sc.matV); m.renderOrder=3; G.add(m); }
  G.position.y=-(I.bas+I.haut)/2; sc.fruitA=I.angle||0; sc.ang=0; sc.vit=0; sc.libre3=9; sc.pop=0; sc.cleF=cle;
  sc.neon.material.userData.c.set(c); sc.gelee.material.userData.c.set(c); sc.halo.material.map=tb3Halo(c); sc.halo.material.needsUpdate=true; sc.fond3.material.map=sc.halo.material.map; sc.fond3.material.needsUpdate=true;
  if(sc.nom.geometry.attributes.position) sc.nom.geometry.dispose(); var q=n3Mot(fr.nom), t=Math.min(.27,1.36/q.l); sc.nom.geometry=q.g; sc.nom.scale.setScalar(t); sc.actif=sc.temps+6;
  n3Gerbe(sc,new THREE.Vector3(0,sc.y3,.7),26,.75,[c,'#FFF0C0','#FFD25A']);
}
var N3_FRUIT_CAD={y:3.80,h:3.62,l:3.2,p:.050,g:1.02,pied:1.02};
function n3MonterFruit(boite,cle){
  var sc=N3.sFruit; if(sc&&(sc.fini||sc.toile.perdu)){ if(!sc.fini) n3Finir(sc); sc=null; }
  if(!sc){
    sc=N3.sFruit=n3Scene(boite,Object.assign({},N3_FRUIT_CAD)); var g=sc.g, M=n3Matiere({mer:true}), co=new THREE.Mesh(n3Geo('col_corps'),M), be=new THREE.Mesh(n3Geo('coquillages'),M); co.castShadow=co.receiveShadow=true; g.add(co); be.position.y=-N3_FRUIT_CAD.g; g.add(be);
    sc.neon=new THREE.Mesh(n3Geo('col_neon'),n3Lumiere('#fff',3)); sc.gelee=new THREE.Mesh(n3Geo('col_gelee'),n3Lumiere('#fff',1)); g.add(sc.neon); g.add(sc.gelee); sc.nom=new THREE.Mesh(new THREE.BufferGeometry(),n3Matiere({})); sc.nom.material.userData.u.uEc.value=.06; sc.nom.position.set(0,.51,MN3_P/2+.034); g.add(sc.nom);
    sc.fond3=new THREE.Mesh(new THREE.CircleGeometry(.66,48),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})); sc.fond3.rotation.x=-Math.PI/2; sc.fond3.position.y=1.29; g.add(sc.fond3);
    sc.halo=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,opacity:.42,depthWrite:false,blending:THREE.AdditiveBlending})); sc.halo.scale.set(5.6,5.6,1); g.add(sc.halo);
    sc.matF=n3Matiere({}); sc.matE=n3FruitLueur(); sc.matV=n3FruitVerre(sc); sc.fruitP=new THREE.Group(); sc.fruitG=new THREE.Group(); sc.fruitP.add(sc.fruitG); g.add(sc.fruitP); sc.y3=N3_FRUIT_CAD.g+3.05; sc.pas3=function(dt,T){ n3PasFruit(sc,dt,T); };
  }
  if(sc.cleF!==cle) n3PoserFruit(sc,cle); n3Loger(sc,boite);
  if(!boite.__n3doigt){ boite.__n3doigt=true; var gl=null, dt0=0;
    boite.addEventListener('pointerdown',function(e){ var sc=N3.sFruit; if(!sc||sc.fini) return; gl=e.clientX; dt0=performance.now(); sc.vit=0; sc.libre3=0; try{ boite.setPointerCapture(e.pointerId); }catch(x){} });
    boite.addEventListener('pointermove',function(e){ var sc=N3.sFruit; if(gl===null||!sc||sc.fini) return; var d=(e.clientX-gl)*.011, n=performance.now(); sc.ang+=d; sc.vit=d/Math.max(.008,(n-dt0)/1000); dt0=n; gl=e.clientX; sc.libre3=0; sc.actif=sc.temps+4; });
    ['pointerup','pointercancel'].forEach(function(n){ boite.addEventListener(n,function(){ gl=null; }); }); boite.__n3tient=function(){ return gl!==null; }; }
}
function n3PasFruit(sc,dt,T){
  var P=sc.fruitP, tient=sc.boite.__n3tient&&sc.boite.__n3tient(), I; sc.libre3+=dt; sc.pop=Math.min(1,sc.pop+dt*1.7);
  if(!tient){ sc.ang+=Math.max(-14,Math.min(14,sc.vit))*dt; sc.vit*=Math.pow(.06,dt); }
  /* lâché depuis un moment : il revient montrer sa face, en se balançant */
  if(!tient&&sc.libre3>2.2){ var but=Math.round(sc.ang/6.2832)*6.2832+(sc.lent?0:Math.sin(T*.55)*.62); sc.ang+=(but-sc.ang)*Math.min(1,dt*1.5); }
  var p=sc.pop, e=p<1?1-Math.pow(1-p,3)*Math.cos(p*7.5):1; P.scale.setScalar(Math.max(.01,sc.fruitK*e)); P.position.y=2.98+(sc.lent?0:Math.sin(T*1.35)*.055)+(1-Math.min(1,e))*-.5; P.rotation.set(sc.lent?0:Math.sin(T*.9)*.035,sc.fruitA+sc.ang,sc.lent?0:Math.sin(T*.7+1)*.03);
  sc.neon.material.color.copy(sc.neon.material.userData.c).multiplyScalar(2.6+Math.sin(T*2)*.5); sc.gelee.material.color.copy(sc.gelee.material.userData.c).multiplyScalar(.16); sc.halo.position.set(0,2.98,-1.5); sc.halo.material.opacity=.30+.06*Math.sin(T*1.7)+.5*Math.pow(1-p,2); sc.fond3.material.color.setScalar(1.25+Math.sin(T*2.4)*.25); sc.matE.uniforms.t.value=T; sc.matF.userData.u.uFe.value=.10+.36*sc.uCiel.a.value;
  if(!sc.lent&&Math.random()<dt*2.2&&sc.gouttes.length<sc.nGouttes){ var a=Math.random()*6.283; sc.gouttes.push({p:new THREE.Vector3(Math.cos(a)*1.15,N3_FRUIT_CAD.g+1.4+Math.random()*.4,Math.sin(a)*1.15),v:new THREE.Vector3(-Math.sin(a)*.35,.55+Math.random()*.5,Math.cos(a)*.35),s:.012+Math.random()*.018,c:sc.gelee.material.userData.c.clone().lerp(new THREE.Color('#FFE2A0'),.5).multiplyScalar(2.2),vie:2.2,t:0,g:0}); }
}
/* la fiche s'ouvre : la photo d'abord, puis le vrai fruit dès qu'il est là */
function n3VueFruit(){
  var b=document.getElementById('fruitvue'); if(!b||!n3Pret()) return false; var cle=b.getAttribute('data-fruit'); if(!N3_FI['fr-'+cle+'.bin']||N3.fruitNon) return false;
  if(!N3.info['fr_'+cle]){ n3ChargerFruit(cle).then(function(ok){ if(!ok) N3.fruitNon=true; var v=document.getElementById('fruitvue'); if(v&&v.getAttribute('data-fruit')===cle) monterFruit3D(); if(!ok) setTimeout(function(){ N3.fruitNon=false; },20000); }); return true; }
  try{ n3MonterFruit(b,cle); return true; }catch(e){ if(window.console) console.warn('fruit 3D',e); N3.fruitNon=true; if(N3.sFruit) n3Finir(N3.sFruit); return false; }
}
