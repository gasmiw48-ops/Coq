/* ============================================================
   LE JEU DU COQ EN LIGNE : L'ÉCRAN ET LE RÉSEAU
   Une table = une ligne Supabase (coq_salles). Chaque téléphone applique
   l'action avec le moteur, puis l'écrit avec un contrôle de version :
   si quelqu'un a joué entre-temps, on relit et on rejoue l'action.
   ============================================================ */
var SB_URL='https://wrfxpnpqlzgfxpjptiqb.supabase.co';
var SB_CLE='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndyZnhwbnBxbHpnZnhwanB0aXFiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4MDAxNzAsImV4cCI6MjExMTM3NjE3MH0.pjqia6TtqT18pt4fb1yrBXczSRRtGCrtb1r-mo1NsFg';
var SITE_PUBLIC='https://le-coq-by-wass.vercel.app';

function elParam(n){ try{ return new URLSearchParams(location.search).get(n); }catch(e){ return null; } }
function elLS(k,v){ try{ if(v===undefined) return localStorage.getItem(k); localStorage.setItem(k,v); }catch(e){ return null; } }

/* ---------- transport : Supabase ---------- */
function sbFetch(chemin,corps){
  return fetch(SB_URL+chemin,{method:corps?'POST':'GET',
    headers:{apikey:SB_CLE,Authorization:'Bearer '+SB_CLE,'Content-Type':'application/json'},
    body:corps?JSON.stringify(corps):undefined}).then(function(r){
      if(!r.ok) return r.text().then(function(t){ throw new Error(t||('HTTP '+r.status)); });
      return r.json();
    });
}
var TR_SB={
  lire:function(code){ return sbFetch('/rest/v1/coq_salles?code=eq.'+code+'&select=etat,version').then(function(l){ return l[0]||null; }); },
  creer:function(code,etat){ return sbFetch('/rest/v1/rpc/coq_creer',{p_code:code,p_etat:etat}); },
  ecrire:function(code,version,etat){ return sbFetch('/rest/v1/rpc/coq_jouer',{p_code:code,p_version:version,p_etat:etat}); },
  ecouter:function(code,cb){
    var arret=false, canal=null, direct=false, minuteur=null;
    function sonder(){
      if(arret) return;
      TR_SB.lire(code).then(function(l){ if(l) cb(l.etat,l.version); },function(){});
      minuteur=setTimeout(sonder,direct?7000:1800);
    }
    sonder();
    chargerSupabase().then(function(lib){
      if(arret||!lib) return;
      try{
        var cli=lib.createClient(SB_URL,SB_CLE);
        canal=cli.channel('salle-'+code)
          .on('postgres_changes',{event:'UPDATE',schema:'public',table:'coq_salles',filter:'code=eq.'+code},
            function(p){ if(p&&p.new) cb(p.new.etat,p.new.version); })
          .subscribe(function(st){ direct=st==='SUBSCRIBED'; EL.direct=direct; majPastilleReseau(); });
        EL.cli=cli;
      }catch(e){}
    });
    return function(){ arret=true; clearTimeout(minuteur); try{ if(canal&&EL.cli) EL.cli.removeChannel(canal); }catch(e){} };
  }
};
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
/* ---------- transport : local (tests, plusieurs onglets) ---------- */
var TR_LOCAL={
  _l:function(code){ try{ return JSON.parse(localStorage.getItem('coq:mock:'+code)); }catch(e){ return null; } },
  _e:function(code,o){ localStorage.setItem('coq:mock:'+code,JSON.stringify(o)); },
  lire:function(code){ return Promise.resolve(TR_LOCAL._l(code)); },
  creer:function(code,etat){ if(TR_LOCAL._l(code)) return Promise.resolve(false); TR_LOCAL._e(code,{etat:etat,version:1}); return Promise.resolve(true); },
  ecrire:function(code,version,etat){
    var l=TR_LOCAL._l(code); if(!l||l.version!==version) return Promise.resolve(null);
    TR_LOCAL._e(code,{etat:etat,version:version+1}); return Promise.resolve(version+1);
  },
  ecouter:function(code,cb){
    var t=setInterval(function(){ var l=TR_LOCAL._l(code); if(l) cb(l.etat,l.version); },400);
    function ev(e){ if(e.key==='coq:mock:'+code){ var l=TR_LOCAL._l(code); if(l) cb(l.etat,l.version); } }
    window.addEventListener('storage',ev);
    return function(){ clearInterval(t); window.removeEventListener('storage',ev); };
  }
};
function TR(){ return (elParam('local')||elLS('coq:el:mock')==='1')?TR_LOCAL:TR_SB; }

/* ---------- état de l'écran ---------- */
var EL={ouvert:false,code:null,etat:null,version:0,moi:null,stop:null,sel:null,envoi:false,
  depart:null,erreur:null,direct:false,vueRegles:false,dernierLog:0};
function elMoi(){
  var p=elParam('moi'); if(p) return p;
  var id=elLS('coq:el:id');
  if(!id){ id='j'+Math.random().toString(36).slice(2,10); elLS('coq:el:id',id); }
  return id;
}
function elNom(){ return elLS('coq:el:nom')||''; }
function elCode(){ var a='ABCDEFGHJKLMNPQRSTUVWXYZ', c=''; for(var i=0;i<4;i++) c+=a[Math.floor(Math.random()*a.length)]; return c; }

function ouvrirEnLigne(code){
  EL.ouvert=true; EL.moi=elMoi();
  var box=document.getElementById('enligne');
  if(!box){ box=document.createElement('div'); box.id='enligne'; document.body.appendChild(box); brancherEnLigne(box); }
  box.hidden=false; document.body.classList.add('el-actif');
  if(typeof charger3D==='function') charger3D().then(function(ok){ if(ok&&EL.ouvert) renderEL(); });
  if(code) rejoindreTable(code); else renderEL();
}
function fermerEnLigne(){
  if(EL.stop) EL.stop(); EL.stop=null; EL.code=null; EL.etat=null; EL.sel=null;
  var box=document.getElementById('enligne'); if(box){ box.hidden=true; box.innerHTML=''; }
  document.body.classList.remove('el-actif');
  EL.ouvert=false;
  try{ history.replaceState(null,'',location.pathname); }catch(e){}
}
function recevoir(etat,version){
  if(!etat||version<=EL.version) return;
  var avant=EL.etat;
  EL.etat=etat; EL.version=version;
  signaux(avant,etat);
  renderEL();
}
/* petites vibrations : c'est ton tour, coq, ta carte est collée */
function signaux(a,b){
  try{
    if(!a||!navigator.vibrate) return;
    if(b.phase==='jeu'&&b.tour===EL.moi&&a.tour!==EL.moi) navigator.vibrate(60);
    if(b.coq&&!a.coq) navigator.vibrate([80,60,80]);
  }catch(e){}
}
function connecter(code,etat,version){
  if(EL.stop) EL.stop();
  EL.code=code; EL.etat=etat; EL.version=version; EL.sel=null; EL.erreur=null;
  elLS('coq:el:derniere',code);
  try{ history.replaceState(null,'',location.pathname+'?table='+code+(elParam('local')?'&local=1':'')+(elParam('moi')?'&moi='+elParam('moi'):'')); }catch(e){}
  EL.stop=TR().ecouter(code,recevoir);
  renderEL();
}
function erreurReseau(e){
  EL.erreur='reseau';
  renderEL();
}
function creerTable(){
  var nom=elNom(); if(!nom){ toast('Écris ton prénom d’abord.'); return; }
  var code=elCode(), etat=coqNouvelEtat(code,EL.moi,nom);
  TR().creer(code,etat).then(function(ok){
    if(!ok) return creerTable();
    connecter(code,etat,1);
  },erreurReseau);
}
function rejoindreTable(code){
  code=String(code||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);
  if(code.length!==4){ toast('Le code fait 4 lettres.'); return; }
  TR().lire(code).then(function(l){
    if(!l){ toast('Aucune table « '+code+' ».'); renderEL(); return; }
    EL.code=code; EL.etat=l.etat; EL.version=l.version;
    if(coqJ(l.etat,EL.moi)) return connecter(code,l.etat,l.version);
    if(!elNom()){ EL.attenteCode=code; renderEL(); toast('Écris ton prénom puis rejoins.'); return; }
    jouer({type:'rejoindre',nom:elNom()}).then(function(ok){ if(ok) connecter(code,EL.etat,EL.version); else renderEL(); });
  },erreurReseau);
}
/* jouer une action : moteur + écriture avec contrôle de version */
function jouer(a){
  if(EL.envoi){ return new Promise(function(ok){ setTimeout(function(){ jouer(a).then(ok); },120); }); }
  EL.envoi=true;
  var essais=0;
  function tenter(){
    var r=agirCoq(EL.etat,EL.moi,a,Date.now());
    if(!r.ok){ EL.envoi=false; if(r.err) toast(r.err); renderEL(); return Promise.resolve(false); }
    return TR().ecrire(EL.code,EL.version,r.etat).then(function(v){
      if(v){ var avant=EL.etat; EL.etat=r.etat; EL.version=v; EL.envoi=false; signaux(avant,r.etat); renderEL(); return true; }
      if(++essais>5){ EL.envoi=false; toast('Le réseau est occupé, réessaie.'); return false; }
      return TR().lire(EL.code).then(function(l){ if(l){ EL.etat=l.etat; EL.version=l.version; } return tenter(); });
    },function(){ EL.envoi=false; toast('Pas de connexion : réessaie.'); return false; });
  }
  return tenter();
}

/* ---------- dessin des cartes ---------- */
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
function renderEL(){
  var box=document.getElementById('enligne'); if(!box||!EL.ouvert) return;
  var h;
  if(EL.erreur==='reseau') h=vueErreurEL();
  else if(!EL.code||!EL.etat||!coqJ(EL.etat,EL.moi)) h=vueAccueilEL();
  else if(EL.etat.phase==='salon') h=vueSalonEL();
  else h=vueTableEL();
  box.innerHTML='<div class="el-in">'+h+'</div>'+overlaysEL();
  if(typeof placerTable3D==='function') placerTable3D();
  var champ=box.querySelector('[data-el-nom]');
  if(champ) champ.oninput=function(){ elLS('coq:el:nom',champ.value.trim().slice(0,16)); };
}
function majPastilleReseau(){
  var p=document.querySelector('.el-reseau'); if(p) p.className='el-reseau'+(EL.direct?' ok':'');
}
function vueErreurEL(){
  return '<div class="el-tete"><button class="el-x" data-el-fermer>‹ Retour</button></div>'
    +'<div class="el-carte-info"><div class="el-gros">\u{1F4E1}</div><h2>Le jeu en ligne ne s’ouvre pas ici</h2>'
    +'<p>Dans Claude, la page n’a pas le droit de se connecter au serveur du jeu. Ouvre l’app sur son site :</p>'
    +'<p class="el-lien">'+SITE_PUBLIC.replace('https://','')+'</p>'
    +'<a class="el-btn prim" href="'+SITE_PUBLIC+'" target="_blank" rel="noopener">Ouvrir le site</a>'
    +'<button class="el-btn" data-el-reessayer>Réessayer</button></div>';
}
function vueAccueilEL(){
  var noms=[]; try{ noms=(D&&D.joueurs||[]).map(function(j){ return j.nom; }).slice(0,8); }catch(e){}
  var code=EL.attenteCode||elParam('table')||'';
  return '<div class="el-tete"><button class="el-x" data-el-fermer>‹ Retour</button><span class="el-titre">Jouer en ligne</span></div>'
    +'<div class="el-hero"><div class="el-coq">\u{1F413}</div><h1>Le Coq en ligne</h1>'
    +'<p>Chacun sur son téléphone, à la même table. 2 à 8 joueurs.</p></div>'
    +'<div class="el-bloc"><label class="el-lab">Ton prénom</label>'
    +'<input class="el-champ" data-el-nom maxlength="16" placeholder="Ex. Wass" value="'+esc(elNom())+'">'
    +(noms.length?'<div class="el-puces">'+noms.map(function(n){ return '<button class="el-puce" data-el-prenom="'+esc(n)+'">'+esc(n)+'</button>'; }).join('')+'</div>':'')
    +'</div>'
    +'<div class="el-bloc"><button class="el-btn prim gros" data-el-creer>➕ Créer une table</button>'
    +'<div class="el-ou">ou rejoindre avec un code</div>'
    +'<div class="el-rej"><input class="el-champ code" data-el-code maxlength="4" placeholder="ABCD" value="'+esc(code)+'" autocapitalize="characters">'
    +'<button class="el-btn" data-el-rejoindre>Rejoindre</button></div></div>'
    +(elLS('coq:el:derniere')&&!code?'<button class="el-lienbtn" data-el-retour="'+esc(elLS('coq:el:derniere'))+'">Revenir à ma dernière table ('+esc(elLS('coq:el:derniere'))+')</button>':'');
}
function lienTable(){ return SITE_PUBLIC+'/?table='+EL.code; }
function vueSalonEL(){
  var et=EL.etat, hote=et.hote===EL.moi, R=et.regles, folk=R.mode==='folklore';
  var h='<div class="el-tete"><button class="el-x" data-el-quitter>‹ Quitter</button><span class="el-titre">Table</span>'
    +'<span class="el-reseau'+(EL.direct?' ok':'')+'"></span></div>'
    +'<div class="el-codebox"><span>Code de la table</span><b>'+EL.code+'</b>'
    +'<button class="el-btn petit" data-el-partager>\u{1F4E4} Inviter</button></div>'
    +'<div class="el-bloc"><div class="el-lab">Joueurs ('+et.joueurs.length+'/8)</div><div class="el-liste">'
    +et.joueurs.map(function(j){ return '<div class="el-jr"><i style="background:'+j.coul+'"></i>'+esc(j.nom)
      +(j.id===et.hote?' <small>\u{1F451} table</small>':'')+(j.id===EL.moi?' <small>toi</small>':'')+'</div>'; }).join('')
    +'</div>'+(et.joueurs.length<2?'<p class="el-aide">Envoie le code à tes potes. Ils ouvrent l’app → Jouer en ligne → Rejoindre.</p>':'')+'</div>';
  h+='<div class="el-bloc"><div class="el-lab">Mode</div><div class="el-seg">'
    +'<button class="'+(!folk?'on':'')+'" '+(hote?'data-el-mode="classique"':'disabled')+'>\u{1F0CF} Classique</button>'
    +'<button class="'+(folk?'on':'')+'" '+(hote?'data-el-mode="folklore"':'disabled')+'>\u{1F3A1} Folklore</button></div>'
    +'<div class="el-lab" style="margin-top:14px">Éliminé à</div><div class="el-seg">'
    +[50,100,150].map(function(n){ return '<button class="'+(R.limite===n?'on':'')+'" '+(hote?'data-el-limite="'+n+'"':'disabled')+'>'+n+' pts</button>'; }).join('')+'</div>';
  if(folk){
    h+='<div class="el-folk">'
      +'<div class="el-nb"><span>Pouvoirs de partie</span>'+nbBoutons('nbPartie',R.nbPartie==null?2:R.nbPartie,0,4,hote)+'</div>'
      +'<div class="el-nb"><span>Pouvoirs de manche</span>'+nbBoutons('nbManche',R.nbManche==null?1:R.nbManche,0,3,hote)+'</div>'
      +(hote?'<button class="el-btn roue" data-el-roue>\u{1F3A1} '+(R.partie.length||R.manche.length?'Relancer la roue':'Tourner la roue')+'</button>':'')
      +listeFolk(R.partie,'partie',hote)+listeFolk(R.manche,'manche',hote)
      +'<p class="el-aide">En ligne, l’app arbitre seule : les pouvoirs « à voix haute » (silence, zorna, sultan, ambianceur) ne sont pas sur la roue.</p>'
      +'</div>';
  }
  h+='</div>';
  h+=hote?'<button class="el-btn prim gros" data-el-demarrer '+(et.joueurs.length<2?'disabled':'')+'>Lancer la partie</button>'
    :'<p class="el-attente">En attente que '+esc(coqNom(et,et.hote))+' lance la partie…</p>';
  return h;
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
    +'<span class="el-reseau'+(EL.direct?' ok':'')+'"></span></div>';
  h+=bandeauFolk(et);
  if(t3pret()){
    var moiJ3=coqJ(et,moi);
    return h+'<div class="el-3d" id="el3d"></div>'
      +'<div class="el-statut">'+statutEL(et)+'</div>'+actionsEL(et)
      +'<div class="el-moi3d" style="--jc:'+moiJ3.coul+'"><b>'+esc(moiJ3.nom)+'</b> · '+moiJ3.score+' pts'
      +(et.coq&&et.coq.par===moi?' · \u{1F413} tu as coqué':'')+(monTour?' · <em>à toi</em>':'')+'</div>'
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
        return elDos('mini'+(cibleSlot(j.id,i)?' cible':''),'data-el-slot="'+j.id+':'+i+'"'); }).join(''):'')+'</div>'
      +(badges?'<div class="el-bdgs">'+badges+'</div>':'')+'</div>';
  }).join('')+'</div>';
  /* le centre : pioche, défausse, carte tenue */
  var dessus=et.defausse.length?et.defausse[et.defausse.length-1]:null;
  h+='<div class="el-centre">'
    +'<div class="el-tas"><div class="el-tas-l">Pioche · '+et.pioche.length+'</div>'
      +elDos('tas'+(monTour&&et.etape==='debut'&&!et.pouvoir?' jouable':''),monTour&&et.etape==='debut'?'data-el-piocher':'')+'</div>'
    +'<div class="el-tas"><div class="el-tas-l">Défausse</div>'
      +(dessus?'<div class="el-def" data-k="'+dessus.u+'">'+elCarte(dessus,'tas')+'</div>':'<div class="elc vide tas"></div>')
      +(et.interdit?'<div class="el-interdit">★ collage interdit</div>':'')+'</div>'
    +(et.tenue&&monTour?'<div class="el-tas tenue"><div class="el-tas-l">Ta pioche</div>'+elCarte(et.tenue,'tas')+'</div>':'')
    +'</div>';
  h+='<div class="el-statut">'+statutEL(et)+'</div>';
  h+=actionsEL(et);
  /* ma main */
  var moiJ=coqJ(et,moi);
  h+='<div class="el-moi'+(monTour?' tour':'')+'" style="--jc:'+moiJ.coul+'">'
    +'<div class="el-jn"><b>'+esc(moiJ.nom)+' (toi)</b><span>'+moiJ.score+' pts</span>'
    +(et.coq&&et.coq.par===moi?'<span class="el-bdg coq">\u{1F413} tu as coqué</span>':'')+'</div>'
    +'<div class="el-main">'+mien.map(function(c,i){
      if(!c) return '<div class="elc vide grand"></div>';
      return elDos('grand'+(cibleSlot(moi,i)?' cible':''),'data-el-slot="'+moi+':'+i+'"')+'';
    }).join('')+'</div></div>';
  h+=journalEL(et);
  return h;
}
function bandeauFolk(et){
  if(et.regles.mode!=='folklore'||!et.folk) return '';
  var f=et.folk, moi=EL.moi, l=[];
  if(f.harissa) l.push('\u{1F336}️ Harissa : '+coqNomValeur(f.harissa)+' ×2');
  if(f.russe) l.push('\u{1F3B0} Carte maudite : '+coqNomValeur(f.russe));
  if(f.temoin&&f.temoin.valeur) l.push('\u{1F4E2} Témoin : '+coqNomValeur(f.temoin.valeur)+(f.temoin.gagnant?' ✓ '+esc(coqNom(et,f.temoin.gagnant)):''));
  if(f.feu) l.push('\u{1F525} En feu : '+esc(coqNom(et,f.feu)));
  if(f.duel) l.push('⚔️ Duel : '+esc(coqNom(et,f.duel[0]))+' / '+esc(coqNom(et,f.duel[1])));
  if(f.oeil&&f.oeil.victime) l.push('\u{1F9FF} Mauvais œil sur '+esc(coqNom(et,f.oeil.victime)));
  if(f.vendetta&&f.vendetta.cible) l.push('\u{1FA78} '+esc(coqNom(et,f.vendetta.id))+' → '+esc(coqNom(et,f.vendetta.cible)));
  if(f.pileface) l.push('\u{1FA99} '+(f.pileface==='pile'?'Pile : le gagnant −5':'Face : le dernier +5'));
  if(f.aveugle1) l.push('\u{1F3AF} Aveugle : '+esc(coqNom(et,f.aveugle1)));
  if(f.melange) l.push('\u{1F500} Mélange : '+esc(coqNom(et,f.melange)));
  /* les secrets, seulement pour celui qui les porte */
  if(f.traitre&&f.traitre.id===moi) l.push('\u{1F575}️ Tu es le traître'+(f.traitre.cible?' · cible : '+esc(coqNom(et,f.traitre.cible)):''));
  if(f.baraka&&f.baraka.id===moi) l.push('\u{1FAAC} Tu as la baraka'+(f.baraka.utilise?' (utilisée)':''));
  if(f.miroir===moi) l.push('\u{1FA9E} Tu es le miroir');
  if(!l.length) return '';
  return '<div class="el-folkbar">'+l.map(function(x){ return '<span>'+x+'</span>'; }).join('')+'</div>';
}
/* quelles cartes on peut toucher maintenant */
function cibleSlot(j,i){
  var s=EL.sel, et=EL.etat, moi=EL.moi, p=et.pouvoir;
  if(et.phase!=='jeu') return false;
  if(s&&s.mode==='coller') return true;
  if(s&&s.mode==='donner') return j===moi;
  if(et.tour===moi&&et.etape==='decider'&&!p) return j===moi;
  if(p&&p.par===moi){
    var intouch=et.coq&&et.coq.par===j&&j!==moi;
    if(p.type==='damerouge') return j===moi;
    if(p.type==='damenoire') return !intouch;
    if(p.type==='valetnoir'||p.type==='valetrouge') return !intouch&&!(s&&s.slot1&&s.slot1.j===j);
  }
  return false;
}
function nomPouvoir(t){
  return {damerouge:'Dame rouge : touche une de tes cartes pour la regarder.',
    damenoire:'Dame noire : touche n’importe quelle carte pour la regarder.',
    roinoir:'Roi noir : choisis l’adversaire qui pioche une carte de plus.',
    etoile:'Étoile : choisis le joueur qui ne jouera pas son prochain tour.',
    valetnoir:'Valet noir : touche deux cartes de deux joueurs pour les échanger.',
    valetrouge:'Valet rouge : touche deux cartes à échanger, à l’aveugle.',
    joker:'Joker : choisis la figure qu’il devient.'}[t]||'';
}
function statutEL(et){
  var moi=EL.moi, p=et.pouvoir, s=EL.sel;
  if(et.phase==='choix'){
    var c=et.choix.filter(function(x){ return !x.fait; })[0];
    return c?'Tirage du folklore : '+esc(coqNom(et,c.par))+' fait son choix…':'';
  }
  if(et.phase==='depart'){
    var att=coqActifs(et).filter(function(id){ return !et.prets[id]; });
    return et.prets[moi]?'En attente de '+att.map(function(id){ return esc(coqNom(et,id)); }).join(', ')+'…':'Regarde tes cartes de départ.';
  }
  if(et.phase!=='jeu') return '';
  if(s&&s.mode==='coller') return '✋ Touche la carte à coller (la tienne, ou celle d’un adversaire).';
  if(s&&s.mode==='donner') return 'Touche une de tes cartes à lui donner en échange.';
  if(p&&p.par===moi){
    if(p.type.indexOf('valet')===0&&s&&s.slot1) return 'Touche la deuxième carte, chez un autre joueur.';
    return nomPouvoir(p.type);
  }
  if(p) return esc(coqNom(et,p.par))+' utilise '+({joker:'un joker',etoile:'une étoile',roinoir:'le roi noir',damenoire:'la dame noire',damerouge:'la dame rouge',valetnoir:'le valet noir',valetrouge:'le valet rouge'}[p.type]||'un pouvoir')+'…';
  var coqTxt=et.coq?' · \u{1F413} '+esc(coqNom(et,et.coq.par))+' a coqué, dernier tour':'';
  if(et.tour===moi){
    if(et.etape==='debut') return '<b>À toi de jouer.</b> Pioche'+(et.coq?'':', ou toque sur la table pour coquer')+'.'+coqTxt;
    if(et.etape==='decider') return '<b>Jette ta pioche</b> ou touche une de tes cartes pour l’échanger.'+coqTxt;
  }
  return 'C’est à <b>'+esc(coqNom(et,et.tour))+'</b> de jouer.'+coqTxt;
}
function actionsEL(et){
  var moi=EL.moi, p=et.pouvoir, b=[];
  if(et.phase!=='jeu') return '';
  if(p&&p.par===moi){
    if(p.type==='joker'){
      b.push('<div class="el-figs">'+[['V','n','Valet noir'],['V','r','Valet rouge'],['D','n','Dame noire'],['D','r','Dame rouge'],['R','n','Roi noir'],['R','r','Roi rouge']]
        .map(function(f){ return '<button class="el-fig '+(f[1]==='r'?'rouge':'noir')+'" data-el-fig="'+f[0]+f[1]+'">'+f[2]+'</button>'; }).join('')+'</div>');
    }
    if(p.type==='roinoir'||p.type==='etoile'){
      b.push('<div class="el-figs">'+coqActifs(et).filter(function(id){ return (p.type==='etoile'||id!==moi)&&!(et.coq&&et.coq.par===id); })
        .map(function(id){ return '<button class="el-fig" data-el-cible="'+id+'">'+esc(coqNom(et,id))+'</button>'; }).join('')+'</div>');
    }
    b.push('<button class="el-btn petit" data-el-passer>Ne pas utiliser</button>');
    return '<div class="el-actions">'+b.join('')+'</div>';
  }
  if(et.tour===moi&&!p){
    if(et.etape==='debut'){
      if(!et.coq) b.push('<button class="el-btn coq" data-el-coquer>\u{1F44A} Toc toc : coquer</button>');
      b.push('<button class="el-btn prim" data-el-piocher>Piocher</button>');
    }
    if(et.etape==='decider') b.push('<button class="el-btn prim" data-el-jeter>Jeter ma pioche</button>');
  }
  if(!p&&et.defausse.length&&!et.interdit){
    var on=EL.sel&&(EL.sel.mode==='coller'||EL.sel.mode==='donner');
    b.push('<button class="el-btn colle'+(on?' on':'')+'" data-el-coller>'+(on?'Annuler':'✋ Coller')+'</button>');
  }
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
  if(EL.vueRegles) return fenetreEL('<h2>\u{1F3A1} Les pouvoirs</h2>'+listeFolk(et.regles.partie,'partie',false)
    +listeFolk(et.folk?et.folk.manche:et.regles.manche,'manche',false)+'<button class="el-btn prim" data-el-fermerfolk>Fermer</button>');
  /* une carte regardée (dame, valet noir) */
  if(et.vus&&et.vus[moi]) return fenetreEL('<div class="el-lab">Tu regardes '
    +(et.vus[moi][0].j===moi?'ta carte n°'+(et.vus[moi][0].i+1):'la carte n°'+(et.vus[moi][0].i+1)+' de '+esc(coqNom(et,et.vus[moi][0].j)))+'</div>'
    +'<div class="el-vue">'+et.vus[moi].map(function(v){ return elCarte(v.c,'xl'); }).join('')+'</div>'
    +'<p class="el-aide">Retiens-la : tu n’auras plus le droit de la revoir.</p>'
    +'<button class="el-btn prim" data-el-vu>C’est retenu</button>','vue');
  if(et.phase==='choix'){
    var c=et.choix.filter(function(x){ return x.par===moi&&!x.fait; })[0];
    if(c) return fenetreEL(choixEL(et,c),'folk');
  }
  if(et.phase==='depart'&&!et.prets[moi]) return fenetreEL(departEL(et),'depart');
  if(et.phase==='bilan'||et.phase==='finpartie') return fenetreEL(bilanEL(et),'bilan');
  return '';
}
function fenetreEL(contenu,cls){ return '<div class="el-fen '+(cls||'')+'"><div class="el-fen-in">'+contenu+'</div></div>'; }
function choixEL(et,c){
  var r=elRegle(c.type), autres=coqActifs(et).filter(function(id){ return id!==EL.moi; });
  var t='<div class="el-gros">'+r.emo+'</div><h2>'+esc(r.nom)+'</h2><p>'+esc(r.regle)+'</p>';
  if(c.type==='traitre') t+='<p class="el-secret">Personne ne voit ton choix.</p>';
  if(c.type==='temoin') return t+'<div class="el-figs">'+['A','2','3','4','5','6','7','8','9','10','V','D','R','J','E']
    .map(function(v){ return '<button class="el-fig" data-el-valeur="'+v+'">'+coqNomValeur(v)+'</button>'; }).join('')+'</div>';
  return t+'<div class="el-figs">'+autres.map(function(id){ return '<button class="el-fig" data-el-choix="'+id+'">'+esc(coqNom(et,id))+'</button>'; }).join('')+'</div>';
}
function departEL(et){
  var n=coqNbVues(et,EL.moi), m=et.mains[EL.moi]||[];
  if(!n) return '<div class="el-gros">\u{1F576}️</div><h2>À l’aveugle</h2><p>Cette manche, tu ne regardes aucune de tes cartes.</p>'
    +'<button class="el-btn prim" data-el-pret>Compris</button>';
  var vu=EL.depart===et.manche;
  var t='<h2>Tes cartes de départ</h2><p>Tu as '+m.length+' cartes. Tu regardes les '+n+' premières, une seule fois.'
    +(et.folk&&et.folk.melange===EL.moi?' <b>Grand mélange :</b> ensuite, ta main sera mélangée.':'')+'</p>'
    +'<div class="el-vue">'+m.map(function(c,i){ return i<n&&vu?elCarte(c,'xl'):elDos('xl'); }).join('')+'</div>';
  return t+(vu?'<button class="el-btn prim" data-el-pret>C’est mémorisé</button>'
    :'<button class="el-btn prim" data-el-voir>\u{1F440} Voir mes '+n+' cartes</button>');
}
function bilanEL(et){
  var b=et.bilan||{}, fin=et.phase==='finpartie';
  var ids=Object.keys(b.totaux||{}).sort(function(x,y){ return (b.scores[x]-b.scores[y]); });
  var t=fin?'<div class="el-gros">\u{1F3C6}</div><h2>'+esc(coqNom(et,et.gagnant))+' gagne la partie !</h2>'
    :'<h2>Fin de la manche '+et.manche+'</h2>';
  t+='<div class="el-bil">'+ids.map(function(id){
    var j=coqJ(et,id);
    return '<div class="el-bl'+(b.gagnants&&b.gagnants.indexOf(id)>=0?' gagne':'')+'"><div class="el-bl-h"><b style="color:'+j.coul+'">'+esc(j.nom)+'</b>'
      +(b.coq===id?'<span>\u{1F413} '+(b.coqOk?'coq réussi':'coq raté')+'</span>':'')
      +'<span class="el-bl-s">'+(b.scores[id]>0?'+':'')+b.scores[id]+' → <b>'+j.score+'</b>'+(j.elimine?' \u{1F480}':'')+'</span></div>'
      +'<div class="el-bl-m">'+(b.mains[id]||[]).map(function(c){ return c?elCarte(c,'mini'):''; }).join('')
      +'<span class="el-tot">= '+b.totaux[id]+'</span></div></div>';
  }).join('')+'</div>';
  if(b.notes&&b.notes.length) t+='<div class="el-notes">'+b.notes.map(function(n){ return '<div>'+esc(n)+'</div>'; }).join('')+'</div>';
  t+=fin?'<button class="el-btn prim" data-el-rejouer>Rejouer à cette table</button><button class="el-btn" data-el-quitter>Quitter</button>'
    :'<button class="el-btn prim" data-el-suivante>Manche suivante</button>';
  return t;
}

/* ---------- les gestes ---------- */
function brancherEnLigne(box){
  box.addEventListener('click',function(e){
    var t=e.target.closest('button,[data-el-slot],[data-el-piocher]'); if(!t||!box.contains(t)) return;
    var d=t.dataset, et=EL.etat;
    if(d.elFermer!==undefined){ fermerEnLigne(); return; }
    if(d.elQuitter!==undefined){
      if(et&&et.phase==='salon') jouer({type:'quitterSalon'});
      elLS('coq:el:derniere',EL.code||''); fermerEnLigne(); return;
    }
    if(d.elReessayer!==undefined){ EL.erreur=null; renderEL(); return; }
    if(d.elPrenom){ elLS('coq:el:nom',d.elPrenom); renderEL(); return; }
    if(d.elCreer!==undefined){ creerTable(); return; }
    if(d.elRejoindre!==undefined){ var ch=box.querySelector('[data-el-code]'); rejoindreTable(ch&&ch.value); return; }
    if(d.elRetour){ rejoindreTable(d.elRetour); return; }
    if(d.elPartager!==undefined){ partagerTable(); return; }
    if(d.elMode){ jouer({type:'regles',regles:{mode:d.elMode}}); return; }
    if(d.elLimite){ jouer({type:'regles',regles:{limite:Number(d.elLimite)}}); return; }
    if(d.elNb){ var R=et.regles, cle=d.elNb, v=(R[cle]==null?(cle==='nbPartie'?2:1):R[cle])+Number(d.d), o={}; o[cle]=v; jouer({type:'regles',regles:o}); return; }
    if(d.elRoue!==undefined){ jouer({type:'roue'}); return; }
    if(d.elRetirer){ var q=d.elRetirer.split(':'), l=et.regles[q[0]].filter(function(k){ return k!==q[1]; }), o2={}; o2[q[0]]=l; jouer({type:'regles',regles:o2}); return; }
    if(d.elDemarrer!==undefined){ jouer({type:'demarrer'}); return; }
    if(d.elVoirfolk!==undefined){ EL.vueRegles=true; renderEL(); return; }
    if(d.elFermerfolk!==undefined){ EL.vueRegles=false; renderEL(); return; }
    if(d.elVoir!==undefined){ EL.depart=et.manche; renderEL(); return; }
    if(d.elPret!==undefined){ EL.depart=null; jouer({type:'pret'}); return; }
    if(d.elValeur){ jouer({type:'choisir',valeur:d.elValeur}); return; }
    if(d.elChoix){ jouer({type:'choisir',cible:d.elChoix}); return; }
    if(d.elCoquer!==undefined){ jouer({type:'coquer'}); return; }
    if(d.elPiocher!==undefined){ jouer({type:'piocher'}); return; }
    if(d.elJeter!==undefined){ jouer({type:'jeter'}); return; }
    if(d.elPasser!==undefined){ EL.sel=null; jouer({type:'pouvoir',passer:true}); return; }
    if(d.elFig){ jouer({type:'pouvoir',figure:{r:d.elFig[0],c:d.elFig[1]}}); return; }
    if(d.elCible){ jouer({type:'pouvoir',cible:d.elCible}); return; }
    if(d.elVu!==undefined){ jouer({type:'vu'}); return; }
    if(d.elColler!==undefined){ EL.sel=EL.sel&&(EL.sel.mode==='coller'||EL.sel.mode==='donner')?null:{mode:'coller'}; renderEL(); return; }
    if(d.elSuivante!==undefined){ jouer({type:'suivante'}); return; }
    if(d.elRejouer!==undefined){ jouer({type:'rejouer'}); return; }
    if(d.elSlot){ toucherSlot(d.elSlot); return; }
  });
  box.addEventListener('keydown',function(e){
    if(e.key==='Enter'&&e.target.matches('[data-el-code]')) rejoindreTable(e.target.value);
  });
}
function toucherSlot(ref){
  var et=EL.etat, moi=EL.moi, q=ref.split(':'), slot={j:q[0],i:Number(q[1])}, s=EL.sel, p=et.pouvoir;
  if(s&&s.mode==='coller'){
    if(slot.j===moi){ EL.sel=null; jouer({type:'coller',slot:slot}); }
    else { EL.sel={mode:'donner',slot:slot}; renderEL(); }
    return;
  }
  if(s&&s.mode==='donner'){
    if(slot.j!==moi) return;
    var cible=s.slot; EL.sel=null; jouer({type:'coller',slot:cible,donner:slot.i}); return;
  }
  if(p&&p.par===moi){
    if(p.type==='damerouge'||p.type==='damenoire'){ jouer({type:'pouvoir',slot:slot}); return; }
    if(p.type==='valetnoir'||p.type==='valetrouge'){
      if(!s||!s.slot1){ EL.sel={mode:'valet',slot1:slot}; renderEL(); return; }
      var s1=s.slot1; EL.sel=null; jouer({type:'pouvoir',slot1:s1,slot2:slot}); return;
    }
    return;
  }
  if(et.tour===moi&&et.etape==='decider'&&slot.j===moi){ jouer({type:'echanger',i:slot.i}); return; }
}
function partagerTable(){
  var url=lienTable(), txt='Viens jouer au Coq ! Table '+EL.code+' : '+url;
  if(navigator.share){ navigator.share({title:'Le Coq',text:txt,url:url}).catch(function(){}); return; }
  try{ navigator.clipboard.writeText(txt).then(function(){ toast('Lien copié : envoie-le à tes potes.'); },function(){ toast('Code : '+EL.code); }); }
  catch(e){ toast('Code : '+EL.code); }
}
/* ouverture directe par un lien ?table=ABCD */
function enLigneAuDemarrage(){
  var c=elParam('table'); if(!c) return false;
  setTimeout(function(){ ouvrirEnLigne(c); },60);
  return true;
}
