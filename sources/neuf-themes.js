/* ============================================================
   LES DÉCORS (idées de Wass)
   La mer ; le stade ; le Panier, une place du vieux quartier où l'on joue à la
   pétanque en fin d'après-midi ; Marseille la nuit, le Vieux-Port après la
   pluie. Un décor change l'accueil à colonnes et le mode table : le fond, le
   sol, la lumière, ce qui vit autour, le tirage en lumière, et la façon de
   perdre ou de gagner. Images : refonte3d/stade.py, panier.py et nuit.py.
   dk : quel ciel ; st : lampes blanches du plateau ; sol, sf : ce que le laiton
   reflète par en dessous ; cle : force du soleil ; coq : contre-jour des plumes
   ============================================================ */
var N3_DEC={
  mer:{nom:'La mer',dk:0,st:0,sol:[.004,.010,.040],sf:.8,cle:1,coq:1},
  stade:{nom:'Le stade',dk:1,st:1,sol:[.030,.115,.022],sf:.25,cle:1,coq:.30},
  panier:{nom:'Le Panier',dk:2,st:.05,sol:[.33,.205,.095],sf:.12,cle:1.16,coq:.42},
  nuit:{nom:'Marseille la nuit',dk:3,st:.75,sol:[.020,.016,.040],sf:.55,cle:.94,coq:.12}
}, N3_PANO={tel:[-21,21,0,20],pc:[-48,48,0,20]};
function n3Decor(){ var k=null; try{ k=localStorage.getItem('coq:decor'); }catch(e){} return k&&N3_DEC[k]?k:'mer'; }
function n3DecorLa(k){ return k==='mer'||!!(N3.decOk&&N3.decOk[k]); }
/* les images d'un décor ne se chargent que s'il est choisi */
function n3ChargerDecor(k){
  if(k==='mer'||!N3_DEC[k]) return Promise.resolve(true); var P=N3.decP||(N3.decP={}), O=N3.decOk||(N3.decOk={});
  return P[k]||(P[k]=Promise.all(['tel','pc','tel-rive','pc-rive'].map(function(n){ return n3Image(k+'-'+n+'.webp'); })).then(function(){ return O[k]=true; },function(){ P[k]=null; return false; }));
}
/* le décor à montrer tout de suite dans l'accueil, et dans le mode table */
function n3DecorMenu(){ var k=n3Decor(); return n3Pret()&&n3DecorLa(k)?k:'mer'; }
function n3DecorTable(){ var k=N3.decTable||'mer'; return N3_DEC[k]&&n3DecorLa(k)?k:'mer'; }
function n3DecorMettre(k){
  if(!N3_DEC[k]) k='mer'; try{ localStorage.setItem('coq:decor',k); }catch(e){}
  function refaire(){ try{ mn3Liberer(); mn3Preparer(); }catch(e){} try{ if(modeTable) dessinerTable(); }catch(e){} }
  if(!n3DecorLa(k)) n3ChargerDecor(k).then(function(ok){ if(n3Decor()!==k) return; if(ok) refaire(); else toast('Ce décor n’a pas pu se charger. Vérifie ta connexion, puis choisis-le encore.'); }); else refaire();
}
function n3PoserSol(sc){ if(sc.decorK==='panier') n3PoserTerre(sc); else if(sc.decorK==='nuit') n3PoserQuai(sc); else n3PoserPelouse(sc); }
function n3DecorLumieres(sc){
  var D=N3_DEC[sc.decorK]; sc.cleK=D.cle; if(sc.stade){ n3StadeLumieres(sc); return; }
  var L={panier:['#FFE0B0',[['#FFB05A',3.9],['#FFC98C',3.5],['#D6E4FF',1.2]],'#FFDCA6'],nuit:['#EEE8FF',[['#FF4FA8',4.6],['#35C6FF',4.8],['#FFC891',1.0]],'#8E7DFF']}[sc.decorK]; if(!L) return;
  sc.cle.color.set(L[0]); L[1].forEach(function(l,i){ var d=sc.rives[i]; d.color.set(l[0]); d.intensity=d.userData.i=l[1]; }); sc.contre.color.set(L[2]);
}
function n3PasDecor(sc,dt,T){ if(sc.decorK==='panier') n3PasPanier(sc,dt,T); else if(sc.decorK==='nuit') n3PasNuit(sc,dt,T); else n3PasStade(sc,dt,T); }
/* ce qui saute du sol quand quelque chose tombe : de l'herbe, de la poussière, ou l'eau d'une flaque */
function n3MotteC(sc){ var v=Math.random(); if(sc.decorK==='panier') return new THREE.Color(.62+.25*v,.42+.18*v,.22+.10*v); if(sc.decorK==='nuit') return new THREE.Color(.45+.4*v,.55+.4*v,.85+.5*v); return new THREE.Color(.03+.05*v,.20+.22*v,.03); }

/* ---------- le sable de la place : grains, cailloux, taches ; une image qui se répète sans couture ---------- */
function n3Gravier(){
  if(N3.tex.gravier) return N3.tex.gravier; var S=512, c=document.createElement('canvas'), x, I, D, i, j, g=91, al=function(){ g=(g*16807+11)%2147483647; return g/2147483647; }; c.width=c.height=S; x=c.getContext('2d'); I=x.createImageData(S,S); D=I.data;
  function grille(n){ var t=new Float32Array(n*n), k; for(k=0;k<n*n;k++) t[k]=al(); return function(u,v){ var X=u*n, Y=v*n, a=Math.floor(X), b=Math.floor(Y), f=X-a, h=Y-b; f=f*f*(3-2*f); h=h*h*(3-2*h); a%=n; b%=n; var a2=(a+1)%n, b2=(b+1)%n; return (t[b*n+a]*(1-f)+t[b*n+a2]*f)*(1-h)+(t[b2*n+a]*(1-f)+t[b2*n+a2]*f)*h; }; }
  var g1=grille(5), g2=grille(11), g3=grille(23), g4=grille(90), g5=grille(200); for(j=0;j<S;j++) for(i=0;i<S;i++){ var u=i/S, v=j/S, k=(j*S+i)*4; D[k]=255*Math.min(1,Math.max(0,.10+.34*g4(u,v)+.34*g5(u,v)+.24*al())); D[k+1]=255*(.46*g1(u,v)+.32*g2(u,v)+.22*g3(u,v)); D[k+2]=0; D[k+3]=255; } x.putImageData(I,0,0);
  x.globalCompositeOperation='lighter'; for(i=0;i<230;i++){ var X=al()*S, Y=al()*S, r=1.2+al()*al()*5.5, a=al()*3.14, b=.62+al()*.38; [0,X<9?S:X>S-9?-S:null].forEach(function(ox){ if(ox===null) return; [0,Y<9?S:Y>S-9?-S:null].forEach(function(oy){ if(oy===null) return; var q=x.createRadialGradient(X+ox-r*.3,Y+oy-r*.3,0,X+ox,Y+oy,r); q.addColorStop(0,'rgb(0,0,255)'); q.addColorStop(1,'rgb(0,0,130)'); x.fillStyle=q; x.beginPath(); x.ellipse(X+ox,Y+oy,r,r*b,a,0,7); x.fill(); }); }); }
  var t=N3.tex.gravier=new THREE.CanvasTexture(c); t.colorSpace=THREE.NoColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.generateMipmaps=true; t.minFilter=THREE.LinearMipmapLinearFilter; t.anisotropy=8; return t;
}
function n3SolBase(sc,reflet){ var imp=[], pil=[], i, C=sc.uCiel; for(i=0;i<8;i++){ imp.push(new THREE.Vector4(0,0,-99,0)); pil.push(new THREE.Vector4(0,0,0,0)); } sc.imp=imp; sc.impN=0; sc.pil=pil; sc.sansReflet=!reflet; var u=sc.uMer={tH:{value:n3Gravier()},imp:{value:imp},pil:{value:pil},quai:{value:new THREE.Vector4(0,0,0,0)},tR:{value:null},res:{value:new THREE.Vector2(1,1)},t:{value:0},on:{value:0},re:{value:0},vh:{value:0},hc:{value:1},fo:{value:sc.lieu==='menu'?new THREE.Vector4(-.1,1.3,3.3,1.30):new THREE.Vector4(0,2.5,4.4,1.55)},bo:{value:[0,1,2,3,4,5].map(function(){ return new THREE.Vector4(0,0,0,0); })},om:{value:[new THREE.Vector4(0,0,0,0),new THREE.Vector4(0,0,0,0)]}}; Object.keys(C).forEach(function(k){ if(!u[k]) u[k]=C[k]; }); return u; }
function n3SolMettre(sc,u,f){ var m=new THREE.Mesh(new THREE.PlaneGeometry(5200,5200),new THREE.ShaderMaterial({uniforms:u,vertexShader:'varying vec3 vP;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:f})); m.rotation.x=-Math.PI/2; m.renderOrder=50; sc.scene.add(m); sc.mer=m; }
var N3_SOL_RIVE='vec2 qr=vec2((atan(-V.x,V.z)-zFond.x)*zFond.z,1.+asin(-V.y)/.0698);if(qr.y>0.&&qr.x>0.&&qr.x<1.){vec4 rv=texture2D(tRive,vec2(qr.x,min(qr.y,.995)));c=mix(c,rv.rgb*rv.rgb*2.4,smoothstep(.35,.65,rv.a)*smoothstep(0.,.02,qr.x)*smoothstep(1.,.98,qr.x));}gl_FragColor=vec4(c,1.);}';
/* ---------- la place : sable tiède, sillons de boules, l'ombre des colonnes et celle des platanes ---------- */
function n3PoserTerre(sc){
  n3SolMettre(sc,n3SolBase(sc,false),'precision highp float;uniform sampler2D tH,tRive;uniform vec4 zFond,pil[8],fo,bo[6],om[2];uniform float t,a;varying vec3 vP;'
    +'float li(float d,float w){float f=fwidth(d)*.75+.0005;return clamp((w-abs(d))/f+.5,0.,1.)*min(1.,w*2./f);}vec2 ro(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x+s*p.y,-s*p.x+c*p.y);}float me(float w,float d){return smoothstep(w,-w,d);}'
    /* le soleil passe entre les feuilles, qui bougent un peu */
    +'float fe(vec2 p){vec2 b=vec2(sin(t*.42+p.y*.35),cos(t*.33+p.x*.3))*.016;vec2 q=ro(p,.55)*vec2(1.,.72);float n=texture2D(tH,q*.047+b*.5).g*.46+texture2D(tH,q*.109+.37+b).g*.54;return smoothstep(.435,.500,n);}'
    +'void main(){vec2 p=vP.xz,o=vec2(.510,-.860);vec3 V=cameraPosition-vP;float di=length(V);V/=di;vec3 h1=texture2D(tH,p*.23).rgb,h2=texture2D(tH,vec2(.6*p.x-.8*p.y,.8*p.x+.6*p.y)*.061).rgb,h3=texture2D(tH,p*.87+.3).rgb;float n=h1.r*.45+h3.r*.55,fa=smoothstep(52.,10.,di);'
    /* chaque grain a son côté au soleil et son côté à l'ombre */
    +'float em=(h1.r-texture2D(tH,p*.23+o*.0026).r)*1.5+(h3.r-texture2D(tH,p*.87+.3+o*.0034).r)*.9;'
    +'vec3 c=mix(vec3(.285,.160,.072),vec3(.640,.425,.225),clamp((n-.5)*1.9*fa+.5,0.,1.)*.70+h2.g*.36);c*=.74+.52*h2.g;c*=1.+clamp(em,-.55,.75)*fa*.85;'
    +'float ca=smoothstep(.38,.62,h1.b)*fa,cs=smoothstep(.40,.60,texture2D(tH,p*.23-o*.0042).b)*fa;c*=1.-.60*cs*(1.-ca);c=mix(c,mix(vec3(.46,.36,.26),vec3(.92,.82,.68),fract(h1.b*7.3+h2.r))*(.35+.80*h1.b),ca*.9);'
    /* les boules ont laissé des sillons, et le rond où l'on se place pour tirer */
    +'float L=0.,Q=0.,so=1.;vec4 s[4];s[0]=vec4(-2.6,4.6,1.25,.030);s[1]=vec4(3.0,5.2,2.02,-.026);s[2]=vec4(-6.4,1.5,.72,.018);s[3]=vec4(6.8,.6,2.62,.022);for(int i=0;i<4;i++){vec2 q=ro(p-s[i].xy,-s[i].z);float e=q.y-s[i].w*q.x*q.x,m=smoothstep(0.,.8,q.x)*smoothstep(9.,5.,q.x);L=max(L,li(e,.055)*m);Q=max(Q,max(li(e-.095,.028),li(e+.095,.028))*m);}'
    +'float r=length(p-vec2(-2.9,4.9));L=max(L,li(r-.62,.034));Q=max(Q,li(r-.69,.024));'
    +'for(int i=0;i<6;i++){float R=bo[i].z;if(R<=0.)continue;vec2 e=p-bo[i].xy,q=ro(e,bo[i].w);float g=q.y-.035*q.x*q.x,m=step(0.,q.x)*smoothstep(R*22.,R*8.,q.x);L=max(L,li(g,R*.42)*m);Q=max(Q,max(li(g-R*.72,R*.18),li(g+R*.72,R*.18))*m);'
      +'vec2 z=vec2(dot(e,o)-R*1.27,e.x*o.y-e.y*o.x);so*=1.-.80*me(.16,length(z/vec2(1.62,1.))/R-1.);so*=1.-.55*exp(-max(length(e)-R*.35,0.)/R*2.2);}'
    +'for(int i=0;i<2;i++)if(om[i].w>0.)so*=1.-om[i].w*smoothstep(1.,.25,length(p-om[i].xy)/om[i].z);c*=1.-.34*L;c*=1.+.26*Q;'
    /* l'ombre de chaque colonne, avec sa boîte et sa jauge : le soleil est bas, derrière nous à gauche */
    +'for(int i=0;i<8;i++){if(pil[i].z<=0.)continue;vec2 e=p-pil[i].xy;float R=pil[i].z,d=length(e)-R,s2=dot(e,o),l=abs(e.x*o.y-e.y*o.x),y=s2/1.27-pil[i].w,w=.05+.034*clamp(s2,0.,14.);so*=1.-.55*exp(-max(d,0.)*2.4);if(s2<-1.||l>3.)continue;'
      +'float k=me(w,l-R*.92)*me(w,y-fo.x)*smoothstep(-.5,.0,s2);k=max(k,me(w,l-fo.w)*me(w,fo.x-y)*me(w,y-fo.y));k=max(k,me(w,l-.76)*me(w,fo.y-y)*me(w,y-fo.z)*.62);k=max(k,me(w,l-.92)*me(w,fo.z-.22-y)*me(w,y-fo.z)*.95);so*=1.-k*.74*smoothstep(26.,14.,s2);}'
    +'float m=clamp(.34+smoothstep(2.6,7.5,abs(p.x+.4*sin(p.y*.5)))*.66+smoothstep(-3.,-11.,p.y)*.5,0.,1.),om=mix(1.,fe(p)*.90+.10,m*.86);so=min(so,mix(1.,.40+.60*so,step(.999,om)))*1.;float lu=so*(.24+.76*om);c*=mix(vec3(.36,.39,.60),vec3(1.46,1.23,.97),lu);'
    +'c=mix(c,vec3(.74,.52,.32),smoothstep(22.,110.,di)*.38);c*=mix(vec3(.20,.21,.40),vec3(1.),a);'+N3_SOL_RIVE.replace('c=mix(c,rv.rgb*rv.rgb*2.4,','vec3 k2=rv.rgb*rv.rgb*2.4;k2=mix(vec3(.030,.055,.170)*(.25+1.15*dot(k2,vec3(.3,.5,.2))),k2,a);c=mix(c,k2,'));
}
/* un point de l'écran, posé sur le sol, vu du point de vue normal de la scène */
function n3AuSol(sc,X,Y){
  var B=sc.base, f=(sc.h/2)/Math.tan(sc.cam.fov*Math.PI/360), u=(X-sc.w/2+(B.ox||0))/f, v=(sc.h/2-Y-(B.oy||0))/f, c=Math.cos(B.pit), s=Math.sin(B.pit), y=v*c-s, z=-v*s-c, H=B.y+B.d*s; if(y>-.02) return null; var k=-H/y; return {x:B.x+u*k,z:B.z+B.d*c+z*k,k:k/f};
}
/* ---------- le jeu de boules : six boules d'acier striées et le cochonnet, posés là où le sol est libre ---------- */
function n3GeoBoule(seg){
  var cle='boule2'+(seg||30); if(N3.geo[cle]) return N3.geo[cle]; var P=[], n=46, i, S=[.62,.70,1.24,1.32,1.40,2.02,2.10]; for(i=0;i<=n;i++){ var a=i/n*Math.PI, r=1; S.forEach(function(q){ r-=.030*Math.exp(-Math.pow((a-q)/.022,2)); }); P.push(new THREE.Vector2(Math.max(0,Math.sin(a)*r),-Math.cos(a)*r)); } S.forEach(function(q){ [-.05,0,.05].forEach(function(e){ var a=q+e, r=e?1:.965; P.push(new THREE.Vector2(Math.sin(a)*r,-Math.cos(a)*r)); }); }); P.sort(function(a,b){ return Math.atan2(a.x,-a.y)-Math.atan2(b.x,-b.y); });
  var g=N3.geo[cle]=new THREE.LatheGeometry(P,seg||30); g.computeVertexNormals(); return g;
}
var N3_BOULES={ /* où, en parts d'écran : menu debout, menu couché, table debout, table couchée ; la première est le cochonnet */
  md:[[.150,.823],[.085,.812],[.205,.832],[.120,.841],[.905,.826],[.850,.838]], mc:[[.335,.800],[.300,.775],[.365,.830],[.290,.845],[.680,.812],[.725,.845]],
  td:[[.080,.742],[.045,.722],[.115,.760],[.055,.768],[.945,.735],[.925,.765]], tc:[[.505,.885],[.470,.862],[.545,.905],[.455,.925],[.585,.880],[.180,.735]]
};
function n3PasBoules(sc){
  var B=sc.base, L=sc.boulesP, U=sc.uMer.bo&&sc.uMer.bo.value, i, m, q; if(!B||!sc.w||!U) return;
  if(!L){ var A=new THREE.MeshStandardMaterial({color:'#AEB6C2',metalness:1,roughness:.26}), C=new THREE.MeshStandardMaterial({color:'#E8892B',metalness:0,roughness:.42}); L=sc.boulesP=[0,1,2,3,4,5].map(function(i){ var o=new THREE.Mesh(i?n3GeoBoule():new THREE.SphereGeometry(1,22,16),i?A:C); o.castShadow=false; sc.scene.add(o); return o; }); }
  if(sc.boulesOff||sc.boulesB===B&&sc.boulesH===sc.h) return; sc.boulesB=B; sc.boulesH=sc.h; var l=N3_BOULES[(sc.lieu==='menu'?'m':'t')+(sc.w<sc.h*.85?'d':'c')], K=Math.min(sc.w,sc.h);
  for(i=0;i<6;i++){ m=L[i]; q=n3AuSol(sc,l[i][0]*sc.w,l[i][1]*sc.h); if(!q||q.z<-20){ m.visible=false; U[i].z=0; continue; } var r=i?Math.max(.15,Math.min(.23,q.k*K*.0185)):.085; m.visible=true; m.scale.setScalar(r); m.position.set(q.x,r*.93,q.z); m.rotation.set(1.1+i*1.7,i*2.3,.6*i); U[i].set(q.x,q.z,r,-1.57+(q.x-B.x)*.05+((i*37)%7-3)*.14); if(!i) U[i].w=99; }
}
/* des feuilles de platane qui tombent, des gabians au-dessus des toits */
function n3PasPanier(sc,dt,T){
  n3PasBoules(sc); if(sc.bateau) sc.bateau.visible=false; var F=sc.feuilles, i, o, m, q=sc.q, e=sc.e, p=sc.v3; if(sc.lent||sc.qual<1){ if(F) F.visible=false; return; }
  if(!F){ var g=new THREE.BufferGeometry(), n=5, V=[0,0,0], A=[], k; for(k=0;k<10;k++){ var a=k/10*6.2832-1.5708, r=k===0?.06:k%2?.55:1; V.push(Math.cos(a)*r*.13,Math.sin(a)*r*.13,Math.abs(Math.cos(a))*.02); A.push(0,k+1,(k+1)%10+1); } g.setAttribute('position',new THREE.Float32BufferAttribute(V,3)); g.setIndex(A); g.computeVertexNormals();
    F=sc.feuilles=new THREE.InstancedMesh(g,new THREE.MeshLambertMaterial({side:THREE.DoubleSide,color:'#ffffff'}),16); F.frustumCulled=false; sc.scene.add(F); F.L=[]; for(i=0;i<16;i++){ F.L.push({t:Math.random()*14}); F.setColorAt(i,new THREE.Color(['#C89A2E','#8FA83A','#B8742A','#6E8E34'][i%4])); } }
  F.visible=true; var C=sc.cam.position, d=sc.debout; for(i=0;i<16;i++){ o=F.L[i]; o.t+=dt; if(sc.vent>0){ o.x+=dt*15*sc.vent*o.v; o.y+=dt*(o.y<.5?3:.6)*sc.vent; o.sol=0; if(o.x>(d?5:13)){ o.x=-(d?5:13); o.x0=o.x; o.y=tb3Alea(.2,7); } } if(o.x===undefined||o.y<-.3){ o.x=tb3Alea(-1,1)*(d?4.2:11); o.z=tb3Alea(-9,C.z*.35); o.y=o.x0===undefined?tb3Alea(0,8):8.5; o.x0=o.x; o.v=tb3Alea(.55,.95); o.k=tb3Alea(0,6.28); } o.y-=o.v*dt*(1+.5*Math.sin(o.t*1.7+o.k)); if(o.y<.03){ o.sol=(o.sol||0)+dt; o.y=.03; if(o.sol>5){ o.sol=0; o.y=-1; } } else o.sol=0;
    var s=o.sol?Math.max(.001,Math.min(1,(5-o.sol)*1.4)):1; p.set(o.x+Math.sin(o.t*.9+o.k)*.8+o.t*0,Math.max(.03,o.y),o.z+Math.cos(o.t*.7+o.k)*.5); if(o.sol) e.set(-1.5708,0,o.k); else e.set(Math.sin(o.t*2.1+o.k)*1.1-.7,o.t*1.1+o.k,Math.cos(o.t*1.7)*.9); sc.m4.compose(p,q.setFromEuler(e),sc.un.set(s,s,s)); F.setMatrixAt(i,sc.m4); } sc.un.set(1,1,1); F.instanceMatrix.needsUpdate=true;
}
/* ---------- le quai mouillé : goudron, flaques, et toutes les lumières du port dedans ---------- */
function n3PoserQuai(sc){
  n3SolMettre(sc,n3SolBase(sc,true),'precision highp float;uniform sampler2D tH,tR,tRive;uniform vec2 res;uniform vec4 pil[8],imp[8],om[2];uniform float t,hc,re,on;varying vec3 vP;'+N3_CIEL
    +'float li(float d,float w){float f=fwidth(d)*.75+.0005;return clamp((w-abs(d))/f+.5,0.,1.)*min(1.,w*2./f);}'
    +'void main(){vec2 p=vP.xz;vec3 V=cameraPosition-vP;float di=length(V);V/=di;vec3 h1=texture2D(tH,p*.31).rgb,h2=texture2D(tH,vec2(.6*p.x-.8*p.y,.8*p.x+.6*p.y)*.043+.11).rgb,h3=texture2D(tH,p*.093+.4).rgb;float fa=smoothstep(60.,8.,di),g=h1.r;'
    +'float fl=smoothstep(.475,.545,h2.g*.70+h3.g*.30),bo=smoothstep(.44,.475,h2.g*.70+h3.g*.30)*(1.-fl);'
    +'vec2 s=(vec2(texture2D(tH,p*.31+vec2(.004,0.)).r,texture2D(tH,p*.31+vec2(0.,.004)).r)-g)*mix(.34,.0,fl)*fa;s+=vec2(sin(p.x*3.1+t*.9+sin(p.y*2.3)),cos(p.y*2.7-t*.8+sin(p.x*1.9)))*.0035*fl;float ond=0.;'
    +'if(on>.5)for(int i=0;i<8;i++){vec2 e=p-imp[i].xy;float d=length(e),ag=t-imp[i].z;if(ag<0.||ag>5.)continue;float w=sin(d*9.-ag*12.)*exp(-d*.7)*exp(-ag*1.3)*(1.-smoothstep(ag*2.2,ag*2.2+.5,d))*imp[i].w;s+=e/(d+.001)*w*.10*(.35+.65*fl);ond+=abs(w);}'
    +'vec3 N=normalize(vec3(-s.x,1.,-s.y));float nv=max(dot(N,V),0.);vec3 b=vec3(.0165,.0170,.0250)*(.45+1.5*g)*(1.-.35*bo);'
    /* les bandes du passage, usées */
    +'float zb=step(abs(p.x),30.)*smoothstep(.02,-.02,abs(p.y+9.6)-1.25)*smoothstep(.02,-.02,abs(fract(p.x/1.55)-.5)-.27);b=mix(b,vec3(.20,.20,.22)*(.35+.9*g),zb*smoothstep(.30,.62,g+h2.r*.3)*.8);b=mix(b,vec3(.24,.16,.03)*(.5+.8*g),li(p.y+15.,.10)*.8);'
    /* le port dans l'eau : étiré vers nous, comme sur une rue mouillée */
    +'vec3 r=vec3(0.);float ru=mix(.105,.012,fl);for(int k=0;k<5;k++){float q=(float(k)-2.)*ru;vec3 R=reflect(-V,normalize(vec3(-s.x*1.4,1.,-s.y-q)));R.y=abs(R.y)+.004;r+=n3Ciel(normalize(R),mix(2.6,.6,fl))*(k==2?.32:k==1||k==3?.22:.12);}'
    +'if(re>.5){vec2 uv=gl_FragCoord.xy/res;vec4 o=vec4(0.);for(int k=0;k<4;k++){float q=(float(k)-1.5)*mix(.030,.004,fl);o+=textureLod(tR,clamp(uv+vec2(s.x*.22,s.y*.35+q)*hc*clamp(16./di,.25,1.4),.002,.998),0.);}o*=.25;r=r*(1.-o.a)+o.rgb;}'
    +'float F=.05+.95*pow(1.-nv,4.2);F=mix(F*.62+.03,min(F*1.25+.07,.92),fl);vec3 c=mix(b,r*1.12,F);c+=r*b*1.6;'
    +'float so=1.;for(int i=0;i<8;i++){if(pil[i].z<=0.)continue;vec2 e=p-pil[i].xy;float d=length(e)-pil[i].z;so*=1.-.55*exp(-max(d,0.)*2.2);c+=(vec3(1.,.20,.52)*exp(-length(e-vec2(-1.3,-.3))*1.1)+vec3(.10,.62,1.)*exp(-length(e-vec2(1.3,-.3))*1.1))*.030*(.6+.8*g);}for(int i=0;i<2;i++)if(om[i].w>0.)so*=1.-om[i].w*smoothstep(1.,.25,length(p-om[i].xy)/om[i].z);c*=so;c+=vec3(.5,.6,.9)*ond*.05;c=mix(c,vec3(.030,.022,.052),smoothstep(30.,120.,di)*.35);'+N3_SOL_RIVE.replace('c=mix(c,rv.rgb*rv.rgb*2.4,','vec3 k2=rv.rgb*rv.rgb;k2*=mix(1.,min(1.,.015/(dot(k2,vec3(.4,.4,.3))+.0001)+.04),min(1.,cou.x*1.3));c=mix(c,k2*2.4,'));
}
/* la vapeur d'une bouche d'égout, rose d'un côté, bleue de l'autre */
function n3PasNuit(sc,dt,T){
  if(sc.bateau) sc.bateau.visible=false; if(sc.gabians) sc.gabians.forEach(function(g){ g.visible=false; }); if(sc.lent||sc.qual<1||sc.montre===false&&sc.menu) return; sc.fumeS=(sc.fumeS||0)-dt; if(sc.fumeS>0) return; sc.fumeS=sc.qual>1?.22:.38; sc.fumeN=1-(sc.fumeN||0); var d=sc.debout, b=sc.fumeN, x=(b?1:-1)*(d?3.7:9.), z=d?-8.5:-8., k=b?[.10,.42,.72]:[.72,.18,.46];
  tb3Fume(sc,{x:x+tb3Alea(-.2,.2),y:.08,z:z,vx:(b?-.16:.18)+tb3Alea(-.1,.1),vy:tb3Alea(1.,1.5),vz:tb3Alea(-.08,.08),s0:.35,s1:tb3Alea(2.6,3.8),vie:tb3Alea(3.6,4.8),a:.20,c0:k,c1:[k[0]*.5,k[1]*.5,k[2]*.7],add:0});
}
