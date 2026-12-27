// @ts-nocheck — fabriqué par serveur/assembler.sh : ne pas modifier ici
/* ============================================================
   LE JEU DU COQ EN LIGNE : LE MOTEUR
   Toutes les règles du jeu, sans écran ni réseau.
   agirCoq(etat, joueurId, action, maintenant) -> {ok, etat} ou {ok:false, err}
   L'état complet reste sur le serveur (serveur-coq.js) : chaque téléphone ne
   reçoit que coqVue(etat, joueur), ce que ce joueur a le droit de voir. Contre
   des robots, tout se passe dans le téléphone.
   ============================================================ */
var COQ_COULEURS=['#FF3BD1','#3BF3FF','#FFD23F','#5BE37A','#FF8A3B','#9B5CFF','#FF3B5C','#4D7CFF'];
var COQ_RANGS=['A','2','3','4','5','6','7','8','9','10','V','D','R'];
var COQ_FIG={V:1,D:1,R:1};
var COQ_FENETRE_EGALITE=1500;   /* « en cas d'égalité, le collage est validé » */
var COQ_MAX=6;                  /* joueurs à une table */
var COQ_DERNIERE=5;             /* secondes pour coller sur la toute dernière carte, avant de compter */
var COQ_TARD=10;                /* chrono à zéro : secondes pour choisir à qui va le pouvoir de la carte jetée */
var COQ_PENALITE=1;             /* cartes à piocher quand ce n'est pas la bonne carte ; trop tard : aucune sanction (Wass, 27 décembre) */

/* pouvoirs de folklore jouables en ligne (ceux que l'app peut arbitrer seule) */
var COQ_FOLK_PARTIE=['main5','roi2','troisvues','aveugle','coqtard','coqdouble','inverse','damesko','valse',
  'roirouge','colleplus','petitemain','echange','chaos','noces','fievre'];
var COQ_FOLK_MANCHE=['traitre','russe','temoin','aveugle1','feu','duel','harissa','melange','oeil','baraka',
  'vendetta','miroir'];
var COQ_MODES=['championnat','folklore','libre'];   /* demandés par Wass le 27 décembre */
var COQ_FOLK_INCOMP=[['main5','petitemain'],['troisvues','aveugle'],['aveugle','aveugle1'],['troisvues','aveugle1'],
  ['coqtard','coqdouble'],['aveugle','melange'],['petitemain','troisvues']];

function coqClone(o){ return JSON.parse(JSON.stringify(o)); }
/* le hasard du système : personne ne peut deviner la suite du paquet */
function coqAlea(){ try{ return crypto.getRandomValues(new Uint32Array(1))[0]/4294967296; }catch(e){ return Math.random(); } }
function coqHasard(n){ return Math.floor(coqAlea()*n); }
function coqMelanger(t){ for(var i=t.length-1;i>0;i--){ var j=coqHasard(i+1), x=t[i]; t[i]=t[j]; t[j]=x; } return t; }

function coqPaquet(){
  var p=[], u=1;
  ['♥','♦','♠','♣'].forEach(function(s){
    COQ_RANGS.forEach(function(r){ p.push({u:u++,r:r,s:s,c:(s==='♥'||s==='♦')?'r':'n'}); });
  });
  for(var j=0;j<4;j++) p.push({u:u++,r:'J',s:'',c:''});
  for(var e=0;e<3;e++) p.push({u:u++,r:'E',s:'',c:''});
  return coqNumeros(coqMelanger(p));
}
/* un numéro au hasard par carte : il sert à la suivre à l'écran, il ne dit pas laquelle c'est */
function coqNumeros(l){ var pris={}; l.forEach(function(c){ if(!c) return; do{ c.u=1e6+coqHasard(8e8); }while(pris[c.u]); pris[c.u]=1; }); return l; }
function coqA(et,cle){
  if(!et.regles||et.regles.mode!=='folklore') return false;
  /* chaos total : les pouvoirs de la roue sont retirés à chaque manche */
  if(et.folk&&et.folk.roue) return cle==='chaos'||et.folk.actifs.indexOf(cle)>=0;
  return et.regles.partie.indexOf(cle)>=0||(et.folk&&et.folk.actifs&&et.folk.actifs.indexOf(cle)>=0);
}
function coqAM(et,cle){ return et.regles&&et.regles.mode==='folklore'&&et.folk&&et.folk.actifs&&et.folk.actifs.indexOf(cle)>=0; }

/* valeur d'une carte en points */
function coqPoints(c,et){
  if(!c) return 0;
  var v;
  if(c.r==='J') v=14; else if(c.r==='E') v=15;
  else if(c.r==='R') v=c.c==='r'?(et&&coqA(et,'roirouge')?-5:0):13;
  else if(c.r==='D') v=12; else if(c.r==='V') v=11; else if(c.r==='A') v=1; else v=Number(c.r);
  if(et&&coqAM(et,'harissa')&&et.folk.harissa&&coqCleValeur(c)===et.folk.harissa) v*=2;
  return v;
}
/* clé de valeur pour le tirage (as … roi, joker, étoile) */
function coqCleValeur(c){ return c.r; }
function coqNomValeur(r){
  return {A:'as',V:'valet',D:'dame',R:'roi',J:'joker',E:'étoile'}[r]||r;
}
function coqNomCarte(c){
  if(!c) return '';
  if(c.r==='J') return 'un joker'; if(c.r==='E') return 'une étoile';
  var n={A:'un as',V:'un valet',D:'une dame',R:'un roi'}[c.r]||('un '+c.r);
  return n+(COQ_FIG[c.r]?(c.c==='r'?' rouge':' noir'+(c.r==='D'?'e':'')):' '+c.s);
}

/* ---------------- LE CHRONO ----------------
   Chacun a le même temps par tour (regles.temps, en secondes ; 0 : pas de chrono).
   A zéro, n'importe quel téléphone de la table envoie « temps » : le moteur vérifie
   l'heure et le tour passe tout seul. Un joueur parti ne bloque plus personne. */
var COQ_TEMPS=20, COQ_TEMPS_CHOIX=30, COQ_TEMPS_VUE=12;
/* deux tours ratés de suite : on le croit parti, on ne l'attend plus que quelques secondes */
function coqAbsent(et,id){ var j=coqJ(et,id); return !!(j&&j.rates>=2); }
function coqCleTemps(et){
  if(et.phase==='jeu'&&et.etape==='fin'&&!et.pouvoir) return ['f'+et.nt+'.'+et.defausse.length,COQ_DERNIERE];
  if(!et.regles||!et.regles.temps) return null;
  if(et.phase==='choix') return ['c'+et.manche+'.'+et.choix.filter(function(c){ return c.fait; }).length,COQ_TEMPS_CHOIX];
  if(et.phase==='depart') return ['d'+et.manche,Math.max(COQ_TEMPS_CHOIX,et.regles.temps)];
  if(et.phase!=='jeu') return null;
  if(et.pouvoir) return et.pouvoir.attendVu?['v'+(et.pouvoir.auto?'a':'')+et.pouvoir.par+et.nt+et.defausse.length,et.pouvoir.auto?COQ_DERNIERE:COQ_TEMPS_VUE]:['p'+(et.pouvoir.tard?'x':'')+et.pouvoir.type+et.pouvoir.par+et.nt+'.'+(et.pouvoir.carte?et.pouvoir.carte.u:0),coqAbsent(et,et.pouvoir.par)?4:et.pouvoir.tard?COQ_TARD:et.regles.temps];
  return ['t'+et.nt,coqAbsent(et,et.tour)?4:et.regles.temps];
}
/* relancé à chaque étape ; après un pouvoir gagné par collage, celui qui jouait retrouve au moins 8 secondes */
function coqRegleTemps(et,maintenant){
  var k=coqCleTemps(et), h=et.chrono; if(!k){ et.chrono=null; return; } if(h&&h.k===k[0]) return;
  var d=k[1]*1000; if(h&&h.tour&&h.tour.k===k[0]) d=Math.max(8000,h.tour.reste);
  et.chrono={k:k[0],fin:maintenant+d,duree:d,tour:k[0][0]==='t'?null:h&&h.k[0]==='t'?{k:h.k,reste:Math.max(0,h.fin-maintenant)}:h&&h.tour||null};
}
function coqNouvelEtat(code,hote,nom){
  return {v:2,code:code,hote:hote,phase:'salon',cree:Date.now(),
    joueurs:[{id:hote,nom:nom,coul:COQ_COULEURS[0],score:0,elimine:false}],
    regles:{mode:'libre',limite:100,partie:[],manche:[],temps:COQ_TEMPS},
    manche:0,donneur:-1,mains:{},pioche:[],defausse:[],tour:null,etape:null,tenue:null,
    pouvoir:null,coq:null,bloques:{},prets:{},choix:[],vus:{},fenetre:null,interdit:false,
    historique:[],journal:[],folk:null,bilan:null,gagnant:null,maj:Date.now()};
}
function coqJ(et,id){ for(var i=0;i<et.joueurs.length;i++) if(et.joueurs[i].id===id) return et.joueurs[i]; return null; }
function coqNom(et,id){ var j=coqJ(et,id); return j?j.nom:'?'; }
function coqActifs(et){ return et.joueurs.filter(function(j){ return !j.elimine; }).map(function(j){ return j.id; }); }
function coqLog(et,t,type){ et.journal.push({t:t,ty:type||'',h:Date.now()}); if(et.journal.length>40) et.journal.splice(0,et.journal.length-40); }
function coqSens(et){ return coqA(et,'inverse')?-1:1; }
/* on suit les places : marche aussi quand celui qui jouait vient de quitter la partie */
function coqSuivant(et,id,sens){
  var l=et.joueurs, n=l.length, i=l.map(function(j){ return j.id; }).indexOf(id), s=sens||coqSens(et);
  for(var k=1;k<=n;k++){ var j=l[((i+s*k)%n+n)%n]; if(!j.elimine) return j.id; }
  return id;
}
/* pioche finie : la défausse est remélangée, sauf la carte du dessus (Wass, 27 décembre) */
function coqRemelanger(et){
  if(et.pioche.length||et.defausse.length<2) return;
  var dessus=et.defausse.pop(), rev={}; et.pioche=coqMelanger(et.defausse); et.defausse=[dessus]; et.couverte=null;
  /* remélangées, elles redeviennent inconnues : nouveaux numéros, et un joker n'est plus la figure qu'il était */
  et.pioche.forEach(function(c){ rev[c.u]=1; delete c.f; }); coqNumeros(et.pioche);
  if(et.sait) Object.keys(et.sait).forEach(function(id){ et.sait[id]=et.sait[id].filter(function(u){ return !rev[u]; }); });
  coqLog(et,'Pioche finie : la défausse est remélangée.','melange');
}
function coqTirerCarte(et){ coqRemelanger(et); return et.pioche.length?et.pioche.pop():null; }
/* ce que chaque joueur a vu de ses yeux dans la manche. Règlement : une étoile posée sans que
   le joueur la connaisse (échange ou collage à l'aveugle) interdit un joueur de jouer.
   Pas de liste (partie commencée avant cette règle) : on ne sait pas, l'étoile garde son rôle habituel. */
function coqVoir(et,id,c){ var l=et.sait&&et.sait[id]; if(l&&c&&l.indexOf(c.u)<0) l.push(c.u); }
function coqInconnue(et,id,c){ var l=et.sait&&et.sait[id]; return !!(l&&c&&l.indexOf(c.u)<0); }
function coqConnait(et,id,c){ var l=et.sait&&et.sait[id]; return !!(l&&c&&l.indexOf(c.u)>=0); }
function coqEtoileSurprise(et,id,c,colle){
  et.pouvoir={type:'etoile',par:id,carte:c,surprise:true}; if(colle){ et.pouvoir.colle=true; et.pouvoir.etapeAvant=et.etape; } else et.etape='pouvoir';
  coqLog(et,'★ '+coqNom(et,id)+' a posé une étoile sans le savoir : il choisit qui ne jouera pas.','pouvoir');
}
function coqDessus(et){ return et.defausse.length?et.defausse[et.defausse.length-1]:null; }
function coqDonnerCarte(et,id,n){
  var main=et.mains[id], k=0;
  for(var x=0;x<n;x++){ var c=coqTirerCarte(et); if(!c) break; main.push(c); k++; }
  return k;
}
/* le coqueur est intouchable : on peut seulement coller une carte de sa main */
function coqIntouchable(et,id){ return et.coq&&et.coq.par===id; }

/* ---------------- LA PARTIE ---------------- */
function coqTirerFolk(regles){
  /* la roue : N pouvoirs de partie, M pouvoirs de manche, sans incompatibles */
  var n=regles.nbPartie==null?2:regles.nbPartie, m=regles.nbManche==null?1:regles.nbManche;
  function ok(liste,c){ return !COQ_FOLK_INCOMP.some(function(p){
    return (p[0]===c&&liste.indexOf(p[1])>=0)||(p[1]===c&&liste.indexOf(p[0])>=0); }); }
  var pa=[], ma=[];
  coqMelanger(COQ_FOLK_PARTIE.slice()).forEach(function(c){ if(pa.length<n&&ok(pa,c)) pa.push(c); });
  coqMelanger(COQ_FOLK_MANCHE.slice()).forEach(function(c){ if(ma.length<m&&ok(pa.concat(ma),c)) ma.push(c); });
  return {partie:pa,manche:ma};
}

function coqLancerManche(et){
  et.manche++; et.nt=(et.nt||0)+1; et.regarde={};
  var actifs=coqActifs(et), places=et.joueurs.map(function(j){ return j.id; });
  et.choix=[];
  if(et.regles.mode==='folklore') coqTiragesManche(et,actifs);
  /* le gagnant de la manche commence la suivante (Wass, 27 décembre) ; celui d'avant distribue */
  if(actifs.indexOf(et.premier)<0) et.premier=coqSuivant(et,et.premier||places[0]);
  et.donneur=places.indexOf(coqSuivant(et,et.premier,-coqSens(et)));
  var p=coqPaquet(); et.pioche=p; et.defausse=[]; et.mains={};
  var nb=coqA(et,'main5')?5:(coqA(et,'petitemain')?3:4);
  actifs.forEach(function(id){ et.mains[id]=[]; for(var i=0;i<nb;i++) et.mains[id].push(et.pioche.pop()); });
  et.tenue=null; et.pouvoir=null; et.coq=null; et.bloques={}; et.prets={}; et.vus={}; et.fenetre=null;
  et.interdit=false; et.bilan=null; et.echange=null; et.sait={}; et.file=[]; et.apres=null; et.geste=null; et.couverte=null; et.donne=null; et.tdt=null; et.debut=null;
  et.phase=et.choix.length?'choix':'depart';
  et.etape=null; et.tour=null;
  coqLog(et,'Manche '+et.manche+' : '+coqNom(et,et.joueurs[et.donneur].id)+' distribue.','manche');
}
function coqTiragesManche(et,actifs){
  var manche=et.regles.manche.slice(), partie=et.regles.partie, roue=null;
  var ok=function(l,c){ return l.indexOf(c)<0&&!COQ_FOLK_INCOMP.some(function(x){
    return (x[0]===c&&l.indexOf(x[1])>=0)||(x[1]===c&&l.indexOf(x[0])>=0); }); };
  if(et.regles.partie.indexOf('chaos')>=0&&et.manche>1){
    /* la roue est relancée : autant de pouvoirs de partie qu'au départ, différents de la manche d'avant */
    var depart=et.regles.partie.filter(function(c){ return c!=='chaos'; });
    var avant=(et.folk&&et.folk.roue)||depart, n=Math.max(1,depart.length);
    roue=[]; var possibles=COQ_FOLK_PARTIE.filter(function(c){ return c!=='chaos'&&c!=='valse'; }); /* la valse : seulement à la manche 1 */
    coqMelanger(possibles.filter(function(c){ return avant.indexOf(c)<0; }))
      .forEach(function(c){ if(roue.length<n&&ok(roue,c)) roue.push(c); });
    coqMelanger(possibles)
      .forEach(function(c){ if(roue.length<n&&ok(roue,c)) roue.push(c); });
    partie=['chaos'].concat(roue);
    var dispo=COQ_FOLK_MANCHE.filter(function(c){ return manche.indexOf(c)<0&&ok(roue,c); });
    /* sans machine à pouvoirs au départ, seul la roue est relancée */
    if(manche.length&&dispo.length){ manche=[dispo[coqHasard(dispo.length)]]; }
  }
  var f={actifs:partie.concat(manche),manche:manche};
  if(roue){ f.roue=roue; coqLog(et,'Chaos total : la roue est relancée.','folk'); }
  /* équilibré : qui a déjà eu un rôle dans la partie a moins de chances de le ravoir */
  var cpt=et.cptTirs=et.cptTirs||{}, kc=null;
  function quelquun(sauf){
    var a=actifs.filter(function(x){ return x!==sauf; });
    var w=a.map(function(id){ var c=(cpt[kc]&&cpt[kc][id])||0; return 1/Math.pow(1+c,2); });
    var tot=w.reduce(function(x,y){ return x+y; },0), r=coqAlea()*tot, g=a[a.length-1];
    for(var i=0;i<a.length;i++){ r-=w[i]; if(r<=0){ g=a[i]; break; } }
    cpt[kc]=cpt[kc]||{}; cpt[kc][g]=(cpt[kc][g]||0)+1;
    return g;
  }
  var valeurs=['A','2','3','4','5','6','7','8','9','10','V','D','R','J','E'];
  manche.forEach(function(k){
    kc=k;
    if(k==='traitre'){ f.traitre={id:quelquun()}; et.choix.push({type:'traitre',par:f.traitre.id}); }
    if(k==='russe') f.russe=valeurs[coqHasard(valeurs.length)];
    if(k==='temoin'){ f.temoin={id:quelquun()}; et.choix.push({type:'temoin',par:f.temoin.id}); }
    if(k==='aveugle1') f.aveugle1=quelquun();
    if(k==='feu') f.feu=quelquun();
    if(k==='duel'&&actifs.length>=2){ var a=quelquun(); f.duel=[a,quelquun(a)]; }
    if(k==='harissa') f.harissa=valeurs[coqHasard(valeurs.length)];
    if(k==='melange') f.melange=quelquun();
    if(k==='oeil'){ f.oeil={id:quelquun()}; et.choix.push({type:'oeil',par:f.oeil.id}); }
    if(k==='baraka') f.baraka={id:quelquun(),utilise:false};
    if(k==='pileface') f.pileface=coqAlea()<.5?'pile':'face';
    if(k==='vendetta'){ f.vendetta={id:quelquun()}; et.choix.push({type:'vendetta',par:f.vendetta.id}); }
    if(k==='miroir') f.miroir=quelquun();
  });
  et.folk=f;
}
/* nombre de cartes qu'on regarde au départ */
function coqNbVues(et,id){
  if(coqA(et,'aveugle')) return 0;
  if(et.folk&&et.folk.aveugle1===id) return 0;
  return coqA(et,'troisvues')?3:2;
}
function coqDebutJeu(et){
  /* la valse : à la manche 1, après avoir regardé ses cartes, chacun en donne une à son voisin de gauche.
     Elle prend la place de celle qu'il a donnée. Pas de choix (joueur absent) : une carte au hasard. */
  if(coqValse(et)){
    var a=coqActifs(et), donnees={};
    a.forEach(function(id){ var m=et.mains[id], l=m.map(function(c,k){ return c?k:-1; }).filter(function(k){ return k>=0; }), i=et.donne&&et.donne[id]!=null?m.map(function(c){ return c&&c.u; }).indexOf(et.donne[id]):-1;
      if(i<0) i=l[coqHasard(l.length)]; donnees[id]={i:i,c:m[i]}; });
    a.forEach(function(id){ var v=coqSuivant(et,id); et.mains[v][donnees[v].i]=donnees[id].c; });
    et.echange={valse:true,u:a.map(function(id){ return donnees[id].c.u; }),reste:a.length};
    coqLog(et,'La valse : chacun a passé une carte à son voisin.','folk');
  }
  et.donne=null;
  /* règlement : la défausse commence vide, le premier joueur pioche et joue */
  et.phase='jeu';
  et.tour=et.premier&&!(coqJ(et,et.premier)||{elimine:true}).elimine?et.premier:coqSuivant(et,et.joueurs[et.donneur].id);
  et.etape='debut'; et.debut=et.tour; et.tdt=1;
  coqPasserBloques(et);
}
function coqValse(et){ return coqA(et,'valse')&&et.manche===1; }
/* au joueur suivant. Repasser par la place de celui qui a commencé ouvre un nouveau tour de table. */
function coqAvancer(et,id){
  var l=et.joueurs, n=l.length, i=l.map(function(j){ return j.id; }).indexOf(id), s=coqSens(et);
  for(var k=1;k<=n;k++){ var j=l[((i+s*k)%n+n)%n]; if(j.id===et.debut) et.tdt=(et.tdt||1)+1; if(!j.elimine) return j.id; }
  return id;
}
/* coq bridé : à chaque manche, pas de coq pendant les trois premiers tours de table (Wass, 27 décembre) */
function coqBride(et){ return coqA(et,'coqtard')&&!!et.tdt&&et.tdt<4; }
/* un joueur bloqué par une étoile saute son tour */
function coqPasserBloques(et){
  var garde=0;
  while(et.bloques[et.tour]&&garde++<20){
    delete et.bloques[et.tour];
    coqLog(et,coqNom(et,et.tour)+' est bloqué par l’étoile : il passe son tour.','etoile');
    coqRetirerRestant(et,et.tour);
    if(coqFini(et)){ coqDerniere(et); return; }
    et.tour=coqAvancer(et,et.tour);
  }
}
function coqRetirerRestant(et,id){ var i=et.coq?et.coq.restants.indexOf(id):-1; if(i>=0) et.coq.restants.splice(i,1); }
/* après un coq, tout le monde a joué son dernier tour */
function coqFini(et){ return !!(et.coq&&et.coq.joue&&!et.coq.restants.length); }
function coqFinTour(et){
  var id=et.tour; et.nt=(et.nt||0)+1;
  if(et.echange&&et.echange.reste!=null&&--et.echange.reste<=0) et.echange=null;
  et.tenue=null; et.pouvoir=null; et.apres=null; et.etape='debut';
  if(et.coq){ if(id===et.coq.par&&!et.coq.joue) et.coq.joue=true; else coqRetirerRestant(et,id); if(coqFini(et)){ coqDerniere(et); return; } }
  coqRemelanger(et); if(!et.pioche.length){ coqLog(et,'Plus aucune carte à piocher : la manche s’arrête.','manche'); coqDerniere(et); return; }
  et.tour=coqAvancer(et,id);
  if(et.coq&&et.tour===et.coq.par&&et.coq.joue){ coqDerniere(et); return; }
  coqPasserBloques(et);
}
/* avant de compter : quelques secondes pour coller sur la toute dernière carte */
function coqDerniere(et){
  et.tenue=null; et.pouvoir=null; et.apres=null; et.tour=null; et.etape='fin'; et.nt=(et.nt||0)+1;
  var d=coqDessus(et); if(!d||d.r==='E'||et.interdit||!coqActifs(et).some(function(id){ return (et.mains[id]||[]).some(Boolean); })){ coqDecompte(et); return; }
  coqLog(et,'Dernière chance de coller, puis on compte.','fin');
}

/* ---------------- LE DÉCOMPTE ---------------- */
function coqTotal(et,id){ return et.mains[id].reduce(function(s,c){ return s+coqPoints(c,et); },0); }
function coqDecompte(et){
  var a=coqActifs(et), T={}, S={}, notes=[];
  a.forEach(function(id){ T[id]=coqTotal(et,id); });
  var mini=Math.min.apply(null,a.map(function(id){ return T[id]; }));
  var coq=et.coq&&et.coq.par, coqOk=false, penal=null;
  var nb=function(id){ return et.mains[id].filter(Boolean).length; };
  if(coq){
    /* égalité avec le plus petit : coq réussi. Sauf s'il lui reste une carte à zéro (roi rouge) et qu'un autre n'a plus rien (Wass, 27 décembre) */
    coqOk=T[coq]===mini&&!(nb(coq)&&a.some(function(id){ return id!==coq&&!nb(id)&&T[id]===T[coq]; }));
    if(!coqOk){ penal=coqTirerCarte(et); }
  }
  a.forEach(function(id){ S[id]=T[id]===mini?0:T[id]; });
  if(coq&&!coqOk){
    S[coq]=T[coq]+(penal?coqPoints(penal,et):0);
    notes.push(coqNom(et,coq)+' a raté son coq : il pioche '+(penal?coqNomCarte(penal)+' (+'+coqPoints(penal,et)+')':'une carte')+'.');
  }
  if(coq&&coqOk) notes.push(coqNom(et,coq)+' a réussi son coq.');
  var gagnants=a.filter(function(id){ return S[id]===0&&!(coq&&!coqOk&&id===coq); });
  /* folklore */
  var f=et.folk||{};
  function plus(id,n,txt){ if(a.indexOf(id)<0) return; S[id]=(S[id]||0)+n; notes.push(txt); }
  if(coq&&(coqA(et,'coqdouble')||coqA(et,'coqfeu'))){ /* coqfeu : l'ancien nom du même pouvoir, pour les parties déjà commencées */
    if(coqOk) plus(coq,-5,'Coq à quitte ou double : '+coqNom(et,coq)+' enlève 5 points.');
    else plus(coq,10,'Coq à quitte ou double : '+coqNom(et,coq)+' prend 10 points de plus.');
  }
  var maxi=Math.max.apply(null,a.map(function(id){ return S[id]; }));
  if(f.traitre&&f.traitre.cible&&gagnants.indexOf(f.traitre.cible)>=0)
    plus(f.traitre.id,10,'Le traître était '+coqNom(et,f.traitre.id)+' : sa cible a gagné, il prend 10 points.');
  else if(f.traitre&&f.traitre.cible)
    notes.push('Le traître était '+coqNom(et,f.traitre.id)+' (cible : '+coqNom(et,f.traitre.cible)+'). Rien pour lui.');
  if(f.russe) a.forEach(function(id){
    if(et.mains[id].some(function(c){ return c&&c.r===f.russe; }))
      plus(id,20,'Roulette russe : '+coqNom(et,id)+' a gardé '+coqNomValeur(f.russe)+', +20.');
  });
  if(f.temoin&&f.temoin.gagnant) plus(f.temoin.gagnant,-5,'Le témoin : '+coqNom(et,f.temoin.gagnant)+' a posé '+coqNomValeur(f.temoin.valeur)+' en premier, −5.');
  if(f.feu){ if(gagnants.indexOf(f.feu)>=0) plus(f.feu,-10,'Le joueur en feu '+coqNom(et,f.feu)+' gagne : −10.');
    else plus(f.feu,5,'Le joueur en feu '+coqNom(et,f.feu)+' s’éteint : +5.'); }
  if(f.duel){ var d1=f.duel[0], d2=f.duel[1];
    if(S[d1]>S[d2]) plus(d1,5,'Duel perdu par '+coqNom(et,d1)+' : +5.');
    else if(S[d2]>S[d1]) plus(d2,5,'Duel perdu par '+coqNom(et,d2)+' : +5.'); }
  if(f.oeil&&f.oeil.victime&&S[f.oeil.victime]===maxi&&maxi>0)
    plus(f.oeil.victime,5,'Le mauvais œil frappe '+coqNom(et,f.oeil.victime)+' : +5.');
  if(f.pileface==='pile') gagnants.forEach(function(id){ plus(id,-5,'Pile : '+coqNom(et,id)+' gagne la manche, −5.'); });
  if(f.pileface==='face'&&maxi>0) a.filter(function(id){ return S[id]===maxi; }).forEach(function(id){ plus(id,5,'Face : '+coqNom(et,id)+' finit dernier, +5.'); });
  if(f.vendetta&&f.vendetta.cible&&a.indexOf(f.vendetta.cible)>=0){
    if(S[f.vendetta.id]<S[f.vendetta.cible]) plus(f.vendetta.cible,5,'Vendetta réussie : '+coqNom(et,f.vendetta.cible)+' prend 5.');
    else plus(f.vendetta.id,5,'Vendetta ratée : '+coqNom(et,f.vendetta.id)+' prend 5.');
  }
  if(f.miroir&&gagnants.indexOf(f.miroir)>=0) a.forEach(function(id){ if(id!==f.miroir) plus(id,3,'Miroir : '+coqNom(et,id)+' +3.'); });
  /* report */
  a.forEach(function(id){ var j=coqJ(et,id); j.score+=S[id]; if(j.score>=et.regles.limite){ j.elimine=true; j.sorti=et.manche; } });
  var elimines=a.filter(function(id){ return coqJ(et,id).elimine; });
  elimines.forEach(function(id){ notes.push(coqNom(et,id)+' dépasse '+et.regles.limite+' : éliminé.'); });
  et.historique.push({manche:et.manche,totaux:T,scores:S,coq:coq||null,coqOk:coqOk});
  /* du plus gros total au plus petit : l'ordre dans lequel les cartes se dévoilent. Le premier de la manche commence la suivante. */
  var ordre=a.slice().sort(function(x,y){ return T[y]-T[x]||(nb(y)?1:0)-(nb(x)?1:0)||(x===coq?1:0)-(y===coq?1:0); });
  et.premier=coqOk?coq:ordre.filter(function(id){ return id!==coq; }).pop()||coq;
  et.bilan={totaux:T,scores:S,coq:coq||null,coqOk:coqOk,gagnants:gagnants,notes:notes,
    mains:coqClone(et.mains),penal:penal,ordre:ordre,premier:et.premier};
  et.tenue=null; et.pouvoir=null; et.etape=null; et.tour=null; et.file=[];
  var restent=coqActifs(et);
  if(restent.length<=1) coqFinPartie(et,restent[0]||a.slice().sort(function(x,y){ return coqJ(et,x).score-coqJ(et,y).score; })[0]);
  else {
    et.phase='bilan';
    coqLog(et,'Fin de la manche '+et.manche+'.','manche');
  }
}

/* le championnat que l'hôte a sur son téléphone : quelle journée, quelle partie, qui ouvre avec le bonus, le classement à montrer à tous */
function coqChamp(c,par){
  function t(x,n){ return String(x==null?'':x).slice(0,n); } function nb(x,a,b,d){ x=Math.round(Number(x)); if(isNaN(x)) x=d; return Math.max(a,Math.min(b,x)); } if(!c||typeof c!=='object') c={};
  return {id:t(c.id,40),nom:t(c.nom,40)||'Championnat du Coq',journee:nb(c.journee,1,999,1),partie:nb(c.partie,1,2,1),limite:nb(c.limite,20,500,100),bonus:nb(c.bonus,0,50,10),victoire:nb(c.victoire,0,20,3),finale:nb(c.finale,0,20,1),ouvreur:c.ouvreur?t(c.ouvreur,24):null,par:par,
    lignes:(Array.isArray(c.lignes)?c.lignes:[]).slice(0,12).map(function(l){ l=l||{}; return {nom:t(l.nom,16),pts:nb(l.pts,0,9999,0),j:nb(l.j,0,999,0),v:nb(l.v,0,999,0)}; })};
}
/* qui commence la partie : le gagnant de la partie d'avant si on enchaîne, avec son bonus. Sinon, le sort (Wass, 27 décembre). */
function coqOuvrir(et,maintenant){
  var c=et.regles.mode==='championnat'&&et.regles.champ, s=c?(c.partie===2&&c.ouvreur&&coqJ(et,c.ouvreur)?{id:c.ouvreur,v:-c.bonus,serie:1}:null):coqSuite(et,maintenant), l=et.joueurs.map(function(j){ return j.id; }); et.bonus=null; et.sort=null;
  et.debutLe=maintenant; et.pid='el'+et.code+Math.floor(maintenant/1000).toString(36);   /* le même nom de partie sur tous les téléphones : elle ne compte qu'une fois */
  if(s){ et.premier=s.id; et.bonus={id:s.id,v:s.v,serie:s.serie,n:1+coqHasard(1e9)}; coqJ(et,s.id).score=s.v; return c?coqNom(et,s.id)+' a gagné la partie 1 : il ouvre la partie 2'+(s.v?', à −'+Math.abs(s.v):'')+'.':'On enchaîne : '+coqNom(et,s.id)+' commence, à −'+Math.abs(s.v)+'.'; }
  var a=l.filter(function(x){ return x!==et.ouvreur; }); if(!a.length) a=l; et.premier=et.ouvreur=a[coqHasard(a.length)]; et.sort={id:et.premier,n:1+coqHasard(1e9)};
  return '🎲 Tirage au sort : '+coqNom(et,et.premier)+' commence.';
}
/* le bonus de celui qui vient de gagner : −10, puis −20 s'il regagne. Pas après une pause de deux heures, sauf si l'hôte le veut. */
var COQ_PAUSE=2*36e5;
function coqSuite(et,maintenant){
  var s=et.suite, r=et.regles.suite; if(!s||!coqJ(et,s.id)||r===false) return null; if(r!==true&&maintenant-s.fin>COQ_PAUSE) return null;
  return {id:s.id,serie:s.serie,v:s.serie>=2?-20:-10};
}
function coqFinPartie(et,gagnant){
  et.suite={id:gagnant,serie:et.bonus&&et.bonus.id===gagnant?et.bonus.serie+1:1,fin:et.maj};
  et.phase='finpartie'; et.gagnant=gagnant; et.classement=coqClassement(et);
  coqLog(et,'Partie terminée : '+coqNom(et,gagnant)+' gagne !','fin');
}
/* le classement complet : le gagnant, puis du dernier éliminé au premier */
function coqClassement(et){
  return et.joueurs.slice().sort(function(x,y){ return (y.id===et.gagnant)-(x.id===et.gagnant)||(y.sorti||1e6)-(x.sorti||1e6)||(x.parti?1:0)-(y.parti?1:0)||x.score-y.score; })
    .map(function(j){ return {id:j.id,score:j.score,sorti:j.sorti||null,parti:!!j.parti}; });
}

/* la fiche d'une partie finie : ce qu'il faut à chaque téléphone pour la ranger dans ses parties.
   La table garde les quatre dernières : un téléphone éteint à la fin la retrouve en revenant. */
function coqFiche(et){
  var b=et.bonus, c=et.regles.champ; return {pid:et.pid,mode:et.regles.mode,limite:et.regles.limite,debut:et.debutLe||0,fin:(et.suite&&et.suite.fin)||et.maj,gagnant:et.gagnant,
    joueurs:et.joueurs.map(function(j){ return {id:j.id,nom:j.nom,coul:j.coul}; }),bonus:b?{id:b.id,v:b.v,serie:b.serie}:null,classement:et.classement,
    manches:et.historique.map(function(m){ return {scores:m.scores,coq:m.coq,h:m.h||0}; }),pouvoirs:et.regles.mode==='folklore'?{partie:et.regles.partie,manche:et.regles.manche}:null,
    champ:et.regles.mode==='championnat'&&c?{id:c.id,nom:c.nom,par:c.par,journee:c.journee,partie:c.partie}:null};
}

/* ---------------- LA RÉVÉLATION ----------------
   Les plus gros totaux d'abord, joueur après joueur ; puis les deux derniers, une carte
   chacun son tour, de la plus petite à la plus grosse (Wass, 27 décembre). Les temps
   sont en millisecondes. Le même déroulé sur tous les téléphones : le serveur s'en
   sert pour ne pas lancer la manche suivante pendant que les autres regardent. */
function coqRevelation(b){
  var l=[], t=1300, o=b&&(b.ordre||Object.keys(b.mains||{}).sort(function(x,y){ return b.totaux[y]-b.totaux[x]; }))||[]; if(!o.length) return {l:l,duree:0};
  function cartes(id){ return (b.mains[id]||[]).map(function(c,i){ return c?{i:i,p:coqPoints(c)}:null; }).filter(Boolean); }
  function pas(k,id,x){ l.push(Object.assign({t:Math.round(t),k:k,id:id},x||{})); }
  function rate(id){ t+=250; pas('rate',id); t+=1500; if(b.penal){ pas('penal',id); t+=1900; } }
  o.slice(0,-2).forEach(function(id){ var m=cartes(id); pas('joueur',id); t+=450; m.forEach(function(c){ pas('carte',id,{i:c.i}); t+=120; }); t+=300; pas('total',id); t+=1000; if(b.coq===id&&!b.coqOk) rate(id); });
  var d=o.slice(-2); if(d.length===2&&(d[1]===b.coq||(d[0]!==b.coq&&String(d[0])>String(d[1])))) d=[d[1],d[0]]; /* qui montre en premier ne dit pas qui gagne */
  pas('duel',d[0],{autre:d[1]||null}); t+=1500;
  var M=d.map(function(id){ return cartes(id).sort(function(x,y){ return x.p-y.p||x.i-y.i; }); }), n=M.reduce(function(s,m){ return s+m.length; },0), e=Math.max(620,Math.min(1050,8200/Math.max(1,n))), fait=0;
  for(var k=0;k<n;k++) d.forEach(function(id,q){ var c=M[q][k]; if(!c) return; fait++; pas('carte',id,{i:c.i,seul:true}); t+=n-fait<2?Math.max(e,1500):e; });
  t+=500; pas('verdict',b.premier||(b.coqOk?b.coq:(b.gagnants||[])[0])||o[o.length-1]); t+=1900; if(b.coq&&!b.coqOk&&d.indexOf(b.coq)>=0) rate(b.coq);
  pas('fin',null); return {l:l,duree:Math.round(t)+500};
}

/* ---------------- LE COLLAGE ---------------- */
function coqValeurCollage(c){
  if(c.r==='A') return 1; if(c.r==='V') return 11; if(c.r==='D') return 12;
  if(c.r==='R') return c.c==='r'?0:13; if(c.r==='J'||c.r==='E') return null; return Number(c.r);
}
function coqCollable(et,carte,dessus){
  if(!dessus) return 'Rien sur la défausse.';
  if(carte.r==='E') return dessus.r==='E'?'Jamais une étoile sur une étoile.':'';
  if(dessus.r==='E') return 'On ne colle rien sur une étoile.';
  if(carte.r==='J') return (COQ_FIG[dessus.r]||dessus.r==='J')?'':'Le joker se colle seulement sur une figure.';
  if(carte.r===dessus.r) return '';
  dessus=dessus.f||dessus;   /* un joker devenu une figure compte comme elle */
  if(carte.r===dessus.r) return '';
  if(coqA(et,'noces')&&carte.r==='D'&&dessus.r==='V'&&carte.c===dessus.c) return '';
  if(coqA(et,'colleplus')){
    var a=coqValeurCollage(carte), b=coqValeurCollage(dessus);
    if(a!=null&&b!=null&&Math.abs(a-b)<=1) return '';
  }
  return 'Ce n’est pas la même valeur.';
}
/* figures et joker : seulement tant que le joueur suivant n'a pas pioché */
function coqFenetreOuverte(et,dessus,maintenant){
  if(!dessus) return false;
  var vite=COQ_FIG[dessus.r]||dessus.r==='J';
  if(!vite) return true;
  if(!et.fenetre) return true;
  if(et.fenetre.ferme==null) return true;
  return maintenant-et.fenetre.ferme<COQ_FENETRE_EGALITE;
}
function coqPoser(et,carte,par,maintenant){
  var d=coqDessus(et); et.couverte=d?{u:d.u,h:maintenant||Date.now(),ouvert:!et.interdit}:null;
  et.defausse.push(carte);
  et.fenetre={pose:Date.now(),ferme:null};
  et.interdit=false;
  var f=et.folk;
  if(f&&f.temoin&&f.temoin.valeur&&!f.temoin.gagnant&&carte.r===f.temoin.valeur){
    f.temoin.gagnant=par;
    coqLog(et,'Le témoin : '+coqNom(et,par)+' pose '+coqNomValeur(carte.r)+' en premier, −5 à la fin de la manche !','folk');
  }
}
/* le pouvoir que donne une carte posée (null si aucun) */
function coqPouvoirDe(et,carte){
  if(!carte) return null;
  if(carte.r==='J') return 'joker';
  if(carte.r==='E') return 'etoile';
  if(carte.r==='R') return carte.c==='n'?'roinoir':null;
  if(carte.r==='D') return coqA(et,'damesko')?null:(carte.c==='n'?'damenoire':'damerouge');
  if(carte.r==='V') return (carte.c==='n'||coqA(et,'fievre'))?'valetnoir':'valetrouge';
  return null;
}

/* ---------------- LES ACTIONS ---------------- */
function agirCoq(et0,moi,a,maintenant){
  var et=coqClone(et0); maintenant=maintenant||Date.now();
  function non(err){ return {ok:false,err:err}; }
  function oui(){
    var g=0; et.maj=maintenant;
    while(et.pouvoir&&coqSansCible(et)&&g++<9){ coqLog(et,({joker:'Joker',etoile:'★ Étoile',roinoir:'👑 Roi noir',damenoire:'Dame noire',damerouge:'Dame rouge',valetnoir:'🗡️ Valet noir',valetrouge:'🗡️ Valet rouge'}[et.pouvoir.type])+(/^dame/.test(et.pouvoir.type)?' : aucune carte à regarder, le jeu continue.':' : personne à viser, le jeu continue.'),'jeu'); coqFinPouvoir(et); }
    /* plus rien à coller sur la dernière carte : on compte sans attendre */
    if(et.phase==='jeu'&&et.etape==='fin'&&!et.pouvoir&&(et.interdit||coqDessus(et).r==='E'||!coqActifs(et).some(function(id){ return (et.mains[id]||[]).some(Boolean); }))) coqDecompte(et);
    if(et.bilan&&!et.bilan.h) et.bilan.h=maintenant;
    var hd=et.historique[et.historique.length-1]; if(hd&&!hd.h) hd.h=maintenant;
    coqRegleTemps(et,maintenant); return {ok:true,etat:et};
  }
  var j=coqJ(et,moi); if(!a||typeof a!=='object') return non('');
  if(j&&j.rates&&!a.auto&&a.type!=='temps') j.rates=0;   /* il est revenu */
  if(j&&j.parti&&a.type!=='rejoindre') return non('Tu as quitté cette partie.');
  switch(a.type){

  case 'rejoindre':
    a.nom=String(a.nom||'').trim().slice(0,16);
    if(j){ if(j.parti) return non('Tu as quitté cette partie. Attends la prochaine.'); if(a.nom&&a.nom!==j.nom) j.nom=a.nom; return oui(); }
    if(et.phase!=='salon') return non('La partie a déjà commencé.');
    if(et.joueurs.length>=COQ_MAX) return non('La table est pleine ('+COQ_MAX+' joueurs).');
    var pris=et.joueurs.map(function(x){ return x.coul; }), nom0=a.nom||'Joueur', noms=et.joueurs.map(function(x){ return x.nom.toLowerCase(); }), nk=2; a.nom=nom0; while(noms.indexOf(a.nom.toLowerCase())>=0) a.nom=nom0.slice(0,13)+' '+nk++; /* le même prénom deux fois : Samy, puis Samy 2 */
    et.joueurs.push({id:moi,nom:a.nom,coul:COQ_COULEURS.filter(function(c){ return pris.indexOf(c)<0; })[0]||'#fff',score:0,elimine:false});
    coqLog(et,a.nom+' rejoint la table.','info');
    return oui();

  case 'nom':   /* je corrige mon prénom, avant la partie */
    var nv=String(a.nom||'').trim().slice(0,16); if(et.phase!=='salon'||!j||!nv||nv===j.nom) return non('');
    if(et.joueurs.some(function(x){ return x!==j&&x.nom.toLowerCase()===nv.toLowerCase(); })) return non('Ce prénom est déjà pris à cette table.');
    coqLog(et,j.nom+' s’appelle maintenant '+nv+'.','info'); j.nom=nv; return oui();

  case 'quitterSalon':
    if(et.phase!=='salon'||!j) return non('');
    et.joueurs=et.joueurs.filter(function(x){ return x.id!==moi; });
    if(et.hote===moi&&et.joueurs.length) et.hote=et.joueurs[0].id;
    return oui();

  case 'partir':   /* je quitte la partie pour de bon */
    if(!j||et.phase==='salon') return non('');
    coqPartir(et,moi); return oui();

  case 'retirer':   /* celui qui a créé la table enlève un joueur parti */
    if(et.hote!==moi) return non('Seul celui qui a créé la table peut enlever un joueur.');
    if(!coqJ(et,a.cible)||a.cible===moi||coqJ(et,a.cible).parti) return non('');
    /* en pleine partie, seulement quelqu'un qui ne joue plus (sans chrono, l'hôte juge) */
    if(et.phase!=='salon'&&et.regles.temps&&!coqAbsent(et,a.cible)) return non('Il joue encore. S’il rate deux tours de suite, tu pourras l’enlever.');
    if(et.phase==='salon'){ coqLog(et,coqNom(et,a.cible)+' n’est plus à la table.','info'); et.joueurs=et.joueurs.filter(function(x){ return x.id!==a.cible; }); } else coqPartir(et,a.cible);
    return oui();

  case 'regles':
    if(et.phase!=='salon') return non('Trop tard pour changer les règles.');
    if(et.hote!==moi) return non('Seul celui qui a créé la table règle la partie.');
    var r=a.regles||{};
    if(r.mode==='classique') r.mode='libre'; if(COQ_MODES.indexOf(r.mode)>=0) et.regles.mode=r.mode;
    if(r.temps!=null) et.regles.temps=Number(r.temps)?Math.max(10,Math.min(120,Math.round(Number(r.temps)))):0;
    if(r.limite) et.regles.limite=Math.max(20,Math.min(500,Number(r.limite)||100));
    if(r.suite===true||r.suite===false) et.regles.suite=r.suite;
    if(r.champ) et.regles.champ=coqChamp(r.champ,moi);
    if(et.regles.mode==='championnat'){ if(!et.regles.champ) et.regles.champ=coqChamp({},moi); et.regles.limite=et.regles.champ.limite; }
    if(Array.isArray(r.partie)) et.regles.partie=COQ_FOLK_PARTIE.filter(function(k){ return r.partie.indexOf(k)>=0; });
    if(Array.isArray(r.manche)) et.regles.manche=COQ_FOLK_MANCHE.filter(function(k){ return r.manche.indexOf(k)>=0; });
    if(r.nbPartie!=null) et.regles.nbPartie=Math.max(0,Math.min(4,Math.round(Number(r.nbPartie)||0)));
    if(r.nbManche!=null) et.regles.nbManche=Math.max(0,Math.min(3,Math.round(Number(r.nbManche)||0)));
    return oui();

  case 'champ':   /* la partie est rangée dans le championnat de l'hôte : le classement à jour, pour tout le monde */
    if(!et.regles.champ||et.regles.champ.par!==moi||(et.phase!=='finpartie'&&et.phase!=='salon')) return non('');
    et.regles.champ=coqChamp(a.champ,moi); if(a.range) et.rangee=et.pid; return oui();

  case 'roue':
    if(et.phase!=='salon'||et.hote!==moi) return non('');
    var t=coqTirerFolk(et.regles);
    et.regles.partie=t.partie; et.regles.manche=t.manche; et.regles.mode='folklore';
    coqLog(et,'La roue a tourné.','folk');
    return oui();

  case 'demarrer':
    if(et.phase!=='salon') return non('');
    if(et.hote!==moi) return non('Seul celui qui a créé la table lance la partie.');
    if(et.joueurs.length<2) return non('Il faut au moins 2 joueurs.');
    if(et.regles.mode==='folklore'&&!et.regles.partie.length&&!et.regles.manche.length)
      return non('Tourne la roue du folklore d’abord.');
    var dit=coqOuvrir(et,maintenant); coqLancerManche(et); coqLog(et,dit,'sort');
    return oui();

  case 'choisir':   /* traître, témoin, mauvais œil, vendetta */
    if(et.phase!=='choix') return non('');
    var ch=et.choix.filter(function(c){ return c.par===moi&&!c.fait; })[0];
    if(!ch) return non('');
    var f=et.folk;
    if(ch.type==='temoin'){ f.temoin.valeur=a.valeur; coqLog(et,'Le témoin '+coqNom(et,moi)+' annonce : '+coqNomValeur(a.valeur)+'. Le premier à la poser enlève 5 points.','folk'); }
    else {
      if(!coqJ(et,a.cible)||a.cible===moi) return non('Choisis un autre joueur.');
      f[ch.type].cible=ch.type==='oeil'?undefined:a.cible;
      if(ch.type==='oeil'){ f.oeil.victime=a.cible; coqLog(et,coqNom(et,moi)+' jette le mauvais œil sur '+coqNom(et,a.cible)+'.','folk'); }
      if(ch.type==='vendetta') coqLog(et,coqNom(et,moi)+' déclare la vendetta à '+coqNom(et,a.cible)+'.','folk');
      if(ch.type==='traitre') coqLog(et,'Le traître a choisi sa cible en secret.','folk');
    }
    ch.fait=true;
    if(et.choix.every(function(c){ return c.fait; })) et.phase='depart';
    return oui();

  case 'regarder':   /* je choisis les cartes de départ que je regarde : le serveur me les montre jusqu'à « pret » */
    if(et.phase!=='depart'||!et.mains[moi]||et.prets[moi]||!Array.isArray(a.vues)) return non('');
    et.regarde=et.regarde||{}; var rg=et.regarde[moi]=et.regarde[moi]||[]; et.sait=et.sait||{}; et.sait[moi]=et.sait[moi]||[];
    a.vues.forEach(function(i){ if(rg.length<coqNbVues(et,moi)&&rg.indexOf(i)<0&&et.mains[moi][i]){ rg.push(i); coqVoir(et,moi,et.mains[moi][i]); } });
    return rg.length?oui():non('');

  case 'pret':   /* j'ai regardé mes cartes de départ */
    if(et.phase!=='depart') return non('');
    if(!et.mains[moi]) return non('');
    et.prets[moi]=true;
    if(coqValse(et)&&et.mains[moi][a.donne]){ et.donne=et.donne||{}; et.donne[moi]=et.mains[moi][a.donne].u; }
    if(et.regarde&&et.regarde[moi]) a.vues=et.regarde[moi];
    if(Array.isArray(a.vues)){ et.sait=et.sait||{}; et.sait[moi]=[]; a.vues.slice(0,coqNbVues(et,moi)).forEach(function(i){ coqVoir(et,moi,et.mains[moi][i]); }); }
    if(et.folk&&et.folk.melange===moi){ if(et.sait&&et.sait[moi]) et.sait[moi]=[]; var dn=et.donne&&et.donne[moi], cd=dn!=null&&et.mains[moi].filter(function(c){ return c&&c.u===dn; })[0]; coqNumeros(coqMelanger(et.mains[moi])); if(cd) et.donne[moi]=cd.u; coqLog(et,coqNom(et,moi)+' a mélangé sa main (le grand mélange).','folk'); }
    if(coqActifs(et).every(function(id){ return et.prets[id]; })) coqDebutJeu(et);
    return oui();

  case 'coquer':
    if(et.pouvoir&&et.pouvoir.par!==moi) return non('Attends : '+coqNom(et,et.pouvoir.par)+' utilise un pouvoir.');
    if(et.phase!=='jeu'||et.tour!==moi||et.etape!=='debut') return non('Tu ne peux coquer qu’à ton tour, avant de piocher.');
    if(et.coq) return non('Quelqu’un a déjà coqué.');
    if(coqBride(et)) return non('Coq bridé : pas de coq avant le 4e tour de table. On en est au '+(et.tdt===1?'1er':et.tdt+'e')+'.');
    var autres=coqActifs(et).filter(function(x){ return x!==moi; });
    et.coq={par:moi,restants:autres,joue:false};
    coqLog(et,'🐓 TOC TOC ! '+coqNom(et,moi)+' coque. Il joue son tour, puis chacun joue une dernière fois.','coq');
    return oui();

  case 'piocher':
    if(et.phase!=='jeu'||et.tour!==moi) return non('Ce n’est pas ton tour.');
    if(et.etape!=='debut') return non('Tu as déjà pioché.');
    if(et.pouvoir) return non('Un pouvoir est en cours.');
    var c=coqTirerCarte(et);
    if(!c){ coqLog(et,'Plus aucune carte à piocher : la manche s’arrête.','manche'); coqDerniere(et); return oui(); }
    et.tenue=c; et.etape='decider'; coqVoir(et,moi,c);
    if(et.fenetre&&et.fenetre.ferme==null) et.fenetre.ferme=maintenant;
    return oui();

  case 'jeter':
    if(et.pouvoir) return non('Attends : '+coqNom(et,et.pouvoir.par)+' utilise un pouvoir.');
    if(et.phase!=='jeu'||et.tour!==moi||et.etape!=='decider') return non('');
    if(coqA(et,'echange')&&et.mains[moi].some(Boolean)) return non('Pioche imposée : tu dois l’échanger contre une de tes cartes.');
    var cj=et.tenue; et.tenue=null;
    coqPoser(et,cj,moi,maintenant);
    coqLog(et,(a.auto?'⏱️ Temps écoulé : ':'')+coqNom(et,moi)+' jette '+coqNomCarte(cj)+'.',a.auto?'temps':'jeu');
    var pv=coqPouvoirDe(et,cj);
    if(pv){ et.pouvoir={type:pv,par:moi,carte:cj}; et.etape='pouvoir'; return oui(); }
    coqFinTour(et); return oui();

  case 'echanger':
    if(et.pouvoir) return non('Attends : '+coqNom(et,et.pouvoir.par)+' utilise un pouvoir.');
    if(et.phase!=='jeu'||et.tour!==moi||et.etape!=='decider') return non('');
    var m=et.mains[moi]; a.i=Number(a.i); if(!(a.i>=0&&a.i<m.length)||a.i%1) return non('Choisis une de tes cartes.');
    var sortie=m[a.i];
    if(sortie){ coqPoser(et,sortie,moi,maintenant); coqLog(et,(a.auto?'⏱️ Temps écoulé : ':'')+coqNom(et,moi)+' garde sa pioche et jette '+coqNomCarte(sortie)+'.',a.auto?'temps':'jeu'); }
    else coqLog(et,coqNom(et,moi)+' garde sa pioche.','jeu');
    m[a.i]=et.tenue; et.tenue=null;
    if(sortie&&sortie.r==='E'&&coqInconnue(et,moi,sortie)){ coqEtoileSurprise(et,moi,sortie); return oui(); }
    /* règlement : une figure, un joker ou une étoile posés sur la défausse lancent leur pouvoir, d'où qu'ils viennent */
    var pvs=coqPouvoirDe(et,sortie);
    if(pvs){ et.pouvoir={type:pvs,par:moi,carte:sortie}; et.etape='pouvoir'; return oui(); }
    coqFinTour(et); return oui();

  case 'pouvoir':
    return coqPouvoirAction(et,moi,a,oui,non);

  case 'ranger':   /* je déplace mes cartes sur la table */
    if(et.phase!=='jeu'&&et.phase!=='depart') return non('');
    var mm=et.mains[moi]; if(!mm) return non('');
    if(a.de==null||a.vers==null||a.de<0||a.vers<0||a.de>=mm.length||a.vers>=mm.length||a.de===a.vers) return non('');
    var tmp=mm[a.de]; mm[a.de]=mm[a.vers]; mm[a.vers]=tmp;
    return oui();

  case 'vu':   /* fermer la fenêtre d'une carte regardée */
    delete et.vus[moi];
    if(et.pouvoir&&et.pouvoir.par===moi&&et.pouvoir.attendVu){ coqFinPouvoir(et); }
    return oui();

  case 'coller':
    return coqColler(et,moi,a,maintenant,oui,non);

  case 'temps':   /* le chrono est à zéro : la partie avance toute seule */
    if(!j||!et.chrono||maintenant<et.chrono.fin) return non('');
    et=coqTempsEcoule(et,maintenant);
    return oui();

  case 'suivante':
    if(et.phase!=='bilan') return non('');
    if(coqDevoile(et,maintenant)) return non('Les cartes se dévoilent encore chez les autres.');
    coqLancerManche(et); return oui();

  case 'rejouer':
    if(et.phase!=='finpartie') return non('');
    if(coqDevoile(et,maintenant)) return non('Les cartes se dévoilent encore chez les autres.');
    if(et.pid&&et.historique.length) et.passees=(et.passees||[]).concat([coqFiche(et)]).slice(-4);
    et.joueurs=et.joueurs.filter(function(x){ return !x.parti; });
    et.joueurs.forEach(function(x){ x.score=0; x.elimine=false; delete x.sorti; delete x.rates; });
    et.manche=0; et.historique=[]; et.gagnant=null; et.phase='salon'; et.bilan=null; et.donneur=-1; et.premier=null; et.classement=null; et.cptTirs={}; et.bonus=null; et.sort=null; et.pid=null; et.rangee=null; delete et.regles.suite;
    coqLog(et,'Nouvelle partie à la même table.','info');
    return oui();
  }
  return non('Action inconnue.');
}

/* la révélation tourne encore sur les téléphones (seul contre des robots, on peut la passer) */
function coqDevoile(et,maintenant){ return !et.solo&&!!(et.bilan&&et.bilan.h)&&maintenant<et.bilan.h+coqRevelation(et.bilan).duree-300; }
/* quelqu'un s'en va : ses cartes repartent sous la pioche, la partie continue sans lui */
function coqPartir(et,id){
  var j=coqJ(et,id), l=(et.mains&&et.mains[id]||[]).filter(Boolean), tour=et.phase==='jeu'&&et.tour===id; if(!j||j.parti) return;
  j.parti=true; if(!j.elimine){ j.elimine=true; j.sorti=et.manche; }
  coqLog(et,j.nom+' a quitté la partie.','info');
  if(et.hote===id) coqPasserHote(et);
  if(et.phase==='finpartie'){ et.classement=coqClassement(et); return; }
  var a=coqActifs(et); if(a.length<=1){ et.bilan=null; et.pouvoir=null; et.tenue=null; et.tour=null; et.etape=null; coqFinPartie(et,a[0]||id); return; }
  if(et.phase==='bilan') return;
  if(tour&&et.tenue){ l.push(et.tenue); et.tenue=null; }
  if(l.length) et.pioche=coqNumeros(coqMelanger(l)).concat(et.pioche);
  if(et.mains) delete et.mains[id]; delete et.prets[id]; delete et.bloques[id]; delete et.vus[id];
  if(et.phase==='choix'){ et.choix=et.choix.filter(function(c){ return c.par!==id; }); if(et.choix.every(function(c){ return c.fait; })) et.phase='depart'; return; }
  if(et.phase==='depart'){ if(a.every(function(x){ return et.prets[x]; })) coqDebutJeu(et); return; }
  et.file=(et.file||[]).filter(function(p){ return p.par!==id; });
  if(et.coq&&et.coq.par===id){ et.coq=null; coqLog(et,'Son coq est annulé.','info'); } else coqRetirerRestant(et,id);
  if(et.pouvoir&&et.pouvoir.par===id) coqFinPouvoir(et);   /* peut déjà passer au tour suivant */
  if(et.phase!=='jeu'||et.etape==='fin') return;
  if(et.tour===id){ if(et.pouvoir) et.apres='tour'; else coqFinTour(et); }   /* un autre utilise un pouvoir gagné en collant : on avance juste après */
  else if(coqFini(et)&&!et.pouvoir) coqDerniere(et);
}
function coqPasserHote(et){ var h=et.joueurs.filter(function(x){ return !x.parti&&x.id!==et.hote&&!(x.rates>=2); })[0]||et.joueurs.filter(function(x){ return !x.parti&&x.id!==et.hote; })[0]; if(h) et.hote=h.id; }

/* temps écoulé : la carte piochée est jetée. Un pouvoir laissé sans réponse part tout seul, au hasard. */
function coqTempsEcoule(et,maintenant){
  function pour(id,x){ x.auto=true; var r=agirCoq(et,id,x,maintenant); if(r.ok) et=r.etat; return r.ok; }
  function rate(id){ var j=coqJ(et,id); j.rates=(j.rates||0)+1; if(j.rates===2&&et.hote===id){ coqPasserHote(et); } }
  if(et.phase==='choix'){
    et.choix.filter(function(c){ return !c.fait; }).forEach(function(c){ var au=coqActifs(et).filter(function(x){ return x!==c.par; });
      pour(c.par,c.type==='temoin'?{type:'choisir',valeur:COQ_RANGS[coqHasard(13)]}:{type:'choisir',cible:au[coqHasard(au.length)]}); });
    return et;
  }
  if(et.phase==='depart'){ coqActifs(et).forEach(function(id){ if(et.phase==='depart'&&!et.prets[id]) pour(id,{type:'pret'}); }); return et; }
  if(et.phase!=='jeu') return et;
  if(et.pouvoir){ var p=et.pouvoir; if(p.attendVu){ delete et.vus[p.par]; coqFinPouvoir(et); return et; } if(!p.tard) rate(p.par); return coqAuto(et,maintenant); }
  if(et.etape==='fin'){ coqDecompte(et); return et; }
  var id=et.tour; rate(id);
  if(et.etape==='decider'&&et.tenue){
    var l=et.mains[id].map(function(x,i){ return x?i:-1; }).filter(function(i){ return i>=0; });
    if(coqA(et,'echange')&&l.length) pour(id,{type:'echanger',i:l[coqHasard(l.length)]}); else pour(id,{type:'jeter'});
    /* son pouvoir se lance : il a dix secondes pour choisir à qui, ensuite il part tout seul (Wass, 27 décembre) */
    if(et.pouvoir&&et.pouvoir.par===id&&!et.pouvoir.attendVu){ if(coqAbsent(et,id)) return coqAuto(et,maintenant); et.pouvoir.tard=true; }
    return et;
  }
  coqLog(et,'⏱️ Temps écoulé : '+coqNom(et,id)+' passe son tour.','temps');
  coqFinTour(et); return et;
}
/* le pouvoir en attente part tout seul, sur une cible au hasard */
function coqAuto(et,maintenant){
  var id=et.pouvoir.par, u=et.pouvoir.carte&&et.pouvoir.carte.u;
  function un(l){ return l[coqHasard(l.length)]; }
  function pour(x){ x.type='pouvoir'; x.auto=true; var r=agirCoq(et,id,x,maintenant); if(r.ok) et=r.etat; return r.ok; }
  function mienne(){ var p=et.pouvoir; return p&&p.par===id&&!p.attendVu&&(p.carte&&p.carte.u)===u?p:null; }
  function cartes(l,f){ var o=[]; l.forEach(function(q){ (et.mains[q]||[]).forEach(function(c,i){ if(c&&(!f||f(c))) o.push({j:q,i:i}); }); }); return o; }
  var p=mienne(), g=0;
  if(p&&p.type==='joker') pour({figure:un([{r:'V',c:'n'},{r:'V',c:'r'},{r:'D',c:'n'},{r:'D',c:'r'},{r:'R',c:'n'}])});
  while((p=mienne())&&g++<3){
    var a=coqActifs(et).filter(function(x){ return x===id||!coqIntouchable(et,x); }), autres=coqCibles(et,p), neuve=function(c){ return !coqConnait(et,id,c); }, l, x={passer:true};
    if((p.type==='roinoir'||p.type==='etoile')&&autres.length) x={cible:un(autres)};
    else if(p.type==='damerouge'||p.type==='damenoire'){ l=cartes([id],neuve); if(!l.length&&p.type==='damenoire') l=cartes(a,neuve); if(!l.length) l=cartes([id]); if(!l.length&&p.type==='damenoire') l=cartes(a); if(l.length) x={slot:un(l)}; }
    else if(p.type==='valetnoir'||p.type==='valetrouge'){ a=coqMelanger(a.filter(function(q){ return cartes([q]).length; })); if(a.length>1) x={slot1:un(cartes([a[0]])),slot2:un(cartes([a[1]]))}; }
    if(!pour(x)&&!pour({passer:true})){ coqFinPouvoir(et); break; }
  }
  if(et.pouvoir&&et.pouvoir.par===id&&et.pouvoir.attendVu) et.pouvoir.auto=true;
  return et;
}

/* un pouvoir est fini : s'il y en a un autre en attente (figure collée pendant ce temps-là), c'est à lui */
function coqFinPouvoir(et){
  var p=et.pouvoir, f=et.file||[]; et.pouvoir=null;
  if(p&&!p.colle) et.apres='tour'; else if(p&&p.etapeAvant&&!f.length&&et.apres!=='tour') et.etape=p.etapeAvant;   /* gagné par collage : le tour reprend où il en était */
  if(f.length){ et.pouvoir=f.shift(); et.file=f; if(!et.pouvoir.etapeAvant&&p) et.pouvoir.etapeAvant=p.etapeAvant||null; return; }
  if(et.apres==='tour'){ et.apres=null; coqFinTour(et); }
}
/* les joueurs que ce roi noir ou cette étoile peut viser */
function coqCibles(et,p){
  return coqActifs(et).filter(function(id){ if(id===p.par||coqIntouchable(et,id)) return false; if(p.type!=='etoile') return true;
    /* une étoile ne sert à rien contre quelqu'un qui n'a plus de tour dans la manche */
    return et.etape==='fin'||p.etapeAvant==='fin'?false:!et.coq||et.coq.restants.indexOf(id)>=0; });
}
/* un pouvoir qui ne peut viser personne (à deux, quand l'autre a coqué) : la partie ne s'arrête pas pour rien */
function coqSansCible(et){
  var p=et.pouvoir, moi=p.par, a=coqActifs(et), libre=function(id){ return id===moi||!coqIntouchable(et,id); }, cartes=function(id){ return (et.mains[id]||[]).some(Boolean); };
  if(p.attendVu||p.type==='joker') return false; if(p.type==='damerouge') return !cartes(moi); if(p.type==='damenoire') return !a.some(function(id){ return libre(id)&&cartes(id); });
  if(p.type==='roinoir'||p.type==='etoile') return !coqCibles(et,p).length;
  return a.filter(function(id){ return libre(id)&&cartes(id); }).length<2;
}
function coqProtege(et,cible,par){
  var f=et.folk;
  if(f&&f.baraka&&f.baraka.id===cible&&!f.baraka.utilise&&cible!==par){
    f.baraka.utilise=true;
    coqLog(et,'🪬 La baraka protège '+coqNom(et,cible)+' : le pouvoir est annulé.','folk');
    return true;
  }
  return false;
}
function coqPouvoirAction(et,moi,a,oui,non){
  var p=et.pouvoir;
  if(!p||p.par!==moi) return non('Ce pouvoir n’est pas à toi.');
  if(a.passer){ coqLog(et,coqNom(et,moi)+' n’utilise pas son pouvoir.','jeu'); coqFinPouvoir(et); return oui(); }
  var type=p.type;
  if(type==='joker'){
    if(!a.figure) return non('Choisis la figure que devient le joker.');
    var fig=a.figure;   /* 'V','D','R' + couleur */
    if(!COQ_FIG[fig.r]||(fig.c!=='n'&&fig.c!=='r')) return non('Choisis la figure que devient le joker.');
    var t={V:{n:'valetnoir',r:'valetrouge'},D:{n:'damenoire',r:'damerouge'},R:{n:'roinoir',r:null}}[fig.r][fig.c];
    if(fig.r==='D'&&coqA(et,'damesko')) t=null;
    if(fig.r==='V'&&coqA(et,'fievre')) t='valetnoir';
    et.defausse.forEach(function(c){ if(p.carte&&c.u===p.carte.u) c.f={r:fig.r,c:fig.c}; });
    coqLog(et,'Le joker de '+coqNom(et,moi)+' devient '+coqNomCarte({r:fig.r,c:fig.c,s:''})+'.','jeu');
    if(!t){ coqFinPouvoir(et); return oui(); }
    p.type=t; p.joker=true; return oui();
  }
  function slotOk(s,autoriseCoq){
    if(!s||!coqJ(et,s.j)||!et.mains[s.j]||s.i==null||!et.mains[s.j][s.i]) return false;
    if(!autoriseCoq&&coqIntouchable(et,s.j)&&s.j!==moi) return false;
    return true;
  }
  if(type==='damerouge'){
    var s=a.slot; if(!slotOk(s)||s.j!==moi) return non('Touche une de tes cartes.');
    et.vus[moi]=[{j:s.j,i:s.i,c:et.mains[s.j][s.i]}]; p.attendVu=true; coqVoir(et,moi,et.mains[s.j][s.i]);
    coqLog(et,coqNom(et,moi)+' regarde une de ses cartes.','jeu');
    return oui();
  }
  if(type==='damenoire'){
    var s2=a.slot; if(!slotOk(s2)) return non(coqIntouchable(et,a.slot&&a.slot.j)?'Le coqueur est intouchable.':'Touche une carte.');
    if(s2.j!==moi&&coqProtege(et,s2.j,moi)){ coqFinPouvoir(et); return oui(); }
    et.vus[moi]=[{j:s2.j,i:s2.i,c:et.mains[s2.j][s2.i]}]; p.attendVu=true; coqVoir(et,moi,et.mains[s2.j][s2.i]);
    coqLog(et,coqNom(et,moi)+' regarde '+(s2.j===moi?'une de ses cartes':'une carte de '+coqNom(et,s2.j))+'.','jeu');
    return oui();
  }
  if(type==='roinoir'){
    if(!a.cible||!et.mains[a.cible]||a.cible===moi) return non('Choisis un adversaire.');
    if(coqIntouchable(et,a.cible)) return non('Le coqueur est intouchable.');
    if(coqProtege(et,a.cible,moi)){ coqFinPouvoir(et); return oui(); }
    var n=coqA(et,'roi2')?2:1, k=coqDonnerCarte(et,a.cible,n);
    coqLog(et,'👑 Roi noir : '+(k?coqNom(et,a.cible)+' pioche '+k+' carte'+(k>1?'s':'')+' de plus.':'plus de carte dans la pioche.'),'pouvoir');
    coqFinPouvoir(et); return oui();
  }
  if(type==='etoile'){
    if(!a.cible||!coqJ(et,a.cible)||coqJ(et,a.cible).elimine) return non('Choisis un joueur.');
    if(coqIntouchable(et,a.cible)) return non('Le coqueur est intouchable.');
    if(coqCibles(et,p).indexOf(a.cible)<0) return non(a.cible===moi?'Choisis un autre joueur.':'Il a déjà joué son dernier tour.');
    if(coqProtege(et,a.cible,moi)){ coqFinPouvoir(et); return oui(); }
    et.bloques[a.cible]=true;
    coqLog(et,'★ Étoile : '+coqNom(et,a.cible)+' ne jouera pas son prochain tour.','pouvoir');
    coqFinPouvoir(et); return oui();
  }
  if(type==='valetnoir'||type==='valetrouge'){
    var s1=a.slot1, s3=a.slot2;
    if(!slotOk(s1)||!slotOk(s3)) return non('Touche deux cartes (pas celles du coqueur).');
    if(s1.j===s3.j&&s1.i===s3.i) return non('Deux cartes différentes.');
    if(s1.j===s3.j) return non('Les deux cartes doivent être à deux joueurs différents.');
    var vise=[s1.j,s3.j].filter(function(x){ return x!==moi; });
    for(var q=0;q<vise.length;q++) if(coqProtege(et,vise[q],moi)){ coqFinPouvoir(et); return oui(); }
    var c1=et.mains[s1.j][s1.i]; et.mains[s1.j][s1.i]=et.mains[s3.j][s3.i]; et.mains[s3.j][s3.i]=c1;
    et.echange={a:{j:s1.j,i:s1.i},b:{j:s3.j,i:s3.i},h:Date.now(),u:[et.mains[s1.j][s1.i].u,et.mains[s3.j][s3.i].u],reste:2};
    coqLog(et,(type==='valetnoir'?'🗡️ Valet noir':'🗡️ Valet rouge (à l’aveugle)')+' : '+coqNom(et,moi)+' échange une carte de '
      +coqNom(et,s1.j)+' avec une de '+coqNom(et,s3.j)+'.','pouvoir');
    if(type==='valetnoir'&&(s1.j===moi||s3.j===moi)){
      var mien=s1.j===moi?s1:s3;
      et.vus[moi]=[{j:moi,i:mien.i,c:et.mains[moi][mien.i]}]; p.attendVu=true; coqVoir(et,moi,et.mains[moi][mien.i]); return oui();
    }
    coqFinPouvoir(et); return oui();
  }
  return non('Pouvoir inconnu.');
}

/* collage raté ou trop tardif : la carte revient à sa place sans que personne la voie. Les autres
   voient seulement laquelle a bougé (geste). Pas la bonne : une carte de pénalité. Trop tard : aucune sanction. */
function coqRate(et,moi,s,carte,tard,oui){
  var nb=tard?0:coqA(et,'colleplus')?2:COQ_PENALITE, k=nb?coqDonnerCarte(et,moi,nb):0;
  et.geste={n:((et.geste&&et.geste.n)||0)+1,par:moi,j:s.j,i:s.i,u:carte.u,tard:!!tard};
  coqLog(et,(tard?'⏳ '+coqNom(et,moi)+' a voulu coller, trop tard.':'❌ '+coqNom(et,moi)+' a voulu coller, ce n’était pas la bonne carte.')+(k?' '+k+' carte'+(k>1?'s':'')+' de pénalité.':''),tard?'tard':'rate');
  return oui();
}
function coqColler(et,moi,a,maintenant,oui,non){
  if(et.phase!=='jeu') return non('On ne colle que pendant la manche.');
  if(!et.mains[moi]) return non('');
  var dessus=coqDessus(et), s=a.slot;
  if(!dessus) return non('Rien sur la défausse.');
  if(!s||!coqJ(et,s.j)||!et.mains[s.j]||!et.mains[s.j][s.i]) return non('Touche une carte.');
  if(s.j!==moi&&(a.donner==null||!et.mains[moi][a.donner])) return non('Choisis une de tes cartes à lui donner.');
  var carte=et.mains[s.j][s.i];
  /* deux joueurs collent la même carte : le plus rapide gagne, l'autre arrive trop tard */
  if(a.uid!=null&&carte.u!==a.uid) return non('Trop tard : quelqu’un a collé cette carte avant toi.');
  /* une autre carte est tombée pendant que le collage arrivait : à une seconde et demie près il compte encore, glissé juste dessous */
  if(a.sur!=null&&a.sur!==dessus.u){
    var q=et.defausse.map(function(c){ return c.u; }).lastIndexOf(a.sur), vise=et.defausse[q], cv=et.couverte;
    if(vise&&cv&&cv.u===a.sur&&cv.ouvert&&maintenant-cv.h<COQ_FENETRE_EGALITE&&!COQ_FIG[carte.r]&&!COQ_FIG[vise.r]&&carte.r!=='J'&&carte.r!=='E'&&!coqCollable(et,carte,vise)){
      coqSortir(et,moi,s,a.donner); et.defausse.splice(q+1,0,carte); et.couverte=null;
      coqLog(et,'✋ '+coqNom(et,moi)+' colle '+coqNomCarte(carte)+' juste à temps !','colle'); return oui();
    }
    return non('Trop tard : une autre carte est tombée.');
  }
  if(et.interdit) return non('★ Une étoile collée interdit le collage pour l’instant.');
  if(!coqFenetreOuverte(et,dessus,maintenant)) return coqRate(et,moi,s,carte,true,oui);
  if(coqCollable(et,carte,dessus)) return coqRate(et,moi,s,carte,false,oui);
  coqSortir(et,moi,s,a.donner);
  var fenetreAvant=et.fenetre;
  coqPoser(et,carte,moi,maintenant);
  /* la fenêtre des figures reste celle de la carte d'origine */
  if(fenetreAvant&&(COQ_FIG[carte.r]||carte.r==='J')) et.fenetre=fenetreAvant;
  coqLog(et,'✋ '+coqNom(et,moi)+' colle '+coqNomCarte(carte)+(s.j!==moi?' de '+coqNom(et,s.j)+' et lui donne une carte':'')+' !','colle');
  if(carte.r==='E'&&!coqInconnue(et,moi,carte)){ et.interdit=true; coqLog(et,'★ Étoile collée : plus de collage jusqu’à la prochaine carte jetée.','pouvoir'); return oui(); }
  var pv=coqPouvoirDe(et,carte); if(!pv) return oui();
  /* pendant le pouvoir d'un autre, on a le droit de coller : le mien attend que le sien soit fini */
  var P={type:pv,par:moi,carte:carte,colle:true,etapeAvant:et.pouvoir?null:et.etape}; if(pv==='etoile'){ P.surprise=true; coqLog(et,'★ '+coqNom(et,moi)+' a posé une étoile sans le savoir : il choisit qui ne jouera pas.','pouvoir'); }
  if(et.pouvoir) (et.file=et.file||[]).push(P); else et.pouvoir=P;
  return oui();
}
/* la carte quitte la main ; celle d'un autre joueur est remplacée par une des miennes */
function coqSortir(et,moi,s,donner){
  et.mains[s.j][s.i]=null; if(s.j!==moi){ et.mains[s.j][s.i]=et.mains[moi][donner]; et.mains[moi][donner]=null; }
  /* on retire les trous en fin de main pour garder des places stables */
  [moi,s.j].forEach(function(id){ var m=et.mains[id]; while(m.length&&m[m.length-1]===null) m.pop(); });
}

/* ---------------- CE QUE CHACUN A LE DROIT DE VOIR ----------------
   Le serveur garde l'état complet et n'envoie que cette vue. Une carte cachée n'a plus
   que son numéro (u), tiré au hasard à chaque manche. moi=null : quelqu'un qui n'est pas à la table. */
function coqUn(k,v){ var o={}; o[k]=v; return o; }
function coqVue(et0,moi){
  var et=coqClone(et0), f=et.folk, rg=et.phase==='depart'&&moi&&!et.prets[moi]&&et.regarde&&et.regarde[moi]||[];
  function dos(c){ return c?{u:c.u}:c; }
  et.pioche={length:et.pioche.length}; et.defausse=et.defausse.slice(-12); delete et.sait; delete et.cptTirs;
  Object.keys(et.mains).forEach(function(id){ et.mains[id]=et.mains[id].map(function(c,i){ return id===moi&&rg.indexOf(i)>=0?c:dos(c); }); });
  if(et.tenue&&(et.tour!==moi||!moi)) et.tenue=dos(et.tenue);
  var vus=moi&&et.vus&&et.vus[moi]; et.vus={}; if(vus) et.vus[moi]=vus; et.regarde={}; if(rg.length) et.regarde[moi]=rg;
  et.choix=et.choix.map(function(c){ return c.type==='traitre'&&c.par!==moi?{type:'secret',par:null,fait:c.fait}:c; });
  if(et.donne) et.donne=moi&&et.donne[moi]!=null?coqUn(moi,et.donne[moi]):null;   /* la valse : chacun sait seulement ce qu'il donne */
  if(f){ if(f.traitre&&f.traitre.id!==moi) delete f.traitre; if(f.baraka&&f.baraka.id!==moi&&!f.baraka.utilise) delete f.baraka; if(f.miroir&&f.miroir!==moi) delete f.miroir; }
  return et;
}
/* ============================================================
   LE SERVEUR DU JEU EN LIGNE
   Il garde l'état complet de chaque table et fait respecter les règles
   (coqmoteur.js). Un téléphone envoie ce qu'il veut faire ; il reçoit seulement
   ce que son joueur a le droit de voir (coqVue). Chaque appareil a une clé
   secrète : on ne peut pas jouer, ni regarder, à la place d'un autre.
   S : ce qui dépend de l'endroit où il tourne (base, horloge, messages).
   ============================================================ */
function coqCodeTable(){ var a='ABCDEFGHJKLMNPQRSTUVWXYZ', c=''; for(var i=0;i<4;i++) c+=a[coqHasard(a.length)]; return c; }
/* un message par joueur, sur un canal que lui seul connaît */
function coqMessages(code,version,etat,cles,maintenant){
  return Object.keys(cles).map(function(id){ var j=coqJ(etat,id); return {topic:'coq-'+code+'-'+cles[id].slice(0,32),event:'etat',payload:{etat:coqVue(etat,j&&!j.parti?id:null),version:version,maintenant:maintenant}}; });
}
async function servirCoq(q,S){
  if(!q||typeof q!=='object') return {err:'Demande illisible.'};
  var moi=String(q.moi||''), cle=String(q.cle||''), code=String(q.code||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4), l, r, v, cles, t;
  if(!/^[A-Za-z0-9_-]{3,24}$/.test(moi)||moi==='__proto__'||cle.length<20||cle.length>80) return {err:'Identité manquante.'};
  var emp=await S.empreinte(moi+':'+cle);
  if(q.a==='creer'){
    var nom=String(q.nom||'').trim().slice(0,16)||'Joueur';
    for(var k=0;k<8;k++){
      code=coqCodeTable(); var et=coqNouvelEtat(code,moi,nom); var rg=q.regles&&typeof q.regles==='object'?q.regles:{}; if(q.temps!=null) rg.temps=q.temps; et=agirCoq(et,moi,{type:'regles',regles:rg},S.maintenant()).etat||et; cles={}; cles[moi]=emp;
      if(await S.creer(code,et,cles)) return {code:code,etat:coqVue(et,moi),version:1,maintenant:S.maintenant()};
    }
    return {err:'Impossible de créer la table, réessaie.'};
  }
  if(code.length!==4) return {err:'Le code fait 4 lettres.'};
  for(var essai=0;essai<8;essai++){
    l=await S.lire(code); if(!l) return {absent:true}; cles=l.cles||{}; var place=Object.prototype.hasOwnProperty.call(cles,moi)?cles[moi]:null, bon=place===emp;
    if(q.a==='voir') return q.v===l.version&&bon?{meme:true,maintenant:S.maintenant()}:{etat:coqVue(l.etat,bon?moi:null),version:l.version,maintenant:S.maintenant(),membre:bon};
    if(q.a!=='jouer'||!q.action||typeof q.action!=='object') return {err:'Demande illisible.'};
    if(q.action.type==='rejoindre'?(place&&!bon):!bon) return {err:'Cette place est prise par un autre appareil.'};
    t=S.maintenant(); r=agirCoq(l.etat,moi,q.action,t);
    if(!r.ok) return {err:r.err||'',refus:true,etat:coqVue(l.etat,bon?moi:null),version:l.version,maintenant:t};
    if(q.action.type==='rejoindre') cles[moi]=emp;
    /* celui qui s'en va, ou qu'on enlève, est prévenu une dernière fois ; sa clé n'ouvre plus la table */
    var avant=Object.assign({},cles); if(q.action.type==='quitterSalon'||q.action.type==='partir') delete cles[moi]; if(q.action.type==='retirer') delete cles[String(q.action.cible)];
    v=await S.ecrire(code,l.version,r.etat,cles);
    if(v){ await S.prevenir(coqMessages(code,v,r.etat,avant,t)); return {etat:coqVue(r.etat,cles[moi]?moi:null),version:v,maintenant:t}; }
  }
  return {err:'Le réseau est occupé, réessaie.'};
}
export {servirCoq};
