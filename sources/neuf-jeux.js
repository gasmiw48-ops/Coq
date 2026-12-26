/* ============================================================
   LES PETITES SCÈNES : un objet dans une boîte de la page (fruits, table de jeu)
   La roue et les machines, elles, sont des images (nette.js).
   ============================================================ */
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
    if(sc.toile.perdu){ var sal=sc.salle; n3Finir(sc); try{ if(sal) renderEL(); else apresRender3D(); }catch(e){} return; }
    if(sc.toile.hote!==sc||!sc.vu||document.hidden||(!sc.salle&&(ecrTiroir()||mn3Ouvert()||(typeof EL!=='undefined'&&EL.ouvert)))){ der=t; return; }
    var brut=t-der, calme=sc.temps>sc.actif; if(brut<n3Pas(sc,calme)) return; der=t;
    if(!calme&&n3Cadence(sc,brut,true)==='lourd'){ N3.etat='lourd'; n3Finir(sc); try{ if(sc.salle) renderEL(); else render(); }catch(e){} return; }
    try{ n3PasScene(sc,Math.min(.06,brut/1000)); n3Rendre(sc); }catch(e){ if(n3Lache(sc)) return; if(window.console) console.warn('nouvelle 3D',e); N3.etat='non'; n3Finir(sc); try{ if(sc.salle) renderEL(); else render(); }catch(x){} }
  });
}
function n3PasScene(sc,dt){
  sc.temps+=dt; var T=sc.temps; if(sc.cadreSale||!sc.dist){ sc.cadreSale=false; var q3=sc.boite.getBoundingClientRect(); if(q3.width>10&&q3.height>10) n3Cadre(sc,q3.width/q3.height>1.12?2:.5); if(sc.cadre3){ sc.dist=1; sc.cadre3(); } else n3Cadrer(sc); } n3PasCiel(sc,dt,T); if(sc.pas3) sc.pas3(dt,T); if(sc.coq.visible) tb3PasCoq(sc,dt,T); if(sc.apres3) sc.apres3(dt,T); tb3PasParticules(sc,dt); if(sc.camera3) sc.camera3(T); else n3Camera(sc,T);
}
function n3Finir(sc){ if(!sc||sc.fini) return; sc.fini=true; try{ sc.obs.disconnect(); sc.io.disconnect(); }catch(e){} n3Vider(sc); if(N3.sFruit===sc) N3.sFruit=null; if(N3.sSalle===sc) N3.sSalle=null; }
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
