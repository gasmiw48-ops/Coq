/* ============================================================
   LA TABLE VUE D'EN HAUT
   La même partie et la même 3D, mais la caméra passe au-dessus : tout le monde
   est autour de la table, mes cartes en bas, la pioche et la défausse au milieu.
   C'est la seule vue (Wass, 28 décembre) : la vue assise n'a plus de bouton.
   Formes : 3d/salle.bin (refonte3d/salle.py, « haut »).
   ============================================================ */
function saVue(){ return N3.f&&!N3.f.sa_haut_tel?'assis':'haut'; }
/* ce qui se voit dans chaque vue */
function saMontrer(sc){
  var h=!!sc.aer; sc.moi.G.visible=!h; sc.sabot.visible=!h; sc.lant.visible=!h||!sc.tel; if(h) sc.tables.tel.visible=sc.tables.pc.visible=false; if(sc.H) sc.H.g.visible=h; if(!h&&sc.moi.tapis) sc.moi.tapis.visible=false;
  if(sc.uMer){ sc.uMer.vh.value=h?1:0; if(h&&!sc.tel) sc.uMer.quai.value.set(0,0,6.6,4.6); else sc.uMer.quai.value.set(0,0,0,0); }
  sc.cle.position.set(h?-4.4:-4.6,SA.Y+(h?9.8:9.4),h?-3.2:5.2);
  Object.keys(sc.adv).forEach(function(id){ var A=sc.adv[id]; [A.corps3,A.neon,A.gelee,A.nom,A.face].forEach(function(o){ o.visible=!h; }); A.ch.G.visible=!h; if(h) saAdvHaut(sc,A,saJ(id)); if(A.plq){ A.plq.visible=A.socle.visible=h; if(!h) A.anneau.visible=A.tapis.visible=false; } A.coq.scale.setScalar(h?.62:1.36); if(!h) A.G.rotation.x=0; });
}
function saRetirer(sc,A){ sc.g.remove(A.G); sc.g.remove(A.ch.G); if(A.plq){ sc.g.remove(A.plq); sc.g.remove(A.tapis); } }
/* la place prise en haut par la barre, l'appel et les pouvoirs du folklore ; en bas par mes boutons */
function saMarges(sc){
  var b=document.querySelector('#enligne .el-in'), t=52, y, k; if(!b||!b.querySelector(':scope > .sa-bas,:scope > .sa-der')) return sc.mg||{h:t+(sc.tel?34:10),b:sc.tel?142:104}; y=b.getBoundingClientRect().top; for(k=b.firstElementChild;k&&!/sa-(der|bas|dresse|main)/.test(k.className);k=k.nextElementSibling) if(!/el-sons/.test(k.className)) t=Math.max(t,k.getBoundingClientRect().bottom-y);
  if(!sc.tel&&sc.h<480) return {h:4,b:4}; /* téléphone couché : tout le reste est rangé à droite */
  var q=getComputedStyle(b), bas=parseFloat(q.paddingBottom)||8; return {h:t+(sc.tel?40:10),b:bas+(sc.tel?(sc.h<700?90:110):96)};
}
/* la page vient d'être redessinée : la barre du haut a pu grandir */
function saPageFaite(){
  var sc=N3.sSalle, b, q; soFondMaj(); if(!sc||sc.fini||!sc.aer||!sc.w) return; if(saMargesBougent(sc)) saCadre(sc);
  /* des boutons sont venus s'ajouter en bas : la table glisse un peu vers le haut, mes cartes restent visibles */
  b=sc.tel&&document.querySelector('#enligne .sa-bas'); q=b?b.getBoundingClientRect().height+Math.max(8,(sc.mg?sc.mg.b:0)-(sc.h<700?90:110))-(sc.mg?sc.mg.b:0)-6:0; q=Math.max(0,Math.min(sc.h*.075,q)); if(q!==sc.dyV){ sc.dyV=q; sc.actif=sc.temps+2; }
}
function saMargesBougent(sc){ return !!sc.w&&Math.abs(saMarges(sc).h-(sc.mg?sc.mg.h:-99))>5; }
/* ---------- le décor : table aux coins ronds, plateau, ponton, barques ---------- */
function saHautScene(sc){
  if(sc.H) return sc.H; var g=new THREE.Group(), H=sc.H={g:g,sieges:[]}; sc.g.add(g);
  function pose(nom,om,ou,ro){ var o=new THREE.Mesh(n3Geo(nom),sc.matB); o.receiveShadow=true; o.castShadow=!!om; o.renderOrder=ro||2; (ou||g).add(o); return o; }
  H.tables={tel:pose('sa_haut_tel',true),pc:pose('sa_haut_pc',true)};
  var D=H.decor=new THREE.Group(); g.add(D); H.ponton=pose('sa_ponton',false,D,5); H.ponton.position.y=-.98; [[-6.10,-1.70,.3],[5.95,-3.95,2.6],[-6.0,4.0,-1.2],[6.0,4.0,1.9]].forEach(function(p){ var b=pose('sa_bitte',false,D,5); b.position.set(p[0],-.97,p[1]); b.rotation.y=p[2]; b.scale.setScalar(.95); });
  H.barques=[[-7.75,-.9,.06,1],[7.80,.7,Math.PI-.05,1.04]].map(function(p){ var b=pose('sa_pointu',false,D,6); b.rotation.order='YXZ'; b.userData={x:p[0],z:p[1],a:Math.PI/2+p[2]}; b.scale.setScalar(p[3]); return b; });
  var bo=pose('sa_boules',true,D,3); bo.position.set(-6.02,-.97,1.75); bo.scale.setScalar(.95);
  sc.moi.tapis=saTapis(sc); saFeutre(sc); return H;
}
/* ---------- le tapis : « LE COQ, By Wass » imprimé ton sur ton, comme sur un tapis de casino, et la place des deux tas ---------- */
function saFeutre(sc){
  var H=sc.H, P='"Bricolage Grotesque","Arial Narrow",Arial,sans-serif';
  function plan(w,h,dessin,fort){
    var c=document.createElement('canvas'), x=c.getContext('2d'), t, m, d, i, a, X, Y; c.width=w; c.height=h; x.fillStyle=x.strokeStyle='#fff'; dessin(x,w,h);
    /* la trame du drap : l'encre prend mieux sur les fils du dessus */
    d=x.getImageData(0,0,w,h); a=d.data; for(i=0;i<a.length;i+=4) if(a[i+3]){ X=(i>>2)%w; Y=(i>>2)/w|0; a[i]=a[i+1]=a[i+2]=255; a[i+3]*=.80+.13*Math.sin((X+Y)*1.15)+.09*Math.sin((X-Y)*1.31)+.10*(t3hasard((X>>1)*7+(Y>>1)*131)-.5); } x.putImageData(d,0,0);
    t=new THREE.CanvasTexture(c); t.anisotropy=8; m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshLambertMaterial({color:'#9CFFE6',map:t,transparent:true,opacity:fort,depthWrite:false})); m.rotation.x=-Math.PI/2; m.receiveShadow=true; m.renderOrder=3; m.userData.r=w/h; H.g.add(m); return m;
  }
  H.mot=plan(1536,768,function(x,w,h){
    x.textAlign='center'; x.textBaseline='alphabetic'; x.font='800 condensed 560px '+P; var k=Math.min(1,(w-60)/x.measureText('LE COQ').width); x.font='800 condensed '+Math.round(560*k)+'px '+P; x.fillText('LE COQ',w/2,h*.655);
    x.font='700 128px '+P; var l=x.measureText('By Wass').width/2+46; x.fillText('By Wass',w/2,h*.925); x.fillRect(w*.10,h*.872,w*.40-l,7); x.fillRect(w*.50+l,h*.872,w*.40-l,7);
  },.26);
  H.cases=plan(768,512,function(x,w,h){ [-1,1].forEach(function(s){ var X=w/2+s*w*.2545, L=w*.352, T=h*.757; x.lineWidth=9; saRond(x,X-L/2,h/2-T/2,L,T,30); x.stroke(); x.lineWidth=3; saRond(x,X-L/2+17,h/2-T/2+17,L-34,T-34,18); x.stroke(); }); },.30);
}
/* sous les deux tas, leurs cases ; dans le plus grand vide, le nom du jeu */
function saFeutrePlacer(sc,zones){
  var H=sc.H, e=sc.sabotE, m=H.cases, b=null; if(!H.mot) return; m.scale.set(1.355*e,1.355*e/m.userData.r,1); m.position.set(0,.0015,sc.sabotZ); m=H.mot;
  zones.forEach(function(q){ var h=q[1]-q[0], l=Math.min(q[2],h*.86*m.userData.r); if(!b||l>b.l*1.12) b={l:l,h:h,z:(q[0]+q[1])/2}; }); m.visible=b.h>.42; m.scale.set(b.l,b.l/m.userData.r,1); m.position.set(0,.0015,b.z);
}
/* ma carte n° i parmi celles qui restent, et combien il en reste */
function saRangDe(et,id,i){ return (et.mains[id]||[]).slice(0,i).filter(Boolean).length; }
function saNbCartes(et,id){ return Math.max(1,(et.mains[id]||[]).filter(Boolean).length); }
/* une lueur au sol, arrondie : la place de celui qui joue */
function saTapis(sc){
  var m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:{value:new THREE.Vector2(2,1)},c:{value:new THREE.Color('#FFC45A')},o:{value:0}},vertexShader:'uniform vec2 t;varying vec2 v;void main(){v=position.xy*(t+.8);gl_Position=projectionMatrix*modelViewMatrix*vec4(v,0.,1.);}',
    fragmentShader:'precision highp float;uniform vec2 t;uniform vec3 c;uniform float o;varying vec2 v;void main(){vec2 q=abs(v)-t*.5+.14;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.14;float l=smoothstep(.020,.008,abs(d)),e=exp(-max(d,0.)*9.)*step(0.,d)*.42+smoothstep(-.35,.0,d)*step(d,0.)*.16;gl_FragColor=vec4(c*(l*1.1+e)*o,1.);}'}));
  m.rotation.x=-Math.PI/2; m.position.y=.006; m.renderOrder=7; m.visible=false; sc.g.add(m); return m;
}
/* une carte qui vient de changer : posée un rien au-dessus des autres, et un rien vers le milieu de la table */
function saHausser(sc,e,p,dt){
  var v=e.lieu==='main'&&!e.cam&&e.haute?1:0, id, A, k; e.haute=0; e.lv=(e.lv||0)+(v-(e.lv||0))*Math.min(1,dt*(v?9:5)); if(e.lv<.004){ e.lv=0; return false; } if(!e.slot) return false;
  id=e.slot.split(':')[0]; A=sc.adv[id]; k=e.lv*e.s; p.y+=.10*k; if(!A) p.z-=.07*k; else if(A.cote) p.x-=A.cote*.07*k; else p.z+=.07*k; return Math.abs(v-e.lv)>.004; /* elle monte ou redescend : son ombre suit */
}
/* un anneau qui se vide : le chrono de celui qui joue, autour de son coq */
function saAnneauTemps(){
  var m=new THREE.Mesh(new THREE.PlaneGeometry(1.2,1.2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{p:{value:1},u:{value:0},g:{value:0}},vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'precision highp float;uniform float p,u,g;varying vec2 v;void main(){float r=length(v),a=atan(v.x,v.y)/6.28318;a=a<0.?a+1.:a;float b=smoothstep(.440,.452,r)*smoothstep(.560,.548,r);vec3 k=mix(mix(vec3(.95,.44,.05),vec3(1.5,.09,.04),u),vec3(.07,.95,.28),g);float on=step(a,p);gl_FragColor=vec4(mix(vec3(.03,.04,.10),k,on),b*mix(.62,1.,on));}'}));
  m.rotation.x=-Math.PI/2; m.renderOrder=8; m.visible=false; return m;
}
/* le contour lumineux des cartes. Doré qui scintille : elle vient d'être piochée. À la couleur d'un joueur : il vient de l'échanger. Ivoire : on peut la toucher.
   Le trait couvre le drap, pour garder sa vraie couleur ; le halo s'y ajoute. */
function saContours(sc){
  if(sc.contours3) return sc.contours3; var N=72, g=new THREE.PlaneGeometry(SA.W+.40,SA.H+.40), M=sc.contours3=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,vertexShader:'attribute vec4 aK;varying vec4 k;varying vec2 v;void main(){k=aK;v=position.xy;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:'precision highp float;varying vec4 k;varying vec2 v;void main(){vec2 q=abs(v)-vec2('+(SA.W/2).toFixed(4)+','+(SA.H/2).toFixed(4)+')+.036;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.036;if(d<-.02)discard;float l=smoothstep(.028,.016,abs(d-.018)),e=exp(-max(d-.02,0.)*17.)*.45;gl_FragColor=vec4(k.rgb*(l*1.5+e)*k.a,min(1.,l*k.a));}'}),N);
  g.setAttribute('aK',new THREE.InstancedBufferAttribute(new Float32Array(N*4),4)); M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); M.frustumCulled=false; M.count=0; M.renderOrder=9; sc.monde.add(M); return M;
}
var SA_OR=[.66,.27,.004], SA_DORE=[1.0,.47,.03], SA_IVOIRE=[.62,.50,.30], SA_BLANC=[1.05,.78,.32], SA_ROUGE=[1.0,.16,.07], SA_TURQ=[.01,.72,.62];
/* la couleur d'un joueur, en lumière */
function saTeinte(id){ var c=(coqJ(EL.etat,id)||{}).coul, t=SA.teintes||(SA.teintes={}), k; if(!c) return SA_TURQ; if(!t[c]){ k=new THREE.Color(c); t[c]=[k.r*.92+.012,k.g*.92+.012,k.b*.92+.012]; } return t[c]; }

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
/* La place de chacun. On essaie toutes les répartitions (combien en face, combien de chaque côté) sur cet écran-là,
   et on garde celle où les cartes sont les plus grandes, avec toujours le même espace entre elles (Wass, 28 décembre).
   Une place : cartes x, z, tournées de a, taille e, écart pas ; plaque px, pz, taille ps ; coq cx, cz, taille cs. */
/* d'une carte à la suivante, et la longueur de quatre cartes (pour une taille de 1) */
function saEcart(k){ return k>1?1.25:1.31; }
function saLarg(k){ return .45*(1+3*saEcart(k)); }
function saRepartir(sc,nh,k,cap,entre){ /* entre : celui d'en face se met entre ses deux voisins, pas au-dessus d'eux */
  var v=sc.vueH, tel=sc.tel, W=.45, HC=.65, EC=saEcart(k), LA=saLarg(k), P=N3.info.salle.haut.plaque, PW=P[0], PH=P[1], FE=tel?2.30:4.92, seul=nh+2*k===1, sab=seul?(tel?1.62:1.66):tel?(k>1?1.28:1.42):1.54, haut0=v.zh+(tel?.06:.05), bas=haut0+.05, haut=[], g=[], d=[], es=0, eh=0, i, m, ph=0;
  function cotes(ps){
    var part=((tel?v.zm:2.66)-bas)/k, hp=PH*ps, cs=tel?ps*.70:Math.min(.84,ps*.86), lib; es=Math.min(tel?1.36:1.30,(part-hp-.16-(k>1?.24:.14))/LA,tel?(FE-.33-.6775*sab)/HC:9); lib=Math.max(0,part-hp-.16-LA*es);
    for(i=0;i<k;i++){ var z0=bas+i*part+(entre&&!i?0:lib*(k>1?.25:.42)), z=z0+hp+.16+LA*es/2, x=Math.min(saHautX(v,z-LA*es*.4),FE)-HC*es/2-.11, px=Math.min(saHautX(v,z0),FE)-PW*ps/2-(tel?.05:.10);
      [-1,1].forEach(function(q){ var o={x:q*x,z:z,a:q*Math.PI/2,e:es,pas:W*es*EC,px:q*px,pz:z0+hp/2,ps:ps,cx:q*(px-PW*ps/2-.08-.40*cs),cz:z0+hp/2+.02,cs:cs,cote:q}; if(q<0) g.unshift(o); else d.push(o); }); }
  }
  function face(la,pm){
    eh=Math.min(cap,(la-.06)/(LA+.30),entre?es*1.22+.04:9);   /* entre deux joueurs, toujours plus d'air qu'entre deux cartes */ ph=Math.min(seul?1.26:1.06,eh*.87,(la-.10)/2.10,pm); var zp=haut0+PH*ph/2, zc=zp+PH*ph/2+.12+HC*eh/2, c=ph*(tel?.68:.80);
    for(i=0;i<nh;i++){ m=(i-(nh-1)/2)*la; haut.push({x:m,z:zc,a:0,e:eh,pas:W*eh*EC,px:m+.40*c+.05,pz:zp,ps:ph,cx:m-PW*ph/2-.05,cz:zp+.02,cs:c,cote:0}); } return zc+HC*eh/2;
  }
  var pc=function(){ var p=((tel?v.zm:2.66)-bas)/k; return tel?Math.max(.60,Math.min(.92,.36+.135*p)):Math.max(.66,Math.min(.98,.40+.20*p)); };
  if(entre){ cotes(Math.min(pc(),.68)); bas=face(2*(Math.abs(g[g.length-1].x)-HC*es/2)-.16,.68)+.16; }
  else { if(nh) bas=face(2*Math.min(saHautX(v,v.zh+1),tel?2.34:4.62)/nh,9)+(k?(tel?.24:.40):.16); if(k) cotes(pc()); }
  var l=g.concat(haut,d), pire=l.reduce(function(a,q){ return Math.min(a,q.e); },9), moy=l.reduce(function(a,q){ return a+q.e; },0)/l.length;
  return {l:l,k:k,nh:nh,bas:bas,sab:sab,LA:LA,note:pire+.2*moy+(tel?.01:.07)*Math.min(4.2,v.zm-bas)};
}
function saPlacesHaut(sc,n){
  var v=sc.vueH, tel=sc.tel, b=null, l, k; n=Math.max(1,Math.min(7,n));
  function essai(c,entre){ var p=saRepartir(sc,n-2*k,k,c,entre); if(!b||p.note>b.note+1e-4) b=p; }
  for(k=0;k<=Math.min(3,n>>1);k++) (n===1?[tel?1.56:1.62]:n===2*k?[1]:[1.36,1.2,1.05,.9,.78,.66]).forEach(function(c){ essai(c); if(tel&&k&&n-2*k===1) essai(c,true); });
  l=b.l; k=b.k; var E=sc.sabotE=b.sab, H=.42*E, cote=l.filter(function(q){ return q.cote; }), der=cote.length?cote[0]:null, fond=der?der.z+b.LA*der.e/2:-9, large=der?2*(Math.abs(der.x)-.325*der.e)-.34:9, z;
  /* la pioche et la défausse : entre les mains des voisins, jamais contre un nom, avec la place de poser ma pioche devant moi */
  if(tel){ z=der?der.z:(b.bas+v.zm)/2; z=Math.min(z,v.zm-H-(k>1?.60:.95)); if(der) z=Math.max(z,der.cz+.42*der.cs+.10+H); }
  else { var h0=b.nh?b.bas-(k?.12:0):v.zh+.15, lib=v.zm-h0, bloc=2*H+.10+Math.min(1.35,Math.max(0,lib-2*H-.18)); z=h0+Math.max(.04,(lib-bloc)/2)+H; }
  sc.sabotZ=z; sc.tasM={}; sc.hal.position.set(.345*E,.20,z);
  /* le nom du jeu : dans le plus grand vide */
  var bt=z+H, zones=[[bt,v.zm,tel?(fond>bt+.15?large:4.0):3.7],[Math.max(bt,fond+.04),v.zm,tel?4.0:3.7]]; if(k>1||!tel) zones.push([b.bas-(tel?(b.nh?.10:-.42*l[0].cs):.30),tel?Math.min(z-H,der.cz-.62*der.cs):z-H,tel?cote.reduce(function(m,q){ return q.cz>b.bas&&q.cz<der.cz-.2?Math.min(m,2*(Math.abs(q.cx)-.46*q.cs)-.1):m; },large):3.7]); saFeutrePlacer(sc,zones);
  sc.tenueH=tel?{x:0,z:Math.min((bt+v.zm)/2+.10,v.zm-.18),e:sc.moi.e*1.08}:{x:2.02,z:z+.10,e:sc.moi.e*1.10}; return l;
}
/* une carte posée sur la table, un peu relevée vers moi */
function saPoseHaut(ch,i,n,face,haut){
  var pas=ch.pas, e=ch.e, inc=ch.inc===undefined?.05:ch.inc, lg=ch.long||3*ch.pas; if(n>4||ch.long){ pas=Math.min(pas,n>1?lg/(n-1):pas); e=Math.min(e,pas/(.45*1.08)); }
  var dx=(i-(n-1)/2)*pas, c=Math.cos(ch.a), s=Math.sin(ch.a), y=.016+.325*e*Math.sin(inc)+(haut?.20:0), dz=haut?-.10:0, q=saQ().setFromAxisAngle(SA_YY,ch.a).multiply(saQ().setFromAxisAngle(SA_X,-Math.PI/2+inc)); if(!face) q.multiply(SA.demi);
  return {p:new THREE.Vector3(ch.x+dx*c+dz*s,SA.Y+y,ch.z-dx*s+dz*c),q:q,s:e};
}
function saPoseTasHaut(sc,cote,k,ep,dx,dy,r,face){
  var S=N3.info.salle.haut.plateau, e=sc.sabotE, q=saQ().setFromAxisAngle(SA_X,-Math.PI/2); q.multiply(saQ().setFromAxisAngle(SA_ZZ,r||0)); if(!face) q.multiply(SA.demi);
  return {p:new THREE.Vector3((cote*S.ux+(dx||0))*e,SA.Y+(.004+SA.E/2+k*ep)*e,sc.sabotZ-(S.uy+(dy||0))*e),q:q,s:e};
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
  C.position.set(x+(k>.002?Math.sin(T*71)*k*.07:0),SA.Y+v.d*Math.sin(v.ph),v.z0+v.d*Math.cos(v.ph)+z+(k>.002?Math.sin(T*57)*k*.06:0)); C.lookAt(x*.25,SA.Y,v.z0+z*.2); C.fov=v.f*(1-.012*(sc.zoomR||0)); sc.dy=(sc.dy||0)+((sc.dyV||0)-(sc.dy||0))*.16; if(sc.dy<.4&&!sc.dyV) sc.dy=0; if(v.dec||sc.dy) C.setViewOffset(sc.w,sc.h,v.dec||0,sc.dy,sc.w,sc.h); else { C.clearViewOffset(); C.updateProjectionMatrix(); } C.updateMatrixWorld(true);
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
  saAdvHaut(sc,A,saJ(A.id));
  A.S=p.cs; A.x=p.cx; A.z=p.cz; A.haut=.12; A.coqY=.088; A.px=p.px; A.pz=p.pz; A.G.position.set(p.cx,.004,p.cz); A.G.rotation.set(0,0,0); A.G.scale.setScalar(p.cs); A.plq.position.set(p.px,.012,p.pz); A.plq.scale.setScalar(p.ps); A.plq.rotation.x=.10; A.plq.position.y=.03;
  var c=A.ch; c.x=p.x; c.z=p.z; c.a=p.a; c.e=p.e; c.pas=p.pas; c.inc=.04; c.long=0; A.cote=p.cote; A.txtH=null; A.ps=p.ps;
}
/* le tapis de lumière suit le nombre de cartes */
function saTapisPlacer(sc,ch,t){ var n=Math.max(1,ch.n||4), e=ch.e, pas=ch.pas, lg=ch.long||3*ch.pas; if(n>4||ch.long) pas=Math.min(pas,n>1?lg/(n-1):pas); var l=(n-1)*pas+.45*e+.22, h=.65*e+.22; t.material.uniforms.t.value.set(l,h); t.scale.set(1,1,1); t.position.x=ch.x; t.position.z=ch.z; t.rotation.z=ch.a; }
/* une photo de profil, prête à dessiner ; elle se charge une fois, puis la table se remet à jour */
function saImagePhoto(u){
  if(!u) return null; var P=SA.photos||(SA.photos={}), p=P[u]; if(p) return p.ok?p.im:null; p=P[u]={im:new Image(),ok:false}; p.im.crossOrigin='anonymous';
  p.im.onload=function(){ p.ok=true; if(N3.sSalle&&EL.etat) saSync(EL.etat,EL.moi); }; p.im.src=u; return null;
}
/* la plaque : la photo, le nom à gauche, les points à droite */
function saEcrireHaut(A,j,o){
  o.appel=!!(EL.presents&&EL.presents[j.id]); var ph=saImagePhoto(j.photo), cle=[ph?j.photo:'',j.nom,o.pts,o.vif,o.mort,o.coq,o.bloque,o.pret,o.parti,o.absent,o.appel].join('|'); if(A.txtH===cle) return; A.txtH=cle; var t=A.toileH; if(!t){ t=A.toileH=document.createElement('canvas'); t.width=680; t.height=210; A.texH=new THREE.CanvasTexture(t); A.texH.colorSpace=THREE.SRGBColorSpace; A.texH.anisotropy=8; A.plqT.material.map=A.texH; A.plqT.material.needsUpdate=true; }
  var x=t.getContext('2d'), p='"Bricolage Grotesque","Arial Narrow",Arial,sans-serif', d=o.cousin?'':o.parti?'parti':o.mort?'éliminé':String(o.pts), tl=o.mort?88:150, w; x.clearRect(0,0,680,210); x.textBaseline='middle'; x.textAlign='right'; x.fillStyle=o.mort?'#E9A79C':'#FFC95C'; x.font='800 condensed '+tl+'px '+p; w=x.measureText(d).width; x.fillText(d,654,112);
  /* la photo du compte, dans un rond à la couleur du joueur */
  var g=26; if(ph){ g=198; x.save(); x.beginPath(); x.arc(100,105,80,0,7); x.fillStyle=j.coul||'#FFC95C'; x.fill(); x.beginPath(); x.arc(100,105,72,0,7); x.clip(); x.globalAlpha=o.mort?.45:1; x.drawImage(ph,28,33,144,144); x.restore(); }
  var place=680-g-w-30-26, s=130; x.textAlign='left'; x.fillStyle=o.vif?'#FFFFFF':o.mort?'#A9AEC6':'#F3EAD8'; x.font='800 condensed '+s+'px '+p; while(x.measureText(j.nom).width>place&&s>54){ s-=4; x.font='800 condensed '+s+'px '+p; }
  var sous=o.absent?'absent':o.coq?'a coqué':o.bloque?'bloqué':o.pret?'prêt':''; if(sous&&s>100){ s=100; x.font='800 condensed '+s+'px '+p; } x.fillText(j.nom,g,sous?80:112); if(o.appel){ x.beginPath(); x.arc(g+x.measureText(j.nom).width+24,sous?46:70,15,0,7); x.fillStyle='#5BE37A'; x.fill(); } if(sous){ x.font='700 58px "Atkinson Hyperlegible",sans-serif'; x.fillStyle=o.absent?'#C9CDE2':o.coq?'#FFC95C':o.bloque?'#FFB0A2':'#8FF0D2'; x.fillText(sous,g+2,164); } A.texH.needsUpdate=true;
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
  if(autre){ o.duree=1.05; o.arc=.50+(e.u%2)*.45; } if(autre||e.lieu==='tenue'||e.lieu==='bec'||(pr&&pr!==e.u)){ e.echT=sc.temps+(autre?.9:.3); e.echC=!autre&&(e.lieu==='tenue'||e.lieu==='bec')?SA_DORE:saTeinte(et.echange&&et.echange.par||et.tour); if(pr) (sc.neuves=sc.neuves||[]).push(e); }
}
function saRetenir(sc,et){ var o={}, k, e; if(sc.neuves){ if(sc.neuves.length>3&&!(et.echange&&et.echange.valse)) sc.neuves.forEach(function(x){ x.echT=undefined; }); sc.neuves=null; } /* toute la table a changé : ce n'est pas un échange */ for(k in sc.c){ e=sc.c[k]; if(e.lieu==='main'&&e.slot) o[e.slot]=e.u; } sc.occ=o; sc.occM=et.manche; }
function saTourCarte(sc,tour,e,p,T,pul,D){
  if(e.lieu!=='main') return; if(D&&D.actif&&D.cible===e.slot){ tour(p,e.q,e.s,SA_BLANC,1.5); return; }
  if(e.echT!==undefined){ var d=T-e.echT; if(d>6.2) e.echT=undefined; else if(d>0){ var b=sc.lent?.8:Math.pow(.5-.5*Math.cos(d*2*Math.PI*1.8),.7); e.haute=1; tour(p,e.q,e.s*(1+.02*b),e.echC||SA_DORE,(.34+1.0*b)*Math.min(1,(6.2-d)*2)); return; } }
  if(e.montreT!==undefined){ var dm=T-e.montreT; if(dm>4.2) e.montreT=undefined; else if(dm>0){ tour(p,e.q,e.s,SA_ROUGE,(.35+.75*(sc.lent?.6:Math.pow(.5-.5*Math.cos(dm*2*Math.PI*1.4),.8)))*Math.min(1,(4.2-dm)*2)); return; } }
  if(e.sel){ tour(p,e.q,e.s,SA_BLANC,1.15); return; } if(sc.aer&&e.cible&&!e.cam){ tour(p,e.q,e.s,SA_IVOIRE,.42+.26*pul); return; } if(e.ech&&!e.cam&&EL.etat.phase==='jeu'&&!EL.etat.echange.valse) tour(p,e.q,e.s,saTeinte(EL.etat.echange.par||EL.etat.tour),.55);
}
function saTourDefausse(sc,tour,et,D,dt){
  /* on peut y poser une carte : un contour doré, ivoire quand la carte est juste au-dessus. Il vient et s'en va en douceur, il ne clignote pas */
  var sur=D&&D.actif&&D.cible==='defausse', col=et.phase==='jeu'&&((D&&D.actif&&D.quoi==='slot')||(EL.sel&&EL.sel.mode==='pret')), k=sur?1.5:sc.aer&&(sc.decide||col)?.85:0, o=sc.tdE||(sc.tdE={k:0,c:SA_OR.slice()}), v=sur?SA_BLANC:SA_OR, r=Math.min(1,dt*9), i, e, q, n;
  o.k+=(k-o.k)*r; for(i=0;i<3;i++) o.c[i]+=(v[i]-o.c[i])*(k?r:0); if(o.k<.02){ o.k=0; return; }
  e=sc.dessus&&sc.c[sc.dessus]; if(e&&e.lieu==='defausse'&&!e.a){ q={p:(sc.tdP||(sc.tdP=new THREE.Vector3())).copy(e.p),q:e.q,s:e.s}; } else { n=Math.min(7,(et.defausse||[]).length); q=saPoseTas(sc,1,Math.max(0,n-1),.0105,0,0,0,true); } q.p.y+=.012; tour(q.p,q.q,q.s*1.03,o.c,o.k);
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
  else if(D.quoi==='slot'){ s=D.ref.split(':'); if(b){ if(!(p&&p.par===moi&&(p.type.indexOf('valet')===0&&b[0]!==s[0]||p.type==='don'&&s[0]===moi&&b[0]===p.a))&&!(!p&&s[0]===moi&&b[0]===moi&&b[1]!==s[1]&&!EL.sel)) return; } else if(et.phase!=='jeu'||!et.defausse.length) return; }
  else return;
  if(b){ var ch=b[0]===moi?sc.moi:sc.adv[b[0]]&&sc.adv[b[0]].ch; if(!ch) return; P=saPoseSlot(ch,saRangDe(et,b[0],Number(b[1])),saNbCartes(et,b[0]),!e.cache,.16); } else P=saPoseTas(sc,1,8,.0105,0,0,0,!e.cache); e.hold={P:P,t:sc.temps+2.6};
}
function saRefus(){ var sc=N3.sSalle, k; if(!sc||sc.fini) return; for(k in sc.c) sc.c[k].hold=null; sc.actif=sc.temps+2; }

/* ---------- à chaque image ---------- */
function saPasHaut(sc,dt,T){
  var et=EL.etat, H=sc.H, qui=sc.tirQ||elAQui(et), h=et.chrono, r=h?elReste():0; if(!H) return;
  H.barques.forEach(function(b,i){ var u=b.userData, k=T*.7+i*2.3; b.position.set(u.x+Math.sin(k*.6)*.05,-SA.Y+.10+Math.sin(k)*.035,u.z+Math.sin(k*.5+1)*.08); b.rotation.set(Math.sin(k*.9)*.03,u.a+Math.sin(k*.4)*.02,Math.sin(k*1.1+1)*.045); });
  function lueur(ch,t,on){ if(!t) return; ch.lt=(ch.lt||0)+((on?1:0)-(ch.lt||0))*Math.min(1,dt*7); t.visible=ch.lt>.02; if(t.visible){ saTapisPlacer(sc,ch,t); t.material.uniforms.o.value=ch.lt*(.62+.26*Math.sin(T*4.2)); } }
  lueur(sc.moi,sc.moi.tapis,qui===EL.moi); Object.keys(sc.adv).forEach(function(id){ var A=sc.adv[id], on=qui===id; lueur(A.ch,A.tapis,on); var dit=vxParle(id); A.anneau.visible=!!(on&&h)||dit; A.anneau.material.uniforms.g.value=dit?.75+.25*Math.sin(T*16):0; if(dit&&!(on&&h)) A.anneau.material.uniforms.p.value=1; if(on&&h){ var u=A.anneau.material.uniforms; u.p.value=Math.min(1,r/h.duree); u.u.value+=((r<5000?1:0)-u.u.value)*Math.min(1,dt*6); } });
}
/* une carte spéciale vient d'être posée : son nom s'envole de la défausse, une onde part */
var SA_POUVOIRS={joker:'JOKER',etoile:'ÉTOILE',roinoir:'ROI NOIR',damenoire:'DAME NOIRE',damerouge:'DAME ROUGE',valetnoir:'VALET NOIR',valetrouge:'VALET ROUGE'};
function saPouvoirVu(sc,et){
  var p=et.pouvoir, k=p?p.type+p.par+(p.carte?p.carte.u:'')+coqNt(et):null; if(sc.pvCle===k) return; var avant=sc.pvCle; sc.pvCle=k; if(!p||avant===undefined) return;
  if(p.type==='don'){ if(p.par===EL.moi) saSon('pouvoir'); return; }   /* il choisit la carte qu'il rend : rien à annoncer */
  sc.pvDit=p.type; saNommer(sc,p.type);
}
function saNommer(sc,type){
  var l=saLieu(sc,'defausse'); saTexte(sc,SA_POUVOIRS[type]||'POUVOIR','#FFD36B',l,sc.aer?(sc.tel?.62:.92):1.05,1.9); n3Gerbe(sc,l,30,.62,['#FFD25A','#FFF0C0','#7FE3C6']); sc.ondeT=0; sc.onde.position.set(l.x,l.y-SA.Y+.03,l.z); saSon('pouvoir');
}
