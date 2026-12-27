/* ============================================================
   LE MENU AU STADE (idée de Wass)
   Les mêmes colonnes et le même coq, plantés dans la pelouse d'un grand stade
   au toit blanc en vagues, un soir de match. Le décor se choisit dans
   Réglages > Ambiance : la mer ou le stade.
   Images : 3d/stade-*.webp (refonte3d/stade.py). Aucun logo, aucune devise
   ni aucun sponsor de club : les panneaux ne parlent que du jeu.
   ============================================================ */
var N3_STADE={'stade-tel':[-21,21,0,20],'stade-pc':[-48,48,0,20]};
function n3Decor(){ try{ return localStorage.getItem('coq:decor')==='stade'?'stade':'mer'; }catch(e){ return 'mer'; } }
function n3ChargerStade(){
  return N3.stadeP||(N3.stadeP=Promise.all(['stade-tel','stade-pc','stade-tel-rive','stade-pc-rive'].map(function(n){ return n3Image(n+'.webp'); })).then(function(){ return N3.stade=true; },function(){ N3.stadeP=null; return false; }));
}
function n3AuStade(){ return !!N3.stade&&n3Decor()==='stade'; }
function n3DecorMettre(k){
  try{ localStorage.setItem('coq:decor',k==='stade'?'stade':'mer'); }catch(e){}
  function refaire(){ try{ mn3Liberer(); mn3Preparer(); }catch(e){} try{ if(modeTable) dessinerTable(); }catch(e){} } if(k==='stade'&&!N3.stade) n3ChargerStade().then(function(ok){ if(ok) refaire(); else toast('Le stade n’a pas pu se charger. Vérifie ta connexion, puis choisis-le encore.'); }); else refaire();
}
/* ---------- la lumière : quatre rangées de projecteurs, blanches et froides ---------- */
function n3StadeLumieres(sc){
  sc.cle.color.set('#F3F6FF'); [['#DCE8FF',4.4],['#E9F1FF',4.6],['#BFE6C6',.8]].forEach(function(l,i){ var d=sc.rives[i]; d.color.set(l[0]); d.intensity=d.userData.i=l[1]; }); sc.contre.color.set('#BFD8FF');
}
/* ---------- l'herbe : des milliers de brins dessinés une fois, qui se répètent sans couture ---------- */
function n3Herbe(){
  if(N3.tex.herbe) return N3.tex.herbe; var S=512, c=document.createElement('canvas'), x, i, g=0, al=function(){ g=(g*16807+11)%2147483647; return g/2147483647; }; g=77; c.width=c.height=S; x=c.getContext('2d'); x.fillStyle='rgb(92,92,92)'; x.fillRect(0,0,S,S); x.lineCap='round';
  for(i=0;i<9000;i++){ var X=al()*S, Y=al()*S, l=9+al()*17, a=-Math.PI/2+(al()-.5)*1.5, v=Math.round(40+al()*al()*205), dx=Math.cos(a)*l, dy=Math.sin(a)*l; x.strokeStyle='rgba('+v+','+Math.round(60+al()*180)+','+v+','+(.35+al()*.5).toFixed(2)+')'; x.lineWidth=1+al()*2.1; [0,X<30?S:X>S-30?-S:null].forEach(function(ox){ if(ox===null) return; [0,Y<30?S:Y>S-30?-S:null].forEach(function(oy){ if(oy===null) return; x.beginPath(); x.moveTo(X+ox,Y+oy); x.quadraticCurveTo(X+ox+dx*.4,Y+oy+dy*.7,X+ox+dx,Y+oy+dy); x.stroke(); }); }); }
  var t=N3.tex.herbe=new THREE.CanvasTexture(c); t.colorSpace=THREE.NoColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.generateMipmaps=true; t.minFilter=THREE.LinearMipmapLinearFilter; t.anisotropy=8; return t;
}
/* ---------- la pelouse prend la place de la mer ---------- */
function n3PoserPelouse(sc){
  var imp=[], pil=[], i, C=sc.uCiel; for(i=0;i<8;i++){ imp.push(new THREE.Vector4(0,0,-99,0)); pil.push(new THREE.Vector4(0,0,0,0)); } sc.imp=imp; sc.impN=0; sc.pil=pil; sc.sansReflet=true;
  var u=sc.uMer={tR:{value:null},res:{value:new THREE.Vector2(1,1)},t:{value:0},on:{value:0},re:{value:0},vh:{value:0},hc:{value:1},tH:{value:n3Herbe()},a:C.a,tRive:C.tRive,zFond:C.zFond,pil:{value:pil},zl:{value:-60}};
  var m=new THREE.Mesh(new THREE.PlaneGeometry(5200,5200),new THREE.ShaderMaterial({uniforms:u,vertexShader:'varying vec3 vP;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:'precision highp float;uniform sampler2D tH,tRive;uniform vec4 zFond,pil[8];uniform float t,a,zl;varying vec3 vP;'
      +'float ligne(float d,float w){float f=fwidth(d)*.75+.0005;return clamp((w-abs(d))/f+.5,0.,1.)*min(1.,w*2./f);}float bande(float x){float f=fwidth(x)+.03;return smoothstep(-f,f,sin(x));}'
      +'void main(){vec2 p=vP.xz;vec3 V=cameraPosition-vP;float di=length(V);V/=di;'
      +'vec3 h1=texture2D(tH,p*.42).rgb,h2=texture2D(tH,vec2(.6*p.x-.8*p.y,.8*p.x+.6*p.y)*.13).rgb;float n=h1.r*.66+h2.g*.34;'
      /* les bandes de tonte, dans les deux sens */
      +'float b=bande(p.x*.62)*.70+bande(p.y*.42+1.)*.30;vec3 c=mix(vec3(.017,.092,.013),vec3(.042,.186,.020),b)*(.38+1.45*n);c=mix(c,c*vec3(1.35,1.12,.6),smoothstep(.55,.95,h1.g)*.35);'
      /* la craie : ligne médiane, rond central, point d'engagement, ligne de touche */
      +'vec2 q=p-vec2(0.,-1.);float r=length(q),L=max(ligne(p.x,.075)*step(zl,p.y),max(ligne(r-9.2,.075),smoothstep(.26,.20,r)));L=max(L,ligne(p.y-zl,.11));'
      +'float so=1.;for(int i=0;i<8;i++){if(pil[i].z<=0.)continue;vec2 e=p-pil[i].xy;float R=pil[i].z,d=length(e)-R;L=max(L,ligne(d-.34,.05));so*=1.-.62*exp(-max(d,0.)*2.6);'
      /* chaque colonne a quatre ombres, une par rangée de projecteurs */
      +'for(int k=0;k<4;k++){vec2 o=k==0?vec2(.80,.60):k==1?vec2(-.80,.60):k==2?vec2(.86,-.51):vec2(-.86,-.51);float s=clamp(dot(e,o),0.,5.5),w=.10+.10*s,f=length(e-o*s)-R*(1.+.05*s);so*=1.-smoothstep(w,-w,f)*(1.-s/5.5)*(k<2?.34:.22);}}'
      +'c=mix(c,vec3(.58,.64,.62)*(.55+.75*n),L*.92)*so;'
      /* au-delà de la touche, le tour du terrain ; la lumière tombe au milieu */
      +'c=mix(vec3(.012,.036,.10)*(.7+.5*n),c,step(zl-.9,p.y));c*=mix(.66,1.28,smoothstep(52.,5.,length(p-vec2(0.,-5.))));c+=vec3(.10,.15,.20)*pow(1.-max(V.y,0.),7.)*.16;c=mix(c,vec3(.075,.13,.25),smoothstep(26.,120.,di)*.36);c*=mix(vec3(.10,.13,.26),vec3(1.),a);'
      +'vec2 qr=vec2((atan(-V.x,V.z)-zFond.x)*zFond.z,1.+asin(-V.y)/.0698);if(qr.y>0.&&qr.x>0.&&qr.x<1.){vec4 rv=texture2D(tRive,vec2(qr.x,min(qr.y,.995)));vec3 k2=rv.rgb*rv.rgb*2.4;k2=mix(vec3(.030,.055,.170)*(.25+1.15*dot(k2,vec3(.3,.5,.2))),k2,a);c=mix(c,k2,smoothstep(.35,.65,rv.a));}gl_FragColor=vec4(c,1.);}'}));
  m.rotation.x=-Math.PI/2; m.renderOrder=50; sc.scene.add(m); sc.mer=m;
}
/* deux fumigènes fument derrière les colonnes, un bleu et un blanc ; la ligne de touche reste au pied des panneaux */
function n3PasStade(sc,dt,T){
  var C=sc.cam.position; sc.uMer.zl.value=C.z-Math.max(1,C.y)/Math.tan(.0463); if(sc.bateau) sc.bateau.visible=false; if(sc.gabians) sc.gabians.forEach(function(g){ g.visible=false; });
  if(sc.lent||sc.qual<1||!sc.montre) return; sc.fumeS=(sc.fumeS||0)-dt; if(sc.fumeS>0) return; sc.fumeS=sc.qual>1?.15:.26; sc.fumeN=1-(sc.fumeN||0); var d=sc.debout, x=(sc.fumeN?1:-1)*(d?3.9:9.4), z=d?-9:-8.5, b=sc.fumeN, l=.25+.75*sc.uCiel.a.value, k=b?[.16*l,.50*l,.98*l]:[.86*l,.92*l,1.02*l];
  tb3Fume(sc,{x:x+tb3Alea(-.12,.12),y:.15,z:z,vx:(b?-.22:.26)+tb3Alea(-.12,.12),vy:tb3Alea(1.5,2.1),vz:tb3Alea(-.1,.1),s0:.35,s1:tb3Alea(3.2,4.6),vie:tb3Alea(4.2,5.6),a:.40,c0:k,c1:[k[0]*.62,k[1]*.68,k[2]*.8],add:0});
}
/* ---------- le choix, dans Réglages > Ambiance ---------- */
var DECORS=[{cle:'mer',nom:'La mer'},{cle:'stade',nom:'Le stade'}];
function reglagesDecorHTML(){
  if(T3.etat==='non'||N3.etat==='non'||!mn3Voulu()||!n3Voulu()) return ''; var t=n3Decor();
  return '<div style="margin:16px 0 8px"><b>Décor du menu et du mode table</b><br><span style="font-size:12.5px;color:var(--dim2)">Sur la mer, ou dans un stade un soir de match. Quand un joueur perd, l’animation suit le décor.</span></div>'
    +'<div class="ac-l">'+DECORS.map(function(x){ return '<button class="ac'+(x.cle===t?' on':'')+'" data-decor-choix="'+x.cle+'" aria-pressed="'+(x.cle===t)+'"><img src="accueil/choix-'+x.cle+'.webp" alt="" loading="lazy"><b>'+x.nom+'</b></button>'; }).join('')+'</div>'
    +'<button class="btn" data-menu3d-ouvrir="1" style="width:100%;margin-top:10px">Voir le menu</button>';
}
document.addEventListener('click',function(e){
  var c=e.target.closest&&e.target.closest('[data-decor-choix]'); if(!c) return; var k=c.getAttribute('data-decor-choix'); if(k===n3Decor()) return; $$('[data-decor-choix]').forEach(function(b){ var on=b===c; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); });
  retour('clic'); n3DecorMettre(k); toast('Décor : '+c.querySelector('b').textContent.toLowerCase());
});
