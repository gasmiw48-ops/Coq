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
/* en folklore, on passe d'abord par la roue ; sinon la partie part tout de suite */
function jouerRobots(n,folk){
  var nom=elNom()||'Joueur'; roArreter(); EL.robots=true; RO.l={}; var et=coqNouvelEtat('ROBO',EL.moi,nom); et.regles.temps=elTemps(); et.solo=true; if(CP.moi) coqCompteDe(et,et.joueurs[0],{id:null,photo:CP.moi.photo,coul:CP.moi.coul}); var noms=RO_NOMS.filter(function(x){ return x.toLowerCase()!==nom.toLowerCase(); });
  for(var k=0;k<n;k++){ var id='robot'+k, r=agirCoq(et,id,{type:'rejoindre',nom:noms[k]}); if(r.ok){ et=r.etat; RO.l[id]={sur:.80+.06*(k%3),vu:{},tours:0}; } }
  var d; if(folk){ d=agirCoq(et,EL.moi,{type:'regles',regles:{mode:'folklore',limite:Number(elLS('coq:el:limite'))||100,voix:false}}); if(d.ok) et=d.etat; } else { d=agirCoq(et,EL.moi,{type:'demarrer'}); if(d.ok) et=d.etat; } if(EL.stop) EL.stop(); EL.stop=null; EL.code='ROBO'; EL.etat=et; EL.version=1; EL.sel=null; EL.erreur=null; EL.depart=null; renderEL(); roReflechir();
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
function roMain(et,id){ return (et.mains[id]||[]).map(function(c,i){ return c?{i:i,c:c,k:!!RO.l[id].vu[c.u],p:coqPoints(c,et,id)}:null; }).filter(Boolean); }
/* il compte sa main : ce qu'il ne connaît pas vaut 6,5 en moyenne */
function roTotal(et,id){ return roMain(et,id).reduce(function(s,x){ return s+(x.k?x.p:6.5); },0); }
function roReflechir(){
  var et=EL.etat; if(!EL.robots||!et||!EL.ouvert) return; var ids=Object.keys(RO.l), cle=EL.version+et.phase+et.tour+et.etape+(et.pouvoir?et.pouvoir.type:''); if(RO.cle===cle) return; RO.cle=cle; RO.coup++;
  if(et.phase==='choix'){ var ch=et.choix.filter(function(c){ return !c.fait&&RO.l[c.par]; })[0]; if(ch) roPlus(function(){ var au=coqActifs(et).filter(function(x){ return x!==ch.par; }); roJouer(ch.par,ch.type==='temoin'?{type:'choisir',valeur:COQ_RANGS[coqHasard(13)]}:ch.type==='fruit'?{type:'choisir',i:coqHasard(4)}:ch.type==='sultan'?{type:'choisir',texte:EF_LOIS[coqHasard(EF_LOIS.length)]}:{type:'choisir',cible:au[coqHasard(au.length)]}); },900); return; }
  if(et.phase==='depart'){ ids.filter(function(id){ return et.mains[id]&&!et.prets[id]; }).slice(0,1).forEach(function(id){ roPlus(function(){ var m=roMain(EL.etat,id), n=coqNbVues(EL.etat,id); RO.l[id].vu={}; RO.l[id].tours=0; var vues=coqMelanger(m.slice()).slice(0,n); vues.forEach(function(x){ RO.l[id].vu[x.c.u]=1; }); /* la valse : il donne sa plus grosse carte connue, ou une carte au hasard */ var gros=vues.slice().sort(function(a,b){ return b.p-a.p; })[0], don=gros&&gros.p>=7?gros:m[coqHasard(m.length)], reste=m.filter(function(x){ return x!==don; }), petite=vues.filter(function(x){ return x!==don; }).sort(function(a,b){ return a.p-b.p; })[0]||reste[0]||m[0], montre=(reste.filter(function(x){ return x!==petite; })[0]||petite); /* au coffre, sa meilleure carte : personne ne la lui prendra */ roJouer(id,{type:'pret',vues:vues.map(function(x){ return x.i; }),donne:don.i,montre:montre.i,coffre:petite.i}); },700+Math.random()*900); }); return; }
  if(et.phase!=='jeu') return;
  /* quelqu'un peut coller ? le plus rapide y va, mais il laisse sa chance au joueur */
  roColler(et,ids); roPlaider(et); roACote(et,ids);
  /* le menteur a annoncé sa carte : le robot choisi répond */
  if(et.mensonge&&!et.pouvoir){ if(RO.l[et.mensonge.juge]) roPlus(function(){ var me=EL.etat.mensonge; if(me&&RO.l[me.juge]) roJouer(me.juge,{type:'juger',ok:roCroit(EL.etat,me)}); },1500+Math.random()*1200); return; }
  /* plusieurs cartes devant lui : il en garde une */
  if(et.etape==='choisir'&&!et.pouvoir){ if(et.offre&&RO.l[et.offre.par]) roPlus(function(){ roGarderUne(EL.etat.offre&&EL.etat.offre.par); },1500+Math.random()*900); return; }
  var q=et.pouvoir?et.pouvoir.par:et.tour, voit=ids.filter(function(id){ return et.vus&&et.vus[id]&&!(et.pouvoir&&et.pouvoir.par===id); })[0];
  if(voit) roPlus(function(){ var l=EL.etat.vus&&EL.etat.vus[voit]; if(!l) return; l.forEach(function(v){ if(v.j===voit) RO.l[voit].vu[v.c.u]=1; }); if(l[0].j==='pioche') roJouer(voit,{type:'fruit',dessous:l[0].c.r!=='A'&&coqPoints(l[0].c,EL.etat,voit)>6}); else roJouer(voit,{type:'vu'}); },1300);
  if(!RO.l[q]||voit===q) return;
  if(et.pouvoir){ roPlus(function(){ roPouvoir(q); },1100+Math.random()*700); return; }
  /* sur une figure ou un joker, on ne peut coller que tant qu'il n'a pas pioché : il laisse le temps de le faire */
  var dg=coqDessus(et), lent=dg&&(COQ_FIG[dg.r]||dg.r==='J')&&!et.interdit&&(et.mains[EL.moi]||[]).some(Boolean);
  if(et.etape==='debut') roPlus(function(){ roDebut(q); },(lent?3000:1500)+Math.random()*1000); else if(et.etape==='decider') roPlus(function(){ roDecider(q); },1500+Math.random()*1000);
}
/* il croit le menteur, sauf si l'annonce est trop belle pour être jetée */
function roCroit(et,me){ var v=me.dit, belle=v==='J'||v==='A'||v==='2'||v==='3'||v==='R'; return Math.random()<(belle?.42:.76); }
/* le menteur robot : il dit ce qu'il jette, vrai deux fois sur trois quand il le sait */
function roPose(id,a){
  var et=EL.etat; if(coqQui(et,'menteur')!==id||et.mensonge) return roJouer(id,a);
  var c=a.type==='jeter'?et.tenue:(et.mains[id]||[])[a.i], sait=c&&(a.type==='jeter'?!et.noir:!!RO.l[id].vu[c.u]), hautes=['6','7','8','9','10','V','D','5'], au=coqActifs(et).filter(function(x){ return x!==id; });
  return roJouer(id,Object.assign({},a,{annonce:sait&&Math.random()<.64?c.r:hautes[coqHasard(hautes.length)],juge:au[coqHasard(au.length)]}));
}
function roGarderUne(id){
  var et=EL.etat, o=et.offre; if(!o||o.par!==id) return; var l=o.l.slice().sort(function(a,b){ return coqPoints(a,et,id)-coqPoints(b,et,id); }), i;
  for(i=0;i<l.length;i++) if(roJouer(id,{type:'garder',u:l[i].u})) return;
}
/* à côté du tour : regarder une carte qu'on lui doit, passer la bombe, dire qu'il paiera sa dette */
function roACote(et,ids){
  var bo=et.folk&&et.folk.bombe; if(bo&&bo.libre&&RO.l[bo.id]) roPlusLibre(function(){ var e=EL.etat, b=e&&e.folk&&e.folk.bombe; if(!b||!b.libre||!RO.l[b.id]||e.phase!=='jeu') return; var l=coqActifs(e).filter(function(x){ return x!==b.id; }).sort(function(x,y){ return coqJ(e,x).score-coqJ(e,y).score; }); roJouer(b.id,{type:'role',k:'bombe',cible:Math.random()<.6?l[0]:l[coqHasard(l.length)]}); },1300+Math.random()*900);
  ids.forEach(function(id){
    if(et.voirs&&et.voirs[id]>0&&!(et.vus&&et.vus[id])&&!(et.pouvoir&&et.pouvoir.par===id)) roPlusLibre(function(){ var e=EL.etat; if(!e||e.phase!=='jeu'||!(e.voirs&&e.voirs[id]>0)||e.vus&&e.vus[id]) return; var x=roMain(e,id).filter(function(q){ return !q.k&&!coqAuCoffre(e,q.c); })[0]; if(x) roJouer(id,{type:'role',k:'voir',mien:x.i}); },1200+Math.random()*1200);
    /* 3 points par carte, c'est moins cher qu'une carte prise au hasard */
    if(coqA(et,'dette')&&!(et.payer&&et.payer[id])&&et.tour===id) roPlusLibre(function(){ var e=EL.etat; if(e&&e.phase==='jeu'&&!(e.payer&&e.payer[id])) roJouer(id,{type:'role',k:'dette'}); },500);
  });
}
/* le marché : il prend la plus petite carte visible si elle est vraiment bonne */
function roMarche(et,id){ if(!et.marche) return false; var b=et.marche.map(function(c,i){ return c?{i:i,p:coqPoints(c,et,id)}:null; }).filter(Boolean).sort(function(x,y){ return x.p-y.p; })[0]; return !!(b&&b.p<=4&&roJouer(id,{type:'marche',i:b.i})); }
function roDebut(id){
  var et=EL.etat; if(et.phase!=='jeu'||et.tour!==id||et.etape!=='debut'||et.pouvoir) return; var R=RO.l[id], m=roMain(et,id), t=roTotal(et,id), inc=m.filter(function(x){ return !x.k; }).length; R.tours++; /* de temps en temps, il oublie une carte */ if(Math.random()<.07){ var ou=m.filter(function(x){ return x.k; }); if(ou.length>1) delete R.vu[ou[coqHasard(ou.length)].c.u]; }
  if(roFolk(id,'debut')) return; et=EL.etat; if(et.tour!==id||et.etape!=='debut') return;
  /* il coque s'il se croit devant : peu de points, et presque tout connu */
  if(!et.coq&&!coqPasDeCoq(et,id)&&R.tours>1&&inc<=1&&t<=(m.length<=2?6:8)+Math.random()*3) roJouer(id,{type:'coquer'}); else if(!roMarche(et,id)) roJouer(id,{type:'piocher'}); }
function roDecider(id){
  var et=EL.etat; if(et.phase!=='jeu'||et.tour!==id||et.etape!=='decider'||et.pouvoir||!et.tenue) return; var c=et.tenue, noir=!!et.noir, /* pioche aveugle : il ne regarde pas ce qu'il tient */ p=noir?6.5:coqPoints(c,et,id), m=roMain(et,id).filter(function(x){ return !coqFigee(et,x.c); }), pire=null, pv=noir?null:coqPouvoirDe(et,c,id), copie=coqCopie(et,id), force=coqA(et,'echange')||et.force===id||(!noir&&coqRole(et,id)==='desseche'&&c.c==='r')||(copie&&copie.q==='echanger'); if(copie&&copie.q==='echanger') m=m.filter(function(x){ return x.i===copie.i; });
  if(et.mensonge) return; if(!force&&roFolk(id,'decider')) return;
  /* Coq de Hamo : sa pioche arrange ses affaires, il coque avant de la poser */
  if(coqA(et,'hamo')&&!et.coq&&!noir&&!coqPasDeCoq(et,id)&&RO.l[id].tours>1){ var tout=roMain(et,id), gros=tout.slice().sort(function(a,b){ return (b.k?b.p:6.5)-(a.k?a.p:6.5); })[0], ap=roTotal(et,id)-(gros?(gros.k?gros.p:6.5):0)+p; if(gros&&tout.filter(function(x){ return !x.k; }).length<=1&&ap<=5+Math.random()*3&&roJouer(id,{type:'coquer'})) return; }
  m.forEach(function(x){ var v=x.k?x.p:6.5; if(!pire||v>pire.v||(v===pire.v&&!x.k)) pire={x:x,v:v}; }); var gain=pire?pire.v-p:-9;
  if(pire&&(force||gain>=(pv?4.5:1.6)||(gain>.5&&!pire.x.k&&!pv))){ var su=pire.x.c.u, savait=RO.l[id].vu[su]; if(roPose(id,{type:'echanger',i:pire.x.i})){ RO.l[id].vu[c.u]=1; delete RO.l[id].vu[su]; if(EL.etat.mensonge&&savait) RO.l[id].vu[su]=savait; } else roJouer(id,{type:'jeter',auto:true}); } else if(!roPose(id,{type:'jeter'})) roJouer(id,{type:'jeter',auto:true});
}
function roPouvoir(id){
  var et=EL.etat, p=et.pouvoir; if(!p||p.par!==id) return; var R=RO.l[id], moi=roMain(et,id), adv=coqActifs(et).filter(function(x){ return x!==id&&!coqIntouchable(et,x)&&(et.mains[x]||[]).some(Boolean); }), mire=coqMire(et,id), hasard=function(l){ return l[coqHasard(l.length)]; }, passe=function(){ if(!roJouer(id,{type:'pouvoir',passer:true})) roSecours(id); };
  if(mire&&!et.mains[mire].some(function(c){ return c&&!coqFigee(et,c); })) mire=null;   /* la cible : il doit la viser */
  if(et.vus&&et.vus[id]){ et.vus[id].forEach(function(v){ R.vu[v.c.u]=1; }); roPlus(function(){ roJouer(id,{type:'vu'}); },900); return; }
  if(p.type==='don'){ var dn=moi.slice().sort(function(a,c){ return (c.k?c.p:6.5)-(a.k?a.p:6.5); })[0]; if(!dn||!roJouer(id,{type:'pouvoir',donne:dn.i})) roSecours(id); return; }   /* il donne sa plus grosse carte */
  if(p.type==='joker'){ var inc=moi.filter(function(x){ return !x.k; }).length; roJouer(id,{type:'pouvoir',figure:inc?{r:'D',c:'r'}:adv.length?{r:'R',c:'n'}:{r:'R',c:'r'}}); return; }
  if(p.type==='damerouge'||p.type==='damenoire'){ if(p.type==='damenoire'&&mire) return roVise(id,mire); var neuve=function(c){ return c&&!coqAuCoffre(et,c)&&!coqConnait(et,id,c); }, x=moi.filter(function(q){ return !q.k&&!coqAuCoffre(et,q.c); })[0], ouv=adv.filter(function(a){ return (et.mains[a]||[]).some(neuve); }); if(!x) return p.type==='damenoire'&&ouv.length?roVise(id,hasard(ouv)):passe(); if(roJouer(id,{type:'pouvoir',slot:{j:id,i:x.i}})){ R.vu[x.c.u]=1; roPlus(function(){ roJouer(id,{type:'vu'}); },1000); } return; }
  if(p.type==='roinoir'||p.type==='etoile'){ adv=coqCibles(et,p); if(!adv.length) return passe(); var b=adv.slice().sort(function(a,c){ return et.mains[a].filter(Boolean).length-et.mains[c].filter(Boolean).length||coqJ(et,a).score-coqJ(et,c).score; })[0]; if(!roJouer(id,{type:'pouvoir',cible:Math.random()<.7?b:hasard(adv)})) passe(); return; }
  if(p.type==='valetnoir'||p.type==='valetrouge'){ var g=moi.filter(function(q){ return !coqFigee(et,q.c)&&!coqIntouchable(et,id)&&(q.k?q.p>=8:Math.random()<.45); }).sort(function(a,c){ return (c.k?c.p:6.5)-(a.k?a.p:6.5); })[0]; if(!g&&coqA(et,'valetsfous')) g=hasard(moi.filter(function(q){ return !coqFigee(et,q.c); })); if(!g||!adv.length) return passe(); var v=mire||hasard(adv), sl=et.mains[v].map(function(c,i){ return c&&!coqFigee(et,c)?i:-1; }).filter(function(i){ return i>=0; }), i2=hasard(sl), prise=et.mains[v][i2]; if(!prise) return passe(); if(roJouer(id,{type:'pouvoir',slot1:{j:id,i:g.i},slot2:{j:v,i:i2}})){ if(p.type==='valetnoir'){ R.vu[prise.u]=1; roPlus(function(){ roJouer(id,{type:'vu'}); },1000); } } else passe(); return; }
  passe();
}
/* il n'a pas trouvé comment jouer son pouvoir : il essaie au hasard, pour ne bloquer personne */
function roSecours(id){
  var et=EL.etat, p=et.pouvoir, a=coqActifs(et), k, z, s=function(){ var j=a[coqHasard(a.length)], l=(et.mains[j]||[]).map(function(c,i){ return c?i:-1; }).filter(function(i){ return i>=0; }); return {j:j,i:l.length?l[coqHasard(l.length)]:0}; };
  if(!p||p.par!==id) return; for(k=0;k<60;k++){ z=s(); if(roJouer(id,{type:'pouvoir',slot:z,cible:z.j,donne:coqHasard((et.mains[id]||[]).length||1),slot1:k%2?{j:id,i:coqHasard((et.mains[id]||[]).length||1)}:s(),slot2:s(),figure:{r:'D',c:'r'}})) return; }
}
/* ce que le folklore lui donne : son fruit, ou ce qu'il a le droit de faire cette manche. Il s'en sert de temps en temps. */
function roFolk(id,quand){
  var et=EL.etat, f=et.folk, F=et.fruits&&et.fruits[id], a=coqActifs(et).filter(function(x){ return x!==id&&(et.mains[x]||[]).some(Boolean); }), k, n, z;
  if(!f||et.pouvoir||!a.length) return false; function pl(j){ var l=(et.mains[j]||[]).map(function(c,i){ return c?i:-1; }).filter(function(i){ return i>=0; }); return l.length?l[coqHasard(l.length)]:0; } function un(l){ return l[coqHasard(l.length)]; } function lourde(){ var m=roMain(et,id).sort(function(x,y){ return (y.k?y.p:6.5)-(x.k?x.p:6.5); })[0]; return m?m.i:0; }
  if(quand==='debut'&&Math.random()<.45){
    if(coqQui(et,'vieuxport')===id&&!f.fait.vieuxport){ var b=et.defausse.slice().sort(function(x,y){ return coqPoints(x,et,id)-coqPoints(y,et,id); })[0]; if(b&&coqPoints(b,et,id)<=2&&roJouer(id,{type:'role',k:'vieuxport',u:b.u})) return true; }
    if(coqQui(et,'pickpocket')===id&&!f.fait.pickpocket&&roJouer(id,{type:'role',k:'pickpocket',cible:un([coqSuivant(et,id,1),coqSuivant(et,id,-1)]),mien:lourde()})) return true;
    if(coqQui(et,'chantage')===id&&!f.fait.chantage){ z=un(a); if(roJouer(id,{type:'role',k:'chantage',slot:{j:z,i:pl(z)}})) return true; }
    if(coqQui(et,'detective')===id&&!f.fait.detective&&roJouer(id,{type:'role',k:'detective',cible:un(a),valeur:un(COQ_VALEURS)})) return true;
    if(coqQui(et,'empoisonne')===id&&!f.fait.empoisonne&&roJouer(id,{type:'role',k:'empoisonne',cible:un(a),mien:lourde()})) return true;
    if(et.mains[COQ_COUSIN]&&Math.random()<.25&&roJouer(id,{type:'role',k:'cousin',i:pl(COQ_COUSIN),mien:lourde()})) return true;
  }
  if(!F||F.util>=COQ_FRUITS[F.k]||coqFruitQuand(et,id,F.k)||Math.random()>.3) return false;
  for(n=0;n<4;n++){ z=un(a); k=F.k; var deux=(et.mains[z]||[]).map(function(c,i){ return c&&!coqAuCoffre(et,c)?i:-1; }).filter(function(i){ return i>=0; }), un2=a.filter(function(x){ return x!==z; }); if(k==='phys'&&deux.length<2) continue; coqMelanger(deux); if(roJouer(id,{type:'fruit',cible:z,cible2:un2.length?un(un2):null,slot:{j:z,i:pl(z)},slot1:k==='phys'?{j:z,i:deux[0]}:{j:id,i:lourde()},slot2:{j:z,i:k==='phys'?deux[1]:pl(z)},mien:lourde(),mien2:pl(id),valeur:un(['valetnoir','damerouge','roinoir'])})) return true; }
  return false;
}
/* l'avocat robot plaide une fois sur deux, quand on colle une carte */
function roPlaider(et){ var id=coqQui(et,'avocat'), d=et.dc; if(!id||!RO.l[id]||!d||d.par===id||RO.plaide===d.c.u||et.folk.fait.avocat) return; RO.plaide=d.c.u; if(Math.random()<.45) roPlusLibre(function(){ roJouer(id,{type:'role',k:'avocat'}); },1800+Math.random()*2200); }
function roVise(id,v){ var et=EL.etat, l=et.mains[v].map(function(c,i){ return c&&!coqAuCoffre(et,c)&&!coqConnait(et,id,c)?i:-1; }).filter(function(i){ return i>=0; }), i=l[coqHasard(l.length)]; if(i===undefined||!roJouer(id,{type:'pouvoir',slot:{j:v,i:i}})){ if(!roJouer(id,{type:'pouvoir',passer:true})) roSecours(id); } else roPlus(function(){ roJouer(id,{type:'vu'}); },1000); }
/* coller une carte de même valeur, si on la connaît */
function roColler(et,ids){
  var d=coqDessus(et), vite=et.etape==='fin'?.55:1; if(!d||et.interdit||(et.pouvoir&&et.pouvoir.attendVu)) return; coqMelanger(ids.slice()).some(function(id){ if(!et.mains[id]||coqQui(et,'zig')===id) return false; var x=roMain(et,id).filter(function(q){ return q.k&&q.p>0&&!coqCollable(et,q.c,d); })[0]; if(!x||Math.random()>RO.l[id].sur*.62) return false; var u=x.c.u, du=d.u;
    roPlusLibre(function(){ var e=EL.etat; if(!e||e.phase!=='jeu'||e.interdit) return; var t=coqDessus(e), i=(e.mains[id]||[]).map(function(c){ return c?c.u:0; }).indexOf(u); if(!t||t.u!==du||i<0||!coqFenetreOuverte(e,t,Date.now())) return; roJouer(id,{type:'coller',slot:{j:id,i:i},uid:u,sur:du}); },(2200+Math.random()*2200)*vite); return true; });
}
function roPlusLibre(f,ms){ var t=setTimeout(function(){ if(EL.robots&&EL.ouvert&&!document.hidden) f(); },ms*RO.vite); RO.minuteurs.push(t); }
