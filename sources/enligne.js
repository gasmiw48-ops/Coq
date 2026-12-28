/* ============================================================
   LE JEU DU COQ EN LIGNE : L'ÉCRAN ET LE RÉSEAU
   Les cartes restent sur le serveur (fonction Supabase « coq-table », dossier
   serveur) : le téléphone envoie ce que le joueur veut faire, le serveur
   applique les règles et renvoie seulement ce que ce joueur a le droit de voir.
   Contre des robots, tout se passe dans le téléphone (robots.js).
   ============================================================ */
var SB_URL='https://wrfxpnpqlzgfxpjptiqb.supabase.co';
var SB_CLE='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndyZnhwbnBxbHpnZnhwanB0aXFiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4MDAxNzAsImV4cCI6MjExMTM3NjE3MH0.pjqia6TtqT18pt4fb1yrBXczSRRtGCrtb1r-mo1NsFg';
var SITE_PUBLIC='https://le-coq-by-wass.vercel.app';
/* la version de test a son propre serveur : essayer une nouvelle règle ne touche jamais aux parties du vrai site */
var SB_TABLE='coq-table'+(/-git-(?!main-)|-[a-z0-9]{9}-wassim-ed3f\.|^127\.|^localhost$/.test(location.hostname)?'-essai':'');

/* sur le lien d'essai, on le dit en grand : les potes, eux, sont sur le vrai site et ne peuvent pas entrer ici */
function elEssaiHTML(){ var h=location.hostname, e=window.__coqEssai===true||/\.vercel\.app$/.test(h)&&/-git-(?!main-)|-[a-z0-9]{9}-wassim-ed3f\./.test(h); return e?'<a class="el-essai" href="https://le-coq-by-wass.vercel.app/"><b>Lien d’essai</b><span>Tes potes ne peuvent pas venir ici. Touche pour ouvrir le vrai site.</span></a>':''; }

function elParam(n){ try{ return new URLSearchParams(location.search).get(n); }catch(e){ return null; } }
function elLS(k,v){ try{ if(v===undefined) return localStorage.getItem(k); localStorage.setItem(k,v); }catch(e){ return null; } }

/* ---------- transport : Supabase ---------- */
function sbFetch(chemin,corps,entetes){
  var h={apikey:SB_CLE,Authorization:'Bearer '+SB_CLE,'Content-Type':'application/json'};
  if(entetes) for(var k in entetes) h[k]=entetes[k];
  return fetch(SB_URL+chemin,{method:corps?'POST':'GET',
    headers:h,
    body:corps?JSON.stringify(corps):undefined}).then(function(r){
      if(!r.ok) return r.text().then(function(t){ throw new Error(t||('HTTP '+r.status)); });
      return r.json();
    });
}
/* une clé secrète par appareil : elle prouve que c'est bien moi, elle ne s'affiche nulle part */
function elHexa(b){ return Array.from(new Uint8Array(b)).map(function(x){ return ('0'+x.toString(16)).slice(-2); }).join(''); }
function elCle(){ var c=EL.cle||elLS('coq:el:cle'); if(!c||c.length<20){ c=elHexa(crypto.getRandomValues(new Uint8Array(24))); elLS('coq:el:cle',c); } return EL.cle=c; }
/* mon canal privé : le serveur fait le même calcul, personne d'autre ne connaît ce nom */
function elCanal(code){ return crypto.subtle.digest('SHA-256',new TextEncoder().encode('coq:'+EL.moi+':'+elCle())).then(function(b){ return 'coq-'+code+'-'+elHexa(b).slice(0,32); }); }
/* toujours à Paris, à côté de la base : les réponses reviennent vite */
function sbTable(q){ q.moi=EL.moi; q.cle=elCle(); var t0=Date.now(); if(CP.moi&&(q.a==='creer'||q.action&&q.action.type==='rejoindre')) q.jeton=cpJeton(); /* je m'assois avec mon compte : le serveur vérifie */ return sbFetch('/functions/v1/'+SB_TABLE+'?forceFunctionRegion=eu-west-3',q).then(function(r){ r=r||{}; elHeure(r.maintenant,t0); return r; }); }
/* l'heure du serveur : le même chrono pour tout le monde, même si un téléphone n'est pas à l'heure. L'échange le plus rapide est le plus juste. */
function elHeure(m,t0){ if(!m||!t0) return; var t1=Date.now(), k=t1-t0; if(EL.decalK===undefined||k<=EL.decalK+25){ EL.decal=m-(t0+t1)/2; EL.decalK=k; } else EL.decalK+=5; }
function elMaintenant(){ return Date.now()+(EL.robots?0:EL.decal||0); }
var TR_SB={
  serveur:true,
  creer:function(nom,regles){ return sbTable({a:'creer',nom:nom,regles:regles}); },
  voir:function(code,v){ return sbTable({a:'voir',code:code,v:v}); },
  jouer:function(code,action){ return sbTable({a:'jouer',code:code,action:action}); },
  chatLire:function(code,apres){
    return sbFetch('/rest/v1/coq_chat?code=eq.'+code+'&id=gt.'+(apres||0)+'&order=id.asc&limit=80&select=id,auteur,nom,coul,txt,cree');
  },
  chatEcrire:function(code,m){
    return sbFetch('/rest/v1/coq_chat',{code:code,auteur:m.auteur,nom:m.nom,coul:m.coul,txt:m.txt},{Prefer:'return=representation'});
  },
  /* la voix : on se passe les messages WebRTC par un canal Supabase */
  signal:function(code,recu){
    var ch=null, fini=false, attente=[];
    chargerSupabase().then(function(lib){
      if(fini||!lib) return;
      var cli=EL.cli||(EL.cli=lib.createClient(SB_URL,SB_CLE));
      ch=cli.channel('appel-'+code,{config:{broadcast:{self:false}}})
        .on('broadcast',{event:'sig'},function(m){ if(m&&m.payload) recu(m.payload); })
        .subscribe(function(st){ if(st==='SUBSCRIBED'){ ch.pret=true; attente.splice(0).forEach(function(x){ ch.send({type:'broadcast',event:'sig',payload:x}); }); } });
    });
    return {envoyer:function(x){ if(ch&&ch.pret) ch.send({type:'broadcast',event:'sig',payload:x}); else attente.push(x); },
      fermer:function(){ fini=true; try{ if(ch&&EL.cli) EL.cli.removeChannel(ch); }catch(e){} }};
  },
  /* le relais de la voix */
  voix:function(nom,recu){
    var ch=null, fini=false; chargerSupabase().then(function(lib){ if(fini||!lib) return; var cli=EL.cli||(EL.cli=lib.createClient(SB_URL,SB_CLE)); ch=cli.channel(nom,{config:{broadcast:{self:false,ack:false}}}).on('broadcast',{event:'v'},function(m){ if(m&&m.payload) recu(m.payload); }).subscribe(function(st){ ch.pret=st==='SUBSCRIBED'; }); });
    return {envoyer:function(x){ if(ch&&ch.pret) ch.send({type:'broadcast',event:'v',payload:x}); }, fermer:function(){ fini=true; try{ if(ch&&EL.cli) EL.cli.removeChannel(ch); }catch(e){} }};
  },
  /* le serveur prévient sur mon canal privé ; sans réponse, on relit de temps en temps */
  ecouter:function(code,cb){
    var arret=false, canaux=[], direct=false, minuteur=null;
    function sonder(){
      if(arret) return; clearTimeout(minuteur);
      TR_SB.voir(code,EL.version).then(function(r){ if(!arret&&r.etat) cb(r.etat,r.version); },function(){}).then(function(){ if(!arret){ clearTimeout(minuteur); minuteur=setTimeout(sonder,direct?12000:2000); } });
    }
    sonder(); EL.relire=sonder;
    Promise.all([chargerSupabase(),elCanal(code)]).then(function(q){
      if(arret||!q[0]) return;
      try{
        var cli=EL.cli||(EL.cli=q[0].createClient(SB_URL,SB_CLE));
        canaux.push(cli.channel(q[1],{config:{broadcast:{self:false}}}).on('broadcast',{event:'etat'},function(m){ var x=m&&m.payload; if(x&&x.etat) cb(x.etat,x.version); })
          .subscribe(function(st){ var avant=direct; direct=st==='SUBSCRIBED'; EL.direct=direct; majPastilleReseau(); if(direct&&!avant) sonder(); }));
        canaux.push(cli.channel('salle-'+code).on('postgres_changes',{event:'INSERT',schema:'public',table:'coq_chat',filter:'code=eq.'+code},function(m){ if(m&&m.new) chatRecu([m.new]); }).subscribe());
      }catch(e){}
    });
    return function(){ arret=true; EL.relire=null; clearTimeout(minuteur); canaux.forEach(function(c){ try{ EL.cli.removeChannel(c); }catch(e){} }); };
  }
};
/* le téléphone se rallume : on relit la table tout de suite. Contre des robots, le chrono s'arrête quand on ne regarde pas. */
document.addEventListener('visibilitychange',function(){
  if(document.hidden){ EL.cache=Date.now(); return; } if(!EL.ouvert||!EL.etat) return;
  if(EL.robots){ if(EL.cache&&EL.etat.chrono) EL.etat.chrono.fin+=Date.now()-EL.cache; EL.cache=0; } else if(EL.relire) EL.relire();
});
var supabaseCharge=null;
function chargerSupabase(){
  if(supabaseCharge) return supabaseCharge;
  supabaseCharge=new Promise(function(ok){
    if(window.supabase&&window.supabase.createClient) return ok(window.supabase);
    var s=document.createElement('script');
    s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';
    s.onload=function(){ ok(window.supabase||null); }; s.onerror=function(){ ok(null); };
    document.head.appendChild(s);
    setTimeout(function(){ ok(window.supabase||null); },9000);
  });
  return supabaseCharge;
}
function TR(){ return EL.robots?TR_ROBOTS:TR_SB; }

/* ---------- état de l'écran ---------- */
var EL={ouvert:false,code:null,etat:null,version:0,moi:null,stop:null,sel:null,envoi:false,
  depart:null,erreur:null,direct:false,vueRegles:false,dernierLog:0,
  chat:[],chatMax:0,chatOuvert:false,nonLus:0,chatStop:null,sig:null,presents:{}};
function elMoi(){
  var p=elParam('moi'); if(p) return p; if(CP.moi) return CP.moi.siege;   /* ma place est la même sur tous mes téléphones */
  var id=elLS('coq:el:id');
  if(!id){ id='j'+Math.random().toString(36).slice(2,10); elLS('coq:el:id',id); }
  return id;
}
function elNom(){ return CP.moi?CP.moi.nom:elLS('coq:el:nom')||''; }
/* je suis encore à cette table (pas parti, pas enlevé par l'hôte) */
function elPresent(et){ var j=et&&coqJ(et,EL.moi); return !!(j&&!j.parti); }
function elCode(){ var a='ABCDEFGHJKLMNPQRSTUVWXYZ', c=''; for(var i=0;i<4;i++) c+=a[Math.floor(Math.random()*a.length)]; return c; }

function ouvrirEnLigne(code){
  EL.ouvert=true; EL.moi=elMoi(); EL.modesVus=false;
  var box=document.getElementById('enligne');
  if(!box){ box=document.createElement('div'); box.id='enligne'; document.body.appendChild(box); brancherEnLigne(box); }
  box.hidden=false; document.body.classList.add('el-actif');
  if(typeof charger3D==='function') charger3D().then(function(ok){ if(ok&&EL.ouvert) renderEL(); });
  if(code) rejoindreTable(code); else renderEL();
}
function fermerEnLigne(){
  quitterAppel(true);
  if(EL.chatStop) EL.chatStop(); EL.chatStop=null; EL.chat=[]; EL.chatMax=0; EL.nonLus=0; EL.chatOuvert=false;
  if(EL.sig){ EL.sig.fermer(); EL.sig=null; } EL.presents={};
  if(EL.stop) EL.stop(); EL.stop=null; EL.code=null; EL.etat=null; EL.sel=null; roArreter();
  EL.ouvert=false; saFermer(); if(EL.gains){ var gp=EL.gains; EL.gains=null; finPrevoir(gp); } /* parti sans avoir vu ses gains : ils arrivent sur l'accueil */
  var box=document.getElementById('enligne'); if(box){ box.hidden=true; box.innerHTML=''; }
  document.body.classList.remove('el-actif'); if(typeof mn3Rafraichir==='function') mn3Rafraichir();
  try{ history.replaceState(null,'',location.pathname); }catch(e){}
}
function recevoir(etat,version){
  if(!etat||version<=EL.version) return;
  var avant=EL.etat;
  if(EL.code&&avant&&elPresent(avant)&&!elPresent(etat)){ var dehors=EL.parti?'Tu as quitté la partie.':'Tu n’es plus à cette table.'; EL.parti=false; elLS('coq:el:derniere',''); fermerEnLigne(); toast(dehors); return; }
  EL.etat=etat; EL.version=version; if(etat.phase!=='jeu'){ EL.ef=null; if(EL.sel&&EL.sel.mode==='folk') EL.sel=null; }
  signaux(avant,etat); efChange(avant,etat);
  renderEL(); emNouvelles(etat);
}
/* la table a bougé : une partie finie se range, le championnat de l'hôte se met à jour */
function emNouvelles(et){ emSuivre(et); emRanger(et); emSalon(et); }
/* petites vibrations : c'est ton tour, coq, ta carte est collée */
function signaux(a,b){
  try{
    if(!a||!navigator.vibrate) return;
    if(b.phase==='jeu'&&(b.tour===EL.moi&&a.tour!==EL.moi&&!elAvance(a)||a.tour!==EL.moi&&elAvance(b)&&!elAvance(a))) navigator.vibrate(60);
    if(b.coq&&!a.coq) navigator.vibrate([80,60,80]);
  }catch(e){}
}
function connecter(code,etat,version){
  if(EL.stop) EL.stop();
  EL.code=code; EL.etat=etat; EL.version=version; EL.sel=null; EL.erreur=null;
  elLS('coq:el:derniere',code);
  try{ history.replaceState(null,'',location.pathname+'?table='+code+(elParam('local')?'&local=1':'')+(elParam('moi')?'&moi='+elParam('moi'):'')); }catch(e){}
  EL.stop=TR().ecouter(code,recevoir);
  demarrerChat(code);
  demarrerSignal(code);
  renderEL(); emNouvelles(etat);
}
function erreurReseau(e){
  EL.erreur='reseau';
  renderEL();
}
/* refusé à l'entrée : mon compte n'est plus connecté, ou ce prénom est celui d'un compte */
function elRefus(r,sinon){ if(r.sorti){ cpOublier(); toast('Reconnecte-toi à ton compte.'); renderEL(); cpOuvrir('entrer'); return; } toast(r.err||sinon); if(r.pris&&!CP.moi){ renderEL(); cpOuvrir('entrer'); } else renderEL(); }
function creerTable(){
  var nom=elNom(); if(!nom){ elFauteNom(); return Promise.resolve(); } EL.version=0;
  return TR().creer(nom,emReglesNeuves()).then(function(r){ if(!r.code){ elRefus(r,'Impossible de créer la table, réessaie.'); return; } connecter(r.code,r.etat,r.version); },erreurReseau);
}
function rejoindreTable(code){
  code=String(code||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);
  if(code.length!==4){ toast('Le code fait 4 lettres.'); return Promise.resolve(false); } EL.version=0;
  return TR().voir(code).then(function(l){
    if(!l.etat){ EL.code=null; EL.etat=null; toast(l.err||'Aucune table « '+code+' ».'); renderEL(); return false; }
    if(l.membre&&elPresent(l.etat)){ connecter(code,l.etat,l.version); return true; }
    if(!elNom()){ EL.attenteCode=code; elFauteNom(); return false; }
    return TR().jouer(code,{type:'rejoindre',nom:elNom()}).then(function(r){ if(r.err||!r.etat){ EL.attenteCode=code; elRefus(r,'Réessaie.'); return false; } EL.attenteCode=null; connecter(code,r.etat,r.version); return true; });
  }).catch(function(e){ erreurReseau(e); return false; });
}
/* jouer une action. En ligne, le serveur décide ; contre des robots, le moteur du téléphone. discret : pas de message si c'est refusé */
function jouer(a,discret){
  if(efMenteur(a)) return Promise.resolve(false);   /* le menteur annonce d'abord sa carte */
  if(EL.envoi) return new Promise(function(ok){ setTimeout(function(){ jouer(a,discret).then(ok); },60); });
  EL.envoi=true; var code=EL.code;
  if(TR().serveur) return TR().jouer(code,a).then(function(r){
    EL.envoi=false; if(EL.code!==code) return false;
    if(r.etat&&r.version>EL.version) recevoir(r.etat,r.version); else if(r.err||r.absent) renderEL();
    if(r.err||r.absent||r.refus) saRefus(); if(!discret&&(r.err||r.absent)) toast(r.absent?'Cette table n’existe plus.':r.err);
    return !r.err&&!r.absent&&!r.refus;
  },function(){ EL.envoi=false; saRefus(); if(!discret) toast('Pas de connexion : réessaie.'); renderEL(); return false; });
  var r=agirCoq(EL.etat,EL.moi,a,Date.now());
  if(!r.ok){ EL.envoi=false; saRefus(); if(r.err&&!discret) toast(r.err); renderEL(); return Promise.resolve(false); }
  return TR().ecrire(EL.code,EL.version,r.etat).then(function(v){ var avant=EL.etat; EL.etat=r.etat; EL.version=v; EL.envoi=false; signaux(avant,r.etat); renderEL(); return true; });
}

/* ---------- le chrono du tour ----------
   Le même pour tout le monde. A zéro, le téléphone de celui qui joue prévient le serveur ;
   s'il est éteint, les autres s'en chargent : la partie ne reste jamais bloquée. */
var EL_TEMPS=[0,15,20,30,45,60];
function elTemps(){ var v=elLS('coq:el:temps'); v=v===null||v===undefined||v===''?COQ_TEMPS:Number(v); return EL_TEMPS.indexOf(v)>=0?v:COQ_TEMPS; }
function elReste(){ var h=EL.etat&&EL.etat.chrono; return h?Math.max(0,h.fin-elMaintenant()):null; }
function elAQui(et){ return et.phase==='jeu'?(et.pouvoir?et.pouvoir.par:et.tour):null; }
function choixTemps(v,actif){ return '<div class="el-seg el-seg-temps">'+EL_TEMPS.map(function(n){ return '<button class="'+(v===n?'on':'')+'" '+(actif?'data-el-temps="'+n+'"':'disabled')+'>'+(n?n+' s':'Sans')+'</button>'; }).join('')+'</div>'; }
function chronoHTML(){ var h=EL.etat&&EL.etat.chrono; if(!h||EL.etat.phase!=='jeu') return ''; var r=elReste(); return '<span class="el-temps'+(r<=5000?' urg':'')+'" style="--tps:'+Math.min(1,r/h.duree).toFixed(3)+'" role="timer" aria-label="Temps restant"><b>'+Math.ceil(r/1000)+'</b></span>'; }
function chronoMaj(){
  var et=EL.etat, h=et&&et.chrono; if(EL.ouvert&&et&&!h&&et.phase==='jeu'&&!EL.robots&&et.hote===EL.moi&&et.tour!==EL.moi&&elMaintenant()-et.maj>90000&&EL.vuAbs!==et.maj){ EL.vuAbs=et.maj; renderEL(); } if(!EL.ouvert||!h||document.hidden) return; var r=elReste(), s=Math.ceil(r/1000), qui=elAQui(et);
  document.querySelectorAll('#enligne .el-temps').forEach(function(n){ n.style.setProperty('--tps',Math.min(1,r/h.duree).toFixed(3)); var b=n.firstChild; if(b.textContent!==String(s)) b.textContent=s; n.classList.toggle('urg',s<=5); });
  if(qui===EL.moi&&s<=5&&s>0&&EL.tic!==h.k+s){ EL.tic=h.k+s; saSon('tic'); }
  if(r>0||EL.fini===h.k) return; EL.fini=h.k;
  var a=et.joueurs.map(function(j){ return j.id; }), n=a.length, rang=qui===EL.moi?0:qui?((a.indexOf(EL.moi)-a.indexOf(qui)+n)%n):a.indexOf(EL.moi)+1;
  setTimeout(function(){ if(!EL.etat||!EL.etat.chrono||EL.etat.chrono.k!==h.k||elReste()>0){ if(EL.fini===h.k) EL.fini=null; return; } EL.sel=null; jouer({type:'temps'},true).then(function(ok){ if(!ok) setTimeout(function(){ if(EL.fini===h.k) EL.fini=null; },1500); }); },150+rang*900);
}
setInterval(chronoMaj,200);

/* ---------- dessin des cartes ---------- */
/* une carte d'une main : de dos, sauf celles que toute la table voit */
function elMainHTML(et,c,cls,ref){ var vue=c.r&&(et.montree&&et.montree.u===c.u||et.visibles&&et.visibles.indexOf(c.u)>=0); return vue?'<div class="el-vis" data-el-slot="'+ref+'">'+elCarte(c,cls)+'</div>':elDos(cls,'data-el-slot="'+ref+'"'); }
function elCarte(c,cls){
  cls=cls||'';
  if(!c) return '<div class="elc vide '+cls+'"></div>';
  if(c.r==='J') return '<div class="elc face joker '+cls+'"><b>JOKER</b><i>\u{1F0CF}</i><small>14</small></div>';
  if(c.r==='E') return '<div class="elc face etoile '+cls+'"><i>★</i><small>15</small></div>';
  return '<div class="elc face '+(c.c==='r'?'rouge':'noir')+' '+cls+'"><b>'+c.r+'</b><i>'+c.s+'</i><b class="bas">'+c.r+'</b></div>';
}
function elDos(cls,attrs){ return '<div class="elc dos '+(cls||'')+'" '+(attrs||'')+'><span>\u{1F413}</span></div>'; }

/* les pouvoirs de folklore : on réutilise les fiches de la roue */
function elRegle(k){ for(var i=0;i<REGLES.length;i++) if(REGLES[i].cle===k) return REGLES[i]; return {cle:k,nom:k,emo:'✨',regle:''}; }

/* ---------- rendu ---------- */
/* la carte que j'avais choisie n'est plus là (collée par un autre, échangée, manche finie) : on oublie le choix */
function elSelValide(){ var s=EL.sel, e=EL.etat, c; if(s&&s.mode==='folk'&&(!e||e.phase!=='jeu'||e.pouvoir)){ EL.sel=null; return; } if(!s||s.mode!=='pret'&&s.mode!=='valet') return; var q=s.slot||s.slot1; c=e&&e.phase==='jeu'&&e.mains[q.j]&&e.mains[q.j][q.i]; if(!c||c.u!==(s.mode==='valet'?q.u:s.uid)||s.mode==='valet'&&!(e.pouvoir&&e.pouvoir.par===EL.moi)) EL.sel=null; }
/* je peux piocher : c'est mon tour, ou les pouvoirs d'un autre se terminent et je suis le suivant (le moteur le dit dans « avance ») */
function elPeutPiocher(et){ return et.phase==='jeu'&&!!(et.tour===EL.moi&&et.etape==='debut'&&!et.pouvoir||elAvance(et)); }
/* en ligne, le serveur le dit ; contre des robots, c'est ce téléphone qui a toutes les cartes */
function elAvance(et){ return EL.robots?coqAvance(et,EL.moi):et.avance||''; }
/* la carte touchée, avec son numéro : si elle part avant que le coup arrive, le serveur le voit */
function elVise(slot){ var c=EL.etat.mains[slot.j]&&EL.etat.mains[slot.j][slot.i]; return c?{j:slot.j,i:slot.i,u:c.u}:slot; }
/* on peut encore coller une carte sur le dessus de la défausse ? Une figure : tant que le suivant n'a pas pioché */
function elCollable(et){ var d=coqDessus(et); return !!d&&!et.interdit&&!coqPasDeCollage(et,EL.moi,null)&&coqFenetreOuverte(et,d,elMaintenant())&&!(d.r==='J'&&!d.f&&coqJokerEnCours(et,d.u)); }
/* la carte que je regarde va sur la défausse : je peux la coller sans la reposer */
function elVuColle(et){ var v=et.vus&&et.vus[EL.moi], x=v&&v.length===1&&v[0]; return !!(x&&x.c&&x.c.r&&x.j!=='pioche'&&et.mains[x.j]&&(x.j===EL.moi||(et.mains[EL.moi]||[]).some(Boolean))&&coqQui(et,'zig')!==EL.moi&&elCollable(et)&&!coqPasDeCollage(et,EL.moi,{j:x.j,i:x.i})&&!coqCollable(et,x.c,coqDessus(et))); }
/* un signe double ne passe jamais seul à la ligne */
function elTypo(h){ return h.replace(/>[^<]+</g,function(s){ return s.replace(/ ([:;!?\u00BB])/g,'\u00A0$1').replace(/\u00AB /g,'\u00AB\u00A0'); }); }
function renderEL(){
  var box=document.getElementById('enligne'); if(!box||!EL.ouvert) return; elSelValide(); elMicro(); if(EL.code) efNoter(EL.etat);
  var h;
  if(EL.erreur==='reseau') h=vueErreurEL();
  else if(!EL.code||!EL.etat||!elPresent(EL.etat)) h=vueAccueilEL();
  else if(EL.etat.phase==='salon') h=vueSalonEL();
  else h=vueTableEL();
  var saisie=box.querySelector('[data-el-msg]'), garde=null;
  if(saisie) garde={v:saisie.value,f:document.activeElement===saisie,a:saisie.selectionStart,b:saisie.selectionEnd};
  var sal=saAfficher(box), pg=box.querySelector(':scope > .el-page'); if(!pg){ pg=document.createElement('div'); pg.className='el-page'; box.appendChild(pg); } if(sal&&saEnJeu()) h=vueSalleEL();
  var loi=box.querySelector('[data-ef-loi]'), lf=loi&&document.activeElement===loi; if(loi) EL.loi=loi.value;
  pg.innerHTML=elTypo('<div class="el-in">'+h+'</div>'+overlaysEL()+panneauChatEL());
  /* une nouvelle page commence toujours en haut */
  var pageEL=EL.erreur==='reseau'?'e':!EL.code||!EL.etat?'a':EL.etat.phase==='salon'?'s':'j'; if(EL.page!==pageEL){ EL.page=pageEL; box.scrollTop=0; }
  if(EL.loi&&(loi=box.querySelector('[data-ef-loi]'))){ loi.value=EL.loi; if(lf) loi.focus(); }
  if(garde){ var s2=box.querySelector('[data-el-msg]'); if(s2){ s2.value=garde.v; if(garde.f){ s2.focus(); try{ s2.setSelectionRange(garde.a,garde.b); }catch(e){} } } }
  var fil=box.querySelector('.ch-fil'); if(fil) fil.scrollTop=fil.scrollHeight;
  if(sal) saPageFaite(); else if(typeof placerTable3D==='function') placerTable3D();
  var champ=box.querySelector('[data-el-nom]');
  if(champ) champ.oninput=function(){ elLS('coq:el:nom',champ.value.trim().slice(0,16)); if(elNom()){ EL.fauteNom=false; var fn=champ.closest('.faute'); if(fn) fn.classList.remove('faute'); } };
}
function majPastilleReseau(){
  var p=document.querySelector('.el-reseau'); if(p) p.className='el-reseau'+(EL.direct?' ok':'');
}
/* avec qui on joue : ses amis ou des robots. Le dernier choix reste sur le téléphone */
function elAvec(){ return SA_ESSAI&&elLS('coq:el:avec')==='robots'?'robots':'amis'; }
/* contre des robots : libre ou folklore (un championnat ne se joue pas contre eux) */
function roMode(){ return emDernier()==='folklore'?'folklore':'libre'; }
/* un, deux ou trois robots, avec leur coq : on touche, ça part */
function boutonsRobots(){
  if(!SA_ESSAI) return ''; var g=roGardee();
  return (g?'<button class="el-btn or" data-el-robots="suite">Reprendre ma partie (manche '+g.etat.manche+')</button>':'')
    +'<div class="ea-nb">'+[1,2,3].map(function(n){ return '<button data-el-robots="'+n+'"><span>'+[1,2,3].slice(0,n).map(function(i){ return '<img src="'+saImage('pq-'+i)+'" alt="" width="120" height="120">'; }).join('')+'</span><b>'+n+' robot'+(n>1?'s':'')+'</b></button>'; }).join('')+'</div>';
}
/* il manque le prénom : on le dit sous la case, et on y va */
function elFauteNom(){ EL.fauteNom=true; renderEL(); var c=document.querySelector('#enligne [data-el-nom]'); if(c){ c.focus(); try{ c.scrollIntoView({block:'center'}); }catch(e){} } }
function elChampNom(noms,titre){
  return '<div class="ea-nom'+(EL.fauteNom&&!elNom()?' faute':'')+'"><label class="el-lab" for="ea-nom">'+titre+'</label>'
    +'<input class="el-champ" id="ea-nom" data-el-nom maxlength="16" autocomplete="off" placeholder="Ex. Wass" aria-describedby="ea-faute" value="'+esc(elNom())+'">'
    +'<p class="ea-faute" id="ea-faute" role="alert">Écris ton prénom pour continuer.</p>'
    +(noms.length?'<div class="el-puces">'+noms.map(function(n){ return '<button class="el-puce'+(n===elNom()?' on':'')+'" data-el-prenom="'+esc(n)+'">'+esc(n)+'</button>'; }).join('')+'</div>':'')+'</div>';
}
function vueErreurEL(){
  var site=/vercel\.app$/.test(location.hostname), rob=SA_ESSAI?'<section class="ea-robots"><h2>En attendant, contre des robots</h2><p>Ça marche sans connexion.</p>'+boutonsRobots()+'</section>':'';
  return '<div class="el-tete"><button class="el-x" data-el-fermer>‹ Retour</button></div><div class="el-carte-info">'
    +(site?'<h2>Pas de connexion au serveur du jeu</h2><p>Vérifie ton réseau, puis réessaie.</p>'
      :'<h2>Le jeu en ligne ne s’ouvre pas ici</h2><p>Dans Claude, la page n’a pas le droit de se connecter au serveur du jeu. Ouvre l’app sur son site :</p><p class="el-lien">'+SITE_PUBLIC.replace('https://','')+'</p><a class="el-btn prim" href="'+SITE_PUBLIC+'" target="_blank" rel="noopener">Ouvrir le site</a>')
    +'<button class="el-btn'+(site?' prim':'')+'" data-el-reessayer>Réessayer</button>'+rob+'</div>';
}
function vueAccueilEL(){
  if(n3Voulu()&&!SA.non) setTimeout(n3ChargerSalle,500); /* la table se prépare pendant qu'on choisit */
  var noms=[]; try{ noms=(D&&D.joueurs||[]).map(function(j){ return j.nom; }).slice(0,8); }catch(e){}
  var code=EL.attenteCode||elParam('table')||'', der=elLS('coq:el:derniere');
  var invite=!!code, mode=emDernier();
  var rob=!invite&&elAvec()==='robots', chrono='<div class="ea-temps"><span class="el-lab">Chrono par tour</span>'+choixTemps(elTemps(),true)+'<p>À zéro, le tour passe tout seul au suivant.</p></div>';
  return '<div class="ea-hero'+(invite?' petit':'')+'"><button class="el-x" data-el-fermer>‹ Retour</button>'+cpCoinHTML()+'<img src="'+saImage('el-accueil')+'" alt="" width="1500" height="833"><div class="ea-t"><h1>'+(invite?'Table '+esc(code):'Jouer en ligne')+'</h1><p>'+(invite?(CP.moi?'On t’attend, '+esc(CP.moi.nom)+'.':'On t’attend. Écris ton prénom et entre.'):rob?'Seul contre les robots, quand tu veux.':'Chacun sur son téléphone, à la même table. De\u00A02\u00A0à\u00A0'+COQ_MAX+'\u00A0joueurs.')+'</p></div></div>'
    +'<div class="ea-corps'+(invite?' seul':'')+'">'+elEssaiHTML()
    +(invite?'':'<div class="ea-g">'+(SA_ESSAI?'<div class="ea-avec" role="tablist" aria-label="Avec qui tu joues"><button role="tab" aria-selected="'+!rob+'" class="'+(rob?'':'on')+'" data-ea-avec="amis">Avec mes amis</button><button role="tab" aria-selected="'+rob+'" class="'+(rob?'on':'')+'" data-ea-avec="robots">Contre des robots</button></div>':'')
      +emChoixHTML(rob?roMode():mode,true,'data-em-mode',rob)+'</div>')
    +(rob?'<div class="ea-d ea-robots"><span class="el-lab">Contre combien de robots ?</span>'+boutonsRobots()+(CP.moi?cpCarteHTML():elChampNom(noms,'Ton prénom (si tu veux)'))+chrono+'</div>'
      :'<div class="ea-d">'+(CP.moi?cpCarteHTML()+(invite?'':cpAmisHTML()):elChampNom(noms,'Ton prénom'))
    +(invite?'<div class="el-rej invite"><input class="el-champ code" data-el-code maxlength="4" aria-label="Code de la table" value="'+esc(code)+'" autocapitalize="characters" autocomplete="off"><button class="el-btn prim gros" data-el-rejoindre>Rejoindre la table</button></div><button class="el-lienbtn" data-el-sanscode>Créer ma propre table</button>'
      :'<button class="el-btn prim gros" data-el-creer>Créer une table '+(mode==='libre'?'libre':'de '+emMode(mode).n.toLowerCase())+'</button>'
      +'<div class="el-rej"><input class="el-champ code" data-el-code maxlength="4" placeholder="ABCD" aria-label="Code de la table" value="" autocapitalize="characters" autocomplete="off"><button class="el-btn" data-el-rejoindre>Rejoindre avec un code</button></div>')
    +(der&&der!=='ROBO'&&!code?'<button class="el-lienbtn" data-el-retour="'+esc(der)+'">Revenir à ma dernière table ('+esc(der)+')</button>':'')
    +(CP.moi?'':cpProposerHTML())+(invite?'':chrono)+'</div>')
    +'</div>';
}
/* depuis une version de test, l'invitation mène à cette même version : le vrai site ne connaît pas ses tables */
function lienTable(){ return (/^le-coq-by-wass-[a-z0-9-]+\.vercel\.app$/.test(location.hostname)?location.origin:SITE_PUBLIC)+'/?table='+EL.code; }
function limiteEL(R,hote){ return '<div class="el-lab" style="margin-top:14px">Éliminé à</div><div class="el-seg">'+[50,100,150,200].map(function(n){ return '<button class="'+(R.limite===n?'on':'')+'" '+(hote?'data-el-limite="'+n+'"':'disabled')+'>'+n+'</button>'; }).join('')+'</div>'; }
function vueSalonEL(){
  var et=EL.etat, hote=et.hote===EL.moi, R=et.regles, folk=R.mode==='folklore';
  if(et.solo) return '<div class="el-tete"><button class="el-x" data-el-quitter>‹ Quitter</button><span class="el-titre">Contre les robots</span></div><div class="es-coqs">'+et.joueurs.map(function(j){ return '<div class="es-j" style="--jc:'+j.coul+'"><img src="'+esc(saPhoto(j))+'" alt="" width="208" height="208"><b>'+esc(j.nom)+'</b><small>'+(j.id===EL.moi?'toi':'robot')+'</small></div>'; }).join('')+'</div><div class="el-bloc es-mode">'+efSalonHTML(et,true)+limiteEL(R,true)+'<div class="el-lab" style="margin-top:14px">Chrono par tour</div>'+choixTemps(R.temps||0,true)+'</div>'+suiteEL(et,true)+'<div class="es-lancer"><button class="el-btn prim gros" data-el-demarrer>Lancer la partie</button></div>';
  var h=elEssaiHTML()+'<div class="el-tete"><button class="el-x" data-el-quitter>‹ Quitter</button><span class="el-titre">Ta table</span>'
    +'<span class="el-reseau'+(EL.direct?' ok':'')+'"></span></div>'
    +'<div class="el-codebox"><span>Code de la table</span><b>'+EL.code+'</b>'
    +'<button class="el-btn prim" data-el-partager>Inviter</button></div>'
    +(et.joueurs.length<2?'<p class="el-aide">Envoie le lien à tes potes. Ou dis-leur le code : ils le tapent dans « En ligne ».</p>':'')
    +'<div class="es-coqs">'+et.joueurs.map(function(j){ return '<div class="es-j" style="--jc:'+j.coul+'"><img src="'+esc(saPhoto(j))+'" alt="" width="208" height="208"><b>'+esc(j.nom)+'</b><small>'+(j.id===EL.moi?'toi':j.id===et.hote?'l’hôte':'')+'</small>'+(hote&&j.id!==EL.moi?'<button class="es-x" data-el-enlever="'+esc(j.id)+'" aria-label="Enlever '+esc(j.nom)+'">✕</button>':'')+'</div>'; }).join('')
    +(et.joueurs.length<COQ_MAX?'<div class="es-j libre"><span>+</span><b>Place libre</b><small></small></div>':'')+'</div>';
  h+=cpSalonHTML(et)+'<div class="el-bloc es-mode">'+(hote?emChoixHTML(R.mode,true,'data-el-mode'):'<div class="em-un" style="--mc:'+emMode(R.mode).c+'"><img src="'+saImage('el-mode-'+R.mode)+'" alt="" width="480" height="336"><div><b>'+emMode(R.mode).n+'</b><p>'+emMode(R.mode).t+'</p></div></div>')
    +(R.mode==='championnat'?emChampHTML(et):limiteEL(R,hote))
    +'<div class="el-lab" style="margin-top:14px">Chrono par tour</div>'+choixTemps(R.temps||0,hote);
  if(folk) h+=efSalonHTML(et,hote);
  h+='</div>';
  if(R.mode!=='championnat') h+=suiteEL(et,hote);
  h+='<div class="es-lancer">'+(hote?'<button class="el-btn prim gros" data-el-demarrer '+(et.joueurs.length<2?'disabled':'')+'>'+(et.joueurs.length<2?'Il manque un joueur':'Lancer la partie')+'</button>'
    :'<p class="el-attente">'+esc(coqNom(et,et.hote))+' va lancer la partie…</p>')+'</div>';
  h+=blocAppel(false)+blocChatSalon();
  return h;
}
/* qui commencera : le gagnant d'avant si on enchaîne, sinon le sort */
/* coq bridé : on coque à partir du début du 4e tour de table */
function elBride(et){ return 'Coq bridé : on coque à partir du 4e tour de table, on en est au '+(et.tdt===1?'1er':et.tdt+'e'); }
function suiteEL(et,hote){
  var s=et.suite, j=s&&coqJ(et,s.id), x=j&&coqSuite(et,elMaintenant()); if(!j) return '<p class="el-aide es-sort">Un tirage au sort dira qui commence.</p>';
  return '<div class="el-bloc es-suite"><div><b>Bonus du gagnant</b><p>'+(x?esc(j.nom)+' a gagné'+(s.serie>1?' '+s.serie+' fois de suite':'')+' : il commence à \u2212'+Math.abs(x.v)+'.':'Éteint : un tirage au sort dira qui commence.')+'</p></div>'
    +'<button class="lb-tog'+(x?' on':'')+'" role="switch" aria-checked="'+!!x+'" aria-label="Bonus du gagnant" '+(hote?'data-el-suite':'disabled')+'><i></i></button></div>';
}
function nbBoutons(cle,v,min,max,actif){
  return '<span class="el-pm"><button '+(actif&&v>min?'data-el-nb="'+cle+'" data-d="-1"':'disabled')+'>−</button><b>'+v+'</b>'
    +'<button '+(actif&&v<max?'data-el-nb="'+cle+'" data-d="1"':'disabled')+'>+</button></span>';
}
function listeFolk(l,quoi,hote){
  if(!l.length) return '';
  return '<div class="el-lab" style="margin-top:12px">'+(quoi==='partie'?'Pour toute la partie':'À chaque manche')+'</div>'
    +l.map(function(k){ var r=elRegle(k);
      return '<div class="el-pv"><span class="el-pv-e">'+r.emo+'</span><div><b>'+esc(r.nom)+'</b><p>'+esc(r.regle)+'</p></div>'
        +(hote?'<button class="el-pv-x" data-el-retirer="'+quoi+':'+k+'">✕</button>':'')+'</div>'; }).join('');
}

/* la table de jeu */
function vueTableEL(){
  var et=EL.etat, moi=EL.moi, mien=et.mains[moi]||[], monTour=et.phase==='jeu'&&et.tour===moi;
  var autres=et.joueurs.filter(function(j){ return j.id!==moi; });
  var h='<div class="el-tete"><button class="el-x" data-el-quitter>‹</button>'
    +'<span class="el-titre">Manche '+et.manche+' · <b>'+EL.code+'</b></span>'
    +(et.regles.mode==='folklore'?'<button class="el-folkbtn" data-el-voirfolk>\u{1F3A1}</button>':'')
    +'<button class="el-folkbtn" data-el-chat>\u{1F4AC}'+(EL.nonLus?'<i class="ch-badge">'+EL.nonLus+'</i>':'')+'</button>'
    +'<button class="el-folkbtn'+(APPEL.actif?' appel-on':'')+'" data-el-'+(APPEL.actif?'muet':'appel')+'>'+(APPEL.actif?(APPEL.muet||elMuet()?'\u{1F507}':'\u{1F399}️'):'\u{1F4DE}')+'</button>'
    +'<span class="el-reseau'+(EL.direct?' ok':'')+'"></span></div>';
  if(APPEL.actif||enAppel().length) h+=blocAppel(true);
  h+=bandeauFolk(et)+efDockHTML(et);
  if(t3pret()){
    var moiJ3=coqJ(et,moi);
    return h+'<div class="el-3d" id="el3d"></div>'
      +'<div class="el-statut">'+chronoHTML()+statutEL(et)+'</div>'+actionsEL(et)

      +journalEL(et);
  }
  /* les adversaires */
  h+='<div class="el-adv n'+Math.min(autres.length,4)+'">'+autres.map(function(j){
    var m=et.mains[j.id], tour=et.phase==='jeu'&&et.tour===j.id;
    var badges=(et.coq&&et.coq.par===j.id?'<span class="el-bdg coq">\u{1F413} coq</span>':'')
      +(et.bloques[j.id]?'<span class="el-bdg">★ bloqué</span>':'')
      +(et.pouvoir&&et.pouvoir.par===j.id?'<span class="el-bdg pv">pouvoir…</span>':'')
      +(j.elimine?'<span class="el-bdg">éliminé</span>':'');
    return '<div class="el-j'+(tour?' tour':'')+(j.elimine?' out':'')+'" style="--jc:'+j.coul+'">'
      +'<div class="el-jn"><b>'+esc(j.nom)+'</b><span>'+j.score+' pts</span></div>'
      +'<div class="el-jm">'+(m?m.map(function(c,i){
        if(!c) return '<div class="elc vide mini"></div>';
        return elMainHTML(et,c,'mini'+(cibleSlot(j.id,i)?' cible':''),j.id+':'+i); }).join(''):'')+'</div>'
      +(badges?'<div class="el-bdgs">'+badges+'</div>':'')+'</div>';
  }).join('')+'</div>';
  /* le centre : pioche, défausse, carte tenue */
  var dessus=et.defausse.length?et.defausse[et.defausse.length-1]:null;
  h+='<div class="el-centre">'
    +'<div class="el-tas"><div class="el-tas-l">Pioche · '+et.pioche.length+'</div>'
      +elDos('tas'+(elPeutPiocher(et)?' jouable':''),elPeutPiocher(et)?'data-el-piocher':'')+'</div>'
    +'<div class="el-tas"><div class="el-tas-l">Défausse</div>'
      +(dessus?'<div class="el-def" data-k="'+dessus.u+'">'+elCarte(dessus,'tas')+'</div>':'<div class="elc vide tas"></div>')
      +(et.interdit?'<div class="el-interdit">★ collage interdit</div>':'')+'</div>'
    +(et.tenue&&monTour?'<div class="el-tas tenue"><div class="el-tas-l">Ta pioche</div>'+(et.noir||!et.tenue.r?elDos('tas'):elCarte(et.tenue,'tas'))+'</div>':'')
    +'</div>';
  if(et.marche) h+='<div class="el-marche"><div class="el-tas-l">Le marché</div>'+et.marche.map(function(c,i){ return c?'<button data-el-marche="'+i+'" aria-label="Prendre '+esc(coqNomCarte(c))+' au marché">'+elCarte(c,'mini')+'</button>':''; }).join('')+'</div>';
  h+='<div class="el-statut">'+chronoHTML()+statutEL(et)+'</div>';
  h+=actionsEL(et);
  /* ma main */
  var moiJ=coqJ(et,moi);
  h+='<div class="el-moi'+(monTour?' tour':'')+'" style="--jc:'+moiJ.coul+'">'
    +'<div class="el-jn"><b>'+esc(moiJ.nom)+' (toi)</b><span>'+moiJ.score+' pts</span>'
    +(et.coq&&et.coq.par===moi?'<span class="el-bdg coq">\u{1F413} tu as coqué</span>':'')+'</div>'
    +'<div class="el-main">'+mien.map(function(c,i){
      if(!c) return '<div class="elc vide grand"></div>';
      return elMainHTML(et,c,'grand'+(cibleSlot(moi,i)?' cible':''),moi+':'+i);
    }).join('')+'</div></div>';
  h+=journalEL(et);
  return h;
}
/* la table en 3D prend tout l'écran : par-dessus, seulement l'utile */
function vueSalleEL(){
  var et=EL.etat, moi=EL.moi, mj=coqJ(et,moi), der=et.journal.length?et.journal[et.journal.length-1]:null, folk=bandeauFolk(et), monTour=et.phase==='jeu'&&et.tour===moi, compte=(et.phase==='bilan'||et.phase==='finpartie')&&et.bilan;
  return '<div class="el-tete"><button class="el-x" data-el-quitter aria-label="Quitter la table">\u2039</button><span class="el-titre">'+(EL.robots?'Contre les robots':'<i>Table </i><b>'+EL.code+'</b>')+'<small>Manche '+et.manche+'</small></span>'+soBouton()
    +(et.regles.mode==='folklore'?'<button class="el-folkbtn" data-el-voirfolk aria-label="Les pouvoirs">\u{1F3A1}</button>':'')
    +(EL.robots?'':'<button class="el-folkbtn" data-el-chat aria-label="Messages">\u{1F4AC}'+(EL.nonLus?'<i class="ch-badge">'+EL.nonLus+'</i>':'')+'</button>'+boutonsAppel()+'<span class="el-reseau'+(EL.direct?' ok':'')+'"></span>')+'</div>'+soPanneau()+folk
    +(saEtat()!=='prete'?'<div class="sa-dresse"><i></i>On dresse la table…</div>':'')
    +absentsEL(et)+(compte?(saBilanPret(et)?'':'<div class="sa-passer"><button class="el-btn petit" data-sa-passer>Passer</button></div>'):(der?'<div class="sa-der jl-'+(der.ty||'x')+'" data-h="'+der.h+'">'+esc(der.t)+'</div>':'')+(et.vus&&et.vus[moi]?'':'<div class="sa-bas">'+efDockHTML(et)
    +'<div class="sa-pied'+(monTour?' mien':'')+'" style="--jc:'+mj.coul+'"><div class="sa-moi"><span class="sa-moi-p"><img src="'+esc(saPhoto(mj))+'" alt=""><i>'+mj.score+'</i></span><b>'+esc(mj.nom)+(et.coq&&et.coq.par===moi?' \u{1F413}':'')+(et.bloques[moi]==='tortue'?' \u{1F422}':et.bloques[moi]?' ★':'')+'</b></div><div class="sa-dit">'+statutEL(et)+'</div>'+chronoHTML()+'</div>'+actionsEL(et)+'</div>')+saAide());
}
/* quelqu'un ne joue plus : l'hôte peut l'enlever pour ne plus l'attendre */
function absentsEL(et){
  if(EL.robots||et.hote!==EL.moi||!/^(choix|depart|jeu)$/.test(et.phase)) return '';
  return et.joueurs.filter(function(j){ return !j.elimine&&j.id!==EL.moi&&(coqAbsent(et,j.id)||!et.regles.temps&&et.tour===j.id&&elMaintenant()-et.maj>90000); }).slice(0,2)
    .map(function(j){ return '<div class="sa-absent"><span><b>'+esc(j.nom)+'</b> ne joue plus.</span><button class="el-btn petit" data-el-enlever="'+esc(j.id)+'">Enlever</button></div>'; }).join('');
}
function bandeauFolk(et){ return efBandeau(et)+efVoteHTML(et); }
/* quelles cartes on peut toucher maintenant */
function cibleSlot(j,i){
  var s=EL.sel, et=EL.etat, moi=EL.moi, p=et.pouvoir;
  if(et.phase==='depart'){ var d=EL.depart; if(departReste(et)) return j===moi&&!!(et.mains[moi]&&et.mains[moi][i]); return j===moi&&!et.prets[moi]&&!(d&&(d.fin||d.attend))&&coqNbVues(et,moi)>0&&!(d&&d.manche===et.manche&&d.choix.indexOf(i)>=0); }
  if(et.phase!=='jeu') return false;
  if(s&&s.mode==='folk') return efVoulu(et,efEtape(),j,i);
  if(j===COQ_COUSIN) return !!(s&&s.mode==='coller');
  if(s&&s.mode==='coller') return true;
  if(et.tour===moi&&et.etape==='decider'&&!p){ var ob=efOblige(et); return j===moi&&!coqFigee(et,(et.mains[moi]||[])[i])&&!(ob&&(ob.q==='jeter'||ob.i!==undefined&&ob.i!==i)); }
  if(p&&p.par===moi&&p.type==='don') return j===moi&&!!(et.mains[moi]&&et.mains[moi][i]);
  if(p&&p.par===moi&&!p.attendVu){
    var intouch=j!==moi&&coqIntouchable(et,j), la=!!(et.mains[j]&&et.mains[j][i]), cc9=la&&et.mains[j][i], mi=coqMire(et,moi); if(mi&&!et.mains[mi].some(function(c){ return c&&!coqFigee(et,c); })) mi=null;
    if(p.type==='roinoir'||p.type==='etoile') return coqCibles(et,p).indexOf(j)>=0;
    if(p.type==='damerouge') return la&&!coqAuCoffre(et,cc9)&&(j===moi||coqA(et,'mirage')&&!intouch&&(!mi||j===mi));
    if(p.type==='damenoire') return !intouch&&la&&!coqAuCoffre(et,cc9)&&(!mi||j===mi);
    if(p.type==='valetnoir'||p.type==='valetrouge') return !intouch&&!coqFigee(et,cc9)&&!(mi&&s&&s.slot1&&s.slot1.j!==mi&&j!==mi)&&!(s&&s.slot1&&s.slot1.j===j)&&!(coqA(et,'valetsfous')&&s&&s.slot1&&s.slot1.j!==moi&&j!==moi);
  }
  return false;
}
function nomPouvoir(t,surprise){
  if(t==='etoile'&&surprise) return N3.sSalle?'<b>Surprise, une étoile !</b> Touche le joueur qui sautera son prochain tour.':'<b>Surprise, c’était une étoile !</b> Touche une carte du joueur qui ne jouera pas son prochain tour.';
  if(N3.sSalle&&(t==='roinoir'||t==='etoile')) return t==='roinoir'?'<b>Roi noir.</b> Touche l’adversaire qui pioche une carte de plus.':'<b>Étoile.</b> Touche le joueur qui sautera son prochain tour.';
  if(N3.sSalle&&t.indexOf('valet')===0) return '<b>'+(t==='valetnoir'?'Valet noir':'Valet rouge')+'.</b> Glisse une carte sur celle d’un autre joueur pour les échanger'+(t==='valetrouge'?', à l’aveugle':'')+'.';
  return {damerouge:'Dame rouge : touche une de tes cartes que tu ne connais pas.',
    damenoire:'Dame noire : touche une carte que tu ne connais pas, chez toi ou chez un autre.',
    roinoir:'Roi noir : touche une carte de l’adversaire qui pioche une carte de plus.',
    etoile:'Étoile : touche une carte du joueur qui ne jouera pas son prochain tour.',
    valetnoir:'Valet noir : touche deux cartes de deux joueurs pour les échanger.',
    valetrouge:'Valet rouge : touche deux cartes à échanger, à l’aveugle.',
    joker:'Joker : choisis la figure qu’il devient.'}[t]||'';
}
/* le joker du dessus est devenu une figure : on colle dessus comme sur elle */
function jokerEL(et){ var d=coqDessus(et), f=d&&d.r==='J'&&d.f; return f?coqNomCarte({r:f.r,c:f.c,s:''}):''; }
function statutEL(et){
  var moi=EL.moi, p=et.pouvoir, s=EL.sel;
  if(et.phase==='choix'){
    var c=et.choix.filter(function(x){ return !x.fait; })[0];
    return !c?'':c.type==='secret'||c.type==='traitre'?'Le traître choisit sa cible en secret…':'Tirage du folklore : '+esc(coqNom(et,c.par))+' fait son choix…';
  }
  if(et.phase==='depart') return statutDepart(et);
  if(et.phase!=='jeu') return '';
  if(et.etape==='fin'&&!p&&!s) return '<b>Dernière chance de coller !</b> Ensuite, on compte.';
  if(s&&s.mode==='folk') return efStatut();
  if(et.mensonge&&!p) return et.mensonge.juge===moi?'<b>'+esc(coqNom(et,et.mensonge.par))+' annonce '+esc(coqAnnonce(et.mensonge.dit))+'.</b> Tu le crois ?':et.mensonge.par===moi?'<b>'+esc(coqNom(et,et.mensonge.juge))+'</b> dit s’il te croit…':esc(coqNom(et,et.mensonge.par))+' annonce '+esc(coqAnnonce(et.mensonge.dit))+'. '+esc(coqNom(et,et.mensonge.juge))+' le croit ?';
  if(et.offre&&et.offre.par!==moi) return esc(coqNom(et,et.offre.par))+' choisit la carte qu’il garde…';
  if(s&&s.mode==='coller') return '✋ Touche la carte à coller (la tienne, ou celle d’un adversaire).';
  if(s&&s.mode==='pret'&&!(p&&p.par===moi)) return s.slot.j===moi?'<b>Ta carte n°'+(s.slot.i+1)+'.</b> Colle-la, ou touche-la encore pour la reposer.':'<b>Une carte '+esc(coqDe(et,s.slot.j))+'.</b> Colle-la, puis tu lui donneras une des tiennes.';
  if(p&&p.par===moi){
    if(p.type==='don') return '<b>Donne une carte '+esc(coqAu(et,p.a))+'.</b> Touche celle que tu veux.';
    if(p.type.indexOf('valet')===0&&s&&s.slot1) return 'Touche la deuxième carte, chez un autre joueur.';
    return (p.tard?'<b>Temps écoulé, choisis vite !</b> ':'')+(p.fait?'<b>Encore une fois.</b> ':'')+(p.type==='damerouge'&&coqA(et,'mirage')?'<b>Dame rouge.</b> Le mirage : touche une carte, à toi ou à un autre.':p.type==='valetrouge'&&coqA(et,'valetsfous')?'<b>Valet fou.</b> Échange une de tes cartes avec celle d’un autre, à l’aveugle.':nomPouvoir(p.type,p.surprise));
  }
  if(p){
    var av9=elAvance(et), ici=et.tour===moi&&(et.etape==='decider'||et.etape==='choisir'), colle=elCollable(et)&&!ici;
    return (p.type==='don'?esc(coqNom(et,p.par))+' choisit la carte qu’il '+(p.a===moi?'te donne':'donne '+esc(coqAu(et,p.a)))+'…':p.type==='joker'?esc(coqNom(et,p.par))+' choisit la figure de son joker…':esc(coqNom(et,p.par))+' utilise '+({etoile:'une étoile',roinoir:'le roi noir',damenoire:'la dame noire',damerouge:'la dame rouge',valetnoir:'le valet noir',valetrouge:'le valet rouge'}[p.type]||'un pouvoir')+'…')
      +(ici?' <b>Attends la fin pour jouer.</b>':av9?' <b>Tu peux déjà piocher.</b>':'')+(colle?' <small>Tu peux '+(av9?'aussi':'déjà')+' coller.</small>':'');
  }
  var coqTxt=!et.coq?'':N3.sSalle?(et.coq.par===EL.moi?' Tu as coqué, dernier tour.':' '+esc(coqNom(et,et.coq.par))+' a coqué, dernier tour.'):' · \u{1F413} '+esc(coqNom(et,et.coq.par))+' a coqué, dernier tour';
  if(et.tour===moi){
    var non=et.coq||coqBride(et)?'':coqPasDeCoq(et,moi), ob=et.etape==='decider'&&efOblige(et); if(ob) return ob.t+coqTxt;
    if(N3.sSalle&&et.etape==='debut') return '<b>À toi.</b> Glisse une carte depuis la pioche.'+(et.coq?coqTxt:coqBride(et)?' '+elBride(et)+'.':non?' '+esc(non):' Pour coquer, tape deux fois sur la table.');
    if(N3.sSalle&&et.etape==='decider') return '<b>Pose-la</b> sur une de tes cartes ou sur la défausse.'+coqTxt;
    if(et.etape==='debut') return t3pret()
      ?'<b>À toi.</b> Touche la pioche'+(et.coq||non?'':coqBride(et)?'. '+elBride(et):', ou tape deux fois sur la table pour toquer (coquer)')+'.'+coqTxt
      :'<b>À toi de jouer.</b> Pioche'+(et.coq?'':coqBride(et)?'. '+elBride(et):', ou toque sur la table pour coquer')+'.'+coqTxt;
    if(et.etape==='decider') return t3pret()
      ?'<b>Touche la défausse</b> pour jeter ta pioche, ou une de tes cartes pour l’échanger.'+coqTxt
      :'<b>Jette ta pioche</b> ou touche une de tes cartes pour l’échanger.'+coqTxt;
  }
  return (coqAbsent(et,et.tour)?'<b>'+esc(coqNom(et,et.tour))+'</b> ne joue plus, on passe vite.':'C’est à <b>'+esc(coqNom(et,et.tour))+'</b> de jouer.')+coqTxt+(N3.sSalle?'<br><small>Pour coller, glisse ta carte sur la défausse.</small>':jokerEL(et)?'<br><small>Le joker vaut '+jokerEL(et)+'.</small>':t3pret()?'<br><small>Pour coller, touche directement la carte.</small>':'');
}
function actionsEL(et){
  var moi=EL.moi, p=et.pouvoir, b=[];
  if(et.phase!=='jeu') return '';
  var peutColler='<button class="el-btn colle'+(EL.sel&&EL.sel.mode==='coller'?' on':'')+'" data-el-coller>'+(EL.sel&&EL.sel.mode==='coller'?'Annuler':'✋ Coller')+'</button>';
  if(p&&p.par===moi){
    if(p.type==='don') return '';
    if(p.type==='joker'){
      b.push('<div class="el-figs">'+[['V','n','Valet noir'],['V','r','Valet rouge'],['D','n','Dame noire'],['D','r','Dame rouge'],['R','n','Roi noir'],['R','r','Roi rouge']]
        .map(function(f){ var i=saCase({r:f[0],s:f[1]==='r'?'\u2665':'\u2660'}); return '<button class="el-fig '+(f[1]==='r'?'rouge':'noir')+'" data-el-fig="'+f[0]+f[1]+'" style="--fig:'+(i%SA.NC)/(SA.NC-1)*100+'% '+Math.floor(i/SA.NC)/(SA.NL-1)*100+'%">'+f[2]+'</button>'; }).join('')+'</div>');
    }
    if((p.type==='roinoir'||p.type==='etoile')&&!t3pret()){
      b.push('<div class="el-figs">'+coqCibles(et,p)
        .map(function(id){ return '<button class="el-fig" data-el-cible="'+id+'">'+esc(coqNom(et,id))+'</button>'; }).join('')+'</div>');
    }
    if(!t3pret()&&elCollable(et)) b.push(peutColler);
    if(!(/^valet/.test(p.type)&&coqA(et,'valetsfous'))) b.push('<button class="el-btn petit" data-el-passer>'+(p.fait?'Ça suffit':'Ne pas utiliser')+'</button>');
    return '<div class="el-actions">'+b.join('')+'</div>';
  }
  if(t3pret()) return EL.sel?'<div class="el-actions">'+(EL.sel.mode==='pret'?'<button class="el-btn prim petit" data-el-poser>Coller cette carte</button>':'')+'<button class="el-btn petit" data-el-annuler>Annuler</button></div>':'';
  if(et.tour===moi&&!p&&et.etape==='debut'&&!et.coq&&!coqPasDeCoq(et,moi)) b.push('<button class="el-btn coq" data-el-coquer>\u{1F44A} Toc toc : coquer</button>');
  if(elPeutPiocher(et)) b.push('<button class="el-btn prim" data-el-piocher>Piocher</button>');
  if(et.tour===moi&&!p&&et.etape==='decider') b.push('<button class="el-btn prim" data-el-jeter>Jeter ma pioche</button>');
  if(et.defausse.length&&!et.interdit) b.push(peutColler);
  return b.length?'<div class="el-actions">'+b.join('')+'</div>':'';
}
function journalEL(et){
  var l=et.journal.slice(-4).reverse();
  return '<div class="el-journal">'+l.map(function(x,i){ return '<div class="'+(i===0?'jl-nv ':'')+'jl-'+(x.ty||'x')+'">'+esc(x.t)+'</div>'; }).join('')+'</div>';
}

/* les fenêtres par-dessus la table */
function overlaysEL(){
  var et=EL.etat, moi=EL.moi;
  if(!et||!EL.code||!coqJ(et,moi)) return '';
  if(EL.quitte) return fenetreEL('<h2>Quitter la table ?</h2><p>Si tu reviens plus tard, ta place reste. En attendant, le chrono passe tes tours.</p><button class="el-btn prim" data-el-rester>Rester</button><button class="el-btn" data-el-quitter>Revenir plus tard</button><button class="el-btn rouge" data-el-partir>Abandonner la partie</button>','quitte');
  if(EL.vueRegles) return fenetreEL('<h2>Les pouvoirs</h2>'+efPouvoirsHTML(et)+'<button class="el-btn prim" data-el-fermerfolk>Fermer</button>','folk');
  var ev=efVusHTML(et); if(ev) return ev;
  /* une carte regardée (dame, valet noir) */
  if(et.vus&&et.vus[moi]&&N3.sSalle&&saEtat()==='prete') return '<div class="sa-vu"><b>'+(et.vus[moi][0].j===moi?'Ta carte n°'+(et.vus[moi][0].i+1):'Carte n°'+(et.vus[moi][0].i+1)+' '+esc(coqDe(et,et.vus[moi][0].j)))+'</b>'+elVuBoutons(et,'span')+'</div>';
  if(et.vus&&et.vus[moi]) return fenetreEL('<div class="el-lab">Tu regardes '
    +(et.vus[moi][0].j===moi?'ta carte n°'+(et.vus[moi][0].i+1):'la carte n°'+(et.vus[moi][0].i+1)+' '+esc(coqDe(et,et.vus[moi][0].j)))+'</div>'
    +'<div class="el-vue">'+et.vus[moi].map(function(v){ return elCarte(v.c,'xl'); }).join('')+'</div>'
    +elVuBoutons(et,'p class="el-aide"'),'vue');
  if(et.phase==='choix'){
    var c=et.choix.filter(function(x){ return x.par===moi&&!x.fait; })[0];
    if(c) return fenetreEL(choixEL(et,c),'folk');
  }
  var el=efALire(et)||efFenetreHTML(et); if(el) return el;
  if(et.phase==='depart'&&!et.prets[moi]&&(!t3pret()||!coqNbVues(et,moi)&&!valseEL(et)&&!sacEL(et))) return fenetreEL(departEL(et),'depart');
  if((et.phase==='bilan'||et.phase==='finpartie')&&saBilanPret(et)) return fenetreEL(bilanEL(et),'bilan');
  return '';
}
/* sous la carte que je regarde : la retenir, ou la coller si elle va sur la défausse */
function elVuBoutons(et,b){
  var f=b.split(' ')[0], x=et.vus[EL.moi][0]; if(!elVuColle(et)) return '<'+b+'>Retiens-la bien.</'+f+'><button class="el-btn prim" data-el-vu>C’est retenu</button>';
  return '<'+b+'>'+(x.j===EL.moi?'Elle va sur la défausse !':'Elle va sur la défausse ! Colle-la, puis tu lui donneras une des tiennes.')+'</'+f+'><button class="el-btn prim" data-el-vucolle>✋ La coller</button><button class="el-btn" data-el-vu>La laisser</button>';
}
function fenetreEL(contenu,cls){ return '<div class="el-fen '+(cls||'')+'"><div class="el-fen-in">'+contenu+'</div></div>'; }
function choixEL(et,c){
  var ef=efChoixHTML(et,c); if(ef) return ef;
  var r=elRegle(c.type), autres=coqActifs(et).filter(function(id){ return id!==EL.moi; });
  var t='<div class="el-gros">'+r.emo+'</div><h2>'+esc(r.nom)+'</h2><p>'+esc(r.regle)+'</p>';
  if(c.type==='traitre') t+='<p class="el-secret">Personne ne voit ton choix.</p>';
  if(c.type==='temoin') return t+'<div class="el-figs">'+['A','2','3','4','5','6','7','8','9','10','V','D','R','J','E']
    .map(function(v){ return '<button class="el-fig" data-el-valeur="'+v+'">'+coqNomValeur(v)+'</button>'; }).join('')+'</div>';
  return t+'<div class="el-figs">'+autres.map(function(id){ return '<button class="el-fig" data-el-choix="'+id+'">'+esc(coqNom(et,id))+'</button>'; }).join('')+'</div>';
}
function departEL(et){
  var n=coqNbVues(et,EL.moi), m=et.mains[EL.moi]||[], d=departEtat();
  if(sacEL(et)||valseEL(et)) return '<div class="el-gros">'+elRegle(({montre:coqQui(et,'mainsac')===EL.moi?'mainsac':'decouvert',coffre:'coffre'})[departReste(et)]||'valse').emo+'</div><h2>'+esc(elRegle(({montre:coqQui(et,'mainsac')===EL.moi?'mainsac':'decouvert',coffre:'coffre'})[departReste(et)]||'valse').nom)+'</h2><p>'+statutDepart(et)+'</p><div class="el-vue">'+m.map(function(c,i){ return elDos('xl cible','data-el-slot="'+EL.moi+':'+i+'"'); }).join('')+'</div>';
  if(!n) return '<div class="el-gros">\u{1F576}️</div><h2>À l’aveugle</h2><p>Cette manche, tu ne regardes aucune de tes cartes.</p>'
    +'<button class="el-btn prim" data-el-pret>Compris</button>';
  return '<h2>Tes cartes de départ</h2><p>'+statutDepart(et)
    +(et.folk&&et.folk.melange===EL.moi?' <b>Grand mélange :</b> ensuite, ta main sera mélangée.':'')+'</p>'
    +'<div class="el-vue">'+m.map(function(c,i){ return departVisible(i)?elCarte(c,'xl')
      :elDos('xl'+(cibleSlot(EL.moi,i)?' cible':'')+(d.choix.indexOf(i)>=0?' choisie':''),'data-el-slot="'+EL.moi+':'+i+'"'); }).join('')+'</div>';
}
function bilanEL(et){
  var b=et.bilan||{}, fin=et.phase==='finpartie', attend=coqDevoile(et,elMaintenant());
  if(attend){ clearTimeout(EL.devoile); EL.devoile=setTimeout(renderEL,Math.max(200,b.h+coqRevelation(b).duree-elMaintenant())); }
  var ids=Object.keys(b.totaux||{}).sort(function(x,y){ return (b.scores[x]-b.scores[y]); });
  var t=fin?'<img class="eb-roi'+((coqJ(et,et.gagnant)||{}).photo?' photo':'')+'" src="'+esc(saPhoto(coqJ(et,et.gagnant)||et.joueurs[0]))+'" alt=""><h2>'+esc(coqNom(et,et.gagnant))+' gagne la partie !</h2>'
    :'<h2>Fin de la manche '+et.manche+'</h2>';
  t+='<div class="el-bil">'+ids.map(function(id){
    var j=coqJ(et,id), g=b.gagnants&&b.gagnants.indexOf(id)>=0, v=b.scores[id];
    return '<div class="eb-l'+(g?' gagne':'')+(j.elimine?' out':'')+'" style="--jc:'+j.coul+'"><img src="'+esc(saPhoto(j))+'" alt="" width="208" height="208">'
      +'<div class="eb-m"><b>'+esc(j.nom)+'</b>'+(b.coq===id?'<i class="'+(b.coqOk?'ok':'ko')+'">'+(b.coqOk?'coq réussi':'coq raté')+'</i>':'')+(j.elimine?'<i class="ko">éliminé</i>':'')
      +'<div class="eb-c">'+(b.mains[id]||[]).map(function(c){ return c?saMini(c):''; }).join('')+'<small>'+(b.totaux[id]===undefined?'':b.totaux[id])+'</small></div></div>'
      +'<div class="eb-p"><b>'+(v>0?'+':'')+v+'</b><small>'+j.score+' en tout</small></div></div>';
  }).join('')+'</div>';
  if(b.notes&&b.notes.length) t+='<div class="el-notes">'+b.notes.map(function(n){ return '<div>'+esc(n)+'</div>'; }).join('')+'</div>';
  if(fin&&et.classement&&et.classement.length>2) t+='<div class="el-lab eb-cl-t">Classement de la partie</div><ol class="eb-cl">'+et.classement.map(function(c,i){ var j=coqJ(et,c.id); return !j?'':'<li style="--jc:'+j.coul+'"><b>'+(i+1)+'</b><span>'+esc(j.nom)+'</span><small>'+(c.parti?'parti à la manche '+c.sorti:c.sorti?'éliminé à la manche '+c.sorti:'')+'</small><i>'+c.score+' pts</i></li>'; }).join('')+'</ol>';
  if(!fin&&b.premier) t+='<p class="eb-qui">'+(b.premier===EL.moi?'<b>Tu commences</b>':'<b>'+esc(coqNom(et,b.premier))+'</b> commence')+' la manche suivante.</p>';
  if(fin&&et.regles.mode!=='championnat'&&et.suite&&coqJ(et,et.suite.id)) t+='<p class="eb-qui">Si vous rejouez tout de suite, <b>'+esc(coqNom(et,et.suite.id))+'</b> commence à \u2212'+(et.suite.serie>=2?20:10)+'.</p>';
  if(fin) t+=emBilanHTML(et,b);
  t+=(fin?(emGainsPrets(et)?'<button class="el-btn prim" data-em-gains>Voir les notes et l’XP</button>':'')+'<button class="el-btn'+(emGainsPrets(et)?'':' prim')+'" data-el-rejouer'+(attend?' disabled':'')+'>'+emRejouerTexte(et)+'</button><button class="el-btn" data-el-quitter>Quitter</button>'
    :'<button class="el-btn prim" data-el-suivante'+(attend?' disabled':'')+'>Manche suivante</button>')+(attend?'<p class="el-aide">Les autres regardent encore les cartes.</p>':'');
  return t;
}

/* ---------- les gestes ---------- */
function brancherEnLigne(box){
  box.addEventListener('click',function(e){
    var t=e.target.closest('button,[data-el-slot],[data-el-piocher]'); if(!t||!box.contains(t)) return;
    var d=t.dataset, et=EL.etat;
    if(cpClic(d)) return; if(d.elFermer!==undefined){ fermerEnLigne(); return; }
    if(d.elQuitter!==undefined){
      if(et&&!EL.robots&&!EL.quitte&&et.phase!=='salon'&&et.phase!=='finpartie'&&!(coqJ(et,EL.moi)||{elimine:true}).elimine){ EL.quitte=true; renderEL(); return; }
      EL.quitte=false; if(et&&et.phase==='salon') jouer({type:'quitterSalon'});
      if(EL.robots) roGarder(); else elLS('coq:el:derniere',EL.code||''); fermerEnLigne(); return;
    }
    if(d.elRester!==undefined){ EL.quitte=false; renderEL(); return; }
    if(d.elPartir!==undefined){ EL.quitte=false; EL.parti=true; jouer({type:'partir'}).then(function(ok){ if(!ok) EL.parti=false; }); return; }
    if(d.elEnlever){ jouer({type:'retirer',cible:d.elEnlever}); return; }
    if(d.saPasser!==undefined){ saPasser(); return; }
    if(d.elReessayer!==undefined){ EL.erreur=null; renderEL(); return; }
    if(d.elPrenom){ elLS('coq:el:nom',d.elPrenom); renderEL(); return; }
    if(d.eaAvec){ elLS('coq:el:avec',d.eaAvec); EL.fauteNom=false; renderEL(); return; }
    if(d.elCreer!==undefined){ creerTable(); return; }
    if(d.elRobots==='suite'){ roReprendre(); return; }
    if(d.elRobots){ jouerRobots(Number(d.elRobots),roMode()==='folklore'); return; }
    if(d.elRejoindre!==undefined){ var ch=box.querySelector('[data-el-code]'); rejoindreTable(ch&&ch.value); return; }
    if(d.elRetour){ rejoindreTable(d.elRetour); return; }
    if(d.elPartager!==undefined){ partagerTable(); return; }
    if(d.elMode){ elLS('coq:el:mode',d.elMode); jouer({type:'regles',regles:d.elMode==='championnat'?{mode:'championnat',champ:emChamp(et.joueurs)}:{mode:d.elMode,limite:Number(elLS('coq:el:limite'))||100}}); return; }
    if(d.elTemps!==undefined){ elLS('coq:el:temps',d.elTemps); if(et&&et.phase==='salon'&&EL.code) jouer({type:'regles',regles:{temps:Number(d.elTemps)}}); else renderEL(); return; }
    if(d.elLimite){ elLS('coq:el:limite',d.elLimite); jouer({type:'regles',regles:{limite:Number(d.elLimite)}}); return; }
    if(d.elSanscode!==undefined){ EL.attenteCode=null; try{ history.replaceState(null,'',location.pathname+(elParam('local')?'?local=1':'')); }catch(x){} renderEL(); return; }
    if(d.elNb){ var R=et.regles, cle=d.elNb, v=(R[cle]==null?(cle==='nbPartie'?2:cle==='nbManche'?1:0):R[cle])+Number(d.d), o={}; o[cle]=v; jouer({type:'regles',regles:o}); return; }
    if(d.elRoue!==undefined){ jouer({type:'roue',attente:efAttente()}); return; }
    if(d.elRetirer){ var q=d.elRetirer.split(':'), l=et.regles[q[0]].filter(function(k){ return k!==q[1]; }), o2={}; o2[q[0]]=l; jouer({type:'regles',regles:o2}); return; }
    if(d.elDemarrer!==undefined){ jouer({type:'demarrer',chances:efAttente().chances}); return; }
    if(d.elVoirfolk!==undefined){ EL.vueRegles=true; renderEL(); return; }
    if(d.elFermerfolk!==undefined){ EL.vueRegles=false; renderEL(); return; }
    if(d.elVoir!==undefined){ EL.depart=et.manche; renderEL(); return; }
    if(d.elPret!==undefined){ if(departSuite(et).length){ departEtat().fait=true; renderEL(); return; } EL.depart=null; jouer({type:'pret'}); return; }
    if(d.elValeur){ jouer({type:'choisir',valeur:d.elValeur}); return; }
    if(d.elChoix){ jouer({type:'choisir',cible:d.elChoix}); return; }
    if(d.elCoquer!==undefined){ jouer({type:'coquer'}); return; }
    if(d.elPiocher!==undefined){ jouer({type:'piocher'}); return; }
    if(d.elMarche!==undefined){ toucherMarche(Number(d.elMarche)); return; }
    if(d.elJeter!==undefined){ jouer({type:'jeter'}); return; }
    if(d.elPasser!==undefined){ EL.sel=null; jouer({type:'pouvoir',passer:true}); return; }
    if(d.elFig){ jouer({type:'pouvoir',figure:{r:d.elFig[0],c:d.elFig[1]}}); return; }
    if(d.elCible){ jouer({type:'pouvoir',cible:d.elCible}); return; }
    if(d.elVu!==undefined){ jouer({type:'vu'}); return; }
    if(d.elVucolle!==undefined){ var vc=et&&et.vus&&et.vus[EL.moi]&&et.vus[EL.moi][0]; if(vc) elColler({j:vc.j,i:vc.i},vc.c.u); return; }
    if(d.elPoser!==undefined){ collerChoisie(); return; }
    if(d.elAnnuler!==undefined){ EL.sel=null; renderEL(); return; }
    if(d.elEmo){ envoyerChat(d.elEmo); return; }
    if(d.elEnvoyer!==undefined){ var ch2=box.querySelector('[data-el-msg]'); if(ch2){ envoyerChat(ch2.value); ch2.value=''; } return; }
    if(d.elChat!==undefined){ EL.chatOuvert=true; EL.nonLus=0; renderEL(); return; }
    if(d.elChatfermer!==undefined){ EL.chatOuvert=false; renderEL(); return; }
    if(soClic(d)) return;
    if(d.elAppel!==undefined){ rejoindreAppel(); return; }
    if(d.elMuet!==undefined){ basculerMuet(); return; }
    if(d.elRaccrocher!==undefined){ quitterAppel(); return; }
    if(d.elColler!==undefined){ EL.sel=EL.sel&&EL.sel.mode==='coller'?null:{mode:'coller'}; renderEL(); return; }
    if(d.elSuivante!==undefined){ jouer({type:'suivante'}); return; }
    if(d.elRejouer!==undefined){ jouer({type:'rejouer'}).then(function(ok){ if(ok&&EL.robots&&EL.etat.regles.mode!=='folklore') jouer({type:'demarrer'}); }); return; } /* contre des robots, on repart tout de suite */
    if(d.elSuite!==undefined){ jouer({type:'regles',regles:{suite:!coqSuite(et,elMaintenant())}}); return; }
    if(d.elSlot){ toucherSlot(d.elSlot); return; }
  });
  box.addEventListener('keydown',function(e){
    if(e.key==='Enter'&&e.target.matches('[data-el-code]')) rejoindreTable(e.target.value);
    if(e.key==='Enter'&&e.target.matches('[data-el-msg]')){ e.preventDefault(); envoyerChat(e.target.value); e.target.value=''; }
  });
}
function toucherSlot(ref){
  var et=EL.etat, moi=EL.moi, q=ref.split(':'), slot={j:q[0],i:Number(q[1])}, s=EL.sel, p=et.pouvoir;
  if(et&&et.phase==='depart'){ choisirDepart(slot); return; }
  if(!et||et.phase!=='jeu') return;
  if(s&&s.mode==='folk'){ efToucher(slot); return; }
  if(s&&s.mode==='coller'){ elColler(slot); return; }
  /* un pouvoir à moi : la carte touchée est sa cible */
  if(p&&p.par===moi){
    if(p.type==='don'){ if(slot.j===moi) jouer({type:'pouvoir',donne:slot.i}); else toast('Touche une de tes cartes : tu la donnes '+coqAu(et,p.a)+'.'); return; }
    if(p.type==='damerouge'||p.type==='damenoire'){ jouer({type:'pouvoir',slot:elVise(slot)}); return; }
    if(p.type==='roinoir'||p.type==='etoile'){ EL.sel=null; jouer({type:'pouvoir',cible:slot.j}); return; }
    if(p.type==='valetnoir'||p.type==='valetrouge'){
      if(!s||!s.slot1){ EL.sel={mode:'valet',slot1:elVise(slot)}; renderEL(); return; }
      if(s.slot1.j===slot.j&&s.slot1.i===slot.i){ EL.sel=null; renderEL(); return; }
      var s1=s.slot1; EL.sel=null; jouer({type:'pouvoir',slot1:s1,slot2:elVise(slot)}); return;
    }
    return;
  }
  if(p&&et.tour===moi&&et.etape==='decider'&&slot.j===moi){ elAttends(et); return; }
  /* mon tour, j'ai pioché : toucher ma carte = l'échanger */
  if(et.tour===moi&&et.etape==='decider'&&slot.j===moi){ jouer({type:'echanger',i:slot.i}); return; }
  /* sinon, toucher une carte = la coller */
  if(!et.defausse.length){ toast('Rien sur la défausse pour coller.'); return; }
  var cc=et.mains[slot.j]&&et.mains[slot.j][slot.i]; if(!cc) return;
  if(N3.sSalle){ if(et.interdit){ toast('Une étoile vient d’être collée : plus de collage jusqu’à la prochaine carte jetée.'); return; } EL.sel=s&&s.mode==='pret'&&s.uid===cc.u?null:{mode:'pret',slot:slot,uid:cc.u}; renderEL(); return; }
  elColler(slot);
}
/* la carte part tout de suite sur la défausse. Celle d'un autre : la table me demande ensuite laquelle des miennes je lui donne (Wass, 28 décembre) */
function elColler(slot,u){ var c=EL.etat.mains[slot.j]&&EL.etat.mains[slot.j][slot.i]; EL.sel=null; if(!c){ renderEL(); return; } jouer({type:'coller',slot:slot,uid:u||c.u,sur:elSur()}); }
/* j'ai déjà pioché, mais un pouvoir n'est pas fini */
function elAttends(et){ toast(et.pouvoir.par===EL.moi?'Finis d’abord ton pouvoir.':'Attends : '+coqNom(et,et.pouvoir.par)+(et.pouvoir.type==='don'?' choisit la carte qu’il donne.':' utilise un pouvoir.')); }
/* la carte de la défausse que je vois au moment où je colle : si une autre tombe pendant le trajet, le serveur le sait */
function elSur(){ var d=coqDessus(EL.etat); return d?d.u:undefined; }
/* la carte choisie part sur la défausse */
function collerChoisie(){ var s=EL.sel; if(s&&s.mode==='pret') elColler(s.slot,s.uid); }
function toucherPioche(){
  var et=EL.etat; if(!et||et.phase!=='jeu') return;
  if(elPeutPiocher(et)||et.tour===EL.moi&&et.etape==='debut'){ jouer({type:'piocher'}); return; }
  if(et.tour===EL.moi) return; toast(et.pouvoir&&et.pouvoir.type==='joker'&&et.pouvoir.par!==EL.moi?'Attends : '+coqNom(et,et.pouvoir.par)+' choisit la figure de son joker.':'Ce n’est pas ton tour.');
}
/* une carte du marché, au lieu de piocher */
function toucherMarche(i){
  var et=EL.etat; if(!et||et.phase!=='jeu') return; var av9=elAvance(et); if(et.tour!==EL.moi&&!av9){ toast('Ce n’est pas ton tour.'); return; } if(av9||et.etape==='debut') jouer({type:'marche',i:i}); else toast('Tu as déjà pioché.');
}
function toucherDefausse(){
  var et=EL.etat; if(!et||et.phase!=='jeu') return;
  if(EL.sel&&EL.sel.mode==='pret'){ collerChoisie(); return; }
  if(et.tour===EL.moi&&et.etape==='decider'){ if(et.pouvoir){ elAttends(et); return; } jouer({type:'jeter'}); return; }
  if(EL.sel){ EL.sel=null; renderEL(); }
}
/* taper deux fois sur la table : toc toc, je coque */
function toquerTable(){
  var et=EL.etat; if(!et||et.phase!=='jeu') return;
  if(EL.sel){ EL.sel=null; renderEL(); return; }
  if(et.tour!==EL.moi||et.coq||et.etape!=='debut'&&!(et.etape==='decider'&&coqA(et,'hamo'))) return;
  try{ SO.tocT=0; saSon('toc'); SO.tocT=Date.now(); vibrer([28,160,28,160,28]); }catch(e){}
  jouer({type:'coquer'});
}
function partagerTable(){
  var url=lienTable(), txt='Viens jouer au Coq ! Table '+EL.code+' : '+url;
  if(navigator.share){ navigator.share({title:'Le Coq',text:txt,url:url}).catch(function(){}); return; }
  try{ navigator.clipboard.writeText(txt).then(function(){ toast('Lien copié : envoie-le à tes potes.'); },function(){ toast('Code : '+EL.code); }); }
  catch(e){ toast('Code : '+EL.code); }
}
/* ouverture directe par un lien ?table=ABCD */
function enLigneAuDemarrage(){
  var c=elParam('table'); if(!c){ setTimeout(emRattraper,3500); return false; }
  setTimeout(function(){ ouvrirEnLigne(c); },60);
  return true;
}

/* ---------- le départ : je touche les cartes que je veux regarder, 5 secondes ---------- */
var DEPART_MS=5000;
function departEtat(){
  var et=EL.etat; if(!et) return null;
  if(!EL.depart||EL.depart.manche!==et.manche){ EL.depart={manche:et.manche,choix:[],fin:0,fait:false}; /* la page a été rouverte pendant qu'on regardait */ var rg=et.phase==='depart'&&!et.prets[EL.moi]&&et.regarde&&et.regarde[EL.moi]; if(rg&&rg.length){ EL.depart.choix=rg.slice(); departLancer(EL.depart); } }
  return EL.depart;
}
/* la valse : quand j'ai regardé mes cartes, je touche celle que je donne à mon voisin */
/* ce qu'il me reste à choisir avant de jouer, dans l'ordre : la carte à retourner, celle du coffre, celle que je donne */
function departSuite(et){ var l=[], moi=EL.moi; if(coqQui(et,'mainsac')===moi||coqA(et,'decouvert')) l.push('montre'); if(coqQui(et,'coffre')===moi) l.push('coffre'); if(coqValse(et)) l.push('donne'); return l; }
function departReste(et){ var d=EL.depart; return et.phase==='depart'&&!et.prets[EL.moi]&&d&&d.manche===et.manche&&d.fait?departSuite(et).filter(function(k){ return d[k]===undefined; })[0]||null:null; }
function valseEL(et){ return departReste(et)==='donne'; }
/* la main dans le sac : quand j'ai regardé mes cartes, je choisis celle que tout le monde verra */
function sacEL(et){ var q=departReste(et); return q==='montre'||q==='coffre'; }
function choisirDepart(slot){
  var et=EL.etat, d=departEtat(), n=coqNbVues(et,EL.moi);
  var reste=departReste(et); if(reste){ if(slot.j!==EL.moi||!et.mains[EL.moi][slot.i]) return; d[reste]=slot.i; if(departReste(et)) renderEL(); else jouer({type:'pret',montre:d.montre,coffre:d.coffre,donne:d.donne}); return; }
  if(slot.j!==EL.moi||et.prets[EL.moi]||d.fin||d.attend||!n) return;
  var k=d.choix.indexOf(slot.i);
  if(k>=0) d.choix.splice(k,1); else if(d.choix.length<n) d.choix.push(slot.i);
  if(d.choix.length===Math.min(n,(et.mains[EL.moi]||[]).length)){
    d.attend=true; jouer({type:'regarder',vues:d.choix.slice()}).then(function(ok){ d.attend=false; if(EL.depart!==d) return; if(ok) departLancer(d); else d.choix=[]; renderEL(); });
  }
  renderEL();
}
function departLancer(d){
  d.fin=Date.now()+DEPART_MS;
  var tic=setInterval(function(){
    if(!EL.ouvert||!EL.depart||EL.depart!==d){ clearInterval(tic); return; }
    if(Date.now()>=d.fin){ clearInterval(tic); d.fait=true; renderEL(); if(!departSuite(EL.etat).length) jouer({type:'pret'},true); return; }
    majChronoDepart();
  },250);
}
function departVisible(i){
  var d=EL.depart, et=EL.etat;
  var c=et&&et.mains[EL.moi]&&et.mains[EL.moi][i];
  return !!(d&&et&&d.manche===et.manche&&d.fin&&!d.fait&&Date.now()<d.fin&&d.choix.indexOf(i)>=0&&c&&c.r);
}
function majChronoDepart(){
  var c=document.querySelector('.el-chrono b'); var d=EL.depart;
  if(c&&d&&d.fin) c.textContent=Math.max(0,Math.ceil((d.fin-Date.now())/1000));
  if(N3.sSalle) saSync(EL.etat,EL.moi); else if(typeof placerTable3D==='function') placerTable3D();
}
function statutDepart(et){
  var n=coqNbVues(et,EL.moi), d=departEtat();
  if(et.prets[EL.moi]){
    var att=coqActifs(et).filter(function(id){ return !et.prets[id]; });
    return 'En attente de '+att.map(function(id){ return esc(coqNom(et,id)); }).join(', ')+'…';
  }
  var qd=departReste(et); if(qd==='montre') return coqQui(et,'mainsac')===EL.moi?'<b>La main dans le sac.</b> Touche la carte que tu joues retournée, visible de tous.':'<b>Jeu à découvert.</b> Touche la carte que tu retournes, visible de tous.'; if(qd==='coffre') return '<b>Le coffre-fort.</b> Touche la carte à mettre à l’abri : plus personne n’y touchera, toi non plus.';
  if(valseEL(et)) return '<b>La valse.</b> Touche la carte que tu donnes à '+esc(coqNom(et,coqSuivant(et,EL.moi)))+'.';
  if(!n) return '\u{1F576}️ À l’aveugle : tu ne regardes aucune carte cette manche.';
  if(d.fin) return '<span class="el-chrono">\u{1F440} Mémorise ! <b>'+Math.max(0,Math.ceil((d.fin-Date.now())/1000))+'</b> s</span>';
  return '<b>Touche '+n+' de tes cartes</b> pour les regarder ('+d.choix.length+'/'+n+'). Tu auras 5 secondes.';
}

/* ---------- le chat ---------- */
var CHAT_EMOJIS=['\u{1F413}','\u{1F602}','\u{1F525}','\u{1F621}','\u{1F44F}','\u{1F480}','\u{1F64F}','\u{1F440}'];
var CHAT_PHRASES=['Allez, joue !','Bien joué','Menteur !','Je vais coquer…','Même pas peur','Deux minutes'];
function demarrerChat(code){
  if(EL.chatStop) EL.chatStop();
  var arret=false, t=null;
  function sonder(){
    if(arret) return;
    TR().chatLire(code,EL.chatMax).then(function(l){ if(!arret) chatRecu(l||[]); },function(){});
    t=setTimeout(sonder,EL.direct?8000:2500);
  }
  sonder();
  EL.chatStop=function(){ arret=true; clearTimeout(t); };
}
function chatRecu(l){
  var nouveaux=l.filter(function(m){ return m.id>EL.chatMax; });
  if(!nouveaux.length) return;
  nouveaux.forEach(function(m){ EL.chat.push(m); EL.chatMax=Math.max(EL.chatMax,m.id); });
  if(EL.chat.length>150) EL.chat=EL.chat.slice(-150);
  var dAutres=nouveaux.filter(function(m){ return m.auteur!==EL.moi; });
  if(dAutres.length&&!(EL.chatOuvert||(EL.etat&&EL.etat.phase==='salon'))){
    EL.nonLus+=dAutres.length;
    var vus={}; dAutres.slice(-6).forEach(function(m){ vus[m.auteur]=m; }); Object.keys(vus).forEach(function(k){ bulleChat(vus[k]); }); saSon('message');
    try{ navigator.vibrate&&navigator.vibrate(25); }catch(e){}
  }
  renderEL();
}
/* un message arrive : à la table 3D, il sort du coq de celui qui parle ; sinon, en haut de l'écran */
function bulleChat(m){
  var box=document.getElementById('enligne'), sc=N3.sSalle, A=sc&&!sc.fini&&sc.w&&sc.adv[m.auteur], b, p, v; if(!box) return; v=box.querySelector('.ch-bulle[data-de="'+m.auteur+'"]'); if(v) v.parentNode.removeChild(v);
  b=document.createElement('div'); b.className='ch-bulle'+(A?' table':''); b.setAttribute('data-de',m.auteur); b.style.setProperty('--jc',m.coul||'#fff'); if(A) b.textContent=m.txt; else { p=document.createElement('b'); p.textContent=m.nom+' : '; b.appendChild(p); b.appendChild(document.createTextNode(m.txt)); } box.appendChild(b);
  if(A){ p=saEcran(sc,new THREE.Vector3(A.x,SA.Y+.12,A.z+.5*A.S)); var n9=Object.keys(sc.adv).filter(function(k){ return !sc.adv[k].cote; }).length||1; b.style.maxWidth=Math.min(260,A.cote?sc.w*.46:sc.w/Math.max(1,n9)-14)+'px'; var L=b.offsetWidth/2+10, x=A.cote<0?L:A.cote>0?sc.w-L:Math.max(L,Math.min(sc.w-L,saEcran(sc,new THREE.Vector3(A.ch.x,SA.Y,A.z)).x)); b.style.left=x+'px'; b.style.top=p.y+'px'; b.style.setProperty('--bec',Math.max(16,Math.min(b.offsetWidth-16,p.x-x+b.offsetWidth/2))+'px'); }
  var d=Math.min(7000,2600+m.txt.length*70); setTimeout(function(){ b.classList.add('part'); },d); setTimeout(function(){ if(b.parentNode) b.parentNode.removeChild(b); },d+500);
}
/* le muet n'a pas le droit de parler : en ligne, ses messages et son micro sont coupés pendant la manche */
function elMuet(){ var et=EL.etat; return !!et&&et.phase==='jeu'&&!EL.robots&&coqQui(et,'muet')===EL.moi; }
function elMicro(){ if(!APPEL.micro) return; var ouvert=!APPEL.muet&&!elMuet(); APPEL.micro.getAudioTracks().forEach(function(t){ if(t.enabled!==ouvert) t.enabled=ouvert; }); }
function envoyerChat(txt){
  if(elMuet()){ toast('Tu es le muet : pas un mot cette manche.'); return; }
  txt=String(txt||'').trim().slice(0,300); if(!txt||!EL.code) return;
  var j=coqJ(EL.etat,EL.moi)||{nom:elNom()||'?',coul:'#fff'};
  TR().chatEcrire(EL.code,{auteur:EL.moi,nom:j.nom.slice(0,24),coul:j.coul,txt:txt}).then(function(l){ chatRecu(l||[]); },function(){ toast('Message non envoyé.'); });
}
function filChatHTML(max){
  var l=EL.chat.slice(-(max||60));
  if(!l.length) return '<div class="ch-vide">Pas encore de message. Lance le trash talk \u{1F413}</div>';
  return l.map(function(m){
    var moi=m.auteur===EL.moi;
    var j9=!moi&&EL.etat&&coqJ(EL.etat,m.auteur), ph=j9&&j9.photo; return '<div class="ch-m'+(moi?' moi':'')+(ph?' photo':'')+'">'+(ph?'<img src="'+esc(ph)+'" alt="">':'')+'<b style="color:'+esc(m.coul||'#fff')+'">'+esc(moi?'Toi':m.nom)+'</b><span>'+esc(m.txt)+'</span></div>';
  }).join('');
}
function saisieChatHTML(){
  return '<div class="ch-emo phrases">'+CHAT_PHRASES.map(function(e){ return '<button data-el-emo="'+esc(e)+'">'+esc(e)+'</button>'; }).join('')+'</div><div class="ch-emo">'+CHAT_EMOJIS.map(function(e){ return '<button data-el-emo="'+e+'">'+e+'</button>'; }).join('')+'</div>'
    +'<div class="ch-saisie"><input data-el-msg maxlength="300" placeholder="Écris à la table…" enterkeyhint="send"><button class="el-btn prim" data-el-envoyer>Envoyer</button></div>';
}
function blocChatSalon(){
  return '<div class="el-bloc"><div class="el-lab">\u{1F4AC} Discussion</div><div class="ch-fil petit">'+filChatHTML(40)+'</div>'+saisieChatHTML()+'</div>';
}
function panneauChatEL(){
  if(!EL.chatOuvert||!EL.etat||EL.etat.phase==='salon') return '';
  return '<div class="ch-panneau"><div class="ch-tete"><b>\u{1F4AC} Discussion</b><button class="el-x" data-el-chatfermer>Fermer</button></div>'
    +'<div class="ch-fil">'+filChatHTML(80)+'</div>'+saisieChatHTML()+'</div>';
}

/* ---------- l'appel vocal : chacun relié à chacun (WebRTC) ---------- */
var APPEL={actif:false,micro:null,pairs:{},muet:false,ping:null};
/* de quoi se trouver directement ; quand ça ne passe pas (4G, 5G), la voix prend notre relais : enligne-voix.js */
var ICE=[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}];
function demarrerSignal(code){
  if(EL.sig) EL.sig.fermer();
  EL.presents={};
  EL.sig=TR().signal(code,recuSignal);
  EL.sig.envoyer({t:'qui',de:EL.moi});
}
function envoyerSig(x){ x.de=EL.moi; try{ x=JSON.parse(JSON.stringify(x)); }catch(e){} if(EL.sig) EL.sig.envoyer(x); }
function recuSignal(m){
  if(!m||m.de===EL.moi) return;
  if(m.a&&m.a!==EL.moi) return;
  if(m.t==='present'||m.t==='hello'){ var avant=!!EL.presents[m.de]; EL.presents[m.de]=Date.now(); if(!avant){ if(m.t==='hello'&&!APPEL.actif&&N3.sSalle&&EL.etat&&EL.etat.phase!=='salon'){ toast('\u{1F4DE} '+coqNom(EL.etat,m.de)+' t’attend dans l’appel.'); saSon('message'); } renderEL(); } }
  if(m.t==='qui'&&APPEL.actif) envoyerSig({t:'present'});
  if(m.t==='bye'){ delete EL.presents[m.de]; fermerPair(m.de); renderEL(); return; }
  if(!APPEL.actif) return;
  if(m.t==='hello'){ envoyerSig({t:'ack',a:m.de}); if(EL.moi<m.de) offrir(m.de); return; }
  if(m.t==='ack'){ EL.presents[m.de]=Date.now(); if(EL.moi<m.de) offrir(m.de); return; }
  if(m.t==='offer'){ var pc=pair(m.de);
    pc.setRemoteDescription(m.sdp).then(function(){ return pc.createAnswer(); }).then(function(r){ return pc.setLocalDescription(r); })
      .then(function(){ envoyerSig({t:'answer',a:m.de,sdp:pc.localDescription}); }).catch(function(){}); return; }
  if(m.t==='answer'){ var p2=APPEL.pairs[m.de]; if(p2) p2.pc.setRemoteDescription(m.sdp).catch(function(){}); return; }
  if(m.t==='ice'){ var p3=APPEL.pairs[m.de]; if(p3&&m.c) p3.pc.addIceCandidate(m.c).catch(function(){}); }
}
function pair(id){
  if(APPEL.pairs[id]) return APPEL.pairs[id].pc;
  var pc=new RTCPeerConnection({iceServers:ICE});
  var audio=document.createElement('audio'); audio.autoplay=true; audio.setAttribute('playsinline','');
  var zone=document.getElementById('el-audio'); if(!zone){ zone=document.createElement('div'); zone.id='el-audio'; zone.hidden=true; document.body.appendChild(zone); }
  zone.appendChild(audio);
  APPEL.pairs[id]={pc:pc,audio:audio,etat:'connexion'};
  if(APPEL.micro) APPEL.micro.getTracks().forEach(function(t){ pc.addTrack(t,APPEL.micro); });
  pc.onicecandidate=function(e){ if(e.candidate) envoyerSig({t:'ice',a:id,c:e.candidate}); };
  pc.ontrack=function(e){ audio.srcObject=e.streams[0]; var pr=audio.play(); if(pr&&pr.catch) pr.catch(function(){}); };
  pc.onconnectionstatechange=function(){ if(APPEL.pairs[id]){ APPEL.pairs[id].etat=pc.connectionState; renderEL(); }
 };
  return pc;
}
function offrir(id){
  var pc=pair(id);
  pc.createOffer().then(function(o){ return pc.setLocalDescription(o); })
    .then(function(){ envoyerSig({t:'offer',a:id,sdp:pc.localDescription}); }).catch(function(){});
}
function fermerPair(id){
  var p=APPEL.pairs[id]; if(!p) return;
  try{ p.pc.close(); }catch(e){} if(p.audio&&p.audio.parentNode) p.audio.parentNode.removeChild(p.audio);
  delete APPEL.pairs[id];
}
function rejoindreAppel(){
  if(APPEL.actif) return;
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!window.RTCPeerConnection){ toast('L’appel n’est pas possible sur ce navigateur.'); return; }
  navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}}).then(function(st){
    APPEL.micro=st; APPEL.actif=true; APPEL.muet=false; APPEL.t0=Date.now(); vxCanal(); vxCapter();
    envoyerSig({t:'hello'});
    APPEL.ping=setInterval(function(){ envoyerSig({t:'present'});
      var t=Date.now(); Object.keys(EL.presents).forEach(function(id){ if(t-EL.presents[id]>14000){ delete EL.presents[id]; fermerPair(id); } }); },5000);
    toast('\u{1F399}️ Tu es dans l’appel.');
    renderEL();
  },function(){ toast('Autorise le micro pour rejoindre l’appel.'); });
}
function quitterAppel(silence){
  if(!APPEL.actif) return;
  envoyerSig({t:'bye'});
  Object.keys(APPEL.pairs).forEach(fermerPair);
  if(APPEL.micro) APPEL.micro.getTracks().forEach(function(t){ t.stop(); });
  clearInterval(APPEL.ping); APPEL.actif=false; APPEL.micro=null; vxArreter();
  if(!silence) renderEL();
}
function basculerMuet(){
  if(!APPEL.micro) return; if(elMuet()){ toast('Tu es le muet : ton micro reste coupé jusqu’à la fin de la manche.'); return; } APPEL.muet=!APPEL.muet;
  elMicro();
  renderEL();
}
function enAppel(){
  var l=Object.keys(EL.presents);
  if(APPEL.actif&&l.indexOf(EL.moi)<0) l.push(EL.moi);
  return l;
}
/* à la table : le téléphone (vert et compté quand d'autres se parlent déjà), puis le micro et le bouton pour raccrocher */
function boutonsAppel(){
  var n=enAppel().filter(function(id){ return id!==EL.moi; }).length, coupe=APPEL.muet||elMuet(); if(!APPEL.actif) return '<button class="el-folkbtn'+(n?' appel-on appel-sonne':'')+'" data-el-appel aria-label="'+(n?'Rejoindre l’appel':'Lancer un appel vocal')+'">\u{1F4DE}'+(n?'<i class="ch-badge vert">'+n+'</i>':'')+'</button>';
  return '<button class="el-folkbtn appel-on'+(coupe?' coupe':'')+'" data-el-muet aria-label="'+(coupe?'Micro coupé : l’ouvrir':'Micro ouvert : le couper')+'">'+(coupe?'\u{1F507}':'\u{1F399}\uFE0F')+(n?'<i class="ch-badge vert">'+n+'</i>':'')+'</button><button class="el-folkbtn raccroche" data-el-raccrocher aria-label="Raccrocher">\u{1F4DE}</button>';
}
function blocAppel(compact){
  var et=EL.etat, l=enAppel();
  var noms=l.map(function(id){ var p=APPEL.pairs[id];
    var ok=id===EL.moi||(p&&p.etat==='connected');
    return '<span class="ap-p'+(ok?' ok':'')+'">'+esc(id===EL.moi?'Toi':coqNom(et,id))+'</span>'; }).join('');
  var b=APPEL.actif
    ?'<button class="el-btn petit'+(APPEL.muet?' on':'')+'" data-el-muet>'+(APPEL.muet||elMuet()?'\u{1F507} Micro coupé':'\u{1F399}️ Micro ouvert')+'</button>'
     +'<button class="el-btn petit rouge" data-el-raccrocher>Raccrocher</button>'
    :'<button class="el-btn petit vert" data-el-appel>\u{1F4DE} '+(l.length?'Rejoindre l’appel ('+l.length+')':'Lancer un appel')+'</button>';
  if(compact) return '<div class="ap-mini">'+b+(l.length?'<div class="ap-l">'+noms+'</div>':'')+'</div>';
  return '<div class="el-bloc"><div class="el-lab">\u{1F4DE} Appel vocal</div>'
    +(l.length?'<div class="ap-l">'+noms+'</div>':'<p class="el-aide">Parlez-vous pendant la partie, chacun avec son téléphone.</p>')
    +'<div class="ap-b">'+b+'</div></div>';
}
