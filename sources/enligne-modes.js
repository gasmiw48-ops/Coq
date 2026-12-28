/* ============================================================
   LE JEU EN LIGNE : SES TROIS MODES
   Championnat, folklore, libre. L'hôte choisit ; à la fin, chaque téléphone
   range la partie chez lui : le championnat de l'hôte pour l'un, les parties
   libres ou le folklore pour les autres, et les niveaux suivent.
   La même partie porte le même numéro partout : elle ne compte qu'une fois.
   Contre des robots, rien n'est gardé.
   ============================================================ */
var EM_MODES=[
  {k:'libre',n:'Libre',c:'#39B89F',t:'Une partie classique, pour le plaisir.'},
  {k:'folklore',n:'Folklore',c:'#EE5C93',t:'La roue donne des pouvoirs à toute la partie et à chaque manche.'},
  {k:'championnat',n:'Championnat',c:'#F5B841',t:'Deux parties par journée. La victoire vaut 3 points, la finale 1 point.'}];
function emMode(k){ for(var i=0;i<3;i++) if(EM_MODES[i].k===k) return EM_MODES[i]; return EM_MODES[0]; }
function emDernier(){ return emMode(elLS('coq:el:mode')).k; }
/* les trois modes, en images : l'objet que chacun a dans le menu */
function emChoixHTML(k,actif,attr,robots){
  if(!EL.modesVus) setTimeout(function(){ EL.modesVus=true; },800);   /* ils montent une fois, à l'arrivée */
  return '<div class="em-modes'+(robots?' deux':'')+'" role="radiogroup" aria-label="Mode de jeu">'+EM_MODES.slice(0,robots?2:3).map(function(m,i){
    return '<button class="em-m'+(m.k===k?' on':'')+(EL.modesVus?' vu':'')+'" role="radio" aria-checked="'+(m.k===k)+'" style="--mc:'+m.c+';--i:'+i+'" '+(actif?attr+'="'+m.k+'"':'disabled')+'><img src="'+saImage('el-mode-'+m.k)+'" alt="" width="480" height="336"><b>'+m.n+'</b></button>'; }).join('')+'</div>'
    +'<p class="em-t">'+(!robots?emMode(k).t:(k==='folklore'?'Tu tournes la roue, puis tu joues contre eux.':'Une partie classique, pour t’entraîner.')+' Ça ne compte pas dans les stats.')+'</p>';
}

/* ---------- qui est qui sur ce téléphone ---------- */
function emCle(n){ return sansAccent(n).trim().replace(/\s+/g,' '); }
/* un prénom en ligne, un de mes joueurs : le même prénom, un surnom noté, ou une façon connue de l'écrire (Wassim, Wass) */
function emTrouver(nom){
  var k=emCle(nom), l=D.joueurs, g=[k].concat(surnomsConnus(nom)), i; if(!k) return null;
  for(i=0;i<l.length;i++) if(emCle(l[i].nom)===k) return l[i];
  for(i=0;i<l.length;i++) if((l[i].surnoms||[]).some(function(s){ return emCle(s)===k; })||g.indexOf(emCle(l[i].nom))>=0) return l[i];
  return null;
}
/* l'identifiant de ce joueur ici. ajoute : il rejoint mes joueurs ; sinon on garde juste son nom */
function emId(j,ajoute){
  var x=emTrouver(j.nom); if(x) return x.id;
  if(ajoute&&D.joueurs.length<12){ var r=registre().filter(function(p){ return emCle(p.nom)===emCle(j.nom); })[0], nv=r?{id:r.id,nom:r.nom,couleur:r.couleur}:{id:uid(),nom:j.nom.slice(0,14),couleur:j.coul||COULEURS[D.joueurs.length%COULEURS.length]}; D.joueurs.push(nv); fusionnerProfils([nv]); return nv.id; }
  var e=D.enligne=D.enligne||[], y=e.filter(function(p){ return emCle(p.nom)===emCle(j.nom); })[0]; if(y) return y.id;
  /* le même identifiant sur tous les téléphones, tiré du prénom */
  var id='en-'+emCle(j.nom).replace(/[^a-z0-9]/g,'').slice(0,12); while(e.some(function(p){ return p.id===id; })) id+='x';
  e.push({id:id,nom:j.nom,couleur:j.coul||'#9B5CFF'}); return id;
}

/* ---------- le championnat de l'hôte ---------- */
/* la prochaine place libre, sans toucher à une partie commencée avec de vraies cartes */
function emCreneau(){
  var live=partieLive(), pris=live&&!live.p.fait?live.p.id:null;
  for(var i=0;i<D.journees.length;i++) for(var k=0;k<D.journees[i].parties.length;k++){ var p=D.journees[i].parties[k]; if(!p.fait&&p.id!==pris&&!(p.manches&&p.manches.length)) return {journee:D.journees[i],partie:p,neuve:false}; }
  var n=journeeNeuve(D); return {journee:n,partie:n.parties[0],neuve:true};
}
function emLignes(){ return classement(D).slice(0,12).map(function(x){ return {nom:x.nom,pts:x.pts,j:x.j,v:x.v}; }); }
/* ce que l'hôte annonce à la table : la journée, la partie, qui ouvre la deuxième avec le bonus, le classement */
function emChamp(js){
  if(!D.id) D.id=uid(); var c=emCreneau(), o=null, p1=c.partie.num===2&&c.journee.parties.filter(function(p){ return p.num===1; })[0];
  if(p1&&p1.fait&&p1.premier) (js||[]).forEach(function(j){ var x=emTrouver(j.nom); if(!o&&x&&x.id===p1.premier) o=j.id; });
  return {id:D.id,nom:D.nom,journee:c.journee.num,partie:c.partie.num,limite:D.limite||100,bonus:D.bonus||0,victoire:D.bareme.victoire,finale:D.bareme.finale,ouvreur:o,lignes:emLignes()};
}
/* l'hôte tient la table au courant : un joueur arrive, une partie vient d'être rangée */
function emSalon(et){
  if(EL.robots||!et||et.hote!==EL.moi||et.phase!=='salon'||et.regles.mode!=='championnat') return;
  var c=JSON.stringify(coqChamp(emChamp(et.joueurs),EL.moi)); if(c===JSON.stringify(et.regles.champ)) return;
  if(EL.champDit===c&&Date.now()-EL.champH<4000) return; EL.champDit=c; EL.champH=Date.now();
  setTimeout(function(){ if(EL.etat&&EL.etat.phase==='salon') jouer({type:'regles',regles:{champ:JSON.parse(c)}},true); },30);
}
function emReglesNeuves(){ var m=emDernier(), r={mode:m,temps:elTemps(),limite:Number(elLS('coq:el:limite'))||100}; if(m==='championnat') r.champ=emChamp([{id:EL.moi,nom:elNom()}]); return r; }
/* le classement que tout le monde voit */
function emClassementHTML(c,max){
  var l=(c.lignes||[]).filter(function(x){ return x.j; }).slice(0,max||6); if(!l.length) return '<p class="em-vide">Personne n’a encore marqué de points.</p>';
  return '<ol class="em-cl">'+l.map(function(x,i){ return '<li><i>'+(i+1)+'</i><b>'+esc(x.nom)+'</b><small>'+x.v+' victoire'+(x.v>1?'s':'')+'</small><span>'+x.pts+' pt'+(x.pts>1?'s':'')+'</span></li>'; }).join('')+'</ol>';
}
/* dans le salon : quelle partie on joue, et « tu es qui ? » si mon prénom n'y est pas */
function emChampHTML(et){
  var c=et.regles.champ; if(!c) return ''; var moi=coqJ(et,EL.moi), noms=(c.lignes||[]).map(function(x){ return x.nom; }), connu=noms.some(function(n){ return emPareil(n,moi.nom); });
  var libres=noms.filter(function(n){ return !et.joueurs.some(function(j){ return emPareil(n,j.nom); }); }), o=c.partie===2&&c.ouvreur&&coqJ(et,c.ouvreur);
  return '<div class="em-ch"><h3>'+esc(c.nom)+'</h3><p>Journée '+c.journee+', partie '+c.partie+'. Éliminé à '+c.limite+' points.'+(o?' <b>'+esc(o.nom)+'</b> a gagné la partie 1 et commence'+(c.bonus?' à \u2212'+c.bonus:'')+'.':'')+'</p>'
    +(!connu&&libres.length&&!EL.jeSuisNeuf?'<div class="em-qui"><b>Tu es qui dans ce championnat ?</b><div class="el-puces">'+libres.map(function(n){ return '<button class="el-puce" data-em-nom="'+esc(n)+'">'+esc(n)+'</button>'; }).join('')+'<button class="el-puce" data-em-neuf>Un nouveau joueur</button></div></div>':'')
    +emClassementHTML(c)+'</div>';
}
function emPareil(a,b){ var x=emCle(a), y=emCle(b); return x===y||surnomsConnus(a).indexOf(y)>=0; }

/* ---------- la partie finie est rangée ---------- */
function emRangees(){ try{ var l=JSON.parse(elLS('coq:el:rangees')||'[]'); return Array.isArray(l)?l:[]; }catch(e){ return []; } }
/* la fiche du serveur devient une partie comme les autres */
function emPartie(f,ajoute){
  var id={}, t={}; f.joueurs.forEach(function(j){ id[j.id]=emId(j,ajoute||j.id===EL.moi); });
  var cl=(f.classement||[]).filter(function(c){ return id[c.id]; }), p={id:f.pid,pid:f.pid,num:f.champ?f.champ.partie:1,joueurs:f.joueurs.map(function(j){ return id[j.id]; }),manches:[],elimines:[],scores:{},premier:id[f.gagnant],second:null,fait:true,live:true,limite:f.limite,debut:f.debut,fin:f.fin,enligne:true};
  if(f.bonus&&id[f.bonus.id]){ p.bonus={}; p.bonus[id[f.bonus.id]]=f.bonus.v; p.commence=id[f.bonus.id]; }
  p.manches=f.manches.map(function(m){ var s={}; Object.keys(m.scores).forEach(function(k){ if(id[k]) s[id[k]]=m.scores[k]; }); return {scores:s,coq:m.coq&&id[m.coq]||null,t:m.h||f.fin}; });
  p.elimines=cl.slice(1).map(function(c){ return id[c.id]; }).reverse(); p.second=p.elimines[p.elimines.length-1]||null;
  cl.forEach(function(c){ p.scores[id[c.id]]=c.score; }); return p;
}
function emPoser(f){
  var hote=f.champ&&f.champ.par===EL.moi&&f.champ.id===D.id, p=emPartie(f,hote);
  /* deux personnes du même prénom : la partie n'aurait pas de sens dans les comptes */
  if(p.joueurs.some(function(x,i){ return p.joueurs.indexOf(x)!==i; })) return false;
  if(f.mode==='folklore'){ var pv=f.pouvoirs||{partie:[],manche:[]}; p.regles=pv.partie.concat(pv.manche); rangerFicheFolk(folkloreEtat(),p); }
  else if(f.mode==='championnat'&&hote){ var c=emCreneau(), k=c.journee.parties.indexOf(c.partie); p.num=c.partie.num; c.journee.parties[k]=p; if(c.neuve){ c.journee.date=f.debut||Date.now(); D.journees.push(c.journee); } }
  else if(f.mode==='championnat'){ (D.enligneC=D.enligneC||[]).push(p); p.champ=f.champ&&f.champ.nom; }
  else libreEtat().historique.push(p);
  return true;
}
/* à chaque nouvelle de la table. Mes parties finies que je n'ai pas encore y passent une fois, et une seule. */
function emRanger(et){
  if(!et||EL.robots||et.solo) return; var l=(et.passees||[]).slice(), deja=emRangees(), n=0; if(et.phase==='finpartie'&&et.pid&&et.historique.length) l.push(coqFiche(et));
  l.forEach(function(f){ if(!f||!f.pid||deja.indexOf(f.pid)>=0||!f.manches.length||!f.joueurs.some(function(j){ return j.id===EL.moi; })) return;
    deja.push(f.pid); elLS('coq:el:rangees',JSON.stringify(deja.slice(-80))); try{ if(emPoser(f)) n++; }catch(e){ coqTrace('en ligne '+e.message,0); } });
  if(n){ sauver(); if(et.phase==='finpartie'&&EL.ouvert&&l[l.length-1].pid===et.pid) EL.gains=String(et.pid); if(!EL.ouvert) render(); }
  /* le classement à jour, pour toute la table */
  if(et.phase==='finpartie'&&et.regles.champ&&et.regles.champ.par===EL.moi&&et.regles.champ.id===D.id&&et.rangee!==et.pid&&EL.rangeeDite!==et.pid&&deja.indexOf(et.pid)>=0){
    EL.rangeeDite=et.pid; setTimeout(function(){ jouer({type:'champ',champ:emChamp(et.joueurs.filter(function(j){ return !j.parti; })),range:true},true).then(function(ok){ if(!ok) EL.rangeeDite=null; }); },400); }
}
/* le téléphone s'est éteint pendant la partie : au retour, on regarde comment elle a fini */
function emSuivre(et){ if(EL.robots||!EL.code) return; if(et.phase!=='salon'&&et.phase!=='finpartie') elLS('coq:el:partie',EL.code); else if(elLS('coq:el:partie')===EL.code) elLS('coq:el:partie',''); }
function emRattraper(){
  var c=elLS('coq:el:partie'); if(!c||c==='ROBO'||EL.ouvert||dansClaude()) return; EL.moi=elMoi();
  TR_SB.voir(c).then(function(r){ if(!r||EL.ouvert) return; if(r.absent){ elLS('coq:el:partie',''); return; } if(r.etat&&r.membre){ emRanger(r.etat); if(r.etat.phase==='finpartie'||r.etat.phase==='salon') elLS('coq:el:partie',''); } }).catch(function(){});
}

/* ---------- les niveaux, après la partie ---------- */
/* l'écran des gains attend que les cartes soient dévoilées : c'est le joueur qui l'ouvre */
function emFinPlusTard(pid){ return !!EL.ouvert; }
function emGainsPrets(et){ return !!(et&&et.pid&&EL.gains===String(et.pid)&&!EL.robots); }
function emVoirGains(){ var pid=EL.gains, nom=(coqJ(EL.etat,EL.moi)||{nom:elNom()}).nom, x=emTrouver(nom); EL.gains=null; finOuvrir(pid,{direct:true,qui:xpAlias(xpLire(),xpCle(x?x.nom:nom))}); renderEL(); }
/* ce que la partie a rapporté au championnat */
function emBilanHTML(et,b){
  var c=et.regles.champ; if(et.regles.mode!=='championnat'||!c) return ''; var cl=et.classement||[], g=cl[0]&&coqJ(et,cl[0].id), s=cl[1]&&coqJ(et,cl[1].id);
  return '<div class="em-ch fin"><h3>'+esc(c.nom)+'</h3><p>'+(g?'<b>'+esc(g.nom)+'</b> +'+c.victoire+' point'+(c.victoire>1?'s':''):'')+(s?', <b>'+esc(s.nom)+'</b> +'+c.finale:'')+'</p>'+(et.rangee===et.pid?emClassementHTML(c,8):'<p class="em-vide">Le classement se met à jour…</p>')+'</div>';
}
function emRejouerTexte(et){ var c=et.regles.champ; return et.regles.mode!=='championnat'||!c||et.rangee!==et.pid?'Rejouer à cette table':c.partie===2?'Jouer la partie 2':'Lancer la journée '+c.journee; }

document.addEventListener('click',function(e){
  var q=function(s){ return e.target.closest&&e.target.closest(s); }, b;
  if(b=q('[data-em-mode]')){ elLS('coq:el:mode',b.getAttribute('data-em-mode')); retour('choix'); renderEL(); return; }
  if(b=q('[data-em-nom]')){ var n=b.getAttribute('data-em-nom'); elLS('coq:el:nom',n); jouer({type:'nom',nom:n}); return; }
  if(q('[data-em-neuf]')){ EL.jeSuisNeuf=true; renderEL(); return; }
  if(q('[data-em-gains]')){ emVoirGains(); return; }
});
