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
  if(sc&&!sc.fini&&sc.w){ var C=sc.cam, f=document.querySelector('#enligne .sa-fond'); sc.tr={t0:null,p:C.position.clone(),q:C.quaternion.clone(),f:C.fov}; SA.loupe=null; if(f){ f.classList.remove('sa-fondu'); void f.offsetWidth; f.classList.add('sa-fondu'); } saCadre(sc); sc.actif=sc.temps+3; } renderEL();
}
/* ce qui se voit dans chaque vue */
function saMontrer(sc){
  var h=!!sc.aer; sc.moi.G.visible=!h; sc.sabot.visible=!h; sc.lant.visible=!h||!sc.tel; if(h) sc.tables.tel.visible=sc.tables.pc.visible=false; if(sc.H) sc.H.g.visible=h; if(!h&&sc.moi.tapis) sc.moi.tapis.visible=false;
  if(sc.uMer){ sc.uMer.vh.value=h?1:0; if(h&&!sc.tel) sc.uMer.quai.value.set(0,0,6.6,4.6); else sc.uMer.quai.value.set(0,0,0,0); }
  sc.cle.position.set(h?-4.4:-4.6,SA.Y+(h?9.8:9.4),h?-3.2:5.2);
  Object.keys(sc.adv).forEach(function(id){ var A=sc.adv[id]; [A.corps3,A.neon,A.gelee,A.nom,A.face].forEach(function(o){ o.visible=!h; }); A.ch.G.visible=!h; if(h) saAdvHaut(sc,A,coqJ(EL.etat,id)); if(A.plq){ A.plq.visible=A.socle.visible=h; if(!h) A.anneau.visible=A.tapis.visible=false; } A.coq.scale.setScalar(h?.62:1.36); if(!h) A.G.rotation.x=0; });
}
function saRetirer(sc,A){ sc.g.remove(A.G); sc.g.remove(A.ch.G); if(A.plq){ sc.g.remove(A.plq); sc.g.remove(A.tapis); } }
/* la place prise en haut par la barre, l'appel et les pouvoirs du folklore ; en bas par mes boutons */
function saMarges(sc){
  var b=document.querySelector('#enligne .el-in'), t=52, y, k; if(!b||!b.querySelector(':scope > .sa-bas,:scope > .sa-der')) return sc.mg||{h:t+(sc.tel?34:10),b:sc.tel?142:104}; y=b.getBoundingClientRect().top; for(k=b.firstElementChild;k&&!/sa-(der|bas|dresse|main)/.test(k.className);k=k.nextElementSibling) t=Math.max(t,k.getBoundingClientRect().bottom-y);
  if(!sc.tel&&sc.h<480) return {h:4,b:4}; /* téléphone couché : tout le reste est rangé à droite */
  var q=getComputedStyle(b), bas=parseFloat(q.paddingBottom)||8; return {h:t+(sc.tel?40:10),b:bas+(sc.tel?(sc.h<700?122:134):96)};
}
/* la page vient d'être redessinée : la barre du haut a pu grandir */
function saPageFaite(){ var sc=N3.sSalle; if(sc&&!sc.fini&&sc.aer&&sc.w&&saMargesBougent(sc)) saCadre(sc); }
function saMargesBougent(sc){ return !!sc.w&&Math.abs(saMarges(sc).h-(sc.mg?sc.mg.h:-99))>5; }
/* le bouton de la barre : il montre la vue où il mène */
function saBoutonVue(){
  var h=saVue()==='haut'; if(N3.f&&!N3.f.sa_haut_tel) return '';
  return '<button class="el-folkbtn sa-vuebtn" data-sa-vue aria-label="'+(h?'Voir la table assis à ma place':'Voir la table d’en haut')+'" title="'+(h?'Vue assise':'Vue d’en haut')+'"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+(h?'<path d="M7 8h10l4 8H3z"/><path d="M5 16v3M19 16v3M10 12h4"/>':'<rect x="5" y="5" width="14" height="14" rx="4"/><path d="M12 1.800v.4M12 21.800v.4M1.800 12h.4M21.800 12h.4M10 10.500h1.500v3H10zM13 10.500h1.500v3H13z"/>')+'</svg></button>';
}
/* ---------- le décor : table aux coins ronds, plateau, ponton, barques ---------- */
function saHautScene(sc){
  if(sc.H) return sc.H; var g=new THREE.Group(), H=sc.H={g:g,sieges:[]}; sc.g.add(g);
  function pose(nom,om,ou,ro){ var o=new THREE.Mesh(n3Geo(nom),sc.matB); o.receiveShadow=true; o.castShadow=!!om; o.renderOrder=ro||2; (ou||g).add(o); return o; }
  H.tables={tel:pose('sa_haut_tel',true),pc:pose('sa_haut_pc',true)}; H.plateau=pose('sa_plateau',true,g,1); 
  var D=H.decor=new THREE.Group(); g.add(D); H.ponton=pose('sa_ponton',false,D,5); H.ponton.position.y=-.98; [[-6.10,-1.70,.3],[5.95,-3.95,2.6],[-6.0,4.0,-1.2],[6.0,4.0,1.9]].forEach(function(p){ var b=pose('sa_bitte',false,D,5); b.position.set(p[0],-.97,p[1]); b.rotation.y=p[2]; b.scale.setScalar(.95); });
  H.barques=[[-7.75,-.9,.06,1],[7.80,.7,Math.PI-.05,1.04]].map(function(p){ var b=pose('sa_pointu',false,D,6); b.rotation.order='YXZ'; b.userData={x:p[0],z:p[1],a:Math.PI/2+p[2]}; b.scale.setScalar(p[3]); return b; });
  var bo=pose('sa_boules',true,D,3); bo.position.set(-6.02,-.97,1.75); bo.scale.setScalar(.95);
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
    fragmentShader:'precision highp float;uniform float p,u;varying vec2 v;void main(){float r=length(v),a=atan(v.x,v.y)/6.28318;a=a<0.?a+1.:a;float b=smoothstep(.440,.452,r)*smoothstep(.560,.548,r);vec3 k=mix(vec3(.95,.44,.05),vec3(1.5,.09,.04),u);float on=step(a,p);gl_FragColor=vec4(mix(vec3(.03,.04,.10),k,on),b*mix(.62,1.,on));}'}));
  m.rotation.x=-Math.PI/2; m.renderOrder=8; m.visible=false; return m;
}
/* le contour lumineux des cartes : doré, on peut la toucher ; turquoise qui clignote, elle vient d'être échangée */
function saContours(sc){
  if(sc.contours3) return sc.contours3; var N=72, g=new THREE.PlaneGeometry(SA.W+.40,SA.H+.40), M=sc.contours3=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'attribute vec4 aK;varying vec4 k;varying vec2 v;void main(){k=aK;v=position.xy;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:'precision highp float;varying vec4 k;varying vec2 v;void main(){vec2 q=abs(v)-vec2('+(SA.W/2).toFixed(4)+','+(SA.H/2).toFixed(4)+')+.036;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.036;if(d<-.02)discard;float l=smoothstep(.028,.016,abs(d-.018)),e=exp(-max(d-.02,0.)*17.)*.45;gl_FragColor=vec4(k.rgb*(l*1.5+e)*k.a,1.);}'}),N);
  g.setAttribute('aK',new THREE.InstancedBufferAttribute(new Float32Array(N*4),4)); M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); M.frustumCulled=false; M.count=0; M.renderOrder=9; sc.monde.add(M); return M;
}
var SA_OR=[.66,.27,.004], SA_TURQ=[.01,.72,.62], SA_BLANC=[1.05,.78,.32], SA_ROUGE=[1.0,.16,.07];

/* ---------- la caméra et la place de chacun ---------- */
/* d : distance ; z0 : le point de la table au milieu de l'image */
function saHautZ(v,py,h){ var n=1-2*py/h, s=Math.sin(v.ph), c=Math.cos(v.ph), dy=-s+n*v.tf*c, dz=-c-n*v.tf*s, k=v.d*s/-dy; return v.z0+v.d*c+k*dz; }
function saHautX(v,z){ return (v.d+(v.z0-z)*Math.cos(v.ph))*v.tf*v.r; }
function saCadreHaut(sc){
  var H=saHautScene(sc), tel=sc.tel, w=sc.w, h=sc.h, r=w/h, i, v, m=sc.mg=saMarges(sc), mh=m.h, mb=m.b, couche=!tel&&h<480, ga=couche?60:0, dr=couche?246:0;
  v=sc.vueH={ph:(tel?70:66)*Math.PI/180,f:tel?31:25,r:r,d:14,z0:0}; v.tf=Math.tan(v.f*Math.PI/360);
  var E=tel?1.64:1.70, dem=.325*E*.98, zb=tel?3.0:2.42;
  /* debout : mes quatre cartes donnent la largeur ; couché : la hauteur de la table */
  for(i=0;i<14;i++){ if(tel) v.d*=2.43/saHautX(v,zb); else { var ht=saHautZ(v,h-mb,h)-saHautZ(v,mh,h); v.d*=Math.max(6.35/ht,(couche?5.55:5.15)*w/(w-ga-dr)/saHautX(v,0)); } v.z0+=zb+dem+.10-saHautZ(v,h-mb,h); }
  if(couche) v.z0+=((saHautZ(v,4,h)+3.75)-(3.70-saHautZ(v,h-4,h)))/2*-1;
  v.zh=Math.max(saHautZ(v,mh,h),tel?-4.82:-3.10); v.zb=zb; v.zm=zb-dem-.16; v.pxu=h/(2*v.tf*v.d); v.dec=(dr-ga)/2; sc.cam.fov=v.f;
  ['tel','pc'].forEach(function(k){ var on=(k==='tel')===tel; H.tables[k].visible=on; }); H.decor.visible=!tel; if(!tel){ sc.lant.position.set(6.0,-.97,1.9); sc.lant.scale.setScalar(.80); }
  sc.moi.x=0; sc.moi.z=zb; sc.moi.a=0; sc.moi.e=E; sc.moi.inc=.20; sc.moi.pas=tel?1.075:1.06; sc.moi.long=tel?2*saHautX(v,zb)-.30-.45*E:5.4;
  sc.planN=-1; sc.cam.near=.5; sc.cam.updateProjectionMatrix();
}
var SA_COTES={tel:{1:'h',2:'hh',3:'ghd',4:'ghhd',5:'gghdd',6:'gghhdd',7:'gghhhdd'},pc:{1:'h',2:'hh',3:'ghd',4:'ghhd',5:'ghhhd',6:'ghhhhd',7:'ghhhhhd'}};
/* une place : cartes x, z, tournées de a, taille e, écart pas ; plaque px, pz, taille ps ; coq cx, cz, taille cs */
function saPlacesHaut(sc,n){
  var v=sc.vueH, tel=sc.tel, L=SA_COTES[tel?'tel':'pc'][Math.max(1,Math.min(7,n))].split(''), nh=L.filter(function(c){ return c==='h'; }).length, ng=L.filter(function(c){ return c==='g'; }).length, kh=0, kg=0, kd=0, W=.45, HC=.65, l=[];
  var PW=N3.info.salle.haut.plaque[0], PH=N3.info.salle.haut.plaque[1];
  var FE=tel?2.30:4.92, eh=tel?[0,1.25,.95,.65][nh]:[0,1.36,1.28,1.10,.94,.78][nh], ph=tel?[0,1.06,.80,.60][nh]:[0,1.08,1.02,.92,.82,.70][nh]; if(n===1) eh=tel?1.52:1.6, ph=tel?1.26:1.25; if(tel&&ng===2&&nh===1) eh=1.05, ph=.9; sc.sabotE=n===1?(tel?1.62:1.66):ng===2&&tel?1.24:tel?1.42:1.54;
  var zp=v.zh+PH*ph/2+.05, zc=zp+PH*ph/2+.12+HC*eh/2, X=Math.min(saHautX(v,zc),tel?2.36:9), bas=zc+HC*eh/2+(ng?(tel?.30:.44):.16);
  var cx=nh===1?[0]:nh===2?(tel?[-X*.5,X*.5]:[-2.25,2.25]):tel?[-X*.665,0,X*.665]:nh===3?[-3.25,0,3.25]:nh===4?[-3.48,-1.16,1.16,3.48]:[-3.84,-1.92,0,1.92,3.84];
  /* les côtés : de sous la rangée du haut jusqu'à mes cartes, partagés en deux s'il le faut */
  var part=ng?((tel?v.zm:2.66)-bas)/ng:0;
  function cote(s,rang){ /* rang 0 : en haut */
    var ps=tel?(ng===2?.70:.86):(ng===2?.84:.98), ph2=PH*ps, em=tel?(ng===2?.74:1.14):1.26, col=part-ph2-.30, pas=Math.min(W*em*1.34,col/4), e=Math.min(em,pas/(W*1.20)), bloc=ph2+.16+4*pas, z0=bas+rang*part+Math.max(0,part-bloc)*(ng===2?.2:.42), zz=z0+ph2+.16+2*pas, cs=tel?ps*.70:.84;
    var x=Math.min(saHautX(v,zz-1.5*pas),FE)-HC*e/2-.11, px=Math.min(saHautX(v,z0),FE)-PW*ps/2-(tel?.05:.10);
    return {x:s*x,z:zz,a:s*Math.PI/2,e:e,pas:pas,px:s*px,pz:z0+ph2/2,ps:ps,cx:s*(px-PW*ps/2-.08-.40*cs),cz:z0+ph2/2+.02,cs:cs,cote:s};
  }
  L.forEach(function(c){
    if(c==='h'){ var x=cx[kh++], cs=ph*(tel?.68:.80), dx=(.80*cs+.10)/2; l.push({x:x,z:zc,a:0,e:eh,pas:W*eh*1.30,px:x+dx,pz:zp,ps:ph,cx:x-PW*ph/2-.05,cz:zp+.02,cs:cs,cote:0}); }
    else if(c==='g'){ l.push(cote(-1,ng-1-kg)); kg++; } else { l.push(cote(1,kd)); kd++; }
  });
  /* la pioche et la défausse : au milieu de ce qui reste */
  sc.sabotZ=(bas+v.zm)/2+(ng&&tel?.12:0); if(ng===2&&tel) sc.sabotZ=Math.max.apply(null,l.map(function(q){ return q.cote?q.z:-9; }))+.06; sc.H.plateau.position.set(0,.0,sc.sabotZ); sc.H.plateau.scale.setScalar(sc.sabotE); sc.tasM={}; sc.hal.position.set(.345*sc.sabotE,.20,sc.sabotZ);
  var bt=sc.sabotZ+.50*sc.sabotE; sc.tenueH=tel?{x:0,z:Math.min((bt+v.zm)/2+.10,v.zm-.18),e:sc.moi.e*1.08}:{x:2.02,z:sc.sabotZ+.10,e:sc.moi.e*1.10}; return l;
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
  if(!sc.aer) return saDevant(sc,D.nx,D.ny+.05,D.prof,D.ech,-.16);
  var r=sc.ray; r.setFromCamera({x:D.nx,y:D.ny},sc.cam); var o=r.ray.origin, d=r.ray.direction, k=(SA.Y+.50-o.y)/d.y; return {p:new THREE.Vector3(o.x+d.x*k,SA.Y+.50,o.z+d.z*k),q:saQ().setFromAxisAngle(SA_X,-sc.vueH.ph*.94),s:D.ech};
}
function saCameraHaut(sc,T){
  var C=sc.cam, v=sc.vueH, l=sc.lent?0:1, k=sc.sec, x=Math.sin(T*.21)*.05*l+(sc.px||0)*.30, z=Math.sin(T*.17+1)*.04*l+(sc.py||0)*.18; sc.sec*=.86;
  C.position.set(x+(k>.002?Math.sin(T*71)*k*.07:0),SA.Y+v.d*Math.sin(v.ph),v.z0+v.d*Math.cos(v.ph)+z+(k>.002?Math.sin(T*57)*k*.06:0)); C.lookAt(x*.25,SA.Y,v.z0+z*.2); C.fov=v.f*(1-.012*(sc.zoomR||0)); if(v.dec) C.setViewOffset(sc.w,sc.h,v.dec,0,sc.w,sc.h); else { C.clearViewOffset(); C.updateProjectionMatrix(); } C.updateMatrixWorld(true);
}
/* on passe d'une vue à l'autre sans coupure */
function saTransition(sc){
  var t=sc.tr, C=sc.cam, u; if(!t) return; if(t.t0===null) t.t0=sc.temps; u=(sc.temps-t.t0)/1.05; if(u>=1||sc.lent){ sc.tr=null; return; } var z=saDoux(u); C.position.lerpVectors(t.p,C.position.clone(),z); C.quaternion.slerpQuaternions(t.q,C.quaternion.clone(),z); C.fov=t.f+(C.fov-t.f)*z; C.updateProjectionMatrix(); C.updateMatrixWorld(true); sc.actif=sc.temps+1; sc.vol=true;
}

/* ---------- les autres joueurs ---------- */
function saAdvHaut(sc,A,j){
  if(A.plq) return; var P=A.plq=new THREE.Group(), m=new THREE.Mesh(n3Geo('sa_plaque'),sc.matB), t; m.receiveShadow=m.castShadow=true; P.add(m); t=A.plqT=new THREE.Mesh(new THREE.PlaneGeometry(1.36,.42),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false})); t.rotation.x=-Math.PI/2; t.position.y=.052; t.renderOrder=8; P.add(t); sc.g.add(P);
  A.socle=new THREE.Mesh(n3Geo('sa_socle'),sc.matB); A.socle.castShadow=A.socle.receiveShadow=true; A.G.add(A.socle); A.anneau=saAnneauTemps(); A.anneau.position.y=.012; A.G.add(A.anneau); A.tapis=saTapis(sc); A.tapis.material.uniforms.c.value.set(n3Franc(j.coul)); A.tapis.material.uniforms.c.value.set('#FFB83E');
}
function saAdvPlacerHaut(sc,A,p){
  saAdvHaut(sc,A,coqJ(EL.etat,A.id));
  A.S=p.cs; A.x=p.cx; A.z=p.cz; A.haut=.12; A.coqY=.088; A.px=p.px; A.pz=p.pz; A.G.position.set(p.cx,.004,p.cz); A.G.rotation.set(0,0,0); A.G.scale.setScalar(p.cs); A.plq.position.set(p.px,.012,p.pz); A.plq.scale.setScalar(p.ps); A.plq.rotation.x=.10; A.plq.position.y=.03;
  var c=A.ch; c.x=p.x; c.z=p.z; c.a=p.a; c.e=p.e; c.pas=p.pas; c.inc=.04; c.long=0; A.cote=p.cote; A.txtH=null; A.ps=p.ps;
}
/* le tapis de lumière suit le nombre de cartes */
function saTapisPlacer(sc,ch,t){ var n=Math.max(1,ch.n||4), e=ch.e, pas=ch.pas, lg=ch.long||3*ch.pas; if(n>4||ch.long) pas=Math.min(pas,n>1?lg/(n-1):pas); var l=(n-1)*pas+.45*e+.22, h=.65*e+.22; t.material.uniforms.t.value.set(l,h); t.scale.set(1,1,1); t.position.x=ch.x; t.position.z=ch.z; t.rotation.z=ch.a; }
/* la plaque : le nom à gauche, les points à droite */
function saEcrireHaut(A,j,o){
  var cle=[j.nom,o.pts,o.vif,o.mort,o.coq,o.bloque,o.pret,o.parti,o.absent].join('|'); if(A.txtH===cle) return; A.txtH=cle; var t=A.toileH; if(!t){ t=A.toileH=document.createElement('canvas'); t.width=680; t.height=210; A.texH=new THREE.CanvasTexture(t); A.texH.colorSpace=THREE.SRGBColorSpace; A.texH.anisotropy=8; A.plqT.material.map=A.texH; A.plqT.material.needsUpdate=true; }
  var x=t.getContext('2d'), p='"Bricolage Grotesque","Arial Narrow",Arial,sans-serif', d=o.parti?'parti':o.mort?'éliminé':String(o.pts), tl=o.mort?88:150, w; x.clearRect(0,0,680,210); x.textBaseline='middle'; x.textAlign='right'; x.fillStyle=o.mort?'#E9A79C':'#FFC95C'; x.font='800 condensed '+tl+'px '+p; w=x.measureText(d).width; x.fillText(d,654,112);
  var place=680-26-w-30-26, s=130; x.textAlign='left'; x.fillStyle=o.vif?'#FFFFFF':o.mort?'#A9AEC6':'#F3EAD8'; x.font='800 condensed '+s+'px '+p; while(x.measureText(j.nom).width>place&&s>54){ s-=4; x.font='800 condensed '+s+'px '+p; }
  var sous=o.absent?'absent':o.coq?'a coqué':o.bloque?'bloqué':o.pret?'prêt':''; if(sous&&s>100){ s=100; x.font='800 condensed '+s+'px '+p; } x.fillText(j.nom,26,sous?80:112); if(sous){ x.font='700 58px "Atkinson Hyperlegible",sans-serif'; x.fillStyle=o.absent?'#C9CDE2':o.coq?'#FFC95C':o.bloque?'#FFB0A2':'#8FF0D2'; x.fillText(sous,28,164); } A.texH.needsUpdate=true;
}

function saDetailsHaut(sc){ var v=sc.vueH; if(!v||!sc.w) return; var p=v.pxu*Math.min(sc.d||1,1.5); Object.keys(sc.adv).forEach(function(k){ var A=sc.adv[k]; if(!A.S) return; n3Assortir(A.coq.peau,'coq_corps',p*A.S*.62); n3Assortir(A.echarpe,'sa_echarpe',p*A.S*.62); }); }

/* ---------- les contours lumineux ---------- */
function saTour(sc){
  var M=saContours(sc), K=M.geometry.attributes.aK, a=K.array, n=0, m=sc.m4c||(sc.m4c=new THREE.Matrix4()), v=sc.svc||(sc.svc=new THREE.Vector3());
  function t(p,q,s,c,k){ if(n>=72||k<.02) return; M.setMatrixAt(n,m.compose(p,q,v.set(s,s,s))); a[n*4]=c[0]; a[n*4+1]=c[1]; a[n*4+2]=c[2]; a[n*4+3]=k; n++; }
  t.fin=function(T){ M.count=n; M.visible=n>0; if(n){ M.instanceMatrix.needsUpdate=true; K.needsUpdate=true; sc.actif=Math.max(sc.actif,T+.6); } }; return t;
}
/* la carte qui vient de changer de place : on le retient, elle clignote six secondes */
function saEchangee(sc,e,o){
  var et=EL.etat; if(o.lieu!=='main'||o.cam||!et||et.phase!=='jeu'){ if(et&&et.phase!=='jeu') e.echT=undefined; return; }
  var av=e.slot, autre=e.lieu==='main'&&av&&av!==o.slot&&av.split(':')[0]!==o.slot.split(':')[0], pr=!e.lieu&&sc.occ&&sc.occM===et.manche&&sc.occ[o.slot];
  if(autre){ o.duree=1.05; o.arc=.50+(e.u%2)*.45; } if(autre||e.lieu==='tenue'||e.lieu==='bec'||(pr&&pr!==e.u)){ e.echT=sc.temps+(autre?.9:.3); if(pr) (sc.neuves=sc.neuves||[]).push(e); }
}
function saRetenir(sc,et){ var o={}, k, e; if(sc.neuves){ if(sc.neuves.length>3&&!(et.echange&&et.echange.valse)) sc.neuves.forEach(function(x){ x.echT=undefined; }); sc.neuves=null; } /* toute la table a changé : ce n'est pas un échange */ for(k in sc.c){ e=sc.c[k]; if(e.lieu==='main'&&e.slot) o[e.slot]=e.u; } sc.occ=o; sc.occM=et.manche; }
function saTourCarte(sc,tour,e,p,T,pul,D){
  if(e.lieu!=='main') return; if(D&&D.actif&&D.cible===e.slot){ tour(p,e.q,e.s,SA_BLANC,1.5); return; }
  if(e.echT!==undefined){ var d=T-e.echT; if(d>6.2) e.echT=undefined; else if(d>0){ var b=sc.lent?.8:Math.pow(.5-.5*Math.cos(d*2*Math.PI*1.8),.7); if(!(e.cible&&sc.aer&&b<.4)){ tour(p,e.q,e.s*(1+.02*b),SA_TURQ,(.10+1.25*b)*Math.min(1,(6.2-d)*2)); return; } } }
  if(e.montreT!==undefined){ var dm=T-e.montreT; if(dm>4.2) e.montreT=undefined; else if(dm>0){ tour(p,e.q,e.s,SA_ROUGE,(.35+.75*(sc.lent?.6:Math.pow(.5-.5*Math.cos(dm*2*Math.PI*1.4),.8)))*Math.min(1,(4.2-dm)*2)); return; } }
  if(e.sel){ tour(p,e.q,e.s,SA_BLANC,1.15); return; } if(sc.aer&&e.cible&&!e.cam){ tour(p,e.q,e.s,SA_OR,.50+.34*pul); return; } if(e.ech&&!e.cam&&EL.etat.phase==='jeu') tour(p,e.q,e.s,SA_TURQ,.42);
}
function saTourDefausse(sc,tour,et,D,pul){
  var sur=D&&D.actif&&D.cible==='defausse', col=et.phase==='jeu'&&((D&&D.actif&&D.quoi==='slot')||(EL.sel&&EL.sel.mode==='pret')); if(!sur&&!(sc.aer&&(sc.decide||col))) return;
  var n=Math.min(7,(et.defausse||[]).length), q=saPoseTas(sc,1,Math.max(0,n-1),.0105,0,0,0,true); q.p.y+=.012; tour(q.p,q.q,q.s*1.04,sur?SA_BLANC:SA_OR,sur?1.6:.62+.42*pul);
}

/* ---------- les doigts ---------- */
function saViserHaut(sc,X,Y,l){
  var u=sc.vueH.pxu, P=N3.info.salle.haut.plaque; Object.keys(sc.adv).forEach(function(id){ var A=sc.adv[id], p=saEcran(sc,new THREE.Vector3(A.px,SA.Y+.05,A.pz)), c=saEcran(sc,new THREE.Vector3(A.x,SA.Y+.3,A.z)); if((Math.abs(X-p.x)<P[0]/2*A.ps*u+4&&Math.abs(Y-p.y)<P[1]/2*A.ps*u+6)||Math.hypot(X-c.x,Y-c.y)<.55*A.S*u+6) l.push({quoi:'coq',id:id,hors:3,di:60}); });
}
function saPriseHaut(sc,D){ var e=D.quoi==='slot'&&sc.c[D.u]; D.ech=e?Math.max(e.s*1.14,sc.tel?1.0:.9):sc.tenueH.e; D.h=.65*D.ech*sc.vueH.pxu; }
/* la carte lâchée reste où on l'a posée pendant que la table répond ; si c'est refusé elle revient */
function saTenir(sc,D){
  var et=EL.etat, moi=EL.moi, c=saDepot(sc,D), e=sc.c[D.u], p=et.pouvoir, s, b, P; if(!e||!c) return; b=c!=='defausse'?c.split(':'):null;
  if(D.quoi==='tenue'||D.quoi==='pioche'){ if(b&&b[0]!==moi) return; }
  else if(D.quoi==='slot'){ s=D.ref.split(':'); if(b){ if(!(p&&p.par===moi&&p.type.indexOf('valet')===0&&b[0]!==s[0])&&!(!p&&s[0]===moi&&b[0]===moi&&b[1]!==s[1]&&!EL.sel)) return; } else if(s[0]!==moi||et.phase!=='jeu'||!et.defausse.length) return; }
  else return;
  if(b){ var ch=b[0]===moi?sc.moi:sc.adv[b[0]]&&sc.adv[b[0]].ch; if(!ch) return; P=saPoseSlot(ch,Number(b[1]),et.mains[b[0]].length,!e.cache,.16); } else P=saPoseTas(sc,1,8,.0105,0,0,0,!e.cache); e.hold={P:P,t:sc.temps+2.6};
}
function saRefus(){ var sc=N3.sSalle, k; if(!sc||sc.fini) return; for(k in sc.c) sc.c[k].hold=null; sc.actif=sc.temps+2; }

/* ---------- à chaque image ---------- */
function saPasHaut(sc,dt,T){
  var et=EL.etat, H=sc.H, qui=sc.tirQ||elAQui(et), h=et.chrono, r=h?elReste():0; if(!H) return;
  H.barques.forEach(function(b,i){ var u=b.userData, k=T*.7+i*2.3; b.position.set(u.x+Math.sin(k*.6)*.05,-SA.Y+.10+Math.sin(k)*.035,u.z+Math.sin(k*.5+1)*.08); b.rotation.set(Math.sin(k*.9)*.03,u.a+Math.sin(k*.4)*.02,Math.sin(k*1.1+1)*.045); });
  function lueur(ch,t,on){ if(!t) return; ch.lt=(ch.lt||0)+((on?1:0)-(ch.lt||0))*Math.min(1,dt*7); t.visible=ch.lt>.02; if(t.visible){ saTapisPlacer(sc,ch,t); t.material.uniforms.o.value=ch.lt*(.62+.26*Math.sin(T*4.2)); } }
  lueur(sc.moi,sc.moi.tapis,qui===EL.moi); Object.keys(sc.adv).forEach(function(id){ var A=sc.adv[id], on=qui===id; lueur(A.ch,A.tapis,on); A.anneau.visible=!!(on&&h); if(on&&h){ var u=A.anneau.material.uniforms; u.p.value=Math.min(1,r/h.duree); u.u.value+=((r<5000?1:0)-u.u.value)*Math.min(1,dt*6); } });
}
/* une carte spéciale vient d'être posée : son nom s'envole de la défausse, une onde part */
var SA_POUVOIRS={joker:'JOKER',etoile:'ÉTOILE',roinoir:'ROI NOIR',damenoire:'DAME NOIRE',damerouge:'DAME ROUGE',valetnoir:'VALET NOIR',valetrouge:'VALET ROUGE'};
function saPouvoirVu(sc,et){
  var p=et.pouvoir, k=p?p.type+p.par+(p.carte?p.carte.u:'')+(et.nt||0):null; if(sc.pvCle===k) return; var avant=sc.pvCle; sc.pvCle=k; if(!p||avant===undefined) return;
  var l=saLieu(sc,'defausse'); saTexte(sc,SA_POUVOIRS[p.type]||'POUVOIR','#FFD36B',l,sc.aer?(sc.tel?.62:.92):1.05,1.9); n3Gerbe(sc,l,30,.62,['#FFD25A','#FFF0C0','#7FE3C6']); sc.ondeT=0; sc.onde.position.set(l.x,l.y-SA.Y+.03,l.z); saSon('pouvoir');
}
/* le joker du dessus est devenu une figure : une étiquette le rappelle, on peut coller la même figure dessus */
function saVaut(sc,et){
  var t=et.phase==='jeu'?jokerEL(et):'', f=document.querySelector('#enligne .sa-fond'), e=f&&f.querySelector('.sa-vaut'); if(!t){ if(e) e.parentNode.removeChild(e); return; } if(!f) return;
  if(!e){ e=document.createElement('div'); e.className='sa-vaut'; e.innerHTML='<b></b>'; f.appendChild(e); } t='Vaut '+t; if(e.firstChild.textContent!==t) e.firstChild.textContent=t; saVautPas(sc);
}
function saVautPas(sc){
  var e=document.querySelector('#enligne .sa-vaut'), p, L; if(!e) return; p=saLieu(sc,'defausse').clone(); if(sc.aer) p.z+=.66*sc.sabotE; else p.y=SA.Y, p.z+=1.08*sc.sabotE; p=saEcran(sc,p); L=e.firstChild.offsetWidth/2+8;
  e.style.transform='translate3d('+Math.max(L,Math.min(sc.w-L,p.x)).toFixed(1)+'px,'+p.y.toFixed(1)+'px,0)';
}
