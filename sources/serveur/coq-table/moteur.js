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

/* pouvoirs de folklore jouables en ligne (ceux que l'app peut arbitrer seule) */
var COQ_FOLK_PARTIE=['main5','roi2','troisvues','aveugle','coqtard','coqdouble','inverse','damesko','valse',
  'roirouge','colleplus','petitemain','echange','chaos','noces','fievre'];
var COQ_FOLK_MANCHE=['traitre','russe','temoin','aveugle1','feu','duel','harissa','melange','oeil','baraka',
  'vendetta','miroir'];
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
function coqCleTemps(et){
  if(!et.regles||!et.regles.temps) return null;
  if(et.phase==='choix') return ['c'+et.manche+'.'+et.choix.filter(function(c){ return c.fait; }).length,COQ_TEMPS_CHOIX];
  if(et.phase==='depart') return ['d'+et.manche,Math.max(COQ_TEMPS_CHOIX,et.regles.temps)];
  if(et.phase!=='jeu') return null;
  if(et.pouvoir) return et.pouvoir.attendVu?['v'+et.pouvoir.par+et.nt+et.defausse.length,COQ_TEMPS_VUE]:['p'+et.pouvoir.type+et.pouvoir.par+et.nt+'.'+et.defausse.length,et.regles.temps];
  return ['t'+et.nt,et.regles.temps];
}
/* relancé à chaque étape ; après un pouvoir gagné par collage, celui qui jouait retrouve au moins 8 secondes */
function coqRegleTemps(et,maintenant){
  var k=coqCleTemps(et), h=et.chrono; if(!k){ et.chrono=null; return; } if(h&&h.k===k[0]) return;
  var d=k[1]*1000; if(h&&h.tour&&h.tour.k===k[0]) d=Math.max(8000,h.tour.reste);
  et.chrono={k:k[0],fin:maintenant+d,duree:d,tour:k[0][0]==='t'?null:h&&h.k[0]==='t'?{k:h.k,reste:Math.max(0,h.fin-maintenant)}:h&&h.tour||null};
}
function coqNouvelEtat(code,hote,nom){
  return {v:1,code:code,hote:hote,phase:'salon',cree:Date.now(),
    joueurs:[{id:hote,nom:nom,coul:COQ_COULEURS[0],score:0,elimine:false}],
    regles:{mode:'classique',limite:100,partie:[],manche:[],temps:COQ_TEMPS},
    manche:0,donneur:-1,mains:{},pioche:[],defausse:[],tour:null,etape:null,tenue:null,
    pouvoir:null,coq:null,bloques:{},prets:{},choix:[],vus:{},fenetre:null,interdit:false,
    historique:[],journal:[],folk:null,bilan:null,gagnant:null,maj:Date.now()};
}
function coqJ(et,id){ for(var i=0;i<et.joueurs.length;i++) if(et.joueurs[i].id===id) return et.joueurs[i]; return null; }
function coqNom(et,id){ var j=coqJ(et,id); return j?j.nom:'?'; }
function coqActifs(et){ return et.joueurs.filter(function(j){ return !j.elimine; }).map(function(j){ return j.id; }); }
function coqLog(et,t,type){ et.journal.push({t:t,ty:type||'',h:Date.now()}); if(et.journal.length>40) et.journal.splice(0,et.journal.length-40); }
function coqSens(et){ return coqA(et,'inverse')?-1:1; }
function coqSuivant(et,id){
  var a=coqActifs(et), i=a.indexOf(id), s=coqSens(et);
  return a[((i+s)%a.length+a.length)%a.length];
}
function coqTirerCarte(et){
  if(!et.pioche.length){
    if(et.defausse.length<2) return null;
    var dessus=et.defausse.pop();
    et.pioche=coqMelanger(et.defausse); et.defausse=[dessus];
    if(et.sait){ var rev={}; et.pioche.forEach(function(c){ rev[c.u]=1; }); Object.keys(et.sait).forEach(function(id){ et.sait[id]=et.sait[id].filter(function(u){ return !rev[u]; }); }); } /* remélangées, elles redeviennent inconnues */
    coqNumeros(et.pioche);
    coqLog(et,'La défausse est remélangée dans la pioche.','info');
  }
  return et.pioche.pop();
}
/* ce que chaque joueur a vu de ses yeux dans la manche. Règlement : une étoile posée sans que
   le joueur la connaisse (échange ou collage à l'aveugle) interdit un joueur de jouer.
   Pas de liste (partie commencée avant cette règle) : on ne sait pas, l'étoile garde son rôle habituel. */
function coqVoir(et,id,c){ var l=et.sait&&et.sait[id]; if(l&&c&&l.indexOf(c.u)<0) l.push(c.u); }
function coqInconnue(et,id,c){ var l=et.sait&&et.sait[id]; return !!(l&&c&&l.indexOf(c.u)<0); }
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
  var actifs=coqActifs(et);
  et.donneur=(et.donneur+1)%et.joueurs.length;
  while(et.joueurs[et.donneur].elimine) et.donneur=(et.donneur+1)%et.joueurs.length;
  et.choix=[];
  if(et.regles.mode==='folklore') coqTiragesManche(et,actifs);
  var p=coqPaquet(); et.pioche=p; et.defausse=[]; et.mains={};
  var nb=coqA(et,'main5')?5:(coqA(et,'petitemain')?3:4);
  actifs.forEach(function(id){ et.mains[id]=[]; for(var i=0;i<nb;i++) et.mains[id].push(et.pioche.pop()); });
  et.tenue=null; et.pouvoir=null; et.coq=null; et.bloques={}; et.prets={}; et.vus={}; et.fenetre=null;
  et.interdit=false; et.bilan=null; et.echange=null; et.sait={};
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
    roue=[];
    coqMelanger(COQ_FOLK_PARTIE.filter(function(c){ return c!=='chaos'&&avant.indexOf(c)<0; }))
      .forEach(function(c){ if(roue.length<n&&ok(roue,c)) roue.push(c); });
    coqMelanger(COQ_FOLK_PARTIE.filter(function(c){ return c!=='chaos'; }))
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
  /* la valse : à la première manche, chacun passe une carte au voisin */
  if(coqA(et,'valse')&&et.manche===1){
    var a=coqActifs(et), donnees={};
    a.forEach(function(id){ var m=et.mains[id], i=coqHasard(m.length); donnees[id]={i:i,c:m[i]}; });
    a.forEach(function(id){ var v=coqSuivant(et,id); et.mains[v][donnees[v].i]=donnees[id].c; });
    coqLog(et,'La valse : chacun a passé une carte à son voisin.','folk');
  }
  et.phase='jeu';
  et.tour=coqSuivant(et,et.joueurs[et.donneur].id);
  et.etape='debut';
  coqPasserBloques(et);
}
/* un joueur bloqué par une étoile saute son tour */
function coqPasserBloques(et){
  var garde=0;
  while(et.bloques[et.tour]&&garde++<20){
    delete et.bloques[et.tour];
    coqLog(et,coqNom(et,et.tour)+' est bloqué par l’étoile : il passe son tour.','etoile');
    if(et.coq) coqRetirerRestant(et,et.tour);
    if(et.phase!=='jeu') return;
    et.tour=coqSuivant(et,et.tour);
  }
}
function coqRetirerRestant(et,id){
  if(!et.coq) return;
  var i=et.coq.restants.indexOf(id); if(i>=0) et.coq.restants.splice(i,1);
  if(!et.coq.restants.length&&et.coq.joue) coqDecompte(et);
}
function coqFinTour(et){
  var id=et.tour; et.nt=(et.nt||0)+1;
  if(et.echange&&et.echange.reste!=null&&--et.echange.reste<=0) et.echange=null;
  et.tenue=null; et.pouvoir=null; et.etape='debut';
  if(et.coq){
    if(id===et.coq.par&&!et.coq.joue){ et.coq.joue=true; }
    else coqRetirerRestant(et,id);
    if(et.phase!=='jeu') return;
    if(et.coq.joue&&!et.coq.restants.length){ coqDecompte(et); return; }
  }
  et.tour=coqSuivant(et,id);
  if(et.coq&&et.tour===et.coq.par){ coqDecompte(et); return; }
  coqPasserBloques(et);
}

/* ---------------- LE DÉCOMPTE ---------------- */
function coqTotal(et,id){ return et.mains[id].reduce(function(s,c){ return s+coqPoints(c,et); },0); }
function coqDecompte(et){
  var a=coqActifs(et), T={}, S={}, notes=[];
  a.forEach(function(id){ T[id]=coqTotal(et,id); });
  var mini=Math.min.apply(null,a.map(function(id){ return T[id]; }));
  var coq=et.coq&&et.coq.par, coqOk=false, penal=null;
  if(coq){
    coqOk=T[coq]===mini;   /* égalité avec le plus petit : coq réussi */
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
  function plus(id,n,txt){ S[id]=(S[id]||0)+n; notes.push(txt); }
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
  if(f.vendetta&&f.vendetta.cible){
    if(S[f.vendetta.id]<S[f.vendetta.cible]) plus(f.vendetta.cible,5,'Vendetta réussie : '+coqNom(et,f.vendetta.cible)+' prend 5.');
    else plus(f.vendetta.id,5,'Vendetta ratée : '+coqNom(et,f.vendetta.id)+' prend 5.');
  }
  if(f.miroir&&gagnants.indexOf(f.miroir)>=0) a.forEach(function(id){ if(id!==f.miroir) plus(id,3,'Miroir : '+coqNom(et,id)+' +3.'); });
  /* report */
  a.forEach(function(id){ var j=coqJ(et,id); j.score+=S[id]; if(j.score>=et.regles.limite) j.elimine=true; });
  var elimines=a.filter(function(id){ return coqJ(et,id).elimine; });
  elimines.forEach(function(id){ notes.push(coqNom(et,id)+' dépasse '+et.regles.limite+' : éliminé.'); });
  et.historique.push({manche:et.manche,totaux:T,scores:S,coq:coq||null,coqOk:coqOk});
  et.bilan={totaux:T,scores:S,coq:coq||null,coqOk:coqOk,gagnants:gagnants,notes:notes,
    mains:coqClone(et.mains),penal:penal};
  et.tenue=null; et.pouvoir=null; et.etape=null;
  var restent=coqActifs(et);
  if(restent.length<=1){
    et.phase='finpartie';
    et.gagnant=restent[0]||a.slice().sort(function(x,y){ return coqJ(et,x).score-coqJ(et,y).score; })[0];
    coqLog(et,'Partie terminée : '+coqNom(et,et.gagnant)+' gagne !','fin');
  } else {
    et.phase='bilan';
    coqLog(et,'Fin de la manche '+et.manche+'.','manche');
  }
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
function coqPoser(et,carte,par,commentVenue){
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
  function oui(){ et.maj=maintenant; if(et.pouvoir&&coqSansCible(et)){ coqLog(et,({joker:'Joker',etoile:'★ Étoile',roinoir:'👑 Roi noir',damenoire:'Dame noire',damerouge:'Dame rouge',valetnoir:'🗡️ Valet noir',valetrouge:'🗡️ Valet rouge'}[et.pouvoir.type])+' : personne à viser, le jeu continue.','jeu'); coqFinPouvoir(et); } coqRegleTemps(et,maintenant); return {ok:true,etat:et}; }
  var j=coqJ(et,moi); if(!a||typeof a!=='object') return non('');
  switch(a.type){

  case 'rejoindre':
    a.nom=String(a.nom||'').trim().slice(0,16);
    if(j){ if(a.nom&&a.nom!==j.nom) j.nom=a.nom; return oui(); }
    if(et.phase!=='salon') return non('La partie a déjà commencé.');
    if(et.joueurs.length>=8) return non('La table est pleine (8 joueurs).');
    var pris=et.joueurs.map(function(x){ return x.coul; });
    et.joueurs.push({id:moi,nom:a.nom||'Joueur',coul:COQ_COULEURS.filter(function(c){ return pris.indexOf(c)<0; })[0]||'#fff',score:0,elimine:false});
    coqLog(et,(a.nom||'Un joueur')+' rejoint la table.','info');
    return oui();

  case 'quitterSalon':
    if(et.phase!=='salon'||!j) return non('');
    et.joueurs=et.joueurs.filter(function(x){ return x.id!==moi; });
    if(et.hote===moi&&et.joueurs.length) et.hote=et.joueurs[0].id;
    return oui();

  case 'regles':
    if(et.phase!=='salon') return non('Trop tard pour changer les règles.');
    if(et.hote!==moi) return non('Seul celui qui a créé la table règle la partie.');
    var r=a.regles||{};
    if(r.mode==='classique'||r.mode==='folklore') et.regles.mode=r.mode;
    if(r.temps!=null) et.regles.temps=Number(r.temps)?Math.max(10,Math.min(120,Math.round(Number(r.temps)))):0;
    if(r.limite) et.regles.limite=Math.max(20,Math.min(500,Number(r.limite)||100));
    if(Array.isArray(r.partie)) et.regles.partie=COQ_FOLK_PARTIE.filter(function(k){ return r.partie.indexOf(k)>=0; });
    if(Array.isArray(r.manche)) et.regles.manche=COQ_FOLK_MANCHE.filter(function(k){ return r.manche.indexOf(k)>=0; });
    if(r.nbPartie!=null) et.regles.nbPartie=Math.max(0,Math.min(4,Math.round(Number(r.nbPartie)||0)));
    if(r.nbManche!=null) et.regles.nbManche=Math.max(0,Math.min(3,Math.round(Number(r.nbManche)||0)));
    return oui();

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
    coqLancerManche(et);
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
    if(et.regarde&&et.regarde[moi]) a.vues=et.regarde[moi];
    if(Array.isArray(a.vues)){ et.sait=et.sait||{}; et.sait[moi]=[]; a.vues.slice(0,coqNbVues(et,moi)).forEach(function(i){ coqVoir(et,moi,et.mains[moi][i]); }); }
    if(et.folk&&et.folk.melange===moi){ if(et.sait&&et.sait[moi]) et.sait[moi]=[]; coqNumeros(coqMelanger(et.mains[moi])); coqLog(et,coqNom(et,moi)+' a mélangé sa main (le grand mélange).','folk'); }
    if(coqActifs(et).every(function(id){ return et.prets[id]; })) coqDebutJeu(et);
    return oui();

  case 'coquer':
    if(et.pouvoir&&et.pouvoir.par!==moi) return non('Attends : '+coqNom(et,et.pouvoir.par)+' utilise un pouvoir.');
    if(et.phase!=='jeu'||et.tour!==moi||et.etape!=='debut') return non('Tu ne peux coquer qu’à ton tour, avant de piocher.');
    if(et.coq) return non('Quelqu’un a déjà coqué.');
    if(coqA(et,'coqtard')&&et.manche<4) return non('Coq bridé : pas de coq avant la 4e manche.');
    var autres=coqActifs(et).filter(function(x){ return x!==moi; });
    et.coq={par:moi,restants:autres,joue:false};
    coqLog(et,'🐓 TOC TOC ! '+coqNom(et,moi)+' coque. Il joue son tour, puis chacun joue une dernière fois.','coq');
    return oui();

  case 'piocher':
    if(et.phase!=='jeu'||et.tour!==moi) return non('Ce n’est pas ton tour.');
    if(et.etape!=='debut') return non('Tu as déjà pioché.');
    if(et.pouvoir) return non('Un pouvoir est en cours.');
    var c=coqTirerCarte(et);
    if(!c){ coqLog(et,'Plus aucune carte à piocher : on compte les points.','manche'); coqDecompte(et); return oui(); }
    et.tenue=c; et.etape='decider'; coqVoir(et,moi,c);
    if(et.fenetre&&et.fenetre.ferme==null) et.fenetre.ferme=maintenant;
    return oui();

  case 'jeter':
    if(et.pouvoir) return non('Attends : '+coqNom(et,et.pouvoir.par)+' utilise un pouvoir.');
    if(et.phase!=='jeu'||et.tour!==moi||et.etape!=='decider') return non('');
    if(coqA(et,'echange')) return non('Pioche imposée : tu dois l’échanger contre une de tes cartes.');
    var cj=et.tenue; et.tenue=null;
    coqPoser(et,cj,moi);
    coqLog(et,coqNom(et,moi)+' jette '+coqNomCarte(cj)+'.','jeu');
    var pv=coqPouvoirDe(et,cj);
    if(pv){ et.pouvoir={type:pv,par:moi,carte:cj}; et.etape='pouvoir'; return oui(); }
    coqFinTour(et); return oui();

  case 'echanger':
    if(et.pouvoir) return non('Attends : '+coqNom(et,et.pouvoir.par)+' utilise un pouvoir.');
    if(et.phase!=='jeu'||et.tour!==moi||et.etape!=='decider') return non('');
    var m=et.mains[moi]; a.i=Number(a.i); if(!(a.i>=0&&a.i<m.length)||a.i%1) return non('Choisis une de tes cartes.');
    var sortie=m[a.i];
    if(sortie){ coqPoser(et,sortie,moi); coqLog(et,coqNom(et,moi)+' garde sa pioche et jette '+coqNomCarte(sortie)+'.','jeu'); }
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
    coqLancerManche(et); return oui();

  case 'rejouer':
    if(et.phase!=='finpartie') return non('');
    et.joueurs.forEach(function(x){ x.score=0; x.elimine=false; });
    et.manche=0; et.historique=[]; et.gagnant=null; et.phase='salon'; et.bilan=null; et.donneur=-1;
    coqLog(et,'Nouvelle partie à la même table.','info');
    return oui();
  }
  return non('Action inconnue.');
}

/* temps écoulé : on fait le minimum à la place du joueur, sans jamais utiliser un pouvoir pour lui */
function coqTempsEcoule(et,maintenant){
  function pour(id,x){ var r=agirCoq(et,id,x,maintenant); if(r.ok) et=r.etat; return r.ok; }
  if(et.phase==='choix'){
    et.choix.filter(function(c){ return !c.fait; }).forEach(function(c){ var au=coqActifs(et).filter(function(x){ return x!==c.par; });
      pour(c.par,c.type==='temoin'?{type:'choisir',valeur:COQ_RANGS[coqHasard(13)]}:{type:'choisir',cible:au[coqHasard(au.length)]}); });
    return et;
  }
  if(et.phase==='depart'){ coqActifs(et).forEach(function(id){ if(et.phase==='depart'&&!et.prets[id]) pour(id,{type:'pret'}); }); return et; }
  if(et.phase!=='jeu') return et;
  if(et.pouvoir){ var p=et.pouvoir; if(!p.attendVu) coqLog(et,'⏱️ Temps écoulé : '+coqNom(et,p.par)+' n’utilise pas son pouvoir.','temps'); delete et.vus[p.par]; coqFinPouvoir(et); return et; }
  var id=et.tour;
  if(et.etape==='decider'&&et.tenue){
    var c=et.tenue, m=et.mains[id], l=m.map(function(x,i){ return x?i:-1; }).filter(function(i){ return i>=0; });
    if(coqA(et,'echange')&&l.length){ var i=l[coqHasard(l.length)], s=m[i]; m[i]=c; c=s; }
    et.tenue=null; coqPoser(et,c,id); coqLog(et,'⏱️ Temps écoulé : '+coqNom(et,id)+' jette '+coqNomCarte(c)+'.','temps');
  } else coqLog(et,'⏱️ Temps écoulé : '+coqNom(et,id)+' passe son tour.','temps');
  coqFinTour(et); return et;
}

function coqFinPouvoir(et){
  var p=et.pouvoir; et.pouvoir=null;
  if(p&&p.colle){ et.etape=p.etapeAvant||et.etape; return; }   /* pouvoir gagné par collage : le tour reprend */
  coqFinTour(et);
}
/* un pouvoir qui ne peut viser personne (à deux, quand l'autre a coqué) : la partie ne s'arrête pas pour rien */
function coqSansCible(et){
  var p=et.pouvoir, moi=p.par, a=coqActifs(et), libre=function(id){ return id===moi||!coqIntouchable(et,id); }, cartes=function(id){ return (et.mains[id]||[]).some(Boolean); };
  if(p.attendVu||p.type==='joker') return false; if(p.type==='damerouge') return !cartes(moi); if(p.type==='damenoire') return !a.some(function(id){ return libre(id)&&cartes(id); });
  if(p.type==='roinoir'||p.type==='etoile') return !a.some(function(id){ return id!==moi&&libre(id); });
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
    coqLog(et,'👑 Roi noir : '+coqNom(et,a.cible)+' pioche '+k+' carte'+(k>1?'s':'')+' de plus.','pouvoir');
    coqFinPouvoir(et); return oui();
  }
  if(type==='etoile'){
    if(!a.cible||!coqJ(et,a.cible)||coqJ(et,a.cible).elimine) return non('Choisis un joueur.');
    if(coqIntouchable(et,a.cible)) return non('Le coqueur est intouchable.');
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

function coqColler(et,moi,a,maintenant,oui,non){
  if(et.phase!=='jeu') return non('On ne colle que pendant la manche.');
  if(!et.mains[moi]) return non('');
  if(et.pouvoir) return non('Attends la fin du pouvoir en cours.');
  if(et.interdit) return non('★ Une étoile collée interdit le collage pour l’instant.');
  var dessus=coqDessus(et);
  if(!dessus) return non('Rien sur la défausse.');
  var s=a.slot;
  if(!s||!coqJ(et,s.j)||!et.mains[s.j]||!et.mains[s.j][s.i]) return non('Touche une carte.');
  if(s.j!==moi&&(a.donner==null||!et.mains[moi][a.donner])) return non('Choisis une de tes cartes à lui donner.');
  if(!coqFenetreOuverte(et,dessus,maintenant)) return non('Trop tard : le joueur suivant a déjà pioché.');
  var carte=et.mains[s.j][s.i];
  /* deux joueurs collent la même carte : le plus rapide gagne, l'autre arrive trop tard (sans pénalité) */
  if(a.uid!=null&&carte.u!==a.uid) return non('Trop tard : quelqu’un a collé cette carte avant toi.');
  var raison=coqCollable(et,carte,dessus);
  if(raison){
    /* collage raté : la carte reste, carte(s) de pénalité */
    var nb=coqA(et,'colleplus')?2:1, k=coqDonnerCarte(et,moi,nb);
    coqLog(et,'❌ Collage raté de '+coqNom(et,moi)+' ('+coqNomCarte(carte)+' sur '+coqNomCarte(dessus)+') : '+k+' carte'+(k>1?'s':'')+' de pénalité.','rate');
    return oui();
  }
  et.mains[s.j][s.i]=null;
  if(s.j!==moi){ et.mains[s.j][s.i]=et.mains[moi][a.donner]; et.mains[moi][a.donner]=null; }
  /* on retire les trous en fin de main pour garder des places stables */
  [moi,s.j].forEach(function(id){ var m=et.mains[id]; while(m.length&&m[m.length-1]===null) m.pop(); });
  var fenetreAvant=et.fenetre;
  coqPoser(et,carte,moi);
  /* la fenêtre des figures reste celle de la carte d'origine */
  if(fenetreAvant&&(COQ_FIG[carte.r]||carte.r==='J')) et.fenetre=fenetreAvant;
  coqLog(et,'✋ '+coqNom(et,moi)+' colle '+coqNomCarte(carte)+(s.j!==moi?' de '+coqNom(et,s.j)+' et lui donne une carte':'')+' !','colle');
  if(carte.r==='E'&&coqInconnue(et,moi,carte)){ coqEtoileSurprise(et,moi,carte,true); return oui(); }
  if(carte.r==='E'){ et.interdit=true; coqLog(et,'★ Étoile collée : plus de collage jusqu’à la prochaine carte jetée.','pouvoir'); return oui(); }
  var pv=coqPouvoirDe(et,carte);
  if(pv&&pv!=='etoile'){ et.pouvoir={type:pv,par:moi,carte:carte,colle:true,etapeAvant:et.etape}; }
  return oui();
}

/* ---------------- CE QUE CHACUN A LE DROIT DE VOIR ----------------
   Le serveur garde l'état complet et n'envoie que cette vue. Une carte cachée n'a plus
   que son numéro (u), tiré au hasard à chaque manche. moi=null : quelqu'un qui n'est pas à la table. */
function coqVue(et0,moi){
  var et=coqClone(et0), f=et.folk, rg=et.phase==='depart'&&moi&&!et.prets[moi]&&et.regarde&&et.regarde[moi]||[];
  function dos(c){ return c?{u:c.u}:c; }
  et.pioche={length:et.pioche.length}; et.defausse=et.defausse.slice(-12); delete et.sait; delete et.cptTirs;
  Object.keys(et.mains).forEach(function(id){ et.mains[id]=et.mains[id].map(function(c,i){ return id===moi&&rg.indexOf(i)>=0?c:dos(c); }); });
  if(et.tenue&&(et.tour!==moi||!moi)) et.tenue=dos(et.tenue);
  var vus=moi&&et.vus&&et.vus[moi]; et.vus={}; if(vus) et.vus[moi]=vus; et.regarde={}; if(rg.length) et.regarde[moi]=rg;
  et.choix=et.choix.map(function(c){ return c.type==='traitre'&&c.par!==moi?{type:'secret',par:null,fait:c.fait}:c; });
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
  return etat.joueurs.filter(function(j){ return cles[j.id]; }).map(function(j){ return {topic:'coq-'+code+'-'+cles[j.id].slice(0,32),event:'etat',payload:{etat:coqVue(etat,j.id),version:version,maintenant:maintenant}}; });
}
async function servirCoq(q,S){
  if(!q||typeof q!=='object') return {err:'Demande illisible.'};
  var moi=String(q.moi||''), cle=String(q.cle||''), code=String(q.code||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4), l, r, v, cles, t;
  if(!/^[A-Za-z0-9_-]{3,24}$/.test(moi)||moi==='__proto__'||cle.length<20||cle.length>80) return {err:'Identité manquante.'};
  var emp=await S.empreinte(moi+':'+cle);
  if(q.a==='creer'){
    var nom=String(q.nom||'').trim().slice(0,16)||'Joueur';
    for(var k=0;k<8;k++){
      code=coqCodeTable(); var et=coqNouvelEtat(code,moi,nom); if(q.temps!=null) et=agirCoq(et,moi,{type:'regles',regles:{temps:q.temps}},S.maintenant()).etat; cles={}; cles[moi]=emp;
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
    if(q.action.type==='rejoindre') cles[moi]=emp; if(q.action.type==='quitterSalon') delete cles[moi];
    v=await S.ecrire(code,l.version,r.etat,cles);
    if(v){ await S.prevenir(coqMessages(code,v,r.etat,cles,t)); return {etat:coqVue(r.etat,moi),version:v,maintenant:t}; }
  }
  return {err:'Le réseau est occupé, réessaie.'};
}
export {servirCoq};
