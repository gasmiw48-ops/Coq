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
function syncPlanifier(){
  if(typeof SYNC==='undefined'||!SYNC.code||!D) return;
  clearTimeout(SYNC.minuteur);
  SYNC.minuteur=setTimeout(syncPousser,600);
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
function syncAppliquer(d){
  if(D&&d.id&&D.id&&d.id!==D.id){ try{ rangerChamp(D); }catch(e){} }
  /* les photos ne voyagent pas : on garde celles de cet appareil */
  if(D&&D.journees) d.journees.forEach(function(j){ var a=null; D.journees.forEach(function(x){ if(x.id===j.id) a=x; }); if(a&&a.photos&&a.photos.length) j.photos=a.photos; });
  D=d; ecrireLocal(); syncLive=null;
  var tape=document.activeElement&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if(!$('#ov')&&!tape) render(); else nuage.attente=true;
  toast('\u{1F4E1} Mis à jour depuis l’autre appareil','ok');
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
  syncInit(); SYNC.code=syncNouveauCode(); SYNC.version=0; syncLs('coq:sync:code',SYNC.code); syncLs('coq:sync:v','0');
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
    SYNC.code=code; SYNC.version=Number(r.version); syncLs('coq:sync:code',code); syncLs('coq:sync:v',String(SYNC.version));
    if(r.donnees&&r.donnees.joueurs) syncAppliquer(r.donnees);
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
    +'<div class="switch" style="margin-top:12px"><span>Cet écran suit l’autre appareil<br><span style="font-size:12.5px;color:var(--dim2)">change d’onglet tout seul et montre les points pendant qu’on les tape</span></span>'
    +'<button class="tog '+(syncSuivre()?'on':'')+'" data-sync-suivre="1"><i></i></button></div>'
    +'<div class="sync-rej" style="margin-top:12px"><input id="synccode" maxlength="6" autocomplete="off" placeholder="Rejoindre un autre code" style="text-transform:uppercase">'
    +'<button class="btn" data-sync-rejoindre="1">Rejoindre</button></div>'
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
  var b=e.target.closest&&e.target.closest('[data-sync-creer],[data-sync-rejoindre],[data-sync-quitter],[data-sync-tirer],[data-sync-suivre]');
  if(!b) return;
  if(b.hasAttribute('data-sync-suivre')){ syncLs('coq:sync:suivre',syncSuivre()?'0':'1'); render(); return; }
  if(b.hasAttribute('data-sync-creer')) syncCreer();
  else if(b.hasAttribute('data-sync-rejoindre')){ var i=document.getElementById('synccode'); syncRejoindre(i?i.value:''); }
  else if(b.hasAttribute('data-sync-quitter')) syncQuitter();
  else if(b.hasAttribute('data-sync-tirer')) syncTirer().then(function(n){ if(!n) toast('Déjà à jour'); },function(){ toast('Pas de connexion'); });
});
/* ---------- le direct : ce qui se passe sur l'autre appareil, avant même la sauvegarde ----------
   - l'écran : l'appareil qui « suit » va sur le même onglet que l'autre ;
   - la saisie : les points tapés s'affichent sur l'autre appareil pendant qu'on les tape. */
function syncSuivre(){ var v=syncLs('coq:sync:suivre'); return v===null?true:v==='1'; }
function syncDiffuser(p){
  if(!SYNC.code||!SYNC.canal||!SYNC.canal.pret) return;
  p.app=SYNC.app; try{ SYNC.canal.send({type:'broadcast',event:'live',payload:p}); }catch(e){}
}
var syncVueEnvoyee=null, syncVueRecue=null, syncLive=null, syncLiveMin=null;
function syncApresRender(){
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
function syncLiveRecu(p){
  if(p.vue&&syncSuivre()&&p.vue!==vue&&!$('#ov')){ syncVueRecue=p.vue; vue=p.vue; render(); }
  if(p.saisie){
    syncLive={valeurs:p.saisie,coq:p.coq,t:Date.now()};
    clearTimeout(syncLiveMin); syncLiveMin=setTimeout(function(){ syncLive=null; dessinerLive(); },20000);
    dessinerLive();
  }
}
function dessinerLive(){
  var el=document.getElementById('synclive');
  var ids=syncLive?Object.keys(syncLive.valeurs):[];
  if(!syncLive||!ids.length){ if(el) el.remove(); return; }
  ids.forEach(function(id){ document.querySelectorAll('[data-pts="'+id+'"],[data-lb-pts="'+id+'"]').forEach(function(i){
    if(i!==document.activeElement) i.value=syncLive.valeurs[id]; }); });
  if(!el){ el=document.createElement('div'); el.id='synclive'; document.body.appendChild(el); }
  el.innerHTML='<div class="sl-t">\u{1F4F1} Saisie en direct sur l’autre appareil</div>'
    +ids.map(function(id){ var j=joueur(D,id)||{nom:'?',couleur:'#999'};
      return '<div class="sl-l" style="--c:'+j.couleur+'"><span>'+esc(j.nom)+(syncLive.coq===id?' \u{1F413}':'')+'</span><b>'+esc(String(syncLive.valeurs[id]))+'</b></div>'; }).join('');
}
setTimeout(syncDemarrer,0);
