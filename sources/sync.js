/* ============================================================
   SYNCHRO ENTRE APPAREILS — on note sur le téléphone, ça s'affiche
   sur le PC (et l'inverse). Un code partagé ; les données passent
   par Supabase (fonctions coq_sync_ecrire / coq_sync_lire), un canal
   « sync-CODE » prévient les autres appareils tout de suite, et une
   petite vérification toutes les 4 s sert de secours.
   Le dernier qui écrit gagne : on note sur un seul appareil à la fois.
   ============================================================ */
var SYNC={code:null,app:null,version:0,minuteur:null,sonde:null,canal:null,envoi:false,encore:false,
  etat:'off',derniere:0,erreur:null};
function syncLs(k,v){ try{ if(v===undefined) return localStorage.getItem(k); if(v===null) localStorage.removeItem(k); else localStorage.setItem(k,v); }catch(e){ return null; } }
function syncInit(){
  if(SYNC.app) return;
  SYNC.app=syncLs('coq:sync:app'); if(!SYNC.app){ SYNC.app='a'+Math.random().toString(36).slice(2,10); syncLs('coq:sync:app',SYNC.app); }
  SYNC.code=syncLs('coq:sync:code')||null;
  SYNC.version=Number(syncLs('coq:sync:v')||0);
}
function syncRpc(nom,corps){ return sbFetch('/rest/v1/rpc/'+nom,corps); }
function syncDonnees(){ var d=JSON.parse(JSON.stringify(D)); (d.journees||[]).forEach(function(j){ j.photos=[]; }); return d; }
function syncEtat(e,err){ SYNC.etat=e; SYNC.erreur=err||null; var el=document.getElementById('syncetat'); if(el) el.innerHTML=syncEtatTexte(); }
function syncEtatTexte(){
  if(SYNC.etat==='ok') return '\u{1F7E2} Connecté'+(SYNC.derniere?' · dernière synchro à '+new Date(SYNC.derniere).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit',second:'2-digit'}):'');
  if(SYNC.etat==='envoi') return '\u{1F7E1} Envoi…';
  if(SYNC.etat==='erreur') return '\u{1F534} Pas de connexion'+(dansClaude()?' : dans Claude, la synchro est bloquée. Ouvre le site le-coq-by-wass.vercel.app.':', nouvel essai bientôt');
  return '';
}
/* on envoie après chaque sauvegarde (regroupé) */
/* un seul appareil note : les autres affichent. Une modification faite sur un écran
   d'affichage est annulée (on reprend les données de celui qui note). */
function syncRole(){ return syncLs('coq:sync:role')||'note'; }
function syncNoteur(){ return syncRole()==='note'; }
function syncPlanifier(){
  if(typeof SYNC==='undefined'||!SYNC.code||!D) return;
  clearTimeout(SYNC.minuteur);
  /* on touche à quelque chose ici : cet appareil prend la main tout seul */
  if(!syncNoteur()){ syncLs('coq:sync:role','note'); syncDiffuser({noteur:SYNC.app});
    toast('\u270D\uFE0F Cet appareil note maintenant · l’autre passe en affichage','ok'); }
  SYNC.minuteur=setTimeout(syncPousser,600);
}
var syncAvertiLe=0;
function syncRevenir(){
  if(Date.now()-syncAvertiLe>8000){ syncAvertiLe=Date.now();
    toast('\u{1F4FA} Cet écran est en affichage : touche « \u270D\uFE0F Noter ici » pour noter depuis cet appareil'); }
  var code=SYNC.code; if(!code) return;
  syncRpc('coq_sync_lire',{p_code:code}).then(function(l){ var r=l&&l[0]; if(!r||!r.donnees||!r.donnees.joueurs) return;
    SYNC.version=Number(r.version); syncLs('coq:sync:v',String(SYNC.version)); syncAppliquer(r.donnees,true); });
}
function syncPrendreLaMain(){
  syncLs('coq:sync:role','note'); syncDiffuser({noteur:SYNC.app});
  /* on repart des dernières données avant de noter */
  syncRpc('coq_sync_lire',{p_code:SYNC.code}).then(function(l){ var r=l&&l[0];
    if(r){ SYNC.version=Number(r.version); syncLs('coq:sync:v',String(SYNC.version)); if(r.donnees&&r.donnees.joueurs&&r.appareil!==SYNC.app) syncAppliquer(r.donnees,true); }
    render(); },function(){ render(); });
  toast('\u270D\uFE0F C’est cet appareil qui note maintenant · l’autre passe en affichage','ok');
}
function syncPousser(){
  if(!SYNC.code) return Promise.resolve();
  if(SYNC.envoi){ SYNC.encore=true; return Promise.resolve(); }
  SYNC.envoi=true; syncEtat('envoi');
  var code=SYNC.code;
  return syncRpc('coq_sync_ecrire',{p_code:code,p_donnees:syncDonnees(),p_appareil:SYNC.app}).then(function(v){
    SYNC.envoi=false;
    if(code!==SYNC.code) return;
    SYNC.version=Number(v)||SYNC.version; syncLs('coq:sync:v',String(SYNC.version)); SYNC.derniere=Date.now(); syncEtat('ok');
    if(SYNC.canal&&SYNC.canal.pret) SYNC.canal.send({type:'broadcast',event:'maj',payload:{v:SYNC.version,app:SYNC.app}});
    if(SYNC.encore){ SYNC.encore=false; syncPousser(); }
  },function(e){ SYNC.envoi=false; syncEtat('erreur',e); clearTimeout(SYNC.minuteur); SYNC.minuteur=setTimeout(syncPousser,5000); });
}
/* une version plus récente venue d'un autre appareil : on la prend */
function syncTirer(){
  if(!SYNC.code) return Promise.resolve(false);
  var code=SYNC.code;
  return syncRpc('coq_sync_lire',{p_code:code}).then(function(l){
    var r=l&&l[0]; if(!r||code!==SYNC.code) return false;
    SYNC.derniere=Date.now(); if(SYNC.etat!=='envoi') syncEtat('ok');
    if(Number(r.version)<=SYNC.version) return false;
    SYNC.version=Number(r.version); syncLs('coq:sync:v',String(SYNC.version));
    if(r.appareil===SYNC.app||!r.donnees||!r.donnees.joueurs) return false;
    syncAppliquer(r.donnees); return true;
  });
}
function syncAppliquer(d,silence){
  if(D&&d.id&&D.id&&d.id!==D.id){ try{ rangerChamp(D); }catch(e){} }
  /* les photos ne voyagent pas : on garde celles de cet appareil */
  if(D&&D.journees) d.journees.forEach(function(j){ var a=null; D.journees.forEach(function(x){ if(x.id===j.id) a=x; }); if(a&&a.photos&&a.photos.length) j.photos=a.photos; });
  D=d; ecrireLocal(); syncLive=null; if(d.bande) bandeSuivre(d.bande);
  var tape=document.activeElement&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if(!$('#ov')&&!tape) render(); else nuage.attente=true;
  if(!silence) toast('\u{1F4E1} Mis à jour depuis l’autre appareil','ok');
}
function syncSonder(){
  clearTimeout(SYNC.sonde);
  if(!SYNC.code) return;
  syncRpc('coq_sync_version',{p_code:SYNC.code}).then(function(l){
    var r=l&&l[0];
    if(r&&Number(r.version)>SYNC.version&&r.appareil!==SYNC.app) syncTirer();
    if(SYNC.etat!=='envoi') syncEtat('ok');
  },function(e){ if(SYNC.etat!=='envoi') syncEtat('erreur',e); });
  SYNC.sonde=setTimeout(syncSonder,document.hidden?15000:2000);
}
function syncEcouter(){
  syncArreterCanal();
  var code=SYNC.code; if(!code) return;
  chargerSupabase().then(function(lib){
    if(!lib||code!==SYNC.code) return;
    try{
      var cli=SYNC.cli||(SYNC.cli=lib.createClient(SB_URL,SB_CLE));
      var ch=cli.channel('sync-'+code,{config:{broadcast:{self:false}}})
        .on('broadcast',{event:'maj'},function(m){ var p=m&&m.payload; if(p&&p.app!==SYNC.app&&p.v>SYNC.version) syncTirer(); })
        .on('broadcast',{event:'live'},function(m){ var p=m&&m.payload; if(p&&p.app!==SYNC.app) syncLiveRecu(p); })
        .on('broadcast',{event:'ecran'},function(m){ var p=m&&m.payload; if(p&&p.app!==SYNC.app) miroirRecu(p); })
        .on('broadcast',{event:'regarde'},function(m){ var p=m&&m.payload; if(p&&p.app!==SYNC.app){ MIROIR.spectateur=Date.now(); miroirEnvoyer(true); } })
        .subscribe(function(st){ if(st==='SUBSCRIBED') ch.pret=true; });
      SYNC.canal=ch;
    }catch(e){}
  });
}
function syncArreterCanal(){ try{ if(SYNC.canal&&SYNC.cli) SYNC.cli.removeChannel(SYNC.canal); }catch(e){} SYNC.canal=null; }
function syncDemarrer(){
  syncInit();
  if(!SYNC.code) return;
  syncEcouter(); syncSonder();
  syncTirer().catch(function(e){ syncEtat('erreur',e); });
}
function syncNouveauCode(){
  var a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789', c='';
  for(var i=0;i<6;i++) c+=a.charAt(Math.floor(Math.random()*a.length));
  return c;
}
/* créer : cet appareil envoie ses données sous un nouveau code */
function syncCreer(){
  syncInit(); SYNC.code=syncNouveauCode(); SYNC.version=0; syncLs('coq:sync:code',SYNC.code); syncLs('coq:sync:v','0'); syncLs('coq:sync:role','note');
  syncPousser().then(function(){ syncEcouter(); syncSonder(); render(); });
  render();
}
/* rejoindre : cet appareil prend les données du code */
function syncRejoindre(code){
  syncInit();
  code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(code.length<6){ toast('Le code fait 6 caractères.'); return; }
  syncEtat('envoi');
  syncRpc('coq_sync_lire',{p_code:code}).then(function(l){
    var r=l&&l[0];
    if(!r){ syncEtat('off'); toast('Code inconnu. Vérifie-le sur l’autre appareil.'); return; }
    SYNC.code=code; SYNC.version=Number(r.version); syncLs('coq:sync:code',code); syncLs('coq:sync:v',String(SYNC.version)); syncLs('coq:sync:role','affiche');
    var vide=!r.donnees||!r.donnees.joueurs||!r.donnees.joueurs.length, plein=D&&D.joueurs&&D.joueurs.length; if(vide&&plein){ syncLs('coq:sync:role','note'); syncPousser(); toast('Le code était vide : cet appareil y a envoyé ses joueurs et ses parties','ok'); } else if(!vide) syncAppliquer(r.donnees);
    syncEtat('ok'); syncEcouter(); syncSonder(); render();
    toast('\u{1F4E1} Appareils reliés : tout ce qui est noté s’affiche partout','ok');
  },function(e){ syncEtat('erreur',e); toast(dansClaude()?'Dans Claude, la synchro est bloquée : ouvre le site.':'Pas de connexion, réessaie.'); });
}
function syncQuitter(){
  SYNC.code=null; SYNC.version=0; syncLs('coq:sync:code',null); syncLs('coq:sync:v',null);
  clearTimeout(SYNC.sonde); clearTimeout(SYNC.minuteur); syncArreterCanal(); syncEtat('off'); render();
  toast('Synchro arrêtée sur cet appareil');
}
function reglagesSyncHTML(){
  syncInit();
  if(SYNC.code) return bloc('<h2 style="margin-bottom:6px">\u{1F4E1} Téléphone ↔ PC</h2>'
    +'<p class="aide">Cet appareil est relié. Ce qui est noté ici s’affiche sur les autres appareils reliés en quelques secondes, et inversement.</p>'
    +'<div class="sync-code">'+SYNC.code+'</div>'
    +'<p class="aide" style="text-align:center"><b>Sur l’autre appareil, ne crée pas de nouveau code</b> : Réglages → Téléphone ↔ PC → tape ce code → Rejoindre.</p>'
    +'<div class="switch" style="margin-top:12px"><span>\u{1F50A} Le son de l’app sort d’ici<br><span style="font-size:12.5px;color:var(--dim2)">annonces, trash talk vocal et bruitages joués sur cet appareil, même quand on touche l’autre</span></span>'
    +'<button class="tog '+(HP.moi?'on':'')+'" data-sync-hp="1"><i></i></button></div>'
    +'<button class="btn p" style="width:100%;margin-top:12px" data-direct-voir="1">\u{1F4E1} Voir l’écran de l’autre appareil en direct</button>'
    +'<div class="switch" style="margin-top:12px"><span>Changer d’onglet avec l’autre appareil<br><span style="font-size:12.5px;color:var(--dim2)">sans le direct complet : juste l’onglet</span></span>'
    +'<button class="tog '+(syncSuivre()?'on':'')+'" data-sync-suivre="1"><i></i></button></div>'
    +'<div class="sync-rej" style="margin-top:12px"><input id="synccode" maxlength="6" autocomplete="off" placeholder="Rejoindre un autre code" style="text-transform:uppercase">'
    +'<button class="btn" data-sync-rejoindre="1">Rejoindre</button></div>'
    +'<div class="sync-role '+(syncNoteur()?'note':'aff')+'">'+(syncNoteur()?'\u270D\uFE0F <b>Cet appareil note les scores</b><small>les autres appareils reliés affichent</small>'
      :'\u{1F4FA} <b>Cet appareil affiche</b><small>c’est l’autre appareil qui note</small><button class="btn p" data-sync-noter="1">\u270D\uFE0F Noter ici</button>')+'</div>'
    +'<div class="sync-etat" id="syncetat">'+syncEtatTexte()+'</div>'
    +'<div class="duo" style="margin-top:10px"><button class="btn" data-sync-tirer="1">↻ Actualiser</button>'
    +'<button class="btn lien danger" data-sync-quitter="1">Arrêter la synchro</button></div>');
  return bloc('<h2 style="margin-bottom:6px">\u{1F4E1} Téléphone ↔ PC</h2>'
    +'<p class="aide">Notez les scores sur le téléphone, ils s’affichent en direct sur le PC. Crée un code sur l’appareil qui a les bonnes données, puis entre-le sur l’autre.</p>'
    +'<button class="btn p" style="width:100%;margin:8px 0" data-sync-creer="1">Créer un code sur cet appareil</button>'
    +'<div class="sync-rej"><input id="synccode" maxlength="6" autocomplete="off" placeholder="Code à 6 caractères" style="text-transform:uppercase">'
    +'<button class="btn" data-sync-rejoindre="1">Rejoindre</button></div>'
    +'<p class="aide" style="font-size:12px">En rejoignant, les données de cet appareil sont remplacées par celles du code.</p>'
    +'<div class="sync-etat" id="syncetat">'+syncEtatTexte()+'</div>');
}
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-sync-creer],[data-sync-rejoindre],[data-sync-quitter],[data-sync-tirer],[data-sync-suivre],[data-sync-hp],[data-sync-noter]');
  if(!b) return;
  if(b.hasAttribute('data-sync-noter')){ syncPrendreLaMain(); return; }
  if(b.hasAttribute('data-sync-hp')){ hpBasculer(); return; }
  if(b.hasAttribute('data-sync-suivre')){ syncLs('coq:sync:suivre',syncSuivre()?'0':'1'); render(); return; }
  if(b.hasAttribute('data-sync-creer')) syncCreer();
  else if(b.hasAttribute('data-sync-rejoindre')){ var i=document.getElementById('synccode'); syncRejoindre(i?i.value:''); }
  else if(b.hasAttribute('data-sync-quitter')) syncQuitter();
  else if(b.hasAttribute('data-sync-tirer')) syncTirer().then(function(n){ if(!n) toast('Déjà à jour'); },function(){ toast('Pas de connexion'); });
});
/* ---------- le direct : ce qui se passe sur l'autre appareil, avant même la sauvegarde ----------
   - l'écran : l'appareil qui « suit » va sur le même onglet que l'autre ;
   - la saisie : les points tapés s'affichent sur l'autre appareil pendant qu'on les tape. */
function syncSuivre(){ return syncLs('coq:sync:suivre')==='1'&&!MIROIR.gel; }
function syncDiffuser(p){
  if(!SYNC.code||!SYNC.canal||!SYNC.canal.pret) return;
  p.app=SYNC.app; try{ SYNC.canal.send({type:'broadcast',event:'live',payload:p}); }catch(e){}
}
var syncVueEnvoyee=null, syncVueRecue=null, syncLive=null, syncLiveMin=null;
function syncApresRender(){
  if(typeof eveilMaj==='function') try{ eveilMaj(); }catch(e){}
  if(typeof SYNC==='undefined'||!SYNC.code) return;
  if(vue!==syncVueEnvoyee&&vue!==syncVueRecue){ syncVueEnvoyee=vue; syncDiffuser({vue:vue}); }
  syncVueRecue=null;
  dessinerLive();
}
function syncSaisieActuelle(){
  var v={}, n=0;
  document.querySelectorAll('[data-pts],[data-lb-pts]').forEach(function(i){
    var id=i.getAttribute('data-pts')||i.getAttribute('data-lb-pts'); if(i.value!==''){ v[id]=i.value; n++; } });
  var coq=document.querySelector('.coq-on[data-coq],[data-coq].on,[data-lb-coq].on,[data-mcoq].on');
  return {valeurs:v,n:n,coq:coq?(coq.getAttribute('data-coq')||coq.getAttribute('data-lb-coq')||coq.getAttribute('data-mcoq')):null};
}
var syncSaisieMin=null;
document.addEventListener('input',function(e){
  if(!SYNC.code||!e.target.matches||!e.target.matches('[data-pts],[data-lb-pts]')) return;
  clearTimeout(syncSaisieMin);
  syncSaisieMin=setTimeout(function(){ var s=syncSaisieActuelle(); syncDiffuser({saisie:s.valeurs,coq:s.coq,vue:vue}); },120);
});
/* ---------- le son sort d'un seul appareil (le PC, par exemple) ----------
   L'appareil « haut-parleur » se signale toutes les 5 s ; les autres lui envoient
   alors leurs sons et leurs annonces au lieu de les jouer eux-mêmes. */
var HP={moi:syncLs('coq:sync:hp')==='1',autre:0,min:null};
function sonAilleurs(){ return !!(SYNC.code&&!HP.moi&&Date.now()-HP.autre<15000); }
function hpSignaler(){
  clearTimeout(HP.min); if(!HP.moi||!SYNC.code) return;
  syncDiffuser({hp:true}); HP.min=setTimeout(hpSignaler,5000);
}
function hpBasculer(){
  HP.moi=!HP.moi; syncLs('coq:sync:hp',HP.moi?'1':'0');
  if(HP.moi){
    try{ reveillerAudio(); }catch(e){}
    try{ var u=new SpeechSynthesisUtterance('Le son sort d’ici'); u.lang='fr-FR'; window.speechSynthesis.speak(u); }catch(e){}
    hpSignaler(); toast('\u{1F50A} Le son de l’app sort de cet appareil','ok');
  } else { syncDiffuser({hp:false}); toast('Le son revient sur chaque appareil'); }
  render();
}
setTimeout(function(){ if(HP.moi) setTimeout(hpSignaler,1500); },0);
function syncLiveRecu(p){
  if(p.noteur&&p.noteur!==SYNC.app&&syncNoteur()){ syncLs('coq:sync:role','affiche'); render(); toast('\u{1F4FA} L’autre appareil note maintenant : cet écran passe en affichage'); }
  if(p.hp===true) HP.autre=Date.now(); else if(p.hp===false) HP.autre=0;
  if(HP.moi&&p.son) jouerSon(p.son);
  if(HP.moi&&p.dire) dire(p.dire);
  if(p.oreille&&typeof orRecu==='function') orRecu();
  if(p.arb&&typeof arbRecu==='function') arbRecu(p.arb);
  if(p.fin) finRecu(p.fin);
  if(p.saisie&&typeof arbArreter==='function') arbArreter(false);
  if(p.vue&&syncSuivre()&&p.vue!==vue&&!$('#ov')){ syncVueRecue=p.vue; vue=p.vue; if(typeof mn3Fermer==='function') mn3Fermer(); render(); }
  if(p.saisie){
    syncLive={valeurs:p.saisie,coq:p.coq,t:Date.now()};
    clearTimeout(syncLiveMin); syncLiveMin=setTimeout(function(){ syncLive=null; dessinerLive(); },20000);
    dessinerLive();
  }
}
function dessinerLive(){
  var el=document.getElementById('synclive');
  var ids=syncLive?Object.keys(syncLive.valeurs):[];
  /* mode table 3D : les points en cours de saisie flottent au-dessus des colonnes, pas besoin de l'encadré */
  if(typeof tb3Saisie==='function'&&tb3Saisie(syncLive?syncLive.valeurs:null)){ if(el) el.remove(); return; }
  if(!syncLive||!ids.length){ if(el) el.remove(); return; }
  ids.forEach(function(id){ document.querySelectorAll('[data-pts="'+id+'"],[data-lb-pts="'+id+'"]').forEach(function(i){
    if(i!==document.activeElement) i.value=syncLive.valeurs[id]; }); });
  if(!el){ el=document.createElement('div'); el.id='synclive'; document.body.appendChild(el); }
  el.innerHTML='<div class="sl-t">\u{1F4F1} Saisie en direct sur l’autre appareil</div>'
    +ids.map(function(id){ var j=joueur(D,id)||{nom:'?',couleur:'#999'};
      return '<div class="sl-l" style="--c:'+j.couleur+'"><span>'+esc(j.nom)+(syncLive.coq===id?' \u{1F413}':'')+'</span><b>'+esc(String(syncLive.valeurs[id]))+'</b></div>'; }).join('');
}
/* ---------- LE DIRECT COMPLET : l'écran de l'autre appareil, tel quel ----------
   L'appareil qui regarde demande l'écran (« regarde », toutes les 4 s) ; l'autre
   envoie alors ce qu'il affiche (#app, #modale, #nav, les champs remplis, le défilement)
   à chaque changement. Le PC l'affiche à l'identique, sans qu'on puisse cliquer dedans.
   ❄️ Freeze : on garde la page qu'on voit (ex. le mode table), elle continue de se
   mettre à jour avec les scores, même si le téléphone va ailleurs. */
var MIROIR={actif:false,gel:false,spectateur:0,ping:null,obs:null,min:null,dernier:null,etat:null,envoye:''};
function miroirActif(){ return MIROIR.actif; }
function miroirEtatLocal(){ return {vue:vue,table:(typeof modeTable!=='undefined'&&modeTable)?modeTable.source:null}; }
function miroirInstantane(){
  var champs=[]; document.querySelectorAll('#app input,#modale input,#app select,#modale select').forEach(function(i,k){ champs.push(i.type==='checkbox'?(i.checked?'1':'0'):i.value); });
  var h=document.documentElement, max=Math.max(1,h.scrollHeight-window.innerHeight);
  return {app:$('#app').innerHTML,modale:$('#modale').innerHTML,nav:$('#nav').innerHTML,champs:champs,
    amb:document.body.getAttribute('data-ambiance')||'',accueil:document.body.classList.contains('accueil')||document.body.classList.contains('en-menu3d'),
    defile:Math.round(window.scrollY/max*1000)/1000,etat:miroirEtatLocal()};
}
/* l'empreinte d'une page : deux écrans de même longueur mais au contenu différent (un 12 devenu 15) ne passent plus pour identiques */
function miroirEmpreinte(t){ var h=5381; for(var i=0;i<t.length;i++) h=(h*33^t.charCodeAt(i))|0; return t.length+'.'+h; }
function miroirEnvoyer(force){
  if(!SYNC.code||MIROIR.actif||Date.now()-MIROIR.spectateur>12000) return;
  clearTimeout(MIROIR.min);
  MIROIR.min=setTimeout(function(){
    var p=miroirInstantane(), cle=[p.app,p.modale,p.nav].map(miroirEmpreinte).join(':')+':'+p.champs.join('|')+':'+p.defile+':'+p.accueil;
    if(!force&&cle===MIROIR.envoye) return;
    MIROIR.envoye=cle; p.app=p.app; syncDiffuserEcran(p);
  },force?0:220);
}
function syncDiffuserEcran(p){
  if(!SYNC.canal||!SYNC.canal.pret) return;
  var pl={app:SYNC.app,e:p};
  if(JSON.stringify(pl).length>240000){ p.app='<div class="bloc" style="text-align:center;padding:30px">\u{1F4E1} Cette page est trop grande pour le direct.</div>'; p.champs=[]; }
  try{ SYNC.canal.send({type:'broadcast',event:'ecran',payload:pl}); }catch(e){}
}
/* côté téléphone : on surveille l'écran pour l'envoyer quand quelqu'un regarde */
function miroirSurveiller(){
  if(MIROIR.obs||typeof MutationObserver==='undefined') return;
  MIROIR.obs=new MutationObserver(function(){ miroirEnvoyer(false); });
  ['#app','#modale','#nav'].forEach(function(sel){ var el=$(sel); if(el) MIROIR.obs.observe(el,{childList:true,subtree:true,attributes:true,characterData:true}); });
  document.addEventListener('input',function(){ miroirEnvoyer(false); },true);
  window.addEventListener('scroll',function(){ miroirEnvoyer(false); },{passive:true});
}
/* On ne touche qu'à ce qui a changé : une roue ou une machine en train de tourner continue de tourner,
   et ce qui est dessiné (le disque de la roue, la 3D) n'est pas effacé à chaque message. */
function miroirPoser(el,html){ if(!el) return; var t=document.createElement('template'); t.innerHTML=html; miroirFondre(el,t.content); }
function miroirPareil(x,y){ return x.nodeType===y.nodeType&&x.nodeName===y.nodeName&&(x.nodeType!==1||x.id===y.id); }
function miroirFondre(a,b){
  var x=a.firstChild, y=b.firstChild, sx, sy;
  while(y){ sy=y.nextSibling; if(!x) a.appendChild(y); else { sx=x.nextSibling; if(miroirPareil(x,y)) miroirMaj(x,y); else a.replaceChild(y,x); x=sx; } y=sy; }
  while(x){ sx=x.nextSibling; a.removeChild(x); x=sx; }
}
function miroirMaj(x,y){
  if(x.nodeType!==1){ if(x.nodeValue!==y.nodeValue) x.nodeValue=y.nodeValue; return; }
  var i, n; for(i=x.attributes.length-1;i>=0;i--){ n=x.attributes[i].name; if(!y.hasAttribute(n)) x.removeAttribute(n); }
  for(i=0;i<y.attributes.length;i++){ n=y.attributes[i]; if(x.getAttribute(n.name)!==n.value) x.setAttribute(n.name,n.value); }
  if(x.id==='tb3d'||x.id==='fruitvue') return; /* la 3D se monte sur place */
  miroirFondre(x,y);
}
/* côté PC : afficher l'écran reçu */
function miroirRecu(p){
  if(!MIROIR.actif||!p.e) return;
  var e=p.e; MIROIR.dernier=Date.now(); MIROIR.etat=e.etat;
  miroirPoser($('#app'),e.app); miroirPoser($('#modale'),e.modale); miroirPoser($('#nav'),e.nav);
  if(typeof rnPoser==='function') try{ rnPoser(); }catch(er){}
  if(e.amb) document.body.setAttribute('data-ambiance',e.amb);
  var k=0; document.querySelectorAll('#app input,#modale input,#app select,#modale select').forEach(function(i){
    var v=e.champs[k++]; if(v===undefined) return; if(i.type==='checkbox') i.checked=v==='1'; else i.value=v; });
  var h=document.documentElement; window.scrollTo(0,Math.round(e.defile*Math.max(0,h.scrollHeight-window.innerHeight)));
  if(typeof apresRender3D==='function') try{ apresRender3D(); }catch(er){}
  if(typeof encSuivre==='function') try{ encSuivre(); }catch(er){}
  if(typeof arbTableMaj==='function') try{ arbTableMaj(); }catch(er){}
  miroirBarre(e.accueil?'L’autre appareil est sur l’écran d’accueil':'');
}
function miroirDemander(){
  if(!MIROIR.actif) return;
  if(SYNC.canal&&SYNC.canal.pret) try{ SYNC.canal.send({type:'broadcast',event:'regarde',payload:{app:SYNC.app}}); }catch(e){}
  clearTimeout(MIROIR.ping); MIROIR.ping=setTimeout(miroirDemander,4000);
  if(MIROIR.dernier&&Date.now()-MIROIR.dernier>15000) miroirBarre('L’autre appareil ne répond pas (écran éteint ?)');
}
function miroirDemarrer(){
  if(!SYNC.code){ toast('Relie d’abord les appareils : Réglages → Téléphone ↔ PC'); vue='reglages'; render(); return; }
  fermerModale(); if(typeof modeTable!=='undefined'&&modeTable) quitterTable();
  if(typeof mn3Fermer==='function') mn3Fermer({sec:true});
  MIROIR.actif=true; MIROIR.gel=false; MIROIR.dernier=null; miroirGelBadge();
  document.body.classList.add('en-miroir');
  miroirBarre('Connexion à l’autre appareil…');
  if(!SYNC.canal) syncEcouter();
  setTimeout(miroirDemander,SYNC.canal&&SYNC.canal.pret?0:900);
}
function miroirArreter(){
  MIROIR.actif=false; clearTimeout(MIROIR.ping); document.body.classList.remove('en-miroir');
  var b=document.getElementById('miroirbarre'); if(b) b.remove();
  $('#modale').innerHTML=''; render();
}
/* ❄️ Freeze : on reste sur la page vue, avec ses propres données (qui continuent d'arriver) */
function miroirGeler(){
  var et=MIROIR.etat||miroirEtatLocal();
  MIROIR.actif=false; clearTimeout(MIROIR.ping); document.body.classList.remove('en-miroir');
  var b=document.getElementById('miroirbarre'); if(b) b.remove();
  MIROIR.gel=true; $('#modale').innerHTML='';
  if(et.vue) vue=et.vue;
  render();
  if(et.table&&typeof ouvrirTable==='function') ouvrirTable(et.table);
  miroirGelBadge();
  toast('\u2744\uFE0F Page bloquée : elle reste ici et se met à jour avec les scores','ok');
}
function miroirDegeler(){ MIROIR.gel=false; miroirGelBadge(); }
function miroirBarre(info){
  var b=document.getElementById('miroirbarre');
  if(!b){ b=document.createElement('div'); b.id='miroirbarre'; document.body.appendChild(b); }
  b.innerHTML='<span class="mb-pt"></span><b>\u{1F4E1} En direct de l’autre appareil</b>'+(info?'<small>'+esc(info)+'</small>':'')
    +'<button data-direct-geler="1">\u2744\uFE0F Freeze</button><button data-direct-stop="1">\u2715</button>';
}
function miroirGelBadge(){
  var b=document.getElementById('gelbadge');
  if(!MIROIR.gel){ if(b) b.remove(); return; }
  if(!b){ b=document.createElement('div'); b.id='gelbadge'; document.body.appendChild(b); }
  b.innerHTML='<b>\u2744\uFE0F Freeze</b><small>page bloquée, scores en direct</small>'
    +'<button data-direct-voir="1">\u{1F4E1} Direct</button><button data-direct-degeler="1">Libérer</button>';
}
function boutonDirect(){
  return '<button class="btn-table btn-direct" data-direct-menu="1">\u{1F4E1} Direct <span>'
    +(SYNC.code?'écran en temps réel':'relier téléphone et PC')+'</span></button>'+boutonArbitre();
}
function menuDirect(){
  var lie=!!SYNC.code;
  modaleFruit('<h2>\u{1F4E1} Direct</h2>'
    +(lie?'<p class="aide">Cet appareil peut afficher l’écran de l’autre appareil relié (code <b>'+SYNC.code+'</b>), à l’identique et en temps réel : onglets, roue, tirages, saisie des points, mode table…</p>'
      +'<button class="btn p xl" style="width:100%;margin:12px 0 8px" data-direct-voir="1">\u{1F4FA} Voir l’écran de l’autre appareil</button>'
      +'<button class="btn" style="width:100%" data-direct-geler-ici="1">\u2744\uFE0F Freeze sur cette page</button>'
      +'<button class="btn" style="width:100%;margin-top:8px" data-sync-hp="1">\u{1F50A} '+(HP.moi?'Le son sort d’ici · couper':'Faire sortir le son d’ici')+'</button>'
      +'<p class="aide" style="font-size:12.5px;margin-top:8px">Freeze : cet écran reste sur la page actuelle (par exemple le mode table) même si l’autre appareil va ailleurs. Les scores continuent d’arriver.</p>'
     :'<p class="aide">Relie d’abord le téléphone et le PC avec un code (Réglages → Téléphone ↔ PC).</p>'
      +'<button class="btn p xl" style="width:100%;margin-top:12px" data-direct-reglages="1">Aller aux réglages</button>'));
}
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-direct-menu],[data-direct-voir],[data-direct-stop],[data-direct-geler],[data-direct-geler-ici],[data-direct-degeler],[data-direct-reglages]');
  if(!b) return;
  e.preventDefault(); e.stopPropagation();
  if(b.hasAttribute('data-direct-menu')) menuDirect();
  else if(b.hasAttribute('data-direct-voir')) miroirDemarrer();
  else if(b.hasAttribute('data-direct-stop')) miroirArreter();
  else if(b.hasAttribute('data-direct-geler')) miroirGeler();
  else if(b.hasAttribute('data-direct-geler-ici')){ fermerModale(); MIROIR.etat=miroirEtatLocal(); miroirGeler(); }
  else if(b.hasAttribute('data-direct-degeler')) miroirDegeler();
  else if(b.hasAttribute('data-direct-reglages')){ fermerModale(); vue='reglages'; render(); }
},true);
/* pendant le direct, rien ne se clique dans la page copiée */
['click','input','keydown','pointerdown'].forEach(function(t){
  document.addEventListener(t,function(e){
    if(!MIROIR.actif) return;
    if(e.target.closest&&e.target.closest('#miroirbarre,#arb-tb,#arb-fen,#arb-carte,#or-fen,#arb-buzz,#fin,#enc,#tb [data-enc]')) return;
    if(t==='keydown'&&FIN.ouvert&&/^(Escape|Arrow)/.test(e.key)) return;
    if(t==='keydown'&&e.key==='Escape'&&!encFermer()) miroirArreter();
    if(t==='keydown'&&e.key===' '&&document.getElementById('arb-tb')) arbDemarrer();
    e.stopPropagation(); e.preventDefault();
  },true);
});
setTimeout(function(){ syncDemarrer(); miroirSurveiller(); },0);
