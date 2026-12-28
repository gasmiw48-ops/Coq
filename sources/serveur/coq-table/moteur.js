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

/* ---------------- LE FOLKLORE EN LIGNE ----------------
   Les pouvoirs de partie viennent de la roue, ceux de manche de la machine. Le moteur
   arbitre tout ce qu'une machine peut voir. Pour ce qui se passe à voix haute (parler,
   chanter, célébrer), un joueur signale l'infraction et la table vote. « Les mains sous la
   table » et « Le gaucher » restent réservés aux vraies cartes : chacun est chez soi. */
var COQ_FOLK_PARTIE=['main5','roi2','troisvues','aveugle','coqtard','coqdouble','inverse','damesko','valse',
  'roirouge','colleplus','petitemain','echange','chaos','noces','fievre','collerisque','damesplus','valetsfous','paires',
  'figx2','vieuxport','roisgreve','etoilefilante','mirage','derby','cousin','silence','zorna','tchatche',
  'marche','choix2','noire','valetsko','huit','mariage','jokersor','demirouge','hamo','prolong','decouvert','rappel','dedomm','cinq','boulet','maintendue','chance','dette','finale'];
var COQ_FOLK_MANCHE=['traitre','russe','temoin','aveugle1','feu','duel','harissa','melange','oeil','baraka',
  'vendetta','sept','quartier','pickpocket','fantome','chouchou','puni','muet','gourmand','pacte','chantage',
  'toutourien','loup','dj','avocat','sequestre','mainsac','pigeon','ambianceur','sultan','chanson',
  'bombe','folie','jumeaux','carteor','garde','rire','chaises','coffre','detective','empoisonne','cameleon','arrondi','mire','tortue','mulet','menteur','juge','zig'];
/* à voix haute : points par infraction ; 0 : une carte de pénalité */
var COQ_VOIX={silence:5,zorna:2,tchatche:5,ambianceur:3,sultan:3,chanson:0,muet:0,rire:0};
var COQ_VOIX_SEULE=['silence','zorna','tchatche','ambianceur','sultan','chanson','muet','rire','juge'];
var COQ_RIRES=3;   /* interdit de rire : trois cartes au plus par joueur et par manche (Wass) */
var COQ_MENTEUR=12;   /* secondes pour dire « je te crois » ou « tu mens » */
/* ceux où un joueur est désigné, sans rien choisir au départ */
var COQ_DESIGNES=['quartier','pickpocket','fantome','chouchou','puni','muet','gourmand','loup','dj','avocat','sequestre','mainsac','pigeon','ambianceur','sultan','chanson','vieuxport','dedomm','chantage',
  'bombe','coffre','detective','empoisonne','cameleon','mire','tortue','mulet','menteur','juge','zig'];
var COQ_MODES=['championnat','folklore','libre'];   /* demandés par Wass le 27 décembre */
var COQ_FOLK_INCOMP=[['main5','petitemain'],['troisvues','aveugle'],['aveugle','aveugle1'],['troisvues','aveugle1'],
  ['coqtard','coqdouble'],['aveugle','melange'],['petitemain','troisvues'],['troisvues','chouchou'],['ambianceur','silence'],['zorna','silence'],
  ['zorna','tchatche'],['zorna','muet'],['collerisque','colleplus'],['damesplus','damesko'],['damesplus','figx2'],['valetsfous','fievre'],['figx2','damesko'],
  ['figx2','roi2'],['figx2','roisgreve'],['chouchou','aveugle'],['chouchou','petitemain'],['puni','aveugle'],['muet','silence'],['gourmand','echange'],
  ['chanson','silence'],['loup','pacte'],['vieuxport','echange'],['roisgreve','roi2'],['roisgreve','roirouge'],['mirage','damesko'],['mirage','damesplus'],
  ['tchatche','silence'],['tchatche','muet'],['mainsac','aveugle'],['puni','aveugle1'],['chouchou','aveugle1'],['mainsac','aveugle1'],
  ['choix2','noire'],['choix2','gourmand'],['noire','gourmand'],['valetsko','fievre'],['valetsko','valetsfous'],['valetsko','figx2'],['mariage','paires'],['demirouge','roirouge'],
  ['decouvert','aveugle'],['decouvert','mainsac'],['maintendue','aveugle'],['maintendue','troisvues'],['maintendue','petitemain'],['chaises','coffre'],['menteur','silence']];
function coqBrouille(l,c){ return l.indexOf(c)>=0||COQ_FOLK_INCOMP.some(function(p){ return (p[0]===c&&l.indexOf(p[1])>=0)||(p[1]===c&&l.indexOf(p[0])>=0); }); }
/* ce pouvoir a-t-il un sens à cette table ? */
function coqUtile(c,n,voix,manche){ if(COQ_VOIX_SEULE.indexOf(c)>=0&&!voix) return false; if(['pacte','derby','jumeaux','garde','maintendue'].indexOf(c)>=0&&n<3) return false; if(['derby','boulet','maintendue'].indexOf(c)>=0&&!(manche>1)) return false; /* jamais au départ, tout le monde est à zéro */ if(c==='cousin'&&n>5) return false; if(c==='valse'&&manche>1) return false; return true; }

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

/* valeur d'une carte en points ; id : dans la main de qui (les rôles secrets changent des valeurs) */
function coqPoints(c,et,id){
  if(!c) return 0;
  var v, ro=et&&id?coqRole(et,id):null;
  if(c.r==='J') v=et&&coqA(et,'jokersor')?0:14; else if(c.r==='E') v=et&&coqA(et,'etoilefilante')?0:15;
  else if(c.r==='R') v=c.c==='r'?(ro==='dechu'?13:et&&coqA(et,'roirouge')?-5:0):(ro==='eclipse'?20:13);
  else if(c.r==='D') v=12; else if(c.r==='V') v=11; else if(c.r==='A') v=ro==='leste'?11:1; else v=Number(c.r);
  if(c.r==='7'&&et&&(coqAM(et,'sept')||ro==='mordu')) v=17;
  if(et&&c.r==='R'&&id&&et.fx&&et.fx.anan&&et.fx.anan[id]&&v>0) v=0;
  if(et&&c.c==='r'&&v>0&&coqA(et,'demirouge')) v=Math.ceil(v/2);
  if(et&&coqAM(et,'harissa')&&et.folk.harissa&&coqCleValeur(c)===et.folk.harissa) v*=2;
  if(et&&coqAM(et,'carteor')&&et.folk.carteor&&coqCleValeur(c)===et.folk.carteor) v=0;
  if(et&&et.fx&&et.fx.venin&&et.fx.venin[c.u]) v+=10;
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
  /* en folklore, il y a d'abord un fruit, un rôle ou une roue à lire : trente secondes de plus */
  if(et.phase==='depart') return ['d'+et.manche,Math.max(COQ_TEMPS_CHOIX,et.regles.temps)+(et.regles.mode==='folklore'&&et.folk&&(et.folk.rolesJeu||et.folk.roue||et.regles.fruits&&et.manche===1)?30:0)];
  if(et.phase!=='jeu') return null;
  if(et.mensonge&&!et.pouvoir) return ['q'+et.nt,coqAbsent(et,et.mensonge.juge)?3:COQ_MENTEUR];
  if(et.pouvoir) return et.pouvoir.attendVu?['v'+(et.pouvoir.auto?'a':'')+et.pouvoir.par+coqNt(et)+(et.pouvoir.carte?et.pouvoir.carte.u:0)+'.'+(et.pouvoir.fait||0),et.pouvoir.auto?COQ_DERNIERE:COQ_TEMPS_VUE]:['p'+(et.pouvoir.tard?'x':'')+et.pouvoir.type+et.pouvoir.par+coqNt(et)+'.'+(et.pouvoir.carte?et.pouvoir.carte.u:0)+'.'+(et.pouvoir.fait||0),coqAbsent(et,et.pouvoir.par)?4:et.pouvoir.tard?COQ_TARD:et.pouvoir.type==='don'?Math.min(COQ_TARD,et.regles.temps):et.regles.temps];
  return ['t'+et.nt,coqAbsent(et,et.tour)?4:et.regles.temps];
}
/* le tour où ce pouvoir est né : si le suivant pioche sans attendre, le tour change mais pas le temps qu'il reste pour s'en servir */
function coqNt(et){ var p=et.pouvoir; return p&&p.nt!=null?p.nt:et.nt; }
/* relancé à chaque étape ; après un pouvoir gagné par collage, celui qui jouait retrouve au moins 8 secondes */
function coqRegleTemps(et,maintenant){
  var k=coqCleTemps(et), h=et.chrono; if(!k){ et.chrono=null; return; } if(h&&h.k===k[0]) return;
  var d=k[1]*1000; if(h&&h.tour&&h.tour.k===k[0]) d=Math.max(8000,h.tour.reste);
  et.chrono={k:k[0],fin:maintenant+d,duree:d,tour:k[0][0]==='t'?null:h&&h.k[0]==='t'?{k:h.k,reste:Math.max(0,h.fin-maintenant)}:h&&h.tour||null};
}
/* le nom secret du canal de la voix : seuls les joueurs de la table le reçoivent */
function coqSecret(){ var s='', i; for(i=0;i<5;i++) s+=coqHasard(1e9).toString(36); return s; }
function coqNouvelEtat(code,hote,nom){
  return {v:2,code:code,vx:coqSecret(),hote:hote,phase:'salon',cree:Date.now(),
    joueurs:[{id:hote,nom:nom,coul:COQ_COULEURS[0],score:0,elimine:false}],
    regles:{mode:'libre',limite:100,partie:[],manche:[],temps:COQ_TEMPS},
    manche:0,donneur:-1,mains:{},pioche:[],defausse:[],tour:null,etape:null,tenue:null,
    pouvoir:null,coq:null,bloques:{},prets:{},choix:[],vus:{},fenetre:null,interdit:false,
    historique:[],journal:[],folk:null,bilan:null,gagnant:null,maj:Date.now()};
}
/* son compte : l'identifiant et la photo, vérifiés par le serveur ; sa couleur, si personne ne l'a à cette table */
function coqCompteDe(et,j,c){
  if(!j||!c) return; j.cid=c.id; if(c.photo) j.photo=c.photo; else delete j.photo;
  if(c.coul&&et.phase==='salon'&&COQ_COULEURS.indexOf(c.coul)>=0&&!et.joueurs.some(function(x){ return x!==j&&x.coul===c.coul; })) j.coul=c.coul;
}
/* collages réussis et ratés de chacun, pour les stats des comptes */
function coqCompteur(et,id,k,n){ var c=et.cpt=et.cpt||{}, l=c[id]=c[id]||[0,0]; l[k]=Math.max(0,l[k]+(n||1)); }
function coqJ(et,id){ for(var i=0;i<et.joueurs.length;i++) if(et.joueurs[i].id===id) return et.joueurs[i]; return null; }
function coqNom(et,id){ var j=coqJ(et,id); return j?j.nom:id===COQ_COUSIN?'le cousin du bled':'?'; }
/* « de Samy », « d’Ana », « du cousin » */
function coqAu(et,id){ return id===COQ_COUSIN?'au cousin du bled':'à '+coqNom(et,id); }
function coqDe(et,id){ var n=coqNom(et,id); return id===COQ_COUSIN?'du cousin du bled':/^[aeiouyàâäéèêëîïôöùûü]/i.test(n)?'d\u2019'+n:'de '+n; }
function coqActifs(et){ return et.joueurs.filter(function(j){ return !j.elimine; }).map(function(j){ return j.id; }); }
function coqLog(et,t,type){ et.journal.push({t:t,ty:type||'',h:Date.now()}); if(et.journal.length>40) et.journal.splice(0,et.journal.length-40); }
function coqSens(et){ return (coqA(et,'inverse')?-1:1)*(et.sens||1); }   /* et.sens : le 5 qui tourne */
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
/* le coqueur est intouchable : on peut seulement coller une carte de sa main. Pareil pour le fantôme, et pour celui que le litchi rend invisible. */
/* la cible : tant qu'on peut la viser, les pouvoirs des autres tombent sur elle */
function coqMire(et,par){ var c=coqQui(et,'mire'), j=c&&coqJ(et,c); return c&&c!==par&&j&&!j.elimine&&et.mains[c]&&!coqIntouchable(et,c)?c:null; }
/* il a gagné le droit de regarder une de ses cartes (rappel, dédommagement, porte-bonheur, mirabelle) */
function coqGagneVue(et,id,n){ if(!et.mains[id]) return; et.voirs=et.voirs||{}; et.voirs[id]=Math.min(9,(et.voirs[id]||0)+(n||1)); }
/* le dédommagement : un seul joueur, tiré au sort à chaque manche (Wass, 28 décembre) ; une manche commencée avant garde l'ancienne règle, pour tous */
function coqDedommage(et,id,par){ var d=coqQui(et,'dedomm'); if(d&&d!==id) return; if(id!==par&&coqA(et,'dedomm')&&et.mains[id]&&et.mains[id].some(Boolean)) coqGagneVue(et,id); }
/* sa pioche reste cachée : la pioche aveugle, ou la poire */
function coqNoir(et,id){ return coqA(et,'noire')||!!(et.fx&&et.fx.poir&&et.fx.poir[id]); }
function coqAuCoffre(et,c){ return !!(c&&et.fx&&et.fx.coffre&&et.fx.coffre.u===c.u); }
function coqDitFigee(et,c){ return coqAuCoffre(et,c)?'Cette carte est au coffre : personne n’y touche.':'Cette carte est pétrifiée : ni échange, ni collage.'; }
function coqIntouchable(et,id){ return !!((et.coq&&et.coq.par===id)||coqQui(et,'fantome')===id||(et.fx&&et.fx.suke&&et.fx.suke[id])); }
function coqPourquoi(et,id){ return et.coq&&et.coq.par===id?'Le coqueur est intouchable.':coqQui(et,'fantome')===id?'Le fantôme : aucun pouvoir ne l’atteint.':coqNom(et,id)+' est invisible jusqu’à son prochain tour.'; }

/* ---------------- LA PARTIE ---------------- */
/* ---------- LE TIRAGE QUI SE SOUVIENT ----------
   Wass, 28 décembre : « souvent les mêmes choses reviennent en folklore ». a garde, pour chaque pouvoir, combien de
   tirages il a passés sans sortir alors qu'il le pouvait ; on tire au hasard dans le tiers qui attend depuis le plus
   longtemps. Sert à la partie en ligne et à la partie sur table (ui.js). */
function coqSacCaler(a,cles){
  var v=cles.map(function(c){ return a[c]; }).filter(function(x){ return typeof x==='number'; }).sort(function(x,y){ return x-y; }), neufs=cles.filter(function(c){ return typeof a[c]!=='number'; });
  if(!v.length) coqMelanger(neufs).forEach(function(c,i){ a[c]=i; }); else neufs.forEach(function(c){ a[c]=v[v.length>>1]; });   /* un pouvoir tout neuf entre au milieu des autres */
  return a;
}
function coqSacTirer(a,liste){ if(!liste.length) return null; var l=coqMelanger(liste.slice()).sort(function(x,y){ return (a[y]||0)-(a[x]||0); }); return l[coqHasard(Math.ceil(l.length*.35))]; }
function coqSacSortir(a,liste,c){ liste.forEach(function(x){ a[x]=(a[x]||0)+1; }); a[c]=0; return c; }
/* la mémoire de la table en ligne : celle du téléphone de l'hôte au départ, puis la table compte elle-même */
function coqAttente(et,v){
  var o=et.attente, neuve=!o; if(neuve) o=et.attente={partie:{},manche:{}}; if(neuve&&v&&typeof v==='object') ['partie','manche'].forEach(function(g){ var q=v[g], L=g==='partie'?COQ_FOLK_PARTIE:COQ_FOLK_MANCHE; if(!q||typeof q!=='object') return; L.forEach(function(c){ var n=Math.round(Number(q[c])); if(q[c]!=null&&n>=0) o[g][c]=Math.min(9999,n); }); });
  coqSacCaler(o.partie,COQ_FOLK_PARTIE); coqSacCaler(o.manche,COQ_FOLK_MANCHE); return o;
}
function coqTirerFolk(regles,joueurs,att){
  /* la roue et la machine : N pouvoirs de partie, M pouvoirs de manche, sans incompatibles */
  var n=regles.nbPartie==null?2:regles.nbPartie, m=regles.nbManche==null?1:regles.nbManche, nj=joueurs||4, pa=[], ma=[], o=att||coqAttente({}), l, c;
  while(pa.length<n){ l=COQ_FOLK_PARTIE.filter(function(x){ return pa.indexOf(x)<0&&coqUtile(x,nj,regles.voix,1)&&!coqBrouille(pa,x); }); c=coqSacTirer(o.partie,l); if(!c) break; pa.push(coqSacSortir(o.partie,l,c)); }
  while(ma.length<m){ l=COQ_FOLK_MANCHE.filter(function(x){ return ma.indexOf(x)<0&&coqUtile(x,nj,regles.voix,1)&&!coqBrouille(pa.concat(ma),x); }); c=coqSacTirer(o.manche,l); if(!c) break; ma.push(coqSacSortir(o.manche,l,c)); }
  return {partie:pa,manche:ma};
}

function coqLancerManche(et){
  et.manche++; et.nt=(et.nt||0)+1; et.regarde={};
  var actifs=coqActifs(et), places=et.joueurs.map(function(j){ return j.id; });
  et.choix=[];
  if(et.regles.mode==='folklore') coqTiragesManche(et,actifs); else et.folk=null;
  /* le gagnant de la manche commence la suivante (Wass, 27 décembre) ; celui d'avant distribue */
  if(actifs.indexOf(et.premier)<0) et.premier=coqSuivant(et,et.premier||places[0]);
  et.donneur=places.indexOf(coqSuivant(et,et.premier,-coqSens(et)));
  var p=coqPaquet(); et.pioche=p; et.defausse=[]; et.mains={};
  var nb=coqA(et,'main5')?5:(coqA(et,'petitemain')?3:4);
  var ar=et.arme||{}, sieste={}; actifs.forEach(function(id){ var n=nb+(coqQui(et,'mulet')===id?1:0)+(et.folk&&et.folk.boulet&&et.folk.boulet.indexOf(id)>=0?1:0);
    if(ar[id]&&ar[id].acer){ ar[id].acer--; n=Math.max(2,Math.min(3,n-1)); coqLog(et,'\u{1F4AA} Acérola : '+coqNom(et,id)+' commence avec '+n+' cartes.','folk'); }
    if(ar[id]&&ar[id].dodo){ ar[id].dodo--; sieste[id]=true; coqLog(et,'\u{1F4A4} '+coqNom(et,id)+' dort : il ne regarde aucune de ses cartes.','folk'); }
    et.mains[id]=[]; for(var i=0;i<n;i++) et.mains[id].push(et.pioche.pop()); });
  if(coqA(et,'cousin')){ et.mains[COQ_COUSIN]=[]; for(var k=0;k<4;k++) et.mains[COQ_COUSIN].push(et.pioche.pop()); }
  et.marche=coqA(et,'marche')?[et.pioche.pop(),et.pioche.pop(),et.pioche.pop()]:null;
  et.fx=Object.keys(sieste).length?{dodo:sieste}:{}; et.sens=1; et.voirs={}; et.offre=null; et.noir=false; et.mensonge=null; et.visibles=[]; et.montres={}; et.coffre=null; et.der={}; et.derFig=null; et.dc=null; et.signal=null; et.force=null; et.remise=null; et.montree=null; et.montre=null; et.dernierPv=null; et.regard=null;
  et.tenue=null; et.pouvoir=null; et.coq=null; et.bloques={}; et.prets={}; et.vus={}; et.fenetre=null; et.tiens=null;
  et.interdit=false; et.bilan=null; et.echange=null; et.sait={}; et.file=[]; et.apres=null; et.geste=null; et.couverte=null; et.donne=null; et.tdt=null; et.debut=null;
  et.phase=et.choix.length?'choix':'depart';
  et.etape=null; et.tour=null;
  coqLog(et,'Manche '+et.manche+' : '+coqNom(et,et.joueurs[et.donneur].id)+' distribue.','manche');
}
var COQ_VALEURS=['A','2','3','4','5','6','7','8','9','10','V','D','R','J','E'], COQ_COUSIN='cousin';
function coqTiragesManche(et,actifs){
  var manche=et.regles.manche.slice(), partie=et.regles.partie, roue=null;
  if(partie.indexOf('chaos')>=0&&et.manche>1){
    /* la roue est relancée : autant de pouvoirs de partie qu'au départ, différents de la manche d'avant */
    var depart=partie.filter(function(c){ return c!=='chaos'; });
    var avant=(et.folk&&et.folk.roue)||depart, n=Math.max(1,depart.length);
    roue=[]; var att=coqAttente(et), possibles=COQ_FOLK_PARTIE.filter(function(c){ return c!=='chaos'&&coqUtile(c,actifs.length,et.regles.voix,et.manche); }); /* la valse : seulement à la manche 1 */
    while(roue.length<n){ var lr=possibles.filter(function(c){ return roue.indexOf(c)<0&&!coqBrouille(roue,c); }), ln=lr.filter(function(c){ return avant.indexOf(c)<0; }), cr=coqSacTirer(att.partie,ln.length?ln:lr); if(!cr) break; roue.push(coqSacSortir(att.partie,lr,cr)); }
    partie=['chaos'].concat(roue);
    var dispo=COQ_FOLK_MANCHE.filter(function(c){ return coqUtile(c,actifs.length,et.regles.voix,et.manche)&&manche.indexOf(c)<0&&!coqBrouille(roue,c); });
    /* sans machine à pouvoirs au départ, seul la roue est relancée */
    if(manche.length&&dispo.length){ manche=[coqSacSortir(att.manche,dispo,coqSacTirer(att.manche,dispo))]; }
  }
  /* à deux joueurs, un pacte ou un derby n'a plus de sens : il dort pour la manche */
  manche=manche.filter(function(c){ return coqUtile(c,actifs.length,true,1); });
  var f=et.folk={actifs:partie.concat(manche),manche:manche,qui:{},fait:{}};
  if(roue){ f.roue=roue; coqLog(et,'Chaos total : la roue est relancée.','folk'); }
  partie.concat(manche).forEach(function(k){ coqDesigner(et,k,actifs); });
  if(et.regles.roles>0) coqRolesTirer(et,actifs);
  if(et.regles.fruits&&et.manche===1) coqFruitsPioche(et,actifs);
}
/* équilibré : qui a déjà eu un rôle dans la partie a moins de chances de le ravoir */
function coqQuelquun(et,k,actifs,sauf){
  var cpt=et.cptTirs=et.cptTirs||{}, a=actifs.filter(function(x){ return x!==sauf; });
  var w=a.map(function(id){ var c=(cpt[k]&&cpt[k][id])||0; return 1/Math.pow(1+c,2); });
  var tot=w.reduce(function(x,y){ return x+y; },0), r=coqAlea()*tot, g=a[a.length-1];
  for(var i=0;i<a.length;i++){ r-=w[i]; if(r<=0){ g=a[i]; break; } }
  cpt[k]=cpt[k]||{}; cpt[k][g]=(cpt[k][g]||0)+1;
  return g;
}
/* ce que chaque pouvoir prépare pour la manche : un joueur désigné, une valeur tirée, un choix à faire */
function coqDesigner(et,k,actifs){
  var f=et.folk, q=function(sauf){ return coqQuelquun(et,k,actifs,sauf); };
  if(COQ_DESIGNES.indexOf(k)>=0) f.qui[k]=q();
  if(k==='traitre'){ f.traitre={id:q()}; et.choix.push({type:'traitre',par:f.traitre.id}); }
  if(k==='russe') f.russe=COQ_VALEURS[coqHasard(COQ_VALEURS.length)];
  if(k==='temoin'){ f.temoin={id:q()}; et.choix.push({type:'temoin',par:f.temoin.id}); }
  if(k==='aveugle1') f.aveugle1=q();
  if(k==='feu') f.feu=q();
  if(k==='duel'&&actifs.length>=2){ var a=q(); f.duel=[a,q(a)]; }
  if(k==='pacte'&&actifs.length>=3){ var b=q(); f.pacte=[b,q(b)]; }
  if(k==='harissa') f.harissa=COQ_VALEURS[coqHasard(COQ_VALEURS.length)];
  if(k==='carteor') f.carteor=COQ_VALEURS[coqHasard(COQ_VALEURS.length)];
  if(k==='bombe') f.bombe={id:f.qui.bombe,libre:false};
  if(k==='jumeaux'&&actifs.length>=3){ var ju=q(); f.jumeaux=[ju,q(ju)]; }
  if(k==='garde'&&actifs.length>=3){ var gc=q(); f.garde=[gc,q(gc)]; }
  /* le boulet et la main tendue : le premier et le dernier du classement, avec leurs ex æquo ; personne si tout le monde est à égalité */
  if((k==='boulet'||k==='maintendue')&&et.manche>1){ var cl=actifs.map(function(id){ return coqJ(et,id).score; }), bo=(k==='boulet'?Math.min:Math.max).apply(null,cl), qu=actifs.filter(function(id){ return coqJ(et,id).score===bo; }); if(qu.length<actifs.length) f[k]=qu; }
  if(k==='melange') f.melange=q();
  if(k==='oeil'){ f.oeil={id:q()}; et.choix.push({type:'oeil',par:f.oeil.id}); }
  if(k==='baraka') f.baraka={id:q(),utilise:false};
  if(k==='pileface') f.pileface=coqAlea()<.5?'pile':'face';
  if(k==='toutourien') f.double=coqAlea()<.5;
  if(k==='vendetta'){ f.vendetta={id:q()}; et.choix.push({type:'vendetta',par:f.vendetta.id}); }
  if(k==='miroir') f.miroir=q();
  if(k==='sultan') et.choix.push({type:'sultan',par:f.qui.sultan});
  /* le derby : les deux premiers au classement et leurs ex æquo ; personne tant que tout le monde est à égalité */
  if(k==='derby'&&et.manche>1&&actifs.length>2){ var sc=actifs.map(function(id){ return coqJ(et,id).score; }).sort(function(x,y){ return x-y; })[1], d=actifs.filter(function(id){ return coqJ(et,id).score<=sc; }); if(d.length<actifs.length) f.derby=d; }
}
function coqQui(et,k){ var f=et.folk; return et.regles&&et.regles.mode==='folklore'&&f&&f.qui?f.qui[k]||null:null; }
/* nombre de cartes qu'on regarde au départ */
function coqNbVues(et,id){
  if(coqA(et,'aveugle')) return 0;
  if(et.folk&&et.folk.aveugle1===id) return 0; if(et.fx&&et.fx.dodo&&et.fx.dodo[id]) return 0;
  if(et.folk&&et.folk.maintendue&&et.folk.maintendue.indexOf(id)>=0&&coqQui(et,'puni')!==id) return 3;
  if(coqQui(et,'chouchou')===id) return 3; if(coqQui(et,'puni')===id) return 1;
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
  /* la main dans le sac : une de ses cartes reste retournée, tout le monde la voit */
  var ms=coqQui(et,'mainsac'); if(ms&&et.mains[ms]){ var lm=et.mains[ms].filter(Boolean), cm=lm.filter(function(c){ return c.u===et.montre; })[0]||lm[coqHasard(lm.length)]; if(cm){ et.montree={id:ms,u:cm.u}; coqLog(et,'La main dans le sac : '+coqNom(et,ms)+' joue avec '+coqNomCarte(cm)+' retournée.','folk'); } }
  et.montre=null;
  /* le jeu à découvert : une carte retournée chacun, au choix de son propriétaire */
  if(coqA(et,'decouvert')){ coqActifs(et).forEach(function(id){ var l=et.mains[id].filter(Boolean), c=l.filter(function(x){ return x.u===(et.montres||{})[id]; })[0]||l[coqHasard(l.length)]; if(c) et.visibles.push(c.u); if(c) coqActifs(et).forEach(function(q){ coqVoir(et,q,c); }); }); coqLog(et,'Jeu à découvert : chacun retourne une de ses cartes.','folk'); }
  et.montres=null;
  /* le coffre-fort : une carte que plus personne ne touche */
  var cf=coqQui(et,'coffre'); if(cf&&et.mains[cf]){ var lc=et.mains[cf].filter(Boolean), cc=lc.filter(function(x){ return x.u===et.coffre; })[0]||lc[coqHasard(lc.length)]; if(cc){ et.fx.coffre={id:cf,u:cc.u}; (et.fx.fige=et.fx.fige||{})[cc.u]=true; coqLog(et,'\u{1F510} '+coqNom(et,cf)+' met une carte au coffre.','folk'); } }
  et.coffre=null;
  /* règlement : la défausse commence vide, le premier joueur pioche et joue */
  et.phase='jeu';
  et.tour=et.premier&&!(coqJ(et,et.premier)||{elimine:true}).elimine?et.premier:coqSuivant(et,et.joueurs[et.donneur].id);
  et.etape='debut'; et.debut=et.tour; et.tdt=1;
  var to=coqQui(et,'tortue'); if(to&&et.mains[to]) et.bloques[to]='tortue';
  coqPasserBloques(et);
}
function coqValse(et){ return coqA(et,'valse')&&et.manche===1; }
/* au joueur suivant. Repasser par la place de celui qui a commencé ouvre un nouveau tour de table. */
function coqAvancer(et,id){
  var l=et.joueurs, n=l.length, i=l.map(function(j){ return j.id; }).indexOf(id), s=coqSens(et);
  for(var k=1;k<=n;k++){ var j=l[((i+s*k)%n+n)%n]; if(j.id===et.debut){ et.tdt=(et.tdt||1)+1; if(et.tdt===3) coqTroisieme(et); } if(!j.elimine) return j.id; }
  return id;
}
/* le début du troisième tour de table : la piqûre de rappel, les chaises musicales */
function coqTroisieme(et){
  var a=coqActifs(et);
  if(coqAM(et,'chaises')&&!et.coq&&a.length>1){ var m={}; a.forEach(function(id){ m[coqSuivant(et,id)]=et.mains[id]; }); a.forEach(function(id){ et.mains[id]=m[id]; }); et.dc=null;
    et.echange={valse:true,h:et.maj,u:a.reduce(function(l,id){ return l.concat(et.mains[id].filter(Boolean).map(function(c){ return c.u; })); },[]),reste:a.length}; coqLog(et,'\u{1FA91} Les chaises musicales : chacun passe toute sa main à son voisin.','folk'); }
  if(coqA(et,'rappel')){ a.forEach(function(id){ if(et.mains[id].some(Boolean)) coqGagneVue(et,id); }); coqLog(et,'\u{1F489} Piqûre de rappel : chacun peut regarder une de ses cartes.','folk'); }
}
/* après un coq, celui qui a coqué ne rejoue pas : on passe par-dessus tant que les autres ont des tours */
function coqSauter(et){ if(et.coq&&et.coq.joue&&et.tour===et.coq.par&&et.coq.restants.length) et.tour=coqAvancer(et,et.tour); }
/* coq bridé : à chaque manche, pas de coq pendant les trois premiers tours de table (Wass, 27 décembre) */
function coqBride(et){ return coqA(et,'coqtard')&&!!et.tdt&&et.tdt<4; }
/* un joueur bloqué par une étoile saute son tour */
function coqPasserBloques(et){
  var garde=0;
  while(et.bloques[et.tour]&&garde++<20){
    var tt=et.bloques[et.tour]==='tortue'; if(et.bloques[et.tour]===2) et.bloques[et.tour]=true; else delete et.bloques[et.tour];
    coqLog(et,tt?'\u{1F422} La tortue '+coqNom(et,et.tour)+' passe son premier tour.':coqNom(et,et.tour)+' est bloqué par l’étoile : il passe son tour.',tt?'folk':'etoile');
    coqRetirerRestant(et,et.tour);
    if(coqFini(et)){ coqDerniere(et); return; }
    et.tour=coqAvancer(et,et.tour); coqSauter(et);
  }
}
function coqRetirerRestant(et,id){ var i=et.coq?et.coq.restants.indexOf(id):-1; if(i>=0) et.coq.restants.splice(i,1); }
/* après un coq, tout le monde a joué son dernier tour */
function coqFini(et){ return !!(et.coq&&et.coq.joue&&!et.coq.restants.length); }
function coqFinTour(et){
  var id=et.tour; et.nt=(et.nt||0)+1;
  if(et.echange&&et.echange.reste!=null&&--et.echange.reste<=0) et.echange=null;
  et.tenue=null; et.pouvoir=null; et.apres=null; et.etape='debut'; et.force=null; et.remise=null; et.offre=null; et.noir=false; et.mensonge=null; if(et.fx&&et.fx.glisse) delete et.fx.glisse[id]; if(et.fx&&et.fx.poir&&et.fx.poir[id]===2) delete et.fx.poir[id];
  if(et.coq){ if(id===et.coq.par&&!et.coq.joue) et.coq.joue=true; else coqRetirerRestant(et,id); if(coqFini(et)){ coqDerniere(et); return; } }
  coqRemelanger(et); if(!et.pioche.length){ coqLog(et,'Plus aucune carte à piocher : la manche s’arrête.','manche'); coqDerniere(et); return; }
  /* la nectarine : le même joueur rejoue */
  if(et.fx&&et.fx.rejoue===id&&!et.coq&&!(coqJ(et,id)||{elimine:true}).elimine){ et.fx.rejoue=null; et.tour=id; coqLog(et,coqNom(et,id)+' rejoue tout de suite.','folk'); return; }
  et.tour=coqAvancer(et,id);
  /* un coq lancé au vol, des prolongations, un 5 qui retourne le sens : on saute celui qui a coqué, les autres finissent leurs tours */
  coqSauter(et);
  if(et.coq&&et.tour===et.coq.par&&et.coq.joue){ coqDerniere(et); return; }
  coqPasserBloques(et); coqDebutTour(et);
}
/* son tour commence : l'invisible réapparaît, son couvre-feu est fini */
function coqDebutTour(et){ var x=et.fx; if(!x||et.phase!=='jeu'||!et.tour) return; if(x.suke) delete x.suke[et.tour]; if(x.yoru===et.tour) x.yoru=null; if(x.lime===et.tour) x.lime=null; if(x.cara===et.tour) x.cara=null; }
/* avant de compter : quelques secondes pour coller sur la toute dernière carte */
function coqDerniere(et){
  et.tenue=null; et.pouvoir=null; et.apres=null; et.offre=null; et.noir=false; et.mensonge=null; et.tour=null; et.etape='fin'; et.nt=(et.nt||0)+1;
  var d=coqDessus(et); if(!d||d.r==='E'||et.interdit||!coqActifs(et).some(function(id){ return (et.mains[id]||[]).some(Boolean); })){ coqDecompte(et); return; }
  coqLog(et,'Dernière chance de coller, puis on compte.','fin');
}

/* ---------------- LE DÉCOMPTE ---------------- */
/* ce que chaque carte de la main compte vraiment, place par place (une carte annulée compte 0) */
function coqComptees(et,id){
  var m=et.mains[id], p=m.map(function(c){ return coqPoints(c,et,id); }), g=0, x=null, k;
  /* paires bénies : la meilleure paire de la main ne compte pas */
  if(coqA(et,'paires')) m.forEach(function(a,i){ m.forEach(function(b,n){ if(n>i&&a&&b&&a.r===b.r&&p[i]+p[n]>g){ g=p[i]+p[n]; x=[i,n]; } }); }); if(x) p[x[0]]=p[x[1]]=0;
  /* mariage royal : un roi et une dame de la même couleur s'annulent */
  if(coqA(et,'mariage')) ['r','n'].forEach(function(c){ var de=function(r){ return m.map(function(q,i){ return q&&q.r===r&&q.c===c?i:-1; }).filter(function(i){ return i>=0; }).sort(function(a,b){ return p[b]-p[a]; }); }, R=de('R'), D=de('D'); for(k=0;k<Math.min(R.length,D.length);k++) if(p[R[k]]+p[D[k]]>0) p[R[k]]=p[D[k]]=0; });
  /* kumquat : sa plus grosse carte ne compte pas */
  if(et.fx&&et.fx.kumq&&et.fx.kumq[id]){ k=p.indexOf(Math.max.apply(null,p.concat([0]))); if(k>=0&&p[k]>0) p[k]=0; }
  return p;
}
function coqTotal(et,id){ return coqComptees(et,id).reduce(function(s,v){ return s+v; },0); }
function coqDecompte(et){
  var a=coqActifs(et), T={}, S={}, notes=[];
  a.forEach(function(id){ T[id]=coqTotal(et,id); });
  var mini=Math.min.apply(null,a.map(function(id){ return T[id]; }));
  var coq=et.coq&&et.coq.par, coqOk=false, penal=null, penal2=null, rate='carte', ac=et.arme||{};
  var nb=function(id){ return et.mains[id].filter(Boolean).length; };
  if(coq){
    /* égalité avec le plus petit : coq réussi. Sauf s'il lui reste une carte à zéro (roi rouge) et qu'un autre n'a plus rien (Wass, 27 décembre) */
    coqOk=T[coq]===mini&&!(nb(coq)&&a.some(function(id){ return id!==coq&&!nb(id)&&T[id]===T[coq]; }));
    /* coq raté : une carte de pénalité. La quetsche l'efface, la dette se paie 3 points, le gros zig en pioche deux. */
    if(!coqOk){ if(ac[coq]&&ac[coq].quet){ ac[coq].quet--; rate='quet'; } else if(coqPaie(et,coq)) rate='dette'; else { penal=coqTirerCarte(et); if(coqQui(et,'zig')===coq) penal2=coqTirerCarte(et); } }
  }
  a.forEach(function(id){ S[id]=T[id]===mini?0:T[id]; });
  var cher=0, fois=1;
  if(coq&&!coqOk){
    /* la pastèque : le coq raté d'un adversaire coûte double ; le pigeon aussi paie double */
    cher=rate==='dette'?3*(coqQui(et,'zig')===coq?2:1):(penal?coqPoints(penal,et,coq):0)+(penal2?coqPoints(penal2,et,coq):0); if(coqQui(et,'pigeon')===coq) fois=2;
    Object.keys(et.arme||{}).forEach(function(k){ if(k!==coq&&et.arme[k].fusen){ et.arme[k].fusen--; fois=Math.max(2,fois*2); notes.push('La pastèque '+coqDe(et,k)+' : ce coq raté coûte double.'); } });
    S[coq]=T[coq]+cher*fois;
    notes.push(coqNom(et,coq)+' a raté son coq : '+(rate==='quet'?'sa quetsche le protège, pas de pénalité':rate==='dette'?'il paie '+cher*fois+' points au lieu de piocher':'il pioche '+(penal?coqNomCarte(penal)+(penal2?' et '+coqNomCarte(penal2):'')+' (+'+cher*fois+')':'une carte'))+'.');
  }
  if(coq&&coqOk) notes.push(coqNom(et,coq)+' a réussi son coq.');
  var gagnants=a.filter(function(id){ return S[id]===0&&!(coq&&!coqOk&&id===coq); });
  if(et.regles.mode==='folklore') coqComptesFolk(et,a,S,gagnants,coq,coqOk,notes);
  /* report */
  a.forEach(function(id){ var j=coqJ(et,id);
    /* la pomme phénix : celui qui devait tomber revient à 80, une fois */
    var ph=et.fruits&&et.fruits[id]; if(ph&&ph.k==='yomi'&&!ph.util&&j.score+S[id]>=et.regles.limite){ var va=Math.min(80,et.regles.limite-20); S[id]=va-j.score; ph.util=1; ph.vu=true; notes.push('Pomme phénix : '+coqNom(et,id)+' tombait, il revient à '+va+'.'); }
    j.score+=S[id]; if(j.score>=et.regles.limite){ j.elimine=true; j.sorti=et.manche; } });
  var elimines=a.filter(function(id){ return coqJ(et,id).elimine; });
  elimines.forEach(function(id){ notes.push(coqNom(et,id)+' dépasse '+et.regles.limite+' : éliminé.'); });
  et.historique.push({manche:et.manche,totaux:T,scores:S,coq:coq||null,coqOk:coqOk});
  /* du plus gros total au plus petit : l'ordre dans lequel les cartes se dévoilent. Le premier de la manche commence la suivante. */
  var ordre=a.slice().sort(function(x,y){ return T[y]-T[x]||(nb(y)?1:0)-(nb(x)?1:0)||(x===coq?1:0)-(y===coq?1:0); });
  et.premier=coqOk?coq:ordre.filter(function(id){ return id!==coq; }).pop()||coq;
  et.bilan={totaux:T,scores:S,coq:coq||null,coqOk:coqOk,gagnants:gagnants,notes:notes,
    mains:coqClone(et.mains),penal:penal,penal2:penal2,rate:rate,ordre:ordre,premier:et.premier,pts:{},penalPts:cher*fois};
  a.forEach(function(id){ et.bilan.pts[id]=coqComptees(et,id); }); delete et.bilan.mains[COQ_COUSIN];
  et.tenue=null; et.pouvoir=null; et.etape=null; et.tour=null; et.file=[]; et.signal=null; et.vus={};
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
  /* une carte porte-bonheur chacun, pour toute la partie. Jamais celle de la partie d'avant (Wass, 28 décembre) */
  var cav=et.chances||{}, cb, ck=0; do { cb=coqMelanger(COQ_RANGS.slice()); } while(++ck<400&&l.some(function(id,i){ return cav[id]===cb[i%cb.length]; }));
  et.chances={}; l.forEach(function(id,i){ et.chances[id]=cb[i%cb.length]; }); et.payer={};
  et.cpt={}; et.debutLe=maintenant; et.pid='el'+et.code+Math.floor(maintenant/1000).toString(36);   /* le même nom de partie sur tous les téléphones : elle ne compte qu'une fois */
  if(s){ et.premier=s.id; et.bonus={id:s.id,v:s.v,serie:s.serie,n:1+coqHasard(1e9)}; coqJ(et,s.id).score=s.v; return c?coqNom(et,s.id)+' a gagné la partie 1 : il ouvre la partie 2'+(s.v?', à −'+Math.abs(s.v):'')+'.':'On enchaîne : '+coqNom(et,s.id)+' commence, à −'+Math.abs(s.v)+'.'; }
  var a=l.filter(function(x){ return x!==et.ouvreur; }); if(!a.length) a=l; et.premier=et.ouvreur=a[coqHasard(a.length)]; et.sort={id:et.premier,n:1+coqHasard(1e9)};
  return '🎲 Tirage au sort : '+coqNom(et,et.premier)+' commence.';
}
/* le bonus de celui qui vient de gagner : −10, puis −20 s'il regagne. Seulement si l'hôte l'allume dans le salon (Wass, 27 décembre : « B non »). */
function coqSuite(et,maintenant){
  var s=et.suite, r=et.regles.suite; if(!s||!coqJ(et,s.id)||r!==true) return null;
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
  function cartes(id){ return (b.mains[id]||[]).map(function(c,i){ return c?{i:i,p:b.pts&&b.pts[id]?b.pts[id][i]:coqPoints(c)}:null; }).filter(Boolean); }
  function pas(k,id,x){ l.push(Object.assign({t:Math.round(t),k:k,id:id},x||{})); }
  function rate(id){ t+=250; pas('rate',id); t+=1500; if(b.penal||b.penalPts>0){ pas('penal',id); t+=1900; } }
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
  et.fenetre={pose:Date.now(),ferme:null}; et.tiens=null;
  et.interdit=false;
  var f=et.folk;
  if(f&&f.temoin&&f.temoin.valeur&&!f.temoin.gagnant&&carte.r===f.temoin.valeur){
    f.temoin.gagnant=par;
    coqLog(et,'Le témoin : '+coqNom(et,par)+' pose '+coqNomValeur(carte.r)+' en premier, −5 à la fin de la manche !','folk');
  }
  /* sa carte porte-bonheur : il regarde une de ses cartes */
  if(et.chances&&et.chances[par]===carte.r&&coqA(et,'chance')&&et.mains[par]&&et.mains[par].some(Boolean)){ coqGagneVue(et,par); coqLog(et,'\u{1F340} '+coqNom(et,par)+' pose sa carte porte-bonheur : il peut regarder une de ses cartes.','folk'); }
}
/* une carte jetée ou échangée pendant son tour : le 8 fait rejouer, le 5 change le sens */
function coqApresPose(et,moi,c){
  if(!c) return; if(c.r==='8'&&coqA(et,'huit')&&!et.coq){ (et.fx=et.fx||{}).rejoue=moi; coqLog(et,'\u{1F3B1} Un 8 !','folk'); }
  if(c.r==='5'&&coqA(et,'cinq')){ et.sens=-(et.sens||1); coqLog(et,'\u{1F503} Un 5 : on change de sens.','folk'); }
}
/* le pouvoir que donne une carte posée (null si aucun) */
function coqPouvoirDe(et,carte,par){
  if(!carte) return null; var ro=par?coqRole(et,par):null;
  if(et.fx&&et.fx.lime&&carte.r!=='E') return null;   /* le citron vert : plus aucune figure n'a de pouvoir */
  if(carte.r==='J') return 'joker';
  if(carte.r==='E') return 'etoile';
  if(carte.r==='R') return carte.c==='n'&&!coqA(et,'roisgreve')?'roinoir':null;
  if(carte.r==='D') return coqA(et,'damesko')||ro==='coeur'?null:(carte.c==='n'?'damenoire':'damerouge');
  if(carte.r==='V') return ro==='gele'||coqA(et,'valetsko')?null:coqA(et,'valetsfous')?'valetrouge':(carte.c==='n'||coqA(et,'fievre'))?'valetnoir':'valetrouge';
  return null;
}

/* ---------------- LES ACTIONS ---------------- */
function agirCoq(et0,moi,a,maintenant){
  var et=coqClone(et0); maintenant=maintenant||Date.now();
  function non(err){ return {ok:false,err:err}; }
  function oui(){
    var g=0; et.maj=maintenant;
    while(et.pouvoir&&g++<14){
      /* à deux, le roi noir et l'étoile n'ont qu'une cible : ils s'appliquent tout seuls. Valets et dames laissent le choix (Wass, 28 décembre) */
      var seul=coqDoffice(et); if(seul){ if(!coqPouvoirAction(et,et.pouvoir.par,{type:'pouvoir',cible:seul,auto:true},function(){ return 1; },function(){ return 0; })) break; continue; }
      if(!coqSansCible(et)) break; if(et.pouvoir.type==='don'){ coqFinPouvoir(et); continue; }
      coqLog(et,({joker:'Joker',etoile:'★ Étoile',roinoir:'👑 Roi noir',damenoire:'Dame noire',damerouge:'Dame rouge',valetnoir:'🗡️ Valet noir',valetrouge:'🗡️ Valet rouge'}[et.pouvoir.type])+(/^dame/.test(et.pouvoir.type)?' : aucune carte à regarder, le jeu continue.':' : personne à viser, le jeu continue.'),'jeu'); coqFinPouvoir(et); }
    /* plus rien à coller sur la dernière carte : on compte sans attendre */
    if(et.phase==='jeu'&&et.etape==='fin'&&!et.pouvoir&&(et.interdit||coqDessus(et).r==='E'||!coqActifs(et).some(function(id){ return (et.mains[id]||[]).some(Boolean); }))) coqDecompte(et);
    if(et.bilan&&!et.bilan.h) et.bilan.h=maintenant;
    var hd=et.historique[et.historique.length-1]; if(hd&&!hd.h) hd.h=maintenant;
    coqRegleTemps(et,maintenant); return {ok:true,etat:et};
  }
  /* il peut piocher ? '' : oui. Pendant le pouvoir d'un autre aussi : le tour passe à lui, et il attend pour poser sa carte */
  function pasPioche(){
    if(et.phase!=='jeu') return 'Ce n’est pas ton tour.';
    if(et.pouvoir){ var q=coqAvance(et,moi); if(!q) return et.tour===moi?et.etape==='debut'?'Un pouvoir est en cours.':'Tu as déjà pioché.':et.pouvoir.type==='joker'?'Attends : '+coqNom(et,et.pouvoir.par)+' choisit la figure de son joker.':'Ce n’est pas ton tour.'; if(q==='suivant') coqPasserLaMain(et); return ''; }
    return et.tour!==moi?'Ce n’est pas ton tour.':et.etape!=='debut'?'Tu as déjà pioché.':'';
  }
  function pioche(){ if(et.pouvoir) et.pouvoir.etapeAvant=et.etape; return oui(); }
  var j=coqJ(et,moi); if(!a||typeof a!=='object') return non('');
  if(j&&j.rates&&!a.auto&&a.type!=='temps') j.rates=0;   /* il est revenu */
  if(j&&j.parti&&a.type!=='rejoindre') return non('Tu as quitté cette partie.');
  switch(a.type){

  case 'rejoindre':
    if(!et.vx) et.vx=coqSecret();
    a.nom=String(a.nom||'').trim().slice(0,16);
    if(j){ if(j.parti) return non('Tu as quitté cette partie. Attends la prochaine.'); if(a.nom&&a.nom!==j.nom&&!et.joueurs.some(function(x){ return x!==j&&x.nom.toLowerCase()===a.nom.toLowerCase(); })) j.nom=a.nom; coqCompteDe(et,j,a.compte); return oui(); }
    if(et.phase!=='salon') return non('La partie a déjà commencé.');
    if(et.joueurs.length>=COQ_MAX) return non('La table est pleine ('+COQ_MAX+' joueurs).');
    var pris=et.joueurs.map(function(x){ return x.coul; }), nom0=a.nom||'Joueur', noms=et.joueurs.map(function(x){ return x.nom.toLowerCase(); }), nk=2; a.nom=nom0; while(noms.indexOf(a.nom.toLowerCase())>=0) a.nom=nom0.slice(0,13)+' '+nk++; /* le même prénom deux fois : Samy, puis Samy 2 */
    et.joueurs.push({id:moi,nom:a.nom,coul:COQ_COULEURS.filter(function(c){ return pris.indexOf(c)<0; })[0]||'#fff',score:0,elimine:false});
    coqCompteDe(et,coqJ(et,moi),a.compte); coqLog(et,a.nom+' rejoint la table.','info');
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
    if(r.voix===true||r.voix===false){ et.regles.voix=r.voix; if(!r.voix){ et.regles.partie=et.regles.partie.filter(function(k){ return COQ_VOIX_SEULE.indexOf(k)<0; }); et.regles.manche=et.regles.manche.filter(function(k){ return COQ_VOIX_SEULE.indexOf(k)<0; }); } }
    if(r.fruits===true||r.fruits===false) et.regles.fruits=r.fruits;
    if(r.roles!=null) et.regles.roles=Math.max(0,Math.min(5,Math.round(Number(r.roles)||0)));
    if(r.nbPartie!=null) et.regles.nbPartie=Math.max(0,Math.min(4,Math.round(Number(r.nbPartie)||0)));
    if(r.nbManche!=null) et.regles.nbManche=Math.max(0,Math.min(3,Math.round(Number(r.nbManche)||0)));
    return oui();

  case 'champ':   /* la partie est rangée dans le championnat de l'hôte : le classement à jour, pour tout le monde */
    if(!et.regles.champ||et.regles.champ.par!==moi||(et.phase!=='finpartie'&&et.phase!=='salon')) return non('');
    et.regles.champ=coqChamp(a.champ,moi); if(a.range) et.rangee=et.pid; return oui();

  case 'roue':
    if(et.phase!=='salon'||et.hote!==moi) return non('');
    var t=coqTirerFolk(et.regles,et.joueurs.length,coqAttente(et,a.attente)); et.tirage=1+coqHasard(1e9);
    et.regles.partie=t.partie; et.regles.manche=t.manche; et.regles.mode='folklore';
    coqLog(et,'La roue a tourné.','folk');
    return oui();

  case 'demarrer':
    if(et.phase!=='salon') return non('');
    if(et.hote!==moi) return non('Seul celui qui a créé la table lance la partie.');
    if(et.joueurs.length<2) return non('Il faut au moins 2 joueurs.');
    if(et.regles.mode==='folklore'&&!et.regles.partie.length&&!et.regles.manche.length&&!et.regles.fruits&&!et.regles.roles)
      return non('Tourne la roue du folklore d’abord.');
    if(et.regles.mode!=='folklore'){ et.fruits=null; et.arme=null; et.fruitsPaquet=null; }
    if(!et.chances&&a.chances&&typeof a.chances==='object'){ et.chances={}; et.joueurs.forEach(function(q){ var v=a.chances[q.id]; if(COQ_RANGS.indexOf(v)>=0) et.chances[q.id]=v; }); }   /* la partie d'avant, à une autre table : le téléphone de l'hôte s'en souvient */
    var dit=coqOuvrir(et,maintenant); coqLancerManche(et); coqLog(et,dit,'sort');
    return oui();

  case 'choisir':   /* traître, témoin, mauvais œil, vendetta */
    if(et.phase!=='choix') return non('');
    var ch=et.choix.filter(function(c){ return c.par===moi&&!c.fait; })[0];
    if(!ch) return non('');
    var f=et.folk;
    if(ch.type==='fruit'){   /* une carte sur quatre, deux cachent un fruit */
      var fi=Math.max(0,Math.min(3,Math.round(Number(a.i)||0))), fk=et.fruitsPaquet[moi][fi]; et.fruits[moi]=fk?{k:fk,util:0,vu:false}:null; ch.i=fi; ch.fait=true;
      if(et.choix.every(function(c){ return c.fait; })) et.phase='depart'; return oui();
    }
    if(ch.type==='sultan'){ f.loi=String(a.texte||'').trim().slice(0,90); coqLog(et,f.loi?'La loi du sultan '+coqNom(et,moi)+' : '+f.loi:'Le sultan '+coqNom(et,moi)+' dira sa loi à voix haute.','folk'); }
    else if(ch.type==='temoin'){ if(COQ_VALEURS.indexOf(a.valeur)<0) return non('Choisis une valeur.'); f.temoin.valeur=a.valeur; coqLog(et,'Le témoin '+coqNom(et,moi)+' annonce : '+coqNomValeur(a.valeur)+'. Le premier à la poser enlève 5 points.','folk'); }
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

  case 'juger':   /* le menteur a annoncé sa carte : celui qu'il a choisi répond « je te crois » ou « tu mens » */
    var me9=et.mensonge; if(et.phase!=='jeu'||!me9||(me9.juge!==moi&&!a.auto)) return non(''); if(et.pouvoir) return non('Attends la fin du pouvoir en cours.');
    et.mensonge=null; var mp9=et.mains[me9.par], c9=me9.act.type==='jeter'?et.tenue:mp9&&mp9[me9.act.i]; if(!c9||et.tour!==me9.par||et.etape!=='decider') return oui();
    var vrai9=c9.r===me9.dit, dit9=coqAnnonce(me9.dit), nm9=coqNom(et,me9.par), nj9=coqNom(et,me9.juge);
    if(a.ok) coqLog(et,'\u{1F925} '+nj9+' croit '+nm9+(vrai9?' : c’était vrai.':'… et il a tort : ce n’était pas '+dit9+'.'),'folk');
    else if(!vrai9) coqLog(et,'\u{1F925} Pris ! '+nm9+' annonçait '+dit9+', c’était '+coqNomCarte(c9)+'.'+coqPenalite(et,me9.par,1),'folk');
    else coqLog(et,'\u{1F925} '+nm9+' disait la vérité : '+nj9+' s’est trompé.'+coqPenalite(et,me9.juge,1),'folk');
    var r9=agirCoq(et,me9.par,Object.assign({},me9.act,{menti:true}),maintenant); if(r9.ok) return r9; return oui();

  case 'marche':   /* le marché : une des trois cartes visibles, au lieu de piocher */
    a.i=Number(a.i); var cm9=et.marche&&et.marche[a.i]; if(!cm9) return non('Choisis une carte du marché.'); var pq9=pasPioche(); if(pq9) return non(pq9);
    et.marche[a.i]=coqTirerCarte(et); if(et.fenetre&&et.fenetre.ferme==null) et.fenetre.ferme=maintenant;
    et.tenue=cm9; et.noir=false; et.etape='decider'; coqActifs(et).forEach(function(id){ coqVoir(et,id,cm9); }); coqLog(et,'\u{1F9FA} '+coqNom(et,moi)+' prend '+coqNomCarte(cm9)+' au marché.','folk'); return pioche();

  case 'garder':   /* pioche au choix, yuzu : il en garde une, les autres passent sous la pioche */
    var of9=et.offre; if(et.phase!=='jeu'||et.etape!=='choisir'||!of9||of9.par!==moi) return non('');
    var g9=of9.l.filter(function(c){ return c.u===a.u; })[0]; if(!g9) return non('Choisis une des cartes.');
    of9.l.forEach(function(c){ if(c!==g9) et.pioche.unshift(c); }); et.offre=null; et.tenue=g9; et.etape='decider'; if(et.pouvoir) et.pouvoir.etapeAvant='decider'; coqLog(et,coqNom(et,moi)+' en garde une et remet '+(of9.l.length>2?'les autres':'l’autre')+' sous la pioche.','jeu'); return oui();

  case 'regarder':   /* je choisis les cartes de départ que je regarde : le serveur me les montre jusqu'à « pret » */
    if(et.phase!=='depart'||!et.mains[moi]||et.prets[moi]||!Array.isArray(a.vues)) return non('');
    et.regarde=et.regarde||{}; var rg=et.regarde[moi]=et.regarde[moi]||[]; et.sait=et.sait||{}; et.sait[moi]=et.sait[moi]||[];
    a.vues.forEach(function(i){ if(rg.length<coqNbVues(et,moi)&&rg.indexOf(i)<0&&et.mains[moi][i]){ rg.push(i); coqVoir(et,moi,et.mains[moi][i]); } });
    return rg.length?oui():non('');

  case 'pret':   /* j'ai regardé mes cartes de départ */
    if(et.phase!=='depart') return non('');
    if(!et.mains[moi]) return non('');
    et.prets[moi]=true;
    if(coqQui(et,'mainsac')===moi&&et.mains[moi][a.montre]) et.montre=et.mains[moi][a.montre].u;
    if(coqA(et,'decouvert')&&et.mains[moi][a.montre]){ et.montres=et.montres||{}; et.montres[moi]=et.mains[moi][a.montre].u; }
    if(coqQui(et,'coffre')===moi&&et.mains[moi][a.coffre]) et.coffre=et.mains[moi][a.coffre].u;
    if(coqValse(et)&&et.mains[moi][a.donne]){ et.donne=et.donne||{}; et.donne[moi]=et.mains[moi][a.donne].u; }
    if(et.regarde&&et.regarde[moi]) a.vues=et.regarde[moi];
    if(Array.isArray(a.vues)){ et.sait=et.sait||{}; et.sait[moi]=[]; a.vues.slice(0,coqNbVues(et,moi)).forEach(function(i){ coqVoir(et,moi,et.mains[moi][i]); }); }
    if(et.folk&&et.folk.melange===moi){ if(et.sait&&et.sait[moi]) et.sait[moi]=[]; var dn=et.donne&&et.donne[moi], cq=function(u){ return u!=null&&et.mains[moi].filter(function(c){ return c&&c.u===u; })[0]; }, cd=cq(dn), cv=cq(et.montres&&et.montres[moi]), ck=cq(coqQui(et,'coffre')===moi?et.coffre:null); coqNumeros(coqMelanger(et.mains[moi])); if(cd) et.donne[moi]=cd.u; if(cv) et.montres[moi]=cv.u; if(ck) et.coffre=ck.u; coqLog(et,coqNom(et,moi)+' a mélangé sa main (le grand mélange).','folk'); }
    if(coqActifs(et).every(function(id){ return et.prets[id]; })) coqDebutJeu(et);
    return oui();

  case 'coquer':
    if(et.pouvoir&&et.pouvoir.par!==moi) return non('Attends : '+coqNom(et,et.pouvoir.par)+' utilise un pouvoir.');
    var hamo=coqA(et,'hamo')&&et.etape==='decider'&&!et.mensonge;   /* Coq de Hamo : même après avoir pioché */
    if(et.phase!=='jeu'||et.tour!==moi||(et.etape!=='debut'&&!hamo)) return non(coqA(et,'hamo')?'Tu ne peux coquer qu’à ton tour, avant de poser ta carte.':'Tu ne peux coquer qu’à ton tour, avant de piocher.');
    if(et.coq) return non('Quelqu’un a déjà coqué.');
    var pc=coqPasDeCoq(et,moi); if(pc) return non(pc);
    var autres=coqActifs(et).filter(function(x){ return x!==moi; });
    var pro=coqA(et,'prolong'); et.coq={par:moi,restants:pro?autres.concat(autres):autres,joue:false}; coqSoin(et,moi,'coq');
    coqLog(et,'🐓 TOC TOC ! '+coqNom(et,moi)+' coque. Il '+(et.etape==='decider'?'finit':'joue')+' son tour, puis chacun joue '+(pro?'deux fois : ce sont les prolongations.':'une dernière fois.'),'coq');
    return oui();

  case 'piocher':
    var pp9=pasPioche(); if(pp9) return non(pp9);
    var c=coqTirerCarte(et);
    if(!c){ coqLog(et,'Plus aucune carte à piocher : la manche s’arrête.','manche'); coqDerniere(et); return oui(); }
    if(et.fenetre&&et.fenetre.ferme==null) et.fenetre.ferme=maintenant;
    if(coqA(et,'choix2')){ var c2=coqTirerCarte(et); if(c2){ et.offre={par:moi,l:[c,c2]}; et.etape='choisir'; coqVoir(et,moi,c); coqVoir(et,moi,c2); coqLog(et,coqNom(et,moi)+' pioche deux cartes.','jeu'); return pioche(); } }
    if(coqNoir(et,moi)){ et.tenue=c; et.noir=true; et.etape='decider'; if(et.fx&&et.fx.poir&&et.fx.poir[moi]) et.fx.poir[moi]=2; return pioche(); }
    var faible=null; if(coqQui(et,'gourmand')===moi&&(faible=coqTirerCarte(et))&&coqPoints(faible,et,moi)>coqPoints(c,et,moi)){ var gx=c; c=faible; faible=gx; }
    et.tenue=c; et.etape='decider'; coqVoir(et,moi,c);
    if(faible){   /* il garde la plus haute ; l'autre, quelle qu'elle soit, retourne dans la pioche, jamais au-dessus et sans pouvoir (Wass, 27 décembre) */
      et.force=moi; et.pioche.splice(coqHasard(Math.max(1,et.pioche.length)),0,faible); et.remise={par:moi,c:faible};
      coqLog(et,'Le gourmand '+coqNom(et,moi)+' pioche deux cartes. Il garde la plus haute, l’autre retourne dans la pioche.','folk');
    }
    return pioche();

  case 'jeter':
    if(et.pouvoir) return non('Attends : '+coqNom(et,et.pouvoir.par)+' utilise un pouvoir.');
    if(et.phase!=='jeu'||et.tour!==moi||et.etape!=='decider') return non('');
    if(et.mensonge) return non('Attends : '+coqNom(et,et.mensonge.juge)+' dit s’il te croit.');
    var plein=coqEchangeable(et,moi), glisse=et.fx&&et.fx.glisse&&et.fx.glisse[moi];
    if(plein&&!glisse&&!a.auto){
      if(coqA(et,'echange')) return non('Pioche imposée : tu dois l’échanger contre une de tes cartes.');
      if(et.force===moi) return non('Le gourmand garde la plus haute : échange-la contre une de tes cartes.');
      if(coqRole(et,moi)==='desseche'&&et.tenue.c==='r') return non('Desséché : tu ne jettes pas de carte rouge. Garde-la.');
      var mj=coqCopie(et,moi); if(mj&&mj.q==='echanger') return non('Marionnette : tu copies '+coqNom(et,mj.par)+', échange ta carte n°'+(mj.i+1)+'.');
    }
    var mt=coqMenti(et,moi,a,non); if(mt) return mt===true?oui():mt;
    var cj=et.tenue, avj=coqDessus(et); et.tenue=null; et.noir=false; (et.der=et.der||{})[moi]={q:'jeter'};
    coqPoser(et,cj,moi,maintenant); coqJete(et,moi,cj,true,avj);
    coqLog(et,(a.auto?'⏱️ Temps écoulé : ':'')+coqNom(et,moi)+' jette '+coqNomCarte(cj)+'.',a.auto?'temps':'jeu');
    var pv=coqPouvoirDe(et,cj,moi); coqApresPose(et,moi,cj);
    if(pv){ et.pouvoir={type:pv,par:moi,carte:cj}; et.etape='pouvoir'; return oui(); }
    coqFinTour(et); return oui();

  case 'echanger':
    if(et.pouvoir) return non('Attends : '+coqNom(et,et.pouvoir.par)+' utilise un pouvoir.');
    if(et.phase!=='jeu'||et.tour!==moi||et.etape!=='decider') return non('');
    if(et.mensonge) return non('Attends : '+coqNom(et,et.mensonge.juge)+' dit s’il te croit.');
    var m=et.mains[moi]; a.i=Number(a.i); if(!(a.i>=0&&a.i<m.length)||a.i%1) return non('Choisis une de tes cartes.');
    if(!a.auto){
      if(et.fx&&et.fx.glisse&&et.fx.glisse[moi]) return non('Banane glissante : tu dois jeter ta pioche.');
      var me=coqCopie(et,moi); if(me&&me.q==='jeter') return non('Marionnette : tu copies '+coqNom(et,me.par)+', jette ta pioche.'); if(me&&me.i!==a.i) return non('Marionnette : tu copies '+coqNom(et,me.par)+', échange ta carte n°'+(me.i+1)+'.');
    }
    if(coqFigee(et,m[a.i])) return non(coqDitFigee(et,m[a.i]));
    if(m[a.i]){ var mt2=coqMenti(et,moi,a,non); if(mt2) return mt2===true?oui():mt2; }
    var sortie=m[a.i], ave=coqDessus(et); (et.der=et.der||{})[moi]={q:'echanger',i:a.i};
    if(sortie){ coqPoser(et,sortie,moi,maintenant); coqLog(et,(a.auto?'⏱️ Temps écoulé : ':'')+coqNom(et,moi)+' garde sa pioche et jette '+coqNomCarte(sortie)+'.',a.auto?'temps':'jeu'); }
    else coqLog(et,coqNom(et,moi)+' garde sa pioche.','jeu');
    m[a.i]=et.tenue; et.tenue=null; if(sortie) coqJete(et,moi,sortie,false,ave); coqApresPose(et,moi,sortie);
    if(et.noir){ et.noir=false; coqVoir(et,moi,m[a.i]); et.vus[moi]=[{j:moi,i:a.i,c:m[a.i]}]; }   /* pioche aveugle : posée, il la regarde */
    if(sortie&&sortie.r==='E'&&coqInconnue(et,moi,sortie)){ coqEtoileSurprise(et,moi,sortie); return oui(); }
    /* règlement : une figure, un joker ou une étoile posés sur la défausse lancent leur pouvoir, d'où qu'ils viennent */
    var pvs=coqPouvoirDe(et,sortie,moi);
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
    delete et.vus[moi]; if(et.fx&&et.fx.kenbun&&et.fx.kenbun.id===moi) et.fx.kenbun=null;
    if(et.pouvoir&&et.pouvoir.par===moi&&et.pouvoir.attendVu){ coqServi(et); }
    return oui();

  case 'coller':
    return coqColler(et,moi,a,maintenant,oui,non);

  case 'role':   /* pickpocket, maître chanteur, pêcheur, avocat, cousin du bled */
    return coqRoleAction(et,moi,a,maintenant,oui,non);

  case 'signaler': case 'voter':
    return coqSignaler(et,moi,a,maintenant,oui,non);

  case 'fruit':
    return coqFruitAction(et,moi,a,maintenant,oui,non);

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
    et.manche=0; et.historique=[]; et.gagnant=null; et.phase='salon'; et.bilan=null; et.donneur=-1; et.premier=null; et.classement=null; Object.keys(et.cptTirs||{}).forEach(function(k){ Object.keys(et.cptTirs[k]).forEach(function(id){ et.cptTirs[k][id]/=2; }); }); et.bonus=null; et.sort=null; et.pid=null; et.rangee=null; delete et.regles.suite;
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
  if(et.signal){ if(et.signal.cible===id) et.signal=null; else ['oui','non'].forEach(function(v){ et.signal[v]=et.signal[v].filter(function(x){ return x!==id; }); }); }   /* il était accusé, ou il avait voté */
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
  et.file=(et.file||[]).filter(function(p){ return p.par!==id&&p.a!==id; });
  if(et.coq&&et.coq.par===id){ et.coq=null; coqLog(et,'Son coq est annulé.','info'); } else while(et.coq&&et.coq.restants.indexOf(id)>=0) coqRetirerRestant(et,id);
  if(et.mensonge&&(et.mensonge.juge===id||et.mensonge.par===id)) et.mensonge=null; if(et.offre&&et.offre.par===id){ et.offre.l.forEach(function(c){ et.pioche.unshift(c); }); et.offre=null; }
  if(et.folk&&et.folk.bombe&&et.folk.bombe.id===id){ var nb9=coqSuivant(et,id); et.folk.bombe={id:nb9,libre:false}; coqLog(et,'\u{1F4A3} La bombe passe à '+coqNom(et,nb9)+'.','folk'); }
  if(et.pouvoir&&(et.pouvoir.par===id||et.pouvoir.a===id)) coqFinPouvoir(et);   /* peut déjà passer au tour suivant */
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
      pour(c.par,c.type==='temoin'?{type:'choisir',valeur:COQ_RANGS[coqHasard(13)]}:c.type==='fruit'?{type:'choisir',i:coqHasard(4)}:c.type==='sultan'?{type:'choisir',texte:''}:{type:'choisir',cible:au[coqHasard(au.length)]}); });
    return et;
  }
  if(et.phase==='depart'){ coqActifs(et).forEach(function(id){ if(et.phase==='depart'&&!et.prets[id]) pour(id,{type:'pret'}); }); return et; }
  if(et.phase!=='jeu') return et;
  if(et.pouvoir){ var p=et.pouvoir; if(p.attendVu){ delete et.vus[p.par]; coqServi(et); return et; } if(!p.tard) rate(p.par); return coqAuto(et,maintenant); }
  if(et.etape==='fin'){ coqDecompte(et); return et; }
  if(et.mensonge){ pour(et.mensonge.juge,{type:'juger',ok:true}); return et; }   /* pas de réponse : il le croit */
  var id=et.tour; rate(id);
  if(et.etape==='choisir'&&et.offre) pour(id,{type:'garder',u:et.offre.l[0].u});
  if(et.etape==='decider'&&et.tenue){
    var l=et.mains[id].map(function(x,i){ return x&&!coqFigee(et,x)?i:-1; }).filter(function(i){ return i>=0; });
    if((coqA(et,'echange')||et.force===id)&&!(et.fx&&et.fx.glisse&&et.fx.glisse[id])&&l.length) pour(id,{type:'echanger',i:l[coqHasard(l.length)]}); else pour(id,{type:'jeter'});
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
  var don=et.pouvoir.type==='don'; function mienne(){ var p=et.pouvoir; return p&&p.par===id&&!p.attendVu&&(p.carte&&p.carte.u)===u&&(p.type==='don')===don?p:null; }
  function cartes(l,f){ var o=[]; l.forEach(function(q){ (et.mains[q]||[]).forEach(function(c,i){ if(c&&(!f||f(c))) o.push({j:q,i:i}); }); }); return o; }
  var p=mienne(), g=0;
  if(p&&p.type==='joker') pour({figure:un([{r:'V',c:'n'},{r:'V',c:'r'},{r:'D',c:'n'},{r:'D',c:'r'},{r:'R',c:'n'}])});
  while((p=mienne())&&g++<3){
    var mi=coqMire(et,id); if(mi&&!et.mains[mi].some(function(c){ return c&&!coqFigee(et,c); })) mi=null;
    var a=coqActifs(et).filter(function(x){ return x===id||!coqIntouchable(et,x); }), autres=coqCibles(et,p), neuve=function(c){ return !coqConnait(et,id,c); }, l, x={passer:true};
    if(p.type==='don'){ l=cartes([id]); if(l.length) x={donne:un(l).i}; }
    else if((p.type==='roinoir'||p.type==='etoile')&&autres.length) x={cible:un(autres)};
    else if(mi&&p.type==='damenoire') x={slot:un(cartes([mi],function(c){ return !coqAuCoffre(et,c); }))};
    else if(p.type==='damerouge'||p.type==='damenoire'){ neuve=function(c){ return !coqConnait(et,id,c)&&!coqAuCoffre(et,c); }; l=cartes([id],neuve); if(!l.length&&p.type==='damenoire') l=cartes(a,neuve); if(!l.length) l=cartes([id]); if(!l.length&&p.type==='damenoire') l=cartes(a); if(l.length) x={slot:un(l)}; }
    else if(p.type==='valetnoir'||p.type==='valetrouge'){ a=coqMelanger(a.filter(function(q){ return cartes([q],function(c){ return !coqFigee(et,c); }).length; })); if(coqA(et,'valetsfous')) a=[id].concat(a.filter(function(q){ return q!==id; })); if(mi) a=[a.filter(function(q){ return q!==mi; })[0],mi].filter(Boolean); if(a.length>1) x={slot1:un(cartes([a[0]],function(c){ return !coqFigee(et,c); })),slot2:un(cartes([a[1]],function(c){ return !coqFigee(et,c); }))}; }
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
/* ---------- piocher sans attendre (Wass, 28 décembre) ----------
   Une figure est posée : le joueur suivant peut piocher tout de suite. Il ne joue que quand tous les pouvoirs
   ont servi, et sa pioche ferme le collage sur la figure. Réponse : 'tour' (c'est déjà à lui, un autre a collé
   avant qu'il pioche), 'suivant' (c'est à lui juste après) ou '' (non). */
function coqAvance(et,moi){
  var p=et.pouvoir, l; if(et.phase!=='jeu'||!p||p.par===moi||et.mensonge||et.offre||!et.mains||!et.mains[moi]) return '';
  if(!(et.pioche||[]).length&&(et.defausse||[]).length<2) return '';   /* plus rien à piocher : la manche va finir, les pouvoirs passent d'abord */
  l=[p].concat(et.file||[]); if(l.some(function(q){ return q.type==='joker'; })) return '';   /* on ne sait pas encore quelle figure c'est : chacun garde sa chance de coller */
  if(et.tour===moi) return et.etape==='debut'?'tour':'';
  if(p.colle&&et.apres!=='tour') return ''; if(l.some(function(q){ return q.type==='etoile'; })) return '';   /* l'étoile peut encore lui faire sauter son tour */
  var s=coqClone(et), t=s.tdt||1; s.pouvoir=null; s.file=[]; coqFinTour(s);
  if(s.phase!=='jeu'||s.tour!==moi||s.etape!=='debut'||s.pouvoir) return '';
  return coqAM(et,'chaises')&&t<3&&s.tdt===3?'':'suivant';   /* les mains vont tourner : on attend */
}
/* le tour passe tout de suite au suivant ; les pouvoirs en attente se jouent pendant le sien, comme un pouvoir gagné en collant */
function coqPasserLaMain(et){
  var p=et.pouvoir, f=et.file||[], n=et.nt||0; et.pouvoir=null; et.file=[]; coqFinTour(et); et.pouvoir=p; et.file=f;
  [p].concat(f).forEach(function(q){ q.colle=true; q.etapeAvant=null; if(q.nt==null) q.nt=n; });
}
/* à deux joueurs, qui prend ce roi noir ou cette étoile ; null : ce n'est pas le cas */
function coqDoffice(et){ var p=et.pouvoir, c; if(!p||p.attendVu||(p.type!=='roinoir'&&p.type!=='etoile')||coqActifs(et).length!==2) return null; c=coqCibles(et,p); return c.length===1?c[0]:null; }
/* la carte qu'un pouvoir vient de lui montrer : lui seul peut la coller, jusqu'à la prochaine carte jouée */
function coqTient(et,moi,s){ var c=et.mains[s.j]&&et.mains[s.j][s.i]; if(!c||coqQui(et,'zig')===moi||coqPasDeCollage(et,moi,s)) return; var d=(et.tiens||{})[c.u], j=d&&coqJ(et,d); if(j&&!j.elimine) return; /* le premier qui l'a vue la garde */ (et.tiens=et.tiens||{})[c.u]=moi; }
/* il a collé la carte d'un autre : il lui rend une des siennes, celle qu'il veut, à la place vide */
function coqRendre(et,moi,p,i){
  var m=et.mains[moi], h=et.mains[p.a], c=m[i], k=p.i; m[i]=null; while(m.length&&m[m.length-1]===null) m.pop();
  while(h.length<k) h.push(null); if(h[k]){ k=h.findIndex(function(x){ return !x; }); if(k<0) k=h.length; } h[k]=c;
  if(et.dc&&p.carte&&et.dc.c.u===p.carte.u){ et.dc.g=c; et.dc.k=i; et.dc.i=k; }
  coqLog(et,'\u{1F91D} '+coqNom(et,moi)+' donne une carte '+coqAu(et,p.a)+'.','jeu');
}
/* les joueurs que ce roi noir ou cette étoile peut viser */
function coqCibles(et,p){
  var l=coqCiblesToutes(et,p), mi=coqMire(et,p.par); return mi&&l.indexOf(mi)>=0?[mi]:l;   /* la cible : ça tombe sur elle, tant qu'on peut la viser */
}
function coqCiblesToutes(et,p){
  return coqActifs(et).filter(function(id){ if(id===p.par||coqIntouchable(et,id)) return false; if(p.type!=='etoile') return true;
    /* une étoile ne sert à rien contre quelqu'un qui n'a plus de tour dans la manche */
    return et.etape==='fin'||p.etapeAvant==='fin'?false:!et.coq||et.coq.restants.indexOf(id)>=0; });
}
/* un pouvoir qui ne peut viser personne (à deux, quand l'autre a coqué) : la partie ne s'arrête pas pour rien */
function coqSansCible(et){
  var p=et.pouvoir, moi=p.par, a=coqActifs(et), libre=function(id){ return id===moi||!coqIntouchable(et,id); }, cartes=function(id){ return (et.mains[id]||[]).some(Boolean); };
  if(p.type==='don') return !cartes(moi)||!et.mains[p.a]; if(p.attendVu||p.type==='joker') return false; if(p.type==='damerouge'&&!coqA(et,'mirage')) return !cartes(moi); if(p.type==='damerouge') return !a.some(function(id){ return libre(id)&&cartes(id); }); if(p.type==='damenoire') return !a.some(function(id){ return libre(id)&&cartes(id); });
  if(p.type==='roinoir'||p.type==='etoile') return !coqCibles(et,p).length;
  if(coqA(et,'valetsfous')&&!cartes(moi)) return true;
  return a.filter(function(id){ return libre(id)&&cartes(id); }).length<2;
}
function coqPouvoirAction(et,moi,a,oui,non){
  var p=et.pouvoir;
  if(!p||p.par!==moi) return non('Ce pouvoir n’est pas à toi.');
  if(p.type==='don'){   /* il choisit la carte qu'il rend */
    var dn9=Number(a.donne!=null?a.donne:a.slot&&a.slot.j===moi?a.slot.i:NaN); if(!(dn9>=0)||!et.mains[moi][dn9]) return non('Touche une de tes cartes : tu la donnes '+coqAu(et,p.a)+'.');
    coqRendre(et,moi,p,dn9); coqFinPouvoir(et); return oui();
  }
  /* une carte est partie pendant que son doigt descendait : il en choisit une autre, il ne voit pas celle qui l'a remplacée */
  if([a.slot,a.slot1,a.slot2].some(function(q){ return q&&q.u!=null&&et.mains[q.j]&&(!et.mains[q.j][q.i]||et.mains[q.j][q.i].u!==q.u); })) return non('Trop tard : cette carte vient de partir. Choisis-en une autre.');
  if(a.passer){ if(!a.auto&&/^valet/.test(p.type)&&coqA(et,'valetsfous')) return non('Valets fous : l’échange est obligatoire.'); coqLog(et,p.fait?coqNom(et,moi)+' garde son deuxième coup.':coqNom(et,moi)+' n’utilise pas son pouvoir.','jeu'); coqFinPouvoir(et); return oui(); }
  var type=p.type; if(type!=='joker'&&type!=='etoile') et.derFig=type;
  if(type==='joker'){
    if(!a.figure) return non('Choisis la figure que devient le joker.');
    var fig=a.figure;   /* 'V','D','R' + couleur */
    if(!COQ_FIG[fig.r]||(fig.c!=='n'&&fig.c!=='r')) return non('Choisis la figure que devient le joker.');
    var t={V:{n:'valetnoir',r:'valetrouge'},D:{n:'damenoire',r:'damerouge'},R:{n:'roinoir',r:null}}[fig.r][fig.c];
    t=t&&coqPouvoirDe(et,{r:fig.r,c:fig.c,s:''},moi);
    et.defausse.forEach(function(c){ if(p.carte&&c.u===p.carte.u) c.f={r:fig.r,c:fig.c}; });
    coqLog(et,'Le joker '+coqDe(et,moi)+' devient '+coqNomCarte({r:fig.r,c:fig.c,s:''})+'.','jeu');
    if(p.carte) coqJokerSuit(et,p.carte.u,fig);
    if(!t){ coqFinPouvoir(et); return oui(); }
    p.type=t; p.joker=true; return oui();
  }
  function slotOk(s,autoriseCoq){
    if(!s||!coqJ(et,s.j)||!et.mains[s.j]||s.i==null||!et.mains[s.j][s.i]) return false;
    if(!autoriseCoq&&coqIntouchable(et,s.j)&&s.j!==moi) return false;
    return true;
  }
  var mi=coqMire(et,moi), miCartes=mi&&et.mains[mi].some(function(c){ return c&&!coqFigee(et,c); }), ditMire=mi?'La cible : ce pouvoir doit tomber sur '+coqNom(et,mi)+'.':'';
  function pourquoi(s,sinon){ return s&&coqJ(et,s.j)&&s.j!==moi&&coqIntouchable(et,s.j)?coqPourquoi(et,s.j):sinon; }
  if(type==='damerouge'){
    var s=a.slot, mir=coqA(et,'mirage'); if(!slotOk(s)||(s.j!==moi&&!mir)) return non(pourquoi(s,mir?'Touche une carte.':'Touche une de tes cartes.'));
    if(s.j!==moi&&s.j!==mi&&miCartes) return non(ditMire); if(coqAuCoffre(et,et.mains[s.j][s.i])) return non(coqDitFigee(et,et.mains[s.j][s.i]));
    if(s.j!==moi&&coqProtege(et,s.j,moi)){ coqServi(et); return oui(); }
    coqDedommage(et,s.j,moi);
    et.vus[moi]=[{j:s.j,i:s.i,c:et.mains[s.j][s.i]}]; p.attendVu=true; coqTient(et,moi,s); coqVoir(et,moi,et.mains[s.j][s.i]); et.regard={par:moi,u:et.mains[s.j][s.i].u,h:Date.now()};
    coqLog(et,coqNom(et,moi)+' regarde '+(s.j===moi?'une de ses cartes.':'une carte '+coqDe(et,s.j)+' (le mirage).'),'jeu'); coqEpines(et,s.j,moi);
    return oui();
  }
  if(type==='damenoire'){
    var s2=a.slot; if(!slotOk(s2)) return non(pourquoi(s2,'Touche une carte.'));
    if(s2.j!==mi&&miCartes) return non(ditMire); if(coqAuCoffre(et,et.mains[s2.j][s2.i])) return non(coqDitFigee(et,et.mains[s2.j][s2.i]));
    if(s2.j!==moi&&coqProtege(et,s2.j,moi)){ coqServi(et); return oui(); }
    coqDedommage(et,s2.j,moi);
    et.vus[moi]=[{j:s2.j,i:s2.i,c:et.mains[s2.j][s2.i]}]; p.attendVu=true; coqTient(et,moi,s2); coqVoir(et,moi,et.mains[s2.j][s2.i]); et.regard={par:moi,u:et.mains[s2.j][s2.i].u,h:Date.now()}; /* on voit laquelle il regarde, jamais ce que c'est */
    coqLog(et,coqNom(et,moi)+' regarde '+(s2.j===moi?'une de ses cartes':'une carte '+coqDe(et,s2.j))+'.','jeu'); coqEpines(et,s2.j,moi);
    return oui();
  }
  if(type==='roinoir'){
    if(!a.cible||!et.mains[a.cible]||a.cible===moi) return non('Choisis un adversaire.');
    if(coqIntouchable(et,a.cible)) return non(coqPourquoi(et,a.cible));
    if(coqCibles(et,p).indexOf(a.cible)<0&&mi) return non(ditMire);
    var pr=coqParade(et,a.cible,moi), vis=a.cible; if(pr==='stop'){ coqFinPouvoir(et); return oui(); } if(pr==='retour') a.cible=moi;
    var n=coqA(et,'roi2')||coqA(et,'figx2')?2:1, lon=et.mains[a.cible].length, k=coqDonnerCarte(et,a.cible,n); if(!pr){ coqDedommage(et,a.cible,moi); coqSoin(et,a.cible,'piocher'); coqNoterPv(et,{t:'roi',contre:[a.cible],par:moi,u:et.mains[a.cible].slice(lon).map(function(c){ return c.u; })}); coqEpines(et,vis,moi); }
    coqLog(et,'👑 Roi noir : '+(k?coqNom(et,a.cible)+' pioche '+k+' carte'+(k>1?'s':'')+' de plus.':'plus de carte dans la pioche.'),'pouvoir');
    coqFinPouvoir(et); return oui();
  }
  if(type==='etoile'){
    if(!a.cible||!coqJ(et,a.cible)||coqJ(et,a.cible).elimine) return non('Choisis un joueur.');
    if(coqIntouchable(et,a.cible)&&a.cible!==moi) return non(coqPourquoi(et,a.cible));
    if(coqCibles(et,p).indexOf(a.cible)<0) return non(a.cible===moi?'Choisis un autre joueur.':mi&&coqCiblesToutes(et,p).indexOf(a.cible)>=0?ditMire:'Il a déjà joué son dernier tour.');
    var pe=coqParade(et,a.cible,moi); if(pe==='stop'){ coqFinPouvoir(et); return oui(); } if(pe==='retour') a.cible=moi; else { coqNoterPv(et,{t:'etoile',contre:[a.cible],par:moi}); coqDedommage(et,a.cible,moi); }
    et.bloques[a.cible]=coqA(et,'figx2')?2:true;
    coqLog(et,'★ Étoile : '+coqNom(et,a.cible)+' ne jouera pas '+(et.bloques[a.cible]===2?'ses deux prochains tours.':'son prochain tour.'),'pouvoir'); if(!pe) coqEpines(et,a.cible,moi);
    coqFinPouvoir(et); return oui();
  }
  if(type==='valetnoir'||type==='valetrouge'){
    var s1=a.slot1, s3=a.slot2;
    if(!slotOk(s1)||!slotOk(s3)) return non(pourquoi(s1,pourquoi(s3,'Touche deux cartes.')));
    if(s1.j===s3.j&&s1.i===s3.i) return non('Deux cartes différentes.');
    if(s1.j===s3.j) return non('Les deux cartes doivent être à deux joueurs différents.');
    if(coqA(et,'valetsfous')&&s1.j!==moi&&s3.j!==moi) return non('Valets fous : une de tes cartes contre une d’un adversaire.');
    if(coqFigee(et,et.mains[s1.j][s1.i])||coqFigee(et,et.mains[s3.j][s3.i])) return non(coqDitFigee(et,coqFigee(et,et.mains[s1.j][s1.i])?et.mains[s1.j][s1.i]:et.mains[s3.j][s3.i]));
    if(miCartes&&s1.j!==mi&&s3.j!==mi) return non('La cible : une des deux cartes doit être '+coqDe(et,mi)+'.');
    var vise=[s1.j,s3.j].filter(function(x){ return x!==moi; });
    for(var q=0;q<vise.length;q++) if(coqProtege(et,vise[q],moi)){ coqServi(et); return oui(); }
    var c1=et.mains[s1.j][s1.i]; et.mains[s1.j][s1.i]=et.mains[s3.j][s3.i]; et.mains[s3.j][s3.i]=c1;
    vise.forEach(function(x){ coqSoin(et,x,'echange'); coqDedommage(et,x,moi); }); coqNoterPv(et,{t:'valet',contre:vise,par:moi,a:{j:s1.j,i:s1.i,u:et.mains[s1.j][s1.i].u},b:{j:s3.j,i:s3.i,u:et.mains[s3.j][s3.i].u}});
    et.echange={a:{j:s1.j,i:s1.i},b:{j:s3.j,i:s3.i},h:Date.now(),u:[et.mains[s1.j][s1.i].u,et.mains[s3.j][s3.i].u],reste:2,par:moi};
    coqLog(et,(type==='valetnoir'?'🗡️ Valet noir':'🗡️ Valet rouge (à l’aveugle)')+' : '+coqNom(et,moi)+' échange une carte de '
      +coqNom(et,s1.j)+' avec une '+coqDe(et,s3.j)+'.','pouvoir');
    vise.forEach(function(x){ coqEpines(et,x,moi); });
    if(type==='valetnoir'&&(s1.j===moi||s3.j===moi)){
      var mien=s1.j===moi?s1:s3;
      et.vus[moi]=[{j:moi,i:mien.i,c:et.mains[moi][mien.i]}]; p.attendVu=true; coqTient(et,moi,{j:moi,i:mien.i}); coqVoir(et,moi,et.mains[moi][mien.i]); return oui();
    }
    coqServi(et); return oui();
  }
  return non('Pouvoir inconnu.');
}

/* collage raté ou trop tardif : la carte revient à sa place sans que personne la voie. Les autres
   voient seulement laquelle a bougé (geste). Pas la bonne : une carte de pénalité. Trop tard : aucune sanction. */
function coqRate(et,moi,s,carte,tard,oui){
  var ar=et.arme&&et.arme[moi], grat=!tard&&ar&&ar.ame, nb=tard||grat?0:coqA(et,'colleplus')||coqA(et,'collerisque')?2:COQ_PENALITE, pen=nb?coqPenalite(et,moi,nb):''; if(grat) ar.ame--;
  et.geste={n:((et.geste&&et.geste.n)||0)+1,par:moi,j:s.j,i:s.i,u:carte.u,tard:!!tard};
  if(!tard) coqCompteur(et,moi,1);
  coqLog(et,(tard?'⏳ '+coqNom(et,moi)+' a voulu coller, trop tard.':'❌ '+coqNom(et,moi)+' a voulu coller, ce n’était pas la bonne carte.')+(grat?' Son raisin bonbon l’excuse.':pen),tard?'tard':'rate');
  return oui();
}
/* ce joker attend encore que son joueur choisisse sa figure */
function coqJokerEnCours(et,u){ return [et.pouvoir].concat(et.file||[]).some(function(p){ return p&&p.type==='joker'&&p.carte&&p.carte.u===u; }); }
/* la figure est choisie : les jokers collés dessus entre-temps deviennent la même */
function coqJokerSuit(et,u,fig){
  var l=[u]; et.file=(et.file||[]).filter(function(P){
    if(P.type!=='joker'||P.copie==null||l.indexOf(P.copie)<0) return true;
    l.push(P.carte.u); et.defausse.forEach(function(c){ if(c.u===P.carte.u) c.f={r:fig.r,c:fig.c}; });
    coqLog(et,'Le joker '+coqDe(et,P.par)+' devient aussi '+coqNomCarte({r:fig.r,c:fig.c,s:''})+'.','jeu');
    var t=coqPouvoirDe(et,{r:fig.r,c:fig.c,s:''},P.par); if(!t) return false; P.type=t; P.joker=true; delete P.copie; return true; });
}
function coqColler(et,moi,a,maintenant,oui,non){
  if(et.phase!=='jeu') return non('On ne colle que pendant la manche.');
  if(!et.mains[moi]) return non('');
  var dessus=coqDessus(et), s=a.slot;
  if(!dessus) return non('Rien sur la défausse.');
  if(!s||!(coqJ(et,s.j)||s.j===COQ_COUSIN)||!et.mains[s.j]||!et.mains[s.j][s.i]) return non('Touche une carte.');
  var pcq=coqPasDeCollage(et,moi,s); if(pcq) return non(pcq);
  /* la carte d'un autre : elle part tout de suite sur la défausse, il choisit après laquelle des siennes il rend (Wass, 28 décembre) */
  var chez=s.j!==moi, apres=chez&&a.donner==null; if(chez&&(apres?!et.mains[moi].some(Boolean):!et.mains[moi][a.donner])) return non(apres?'Tu n’as plus de carte à lui donner.':'Choisis une de tes cartes à lui donner.');
  var carte=et.mains[s.j][s.i];
  function rendra(){ var D={type:'don',par:moi,a:s.j,i:s.i,carte:{u:carte.u},colle:true,etapeAvant:et.pouvoir?null:et.etape}; if(et.pouvoir) (et.file=et.file||[]).push(D); else et.pouvoir=D; }
  /* deux joueurs collent la même carte : le plus rapide gagne, l'autre arrive trop tard */
  if(a.uid!=null&&carte.u!==a.uid) return non('Trop tard : quelqu’un a collé cette carte avant toi.');
  /* une autre carte est tombée pendant que le collage arrivait : à une seconde et demie près il compte encore, glissé juste dessous */
  if(a.sur!=null&&a.sur!==dessus.u){
    var q=et.defausse.map(function(c){ return c.u; }).lastIndexOf(a.sur), vise=et.defausse[q], cv=et.couverte;
    if(vise&&cv&&cv.u===a.sur&&cv.ouvert&&maintenant-cv.h<COQ_FENETRE_EGALITE&&!COQ_FIG[carte.r]&&!COQ_FIG[vise.r]&&carte.r!=='J'&&carte.r!=='E'&&!coqCollable(et,carte,vise)){
      coqSortir(et,moi,s,a.donner); et.defausse.splice(q+1,0,carte); et.couverte=null;
      coqCompteur(et,moi,0); coqLog(et,'✋ '+coqNom(et,moi)+' colle '+coqNomCarte(carte)+(apres?' '+coqDe(et,s.j):'')+' juste à temps !','colle'); if(apres) rendra(); return oui();
    }
    return non('Trop tard : une autre carte est tombée.');
  }
  if(coqQui(et,'zig')===moi){   /* il ne colle pas : s'il essaie, c'est qu'il se trompe */
    et.geste={n:((et.geste&&et.geste.n)||0)+1,par:moi,j:s.j,i:s.i,u:carte.u,tard:false};
    coqLog(et,'\u{1F61D} Le gros zig '+coqNom(et,moi)+' a voulu coller. Il ne colle pas !'+coqPenalite(et,moi,1),'rate'); return oui();
  }
  if(et.interdit) return non('★ Une étoile collée interdit le collage pour l’instant.');
  /* un pouvoir l'a montrée à quelqu'un avant que personne ne la touche : c'est à lui de la coller */
  var tn9=et.tiens&&et.tiens[carte.u]; if(tn9&&tn9!==moi&&coqJ(et,tn9)&&!coqJ(et,tn9).elimine) return non(coqNom(et,tn9)+' l’a regardée avant : lui seul peut la coller.');
  /* un joker dont la figure n'est pas encore choisie : on ne sait pas quoi coller dessus */
  if(dessus.r==='J'&&!dessus.f&&carte.r!=='J'&&carte.r!=='E'&&coqJokerEnCours(et,dessus.u)) return non('Attends : la figure de ce joker n’est pas encore choisie.');
  if(!coqFenetreOuverte(et,dessus,maintenant)) return coqRate(et,moi,s,carte,true,oui);
  if(coqCollable(et,carte,dessus)) return coqRate(et,moi,s,carte,false,oui);
  var don=chez&&!apres?et.mains[moi][a.donner]:null, avc=dessus, itA=et.interdit;
  coqSortir(et,moi,s,a.donner);
  var fenetreAvant=et.fenetre, tiens9=et.tiens;
  coqPoser(et,carte,moi,maintenant); et.tiens=tiens9;
  /* la fenêtre des figures reste celle de la carte d'origine */
  if(fenetreAvant&&(COQ_FIG[carte.r]||carte.r==='J')) et.fenetre=fenetreAvant;
  coqCompteur(et,moi,0); coqLog(et,'✋ '+coqNom(et,moi)+' colle '+coqNomCarte(carte)+(chez?' '+coqDe(et,s.j)+(apres?'':' et lui donne une carte'):'')+' !','colle');
  if(et.folk&&et.folk.bombe&&et.folk.bombe.id===moi) et.folk.bombe.libre=true;   /* il a collé : il peut passer la bombe */
  coqSoin(et,moi,'colle'); if(s.j!==moi) coqSoin(et,s.j,'collemoi'); if(avc&&avc.r===carte.r) coqSoin(et,moi,'doublon');
  /* le joker collé devient tout seul la figure qu'il couvre ; sur un joker dont la figure n'est pas encore choisie, il attend et prendra la même */
  var fig=carte.r!=='J'?null:avc.f?avc.f:COQ_FIG[avc.r]?{r:avc.r,c:avc.c,s:avc.s}:null, attend=carte.r==='J'&&!fig&&coqJokerEnCours(et,avc.u);
  if(fig){ carte.f={r:fig.r,c:fig.c}; if(fig.s) carte.f.s=fig.s; coqLog(et,'Le joker '+coqDe(et,moi)+' devient '+coqNomCarte({r:fig.r,c:fig.c,s:''})+'.','jeu'); }
  var pv=coqPouvoirDe(et,fig?{r:fig.r,c:fig.c,s:''}:carte,moi);
  et.dc={par:moi,j:s.j,i:s.i,c:carte,g:don||null,k:a.donner,h:maintenant,fen:fenetreAvant,pv:!!pv};
  /* fini : la carte qu'il regardait n'est plus là, sa dame a servi */
  function fini(){ var v=et.vus&&et.vus[moi]; if(apres) rendra(); if(v&&v.some(function(q){ return q.c&&q.c.u===carte.u; })){ v=v.filter(function(q){ return !q.c||q.c.u!==carte.u; }); if(v.length) et.vus[moi]=v; else { delete et.vus[moi]; if(et.pouvoir&&et.pouvoir.par===moi&&et.pouvoir.attendVu) coqServi(et); } } return oui(); }
  if(carte.r==='E'&&!coqInconnue(et,moi,carte)){ et.interdit=true; et.dc.pv=false; coqLog(et,'★ Étoile collée : plus de collage jusqu’à la prochaine carte jetée.','pouvoir'); return fini(); }
  if(!pv) return fini();
  /* pendant le pouvoir d'un autre, on a le droit de coller : le mien attend que le sien soit fini */
  var P={type:pv,par:moi,carte:carte,colle:true,etapeAvant:et.pouvoir?null:et.etape}; if(fig) P.joker=true; if(attend) P.copie=avc.u; if(pv==='etoile'){ P.surprise=true; coqLog(et,'★ '+coqNom(et,moi)+' a posé une étoile sans le savoir : il choisit qui ne jouera pas.','pouvoir'); }
  if(et.pouvoir) (et.file=et.file||[]).push(P); else et.pouvoir=P;
  return fini();
}
/* pourquoi ce joueur ne peut pas coller cette carte ('' : il peut essayer) */
function coqPasDeCollage(et,moi,s){
  var q=coqQui(et,'sequestre'), r=coqRole(et,moi); if(q&&q===moi) return 'Le séquestré ne colle pas.'; if(q&&s&&s.j===q) return 'On ne colle pas les cartes du séquestré.';
  if(et.fx&&et.fx.cara) return 'Carambole : personne ne colle avant le prochain tour '+coqDe(et,et.fx.cara)+'.';
  if(et.fx&&et.fx.doku&&et.fx.doku[moi]) return 'Le poison : tu ne colles plus jusqu’à la fin de la manche.'; if(s&&s.j!==moi&&et.fx&&et.fx.suke&&et.fx.suke[s.j]) return coqPourquoi(et,s.j);
  if(s&&et.mains[s.j]&&coqFigee(et,et.mains[s.j][s.i])) return coqDitFigee(et,et.mains[s.j][s.i]);
  if(r==='champignon') return 'Empoisonné : tu ne peux plus coller.'; if(r==='escargot'&&!(et.fenetre&&et.fenetre.ferme!=null)) return 'Escargot : attends que le joueur suivant ait pioché.'; return '';
}
/* la marionnette refait le geste du joueur d'avant */
/* a-t-il au moins une carte à échanger ? Une carte pétrifiée ne bouge pas */
function coqEchangeable(et,moi){ return (et.mains[moi]||[]).some(function(c){ return c&&!coqFigee(et,c); }); }
function coqCopie(et,moi){
  if(coqRole(et,moi)!=='marionnette') return null; var p=coqSuivant(et,moi,-coqSens(et)), d=et.der&&et.der[p], m=et.mains[moi]; if(!d||p===moi) return null;
  if(d.q==='echanger'&&(!m[d.i]||coqFigee(et,m[d.i]))) return null;
  if(d.q==='jeter'&&(et.force===moi||coqA(et,'echange'))&&coqEchangeable(et,moi)) return null;   /* gourmand ou pioche imposée : il doit garder sa pioche, il ne peut pas copier celui qui jette */
  return {q:d.q,i:d.i,par:p};
}
/* la carte quitte la main ; celle d'un autre joueur est remplacée par une des miennes */
function coqSortir(et,moi,s,donner){
  et.mains[s.j][s.i]=null; if(s.j!==moi&&donner!=null){ et.mains[s.j][s.i]=et.mains[moi][donner]; et.mains[moi][donner]=null; }
  /* on retire les trous en fin de main pour garder des places stables */
  [moi,s.j].forEach(function(id){ var m=et.mains[id]; while(m.length&&m[m.length-1]===null) m.pop(); });
}

/* ============================================================
   LE FOLKLORE : LES COMPTES DE FIN DE MANCHE
   Le même ordre qu'avec de vraies cartes. Tout se compare aux scores bruts (B),
   puis les plus et les moins s'ajoutent.
   ============================================================ */
function coqComptesFolk(et,a,S,gagnants,coq,coqOk,notes){
  var f=et.folk||{}, B={}, fx=et.fx||{}, vals; a.forEach(function(id){ B[id]=S[id]; }); vals=a.map(function(id){ return B[id]; }); var maxi=Math.max.apply(null,vals);
  function en(id){ return !!id&&a.indexOf(id)>=0; } function nom(id){ return coqNom(et,id); } function gagne(id){ return gagnants.indexOf(id)>=0; }
  function plus(id,n,txt){ if(!en(id)||!n) return; S[id]=(S[id]||0)+n; if(txt) notes.push(txt); }
  var Q=f.qui||{};
  /* d'abord ceux qui changent de score : les jumeaux, le caméléon, le coup de folie. Le gagnant reste celui des cartes. */
  var base={}; a.forEach(function(id){ base[id]=B[id]; });
  if(f.jumeaux&&en(f.jumeaux[0])&&en(f.jumeaux[1])){ var my=Math.round((B[f.jumeaux[0]]+B[f.jumeaux[1]])/2); base[f.jumeaux[0]]=base[f.jumeaux[1]]=my; notes.push('Les jumeaux '+nom(f.jumeaux[0])+' et '+nom(f.jumeaux[1])+' prennent '+my+' chacun.'); }
  if(en(Q.cameleon)){ var vo=coqSuivant(et,Q.cameleon,1); if(vo!==Q.cameleon&&en(vo)){ base[Q.cameleon]=B[vo]; notes.push('Le caméléon '+nom(Q.cameleon)+' prend le score '+coqDe(et,vo)+' : '+B[vo]+'.'); } }
  if(coqAM(et,'folie')){ var fous=a.filter(function(id){ return base[id]>=40; }); if(fous.length){ a.forEach(function(id){ base[id]=fous.indexOf(id)>=0?0:base[id]+10; }); notes.push('Coup de folie '+fous.map(function(id){ return coqDe(et,id); }).join(' et ')+' : 0 point, et 10 de plus pour les autres.'); } }
  a.forEach(function(id){ S[id]=base[id]; });
  if(coqA(et,'finale')&&a.length===2){ a.forEach(function(id){ plus(id,base[id]); }); notes.push('La finale : tous les points comptent double.'); }
  if(f.double) a.forEach(function(id){ plus(id,base[id]); }); if(f.double!==undefined) notes.push(f.double?'Tout ou rien : Double ! Les points de la manche comptent deux fois.':'Tout ou rien : manche normale.');
  if(f.traitre&&f.traitre.cible){ if(gagne(f.traitre.cible)) plus(f.traitre.id,10,'Le traître était '+nom(f.traitre.id)+' : sa cible a gagné, il prend 10 points.'); else notes.push('Le traître était '+nom(f.traitre.id)+' (cible : '+nom(f.traitre.cible)+'). Rien pour lui.'); }
  if(f.russe) a.forEach(function(id){ if(et.mains[id].some(function(c){ return c&&c.r===f.russe; })) plus(id,20,'Roulette russe : '+nom(id)+' a gardé '+coqNomValeur(f.russe)+', +20.'); });
  if(f.temoin&&f.temoin.gagnant) plus(f.temoin.gagnant,-5,'Le témoin : '+nom(f.temoin.gagnant)+' a posé '+coqNomValeur(f.temoin.valeur)+' en premier, \u22125.');
  if(en(f.feu)){ if(gagne(f.feu)) plus(f.feu,-10,'Le joueur en feu '+nom(f.feu)+' gagne : \u221210.'); else plus(f.feu,5,'Le joueur en feu '+nom(f.feu)+' s’éteint : +5.'); }
  if(f.duel&&en(f.duel[0])&&en(f.duel[1])&&B[f.duel[0]]!==B[f.duel[1]]){ var dp=B[f.duel[0]]>B[f.duel[1]]?f.duel[0]:f.duel[1]; plus(dp,5,'Duel perdu par '+nom(dp)+' : +5.'); }
  if(f.oeil&&en(f.oeil.victime)&&B[f.oeil.victime]===maxi&&maxi>0) plus(f.oeil.victime,5,'Le mauvais œil frappe '+nom(f.oeil.victime)+' : +5.');
  if(f.pileface==='pile') gagnants.forEach(function(id){ plus(id,-5,'Pile : '+nom(id)+' gagne la manche, \u22125.'); });
  if(f.pileface==='face'&&maxi>0) a.filter(function(id){ return B[id]===maxi; }).forEach(function(id){ plus(id,5,'Face : '+nom(id)+' finit dernier, +5.'); });
  if(f.vendetta&&en(f.vendetta.cible)&&en(f.vendetta.id)){ if(B[f.vendetta.id]<B[f.vendetta.cible]) plus(f.vendetta.cible,5,'Vendetta réussie : '+nom(f.vendetta.cible)+' prend 5.'); else plus(f.vendetta.id,5,'Vendetta ratée : '+nom(f.vendetta.id)+' prend 5.'); }
  if(en(f.miroir)&&gagne(f.miroir)){ a.forEach(function(id){ if(id!==f.miroir) plus(id,3); }); notes.push('Le miroir : '+nom(f.miroir)+' gagne, +3 pour les autres.'); }
  if(en(Q.quartier)){ if(gagne(Q.quartier)){ a.forEach(function(id){ if(id!==Q.quartier) plus(id,5); }); notes.push('Le roi du quartier '+nom(Q.quartier)+' gagne : +5 pour les autres.'); } else plus(Q.quartier,5,'Le roi du quartier '+nom(Q.quartier)+' perd son quartier : +5.'); }
  if(f.pacte&&en(f.pacte[0])&&en(f.pacte[1])) [[0,1],[1,0]].forEach(function(x){ var g=f.pacte[x[0]], l=f.pacte[x[1]]; if(gagne(g)) plus(l,-5,'Le pacte : '+nom(g)+' gagne, son allié '+nom(l)+' enlève 5.'); });
  if(coq&&(coqA(et,'coqdouble')||coqA(et,'coqfeu'))){ /* coqfeu : l'ancien nom du même pouvoir, pour les parties déjà commencées */
    if(coqOk) plus(coq,-5,'Coq à quitte ou double : '+nom(coq)+' enlève 5 points.'); else plus(coq,10,'Coq à quitte ou double : '+nom(coq)+' prend 10 points de plus.'); }
  if(en(Q.pigeon)&&gagne(Q.pigeon)) plus(Q.pigeon,-10,'Le pigeon '+nom(Q.pigeon)+' gagne quand même : \u221210.');
  (f.derby||[]).forEach(function(id){ if(en(id)&&!gagne(id)&&B[id]>0) plus(id,B[id],'Le derby : '+nom(id)+' prend double (+'+B[id]+').'); });
  if(en(Q.loup)&&gagne(Q.loup)&&gagnants.length===1) plus(Q.loup,-10,'Le loup solitaire '+nom(Q.loup)+' gagne seul : \u221210.');
  if(f.garde&&en(f.garde[0])&&en(f.garde[1])&&B[f.garde[1]]===maxi&&maxi>Math.min.apply(null,vals)) plus(f.garde[0],5,'Le garde du corps : '+nom(f.garde[1])+' finit dernier, '+nom(f.garde[0])+' prend 5.');
  if(f.bombe&&en(f.bombe.id)) plus(f.bombe.id,10,'Boum ! '+nom(f.bombe.id)+' a la bombe : +10.');
  Object.keys(f.dettes||{}).forEach(function(id){ plus(id,f.dettes[id],'La dette : '+nom(id)+' paie '+f.dettes[id]+' points.'); });
  /* ce que la table a jugé pendant la manche */
  Object.keys(f.malus||{}).forEach(function(id){ plus(id,f.malus[id],nom(id)+' : +'+f.malus[id]+' pour ce que la table a voté.'); });
  /* les rôles secrets se dévoilent */
  Object.keys(f.roles||{}).forEach(function(id){ var r=f.roles[id], R=COQ_ROLES[r.k]; if(!en(id)||!R) return;
    if(r.k==='parano'&&!r.ok&&coq!==id) plus(id,10,'Rôle secret : '+nom(id)+' était '+R.n+' et n’a pas coqué, +10.'); else notes.push('Rôle secret : '+nom(id)+' était '+R.n+(r.ok?', guéri.':'.')); });
  if(coqAM(et,'arrondi')){ a.forEach(function(id){ S[id]=(Math.round(S[id]/10)*10)||0; }); notes.push('L’arrondi : les scores vont à la dizaine la plus proche.'); }
  /* les fruits de la fin : la fraise lie deux scores, le troc en échange deux, la papaye en donne, le dragon enlève 10 */
  if(fx.frai&&en(fx.frai[0])&&en(fx.frai[1])){ var gf=Math.max(S[fx.frai[0]],S[fx.frai[1]]); S[fx.frai[0]]=S[fx.frai[1]]=gf; notes.push('Fraise Cupidon : '+nom(fx.frai[0])+' et '+nom(fx.frai[1])+' prennent '+gf+' chacun.'); }
  if(fx.kawa&&en(fx.kawa.id)&&en(fx.kawa.cible)){ var k=fx.kawa; if(coq===k.cible){ et.fruits[k.id].util--; notes.push('Mangoustan : '+nom(k.cible)+' a coqué, pas d’échange. '+nom(k.id)+' garde son fruit.'); } else { var v=S[k.id]; S[k.id]=S[k.cible]; S[k.cible]=v; notes.push('Mangoustan : '+nom(k.id)+' et '+nom(k.cible)+' échangent leurs scores de la manche.'); } }
  Object.keys(fx.papa||{}).forEach(function(id){ if(en(id)&&en(fx.papa[id])){ plus(id,-5); plus(fx.papa[id],5,'Papaye : '+nom(id)+' donne 5 points à '+nom(fx.papa[id])+'.'); } });
  Object.keys(fx.ryu||{}).forEach(function(id){ plus(id,-10,'Pitaya dragon : '+nom(id)+' enlève 10 points.'); });
}

/* ============================================================
   LES RÔLES SECRETS
   À chaque manche, quelques joueurs portent un handicap que les autres ignorent.
   Un remède le soigne : le moteur voit tout, il le vérifie tout seul.
   ============================================================ */
var COQ_ROLES={
  champignon:{n:'le champignon empoisonné',sans:['colle']}, parano:{n:'le paranoïaque',sans:['coq']}, marionnette:{n:'la marionnette'}, coeur:{n:'le cœur brisé',sans:['dame']},
  escargot:{n:'l’escargot',sans:['colle']}, dechu:{n:'le roi déchu'}, aimant:{n:'l’aimant à malheur'}, gele:{n:'le gelé',sans:['valet']}, desseche:{n:'le desséché',sans:['roirouge','rouge2']},
  fige:{n:'le figé',sans:['coq']}, eclipse:{n:'l’éclipsé'}, mordu:{n:'le mordu',sans:['sept']}, leste:{n:'le lesté',sans:['as']}, muet:{n:'le muet du village',voix:true}};
/* ceux qu'on peut réussir pendant la manche */
var COQ_REMEDES=['coq','as','roirouge','dame','valet','dix','sept','joker','pioche2','piocher','doublon','colle','collemoi','echange','rouge2'];
function coqRolesTirer(et,actifs){
  var f=et.folk, n=Math.min(et.regles.roles,actifs.length-1), l=coqMelanger(Object.keys(COQ_ROLES).filter(function(k){ return (!COQ_ROLES[k].voix||et.regles.voix)&&!(k==='fige'&&coqA(et,'dj')); })).slice(0,n), qui=coqMelanger(actifs.slice());
  f.roles={}; f.rolesJeu=l.slice().sort();
  l.forEach(function(k,i){ var sans=COQ_ROLES[k].sans||[], rm=COQ_REMEDES.filter(function(x){ return sans.indexOf(x)<0; }); f.roles[qui[i]]={k:k,rem:rm[coqHasard(rm.length)],ok:0}; });
}
/* le rôle qui pèse encore sur ce joueur (rien s'il est guéri) */
function coqRole(et,id){ var r=et.regles&&et.regles.mode==='folklore'&&et.folk&&et.folk.roles&&et.folk.roles[id]; return r&&!r.ok?r.k:null; }
function coqSoin(et,id,ev){ var r=et.folk&&et.folk.roles&&et.folk.roles[id]; if(r&&!r.ok&&r.rem===ev) r.ok=et.maj||1; }
/* il jette cette carte (la pioche, ou une des siennes) ; avant : celle qui était dessus */
function coqJete(et,id,c,direct,avant){
  var r=et.folk&&et.folk.roles&&et.folk.roles[id]; if(!r||r.ok) return; var s={A:'as',D:'dame',V:'valet','10':'dix','7':'sept',J:'joker'}[c.r];
  if(s) coqSoin(et,id,s); if(c.r==='R'&&c.c==='r') coqSoin(et,id,'roirouge'); if(avant&&avant.r===c.r) coqSoin(et,id,'doublon');
  r.rg=c.c==='r'?(r.rg||0)+1:0; if(r.rg>=2) coqSoin(et,id,'rouge2'); r.dir=direct?(r.dir||0)+1:0; if(r.dir>=2) coqSoin(et,id,'pioche2');
}
/* la dette : il a choisi de payer 3 points au lieu de piocher */
function coqPaie(et,id){ return coqA(et,'dette')&&!!(et.payer&&et.payer[id]); }
/* « un 5 », « une étoile » : ce que le menteur annonce */
function coqAnnonce(r){ return ({A:'un as',V:'un valet',D:'une dame',R:'un roi',J:'un joker',E:'une étoile'})[r]||'un '+r; }
/* le menteur jette : il choisit d'abord qui lui pose la question, et ce qu'il répond. true : on attend la réponse ; null : rien à faire */
function coqMenti(et,moi,a,non){
  if(coqQui(et,'menteur')!==moi||a.auto||a.menti) return null;
  if(!a.annonce&&!a.juge) return non('Le menteur : choisis qui te pose la question, puis ce que tu annonces.');
  if(COQ_VALEURS.indexOf(a.annonce)<0) return non('Que réponds-tu ? Choisis une carte.'); if(!coqJ(et,a.juge)||coqJ(et,a.juge).elimine||a.juge===moi) return non('Choisis qui te pose la question.');
  et.mensonge={par:moi,juge:a.juge,dit:a.annonce,act:a.type==='jeter'?{type:'jeter'}:{type:'echanger',i:a.i}}; coqLog(et,'\u{1F925} '+coqNom(et,a.juge)+' : « Tu jettes quoi ? » '+coqNom(et,moi)+' : « '+coqAnnonce(a.annonce).replace(/^u/,'U')+'. »','folk'); return true;
}
/* des cartes de pénalité : le pigeon paie double, l'aimant à malheur prend celles des autres */
function coqPenalite(et,id,n){
  if(coqQui(et,'pigeon')===id) n*=2; if(coqQui(et,'zig')===id) n*=2; var f=et.folk, im=null;
  if(coqPaie(et,id)){ f.dettes=f.dettes||{}; f.dettes[id]=(f.dettes[id]||0)+3*n; return ' Il paie '+3*n+' points au lieu de piocher.'; } Object.keys(f&&f.roles||{}).forEach(function(x){ if(x!==id&&coqRole(et,x)==='aimant'&&et.mains[x]) im=x; });
  var k=coqDonnerCarte(et,im||id,n); return k?' '+k+' carte'+(k>1?'s':'')+' de pénalité'+(im?', pour '+coqNom(et,im)+' (l’aimant à malheur)':'')+'.':'';
}

/* ============================================================
   LES PROTECTIONS
   Un pouvoir ou un fruit vise un joueur : la baraka, le bouclier et le boomerang
   s'en occupent avant qu'il touche. Réponse : null (il touche), 'stop' ou 'retour'.
   ============================================================ */
function coqParade(et,cible,par){
  var f=et.folk, ar=et.arme&&et.arme[cible]; if(cible===par) return null;
  if(f&&f.baraka&&f.baraka.id===cible&&!f.baraka.utilise){ f.baraka.utilise=true; coqLog(et,'\u{1FAAC} La baraka protège '+coqNom(et,cible)+' : le pouvoir est annulé.','folk'); return 'stop'; }
  if(ar&&ar.hane){ ar.hane--; coqLog(et,'\u{1FA83} Le pamplemousse '+coqDe(et,cible)+' renvoie le pouvoir à '+coqNom(et,par)+'.','folk'); return 'retour'; }
  if(ar&&ar.bari){ ar.bari--; coqLog(et,'\u{1F6E1}\uFE0F Le bouclier '+coqDe(et,cible)+' bloque le pouvoir.','folk'); return 'stop'; }
  return null;
}
function coqProtege(et,cible,par){ return !!coqParade(et,cible,par); }
/* la figue de Barbarie : viser ses cartes pique */
function coqEpines(et,cible,par){ if(cible!==par&&et.fx&&et.fx.toge&&et.fx.toge[cible]) coqLog(et,'\u{1F335} Les épines '+coqDe(et,cible)+' piquent '+coqNom(et,par)+'.'+coqPenalite(et,par,1),'folk'); }
/* un pouvoir survolté (ou une dame bavarde) sert deux fois */
function coqCombien(et,type){ if(/^(dame|valet)/.test(type)&&coqA(et,'figx2')) return 2; return /^dame/.test(type)&&coqA(et,'damesplus')?2:1; }
/* ce pouvoir vient de servir : encore une fois, ou c'est fini */
function coqServi(et){
  var p=et.pouvoir; if(!p) return; p.fait=(p.fait||0)+1; p.attendVu=false; p.tard=false; p.auto=false;
  if(p.fait<coqCombien(et,p.type)&&!coqSansCible(et)) return; coqFinPouvoir(et);
}

/* ============================================================
   LES JOUEURS DÉSIGNÉS : ce qu'ils peuvent faire une fois dans la manche
   ============================================================ */
function coqAMoi(et,moi){ return et.phase==='jeu'&&et.tour===moi&&et.etape==='debut'&&!et.pouvoir; }
function coqRoleAction(et,moi,a,maintenant,oui,non){
  var k=a.k, f=et.folk, m=et.mains[moi], c, i; if(et.phase!=='jeu'||!f||!m) return non('');
  if(k==='cousin'){   /* à mon tour, au lieu de piocher : une de mes cartes contre une des siennes, sans regarder */
    var q=et.mains[COQ_COUSIN]; if(!q) return non(''); if(!coqAMoi(et,moi)) return non('À ton tour, au lieu de piocher.'); if(!m[a.mien]||!q[a.i]) return non('Choisis une carte à toi et une à lui.');
    if(coqFigee(et,m[a.mien])||coqFigee(et,q[a.i])) return non(coqDitFigee(et,coqFigee(et,m[a.mien])?m[a.mien]:q[a.i]));
    c=m[a.mien]; m[a.mien]=q[a.i]; q[a.i]=c; et.echange={a:{j:moi,i:a.mien},b:{j:COQ_COUSIN,i:a.i},h:maintenant,u:[m[a.mien].u,q[a.i].u],reste:2,par:moi}; coqLog(et,'\u{1F9D4} '+coqNom(et,moi)+' échange une carte avec le cousin du bled.','folk'); coqFinTour(et); return oui();
  }
  if(k==='voir'){   /* piqûre de rappel, dédommagement, porte-bonheur, mirabelle : une de mes cartes, celle que je veux */
    if(!et.voirs||!(et.voirs[moi]>0)) return non('Tu n’as rien à regarder.'); if(et.vus[moi]) return non('Retiens d’abord la carte que tu regardes.'); if(et.pouvoir&&et.pouvoir.par===moi) return non('Finis d’abord ton pouvoir.');
    c=m[a.mien]; if(!c) return non('Touche une de tes cartes.'); if(coqAuCoffre(et,c)) return non(coqDitFigee(et,c));
    et.voirs[moi]--; et.vus[moi]=[{j:moi,i:a.mien,c:c}]; coqVoir(et,moi,c); et.regard={par:moi,u:c.u,h:maintenant}; coqLog(et,coqNom(et,moi)+' regarde une de ses cartes.','jeu'); return oui();
  }
  if(k==='dette'){ if(!coqA(et,'dette')) return non(''); et.payer=et.payer||{}; et.payer[moi]=!et.payer[moi]; return oui(); }
  if(k==='bombe'){   /* il vient de coller : la bombe change de mains */
    var bo=f.bombe; if(!bo||bo.id!==moi) return non('Tu n’as pas la bombe.'); if(!bo.libre) return non('Colle une carte pour passer la bombe.'); if(!coqJ(et,a.cible)||coqJ(et,a.cible).elimine||a.cible===moi) return non('Choisis un adversaire.');
    f.bombe={id:a.cible,libre:false}; coqLog(et,'\u{1F4A3} '+coqNom(et,moi)+' passe la bombe à '+coqNom(et,a.cible)+'.','folk'); return oui();
  }
  if(coqQui(et,k)!==moi) return non(''); if(f.fait[k]) return non('C’est déjà fait pour cette manche.');
  if(k==='detective'){   /* il demande si un joueur a telle carte : la réponse est vraie, et toute la table l'entend */
    if(!coqAMoi(et,moi)) return non('À ton tour, avant de piocher.'); if(!coqJ(et,a.cible)||coqJ(et,a.cible).elimine||a.cible===moi||!et.mains[a.cible]) return non('Choisis un adversaire.'); if(et.coq&&et.coq.par===a.cible) return non('Le coqueur est intouchable.'); if(COQ_VALEURS.indexOf(a.valeur)<0) return non('Quelle carte cherches-tu ?');
    f.fait[k]=true; var oh=et.mains[a.cible].some(function(x){ return x&&x.r===a.valeur; }); coqLog(et,'\u{1F50E} Le détective '+coqNom(et,moi)+' : « '+coqNom(et,a.cible)+', tu as '+coqAnnonce(a.valeur)+' ? » Réponse : '+(oh?'oui.':'non.'),'folk'); return oui();
  }
  if(k==='empoisonne'){   /* une de ses cartes part chez un autre, il en repioche une */
    if(!coqAMoi(et,moi)) return non('À ton tour, avant de piocher.'); if(!coqJ(et,a.cible)||coqJ(et,a.cible).elimine||a.cible===moi||!et.mains[a.cible]) return non('Choisis un adversaire.'); if(coqIntouchable(et,a.cible)) return non(coqPourquoi(et,a.cible));
    if(!m[a.mien]) return non('Choisis la carte que tu donnes.'); if(coqFigee(et,m[a.mien])) return non(coqDitFigee(et,m[a.mien])); f.fait[k]=true; if(coqParade(et,a.cible,moi)) return oui();
    c=m[a.mien]; m[a.mien]=coqTirerCarte(et); et.mains[a.cible].push(c); while(m.length&&m[m.length-1]===null) m.pop(); coqLog(et,'\u{1F381} '+coqNom(et,moi)+' fait un cadeau empoisonné à '+coqNom(et,a.cible)+' : une carte de plus.','folk'); return oui();
  }
  if(k==='pickpocket'){
    if(!coqAMoi(et,moi)) return non('À ton tour, avant de piocher.'); if([coqSuivant(et,moi,1),coqSuivant(et,moi,-1)].indexOf(a.cible)<0||a.cible===moi) return non('Seulement chez un voisin.'); if(et.coq&&et.coq.par===a.cible) return non('Le coqueur est intouchable.');
    if(!m[a.mien]) return non('Choisis la carte que tu lui donnes.'); if(coqFigee(et,m[a.mien])) return non(coqDitFigee(et,m[a.mien])); var v=et.mains[a.cible], l=v.map(function(x,n){ return x&&!coqFigee(et,x)?n:-1; }).filter(function(n){ return n>=0; }); if(!l.length) return non('Il n’a plus de carte.');
    i=l[coqHasard(l.length)]; c=v[i]; v[i]=m[a.mien]; m[a.mien]=c; f.fait[k]=true; et.echange={a:{j:moi,i:a.mien},b:{j:a.cible,i:i},h:maintenant,u:[c.u,v[i].u],reste:2,par:moi}; coqSoin(et,a.cible,'echange'); coqLog(et,'\u{1F9E4} Le pickpocket '+coqNom(et,moi)+' vole une carte à '+coqNom(et,a.cible)+' et lui en laisse une.','folk'); return oui();
  }
  if(k==='chantage'){
    if(!coqAMoi(et,moi)) return non('À ton tour, avant de piocher.'); var s=a.slot; if(!s||s.j===moi||!coqJ(et,s.j)||!et.mains[s.j]||!et.mains[s.j][s.i]) return non('Touche la carte d’un adversaire.'); if(et.coq&&et.coq.par===s.j) return non('Le coqueur est intouchable.'); if(coqAuCoffre(et,et.mains[s.j][s.i])) return non(coqDitFigee(et,et.mains[s.j][s.i]));
    f.fait[k]=true; c=et.mains[s.j][s.i]; et.vus[moi]=[{j:s.j,i:s.i,c:c}]; coqVoir(et,moi,c); coqLog(et,'\u{1F4F8} Le maître chanteur, c’était '+coqNom(et,moi)+' : il oblige '+coqNom(et,s.j)+' à lui montrer une carte.','folk'); return oui();
  }
  if(k==='vieuxport'){
    if(!coqAMoi(et,moi)) return non('À ton tour, au lieu de piocher.'); i=et.defausse.map(function(x){ return x.u; }).indexOf(a.u); if(i<0) return non('Choisis une carte de la défausse.');
    c=et.defausse.splice(i,1)[0]; delete c.f; f.fait[k]=true; et.tenue=c; et.etape='decider'; coqVoir(et,moi,c); if(et.fenetre&&et.fenetre.ferme==null) et.fenetre.ferme=maintenant; coqLog(et,'\u{1F3A3} Le pêcheur '+coqNom(et,moi)+' remonte '+coqNomCarte(c)+' de la défausse.','folk'); return oui();
  }
  if(k==='avocat'){   /* le collage d'un autre est annulé : la carte revient, sans pénalité */
    var d=et.dc, top=coqDessus(et); if(!d||!top||top.u!==d.c.u||maintenant-d.h>COQ_AVOCAT*1000) return non('Trop tard pour plaider.'); if(d.par===moi) return non('Tu ne plaides pas contre toi.');
    var mp=et.mains[d.par], mj=et.mains[d.j]; if(!mp||!mj||(d.g&&(!mj[d.i]||mj[d.i].u!==d.g.u))||(!d.g&&mj[d.i])) return non('Trop tard : les cartes ont déjà bougé.');
    var lui=function(p){ return !!(p&&p.carte&&p.carte.u===d.c.u); }, P=lui(et.pouvoir), V=[et.pouvoir].concat(et.file||[]).some(function(p){ return lui(p)&&p.type!=='don'; }); if(d.pv&&!V) return non('Trop tard : son pouvoir est déjà parti.'); if(P&&et.pouvoir.type!=='don'&&et.pouvoir.fait) return non('Trop tard : son pouvoir est déjà parti.');
    et.defausse.pop(); f.fait[k]=true; et.interdit=false; et.fenetre=d.fen||null; et.couverte=null; if(d.g){ while(mp.length<=d.k) mp.push(null); if(mp[d.k]){ var libre=mp.findIndex(function(x){ return !x; }); d.k=libre<0?mp.length:libre; } mp[d.k]=mj[d.i]; }   /* sa place a pu être reprise par une carte de pénalité */ while(mj.length<=d.i) mj.push(null); mj[d.i]=d.c; delete d.c.f; et.dc=null; et.file=(et.file||[]).filter(function(p){ return !(p.carte&&p.carte.u===d.c.u); });
    coqCompteur(et,d.par,0,-1); coqLog(et,'\u2696\uFE0F Objection ! L’avocat '+coqNom(et,moi)+' annule le collage '+coqDe(et,d.par)+'.','folk'); if(P) coqFinPouvoir(et); return oui();
  }
  return non('');
}
var COQ_AVOCAT=7;   /* secondes pour annuler un collage */
function coqFigee(et,c){ return !!(c&&et.fx&&et.fx.fige&&et.fx.fige[c.u]); }

/* ---------- ce qui se passe à voix haute : on signale, la table vote ---------- */
function coqVoixPossibles(et){ if(!et.folk||!et.regles.voix) return []; var l=et.folk.actifs.filter(function(k){ return COQ_VOIX[k]!=null; }); if(et.folk.rolesJeu&&et.folk.rolesJeu.indexOf('muet')>=0) l.push('role'); return l; }
function coqSignaler(et,moi,a,maintenant,oui,non){
  var s=et.signal, k=a.k, cible=a.cible; if(et.phase!=='jeu'||!et.mains[moi]) return non('');
  if(a.type==='voter'){
    if(!s||s.oui.indexOf(moi)>=0||s.non.indexOf(moi)>=0) return non(''); if(s.juge&&s.juge!==moi) return non('C’est au juge '+coqNom(et,s.juge)+' de trancher.'); var seuls=coqActifs(et).length===2; if(moi===s.cible&&!seuls) return non('Tu ne votes pas pour toi.'); (a.oui?s.oui:s.non).push(moi); return coqVerdict(et,maintenant,oui);
  }
  if(coqVoixPossibles(et).indexOf(k)<0) return non(''); if(s&&maintenant<s.fin) return non('Un vote est déjà en cours.'); if(!coqJ(et,cible)||coqJ(et,cible).elimine||cible===moi) return non('Choisis un autre joueur.');
  if(COQ_DESIGNES.indexOf(k)>=0&&k!=='sultan'&&coqQui(et,k)!==cible) return non('Ce pouvoir ne concerne que '+coqNom(et,coqQui(et,k))+'.');
  if(k==='rire'&&((et.folk.rires||{})[cible]||0)>=COQ_RIRES) return non('Il a déjà pris ses '+COQ_RIRES+' cartes : c’est le maximum.');
  var ju=coqQui(et,'juge'); if(ju&&(ju===cible||!coqJ(et,ju)||coqJ(et,ju).elimine)) ju=null;   /* le juge tranche seul, sauf quand c'est lui l'accusé */
  et.signal={k:k,cible:cible,par:moi,oui:ju&&ju!==moi?[]:[moi],non:[],fin:maintenant+COQ_VOTE*1000}; if(ju) et.signal.juge=ju; coqLog(et,coqNom(et,moi)+' signale '+coqNom(et,cible)+(ju?ju===moi?' : le juge a parlé.':' : le juge '+coqNom(et,ju)+' tranche.':' : la table vote.'),'folk'); return ju===moi?coqVerdict(et,maintenant,oui):oui();
}
var COQ_VOTE=15;
/* la majorité de ceux qui votent ; à deux, l'accusé répond lui-même */
function coqVerdict(et,maintenant,oui){
  var s=et.signal, a=coqActifs(et), n=s.juge?1:a.length===2?2:a.length-1, il=Math.floor(n/2)+1, pts; if(s.oui.length<il&&s.non.length<=n-il) return oui();
  et.signal=null; if(s.oui.length<il){ coqLog(et,(s.juge?'Le juge':'La table')+' ne retient rien contre '+coqNom(et,s.cible)+'.','folk'); return oui(); }
  if(s.k==='rire'){ et.folk.rires=et.folk.rires||{}; et.folk.rires[s.cible]=(et.folk.rires[s.cible]||0)+1; }
  pts=s.k==='role'?2:COQ_VOIX[s.k]; if(pts){ var m=et.folk.malus=et.folk.malus||{}; m[s.cible]=(m[s.cible]||0)+pts; coqLog(et,'C’est voté : '+coqNom(et,s.cible)+' prend '+pts+' points à la fin de la manche.','folk'); } else coqLog(et,'C’est voté contre '+coqNom(et,s.cible)+'.'+coqPenalite(et,s.cible,1),'folk');
  return oui();
}

/* ============================================================
   LES FRUITS DÉFENDUS
   Au début de la partie, chacun choisit une carte parmi quatre : deux cachent un
   fruit. Personne ne voit ce que les autres ont. Un fruit se dévoile quand il sert.
   ============================================================ */
var COQ_FRUITS={mera:2,hie:2,goro:1,yami:3,pika:1,mane:2,jiki:2,suke:2,ope:2,gura:1,kenbun:3,toki:1,hebi:1,ame:2,fusen:1,moku:2,memo:2,ishi:3,tori:1,ryu:1,mitsu:2,nami:1,kage:2,doku:1,kaze:1,bari:3,yomi:1,haki:1,futa:1,sube:2,hane:2,toge:1,yoru:1,kawa:1,
  mira:1,duri:1,kumq:1,nois:1,anan:1,frai:1,papa:1,lime:1,cara:1,phys:1,yuzu:2,poir:2,jacq:1,quet:1,ramb:1,coro:1,acer:1};
/* ceux qui comptent à la fin ou à la manche suivante : on peut encore s'en servir pendant les dernières secondes */
var COQ_FRUITS_TARD=['ryu','kawa','kumq','anan','frai','papa','coro','acer'];
/* ce qu'il faut montrer pour s'en servir : c carte d'un autre, m une de mes cartes, j un joueur, d deux cartes, x n'importe quelle carte, f une figure, jj deux joueurs, cc deux cartes du même adversaire ; rien : tout de suite */
var COQ_FRUIT_CIBLE={mera:'c',hie:'j',yami:'m',jiki:'jm',ope:'d',hebi:'c',moku:'j',memo:'j',ishi:'x',mitsu:'jm',nami:'mm',kage:'f',doku:'j',sube:'j',kawa:'j',
  mira:'j',duri:'j',nois:'m',frai:'jj',papa:'j',phys:'cc',poir:'j',jacq:'j',coro:'j'};
function coqFruitsPioche(et,actifs){
  et.fruits={}; et.arme={}; et.fruitsPaquet={}; var l=coqMelanger(Object.keys(COQ_FRUITS).filter(function(k){ return k!=='kaze'||et.regles.manche.length; }));
  actifs.forEach(function(id){ et.fruitsPaquet[id]=coqMelanger([l.pop()||null,l.pop()||null,null,null]); et.choix.push({type:'fruit',par:id}); });
}
/* peut-il s'en servir maintenant ? '' : oui ; sinon, pourquoi pas */
function coqFruitQuand(et,moi,k){
  if(k==='yomi') return 'Il marche tout seul : si tu tombes, tu reviens.'; if(et.phase!=='jeu'||!et.mains[moi]) return 'Pendant la manche seulement.'; if(et.etape==='fin'&&COQ_FRUITS_TARD.indexOf(k)<0) return 'Trop tard pour cette manche.';
  if(et.pouvoir) return 'Attends la fin du pouvoir en cours.';
  if((k==='yami')&&!coqAMoi(et,moi)) return 'À ton tour, au lieu de piocher.'; if(k==='yami'&&!coqDessus(et)) return 'La défausse est vide.'; if(k==='futa'&&et.tour!==moi) return 'À ton tour.'; if(k==='futa'&&et.coq) return 'Pas après un coq.';
  if(k==='nami'&&!(et.tour===moi&&et.etape==='decider')) return 'À ton tour, juste après avoir pioché.'; if(k==='nami'&&et.mains[moi].filter(Boolean).length<2) return 'Il te faut deux cartes.';
  if(k==='tori'){ if(et.tour===moi) return 'Pendant le tour d’un autre.'; if(et.coq) return 'Quelqu’un a déjà coqué.'; return coqPasDeCoq(et,moi); }
  if(k==='mane'&&!et.derFig) return 'Aucune figure n’a encore joué.'; if(k==='toki'){ var d=et.dernierPv; if(!d||d.contre.indexOf(moi)<0) return 'Aucun pouvoir contre toi à annuler.'; }
  if(k==='kaze'&&!(et.folk&&et.folk.manche.length)) return 'Pas de pouvoir de manche en jeu.'; if(k==='kenbun'&&!et.pioche.length) return 'La pioche est vide.';
  if(k==='pika'&&!et.mains[moi].some(Boolean)) return 'Tu n’as plus de carte.';
  if(k==='yuzu'){ if(!coqAMoi(et,moi)) return 'À ton tour, au lieu de piocher.'; if(!et.pioche.length&&et.defausse.length<2) return 'Il n’y a plus de carte à piocher.'; }
  if(k==='nois'&&!et.mains[moi].some(function(c){ return c&&!coqFigee(et,c); })) return 'Tu n’as plus de carte à cacher.'; if(k==='frai'&&coqActifs(et).length<3) return 'Il faut deux adversaires à lier.';
  if(et.mensonge) return 'Attends la réponse au menteur.'; return '';
}
/* le DJ et le figé ne coquent pas (le muet, si : il ne parle pas, c'est tout). S'il ne restait plus personne pour coquer, la manche ne finirait jamais : l'interdit tombe */
function coqSansCoq(et,id){ return coqQui(et,'dj')===id?'Le DJ n’a pas le droit de coquer.':coqRole(et,id)==='fige'?'Figé : tu ne peux pas coquer cette manche.':''; }
/* pourquoi ce joueur ne peut pas coquer ('' : il peut) */
function coqPasDeCoq(et,id){
  if(coqBride(et)) return 'Coq bridé : pas de coq avant le 4e tour de table. On en est au '+(et.tdt===1?'1er':et.tdt+'e')+'.';
  var sans=coqSansCoq(et,id); if(sans&&coqActifs(et).some(function(q){ return !coqSansCoq(et,q); })) return sans;
  if(et.fx&&et.fx.yoru) return 'Couvre-feu : pas de coq avant le prochain tour '+coqDe(et,et.fx.yoru)+'.'; return '';
}
function coqFruitAction(et,moi,a,maintenant,oui,non){
  var F=et.fruits&&et.fruits[moi], k=F&&F.k, m=et.mains[moi], fx=et.fx=et.fx||{}, ar, c, i, l, s, v; if(!k) return non('Tu n’as pas de fruit.');
  /* la datte voyante, deuxième temps : la carte reste, ou passe sous le paquet */
  if(k==='kenbun'&&a.dessous!==undefined){ v=fx.kenbun; delete et.vus[moi]; if(v&&v.id===moi&&a.dessous&&et.pioche.length&&et.pioche[et.pioche.length-1].u===v.u){ et.pioche.unshift(et.pioche.pop()); coqLog(et,coqNom(et,moi)+' glisse la carte sous le paquet.','folk'); } fx.kenbun=null; return oui(); }
  if(F.util>=COQ_FRUITS[k]) return non('Ton fruit est fini.'); var pq=coqFruitQuand(et,moi,k); if(pq) return non(pq);
  function nom(id){ return coqNom(et,id); } function dit(t){ coqLog(et,coqFruitNom(k)+' : '+t,'fruit'); var J=et.journal[et.journal.length-1]; J.f=k; J.q=coqNom(et,moi); }
  function autre(id){ return coqJ(et,id)&&!coqJ(et,id).elimine&&id!==moi&&et.mains[id]; }
  function pleines(id){ return et.mains[id].map(function(x,n){ return x?n:-1; }).filter(function(n){ return n>=0; }); }
  function sert(){ F.util++; F.vu=true; }
  var type=COQ_FRUIT_CIBLE[k]||''; ar=et.arme=et.arme||{}; function arme(x,n){ ar[moi]=ar[moi]||{}; ar[moi][x]=(ar[moi][x]||0)+(n||1); }
  if(/j/.test(type)){ if(!autre(a.cible)) return non('Choisis un adversaire.'); var coque=et.coq&&et.coq.par===a.cible; /* la mirabelle marche même sur celui qui a coqué (Wass) ; les fruits de la fin visent des scores, pas des cartes */
    if(['kawa','frai','papa','coro'].indexOf(k)<0&&!(k==='mira'&&coque&&coqQui(et,'fantome')!==a.cible)&&coqIntouchable(et,a.cible)) return non(coqPourquoi(et,a.cible)); }
  if(type==='jj'&&(!autre(a.cible2)||a.cible2===a.cible)) return non('Choisis un deuxième adversaire.');
  if(type==='cc'){ var p1=a.slot1, p2=a.slot2; if(!p1||!p2||p1.j!==p2.j||p1.i===p2.i||!autre(p1.j)||!et.mains[p1.j][p1.i]||!et.mains[p1.j][p2.i]) return non('Touche deux cartes du même adversaire.'); if(coqIntouchable(et,p1.j)) return non(coqPourquoi(et,p1.j)); if(coqAuCoffre(et,et.mains[p1.j][p1.i])||coqAuCoffre(et,et.mains[p1.j][p2.i])) return non('Cette carte est au coffre : personne n’y touche.'); a.cible=p1.j; }
  if(type==='c'){ s=a.slot; if(!s||!autre(s.j)||!et.mains[s.j][s.i]) return non('Touche la carte d’un adversaire.'); if(coqIntouchable(et,s.j)) return non(coqPourquoi(et,s.j)); a.cible=s.j; }
  if(/m/.test(type)&&!m[a.mien]) return non('Choisis une de tes cartes.');
  if(/m/.test(type)&&k!=='nami'&&coqFigee(et,m[a.mien])) return non(coqDitFigee(et,m[a.mien]));
  if(k==='nami'&&(coqFigee(et,m[a.mien])||coqFigee(et,m[a.mien2]))) return non(coqDitFigee(et,coqFigee(et,m[a.mien])?m[a.mien]:m[a.mien2]));
  if(k==='mera'&&coqAuCoffre(et,et.mains[a.slot.j][a.slot.i])) return non(coqDitFigee(et,et.mains[a.slot.j][a.slot.i]));
  if(k==='kawa'&&et.coq&&et.coq.par===a.cible) return non('Pas avec celui qui a coqué.');
  /* contre un adversaire : ses protections d'abord. Le boomerang renvoie ce qui peut l'être. */
  if(['mera','hie','jiki','hebi','moku','memo','mitsu','doku','sube','mira','duri','phys','poir','jacq','coro'].indexOf(k)>=0){ var pr=coqParade(et,a.cible,moi); if(pr){ sert(); if(pr==='retour'){ if(k==='hie') et.bloques[moi]=true; if(k==='doku') (fx.doku=fx.doku||{})[moi]=true; if(k==='sube') (fx.glisse=fx.glisse||{})[moi]=true; if(k==='poir') (fx.poir=fx.poir||{})[moi]=1; if(k==='jacq') coqDonnerCarte(et,moi,2); if(k==='coro') arme('dodo'); if(k==='moku'){ coqNumeros(coqMelanger(m)); if(et.sait) et.sait[moi]=[]; } } return oui(); } }
  switch(k){
  case 'mera': c=et.mains[s.j][s.i]; v=coqTirerCarte(et); et.mains[s.j][s.i]=v; if(et.defausse.length) et.defausse.unshift(c); else et.pioche.unshift(c); sert(); dit(nom(moi)+' brûle une carte '+coqDe(et,s.j)+', qui en pioche une autre.'); coqSoin(et,s.j,'piocher'); break;
  case 'hie': et.bloques[a.cible]=true; sert(); dit(nom(a.cible)+' est gelé, il passera son prochain tour.'); break;
  case 'goro': sert(); dit(nom(moi)+' foudroie la table.'); coqActifs(et).forEach(function(id){ if(id===moi||coqIntouchable(et,id)||coqParade(et,id,moi)) return; coqPenalite(et,id,1); coqSoin(et,id,'piocher'); }); break;
  case 'yami': v=et.defausse.pop(); delete v.f; c=m[a.mien]; m[a.mien]=v; coqVoir(et,moi,v); sert(); dit(nom(moi)+' aspire la défausse et pose '+coqNomCarte(c)+'.'); et.fenetre=null; coqPoser(et,c,moi,maintenant); coqJete(et,moi,c,false,null); return coqApresJet(et,moi,c,oui);
  case 'pika': et.vus[moi]=m.map(function(x,n){ if(x) coqVoir(et,moi,x); return x?{j:moi,i:n,c:x}:null; }).filter(Boolean); sert(); dit(nom(moi)+' regarde toutes ses cartes pendant 3 secondes.'); break;
  case 'mane': sert(); dit(nom(moi)+' copie la dernière figure.'); et.pouvoir={type:et.derFig,par:moi,carte:null,colle:true,etapeAvant:et.etape,n:maintenant}; break;
  case 'kage': if(['valetnoir','valetrouge','damenoire','damerouge','roinoir'].indexOf(a.valeur)<0) return non('Choisis une figure.'); sert(); dit(nom(moi)+' prend le pouvoir d’une figure sans la jouer.'); et.pouvoir={type:a.valeur,par:moi,carte:null,colle:true,etapeAvant:et.etape,n:maintenant}; break;
  case 'jiki': l=pleines(a.cible).filter(function(n){ return !coqFigee(et,et.mains[a.cible][n]); }); if(!l.length) return non('Il n’a pas de carte à prendre.'); i=l[coqHasard(l.length)]; c=et.mains[a.cible][i]; et.mains[a.cible][i]=m[a.mien]; m[a.mien]=c; sert(); et.echange={a:{j:moi,i:a.mien},b:{j:a.cible,i:i},h:maintenant,u:[c.u,et.mains[a.cible][i].u],reste:2,par:moi}; coqSoin(et,a.cible,'echange'); dit(nom(moi)+' attire une carte '+coqDe(et,a.cible)+' et lui en donne une.'); break;
  case 'suke': (fx.suke=fx.suke||{})[moi]=true; sert(); dit(nom(moi)+' devient invisible jusqu’à son prochain tour.'); break;
  case 'ope': var s1=a.slot1, s2=a.slot2; if(!s1||!s2||!et.mains[s1.j]||!et.mains[s2.j]||!et.mains[s1.j][s1.i]||!et.mains[s2.j][s2.i]||(s1.j===s2.j&&s1.i===s2.i)) return non('Touche deux cartes.');
    for(i=0;i<2;i++){ s=i?s2:s1; if(s.j!==moi&&coqIntouchable(et,s.j)) return non(coqPourquoi(et,s.j)); if(coqFigee(et,et.mains[s.j][s.i])) return non(coqDitFigee(et,et.mains[s.j][s.i])); }
    sert(); if([s1.j,s2.j].some(function(id,n,t){ return id!==moi&&t.indexOf(id)===n&&coqParade(et,id,moi); })) break;
    c=et.mains[s1.j][s1.i]; et.mains[s1.j][s1.i]=et.mains[s2.j][s2.i]; et.mains[s2.j][s2.i]=c; et.echange={a:s1,b:s2,h:maintenant,u:[et.mains[s1.j][s1.i].u,c.u],reste:2,par:moi}; et.vus[moi]=[s1,s2].map(function(q){ var x=et.mains[q.j][q.i]; coqVoir(et,moi,x); return {j:q.j,i:q.i,c:x}; }); [s1.j,s2.j].forEach(function(id){ if(id!==moi) coqSoin(et,id,'echange'); }); dit(nom(moi)+' opère : deux cartes changent de place sous ses yeux.'); break;
  case 'gura': l=coqActifs(et).filter(function(id){ return pleines(id).length&&!(et.coq&&et.coq.par===id); }); if(l.length<2) return non('Il faut deux joueurs avec des cartes.'); v=l.map(function(id){ var p=pleines(id).filter(function(n){ return !coqFigee(et,et.mains[id][n]); }); i=p.length?p[coqHasard(p.length)]:-1; return {id:id,i:i,c:i<0?null:et.mains[id][i]}; }).filter(function(x){ return x.c; }); if(v.length<2) return non('Les cartes sont pétrifiées.');
    v.forEach(function(x,n){ var y=v[(n+1)%v.length]; et.mains[y.id][y.i]=x.c; }); sert(); et.echange={valse:true,u:v.map(function(x){ return x.c.u; }),reste:2,par:moi}; dit(nom(moi)+' fait trembler la table : chacun passe une carte au hasard à son voisin.'); break;
  case 'kenbun': c=et.pioche[et.pioche.length-1]; et.vus[moi]=[{j:'pioche',i:0,c:c}]; fx.kenbun={id:moi,u:c.u}; sert(); dit(nom(moi)+' regarde la carte du dessus de la pioche.'); break;
  case 'toki': if(!coqRemonter(et,moi)) return non('Les cartes ont trop bougé pour revenir en arrière.'); sert(); dit(nom(moi)+' annule le dernier pouvoir joué contre lui.'); break;
  case 'hebi': c=et.mains[s.j][s.i]; (fx.venin=fx.venin||{})[c.u]=true; sert(); dit('une carte '+coqDe(et,s.j)+' vaudra 10 points de plus.'); break;
  case 'ame': arme('ame'); sert(); dit('le prochain collage raté '+coqDe(et,moi)+' ne coûtera rien.'); break;
  case 'fusen': arme('fusen'); sert(); dit('le prochain coq raté d’un adversaire '+coqDe(et,moi)+' coûtera double.'); break;
  case 'bari': arme('bari'); sert(); dit(nom(moi)+' lève son bouclier.'); break;
  case 'hane': arme('hane'); sert(); dit('le prochain pouvoir lancé contre '+nom(moi)+' repartira.'); break;
  case 'moku': v=et.mains[a.cible]; l=v.filter(Boolean); coqNumeros(coqMelanger(l)); v.forEach(function(x,n){ if(x) v[n]=l.pop(); }); if(et.sait) et.sait[a.cible]=[]; sert(); dit('les cartes '+coqDe(et,a.cible)+' sont mélangées.'); break;
  case 'memo': l=pleines(a.cible).filter(function(n){ return coqConnait(et,a.cible,et.mains[a.cible][n]); }); if(!l.length) return non(nom(a.cible)+' ne connaît aucune de ses cartes.'); i=l[coqHasard(l.length)]; c=et.mains[a.cible][i]; et.vus[moi]=[{j:a.cible,i:i,c:c}]; coqVoir(et,moi,c); sert(); dit(nom(moi)+' vole un souvenir à '+nom(a.cible)+'.'); break;
  case 'ishi': s=a.slot; if(!s||!et.mains[s.j]||!et.mains[s.j][s.i]) return non('Touche une carte.'); if(s.j!==moi&&coqIntouchable(et,s.j)) return non(coqPourquoi(et,s.j)); (fx.fige=fx.fige||{})[et.mains[s.j][s.i].u]=true; sert(); dit('une carte '+coqDe(et,s.j)+' est pétrifiée : ni échange, ni collage.'); break;
  case 'tori': sert(); et.coq={par:moi,restants:coqActifs(et).filter(function(x){ return x!==moi; }),joue:true,vol:true}; coqSoin(et,moi,'coq'); coqLog(et,'\u{1F413} '+nom(moi)+' coque en plein vol ! Chacun joue une dernière fois.','coq'); break;
  case 'ryu': (fx.ryu=fx.ryu||{})[moi]=true; sert(); dit(nom(moi)+' enlèvera 10 points à la fin de la manche.'); break;
  case 'mitsu': c=m[a.mien]; m[a.mien]=null; et.mains[a.cible].push(c); while(m.length&&m[m.length-1]===null) m.pop(); sert(); dit(nom(moi)+' donne une carte à '+nom(a.cible)+'.'); break;
  case 'nami': if(a.mien2===a.mien||!m[a.mien2]) return non('Choisis deux cartes.'); sert(); var x1=m[a.mien], x2=m[a.mien2]; m[a.mien]=et.tenue; et.tenue=null; m[a.mien2]=null; while(m.length&&m[m.length-1]===null) m.pop(); dit(nom(moi)+' jette deux cartes d’un coup : '+coqNomCarte(x1)+' et '+coqNomCarte(x2)+'.');
    et.file=et.file||[]; [x1,x2].forEach(function(x){ var av=coqDessus(et); coqPoser(et,x,moi,maintenant); coqJete(et,moi,x,false,av); var pv=coqPouvoirDe(et,x,moi); if(pv) et.file.push({type:pv,par:moi,carte:x,colle:true,etapeAvant:null}); }); et.apres='tour'; if(et.file.length){ et.pouvoir=et.file.shift(); et.etape='pouvoir'; } else { et.apres=null; coqFinTour(et); } break;
  case 'doku': (fx.doku=fx.doku||{})[a.cible]=true; sert(); dit(nom(a.cible)+' ne peut plus coller jusqu’à la fin de la manche.'); break;
  case 'kaze': var fo=et.folk, vx=fo.manche[0], reste=fo.actifs.filter(function(z){ return z!==vx; }), nv=coqMelanger(COQ_FOLK_MANCHE.filter(function(z){ return z!==vx&&['traitre','temoin','oeil','vendetta','sultan','aveugle1','melange','chouchou','puni','mainsac','coffre','tortue','mulet','chaises'].indexOf(z)<0&&coqUtile(z,coqActifs(et).length,et.regles.voix,et.manche)&&!coqBrouille(reste,z); }))[0]; if(!nv) return non('Aucun autre pouvoir possible.');
    sert(); fo.manche[0]=nv; fo.actifs=reste.concat(nv); delete fo.qui[vx]; ['russe','harissa','duel','feu','baraka','miroir','pacte','double','traitre','temoin','oeil','vendetta','carteor','bombe','jumeaux','garde'].forEach(function(z){ if(z===vx||(z==='double'&&vx==='toutourien')) delete fo[z]; }); coqDesigner(et,nv,coqActifs(et)); et.vent={k:nv,avant:vx,n:maintenant}; dit('la machine change le pouvoir de la manche.'); break;
  case 'haki': l=[]; coqActifs(et).forEach(function(id){ if(id===moi||(et.coq&&et.coq.par===id)) return; var p=pleines(id); if(p.length){ i=p[coqHasard(p.length)]; coqVoir(et,moi,et.mains[id][i]); l.push({j:id,i:i,c:et.mains[id][i]}); } }); if(!l.length) return non('Personne n’a de carte à montrer.'); et.vus[moi]=l; sert(); dit('chacun montre une carte à '+nom(moi)+'.'); break;
  case 'futa': fx.rejoue=moi; sert(); dit(nom(moi)+' jouera deux tours de suite.'); break;
  case 'sube': (fx.glisse=fx.glisse||{})[a.cible]=true; sert(); dit('au prochain tour, '+nom(a.cible)+' devra jeter sa pioche.'); break;
  case 'toge': (fx.toge=fx.toge||{})[moi]=true; sert(); dit(nom(moi)+' se couvre d’épines jusqu’à la fin de la manche.'); break;
  case 'yoru': fx.yoru=moi; sert(); dit('personne ne peut coquer avant le prochain tour '+coqDe(et,moi)+'.'); break;
  case 'kawa': fx.kawa={id:moi,cible:a.cible}; sert(); dit('à la fin de la manche, '+nom(moi)+' échangera son score avec '+nom(a.cible)+'.'); break;
  /* les fruits du 28 décembre */
  case 'mira': v=et.mains[a.cible]; if(!v.some(Boolean)) return non('Il n’a plus de carte.'); et.mains[a.cible]=m; et.mains[moi]=v; sert(); et.echange={valse:true,h:maintenant,u:m.concat(v).filter(Boolean).map(function(x){ return x.u; }),reste:2,par:moi}; et.dc=null; coqSoin(et,a.cible,'echange'); coqGagneVue(et,moi,Math.min(2,v.filter(Boolean).length)); dit(nom(moi)+' échange toute sa main avec '+nom(a.cible)+(et.coq&&et.coq.par===a.cible?', même après son coq':'')+'. Il peut regarder deux de ses nouvelles cartes.'); break;
  case 'duri': v=et.mains[a.cible]; l=v.filter(function(x){ return x&&!coqAuCoffre(et,x); }); if(!l.length) return non('Il n’a pas de carte à jeter.'); v.forEach(function(x,n){ if(!x||coqAuCoffre(et,x)) return; v[n]=null; if(et.defausse.length) et.defausse.unshift(x); else et.pioche.unshift(x); }); v.forEach(function(x,n){ if(!x&&l.length){ l.pop(); v[n]=coqTirerCarte(et); } }); while(v.length&&!v[v.length-1]) v.pop(); et.dc=null; sert(); coqSoin(et,a.cible,'piocher'); dit(nom(a.cible)+' jette toute sa main et en repioche une autre, sans la voir.'); break;
  case 'kumq': (fx.kumq=fx.kumq||{})[moi]=true; sert(); dit('la plus grosse carte '+coqDe(et,moi)+' vaudra 0.'); break;
  case 'nois': c=m[a.mien]; m[a.mien]=null; while(m.length&&m[m.length-1]===null) m.pop(); et.pioche.unshift(c); sert(); dit(nom(moi)+' cache une de ses cartes sous la pioche.'); break;
  case 'anan': (fx.anan=fx.anan||{})[moi]=true; sert(); dit('les rois '+coqDe(et,moi)+' valent 0 jusqu’à la fin de la manche.'); break;
  case 'frai': fx.frai=[a.cible,a.cible2]; sert(); dit(nom(a.cible)+' et '+nom(a.cible2)+' sont liés : ils prendront tous les deux le plus gros score des deux.'); break;
  case 'papa': (fx.papa=fx.papa||{})[moi]=a.cible; sert(); dit('à la fin de la manche, '+nom(moi)+' donnera 5 de ses points à '+nom(a.cible)+'.'); break;
  case 'lime': fx.lime=moi; sert(); dit('plus aucune figure n’a de pouvoir avant le prochain tour '+coqDe(et,moi)+'.'); break;
  case 'cara': fx.cara=moi; sert(); dit('personne ne colle avant le prochain tour '+coqDe(et,moi)+'.'); break;
  case 'phys': et.vus[moi]=[a.slot1,a.slot2].map(function(q){ var x=et.mains[q.j][q.i]; coqVoir(et,moi,x); return {j:q.j,i:q.i,c:x}; }); sert(); dit(nom(moi)+' éclaire deux cartes '+coqDe(et,a.cible)+'.'); break;
  case 'yuzu': l=[]; for(i=0;i<3;i++){ c=coqTirerCarte(et); if(c){ l.push(c); coqVoir(et,moi,c); } } if(!l.length) return non('Il n’y a plus de carte à piocher.'); if(et.fenetre&&et.fenetre.ferme==null) et.fenetre.ferme=maintenant; et.offre={par:moi,l:l}; et.etape='choisir'; sert(); dit(nom(moi)+' pioche trois cartes et en garde une.'); break;
  case 'poir': (fx.poir=fx.poir||{})[a.cible]=1; sert(); dit('au prochain tour, '+nom(a.cible)+' jouera sans voir sa pioche.'); break;
  case 'jacq': i=coqDonnerCarte(et,a.cible,2); coqSoin(et,a.cible,'piocher'); sert(); dit(nom(a.cible)+' pioche '+i+' carte'+(i>1?'s':'')+' de plus.'); break;
  case 'quet': arme('quet'); sert(); dit('le prochain coq raté '+coqDe(et,moi)+' ne coûtera aucune carte.'); break;
  case 'ramb': sert(); dit(nom(moi)+' ébouriffe la table : tous les autres mélangent leurs cartes.'); coqActifs(et).forEach(function(id){ if(id===moi||coqIntouchable(et,id)||coqParade(et,id,moi)) return; var y=et.mains[id], q=y.filter(function(x){ return x&&!coqFigee(et,x); }), vb=q.map(function(x){ return et.visibles&&et.visibles.indexOf(x.u)>=0?x:null; }), mo=q.filter(function(x){ return et.montree&&et.montree.u===x.u; })[0]; coqNumeros(coqMelanger(q)); vb.forEach(function(x){ if(x) et.visibles.push(x.u); }); if(mo) et.montree.u=mo.u; y.forEach(function(x,n){ if(x&&!coqFigee(et,x)) y[n]=q.pop(); }); if(et.sait) et.sait[id]=[]; }); break;
  case 'coro': ar[a.cible]=ar[a.cible]||{}; ar[a.cible].dodo=1; sert(); dit('à la prochaine manche, '+nom(a.cible)+' ne regardera aucune de ses cartes.'); break;
  case 'acer': arme('acer'); sert(); dit(nom(moi)+' commencera la prochaine manche avec 3 cartes.'); break;
  default: return non('');
  }
  return oui();
}
function coqFruitNom(k){ return {mera:'\u{1F525} Piment ardent',hie:'\u{1F9CA} Mangue givrée',goro:'⚡ Grenade éclair',yami:'\u{1F311} Mûre noire',pika:'\u{1F4A1} Citron flash',mane:'\u{1FA9E} Kiwi miroir',jiki:'\u{1F9F2} Prune aimant',suke:'\u{1FAE5} Litchi fantôme',ope:'\u{1F504} Melon chirurgien',gura:'\u{1F300} Coco séisme',kenbun:'\u{1F441}\uFE0F Datte voyante',toki:'\u{1F570}\uFE0F Cerise sablier',hebi:'\u{1F40D} Figue vipère',ame:'\u{1F36C} Raisin bonbon',fusen:'\u{1F388} Pastèque ballon',moku:'\u{1F4A8} Olive fumée',memo:'\u{1F9E0} Abricot mémoire',ishi:'\u{1FAA8} Amande de pierre',tori:'\u{1F985} Pêche du coq',ryu:'\u{1F409} Pitaya dragon',mitsu:'\u{1F36F} Coing miel',nami:'\u{1F30A} Orange tsunami',kage:'\u{1F3AD} Myrtille ombre',doku:'\u{1F9EA} Kaki poison',kaze:'\u{1F343} Clémentine mistral',bari:'\u{1F6E1}\uFE0F Châtaigne bouclier',yomi:'\u{1F480} Pomme phénix',haki:'\u{1F451} Figue sultane',futa:'⏩ Nectarine double',sube:'\u{1F34C} Banane glissante',hane:'\u{1FA83} Pamplemousse boomerang',toge:'\u{1F335} Figue de Barbarie',yoru:'\u{1F319} Cassis couvre-feu',kawa:'\u{1F503} Mangoustan troqueur',
  mira:'\u{1F9F3} Mirabelle voyageuse',duri:'\u{1F922} Durian puant',kumq:'\u{1F90F} Kumquat minuscule',nois:'\u{1F43F}\uFE0F Noisette cachette',anan:'\u{1F34D} Ananas couronné',frai:'\u{1F498} Fraise Cupidon',papa:'\u{1F9E1} Papaye voleuse',lime:'\u{1F9EB} Citron vert acide',cara:'\u{1F31F} Carambole étoilée',phys:'\u{1F3EE} Physalis lanterne',yuzu:'\u{1F9E7} Yuzu chanceux',poir:'\u{1F350} Poire aveugle',jacq:'\u{1F418} Jacquier géant',quet:'\u2602\uFE0F Quetsche assurance',ramb:'\u{1F9B1} Ramboutan ébouriffé',coro:'\u{1F4A4} Corossol somnifère',acer:'\u{1F4AA} Acérola vitaminée'}[k]||'Fruit'; }
/* le dernier pouvoir joué contre quelqu'un, avec de quoi revenir en arrière (cerise sablier) */
function coqNoterPv(et,o){ et.dernierPv=o; }
function coqRemonter(et,moi){
  var d=et.dernierPv, o; if(!d) return false;
  if(d.t==='etoile'){ if(!et.bloques[moi]) return false; delete et.bloques[moi]; }
  else if(d.t==='roi'){ var m=et.mains[moi]; o=m.filter(function(c){ return c&&d.u.indexOf(c.u)>=0; }); if(!o.length) return false; o.forEach(function(c){ m[m.indexOf(c)]=null; et.pioche.unshift(c); }); while(m.length&&m[m.length-1]===null) m.pop(); }
  else if(d.t==='valet'){ var A=et.mains[d.a.j], B=et.mains[d.b.j]; if(!A||!B||!A[d.a.i]||!B[d.b.i]||A[d.a.i].u!==d.a.u||B[d.b.i].u!==d.b.u) return false; o=A[d.a.i]; A[d.a.i]=B[d.b.i]; B[d.b.i]=o; }
  else return false;
  et.dernierPv=null; return true;
}
/* une carte vient de tomber de ma main : son pouvoir part, ou le tour se termine */
function coqApresJet(et,moi,c,oui){
  if(c.r==='E'&&coqInconnue(et,moi,c)){ coqEtoileSurprise(et,moi,c); return oui(); }
  var pv=coqPouvoirDe(et,c,moi); if(pv){ et.pouvoir={type:pv,par:moi,carte:c}; et.etape='pouvoir'; return oui(); }
  coqFinTour(et); return oui();
}

/* ---------------- CE QUE CHACUN A LE DROIT DE VOIR ----------------
   Le serveur garde l'état complet et n'envoie que cette vue. Une carte cachée n'a plus
   que son numéro (u), tiré au hasard à chaque manche. moi=null : quelqu'un qui n'est pas à la table. */
function coqUn(k,v){ var o={}; o[k]=v; return o; }
function coqVue(et0,moi){
  if(et0&&!et0.vx) et0.vx=''; var av=moi?coqAvance(et0,moi):'', et=coqClone(et0), f=et.folk, rg=et.phase==='depart'&&moi&&!et.prets[moi]&&et.regarde&&et.regarde[moi]||[];
  function dos(c){ return c?{u:c.u}:c; } et.avance=av; delete et.attente;
  /* le pêcheur fouille toute la défausse, à son tour seulement */
  if(moi&&coqQui(et,'vieuxport')===moi&&!f.fait.vieuxport&&coqAMoi(et,moi)) et.peche=et.defausse.slice();
  et.pioche={length:et.pioche.length}; et.defausse=et.defausse.slice(-12); delete et.sait; delete et.cptTirs; delete et.fruitsPaquet; et.dernierPv=et.dernierPv?{contre:et.dernierPv.contre}:null; delete et.montre;
  if(et.dc) et.dc={par:et.dc.par,u:et.dc.c.u,h:et.dc.h,pv:et.dc.pv};
  if(et.remise&&et.remise.par!==moi) delete et.remise;   /* la carte que le gourmand a remise dans la pioche : lui seul l'a vue */
  if(et.fruits) Object.keys(et.fruits).forEach(function(id){ var x=et.fruits[id]; if(id!==moi&&!(x&&x.vu)) delete et.fruits[id]; });
  Object.keys(et.mains).forEach(function(id){ et.mains[id]=et.mains[id].map(function(c,i){ return (id===moi&&rg.indexOf(i)>=0)||(c&&et.montree&&et.montree.u===c.u)||(c&&et.visibles&&et.visibles.indexOf(c.u)>=0)?c:dos(c); }); });   /* la main dans le sac : cette carte-là, tout le monde la voit */
  if(et.tenue&&(et.tour!==moi||!moi||et.noir)) et.tenue=dos(et.tenue);   /* pioche aveugle : même celui qui la tient ne la voit pas */
  if(et.offre&&et.offre.par!==moi) et.offre={par:et.offre.par,l:et.offre.l.map(dos)};
  delete et.montres; delete et.coffre; if(!moi||!coqJ(et,moi)) delete et.vx;
  var vus=moi&&et.vus&&et.vus[moi]; et.vus={}; if(vus) et.vus[moi]=vus; et.regarde={}; if(rg.length) et.regarde[moi]=rg;
  et.choix=et.choix.map(function(c){ return c.type==='traitre'&&c.par!==moi?{type:'secret',par:null,fait:c.fait}:c; });
  if(et.donne) et.donne=moi&&et.donne[moi]!=null?coqUn(moi,et.donne[moi]):null;   /* la valse : chacun sait seulement ce qu'il donne */
  if(f){ if(f.qui&&f.qui.chantage&&f.qui.chantage!==moi&&!(f.fait&&f.fait.chantage)) f.qui.chantage=null; if(f.roles){ var ro=moi&&f.roles[moi]; f.roles={}; if(ro) f.roles[moi]={k:ro.k,rem:ro.rem,ok:ro.ok}; }
    if(f.traitre&&f.traitre.id!==moi) delete f.traitre; if(f.baraka&&f.baraka.id!==moi&&!f.baraka.utilise) delete f.baraka; if(f.miroir&&f.miroir!==moi) delete f.miroir; }
  return et;
}
/* le barème de l'XP (repris de xp.js) */
var XP={deuxieme:70,troisieme:40,autre:20,coqOk:50,coqKo:-25,manche:20,moy10:40,moy15:20,moy25:-20,
  remontada:60,fil:40,propre:30,mini:10,badge:{bronze:100,argent:200,or:400},journee:100,tournoi:300};
function xpVictoire(n){ return n<=2?70:n===3?100:130+(n-4)*20; }
function xpPlace(n,rg){ return rg===1?xpVictoire(n):rg===2?(n<=2?XP.troisieme:XP.deuxieme):rg===3?XP.troisieme:XP.autre; }
function xpExploits(p,id,lim){
  lim=Number(lim)||100; var cum={}, hors={}, r=false, n=(p.manches||[]).length;
  if(!n) return '';
  p.joueurs.forEach(function(j){ cum[j]=(p.bonus&&p.bonus[j]!==undefined)?Number(p.bonus[j])||0:0; });
  p.manches.forEach(function(m,k){
    p.joueurs.forEach(function(j){ var v=(m.scores||{})[j]; if(v!==undefined&&v!==null&&!hors[j]) cum[j]+=Number(v)||0; });
    p.joueurs.forEach(function(j){ if(j!==id&&cum[j]>=lim) hors[j]=1; });
    var viv=p.joueurs.filter(function(j){ return !hors[j]; });
    if(k>=1&&k<n-1&&viv.length>=3&&viv.every(function(j){ return j===id||cum[j]<cum[id]; })) r=true;
  });
  return (r?'r':'')+(cum[id]>lim*.85?'f':'');
}
function xpPluriel(n){ return n>1?'s':''; }
function xpLignes(f){
  var l=[], som=0, n=f[2], rg=f[3], cr=f[4], cx=f[5], mg=f[6], nb=f[7], x=String(f[9]||'');
  var met=function(t,v,k){ if(v){ l.push({t:t,v:v,k:k}); som+=v; } };
  met(rg===1?'Victoire à '+n+' joueurs':rg===2?'Deuxième place':rg===3?'Troisième place':rg+'e place',xpPlace(n,rg),'place');
  if(cr) met(cr+' coq'+xpPluriel(cr)+' réussi'+xpPluriel(cr),cr*XP.coqOk,'coq');
  if(cx) met(cx+' coq'+xpPluriel(cx)+' raté'+xpPluriel(cx),cx*XP.coqKo,'rate');
  if(mg) met(mg+' manche'+xpPluriel(mg)+' gagnée'+xpPluriel(mg),mg*XP.manche,'manche');
  if(nb){ var m=f[8]/nb; if(m<10) met('Moins de 10 points par manche',XP.moy10,'moyenne'); else if(m<15) met('Moins de 15 points par manche',XP.moy15,'moyenne'); else if(m>25) met('Plus de 25 points par manche',XP.moy25,'moyenne'); }
  if(x.indexOf('r')>=0) met('Gagné après avoir été dernier',XP.remontada,'exploit');
  if(x.indexOf('f')>=0) met('Gagné sur le fil, à plus de 85 points',XP.fil,'exploit');
  if(cr>=2&&!cx) met('Aucun coq raté',XP.propre,'exploit');
  if(som<XP.mini) met('Minimum garanti',XP.mini-som,'mini');
  return l;
}
function xpSomme(l){ return l.reduce(function(s,x){ return s+x.v; },0); }
/* ============================================================
   LE SERVEUR DU JEU EN LIGNE
   Il garde l'état complet de chaque table et fait respecter les règles
   (coqmoteur.js). Un téléphone envoie ce qu'il veut faire ; il reçoit seulement
   ce que son joueur a le droit de voir (coqVue). Chaque appareil a une clé
   secrète : on ne peut pas jouer, ni regarder, à la place d'un autre.
   Un joueur peut avoir un compte (comptes.js) : le téléphone montre son jeton en
   s'asseyant, le serveur dit qui c'est. À la fin, la partie va dans ses stats.
   S : ce qui dépend de l'endroit où il tourne (base, horloge, messages, comptes).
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
  var emp=await S.empreinte(moi+':'+cle), c=null, entre=q.a==='creer'||(q.a==='jouer'&&q.action&&q.action.type==='rejoindre');
  if(entre){
    if(q.jeton&&S.compte) c=await S.compte(String(q.jeton)); if(q.jeton&&!c||/^c_/.test(moi)!==!!c||c&&c.siege!==moi) return {err:'Reconnecte-toi à ton compte.',sorti:true};
    if(!c&&S.pris&&await S.pris(q.a==='creer'?q.nom:q.action.nom)) return {err:'Ce prénom est celui d’un compte. Connecte-toi, ou choisis un autre prénom.',pris:true};
    if(q.action){ delete q.action.compte; if(c){ q.action.nom=c.nom; q.action.compte=c; } }
  }
  if(q.a==='creer'){
    var nom=(c?c.nom:String(q.nom||'')).trim().slice(0,16)||'Joueur';
    for(var k=0;k<8;k++){
      code=coqCodeTable(); var et=coqNouvelEtat(code,moi,nom); var rg=q.regles&&typeof q.regles==='object'?q.regles:{}; if(q.temps!=null) rg.temps=q.temps; et=agirCoq(et,moi,{type:'regles',regles:rg},S.maintenant()).etat||et; cles={}; cles[moi]=emp; if(c) et=agirCoq(et,moi,{type:'rejoindre',nom:nom,compte:c},S.maintenant()).etat||et;
      if(await S.creer(code,et,cles)) return {code:code,etat:coqVue(et,moi),version:1,maintenant:S.maintenant()};
    }
    return {err:'Impossible de créer la table, réessaie.'};
  }
  if(code.length!==4) return {err:'Le code fait 4 lettres.'};
  for(var essai=0;essai<8;essai++){
    l=await S.lire(code); if(!l) return {absent:true}; cles=l.cles||{}; var place=Object.prototype.hasOwnProperty.call(cles,moi)?cles[moi]:null, bon=place===emp;
    if(q.a==='voir') return q.v===l.version&&bon?{meme:true,maintenant:S.maintenant()}:{etat:coqVue(l.etat,bon?moi:null),version:l.version,maintenant:S.maintenant(),membre:bon};
    if(q.a!=='jouer'||!q.action||typeof q.action!=='object') return {err:'Demande illisible.'};
    if(q.action.type==='rejoindre'?(place&&!bon&&!c):!bon) return {err:'Cette place est prise par un autre appareil.'};
    t=S.maintenant(); r=agirCoq(l.etat,moi,q.action,t);
    if(!r.ok) return {err:r.err||'',refus:true,etat:coqVue(l.etat,bon?moi:null),version:l.version,maintenant:t};
    if(q.action.type==='rejoindre') cles[moi]=emp;
    /* celui qui s'en va, ou qu'on enlève, est prévenu une dernière fois ; sa clé n'ouvre plus la table */
    var avant=Object.assign({},cles); if(q.action.type==='quitterSalon'||q.action.type==='partir') delete cles[moi]; if(q.action.type==='retirer') delete cles[String(q.action.cible)];
    v=await S.ecrire(code,l.version,r.etat,cles);
    if(v){ if(r.etat.phase==='finpartie'&&l.etat.phase!=='finpartie'&&S.resultats){ try{ var res=coqResultats(r.etat); if(res.length) await S.resultats(res); }catch(e){ if(typeof console!=='undefined') console.error('stats '+e.message); } }
      await S.prevenir(coqMessages(code,v,r.etat,avant,t)); return {etat:coqVue(r.etat,cles[moi]?moi:null),version:v,maintenant:t}; }
  }
  return {err:'Le réseau est occupé, réessaie.'};
}
/* une partie finie, vue par les stats : une ligne pour chaque joueur qui a un compte. L'XP suit le même barème que dans l'app (xp.js) */
function coqResultats(et){
  var h=et.historique||[], n=et.joueurs.length, mode={championnat:'c',folklore:'f'}[et.regles.mode]||'l'; if(et.phase!=='finpartie'||!et.pid||!h.length||n<2) return [];
  var cl=(et.classement||[]).map(function(x){ return x.id; }), p={joueurs:et.joueurs.map(function(j){ return j.id; }),manches:h,bonus:{}}; if(et.bonus) p.bonus[et.bonus.id]=et.bonus.v;
  return et.joueurs.filter(function(j){ return j.cid; }).map(function(j){
    var ok=0, ko=0, mg=0, nb=0, pts=0, mini=null, maxi=null, k=et.cpt&&et.cpt[j.id]||[0,0], rg=cl.indexOf(j.id)+1||n;
    h.forEach(function(m){ var v=(m.scores||{})[j.id], t=(m.totaux||{})[j.id]; if(v==null) return; v=Number(v)||0; nb++; pts+=v; if(v<=0) mg++; if(m.coq===j.id){ if(m.coqOk) ok++; else ko++; } if(t!=null){ mini=mini===null?t:Math.min(mini,t); maxi=maxi===null?t:Math.max(maxi,t); } });
    var x=et.gagnant===j.id?xpExploits(p,j.id,et.regles.limite):'', f=[mode,0,n,rg,ok,ko,mg,nb,pts,x];
    return {partie:et.pid,compte:j.cid,mode:mode,fin:new Date((et.suite&&et.suite.fin)||et.maj||Date.now()).toISOString(),nj:n,place:rg,coq_ok:ok,coq_ko:ko,manches_g:mg,manches:nb,points:pts,exploits:x,colles:k[0],rates:k[1],mini:mini,maxi:maxi,xp:xpSomme(xpLignes(f))};
  });
}
export {servirCoq};
