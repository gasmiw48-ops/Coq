/* ============================================================
   LES COQS ROBOTS : jouer seul, sans réseau
   Même moteur et mêmes règles que le jeu en ligne. Un robot ne triche pas : il
   ne se sert que des cartes qu'il a le droit d'avoir vues, et il lui arrive
   d'oublier. Pas d'XP ni de statistiques avec eux.
   ============================================================ */
var RO={l:{},minuteurs:[],coup:0,vite:1};
var RO_NOMS=['Marius','Fanny','César','Zoé','Titin','Rose','Bastien'];
/* la table reste dans ce téléphone */
var TR_ROBOTS={
  ecrire:function(code,v,etat){ setTimeout(function(){ roGarder(); roReflechir(); },0); return Promise.resolve(v+1); }, ecouter:function(){ return function(){}; }, chatLire:function(){ return Promise.resolve([]); }, chatEcrire:function(){ return Promise.resolve([]); }, signal:function(){ return {envoyer:function(){},fermer:function(){}}; } };
function jouerRobots(n){
  var nom=elNom(); if(!nom){ toast('Écris ton prénom d’abord.'); return; } roArreter(); EL.robots=true; RO.l={}; var et=coqNouvelEtat('ROBO',EL.moi,nom); et.regles.temps=elTemps(); et.solo=true; var noms=RO_NOMS.filter(function(x){ return x.toLowerCase()!==nom.toLowerCase(); });
  for(var k=0;k<n;k++){ var id='robot'+k, r=agirCoq(et,id,{type:'rejoindre',nom:noms[k]}); if(r.ok){ et=r.etat; RO.l[id]={sur:.80+.06*(k%3),vu:{},tours:0}; } }
  var d=agirCoq(et,EL.moi,{type:'demarrer'}); if(d.ok) et=d.etat; if(EL.stop) EL.stop(); EL.stop=null; EL.code='ROBO'; EL.etat=et; EL.version=1; EL.sel=null; EL.erreur=null; EL.depart=null; renderEL(); roReflechir();
}
/* la partie en cours est gardée : on peut la reprendre plus tard */
function roGarder(){ try{ var et=EL.etat; if(!et||et.phase==='finpartie') localStorage.removeItem('coq:robots'); else localStorage.setItem('coq:robots',JSON.stringify({moi:EL.moi,etat:et,l:RO.l})); }catch(e){} }
function roGardee(){ try{ var g=JSON.parse(localStorage.getItem('coq:robots')); return g&&g.moi&&g.etat&&g.etat.joueurs?g:null; }catch(e){ return null; } }
function roReprendre(){ var g=roGardee(); if(!g) return; roArreter(); EL.robots=true; EL.moi=g.moi; RO.l=g.l; RO.cle=null; if(EL.stop) EL.stop(); EL.stop=null; EL.code='ROBO'; EL.etat=g.etat; EL.etat.solo=true; EL.etat.chrono=null; coqRegleTemps(EL.etat,Date.now()); EL.version=1; EL.sel=null; EL.erreur=null; EL.depart=null; renderEL(); roReflechir(); }
function roArreter(){ RO.minuteurs.forEach(clearTimeout); RO.minuteurs=[]; RO.l={}; EL.robots=false; }
function roPlus(f,ms){ var c=RO.coup, t=setTimeout(function(){ if(!EL.robots||!EL.ouvert||c!==RO.coup) return; if(document.hidden){ roPlus(f,600); return; } f(); },ms*RO.vite); RO.minuteurs.push(t); if(RO.minuteurs.length>60) RO.minuteurs.splice(0,30); }
/* un robot joue un coup : le même chemin que pour un joueur */
function roJouer(id,a){ if(!EL.etat) return false; var r=agirCoq(EL.etat,id,a,Date.now()); if(!r.ok) return false; var av=EL.etat; EL.etat=r.etat; EL.version++; signaux(av,r.etat); roVoir(av,r.etat); renderEL(); roGarder(); setTimeout(roReflechir,0); return true; }
/* ce que chaque robot sait : les cartes regardées, et celles qui ont bougé sous ses yeux restent connues */
function roVoir(a,b){ Object.keys(RO.l).forEach(function(id){ var R=RO.l[id]; if(b.manche!==a.manche) R.vu={}; }); }
function roConnait(id,c){ var v=RO.l[id].vu[c.u]; return v?c:null; }
function roMain(et,id){ return (et.mains[id]||[]).map(function(c,i){ return c?{i:i,c:c,k:!!RO.l[id].vu[c.u],p:coqPoints(c,et)}:null; }).filter(Boolean); }
/* il compte sa main : ce qu'il ne connaît pas vaut 6,5 en moyenne */
function roTotal(et,id){ return roMain(et,id).reduce(function(s,x){ return s+(x.k?x.p:6.5); },0); }
function roReflechir(){
  var et=EL.etat; if(!EL.robots||!et||!EL.ouvert) return; var ids=Object.keys(RO.l), cle=EL.version+et.phase+et.tour+et.etape+(et.pouvoir?et.pouvoir.type:''); if(RO.cle===cle) return; RO.cle=cle; RO.coup++;
  if(et.phase==='choix'){ var ch=et.choix.filter(function(c){ return !c.fait&&RO.l[c.par]; })[0]; if(ch) roPlus(function(){ var au=coqActifs(et).filter(function(x){ return x!==ch.par; }); roJouer(ch.par,ch.type==='temoin'?{type:'choisir',valeur:COQ_RANGS[coqHasard(13)]}:{type:'choisir',cible:au[coqHasard(au.length)]}); },900); return; }
  if(et.phase==='depart'){ ids.filter(function(id){ return et.mains[id]&&!et.prets[id]; }).slice(0,1).forEach(function(id){ roPlus(function(){ var m=roMain(EL.etat,id), n=coqNbVues(EL.etat,id); RO.l[id].vu={}; RO.l[id].tours=0; var vues=coqMelanger(m.slice()).slice(0,n); vues.forEach(function(x){ RO.l[id].vu[x.c.u]=1; }); /* la valse : il donne sa plus grosse carte connue, ou une carte au hasard */ var gros=vues.slice().sort(function(a,b){ return b.p-a.p; })[0], don=gros&&gros.p>=7?gros:m[coqHasard(m.length)]; roJouer(id,{type:'pret',vues:vues.map(function(x){ return x.i; }),donne:don.i}); },700+Math.random()*900); }); return; }
  if(et.phase!=='jeu') return;
  /* quelqu'un peut coller ? le plus rapide y va, mais il laisse sa chance au joueur */
  roColler(et,ids); var q=et.pouvoir?et.pouvoir.par:et.tour; if(!RO.l[q]) return;
  if(et.pouvoir){ roPlus(function(){ roPouvoir(q); },1100+Math.random()*700); return; }
  if(et.etape==='debut') roPlus(function(){ roDebut(q); },1500+Math.random()*1000); else if(et.etape==='decider') roPlus(function(){ roDecider(q); },1500+Math.random()*1000);
}
function roDebut(id){
  var et=EL.etat; if(et.phase!=='jeu'||et.tour!==id||et.etape!=='debut'||et.pouvoir) return; var R=RO.l[id], m=roMain(et,id), t=roTotal(et,id), inc=m.filter(function(x){ return !x.k; }).length; R.tours++; /* de temps en temps, il oublie une carte */ if(Math.random()<.07){ var ou=m.filter(function(x){ return x.k; }); if(ou.length>1) delete R.vu[ou[coqHasard(ou.length)].c.u]; }
  /* il coque s'il se croit devant : peu de points, et presque tout connu */
  if(!et.coq&&!coqBride(et)&&R.tours>1&&inc<=1&&t<=(m.length<=2?6:8)+Math.random()*3) roJouer(id,{type:'coquer'}); else roJouer(id,{type:'piocher'}); }
function roDecider(id){
  var et=EL.etat; if(et.phase!=='jeu'||et.tour!==id||et.etape!=='decider'||et.pouvoir||!et.tenue) return; var c=et.tenue, p=coqPoints(c,et), m=roMain(et,id), pire=null, pv=coqPouvoirDe(et,c), force=coqA(et,'echange');
  m.forEach(function(x){ var v=x.k?x.p:6.5; if(!pire||v>pire.v||(v===pire.v&&!x.k)) pire={x:x,v:v}; }); var gain=pire?pire.v-p:-9;
  if(pire&&(force||gain>=(pv?4.5:1.6)||(gain>.5&&!pire.x.k&&!pv))){ RO.l[id].vu[c.u]=1; delete RO.l[id].vu[pire.x.c.u]; roJouer(id,{type:'echanger',i:pire.x.i}); } else roJouer(id,{type:'jeter'});
}
function roPouvoir(id){
  var et=EL.etat, p=et.pouvoir; if(!p||p.par!==id) return; var R=RO.l[id], moi=roMain(et,id), adv=coqActifs(et).filter(function(x){ return x!==id&&!coqIntouchable(et,x)&&(et.mains[x]||[]).some(Boolean); }), hasard=function(l){ return l[coqHasard(l.length)]; }, passe=function(){ roJouer(id,{type:'pouvoir',passer:true}); };
  if(et.vus&&et.vus[id]){ et.vus[id].forEach(function(v){ R.vu[v.c.u]=1; }); roPlus(function(){ roJouer(id,{type:'vu'}); },900); return; }
  if(p.type==='joker'){ var inc=moi.filter(function(x){ return !x.k; }).length; roJouer(id,{type:'pouvoir',figure:inc?{r:'D',c:'r'}:adv.length?{r:'R',c:'n'}:{r:'R',c:'r'}}); return; }
  if(p.type==='damerouge'||p.type==='damenoire'){ var neuve=function(c){ return c&&!coqConnait(et,id,c); }, x=moi.filter(function(q){ return !q.k; })[0], ouv=adv.filter(function(a){ return (et.mains[a]||[]).some(neuve); }); if(!x) return p.type==='damenoire'&&ouv.length?roVise(id,hasard(ouv)):passe(); if(roJouer(id,{type:'pouvoir',slot:{j:id,i:x.i}})){ R.vu[x.c.u]=1; roPlus(function(){ roJouer(id,{type:'vu'}); },1000); } return; }
  if(p.type==='roinoir'||p.type==='etoile'){ adv=coqCibles(et,p); if(!adv.length) return passe(); var b=adv.slice().sort(function(a,c){ return et.mains[a].filter(Boolean).length-et.mains[c].filter(Boolean).length||coqJ(et,a).score-coqJ(et,c).score; })[0]; if(!roJouer(id,{type:'pouvoir',cible:Math.random()<.7?b:hasard(adv)})) passe(); return; }
  if(p.type==='valetnoir'||p.type==='valetrouge'){ var g=moi.filter(function(q){ return !coqIntouchable(et,id)&&(q.k?q.p>=8:Math.random()<.45); }).sort(function(a,c){ return (c.k?c.p:6.5)-(a.k?a.p:6.5); })[0]; if(!g||!adv.length) return passe(); var v=hasard(adv), sl=et.mains[v].map(function(c,i){ return c?i:-1; }).filter(function(i){ return i>=0; }), i2=hasard(sl), prise=et.mains[v][i2]; if(roJouer(id,{type:'pouvoir',slot1:{j:id,i:g.i},slot2:{j:v,i:i2}})){ if(p.type==='valetnoir'){ R.vu[prise.u]=1; roPlus(function(){ roJouer(id,{type:'vu'}); },1000); } } else passe(); return; }
  passe();
}
function roVise(id,v){ var et=EL.etat, l=et.mains[v].map(function(c,i){ return c&&!coqConnait(et,id,c)?i:-1; }).filter(function(i){ return i>=0; }), i=l[coqHasard(l.length)]; if(i===undefined||!roJouer(id,{type:'pouvoir',slot:{j:v,i:i}})) roJouer(id,{type:'pouvoir',passer:true}); else roPlus(function(){ roJouer(id,{type:'vu'}); },1000); }
/* coller une carte de même valeur, si on la connaît */
function roColler(et,ids){
  var d=coqDessus(et), vite=et.etape==='fin'?.55:1; if(!d||et.interdit||(et.pouvoir&&et.pouvoir.attendVu)) return; coqMelanger(ids.slice()).some(function(id){ if(!et.mains[id]) return false; var x=roMain(et,id).filter(function(q){ return q.k&&q.p>0&&!coqCollable(et,q.c,d); })[0]; if(!x||Math.random()>RO.l[id].sur*.62) return false; var u=x.c.u, du=d.u;
    roPlusLibre(function(){ var e=EL.etat; if(!e||e.phase!=='jeu'||e.interdit) return; var t=coqDessus(e), i=(e.mains[id]||[]).map(function(c){ return c?c.u:0; }).indexOf(u); if(!t||t.u!==du||i<0||!coqFenetreOuverte(e,t,Date.now())) return; roJouer(id,{type:'coller',slot:{j:id,i:i},uid:u,sur:du}); },(2200+Math.random()*2200)*vite); return true; });
}
function roPlusLibre(f,ms){ var t=setTimeout(function(){ if(EL.robots&&EL.ouvert&&!document.hidden) f(); },ms*RO.vite); RO.minuteurs.push(t); }
