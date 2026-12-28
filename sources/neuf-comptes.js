/* ============================================================
   LES COMPTES : la fin de manche, toutes lumières baissées
   Les plus gros totaux d'abord, joueur après joueur ; puis les deux derniers,
   une carte chacun son tour. Le déroulé vient du moteur (coqRevelation), le
   même sur tous les téléphones. Un projecteur suit celui qui montre ses
   cartes, le total monte à côté, et le cœur bat de plus en plus vite.
   ============================================================ */
function saComptesDebut(sc,et){
  var b=et.bilan, age=EL.robots?0:Math.max(0,(elMaintenant()-(b.h||0))/1000), f=document.querySelector('#enligne .sa-fond');
  /* on arrive en cours de route (page rouverte) : on reprend où en sont les autres */
  sc.revele={m:et.manche,P:coqRevelation(b),k:0,t:age>2.5?age:0,vu:{},tot:{},aff:{},fait:{},duel:null,coeur:0,sp:[saSpot(),saSpot()]};
  if(f&&!f.querySelector('.sa-comptes')){ var d=document.createElement('div'); d.className='sa-comptes'; d.setAttribute('aria-live','polite'); f.appendChild(d); }
  if(!sc.lent) sc.revele.balaie=1;
  /* les annonces et les contours de la manche s'effacent */
  sc.bul.forEach(function(B){ B.t=Math.max(B.t,B.d-.12); }); Object.keys(sc.c).forEach(function(u){ sc.c[u].montreT=sc.c[u].echT=undefined; });
  /* si l'image s'arrête (téléphone verrouillé, page cachée), le tableau des points arrive quand même */
  var R=sc.revele; if(!window.__tb3Manuel) setTimeout(function(){ if(!sc.fini&&sc.revele===R&&!R.fini){ R.fini=true; saComptesVider(); renderEL(); } },Math.max(0,R.P.duree-R.t*1000)+6000);
}
/* le vrai temps passé depuis l'image d'avant : un téléphone lent, ou une page cachée un moment, reste calé sur les autres. Seul contre des robots, on reprend où on en était. */
function saComptesHeure(R,dt){ if(window.__tb3Manuel) return dt; var n=performance.now(), d=R.der?(n-R.der)/1000:dt; R.der=n; return EL.robots&&d>1.5?dt:d; }
function saSpot(){ return {p:new THREE.Vector3(0,SA.Y,0),v:new THREE.Vector3(0,SA.Y,0),w:0,wv:0,r:[2,1],rv:[2,1],c:[1,.86,.62],cv:[1,.86,.62]}; }
/* une nouvelle manche commence : la salle se rallume */
function saComptesFin(sc){ if(!sc.revele) return; sc.revele=null; saComptesVider(); }
function saComptesVider(){ var d=document.querySelector('#enligne .sa-comptes'); if(d) d.parentNode.removeChild(d); }
/* où s'écrit le total d'un joueur (t), et ce que le projecteur éclaire : le centre (p), la demi-largeur et la demi-hauteur à l'écran (r) */
function saComptesLieu(sc,id){
  var A=sc.adv[id], c=A?A.ch:sc.moi, n=Math.max(1,c.n||4), l=Math.min(c.long||3*(c.pas||.6),(n-1)*(c.pas||.6))/2;
  if(sc.aer){ var e=c.e, co=A?A.cote:0; if(!A) return {t:new THREE.Vector3(0,SA.Y+.1,c.z-.325*e-(sc.tel?.40:.36)),p:new THREE.Vector3(0,SA.Y,c.z-.06),r:[l+.52*e,.64*e]};
    return co?{t:new THREE.Vector3(c.x-co*(.325*e+(sc.tel?.36:.46)),SA.Y+.1,c.z),p:new THREE.Vector3(c.x-co*.06,SA.Y,(c.z+A.pz)/2),r:[.82*e+.12,Math.abs(c.z-A.pz)/2+l*.55+.62*e]}:{t:new THREE.Vector3(c.x,SA.Y+.1,c.z+.325*e+(sc.tel?.34:.38)),p:new THREE.Vector3(c.x,SA.Y,(c.z+A.pz)/2+.04),r:[l+.62*e,Math.abs(c.z-A.pz)/2+.52*e]}; }
  if(!A) return {t:new THREE.Vector3(sc.moi.x,SA.Y+1.02,sc.moi.z-.35),p:new THREE.Vector3(sc.moi.x,SA.Y+.35,sc.moi.z),r:[1.42*sc.moi.e,.62*sc.moi.e]};
  return {t:new THREE.Vector3(A.x*.97,SA.Y+A.haut+.16*A.S,A.z+1.1*A.S),p:new THREE.Vector3((A.x+c.x)/2,SA.Y+A.haut*.6+.55*A.S,(A.z+c.z)/2),r:[1.05*A.S,1.75*A.S]};
}
function saCentre(sc){ return sc.aer?new THREE.Vector3(0,SA.Y+.9,sc.sabotZ):saDevant(sc,0,.10,5.2,1).p; }
/* le projecteur k va sur un joueur (ou un endroit), plus ou moins fort, d'une certaine couleur */
function saEclaire(R,k,L,w,c){ var s=R.sp[k]; if(!L){ s.wv=0; return; } if(s.w<.05){ s.p.copy(L.p); s.r=L.r; } s.v.copy(L.p); s.rv=L.r; s.wv=w===undefined?1:w; s.cv=c||[1,.86,.62]; }
var SA_LUM={or:[1,.88,.62],vert:[.62,1,.82],rouge:[1,.40,.30],blanc:[1,.93,.80]};
function saTotal(R,id,cls){ var d=document.querySelector('#enligne .sa-comptes'), e; if(!d) return null; e=d.querySelector('[data-j="'+id+'"]'); if(!e){ e=document.createElement('div'); e.className='sa-tot'; e.setAttribute('data-j',id); e.innerHTML='<b>0</b>'; d.appendChild(e); R.aff[id]=0; } if(cls!==undefined) e.className='sa-tot '+cls; return e; }
/* les mots en grand au milieu : écrits dans la page, ils restent clairs quand la salle est noire */
function saAnnonce(sc,txt,cls){ var d=document.querySelector('#enligne .sa-comptes'), e, p; if(!d) return; Array.prototype.forEach.call(d.querySelectorAll('.sa-ann'),function(o){ o.parentNode.removeChild(o); }); p=saEcran(sc,saCentre(sc)); e=document.createElement('div'); e.className='sa-ann '+cls; e.innerHTML='<b>'+esc(txt)+'</b>'; d.classList.add('dit'); clearTimeout(SA.ditT); SA.ditT=setTimeout(function(){ d.classList.remove('dit'); },1750); e.style.top=Math.round(p.y-(sc.aer&&sc.tel?58:0))+'px'; d.appendChild(e); }
function saFrappe(e){ var b=e&&e.firstChild; if(!b) return; b.classList.remove('coup'); void b.offsetWidth; b.classList.add('coup'); }
function saComptesPas(sc,et,x,R,vite){
  var b=et.bilan, A=sc.adv[x.id], L=x.id&&(A||x.id===EL.moi)?saComptesLieu(sc,x.id):null, j=x.id&&coqJ(et,x.id), c, e; if(x.id&&!L&&x.k!=='fin') return;
  if(x.k==='joueur'){ R.balaie=0; saEclaire(R,0,L,1,SA_LUM.blanc); saEclaire(R,1,null); saTotal(R,x.id,''); if(!vite) saSon('annonce'); }
  else if(x.k==='duel'){ var M=x.autre&&(sc.adv[x.autre]||x.autre===EL.moi)?saComptesLieu(sc,x.autre):null; R.balaie=0; R.duel=[x.id,x.autre]; saEclaire(R,0,L,.85,SA_LUM.or); saEclaire(R,1,M,.85,SA_LUM.or); saTotal(R,x.id,''); if(x.autre) saTotal(R,x.autre,''); if(!vite){ saSon('annonce'); if(et.joueurs.filter(function(q){ return b.mains[q.id]; }).length>2) saAnnonce(sc,'Il en reste deux','or'); } }
  else if(x.k==='carte'){ c=(b.mains[x.id]||[])[x.i]; R.vu[x.id+':'+x.i]=x.seul?2:1; R.tot[x.id]=(R.tot[x.id]||0)+(b.pts&&b.pts[x.id]?b.pts[x.id][x.i]:coqPoints(c,et,x.id)); if(R.duel) R.duel.forEach(function(id,k){ R.sp[k].wv=id===x.id?1:.55; }); e=saTotal(R,x.id); if(!vite){ if(x.seul) setTimeout(function(){ saFrappe(e); },330); saSon(x.seul?'retourne':'flip'); } saSync(et,EL.moi); }
  else if(x.k==='total'){ R.tot[x.id]=b.totaux[x.id]; /* une paire bénie, par exemple, s'efface du total */ e=saTotal(R,x.id,'net'); R.fait[x.id]=1; if(!vite){ saFrappe(e); saSon('boum'); } if(A&&!vite) A.e.honte=Math.max(A.e.honte||0,.7); saSync(et,EL.moi); }
  else if(x.k==='rate'){ R.tot[x.id]=b.totaux[x.id]; saTotal(R,x.id,'net rouge'); saEclaire(R,R.duel&&R.duel[1]===x.id?1:0,L,1,SA_LUM.rouge); if(!vite){ saAnnonce(sc,'Coq raté !','rouge'); saSon('rate'); sc.sec=.7; } if(A) A.e.honte=1; }
  else if(x.k==='penal'){ R.penal=x.id; R.tot[x.id]=(R.tot[x.id]||0)+(b.penalPts!==undefined?b.penalPts:coqPoints(b.penal,et,x.id)); R.fait[x.id]=1; if(!vite){ saSon('retourne'); e=saTotal(R,x.id); setTimeout(function(){ saFrappe(e); },700); } saSync(et,EL.moi); }
  else if(x.k==='verdict'){
    (b.ordre||[]).forEach(function(id){ R.fait[id]=R.fait[id]||!(b.coq===id&&!b.coqOk&&(b.penal||b.penalPts>0)); });
    var ok=b.coq===x.id&&b.coqOk, k=R.duel&&R.duel[1]===x.id?1:0; saEclaire(R,k,Object.assign(L,{r:[L.r[0]*1.12,L.r[1]*1.18]}),1.08,SA_LUM.vert); if(R.duel&&R.duel[1-k]) R.sp[1-k].wv=.30;
    R.tot[x.id]=0; R.zero=x.id; saTotal(R,x.id,'net vert'); if(!vite){ saAnnonce(sc,ok?'Coq réussi !':x.id===EL.moi?'Tu gagnes !':(j?j.nom:'')+' gagne !','vert'); n3Gerbe(sc,L.t,70,1.05,['#FFD25A','#FFF0C0','#7FE3C6']); if(A){ A.e.joie=1; if(ok) A.e.chant=.01; } if(ok) jouerSon('cocorico'); else saSon('gagne'); if(et.phase==='finpartie'&&sc.fx&&sc.fx.ok) fxVictoire(sc,et.gagnant||x.id); } saSync(et,EL.moi);
  }
  else if(x.k==='fin'){ R.fini=true; saEclaire(R,0,null); saEclaire(R,1,null); if(et.phase==='finpartie'&&!vite) jouerSon('victoire'); saSync(et,EL.moi); setTimeout(renderEL,0); }
}
/* à chaque image : le temps avance, les projecteurs glissent, les totaux montent */
function saComptes(sc,et,dt){
  var R=sc.revele, l, vite, d, S, i; if(R){
    vite=R.k===0&&R.t>1; R.t+=saComptesHeure(R,dt); l=R.P.l; while(R.k<l.length&&R.t*1000>=l[R.k].t) saComptesPas(sc,et,l[R.k],R,vite||R.passe||R.t*1000-l[R.k].t>1500), R.k++;
    /* au début, les projecteurs cherchent */
    if(R.balaie){ var T=R.t, z=sc.aer?sc.sabotZ:0, la=sc.aer?(sc.tel?1.5:3.6):2.6; [0,1].forEach(function(k){ var s=R.sp[k]; s.v.set(Math.sin(T*3.1+k*2.7)*la,SA.Y+(sc.aer?0:.7),z+Math.cos(T*2.3+k*1.9)*(sc.aer?1.7:1.2)); s.rv=sc.aer?[.95,.95]:[1.1,1.1]; s.wv=.8; if(s.w<.05) s.p.copy(s.v); }); }
    /* le cœur bat, plus vite quand il n'en reste que deux */
    if(!R.fini&&!R.zero&&!vite){ R.coeur-=dt; if(R.coeur<=0){ var reste=R.duel?l.slice(R.k).filter(function(q){ return q.k==='carte'; }).length:9; R.coeur=R.duel?Math.max(.42,.52+Math.min(6,reste)*.055):1.05; saSon('coeur'); } }
  }
  /* le noir monte dès la dernière chance de coller, et tombe quand c'est fini */
  var fin=et.phase==='jeu'&&et.etape==='fin'&&!et.pouvoir, but=R&&!R.fini?1:fin?.74:0; if(fin&&!sc.lent){ sc.coeurF=(sc.coeurF||0)-dt; if(sc.coeurF<=0){ sc.coeurF=.95; saSon('coeur'); } }
  sc.noir=(sc.noir||0)+(but-(sc.noir||0))*Math.min(1,dt*(but?2.6:3.4)); if(sc.noir<.004&&!but) sc.noir=0; sc.zoomR=(sc.zoomR||0)+((R&&R.duel&&!R.fini?1:0)-(sc.zoomR||0))*Math.min(1,dt*1.4);
  if(sc.noir>0||R){ sc.actif=Math.max(sc.actif,sc.temps+1); sc.sp=sc.sp||[{x:.5,y:.5,r:[.2,.2],w:0,c:[1,1,1]},{x:.5,y:.5,r:[.2,.2],w:0,c:[1,1,1]}]; S=R?R.sp:null;
    for(i=0;i<2;i++){ var q=sc.sp[i], s=S&&S[i]; if(!s){ q.w+=(0-q.w)*Math.min(1,dt*6); continue; } s.p.lerp(s.v,Math.min(1,dt*(R.balaie?9:7))); s.r=[0,1].map(function(h){ return s.r[h]+(s.rv[h]-s.r[h])*Math.min(1,dt*6); }); s.w+=(s.wv-s.w)*Math.min(1,dt*7); for(var h=0;h<3;h++) s.c[h]+=(s.cv[h]-s.c[h])*Math.min(1,dt*6);
      var a=saEcran(sc,s.p), v2=sc.v3, bx, by; bx=Math.abs((v2.set(s.p.x+s.r[0],s.p.y,s.p.z).project(sc.cam).x+1)/2*sc.w-a.x); v2.set(s.p.x,s.p.y+(sc.aer?0:s.r[1]),s.p.z+(sc.aer?s.r[1]:0)).project(sc.cam); by=Math.abs((1-v2.y)/2*sc.h-a.y); q.x=a.x/sc.w; q.y=1-a.y/sc.h; q.r=[Math.max(.04,bx/sc.h),Math.max(.04,by/sc.h)]; q.w=s.w; q.c=s.c; } }
  if(!R) return; d=document.querySelector('#enligne .sa-comptes'); if(!d) return;
  if(R.fini){ R.sort=(R.sort||0)+dt; d.style.opacity=Math.max(0,1-R.sort*2.5); if(R.sort>.5) saComptesVider(); return; }
  Array.prototype.forEach.call(d.querySelectorAll('.sa-tot'),function(e){
    var id=e.getAttribute('data-j'), but2=R.tot[id]||0, a=R.aff[id]||0, p=saEcran(sc,saComptesLieu(sc,id).t), L=e.offsetWidth/2+6; if(a!==but2){ var pas=Math.max(12,Math.abs(but2-a)*5)*dt, ret=R.retard&&R.retard[id]; a=Math.abs(but2-a)<=pas?but2:a+(but2>a?pas:-pas); R.aff[id]=a; }
    var t=String(Math.round(a)).replace('-','\u2212'); if(e.firstChild.textContent!==t) e.firstChild.textContent=t; e.style.transform='translate3d('+Math.max(L,Math.min(sc.w-L,p.x)).toFixed(1)+'px,'+p.y.toFixed(1)+'px,0)';
  });
}
/* « Passer » : tout se montre d'un coup, seulement sur ce téléphone */
function saPasser(){ var sc=N3.sSalle, R=sc&&sc.revele, et=EL.etat; if(!R||R.fini) return; R.passe=true; R.t=1e6; SA.bilT=0; saComptes(sc,et,.001); sc.actif=sc.temps+2; renderEL(); }
/* tant que ça tourne, pas de tableau des points */
function saBilanPret(et){ var box=document.getElementById('enligne'), sc=N3.sSalle; if(!et.bilan||!box.classList.contains('salle')||saEtat()!=='prete'||!sc||sc.fini) return true; return !!(sc.revele&&sc.revele.fini); }

/* ---------- un collage raté : la carte part vers la défausse, puis revient à sa place ----------
   Personne ne voit laquelle c'est, mais tout le monde voit d'où elle vient. */
/* ---------- QUI COMMENCE LA PARTIE ----------
   Le tirage au sort : la lumière court d'un joueur à l'autre, ralentit et s'arrête sur celui qui
   commence. Quand on enchaîne, elle va droit sur le gagnant d'avant, avec son bonus. */
var SA_SORT=2.7;
function saSort(sc,et){
  var s=et.sort||et.bonus, debut=et.manche===1&&(et.phase==='choix'||et.phase==='depart'); if(!s||!debut||sc.tir&&sc.tir.n===s.n) return;
  var l=et.joueurs.map(function(j){ return j.id; }), i=Math.max(0,l.indexOf(EL.moi)); l=l.slice(i).concat(l.slice(0,i));
  sc.tir={n:s.n,l:l,id:s.id,v:et.sort?0:s.v,t:-.7,k:-1,tot:et.sort?l.length*Math.max(2,Math.ceil(9/l.length))+l.indexOf(s.id):0}; sc.actif=sc.temps+8;
}
/* à chaque image : le joueur sous la lumière, ou rien */
function saSortPas(sc,et,dt){
  var T=sc.tir, u, k, q=null; if(T&&!T.eteint){ T.t+=dt;
    if(et.phase==='jeu'||et.phase==='bilan') T.eteint=true;
    else if(T.t>=0){ u=T.tot?Math.min(1,T.t/SA_SORT):1; k=u>=1?T.tot:Math.floor(T.tot*(1-Math.pow(1-u,2.3)));
      if(k!==T.k){ T.k=k; if(k<T.tot) saSon('tic'); }
      if(u>=1&&!T.dit){ T.dit=T.t; var j=coqJ(et,T.id), m=T.id===EL.moi, n=j?j.nom.toUpperCase():''; saTexte(sc,T.v?(m?'TU COMMENCES À ':n+' COMMENCE À ')+'\u2212'+Math.abs(T.v):m?'TU COMMENCES !':n+' COMMENCE !','#FFD36B',saCentre(sc),sc.aer?(sc.tel?.56:.86):1.0,2.4); n3Gerbe(sc,saLieu(sc,T.id),40,.8,['#FFD25A','#FFF0C0','#FF9A4A']); saSon('boum'); }
      if(T.dit===undefined||T.t<T.dit+2.6) q=T.tot?T.l[k%T.l.length]:T.id; else T.eteint=true; } }
  if(q!==null||sc.tirQ){ sc.moi.feu=q===EL.moi?1:0; Object.keys(sc.adv).forEach(function(id){ sc.adv[id].ch.feu=q===id?1:0; }); if(q===null){ var t=et.phase==='jeu'?et.tour:null; sc.moi.feu=t===EL.moi?1:0; if(sc.adv[t]) sc.adv[t].ch.feu=1; } } sc.tirQ=q;
}

function saGeste(sc,et){
  var g=et.geste, n=g?g.n+'.'+et.manche:'', av=sc.gesteN; sc.gesteN=n; if(!g||av===undefined||av===n) return; var e=sc.c[g.u]; if(!e||e.lieu!=='main') return;
  e.geste={t:0,d:1.15,mien:g.par===EL.moi}; e.montreT=sc.temps+.2; sc.actif=sc.temps+6; saSon('carte');
}
/* l'endroit où elle en est, à ajouter à sa position */
function saGestePas(sc,e,dt,vp){
  var g=e.geste, u, z, k; if(!g) return; g.t+=dt; u=g.t/g.d; if(u>=1||!e.but){ e.geste=null; return; } var d=saLieu(sc,'defausse'); z=u<.42?saDoux(u/.42):u<.56?1:1-saDoux((u-.56)/.44); k=z*.74;
  vp.x+=(d.x-vp.x)*k; vp.z+=(d.z-vp.z)*k; vp.y+=(sc.aer?.50:.30)*Math.sin(Math.PI*Math.min(1,z))+(sc.aer?.55:.14)*z; if(u>.42&&u<.60) vp.x+=Math.sin((u-.42)*90)*.035;
}
