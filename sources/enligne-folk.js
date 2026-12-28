/* ============================================================
   LE FOLKLORE EN LIGNE, À L'ÉCRAN
   Le salon (roue, fruits, rôles, voix), les choix du début de manche, les
   boutons de ce que je peux faire, les cartes à montrer, les votes.
   Les règles sont dans coqmoteur.js : ici on ne fait que demander.
   ============================================================ */
var EF_ROUE_MS=2600;
function efFolk(et){ return !!(et&&et.regles&&et.regles.mode==='folklore'&&et.folk); }
function efJeu(et){ return efFolk(et)&&et.phase==='jeu'; }

/* ---------- le salon ---------- */
function efTog(cle,on,hote,nom,txt){ return '<div class="ef-ligne"><div><b>'+nom+'</b><small>'+txt+'</small></div><button class="lb-tog'+(on?' on':'')+'" role="switch" aria-checked="'+!!on+'" aria-label="'+nom+'" '+(hote?'data-ef-tog="'+cle+'"':'disabled')+'><i></i></button></div>'; }
function efNombre(cle,v,max,hote,nom,txt){ return '<div class="ef-ligne"><div><b>'+nom+'</b><small>'+txt+'</small></div>'+nbBoutons(cle,v,0,max,hote)+'</div>'; }
/* le temps passé depuis le dernier tour de roue : l'animation continue même si la page se redessine */
function efAge(et){ if(EL.tirageVu===undefined) EL.tirageVu=et.tirage||0; if((et.tirage||0)!==EL.tirageVu){ EL.tirageVu=et.tirage; EL.roueT=Date.now(); try{ jouerSon('roueTick'); }catch(e){} for(var i=1;i<9;i++) setTimeout(function(){ if(EL.ouvert) try{ jouerSon('roueTick'); }catch(e){} },i*i*32); setTimeout(function(){ if(EL.ouvert) try{ jouerSon('badge'); }catch(e){} },EF_ROUE_MS); } return EL.roueT?Date.now()-EL.roueT:1e6; }
function efSalonHTML(et,hote){
  var R=et.regles, age=efAge(et), l=R.partie.concat(R.manche), n=et.joueurs.length, tourne=age<EF_ROUE_MS+400, k=0;
  function liste(q,titre){ return !R[q].length?'':'<div class="el-lab ef-t">'+titre+'</div>'+R[q].map(function(c){ var r=elRegle(c), d=EF_ROUE_MS+(k++)*260-age; return '<div class="el-pv ef-pv" style="'+(tourne?'animation-delay:'+Math.round(d)+'ms':'animation:none')+'"><span class="el-pv-e">'+r.emo+'</span><div><b>'+esc(r.nom)+'</b><p>'+esc(efTexte(c))+'</p></div>'+(hote&&!tourne?'<button class="el-pv-x" data-el-retirer="'+q+':'+c+'" aria-label="Retirer '+esc(r.nom)+'">\u2715</button>':'')+'</div>'; }).join(''); }
  var em=(l.length?l:['feu','noces','harissa','vendetta','roi2','baraka','derby','sept']).concat(['pacte','quartier','loup','inverse','duel','oeil','mirage','paires']).slice(0,8);
  return '<div class="ef-salon">'
    +'<div class="ef-roue'+(tourne?' tourne':'')+'" style="--d:'+Math.round(-age)+'ms" aria-hidden="true"><div class="ef-disque">'+em.map(function(c,i){ return '<span style="--a:'+(i*45+22.5)+'deg">'+elRegle(c).emo+'</span>'; }).join('')+'</div><img src="'+rnFichier('cadre')+'" alt=""><img class="ef-ai" src="'+rnFichier('aiguille')+'" alt=""></div>'
    +(hote?'<button class="el-btn roue" data-el-roue'+(tourne?' disabled':'')+'>'+(l.length?'Relancer la roue':'Tourner la roue')+'</button>':l.length?'':'<p class="el-aide" style="text-align:center">'+esc(coqNom(et,et.hote))+' va tourner la roue.</p>')
    +liste('partie','Pour toute la partie')+liste('manche','À chaque manche')
    +'<div class="ef-regles">'+efNombre('nbPartie',R.nbPartie==null?2:R.nbPartie,4,hote,'Pouvoirs de partie','la roue')+efNombre('nbManche',R.nbManche==null?1:R.nbManche,3,hote,'Pouvoirs de manche','la machine, à chaque manche')
    +efTog('fruits',R.fruits,hote,'Fruits défendus','chacun choisit une carte sur quatre, deux cachent un fruit')
    +efNombre('roles',Math.min(R.roles||0,Math.max(0,n-1)),Math.min(5,Math.max(0,n-1)),hote,'Rôles secrets','un handicap caché, et son remède')
    +(et.solo?'':efTog('voix',R.voix,hote,'Pouvoirs à voix haute','silence, sultan, chanson… il faut s’entendre : lancez l’appel'))+'</div></div>';
}
/* le texte d'un pouvoir, dit pour le jeu en ligne quand il change */
var EF_TEXTES={
  russe:'Une carte maudite est tirée à chaque manche. Qui l’a en main à la fin prend 20 points.',
  coqdouble:'Coq réussi : tu enlèves 5 points. Coq raté : tu prends 10 points de plus.',
  zorna:'Chaque collage réussi se célèbre à voix haute. Oublié ? La table le signale : 2 points.',
  silence:'Interdit de parler pendant la manche. La table signale celui qui parle : 5 points.',
  tchatche:'Chaque collage s’annonce par une phrase. Sinon, la table le signale : 5 points.',
  ambianceur:'L’ambianceur commente la manche à voix haute. S’il se tait trop longtemps, la table le signale : 3 points.',
  sultan:'Le sultan écrit une loi pour la manche. Chaque infraction signalée coûte 3 points.',
  chanson:'Le chanteur doit chanter chaque fois qu’il colle. Sinon, la table le signale : une carte de pénalité.',
  muet:'Le muet n’a pas le droit de parler : son micro et ses messages sont coupés. Il peut coquer. S’il parle quand même, la table le signale : une carte de pénalité.',
  pickpocket:'Une fois dans la manche, à son tour, le pickpocket prend une carte au hasard chez un voisin et lui en donne une.',
  gourmand:'À chaque tour, le gourmand pioche deux cartes. Il garde la plus haute ; l’autre retourne dans la pioche, jamais au-dessus.',
  chantage:'Un maître chanteur, que personne ne connaît, oblige une fois un joueur à lui montrer une carte.',
  vieuxport:'À chaque manche, un pêcheur peut une fois, au lieu de piocher, reprendre la carte de son choix dans la défausse.',
  derby:'Dès la manche 2, les deux premiers au classement prennent double s’ils ne gagnent pas la manche.',
  cousin:'Une main de plus à table : le cousin du bled. On peut coller ses cartes, ou en échanger une contre une des siennes au lieu de piocher. Il ne marque pas.',
  avocat:'Une fois dans la manche, l’avocat annule le collage d’un autre, dans les sept secondes. La carte revient, sans pénalité.',
  mainsac:'Un joueur joue avec une de ses cartes retournée, visible de tous. Il choisit laquelle.',
  pigeon:'Les pénalités du pigeon comptent double, coq raté compris. S’il gagne quand même, il enlève 10 points.',
  dj:'Le DJ choisit la musique, mais il n’a pas le droit de coquer.',
  toutourien:'La machine tire « normal » ou « double ». Double : les points de la manche comptent deux fois.',
  loup:'Si le loup solitaire gagne la manche seul, il enlève 10 points.',
  marche:'Trois cartes sont retournées devant la pioche. À ton tour, touches-en une au lieu de piocher. Elle est remplacée tout de suite.',
  noire:'Ta pioche reste de dos : tu la poses contre une de tes cartes, ou tu la jettes, sans savoir. Si tu la gardes, tu la vois une fois posée.',
  rappel:'Au début du 3e tour de table, un bouton te laisse regarder une de tes cartes.',
  dedomm:'À chaque manche, un joueur est tiré au sort. Chaque fois qu’un valet, une dame, un roi noir ou une étoile le vise, un bouton le laisse regarder une de ses cartes.',
  chance:'Chacun a une carte porte-bonheur, la même toute la partie. Elle change à la partie suivante. Quand tu la poses sur la défausse, tu peux regarder une de tes cartes.',
  dette:'Un bouton te fait choisir : piocher tes cartes de pénalité, ou payer 3 points pour chacune.',
  bombe:'Un joueur a la bombe. Quand il colle, un bouton lui permet de la passer. Celui qui l’a à la fin prend 10 points.',
  coffre:'Un joueur met une de ses cartes au coffre : plus personne ne peut la regarder, l’échanger ni la coller, lui non plus. Elle compte à la fin.',
  detective:'Une fois dans la manche, à son tour, le détective demande à un joueur s’il a telle carte. Toute la table entend la réponse, et elle est vraie.',
  empoisonne:'Une fois dans la manche, à son tour, il donne une de ses cartes à qui il veut et en repioche une.',
  cameleon:'À la fin de la manche, le caméléon prend le score du joueur qui joue juste après lui.',
  menteur:'À chacun de ses tours, le menteur choisit qui lui demande « Tu jettes quoi ? » et annonce une carte, vraie ou fausse. Pris à mentir, il pioche une carte. Accusé à tort, c’est l’autre qui pioche.',
  rire:'Interdit de rire. La table signale celui qui rit : une carte de pénalité, trois au maximum par joueur.',
  juge:'Quand un joueur est signalé, la table ne vote pas : le juge tranche seul.',
  zig:'Le gros zig ne colle pas : s’il essaie, il pioche 2 cartes. Toutes ses pénalités en valent deux.',
  mire:'Tant qu’on peut la viser, les valets, dames noires, rois noirs et étoiles des autres doivent tomber sur la cible.'
};
function efTexte(c){ return EF_TEXTES[c]||elRegle(c).regle; }

/* ---------- les choix du début ---------- */
var EF_LOIS=['On parle avec l’accent marseillais','Interdit de dire « coq »','On tutoie le sultan ? Amende','On joue debout'];
function efChoixHTML(et,c){
  if(c.type==='fruit') return '<h2>Choisis une carte</h2><p>Deux des quatre cachent un fruit défendu. Personne ne verra ce que tu as.</p><div class="el-vue ef-quatre">'+[0,1,2,3].map(function(i){ return '<button class="ef-dos" data-ef-pioche="'+i+'" aria-label="Carte '+(i+1)+'">'+(SA.mini?saMini(null):elDos('xl'))+'</button>'; }).join('')+'</div>';
  if(c.type==='sultan') return '<div class="el-gros">'+elRegle('sultan').emo+'</div><h2>Tu es le sultan</h2><p>Écris ta loi pour la manche. Chaque infraction signalée coûte 3 points.</p><input class="el-champ ef-loi" data-ef-loi maxlength="80" placeholder="Ta loi" enterkeyhint="done"><div class="el-puces ef-lois">'+EF_LOIS.map(function(l){ return '<button class="el-puce" data-ef-loix="'+esc(l)+'">'+esc(l)+'</button>'; }).join('')+'</div><button class="el-btn prim" data-ef-loiok>C’est ma loi</button>';
  return '';
}
/* ce que j'ai pioché : le fruit reste secret tant que je ne m'en sers pas */
function efMonFruit(et){ return et&&et.fruits&&et.fruits[EL.moi]||null; }
function efFruitFiche(k,reste,bas){ var f=fruitDe(k), ph=n3FruitPhoto(k); return '<div class="ef-fruit">'+(ph?'<img src="'+ph+'" alt="" width="220" height="220">':'<div class="el-gros">'+f.emo+'</div>')+'<h2>'+esc(f.nom)+'</h2><p>'+esc(EF_FRUITS[k]||f.pouvoir)+'</p><p class="ef-reste">'+(k==='yomi'?'Il marche tout seul.':reste>0?'Encore '+reste+' fois dans la partie':'Il n’en reste rien')+'</p></div>'+(bas||''); }
var EF_FRUITS={
  mera:'Brûle une carte d’un adversaire : elle disparaît sous la défausse et il en pioche une autre, sans la voir.',
  goro:'Foudroie : tous tes adversaires piochent une carte de pénalité.',
  yami:'À ton tour, au lieu de piocher : prends la carte du dessus de la défausse contre une des tiennes.',
  pika:'Éclair : tu regardes toutes tes cartes pendant 3 secondes.',
  ame:'Collage gratuit : ton prochain collage raté ne coûte rien.',
  memo:'Vol de mémoire : tu vois une carte que ton adversaire connaît.',
  nami:'Après avoir pioché : jette deux de tes cartes d’un coup et garde ta pioche.',
  haki:'Domination : chaque adversaire te montre une carte, tirée au hasard.',
  kaze:'Vent : la machine change tout de suite un pouvoir de manche.',
  tori:'Envol : tu coques au milieu du tour d’un autre joueur.'};
/* ce que je dois lire avant de jouer : mon fruit, puis mon rôle secret */
function efALire(et){
  if(!efFolk(et)||et.phase==='choix'&&et.choix.some(function(c){ return c.par===EL.moi&&!c.fait; })) return '';
  if(et.regles.fruits&&et.fruits&&et.fruits[EL.moi]!==undefined&&et.manche===1&&elLS('coq:ef:fruit')!==et.pid){ var f=efMonFruit(et); return fenetreEL(f?'<p class="el-secret">Tu as mangé un fruit défendu</p>'+efFruitFiche(f.k,COQ_FRUITS[f.k]-f.util,'<button class="el-btn prim" data-ef-lu="fruit">Je garde le secret</button>'):'<div class="el-gros">\u{1F342}</div><h2>Pas de fruit</h2><p>Cette carte ne cachait rien. Garde-le pour toi.</p><button class="el-btn prim" data-ef-lu="fruit">Compris</button>','folk'); }
  /* le chaos total : à chaque manche, on lit ce que la roue a donné */
  if(et.folk.roue&&elLS('coq:ef:roue')!==et.pid+'.'+et.manche&&/^(choix|depart)$/.test(et.phase)) return fenetreEL('<div class="el-gros">'+elRegle('chaos').emo+'</div><h2>La roue a tourné</h2><p>Pour la manche '+et.manche+', les pouvoirs changent.</p>'+efPouvoirsHTML(et)+'<button class="el-btn prim" data-ef-lu="roue">C’est parti</button>','folk');
  if(et.folk.rolesJeu&&elLS('coq:ef:role')!==et.pid+'.'+et.manche&&et.phase!=='bilan'&&et.phase!=='finpartie') return fenetreEL(efRoleFiche(et)+'<button class="el-btn prim" data-ef-lu="role">J’ai lu, je cache</button>','folk');
  return '';
}
function efRoleFiche(et){
  var r=et.folk.roles&&et.folk.roles[EL.moi], R=r&&ROLES_SECRETS[r.k], jeu=et.folk.rolesJeu.map(function(k){ return ROLES_SECRETS[k]; }).filter(Boolean);
  return (R?'<div class="el-gros">'+R.emo+'</div><h2>'+esc(R.nom)+'</h2><p class="ef-hand">'+esc(EF_ROLES[r.k]||R.handicap)+'</p>'+(r.ok?'<p class="ef-rem ok">Tu es guéri : ton handicap a disparu.</p>':'<p class="ef-rem"><b>Ton remède</b> '+esc((REMEDES[r.rem]||{}).t||'')+'</p>')
    :'<div class="el-gros">\u{1F607}</div><h2>Épargné</h2><p>Tu n’as pas de rôle secret cette manche.</p>')+'<p class="ef-enjeu">En jeu cette manche : '+jeu.map(function(x){ return x.emo+' '+esc(x.nom); }).join(', ')+'. Personne ne sait qui.</p>';
}
var EF_ROLES={champignon:'Tu ne peux plus coller.',parano:'Tu dois coquer cette manche, sinon tu prends 10 points.',marionnette:'Tu copies le joueur d’avant toi : s’il échange sa 2e carte, tu échanges ta 2e ; s’il jette, tu jettes.',coeur:'Tes dames n’ont plus de pouvoir.',escargot:'Tu ne colles qu’après la pioche du joueur suivant.',muet:'Interdit de parler : la table te signale, 2 points à chaque fois.',dechu:'Ton roi rouge vaut 13 au lieu de 0.',aimant:'C’est toi qui pioches les cartes de pénalité des autres.',gele:'Tes valets n’ont plus de pouvoir.',desseche:'Si tu pioches une carte rouge, tu dois la garder.',fige:'Interdit de coquer cette manche.',eclipse:'Ton roi noir vaut 20 au lieu de 13.',mordu:'Tes 7 valent 17.',leste:'Tes as valent 11 au lieu de 1.'};

/* ---------- ce que je peux faire maintenant ---------- */
var EF_BOUTONS={pickpocket:['\u{1F9E4}','Voler une carte'],chantage:['\u{1F4F8}','Faire chanter'],vieuxport:['\u{1F3A3}','Pêcher'],avocat:['\u2696\uFE0F','Objection !'],cousin:['\u{1F9D4}','Cousin'],detective:['\u{1F50E}','Interroger'],empoisonne:['\u{1F381}','Faire le cadeau']};
function efPeut(et,k){
  var moi=EL.moi, f=et.folk; if(k==='cousin') return !!et.mains.cousin&&coqAMoi(et,moi)&&et.mains.cousin.some(Boolean)&&et.mains[moi].some(Boolean); if(coqQui(et,k)!==moi||(f.fait&&f.fait[k])) return false;
  if(k==='avocat') return !!(et.dc&&et.dc.par!==moi&&elMaintenant()-et.dc.h<COQ_AVOCAT*1000&&(coqDessus(et)||{}).u===et.dc.u); if(k==='vieuxport') return coqAMoi(et,moi)&&!!(et.peche&&et.peche.length); return coqAMoi(et,moi);
}
/* sur un téléphone, seul ce qui se joue maintenant garde son nom : le reste tient dans une image */
function efBouton(data,cls,img,nom,n){ return '<button class="ef-b'+cls+'" '+data+' aria-label="'+esc(nom)+'" title="'+esc(nom)+'">'+img+'<span class="ef-n">'+esc(nom)+'</span>'+(n!==undefined&&n!==''?'<small>'+n+'</small>':'')+'</button>'; }
function efDockHTML(et){
  if(!efJeu(et)||!et.mains[EL.moi]||et.vus&&et.vus[EL.moi]) return ''; var b=[], f=efMonFruit(et), s=EL.sel; if(s&&s.mode==='folk') return '';
  var nv=et.voirs&&et.voirs[EL.moi]||0, bo=et.folk.bombe; if(nv>0&&!(et.pouvoir&&et.pouvoir.par===EL.moi)) b.push(efBouton('data-ef-voir',' ok vif','<i>\u{1F440}</i>','Voir une carte',nv>1?nv:''));
  if(bo&&bo.id===EL.moi) b.push(efBouton('data-ef-bombe',bo.libre?' ok vif':' sec','<i>\u{1F4A3}</i>',bo.libre?'Passer la bombe':'Bombe'));
  ['avocat','vieuxport','pickpocket','chantage','detective','empoisonne','cousin'].forEach(function(k){ var mien=k==='cousin'?!!et.mains.cousin:coqQui(et,k)===EL.moi&&!(et.folk.fait&&et.folk.fait[k]), ok=mien&&efPeut(et,k); if(!mien||(k==='avocat'&&!ok)||(k==='cousin'&&!ok)) return; b.push(efBouton('data-ef-role="'+k+'"',(ok?' ok':' sec')+(k==='avocat'?' vif':''),'<i>'+EF_BOUTONS[k][0]+'</i>',EF_BOUTONS[k][1])); });
  if(f){ var ok=f.util<COQ_FRUITS[f.k]&&!coqFruitQuand(et,EL.moi,f.k), ph=n3FruitPhoto(f.k); b.push(efBouton('data-ef-monfruit',' sec'+(ok?' ok':''),ph?'<img src="'+ph+'" alt="" width="34" height="34">':'<i>'+fruitDe(f.k).emo+'</i>',fruitDe(f.k).nom.split(' ')[0],COQ_FRUITS[f.k]>1&&f.k!=='yomi'?COQ_FRUITS[f.k]-f.util:'')); }
  if(et.folk.rolesJeu){ var r=et.folk.roles&&et.folk.roles[EL.moi]; if(r) b.push(efBouton('data-ef-monrole',' sec'+(r.ok?' gueri':''),'<i>'+ROLES_SECRETS[r.k].emo+'</i>',r.ok?'Guéri':'Mon rôle')); }
  if(coqA(et,'dette')){ var pa=!!(et.payer&&et.payer[EL.moi]); b.push(efBouton('data-ef-dette',' sec'+(pa?' ok':''),'<i>\u{1F4B3}</i>',pa?'Pénalités : je paie':'Pénalités : je pioche')); }
  if(coqVoixPossibles(et).length&&!efSignalVif(et)) b.push(efBouton('data-ef-signaler',' sec','<i>\u{1F4E3}</i>','Signaler'));
  if(et.dc&&coqQui(et,'avocat')===EL.moi){ var r2=COQ_AVOCAT*1000-(elMaintenant()-et.dc.h); if(r2>0){ clearTimeout(EL.avocatT); EL.avocatT=setTimeout(renderEL,r2+60); } }
  return b.length?'<div class="ef-dock">'+b.join('')+'</div>':'';
}

/* une fois piochée, la carte n'est pas toujours libre : un pouvoir peut m'obliger à la garder ou à la jeter */
function efOblige(et){
  var moi=EL.moi, t=et.tenue, m=et.mains[moi]||[], c; if(!efFolk(et)||!t||!coqEchangeable(et,moi)) return null;
  if(et.fx&&et.fx.glisse&&et.fx.glisse[moi]) return {q:'jeter',t:'<b>Banane glissante.</b> Jette ta pioche sur la défausse.'};
  if(c=coqCopie(et,moi)) return c.q==='jeter'?{q:'jeter',t:'<b>Marionnette.</b> '+esc(coqNom(et,c.par))+' a jeté : jette ta pioche aussi.'}:{q:'echanger',i:c.i,t:'<b>Marionnette.</b> Comme '+esc(coqNom(et,c.par))+', pose-la sur ta carte n°'+(c.i+1)+'.'};
  if(et.force===moi) return {q:'echanger',t:'<b>Gourmand.</b> Tu gardes la plus haute : pose-la sur une de tes cartes.'+(et.remise&&et.remise.par===moi&&et.remise.c.r?' L’autre ('+esc(coqNomCarte(et.remise.c))+') est dans la pioche.':'')};
  if(coqA(et,'echange')) return {q:'echanger',t:'<b>Pioche imposée.</b> Pose-la sur une de tes cartes.'};
  if(coqRole(et,moi)==='desseche'&&t.c==='r') return {q:'echanger',t:'<b>Desséché.</b> Carte rouge : pose-la sur une de tes cartes.'};
  return null;
}
/* ---------- montrer des cartes, des joueurs, l'un après l'autre ---------- */
var EF_ETAPES={j:{q:'joueur',n:'cible',t:'Touche un adversaire.'},c:{q:'autre',n:'slot',t:'Touche la carte d’un adversaire.'},m:{q:'mienne',n:'mien',t:'Touche une de tes cartes.'},x:{q:'carte',n:'slot',t:'Touche une carte, à toi ou à un autre.'},d1:{q:'carte',n:'slot1',t:'Touche la première carte.'},d2:{q:'carte',n:'slot2',t:'Touche la deuxième carte.'},m1:{q:'mienne',n:'mien',t:'Touche la première carte à jeter.'},m2:{q:'mienne',n:'mien2',t:'Touche la deuxième carte à jeter.'},v:{q:'voisin',n:'cible',t:'Touche un de tes voisins.'},md:{q:'mienne',n:'mien',t:'Touche la carte que tu lui donnes.'},k:{q:'cousin',n:'i',t:'Touche une carte du cousin.'},v1:{q:'mienne',n:'mien',t:'Touche celle de tes cartes que tu veux voir.'},j1:{q:'joueur',n:'cible',t:'Touche un premier adversaire.'},j2:{q:'joueur',n:'cible2',t:'Touche un deuxième adversaire.'},c1:{q:'autre',n:'slot1',t:'Touche une première carte d’un adversaire.'},c2:{q:'autre',n:'slot2',t:'Touche une autre carte du même adversaire.'},q:{q:'joueur',n:'cible',t:'Touche le joueur à interroger.'},g:{q:'joueur',n:'cible',t:'Touche celui qui reçoit le cadeau.'},mg:{q:'mienne',n:'mien',t:'Touche la carte que tu donnes.'}};
var EF_SUITE={j:['j'],c:['c'],m:['m'],jm:['j','md'],d:['d1','d2'],x:['x'],mm:['m1','m2'],jj:['j1','j2'],cc:['c1','c2']};
function efLancer(act,etapes,nom){ if(!etapes.length){ jouer(act); return; } EL.sel={mode:'folk',act:act,et:etapes.slice(),nom:nom}; renderEL(); }
function efEtape(){ var s=EL.sel; return s&&s.mode==='folk'?EF_ETAPES[s.et[0]]:null; }
function efVoisin(et,id){ return id!==EL.moi&&(coqSuivant(et,EL.moi,1)===id||coqSuivant(et,EL.moi,-1)===id); }
function efVoulu(et,E,j,i){
  var moi=EL.moi, la=i<0||!!(et.mains[j]&&et.mains[j][i]), J=coqJ(et,j); if(!la) return false;
  if(E.q==='mienne') return j===moi&&i>=0&&!(EL.sel&&EL.sel.act.k==='voir'&&coqAuCoffre(et,et.mains[j][i])); if(E.q==='cousin') return j===COQ_COUSIN&&i>=0; if(j===COQ_COUSIN||!J||J.elimine) return false;
  var A9=EL.sel&&EL.sel.act||{}, K9=A9.type==='fruit'&&efMonFruit(et)?efMonFruit(et).k:'', C9=i>=0&&et.mains[j]&&et.mains[j][i];
  if(E.n==='cible2') return j!==moi&&j!==A9.cible; if(E.n==='slot2'&&E.q==='autre'&&A9.slot1) return j===A9.slot1.j&&i>=0&&i!==A9.slot1.i&&!coqAuCoffre(et,C9);
  /* la mirabelle marche sur celui qui a coqué ; la fraise, la papaye, le corossol et le mangoustan visent des scores */
  if(E.q==='joueur'&&A9.k==='detective') return j!==moi&&!(et.coq&&et.coq.par===j);
  if(E.q==='joueur'&&(['frai','papa','coro','kawa'].indexOf(K9)>=0||A9.k==='bombe'||K9==='mira'&&et.coq&&et.coq.par===j)) return j!==moi; if(A9.k==='voir'&&coqAuCoffre(et,C9)) return false;
  if(E.q==='joueur') return j!==moi&&!coqIntouchable(et,j); if(E.q==='voisin') return efVoisin(et,j)&&!(et.coq&&et.coq.par===j); if(E.q==='autre') return j!==moi&&i>=0&&!(et.coq&&et.coq.par===j); return i>=0&&(j===moi||!coqIntouchable(et,j));
}
function efToucher(slot){
  var et=EL.etat, s=EL.sel, E=efEtape(); if(!E||!et) return; if(!efVoulu(et,E,slot.j,slot.i)){ toast(E.t); return; }
  if(E.q==='joueur'||E.q==='voisin') s.act[E.n]=slot.j; else if(E.q==='mienne'||E.q==='cousin') s.act[E.n]=slot.i; else s.act[E.n]={j:slot.j,i:slot.i};
  if(E.n==='slot1') s.slot1=s.act.slot1; if(E.n==='mien') s.slot={j:EL.moi,i:slot.i}; s.et.shift(); if(s.et.length){ renderEL(); return; } EL.sel=null; if(s.act.k==='detective'){ EL.enquete=s.act.cible; EL.ef='detective'; renderEL(); return; } jouer(s.act); renderEL();
}
function efStatut(){ var s=EL.sel, E=efEtape(); return E?'<b>'+esc(s.nom)+'.</b> '+E.t:''; }

/* ---------- le menteur ----------
   Il jette ou il échange : la table lui demande d'abord ce qu'il jette. */
function efMenteur(a){
  var et=EL.etat; if(!a||(a.type!=='jeter'&&a.type!=='echanger')||a.auto||a.annonce||!efJeu(et)||coqQui(et,'menteur')!==EL.moi||et.mensonge||et.etape!=='decider') return false;
  if(a.type==='echanger'&&!(et.mains[EL.moi]||[])[a.i]) return false;
  EL.ef='menteur'; EL.menteur={act:a,juge:coqActifs(et).length===2?coqActifs(et).filter(function(x){ return x!==EL.moi; })[0]:null}; setTimeout(renderEL,0); return true;
}
function efCartesHTML(att){ return '<div class="ef-valeurs">'+COQ_VALEURS.map(function(v){ var i=typeof saCase==='function'?saCase({r:v,s:'JE'.indexOf(v)>=0?'':'\u2660'}):0; return '<button class="el-fig noir" '+att+'="'+v+'" style="--fig:'+(i%SA.NC)/(SA.NC-1)*100+'% '+Math.floor(i/SA.NC)/(SA.NL-1)*100+'%">'+esc(coqNomValeur(v))+'</button>'; }).join('')+'</div>'; }
function efMenteurHTML(et){
  var M=EL.menteur, noir=et.noir, c=M.act.type==='jeter'?et.tenue:(et.mains[EL.moi]||[])[M.act.i], connue=c&&c.r&&(M.act.type==='jeter'?!noir:coqConnait(et,EL.moi,c));
  return '<div class="el-gros">\u{1F925}</div><h2>Tu jettes quoi ?</h2><p>'+(connue?'C’est <b>'+esc(coqNomCarte(c))+'</b>. Dis la vérité, ou mens.':'Tu ne sais pas ce que tu jettes. Bluffe !')+'</p>'
    +(coqActifs(et).length>2?'<div class="el-lab">Qui te pose la question ?</div><div class="el-puces">'+coqActifs(et).filter(function(x){ return x!==EL.moi; }).map(function(x){ return '<button class="el-puce'+(M.juge===x?' on':'')+'" aria-pressed="'+(M.juge===x)+'" data-ef-questionneur="'+x+'">'+esc(coqNom(et,x))+'</button>'; }).join('')+'</div>':'')
    +'<div class="el-lab">Tu réponds</div>'+efCartesHTML('data-ef-annonce')+'<button class="el-btn" data-ef-fermer>Je n’ai pas encore choisi</button>';
}
/* ---------- les fenêtres qui s'ouvrent toutes seules ---------- */
function efForceHTML(et){
  if(!efJeu(et)||et.vus&&et.vus[EL.moi]) return ''; var o=et.offre, me=et.mensonge;
  if(o&&o.par===EL.moi&&!(et.pouvoir&&et.pouvoir.par===EL.moi)) return fenetreEL('<h2>Laquelle tu gardes ?</h2><p>'+(o.l.length>2?'Les deux autres passent':'L’autre passe')+' sous la pioche.</p><div class="ef-peche ef-offre">'+o.l.map(function(c){ return '<button data-ef-garde="'+c.u+'" aria-label="'+esc(coqNomCarte(c))+'">'+elCarte(c,'xl')+'<small>'+esc(coqNomCarte(c))+'</small></button>'; }).join('')+'</div>','folk');
  if(me&&me.juge===EL.moi&&!et.pouvoir) return fenetreEL('<div class="el-gros">\u{1F925}</div><h2>'+esc(coqNom(et,me.par))+' annonce '+esc(coqAnnonce(me.dit))+'</h2><p>S’il ment et que tu l’accuses, il pioche une carte. Si tu te trompes, c’est toi.</p><button class="el-btn prim" data-ef-juger="1">Je te crois</button><button class="el-btn rouge" data-ef-juger="0">Tu mens !</button>','folk');
  return '';
}
/* ---------- les fenêtres ---------- */
function efFenetreHTML(et){
  var fo=efForceHTML(et); if(fo) return fo; var F=EL.ef; if(!F||!efJeu(et)) return ''; var f=efMonFruit(et);
  if(F==='menteur'){ if(EL.menteur&&et.tour===EL.moi&&et.etape==='decider'&&!et.mensonge&&!et.pouvoir) return fenetreEL(efMenteurHTML(et),'folk'); EL.ef=null; return ''; }
  if(F==='detective'&&EL.enquete) return fenetreEL('<div class="el-gros">\u{1F50E}</div><h2>'+esc(coqNom(et,EL.enquete))+' a-t-il…</h2><p>Choisis la carte que tu cherches. Toute la table entendra la réponse.</p>'+efCartesHTML('data-ef-enquete')+'<button class="el-btn" data-ef-fermer>Annuler</button>','folk');
  if(F==='fruit'&&f){ var reste=COQ_FRUITS[f.k]-f.util, non=reste>0?coqFruitQuand(et,EL.moi,f.k):''; return fenetreEL(efFruitFiche(f.k,reste)+(COQ_FRUIT_CIBLE[f.k]==='f'&&!non&&reste>0?'<div class="el-lab">Le pouvoir de quelle figure ?</div><div class="el-figs">'+[['valetnoir','Valet noir'],['valetrouge','Valet rouge'],['damenoire','Dame noire'],['damerouge','Dame rouge'],['roinoir','Roi noir']].map(function(x){ return '<button class="el-fig ef-fig" data-ef-figure="'+x[0]+'">'+x[1]+'</button>'; }).join('')+'</div>'
      :reste>0&&f.k!=='yomi'?(non?'<p class="ef-non">'+esc(non)+'</p>':'<button class="el-btn prim" data-ef-utiliser>Utiliser maintenant</button>'):'')+'<button class="el-btn" data-ef-fermer>Fermer</button>','folk'); }
  if(F==='role') return fenetreEL(efRoleFiche(et)+'<button class="el-btn prim" data-ef-fermer>Je cache</button>','folk');
  if(F==='peche'&&et.peche) return fenetreEL('<h2>Que remontes-tu ?</h2><p>Choisis une carte de la défausse. Elle remplace ta pioche.</p><div class="ef-peche">'+et.peche.slice().reverse().map(function(c){ return '<button data-ef-peche="'+c.u+'" aria-label="'+esc(coqNomCarte(c))+'">'+saMini(c)+'</button>'; }).join('')+'</div><button class="el-btn" data-ef-fermer>Laisser</button>','folk');
  if(F==='signal'){ var l=coqVoixPossibles(et), a=coqActifs(et).filter(function(x){ return x!==EL.moi; }); return fenetreEL('<h2>Qui a fauté ?</h2>'+l.map(function(k){ var r=k==='role'?{emo:'\u{1F910}',nom:'Le muet du village a parlé'}:elRegle(k), q=k!=='role'&&k!=='sultan'&&coqQui(et,k), js=q?a.filter(function(x){ return x===q; }):a; return !js.length?'':'<div class="ef-sig"><b>'+r.emo+' '+esc(r.nom)+'</b>'+(k==='sultan'&&et.folk.loi?'<p>« '+esc(et.folk.loi)+' »</p>':'')+'<div class="el-puces">'+js.map(function(x){ return '<button class="el-puce" data-ef-accuse="'+k+':'+x+'">'+esc(coqNom(et,x))+'</button>'; }).join('')+'</div></div>'; }).join('')+'<p class="el-aide">La table vote ensuite.</p><button class="el-btn" data-ef-fermer>Personne</button>','folk'); }
  return '';
}
/* plusieurs cartes à regarder, ou la carte du dessus de la pioche */
function efDessous(){ return '<button class="el-btn prim" data-ef-dessous="0">La laisser dessus</button><button class="el-btn" data-ef-dessous="1">La glisser sous le paquet</button>'; }
function efVusHTML(et){
  var v=et.vus&&et.vus[EL.moi]; if(!v||!v.length) return ''; var pioche=v[0].j==='pioche', seul=v.length===1&&!pioche; if(seul) return '';
  var trois=v.length>1&&v.every(function(x){ return x.j===EL.moi; })&&efMonFruit(et)&&efMonFruit(et).k==='pika'; if(trois&&EL.eclair!==v[0].c.u){ EL.eclair=v[0].c.u; setTimeout(function(){ if(EL.etat&&EL.etat.vus&&EL.etat.vus[EL.moi]) jouer({type:'vu'},true); },3300); }
  var salle=N3.sSalle&&saEtat()==='prete', t=pioche?'La prochaine carte de la pioche':trois?'Toutes tes cartes':v.length+' cartes';
  if(salle) return '<div class="sa-vu"><b>'+t+'</b><span>'+(pioche?'Tu la laisses, ou tu la caches ?':trois?'Trois secondes !':esc(v.map(function(x){ return x.j===EL.moi?'toi':coqNom(et,x.j); }).filter(function(x,i,l){ return l.indexOf(x)===i; }).join(', ')))+'</span>'+(pioche?efDessous():trois?'':'<button class="el-btn prim" data-el-vu>C’est retenu</button>')+'</div>';
  return fenetreEL('<h2>'+t+'</h2><div class="el-vue ef-vues'+(v.length>3?' quatre':'')+'">'+v.map(function(x){ return '<div>'+elCarte(x.c,'xl')+(pioche?'':'<small>'+esc(x.j===EL.moi?'Ta carte n°'+(x.i+1):coqNom(et,x.j))+'</small>')+'</div>'; }).join('')+'</div>'+(pioche?efDessous():trois?'':'<button class="el-btn prim" data-el-vu>C’est retenu</button>'),'vue');
}

/* ---------- le vote ---------- */
function efSignalVif(et){ var s=et&&et.signal; return s&&elMaintenant()<s.fin?s:null; }
var EF_FAUTES={silence:'a parlé',zorna:'a collé sans célébrer',tchatche:'a collé sans phrase',ambianceur:'s’est tu trop longtemps',sultan:'a enfreint la loi du sultan',chanson:'a collé sans chanter',muet:'a parlé, lui le muet',rire:'a ri',role:'a parlé, lui le muet du village'};
function efVoteHTML(et){
  var s=efSignalVif(et); if(!s) return ''; clearTimeout(EL.voteT); EL.voteT=setTimeout(renderEL,s.fin-elMaintenant()+80); var moi=EL.moi, deux=coqActifs(et).length===2, vote=s.oui.indexOf(moi)>=0||s.non.indexOf(moi)>=0, peut=!vote&&(s.juge?s.juge===moi:moi!==s.cible||deux)&&!!et.mains[moi];
  return '<div class="ef-vote"><p><b>'+esc(coqNom(et,s.par))+'</b> dit que <b>'+(s.cible===moi?'tu':esc(coqNom(et,s.cible)))+'</b> '+(s.cible===moi?EF_FAUTES[s.k].replace(/^a /,'as ').replace(/^s’est tu/,'t’es tu'):EF_FAUTES[s.k])+'.</p>'+(peut?'<div><button class="el-btn petit prim" data-ef-vote="1">C’est vrai</button><button class="el-btn petit" data-ef-vote="0">Non</button></div>':'<small>'+(s.juge?'Le juge '+esc(coqNom(et,s.juge))+' tranche.':moi===s.cible?'La table vote.':'Vote envoyé, on attend les autres.')+'</small>')+'</div>';
}

/* ---------- le bandeau : qui est désigné, quelle carte est maudite ---------- */
function efBandeau(et){
  if(!efFolk(et)) return ''; var f=et.folk, moi=EL.moi, l=[], Q=f.qui||{}, nom=function(id){ return id===moi?'toi':esc(coqNom(et,id)); }, E=function(k){ return elRegle(k).emo; };
  function dit(k,t,mien){ l.push('<span'+(mien?' class="mien"':'')+'>'+E(k)+' '+t+'</span>'); }
  if(f.roue) dit('chaos','La roue : '+f.roue.map(function(c){ return elRegle(c).emo+' '+esc(elRegle(c).nom); }).join(', '));
  if(f.loi) dit('sultan','Loi de '+nom(Q.sultan)+' : '+esc(f.loi)); else if(Q.sultan) dit('sultan','Sultan : '+nom(Q.sultan),Q.sultan===moi);
  if(f.harissa) dit('harissa','Harissa : '+coqNomValeur(f.harissa)+' compte double'); if(f.russe) dit('russe','Carte maudite : '+coqNomValeur(f.russe)); if(f.actifs.indexOf('sept')>=0) dit('sept','Le 7 vaut 17'); if(f.double!==undefined) dit('toutourien',f.double?'Manche doublée':'Manche normale');
  if(f.carteor) dit('carteor','En or : '+coqNomValeur(f.carteor)+' vaut 0'); if(f.actifs.indexOf('folie')>=0) dit('folie','40 points ou plus : les autres +10'); if(f.actifs.indexOf('arrondi')>=0) dit('arrondi','Scores arrondis à la dizaine'); if(f.actifs.indexOf('chaises')>=0) dit('chaises',et.tdt>=3?'Chaises musicales : c’est fait':'Au 3e tour, chacun passe sa main'); if(f.actifs.indexOf('rire')>=0) dit('rire','Interdit de rire');
  if(f.bombe) dit('bombe','Bombe : '+nom(f.bombe.id),f.bombe.id===moi); if(f.jumeaux) dit('jumeaux','Jumeaux : '+nom(f.jumeaux[0])+' et '+nom(f.jumeaux[1]),f.jumeaux.indexOf(moi)>=0); if(f.garde) dit('garde',nom(f.garde[0])+' protège '+nom(f.garde[1]),f.garde.indexOf(moi)>=0);
  if(f.boulet) dit('boulet','Boulet : '+f.boulet.map(nom).join(', '),f.boulet.indexOf(moi)>=0); if(f.maintendue) dit('maintendue','Main tendue : '+f.maintendue.map(nom).join(', '),f.maintendue.indexOf(moi)>=0); if(coqA(et,'chance')&&et.chances&&et.chances[moi]) dit('chance','Ton porte-bonheur : '+coqNomValeur(et.chances[moi]),1);
  if(coqA(et,'finale')&&coqActifs(et).length===2) dit('finale','La finale : tout compte double'); if(coqA(et,'cinq')&&et.sens===-1) dit('cinq','Le sens a changé');
  if(f.temoin&&f.temoin.valeur) dit('temoin','Témoin : '+coqNomValeur(f.temoin.valeur)+(f.temoin.gagnant?', posé par '+nom(f.temoin.gagnant):''));
  if(f.feu) dit('feu','En feu : '+nom(f.feu),f.feu===moi); if(f.duel) dit('duel','Duel : '+nom(f.duel[0])+' contre '+nom(f.duel[1]),f.duel.indexOf(moi)>=0); if(f.pacte) dit('pacte','Pacte : '+nom(f.pacte[0])+' et '+nom(f.pacte[1]),f.pacte.indexOf(moi)>=0);
  if(f.derby) dit('derby','Derby : '+f.derby.map(nom).join(', '),f.derby.indexOf(moi)>=0); if(f.oeil&&f.oeil.victime) dit('oeil','Mauvais œil sur '+nom(f.oeil.victime),f.oeil.victime===moi); if(f.vendetta&&f.vendetta.cible) dit('vendetta',nom(f.vendetta.id)+' vise '+nom(f.vendetta.cible),f.vendetta.cible===moi);
  if(f.pileface) l.push('<span>\u{1FA99} '+(f.pileface==='pile'?'Pile : le gagnant \u22125':'Face : le dernier +5')+'</span>'); if(f.aveugle1) dit('aveugle1','Aveugle : '+nom(f.aveugle1),f.aveugle1===moi); if(f.melange) dit('melange','Mélange : '+nom(f.melange),f.melange===moi);
  [['quartier','Roi du quartier'],['pickpocket','Pickpocket'],['fantome','Fantôme'],['chouchou','Chouchou'],['puni','Puni'],['muet','Muet'],['gourmand','Gourmand'],['loup','Loup solitaire'],['dj','DJ'],['avocat','Avocat'],['sequestre','Séquestré'],['mainsac','Main dans le sac'],['pigeon','Pigeon'],['ambianceur','Ambianceur'],['chanson','Chanteur'],['vieuxport','Pêcheur'],['dedomm','Dédommagé'],['coffre','Coffre-fort'],['detective','Détective'],['empoisonne','Cadeau empoisonné'],['cameleon','Caméléon'],['mire','Cible'],['tortue','Tortue'],['mulet','Mulet'],['menteur','Menteur'],['juge','Juge'],['zig','Gros zig']].forEach(function(x){ if(Q[x[0]]) dit(x[0],x[1]+' : '+nom(Q[x[0]]),Q[x[0]]===moi); });
  /* les secrets, seulement pour celui qui les porte */
  if(f.traitre&&f.traitre.id===moi) dit('traitre','Tu es le traître'+(f.traitre.cible?', cible : '+esc(coqNom(et,f.traitre.cible)):''),1); if(f.baraka&&f.baraka.id===moi) dit('baraka','Tu as la baraka'+(f.baraka.utilise?' (utilisée)':''),1); if(f.miroir===moi) dit('miroir','Tu es le miroir',1); if(Q.chantage===moi) dit('chantage','Tu es le maître chanteur, chut',1);
  return l.length?'<div class="el-folkbar" tabindex="0">'+l.join('')+'</div>':'';
}
/* la liste complète, avec ce qui est en jeu cette manche */
function efPouvoirsHTML(et){ var f=et.folk, p=f&&f.roue?['chaos'].concat(f.roue):et.regles.partie, m=f?f.manche:et.regles.manche; function bloc(l,t){ return !l.length?'':'<div class="el-lab ef-t">'+t+'</div>'+l.map(function(k){ var r=elRegle(k); return '<div class="el-pv"><span class="el-pv-e">'+r.emo+'</span><div><b>'+esc(r.nom)+'</b><p>'+esc(efTexte(k))+'</p></div></div>'; }).join(''); }
  var vus=et.fruits?Object.keys(et.fruits).filter(function(id){ return et.fruits[id]&&et.fruits[id].vu; }):[]; return bloc(p,'Pour toute la partie')+bloc(m,'Pour cette manche')+(vus.length?'<div class="el-lab ef-t">Fruits dévoilés</div>'+vus.map(function(id){ var x=et.fruits[id], r=fruitDe(x.k), ph=n3FruitPhoto(x.k); return '<div class="el-pv"><span class="el-pv-e">'+(ph?'<img src="'+ph+'" alt="" width="40" height="40">':r.emo)+'</span><div><b>'+esc(coqNom(et,id))+' : '+esc(r.nom)+'</b><p>'+esc(EF_FRUITS[x.k]||r.pouvoir)+' '+(COQ_FRUITS[x.k]-x.util>0?'Encore '+(COQ_FRUITS[x.k]-x.util)+'.':'Épuisé.')+'</p></div></div>'; }).join(''):''); }

/* ---------- un fruit vient de servir : sa photo passe en grand ---------- */
function efAnnonce(k,qui){ var box=document.getElementById('enligne'), f=fruitDe(k), ph=n3FruitPhoto(k), d; if(!box||!f) return; Array.prototype.forEach.call(box.querySelectorAll('.ef-annonce'),function(x){ x.remove(); }); d=document.createElement('div'); d.className='ef-annonce'; d.innerHTML=(ph?'<img src="'+ph+'" alt="" width="200" height="200">':'<i>'+f.emo+'</i>')+'<b>'+esc(f.nom)+'</b><span>'+esc(qui)+'</span>'; box.appendChild(d); setTimeout(function(){ if(d.parentNode) d.remove(); },2300); }
/* ---------- le tirage qui se souvient ----------
   Ce téléphone note les pouvoirs sortis dans ses parties en ligne et la carte porte-bonheur de chacun. L'hôte donne
   cette mémoire à la table : les mêmes pouvoirs ne reviennent pas d'une soirée à l'autre (Wass, 28 décembre). */
function efAttente(){
  var m; try{ m=JSON.parse(localStorage.getItem('coq:el:attente')); }catch(e){} if(!m||typeof m!=='object') m={};
  ['partie','manche'].forEach(function(g){ if(!m[g]||typeof m[g]!=='object') m[g]={}; coqSacCaler(m[g],g==='partie'?COQ_FOLK_PARTIE:COQ_FOLK_MANCHE); }); return m;
}
function efNoter(et){
  if(!et||!et.manche||!/^(choix|depart|jeu)$/.test(et.phase)) return; var k=(et.pid||et.code)+'|'+et.manche, f=et.folk, m; if(EL.noteK===k) return; EL.noteK=k; m=efAttente(); if(m.cle===k) return; m.cle=k; if(et.chances) m.chances=et.chances;
  if(et.regles.mode==='folklore'&&f){ var nj=coqActifs(et).length, un=et.manche===1; [['partie',f.roue||(un?et.regles.partie:[]),COQ_FOLK_PARTIE],['manche',f.roue||un?f.manche:[],COQ_FOLK_MANCHE]].forEach(function(x){ var l=x[2].filter(function(c){ return coqUtile(c,nj,et.regles.voix,et.manche); }); x[1].forEach(function(c){ if(m[x[0]][c]!==undefined) coqSacSortir(m[x[0]],l,c); }); }); }
  try{ localStorage.setItem('coq:el:attente',JSON.stringify(m)); }catch(e){}
}
/* je suis guéri, un fruit part, une loi tombe : ce qui a changé depuis l'état d'avant */
function efChange(a,b){
  if(!efFolk(b)) return; var r0=a&&a.folk&&a.folk.roles&&a.folk.roles[EL.moi], r1=b.folk.roles&&b.folk.roles[EL.moi]; if(r0&&r1&&!r0.ok&&r1.ok&&a.manche===b.manche) toast('Guéri ! Ton rôle secret ne pèse plus.','ok');
  var h=a&&a.journal.length?a.journal[a.journal.length-1].h:0; b.journal.filter(function(x){ return x.f&&x.h>=h&&!(a&&a.journal.some(function(y){ return y.h===x.h&&y.t===x.t; })); }).slice(-1).forEach(function(x){ /* mon fruit m'ouvre une fenêtre : pas d'annonce par-dessus */ if(x.q===coqNom(b,EL.moi)&&(b.vus&&b.vus[EL.moi]||b.pouvoir&&b.pouvoir.par===EL.moi)) return; efAnnonce(x.f,x.q||''); });
}

/* ---------- les touches ---------- */
function efUtiliser(){
  var f=efMonFruit(EL.etat), t=f&&COQ_FRUIT_CIBLE[f.k]||''; EL.ef=null; if(!f) return; efLancer({type:'fruit'},EF_SUITE[t]||[],fruitDe(f.k).nom); if(!t) renderEL();
}
document.addEventListener('click',function(e){
  if(!EL.ouvert) return; var q=function(s){ var t=e.target.closest&&e.target.closest(s); return t&&document.getElementById('enligne')&&document.getElementById('enligne').contains(t)?t:null; }, et=EL.etat, b;
  if(b=q('[data-ef-tog]')){ var o={}, k=b.getAttribute('data-ef-tog'); o[k]=!et.regles[k]; jouer({type:'regles',regles:o}); return; }
  if(b=q('[data-ef-pioche]')){ jouer({type:'choisir',i:Number(b.getAttribute('data-ef-pioche'))}); return; }
  if(b=q('[data-ef-loix]')){ var ch=document.querySelector('#enligne [data-ef-loi]'); if(ch){ ch.value=b.getAttribute('data-ef-loix'); EL.loi=ch.value; } return; }
  if(q('[data-ef-loiok]')){ var c2=document.querySelector('#enligne [data-ef-loi]'); jouer({type:'choisir',texte:c2?c2.value:''}); EL.loi=''; return; }
  if(b=q('[data-ef-lu]')){ var quoi=b.getAttribute('data-ef-lu'); elLS('coq:ef:'+quoi,quoi==='fruit'?et.pid:et.pid+'.'+et.manche); renderEL(); return; }
  if(q('[data-ef-voir]')){ EL.ef=null; efLancer({type:'role',k:'voir'},['v1'],'Regarde une de tes cartes'); return; }
  if(q('[data-ef-bombe]')){ if(!et.folk.bombe.libre){ toast('Colle une carte : tu pourras passer la bombe.'); return; } efLancer({type:'role',k:'bombe'},['j'],'La bombe'); return; }
  if(q('[data-ef-dette]')){ jouer({type:'role',k:'dette'}); return; }
  if(b=q('[data-ef-garde]')){ jouer({type:'garder',u:Number(b.getAttribute('data-ef-garde'))}); return; }
  if(b=q('[data-ef-juger]')){ jouer({type:'juger',ok:b.getAttribute('data-ef-juger')==='1'}); return; }
  if(b=q('[data-ef-questionneur]')){ EL.menteur.juge=b.getAttribute('data-ef-questionneur'); renderEL(); return; }
  if(b=q('[data-ef-annonce]')){ if(!EL.menteur.juge){ toast('Choisis d’abord qui te pose la question.'); return; } var am=Object.assign({},EL.menteur.act,{annonce:b.getAttribute('data-ef-annonce'),juge:EL.menteur.juge}); EL.ef=null; EL.menteur=null; jouer(am); return; }
  if(b=q('[data-ef-enquete]')){ var qe=EL.enquete; EL.ef=null; EL.enquete=null; jouer({type:'role',k:'detective',cible:qe,valeur:b.getAttribute('data-ef-enquete')}); return; }
  if(q('[data-ef-monfruit]')){ EL.ef='fruit'; EL.sel=null; renderEL(); return; }
  if(q('[data-ef-monrole]')){ EL.ef='role'; renderEL(); return; }
  if(q('[data-ef-signaler]')){ EL.ef='signal'; renderEL(); return; }
  if(q('[data-ef-fermer]')){ EL.ef=null; renderEL(); return; }
  if(q('[data-ef-utiliser]')){ efUtiliser(); return; }
  if(b=q('[data-ef-figure]')){ EL.ef=null; jouer({type:'fruit',valeur:b.getAttribute('data-ef-figure')}); return; }
  if(b=q('[data-ef-peche]')){ EL.ef=null; jouer({type:'role',k:'vieuxport',u:Number(b.getAttribute('data-ef-peche'))}); return; }
  if(b=q('[data-ef-accuse]')){ var a=b.getAttribute('data-ef-accuse').split(':'); EL.ef=null; jouer({type:'signaler',k:a[0],cible:a[1]}); return; }
  if(b=q('[data-ef-vote]')){ jouer({type:'voter',oui:b.getAttribute('data-ef-vote')==='1'}); return; }
  if(b=q('[data-ef-dessous]')){ jouer({type:'fruit',dessous:b.getAttribute('data-ef-dessous')==='1'}); return; }
  if(b=q('[data-ef-role]')){ var r=b.getAttribute('data-ef-role'), n=EF_BOUTONS[r][1]; if(!efPeut(et,r)){ toast(r==='vieuxport'?'À ton tour, au lieu de piocher.':'À ton tour, avant de piocher.'); return; }
    if(r==='avocat') jouer({type:'role',k:r}); else if(r==='vieuxport'){ EL.ef='peche'; renderEL(); } else efLancer({type:'role',k:r},{pickpocket:['v','md'],chantage:['c'],cousin:['k','md'],detective:['q'],empoisonne:['g','mg']}[r],n); return; }
});
