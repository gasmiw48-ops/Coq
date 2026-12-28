/* ============================================================
   LE TIRAGE EN LUMIÈRE (mode table)
   Demandé par Wass le 28 décembre. Avant la première manche, la lumière cherche
   qui distribue, puis qui commence. Avant chaque manche, elle montre qui commence :
   celui qui a gagné la manche d'avant ; à égalité, elle tire au sort entre eux.
   À la mer, un phare sort de l'eau et son faisceau balaie les joueurs. Au stade,
   deux projecteurs du toit se croisent, le tambour roule, la foule monte.
   Le sort ne dépend que de la partie et de la manche : le téléphone et le PC
   montrent la même chose.
   ============================================================ */
/* un tirage qui donne toujours le même résultat pour la même clé */
function n3Sort(cle,l){ var h=5381, i; cle=String(cle); for(i=0;i<cle.length;i++) h=Math.imul(h,33)^cle.charCodeAt(i); h^=h>>>15; h=Math.imul(h,2246822519); h^=h>>>13; h=Math.imul(h,3266489917); h^=h>>>16; return l[(h>>>0)%l.length]; }
/* qui distribue (toute la partie), qui commence cette manche, et parmi qui la lumière cherche */
function lumiereDe(p){
  if(!p||p.fait||!p.joueurs) return null; var l; try{ l=encoreEnJeu(p,p.limite||D.limite); }catch(e){ l=p.joueurs.slice(); } if(l.length<2) return null;
  var n=(p.manches||[]).length, R=p.roles||{}, id=String(p.id||p.debut||''), o={n:n,dis:null,com:null,parmi:l.slice()}, m, s, g, min;
  var com1=[p.commence,R.commence].filter(function(x){ return x&&p.joueurs.indexOf(x)>=0; })[0]||n3Sort(id+'commence',p.joueurs), au=p.joueurs.filter(function(x){ return p.joueurs.length<3||x!==com1; });
  o.dis=R.distribue&&p.joueurs.indexOf(R.distribue)>=0?R.distribue:n3Sort(id+'distribue',au);
  if(!n){ o.com=com1; return o; }
  m=p.manches[n-1]; s=m.scores||{};
  if(m.coq&&Number(s[m.coq])<=0&&l.indexOf(m.coq)>=0){ o.com=m.coq; o.parmi=[o.com]; return o; }
  g=l.filter(function(x){ return s[x]!==undefined&&s[x]!==null&&x!==m.coq; }); if(!g.length) g=l;
  min=Math.min.apply(null,g.map(function(x){ return Number(s[x])||0; })); g=g.filter(function(x){ return (Number(s[x])||0)===min; }); o.parmi=g; o.com=g.length>1?n3Sort(id+'manche'+n,g):g[0]; return o;
}
/* les rôles à afficher : ceux de la partie, et celui qui commence cette manche-ci */
function rolesLumiere(p){ var u=null; try{ u=lumiereDe(p); }catch(e){} if(!u) return p.roles||null; var R=Object.assign({},p.roles||{}); R.distribue=u.dis; R.commence=u.com; return R; }

var N3_LUS={};   /* les tirages déjà vus sur cet écran */
function n3LumiereMaj(sc,data,neuf){
  var u=data.lu, k=u&&data.id+'|'+u.n; if(sc.lum&&(!u||sc.lum.cle!==k)) n3LumiereFin(sc); if(sc.lumV&&(!u||sc.lumV.cle!==k)) sc.lumV=null;
  if(!u||!sc.neuf||N3_LUS[k]){ if(sc.lum) n3LumiereCacher(sc,true); else n3LumiereCacher(sc,false); return; } if(sc.lent||neuf&&u.n>0){ N3_LUS[k]=1; n3LumiereCacher(sc,false); return; }   /* la table s'ouvre en pleine partie : pas de tirage en retard */
  if(!sc.lumV) sc.lumV={cle:k,u:u,t:sc.temps+(neuf?2.7:.9),lim:sc.temps+16}; n3LumiereCacher(sc,true);
}
var N3_LUM_EMO=/[\u25B6\uFE0F]|\u{1F0CF}/gu;
function n3LumiereCacher(sc,oui){
  document.body.classList.toggle('tirage-lum',!!oui); Object.keys(sc.cols).forEach(function(k){ var c=sc.cols[k], j=c.j; if(!j) return; if(oui&&j.b0===undefined){ j.b0=j.b; j.b=String(j.b||'').replace(N3_LUM_EMO,'').trim(); if(j.b!==j.b0) tb3Face(c); } else if(!oui&&j.b0!==undefined){ var ch=j.b!==j.b0; j.b=j.b0; delete j.b0; if(ch) tb3Face(c); } });
}
/* rien d'autre ne bouge : les scores sont posés, les défaites finies, les cartes de pouvoir rangées */
function n3LumiereCalme(sc){
  if(sc.cartes.length||sc.file.length||sc.drame||sc.feteN||sc.boum||(sc.perdus&&sc.perdus.length)||(sc.perduF&&sc.perduF.length)||(sc.finT||0)>sc.temps||sc.focus||sc.main) return false;
  return !Object.keys(sc.cols).some(function(k){ var c=sc.cols[k]; return c.dep||c.crise>0||c.tc<c.duree; });
}
function n3LumierePas(sc,dt){
  var V=sc.lumV, L=sc.lum; if(V&&!L&&sc.temps>V.t&&n3LumiereCalme(sc)&&(sc.finsOk||n3DecorDe(sc)!=='mer'||sc.temps>V.lim)){ sc.lumV=null; N3_LUS[V.cle]=1; n3LumiereDebut(sc,V); L=sc.lum; }
  var but=L&&!L.fini?L.noir:0; if(L||sc.noir>0){ sc.noir=(sc.noir||0)+(but-(sc.noir||0))*Math.min(1,dt*(but?2.8:2.2)); if(sc.noir<.004&&!but) sc.noir=0; }
  if(!L) return; L.t+=dt; if(L.fini&&!L.montre){ L.montre=1; n3LumiereCacher(sc,false); } sc.actif=Math.max(sc.actif,sc.temps+2);
  try{ n3LumiereActe(sc,L,dt); }catch(e){ if(window.console) console.warn('tirage en lumière',e); L.fini=true; }
  if(L.fini&&(L.sort=(L.sort||0)+dt)>1.6) n3LumiereRanger(sc);
}
/* un toucher sur l'écran passe le tirage */
function n3LumiereFin(sc){ sc.lumV=null; n3LumiereCacher(sc,false); if(sc.lum&&!sc.lum.fini){ sc.lum.fini=true; n3LumiereDire(sc,null); } }
function n3LumiereRanger(sc){ var L=sc.lum; sc.lum=null; n3LumiereDire(sc,null); if(sc.phare) sc.phare.visible=false; if(sc.lumCartes) sc.lumCartes.visible=false; if(L&&L.ballon) L.ballon.visible=false; if(sc.sp) sc.sp.forEach(function(q){ q.w=0; q.o=null; }); sc.noir=0; sc.lumF=0; }

function n3LumiereDebut(sc,V){
  if(!V.u.n) n3TexDos();
  var u=V.u, vite=typeof rapide==='function'&&rapide(), ids=u.parmi.filter(function(id){ return sc.cols[id]; }), A=[]; if(!sc.cols[u.com]) return;
  if(!u.n&&sc.cols[u.dis]) A.push({r:'dis',id:u.dis,l:sc.ordre.filter(function(id){ return sc.cols[id]&&!sc.cols[id].mort; }),mot:'distribue'}); A.push({r:'com',id:u.com,l:u.n?ids:sc.ordre.filter(function(id){ return sc.cols[id]&&!sc.cols[id].mort; }),mot:u.n?'commence la manche '+(u.n+1):'commence',sort:u.n&&ids.length>1});
  sc.lum={cle:V.cle,t:0,i:0,A:A,noir:.975,vite:vite?.6:1,mer:n3DecorDe(sc)==='mer',a:null}; sc.sp=[0,1].map(function(){ return {x:.5,y:.5,r:[.2,.3],w:0,c:[1,1,1],o:null}; }); if(sc.lum.mer) n3Phare(sc);
}
/* ce que la lumière éclaire : une colonne, vue d'ici (x, y de 0 à 1 ; rayons en parts de la hauteur) */
function n3LumiereLieu(sc,id){
  var c=sc.cols[id], g=c.G.position, C=sc.cam, v=sc.v3, a, h, b, d; C.updateMatrixWorld(); C.matrixWorldInverse.copy(C.matrixWorld).invert();
  v.set(g.x,g.y+TB3_S+sc.hp+.30,g.z).project(C); a=(v.x+1)/2; h=(v.y+1)/2; v.set(g.x,g.y+.10,g.z+TB3_P/2).project(C); b=(v.y+1)/2; v.set(g.x+TB3_L*.5,g.y+TB3_H*.5,g.z+TB3_P/2).project(C); d=Math.abs((v.x+1)/2-a);
  return {x:a,y:(h+b)/2,r:[d*sc.w/sc.h*1.22,(h-b)/2*1.16],bas:b,haut:h};
}
/* le chemin de la lumière : de voisin en voisin, et retour, jusqu'à celui qui est choisi */
function n3LumiereChemin(sc,A){
  var rangs=sc.rangs||1, o=sc.ordre, l=o.filter(function(id){ return A.l.indexOf(id)>=0; }), par=Math.ceil(o.length/rangs), n, k, S=[];
  l.sort(function(x,y){ var a=o.indexOf(x), b=o.indexOf(y), ra=Math.floor(a/par), rb=Math.floor(b/par); return ra-rb||(ra%2?b-a:a-b); }); n=l.length; if(n<2) return [A.id];
  var suite=function(i){ var q=i%(2*(n-1)); return l[q<n?q:2*(n-1)-q]; }; for(k=0;k<200;k++){ S.push(suite(k)); if(k>=Math.max(8,2*n-1)&&suite(k)===A.id) break; } return S;
}
var N3_LUM={mer:[1.10,.90,.56],froid:[.80,.92,1.16],or:[1.16,.90,.46]};
function n3LumiereActe(sc,L,dt){
  var A=L.A[L.i], sp=sc.sp, P=L.t, e, u, k, i, f, x, y, X, c, mix=function(q,v,r){ return q+(v-q)*r; }; if(L.fini||!A){ L.fini=true; sp.forEach(function(q){ q.w=mix(q.w,0,Math.min(1,dt*4)); }); sc.lumF=mix(sc.lumF||0,0,Math.min(1,dt*4)); n3PharePas(sc,L,dt); return; }
  /* l'entrée : la nuit tombe, le phare sort de l'eau ou les projecteurs s'allument */
  if(!L.pret){ sc.lumF=mix(sc.lumF||0,.15,Math.min(1,dt*2)); n3PharePas(sc,L,dt); if(L.mer){ if(P<1.45*L.vite) return; } else { if(!L.c1&&P>.45){ L.c1=1; n3LumiereSon('clac'); } if(!L.c2&&P>.72){ L.c2=1; n3LumiereSon('clac'); } if(P<.95*L.vite) return; } L.pret=1; L.t=P=0; if(L.mer) n3LumiereSon('corne'); }
  if(!A.S){ A.S=n3LumiereChemin(sc,A); A.d=(A.S.length>1?(L.i?2.5:3.2):1.05)*L.vite; A.h=(A.r==='dis'?2.9:2.35)*Math.max(.75,L.vite); A.k=-1; if(!L.mer&&A.S.length>1) n3LumiereSon('roule',A.d); if(L.i){ n3LumiereDire(sc,null); L.noir=.975; } }
  u=Math.min(1,P/A.d); f=(A.S.length-1)*(1-Math.pow(1-u,2.25)); i=Math.min(A.S.length-1,Math.floor(f)); k=f-i; k=k*k*(3-2*k);
  x=n3LumiereLieu(sc,A.S[i]); y=n3LumiereLieu(sc,A.S[Math.min(A.S.length-1,i+1)]); X={x:mix(x.x,y.x,k),y:mix(x.y,y.y,k),r:[mix(x.r[0],y.r[0],k),mix(x.r[1],y.r[1],k)]}; var pose=u>=1, r=Math.min(1,dt*(L.i||L.vu?16:60)); L.vu=1;
  if(Math.round(f)!==A.k){ A.k=Math.round(f); if(!pose&&A.S.length>1){ n3LumiereSon('tic'); c=sc.cols[A.S[A.k]]; if(c) c.pulse=Math.max(c.pulse||0,.45); } }
  var coul=pose?N3_LUM.or:L.mer?N3_LUM.mer:N3_LUM.froid, gr=pose?1.10+.03*Math.sin(P*5):1;
  /* la première lumière suit le chemin ; la deuxième, au stade, arrive de l'autre côté et la rejoint */
  var Q=X; if(!L.mer&&!pose&&A.S.length>1){ var n2=A.S.length-1-Math.min(A.S.length-1,f), i2=Math.floor(n2), k2=n2-i2; k2=k2*k2*(3-2*k2); var a2=n3LumiereLieu(sc,A.S[i2]), b2=n3LumiereLieu(sc,A.S[Math.min(A.S.length-1,i2+1)]), j=Math.pow(u,6); Q={x:mix(mix(a2.x,b2.x,k2),X.x,j),y:mix(mix(a2.y,b2.y,k2),X.y,j),r:X.r}; }
  [X,Q].forEach(function(z,q){ var s=sp[q], w=q&&L.mer&&!pose?0:pose?1.12:.98; s.x=mix(s.x,z.x,r); s.y=mix(s.y,z.y+(pose?z.r[1]*.05:0),r); s.r=[mix(s.r[0],z.r[0]*gr,r),mix(s.r[1],z.r[1]*gr,r)]; s.w=mix(s.w,w*(q?.72:1),Math.min(1,dt*7)); s.c=s.c.map(function(v,h){ return mix(v,coul[h],Math.min(1,dt*6)); }); });
  sc.lumF=mix(sc.lumF||0,pose?.10:.19,Math.min(1,dt*4)); n3PharePas(sc,L,dt);
  if(pose&&!A.dit){ A.dit=P; c=sc.cols[A.id]; c.pulse=1.6; sc.secousse=Math.max(sc.secousse,.12); n3LumiereDire(sc,A); n3LumiereSon(A.r==='dis'?'distribue':L.mer?'commence':'sifflet'); if(!L.mer) n3FinSon('foule');
    var g=c.G.position; if(g.y<2) tb3Impact(sc,g.x,g.z,A.r==='dis'?.7:1.1); n3Etincelles(sc,sc.v3.set(g.x,g.y+TB3_S+sc.hp*.6,g.z+TB3_P*.5).clone(),26,4.2,[4.2,3.0,1.1],1.0); if(A.r==='dis') n3Distribuer(sc,L,A.id); }
  if(A.r==='dis'&&pose) L.noir=mix(L.noir,P-A.dit>.25&&P-A.dit<2.2?.62:.975,Math.min(1,dt*4));   /* la lumière s'ouvre pour qu'on voie les cartes arriver */
  n3DistribuerPas(sc,L,dt); if(A.dit) n3LumierePlacer(sc,A);
  if(pose&&P-A.dit>A.h){ L.i++; L.t=0; if(L.i>=L.A.length){ L.fini=true; n3LumiereDire(sc,null); n3LumiereCacher(sc,false); } }
}

/* ---------- le phare ---------- */
function n3Phare(sc){
  var m=sc.phare; if(!m&&N3.geo.phare===undefined) try{ n3Geo('phare'); }catch(e){} if(!m){ try{ m=sc.phare=new THREE.Mesh(n3Geo('phare'),n3Matiere({})); }catch(e){ return; } m.frustumCulled=false; m.castShadow=false; sc.monde.add(m); }
  m.visible=true; sc.phareY=0; n3PhareLieu(sc);
}
/* derrière les joueurs, à gauche : sa lanterne se place toujours en haut de l'image, à la même place */
function n3PhareLieu(sc){
  var m=sc.phare, C=sc.cam, L=sc.libre, Z=-9, o=C.position, v=sc.phV||(sc.phV=new THREE.Vector3()), debout=sc.w/sc.h<1; if(!m||!L) return; C.updateMatrixWorld();
  v.set((L.x+L.w*(debout?.50:.10))/sc.w*2-1,1-(L.y+L.h*(debout?.045:.13))/sc.h*2,.5).unproject(C).sub(o); v.multiplyScalar((Z-o.z)/v.z).add(o); var k=Math.max(.45,Math.min(2.2,(v.y+.3)/7.08)); m.scale.setScalar(k); m.position.set(v.x,-.3-(1-(sc.phareY||0))*7.8*k,Z); m.rotation.y=.35;
}
function n3PharePas(sc,L,dt){
  var m=sc.phare, sp=sc.sp, v; if(!L.mer||!m||!m.visible) return; var vise=L.fini?0:1, av=sc.phareY||0; sc.phareY=av+(vise-av)*Math.min(1,dt*(L.fini?2.2:3.4)); n3PhareLieu(sc);
  if(!L.plouf&&L.t>.18){ L.plouf=1; n3GerbeEau(sc,m.position.x,Math.min(-3.4,m.position.z+3),1.7); tb3Son('plouf'); }
  v=sc.v3.set(m.position.x,m.position.y+7.08*m.scale.y,m.position.z).project(sc.cam); if(sp){ sp[0].o={x:(v.x+1)/2,y:(v.y+1)/2,l:sc.phareY>.9&&!L.fini?1:0}; sp[1].o={x:sp[0].o.x,y:sp[0].o.y,l:0}; }
}

/* ---------- celui qui distribue : ses cartes partent vers les autres ---------- */
function n3TexDos(){
  if(N3.tex.dosTable) return N3.tex.dosTable; var c=document.createElement('canvas'), x, t, im=new Image(); c.width=292; c.height=422; x=c.getContext('2d'); t=N3.tex.dosTable=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; t.garde=true;
  function carte(){ x.clearRect(0,0,292,422); arrondi(x,1,1,290,420,26); x.fillStyle='#FBF2DE'; x.fill(); x.save(); arrondi(x,10,10,272,402,20); x.clip(); x.fillStyle='#141B45'; x.fillRect(0,0,292,422); if(im.naturalWidth) x.drawImage(im,8,8,276,406); x.restore(); t.needsUpdate=true; }
  carte(); im.onload=carte; im.src=N3_FI['dos.webp']||'3d/dos.webp'; return t;
}
function n3Distribuer(sc,L,id){
  var autres=sc.ordre.filter(function(x){ return x!==id&&sc.cols[x]&&!sc.cols[x].mort; }), M=sc.lumCartes, a=sc.cols[id].G.position, l=[], k, n=4; if(!autres.length) return;
  if(!M){ M=sc.lumCartes=new THREE.InstancedMesh(new THREE.PlaneGeometry(.50,.70),new THREE.MeshBasicMaterial({map:n3TexDos(),color:new THREE.Color(1.7,1.6,1.5),transparent:true,alphaTest:.4,side:THREE.DoubleSide}),40); M.frustumCulled=false; M.renderOrder=6; sc.monde.add(M); }
  for(k=0;k<n;k++) autres.forEach(function(x,i){ var b=sc.cols[x].G.position; l.push({t:-(k*autres.length+i)*.055-.12,a:new THREE.Vector3(a.x,a.y+TB3_S+.35,a.z+TB3_P*.5+.35),b:new THREE.Vector3(b.x+(k-1.5)*.36,b.y+.16,b.z+TB3_P*.5+.30),r:Math.random()*2-1}); });
  L.vol=l.slice(0,40); M.count=L.vol.length; M.visible=true; L.bruit=0;
}
function n3DistribuerPas(sc,L,dt){
  var M=sc.lumCartes, m=sc.m4, q=sc.q, s=sc.un, p=sc.v3, vus=0; if(!L.vol||!M) return;
  L.vol.forEach(function(c,i){ c.t+=dt; var u=c.t/.52, k=tb3Doux(u), f=Math.max(0,1-Math.max(0,c.t-1.25)/.45), e=u<=0?.0001:Math.min(1,u*5)*f+.0001; if(u<1.02&&u>0&&!c.son){ c.son=1; if(sc.temps-(L.bruit||0)>.075){ L.bruit=sc.temps; n3LumiereSon('carte'); } } if(f>0) vus++;
    p.lerpVectors(c.a,c.b,k); p.y+=Math.sin(Math.PI*Math.max(0,Math.min(1,u)))*1.15; sc.e.set(-.30-.5*(1-k),c.r*.25+(1-k)*c.r*7,c.r*.12+(1-k)*4*c.r); m.compose(p,q.setFromEuler(sc.e),s.set(e,e,e)); M.setMatrixAt(i,m); }); sc.un.set(1,1,1); M.instanceMatrix.needsUpdate=true; if(!vus){ L.vol=null; M.visible=false; }
}

/* ---------- les mots, écrits dans la page : ils restent nets et clairs quand tout est noir ---------- */
function n3LumiereDire(sc,A){
  var h=sc.canvas.parentNode, d=h&&h.querySelector('.lum-dit'), c; if(!h) return; if(!A){ if(d){ d.classList.add('part'); setTimeout(function(){ if(d.parentNode) d.parentNode.removeChild(d); },320); } return; } if(d) d.parentNode.removeChild(d);
  c=sc.cols[A.id]; d=document.createElement('div'); d.className='lum-dit'; d.setAttribute('role','status'); d.innerHTML='<b style="--c:'+c.j.c+'">'+esc(c.j.n)+'</b><span>'+esc(A.mot)+'</span>'+(A.sort?'<i>à égalité, tirage au sort</i>':''); h.appendChild(d); A.el=d; n3LumierePlacer(sc,A);
}
/* sous sa colonne ; s'il n'y a pas la place, au-dessus de son nom */
function n3LumierePlacer(sc,A){
  var d=A.el, Z=sc.libre, q, W, H, x, y; if(!d||!d.parentNode||!Z) return; q=n3LumiereLieu(sc,A.id); W=d.offsetWidth; H=d.offsetHeight; x=Math.max(Z.x+W/2+8,Math.min(Z.x+Z.w-W/2-8,q.x*sc.w)); y=(1-q.bas)*sc.h+10; if(A.dessus===undefined){ var ar=document.getElementById('arb-tb'), ra=ar&&ar.getBoundingClientRect(), rs=sc.canvas.getBoundingClientRect(); A.dx=0; if(ra&&ra.width&&y+H>ra.top-rs.top&&y<ra.bottom-rs.top&&x-W/2-8<ra.right-rs.left&&x+W/2>ra.left-rs.left) A.dx=ra.right-rs.left+8+W/2-x; x+=A.dx; A.dessus=y+H>Math.min(sc.h,Z.y+Z.h+46)-6; var bt=document.querySelector('[data-tb-noter]'), rb=bt&&bt.getBoundingClientRect(), rc=sc.canvas.getBoundingClientRect(); if(rb&&rb.width&&x+W/2+8>rb.left-rc.left&&x-W/2-8<rb.right-rc.left&&y+H+14>rb.top-rc.top) A.dessus=true; } else if(!A.dessus) x+=A.dx||0; if(A.dessus){ y=(1-q.haut)*sc.h-H-4; if((sc.rangs||1)>1&&Object.keys(sc.cols).some(function(k){ var g=sc.cols[k].G.position, m=sc.cols[A.id].G.position; return k!==A.id&&g.y>m.y+.5&&Math.abs(g.x-m.x)<TB3_L; })) y+=H+Math.max(4,((q.haut-q.bas)*sc.h*.30-H)/2); x=Math.max(Z.x+W/2+8,Math.min(Z.x+Z.w-W/2-8,q.x*sc.w)); } y=Math.max(Z.y,Math.min(sc.h-H-6,y)); d.style.transform='translate('+Math.round(x-W/2)+'px,'+Math.round(y)+'px)';
}
/* la caméra recule un peu et garde le phare dans l'image, puis s'approche de celui qui est choisi */
function n3LumiereVue(sc,B){
  var L=sc.lum, A=L.A[L.i], c=A&&A.dit&&sc.cols[A.id], q=c&&c.G.position, d=L.mer?1.10:1.05; if(L.fini) return B;
  return q?{x:B.x+(q.x-B.x)*(A.r==='dis'?0:.07),y:B.y+(L.mer?.25:.1)+(q.y+TB3_S-B.y)*(A.r==='dis'?0:.08),z:B.z,d:B.d*(A.r==='dis'?d:d-.035),pit:B.pit,yaw:0,ox:B.ox,oy:B.oy}:{x:B.x,y:B.y+(L.mer?.55:.25),z:B.z,d:B.d*d,pit:B.pit,yaw:0,ox:B.ox,oy:B.oy};
}
/* des sons doux : bois, peau, corne de brume */
function n3LumiereSon(n,d){
  try{ if(typeof sonAilleurs==='function'&&sonAilleurs()) return; if(typeof sonOk!=='undefined'&&!sonOk) return; reveillerAudio(); if(!audio) return; var i, m;
    if(n==='tic') note(520,.045,'triangle',.07);
    else if(n==='carte'){ souffle(.055,.11); }
    else if(n==='clac'){ note(95,.10,'sine',.30); souffle(.05,.16); }
    else if(n==='corne'){ glisse(112,104,1.5,'sine',.22); glisse(168,157,1.5,'triangle',.07); glisse(224,209,1.4,'sine',.05); }
    else if(n==='roule'){ m=Math.round((d||3)/.062); for(i=0;i<m;i++) note(104+Math.random()*10,.055,'sine',.05+.13*i/m,i*.062); }
    else if(n==='distribue'){ [392,523].forEach(function(f,k){ note(f,.32,'triangle',.13,k*.11); }); note(98,.4,'sine',.28); }
    else if(n==='commence'){ [392,523,659].forEach(function(f,k){ note(f,.42,'triangle',.13,k*.12); }); note(98,.55,'sine',.30); }
    else if(n==='sifflet'){ [0,.09,.18,.27].forEach(function(t){ note(1480,.085,'sine',.045,t); note(1510,.085,'sine',.035,t); }); note(98,.5,'sine',.32,.05); }
  }catch(e){} }
