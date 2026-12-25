/* ============================================================
   EXTRAS : rivalités, succès et niveaux, soirées et invitations
   (fichier ajouté après sync.js par assembler.py, même closure)
   ============================================================ */

/* ---------- RIVALITÉS : tout ce qui s'est passé entre deux joueurs ---------- */
function partiesAvecManches(){
  var l=[];
  partiesJouees(D).forEach(function(p){ l.push({mode:'champ',p:p,fin:p.fin||0}); });
  try{ (libreEtat().historique||[]).forEach(function(p){ if(p.fait) l.push({mode:'libre',p:p,fin:p.fin||0}); }); }catch(e){}
  return l;
}
function rangsGeneriques(p){ try{ return rangsPartie(p); }catch(e){ return {}; } }
function confrontation(a,b){
  var r={a:a,b:b,j:0,va:0,vb:0,modes:{champ:[0,0,0],libre:[0,0,0],folk:[0,0,0]},
    mj:0,ma:0,mb:0,humA:null,humB:null,form:[],serie:{qui:null,n:0},meilleureSerieA:0,meilleureSerieB:0,
    elimA:0,elimB:0,ecartMax:null};
  var evts=[];
  partiesAvecManches().forEach(function(x){
    var p=x.p; if(p.joueurs.indexOf(a)<0||p.joueurs.indexOf(b)<0) return;
    var rg=rangsGeneriques(p); if(rg[a]===undefined||rg[b]===undefined) return;
    var g=rg[a]<rg[b]?'a':rg[a]>rg[b]?'b':null;
    evts.push({t:x.fin,g:g,mode:x.mode});
    /* les manches jouées ensemble */
    (p.manches||[]).forEach(function(m,i){
      var sa=Number((m.scores||{})[a]), sb=Number((m.scores||{})[b]);
      if(isNaN(sa)||isNaN(sb)) return;
      r.mj++; if(sa<sb) r.ma++; else if(sb<sa) r.mb++;
      var ec=Math.abs(sa-sb);
      if(sa===0&&sb>0&&(!r.humA||sb>r.humA.pts)) r.humA={pts:sb,manche:i+1,mode:x.mode,t:x.fin};
      if(sb===0&&sa>0&&(!r.humB||sa>r.humB.pts)) r.humB={pts:sa,manche:i+1,mode:x.mode,t:x.fin};
    });
    /* qui est tombé le premier */
    if(p.elimines&&p.elimines.length){
      var ia=p.elimines.indexOf(a), ib=p.elimines.indexOf(b);
      if(ia>=0&&(ib<0||ia<ib)) r.elimA++; else if(ib>=0&&(ia<0||ib<ia)) r.elimB++;
    }
  });
  try{
    (folkloreEtat().historique||[]).forEach(function(f){
      var ids=(f.classement||[]).map(function(c){ return c.id; });
      var ia=ids.indexOf(a), ib=ids.indexOf(b); if(ia<0||ib<0) return;
      evts.push({t:f.date||0,g:ia<ib?'a':'b',mode:'folk'});
    });
  }catch(e){}
  evts.sort(function(x,y){ return (x.t||0)-(y.t||0); });
  var sA=0,sB=0;
  evts.forEach(function(e){
    r.j++; var md=r.modes[e.mode]; md[2]++;
    if(e.g==='a'){ r.va++; md[0]++; sA++; sB=0; } else if(e.g==='b'){ r.vb++; md[1]++; sB++; sA=0; } else { sA=0; sB=0; }
    r.meilleureSerieA=Math.max(r.meilleureSerieA,sA); r.meilleureSerieB=Math.max(r.meilleureSerieB,sB);
  });
  r.serie=sA?{qui:a,n:sA}:sB?{qui:b,n:sB}:{qui:null,n:0};
  r.form=evts.slice(-10).map(function(e){ return e.g; });
  return r;
}
function verdictRivalite(r){
  var A=joueur(D,r.a), B=joueur(D,r.b);
  if(r.j<3) return {t:'À peine croisés',s:'Encore '+(3-r.j)+' partie'+(3-r.j>1?'s':'')+' ensemble pour un vrai verdict.'};
  var tot=r.va+r.vb||1, pa=r.va/tot;
  if(pa>=0.7) return {t:A.nom+' est la bête noire de '+B.nom,s:B.nom+' termine derrière '+Math.round(pa*100)+' % du temps.'};
  if(pa<=0.3) return {t:B.nom+' est la bête noire de '+A.nom,s:A.nom+' termine derrière '+Math.round((1-pa)*100)+' % du temps.'};
  if(pa>=0.56) return {t:'Avantage '+A.nom,s:'Mais rien n’est joué.'};
  if(pa<=0.44) return {t:'Avantage '+B.nom,s:'Mais rien n’est joué.'};
  return {t:'Rivalité au couteau',s:'Impossible de les départager.'};
}
function rivalitesChaudes(){
  var ids=D.joueurs.map(function(j){ return j.id; }), l=[];
  for(var i=0;i<ids.length;i++) for(var k=i+1;k<ids.length;k++){
    var r=confrontation(ids[i],ids[k]); if(r.j<3) continue;
    var tot=r.va+r.vb||1, eq=1-Math.abs(0.5-r.va/tot)*2;
    l.push({r:r,chaleur:r.j*(0.35+eq)});
  }
  return l.sort(function(x,y){ return y.chaleur-x.chaleur; }).slice(0,5);
}
function vueDuels(){
  var dispo=D.joueurs.filter(function(j){ return partiesAvecManches().some(function(x){ return x.p.joueurs.indexOf(j.id)>=0; }); });
  if(dispo.length<2) return '';
  if(!duelA||!dispo.some(function(s){return s.id===duelA;})) duelA=dispo[0].id;
  if(!duelB||duelB===duelA||!dispo.some(function(s){return s.id===duelB;})) duelB=dispo.filter(function(s){ return s.id!==duelA; })[0].id;
  var r=confrontation(duelA,duelB), A=joueur(D,duelA), B=joueur(D,duelB), v=verdictRivalite(r);
  var opt=function(cur){ return dispo.map(function(s){ return '<option value="'+s.id+'"'+(s.id===cur?' selected':'')+'>'+esc(s.nom)+'</option>'; }).join(''); };
  var tot=r.va+r.vb, pa=tot?Math.round(r.va/tot*100):50;
  var ligne=function(lib,x,y,suf){ var t=x+y||1;
    return '<div class="rv-l"><b style="color:'+A.couleur+'">'+x+'</b><span><i style="width:'+Math.round(x/t*100)+'%;background:'+A.couleur+'"></i><i style="width:'+Math.round(y/t*100)+'%;background:'+B.couleur+'"></i></span><b style="color:'+B.couleur+'">'+y+'</b><small>'+lib+(suf||'')+'</small></div>'; };
  var hum=function(h,gag,per){ return h?'<div class="rv-h" style="--c:'+gag.couleur+'"><b>'+esc(gag.nom)+'</b> à 0, <b>'+esc(per.nom)+'</b> prend '+h.pts+' points<small>manche '+h.manche+' · '+(h.mode==='libre'?'partie libre':'championnat')+(h.t?' · '+new Date(h.t).toLocaleDateString('fr-FR',{day:'numeric',month:'short'}):'')+'</small></div>':''; };
  var forme=r.form.map(function(g){ return '<i style="background:'+(g==='a'?A.couleur:g==='b'?B.couleur:'#555')+'" title="'+(g==='a'?A.nom:g==='b'?B.nom:'égalité')+'"></i>'; }).join('');
  var chaudes=rivalitesChaudes().filter(function(x){ return !((x.r.a===duelA&&x.r.b===duelB)||(x.r.a===duelB&&x.r.b===duelA)); }).slice(0,3);
  return bloc('<h2 style="margin-bottom:4px">Rivalités</h2><p class="aide" style="margin-bottom:12px">Tout ce qui s’est passé entre deux joueurs : championnat, parties libres et folklore.</p>'
    +'<div class="duel-sel"><select data-duel="a">'+opt(duelA)+'</select><span class="vs">contre</span><select data-duel="b">'+opt(duelB)+'</select></div>'
    +(r.j?'<div class="rv-verdict"><b>'+esc(v.t)+'</b><span>'+esc(v.s)+'</span></div>'
      +'<div class="duel-barre"><span style="width:'+pa+'%;background:'+A.couleur+'"></span><span style="width:'+(100-pa)+'%;background:'+B.couleur+'"></span></div>'
      +'<div class="duel-chiffres"><b>'+r.va+'</b><span>'+r.j+' partie'+(r.j>1?'s':'')+' ensemble</span><b>'+r.vb+'</b></div>'
      +'<div class="rv-ls">'
        +(r.modes.champ[2]?ligne('Championnat',r.modes.champ[0],r.modes.champ[1]):'')
        +(r.modes.libre[2]?ligne('Parties libres',r.modes.libre[0],r.modes.libre[1]):'')
        +(r.modes.folk[2]?ligne('Folklore',r.modes.folk[0],r.modes.folk[1]):'')
        +(r.mj?ligne('Manches gagnées face à l’autre',r.ma,r.mb,' · '+r.mj+' ensemble'):'')
        +((r.elimA||r.elimB)?ligne('Éliminé avant l’autre',r.elimA,r.elimB):'')
        +ligne('Meilleure série',r.meilleureSerieA,r.meilleureSerieB)
      +'</div>'
      +(forme?'<div class="rv-forme"><small>10 dernières</small>'+forme+'</div>':'')
      +(r.serie.n>=2?'<p class="rv-serie">\u{1F525} '+esc(joueur(D,r.serie.qui).nom)+' reste sur '+r.serie.n+' victoires d’affilée contre '+esc(joueur(D,r.serie.qui===duelA?duelB:duelA).nom)+'.</p>':'')
      +((r.humA||r.humB)?'<h3 class="rv-st">Plus grosses humiliations</h3>'+hum(r.humA,A,B)+hum(r.humB,B,A):'')
      :'<p class="aide">Ces deux-là ne se sont pas encore croisés.</p>')
    +(chaudes.length?'<h3 class="rv-st">Les rivalités les plus chaudes</h3>'+chaudes.map(function(x){ var a=joueur(D,x.r.a), b=joueur(D,x.r.b);
        return '<button class="rv-c" data-rv="'+x.r.a+'|'+x.r.b+'"><span style="color:'+a.couleur+'">'+esc(a.nom)+'</span> <b>'+x.r.va+' – '+x.r.vb+'</b> <span style="color:'+b.couleur+'">'+esc(b.nom)+'</span><small>'+x.r.j+' parties</small></button>'; }).join(''):''));
}
document.addEventListener('click',function(e){
  var t=e.target.closest&&e.target.closest('[data-rv]'); if(!t) return;
  var p=t.getAttribute('data-rv').split('|'); duelA=p[0]; duelB=p[1]; render();
});

/* ---------- SUCCÈS ET NIVEAUX ---------- */
var NIVEAUX=[[1,'Poussin','\u{1F423}'],[3,'Coquelet','\u{1F425}'],[6,'Coq de basse-cour','\u{1F414}'],
  [10,'Coq de combat','\u{1F413}'],[15,'Coq d’acier','\u{1F6E1}\uFE0F'],[20,'Coq d’or','\u{1F3C6}'],[30,'Roi du poulailler','\u{1F451}']];
function xpDe(id){
  var xp=0, det={parties:0,victoires:0,coqs:0,manches:0,badges:0};
  partiesJouees(D).forEach(function(p){
    if(p.joueurs.indexOf(id)<0) return; var rg=rangsGeneriques(p);
    xp+=10; det.parties++; if(rg[id]===1){ xp+=30; det.victoires++; } else if(rg[id]===2) xp+=10;
    (p.manches||[]).forEach(function(m){ if(Number((m.scores||{})[id])===0){ xp+=2; det.manches++; } if(m.coq===id&&Number((m.scores||{})[id])===0){ xp+=5; det.coqs++; } });
  });
  try{ (libreEtat().historique||[]).forEach(function(p){
    if(p.joueurs.indexOf(id)<0) return; var rg=rangsGeneriques(p);
    xp+=6; det.parties++; if(rg[id]===1){ xp+=20; det.victoires++; } else if(rg[id]===2) xp+=6;
    (p.manches||[]).forEach(function(m){ if(m.coq===id&&Number((m.scores||{})[id])===0){ xp+=5; det.coqs++; } });
  }); }catch(e){}
  try{ (folkloreEtat().historique||[]).forEach(function(f){
    var ids=(f.classement||[]).map(function(c){ return c.id; }); var i=ids.indexOf(id); if(i<0) return;
    xp+=6; det.parties++; if(i===0){ xp+=20; det.victoires++; }
  }); }catch(e){}
  try{ var nb=badgesDe(D,id).gagnes.length; xp+=nb*40; det.badges=nb; }catch(e){}
  return {xp:xp,det:det};
}
function niveauDe(xp){
  var n=1, besoin=50, reste=xp;
  while(reste>=besoin){ reste-=besoin; n++; besoin=50+n*15; }
  var titre=NIVEAUX[0]; NIVEAUX.forEach(function(t){ if(n>=t[0]) titre=t; });
  return {n:n,reste:reste,besoin:besoin,titre:titre[1],emoji:titre[2],pct:Math.round(reste/besoin*100)};
}
function niveauChip(id){
  var nv=niveauDe(xpDe(id).xp);
  return '<span class="nv-chip" title="'+esc(nv.titre)+'">'+nv.emoji+' Niv. '+nv.n+'</span>';
}
function blocNiveau(id){
  var x=xpDe(id), nv=niveauDe(x.xp), j=joueur(D,id);
  var suivant=null; NIVEAUX.forEach(function(t){ if(!suivant&&t[0]>nv.n) suivant=t; });
  return bloc('<div class="nv-tete"><span class="nv-e">'+nv.emoji+'</span><span><b>Niveau '+nv.n+' · '+esc(nv.titre)+'</b>'
    +'<small>'+x.xp+' XP au total'+(suivant?' · «\u00A0'+suivant[1]+'\u00A0» au niveau '+suivant[0]:'')+'</small></span></div>'
    +'<div class="nv-barre" style="--c:'+j.couleur+'"><i style="width:'+nv.pct+'%"></i></div>'
    +'<p class="aide" style="margin-top:6px">Encore '+(nv.besoin-nv.reste)+' XP pour le niveau '+(nv.n+1)+'. On gagne de l’XP en jouant (10), en gagnant (30), en coquant (5), en gagnant une manche (2) et avec chaque badge (40).</p>');
}
/* annonces : nouveau badge ou nouveau niveau, une fois la partie notée */
var succesMinuteur=null;
function verifierSucces(){
  clearTimeout(succesMinuteur);
  succesMinuteur=setTimeout(function(){
    if(typeof MIROIR!=='undefined'&&MIROIR.actif) return;
    if(typeof syncNoteur==='function'&&typeof syncCode==='function'&&syncCode()&&!syncNoteur()) return;
    var vu={}; try{ vu=JSON.parse(localStorage.getItem('coq:succes-vu')||'{}'); }catch(e){}
    var premier=!Object.keys(vu).length, annonces=[];
    D.joueurs.forEach(function(j){
      var x=xpDe(j.id), nv=niveauDe(x.xp), bg=[]; try{ bg=badgesDe(D,j.id).gagnes.map(function(b){ return b.cle||b.nom; }); }catch(e){}
      var avant=vu[j.id];
      if(avant&&!premier){
        bg.forEach(function(b){ if((avant.b||[]).indexOf(b)<0){ var bd=BADGES.filter(function(z){ return (z.cle||z.nom)===b; })[0];
          annonces.push({j:j,t:(bd&&bd.emo?bd.emo:'\u{1F3C5}')+' '+j.nom+' débloque « '+(bd?bd.nom:b)+' »'}); } });
        if(nv.n>(avant.n||1)) annonces.push({j:j,t:nv.emoji+' '+j.nom+' passe niveau '+nv.n+(niveauDe(0).n!==nv.n&&NIVEAUX.some(function(t){ return t[0]===nv.n; })?' : '+nv.titre+' !':''),niveau:true});
      }
      vu[j.id]={n:nv.n,b:bg};
    });
    try{ localStorage.setItem('coq:succes-vu',JSON.stringify(vu)); }catch(e){}
    if(annonces.length) montrerSucces(annonces.slice(0,6));
  },1200);
}
function montrerSucces(l){
  var el=document.getElementById('succes-ov'); if(el) el.remove();
  el=document.createElement('div'); el.id='succes-ov'; el.className='succes-ov';
  el.innerHTML='<div class="succes-in"><div class="succes-t">Succès débloqués</div>'
    +l.map(function(a){ return '<div class="succes-l" style="--c:'+a.j.couleur+'">'+esc(a.t)+'</div>'; }).join('')
    +'<button class="btn p" data-succes-ok>Bien joué</button></div>';
  document.body.appendChild(el);
  try{ jouerSon('victoire'); }catch(e){}
  try{ if(typeof dire==='function'&&l.length) dire(l.map(function(a){ return a.t.replace(/^\S+\s/,''); }).join('. ')); }catch(e){}
}
document.addEventListener('click',function(e){
  if(e.target.closest&&e.target.closest('[data-succes-ok]')){ var el=document.getElementById('succes-ov'); if(el) el.remove(); }
});

/* ---------- SOIRÉES ET INVITATIONS ---------- */
var SOIREE={liste:null,ouverte:null,donnees:null,charge:false,form:false,moi:null};
function soireeMoi(){ try{ return localStorage.getItem('coq:soiree-moi')||''; }catch(e){ return ''; } }
function soireeCodesConnus(){ try{ return JSON.parse(localStorage.getItem('coq:soirees')||'[]'); }catch(e){ return []; } }
function soireeRetenir(code){ var l=soireeCodesConnus().filter(function(c){ return c!==code; }); l.unshift(code); try{ localStorage.setItem('coq:soirees',JSON.stringify(l.slice(0,12))); }catch(e){} }
function soireeLien(code){ return location.origin+location.pathname+'?soiree='+code; }
function soireeCode(){ var a='ABCDEFGHJKMNPQRSTUVWXYZ23456789', s=''; for(var i=0;i<6;i++) s+=a[Math.floor(Math.random()*a.length)]; return s; }
function soireeQuand(s){ try{ var d=new Date(s.quand); return d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})+' à '+d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}); }catch(e){ return ''; } }
function soireeCharger(code){
  SOIREE.charge=true;
  return sbFetch('/rest/v1/rpc/coq_soiree_lire',{p_code:code}).then(function(d){ SOIREE.charge=false;
    if(d){ SOIREE.ouverte=code; SOIREE.donnees=d; soireeRetenir(code); } else toast('Soirée introuvable'); render(); })
    .catch(function(){ SOIREE.charge=false; toast('Serveur injoignable'); render(); });
}
function vueSoirees(){
  if(dansClaude()) return bloc('<h2>Soirées</h2><p class="aide">Les invitations passent par le serveur : ouvre le site le-coq-by-wass.vercel.app pour créer une soirée.</p>');
  if(SOIREE.ouverte&&SOIREE.donnees) return ficheSoiree();
  var codes=soireeCodesConnus();
  var form=SOIREE.form?'<div class="sr-form">'
      +'<label>Quand<input type="datetime-local" id="sr-quand"></label>'
      +'<label>Où<input id="sr-ou" placeholder="Chez Momo, au café…"></label>'
      +'<label>Un mot<input id="sr-mot" placeholder="Journée 4 du championnat, ramenez les cartes"></label>'
      +'<button class="btn p xl" data-sr-creer>Créer la soirée</button></div>'
    :'<button class="btn p xl" data-sr-nouvelle>\u{1F389} Organiser une soirée</button>';
  return bloc('<h2 style="margin-bottom:4px">Soirées</h2><p class="aide" style="margin-bottom:12px">Crée la prochaine soirée, envoie le lien dans le groupe : chacun dit s’il vient et ce qu’il ramène.</p>'+form)
    +(codes.length?bloc('<h2 style="margin-bottom:8px">Tes soirées</h2>'+codes.map(function(c){ return '<button class="sr-ligne" data-sr-ouvrir="'+c+'"><b>'+c+'</b><span>Ouvrir ›</span></button>'; }).join('')):'');
}
function ficheSoiree(){
  var s=SOIREE.donnees, code=SOIREE.ouverte, rep=s.reponses||{}, moi=soireeMoi();
  var noms=Object.keys(rep), oui=noms.filter(function(n){ return rep[n].statut==='oui'; }),
      pe=noms.filter(function(n){ return rep[n].statut==='peut'; }), non=noms.filter(function(n){ return rep[n].statut==='non'; });
  var choix=D.joueurs.map(function(j){ return j.nom; });
  noms.forEach(function(n){ if(choix.indexOf(n)<0) choix.push(n); });
  var mr=moi&&rep[moi]||{};
  var liste=function(l,cls){ return l.map(function(n){ var j=D.joueurs.filter(function(x){ return x.nom===n; })[0];
    return '<div class="sr-p '+cls+'" style="--c:'+(j?j.couleur:'var(--dim)')+'"><b>'+esc(n)+'</b>'+(rep[n].ramene?'<small>ramène : '+esc(rep[n].ramene)+'</small>':'')+'</div>'; }).join(''); };
  var passe=new Date(s.quand).getTime()<Date.now()-6*3600000;
  return '<button class="pr-retour" data-sr-fermer>‹ Toutes les soirées</button>'
    +bloc('<div class="sr-tete"><span class="sr-e">\u{1F389}</span><div><b>'+esc(soireeQuand(s))+'</b>'+(s.ou?'<small>\u{1F4CD} '+esc(s.ou)+'</small>':'')+'</div></div>'
      +(s.mot?'<p class="sr-mot">'+esc(s.mot)+'</p>':'')
      +'<div class="duo-outils" style="margin-top:10px"><button class="btn" data-sr-partager>\u{1F4E8} Envoyer le lien</button><button class="btn" data-sr-ics>\u{1F4C5} Dans mon agenda</button></div>'
      +'<div class="sr-code">Code '+code+'</div>')
    +bloc('<h2 style="margin-bottom:8px">Ta réponse</h2>'
      +'<select id="sr-moi" class="sr-sel"><option value="">Qui es-tu ?</option>'+choix.map(function(n){ return '<option'+(n===moi?' selected':'')+'>'+esc(n)+'</option>'; }).join('')+'<option value="__autre">Quelqu’un d’autre…</option></select>'
      +'<div class="sr-rep">'
        +['oui','peut','non'].map(function(st){ return '<button class="sr-b'+(mr.statut===st?' on':'')+' '+st+'" data-sr-rep="'+st+'">'+({oui:'\u2705 Je viens',peut:'\u{1F914} Peut-être',non:'\u274C Pas dispo'})[st]+'</button>'; }).join('')
      +'</div><input id="sr-ram" class="sr-in" placeholder="Je ramène… (chips, boissons, cartes)" value="'+esc(mr.ramene||'')+'">'
      +'<button class="btn" data-sr-rep="'+(mr.statut||'oui')+'" style="margin-top:8px;width:100%">Enregistrer ce que je ramène</button>')
    +bloc('<h2 style="margin-bottom:8px">Qui vient · '+oui.length+'</h2>'+(liste(oui,'oui')||'<p class="aide">Personne pour l’instant.</p>')
      +(pe.length?'<h3 class="rv-st">Peut-être</h3>'+liste(pe,'peut'):'')+(non.length?'<h3 class="rv-st">Pas dispo</h3>'+liste(non,'non'):'')
      +(oui.length>=2&&!passe?'<button class="btn p xl" data-sr-lancer style="margin-top:12px">\u{1F0CF} On joue : lancer avec les présents</button>':''));
}
function soireeRepondre(st){
  var sel=document.getElementById('sr-moi'), nom=sel?sel.value:'';
  if(nom==='__autre'){ var x=window.prompt('Ton prénom :',''); if(!x) return; nom=x.trim().slice(0,24); }
  if(!nom){ toast('Choisis ton nom d’abord'); return; }
  try{ localStorage.setItem('coq:soiree-moi',nom); }catch(e){}
  var ram=(document.getElementById('sr-ram')||{}).value||'';
  sbFetch('/rest/v1/rpc/coq_soiree_repondre',{p_code:SOIREE.ouverte,p_nom:nom,p_statut:st,p_ramene:String(ram).slice(0,80)})
    .then(function(d){ if(d) SOIREE.donnees=d; toast(st==='oui'?'À tout à l’heure !':'Réponse enregistrée','ok'); render(); })
    .catch(function(){ toast('Serveur injoignable'); });
}
function soireeICS(){
  var s=SOIREE.donnees, d=new Date(s.quand), f=new Date(d.getTime()+4*3600000);
  var z=function(t){ return t.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,''); };
  var ics='BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Le Coq//FR\r\nBEGIN:VEVENT\r\nUID:'+SOIREE.ouverte+'@le-coq\r\nDTSTAMP:'+z(new Date())+'\r\nDTSTART:'+z(d)+'\r\nDTEND:'+z(f)
    +'\r\nSUMMARY:Soirée du Coq\r\nLOCATION:'+(s.ou||'').replace(/[,;]/g,' ')+'\r\nDESCRIPTION:'+(s.mot||'').replace(/[,;\n]/g,' ')+' '+soireeLien(SOIREE.ouverte)
    +'\r\nBEGIN:VALARM\r\nTRIGGER:-PT2H\r\nACTION:DISPLAY\r\nDESCRIPTION:Soirée du Coq dans 2 heures\r\nEND:VALARM\r\nEND:VEVENT\r\nEND:VCALENDAR';
  var a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'})); a.download='soiree-du-coq.ics'; document.body.appendChild(a); a.click(); a.remove();
}
document.addEventListener('click',function(e){
  var t=e.target.closest&&e.target.closest('[data-sr-nouvelle],[data-sr-creer],[data-sr-ouvrir],[data-sr-fermer],[data-sr-partager],[data-sr-ics],[data-sr-rep],[data-sr-lancer]'); if(!t) return;
  if(t.hasAttribute('data-sr-nouvelle')){ SOIREE.form=true; render(); return; }
  if(t.hasAttribute('data-sr-creer')){
    var q=(document.getElementById('sr-quand')||{}).value; if(!q){ toast('Choisis la date et l’heure'); return; }
    var don={quand:new Date(q).toISOString(),ou:((document.getElementById('sr-ou')||{}).value||'').slice(0,60),mot:((document.getElementById('sr-mot')||{}).value||'').slice(0,140),reponses:{}};
    var code=soireeCode();
    sbFetch('/rest/v1/rpc/coq_soiree_creer',{p_code:code,p_donnees:don}).then(function(){ SOIREE.form=false; SOIREE.ouverte=code; SOIREE.donnees=don; soireeRetenir(code); render(); })
      .catch(function(){ toast('Serveur injoignable'); });
    return; }
  if(t.hasAttribute('data-sr-ouvrir')){ soireeCharger(t.getAttribute('data-sr-ouvrir')); return; }
  if(t.hasAttribute('data-sr-fermer')){ SOIREE.ouverte=null; SOIREE.donnees=null; render(); return; }
  if(t.hasAttribute('data-sr-partager')){
    var s=SOIREE.donnees, txt='\u{1F413} Soirée du Coq '+soireeQuand(s)+(s.ou?' · '+s.ou:'')+'\nDis si tu viens : '+soireeLien(SOIREE.ouverte);
    if(navigator.share) navigator.share({title:'Soirée du Coq',text:txt}).catch(function(){});
    else window.open('https://wa.me/?text='+encodeURIComponent(txt),'_blank');
    return; }
  if(t.hasAttribute('data-sr-ics')){ soireeICS(); return; }
  if(t.hasAttribute('data-sr-rep')){ soireeRepondre(t.getAttribute('data-sr-rep')); return; }
  if(t.hasAttribute('data-sr-lancer')){
    var rep=SOIREE.donnees.reponses||{}, ids=D.joueurs.filter(function(j){ return rep[j.nom]&&rep[j.nom].statut==='oui'; }).map(function(j){ return j.id; });
    brouillon=ids.slice(); folkBrouillon=ids.slice(); libreBrouillon=ids.slice();
    toast(ids.length+' joueurs présents : ils sont cochés pour la partie','ok'); vue='menu'; render(); return; }
});
/* lien d'invitation : ?soiree=CODE ouvre directement la soirée */
setTimeout(function(){
  var c=null; try{ c=new URLSearchParams(location.search).get('soiree'); }catch(e){}
  if(!c||dansClaude()) return;
  c=String(c).toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);
  var sp=document.getElementById('splash'); if(sp&&sp.parentNode){ var b=document.getElementById('bjouer'); if(b) b.click(); }
  setTimeout(function(){ vue='soirees'; render(); soireeCharger(c); },400);
},900);

/* ============================================================
   PROFILS UNIQUES : un même joueur dans tous les championnats,
   ses stats additionnées quel que soit le mode
   ============================================================ */

function registre(){ try{ var l=JSON.parse(localStorage.getItem('coq:profils')||'[]'); return Array.isArray(l)?l:[]; }catch(e){ return []; } }
function ecrireRegistre(l){ try{ localStorage.setItem('coq:profils',JSON.stringify(l)); }catch(e){} }
/* fusionne une liste de joueurs dans le registre (par id, puis par prénom) */
function fusionnerProfils(liste){
  var r=registre(), change=false;
  (liste||[]).forEach(function(j){
    if(!j||!j.id||!j.nom) return;
    var p=r.filter(function(x){ return x.id===j.id; })[0];
    if(p){ if(p.nom!==j.nom||p.couleur!==j.couleur){ p.nom=j.nom; p.couleur=j.couleur; change=true; } return; }
    if(r.some(function(x){ return x.nom.toLowerCase()===j.nom.toLowerCase(); })) return;
    r.push({id:j.id,nom:j.nom,couleur:j.couleur,cree:Date.now()}); change=true;
  });
  if(change) ecrireRegistre(r);
  return r;
}
/* à chaque sauvegarde : les joueurs du championnat ouvert rejoignent le registre,
   et le registre voyage avec le championnat (synchro, sauvegardes) */
function profilsApresSauver(){
  if(!D) return;
  var r=fusionnerProfils(D.joueurs);
  if(D.profils) r=fusionnerProfils(D.profils);
  var s=JSON.stringify(r.map(function(x){ return {id:x.id,nom:x.nom,couleur:x.couleur}; }));
  if(JSON.stringify(D.profils||[])!==s) D.profils=JSON.parse(s);
}
/* un prénom déjà connu dans le registre garde son identifiant */
var ajouterJoueurNomAvant=ajouterJoueurNom;
ajouterJoueurNom=function(nom){
  nom=(nom||'').trim(); if(!nom) return null;
  var p=registre().filter(function(x){ return x.nom.toLowerCase()===nom.toLowerCase(); })[0];
  if(p&&!joueur(D,p.id)&&!D.joueurs.some(function(j){ return j.nom.toLowerCase()===nom.toLowerCase(); })){
    var j={id:p.id,nom:p.nom,couleur:p.couleur}; D.joueurs.push(j); return j; }
  var nj=ajouterJoueurNomAvant(nom); if(nj) fusionnerProfils([nj]); return nj;
};
/* les profils connus mais absents de ce championnat, à ajouter d'une touche */
function profilsAbsents(){ return registre().filter(function(p){ return !joueur(D,p.id); }); }
function blocProfilsAbsents(ctx){
  var l=profilsAbsents(); if(!l.length) return '';
  return '<div class="pa"><span class="pa-t">Profils :</span>'+l.map(function(p){
    return '<button class="pa-b" data-pa="'+ctx+'|'+p.id+'" style="--c:'+p.couleur+'">+ '+esc(p.nom)+'</button>'; }).join('')+'</div>';
}
document.addEventListener('click',function(e){
  var t=e.target.closest&&e.target.closest('[data-pa]'); if(!t) return;
  var v=t.getAttribute('data-pa').split('|'), ctx=v[0], p=registre().filter(function(x){ return x.id===v[1]; })[0]; if(!p) return;
  if(!joueur(D,p.id)) D.joueurs.push({id:p.id,nom:p.nom,couleur:p.couleur});
  if(ctx==='fk'){ if(!folkBrouillon) folkBrouillon=[]; if(folkBrouillon.indexOf(p.id)<0) folkBrouillon.push(p.id); }
  else if(ctx==='lb'){ if(!libreBrouillon) libreBrouillon=[]; if(libreBrouillon.indexOf(p.id)<0) libreBrouillon.push(p.id); }
  else { if(!brouillon) brouillon=[]; if(brouillon.indexOf(p.id)<0) brouillon.push(p.id); }
  sauver(); render(); toast(p.nom+' rejoint la table','ok');
});
/* tous les championnats de l'appareil (celui ouvert compris) */
function tousLesChamps(){
  var l=[D];
  try{ lireListe().ids.forEach(function(x){ if(x.id!==D.id){ var d=lireChamp(x.id); if(d) l.push(d); } }); }catch(e){}
  return l;
}
/* les stats d'un profil, tous championnats et tous modes confondus */
function statsUniverselles(id){
  var s={champ:{j:0,v:0,pod:0},libre:{j:0,v:0,pod:0},folk:{j:0,v:0,pod:0},manches:0,mg:0,coqT:0,coqR:0,points:0,champs:0};
  tousLesChamps().forEach(function(d){
    var vu=false;
    var compte=function(mode,p){
      if(p.joueurs.indexOf(id)<0) return; vu=true; var rg=rangsGeneriques(p), m=s[mode];
      m.j++; if(rg[id]===1) m.v++; if(rg[id]<=2) m.pod++;
      (p.manches||[]).forEach(function(mc){ var sc=Number((mc.scores||{})[id]); if(isNaN(sc)) return;
        s.manches++; s.points+=sc; if(sc===0) s.mg++; if(mc.coq===id){ s.coqT++; if(sc===0) s.coqR++; } });
    };
    partiesJouees(d).forEach(function(p){ compte('champ',p); });
    ((d.libre&&d.libre.historique)||[]).forEach(function(p){ if(p.fait) compte('libre',p); });
    ((d.folklore&&d.folklore.historique)||[]).forEach(function(f){
      var ids=(f.classement||[]).map(function(c){ return c.id; }), i=ids.indexOf(id); if(i<0) return; vu=true;
      s.folk.j++; if(i===0) s.folk.v++; if(i<=1) s.folk.pod++;
    });
    if(vu) s.champs++;
  });
  s.j=s.champ.j+s.libre.j+s.folk.j; s.v=s.champ.v+s.libre.v+s.folk.v;
  return s;
}
function blocUniversel(id){
  var s=statsUniverselles(id), p=registre().filter(function(x){ return x.id===id; })[0]||joueur(D,id);
  if(!s.j) return bloc('<h2 style="margin-bottom:4px">Tous modes confondus</h2><p class="aide">'+esc(p?p.nom:'Ce joueur')+' n’a encore joué aucune partie.</p>');
  var ligne=function(nom,m){ return m.j?'<tr><td>'+nom+'</td><td>'+m.j+'</td><td>'+m.v+'</td><td>'+Math.round(m.v/m.j*100)+' %</td><td>'+m.pod+'</td></tr>':''; };
  return bloc('<h2 style="margin-bottom:4px">Tous modes confondus</h2><p class="aide" style="margin-bottom:10px">Championnat'+(s.champs>1?'s ('+s.champs+')':'')+', parties libres et folklore additionnés.</p>'
    +'<div class="un-t"><div><b>'+s.j+'</b><small>parties</small></div><div><b>'+s.v+'</b><small>victoires</small></div><div><b>'+Math.round(s.v/s.j*100)+' %</b><small>de victoires</small></div><div><b>'+s.coqR+'/'+s.coqT+'</b><small>coqs réussis</small></div></div>'
    +'<table class="un-tab"><thead><tr><th>Mode</th><th>Parties</th><th>Victoires</th><th>Taux</th><th>Podiums</th></tr></thead><tbody>'
    +ligne('Championnat',s.champ)+ligne('Partie libre',s.libre)+ligne('Folklore',s.folk)+'</tbody></table>'
    +(s.manches?'<p class="aide" style="margin-top:8px">'+s.manches+' manches notées, '+s.mg+' gagnées, '+(s.points/s.manches).toFixed(1).replace('.',',')+' points en moyenne par manche.</p>':''));
}
/* l'XP aussi compte tous les modes de tous les championnats */
xpDe=function(id){
  var s=statsUniverselles(id), nb=0; try{ nb=badgesDe(D,id).gagnes.length; }catch(e){}
  var xp=s.champ.j*10+s.champ.v*30+(s.champ.pod-s.champ.v)*10+s.libre.j*6+s.libre.v*20+s.folk.j*6+s.folk.v*20+s.mg*2+s.coqR*5+nb*40;
  return {xp:xp,det:s};
};

/* ============================================================
   REMISE À ZÉRO DEMANDÉE PAR WASS (25 décembre 2026)
   Une seule fois par appareil : toutes les parties et tous les
   championnats sont vidés, les joueurs deviennent des profils uniques.
   Une copie d'avant est gardée sur l'appareil et sur le serveur.
   ============================================================ */
function remiseAZero(){
  var FLAG='coq:remise-20261225';
  try{ if(localStorage.getItem(FLAG)) return; }catch(e){ return; }
  if(dansClaude()){ try{ localStorage.setItem(FLAG,'claude'); }catch(e){} return; }
  try{
    var avant={}; for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); if(k&&k.indexOf('coq')===0&&!/^coq:(secours|avant-remise)/.test(k)) avant[k]=localStorage.getItem(k); }
    var aDesDonnees=Object.keys(avant).some(function(k){ return /^coq:(championnat|ch:)/.test(k); });
    if(!aDesDonnees){ localStorage.setItem(FLAG,'vide'); return; }
    try{ localStorage.setItem('coq:avant-remise',JSON.stringify({quand:Date.now(),cles:avant})); }catch(e){}
    try{ if(typeof sbFetch==='function'&&bkpCle) sbFetch('/rest/v1/rpc/coq_backup_ecrire',{p_cle:bkpCle()+'AVANT',p_donnees:{v:1,quand:Date.now(),cles:avant,joueurs:(D&&D.joueurs.length)||0,parties:0,avantRemise:true}}).catch(function(){}); }catch(e){}
    /* tous les joueurs de tous les championnats deviennent des profils */
    tousLesChamps().forEach(function(d){ fusionnerProfils(d.joueurs); });
    var r=registre();
    var garder=D;
    garder.joueurs=r.map(function(p){ return {id:p.id,nom:p.nom,couleur:p.couleur}; });
    garder.journees=[]; garder.enCours=null; garder.playoffs=null; garder.tournois=[];
    var F0=garder.folklore||{}; garder.folklore={partie:null,historique:[],regles:[],nbPartie:F0.nbPartie,nbManche:F0.nbManche,machineOff:F0.machineOff,fruitsOn:F0.fruitsOn};
    garder.libre={partie:null,historique:[]};
    garder.nom=garder.nom||'Championnat du Coq';
    /* les autres championnats disparaissent */
    try{ lireListe().ids.forEach(function(x){ if(x.id!==garder.id) localStorage.removeItem(cleChamp(x.id)); }); }catch(e){}
    ecrireListe({actif:garder.id,ids:[resumeChamp(garder)]});
    localStorage.removeItem('coq:succes-vu');
    localStorage.setItem(FLAG,String(Date.now()));
    dernierEtat=null; sauver();
    setTimeout(function(){ try{ toast('Nouvelle saison : toutes les parties ont été remises à zéro. Les profils sont gardés.','ok'); }catch(e){} },1800);
  }catch(e){}
}
