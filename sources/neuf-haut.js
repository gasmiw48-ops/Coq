/* ============================================================
   LA TABLE VUE D'EN HAUT
   La même partie et la même 3D, mais la caméra passe au-dessus : tout le monde
   est autour de la table, mes cartes en bas, la pioche et la défausse au milieu.
   C'est la vue de départ ; un bouton remet la vue assise (neuf-salle.js).
   Formes : 3d/salle.bin (refonte3d/salle.py, « haut »).
   ============================================================ */
function saVue(){ if(!SA.vue) SA.vue=elLS('coq:sa:vue')==='assis'?'assis':'haut'; return SA.vue==='haut'&&N3.f&&!N3.f.sa_haut_tel?'assis':SA.vue; }
function saVueChanger(){
  SA.vue=saVue()==='haut'?'assis':'haut'; elLS('coq:sa:vue',SA.vue); var sc=N3.sSalle;
  if(sc&&!sc.fini&&sc.w){ var C=sc.cam; sc.tr={t:0,p:C.position.clone(),q:C.quaternion.clone(),f:C.fov}; sc.planN=-1; SA.loupe=null; saCadre(sc); sc.actif=sc.temps+3; } renderEL();
}
/* ---------- le décor : table aux coins ronds, plateau, ponton, barques ---------- */
function saHautScene(sc){
  if(sc.H) return sc.H; var g=new THREE.Group(), H=sc.H={g:g,sieges:[]}; sc.g.add(g);
  function pose(nom,om,ou,ro){ var o=new THREE.Mesh(n3Geo(nom),sc.matB); o.receiveShadow=true; o.castShadow=!!om; o.renderOrder=ro||2; (ou||g).add(o); return o; }
  H.tables={tel:pose('sa_haut_tel',true),pc:pose('sa_haut_pc',true)}; H.plateau=pose('sa_plateau',true,g,1); H.ponton={tel:pose('sa_ponton_tel',false,g,5),pc:pose('sa_ponton_pc',false,g,5)}; H.ponton.tel.position.y=H.ponton.pc.position.y=-.98; H.ponton.pc.scale.x=.885;
  var D=H.decor=new THREE.Group(); g.add(D); [[-5.30,-3.75,.3],[5.30,-3.75,2.6],[-5.30,3.85,-1.2],[5.30,3.85,1.9]].forEach(function(p){ var b=pose('sa_bitte',false,D,5); b.position.set(p[0],-.97,p[1]); b.rotation.y=p[2]; b.scale.setScalar(.95); });
  H.barques=[[-7.35,-.9,.06,1],[7.40,.7,Math.PI-.05,1.04]].map(function(p){ var b=pose('sa_pointu',false,D,6); b.rotation.order='YXZ'; b.userData={x:p[0],z:p[1],a:Math.PI/2+p[2]}; b.scale.setScalar(p[3]); return b; });
  var bo=pose('sa_boules',true,D,3); bo.position.set(-4.72,.015,2.55); bo.scale.setScalar(.78);
  sc.moi.tapis=saTapis(sc); return H;
}
/* une lueur au sol, arrondie : la place de celui qui joue */
function saTapis(sc){
  var m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:{value:new THREE.Vector2(2,1)},c:{value:new THREE.Color('#FFC45A')},o:{value:0}},vertexShader:'uniform vec2 t;varying vec2 v;void main(){v=position.xy*(t+.8);gl_Position=projectionMatrix*modelViewMatrix*vec4(v,0.,1.);}',
    fragmentShader:'precision highp float;uniform vec2 t;uniform vec3 c;uniform float o;varying vec2 v;void main(){vec2 q=abs(v)-t*.5+.14;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.14;float l=smoothstep(.020,.008,abs(d)),e=exp(-max(d,0.)*9.)*step(0.,d)*.42+smoothstep(-.35,.0,d)*step(d,0.)*.16;gl_FragColor=vec4(c*(l*1.1+e)*o,1.);}'}));
  m.rotation.x=-Math.PI/2; m.position.y=.006; m.renderOrder=7; m.visible=false; sc.g.add(m); return m;
}
/* un anneau qui se vide : le chrono de celui qui joue, autour de son coq */
function saAnneauTemps(){
  var m=new THREE.Mesh(new THREE.PlaneGeometry(1.2,1.2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{p:{value:1},u:{value:0}},vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'precision highp float;uniform float p,u;varying vec2 v;void main(){float r=length(v),a=atan(v.x,v.y)/6.28318;a=a<0.?a+1.:a;float b=smoothstep(.440,.452,r)*smoothstep(.560,.548,r);vec3 k=mix(vec3(1.6,.80,.12),vec3(2.2,.18,.08),u);float on=step(a,p);gl_FragColor=vec4(mix(vec3(.03,.04,.10),k,on),b*mix(.62,1.,on));}'}));
  m.rotation.x=-Math.PI/2; m.renderOrder=8; m.visible=false; return m;
}
/* le contour lumineux des cartes : doré, on peut la toucher ; turquoise qui clignote, elle vient d'être échangée */
function saContours(sc){
  if(sc.cad3) return sc.cad3; var N=72, g=new THREE.PlaneGeometry(SA.W+.40,SA.H+.40), M=sc.cad3=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'attribute vec4 aK;varying vec4 k;varying vec2 v;void main(){k=aK;v=position.xy;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:'precision highp float;varying vec4 k;varying vec2 v;void main(){vec2 q=abs(v)-vec2('+(SA.W/2).toFixed(4)+','+(SA.H/2).toFixed(4)+')+.036;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.036;if(d<-.02)discard;float l=smoothstep(.034,.020,abs(d-.020)),e=exp(-max(d-.02,0.)*17.)*.55;gl_FragColor=vec4(k.rgb*(l*1.5+e)*k.a,1.);}'}),N);
  g.setAttribute('aK',new THREE.InstancedBufferAttribute(new Float32Array(N*4),4)); M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); M.frustumCulled=false; M.count=0; M.renderOrder=9; sc.monde.add(M); return M;
}
var SA_OR=[1.9,.95,.16], SA_TURQ=[.10,1.75,1.45], SA_BLANC=[2.1,1.6,.75], SA_ROUGE=[2.2,.26,.12];

/* ---------- la caméra et la place de chacun ---------- */
/* d : distance ; z0 : le point de la table au milieu de l'image */
function saHautZ(v,py,h){ var n=1-2*py/h, s=Math.sin(v.ph), c=Math.cos(v.ph), dy=-s+n*v.tf*c, dz=-c-n*v.tf*s, k=v.d*s/-dy; return v.z0+v.d*c+k*dz; }
function saHautX(v,z){ return (v.d+(v.z0-z)*Math.cos(v.ph))*v.tf*v.r; }
function saCadreHaut(sc){
  var H=saHautScene(sc), tel=sc.tel, w=sc.w, h=sc.h, r=w/h, bas=0, i, v;
  try{ var el=document.querySelector('#enligne .el-in'); if(el){ var q=getComputedStyle(el); bas=parseFloat(q.paddingBottom)||0; sc.hautPx=parseFloat(q.paddingTop)||0; } }catch(e){}
  var mh=(sc.hautPx||6)+(tel?54:58), mb=bas+(tel?(h<700?124:132):96);
  v=sc.vueH={ph:(tel?68:62)*Math.PI/180,f:tel?36:30,r:r,d:14,z0:0}; v.tf=Math.tan(v.f*Math.PI/360);
  var E=tel?1.64:1.55, dem=.325*E*.98, zb=tel?3.0:2.42;
  /* debout : mes quatre cartes donnent la largeur ; couché : la hauteur de la table */
  for(i=0;i<14;i++){ if(tel) v.d*=2.43/saHautX(v,zb); else { var ht=saHautZ(v,h-mb,h)-saHautZ(v,mh,h); v.d*=Math.max(6.35/ht,5.15/saHautX(v,0)); } v.z0+=zb+dem+.10-saHautZ(v,h-mb,h); }
  v.zh=Math.max(saHautZ(v,mh,h),tel?-4.42:-3.16); v.zb=zb; v.zm=zb-dem-.16; v.pxu=h/(2*v.tf*v.d); sc.cam.fov=v.f;
  ['tel','pc'].forEach(function(k){ var on=(k==='tel')===tel; H.tables[k].visible=H.ponton[k].visible=on; }); H.decor.visible=!tel;
  sc.sabotE=tel?1.40:1.52; sc.sabotI=0; sc.moi.x=0; sc.moi.z=zb; sc.moi.a=0; sc.moi.e=E; sc.moi.inc=.20; sc.moi.pas=tel?1.075:.985; sc.moi.long=tel?2*saHautX(v,zb)-.30-.45*E:5.4;
  sc.cam.near=.5; sc.cam.updateProjectionMatrix();
}
var SA_COTES={tel:{1:'h',2:'hh',3:'ghd',4:'ghhd',5:'gghdd',6:'gghhdd',7:'gghhhdd'},pc:{1:'h',2:'hh',3:'ghd',4:'ghhd',5:'ghhhd',6:'gghhdd',7:'gghhhdd'}};
/* une place : cartes x, z, tournées de a, taille e, écart pas ; plaque px, pz, taille ps ; coq cx, cz, taille cs */
function saPlacesHaut(sc,n){
  var v=sc.vueH, tel=sc.tel, L=SA_COTES[tel?'tel':'pc'][Math.max(1,Math.min(7,n))].split(''), nh=L.filter(function(c){ return c==='h'; }).length, ng=L.filter(function(c){ return c==='g'; }).length, kh=0, kg=0, kd=0, W=.45, HC=.65, l=[];
  var PW=N3.info.salle.haut.plaque[0], PH=N3.info.salle.haut.plaque[1];
  var eh=tel?[0,1.22,.93,.64][nh]:[0,1.30,1.22,1.06][nh], ph=tel?[0,1.06,.80,.60][nh]:[0,1.08,1.02,.92][nh]; if(tel&&ng===2&&nh===1) eh=.95, ph=.9;
  var zp=v.zh+PH*ph/2+.05, zc=zp+PH*ph/2+.12+HC*eh/2, X=saHautX(v,zc), bas=zc+HC*eh/2+.16;
  var cx=nh===1?[0]:nh===2?(tel?[-X*.5,X*.5]:[-2.25,2.25]):(tel?[-X*.665,0,X*.665]:[-3.25,0,3.25]);
  /* les côtés : de sous la rangée du haut jusqu'à mes cartes, partagés en deux s'il le faut */
  var part=ng?(v.zm-bas)/ng:0;
  function cote(s,rang){ /* rang 0 : en haut */
    var ps=tel?(ng===2?.66:.84):(ng===2?.84:.96), z0=bas+rang*part, ph2=PH*ps, col=part-ph2-.26, em=tel?(ng===2?.72:1.0):1.18, pas=Math.min(W*em*1.32,col/4), e=Math.min(em,pas/(W*1.20)), x=tel?saHautX(v,z0+part*.6)-HC*e/2-.13:4.45, cs=tel?ps*.66:.80;
    var px=tel?saHautX(v,z0+ph2/2)-PW*ps/2-.07:4.45, zz=z0+ph2+.14+(4*pas)/2+Math.max(0,(col-4*pas)/2)*.4; return {x:s*x,z:zz,a:s*Math.PI/2,e:e,pas:pas,px:s*px,pz:z0+ph2/2,ps:ps,cx:s*(px-PW*ps/2-.10-.40*cs),cz:z0+ph2/2+.02,cs:cs,cote:s};
  }
  L.forEach(function(c){
    if(c==='h'){ var x=cx[kh++], cs=ph*(tel?.68:.80), dx=(.80*cs+.10)/2; l.push({x:x,z:zc,a:0,e:eh,pas:W*eh*1.30,px:x+dx,pz:zp,ps:ph,cx:x-PW*ph/2-.05,cz:zp+.02,cs:cs,cote:0}); }
    else if(c==='g'){ l.push(cote(-1,ng-1-kg)); kg++; } else { l.push(cote(1,kd)); kd++; }
  });
  /* la pioche et la défausse : au milieu de ce qui reste */
  sc.sabotZ=ng?(tel?(bas+v.zm)/2+.12:(bas+v.zm)/2):(bas+v.zm)/2; sc.H.plateau.position.set(0,.0,sc.sabotZ); sc.H.plateau.scale.setScalar(sc.sabotE); sc.tasM={}; sc.hal.position.set(.345*sc.sabotE,.20,sc.sabotZ);
  var bt=sc.sabotZ+.50*sc.sabotE; sc.tenueH={x:0,z:Math.min((bt+v.zm)/2+.10,v.zm-.18),e:sc.moi.e*1.08}; return l;
}
/* une carte posée sur la table, un peu relevée vers moi */
function saPoseHaut(ch,i,n,face,haut){
  var pas=ch.pas, e=ch.e, inc=ch.inc===undefined?.05:ch.inc, lg=ch.long||3*ch.pas; if(n>4||ch.long){ pas=Math.min(pas,n>1?lg/(n-1):pas); e=Math.min(e,pas/(.45*1.08)); }
  var dx=(i-(n-1)/2)*pas, c=Math.cos(ch.a), s=Math.sin(ch.a), y=.016+.325*e*Math.sin(inc)+(haut?.20:0), dz=haut?-.10:0, q=saQ().setFromAxisAngle(SA_YY,ch.a).multiply(saQ().setFromAxisAngle(SA_X,-Math.PI/2+inc)); if(!face) q.multiply(SA.demi);
  return {p:new THREE.Vector3(ch.x+dx*c+dz*s,SA.Y+y,ch.z-dx*s+dz*c),q:q,s:e};
}
function saPoseTasHaut(sc,cote,k,ep,dx,dy,r,face){
  var S=N3.info.salle.haut.plateau, e=sc.sabotE, q=saQ().setFromAxisAngle(SA_X,-Math.PI/2); q.multiply(saQ().setFromAxisAngle(SA_ZZ,r||0)); if(!face) q.multiply(SA.demi);
  return {p:new THREE.Vector3((cote*S.ux+(dx||0))*e,SA.Y+(.046+SA.E/2+k*ep)*e,sc.sabotZ-(S.uy+(dy||0))*e),q:q,s:e};
}
/* la carte que je viens de piocher : entre le plateau et mes cartes, bien en face */
function saPoseTenue(sc){ var t=sc.tenueH, q=saQ().setFromAxisAngle(SA_X,-sc.vueH.ph*.90); return {p:new THREE.Vector3(t.x,SA.Y+.62,t.z),q:q,s:t.e}; }
/* celle qu'un autre tient : au-dessus de ses cartes, vue de dos */
function saPoseTenueAutre(sc,A){ var c=A.ch, k=c.a?.85:.42, q=saQ().setFromAxisAngle(SA_X,-sc.vueH.ph*.92).multiply(SA.demi); return {p:new THREE.Vector3(c.x-(c.a>0?k:c.a<0?-k:0),SA.Y+.55,c.a?c.z:c.z+.95*c.e),q:q,s:c.e*1.10}; }
/* la carte sous le doigt : au-dessus de la table, face à moi */
function saPoseDoigt(sc,D){
  if(!sc.haut) return saDevant(sc,D.nx,D.ny+.05,D.prof,D.ech,-.16);
  var r=sc.ray; r.setFromCamera({x:D.nx,y:D.ny},sc.cam); var o=r.ray.origin, d=r.ray.direction, k=(SA.Y+.50-o.y)/d.y; return {p:new THREE.Vector3(o.x+d.x*k,SA.Y+.50,o.z+d.z*k),q:saQ().setFromAxisAngle(SA_X,-sc.vueH.ph*.94),s:D.ech};
}
function saCameraHaut(sc,T){
  var C=sc.cam, v=sc.vueH, l=sc.lent?0:1, k=sc.sec, x=Math.sin(T*.21)*.05*l+(sc.px||0)*.30, z=Math.sin(T*.17+1)*.04*l+(sc.py||0)*.18; sc.sec*=.86;
  C.position.set(x+(k>.002?Math.sin(T*71)*k*.07:0),SA.Y+v.d*Math.sin(v.ph),v.z0+v.d*Math.cos(v.ph)+z+(k>.002?Math.sin(T*57)*k*.06:0)); C.lookAt(x*.25,SA.Y,v.z0+z*.2); C.clearViewOffset(); C.fov=v.f; C.updateProjectionMatrix(); C.updateMatrixWorld(true);
}
/* on passe d'une vue à l'autre sans coupure */
function saTransition(sc,dt){
  var t=sc.tr, C=sc.cam; if(!t) return; t.t+=dt/1.1; if(t.t>=1){ sc.tr=null; return; } var z=saDoux(t.t); C.position.lerpVectors(t.p,C.position.clone(),z); C.quaternion.slerpQuaternions(t.q,C.quaternion.clone(),z); C.fov=t.f+(C.fov-t.f)*z; C.updateProjectionMatrix(); C.updateMatrixWorld(true); sc.actif=sc.temps+1; sc.vol=true;
}

/* ---------- les autres joueurs ---------- */
function saAdvHaut(sc,A,j){
  if(A.plq) return; var P=A.plq=new THREE.Group(), m=new THREE.Mesh(n3Geo('sa_plaque'),sc.matB), t; m.receiveShadow=m.castShadow=true; P.add(m); t=A.plqT=new THREE.Mesh(new THREE.PlaneGeometry(1.36,.42),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false})); t.rotation.x=-Math.PI/2; t.position.y=.052; t.renderOrder=8; P.add(t); sc.g.add(P);
  A.socle=new THREE.Mesh(n3Geo('sa_socle'),sc.matB); A.socle.castShadow=A.socle.receiveShadow=true; A.G.add(A.socle); A.anneau=saAnneauTemps(); A.anneau.position.y=.012; A.G.add(A.anneau); A.tapis=saTapis(sc); A.tapis.material.uniforms.c.value.set(n3Franc(j.coul)).lerp(new THREE.Color('#FFC45A'),.45);
}
function saAdvPlacerHaut(sc,A,p){
  A.S=p.cs; A.x=p.cx; A.z=p.cz; A.haut=.12; A.coqY=.088/1.0; A.G.position.set(p.cx,.004,p.cz); A.G.rotation.set(0,0,0); A.G.scale.setScalar(p.cs); A.plq.position.set(p.px,.012,p.pz); A.plq.scale.setScalar(p.ps); A.plq.rotation.x=.10; A.plq.position.y=.03;
  var c=A.ch; c.x=p.x; c.z=p.z; c.a=p.a; c.e=p.e; c.pas=p.pas; c.inc=.04; c.long=0; A.cote=p.cote; A.txtH=null; A.ps=p.ps;
}
/* le tapis de lumière suit le nombre de cartes */
function saTapisPlacer(sc,ch,t){ var n=Math.max(1,ch.n||4), e=ch.e, pas=ch.pas, lg=ch.long||3*ch.pas; if(n>4||ch.long) pas=Math.min(pas,n>1?lg/(n-1):pas); var l=(n-1)*pas+.45*e+.22, h=.65*e+.22; t.material.uniforms.t.value.set(l,h); t.scale.set(1,1,1); t.position.x=ch.x; t.position.z=ch.z; t.rotation.z=ch.a; }
/* la plaque : le nom à gauche, les points à droite */
function saEcrireHaut(A,j,o){
  var cle=[j.nom,o.pts,o.vif,o.mort,o.coq,o.bloque,o.pret].join('|'); if(A.txtH===cle) return; A.txtH=cle; var t=A.toileH; if(!t){ t=A.toileH=document.createElement('canvas'); t.width=680; t.height=210; A.texH=new THREE.CanvasTexture(t); A.texH.colorSpace=THREE.SRGBColorSpace; A.texH.anisotropy=8; A.plqT.material.map=A.texH; A.plqT.material.needsUpdate=true; }
  var x=t.getContext('2d'), p='"Bricolage Grotesque","Arial Narrow",Arial,sans-serif', d=o.mort?'éliminé':String(o.pts), tl=o.mort?74:132, w; x.clearRect(0,0,680,210); x.textBaseline='middle'; x.textAlign='right'; x.fillStyle=o.mort?'#E9A79C':'#FFC95C'; x.font='800 condensed '+tl+'px '+p; w=x.measureText(d).width; x.fillText(d,654,112);
  var place=680-26-w-30-26, s=o.vif?104:100; x.textAlign='left'; x.fillStyle=o.vif?'#FFFFFF':o.mort?'#A9AEC6':'#F3EAD8'; x.font='800 condensed '+s+'px '+p; while(x.measureText(j.nom).width>place&&s>54){ s-=4; x.font='800 condensed '+s+'px '+p; }
  var sous=o.coq?'a coqué':o.bloque?'bloqué':o.pret?'prêt':''; x.fillText(j.nom,26,sous?82:112); if(sous){ x.font='700 52px "Atkinson Hyperlegible",sans-serif'; x.fillStyle=o.coq?'#FFC95C':o.bloque?'#FFB0A2':'#8FF0D2'; x.fillText(sous,28,164); } A.texH.needsUpdate=true;
}

/* ---------- à chaque image ---------- */
function saPasHaut(sc,dt,T){
  var et=EL.etat, H=sc.H, qui=elAQui(et), h=et.chrono, r=h?elReste():0; if(!H) return;
  H.barques.forEach(function(b,i){ var u=b.userData, k=T*.7+i*2.3; b.position.set(u.x+Math.sin(k*.6)*.05,-SA.Y+.10+Math.sin(k)*.035,u.z+Math.sin(k*.5+1)*.08); b.rotation.set(Math.sin(k*.9)*.03,u.a+Math.sin(k*.4)*.02,Math.sin(k*1.1+1)*.045); });
  function lueur(ch,t,on){ if(!t) return; ch.lt=(ch.lt||0)+((on?1:0)-(ch.lt||0))*Math.min(1,dt*7); t.visible=ch.lt>.02; if(t.visible){ saTapisPlacer(sc,ch,t); t.material.uniforms.o.value=ch.lt*(.62+.26*Math.sin(T*4.2)); } }
  lueur(sc.moi,sc.moi.tapis,qui===EL.moi); Object.keys(sc.adv).forEach(function(id){ var A=sc.adv[id], on=qui===id; lueur(A.ch,A.tapis,on); A.anneau.visible=!!(on&&h); if(on&&h){ var u=A.anneau.material.uniforms; u.p.value=Math.min(1,r/h.duree); u.u.value+=((r<5000?1:0)-u.u.value)*Math.min(1,dt*6); } });
}
/* une carte spéciale vient d'être posée : son nom s'envole de la défausse, une onde part */
var SA_POUVOIRS={joker:'JOKER',etoile:'ETOILE',roinoir:'ROI NOIR',damenoire:'DAME NOIRE',damerouge:'DAME ROUGE',valetnoir:'VALET NOIR',valetrouge:'VALET ROUGE'};
function saPouvoirVu(sc,et){
  var p=et.pouvoir, k=p?p.type+p.par+(p.carte?p.carte.u:'')+(et.nt||0):null; if(sc.pvCle===k) return; var avant=sc.pvCle; sc.pvCle=k; if(!p||avant===undefined) return;
  var l=saLieu(sc,'defausse'); saTexte(sc,SA_POUVOIRS[p.type]||'POUVOIR','#FFD36B',l,sc.haut?(sc.tel?.62:.92):1.05,1.9); n3Gerbe(sc,l,30,.62,['#FFD25A','#FFF0C0','#7FE3C6']); sc.ondeT=0; sc.onde.position.set(l.x,l.y-SA.Y+.03,l.z); saSon('pouvoir');
}
