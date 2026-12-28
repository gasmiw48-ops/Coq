/* ============================================================
   CE QUI ARRIVE AU JOUEUR QUI PERD (idées de Wass, 27 décembre)
   Au stade : l'arbitre arrive en courant et lui colle un carton rouge, ou un
   ballon explose son score. À la mer : un requin croque sa jauge, ou un tsunami
   l'emporte. Ensuite sa colonne devient grise, et le reste.
   Les formes sont dans 3d/perdu.bin (refonte3d/perdu.py). Si elles ne sont pas
   là, la jauge explose comme avant : rien ne casse.
   Le choix ne dépend que de la partie : l'écran copié sur le PC montre la même chose.
   ============================================================ */
var N3_TOUS={tsunami:1,foudre:1};   /* celles qui prennent tous les perdants d'un coup */
var N3_PERDRE={arbitre:{d:4.7,e:4.5},ballon:{d:3.1,e:1.25},requin:{d:4.7,e:4.6},tsunami:{d:4.9,e:4.9}};
function n3PerduPret(){ return !!(N3.f&&N3.f.requin&&N3.f.ballon&&N3.f.arb_tenue&&N3.f.carton&&N3.f.algues); }
function n3ChargerPerdu(){ return N3.perdu||(N3.perdu=n3Paquet('perdu.bin').then(function(){ return true; },function(){ N3.perdu=null; return false; })); }
/* la table est ouverte : on va chercher les formes tranquillement, puis on prépare les programmes de la carte graphique */
function n3PerduVenir(sc){
  if(sc.perduOk||sc.lent) return; if(!n3PerduPret()){ n3ChargerPerdu().then(function(ok){ if(ok&&!sc.fini) setTimeout(function(){ n3PerduVenir(sc); },400); }); return; }
  sc.perduOk=true; try{ n3PerduAtelier(sc); if(sc.toile.hote===sc&&sc.post){ n3Compile(sc); } }catch(e){ sc.perduOk=false; if(window.console) console.info('fins de partie 3D',e&&e.message||e); return; }
  Object.keys(sc.cols).forEach(function(k){ var c=sc.cols[k]; if(c.mort&&!c.trace&&!c.vif) n3PerduTrace(sc,c); }); n3FinsVenir(sc);
}
function n3PerduAtelier(sc){
  var A=sc.atelier={}; if(sc.stade){ A.arbitre=n3Arbitre(sc); A.ballons=[]; for(var i=0;i<3;i++){ var b=new THREE.Mesh(n3Geo('ballon'),A.matB||(A.matB=n3Matiere({}))); b.visible=false; b.castShadow=true; b.frustumCulled=false; b.scale.setScalar(.54); sc.monde.add(b); A.ballons.push(b); } }
  else if(!sc.terre){ A.requin=n3Requin(sc); A.vague=n3Vague(sc); }
  A.matC=n3Matiere({});
}
/* laquelle ? les deux du décor, à tour de rôle ; plusieurs perdants d'un coup : la vague les prend tous, ou une volée de ballons */
function n3PerduChoix(sc,data,n){
  if(!sc.neuf||!sc.perduOk||sc.lent||!n) return null; var h=0, id=String(data.id||''), i, deja=data.js.filter(function(j){ return j.h; }).length-n; for(i=0;i<id.length;i++) h=(h*31+id.charCodeAt(i))%9973;
  if(sc.perduVeut) return sc.perduVeut; if(sc.finsOk){ if(n>1){ var pl=N3_PLUS[n3DecorDe(sc)]; return pl[(h+deja)%pl.length]; } var l=n3FinsOrdre(sc,h), haut=sc.rangs>1&&data.js.some(function(j){ var c=sc.cols[j.id]; return j.h&&c&&!c.mort&&c.G.position.y>2; }); if(haut) l=l.filter(function(k){ return !N3_BAS[k]; }); return l[deja%l.length]; } if(sc.terre&&!sc.stade) return null; if(n>1) return sc.stade?'ballon':'tsunami'; return (sc.stade?['arbitre','ballon']:['requin','tsunami'])[(h+deja)%2];
}
/* un joueur vient de tomber : il attend son tour */
function n3PerduFile(sc,c){ c.vif=true; c.crise=.0001; (sc.perduF=sc.perduF||[]).push(c); sc.perduT0=sc.temps; tb3Face(c); tb3Son('crise2'); sc.actif=Math.max(sc.actif,sc.temps+14); }
function n3PerduStop(sc,c){ if(sc.perduF) sc.perduF=sc.perduF.filter(function(x){ return x!==c; }); (sc.perdus||[]).slice().forEach(function(o){ o.l=o.l.filter(function(x){ return x!==c; }); if(!o.l.length){ n3PerduFinir(sc,o); } }); c.vif=false; n3PerduEffacer(c); }
function n3PerduEffacer(c){ if(c.trace){ if(c.trace.parent) c.trace.parent.remove(c.trace); c.trace=null; } c.chiffres.visible=true; }
function n3PerduFinir(sc,o){ sc.perdus=sc.perdus.filter(function(x){ return x!==o; }); try{ o.fin&&o.fin(); }catch(e){} }
function n3PasPerdu(sc,dt,T){
  var F=sc.perduF, K=sc.perduK; if(!sc.perdus) sc.perdus=[];
  if(F&&F.length&&T>=(sc.perduT||0)){
    if(!K) K=sc.stade?'ballon':'requin'; var P=N3_PERDRE[K], tous=!!N3_TOUS[K];
    if(!tous||F.length>=(sc.perduN||1)||T>sc.perduT0+3.2){ var l=tous?F.splice(0):[F.shift()], o={k:K,l:l,t:0,c:l[0]}; sc.perduT=T+P.e; sc.drame=l[0].id; sc.perdus.push(o); n3PerduActes[K](sc,o); }
  }
  sc.perdus.slice().forEach(function(o){ var a=o.t; o.t+=dt; try{ o.pas(o.t,dt,a); }catch(e){ if(window.console) console.warn('fin de partie 3D',e); o.l.forEach(function(c){ if(!c.mort) tb3Boum(sc,c); c.vif=false; }); o.t=99; } if(o.t>=(o.d||N3_PERDRE[o.k].d+(o.k==='ballon'?1.2:0))){ o.l.forEach(function(c){ c.vif=false; }); n3PerduFinir(sc,o); } });
}
/* une fois, quand l'aiguille passe l'instant x */
function n3Quand(a,t,x){ return a<x&&t>=x; }
function n3Entre(t,a,b){ return tb3Doux((t-a)/(b-a)); }
/* la colonne s'éteint pour de bon : cassée, ou vidée si la jauge reste debout */
function n3Eteindre(sc,c,debout){
  if(debout){ c.mort=true; c.crise=0; c.braise=0; c.debout=true; tb3Face(c); c.J.visible=true; c.reste.visible=false; } else { c.debout=false; tb3Casser(sc,c,false); }
  if(!sc.lent) sc.coqE.peur=Math.max(1,sc.coqE.peur||0);
}
/* ce qui reste de l'histoire sur la colonne : un carton collé, ou des algues */
function n3PerduTrace(sc,c,neuf){
  if(!n3PerduPret()||c.trace) return; var m, A=sc.atelier||{}; A.matC=A.matC||n3Matiere({});
  if(sc.terre){ if(!c.mort) return; n3Eteindre0(sc,c); m=sc.stade?new THREE.Mesh(n3Geo('carton'),A.matC):n3TraceMot(sc); m.position.set(.10,sc.hp*.50,TB3_R+.05); m.rotation.set(0,0,-.13); m.castShadow=!!sc.stade; m.scale.setScalar(Math.min(1.15,sc.hp*.80)); c.J.add(m); }
  else { m=new THREE.Mesh(n3Geo('algues'),A.matC); c.G.add(m); } c.trace=m; if(neuf) c.traceT=0;
}
function n3Eteindre0(sc,c){ c.debout=true; c.J.visible=true; c.reste.visible=false; c.coiffe.visible=true; if(c.coiffe.parent!==c.J){ sc.projectiles=sc.projectiles.filter(function(p){ return p.c!==c; }); c.J.add(c.coiffe); } c.coiffe.position.set(0,sc.hp,0); c.coiffe.rotation.set(0,0,0); }
/* le joueur touché devient gris : bois, laiton, chiffres, barrette */
function n3Griser(c,k){ [c.matP,c.matE,c.matS,c.matC].forEach(function(m){ m.userData.u.uGr.value=k; }); }

/* où regarde la caméra pendant l'histoire : décalage vers le joueur, hauteur, recul */
var N3_VUE={arbitre:[.10,-.45,.97],ballon:[.24,-.30,.90],requin:[.16,-.20,1.0],tsunami:[0,.35,1.12]};
function n3PerduVue(sc,o,B){ var r=N3_VUE[o.k], q=o.c.G.position, m=sc.rangs>1?.45:1; return {x:B.x+(q.x-B.x)*r[0]*m,y:B.y+r[1]*m,z:B.z,d:B.d*(1+(r[2]-1)*m),pit:B.pit+(N3_PIT[o.k]||0),yaw:0,ox:B.ox,oy:B.oy}; }

/* ---------- l'eau et l'herbe qui giclent ---------- */
function n3Goutte(sc,x,y,z,vx,vy,vz,s,c,g,vie){ if(sc.gouttes.length>=sc.nGouttes) sc.gouttes.shift(); sc.gouttes.push({p:new THREE.Vector3(x,y,z),v:new THREE.Vector3(vx,vy,vz),s:s,c:c,vie:vie||9,t:0,g:g||9.8}); }
function n3GerbeEau(sc,x,z,f,y){
  if(sc.lent) return; var A=sc.uCiel.a.value, c=new THREE.Color(.50+.42*A,.62+.32*A,.86+.16*A), n=Math.round([18,30,48,78][sc.qual]*Math.min(1.5,f)), i, a, k; y=y||0; if(y<.3) tb3Impact(sc,x,z,1.6*f);
  for(i=0;i<n;i++){ a=Math.random()*6.283; k=Math.random(); n3Goutte(sc,x+Math.cos(a)*(.2+.7*f*k),y+.05,z+Math.sin(a)*(.2+.7*f*k),Math.cos(a)*tb3Alea(.7,3.1)*f,tb3Alea(3.0,8.6)*Math.sqrt(f)*(1-.5*k),Math.sin(a)*tb3Alea(.7,3.1)*f,Math.random()<.2?tb3Alea(.05,.085):tb3Alea(.014,.045),c); }
  for(i=0;i<[3,5,8,11][sc.qual]*Math.min(1.5,f);i++){ a=Math.random()*6.283; tb3Fume(sc,{x:x+Math.cos(a)*.6*f,y:y+.2,z:z+Math.sin(a)*.5*f,vx:Math.cos(a)*tb3Alea(.4,1.7)*f,vy:tb3Alea(1.8,4.6)*Math.sqrt(f),vz:Math.sin(a)*tb3Alea(.3,1.2)*f,s0:.45*f,s1:tb3Alea(1.5,2.6)*f,vie:tb3Alea(.55,1.15),a:.62,c0:[.62+.42*A,.66+.32*A,.80+.22*A],c1:[.50+.40*A,.56+.32*A,.74+.24*A],add:0}); }
}
function n3Mottes(sc,x,z,f){ if(sc.lent) return; for(var i=0;i<[3,5,7,9][sc.qual]*f;i++){ n3Goutte(sc,x+tb3Alea(-.1,.1),.04,z+tb3Alea(-.1,.1),tb3Alea(-1.3,1.3)*f,tb3Alea(1.2,3.4),tb3Alea(-1,1)*f,tb3Alea(.014,.036),n3MotteC(sc),9.8); } }

/* ---------- un chemin : une ligne de points, et la place exacte à telle distance du départ ---------- */
function n3Chemin(l){ var L=[0], i; for(i=1;i<l.length;i++) L.push(L[i-1]+l[i].distanceTo(l[i-1])); return {p:l,l:L,n:L[L.length-1]}; }
function n3Sur(ch,d,p,f){ var L=ch.l, P=ch.p, n=P.length, a=0, b=n-1, m; d=Math.max(-20,d); if(d<=0){ f.subVectors(P[1],P[0]).normalize(); p.copy(P[0]).addScaledVector(f,d); return; } if(d>=ch.n){ f.subVectors(P[n-1],P[n-2]).normalize(); p.copy(P[n-1]).addScaledVector(f,d-ch.n); return; } while(b-a>1){ m=(a+b)>>1; if(L[m]<=d) a=m; else b=m; } var k=(d-L[a])/(L[b]-L[a]||1); p.lerpVectors(P[a],P[b],k); f.subVectors(P[Math.min(n-1,b+1)],P[Math.max(0,a-1)]).normalize(); }

/* ============================================================ LE REQUIN */
function n3Requin(sc){
  var d=N3.f.requin, P=d.piv, B=d.noms.map(function(n,i){ var b=new THREE.Bone(); b.position.set(P[i][0],P[i][1],P[i][2]); return b; }), g=new THREE.Group(), K=1.16; B[5].position.set(P[5][0]-P[0][0],P[5][1]-P[0][1],P[5][2]-P[0][2]); B[0].add(B[5]); for(var i=0;i<5;i++) g.add(B[i]);
  var m=new THREE.SkinnedMesh(n3Geo('requin'),n3Matiere({})); g.add(m); g.updateMatrixWorld(true); m.bind(new THREE.Skeleton(B)); m.frustumCulled=false; m.castShadow=true; g.os=B; g.x=P.slice(0,5).map(function(p){ return P[0][0]-p[0]; }); g.k=K; g.visible=false; sc.monde.add(g); return g;
}
/* chaque vertèbre se pose sur le chemin, à sa distance de la tête : le corps se courbe tout seul */
function n3RequinPose(sc,q,ch,d,T,nage,gueule){
  var V=q.V||(q.V={p:new THREE.Vector3(),f:new THREE.Vector3(),h:new THREE.Vector3(),b:new THREE.Vector3(),u:new THREE.Vector3(),m:new THREE.Matrix4(),e:new THREE.Vector3()}), k=q.k, i;
  for(i=0;i<5;i++){ n3Sur(ch,d-q.x[i]*k,V.p,V.f); V.h.set(V.f.x,0,V.f.z); if(V.h.lengthSq()<1e-5) V.h.set(1,0,0); V.h.normalize(); V.b.set(-V.h.z,0,V.h.x); /* à droite du requin */ V.u.crossVectors(V.b,V.f).normalize();
    var o=Math.sin(T*9-i*1.05)*nage*(.06+.10*i), an=Math.cos(T*9-i*1.05)*nage*(.05+.07*i); V.p.addScaledVector(V.b,o); V.f.addScaledVector(V.b,-an).normalize(); V.b.crossVectors(V.f,V.u).normalize(); V.m.makeBasis(V.f,V.u,V.b); var b=q.os[i]; b.quaternion.setFromRotationMatrix(V.m); b.position.copy(V.p); b.scale.setScalar(k); }
  /* au repos la gueule est ouverte de 30° : 0 la ferme, 1 l'ouvre en grand */
  q.os[5].rotation.set(0,0,.54-gueule*.86); q.os[0].rotateZ(gueule*.20-.04);
}
/* il mord : le verre éclate dans sa gueule, le jus gicle, le couvercle part avec lui */
function n3Croquer(sc,c,dx,dz){
  var g=c.G.position, y=g.y+TB3_S, hp=sc.hp, i, a, coul=new THREE.Color(n3Franc(c.j.c)); n3Eteindre(sc,c,false); c.coiffe.visible=false;
  for(i=0;i<sc.nEclats*.55;i++){ if(sc.eclats.length>=sc.nEclats) sc.eclats.shift(); a=Math.random()*6.283; sc.eclats.push({p:new THREE.Vector3(g.x+Math.cos(a)*TB3_R*.8,y+Math.random()*hp,g.z+Math.sin(a)*TB3_R*.8),v:new THREE.Vector3(Math.cos(a)*tb3Alea(1,3.4)+dx*2.4,tb3Alea(.8,4.6),Math.sin(a)*tb3Alea(1,3)+dz*1.4+.8),r:new THREE.Euler(Math.random()*6,Math.random()*6,0),w:new THREE.Vector3(tb3Alea(-15,15),tb3Alea(-15,15),tb3Alea(-15,15)),s:tb3Alea(.08,.26)}); }
  for(i=0;i<sc.nGouttes*.5;i++){ a=Math.random()*6.283; n3Goutte(sc,g.x+Math.cos(a)*.5,y+Math.random()*hp*.8,g.z+Math.sin(a)*.5,Math.cos(a)*tb3Alea(.6,3.2)+dx*2.2,tb3Alea(1.4,6),Math.sin(a)*tb3Alea(.6,2.6)+dz*1.2+.5,tb3Alea(.03,.10),coul.clone().multiplyScalar(1.05),10.5); }
  sc.secousse=.62; sc.ralenti=.26; c.recV+=dx*4.4; tb3Son('croc');
  Object.keys(sc.cols).forEach(function(q){ var o=sc.cols[q]; if(o===c||o.mort) return; o.tvx+=dx*1.6; o.ag=1; });
}
/* ============================================================ LA VAGUE : un rouleau de mer entier, qui se dresse, se ferme et casse */
function n3Vague(sc){
  var nu=[44,60,84,108][sc.qual], nx=[40,56,80,110][sc.qual], g=new THREE.BufferGeometry(), P=[], I=[], i, j; for(j=0;j<=nx;j++) for(i=0;i<=nu;i++) P.push(i/nu,j/nx*2-1,0); for(j=0;j<nx;j++) for(i=0;i<nu;i++){ var a=j*(nu+1)+i, b=a+nu+1; I.push(a,b,a+1,a+1,b,b+1); } g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setIndex(I);
  var C=sc.uCiel, u={t:{value:0},zc:{value:-60},H:{value:0},cu:{value:0},la:{value:30},ec:{value:0},o:{value:1},tV:{value:n3Vagues()},a:C.a,rS:C.rS,dS:C.dS,tFond:C.tFond,zFond:C.zFond,st:C.st};
  var m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:u,side:THREE.DoubleSide,transparent:true,
    vertexShader:'uniform float t,zc,H,cu,la;varying vec3 vP,vN;varying vec2 vS;varying float vH,vL;'
      +'float hn(float x){return sin(x*.31+1.3)*.5+sin(x*.83+t*.25)*.3+sin(x*1.9-t*.4)*.2;}'
      /* s : le long de la coupe. Dos, crête, lèvre dessus, lèvre dessous, face, pied */
      +'vec2 coupe(float s,float x,out float l){float n=hn(x),h=H*(.94+.10*n)*(1.-.30*pow(abs(x)/la,3.)),z0=zc+n*1.1-pow(abs(x)/la,2.)*5.,k=clamp(cu+.22*hn(x*1.7+4.),0.,1.);vec2 c=vec2(z0+.40*h,.50*h),r=vec2(.40*h,.50*h);l=0.;float pi=3.14159,f0=pi*.5,ft=f0-k*1.75;'
      +'if(s<.32){float q=s/.32;return vec2(c.x-(1.-q)*(5.+h*2.3)*(1.-.35*q),h*pow(smoothstep(0.,1.,q*.94+.06*q*q),1.15));}'
      +'if(s<.46){float q=(s-.32)/.14,f=mix(f0,ft,q);l=q;return c+r*vec2(cos(f),sin(f))*vec2(1.+.30*q,1.)+vec2(k*h*.10*q,0.);}'
      +'if(s<.56){float q=(s-.46)/.10,f=mix(ft,f0,q);l=1.-q;float e=1.-.13*q;return c+r*e*vec2(cos(f),sin(f))*vec2(1.+.30*(1.-q),1.)+vec2(k*h*.10*(1.-q),0.);}'
      +'if(s<.90){float q=(s-.56)/.34,f=mix(f0,pi*1.5,q);return c+r*mix(.87,1.,q)*vec2(cos(f)*(1.-.12*sin(q*pi)),sin(f));}'
      +'float q=(s-.90)/.10;return vec2(c.x+q*(1.2+h*.55),mix(.0,-.06,q));}'
      +'void main(){float s=position.x,x=position.y*la,l,l2,e=.006;vec2 p=coupe(s,x,l),ps=coupe(min(1.,s+e),x,l2)-coupe(max(0.,s-e),x,l2),px=(coupe(s,x+.25,l2)-coupe(s,x-.25,l2))*2.;vec3 S=vec3(0.,ps.y,ps.x),X=vec3(1.,px.y,px.x);vN=normalize(cross(X,S)+vec3(0.,1e-5,0.));vP=vec3(x,p.y,p.x);vS=vec2(s,x);vH=p.y/max(H,.01);vL=l;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}',
    fragmentShader:'precision highp float;varying vec3 vP,vN;varying vec2 vS;varying float vH,vL;uniform sampler2D tV;uniform float t,H,cu,ec,o;'+N3_CIEL+TB3_BRUIT
      +'void main(){vec3 V=normalize(cameraPosition-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;float av=step(.45,vS.x);'
      /* l'eau est aspirée vers le haut de la face */
      +'vec2 q=vec2(vP.x*.16,vS.x*5.2*.55+t*.55);vec3 v1=texture2D(tV,q).rgb-.5,v2=texture2D(tV,q*vec2(2.7,1.6)+vec2(.3,t*.4)).rgb-.5,v3=texture2D(tV,vP.xz*.11+t*.02).rgb-.5;N=normalize(N+vec3(v1.x*.55+v2.x*.40,v1.y*.30+v2.y*.24,0.)*(.35+.65*av));'
      +'float nv=max(dot(N,V),0.),F=.03+.97*pow(1.-nv,5.);vec3 R=reflect(-V,N);R.y=abs(R.y)+.02;vec3 ci=n3Ciel(normalize(R),3.);'
      /* le soleil est derrière : la crête, plus mince, s'allume en vert */
      +'float mi=smoothstep(.30,1.02,vH)*(.55+.45*av),so=.35+.65*pow(max(dot(-V,dS),0.),3.);vec3 pr=mix(vec3(.003,.030,.070),vec3(.008,.100,.145),smoothstep(-.3,.35,v1.z+v2.z*.5));pr=mix(pr,vec3(.030,.40,.36)*(.55+1.1*so),mi*mi*mix(.35,1.,a));pr*=mix(vec3(.22,.28,.50),vec3(1.),a);vec3 c=mix(pr,ci,min(F*1.05,.85));'
      /* l'écume : la lèvre, les traînées de la face, le bouillon du pied */
      +'float w1=texture2D(tV,vec2(vP.x*.115+.02*sin(vS.x*30.),vS.x*1.35+t*.10)).z-.5,w2=texture2D(tV,vec2(vP.x*.37+.3,vS.x*4.1+t*.27)).z-.5,w3=texture2D(tV,vec2(vP.x*1.05+.6,vS.x*10.5+t*.62)).z-.5,br=.5+w1*.95+w2*.62+w3*.42,fil=1.-smoothstep(.0,.085,abs(w1+w2*.55+w3*.22)),e=fil*(.30+.45*smoothstep(-.1,.35,w2+w3))*mix(.35,1.,av);e=max(e,smoothstep(.55,.98,vL*1.05+(br-.5)*.85));e=max(e,smoothstep(.30,.02,vH+(br-.5)*.50)*av);e=max(e,smoothstep(.95,1.02,vH+(br-.5)*.10)*.85);e=max(e,smoothstep(1.02-ec*1.15,1.30-ec*1.05,br+.22));e=clamp(e,0.,1.);'
      +'if(vL>.30&&vL+(br-.5)*.62+(texture2D(tV,vec2(vP.x*2.3+.2,vS.x*19.+t*.9)).z-.5)*.75>.86)discard;float cl=clamp(.46+.42*N.y+w2*1.5+w3*1.7+w1*.6,0.,1.);vec3 bl=mix(vec3(.30,.33,.50),vec3(1.10,.90,.80),cl)*mix(.15,.98,a);c=mix(c,bl,e);c=mix(c,n3Ciel(normalize(vec3(-V.x,.02,-V.z)),4.),smoothstep(46.,150.,length(cameraPosition-vP))*.75);float al=o*smoothstep(.0,.05,vS.x)*smoothstep(1.,.965,vS.x);if(o<.99)al*=smoothstep(1.-o-.25,1.-o+.15,br*.6+e*.4);gl_FragColor=vec4(c,al);}'}));
  m.frustumCulled=false; m.renderOrder=55; m.visible=false; m.u=u; sc.scene.add(m); return m;
}
/* ============================================================ L'ARBITRE : le coq du jeu, tout blanc, en jaune et noir, avec de vraies pattes qui courent */
function n3Arbitre(sc,o){
  o=o||{robe:1,tenue:'arb_tenue',sifflet:true};
  var g0=n3Geo('coq_corps'), cl=['arb_corps','arb_pd','arb_pg'], i; if(!N3.geo.arb_corps){ var ix=g0.index.array, si=g0.attributes.skinIndex.array, sw=g0.attributes.skinWeight.array, po=g0.attributes.position.array, L=[[],[],[]]; for(i=0;i<ix.length;i+=3){ var a=ix[i], w=si[a*4]===0&&sw[a*4]>200?(po[a*3+2]>0?1:2):0; L[w].push(ix[i],ix[i+1],ix[i+2]); }
    cl.forEach(function(n,k){ var g=N3.geo[n]=new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(new Uint32Array(L[k]),1)); Object.keys(g0.attributes).forEach(function(q){ g.setAttribute(q,g0.attributes[q]); }); g.boundingSphere=g0.boundingSphere; }); }
  var q=n3Coq(sc), G=new THREE.Group(), d=N3.f.coq_corps, pt=d.piv[d.noms.indexOf('tete')], M=n3Matiere({}); q.peau.geometry=N3.geo.arb_corps; n3Robe(q,o.robe===undefined?1:o.robe); G.add(q); q.G=G;
  q.pattes=[['arb_pd',.10],['arb_pg',-.10]].map(function(p){ var h=new THREE.Group(), m=new THREE.Mesh(N3.geo[p[0]],q.matiere); h.position.set(.028,.31,p[1]); m.position.set(-.028,-.31,-p[1]); m.frustumCulled=false; m.castShadow=true; h.add(m); q.add(h); return h; });
  if(o.tenue){ var te=new THREE.Mesh(n3Geo(o.tenue),M); te.castShadow=true; te.frustumCulled=false; q.corps.add(te); } if(o.sifflet){ var si2=new THREE.Mesh(n3Geo('arb_sifflet'),M); si2.position.set(-pt[0],-pt[1],-pt[2]); si2.frustumCulled=false; q.tete.add(si2); }
  q.ailes.forEach(function(a,k){ a.position.z+=k?-.036:.036; a.rotation.order='ZXY'; }); var ca=q.carton=new THREE.Mesh(n3Geo('carton'),M); ca.scale.setScalar(.40); ca.castShadow=true; ca.frustumCulled=false; ca.visible=false; q.add(ca);
  G.visible=false; G.scale.setScalar(2.05); sc.monde.add(G); return q;
}
/* ses gestes : course (0 à 1), carton levé (0 à 1), souffle dans le sifflet */
function n3ArbitrePose(sc,q,T,dt,cours,leve,siffle){
  var w=T*19, s=Math.sin(w), b=Math.abs(Math.cos(w))*cours; q.pattes[0].rotation.z=s*1.02*cours; q.pattes[1].rotation.z=-s*1.02*cours; q.position.y=b*.085; q.corps.rotation.z=-.20*cours+.10*leve+siffle*.03*Math.sin(T*60); q.corps.rotation.x=s*.05*cours;
  q.cou.rotation.z=.16*cours+.10*leve+Math.sin(w*2)*.05*cours; q.tete.rotation.z=.05*cours+siffle*.05; q.cou.scale.y=1+siffle*.05; q.queue.rotation.z=-.10*cours+Math.sin(w*2+1)*.07*cours; q.barb.forEach(function(x,i){ x.rotation.z=Math.sin(w*2+i)*.22*cours; });
  /* l'aile du côté de la caméra porte le carton ; l'autre bat la cadence */
  var bat=.20*cours*(1+Math.sin(w)), k=q.main||0, sg=k?-1:1; q.ailes[k].rotation.x=-sg*(leve*2.62+bat*(1-leve)); q.ailes[1-k].rotation.x=sg*(bat+leve*.12); q.ailes[k].rotation.z=-.62*leve; /* l'aile levée part vers l'avant */ n3FinCoq({},q,T);
}

/* ============================================================ LES QUATRE HISTOIRES */
var n3PerduActes={
  /* il traverse la pelouse, siffle, lève le carton ; le carton part et se colle sur la jauge, qui se vide */
  arbitre:function(sc,o){
    var c=o.c, g=c.G.position, q=sc.atelier.arbitre, G=q.G, devant=0; Object.keys(sc.cols).forEach(function(k){ devant=Math.max(devant,sc.cols[k].G.position.z); });
    var cote=g.x>-.4?1:-1, bas=g.y<2, z=devant+(bas?1.95:2.35), x1=g.x-cote*(bas?1.86:1.30), x0=-cote*((sc.demi||9)+1.4), px=x0, tr=1.12+Math.min(.42,Math.abs(x0-x1)*.022), ca=q.carton, V=new THREE.Vector3(), W=new THREE.Vector3(), Q=new THREE.Quaternion(), vol=null; if(Math.abs(x0-x1)<6) x0=x1-cote*6; var x2=x0; /* il reste du côté du milieu : on le voit en entier, même si le joueur est au bord */
    G.visible=true; ca.visible=false; q.main=cote>0?0:1; o.fin=function(){ G.visible=false; ca.visible=false; if(ca.parent!==q) q.add(ca); }; tb3Son('sifflet1');
    o.pas=function(t,dt,a){
      var T=sc.temps, k=Math.min(1,t/tr), va=t<tr?1-Math.pow(1-k,1.3):1, cours=t<tr-.12?1:Math.max(0,1-(t-tr+.12)/.18), leve=n3Entre(t,1.62,1.90)*(1-n3Entre(t,2.72,3.0)), dep=t>3.12, face=cote>0?0:Math.PI, si=(t>1.46&&t<2.10)?1:0;
      if(dep){ var u=(t-3.12)/1.35; cours=Math.min(1,(t-3.12)/.15); px=x1-cote*u*u*Math.abs(x1-x2)*.8-cote*u*2.4; face+=Math.PI*n3Entre(t,3.02,3.26)*(cote>0?-1:1); } else px=x0+(x1-x0)*va;
      G.position.set(px,0,z); var but=face-cote*(dep?0:.42*(1-cours*.55)+.10*leve), dr=but-G.rotation.y; G.rotation.y=t<.05?but:G.rotation.y+dr*Math.min(1,dt*(dep?14:9)); n3ArbitrePose(sc,q,T,dt,cours,leve,si); if(cours>.5&&(o.pa=(o.pa||0)-dt)<=0){ o.pa=.165; n3Mottes(sc,px-cote*.1,z,.8); }
      if(n3Quand(a,t,1.48)) tb3Son('sifflet2'); if(n3Quand(a,t,1.72)) ca.visible=true;
      if(n3Quand(a,t,1.90)) tb3Envol(sc,c,'Carton rouge','#FF7A66',1.15,.1); if(n3Quand(a,t,3.85)) tb3Envol(sc,c,'Éliminé','#FF7A66',1.2,.1);
      if(ca.visible&&!vol&&ca.parent===q){ /* au bout de l'aile levée */ q.updateMatrixWorld(true); q.ailes[q.main].dedans.updateWorldMatrix(true,false); V.set(-.10,.02,q.main?-.60:.60).applyMatrix4(q.ailes[q.main].dedans.matrixWorld); q.worldToLocal(V); ca.position.copy(V); ca.position.y+=.06; ca.rotation.set(0,(1-n3Entre(t,1.72,2.02))*4.2+cote*.42,Math.sin(T*7)*.05); ca.scale.setScalar(.42*n3Entre(t,1.72,1.88)); }
      if(!vol&&t>=2.66){ sc.monde.updateMatrixWorld(true); ca.getWorldPosition(V); ca.getWorldQuaternion(Q); sc.monde.add(ca); ca.position.copy(V); ca.quaternion.copy(Q); vol={p:V.clone(),e:.42*2.05,q:Q.clone()}; tb3Son('carton'); }
      if(vol&&!c.trace){ var u2=Math.min(1,(t-2.66)/.38), e=u2*u2*(3-2*u2), S=Math.min(1.15,sc.hp*.80); W.set(.10,sc.hp*.50,TB3_R+.05); c.J.localToWorld(W); ca.position.lerpVectors(vol.p,W,e); ca.position.y+=Math.sin(u2*Math.PI)*1.1; ca.position.z+=Math.sin(u2*Math.PI)*1.3; ca.scale.setScalar(vol.e+(S-vol.e)*e); ca.rotation.set(0,0,-.13); ca.rotateY((1-e)*9.4*cote);
        if(u2>=1){ ca.visible=false; q.add(ca); n3Eteindre(sc,c,true); n3PerduTrace(sc,c,true); c.recV-=cote*2.2; c.choc=.12; sc.secousse=.34; tb3Son('claque'); n3Mottes(sc,g.x,g.z+1,.5); } }
    }; },

  /* un tir à bout portant : le ballon passe à côté de la caméra, les chiffres volent, la jauge explose */
  ballon:function(sc,o){
    var c=o.c, g=c.G.position, b=sc.atelier.ballons.filter(function(x){ return !x.visible; })[0]||sc.atelier.ballons[0], C=sc.cam.position, s=g.x>0?-1:1, r=.54, B=new THREE.Vector3(g.x,g.y+1.08,g.z+TB3_P/2+r+.04), A=new THREE.Vector3(g.x+s*Math.min(4.6,(sc.demi||9)*.55),Math.max(.6,C.y-3.2),C.z-3.0), M=new THREE.Vector3(g.x+s*2.6,g.y+3.0,(A.z+B.z)*.5), v=null, bouts=[], t1=.94, rebond=0;
    o.fin=function(){ b.visible=false; bouts.forEach(function(m){ sc.monde.remove(m.o); }); c.chiffres.visible=true; };
    o.pas=function(t,dt,a){
      if(n3Quand(a,t,.24)){ tb3Son('tir'); b.visible=true; } if(t<.24) return;
      if(t<t1){ var u=(t-.24)/(t1-.24), i=1-u; b.position.set(A.x*i*i+2*M.x*u*i+B.x*u*u,A.y*i*i+2*M.y*u*i+B.y*u*u,A.z*i*i+2*M.z*u*i+B.z*u*u); b.rotation.x-=dt*15; b.rotation.y+=dt*6*s; return; }
      if(!v){ v=new THREE.Vector3(s*tb3Alea(1.6,2.6),tb3Alea(3.4,4.4),tb3Alea(4.2,5.2)); b.position.copy(B); n3ScoreEnMorceaux(sc,c,bouts); c.chiffres.visible=false; c.recV+=s*1.4; tb3Boum(sc,c); }
      v.y-=9.8*dt; b.position.addScaledVector(v,dt); b.rotation.x+=dt*v.z*1.6; b.rotation.z-=dt*v.x*1.6; if(b.position.y<r&&v.y<0){ b.position.y=r; if(v.y<-1.2){ tb3Son('rebond'); n3Mottes(sc,b.position.x,b.position.z,.6); } v.y*=-.58; v.x*=.86; v.z*=.86; } if(b.position.z>C.z-1) b.visible=false;
      bouts.forEach(function(m){ m.v.y-=9.8*dt; m.o.position.addScaledVector(m.v,dt); m.o.rotation.x+=m.w.x*dt; m.o.rotation.y+=m.w.y*dt; m.o.rotation.z+=m.w.z*dt; if(m.o.position.y<.22&&m.v.y<0){ m.o.position.y=.22; m.v.y*=-.42; m.v.x*=.72; m.v.z*=.72; m.w.multiplyScalar(.6); } m.o.scale.setScalar(m.e*(1-n3Entre(t,t1+1.5,t1+1.95))); });
      if(n3Quand(a,t,t1+1.25)){ c.chiffres.visible=true; c.choc=.35; }
    }; },

  /* l'aileron passe devant, tourne autour de sa proie, disparaît ; puis il jaillit de derrière, gueule ouverte, face à nous */
  requin:function(sc,o){
    var c=o.c, g=c.G.position, q=sc.atelier.requin, k=q.k, s=g.x>-.4?1:-1, l=[], i, u, dev=0; Object.keys(sc.cols).forEach(function(n){ dev=Math.max(dev,sc.cols[n].G.position.z); });
    var devant=g.y<2, serre=sc.rangs>1&&devant, B=new THREE.Vector3(g.x,g.y+TB3_S+sc.hp*.50+.40*k,g.z-.46*k), rec=serre?2.9:4.7, y0=-2.7, fz=dev+2.5, dz=devant?0:dev-g.z;
    /* la nage, vue de haut : devant tout le monde, puis le tour de la colonne */
    var T0=[[-8.2,fz-g.z+.7],[-4.2,fz-g.z+.15],[-.6,fz-g.z],[2.3,1.3+dz*.4],[2.9,-1.9],[1.9,-rec-.9],[.85,-rec-.75],[.55,-rec]].map(function(p){ return new THREE.Vector3(g.x+s*p[0],0,g.z+p[1]); }), cu=new THREE.CatmullRomCurve3(T0,false,'centripetal'), N0=54; cu.getSpacedPoints(N0).forEach(function(p,n){ u=n/N0; p.y=-1.50-1.2*n3Entre(u,.50,.72); l.push(p); });
    /* le bond : une parabole qui part de sous l'eau, passe par la jauge et retombe devant */
    var n0=l.length, P0=l[n0-1]; P0.y=y0; var tb=.62, vz=(B.z-P0.z)/tb, z1=dev+3.9, tr=(z1-B.z)/vz, A=B.y-y0, C=B.y+.4, g2=(tr*A/tb+C)/(tr*(tb+tr)), vy=(A-g2*tb*tb)/tb, vx=(B.x-P0.x)/tb, dur=tb+tr+.75, N1=64; for(i=1;i<=N1;i++){ u=i/N1*dur-tb; l.push(new THREE.Vector3(B.x+vx*u*(u<0?1:1.5),B.y+vy*u-g2*u*u,B.z+vz*u)); }
    var ch=n3Chemin(l), Ln=ch.l[n0-1], t0=2.02, tm=t0+tb, eau1=false, eau2=false; o.d=t0+tb+tr+1.15; q.visible=true; o.fin=function(){ q.visible=false; }; tb3Son('aileron');
    o.pas=function(t,dt,a){
      var d, w, T=sc.temps, gu, te=q.os[0].position, p=q.os[1].position; if(t<t0) d=Ln*(1-Math.pow(1-t/t0,1.12)); else { w=Math.min(N1-.001,(t-t0)/dur*N1); i=Math.floor(w); d=ch.l[n0-1+i]+(ch.l[n0+i]-ch.l[n0-1+i])*(w-i); }
      gu=t<t0?.10:t<tm-.04?n3Entre(t,t0+.04,t0+.34)*1.12:1.12*(1-n3Entre(t,tm-.04,tm+.055)); n3RequinPose(sc,q,ch,d,T,t<t0?.9:t<tm?.25:.6,gu);
      if(t<t0&&p.y>-1.62&&(o.si=(o.si||0)-dt)<=0){ o.si=.085; tb3Impact(sc,p.x,p.z,.42); for(i=0;i<2+sc.qual;i++) n3Goutte(sc,p.x+tb3Alea(-.15,.15),.05,p.z+tb3Alea(-.12,.12),-s*tb3Alea(.2,1.2),tb3Alea(.6,1.9),tb3Alea(-.9,.9),tb3Alea(.010,.026),new THREE.Color(.86,.93,1.)); }
      if(!eau1&&t>t0&&te.y>-.5){ eau1=true; n3GerbeEau(sc,te.x,te.z,1.3); tb3Son('plouf'); } if(eau1&&t<tm+.12&&(o.so=(o.so||0)-dt)<=0){ o.so=.06; n3GerbeEau(sc,P0.x+(B.x-P0.x)*.3,P0.z+(B.z-P0.z)*.3,.45); /* l'eau ruisselle de sa gueule */ for(i=0;i<3+sc.qual*2;i++) n3Goutte(sc,te.x+tb3Alea(-.8,.8),te.y-tb3Alea(.3,.9),te.z+tb3Alea(-.4,.9),tb3Alea(-.6,.6),tb3Alea(-.4,1),tb3Alea(1,3),tb3Alea(.012,.034),new THREE.Color(.86,.93,1.)); }
      if(n3Quand(a,t,tm-.13)) sc.ralenti=Math.max(sc.ralenti,.46); /* un temps suspendu, la jauge entre ses dents */
      if(n3Quand(a,t,tm+.02)){ n3Croquer(sc,c,s*.25,1.4); tb3Envol(sc,c,'Éliminé','#FF7A66',1.2,.1); }
      if(!eau2&&t>tm+.2&&te.y<.4){ eau2=true; n3GerbeEau(sc,te.x,te.z,1.7); tb3Son('plouf'); sc.secousse=Math.max(sc.secousse,.42); } if(eau2&&q.os[4].position.y>-.4&&(o.s2=(o.s2||0)-dt)<=0){ o.s2=.07; n3GerbeEau(sc,te.x*.4+q.os[3].position.x*.6,te.z*.5+q.os[3].position.z*.5,.5); }
      if(q.visible&&t>tm+.5&&q.os[4].position.y<-1.5) q.visible=false;
    }; },

  /* la mer se lève derrière tout le monde, passe, et n'emporte que les perdants */
  tsunami:function(sc,o){
    var m=sc.atelier.vague, u=m.u, haut=0, dev=0, fond=0; Object.keys(sc.cols).forEach(function(k){ var p=sc.cols[k].G.position; haut=Math.max(haut,p.y); dev=Math.max(dev,p.z); fond=Math.min(fond,p.z); }); var HM=haut+TB3_S+sc.hp+(haut>2?2.4:3.9), tc=2.05, LE=sc.lentille={o:0,y:1.2,m:0}; m.visible=true; u.la.value=Math.max(26,(sc.demi||9)*3.4); u.o.value=1; u.ec.value=0; o.fin=function(){ m.visible=false; sc.lentille=null; sc.coqE.fort=0; if(sc.uMer.ecu) sc.uMer.ecu.value=0; }; tb3Son('vague');
    o.pas=function(t,dt,a){
      u.t.value=sc.temps; var k=Math.min(1,t/tc), e=Math.pow(k,1.25);
      if(t<tc){ u.zc.value=-52+(fond-2.6-HM*.55+52)*e; u.H.value=HM*(.16+.84*n3Entre(t,0,tc*.92)); u.cu.value=n3Entre(t,tc*.52,tc*1.02); u.ec.value=.10*n3Entre(t,tc*.7,tc); }
      else { var q2=Math.min(1,(t-tc)/.46); u.zc.value=fond-2.6-HM*.55+(dev-fond+HM*.55+9)*q2*q2*(.4+.6*q2)+q2*2.4; u.H.value=HM*(1-.42*q2); u.cu.value=1; u.ec.value=Math.min(1,.10+q2*1.6); }
      /* elle arrive jusqu'à nous : l'écran passe sous l'eau, puis elle se retire en laissant des gouttes */
      LE.o=n3Entre(t,tc+.09,tc+.25); LE.y=1.25-1.55*n3Entre(t,tc+.72,tc+1.42); LE.m=n3Entre(t,tc+.3,tc+.4)*(1-n3Entre(t,tc+1.5,tc+2.7)); if(t>tc+1.45) LE.o=0; if(t>tc+.5) m.visible=false;
      if(sc.uMer.ecu) sc.uMer.ecu.value=n3Entre(t,tc+.30,tc+.5)*(1-n3Entre(t,tc+1.5,tc+2.8));
      if(t<tc&&t>.35&&(o.br=(o.br||0)-dt)<=0){ o.br=sc.qual>1?.045:.09; var x=tb3Alea(-1,1)*(sc.demi||9)*1.2, hh=u.H.value; tb3Fume(sc,{x:x,y:hh*.98,z:u.zc.value+hh*.42,vx:0,vy:.6,vz:tb3Alea(1.5,3.5),s0:.5,s1:tb3Alea(1.4,2.6),vie:.8,a:.42,c0:[.96,.88,.86],c1:[.7,.66,.74],add:0}); }
      /* elle frappe : les gerbes montent contre chaque colonne, tout le monde tangue */
      if(n3Quand(a,t,tc+.10)){ sc.secousse=1; tb3Son('fracas'); sc.coqE.peur=1.6; sc.coqE.fort=3.2; Object.keys(sc.cols).forEach(function(id,i){ var c=sc.cols[id], p=c.G.position; n3GerbeEau(sc,p.x,p.z+.4,.8,p.y+1.2); c.recV+=(i%2?1:-1)*1.5; c.tvz+=4; c.ag=1; }); }
      if(n3Quand(a,t,tc+.34)) o.l.forEach(function(c){ var g=c.G.position; n3Eteindre(sc,c,false); n3PerduTrace(sc,c,true); for(var i=0;i<14;i++) n3Goutte(sc,g.x+tb3Alea(-.6,.6),g.y+TB3_S+tb3Alea(0,1),g.z,tb3Alea(-2,2),tb3Alea(1,5),tb3Alea(1,4),tb3Alea(.03,.09),new THREE.Color(n3Franc(c.j.c)),10); });
      if(n3Quand(a,t,tc+1.35)) o.l.forEach(function(c){ tb3Envol(sc,c,'Éliminé','#FF7A66',1.2,.1); });
      /* ça ruisselle */
      if(t>tc+.9&&t<tc+2.6&&(o.ru=(o.ru||0)-dt)<=0){ o.ru=.05; Object.keys(sc.cols).forEach(function(id){ var p=sc.cols[id].G.position; if(Math.random()<.75) n3Goutte(sc,p.x+tb3Alea(-1.25,1.25),p.y+tb3Alea(.1,2.3),p.z+TB3_P/2+.06,0,0,.15,tb3Alea(.014,.034),new THREE.Color(.72,.84,1),7); }); }
    }; }
};
/* les vrais chiffres du score partent en morceaux */
function n3ScoreEnMorceaux(sc,c,l){
  var s=(c.affiche<0?'-':'')+Math.abs(c.affiche||0), e=c.echC||1, L=0, M=n3Matiere({}), X=[]; M.color.copy(c.matC.color); s.split('').forEach(function(ch){ X.push([ch,L]); L+=N3.av[ch]||.6; });
  X.forEach(function(q){ var av=N3.av[q[0]]||.6, o=new THREE.Group(), m=new THREE.Mesh(n3Geo('g_'+q[0]),M), p=new THREE.Vector3((q[1]+av/2-L/2)*e,0,.05); m.position.set(-av/2,-N3.cap/2,0); m.castShadow=true; o.add(m); c.chiffres.localToWorld(p.divideScalar(c.chiffres.scale.x||1)); o.position.copy(p); o.scale.setScalar(e); sc.monde.add(o); l.push({o:o,e:e,v:new THREE.Vector3(tb3Alea(-2.6,2.6)+(q[1]-L/2)*2.2,tb3Alea(3.6,6.2),tb3Alea(2.2,4.6)),w:new THREE.Vector3(tb3Alea(-9,9),tb3Alea(-7,7),tb3Alea(-8,8))}); });
}
