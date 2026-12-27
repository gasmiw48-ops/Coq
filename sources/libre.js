/* ============================================================
   L'ONGLET PARTIE LIBRE
   Une partie avec de vraies cartes, hors championnat : on note les
   manches, et chaque partie finie rejoint l'historique et le classement
   des parties libres (victoires, podiums, coqs, moyennes…).
   ============================================================ */
var libreSuite=null, libreBrouillon=null, libreSaisie={}, libreCoq=null, libreOnglet='classement', libreFiche=null, libreAbandon=0, libreLimite=null;

function libreEtat(){
  if(!D.libre) D.libre={partie:null,historique:[]};
  if(!D.libre.historique) D.libre.historique=[];
  return D.libre;
}
function libreLim(p){ return p.limite||100; }
/* Le gagnant commence la partie suivante avec −10, −20 s'il enchaîne
   deux victoires (ça s'arrête à −20). Sauf interruption : un autre jour,
   on repart de zéro. */
function memeJour(a,b){ var x=new Date(a), y=new Date(b); return x.toDateString()===y.toDateString(); }
function enchainementLibre(L){
  var h=L.historique.filter(function(p){ return !p.enligne; }).sort(function(a,b){ return (b.fin||0)-(a.fin||0); });
  var der=h[0]; if(!der||!der.premier) return null;
  var g=der.premier, serie=0;
  for(var i=0;i<h.length;i++){
    if(h[i].premier!==g) break;
    serie++;
    if(!h[i].suite) break;   /* la série s'arrête à la première partie qui n'était pas enchaînée */
  }
  return {gagnant:g,serie:serie,bonus:serie>=2?-20:-10,auto:memeJour(der.fin||Date.now(),Date.now()),der:der};
}

function vueLibre(){
  var L=libreEtat();
  if(tirage&&tirage.libre) return ecranTirage();
  if(libreFiche){ var f=L.historique.filter(function(p){ return p.id===libreFiche; })[0]; if(f) return ficheLibreHTML(f); libreFiche=null; }
  if(L.partie&&!L.partie.fait) return ecranLibrePartie(L.partie);
  if(L.partie&&L.partie.fait) return ecranLibreFin(L.partie);
  return ecranLibreAccueil(L);
}

/* ---------- lancer une partie ---------- */
function ecranLibreAccueil(L){
  if(!libreBrouillon) libreBrouillon=D.joueurs.map(function(j){ return j.id; });
  var lim=libreLimite||D.limite||100;
  var h='<div class="lb-hero"><div class="lb-hero-e">\u{1F0CF}</div><div><b>Partie libre</b>'
    +'<p>Une partie pour le plaisir, hors championnat. Elle compte dans le classement des parties libres.</p></div></div>';
  h+=bloc(blocQuiJoue('lb','Qui joue')
    +'<div class="ci-t" style="margin-top:16px">Éliminé à</div><div class="lb-lims">'
    +[50,100,150,200].map(function(n){ return '<button class="lb-lim'+(lim===n?' on':'')+'" data-lb-lim="'+n+'">'+n+'</button>'; }).join('')+'</div>'
    +blocEnchainement(L)
    +'<button class="btn p lb-go" data-lb-tirage="1"'+((libreBrouillon||[]).length<2?' disabled':'')+'>\u{1F3B0} Tirer qui commence et qui distribue</button>'
    +'<button class="btn lien lb-sans" data-lb-go="1"'+((libreBrouillon||[]).length<2?' disabled':'')+'>Commencer sans tirage</button>');
  var n=L.historique.length;
  h+='<div class="lb-tabs"><button class="'+(libreOnglet==='classement'?'on':'')+'" data-lb-onglet="classement">\u{1F947} Classement</button>'
    +'<button class="'+(libreOnglet==='historique'?'on':'')+'" data-lb-onglet="historique">\u{1F4DC} Historique ('+n+')</button></div>';
  if(!n) h+=bloc('<p class="aide" style="text-align:center">Aucune partie libre pour l’instant. Lance la première ! \u{1F413}</p>');
  else h+=libreOnglet==='classement'?classementLibreHTML(L):historiqueLibreHTML(L);
  return h;
}

function blocEnchainement(L){
  var e=enchainementLibre(L); if(!e) return '';
  var j=joueur(D,e.gagnant); if(!j) return '';
  var dedans=(libreBrouillon||[]).indexOf(e.gagnant)>=0;
  var on=libreSuite===null?e.auto:libreSuite;
  return '<div class="lb-suite'+(on&&dedans?' on':'')+'"><button class="lb-tog'+(on?' on':'')+'" data-lb-suite="1" aria-label="Enchaîner"><i></i></button>'
    +'<div><b>'+(on?'On enchaîne':'Nouvelle série')+'</b><p>'
    +(on?(dedans?esc(j.nom)+' a gagné la dernière partie'+(e.serie>=2?' ('+e.serie+' de suite)':'')+' : il commence avec <b>'+e.bonus+'</b>.'
          :esc(j.nom)+' a gagné la dernière partie, mais il ne joue pas : pas de bonus.')
        :'Partie interrompue ou autre jour : personne ne commence avec un bonus.')
    +(e.auto?'':' <small>(dernière partie jouée un autre jour)</small>')+'</p></div></div>';
}
/* ---------- la partie en cours ---------- */
function ecranLibrePartie(p){
  var lim=libreLim(p), t=cumuls(p), actifs=encoreEnJeu(p,lim);
  var ordre=p.joueurs.slice().sort(function(a,b){ return t[a]-t[b]; });
  var cm=p.commence&&joueur(D,p.commence);
  var h='<div class="lb-tete"><div><span class="lb-pill">\u{1F0CF} Partie libre</span>'
    +(cm?'<span class="lb-pill or">▶️ '+esc(cm.nom)+' commence'+(p.bonus&&p.bonus[p.commence]?' · '+p.bonus[p.commence]:'')+'</span>':'')
    +(p.roles&&p.roles.distribue&&joueur(D,p.roles.distribue)?'<span class="lb-pill or">\u{1F0CF} '+esc(joueur(D,p.roles.distribue).nom)+' distribue</span>':'')
    +'<h2>Manche '+(p.manches.length+1)+'</h2></div>'
    +'<div class="lb-lim-t">éliminé à <b>'+lim+'</b></div></div>';
  h+='<div class="duo-outils" style="margin:0 0 12px"><button class="btn-table" data-table="libre">\u{1F4FA} Mode table <span>pose le téléphone au milieu</span></button>'+boutonDirect()+'</div>';
  h+=boutonVoix('lb');
  h+=blocCommentaire(commentaire(p,lim,function(id){ return joueur(D,id); }));
  /* le tableau des scores */
  h+='<div class="lb-tab">'+ordre.map(function(id,k){
    var j=joueur(D,id)||{nom:'?',couleur:'#999'}, out=actifs.indexOf(id)<0, pc=Math.max(0,Math.min(100,t[id]/lim*100));
    return '<div class="lb-l'+(out?' out':'')+'" style="--jc:'+j.couleur+'">'
      +'<span class="lb-rg">'+(out?'\u{1F480}':(k+1))+'</span>'+av(j,30)
      +'<span class="lb-n">'+esc(j.nom)+'</span>'
      +'<span class="lb-bar"><i style="width:'+pc+'%"></i></span>'
      +'<b class="lb-t">'+t[id]+'</b></div>';
  }).join('')+'</div>';
  /* la saisie de la manche */
  h+=bloc('<div class="ci-t">Points de la manche '+(p.manches.length+1)+'</div>'
    +'<p class="aide" style="margin:-2px 0 10px">Le gagnant de la manche met 0. Touche \u{1F413} pour celui qui a coqué.</p>'
    +blocDicteeLibre()
    +'<div class="lb-saisie">'+actifs.map(function(id){
      var j=joueur(D,id)||{nom:'?',couleur:'#999'}, v=libreSaisie[id];
      return '<div class="lb-s" style="--jc:'+j.couleur+'">'+av(j,28)+'<span class="lb-n">'+esc(j.nom)+'</span>'
        +'<button class="lb-coq'+(libreCoq===id?' on':'')+'" data-lb-coq="'+id+'" aria-label="'+esc(j.nom)+' a coqué">\u{1F413}</button>'
        +'<input class="lb-in" type="number" inputmode="numeric" data-lb-pts="'+id+'" value="'+(v==null?'':esc(String(v)))+'" placeholder="0"></div>';
    }).join('')+'</div>'
    +'<button class="btn p lb-go" data-lb-valider="1">✅ Valider la manche</button>'
    +'<div class="lb-acts">'+(p.manches.length?'<button class="btn lien" data-lb-annuler="1">↩︎ Annuler la dernière manche</button>':'')
    +'<button class="btn lien" data-retirer-joueur="libre">\u{1F464} Retirer un joueur</button>'
    +'<button class="btn lien rouge" data-lb-abandon="1">'+(libreAbandon&&Date.now()-libreAbandon<4000?'Touche encore pour abandonner':'Abandonner la partie')+'</button></div>');
  if(p.manches.length) h+=bloc('<div class="ci-t">Les manches</div>'+tableManchesLibre(p));
  return h;
}
/* ---------- la dictée en partie libre : « Wass 12, Ryme 0, coq Tom » ---------- */
var libreVoix='', libreVoixInfo='';
function blocDicteeLibre(){
  return '<div class="vx"><div class="vx-h"><span>\u{1F399}️ Dicter la manche</span>'
    +(dictee?'<button class="vx-mic" id="vxmic" data-vx-mic="1" aria-label="Parler">\u{1F3A4}</button>':'')+'</div>'
    +'<input id="mvoix" data-lb-voix="1" autocomplete="off" placeholder="Wass 12, Ryme 0, coq Tom" value="'+esc(libreVoix)+'">'
    +'<div class="vx-a" id="vxinfo">'+(libreVoixInfo||(dictee?'Touche le micro et parle, ou écris.'
      :'Sur iPhone, touche le micro du clavier et parle : les scores se remplissent.'))+'</div></div>';
}
function appliquerDicteeLibre(texte){
  var L=libreEtat(), p=L.partie; if(!p||p.fait) return;
  libreVoix=texte;
  var actifs=encoreEnJeu(p,libreLim(p));
  var js=actifs.map(function(id){ var j=joueur(D,id)||{nom:'?'}; return {id:id,nom:j.nom,surnoms:j.surnoms||[]}; });
  var r=lireDictee(texte,js), n=0;
  Object.keys(r.scores).forEach(function(id){
    if(actifs.indexOf(id)<0) return;
    libreSaisie[id]=String(r.scores[id]); n++;
    var inp=$('[data-lb-pts="'+id+'"]'); if(inp) inp.value=r.scores[id];
  });
  if(r.coq&&actifs.indexOf(r.coq)>=0){
    libreCoq=r.coq;
    $$('[data-lb-coq]').forEach(function(b){ b.classList.toggle('on',b.getAttribute('data-lb-coq')===r.coq); });
  }
  var manque=actifs.filter(function(id){ return libreSaisie[id]===undefined||libreSaisie[id]===''; });
  libreVoixInfo=n?('✓ '+n+' score'+(n>1?'s':'')+' compris'+(r.coq?' · coq de '+esc((joueur(D,r.coq)||{}).nom||'?'):'')
      +(manque.length?' · il manque '+manque.map(function(id){ return esc((joueur(D,id)||{}).nom||'?'); }).join(', '):''))
    :(texte.trim()?'Je n’ai reconnu aucun prénom suivi d’un score.':'');
  var info=$('#vxinfo'); if(info) info.innerHTML=libreVoixInfo;
  /* le direct et la synchro voient les points comme s'ils étaient tapés */
  var i0=$('[data-lb-pts]'); if(i0) try{ i0.dispatchEvent(new Event('input',{bubbles:true})); }catch(e){}
}
function tableManchesLibre(p){
  var ids=p.joueurs;
  return '<div class="lb-grille-w"><table class="lb-grille"><thead><tr><th>#</th>'
    +ids.map(function(id){ var j=joueur(D,id)||{nom:'?',couleur:'#999'}; return '<th style="color:'+j.couleur+'">'+esc(j.nom.slice(0,7))+'</th>'; }).join('')+'</tr></thead><tbody>'
    +p.manches.map(function(m,k){
      return '<tr><td>'+(k+1)+'</td>'+ids.map(function(id){
        var v=m.scores[id];
        if(v===undefined) return '<td class="vide">·</td>';
        return '<td class="'+(v===0?'zero':'')+'">'+v+(m.coq===id?'<i>\u{1F413}</i>':'')+'</td>';
      }).join('')+'</tr>';
    }).join('')
    +'<tr class="tot"><td>Σ</td>'+ids.map(function(id){ return '<td>'+cumuls(p)[id]+'</td>'; }).join('')+'</tr>'
    +'</tbody></table></div>';
}

/* ---------- fin de partie ---------- */
function ecranLibreFin(p){
  var t=cumuls(p), ordre=ordreFinal(p);
  var g=joueur(D,p.premier)||{nom:'?',couleur:'#FFD23F'};
  return '<div class="lb-fin"><div class="lb-fin-e">\u{1F3C6}</div><div class="lb-fin-t">'+esc(g.nom)+' gagne la partie libre !</div>'
    +'<div class="lb-fin-s">'+p.manches.length+' manche'+(p.manches.length>1?'s':'')+' · '+dureeLibre(p)+'</div></div>'
    +podiumLibre(ordre.slice(0,3).map(function(id){ return {id:id,v:t[id]+' pts'}; }))
    +bloc('<div class="ci-t">Classement de la partie</div>'+ordre.map(function(id,k){
      var j=joueur(D,id)||{nom:'?',couleur:'#999'};
      return '<div class="lb-l" style="--jc:'+j.couleur+'"><span class="lb-rg">'+(k+1)+'</span>'+av(j,28)+'<span class="lb-n">'+esc(j.nom)+'</span><b class="lb-t">'+t[id]+'</b></div>';
    }).join(''))
    +blocXpPartie(p)
    +bloc('<div class="ci-t">Les manches</div>'+tableManchesLibre(p))
    +'<button class="btn p lb-go" data-lb-nouvelle="1">\u{1F501} Nouvelle partie libre</button>'
    +'<button class="btn lien" data-lb-voirclass="1" style="display:block;margin:10px auto">Voir le classement des parties libres</button>';
}
function ordreFinal(p){
  var t=cumuls(p), el=(p.elimines||[]).slice();
  var vivants=p.joueurs.filter(function(id){ return el.indexOf(id)<0; }).sort(function(a,b){ return t[a]-t[b]; });
  /* le gagnant, puis les autres survivants, puis les éliminés du dernier sorti au premier */
  if(p.premier){ vivants=vivants.filter(function(id){ return id!==p.premier; }); vivants.unshift(p.premier); }
  return vivants.concat(el.reverse());
}
function dureeLibre(p){
  if(!p.debut||!p.fin) return '';
  var min=Math.max(1,Math.round((p.fin-p.debut)/60000));
  return min<60?min+' min':Math.floor(min/60)+' h '+(min%60<10?'0':'')+(min%60);
}
function podiumLibre(l){
  if(!l.length) return '';
  var places=[l[1],l[0],l[2]], hauteurs=['p2','p1','p3'], medailles=['\u{1F948}','\u{1F947}','\u{1F949}'];
  return '<div class="lb-podium">'+places.map(function(x,k){
    if(!x) return '<div class="lb-pod vide"></div>';
    var j=joueur(D,x.id)||{nom:'?',couleur:'#999'};
    return '<div class="lb-pod '+hauteurs[k]+'" style="--jc:'+j.couleur+'">'+av(j,k===1?46:36)
      +'<b>'+esc(j.nom)+'</b><small>'+x.v+'</small><div class="lb-marche"><span>'+medailles[k]+'</span></div></div>';
  }).join('')+'</div>';
}

/* ---------- le classement de toutes les parties libres ---------- */
function statsLibre(L){
  var S={};
  function st(id){ return S[id]||(S[id]={id:id,parties:0,victoires:0,seconds:0,podiums:0,manches:0,manchesGagnees:0,
    coqs:0,coqsOk:0,points:0,pts:0,meilleur:null,serie:0,serieMax:0}); }
  L.historique.slice().sort(function(a,b){ return (a.fin||0)-(b.fin||0); }).forEach(function(p){
    var t=cumuls(p), ordre=ordreFinal(p);
    ordre.forEach(function(id,k){
      var s=st(id); s.parties++;
      if(k===0){ s.victoires++; s.pts+=3; s.serie++; s.serieMax=Math.max(s.serieMax,s.serie);
        if(s.meilleur===null||t[id]<s.meilleur) s.meilleur=t[id]; }
      else s.serie=0;
      if(k===1){ s.seconds++; s.pts+=1; }
      if(k<3) s.podiums++;
    });
    p.manches.forEach(function(m){
      Object.keys(m.scores).forEach(function(id){
        var s=st(id); s.manches++; s.points+=Number(m.scores[id])||0;
        if(Number(m.scores[id])===0) s.manchesGagnees++;
      });
      if(m.coq){ var s=st(m.coq); s.coqs++; if(Number(m.scores[m.coq])===0) s.coqsOk++; }
    });
  });
  return Object.keys(S).map(function(id){ var s=S[id];
    s.moy=s.manches?s.points/s.manches:0; s.taux=s.parties?s.victoires/s.parties:0; return s; })
    .filter(function(s){ return joueur(D,s.id); })
    .sort(function(a,b){ return b.pts-a.pts||b.victoires-a.victoires||b.taux-a.taux||a.moy-b.moy; });
}
function classementLibreHTML(L){
  var l=statsLibre(L);
  if(!l.length) return '';
  var h=podiumLibre(l.slice(0,3).map(function(s){ return {id:s.id,v:s.pts+' pts · '+s.victoires+' V'}; }));
  h+=bloc('<div class="ci-t">Classement général <small class="lb-bareme">victoire 3 pts · 2e 1 pt</small></div>'
    +'<div class="lb-cl">'+l.map(function(s,k){
      var j=joueur(D,s.id);
      return '<div class="lb-cl-l" style="--jc:'+j.couleur+'"><span class="lb-rg">'+(k+1)+'</span>'+av(j,32)
        +'<div class="lb-cl-c"><b>'+esc(j.nom)+'</b><small>'+s.victoires+' victoire'+(s.victoires>1?'s':'')+' sur '+s.parties
        +' · '+Math.round(s.taux*100)+' %'+(s.serieMax>1?' · série '+s.serieMax:'')+'</small></div>'
        +'<b class="lb-cl-p">'+s.pts+'<small>pts</small></b></div>';
    }).join('')+'</div>');
  /* les records */
  function meilleur(cle,inverse,filtre){ var c=l.filter(filtre||function(){ return true; }).slice().sort(function(a,b){ return inverse?a[cle]-b[cle]:b[cle]-a[cle]; })[0]; return c; }
  var rec=[], x;
  if((x=meilleur('victoires'))&&x.victoires) rec.push(['\u{1F451}','Le plus de victoires',x,x.victoires]);
  if((x=meilleur('taux',false,function(s){ return s.parties>=3; }))) rec.push(['\u{1F3AF}','Meilleur taux de victoire (3 parties min.)',x,Math.round(x.taux*100)+' %']);
  if((x=meilleur('moy',true,function(s){ return s.manches>=5; }))) rec.push(['\u{1F9E0}','Meilleure moyenne par manche',x,x.moy.toFixed(1)+' pts']);
  if((x=meilleur('manchesGagnees'))&&x.manchesGagnees) rec.push(['\u{1F4A5}','Le plus de manches gagnées',x,x.manchesGagnees]);
  if((x=meilleur('coqsOk'))&&x.coqsOk) rec.push(['\u{1F413}','Le plus de coqs réussis',x,x.coqsOk+' / '+x.coqs]);
  if((x=meilleur('serieMax'))&&x.serieMax>1) rec.push(['\u{1F525}','Plus longue série de victoires',x,x.serieMax]);
  if(rec.length) h+=bloc('<div class="ci-t">Les records</div>'+rec.map(function(r){ var j=joueur(D,r[2].id);
    return '<div class="lb-rec"><span>'+r[0]+'</span><div><small>'+r[1]+'</small><b style="color:'+j.couleur+'">'+esc(j.nom)+'</b></div><em>'+r[3]+'</em></div>'; }).join(''));
  /* le détail */
  h+=bloc('<div class="ci-t">Le détail</div><div class="lb-grille-w"><table class="lb-grille lb-det"><thead><tr><th></th><th>J</th><th>V</th><th>2e</th><th>Man.</th><th>Moy.</th><th>\u{1F413}</th></tr></thead><tbody>'
    +l.map(function(s){ var j=joueur(D,s.id); return '<tr><td style="color:'+j.couleur+';text-align:left">'+esc(j.nom)+'</td><td>'+s.parties+'</td><td>'+s.victoires+'</td><td>'+s.seconds
      +'</td><td>'+s.manchesGagnees+'/'+s.manches+'</td><td>'+s.moy.toFixed(1)+'</td><td>'+s.coqsOk+'/'+s.coqs+'</td></tr>'; }).join('')
    +'</tbody></table></div><p class="aide" style="margin-top:8px">J parties jouées · V victoires · Man. manches gagnées · Moy. points par manche · \u{1F413} coqs réussis / tentés</p>');
  return h;
}
function historiqueLibreHTML(L){
  var l=L.historique.slice().sort(function(a,b){ return (b.fin||0)-(a.fin||0); });
  return l.map(function(p){
    var t=cumuls(p), g=joueur(D,p.premier)||{nom:'?',couleur:'#999'}, d=new Date(p.fin||p.debut||Date.now());
    return '<button class="lb-h" data-lb-fiche="'+p.id+'" style="--jc:'+g.couleur+'">'
      +'<div class="lb-h-d"><b>'+d.toLocaleDateString('fr-FR',{day:'numeric',month:'short'})+'</b><small>'+d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})+'</small></div>'
      +'<div class="lb-h-c"><div class="lb-h-g">\u{1F3C6} '+esc(g.nom)+' <small>'+t[p.premier]+' pts</small></div>'
      +(p.commence&&p.bonus?'<div class="lb-h-j">\u{1F680} '+esc((joueur(D,p.commence)||{nom:'?'}).nom)+' a commencé à '+p.bonus[p.commence]+'</div>':'')
      +'<div class="lb-h-j">'+ordreFinal(p).slice(1).map(function(id){ var j=joueur(D,id); return j?esc(j.nom)+' '+t[id]:''; }).join(' · ')+'</div></div>'
      +'<div class="lb-h-m">'+p.manches.length+'<small>manches</small></div></button>';
  }).join('');
}
function ficheLibreHTML(p){
  var t=cumuls(p), ordre=ordreFinal(p), d=new Date(p.fin||p.debut||Date.now());
  return '<button class="btn lien" data-lb-retour="1">‹ Retour aux parties libres</button>'
    +'<div class="lb-fin"><div class="lb-fin-e">\u{1F4DC}</div><div class="lb-fin-t">Partie libre du '+d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})+'</div>'
    +'<div class="lb-fin-s">'+p.manches.length+' manches · éliminé à '+libreLim(p)+(dureeLibre(p)?' · '+dureeLibre(p):'')+'</div></div>'
    +podiumLibre(ordre.slice(0,3).map(function(id){ return {id:id,v:t[id]+' pts'}; }))
    +bloc('<div class="ci-t">Les manches</div>'+tableManchesLibre(p))
    +'<button class="btn lien rouge" data-lb-suppr="'+p.id+'" style="display:block;margin:12px auto">'
    +(libreAbandon&&Date.now()-libreAbandon<4000?'Touche encore pour supprimer':'Supprimer cette partie')+'</button>';
}

/* ---------- les gestes ---------- */
function brancherLibre(){
  brancherDicteeFeuille();
  $$('[data-voix]').forEach(function(b){ b.onclick=function(){ annoncerScores(b.getAttribute('data-voix')); }; });
  if(vue!=='libre') return;
  $$('[data-lb-lim]').forEach(function(b){ b.onclick=function(){ libreLimite=Number(b.getAttribute('data-lb-lim')); retour('clic'); render(); }; });
  $$('[data-lb-suite]').forEach(function(b){ b.onclick=function(){
    var e=enchainementLibre(libreEtat()); var on=libreSuite===null?(e&&e.auto):libreSuite; libreSuite=!on; retour('clic'); render(); }; });
  $$('[data-lb-onglet]').forEach(function(b){ b.onclick=function(){ libreOnglet=b.getAttribute('data-lb-onglet'); retour('clic'); render(); }; });
  $$('[data-lb-fiche]').forEach(function(b){ b.onclick=function(){ libreFiche=b.getAttribute('data-lb-fiche'); libreAbandon=0; retour('clic'); render(); window.scrollTo(0,0); }; });
  $$('[data-lb-retour]').forEach(function(b){ b.onclick=function(){ libreFiche=null; libreOnglet='historique'; render(); }; });
  $$('[data-lb-go]').forEach(function(b){ b.onclick=function(){ lancerPartieLibre(null); }; });
  $$('[data-lb-tirage]').forEach(function(b){ b.onclick=function(){
    var sel=selLibre(); if(sel.length<2){ toast('Il faut au moins 2 joueurs.'); return; }
    var e=enchainementLibre(libreEtat()), on=e&&(libreSuite===null?e.auto:libreSuite);
    demarrerTiragesLibre(sel,on&&sel.indexOf(e.gagnant)>=0?e.gagnant:null);
    retour('clic'); render(); window.scrollTo(0,0);
  }; });
  $$('[data-lb-pts]').forEach(function(i){
    i.oninput=function(){ libreSaisie[i.getAttribute('data-lb-pts')]=i.value; };
    i.onkeydown=function(e){ if(e.key==='Enter'){ var l=$$('[data-lb-pts]'), k=l.indexOf?l.indexOf(i):Array.prototype.indexOf.call(l,i);
      if(l[k+1]) l[k+1].focus(); else i.blur(); } };
  });
  $$('[data-lb-coq]').forEach(function(b){ b.onclick=function(){ var id=b.getAttribute('data-lb-coq'); libreCoq=libreCoq===id?null:id; retour('clic'); render(); }; });
  $$('[data-lb-valider]').forEach(function(b){ b.onclick=function(){
    var L=libreEtat(), p=L.partie; if(!p||p.fait) return;
    var actifs=encoreEnJeu(p,libreLim(p)), sc={}, err=null, zeros=0;
    actifs.forEach(function(id){ var v=libreSaisie[id]; v=(v===undefined||v==='')?null:Number(v);
      if(v===null||isNaN(v)) err='Il manque des points.'; else { sc[id]=v; if(v===0) zeros++; } });
    if(err){ toast(err+' Mets 0 pour le gagnant de la manche.'); return; }
    if(!zeros&&!libreCoq){ toast('Personne à 0 ? Le gagnant de la manche marque 0.'); }
    if(dictee&&dictee.active()) dictee.stop().catch(function(){});
    var avantEl=(p.elimines||[]).slice();
    ajouterManche(p,sc,libreCoq,libreLim(p));
    libreSaisie={}; libreCoq=null; libreVoix=''; libreVoixInfo='';
    var sortisL=(p.elimines||[]).filter(function(id){ return avantEl.indexOf(id)<0; });
    if(p.fait){ p.fin=p.fin||Date.now(); if(!L.historique.some(function(x){ return x.id===p.id; })) L.historique.push(JSON.parse(JSON.stringify(p)));
      retour('victoire'); toast('\u{1F3C6} '+(joueur(D,p.premier)||{nom:'?'}).nom+' gagne la partie libre !','ok'); }
    else retour('valide');
    sauver(); render(); window.scrollTo(0,0);
    if(!p.fait) montrerTrash(p,libreLim(p),function(id){ return (joueur(D,id)||{nom:'?'}).nom; },sortisL,function(id){ return (joueur(D,id)||{}).couleur; });
  }; });
  brancherRetirer();
  $$('[data-lb-annuler]').forEach(function(b){ b.onclick=function(){ var p=libreEtat().partie; if(p){ annulerDerniereManche(p,libreLim(p)); if(!p.fait) libreEtat().historique=libreEtat().historique.filter(function(x){ return x.id!==p.id; }); sauver(); retour('clic'); render(); } }; });
  $$('[data-lb-abandon]').forEach(function(b){ b.onclick=function(){
    if(libreAbandon&&Date.now()-libreAbandon<4000){ libreEtat().partie=null; libreAbandon=0; sauver(); toast('Partie libre abandonnée.'); render(); return; }
    libreAbandon=Date.now(); render(); }; });
  $$('[data-lb-nouvelle]').forEach(function(b){ b.onclick=function(){ libreEtat().partie=null; render(); window.scrollTo(0,0); }; });
  $$('[data-lb-voirclass]').forEach(function(b){ b.onclick=function(){ libreEtat().partie=null; libreOnglet='classement'; render(); window.scrollTo(0,0); }; });
  $$('[data-lb-suppr]').forEach(function(b){ b.onclick=function(){
    if(libreAbandon&&Date.now()-libreAbandon<4000){ var L=libreEtat(), id=b.getAttribute('data-lb-suppr');
      L.historique=L.historique.filter(function(p){ return p.id!==id; }); xpOublier(id); libreFiche=null; libreAbandon=0; libreOnglet='historique';
      sauver(); toast('Partie supprimée.'); render(); return; }
    libreAbandon=Date.now(); render(); }; });
}

function selLibre(){ return (libreBrouillon||[]).filter(function(id){ return joueur(D,id); }); }
/* la roue « qui commence / qui distribue » : si le gagnant enchaîne, il commence d'office */
function demarrerTiragesLibre(ids,commenceAuto){
  var liste=ROLES.filter(function(r){ return r.cle!=='note'&&!(commenceAuto&&r.cle==='commence'); });
  tirage={i:0,roles:commenceAuto?{commence:commenceAuto}:{},liste:liste,auto:commenceAuto?['commence']:[],
    joueurs:ids.slice(),exclus:[],tires:[],exclusRole:{},choisi:null,anim:false,fini:false,
    folk:true,libre:true,titreRecap:'Partie libre',
    suite:function(roles){ lancerPartieLibre(roles); },
    refaire:function(){ demarrerTiragesLibre(ids,commenceAuto); }};
}
function lancerPartieLibre(roles){
  var sel=selLibre();
  if(sel.length<2){ toast('Il faut au moins 2 joueurs.'); return; }
  var L=libreEtat(), e=enchainementLibre(L), on=e&&(libreSuite===null?e.auto:libreSuite);
  var p={id:uid(),joueurs:sel.slice(),limite:libreLimite||D.limite||100,manches:[],elimines:[],debut:Date.now(),suite:!!on};
  if(on&&sel.indexOf(e.gagnant)>=0){ p.commence=e.gagnant; p.bonus={}; p.bonus[e.gagnant]=e.bonus; }
  if(roles){ p.roles={}; Object.keys(roles).forEach(function(k){ p.roles[k]=roles[k]; });
    if(roles.commence) p.commence=roles.commence; }
  /* celui qui commence passe en tête de la liste */
  if(p.commence){ var k=p.joueurs.indexOf(p.commence); if(k>0) p.joueurs=p.joueurs.slice(k).concat(p.joueurs.slice(0,k)); }
  L.partie=p; libreSaisie={}; libreCoq=null; libreAbandon=0; libreSuite=null;
  if(p.bonus&&p.commence) toast(joueur(D,p.commence).nom+' commence avec '+p.bonus[p.commence],'ok');
  sauver(); retour('valide'); render(); window.scrollTo(0,0);
}
