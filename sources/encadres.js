/* ============================================================
   LES ENCADRÉS DE POUVOIR DU MODE TABLE
   Souris dessus : l'encadré s'ouvre sur place, par-dessus les autres. Clic ou doigt : il
   reste ouvert, un deuxième appui le referme. Dedans, l'essentiel seulement : ce que le
   pouvoir fait, avec le prénom du joueur désigné. La règle complète reste dans le guide.
   ============================================================ */
var DITS={
  /* ---------- pouvoirs de partie (la roue) ---------- */
  main5:'Tout le monde joue avec 5 cartes au lieu de 4.',
  roi2:'Le roi noir fait piocher 2 cartes au lieu d’une.',
  troisvues:'Au départ, chacun regarde 3 de ses cartes au lieu de 2.',
  aveugle:'Personne ne regarde ses cartes au départ.',
  coqtard:'On ne peut coquer qu’à partir du début du 4e tour de table. Avant, personne ne coque.',
  coqdouble:'Coq réussi : 5 points en moins. Coq raté : 10 points en plus.',
  inverse:'On joue dans le sens inverse des aiguilles d’une montre.',
  damesko:'Les dames n’ont plus aucun pouvoir, ni la rouge ni la noire. Un joker devenu dame non plus.',
  valse:function(q){ return q.m>1?'Elle s’est jouée à la manche 1. Plus rien à faire.':'Regarde tes cartes, puis donne-en une, face cachée, à ton voisin de gauche.'; },
  roirouge:'Le roi rouge vaut −5 points au lieu de 0.',
  silence:'Interdit de parler. Celui qui parle prend 5 points.',
  colleplus:'On peut coller une carte à 1 point d’écart (un 7 sur un 8). Mais un collage raté coûte 2 cartes.',
  petitemain:'Tout le monde joue avec 3 cartes au lieu de 4.',
  echange:'Interdit de jeter la carte piochée : on l’échange contre une des siennes. Sans carte en main, on la jette directement.',
  coqfeu:'Coq réussi : 5 points en moins. Coq raté : 10 points en plus, et la carte de pénalité.',
  zorna:'Chaque collage réussi se fête à voix haute (un youyou, un « zorna ! »). Oublié : 2 points.',
  chaos:'La roue est relancée à chaque manche : les pouvoirs changent tout le temps.',
  noces:'On peut coller une dame sur un valet de la même couleur, avant que le joueur suivant pioche.',
  fievre:'Tous les valets ont le pouvoir du valet noir, même les rouges.',
  unemain:'Les deux mains sous la table. On les sort seulement pour jouer, coller ou coquer. Une main qui traîne : une carte de pénalité.',
  collerisque:'Un collage raté coûte 2 cartes au lieu d’une.',
  damesplus:'Une dame jouée fait regarder 2 cartes au lieu d’une : la noire chez n’importe qui, la rouge chez soi.',
  valetsfous:'Le valet oblige à échanger une de ses cartes avec un adversaire, sans regarder.',
  paires:'Deux cartes de même valeur dans la main comptent 0. Une seule paire par main.',
  figx2:'Les figures frappent double : la dame montre 2 cartes, le valet fait 2 échanges, le roi noir en fait piocher 2, l’étoile bloque 2 tours.',
  vieuxport:function(q){ return 'Une fois dans la manche, '+q.j('le pêcheur')+' peut prendre la carte de son choix dans la défausse au lieu de piocher.'; },
  roisgreve:'Les rois n’ont plus de pouvoir, mais ils gardent leurs points : 13 pour le noir, 0 pour le rouge.',
  etoilefilante:'L’étoile vaut 0 point au lieu de 15. Son pouvoir ne change pas.',
  mirage:'La dame rouge peut regarder une carte d’un adversaire au lieu d’une des siennes.',
  derby:function(q){ return q.d.length?q.d.join(q.d.length>2?', ':' et ')+' prennent le double de leurs points, sauf celui qui gagne la manche.'
    :q.dort==='duo'?'Vous n’êtes plus que deux : le derby ne compte plus.':q.dort==='egal'?'Tout le monde est à égalité : le derby ne compte pas cette manche.'
    :q.dort==='m1'?'Pas à la manche 1 : tout le monde commence à zéro. Ensuite, les deux premiers prennent double, sauf s’ils gagnent la manche.'
    :'Les deux premiers du classement prennent le double de leurs points, sauf s’ils gagnent la manche.'; },
  tchatche:'Chaque collage s’annonce avec une phrase (« je colle ton 8, cousin »). Sans phrase : 5 points.',
  cousin:'4 cartes cachées sont posées au centre. Chacun peut en échanger une à son tour, et tout le monde peut coller dessus.',
  /* 28 décembre */
  marche:'Trois cartes sont retournées près de la pioche. À son tour, on peut en prendre une au lieu de piocher. Elle est remplacée tout de suite.',
  choix2:'On pioche 2 cartes, on en garde une et on remet l’autre sous la pioche.',
  noire:'On garde ou on jette sa pioche sans la regarder. Si on la garde, on la regarde une fois posée.',
  valetsko:'Les valets n’ont plus aucun pouvoir, ni noirs ni rouges.',
  huit:'Un 8 jeté ou échangé pendant ton tour te fait rejouer tout de suite. Collé, il ne fait rien.',
  mariage:'Un roi et une dame de la même couleur dans ta main valent 0 tous les deux.',
  jokersor:'Les jokers valent 0 point au lieu de 14.',
  demirouge:'Les cartes rouges comptent pour la moitié, arrondie au-dessus. Un 7 rouge vaut 4.',
  hamo:'On peut coquer même après avoir pioché, tant qu’on n’a pas posé sa carte.',
  prolong:'Après un coq, les autres jouent chacun 2 tours. Celui qui a coqué ne rejoue pas.',
  decouvert:'Chacun garde une de ses cartes retournée, visible de tous.',
  rappel:'Au début du 3e tour de table, chacun regarde une de ses cartes.',
  dedomm:function(q){ return 'Chaque fois qu’un valet, une dame, un roi noir ou une étoile vise '+q.j('le joueur dédommagé')+', il regarde une de ses cartes.'; },
  cinq:'Un 5 jeté ou échangé pendant un tour change le sens du jeu.',
  boulet:function(q){ return q.q.length?q.q.join(' et ')+(q.q.length>1?' commencent':' commence')+' la manche avec une carte de plus : '+(q.q.length>1?'ils sont premiers.':'c’est le premier.'):'Le premier du classement commence avec une carte de plus. Rien pour l’instant : tout le monde est à égalité.'; },
  maintendue:function(q){ return q.q.length?q.q.join(' et ')+(q.q.length>1?' regardent':' regarde')+' 3 cartes au départ : '+(q.q.length>1?'ils sont derniers.':'c’est le dernier.'):'Le dernier du classement regarde 3 cartes au départ. Rien pour l’instant : tout le monde est à égalité.'; },
  chance:function(q){ return (q.q.length?q.q.join(', ')+'. ':'')+'Pose ta carte porte-bonheur sur la défausse : tu regardes une de tes cartes.'; },
  dette:'Au lieu de piocher une carte de pénalité, tu peux payer 3 points.',
  finale:function(q){ return q.duo?'Vous n’êtes plus que deux : tous les points de la manche comptent '+q.or('double')+'.':'Quand il ne restera que deux joueurs, tous les points compteront double.'; },
  /* ---------- pouvoirs de manche (la machine) ---------- */
  bombe:function(q){ return q.j('Le joueur désigné')+' a la bombe. Quand il colle, il la passe à qui il veut. Celui qui l’a à la fin prend 10 points.'; },
  folie:'Celui qui finit à 40 points ou plus ne marque rien, et tous les autres prennent 10 points.',
  jumeaux:function(q){ return (q.id&&q.id2?q.j()+' et '+q.j2()+' sont jumeaux':'Deux joueurs sont jumeaux')+' : à la fin, ils prennent la moyenne de leurs deux scores.'; },
  carteor:function(q){ return (q.x?q.or(laCarte(q.x)):'Une carte tirée au sort')+' vaut 0 dans toutes les mains.'; },
  garde:function(q){ return q.id&&q.id2?q.j()+' protège '+q.j2()+'. Si '+q.j2()+' finit avec le plus de points, c’est '+q.j()+' qui en prend 5.':'Un joueur en protège un autre. Si le protégé finit avec le plus de points, le garde en prend 5.'; },
  rire:'Interdit de rire ou de sourire. Chaque fois : une carte de pénalité, 3 au maximum.',
  chaises:'Au début du 3e tour de table, chacun passe toute sa main à son voisin de gauche. Pas si quelqu’un a déjà coqué.',
  coffre:function(q){ return q.j('Le joueur désigné')+' met une de ses cartes au coffre : personne ne peut la regarder, l’échanger ni la coller. Elle compte à la fin.'; },
  detective:function(q){ return 'Une fois dans la manche, '+q.j('le détective')+' demande à un joueur s’il a telle carte. L’autre dit la vérité.'; },
  empoisonne:function(q){ return 'Une fois dans la manche, '+q.j('le joueur désigné')+' donne une de ses cartes à qui il veut et en repioche une.'; },
  cameleon:function(q){ return q.id&&q.idv?'À la fin, '+q.j()+' prend le score '+(/^[aeiouàâéèêëîïôöùûü]/i.test(q.vn)?'d’':'de ')+q.v()+' à la place du sien.':q.j('Le caméléon')+' prend le score de son voisin de gauche à la place du sien.'; },
  arrondi:'Les scores de la manche sont arrondis à la dizaine : 14 devient 10, 15 devient 20.',
  mire:function(q){ return q.j('Le joueur désigné')+' est la cible : tous les pouvoirs des autres doivent tomber sur lui.'; },
  tortue:function(q){ return q.j('La tortue')+' passe son premier tour.'; },
  mulet:function(q){ return q.j('Le mulet')+' commence avec une carte de plus que les autres.'; },
  menteur:function(q){ return 'À son tour, '+q.j('le menteur')+' choisit qui lui demande « Tu jettes quoi ? » et répond vrai ou faux. Pris à mentir : une carte pour lui. Accusé à tort : une carte pour l’autre.'; },
  juge:function(q){ return q.j('Le juge')+' tranche tous les litiges de la manche. Pas de discussion.'; },
  gaucher:function(q){ return q.j('Le joueur désigné')+' joue toute la manche avec sa mauvaise main. S’il se trompe de main, il pioche une carte.'; },
  zig:function(q){ return q.j('Le gros zig')+' ne colle pas et ne fait d’accord avec personne. S’il se trompe, il pioche 2 cartes.'; },
  traitre:'Un traître caché a choisi une cible en secret. Si elle gagne la manche, il prend 10 points.',
  russe:function(q){ return 'Celui qui a '+(q.x?q.or(uneCarte(q.x)):'la carte maudite')+' en main à la fin prend 20 points.'; },
  temoin:function(q){ return q.j('Le témoin')+' annonce une valeur. Le premier qui la pose sur la défausse enlève 5 points.'; },
  aveugle1:function(q){ return q.j('L’aveugle')+' ne regarde aucune de ses cartes au départ.'; },
  feu:function(q){ return q.j('Le joueur en feu')+' enlève 10 points s’il gagne la manche. Sinon, il en prend 5.'; },
  duel:function(q){ return (q.id&&q.id2?q.j()+' contre '+q.j2()+' : celui des deux':'Deux joueurs s’affrontent : celui')+' qui finit la manche avec le plus de points en prend 5 de plus.'; },
  harissa:function(q){ return (q.x?q.or(laCarte(q.x)):'Une carte tirée au sort')+' compte double dans toutes les mains.'; },
  ambianceur:function(q){ return q.j('L’ambianceur')+' commente la manche à voix haute, comme un match de foot. S’il se tait trop longtemps, il prend 3 points.'; },
  sultan:function(q){ return q.j('Le sultan')+' impose sa loi à la table (parler avec un accent, interdit de toquer de la main droite…). Chaque infraction coûte 3 points.'; },
  melange:function(q){ return q.j('Le joueur désigné')+' regarde ses cartes, puis les mélange face cachée sans les revoir.'; },
  oeil:function(q){ return q.id&&q.idv?'Si '+q.v()+' finit la manche avec le plus de points, il en prend 5 de plus. C’est '+q.j()+' qui l’a visé.'
    :q.j('Le mauvais œil')+' vise un joueur. Si ce joueur finit la manche avec le plus de points, il en prend 5 de plus.'; },
  baraka:'Un joueur caché a la baraka : une fois dans la manche, il peut annuler un pouvoir lancé contre lui.',
  pileface:function(q){ return q.x==='Pile'?q.or('Pile')+' : le gagnant de la manche enlève 5 points.':q.x==='Face'?q.or('Face')+' : le dernier de la manche prend 5 points de plus.'
    :'Pile : le gagnant de la manche enlève 5 points. Face : le dernier en prend 5 de plus.'; },
  vendetta:function(q){ return q.id&&q.idv?q.j()+' doit faire moins de points que '+q.v()+'. Réussi : 5 points pour '+q.v()+'. Raté : 5 points pour '+q.j()+'.'
    :q.j('Le vengeur')+' vise un joueur et doit faire moins de points que lui. Réussi : 5 points pour sa cible. Raté : 5 points pour lui.'; },
  miroir:'Un joueur caché est le miroir : s’il gagne la manche, tous les autres prennent 3 points.',
  sept:'Chaque 7 vaut 17 points au décompte, même la carte de pénalité d’un coq raté.',
  quartier:function(q){ return 'Si '+q.j('le roi du quartier')+' gagne la manche, tous les autres prennent 5 points. Sinon, c’est lui qui en prend 5.'; },
  pickpocket:function(q){ return 'Une fois dans la manche, '+q.j('le pickpocket')+' prend une carte au hasard chez un voisin et lui donne une des siennes.'; },
  fantome:function(q){ return 'Aucun pouvoir ne peut viser les cartes '+q.de('du fantôme')+'. On peut quand même lui coller une carte.'; },
  chouchou:function(q){ return q.j('Le chouchou')+' regarde 3 de ses cartes au départ, au lieu de 2.'; },
  puni:function(q){ return q.j('Le puni')+' ne regarde qu’une seule de ses cartes au départ.'; },
  muet:function(q){ return q.j('Le muet')+' n’a pas le droit de parler. Il peut coquer, sans un mot. S’il parle, il pioche une carte de pénalité.'; },
  gourmand:function(q){ return q.j('Le gourmand')+' pioche 2 cartes à chaque tour, garde la plus haute et remet l’autre dans la pioche, pas au-dessus.'; },
  pacte:function(q){ return (q.id&&q.id2?q.j()+' et '+q.j2()+' sont alliés':'Deux joueurs sont alliés')+' : si l’un gagne la manche, l’autre enlève 5 points.'; },
  chantage:'Un maître chanteur caché peut, une fois, obliger un joueur à lui montrer la carte qu’il désigne.',
  de:function(q){ return Number(q.x)>0?'Le dé a fait '+q.x+' : le gagnant de la manche enlève '+q.or(2*Number(q.x)+' points')+'.':'Le gagnant de la manche enlève deux fois le chiffre du dé.'; },
  toutourien:function(q){ return q.x==='Double'?'Tous les points de la manche comptent '+q.or('double')+'.':q.x==='Normal'?'Rien ne change cette fois : les points comptent normalement.':'Si « Double » sort, tous les points de la manche comptent double.'; },
  chanson:function(q){ return q.j('Le chanteur')+' doit chanter une phrase à chaque collage. Sinon, le collage est raté.'; },
  loup:function(q){ return q.j('Le loup')+' joue seul : aucun accord, aucune aide. S’il gagne la manche tout seul, il enlève 10 points.'; },
  dj:function(q){ return q.j('Le DJ')+' choisit la musique de la manche, mais il n’a pas le droit de coquer.'; },
  avocat:function(q){ return 'Une fois dans la manche, '+q.j('l’avocat')+' peut annuler le collage d’un autre joueur. La carte revient à son propriétaire, sans pénalité.'; },
  sequestre:function(q){ return q.j('Le séquestré')+' ne peut rien coller, et personne ne peut coller ses cartes.'; },
  mainsac:function(q){ return q.j('Le joueur pris')+' joue avec une de ses cartes retournée, visible de tous. C’est lui qui choisit laquelle.'; },
  pigeon:function(q){ return q.j('Le pigeon')+' paie ses pénalités en double (cartes, coq raté). Mais s’il gagne la manche, il enlève 10 points.'; }
};
/* « une dame », « un 7 », « l'étoile »… */
function uneCarte(v){ var m=String(v).toLowerCase(); return (m==='dame'||m==='étoile'?'une ':'un ')+m; }
function laCarte(v){ var m=String(v).toLowerCase(); return m==='as'||m==='étoile'?'L’'+m:(m==='dame'?'La ':'Le ')+m; }
/* le texte d'un pouvoir, avec les prénoms et les cartes tirés pour cette manche.
   Les pouvoirs secrets (traître, baraka, miroir, chantage) ne nomment jamais personne. */
function ditDe(cle,p,jf){
  var r=regleDe(cle), d=DITS[cle]; if(!r) return '';
  var fin=function(t){ return t.replace(/ ([:;!?»])/g,'\u00a0$1').replace(/« /g,'«\u00a0'); };
  if(d===undefined) return fin(esc(r.regle));
  if(typeof d==='string') return fin(d);
  var t=p&&p.regles?(tirsDe(p)||{}):{}, T=TIRS[cle]||{}, carte=T.carte===true, id2=T.paire?t[T.paire]:null, idv=T.victime?t[T.victime]:null;
  var nom=function(id,sinon){ var j=id&&jf?jf(id):null; return j?'<i style="color:'+j.couleur+'">'+esc(j.nom)+'</i>':(sinon||'?'); };
  var qc=p&&p.regles?quiClassement(p).filter(function(x){ return x.k===cle; })[0]:null, jv=idv&&jf?jf(idv):null;
  return fin(d({q:qc?qc.q.map(function(id){ return nom(id)+(qc.v?' : '+esc(qc.v[id]):''); }):[], duo:!!(p&&p.regles&&!p.fait&&encoreEnJeu(p,D.limite).length===2), vn:jv?jv.nom:'',
    m:((p&&p.manches)||[]).length+1, x:carte?t[cle]:null, id:carte?null:t[cle], id2:id2, idv:idv,
    d:cle==='derby'&&p?duoDerby(p).map(function(id){ return nom(id); }):[], dort:cle==='derby'&&p?derbyDort(p):'',
    j:function(s){ return nom(carte?null:t[cle],s); }, j2:function(s){ return nom(id2,s); }, v:function(s){ return nom(idv,s); },
    de:function(s){ var j=t[cle]&&jf?jf(t[cle]):null; return j?(/^[aeiouàâéèêëîïôöùûü]/i.test(j.nom)?'d’':'de ')+nom(t[cle]):s; },
    or:function(x){ return '<i class="or">'+esc(x)+'</i>'; }}));
}

/* ---------- l'ouverture ----------
   Une seule bulle à la fois. La carte ouverte au doigt porte la classe « ouv » : elle part
   avec la page dans le Direct, et l'autre écran ouvre la sienne au même endroit. */
var ENC={fixe:null,survol:null,muet:null,dist:null,cle:null,el:null,min:null,t:0,gauche:0};
function encTable(){ return document.querySelector('#modale #tb'); }
function encCarte(cle){ var tb=encTable(), r=null; if(tb&&cle) tb.querySelectorAll('[data-enc]').forEach(function(x){ if(!r&&x.getAttribute('data-enc')===cle) r=x; }); return r; }
function encOuv(cle){ return ENC.fixe===cle?' ouv':''; }
function encAttr(cle,emo,titre){ return ' data-enc="'+esc(cle)+'" data-e="'+esc(emo)+'" data-t="'+esc(titre)+'" aria-expanded="'+(ENC.fixe===cle)+'"'; }
function encRetirer(sec){
  var x=ENC.el; ENC.el=null; ENC.cle=null; if(!x) return;
  if(sec){ x.remove(); return; } x.classList.add('part'); setTimeout(function(){ x.remove(); },150);
}
function encHTML(c){
  var q=c.querySelector('.tbi-qn,.tbi-qh'), r=c.querySelector('.tbi-rg');
  return '<span class="enc-h"><span class="enc-e">'+esc(c.getAttribute('data-e')||'')+'</span><span class="enc-n"><b>'+esc(c.getAttribute('data-t')||'')+'</b>'
    +(q?'<span class="enc-q">'+q.innerHTML+'</span>':'')+'</span></span><span class="enc-d">'+(r?r.innerHTML:'')+'</span><span class="enc-x" aria-hidden="true">\u2715</span>';
}
/* sa place : sur la carte, un peu plus grande, jamais hors de l'écran */
function encPlacer(c,x){
  var R=c.getBoundingClientRect(), W=window.innerWidth, H=window.innerHeight, tel=W<700||H<=520, bord=tel?10:14, puce=!c.classList.contains('tbi-p'), g=tel||puce?0:12;
  var mini=tel?Math.min(340,W-2*bord):Math.max(340,Math.min(560,W*.24)), w=Math.min(W-2*bord,Math.max(R.width+2*g,mini)), gx=function(v,a,b){ return Math.max(a,Math.min(b,v)); };
  var gauche=gx(tel?R.left:R.left+R.width/2-w/2,bord,W-bord-w), marge=R.left-gauche;
  /* le titre ne bouge pas quand la carte s'ouvre : il garde sa place sous les yeux */
  var cs=getComputedStyle(c), pl=parseFloat(cs.paddingLeft)||16;
  x.style.setProperty('--pl',(!puce&&marge>=0&&marge<=30?marge+pl:18)+'px'); x.style.width=Math.round(w)+'px'; x.style.left=Math.round(gauche)+'px';
  var haut=Math.max(8,R.top-(tel||puce?0:8)), mh=puce?0:Math.round(R.bottom-haut+(tel?0:8)), h, z=[1.4,1.3,1.2,1.1,1];
  /* un texte court s'écrit plus gros, tant qu'il tient dans la hauteur de la carte */
  x.style.minHeight=''; for(var i=0;i<z.length;i++){ x.style.setProperty('--z',z[i]); h=x.offsetHeight; if(z[i]===1||(!tel&&h<=Math.max(mh,150))) break; }
  x.style.minHeight=mh?mh+'px':''; h=x.offsetHeight; if(haut+h>H-8) haut=Math.max(8,H-8-h); x.style.top=Math.round(haut)+'px';
  x.style.setProperty('--pt',(!puce&&R.top-haut>=0&&R.top-haut<=12?R.top-haut:0)+'px');
  return 'inset('+[R.top-haut,gauche+w-R.right,haut+h-R.bottom,R.left-gauche].map(function(v){ return Math.max(0,Math.round(v))+'px'; }).join(' ')+' round 16px)';
}
/* affiche ce qui doit l'être : la carte sous la souris, sinon celle qu'on a ouverte */
function encMaj(neuf){
  var cle=ENC.survol&&encCarte(ENC.survol)?ENC.survol:ENC.fixe, c=encCarte(cle);
  document.querySelectorAll('#modale #tb [data-enc]').forEach(function(b){ var o=b.getAttribute('data-enc')===ENC.fixe; if(b.classList.contains('ouv')!==o) b.classList.toggle('ouv',o); if(b.getAttribute('aria-expanded')!==String(o)) b.setAttribute('aria-expanded',String(o)); });
  if(!c||typeof c.getBoundingClientRect!=='function'||!c.getBoundingClientRect().width){ encRetirer(!encTable()); return; }
  var x=ENC.el, html=encHTML(c), meme=x&&ENC.cle===cle, anime=!meme&&!neuf;
  if(x&&!meme){ x.remove(); x=null; }
  if(!x){ x=document.createElement('div'); x.id='enc'; x.setAttribute('role','status'); document.body.appendChild(x); }
  if(x._h!==html){ x._h=html; x.innerHTML=html; }
  var fixe=cle===ENC.fixe; x.className='enc'+(encTable().classList.contains('ok3d')?' enc-3d':'')+(fixe?' fixe':'')+(c.classList.contains('tbi-p')?'':' puce');
  x.style.setProperty('--c',c.style.getPropertyValue('--c')||'#F5B841'); ENC.el=x; ENC.cle=cle;
  var de=encPlacer(c,x); if(anime){ ENC.t=Date.now(); x.style.transition='none'; x.style.clipPath=de; x.getBoundingClientRect(); x.style.transition=''; } x.style.clipPath='';
}
function encFixer(cle){ if(ENC.fixe===cle) return; ENC.fixe=cle; if(!cle){ ENC.muet=ENC.survol; ENC.survol=null; } encMaj(); }
function encSurvoler(cle){
  if(cle===null) ENC.muet=null; if(cle&&cle===ENC.muet) return; if(cle===ENC.survol) return; clearTimeout(ENC.min);
  /* on laisse un court instant : traverser la bande à la souris n'ouvre pas tout au passage */
  ENC.min=setTimeout(function(){ if(ENC.survol===cle) return; ENC.survol=cle; encMaj(); },cle?(ENC.el?40:110):90);
}
/* Échap ferme d'abord la bulle ; renvoie vrai si elle était ouverte */
function encFermer(){ if(!ENC.el) return false; clearTimeout(ENC.min); ENC.muet=ENC.survol; ENC.fixe=null; ENC.survol=null; encMaj(); return true; }
if(typeof document!=='undefined'&&document.addEventListener){
  var encCible=function(e){ return e.target&&e.target.closest?e.target.closest('#modale #tb [data-enc]'):null; };
  document.addEventListener('pointerover',function(e){ if(e.pointerType!=='mouse'||!encTable()) return; if(e.target.closest&&e.target.closest('#enc')) return; var c=encCible(e); encSurvoler(c?c.getAttribute('data-enc'):null); });
  document.addEventListener('pointerout',function(e){ if(e.pointerType==='mouse'&&!e.relatedTarget&&ENC.survol) encSurvoler(null); });
  document.addEventListener('focusin',function(e){ var c=encCible(e); if(c&&c.matches(':focus-visible')) encSurvoler(c.getAttribute('data-enc')); });
  document.addEventListener('focusout',function(e){ if(encCible(e)&&ENC.survol) encSurvoler(null); });
  document.addEventListener('click',function(e){
    if(!encTable()) return; var x=e.target.closest&&e.target.closest('#enc'), c=encCible(e);
    if(!x&&!c){ if(ENC.fixe) encFixer(null); return; }
    if(c&&e.detail>0&&c.blur) c.blur();   /* à la souris, on rend la main au clavier (Espace) */
    try{ retour('clic'); }catch(er){} var cle=x?ENC.cle:c.getAttribute('data-enc'); clearTimeout(ENC.min); if(ENC.fixe===cle){ encFixer(null); ENC.muet=cle; } else encFixer(cle);
  });
  document.addEventListener('scroll',function(e){ var t=e.target; if(!t||!t.classList) return; if(t.classList.contains('tb-cote')) ENC.gauche=t.scrollLeft; else if(t.id!=='tb') return;
    if(ENC.el&&Date.now()-ENC.t>350){ ENC.survol=null; ENC.fixe=null; encMaj(); } },true);
  window.addEventListener('resize',function(){ if(ENC.el) encMaj(true); });
  setTimeout(function(){ var m=document.getElementById('modale'); if(m&&typeof MutationObserver!=='undefined') new MutationObserver(encSuivre).observe(m,{childList:true}); },0);
}
/* la page sous l'encadré vient de changer (en Direct, sync.js l'appelle après chaque message) */
function encSuivre(){
  var tb=encTable(); if(!tb){ if(ENC.el||ENC.fixe||ENC.survol||ENC.gauche){ clearTimeout(ENC.min); ENC.fixe=ENC.survol=ENC.muet=ENC.dist=null; ENC.gauche=0; encRetirer(true); } return; }
  var bande=tb.querySelector('.tb-cote'); if(bande&&ENC.gauche&&bande.scrollLeft!==ENC.gauche) bande.scrollLeft=ENC.gauche;
  /* en Direct : ce que l'autre appareil ouvre ou ferme s'ouvre ou se ferme ici aussi */
  if(typeof MIROIR!=='undefined'&&MIROIR.actif){ var o=tb.querySelector('[data-enc].ouv'), d=o?o.getAttribute('data-enc'):null; if(d!==ENC.dist){ ENC.dist=d; ENC.fixe=d; if(ENC.cle!==d) { encMaj(); return; } } }
  if(ENC.fixe||ENC.survol) encMaj(true);
}
window.__ENC__={etat:function(){ return {fixe:ENC.fixe,survol:ENC.survol,cle:ENC.cle}; }, dits:DITS, dit:ditDe};
