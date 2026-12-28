/* ============================================================
   LES CARTES SPÉCIALES : UNE ANIMATION CHACUNE (28 décembre)
   Roi noir : une couronne tombe du ciel sur le joueur. Dame : une loupe glisse jusqu'à la carte
   regardée. Valet : les deux cartes se croisent en laissant une traînée. Étoile : elle file sur le
   joueur, qui gèle jusqu'à ce qu'il ait passé son tour. Joker : la carte fait défiler les figures.
   Coq : un coq atterrit au milieu de la table et chante. Victoire : la couronne et un feu d'artifice.
   Les formes sont dans 3d/effets.bin (refonte3d/effets.py). Sans elles, ou en mouvements réduits,
   on garde les étincelles d'avant : rien ne casse.
   ============================================================ */
var FX_OR=['#FFD25A','#FFF0C0','#FF9A4A'], FX_BLEU=['#1E8CFF','#6FC4FF','#0A4BFF'], FX_ROUGE=['#FF3A1E','#FF9A4A','#E01010'], FX_GLACE=['#8FDCFF','#E6FAFF','#4FB4FF'], FX_FETE=[['#FFD25A','#FFF3C8'],['#FF5A6E','#FFC2C8'],['#4FC3FF','#D6F1FF'],['#5BE3A0','#DBFFEC'],['#C58BFF','#F0DEFF']];
function fxPret(){ return !!(N3.f&&N3.f.couronne&&N3.f.loupe&&N3.f.etoile&&N3.f.glace); }
function n3ChargerEffets(){ return N3.effets||(N3.effets=n3Paquet('effets.bin').then(function(){ return true; },function(){ N3.effets=null; return false; })); }

/* la table est là : les formes arrivent après, sans gêner le début */
function fxVenir(sc){
  if(sc.fx||sc.lent) return; sc.fx={l:[],gel:{},ok:false};
  (fxPret()?Promise.resolve(true):n3ChargerEffets()).then(function(ok){ if(ok) setTimeout(function(){ if(!sc.fini) fxAtelier(sc); },250); });
}
function fxAtelier(sc){
  var F=sc.fx; function forme(n,m){ var o=new THREE.Mesh(n3Geo(n),m); o.visible=false; o.castShadow=true; o.frustumCulled=false; sc.monde.add(o); return o; }
  try{
    F.mat=n3Matiere({}); F.matE=n3Matiere({}); F.matE.userData.u.uEc.value=.22; F.matG=n3FruitVerre(sc); F.matG.fragmentShader=F.matG.fragmentShader.replace('vC.a*1.6','vC.a*.72'); F.couronne=forme('couronne',F.mat); F.etoile=forme('etoile',F.matE); F.loupe=forme('loupe',F.mat);
    F.loupe.add(F.verre=new THREE.Mesh(new THREE.CircleGeometry(.352,40),new THREE.MeshBasicMaterial({color:'#CFEFFF',transparent:true,opacity:.17,depthWrite:false})));
    F.halo=new THREE.Sprite(new THREE.SpriteMaterial({map:tb3Halo('#FFFFFF'),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending})); F.halo.visible=false; sc.monde.add(F.halo);
    F.heros=fxHeros(sc);
    if(sc.toile.hote===sc&&sc.post){ sc.r.setRenderTarget(sc.post.im); sc.r.compile(sc.scene,sc.cam); sc.r.setRenderTarget(null); } F.ok=true;
  }catch(e){ F.ok=false; if(window.console) console.info('animations des cartes',e&&e.message||e); }
}
/* un coq de plus, prêt à sauter sur la table avec l'écharpe de celui qui coque */
function fxHeros(sc){
  var q=n3Coq(sc), d=N3.f.coq_corps, P=d.piv, pc=P[d.noms.indexOf('cou')], pt=P[d.noms.indexOf('tete')], m=n3Matiere({}), ec=new THREE.Mesh(n3Geo('sa_echarpe'),m), cr=new THREE.Mesh(n3Geo('sa_couronne'),sc.matB), G=new THREE.Group();
  ec.position.set(-pc[0],-pc[1],-pc[2]); q.cou.add(ec); cr.scale.setScalar(.60); cr.position.set(.222-pt[0],1.085-pt[1],-pt[2]); cr.rotation.z=-.10; q.tete.add(cr); q.matEc=m; q.cour=cr; G.add(q); G.q=q; G.visible=false; sc.monde.add(G); return G;
}

/* ---------- les effets en cours ---------- */
/* q : la forme qu'il occupe ; un nouvel effet avec la même forme finit l'ancien */
function fxLancer(sc,o){
  var F=sc.fx; F.l=F.l.filter(function(x){ if(o.q&&x.q===o.q){ if(x.fin) x.fin(); return false; } return true; }); o.t=0; F.l.push(o); sc.actif=Math.max(sc.actif,sc.temps+o.d+.8);
}
function fxPas(sc,dt,T){
  var F=sc.fx, k; if(!F){ if(!sc.lent&&T>1.1) fxVenir(sc); return; } if(!F.ok) return;
  if(F.l.length){ sc.vol=true; F.l=F.l.filter(function(o){ var a=o.t; o.t+=dt; try{ o.pas(o.t,dt,a); }catch(e){ if(window.console) console.warn('animation',e); o.t=1e3; } if(o.t<o.d) return true; if(o.fin) o.fin(); return false; }); }
  for(k in F.gel) fxGelPas(sc,F.gel[k],dt,T);
}
/* où ça tombe, et à quelle taille : une part de la largeur de l'écran */
/* vue assise, ma main est debout devant moi : ce qui me vise vient devant mes cartes */
function fxLieu(sc,id){
  if(sc.aer||sc.adv[id]) return fxSol(sc,id); var P=new THREE.Vector3(), n=0, k, e, c=sc.cam.position; for(k in sc.c){ e=sc.c[k]; if(e.lieu==='main'&&e.slot&&e.slot.split(':')[0]===id){ P.add(e.but?e.but.p:e.p); n++; } } if(!n) return fxSol(sc,id);
  P.multiplyScalar(1/n); return P.add(c.clone().sub(P).normalize().multiplyScalar(.62));
}
function fxSol(sc,id){ var A=sc.adv[id]; if(sc.aer) return A?new THREE.Vector3(A.ch.x,SA.Y,A.ch.z):new THREE.Vector3(0,SA.Y,sc.moi.z); return A?new THREE.Vector3(A.ch.x,SA.Y,A.ch.z):new THREE.Vector3(sc.moi.x,SA.Y,sc.moi.z-.5); }
function fxTaille(sc,z,part){ return sc.aer?part*(sc.tel?1:.52)*2*saHautX(sc.vueH,z):part*3.2; }
/* vue d'en haut, un objet debout se penche en arrière pour qu'on le voie de trois quarts */
function fxPenche(sc){ return sc.aer?-(sc.vueH.ph-.66):0; }
function fxSecouer(sc,P,f){ sc.sec=Math.max(sc.sec||0,f); sc.ondeT=0; sc.onde.position.set(P.x,P.y-SA.Y+.03,P.z); }
/* un souffle de lumière qui reste derrière */
function fxLueur(sc,p,c,s,vie){ var k=sc.fxC||(sc.fxC=new THREE.Color()); k.set(c); tb3Fume(sc,{x:p.x,y:p.y-.06,z:p.z,vx:0,vy:0,vz:0,s0:s,s1:s*.35,vie:vie,a:.55,c0:[k.r,k.g,k.b],c1:[k.r*.6,k.g*.6,k.b*.6],add:1}); }
function fxPoudre(sc,p,n,f,cs,g,vie){ if(sc.lent) return; for(var i=0;i<n;i++){ var a=Math.random()*6.283, u=Math.random()*2-1, k=Math.sqrt(1-u*u), v=tb3Alea(.4,1)*f; n3Goutte(sc,p.x,p.y,p.z,Math.cos(a)*k*v,u*v,Math.sin(a)*k*v,tb3Alea(.016,.042),new THREE.Color(cs[Math.floor(Math.random()*cs.length)]).multiplyScalar(1.9),g===undefined?3:g,tb3Alea(.5,1)*(vie||1)); } }
/* les cartes d'un joueur sautent sous le choc */
function fxSaut(sc,id,h){ var k, e; for(k in sc.c){ e=sc.c[k]; if(e.slot&&e.slot.split(':')[0]===id&&e.lieu==='main'){ e.fx={k:'saut',t:-Math.abs(e.p.x-fxSol(sc,id).x)*.04,d:.55,h:h||.34}; } } }

/* ---------- LE ROI NOIR ---------- */
function fxRoi(sc,id){
  var c=sc.fx.couronne, P=fxLieu(sc,id), E=fxTaille(sc,P.z,id===EL.moi?.34:.30)/1.10, pe=fxPenche(sc), tc=.48; P.y+=.03;
  fxLancer(sc,{q:'couronne',d:2.05,pas:function(t,dt,a){
    var u=Math.min(1,t/tc), v=Math.max(0,t-tc), y=u<1?5.2*(1-u*u):Math.abs(Math.sin(v*8.6))*.55*Math.exp(-v*4.4), s=t>1.62?1-saDoux((t-1.62)/.43):Math.min(1,.4+t*3), am=Math.exp(-v*3.6);
    c.visible=true; c.position.set(P.x,P.y+y+(t>1.62?(t-1.62)*1.6:0),P.z); c.scale.set(E*s*(1+.22*am*(v>0?Math.max(0,Math.cos(v*17)):0)),E*s*(1-.24*am*(v>0?Math.max(0,Math.cos(v*17)):0)),E*s); c.rotation.set(pe+Math.sin(v*8.6)*.20*am*(v>0?1:0),(1-u)*6.5+.35,(1-u)*.7+Math.cos(v*7.4)*.16*am*(v>0?1:0));
    if(n3Quand(a,t,tc)){ fxSecouer(sc,fxSol(sc,id),1.25); fxPoudre(sc,new THREE.Vector3(P.x,P.y+.2,P.z),54,5.2,FX_OR,7,1.5); fxSaut(sc,id,.42); saSon('couronne'); var A=sc.adv[id]; if(A) A.e.honte=1; }
  },fin:function(){ c.visible=false; }});
}

/* ---------- LES DAMES : la loupe ---------- */
function fxDame(sc,r){
  var L=sc.fx.loupe, V=sc.fx.verre, e=sc.c[r.u], D=saLieu(sc,'defausse'), P, E, ph=sc.aer?sc.vueH.ph*.92:0, tour; if(!e||r.par===EL.moi) return; /* celui qui regarde a déjà la carte devant lui */
  P=(e.but?e.but.p:e.p).clone(); E=Math.max(.62,(e.but?e.but.s:e.s))*(sc.aer?1.30:1.5); saSon('loupe');
  fxLancer(sc,{q:'loupe',d:1.95,pas:function(t,dt,a){
    var u=saDoux(Math.min(1,t/.62)), s=Math.min(1,t/.22)*(t>1.68?1-saDoux((t-1.68)/.27):1), w=Math.max(0,Math.min(1,(t-.62)/.2)), an=(t-.62)*4.6, x=P.x+Math.cos(an)*.10*E*w, z=P.z+Math.sin(an)*.10*E*w;
    L.visible=true; L.position.set(D.x+(x-D.x)*u,D.y+(P.y+.30*E-D.y)*u+Math.sin(Math.PI*u)*1.1,D.z+(z-D.z)*u); L.scale.setScalar(E*s); L.rotation.set(-ph,0,-.55+Math.sin(t*3)*.05+(1-u)*1.4); V.material.opacity=.15+.30*Math.max(0,Math.sin((t-.7)*5.2))*w;
    if(n3Quand(a,t,.66)){ fxPoudre(sc,P.clone().add(new THREE.Vector3(0,.2,0)),16,2.0,['#CFEFFF','#FFFFFF','#FFE9B0'],2,.9); saSon('ting'); }
  },fin:function(){ L.visible=false; }});
}

/* ---------- LES VALETS : les deux cartes se croisent ---------- */
function fxValet(sc,ech,noir){
  var l=(ech.u||[]).map(function(u){ return sc.c[u]; }).filter(Boolean); if(l.length<2) return; var cs=noir?FX_BLEU:FX_ROUGE; saSon('vent');
  l.forEach(function(e,i){ if(e.a){ e.a.d=1.05; e.a.t=-.05; e.a.arc=(sc.aer?1.25:.75); } e.fx={k:'valet',t:0,d:1.12,sens:i?1:-1,cs:cs,o:0}; });
  fxLancer(sc,{q:'valet',d:1.25,pas:function(t,dt,a){ if(n3Quand(a,t,1.08)){ l.forEach(function(e){ fxPoudre(sc,e.p.clone().add(new THREE.Vector3(0,.1,0)),22,3.2,cs,4,.9); }); if(sc.aer) fxSecouer(sc,l[0].p,.35); else sc.sec=Math.max(sc.sec||0,.35); } }});
}

/* ---------- L'ÉTOILE : elle file, il gèle ---------- */
function fxEtoile(sc,id,apres){
  var s=sc.fx.etoile, H=sc.fx.halo, D=saLieu(sc,'defausse'), P=fxLieu(sc,id), E=fxTaille(sc,P.z,.19)/1.24, ph=sc.aer?sc.vueH.ph*.92:0, cote=P.x<D.x?-1:1; P.y+=.25; saSon('file');
  fxLancer(sc,{q:'etoile',d:1.02,pas:function(t,dt,a){
    var m=Math.min(1,t/.38), u=t<.42?0:Math.pow(Math.min(1,(t-.42)/.50),1.7), arc=Math.sin(Math.PI*u), x=D.x+(P.x-D.x)*u+cote*arc*.5, y=D.y+.75*saDoux(m)+(P.y-D.y-.75)*u+arc*1.0, z=D.z+(P.z-D.z)*u;
    s.visible=t<.95; H.visible=t<.95; s.position.set(x,y,z); s.scale.setScalar(E*(m<1?1.25*saDoux(m):1.25-.25*u)); s.rotation.set(-ph,Math.sin(t*7)*.35,-t*(5+u*16)); H.position.copy(s.position); H.scale.setScalar(E*3.4); H.material.color.set('#FFB43C'); H.material.opacity=.42*m; if(u>0&&u<1) fxLueur(sc,s.position,'#FFB43C',.55*E,.45);
    if(u>0&&u<1) for(var i=0;i<3;i++) n3Goutte(sc,x+tb3Alea(-.1,.1),y,z+tb3Alea(-.1,.1),tb3Alea(-.5,.5),tb3Alea(.1,.9),tb3Alea(-.5,.5),tb3Alea(.02,.05),new THREE.Color(FX_OR[i]).multiplyScalar(2.6),2.5,tb3Alea(.35,.8));
    if(n3Quand(a,t,.92)){ fxSecouer(sc,fxSol(sc,id),.8); fxPoudre(sc,P,40,4.4,FX_GLACE,5,1.2); fxSaut(sc,id,.2); saSon('glace'); apres(); }
  },fin:function(){ s.visible=H.visible=false; }});
}
/* la glace reste tant que son tour n'est pas passé */
function fxGel(sc,id,vite){
  var F=sc.fx, g=F.gel[id]; if(g&&!g.casse) return; if(g) fxGelOter(sc,id); var ch=id===EL.moi?sc.moi:sc.adv[id]&&sc.adv[id].ch; if(!ch) return; g=F.gel[id]={id:id,G:new THREE.Group(),t:vite?9:0,l:[]};
  var P=fxSol(sc,id), n=Math.max(1,ch.n||4), lg=ch.long||(n-1)*(ch.pas||.9), e=ch.e||1, moi=id===EL.moi, c=Math.cos(ch.a||0), s=Math.sin(ch.a||0), i, x, m;
  for(i=0;i<(moi?4:3);i++){ x=(moi?[-1,-.36,.36,1]:[-1,.12,1])[i]*(lg/2+.34*e); m=new THREE.Mesh(n3Geo('glace'),F.matG); m.userData.e=(moi?.50:.62)*e*((moi?i===1||i===2:i===1)?.66:1); m.userData.r=t3hasard(i*7+id.length)*6; m.renderOrder=12; m.frustumCulled=false; m.position.set(x*c+(moi?.38:.30)*e*s,.0,-x*s+(moi?.42:.34)*e*c); m.rotation.set(fxPenche(sc)*.7,0,0); m.rotateY(m.userData.r); g.G.add(m); g.l.push(m); }
  g.G.position.copy(P); sc.monde.add(g.G); sc.actif=sc.temps+3;
}
function fxGelPas(sc,g,dt,T){
  g.t+=dt; if(g.t<1.2) sc.actif=Math.max(sc.actif,T+1); g.l.forEach(function(m,i){ var u=Math.max(0,Math.min(1,(g.t-i*.05)/.42)), k=u<1?1-Math.pow(1-u,3)+Math.sin(u*Math.PI)*.22:1; m.scale.set(m.userData.e*(.7+.3*k),m.userData.e*k,m.userData.e*(.7+.3*k)); });
}
function fxGelOter(sc,id){ var g=sc.fx.gel[id]; if(!g) return; sc.monde.remove(g.G); delete sc.fx.gel[id]; }
function fxDegel(sc,id){
  var g=sc.fx.gel[id]; if(!g) return; var v=new THREE.Vector3(); g.l.forEach(function(m){ m.getWorldPosition(v); v.y+=.25; fxPoudre(sc,v,11,3.2,FX_GLACE,8,1.1); }); fxGelOter(sc,id); saSon('bris');
}

/* ---------- LE JOKER : toutes les figures défilent ---------- */
function fxJoker(sc,u,txt){
  var e=sc.c[u||sc.dessus], f=/dame/.test(txt)?2:/roi/.test(txt)?3:1, r=/rouge/.test(txt)?1:0, c=function(k,s){ return COQ_RANGS.indexOf(['V','D','R'][k-1])*4+s; }; if(!e||e.lieu!=='defausse') return; saSon('defile');
  e.fx={k:'joker',t:0,d:1.55,l:[c(1,0),c(2,1),c(3,2),c(1,3),c(2,0),c(3,1),c(1,2),c(f,r)],n:-1};
}

/* ---------- le tour d'une carte : appelé pour chaque carte qui a un effet ---------- */
function fxCarte(sc,e,dt,vp){
  var X=e.fx, u, o=sc.fxo||(sc.fxo={q:new THREE.Quaternion(),s:1,f:0}), q2=sc.fxq2||(sc.fxq2=new THREE.Quaternion()), k, z; X.t+=dt; if(X.t>=X.d||X.k!=='joker'&&e.lieu==='defausse'){ e.fx=null; return null; } if(X.t<0) return null; u=X.t/X.d; o.q.copy(e.q); o.s=e.s; o.f=e.fc; sc.vol=true;
  if(X.k==='saut'){ z=Math.sin(Math.PI*u); vp.y+=X.h*z; o.q.multiply(q2.setFromAxisAngle(SA_ZZ,z*.10*(e.u%2?1:-1))); return o; }
  if(X.k==='valet'){ if(!e.a||!e.but) return o; z=Math.sin(Math.PI*Math.max(0,Math.min(1,e.a.t/e.a.d))); var dx=e.but.p.x-e.a.p.x, dz=e.but.p.z-e.a.p.z, l=Math.hypot(dx,dz)||1, w=Math.min(1.1,l*.24)*X.sens*z; vp.x+=-dz/l*w; vp.z+=dx/l*w; o.s=e.s*(1+.16*z); o.q.multiply(q2.setFromAxisAngle(SA_ZZ,X.sens*z*.5));
    X.o-=dt; if(X.o<=0&&z>.05){ X.o=.016; for(k=0;k<3;k++) n3Goutte(sc,vp.x+tb3Alea(-.22,.22)*o.s,vp.y,vp.z+tb3Alea(-.3,.3)*o.s,tb3Alea(-.3,.3),tb3Alea(.0,.5),tb3Alea(-.3,.3),tb3Alea(.018,.046),new THREE.Color(X.cs[k]).multiplyScalar(1.7),1.2,tb3Alea(.35,.85)); fxLueur(sc,vp,X.cs[0],.42*o.s,.50); } return o; }
  /* joker : elle monte, tourne sur elle-même, et change de figure à chaque demi-tour */
  var h=saDoux(Math.min(1,X.t/.22))*(1-saDoux(Math.max(0,(X.t-1.28)/.27))), N=X.l.length, p=Math.min(1,X.t/1.10), i=Math.min(N-1,Math.floor(N*(1-Math.pow(1-p,1.9)))); vp.y+=(sc.aer?.95:.60)*h; o.s=e.s*(1+(sc.aer?.95:.60)*h);
  if(i!==X.n){ X.n=i; X.ti=X.t; if(i<N-1) saSon('tic'); else { saSon('pouvoir'); fxPoudre(sc,vp.clone(),44,4.2,['#FF5A6E','#FFD25A','#5BE3A0','#4FC3FF','#C58BFF'],4,1.3); } }
  z=Math.min(1,(X.t-X.ti)/(i<N-1?.09:.22)); o.q.multiply(q2.setFromAxisAngle(SA_YY,(1-z)*Math.PI*.5*(i%2?1:-1))); if(X.t<1.46) o.f=X.l[i]; return o;
}

/* ---------- LE COQ : il atterrit au milieu et chante ---------- */
function fxCoq(sc,id){
  var G=sc.fx.heros, q=G.q, j=saJ(id), C=saCentre(sc).clone(), E=sc.aer?fxTaille(sc,C.z,.40)/1.0:1.15, pe=fxPenche(sc), ta=.42, o={temps:0,coqE:{chant:0}}, k; C.y=SA.Y+(sc.aer?.12:.55); if(!sc.aer) C.z=0;
  n3Robe(q,saNumero(j)); q.matEc.userData.u.uTe.value.set(n3Franc(j.coul)); q.cour.visible=true;
  fxLancer(sc,{q:'heros',d:2.7,pas:function(t,dt,a){
    var u=Math.min(1,t/ta), v=Math.max(0,t-ta), ch=t>.62&&t<2.15?Math.sin(Math.min(1,(t-.62)/1.35)*Math.PI):0, part=t>2.2?saDoux((t-2.2)/.5):0, bat=(u<1?1:part>0?1:ch*.55)*Math.sin(t*34), y=(1-u*u)*4.6+part*5.5, ec=v>0?Math.exp(-v*9)*.26:0;
    G.visible=true; G.position.set(C.x+part*2.2,C.y+y,C.z-part*1.2); G.scale.set(E*(1+ec),E*(1-ec),E*(1+ec)); G.rotation.set(pe,-Math.PI/2+.55+part*1.2,0,'XYZ');
    q.ailes[0].rotation.x=-.25-Math.abs(bat)*.95-ch*.25; q.ailes[1].rotation.x=.25+Math.abs(bat)*.95+ch*.25; q.cou.rotation.z=ch*.52+(u<1?-.2:0); q.cou.scale.y=1+ch*.18; q.tete.rotation.z=ch*.44; q.tete.rotation.y=0; q.bec.rotation.z=-ch*(.58+.12*Math.sin(t*46)); q.corps.rotation.z=ch*.16; q.queue.rotation.z=-ch*.18; q.barb.forEach(function(b){ b.rotation.z=ch*.3+Math.sin(t*20)*.12*ch; }); o.coqE.chant=ch>0?.5:0; n3FinCoq(o,q,t);
    if(n3Quand(a,t,ta)){ fxSecouer(sc,C,1.1); fxPoudre(sc,new THREE.Vector3(C.x,C.y+.1,C.z),40,4.4,FX_OR,7,1.2); saSon('boum'); }
    /* trois ronds de son */
    for(k=0;k<3;k++) if(n3Quand(a,t,.78+k*.36)){ sc.ondeT=0; sc.onde.position.set(C.x,C.y-SA.Y+.05,C.z); fxPoudre(sc,new THREE.Vector3(C.x,C.y+E*.9,C.z),14,3.4,['#FFE9B0','#FFFFFF'],1,.8); }
  },fin:function(){ G.visible=false; }});
}

/* ---------- LA VICTOIRE ---------- */
function fxFusee(sc,x,z,cs,h){
  var y0=SA.Y+.1, y1=SA.Y+h, o={d:.62,pas:function(t,dt,a){ var u=Math.min(1,t/.5), y=y0+(y1-y0)*(1-(1-u)*(1-u)); if(u<1) for(var k=0;k<2;k++) n3Goutte(sc,x+tb3Alea(-.03,.03),y,z+tb3Alea(-.03,.03),tb3Alea(-.2,.2),tb3Alea(-1.4,-.4),tb3Alea(-.2,.2),tb3Alea(.014,.03),new THREE.Color('#FFD9A0').multiplyScalar(2.4),1,tb3Alea(.2,.4)); if(n3Quand(a,t,.5)){ fxPoudre(sc,new THREE.Vector3(x,y1,z),[22,34,46,62][sc.qual||0],4.6,cs,2.1,1.55); saSon('fusee'); } }}; fxLancer(sc,o);
}
function fxVictoire(sc,id){
  var n=sc.qual>1?9:6, W=sc.aer?saHautX(sc.vueH,0)*.72:3.0, i; fxRoi0(sc,id);
  for(i=0;i<n;i++) (function(k){ setTimeout(function(){ if(!sc.fini&&sc.fx&&sc.fx.ok) fxFusee(sc,tb3Alea(-W,W),sc.aer?tb3Alea(-2.4,1.6):tb3Alea(-3.4,-1.2),FX_FETE[k%5],sc.aer?1.1:tb3Alea(2.2,3.6)); },500+k*330); })(i);
}
/* la couronne se pose sur le vainqueur, doucement cette fois, et y reste */
function fxRoi0(sc,id){
  var c=sc.fx.couronne, P=fxLieu(sc,id), E=fxTaille(sc,P.z,id===EL.moi?.36:.32)/1.10, pe=fxPenche(sc); P.y+=.03;
  fxLancer(sc,{q:'couronne',d:4.6,pas:function(t,dt,a){ var u=saDoux(Math.min(1,t/1.0)), s=t>4.2?1-saDoux((t-4.2)/.4):1; c.visible=true; c.position.set(P.x,P.y+(1-u)*4.2+Math.sin(t*2.2)*.05,P.z); c.scale.setScalar(E*s); c.rotation.set(pe,t*1.1,0); if(t>1&&Math.random()<dt*14) fxPoudre(sc,new THREE.Vector3(P.x+tb3Alea(-.5,.5)*E,P.y+.3*E,P.z),1,1.2,FX_OR,.5,1.1); if(n3Quand(a,t,1)) fxPoudre(sc,new THREE.Vector3(P.x,P.y+.2,P.z),40,3.6,FX_OR,4,1.5); },fin:function(){ c.visible=false; }});
}

/* ---------- ce qui vient de se passer ---------- */
/* le premier joueur nommé après ce morceau de phrase */
function fxQui(et,t){ var r=null, b=1e9; et.joueurs.forEach(function(j){ var i=t.indexOf(j.nom); if(i>=0&&(i<b||i===b&&r&&j.nom.length>r.nom.length)){ b=i; r=j; } }); return r&&r.id; }
/* une ligne du journal : vrai si une animation est partie */
function fxJournal(sc,et,x){
  var F=sc.fx, id; if(!F||!F.ok) return false;
  if(/Roi noir : /.test(x.t)&&/pioche/.test(x.t)&&(id=fxQui(et,x.t.split('Roi noir : ')[1]))){ fxRoi(sc,id); return true; }
  if(/^★ Étoile : /.test(x.t)&&(id=fxQui(et,x.t.slice(10)))){ F.attend[id]=sc.temps; fxEtoile(sc,id,function(){ delete F.attend[id]; if(EL.etat&&EL.etat.bloques&&EL.etat.bloques[id]) fxGel(sc,id); }); return true; }
  if(/^Le joker /.test(x.t)&&/ devient /.test(x.t)){ fxJoker(sc,null,x.t.split(' devient ')[1]); return true; }
  return false;
}
/* après chaque mise à jour de la table */
function fxSync(sc,et){
  var F=sc.fx, r, e, k, b, noir, J=et.journal||[], jh=J.length?J[J.length-1].h:0; if(!F||!F.ok) return; F.attend=F.attend||{};
  if(F.jh!==undefined) J.forEach(function(x){ var q; if(x.h>F.jh&&/^★ Étoile : /.test(x.t)&&(q=fxQui(et,x.t.slice(10)))) F.attend[q]=sc.temps; }); F.jh=jh; for(k in F.attend) if(sc.temps-F.attend[k]>3) delete F.attend[k]; b=et.phase==='jeu'?et.bloques||{}:{};
  r=et.regard; if(F.rn===undefined) F.rn=r?r.h:0; else if(r&&r.h!==F.rn){ F.rn=r.h; fxDame(sc,r); }
  e=et.echange; if(F.en===undefined) F.en=e?e.h:0; else if(e&&e.h!==F.en&&!e.valse){ F.en=e.h; noir=(et.journal||[]).slice(-3).some(function(x){ return /Valet noir/.test(x.t); }); fxValet(sc,e,noir); }
  for(k in F.gel) if(!b[k]) fxDegel(sc,k); else if(F.gel[k].plan!==sc.planN+'|'+sc.aer+(sc.moi.z||0)){ F.gel[k].plan=sc.planN+'|'+sc.aer+(sc.moi.z||0); if(F.gel[k].vu){ fxGelOter(sc,k); fxGel(sc,k,true); F.gel[k].plan=sc.planN+'|'+sc.aer+(sc.moi.z||0); } F.gel[k].vu=1; }
  for(k in b) if(b[k]&&!F.gel[k]&&!(F.attend&&F.attend[k])) fxGel(sc,k);
}
Object.assign(SA_SONS,{
  couronne:function(){ glisse(170,46,.42,'sine',.42); souffle(.12,.14); [[1568,.055],[2093,.040],[3136,.022]].forEach(function(n,i){ note(n[0],.55,'triangle',n[1],.02+i*.03); }); },
  loupe:function(){ glisse(380,940,.30,'sine',.055); souffle(.22,.03); }, ting:function(){ note(2349,.30,'triangle',.05); note(3520,.22,'sine',.03,.05); },
  vent:function(){ for(var i=0;i<8;i++) souffle(.12,.03+.05*Math.sin(i/7*Math.PI),i*.11); glisse(300,760,.5,'sine',.03); glisse(760,280,.5,'sine',.03,.5); },
  file:function(){ glisse(500,1900,.38,'sine',.05); glisse(2400,620,.52,'sine',.05,.42); }, glace:function(){ [2637,3136,3951,4699].forEach(function(f,i){ note(f,.24,'triangle',.040,i*.045); }); souffle(.09,.12); glisse(210,80,.2,'sine',.20); },
  bris:function(){ souffle(.10,.16); for(var i=0;i<7;i++) note(2200+((i*977)%2400),.10,'triangle',.035,i*.028); }, defile:function(){ glisse(260,880,.9,'triangle',.035); },
  fusee:function(){ glisse(150,48,.34,'sine',.26); souffle(.28,.12); for(var i=0;i<5;i++) souffle(.03,.05,.16+i*.05); }
});
