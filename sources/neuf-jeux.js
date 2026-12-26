/* ============================================================
   LA ROUE, LA MACHINE ET LES TIRAGES, NOUVELLE 3D
   Le tirage lui-même reste dans l'interface (ui.js) : ici on regarde où en
   est la roue ou le rouleau, et on le montre en 3D. Une seule vérité.
   ============================================================ */
function n3ChargerJeux(){
  if(N3.jeux) return N3.jeux; return N3.jeux=n3Paquet('jeux.bin').then(function(){ N3.jeuxOk=true; try{ apresRender3D(); }catch(e){} return true; },function(e){ if(window.console) console.info('nouvelle 3D : jeux absents',e&&e.message||e); return false; });
}
function n3JeuxPrets(){ return n3Pret()&&!!N3.jeuxOk; }
/* une petite scène dans une boîte de la page : ciel, mer, soleil, et ce qu'on y pose */
function n3Scene(boite,o){
  var sc=tb3Base(boite); sc.jeu=true; sc.debout=true; sc.base={}; sc.bulles=[]; sc.t0=0; sc.cad3=o; sc.aube=sc.aubeV=mn3Heure(); n3Cadre(sc,.5);
  var s=sc.cle.shadow.camera; s.left=-5; s.right=5; s.top=9; s.bottom=-5; s.near=1; s.far=34; s.updateProjectionMatrix(); sc.scene.add(sc.cle.target); sc.cle.target.position.set(0,o.y,0); sc.cle.position.y+=o.y;
  sc.g=new THREE.Group(); sc.g.position.y=o.g; sc.monde.add(sc.g); sc.pil[0].set(0,0,o.pied||1.45,0);
  try{ sc.obs=new ResizeObserver(function(){ sc.cadreSale=true; }); sc.obs.observe(boite); }catch(e){}
  try{ sc.io=new IntersectionObserver(function(l){ sc.vu=l[l.length-1].isIntersecting; }); sc.io.observe(boite); sc.vu=true; }catch(e){ sc.vu=true; }
  n3Boucle(sc); return sc;
}
function n3Cadrer(sc){
  tb3Tailles(sc); var o=sc.cad3, t=Math.tan(sc.cam.fov*Math.PI/360), r=sc.w/sc.h; sc.dist=Math.max(o.h/2/t,o.l/2/(t*r))+(o.z||0); sc.cam.aspect=r;
}
function n3Camera(sc,T){ var o=sc.cad3, C=sc.cam, y=sc.lent?0:Math.sin(T*.23)*.045, p=o.p+(sc.lent?0:Math.sin(T*.31+1)*.010), d=sc.dist*(sc.zoom3||1), k=sc.vise3||0; C.position.set(Math.sin(y)*d+(sc.sec3||0),o.y+k+Math.sin(p)*d,Math.cos(y)*Math.cos(p)*d); C.lookAt(0,o.y+k,0); C.clearViewOffset(); C.updateProjectionMatrix(); C.updateMatrixWorld(true); }
function n3Boucle(sc){
  var der=performance.now(); requestAnimationFrame(function f(t){
    if(sc.fini) return; requestAnimationFrame(f); if(window.__tb3Manuel) return;
    if(!sc.boite.isConnected){ sc.perduT=(sc.perduT||0)+t-der; der=t; if(sc.perduT>30000) n3Finir(sc); return; } sc.perduT=0;
    if(sc.toile.perdu){ var b=sc.boite; n3Finir(sc); try{ apresRender3D(); }catch(e){} return; }
    if(sc.toile.hote!==sc||!sc.vu||document.hidden||mn3Ouvert()||(typeof EL!=='undefined'&&EL.ouvert)){ der=t; return; }
    var brut=t-der, calme=sc.temps>sc.actif; if(calme&&brut<30) return; der=t;
    if(!calme&&brut<400&&!window.__tb3Patient){ sc.cad.n++; sc.cad.s+=brut; if(sc.cad.n>=45){ var m=sc.cad.s/45; sc.cad={n:0,s:0}; if(m>31&&sc.temps>1){ if(sc.qual>0){ sc.qual--; sc.cadreSale=true; } else if(m>110){ N3.etat='lourd'; n3Finir(sc); try{ render(); }catch(e){} return; } } } }
    try{ n3PasScene(sc,Math.min(.06,brut/1000)); n3Rendre(sc); }catch(e){ if(n3Lache(sc)) return; if(window.console) console.warn('nouvelle 3D',e); N3.etat='non'; n3Finir(sc); try{ render(); }catch(x){} }
  });
}
function n3PasScene(sc,dt){
  sc.temps+=dt; var T=sc.temps; if(sc.cadreSale||!sc.dist){ sc.cadreSale=false; var q3=sc.boite.getBoundingClientRect(); if(q3.width>10&&q3.height>10) n3Cadre(sc,q3.width/q3.height>1.12?2:.5); n3Cadrer(sc); } n3PasCiel(sc,dt,T); if(sc.pas3) sc.pas3(dt,T); if(sc.coq.visible) tb3PasCoq(sc,dt,T); if(sc.apres3) sc.apres3(dt,T); tb3PasParticules(sc,dt); n3Camera(sc,T);
}
function n3Finir(sc){ if(!sc||sc.fini) return; sc.fini=true; try{ sc.obs.disconnect(); sc.io.disconnect(); }catch(e){} n3Vider(sc); if(N3.sRoue===sc) N3.sRoue=null; if(N3.sMach===sc) N3.sMach=null; }
/* la boîte de la page a été redessinée : la scène déménage */
function n3Loger(sc,boite){ if(sc.boite===boite&&sc.toile.hote===sc) return; try{ sc.obs.disconnect(); sc.obs.observe(boite); sc.io.disconnect(); sc.io.observe(boite); }catch(e){} sc.vu=true; sc.boite=boite; if(sc.toile.hote===sc) sc.toile.hote=null; n3Prendre(sc,'n3-c'); }
/* un perchoir pour le coq, comme une colonne */
function n3Perchoir(sc,y,ech){ var V=THREE.Vector3; sc.S=.001; sc.cols={haut:{sc:sc,neuf:true,G:{position:new V(),scale:new V(1,1,1)},J:{position:new V()},coiffe:{position:new V(0,y-.286,0)}}}; sc.coq.scale.setScalar(ech); sc.coq.visible=true; sc.coqE.id='haut'; sc.coqE.t=1; }
/* une gerbe d'étincelles dorées */
function n3Gerbe(sc,p,n,f,cs){ if(sc.lent) return; for(var i=0;i<n;i++){ if(sc.gouttes.length>=sc.nGouttes) sc.gouttes.shift(); var a=Math.random()*6.283, u=Math.random(); sc.gouttes.push({p:new THREE.Vector3(p.x+Math.cos(a)*.2,p.y+Math.sin(a)*.2,p.z),v:new THREE.Vector3(Math.cos(a)*tb3Alea(1,5)*f,Math.sin(a)*tb3Alea(1,5)*f+2.4*f,tb3Alea(1,4)*f),s:tb3Alea(.018,.05),c:new THREE.Color(cs[Math.floor(Math.random()*cs.length)]).multiplyScalar(2.4),vie:tb3Alea(1.2,2.2),t:0,g:7}); } }

/* ---------- des formes calculées ici : elles ont les mêmes attributs que celles de Blender ---------- */
function n3Moule(){ return {P:[],N:[],C:[],M:[],I:[],n:0}; }
var N3_TEX=document.createElement('canvas').getContext('2d');
function n3Rvb(c){ var k=new THREE.Color(c); k.convertLinearToSRGB(); return [k.r*255,k.g*255,k.b*255]; }
function n3Couler(m){ var g=new THREE.BufferGeometry(), B=THREE.BufferAttribute; g.setIndex(new B(new (m.n<65536?Uint16Array:Uint32Array)(m.I),1)); g.setAttribute('position',new B(new Float32Array(m.P),3)); g.setAttribute('normal',new B(new Float32Array(m.N),3)); g.setAttribute('aC',new B(new Uint8Array(m.C),4,true)); g.setAttribute('aM',new B(new Uint8Array(m.M),4,true)); g.computeBoundingSphere(); return g; }
/* une nappe de points nu x nv : f(i,j) donne [x,y,z,ombre] */
function n3Nappe(m,nu,nv,f,c,mat,ferme){
  var b=m.n,i,j,p=[]; for(i=0;i<nu;i++) for(j=0;j<nv;j++){ var q=f(i,j); p.push(q); m.P.push(q[0],q[1],q[2]); m.C.push(c[0],c[1],c[2],255*(q[3]===undefined?1:q[3])); m.M.push(mat[0],mat[1],mat[2],mat[3]); }
  for(i=0;i<nu;i++) for(j=0;j<nv;j++){ var A=p[Math.max(0,i-1)*nv+j], Z=p[Math.min(nu-1,i+1)*nv+j], C=p[i*nv+(ferme?(j+nv-1)%nv:Math.max(0,j-1))], D=p[i*nv+(ferme?(j+1)%nv:Math.min(nv-1,j+1))], ux=Z[0]-A[0],uy=Z[1]-A[1],uz=Z[2]-A[2],vx=D[0]-C[0],vy=D[1]-C[1],vz=D[2]-C[2], x=uz*vy-uy*vz,y=ux*vz-uz*vx,z=uy*vx-ux*vy,l=Math.hypot(x,y,z)||1; m.N.push(x/l,y/l,z/l); }
  for(i=0;i<nu-1;i++) for(j=0;j<(ferme?nv:nv-1);j++){ var k=b+i*nv+j, k2=b+i*nv+(j+1)%nv; m.I.push(k,k2,k+nv,k2,k2+nv,k+nv); } m.n+=nu*nv;
}
var N3_TONS=['#C8261F','#EDA31A','#0F7A66','#22327C','#E0587A','#5E3FAE','#D9661A','#1F8FA8'], N3_EMAIL=[90,0,255,128], N3_OR=[33,255,0,64];

/* ============================================================
   LA ROUE DU FOLKLORE
   ============================================================ */
/* les quartiers bombés, les ailettes d'or et les cercles des médaillons */
function n3Quartiers(n){
  var m=n3Moule(), R=2, Q=[.66,.70,.80,1.1,1.45,1.8,R-.06,R-.02], K=n>24?7:Math.min(15,Math.round(220/n)), or=n3Rvb('#FFC34D'), i, L=n3Medaille(n);
  for(i=0;i<n;i++) (function(i){
    var a0=2*Math.PI*i/n+.012, a1=2*Math.PI*(i+1)/n-.012, c=n3Rvb(N3_TONS[(i===n-1&&n%8===1)?3:i%8]);
    n3Nappe(m,Q.length,K,function(q,j){ var r=Q[q], a=a0+(a1-a0)*j/(K-1), s=(a-(a0+a1)/2)/((a1-a0)/2), b=Math.max(0,Math.min(1,(r-.66)/.06))*Math.max(0,Math.min(1,(R-.02-r)/.06)); return [r*Math.sin(a),r*Math.cos(a),.05+.05*(1-Math.pow(s,4))*Math.sqrt(b)+.02*(1-s*s)*b,1-.34*Math.pow(Math.abs(s),6)-.25*(1-b)]; },c,N3_EMAIL);
    var am=2*Math.PI*(i+1)/n, sa=Math.sin(am), ca=Math.cos(am); n3Nappe(m,2,4,function(q,j){ var r=q?R-.01:.69, x=[-.010,-.007,.007,.010][j], z=[.02,.128,.128,.02][j]; return [r*sa+x*ca,r*ca-x*sa,z,.8]; },or,N3_OR);
    var ac=2*Math.PI*(i+.5)/n, X=L.r*Math.sin(ac), Y=L.r*Math.cos(ac), pr=[[.94,-.03],[1.10,-.02],[1.147,.004],[1.074,.022],[.97,.012]]; n3Nappe(m,5,24,function(q,j){ var t=j/24*2*Math.PI, r=pr[q][0]*L.t; return [X+r*Math.cos(t),Y+r*Math.sin(t),.125+pr[q][1]*L.t/.136,.9]; },or,N3_OR,true);
  })(i); return n3Couler(m);
}
function n3Medaille(n){ var t=Math.min(.29,.415*2*Math.PI*1.58/n); return {t:t,r:Math.min(1.60,1.84-t)}; }
/* les emojis dans leurs médaillons d'ivoire : une seule image, un seul dessin */
function n3Emojis(liste){
  var n=liste.length, L=n3Medaille(n), G=Math.ceil(Math.sqrt(n)), c=document.createElement('canvas'), k=n>16?128:256; c.width=c.height=G*k; var x=c.getContext('2d'); x.fillStyle='#FFF3DC'; x.fillRect(0,0,c.width,c.height); x.textAlign='center'; x.textBaseline='middle'; x.fillStyle='#000'; x.font=Math.round(k*.60)+'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  var P=[],U=[],I=[],N=[]; liste.forEach(function(e,i){ var gx=i%G, gy=Math.floor(i/G), a=2*Math.PI*(i+.5)/n, sa=Math.sin(a), ca=Math.cos(a), X=L.r*sa, Y=L.r*ca, b=P.length/3; x.save(); x.beginPath(); x.rect(gx*k,gy*k,k,k); x.clip(); x.fillText(e,(gx+.5)*k,(gy+.54)*k); x.restore();
    P.push(X,Y,.137); N.push(0,0,1); U.push((gx+.5)/G,1-(gy+.5)/G); for(var j=0;j<32;j++){ var t=j/32*2*Math.PI, u=Math.cos(t), v=Math.sin(t); P.push(X+(u*ca+v*sa)*L.t,Y+(-u*sa+v*ca)*L.t,.125); N.push((u*ca+v*sa)*.25,(-u*sa+v*ca)*.25,.94); U.push((gx+.5+u*.49)/G,1-(gy+.5-v*.49)/G); I.push(b,b+1+j,b+1+(j+1)%32); } });
  var g=new THREE.BufferGeometry(), F=THREE.Float32BufferAttribute; g.setAttribute('position',new F(P,3)); g.setAttribute('normal',new F(N,3)); g.setAttribute('uv',new F(U,2)); g.setIndex(I); var t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8;
  return new THREE.Mesh(g,new THREE.MeshPhysicalMaterial({color:'#C9C2B8',map:t,roughness:.42,clearcoat:.5,clearcoatRoughness:.10,envMapIntensity:.7}));
}
/* ampoules : sens 1 = une sur deux, qui courent quand ça tourne */
function n3Ampoules(geo,n){ return new THREE.Mesh(geo,new THREE.ShaderMaterial({uniforms:{q:{value:0},v:{value:0},t:{value:0},n:{value:n}},vertexShader:'uniform float n;varying float k;void main(){k=floor(mod(atan(position.x,position.y)/6.28318*n+n,n));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying float k;uniform float q,v,t;void main(){float a=step(abs(mod(k,2.)-q),.5),b=smoothstep(.55,.0,abs(fract(k/8.-t*1.6)-.5)*2.);float l=mix(mix(1.3,6.5,a),mix(.8,9.,b),v);gl_FragColor=vec4(vec3(1.,.70,.36)*l,1.);}'})); }
function n3MonterRoue(boite,svg){
  var liste=ROUE.map(function(r){ return r.emo; }), cle=liste.join(''), sc=N3.sRoue; if(sc&&(sc.fini||sc.toile.perdu||sc.cleR!==cle)){ if(!sc.fini) n3Finir(sc); sc=null; }
  if(!sc){
    var I=N3.info.roue, y0=2.2; sc=N3.sRoue=n3Scene(boite,{y:5.98,h:8.75,l:5.5,p:.030,g:y0,pied:1.42}); sc.cleR=cle; var g=sc.g, M=n3Matiere({mer:true}), O=n3Matiere({}), f=new THREE.Mesh(n3Geo('ro_fixe'),M); f.castShadow=f.receiveShadow=true; g.add(f); g.add(new THREE.Mesh(n3Geo('ro_neon'),n3Lumiere('#F5B841',4)));
    var C=new THREE.Group(); C.position.y=I.zc; g.add(C); var D3=sc.disque=new THREE.Group(); C.add(D3); var q=new THREE.Mesh(n3Quartiers(liste.length),O); q.receiveShadow=true; D3.add(q); D3.add(new THREE.Mesh(n3Geo('ro_fond'),O)); D3.add(sc.emo=n3Emojis(liste)); C.add(sc.amp=n3Ampoules(n3Geo('ro_ampoules'),32));
    var P=sc.aig=new THREE.Group(); P.position.set(I.aig[0],I.aig[2],-I.aig[1]); g.add(P); var a=new THREE.Mesh(n3Geo('ro_aiguille'),O); a.castShadow=true; P.add(a);
    /* le coq d'or du moyeu : le même coq, coulé en or et presque à plat */
    var cq=n3Coq(sc,true); cq.position.set(-.03,-.36,.20); cq.scale.set(.60,.60,.22); C.add(cq); sc.or3=cq;
    /* le quartier gagnant s'allume */
    sc.gag=new THREE.Mesh(new THREE.RingGeometry(.70,1.98,24,1,0,1),new THREE.MeshBasicMaterial({color:'#FFB23E',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending})); sc.gag.position.z=.16; D3.add(sc.gag);
    n3Perchoir(sc,y0+I.top,1.42); sc.ang=0; sc.vit=0; sc.fin3=9; sc.pas3=function(dt,T){ n3PasRoue(sc,dt,T); }; sc.apres3=function(dt,T){ var v=Math.min(1,Math.abs(sc.vit)/9), k=sc.coq; k.rotation.z=Math.sin(T*9)*.10*v; k.tete.rotation.y+=Math.sin(T*13)*.5*v; if(v>.55){ k.ailes[0].rotation.x-=v*.5+Math.sin(T*24)*.35*v; k.ailes[1].rotation.x+=v*.5+Math.sin(T*24)*.35*v; } };
  }
  sc.svg=svg; n3Loger(sc,boite);
}
function n3PasRoue(sc,dt,T){
  var a=sc.ang, n=ROUE.length, pas=2*Math.PI/n; try{ var m=getComputedStyle(sc.svg).transform; if(m&&m!=='none'){ var v=m.match(/matrix\(([^)]+)\)/)[1].split(',').map(Number); a=Math.atan2(v[1],v[0]); } }catch(e){} if(window.__n3Ang!==undefined) a=window.__n3Ang;
  var d=a-sc.ang; d-=Math.round(d/(2*Math.PI))*2*Math.PI; sc.ang=a; sc.disque.rotation.z=-a; var w=d/Math.max(dt,.004); sc.vit+=(w-sc.vit)*Math.min(1,dt*14); var vi=Math.min(1,Math.abs(sc.vit)/7), b=sc.boite, tourne=/elance/.test(b.className), ecl=/secoue/.test(b.className);
  /* l'aiguille claque sur chaque ailette */
  var k=Math.floor(((a%(2*Math.PI))+2*Math.PI)%(2*Math.PI)/pas); if(k!==sc.k3){ if(sc.k3!==undefined&&Math.abs(sc.vit)>.05) sc.claque=(sc.vit>=0?1:-1)*(.16+.20*vi); sc.k3=k; } sc.claque=(sc.claque||0)*Math.pow(.0009,dt); sc.aig.rotation.z=sc.claque;
  var u=sc.amp.material.uniforms; u.v.value+=((tourne?1:0)-u.v.value)*Math.min(1,dt*5); u.t.value=T; u.q.value=Math.floor(T*(ecl||sc.fin3<2.4?7:1.8))%2; if(tourne||ecl||Math.abs(sc.vit)>.05) sc.actif=T+3;
  if(sc.tournait&&!tourne){ sc.fin3=0; var g=Math.floor((((-a)%(2*Math.PI))+2*Math.PI)%(2*Math.PI)/pas); sc.gag.geometry.dispose(); sc.gag.geometry=new THREE.RingGeometry(.70,1.98,20,1,Math.PI/2-(g+1)*pas+.012,pas-.024); n3Gerbe(sc,new THREE.Vector3(0,2.2+N3.info.roue.zc+1.9,.6),46,1.1,['#FFD25A','#FFF0C0','#FF9A4A']); sc.coqE.chant=.01; sc.coqE.peur=0; } sc.tournait=tourne;
  sc.fin3+=dt; if(sc.fin3>2.6&&sc.coqE.chant) sc.coqE.chant=0; sc.gag.material.opacity=sc.fin3<3.2?(.55+.45*Math.sin(T*15))*Math.max(0,1-sc.fin3/3.2)*.75:0; sc.zoom3=1-.05*tb3Doux(Math.min(1,vi*1.3)); sc.sec3=sc.fin3<.35?Math.sin(T*70)*.05*(1-sc.fin3/.35):0;
}

/* ============================================================
   LES MACHINES : un vrai rouleau qui tourne derrière sa vitre.
   Le rouleau de l'interface (.slot) fait foi : on lit où il en est et
   on tourne le cylindre pareil. Une fenêtre pour un tirage, trois pour les rôles.
   ============================================================ */
function n3LireRangees(b){ return [].map.call(b.children,function(r){ var e=r.querySelector('.sl-pe'), a=r.querySelector('.av'), t=r.querySelectorAll('span'), n=t.length?t[t.length-1].textContent:r.textContent; return {e:e?e.textContent:'',a:a?a.textContent:'',c:(r.style.getPropertyValue('--c')||(a&&a.style.backgroundColor)||'#F5B841').trim(),n:n}; }); }
/* le ruban d'ivoire : une ligne par nom */
function n3Ruban(l,centre,mx){
  var H=Math.min(144,Math.floor(Math.min(mx||8192,8192)/Math.max(1,l.length))), W=Math.round(H*4.8), c=document.createElement('canvas'), k=H/144; c.width=W; c.height=H*l.length; var x=c.getContext('2d'); x.fillStyle='#F7EBD2'; x.fillRect(0,0,W,c.height); x.textBaseline='middle';
  l.forEach(function(r,i){ var y=i*H, m=y+H/2; x.fillStyle='rgba(120,78,24,.55)'; x.fillRect(0,y,W,2*k); x.fillStyle='rgba(255,252,240,.9)'; x.fillRect(0,y+2*k,W,2*k);
    var n=r.n.toUpperCase(), tl=66*k, gap=22*k, ic=(r.a||r.e)?84*k:0, mt=W-(ic?ic+gap:0)-112*k; var pol='"Bricolage Grotesque","Arial Narrow",Arial,sans-serif'; x.font='800 condensed '+tl+'px '+pol; var w=x.measureText(n).width; if(w>mt){ tl*=Math.max(.52,mt/w); x.font='800 condensed '+tl+'px '+pol; w=Math.min(mt,x.measureText(n).width); }
    var X=centre?(W-w-(ic?ic+gap:0))/2:54*k; if(r.a){ x.fillStyle=r.c; x.beginPath(); x.arc(X+ic/2,m,ic/2,0,7); x.fill(); x.lineWidth=4*k; x.strokeStyle='#B9802A'; x.stroke(); x.fillStyle='#0B0F1E'; x.textAlign='center'; x.save(); x.font='800 '+46*k+'px "Bricolage Grotesque",Arial,sans-serif'; x.fillText(r.a,X+ic/2,m+3*k); x.restore(); } else if(r.e){ x.textAlign='center'; x.save(); x.font=70*k+'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.fillStyle='#000'; x.fillText(r.e,X+ic/2,m+4*k); x.restore(); }
    x.fillStyle='#141D4A'; x.textAlign='left'; x.fillText(n,X+(ic?ic+gap:0),m+3*k,mt); });
  var t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; t.wrapT=THREE.RepeatWrapping; return t;
}
function n3Rouleau(l,rayon,pas){
  var n=40, P=[],H=[],U=[],I=[],i; for(i=0;i<n;i++){ var t=-1.3+2.6*i/(n-1); [-1,1].forEach(function(s){ P.push(s*l/2,-rayon*Math.sin(t),rayon*Math.cos(t)); H.push(t*rayon/pas,Math.cos(t)); U.push(s*.5+.5); }); if(i<n-1){ var k=i*2; I.push(k,k+2,k+1,k+1,k+2,k+3); } }
  var g=new THREE.BufferGeometry(), F=THREE.Float32BufferAttribute; g.setAttribute('position',new F(P,3)); g.setAttribute('aH',new F(H,2)); g.setAttribute('aV',new F(U,1)); g.setIndex(I); g.computeBoundingSphere();
  return new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{tex:{value:null},n:{value:1},d:{value:0},v:{value:0},lum:{value:1},gg:{value:0}},vertexShader:'attribute vec2 aH;attribute float aV;varying vec3 u;void main(){u=vec3(aV,aH);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    /* le flou de vitesse : on regarde le ruban à plusieurs endroits */
    fragmentShader:'precision highp float;uniform sampler2D tex;uniform float n,d,v,lum,gg;varying vec3 u;void main(){vec3 c=vec3(0.);for(int i=0;i<7;i++){float o=(float(i)/6.-.5)*v;c+=texture2D(tex,vec2(u.x,1.-(u.y+d+o+.5)/n)).rgb;}c/=7.;float s=smoothstep(.50,.98,u.z),b=smoothstep(0.,.035,u.x)*smoothstep(1.,.965,u.x);float el=smoothstep(.5,.0,abs(u.y));c*=mix(.16,1.,s)*mix(.55,1.,b)*vec3(1.05,.99,.90)*lum*1.02;c*=mix(vec3(1.),vec3(1.16,1.0,.66),el*gg);gl_FragColor=vec4(c,1.);}'}));
}
var N3_MACH={ma:{l:2.40,r:1.02,pas:.50,z:[1.92],zt:-.28,h:1.52,cad:{y:4.92,h:6.55,l:4.7,p:.036,g:2.4,pied:1.95}},mb:{l:2.14,r:.62,pas:.50,z:[3.02,1.90,.78],zt:.12,h:.58,cad:{y:5.02,h:7.2,l:4.5,p:.036,g:2.2,pied:1.9}}};
function n3MotMesh(t,taille,large,mat){ var q=n3Mot(t), k=Math.min(taille,large/q.l), m=new THREE.Mesh(q.g,mat); m.scale.setScalar(k); return m; }
function n3MonterMachine(boite,genre,slots,titre,noms){
  var cle=genre+titre+noms.join(), sc=N3.sMach; if(sc&&(sc.fini||sc.toile.perdu||sc.cleM!==cle)){ if(!sc.fini) n3Finir(sc); sc=null; }
  if(!sc){
    var K=N3_MACH[genre], I=N3.info[genre]; sc=N3.sMach=n3Scene(boite,Object.assign({},K.cad)); sc.cleM=cle; sc.genre=genre; var g=sc.g, M=n3Matiere({mer:true}), O=n3Matiere({}), f=new THREE.Mesh(n3Geo(genre+'_fixe'),M); f.castShadow=f.receiveShadow=true; g.add(f); g.add(new THREE.Mesh(n3Geo(genre+'_creux'),O)); sc.fl=new THREE.Mesh(n3Geo(genre+'_fleches'),n3Matiere({})); g.add(sc.fl);
    sc.a1=new THREE.Mesh(n3Geo(genre+'_amp1'),n3Lumiere('#FFD08A',5)); sc.a2=new THREE.Mesh(n3Geo(genre+'_amp2'),n3Lumiere('#FFD08A',2)); g.add(sc.a1); g.add(sc.a2);
    var B=sc.bras=new THREE.Group(); B.position.set(I.bras[0],I.bras[2],-I.bras[1]); B.rotation.x=I.inc; sc.inc=I.inc; var bm=new THREE.Mesh(n3Geo(genre+'_bras'),O); bm.castShadow=true; B.add(bm); g.add(B);
    sc.rl=K.z.map(function(z,i){ var r=n3Rouleau(K.l,K.r,K.pas); r.position.set(0,z,K.zt); g.add(r);
      var v=new THREE.Mesh(new THREE.PlaneGeometry(K.l+.06,K.h),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{a:sc.uCiel.a},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float a;void main(){float x=u.x+u.y*.22;float s=smoothstep(.10,.14,x)*smoothstep(.30,.26,x)*.10+smoothstep(.33,.345,x)*smoothstep(.385,.37,x)*.07+smoothstep(.80,.95,u.y)*.05;gl_FragColor=vec4(vec3(1.,.93,.86)*s*mix(.5,1.,a),1.);}'})); v.position.set(0,z,.808); v.renderOrder=3; g.add(v); return r; });
    var T=n3Matiere({}), t=n3MotMesh(titre,genre==='ma'?.50:.36,genre==='ma'?2.1:2.05,T); t.position.set(0,genre==='ma'?3.12:4.24,.80); g.add(t); T.userData.u.uEc.value=.06;
    if(genre==='mb') noms.forEach(function(n,i){ if(!n) return; var q=n3MotMesh(n,.185,1.7,T); q.position.set(0,K.z[i]+.625,.862); g.add(q); });
    var or=sc.or3=n3Coq(sc,true); or.position.set(-.03,I.h-.02,-.05); or.rotation.y=-.9; or.scale.setScalar(genre==='ma'?.95:.85); g.add(or); sc.coq.visible=false; sc.fin3=9; sc.tir=9; sc.pas3=function(dt,T){ n3PasMachine(sc,dt,T); };
  }
  sc.slots=slots.map(function(s){ var b=s&&s.querySelector('.sl-bande'), o={s:s,b:b,sale:true}; if(b&&window.MutationObserver){ o.mo=new MutationObserver(function(){ o.sale=true; }); o.mo.observe(b,{childList:true}); } return o; }); n3Loger(sc,boite);
}
function n3PasMachine(sc,dt,T){
  var tourne=false, fini=false, mx=sc.r.capabilities.maxTextureSize; sc.slots.forEach(function(o,i){
    var R=sc.rl[i]; if(!R) return; if(!o.b){ R.visible=!!R.material.uniforms.tex.value; return; } var u=R.material.uniforms, c=o.s.className, mini=/mini/.test(c); if(/tourne/.test(c)) tourne=true; if(/fini/.test(c)) fini=true;
    if(o.sale&&o.b.children.length){ o.sale=false; if(u.tex.value) u.tex.value.dispose(); var l=n3LireRangees(o.b); u.tex.value=n3Ruban(l,mini||!!l[0].a,mx); u.n.value=l.length; o.d=undefined; }
    var ty=0; try{ var m=getComputedStyle(o.b).transform; if(m&&m!=='none') ty=Number(m.match(/matrix\(([^)]+)\)/)[1].split(',')[5]); }catch(e){} if(o.essai!==undefined) ty=-o.essai*RANGEE; var d=-ty/RANGEE+(mini?0:1), w=o.d===undefined?0:d-o.d; o.d=d; u.d.value=d; u.v.value+=(Math.min(1.6,Math.abs(w)*.8)-u.v.value)*Math.min(1,dt*20); u.gg.value+=((/fini/.test(c)?.55+.35*Math.sin(T*6):0)-u.gg.value)*Math.min(1,dt*6); u.lum.value=.62+.42*sc.uCiel.a.value+(tourne?.05*Math.sin(T*40):0); });
  if(tourne&&!sc.tournait) sc.tir=0; if(!tourne&&sc.tournait){ sc.fin3=0; n3Gerbe(sc,new THREE.Vector3(0,sc.g.position.y+(sc.genre==='ma'?1.9:2.6),1.),42,.9,['#FFD25A','#FFF0C0','#FF9A4A']); } sc.tournait=tourne; sc.tir+=dt; sc.fin3+=dt; if(tourne||sc.fin3<4) sc.actif=T+2;
  /* le levier : on tire, il remonte en vibrant */
  var t=sc.tir, b=t<.28?tb3Doux(t/.28):t<1.6?Math.exp(-(t-.28)*3.2)*Math.cos((t-.28)*9):0; sc.bras.rotation.x=sc.inc+1.15*b;
  var q=tourne||sc.fin3<2.2?Math.floor(T*(tourne?9:5))%2:Math.floor(T*1.4)%2; sc.a1.material.color.copy(sc.a1.material.userData.c).multiplyScalar(q?6.5:1.2); sc.a2.material.color.copy(sc.a2.material.userData.c).multiplyScalar(q?1.2:6.5);
  sc.fl.material.userData.u.uEc.value=.2+(fini?.5+.5*Math.sin(T*8):.15*Math.sin(T*3)); sc.or3.rotation.y=-.9+(tourne?0:0)+Math.sin(T*.5)*.12+(sc.fin3<1.4?tb3Doux(sc.fin3/1.4)*6.283:0); sc.sec3=tourne?Math.sin(T*63)*.012:0; sc.zoom3=1-(tourne?.03*tb3Doux(Math.min(1,sc.tir)):0);
}
/* chercher les machines de la page et les habiller */
function n3HabillerMachines(){
  var fen=[].slice.call(document.querySelectorAll('.fen-tir')), hote=fen.length?fen[fen.length-1]:document.getElementById('app'); if(!hote) return false;
  var trio=hote.querySelector('.t3s'), s=trio?null:hote.querySelector('.slot'); if(!trio&&!s){ if(N3.sMach&&!N3.sMach.fini&&!document.querySelector('.slot')) n3Finir(N3.sMach); return false; }
  var b=document.createElement('div'); b.className='mach3d'+(trio?' trio':''); b.setAttribute('aria-hidden','true');
  if(trio){
    var L=[].slice.call(trio.querySelectorAll('.t3')), slots=[null,null,null], noms=['','',''], ordre=['Qui commence','Qui distribue','Qui note'];
    L.forEach(function(x,k){ var t=x.querySelector('.t3-t').textContent.trim(), i=ordre.indexOf(t); if(i<0||slots[i]) i=slots.indexOf(null); slots[i]=x.querySelector('.slot'); noms[i]=t; });
    /* un rôle déjà attribué (le vainqueur commence) garde sa fenêtre, avec son nom */
    if(tirage&&tirage.auto&&tirage.auto.length&&!slots[0]&&tirage.roles.commence){ noms[0]='Qui commence'; var f=document.createElement('div'); f.className='slot fini mini'; f.innerHTML='<div class="sl-fen"><div class="sl-bande">'+rangeeNom(tirage.roles.commence)+'</div></div>'; trio.appendChild(f); slots[0]=f; }
    trio.parentNode.insertBefore(b,trio); trio.classList.add('n3-trio'); n3MonterMachine(b,'mb',slots,'Tirage au sort',noms);
  } else {
    var r=s.querySelector('.sl-r'), t=r&&r.querySelector('.av')?'Tirage':/r[oô]le/i.test((hote.querySelector('h2')||{}).textContent||'')?'Rôles':r&&r.classList.contains('pv')?'Pouvoirs':'Tirage'; s.parentNode.insertBefore(b,s); n3MonterMachine(b,'ma',[s],t,[]);
  } return true;
}
