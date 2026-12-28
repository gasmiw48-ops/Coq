/* ============================================================
   LE GUIDE : une barre de recherche et trois catégories
   Règles, Modes de jeu, Paperasse. Une page par sujet. La recherche lit toutes les pages
   (chaque règle, pouvoir, fruit, carte, badge, réglage) et donne la réponse directement.
   ============================================================ */
var GUIDE_CATS=[
  {cle:'regles',  titre:'Règles',        bref:'Tout pour jouer une manche.'},
  {cle:'modes',   titre:'Modes de jeu',  bref:'Championnat, folklore, en ligne…'},
  {cle:'papiers', titre:'Paperasse',     bref:'Sauvegarde, appareils, statistiques.'}
];
/* mots : ce qu'on pourrait taper pour tomber dessus */
var GUIDE_SECTIONS=[
  {cat:'regles', cle:'regles',  emo:'\u{1F0CF}', c:'#FF3BD1', titre:'Règles du jeu', bref:'Les cartes, leurs valeurs, leurs pouvoirs, le collage et les interdits.', mots:'cartes valeur pouvoir manche but comment jouer debut'},
  {cat:'regles', cle:'coq',     emo:'\u{1F413}', c:'#FF3BD1', titre:'Le coq', bref:'Quand coquer, ce qu’on gagne, ce qu’on risque.', mots:'coquer toquer toc dernier tour rate reussi'},
  {cat:'regles', cle:'des',     emo:'\u{1F3B0}', c:'#FF8A3B', titre:'Tirage au sort', bref:'Qui commence, qui distribue.', mots:'hasard roles commence distribue machine sous'},
  {cat:'regles', cle:'jouer',   emo:'\u{1F3AE}', c:'#3BF3FF', titre:'Noter une partie', bref:'Tu notes les points de chaque manche. L’app fait tout le reste.', mots:'score points dicter annuler corriger erreur'},
  {cat:'regles', cle:'litiges', emo:'\u2696\uFE0F', c:'#FFD23F', titre:'Litiges', bref:'Les disputes les plus courantes, déjà tranchées.', mots:'dispute desaccord arbitre erreur triche'},

  {cat:'modes', cle:'champ',   emo:'\u{1F3C6}', c:'#FFD23F', titre:'Championnat', bref:'Des journées, des points, un classement.', mots:'points journee saison classement bonus finale egalite'},
  {cat:'modes', cle:'libre',   emo:'\u{1F0CF}', c:'#FF8A3B', titre:'Partie libre', bref:'Une partie pour le plaisir, hors championnat.', mots:'rapide sans tirage amis'},
  {cat:'modes', cle:'roue',    emo:'\u{1F3A1}', c:'#FF3B8E', titre:'Folklore', bref:'La roue, la machine et tous les pouvoirs.', mots:'roue machine pouvoir chaos total relancer'},
  {cat:'modes', cle:'fruits',  emo:'\u{1F348}', c:'#2DF5C3', titre:'Fruits défendus', bref:'Des pouvoirs secrets à garder pour soi.', mots:'fruit demon secret piocher carte'},
  {cat:'modes', cle:'secrets', emo:'\u{1F3AD}', c:'#FF3B5C', titre:'Rôles secrets', bref:'Un handicap caché, un remède pour s’en sortir.', mots:'role undercover handicap remede'},
  {cat:'modes', cle:'tournoi', emo:'⚔️', c:'#FF8A3B', titre:'Tournoi', bref:'Des tables, des qualifiés, une finale. En une soirée.', mots:'table qualifie podium'},
  {cat:'modes', cle:'enligne', emo:'\u{1F310}', c:'#5BE37A', titre:'Jeu en ligne', bref:'Chacun sur son téléphone, à la même table.', mots:'internet distance code inviter appel vocal chat'},
  {cat:'modes', cle:'direct',  emo:'\u{1F4FA}', c:'#3BF3FF', titre:'Mode table et chrono', bref:'L’écran posé au milieu : scores, pouvoirs, arbitre.', mots:'3d ecran chrono temps arbitre bruit sonnette toc grand bouton jauge'},

  {cat:'papiers', cle:'donnees', emo:'\u{1F4BE}', c:'#8AF0FF', titre:'Sauvegarde et championnats', bref:'Plusieurs championnats, sauvegardés tout seuls.', mots:'sauver backup perdu restaurer copie fichier code bande profil disparu retrouver lien'},
  {cat:'papiers', cle:'relier',  emo:'\u{1F4E1}', c:'#8AF0FF', titre:'Téléphone et PC', bref:'Noter sur l’un, afficher sur l’autre.', mots:'synchro ordi ordinateur ecran direct freeze son code relier'},
  {cat:'papiers', cle:'stats',   emo:'\u{1F4CA}', c:'#8AF0FF', titre:'Ce qui est compté', bref:'Tout se déduit des manches, sans rien ressaisir.', mots:'statistiques moyenne record'},
  {cat:'papiers', cle:'trophees',emo:'\u{1F451}', c:'#8AF0FF', titre:'Trophées, badges et niveaux', bref:'Ce qui se gagne, et comment.', mots:'xp niveau experience succes titre profil note bareme fin de partie gain'},
  {cat:'papiers', cle:'options', emo:'⚙️', c:'#8AF0FF', titre:'Réglages et installation', bref:'L’app sur l’écran d’accueil, les sons, la 3D.', mots:'installer application iphone android parametres option theme'}
];
var guidePage=null, guideQ='', guideCible=null, guideHaut=0, guideTon='tout';
function guideSec(cle){ for(var i=0;i<GUIDE_SECTIONS.length;i++) if(GUIDE_SECTIONS[i].cle===cle) return GUIDE_SECTIONS[i]; return null; }
function guideCorps(cle){
  return ({regles:guideRegles,coq:guideCoq,des:guideDes,jouer:guideJouer,litiges:guideLitiges,champ:guideChampionnat,libre:guideLibre,roue:guideRoue,fruits:guideFruits,secrets:guideSecrets,
    tournoi:guideTournoi,enligne:guideEnLigne,direct:guideDirect,donnees:guideDonnees,relier:guideRelier,stats:guideStats,trophees:guideTrophees,options:guideOptions})[cle]();
}
function vueGuide(){
  return '<div class="gs-tete"><div class="gs-q"><span aria-hidden="true">\u{1F50E}</span>'
      +'<input id="gs-q" type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Cherche une règle, un pouvoir…" aria-label="Chercher dans le guide" value="'+esc(guideQ)+'">'
      +'<button class="gs-x" data-gs-vider="1" aria-label="Effacer"'+(guideQ?'':' hidden')+'>\u2715</button></div></div>'
    +'<div id="gs-zone">'+guideZone()+'</div>';
}
function guideZone(){ return guideQ.trim()?guideResultats():guidePage?guideUnePage():guideAccueil(); }
function guideAccueil(){
  return GUIDE_CATS.map(function(c){
    var L=GUIDE_SECTIONS.filter(function(s){ return s.cat===c.cle; }), h='<section class="gs-cat '+c.cle+'"><h3>'+c.titre+'</h3><p>'+c.bref+'</p>';
    if(c.cle==='papiers') return h+'<div class="gs-liste">'+L.map(function(s){ return '<button data-gs-page="'+s.cle+'"><span class="gs-e">'+s.emo+'</span><span><b>'+s.titre+'</b><small>'+s.bref+'</small></span><i>\u203A</i></button>'; }).join('')+'</div></section>';
    return h+'<div class="gs-tuiles">'+L.map(function(s,i){ var g=c.cle==='regles'&&!i; return '<button class="gs-t'+(g?' grande':'')+'" data-gs-page="'+s.cle+'" style="--c:'+s.c+'"><span class="gs-e">'+s.emo+'</span><span><b>'+s.titre+'</b>'+(g?'<small>'+s.bref+'</small>':'')+'</span></button>'; }).join('')+'</div></section>';
  }).join('');
}
function guideUnePage(){
  var s=guideSec(guidePage); if(!s) return guideAccueil(); var c=GUIDE_CATS.filter(function(x){ return x.cle===s.cat; })[0], L=GUIDE_SECTIONS.filter(function(x){ return x.cat===s.cat; }), n=L[(L.indexOf(s)+1)%L.length];
  return '<div class="gs-page" style="--c:'+s.c+'"><button class="gs-r" data-gs-page="">\u2039 Guide</button><div class="gs-pt"><span class="gs-e">'+s.emo+'</span><div><b>'+s.titre+'</b><p>'+s.bref+'</p></div></div>'
    +'<div class="gd-corps" id="gs-corps">'+guideCorps(s.cle)+'</div>'
    +'<button class="gs-suite" data-gs-page="'+n.cle+'"><small>Ensuite dans '+c.titre+'</small><b>'+n.emo+' '+n.titre+'</b></button></div>';
}

/* ---------- la recherche ----------
   Sans accents, tolère les fautes de frappe, comprend « coller » pour « collage ». */
var GS_UNITES='.gd-et,.gd-regles>div,.gr-regle,.gc,.gr-l,.gd-tr,.gd-bd,.gd-role,.gd-col,.gd-note,.gd-ex,.gd-ch,.gr-interdit>div';
var GS_VIDES=' le la les l de du des d un une et ou a au aux en on je j tu t il ils elle elles nous vous qui que quoi qu est es ce c s se sa son ses mon ma mes ton ta tes leur pour par sur dans avec sans comment combien pourquoi peut peux faire fait font y ne n pas quel quelle quels vaut valent sert servir veut dire quand si marche ca cela ';
var GS_SYN={xp:'niveau',experience:'xp niveau',level:'niveau',profil:'joueur',disparu:'perdu retrouver',ordi:'pc ordinateur',ordinateur:'pc',pc:'ordinateur',tel:'telephone',portable:'telephone',bruit:'son signal',son:'bruit',micro:'dicter signal',sauver:'sauvegarde',backup:'sauvegarde',gagner:'vainqueur victoire gagnant',perdre:'elimine dernier',mort:'elimine',eliminer:'elimine',xp:'niveau',level:'niveau',niveau:'xp',temps:'chrono',minuteur:'chrono',timer:'chrono',horloge:'chrono',internet:'ligne',online:'ligne',distance:'ligne',synchro:'relier synchro',synchroniser:'relier',score:'points',egal:'egalite',tricher:'interdit litige',triche:'interdit litige',regarder:'voir regarde',voir:'regarde',star:'etoile',reine:'dame',ace:'as',toquer:'toc coquer',taper:'toquer',cogner:'toquer',installer:'installation',appli:'app',application:'app',annuler:'annuler',corriger:'annuler erreur',photo:'photos',musique:'dj son',parler:'silence muet appel',demon:'fruit',fruit:'fruits'};
var GS={ix:null,mots:null};
function gsNorm(t){ return String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/[^a-z0-9+−-]+/g,' ').replace(/ [-+−]+ /g,' ').trim(); }
function gsRacine(w){ var r=w.replace(/(issements?|issages?|ements?|ages?|ations?|ees?|er|ez|ent|es|e|s|x)$/,''); return r.length>=3?r:w; }
/* nombre de fautes entre deux mots, au plus « max » */
function gsFautes(a,b,max){
  if(Math.abs(a.length-b.length)>max) return 9; var p=[],q,i,j,av=null; for(j=0;j<=b.length;j++) p[j]=j;
  for(i=1;i<=a.length;i++){ q=[i]; var m=i; for(j=1;j<=b.length;j++){ q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1)); if(av&&i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1]) q[j]=Math.min(q[j],av[j-2]+1); m=Math.min(m,q[j]); } if(m>max) return 9; av=p; p=q; }
  return p[b.length];
}
function gsNote(q,w){
  if(q===w) return 1; var rq=gsRacine(q), rw=gsRacine(w); if(rq===rw) return .93; if(q.length>=2&&w.indexOf(q)===0) return .84;
  var f=q.length>=4&&w.length>=4&&!/^\d/.test(q)?gsFautes(q,w,q.length>=7?2:1):9; if(f===1) return q.length>=5?.78:.62;
  if(rq.length>=3&&rw.length>=3&&((rw.indexOf(rq)===0&&rw.length-rq.length<=3)||(rq.indexOf(rw)===0&&rq.length-rw.length<=(rw.length>=5?3:1)))) return .7; return f===2?.5:0;
}
function gsUnites(el){ return Array.prototype.slice.call(el.querySelectorAll(GS_UNITES)); }
/* une entrée par morceau de guide : son titre, son texte, sa page et sa place dans la page */
function gsIndex(){
  if(GS.ix) return GS.ix; var ix=[], ton=guideTon; guideTon='tout';
  GUIDE_SECTIONS.forEach(function(s){
    ix.push({s:s,n:-1,t:s.titre,x:s.bref+' '+s.mots,h:null}); var d=document.createElement('div'); try{ d.innerHTML=guideCorps(s.cle); }catch(e){ return; }
    var sous='', num=0; d.querySelectorAll('.gd-sst,'+GS_UNITES).forEach(function(u){
      if(u.classList.contains('gd-sst')){ sous=u.textContent; return; } var n=num++, b=u.querySelector('.grl-n')||u.querySelector('.gc-h b')||u.querySelector('.grr-t')||u.querySelector('.gd-colt')||u.querySelector('b'), note=u.classList.contains('gd-note')||u.classList.contains('gd-ch'), t=(note?(sous||s.titre):b?b.textContent:sous||s.titre).trim();
      if(u.classList.contains('gd-ex')) t=(sous||s.titre)+' : exemple'; ix.push({s:s,n:n,t:t.replace(/\.$/,''),g:sous,x:u.textContent,h:u.outerHTML,m:u.getAttribute('data-mots')||''}); }); });
  guideTon=ton; var voc={}; ix.forEach(function(e){ e.wt=gsNorm(e.t).split(' '); e.wx=gsNorm(e.x+' '+(e.g||'')).split(' '); e.wm=gsNorm(e.n<0?e.s.mots:e.m).split(' '); e.wt.concat(e.wx,e.wm).forEach(function(w){ voc[w]=1; }); });
  GS.ix=ix; GS.mots=Object.keys(voc).filter(Boolean); return ix;
}
function gsChercher(texte){
  var ix=gsIndex(), brut=gsNorm(texte), tous=brut.split(' ').filter(Boolean), q=tous.filter(function(w){ return GS_VIDES.indexOf(' '+w+' ')<0; }); if(!q.length) q=tous; if(!q.length) return {l:[],vu:{}};
  var vu={}, P=q.map(function(w){ var m={}, plus=(GS_SYN[w]||GS_SYN[gsRacine(w)]||'').split(' ').filter(Boolean); GS.mots.forEach(function(v){ var n=gsNote(w,v); plus.forEach(function(s){ n=Math.max(n,gsNote(s,v)*.8); }); if(n>=.45) m[v]=n; }); return m; });
  /* un mot trouvé tel quel fait taire ses voisins mal orthographiés */
  P.forEach(function(m){ var mx=0, k; for(k in m) mx=Math.max(mx,m[k]); for(k in m) if(mx>=.84&&m[k]<.7) delete m[k]; else vu[k]=1; });
  var l=[]; ix.forEach(function(e){ var pts=0, nb=0; P.forEach(function(m){ var a=0,b=0; e.wt.forEach(function(w){ if(m[w]>a) a=m[w]; }); e.wx.forEach(function(w){ if(m[w]>b) b=m[w]; }); var k=0; e.wm.forEach(function(w){ if(m[w]>k) k=m[w]; }); var v=Math.max(a*3,b,k*1.8); if(v){ nb++; pts+=v; } }); if(!nb) return;
    /* le titre exact d'abord, les règles avant le reste, les badges en dernier */
    var nt=e.wt.filter(function(w){ return GS_VIDES.indexOf(' '+w+' ')<0; }).join(' '); if(nt===q.join(' ')) pts+=3; else if(brut.length>3&&gsNorm(e.t).indexOf(brut)>=0) pts+=1.5; else if(brut.length>5&&gsNorm(e.x).indexOf(brut)>=0) pts+=1;
    pts+=e.s.cat==='regles'?1.2:e.s.cat==='modes'?.5:0; if(e.h&&/^<div class="gd-(bd|tr)/.test(e.h)) pts*=.6; if(e.h&&e.h.indexOf('<div class="gc')===0) pts+=.8; if(e.n<0) pts+=e.wt.some(function(w){ return P.some(function(m){ return m[w]>=.84; }); })?.6:-1.2;
    l.push({e:e,nb:nb,p:pts-Math.min(.5,e.x.length/1600)}); });
  l.sort(function(a,b){ return b.nb-a.nb||b.p-a.p; }); var mx=l.length?l[0].nb:0; if(mx===q.length) l=l.filter(function(r){ return r.nb===mx; }); var h=l.length?l[0].p/l[0].nb:0; l=l.filter(function(r){ return r.p/r.nb>=h*.3; });
  return {l:l,vu:vu};
}
/* surligne les mots trouvés, sans toucher aux balises */
function gsMarquer(el,vu){
  var W=document.createTreeWalker(el,NodeFilter.SHOW_TEXT), T=[], n; while((n=W.nextNode())) T.push(n);
  T.forEach(function(x){ var m=x.nodeValue.split(/([\s’'.,;:!?«»()\/]+)/), oui=false, f=document.createDocumentFragment(); m.forEach(function(p){ if(p&&vu[gsNorm(p)]){ var k=document.createElement('mark'); k.textContent=p; f.appendChild(k); oui=true; } else f.appendChild(document.createTextNode(p)); }); if(oui) x.parentNode.replaceChild(f,x); });
}
function guideResultats(){
  var r=gsChercher(guideQ), max=14; if(!r.l.length) return '<div class="gs-rien"><b>Rien pour « '+esc(guideQ.trim())+' »</b><p>Essaie avec un seul mot, par exemple :</p><div>'+['collage','étoile','coq raté','égalité','chrono','sauvegarde'].map(function(w){ return '<button data-gs-mot="'+w+'">'+w+'</button>'; }).join('')+'</div></div>';
  return '<p class="gs-nb" role="status">'+(r.l.length>max?'Les '+max+' meilleures réponses sur '+r.l.length:r.l.length+' réponse'+(r.l.length>1?'s':''))+'</p>'+r.l.slice(0,max).map(function(x){ var e=x.e, c=GUIDE_CATS.filter(function(k){ return k.cle===e.s.cat; })[0];
    if(e.n<0) return '<button class="gs-res page" data-gs-page="'+e.s.cle+'" style="--c:'+e.s.c+'"><span class="gs-e">'+e.s.emo+'</span><span><b>'+esc(e.t)+'</b><small>'+e.s.bref+'</small></span><i>\u203A</i></button>';
    return '<div class="gs-res" style="--c:'+e.s.c+'"><div class="gs-ou"><span>'+c.titre+' \u203A '+e.s.titre+(e.g&&e.g!==e.t?' \u203A '+esc(e.g):'')+'</span><button data-gs-page="'+e.s.cle+'" data-gs-n="'+e.n+'">Voir la page</button></div><div class="gs-rep">'+e.h+'</div></div>'; }).join('');
}
function guideRafraichir(){
  var z=document.getElementById('gs-zone'); if(!z) return; z.innerHTML=guideZone(); var x=document.querySelector('.gs-x'); if(x) x.hidden=!guideQ;
  if(guideQ.trim()){ var vu=gsChercher(guideQ).vu; z.querySelectorAll('.gs-rep,.gs-res.page b,.gs-res.page small').forEach(function(b){ gsMarquer(b,vu); }); } brancherGuide();
}
function guideAller(cle,n){
  var i=document.getElementById('gs-q'); if(i) i.blur(); if(!guidePage&&!guideQ) guideHaut=window.scrollY; var retourAcc=!cle; guidePage=cle||null; guideQ=''; guideTon='tout'; if(i) i.value=''; guideRafraichir();
  if(retourAcc){ window.scrollTo(0,guideHaut||0); return; } var c=document.getElementById('gs-corps'), u=c&&n>=0?gsUnites(c)[n]:null;
  if(u){ var y=u.getBoundingClientRect().top+window.scrollY-140; window.scrollTo(0,Math.max(0,y)); u.classList.add('gs-ici'); setTimeout(function(){ u.classList.remove('gs-ici'); },2600); } else window.scrollTo(0,0);
}
function brancherGuide(){
  document.querySelectorAll('[data-gton]').forEach(function(b){ b.onclick=function(){ guideTon=b.getAttribute('data-gton'); retour('choix'); var y=window.scrollY; guideRafraichir(); window.scrollTo(0,y); }; });
  document.querySelectorAll('#gs-zone [data-vue]').forEach(function(b){ if(!b.onclick) b.onclick=function(){ vue=b.getAttribute('data-vue'); retour('clic'); render(); window.scrollTo(0,0); }; });
  if(guideQ.trim()&&!document.querySelector('#gs-zone mark')){ var vu=gsChercher(guideQ).vu; document.querySelectorAll('.gs-rep,.gs-res.page b,.gs-res.page small').forEach(function(b){ gsMarquer(b,vu); }); }
}
if(typeof document!=='undefined'&&document.addEventListener){
  document.addEventListener('input',function(e){ if(e.target&&e.target.id==='gs-q'){ guideQ=e.target.value; guideRafraichir(); if(window.scrollY>10) window.scrollTo(0,0); } });
  document.addEventListener('keydown',function(e){ var i=document.getElementById('gs-q'); if(!i) return;
    if(e.target===i){ if(e.key==='Enter'){ e.preventDefault(); i.blur(); } if(e.key==='Escape'){ e.preventDefault(); guideQ=''; i.value=''; guideRafraichir(); } }
    else if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test((e.target&&e.target.tagName)||'')&&!document.querySelector('#modale .ov')){ e.preventDefault(); i.focus(); i.select(); } });
  document.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('[data-gs-page],[data-gs-vider],[data-gs-mot]'); if(!b) return; try{ retour('clic'); }catch(x){}
    if(b.hasAttribute('data-gs-vider')||b.hasAttribute('data-gs-mot')){ guideQ=b.getAttribute('data-gs-mot')||''; var i=document.getElementById('gs-q'); if(i){ i.value=guideQ; if(!guideQ) i.focus(); } guideRafraichir(); return; }
    guideAller(b.getAttribute('data-gs-page'),b.hasAttribute('data-gs-n')?Number(b.getAttribute('data-gs-n')):-1); });
}

/* ---------- les pages nouvelles ---------- */
function gPuces(l){ return '<div class="gd-regles">'+l.map(function(x){ return '<div'+(x[3]?' data-mots="'+x[3]+'"':'')+'>'+x[0]+' <span><b>'+x[1]+'.</b> '+x[2]+'</span></div>'; }).join('')+'</div>'; }
function guideLitiges(){
  return LITIGES.map(function(l){ return '<div class="gr-regle ok"><div class="grr-t">'+l[0]+' '+esc(l[1])+'</div><p>'+esc(l[2])+'</p></div>'; }).join('')
    +gNote('La même liste est dans <b>Arbitre</b> pendant la partie : touche un cas, la décision s’affiche en grand pour toute la table.');
}
function guideChampionnat(){
  return '<div class="gd-ets">'+gEtape(1,'Une journée, deux parties','Menu → <b>Championnat</b>. Tu choisis qui joue, l’app sait quelle journée et quelle partie c’est.')
      +gEtape(2,'Les points','Le vainqueur et le finaliste marquent. Le <b>finaliste</b>, c’est le dernier éliminé.')
      +gEtape(3,'Le classement','Il bouge après chaque partie. La journée est gagnée par celui qui marque le plus de points sur ses deux parties.')+'</div>'
    +'<div class="gd-sst">Les points du championnat</div>'+guidePoints()
    +'<div class="gd-sst">La saison</div>'
    +gPuces([['\u{1F4C5}','Date de fin','Fixe-la en haut du classement : un compte à rebours se lance. À la fin, la cérémonie de clôture donne le podium, et une nouvelle saison repart de zéro.'],
      ['\u{1F389}','Soirées','Donne une date et un lieu, invite tes amis avec un lien, et vois qui vient.'],
      ['\u{1F94A}','Face-à-face','Choisis deux joueurs : qui bat l’autre, et de combien.']]);
}
function guideLibre(){
  return '<div class="gd-ets">'+gEtape(1,'Choisis qui joue','Onglet <b>Libre</b>. Touche les joueurs, ou ajoute un invité.')
      +gEtape(2,'Choisis la limite','50, 100, 150 ou 200 points avant d’être éliminé.')
      +gEtape(3,'Lance','Avec le tirage au sort, ou « Commencer sans tirage » pour y aller tout de suite.')+'</div>'
    +gNote('Elle ne touche pas au championnat. Elle a son propre classement et son historique, et elle donne de l’XP comme les autres.')
    +gPuces([['\u{1F3A4}','Dicter les scores','Touche le micro et dis « Wass 12, Momo 0, coq Samy ».','voix parler vocal'],['\u{1F4FA}','Mode table','Le bouton est sur l’écran de la partie, comme partout.']]);
}
function guideFruits(){
  return '<div class="gd-ets">'+gEtape(1,'Active-les','Onglet <b>Folklore</b> → <b>Fruits défendus</b>, avant de lancer la partie.')
      +gEtape(2,'Chacun pioche','Une carte parmi quatre, à l’abri des regards : deux cachent un fruit. Tu peux en avoir un, ou rien.')
      +gEtape(3,'Garde le secret','Personne ne sait ce que tu as. « Revoir mon fruit » te le montre à toi seul.')
      +gEtape(4,'Utilise-le','« Utiliser mon fruit » au bon moment : il se dévoile à toute la table. Chaque fruit sert 1, 2 ou 3 fois.')+'</div>'
    +'<div class="gd-sst">Les '+FRUITS.length+' fruits</div><div class="grs">'+FRUITS.map(function(f){ return '<div class="gr-l" style="--c:'+((f.d&&(f.d.lueur||f.d.c1))||'#2DF5C3')+'"><div class="grl-h"><span class="grl-e">'+f.emo+'</span><span class="grl-n">'+esc(f.nom)+'</span><span class="grl-t">'+f.util+' fois</span></div><p class="grl-r">'+esc(f.pouvoir)+'</p></div>'; }).join('')+'</div>';
}
function guideSecrets(){
  return gNote('À activer avant de lancer une partie folklore. Avant chaque manche, chacun pioche une carte face cachée : elle cache un rôle (un handicap) avec un remède, ou te laisse épargné. On sait quels rôles sont en jeu, pas qui les a. Tout est révélé à la fin.')
    +'<div class="gd-sst">Les rôles</div><div class="grs">'+Object.keys(ROLES_SECRETS).map(function(k){ var r=ROLES_SECRETS[k]; return '<div class="gr-l" style="--c:#FF3B5C"><div class="grl-h"><span class="grl-e">'+r.emo+'</span><span class="grl-n">'+esc(r.nom)+'</span></div><p class="grl-r">'+esc(r.handicap.charAt(0)+r.handicap.slice(1).toLowerCase())+'</p></div>'; }).join('')+'</div>'
    +'<div class="gd-sst">Les remèdes</div>'+gNote('Un seul est tiré par rôle et par partie : '+Object.keys(REMEDES).map(function(k){ return REMEDES[k].t.toLowerCase(); }).join(' · ')+'.');
}
function guideEnLigne(){
  return '<div class="gd-ets">'+gEtape(1,'Choisis le mode','Dans le menu, touche le globe, <b>En ligne</b> : libre, folklore ou championnat.')
      +gEtape(2,'Invite','Crée la table et envoie le lien ou le code. De 2 à '+COQ_MAX+' joueurs, chacun sur son téléphone.')
      +gEtape(3,'Règle la table','Le chrono par tour et la limite de points. En championnat, la limite est celle du championnat.')
      +gEtape(4,'Jouez','L’app distribue, arbitre et compte. Les cartes cachées restent sur le serveur : impossible de voir celles des autres.')+'</div>'
    +'<div class="gd-sst">Les trois modes</div>'
    +gPuces([['\u{1F3AE}','Libre','La partie se range dans les parties libres de chaque joueur, avec son XP.','mode classique xp historique'],
      ['\u{1F3A1}','Folklore','L’hôte tourne la roue dans le salon : tout le monde la voit. Les pouvoirs s’appliquent tout seuls. Il peut ajouter les fruits défendus et les rôles secrets.','roue pouvoirs machine fruits roles'],
      ['\u{1F3C6}','Championnat','La partie compte pour le championnat de l’hôte : la bonne journée, les points au classement, le bonus de la partie 2. Si ton prénom n’y est pas, on te demande qui tu es.','journee points classement hote']])
    +'<div class="gd-sst">À la table</div>'
    +gPuces([['\u{1F440}','La table vue d’en haut','Tes cartes sont en bas, celles des autres autour. Le bouton en haut à droite remet la vue assise.','camera aerienne dessus'],
      ['\u2728','Ce qui s’éclaire','Doré : tu as le droit d’y toucher. Blanc : la carte que tu as choisie. Bleu qui clignote : une carte vient d’être échangée.','couleur contour surbrillance echange lumiere'],
      ['\u270B','Coller','Glisse la carte sur la défausse, ou touche-la puis « Coller cette carte ». Quelqu’un pose une figure ? Colle tout de suite, même si son pouvoir n’a pas encore servi. Avec la carte d’un autre aussi, même s’il a coqué : elle part d’abord, puis tu choisis laquelle des tiennes tu lui donnes.','collage coller toucher figure pouvoir'],
      ['\u23E9','Piocher sans attendre','Celui d’avant pose une figure ? Tu peux piocher tout de suite. Tu joues quand tous les pouvoirs ont servi. Dès que tu as pioché, cette figure ne se colle plus. Avec une étoile, tu attends de savoir qui ne joue pas ; avec un joker, ce qu’il devient.','pioche avance attendre pouvoir figure tour suivant'],
      ['\u{1F440}','La carte que tu regardes','Une dame ou un valet noir te montre une carte qui va sur la défausse ? Elle est à toi : toi seul peux la coller. Si son joueur l’a collée avant, tu ne la vois pas et tu en choisis une autre.','dame valet regarder voir coller carte adversaire'],
      ['\u{1F465}','À deux joueurs','Le roi noir et l’étoile partent tout seuls. Les valets et les dames te laissent le choix.','deux duel roi noir etoile automatique'],
      ['\u274C','Collage raté','Pas la bonne carte : tu pioches une carte de pénalité. Trop tard : aucune sanction. Dans les deux cas, tout le monde voit laquelle de tes cartes a bougé.','penalite sanction erreur trop tard'],
      ['\u270A','Coquer','À ton tour, avant de piocher, tape deux fois sur la table.','toc toquer'],
      ['\u23F1\uFE0F','Chrono','20 secondes par tour, à régler avant la partie. À zéro, ta carte piochée est jetée. Si elle a un pouvoir, tu as 10 secondes pour choisir à qui ; ensuite il part tout seul. Après deux tours ratés, on ne t’attend plus que 4 secondes.','temps minuteur secondes'],
      ['\u23F3','Dernière chance','Après le dernier tour, il reste 5 secondes pour coller sur la dernière carte. Ensuite, on compte.','fin manche derniere carte'],
      ['\u{1F3B2}','Qui commence','Un tirage au sort, puis le gagnant de la manche. Dans le salon, l’hôte peut allumer un bonus : le gagnant de la partie commence la suivante à −10, puis à −20 s’il regagne.','tirage sort premier bonus enchainer rejouer'],
      ['\u{1F0CF}','Pioche finie','La défausse est remélangée, sauf la carte du dessus, et on continue.','melanger pioche vide'],
      ['\u{1F3AD}','La fin de manche','Les plus gros totaux se dévoilent d’abord. Les deux derniers montrent une carte chacun son tour. « Passer » saute la scène, seulement sur ton téléphone.','reveler devoiler score suspense compter'],
      ['\u2696\uFE0F','Égalité','Le coqueur gagne. Sauf s’il lui reste un roi rouge et qu’un autre n’a plus de carte : son coq est raté. Le gagnant commence la manche suivante.','meme score zero commence'],
      ['\u{1F6AA}','Partir','Le bouton ‹ te laisse le choix : revenir plus tard, ou abandonner. L’hôte peut enlever quelqu’un qui ne joue plus.','quitter abandonner absent enlever'],
      ['\u{1F916}','Contre les robots','De 1 à 3 coqs robots, pour jouer seul. Avec le mode folklore, tu tournes d’abord la roue.','ordinateur solo entrainement seul'],
      ['\u{1F4DE}','Appel vocal','Parlez-vous pendant la partie, chacun avec son téléphone.','parler micro voix'],['\u{1F4AC}','Discussion','Un chat à la table, avec des réactions.']])
    +'<div class="gd-sst">Le folklore en ligne</div>'
    +gPuces([['\u{1F446}','Tes boutons','Ce que tu peux faire est au-dessus de ta barre : ton fruit, ton rôle secret, pêcher, voler une carte, faire objection.','fruit role pickpocket avocat pecheur chantage cousin bouton'],
      ['\u{1F353}','Ton fruit','Avant la partie, tu choisis une carte sur quatre. Toi seul vois ce qu’elle cache, jusqu’à ce que tu t’en serves.','fruit defendu secret'],
      ['\u{1F3AD}','Ton rôle secret','Un handicap et son remède. L’app vérifie toute seule si tu as trouvé le remède. À la fin de la manche, tout se dévoile.','role secret remede handicap'],
      ['\u{1F4E3}','Pouvoirs à voix haute','Silence, sultan, chanson… L’hôte les autorise dans le salon : lancez l’appel vocal. Quelqu’un oublie ? Touche « Signaler », la table vote.','voix signaler voter sultan silence zorna'],
      ['\u{1F91A}','Seul absent','« Les mains sous la table » : ça ne se joue qu’avec de vraies cartes.','main absent']]);
}
function guideRelier(){
  return '<div class="gd-ets">'+gEtape(1,'Crée un code','Sur l’appareil qui a les bonnes données : <b>Réglages → Téléphone ↔ PC</b>.')
      +gEtape(2,'Tape-le sur l’autre','Même endroit, puis Rejoindre. Attention : les données de cet appareil sont remplacées par celles du code.')
      +gEtape(3,'Un seul note','Les autres affichent. « Noter ici » passe la main à cet appareil.')+'</div>'
    +gPuces([['\u{1F4FA}','Direct','Le PC montre exactement l’écran du téléphone, en temps réel : roue, tirages, scores, mode table.','ecran copie miroir'],
      ['\u2744\uFE0F','Freeze','Bloque la page affichée sur le PC (le mode table, par exemple). Les scores continuent d’arriver.','geler bloquer figer'],
      ['\u{1F50A}','Le son sur le PC','Coche « Le son de l’app sort d’ici » : annonces et bruitages sortent des enceintes du PC, même quand tu touches le téléphone.','haut-parleur enceinte volume']]);
}
function guideOptions(){
  return gPuces([
      ['\u{1F4F2}','Installer l’app','iPhone : ouvre le site dans Safari, bouton Partager, puis « Sur l’écran d’accueil ». Android et PC : Réglages → Installer.','telecharger telephone icone accueil iphone android'],
      ['\u{1F30A}','Menu en 3D','Il s’ouvre après « Jouer ». Réglages → Menu en 3D pour le couper et garder le menu simple.','vieux port lent rame'],
      ['\u26A1','Animations rapides','La roue et les machines tournent 2 à 3 fois moins longtemps.','vite lent accelerer'],
      ['\u{1F3A4}','Surnoms','Ajoute les surnoms de chacun dans Réglages → Les joueurs : la dictée les reconnaîtra.','micro dicter nom'],
      ['\u{1F50A}','Sons, vibrations et trash talk','Dans Réglages → Ambiance. La voix qui annonce les scores se règle au même endroit.','bruit couper muet volume'],
      ['\u{1F5BC}\uFE0F','Écran d’accueil','Grande affiche ou case de BD : le choix est dans Réglages → Ambiance.','dessin image photo bande demarrage'],
      ['\u{1F3DF}\uFE0F','Décor du menu 3D','Les colonnes sur la mer, ou au stade un soir de match : le choix est dans Réglages → Ambiance.','stade velodrome foot match pelouse mer port'],
      ['\u{1F3A8}','Thèmes','Change les couleurs de toute l’app dans Réglages → Ambiance.','couleur design apparence'],
      ['\u{1F9EA}','Tes propres pouvoirs','Onglet Folklore → Pouvoirs maison : invente-les, ils rejoignent la roue ou la machine.','creer inventer ajouter maison']])
    +'<button class="btn" data-vue="reglages" style="width:100%;margin-top:14px">Aller aux réglages</button>';
}
