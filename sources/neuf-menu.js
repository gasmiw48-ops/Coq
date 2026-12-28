/* ============================================================
   LE MENU, NOUVELLE 3D : les six colonnes de noyer et de laiton,
   leurs bocaux et ce qui vit dedans. Mêmes gestes, mêmes règles que menu3d.js.
   ============================================================ */
/* où va chaque colonne : les six places de la ronde, devant puis en tournant vers la droite, [x,y,z]. d : écran debout, c : écran couché.
   Entre deux places, le chemin est une courbe douce qui passe par toutes (six points, trois harmoniques). */
var N3_RONDE={d:[[0,.62,1.70],[2.08,2.35,-.9],[2.05,5.9,-4.2],[0,8.6,-6.4],[-2.05,5.9,-4.2],[-2.08,2.35,-.9]],
  c:[[0,.75,2.70],[3.8,.95,1.0],[6.3,2.0,-2.2],[2.35,3.1,-4.8],[-3.0,2.7,-3.6],[-4.8,1.0,.6]],r:[.2,.27]} /* couché, celle du fond se décale : le coq ne la cache pas */, N3_RC=null;
function n3Harmo(P,k){ var n=MN3_N, o=[], h,i,A,B; for(h=0;h<=3;h++){ A=B=0; for(i=0;i<n;i++){ A+=P[i][k]*Math.cos(h*i*MN3_PAS); B+=P[i][k]*Math.sin(h*i*MN3_PAS); } o.push([A*(h===0||h===3?1:2)/n,h===3?0:B*2/n]); } return o; }
function n3Slot(sc,a){
  if(!N3_RC) N3_RC=['d','c'].map(function(f){ return [0,1,2].map(function(k){ return n3Harmo(N3_RONDE[f],k); }); });
  var q=sc.k3||0, v=[0,1,2].map(function(k){ var s=0, h, f, w; for(f=0;f<2;f++){ w=f?q:1-q; if(w) for(h=0;h<=3;h++) s+=w*(N3_RC[f][k][h][0]*Math.cos(h*a)+N3_RC[f][k][h][1]*Math.sin(h*a)); } return s; }), c=Math.cos(a);
  return {x:v[0],y:v[1],z:v[2],ry:-Math.sin(a)*(N3_RONDE.r[0]+(N3_RONDE.r[1]-N3_RONDE.r[0])*q),av:tb3Doux((c-.5)/.5)};
}
function n3Dore(){ return N3.dore||(N3.dore=new THREE.MeshStandardMaterial({color:'#FFC34D',metalness:1,roughness:.18})); }

/* la zone de toucher épouse ce qu'on voit : pilier, coffre, bocal, couvercle et sa pomme */
function n3ZoneGeo(){
  if(N3.geo.zone) return N3.geo.zone; var P=[], I=[], C=THREE.CylinderGeometry, B=THREE.BoxGeometry, h=MN3_S+MN3_HP;
  [[new C(.50,.50,7.4,10),-4.45],[new C(1,.52,.52,10),-.51],[new B(2.16,1.55,1.92),.505],[new C(.81,.81,MN3_HP+.06,16),MN3_S+MN3_HP/2],[new C(.90,.90,.34,16),h+.12],[new C(.20,.20,.44,8),h+.48]].forEach(function(o){ var g=o[0], p=g.attributes.position, n=P.length/3, i; for(i=0;i<p.count;i++) P.push(p.getX(i),p.getY(i)+o[1],p.getZ(i)); for(i=0;i<g.index.count;i++) I.push(g.index.getX(i)+n); g.dispose(); });
  var r=N3.geo.zone=new THREE.BufferGeometry(); r.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3)); r.setIndex(I); r.computeBoundingSphere(); return r;
}
/* le doigt : la colonne qu'il voit, le coq compte pour celle où il est posé, et à côté on prend la plus proche */
function n3Viser(sc,e,doigt){
  var r=sc.canvas.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top, l=[], K=Object.keys(sc.cols), v=sc.vz||(sc.vz=new THREE.Vector3()), q, a, b=null; if(!(r.width>0)) return null;
  sc.ray.setFromCamera({x:x/r.width*2-1,y:1-y/r.height*2},sc.cam); K.forEach(function(k){ if(sc.cols[k].G.visible) l.push(sc.cols[k].zone); }); q=sc.ray.intersectObjects(l,false)[0]; if(!doigt) return q?q.object.userData.col.id:null;
  if(sc.coq.visible&&sc.cols[sc.coqE.id]){ try{ a=sc.ray.intersectObject(sc.coq,true)[0]; if(a&&(!q||a.distance<q.distance)) return sc.coqE.id; }catch(z){} }
  if(q) return q.object.userData.col.id;
  K.forEach(function(k){ var c=sc.cols[k], x0=1e9, x1=-1e9, y0=1e9, y1=-1e9, d; [[-1.06,-.3],[1.06,-.3],[-1.06,3],[1.06,3]].forEach(function(p){ v.set(p[0],p[1],.9).applyMatrix4(c.G.matrixWorld).project(sc.cam); var X=(v.x+1)/2*r.width, Y=(1-v.y)/2*r.height; x0=Math.min(x0,X); x1=Math.max(x1,X); y0=Math.min(y0,Y); y1=Math.max(y1,Y); });
    d=Math.hypot(Math.max(x0-x,0,x-x1),Math.max(y0-y,0,y-y1)); if(d<22&&(!b||d<b.d)) b={k:k,d:d}; }); return b?b.k:null;
}
function n3Colonne(sc,md,i){
  var G=new THREE.Group(), la={value:new THREE.Vector4(0,0,0,0)}, lu={value:new THREE.Color(md.c)};
  var c={G:G,sc:sc,neuf:true,id:md.k,i:i,md:md,j:{c:md.c,n:md.n},lim:100,aff:0,niv:0,nivV:0,but:.2,ag:0,ch:0,px:0,pz:0,vx:0,vz:0,tx:0,tz:0,tvx:0,tvz:0,tour:0,choc:0,av:0,survol:0,ev:0,nais:9,r0:i*1.7+1,lampe:la,lueur:lu,y0:.085};
  c.bern=new THREE.Mesh(n3Geo('coquillages'),null); c.matL={emissiveIntensity:1}; c.matR={opacity:0}; c.matN={emissiveIntensity:0}; c.pilier=new THREE.Object3D();
  c.matP=n3Matiere({lampe:la,mer:!sc.terre}); var corps=new THREE.Mesh(n3Geo('col_corps'),c.matP); corps.castShadow=corps.receiveShadow=true; G.add(corps); c.bern.material=c.matP; G.add(c.bern);
  c.neon=new THREE.Mesh(n3Geo('col_neon'),n3Lumiere(md.c,4)); G.add(c.neon);
  c.matT=n3Matiere({}); c.nom=new THREE.Mesh(new THREE.BufferGeometry(),c.matT); G.add(c.nom); mn3Nommer(c);
  c.face=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.19),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false})); c.face.position.set(0,.362,MN3_P/2+.03); c.face.visible=false; G.add(c.face);
  var J=c.J=new THREE.Group(); J.position.y=MN3_S; G.add(J);
  c.gelee=new THREE.Mesh(n3Geo('col_gelee'),n3Lumiere(md.c,.9)); c.gelee.position.y=-MN3_S; J.add(c.gelee);
  c.matV=n3Verre(sc); c.tube=new THREE.Mesh(n3Geo('col_verre'),c.matV); c.tube.position.y=-MN3_S; c.tube.renderOrder=3; J.add(c.tube);
  c.matQ=tb3Liquide(sc,n3Franc(md.c),c.r0); c.liq=new THREE.Mesh(sc.geo.liquide,c.matQ); c.liq.frustumCulled=false; J.add(c.liq);
  var C=c.coiffe=new THREE.Group(); C.position.y=MN3_HP; J.add(C); var cp=new THREE.Mesh(n3Geo('col_coiffe'),c.matP); cp.castShadow=true; C.add(cp);
  var mp=n3Matiere({}); mp.userData.u.uTe.value.set(md.c); c.soupape=new THREE.Mesh(n3Geo('col_pomme'),mp); c.soupape.castShadow=true; C.add(c.soupape);
  c.plafond=new THREE.Mesh(new THREE.CircleGeometry(.60,32),n3Lumiere('#FFE2B0',3.2)); c.plafond.rotation.x=Math.PI/2; c.plafond.position.y=-.056; C.add(c.plafond);
  c.matO=n3Matiere({lampe:la,lueur:lu}); c.obj={partie:n3Coupe,enligne:N3.f.globe_pied?n3Globe:mn3Globe,folklore:n3Roue,profils:n3Pions,reglages:n3Rouages,libre:n3Cartes}[md.k](sc,c); c.objE=c.obj.scale.x; J.add(c.obj);
  c.halo=new THREE.Sprite(new THREE.SpriteMaterial({map:tb3Halo(md.c),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending})); c.halo.scale.set(6.2,6.2,1); c.halo.position.set(0,MN3_H+.9,-1.1); G.add(c.halo);
  c.zone=new THREE.Mesh(n3ZoneGeo(),new THREE.MeshBasicMaterial({visible:false})); c.zone.userData.col=c; G.add(c.zone);
  sc.monde.add(G); return c;
}
/* la ligne d'info sous le nom : quand il y a la place, ou quand une partie est en cours */
function n3Face(sc,c){
  var f=c.info||{}, large=!sc.debout, cle=[f.court,f.live,large].join('|'); if(c.faceCle===cle) return; c.faceCle=cle; var s=f.live?(large?'En cours, '+(f.court||'').toLowerCase():'En cours'):large?f.court||'':'', t=c.toile;
  if(!t){ t=c.toile=document.createElement('canvas'); t.width=960; t.height=122; c.texF=new THREE.CanvasTexture(t); c.texF.colorSpace=THREE.SRGBColorSpace; c.texF.anisotropy=8; c.face.material.map=c.texF; c.face.material.needsUpdate=true; }
  var x=t.getContext('2d'); x.clearRect(0,0,960,122); x.textAlign='center'; x.textBaseline='middle'; x.fillStyle=f.live?'#FFE3D4':'#F3E6CF';
  if(s){ var p='"Atkinson Hyperlegible","Segoe UI",sans-serif', tl=f.live&&!large?96:78; x.font='700 '+tl+'px '+p; var w=x.measureText(s).width; while(w>(f.live?800:900)&&tl>40){ tl-=4; x.font='700 '+tl+'px '+p; w=x.measureText(s).width; } if(f.live){ x.fillStyle='#FF5A45'; x.beginPath(); x.arc(480-w/2-12,62,tl*.24,0,7); x.fill(); x.fillStyle='#FFE3D4'; } x.fillText(s,480+(f.live?28:0),64); }
  c.texF.needsUpdate=true; c.face.visible=!!s; c.nomE=c.nomB*(s?.86:1); c.nom.position.set(0,s?.605:.51,MN3_P/2+.034);
}
function n3PasColonne(sc,c,dt,T){
  var L=c.matL.emissiveIntensity, a=sc.uCiel.a.value; c.neon.material.color.copy(c.neon.material.userData.c).multiplyScalar(1.4+L*2.1); c.gelee.material.color.copy(c.gelee.material.userData.c).multiplyScalar(.45+L*.38); c.lueur.value.copy(c.gelee.material.color).multiplyScalar(.48);
  c.halo.material.opacity*=.80; c.matT.userData.u.uEc.value=.02+c.matN.emissiveIntensity*.16; c.lampe.value.set(c.G.position.x,c.G.position.y+(MN3_S+Math.min(c.coiffe.position.y,MN3_HP)-.10)*c.G.scale.y,c.G.position.z,(2.2+c.av*1.3+c.ev*4)*(1.25-.25*a)*(c.coiffe.position.y>MN3_HP+1.2?0:1));
  /* les coquillages restent au ras de l'eau ; ils se rétractent quand la colonne bouge */
  var vb=Math.abs(c.G.position.y-(c.yb===undefined?c.G.position.y:c.yb))/Math.max(dt,.004); c.yb=c.G.position.y; c.bk=(c.bk===undefined?1:c.bk)+((vb>.12?0:1)-(c.bk===undefined?1:c.bk))*Math.min(1,dt*(vb>.12?9:3)); c.bern.visible=!sc.terre&&c.bk>.03&&c.G.position.y/c.G.scale.y>.35; c.bern.position.y=-c.G.position.y/c.G.scale.y; c.bern.scale.set(1-.05*(1-c.bk),Math.max(.05,c.bk),1-.05*(1-c.bk));
  c.liq.visible=c.liq.visible&&!!(c.live||c.ev>0); c.tube.visible=c.matV.uniforms.o.value>.02;
}

/* ---------- les objets ---------- */
function n3Coupe(sc,c){
  var g=new THREE.Group(), T=new THREE.Group(); g.add(T); var m=new THREE.Mesh(n3Geo('coupe'),c.matO); m.position.y=.13; m.scale.setScalar(1.12); m.castShadow=true; T.add(m);
  var t=document.createElement('canvas'); t.width=360; t.height=92; var tex=new THREE.CanvasTexture(t); tex.colorSpace=THREE.SRGBColorSpace; tex.anisotropy=8;
  [0,Math.PI].forEach(function(r){ var p=new THREE.Mesh(new THREE.PlaneGeometry(.40,.102),new THREE.MeshStandardMaterial({map:tex,roughness:.32,metalness:.75})); p.position.set(Math.sin(r)*.2925,.058,Math.cos(r)*.2925); p.rotation.y=r; T.add(p); });
  g.nom=function(s){ s=s||'Le Coq'; if(g.ecrit===s) return; g.ecrit=s; var x=t.getContext('2d'), gr=x.createLinearGradient(0,0,0,92); gr.addColorStop(0,'#FFE7A8'); gr.addColorStop(.5,'#D9A63A'); gr.addColorStop(1,'#F6D27A'); x.fillStyle=gr; x.fillRect(0,0,360,92); x.strokeStyle='#7A5312'; x.lineWidth=4; x.strokeRect(7,7,346,78); x.fillStyle='#2C1B04'; x.textAlign='center'; x.textBaseline='middle'; tb3Texte(x,s,180,49,60,'800 condensed',322); tex.needsUpdate=true; };
  g.repeindre=function(){ var s=g.ecrit; g.ecrit=null; g.nom(s); };
  var ec=new THREE.Sprite(new THREE.SpriteMaterial({map:tb3Halo('#FFF3C4'),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})); g.add(ec); var tourne=0;
  g.pas=function(dt,t,act,ev){ tourne+=dt*ev*9; T.rotation.y=Math.sin(t*.55)*.55+tourne; var p=(t*.32)%1, a=p*6.283, k=Math.max(0,Math.sin(p*Math.PI*6)); ec.position.set(Math.cos(a)*.45,1.20,Math.sin(a)*.45); ec.scale.setScalar(.06+k*(.28+ev*.8)); ec.material.opacity=k*(.35+.65*act); }; return g;
}
function n3Roue(sc,c){
  var g=new THREE.Group(), D3=new THREE.Group(); D3.position.y=.556; g.add(D3); g.scale.setScalar(1.08); var d=new THREE.Mesh(n3Geo('proue_tourne'),c.matO), p=new THREE.Mesh(n3Geo('proue_pied'),c.matO); d.castShadow=true; D3.add(d); p.position.y=.556; g.add(p);
  /* seize ampoules, une sur deux */
  var u={q:{value:0}}, am=new THREE.Mesh(n3Geo('proue_ampoules'),new THREE.ShaderMaterial({uniforms:u,vertexShader:'varying float k;void main(){float i=floor(atan(position.y,position.x)/.3927+16.5);k=mod(i,2.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float k;uniform float q;void main(){gl_FragColor=vec4(vec3(1.,.72,.38)*(abs(k-q)<.5?6.:1.1),1.);}'})); D3.add(am);
  var fl=new THREE.Mesh(new THREE.ConeGeometry(.05,.14,4),n3Dore()); fl.rotation.set(Math.PI,Math.PI/4,0); fl.scale.z=.6; fl.position.set(0,1.10,.05); g.add(fl);
  var v=.5, tour=4.5, d0=0; g.pas=function(dt,t,act,ev){ tour-=dt; if(tour<0){ tour=6.5+Math.random()*3; if(act>.4) v=8.5; } v+=((.35+act*.25)-v)*Math.min(1,dt*.75); D3.rotation.z-=(v+ev*17)*dt; var s=Math.floor(D3.rotation.z/(Math.PI/4)); if(s!==d0){ d0=s; fl.rotation.z=.32; } fl.rotation.z*=Math.pow(.0004,dt); u.q.value=Math.floor(t*(v>2||ev?9:2.4))%2; g.rotation.y=Math.sin(t*.5)*.28*(1-ev); }; return g;
}
/* le globe : la boule tourne dans sa monture, la lumière court d'une ville à l'autre */
function n3Globe(sc,c){
  var I=N3.info.globe, g=new THREE.Group(), A=new THREE.Group(), B=new THREE.Group(), p=new THREE.Mesh(n3Geo('globe_pied'),c.matO), b=new THREE.Mesh(n3Geo('globe_boule'),c.matO); p.castShadow=b.castShadow=true; g.add(p); A.position.y=I.z; A.rotation.z=-I.p; g.add(A); A.add(B); B.add(b); g.scale.setScalar(1.06);
  var u={t:{value:0},f:{value:1}}; B.add(new THREE.Mesh(n3Geo('globe_fils'),new THREE.ShaderMaterial({uniforms:u,vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 vU;uniform float t,f;void main(){vec3 c=vec3(1.,.74,.34);float k;if(vU.x>1.5){float q=.5+.5*sin(t*2.6+vU.y*19.);k=2.6+4.*q*q;}else{float d=fract(vU.x*.8-t*.40+vU.y*3.7);k=.9+7.*pow(smoothstep(.5,1.,d),3.)*f;c=mix(c,vec3(.75,.95,1.),.3);}gl_FragColor=vec4(c*k,1.);}'})));
  B.rotation.y=.35; g.pas=function(dt,t,act,ev){ B.rotation.y+=dt*(.24+act*.22+ev*7); u.t.value=t; u.f.value=1+ev*1.5; }; return g;
}
function n3Rouages(sc,c){
  var g=new THREE.Group(), M=new THREE.Group(), I=N3.info, f1=.66, f2=-.72; g.add(M); g.scale.setScalar(1.08); M.position.y=.574;
  var E=[0,1,2].map(function(i){ var q=I['eng'+i], m=new THREE.Mesh(n3Geo('eng'+i),c.matO), a=new THREE.Mesh(n3Geo('axe'+i),c.matO); m.position.set(q[0],q[1],0); a.position.set(q[0],q[1],0); m.castShadow=true; M.add(m); M.add(a); return m; }); M.add(new THREE.Mesh(n3Geo('eng_bati'),c.matO));
  var th=0; g.pas=function(dt,t,act,ev){ th+=dt*(.25+act*.55+ev*8); E[0].rotation.z=th; E[1].rotation.z=f1+Math.PI+Math.PI/10-(th-f1)*1.6; E[2].rotation.z=f2+Math.PI+Math.PI/8-(th-f2)*2; M.rotation.y=Math.sin(t*.6)*.3*(1-ev); }; return g;
}
function n3Pions(sc,c){
  var g=new THREE.Group(), P=new THREE.Group(); g.add(P); var geo=n3Geo('pion'), or=n3Dore();
  var cour=new THREE.Mesh(mn3Fondre([{g:new THREE.CylinderGeometry(.078,.07,.045,20)}].concat([0,1,2,3,4].map(function(i){ var a=i/5*Math.PI*2; return {g:new THREE.ConeGeometry(.024,.085,6),m:mn3M(Math.cos(a)*.064,.055,Math.sin(a)*.064)}; }))),or); cour.castShadow=true;
  var L=[], cle=''; g.joueurs=function(js,roi){ var k=js.map(function(j){ return j.id+j.couleur; }).join()+roi; if(k===cle) return; cle=k; L.forEach(function(o){ P.remove(o.m); o.m.material.dispose(); }); if(cour.parent) cour.parent.remove(cour);
    var l=js.slice(0,8); if(!l.length) l=['#39B89F','#F5B841','#EE5C93','#7C9BF2','#E8483A'].map(function(x,i){ return {id:'v'+i,couleur:x}; }); var n=l.length, R=n===1?0:n===2?.3:.43, e=n>6?1.12:n>4?1.38:1.6;
    L=l.map(function(j,i){ var a=i/n*Math.PI*2, m=new THREE.Mesh(geo,n3Matiere({lampe:c.lampe,lueur:c.lueur})); m.material.userData.u.uTe.value.set(j.couleur); m.castShadow=true; m.scale.setScalar(e); P.add(m); if(j.id===roi){ cour.position.set(0,.50,0); m.add(cour); } return {m:m,a:a,R:R,i:i}; }); };
  g.pas=function(dt,t,act,ev){ P.rotation.y+=dt*(.22+act*.3+ev*4.5); var n=L.length; L.forEach(function(o){ var q=((t*1.5-o.i/n*4)%4+4)%4, s=q<.55?Math.sin(q/.55*Math.PI):0, r=o.R+ev*.12; o.m.position.set(Math.sin(o.a)*r,s*.2*(.25+act*.75)+ev*(.22+.22*Math.sin(t*9+o.i*1.7)),Math.cos(o.a)*r); o.m.scale.y=o.m.scale.x*(1+s*.08); }); }; return g;
}
/* les cartes : ivoire, filet d'or, enseignes dessinées à la plume */
function n3Enseigne(x,s,X,Y,t,c){
  x.save(); x.translate(X,Y); x.scale(t,t); x.fillStyle=c; x.beginPath();
  if(s==='c'){ x.moveTo(0,.46); x.bezierCurveTo(-.10,.30,-.50,.06,-.50,-.18); x.bezierCurveTo(-.50,-.42,-.16,-.54,0,-.24); x.bezierCurveTo(.16,-.54,.50,-.42,.50,-.18); x.bezierCurveTo(.50,.06,.10,.30,0,.46); }
  else if(s==='k'){ x.moveTo(0,-.52); x.quadraticCurveTo(.14,-.22,.40,0); x.quadraticCurveTo(.14,.22,0,.52); x.quadraticCurveTo(-.14,.22,-.40,0); x.quadraticCurveTo(-.14,-.22,0,-.52); }
  else if(s==='p'){ x.moveTo(0,-.52); x.bezierCurveTo(.10,-.32,.48,-.10,.48,.12); x.bezierCurveTo(.48,.36,.18,.42,.05,.22); x.quadraticCurveTo(.07,.42,.18,.50); x.lineTo(-.18,.50); x.quadraticCurveTo(-.07,.42,-.05,.22); x.bezierCurveTo(-.18,.42,-.48,.36,-.48,.12); x.bezierCurveTo(-.48,-.10,-.10,-.32,0,-.52); }
  else { x.arc(0,-.27,.225,0,7); x.closePath(); x.moveTo(-.02,.10); x.arc(-.245,.10,.225,0,7); x.closePath(); x.moveTo(.47,.10); x.arc(.245,.10,.225,0,7); x.closePath(); x.rect(-.09,-.16,.18,.34); x.moveTo(-.05,.10); x.quadraticCurveTo(-.05,.40,-.18,.50); x.lineTo(.18,.50); x.quadraticCurveTo(.05,.40,.05,.10); }
  x.fill(); x.restore();
}
function n3TexCarte(v,s){
  var k='n3c'+v+s; if(T3.tex[k]) return T3.tex[k]; var W=400,H=580,c=document.createElement('canvas'); c.width=W; c.height=H; var x=c.getContext('2d'), co=s==='c'||s==='k'?'#D8202E':'#17203F';
  x.fillStyle='#FBF3E2'; x.fillRect(0,0,W,H); if(v){ x.strokeStyle='#D9A441'; x.lineWidth=4; arrondi(x,13,13,W-26,H-26,28); x.stroke(); n3Enseigne(x,s,W/2,H*.525,232,co); for(var i=0;i<2;i++){ x.save(); if(i){ x.translate(W,H); x.rotate(Math.PI); } x.fillStyle=co; x.textAlign='center'; x.textBaseline='middle'; tb3Texte(x,v,62,78,96,'800 condensed',84); n3Enseigne(x,s,62,152,58,co); x.restore(); } }
  else { x.fillStyle='#15235F'; arrondi(x,16,16,W-32,H-32,26); x.fill(); x.strokeStyle='#D9A441'; x.lineWidth=5; x.stroke(); x.lineWidth=2.5; x.globalAlpha=.6; for(var a=-12;a<22;a++){ x.beginPath(); x.moveTo(a*34,16); x.lineTo(a*34+H*.6,H-16); x.stroke(); x.beginPath(); x.moveTo(a*34+H*.3,16); x.lineTo(a*34-H*.3,H-16); x.stroke(); } x.globalAlpha=1; }
  var t=T3.tex[k]=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t;
}
function n3GeoCarte(l,h,r){ var s=new THREE.Shape(),a=l/2,b=h/2; s.moveTo(-a+r,-b); s.lineTo(a-r,-b); s.quadraticCurveTo(a,-b,a,-b+r); s.lineTo(a,b-r); s.quadraticCurveTo(a,b,a-r,b); s.lineTo(-a+r,b); s.quadraticCurveTo(-a,b,-a,b-r); s.lineTo(-a,-b+r); s.quadraticCurveTo(-a,-b,-a+r,-b); var g=new THREE.ShapeGeometry(s,6), p=g.attributes.position, u=g.attributes.uv; for(var i=0;i<p.count;i++) u.setXY(i,p.getX(i)/l+.5,p.getY(i)/h+.5); return g; }
function n3Cartes(sc,c){
  var g=new THREE.Group(), E=new THREE.Group(), geo=n3GeoCarte(.52,.755,.042), M=function(t){ return new THREE.MeshPhysicalMaterial({map:t,roughness:.38,clearcoat:.35,clearcoatRoughness:.12,emissive:'#fff',emissiveMap:t,emissiveIntensity:.10}); }, dos=M(n3TexCarte('','')); g.add(E); E.position.y=.10; g.scale.setScalar(1.08);
  var b=new THREE.Mesh(n3Geo('cartes_base'),c.matO); b.position.y=.10; g.add(b);
  var L=[['7','t'],['D','k'],['A','p'],['R','c'],['10','t']].map(function(q){ var m=new THREE.Group(), a=new THREE.Mesh(geo,M(n3TexCarte(q[0],q[1]))), d=new THREE.Mesh(geo,dos); a.castShadow=true; d.rotation.y=Math.PI; a.position.z=.005; d.position.z=-.005; m.add(a); m.add(d); m.dos=d; m.fa=a; E.add(m); return m; });
  g.repeindre=function(){ [['7','t'],['D','k'],['A','p'],['R','c'],['10','t']].forEach(function(q,i){ var k='n3c'+q[0]+q[1]; if(T3.tex[k]){ T3.tex[k].dispose(); delete T3.tex[k]; } var t=n3TexCarte(q[0],q[1]); L[i].fa.material.map=L[i].fa.material.emissiveMap=t; }); };
  g.pas=function(dt,t,act,ev){ var o=.23+act*.02+.02*Math.sin(t*1.1), R=.62, e=tb3Doux(ev); E.rotation.y=Math.sin(t*.55)*(.16+.20*act)*(1-e)+e*2; L.forEach(function(m,i){ m.dos.visible=ev>0; var k=i-2, a=k*o, h=i*1.257+e*5.5, r=e*.85; m.position.set(Math.sin(a)*R*(1-e)+Math.sin(h)*r,(Math.cos(a)*R-.12)*(1-e)+e*(.35+i*.24),(i*.028-.05)*(1-e)+Math.cos(h)*r); m.rotation.set(-.12*(1-e)+e*.5*Math.sin(t*5+i),e*(h+Math.PI*.1),-a*(1-e)+e*.3*Math.sin(t*4+i*2)); }); }; return g;
}
/* le gabian : ses ailes battent, le bout est noir */
function n3Gabian(){ var g=new THREE.Group(), M=g.mat=n3Matiere({}); M.side=THREE.DoubleSide; g.add(new THREE.Mesh(n3Geo('gab_corps'),M)); g.ailes=[-1,1].map(function(s){ var m=new THREE.Mesh(n3Geo('gab_aile'),M); m.scale.z=s; g.add(m); return m; }); return g; }
