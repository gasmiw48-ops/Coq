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
/* le même barème partout : championnat, partie libre et folklore */
var XP={partie:10,victoire:30,second:10,manche:2,coq:5,badge:40};
function xpDe(id){
  var s=statsUniverselles(id), nb=0; try{ nb=badgesDe(D,id).gagnes.length; }catch(e){}
  var pod=s.champ.pod+s.libre.pod+s.folk.pod;
  return {xp:s.j*XP.partie+s.v*XP.victoire+Math.max(0,pod-s.v)*XP.second+s.mg*XP.manche+s.coqR*XP.coq+nb*XP.badge,det:s};
}
/* ce que chacun gagne avec une partie finie */
function xpPartie(p){
  var rg=rangsGeneriques(p);
  return p.joueurs.map(function(id){ var mg=0, cr=0;
    (p.manches||[]).forEach(function(m){ var v=(m.scores||{})[id]; if(v===undefined||v===null||Number(v)>0) return; mg++; if(m.coq===id) cr++; });
    return {id:id,rang:rg[id]||p.joueurs.length,mg:mg,cr:cr,xp:XP.partie+(rg[id]===1?XP.victoire:rg[id]===2?XP.second:0)+mg*XP.manche+cr*XP.coq}; }).sort(function(a,b){ return a.rang-b.rang; });
}
function blocXpPartie(p){
  var l=[]; try{ l=xpPartie(p); }catch(e){ return ''; }
  return bloc('<h2 style="margin-bottom:8px">XP gagnée</h2><div class="xpp">'+l.map(function(x){
    var j=joueur(D,x.id); if(!j) return ''; var nv=niveauDe(xpDe(x.id).xp);
    var det=['partie '+XP.partie,x.rang===1?'victoire '+XP.victoire:x.rang===2?'2e '+XP.second:'',x.mg?x.mg+' manche'+(x.mg>1?'s':'')+' '+x.mg*XP.manche:'',x.cr?x.cr+' coq'+(x.cr>1?'s':'')+' '+x.cr*XP.coq:''].filter(Boolean).join(', ');
    return '<div class="xpp-l" style="--c:'+j.couleur+'"><b>'+esc(j.nom)+'</b><b class="xpp-x">+'+x.xp+' XP</b><span class="xpp-b"><i style="width:'+nv.pct+'%"></i></span><small>'+det+'</small><small class="xpp-v">'+nv.emoji+' Niv. '+nv.n+'</small></div>'; }).join('')+'</div>');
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
    +'<p class="aide" style="margin-top:6px">Encore '+(nv.besoin-nv.reste)+' XP pour le niveau '+(nv.n+1)+'. On gagne de l’XP dans tous les modes : partie jouée (10), victoire (30), 2e place (10), coq réussi (5), manche gagnée (2) et badge (40).</p>');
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
/* un prénom = un joueur : son identifiant a pu changer d'une soirée à l'autre, on rattache tout par le prénom */
function memesIds(id,champs){
  var noms={}, cle=function(n){ return String(n||'').toLowerCase().trim(); }, voir=function(x){ if(x&&x.id&&x.nom) noms[x.id]=cle(x.nom); };
  champs.forEach(function(d){ ((d.folklore&&d.folklore.historique)||[]).forEach(function(f){ (f.classement||[]).forEach(voir); }); (d.profils||[]).forEach(voir); });
  registre().forEach(voir); champs.forEach(function(d){ (d.joueurs||[]).forEach(voir); });
  var nom=noms[id]; if(!nom||D.joueurs.filter(function(j){ return cle(j.nom)===nom; }).length>1) return [id];
  return Object.keys(noms).filter(function(k){ return noms[k]===nom; });
}
function statsUniverselles(id){
  var s={champ:{j:0,v:0,pod:0},libre:{j:0,v:0,pod:0},folk:{j:0,v:0,pod:0},manches:0,mg:0,coqT:0,coqR:0,points:0,champs:0};
  var champs=tousLesChamps(), ids=memesIds(id,champs), lui=function(l){ return l.filter(function(x){ return ids.indexOf(x)>=0; })[0]; };
  champs.forEach(function(d){
    var vu=false;
    var compte=function(mode,p){
      var i=lui(p.joueurs); if(!i) return; vu=true; var rg=rangsGeneriques(p), m=s[mode];
      m.j++; if(rg[i]===1) m.v++; if(rg[i]<=2) m.pod++;
      (p.manches||[]).forEach(function(mc){ var sc=Number((mc.scores||{})[i]); if(isNaN(sc)) return;
        s.manches++; s.points+=sc; if(sc<=0) s.mg++; if(mc.coq===i){ s.coqT++; if(sc<=0) s.coqR++; } });
    };
    partiesJouees(d).forEach(function(p){ compte('champ',p); });
    ((d.libre&&d.libre.historique)||[]).forEach(function(p){ if(p.fait) compte('libre',p); });
    ((d.folklore&&d.folklore.historique)||[]).forEach(function(f){
      var l=(f.classement||[]).map(function(c){ return c.id; }), q=lui(l), i=l.indexOf(q); if(!q) return; vu=true;
      s.folk.j++; if(i===0) s.folk.v++; if(i<=1) s.folk.pod++;
      var dt=f.det&&f.det[q]; if(dt){ s.manches+=dt.n; s.points+=dt.pts; s.mg+=dt.mg; s.coqT+=dt.ct; s.coqR+=dt.cr; }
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

/* ============================================================
   11. POUVOIRS MAISON : Wass crée ses propres pouvoirs
   (rangés dans D.perso, donc synchronisés et sauvegardés)
   ============================================================ */
var PERSO={ouvert:false,edit:null};
function majPouvoirsPerso(){
  try{
    [REGLES,ROUE,MANCHE].forEach(function(arr){ for(var i=arr.length-1;i>=0;i--) if(arr[i].perso) arr.splice(i,1); });
    Object.keys(TIRS).forEach(function(k){ if(TIRS[k]&&TIRS[k].perso) delete TIRS[k]; });
    ((D&&D.perso)||[]).forEach(function(p){
      if(!p.actif) return;
      var r={cle:p.cle,emo:p.emo||'\u2728',nom:p.nom,c:p.c||'#F5B841',ton:'regle',court:p.court||p.nom,regle:p.regle||'',effet:'Pouvoir maison.',perso:true};
      if(p.cat==='manche') r.cat='manche';
      REGLES.push(r); (r.cat==='manche'?MANCHE:ROUE).push(r);
      if(p.desig) TIRS[p.cle]={emo:r.emo,titre:p.nom,qui:'le désigné',phrase:'est désigné : '+(p.court||p.nom),perso:true,chaque:r.cat!=='manche'};
    });
  }catch(e){}
}
function boutonPerso(){
  var n=((D&&D.perso)||[]).filter(function(p){ return p.actif; }).length;
  return '<button class="btn-chaos perso" data-perso-ouvrir="1"><span class="bc-e">\u270F\uFE0F</span><span class="bc-t"><b>Mes pouvoirs</b><small>'
    +(n?n+' pouvoir'+(n>1?'s':'')+' maison dans la roue et la machine':'Crée tes propres pouvoirs')+'</small></span><span class="rd-go">\u203A</span></button>';
}
var COULEURS_PERSO=['#E8483A','#F5B841','#39B89F','#7C9BF2','#E86AA0','#9C86E8','#FF8A3B'];
function fenetrePerso(){
  var l=(D.perso||[]), e=PERSO.edit;
  var liste=l.length?l.map(function(p,i){
    return '<div class="ps-l" style="--c:'+(p.c||'#F5B841')+'"><span class="ps-e">'+esc(p.emo||'\u2728')+'</span><span class="ps-t"><b>'+esc(p.nom)+'</b><small>'+(p.cat==='manche'?'Machine (une manche)':'Roue (toute la partie)')+(p.desig?' · désigne un joueur':'')+'</small><span>'+esc(p.regle||'')+'</span></span>'
      +'<span class="ps-a"><button class="tog'+(p.actif?' on':'')+'" data-perso-tog="'+i+'" aria-label="Activer"><i></i></button><button class="btn lien" data-perso-mod="'+i+'">Modifier</button><button class="btn lien" data-perso-sup="'+i+'">Supprimer</button></span></div>'; }).join('')
    :'<p class="aide">Aucun pouvoir maison pour l’instant.</p>';
  var f=e?'<div class="ps-form"><h3>'+(e.i>=0?'Modifier le pouvoir':'Nouveau pouvoir')+'</h3>'
      +'<div class="ps-ligne"><input id="ps-emo" maxlength="4" value="'+esc(e.emo||'')+'" placeholder="\u{1F525}" class="ps-emo"><input id="ps-nom" maxlength="28" value="'+esc(e.nom||'')+'" placeholder="Nom du pouvoir"></div>'
      +'<input id="ps-court" maxlength="40" value="'+esc(e.court||'')+'" placeholder="En quelques mots (s’affiche dans le bandeau)">'
      +'<textarea id="ps-regle" maxlength="320" rows="3" placeholder="La règle complète, comme tu l’expliquerais à la table">'+esc(e.regle||'')+'</textarea>'
      +'<div class="ps-choix"><button class="sr-b'+(e.cat!=='manche'?' on oui':'')+'" data-perso-cat="partie">\u{1F3A1} Roue · toute la partie</button><button class="sr-b'+(e.cat==='manche'?' on oui':'')+'" data-perso-cat="manche">\u{1F3B0} Machine · une manche</button></div>'
      +'<label class="ps-coche"><input type="checkbox" id="ps-desig"'+(e.desig?' checked':'')+'> Tirer un joueur au sort avant chaque manche</label>'
      +'<div class="ps-cols">'+COULEURS_PERSO.map(function(c){ return '<button class="ps-col'+(e.c===c?' on':'')+'" data-perso-col="'+c+'" style="background:'+c+'" aria-label="Couleur"></button>'; }).join('')+'</div>'
      +'<div class="duo-outils"><button class="btn" data-perso-annuler="1">Annuler</button><button class="btn p" data-perso-garder="1">Enregistrer</button></div></div>'
    :'<button class="btn p xl" data-perso-nouveau="1" style="width:100%">+ Créer un pouvoir</button>';
  return '<div class="fen-tir" id="perso-fen"><div class="fen-in"><button class="fen-x" data-perso-fermer="1">\u2715</button>'
    +'<h2 style="margin:0 0 4px">Mes pouvoirs</h2><p class="aide" style="margin-bottom:12px">Tes pouvoirs rejoignent la roue ou la machine comme les autres. Coupe l’interrupteur pour les retirer sans les effacer.</p>'
    +f+'<div class="ps-liste">'+liste+'</div></div></div>';
}
function ouvrirPerso(){ var x=document.getElementById('perso-fen'); if(x) x.remove(); var d=document.createElement('div'); d.innerHTML=fenetrePerso(); document.body.appendChild(d.firstChild); }
function lirePersoForm(){
  var e=PERSO.edit; if(!e) return;
  var g=function(id){ var x=document.getElementById(id); return x?x.value:''; };
  e.emo=g('ps-emo'); e.nom=g('ps-nom'); e.court=g('ps-court'); e.regle=g('ps-regle');
  var dz=document.getElementById('ps-desig'); if(dz) e.desig=dz.checked;
}
document.addEventListener('click',function(ev){
  var t=ev.target.closest&&ev.target.closest('[data-perso-ouvrir],[data-perso-fermer],[data-perso-nouveau],[data-perso-annuler],[data-perso-garder],[data-perso-cat],[data-perso-col],[data-perso-tog],[data-perso-mod],[data-perso-sup]'); if(!t) return;
  if(!D.perso) D.perso=[];
  if(t.hasAttribute('data-perso-ouvrir')){ PERSO.edit=null; ouvrirPerso(); return; }
  if(t.hasAttribute('data-perso-fermer')){ var x=document.getElementById('perso-fen'); if(x) x.remove(); render(); return; }
  if(t.hasAttribute('data-perso-nouveau')){ PERSO.edit={i:-1,cat:'partie',c:COULEURS_PERSO[D.perso.length%COULEURS_PERSO.length]}; ouvrirPerso(); return; }
  if(t.hasAttribute('data-perso-annuler')){ PERSO.edit=null; ouvrirPerso(); return; }
  if(t.hasAttribute('data-perso-cat')){ lirePersoForm(); PERSO.edit.cat=t.getAttribute('data-perso-cat'); ouvrirPerso(); return; }
  if(t.hasAttribute('data-perso-col')){ lirePersoForm(); PERSO.edit.c=t.getAttribute('data-perso-col'); ouvrirPerso(); return; }
  if(t.hasAttribute('data-perso-garder')){
    lirePersoForm(); var e=PERSO.edit;
    if(!e.nom||!e.nom.trim()){ toast('Donne un nom au pouvoir'); return; }
    if(!e.regle||!e.regle.trim()){ toast('Écris la règle du pouvoir'); return; }
    var p={cle:e.cle||('p'+uid().slice(0,8)),cat:e.cat==='manche'?'manche':'partie',emo:(e.emo||'\u2728').trim(),nom:e.nom.trim(),court:(e.court||'').trim()||e.nom.trim(),regle:e.regle.trim(),desig:!!e.desig,c:e.c||'#F5B841',actif:e.i>=0?D.perso[e.i].actif:true};
    if(e.i>=0) D.perso[e.i]=p; else D.perso.push(p);
    PERSO.edit=null; majPouvoirsPerso(); sauver(); ouvrirPerso(); toast('« '+p.nom+' » est dans '+(p.cat==='manche'?'la machine':'la roue'),'ok'); return; }
  var i=Number(t.getAttribute('data-perso-tog')||t.getAttribute('data-perso-mod')||t.getAttribute('data-perso-sup'));
  if(t.hasAttribute('data-perso-tog')){ D.perso[i].actif=!D.perso[i].actif; majPouvoirsPerso(); sauver(); ouvrirPerso(); return; }
  if(t.hasAttribute('data-perso-mod')){ var q=D.perso[i]; PERSO.edit={i:i,cle:q.cle,cat:q.cat,emo:q.emo,nom:q.nom,court:q.court,regle:q.regle,desig:q.desig,c:q.c}; ouvrirPerso(); return; }
  if(t.hasAttribute('data-perso-sup')){
    if(t.getAttribute('data-confirme')!=='1'){ t.setAttribute('data-confirme','1'); t.textContent='Confirmer ?'; return; }
    D.perso.splice(i,1); majPouvoirsPerso(); sauver(); ouvrirPerso(); return; }
});

/* ============================================================
   10. MODE ARBITRE : chrono par tour + litiges
   ============================================================ */
/* On appuie une fois : chacun a son temps, l'app passe toute seule au joueur suivant,
   en boucle, jusqu'au Stop. qui = le joueur dont c'est le tour, n = numéro du tour.
   Quand quelqu'un coque : coq = {id, f : ceux qui ont encore un tour}, puis tout s'arrête.
   avant = le tour d'avant (pour revenir dessus), note = le coq à cocher dans la feuille. */
var ARB={t:null,marche:false,fin:0,total:0,vu:null,maitre:false,qui:null,n:0,sonne:-1,edit:null,coq:null,avant:null,note:null};
var ARB_S=[10,15,20,30,45,60];
function arbSecondes(){ try{ return Number(localStorage.getItem('coq:chrono-s'))||20; }catch(e){ return 20; } }
function arbReste(){ return ARB.marche?Math.max(0,ARB.fin-Date.now()):arbSecondes()*1000; }
/* l'ordre dans lequel on joue : celui réglé par la table (D.ordreTable), sinon celui de la
   partie ; on part de celui qui commence, et « Sens inverse » le retourne */
function ordreTour(p,lim,jf){
  var l=(D.ordreTable||[]).filter(function(id){ return p.joueurs.indexOf(id)>=0; }); p.joueurs.forEach(function(id){ if(l.indexOf(id)<0) l.push(id); });
  if(p.regles&&reglesManche(p).indexOf('inverse')>=0) l=l.slice().reverse();
  var k=l.indexOf((p.roles&&p.roles.commence)||p.commence); if(k>0) l=l.slice(k).concat(l.slice(0,k));
  var actifs=encoreEnJeu(p,lim); return l.map(function(id){ var j=jf(id)||{nom:'?',couleur:'#F5B841'}; return {id:id,n:j.nom,c:j.couleur,h:actifs.indexOf(id)<0?1:0}; });
}
/* la table à l'écran (même copiée en « Direct »), sinon la partie de la page ouverte */
function arbTous(){
  var tb=document.querySelector('#modale #tb[data-tour]'); if(tb) try{ return JSON.parse(tb.getAttribute('data-tour')); }catch(e){}
  try{ var jf=function(id){ return joueur(D,id); }, p;
    if(vue==='folklore'){ p=folkloreEtat().partie; if(p&&!p.fait) return ordreTour(p,D.limite,jf); }
    if(vue==='libre'){ p=libreEtat().partie; if(p&&!p.fait) return ordreTour(p,libreLim(p),jf); }
    if(vue==='partie'){ p=partieLive(); if(p&&!p.p.fait) return ordreTour(p.p,D.limite,jf); }
    if(vue==='tournoi'){ p=cibleTournoi(); if(p&&!p.p.fait) return ordreTour(p.p,p.lim,p.jf); }
  }catch(e){} return [];
}
function arbOrdre(){ return arbTous().filter(function(x){ return !x.h; }); }
/* la partie que le chrono suit, et un repère qui change à chaque manche */
function arbPartie(){ try{ if(modeTable){ var c=contexteTable(); return c&&c.p; } if(vue==='folklore') return folkloreEtat().partie; if(vue==='libre') return libreEtat().partie; var l=vue==='tournoi'?cibleTournoi():partieLive(); return l&&l.p; }catch(e){ return null; } }
function arbCle(p){ p=p||arbPartie(); return p?(p.id||p.debut||'')+'|'+(p.manches||[]).length:''; }
/* celui qui a coqué pendant le chrono est déjà coché dans la feuille de la manche */
function arbNoter(id,cle){ ARB.note={id:id,cle:cle}; try{ var L=libreEtat().partie; if(L&&!L.fait&&arbCle(L)===cle){ libreCoq=id; if(vue==='libre'&&!modeTable) render(); } }catch(e){} }
function arbNoteCoq(actifs){ var n=ARB.note; return n&&n.cle===arbCle()&&actifs.indexOf(n.id)>=0?n.id:null; }
var LITIGES=[
  ['\u{1F91D}','Deux joueurs collent en même temps','Le collage est validé.'],
  ['\u{1F440}','Quelqu’un a regardé une carte en trop','Une carte de pénalité.'],
  ['\u{1F5E3}\uFE0F','Il a crié « coq » au lieu de toquer','Ça ne compte pas : seul le toc sur la table vaut un coq.'],
  ['\u23F1\uFE0F','Collage d’une figure après la pioche du suivant','Refusé : une figure ou un joker se collent seulement tant que le joueur suivant n’a pas pioché.'],
  ['\u2B50','Étoile collée sur une étoile','Interdit : jamais une étoile sur une étoile.'],
  ['\u{1F6AB}','Collage juste après une étoile collée','Refusé : plus de collage jusqu’à la prochaine carte jetée.'],
  ['\u{1F6E1}\uFE0F','On vise celui qui a coqué','Interdit : il est intouchable, on peut seulement coller une carte de sa main.'],
  ['\u274C','Collage raté','Il reprend sa carte et pioche une carte de pénalité.'],
  ['\u{1F4AD}','Il a revu une carte qu’il connaissait déjà','Interdit : une carte de pénalité.'],
  ['\u{1F5F3}\uFE0F','Cas non prévu','Vote à main levée de la table. Celui qui note tranche en cas d’égalité.']
];
function pouvoirsEnJeu(){
  try{ var F=folkloreEtat(); if(F.partie&&!F.partie.fait) return reglesManche(F.partie).map(function(c){ return REGLES.filter(function(r){ return r.cle===c; })[0]; }).filter(Boolean); }catch(e){}
  return [];
}
function fenetreArbitre(){
  var s=arbSecondes(), pv=pouvoirsEnJeu();
  return '<div class="fen-tir" id="arb-fen"><div class="fen-in arb"><button class="fen-x" data-arb-fermer="1">\u2715</button>'
    +'<h2 style="margin:0 0 10px">\u2696\uFE0F Arbitre</h2>'
    +'<div class="arb-chrono"><button class="arb-rond" id="arb-rond" data-arb-rond="1" data-arb-go="1" aria-label="Lancer le chrono, ou passer au joueur suivant"><b id="arb-n" data-arb-n="1">'+s+'</b><small>secondes</small></button>'
      +'<div class="at-nom" data-arb-nom="1"></div>'
      +'<div class="arb-b"><button class="btn p xl" data-arb-main="1">\u25B6 Lancer</button><button class="btn" data-arb-suiv="1">\u23ED Suivant</button></div><button class="at-ret" data-arb-retour="1" hidden></button>'
      +'<div class="arb-b deux"><button class="btn" data-arb-coq="1">\u{1F413} Coq !</button><button class="btn or-bt" data-or-ouvrir="1"><i data-or-vu="1">\u{1F442}</i> <b>Sans toucher</b></button></div><div class="at-o" data-arb-liste="1"></div>'
      +'<div class="arb-s">'+ARB_S.map(function(v){ return '<button class="pa-b'+(v===s?' on':'')+'" data-arb-s="'+v+'">'+v+' s</button>'; }).join('')+'</div></div>'
    +'<h3 class="rv-st">Un litige ?</h3><div class="arb-l">'+LITIGES.map(function(l,i){ return '<details class="arb-d"><summary><span>'+l[0]+'</span>'+esc(l[1])+'</summary><p>'+esc(l[2])+'</p></details>'; }).join('')+'</div>'
    +(pv.length?'<h3 class="rv-st">Pouvoirs en jeu</h3>'+pv.map(function(r){ return '<details class="arb-d" style="--c:'+r.c+'"><summary><span>'+r.emo+'</span>'+esc(r.nom)+'</summary><p>'+esc(r.regle)+'</p></details>'; }).join(''):'')
    +'</div></div>';
}
/* un seul appareil sonne : le haut-parleur s'il y en a un, sinon celui qui a lancé le chrono */
function arbSonne(){ try{ if(typeof HP!=='undefined'&&HP.moi) return true; if(typeof sonAilleurs==='function'&&sonAilleurs()) return false; }catch(e){} return ARB.maitre; }
function arbDing(){ if(ARB.sonne===ARB.n) return; ARB.sonne=ARB.n; if(arbSonne()) try{ jouerSon('arbTour'); }catch(e){} }
function arbDiffuser(fin){ try{ if(typeof syncDiffuser==='function') syncDiffuser({arb:{e:ARB.marche?'marche':'stop',r:Math.round(arbReste()),t:arbSecondes(),q:ARB.qui,n:ARB.n,c:ARB.coq,k:fin||null,g:fin?arbCle():null}}); }catch(e){} }
/* le chrono de l'autre appareil : même joueur et même temps restant ici */
function arbRecu(a){
  if(!a) return; ARB.maitre=false; ARB.vu=null; try{ if(a.t) localStorage.setItem('coq:chrono-s',String(a.t)); }catch(e){}
  var neuf=a.c&&!ARB.coq; ARB.total=a.t||arbSecondes(); ARB.marche=a.e==='marche'; ARB.qui=a.q||null; ARB.n=a.n||0; ARB.fin=Date.now()+(a.r||0); ARB.coq=a.c||null; ARB.avant=null; if(typeof OR!=='undefined') OR.sourd=Math.max(OR.sourd,Date.now()+650);
  if(neuf) arbCrier(a.c.id); if(a.k){ arbNoter(a.k,a.g); arbCarteFin(a.k); }
  if(ARB.marche) arbDing(); arbHorloge(); arbAfficher();
}
function arbHorloge(){ clearInterval(ARB.t); ARB.t=ARB.marche?setInterval(arbTick,200):null; }
/* rend false quand le dernier tour après un coq est fini */
function arbAvancer(){
  var l=arbOrdre(), ids=l.map(function(x){ return x.id; }), k=ids.indexOf(ARB.qui);
  if(ARB.coq){ var f=ARB.coq.f.filter(function(id){ return ids.indexOf(id)>=0; }); if(!f.length) return false; ARB.qui=f[0]; ARB.coq={id:ARB.coq.id,f:f.slice(1)}; }
  else if(l.length) ARB.qui=ids[(k+1)%ids.length];
  ARB.n++; ARB.vu=null; return true;
}
function arbTick(){
  if(!ARB.marche) return;
  var t=Date.now(), retard=t-ARB.fin, tours=0;
  if(retard>=0){
    /* temps écoulé : au suivant, sans rien toucher (et on rattrape si l'appareil dormait) */
    ARB.avant=null; while(ARB.fin<=t&&tours<2000){ if(!arbAvancer()){ arbFinCoq(ARB.maitre); return; } ARB.fin+=ARB.total*1000; tours++; }
    if(retard<1500){ arbDing(); if(ARB.maitre) arbDiffuser(); } else ARB.sonne=ARB.n;
  } else { var n=Math.ceil(-retard/1000-.02); if(n!==ARB.vu){ ARB.vu=n; if(n<=3&&ARB.total>=10&&arbSonne()) try{ jouerSon('arbTic'); }catch(e){} } }
  arbAfficher();
}
function arbTourNeuf(){ ARB.total=arbSecondes(); ARB.fin=Date.now()+ARB.total*1000; ARB.marche=true; ARB.vu=null; ARB.maitre=true; arbDing(); arbHorloge(); arbAfficher(); arbDiffuser(); }
function arbLancer(){ var l=arbOrdre(); if(l.length&&!l.some(function(x){ return x.id===ARB.qui; })) ARB.qui=l[0].id; ARB.n++; ARB.avant=null; if(!ARB.coq) ARB.note=null; arbTourNeuf(); }
function arbSuivant(){ var l=arbOrdre(); if(!ARB.qui&&l.length) ARB.qui=l[0].id; ARB.avant=null; if(!arbAvancer()){ arbFinCoq(true); return; } if(ARB.marche) arbTourNeuf(); else { arbAfficher(); arbDiffuser(); } }
/* un joueur a fini avant la fin de son temps (signal ou grand bouton) : au suivant, et on peut revenir */
function arbPasser(){ if(!ARB.marche) return; var av={q:ARB.qui,r:arbReste(),c:ARB.coq,t:Date.now()}; arbSuivant(); if(ARB.marche){ ARB.avant=av; arbAfficher(); setTimeout(arbAfficher,7100); } }
function arbRevenir(){ var a=ARB.avant; if(!a) return; ARB.qui=a.q; ARB.coq=a.c; ARB.avant=null; ARB.n++; ARB.sonne=ARB.n; ARB.marche=true; ARB.maitre=true; ARB.vu=null; ARB.total=arbSecondes(); ARB.fin=Date.now()+Math.max(5000,a.r); if(typeof OR!=='undefined') OR.sourd=Date.now()+650; try{ retour('clic'); }catch(e){} arbHorloge(); arbAfficher(); arbDiffuser(); }
/* COQ : celui dont c'est le tour a coqué, chacun des autres joue encore une fois, puis on compte */
function arbCoq(){
  if(ARB.coq) return; var ids=arbOrdre().map(function(x){ return x.id; }); if(ids.length<2) return; var q=ids.indexOf(ARB.qui)>=0?ARB.qui:ids[0], k=ids.indexOf(q);
  ARB.avant=ARB.marche?{q:q,r:arbReste(),c:null,t:Date.now()}:null; var av=ARB.avant; ARB.coq={id:q,f:ids.slice(k+1).concat(ids.slice(0,k))}; arbCrier(q); if(arbSonneIci()) try{ jouerSon('cocorico'); }catch(e){}
  arbAvancer(); arbTourNeuf(); ARB.avant=av; arbAfficher(); setTimeout(arbAfficher,7100);
}
function arbSonneIci(){ ARB.sonne=ARB.n+1; ARB.maitre=true; return arbSonne(); }
/* sur la table en 3D, le coq vole chez celui qui a coqué et chante */
function arbCrier(id){ try{ var s=T3_TB; if(!s||s.fini||!s.cols||!s.cols[id]) return; tb3Envol(s,s.cols[id],'Coq !','#FFD36B',1.5,.3); if(s.coq.visible&&s.coqE.id!==id){ s.coqE.de=s.coq.position.clone(); s.coqE.id=id; s.coqE.t=s.lent?1:0; } s.actif=Math.max(s.actif,s.temps+6); tb3A(s,1.3,function(){ s.coqE.chant=.01; }); tb3A(s,3.3,function(){ s.coqE.chant=0; }); }catch(e){} }
function arbFinCoq(dire){
  var q=ARB.coq&&ARB.coq.id; ARB.marche=false; ARB.coq=null; ARB.qui=null; ARB.avant=null; arbHorloge(); arbAfficher(); if(!q) return;
  arbNoter(q,arbCle()); if(arbSonne()) try{ jouerSon('arbFin'); }catch(e){} arbCarteFin(q); if(dire) arbDiffuser(q);
}
function arbCarteFin(q){
  var j=joueur(D,q)||arbTous().filter(function(x){ return x.id===q; })[0]||{nom:'?'}, noter=!!document.querySelector('[data-tb-noter],[data-folkmanche],[data-lb-pts],.barre-action .btn')&&!(typeof MIROIR!=='undefined'&&MIROIR.actif); arbFermerCarte(); bzFermer();
  var b=document.createElement('div'); b.id='arb-carte'; b.className='tb-lire arb-carte fin'; b.setAttribute('role','dialog');
  b.innerHTML='<span class="tl-e">\u{1F413}</span><b>On retourne les cartes</b><span class="tl-r">'+esc(j.nom||j.n)+' a coqué, tout le monde a joué son dernier tour.</span><div class="ac-b">'+(noter?'<button class="btn p xl" data-arb-noter="1">Noter la manche</button>':'')+'<button class="btn" data-arb-plus="1">Fermer</button></div>'; document.body.appendChild(b);
}
function arbDemarrer(){ if(ARB.marche) arbSuivant(); else arbLancer(); }
function arbStop(){ if(!ARB.marche) return; ARB.marche=false; ARB.coq=null; ARB.avant=null; ARB.maitre=true; try{ retour('clic'); }catch(e){} arbHorloge(); arbAfficher(); arbDiffuser(); }
/* on note la manche : le tour en cours est fini, la suivante repart de celui qui commence */
function arbArreter(dire){ if(!ARB.marche&&!ARB.qui) return; if(ARB.coq) arbNoter(ARB.coq.id,arbCle()); ARB.marche=false; ARB.qui=null; ARB.coq=null; ARB.avant=null; arbHorloge(); arbAfficher(); if(dire) arbDiffuser(); }
function arbChoisir(id){
  if(ARB.edit){ /* régler l'ordre : on touche les prénoms dans l'ordre où on joue */
    if(ARB.edit.indexOf(id)<0) ARB.edit.push(id); else ARB.edit=ARB.edit.slice(0,ARB.edit.indexOf(id)); var tous=arbTous();
    if(ARB.edit.length>=tous.length-1){ tous.forEach(function(x){ if(ARB.edit.indexOf(x.id)<0) ARB.edit.push(x.id); }); var l=ARB.edit.slice(), inv=false; ARB.edit=null;
      try{ var pp=vue==='folklore'||(modeTable&&modeTable.source==='folk')?folkloreEtat().partie:null; inv=!!(pp&&reglesManche(pp).indexOf('inverse')>=0); }catch(e){}
      if(inv) l.reverse(); D.ordreTable=l.concat((D.ordreTable||[]).filter(function(x){ return l.indexOf(x)<0; })); sauver(); if(modeTable) dessinerTable(); toast('Ordre de la table enregistré','ok'); }
    arbAfficher(); return; }
  if(ARB.coq&&ARB.coq.f.indexOf(id)>=0) ARB.coq={id:ARB.coq.id,f:ARB.coq.f.slice(ARB.coq.f.indexOf(id)+1)}; ARB.avant=null; ARB.qui=id; ARB.n++; if(ARB.marche) arbTourNeuf(); else { arbAfficher(); arbDiffuser(); }
}
/* tous les chronos à l'écran (fenêtre et panneau du mode table) disent la même chose */
function arbAfficher(){
  var ms=arbReste(), n=Math.max(0,Math.ceil(ms/1000-.02)), tot=arbSecondes(), base=ARB.marche&&ARB.total?ARB.total:tot, urg=ARB.marche&&n<=Math.min(5,Math.ceil(base*.3));
  var fen=document.getElementById('arb-fen'), pan=document.getElementById('arb-tb'), bz=document.getElementById('arb-buzz'); if(!fen&&!pan&&!bz) return;
  var tous=arbTous(), l=tous.filter(function(x){ return !x.h; }), q=l.filter(function(x){ return x.id===ARB.qui; })[0]||l[0]||null;
  var mettre=function(sel,f){ document.querySelectorAll(sel).forEach(f); }, texte=function(x,t){ if(x.textContent!==t) x.textContent=t; }, classe=function(x,c,v){ if(x.classList.contains(c)!==!!v) x.classList.toggle(c,!!v); };
  mettre('[data-arb-n]',function(x){ texte(x,String(n)); });
  mettre('[data-arb-rond]',function(x){ x.style.setProperty('--p',Math.max(0,Math.min(100,ms/base/10))+'%'); x.style.setProperty('--c',q?q.c:'#F5B841'); classe(x,'urg',urg); });
  var de=q&&/^[aeiouàâéèêëîïôöùûü]/i.test(q.n)?'d’':'de ', html=q?'<small>'+(ARB.coq?'Dernier tour '+de:ARB.marche||ARB.qui?'Au tour '+de:'Commence')+'</small><b style="color:'+q.c+'">'+esc(q.n)+'</b>':'';
  mettre('[data-arb-nom]',function(x){ if(x.getAttribute('data-v')!==html){ x.setAttribute('data-v',html); x.innerHTML=html; } });
  mettre('.btn[data-arb-main]',function(x){ texte(x,ARB.marche?'\u23F9 Stop':'\u25B6 Lancer'); classe(x,'p',!ARB.marche); classe(x,'at-rouge',ARB.marche); });
  /* le coq, le retour en arrière, l'écoute */
  var cq=ARB.coq&&tous.filter(function(x){ return x.id===ARB.coq.id; })[0], av=ARB.avant&&Date.now()-ARB.avant.t<7000&&tous.filter(function(x){ return x.id===ARB.avant.q; })[0];
  mettre('[data-arb-coq]',function(x){ if(!x.hasAttribute('data-court')) texte(x,cq?'\u{1F413} '+cq.n:x.hasAttribute('data-bz')?'\u{1F413} Coq':'\u{1F413} Coq !'); x.disabled=!!cq||l.length<2; classe(x,'on',!!cq); });
  mettre('[data-arb-retour]',function(x){ if(x.hidden===!!av) x.hidden=!av; if(av) texte(x,'\u21B6 '+(cq&&cq.id===av.id?'Pas de coq':'Pas fini')+', revenir à '+av.n); });
  mettre('[data-bz-aide]',function(x){ texte(x,ARB.marche?'Touche n’importe où quand tu as fini':'Touche pour lancer'); });
  if(bz){ bz.style.setProperty('--c',q?q.c:'#F5B841'); classe(bz,'marche',ARB.marche); classe(bz,'urg',urg); }
  mettre('[data-arb-total]',function(x){ texte(x,tot+' s'); });
  mettre('[data-arb-s]',function(x){ classe(x,'on',Number(x.getAttribute('data-arb-s'))===tot); });
  var ed=ARB.edit, peut=!(typeof MIROIR!=='undefined'&&MIROIR.actif), cle=JSON.stringify([tous,ARB.qui,ed,peut]);
  mettre('[data-arb-liste]',function(x){ if(x.getAttribute('data-v')===cle) return; x.setAttribute('data-v',cle);
    x.innerHTML=tous.length<2?'':(ed?'<p>Touche les prénoms dans l’ordre où vous jouez</p>':'')+(ed?tous:l).map(function(j){ var k=ed?ed.indexOf(j.id):-1; return '<button data-arb-j="'+esc(j.id)+'" style="--c:'+j.c+'"'+((ed?k>=0:q&&j.id===q.id)?' class="on"':'')+'>'+(k>=0?(k+1)+'. ':'')+esc(j.n)+'</button>'; }).join('')
      +(peut?'<button class="at-oe" data-arb-edit="1">'+(ed?'Annuler':'\u270E Ordre')+'</button>':''); });
  if(pan){ if(pan.classList.contains('marche')!==ARB.marche){ pan.classList.toggle('marche',ARB.marche); arbPlacer(); } }
  /* le joueur dont c'est le tour s'éclaire sur la table */
  var tour=ARB.marche&&q&&pan?q.id:null; if(typeof T3_TB!=='undefined'&&T3_TB&&!T3_TB.fini) T3_TB.tour=tour;
  mettre('#tb:not(.ok3d) .tb-j[data-j]',function(x){ classe(x,'tour',x.getAttribute('data-j')===tour); });
}
function arbRegler(n){ try{ localStorage.setItem('coq:chrono-s',String(n)); }catch(e){} if(ARB.marche) arbTourNeuf(); else { arbAfficher(); arbDiffuser(); } }
function arbFermerFenetre(){ var y=document.getElementById('arb-fen'); if(y) y.remove(); ARB.edit=null; if(!document.getElementById('arb-tb')&&!document.getElementById('arb-buzz')&&!(typeof SYNC!=='undefined'&&SYNC.code)) arbArreter(false); }
function arbOuvrirFenetre(){ var x=document.getElementById('arb-fen'); if(x) x.remove(); var d=document.createElement('div'); d.innerHTML=fenetreArbitre(); x=d.firstChild; if(document.getElementById('tb')) x.classList.add('sur-table'); document.body.appendChild(x); arbAfficher(); }
/* la décision d'un litige, en grand, lisible par toute la table */
function arbLitige(i){ arbFermerCarte(); var l=LITIGES[i]; if(!l) return; var b=document.createElement('button'); b.id='arb-carte'; b.className='tb-lire arb-carte'; b.innerHTML='<span class="tl-e">'+l[0]+'</span><b>'+esc(l[1])+'</b><span class="tl-r">'+esc(l[2])+'</span><small>Touche pour fermer</small>'; document.body.appendChild(b); }
function arbFermerCarte(){ var x=document.getElementById('arb-carte'); if(x) x.remove(); }
document.addEventListener('click',function(ev){
  var t=ev.target.closest&&ev.target.closest('[data-arb-coq]:not([data-bz]),[data-arb-retour]:not([data-bz]),[data-arb-noter],[data-arb-plus],[data-arb-ouvrir],[data-arb-fermer],[data-arb-go],[data-arb-main],[data-arb-suiv],[data-arb-j],[data-arb-edit],[data-arb-s],[data-arb-pas],[data-arb-plier],[data-arb-litige],#arb-carte'); if(!t) return;
  if(ev.detail>0&&t.blur) t.blur();   /* à la souris, on rend la main au clavier (Espace) */
  if(t.id==='arb-carte'){ if(!t.classList.contains('fin')) arbFermerCarte(); return; }
  if(t.hasAttribute('data-arb-plus')){ arbFermerCarte(); return; }
  if(t.hasAttribute('data-arb-noter')){ arbFermerCarte(); arbFermerFenetre(); var nb=document.querySelector('[data-tb-noter]')||document.querySelector('[data-folkmanche]'), lb=document.querySelector('[data-lb-pts]'); if(!nb&&lb){ lb.scrollIntoView({block:'center'}); lb.focus(); return; } nb=nb||document.querySelector('.barre-action .btn'); if(nb) nb.click(); return; }
  if(t.hasAttribute('data-arb-coq')){ if(!ARB.marche&&!ARB.qui){ var l0=arbOrdre(); if(l0.length) ARB.qui=l0[0].id; } arbCoq(); return; }
  if(t.hasAttribute('data-arb-retour')){ arbRevenir(); return; }
  if(t.hasAttribute('data-arb-litige')){ try{ retour('clic'); }catch(e){} arbLitige(Number(t.getAttribute('data-arb-litige'))); return; }
  if(t.hasAttribute('data-arb-ouvrir')){ arbOuvrirFenetre(); return; }
  if(t.hasAttribute('data-arb-fermer')){ arbFermerFenetre(); return; }
  if(t.hasAttribute('data-arb-go')){ arbDemarrer(); return; }
  if(t.hasAttribute('data-arb-main')){ if(ARB.marche) arbStop(); else arbLancer(); return; }
  if(t.hasAttribute('data-arb-suiv')){ arbSuivant(); return; }
  if(t.hasAttribute('data-arb-j')){ arbChoisir(t.getAttribute('data-arb-j')); return; }
  if(t.hasAttribute('data-arb-edit')){ ARB.edit=ARB.edit?null:[]; arbAfficher(); return; }
  if(t.hasAttribute('data-arb-s')){ arbRegler(Number(t.getAttribute('data-arb-s'))); return; }
  if(t.hasAttribute('data-arb-pas')){ var k=ARB_S.indexOf(arbSecondes()); if(k<0) k=2; arbRegler(ARB_S[Math.max(0,Math.min(ARB_S.length-1,k+Number(t.getAttribute('data-arb-pas'))))]); return; }
  if(t.hasAttribute('data-arb-plier')){ try{ localStorage.setItem('coq:arb-table',arbDeplie()?'0':'1'); }catch(e){} arbTableMaj(); }
});
/* ---------- l'arbitre dans le mode table, à gauche ----------
   Il vit hors de la page de la table : le chrono peut tourner sans la redessiner ni
   renvoyer l'écran en « Direct » à chaque seconde. Grand écran : panneau complet ;
   téléphone : un chrono rond et la balance. */
function arbDeplie(){ try{ return localStorage.getItem('coq:arb-table')!=='0'; }catch(e){ return true; } }
function panneauArbitre(){
  return '<aside class="arb-tb" id="arb-tb" aria-label="Arbitre">'
    +'<div class="at-h"><b>\u2696\uFE0F Arbitre</b><button data-arb-plier="1" aria-label="Réduire l’arbitre">\u2013</button></div>'
    +'<button class="arb-rond at-rond" data-arb-rond="1" data-arb-go="1" aria-label="Lancer le chrono, ou passer au joueur suivant"><b data-arb-n="1"></b><small>secondes</small></button>'
    +'<button class="at-nom" data-arb-nom="1" data-arb-go="1" aria-live="polite"></button>'
    +'<button class="btn p at-go" data-arb-main="1">\u25B6 Lancer</button>'
    +'<div class="at-r"><button class="btn" data-arb-suiv="1">\u23ED Suivant</button><div class="at-s"><button data-arb-pas="-1" aria-label="Moins de temps">\u2212</button><b data-arb-total="1"></b><button data-arb-pas="1" aria-label="Plus de temps">+</button></div></div>'
    +'<div class="at-r at-r2"><button class="btn" data-arb-coq="1">\u{1F413} Coq !</button><button class="btn or-bt" data-or-ouvrir="1"><i data-or-vu="1">\u{1F442}</i> <b>Sans toucher</b></button></div>'
    +'<button class="at-ret" data-arb-retour="1" hidden></button>'
    +'<div class="at-o" data-arb-liste="1"></div>'
    +'<button class="btn at-lit" data-arb-ouvrir="1"><span>Un litige ?</span><span>Litiges et ordre</span></button>'
    +'<div class="at-l"><h4>Un litige ?</h4><div>'+LITIGES.map(function(l,i){ return '<button data-arb-litige="'+i+'"><span>'+l[0]+'</span>'+esc(l[1])+'</button>'; }).join('')+'</div></div>'
    +'<button class="at-mini at-coq" data-arb-coq="1" data-court="1" aria-label="Il a coqué : dernier tour pour les autres">\u{1F413}</button>'
    +'<button class="at-mini at-stop" data-arb-main="1" aria-label="Arrêter le chrono"><i></i></button>'
    +'<button class="at-mini at-bal" data-arb-ouvrir="1" aria-label="Arbitre : litiges et réglages">\u2696\uFE0F</button>'
    +'<button class="at-mini at-depl" data-arb-plier="1" aria-label="Agrandir l’arbitre">\u2696\uFE0F</button></aside>';
}
function arbTableMaj(){
  var tb=document.querySelector('#modale #tb'), voir=!!(tb&&tb.querySelector('.tb-noter')), el=document.getElementById('arb-tb');
  if((ARB.marche||ARB.qui)&&document.querySelector('#modale [data-pts]')) arbArreter(true);   /* on note la manche */
  if(!voir){ if(el){ el.remove(); if(!document.querySelector('#arb-carte.fin')) arbFermerCarte(); arbMarges(0,0,0); if(!(typeof SYNC!=='undefined'&&SYNC.code)&&!document.getElementById('arb-fen')&&!document.getElementById('arb-buzz')) arbArreter(false); ARB.edit=null; } return; }
  if(!el){ var d=document.createElement('div'); d.innerHTML=panneauArbitre(); el=d.firstChild; document.body.appendChild(el); }
  arbAfficher(); if(typeof orAfficher==='function') orAfficher(); arbPlacer();
}
function arbMarges(g,c,b){ var S=document.body.style; [['--arb-g',g],['--arb-c',c],['--arb-b',b],['--arb-v',c&&ARB.marche?1:0]].forEach(function(x){ if(x[1]) S.setProperty(x[0],x[0]==='--arb-v'?'0':x[1]+'px'); else S.removeProperty(x[0]); }); }
/* sa place : sous les pouvoirs et au-dessus du commentaire ; la scène 3D se recadre à côté */
function arbPlacer(petit){
  var el=document.getElementById('arb-tb'), tb=document.getElementById('tb'); if(!el||!tb) return;
  var W=window.innerWidth, H=window.innerHeight, large=W>H, trois=tb.classList.contains('ok3d'), haut=0, y=function(q,bas){ var x=tb.querySelector(q), r=x&&x.getBoundingClientRect(); return r&&r.height?(bas?r.bottom:r.top):null; };
  if(trois) ['.tb-h','.tbi-pv','.tb-cote'].forEach(function(q){ haut=Math.max(haut,y(q,true)||0); }); else haut=(y('.tb-grille')||0)-6;
  var noter=Math.min(H-4,y('.tb-noter')||H-80),   /* la vue 2D défile : il flotte en bas tant que le bouton n'est pas là */
     bas=Math.min(noter,trois&&large?(y('.tb-bas')||noter):noter), h=bas-haut-24, plein=W>=900&&H>520&&large&&h>=434&&arbDeplie()&&petit!==true;
  el.className='arb-tb'+(plein?'':' mini')+(large?'':' debout')+(W>=900&&H>520&&large&&h>=434?' peut':'')+(plein&&h<600?' court':'')+(plein&&h<470?' serre':'')+(ARB.marche?' marche':'');
  var court=plein&&h<600; el.style.top=plein?Math.round(haut+12)+'px':'auto'; el.style.bottom=court?'auto':Math.round(H-bas+(large?12:10))+'px'; el.style.setProperty('--h',Math.round(h)+'px');
  /* il ne tient pas (gros écran, gros textes) : on range les prénoms, et sinon il redevient rond */
  if(plein&&el.offsetHeight>h+2){ el.classList.add('court','serre'); el.style.bottom='auto'; if(el.offsetHeight>h+2){ arbPlacer(true); return; } }
  var w=el.offsetWidth; arbMarges(large&&!trois?w+14:0,large?0:130,!large&&!trois?el.offsetHeight+14:0);
  if(typeof T3_TB!=='undefined'&&T3_TB&&!T3_TB.fini){ T3_TB.cadreSale=true; T3_TB.actif=Math.max(T3_TB.actif,T3_TB.temps+1.5); }
}
if(typeof document!=='undefined'&&document.addEventListener){
  setTimeout(function(){ var m=document.getElementById('modale'); if(m&&typeof MutationObserver!=='undefined') new MutationObserver(arbTableMaj).observe(m,{childList:true}); arbTableMaj(); },0);
  if(typeof window!=='undefined'&&window.addEventListener) window.addEventListener('resize',function(){ if(document.getElementById('arb-tb')) arbPlacer(); });
  document.addEventListener('scroll',function(e){ if(e.target&&e.target.id==='tb'&&document.getElementById('arb-tb')) arbPlacer(); },true);
  document.addEventListener('input',function(e){ if(e.target.matches&&e.target.matches('[data-pts],[data-lb-pts]')) arbArreter(true); });
}
/* le bouton ⚖️ vit à côté de « Mode table » et « Direct », dès qu'une partie est à l'écran */
function boutonArbitre(){ return '<button class="btn-table btn-arb" data-arb-ouvrir="1" aria-label="Arbitre : chrono par tour et litiges">\u2696\uFE0F Arbitre</button>'; }

/* ============================================================
   9. LA SAISON : date de fin, compte à rebours, cérémonie, saison suivante
   ============================================================ */
var SAISON={edit:false};
function saisonDe(d){ if(!d.saison) d.saison={num:1,fin:null}; return d.saison; }
function joursAvant(iso){ var f=new Date(iso+'T23:59:59'), n=Date.now(); return Math.ceil((f.getTime()-n)/86400000); }
function saisonBanniere(){
  var s=saisonDe(D), fini=s.fin&&joursAvant(s.fin)<0;
  if(SAISON.edit) return bloc('<div class="sa-edit"><b>Fin de la saison '+s.num+'</b><input type="date" id="sa-fin" value="'+(s.fin||'')+'"><div class="duo-outils"><button class="btn" data-sa-annuler="1">Annuler</button><button class="btn p" data-sa-garder="1">Enregistrer</button></div></div>');
  if(!s.fin) return '<button class="sa-b" data-sa-edit="1"><span>\u{1F3C6}</span><span><b>Saison '+s.num+'</b><small>Fixe une date de fin pour lancer le compte à rebours</small></span><i>\u203A</i></button>';
  if(fini) return '<button class="sa-b fini" data-sa-ceremonie="1"><span>\u{1F389}</span><span><b>La saison '+s.num+' est terminée</b><small>Touche pour la cérémonie de clôture</small></span><i>\u203A</i></button>';
  var j=joursAvant(s.fin), d=new Date(s.fin+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'long'});
  return '<div class="sa-b"><span>\u{1F3C6}</span><span><b>Saison '+s.num+' · '+(j===0?'dernier jour !':'J−'+j)+'</b><small>Fin le '+d+'</small></span><button class="btn lien" data-sa-edit="1">Changer</button><button class="btn lien" data-sa-ceremonie="1">Clôturer</button></div>';
}
function palmaresSaisons(){
  var l=[]; try{ l=JSON.parse(localStorage.getItem('coq:saisons')||'[]'); }catch(e){}
  if(D.saisonsPassees) D.saisonsPassees.forEach(function(x){ if(!l.some(function(y){ return y.id===x.id; })) l.push(x); });
  if(!l.length) return '';
  return bloc('<h2 style="margin-bottom:8px">Palmarès des saisons</h2>'+l.map(function(x){ return '<div class="sa-p"><b>'+esc(x.nom)+'</b><span>\u{1F947} '+esc(x.champion)+(x.second?' · \u{1F948} '+esc(x.second):'')+(x.troisieme?' · \u{1F949} '+esc(x.troisieme):'')+'</span></div>'; }).join(''));
}
function ceremonie(){
  var s=saisonDe(D), l=classement(D).filter(function(x){ return x.j>0; });
  var ti=[]; try{ ti=titres(D); }catch(e){}
  var el=document.getElementById('cer-ov'); if(el) el.remove();
  el=document.createElement('div'); el.id='cer-ov'; el.className='cer-ov';
  var marche=function(x,r,cls){ return x?'<div class="cer-m '+cls+'" style="--c:'+x.couleur+'"><div class="cer-n">'+esc(x.nom)+'</div><div class="cer-pts">'+x.pts+' pts</div><div class="cer-sol">'+r+'</div></div>':'<div class="cer-m '+cls+' vide"></div>'; };
  el.innerHTML='<div class="cer-in"><div class="cer-t">Fin de la saison '+s.num+'</div><div class="cer-s">'+(l.length?partiesJouees(D).length+' parties · '+D.journees.length+' journées':'Aucune partie jouée')+'</div>'
    +'<div class="cer-podium">'+marche(l[1],'2','p2')+marche(l[0],'1','p1')+marche(l[2],'3','p3')+'</div>'
    +(l[0]?'<div class="cer-champ">\u{1F451} '+esc(l[0].nom)+' est champion du Coq</div>':'')
    +(ti.length?'<div class="cer-titres">'+ti.slice(0,6).map(function(x){ var j=joueur(D,x.qui); return '<div class="cer-ti"><span>'+x.emoji+'</span><b>'+esc(x.nom)+'</b><small>'+esc(j?j.nom:'')+' · '+esc(x.detail||'')+'</small></div>'; }).join('')+'</div>':'')
    +'<div class="duo-outils"><button class="btn" data-cer-fermer="1">Fermer</button><button class="btn p" data-cer-suite="1">Lancer la saison '+(s.num+1)+'</button></div></div>';
  document.body.appendChild(el);
  try{ jouerSon('victoire'); vibrer('victoire'); }catch(e){}
  try{ if(l[0]) setTimeout(function(){ dire('Fin de la saison '+s.num+'. '+(l[2]?'Troisième, '+l[2].nom+'. ':'')+(l[1]?'Deuxième, '+l[1].nom+'. ':'')+'Et le champion du Coq est… '+l[0].nom+' !'); },900); }catch(e){}
}
function saisonSuivante(){
  var s=saisonDe(D), l=classement(D).filter(function(x){ return x.j>0; });
  var rec={id:D.id,nom:(D.nom&&!/^Saison \d+$/.test(D.nom)?D.nom+' · ':'')+'Saison '+s.num,champion:l[0]?l[0].nom:'—',second:l[1]?l[1].nom:'',troisieme:l[2]?l[2].nom:'',fin:Date.now()};
  var hist=[]; try{ hist=JSON.parse(localStorage.getItem('coq:saisons')||'[]'); }catch(e){}
  if(!hist.some(function(x){ return x.id===rec.id; })) hist.push(rec);
  try{ localStorage.setItem('coq:saisons',JSON.stringify(hist)); }catch(e){}
  var num=s.num+1, perso=(D.perso||[]).slice();
  creerChamp('Saison '+num,true);
  D.saison={num:num,fin:null}; D.saisonsPassees=hist; D.perso=perso; majPouvoirsPerso(); sauver(); vue='classement'; render();
}
document.addEventListener('click',function(ev){
  var t=ev.target.closest&&ev.target.closest('[data-sa-edit],[data-sa-annuler],[data-sa-garder],[data-sa-ceremonie],[data-cer-fermer],[data-cer-suite]'); if(!t) return;
  if(t.hasAttribute('data-sa-edit')){ SAISON.edit=true; render(); return; }
  if(t.hasAttribute('data-sa-annuler')){ SAISON.edit=false; render(); return; }
  if(t.hasAttribute('data-sa-garder')){ var v=(document.getElementById('sa-fin')||{}).value; saisonDe(D).fin=v||null; SAISON.edit=false; sauver(); render(); return; }
  if(t.hasAttribute('data-sa-ceremonie')){ ceremonie(); return; }
  if(t.hasAttribute('data-cer-fermer')){ var x=document.getElementById('cer-ov'); if(x) x.remove(); return; }
  if(t.hasAttribute('data-cer-suite')){
    if(t.getAttribute('data-confirme')!=='1'){ t.setAttribute('data-confirme','1'); t.textContent='Sûr ? La saison est archivée'; return; }
    var y=document.getElementById('cer-ov'); if(y) y.remove(); saisonSuivante(); return; }
});
