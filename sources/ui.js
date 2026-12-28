/* ============================================================
   APPLICATION
   ============================================================ */
var CLE='coq:championnat:v2';
var D=null, vue='menu', plie={}, duelA=null, duelB=null;

function charger(){
  try{
    var brut=localStorage.getItem(CLE);
    if(brut){ var d=JSON.parse(brut); if(d&&d.joueurs&&d.journees) return migrer(d); }
    var v1=localStorage.getItem('coq:championnat:v1');
    if(v1){ var o=JSON.parse(v1); if(o&&o.joueurs&&o.journees) return migrer(o); }
  }catch(e){}
  return migrer(neuf());
}
function migrer(d){
  var n=neuf();
  d.v=2;
  if(d.limite===undefined) d.limite=n.limite;
  if(d.journeesPrevues===undefined) d.journeesPrevues=n.journeesPrevues;
  if(d.enCours===undefined) d.enCours=null;
  if(d.playoffs===undefined) d.playoffs=null;
  if(d.bonus===undefined) d.bonus=n.bonus;
  if(d.folklore===undefined) d.folklore={partie:null,historique:[],regles:[]};
  if(!d.id) d.id=uid();
  if(!d.cree) d.cree=Date.now();
  if(!d.maj) d.maj=d.cree;
  if(!Array.isArray(d.tournois)) d.tournois=[];
  d.journees.forEach(function(jr){ if(!jr.tires) jr.tires=[]; if(!Array.isArray(jr.photos)) jr.photos=[]; });
  d.journees.forEach(function(jr){
    jr.parties.forEach(function(p){
      if(!p.manches) p.manches=[];
      if(!p.elimines) p.elimines=[];
      if(!p.scores) p.scores={};
      if(p.live===undefined) p.live=false;
    });
  });
  return d;
}
/* La date de mise à jour ne bouge que si le contenu a changé : c'est elle
   qui départage deux appareils, elle ne doit pas avancer pour rien. */
var dernierEtat=null;
function corpsSansDate(){
  var m=D.maj; D.maj=0;
  var c=JSON.stringify(D);
  D.maj=m; return c;
}
function sauver(){
  try{ if(typeof profilsApresSauver==='function') profilsApresSauver(); }catch(e){}
  try{ if(typeof majPouvoirsPerso==='function') majPouvoirsPerso(); }catch(e){}
  if(!D.id) D.id=uid();
  if(typeof bandePossible==='function'&&bandePossible()) D.bande=bandeCode();
  xpApresSauver();
  var corps;
  try{ corps=corpsSansDate(); }catch(e){ return; }
  if(corps===dernierEtat) return;
  dernierEtat=corps;
  D.maj=Date.now();
  try{ localStorage.setItem(CLE,JSON.stringify(D)); }
  catch(e){ toast('Sauvegarde impossible — pense à exporter.'); return; }
  instantane(false);
  majIndex();
  nuagePlanifier();
  syncPlanifier();
  bkpPlanifier();
}
/* écrit localement une version reçue, sans changer sa date ni la renvoyer */
function ecrireLocal(){
  xpApresSauver();
  try{ dernierEtat=corpsSansDate(); localStorage.setItem(CLE,JSON.stringify(D)); }catch(e){}
  majIndex();
}

/* ---------- utilitaires d'affichage ---------- */
var $=function(s){ return document.querySelector(s); };
var $$=function(s){ return Array.prototype.slice.call(document.querySelectorAll(s)); };
function esc(s){ return String(s).replace(/[&<>"']/g,function(c){
  return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function ini(n){ return (n||'?').trim().charAt(0).toUpperCase(); }
function av(j,t){ t=t||30;
  return '<span class="av" style="background:'+j.couleur+';width:'+t+'px;height:'+t+'px;'
    +'font-size:'+Math.round(t*.42)+'px">'+esc(ini(j.nom))+'</span>'; }
function dateCourte(ts){
  return new Date(ts).toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
}
function toast(m,type){
  var e=document.createElement('div');
  e.className='toast'+(type?' '+type:'');
  e.textContent=m;
  $('#toasts').appendChild(e);
  setTimeout(function(){ e.classList.add('part'); setTimeout(function(){ e.remove(); },320); },2600);
}
/* ============================================================
   SONS ET VIBRATIONS
   Tout est synthétisé : aucun fichier à charger, rien à télécharger.
   Le navigateur n'autorise le son qu'après un premier geste de l'utilisateur,
   d'où le réveil différé du contexte audio.
   ============================================================ */
var audio=null, sonOk=true, sonPret=false;

function chargerPrefsSon(){
  try{
    var v=localStorage.getItem('coq:son');
    if(v!==null) sonOk=(v==='1');
  }catch(e){}
}
function reglerSon(actif){
  sonOk=!!actif;
  try{ localStorage.setItem('coq:son',sonOk?'1':'0'); }catch(e){}
  if(sonOk){ reveillerAudio(); jouerSon('clic'); }
}
function reveillerAudio(){
  if(sonPret) return;
  try{
    var AC=window.AudioContext||window.webkitAudioContext;
    if(!AC) return;
    audio=new AC();
    if(audio.state==='suspended') audio.resume();
    sonPret=true;
  }catch(e){ audio=null; }
}

/* un coup frappé sur une porte en bois : un choc grave, le bois qui résonne
   et le claquement des phalanges */
function coupPorte(retard,force){
  if(!audio) return;
  try{
    var t=audio.currentTime+(retard||0), f=force||1;
    /* le choc grave */
    var o=audio.createOscillator(), g=audio.createGain();
    o.type='sine';
    o.frequency.setValueAtTime(150,t);
    o.frequency.exponentialRampToValueAtTime(62,t+0.11);
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(0.75*f,t+0.004);
    g.gain.exponentialRampToValueAtTime(0.0001,t+0.16);
    o.connect(g); g.connect(audio.destination);
    o.start(t); o.stop(t+0.18);
    /* le bois qui résonne : un souffle filtré */
    var n=Math.floor(audio.sampleRate*0.07);
    var buf=audio.createBuffer(1,n,audio.sampleRate), d=buf.getChannelData(0);
    for(var i=0;i<n;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3);
    var src=audio.createBufferSource(), bp=audio.createBiquadFilter(), g2=audio.createGain();
    src.buffer=buf; bp.type='bandpass'; bp.frequency.value=520; bp.Q.value=1.6;
    g2.gain.setValueAtTime(0.9*f,t);
    src.connect(bp); bp.connect(g2); g2.connect(audio.destination);
    src.start(t);
    /* le claquement */
    var o2=audio.createOscillator(), g3=audio.createGain();
    o2.type='triangle'; o2.frequency.setValueAtTime(1900,t);
    g3.gain.setValueAtTime(0.08*f,t);
    g3.gain.exponentialRampToValueAtTime(0.0001,t+0.018);
    o2.connect(g3); g3.connect(audio.destination);
    o2.start(t); o2.stop(t+0.03);
  }catch(e){}
}

/* une note simple : fréquence, durée, forme d'onde, volume */
function note(freq,duree,forme,vol,retard){
  if(!audio) return;
  try{
    var t=audio.currentTime+(retard||0);
    var o=audio.createOscillator(), g=audio.createGain();
    o.type=forme||'sine';
    o.frequency.setValueAtTime(freq,t);
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(vol||0.14,t+0.012);
    g.gain.exponentialRampToValueAtTime(0.0001,t+duree);
    o.connect(g); g.connect(audio.destination);
    o.start(t); o.stop(t+duree+0.02);
  }catch(e){}
}
/* une note qui glisse d'une fréquence à l'autre */
function glisse(de,vers,duree,forme,vol,retard){
  if(!audio) return;
  try{
    var t=audio.currentTime+(retard||0);
    var o=audio.createOscillator(), g=audio.createGain();
    o.type=forme||'sine';
    o.frequency.setValueAtTime(de,t);
    o.frequency.exponentialRampToValueAtTime(Math.max(1,vers),t+duree);
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(vol||0.13,t+0.015);
    g.gain.exponentialRampToValueAtTime(0.0001,t+duree);
    o.connect(g); g.connect(audio.destination);
    o.start(t); o.stop(t+duree+0.02);
  }catch(e){}
}
/* un bruit court, pour les impacts */
function souffle(duree,vol,retard){
  if(!audio) return;
  try{
    var n=Math.floor(audio.sampleRate*duree);
    var buf=audio.createBuffer(1,n,audio.sampleRate);
    var dat=buf.getChannelData(0);
    for(var i=0;i<n;i++) dat[i]=(Math.random()*2-1)*(1-i/n);
    var src=audio.createBufferSource(), g=audio.createGain();
    src.buffer=buf;
    g.gain.setValueAtTime(vol||0.09,audio.currentTime+(retard||0));
    src.connect(g); g.connect(audio.destination);
    src.start(audio.currentTime+(retard||0));
  }catch(e){}
}

var SONS={
  clic:       function(){ note(620,0.05,'triangle',0.07); },
  choix:      function(){ note(760,0.07,'triangle',0.09); note(1040,0.06,'sine',0.05,0.05); },
  de:         function(){ souffle(0.09,0.07); note(240,0.06,'square',0.05); },
  deFin:      function(){ note(520,0.09,'triangle',0.11);
                          note(780,0.14,'triangle',0.09,0.08); },
  manche:     function(){ note(440,0.08,'sine',0.1); note(660,0.11,'sine',0.08,0.07); },
  coqOk:      function(){ [660,880,1170].forEach(function(f,i){
                            note(f,0.13,'triangle',0.1,i*0.07); }); },
  coqRate:    function(){ glisse(400,150,0.3,'sawtooth',0.1); },
  elimine:    function(){ glisse(300,90,0.45,'sawtooth',0.12); souffle(0.14,0.07,0.05); },
  victoire:   function(){ [523,659,784,1047].forEach(function(f,i){
                            note(f,0.3,'triangle',0.12,i*0.11); });
                          note(1568,0.5,'sine',0.07,0.46); },
  roueTick:   function(){ note(1200,0.025,'square',0.045); },
  toc:        function(){ [0,0.19,0.38].forEach(function(t,k){ coupPorte(t,k===2?1.15:1); }); },
  roueFin:    function(){ [392,523,659,880].forEach(function(f,i){
                            note(f,0.26,'triangle',0.11,i*0.085); });
                          souffle(0.2,0.06); },
  badge:      function(){ [784,988,1319].forEach(function(f,i){
                            note(f,0.22,'sine',0.11,i*0.09); }); },
  arbTic:     function(){ note(1180,0.08,'square',0.07); },
  /* le chrono sonne, le coq toque : deux bruits qu'on ne confond pas */
  arbTour:    function(){ note(1568,0.95,'sine',0.17); note(3420,0.55,'sine',0.07); note(5800,0.25,'sine',0.03); },
  arbFin:     function(){ [523,659,784,1047].forEach(function(f,i){ note(f,0.3,'triangle',0.14,i*0.12); }); note(1047,0.7,'sine',0.12,0.5); },
  cocorico:   function(){ [0,0.16,0.32].forEach(function(t){ note(165,0.09,'triangle',0.36,t); note(410,0.05,'triangle',0.16,t); }); [['sawtooth',0.03],['triangle',0.1]].forEach(function(o){ glisse(470,600,0.12,o[0],o[1],0.62); glisse(560,690,0.12,o[0],o[1],0.79); glisse(640,1040,0.2,o[0],o[1],0.96); glisse(1040,960,0.34,o[0],o[1],1.16); glisse(960,520,0.34,o[0],o[1]*0.8,1.5); }); },
  erreur:     function(){ note(190,0.16,'square',0.09);
                          note(150,0.2,'square',0.08,0.1); }
};

function jouerSon(nom){
  if(typeof sonAilleurs==='function'&&sonAilleurs()){ syncDiffuser({son:nom}); return; }
  if(!sonOk) return;
  reveillerAudio();
  if(!audio||!SONS[nom]) return;
  if(audio.state==='suspended'){ try{ audio.resume(); }catch(e){} }
  /* ce que l'app joue elle-même ne compte pas comme un signal */
  if(typeof OR!=='undefined'&&OR.etat==='ecoute') OR.sourd=Math.max(OR.sourd,Date.now()+({arbTour:380,arbFin:900,cocorico:1900,arbTic:90}[nom]||160));
  try{ SONS[nom](); }catch(e){}
}

/* ---------- vibrations ---------- */
var MOTIFS={
  clic:12, choix:18, de:[0,22,40,22], manche:26,
  coqOk:[0,30,50,30], coqRate:[0,70], elimine:[0,55,70,55],
  victoire:[0,40,60,40,60,110], badge:[0,28,45,28,45,70],
  erreur:[0,90], roue:[0,14,30,14]
};
function vibrer(motif){
  try{
    if(!navigator.vibrate) return;
    var m=(typeof motif==='string')?MOTIFS[motif]:motif;
    navigator.vibrate(m||14);
  }catch(e){}
}
/* le geste qui accompagne : un son et une vibration assortis */
function retour(nom){
  jouerSon(nom);
  vibrer(MOTIFS[nom]!==undefined?nom:'clic');
}

var ICONES={
  menu:'<rect x="3.5" y="3.5" width="7.5" height="7.5" rx="2.2"/>'
        +'<rect x="13" y="3.5" width="7.5" height="7.5" rx="2.2"/>'
        +'<rect x="3.5" y="13" width="7.5" height="7.5" rx="2.2"/>'
        +'<rect x="13" y="13" width="7.5" height="7.5" rx="2.2"/>',
  partie:'<path d="M4 7a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/>'
        +'<path d="M16 8l3 1a2 2 0 0 1 1.3 2.5l-2.4 7.2"/>',
  classement:'<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v1a3 3 0 0 0 3 3"/>'
        +'<path d="M17 6h3v1a3 3 0 0 1-3 3"/><path d="M12 14v4M9 21h6"/>',
  journees:'<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  stats:'<path d="M5 20V11M12 20V4M19 20v-6"/>',
  profils:'<circle cx="12" cy="8.5" r="3.8"/>'
        +'<path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
  folklore:'<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M3.5 12h17"/>'
        +'<path d="M6 6l12 12M18 6L6 18"/><circle cx="12" cy="12" r="2.2"/>',
  libre:'<rect x="3" y="6" width="10" height="14" rx="2" transform="rotate(-10 8 13)"/>'
        +'<rect x="10" y="4" width="10" height="14" rx="2" transform="rotate(8 15 11)"/>',
  guide:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5z"/>'
        +'<path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5z"/>',
  reglages:'<circle cx="12" cy="12" r="3.2"/>'
        +'<path d="M12 3v2.2M12 18.8V21M21 12h-2.2M5.2 12H3M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6M18.4 18.4l-1.6-1.6M7.2 7.2L5.6 5.6"/>'
};
function ico(n,t){
  return '<svg viewBox="0 0 24 24" width="'+(t||23)+'" height="'+(t||23)+'" fill="none" '
    +'stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'
    +ICONES[n]+'</svg>';
}

/* ============================================================
   LE TIRAGE AU SORT
   Deux rôles à désigner avant chaque partie : qui commence, qui distribue.
   (« Qui note » est parti le 28 décembre, à la demande de Wass.) Pour chacun, les noms
   défilent comme dans une machine à sous, ralentissent, et l'un d'eux
   s'arrête dans la fenêtre. Un joueur déjà tiré dans la journée ne
   peut pas l'être de nouveau, pour que chacun y passe à son tour.
   ============================================================ */
var ROLES=[
  {cle:'commence', emoji:'▶️', titre:'Qui commence',
   sous:'Il ouvre la partie.'},
  {cle:'distribue',emoji:'\u{1F0CF}', titre:'Qui distribue',
   sous:'Il mélange et distribue pendant toute la partie.'}
];
/* les parties d'avant le 28 décembre gardent celui qui notait sur leur fiche */
var ROLES_FICHE=ROLES.concat({cle:'note',emoji:'\u{1F4F1}',titre:'Qui note',sous:''});
var tirage=null;
var RANGEE=64;          /* hauteur d'un nom dans la fenêtre, en px */
var DUREE_TIRAGE=3400;  /* durée du défilement, en ms */
/* animations rapides : réglage par appareil */
function rapide(){ try{ return localStorage.getItem('coq:rapide')==='1'; }catch(e){ return false; } }
function dureeTirage(){ return rapide()?1300:DUREE_TIRAGE; }
function dureeRoue(){ return rapide()?1600:4000; }
function delaiRoue(){ return rapide()?120:330; }

/* Qui peut encore être tiré : un joueur déjà désigné dans la journée passe
   son tour, pour que chacun ait un rôle avant qu'on recommence un tour complet. */
/* Tout le monde peut être tiré pour n'importe quel rôle, plusieurs fois.
   Seule exception, en championnat : celui qui a tenu un rôle à la partie 1
   ne peut pas être tiré pour ce même rôle à la partie 2.
   En folklore, chaque partie est unique : aucune exclusion. */
function eligibles(t){
  var role=t.liste[t.i], ex=(role&&t.exclusRole&&t.exclusRole[role.cle])||[];
  var e=t.joueurs.filter(function(id){ return ex.indexOf(id)<0; });
  if(!e.length) e=t.joueurs.slice();
  return {liste:e,relance:false,doffice:e.length===1,exclus:ex};
}
function auHasard(liste){ return liste[Math.floor(Math.random()*liste.length)]; }
/* tirage pondéré : poids(x) donne la chance relative de chaque élément */
function auHasardPondere(liste,poids){
  var w=liste.map(function(x){ return Math.max(0.0001,poids(x)); }), tot=w.reduce(function(a,b){ return a+b; },0);
  var r=Math.random()*tot;
  for(var i=0;i<liste.length;i++){ r-=w[i]; if(r<=0) return liste[i]; }
  return liste[liste.length-1];
}

/* Qui commence n'est tiré qu'à la partie 1 : à la partie 2, c'est le
   vainqueur de la partie 1 qui ouvre. Qui distribue est toujours tiré. */
/* En folklore, pas de journée : les deux rôles sont toujours tirés. */
function demarrerTiragesFolk(ids,suite){
  var F=folkloreEtat();
  var deja=(F.tires||[]).filter(function(id){ return ids.indexOf(id)>=0; });
  tirage={i:0,roles:{},liste:ROLES.slice(),auto:[],joueurs:ids.slice(),exclus:deja,tires:[],exclusRole:{},
          choisi:null,anim:false,fini:false,folk:true,suite:suite};
}
function demarrerTirages(ids){
  var c=prochainCreneau(D);
  var ouvreur=vainqueurPartie1(D,c.journee,c.partie,ids);
  var roles=ouvreur?{commence:ouvreur}:{};
  var liste=ROLES.filter(function(r){ return !roles[r.cle]; });
  /* ceux qui ont déjà décroché un rôle plus tôt dans la journée */
  var deja=(c.journee.tires||[]).filter(function(id){ return ids.indexOf(id)>=0; });
  /* qui a déjà tenu chaque rôle dans une autre partie de la journée */
  var exclusRole={};
  (c.journee.parties||[]).forEach(function(p){
    if(p===c.partie||!p.roles) return;
    Object.keys(p.roles).forEach(function(k){
      (exclusRole[k]=exclusRole[k]||[]).push(p.roles[k]); });
  });
  tirage={i:0,roles:roles,liste:liste,auto:ouvreur?['commence']:[],
          joueurs:ids.slice(),exclus:deja,tires:[],exclusRole:exclusRole,
          choisi:null,anim:false,fini:false};
}

/* ---------- la fenêtre de la machine ---------- */
function rangeeNom(id,cls){
  var j=joueur(D,id);
  return '<div class="sl-r'+(cls?' '+cls:'')+'" style="--c:'+j.couleur+'">'
    +av(j,34)+'<span>'+esc(j.nom)+'</span></div>';
}
/* trois rangées visibles, celle du milieu est la bonne */
function fenetre(rangees,decalage,etat,id){
  return '<div class="slot'+(etat?' '+etat:'')+'">'
    +'<div class="sl-fen"><div class="sl-bande" id="'+(id||'bande')+'" '
    +'style="transform:translateY('+(-decalage*RANGEE)+'px)">'+rangees+'</div></div>'
    +'<div class="sl-viseur"></div>'
    +'<div class="sl-ampoules">'+new Array(13).join('<i></i>')+'</div>'
    +'</div>';
}
/* au repos : les candidats, le premier dans le viseur */
function fenetreRepos(liste,rendu){
  var rg=rendu||rangeeNom;
  var r=liste.slice();
  while(r.length<3) r=r.concat(liste);
  var html=r.map(function(id){ return rg(id); }).join('');
  return fenetre(html,0,'repos');
}
/* une fois tiré : le gagnant au centre, entouré de deux autres */
function fenetreResultat(id,liste,rendu){
  var rg=rendu||rangeeNom;
  var autres=liste.filter(function(x){ return x!==id; });
  if(!autres.length) autres=[id];
  var avant=autres[0], apres=autres[1%autres.length];
  return fenetre(rg(avant,'pale')+rg(id,'elu')+rg(apres,'pale'),0,'fini');
}

/* La bande qui défile : des noms au hasard, sans deux identiques à la suite,
   et le gagnant en avant-dernière position (il en faut un en dessous). */
function bandeTirage(liste,gagnant,n){
  /* on part du gagnant et on remonte : chaque nom diffère de celui
     qui le suit, jusque devant le viseur */
  var b=[gagnant], suivant=gagnant;
  for(var k=0;k<n;k++){
    var pool=liste.length>1?liste.filter(function(x){ return x!==suivant; }):liste;
    var x=auHasard(pool); b.unshift(x); suivant=x;
  }
  var apres=liste.length>1?auHasard(liste.filter(function(x){ return x!==gagnant; })):gagnant;
  b.push(apres);
  return b;
}

function animerTirage(liste,gagnant,fini,rendu,opts){
  opts=opts||{};
  var rg=rendu||rangeeNom, DUREE=opts.duree?(rapide()?Math.round(opts.duree*0.38):opts.duree):dureeTirage(), mini=!!opts.mini;
  var bande=document.getElementById(opts.id||'bande');
  var slot=bande&&bande.closest?bande.closest('.slot'):null;
  if(!bande){ fini(); return; }
  var n=26+Math.floor(Math.random()*6);
  var b=bandeTirage(liste,gagnant,n);
  var cible=b.length-2;                  /* index du gagnant */
  bande.style.transition='none';
  bande.innerHTML=b.map(function(id){ return rg(id); }).join('');
  bande.style.transform='translateY(0px)';
  if(slot) slot.className='slot tourne'+(mini?' mini':'');
  void bande.offsetHeight;               /* on fige le départ avant d'animer */
  bande.style.transition='transform '+DUREE+'ms cubic-bezier(.08,.72,.12,1)';
  /* le centre de la fenêtre montre la rangée 1 au départ (rangée 0 en compact) */
  bande.style.transform='translateY('+(-(mini?cible:cible-1)*RANGEE)+'px)';

  /* un « tic » chaque fois qu'un nom passe dans le viseur ; la courbe
     ralentit comme une décélération cubique, les tics aussi */
  if(sonOk&&!opts.muet){
    var pas=cible-1;
    for(var r=1;r<=pas;r++){
      var t=1-Math.pow(1-r/pas,1/3);
      setTimeout(function(){ jouerSon('roueTick'); },Math.round(t*DUREE*0.97));
    }
  }
  setTimeout(function(){
    if(slot) slot.className='slot fini flash'+(mini?' mini':'');
    fini();
  },DUREE+120);
}

/* ---------- l'écran ---------- */
function eligiblesRole(t,cle){
  var ex=(t.exclusRole&&t.exclusRole[cle])||[];
  var e=t.joueurs.filter(function(id){ return ex.indexOf(id)<0; });
  if(!e.length) e=t.joueurs.slice();
  return {liste:e,exclus:ex};
}
/* Les rôles à tirer sont tirés tous en même temps, chacun dans sa machine. */
function ecranTirage(){
  var t=tirage;
  if(t.fini) return ecranRecap();
  t.res=t.res||{};
  var tous=t.liste.length, faits=Object.keys(t.res).length, fini=faits>=tous;
  var lignes=t.liste.map(function(role,k){
    var el=eligiblesRole(t,role.cle), g=t.res[role.cle];
    var seul=el.liste.length===1;
    var mach;
    if(g) mach=fenetre(rangeeNom(g,'elu'),0,'fini mini','bande-'+role.cle);
    else if(seul) mach=fenetre(rangeeNom(el.liste[0],'elu'),0,'fini mini','bande-'+role.cle);
    else { var r=el.liste.slice(); mach=fenetre(r.map(function(id){ return rangeeNom(id); }).join(''),0,'repos mini','bande-'+role.cle); }
    var note=el.exclus.length?'<div class="t3-ex">\u{1F6AB} '+el.exclus.map(function(id){ return esc(joueur(D,id).nom); }).join(', ')
      +' a déjà '+({commence:'commencé',distribue:'distribué'}[role.cle]||esc(role.titre.replace('Qui ','')))+' à la partie 1</div>':'';
    return '<div class="t3"><div class="t3-h"><span class="t3-e">'+role.emoji+'</span>'
      +'<div><div class="t3-t">'+esc(role.titre)+'</div><div class="t3-s">'+esc(role.sous)+'</div></div></div>'
      +mach+note+'</div>';
  }).join('');
  return '<div class="fen-tir"><div class="fen-in">'
    +'<div class="eyebrow" style="text-align:center">Les rôles de la partie</div>'
    +'<h2 style="text-align:center;margin:4px 0 4px">'+(tous>1?tous+' tirages en même temps':'Le tirage')+'</h2>'
    +(t.auto.indexOf('commence')>=0
      ? '<div class="bonus-av" style="margin:10px 0">▶️ <b>'+esc(joueur(D,t.roles.commence).nom)
        +'</b> commence — '+(t.libre?'vainqueur de la dernière partie':'vainqueur de la partie 1')+', pas de tirage</div>' : '')
    +'<p class="aide" style="text-align:center;margin-bottom:12px">Tout le monde est dans chaque tirage, on peut cumuler les rôles.</p>'
    +'<div class="t3s">'+lignes+'</div>'
    +(fini
      ? '<button class="btn p xl" style="width:100%" data-suite-tirage="1">Voir les rôles</button>'
      : '<button class="btn p xl" style="width:100%" data-lancer="1"'+(t.anim?' disabled':'')+'>\u{1F3B0} Lancer '
        +(tous>1?'les '+tous+' tirages':'le tirage')+'</button>')
    +(confirmer==='tirage'
      ? '<div class="conf"><div class="conft">Abandonner les tirages ?</div>'
        +'<div class="duo"><button class="btn" data-conf-non="1">Non</button>'
        +'<button class="btn rouge" data-conf-tirage="1">Oui</button></div></div>'
      : '<button class="btn lien danger" data-annule-tirage="1">Abandonner les tirages</button>')
    +'</div></div>';
}

function ecranRecap(){
  var t=tirage;
  if(t.folk){
    var cartesF=ROLES.filter(function(r){ return t.roles[r.cle]; }).map(function(r){
      var j=joueur(D,t.roles[r.cle]);
      return '<div class="rr" style="--c:'+j.couleur+'"><div class="rre">'+r.emoji+'</div>'
        +'<div><div class="rrt">'+r.titre.replace('Qui ','')+'</div>'
        +'<div class="rrn">'+esc(j.nom)+'</div></div></div>';
    }).join('');
    return bloc('<div class="eyebrow">Les rôles sont désignés</div>'
        +'<h2 style="margin:4px 0 14px">'+(t.titreRecap||'Partie folklorique')+'</h2>'
        +'<div class="rrs">'+cartesF+'</div>')
      +'<button class="btn lien" data-refaire-tirage="1">Refaire les tirages</button>'
      +'<div class="barre-action"><button class="btn p xl" data-folk-suite="1">'
      +'Continuer</button></div>';
  }
  var cartes=ROLES.map(function(r){
    if(!t.roles[r.cle]) return '';
    var j=joueur(D,t.roles[r.cle]);
    var auto=t.auto.indexOf(r.cle)>=0;
    return '<div class="rr" style="--c:'+j.couleur+'">'
      +'<div class="rre">'+r.emoji+'</div>'
      +'<div><div class="rrt">'+r.titre.replace('Qui ','')+'</div>'
      +'<div class="rrn">'+esc(j.nom)+'</div>'
      +(auto?'<div class="rra">sans tirage · vainqueur de la partie 1</div>':'')
      +'</div></div>';
  }).join('');
  var creneau=prochainCreneau(D);
  var bonus=bonusPourPartie(D,creneau.journee,creneau.partie,t.joueurs);
  return bloc('<div class="eyebrow">Les rôles sont désignés</div>'
      +'<h2 style="margin:4px 0 14px">Journée '+creneau.journee.num
      +' · partie '+creneau.partie.num+'</h2>'
      +'<div class="rrs">'+cartes+'</div>'
      +(bonus?'<div class="bonus-av" style="margin-top:16px;margin-bottom:0">⚡ <b>'
        +esc(joueur(D,Object.keys(bonus)[0]).nom)+'</b> démarre à '
        +bonus[Object.keys(bonus)[0]]+' — vainqueur de la partie 1</div>':''))
    +'<button class="btn lien" data-refaire-tirage="1">Refaire les tirages</button>'
    +'<div class="barre-action"><button class="btn p xl" data-demarrer="1">'
    +'Commencer la partie</button></div>';
}

function brancherTirage(){
  var bl=$('[data-lancer]');
  if(bl) bl.onclick=function(){
    if(!tirage||tirage.anim) return;
    var t=tirage; t.res=t.res||{};
    var aTirer=t.liste.filter(function(r){ return !t.res[r.cle]; });
    if(!aTirer.length) return;
    t.anim=true; bl.disabled=true; retour('choix');
    var reste=aTirer.length, gagnants={};
    aTirer.forEach(function(role,k){
      var el=eligiblesRole(t,role.cle), g=auHasard(el.liste);
      gagnants[role.cle]=g;
      if(el.liste.length===1){ t.res[role.cle]=g; if(--reste===0){ t.anim=false; render(); } return; }
      /* les machines s'arrêtent l'une après l'autre ; une seule fait les tics */
      animerTirage(el.liste,g,function(){
        t.res[role.cle]=g; retour('roueFin');
        if(--reste===0){ setTimeout(function(){ t.anim=false; render(); },500); }
      },null,{id:'bande-'+role.cle,mini:true,duree:DUREE_TIRAGE+k*650,muet:k>0});
    });
  };
  var bs=$('[data-suite-tirage]');
  if(bs) bs.onclick=function(){
    var t=tirage; if(!t.res) return;
    t.liste.forEach(function(r){ if(t.res[r.cle]){ t.roles[r.cle]=t.res[r.cle]; t.tires.push(t.res[r.cle]); } });
    t.fini=true; retour('clic'); render();
  };
  var ba=$('[data-annule-tirage]');
  if(ba) ba.onclick=function(){ confirmer='tirage'; retour('clic'); render(); };
  var bct=$('[data-conf-tirage]');
  if(bct) bct.onclick=function(){ tirage=null; confirmer=null; render(); };
  var br=$('[data-refaire-tirage]');
  if(br) br.onclick=function(){
    if(tirage) tirage.res={};
    if(tirage.refaire) tirage.refaire();
    else if(tirage.folk) demarrerTiragesFolk(tirage.joueurs,tirage.suite);
    else demarrerTirages(tirage.joueurs);
    render();
  };
  var bfs=$('[data-folk-suite]');
  if(bfs) bfs.onclick=function(){
    var F=folkloreEtat(), t=tirage;
    /* la rotation continue d'une partie folklorique à l'autre */
    if(!t.libre) F.tires=(t.exclus||[]).concat(t.tires||[]);
    var roles=t.roles, suite=t.suite;
    tirage=null; retour('clic');
    suite(roles);
  };
}

/* ============================================================
   ONGLET : PARTIE EN COURS
   ============================================================ */
var brouillon=null;   /* sélection des joueurs avant lancement */
/* ---------- choisir et ajouter les joueurs, là où on lance ----------
   ctx 'ch' : championnat (brouillon), 'fk' : folklore (folkBrouillon).
   Un joueur ajouté ici rejoint la liste de tous les joueurs et n'est
   coché que pour l'écran où on l'a ajouté. */
function selDe(ctx){ return ctx==='fk'?folkBrouillon:ctx==='lb'?libreBrouillon:brouillon; }
function ajouterJoueurNom(nom){
  nom=(nom||'').trim();
  if(!nom) return null;
  if(D.joueurs.length>=12){ toast('Douze joueurs au maximum.'); return null; }
  if(D.joueurs.some(function(j){ return j.nom.toLowerCase()===nom.toLowerCase(); })){
    toast('Ce prénom est déjà pris.'); return null; }
  var j={id:uid(),nom:nom,couleur:COULEURS[D.joueurs.length%COULEURS.length]};
  D.joueurs.push(j); return j;
}
function nettoyerSel(){
  var ok=function(id){ return !!joueur(D,id); };
  if(brouillon) brouillon=brouillon.filter(ok);
  if(folkBrouillon) folkBrouillon=folkBrouillon.filter(ok);
  if(libreBrouillon) libreBrouillon=libreBrouillon.filter(ok);
}
function blocQuiJoue(ctx,titre){
  nettoyerSel();
  var sel=selDe(ctx)||[], attr=ctx==='fk'?'data-folksel':ctx==='lb'?'data-libresel':'data-sel';
  var jetons=D.joueurs.map(function(j){
    var on=sel.indexOf(j.id)>=0;
    return '<button class="jeton'+(on?' on':'')+'" '+attr+'="'+j.id+'" '
      +'style="'+(on?'border-color:'+j.couleur+';background:'+j.couleur+'22':'')+'">'
      +av(j,24)+esc(j.nom)+'</button>';
  }).join('');
  return '<div class="qj-h"><div class="ci-t" style="margin:0">'+(titre||'Qui joue')+'</div>'
      +'<span class="qj-n"><b>'+sel.length+'</b> joueur'+(sel.length>1?'s':'')+'</span></div>'
    +(D.joueurs.length?'<div class="jetons">'+jetons+'</div>'
      +'<div class="qj-act"><button class="btn lien" data-qj-tous="'+ctx+'">Tout le monde</button>'
      +'<button class="btn lien" data-qj-aucun="'+ctx+'">Personne</button></div>'
      :'<p class="aide">Aucun joueur pour l’instant : ajoute-les ici.</p>')
    +blocProfilsAbsents(ctx)
    +'<div class="ajout"><input id="nj-'+ctx+'" placeholder="Ajouter un joueur (prénom)" maxlength="14" enterkeyhint="done">'
    +'<button class="btn p" data-qj-ajout="'+ctx+'">➕ Ajouter</button></div>';
}
function brancherQuiJoue(){
  $$('[data-qj-ajout]').forEach(function(b){
    var ctx=b.getAttribute('data-qj-ajout'), champ=document.getElementById('nj-'+ctx);
    b.onclick=function(){
      var j=ajouterJoueurNom(champ&&champ.value); if(!j) return;
      if(ctx==='fk'){ if(!folkBrouillon) folkBrouillon=[]; folkBrouillon.push(j.id); }
      else if(ctx==='lb'){ if(!libreBrouillon) libreBrouillon=[]; libreBrouillon.push(j.id); }
      else { if(!brouillon) brouillon=[]; brouillon.push(j.id); }
      sauver(); retour('badge'); render(); toast(j.nom+' rejoint la table','ok');
      var c2=document.getElementById('nj-'+ctx); if(c2&&c2.focus) c2.focus();
    };
    if(champ) champ.onkeydown=function(e){ if(e.key==='Enter') b.click(); };
  });
  $$('[data-qj-tous]').forEach(function(b){ b.onclick=function(){
    var l=D.joueurs.map(function(j){ return j.id; });
    var c=b.getAttribute('data-qj-tous'); if(c==='fk') folkBrouillon=l; else if(c==='lb') libreBrouillon=l; else brouillon=l;
    retour('clic'); render(); }; });
  $$('[data-qj-aucun]').forEach(function(b){ b.onclick=function(){
    var c=b.getAttribute('data-qj-aucun'); if(c==='fk') folkBrouillon=[]; else if(c==='lb') libreBrouillon=[]; else brouillon=[];
    retour('clic'); render(); }; });
}
var confirmer=null;   /* confirmation en cours, affichée dans la page */
var statsQui=null;    /* fiche de joueur ouverte dans l'onglet statistiques */
var noteJr=null;      /* journée dont on est en train d'écrire la note */

function partieLive(){
  if(!D.enCours) return null;
  var jr=null,p=null;
  D.journees.forEach(function(x){
    if(x.id===D.enCours.journeeId){ jr=x;
      x.parties.forEach(function(y){ if(y.id===D.enCours.partieId) p=y; }); }
  });
  if(!p){ D.enCours=null; return null; }
  return {jr:jr,p:p};
}

function vuePartie(){
  var live=partieLive();
  if(live) return ecranPartie(live);
  if(tirage&&!tirage.folk) return ecranTirage();
  return ecranLancement();
}

function ecranLancement(){
  if(!brouillon) brouillon=D.joueurs.map(function(j){ return j.id; });
  if(D.joueurs.length<2)
    return bloc('<div class="eyebrow">Prochaine partie</div>'
      +'<h2 style="margin:4px 0 6px">Ajoute tes joueurs</h2>'
      +'<p class="aide" style="margin-bottom:14px">Il en faut au moins deux pour lancer une partie.</p>'
      +blocQuiJoue('ch'));
  var creneau=prochainCreneau(D);
  var bonus=bonusPourPartie(D,creneau.journee,creneau.partie,brouillon);
  var ouvreur=vainqueurPartie1(D,creneau.journee,creneau.partie,brouillon);
  var jetons=D.joueurs.map(function(j){
    var on=brouillon.indexOf(j.id)>=0;
    return '<button class="jeton'+(on?' on':'')+'" data-sel="'+j.id+'" '
      +'style="'+(on?'border-color:'+j.couleur+';background:'+j.couleur+'22':'')+'">'
      +av(j,24)+esc(j.nom)+'</button>';
  }).join('');
  return bloc('<div class="eyebrow">Prochaine partie</div>'
    +'<h2 style="margin:4px 0 2px">Journée '+creneau.journee.num+' · partie '+creneau.partie.num+'</h2>'
    +'<p class="aide" style="margin-bottom:16px">Choisis qui est autour de la table, ou ajoute un joueur. '
    +'Tout le reste se remplira tout seul.</p>'
    +blocQuiJoue('ch')
    +'<div class="rappel"><span>Élimination à</span><b>'+D.limite+' points</b></div>'
    +(ouvreur?'<div class="bonus-av">\u25B6\uFE0F <b>'+esc(joueur(D,ouvreur).nom)
      +'</b> ouvre la partie \u2014 pas de tirage pour qui commence</div>':'')
    +(bonus?'<div class="bonus-av">\u26A1 <b>'+esc(joueur(D,Object.keys(bonus)[0]).nom)
      +'</b> démarre à '+bonus[Object.keys(bonus)[0]]
      +' \u2014 vainqueur de la partie 1</div>':'')
    +'<button class="btn p xl" data-tirages="1"'+(brouillon.length<2?' disabled':'')+'>'
    +'\u{1F3B0} Lancer les '+(ouvreur?'2':'3')+' tirages au sort</button>'
    +'<button class="btn lien" data-demarrer="1"'+(brouillon.length<2?' disabled':'')+'>'
    +'Commencer sans tirage</button>'
    +(brouillon.length<2?'<p class="aide" style="text-align:center;margin-top:10px">'
      +'Sélectionne au moins deux joueurs.</p>':''))
    +(partiesJouees(D).length?bloc('<h2 style="margin-bottom:6px">Déjà joué sans l’app ?</h2>'
      +'<p class="aide" style="margin-bottom:14px">Tu peux saisir un résultat à la main depuis '
      +'l’onglet Journées.</p>'
      +'<button class="btn" data-vue="journees">Voir les journées</button>'):'');
}

function ecranPartie(live){
  var p=live.p, jr=live.jr, lim=D.limite;
  var t=cumuls(p), actifs=encoreEnJeu(p,lim);
  var manche=p.manches.length;

  var cartes=p.joueurs.map(function(id){
    var j=joueur(D,id), total=t[id], hors=actifs.indexOf(id)<0;
    var pct=Math.max(0,Math.min(100,Math.round(total/lim*100)));
    var teinte=pct<60?'var(--vert)':(pct<85?'var(--or)':'var(--rouge)');
    var coqs=p.manches.filter(function(m){ return m.coq===id; }).length;
    var bon=(p.bonus&&p.bonus[id]!==undefined)?Number(p.bonus[id]):0;
    var derniere=p.manches.length?p.manches[p.manches.length-1].scores[id]:undefined;
    return '<div class="jcarte'+(hors?' hors':'')+'" data-fiche="ch:'+id+'" role="button" tabindex="0" style="--c:'+j.couleur+'">'
      +'<div class="jtete">'+av(j,34)
        +'<div class="jnom"><div class="n">'+esc(j.nom)+'</div>'
        +'<div class="s">'+(hors?'Éliminé'
            :(coqs?coqs+' coq'+(coqs>1?'s':''):'En jeu'))
        +(bon?' \u00b7 \u26A1 départ '+bon:'')
        +(derniere!==undefined&&!hors?' · +'+derniere+' à la dernière':'')+'</div></div>'
        +'<div class="jtotal">'+total+'</div></div>'
      +'<div class="jauge"><span style="width:'+pct+'%;background:'
        +(hors?'var(--rouge)':teinte)+'"></span></div>'
      +margeHTML(total,lim,hors&&!(p.fait&&p.premier===id),p.fait&&p.premier===id,p.id+':'+id)
      +'</div>';
  }).join('');

  var fini=p.fait;
  return bloc('<div class="ligne-haut">'
      +'<div><div class="eyebrow">Journée '+jr.num+' · partie '+p.num+'</div>'
      +'<h2>'+(fini?'Partie terminée':'Manche '+(manche+1))+'</h2></div>'
      +'<div class="compteur">'+manche+'<span>manche'+(manche>1?'s':'')+'</span></div></div>',
      'serre')
    +'<div class="duo-outils"><button class="btn-table" data-table="champ">\u{1F4FA} Mode table '
    +'<span>pose le téléphone au milieu</span></button>'+boutonDirect()
    +(fichiers?'<button class="btn-photo" data-ph-ajout="'+jr.id+'">'
      +(photoEnvoi?'<span class="ph-roue"></span>':'\u{1F4F8}')+' <span>Photo</span></button>':'')
    +'</div>'
    +boutonVoix('ch')
    +(fini?ecranVictoire(p)+blocXpPartie(p):'')
    +blocCommentaire(commentaire(p,lim,function(id){ return joueur(D,id); }))
    +(p.roles?'<div class="roles-b">'+(fini?ROLES_FICHE:ROLES).map(function(r){
        if(!p.roles[r.cle]) return '';
        var j=joueur(D,p.roles[r.cle]);
        return '<div class="rb" style="--c:'+j.couleur+'"><span class="rbe">'+r.emoji+'</span>'
          +'<span class="rbn">'+esc(j.nom)+'</span>'
          +'<span class="rbt">'+r.titre.replace('Qui ','')+'</span></div>';
      }).join('')+'</div>':'')
    +'<div class="jcartes">'+cartes+'</div>'
    +blocChances(D,p,lim,function(id){ return joueur(D,id); })
    +(fini?'':'<div class="aide" style="text-align:center;margin-top:4px">'
      +'Note ce que chacun a pris sur la manche. Le cumul se fait tout seul.</div>')
    +(p.manches.length?(confirmer==='annuler'
        ? '<div class="conf"><div class="conft">Annuler la manche '+p.manches.length+' ?</div>'
          +'<p class="confq">Les points de cette manche seront effacés'
          +(fini?' et la partie repartira':'')+'.</p>'
          +'<div class="duo"><button class="btn" data-conf-non="1">Non</button>'
          +'<button class="btn rouge" data-conf-annuler="1">Oui, annuler</button></div></div>'
        : '<button class="btn lien" data-annuler="1">\u21B6 Annuler la manche '
          +p.manches.length+'</button>'):'')
    +(!fini?(confirmer==='abandon'
        ? '<div class="conf"><div class="conft">Abandonner la partie ?</div>'
          +'<p class="confq">Les '+p.manches.length+' manche'+(p.manches.length>1?'s':'')
          +' not\u00e9e'+(p.manches.length>1?'s':'')+' seront perdue'
          +(p.manches.length>1?'s':'')+'.</p>'
          +'<div class="duo"><button class="btn" data-conf-non="1">Non</button>'
          +'<button class="btn rouge" data-conf-abandon="1">Oui, abandonner</button></div></div>'
        : '<button class="btn lien" data-retirer-joueur="champ">\u{1F464} Retirer un joueur</button>'
          +'<button class="btn lien danger" data-abandon="1">Abandonner la partie</button>'):'')
    +'<div class="barre-action">'
      +(fini
        ? '<button class="btn p xl" data-valider-partie="1">Enregistrer au championnat</button>'
        : '<button class="btn p xl" data-manche="1">Noter la manche '+(manche+1)+'</button>')
    +'</div>';
}

function ecranVictoire(p){
  var g=joueur(D,p.premier), s=p.second?joueur(D,p.second):null;
  var t=cumuls(p);
  return '<div class="victoire">'
    +'<div class="confettis">'+[0,1,2,3,4,5,6,7,8,9,10,11].map(function(i){
      return '<i style="--i:'+i+';--c:'+COULEURS[i%COULEURS.length]+'"></i>'; }).join('')+'</div>'
    +'<div class="coupe">\u{1F413}</div>'
    +'<div class="vgagnant">'+esc(g.nom)+'</div>'
    +'<div class="vsous">remporte la partie avec '+t[p.premier]+' points</div>'
    +'<div class="vpodium">'
      +'<div class="vp or"><b>+'+D.bareme.victoire+'</b><span>'+esc(g.nom)+'</span></div>'
      +(s?'<div class="vp ar"><b>+'+D.bareme.finale+'</b><span>'+esc(s.nom)+'</span></div>':'')
    +'</div></div>';
}

/* --- feuille de saisie d'une manche --- */
var manche=null;
/* La feuille sert au championnat comme au tournoi : la « cible » dit
   quelle partie on note, avec quelle limite, et quoi faire ensuite. */
function cibleChampionnat(){
  var live=partieLive(); if(!live) return null;
  return {p:live.p,lim:D.limite,jf:function(id){ return joueur(D,id); },apres:null};
}
function ouvrirManche(cible){
  var c=(cible&&cible.p)?cible:cibleChampionnat();
  if(!c||c.p.fait) return;
  var actifs=encoreEnJeu(c.p,c.lim);
  manche={scores:{},coq:arbNoteCoq(actifs),err:'',cible:c,voix:'',voixInfo:''};
  actifs.forEach(function(id){ manche.scores[id]=''; });
  dessinerManche();
}
function dessinerManche(){
  var c=manche&&manche.cible; if(!c) return;
  var actifs=encoreEnJeu(c.p,c.lim);
  var t=cumuls(c.p);
  var lignes=actifs.map(function(id){
    var j=c.jf(id);
    var estCoq=manche.coq===id;
    var v=manche.scores[id];
    return '<div class="msaisie'+(estCoq?' coq':'')+'" style="--c:'+j.couleur+'">'
      +'<div class="mj">'+av(j,30)
        +'<div><div class="n">'+esc(j.nom)+'</div>'
        +'<div class="s">'+t[id]+' pts au total</div></div></div>'
      +'<button class="bcoq'+(estCoq?' on':'')+'" data-coq="'+id+'" '
        +'aria-pressed="'+(estCoq?'true':'false')+'" title="A coqué">\u{1F413}</button>'
      +'<input type="number" inputmode="numeric" pattern="[0-9]*" min="0" max="999" '
        +'placeholder="0" data-pts="'+id+'" value="'+(v===''?'':v)+'">'
      +'</div>';
  }).join('');
  var coqNom=manche.coq?c.jf(manche.coq).nom:null;
  var coqScore=manche.coq?manche.scores[manche.coq]:null;
  var verdict='';
  if(manche.coq&&coqScore!==''&&coqScore!==undefined&&coqScore!==null){
    var reussi=Number(coqScore)===0;
    verdict='<div class="verdict '+(reussi?'ok':'ko')+'">'
      +(reussi?'✓ Coq réussi pour '+esc(coqNom)
             :'✗ Coq raté pour '+esc(coqNom)+' · '+coqScore+' points')
      +'</div>';
  }
  $('#modale').innerHTML='<div class="ov" id="ov"><div class="feuille">'
    +'<div class="poignee"></div>'
    +'<h2>Manche '+(c.p.manches.length+1)+'</h2>'
    +'<p class="aide" style="margin-bottom:16px">Combien chacun a pris. Touche le coq '
    +'pour désigner qui a coqué — s’il finit à 0, c’est réussi.</p>'
    +blocDictee()+lignes+verdict
    +'<div class="err">'+esc(manche.err||'')+'</div>'
    +'<div class="pied"><button class="btn" data-fermer="1">Annuler</button>'
    +'<button class="btn p" data-ok-manche="1">Valider</button></div>'
    +'</div></div>';
  brancherManche();
}
function brancherManche(){
  var ov=$('#ov'); if(!ov) return;
  ov.addEventListener('click',function(e){ if(e.target.id==='ov') fermerModale(); });
  $$('[data-pts]').forEach(function(i){
    i.oninput=function(){
      manche.scores[i.getAttribute('data-pts')]=i.value;
      if(manche.coq) dessinerManchePartiel();
    };
  });
  $$('[data-coq]').forEach(function(b){
    b.onclick=function(){
      var id=b.getAttribute('data-coq');
      manche.coq=manche.coq===id?null:id;
      retour(manche.coq?'choix':'clic'); dessinerManche();
    };
  });
  $('[data-fermer]').onclick=fermerModale;
  $('[data-ok-manche]').onclick=validerManche;
  brancherDicteeFeuille();
}
/* met à jour le verdict sans reconstruire les champs (le clavier reste ouvert) */
function dessinerManchePartiel(){
  var zone=$('.verdict');
  var coqScore=manche.scores[manche.coq];
  if(coqScore===''||coqScore===undefined){ if(zone) zone.remove(); return; }
  var reussi=Number(coqScore)===0;
  var nom=esc(manche.cible.jf(manche.coq).nom);
  var html=(reussi?'✓ Coq réussi pour '+nom
                 :'✗ Coq raté pour '+nom+' · '+coqScore+' points');
  if(!zone){
    zone=document.createElement('div');
    zone.className='verdict';
    var err=$('.err'); err.parentNode.insertBefore(zone,err);
  }
  zone.className='verdict '+(reussi?'ok':'ko');
  zone.innerHTML=html;
}
function validerManche(){
  var c=manche&&manche.cible; if(!c) return;
  var actifs=encoreEnJeu(c.p,c.lim);
  for(var i=0;i<actifs.length;i++){
    var v=manche.scores[actifs[i]];
    if(v===''||v===null||v===undefined){ manche.err='Renseigne le score de chacun (0 si rien).';
      retour('erreur'); dessinerManche(); return; }
    if(isNaN(Number(v))||Number(v)<0){ manche.err='Les scores doivent être des nombres positifs.';
      dessinerManche(); return; }
  }
  var avant=encoreEnJeu(c.p,c.lim).slice();
  var manchePrecedente=ajouterManche(c.p,manche.scores,manche.coq,c.lim);
  var apres=encoreEnJeu(c.p,c.lim);
  var sortis=avant.filter(function(id){ return apres.indexOf(id)<0; });
  sauver(); fermerModale(); render();
  if(c.apres) c.apres(c.p);
  if(c.p.fait){
    retour('victoire');
    toast('Partie terminée — ' +c.jf(c.p.premier).nom+' l’emporte !','ok');
  } else if(sortis.length){
    retour('elimine');
    toast(sortis.map(function(id){ return c.jf(id).nom; }).join(', ')
      +(sortis.length>1?' sont éliminés':' est éliminé'),'ko');
  } else if(manchePrecedente&&manchePrecedente.coq){
    retour(Number(manchePrecedente.scores[manchePrecedente.coq]||0)===0?'coqOk':'coqRate');
  } else retour('manche');
  if(!c.p.fait) setTimeout(function(){
    montrerTrash(c.p,c.lim,function(id){ return c.jf(id).nom; },sortis,function(id){ return c.jf(id).couleur; });
  },sortis.length?900:450);
}
function fermerModale(){
  if(dictee&&manche&&dictee.active()) dictee.stop().catch(function(){});
  $('#modale').innerHTML=''; manche=null; saisie=null; suppr=null;
  if(nuage.attente){ nuage.attente=false; render(); return; }
  if(modeTable) dessinerTable();
}



/* ============================================================
   LA FICHE D'UN JOUEUR PENDANT LA PARTIE
   Un appui sur sa carte : chaque manche en détail (points pris,
   cumul, coq, manche gagnée) et ses stats de la partie, plus ses
   chiffres de championnat.
   ============================================================ */
function statsCarriere(id){
  var parties=0, victoires=0, manches=0, points=0, coqs=0, coqsOk=0, zero=0;
  (D.journees||[]).forEach(function(jr){ (jr.parties||[]).forEach(function(p){
    if(!p||p.joueurs.indexOf(id)<0||!p.manches.length) return;
    parties++; if(p.fait&&p.premier===id) victoires++;
    p.manches.forEach(function(m){
      if(m.scores[id]===undefined) return;
      var v=Number(m.scores[id]); manches++; points+=v; if(v===0) zero++;
      if(m.coq===id){ coqs++; if(v===0) coqsOk++; }
    });
  }); });
  return {parties:parties,victoires:victoires,manches:manches,
    moy:manches?Math.round(points/manches*10)/10:0,coqs:coqs,coqsOk:coqsOk,zero:zero};
}
function ficheJoueurHTML(p,id,lim,j){
  var bon=(p.bonus&&p.bonus[id]!==undefined)?Number(p.bonus[id]):0;
  var cumul=bon, lignes='', joue=[], gagnees=0, coqs=0, coqsOk=0;
  p.manches.forEach(function(m,k){
    if(m.scores[id]===undefined) return;
    var v=Number(m.scores[id]); cumul+=v; joue.push(v);
    var vals=Object.keys(m.scores).map(function(x){ return Number(m.scores[x]); });
    var mini=Math.min.apply(null,vals), maxi=Math.max.apply(null,vals);
    var gagne=v===mini; if(gagne) gagnees++;
    var badges='';
    if(m.coq===id){ coqs++; if(v<=0||gagne){ coqsOk++; badges+='<span class="fj-b ok">\u{1F413} coq réussi</span>'; }
      else badges+='<span class="fj-b ko">\u{1F413} coq raté</span>'; }
    else if(gagne) badges+='<span class="fj-b ok">\u{1F3C6} gagnée</span>';
    if(v===maxi&&v>0&&vals.length>1) badges+='<span class="fj-b ko">\u{1F4A5} le plus gros</span>';
    var pct=Math.max(0,Math.min(100,Math.round(cumul/lim*100)));
    lignes+='<div class="fj-l"><span class="fj-m">M'+(k+1)+'</span>'
      +'<span class="fj-p'+(v<=0?' zero':(v>=15?' gros':''))+'">'+(v>0?'+':'')+v+'</span>'
      +'<span class="fj-c"><span class="fj-cb"><i style="width:'+pct+'%"></i></span><b>'+cumul+'</b></span>'
      +'<span class="fj-bs">'+badges+'</span></div>';
  });
  var t=cumuls(p)[id], n=joue.length;
  var moy=n?Math.round(joue.reduce(function(a,b){ return a+b; },0)/n*10)/10:0;
  var tuile=function(v,l,c){ return '<div class="fj-t" style="--c:'+c+'"><b>'+v+'</b><span>'+l+'</span></div>'; };
  var stats='<div class="fj-ts">'
    +tuile(n,'manche'+(n>1?'s':'')+' jouée'+(n>1?'s':''),'#3BF3FF')
    +tuile(String(moy).replace('.',','),'points par manche','#FFD23F')
    +tuile(n?Math.min.apply(null,joue):'–','meilleure manche','#2DF5C3')
    +tuile(n?Math.max.apply(null,joue):'–','pire manche','#FF5B7A')
    +tuile(gagnees,'manche'+(gagnees>1?'s':'')+' gagnée'+(gagnees>1?'s':''),'#9B5CFF')
    +tuile(coqs?coqsOk+'/'+coqs:'0','coqs réussis','#FF8A3B')
    +'</div>';
  var c=statsCarriere(id);
  var carriere=c.manches?'<div class="fj-sub">En championnat, toutes parties confondues</div><div class="fj-ts">'
    +tuile(c.parties,'partie'+(c.parties>1?'s':''),'#3BF3FF')
    +tuile(c.victoires,'victoire'+(c.victoires>1?'s':''),'#FFD23F')
    +tuile(String(c.moy).replace('.',','),'points par manche','#9B5CFF')
    +tuile(c.coqs?Math.round(c.coqsOk/c.coqs*100)+' %':'–','coqs réussis','#FF8A3B')
    +tuile(c.zero,'manches à 0','#2DF5C3')
    +tuile(c.manches,'manches au total','#FF5BB0')
    +'</div>':'';
  var reste=Math.max(0,lim-t);
  return '<div class="fj-h" style="--c:'+j.couleur+'">'+av(j,46)
      +'<div class="fj-n"><b>'+esc(j.nom)+'</b><span>'+(t>=lim?'éliminé':'encore '+reste+' points avant '+lim)+'</span></div>'
      +'<div class="fj-tot">'+t+'</div></div>'
    +stats
    +'<div class="fj-sub">Manche par manche</div>'
    +(bon?'<div class="fj-l"><span class="fj-m">Départ</span><span class="fj-p zero">'+bon+'</span><span class="fj-c"><b>'+bon+'</b></span><span class="fj-bs"><span class="fj-b ok">⚡ bonus</span></span></div>':'')
    +(lignes||'<p class="aide">Aucune manche notée pour l’instant.</p>')
    +carriere;
}
function ouvrirFicheJoueur(ctx,id){
  var p=ctx==='fk'?(folkloreEtat().partie):((partieLive()||{}).p);
  if(!p) return;
  var j=joueur(D,id); if(!j) return;
  $('#modale').innerHTML='<div class="ov" id="ov"><div class="feuille fj"><div class="poignee"></div>'
    +ficheJoueurHTML(p,id,p.limite||D.limite,j)
    +'<div class="pied"><button class="btn" data-fermer="1">Fermer</button></div></div></div>';
  var ov=$('#ov'); if(ov&&ov.addEventListener) ov.addEventListener('click',function(e){ if(e.target.id==='ov') fermerModale(); });
  var bf=$('[data-fermer]'); if(bf) bf.onclick=fermerModale;
  retour('clic');
}
globalThis.__FICHE__={ouvrir:function(c,i){ return ouvrirFicheJoueur(c,i); },
  html:function(c,i){ var p=c==='fk'?folkloreEtat().partie:(partieLive()||{}).p; return p?ficheJoueurHTML(p,i,p.limite||D.limite,joueur(D,i)):'pas de partie'; }};
/* écoute au niveau du document : marche même si les cartes sont redessinées */
var fichesEcoute=false;
function brancherFiches(){
  if(fichesEcoute||!document.addEventListener) return;
  fichesEcoute=true;
  document.addEventListener('click',function(e){
    var t=e.target; if(!t||!t.closest) return;
    if(t.closest('button,a,input,#modale')) return;
    var c=t.closest('[data-fiche]'); if(!c) return;
    var v=c.getAttribute('data-fiche').split(':'); ouvrirFicheJoueur(v[0],v[1]);
  });
}

/* ============================================================
   LE TRASH TALK
   Après chaque manche validée, une pique au hasard sur un joueur :
   celui qui rate son coq, celui qui prend le plus, le dernier,
   celui qui frôle la mort, l'éliminé… Pour rire entre amis.
   {n} le joueur visé · {p} ses points de la manche · {t} son total
   {r} ce qu'il lui reste avant la limite · {c} celui qui a coqué
   ============================================================ */
var TRASH={
  elim:{emo:'\u{1FAA6}',titre:'ÉLIMINÉ',l:[
    '{n} quitte la table. Ramasse tes cartes et ta dignité.',
    'Paix à l’âme de {n}. Il est parti comme il a joué : vite et mal.',
    '{n} est éliminé. On t’appellera pour la revanche… ou pas.',
    'Au revoir {n}. Le coq ne chante plus pour toi.',
    '{n} rejoint les spectateurs. Au moins là, tu ne perds plus de points.',
    'Minute de silence pour {n}. Voilà, c’est fini, on rejoue.',
    '{n} a atteint {t} points. Même la calculatrice a eu mal.',
    '{n} sort. Le seul record qu’il bat ce soir, c’est la vitesse d’élimination.',
    'Rentre bien {n}, attention à la marche en sortant.',
    '{n} est mort. Cause du décès : trop de confiance, pas assez de mémoire.'
  ]},
  coqRate:{emo:'\u{1F413}',titre:'COQ RATÉ',l:[
    '{n} a coqué… et s’est coqué tout seul. {p} points, bravo l’artiste.',
    '{n} a toqué sur la table comme un champion et compté comme un débutant.',
    'Le coq de {n} n’a pas chanté, il a toussé. {p} points.',
    '{n}, coquer c’est bien. Avoir le plus petit score, c’est mieux.',
    '{n} a coqué avec {p} points. On applaudit le courage, pas le résultat.',
    'Le coq de {n}, c’est un poulet rôti maintenant.',
    '{n} pensait gagner. La réalité lui a mis {p} points dans la figure.',
    'Coq raté pour {n}. Même ta mémoire t’a lâché.',
    '{n} a coqué trop tôt. Comme d’habitude, en fait.',
    '{n}, la prochaine fois, regarde tes cartes avant de faire le malin.'
  ]},
  coqOk:{emo:'\u{1F3C6}',titre:'LEÇON DE COQ',l:[
    '{c} coque à 0 pendant que {n} ramasse {p} points. Prends des notes, {n}.',
    '{c} a coqué proprement. {n}, tu faisais quoi pendant ce temps ?',
    'Coq parfait de {c}. {n} repart avec {p} points et des questions.',
    '{c} pose son coq, {n} pose ses larmes : {p} points.',
    '{n} a pris {p} points sur le coq de {c}. Ça s’appelle une correction.',
    '{c} chante, {n} pleure. L’ordre naturel des choses.'
  ]},
  grosse:{emo:'\u{1F4A5}',titre:'LA CLAQUE',l:[
    '{p} points pour {n}. Même le roi noir a eu pitié.',
    '{n} a pris {p} points. Tu collectionnes les figures ou quoi ?',
    '{p} points ! {n}, tu as confondu le Coq et un jeu où il faut marquer.',
    '{n} et ses {p} points : une main pleine, une tête vide.',
    'Quelqu’un peut expliquer les règles à {n} ? {p} points, quand même.',
    '{n} a sorti {p} points. On aurait dit qu’il gardait les étoiles en souvenir.',
    '{p} points pour {n}. La défausse, c’est pour jeter, pas pour regarder.',
    '{n}, {p} points en une manche. Tu joues pour l’autre équipe ?'
  ]},
  proche:{emo:'\u{1F480}',titre:'AU BORD DU GOUFFRE',l:[
    '{n} est à {t}. Plus que {r} points avant de dire adieu.',
    '{n}, à {t} points on prépare déjà ton discours d’adieu.',
    'Il reste {r} points à {n}. Respire, ça va bien se passer. Ou pas.',
    '{n} sent l’odeur du sapin. {r} points avant la fin.',
    '{n} à {t}… Le cimetière des coqs t’a réservé une place.',
    '{r} points. C’est tout ce qui sépare {n} de la honte éternelle.',
    '{n}, à {t} points, tu joues avec ta vie à chaque pioche.'
  ]},
  dernier:{emo:'\u{1F40C}',titre:'LANTERNE ROUGE',l:[
    '{n} est dernier avec {t} points. Le coq ne chante pas pour les perdants.',
    '{n} ferme la marche. Quelqu’un doit bien le faire.',
    'Dernier au classement : {n}. Ça devient une habitude ?',
    '{n} est en dernière position. Tu veux qu’on t’explique le but du jeu ?',
    '{n}, dernier avec {t}. Même l’escargot te double.',
    'Si on jouait au plus gros score, {n} serait champion.',
    '{n} est dernier. Au moins tu es premier quelque part : en partant de la fin.'
  ]},
  gagnant:{emo:'\u{1F60F}',titre:'ATTENTION À LA CHUTE',l:[
    '{n} gagne la manche. Profite, ça ne va pas durer.',
    '{n} fait le malin avec sa manche gagnée. On en reparle dans deux tours.',
    'Bien joué {n}. C’était de la chance, tout le monde l’a vu.',
    '{n} gagne une manche et se prend pour le roi rouge.',
    '{n} a gagné la manche. La table entière veut maintenant ta peau.'
  ]}
};
function choisirTrash(p,m,lim,nomDe,sortis){
  var act=Object.keys(m.scores), t=cumuls(p);
  var vals=act.map(function(id){ return Number(m.scores[id]); });
  var mini=Math.min.apply(null,vals), maxi=Math.max.apply(null,vals);
  var enJeu=encoreEnJeu(p,lim), cand=[];
  var ajoute=function(cat,id,poids,extra){ cand.push({cat:cat,id:id,poids:poids,extra:extra||{}}); };
  (sortis||[]).forEach(function(id){ ajoute('elim',id,5); });
  if(m.coq&&m.scores[m.coq]!==undefined){
    if(Number(m.scores[m.coq])===0||Number(m.scores[m.coq])===mini){
      var victime=act.filter(function(id){ return Number(m.scores[id])===maxi&&id!==m.coq; })[0];
      if(victime&&maxi>0) ajoute('coqOk',victime,3,{c:m.coq});
    } else ajoute('coqRate',m.coq,6);
  }
  if(maxi>=15) act.forEach(function(id){ if(Number(m.scores[id])===maxi) ajoute('grosse',id,3); });
  enJeu.forEach(function(id){ if(t[id]>=lim-20&&(sortis||[]).indexOf(id)<0) ajoute('proche',id,2); });
  if(enJeu.length>1){
    var dern=enJeu.slice().sort(function(a,b){ return t[b]-t[a]; })[0];
    if(t[dern]>0) ajoute('dernier',dern,2);
  }
  act.forEach(function(id){ if(Number(m.scores[id])===mini&&enJeu.indexOf(id)>=0) ajoute('gagnant',id,1); });
  if(!cand.length) return null;
  var tot=cand.reduce(function(s,x){ return s+x.poids; },0), r=Math.random()*tot, ch=cand[0];
  for(var i=0;i<cand.length;i++){ r-=cand[i].poids; if(r<=0){ ch=cand[i]; break; } }
  var cat=TRASH[ch.cat], phrase=auHasard(cat.l);
  var rem={n:nomDe(ch.id),p:Number(m.scores[ch.id]||0),t:t[ch.id],r:Math.max(0,lim-t[ch.id]),
           c:ch.extra.c?nomDe(ch.extra.c):''};
  phrase=phrase.replace(/\{(\w)\}/g,function(_,k){ return rem[k]!==undefined?rem[k]:''; });
  return {emo:cat.emo,titre:cat.titre,texte:phrase,id:ch.id,nom:rem.n};
}
function montrerTrash(p,lim,nomDe,sortis,couleurDe){
  if(!trashActif()) return;
  var m=p.manches[p.manches.length-1]; if(!m) return;
  var tt=choisirTrash(p,m,lim,nomDe,sortis); if(!tt) return;
  var c=(couleurDe&&couleurDe(tt.id))||'#FF3BD1';
  var box=document.createElement?document.createElement('div'):null; if(!box||!document.body) return;
  box.className='trash'; box.setAttribute('role','dialog');
  box.innerHTML='<div class="tr-carte" style="--c:'+c+'"><div class="tr-mic">\u{1F3A4} TRASH TALK</div>'
    +'<div class="tr-emo">'+tt.emo+'</div><div class="tr-titre">'+esc(tt.titre)+'</div>'
    +'<div class="tr-nom">'+esc(tt.nom)+'</div><p class="tr-txt">'+esc(tt.texte)+'</p>'
    +'<button class="btn p xl tr-ok">\u{1F602} Ok, suivant</button>'
    +'<button class="tr-off">Couper le trash talk</button></div>';
  var fermer=function(){ if(box.parentNode) box.parentNode.removeChild(box); };
  box.onclick=function(e){ if(e.target===box) fermer(); };
  box.querySelector('.tr-ok').onclick=fermer;
  box.querySelector('.tr-off').onclick=function(){ try{ localStorage.setItem('coq:trash','0'); }catch(e){} fermer();
    toast('Trash talk coupé. Il se rallume dans les réglages.'); };
  document.body.appendChild(box);
  retour('badge');
}
function trashActif(){
  try{ var v=localStorage.getItem('coq:trash');
    if(v==='0') return false; if(v==='1') return true;
    /* navigateur piloté par les tests automatiques : coupé sauf demande explicite */
    return !(typeof navigator!=='undefined'&&navigator.webdriver);
  }catch(e){ return true; } }

/* ============================================================
   LE DIRECT
   Ce qui accompagne une partie pendant qu'elle se joue : le
   commentateur, les chances de victoire, et le mode table (le
   téléphone posé au milieu, les scores lisibles de loin).
   Tout est écrit pour une partie quelconque : championnat, tournoi.
   ============================================================ */

/* ---------- le commentateur ----------
   Une phrase par manche, la plus marquante. On regarde la dernière
   manche, puis l'état général. */
function commentaire(p,lim,jf){
  var ms=p.manches||[];
  if(!ms.length) return '';
  var n=function(id){ return esc(jf(id).nom); };
  var t=cumuls(p);
  var der=ms[ms.length-1];
  var avant={};
  p.joueurs.forEach(function(id){ avant[id]=t[id]-(Number(der.scores[id])||0); });
  var vivantsAvant=p.joueurs.filter(function(id){ return der.scores[id]!==undefined; });
  var vivants=vivantsAvant.filter(function(id){ return t[id]<lim; });
  var sortis=vivantsAvant.filter(function(id){ return t[id]>=lim&&id!==p.premier; });

  if(p.fait&&p.premier){
    var ec=p.second?t[p.second]-t[p.premier]:null;
    return '\u{1F3C6} '+n(p.premier)+' survit à tout le monde'
      +(ec!==null&&ec<=15?', de justesse !':' !');
  }
  if(sortis.length>1) return '\u{1F480} '+(sortis.length===2?'Double':sortis.length===3?'Triple':'Grosse')+' élimination : '+sortis.map(n).join(', ').replace(/, ([^,]*)$/,' et $1')+' sautent ensemble';
  if(sortis.length===1){
    var s=sortis[0];
    return '\u{1F480} '+n(s)+' saute à '+t[s]+' points'
      +(vivants.length===2?' · place au duel final : '+n(vivants[0])+' contre '+n(vivants[1]):'');
  }
  if(der.coq){
    var pc=Number(der.scores[der.coq])||0;
    if(pc===0){
      var serie=0;
      for(var k=ms.length-1;k>=0;k--){
        if(ms[k].coq===der.coq&&Number(ms[k].scores[der.coq]||0)===0) serie++; else break;
      }
      return '\u{1F413} Coq parfait pour '+n(der.coq)+(serie>1?' · le '+serie+'e de suite !':'');
    }
    return '\u{1F413}\u{1F4A5} '+n(der.coq)+' a coqué… et prend '+pc+' points';
  }
  /* la plus grosse claque de la manche */
  var gros=null;
  vivantsAvant.forEach(function(id){
    var v=Number(der.scores[id])||0;
    if(v>=30&&(!gros||v>der.scores[gros])) gros=id;
  });
  if(gros) return '\u{1F4A3} '+n(gros)+' se prend '+der.scores[gros]+' points d’un coup';

  /* zone rouge */
  var rouge=vivants.filter(function(id){ return t[id]>=lim*0.85; })
    .sort(function(a,b){ return t[b]-t[a]; })[0];
  if(rouge) return '\u{1F525} '+n(rouge)+' est à '+t[rouge]+', il joue sa survie';

  /* série de manches à zéro */
  var glace=null, gs=0;
  vivants.forEach(function(id){
    var c=0;
    for(var k=ms.length-1;k>=0;k--){
      if(ms[k].scores[id]===undefined) break;
      if(Number(ms[k].scores[id])===0) c++; else break;
    }
    if(c>gs){ gs=c; glace=id; }
  });
  if(gs>=3) return '\u{1F9CA} '+n(glace)+' n’a rien pris depuis '+gs+' manches';

  /* changement de leader (le plus petit total parmi les vivants) */
  var tete=function(tab){
    return vivants.slice().sort(function(a,b){ return tab[a]-tab[b]; })[0]; };
  var chef=tete(t);
  if(ms.length>1&&tete(avant)!==chef) return '\u{1F451} Nouveau leader : '+n(chef);

  if(vivants.length===2)
    return '⚔️ Duel : '+n(vivants[0])+' ('+t[vivants[0]]+') contre '
      +n(vivants[1])+' ('+t[vivants[1]]+')';
  var tri=vivants.map(function(id){ return t[id]; });
  if(vivants.length>2&&Math.max.apply(null,tri)-Math.min.apply(null,tri)<=6)
    return '\u{1F90F} Tout le monde dans un mouchoir de poche';
  return '\u{1F3AF} '+n(chef)+' mène avec '+t[chef]+' point'+(t[chef]>1?'s':'');
}
/* tant que la partie n'est pas jouée, ni 0 % ni 100 % */
function pctTexte(v){ return v<1?'<1':(v>99?'>99':String(Math.round(v))); }
function blocCommentaire(txt){
  if(!txt) return '';
  return '<div class="com"><span class="com-m">\u{1F399}️</span>'
    +'<span class="com-t">'+txt+'</span></div>';
}

/* ---------- les chances de victoire ---------- */
function blocChances(d,p,lim,jf){
  if(p.fait||!(p.manches||[]).length) return '';
  var ch=chancesVictoire(d,p,lim,1200);
  var actifs=encoreEnJeu(p,lim).sort(function(a,b){ return ch[b]-ch[a]; });
  if(actifs.length<2) return '';
  return '<div class="chances"><div class="ch-t">Chances de victoire</div>'
    +actifs.map(function(id){
      var j=jf(id), v=ch[id]||0;
      return '<div class="ch-l" style="--c:'+j.couleur+'">'
        +av(j,22)+'<span class="ch-n">'+esc(j.nom)+'</span>'
        +'<span class="ch-b"><i style="width:'+Math.max(2,v)+'%"></i></span>'
        /* encore en jeu : jamais « 0 % », rien n'est joué tant qu'il reste des manches */
        +'<span class="ch-p">'+pctTexte(v)+' %</span></div>';
    }).join('')
    +'<div class="ch-s">Estimées en rejouant la fin de partie 1 200 fois '
    +'avec l’historique de chacun.</div></div>';
}

/* ---------- le mode table ----------
   modeTable décrit la partie affichée : d'où elle vient et comment
   noter la manche suivante. */
var modeTable=null, verrouEcran=null;

function contexteTable(){
  if(!modeTable) return null;
  if(modeTable.source==='champ'){
    var live=partieLive();
    if(!live) return null;
    return {p:live.p,lim:D.limite,jf:function(id){ return joueur(D,id); },
      titre:'Journée '+live.jr.num+' · partie '+live.p.num,
      noter:function(){ ouvrirManche(); }};
  }
  if(modeTable.source==='folk'){
    var F=folkloreEtat(); if(!F.partie) return null;
    return {p:F.partie,lim:D.limite,jf:function(id){ return joueur(D,id); },titre:'Partie folklorique',
      noter:function(){ ouvrirFolkManche(); }};
  }
  if(modeTable.source==='libre'){
    var L=libreEtat(); if(!L.partie) return null;
    return {p:L.partie,lim:libreLim(L.partie),jf:function(id){ return joueur(D,id); },titre:'Partie libre',
      noter:function(){ quitterTable(); vue='libre'; render();
        setTimeout(function(){ var i=$('[data-lb-pts]'); if(i){ i.scrollIntoView({block:'center'}); i.focus(); } },80); }};
  }
  if(modeTable.source==='tournoi'&&typeof contexteTableTournoi==='function')
    return contexteTableTournoi();
  return null;
}
function ouvrirTable(source){
  modeTable={source:source||'champ'};
  if(typeof mn3Fermer==='function') mn3Fermer({sec:true});
  garderEcranAllume(true);
  try{
    var de=document.documentElement;
    if(de.requestFullscreen) de.requestFullscreen().catch(function(){});
  }catch(e){}
  retour('choix');
  dessinerTable();
}
function quitterTable(){
  modeTable=null;
  if(typeof T3_TB!=='undefined'&&T3_TB&&!T3_TB.fini) tb3Detruire(T3_TB);
  garderEcranAllume(false);
  try{ if(document.fullscreenElement&&document.exitFullscreen) document.exitFullscreen(); }catch(e){}
  $('#modale').innerHTML='';
  render();
}
function garderEcranAllume(oui){
  try{
    if(oui&&navigator.wakeLock&&!verrouEcran){
      navigator.wakeLock.request('screen').then(function(v){ verrouEcran=v; },function(){});
    } else if(!oui&&verrouEcran){
      verrouEcran.release().catch(function(){}); verrouEcran=null;
    }
  }catch(e){}
}
/* ---------- mode table : tout ce qui compte pour la manche, lisible de loin ----------
   rôles de table, pouvoirs de partie et de manche avec leur règle, joueurs
   désignés par la machine, fruits défendus dévoilés. */
function tableTirsVisibles(p){
  if(!p.regles||typeof tirsDe!=='function') return [];
  var t=tirsDe(p)||{}, l=[];
  Object.keys(t).forEach(function(k){
    var T=TIRS[k]; if(!T||T.cache||T.secret||t[k]==null||k==='roue'||k==='pouvoir'||k==='effets') return;
    if(k==='cible'||k==='madaraRes') return;
    var v; try{ v=nomTir(k,t[k]); }catch(e){ return; }
    l.push({k:k,emo:T.emo,titre:T.titre,v:v,id:T.carte===true?null:t[k]});
  });
  return l;
}
function tableBadges(p,id){
  var b=[];
  var RL=rolesLumiere(p); if(RL) ROLES.forEach(function(r){ if(RL[r.cle]===id) b.push(r.emoji); });
  tableTirsVisibles(p).forEach(function(x){ if(x.id===id) b.push(x.emo); });
  (p.fruits||[]).forEach(function(f){ if(f.revele&&f.qui===id){ var fr=fruitDe(f.cle); if(fr) b.push(fr.emo); } });
  return b.length?'<div class="tb-bd">'+b.join(' ')+'</div>':'';
}
/* un fruit dévoilé : une puce qui s'ouvre comme un encadré de pouvoir */
function puceFruit(F,f,j){
  var cle='fruit:'+f.cle+':'+f.qui, reste=Math.max(0,F.util-(f.util||0));
  return '<button class="tbi-t'+encOuv(cle)+'"'+encAttr(cle,F.emo,F.nom)+' style="--c:'+((F.d&&(F.d.lueur||F.d.c1))||'#F5B841')+'">'+F.emo+' '+esc(j.nom)+' · '+esc(F.nom)+' <b>'+(f.util||0)+'/'+F.util+'</b>'
    +'<span class="tbi-qh"><i style="color:'+(j.couleur||'#F3EEE4')+'">'+esc(j.nom)+'</i></span><span class="tbi-rg">'+esc(F.pouvoir)+' <i class="or">'+(reste?'Encore '+reste+' fois.':'Déjà utilisé.')+'</i></span></button>';
}
function tableInfos(p,c){
  if(p.fait) return '';
  var h='';
  var RL=rolesLumiere(p); if(RL){
    var rs=ROLES.filter(function(r){ return RL[r.cle]; }).map(function(r){ var j=c.jf(RL[r.cle])||{nom:'?',couleur:'#999'};
      return '<span class="tbi-r" style="--c:'+j.couleur+'">'+r.emoji+' <b>'+esc(j.nom)+'</b> '+esc(r.titre.replace('Qui ','').replace(' ?',''))+'</span>'; });
    if(rs.length) h+='<div class="tbi-roles">'+rs.join('')+'</div>';
  }
  if(p.regles&&p.regles.length){
    var R=(typeof reglesManche==='function'?reglesManche(p):p.regles).slice();
    pouvoirsManche(p).forEach(function(cle){ if(R.indexOf(cle)<0) R.push(cle); });
    var cartes=R.map(function(cle){ var r=regleDe(cle); if(!r) return '';
      return '<button class="tbi-p'+(r.cat==='manche'?' m':'')+encOuv(cle)+'"'+encAttr(cle,r.emo,r.nom)+' style="--c:'+r.c+'"><span class="tbi-pt"><span class="tbi-e">'+r.emo+'</span><b>'+esc(r.nom)+'</b>'
        +'<span class="tbi-k">'+(r.cat==='manche'?'manche':'partie')+'</span></span><span class="tbi-c">'+esc(courtPour(r,p))+'</span>'
        +'<span class="tbi-rg">'+ditDe(cle,p,c.jf)+'</span></button>'; }).join('');
    if(cartes) h+='<div class="tbi-pv">'+cartes+'</div>';
  }
  var tv=tableTirsVisibles(p);
  if(tv.length) h+='<div class="tbi-tirs">'+tv.map(function(x){
    var j=x.id?c.jf(x.id):null;
    return '<span class="tbi-t"'+(j?' style="--c:'+j.couleur+'"':'')+'>'+x.emo+' '+esc(x.titre)+' : <b>'+esc(x.v)+'</b></span>'; }).join('')+'</div>';
  var fr=(p.fruits||[]).filter(function(f){ return f.revele; });
  if(fr.length) h+='<div class="tbi-tirs">'+fr.map(function(f){ var F=fruitDe(f.cle), j=c.jf(f.qui)||{nom:'?'};
    return F?puceFruit(F,f,j):''; }).join('')+'</div>';
  return h?'<div class="tbi">'+h+'</div>':'';
}
/* en 3D : une grande bande en haut. Une carte par pouvoir (le joueur désigné est écrit
   dessus), les rôles à côté du titre. À la souris ou au doigt, la carte s'ouvre sur place
   avec l'essentiel du pouvoir (encadres.js). */
function tableInfos3D(p,c){
  if(p.fait) return '';
  var qui='', cartes=[], tv=tableTirsVisibles(p), t=p.regles?(tirsDe(p)||{}):{}, vus={};
  var nom=function(j,v){ return '<i style="color:'+(j?j.couleur:'#FFD23F')+'">'+esc(j?j.nom:v)+'</i>'; };
  var RL=rolesLumiere(p); if(RL) ROLES.forEach(function(r){ var id=RL[r.cle]; if(!id) return; var j=c.jf(id)||{nom:'?',couleur:'#999'};
    qui+='<span class="tbi-r" data-lum="'+r.cle+'" style="--c:'+j.couleur+'">'+r.emoji+' <b>'+esc(j.nom)+'</b> '+esc(r.titre.replace('Qui ','').replace(' ?',''))+'</span>'; });
  if(p.regles&&p.regles.length){
    var R=reglesManche(p).slice(); pouvoirsManche(p).forEach(function(cle){ if(R.indexOf(cle)<0) R.push(cle); });
    R.forEach(function(cle){ var r=regleDe(cle); if(!r) return;
      if(cle==='chaos'){ qui+='<button class="tbi-r'+encOuv(cle)+'"'+encAttr(cle,r.emo,r.nom)+' style="--c:'+r.c+'">'+r.emo+' <b>Chaos total</b><span class="tbi-rg">'+ditDe(cle,p,c.jf)+'</span></button>'; return; }
      var des=tv.filter(function(x){ return cleTir(x.k)===cle; }).map(function(x){ vus[x.k]=1;
        var vc=TIRS[x.k].victime, v=vc&&t[vc]?c.jf(t[vc]):null; return nom(x.id?c.jf(x.id):null,x.v)+(v?' \u2192 '+nom(v):''); }).join(' et ');
      if(cle==='derby') des=duoDerby(p).map(function(id){ return nom(c.jf(id)); }).join(' et ');
      quiClassement(p).forEach(function(x){ if(x.k===cle) des=x.q.map(function(id){ var j=c.jf(id); return nom(j)+(x.v?' '+esc(x.v[id]):''); }).join(x.v?', ':' et '); });
      cartes.push('<button class="tbi-p'+(r.cat==='manche'?' m':'')+encOuv(cle)+'"'+encAttr(cle,r.emo,r.nom)+' style="--c:'+r.c+'"><span class="tbi-pt"><span class="tbi-e">'+r.emo+'</span><b>'+esc(r.nom)+'</b>'
        +(des?'<span class="tbi-qn">'+des+'</span>':'')+'</span><span class="tbi-c">'+esc(courtPour(r,p))+'</span><span class="tbi-rg">'+ditDe(cle,p,c.jf)+'</span></button>'); });
  }
  tv.forEach(function(x){ if(vus[x.k]) return; var j=x.id?c.jf(x.id):null; qui+='<span class="tbi-t"'+(j?' style="--c:'+j.couleur+'"':'')+'>'+x.emo+' '+esc(x.titre)+' : <b>'+esc(x.v)+'</b></span>'; });
  (p.fruits||[]).forEach(function(f){ if(!f.revele) return; var F=fruitDe(f.cle), j=c.jf(f.qui)||{nom:'?'}; if(F) qui+=puceFruit(F,f,j); });
  var n=cartes.length, large=n<=6?n:Math.min(6,Math.ceil(n/2)), moyen=n<=4?n:Math.min(4,Math.ceil(n/2));
  return (qui||n)?'<div class="tbi">'+(qui?'<div class="tbi-qui">'+qui+'</div>':'')
    +(n?'<div class="tbi-pv'+(n<=3?' peu':'')+'" style="--n:'+large+';--m:'+moyen+'">'+cartes.join('')+'</div>':'')+'</div>':'';
}
function dessinerTable(){
  if(typeof MIROIR!=='undefined'&&MIROIR.actif) return;
  var c=contexteTable();
  if(!c){ quitterTable(); return; }
  var p=c.p, lim=c.lim, t=cumuls(p), actifs=encoreEnJeu(p,lim);
  var ch=p.fait?{}:((p.manches||[]).length?chancesVictoire(D,p,lim,1000):{});
  var ordre=p.joueurs.slice().sort(function(a,b){
    var ha=actifs.indexOf(a)<0, hb=actifs.indexOf(b)<0;
    if(ha!==hb) return ha?1:-1;
    return t[a]-t[b];
  });
  var tuiles=ordre.map(function(id,k){
    var j=c.jf(id), hors=actifs.indexOf(id)<0&&!(p.fait&&p.premier===id);
    var pct=Math.max(0,Math.min(100,Math.round(t[id]/lim*100)));
    var teinte=pct<60?'var(--vert)':(pct<85?'var(--or)':'var(--rouge)');
    var gagne=p.fait&&p.premier===id;
    return '<div class="tb-j'+(hors?' hors':'')+(gagne?' gagne':'')
      +(!hors&&!p.fait&&k===0?' tb-lead':'')+'" data-j="'+esc(id)+'" style="--c:'+j.couleur+'">'
      +'<div class="tb-n">'+(gagne?'\u{1F451} ':'')+esc(j.nom)+'</div>'+tableBadges(p,id)
      +'<div class="tb-s">'+t[id]+'</div>'
      +'<div class="tb-g"><i style="width:'+pct+'%;background:'+(hors?'var(--rouge)':teinte)+'"></i></div>'
      +(hors||gagne?'':margeHTML(t[id],lim,false,false,'tb:'+(p.id||'folk')+':'+id,true))
      +'<div class="tb-x">'+(hors?'éliminé'
        :(p.fait?(gagne?'vainqueur':'')
          :(ch[id]!==undefined?pctTexte(ch[id])+' % de chances':(lim-t[id])+' pts de marge')))
      +'</div></div>';
  }).join('');
  /* en 3D, la scène lit data-scene ; la grille reste là pour le repli et les lecteurs d'écran */
  var en3d=typeof tb3Voulu==='function'&&tb3Voulu()&&tb3Possible(), infos=en3d?tableInfos3D(p,c):tableInfos(p,c), pret=en3d&&T3_TB&&!T3_TB.fini;
  $('#modale').innerHTML='<div class="tb'+(en3d?' tb3':'')+(pret?' ok3d':'')+'" id="tb"'+(p.fait?'':' data-tour="'+esc(JSON.stringify(ordreTour(p,lim,c.jf)))+'"')+'>'
    +(en3d?'<div id="tb3d" data-scene="'+esc(JSON.stringify(tb3Donnees(c,p,lim,t,actifs,ch,ordre)))+'"></div>':'')
    +'<div class="tb-h" data-tb3-haut="1"><div><div class="tb-e">'+esc(c.titre)+'</div>'
    +'<div class="tb-m">'+(p.fait?'Partie terminée':'Manche '+((p.manches||[]).length+1))+'</div></div>'
    +'<div class="tb-act">'+(typeof tb3Voulu==='function'&&T3.etat!=='non'?'<button class="tb-q tb-vue" data-tb3-mode="1" aria-label="'+(en3d?'Passer en vue simple':'Passer en 3D')+'">'+(en3d?'2D':'3D')+'</button>':'')
    +'<button class="tb-q" data-tb-quitter="1" aria-label="Quitter le mode table">✕</button></div></div>'
    +(en3d?'':blocCommentaire(commentaire(p,lim,c.jf)))
    +(infos?(en3d?'<div class="tb-cote" data-tb3-cote="1">'+infos+'</div>':infos):'')
    +'<div class="tb-grille n'+p.joueurs.length+'">'+tuiles+'</div>'
    +'<div class="tb-bas" data-tb3-bas="1">'+(en3d?blocCommentaire(commentaire(p,lim,c.jf)):'')
    +(p.fait?'':'<button class="btn p xl tb-noter" data-tb-noter="1">'
      +'Noter la manche '+((p.manches||[]).length+1)+'</button>')+'</div>'
    +'</div>';
  if(en3d) try{ monterTB3(); }catch(e){}
  $('[data-tb-quitter]').onclick=quitterTable;
  animerMarges();
  var bn=$('[data-tb-noter]');
  if(bn) bn.onclick=function(){ retour('clic'); c.noter(); };
}

/* ============================================================
   PLUSIEURS CHAMPIONNATS
   Le championnat ouvert vit sous la clé habituelle ; les autres sont
   rangés chacun sous sa propre clé. Un index garde la liste, pour
   les afficher sans tout charger.
   ============================================================ */
var CLE_LISTE='coq:liste';
var champsEtat=null;   /* la feuille « Mes championnats » */

function cleChamp(id){ return 'coq:ch:'+id; }
function lireListe(){
  try{
    var l=JSON.parse(localStorage.getItem(CLE_LISTE)||'null');
    if(l&&Array.isArray(l.ids)) return l;
  }catch(e){}
  return {actif:null,ids:[]};
}
function ecrireListe(l){ try{ localStorage.setItem(CLE_LISTE,JSON.stringify(l)); }catch(e){} }
function resumeChamp(d){
  return {id:d.id,nom:d.nom,maj:d.maj||d.cree||0,cree:d.cree||0,
    np:partiesJouees(d).length,nj:d.joueurs.length,nt:(d.tournois||[]).length};
}
function estVide(d){ return !d||(!d.joueurs.length&&!d.journees.length); }

/* tient l'index à jour pour le championnat ouvert */
function majIndex(){
  var avant=null;
  try{ avant=localStorage.getItem(CLE_LISTE); }catch(e){}
  /* rien à indexer tant qu'un téléphone neuf n'a rien saisi */
  if(!avant&&estVide(D)) return;
  var l=lireListe();
  l.actif=D.id;
  var r=resumeChamp(D), trouve=false;
  l.ids=l.ids.map(function(x){ if(x.id===D.id){ trouve=true; return r; } return x; });
  if(!trouve) l.ids.push(r);
  /* une entrée sans données (ni ouverte, ni rangée) n'a plus lieu d'être */
  l.ids=l.ids.filter(function(x){
    if(x.id===D.id) return true;
    try{ return localStorage.getItem(cleChamp(x.id))!==null; }catch(e){ return true; }
  });
  /* on n'écrit que si l'index a changé */
  if(JSON.stringify(l)!==avant) ecrireListe(l);
}
function lireChamp(id){
  if(D&&D.id===id) return D;
  try{
    var b=localStorage.getItem(cleChamp(id));
    if(b){ var d=JSON.parse(b); if(d&&d.joueurs&&d.journees) return migrer(d); }
  }catch(e){}
  return null;
}
function rangerChamp(d){
  try{ localStorage.setItem(cleChamp(d.id),JSON.stringify(d)); return true; }
  catch(e){ return false; }
}
/* inscrit (ou met à jour) un championnat rangé dans l'index */
function indexerChamp(d){
  var l=lireListe(), r=resumeChamp(d), trouve=false;
  l.ids=l.ids.map(function(x){ if(x.id===d.id){ trouve=true; return r; } return x; });
  if(!trouve) l.ids.push(r);
  ecrireListe(l);
}
function oublierEtatUI(){
  tirage=null; brouillon=null; plie={}; roue=null; folkBrouillon=null; prepa=null;
  statsQui=null; confirmer=null; duelA=null; duelB=null;
  if(typeof modeTable!=='undefined'&&modeTable){ modeTable=null; garderEcranAllume(false); }
  if(typeof tournoiOuvert!=='undefined') tournoiOuvert=null;
}

/* ---------- les gestes ---------- */
function ouvrirChamp(id){
  if(id===D.id){ fermerModale(); return; }
  var cible=lireChamp(id);
  if(!cible){ toast('Championnat introuvable'); return; }
  sauver();
  if(!estVide(D)&&!rangerChamp(D)){ toast('Plus de place sur ce téléphone'); return; }
  D=cible;
  try{ localStorage.removeItem(cleChamp(id)); }catch(e){}
  dernierEtat=null;
  oublierEtatUI(); sauver(); majIndex(); nuageEcouter();
  fermerModale(); vue='menu'; render();
  retour('badge'); toast('« '+D.nom+' » ouvert','ok');
}
function creerChamp(nom,memesJoueurs){
  sauver();
  if(!estVide(D)&&!rangerChamp(D)){ toast('Plus de place sur ce téléphone'); return; }
  var ancien=D;
  D=migrer(neuf());
  D.id=uid(); D.cree=Date.now();
  D.nom=(nom||'').trim()||'Championnat du Coq';
  if(memesJoueurs) D.joueurs=ancien.joueurs.map(function(j){
    return {id:j.id,nom:j.nom,couleur:j.couleur}; });
  /* profils uniques : un nouveau championnat connaît déjà tout le monde */
  try{ profilsAbsents().forEach(function(p){ if(D.joueurs.length<12) D.joueurs.push({id:p.id,nom:p.nom,couleur:p.couleur}); }); }catch(e){}
  /* on garde les mêmes réglages de jeu */
  D.limite=ancien.limite; D.bonus=ancien.bonus;
  D.bareme={victoire:ancien.bareme.victoire,finale:ancien.bareme.finale};
  D.journeesPrevues=ancien.journeesPrevues;
  dernierEtat=null;
  oublierEtatUI(); sauver(); majIndex(); nuageEcouter();
  fermerModale(); vue='menu'; render();
  retour('badge'); toast('« '+D.nom+' » est prêt','ok');
}
function renommerChamp(id,nom){
  nom=(nom||'').trim(); if(!nom) return;
  if(id===D.id){ D.nom=nom; sauver(); }
  else {
    var d=lireChamp(id); if(!d) return;
    d.nom=nom; d.maj=Date.now(); rangerChamp(d); indexerChamp(d); nuagePousserChamp(d);
  }
  render(); dessinerChamps(); toast('Renommé','ok');
}
function supprimerChamp(id){
  var d=lireChamp(id);
  if(d){ var avant=D; D=d; instantane(true); D=avant; }
  nuageSupprimer(id);
  if(id!==D.id){
    try{ localStorage.removeItem(cleChamp(id)); }catch(e){}
    var l=lireListe(); l.ids=l.ids.filter(function(x){ return x.id!==id; }); ecrireListe(l);
    dessinerChamps(); toast('Championnat supprimé','ok'); return;
  }
  /* on supprime celui qui est ouvert : on bascule sur le plus récent des autres */
  var l2=lireListe();
  l2.ids=l2.ids.filter(function(x){ return x.id!==id; }); ecrireListe(l2);
  var autres=l2.ids.slice().sort(function(a,b){ return (b.maj||0)-(a.maj||0); });
  var suivant=null;
  for(var i=0;i<autres.length&&!suivant;i++) suivant=lireChamp(autres[i].id);
  if(suivant){
    D=suivant; try{ localStorage.removeItem(cleChamp(suivant.id)); }catch(e){}
  } else { D=migrer(neuf()); D.id=uid(); }
  dernierEtat=null;
  oublierEtatUI(); sauver(); majIndex(); nuageEcouter();
  fermerModale(); vue='menu'; render(); toast('Championnat supprimé','ok');
}

/* ---------- la feuille « Mes championnats » ---------- */
function ouvrirChamps(){ champsEtat={edite:null,supprime:null,nouveau:false}; dessinerChamps(); }
function listeChamps(){
  majIndex();
  return lireListe().ids.slice().sort(function(a,b){
    if(a.id===D.id) return -1; if(b.id===D.id) return 1;
    return (b.maj||0)-(a.maj||0);
  });
}
function dessinerChamps(){
  if(!champsEtat) return;
  var s=champsEtat;
  var lignes=listeChamps().map(function(c,i){
    var actif=c.id===D.id;
    var teinte=COULEURS[i%COULEURS.length];
    if(s.edite===c.id)
      return '<div class="ch-c edit" style="--c:'+teinte+'">'
        +'<input class="ch-in" id="chnom" maxlength="40" value="'+esc(c.nom)+'">'
        +'<div class="duo" style="margin-top:8px"><button class="btn" data-ch-annule="1">Annuler</button>'
        +'<button class="btn p" data-ch-renomme="'+c.id+'">Renommer</button></div></div>';
    if(s.supprime===c.id)
      return '<div class="ch-c sup" style="--c:'+teinte+'">'
        +'<div class="ch-n">Supprimer « '+esc(c.nom)+' » ?</div>'
        +'<p class="ch-d">'+c.np+' partie'+(c.np>1?'s':'')+' seront effacées. '
        +'Une copie reste dans les sauvegardes automatiques.</p>'
        +'<div class="duo" style="margin-top:8px"><button class="btn" data-ch-annule="1">Non</button>'
        +'<button class="btn rouge" data-ch-sup-ok="'+c.id+'">Oui, supprimer</button></div></div>';
    return '<div class="ch-c'+(actif?' actif':'')+'" style="--c:'+teinte+'">'
      +'<button class="ch-ouvre" data-ch-ouvre="'+c.id+'">'
        +'<span class="ch-ic">\u{1F3C6}</span>'
        +'<span class="ch-tx"><span class="ch-n">'+esc(c.nom)+'</span>'
        +'<span class="ch-d">'+c.nj+' joueur'+(c.nj>1?'s':'')+' · '+c.np+' partie'+(c.np>1?'s':'')
        +(c.nt?' · '+c.nt+' tournoi'+(c.nt>1?'s':''):'')
        +(c.maj?' · '+depuisQuand(c.maj):'')+'</span></span>'
        +(actif?'<span class="ch-on">ouvert</span>':'<span class="ch-go">Ouvrir ›</span>')
      +'</button>'
      +'<div class="ch-act"><button data-ch-edite="'+c.id+'">✏️ Renommer</button>'
      +'<button data-ch-sup="'+c.id+'">\u{1F5D1}️ Supprimer</button></div></div>';
  }).join('');

  var nouveau=s.nouveau
    ?'<div class="ch-c nv"><div class="ch-n" style="margin-bottom:8px">Nouveau championnat</div>'
      +'<input class="ch-in" id="chnouveau" maxlength="40" placeholder="Saison 2027, Coq d’été…">'
      +'<label class="ch-cb"><input type="checkbox" id="chmemes"'+(D.joueurs.length?' checked':'')+'>'
      +' Reprendre les joueurs de « '+esc(D.nom)+' »</label>'
      +'<div class="duo" style="margin-top:10px"><button class="btn" data-ch-annule="1">Annuler</button>'
      +'<button class="btn p" data-ch-cree="1">Créer</button></div></div>'
    :'<button class="btn p" data-ch-nouveau="1" style="width:100%">+ Nouveau championnat</button>';

  $('#modale').innerHTML='<div class="ov" id="ov"><div class="feuille">'
    +'<div class="poignee"></div>'
    +'<h2>Mes championnats</h2>'
    +'<p class="aide" style="margin-bottom:14px">Chacun a ses joueurs, son classement, '
    +'ses statistiques et ses tournois. Tu passes de l’un à l’autre quand tu veux.</p>'
    +'<div class="ch-l">'+lignes+'</div>'
    +nouveau
    +'<div class="pied"><button class="btn ghost" data-fermer="1" style="flex:1">Fermer</button></div>'
    +'</div></div>';

  var ov=$('#ov');
  ov.addEventListener('click',function(e){ if(e.target.id==='ov') fermerChamps(); });
  $('[data-fermer]').onclick=fermerChamps;
  $$('[data-ch-ouvre]').forEach(function(b){
    b.onclick=function(){ var id=b.getAttribute('data-ch-ouvre'); champsEtat=null; ouvrirChamp(id); }; });
  $$('[data-ch-edite]').forEach(function(b){
    b.onclick=function(){ s.edite=b.getAttribute('data-ch-edite'); s.supprime=null; dessinerChamps();
      var z=document.getElementById('chnom'); if(z){ z.focus(); z.select(); } }; });
  $$('[data-ch-sup]').forEach(function(b){
    b.onclick=function(){ s.supprime=b.getAttribute('data-ch-sup'); s.edite=null; retour('clic'); dessinerChamps(); }; });
  $$('[data-ch-annule]').forEach(function(b){
    b.onclick=function(){ s.edite=null; s.supprime=null; s.nouveau=false; dessinerChamps(); }; });
  var br=$('[data-ch-renomme]');
  if(br) br.onclick=function(){
    renommerChamp(br.getAttribute('data-ch-renomme'),document.getElementById('chnom').value);
    s.edite=null; dessinerChamps(); };
  var bs=$('[data-ch-sup-ok]');
  if(bs) bs.onclick=function(){ var id=bs.getAttribute('data-ch-sup-ok'); s.supprime=null;
    supprimerChamp(id); };
  var bn=$('[data-ch-nouveau]');
  if(bn) bn.onclick=function(){ s.nouveau=true; s.edite=null; s.supprime=null; dessinerChamps();
    var z=document.getElementById('chnouveau'); if(z) z.focus(); };
  var bc=$('[data-ch-cree]');
  if(bc) bc.onclick=function(){
    var nom=document.getElementById('chnouveau').value;
    var memes=document.getElementById('chmemes').checked;
    champsEtat=null; creerChamp(nom,memes); };
}
function fermerChamps(){ champsEtat=null; fermerModale(); }

/* ============================================================
   LA SAUVEGARDE EN LIGNE
   Quand l'app est ouverte depuis son lien claude.ai, chaque changement
   part tout seul en ligne, quelques instants après. On retrouve tout
   sur n'importe quel appareil connecté au même compte, et les amis à
   qui on partage le lien suivent le championnat en direct.

   Hors de claude.ai (fichier ouvert à la main), rien ne change : tout
   reste sur le téléphone, comme avant.

   Découpage : un document par championnat (réglages, joueurs, folklore)
   et un document par journée et par tournoi, pour rester loin de la
   limite de taille d'un document et n'envoyer que ce qui a bougé.
   ============================================================ */
var nuage={db:null,ecrivain:true,etat:'local',ecrit:{},vol:false,encore:false,
           minuteur:null,desab:null,derniere:null,attente:null};

function nuageActif(){ return !!nuage.db; }
function etatNuage(e){
  nuage.etat=e;
  if(e==='ok') nuage.derniere=Date.now();
  var p=document.getElementById('nuage');
  if(p){ p.className='nuage '+e; p.setAttribute('aria-label',texteNuage()); }
}
function texteNuage(){
  return ({local:'Sauvegarde sur ce téléphone uniquement',synchro:'Synchronisation…',
    attente:'Modification à envoyer',envoi:'Envoi en ligne…',
    ok:'Sauvegardé en ligne',erreur:'Hors ligne : nouvel essai bientôt',
    plein:'Espace en ligne plein',lecture:'Lecture seule : tu suis ce championnat en direct'})[nuage.etat]||'';
}
function puceNuage(){
  if(!nuage.db) return '';
  return '<button class="nuage '+nuage.etat+'" id="nuage" data-nuage="1" aria-label="'
    +esc(texteNuage())+'"><i></i></button>';
}

/* ---------- découper / recoller ---------- */
function cloneJSON(o){ return JSON.parse(JSON.stringify(o)); }
function decouper(d){
  var meta={};
  Object.keys(d).forEach(function(k){ if(k!=='journees'&&k!=='tournois') meta[k]=d[k]; });
  meta.ordreJ=d.journees.map(function(j){ return j.id; });
  meta.ordreT=(d.tournois||[]).map(function(t){ return t.id; });
  return {meta:meta,journees:d.journees,tournois:d.tournois||[]};
}
function recoller(meta,jdocs,tdocs){
  var d={};
  Object.keys(meta).forEach(function(k){ if(k!=='ordreJ'&&k!=='ordreT') d[k]=meta[k]; });
  d.journees=(meta.ordreJ||[]).map(function(id){ return jdocs[id]; }).filter(Boolean);
  d.tournois=(meta.ordreT||[]).map(function(id){ return tdocs[id]; }).filter(Boolean);
  return migrer(d);
}

/* ---------- envoyer ---------- */
function nuagePlanifier(){
  if(!nuage.db||!nuage.ecrivain||estVide(D)) return;
  clearTimeout(nuage.minuteur);
  etatNuage('attente');
  nuage.minuteur=setTimeout(function(){ nuagePousserChamp(D); },1200);
}
/* Un seul envoi à la fois ; ce qui arrive pendant l'envoi repart juste après. */
function nuagePousserChamp(d){
  if(!nuage.db||!nuage.ecrivain||!d||estVide(d)) return Promise.resolve();
  if(nuage.vol){ nuage.encore=d; return Promise.resolve(); }
  nuage.vol=true; etatNuage('envoi');
  var db=nuage.db, id=d.id, p=decouper(cloneJSON(d));
  var ec=nuage.ecrit[id]=nuage.ecrit[id]||{};
  var ops=[];
  p.journees.forEach(function(j){
    var s=JSON.stringify(j);
    if(ec['j:'+j.id]!==s) ops.push(function(){
      return db.doc('champs/'+id+'/journees/'+j.id).set(j).then(function(){ ec['j:'+j.id]=s; }); });
  });
  p.tournois.forEach(function(t){
    var s=JSON.stringify(t);
    if(ec['t:'+t.id]!==s) ops.push(function(){
      return db.doc('champs/'+id+'/tournois/'+t.id).set(t).then(function(){ ec['t:'+t.id]=s; }); });
  });
  /* ce qui a disparu en local disparaît en ligne */
  Object.keys(ec).forEach(function(k){
    var gone=(k.indexOf('j:')===0&&p.meta.ordreJ.indexOf(k.slice(2))<0)
           ||(k.indexOf('t:')===0&&p.meta.ordreT.indexOf(k.slice(2))<0);
    if(gone) ops.push(function(){
      var col=k.charAt(0)==='j'?'journees':'tournois';
      return db.doc('champs/'+id+'/'+col+'/'+k.slice(2)).delete().then(function(){ delete ec[k]; }); });
  });
  /* le résumé en dernier : qui le lit trouve tout le reste déjà en place */
  var sm=JSON.stringify(p.meta);
  if(ec.meta!==sm) ops.push(function(){
    return db.doc('champs/'+id).set(p.meta).then(function(){ ec.meta=sm; }); });

  var suite=Promise.resolve();
  ops.forEach(function(op){ suite=suite.then(op); });
  return suite.then(function(){
    etatNuage('ok');
  },function(e){
    var code=e&&e.code;
    if(code==='invalid_argument'&&!estVide(d)&&ops.length){
      /* une écriture refusée : ce visiteur ne peut que lire */
      nuage.ecrivain=false; etatNuage('lecture');
    } else etatNuage(code==='quota_exceeded'?'plein':'erreur');
    if(code==='unavailable'||!code) setTimeout(nuagePlanifier,8000);
  }).then(function(){
    nuage.vol=false;
    if(nuage.encore){ var n=nuage.encore; nuage.encore=false; return nuagePousserChamp(n); }
  });
}

/* ---------- recevoir ---------- */
function nuageTirer(id){
  var db=nuage.db;
  return Promise.all([
    db.doc('champs/'+id).get(),
    db.collection('champs/'+id+'/journees').get(),
    db.collection('champs/'+id+'/tournois').get()
  ]).then(function(r){
    if(!r[0].exists) return null;
    var meta=r[0].data(), jd={}, td={};
    var ec=nuage.ecrit[id]=nuage.ecrit[id]||{};
    r[1].docs.forEach(function(s){ var v=s.data(); jd[s.id]=cloneJSON(v); ec['j:'+s.id]=JSON.stringify(v); });
    r[2].docs.forEach(function(s){ var v=s.data(); td[s.id]=cloneJSON(v); ec['t:'+s.id]=JSON.stringify(v); });
    ec.meta=JSON.stringify(meta);
    var d=recoller(cloneJSON(meta),jd,td);
    d.id=id;
    return d;
  });
}
/* applique une version arrivée d'ailleurs, sans la renvoyer */
function appliquerDistant(d){
  if(d.id===D.id){
    D=d; ecrireLocal();
    if(!$('#ov')) render(); else nuage.attente=true;
  } else { rangerChamp(d); indexerChamp(d); }
}
function nuageEcouter(){
  if(!nuage.db) return;
  if(nuage.desab){ try{ nuage.desab(); }catch(e){} nuage.desab=null; }
  var id=D.id;
  nuage.desab=nuage.db.doc('champs/'+id).onSnapshot(function(s){
    if(!s.exists||s.metadata.hasPendingWrites||id!==D.id) return;
    var m=s.data()||{};
    if((m.maj||0)<=(D.maj||0)) return;
    nuageTirer(id).then(function(d){
      if(d&&d.id===D.id&&(d.maj||0)>(D.maj||0)){
        appliquerDistant(d);
        toast(nuage.ecrivain?'Mis à jour depuis un autre appareil':'Le championnat vient d’avancer','ok');
      }
    },function(){});
  },function(){ etatNuage('erreur'); });
}
function nuageSupprimer(id){
  if(!nuage.db||!nuage.ecrivain) return;
  var db=nuage.db;
  Promise.all([db.collection('champs/'+id+'/journees').get(),
               db.collection('champs/'+id+'/tournois').get()]).then(function(r){
    var dels=[];
    r[0].docs.forEach(function(s){ dels.push(db.doc('champs/'+id+'/journees/'+s.id)); });
    r[1].docs.forEach(function(s){ dels.push(db.doc('champs/'+id+'/tournois/'+s.id)); });
    dels.push(db.doc('champs/'+id));
    var suite=Promise.resolve();
    dels.forEach(function(ref){ suite=suite.then(function(){ return ref.delete(); }); });
    return suite;
  }).then(function(){ delete nuage.ecrit[id]; },function(){});
}

/* ---------- au démarrage ---------- */
function initNuage(){
  if(typeof window==='undefined'||!window.claude||!window.claude.use) return;
  var db=null, user=null;
  window.claude.use('db').then(function(x){ db=x; if(!db) return null;
    return window.claude.use('user').catch(function(){ return null; });
  }).then(function(u){
    if(!db) return;
    user=u; nuage.db=db;
    var peut=user?user.can('data.write').catch(function(){ return null; }):Promise.resolve(null);
    return peut.then(function(ok){
      nuage.ecrivain=ok!==false;
      etatNuage('synchro'); render();
      return db.collection('champs').limit(200).get();
    }).then(function(liste){ return synchroniser(liste); });
  }).then(function(){
    if(!nuage.db) return;
    nuageEcouter();
    etatNuage(nuage.ecrivain?'ok':'lecture');
    render();
  },function(){ if(nuage.db) etatNuage('erreur'); });
}
function synchroniser(liste){
  var distants={};
  liste.docs.forEach(function(s){ var m=s.data()||{}; distants[s.id]={maj:m.maj||0,nom:m.nom}; });
  var idx=lireListe(), locaux={};
  idx.ids.forEach(function(x){ locaux[x.id]=x; });
  locaux[D.id]=resumeChamp(D);

  var aTirer=Object.keys(distants).filter(function(id){
    return !locaux[id]||distants[id].maj>(locaux[id].maj||0); });
  var aPousser=nuage.ecrivain?Object.keys(locaux).filter(function(id){
    return !distants[id]||(locaux[id].maj||0)>distants[id].maj; }):[];

  var suite=Promise.resolve();
  aTirer.forEach(function(id){
    suite=suite.then(function(){ return nuageTirer(id); }).then(function(d){
      if(d) appliquerDistant(d); });
  });
  aPousser.forEach(function(id){
    suite=suite.then(function(){ var d=lireChamp(id); return d?nuagePousserChamp(d):null; });
  });
  return suite.then(function(){
    /* un téléphone neuf : on ouvre le championnat le plus récent */
    if(estVide(D)){
      var l=lireListe().ids.filter(function(x){ return x.id!==D.id&&(x.np||x.nj); })
        .sort(function(a,b){ return (b.maj||0)-(a.maj||0); });
      if(l.length){
        var vide=D.id, d=lireChamp(l[0].id);
        if(d){
          D=d; try{ localStorage.removeItem(cleChamp(d.id)); }catch(e){}
          ecrireLocal();
          var li=lireListe(); li.ids=li.ids.filter(function(x){ return x.id!==vide; });
          li.actif=D.id; ecrireListe(li);
        }
      }
    }
    majIndex();
  });
}

/* ============================================================
   LE MENU LATÉRAL
   Tout l'app à portée de pouce, en gros : on ouvre, on touche,
   on y est.
   ============================================================ */
var TIROIR=[
  {titre:'Jouer',items:[
    {v:'menu',emo:'\u{1F3E0}',nom:'Accueil',sous:'Les raccourcis'},
    {v:'partie',emo:'\u{1F3C6}',nom:'Championnat',sous:'Lancer ou reprendre une partie'},
    {v:'tournoi',emo:'⚔️',nom:'Tournoi',sous:'Tables, qualifiés, finale'},
    {v:'folklore',emo:'\u{1F3A1}',nom:'Folklore',sous:'La roue et ses règles farfelues'}]},
  {titre:'Suivre',items:[
    {v:'classement',emo:'\u{1F947}',nom:'Classement',sous:'Points, podium, trophées'},
    {v:'journees',emo:'\u{1F4C5}',nom:'Journées',sous:'Toutes les soirées'},
    {v:'stats',emo:'\u{1F4CA}',nom:'Statistiques',sous:'Records, rôles, manches fatales'},
    {v:'profils',emo:'\u{1F464}',nom:'Profils',sous:'Fiches et badges'},
    {act:'bilan',emo:'\u{1F3AC}',nom:'Bilan de saison',sous:'La saison racontée en story'}]},
  {titre:'Plus',items:[
    {act:'champs',emo:'\u{1F5C2}️',nom:'Mes championnats',sous:'Changer, créer, renommer'},
    {v:'guide',emo:'\u{1F4D6}',nom:'Guide',sous:'Toutes les règles'},
    {v:'reglages',emo:'⚙️',nom:'Réglages',sous:'Joueurs, sauvegarde, son'}]}
];
var TIROIR_TEINTE={menu:'#3BF3FF',partie:'#FFD23F',tournoi:'#FF8A3B',folklore:'#FF3BD1',
  classement:'#FFD23F',journees:'#2DF5C3',stats:'#9B5CFF',profils:'#FF5C8A',bilan:'#FF3BD1',
  champs:'#3BF3FF',guide:'#FF8A3B',reglages:'#8AF0FF'};

function boutonTiroir(){
  return '<button class="burger" data-tiroir="1" aria-label="Ouvrir le menu">'
    +'<i></i><i></i><i></i></button>';
}
function ouvrirTiroir(){
  var z=document.getElementById('tiroir'); if(!z) return;
  var live=partieLive();
  var sections=TIROIR.map(function(s){
    return '<div class="ti-s">'+s.titre+'</div>'+s.items.map(function(it){
      var cle=it.v||it.act, actif=it.v&&(vue===it.v||SOUS[vue]===it.v);
      var info=it.sous;
      if(it.v==='partie'&&live&&!live.p.fait) info='● Partie en cours · manche '+(live.p.manches.length+1);
      return '<button class="ti-i'+(actif?' on':'')+'" '
        +(it.v?'data-ti-vue="'+it.v+'"':'data-ti-act="'+it.act+'"')
        +' style="--c:'+TIROIR_TEINTE[cle]+'">'
        +'<span class="ti-e">'+it.emo+'</span>'
        +'<span class="ti-t"><b>'+it.nom+'</b><small>'+info+'</small></span></button>';
    }).join('');
  }).join('');
  z.innerHTML='<div class="ti-fond" data-ti-fermer="1"></div>'
    +'<nav class="ti-p" aria-label="Menu principal">'
    +'<div class="ti-h"><div class="ti-logo">LE <em>COQ</em><span>by Wass</span></div>'
    +'<button class="ti-x" data-ti-fermer="1" aria-label="Fermer le menu">✕</button></div>'
    +'<button class="ti-champ" data-ti-act="champs"><small>Championnat ouvert</small>'
    +'<b>'+esc(D.nom)+'</b>'
    +(nuageActif()?'<span class="ti-nuage">☁️ '+esc(texteNuage())+'</span>':'')
    +'</button>'
    +sections+'</nav>';
  if(ECR.iphone) ecrRecaler(true);
  z.className='ouvert';
  retour('clic');
  $$('#tiroir [data-ti-fermer]').forEach(function(b){ b.onclick=fermerTiroir; });
  $$('#tiroir [data-ti-vue]').forEach(function(b){
    b.onclick=function(){
      vue=b.getAttribute('data-ti-vue');
      confirmer=null; statsQui=null;
      fermerTiroir(); retour('clic'); render(); window.scrollTo(0,0);
    };
  });
  $$('#tiroir [data-ti-act]').forEach(function(b){
    b.onclick=function(){
      var a=b.getAttribute('data-ti-act');
      fermerTiroir();
      if(a==='champs') ouvrirChamps();
      if(a==='bilan') ouvrirBilan();
    };
  });
}
function fermerTiroir(){
  var z=document.getElementById('tiroir'); if(!z) return;
  z.className='';
  setTimeout(function(){ if(z.className!=='ouvert') z.innerHTML=''; },260);
}

/* ---------- le décor : animé ou sobre ---------- */
function decorSobre(){
  try{ return localStorage.getItem('coq:decor')==='sobre'; }catch(e){ return false; }
}
function appliquerDecor(){
  if(document.body&&document.body.classList) document.body.classList.toggle('decor-sobre',decorSobre());
}
function reglerDecor(anime){
  try{ localStorage.setItem('coq:decor',anime?'anime':'sobre'); }catch(e){}
  appliquerDecor();
}

/* ============================================================
   LE BILAN DE SAISON
   La saison racontée comme une story : plein écran, une diapositive
   après l'autre, chacune sa couleur et son grand chiffre. On touche à
   droite pour avancer, à gauche pour revenir.
   ============================================================ */
var bilan=null;
var BILAN_DUREE=5200;

function diapositivesBilan(){
  var b=bilanSaison(D), out=[];
  var nom=function(id){ return esc(joueur(D,id).nom); };
  var heures=b.minutes>=60?Math.floor(b.minutes/60)+' h '+String(Math.round(b.minutes%60)).padStart(2,'0')
    :Math.round(b.minutes)+' min';
  out.push({fond:['#FF3BD1','#9B5CFF'],emo:'\u{1F3AC}',sur:'La saison de',
    grand:esc(b.nom),petit:'Ta saison, racontée en quelques images.',
    chiffres:[[b.parties,'parties'],[b.manches,'manches'],[b.journees,'journées'],
      [b.coqs,'coqs lancés']].concat(b.minutes?[[heures,'à jouer']]:[])});
  if(b.champion) out.push({fond:['#FFD23F','#FF8A3B'],emo:'\u{1F451}',sur:'En tête du championnat',
    grand:esc(b.champion.nom),compte:b.champion.pts,unite:'points',
    petit:b.champion.v+' victoire'+(b.champion.v>1?'s':'')+' en '+b.champion.j+' partie'+(b.champion.j>1?'s':'')+'.',
    teinte:b.champion.couleur});
  if(b.coqueur) out.push({fond:['#2DF5C3','#3BF3FF'],emo:'\u{1F413}',sur:'Le roi du coq',
    grand:esc(b.coqueur.nom),compte:Math.round(b.coqueur.tauxCoq*100),unite:'% de coqs réussis',
    petit:b.coqueur.coqsReussis+' coq'+(b.coqueur.coqsReussis>1?'s':'')+' parfait'
      +(b.coqueur.coqsReussis>1?'s':'')+' sur '+b.coqueur.coqs+' tentés.',teinte:b.coqueur.couleur});
  if(b.claque&&b.claque.score>0) out.push({fond:['#FF3B8E','#FF8A3B'],emo:'\u{1F4A3}',sur:'La plus grosse claque',
    grand:nom(b.claque.id),compte:b.claque.score,unite:'points en une seule manche',
    petit:'Une manche dont on parle encore.',teinte:joueur(D,b.claque.id).couleur});
  if(b.remontee) out.push({fond:['#9B5CFF','#3BF3FF'],emo:'\u{1F680}',sur:'La remontée de la saison',
    grand:nom(b.remontee.id),compte:b.remontee.retard,unite:'points de retard effacés',
    petit:'Mené de loin, et vainqueur quand même.',teinte:joueur(D,b.remontee.id).couleur});
  if(b.mur) out.push({fond:['#3BF3FF','#2DF5C3'],emo:'\u{1F9F1}',sur:'Le mur',
    grand:esc(b.mur.nom),compte:Math.round(b.mur.moy*10)/10,unite:'points par partie en moyenne',
    petit:'La défense la plus solide de la saison.',teinte:b.mur.couleur});
  if(b.rivalite){
    var A=joueur(D,b.rivalite.a), B=joueur(D,b.rivalite.b);
    out.push({fond:['#FF3BD1','#FFD23F'],emo:'⚔️',sur:'La rivalité',
      grand:esc(A.nom)+' <i>contre</i> '+esc(B.nom),duel:[b.rivalite.va,b.rivalite.vb],
      petit:b.rivalite.j+' face-à-face, et rien n’est réglé.'});
  }
  if(b.role&&b.role.ecart>0.05){
    var noms={commence:'Commencer',distribue:'Distribuer',note:'Noter'};
    out.push({fond:['#8AF0FF','#9B5CFF'],emo:'\u{1F340}',sur:'Le rôle porte-bonheur',
      grand:noms[b.role.cle],compte:Math.round(b.role.taux*100),unite:'% de victoires',
      petit:'Le hasard n’en donnerait que '+Math.round(b.role.attendu*100)+' %.'});
  }
  var phs=photosVisibles()?toutesPhotos():[];
  if(phs.length) out.push({fond:['#FF8A3B','#FF3BD1'],emo:'\u{1F4F8}',sur:'Les souvenirs',
    grand:phs.length+' photo'+(phs.length>1?'s':''),mosaique:phs.slice(-6).reverse(),
    petit:'Les soirées en images.'});
  out.push({fond:['#FFD23F','#FF3BD1'],emo:'\u{1F3C6}',sur:'Le podium',
    grand:b.champion?esc(b.champion.nom)+' <i>règne</i>':'À suivre',
    podium:b.podium,petit:'La saison continue : à la prochaine journée.'});
  return out;
}

function ouvrirBilan(){
  if(partiesJouees(D).length<2){ toast('Joue au moins deux parties pour avoir un bilan'); return; }
  bilan={diapos:diapositivesBilan(),i:0,minuteur:null,pause:false};
  retour('badge');
  dessinerBilan();
}
function fermerBilan(){
  if(!bilan) return;
  clearTimeout(bilan.minuteur); bilan=null;
  var z=document.getElementById('bilan'); if(z) z.remove();
}
function allerBilan(k){
  if(!bilan) return;
  if(k<0) k=0;
  if(k>=bilan.diapos.length){ fermerBilan(); return; }
  bilan.i=k; retour('clic'); dessinerBilan();
}
function dessinerBilan(){
  var z=document.getElementById('bilan');
  if(!z){ z=document.createElement('div'); z.id='bilan'; document.body.appendChild(z); }
  var s=bilan.diapos[bilan.i], n=bilan.diapos.length;
  var barres=bilan.diapos.map(function(_,k){
    return '<i class="'+(k<bilan.i?'vu':(k===bilan.i?'en':''))+'"><b style="animation-duration:'
      +BILAN_DUREE+'ms"></b></i>'; }).join('');
  var corps='';
  if(s.chiffres) corps='<div class="bi-ch">'+s.chiffres.map(function(c,k){
      return '<div style="--k:'+k+'"><b>'+c[0]+'</b><span>'+c[1]+'</span></div>'; }).join('')+'</div>';
  if(s.compte!==undefined) corps='<div class="bi-gros" data-compte="'+s.compte+'">'+s.compte+'</div>'
    +'<div class="bi-unite">'+s.unite+'</div>';
  if(s.duel) corps='<div class="bi-duel"><b>'+s.duel[0]+'</b><span>–</span><b>'+s.duel[1]+'</b></div>'
    +'<div class="bi-unite">victoires de chaque côté</div>';
  if(s.mosaique) corps='<div class="bi-mos">'+s.mosaique.map(function(x,k){
      return '<img src="'+urlPhoto(x.p)+'" alt="Journée '+x.jr.num+'" style="--k:'+k+'">'; }).join('')+'</div>';
  if(s.podium) corps='<div class="bi-pod">'+s.podium.map(function(p,k){
      return '<div class="bi-p bp'+(k+1)+'" style="--c:'+p.couleur+'"><span>'+['\u{1F947}','\u{1F948}','\u{1F949}'][k]
        +'</span>'+av(p,k?40:54)+'<b>'+esc(p.nom)+'</b><small>'+p.pts+' pts</small></div>';
    }).join('')+'</div>';
  z.innerHTML='<div class="bi" style="--a:'+s.fond[0]+';--b:'+s.fond[1]+'">'
    +'<div class="bi-blob b1"></div><div class="bi-blob b2"></div>'
    +'<div class="bi-barres">'+barres+'</div>'
    +'<button class="bi-x" data-bi-x="1" aria-label="Fermer">✕</button>'
    +'<div class="bi-c" style="'+(s.teinte?'--t:'+s.teinte:'')+'">'
      +'<div class="bi-emo">'+s.emo+'</div>'
      +'<div class="bi-sur">'+s.sur+'</div>'
      +'<div class="bi-grand">'+s.grand+'</div>'
      +corps
      +'<p class="bi-petit">'+s.petit+'</p>'
      +(bilan.i===n-1?'<div class="bi-fin"><button class="btn" data-bi-rejouer="1">Revoir</button>'
        +'<button class="btn p" data-bi-x="1">Fermer</button></div>':'')
    +'</div>'
    +'<button class="bi-g" data-bi-prec="1" aria-label="Précédente"></button>'
    +'<button class="bi-d" data-bi-suiv="1" aria-label="Suivante"></button>'
    +'</div>';
  z.querySelectorAll('[data-bi-x]').forEach(function(b){ b.onclick=function(e){ e.stopPropagation(); fermerBilan(); }; });
  var r=z.querySelector('[data-bi-rejouer]');
  if(r) r.onclick=function(e){ e.stopPropagation(); allerBilan(0); };
  z.querySelector('[data-bi-prec]').onclick=function(){ allerBilan(bilan.i-1); };
  z.querySelector('[data-bi-suiv]').onclick=function(){ allerBilan(bilan.i+1); };
  animerCompte(z.querySelector('[data-compte]'));
  clearTimeout(bilan.minuteur);
  /* la dernière diapositive reste affichée : on la quitte soi-même */
  if(bilan.i<n-1) bilan.minuteur=setTimeout(function(){ allerBilan(bilan.i+1); },BILAN_DUREE);
}
/* le grand chiffre défile jusqu'à sa valeur */
function animerCompte(el){
  if(!el) return;
  var cible=Number(el.getAttribute('data-compte'));
  if(!isFinite(cible)||cible<=0) return;
  var dec=cible%1!==0, t0=null, duree=1100;
  var pas=function(t){
    if(!el.isConnected) return;
    if(t0===null) t0=t;
    var x=Math.min(1,(t-t0)/duree), e=1-Math.pow(1-x,3), v=cible*e;
    el.textContent=dec?(Math.round(v*10)/10).toString().replace('.',','):Math.round(v);
    if(x<1) requestAnimationFrame(pas);
  };
  if(typeof requestAnimationFrame==='function') requestAnimationFrame(pas);
}

/* ============================================================
   LE MODE TOURNOI
   Un tournoi se joue en une soirée : on tire des tables au sort,
   chaque table joue sa partie, les qualifiés se retrouvent au tour
   suivant, jusqu'à la finale. Il vit dans le championnat ouvert mais
   ne touche ni à son classement ni à ses statistiques.
   ============================================================ */
var tournoiOuvert=null;   /* {id, table, brouillon, brassage} */

function tournois(){ if(!Array.isArray(D.tournois)) D.tournois=[]; return D.tournois; }
function tournoiDe(id){ var t=null; tournois().forEach(function(x){ if(x.id===id) t=x; }); return t; }
function tournoiEnCours(){ var t=null; tournois().forEach(function(x){ if(!x.fin&&!t) t=x; }); return t; }
function jfTournoi(t){
  return function(id){
    for(var i=0;i<(t.invites||[]).length;i++) if(t.invites[i].id===id) return t.invites[i];
    return joueur(D,id);
  };
}
function tableDe(t,id){
  var r=null;
  t.tours.forEach(function(tr,k){ tr.tables.forEach(function(tb){ if(tb.id===id) r={tb:tb,tour:tr,k:k}; }); });
  return r;
}
function cibleTournoi(){
  var to=tournoiOuvert; if(!to||!to.table) return null;
  var t=tournoiDe(to.id); if(!t) return null;
  var x=tableDe(t,to.table); if(!x) return null;
  return {p:x.tb,lim:t.limite,jf:jfTournoi(t),apres:function(p){
    if(!p.debut) p.debut=Date.now();
    /* la fin de la finale est déjà annoncée par « partie terminée » */
    if(p.fait&&!x.tour.finale){
      var q=qualifiesDe(p,t.qualifies).map(function(id){ return jfTournoi(t)(id).nom; });
      setTimeout(function(){ toast('Qualifié'+(q.length>1?'s':'')+' : '+q.join(' et '),'ok'); },900);
    }
  }};
}
function contexteTableTournoi(){
  var c=cibleTournoi(); if(!c) return null;
  var t=tournoiDe(tournoiOuvert.id), x=tableDe(t,tournoiOuvert.table);
  return {p:c.p,lim:c.lim,jf:c.jf,
    titre:esc(t.nom)+' · '+(x.tour.finale?'Finale':'Table '+x.tb.lettre),
    noter:function(){ ouvrirManche(cibleTournoi()); }};
}

/* ---------- l'aiguillage ---------- */
function vueTournoi(){
  var to=tournoiOuvert;
  if(to&&to.brouillon) return ecranCreationTournoi();
  if(to&&to.id){
    var t=tournoiDe(to.id);
    if(t){
      if(to.table){ var x=tableDe(t,to.table); if(x) return ecranTableTournoi(t,x); }
      return ecranTableau(t);
    }
  }
  return ecranAccueilTournoi();
}

/* ---------- l'accueil ---------- */
function ecranAccueilTournoi(){
  var enCours=tournoiEnCours();
  var finis=tournois().filter(function(t){ return t.fin; }).slice().reverse();
  var pal=palmaresTournois(D);
  var reprise='';
  if(enCours){
    var tr=tourActuel(enCours), faites=tr.tables.filter(function(x){ return x.fait; }).length;
    reprise='<button class="tn-reprise" data-tn-ouvre="'+enCours.id+'">'
      +'<span class="tnr-p">⚔️ En cours</span>'
      +'<span class="tnr-n">'+esc(enCours.nom)+'</span>'
      +'<span class="tnr-s">'+(tr.finale?'Finale':'Tour '+tr.num)+' · '+faites+' / '+tr.tables.length
      +' table'+(tr.tables.length>1?'s':'')+' jouée'+(faites>1?'s':'')+'</span>'
      +'<span class="tnr-b">Reprendre</span></button>';
  }
  return '<div class="tn-hero"><div class="tn-epees">⚔️</div>'
      +'<h2>Le tournoi</h2>'
      +'<p>Une soirée, un seul vainqueur. Des tables tirées au sort, les meilleurs '
      +'passent au tour suivant, jusqu’à la finale.</p>'
      +'<div class="tn-etapes"><span>\u{1F3B0} Tables tirées</span><span>\u{1F0CF} On joue</span>'
      +'<span>✅ Qualifiés</span><span>\u{1F451} Finale</span></div></div>'
    +reprise
    +(enCours?'':'<button class="btn p xl" data-tn-nouveau="1" style="width:100%;margin-bottom:14px">'
      +'+ Nouveau tournoi</button>')
    +(pal.length?bloc('<h2 style="margin-bottom:12px">Le palmarès</h2>'+pal.map(function(x,i){
        var j=joueur(D,x.id);
        return '<div class="tn-pal" style="--c:'+j.couleur+'"><span class="tnp-r">'
          +(i===0?'\u{1F451}':(i+1))+'</span>'+av(j,30)+'<span class="tnp-n">'+esc(j.nom)+'</span>'
          +'<span class="tnp-v">'+x.n+' titre'+(x.n>1?'s':'')+'</span></div>';
      }).join('')):'')
    +(finis.length?bloc('<h2 style="margin-bottom:12px">Les tournois joués</h2>'+finis.map(function(t){
        var g=jfTournoi(t)(t.podium[0]);
        return '<button class="tn-h" data-tn-ouvre="'+t.id+'" style="--c:'+g.couleur+'">'
          +'<span class="tnh-n"><b>'+esc(t.nom)+'</b><small>'+dateCourte(t.cree)+' · '
          +t.joueurs.length+' joueurs · '+t.tours.length+' tour'+(t.tours.length>1?'s':'')+'</small></span>'
          +'<span class="tnh-g">\u{1F451} '+esc(g.nom)+'</span></button>';
      }).join('')):'')
    +(!enCours&&!finis.length&&D.joueurs.length<2
      ?bloc('<p class="aide">Ajoute des joueurs dans les réglages. Tu pourras aussi inviter '
        +'des joueurs de passage au moment de créer le tournoi.</p>'):'');
}

/* ---------- la création ---------- */
function nouveauBrouillonTournoi(){
  var n=tournois().length+1;
  tournoiOuvert={brouillon:{nom:'Tournoi n°'+n,joueurs:D.joueurs.map(function(j){ return j.id; }),
    invites:[],taille:4,qualifies:1,limite:D.limite}};
}
function ecranCreationTournoi(){
  var b=tournoiOuvert.brouillon;
  var tous=D.joueurs.concat(b.invites);
  var puces=tous.map(function(j){
    var on=b.joueurs.indexOf(j.id)>=0, inv=b.invites.indexOf(j)>=0;
    return '<button class="jeton'+(on?' on':'')+'" data-tn-j="'+j.id+'" style="--c:'+j.couleur+'">'
      +av(j,24)+esc(j.nom)+(inv?' <small>invité</small>':'')+'</button>';
  }).join('');
  var seg=function(attr,val,choix){
    return '<div class="tn-seg">'+choix.map(function(c){
      return '<button class="'+(val===c[0]?'on':'')+'" data-'+attr+'="'+c[0]+'">'+c[1]+'</button>';
    }).join('')+'</div>';
  };
  var n=b.joueurs.length;
  var plan=n>=2?planTournoi(n,b.taille,b.qualifies):[];
  var apercu=plan.map(function(tr,k){
    return '<div class="tn-plan-t'+(tr.finale?' fin':'')+'"><b>'+(tr.finale?'Finale':'Tour '+(k+1))+'</b>'
      +'<span>'+(tr.finale?tr.joueurs+' joueurs à une table'
        :tr.tables.length+' tables ('+tr.tables.join(', ')+')')+'</span></div>';
  }).join('<i class="tn-fl">↓</i>');
  return bloc('<h2 style="margin-bottom:12px">Nouveau tournoi</h2>'
      +'<input class="ch-in" id="tnnom" maxlength="40" value="'+esc(b.nom)+'">')
    +bloc('<h2 style="margin-bottom:4px">Les participants</h2>'
      +'<p class="aide" style="margin-bottom:12px">'+n+' sélectionné'+(n>1?'s':'')
      +'. Touche un nom pour l’ajouter ou le retirer.</p>'
      +'<div class="jetons">'+puces+'</div>'
      +'<div class="ajout" style="margin-top:12px"><input id="tninv" placeholder="Inviter quelqu’un" maxlength="14">'
      +'<button class="btn" data-tn-inv="1">Inviter</button></div>')
    +bloc('<h2 style="margin-bottom:12px">Le format</h2>'
      +'<div class="tn-l">Joueurs par table</div>'+seg('tn-taille',b.taille,[[3,'3'],[4,'4'],[5,'5']])
      +'<div class="tn-l">Qui se qualifie à chaque table</div>'
      +seg('tn-q',b.qualifies,[[1,'Le vainqueur'],[2,'Les deux derniers']])
      +'<div class="tn-l">Élimination à</div>'+seg('tn-lim',b.limite,[[50,'50'],[100,'100'],[150,'150']]))
    +(plan.length?bloc('<h2 style="margin-bottom:12px">Le déroulé</h2><div class="tn-plan">'+apercu+'</div>'):'')
    +'<button class="btn lien" data-tn-accueil="1">Annuler</button>'
    +'<div class="barre-action"><button class="btn p xl" data-tn-tirer="1"'+(n<2?' disabled':'')+'>'
    +'\u{1F3B0} Tirer les tables</button></div>';
}

/* ---------- le tableau ---------- */
function ecranTableau(t){
  var jf=jfTournoi(t), plan=planTournoi(t.joueurs.length,t.taille,t.qualifies);
  var tr=tourActuel(t);
  var neuf=tournoiOuvert.revele===tr.num;
  var tours=t.tours.map(function(tour){
    var cartes=tour.tables.map(function(tb,k){
      var tot=cumuls(tb), q=qualifiesDe(tb,t.qualifies), actifs=encoreEnJeu(tb,t.limite);
      var etat=tb.fait?'Terminée':(tb.manches.length?'Manche '+(tb.manches.length+1):'À jouer');
      var lignes=tb.joueurs.slice().sort(function(a,b){
        if(tb.fait){ var r=rangsPartie(tb); return r[a]-r[b]; }
        return tot[a]-tot[b];
      }).map(function(id){
        var j=jf(id), passe=q.indexOf(id)>=0, hors=actifs.indexOf(id)<0&&!passe;
        return '<div class="tn-jl'+(passe?' passe':'')+(hors&&tb.manches.length?' hors':'')+'" style="--c:'+j.couleur+'">'
          +av(j,24)+'<span class="tnj-n">'+esc(j.nom)+'</span>'
          +'<span class="tnj-t">'+(tb.manches.length?tot[id]:'')+'</span>'
          +(passe?'<span class="tnj-q">'+(tour.finale&&tb.premier===id?'\u{1F451}':'✓')+'</span>':'')
          +'</div>';
      }).join('');
      return '<button class="tn-table'+(tb.fait?' faite':'')+(tour.finale?' finale':'')
        +(neuf&&tour.num===tr.num?' revele':'')+'" style="--k:'+k+'" data-tn-table="'+tb.id+'">'
        +'<div class="tnt-h"><b>'+(tour.finale?'\u{1F451} Finale':'Table '+tb.lettre)+'</b>'
        +'<span class="tnt-e">'+etat+'</span></div>'+lignes+'</button>';
    }).join('');
    return '<div class="tn-tour"><div class="tn-tt">'+(tour.finale?'La finale':'Tour '+tour.num)+'</div>'
      +'<div class="tn-tables">'+cartes+'</div></div>';
  }).join('');
  /* les tours à venir, en pointillés */
  var avenir=t.fin?'':plan.slice(t.tours.length).map(function(p,k){
    return '<div class="tn-tour avenir"><div class="tn-tt">'+(p.finale?'La finale':'Tour '+(t.tours.length+k+1))+'</div>'
      +'<div class="tn-vide">'+(p.finale?p.joueurs+' qualifiés à une table':p.tables.length+' tables · '+p.joueurs+' qualifiés')
      +'</div></div>';
  }).join('');

  var podium='';
  if(t.fin&&t.podium){
    var marches=t.podium.slice(0,3).map(function(id,i){
      var j=jf(id);
      return '<div class="tn-m m'+(i+1)+'" style="--c:'+j.couleur+'"><span>'+['\u{1F947}','\u{1F948}','\u{1F949}'][i]+'</span>'
        +av(j,i?38:52)+'<b>'+esc(j.nom)+'</b></div>';
    }).join('');
    podium='<div class="victoire tn-vict"><div class="confettis">'+[0,1,2,3,4,5,6,7,8,9,10,11].map(function(i){
        return '<i style="--i:'+i+';--c:'+COULEURS[i%COULEURS.length]+'"></i>'; }).join('')+'</div>'
      +'<div class="coupe">\u{1F3C6}</div><div class="vgagnant">'+esc(jf(t.podium[0]).nom)+'</div>'
      +'<div class="vsous">remporte « '+esc(t.nom)+' »</div>'
      +'<div class="tn-pod">'+marches+'</div></div>';
  }

  var action='';
  if(!t.fin){
    if(tourFini(tr)) action='<button class="btn p xl" data-tn-avance="1">'
      +(tr.finale?'\u{1F451} Couronner le champion':'\u{1F3B0} Tirer le tour suivant')+'</button>';
    else {
      var prochaine=tr.tables.filter(function(x){ return !x.fait; })[0];
      action='<button class="btn p xl" data-tn-table="'+prochaine.id+'">'
        +(prochaine.manches.length?'Reprendre ':'Jouer ')+(tr.finale?'la finale':'la table '+prochaine.lettre)+'</button>';
    }
  }
  return bloc('<div class="ligne-haut"><div><div class="eyebrow">Tournoi · '+t.joueurs.length+' joueurs</div>'
      +'<h2>'+esc(t.nom)+'</h2>'
      +'<p class="aide" style="margin-top:3px">'+(t.qualifies>1?'Les deux derniers de chaque table':'Le vainqueur de chaque table')
      +' passe'+(t.qualifies>1?'nt':'')+' · élimination à '+t.limite+'</p></div>'
      +'<div class="compteur">'+(t.fin?'\u{1F3C6}':t.tours.length)+'<span>'+(t.fin?'terminé':'sur '+plan.length)+'</span></div></div>','serre')
    +podium+tours+avenir
    +'<button class="btn lien" data-tn-accueil="1">‹ Tous les tournois</button>'
    +(confirmer==='tnabandon'
      ?'<div class="conf"><div class="conft">Supprimer ce tournoi ?</div>'
        +'<p class="confq">Toutes ses tables et ses manches seront effacées.</p>'
        +'<div class="duo"><button class="btn" data-conf-non="1">Non</button>'
        +'<button class="btn rouge" data-tn-sup="1">Oui, supprimer</button></div></div>'
      :'<button class="btn lien danger" data-tn-abandon="1">'+(t.fin?'Supprimer ce tournoi':'Abandonner ce tournoi')+'</button>')
    +(action?'<div class="barre-action">'+action+'</div>':'');
}

/* ---------- une table ---------- */
function ecranTableTournoi(t,x){
  var tb=x.tb, jf=jfTournoi(t), lim=t.limite;
  var tot=cumuls(tb), actifs=encoreEnJeu(tb,lim), q=qualifiesDe(tb,t.qualifies);
  var verrou=t.fin||t.tours.length>x.k+1;
  var cartes=tb.joueurs.map(function(id){
    var j=jf(id), hors=actifs.indexOf(id)<0;
    var pct=Math.max(0,Math.min(100,Math.round(tot[id]/lim*100)));
    var teinte=pct<60?'var(--vert)':(pct<85?'var(--or)':'var(--rouge)');
    var coqs=tb.manches.filter(function(m){ return m.coq===id; }).length;
    return '<div class="jcarte'+(hors&&!(tb.fait&&tb.premier===id)?' hors':'')+'" style="--c:'+j.couleur+'">'
      +'<div class="jtete">'+av(j,34)+'<div class="jnom"><div class="n">'+esc(j.nom)+'</div>'
      +'<div class="s">'+(q.indexOf(id)>=0?'Qualifié':(hors?'Éliminé':(coqs?coqs+' coq'+(coqs>1?'s':''):'En jeu')))+'</div></div>'
      +'<div class="jtotal">'+tot[id]+'</div></div>'
      +'<div class="jauge"><span style="width:'+pct+'%;background:'+(hors?'var(--rouge)':teinte)+'"></span></div>'
      +margeHTML(tot[id],lim,hors&&!(tb.fait&&tb.premier===id),tb.fait&&tb.premier===id,tb.id+':'+id)+'</div>';
  }).join('');
  var titre=x.tour.finale?'La finale':'Table '+tb.lettre+' · tour '+x.tour.num;
  return bloc('<div class="ligne-haut"><div><div class="eyebrow">'+esc(t.nom)+'</div>'
      +'<h2>'+titre+'</h2></div>'
      +'<div class="compteur">'+tb.manches.length+'<span>manche'+(tb.manches.length>1?'s':'')+'</span></div></div>','serre')
    +(tb.fait?'':'<div class="duo-outils"><button class="btn-table" data-table="tournoi">\u{1F4FA} Mode table '
      +'<span>pose le téléphone au milieu</span></button>'+boutonArbitre()+'</div>')
    +(tb.fait?'<div class="tn-fin"><div class="tnf-e">'+(x.tour.finale?'\u{1F3C6}':'✅')+'</div>'
      +'<div class="tnf-t">'+esc(jf(tb.premier).nom)+(x.tour.finale?' remporte la finale':' remporte la table')+'</div>'
      +(!x.tour.finale?'<div class="tnf-s">Qualifié'+(q.length>1?'s':'')+' : '
        +q.map(function(id){ return esc(jf(id).nom); }).join(' et ')+'</div>':'')+'</div>':'')
    +blocCommentaire(commentaire(tb,lim,jf))
    +'<div class="jcartes">'+cartes+'</div>'
    +blocChances(D,tb,lim,jf)
    +(tb.manches.length&&!verrou?(confirmer==='tnannul'
        ?'<div class="conf"><div class="conft">Annuler la manche '+tb.manches.length+' ?</div>'
          +'<div class="duo"><button class="btn" data-conf-non="1">Non</button>'
          +'<button class="btn rouge" data-tn-annul-ok="1">Oui, annuler</button></div></div>'
        :'<button class="btn lien" data-tn-annul="1">↶ Annuler la manche '+tb.manches.length+'</button>'):'')
    +'<button class="btn lien" data-tn-retour="1">‹ Retour au tableau</button>'
    +'<div class="barre-action">'+(tb.fait
      ?'<button class="btn p xl" data-tn-retour="1">Retour au tableau</button>'
      :'<button class="btn p xl" data-tn-manche="1">Noter la manche '+(tb.manches.length+1)+'</button>')+'</div>';
}

/* ---------- le brassage : les noms défilent avant que les tables tombent ---------- */
function brassage(noms,fini){
  var z=document.getElementById('modale');
  var k=0, n=16;
  var tour=function(){
    var m=melanger(noms).slice(0,Math.min(6,noms.length));
    z.innerHTML='<div class="tn-bras"><div class="tnb-t">Tirage des tables</div>'
      +'<div class="tnb-g">'+m.map(function(x,i){
        return '<span style="--c:'+x.couleur+';--i:'+i+'">'+esc(x.nom)+'</span>'; }).join('')+'</div></div>';
    if(sonOk) jouerSon('roueTick');
    k++;
    if(k<n) setTimeout(tour,70+k*9);
    else setTimeout(function(){ z.innerHTML=''; retour('roueFin'); fini(); },260);
  };
  tour();
}

/* ---------- les gestes ---------- */
function brancherTournoi(){
  if(vue!=='tournoi') return;
  if(tournoiOuvert&&tournoiOuvert.revele) tournoiOuvert.revele=null;
  var on=function(sel,fn){ $$(sel).forEach(function(b){ b.onclick=function(){ fn(b); }; }); };
  on('[data-tn-nouveau]',function(){ nouveauBrouillonTournoi(); retour('clic'); render(); });
  on('[data-tn-ouvre]',function(b){ tournoiOuvert={id:b.getAttribute('data-tn-ouvre')}; retour('clic'); render(); window.scrollTo(0,0); });
  on('[data-tn-accueil]',function(){ tournoiOuvert=null; confirmer=null; render(); window.scrollTo(0,0); });
  var nom=document.getElementById('tnnom');
  if(nom) nom.oninput=function(){ tournoiOuvert.brouillon.nom=nom.value; };
  on('[data-tn-j]',function(b){
    var br=tournoiOuvert.brouillon, id=b.getAttribute('data-tn-j'), k=br.joueurs.indexOf(id);
    if(k>=0) br.joueurs.splice(k,1); else br.joueurs.push(id);
    retour('clic'); render();
  });
  on('[data-tn-inv]',function(){
    var z=document.getElementById('tninv'), v=(z&&z.value||'').trim();
    if(!v) return;
    var br=tournoiOuvert.brouillon;
    var j={id:'inv-'+uid(),nom:v,couleur:COULEURS[(D.joueurs.length+br.invites.length)%COULEURS.length]};
    br.invites.push(j); br.joueurs.push(j.id);
    retour('choix'); render();
  });
  var inv=document.getElementById('tninv');
  if(inv) inv.onkeydown=function(e){ if(e.key==='Enter'){ var b=$('[data-tn-inv]'); if(b) b.click(); } };
  on('[data-tn-taille]',function(b){ tournoiOuvert.brouillon.taille=Number(b.getAttribute('data-tn-taille')); retour('clic'); render(); });
  on('[data-tn-q]',function(b){ tournoiOuvert.brouillon.qualifies=Number(b.getAttribute('data-tn-q')); retour('clic'); render(); });
  on('[data-tn-lim]',function(b){ tournoiOuvert.brouillon.limite=Number(b.getAttribute('data-tn-lim')); retour('clic'); render(); });
  on('[data-tn-tirer]',function(){
    var br=tournoiOuvert.brouillon;
    if(br.joueurs.length<2) return;
    var invites=br.invites.filter(function(j){ return br.joueurs.indexOf(j.id)>=0; });
    var t=nouveauTournoi({nom:(br.nom||'').trim()||'Tournoi',joueurs:br.joueurs,invites:invites,
      taille:br.taille,qualifies:br.qualifies,limite:br.limite});
    var jf=jfTournoi(t);
    brassage(t.joueurs.map(jf),function(){
      tournois().push(t); sauver();
      tournoiOuvert={id:t.id,revele:1}; render(); window.scrollTo(0,0);
      toast(t.tours[0].finale?'Une seule table : c’est directement la finale !'
        :t.tours[0].tables.length+' tables tirées','ok');
    });
  });
  on('[data-tn-table]',function(b){ tournoiOuvert={id:tournoiOuvert.id,table:b.getAttribute('data-tn-table')};
    confirmer=null; retour('clic'); render(); window.scrollTo(0,0); });
  on('[data-tn-retour]',function(){ tournoiOuvert={id:tournoiOuvert.id}; confirmer=null; render(); window.scrollTo(0,0); });
  on('[data-tn-manche]',function(){ ouvrirManche(cibleTournoi()); });
  on('[data-tn-annul]',function(){ confirmer='tnannul'; retour('clic'); render(); });
  on('[data-tn-annul-ok]',function(){
    var c=cibleTournoi(); if(!c) return;
    annulerDerniereManche(c.p,c.lim);
    if(!c.p.fait){ c.p.premier=null; c.p.second=null; c.p.fin=null; }
    confirmer=null; sauver(); render(); toast('Manche annulée');
  });
  on('[data-tn-avance]',function(){
    var t=tournoiDe(tournoiOuvert.id); if(!t) return;
    var tr=tourActuel(t);
    if(tr.finale){ avancerTournoi(t); sauver(); render(); retour('victoire'); window.scrollTo(0,0); return; }
    var q=[]; tr.tables.forEach(function(tb){ q=q.concat(qualifiesDe(tb,t.qualifies)); });
    brassage(q.map(jfTournoi(t)),function(){
      avancerTournoi(t); sauver();
      tournoiOuvert={id:t.id,revele:tourActuel(t).num}; render(); window.scrollTo(0,0);
      toast(tourActuel(t).finale?'Place à la finale !':'Tour '+tourActuel(t).num+' tiré','ok');
    });
  });
  on('[data-tn-abandon]',function(){ confirmer='tnabandon'; retour('clic'); render(); });
  on('[data-tn-sup]',function(){
    var id=tournoiOuvert.id;
    D.tournois=tournois().filter(function(t){ return t.id!==id; });
    tournoiOuvert=null; confirmer=null; sauver(); render(); toast('Tournoi supprimé');
  });
}

/* ============================================================
   LE COMPTE À REBOURS
   Sous chaque joueur : combien de points il peut encore prendre avant
   d'être éliminé. Le chiffre défile quand il baisse, et s'affole
   quand la fin approche.
   ============================================================ */
var margesVues={};
function margeHTML(total,lim,hors,gagnant,cle,grand){
  if(gagnant) return '<div class="mg gagne'+(grand?' g':'')+'">\u{1F451} Dernier survivant</div>';
  if(hors) return '<div class="mg mort'+(grand?' g':'')+'">\u{1F480} Éliminé</div>';
  var r=Math.max(0,lim-total);
  var etat=r<=15?'rouge':(r<=35?'chaud':'ok');
  return '<div class="mg '+etat+(grand?' g':'')+'" data-mg="'+cle+'" data-v="'+r+'">'
    +'<span class="mg-c">'+(etat==='rouge'?'\u{1F525}':'\u{1F480}')+'</span>'
    +'<span class="mg-t">'+(etat==='rouge'?'plus que <b>'+r+'</b> avant la mort !'
      :'mort dans <b>'+r+'</b> point'+(r>1?'s':''))+'</span></div>';
}
/* après chaque rendu : les chiffres qui ont baissé défilent jusqu'à leur valeur */
function animerMarges(){
  $$('[data-mg]').forEach(function(el){
    var cle=el.getAttribute('data-mg'), v=Number(el.getAttribute('data-v'));
    var avant=margesVues[cle];
    margesVues[cle]=v;
    if(avant===undefined||avant<=v||!el.querySelector) return;
    var b=el.querySelector('b'); if(!b) return;
    el.classList.add('tombe');
    var t0=null, duree=900;
    var pas=function(t){
      if(!b.isConnected) return;
      if(t0===null) t0=t;
      var x=Math.min(1,(t-t0)/duree), e=1-Math.pow(1-x,3);
      b.textContent=Math.round(avant+(v-avant)*e);
      if(x<1) requestAnimationFrame(pas);
      else setTimeout(function(){ el.classList.remove('tombe'); },400);
    };
    if(typeof requestAnimationFrame==='function') requestAnimationFrame(pas);
  });
}

/* ============================================================
   LA DICTÉE
   Un champ où l'on dit (ou tape) la manche d'une traite :
   « Wass 12, Ryme 0, coq Tom ». Sur iPhone, le micro du clavier
   suffit. Là où claude.ai offre sa propre dictée, un bouton micro
   s'ajoute.
   ============================================================ */
var dictee=null, dicteeBranchee=false;
function blocDictee(){
  return '<div class="vx"><div class="vx-h"><span>\u{1F399}️ Dicter la manche</span>'
    +(dictee?'<button class="vx-mic" id="vxmic" data-vx-mic="1" aria-label="Parler">\u{1F3A4}</button>':'')+'</div>'
    +'<input id="mvoix" autocomplete="off" placeholder="Wass 12, Ryme 0, coq Tom" value="'
    +esc(manche&&manche.voix||'')+'">'
    +'<div class="vx-a" id="vxinfo">'+(manche&&manche.voixInfo?manche.voixInfo
      :(dictee?'Touche le micro et parle, ou écris.'
        :'Sur iPhone, touche le micro du clavier et parle : les scores se remplissent.'))+'</div></div>';
}
/* applique la phrase aux champs de la feuille, sans la reconstruire */
function appliquerDictee(texte){
  if(!manche||!manche.cible) return;
  manche.voix=texte;
  var c=manche.cible, actifs=encoreEnJeu(c.p,c.lim);
  var js=actifs.map(function(id){ var j=c.jf(id); return {id:id,nom:j.nom,surnoms:j.surnoms||[]}; });
  var r=lireDictee(texte,js);
  var n=0;
  Object.keys(r.scores).forEach(function(id){
    if(actifs.indexOf(id)<0) return;
    manche.scores[id]=String(r.scores[id]); n++;
    var inp=$('[data-pts="'+id+'"]'); if(inp) inp.value=r.scores[id];
  });
  if(r.coq&&actifs.indexOf(r.coq)>=0&&manche.coq!==r.coq){
    manche.coq=r.coq;
    $$('[data-coq]').forEach(function(b){
      var on=b.getAttribute('data-coq')===r.coq;
      b.classList.toggle('on',on); b.setAttribute('aria-pressed',on?'true':'false');
      var ligne=b.closest&&b.closest('.msaisie'); if(ligne) ligne.classList.toggle('coq',on);
    });
  }
  var manque=actifs.filter(function(id){ return manche.scores[id]===''||manche.scores[id]===undefined; });
  manche.voixInfo=n?('✓ '+n+' score'+(n>1?'s':'')+' compris'+(r.coq?' · coq de '+esc(c.jf(r.coq).nom):'')
      +(manque.length?' · il manque '+manque.map(function(id){ return esc(c.jf(id).nom); }).join(', '):''))
    :(texte.trim()?'Je n’ai reconnu aucun prénom suivi d’un score.':'');
  var info=$('#vxinfo'); if(info) info.innerHTML=manche.voixInfo||'';
  if(manche.coq) dessinerManchePartiel();
}
function brancherDicteeFeuille(){
  var z=document.getElementById('mvoix');
  if(z){
    var minuteur=null;
    z.oninput=function(){ clearTimeout(minuteur); var v=z.value;
      minuteur=setTimeout(function(){ if(z.hasAttribute('data-lb-voix')) appliquerDicteeLibre(v); else appliquerDictee(v); },350); };
  }
  var mic=document.getElementById('vxmic');
  if(mic&&dictee){
    if(dictee.active()) mic.classList.add('ecoute');
    mic.onclick=function(){
      if(dictee.active()){ dictee.stop().catch(function(){}); return; }
      /* la plateforme exige l'appel direct, dans le geste */
      dictee.start().catch(function(e){
        var info=$('#vxinfo');
        if(info) info.textContent=e&&e.code==='not_granted'?'Micro refusé : écris la manche à la place.'
          :'Dictée indisponible pour le moment : écris la manche.';
      });
    };
  }
}
/* micro du navigateur (Chrome, Edge, Safari) : même interface que la dictée de Claude */
function dicteeWeb(){
  var SR=window.SpeechRecognition||window.webkitSpeechRecognition; if(!SR) return null;
  var rec=null, actif=false, fin=[], part=[], etat=[];
  var dire=function(l,x){ l.forEach(function(f){ try{ f(x); }catch(e){} }); };
  return {
    active:function(){ return actif; },
    start:function(){ return new Promise(function(ok,ko){
      try{
        rec=new SR(); rec.lang='fr-FR'; rec.interimResults=true; rec.continuous=true;
        rec.onresult=function(e){ for(var i=e.resultIndex;i<e.results.length;i++){ var r=e.results[i], t=r[0].transcript;
          if(r.isFinal) dire(fin,{text:' '+t.trim()}); else dire(part,{text:t}); } };
        rec.onerror=function(e){ if(e.error==='not-allowed'||e.error==='service-not-allowed') ko({code:'not_granted'}); };
        rec.onend=function(){ actif=false; dire(etat,{state:'idle'}); };
        rec.start(); actif=true; dire(etat,{state:'listening'}); ok();
      }catch(e){ ko(e); } }); },
    stop:function(){ try{ if(rec) rec.stop(); }catch(e){} actif=false; return Promise.resolve(); },
    onFinal:function(f){ fin.push(f); }, onPartial:function(f){ part.push(f); }, onState:function(f){ etat.push(f); }
  };
}
setTimeout(function(){ if(!dictee&&!dansClaude()){ var w=dicteeWeb(); if(w){ initDictee(w); if(typeof render==='function') render(); } } },1200);
function initDictee(d){
  dictee=d;
  if(!d||dicteeBranchee) return;
  dicteeBranchee=true;
  d.onFinal(function(e){
    var z=document.getElementById('mvoix'); if(!z) return;
    var v=(z.value+e.text);
    if(!z.value) v=v.replace(/^\s+/,'');
    z.value=v; if(z.hasAttribute('data-lb-voix')) appliquerDicteeLibre(v); else appliquerDictee(v);
  });
  d.onPartial(function(e){
    var info=$('#vxinfo'); if(info&&e.text) info.textContent='… '+e.text;
  });
  d.onState(function(e){
    var mic=document.getElementById('vxmic');
    if(mic) mic.classList.toggle('ecoute',e.state!=='idle');
    if(e.state==='idle'&&e.reason==='unavailable'){ dictee=null; }
  });
}

/* ============================================================
   LES PHOTOS DE SOIRÉE
   Rangées dans l'espace de fichiers de l'app en ligne ; la journée
   ne garde que leurs identifiants. Seule l'organisatrice en ajoute,
   tout le monde les voit.
   ============================================================ */
var fichiers=null, photoVue=null, photoEnvoi=0;
function urlPhoto(ph){ return '/_blob/'+ph.id; }
function photosVisibles(){ return dansClaude(); }
function bandePhotos(jr){
  var ph=(jr.photos||[]);
  if(!photosVisibles()) return '';
  if(!ph.length&&!fichiers) return '';
  return '<div class="ph-b">'
    +ph.map(function(p,k){
      return '<button class="ph-v" data-ph-voir="'+jr.id+':'+k+'" style="--k:'+k+'">'
        +'<img src="'+urlPhoto(p)+'" alt="Photo de la journée '+jr.num+'" loading="lazy"></button>';
    }).join('')
    +(fichiers?'<button class="ph-plus" data-ph-ajout="'+jr.id+'">'
      +(photoEnvoi?'<span class="ph-roue"></span>':'<span>\u{1F4F8}</span>')
      +'<small>'+(photoEnvoi?'Envoi…':(ph.length?'Ajouter':'Photos de la soirée'))+'</small></button>':'')
    +'</div>';
}
function inputPhoto(){
  var z=document.getElementById('photoin');
  if(!z){
    z=document.createElement('input');
    z.type='file'; z.accept='image/*'; z.multiple=true; z.id='photoin';
    z.style.display='none'; document.body.appendChild(z);
  }
  return z;
}
function choisirPhotos(jrId){
  var z=inputPhoto();
  z.value='';
  z.onchange=function(){
    var l=[].slice.call(z.files||[]);
    if(l.length) envoyerPhotos(jrId,l);
  };
  z.click();
}
/* réduit la photo avant l'envoi : 1600 px de côté suffisent à l'écran */
function compresser(fichier){
  return new Promise(function(ok,ko){
    var img=new Image(), u=URL.createObjectURL(fichier);
    img.onload=function(){
      var max=1600, w=img.naturalWidth, h=img.naturalHeight, r=Math.min(1,max/Math.max(w,h));
      var c=document.createElement('canvas'); c.width=Math.round(w*r); c.height=Math.round(h*r);
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      URL.revokeObjectURL(u);
      c.toBlob(function(b){ b?ok(b):ko(new Error('compression')); },'image/jpeg',0.82);
    };
    img.onerror=function(){ URL.revokeObjectURL(u); ko(new Error('lecture')); };
    img.src=u;
  });
}
function envoyerPhotos(jrId,liste){
  if(!fichiers) return;
  photoEnvoi+=liste.length; render();
  var suite=Promise.resolve(), ajoutees=0;
  liste.forEach(function(f){
    suite=suite.then(function(){ return compresser(f); }).then(function(b){
      return fichiers.upload(b,{type:'image/jpeg'});
    }).then(function(r){
      var jr=null; D.journees.forEach(function(x){ if(x.id===jrId) jr=x; });
      if(!jr) return;
      if(!Array.isArray(jr.photos)) jr.photos=[];
      jr.photos.push({id:r.id,t:Date.now()});
      ajoutees++; sauver();
    }).catch(function(e){
      toast(e&&e.code==='quota_exceeded'?'Espace photos plein':'Une photo n’a pas pu être envoyée');
    }).then(function(){ photoEnvoi=Math.max(0,photoEnvoi-1); render(); });
  });
  suite.then(function(){ if(ajoutees){ retour('badge'); toast(ajoutees>1?ajoutees+' photos ajoutées':'Photo ajoutée','ok'); } });
}
function ouvrirPhoto(jrId,k){ photoVue={jr:jrId,k:k,sup:false}; dessinerPhoto(); }
function dessinerPhoto(){
  var jr=null; D.journees.forEach(function(x){ if(x.id===photoVue.jr) jr=x; });
  var ph=jr&&jr.photos||[];
  if(!ph.length){ photoVue=null; fermerModale(); render(); return; }
  if(photoVue.k>=ph.length) photoVue.k=ph.length-1;
  var p=ph[photoVue.k];
  $('#modale').innerHTML='<div class="ph-o" id="pho">'
    +'<div class="ph-h"><span>Journée '+jr.num+' · '+(photoVue.k+1)+' / '+ph.length+'</span>'
    +'<button class="ph-x" data-ph-x="1" aria-label="Fermer">✕</button></div>'
    +'<img class="ph-i" src="'+urlPhoto(p)+'" alt="Photo '+(photoVue.k+1)+' de la journée '+jr.num+'">'
    +(ph.length>1?'<button class="ph-n g" data-ph-n="-1" aria-label="Précédente">‹</button>'
      +'<button class="ph-n d" data-ph-n="1" aria-label="Suivante">›</button>':'')
    +(fichiers?'<div class="ph-p">'+(photoVue.sup
        ?'<span>Supprimer cette photo ?</span><button class="btn sm" data-ph-sup-non="1">Non</button>'
          +'<button class="btn rouge sm" data-ph-sup-ok="1">Oui</button>'
        :'<button class="btn sm" data-ph-sup="1">\u{1F5D1}️ Supprimer</button>')+'</div>':'')
    +'</div>';
  var q=function(s){ return document.querySelector(s); };
  q('[data-ph-x]').onclick=function(){ photoVue=null; fermerModale(); };
  [].slice.call(document.querySelectorAll('[data-ph-n]')).forEach(function(b){
    b.onclick=function(){ photoVue.k=(photoVue.k+Number(b.getAttribute('data-ph-n'))+ph.length)%ph.length;
      photoVue.sup=false; dessinerPhoto(); };
  });
  var s=q('[data-ph-sup]'); if(s) s.onclick=function(){ photoVue.sup=true; dessinerPhoto(); };
  var sn=q('[data-ph-sup-non]'); if(sn) sn.onclick=function(){ photoVue.sup=false; dessinerPhoto(); };
  var so=q('[data-ph-sup-ok]'); if(so) so.onclick=function(){
    var id=p.id;
    jr.photos.splice(photoVue.k,1); photoVue.sup=false; sauver();
    fichiers.delete(id).catch(function(){});
    toast('Photo supprimée'); dessinerPhoto();
  };
}
function brancherPhotos(){
  $$('[data-ph-ajout]').forEach(function(b){ b.onclick=function(){
    if(photoEnvoi) return; choisirPhotos(b.getAttribute('data-ph-ajout')); }; });
  $$('[data-ph-voir]').forEach(function(b){ b.onclick=function(){
    var x=b.getAttribute('data-ph-voir').split(':'); ouvrirPhoto(x[0],Number(x[1])); }; });
}
function toutesPhotos(){
  var l=[];
  D.journees.forEach(function(jr){ (jr.photos||[]).forEach(function(p){ l.push({p:p,jr:jr}); }); });
  return l;
}

/* ---------- au démarrage ---------- */
function initExtras(){
  if(!dansClaude()) return;
  window.claude.use('assets').then(function(a){ fichiers=a||null; if(a) render(); },function(){});
  window.claude.use('dictation').then(function(d){ initDictee(d||null); },function(){});
  window.claude.use('tts').then(function(t){
    voix=t||null;
    if(t&&t.onState) t.onState(function(s){ voixParle=s&&s.state==='speaking'; majBoutonsVoix(); });
    render();
  },function(){});
}
/* ============================================================
   LA VOIX : les scores lus à voix haute, dans l'ordre, avec les prénoms.
   Dans claude.ai : la voix de Claude (capacité tts). Sinon : la voix
   française du téléphone (speechSynthesis).
   ============================================================ */
var voix=null, voixParle=false;
function voixDispo(){
  return !!voix||(typeof window!=='undefined'&&!!window.speechSynthesis&&typeof SpeechSynthesisUtterance!=='undefined');
}
var RANGS=['Premier','Deuxième','Troisième','Quatrième','Cinquième','Sixième','Septième','Huitième','Neuvième','Dixième','Onzième','Douzième'];
function texteScores(p,lim,nomDe){
  var t=cumuls(p), act=encoreEnJeu(p,lim), n=p.manches.length;
  var pts=function(v){ return v+(Math.abs(v)>1?' points':' point'); };
  var en=act.slice().sort(function(a,b){ return t[a]-t[b]; });
  var dehors=p.joueurs.filter(function(id){ return act.indexOf(id)<0; }).sort(function(a,b){ return t[b]-t[a]; });
  var phr=[];
  if(p.fait&&p.premier) phr.push('Partie terminée. '+nomDe(p.premier)+' remporte la partie avec '+pts(t[p.premier])+'.');
  else phr.push(n?'Scores après la manche '+n+'.':'Aucune manche notée pour l’instant.');
  if(!p.fait) en.forEach(function(id,k){
    phr.push((RANGS[k]||((k+1)+'e'))+' : '+nomDe(id)+', '+pts(t[id])
      +(lim-t[id]<=20?', il ne lui reste que '+Math.max(0,lim-t[id])+' points':'')+'.');
  });
  if(dehors.length) phr.push((dehors.length>1?'Éliminés : ':'Éliminé : ')
    +dehors.map(function(id){ return nomDe(id)+' avec '+pts(t[id]); }).join(', ')+'.');
  return phr.join(' ');
}

/* ============================================================
   LE TRASH TALK DE LA VOIX
   Chaque réplique est assemblée à partir de morceaux tirés au hasard
   (gabarit × surnom × adjectif × comparaison × chute) : des millions de
   combinaisons, jamais deux annonces pareilles.
   ============================================================ */
var VT={
  surnom:['le touriste','la passoire','le stagiaire du coq','le poisson rouge','le sponsor officiel de la défausse',
    'l’amnésique de service','le ministre des points perdus','le roi des cartes oubliées','le figurant',
    'la tirelire à points','le guide touristique de la défaite','l’ambassadeur du zéro talent','le président du club des perdants',
    'le cousin qu’on invite par pitié','le génie incompris, surtout incompris','le collectionneur de figures',
    'le champion du monde de la mauvaise pioche','l’aspirateur à points','le pigeon de la soirée','la victime préférée du paquet',
    'le spécialiste du coq raté','le meilleur ami du roi noir','le gars qui compte sur ses doigts','la légende… de son quartier, et encore',
    'le joueur décoratif','le cadeau de la table','le comptable de la honte','le directeur des catastrophes',
    'la calculatrice en panne','le pilier de la dernière place','le grand frère de personne','le chômeur du collage',
    'l’héritier de la défausse','le prophète des mauvaises nouvelles','le mannequin de la défaite','le vigile du fond du classement',
    'l’artiste du désastre','le cobaye du folklore','le punching-ball de la table','le maître du bluff raté'],
  adj:['catastrophique','pathétique','lamentable','tragique','historique','spectaculaire','minable','pitoyable','ridicule',
    'légendaire','grotesque','sinistre','épique','impardonnable','effroyable','abominable','misérable','risible','comique',
    'cataclysmique','apocalyptique','déplorable','honteusement drôle','indéfendable','inqualifiable','inimaginable','inexplicable','irrécupérable'],
  comp:['un pingouin qui fait du ski','une tortue sous somnifères','un GPS sans batterie','un chat devant un concombre',
    'un poisson rouge qui a perdu le fil','un grand-père qui cherche ses lunettes sur sa tête','un frigo vide un dimanche soir',
    'une chaise en plastique sous la pluie','un aveugle qui joue au Memory','une calculatrice solaire dans une cave',
    'un Wi-Fi d’hôtel','un ventilateur en hiver','un parapluie en papier','un coq qui a peur des poules',
    'un pigeon qui vise une statue et qui rate','une trottinette sans roues','un mouton qui joue au poker',
    'un épouvantail qui a peur des oiseaux','un chameau en tongs','un sandwich sans pain','un thé sans menthe',
    'un taxi sans permis','un âne qui révise son bac','une passoire qui veut garder l’eau','un vendeur de glaces au pôle Nord',
    'une boussole qui montre le sud','un marabout sans abonnés','un moustique dans une cathédrale','un mariage sans musique',
    'un téléphone à 1 % de batterie','une couscoussière sans couscous','un DJ sans son','une étoile filante en panne d’essence',
    'un perroquet qui oublie ses mots','une chèvre devant un écran tactile','un hérisson dans un magasin de ballons'],
  chute:['Franchement, rentre chez toi.','Même ta mère a arrêté de te soutenir.','On va prier pour toi.',
    'Le paquet a pitié de toi.','Change de jeu, essaie les petits chevaux.','Respire, ça va mal se passer.',
    'Tes cartes demandent un transfert.','Même le roi rouge refuse de jouer avec toi.','Le coq pleure pour toi.',
    'C’est plus une partie, c’est un témoignage.','Appelle quelqu’un, tu as besoin d’aide.','On l’applaudit, par politesse.',
    'Le folklore lui-même est gêné.','Ta mémoire a démissionné.','Il faudrait une loi contre ça.',
    'Les voisins entendent la défaite.','Ça sent le sapin.','La table rigole, pas avec toi : de toi.',
    'Ton cerveau joue en mode avion.','Quelqu’un peut lui expliquer les règles ?','Pense à lui offrir un jeu de cartes pour Noël.',
    'Fais une prière, ça coûte rien.','La défausse t’envoie ses condoléances.','Même la poule sait mieux compter.',
    'On garde sa photo pour le mur de la honte.','Continue comme ça et on t’offre un trophée en carton.',
    'Ta place est réservée en bas du classement, à vie.','Même l’étoile ne peut plus te bloquer, tu te bloques tout seul.',
    'Le pire, c’est que tu y crois encore.','Nous sommes tous témoins.'],
  intro:['Mesdames et messieurs, voici le bulletin de la honte.','Accrochez-vous, les scores tombent, et certains vont pleurer.',
    'Attention, scores en approche. Les âmes sensibles, sortez.','Le moment que vous attendiez tous : l’humiliation officielle.',
    'Bienvenue au tribunal du coq. Le verdict est sans pitié.','Voici les scores. Je n’invente rien, je constate.',
    'Préparez les mouchoirs, voici le classement.','Silence dans la salle, la voix du coq va parler.'],
  fin:['Fin du bulletin. Allez, on rejoue, et cette fois réveillez-vous.','C’était les scores. Que les perdants se taisent, les autres aussi.',
    'Rendez-vous à la prochaine manche pour une nouvelle humiliation.','Voilà. Le coq a parlé, le coq a raison.',
    'Prochaine manche : essayez de faire moins pire. Le défi est lancé.','Fin des annonces. Je retourne dormir, vous, jouez mieux.']
};
var VT_G={
  tete:['{n} est devant. Profite, ça ne va pas durer.',
    '{n} en tête. Même une horloge cassée a raison deux fois par jour.',
    '{n} premier. On vérifiera ses manches, ça sent la triche.',
    '{n} mène. Le seul moment de gloire de sa vie, filmez.',
    '{n} en tête. Les autres jouent comme {c}, ça aide.'],
  dernier:['{n}, dernier. {f}',
    '{n} au fond du classement. Fais comme chez toi, tu y es souvent.',
    '{n}, dernier. Il joue comme {c}.',
    '{n}, la place de {s} te va bien.',
    '{n} dernier. Une soirée {a}.'],
  danger:['{n}, plus que {reste}. Prépare ton discours d’adieu.',
    '{n}, il te reste {reste}. Ça sent le sapin.',
    '{n}, encore {reste} et c’est le cimetière.',
    '{n}, {reste} avant la sortie. Appelle un taxi.',
    '{n} flirte avec la mort, reste {reste}.'],
  grosse:['{n} a pris {m} d’un coup. Il joue comme {c}.',
    '{m} pour {n} cette manche. Ce n’est pas une main, c’est une poubelle.',
    '{n}, {m} en une manche. Tu collectionnes les figures ou quoi ?',
    '{n} a mangé {m}. Bon appétit, {s}.',
    '{m} pour {n}. Une manche {a}.'],
  coqRate:['{n} a toqué pour rien. Ce n’était pas un coq, c’était un poussin.',
    'Coq raté pour {n}. Toquer c’est bien, savoir compter c’est mieux.',
    '{n} a coqué comme {c}.',
    'Le coq de {n} a fini en bouillon.'],
  coqOk:['{n} a coqué et c’est passé. Même {s} a ses éclairs.',
    'Coq réussi pour {n}. On applaudit, mais pas trop fort.'],
  elim:['{n} est mort. Repose en paix, {s}.',
    '{n} est dehors. Va faire la vaisselle, au moins tu seras utile.',
    '{n} éliminé. Cause du décès : jeu {a}.',
    '{n} quitte la table. Personne ne pleure.'],
  vainqueur:['{n} gagne. On demandera un contrôle antidopage.',
    '{n} gagne. Les autres, rentrez chez vous réfléchir à vos choix.',
    'Victoire de {n}. Les perdants ont joué comme {c}.']
};
var ADJ_P=['naïfs','maudits','distraits','désespérés','perdus','amnésiques'];
function vtPick(a){ return a[Math.floor(Math.random()*a.length)]; }
function vtLigne(cle,vars,deja){
  var g=VT_G[cle], dispo=g.filter(function(x){ return deja.indexOf(x)<0; });
  var gab=vtPick(dispo.length?dispo:g); deja.push(gab);
  var t=gab.replace(/\{(\w+)\}/g,function(_,k){
    if(k==='s') return vtPick(VT.surnom);
    if(k==='a') return vtPick(VT.adj);
    if(k==='c') return vtPick(VT.comp);
    if(k==='f') return vtPick(VT.chute);
    if(k==='adjp') return vtPick(ADJ_P);
    return vars[k]!==undefined?vars[k]:'';
  });
  return t.charAt(0).toUpperCase()+t.slice(1);
}
function voixTrashOn(){ try{ return localStorage.getItem('coq:voixTrash')!=='0'; }catch(e){ return true; } }
function lignesTrash(p,lim,nomDe){
  var t=cumuls(p), act=encoreEnJeu(p,lim), n=p.manches.length, der=p.manches[n-1];
  var en=act.slice().sort(function(a,b){ return t[a]-t[b]; });
  var dehors=p.joueurs.filter(function(id){ return act.indexOf(id)<0; });
  var deja=[], out=[];
  if(!n) return ['Aucune manche notée. Même pas commencé et vous êtes déjà nuls.'];
  if(p.fait&&p.premier){
    out.push('Partie terminée. '+vtLigne('vainqueur',{n:nomDe(p.premier)},deja));
    return out;
  }
  /* les scores, d'une traite */
  out.push('Manche '+n+'. '+en.map(function(id,k){
    return nomDe(id)+' '+t[id]+(k===0?(Math.abs(t[id])>1?' points':' point'):'');
  }).join(', ')+'.'+(dehors.length?' '+(dehors.length>1?'Éliminés : ':'Éliminé : ')+dehors.map(nomDe).join(', ')+'.':''));
  /* les cibles possibles, la plus croustillante d'abord */
  var cib=[];
  if(der){
    if(der.coq&&act.concat(dehors).indexOf(der.coq)>=0){
      var v0={n:nomDe(der.coq)};
      cib.push({poids:Number(der.scores[der.coq]||0)===0?2:5,cle:Number(der.scores[der.coq]||0)===0?'coqOk':'coqRate',v:v0});
    }
    p.joueurs.forEach(function(id){
      var m=Number(der.scores[id]||0);
      if(m>=25&&id!==der.coq) cib.push({poids:4,cle:'grosse',v:{n:nomDe(id),m:m+' points'}});
    });
    dehors.forEach(function(id){ if(der.scores[id]!==undefined&&t[id]-Number(der.scores[id]||0)<lim) cib.push({poids:6,cle:'elim',v:{n:nomDe(id)}}); });
  }
  en.forEach(function(id,k){
    var reste=Math.max(0,lim-t[id]);
    if(k>0&&reste<=20) cib.push({poids:4,cle:'danger',v:{n:nomDe(id),reste:reste+' points'}});
    else if(k===en.length-1&&en.length>2) cib.push({poids:3,cle:'dernier',v:{n:nomDe(id)}});
    else if(k===0) cib.push({poids:1,cle:'tete',v:{n:nomDe(id)}});
  });
  /* une pique, parfois deux, jamais sur le même joueur */
  var nb=en.length>=4&&Math.random()<.35?2:1, vus=[];
  while(out.length<=nb&&cib.length){
    var tot=cib.reduce(function(s,c){ return s+c.poids; },0), r=Math.random()*tot, k=0;
    while(k<cib.length-1&&(r-=cib[k].poids)>0) k++;
    var c=cib.splice(k,1)[0];
    if(vus.indexOf(c.v.n)>=0) continue;
    vus.push(c.v.n); out.push(vtLigne(c.cle,c.v,deja));
  }
  return out;
}
function boutonTrashVoix(){
  var on=voixTrashOn();
  return '<button class="btn-vt'+(on?' on':'')+'" data-voix-trash="1">\u{1F608} Trash talk '+(on?'activé':'coupé')+'</button>';
}
function majBoutonsVoix(){
  $$('[data-voix]').forEach(function(b){
    b.classList&&b.classList.toggle('parle',!!voixParle);
    var s=b.querySelector&&b.querySelector('span'); if(s) s.textContent=voixParle?'Arrêter':'Annoncer les scores';
  });
}
var VOIX_CLAUDE=[['buttery','Claude douce'],['rounded','Claude ronde'],['airy','Claude légère'],['glassy','Claude claire']];
function choixVoix(){ try{ return localStorage.getItem('coq:voixChoix')||''; }catch(e){ return ''; } }
function noteVoix(v){
  var n=v.name||'', s=0;
  if(/premium|enhanced|améliorée|amelioree|neural|natural|naturelle|siri/i.test(n)) s+=10;
  if(/google|microsoft/i.test(n)) s+=6;
  if(/fr[-_]FR/i.test(v.lang)) s+=2;
  if(/compact|espeak|eloquence|grandma|grandpa|rocko|shelley|flo|reed|sandy|eddy/i.test(n)) s-=8;
  return s;
}
function voixFr(){
  try{ var vs=window.speechSynthesis?window.speechSynthesis.getVoices():[]; }catch(e){ return []; }
  return (vs||[]).filter(function(v){ return /^fr/i.test(v.lang); }).sort(function(a,b){ return noteVoix(b)-noteVoix(a); });
}
try{ if(window.speechSynthesis&&window.speechSynthesis.addEventListener)
  window.speechSynthesis.addEventListener('voiceschanged',function(){ if(document.querySelector('.sv-voix')) render(); }); }catch(e){}
function dire(texte){
  if(typeof sonAilleurs==='function'&&sonAilleurs()){ syncDiffuser({dire:texte}); toast('\u{1F50A} Annonce envoyée à l’autre appareil'); return; }
  var ch=choixVoix();
  if(voix&&ch.indexOf('n:')!==0){
    var nom=ch.indexOf('c:')===0?ch.slice(2):'rounded';
    voixParle=true; majBoutonsVoix();
    voix.speak(texte.slice(0,1900),{voice:nom,rate:1.15,language:'fr'}).then(function(){ voixParle=false; majBoutonsVoix(); },function(e){
      voixParle=false; majBoutonsVoix();
      if(e&&e.code==='busy') toast('Arrête la dictée avant de lancer la voix.');
      else if(e&&e.code!=='viewer_stopped'&&e.code!=='interrupted') parlerNavigateur(texte);
    });
    return;
  }
  parlerNavigateur(texte);
}
function annoncerScores(ctx){
  var p=ctx==='fk'?folkloreEtat().partie:(ctx==='lb'?libreEtat().partie:((partieLive()||{}).p)); if(!p) return;
  if(voixParle){ couperVoix(); return; }
  var nomF=function(id){ return joueur(D,id).nom; }, lim=ctx==='lb'?libreLim(p):(p.limite||D.limite);
  var lignes=voixTrashOn()?lignesTrash(p,lim,nomF):[texteScores(p,lim,nomF)];
  dire(lignes.join(' '));
}
function parlerNavigateur(texte){
  try{
    var s=window.speechSynthesis; if(!s){ toast('La voix n’est pas disponible sur cet appareil.'); return; }
    s.cancel();
    var u2=new SpeechSynthesisUtterance(texte); u2.lang='fr-FR'; u2.rate=1.12; u2.pitch=1;
    var vs=voixFr(), ch=choixVoix(), v=null;
    if(ch.indexOf('n:')===0) v=vs.filter(function(x){ return x.name===ch.slice(2); })[0];
    if(!v) v=vs[0];
    if(v){ u2.voice=v; u2.lang=v.lang; }
    u2.onend=u2.onerror=function(){ voixParle=false; majBoutonsVoix(); };
    voixParle=true; majBoutonsVoix(); s.speak(u2);
  }catch(e){ voixParle=false; toast('La voix n’est pas disponible sur cet appareil.'); }
}
function reglagesVoixHTML(){
  if(!voixDispo()) return '';
  var ch=choixVoix(), opts=[];
  if(voix) VOIX_CLAUDE.forEach(function(x,i){ opts.push({id:'c:'+x[0],nom:x[1],on:ch==='c:'+x[0]||(!ch&&x[0]==='rounded')}); });
  var vs=voixFr().filter(function(v){ return noteVoix(v)>=0; }).slice(0,6);
  vs.forEach(function(v,i){ opts.push({id:'n:'+v.name,nom:(noteVoix(v)>=10?'⭐ ':'')+v.name.replace(/\s*\(.*\)$/,''),on:ch==='n:'+v.name||(!ch&&!voix&&i===0)}); });
  return '<div class="sv-voix"><div style="margin:16px 0 8px"><b>Voix des annonces</b><br>'
    +'<span style="font-size:12.5px;color:var(--dim2)">Touche une voix pour l’écouter et la garder.</span></div>'
    +'<div class="vx-l">'+(opts.length?opts.map(function(o){
      return '<button class="vx'+(o.on?' on':'')+'" data-vx="'+esc(o.id)+'">'+esc(o.nom)+'</button>'; }).join('')
      :'<span style="font-size:13px;color:var(--dim2)">Voix du téléphone par défaut.</span>')+'</div>'
    +(!voix?'<p class="aide" style="margin-top:10px">Voix trop robotique sur iPhone ? Réglages de l’iPhone → Accessibilité → '
      +'Contenu énoncé → Voix → Français : télécharge une voix « améliorée » ou « premium » (Audrey, Thomas…), '
      +'puis choisis-la ici.</p>':'')
    +'</div>';
}
function couperVoix(){
  try{ if(voix&&voix.stop) voix.stop(); }catch(e){}
  try{ if(window.speechSynthesis) window.speechSynthesis.cancel(); }catch(e){}
  voixParle=false; majBoutonsVoix();
}
function boutonVoix(ctx){
  if(!voixDispo()) return '';
  return '<button class="btn-voix'+(voixParle?' parle':'')+'" data-voix="'+ctx+'">\u{1F50A} <span>'
    +(voixParle?'Arrêter':'Annoncer les scores')+'</span></button>'+boutonTrashVoix();
}

/* ============================================================
   ONGLET : CLASSEMENT
   ============================================================ */
function vueClassement(){
  if(!D.joueurs.length)
    return bloc('<div class="vide"><div class="gros">\u{1F3C6}</div>'
      +'<div class="t">Classement vide</div>'
      +'<p class="aide">Ajoute des joueurs puis lance une partie.</p></div>');
  var l=classement(D);
  var podium=l.slice(0,3).filter(function(s){ return s.j>0; });
  var hautHTML='';
  if(podium.length===3){
    var ordre=[podium[1],podium[0],podium[2]];
    hautHTML='<div class="podium">'+ordre.map(function(s,i){
      var place=i===1?1:(i===0?2:3);
      return '<div class="pp pp'+place+'">'
        +'<div class="medaille">'+(place===1?'\u{1F947}':place===2?'\u{1F948}':'\u{1F949}')+'</div>'
        +av(s,place===1?48:40)
        +'<div class="pn">'+esc(s.nom)+'</div>'
        +'<div class="pv">'+s.pts+' pts</div>'
        +'<div class="socle" style="height:'+(place===1?62:place===2?44:32)+'px"></div></div>';
    }).join('')+'</div>';
  }
  var lignes=l.map(function(s){
    var cl=s.rang===1?'or':s.rang===2?'ar':s.rang===3?'br':'';
    return '<button class="rang-l" data-fiche="'+s.id+'">'
      +'<span class="rg '+cl+'">'+s.rang+'</span>'
      +av(s,34)
      +'<div class="ri"><div class="rn">'+esc(s.nom)+'</div>'
        +'<div class="rs">'+s.j+' partie'+(s.j>1?'s':'')+' · '+s.v+'V '+s.f+'F '+s.def+'D'
        +(s.j?' · '+Math.round(s.moy)+' pts/partie':'')+'</div></div>'
      +'<div class="rf">'+s.forme.map(function(f){
          return '<span class="f '+f+'">'+f+'</span>'; }).join('')+'</div>'
      +'<span class="rp">'+s.pts+'</span></button>';
  }).join('');
  var t=titres(D);
  var titresHTML=t.length?bloc('<h2 style="margin-bottom:4px">Les titres</h2>'
    +'<p class="aide" style="margin-bottom:14px">Décernés automatiquement, '
    +'et remis en jeu à chaque partie.</p>'
    +'<div class="titres">'+t.map(function(x){
      var j=joueur(D,x.qui);
      return '<div class="titre" style="--c:'+j.couleur+'">'
        +'<div class="te">'+x.emoji+'</div>'
        +'<div class="tc"><div class="tn">'+x.nom+'</div>'
        +'<div class="tq">'+esc(j.nom)+' · '+esc(x.detail)+'</div>'
        +'<div class="td">'+esc(x.quoi)+'</div></div></div>';
    }).join('')+'</div>'):'';
  var cr=partiesJouees(D).length?prochainCreneau(D):null;
  var suite=cr?'<button class="mn-reprise" data-menu="partie" style="margin-bottom:12px"><span class="mnr-pt">\u25B6 '+(cr.neuve?'Nouvelle soirée':'À suivre')+'</span><span class="mnr-t">Journée '+cr.journee.num+' · partie '+cr.partie.num+'</span><span class="mnr-s">'+(cr.partie.manches&&cr.partie.manches.length?'Partie en cours, manche '+(cr.partie.manches.length+1):'Prêts pour la suite ?')+'</span><span class="mnr-b">Lancer</span></button>':'';
  return saisonBanniere()+suite+hautHTML
    +bloc('<div class="rangs">'+lignes+'</div>','serre')
    +'<p class="aide" style="text-align:center;margin:-4px 0 14px">Victoire '+D.bareme.victoire
      +' pts · finaliste '+D.bareme.finale+' pt · égalité départagée aux points encaissés</p>'
    +titresHTML
    +(partiesJouees(D).length>=2?'<button class="btn-bilan" data-bilan="1"><span>\u{1F3AC}</span>'
      +'<div><b>Le bilan de la saison</b><small>La saison racontée en story</small></div><i>›</i></button>':'')
    +(partiesJouees(D).length?'<button class="btn p xl" data-partager="1">'
      +'Partager le classement</button>':'')
    +palmaresSaisons();
}

/* fiche détaillée d'un joueur */
function ouvrirFiche(id){
  var s=null; classement(D).forEach(function(x){ if(x.id===id) s=x; });
  if(!s) return;
  var j=joueur(D,id), du=duels(D)[id]||{};
  var adv=Object.keys(du).filter(function(k){ return du[k].j>0; })
    .sort(function(a,b){ return du[b].j-du[a].j; });
  var duelsHTML=adv.length?adv.map(function(k){
    var o=joueur(D,k), x=du[k];
    return '<div class="duel"><span>'+av(o,26)+esc(o.nom)+'</span>'
      +'<span class="dscore"><b class="v">'+x.v+'</b> – <b class="d">'+x.d+'</b></span></div>';
  }).join(''):'<p class="aide">Aucune confrontation pour l’instant.</p>';
  $('#modale').innerHTML='<div class="ov" id="ov"><div class="feuille">'
    +'<div class="poignee"></div>'
    +'<div style="display:flex;align-items:center;gap:13px;margin-bottom:18px">'
      +av(j,52)+'<div><h2>'+esc(j.nom)+'</h2>'
      +'<div class="aide">'+s.rang+'ᵉ du championnat · '+s.pts+' points</div></div></div>'
    +'<div class="mini-stats">'
      +mini(s.v,'victoires')+mini(s.f,'finales')+mini(s.def,'défaites')
      +mini(s.j?Math.round(s.moy):'—','pts/partie')
      +mini(s.meilleur!==null?s.meilleur:'—','meilleure')
      +mini(s.meilleureSerie,'série')
    +'</div>'
    +(s.coqs?'<div class="carte-int"><div class="ci-t">Les coqs</div>'
      +'<div class="jauge-coq"><span style="width:'+Math.round((s.tauxCoq||0)*100)+'%"></span></div>'
      +'<div class="ci-d">'+s.coqsReussis+' réussi'+(s.coqsReussis>1?'s':'')+' sur '+s.coqs
      +' · '+Math.round((s.tauxCoq||0)*100)+'% de réussite</div></div>':'')
    +'<h2 style="font-size:16px;margin:20px 0 10px">Face à face</h2>'+duelsHTML
    +'<div class="pied"><button class="btn p" data-fermer="1" style="flex:1">Fermer</button></div>'
    +'</div></div>';
  $('#ov').addEventListener('click',function(e){ if(e.target.id==='ov') fermerModale(); });
  $('[data-fermer]').onclick=fermerModale;
}
function mini(v,l){ return '<div class="ms"><b>'+v+'</b><span>'+l+'</span></div>'; }

/* ============================================================
   ONGLET : JOURNÉES
   ============================================================ */
function vueJournees(){
  if(!D.journees.length)
    return bloc('<div class="vide"><div class="gros">\u{1F4C5}</div>'
      +'<div class="t">Aucune journée</div>'
      +'<p class="aide">Lance ta première partie depuis l’onglet Partie, '
      +'la journée se créera toute seule.</p>'
      +'<button class="btn p" data-vue="partie" style="margin-top:16px">Lancer une partie</button>'
      +'</div>');
  var liste=D.journees.slice().sort(function(a,b){ return b.num-a.num; }).map(function(jr){
    var faites=jr.parties.filter(function(p){ return p.fait; }).length;
    var est=plie[jr.id]!==true;
    var b=bilanJournee(D,jr);
    var roi=b.length&&b[0].pts>0?joueur(D,b[0].id):null;
    return '<div class="jrn">'
      +'<button class="jtete-b" data-plier="'+jr.id+'">'
        +'<div><div class="jt">Journée '+jr.num+'</div>'
        +'<div class="js">'+dateCourte(jr.date)+' · '+faites+'/2 partie'+(faites>1?'s':'')+'</div></div>'
        +(roi?'<div class="roi">\u{1F451} '+esc(roi.nom)+'<span>'+b[0].pts+' pts</span></div>':'')
        +'<span class="chev">'+(est?'‹':'›')+'</span></button>'
      +(est?jr.parties.map(function(p){ return lignePartie(jr,p); }).join('')
        +bandePhotos(jr)
        +(noteJr===jr.id
          ? '<div class="jnote-edit"><textarea id="jnote" rows="3" maxlength="400" '
            +'placeholder="Chez Tom. Lea a renversé son verre sur le roi de cœur…">'
            +esc(jr.note||'')+'</textarea>'
            +'<div class="duo" style="margin-top:9px">'
            +'<button class="btn sm" data-note-non="1">Annuler</button>'
            +'<button class="btn p sm" data-note-ok="'+jr.id+'">Enregistrer</button></div></div>'
          : (jr.note
            ? '<button class="jnote" data-note="'+jr.id+'">'
              +'<span class="jne">\u270D\uFE0F</span>'+esc(jr.note)+'</button>'
            : '<button class="jnote vide" data-note="'+jr.id+'">'
              +'<span class="jne">\u270D\uFE0F</span>Ajouter une note de soirée</button>'))
        +'<div class="jfin">'
        +(confirmer==='j:'+jr.id
          ? '<div class="conf" style="margin:8px 0"><div class="conft">Supprimer la journée '
            +jr.num+' ?</div><p class="confq">'
            +(faites?'Ses '+faites+' partie'+(faites>1?'s':'')+' seront effacée'
              +(faites>1?'s':'')+' du championnat.':'Elle est encore vide.')+'</p>'
            +'<div class="duo"><button class="btn" data-conf-non="1">Non</button>'
            +'<button class="btn rouge" data-conf-supj="'+jr.id+'">Oui</button></div></div>'
          : '<button class="btn lien danger" data-supj="'+jr.id+'">'
            +'Supprimer la journée</button>')
        +'</div>':'')
      +'</div>';
  }).join('');
  var gf=grilleFinale(D);
  return liste
    +(gf?blocFinale(gf):'')
    +'<button class="btn" data-nouvelle="1" style="width:100%;margin-top:4px">'
    +'Ajouter la journée '+prochainNumero(D)+'</button>';
}
function lignePartie(jr,p){
  if(D.enCours&&D.enCours.partieId===p.id)
    return '<div class="prt"><div class="pg"><div class="pl">Partie '+p.num+'</div>'
      +'<div class="pen">● En cours · manche '+(p.manches.length+1)+'</div></div>'
      +'<button class="btn xs p" data-vue="partie">Reprendre</button></div>';
  if(!p.fait)
    return '<div class="prt"><div class="pg"><div class="pl">Partie '+p.num+'</div>'
      +'<div class="pvide">Pas encore jouée</div></div>'
      +'<button class="btn xs" data-saisir="'+jr.id+':'+p.id+'">Saisir</button></div>';
  var autres=p.joueurs.filter(function(id){ return id!==p.premier&&id!==p.second; });
  return '<div class="prt"><div class="pg"><div class="pl">Partie '+p.num
    +(p.manches&&p.manches.length?' · '+p.manches.length+' manches':'')+'</div>'
    +'<div class="pres"><span class="vq">\u{1F413} '+esc(joueur(D,p.premier).nom)+'</span> '
    +'<span class="dim2">'+(p.scores[p.premier]||0)+'</span>'
    +(p.second?' · <span class="fn">'+esc(joueur(D,p.second).nom)+'</span> '
      +'<span class="dim2">'+(p.scores[p.second]||0)+'</span>':'')+'</div>'
    +(autres.length?'<div class="pautres">'+autres.map(function(id){
        return esc(joueur(D,id).nom)+' '+(p.scores[id]||0); }).join(' · ')+'</div>':'')
    +'</div>'
    +'<button class="btn xs" data-saisir="'+jr.id+':'+p.id+'">Modifier</button></div>';
}
function blocFinale(gf){
  var po=D.playoffs||{demies:[null,null],finale:null};
  function match(a,b,gagnant,cle){
    return '<div class="mf">'
      +'<button class="mfj'+(gagnant===a.id?' g':'')+'" data-po="'+cle+':'+a.id+'">'
        +av(a,26)+esc(a.nom)+'</button>'
      +'<span class="vs">vs</span>'
      +'<button class="mfj'+(gagnant===b.id?' g':'')+'" data-po="'+cle+':'+b.id+'">'
        +av(b,26)+esc(b.nom)+'</button></div>';
  }
  var d0=gf.demies[0], d1=gf.demies[1];
  var f0=po.demies&&po.demies[0], f1=po.demies&&po.demies[1];
  var finale='';
  if(f0&&f1){
    var A=joueur(D,f0), B=joueur(D,f1);
    finale='<div class="ci-t" style="margin-top:16px">Finale</div>'
      +match(A,B,po.finale,'f');
    if(po.finale) finale+='<div class="champion">\u{1F3C6} '+esc(joueur(D,po.finale).nom)
      +' champion de la saison</div>';
  }
  return bloc('<h2 style="margin-bottom:4px">Phase finale</h2>'
    +'<p class="aide" style="margin-bottom:14px">Les quatre premiers du classement. '
    +'Touche le vainqueur de chaque match.</p>'
    +'<div class="ci-t">Demi-finales</div>'
    +match(d0.a,d0.b,f0,'d0')+match(d1.a,d1.b,f1,'d1')
    +finale);
}

/* --- saisie manuelle d'une partie déjà jouée --- */
var saisie=null;
function ouvrirSaisie(idJ,idP){
  var jr=null,p=null;
  D.journees.forEach(function(x){ if(x.id===idJ){ jr=x;
    x.parties.forEach(function(y){ if(y.id===idP) p=y; }); } });
  if(!p) return;
  saisie={jr:jr,p:p,
    joueurs:p.joueurs.length?p.joueurs.slice():D.joueurs.map(function(j){ return j.id; }),
    scores:JSON.parse(JSON.stringify(p.scores||{})),
    premier:p.premier,second:p.second,err:''};
  dessinerSaisie();
}
function dessinerSaisie(){
  var s=saisie;
  var jetons=D.joueurs.map(function(j){
    var on=s.joueurs.indexOf(j.id)>=0;
    return '<button class="jeton'+(on?' on':'')+'" data-bascule="'+j.id+'" '
      +'style="'+(on?'border-color:'+j.couleur+';background:'+j.couleur+'22':'')+'">'
      +av(j,22)+esc(j.nom)+'</button>';
  }).join('');
  var lignes=s.joueurs.map(function(id){
    var j=joueur(D,id);
    return '<div class="msaisie" style="--c:'+j.couleur+'">'
      +'<div class="mj">'+av(j,28)+'<div class="n">'+esc(j.nom)+'</div></div>'
      +'<input type="number" inputmode="numeric" min="0" max="999" placeholder="total" '
      +'data-score="'+id+'" value="'+(s.scores[id]!==undefined?s.scores[id]:'')+'"></div>';
  }).join('');
  var pod=s.joueurs.map(function(id){
    var r=s.premier===id?'v':(s.second===id?'f':'');
    return '<button class="pod'+(r?' '+r:'')+'" data-podium="'+id+'">'+esc(joueur(D,id).nom)
      +(r==='v'?'<span>Vainqueur</span>':r==='f'?'<span>Finaliste</span>':'')+'</button>';
  }).join('');
  $('#modale').innerHTML='<div class="ov" id="ov"><div class="feuille">'
    +'<div class="poignee"></div>'
    +'<h2>Journée '+s.jr.num+' · partie '+s.p.num+'</h2>'
    +'<p class="aide" style="margin-bottom:16px">Saisie à la main, pour une partie '
    +'jouée sans l’app.</p>'
    +'<div class="ci-t">Qui jouait</div><div class="jetons">'+jetons+'</div>'
    +(s.joueurs.length?'<div class="ci-t" style="margin-top:16px">Score final de chacun</div>'
      +lignes
      +'<div class="ci-t" style="margin-top:16px">Podium</div>'
      +'<p class="aide" style="margin-bottom:10px">Une touche pour le vainqueur, '
      +'une deuxième pour le finaliste.</p>'
      +'<div class="pods">'+pod+'</div>':'')
    +'<div class="err">'+esc(s.err||'')+'</div>'
    +'<div class="pied"><button class="btn" data-fermer="1">Annuler</button>'
    +'<button class="btn p" data-ok-saisie="1">Enregistrer</button></div></div></div>';
  var ov=$('#ov');
  ov.addEventListener('click',function(e){ if(e.target.id==='ov') fermerModale(); });
  $$('[data-bascule]').forEach(function(b){
    b.onclick=function(){
      var id=b.getAttribute('data-bascule'), k=saisie.joueurs.indexOf(id);
      if(k>=0){ saisie.joueurs.splice(k,1);
        if(saisie.premier===id) saisie.premier=null;
        if(saisie.second===id) saisie.second=null; }
      else saisie.joueurs.push(id);
      saisie.err=''; dessinerSaisie();
    };
  });
  $$('[data-score]').forEach(function(i){
    i.oninput=function(){ saisie.scores[i.getAttribute('data-score')]=i.value; };
  });
  $$('[data-podium]').forEach(function(b){
    b.onclick=function(){
      var id=b.getAttribute('data-podium');
      if(saisie.premier===id){ saisie.premier=null; saisie.second=id; }
      else if(saisie.second===id){ saisie.second=null; }
      else if(!saisie.premier) saisie.premier=id;
      else saisie.second=id;
      saisie.err=''; dessinerSaisie();
    };
  });
  $('[data-fermer]').onclick=fermerModale;
  $('[data-ok-saisie]').onclick=function(){
    var s=saisie, e=null;
    if(s.joueurs.length<2) e='Il faut au moins deux joueurs.';
    else if(!s.premier) e='Désigne le vainqueur.';
    else if(!s.second) e='Désigne le finaliste.';
    else if(s.premier===s.second) e='Vainqueur et finaliste doivent être différents.';
    if(!e) for(var i=0;i<s.joueurs.length;i++){
      var v=s.scores[s.joueurs[i]];
      if(v===''||v===null||v===undefined||isNaN(Number(v))||Number(v)<0){
        e='Renseigne un score valable pour chaque joueur.'; break; }
    }
    if(e){ s.err=e; dessinerSaisie(); return; }
    s.p.joueurs=s.joueurs.slice();
    s.p.scores={}; s.joueurs.forEach(function(id){ s.p.scores[id]=Number(s.scores[id]); });
    s.p.premier=s.premier; s.p.second=s.second; s.p.fait=true; s.p.live=false; s.p.fin=s.p.fin||Date.now();
    s.p.manches=s.p.manches||[]; s.p.elimines=[];
    sauver(); fermerModale(); render(); toast('Résultat enregistré.','ok');
  };
}

/* ============================================================
   ONGLET : STATS
   ============================================================ */
/* ============================================================
   ONGLET : STATISTIQUES
   Deux regards : l'ensemble du championnat, et la fiche d'un joueur.
   ============================================================ */

function vueStats(){
  var ps=partiesJouees(D);
  if(!ps.length)
    return bloc('<div class="vide"><div class="gros">\u{1F4CA}</div>'
      +'<div class="t">Pas encore de statistiques</div>'
      +'<p class="aide">Elles se rempliront dès ta première partie.</p></div>');
  /* les fiches personnelles ont leur propre onglet : ici, l'ensemble */
  return statsGlobales();
}

/* ---------- vue d'ensemble ---------- */
/* ---------- courbes de la saison : points cumulés journée après journée ---------- */
var courbeSel=null;
function courbeSaison(){
  var J=D.journees.filter(function(jr){ return jr.parties.some(function(p){ return p.fait; }); });
  if(J.length<2) return bloc('<h2 style="margin-bottom:4px">\u{1F4C8} Courbes de la saison</h2><p class="aide">La courbe des points apparaît dès 2 journées jouées.</p>');
  var ids=D.joueurs.filter(function(j){ return J.some(function(jr){ return jr.parties.some(function(p){ return p.fait&&p.joueurs.indexOf(j.id)>=0; }); }); }).map(function(j){ return j.id; });
  var cumul={}, series={}; ids.forEach(function(id){ cumul[id]=0; series[id]=[0]; });
  J.forEach(function(jr){ jr.parties.forEach(function(p){ if(!p.fait) return; ids.forEach(function(id){ cumul[id]+=pointsPartie(D,p,id); }); });
    ids.forEach(function(id){ series[id].push(cumul[id]); }); });
  var n=J.length, max=Math.max(3,Math.max.apply(null,ids.map(function(id){ return cumul[id]; })));
  var W=400,H=240,g=26,d=10,h=10,b=22, X=function(i){ return g+(W-g-d)*i/n; }, Y=function(v){ return H-b-(H-b-h)*v/max; };
  var grille='', pas=max>30?10:max>12?5:max>6?2:1;
  for(var v=0;v<=max;v+=pas) grille+='<line x1="'+g+'" x2="'+(W-d)+'" y1="'+Y(v)+'" y2="'+Y(v)+'" class="cs-g"/><text x="'+(g-6)+'" y="'+(Y(v)+4)+'" class="cs-y">'+v+'</text>';
  for(var i=0;i<=n;i++) if(n<=12||i%Math.ceil(n/12)===0) grille+='<text x="'+X(i)+'" y="'+(H-8)+'" class="cs-x">'+(i?'J'+J[i-1].num:'')+'</text>';
  var ordre=ids.slice().sort(function(a,b2){ return cumul[b2]-cumul[a]; });
  var lignes=ordre.slice().reverse().map(function(id){
    var j=joueur(D,id), sel=!courbeSel||courbeSel===id;
    var pts=series[id].map(function(v,i){ return X(i).toFixed(1)+','+Y(v).toFixed(1); }).join(' ');
    return '<polyline points="'+pts+'" fill="none" stroke="'+j.couleur+'" stroke-width="'+(courbeSel===id?4:2.6)+'" stroke-linejoin="round" stroke-linecap="round" opacity="'+(sel?1:.15)+'"/>'
      +'<circle cx="'+X(n)+'" cy="'+Y(cumul[id])+'" r="'+(courbeSel===id?6:4.5)+'" fill="'+j.couleur+'" opacity="'+(sel?1:.15)+'"/>';
  }).join('');
  var leg=ordre.map(function(id,k){ var j=joueur(D,id);
    return '<button class="cs-l'+(courbeSel===id?' on':'')+'" data-courbe="'+id+'" style="--c:'+j.couleur+'"><i></i>'+(k+1)+'. '+esc(j.nom)+' <b>'+cumul[id]+'</b></button>'; }).join('');
  return bloc('<h2 style="margin-bottom:4px">\u{1F4C8} Courbes de la saison</h2><p class="aide" style="margin-bottom:8px">Points de championnat cumulés après chaque journée. Touche un nom pour suivre sa courbe.</p>'
    +'<div class="cs"><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Points cumulés par journée">'+grille+lignes+'</svg></div><div class="cs-leg">'+leg+'</div>');
}
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-courbe]'); if(!b) return;
  var id=b.getAttribute('data-courbe'); courbeSel=courbeSel===id?null:id; render();
});
function statsGlobales(){
  var g=globales(D), l=classement(D).filter(function(s){ return s.j>0; });

  var tuiles='<div class="st-grille">'
    +tuile(g.parties,'parties','jouées en '+g.journees+' journée'+(g.journees>1?'s':''),
      'var(--neon-c)','\u{1F3B4}')
    +tuile(g.manches,'manches',nombre(g.manchesParPartie)+' par partie en moyenne',
      'var(--violet)','\u{1F501}')
    +tuile(g.coqs,'coqs tentés',
      (g.tauxCoq!==null?Math.round(g.tauxCoq*100)+'% réussis':'—'),
      'var(--neon-o)','\u{1F413}')
    +tuile(g.parfaites,'manches à zéro',
      Math.round(g.tauxParfaites*100)+'% des manches','var(--vert)','✨')
    +'</div>';

  var records='<div class="st-rec">'
    +ligneRec('\u{1F947}','Meilleure partie',joueur(D,g.meilleurePartie.id).nom,
      g.meilleurePartie.v+' pts','var(--vert)')
    +ligneRec('\u{1F4A5}','Pire partie',joueur(D,g.pirePartie.id).nom,
      g.pirePartie.v+' pts','var(--rouge)')
    +(g.pireManche?ligneRec('\u{1F525}','Pire manche',joueur(D,g.pireManche.id).nom,
      g.pireManche.v+' pts','var(--neon-m)'):'')
    +(g.plusLongue?ligneRec('\u{1F40C}','Partie la plus longue','',
      g.plusLongue.n+' manches','var(--neon-c)'):'')
    +(g.plusCourte?ligneRec('⚡','Partie la plus courte','',
      g.plusCourte.n+' manche'+(g.plusCourte.n>1?'s':''),'var(--neon-o)'):'')
    +(g.chronometrees?ligneRec('⏱️','Temps de jeu cumulé',
      g.chronometrees+' partie'+(g.chronometrees>1?'s':'')+' chronométrée'
      +(g.chronometrees>1?'s':''),dureeTexte(g.minutes),'var(--violet)'):'')
    +(g.dureeMoyenne!==null?ligneRec('⏳','Durée moyenne','',
      dureeTexte(g.dureeMoyenne),'var(--neon-c)'):'')
    +'</div>';

  /* la course au titre, journée après journée */
  var ev=evolution(D);
  var courbe=ev.journees.length>=2?bloc('<h2 style="margin-bottom:4px">La course au titre</h2>'
    +'<p class="aide" style="margin-bottom:14px">Points cumulés, journée après journée.</p>'
    +graphe(ev)
    +'<div class="st-leg">'+l.map(function(s){
      return '<span class="lg"><i style="background:'+s.couleur+'"></i>'+esc(s.nom)+'</span>';
    }).join('')+'</div>'):'';

  var maxMoy=Math.max.apply(null,l.map(function(s){ return s.moy; }))||1;
  var maxPris=Math.max.apply(null,l.map(function(s){ return s.pris; }))||1;
  var barresMoy=l.slice().sort(function(a,b){ return a.moy-b.moy; }).map(function(s,i){
    return barre(s.nom,s.moy/maxMoy*100,nombre(s.moy),s.couleur,i===0); }).join('');
  var barresPris=l.slice().sort(function(a,b){ return a.pris-b.pris; }).map(function(s,i){
    return barre(s.nom,s.pris/maxPris*100,s.pris,s.couleur,i===0); }).join('');

  var coqueurs=l.filter(function(s){ return s.coqs>0; })
    .sort(function(a,b){ return (b.tauxCoq||0)-(a.tauxCoq||0); });
  var coqHTML=coqueurs.length?bloc('<h2 style="margin-bottom:4px">Les coqs</h2>'
    +'<p class="aide" style="margin-bottom:14px">Un coq est réussi quand celui qui l’a lancé '
    +'termine la manche à zéro.</p>'
    +coqueurs.map(function(s){
      var t=Math.round((s.tauxCoq||0)*100);
      return '<div class="coq-l"><span class="cn">'+av(s,26)+esc(s.nom)+'</span>'
        +'<span class="cj"><span style="width:'+t+'%;background:'+s.couleur+'"></span></span>'
        +'<span class="cv">'+s.coqsReussis+'/'+s.coqs+'</span></div>';
    }).join('')):'';

  var pr=projection(D);
  var projHTML=pr.reste>0?bloc('<h2 style="margin-bottom:4px">Projection</h2>'
    +'<p class="aide" style="margin-bottom:14px">Si chacun garde son rythme sur les '
    +pr.reste+' journée'+(pr.reste>1?'s':'')+' restante'+(pr.reste>1?'s':'')+'.</p>'
    +pr.lignes.map(function(x,i){
      var j=joueur(D,x.id);
      return '<div class="proj"><span class="pr">'+(i+1)+'</span>'+av(j,26)
        +'<span class="pn">'+esc(x.nom)+'</span>'
        +'<span class="pa">'+x.pts+'</span><span class="pfl">→</span>'
        +'<span class="pf">'+x.fin+'</span></div>';
    }).join('')):'';

  return courbeSaison()+tuiles
    +bloc('<h2 style="margin-bottom:12px">Les records</h2>'+records)
    +courbe
    +bloc('<h2 style="margin-bottom:4px">Moyenne par partie</h2>'
      +'<p class="aide" style="margin-bottom:14px">La stat la plus juste : elle ne punit pas '
      +'ceux qui jouent plus.</p><div class="barres">'+barresMoy+'</div>')
    +bloc('<h2 style="margin-bottom:4px">Points encaissés au total</h2>'
      +'<p class="aide" style="margin-bottom:14px">Le cumul de tous les scores de fin de partie.</p>'
      +'<div class="barres">'+barresPris+'</div>')
    +coqHTML+blocMancheFatale()+blocPoidsRoles()+palmaresHTML()+vueDuels()+projHTML
    +(g.folklore?bloc('<h2 style="margin-bottom:6px">Hors championnat</h2>'
      +'<p class="aide">'+g.folklore+' partie'+(g.folklore>1?'s':'')+' folklorique'
      +(g.folklore>1?'s':'')+' jouée'+(g.folklore>1?'s':'')+'. '
      +'Elles ne comptent dans aucune de ces statistiques.</p>'):'');
}


/* ---------- stats avancées : les blocs ---------- */
var ROLE_NOM={commence:'Celui qui commence',distribue:'Celui qui distribue'};
var ROLE_EMO={commence:'▶️',distribue:'\u{1F0CF}'};
function blocPoidsRoles(){
  var pr=poidsRoles(D);
  var lignes=ROLES_CLES.filter(function(r){ return pr[r].parties>0; }).map(function(r){
    var o=pr[r], t=Math.round(o.taux*100), a=Math.round(o.tauxAttendu*100);
    var ecart=t-a;
    var verdict=o.parties<4?'trop tôt pour conclure'
      :(ecart>=10?'avantage net':(ecart<=-10?'plutôt un handicap':'aucun effet visible'));
    return '<div class="pr-l">'
      +'<div class="pr-h"><span>'+ROLE_EMO[r]+' '+ROLE_NOM[r]+'</span>'
      +'<b class="'+(ecart>=10?'plus':(ecart<=-10?'moins':''))+'">'+t+' %</b></div>'
      +'<div class="pr-j"><i style="width:'+t+'%"></i><u style="left:'+a+'%"></u></div>'
      +'<div class="pr-s">'+o.victoires+' victoire'+(o.victoires>1?'s':'')+' sur '+o.parties
      +' · le hasard donnerait '+a+' % · <em>'+verdict+'</em></div></div>';
  }).join('');
  if(!lignes) return '';
  return bloc('<h2 style="margin-bottom:4px">Le poids des rôles</h2>'
    +'<p class="aide" style="margin-bottom:14px">Celui qui tient un rôle gagne-t-il plus souvent '
    +'que le hasard ? Le trait blanc marque ce que donnerait le hasard.</p>'+lignes);
}
function blocMancheFatale(){
  var rep=repartitionFatale(D);
  if(!rep.eliminations) return '';
  var ks=Object.keys(rep.parManche).map(Number);
  var max=Math.max.apply(null,ks), haut=0;
  ks.forEach(function(k){ haut=Math.max(haut,rep.parManche[k]); });
  var cols='';
  for(var k=1;k<=max;k++){
    var v=rep.parManche[k]||0;
    cols+='<div class="mf-c'+(k===rep.pic?' pic':'')+'"><span class="mf-v">'+(v||'')+'</span>'
      +'<i style="height:'+Math.round(v/haut*100)+'%"></i><span class="mf-k">'+k+'</span></div>';
  }
  var parJoueur=D.joueurs.map(function(j){ return {j:j,m:mancheFatale(D,j.id)}; })
    .filter(function(x){ return x.m; })
    .sort(function(a,b){ return b.m.moyenne-a.m.moyenne; });
  return bloc('<h2 style="margin-bottom:4px">La manche fatale</h2>'
    +'<p class="aide" style="margin-bottom:14px">À quelle manche les joueurs tombent. '
    +'Les parties durent '+nombre(rep.longueurMoyenne)+' manches en moyenne, '
    +'et c’est à la manche '+rep.pic+' qu’on saute le plus.</p>'
    +'<div class="mf">'+cols+'</div>'
    +'<div class="mf-t">Qui tient le plus longtemps · manche moyenne d’élimination</div>'
    +parJoueur.map(function(x,i){
      return barre(x.j.nom,x.m.moyenne/max*100,nombre(x.m.moyenne),x.j.couleur,i===0);
    }).join(''));
}
function blocRivaux(id){
  var r=rivaux(D,id), mf=mancheFatale(D,id), rj=rolesJoueur(D,id);
  var carte=function(x,type){
    if(!x) return '<div class="rv-c vide"><div class="rv-t">'+(type==='n'?'Sa némésis':'Sa victime')
      +'</div><div class="rv-v">personne</div><div class="rv-s">'
      +(type==='n'?'aucun adversaire ne domine ce duel':'aucun adversaire dominé')+'</div></div>';
    var a=joueur(D,x.id);
    return '<div class="rv-c '+type+'" style="--c:'+a.couleur+'">'
      +'<div class="rv-t">'+(type==='n'?'\u{1F608} Sa némésis':'\u{1F3AF} Sa victime')+'</div>'
      +av(a,42)+'<div class="rv-v">'+esc(a.nom)+'</div>'
      +'<div class="rv-s">'+(type==='n'?'devant dans '+x.d:'derrière dans '+x.v)
      +' partie'+((type==='n'?x.d:x.v)>1?'s':'')+' sur '+x.j+'</div></div>';
  };
  var roles=ROLES_CLES.filter(function(k){ return rj[k].parties; }).map(function(k){
    return '<div class="rj-l"><span>'+ROLE_EMO[k]+' '+({commence:'En commençant',
      distribue:'En distribuant'})[k]+'</span><b>'+rj[k].victoires+' / '+rj[k].parties
      +'</b></div>';
  }).join('');
  return bloc('<h2 style="margin-bottom:12px">Rivalités et habitudes</h2>'
    +'<div class="rv-g">'+carte(r.nemesis,'n')+carte(r.victime,'v')+'</div>'
    +'<div class="rj">'
      +'<div class="rj-l"><span>\u{1F480} Sa manche fatale</span><b>'
      +(mf?'manche '+nombre(mf.moyenne):'aucune élimination')+'</b></div>'
      +(mf?'<div class="rj-s">'+mf.n+' élimination'+(mf.n>1?'s':'')+', entre la manche '
        +mf.min+' et la '+mf.max+'</div>':'')
      +roles
      +(roles?'<div class="rj-s">victoires selon le rôle tiré au sort</div>':'')
      +((function(){ var n=0; palmaresTournois(D).forEach(function(x){ if(x.id===id) n=x.n; });
          return n?'<div class="rj-l"><span>⚔️ Tournois gagnés</span><b>'+n+'</b></div>':''; })())
    +'</div>');
}

/* ---------- fiche d'un joueur ---------- */
function fichePerso(id,complet){
  var f=ficheJoueur(D,id);
  if(!f) return bloc('<p class="aide">Aucune donnée pour ce joueur.</p>');
  var j=joueur(D,id), c=j.couleur;

  var entete='<div class="st-tete" style="--o:'+c+'">'
    +'<div class="st-halo"></div>'
    +av(j,62)
    +'<div class="st-nom">'+esc(f.nom)+'</div>'
    +'<div class="st-rang">'+f.rang+'<sup>'+(f.rang===1?'er':'e')+'</sup> du championnat '
    +'· '+f.pts+' point'+(f.pts>1?'s':'')+'</div>'
    +'<div class="st-forme">'+f.forme.map(function(x){
      return '<span class="f '+x+'">'+x+'</span>'; }).join('')+'</div>'
    +'</div>';

  /* trois jauges qui se lisent d'un coup d'œil */
  var jauges='<div class="st-jauges">'
    +anneau(Math.round(f.tauxVictoire*100),'Victoires',f.v+' sur '+f.j,c)
    +anneau(Math.round(f.tauxPodium*100),'Podium',(f.v+f.f)+' sur '+f.j,'var(--neon-o)')
    +anneau(f.coqs?Math.round(f.tauxCoq*100):0,'Coqs réussis',
      f.coqs?f.coqsReussis+' sur '+f.coqs:'aucun coq','var(--neon-m)')
    +'</div>';

  var chiffres='<div class="st-grille">'
    +tuile(nombre(f.moy),'pts par partie',f.pris+' au total','var(--neon-c)','\u{1F4C9}')
    +tuile(nombre(f.ptsParManche),'pts par manche',f.manches+' manches jouées',
      'var(--violet)','\u{1F3B2}')
    +tuile(f.parfaites,'manches à zéro',
      Math.round(f.tauxParfaites*100)+'% de ses manches','var(--vert)','✨')
    +tuile(f.rangMoyen?nombre(f.rangMoyen):'—','place moyenne',
      f.dernier?f.dernier+' fois dernier':'jamais dernier','var(--neon-o)','\u{1F3C1}')
    +'</div>';

  var detail='<div class="st-rec">'
    +ligneRec('\u{1F947}','Meilleure partie','',f.meilleur+' pts','var(--vert)')
    +ligneRec('\u{1F4A5}','Pire partie','',f.pire+' pts','var(--rouge)')
    +(f.regularite!==null?ligneRec('\u{1F4CF}','Régularité',
      f.regularite<15?'très régulier':(f.regularite<30?'variable':'imprévisible'),
      '±'+nombre(f.regularite),'var(--neon-c)'):'')
    +(f.meilleureSerie>1?ligneRec('\u{1F525}','Plus longue série','',
      f.meilleureSerie+' victoires','var(--neon-m)'):'')
    +(f.serieEnCours>0?ligneRec('\u{1F680}','Série en cours','',
      f.serieEnCours+' victoire'+(f.serieEnCours>1?'s':''),'var(--or)'):'')
    +(f.manchePremierCoq?ligneRec('\u{1F413}','Coque en moyenne','',
      'manche '+nombre(f.manchePremierCoq),'var(--neon-o)'):'')
    +(f.journeesGagnees?ligneRec('\u{1F451}','Journées remportées','',
      String(f.journeesGagnees),'var(--or)'):'')
    +'</div>';

  var journees='';
  if(f.meilleureJournee&&f.pireJournee&&f.meilleureJournee.num!==f.pireJournee.num){
    journees=bloc('<h2 style="margin-bottom:12px">Ses journées</h2>'
      +'<div class="st-duo">'
      +'<div class="st-jr bonne"><div class="jrl">Meilleure</div>'
      +'<div class="jrv">J'+f.meilleureJournee.num+'</div>'
      +'<div class="jrd">'+f.meilleureJournee.pts+' point'
      +(f.meilleureJournee.pts>1?'s':'')+' marqué'+(f.meilleureJournee.pts>1?'s':'')+'</div></div>'
      +'<div class="st-jr mauvaise"><div class="jrl">Pire</div>'
      +'<div class="jrv">J'+f.pireJournee.num+'</div>'
      +'<div class="jrd">'+f.pireJournee.pts+' point'
      +(f.pireJournee.pts>1?'s':'')+'</div></div>'
      +'</div>');
  }

  var face='';
  if(f.victime||f.bourreau){
    face=bloc('<h2 style="margin-bottom:12px">Ses face-à-face</h2>'
      +(f.victime?'<div class="st-vs bonne">'+av(joueur(D,f.victime.id),34)
        +'<div class="vsi"><div class="vst">Sa victime préférée</div>'
        +'<div class="vsn">'+esc(joueur(D,f.victime.id).nom)+'</div></div>'
        +'<div class="vsc">'+f.victime.v+'<span>–'+f.victime.d+'</span></div></div>':'')
      +(f.bourreau?'<div class="st-vs mauvaise">'+av(joueur(D,f.bourreau.id),34)
        +'<div class="vsi"><div class="vst">Sa bête noire</div>'
        +'<div class="vsn">'+esc(joueur(D,f.bourreau.id).nom)+'</div></div>'
        +'<div class="vsc">'+f.bourreau.v+'<span>–'+f.bourreau.d+'</span></div></div>':''));
  }

  /* sa courbe à lui, détachée du reste */
  var ev=evolution(D);
  var saCourbe=ev.journees.length>=2
    ? bloc('<h2 style="margin-bottom:4px">Sa progression</h2>'
      +'<p class="aide" style="margin-bottom:14px">Ses points cumulés face aux autres.</p>'
      +graphe(ev,id))
    : '';

  var bg=badgesDe(D,id);
  var gagnes=bg.gagnes.map(function(b){
    return '<div class="bdg '+b.rang+'" title="'+esc(b.quoi)+'">'
      +'<span class="bdg-e">'+b.emo+'</span>'
      +'<span class="bdg-n">'+esc(b.nom)+'</span></div>';
  }).join('');
  var aVenir=bg.restants.slice(0,3).map(function(b){
    return '<div class="bdg verrou"><span class="bdg-e">'+b.emo+'</span>'
      +'<span class="bdg-n">'+esc(b.nom)+'</span>'
      +'<span class="bdg-q">'+esc(b.quoi)+'</span></div>';
  }).join('');
  var badgesHTML=complet?murJoueur(id)
    :bloc('<h2 style="margin-bottom:4px">Ses badges</h2>'
    +'<p class="aide" style="margin-bottom:14px">'
    +bg.gagnes.length+' sur '+BADGES.length+' décrochés.</p>'
    +(gagnes?'<div class="bdgs">'+gagnes+'</div>'
      :'<p class="aide">Aucun pour l’instant.</p>')
    +(aVenir?'<div class="ci-t" style="margin-top:16px">À portée</div>'
      +'<div class="bdgs vert">'+aVenir+'</div>':''));
  var dureeHTML=f.dureeMoyenne!==null
    ? ligneRec('⏱️','Temps de jeu','',dureeTexte(f.minutes),'var(--violet)') : '';
  return entete+jauges+chiffres
    +bloc('<h2 style="margin-bottom:12px">Dans le détail</h2>'+detail+dureeHTML)
    +blocRivaux(id)+badgesHTML+journees+face+saCourbe
    +'<button class="btn p xl" data-expo-fiche="'+id+'" style="margin-top:4px">'
    +'Partager sa fiche</button>';
}

/* le palmarès des badges, pour donner envie d'en décrocher */
function palmaresHTML(){
  var p=palmares(D).filter(function(x){ return x.n>0; });
  if(!p.length) return '';
  var max=p[0].n||1;
  return bloc('<h2 style="margin-bottom:4px">Les badges</h2>'
    +'<p class="aide" style="margin-bottom:14px">'+BADGES.length
    +' badges à décrocher. Touche un joueur en haut pour voir les siens.</p>'
    +p.map(function(x){
      return '<div class="coq-l"><span class="cn">'+av(x,26)+esc(x.nom)+'</span>'
        +'<span class="cj"><span style="width:'+(x.n/max*100)+'%;background:'
        +x.couleur+'"></span></span>'
        +'<span class="cv">'+x.n+(x.or?' · '+x.or+'🥇':'')+'</span></div>';
    }).join(''));
}

/* ---------- briques d'affichage ---------- */
/* un nombre lisible, avec au plus une décimale */
function nombre(v){
  if(v===null||v===undefined) return '—';
  return (Math.round(v*10)/10).toString().replace('.',',');
}
function tuile(valeur,titre,sous,couleur,emo){
  return '<div class="st-tuile" style="--o:'+couleur+'">'
    +'<div class="stu-e">'+emo+'</div>'
    +'<div class="stu-v">'+valeur+'</div>'
    +'<div class="stu-t">'+titre+'</div>'
    +(sous?'<div class="stu-s">'+sous+'</div>':'')+'</div>';
}
function ligneRec(emo,titre,qui,valeur,couleur){
  return '<div class="st-l" style="--o:'+couleur+'">'
    +'<span class="stl-e">'+emo+'</span>'
    +'<span class="stl-t">'+titre+(qui?'<span>'+esc(qui)+'</span>':'')+'</span>'
    +'<span class="stl-v">'+valeur+'</span></div>';
}
function barre(nom,pct,val,c,premier){
  return '<div class="barre'+(premier?' top':'')+'"><span class="bn">'+esc(nom)+'</span>'
    +'<span class="bp"><span class="bj" style="width:'+pct+'%;background:'+c+'"></span></span>'
    +'<span class="bv">'+val+'</span></div>';
}
/* anneau de progression, en SVG */
function anneau(pct,titre,sous,couleur){
  var r=26, p=2*Math.PI*r;
  var rempli=Math.max(0,Math.min(100,pct))/100*p;
  return '<div class="st-anneau" style="--o:'+couleur+'">'
    +'<svg viewBox="0 0 64 64">'
      +'<circle cx="32" cy="32" r="'+r+'" class="an-fond"/>'
      +'<circle cx="32" cy="32" r="'+r+'" class="an-trait" '
      +'stroke-dasharray="'+rempli.toFixed(1)+' '+p.toFixed(1)+'" '
      +'transform="rotate(-90 32 32)"/>'
      +'<text x="32" y="32" text-anchor="middle" dominant-baseline="central" '
      +'class="an-txt">'+pct+'</text>'
    +'</svg>'
    +'<div class="an-t">'+titre+'</div><div class="an-s">'+sous+'</div></div>';
}
/* courbe des points cumulés ; un joueur peut être mis en avant */
function graphe(ev,vedette){
  var L=300, H=150, mg=10;
  var n=ev.journees.length;
  var pasX=(L-mg*2)/Math.max(1,n);
  var ech=function(v){ return H-mg-(v/ev.max)*(H-mg*2); };
  var lignes='', points='';
  D.joueurs.forEach(function(j){
    var serie=ev.lignes[j.id];
    if(!serie||serie.length<2) return;
    var vedetteCi=!vedette||vedette===j.id;
    var dd=serie.map(function(v,i){
      return (i===0?'M':'L')+(mg+i*pasX).toFixed(1)+','+ech(v).toFixed(1); }).join(' ');
    lignes+='<path d="'+dd+'" fill="none" stroke="'+j.couleur+'" '
      +'stroke-width="'+(vedetteCi?2.6:1.3)+'" stroke-linecap="round" '
      +'stroke-linejoin="round" opacity="'+(vedetteCi?1:.28)+'"/>';
    if(vedetteCi){
      var dernier=serie[serie.length-1];
      points+='<circle cx="'+(mg+(serie.length-1)*pasX).toFixed(1)+'" '
        +'cy="'+ech(dernier).toFixed(1)+'" r="3.4" fill="'+j.couleur+'"/>';
    }
  });
  var reperes='';
  for(var i=0;i<=n;i++){
    reperes+='<line x1="'+(mg+i*pasX).toFixed(1)+'" y1="'+mg+'" '
      +'x2="'+(mg+i*pasX).toFixed(1)+'" y2="'+(H-mg)+'" class="gr-rep"/>';
  }
  var etiquettes='';
  ev.journees.forEach(function(num,i){
    etiquettes+='<text x="'+(mg+(i+1)*pasX).toFixed(1)+'" y="'+(H-1)+'" '
      +'class="gr-lab" text-anchor="middle">J'+num+'</text>';
  });
  return '<svg class="st-graphe" viewBox="0 0 '+L+' '+H+'">'
    +reperes+lignes+points+etiquettes+'</svg>';
}


/* vueDuels : voir extras.js (rivalités) */

/* ============================================================
   ONGLET : RÉGLAGES
   ============================================================ */
/* les surnoms d'un joueur : ceux qu'on a saisis, sinon ceux que l'app connaît */
var surnomEdit=null;
function surnomsDe(j){ return Array.isArray(j.surnoms)?j.surnoms:surnomsConnus(j.nom); }
function vueReglages(){
  var joueurs=D.joueurs.map(function(j){
    var joue=partiesJouees(D).some(function(p){ return p.joueurs.indexOf(j.id)>=0; });
    var sn=surnomsDe(j);
    if(surnomEdit===j.id)
      return '<div class="jl edit" style="--c:'+j.couleur+'">'+av(j,32)
        +'<div class="jl-c"><span class="n">'+esc(j.nom)+'</span>'
        +'<input class="sn-in" id="snin" value="'+esc(sn.join(', '))+'" placeholder="momo, jorge, le j…">'
        +'<span class="sn-a">Sépare les surnoms par des virgules. La dictée les reconnaîtra.</span>'
        +'<div class="duo" style="margin-top:8px"><button class="btn sm" data-sn-non="1">Annuler</button>'
        +'<button class="btn p sm" data-sn-ok="'+j.id+'">Enregistrer</button></div></div></div>';
    return '<div class="jl" style="--c:'+j.couleur+'">'+av(j,32)
      +'<div class="jl-c"><span class="n">'+esc(j.nom)+'</span>'
      +'<button class="sn" data-sn="'+j.id+'">\u{1F399}️ '
      +(sn.length?sn.slice(0,4).map(esc).join(' · ')+(sn.length>4?' …':''):'ajouter des surnoms')+'</button></div>'
      +(joue?'<span class="aide">a joué</span>'
            :'<button class="btn xs danger" data-supj2="'+j.id+'">Retirer</button>')+'</div>';
  }).join('');
  var nbChamps=lireListe().ids.length||1;
  return cpReglagesHTML()+reglagesSyncHTML()+bandeHTML()+reglagesBackupHTML()+reglagesInstallHTML()
    +bloc('<div class="switch"><span>\u26A1 Animations rapides<br><span style="font-size:12.5px;color:var(--dim2)">roue et machines à sous 2 à 3 fois plus courtes</span></span>'
      +'<button class="tog '+(rapide()?'on':'')+'" data-rapide="1"><i></i></button></div>')
    +reglagesMenu3DHTML()+reglagesNeuf3DHTML()
    +bloc('<h2 style="margin-bottom:6px">Mes championnats</h2>'
      +'<p class="aide" style="margin-bottom:12px">Ouvert : <b style="color:var(--txt)">'
      +esc(D.nom)+'</b> · '+nbChamps+' championnat'+(nbChamps>1?'s':'')+' en tout.</p>'
      +'<button class="btn p" data-champs="1" style="width:100%">Changer, créer, renommer</button>')
    +bloc('<h2 style="margin-bottom:14px">Les joueurs</h2>'
    +(D.joueurs.length?joueurs:'<p class="aide">Personne pour l’instant.</p>')
    +'<div class="ajout"><input id="nj" placeholder="Prénom" maxlength="14">'
    +'<button class="btn p" data-ajouter="1">Ajouter</button></div>'
    +'<p class="aide" style="margin-top:10px">Un joueur qui a déjà disputé une partie ne peut '
    +'plus être retiré, pour ne pas trouer le classement.</p>')

  +bloc('<h2 style="margin-bottom:14px">Les règles du championnat</h2>'
    +champ('nomChamp','Nom du championnat','text',esc(D.nom))
    +'<div class="duo">'+champ('bVic','Victoire','number',D.bareme.victoire)
      +champ('bFin','Finaliste','number',D.bareme.finale)+'</div>'
    +'<div class="duo">'+champ('lim','Élimination à','number',D.limite)
      +champ('jp','Journées prévues','number',D.journeesPrevues)+'</div>'
    +champ('bon','Bonus du vainqueur de la partie 1 (0 pour l\u2019enlever)','number',D.bonus)
    +'<button class="btn p" data-reglages="1" style="width:100%">Enregistrer</button>')

  +bloc('<h2 style="margin-bottom:14px">Ambiance</h2>'
    +'<div class="switch"><span>Sons et vibrations<br>'
    +'<span style="font-size:12.5px;color:var(--dim2)">tirages, manches, éliminations, victoire</span></span>'
    +'<button class="tog '+(sonOk?'on':'')+'" data-son="1" aria-pressed="'+(sonOk?'true':'false')+'">'
    +'<i></i></button></div>'
    +'<div class="switch" style="margin-top:14px"><span>Décor arcade animé<br>'
    +'<span style="font-size:12.5px;color:var(--dim2)">étoiles, sol qui défile, symboles qui flottent</span></span>'
    +'<button class="tog '+(decorSobre()?'':'on')+'" data-decor="1" aria-pressed="'
    +(decorSobre()?'false':'true')+'"><i></i></button></div>'
    +'<div class="switch" style="margin-top:14px"><span>Trash talk après chaque manche<br>'
    +'<span style="font-size:12.5px;color:var(--dim2)">une pique au hasard sur un joueur</span></span>'
    +'<button class="tog '+(trashActif()?'on':'')+'" data-trash="1" aria-pressed="'
    +(trashActif()?'true':'false')+'"><i></i></button></div>'
    +reglagesVoixHTML()+reglagesAccueilHTML()+reglagesDecorHTML()+reglagesThemeHTML())
  +bloc('<h2 style="margin-bottom:6px">Sauvegarde</h2>'
    +alerteStockage()
    +'<div class="sv-etat'+(sauvegardeEnRetard()?' retard':'')+'">'
      +'<span>'+(sauvegardeEnRetard()?'⚠️':'✅')+'</span>'
      +'<div><b>Dernière sauvegarde : '+depuisQuand(derniereSauvegarde())+'</b>'
      +'<p>'+lireSecours().length+' copie'+(lireSecours().length>1?'s':'')
      +' automatique'+(lireSecours().length>1?'s':'')+' sur ce téléphone</p></div></div>'
    +incidentHTML()
    +'<div class="duo"><button class="btn p" data-export="1">\u{1F4BE} Sauvegarder</button>'
    +'<button class="btn" data-import="1">↩️ Restaurer</button></div>'
    +'<button class="btn" data-partager-champ="1" style="width:100%;margin-top:10px">'
    +'Partager le championnat</button>'
    +'<button class="btn rouge" data-reset="1" style="width:100%;margin-top:14px">'
    +'Supprimer le championnat</button>');
}
/* la trace du dernier incident, pour pouvoir le décrire si l'app a coincé */
function incidentHTML(){
  var e=null;
  try{ e=JSON.parse(localStorage.getItem('coq:derniere-erreur')||'null'); }catch(x){}
  if(!e) return '';
  return '<div class="sv-inc"><b>Dernier incident</b> · '+depuisQuand(e.t)
    +'<code>'+esc(e.m)+(e.l?' (ligne '+e.l+')':'')+'</code>'
    +'<button class="btn lien" data-inc-ok="1">Effacer</button></div>';
}
function alerteStockage(){
  if(nuageActif())
    return '<div class="sv-nuage"><span>☁️</span><div><b>'
      +(nuage.ecrivain?'Sauvegarde en ligne active':'Lecture seule')+'</b>'
      +'<p>'+(nuage.ecrivain
        ?'Chaque changement part en ligne tout seul. Tu retrouves tout sur n’importe '
         +'quel appareil connecté à ton compte.'
        :'Tu suis ce championnat en direct. Seule l’organisatrice peut le modifier.')
      +(nuage.derniere?' Dernier envoi '+depuisQuand(nuage.derniere)+'.':'')+'</p></div></div>';
  if(!stockageFiable())
    return '<div class="sv-alerte"><b>⚠️ Ce navigateur ne garde rien</b>'
      +'<p>Le stockage est bloqué (navigation privée ?). Tout sera perdu à la fermeture. '
      +'Ouvre l’app dans Safari, hors navigation privée.</p></div>';
  if(dansUnApercu())
    return '<div class="sv-alerte"><b>⚠️ Tu es dans un aperçu</b>'
      +'<p>Ici, les sauvegardes peuvent disparaître et les téléchargements sont bloqués. '
      +'Ouvre le fichier dans Safari, puis Partager → <b>Sur l’écran d’accueil</b>.</p></div>';
  return '';
}
function champ(id,lab,type,val){
  return '<div class="champ"><label for="'+id+'">'+lab+'</label>'
    +'<input id="'+id+'" type="'+type+'"'+(type==='number'?' inputmode="numeric" min="0" max="999"':'')
    +' value="'+val+'"></div>';
}

/* ============================================================
   SUPPRESSION
   Deux portées : effacer la saison en gardant le groupe, ou tout remettre à zéro.
   Chaque action demande une confirmation dans la feuille, jamais au premier geste.
   ============================================================ */
var suppr=null;
function ouvrirSuppression(){ suppr={confirme:null}; dessinerSuppression(); }
function dessinerSuppression(){
  var nj=D.journees.length, np=partiesJouees(D).length, nji=D.joueurs.length;
  var live=partieLive();
  var options=[
    {cle:'saison',titre:'Effacer la saison',
     quoi:'Les journées, les parties et la phase finale disparaissent. '
         +'Les joueurs, le barème et les réglages restent en place.',
     pour:'Pour repartir à zéro avec le même groupe.',
     bouton:'Effacer la saison'},
    {cle:'tout',titre:'Tout supprimer',
     quoi:'Le championnat entier est effacé : joueurs, journées, scores, réglages. '
         +'L’application revient à son premier démarrage.',
     pour:'Pour recommencer complètement.',
     bouton:'Tout supprimer'}
  ];
  var cartes=options.map(function(o){
    if(suppr.confirme===o.cle){
      return '<div class="sup danger"><div class="supt">'+esc(o.titre)+'</div>'
        +'<p class="supq">C’est définitif et rien ne pourra être récupéré.</p>'
        +'<div class="duo" style="margin-top:12px">'
        +'<button class="btn" data-sup-annule="1">Annuler</button>'
        +'<button class="btn rouge" data-sup-ok="'+o.cle+'">Confirmer</button></div></div>';
    }
    return '<div class="sup"><div class="supt">'+esc(o.titre)+'</div>'
      +'<p class="supq">'+esc(o.quoi)+'</p>'
      +'<p class="supp">'+esc(o.pour)+'</p>'
      +'<button class="btn rouge" data-sup="'+o.cle+'" style="width:100%;margin-top:12px">'
      +esc(o.bouton)+'</button></div>';
  }).join('');
  $('#modale').innerHTML='<div class="ov" id="ov"><div class="feuille">'
    +'<div class="poignee"></div>'
    +'<h2>Supprimer le championnat</h2>'
    +'<p class="aide" style="margin-bottom:16px">Tu es sur le point d’effacer '
    +'<b style="color:var(--txt)">'+nj+' journée'+(nj>1?'s':'')+'</b>, '
    +'<b style="color:var(--txt)">'+np+' partie'+(np>1?'s':'')+'</b> et '
    +'<b style="color:var(--txt)">'+nji+' joueur'+(nji>1?'s':'')+'</b>.</p>'
    +(live&&!live.p.fait?'<div class="bonus-av" style="margin-bottom:14px;'
      +'color:var(--rouge);background:rgba(255,59,142,.1);border-color:rgba(255,59,142,.45)">'
      +'⚠️ Une partie est en cours, elle sera perdue</div>':'')
    +'<button class="btn" data-sup-export="1" style="width:100%;margin-bottom:16px">'
    +'↓ Exporter la sauvegarde d’abord</button>'
    +cartes
    +'<div class="pied"><button class="btn p" data-fermer="1" style="flex:1">'
    +'Ne rien supprimer</button></div></div></div>';
  var ov=$('#ov');
  ov.addEventListener('click',function(e){ if(e.target.id==='ov') fermerModale(); });
  $('[data-fermer]').onclick=fermerModale;
  $('[data-sup-export]').onclick=exporter;
  $$('[data-sup]').forEach(function(b){
    b.onclick=function(){ suppr.confirme=b.getAttribute('data-sup'); retour('clic'); dessinerSuppression(); };
  });
  var ba=$('[data-sup-annule]');
  if(ba) ba.onclick=function(){ suppr.confirme=null; dessinerSuppression(); };
  var bo=$('[data-sup-ok]');
  if(bo) bo.onclick=function(){
    var quoi=bo.getAttribute('data-sup-ok');
    if(quoi==='saison') effacerSaison(); else effacerTout();
  };
}
function effacerSaison(){
  instantane(true);
  D.journees=[]; D.enCours=null; D.playoffs=null;
  D.folklore={partie:null,historique:[],regles:[]}; roue=null; folkBrouillon=null;
  tirage=null; brouillon=null; plie={};
  sauver(); fermerModale(); vue='menu'; render();
  toast('Saison effacée · le groupe est conservé','ok');
}
/* « Tout supprimer » efface le championnat ouvert ; s'il en reste d'autres,
   on bascule sur le plus récent, sinon on repart d'un championnat vierge. */
function effacerTout(){
  supprimerChamp(D.id);
}
/* ============================================================
   SAUVEGARDE
   Sur iPhone, un téléchargement déclenché par script échoue souvent
   en silence (Safari l'ignore, un aperçu intégré l'interdit). On passe
   donc par des chemins qui marchent partout :
     1. la feuille de partage iOS (« Enregistrer dans Fichiers », WhatsApp…)
     2. un vrai lien de téléchargement, touché par le doigt
     3. un code texte à coller dans Notes ou dans une conversation
   Et l'app garde d'elle-même ses dernières versions, pour rattraper
   une fausse manœuvre.
   ============================================================ */
var CLE_SECOURS='coq:secours';
var CLE_DERNIERE='coq:derniere-sauvegarde';
var SECOURS_MAX=8;
var sauvEtat=null;

function nomFichier(){
  return 'championnat-coq-'+new Date().toISOString().slice(0,10)+'.json';
}
function codeSauvegarde(){ return 'COQ1.'+versTexte(D); }
function valideChamp(d){ return !!(d&&d.joueurs&&d.journees); }

/* Accepte un code COQ1, le contenu brut d'un fichier, ou un lien partagé. */
function lireCode(txt){
  txt=String(txt||'').trim();
  if(!txt) return null;
  try{
    if(txt.charAt(0)==='{'){
      var d=JSON.parse(txt); return valideChamp(d)?migrer(d):null;
    }
    var m=txt.match(/COQ1\.([A-Za-z0-9\-_]+)/);
    if(m){ var d2=depuisTexte(m[1]); return valideChamp(d2)?migrer(d2):null; }
    var c=txt.match(/[#&]c=([A-Za-z0-9\-_]+)/);
    if(c){ var o=depuisTexte(c[1]); var d3=o&&deCompacter(o);
      return d3?migrer(d3):null; }
  }catch(e){}
  return null;
}

/* ---------- la date de la dernière sauvegarde ---------- */
function marquerSauvegarde(){
  try{ localStorage.setItem(CLE_DERNIERE,String(Date.now())); }catch(e){}
}
function derniereSauvegarde(){
  try{ var t=Number(localStorage.getItem(CLE_DERNIERE)); return t>0?t:null; }
  catch(e){ return null; }
}
function depuisQuand(t){
  if(!t) return 'jamais';
  var m=Math.round((Date.now()-t)/60000);
  if(m<2) return 'à l’instant';
  if(m<60) return 'il y a '+m+' min';
  var h=Math.round(m/60);
  if(h<24) return 'il y a '+h+' h';
  var j=Math.round(h/24);
  return 'il y a '+j+' jour'+(j>1?'s':'');
}
/* faut-il le rappeler ? dès qu'il y a quelque chose à perdre */
function sauvegardeEnRetard(){
  if(!partiesJouees(D).length) return false;
  if(nuageActif()&&nuage.ecrivain) return false;
  if(!dansClaude()&&bkpOn()&&bkpQuand()&&(Date.now()-bkpQuand())<3*86400000) return false;
  var t=derniereSauvegarde();
  return !t||(Date.now()-t)>3*86400000;
}

/* ---------- les copies automatiques ---------- */
function lireSecours(){
  try{ var l=JSON.parse(localStorage.getItem(CLE_SECOURS)||'[]');
    return Array.isArray(l)?l:[]; }
  catch(e){ return []; }
}
/* force : avant une action destructrice, on photographie quoi qu'il arrive */
function instantane(force){
  if(!D||!D.joueurs||!D.joueurs.length) return;
  var brut;
  try{ brut=JSON.stringify(D); }catch(e){ return; }
  var l=lireSecours();
  var der=l[0];
  if(der&&der.d===brut) return;
  if(!force&&der&&(Date.now()-der.t)<10*60000
     &&der.n===partiesJouees(D).length) return;
  l.unshift({t:Date.now(),n:partiesJouees(D).length,j:D.joueurs.length,
             nom:D.nom,d:brut});
  l=l.slice(0,SECOURS_MAX);
  /* si la place manque, on lâche les plus anciennes une à une */
  while(l.length){
    try{ localStorage.setItem(CLE_SECOURS,JSON.stringify(l)); return; }
    catch(e){ l.pop(); }
  }
}

/* ---------- la feuille « Sauvegarder » ---------- */
function exporter(){
  instantane(true);
  var json=JSON.stringify(D,null,2);
  var fichier=null, partageable=false;
  try{
    fichier=new File([json],nomFichier(),{type:'application/json'});
    partageable=!!(navigator.canShare&&navigator.share
      &&navigator.canShare({files:[fichier]}));
  }catch(e){}
  var url=null;
  try{ url=URL.createObjectURL(new Blob([json],{type:'application/json'})); }catch(e){}
  if(sauvEtat&&sauvEtat.url) try{ URL.revokeObjectURL(sauvEtat.url); }catch(e){}
  sauvEtat={fichier:fichier,partageable:partageable,url:url,json:json,
            code:null,copie:false,montrerCode:false,plateforme:false};
  dessinerSauvegarde();
  /* ouverte depuis claude.ai : les liens de téléchargement y sont inertes,
     la plateforme propose sa propre fenêtre d'enregistrement */
  if(dansClaude()) window.claude.use('downloads').then(function(dl){
    if(!dl||!sauvEtat) return;
    sauvEtat.plateforme=dl; dessinerSauvegarde();
  },function(){});
}
function dansClaude(){
  try{ return !!(window.claude&&window.claude.use); }catch(e){ return false; }
}

function dessinerSauvegarde(){
  var s=sauvEtat, np=partiesJouees(D).length;
  var ko=Math.max(1,Math.round(JSON.stringify(D).length/1024));
  var fichierBtn=s.plateforme
    ?'<button class="btn p" data-sv-plateforme="1" style="width:100%">'
      +'\u{1F4C1} Enregistrer le fichier</button>'
      +'<p class="sv-aide">Une fenêtre te demande de confirmer, puis le fichier part '
      +'dans tes téléchargements.</p>'
    :s.partageable
    ?'<button class="btn p" data-sv-partage="1" style="width:100%">'
      +'\u{1F4C1} Enregistrer le fichier…</button>'
      +'<p class="sv-aide">Choisis <b>Enregistrer dans Fichiers</b>, ou envoie-le-toi '
      +'sur WhatsApp ou par mail.</p>'
    :(s.url?'<a class="btn p" data-sv-lien="1" href="'+s.url+'" download="'+nomFichier()+'" '
      +'style="width:100%;display:flex;justify-content:center;text-decoration:none">'
      +'\u{1F4C1} Télécharger le fichier</a>'
      +'<p class="sv-aide">Il arrive dans le dossier Téléchargements.</p>':'');

  var codeZone=s.montrerCode
    ?'<textarea class="sv-code" id="svcode" readonly>'+esc(s.code)+'</textarea>'
      +'<p class="sv-aide">La copie automatique n’a pas marché : touche le texte, '
      +'<b>Tout sélectionner</b>, puis <b>Copier</b>.</p>'
    :'';

  $('#modale').innerHTML='<div class="ov" id="ov"><div class="feuille">'
    +'<div class="poignee"></div>'
    +'<h2>Sauvegarder</h2>'
    +'<p class="aide" style="margin-bottom:16px">'+D.joueurs.length+' joueurs · '
    +np+' partie'+(np>1?'s':'')+' · '+ko+' Ko. Dernière sauvegarde : <b style="color:var(--txt)">'
    +depuisQuand(derniereSauvegarde())+'</b>.</p>'

    +'<div class="sv-voie"><div class="sv-t"><span>1</span>Un fichier</div>'
    +fichierBtn+'</div>'

    +'<div class="sv-voie"><div class="sv-t"><span>2</span>Un code à coller</div>'
    +'<button class="btn" data-sv-code="1" style="width:100%">'
    +(s.copie?'✓ Code copié':'\u{1F4CB} Copier le code de sauvegarde')+'</button>'
    +'<p class="sv-aide">Colle-le dans Notes ou dans une conversation avec toi-même. '
    +'Ça marche même quand le fichier ne veut pas. Pour le récupérer : '
    +'Réglages → <b>Restaurer</b> → colle le code.</p>'
    +codeZone+'</div>'

    +'<div class="pied"><button class="btn ghost" data-fermer="1" style="flex:1">'
    +'Fermer</button></div></div></div>';

  var ov=$('#ov');
  ov.addEventListener('click',function(e){ if(e.target.id==='ov') fermerModale(); });
  $('[data-fermer]').onclick=fermerModale;

  var bp=$('[data-sv-partage]');
  if(bp) bp.onclick=function(){
    var p;
    try{ p=navigator.share({files:[s.fichier],title:D.nom}); }
    catch(e){ return basculerLien(); }
    if(p&&p.then) p.then(function(){
      marquerSauvegarde(); retour('badge'); toast('Sauvegarde enregistrée','ok');
      dessinerSauvegarde();
    },function(err){
      /* l'utilisateur a fermé la feuille : rien à signaler */
      if(err&&err.name==='AbortError') return;
      basculerLien();
    });
  };
  var bpf=$('[data-sv-plateforme]');
  if(bpf) bpf.onclick=function(){
    s.plateforme.save({filename:nomFichier(),data:s.json}).then(function(r){
      if(r&&r.status==='saved'){ marquerSauvegarde(); retour('badge'); toast('Fichier enregistré','ok'); }
      dessinerSauvegarde();
    },function(e){
      if(e&&e.code==='unavailable'){ s.plateforme=false; dessinerSauvegarde(); }
      else toast('Enregistrement annulé');
    });
  };
  var bl=$('[data-sv-lien]');
  if(bl) bl.addEventListener('click',function(){
    marquerSauvegarde();
    setTimeout(function(){ toast('Fichier téléchargé','ok'); },300);
  });
  $('[data-sv-code]').onclick=function(){
    if(!s.code) s.code=codeSauvegarde();
    copier(s.code,function(ok){
      s.copie=ok; s.montrerCode=!ok;
      if(ok){ marquerSauvegarde(); retour('choix'); toast('Code copié · colle-le en lieu sûr','ok'); }
      dessinerSauvegarde();
      if(!ok){ var z=document.getElementById('svcode');
        if(z){ z.focus(); z.select(); } }
    });
  };
}
/* la feuille de partage a refusé (aperçu intégré, iframe…) : lien direct */
function basculerLien(){
  sauvEtat.partageable=false;
  dessinerSauvegarde();
  toast('Partage indisponible ici · utilise le lien ou le code');
}

/* ---------- la feuille « Restaurer » ---------- */
var restEtat=null;
function ouvrirRestauration(){ restEtat={erreur:null}; dessinerRestauration(); }
function dessinerRestauration(){
  var l=lireSecours();
  var copies=l.length?l.map(function(c,i){
    var d=new Date(c.t);
    var quand=d.toLocaleDateString('fr-FR',{day:'numeric',month:'short'})
      +' à '+d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
    return '<div class="sv-copie"><div><b>'+quand+'</b>'
      +'<span>'+c.j+' joueurs · '+c.n+' partie'+(c.n>1?'s':'')+'</span></div>'
      +'<button class="btn" data-sv-rest="'+i+'">Restaurer</button></div>';
  }).join(''):'<p class="sv-aide">Aucune copie pour l’instant. Elles se créent '
    +'d’elles-mêmes au fil des parties.</p>';

  $('#modale').innerHTML='<div class="ov" id="ov"><div class="feuille">'
    +'<div class="poignee"></div>'
    +'<h2>Restaurer</h2>'
    +'<p class="aide" style="margin-bottom:16px">Le championnat actuel est mis de côté '
    +'dans les copies automatiques avant d’être remplacé : rien ne se perd.</p>'

    +'<div class="sv-voie"><div class="sv-t"><span>1</span>Coller un code</div>'
    +'<textarea class="sv-code" id="svcolle" placeholder="Colle ici le code COQ1… '
    +'ou un lien de partage"></textarea>'
    +(restEtat.erreur?'<p class="sv-err">'+restEtat.erreur+'</p>':'')
    +'<button class="btn p" data-sv-colle="1" style="width:100%;margin-top:8px">'
    +'Restaurer ce code</button></div>'

    +'<div class="sv-voie"><div class="sv-t"><span>2</span>Ouvrir un fichier</div>'
    +'<label class="btn" style="width:100%;display:flex;justify-content:center">'
    +'\u{1F4C1} Choisir le fichier .json'
    +'<input type="file" id="svfichier" accept="application/json,.json,text/plain" '
    +'style="display:none"></label></div>'

    +'<div class="sv-voie"><div class="sv-t"><span>3</span>Copies automatiques</div>'
    +'<p class="sv-aide" style="margin:0 0 10px">L’app garde ses '+SECOURS_MAX
    +' dernières versions sur ce téléphone.</p>'+copies+'</div>'

    +'<div class="pied"><button class="btn ghost" data-fermer="1" style="flex:1">'
    +'Fermer</button></div></div></div>';

  var ov=$('#ov');
  ov.addEventListener('click',function(e){ if(e.target.id==='ov') fermerModale(); });
  $('[data-fermer]').onclick=fermerModale;
  $('[data-sv-colle]').onclick=function(){
    var z=document.getElementById('svcolle');
    var d=lireCode(z&&z.value);
    if(!d){ restEtat.erreur='Ce code est illisible. Vérifie qu’il a été collé en entier.';
      retour('erreur'); dessinerRestauration(); return; }
    remplacerPar(d,'Championnat restauré');
  };
  var fi=document.getElementById('svfichier');
  if(fi) fi.onchange=function(){
    var f=fi.files&&fi.files[0]; if(!f) return;
    var r=new FileReader();
    r.onload=function(){
      var d=lireCode(r.result);
      if(!d){ restEtat.erreur='Ce fichier n’est pas une sauvegarde du championnat.';
        retour('erreur'); dessinerRestauration(); return; }
      remplacerPar(d,'Championnat importé');
    };
    r.readAsText(f);
  };
  $$('[data-sv-rest]').forEach(function(b){
    b.onclick=function(){
      var c=lireSecours()[Number(b.getAttribute('data-sv-rest'))];
      var d=null;
      try{ d=c&&JSON.parse(c.d); }catch(e){}
      if(!valideChamp(d)){ toast('Copie illisible'); return; }
      remplacerPar(migrer(d),'Version du '+new Date(c.t).toLocaleDateString('fr-FR')
        +' restaurée');
    };
  });
}
function remplacerPar(d,message){
  instantane(true);
  d.id=D.id;
  D=d; tirage=null; brouillon=null; roue=null; folkBrouillon=null; prepa=null;
  sauver(); fermerModale(); vue='menu'; render();
  retour('badge'); toast(message,'ok');
}

/* ---------- l'environnement : peut-on compter sur le stockage ? ---------- */
function stockageFiable(){
  try{
    var k='coq:sonde';
    localStorage.setItem(k,'1');
    var ok=localStorage.getItem(k)==='1';
    localStorage.removeItem(k);
    return ok;
  }catch(e){ return false; }
}
function dansUnApercu(){
  if(dansClaude()) return false;
  try{ return window.self!==window.top; }catch(e){ return true; }
}
function demanderPersistance(){
  try{
    if(navigator.storage&&navigator.storage.persist)
      navigator.storage.persist().catch(function(){});
  }catch(e){}
}


/* ============================================================
   SAUVEGARDE PARTAGÉE
   Tout le championnat tient dans un lien. Pas de serveur, pas de compte :
   les données voyagent dans le fragment d'URL, qui n'est jamais envoyé
   au serveur d'hébergement.
   ============================================================ */

/* Format compact : des tableaux plutôt que des objets, pour que le lien
   reste court. L'ordre des champs fait office de nommage. */
function compacter(d){
  var idx={};
  d.joueurs.forEach(function(j,i){ idx[j.id]=i; });
  var n=function(id){ return id===null||id===undefined?-1:(idx[id]===undefined?-1:idx[id]); };
  return {
    v:1,
    n:d.nom,
    r:[d.bareme.victoire,d.bareme.finale,d.limite,d.journeesPrevues,d.bonus],
    j:d.joueurs.map(function(x){ return [x.nom,x.couleur]; }),
    d:d.journees.map(function(jr){
      return [jr.num,jr.date,jr.note||'',
        (jr.tires||[]).map(n),
        jr.parties.map(function(p){
          if(!p.fait) return 0;
          return [p.num,p.joueurs.map(n),n(p.premier),n(p.second),
            p.joueurs.map(function(id){ return Number(p.scores[id]||0); }),
            (p.manches||[]).map(function(m){
              return [p.joueurs.map(function(id){
                return m.scores[id]===undefined?-1:Number(m.scores[id]); }),n(m.coq)];
            }),
            p.bonus?Object.keys(p.bonus).map(function(k){ return [n(k),p.bonus[k]]; }):0,
            p.debut||0,p.fin||0];
        })];
    }),
    f:(d.folklore&&d.folklore.historique)?d.folklore.historique.map(function(h){
      return [h.date,h.regles,h.gagnant,h.manches,
        h.classement?h.classement.map(function(c){ return [c.nom,c.total]; }):0,h.coqs||0,h.duree||0]; }):[]
  };
}
function deCompacter(c){
  if(!c||c.v!==1||!c.j) return null;
  var d=neuf();
  d.nom=c.n||d.nom;
  if(c.r){ d.bareme.victoire=c.r[0]; d.bareme.finale=c.r[1];
           d.limite=c.r[2]; d.journeesPrevues=c.r[3]; d.bonus=c.r[4]; }
  d.joueurs=c.j.map(function(x,i){
    return {id:'p'+i,nom:x[0],couleur:x[1]||COULEURS[i%COULEURS.length]}; });
  var id=function(k){ return (k>=0&&k<d.joueurs.length)?d.joueurs[k].id:null; };
  d.journees=(c.d||[]).map(function(x){
    return {id:uid(),num:x[0],date:x[1],note:x[2]||'',
      tires:(x[3]||[]).map(id).filter(Boolean),
      parties:(x[4]||[]).map(function(p,k){
        if(!p) return {id:uid(),num:k+1,joueurs:[],manches:[],elimines:[],scores:{},
          premier:null,second:null,fait:false,live:false};
        var js=p[1].map(id);
        var sc={}; js.forEach(function(q,i){ sc[q]=p[4][i]; });
        var bo=null;
        if(p[6]){ bo={}; p[6].forEach(function(z){ bo[id(z[0])]=z[1]; }); }
        return {id:uid(),num:p[0],joueurs:js,
          scores:sc,premier:id(p[2]),second:id(p[3]),fait:true,live:false,
          elimines:[],bonus:bo,debut:p[7]||0,fin:p[8]||0,
          manches:(p[5]||[]).map(function(m){
            var s2={};
            js.forEach(function(q,i){ if(m[0][i]>=0) s2[q]=m[0][i]; });
            return {scores:s2,coq:id(m[1])};
          })};
      })};
  });
  d.folklore={partie:null,regles:[],historique:(c.f||[]).map(function(h){
    var f={date:h[0],regles:h[1],gagnant:h[2],manches:h[3]};
    if(h[4]) f.classement=h[4].map(function(c){ return {nom:c[0],total:c[1]}; });
    if(h[5]) f.coqs=h[5]; if(h[6]) f.duree=h[6];
    return f; })};
  return d;
}

/* base64 utilisable dans une URL */
function versTexte(obj){
  var json=JSON.stringify(obj);
  var octets=new TextEncoder().encode(json);
  var bin='';
  for(var i=0;i<octets.length;i++) bin+=String.fromCharCode(octets[i]);
  return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function depuisTexte(txt){
  try{
    var b=txt.replace(/-/g,'+').replace(/_/g,'/');
    while(b.length%4) b+='=';
    var bin=atob(b);
    var octets=new Uint8Array(bin.length);
    for(var i=0;i<bin.length;i++) octets[i]=bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(octets));
  }catch(e){ return null; }
}
function lienPartage(){
  var base=location.href.split('#')[0];
  return base+'#c='+versTexte(compacter(D));
}

/* ---------- la feuille de partage ---------- */
var partageEtat=null;
function ouvrirPartage(){
  if(dansClaude()){
    $('#modale').innerHTML='<div class="ov" id="ov"><div class="feuille">'
      +'<div class="poignee"></div>'
      +'<h2>Partager le championnat</h2>'
      +'<p class="aide" style="margin-bottom:14px">Utilise le bouton <b style="color:var(--txt)">Partager</b> '
      +'de claude.ai, en haut de la page. Tes amis ouvrent le même lien et suivent '
      +'le championnat en direct, mis à jour à chaque manche.</p>'
      +'<div class="gd-regles" style="margin:0 0 6px">'
      +'<div>\u{1F440} <span><b>Lecteur</b> : regarde le classement, les stats, la partie en cours.</span></div>'
      +'<div>✍️ <span><b>Contributeur</b> : peut aussi noter les manches, '
      +'pratique pour celui qui tient le téléphone.</span></div></div>'
      +'<button class="btn" data-pa-fichier="1" style="width:100%;margin-top:12px">Sauvegarder un fichier</button>'
      +'<div class="pied"><button class="btn ghost" data-fermer="1" style="flex:1">Fermer</button></div>'
      +'</div></div>';
    var ov=$('#ov');
    ov.addEventListener('click',function(e){ if(e.target.id==='ov') fermerModale(); });
    $('[data-fermer]').onclick=fermerModale;
    $('[data-pa-fichier]').onclick=exporter;
    return;
  }
  var lien=lienPartage();
  partageEtat={lien:lien,copie:false};
  dessinerPartage();
}
function dessinerPartage(){
  var lien=partageEtat.lien;
  var ko=Math.round(lien.length/1024*10)/10;
  var trop=lien.length>60000;
  $('#modale').innerHTML='<div class="ov" id="ov"><div class="feuille">'
    +'<div class="poignee"></div>'
    +'<h2>Partager le championnat</h2>'
    +'<p class="aide" style="margin-bottom:16px">Ce lien contient tout le championnat. '
    +'Qui l’ouvre voit le classement, les statistiques et les journées. '
    +'Rien ne passe par un serveur : tout est dans le lien.</p>'
    +(trop?'<div class="conf" style="margin-bottom:14px"><div class="conft">Lien très long</div>'
      +'<p class="confq">'+ko+' Ko. Certaines messageries le couperont. '
      +'Préfère le fichier de sauvegarde.</p></div>':'')
    +'<div class="pa-lien">'+esc(lien.slice(0,58))+'…</div>'
    +'<div class="pa-taille">'+ko+' Ko · '+D.joueurs.length+' joueurs · '
    +partiesJouees(D).length+' parties</div>'
    +'<button class="btn p" data-pa-copier="1" style="width:100%;margin-top:14px">'
    +(partageEtat.copie?'✓ Lien copié':'Copier le lien')+'</button>'
    +(navigator.share?'<button class="btn" data-pa-envoyer="1" style="width:100%;margin-top:10px">'
      +'Envoyer…</button>':'')
    +'<button class="btn" data-pa-fichier="1" style="width:100%;margin-top:10px">'
    +'Exporter un fichier</button>'
    +'<div class="pied"><button class="btn ghost" data-fermer="1" style="flex:1">Fermer</button></div>'
    +'</div></div>';
  var ov=$('#ov');
  ov.addEventListener('click',function(e){ if(e.target.id==='ov') fermerModale(); });
  $('[data-fermer]').onclick=fermerModale;
  $('[data-pa-copier]').onclick=function(){
    copier(lien,function(ok){
      partageEtat.copie=ok;
      retour(ok?'choix':'erreur');
      if(!ok) toast('Copie impossible — utilise le fichier');
      dessinerPartage();
    });
  };
  var env=$('[data-pa-envoyer]');
  if(env) env.onclick=function(){
    try{ navigator.share({title:D.nom,text:'Le classement du '+D.nom,url:lien}); }
    catch(e){ toast('Partage indisponible'); }
  };
  $('[data-pa-fichier]').onclick=exporter;
}
function copier(txt,apres){
  try{
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(txt).then(function(){ apres(true); },
        function(){ apres(secoursCopie(txt)); });
      return;
    }
  }catch(e){}
  apres(secoursCopie(txt));
}
function secoursCopie(txt){
  try{
    var z=document.createElement('textarea');
    z.value=txt; z.style.position='fixed'; z.style.opacity='0';
    document.body.appendChild(z); z.select();
    var ok=document.execCommand('copy');
    z.remove(); return ok;
  }catch(e){ return false; }
}

/* ---------- réception d'un lien partagé ---------- */
function lireLienEntrant(){
  var h=location.hash||'';
  var m=h.match(/[#&]c=([A-Za-z0-9\-_]+)/);
  if(!m) return null;
  var obj=depuisTexte(m[1]);
  if(!obj) return null;
  return deCompacter(obj);
}
function proposerImport(recu){
  var aDejaQqch=D.joueurs.length||D.journees.length;
  $('#modale').innerHTML='<div class="ov" id="ov"><div class="feuille">'
    +'<div class="poignee"></div>'
    +'<h2>Championnat reçu</h2>'
    +'<p class="aide" style="margin-bottom:16px">Quelqu’un t’a partagé '
    +'<b style="color:var(--txt)">'+esc(recu.nom)+'</b> : '
    +recu.joueurs.length+' joueurs, '+partiesJouees(recu).length+' parties, '
    +recu.journees.length+' journées.</p>'
    +(aDejaQqch?'<p class="aide" style="margin-bottom:14px">Il s’ajoutera à côté de '
      +'« '+esc(D.nom)+' », qui reste intact dans Mes championnats.</p>':'')
    +'<button class="btn p" data-im-ok="1" style="width:100%">Ajouter et ouvrir</button>'
    +'<button class="btn ghost" data-im-non="1" style="width:100%;margin-top:10px">'
    +'Garder le mien</button>'
    +'</div></div>';
  $('[data-im-ok]').onclick=function(){
    sauver();
    if(!estVide(D)) rangerChamp(D);
    recu=migrer(recu); recu.id=uid();
    D=recu; dernierEtat=null; oublierEtatUI(); sauver(); majIndex(); nuageEcouter();
    nettoyerLien(); fermerModale();
    vue='classement'; render(); retour('badge');
    toast('Championnat importé','ok');
  };
  $('[data-im-non]').onclick=function(){ nettoyerLien(); fermerModale(); render(); };
  var g=$('[data-im-garder]');
  if(g) g.onclick=exporter;
}
function nettoyerLien(){
  try{ history.replaceState(null,'',location.href.split('#')[0]); }catch(e){}
}

/* ============================================================
   PARTAGE — image du classement
   ============================================================ */
function partager(){
  var l=classement(D).filter(function(s){ return s.j>0; });
  if(!l.length){ toast('Rien à partager pour l’instant.'); return; }
  var L=1080, H=420+l.length*96;
  var c=document.createElement('canvas');
  c.width=L; c.height=H;
  var x=c.getContext('2d');
  var g=x.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#3A2680'); g.addColorStop(.45,'#1C1148'); g.addColorStop(1,'#07040F');
  x.fillStyle=g; x.fillRect(0,0,L,H);
  x.fillStyle='#3BF3FF'; x.font='800 30px -apple-system,system-ui,sans-serif';
  x.shadowColor='rgba(59,243,255,.9)'; x.shadowBlur=18;
  x.fillText('CLASSEMENT',64,96); x.shadowBlur=0;
  x.fillStyle='#F6F3FF'; x.font='400 62px Georgia,serif';
  x.shadowColor='rgba(255,59,209,.75)'; x.shadowBlur=26;
  x.fillText(D.nom.slice(0,24),64,172); x.shadowBlur=0;
  x.fillStyle='#9087C4'; x.font='400 26px -apple-system,system-ui,sans-serif';
  var nj=D.journees.filter(function(jr){
    return jr.parties.some(function(p){ return p.fait; }); }).length;
  x.fillText(nj+' journée'+(nj>1?'s':'')+' · '+partiesJouees(D).length+' parties',64,218);

  l.forEach(function(s,i){
    var y=300+i*96;
    x.fillStyle='rgba(155,92,255,.14)';
    arrondi(x,52,y-46,L-104,80,22); x.fill();
    x.strokeStyle=i===0?'rgba(255,210,63,.55)':'rgba(155,92,255,.3)';
    x.lineWidth=2; x.stroke();
    x.fillStyle=i===0?'#FFD23F':i===1?'#3BF3FF':i===2?'#FF3BD1':'#9087C4';
    x.font='400 40px Georgia,serif';
    x.fillText(String(i+1),84,y+10);
    x.fillStyle=s.couleur;
    x.shadowColor=s.couleur; x.shadowBlur=20;
    x.beginPath(); x.arc(168,y-4,26,0,6.3); x.fill(); x.shadowBlur=0;
    x.fillStyle='#fff'; x.font='700 24px -apple-system,system-ui,sans-serif';
    x.textAlign='center'; x.fillText(ini(s.nom),168,y+5); x.textAlign='left';
    x.fillStyle='#F6F3FF'; x.font='700 34px -apple-system,system-ui,sans-serif';
    x.fillText(s.nom.slice(0,14),212,y+2);
    x.fillStyle='#9087C4'; x.font='400 22px -apple-system,system-ui,sans-serif';
    x.fillText(s.v+'V · '+s.f+'F · '+s.def+'D · '+Math.round(s.moy)+' pts/partie',212,y+30);
    x.fillStyle='#FFD23F'; x.font='400 46px Georgia,serif';
    x.shadowColor='rgba(255,210,63,.8)'; x.shadowBlur=16;
    x.textAlign='right'; x.fillText(String(s.pts),L-84,y+12);
    x.shadowBlur=0; x.textAlign='left';
  });
  x.fillStyle='#9087C4'; x.font='400 22px -apple-system,system-ui,sans-serif';
  x.textAlign='center';
  x.fillText('\u{1F413} Championnat du Coq',L/2,H-44);

  try{
    c.toBlob(function(b){
      if(!b){ toast('Image impossible à produire.'); return; }
      var f=new File([b],'classement-coq.png',{type:'image/png'});
      if(navigator.share&&navigator.canShare&&navigator.canShare({files:[f]})){
        navigator.share({files:[f],title:D.nom}).catch(function(){});
      } else {
        var u=URL.createObjectURL(b), a=document.createElement('a');
        a.href=u; a.download='classement-coq.png';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function(){ URL.revokeObjectURL(u); },1500);
        toast('Image enregistrée.','ok');
      }
    },'image/png');
  }catch(e){ toast('Partage indisponible sur cet appareil.'); }
}
/* la fiche d'un joueur, en image à envoyer dans le groupe */
function partagerFiche(id){
  var f=ficheJoueur(D,id);
  if(!f){ toast('Rien à partager'); return; }
  var j=joueur(D,id), bg=badgesDe(D,id);
  var L=1080, H=1320;
  var c=document.createElement('canvas');
  c.width=L; c.height=H;
  var x=c.getContext('2d');
  var g=x.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#3A2680'); g.addColorStop(.45,'#1C1148'); g.addColorStop(1,'#07040F');
  x.fillStyle=g; x.fillRect(0,0,L,H);
  /* halo à sa couleur */
  var h2=x.createRadialGradient(L/2,240,0,L/2,240,480);
  h2.addColorStop(0,j.couleur+'55'); h2.addColorStop(1,'rgba(0,0,0,0)');
  x.fillStyle=h2; x.fillRect(0,0,L,620);

  x.textAlign='center';
  x.fillStyle=j.couleur;
  x.shadowColor=j.couleur; x.shadowBlur=42;
  x.beginPath(); x.arc(L/2,236,84,0,6.3); x.fill(); x.shadowBlur=0;
  x.fillStyle='#0B0720'; x.font='700 76px -apple-system,system-ui,sans-serif';
  x.fillText(ini(j.nom),L/2,264);

  x.fillStyle='#F6F3FF'; x.font='400 82px Georgia,serif';
  x.shadowColor=j.couleur; x.shadowBlur=30;
  x.fillText(j.nom.slice(0,16),L/2,400); x.shadowBlur=0;
  x.fillStyle='#B6C0DF'; x.font='400 32px -apple-system,system-ui,sans-serif';
  x.fillText(f.rang+(f.rang===1?'er':'e')+' du championnat · '+f.pts+' points',L/2,452);

  /* trois grands chiffres */
  var trio=[[f.v+'/'+f.j,'victoires'],
            [nombre(f.moy),'pts/partie'],
            [f.coqs?Math.round(f.tauxCoq*100)+'%':'—','coqs réussis']];
  trio.forEach(function(t,i){
    var cx=L/6+(i*L/3);
    x.fillStyle='rgba(255,255,255,.07)';
    arrondi(x,cx-146,520,292,180,30); x.fill();
    x.strokeStyle='rgba(155,92,255,.35)'; x.lineWidth=2; x.stroke();
    x.fillStyle=j.couleur; x.font='400 64px Georgia,serif';
    x.shadowColor=j.couleur; x.shadowBlur=20;
    x.fillText(t[0],cx,608); x.shadowBlur=0;
    x.fillStyle='#9087C4'; x.font='400 26px -apple-system,system-ui,sans-serif';
    x.fillText(t[1],cx,654);
  });

  /* le détail, en deux colonnes */
  var det=[['Meilleure partie',f.meilleur+' pts'],['Pire partie',f.pire+' pts'],
    ['Manches à zéro',String(f.parfaites)],['Place moyenne',nombre(f.rangMoyen)],
    ['Plus longue série',f.meilleureSerie+' victoires'],
    ['Journées gagnées',String(f.journeesGagnees)]];
  x.textAlign='left';
  det.forEach(function(d2,i){
    var col=i%2, lig=Math.floor(i/2);
    var px=90+col*(L/2-40), py=790+lig*88;
    x.fillStyle='#9087C4'; x.font='400 27px -apple-system,system-ui,sans-serif';
    x.fillText(d2[0],px,py);
    x.fillStyle='#F6F3FF'; x.font='600 38px -apple-system,system-ui,sans-serif';
    x.fillText(d2[1],px,py+44);
  });

  /* ses badges */
  x.textAlign='center';
  x.fillStyle='#FFD23F'; x.font='700 28px -apple-system,system-ui,sans-serif';
  x.fillText(bg.gagnes.length+' badge'+(bg.gagnes.length>1?'s':'')+' sur '+BADGES.length,L/2,1120);
  var emos=bg.gagnes.slice(0,9).map(function(b){ return b.emo; }).join('  ');
  if(emos){ x.font='52px -apple-system,system-ui,sans-serif';
            x.fillText(emos,L/2,1192); }

  x.fillStyle='#6B78A6'; x.font='400 26px -apple-system,system-ui,sans-serif';
  x.fillText('🐓 '+D.nom,L/2,H-52);

  envoyerImage(c,'fiche-'+j.nom.toLowerCase().replace(/[^a-z0-9]/g,'')+'.png',
    j.nom+' · '+D.nom);
}
/* envoi ou téléchargement, selon ce que l'appareil sait faire */
function envoyerImage(canvas,nomFichier,titre){
  try{
    canvas.toBlob(function(b){
      if(!b){ toast('Image impossible à produire'); return; }
      var fichier=new File([b],nomFichier,{type:'image/png'});
      if(navigator.share&&navigator.canShare&&navigator.canShare({files:[fichier]})){
        navigator.share({files:[fichier],title:titre}).catch(function(){});
      } else {
        var u=URL.createObjectURL(b), a=document.createElement('a');
        a.href=u; a.download=nomFichier;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function(){ URL.revokeObjectURL(u); },1500);
        toast('Image enregistrée','ok');
      }
      retour('choix');
    },'image/png');
  }catch(e){ toast('Partage indisponible sur cet appareil'); }
}

function arrondi(x,px,py,w,h,r){
  x.beginPath();
  x.moveTo(px+r,py); x.lineTo(px+w-r,py); x.quadraticCurveTo(px+w,py,px+w,py+r);
  x.lineTo(px+w,py+h-r); x.quadraticCurveTo(px+w,py+h,px+w-r,py+h);
  x.lineTo(px+r,py+h); x.quadraticCurveTo(px,py+h,px,py+h-r);
  x.lineTo(px,py+r); x.quadraticCurveTo(px,py,px+r,py); x.closePath();
}

/* ============================================================
   ONGLET : GUIDE
   ============================================================ */
var TROPHEES=[
  ['\u{1F451}','Coq d’or','Le plus de journées remportées.',
   'Une journée se gagne aux points marqués sur ses deux parties.'],
  ['\u{1F9F1}','Le Mur','La meilleure moyenne de points encaissés.',
   'À partir de trois parties jouées. C’est le titre des joueurs réguliers et économes.'],
  ['\u{1F98A}','Le Renard','Le meilleur taux de coqs réussis.',
   'À partir de cinq coqs tentés. Celui qui sait quand lancer le dernier tour.'],
  ['\u{1F4A5}','Le Kamikaze','Le plus de coqs ratés.',
   'Il coque d’abord et compte ensuite. Un titre qu’on ne réclame pas.'],
  ['\u{1F3AF}','Le Métronome','Le plus petit écart entre sa meilleure et sa pire partie.',
   'À partir de trois parties. Récompense la constance, pas les coups d’éclat.'],
  ['\u{1F422}','La Tortue','Le moins de coqs tentés par manche jouée.',
   'À partir de trois parties. Celui qui laisse les autres se jeter dans le vide.']
];
var COLLECTE=[
  ['Par manche','Ce que chacun a pris, et qui a coqué.',
   'C’est la seule chose que tu saisis. Tout le reste en découle.'],
  ['Par partie','Score final de chacun, ordre d’élimination, vainqueur et finaliste.',
   'Déduits automatiquement des manches et de la limite d’élimination.'],
  ['Par journée','Points marqués et points encaissés sur les deux parties, vainqueur de journée.',
   'Le vainqueur de journée reçoit la couronne dans l’onglet Journées.'],
  ['Par championnat','Points, victoires, finales, défaites, moyenne par partie, forme sur cinq parties.',
   'Plus les records, les séries, les confrontations directes et la projection de fin de saison.'],
  ['Sur les coqs','Tentés, réussis, ratés, et taux de réussite.',
   'Un coq est compté réussi quand celui qui l’a lancé termine la manche à zéro.']
];

/* les catégories, les pages et la recherche du guide sont dans guide.js */
/* ---------- petites briques ---------- */
function gEtape(n,titre,texte){
  return '<div class="gd-et"><span class="gd-n">'+n+'</span>'
    +'<div><b>'+titre+'</b><p>'+texte+'</p></div></div>';
}
function gExemple(titre,lignes){
  return '<div class="gd-ex"><div class="gd-exl">\u{1F4A1} '+titre+'</div>'
    +lignes.map(function(l){ return '<div class="gd-exr">'+l+'</div>'; }).join('')
    +'</div>';
}
function gChiffre(valeur,texte,teinte){
  return '<div class="gd-ch"'+(teinte?' style="--c:'+teinte+'"':'')+'>'
    +'<b>'+valeur+'</b><span>'+texte+'</span></div>';
}
function gNote(texte){ return '<p class="gd-note">'+texte+'</p>'; }

/* ============================================================
   LES RÈGLES DU JEU ET LES CARTES
   Le paquet : 52 cartes classiques, 4 jokers et 3 étoiles, soit 59.
   Chaque carte du guide affiche ses chances d'être dans les 4 cartes
   qu'on reçoit au départ.
   ============================================================ */
var PAQUET=59, MAIN=4;
function combi(n,k){ var r=1; for(var i=0;i<k;i++) r=r*(n-i)/(i+1); return r; }
/* chance d'avoir au moins un des « exemplaires » dans ses 4 cartes de départ */
function chanceDepart(exemplaires){ return 1-combi(PAQUET-exemplaires,MAIN)/combi(PAQUET,MAIN); }
function pctFr(x){ return (Math.round(x*1000)/10).toString().replace('.',',')+' %'; }

var CARTES_JEU=[
  {cle:'joker',nom:'Joker',dessin:'joker',ex:4,val:14,fam:'speciale',
   pouvoir:'Joué à ton tour : tu choisis la figure qu’il devient (valet, dame ou roi, rouge ou noir) et tu joues son pouvoir, même s’il y avait déjà une figure en dessous. Collé sur une figure : il devient automatiquement la même figure, avec le même pouvoir. Ensuite on peut coller cette figure par-dessus.'},
  {cle:'etoile',nom:'Étoile',dessin:'etoile',ex:3,val:15,fam:'speciale',
   pouvoir:'Deux pouvoirs. Jouée, ou partie de ta main par un échange (que tu la connaisses ou non) : tu empêches un joueur de jouer son prochain tour. Collée en la connaissant : elle interdit le collage, plus personne ne peut coller par-dessus. Collée à l’aveugle : elle fait sauter un tour. Elle se colle sur toutes les cartes, sauf sur une autre étoile.'},
  {cle:'roinoir',nom:'Roi noir',dessin:['R','♠'],ex:2,val:13,fam:'figure',noir:true,
   pouvoir:'Lourd à garder (seuls le joker et l’étoile valent plus). Posé, il fait piocher une carte de plus à l’adversaire de ton choix, sauf à celui qui a coqué.'},
  {cle:'roirouge',nom:'Roi rouge',dessin:['R','♥'],ex:2,val:0,fam:'figure',
   pouvoir:'Aucun pouvoir, mais il vaut zéro : la meilleure carte du jeu, à condition de se souvenir qu’on l’a.'},
  {cle:'damenoire',nom:'Dame noire',dessin:['D','♣'],ex:2,val:12,fam:'figure',noir:true,
   pouvoir:'Regarde une carte au choix : une des tiennes ou celle d’un adversaire (sauf celui qui a coqué).'},
  {cle:'damerouge',nom:'Dame rouge',dessin:['D','♦'],ex:2,val:12,fam:'figure',
   pouvoir:'Regarde une de tes propres cartes.'},
  {cle:'valetnoir',nom:'Valet noir',dessin:['V','♠'],ex:2,val:11,fam:'figure',noir:true,
   pouvoir:'Échange deux cartes entre deux joueurs, jamais avec celui qui a coqué. Si tu fais partie de l’échange, tu regardes la carte que tu reçois.'},
  {cle:'valetrouge',nom:'Valet rouge',dessin:['V','♥'],ex:2,val:11,fam:'figure',
   pouvoir:'Même échange, mais à l’aveugle : personne ne regarde.'},
  {cle:'as',nom:'As',dessin:['A','♣'],ex:4,val:1,fam:'base',noir:true,pouvoir:''}
];
for(var nb=2;nb<=10;nb++)
  CARTES_JEU.push({cle:'c'+nb,nom:String(nb),dessin:[String(nb),nb%2?'♦':'♠'],ex:4,val:nb,
    fam:'base',noir:nb%2===0,pouvoir:''});

function dessinCarte(c){
  if(c.dessin==='joker')
    return '<span class="gc-k joker"><b>JOKER</b><i>\u{1F0CF}</i></span>';
  if(c.dessin==='etoile')
    return '<span class="gc-k etoile"><i>★</i></span>';
  return '<span class="gc-k'+(c.noir?' noir':' rouge')+'"><b>'+c.dessin[0]+'</b><i>'+c.dessin[1]+'</i>'
    +'<b class="bas">'+c.dessin[0]+'</b></span>';
}
function ficheCarte(c){
  var p=chanceDepart(c.ex);
  return '<div class="gc'+(c.fam==='base'?' base':'')+'">'+dessinCarte(c)
    +'<div class="gc-t"><div class="gc-h"><b>'+esc(c.nom)+'</b><span class="gc-v">'+c.val+' pt'+(c.val>1?'s':'')+'</span></div>'
    +(c.pouvoir?'<p>'+esc(c.pouvoir)+'</p>':'')
    +'<div class="gc-p"><span class="gc-pb"><i style="width:'+Math.min(100,p*400)+'%"></i></span>'
    +'<span><b>'+pctFr(p)+'</b> de chances d’en avoir au départ · '+c.ex+' dans le paquet</span></div>'
    +'</div></div>';
}

function guideRegles(){
  var speciales=CARTES_JEU.filter(function(c){ return c.fam==='speciale'; });
  var figures=CARTES_JEU.filter(function(c){ return c.fam==='figure'; });
  var bases=CARTES_JEU.filter(function(c){ return c.fam==='base'; });
  var miniBases='<div class="gc-mini">'+bases.map(function(c){
    return '<div>'+dessinCarte(c)+'<b>'+c.val+'</b></div>'; }).join('')+'</div>';
  return '<div class="gr-titre"><span>\u{1F413}</span><b>Règles officielles du jeu du Coq</b></div>'

    +'<div class="gd-sst">Le but</div>'
    +gNote('Finir chaque manche avec le plus petit total de cartes. Le gagnant de la manche marque '
      +'<b>0</b>, les autres ajoutent leur total. À <b>100 points</b>, on est éliminé. Le dernier '
      +'joueur en jeu remporte la partie.')

    +'<div class="gd-sst">Une manche</div>'
    +'<div class="gd-ets">'
      +gEtape(1,'La distribution','Chacun reçoit 4 cartes face cachée et en regarde 2. Ensuite, '
        +'on ne les regarde plus : il faut s’en souvenir. La défausse commence vide.')
      +gEtape(2,'À ton tour','Tu pioches une carte. Soit tu la jettes sur la défausse, soit tu la '
        +'gardes en l’échangeant contre une de tes cartes, qui part à la défausse. Pioche finie : on remélange la défausse et on continue.')
      +gEtape(3,'Les pouvoirs','Une figure ou un joker posés sur la défausse déclenchent leur pouvoir, '
        +'même quand on les colle ou quand ils quittent ta main par un échange. L’étoile a deux pouvoirs : jouée ou échangée, elle fait sauter un tour ; collée, elle interdit le collage. Collée sans la connaître, elle fait sauter un tour.')
      +gEtape(4,'Le coq','À ton tour, avant de piocher, tu peux coquer en toquant sur la table si tu penses avoir le plus '
        +'petit total. Tu joues quand même ton tour, puis chacun joue une dernière fois. On laisse 5 secondes pour coller sur la dernière carte, et on compte.')
    +'</div>'
    +'<div class="gr-regle ok"><div class="grr-t">✊ Comment on coque</div>'
      +'<p>La seule façon de coquer : <b>toquer sur la table</b>. Crier « coq » ne compte pas.</p></div>'
    +'<div class="gr-regle"><div class="grr-t">\u{1F6E1}️ Celui qui coque est intouchable</div>'
      +'<p>Plus personne ne peut toucher à ses cartes : pas d’échange, pas de valet, aucun pouvoir sur lui. '
      +'<b>La seule chose qu’on peut lui faire, c’est coller une carte de sa main</b> si on la connaît.</p></div>'
    +gNote('S’il n’a pas le plus petit total au décompte, il <b>pioche une carte</b> et l’ajoute à son score.')

    +'<div class="gd-sst">Le collage</div>'
    +gNote('Quand une carte tombe sur la défausse, n’importe qui peut <b>coller</b> une carte de même '
      +'valeur, même si ce n’est pas son tour : une carte de moins dans la main. On peut aussi coller '
      +'une carte qu’on a repérée chez un adversaire, et lui donner une des siennes en échange. '
      +'Se tromper de carte coûte une carte de pénalité. Arriver trop tard ne coûte rien.')
    +'<div class="gr-regle"><div class="grr-t">\u{1F451} Figures et joker : vite !</div>'
      +'<p>On ne peut coller sur une <b>figure</b> (valet, dame, roi) ou avec un <b>joker</b> '
      +'que tant que le joueur suivant n’a pas pioché. Les cartes de base (as à 10) restent '
      +'collables n’importe quand.</p>'
      +'<p>Pas besoin d’attendre : on peut coller pendant que l’autre utilise son pouvoir. Un roi se colle sur un roi, rouge ou noir, et un joker devenu une figure compte comme elle.</p></div>'
    +gExemple('Exemple',['Le joueur 1 pose une dame',
      'Le joueur 2 n’a pas encore pioché : tout le monde peut coller une dame ou un joker',
      'Le joueur 2 a pioché : plus aucun collage possible sur cette dame'])
    +'<div class="gr-regle ok"><div class="grr-t">⚖️ En cas d’égalité</div>'
      +'<p>Le joueur suivant pioche et quelqu’un colle au même moment : le collage est '
      +'<b>validé</b>. Comme ça, pas de dispute.</p></div>'
    +'<div class="gr-regle"><div class="grr-t">★ Joker et étoile</div>'
      +'<p>Le joker se colle sur toutes les figures et devient alors <b>la même figure</b>. Joué à ton tour, il devient <b>la figure de ton choix</b>.</p><p>L’étoile se colle sur toutes les cartes, '
      +'même sur un joker dont la figure n’est pas encore choisie, mais jamais sur une autre étoile. Une étoile collée <b>interdit le collage</b> : '
      +'plus personne ne peut coller par-dessus.</p>'
      +'<p>Une étoile <b>échangée</b>, ou collée sans la connaître, change de rôle : '
      +'celui qui l’a posée choisit un joueur, qui ne joue pas son prochain tour.</p></div>'

    +'<div class="gd-sst">Strictement interdit</div>'
    +'<div class="gr-interdit">'
      +'<div>\u{1F6AB} <span><b>Soulever les cartes de ses adversaires</b>, qu’on ait coqué ou non.</span></div>'
      +'<div>\u{1F6AB} <span><b>Revoir une carte qu’on connaît déjà</b> : une fois qu’on l’a regardée et '
        +'reposée face cachée, on n’a plus le droit de la regarder. Sauf avec le pouvoir d’une dame.</span></div>'
    +'</div>'

    +'<div class="gd-sst">Les cartes spéciales</div>'
    +'<div class="gcs">'+speciales.map(ficheCarte).join('')+'</div>'
    +'<div class="gd-sst">Les figures</div>'
    +gNote('Peu importe la couleur exacte : seul compte rouge ou noir. Aucun pouvoir ne peut '
      +'viser celui qui a coqué.')
    +'<div class="gcs">'+figures.map(ficheCarte).join('')+'</div>'
    +'<div class="gd-sst">Les cartes de base</div>'
    +gNote('Elles valent leur chiffre, l’as vaut 1. Pas de pouvoir. Chacune existe en 4 exemplaires : '
      +'<b>'+pctFr(chanceDepart(4))+'</b> de chances d’avoir au départ au moins une carte d’une valeur donnée (par exemple un 7).')
    +miniBases
    +'<div class="gd-sst">Les chances au départ</div>'
    +'<div class="gd-chs trois">'
      +gChiffre(pctFr(chanceDepart(1)),'une carte précise (ex. le roi de cœur)','#3BF3FF')
      +gChiffre(pctFr(chanceDepart(12)),'au moins une figure','#FFD23F')
      +gChiffre(pctFr(chanceDepart(7)),'au moins un joker ou une étoile','#FF3BD1')
    +'</div>'
    +gNote('Calcul : chances d’avoir au moins un exemplaire de la carte parmi les 4 cartes reçues, '
      +'sur un paquet de 59.');
}

/* ---------- les sections ---------- */
function guideJouer(){
  return '<div class="gd-ets">'
    +gEtape(1,'Choisis qui joue','Menu → <b>Championnat</b>, puis touche les joueurs '
      +'autour de la table. La journée et le numéro de partie se calculent seuls.')
    +gEtape(2,'Lance les tirages','Les noms défilent et l’app désigne qui commence '
      +'et qui distribue.')
    +gEtape(3,'Note chaque manche','Saisis ce que chacun a pris <b>sur cette manche</b>. '
      +'Pas besoin de calculer : l’app additionne.')
    +gEtape(4,'Coche le coq','Touche le \u{1F413} à côté de celui qui a coqué. '
      +'C’est tout.')
    +'</div>'
    +gExemple('Exemple',[
      'Manche 1 : Wass prend <b>12</b> → l’app affiche <b>12</b>',
      'Manche 2 : Wass prend <b>12</b> → l’app affiche <b>24</b>',
      'Manche 3 : Wass prend <b>80</b> → <b>104</b>, il est éliminé'])
    +gNote('Quand il ne reste qu’un joueur, la partie se termine toute seule et les '
      +'points du championnat sont distribués. Une erreur ? Le bouton '
      +'<b>Annuler la dernière manche</b> reste disponible, même après la fin.')
    +'<div class="gd-sst">Les raccourcis</div>'
    +'<div class="gd-regles">'
      +'<div>\u{1F3A4} <span><b>Dicter les scores.</b> Touche le micro et dis par exemple '
        +'« Wass 12, la gige 5, Le J zéro, coq Jorge ». Les surnoms sont compris.</span></div>'
      +'<div>⏳ <span><b>Le compte à rebours.</b> Sous chaque joueur, l’app affiche ce qu’il lui '
        +'reste avant '+D.limite+' : à 60, il lui reste 40 avant d’être éliminé.</span></div>'
      +'<div>\u{1F4F8} <span><b>Les photos de soirée.</b> Ajoute des photos à la journée, '
        +'elles restent dans son histoire.</span></div>'
      +'<div>\u{1F4BE} <span><b>Rien à sauvegarder.</b> Chaque manche est enregistrée '
        +'toute seule, tu peux fermer l’app à tout moment.</span></div>'
    +'</div>';
}

function guideDes(){
  var roles=ROLES.map(function(r){
    return '<div class="gd-role"><span>'+r.emoji+'</span>'
      +'<div><b>'+r.titre+'</b><p>'+r.sous+'</p></div></div>';
  }).join('');
  return '<div class="gd-roles">'+roles+'</div>'
    +'<div class="gd-cols">'
      +'<div class="gd-col"><div class="gd-colt">Partie 1</div>'
        +'<div class="gd-colb">\u{1F3B0}\u{1F3B0}</div>'
        +'<p>Les deux rôles sont tirés.</p></div>'
      +'<div class="gd-col"><div class="gd-colt">Partie 2</div>'
        +'<div class="gd-colb">\u{1F3B0}</div>'
        +'<p>Le vainqueur de la partie 1 commence. L’app tire seulement qui distribue.</p></div>'
    +'</div>'
    +'<div class="gd-regles">'
      +'<div>\u{1F3B0} <span><b>Les noms défilent</b> puis ralentissent : celui qui '
        +'s’arrête dans le viseur est tiré. Le hasard est complet.</span></div>'
      +'<div>\u{1F465} <span><b>Tout le monde est dans chaque tirage</b>, et un même joueur peut '
        +'tomber sur plusieurs rôles.</span></div>'
      +'<div>\u{1F6AB} <span><b>Une seule exception, en championnat :</b> celui qui a distribué '
        +'à la partie 1 ne peut pas être tiré pour distribuer à la partie 2.</span></div>'
      +'<div>\u{1F3A1} <span><b>En folklore,</b> chaque partie est unique : aucune exclusion.</span></div>'
      +'<div>☝️ <span><b>Un seul candidat ?</b> Il est désigné d’office, sans tirage.</span></div>'
    +'</div>';
}

function guidePoints(){
  var v=D.bareme.victoire, f=D.bareme.finale;
  return '<div class="gd-chs">'
      +gChiffre(v,'pts au vainqueur','#FFD23F')
      +gChiffre(f,'pt'+(f>1?'s':'')+' au finaliste','#3BF3FF')
      +gChiffre(D.limite,'pts : éliminé','#FF3B8E')
      +(D.bonus?gChiffre('−'+D.bonus,'bonus partie 2','#2DF5C3'):'')
    +'</div>'
    +gNote('Le <b>finaliste</b>, c’est le dernier éliminé : celui qui perd la finale.')
    +(D.bonus?gExemple('Le bonus de journée',[
      'Ryme gagne la partie 1 → elle prend <b>'+v+' pts</b>',
      'À la partie 2, elle démarre à <b>−'+D.bonus+'</b> au lieu de 0',
      'Un seul bonus par journée. Il ne passe jamais à la journée suivante.']):'')
    +gNote('<b>Égalité au classement ?</b> On départage à la moyenne de points encaissés '
      +'(la plus basse devant), puis au nombre de victoires.')
    +gNote('<b>Phase finale :</b> dès que quatre joueurs sont classés, un tableau apparaît '
      +'en bas de l’onglet Journées. 1er contre 4e, 2e contre 3e, et les vainqueurs '
      +'se disputent le titre.');
}

function guideCoq(){
  return '<div class="gd-ets">'
      +gEtape(1,'Toque sur la table','À ton tour, <b>avant de piocher</b>, si tu penses avoir le plus petit total. Crier « coq » ne compte pas.')
      +gEtape(2,'Joue ton tour','Puis chacun des autres joue une dernière fois.')
      +gEtape(3,'On compte','Tu as le plus petit total : coq réussi, tu marques 0. Quelqu’un a moins que toi : coq raté, tu pioches une carte et tu l’ajoutes à ton score.')
    +'</div>'
    +'<div class="gr-regle"><div class="grr-t">\u{1F6E1}\uFE0F Celui qui a coqué est intouchable</div><p>Pas d’échange, pas de valet, aucun pouvoir sur lui. On peut seulement <b>coller une carte de sa main</b> si on la connaît.</p></div>'
    +'<div class="gd-sst">Dans l’app</div><div class="gd-cols">'
      +'<div class="gd-col ok"><div class="gd-colb">✅</div>'
        +'<div class="gd-colt">Coq réussi</div>'
        +'<p>Il a coqué et a pris <b>0</b> sur la manche.</p></div>'
      +'<div class="gd-col ko"><div class="gd-colb">❌</div>'
        +'<div class="gd-colt">Coq raté</div>'
        +'<p>Il a coqué mais a pris des points.</p></div>'
    +'</div>'
    +gNote('Tu ne fais que cocher qui a coqué. L’app regarde son score de la manche et '
      +'range le coq dans la bonne colonne : statistiques, trophées et badges se '
      +'mettent à jour tout seuls.')
    +gExemple('À la table',[
      'Momo coque. Au décompte, il a le plus petit total : il marque <b>0</b> → coq réussi',
      'Hamza coque mais Samy a moins que lui : Hamza pioche une carte et l’ajoute à son total → coq raté'])
    +gNote('Pour ne pas avoir à cocher : pendant le chrono, le bouton <b>\u{1F413} Coq !</b> (ou toc toc toc, si l’app écoute) lance le dernier tour et coche tout seul.');
}

function guideRoue(){
  var familles=[['tout','Toutes']].concat(Object.keys(TONS).map(function(k){
    return [k,TONS[k]]; }));
  var filtres='<div class="gd-filtres">'+familles.map(function(f){
    var n=f[0]==='tout'?REGLES.length
      :REGLES.filter(function(r){ return r.ton===f[0]; }).length;
    return '<button class="gd-fi'+(guideTon===f[0]?' on':'')+'" data-gton="'+f[0]+'">'
      +f[1]+' <i>'+n+'</i></button>';
  }).join('')+'</div>';

  var liste=REGLES.filter(function(r){
    return guideTon==='tout'||r.ton===guideTon; });
  var carteRegle=function(r){
    var fachees=(r.fache||[]).map(function(c){
      var x=regleDe(c); return x?x.nom:c; });
    return '<div class="gr-l" style="--c:'+r.c+'">'
      +'<div class="grl-h"><span class="grl-e">'+r.emo+'</span>'
      +'<span class="grl-n">'+esc(r.nom)+'</span>'
      +'<span class="grl-t">'+TONS[r.ton]+'</span></div>'
      +'<div class="grl-c">'+esc(r.court)+'</div>'
      +'<p class="grl-r">'+esc(r.regle)+'</p>'
      +(TIRS[r.cle]?'<p class="grl-a">\u{1F4F1} L’app s’en occupe : avant chaque manche, '
        +(TIRS[r.cle].cache?'chacun pioche une carte en secret : une seule cache '+TIRS[r.cle].titre.toLowerCase()+'.':TIRS[r.cle].carte===true?'la machine à sous tire '+TIRS[r.cle].qui+'.'
          :'les noms défilent et la machine désigne '+(r.cle==='duel'?'les deux duellistes':r.cle==='pacte'?'les deux alliés':TIRS[r.cle].qui)+'.')
        +(r.cle==='traitre'?' Il choisit sa cible seul devant le téléphone, et l’app compte ses 10 points.':'')
        +'</p>':'')
      +(fachees.length?'<p class="grl-f">\u{1F6AB} Jamais avec : '
        +esc(fachees.join(', '))+'</p>':'')
      +'</div>';
  };
  var cartesPartie=liste.filter(function(r){ return r.cat!=='manche'; }).map(carteRegle).join('');
  var cartesManche=liste.filter(function(r){ return r.cat==='manche'; }).map(carteRegle).join('');

  return '<div class="gd-ets">'
      +gEtape(1,'Tourne la roue','Elle donne les pouvoirs de partie, valables toute la partie '
        +'(2 par défaut, de 0 à 4 : réglable sous la roue). Un seul appui les lance tous.')
      +gEtape(2,'Tire les pouvoirs de manche','La machine à sous en choisit (1 par défaut, jusqu’à 3), une seule fois. '
        +'Chacun revient à chaque manche avec son propre tirage au sort. Un pouvoir ne plaît pas ? Son \u21BB relance seulement lui, sa croix \u2715 le retire.')
      +gEtape(3,'Choisis les joueurs','Les manches se notent comme au championnat, avec la même '
        +'élimination à '+D.limite+'.')
      +gEtape(4,'Tire les rôles','Comme au championnat : qui commence, qui distribue, qui '
        +'note. Tout le monde peut être tiré à chaque fois.')
      +gEtape(5,'C’est pour le plaisir','Rien ne compte au classement, aux trophées ni '
        +'aux statistiques du championnat.')
    +'</div>'
    +gNote('\u{1F3B2} <b>Le chaos total</b> change tout à chaque manche : la roue et la machine sont relancées avant de jouer. Il se force avec un bouton sous la roue.')
    +gNote('\u{1F3A1} <b>En pleine partie</b>, « Lancer la roue des pouvoirs » ajoute un pouvoir quand tu veux.')
    +gNote('\u{1F3B4} <b>Le hasard est équilibré</b> : un pouvoir qui vient de sortir attend que les autres soient passés.')
    +gNote('⚠️ Deux règles qui se contredisent ne tombent jamais ensemble. '
      +'Exemple : avec <b>3 cartes chacun</b>, impossible de tirer <b>5 cartes chacun</b>, '
      +'et inversement.')
    +gNote('\u{1F9EE} Certains pouvoirs se comptent tout seuls à la validation de la manche '
      +'(le traître, le joueur en feu, le duel, le mauvais œil, la vendetta, le roi du quartier, le pacte, le loup solitaire, le pigeon, le derby, le coq à quitte ou double) : saisis les scores '
      +'normalement, l’app ajoute ou enlève les points.')
    +filtres
    +(cartesPartie?'<div class="gd-sst">Pouvoirs de partie · sur la roue</div><div class="grs">'+cartesPartie+'</div>':'')
    +(cartesManche?'<div class="gd-sst">Pouvoirs de manche · machine à sous</div><div class="grs">'+cartesManche+'</div>':'');
}

function guideTrophees(){
  var trophees=TROPHEES.map(function(t){
    return '<div class="gd-tr"><span class="gd-tre">'+t[0]+'</span>'
      +'<div><b>'+t[1]+'</b><p>'+t[2]+'</p><small>'+t[3]+'</small></div></div>';
  }).join('');
  var rangs={bronze:'Bronze',argent:'Argent',or:'Or'};
  var badges=BADGES.map(function(b){
    return '<div class="gd-bd '+b.rang+'"><span>'+b.emo+'</span>'
      +'<div><b>'+esc(b.nom)+'</b><p>'+esc(b.quoi)+'</p></div>'
      +'<i>'+rangs[b.rang]+'</i></div>';
  }).join('');
  return '<div class="gd-sst" style="margin-top:0">Les trophées</div>'
    +gNote('Ils changent de main après chaque partie : le meilleur du moment les porte. '
      +'Tu les vois en bas du classement.')
    +'<div class="gd-trs">'+trophees+'</div>'
    +'<div class="gd-sst">L’XP et les niveaux</div>'
    +gNote('Chaque partie finie donne de l’XP, en championnat, en folklore, en partie libre et en tournoi. À la fin, un écran montre la note et le détail de chacun ; touche un joueur pour voir le sien.')
    +xpBaremeHTML()+'<div class="gd-sst">Les 100 niveaux</div>'+gNote('Un nouveau titre tous les 5 niveaux. Le niveau 10 demande environ 1 800 XP, le 50 environ 34 000, le 100 environ 131 000.')+xpTitresHTML()
    +'<div class="gd-sst">Les '+BADGES.length+' badges</div>'
    +gNote('Une fois décroché, un badge est gagné pour toujours. Pour voir qui les a '
      +'et ce qu’il reste à prendre, va dans l’onglet <b>Profils</b>.')
    +'<div class="gd-bds">'+badges+'</div>'
    +'<button class="btn" data-vue="profils" style="width:100%;margin-top:14px">'
    +'Voir les profils</button>';
}

function guideStats(){
  return '<div class="gd-trs">'+COLLECTE.map(function(c){
    return '<div class="gd-tr"><span class="gd-tre">•</span>'
      +'<div><b>'+c[0]+'</b><p>'+c[1]+'</p><small>'+c[2]+'</small></div></div>';
  }).join('')+'</div>'
  +gNote('L’onglet <b>Statistiques</b> montre l’ensemble du championnat. '
    +'L’onglet <b>Profils</b> montre la fiche de chaque joueur.');
}

function guideDirect(){
  return '<div class="gd-regles" style="margin-top:0">'
      +'<div>\u{1F4FA} <span><b>Mode table</b> : un bouton sur l’écran de partie. Les scores '
        +'s’affichent en très grand, le téléphone posé au milieu, et l’écran ne se met pas en veille. '
        +'Tourne-le en paysage pour encore plus de place. En 3D, chaque joueur a sa jauge : elle monte avec ses points, bout quand ça devient chaud, et explose quand il est éliminé. Le coq se perche sur le premier et le jour se lève au fil de la partie. Fais glisser pour tourner autour, touche un joueur pour ses stats, et le bouton 2D/3D change de vue.</span></div>'
      +'<div>\u{1F50D} <span><b>Les pouvoirs</b> : passe la souris sur un encadré, ou touche-le, il s’ouvre et dit l’essentiel. Un deuxième appui le referme.</span></div>'
      +'<div>\u{1F399}️ <span><b>Le commentateur</b> : après chaque manche, une phrase sur le '
        +'moment fort. Une élimination, un coq parfait, une grosse claque, un joueur en zone rouge…</span></div>'
      +'<div>\u{1F4C8} <span><b>Les chances de victoire</b> : l’app rejoue la fin de la partie '
        +'1 200 fois avec l’historique de chacun et en tire un pourcentage. Plus il y a de parties '
        +'jouées, plus c’est juste.</span></div>'
    +'</div>'
    +'<div class="gd-regles">'
      +'<div>\u{1F480} <span><b>Le compte à rebours</b> : sous chaque joueur, ce qu’il peut encore '
        +'prendre avant d’être éliminé. À 60, « mort dans 40 ». Sous 15, ça clignote.</span></div>'
      +'<div>\u{1F399}️ <span><b>Dicter la manche</b> : dans la feuille de manche, dis '
        +'« Wass 12, Ryme 0, coq Tom » (micro du clavier sur iPhone). Les scores et le coq se '
        +'remplissent, tu n’as plus qu’à valider.</span></div>'
      +'<div>\u{1F4F8} <span><b>Photos de soirée</b> : un bouton sur l’écran de partie et dans '
        +'chaque journée. Elles se gardent en ligne et reviennent dans le bilan de saison.</span></div>'
    +'</div>'
    +'<div class="gd-sst">Le chrono</div>'
    +gPuces([['\u23F1\uFE0F','Le chrono','Un appui et chacun a son temps (10 à 60 secondes). Il passe tout seul au joueur suivant, jusqu’au Stop. Sur PC, la barre Espace fait pareil.','temps minuteur secondes tour'],
      ['\u{1F6CE}\uFE0F','J’ai fini avant','Choisis un bruit, une sonnette ou un clap par exemple : l’app l’entend et passe au suivant sans attendre la fin.','bruit signal son clap sonnette ecoute micro'],
      ['\u{1F413}','Le coq au chrono','Un autre bruit, comme toc toc toc sur la table : l’app annonce le coq, donne un dernier tour aux autres et s’arrête.','bruit toc signal'],
      ['\u{1F534}','Le grand bouton','Sans micro : le téléphone au milieu de la table devient un énorme bouton, on tape n’importe où pour passer.','buzzer taper'],
      ['\u21B6','Revenir','Passé trop vite ? « Pas fini, revenir » reste affiché quelques secondes.','annuler erreur'],
      ['\u2696\uFE0F','Un litige','Le bouton Arbitre a la réponse aux disputes les plus courantes.','dispute']])
    +gExemple('Exemple',['Tom est à 87, Ryme à 10 : Ryme a plus de 90 % de chances',
      'Tom sort un 0 au tour suivant : le commentateur le signale, ses chances remontent']);
}
function guideTournoi(){
  return '<div class="gd-ets">'
      +gEtape(1,'Choisis les participants','Menu → <b>Tournoi</b>. Tu peux inviter des joueurs '
        +'de passage, ils ne rejoignent pas le championnat.')
      +gEtape(2,'Choisis le format','3, 4 ou 5 joueurs par table, un ou deux qualifiés par table, '
        +'et la limite d’élimination. L’app affiche le déroulé prévu.')
      +gEtape(3,'Les tables sont tirées au sort','Chaque table se joue comme une partie normale, '
        +'avec le mode table si tu veux.')
      +gEtape(4,'Les qualifiés repartent','Nouveau tirage, nouvelles tables, jusqu’à ce que les '
        +'qualifiés tiennent à une seule table : la finale.')
    +'</div>'
    +gExemple('Exemple à 10 joueurs',['Tour 1 : 3 tables (4, 3, 3), le vainqueur de chacune passe',
      'Finale : les 3 vainqueurs à la même table','Le podium : vainqueur, finaliste, troisième'])
    +gNote('Le tournoi ne compte ni au classement ni dans les statistiques du championnat. '
      +'Les titres gagnés apparaissent dans le palmarès du tournoi et sur le profil du joueur.');
}
function guideDonnees(){
  var enLigne=nuageActif();
  return '<div class="gd-regles" style="margin-top:0">'
      +'<div>\u{1F413} <span><b>Profils gardés en ligne</b> : les joueurs, leur XP, leurs niveaux et leurs badges sont rangés sur le serveur sous le code de la bande. '
        +'Effacer les parties ou changer de téléphone ne les touche pas. Le code et le lien sont dans <b>Réglages</b> et en bas de <b>Profils</b> : ouvre le lien sur un autre appareil, tout le monde revient.</span></div>'
      +'<div>\u{1F5C2}️ <span><b>Plusieurs championnats</b> : touche le nom du championnat '
        +'en haut de l’écran (ou « Mes championnats » dans le menu latéral). Chacun a ses joueurs, '
        +'son classement, ses statistiques et ses tournois.</span></div>'
      +'<div>☁️ <span><b>Sauvegarde en ligne</b> : quand l’app est ouverte depuis son lien '
        +'claude.ai, chaque changement part tout seul en ligne. Tu retrouves tout sur n’importe quel '
        +'appareil connecté à ton compte. La petite puce en haut à droite dit où en est la sauvegarde.'
        +(enLigne?' <b>Elle est active en ce moment.</b>':'')+'</span></div>'
      +'<div>\u{1F440} <span><b>En direct pour les amis</b> : partage le lien de l’app, ils suivent '
        +'le championnat en lecture seule, mis à jour à chaque manche.</span></div>'
      +'<div>\u{1F504} <span><b>Copies automatiques</b> : l’app garde ses 8 dernières versions sur le '
        +'téléphone. Réglages → Restaurer pour revenir en arrière.</span></div>'
      +'<div>\u{1F4BE} <span><b>Fichier ou code</b> : Réglages → Sauvegarder, pour une copie à garder '
        +'à part ou passer d’un téléphone à un autre hors ligne.</span></div>'
    +'</div>'
    +'<button class="btn" data-vue="reglages" style="width:100%;margin-top:14px">'
    +'Aller aux réglages</button>';
}

/* ============================================================
   LA ROUE DU FOLKLORE
   Un onglet à part : on tourne, on tombe sur une règle farfelue,
   et on joue une partie avec. Rien de tout ça ne touche au championnat.
   ============================================================ */
var REGLES=[
  {cle:'main5',   emo:'\u{1F590}️', nom:'Main généreuse', c:'#3BF3FF', ton:'cadeau',
   court:'5 cartes chacun', fache:['petitemain'],
   regle:'Tout le monde commence avec 5 cartes au lieu de 4.',
   effet:'Une carte de plus à retenir, et une de plus à faire tomber.'},

  {cle:'roi2',    emo:'\u{1F451}', nom:'Roi tyran', c:'#FF3BD1', ton:'chaos',
   court:'Roi noir = 2 cartes',
   regle:'Le roi noir fait piocher deux cartes au lieu d’une.',
   effet:'Le poser devient une vraie punition. Le garder aussi.'},

  {cle:'troisvues',emo:'\u{1F440}', nom:'Œil de lynx', c:'#2DF5C3', ton:'cadeau',
   court:'3 cartes vues', fache:['aveugle','aveugle1','petitemain','chouchou'],
   regle:'Au début, chacun regarde trois de ses cartes au lieu de deux.',
   effet:'Tout le monde en sait plus. Les collages pleuvent.'},

  {cle:'aveugle', emo:'\u{1F576}️', nom:'Dans le noir', c:'#9B5CFF', ton:'chaos',
   court:'Aucune carte vue', fache:['troisvues','aveugle1'],
   regle:'Personne ne regarde ses cartes au début de la partie.',
   effet:'On part à l’aveugle complet. Le hasard reprend ses droits.'},

  {cle:'coqtard', emo:'\u{1F512}', nom:'Coq bridé', c:'#FFD23F', ton:'interdit',
   court:'Coquer à partir du 4e tour', fache:['coqdouble'],
   regle:'On ne peut coquer qu’à partir du début du quatrième tour de table. Avant, personne ne coque.',
   effet:'Fini les coqs éclair. Les scores montent avant que ça se décide.'},

  {cle:'coqdouble',emo:'\u{1F4A5}', nom:'Coq à quitte ou double', c:'#FF3B8E', ton:'chaos',
   court:'Coq réussi −5, raté +10', fache:['coqtard'],
   regle:'Coq réussi : tu enlèves 5 points. Coq raté : tu prends 10 points de plus. Note juste le score de la manche (0 si réussi) : l’app compte toute seule.',
   effet:'Le coq devient un pari. Les prudents s’abstiennent.'},

  {cle:'inverse', emo:'\u{1F504}', nom:'Sens inverse', c:'#5BE37A', ton:'regle',
   court:'On joue à l’envers',
   regle:'Toute la partie se joue dans le sens inverse des aiguilles.',
   effet:'Tes repères sautent. Ton voisin de gauche devient ton voisin de droite.'},

  {cle:'damesko', emo:'\u{1F507}', nom:'Dames muettes', c:'#8AF0FF', ton:'interdit',
   court:'Dames sans pouvoir',
   regle:'Les dames ne donnent plus aucun pouvoir, ni rouge ni noire. Un joker qui devient une dame est muet lui aussi.',
   effet:'Plus moyen de vérifier ses cartes. Mémoire pure.'},

  {cle:'valse',   emo:'\u{1F483}', nom:'La valse', c:'#FF5BB0', ton:'chaos',
   court:'Une carte au voisin',
   regle:'À la manche 1 seulement : chacun regarde ses cartes, puis en passe une, face cachée, à son voisin de gauche.',
   effet:'Tout le monde perd un repère d’entrée de jeu.'},

  {cle:'roirouge',emo:'❤️', nom:'Roi béni', c:'#FF3BD1', ton:'cadeau',
   court:'Roi rouge = −5',
   regle:'Le roi rouge vaut −5 points au lieu de 0.',
   effet:'La meilleure carte du jeu devient encore meilleure.'},

  {cle:'silence', emo:'\u{1F92B}', nom:'Silence d’or', c:'#FFD23F', ton:'interdit',
   court:'Interdit de parler',
   regle:'Interdit de parler pendant la manche. Celui qui parle prend 5 points.',
   effet:'Le jeu se joue aux regards. Ça ne tient jamais bien longtemps.'},

  {cle:'colleplus',emo:'\u{1F3AF}', nom:'Collage sauvage', c:'#4D7CFF', ton:'cadeau',
   court:'Collage à ±1',
   regle:'On peut coller une carte à un point d’écart. Mais un collage raté coûte deux cartes.',
   effet:'Beaucoup plus d’occasions, beaucoup plus de casse.'},

  {cle:'petitemain',emo:'✌️', nom:'Petite main', c:'#2DF5C3', ton:'regle',
   court:'3 cartes chacun', fache:['main5'],
   regle:'Tout le monde commence avec trois cartes seulement.',
   effet:'Les parties filent. Les coqs tombent vite.'},

  {cle:'echange', emo:'\u{1F501}', nom:'Pioche imposée', c:'#9B5CFF', ton:'interdit',
   court:'Obligé de garder',
   regle:'Interdit de jeter la carte piochée : il faut l’échanger contre une des siennes. Quand on n’a plus de carte, on la jette directement.',
   effet:'Même une étoile à 15 points, tu la gardes. Bon courage.'}
  ,
  {cle:'traitre', cat:'manche', emo:'\u{1F575}\uFE0F', nom:'Le traître', c:'#FF3B8E', ton:'chaos',
   court:'Un traître par manche',
   regle:'Avant chaque manche, la machine désigne le traître. Seul devant le téléphone, il choisit une cible en secret. Si sa cible gagne la manche, le traître prend 10 points.',
   effet:'Personne ne sait qui protège qui. Les alliances deviennent louches.'},

  {cle:'russe', cat:'manche', emo:'\u{1F3B0}', nom:'Roulette russe', c:'#FF8A3B', ton:'chaos',
   court:'Une carte maudite par manche',
   regle:'Avant chaque manche, la machine tire la carte maudite, de l’as à l’étoile. Qui l’a en main à la fin de la manche prend 20 points.',
   effet:'Tout le monde la cherche, personne ne veut la garder.'},

  {cle:'temoin', cat:'manche', emo:'\u{1F4E2}', nom:'Le témoin', c:'#3BF3FF', ton:'cadeau',
   court:'Un témoin par manche',
   regle:'Avant chaque manche, la machine désigne le témoin : il annonce une valeur. Le premier à la poser sur la défausse enlève 5 points.',
   effet:'Une chasse au trésor par-dessus la partie.'},

  {cle:'aveugle1', cat:'manche', emo:'\u{1F3AF}', nom:'L’aveugle choisi', c:'#9B5CFF', ton:'regle',
   court:'Un aveugle par manche', fache:['aveugle','troisvues'],
   regle:'À chaque manche, un joueur tiré au sort ne regarde aucune de ses cartes. Tout le monde repasse au tirage à chaque manche, même celui qui vient d’y passer.',
   effet:'Un handicap payé d’avance. À lui de voir si l’affaire est bonne.'},


  /* --- pouvoirs de manche (tirés à la machine à sous) --- */
  {cle:'feu', cat:'manche', emo:'\u{1F525}', nom:'Le joueur en feu', c:'#FF5B2E', ton:'chaos',
   court:'Un joueur en feu',
   regle:'Avant chaque manche, la machine désigne le joueur en feu. S’il gagne la manche, il enlève 10 points. Sinon, il en prend 5. L’app compte toute seule.',
   effet:'Tout le monde veut l’éteindre.'},
  {cle:'duel', cat:'manche', emo:'⚔️', nom:'Le duel', c:'#4D7CFF', ton:'chaos',
   court:'Deux joueurs en duel',
   regle:'Avant chaque manche, la machine tire deux duellistes. Celui des deux qui finit la manche avec le plus de points en prend 5 de plus. Égalité : rien. L’app compte toute seule.',
   effet:'Une seule consigne : ne pas finir derrière l’autre.'},
  {cle:'harissa', cat:'manche', emo:'\u{1F336}️', nom:'La carte harissa', c:'#FF3B3B', ton:'chaos',
   court:'Une carte vaut double',
   regle:'Avant chaque manche, la machine tire une valeur, de l’as à l’étoile : pendant la manche, cette carte compte double dans la main de tout le monde.',
   effet:'Sur un 3, ça passe. Sur une dame, ça brûle.'},
  {cle:'ambianceur', cat:'manche', emo:'\u{1F3A4}', nom:'L’ambianceur', c:'#2DF5C3', ton:'regle',
   court:'Un commentateur imposé', fache:['silence'],
   regle:'Avant chaque manche, la machine désigne l’ambianceur : il commente la manche à voix haute, comme un match de foot. S’il se tait trop longtemps, il prend 3 points.',
   effet:'La table devient un plateau télé.'},
  {cle:'sultan', cat:'manche', emo:'\u{1F473}', nom:'Le sultan', c:'#FFD23F', ton:'interdit',
   court:'Une loi par manche',
   regle:'Avant chaque manche, la machine désigne le sultan : il impose une loi à la table pour la manche (parler avec un accent, interdit de toquer avec la main droite…). Chaque infraction coûte 3 points.',
   effet:'Une loi, une manche, aucun recours.'},
  {cle:'melange', cat:'manche', emo:'\u{1F500}', nom:'Le grand mélange', c:'#8AF0FF', ton:'chaos',
   court:'Un joueur mélange sa main', fache:['aveugle'],
   regle:'Avant chaque manche, la machine désigne un joueur : juste après avoir regardé ses cartes, il les mélange face cachée, sans les revoir.',
   effet:'Sa mémoire repart de zéro.'},
  {cle:'oeil', cat:'manche', emo:'\u{1F9FF}', nom:'Le mauvais œil', c:'#3B7BFF', ton:'chaos',
   court:'Une victime désignée',
   regle:'Avant chaque manche, la machine désigne le porteur du mauvais œil. Il choisit une victime devant tout le monde. Si la victime finit la manche avec le plus de points, elle en prend 5 de plus. L’app compte toute seule.',
   effet:'Le regard qui porte malheur.'},
  {cle:'baraka', cat:'manche', emo:'\u{1FAAC}', nom:'La baraka', c:'#5BE37A', ton:'cadeau',
   court:'Un joueur protégé',
   regle:'Avant chaque manche, la machine désigne le joueur béni : une fois dans la manche, il peut annuler un pouvoir lancé contre lui (valet, dame noire, roi noir ou étoile).',
   effet:'Protégé par la main de Fatma.'},
  /* --- nouveaux pouvoirs de partie (sur la roue) --- */
  {cle:'zorna', emo:'\u{1F3BA}', nom:'La zorna', c:'#FF5BB0', ton:'regle',
   court:'Collage = célébration', fache:['silence','tchatche','muet'],
   regle:'Chaque collage réussi doit être célébré à voix haute (un youyou, un « zorna ! »…). Collage oublié ou silencieux : 2 points.',
   effet:'Chaque collage devient un mariage.'},
  {cle:'chaos', emo:'\u{1F3B2}', nom:'Le chaos total', c:'#FF3BD1', ton:'chaos',
   court:'La roue est relancée chaque manche',
   regle:'Rien ne reste : à partir de la manche 2, la roue relance les pouvoirs de partie (toujours différents de la manche d’avant) avant chaque manche. Si la machine à pouvoirs est activée, elle retire aussi ses pouvoirs de manche.',
   effet:'Personne ne sait ce qui l’attend.'},
  {cle:'noces', emo:'\u{1F48D}', nom:'Les noces', c:'#FF5BB0', ton:'cadeau',
   court:'Dame sur valet',
   regle:'On peut coller une dame sur un valet de la même couleur : dame rouge sur valet rouge, dame noire sur valet noir. Même délai que pour les figures : avant que le joueur suivant pioche.',
   effet:'Le valet a trouvé sa reine.'},
  {cle:'vendetta', cat:'manche', emo:'\u{1FA78}', nom:'La vendetta', c:'#FF3B3B', ton:'chaos',
   court:'Un vengeur, une cible',
   regle:'Avant chaque manche, la machine désigne le vengeur. Il choisit sa cible devant tout le monde. S’il finit la manche avec moins de points qu’elle, elle en prend 5. Sinon, c’est lui. L’app compte toute seule.',
   effet:'La vengeance est un plat qui se mange en une manche.'},
  {cle:'fievre', emo:'\u{1F5A4}', nom:'Fièvre noire', c:'#B44DFF', ton:'chaos',
   court:'Tous les valets sont noirs',
   regle:'Tous les valets deviennent des valets noirs : les valets rouges prennent '
     +'le pouvoir du valet noir pour toute la partie. Un joker qui devient un valet est noir lui aussi.',
   effet:'Quatre valets noirs en circulation. Les échanges pleuvent.'}
  ,
  /* --- 12 décembre : nouveaux pouvoirs de partie (roue) --- */
  {cle:'unemain', emo:'\u{1F44B}', nom:'Les mains sous la table', c:'#FF8A3B', ton:'interdit',
   court:'Les deux mains sous la table',
   regle:'Toute la partie, chacun garde les deux mains sous la table. On les sort seulement pour jouer, coller ou coquer, puis on les range. Une main qui traîne sur la table coûte une carte de pénalité.',
   effet:'Pour coller, il faut dégainer.'},
  {cle:'collerisque', emo:'\u{1F4A5}', nom:'Collage risqué', c:'#FF3B3B', ton:'interdit',
   court:'Collage raté = 2 cartes', fache:['colleplus'],
   regle:'Un collage raté coûte deux cartes de pénalité au lieu d’une.',
   effet:'On réfléchit à deux fois avant de taper.'},
  {cle:'damesplus', emo:'\u{1F5E3}️', nom:'Dames bavardes', c:'#FF5BB0', ton:'cadeau',
   court:'La dame fait voir 2 cartes', fache:['damesko','figx2'],
   regle:'Une dame jouée fait regarder deux cartes au lieu d’une : la dame noire, deux cartes de n’importe qui ; la dame rouge, deux de ses propres cartes.',
   effet:'Les mémoires se remplissent deux fois plus vite.'},
  {cle:'valetsfous', emo:'\u{1F92A}', nom:'Valets fous', c:'#9B5CFF', ton:'chaos',
   court:'Échange forcé, à l’aveugle', fache:['fievre'],
   regle:'Le valet (rouge ou noir) échange obligatoirement une de tes cartes avec une carte d’un adversaire, sans regarder. On ne peut plus échanger deux cartes d’adversaires.',
   effet:'Chaque valet te fait perdre une carte que tu connaissais.'},
  {cle:'paires', emo:'\u{1F46F}', nom:'Paires bénies', c:'#2DF5C3', ton:'cadeau',
   court:'Une paire = 0 point',
   regle:'Au décompte, deux cartes de même valeur dans ta main valent 0 toutes les deux. Une seule paire compte par main.',
   effet:'Deux 9 qui ne coûtent plus rien : ça change tout.'},
  {cle:'sept', cat:'manche', emo:'7️⃣', nom:'Le 7 maudit', c:'#B44DFF', ton:'chaos',
   court:'Le 7 vaut 17',
   regle:'La machine maudit le 7 : pour cette manche, chaque 7 vaut 17 points au décompte au lieu de 7. La carte de pénalité d’un coq raté compte aussi : si c’est un 7, elle vaut 17.',
   effet:'Une carte banale devient une bombe.'},
  {cle:'figx2', emo:'⚡', nom:'Figures survoltées', c:'#FFD23F', ton:'chaos',
   court:'Pouvoirs des figures × 2', fache:['damesko','damesplus','roi2','roisgreve'],
   regle:'Tous les pouvoirs comptent double : la dame fait regarder deux cartes, le valet fait deux échanges, le roi noir fait piocher deux cartes de plus, l’étoile jouée bloque deux tours. Un joker devenu figure est survolté aussi.',
   effet:'Chaque figure devient une bombe à retardement.'},
  /* --- 12 décembre : nouveaux pouvoirs de manche (machine) --- */
  {cle:'quartier', cat:'manche', emo:'\u{1F3D8}️', nom:'Le roi du quartier', c:'#FFD23F', ton:'chaos',
   court:'Il gagne : les autres +5',
   regle:'Avant chaque manche, la machine désigne le roi du quartier. S’il gagne la manche, tous les autres prennent 5 points. Sinon, c’est lui qui en prend 5. L’app compte toute seule.',
   effet:'Toute la table se ligue contre lui.'},
  {cle:'pickpocket', cat:'manche', emo:'\u{1F9E4}', nom:'Le pickpocket', c:'#8AF0FF', ton:'chaos',
   court:'Il vole une carte',
   regle:'Avant chaque manche, la machine désigne le pickpocket. Une fois dans la manche, il prend une carte au hasard chez un voisin et lui donne une des siennes à la place.',
   effet:'Garde un œil sur tes cartes.'},
  {cle:'fantome', cat:'manche', emo:'\u{1F47B}', nom:'Le fantôme', c:'#C9D6FF', ton:'cadeau',
   court:'Intouchable par les figures',
   regle:'Avant chaque manche, la machine désigne le fantôme : ses cartes ne peuvent pas être visées par un pouvoir (valet, dame noire, roi noir, étoile). On peut quand même lui coller une carte.',
   effet:'Les pouvoirs le traversent.'},
  {cle:'chouchou', cat:'manche', emo:'\u{1F970}', nom:'Le chouchou', c:'#FF5BB0', ton:'cadeau',
   court:'Il regarde 3 cartes', fache:['aveugle','troisvues','petitemain'],
   regle:'Avant chaque manche, la machine désigne le chouchou : au départ, il regarde trois de ses cartes au lieu de deux.',
   effet:'Le préféré de la table.'},
  {cle:'puni', cat:'manche', emo:'\u{1F623}', nom:'Le puni', c:'#3B7BFF', ton:'interdit',
   court:'Il ne regarde qu’une carte', fache:['aveugle'],
   regle:'Avant chaque manche, la machine désigne le puni : au départ, il ne regarde qu’une seule de ses cartes.',
   effet:'Au coin, avec une seule carte en tête.'},
  {cle:'muet', cat:'manche', emo:'\u{1F910}', nom:'Le muet', c:'#8AF0FF', ton:'interdit',
   court:'Pas un mot de la manche', fache:['silence'],
   regle:'Avant chaque manche, la machine désigne le muet : il n’a pas le droit de parler de toute la manche. Il peut coquer, en toquant sans un mot. S’il parle, il pioche une carte de pénalité.',
   effet:'Il subit en silence.'},
  {cle:'gourmand', cat:'manche', emo:'\u{1F369}', nom:'Le gourmand', c:'#FF8A3B', ton:'interdit',
   court:'Il pioche 2, garde la pire', fache:['echange'],
   regle:'Avant chaque manche, la machine désigne le gourmand : à chaque tour, il pioche deux cartes. Il garde la plus haute en points et remet l’autre dans la pioche, n’importe où sauf au-dessus.',
   effet:'Les yeux plus gros que le ventre.'},
  {cle:'pacte', cat:'manche', emo:'\u{1F91D}', nom:'Le pacte', c:'#5BE37A', ton:'cadeau',
   court:'Deux joueurs alliés',
   regle:'Avant chaque manche, la machine tire deux alliés. Si l’un des deux gagne la manche, l’autre enlève 5 points aussi. L’app compte toute seule.',
   effet:'Ton allié gagne, tu gagnes.'},
  {cle:'chantage', cat:'manche', emo:'\u{1F5DD}️', nom:'Le chantage', c:'#FF3B8E', ton:'chaos',
   court:'Un maître chanteur secret',
   regle:'Avant chaque manche, chacun pioche une carte sur le téléphone : une seule cache le chantage. Une fois dans la manche, le maître chanteur oblige un joueur à lui montrer la carte qu’il désigne.',
   effet:'Personne ne sait qui va frapper.'},
  {cle:'toutourien', cat:'manche', emo:'\u{1F4B0}', nom:'Tout ou rien', c:'#FFD23F', ton:'chaos',
   court:'Manche peut-être doublée',
   regle:'Avant chaque manche, la machine tire « Normal » ou « Double ». Double : tous les points de la manche comptent deux fois. L’app compte toute seule.',
   effet:'Une manche à ne surtout pas perdre.'},
  {cle:'chanson', cat:'manche', emo:'\u{1F3B6}', nom:'La chanson', c:'#2DF5C3', ton:'regle',
   court:'Il chante pour coller', fache:['silence'],
   regle:'Avant chaque manche, la machine désigne le chanteur : chaque fois qu’il colle, il doit chanter au moins une phrase. Sinon, le collage est raté.',
   effet:'Le collage devient un concert.'},
  {cle:'loup', cat:'manche', emo:'\u{1F43A}', nom:'Le loup solitaire', c:'#8A9BB0', ton:'chaos',
   court:'Aucun accord, seul contre tous', fache:['pacte'],
   regle:'Avant chaque manche, la machine désigne le loup solitaire : il ne fait d’accord avec personne. Personne ne peut l’aider, s’allier avec lui ou lui faire une faveur, et lui non plus. S’il gagne la manche seul, il enlève 10 points. L’app compte toute seule.',
   effet:'Le loup chasse seul.'},
  {cle:'dj', cat:'manche', emo:'\u{1F3A7}', nom:'Le DJ', c:'#B44DFF', ton:'regle',
   court:'Il choisit la musique',
   regle:'Avant chaque manche, la machine désigne le DJ : il choisit la musique de la manche, mais il n’a pas le droit de coquer.',
   effet:'L’ambiance avant la victoire.'},
  /* --- 25 décembre : pouvoirs validés par Wass --- */
  {cle:'vieuxport', emo:'\u2693', nom:'Le Vieux-Port', c:'#3FB8E8', ton:'regle',
   court:'Un pêcheur fouille la défausse', fache:['echange'],
   regle:'Avant chaque manche, la machine désigne le pêcheur : une fois dans la manche, à son tour, au lieu de piocher, il peut fouiller la défausse et prendre la carte de son choix.',
   effet:'Rien ne se perd au port.'},
  {cle:'roisgreve', emo:'\u{1FAA7}', nom:'Rois en grève', c:'#8A9BB0', ton:'interdit',
   court:'Les rois n’ont plus de pouvoir', fache:['roi2','roirouge'],
   regle:'Les rois n’ont plus aucun pouvoir : ni le roi noir ni le joker devenu roi. Ils gardent leur valeur au décompte (roi noir 13, roi rouge 0).',
   effet:'Le roi noir ne fait plus peur à personne.'},
  {cle:'etoilefilante', emo:'\u{1F320}', nom:'L’étoile filante', c:'#F5B841', ton:'regle',
   court:'L’étoile vaut 0',
   regle:'Les étoiles valent 0 au décompte au lieu de 15. Leur pouvoir ne change pas.',
   effet:'La pire carte devient la meilleure.'},
  {cle:'mirage', emo:'\u{1F3DC}\uFE0F', nom:'Le mirage', c:'#E86AA0', ton:'regle',
   court:'Dame rouge : regarder chez un autre', fache:['damesko','damesplus'],
   regle:'La dame rouge permet de regarder une carte d’un adversaire au lieu d’une des tiennes (au choix).',
   effet:'Ce que tu crois voir n’est peut-être pas ce que tu as.'},
  {cle:'derby', emo:'\u{1F3DF}\uFE0F', nom:'Le derby', c:'#4D7CFF', ton:'chaos',
   court:'Les 2 premiers prennent double',
   regle:'Les deux premiers du classement (ceux qui ont le moins de points) prennent double s’ils ne gagnent pas la manche. Il ne tombe jamais au début de la partie, quand tout le monde est à zéro. L’app compte toute seule.',
   effet:'En haut du classement, le vertige.'},
  {cle:'tchatche', emo:'\u{1F5E3}\uFE0F', nom:'La tchatche', c:'#FF8A3B', ton:'interdit',
   court:'Chaque collage s’annonce', fache:['silence','zorna','muet'],
   regle:'Chaque collage doit être annoncé par une phrase (« je colle ton 8, cousin »). Collage sans phrase : +5 points, noté à la main.',
   effet:'Ça parle beaucoup autour de la table.'},
  {cle:'cousin', emo:'\u{1F9D4}', nom:'Le cousin du bled', c:'#2B9F7F', ton:'chaos',
   court:'Une 5e main au centre',
   regle:'On distribue une main de 4 cartes face cachée au centre : le cousin du bled. Tout le monde peut coller sur ses cartes ou échanger une de ses cartes contre une des siennes à son tour. Il ne marque jamais de points.',
   effet:'Le cousin ne joue pas, mais il est partout.'},
  {cle:'avocat', cat:'manche', emo:'\u2696\uFE0F', nom:'L’avocat', c:'#9C86E8', ton:'regle',
   court:'Il annule un collage',
   regle:'Avant chaque manche, la machine désigne l’avocat : une fois dans la manche, il peut annuler le collage d’un autre joueur (la carte revient à son propriétaire, sans pénalité).',
   effet:'Objection, votre honneur.'},
  {cle:'sequestre', cat:'manche', emo:'\u{1F512}', nom:'Le séquestré', c:'#8A9BB0', ton:'interdit',
   court:'Ni coller ni être collé',
   regle:'Avant chaque manche, la machine désigne le séquestré : il ne peut coller aucune carte, et personne ne peut coller les siennes.',
   effet:'Enfermé dans sa main.'},
  {cle:'mainsac', cat:'manche', emo:'\u{1F45C}', nom:'Main dans le sac', c:'#E8483A', ton:'interdit',
   court:'Une carte retournée', fache:['aveugle'],
   regle:'Avant chaque manche, la machine désigne un joueur pris la main dans le sac : il joue la manche avec une de ses cartes retournée, visible de tous (il choisit laquelle après avoir regardé les siennes).',
   effet:'Tout le monde connaît une de ses cartes.'},
  {cle:'pigeon', cat:'manche', emo:'\u{1F426}', nom:'Le pigeon', c:'#7C9BF2', ton:'chaos',
   court:'Pénalités doublées, −10 s’il gagne',
   regle:'Avant chaque manche, la machine désigne le pigeon : toutes ses pénalités de la manche comptent double (cartes de pénalité, coq raté). S’il gagne quand même la manche, il enlève 10 points. L’app compte le −10 toute seule.',
   effet:'Tout le monde veut le plumer.'},
  /* --- 28 décembre : pouvoirs de roue choisis par Wass --- */
  {cle:'marche', emo:'\u{1F9FA}', nom:'Le marché', c:'#5BE37A', ton:'cadeau',
   court:'3 cartes au choix près de la pioche',
   regle:'Trois cartes sont retournées à côté de la pioche. À ton tour, tu peux en prendre une au lieu de piocher. Elle est remplacée tout de suite par une carte de la pioche.',
   effet:'On fait ses courses devant tout le monde.'},
  {cle:'choix2', emo:'\u{1F932}', nom:'Pioche au choix', c:'#2DF5C3', ton:'cadeau',
   court:'Pioche 2, garde 1', fache:['noire','gourmand'],
   regle:'À chaque tour, on pioche deux cartes. On garde celle qu’on veut pour jouer et on remet l’autre sous la pioche.',
   effet:'Deux chances à chaque tour.'},
  {cle:'noire', emo:'\u{1F648}', nom:'Pioche aveugle', c:'#9B5CFF', ton:'interdit',
   court:'Garder ou jeter sans regarder', fache:['choix2','gourmand'],
   regle:'On choisit avant de regarder sa pioche : la garder contre une des siennes, ou la jeter. Si on la garde, on la regarde une fois posée.',
   effet:'Chaque pioche est un pari.'},
  {cle:'valetsko', emo:'\u{1F3D6}\uFE0F', nom:'Valets en vacances', c:'#8AF0FF', ton:'interdit',
   court:'Valets sans pouvoir', fache:['fievre','valetsfous','figx2'],
   regle:'Les valets n’ont plus aucun pouvoir, ni les noirs ni les rouges. Un joker qui devient un valet non plus.',
   effet:'Plus personne ne touche à tes cartes.'},
  {cle:'huit', emo:'\u{1F3B1}', nom:'Le 8 rejoue', c:'#4D7CFF', ton:'cadeau',
   court:'Un 8 posé : on rejoue',
   regle:'Quand un 8 arrive sur la défausse pendant ton tour, jeté ou échangé, tu rejoues tout de suite. Collé, il ne fait rien. Après un coq, il ne compte plus.',
   effet:'Le 8 devient la carte la plus drôle du paquet.'},
  {cle:'mariage', emo:'\u{1F470}', nom:'Mariage royal', c:'#FF5BB0', ton:'cadeau',
   court:'Roi + dame = 0', fache:['paires'],
   regle:'Au décompte, un roi et une dame de la même couleur, rouge ou noire, valent 0 tous les deux dans ta main.',
   effet:'Le roi noir a enfin une raison de rester.'},
  {cle:'jokersor', emo:'\u{1F0CF}', nom:'Jokers en or', c:'#FFD23F', ton:'cadeau',
   court:'Le joker vaut 0',
   regle:'Au décompte, les jokers valent 0 point au lieu de 14. Leur pouvoir ne change pas.',
   effet:'Le jeter ou le garder ? Pour une fois, la question se pose.'},
  {cle:'demirouge', emo:'\u{1F3F7}\uFE0F', nom:'Rouge à moitié prix', c:'#FF3B3B', ton:'cadeau',
   court:'Cartes rouges : moitié des points', fache:['roirouge'],
   regle:'Au décompte, les cartes rouges comptent pour la moitié, arrondie au-dessus : un 7 rouge vaut 4, une dame rouge vaut 6.',
   effet:'Le rouge est en solde.'},
  {cle:'hamo', emo:'\u{1F413}', nom:'Coq de Hamo', c:'#FF8A3B', ton:'regle',
   court:'Coquer même après avoir pioché',
   regle:'On peut coquer même après avoir pioché sa carte, tant qu’on ne l’a pas encore posée.',
   effet:'On regarde d’abord, on coque ensuite.'},
  {cle:'prolong', emo:'\u23F1\uFE0F', nom:'Prolongations', c:'#7C9BF2', ton:'regle',
   court:'Après un coq : 2 tours chacun',
   regle:'Après un coq, les autres jouent chacun deux tours au lieu d’un. Celui qui a coqué ne rejoue pas.',
   effet:'Coquer tôt devient dangereux.'},
  {cle:'decouvert', emo:'\u{1F441}\uFE0F', nom:'Jeu à découvert', c:'#3BF3FF', ton:'regle',
   court:'Une carte visible chacun', fache:['aveugle','mainsac'],
   regle:'Au début de la manche, chacun retourne une de ses cartes. Elle reste visible de tous. Elle se joue et se colle comme les autres.',
   effet:'Tout le monde voit un bout de ton jeu.'},
  {cle:'rappel', emo:'\u{1F489}', nom:'Piqûre de rappel', c:'#39B89F', ton:'cadeau',
   court:'3e tour : revoir une carte',
   regle:'Au début du troisième tour de table, chacun regarde une de ses cartes, celle qu’il veut.',
   effet:'Un petit coup de pouce à la mémoire.'},
  {cle:'dedomm', emo:'\u{1FA79}', nom:'Dédommagement', c:'#E86AA0', ton:'cadeau',
   court:'L’élu regarde une carte quand on le vise',
   regle:'Avant chaque manche, un joueur est tiré au sort. Pendant la manche, chaque fois qu’un valet, une dame, un roi noir ou une étoile le vise, il regarde une de ses cartes.',
   effet:'On lui tape dessus, mais il apprend.'},
  {cle:'cinq', emo:'\u{1F503}', nom:'Le 5 tourne', c:'#5BE37A', ton:'chaos',
   court:'Un 5 posé change le sens',
   regle:'Quand un 5 arrive sur la défausse pendant un tour, jeté ou échangé, le sens du jeu change. Collé, il ne fait rien.',
   effet:'C’était presque ton tour. Presque.'},
  {cle:'boulet', emo:'\u26D3\uFE0F', nom:'Le boulet', c:'#8A9BB0', ton:'interdit',
   court:'Le premier a une carte de plus',
   regle:'Le premier du classement (celui qui a le moins de points) commence chaque manche avec une carte de plus. Il ne tombe jamais au début de la partie, quand tout le monde est à zéro.',
   effet:'Être devant, ça se paie.'},
  {cle:'maintendue', emo:'\u{1F91D}', nom:'La main tendue', c:'#2DF5C3', ton:'cadeau',
   court:'Le dernier regarde 3 cartes', fache:['aveugle','troisvues','petitemain'],
   regle:'Le dernier du classement regarde trois de ses cartes au début de la manche, au lieu de deux. Elle ne tombe jamais au début de la partie, quand tout le monde est à zéro.',
   effet:'Un coup de main à celui qui coule.'},
  {cle:'chance', emo:'\u{1F340}', nom:'Le porte-bonheur', c:'#39B89F', ton:'cadeau',
   court:'Ta carte chance : une carte vue',
   regle:'Chacun a sa carte porte-bonheur, tirée au sort pour toute la partie, de l’as au roi. Elle change à chaque partie. Chaque fois que tu la poses sur la défausse, tu regardes une de tes cartes.',
   effet:'On finit par l’attendre, cette carte.'},
  {cle:'dette', emo:'\u{1F4B3}', nom:'La dette', c:'#F5B841', ton:'regle',
   court:'Payer 3 points au lieu de piocher',
   regle:'Quand tu dois piocher une carte de pénalité, tu peux payer 3 points à la place. Touche ton nom dans « Pénalités payées » en notant la manche : l’app ajoute les points.',
   effet:'Payer maintenant ou payer plus tard.'},
  {cle:'finale', emo:'\u{1F3C1}', nom:'La finale', c:'#E8483A', ton:'chaos',
   court:'À deux, tout compte double',
   regle:'Quand il ne reste plus que deux joueurs, tous les points de la manche comptent double. L’app compte toute seule.',
   effet:'La fin de partie ne traîne plus.'},
  /* --- 28 décembre : pouvoirs de manche choisis par Wass --- */
  {cle:'bombe', cat:'manche', emo:'\u{1F4A3}', nom:'La bombe', c:'#FF3B3B', ton:'chaos',
   court:'Celui qui l’a à la fin : +10',
   regle:'Avant chaque manche, la machine désigne celui qui a la bombe. Quand il colle une carte, il la passe à qui il veut. Celui qui l’a à la fin de la manche prend 10 points.',
   effet:'Tic, tac. Personne n’en veut.'},
  {cle:'folie', cat:'manche', emo:'\u{1F92A}', nom:'Le coup de folie', c:'#9B5CFF', ton:'chaos',
   court:'40 points ou plus : les autres +10',
   regle:'Celui qui finit la manche avec 40 points ou plus ne marque rien, et tous les autres prennent 10 points. L’app compte toute seule.',
   effet:'Tout perdre, ça peut rapporter gros.'},
  {cle:'jumeaux', cat:'manche', emo:'\u264A', nom:'Les jumeaux', c:'#8AF0FF', ton:'chaos',
   court:'Deux joueurs, la même moyenne',
   regle:'Avant chaque manche, la machine tire deux jumeaux. À la fin, tous les deux prennent la moyenne de leurs deux scores. L’app compte toute seule.',
   effet:'Ton jumeau joue mal ? Toi aussi.'},
  {cle:'carteor', cat:'manche', emo:'\u{1F947}', nom:'La carte en or', c:'#FFD23F', ton:'cadeau',
   court:'Une carte vaut 0',
   regle:'Avant chaque manche, la machine tire une valeur, de l’as à l’étoile : pendant la manche, cette carte vaut 0 dans toutes les mains.',
   effet:'Si c’est l’étoile, la table devient folle.'},
  {cle:'garde', cat:'manche', emo:'\u{1F482}', nom:'Le garde du corps', c:'#E8483A', ton:'regle',
   court:'Son protégé finit dernier : +5 pour lui',
   regle:'Avant chaque manche, la machine tire un garde du corps et son protégé. Si le protégé finit la manche avec le plus de points, c’est le garde qui prend 5 points. L’app compte toute seule.',
   effet:'Un bon garde ne laisse tomber personne.'},
  {cle:'rire', cat:'manche', emo:'\u{1F610}', nom:'Interdit de rire', c:'#7C9BF2', ton:'interdit',
   court:'Rire = une carte de pénalité, 3 max',
   regle:'Interdit de rire ou de sourire pendant toute la manche. Chaque fois : une carte de pénalité, trois au maximum par joueur.',
   effet:'Plus c’est interdit, plus c’est drôle.'},
  {cle:'chaises', cat:'manche', emo:'\u{1FA91}', nom:'Les chaises musicales', c:'#FF8A3B', ton:'chaos',
   court:'3e tour : toute la main à gauche', fache:['coffre'],
   regle:'Au début du troisième tour de table, chacun passe toute sa main, face cachée, à son voisin de gauche. Si quelqu’un a déjà coqué, personne ne bouge.',
   effet:'Ce que tu savais ne sert plus à rien.'},
  {cle:'coffre', cat:'manche', emo:'\u{1F510}', nom:'Le coffre-fort', c:'#8A9BB0', ton:'regle',
   court:'Une carte à l’abri', fache:['chaises'],
   regle:'Avant chaque manche, la machine désigne celui qui a le coffre. Après avoir regardé ses cartes, il en met une au coffre : plus personne ne peut la regarder, l’échanger ni la coller, lui non plus. Elle compte à la fin.',
   effet:'À l’abri des autres, et de toi.'},
  {cle:'detective', cat:'manche', emo:'\u{1F50E}', nom:'Le détective', c:'#3BF3FF', ton:'cadeau',
   court:'Une question, une vérité',
   regle:'Avant chaque manche, la machine désigne le détective : une fois dans la manche, il demande à un joueur s’il a telle carte. L’autre est obligé de dire la vérité. S’il ne sait pas, il le dit.',
   effet:'Où étais-tu, valet noir, au deuxième tour ?'},
  {cle:'empoisonne', cat:'manche', emo:'\u{1F381}', nom:'Le cadeau empoisonné', c:'#5BE37A', ton:'chaos',
   court:'Il donne une carte, en repioche une',
   regle:'Avant chaque manche, la machine désigne celui qui a le cadeau : une fois dans la manche, à son tour avant de piocher, il donne une de ses cartes à qui il veut, face cachée, et en repioche une.',
   effet:'C’est l’intention qui compte.'},
  {cle:'cameleon', cat:'manche', emo:'\u{1F98E}', nom:'Le caméléon', c:'#5BE37A', ton:'chaos',
   court:'Il prend le score de son voisin de gauche',
   regle:'Avant chaque manche, la machine désigne le caméléon : à la fin, il prend le score de son voisin de gauche à la place du sien. L’app compte toute seule.',
   effet:'Il a tout intérêt à aider son voisin.'},
  {cle:'arrondi', cat:'manche', emo:'\u2B55', nom:'L’arrondi', c:'#FF5BB0', ton:'regle',
   court:'Scores arrondis à la dizaine',
   regle:'Les scores de la manche sont arrondis à la dizaine la plus proche : 14 devient 10, 15 devient 20. L’app compte toute seule.',
   effet:'Finir à 4 ou à 0, c’est pareil.'},
  {cle:'mire', cat:'manche', emo:'\u{1F3F9}', nom:'La cible', c:'#E8483A', ton:'chaos',
   court:'Tous les pouvoirs tombent sur lui',
   regle:'Avant chaque manche, la machine désigne la cible : tant qu’on peut la viser, tous les valets, dames noires, rois noirs et étoiles des autres doivent tomber sur elle.',
   effet:'Une manche entière sous les flèches.'},
  {cle:'tortue', cat:'manche', emo:'\u{1F422}', nom:'La tortue', c:'#39B89F', ton:'interdit',
   court:'Elle saute son premier tour',
   regle:'Avant chaque manche, la machine désigne la tortue : elle passe son premier tour.',
   effet:'Rien ne sert de courir.'},
  {cle:'mulet', cat:'manche', emo:'\u{1F434}', nom:'Le mulet', c:'#FF8A3B', ton:'interdit',
   court:'Une carte de plus au départ',
   regle:'Avant chaque manche, la machine désigne le mulet : il commence avec une carte de plus que les autres.',
   effet:'Il porte plus lourd que tout le monde.'},
  {cle:'menteur', cat:'manche', emo:'\u{1F925}', nom:'Le menteur', c:'#E86AA0', ton:'chaos',
   court:'Il annonce ce qu’il jette, vrai ou faux', fache:['silence'],
   regle:'Avant chaque manche, la machine désigne le menteur. À chacun de ses tours, il choisit qui lui demande « Tu jettes quoi ? », puis il annonce sa carte, vraie ou fausse, avant de la montrer. L’autre dit « Je te crois » ou « Tu mens ». Mensonge découvert : le menteur pioche une carte. Accusé à tort : c’est l’autre qui pioche.',
   effet:'Regarde-le bien dans les yeux.'},
  {cle:'juge', cat:'manche', emo:'\u{1F528}', nom:'Le juge', c:'#F5B841', ton:'regle',
   court:'Il tranche tous les litiges',
   regle:'Avant chaque manche, la machine désigne le juge : au moindre désaccord, c’est lui qui décide. Pas de discussion, pas d’appel.',
   effet:'Autant rester en bons termes avec lui.'},
  {cle:'gaucher', cat:'manche', emo:'\u{1F91A}', nom:'Le gaucher', c:'#3BF3FF', ton:'interdit',
   court:'Il joue de sa mauvaise main',
   regle:'Avant chaque manche, la machine désigne celui qui joue toute la manche avec sa mauvaise main : la gauche s’il est droitier, la droite s’il est gaucher. S’il se trompe de main, il pioche une carte.',
   effet:'Coller du mauvais côté, ça s’apprend.'},
  {cle:'zig', cat:'manche', emo:'\u{1F61D}', nom:'Le gros zig', c:'#FF8A3B', ton:'interdit',
   court:'Ni collage, ni accord, erreur = 2 cartes',
   regle:'Avant chaque manche, la machine désigne le gros zig : il ne colle pas, il ne fait d’accord avec personne, et s’il se trompe il pioche 2 cartes.',
   effet:'Il est stupide.'}
];
/* Les règles retirées de la roue restent lisibles dans l'historique
   des parties déjà jouées avec elles. */
/* La roue ne porte que les pouvoirs de partie ; les pouvoirs de manche
   passent par une machine à sous, une fois en début de partie. */
var ROUE=REGLES.filter(function(r){ return r.cat!=='manche'; });
var MANCHE=REGLES.filter(function(r){ return r.cat==='manche'; });
var ROUE_MAX=2;
/* combien de pouvoirs de partie (roue) et de manche (machine) : réglable */
function nbPartie(){ var F=folkloreEtat(); return F.nbPartie===undefined?2:F.nbPartie; }
function nbManche(){ var F=folkloreEtat(); if(F.machineOff) return 0; return F.nbManche===undefined?1:F.nbManche; }
function machineOn(){ return !folkloreEtat().machineOff; }
var REGLES_RETIREES=[
  /* 26 décembre : même effet que « Coq à quitte ou double », Wass n'en garde qu'un */
  {cle:'coqfeu', emo:'\u{1F413}', nom:'Coq de feu', c:'#FF8A3B', ton:'chaos',
   court:'Coq réussi −5, raté +10', fache:['coqdouble','coqtard'],
   regle:'Coq réussi : tu enlèves 5 points à ta manche. Coq raté : tu prends 10 points de plus, en plus de la carte de pénalité. Note juste le score de la manche : l’app compte toute seule.',
   effet:'Retiré de la roue : il faisait la même chose que « Coq à quitte ou double ».'},
  /* 28 décembre : supprimé par Wass */
  {cle:'miroir', cat:'manche', emo:'\u{1FA9E}', nom:'Le miroir', c:'#8AF0FF', ton:'chaos',
   court:'Son reflet frappe',
   regle:'Avant chaque manche, la machine désigne le miroir. S’il gagne la manche, son reflet frappe : tous les autres prennent 3 points. L’app compte toute seule.',
   effet:'Retiré de la machine le 28 décembre.'},
  /* 26 décembre : retirés par Wass (« nuls »). Les anciennes parties restent lisibles. */
  {cle:'pileface', cat:'manche', emo:'\u{1FA99}', nom:'Pile ou face', c:'#FFD23F', ton:'chaos',
   court:'La pièce décide',
   regle:'Avant chaque manche, l’app lance la pièce. Pile : le gagnant de la manche enlève 5 points. Face : le dernier de la manche en prend 5 de plus. L’app compte toute seule.',
   effet:'Une pièce, deux destins.'},
  {cle:'de', cat:'manche', emo:'\u{1F3AF}', nom:'Le dé', c:'#4D7CFF', ton:'cadeau',
   court:'Le gagnant enlève le dé × 2',
   regle:'Avant chaque manche, la machine lance le dé (de 1 à 6). Le gagnant de la manche enlève deux fois ce nombre. L’app compte toute seule.',
   effet:'Un 6, et la victoire vaut −12.'},
  {cle:'madara', emo:'\u{1F300}', nom:'Madara', c:'#C81E3C', ton:'cadeau',
   court:'Un joueur peut ressusciter',
   regle:'Au début, la machine désigne Madara pour toute la partie. S’il est éliminé avant la manche 7, il ressuscite une fois : il revient en jeu avec la moitié de la limite (50 points sur une limite de 100). L’app s’en occupe toute seule.',
   effet:'On ne tue pas Madara aussi facilement.'},
  {cle:'enchere', cat:'manche', emo:'\u{1F91D}', nom:'L’enchère', c:'#FFD23F', ton:'cadeau',
   court:'Une enchère par manche',
   regle:'Avant chaque manche, la machine désigne le seul joueur qui peut faire l’enchère : avant de piocher, il annonce « je finis cette manche sous 15 ». Réussi : il enlève 10 points. Raté : il en ajoute 10.',
   effet:'Un pari à voix haute, que toute la table surveille.'},
  {cle:'tornade', emo:'\u{1F32A}️', nom:'La tornade', c:'#9B5CFF', ton:'chaos',
   court:'Une carte passe à gauche',
   regle:'Au premier coq de chaque manche, l’app tire au sort une position de carte (de gauche à droite) : tout le monde passe la carte à cette position, face cachée, à son voisin de gauche, avant le dernier tour.',
   effet:'Une carte s’envole, et les souvenirs de tout le monde avec.'},
  {cle:'nocolle', emo:'\u{1F910}', nom:'Doigts liés', c:'#FF8A3B', ton:'interdit',
   court:'Collage interdit', regle:'Personne ne peut coller, de toute la partie.',
   effet:'Retirée de la roue.'},
{cle:'flash',   emo:'⚡', nom:'Mémoire flash', c:'#FF8A3B', ton:'chaos',
   court:'3 secondes pour voir', fache:['aveugle','troisvues','aveugle1'],
   regle:'Trois secondes pour regarder ses deux cartes, montre en main.',
   effet:'Tu crois avoir retenu. Tu verras bien.'},
{cle:'chrono', emo:'\u23F1\uFE0F', nom:'Le chrono', c:'#2DF5C3', ton:'interdit',
   court:'Un joueur sous chrono',
   regle:'Avant chaque manche, la machine désigne un joueur qui n’a que dix secondes pour jouer chacun de ses tours, montre en main. Au-delà, c’est 5 points.',
   effet:'Plus le temps de réfléchir. La mémoire parle avant la raison.'},
{cle:'domino', emo:'\u{1F0CF}', nom:'Le domino', c:'#FF3BD1', ton:'chaos',
   court:'Un domino par manche',
   regle:'Avant chaque manche, la machine désigne le domino : dès que quelqu’un colle, il doit coller à son tour dans les trois secondes. S’il n’y arrive pas, il pioche une carte.',
   effet:'Un collage et toute la table part en cascade.'}
];
var TONS={cadeau:'Avantage',chaos:'Chaos',interdit:'Interdit',regle:'Règle du jeu'};

/* Deux règles qui se contredisent ne peuvent pas tomber ensemble : « 5 cartes
   chacun » et « 3 cartes chacun » s'excluent, comme « coq bridé » et
   « coq à quitte ou double ». La brouille vaut dans les deux sens. */
function compatible(cle,dejaLa){
  if(dejaLa.indexOf(cle)>=0) return false;
  /* seules les règles encore sur la roue peuvent sortir */
  var r=null;
  REGLES.forEach(function(x){ if(x.cle===cle) r=x; });
  if(!r) return false;
  if(r.fache&&r.fache.some(function(x){ return dejaLa.indexOf(x)>=0; })) return false;
  return !dejaLa.some(function(autre){
    var a=regleDe(autre);
    return a&&a.fache&&a.fache.indexOf(cle)>=0;
  });
}

var roue=null;   /* {angle, tourne, tirees:[cles], idx} */

function folkloreEtat(){
  if(!D.folklore) D.folklore={partie:null,historique:[],regles:[]};
  if(!D.folklore.historique) D.folklore.historique=[];
  if(!D.folklore.regles) D.folklore.regles=[];
  return D.folklore;
}
function regleDe(cle){
  for(var i=0;i<REGLES.length;i++) if(REGLES[i].cle===cle) return REGLES[i];
  for(var k=0;k<REGLES_RETIREES.length;k++)
    if(REGLES_RETIREES[k].cle===cle) return REGLES_RETIREES[k];
  return null;
}

/* ---------- la roue, en SVG ---------- */
function roueSVG(angle,gagnante){ return rnRoue(angle,gagnante); }

/* ---------- l'onglet ---------- */
function vueFolklore(){
  var F=folkloreEtat();
  if(tirage&&tirage.folk&&!tirage.libre) return etapesFolk(3)+ecranTirage();
  if(prepaEnCours()) return etapesFolk(2)+ecranPrepa();
  if(F.partie&&F.partie.joueurs.length){
    var p0=F.partie, debut=!p0.manches.length&&!p0.fait&&!tirsPrets(p0);
    return (debut?etapesFolk(4):'')+ecranFolkPartie(F);
  }
  if(folkHist) return ecranFolkHist(F);
  return etapesFolk(1)+ecranRoue(F);
}
/* préparer une partie folklorique : les étapes, toujours visibles en haut */
function etapesFolk(n){
  var E=[['\u{1F3A1}','Pouvoirs'],['\u{1F465}','Joueurs'],['\u{1F3B0}','Tirages'],['\u{1F0CF}','Avant la manche 1']];
  return '<div class="fetapes">'+E.map(function(e,i){ var k=i+1;
    return '<div class="fet'+(k<n?' fait':k===n?' ici':'')+'"><span class="fet-n">'+(k<n?'\u2713':e[0])+'</span><span class="fet-t">'+e[1]+'</span></div>'; }).join('<i class="fet-l"></i>')+'</div>';
}

/* le chaos total peut être activé à la main, sans tomber dessus sur la roue */
function chaosForce(F){ return !!(F&&F.chaosForce); }
/* la machine à pouvoirs de manche est en option */
function boutonMachine(F,tourne){
  var on=!F.machineOff;
  return '<button class="btn-chaos mach'+(on?' on':'')+'" data-machine-on="1"'+(tourne?' disabled':'')+'>'
    +'<span class="bc-e">\u{1F3B0}</span><span class="bc-t"><b>Machine à pouvoirs de manche</b><small>'
    +(on?'Activée : la machine tire aussi des pouvoirs de manche':'Désactivée : seulement les pouvoirs de la roue')+'</small></span>'
    +'<span class="bc-s"><i></i></span></button>';
}
/* ---------- les fruits défendus : une fenêtre à part ---------- */
var fruitsOuvert=false, fruitChoisi=null;
function boutonFruits(F){
  var on=!!F.fruitsOn;
  return '<button class="btn-chaos fruit'+(on?' on':'')+'" data-fruits-ouvrir="1">'
    +'<span class="bc-e">\u{1F348}</span><span class="bc-t"><b>Fruits défendus</b><small>'
    +(on?'Activés · '+FRUITS.length+' fruits':'Désactivés · touche pour voir les '+FRUITS.length+' fruits')+'</small></span>'
    +'<span class="rd-go">\u203A</span></button>'
    +(fruitsOuvert&&!fenFermee.fruits?fenetreFruits(F):'');
}
/* statistiques d'un fruit, tirées de l'historique des parties folkloriques */
function statsFruit(F,cle){
  var parts=[], pers={};
  (F.historique||[]).forEach(function(h){ (h.fruits||[]).forEach(function(x){
    if(x.cle!==cle) return;
    var rang=-1; (h.classement||[]).forEach(function(c,i){ if(c.nom===x.qui) rang=i; });
    var g=h.gagnant===x.qui, d=rang>=0&&rang===(h.classement.length-1);
    parts.push({qui:x.qui,g:g,der:d,util:x.util||0,date:h.date});
    var o=pers[x.qui]=pers[x.qui]||{nom:x.qui,n:0,g:0,der:0,util:0};
    o.n++; if(g) o.g++; if(d) o.der++; o.util+=x.util||0;
  }); });
  return {parts:parts,pers:Object.keys(pers).map(function(k){ return pers[k]; })};
}
function statsFruitHTML(F,fr){
  var st=statsFruit(F,fr.cle), P=st.parts, L=st.pers;
  if(!P.length) return '<div class="fs-vide">\u{1F4CA} Aucune partie avec ce fruit pour l’instant. Les stats apparaîtront dès qu’il sera tombé sur quelqu’un.</div>';
  var g=P.filter(function(x){ return x.g; }).length, der=P.filter(function(x){ return x.der; }).length;
  var util=P.reduce(function(a,x){ return a+x.util; },0);
  var top=function(f,cmp){ var l=L.filter(cmp||function(){ return true; }).slice().sort(function(a,b){ return f(b)-f(a); }); return l.length&&f(l[0])>0?l[0]:null; };
  var plus=top(function(o){ return o.n; }), gagne=top(function(o){ return o.g; }), perd=top(function(o){ return o.der; }),
      taux=top(function(o){ return o.n?o.g/o.n:0; },function(o){ return o.n>=2; });
  var dern=P.slice().sort(function(a,b){ return b.date-a.date; })[0];
  var tuile=function(v,l){ return '<div class="fs-t"><b>'+v+'</b><small>'+l+'</small></div>'; };
  var ligne=function(e,l,o,v){ return o?'<div class="fs-l"><span>'+e+' '+l+'</span><b>'+esc(o.nom)+'</b><small>'+v+'</small></div>':''; };
  return '<div class="fs">'
    +'<div class="fs-tuiles">'+tuile(P.length,'fois tombé')+tuile(Math.round(g/P.length*100)+' %','victoires avec')
      +tuile(der,'fois dernier')+tuile(util,'utilisations')+'</div>'
    +ligne('\u{1F91D}','L’a eu le plus',plus,plus?plus.n+' fois':'')
    +ligne('\u{1F3C6}','Gagne le plus avec',gagne,gagne?gagne.g+' victoire'+(gagne.g>1?'s':''):'')
    +ligne('\u{1F4C8}','Meilleur taux',taux,taux?Math.round(taux.g/taux.n*100)+' % ('+taux.n+' parties)':'')
    +ligne('\u{1F480}','Perd le plus avec',perd,perd?perd.der+' fois dernier':'')
    +'<div class="fs-l"><span>\u{1F552} Dernier porteur</span><b>'+esc(dern.qui)+'</b><small>'+(dern.g?'a gagné':dern.der?'a fini dernier':'')+'</small></div>'
    +'<div class="fs-tab"><div class="fs-h"><span>Joueur</span><span>Eu</span><span>Gagné</span><span>Dernier</span><span>Utilisé</span></div>'
    +L.sort(function(a,b){ return b.n-a.n||b.g-a.g; }).map(function(o){
      return '<div class="fs-r"><span>'+esc(o.nom)+'</span><span>'+o.n+'</span><span>'+o.g+'</span><span>'+o.der+'</span><span>'+o.util+'</span></div>'; }).join('')
    +'</div></div>';
}
/* ---------- les fruits en partie ----------
   Au début, chacun pioche une carte parmi 4 sur le téléphone : une seule
   cache un fruit. Tout le monde peut en avoir un, ou pas. En partie, on
   revoit son fruit et on l'utilise (le fruit se révèle à ce moment-là). */
function fruitsAttendent(p){ return !!(p.fruitsOn&&!p.fruitsFait); }
function fruitDeJoueur(p,id){ var r=null; (p.fruits||[]).forEach(function(f){ if(f.qui===id) r=f; }); return r; }
function imgFruit(fr,taille){
  var ph=n3FruitPhoto(fr.cle), src=ph||fruitVignette(fr);
  return src?'<img class="fr-img"'+(ph?' data-fv="'+fr.cle+'"':'')+' src="'+src+'" alt="" style="width:'+taille+'px;height:'+taille+'px">'
    :'<span class="fruit-emo" style="font-size:'+Math.round(taille*.6)+'px;line-height:'+taille+'px">'+fr.emo+'</span>';
}
function carteFruitHTML(f){
  var fr=fruitDe(f.cle), reste=fr.util-(f.util||0);
  return '<div class="fr-carte" style="--c:'+(fr.d.lueur||fr.d.c1)+'">'+imgFruit(fr,140)
    +'<div class="fruit-nom">'+esc(fr.nom)+'</div>'
    +'<div class="fruit-util">'+Array(reste+1).join('\u25C6')+Array((f.util||0)+1).join('\u25C7')
    +' <small>'+(reste>0?'encore '+reste+' fois':'épuisé')+'</small></div><p>'+esc(fr.pouvoir)+'</p></div>';
}
function blocFruitsPartie(p){
  if(!p.fruitsOn) return '';
  if(!p.fruitsFait) return bloc('<div class="eyebrow">\u{1F348} Fruits défendus</div>'
    +'<h2 style="margin:2px 0 6px">La pioche des fruits</h2>'
    +'<p class="aide" style="text-align:center;margin:0 0 12px">Chacun à son tour choisit une carte parmi 4 : deux cachent un fruit. On peut en avoir un, ou rien. Personne ne voit ce que les autres ont pioché.</p>'
    +'<button class="btn p xl" data-fruits-pioche="1">\u{1F0CF} Commencer la pioche</button>','tirage');
  var rev=(p.fruits||[]).filter(function(f){ return f.revele; });
  return bloc('<div class="ligne-haut"><div><div class="eyebrow">\u{1F348} Fruits défendus</div>'
    +'<div class="aide">'+(rev.length?'':'Personne ne s’est encore dévoilé.')+'</div></div></div>'
    +rev.map(function(f){ var fr=fruitDe(f.cle), j=joueur(D,f.qui);
      return '<div class="fr-rev" style="--c:'+(fr.d.lueur||fr.d.c1)+'">'+imgFruit(fr,34)+'<span><b>'+esc(j?j.nom:'?')+'</b> · '+esc(fr.nom)+'</span>'
        +'<small>'+(f.util||0)+'/'+fr.util+'</small></div>'; }).join('')
    +'<div class="duo" style="margin-top:10px"><button class="btn" data-fruit-perso="revoir">\u{1F440} Revoir mon fruit</button>'
    +'<button class="btn p" data-fruit-perso="utiliser">\u26A1 Utiliser mon fruit</button></div>','serre');
}
function blocFruitsFin(p){
  if(!p.fruitsOn||!(p.fruits||[]).length) return '';
  return bloc('<div class="eyebrow">\u{1F348} Les fruits de la partie</div>'
    +p.fruits.map(function(f){ var fr=fruitDe(f.cle), j=joueur(D,f.qui);
      return '<div class="fr-rev" style="--c:'+(fr.d.lueur||fr.d.c1)+'">'+imgFruit(fr,34)+'<span><b>'+esc(j?j.nom:'?')+'</b> · '+esc(fr.nom)+'</span>'
        +'<small>utilisé '+(f.util||0)+'/'+fr.util+'</small></div>'; }).join(''),'serre');
}
function modaleFruit(corps,pied){
  $('#modale').innerHTML='<div class="ov" id="ov"><div class="feuille fr-feuille"><div class="poignee"></div>'+corps
    +'<div class="pied">'+(pied||'<button class="btn" data-fermer="1">Fermer</button>')+'</div></div></div>';
  var bf=$('[data-fermer]'); if(bf) bf.onclick=fermerModale;
}
/* la pioche : un joueur après l'autre */
function piocheFruits(i){
  var p=folkloreEtat().partie; if(!p) return;
  var act=p.joueurs.filter(function(id){ return encoreEnJeu(p,D.limite).indexOf(id)>=0; });
  if(i>=act.length){ p.fruitsFait=true; sauver(); fermerModale(); render(); retour('badge');
    toast('\u{1F348} Les fruits sont distribués. Qui en a un ? Mystère…','ok'); return; }
  var j=joueur(D,act[i]);
  modaleFruit('<div class="pr masque" style="padding:10px 0"><div class="pr-cadenas">\u{1F348}</div>'
    +'<div class="pr-nom" style="color:'+j.couleur+'">'+esc(j.nom)+'</div>'
    +'<p class="pr-texte">Passe le téléphone à '+esc(j.nom)+'. Les autres détournent les yeux.</p>'
    +'<button class="btn p xl" style="width:100%;margin-top:14px" data-fp-moi="1">C’est moi</button></div>',
    '<span class="aide">'+(i+1)+' / '+act.length+'</span>');
  $('[data-fp-moi]').onclick=function(){
    retour('clic');
    modaleFruit('<h2 style="text-align:center">'+esc(j.nom)+', choisis une carte</h2>'
      +'<p class="aide" style="text-align:center">Deux des quatre cachent un fruit défendu.</p>'
      +'<div class="fp-cartes">'+[0,1,2,3].map(function(k){ return '<button class="fp-c" data-fp-c="'+k+'"><span>\u{1F348}</span></button>'; }).join('')+'</div>',' ');
    $$('[data-fp-c]').forEach(function(b){ b.onclick=function(){
      var q=folkloreEtat().partie; if(!q) return;
      var gagne=Math.random()<0.5, f=null;
      if(gagne){
        var pris=(q.fruits||[]).map(function(x){ return x.cle; });
        var libres=FRUITS.filter(function(x){ return pris.indexOf(x.cle)<0&&!(x.cle==='sube'&&(p.regles||[]).indexOf('echange')>=0); /* Pioche imposée : la Banane ne pourrait pas jouer */ }).map(function(x){ return x.cle; });
        var fr=fruitDe(tirerDuSac('fruits',libres)); if(fr){ sortirDuSac('fruits',fr.cle); f={cle:fr.cle,qui:act[i],util:0,revele:false}; q.fruits=(q.fruits||[]).concat(f); sauver(); }
      }
      b.classList.add('retourne'); retour(f?'badge':'clic');
      setTimeout(function(){
        modaleFruit(f?'<div class="eyebrow" style="text-align:center">\u{1F348} Tu as mangé un fruit défendu !</div>'+carteFruitHTML(f)
            +'<p class="aide" style="text-align:center">Garde le secret. Tu pourras le revoir et l’utiliser pendant la partie.</p>'
          :'<div class="pr masque" style="padding:14px 0"><div class="pr-cadenas">\u{1F342}</div><div class="pr-nom">Rien pour toi</div>'
            +'<p class="pr-texte">Cette carte était vide. Fais comme si de rien n’était.</p></div>',
          '<button class="btn p xl" style="width:100%" data-fp-suite="1">Je cache · joueur suivant</button>');
        $('[data-fp-suite]').onclick=function(){ retour('clic'); piocheFruits(i+1); };
      },450);
    }; });
  };
}
/* revoir ou utiliser son fruit */
function fruitPerso(mode){
  var p=folkloreEtat().partie; if(!p) return;
  modaleFruit('<h2>'+(mode==='utiliser'?'Utiliser mon fruit':'Revoir mon fruit')+'</h2><p class="aide" style="margin-bottom:12px">Touche ton nom.</p>'
    +'<div class="pr-cibles">'+encoreEnJeu(p,D.limite).map(function(id){ var a=joueur(D,id);
      return '<button class="pr-cible" data-fq="'+id+'" style="--c:'+a.couleur+'">'+av(a,34)+'<span class="prc-n">'+esc(a.nom)+'</span></button>'; }).join('')+'</div>');
  $$('[data-fq]').forEach(function(b){ b.onclick=function(){
    var id=b.getAttribute('data-fq'), f=fruitDeJoueur(p,id), j=joueur(D,id);
    var montrer=function(){
      var fr=f?fruitDe(f.cle):null, reste=fr?fr.util-(f.util||0):0;
      modaleFruit(f?carteFruitHTML(f):'<div class="pr masque" style="padding:14px 0"><div class="pr-cadenas">\u{1F342}</div><div class="pr-nom">Pas de fruit</div><p class="pr-texte">Tu n’as pas de fruit défendu cette partie.</p></div>',
        (f&&mode==='utiliser'&&reste>0?'<button class="btn" data-fermer="1">Pas maintenant</button><button class="btn p" data-fq-go="1">\u26A1 Utiliser ('+reste+')</button>'
          :'<button class="btn" data-fermer="1">Je cache</button>'));
      var go=$('[data-fq-go]'); if(go) go.onclick=function(){ utiliserFruit(p,f); };
    };
    if(mode==='utiliser'||(f&&f.revele)) montrer();
    else modaleFruit('<div class="pr masque" style="padding:10px 0"><div class="pr-cadenas">\u{1F910}</div><div class="pr-nom" style="color:'+j.couleur+'">'+esc(j.nom)+'</div>'
      +'<p class="pr-texte">Seul '+esc(j.nom)+' regarde.</p><button class="btn p xl" style="width:100%;margin-top:14px" data-fq-voir="1">Afficher</button></div>'), $('[data-fq-voir]').onclick=montrer;
  }; });
}
/* Mangoustan troqueur : avec qui on échange son score à la fin de la manche */
function choisirTroc(p,f){
  modaleFruit('<h2>Avec qui tu échanges ?</h2><p class="aide" style="margin-bottom:12px">À la fin de la manche, vos deux scores sont échangés. Si cette personne coque, l’échange est annulé et tu gardes ton fruit.</p>'
    +'<div class="pr-cibles">'+encoreEnJeu(p,D.limite).filter(function(id){ return id!==f.qui; }).map(function(id){ var a=joueur(D,id);
      return '<button class="pr-cible" data-troc="'+id+'" style="--c:'+a.couleur+'">'+av(a,34)+'<span class="prc-n">'+esc(a.nom)+'</span></button>'; }).join('')+'</div>');
  $$('[data-troc]').forEach(function(b){ b.onclick=function(){ f.cible=b.getAttribute('data-troc'); utiliserFruit(p,f); }; });
}
/* un ou deux adversaires, pour les fruits que l'app compte elle-même */
function choisirPour(p,f,titre,texte,n){
  var pris=[];
  modaleFruit('<h2>'+titre+'</h2><p class="aide" style="margin-bottom:12px">'+texte+'</p>'
    +'<div class="pr-cibles">'+encoreEnJeu(p,D.limite).filter(function(id){ return id!==f.qui; }).map(function(id){ var a=joueur(D,id);
      return '<button class="pr-cible" data-pour="'+id+'" style="--c:'+a.couleur+'">'+av(a,34)+'<span class="prc-n">'+esc(a.nom)+'</span></button>'; }).join('')+'</div>');
  $$('[data-pour]').forEach(function(b){ b.onclick=function(){ var id=b.getAttribute('data-pour'), i=pris.indexOf(id); retour('clic');
    if(i>=0){ pris.splice(i,1); b.classList.remove('on'); return; } pris.push(id); b.classList.add('on'); if(pris.length<n) return; f.cible=pris[0]; if(n>1) f.cible2=pris[1]; utiliserFruit(p,f); }; });
}
function utiliserFruit(p,f){
  var fr=fruitDe(f.cle);
  if(f.cle==='kawa'&&!f.cible){ choisirTroc(p,f); return; }
  if(f.cle==='papa'&&!f.cible){ choisirPour(p,f,'À qui tu donnes 5 points ?','À la fin de la manche, l’app t’en enlève 5 et les lui ajoute.',1); return; }
  if(f.cle==='frai'&&!f.cible2){ if(encoreEnJeu(p,D.limite).length<3){ toast('Il faut deux adversaires à lier'); return; } choisirPour(p,f,'Quels adversaires tu lies ?','À la fin de la manche, ils prennent tous les deux le plus gros de leurs deux scores.',2); return; }
  if(f.cle==='yomi'){ fermerModale(); toast(fr.emo+' La Pomme phénix marche toute seule : si tu tombes, tu reviens à '+Math.min(80,D.limite-20)); return; }
  f.util=(f.util||0)+1; f.revele=true; f.en=p.manches.length;
  var msg=fr.emo+' '+joueur(D,f.qui).nom+' utilise '+fr.nom+' ! ('+f.util+'/'+fr.util+')'+(f.cle==='ryu'?' L’app enlève les 10 points à la fin de la manche.':f.cle==='kawa'?' Échange avec '+joueur(D,f.cible).nom+' à la fin de la manche.':f.cle==='papa'?' 5 points pour '+joueur(D,f.cible).nom+' à la fin de la manche.':f.cle==='frai'?' '+joueur(D,f.cible).nom+' et '+joueur(D,f.cible2).nom+' sont liés jusqu’à la fin de la manche.':'');
  /* Clémentine mistral : la machine retire le pouvoir de manche */
  if(f.cle==='kaze'){
    var t=tirsDe(p);
    if(chaosEnJeu(p)&&pvTires(t).length){ var va=pvTires(t)[0]; oublierTirage(t,va); t.pouvoirs=pvTires(t).filter(function(c){ return c!==va; }); t.pouvoir=t.pouvoirs[0]; if(!t.pouvoir) delete t.pouvoir; t.exclu=va; msg+=' La machine retire '+regleDe(va).nom+'.'; }
    else {
      var vieux=p.regles.filter(function(c){ var r=regleDe(c); return r&&r.cat==='manche'; });
      if(vieux.length){
        var v=vieux[0], reste=p.regles.filter(function(c){ return c!==v; });
        var neuf=tirerMachineUne(clesSac('manche').filter(function(c){ return c!==v&&compatible(c,reste)&&utileEnJeu(c,p); }));
        if(neuf){ p.regles[p.regles.indexOf(v)]=neuf; sortirDuSac('manche',neuf); oublierTirage(t,v);
          msg+=' '+regleDe(v).nom+' → '+regleDe(neuf).emo+' '+regleDe(neuf).nom; }
      }
    }
  }
  sauver(); fermerModale(); render(); retour('badge'); toast(msg,'ok');
}
function fenetreFruits(F){
  var on=!!F.fruitsOn, fr=fruitChoisi?fruitDe(fruitChoisi):null, contenu;
  if(fr){
    contenu='<button class="btn lien" data-fruit-retour="1">\u2039 Tous les fruits</button>'
      +'<div class="fruit-vue" id="fruitvue" data-fruit="'+fr.cle+'">'
      +(n3FruitPhoto(fr.cle)?'<img class="fruit-photo" data-fv="'+fr.cle+'" src="'+n3FruitPhoto(fr.cle)+'" alt="">':t3pret()?'':'<div class="fruit-emo">'+fr.emo+'</div>')+'</div>'
      +'<div class="fruit-fiche"><div class="fruit-nom">'+esc(fr.nom)+'</div>'
      +'<div class="fruit-util">'+Array(fr.util+1).join('\u25C6')+' <small>utilisable '+fr.util+' fois</small></div>'
      +'<p>'+esc(fr.pouvoir)+'</p><small class="aide">Fais glisser pour tourner le fruit.</small></div>'
      +statsFruitHTML(F,fr);
  } else {
    contenu='<div class="eyebrow">\u{1F348} Fruits défendus</div>'
      +'<h2 style="margin:2px 0 8px">Un fruit, un pouvoir unique</h2>'
      +'<button class="btn-chaos fruit-sw'+(on?' on':'')+'" data-fruits-on="1"><span class="bc-t"><b>'+(on?'Activés pour les parties':'Désactivés')+'</b>'
      +'<small>Au début de chaque partie, chacun pioche 1 carte sur 4 : deux cachent un fruit</small></span><span class="bc-s"><i></i></span></button>'
      +'<div class="fruits-grille">'+FRUITS.map(function(f){
        var img=FRUIT_IMG[f.cle], ph=n3FruitPhoto(f.cle);
        return '<button class="fruit-c" data-fruit-voir="'+f.cle+'" style="--c:'+(f.d.lueur||f.d.c1)+'">'
          +(ph?'<img class="pret" data-fv="'+f.cle+'" alt="" src="'+ph+'" decoding="async">':t3pret()?'<img data-fruit-img="'+f.cle+'" alt=""'+(img?' class="pret" src="'+img+'"':'')+'>':'<span class="fruit-emo">'+f.emo+'</span>')
          +'<b>'+esc(f.nom)+'</b><small>'+Array(f.util+1).join('\u25C6')+'</small></button>'; }).join('')+'</div>';
  }
  return fenetreTirage(contenu,'fruits');
}
function boutonChaos(F,tourne){
  var on=chaosForce(F);
  return '<button class="btn-chaos'+(on?' on':'')+'" data-chaos-force="1"'+(tourne?' disabled':'')+'>'
    +'<span class="bc-e">\u{1F3B2}</span><span class="bc-t"><b>Chaos total</b><small>'
    +(on?(machineOn()?'Activé : la roue et la machine sont relancées à chaque manche':'Activé : la roue est relancée à chaque manche'):'Touche pour l’ajouter sans passer par la roue')+'</small></span>'
    +'<span class="bc-s"><i></i></span></button>';
}
function carteChaosForce(F,tourne){
  if(!chaosForce(F)) return '';
  var r=regleDe('chaos');
  return '<div class="fcarte chaos-force" style="--c:'+r.c+'">'
    +(tourne?'':'<button class="fc-x" data-chaos-force="1" aria-label="Retirer le chaos total">\u2715</button>')
    +'<div class="fcton">Activé à la main</div><div class="fcemo">'+r.emo+'</div>'
    +'<div class="fcnom">'+esc(r.nom)+'</div><p class="fcregle">'+esc(r.regle)+'</p><p class="fceffet">'+esc(r.effet)+'</p></div>';
}
function ecranRoue(F){
  var choisies=(roue&&roue.choisies)?roue.choisies:[];
  var tourne=!!(roue&&roue.tourne);
  var hist=F.historique.slice(-3).reverse().map(function(h){
    var r=regleDe(h.regles[0]);
    return '<div class="fh"><span class="fhe">'+(r?r.emo:'\u{1F3B2}')+'</span>'
      +'<span class="fhn">'+esc(h.gagnant)+'</span>'
      +'<span class="fhr">'+(r?esc(r.nom):'')+'</span></div>';
  }).join('');

  /* les règles déjà tombées, juste sous la roue */
  var cartes=choisies.map(function(cle,k){
    var r=regleDe(cle);
    var neuve=(k===choisies.length-1&&roue&&roue.gagnante!==null);
    return '<div class="fcarte'+(neuve?' neuve':'')+'" style="--c:'+r.c+'">'
      +(tourne?'':'<button class="fc-x" data-suppr-regle="'+cle+'" aria-label="Retirer ce pouvoir">\u2715</button>'
        +'<button class="fc-re" data-relance-regle="'+cle+'" aria-label="Relancer seulement ce pouvoir">\u21BB</button>')
      +'<div class="fcton">'+TONS[r.ton]+'</div>'
      +'<div class="fcemo">'+r.emo+'</div>'
      +'<div class="fcnom">'+esc(r.nom)+'</div>'
      +'<p class="fcregle">'+esc(r.regle)+'</p>'
      +'<p class="fceffet">'+esc(r.effet)+'</p>'
      +'</div>';
  }).join('');

  var manches=(roue&&roue.manches)?roue.manches:[];
  var NP=nbPartie(), NM=nbManche();
  var pret=!!(roue&&(roue.libre||(choisies.length>=NP&&manches.length>=NM&&(choisies.length+manches.length)>0)));
  var bas='';
  if(!pret&&choisies.length>=NP&&manches.length<NM&&!tourne){
    var clePm='pm'+manches.length;
    bas=bloc('<div class="fen-rappel"><div><div class="eyebrow">Étape suivante</div><b>\u{1F3B0} Le pouvoir de manche</b></div>'
      +'<button class="btn p" data-fen-ouvrir="'+clePm+'">Ouvrir</button></div>')
      +'<button class="btn lien" data-retourner="1">Tout recommencer, roue et machine</button>'
      +(fenFermee[clePm]?'':fenetreTirage(blocPouvoirManche(choisies.concat(manches),manches.length+1,NM),clePm));
  }
  if(pret&&!tourne){
    var dispo=D.joueurs.length>=2;
    if(!folkBrouillon) folkBrouillon=D.joueurs.map(function(j){ return j.id; });
    var jetons=D.joueurs.map(function(j){
      var on=folkBrouillon.indexOf(j.id)>=0;
      return '<button class="jeton'+(on?' on':'')+'" data-folksel="'+j.id+'" '
        +'style="'+(on?'border-color:'+j.couleur+';background:'+j.couleur+'22':'')+'">'
        +av(j,24)+esc(j.nom)+'</button>';
    }).join('');
    bas=bloc(blocQuiJoue('fk')
          +(dispo?'<div class="rappel"><span>Élimination à</span><b>'+D.limite+' points</b></div>'
            :'<p class="aide" style="margin-top:10px">Il faut au moins deux joueurs.</p>'))
        +(dispo?bloc(blocChoixRoles(folkBrouillon.length)):'')
      +'<button class="btn lien" data-retourner="1">Tout recommencer, roue et machine</button>'
      +'<button class="btn lien" data-folkstart="1" data-sans-tirage="1"'
      +((!dispo||folkBrouillon.length<2)?' disabled':'')+'>Jouer sans tirage</button>'
      +'<div class="barre-action"><button class="btn p xl" data-folkstart="1"'
      +((!dispo||folkBrouillon.length<2)?' disabled':'')+'>\u{1F3B0} Tirer les rôles</button></div>';
  }

  var plein=choisies.length>=nbPartie(), libelle;
  if(tourne) libelle='ÇA TOURNE';
  else if(!nbPartie()) libelle='PAS DE ROUE';
  else if(plein) libelle='ROUE PLEINE';
  else if(choisies.length) libelle='ENCORE !';
  else libelle='TOURNER';

  return '<div class="folk">'
    +'<div class="folk-tete">'
      +'<div class="folk-titre">LA ROUE DU<br><em>FOLKLORE</em></div>'
      +'<p class="folk-sous">'+(choisies.length
        ? choisies.length+' règle'+(choisies.length>1?'s':'')+' en jeu'
          +(plein?' · le compte est bon':' · tu peux en rajouter')
        : 'Tourne. Accepte ton sort. Joue.')+'</p>'
    +'</div>'
    +roueSVG(roue?roue.angle:0,(roue&&!tourne)?roue.gagnante:null)
    +'<button class="btn-tourner'+(tourne?' roule':'')+'" data-tourner="1"'
      +((tourne||plein)?' disabled':'')+'>'+libelle+'</button>'
    +boutonMachine(F,tourne)+boutonChaos(F,tourne)+boutonFruits(F)+boutonPerso()
    +((!pret&&!tourne)?reglagesNombre():'')
    +(choisies.length?'':'<p class="folk-note">'+ROUE.length+' pouvoirs sur la roue · '+MANCHE.length+' pouvoirs de manche · '
      +'rien de tout ça ne compte au championnat</p>')
    +((cartes||chaosForce(F))?'<div class="folk-res">'+cartes+carteChaosForce(F,tourne)+'</div>':'')
    +(manches.length?'<div class="folk-res">'+manches.map(function(cle){
        var r=regleDe(cle);
        return '<div class="fcarte manche" style="--c:'+r.c+'">'
          +(tourne?'':'<button class="fc-x" data-suppr-regle="'+cle+'" aria-label="Retirer ce pouvoir">\u2715</button>'
        +'<button class="fc-re" data-relance-regle="'+cle+'" aria-label="Relancer seulement ce pouvoir">\u21BB</button>')
          +'<div class="fcton">Pouvoir de manche</div>'
          +'<div class="fcemo">'+r.emo+'</div><div class="fcnom">'+esc(r.nom)+'</div>'
          +'<p class="fcregle">'+esc(r.regle)+'</p><p class="fceffet">'+esc(r.effet)+'</p></div>';
      }).join('')+'</div>':'')
    +bas
    +((!choisies.length&&hist)?'<div class="folk-hist">'
      +'<div class="ci-t">Dernières parties folkloriques</div>'+hist
      +'<button class="btn" style="width:100%;margin-top:10px" data-folkhist="1">\u{1F4DC} Tout l’historique ('
      +F.historique.length+' partie'+(F.historique.length>1?'s':'')+')</button></div>':'')
    +'</div>';
}



var folkBrouillon=null;

function ecranFolkPartie(F){
  var p=F.partie, lim=D.limite;
  var t=cumuls(p), actifs=encoreEnJeu(p,lim);
  var bandeau=reglesManche(p).map(function(cle){
    var r=regleDe(cle);
    return '<div class="fb" style="--c:'+r.c+'"><span class="fbe">'+r.emo+'</span>'
      +'<span class="fbn">'+esc(courtPour(r,p,true))+'</span></div>';
  }).join('');
  var cartes=p.joueurs.map(function(id){
    var j=joueur(D,id), total=t[id], hors=actifs.indexOf(id)<0;
    var pct=Math.max(0,Math.min(100,Math.round(total/lim*100)));
    var teinte=pct<60?'var(--vert)':(pct<85?'var(--or)':'var(--rouge)');
    var coqs=p.manches.filter(function(m){ return m.coq===id; }).length;
    return '<div class="jcarte'+(hors?' hors':'')+'" data-fiche="fk:'+id+'" role="button" tabindex="0" style="--c:'+j.couleur+'">'
      +'<div class="jtete">'+av(j,34)
        +'<div class="jnom"><div class="n">'+esc(j.nom)+'</div>'
        +'<div class="s">'+(hors?'Éliminé':(coqs?coqs+' coq'+(coqs>1?'s':''):'En jeu'))+'</div></div>'
        +'<div class="jtotal">'+total+'</div></div>'
      +'<div class="jauge"><span style="width:'+pct+'%;background:'
        +(hors?'var(--rouge)':teinte)+'"></span></div>'
      +margeHTML(total,lim,hors&&!(p.fait&&p.premier===id),p.fait&&p.premier===id,'folk:'+id)+'</div>';
  }).join('');
  var fini=p.fait;
  var rolesF=p.roles?'<div class="roles-b">'+ROLES.map(function(r){
      if(!p.roles[r.cle]) return '';
      var j=joueur(D,p.roles[r.cle]);
      return '<div class="rb" style="--c:'+j.couleur+'"><span class="rbe">'+r.emoji+'</span>'
        +'<span class="rbn">'+esc(j.nom)+'</span>'
        +'<span class="rbt">'+r.titre.replace('Qui ','')+'</span></div>';
    }).join('')+'</div>':'';
  return '<div class="folk-bandeau">'+bandeau+'</div>'+rolesF
    +bloc('<div class="ligne-haut"><div><div class="eyebrow">Partie folklorique</div>'
      +'<h2>'+(fini?'Terminée':'Manche '+(p.manches.length+1))+'</h2></div>'
      +'<div class="compteur">'+p.manches.length+'<span>manche'
      +(p.manches.length>1?'s':'')+'</span></div></div>','serre')
    +(fini?'<div class="victoire"><div class="confettis">'
      +[0,1,2,3,4,5,6,7,8,9,10,11].map(function(i){
        return '<i style="--i:'+i+';--c:'+COULEURS[i%COULEURS.length]+'"></i>'; }).join('')
      +'</div><div class="coupe">\u{1F3AA}</div>'
      +'<div class="vgagnant">'+esc(joueur(D,p.premier).nom)+'</div>'
      +'<div class="vsous">survit au folklore avec '+t[p.premier]+' points</div></div>'
      +blocXpPartie(p)+revelerSecrets(p):'')
    +(fini?'':blocTiragesPartie(p))
    +(fini?'':'<div class="duo-outils" style="margin:0 0 12px"><button class="btn-table" data-table="folk">\u{1F4FA} Mode table <span>pose le téléphone au milieu</span></button>'+boutonDirect()+'</div>')
    +(fini?'':blocFruitsPartie(p))
    +(fini?'':blocRoueDirect(p))
    +(fini?blocFruitsFin(p):'')
    +(fini?tirsRecap(p):'')
    +boutonVoix('fk')
    +'<div class="jcartes">'+cartes+'</div>'
    +(p.manches.length?(confirmer==='folkannul'
      ? '<div class="conf"><div class="conft">Annuler la manche '+p.manches.length+' ?</div>'
        +'<div class="duo"><button class="btn" data-conf-non="1">Non</button>'
        +'<button class="btn rouge" data-folkannul="1">Oui</button></div></div>'
      : '<button class="btn lien" data-folkannuler="1">↶ Annuler la manche '
        +p.manches.length+'</button>'):'')
    +(confirmer==='folkfin'
      ? '<div class="conf"><div class="conft">Quitter la partie ?</div>'
        +'<div class="duo"><button class="btn" data-conf-non="1">Non</button>'
        +'<button class="btn rouge" data-folkquit="1">Oui</button></div></div>'
      : (fini?'':'<button class="btn lien" data-retirer-joueur="folk">\u{1F464} Retirer un joueur</button>')
        +'<button class="btn lien danger" data-folkfin="1">'
        +(fini?'Clore la partie':'Abandonner la partie')+'</button>')
    +'<div class="barre-action">'
      +(fini?'<button class="btn p xl" data-folkquit="1">Retour à la roue</button>'
            :'<button class="btn p xl" data-folkmanche="1"'
             +(tirsPrets(p)?'':' disabled')+'>Noter la manche '
             +(p.manches.length+1)+'</button>')
    +'</div>';
}

/* ---------- les tirages de chaque manche ----------
   Certaines règles visent un joueur (ou une carte) à chaque manche.
   Avant chaque manche, une machine à sous par règle, sans exclusion :
   on peut retomber dessus d'une manche à l'autre.
   p.tirs[k] regroupe les tirages de la manche k+1. */
var TIRS={
  aveugle1:{emo:'\u{1F648}',titre:'L’aveugle',qui:'l’aveugle',phrase:'ne regarde aucune de ses cartes'},
  traitre:{emo:'\u{1F575}️',titre:'Le traître',qui:'le traître',phrase:'est le traître de la manche',secret:true,cache:true,
    carte:'TU ES LE TRAÎTRE',dit:'Choisis ta cible en secret. Si elle gagne la manche, tu prends 10 points.'},
  temoin:{emo:'\u{1F4E2}',titre:'Le témoin',qui:'le témoin',phrase:'annonce la valeur à chasser'},
  enchere:{emo:'\u{1F91D}',titre:'L’enchère',qui:'le seul joueur qui peut faire l’enchère',phrase:'est le seul à pouvoir faire l’enchère',cache:true,
    carte:'L’ENCHÈRE EST À TOI',dit:'Toi seul peux annoncer, avant de piocher : « je finis cette manche sous 15 ». Réussi : −10. Raté : +10.'},
  chrono:{emo:'⏱️',titre:'Le chrono',qui:'le joueur sous chrono',phrase:'joue sous chrono : 10 secondes par tour'},
  domino:{emo:'\u{1F0CF}',titre:'Le domino',qui:'le domino',phrase:'doit coller après chaque collage'},
  russe:{emo:'\u{1F3B0}',titre:'La carte maudite',qui:'la carte maudite',phrase:'est la carte maudite : 20 points pour qui l’a à la fin',carte:true},
  feu:{emo:'\u{1F525}',titre:'Le joueur en feu',qui:'le joueur en feu',phrase:'est en feu : −10 s’il gagne la manche, +5 sinon'},
  duel:{emo:'\u2694\uFE0F',titre:'Le premier duelliste',qui:'le premier duelliste',phrase:'est en duel',paire:'duel2'},
  duel2:{emo:'\u2694\uFE0F',titre:'Le second duelliste',qui:'le second duelliste',phrase:'est en duel',suite:'duel'},
  harissa:{emo:'\u{1F336}\uFE0F',titre:'La carte harissa',qui:'la carte harissa',phrase:'est la carte harissa : elle compte double',carte:true},
  ambianceur:{emo:'\u{1F3A4}',titre:'L’ambianceur',qui:'l’ambianceur',phrase:'commente la manche à voix haute'},
  sultan:{emo:'\u{1F473}',titre:'Le sultan',qui:'le sultan',phrase:'est le sultan : il impose sa loi'},
  melange:{emo:'\u{1F500}',titre:'Le grand mélange',qui:'celui qui mélange',phrase:'mélange ses cartes après les avoir vues'},
  oeil:{emo:'\u{1F9FF}',titre:'Le mauvais œil',qui:'le porteur du mauvais œil',phrase:'porte le mauvais œil',victime:'victime',
    consigne:'Devant tout le monde. Si ta victime finit la manche avec le plus de points, elle en prend 5 de plus.'},
  vendetta:{emo:'\u{1FA78}',titre:'Le vengeur',qui:'le vengeur',phrase:'cherche vengeance',victime:'vcible',
    consigne:'Devant tout le monde. Si tu finis la manche avec moins de points que ta cible, elle en prend 5. Sinon, c’est toi.'},
  miroir:{emo:'\u{1FA9E}',titre:'Le miroir',qui:'le miroir',phrase:'est le miroir : s’il gagne, les autres prennent +3',cache:true,
    carte:'TU ES LE MIROIR',dit:'Si tu gagnes la manche, ton reflet frappe : tous les autres prennent 3 points.'},
  pileface:{emo:'\u{1FA99}',titre:'Pile ou face',qui:'la pièce',phrase:': pile, le gagnant −5 · face, le dernier +5',carte:true,liste:['Pile','Face']},
  quartier:{emo:'\u{1F3D8}\uFE0F',titre:'Le roi du quartier',qui:'le roi du quartier',phrase:'est le roi du quartier : s’il gagne, les autres +5, sinon lui +5'},
  pickpocket:{emo:'\u{1F9E4}',titre:'Le pickpocket',qui:'le pickpocket',phrase:'est le pickpocket : il vole une carte une fois'},
  fantome:{emo:'\u{1F47B}',titre:'Le fantôme',qui:'le fantôme',phrase:'est le fantôme : aucun pouvoir ne le touche'},
  chouchou:{emo:'\u{1F970}',titre:'Le chouchou',qui:'le chouchou',phrase:'est le chouchou : il regarde 3 cartes'},
  puni:{emo:'\u{1F623}',titre:'Le puni',qui:'le puni',phrase:'est puni : il ne regarde qu’une carte'},
  muet:{emo:'\u{1F910}',titre:'Le muet',qui:'le muet',phrase:'est muet : pas un mot, mais il peut coquer'},
  gourmand:{emo:'\u{1F369}',titre:'Le gourmand',qui:'le gourmand',phrase:'est gourmand : il pioche 2 et garde la pire'},
  pacte:{emo:'\u{1F91D}',titre:'Le premier allié',qui:'le premier allié',phrase:'a signé le pacte',paire:'pacte2'},
  pacte2:{emo:'\u{1F91D}',titre:'Le second allié',qui:'le second allié',phrase:'a signé le pacte',suite:'pacte'},
  chantage:{emo:'\u{1F5DD}\uFE0F',titre:'Le chantage',qui:'le maître chanteur',phrase:'fait chanter la table',cache:true,
    carte:'TU AS LE CHANTAGE',dit:'Une fois dans la manche, tu obliges un joueur à te montrer la carte que tu désignes. Garde le secret jusque-là.'},
  de:{emo:'\u{1F3AF}',titre:'Le dé',qui:'le dé',phrase:': le gagnant de la manche enlève deux fois ce nombre',carte:true,liste:['1','2','3','4','5','6'],pe:'\u{1F3B2}'},
  toutourien:{emo:'\u{1F4B0}',titre:'Tout ou rien',qui:'la mise',phrase:': si c’est Double, tous les points de la manche comptent deux fois',carte:true,liste:['Normal','Double'],pe:'\u{1F4B0}'},
  chanson:{emo:'\u{1F3B6}',titre:'Le chanteur',qui:'le chanteur',phrase:'chante à chaque collage'},
  loup:{emo:'\u{1F43A}',titre:'Le loup solitaire',qui:'le loup solitaire',phrase:'est le loup solitaire : aucun accord, −10 s’il gagne seul'},
  dj:{emo:'\u{1F3A7}',titre:'Le DJ',qui:'le DJ',phrase:'est le DJ : il choisit la musique, pas de coq'},
  avocat:{emo:'\u2696\uFE0F',titre:'L’avocat',qui:'l’avocat',phrase:'est l’avocat : il annule un collage une fois'},
  sequestre:{emo:'\u{1F512}',titre:'Le séquestré',qui:'le séquestré',phrase:'est séquestré : ni coller ni être collé'},
  mainsac:{emo:'\u{1F45C}',titre:'Main dans le sac',qui:'celui qui a la main dans le sac',phrase:'joue avec une carte retournée'},
  pigeon:{emo:'\u{1F426}',titre:'Le pigeon',qui:'le pigeon',phrase:'est le pigeon : pénalités doublées, −10 s’il gagne'},
  /* 28 décembre */
  bombe:{emo:'\u{1F4A3}',titre:'La bombe',qui:'celui qui a la bombe',phrase:'a la bombe : il la passe quand il colle, +10 pour celui qui l’a à la fin'},
  jumeaux:{emo:'\u264A',titre:'Le premier jumeau',qui:'le premier jumeau',phrase:'a un jumeau',paire:'jumeaux2'},
  jumeaux2:{emo:'\u264A',titre:'Le second jumeau',qui:'le second jumeau',phrase:'est l’autre jumeau : ils prennent la moyenne de leurs scores',suite:'jumeaux'},
  carteor:{emo:'\u{1F947}',titre:'La carte en or',qui:'la carte en or',phrase:'est la carte en or : elle vaut 0',carte:true},
  garde:{emo:'\u{1F482}',titre:'Le garde du corps',qui:'le garde du corps',phrase:'est le garde du corps : +5 pour lui si son protégé finit dernier',paire:'garde2'},
  garde2:{emo:'\u{1F482}',titre:'Son protégé',qui:'son protégé',phrase:'est le protégé',suite:'garde'},
  coffre:{emo:'\u{1F510}',titre:'Le coffre-fort',qui:'celui qui a le coffre',phrase:'met une de ses cartes au coffre : personne n’y touche'},
  detective:{emo:'\u{1F50E}',titre:'Le détective',qui:'le détective',phrase:'est le détective : une question, une vérité'},
  empoisonne:{emo:'\u{1F381}',titre:'Le cadeau empoisonné',qui:'celui qui fait le cadeau',phrase:'peut donner une carte une fois, et en repioche une'},
  cameleon:{emo:'\u{1F98E}',titre:'Le caméléon',qui:'le caméléon',phrase:'est le caméléon',victime:'cvoisin',demande:'qui est à ta gauche ?',lien:' : il prend le score de ',attente:' · on attend son voisin de gauche',
    consigne:'Touche ton voisin de gauche. À la fin de la manche, tu prendras son score à la place du tien.'},
  mire:{emo:'\u{1F3F9}',titre:'La cible',qui:'la cible',phrase:'est la cible : tous les pouvoirs tombent dessus'},
  tortue:{emo:'\u{1F422}',titre:'La tortue',qui:'la tortue',phrase:'est la tortue : son premier tour saute'},
  mulet:{emo:'\u{1F434}',titre:'Le mulet',qui:'le mulet',phrase:'est le mulet : une carte de plus au départ'},
  menteur:{emo:'\u{1F925}',titre:'Le menteur',qui:'le menteur',phrase:'est le menteur : il annonce ce qu’il jette, vrai ou faux'},
  juge:{emo:'\u{1F528}',titre:'Le juge',qui:'le juge',phrase:'est le juge : il tranche tous les litiges'},
  gaucher:{emo:'\u{1F91A}',titre:'Le gaucher',qui:'celui qui joue de sa mauvaise main',phrase:'joue de sa mauvaise main'},
  zig:{emo:'\u{1F61D}',titre:'Le gros zig',qui:'le gros zig',phrase:'est le gros zig : ni collage, ni accord, erreur = 2 cartes'},
  /* pouvoirs de roue qui désignent quand même quelqu'un avant chaque manche */
  vieuxport:{emo:'\u2693',titre:'Le pêcheur',qui:'le pêcheur du Vieux-Port',phrase:'est le pêcheur : il peut fouiller la défausse une fois',chaque:true},
  dedomm:{emo:'\u{1FA79}',titre:'Le dédommagement',qui:'le joueur dédommagé',phrase:'est dédommagé : si un pouvoir le vise, il regarde une de ses cartes',chaque:true},
  baraka:{emo:'\u{1FAAC}',titre:'La baraka',qui:'le joueur béni',phrase:'a la baraka : il peut annuler un pouvoir',cache:true,
    carte:'TU AS LA BARAKA',dit:'Une fois dans la manche, tu peux annuler un pouvoir lancé contre toi : valet, dame noire, roi noir ou étoile.'}
};
var CARTES_MAUDITES=['As','2','3','4','5','6','7','8','9','10','Valet','Dame','Roi','Joker','Étoile'];
var rdOuvert=false, rdRes=null;   /* roue lancée en pleine partie */
/* pouvoirs que la roue peut encore ajouter en pleine partie */
function roueDirectDispo(p){
  var act=reglesManche(p);
  return ROUE.map(function(r,i){ return i; }).filter(function(i){
    var c=ROUE[i].cle; return c!=='chaos'&&act.indexOf(c)<0&&compatible(c,act)&&utileEnJeu(c,p); });
}
function blocRoueDirect(p){
  if(p.fait||chaosAttend(p)) return '';
  var chaos=chaosEnJeu(p), aj=(p.ajouts||[]);
  var btn='<button class="btn-chaos rd" data-rd-ouvrir="1"><span class="bc-e">\u{1F3A1}</span>'
    +'<span class="bc-t"><b>Lancer la roue des pouvoirs</b><small>'
    +(aj.length?aj.length+' pouvoir'+(aj.length>1?'s':'')+' ajouté'+(aj.length>1?'s':'')+' en cours de partie':'N’importe quand, même en pleine manche')
    +'</small></span><span class="rd-go">\u203A</span></button>';
  if(!rdOuvert||fenFermee.rd) return btn;
  var contenu;
  if(rdRes){
    var r=regleDe(rdRes);
    contenu='<div class="eyebrow">\u{1F3A1} La roue a parlé</div>'
      +'<div class="folk-res"><div class="fcarte" style="--c:'+r.c+'"><div class="fcton">Ajouté '+(chaos?'pour cette manche':'à la partie')+'</div>'
      +'<div class="fcemo">'+r.emo+'</div><div class="fcnom">'+esc(r.nom)+'</div>'
      +'<p class="fcregle">'+esc(r.regle)+'</p><p class="fceffet">'+esc(r.effet)+'</p></div></div>'
      +'<div class="duo" style="margin-top:12px"><button class="btn" data-rd-annule="1">↻ Retirer et relancer</button>'
      +'<button class="btn p" data-rd-fin="1">C’est parti</button></div>';
  } else {
    var n=roueDirectDispo(p).length;
    contenu='<div class="eyebrow">\u{1F3A1} En pleine partie · manche '+(p.manches.length+1)+'</div>'
      +'<h2 style="margin:2px 0 6px">Un nouveau pouvoir entre en jeu</h2>'
      +'<p class="aide" style="text-align:center;margin:0 0 12px">Le pouvoir tiré s’ajoute '
      +(chaos?'à cette manche (chaos total : la roue repart de zéro à la manche suivante)':'à la partie, tout de suite et jusqu’à la fin')
      +'. Elle ne peut pas tomber sur un pouvoir déjà en jeu ('+n+' possibles).</p>'
      +roueSVG(chaosAngle,null)
      +'<button class="btn-tourner" data-rd-tourner="1"'+((tirAnim||!n)?' disabled':'')+'>TOURNER</button>';
  }
  return btn+fenetreTirage(contenu,'rd');
}
var relRoue=null;   /* le pouvoir de roue qu'on est en train de remplacer (chaos) */
var tirAnim=false, trPhase=null;   /* trPhase : le traître devant l'écran ({phase, choix}) */
function rangeeCarte(v,cls){
  var court=v==='Étoile'?'★':v==='Joker'?'\u{1F0CF}':(/^\d/.test(v)?v:v.charAt(0));
  return '<div class="sl-r'+(cls?' '+cls:'')+'" style="--c:#FFD23F">'
    +'<span class="sl-mc'+(v==='Étoile'?' et':'')+'">'+court+'</span><span>'+esc(v)+'</span></div>';
}
function tirsActifs(p){
  if(!p||!p.regles) return [];
  if(p.aveugles&&!p.tirs){ p.tirs=p.aveugles.map(function(id){ return id?{aveugle1:id}:{}; }); delete p.aveugles; }
  var ks=[];
  pouvoirsManche(p).forEach(function(c){ if(TIRS[c]&&!TIRS[c].suite){ ks.push(c); if(TIRS[c].paire) ks.push(TIRS[c].paire); } });
  /* pouvoirs de partie qui désignent un joueur à chaque manche (Vieux-Port, pouvoirs maison) */
  reglesManche(p).forEach(function(c){ if(TIRS[c]&&TIRS[c].chaque&&ks.indexOf(c)<0) ks.push(c); });
  /* pouvoirs de partie tirés une seule fois (Madara) */
  reglesManche(p).forEach(function(c){ if(TIRS[c]&&TIRS[c].unique&&!tirUnique(p,c,true)) ks.push(c); });
  return ks;
}
function tirUnique(p,c,avant){
  var n=p.manches.length, r=null;
  (p.tirs||[]).forEach(function(t,i){ if(!r&&t&&t[c]&&(!avant||i<n)) r=t[c]; });
  return r;
}
function tirsDe(p){ return ((p.tirs||[])[p.manches.length])||{}; }
function tirsPrets(p){
  if(p.fait) return true;
  if(fruitsAttendent(p)) return false;
  if(rolesAttendent(p)) return false;
  return tirsPouvoirsPrets(p);
}
/* les tirages des pouvoirs de manche seuls (sans les rôles secrets) */
function tirsPouvoirsPrets(p){
  if(p.fait) return true;
  if(chaosAttend(p)) return false;
  var t=tirsDe(p);
  return tirsActifs(p).every(function(k){ return t[k]&&(!TIRS[k].secret||t.cible)&&(!TIRS[k].victime||t[TIRS[k].victime]); });
}
var PAS_MEME=[['aveugle1','chouchou','puni','melange','mainsac'],['muet','ambianceur'],['muet','chanson'],['muet','temoin'],['muet','sultan'],['sequestre','chanson'],['sequestre','avocat'],
  ['bombe','sequestre','zig'],['zig','chanson'],['zig','pacte','pacte2'],['mire','fantome'],['muet','menteur'],['muet','detective'],['jumeaux','jumeaux2','cameleon']];
function candidatsTir(p,k){
  if(TIRS[k].liste) return TIRS[k].liste;
  if(TIRS[k].carte===true) return CARTES_MAUDITES;
  var l=encoreEnJeu(p,D.limite);
  var t=tirsDe(p); if(TIRS[k].suite){ var a=t[TIRS[k].suite]; l=l.filter(function(id){ return id!==a; }); }
  /* « regarde 3 cartes » et « n'en regarde aucune » ne tombent jamais sur la même personne */
  var autres=PAS_MEME.filter(function(g){ return g.indexOf(k)>=0; }).reduce(function(x,g){ return x.concat(g); },[]).filter(function(c){ return c!==k&&t[c]; }).map(function(c){ return t[c]; });
  var libres=l.filter(function(id){ return autres.indexOf(id)<0; }); return libres.length?libres:l;
}
/* Équilibrage : plus un joueur a déjà eu un rôle (cette partie, et un peu les
   parties récentes), moins il a de chances de l'avoir encore. Celui qui l'avait
   à la manche d'avant est fortement freiné. */
function cleTir(k){ return (TIRS[k]&&TIRS[k].suite)||k; }
function poidsJoueurTir(p,k,id){
  var c=0, n=p.manches.length, base=cleTir(k), deux=TIRS[base]&&TIRS[base].paire, memes=function(t){ return t&&(t[base]===id||(deux&&t[deux]===id)); };
  (p.tirs||[]).forEach(function(t,i){ if(i<n&&memes(t)) c+=(i===n-1?3:1); });
  var j=joueur(D,id), nom=j?j.nom:null, F=folkloreEtat();
  if(nom) (F.historique||[]).slice(-6).forEach(function(h){ (h.tirs||[]).forEach(function(t){
    if(t&&(t[base]===nom||(deux&&t[deux]===nom))) c+=0.5; }); });
  return 1/Math.pow(1+c,2);
}
function tirerJoueur(p,k,liste){
  if(TIRS[k].liste) return auHasard(liste);
  if(TIRS[k].carte===true){ var ca=tirerDuSac('cartes',liste); sortirDuSac('cartes',ca); return ca; }   /* la carte maudite, la harissa, la carte en or : pas la même deux fois de suite */
  return auHasardPondere(liste,function(id){ return poidsJoueurTir(p,k,id); });
}
/* ---------- LE TIRAGE QUI SE SOUVIENT ----------
   Wass, 28 décembre : « souvent les mêmes choses reviennent en folklore ». L'ancien sac comptait les sorties :
   les pouvoirs ajoutés entraient avec trop de retard, et une partie entière ne tirait que ceux-là.
   F.attente garde maintenant, pour chaque pouvoir, combien de tirages il a passés sans sortir alors qu'il le
   pouvait. On tire au hasard dans le tiers qui attend depuis le plus longtemps : ce qui vient de sortir ne
   revient pas de sitôt, même d'une partie à l'autre, et ce qui ne sort qu'à certains moments (la valse, le derby)
   ne prend pas d'avance. Une mémoire pour la roue, une pour la machine, une pour les fruits, une pour les cartes.
   Les trois fonctions coqSac… sont dans coqmoteur.js : la partie en ligne tire de la même façon. */
/* ceux qui parlent du classement : ils ne sortent jamais quand tout le monde est à zéro */
var PAS_AU_DEPART=['derby','boulet','maintendue'];
function clesSac(g){ return g==='cartes'?CARTES_MAUDITES:(g==='roue'?ROUE:g==='manche'?MANCHE:FRUITS).map(function(x){ return x.cle; }); }
function pvTires(t){ return !t?[]:(t.pouvoirs&&t.pouvoirs.length?t.pouvoirs:(t.pouvoir?[t.pouvoir]:[])); }
var SAC_L={};   /* ceux qui pouvaient sortir au dernier tirage : eux seuls ont attendu un tour de plus */
function attenteDe(g){
  var F=folkloreEtat(), L=clesSac(g), a, l; if(!F.attente) F.attente={};
  if(!F.attente[g]){ /* première fois : on relit les dernières parties, dans l'ordre */
    a=F.attente[g]={}; l=[];
    (F.historique||[]).slice(-9).concat(F.partie&&!F.partie.fait?[F.partie]:[]).forEach(function(h){
      if(g==='fruits'){ (h.fruits||[]).forEach(function(f){ l.push(f.cle); }); return; }
      if(g==='cartes'){ (h.tirs||[]).forEach(function(t){ if(t) ['russe','harissa','carteor'].forEach(function(k){ if(t[k]) l.push(t[k]); }); }); return; }
      l=l.concat(h.regles||[]); (h.tirs||[]).forEach(function(t){ l=l.concat(t&&Array.isArray(t.roue)?t.roue:[],pvTires(t)); }); });
    l=l.filter(function(c){ return L.indexOf(c)>=0; });
    coqMelanger(L.slice()).forEach(function(c,i){ var k=l.lastIndexOf(c); a[c]=k<0?l.length+i:l.length-1-k; }); delete F.sac; }
  return coqSacCaler(F.attente[g],L);
}
function tirerDuSac(g,liste){ if(!liste.length) return null; SAC_L[g]=liste.slice(); return coqSacTirer(attenteDe(g),liste); }
function sortirDuSac(g,c){ var a=attenteDe(g), l=SAC_L[g]; if(a[c]===undefined) return; coqSacSortir(a,l&&l.indexOf(c)>=0?l:[],c); SAC_L[g]=null; }
/* un pouvoir qui ne sert plus à rien à ce moment de la partie ne sort pas */
function utileEnJeu(c,p){
  if(PAS_AU_DEPART.indexOf(c)>=0&&!(p&&p.manches.length)) return false; /* jamais au départ : tout le monde est à zéro (Wass, 28 décembre) */
  if(!p) return true; if(c==='valse') return !p.manches.length; /* elle ne marche qu'à la manche 1 */
  if(c==='echange'&&(p.fruits||[]).some(function(f){ return f.cle==='sube'&&(f.util||0)<2; })) return false; /* la Banane glissante oblige à jeter, la Pioche imposée l'interdit */
  if(['pacte','derby','jumeaux','garde','maintendue'].indexOf(c)>=0) return encoreEnJeu(p,D.limite).length>2; return true;
}
/* la roue : un pouvoir de partie compatible avec ceux déjà là (exclu : celui qu'on vient de refuser) */
function tirerRoueUne(deja,exclu,p){
  var l=clesSac('roue').filter(function(c){ return c!==exclu&&!(c==='chaos'&&(p||chaosForce(folkloreEtat())))&&compatible(c,deja)&&utileEnJeu(c,p); });
  return tirerDuSac('roue',l);
}
/* la machine : pareil parmi une liste déjà filtrée */
function tirerMachineUne(liste,exclu){ var l=liste.filter(function(c){ return c!==exclu; }); return tirerDuSac('manche',l.length?l:liste); }
function nomTir(k,v){ return TIRS[k].carte===true?v:joueur(D,v).nom; }
function rangeePiece(v,cls){
  return '<div class="sl-r pv'+(cls?' '+cls:'')+'" style="--c:#FFD23F"><span class="sl-pe">\u{1FA99}</span><span>'+esc(v)+'</span></div>';
}
function rendreTir(k){
  if(TIRS[k].pe) return function(v,cls){ return '<div class="sl-r pv'+(cls?' '+cls:'')+'" style="--c:#FFD23F"><span class="sl-pe">'+TIRS[k].pe+'</span><span>'+esc(v)+'</span></div>'; };
  return TIRS[k].liste?rangeePiece:(TIRS[k].carte===true?rangeeCarte:null); }
/* le chaos total : à partir de la manche 2, le pouvoir de manche est retiré au sort */
function chaosEnJeu(p){ return p.regles.indexOf('chaos')>=0&&p.manches.length>0; }
/* autant de pouvoirs de machine à chaque manche qu'au départ */
function nbMachineChaos(p){ return p.sansMachine?0:Math.max(1,p.regles.filter(function(c){ var r=regleDe(c); return r&&r.cat==='manche'; }).length); }
function chaosAttend(p){ var t=tirsDe(p); return !p.fait&&chaosEnJeu(p)&&(!t.roue||pvTires(t).length<nbMachineChaos(p)); }
function indexRoue(c){ for(var i=0;i<ROUE.length;i++) if(ROUE[i].cle===c) return i; return -1; }
/* un pouvoir s'en va : on oublie seulement ce qui avait été tiré pour lui */
function oublierTirage(t,c){ var T=TIRS[c]; delete t[c]; if(T){ if(T.paire) delete t[T.paire]; if(T.victime) delete t[T.victime]; } if(c==='traitre'){ delete t.cible; trPhase=null; } }
/* en chaos, les pouvoirs de la roue sont eux aussi retirés à chaque manche */
function reglesManche(p){
  if(!chaosEnJeu(p)) return p.regles;
  var t=tirsDe(p);
  /* le pouvoir de manche de départ part : seul celui tiré pour cette manche compte */
  return ['chaos'].concat(t.roue||[]).concat(pvTires(t));
}
function roueDepart(p){ return p.regles.filter(function(c){ var r=regleDe(c); return r&&r.cat!=='manche'&&c!=='chaos'; }); }
function nbRoueChaos(p){ return Math.max(1,roueDepart(p).length); }
function roueAvant(p){
  var i=p.manches.length-1;
  while(i>=1){ var t=(p.tirs||[])[i]; if(t&&t.roue) return t.roue; i--; }
  return roueDepart(p);
}
var chaosAngle=0;
function tournerVers(gagnante,fin){
  var n=ROUE.length, pas=360/n, base=chaosAngle, tours=4+Math.floor(Math.random()*3);
  var cible=base+tours*360+((((360-(gagnante*pas+pas/2))-(base%360))%360)+360)%360;
  chaosAngle=cible;
  var el=document.getElementById('roue'), boite=document.getElementById('roueboite');
  if(boite){ boite.classList.remove('secoue'); boite.classList.add('elance'); }
  if(el){ el.setAttribute('class','roue-svg recule'); el.style.transform='rotate('+(base-15)+'deg)'; }
  vibrer('roue');
  if(sonOk){ var tt=340, pp=55;
    for(var k=0;k<42&&tt<dureeRoue()-100;k++){ (function(d){ setTimeout(function(){ jouerSon('roueTick'); },d); })(tt); tt+=pp; pp*=1.085; } }
  setTimeout(function(){ var e2=document.getElementById('roue');
    if(e2){ e2.setAttribute('class','roue-svg lance'); e2.style.transform='rotate('+cible+'deg)'; } },delaiRoue());
  setTimeout(function(){
    var b2=document.getElementById('roueboite'), fl=document.getElementById('roueflash');
    if(b2){ b2.classList.remove('elance'); b2.classList.add('secoue'); }
    if(fl) fl.setAttribute('class','roue-flash eclate');
    retour('roueFin'); fin();
  },dureeRoue());
}
function tirerRoueChaos(p){
  var avant=roueAvant(p), n=nbRoueChaos(p), pris=[];
  for(var k=0;k<n;k++){
    var l=clesSac('roue').filter(function(c){ return c!=='chaos'&&compatible(c,pris)&&utileEnJeu(c,p); });
    var neufs=l.filter(function(c){ return avant.indexOf(c)<0; });
    var g=tirerDuSac('roue',neufs.length?neufs:l); if(g){ pris.push(g); sortirDuSac('roue',g); }
  }
  return pris;
}
function pouvoirsManche(p){
  if(chaosEnJeu(p)) return pvTires(tirsDe(p));
  return p.regles.filter(function(c){ var r=regleDe(c); return r&&r.cat==='manche'; });
}
function pouvoirsChaos(p){
  var la=reglesManche(p); return clesSac('manche').filter(function(c){ return compatible(c,la)&&utileEnJeu(c,p); });
}

function blocTirs(p){
  if(p.fait) return '';
  var n=p.manches.length+1, t=tirsDe(p);
  if(chaosAttend(p)){
    var nR=nbRoueChaos(p), puce=function(c){ var q=regleDe(c);
      return '<div class="tr-chip" style="--c:'+q.c+'"><span class="tr-e">'+q.emo+'</span>'
        +'<span class="tr-t"><b>'+esc(q.nom)+'</b> · '+esc(q.court)+'</span></div>'; };
    if(!t.roue){
      var av0=roueAvant(p);
      return bloc('<div class="eyebrow">\u{1F3B2} Chaos total · manche '+n+'</div>'
        +'<h2 style="margin:2px 0 6px">La roue tourne à nouveau</h2>'
        +'<p class="aide" style="text-align:center;margin:0 0 12px">Elle tire '+nR+' pouvoir'+(nR>1?'s':'')
        +' de partie pour cette manche, différent'+(nR>1?'s':'')+' de la manche d’avant'
        +(av0.length?' ('+av0.map(function(c){ return regleDe(c).emo+' '+esc(regleDe(c).nom); }).join(', ')+')':'')+'.</p>'
        +roueSVG(chaosAngle,null)
        +'<button class="btn-tourner" data-chaos-roue="1"'+(tirAnim?' disabled':'')+'>TOURNER</button>','tirage');
    }
    var lp=pouvoirsChaos(p), nM=nbMachineChaos(p), dejaM=pvTires(t);
    return bloc('<div class="eyebrow">\u{1F3B2} Chaos total · manche '+n+'</div>'
      +'<div class="tr-chips">'+t.roue.concat(dejaM).map(puce).join('')+'</div>'
      +'<h2 style="margin:12px 0 12px">Le pouvoir de cette manche'+(nM>1?' <small>('+(dejaM.length+1)+' sur '+nM+')</small>':'')+'</h2>'
      +fenetreRepos(lp,rangeePouvoir)
      +'<div class="tqui">Tirage parmi <b>'+lp.length+' pouvoirs</b></div>'
      +'<button class="btn p xl" data-tir-pouvoir="1"'+(tirAnim?' disabled':'')+'>\u{1F3B0} Tirer le pouvoir de la manche</button>','tirage');
  }
  var ks=tirsActifs(p), duo=duoDerby(p), clas=quiClassement(p); if(!ks.length&&!chaosEnJeu(p)&&!duo.length&&!clas.length) return '';
  var faits=ks.filter(function(k){ return t[k]; }).map(function(k){
    var d=TIRS[k], v=t[k], c=(d.carte===true||d.liste)?'#FFD23F':(d.cache?'#9B5CFF':joueur(D,v).couleur);
    if(d.cache) return '<div class="tr-chip" style="--c:'+c+'"><span class="tr-e">'+d.emo+'</span>'
      +'<span class="tr-t"><b>'+esc(d.titre)+'</b> distribué en secret \u{1F910}</span>'
      +'<button class="tr-re" data-tir-relance="'+k+'" aria-label="Redistribuer">\u21BB</button></div>';
    var plus=(d.secret&&t.cible)?' · a choisi sa cible \u{1F910}':(d.secret?' · doit choisir sa cible':'');
    if(d.victime) plus=t[d.victime]?(d.lien||' · vise ')+esc(joueur(D,t[d.victime]).nom):d.attente||' · doit choisir sa cible';
    return '<div class="tr-chip" style="--c:'+c+'"><span class="tr-e">'+d.emo+'</span>'
      +'<span class="tr-t"><b>'+esc(nomTir(k,v))+'</b> '+esc(d.phrase)+plus+'</span>'
      +'<button class="tr-re" data-tir-relance="'+k+'" aria-label="Retirer au sort">↻</button></div>';
  }).join('');
  if(duo.length) faits+='<div class="tr-chip" style="--c:#4D7CFF"><span class="tr-e">\u{1F3DF}\uFE0F</span><span class="tr-t">En derby : <b>'+duo.map(function(id){ return esc(joueur(D,id).nom); }).join('</b>, <b>')+'</b></span></div>';
  clas.forEach(function(x){ var q=regleDe(x.k); faits+='<div class="tr-chip" style="--c:'+q.c+'"><span class="tr-e">'+q.emo+'</span><span class="tr-t"><b>'+esc(q.nom)+'</b> · '+esc(x.t)+'</span></div>'; });
  var prochain=ks.filter(function(k){ return !t[k]; })[0], corps='';
  if(t.traitre&&!t.cible) prochain=null;
  var kv=ks.filter(function(k){ return TIRS[k].victime&&t[k]&&!t[TIRS[k].victime]; })[0];
  if(kv) prochain=null;
  if(prochain&&TIRS[prochain].cache){
    var dc=TIRS[prochain], rg=ks.indexOf(prochain)+1;
    corps='<div class="tr-h">'+(ks.length>1?'<span>Tirage '+rg+' sur '+ks.length+'</span>':'')
      +'<b>'+dc.emo+' '+esc(dc.titre)+'</b></div>'
      +'<p class="aide" style="text-align:center;margin:0 0 12px">Pouvoir secret : chacun pioche une carte à l’abri des regards. '
      +'Une seule cache '+esc(dc.titre.toLowerCase())+'. Personne ne saura qui l’a.</p>'
      +'<button class="btn p xl" data-tir-cache="'+prochain+'">\u{1F0CF} Distribuer les cartes</button>';
  } else if(prochain){
    var d=TIRS[prochain], liste=candidatsTir(p,prochain), rang=ks.indexOf(prochain)+1;
    corps='<div class="tr-h">'+(ks.length>1?'<span>Tirage '+rang+' sur '+ks.length+'</span>':'')
      +'<b>'+d.emo+' '+esc(d.titre)+'</b></div>'
      +fenetreRepos(liste,rendreTir(prochain))
      +'<div class="tqui">'+(d.carte===true?'Tirage parmi les <b>15 valeurs</b> du paquet'
        :'Tirage parmi <b>'+liste.length+' joueurs</b>, tout le monde est dedans'
          +'<br><small>⚖️ Équilibré : qui l’a déjà eu a moins de chances</small>')+'</div>'
      +'<button class="btn p xl" data-tir-lancer="'+prochain+'"'+(tirAnim?' disabled':'')+'>'
      +'\u{1F3B0} Tirer '+esc(d.qui)+'</button>';
  } else if(kv){
    var po=joueur(D,t[kv]);
    var vics=encoreEnJeu(p,D.limite).filter(function(id){ return id!==po.id; }).map(function(id){
      var a=joueur(D,id);
      return '<button class="pr-cible" data-oeil-vic="'+id+'" data-vic-champ="'+TIRS[kv].victime+'" style="--c:'+a.couleur+'">'
        +av(a,38)+'<span class="prc-n">'+esc(a.nom)+'</span></button>';
    }).join('');
    corps='<div class="tr-secret"><div class="pr-qui" style="--c:'+po.couleur+'">'+av(po,34)
      +'<span>'+esc(po.nom)+', '+(TIRS[kv].demande||'choisis ta '+(kv==='oeil'?'victime':'cible'))+'</span></div>'
      +'<p class="pr-texte">'+esc(TIRS[kv].consigne)+'</p>'
      +'<div class="pr-cibles">'+vics+'</div></div>';
  } else if(t.traitre&&!t.cible){
    var tr=joueur(D,t.traitre);
    if(!trPhase||trPhase.phase!=='vote'){
      corps='<div class="tr-secret"><div class="pr-cadenas">\u{1F910}</div>'
        +'<div class="pr-passe">Passe le téléphone à</div>'
        +'<div class="pr-nom" style="color:'+tr.couleur+'">'+esc(tr.nom)+'</div>'
        +'<p class="pr-texte">Les autres ne regardent pas : il choisit sa cible en secret.</p>'
        +'<button class="btn p xl" data-tr-moi="1">C’est moi, '+esc(tr.nom)+'</button></div>';
    } else {
      var cibles=encoreEnJeu(p,D.limite).filter(function(id){ return id!==tr.id; }).map(function(id){
        var a=joueur(D,id), on=trPhase.choix===id;
        return '<button class="pr-cible'+(on?' on':'')+'" data-tr-cible="'+id+'" style="--c:'+a.couleur+'">'
          +av(a,38)+'<span class="prc-n">'+esc(a.nom)+'</span></button>';
      }).join('');
      corps='<div class="tr-secret"><div class="pr-qui" style="--c:'+tr.couleur+'">'+av(tr,34)
        +'<span>'+esc(tr.nom)+', choisis ta cible</span></div>'
        +'<p class="pr-texte">Si elle gagne la manche, tu prends 10 points. Personne ne verra ton choix.</p>'
        +'<div class="pr-cibles">'+cibles+'</div>'
        +'<button class="btn p xl" data-tr-valide="1"'+(trPhase.choix?'':' disabled')+'>Valider et masquer</button></div>';
    }
  } else if(ks.filter(function(k){ return !t[k]; }).length){
    corps='';
  } else {
    corps='<div class="tr-pret">✅ Tout est tiré. À vous de jouer la manche '+n+'.</div>';
  }
  /* chaque pouvoir a son ↻ : on ne relance que celui-là, tous les autres restent */
  var chip=chaosEnJeu(p)&&t.roue?(function(){
    return t.roue.map(function(c){ var q=regleDe(c); return '<div class="tr-chip" style="--c:'+q.c+'"><span class="tr-e">'+q.emo+'</span>'
        +'<span class="tr-t">Roue : <b>'+esc(q.nom)+'</b> · '+esc(q.court)+'</span><button class="tr-re" data-roue-relance="'+c+'" aria-label="Relancer seulement '+esc(q.nom)+'">\u21BB</button></div>'; }).join('')
      +pvTires(t).map(function(c){ var q=regleDe(c); return '<div class="tr-chip" style="--c:'+q.c+'"><span class="tr-e">'+q.emo+'</span>'
        +'<span class="tr-t">Machine : <b>'+esc(q.nom)+'</b> · '+esc(q.court)+'</span><button class="tr-re" data-pv-relance="'+c+'" aria-label="Relancer seulement '+esc(q.nom)+'">\u21BB</button></div>'; }).join(''); })():'';
  var aCache=ks.some(function(k){ return TIRS[k].cache&&t[k]; });
  return bloc('<div class="eyebrow">Tirages de la manche '+n+'</div>'
    +((faits||chip)?'<div class="tr-chips">'+chip+faits+'</div>':'')+corps
    +(chip&&corps?'<p class="aide tr-aide">Un pouvoir ne plaît pas ? Touche son \u21BB : lui seul est relancé.</p>':'')
    +(aCache?'<button class="btn" style="width:100%;margin-top:12px" data-revoir-pouvoir="1">\u{1F512} Revoir ma carte de pouvoir</button>':''),'tirage');
}
function lancerPouvoirCache(k){
  var p=folkloreEtat().partie; if(!p) return;
  var act=encoreEnJeu(p,D.limite), n=p.manches.length;
  prepa={etapes:[{prep:'pouvoir',cle:k,manche:n+1}],i:0,joueurs:act.slice(),
    phase:'intro',qui:0,choix:null,secret:{},fini:function(s){
      var q=folkloreEtat().partie; if(!q) return;
      q.tirs=q.tirs||[]; var t=q.tirs[n]=q.tirs[n]||{};
      t[k]=s.qui; if(k==='traitre') t.cible=s.cible;
      sauver(); render(); retour('badge');
    }};
  retour('choix'); render(); if(window.scrollTo) window.scrollTo(0,0);
}
function ouvrirRevoirPouvoir(){
  var p=folkloreEtat().partie; if(!p) return;
  var t=tirsDe(p), ks=tirsActifs(p).filter(function(k){ return TIRS[k].cache&&t[k]; });
  if(!ks.length) return;
  var dessiner=function(qui,montre){
    var corps;
    if(!qui){
      corps='<h2>Revoir ma carte</h2><p class="aide" style="margin-bottom:12px">Touche ton nom. Les autres détournent les yeux.</p>'
        +'<div class="pr-cibles">'+encoreEnJeu(p,D.limite).map(function(id){ var a=joueur(D,id);
          return '<button class="pr-cible" data-rp-qui="'+id+'" style="--c:'+a.couleur+'">'+av(a,34)
            +'<span class="prc-n">'+esc(a.nom)+'</span></button>'; }).join('')+'</div>';
    } else if(!montre){
      var a=joueur(D,qui);
      corps='<div class="pr masque" style="padding:10px 0"><div class="pr-cadenas">\u{1F910}</div>'
        +'<div class="pr-nom" style="color:'+a.couleur+'">'+esc(a.nom)+'</div>'
        +'<p class="pr-texte">Seul '+esc(a.nom)+' regarde.</p>'
        +'<button class="btn p xl" style="width:100%;margin-top:14px" data-rp-voir="1">Afficher ma carte</button></div>';
    } else {
      var a2=ks.filter(function(k){ return t[k]===qui; });
      corps=a2.length?a2.map(function(k){ return cartePouvoirHTML(k,k==='traitre'?t.cible:null); }).join('')
        :cartePouvoirHTML(null);
    }
    $('#modale').innerHTML='<div class="ov" id="ov"><div class="feuille"><div class="poignee"></div>'+corps
      +'<div class="pied"><button class="btn" data-fermer="1">'+(montre?'Je cache':'Fermer')+'</button></div></div></div>';
    var ov=$('#ov'); if(ov&&ov.addEventListener) ov.addEventListener('click',function(e){ if(e.target.id==='ov') fermerModale(); });
    var bf=$('[data-fermer]'); if(bf) bf.onclick=fermerModale;
    $$('[data-rp-qui]').forEach(function(b){ b.onclick=function(){ dessiner(b.getAttribute('data-rp-qui'),false); }; });
    var bv=$('[data-rp-voir]'); if(bv) bv.onclick=function(){ dessiner(qui,true); };
  };
  dessiner(null,false);
}
function brancherRetirer(){
  $$('[data-retirer-joueur]').forEach(function(b){ b.onclick=function(){ retour('clic'); ouvrirRetirerJoueur(b.getAttribute('data-retirer-joueur')); }; });
}
function brancherTirs(){
  brancherRetirer();
  var bfp=$('[data-fruits-pioche]'); if(bfp) bfp.onclick=function(){ retour('clic'); piocheFruits(0); };
  $$('[data-fruit-perso]').forEach(function(b){ b.onclick=function(){ retour('clic'); fruitPerso(b.getAttribute('data-fruit-perso')); }; });
  $$('[data-tir-cache]').forEach(function(b){ b.onclick=function(){ lancerPouvoirCache(b.getAttribute('data-tir-cache')); }; });
  var brp=$('[data-revoir-pouvoir]'); if(brp) brp.onclick=ouvrirRevoirPouvoir;
  $$('[data-rd-ouvrir]').forEach(function(b){ b.onclick=function(){
    rdOuvert=true; rdRes=null; delete fenFermee.rd; retour('clic'); render(); }; });
  var brd=$('[data-rd-tourner]');
  if(brd) brd.onclick=function(){
    var p=folkloreEtat().partie; if(!p||tirAnim) return;
    var dispo=roueDirectDispo(p); if(!dispo.length) return;
    var cl=tirerDuSac('roue',dispo.map(function(i){ return ROUE[i].cle; })), idx=indexRoue(cl);
    tirAnim=true; brd.disabled=true; retour('choix');
    tournerVers(idx,function(){
      setTimeout(function(){
        tirAnim=false;
        var q=folkloreEtat().partie; if(!q) return;
        var g=cl; sortirDuSac('roue',g);
        if(chaosEnJeu(q)){ q.tirs=q.tirs||[]; var t=q.tirs[q.manches.length]=q.tirs[q.manches.length]||{}; t.roue=(t.roue||[]).concat(g); }
        else q.regles.push(g);
        q.ajouts=(q.ajouts||[]).concat({cle:g,manche:q.manches.length+1,chaos:chaosEnJeu(q)});
        rdRes=g; sauver(); var r=regleDe(g); toast(r.emo+'  '+r.nom+' entre en jeu','ok'); render();
      },700);
    });
  };
  $$('[data-rd-fin]').forEach(function(b){ b.onclick=function(){ rdOuvert=false; rdRes=null; retour('clic'); render(); }; });
  $$('[data-rd-annule]').forEach(function(b){ b.onclick=function(){
    var q=folkloreEtat().partie, g=rdRes; if(!q||!g) return;
    var t=(q.tirs||[])[q.manches.length]; if(t&&TIRS[g]&&TIRS[g].chaque) delete t[g];
    if(t&&t.roue&&t.roue.indexOf(g)>=0&&chaosEnJeu(q)) t.roue=t.roue.filter(function(c){ return c!==g; });
    else { var i=q.regles.lastIndexOf(g); if(i>=0) q.regles.splice(i,1); }
    q.ajouts=(q.ajouts||[]).filter(function(a,i,l){ return !(i===l.length-1&&a.cle===g); });
    rdRes=null; sauver(); toast('Pouvoir annulé'); render(); }; });
  var bcr=$('[data-chaos-roue]');
  if(bcr) bcr.onclick=function(){
    var p=folkloreEtat().partie; if(!p||tirAnim) return;
    var liste=tirerRoueChaos(p), i=0;
    tirAnim=true; bcr.disabled=true; retour('choix');
    (function suivant(){
      if(i>=liste.length){
        tirAnim=false;
        var q=folkloreEtat().partie; if(!q) return;
        q.tirs=q.tirs||[]; var t=q.tirs[q.manches.length]=q.tirs[q.manches.length]||{};
        t.roue=liste; sauver(); render(); return;
      }
      var cle=liste[i], idx=-1; ROUE.forEach(function(r,k){ if(r.cle===cle) idx=k; });
      tournerVers(idx,function(){
        var r=regleDe(cle); toast(r.emo+'  '+r.nom,'ok'); i++;
        setTimeout(suivant,i<liste.length?900:1300);
      });
    })();
  };
  var bp=$('[data-tir-pouvoir]');
  if(bp) bp.onclick=function(){
    var p=folkloreEtat().partie; if(!p||tirAnim) return;
    p.tirs=p.tirs||[]; var t0=p.tirs[p.manches.length]=p.tirs[p.manches.length]||{};
    if(!t0.roue){ t0.roue=tirerRoueChaos(p); sauver(); }
    var liste=pouvoirsChaos(p), g=tirerMachineUne(liste,t0.exclu); if(!g) return;
    tirAnim=true; bp.disabled=true; retour('choix');
    animerTirage(liste,g,function(){
      tirAnim=false;
      var q=folkloreEtat().partie; if(!q) return;
      q.tirs=q.tirs||[]; var t=q.tirs[q.manches.length]=q.tirs[q.manches.length]||{};
      t.pouvoirs=pvTires(t).concat([g]); t.pouvoir=t.pouvoirs[0]; delete t.exclu; sortirDuSac('manche',g); sauver(); render(); retour('roueFin');
      var r=regleDe(g); toast(r.emo+'  '+r.nom,'ok');
      /* un seul clic suffit : la machine enchaîne jusqu'au nombre choisi */
      if(chaosAttend(q)) setTimeout(function(){ var b=$('[data-tir-pouvoir]'); if(b&&!tirAnim) b.click(); },rapide()?500:1000);
    },rangeePouvoir);
  };
  var brr=$('[data-revoir-role]');
  if(brr) brr.onclick=ouvrirRevoirRole;
  var brv=$('[data-reveler]');
  if(brv) brv.onclick=function(){ confirmer='reveler'; retour('clic'); render(); };
  var brvo=$('[data-reveler-ok]');
  if(brvo) brvo.onclick=function(){
    var p=folkloreEtat().partie; if(!p||!p.secret) return;
    var der=rolesDerniere(p); if(!der) return;
    der.revele=true; confirmer=null; sauver(); retour('badge'); render(); };
  var bdi=$('[data-ro-distrib]');
  if(bdi) bdi.onclick=distribuerRolesManche;
  brancherPlanRoles();
  var bpa=$('[data-ro-passer]');
  if(bpa) bpa.onclick=function(){
    var p=folkloreEtat().partie; if(!p) return;
    p.rolesM=p.rolesM||[]; p.rolesM[p.manches.length]={roles:{},remedes:{},saute:true}; p.rolesPlan=[];
    sauver(); retour('clic'); render(); };
  $$('[data-parano]').forEach(function(b){ b.onclick=function(){ paranoPlus(b.getAttribute('data-parano'),10); }; });
  $$('[data-parano-annule]').forEach(function(b){ b.onclick=function(){ paranoPlus(b.getAttribute('data-parano-annule'),-10); }; });
  $$('[data-tir-lancer]').forEach(function(b){ b.onclick=function(){
    var p=folkloreEtat().partie, k=b.getAttribute('data-tir-lancer');
    if(!p||tirAnim) return;
    var liste=candidatsTir(p,k), g=tirerJoueur(p,k,liste);
    tirAnim=true; b.disabled=true; retour('choix');
    animerTirage(liste,g,function(){
      tirAnim=false;
      var q=folkloreEtat().partie; if(!q) return;
      q.tirs=q.tirs||[]; var t=q.tirs[q.manches.length]=q.tirs[q.manches.length]||{};
      t[k]=g; sauver(); render(); retour('badge');
    },rendreTir(k));
  }; });
  $$('[data-tir-relance]').forEach(function(b){ b.onclick=function(){
    var p=folkloreEtat().partie, k=b.getAttribute('data-tir-relance'); if(!p||tirAnim) return;
    var t=tirsDe(p); delete t[k];
    if(k==='traitre'){ delete t.cible; trPhase=null; }
    if(TIRS[k]&&TIRS[k].cache){ sauver(); lancerPouvoirCache(k); return; }
    if(TIRS[k]&&TIRS[k].victime) delete t[TIRS[k].victime];
    if(TIRS[k]&&TIRS[k].paire) delete t[TIRS[k].paire];
    sauver(); retour('clic'); render();
  }; });
  /* relancer UN pouvoir de la machine : les pouvoirs de la roue et les autres tirages restent */
  $$('[data-pv-relance]').forEach(function(b){ b.onclick=function(){
    var p=folkloreEtat().partie, c=b.getAttribute('data-pv-relance'); if(!p||tirAnim) return;
    var t=tirsDe(p); if(pvTires(t).indexOf(c)<0) return; oublierTirage(t,c); t.pouvoirs=pvTires(t).filter(function(x){ return x!==c; }); t.pouvoir=t.pouvoirs[0]; if(!t.pouvoir) delete t.pouvoir; t.exclu=c;
    fenFermee={}; sauver(); retour('clic'); render(); toast('\u21BB '+regleDe(c).nom+' part, la machine en tire un autre');
    setTimeout(function(){ var x=$('[data-tir-pouvoir]'); if(x&&!tirAnim) x.click(); },300); }; });
  /* relancer UN pouvoir de la roue : elle tourne pour lui seul et le nouveau prend sa place */
  $$('[data-roue-relance]').forEach(function(b){ b.onclick=function(){
    var p=folkloreEtat().partie, c=b.getAttribute('data-roue-relance'); if(!p||tirAnim) return; var t=tirsDe(p), i=(t.roue||[]).indexOf(c); if(i<0) return;
    var g=tirerRoueUne(reglesManche(p).filter(function(x){ return x!==c; }),c,p); if(!g){ toast('Aucun autre pouvoir ne va avec ceux-là'); return; }
    relRoue=c; tirAnim=true; fenFermee={}; retour('clic'); render(); var n=p.manches.length;
    setTimeout(function(){ tournerVers(indexRoue(g),function(){ setTimeout(function(){
      tirAnim=false; relRoue=null; var q=folkloreEtat().partie; if(!q||q.manches.length!==n){ render(); return; } var u=tirsDe(q), k=(u.roue||[]).indexOf(c); if(k>=0){ oublierTirage(u,c); u.roue[k]=g; sortirDuSac('roue',g); sauver(); }
      render(); toast(regleDe(c).emo+' \u2192 '+regleDe(g).emo+'  '+regleDe(g).nom,'ok'); },700); }); },200); }; });
  var bm=$('[data-tr-moi]');
  if(bm) bm.onclick=function(){ trPhase={phase:'vote',choix:null}; retour('clic'); render(); };
  $$('[data-tr-cible]').forEach(function(b){ b.onclick=function(){
    trPhase.choix=b.getAttribute('data-tr-cible'); retour('choix'); render(); }; });
  $$('[data-oeil-vic]').forEach(function(b){ b.onclick=function(){
    var p=folkloreEtat().partie; if(!p) return;
    tirsDe(p)[b.getAttribute('data-vic-champ')||'victime']=b.getAttribute('data-oeil-vic'); sauver(); retour('badge'); render(); }; });
  var bt=$('[data-tornade]');
  if(bt) bt.onclick=lancerTornade;
  var bv=$('[data-tr-valide]');
  if(bv) bv.onclick=function(){
    var p=folkloreEtat().partie; if(!p||!trPhase||!trPhase.choix) return;
    tirsDe(p).cible=trPhase.choix; trPhase=null; sauver(); retour('badge'); render();
  };
}
/* « de Samy », « d'Ana » */
function deNom(n){ return (/^[aeiouyàâäéèêëîïôöùûü]/i.test(n)?'d’':'de ')+n; }
/* Les pouvoirs que l'app compte elle-même, appliqués aux scores bruts
   de la manche avant de l'enregistrer. Renvoie le texte à afficher. */
/* le derby : les deux premiers au classement (et leurs ex æquo) ; personne tant que tout le monde est à égalité */
function duoDerby(p){
  if(p.fait||!p.regles||reglesManche(p).indexOf('derby')<0) return []; var act=encoreEnJeu(p,D.limite); if(act.length<3||!p.manches.length) return [];
  var t=cumuls(p), s=act.map(function(id){ return t[id]; }).sort(function(a,b){ return a-b; })[1], d=act.filter(function(id){ return t[id]<=s; }); return d.length<act.length?d:[];
}
/* pourquoi le derby ne compte pas cette manche : 'm1' (tout le monde commence à zéro), 'duo' (plus que deux joueurs), 'egal' ('' : il compte) */
function derbyDort(p){
  if(!p||p.fait||!p.regles) return ''; if(!p.manches.length) return 'm1';
  return encoreEnJeu(p,D.limite).length<3?'duo':duoDerby(p).length?'':'egal';
}
/* le premier ou le dernier du classement (et leurs ex æquo) ; personne si tout le monde est à égalité */
function boutClassement(p,haut){
  if(p.fait||!p.manches.length) return []; var act=encoreEnJeu(p,D.limite), t=cumuls(p), s=act.map(function(id){ return t[id]; }), v=(haut?Math.min:Math.max).apply(null,s), l=act.filter(function(id){ return t[id]===v; }); return l.length<act.length?l:[];
}
/* la carte porte-bonheur de chacun, tirée au lancement de la partie et gardée avec elle : la même sur tous les appareils */
var CARTES_CHANCE=['As','2','3','4','5','6','7','8','9','10','Valet','Dame','Roi'];
/* une carte différente pour chacun, et jamais une de ses trois dernières : elle change à chaque partie, pour tout le monde (Wass, 28 décembre) */
function tirerChances(ids){
  var F=folkloreEtat(), av=F.chancesAvant, o=null, mieux=-1, k; if(!av){ av=F.chancesAvant={}; var vu=chancesDe({joueurs:ids}); ids.forEach(function(id){ av[id]=[vu[id]]; }); }
  for(k=0;k<600&&mieux<ids.length;k++){ var l=coqMelanger(CARTES_CHANCE.slice()), q={}, n=0; ids.forEach(function(id,i){ q[id]=l[i%l.length]; if((av[id]||[]).indexOf(q[id])<0) n++; }); if(n>mieux){ mieux=n; o=q; } }
  ids.forEach(function(id){ av[id]=(av[id]||[]).concat(o[id]).slice(-3); }); return o;
}
function chancesDe(p){
  if(p.chances&&p.joueurs.every(function(j){ return p.chances[j]; })) return p.chances;
  var h=7, k, i, l=CARTES_CHANCE.slice(), o={}, id=String(p.id||p.debut||p.joueurs.join('')); for(k=0;k<id.length;k++) h=(h*33+id.charCodeAt(k))%1000003;
  for(i=l.length-1;i>0;i--){ h=(h*1103+12345)%1000003; k=h%(i+1); var x=l[i]; l[i]=l[k]; l[k]=x; } p.joueurs.forEach(function(j,n){ o[j]=l[n%l.length]; }); return o;
}
/* les pouvoirs qui touchent quelqu'un sans tirage : le boulet, la main tendue, le porte-bonheur */
function quiClassement(p){
  if(!p||p.fait||!p.regles) return []; var R=reglesManche(p), l=[], N=function(id){ var j=joueur(D,id); return j?j.nom:'?'; }, b;
  if(R.indexOf('boulet')>=0&&(b=boutClassement(p,true)).length) l.push({k:'boulet',q:b,t:b.map(N).join(', ')+(b.length>1?' commencent':' commence')+' avec une carte de plus'});
  if(R.indexOf('maintendue')>=0&&(b=boutClassement(p,false)).length) l.push({k:'maintendue',q:b,t:b.map(N).join(', ')+(b.length>1?' regardent':' regarde')+' 3 cartes'});
  if(R.indexOf('chance')>=0){ var c=chancesDe(p); b=encoreEnJeu(p,D.limite); l.push({k:'chance',q:b,v:c,t:b.map(function(id){ return N(id)+' : '+c[id]; }).join(' · ')}); }
  return l;
}
/* la phrase courte d'un pouvoir, vraie pour cette manche ; « seul » : le nom du pouvoir n'est pas écrit à côté */
function courtPour(r,p,seul){
  var t=r.cle==='derby'?{m1:'ne compte pas à la manche 1',duo:'à deux, il ne compte plus',egal:'égalité, il ne compte pas'}[derbyDort(p)]:'';
  if((r.cle==='boulet'||r.cle==='maintendue')&&p&&p.regles&&!p.fait&&!boutClassement(p,r.cle==='boulet').length) t=p.manches.length?'égalité, ça ne compte pas':'pas à la manche 1';
  if(r.cle==='finale'&&p&&p.regles&&!p.fait&&encoreEnJeu(p,D.limite).length===2) t='vous êtes deux : tout compte double';
  return !t?r.court:seul?(r.cle==='derby'?'Derby':r.nom)+' : '+t:t.charAt(0).toUpperCase()+t.slice(1);
}
function effetsManche(p,act){
  if(!p.tirs) p.tirs=[];
  var t=p.tirs[p.manches.length]=p.tirs[p.manches.length]||{};
  var brut={}, base={}; act.forEach(function(id){ base[id]=brut[id]=Number(manche.scores[id]); });
  var vals=act.map(function(id){ return brut[id]; });
  var mini=Math.min.apply(null,vals), maxi=Math.max.apply(null,vals);
  var nom=function(id){ return joueur(D,id).nom; };
  var ajoute=function(id,v){ manche.scores[id]=Number(manche.scores[id])+v; };
  var ef=[];
  var en=function(id){ return id&&act.indexOf(id)>=0; };
  /* d'abord ceux qui changent de score : les jumeaux, le caméléon, le coup de folie. Le gagnant reste celui des vraies cartes. */
  var R=reglesManche(p);
  if(en(t.jumeaux)&&en(t.jumeaux2)){ var my=Math.round((brut[t.jumeaux]+brut[t.jumeaux2])/2); if(brut[t.jumeaux]!==brut[t.jumeaux2]) ef.push('\u264A jumeaux : '+nom(t.jumeaux)+' et '+nom(t.jumeaux2)+' prennent '+my+' chacun'); base[t.jumeaux]=base[t.jumeaux2]=my; }
  if(en(t.cameleon)&&en(t.cvoisin)){ if(brut[t.cameleon]!==brut[t.cvoisin]) ef.push('\u{1F98E} '+nom(t.cameleon)+' prend le score '+deNom(nom(t.cvoisin))+' : '+brut[t.cvoisin]); base[t.cameleon]=brut[t.cvoisin]; }
  if(pouvoirsManche(p).indexOf('folie')>=0){ var fous=act.filter(function(id){ return base[id]>=40; }); if(fous.length){ act.forEach(function(id){ base[id]=fous.indexOf(id)>=0?0:base[id]+10; }); ef.push('\u{1F92A} coup de folie '+fous.map(function(id){ return deNom(nom(id)); }).join(' et ')+' : 0 point, +10 pour les autres'); } }
  act.forEach(function(id){ manche.scores[id]=base[id]; });
  if(t.toutourien==='Double'){
    act.forEach(function(id){ ajoute(id,base[id]); });
    ef.push('\u{1F4B0} Tout ou rien : manche doublée');
  }
  if(R.indexOf('finale')>=0&&act.length===2){ act.forEach(function(id){ ajoute(id,base[id]); }); ef.push('\u{1F3C1} la finale : tout compte double'); }
  if(t.traitre&&t.cible&&en(t.traitre)&&en(t.cible)){
    t.touche=brut[t.cible]===mini;
    if(t.touche){ ajoute(t.traitre,10); ef.push('\u{1F575}️ '+nom(t.traitre)+' visait '+nom(t.cible)+' : +10'); }
    else ef.push('\u{1F575}️ '+nom(t.traitre)+' visait '+nom(t.cible)+' : raté');
  }
  if(en(t.feu)){
    if(brut[t.feu]===mini){ ajoute(t.feu,-10); ef.push('\u{1F525} '+nom(t.feu)+' gagne en feu : −10'); }
    else { ajoute(t.feu,5); ef.push('\u{1F525} '+nom(t.feu)+' se brûle : +5'); }
  }
  if(en(t.duel)&&en(t.duel2)&&brut[t.duel]!==brut[t.duel2]){
    var perd=brut[t.duel]>brut[t.duel2]?t.duel:t.duel2;
    ajoute(perd,5); ef.push('⚔️ '+nom(perd)+' perd le duel : +5');
  }
  if(en(t.oeil)&&en(t.victime)&&brut[t.victime]===maxi){
    ajoute(t.victime,5); ef.push('\u{1F9FF} le mauvais œil frappe '+nom(t.victime)+' : +5');
  }
  if(en(t.vendetta)&&en(t.vcible)){
    if(brut[t.vendetta]<brut[t.vcible]){ ajoute(t.vcible,5); ef.push('\u{1FA78} '+nom(t.vendetta)+' se venge de '+nom(t.vcible)+' : +5 pour '+nom(t.vcible)); }
    else { ajoute(t.vendetta,5); ef.push('\u{1FA78} la vendetta se retourne contre '+nom(t.vendetta)+' : +5'); }
  }
  if(en(t.miroir)&&brut[t.miroir]===mini){
    act.forEach(function(id){ if(id!==t.miroir) ajoute(id,3); });
    ef.push('\u{1FA9E} '+nom(t.miroir)+' gagne : son reflet frappe, +3 pour les autres');
  }
  if(en(t.quartier)){
    if(brut[t.quartier]===mini){ act.forEach(function(id){ if(id!==t.quartier) ajoute(id,5); }); ef.push('\u{1F3D8}\uFE0F '+nom(t.quartier)+' règne sur le quartier : +5 pour les autres'); }
    else { ajoute(t.quartier,5); ef.push('\u{1F3D8}\uFE0F '+nom(t.quartier)+' perd son quartier : +5'); }
  }
  if(en(t.pacte)&&en(t.pacte2)){
    [[t.pacte,t.pacte2],[t.pacte2,t.pacte]].forEach(function(x){
      if(brut[x[0]]===mini){ ajoute(x[1],-5); ef.push('\u{1F91D} '+nom(x[0])+' gagne : son allié '+nom(x[1])+' −5'); } });
  }
  if(t.de&&Number(t.de)>0){
    var gdes=act.filter(function(id){ return brut[id]===mini; }), v=2*Number(t.de);
    gdes.forEach(function(id){ ajoute(id,-v); });
    ef.push('\u{1F3AF} dé '+t.de+' : '+gdes.map(nom).join(', ')+' −'+v);
  }
  if(t.pileface==='Pile'||t.pileface==='Face'){
    var cible=t.pileface==='Pile'?mini:maxi, qui=act.filter(function(id){ return brut[id]===cible; });
    qui.forEach(function(id){ ajoute(id,t.pileface==='Pile'?-5:5); });
    ef.push('\u{1FA99} '+t.pileface+' : '+qui.map(nom).join(', ')+(t.pileface==='Pile'?' −5':' +5'));
  }
  if(reglesManche(p).indexOf('coqdouble')>=0&&en(manche.coq)){
    if(brut[manche.coq]<=0){ ajoute(manche.coq,-5); ef.push('\u{1F3B2} quitte ou double réussi pour '+nom(manche.coq)+' : −5'); }
    else { ajoute(manche.coq,10); ef.push('\u{1F3B2} quitte ou double raté pour '+nom(manche.coq)+' : +10'); }
  }
  if(reglesManche(p).indexOf('coqfeu')>=0&&en(manche.coq)){
    if(brut[manche.coq]<=0){ ajoute(manche.coq,-5); ef.push('\u{1F413} coq de feu réussi pour '+nom(manche.coq)+' : −5'); }
    else { ajoute(manche.coq,10); ef.push('\u{1F413} coq de feu raté pour '+nom(manche.coq)+' : +10'); }
  }
  if(en(t.pigeon)&&brut[t.pigeon]===mini){ ajoute(t.pigeon,-10); ef.push('\u{1F426} '+nom(t.pigeon)+' gagne en pigeon : −10'); }
  duoDerby(p).forEach(function(id){ if(brut[id]!==mini&&brut[id]>0){ ajoute(id,brut[id]); ef.push('\u{1F3DF}\uFE0F derby : '+nom(id)+' prend double (+'+brut[id]+')'); } });
  if(en(t.loup)&&brut[t.loup]===mini&&act.filter(function(id){ return brut[id]===mini; }).length===1){
    ajoute(t.loup,-10); ef.push('\u{1F43A} '+nom(t.loup)+' gagne seul : −10');
  }
  if(en(t.garde)&&en(t.garde2)&&brut[t.garde2]===maxi&&maxi>mini){ ajoute(t.garde,5); ef.push('\u{1F482} '+nom(t.garde2)+' finit dernier : +5 pour son garde '+nom(t.garde)); }
  if(en(t.bombe)){ var bo=en(manche.bombe)?manche.bombe:t.bombe; t.bombeFin=bo; ajoute(bo,10); ef.push('\u{1F4A3} boum ! '+nom(bo)+' a la bombe : +10'); }
  if(R.indexOf('dette')>=0&&manche.dettes){ act.forEach(function(id){ var n=manche.dettes[id]||0; if(n){ ajoute(id,3*n); ef.push('\u{1F4B3} '+nom(id)+' paie '+n+' pénalité'+(n>1?'s':'')+' : +'+3*n); } }); }
  if(pouvoirsManche(p).indexOf('arrondi')>=0){ act.forEach(function(id){ manche.scores[id]=(Math.round(Number(manche.scores[id])/10)*10)||0; }); ef.push('\u2B55 scores arrondis à la dizaine'); }
  /* fruits : la Fraise Cupidon, puis la Papaye voleuse */
  (p.fruits||[]).forEach(function(f){ if(f.cle!=='frai'||f.en!==p.manches.length||!f.util||!en(f.cible)||!en(f.cible2)) return; var g=Math.max(Number(manche.scores[f.cible]),Number(manche.scores[f.cible2])); manche.scores[f.cible]=manche.scores[f.cible2]=g; ef.push('\u{1F353} Fraise Cupidon : '+nom(f.cible)+' et '+nom(f.cible2)+' prennent '+g+' chacun'); });
  /* fruits : le Mangoustan troqueur échange deux scores de la manche ; si l'autre a coqué, rien ne bouge et le fruit est rendu */
  (p.fruits||[]).forEach(function(f){ if(f.cle!=='kawa'||f.en!==p.manches.length||!f.util||!en(f.qui)||!en(f.cible)) return;
    if(manche.coq===f.cible){ ef.push('\u{1F503} Mangoustan : '+nom(f.cible)+' a coqué, pas d’échange, '+nom(f.qui)+' garde son fruit'); f.util=0; delete f.en; delete f.cible; return; }
    var a=Number(manche.scores[f.qui]), b=Number(manche.scores[f.cible]); manche.scores[f.qui]=b; manche.scores[f.cible]=a; ef.push('\u{1F503} Mangoustan : '+nom(f.qui)+' et '+nom(f.cible)+' échangent leurs scores'); });
  (p.fruits||[]).forEach(function(f){ if(f.cle!=='papa'||f.en!==p.manches.length||!en(f.qui)||!en(f.cible)) return; ajoute(f.qui,-5); ajoute(f.cible,5); ef.push('\u{1F9E1} Papaye : '+nom(f.qui)+' donne 5 points à '+nom(f.cible)); });
  /* fruits : le Pitaya dragon enlève 10 points à la fin de la manche où il est utilisé */
  (p.fruits||[]).forEach(function(f){ if(f.cle==='ryu'&&f.en===p.manches.length&&en(f.qui)){ ajoute(f.qui,-10); ef.push('\u{1F409} Pitaya dragon : '+nom(f.qui)+' −10'); } });
  /* la Pomme phénix : celui qui l'a et qui devait tomber revient tout seul à 80 points, une fois */
  (p.fruits||[]).forEach(function(f){ if(f.cle!=='yomi'||f.util||!en(f.qui)) return; var tp=cumuls(p)[f.qui]+Number(manche.scores[f.qui]); if(tp<D.limite) return;
    var va=Math.min(80,D.limite-20); ajoute(f.qui,va-tp); f.util=1; f.revele=true; f.en=p.manches.length; ef.push('\u{1F480} Pomme phénix : '+nom(f.qui)+' tombe et revient à '+va); });
  /* Madara : éliminé avant la manche 7, il ressuscite une fois */
  delete t.madaraRes;
  var md=reglesManche(p).indexOf('madara')>=0?tirUnique(p,'madara',false):null;
  var dejaRes=(p.tirs||[]).some(function(x,i){ return i<p.manches.length&&x&&x.madaraRes; });
  if(en(md)&&!dejaRes&&p.manches.length+1<7){
    var tot=cumuls(p)[md]+Number(manche.scores[md]);
    if(tot>=D.limite){
      var vise=Math.round(D.limite/2);
      ajoute(md,vise-tot); t.madaraRes=true;
      ef.push('\u{1F300} Madara ressuscite : '+nom(md)+' revient à '+vise);
    }
  }
  if(ef.length) t.effets=ef; else delete t.effets;
  return ef.length?ef.join(' · '):null;
}

/* ---------- la tornade : une position de carte tirée au premier coq ---------- */
var tnAnim=false;
function nbCartesMain(p){ var R=reglesManche(p); return R.indexOf('main5')>=0?5:(R.indexOf('petitemain')>=0?3:4); }
function blocTornade(p){
  if(p.fait||reglesManche(p).indexOf('tornade')<0) return '';
  var t=tirsDe(p), n=nbCartesMain(p), pos=t.tornade||0;
  var cartes='';
  for(var i=1;i<=n;i++) cartes+='<div class="tn-c'+(pos===i?' elu':'')+'" data-tnc="'+i+'"><span>'+i+'</span></div>';
  return bloc('<div class="eyebrow">\u{1F32A}️ La tornade · manche '+(p.manches.length+1)+'</div>'
    +'<div class="tn-cartes">'+cartes+'</div>'
    +(pos?'<p class="tn-res">Tout le monde passe sa carte <b>n°'+pos+'</b> (en comptant de gauche à droite) à son voisin de gauche.</p>'
         +'<button class="btn lien" data-tornade="1">↻ Retirer au sort</button>'
         :'<p class="aide" style="text-align:center;margin:10px 0">Au premier coq de la manche, tire la carte que tout le monde passe à gauche.</p>'
         +'<button class="btn p xl" data-tornade="1"'+(tnAnim?' disabled':'')+'>\u{1F32A}️ Coq ! Tirer la carte</button>'),'tirage');
}
function lancerTornade(){
  var p=folkloreEtat().partie; if(!p||tnAnim) return;
  var n=nbCartesMain(p), g=1+Math.floor(Math.random()*n);
  var t=tirsDe(p); if(t.tornade){ delete t.tornade; }
  render();
  var cs=$$('[data-tnc]');
  if(!cs.length||!cs[0].classList){ p.tirs=p.tirs||[]; (p.tirs[p.manches.length]=p.tirs[p.manches.length]||{}).tornade=g; sauver(); render(); return; }
  tnAnim=true;
  var b=$('[data-tornade]'); if(b) b.disabled=true;
  /* les cartes s'allument à tour de rôle, de plus en plus lentement */
  /* au moins trois tours complets, et on s'arrête pile sur la carte tirée */
  var i=0, delai=70, fin=3*n+Math.floor(Math.random()*n);
  while(fin%n!==g-1) fin++;
  (function tic(){
    cs.forEach(function(c){ c.classList.remove('on'); });
    var x=cs[i%n]; if(x) x.classList.add('on');
    if(sonOk) jouerSon('roueTick');
    if(i>=fin){
      setTimeout(function(){
        tnAnim=false;
        var q=folkloreEtat().partie; if(!q) return;
        q.tirs=q.tirs||[]; (q.tirs[q.manches.length]=q.tirs[q.manches.length]||{}).tornade=g;
        sauver(); render(); retour('roueFin');
      },380);
      return;
    }
    i++; delai=Math.min(delai*1.12,420);
    setTimeout(tic,delai);
  })();
}

/* +10 au paranoïaque : ajouté à sa dernière manche, puis on rejoue la manche
   pour que les éliminations et la fin de partie restent justes */
function paranoPlus(id,v){
  var p=folkloreEtat().partie; if(!p||!p.manches.length) { toast('Note d’abord une manche'); return; }
  var m=p.manches[p.manches.length-1];
  if(m.scores[id]===undefined){ toast(joueur(D,id).nom+' n’a pas joué la dernière manche'); return; }
  var sc={}; Object.keys(m.scores).forEach(function(k){ sc[k]=m.scores[k]; });
  sc[id]=Number(sc[id])+v;
  var coq=m.coq;
  annulerDerniereManche(p,D.limite);
  var nm=ajouterManche(p,sc,coq,D.limite);
  nm.t=m.t;
  var der=rolesM(p)&&p.rolesM[p.manches.length-1];
  if(der){ der.paranoPris=der.paranoPris||{};
    if(v>0) der.paranoPris[id]=true; else delete der.paranoPris[id]; }
  if(p.fait) rangerFicheFolk(folkloreEtat(),p);
  sauver(); retour(v>0?'badge':'clic'); render();
  toast(v>0?'\u{1F635}\u200D\u{1F4AB} +10 pour '+joueur(D,id).nom:'+10 retiré');
}

/* les tirages en rappel dans la saisie, sans dévoiler la cible du traître */
function rappelTirs(p){
  var t=tirsDe(p);
  var l=tirsActifs(p).filter(function(k){ return t[k]; }).map(function(k){
    if(TIRS[k].cache) return '<div class="fr" style="--c:#9B5CFF">'+TIRS[k].emo+' '+esc(TIRS[k].titre)+' · en secret'
      +(k==='traitre'?' (révélé à la validation)':'')+'</div>';
    return '<div class="fr" style="--c:#FFD23F">'+TIRS[k].emo+' '+esc(nomTir(k,t[k]))+' · '
      +esc(TIRS[k].titre.replace(/^L[ae’'] ?/,''))+'</div>';
  }).concat(t.tornade?['<div class="fr" style="--c:#9B5CFF">\u{1F32A}\uFE0F carte n°'+t.tornade+' passée à gauche</div>']:[]).map(function(x){ return x;
  }).join('');
  return l?'<div class="frs">'+l+'</div>':'';
}
/* qui a été tiré, manche par manche */
function tirsRecap(p){
  if(!p.tirs||!p.tirs.length) return '';
  var ordreT=Object.keys(TIRS);
  var lignes=p.manches.map(function(m,i){
    var t=p.tirs[i]||{};
    var ks=ordreT.filter(function(k){ return t[k]; });
    var bouts=ks.filter(function(k){ return t[k]; }).map(function(k){
      var s=TIRS[k].emo+' '+esc(nomTir(k,t[k]));
      if(k==='traitre'&&t.cible) s+=' → '+esc(joueur(D,t.cible).nom)+(t.touche?' <b class="tr-plus">+10</b>':'');
      if(TIRS[k].victime&&t[TIRS[k].victime]) s+=' → '+esc(joueur(D,t[TIRS[k].victime]).nom);
      return '<span>'+s+'</span>';
    }).join('')+(Array.isArray(t.roue)?t.roue:[]).concat(pvTires(t)).map(regleDe).filter(Boolean).map(function(q){ return '<span>'+q.emo+' '+esc(q.nom)+'</span>'; }).join('')+(t.tornade?'<span>\u{1F32A}\uFE0F carte n°'+t.tornade+'</span>':'')
      +(t.effets&&t.effets.length?'<span class="tr-ef">'+t.effets.map(esc).join(' · ')+'</span>':'');
    return bouts?'<div class="tr-ligne"><span class="tr-m">M'+(i+1)+'</span>'+bouts+'</div>':'';
  }).join('');
  return lignes?bloc('<div class="eyebrow">\u{1F3B0} Les tirages, manche par manche</div>'
    +'<div class="tr-recap">'+lignes+'</div>'):'';
}

/* ---------- saisie d'une manche folklorique ---------- */
function ouvrirFolkManche(){
  var F=folkloreEtat(); if(!F.partie||F.partie.fait) return;
  manche={scores:{},coq:arbNoteCoq(encoreEnJeu(F.partie,D.limite)),err:'',folk:true};
  encoreEnJeu(F.partie,D.limite).forEach(function(id){ manche.scores[id]=''; });
  dessinerFolkManche();
}
function dessinerFolkManche(){
  var F=folkloreEtat(), p=F.partie;
  var actifs=encoreEnJeu(p,D.limite), t=cumuls(p);
  var sansCoq=false; /* coq bridé : surveillé à la table, le bouton reste (demande de Wass) */
  var neg=reglesManche(p).some(function(c){ return c==='roirouge'||c==='temoin'; });
  var lignes=actifs.map(function(id){
    var j=joueur(D,id), estCoq=manche.coq===id;
    return '<div class="msaisie'+(estCoq?' coq':'')+'" style="--c:'+j.couleur+'">'
      +'<div class="mj">'+av(j,30)
      +'<div><div class="n">'+esc(j.nom)+'</div>'
      +'<div class="s">'+t[id]+' pts au total</div></div></div>'
      +(sansCoq?'':'<button class="bcoq'+(estCoq?' on':'')+'" data-coq="'+id+'">\u{1F413}</button>')
      +(neg?'<button class="bcoq bmoins'+(Number(manche.scores[id])<0?' on':'')+'" data-moins="'+id+'" aria-label="Points en moins pour '+esc(j.nom)+'">\u2212</button>':'')
      +'<input type="number" inputmode="numeric" min="'+(neg?-99:0)+'" max="999" placeholder="0" '
      +'data-pts="'+id+'" value="'+(manche.scores[id]===''?'':manche.scores[id])+'"></div>';
  }).join('')+(neg?'<p class="aide" style="margin:2px 0 10px">Il finit en dessous de zéro ? Tape le nombre puis touche \u2212.</p>':'');
  var rappels=reglesManche(p).map(function(cle){
    var r=regleDe(cle);
    return '<div class="fr" style="--c:'+r.c+'">'+r.emo+' '+esc(courtPour(r,p,true))+'</div>';
  }).join('');
  var tM=tirsDe(p), puceQ=function(id,on,attr,n){ var j=joueur(D,id); return '<button class="fq-p'+(on?' on':'')+'" '+attr+'="'+id+'" style="--c:'+j.couleur+'">'+esc(j.nom)+(n?' <b>+'+3*n+'</b>':'')+'</button>'; };
  var bombe=tM.bombe&&actifs.indexOf(tM.bombe)>=0?(actifs.indexOf(manche.bombe)>=0?manche.bombe:tM.bombe):null;
  var plus=(bombe?'<div class="fq"><b>\u{1F4A3} Qui a la bombe à la fin ?</b><div>'+actifs.map(function(id){ return puceQ(id,id===bombe,'data-fq-bombe'); }).join('')+'</div></div>':'')
    +(reglesManche(p).indexOf('dette')>=0?'<div class="fq"><b>\u{1F4B3} Pénalités payées</b><small>3 points à chaque appui, un appui long remet à zéro</small><div>'+actifs.map(function(id){ var n=(manche.dettes||{})[id]||0; return puceQ(id,n>0,'data-fq-dette',n); }).join('')+'</div></div>':'');
  $('#modale').innerHTML='<div class="ov" id="ov"><div class="feuille">'
    +'<div class="poignee"></div>'
    +'<h2>Manche '+(p.manches.length+1)+'</h2>'
    +'<div class="frs">'+rappels+'</div>'
    +(reglesManche(p).indexOf('coqtard')>=0?'<p class="aide" style="margin-bottom:14px">\u{1F512} Coq bridé : pas de coq avant le 4e tour de table. À surveiller à la table, le bouton \u{1F413} reste là si besoin.</p>':'')
    +rappelTirs(p)
    +lignes+plus
    +'<div class="err">'+esc(manche.err||'')+'</div>'
    +'<div class="pied"><button class="btn" data-fermer="1">Annuler</button>'
    +'<button class="btn p" data-ok-folk="1">Valider</button></div></div></div>';
  $$('[data-fq-bombe]').forEach(function(b){ b.onclick=function(){ manche.bombe=b.getAttribute('data-fq-bombe'); retour('clic'); dessinerFolkManche(); }; });
  $$('[data-fq-dette]').forEach(function(b){ var id=b.getAttribute('data-fq-dette'), long=null, fait=false; manche.dettes=manche.dettes||{};
    b.onpointerdown=function(){ fait=false; long=setTimeout(function(){ fait=true; manche.dettes[id]=0; retour('clic'); dessinerFolkManche(); },550); }; b.onpointerup=b.onpointercancel=b.onpointerleave=function(){ clearTimeout(long); }; b.oncontextmenu=function(e){ e.preventDefault(); };
    b.onclick=function(){ if(fait) return; manche.dettes[id]=Math.min(9,(manche.dettes[id]||0)+1); retour('clic'); dessinerFolkManche(); }; });
  var ov=$('#ov');
  ov.addEventListener('click',function(e){ if(e.target.id==='ov') fermerModale(); });
  $$('[data-pts]').forEach(function(i){
    i.oninput=function(){ manche.scores[i.getAttribute('data-pts')]=i.value; };
  });
  $$('[data-moins]').forEach(function(b){ b.onclick=function(){ var id=b.getAttribute('data-moins'), v=Number(manche.scores[id]), i=$('[data-pts="'+id+'"]'); retour('clic');
    if(!v){ if(i) i.focus(); return; } manche.scores[id]=String(-v); if(i) i.value=String(-v); b.classList.toggle('on',-v<0); }; });
  $$('[data-coq]').forEach(function(b){
    b.onclick=function(){ var id=b.getAttribute('data-coq');
      manche.coq=manche.coq===id?null:id; retour('clic'); dessinerFolkManche(); };
  });
  $('[data-fermer]').onclick=fermerModale;
  $('[data-ok-folk]').onclick=function(){
    var F=folkloreEtat(), act=encoreEnJeu(F.partie,D.limite);
    for(var i=0;i<act.length;i++){
      var v=manche.scores[act[i]];
      if(v===''||v===null||v===undefined||isNaN(Number(v))||Number(v)<-99){
        manche.err='Renseigne le score de chacun (0 si rien).';
        dessinerFolkManche(); return; }
    }
    var revele=effetsManche(F.partie,act);
    var avantF=encoreEnJeu(F.partie,D.limite).slice();
    ajouterManche(F.partie,manche.scores,manche.coq,D.limite);
    var apresF=encoreEnJeu(F.partie,D.limite);
    var sortisF=avantF.filter(function(id){ return apresF.indexOf(id)<0; });
    if(F.partie.fait){
      rangerFicheFolk(F,F.partie);
    }
    sauver(); fermerModale(); render(); retour('choix');
    if(F.partie.fait) toast(joueur(D,F.partie.premier).nom+' survit au folklore !','ok');
    else if(revele) toast(revele);
    var pF=F.partie;
    if(!pF.fait) setTimeout(function(){
      montrerTrash(pF,D.limite,function(id){ return joueur(D,id).nom; },sortisF,function(id){ return joueur(D,id).couleur; });
    },revele?1400:450);
  };
}

/* ============================================================
   PRÉPARATIFS AVANT UNE PARTIE FOLKLORIQUE
   Certaines règles demandent une mise en place : un vote secret,
   un tirage au sort. Le téléphone passe de main en main, et
   l'écran ne montre jamais ce que le joueur précédent a choisi.
   ============================================================ */
var prepa=null;

/* Les règles tirées qui demandent une préparation, dans l'ordre. */
function prepaNecessaires(regles){
  return regles.map(regleDe).filter(function(r){ return r&&r.prep; });
}
function lancerPrepa(regles,joueurs,fini){
  var etapes=prepaNecessaires(regles);
  var rr=rolesEnJeu(joueurs.length);
  if(rr.length) etapes.push({prep:'roles',roles:rr});
  if(!etapes.length) return false;
  prepa={etapes:etapes,i:0,joueurs:joueurs.slice(),
         phase:'intro',qui:0,choix:null,secret:{},fini:fini};
  render();
  return true;
}
function prepaEnCours(){ return !!prepa; }

/* ---------- l'écran ---------- */
function ecranPrepa(){
  var e=prepa.etapes[prepa.i];
  if(!e) return '';
  if(e.prep==='traitre') return ecranTraitre(e);
  if(e.prep==='roles') return ecranRoles(e);
  if(e.prep==='pouvoir') return ecranPouvoirCache(e);
  return '';
}

/* --- le traître : chacun désigne sa cible, à l'abri des regards --- */
function ecranTraitre(regle){
  var j=joueur(D,prepa.joueurs[prepa.qui]);
  var reste=prepa.joueurs.length-prepa.qui;

  if(prepa.phase==='intro'){
    return '<div class="pr">'
      +'<div class="pr-emo">'+regle.emo+'</div>'
      +'<div class="pr-titre">'+esc(regle.nom)+'</div>'
      +'<p class="pr-texte">'+esc(regle.regle)+'</p>'
      +'<div class="pr-etapes">'
        +'<div class="pr-e"><b>1</b>Le téléphone passe de main en main</div>'
        +'<div class="pr-e"><b>2</b>Chacun désigne sa cible, seul devant l’écran</div>'
        +'<div class="pr-e"><b>3</b>L’écran se masque avant de passer au suivant</div>'
      +'</div>'
      +'<div class="barre-action"><button class="btn p xl" data-pr-go="1">'
      +'Commencer le vote</button></div></div>';
  }
  if(prepa.phase==='passe'){
    return '<div class="pr masque">'
      +'<div class="pr-cadenas">\u{1F910}</div>'
      +'<div class="pr-passe">Passe le téléphone à</div>'
      +'<div class="pr-nom" style="color:'+j.couleur+'">'+esc(j.nom)+'</div>'
      +'<p class="pr-texte">Les autres ne doivent pas regarder.</p>'
      +'<div class="pr-reste">'+reste+' joueur'+(reste>1?'s':'')+' à voter</div>'
      +'<div class="barre-action"><button class="btn p xl" data-pr-moi="1">'
      +'C’est moi, '+esc(j.nom)+'</button></div></div>';
  }
  if(prepa.phase==='vote'){
    var cibles=prepa.joueurs.filter(function(id){ return id!==j.id; })
      .map(function(id){
        var a=joueur(D,id), on=prepa.choix===id;
        return '<button class="pr-cible'+(on?' on':'')+'" data-pr-cible="'+id+'" '
          +'style="--c:'+a.couleur+'">'+av(a,38)
          +'<span class="prc-n">'+esc(a.nom)+'</span></button>';
      }).join('');
    return '<div class="pr">'
      +'<div class="pr-qui" style="--c:'+j.couleur+'">'+av(j,34)
      +'<span>'+esc(j.nom)+', choisis ta cible</span></div>'
      +'<p class="pr-texte">Si c’est elle qui remporte la partie, '
      +'tu prendras 10 points. Personne ne verra ton choix.</p>'
      +'<div class="pr-cibles">'+cibles+'</div>'
      +'<div class="barre-action"><button class="btn p xl" data-pr-valide="1"'
      +(prepa.choix?'':' disabled')+'>Valider et masquer</button></div></div>';
  }
  if(prepa.phase==='fini'){
    return '<div class="pr">'
      +'<div class="pr-emo">✅</div>'
      +'<div class="pr-titre">Tout le monde a voté</div>'
      +'<p class="pr-texte">Les cibles restent secrètes jusqu’à la fin de la partie. '
      +'Le décompte les révélera.</p>'
      +'<div class="barre-action"><button class="btn p xl" data-pr-suite="1">'
      +'Continuer</button></div></div>';
  }
  return '';
}

/* ============================================================
   LES RÔLES SECRETS
   Comme à Undercover : chacun pioche à son tour une carte face cachée.
   Elle cache soit un rôle (avec ses remèdes), soit « épargné ».
   Tout le monde sait quels rôles sont en jeu, personne ne sait qui.
   Une carte piochée devient grise : le suivant en prend une autre.
   ============================================================ */
/* Les remèdes : faciles à réaliser. Un seul est tiré au hasard pour chaque
   rôle, à chaque partie, pour varier les combinaisons. « verif » : l'app sait
   le vérifier toute seule (utile au paranoïaque). */
var REMEDES={
  coq:{t:'Tu coques',verif:true},
  gagne:{t:'Tu gagnes une manche',verif:true},
  deuxieme:{t:'Tu es 2e au classement à la fin d’une manche',verif:true},
  score30:{t:'Ton score atteint 30 points',verif:true},
  as:{t:'Tu jettes un as'},
  roirouge:{t:'Tu jettes un roi rouge'},
  dame:{t:'Tu jettes une dame'},
  valet:{t:'Tu jettes un valet'},
  dix:{t:'Tu jettes un 10'},
  sept:{t:'Tu jettes un 7'},
  joker:{t:'Tu jettes un joker'},
  pioche2:{t:'Tu pioches une carte et tu la jettes directement, 2 fois d’affilée'},
  piocher:{t:'Un adversaire te fait piocher une carte'},
  doublon:{t:'Tu poses un doublon'},
  colle:{t:'Tu réussis un collage'},
  collemoi:{t:'Quelqu’un colle une carte de ta main'},
  echange:{t:'Quelqu’un échange une carte avec toi'},
  rouge2:{t:'Tu jettes deux cartes rouges d’affilée'}
};
var ROLES_SECRETS={
  champignon:{emo:'\u{1F344}',nom:'Le champignon empoisonné',titre:'EMPOISONNÉ',
    handicap:'TU NE PEUX PLUS COLLER',sans:['colle']},
  parano:{emo:'\u{1F635}‍\u{1F4AB}',nom:'Le paranoïaque',titre:'PARANOÏAQUE',
    handicap:'TU DOIS COQUER CETTE MANCHE, SINON +10',sans:['coq']},
  marionnette:{emo:'\u{1FA86}',nom:'La marionnette',titre:'MARIONNETTE',
    handicap:'TU COPIES LE JOUEUR AVANT TOI : S’IL JETTE SA 2E CARTE, TU JETTES TA 2E'},
  coeur:{emo:'\u{1F494}',nom:'Le cœur brisé',titre:'CŒUR BRISÉ',
    handicap:'TU NE PEUX PLUS UTILISER LE POUVOIR DES DAMES',sans:['dame']},
  escargot:{emo:'\u{1F40C}',nom:'L’escargot',titre:'ESCARGOT',
    handicap:'TU NE COLLES QU’APRÈS LA PIOCHE DU JOUEUR SUIVANT',sans:['colle']},
  muet:{emo:'\u{1F910}',nom:'Le muet du village',titre:'MUET',
    handicap:'INTERDIT DE PARLER : CHAQUE MOT TE COÛTE 2 POINTS'},
  dechu:{emo:'\u{1F451}',nom:'Le roi déchu',titre:'ROI DÉCHU',
    handicap:'TON ROI ROUGE VAUT 13 AU LIEU DE 0'},
  aimant:{emo:'\u{1F9F2}',nom:'L’aimant à malheur',titre:'AIMANT À MALHEUR',
    handicap:'C’EST TOI QUI PIOCHES LES CARTES DE PÉNALITÉ DES AUTRES'},
  gele:{emo:'\u{1F976}',nom:'Le gelé',titre:'GELÉ',
    handicap:'TU NE PEUX PLUS UTILISER LE POUVOIR DES VALETS',sans:['valet']},
  desseche:{emo:'\u{1F335}',nom:'Le desséché',titre:'DESSÉCHÉ',
    handicap:'SI TU PIOCHES UNE CARTE ROUGE, TU DOIS LA GARDER',sans:['roirouge','rouge2']},
  fige:{emo:'\u{1F9CA}',nom:'Le figé',titre:'FIGÉ',
    handicap:'INTERDIT DE COQUER CETTE MANCHE',sans:['coq']},
  eclipse:{emo:'\u{1F311}',nom:'L’éclipsé',titre:'ÉCLIPSÉ',
    handicap:'TON ROI NOIR VAUT 20 AU LIEU DE 13'},
  mordu:{emo:'\u{1F40D}',nom:'Le mordu',titre:'MORDU',
    handicap:'TES 7 VALENT 17'},
  leste:{emo:'\u{1FAA8}',nom:'Le lesté',titre:'LESTÉ',
    handicap:'TES AS VALENT 11 AU LIEU DE 1'}
};
var CITATIONS=["Le coq chante, mais c’est la poule qui pond.", "Qui coque trop tôt dort dehors.", "La chance sourit aux audacieux, et aux épargnés.", "Petit à petit, l’oiseau fait son nid.", "Garde tes cartes près du cœur.", "Un roi rouge vaut mieux que deux tu l’auras.", "Qui sème le vent récolte la défausse.", "Le silence est d’or, la parole est un collage raté.", "L’habit ne fait pas le moine, la carte ne fait pas le joueur.", "Tant va la cruche à l’eau qu’à la fin elle pioche.", "Rira bien qui coquera le dernier.", "Mieux vaut tard que jamais, sauf pour coller une figure.", "Il ne faut pas vendre la peau de l’ours avant d’avoir coqué.", "Les absents ont toujours tort, les épargnés ont toujours raison.", "Après la pluie vient le beau temps.", "Un tiens vaut mieux que deux tu l’auras.", "Chat échaudé craint l’eau froide.", "La nuit porte conseil, la manche aussi.", "Qui ne tente rien n’a rien.", "Pierre qui roule n’amasse pas mousse.", "L’appétit vient en mangeant, la mémoire en jouant.", "Tout vient à point à qui sait attendre.", "À cœur vaillant rien d’impossible.", "Les bons comptes font les bons amis.", "Plus on est de fous, plus on rit.", "Il faut battre le fer tant qu’il est chaud.", "Aide-toi, le ciel t’aidera.", "Ce qui est fait n’est plus à faire.", "Qui va à la chasse perd sa place.", "Il n’y a pas de fumée sans feu.", "La patience est la clé de la délivrance.", "Le chameau ne voit pas sa propre bosse.", "Celui qui creuse un trou pour son frère y tombe lui-même.", "Le chien aboie, la caravane passe.", "Mange ce qui te plaît, joue ce qui plaît aux autres.", "Une seule main ne peut pas applaudir.", "La langue n’a pas d’os, mais elle brise les os.", "Le temps est un sabre : si tu ne le coupes pas, il te coupe.", "Qui veut le miel supporte les abeilles.", "Celui qui a goûté le miel revient à la ruche.", "La parole est d’argent, le coq est d’or.", "Tu es épargné. Ne souris pas trop fort.", "Respire. Personne ne sait rien.", "Le folklore t’a regardé, puis il est passé à côté.", "Tu es libre comme le vent du désert.", "Ce soir, les étoiles veillent sur toi.", "Tu as la baraka. Ne la gaspille pas.", "Les djinns t’ont oublié pour cette partie.", "Ta grand-mère a prié pour toi.", "Un ange gardien joue dans ton camp.", "Tu dors sur tes deux oreilles ce soir.", "Aucun sort ne t’atteint. Pour l’instant.", "Ton étoile brille plus fort que les autres.", "Tu passes entre les gouttes.", "Le destin a cligné de l’œil dans ta direction.", "Tu as échappé au pire. Profite.", "Calme et discret : c’est ta seule mission.", "Fais comme si de rien n’était.", "Cache ton sourire, on t’observe.", "Ta tête dit tout. Contrôle-la.", "Ferme vite cette carte, mais pas trop vite.", "Lis jusqu’au bout, ça brouille les pistes.", "Prends ton temps, comme si tu étais piégé.", "Garde un air inquiet, ça trompe l’ennemi.", "Fais semblant d’être maudit, ça amuse.", "Le meilleur bluff, c’est l’air innocent.", "Personne ne doit savoir que tu es tranquille.", "Tu peux dormir, mais garde un œil ouvert.", "Le poker face, c’est maintenant.", "Rien dans les mains, rien dans les poches.", "Même le roi rouge t’envie ce soir.", "Tu es plus léger qu’un as.", "Tu es aussi tranquille qu’un roi rouge.", "Le coq te salue, tu es épargné.", "Le marabout a perdu ton adresse.", "Le champignon n’était pas pour toi.", "Les fils de la marionnette ne te touchent pas.", "Les voix dans ta tête se taisent ce soir.", "Ton cœur est entier, ta main aussi.", "Tu cours plus vite que l’escargot.", "La malédiction a raté sa cible.", "Aucun poison, aucun sort, aucun souci.", "Un thé à la menthe et tout ira bien.", "Sers-toi un verre, tu l’as mérité.", "La table est à toi, joue serré.", "Tu as gagné le droit de rien faire de spécial.", "Ce soir, tu es le spectateur privilégié.", "Regarde les autres souffrir avec élégance.", "La vie est belle quand on est épargné.", "Pas de remède à chercher : tu vas bien.", "Le folklore est passé, la paix est restée.", "Le hasard t’a pris dans ses bras.", "Tu as tiré la bonne carte, garde-la secrète.", "Une bonne étoile, ça ne se crie pas sur les toits.", "Le calme avant la tempête… pour les autres.", "Ton seul ennemi, c’est ta mémoire.", "Retiens bien tes deux cartes, c’est tout.", "Joue normalement. C’est déjà beaucoup.", "Rien ne change pour toi, sauf ton sourire.", "Le coq de la chance a chanté pour toi.", "Les bons joueurs ne se vantent pas.", "Ne dis rien, mais savoure.", "Qui se tait consent… à gagner.", "La discrétion est la politesse des chanceux.", "Ce n’est pas ton tour d’être maudit.", "Tu as l’âme légère et la main propre.", "L’œil du mauvais sort regarde ailleurs.", "Laisse les autres chercher leur remède.", "Profite, la prochaine partie sera peut-être moins douce.", "Tu es intouchable… presque.", "Garde ton énergie pour coller.", "Le vent tourne, mais pas contre toi.", "Aujourd’hui, le destin t’aime bien.", "La mer est calme, ton bateau aussi.", "Pas de tempête à l’horizon.", "Ta seule malédiction : devoir garder le secret.", "Tu portes un talisman invisible.", "La main de Fatma te protège.", "Un youyou silencieux pour toi.", "Ton nom n’était pas sur la liste.", "Le sort a tiré quelqu’un d’autre.", "Tu es le témoin innocent de cette soirée.", "Si tu ris maintenant, tu te trahis.", "Fais une petite grimace, pour la forme.", "Soupire un peu, ça rend crédible.", "Ton silence est ta meilleure arme.", "L’innocence te va bien.", "Le folklore t’a jugé trop sage.", "Tu es trop malin pour être piégé.", "Tu es né sous une bonne étoile.", "La chance, c’est de savoir l’attendre.", "Rien n’est écrit, mais ce soir c’est bien parti.", "Il n’y a pas de hasard, il n’y a que des épargnés.", "Le dernier qui rit coque le mieux.", "Celui qui garde son calme garde ses points.", "Le roi noir ne te fait pas peur.", "Les valets peuvent échanger, toi tu restes serein.", "Que la dame rouge veille sur toi.", "Un joker dans la manche, ça ne se montre pas.", "L’étoile filante, c’est toi.", "Une main propre, un esprit libre.", "Les cartes sont avec toi ce soir.", "Le paquet t’a choisi pour être tranquille.", "Tu as évité la cuillère de poison.", "Ce n’était qu’un mauvais rêve, pour les autres.", "Le guérisseur n’aura pas besoin de toi.", "Tu n’as besoin d’aucun remède.", "Ton seul défi : ne rien laisser paraître.", "Pense à autre chose, vite.", "Compte jusqu’à cinq, puis ferme la carte.", "Tu peux relire cette phrase, ça fait passer le temps.", "Encore une ligne, pour faire durer le suspense.", "Un bon menteur lit lentement.", "Le temps passe, et toi tu restes épargné.", "Ce soir, tu joues pour le plaisir.", "Ni poison, ni fils, ni voix. Juste toi.", "Le folklore s’est trompé de porte.", "Le sort a frappé chez le voisin.", "Ta chance est un secret bien gardé.", "Les murs ont des oreilles, tais-toi.", "Rien à signaler, mon capitaine.", "Repos, soldat. Pas de mission spéciale.", "Tu es la normalité dans ce chaos.", "Dans le doute, souris poliment.", "Tu peux jouer les yeux fermés… presque.", "L’important, c’est de participer. Et d’être épargné.", "Tu reçois la bénédiction du coq.", "Que ta main soit légère et tes points petits.", "Le paradis des cartes t’ouvre ses portes.", "Les dieux du jeu te sont favorables.", "Une partie tranquille t’attend. Ou pas.", "Épargné, mais pas invincible.", "Ta chance ne fait pas tout. Ta mémoire, si.", "Si tu oublies tes cartes, ce sera ta faute.", "Pas d’excuse ce soir : tu es épargné.", "Mon garçon, le folklore t’a laissé filer.", "Va, et ne coque pas trop tôt.", "Le destin t’a souri. Rends-lui la politesse.", "Tu peux remercier ta bonne étoile.", "Ta mère serait fière de toi.", "Le ciel est dégagé au-dessus de ta tête.", "Pas un nuage, pas un sort.", "La fortune favorise les esprits tranquilles.", "Le meilleur remède, c’est de ne pas être malade.", "Tu es en pleine forme pour cette partie.", "Le folklore te laisse en paix, ne le provoque pas."];
function remedesPossibles(cle){
  var r=ROLES_SECRETS[cle], sans=r.sans||[];
  return Object.keys(REMEDES).filter(function(k){
    return sans.indexOf(k)<0&&(!r.seulVerif||REMEDES[k].verif); });
}
var folkRoles=null;   /* les rôles en jeu */
/* les rôles secrets sont optionnels : coupés par défaut */
function rolesOn(){ var F=folkloreEtat(); return !!F.rolesOn; }
function rolesListe(){
  if(!folkRoles) folkRoles=[];
  return folkRoles;
}
function rolesEnJeu(n){ if(!rolesOn()) return []; return rolesListe().filter(function(k){ return ROLES_SECRETS[k]; }).slice(0,Math.max(0,n-1)); }
function blocChoixRoles(n){
  var l=rolesListe(), actifs=rolesEnJeu(n), max=Math.max(0,n-1);
  var puces=l.map(function(k){
    var r=ROLES_SECRETS[k], dedans=actifs.indexOf(k)>=0;
    return '<span class="ro-puce'+(dedans?'':' hors')+'">'+r.emo+' '+esc(r.nom)
      +'<button class="ro-x" data-role-suppr="'+k+'" aria-label="Retirer">✕</button></span>';
  }).join('');
  var autres=Object.keys(ROLES_SECRETS).filter(function(k){ return l.indexOf(k)<0; });
  var peut=l.length<max&&autres.length>0;
  var tete='<div class="switch" style="margin:0"><span><b>\u{1F3AD} Rôles secrets</b><br>'
    +'<span style="font-size:12.5px;color:var(--dim2)">optionnel : chacun pioche un rôle en secret</span></span>'
    +'<button class="tog '+(rolesOn()?'on':'')+'" data-roles-on="1" aria-pressed="'+(rolesOn()?'true':'false')+'"><i></i></button></div>';
  if(!rolesOn()) return tete+'<p class="aide" style="margin-top:8px">Désactivés : on joue sans rôles secrets.</p>';
  return tete+'<div style="height:12px"></div>'
    +(puces?'<div class="ro-puces">'+puces+'</div>':'')
    +(roleFen?fenetreTirage('<div class="eyebrow" style="text-align:center">\u{1F3AD} Rôle secret</div>'
        +'<h2 style="text-align:center;margin:4px 0 12px">Tirage d’un rôle</h2>'+fenetreRepos(roleFen,rangeeRole),'rolefen'):'')
    +'<div class="duo" style="margin-top:10px">'
      +'<button class="btn" data-role-tirer="1"'+((!peut||roleAnim)?' disabled':'')+'>\u{1F3B0} Tirer un rôle</button>'
      +'<button class="btn" data-role-choix="1"'+(!autres.length||l.length>=max?' disabled':'')+'>➕ Choisir</button></div>'
    +(roleChoixOuvert&&autres.length&&l.length<max?'<div class="ro-puces" style="margin-top:10px">'+autres.map(function(k){
        var r=ROLES_SECRETS[k]; return '<button class="jeton" data-role-ajout="'+k+'"><span style="font-size:18px">'+r.emo+'</span>'+esc(r.nom)+'</button>'; }).join('')+'</div>':'')
    +'<p class="aide" style="margin-top:8px">'+(actifs.length
      ?actifs.length+' rôle'+(actifs.length>1?'s':'')+' en jeu, '+(n-actifs.length)+' épargné'+(n-actifs.length>1?'s':'')
        +'. Avant chaque manche, on tire de nouveaux rôles à la machine (ou on joue une manche sans) et chacun repioche une carte en secret. Un remède est tiré pour chaque rôle.'
      :'Aucun rôle secret pour cette partie.')
    +(l.length>max?' Au plus '+max+' rôle'+(max>1?'s':'')+' avec '+n+' joueurs.':'')+'</p>';
}
var roleChoixOuvert=false, roleAnim=false, roleFen=null;
function rangeeRole(k,cls){
  var r=ROLES_SECRETS[k];
  return '<div class="sl-r pv'+(cls?' '+cls:'')+'" style="--c:#FF3B5C">'
    +'<span class="sl-pe">'+r.emo+'</span><span>'+esc(r.nom)+'</span></div>';
}
function panneauRoles(e,restants){
  return '<div class="ro-pan"><div class="ro-box"><div class="ro-bt">Épargnés</div>'
      +'<div class="ro-bv">\u{1F607} '+restants+'</div></div>'
    +'<div class="ro-box"><div class="ro-bt">Rôles en jeu</div><div class="ro-bv">'
      +e.roles.map(function(k){ return '<span title="'+esc(ROLES_SECRETS[k].nom)+'">'+ROLES_SECRETS[k].emo+'</span>'; }).join(' ')
    +'</div></div></div>';
}
function carteRoleHTML(cle,remede,citation){
  var r=ROLES_SECRETS[cle];
  if(!r) return '<div class="ro-rev sauf"><div class="ro-re">\u{1F607}</div>'
    +'<div class="ro-rn">ÉPARGNÉ</div><p class="ro-cit">« '+esc(citation||auHasard(CITATIONS))+' »</p></div>';
  var rm=REMEDES[remede];
  return '<div class="ro-rev piege"><div class="ro-re">'+r.emo+'</div>'
    +'<div class="ro-rn">'+esc(r.titre)+'</div><p class="ro-hd">'+esc(r.handicap)+'</p>'
    +(rm?'<div class="ro-rt">\u{1F48A} Remède</div><p class="ro-rm">'+esc(rm.t)+'</p>':'')+'</div>';
}
function ecranRoles(e){
  if(!prepa.deck){
    var d=e.roles.slice(); while(d.length<prepa.joueurs.length) d.push(null);
    for(var i=d.length-1;i>0;i--){ var k=Math.floor(Math.random()*(i+1)), x=d[i]; d[i]=d[k]; d[k]=x; }
    prepa.deck=d; prepa.pris=d.map(function(){ return false; }); prepa.qui=0;
    prepa.secret.remedes={};
    e.roles.forEach(function(k){ prepa.secret.remedes[k]=auHasard(remedesPossibles(k)); });
    if(prepa.phase!=='intro') prepa.phase='intro';
  }
  var restants=prepa.deck.filter(function(c){ return !c; }).length;   /* total fixe : un compteur qui baisse trahirait les épargnés */
  var j=joueur(D,prepa.joueurs[prepa.qui]);
  if(prepa.phase==='intro'){
    return '<div class="pr"><div class="pr-emo">\u{1F3AD}</div><div class="pr-titre">'+(e.manche?'Rôles secrets · manche '+e.manche:'Les rôles secrets')+'</div>'
      +'<p class="pr-texte">Chacun à son tour pioche une carte. Elle cache un rôle avec son remède, ou te laisse épargné. '
      +'Tout le monde sait quels rôles sont en jeu, personne ne sait qui les a.</p>'
      +panneauRoles(e,restants)
      +'<div class="barre-action"><button class="btn p xl" data-ro-go="1">Commencer la pioche</button></div></div>';
  }
  if(prepa.phase==='passe'){
    return '<div class="pr masque"><div class="pr-cadenas">\u{1F910}</div>'
      +'<div class="pr-passe">Passe le téléphone à</div>'
      +'<div class="pr-nom" style="color:'+j.couleur+'">'+esc(j.nom)+'</div>'
      +'<p class="pr-texte">Les autres ne regardent pas.</p>'
      +'<div class="barre-action"><button class="btn p xl" data-ro-moi="1">C’est moi, '+esc(j.nom)+'</button></div></div>';
  }
  if(prepa.phase==='choix'){
    var cartes=prepa.deck.map(function(c,i){
      return '<button class="ro-c'+(prepa.pris[i]?' pris':'')+'" data-ro-carte="'+i+'"'+(prepa.pris[i]?' disabled':'')+'>'
        +'<span class="ro-ci">'+(prepa.pris[i]?'✖':'?')+'</span></button>';
    }).join('');
    return '<div class="pr"><div class="ro-qui" style="color:'+j.couleur+'">'+esc(j.nom)+'</div>'
      +'<div class="ro-sous">Choisis une carte</div>'
      +panneauRoles(e,restants)
      +'<div class="ro-grille">'+cartes+'</div></div>';
  }
  if(prepa.phase==='vu'){
    return '<div class="pr"><div class="ro-qui" style="color:'+j.couleur+'">'+esc(j.nom)+'</div>'
      +'<div class="ro-sous">Ta carte</div>'+carteRoleHTML(prepa.deck[prepa.carte],prepa.secret.remedes[prepa.deck[prepa.carte]])
      +'<div class="barre-action"><button class="btn p xl" data-ro-cache="1">J’ai lu, je cache</button></div></div>';
  }
  if(prepa.phase==='fini'){
    return '<div class="pr"><div class="pr-emo">✅</div><div class="pr-titre">Tout le monde a pioché</div>'
      +'<p class="pr-texte">Gardez votre rôle pour vous. En cas d’oubli, le bouton « Revoir mon rôle secret » reste sur l’écran de partie.</p>'
      +panneauRoles(e,restants)
      +'<div class="barre-action"><button class="btn p xl" data-pr-suite="1">'+(e.manche?'C’est parti pour la manche '+e.manche:'Lancer la partie')+'</button></div></div>';
  }
  return '';
}
function brancherRoles(){
  var on=function(sel,fn){ var x=$(sel); if(x) x.onclick=fn; };
  on('[data-ro-go]',function(){ prepa.phase='passe'; retour('choix'); render(); });
  on('[data-ro-moi]',function(){ prepa.phase='choix'; retour('clic'); render(); });
  $$('[data-ro-carte]').forEach(function(b){ b.onclick=function(){
    var i=Number(b.getAttribute('data-ro-carte')); if(prepa.pris[i]) return;
    prepa.carte=i; prepa.phase='vu'; retour('badge'); render(); }; });
  on('[data-ro-cache]',function(){
    var i=prepa.carte; prepa.pris[i]=true;
    prepa.secret.roles=prepa.secret.roles||{};
    prepa.secret.roles[prepa.joueurs[prepa.qui]]=prepa.deck[i]||null;
    prepa.qui++; prepa.carte=null;
    prepa.phase=prepa.qui>=prepa.joueurs.length?'fini':'passe';
    retour('manche'); render();
  });
}

/* ---------- pouvoir de manche tiré en secret : pioche de cartes ---------- */
function cartePouvoirHTML(k,cible){
  if(!k) return '<div class="ro-rev sauf"><div class="ro-re">\u{1F607}</div>'
    +'<div class="ro-rn">RIEN POUR TOI</div><p class="ro-cit">« '+esc(auHasard(CITATIONS))+' »</p></div>';
  var d=TIRS[k];
  return '<div class="ro-rev pouv"><div class="ro-re">'+d.emo+'</div>'
    +'<div class="ro-rn">'+esc(d.carte)+'</div><p class="ro-hd" style="font-weight:700;font-size:15.5px">'+esc(d.dit)+'</p>'
    +(cible?'<p class="ro-rm" style="margin-top:12px">\u{1F3AF} Ta cible : '+esc(joueur(D,cible).nom)+'</p>':'')+'</div>';
}
function ecranPouvoirCache(e){
  var d=TIRS[e.cle];
  if(!prepa.deck){
    var dk=[e.cle]; while(dk.length<prepa.joueurs.length) dk.push(null);
    for(var i=dk.length-1;i>0;i--){ var r=Math.floor(Math.random()*(i+1)), x=dk[i]; dk[i]=dk[r]; dk[r]=x; }
    prepa.deck=dk; prepa.pris=dk.map(function(){ return false; }); prepa.qui=0; prepa.phase='intro';
  }
  var j=joueur(D,prepa.joueurs[prepa.qui]);
  if(prepa.phase==='intro')
    return '<div class="pr"><div class="pr-emo">'+d.emo+'</div><div class="pr-titre">'+esc(d.titre)+' · manche '+e.manche+'</div>'
      +'<p class="pr-texte">Chacun à son tour pioche une carte. Une seule cache '+esc(d.titre.toLowerCase())
      +'. Les autres ne cachent rien. Personne ne saura qui l’a.</p>'
      +'<div class="barre-action"><button class="btn p xl" data-pc-go="1">Commencer la pioche</button></div></div>';
  if(prepa.phase==='passe')
    return '<div class="pr masque"><div class="pr-cadenas">\u{1F910}</div>'
      +'<div class="pr-passe">Passe le téléphone à</div>'
      +'<div class="pr-nom" style="color:'+j.couleur+'">'+esc(j.nom)+'</div>'
      +'<p class="pr-texte">Les autres ne regardent pas.</p>'
      +'<div class="barre-action"><button class="btn p xl" data-pc-moi="1">C’est moi, '+esc(j.nom)+'</button></div></div>';
  if(prepa.phase==='choix'){
    var cartes=prepa.deck.map(function(c,i){
      return '<button class="ro-c'+(prepa.pris[i]?' pris':'')+'" data-pc-carte="'+i+'"'+(prepa.pris[i]?' disabled':'')+'>'
        +'<span class="ro-ci">'+(prepa.pris[i]?'\u2716':'?')+'</span></button>'; }).join('');
    return '<div class="pr"><div class="ro-qui" style="color:'+j.couleur+'">'+esc(j.nom)+'</div>'
      +'<div class="ro-sous">Choisis une carte</div><div class="ro-grille">'+cartes+'</div></div>';
  }
  if(prepa.phase==='vu'){
    var mien=prepa.deck[prepa.carte], cibles='';
    if(mien==='traitre'){
      cibles='<div class="pr-cibles" style="margin-top:12px">'+prepa.joueurs.filter(function(id){ return id!==j.id; }).map(function(id){
        var a=joueur(D,id), on=prepa.cible===id;
        return '<button class="pr-cible'+(on?' on':'')+'" data-pc-cible="'+id+'" style="--c:'+a.couleur+'">'+av(a,34)
          +'<span class="prc-n">'+esc(a.nom)+'</span></button>'; }).join('')+'</div>';
    }
    return '<div class="pr"><div class="ro-qui" style="color:'+j.couleur+'">'+esc(j.nom)+'</div>'
      +'<div class="ro-sous">Ta carte</div>'+cartePouvoirHTML(mien,null)+cibles
      +'<div class="barre-action"><button class="btn p xl" data-pc-cache="1"'
      +((mien==='traitre'&&!prepa.cible)?' disabled':'')+'>'+(mien==='traitre'?'Valider ma cible et cacher':'J’ai lu, je cache')+'</button></div></div>';
  }
  if(prepa.phase==='fini')
    return '<div class="pr"><div class="pr-emo">\u2705</div><div class="pr-titre">Tout le monde a pioché</div>'
      +'<p class="pr-texte">Gardez le secret. « Revoir ma carte de pouvoir » reste disponible sur l’écran de partie.</p>'
      +'<div class="barre-action"><button class="btn p xl" data-pr-suite="1">Continuer</button></div></div>';
  return '';
}
function brancherPouvoirCache(){
  var on=function(sel,fn){ var x=$(sel); if(x) x.onclick=fn; };
  on('[data-pc-go]',function(){ prepa.phase='passe'; retour('choix'); render(); });
  on('[data-pc-moi]',function(){ prepa.phase='choix'; retour('clic'); render(); });
  $$('[data-pc-carte]').forEach(function(b){ b.onclick=function(){
    var i=Number(b.getAttribute('data-pc-carte')); if(prepa.pris[i]) return;
    prepa.carte=i; prepa.cible=null; prepa.phase='vu'; retour('badge'); render(); }; });
  $$('[data-pc-cible]').forEach(function(b){ b.onclick=function(){ prepa.cible=b.getAttribute('data-pc-cible'); retour('choix'); render(); }; });
  on('[data-pc-cache]',function(){
    var i=prepa.carte; prepa.pris[i]=true;
    if(prepa.deck[i]){ prepa.secret.qui=prepa.joueurs[prepa.qui]; if(prepa.cible) prepa.secret.cible=prepa.cible; }
    prepa.qui++; prepa.carte=null; prepa.cible=null;
    prepa.phase=prepa.qui>=prepa.joueurs.length?'fini':'passe';
    retour('manche'); render();
  });
}
/* revoir son rôle pendant la partie, à l'abri des regards */
function ouvrirRevoirRole(){
  var p=folkloreEtat().partie; if(!p) return;
  var rc=rolesCourants(p); if(!rc) return;
  var dessiner=function(qui,montre){
    var corps;
    if(!qui){
      corps='<h2>Revoir mon rôle</h2><p class="aide" style="margin-bottom:12px">Touche ton nom. Les autres détournent les yeux.</p>'
        +'<div class="pr-cibles">'+Object.keys(rc.roles).map(function(id){ var a=joueur(D,id);
          return '<button class="pr-cible" data-rr-qui="'+id+'" style="--c:'+a.couleur+'">'+av(a,34)
            +'<span class="prc-n">'+esc(a.nom)+'</span></button>'; }).join('')+'</div>';
    } else if(!montre){
      var a=joueur(D,qui);
      corps='<div class="pr masque" style="padding:10px 0"><div class="pr-cadenas">\u{1F910}</div>'
        +'<div class="pr-nom" style="color:'+a.couleur+'">'+esc(a.nom)+'</div>'
        +'<p class="pr-texte">Seul '+esc(a.nom)+' regarde.</p>'
        +'<button class="btn p xl" style="width:100%;margin-top:14px" data-rr-voir="1">Afficher mon rôle</button></div>';
    } else corps=carteRoleHTML(rc.roles[qui],(rc.remedes||{})[rc.roles[qui]]);
    $('#modale').innerHTML='<div class="ov" id="ov"><div class="feuille"><div class="poignee"></div>'+corps
      +'<div class="pied"><button class="btn" data-fermer="1">'+(montre?'Je cache':'Fermer')+'</button></div></div></div>';
    var ov=$('#ov'); if(ov&&ov.addEventListener) ov.addEventListener('click',function(e){ if(e.target.id==='ov') fermerModale(); });
    var bf=$('[data-fermer]'); if(bf) bf.onclick=fermerModale;
    $$('[data-rr-qui]').forEach(function(b){ b.onclick=function(){ dessiner(b.getAttribute('data-rr-qui'),false); }; });
    var bv=$('[data-rr-voir]'); if(bv) bv.onclick=function(){ dessiner(qui,true); };
  };
  dessiner(null,false);
}

/* ---------- enchaînement ---------- */
function brancherPrepa(){
  if(!prepa) return;
  brancherRoles();
  brancherPouvoirCache();
  var on=function(sel,fn){ var e=$(sel); if(e) e.onclick=fn; };
  on('[data-pr-go]',function(){
    prepa.phase='passe'; prepa.qui=0; prepa.choix=null;
    retour('choix'); render();
  });
  on('[data-pr-moi]',function(){
    prepa.phase='vote'; prepa.choix=null; retour('clic'); render();
  });
  $$('[data-pr-cible]').forEach(function(b){
    b.onclick=function(){ prepa.choix=b.getAttribute('data-pr-cible');
      retour('choix'); render(); };
  });
  on('[data-pr-valide]',function(){
    if(!prepa.choix) return;
    prepa.secret.traitres=prepa.secret.traitres||{};
    prepa.secret.traitres[prepa.joueurs[prepa.qui]]=prepa.choix;
    prepa.qui++; prepa.choix=null;
    prepa.phase=(prepa.qui>=prepa.joueurs.length)?'fini':'passe';
    retour(prepa.phase==='fini'?'badge':'manche');
    render();
  });
  on('[data-pr-suite]',function(){
    prepa.i++;
    if(prepa.i>=prepa.etapes.length){
      var s=prepa.secret, f=prepa.fini;
      prepa=null; f(s);
    } else {
      prepa.phase='intro'; prepa.qui=0; prepa.choix=null;
      render();
    }
  });
}

/* ---------- révélation en fin de partie ---------- */
/* les rôles dévoilés : qui avait quoi, et le +10 du paranoïaque, à la main */
function blocRolesReveles(p,rr,titre){
  var lr=Object.keys(rr.roles).map(function(id){
    var j=joueur(D,id), cle=rr.roles[id], r=ROLES_SECRETS[cle];
    var rm=(rr.remedes||{})[cle];
    var pris=(rr.paranoPris||{})[id];
    var fin=false;
    var bouton=(cle==='parano'&&!fin)?(pris
        ?'<span class="rv-ok">+10 compté</span><button class="btn lien" data-parano-annule="'+id+'">annuler</button>'
        :'<button class="btn rouge rv-b" data-parano="'+id+'">+10</button>'):'';
    return '<div class="rv'+(r?' rate':' sauf')+'">'+av(j,30)+'<span class="rv-n">'+esc(j.nom)+'</span>'
      +'<span class="rv-f">'+(r?r.emo+' '+esc(r.nom)+(rm&&REMEDES[rm]?' · remède : '+esc(REMEDES[rm].t.toLowerCase()):''):'épargné')+'</span>'
      +bouton+'</div>';
  }).join('');
  return bloc('<h2 style="margin-bottom:6px">\u{1F3AD} '+esc(titre||'Les rôles secrets')+'</h2>'
    +'<p class="aide" style="margin-bottom:12px">Le paranoïaque n’a pas coqué ni trouvé son remède ? Touche +10 : l’app les ajoute à son score de la manche.</p>'+lr);
}
/* ---------- rôles secrets : une nouvelle pioche à chaque manche ----------
   p.rolesM[k] = {roles:{joueur:rôle|null}, remedes:{rôle:remède}, revele, paranoPris}
   pour la manche k+1. Les anciennes parties (une seule pioche) sont reprises. */
function rolesM(p){
  if(!p||!p.secret) return null;
  if(!p.rolesM&&p.secret.roles){
    p.rolesM=[{roles:p.secret.roles,remedes:p.secret.remedes||{},revele:p.secret.revele,paranoPris:p.secret.paranoPris}];
    p.secret.nbRoles=Object.keys(p.secret.roles).filter(function(k){ return p.secret.roles[k]; }).length;
  }
  return p.rolesM||null;
}
function rolesActifs(p){ return !!(rolesM(p)&&p.secret.nbRoles); }
function rolesCourants(p){ var l=rolesM(p); return l?(l[p.manches.length]||null):null; }
function rolesDerniere(p){ var l=rolesM(p); return (l&&p.manches.length)?(l[p.manches.length-1]||null):null; }
function rolesAttendent(p){ return !p.fait&&rolesActifs(p)&&!rolesCourants(p); }
function blocRolesManche(p,mode){
  if(!rolesActifs(p)) return '';
  var out='', der=rolesDerniere(p), L=p.manches.length;
  if(der&&!der.saute&&mode!=='plan'){
    if(der.revele) out+=blocRolesReveles(p,der,'Rôles de la manche '+L);
    else if(confirmer==='reveler')
      out+='<div class="conf"><div class="conft">Révéler les rôles de la manche '+L+' ?</div>'
        +'<div class="duo"><button class="btn" data-conf-non="1">Non</button>'
        +'<button class="btn rouge" data-reveler-ok="1">Oui, révéler</button></div></div>';
    else out+='<button class="btn" style="width:100%;margin-bottom:12px" data-reveler="1">\u{1F3AD} Révéler les rôles de la manche '+L+'</button>';
  }
  var cur=rolesCourants(p);
  if(!cur&&mode!=='plan') return out;
  if(!cur){
    var plan=p.rolesPlan||[], max=Math.max(0,encoreEnJeu(p,D.limite).length-1);
    var autres=Object.keys(ROLES_SECRETS).filter(function(k){ return plan.indexOf(k)<0; });
    var peut=plan.length<max&&autres.length>0;
    /* une seule machine à l'écran : celle des rôles attend la fin des tirages des pouvoirs */
    var machineLibre=tirsPouvoirsPrets(p);
    var puces=plan.map(function(k){ var r=ROLES_SECRETS[k];
      return '<span class="ro-puce">'+r.emo+' '+esc(r.nom)
        +'<button class="ro-x" data-rm-suppr="'+k+'" aria-label="Retirer">\u2715</button></span>'; }).join('');
    out+=bloc('<div class="eyebrow">\u{1F3AD} Rôles secrets · manche '+(L+1)+'</div>'
      +'<p class="aide" style="margin:6px 0 12px">Nouvelle manche, nouveaux rôles : tire-les à la machine '
      +'(au plus '+max+'), puis chacun repioche une carte.</p>'
      +(puces?'<div class="ro-puces" style="margin-bottom:12px">'+puces+'</div>':'')
      +(peut&&machineLibre?fenetreRepos(autres,rangeeRole):'')
      +(peut&&!machineLibre?'<p class="aide">Termine d’abord les tirages des pouvoirs ci-dessus.</p>':'')
      +'<div class="duo" style="margin:12px 0">'
        +'<button class="btn" data-rm-tirer="1"'+((!peut||!machineLibre||roleAnim)?' disabled':'')+'>\u{1F3B0} Tirer un rôle</button>'
        +'<button class="btn" data-rm-choix="1"'+(!peut?' disabled':'')+'>\u2795 Choisir</button></div>'
      +(rmChoixOuvert&&peut?'<div class="ro-puces" style="margin-bottom:12px">'+autres.map(function(k){
          var r=ROLES_SECRETS[k]; return '<button class="jeton" data-rm-ajout="'+k+'"><span style="font-size:18px">'+r.emo+'</span>'+esc(r.nom)+'</button>'; }).join('')+'</div>':'')
      +'<button class="btn p xl" style="width:100%" data-ro-distrib="1"'+(plan.length?'':' disabled')+'>\u{1F0CF} Distribuer '
      +(plan.length?plan.length+' rôle'+(plan.length>1?'s':''):'les rôles')+'</button>'
      +'<button class="btn lien" style="width:100%" data-ro-passer="1">Jouer cette manche sans rôles</button>','tirage');
  } else if(!cur.saute&&mode!=='plan') out+='<button class="btn" style="width:100%;margin-bottom:14px" data-revoir-role="1">\u{1F512} Revoir mon rôle secret</button>';
  return out;
}
/* ---------- les fenêtres de tirage ----------
   Plus de machines empilées sur l'écran : chaque tirage s'ouvre dans une
   fenêtre, l'un après l'autre. La croix la ferme ; un bouton la rouvre. */
var fenFermee={};
function fenetreTirage(contenu,cle){
  return '<div class="fen-tir"><div class="fen-in">'
    +'<button class="fen-x" data-fen-fermer="'+cle+'" aria-label="Fermer">\u2715</button>'+contenu+'</div></div>';
}
function tiragesEnAttente(p){
  if(p.fait) return null;
  if(!tirsPouvoirsPrets(p)) return 'pouvoirs';
  if(rolesAttendent(p)) return 'roles';
  return null;
}
function blocTiragesPartie(p){
  var att=tiragesEnAttente(p), cle='m'+p.manches.length+':'+att;
  if(relRoue&&chaosEnJeu(p)){ var rv=regleDe(relRoue); return blocTirs(p)+'<div class="fen-tir"><div class="fen-in">'+bloc('<div class="eyebrow">\u{1F3B2} Chaos total · manche '+(p.manches.length+1)+'</div>'
    +'<h2 style="margin:2px 0 6px">On remplace '+rv.emo+' '+esc(rv.nom)+'</h2><p class="aide" style="text-align:center;margin:0 0 12px">Les autres pouvoirs ne bougent pas.</p>'+roueSVG(chaosAngle,null),'tirage')+'</div></div>'; }
  if(!att) return blocTirs(p)+blocTornade(p)+blocRolesManche(p);
  var contenu=att==='pouvoirs'?blocTirs(p):(blocRolesManche(p)+blocRolesManche(p,'plan'));
  var titre=att==='pouvoirs'?'\u{1F3B0} Tirages de la manche '+(p.manches.length+1):'\u{1F3AD} Rôles secrets de la manche '+(p.manches.length+1);
  return blocTornade(p)+(att==='roles'&&!fenFermee[cle]?'':blocRolesManche(p))
    +bloc('<div class="fen-rappel"><div><div class="eyebrow">À faire avant de noter</div><b>'+titre+'</b></div>'
      +'<button class="btn p" data-fen-ouvrir="'+cle+'">Ouvrir</button></div>')
    +(fenFermee[cle]?'':fenetreTirage(contenu,cle));
}
var rmChoixOuvert=false;
function brancherPlanRoles(){
  var p=folkloreEtat().partie; if(!p) return;
  var bt=$('[data-rm-tirer]');
  if(bt) bt.onclick=function(){
    if(roleAnim) return;
    var plan=p.rolesPlan=p.rolesPlan||[];
    var autres=Object.keys(ROLES_SECRETS).filter(function(k){ return plan.indexOf(k)<0; });
    if(!autres.length) return; var k=auHasard(autres);
    roleAnim=true; bt.disabled=true; rmChoixOuvert=false; retour('choix');
    animerTirage(autres,k,function(){
      roleAnim=false; var q=folkloreEtat().partie; if(!q) return;
      (q.rolesPlan=q.rolesPlan||[]).push(k); sauver(); retour('roueFin'); render();
      toast(ROLES_SECRETS[k].emo+'  '+ROLES_SECRETS[k].nom,'ok');
    },rangeeRole);
  };
  var bc=$('[data-rm-choix]');
  if(bc) bc.onclick=function(){ rmChoixOuvert=!rmChoixOuvert; retour('clic'); render(); };
  $$('[data-rm-ajout]').forEach(function(b){ b.onclick=function(){
    (p.rolesPlan=p.rolesPlan||[]).push(b.getAttribute('data-rm-ajout')); rmChoixOuvert=false; sauver(); retour('clic'); render(); }; });
  $$('[data-rm-suppr]').forEach(function(b){ b.onclick=function(){
    var c=b.getAttribute('data-rm-suppr'); p.rolesPlan=(p.rolesPlan||[]).filter(function(x){ return x!==c; });
    sauver(); retour('clic'); render(); }; });
}
function distribuerRolesManche(){
  var p=folkloreEtat().partie; if(!p||!rolesActifs(p)) return;
  var act=encoreEnJeu(p,D.limite), n=p.manches.length;
  var roles=(p.rolesPlan||[]).slice(0,Math.max(0,act.length-1));
  if(!roles.length) return;
  p.rolesPlan=[];
  prepa={etapes:[{prep:'roles',roles:roles,manche:n+1}],i:0,joueurs:act.slice(),
    phase:'intro',qui:0,choix:null,secret:{},fini:function(s){
      var q=folkloreEtat().partie; if(!q) return;
      q.rolesM=q.rolesM||[]; q.rolesM[n]={roles:s.roles||{},remedes:s.remedes||{}};
      sauver(); render(); retour('choix');
    }};
  retour('choix'); render(); if(window.scrollTo) window.scrollTo(0,0);
}
function rolesRecap(p){
  var l=rolesM(p); if(!l||!l.length) return '';
  var lignes=l.map(function(rr,k){
    if(!rr) return '';
    var b=Object.keys(rr.roles).filter(function(id){ return rr.roles[id]; }).map(function(id){
      var r=ROLES_SECRETS[rr.roles[id]];
      return '<span>'+(r?r.emo:'')+' '+esc(joueur(D,id).nom)+(r?' · '+esc(r.nom):'')
        +((rr.paranoPris||{})[id]?' <b class="tr-plus">+10</b>':'')+'</span>';
    }).join('');
    return b?'<div class="tr-ligne"><span class="tr-m">M'+(k+1)+'</span>'+b+'</div>':'';
  }).join('');
  return lignes?bloc('<h2 style="margin-bottom:10px">\u{1F3AD} Les rôles secrets, manche par manche</h2><div class="tr-recap">'+lignes+'</div>'):'';
}
function revelerSecrets(p){
  if(!p||!p.secret) return '';
  var out='';
  if(rolesM(p)) out+=rolesRecap(p);
  if(p.secret.traitres){
    var lignes=Object.keys(p.secret.traitres).map(function(id){
      var a=joueur(D,id), c=joueur(D,p.secret.traitres[id]);
      var perdu=(p.premier===p.secret.traitres[id]);
      return '<div class="rv'+(perdu?' rate':' sauf')+'">'
        +av(a,30)+'<span class="rv-n">'+esc(a.nom)+'</span>'
        +'<span class="rv-f">visait</span>'
        +av(c,30)+'<span class="rv-c">'+esc(c.nom)+'</span>'
        +'<span class="rv-p">'+(perdu?'+10':'—')+'</span></div>';
    }).join('');
    out+=bloc('<h2 style="margin-bottom:4px">\u{1F575}️ Les traîtres</h2>'
      +'<p class="aide" style="margin-bottom:14px">Ceux qui avaient misé sur le vainqueur '
      +'prennent 10 points.</p>'+lignes);
  }
  return out;
}

/* ============================================================
   L'HISTORIQUE DES PARTIES FOLKLORIQUES
   Chaque partie finie garde : date, règles, classement avec les
   totaux, nombre de manches, rôles et tirages de chaque manche.
   Les anciennes fiches (date, règles, gagnant, manches) restent lisibles.
   ============================================================ */
var folkHist=false;
/* une partie n'a qu'une fiche, même si on annule la dernière manche et qu'on la renote */
function rangerFicheFolk(F,p){ var f=ficheFolk(p); oterFicheFolk(F,p); F.historique.push(f); }
function oterFicheFolk(F,p){ var k=p.pid||p.debut||p.id; if(k) F.historique=F.historique.filter(function(h){ return h.pid!==k; }); }
function ficheFolk(p){
  var t=cumuls(p);
  var ordre=[p.premier].concat(p.elimines.slice().reverse());
  p.joueurs.forEach(function(id){ if(ordre.indexOf(id)<0) ordre.push(id); });
  var nomDe=function(id){ var j=joueur(D,id); return j?j.nom:'?'; };
  var f={date:p.enligne&&p.fin||Date.now(),regles:p.regles.slice(),gagnant:nomDe(p.premier),manches:p.manches.length,
    classement:ordre.filter(Boolean).map(function(id){ return {id:id,nom:nomDe(id),total:t[id]}; }),
    coqs:p.manches.filter(function(m){ return m.coq; }).length};
  if(p.debut) f.duree=Math.round(((p.enligne&&p.fin||Date.now())-p.debut)/60000);
  f.pid=p.pid||p.debut||p.id; if(p.enligne) f.enligne=true;
  /* par joueur : manches gagnées et coqs, pour l'XP et les stats tous modes */
  f.det={}; p.joueurs.forEach(function(id){ var d={n:0,pts:0,mg:0,ct:0,cr:0};
    p.manches.forEach(function(m){ var v=(m.scores||{})[id]; if(v===undefined||v===null) return; v=Number(v); d.n++; d.pts+=v; if(v<=0) d.mg++; if(m.coq===id){ d.ct++; if(v<=0) d.cr++; } });
    if(p.premier===id){ var xx=xpExploits(p,id,D.limite); if(xx) d.x=xx; }
    f.det[id]=d; });
  /* fruits défendus : qui l'avait, combien de fois utilisé */
  if(p.fruits&&p.fruits.length) f.fruits=p.fruits.map(function(x){ return {cle:x.cle,qui:nomDe(x.qui),util:x.util||0}; });
  if(p.roles){ f.roles={}; Object.keys(p.roles).forEach(function(k){ f.roles[k]=nomDe(p.roles[k]); }); }
  if(rolesM(p)){ f.rolesParManche=p.rolesM.map(function(rr){ var o={};
    if(rr) Object.keys(rr.roles).forEach(function(id){ if(rr.roles[id]) o[nomDe(id)]=rr.roles[id]; }); return o; }); }
  if(p.tirs&&p.tirs.length){
    f.tirs=p.manches.map(function(m,i){
      var t0=p.tirs[i]||{}, o={};
      Object.keys(t0).forEach(function(k){
        if(k==='exclu') return;
        if(k==='touche'||k==='tornade'||k==='effets'||k==='pouvoir'||k==='pouvoirs'||k==='roue') o[k]=t0[k];
        else if(TIRS[k]&&TIRS[k].carte===true) o[k]=t0[k];
        else o[k]=nomDe(t0[k]);
      });
      return o;
    });
  }
  return f;
}
function dateFolk(ms){
  var d=new Date(ms), m=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
  return d.getDate()+' '+m[d.getMonth()]+' '+d.getFullYear()+' · '
    +('0'+d.getHours()).slice(-2)+'h'+('0'+d.getMinutes()).slice(-2);
}
function couleurDe(nom){
  var j=D.joueurs.filter(function(x){ return x.nom===nom; })[0];
  return j?j.couleur:'#9B5CFF';
}
function ecranFolkHist(F){
  var H=F.historique.slice().reverse();
  var retourBtn='<button class="btn lien" data-folkhist-retour="1">← Retour à la roue</button>';
  if(!H.length) return bloc('<h2>Historique folklorique</h2><p class="aide">Aucune partie folklorique terminée pour l’instant.</p>')+retourBtn;
  /* les records */
  var vic={}, reg={}, manchesTot=0;
  H.forEach(function(h){ vic[h.gagnant]=(vic[h.gagnant]||0)+1; manchesTot+=h.manches||0;
    (h.regles||[]).forEach(function(r){ reg[r]=(reg[r]||0)+1; }); });
  var roi=Object.keys(vic).sort(function(a,b){ return vic[b]-vic[a]; })[0];
  var regTop=Object.keys(reg).sort(function(a,b){ return reg[b]-reg[a]; })[0];
  var rt=regTop?regleDe(regTop):null;
  var tete=bloc('<div class="eyebrow">\u{1F3A1} Roue du folklore</div>'
    +'<h2 style="margin:2px 0 14px">Historique folklorique</h2>'
    +'<div class="gd-chs trois">'
      +gChiffre(String(H.length),'partie'+(H.length>1?'s':'')+' jouée'+(H.length>1?'s':''),'#FF3BD1')
      +gChiffre(String(manchesTot),'manches au total','#3BF3FF')
      +gChiffre(String(vic[roi]),'victoire'+(vic[roi]>1?'s':'')+' pour '+roi,'#FFD23F')
    +'</div>'
    +(rt?'<p class="aide" style="margin-top:12px">Règle la plus tombée : <b>'+rt.emo+' '+esc(rt.nom)
      +'</b> ('+reg[regTop]+' fois)</p>':''));
  var fiches=H.map(function(h,i){
    var regs=(h.regles||[]).map(function(c){ var r=regleDe(c); return r?'<span class="fhx-r" style="--c:'+r.c+'">'+r.emo+' '+esc(r.nom)+'</span>':''; }).join('');
    var emos=(h.regles||[]).map(function(c){ var r=regleDe(c); return r?r.emo:''; }).join(' ');
    var classement=h.classement?'<div class="fhx-cl">'+h.classement.map(function(c,k){
        var med=['\u{1F947}','\u{1F948}','\u{1F949}'][k]||(k+1)+'.';
        return '<div class="fhx-j" style="--c:'+couleurDe(c.nom)+'"><span class="fhx-m">'+med+'</span>'
          +'<span class="fhx-n">'+esc(c.nom)+'</span><span class="fhx-t">'+c.total+' pts</span></div>';
      }).join('')+'</div>':'<p class="aide">Vainqueur : <b>'+esc(h.gagnant)+'</b></p>';
    var details=[];
    details.push(h.manches+' manche'+(h.manches>1?'s':''));
    if(h.coqs) details.push(h.coqs+' coq'+(h.coqs>1?'s':''));
    if(h.duree) details.push(h.duree+' min');
    var roles=h.roles?'<div class="fhx-sub">Rôles</div><div class="fhx-tl">'+ROLES_FICHE.map(function(r){
        return h.roles[r.cle]?'<span>'+r.emoji+' '+esc(h.roles[r.cle])+'</span>':''; }).join('')+'</div>':'';
    var tirs=(h.tirs&&h.tirs.some(function(t){ return Object.keys(t).length; }))
      ?'<div class="fhx-sub">Tirages et comptes</div><div class="tr-recap">'+h.tirs.map(function(t,k){
        var b=Object.keys(t).filter(function(x){ return TIRS[x]; }).map(function(x){
          var s=TIRS[x].emo+' '+esc(t[x]);
          if(x==='traitre'&&t.cible) s+=' → '+esc(t.cible)+(t.touche?' <b class="tr-plus">+10</b>':'');
          if(TIRS[x].victime&&t[TIRS[x].victime]) s+=' → '+esc(t[TIRS[x].victime]);
          return '<span>'+s+'</span>'; }).join('')
          +(t.tornade?'<span>\u{1F32A}\uFE0F carte n°'+t.tornade+'</span>':'')
          +(Array.isArray(t.roue)?t.roue:[]).concat(pvTires(t)).map(regleDe).filter(Boolean).map(function(q){ return '<span>'+q.emo+' '+esc(q.nom)+'</span>'; }).join('')
          +(t.effets&&t.effets.length?'<span class="tr-ef">'+t.effets.map(esc).join(' · ')+'</span>':'');
        return b?'<div class="tr-ligne"><span class="tr-m">M'+(k+1)+'</span>'+b+'</div>':''; }).join('')+'</div>':'';
    return '<details class="fhx"'+(i===0?' open':'')+'><summary>'
      +'<div class="fhx-h"><span class="fhx-d">'+dateFolk(h.date)+'</span>'
      +'<span class="fhx-g">\u{1F3C6} '+esc(h.gagnant)+'</span>'
      +'<span class="fhx-e">'+emos+' · '+details.join(' · ')+'</span></div>'
      +'<span class="fhx-chev">▾</span></summary>'
      +'<div class="fhx-c"><div class="fhx-rs">'+regs+'</div>'+classement+roles
      +(h.rolesSecrets?'<div class="fhx-sub">Rôles secrets</div><div class="fhx-tl">'+Object.keys(h.rolesSecrets).map(function(n){
          var r=ROLES_SECRETS[h.rolesSecrets[n]]; return r?'<span>'+r.emo+' '+esc(n)+' · '+esc(r.nom)+'</span>':''; }).join('')+'</div>':'')
      +(h.rolesParManche?'<div class="fhx-sub">Rôles secrets</div><div class="tr-recap">'+h.rolesParManche.map(function(o,k){
          var b=Object.keys(o).map(function(n){ var r=ROLES_SECRETS[o[n]]; return r?'<span>'+r.emo+' '+esc(n)+'</span>':''; }).join('');
          return b?'<div class="tr-ligne"><span class="tr-m">M'+(k+1)+'</span>'+b+'</div>':''; }).join('')+'</div>':'')
      +tirs+'</div></details>';
  }).join('');
  return tete+'<div class="fhxs">'+fiches+'</div>'+retourBtn;
}

/* ---------- le 3e temps : la machine à sous des pouvoirs de manche ---------- */
var pmAnim=false;
function rangeePouvoir(cle,cls){
  var r=regleDe(cle);
  return '<div class="sl-r pv'+(cls?' '+cls:'')+'" style="--c:'+r.c+'">'
    +'<span class="sl-pe">'+r.emo+'</span><span>'+esc(r.nom)+'</span></div>';
}
function pouvoirsManchePossibles(choisies){
  return MANCHE.map(function(r){ return r.cle; }).filter(function(c){ return compatible(c,choisies); });
}
function blocPouvoirManche(choisies,k,total){
  var liste=pouvoirsManchePossibles(choisies);
  return bloc('<div class="eyebrow">La machine à sous des pouvoirs'+(total>1?' · '+k+' sur '+total:'')+'</div>'
    +'<h2 style="margin:2px 0 6px">Le pouvoir de manche</h2>'
    +'<p class="aide" style="margin-bottom:12px">Tiré une seule fois. Il revient à chaque manche, avec son propre tirage.</p>'
    +fenetreRepos(liste,rangeePouvoir)
    +'<div class="tqui">Tirage parmi <b>'+liste.length+' pouvoirs</b></div>'
    +'<button class="btn p xl" data-pm-lancer="1"'+(pmAnim?' disabled':'')+'>\u{1F3B0} Tirer le pouvoir de manche</button>','tirage');
}
function reglagesNombre(){
  var lig=function(cle,lab,v,min,max){
    return '<div class="nb-l"><span>'+lab+'</span><div class="nb-c">'
      +'<button data-nb="'+cle+'" data-d="-1"'+(v<=min?' disabled':'')+'>\u2212</button>'
      +'<b>'+v+'</b><button data-nb="'+cle+'" data-d="1"'+(v>=max?' disabled':'')+'>+</button></div></div>';
  };
  var a=nbPartie(), b=nbManche();
  return '<div class="nb-box">'+lig('partie','\u{1F3A1} Pouvoirs de partie (roue)',a,a+b<=1?a:0,4)
    +(machineOn()?lig('manche','\u{1F3B0} Pouvoirs de manche (machine)',b,a+b<=1?b:0,3):'')+'</div>';
}
function brancherPouvoirManche(){
  $$('[data-nb]').forEach(function(x){ x.onclick=function(){
    var F=folkloreEtat(), k=x.getAttribute('data-nb'), d=Number(x.getAttribute('data-d'));
    if(k==='partie') F.nbPartie=Math.max(0,Math.min(4,nbPartie()+d));
    else F.nbManche=Math.max(0,Math.min(3,nbManche()+d));
    if(nbPartie()+nbManche()<1){ if(k==='partie') F.nbPartie=1; else F.nbManche=1; }
    sauver(); retour('clic'); render(); }; });
  $$('[data-fruits-ouvrir]').forEach(function(x){ x.onclick=function(){
    fruitsOuvert=true; fruitChoisi=null; delete fenFermee.fruits; retour('clic'); render();
    if(!t3pret()) charger3D().then(function(ok){ if(ok&&fruitsOuvert) render(); }); }; });
  $$('[data-fruits-on]').forEach(function(x){ x.onclick=function(){
    var F=folkloreEtat(); F.fruitsOn=!F.fruitsOn; sauver(); retour('clic');
    toast(F.fruitsOn?'\u{1F348} Fruits défendus activés':'Fruits défendus désactivés'); render(); }; });
  $$('[data-fruit-voir]').forEach(function(x){ x.onclick=function(){ fruitChoisi=x.getAttribute('data-fruit-voir'); retour('clic'); render(); }; });
  $$('[data-fruit-retour]').forEach(function(x){ x.onclick=function(){ fruitChoisi=null; retour('clic'); render(); }; });
  if(fenFermee.fruits&&fruitsOuvert){ fruitsOuvert=false; fruitChoisi=null; }
  if(fruitsOuvert&&!fruitChoisi) vignettesFruits();
  $$('[data-machine-on]').forEach(function(x){ x.onclick=function(){
    var F=folkloreEtat(); F.machineOff=!F.machineOff;
    if(F.machineOff){ if(roue) roue.manches=[]; if(nbPartie()<1) F.nbPartie=1; }
    sauver(); retour('clic'); toast(F.machineOff?'\u{1F3B0} Machine à pouvoirs désactivée':'\u{1F3B0} Machine à pouvoirs activée'); render(); }; });
  $$('[data-chaos-force]').forEach(function(x){ x.onclick=function(){
    var F=folkloreEtat(); F.chaosForce=!F.chaosForce;
    if(F.chaosForce&&roue&&roue.choisies) roue.choisies=roue.choisies.filter(function(c){ return c!=='chaos'; });
    sauver(); retour('clic'); toast(F.chaosForce?'\u{1F3B2} Chaos total activé pour la partie':'Chaos total désactivé'); render(); }; });
  $$('[data-relance-regle]').forEach(function(x){ x.onclick=function(){
    if(!roue||roue.tourne||pmAnim) return; var c=x.getAttribute('data-relance-regle'), r=regleDe(c);
    var estManche=(roue.manches||[]).indexOf(c)>=0;
    roue.choisies=(roue.choisies||[]).filter(function(y){ return y!==c; });
    roue.manches=(roue.manches||[]).filter(function(y){ return y!==c; });
    roue.gagnante=null; retour('clic');
    if(estManche){
      relanceExclueM=c; delete fenFermee['pm'+roue.manches.length]; render();
      setTimeout(function(){ var b=$('[data-pm-lancer]'); if(b) b.click(); },250);
    } else {
      relanceExclue=c; render(); setTimeout(tournerRoue,150);
    }
    toast('\u21BB '+r.emo+' '+r.nom+' part, '+(estManche?'la machine':'la roue')+' en tire un autre'); }; });
  $$('[data-suppr-regle]').forEach(function(x){ x.onclick=function(){
    if(!roue||roue.tourne) return; var c=x.getAttribute('data-suppr-regle');
    roue.choisies=(roue.choisies||[]).filter(function(y){ return y!==c; });
    roue.manches=(roue.manches||[]).filter(function(y){ return y!==c; });
    roue.gagnante=null; retour('clic'); render(); }; });
  var b=$('[data-pm-lancer]'); if(!b) return;
  b.onclick=function(){
    if(pmAnim||!roue) return;
    var liste=pouvoirsManchePossibles((roue.choisies||[]).concat(roue.manches||[])); if(!liste.length) return;
    var g=tirerMachineUne(liste,relanceExclueM), jeton=roue.jeton; relanceExclueM=null;
    pmAnim=true; b.disabled=true; retour('choix');
    animerTirage(liste,g,function(){
      pmAnim=false;
      if(!roue||roue.jeton!==jeton) return;
      roue.manches=(roue.manches||[]).concat([g]); sortirDuSac('manche',g); sauver(); retour('roueFin'); render();
      var r=regleDe(g); toast(r.emo+'  '+r.nom,'ok');
      /* la machine enchaîne aussi jusqu'au nombre de pouvoirs de manche choisi */
      if(roue.manches.length>=nbManche()) setTimeout(montrerLancement,700);
      if(roue.manches.length<nbManche()) setTimeout(function(){
        if(!roue||roue.jeton!==jeton||pmAnim) return;
        delete fenFermee['pm'+roue.manches.length]; render();
        setTimeout(function(){ var b=$('[data-pm-lancer]'); if(b&&!pmAnim) b.click(); },250); },1000);
    },rangeePouvoir);
  };
}

/* ---------- la rotation ---------- */
/* relancer un seul pouvoir : il part, la roue (ou la machine) en tire un autre
   à sa place, sans toucher aux autres */
var relanceExclue=null, relanceExclueM=null;
/* ---------- retirer un joueur en pleine partie (championnat, folklore, libre) ---------- */
function partieDuMode(mode){
  if(mode==='champ'){ var l=partieLive(); return l?{p:l.p,lim:D.limite}:null; }
  if(mode==='folk'){ var F=folkloreEtat(); return F.partie?{p:F.partie,lim:D.limite}:null; }
  if(mode==='libre'){ var L=libreEtat(); return L.partie?{p:L.partie,lim:libreLim(L.partie)}:null; }
  return null;
}
function ouvrirRetirerJoueur(mode){
  var c=partieDuMode(mode); if(!c) return;
  var p=c.p, arme=null;
  var dessiner=function(){
    var peu=p.joueurs.length<=2;
    modaleFruit('<h2>Retirer un joueur</h2><p class="aide" style="margin-bottom:12px">'
      +(peu?'Il faut au moins 2 joueurs dans une partie.':'Il quitte la partie : ses points sont effacés de toutes les manches, les autres gardent les leurs.')+'</p>'
      +'<div class="rj-liste">'+p.joueurs.map(function(id){ var j=joueur(D,id)||{nom:'?',couleur:'#999'};
        return '<div class="rj" style="--c:'+j.couleur+'">'+av(j,34)+'<span>'+esc(j.nom)+'</span>'
          +(peu?'':'<button class="btn'+(arme===id?' rouge':'')+'" data-rj="'+id+'">'+(arme===id?'Confirmer':'Retirer')+'</button>')+'</div>'; }).join('')+'</div>');
    $$('[data-rj]').forEach(function(b){ b.onclick=function(){
      var id=b.getAttribute('data-rj');
      if(arme!==id){ arme=id; retour('clic'); dessiner(); return; }
      var nom=(joueur(D,id)||{}).nom||'?';
      if(retirerJoueurPartie(p,id,c.lim)){
        sauver(); fermerModale(); render(); retour('badge');
        toast('\u{1F464} '+nom+' a quitté la partie'+(p.fait?' · partie terminée':''),'ok');
      }
    }; });
  };
  dessiner();
}
function tournerRoue(){
  if(roue&&roue.tourne) return;
  if(roue&&roue.choisies&&roue.choisies.length>=nbPartie()) return;
  if(!nbPartie()) return;
  var n=ROUE.length, pas=360/n;
  /* compatible avec tout ce qui est déjà tiré, pouvoirs de la machine compris */
  var tiree=tirerRoueUne(((roue&&roue.choisies)||[]).concat((roue&&roue.manches)||[]),relanceExclue);
  relanceExclue=null;
  if(!tiree) return;
  var gagnante=indexRoue(tiree);
  var base=roue?roue.angle:0;
  var tours=5+Math.floor(Math.random()*3);
  var cible=base+tours*360+((((360-(gagnante*pas+pas/2))-(base%360))%360)+360)%360;
  var jeton=(roue&&roue.jeton?roue.jeton:0)+1;
  roue={angle:cible,tourne:true,gagnante:null,jeton:jeton,
        choisies:(roue&&roue.choisies)?roue.choisies.slice():[],
        manches:(roue&&roue.manches)?roue.manches.slice():[]};
  render();

  /* la roue est déjà dans la page : on l'anime sans la reconstruire,
     sinon la transition CSS n'aurait rien sur quoi s'appuyer */
  var el=document.getElementById('roue');
  var boite=document.getElementById('roueboite');
  if(el){
    if(boite) boite.setAttribute('class','roue-boite elance');
    /* sur un SVG, className est en lecture seule : on passe par l'attribut */
    el.setAttribute('class','roue-svg recule');
    el.style.transform='rotate('+(base-15)+'deg)';
    vibrer('roue');
    /* les ticks suivent le ralenti de la roue : serres au debut, espaces a la fin */
    if(sonOk){
      var t=340, pas=55;
      for(var k=0;k<42&&t<dureeRoue()-100;k++){
        (function(d){ setTimeout(function(){ jouerSon('roueTick'); },d); })(t);
        t+=pas; pas*=1.085;
      }
    }
    setTimeout(function(){
      var e2=document.getElementById('roue');
      if(!e2) return;
      e2.setAttribute('class','roue-svg lance');
      e2.style.transform='rotate('+cible+'deg)';
    },delaiRoue());
  }
  setTimeout(function(){
    /* la roue a pu être remise à zéro pendant la rotation */
    if(!roue||roue.jeton!==jeton) return;
    roue.tourne=false; roue.gagnante=gagnante;
    roue.choisies.push(ROUE[gagnante].cle); sortirDuSac('roue',ROUE[gagnante].cle); sauver();
    var fl=document.getElementById('roueflash');
    if(fl) fl.setAttribute('class','roue-flash eclate');
    var b2=document.getElementById('roueboite');
    if(b2) b2.setAttribute('class','roue-boite secoue');
    retour('roueFin');
    render();
    toast(ROUE[gagnante].emo+'  '+ROUE[gagnante].nom,'ok');
    /* un seul clic suffit : la roue enchaîne jusqu'au nombre de pouvoirs choisi */
    if(roue.choisies.length<nbPartie()) setTimeout(function(){
      if(roue&&roue.jeton===jeton&&!roue.tourne&&roue.choisies.length<nbPartie()) tournerRoue(); },rapide()?450:1100);
    else if((roue.manches||[]).length<nbManche()) setTimeout(function(){
      if(!roue||roue.jeton!==jeton||roue.tourne||pmAnim) return;
      var b=$('[data-pm-lancer]'); if(b) b.click(); },1300);
    else setTimeout(montrerLancement,700);
  },dureeRoue());
}

function brancherFolklore(){
  brancherPrepa();
  brancherPouvoirManche();
  var bh=$('[data-folkhist]');
  if(bh) bh.onclick=function(){ folkHist=true; retour('clic'); render(); if(window.scrollTo) window.scrollTo(0,0); };
  var bhr=$('[data-folkhist-retour]');
  if(bhr) bhr.onclick=function(){ folkHist=false; retour('clic'); render(); };
  var bt=$('[data-tourner]');
  if(bt) bt.onclick=tournerRoue;
  var br=$('[data-retourner]');
  if(br) br.onclick=function(){ if(br.getAttribute('data-sur')!=='1'){ br.setAttribute('data-sur','1'); br.textContent='Touche encore pour tout effacer'; retour('clic'); return; } roue=null; folkBrouillon=null; render(); };
  var bro=$('[data-roles-on]');
  if(bro) bro.onclick=function(){
    var F=folkloreEtat(); F.rolesOn=!F.rolesOn;
    if(F.rolesOn&&!rolesListe().length) rolesListe().push(auHasard(Object.keys(ROLES_SECRETS)));
    sauver(); retour('clic'); render(); };
  $$('[data-role-suppr]').forEach(function(b){ b.onclick=function(){
    var l=rolesListe(), i=l.indexOf(b.getAttribute('data-role-suppr')); if(i>=0) l.splice(i,1);
    retour('clic'); render(); }; });
  var brt=$('[data-role-tirer]');
  if(brt) brt.onclick=function(){
    if(roleAnim) return;
    var l=rolesListe(), autres=Object.keys(ROLES_SECRETS).filter(function(k){ return l.indexOf(k)<0; });
    if(!autres.length) return; var k=auHasard(autres);
    roleAnim=true; roleChoixOuvert=false; roleFen=autres; render(); retour('choix');
    animerTirage(autres,k,function(){
      rolesListe().push(k); retour('roueFin');
      setTimeout(function(){ roleAnim=false; roleFen=null; render();
        toast(ROLES_SECRETS[k].emo+'  '+ROLES_SECRETS[k].nom,'ok'); },900);
    },rangeeRole);
  };
  var brc=$('[data-role-choix]');
  if(brc) brc.onclick=function(){ roleChoixOuvert=!roleChoixOuvert; retour('clic'); render(); };
  $$('[data-role-ajout]').forEach(function(b){ b.onclick=function(){
    rolesListe().push(b.getAttribute('data-role-ajout')); roleChoixOuvert=false; retour('clic'); render(); }; });
  $$('[data-libresel]').forEach(function(b){
    b.onclick=function(){
      if(!libreBrouillon) libreBrouillon=[];
      var id=b.getAttribute('data-libresel'), k=libreBrouillon.indexOf(id);
      if(k>=0) libreBrouillon.splice(k,1); else libreBrouillon.push(id);
      retour('clic'); render();
    };
  });
  $$('[data-folksel]').forEach(function(b){
    b.onclick=function(){
      var id=b.getAttribute('data-folksel'), k=folkBrouillon.indexOf(id);
      if(k>=0) folkBrouillon.splice(k,1); else folkBrouillon.push(id);
      retour('clic'); render();
    };
  });
  $$('[data-folkstart]').forEach(function(bs){ bs.onclick=function(){
    var F=folkloreEtat();
    if(!folkBrouillon) folkBrouillon=D.joueurs.map(function(j){ return j.id; });
    if(!roue||!((roue.choisies||[]).length+(roue.manches||[]).length)) return;
    var ordre=D.joueurs.filter(function(j){ return folkBrouillon.indexOf(j.id)>=0; })
      .map(function(j){ return j.id; });
    var regles=roue.choisies.concat(roue.manches||[]);
    if(chaosForce(F)&&regles.indexOf('chaos')<0) regles.push('chaos');
    var avecTirage=!bs.getAttribute('data-sans-tirage');
    var lancer=function(roles){
      var demarrer=function(secret){
        F.partie={id:uid(),chances:tirerChances(ordre),joueurs:ordre,manches:[],elimines:[],scores:{},
          bonus:null,tirs:[],
          premier:null,second:null,fait:false,limite:D.limite,
          regles:regles,secret:secret||null,roles:roles||null,sansMachine:nbManche()===0,
          fruitsOn:!!F.fruitsOn,fruits:[]};
        if(secret&&secret.roles){
          F.partie.rolesM=[{roles:secret.roles,remedes:secret.remedes||{}}];
          secret.nbRoles=Object.keys(secret.roles).filter(function(k){ return secret.roles[k]; }).length;
        }
        roue=null; folkBrouillon=null; sauver(); render(); retour('choix');
        toast('Que le folklore soit avec vous','ok');
      };
      if(!lancerPrepa(regles,ordre,demarrer)) demarrer(null);
    };
    if(avecTirage){ demarrerTiragesFolk(ordre,lancer); retour('choix'); render(); }
    else lancer(null);
  }; });
  var bm=$('[data-folkmanche]');
  if(bm) bm.onclick=ouvrirFolkManche;
  brancherTirs();
  var ba=$('[data-folkannuler]');
  if(ba) ba.onclick=function(){ confirmer='folkannul'; retour('clic'); render(); };
  var bca=$('[data-folkannul]');
  if(bca) bca.onclick=function(){
    var F=folkloreEtat(); if(F.partie.fait) oterFicheFolk(F,F.partie);
    annulerDerniereManche(F.partie,D.limite);
    (F.partie.fruits||[]).forEach(function(f){ if(f.cle==='yomi'&&f.util&&f.en===F.partie.manches.length){ f.util=0; f.revele=false; delete f.en; } });
    if(F.partie.tirs) F.partie.tirs.length=Math.min(F.partie.tirs.length,F.partie.manches.length+1);
    if(F.partie.rolesM) F.partie.rolesM.length=Math.min(F.partie.rolesM.length,F.partie.manches.length+1);
    trPhase=null;
    confirmer=null; sauver(); render(); toast('Manche annulée');
  };
  var bf=$('[data-folkfin]');
  if(bf) bf.onclick=function(){ confirmer='folkfin'; retour('clic'); render(); };
  var bq=$('[data-folkquit]');
  if(bq) bq.onclick=function(){
    var F=folkloreEtat();
    F.partie=null; confirmer=null; roue=null; folkBrouillon=null;
    sauver(); render();
  };
}

/* ============================================================
   ONGLET : MENU
   Le point de départ. Ce qu'on peut faire maintenant, en grand.
   ============================================================ */
function vueMenu(){
  var live=partieLive();
  var F=folkloreEtat();
  var folkLive=F.partie&&F.partie.joueurs.length&&!F.partie.fait;
  var np=partiesJouees(D).length;
  var cl=classement(D).filter(function(s){ return s.j>0; });
  var tete=cl.length?cl[0]:null;
  var creneau=prochainCreneau(D);

  /* la reprise passe avant tout le reste */
  var reprise='';
  if(live&&!live.p.fait){
    var t=cumuls(live.p);
    var mene=live.p.joueurs.slice().sort(function(a,b){ return t[a]-t[b]; })[0];
    reprise='<button class="mn-reprise" data-menu="partie">'
      +'<span class="mnr-pt">● En cours</span>'
      +'<span class="mnr-t">Journée '+live.jr.num+' · partie '+live.p.num+'</span>'
      +'<span class="mnr-s">Manche '+(live.p.manches.length+1)+' · '
        +esc(joueur(D,mene).nom)+' mène avec '+t[mene]+'</span>'
      +'<span class="mnr-b">Reprendre</span></button>';
  } else if(live&&live.p.fait){
    reprise='<button class="mn-reprise finie" data-menu="partie">'
      +'<span class="mnr-pt">\u{1F3C6} Terminée</span>'
      +'<span class="mnr-t">'+esc(joueur(D,live.p.premier).nom)+' l’emporte</span>'
      +'<span class="mnr-s">Journée '+live.jr.num+' · partie '+live.p.num+'</span>'
      +'<span class="mnr-b">Voir le résultat</span></button>';
  }
  var LL=libreEtat(), libreLive=LL.partie&&!LL.partie.fait;
  if(!reprise&&libreLive){
    var tl=cumuls(LL.partie), ml=LL.partie.joueurs.slice().sort(function(a,b){ return tl[a]-tl[b]; })[0];
    reprise='<button class="mn-reprise libre" data-menu="libre">'
      +'<span class="mnr-pt">\u{1F0CF} En cours</span>'
      +'<span class="mnr-t">Partie libre</span>'
      +'<span class="mnr-s">Manche '+(LL.partie.manches.length+1)+' · '+esc((joueur(D,ml)||{nom:'?'}).nom)+' mène avec '+tl[ml]+'</span>'
      +'<span class="mnr-b">Reprendre</span></button>';
  }
  if(!reprise&&folkLive){
    reprise='<button class="mn-reprise folk" data-menu="folklore">'
      +'<span class="mnr-pt">\u{1F3AA} En cours</span>'
      +'<span class="mnr-t">Partie folklorique</span>'
      +'<span class="mnr-s">Manche '+(F.partie.manches.length+1)+' · '
        +F.partie.regles.length+' règle'+(F.partie.regles.length>1?'s':'')+'</span>'
      +'<span class="mnr-b">Reprendre</span></button>';
  }

  /* la grosse roue, raccourci vers le folklore */
  var roueHTML='<button class="mn-roue" data-menu="folklore">'
    +'<span class="mnw-halo"></span>'
    +'<svg viewBox="0 0 100 100" class="mnw-svg">'+secteursMenu()+'</svg>'
    +'<span class="mnw-centre">\u{1F413}</span>'
    +'<span class="mnw-fleche"></span>'
    +'</button>'
    +'<div class="mn-roue-t">LA ROUE DU <em>FOLKLORE</em></div>'
    +'<div class="mn-roue-s">'+REGLES.length+' règles farfelues · hors championnat</div>';

  /* les grandes tuiles */
  var tuiles='<div class="mn-grille">'
    +tuileMenu('partie','\u{1F3C6}','Championnat',
      np?'Journée '+creneau.journee.num+' · partie '+creneau.partie.num
        :'Lance ta première partie','var(--neon-c)')
    +tuileMenu('classement','\u{1F947}','Classement',
      tete?esc(tete.nom)+' en tête · '+tete.pts+' pts':'Rien encore','var(--neon-o)')
    +tuileMenu('stats','\u{1F4CA}','Statistiques',
      np?np+' partie'+(np>1?'s':'')+' analysée'+(np>1?'s':''):'À venir','var(--violet)')
    +tuileMenu('journees','\u{1F4C5}','Journées',
      D.journees.length?D.journees.length+' journée'+(D.journees.length>1?'s':'')
        :'Aucune','var(--vert)')
    +'</div>';

  var tnc=tournoiEnCours();
  var LB=D.libre||{historique:[]}, lbLive=LB.partie&&!LB.partie.fait;
  var petites='<button class="mn-tournoi mn-libre" data-menu="libre">'
      +'<span class="mntn-e">\u{1F0CF}</span><span class="mntn-t"><b>Partie libre</b>'
      +'<small>'+(lbLive?'En cours · manche '+(LB.partie.manches.length+1):((LB.historique||[]).length?(LB.historique.length+' partie'+(LB.historique.length>1?'s':'')+' · classement à part'):'Pour le plaisir, hors championnat'))+'</small></span>'
      +'<span class="mntn-g">'+(lbLive?'Reprendre':'Jouer')+' ›</span></button>'
      +'<button class="mn-tournoi" data-menu="tournoi">'
      +'<span class="mntn-e">⚔️</span><span class="mntn-t"><b>Tournoi</b>'
      +'<small>'+(tnc?'En cours : '+esc(tnc.nom):'Tables tirées au sort, qualifiés, finale')+'</small></span>'
      +'<span class="mntn-g">'+(tnc?'Reprendre':'Jouer')+' ›</span></button>'
    +'<button class="mn-tournoi" data-menu="soirees">'
      +'<span class="mntn-e">\u{1F389}</span><span class="mntn-t"><b>Soirées</b>'
      +'<small>Organiser la prochaine, qui vient, qui ramène quoi</small></span>'
      +'<span class="mntn-g">Ouvrir ›</span></button>'
    +'<div class="mn-petites">'
    +'<button class="mn-pt" data-menu="guide" style="--o:var(--neon-m)">'
      +'<span>\u{1F4D6}</span>Comment on joue</button>'
    +'<button class="mn-pt" data-menu="reglages" style="--o:#8AF0FF">'
      +'<span>⚙️</span>Réglages</button>'
    +'</div>';

  /* la bande de chiffres, seulement s'il y a de quoi */
  var chiffres='';
  if(np){
    var g=globales(D);
    chiffres='<div class="mn-chiffres">'
      +'<div class="mnc"><b>'+np+'</b><span>partie'+(np>1?'s':'')+'</span></div>'
      +'<div class="mnc"><b>'+g.manches+'</b><span>manches</span></div>'
      +'<div class="mnc"><b>'+g.coqs+'</b><span>coqs</span></div>'
      +'<div class="mnc"><b>'+D.joueurs.length+'</b><span>joueur'
        +(D.joueurs.length>1?'s':'')+'</span></div>'
      +'</div>';
  }

  return '<div class="mn">'
    +'<div class="mn-marque"><div class="mn-logo">LE C<em>O</em>Q</div>'
    +'<div class="mn-by">by <b>Wass</b></div></div>'
    +boutonMenu3D()
    +reprise
    +(sauvegardeEnRetard()?'<button class="mn-rappel" data-sv-rappel="1">'
      +'<span>\u{1F4BE}</span><div><b>Pense à sauvegarder</b>'
      +'<p>Dernière sauvegarde : '+depuisQuand(derniereSauvegarde())+'</p></div>'
      +'<i>›</i></button>':'')
    +'<div class="mn-roue-zone">'+roueHTML+'</div>'
    +tuiles+(partiesJouees(D).length>=2?'<button class="btn-bilan" data-bilan="1"><span>\u{1F3AC}</span>'
      +'<div><b>Le bilan de la saison</b><small>La saison racontée en story</small></div><i>›</i></button>':'')+petites+chiffres
    +'</div>';
}

function tuileMenu(cible,emo,titre,sous,couleur){
  return '<button class="mn-tuile" data-menu="'+cible+'" style="--o:'+couleur+'">'
    +'<span class="mnt-e">'+emo+'</span>'
    +'<span class="mnt-t">'+titre+'</span>'
    +'<span class="mnt-s">'+sous+'</span></button>';
}
/* une roue décorative, moitié moins de secteurs pour rester lisible en petit */
function secteursMenu(){
  var n=8, pas=360/n, R=48, out='';
  for(var i=0;i<n;i++){
    var a0=(i*pas-90)*Math.PI/180, a1=((i+1)*pas-90)*Math.PI/180;
    out+='<path d="M50,50 L'+(50+R*Math.cos(a0)).toFixed(1)+','+(50+R*Math.sin(a0)).toFixed(1)
      +' A'+R+','+R+' 0 0 1 '+(50+R*Math.cos(a1)).toFixed(1)+','
      +(50+R*Math.sin(a1)).toFixed(1)+' Z" fill="'+REGLES[i*2].c+'"/>';
  }
  return out;
}

/* ============================================================
   L'ONGLET PROFILS
   Le trombinoscope du championnat. On voit tout le monde d'un coup
   d'œil, on touche un visage pour entrer dans sa fiche, et le mur
   des badges montre ce qu'il reste à décrocher.
   ============================================================ */

function vueProfils(){
  if(!D.joueurs.length)
    return bloc('<div class="vide"><div class="gros">\u{1F465}</div>'
      +'<div class="t">Aucun joueur</div>'
      +'<p class="aide">Ajoute tes joueurs dans les réglages, '
      +'leurs profils se rempliront tout seuls.</p>'
      +'<button class="btn p" data-menu="reglages" style="margin-top:14px">'
      +'Aller aux réglages</button></div>')+(bandePossible()?bloc(bandeVideHTML('bande-in')):'');

  /* une fiche ouverte : on la montre, et on garde le retour sous la main */
  if(statsQui&&joueur(D,statsQui)){
    var j=joueur(D,statsQui);
    return '<button class="pr-retour" data-stq="" style="--o:'+j.couleur+'">'
      +'‹ Tous les profils</button>'
      +(aJoue(statsQui)
        ? blocNiveau(statsQui)+blocUniversel(statsQui)+fichePerso(statsQui,true)
        : (statsUniverselles(statsQui).j||xpDe(statsQui).xp) ? profilSansChampionnat(statsQui) : profilVierge(statsQui));
  }
  return trombinoscope()+murDesBadges()+bandeHTML();
}

/* a-t-il de quoi remplir une fiche ? */
function aJoue(id){
  var f=ficheJoueur(D,id);
  return !!(f&&f.j>0);
}

/* ---------- le trombinoscope ---------- */
function trombinoscope(){
  var cl=classement(D);
  var rang={}; cl.forEach(function(s,i){ rang[s.id]=i+1; });
  var cartes=cl.map(function(s){
    var bg=badgesDe(D,s.id);
    var pct=Math.round(bg.gagnes.length/BADGES.length*100);
    var joue=s.j>0, u=joue?null:statsUniverselles(s.id);
    return '<button class="pf-c" data-stq="'+s.id+'" style="--o:'+s.couleur+'">'
      +'<div class="pf-halo"></div>'
      +'<div class="pf-av">'+av(s,54)
        +(joue?'<span class="pf-rg">'+rang[s.id]+'</span>':'')+'</div>'
      +'<div class="pf-n">'+esc(s.nom)+'</div>'+niveauChip(s.id)
      +(joue
        ?'<div class="pf-pts">'+s.pts+' pt'+(s.pts>1?'s':'')+'</div>'
         +'<div class="pf-bil"><b>'+s.v+'</b>V · <b>'+s.f+'</b>F · '
         +s.j+' partie'+(s.j>1?'s':'')+'</div>'
         +'<div class="pf-forme">'+s.forme.map(function(x){
            return '<i class="'+x+'"></i>'; }).join('')+'</div>'
        :u.j?'<div class="pf-pts">'+u.j+' partie'+(u.j>1?'s':'')+'</div><div class="pf-bil"><b>'+u.v+'</b> victoire'+(u.v>1?'s':'')+' en folklore et partie libre</div>'
        :xpDe(s.id).xp?'<div class="pf-pts">'+xpMille(xpDe(s.id).xp)+' XP</div><div class="pf-bil">pas encore joué cette saison</div>'
        :'<div class="pf-pts fade">pas encore joué</div>'
         +'<div class="pf-bil">sa fiche attend sa première partie</div>')
      +'<div class="pf-bdg"><span class="pfb-j" style="width:'+pct+'%"></span></div>'
      +'<div class="pf-bn">\u{1F3C5} '+bg.gagnes.length+' / '+BADGES.length+' badges</div>'
      +'</button>';
  }).join('');
  return bloc('<h2 style="margin-bottom:4px">Les joueurs</h2>'
    +'<p class="aide" style="margin-bottom:14px">Touche un profil pour voir '
    +'ses statistiques et ses badges en détail.</p>'
    +'<div class="pf-grille">'+cartes+'</div>');
}

/* il joue en folklore ou en partie libre, mais pas encore au championnat : son niveau et son XP comptent déjà */
function profilSansChampionnat(id){
  var j=joueur(D,id), nv=niveauDe(xpDe(id).xp);
  return '<div class="st-tete" style="--o:'+j.couleur+'"><div class="st-halo"></div>'+av(j,62)
    +'<div class="st-nom">'+esc(j.nom)+'</div><div class="st-rang">'+nv.emoji+' '+esc(nv.titre)+'</div></div>'
    +blocNiveau(id)+(statsUniverselles(id).j?blocUniversel(id):'')
    +bloc('<p class="aide">Pas encore de partie de championnat cette saison : son classement, ses séries et ses moyennes se rempliront après la première.</p>')
    +murJoueur(id);
}
/* un joueur inscrit mais qui n'a pas encore joué */
function profilVierge(id){
  var j=joueur(D,id);
  return '<div class="st-tete" style="--o:'+j.couleur+'">'
    +'<div class="st-halo"></div>'+av(j,62)
    +'<div class="st-nom">'+esc(j.nom)+'</div>'
    +'<div class="st-rang">aucune partie jouée</div></div>'
    +bloc('<p class="aide">Dès sa première partie, tout se remplit ici : '
      +'victoires, moyennes, séries, face-à-face et badges.</p>')
    +murJoueur(id);
}

/* ---------- le mur des badges d'un joueur ---------- */
function murJoueur(id){
  var bg=badgesDe(D,id);
  var ligne=function(b,eu){
    return '<div class="mb-l'+(eu?' eu '+b.rang:' non')+'">'
      +'<span class="mb-e">'+b.emo+'</span>'
      +'<span class="mb-i"><b>'+esc(b.nom)+'</b>'
      +'<span>'+esc(b.quoi)+'</span></span>'
      +'<span class="mb-s">'+(eu?'✓':'\u{1F512}')+'</span></div>';
  };
  return bloc('<h2 style="margin-bottom:4px">Ses badges</h2>'
    +'<p class="aide" style="margin-bottom:14px">'
    +bg.gagnes.length+' décroché'+(bg.gagnes.length>1?'s':'')+' sur '
    +BADGES.length+'.</p>'
    +'<div class="mb">'
    +bg.gagnes.map(function(b){ return ligne(b,true); }).join('')
    +bg.restants.map(function(b){ return ligne(b,false); }).join('')
    +'</div>');
}

/* ---------- le mur des badges du championnat ---------- */
function murDesBadges(){
  if(!partiesJouees(D).length) return '';
  var qui={};
  D.joueurs.forEach(function(j){
    badgesDe(D,j.id).gagnes.forEach(function(b){
      (qui[b.cle]=qui[b.cle]||[]).push(j);
    });
  });
  var lignes=BADGES.map(function(b){
    var g=qui[b.cle]||[];
    return '<div class="mb-l'+(g.length?' eu '+b.rang:' non')+'">'
      +'<span class="mb-e">'+b.emo+'</span>'
      +'<span class="mb-i"><b>'+esc(b.nom)+'</b>'
      +'<span>'+esc(b.quoi)+'</span></span>'
      +(g.length
        ?'<span class="mb-q">'+g.slice(0,4).map(function(j){ return av(j,24); }).join('')
          +(g.length>4?'<i class="mbp">+'+(g.length-4)+'</i>':'')+'</span>'
        :'<span class="mb-s">\u{1F512}</span>')
      +'</div>';
  });
  var pris=BADGES.filter(function(b){ return qui[b.cle]; }).length;
  return bloc('<h2 style="margin-bottom:4px">Le mur des badges</h2>'
    +'<p class="aide" style="margin-bottom:14px">'+pris+' des '+BADGES.length
    +' badges ont trouvé preneur. Les cadenas sont encore à prendre.</p>'
    +'<div class="mb">'+lignes.join('')+'</div>');
}

/* ============================================================
   RENDU GÉNÉRAL
   ============================================================ */
function bloc(html,cls){ return '<div class="bloc'+(cls?' '+cls:'')+'">'+html+'</div>'; }

var TITRES={menu:'Menu',partie:'Partie',folklore:'Folklore',libre:'Partie libre',classement:'Classement',
            journees:'Journées',stats:'Statistiques',profils:'Profils',
            guide:'Guide',reglages:'Réglages',tournoi:'Tournoi',soirees:'Soirées'};
var ONGLETS=['menu','folklore','libre','classement','journees','stats','profils','guide','reglages'];
/* l'ecran de partie vit sous l'onglet Menu : il n'a pas d'onglet a lui */
var SOUS={partie:'menu',tournoi:'menu',soirees:'menu'};
var NAV_COURT={menu:'Menu',folklore:'Folklore',libre:'Libre',classement:'Classement',
               journees:'Journées',stats:'Stats',profils:'Profils',
               guide:'Guide',reglages:'Réglages'};
/* une couleur par onglet : à sept, c'est le repère le plus rapide */
var NAV_TEINTE={menu:'#3BF3FF',folklore:'#FF3BD1',libre:'#5BE37A',classement:'#FFD23F',
                journees:'#2DF5C3',stats:'#9B5CFF',profils:'#FF5C8A',
                guide:'#FF8A3B',reglages:'#8AF0FF'};
function render(){
  if(typeof MIROIR!=='undefined'&&MIROIR.actif) return;
  setTimeout(syncApresRender,0);
  var corps={menu:vueMenu,partie:vuePartie,folklore:vueFolklore,libre:vueLibre,
             classement:vueClassement,journees:vueJournees,stats:vueStats,
             profils:vueProfils,guide:vueGuide,reglages:vueReglages,tournoi:vueTournoi,soirees:vueSoirees}[vue]();
  var live=partieLive();
  if(document.body&&document.body.setAttribute) document.body.setAttribute('data-ambiance',vue);
  $('#app').innerHTML=
    '<header class="tete">'
      +'<div><button class="eyebrow ch-nom" data-champs="1">'+esc(D.nom)
      +' <span>▾</span></button><h1>'+TITRES[vue]+'</h1></div>'
      +'<div class="tete-d">'
      +'<button class="pastille-live btn-accueil" data-accueil="1" aria-label="Retour à l’accueil">‹ Accueil</button>'
      +(vue==='partie'||vue==='tournoi'
        ?'<button class="pastille-live" data-vue="menu">‹ Menu</button>'
        :(live&&!live.p.fait&&vue!=='menu'
          ?'<button class="pastille-live" data-vue="menu">● En cours</button>':''))
      +((typeof SYNC!=='undefined'&&SYNC.code)?(syncNoteur()?'':'<button class="pastille-live aff" data-sync-noter="1">\u270D\uFE0F Noter ici</button>')+'<button class="pastille-live" data-direct-menu="1">\u{1F4E1} Direct</button>':'')
      +puceNuage()+boutonTiroir()+'</div>'
    +'</header>'+corps;
  $('#nav').innerHTML=ONGLETS.map(function(v){
    var actif=(vue===v)||(SOUS[vue]===v);
    /* sur téléphone, 5 onglets seulement ; les autres restent dans le menu (et sur PC) */
    var second=['journees','stats','profils','guide'].indexOf(v)>=0;
    return '<button class="onglet'+(actif?' on':'')+(second?' second':'')+'" data-vue="'+v+'" '
      +'style="--o:'+NAV_TEINTE[v]+'" aria-label="'+TITRES[v]+'">'
      +ico(v,21)+'<span>'+NAV_COURT[v]+'</span>'
      +(v==='menu'&&live&&!live.p.fait?'<i class="point"></i>':'')
      +(v==='folklore'&&D.folklore&&D.folklore.partie&&!D.folklore.partie.fait
        ?'<i class="point rose"></i>':'')
      +(v==='libre'&&D.libre&&D.libre.partie&&!D.libre.partie.fait?'<i class="point vert"></i>':'')+'</button>';
  }).join('');
  brancher();
  if(modeTable&&!$('#ov')) dessinerTable();
  rnPoser();
  if(typeof apresRender3D==='function') apresRender3D();
}
function brancher(){
  brancherTournoi();
  brancherLibre();
  brancherPhotos();
  animerMarges();
  $$('[data-tiroir]').forEach(function(b){ b.onclick=ouvrirTiroir; });
  $$('[data-bilan]').forEach(function(b){ b.onclick=ouvrirBilan; });
  $$('[data-champs]').forEach(function(b){
    b.onclick=function(){ retour('clic'); ouvrirChamps(); };
  });
  $$('[data-nuage]').forEach(function(b){
    b.onclick=function(){ toast(texteNuage()+(nuage.derniere?' · '+depuisQuand(nuage.derniere):'')); };
  });
  $$('[data-table]').forEach(function(b){
    b.onclick=function(){ ouvrirTable(b.getAttribute('data-table')); };
  });
  $$('[data-menu]').forEach(function(b){
    b.onclick=function(){ vue=b.getAttribute('data-menu');
      confirmer=null; retour('clic'); render(); };
  });
  $$('[data-stq]').forEach(function(b){
    b.onclick=function(){ var v=b.getAttribute('data-stq');
      statsQui=v||null; retour('clic'); render(); };
  });
  $$('[data-vue]').forEach(function(b){
    b.onclick=function(){ vue=b.getAttribute('data-vue');
      confirmer=null; render(); };
  });
  brancherQuiJoue();
  brancherFiches();
  $$('[data-fen-fermer]').forEach(function(b){ b.onclick=function(){
    if(tirAnim||pmAnim||roleAnim) return;
    fenFermee[b.getAttribute('data-fen-fermer')]=true; retour('clic'); render(); }; });
  $$('[data-fen-ouvrir]').forEach(function(b){ b.onclick=function(){
    delete fenFermee[b.getAttribute('data-fen-ouvrir')]; retour('clic'); render(); }; });
  $$('[data-voix]').forEach(function(b){ b.onclick=function(){ annoncerScores(b.getAttribute('data-voix')); }; });
  $$('[data-voix-trash]').forEach(function(b){ b.onclick=function(){
    var on=!voixTrashOn(); try{ localStorage.setItem('coq:voixTrash',on?'1':'0'); }catch(e){}
    b.classList.toggle('on',on); b.textContent='\u{1F608} Trash talk '+(on?'activé':'coupé');
    toast(on?'La voix va être sans pitié.':'La voix redevient polie.'); }; });
  $$('[data-sel]').forEach(function(b){
    b.onclick=function(){
      var id=b.getAttribute('data-sel'), k=brouillon.indexOf(id);
      if(k>=0) brouillon.splice(k,1); else brouillon.push(id);
      retour('clic'); render();
    };
  });
  var dem=$('[data-demarrer]');
  if(dem) dem.onclick=function(){
    var c=prochainCreneau(D);
    if(c.neuve) D.journees.push(c.journee);
    var ordre=D.joueurs.filter(function(j){ return brouillon.indexOf(j.id)>=0; })
      .map(function(j){ return j.id; });
    /* celui qui a gagné le dé ouvre la partie : on le place en tête */
    if(tirage&&tirage.fini&&tirage.roles.commence){
      var k=ordre.indexOf(tirage.roles.commence);
      if(k>0) ordre=ordre.slice(k).concat(ordre.slice(0,k));
    }
    c.partie.joueurs=ordre;
    c.partie.bonus=bonusPourPartie(D,c.journee,c.partie,ordre);
    c.partie.roles=(tirage&&tirage.fini)?tirage.roles:null;
    if(tirage&&tirage.fini){
      c.journee.tires=(tirage.exclus||[]).concat(tirage.tires||[]);
    }
    c.partie.manches=[]; c.partie.elimines=[]; c.partie.scores={};
    c.partie.premier=null; c.partie.second=null; c.partie.fait=false; c.partie.live=true;
    c.partie.limite=D.limite;
    D.enCours={journeeId:c.journee.id,partieId:c.partie.id};
    tirage=null; brouillon=null; sauver(); render(); retour('choix');
    toast('C’est parti · journée '+c.journee.num+', partie '+c.partie.num,'ok');
  };
  var bt=$('[data-tirages]');
  if(bt) bt.onclick=function(){
    var ids=D.joueurs.filter(function(j){ return brouillon.indexOf(j.id)>=0; })
      .map(function(j){ return j.id; });
    demarrerTirages(ids); retour('clic'); render();
  };
  brancherTirage();
  brancherFolklore();
  brancherGuide();
  var bm=$('[data-manche]'); if(bm) bm.onclick=ouvrirManche;
  var ba=$('[data-annuler]');
  if(ba) ba.onclick=function(){ confirmer='annuler'; retour('clic'); render(); };
  var bcn=$('[data-conf-non]');
  if(bcn) bcn.onclick=function(){ confirmer=null; render(); };
  var bca=$('[data-conf-annuler]');
  if(bca) bca.onclick=function(){
    var live=partieLive(); if(!live) return;
    var n=live.p.manches.length;
    annulerDerniereManche(live.p,D.limite);
    confirmer=null; sauver(); render(); retour('manche');
    toast('Manche '+n+' annulée','ok');
  };
  var bcb=$('[data-conf-abandon]');
  if(bcb) bcb.onclick=function(){
    var live=partieLive(); if(!live) return;
    live.p.joueurs=[]; live.p.manches=[]; live.p.elimines=[]; live.p.scores={};
    live.p.premier=null; live.p.second=null; live.p.fait=false; live.p.live=false;
    live.p.roles=null; live.p.bonus=null;
    D.enCours=null; confirmer=null; sauver(); render();
    toast('Partie abandonnée');
  };
  brancherRetirer();
  var bab=$('[data-abandon]');
  if(bab) bab.onclick=function(){ confirmer='abandon'; retour('clic'); render(); };
  var bv=$('[data-valider-partie]');
  if(bv) bv.onclick=function(){
    var live=partieLive(); if(!live) return;
    D.enCours=null; sauver(); vue='classement'; render(); retour('victoire');
    toast('Partie enregistrée au championnat.','ok');
  };
  $$('[data-fiche]').forEach(function(b){
    b.onclick=function(){ ouvrirFiche(b.getAttribute('data-fiche')); };
  });
  $$('[data-plier]').forEach(function(b){
    b.onclick=function(){ var id=b.getAttribute('data-plier');
      plie[id]=!plie[id]; render(); };
  });
  $$('[data-saisir]').forEach(function(b){
    b.onclick=function(e){ e.stopPropagation();
      var v=b.getAttribute('data-saisir').split(':'); ouvrirSaisie(v[0],v[1]); };
  });
  var nv=$('[data-nouvelle]');
  if(nv) nv.onclick=function(){ D.journees.push(journeeNeuve(D)); sauver(); render(); };
  $$('[data-supj]').forEach(function(b){
    b.onclick=function(e){ e.stopPropagation();
      var id=b.getAttribute('data-supj');
      if(D.enCours&&D.enCours.journeeId===id){
        toast('Une partie est en cours sur cette journée.'); return; }
      confirmer='j:'+id; retour('clic'); render();
    };
  });
  $$('[data-note]').forEach(function(b){
    b.onclick=function(e){ e.stopPropagation();
      noteJr=b.getAttribute('data-note'); render();
      var z=$('#jnote'); if(z) z.focus(); };
  });
  var bnn=$('[data-note-non]');
  if(bnn) bnn.onclick=function(e){ e.stopPropagation(); noteJr=null; render(); };
  var bno=$('[data-note-ok]');
  if(bno) bno.onclick=function(e){
    e.stopPropagation();
    var id=bno.getAttribute('data-note-ok'), z=$('#jnote');
    D.journees.forEach(function(jr){ if(jr.id===id) jr.note=(z?z.value:'').trim(); });
    noteJr=null; sauver(); render(); retour('choix'); toast('Note enregistrée','ok');
  };
  $$('[data-conf-supj]').forEach(function(b){
    b.onclick=function(e){ e.stopPropagation();
      var id=b.getAttribute('data-conf-supj');
      D.journees=D.journees.filter(function(x){ return x.id!==id; });
      confirmer=null; sauver(); render(); toast('Journée supprimée');
    };
  });
  $$('[data-po]').forEach(function(b){
    b.onclick=function(){
      var v=b.getAttribute('data-po').split(':');
      if(!D.playoffs) D.playoffs={demies:[null,null],finale:null};
      if(v[0]==='d0'){ D.playoffs.demies[0]=D.playoffs.demies[0]===v[1]?null:v[1]; D.playoffs.finale=null; }
      else if(v[0]==='d1'){ D.playoffs.demies[1]=D.playoffs.demies[1]===v[1]?null:v[1]; D.playoffs.finale=null; }
      else D.playoffs.finale=D.playoffs.finale===v[1]?null:v[1];
      sauver(); render(); retour('clic');
    };
  });
  var aj=$('[data-ajouter]');
  if(aj) aj.onclick=function(){
    var i=$('#nj'), nom=(i.value||'').trim();
    if(!nom) return;
    if(D.joueurs.length>=12){ toast('Douze joueurs au maximum.'); return; }
    if(D.joueurs.some(function(j){ return j.nom.toLowerCase()===nom.toLowerCase(); })){
      toast('Ce prénom est déjà pris.'); return; }
    var nj0={id:uid(),nom:nom,couleur:COULEURS[D.joueurs.length%COULEURS.length]};
    D.joueurs.push(nj0);
    if(brouillon) brouillon.push(nj0.id);
    if(folkBrouillon) folkBrouillon.push(nj0.id);
    sauver(); render();
    var n2=$('#nj'); if(n2) n2.focus();
  };
  var nj=$('#nj');
  if(nj) nj.onkeydown=function(e){ if(e.key==='Enter') $('[data-ajouter]').click(); };
  $$('[data-sn]').forEach(function(b){ b.onclick=function(){
    surnomEdit=b.getAttribute('data-sn'); retour('clic'); render();
    var z=document.getElementById('snin'); if(z) z.focus(); }; });
  var snn=$('[data-sn-non]'); if(snn) snn.onclick=function(){ surnomEdit=null; render(); };
  var sno=$('[data-sn-ok]');
  if(sno) sno.onclick=function(){
    var id=sno.getAttribute('data-sn-ok'), z=document.getElementById('snin');
    var vus={}, l=(z&&z.value||'').split(/[,;\n]+/).map(function(x){ return x.trim(); })
      .filter(function(x){ var k=x.toLowerCase(); if(!x||vus[k]) return false; vus[k]=1; return true; }).slice(0,12);
    D.joueurs.forEach(function(j){ if(j.id===id) j.surnoms=l; });
    surnomEdit=null; sauver(); render(); toast('Surnoms enregistrés','ok');
  };
  var sni=document.getElementById('snin');
  if(sni) sni.onkeydown=function(e){ if(e.key==='Enter'){ var b=$('[data-sn-ok]'); if(b) b.click(); } };
  $$('[data-supj2]').forEach(function(b){
    b.onclick=function(){
      var id=b.getAttribute('data-supj2');
      D.joueurs=D.joueurs.filter(function(j){ return j.id!==id; });
      sauver(); render();
    };
  });
  var rg=$('[data-reglages]');
  if(rg) rg.onclick=function(){
    var nom=($('#nomChamp').value||'').trim(); if(nom) D.nom=nom;
    var v=parseInt($('#bVic').value,10), f=parseInt($('#bFin').value,10);
    var li=parseInt($('#lim').value,10), jp=parseInt($('#jp').value,10);
    if(!isNaN(v)&&v>=0) D.bareme.victoire=v;
    if(!isNaN(f)&&f>=0) D.bareme.finale=f;
    if(!isNaN(li)&&li>=10) D.limite=li;
    if(!isNaN(jp)&&jp>=0) D.journeesPrevues=jp;
    var bo=parseInt($('#bon').value,10);
    if(!isNaN(bo)&&bo>=0) D.bonus=bo;
    sauver(); render(); toast('Réglages enregistrés.','ok');
  };
  $$('[data-duel]').forEach(function(s){
    s.onchange=function(){
      if(s.getAttribute('data-duel')==='a') duelA=s.value; else duelB=s.value;
      if(duelA===duelB) duelB=null;
      render();
    };
  });
  var pt=$('[data-partager]'); if(pt) pt.onclick=partager;
  var pf=$('[data-expo-fiche]');
  if(pf) pf.onclick=function(){ partagerFiche(pf.getAttribute('data-expo-fiche')); };
  var ex=$('[data-export]');
  if(ex) ex.onclick=exporter;
  var im=$('[data-import]'); if(im) im.onclick=ouvrirRestauration;
  var rap=$('[data-sv-rappel]'); if(rap) rap.onclick=exporter;
  var bpc=$('[data-partager-champ]');
  if(bpc) bpc.onclick=ouvrirPartage;
  var bson=$('[data-son]');
  if(bson) bson.onclick=function(){ reglerSon(!sonOk); render(); };
  var binc=$('[data-inc-ok]');
  if(binc) binc.onclick=function(){ try{ localStorage.removeItem('coq:derniere-erreur'); }catch(e){} render(); };
  $$('[data-theme-choix]').forEach(function(b){ b.onclick=function(){
    changerTheme(b.getAttribute('data-theme-choix'));
    $$('[data-theme-choix]').forEach(function(x){ x.classList.toggle('on',x===b); });
    toast('Thème : '+b.querySelector('b').textContent); }; });
  $$('[data-vx]').forEach(function(b){ b.onclick=function(){
    try{ localStorage.setItem('coq:voixChoix',b.getAttribute('data-vx')); }catch(e){}
    $$('[data-vx]').forEach(function(x){ x.classList.toggle('on',x===b); });
    couperVoix(); dire('Manche 3. Wass 0 point, Jazil 12, Samy 85. Samy, plus que 15 points. Prépare ton discours d’adieu.'); }; });
  var btr=$('[data-trash]');
  if(btr) btr.onclick=function(){ try{ localStorage.setItem('coq:trash',trashActif()?'0':'1'); }catch(e){} retour('clic'); render(); };
  var bdec=$('[data-decor]');
  if(bdec) bdec.onclick=function(){ reglerDecor(decorSobre()); retour('clic'); render(); };
  var rz=$('[data-reset]');
  if(rz) rz.onclick=ouvrirSuppression;
}

/* exposition pour les tests hors navigateur */
if(typeof globalThis!=='undefined')
  globalThis.__PART__={compacter:compacter,deCompacter:deCompacter,
    versTexte:versTexte,depuisTexte:depuisTexte,lien:lienPartage,
    etat:function(){ return D; }};
if(typeof globalThis!=='undefined')
  globalThis.__FOLK__={REGLES:REGLES,ROUE:ROUE,MANCHE:MANCHE,regleDe:regleDe,compatible:compatible,
    etat:function(){ return roue; },
    roles:function(l){ folkRoles=l.slice(); folkloreEtat().rolesOn=l.length>0; },
    poser:function(cles){ folkRoles=[]; roue={angle:0,tourne:false,gagnante:null,jeton:1,libre:true,
      choisies:cles.filter(function(c){ var r=regleDe(c); return !r||r.cat!=='manche'; }),
      manches:cles.filter(function(c){ var r=regleDe(c); return r&&r.cat==='manche'; })};
      folkBrouillon=null; render(); },
    reset:function(){ roue=null; folkBrouillon=null; prepa=null; }};
if(typeof globalThis!=='undefined')
  globalThis.__TIRAGE__={bande:bandeTirage,
    ROLES:ROLES,demarrer:demarrerTirages,etat:function(){ return tirage; },
    eligibles:eligibles,reset:function(){ tirage=null; },rendre:function(){ render(); }};
if(typeof globalThis!=='undefined')
  globalThis.__APP__={rendu:function(d,v){ D=d; vue=v;
    return {menu:vueMenu,partie:vuePartie,folklore:vueFolklore,
            classement:vueClassement,journees:vueJournees,stats:vueStats,
            guide:vueGuide,reglages:vueReglages}[v](); },
    migrer:migrer,
    classer:function(d){ return classement(d).map(function(s){
      return s.nom+':'+s.pts; }).join('|'); },
    nbParties:function(d){ return partiesJouees(d).length; },
    nbManches:function(d){ return partiesJouees(d).reduce(function(a,p){
      return a+(p.manches||[]).length; },0); },
    nbCoqs:function(d){ return globales(d).coqs; },
    effacerSaison:function(d){ D=d; effacerSaison(); return D; },
    effacerTout:function(d){ D=d; effacerTout(); return D; }};

/* ============================================================
   ÉCRAN DE DÉMARRAGE
   ============================================================ */
function ecranAccueil(){
  var live=partieLive();
  var nj=D.journees.filter(function(jr){
    return jr.parties.some(function(p){ return p.fait; }); }).length;
  var np=partiesJouees(D).length;
  var etat;
  if(live&&!live.p.fait){
    etat='<div class="etat">Partie en cours \u00b7 journée '+live.jr.num
      +', manche '+(live.p.manches.length+1)+'</div>'
      +'<div class="reprise">\u25CF La partie reprend là où elle s\u2019est arrêtée</div>';
  } else if(np){
    var tete=classement(D).filter(function(s){ return s.j>0; })[0];
    etat='<div class="etat">'+nj+' journée'+(nj>1?'s':'')+' \u00b7 '+np+' partie'+(np>1?'s':'')
      +(tete?'<br>En tête : <b>'+esc(tete.nom)+'</b> avec '+tete.pts+' points':'')+'</div>';
  } else {
    etat='<div class="etat">Le plus petit score gagne.<br>Encore faut-il oser coquer.</div>';
  }
  var lettres='LE JEU'.split('').map(function(ch,k){
    return ch===' '?'<span style="width:.4em"></span>'
      :'<span style="--c:'+COULEURS[k%COULEURS.length]+';--i:'+k+'">'+ch+'</span>'; }).join('');
  return accueilDessinHTML()
    +'<div class="splash-in">'
      +'<div class="t-haut" role="img" aria-label="LE JEU">'+lettres+'</div>'
      +'<div class="t-bas">DU <em>COQ</em></div>'
      +'<div class="by">By <b>Wass</b></div>'
      +'<button class="jouer" id="bjouer">'
      +(live&&!live.p.fait?'Reprendre':'Jouer')+'</button>'
      +'<button class="enligne-btn" id="benligne">\u{1F310} Jouer en ligne</button>'
      +'<div class="sp-sec"><button id="bparam">\u2699\uFE0F Paramètres</button>'
      +'<button id="bprofil">\u{1F464} Profils</button></div>'
      +etat+(typeof elEssaiHTML==='function'?elEssaiHTML():'')
    +'</div>';
}
/* toc toc toc : trois coups à la porte avant d'entrer dans l'arène */
function toquer(){
  var sp=document.getElementById('splash');
  if(!sp||sp.__toque) return;
  sp.__toque=true;
  reveillerAudio();
  jouerSon('toc');
  vibrer([28,160,28,160,28]);
  if(sp.classList) sp.classList.add('toque');
  var b=document.getElementById('bjouer');
  [0,190,380].forEach(function(t){
    setTimeout(function(){
      if(!b||!b.parentNode||!b.getBoundingClientRect||!document.createElement) return;
      var m=document.createElement('div');
      m.className='toc-mot'; m.textContent='TOC';
      var r=b.getBoundingClientRect();
      m.style.left=(r.left+r.width*(0.3+Math.random()*0.4))+'px';
      m.style.top=(r.top-10)+'px';
      sp.appendChild(m);
      setTimeout(function(){ if(m.parentNode) m.parentNode.removeChild(m); },650);
    },t);
  });
  entrer(620);
}
/* l'app se prépare derrière tout de suite ; l'écran d'accueil s'efface
   après « delai » ms (le temps des trois coups) */
function entrer(delai,cible){
  reveillerAudio();
  var avecToc=typeof delai==='number'&&delai>0;
  if(!avecToc) retour('choix');
  var sp=document.getElementById('splash');
  var live=partieLive();
  /* après « Jouer », le menu en 3D (sinon le menu classique, ou la partie en cours) */
  var en3d=avecToc&&!cible&&typeof mn3Voulu==='function'&&mn3Voulu()&&mn3Possible();
  vue=cible||((live&&!live.p.fait&&!en3d)?'partie':'menu');
  render();
  if(!avecToc) retour('manche');
  if(en3d&&sp){ entrerMenu3D(sp,delai); return; }
  if(sp) setTimeout(function(){
    sp.classList.add('sort');
    setTimeout(function(){
      if(sp.parentNode) sp.parentNode.removeChild(sp);
      if(document.body&&document.body.classList) document.body.classList.remove('accueil');
    },520);
  },avecToc?delai:0);
}
/* le menu 3D s'ouvre sous l'écran d'accueil, qui s'efface dessus. La 3D a
   2,5 s pour arriver ; au-delà on n'attend plus : la partie en cours ou le menu classique */
function entrerMenu3D(sp,delai){
  var t0=Date.now();
  function partir(ok){
    if(!ok){ var live=partieLive(); if(live&&!live.p.fait){ vue='partie'; render(); } }
    sp.classList.add('sort');
    setTimeout(function(){ if(sp.parentNode) sp.parentNode.removeChild(sp); document.body.classList.remove('accueil'); if(ECR.iphone) ecrRecaler(true); },520);
  }
  (function voir(){
    if(!sp.parentNode) return;
    /* la 3D arrive et se prépare par petits bouts : on l'attend sans figer l'écran, et le bouton le montre */
    var ec=Date.now()-t0, att=T3.etat!=='non'&&ec<delai+9000&&((n3Voulu()&&(N3.etat==='rien'||N3.etat==='charge'))||mn3Attente());
    if(ec>delai+250&&att&&!sp.classList.contains('attend')){ sp.classList.add('attend'); var bj=document.getElementById('bjouer'); if(bj) bj.insertAdjacentHTML('beforeend','<i class="j-rond" aria-hidden="true"></i>'); }
    if(!att&&ec>=delai&&(t3pret()||T3.etat==='non'||ec>delai+2500)){ partir(ec<delai+9000&&mn3Ouvrir({intro:true})); return; }
    setTimeout(voir,40);
  })();
}
function demarrer(){
  chargerPrefsSon();
  D=charger();
  /* un championnat d'avant les identifiants : on fige le sien tout de suite,
     sinon il en recevrait un nouveau à chaque ouverture */
  try{
    var brut=localStorage.getItem(CLE);
    if(brut&&JSON.parse(brut).id!==D.id) ecrireLocal();
  }catch(e){}
  appliquerDecor();
  demanderPersistance();
  instantane(false);
  majIndex();
  try{ remiseAZero(); }catch(e){}
  try{ majPouvoirsPerso(); }catch(e){}
  setTimeout(initNuage,0);
  setTimeout(initExtras,0);
  var recu=lireLienEntrant();
  var sp=document.getElementById('splash');
  if(!sp){ render(); window.__coqPret=true; return; }
  if(document.body&&document.body.classList) document.body.classList.add('accueil');
  accueilHabiller(sp);
  sp.innerHTML=ecranAccueil();
  window.__coqPret=true;
  brancherAccueil();
  enLigneAuDemarrage();
  setTimeout(function(){ if(typeof demarrer3D==='function') demarrer3D(); },0);
  if(recu){
    var sp2=document.getElementById('splash');
    if(sp2) sp2.classList.add('sort');
    setTimeout(function(){
      if(sp2&&sp2.parentNode) sp2.parentNode.removeChild(sp2);
      render(); proposerImport(recu);
    },420);
  }
}
/* les boutons de l'écran d'accueil */
function brancherAccueil(){
  var b=document.getElementById('bjouer');
  if(b) b.onclick=toquer;
  var bpa=document.getElementById('bparam');
  if(bpa) bpa.onclick=function(){ entrer(0,'reglages'); };
  var bpr=document.getElementById('bprofil');
  if(bpr) bpr.onclick=function(){ entrer(0,'profils'); };
  var bel=document.getElementById('benligne');
  if(bel) bel.onclick=function(){ ouvrirEnLigne(); };
}
/* revenir à l'écran d'accueil depuis n'importe quel écran */
function retourAccueil(){
  var sp=document.getElementById('splash');
  if(!sp){ sp=document.createElement('div'); sp.id='splash'; document.body.appendChild(sp); }
  sp.className=''; sp.__toque=false;
  accueilHabiller(sp);
  sp.innerHTML=ecranAccueil();
  if(document.body&&document.body.classList) document.body.classList.add('accueil');
  brancherAccueil();
  if(typeof monterSplash3D==='function'&&typeof t3pret==='function'&&t3pret()) monterSplash3D();
}
document.addEventListener('click',function(e){
  var b=e.target&&e.target.closest&&e.target.closest('[data-accueil]');
  if(b){ e.preventDefault(); if(typeof mn3Ouvrir==='function'&&mn3Ouvrir({retour:true})) retour('clic'); else retourAccueil(); }
});

/* exposition pour les tests hors navigateur */
if(typeof globalThis!=='undefined'&&globalThis.__APP__)
  globalThis.__APP__.accueil=function(d){ D=d; return ecranAccueil(); };

if(typeof document!=='undefined'&&document.getElementById){
  demarrer();
}

/* ---------- raccourcis clavier (version PC) ----------
   Échap : ferme la fenêtre ouverte · Espace : fait tourner la roue ou la machine
   N : noter la manche · 1 à 9 : changer d'onglet */
document.addEventListener('keydown',function(e){
  var cible=e.target, tape=cible&&(cible.tagName==='INPUT'||cible.tagName==='TEXTAREA'||cible.tagName==='SELECT'||cible.isContentEditable);
  if(e.metaKey||e.ctrlKey||e.altKey) return;
  /* le menu 3D a ses propres touches (rien ne bouge derrière), sauf si une fenêtre est posée dessus */
  if(typeof mn3Ouvert==='function'&&mn3Ouvert()&&!document.getElementById('splash')&&!document.querySelector('#modale .ov,#tiroir.ouvert')&&!(typeof EL!=='undefined'&&EL.ouvert)){ mn3Touche(e); return; }
  var clic=function(sel){ var b=document.querySelector(sel); if(b&&!b.disabled&&b.offsetParent!==null){ e.preventDefault(); b.click(); return true; } return false; };
  /* fenêtres posées par-dessus toute l'app : mes pouvoirs, arbitre, succès, cérémonie */
  var toutes=document.querySelectorAll('body>.fen-tir,body>.succes-ov,body>.cer-ov'), libre=toutes[toutes.length-1]||null;
  if(e.key==='Escape'){
    if(document.querySelector('#modale .ov')){ e.preventDefault(); fermerModale(); return; }
    if(document.getElementById('arb-carte')){ e.preventDefault(); arbFermerCarte(); return; }
    if(encFermer()){ e.preventDefault(); return; }
    var tr=document.getElementById('tiroir'); if(tr&&tr.className==='ouvert'){ e.preventDefault(); fermerTiroir(); return; }
    var fx=libre&&libre.querySelector('.fen-x,[data-succes-ok],[data-cer-fermer]'); if(fx){ e.preventDefault(); fx.click(); return; }
    if(clic('.fen-tir [data-fen-fermer]')) return;
    return;
  }
  if(tape||libre) return;
  if(e.key===' '||e.key==='Enter'){
    if(document.querySelector('#modale .ov')||(cible&&cible.tagName==='BUTTON')) return;
    /* mode table : Espace lance le chrono ou passe au joueur suivant, rien ne tourne derrière */
    if(document.getElementById('tb')){ if(e.key===' '&&document.getElementById('arb-tb')){ e.preventDefault(); arbDemarrer(); } return; }
    clic('[data-chaos-roue]:not([disabled])')||clic('[data-rd-tourner]')||clic('[data-tourner]')
      ||clic('[data-tir-lancer]')||clic('[data-tir-pouvoir]')||clic('[data-pm-lancer]');
    return;
  }
  /* mode table : N note la manche, les chiffres ne changent pas d'onglet derrière la table */
  if(document.getElementById('tb')){ if((e.key==='n'||e.key==='N')&&!document.querySelector('#modale .ov')) clic('[data-tb-noter]'); return; }
  if((e.key==='n'||e.key==='N')&&!document.querySelector('#modale .ov')){ clic('[data-folkmanche]')||clic('.barre-action .btn'); return; }
  if(/^[1-9]$/.test(e.key)&&!document.querySelector('#modale .ov')){
    var o=document.querySelectorAll('#nav .onglet')[Number(e.key)-1]; if(o){ e.preventDefault(); o.click(); }
  }
});

/* ---------- écran toujours allumé pendant une partie ----------
   Pendant une partie en cours (championnat, folklore, libre), en mode table ou
   en direct, on demande au navigateur de ne pas éteindre l'écran. */
var EVEIL={verrou:null,voulu:false};
function partieEnCoursIci(){
  try{
    if(typeof modeTable!=='undefined'&&modeTable) return true;
    if(typeof MIROIR!=='undefined'&&(MIROIR.actif||MIROIR.gel)) return true;
    if(vue==='partie'&&partieLive()) return true;
    if(vue==='folklore'&&folkloreEtat().partie&&!folkloreEtat().partie.fait) return true;
    if(vue==='libre'&&libreEtat().partie&&!libreEtat().partie.fait) return true;
  }catch(e){}
  return false;
}
function eveilMaj(){
  var voulu=partieEnCoursIci()&&!document.hidden;
  EVEIL.voulu=voulu;
  if(voulu&&!EVEIL.verrou&&navigator.wakeLock&&navigator.wakeLock.request){
    navigator.wakeLock.request('screen').then(function(v){
      EVEIL.verrou=v; v.addEventListener('release',function(){ EVEIL.verrou=null; });
      if(!EVEIL.voulu){ v.release().catch(function(){}); }
    }).catch(function(){});
  } else if(!voulu&&EVEIL.verrou){ EVEIL.verrou.release().catch(function(){}); EVEIL.verrou=null; }
}
document.addEventListener('visibilitychange',function(){ setTimeout(eveilMaj,200); });
setInterval(eveilMaj,5000);

/* ---------- app installable (site seulement) ---------- */
var INSTALL={invite:null};
if(location.protocol==='https:'&&'serviceWorker' in navigator&&!dansClaude()){
  window.addEventListener('load',function(){ navigator.serviceWorker.register('/sw.js').catch(function(){}); });
}
window.addEventListener('beforeinstallprompt',function(e){ e.preventDefault(); INSTALL.invite=e; if(vue==='reglages') render(); });
function appInstallee(){ return (window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true; }
function reglagesInstallHTML(){
  if(dansClaude()||appInstallee()) return '';
  var ios=/iPhone|iPad|iPod/.test(navigator.userAgent);
  return bloc('<h2 style="margin-bottom:6px">\u{1F4F2} Installer l’app</h2>'
    +'<p class="aide">Le Coq sur l’écran d’accueil : une icône, en plein écran sans la barre du navigateur, et qui s’ouvre même sans réseau.</p>'
    +(INSTALL.invite?'<button class="btn p" style="width:100%;margin-top:8px" data-installer="1">Installer Le Coq</button>'
      :ios?'<p class="aide" style="margin-top:8px">Sur iPhone, dans Safari : touche <b>Partager</b> (le carré avec la flèche), puis <b>« Sur l’écran d’accueil »</b>.</p>'
      :'<p class="aide" style="margin-top:8px">Dans Chrome ou Edge : menu <b>⋮</b> → <b>« Installer l’application »</b> (ou l’icône d’installation dans la barre d’adresse).</p>'));
}
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-installer]'); if(!b||!INSTALL.invite) return;
  INSTALL.invite.prompt(); INSTALL.invite.userChoice.then(function(){ INSTALL.invite=null; render(); });
});

document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-rapide]'); if(!b) return;
  try{ localStorage.setItem('coq:rapide',rapide()?'0':'1'); }catch(x){}
  document.body.classList.toggle('rapide',rapide()); render();
  toast(rapide()?'\u26A1 Animations rapides':'Animations normales');
});
setTimeout(function(){ document.body.classList.toggle('rapide',rapide()); },0);

function montrerLancement(){
  var b=document.querySelector('.barre-action [data-folkstart]')||document.querySelector('[data-folkstart]'); if(!b) return;
  try{ b.scrollIntoView({behavior:'smooth',block:'center'}); }catch(e){}
  b.classList.add('appel'); setTimeout(function(){ b.classList.remove('appel'); },2600);
}

/* ============================================================
   SAUVEGARDE AUTO SUR LE SERVEUR
   Une copie de tout (championnats, folklore, parties libres) part
   sur le serveur une fois par jour au plus vite après un changement,
   et on garde les 30 derniers jours. La clé secrète de l'appareil
   permet de tout retrouver sur un autre téléphone.
   ============================================================ */
var BKP={etat:'',liste:null,ouvert:false,conf:null,saisie:false};
function bkpCle(){
  var k=null; try{ k=localStorage.getItem('coq:bkp-cle'); }catch(e){}
  if(!k||k.length<16){ var a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; k='';
    var r=new Uint8Array(20); (window.crypto||{getRandomValues:function(x){ for(var i=0;i<x.length;i++) x[i]=Math.random()*256; return x; }}).getRandomValues(r);
    for(var i=0;i<20;i++) k+=a[r[i]%a.length];
    try{ localStorage.setItem('coq:bkp-cle',k); }catch(e){} }
  return k;
}
function bkpJoli(k){ return k.replace(/(.{5})(?=.)/g,'$1-'); }
function bkpOn(){ try{ return localStorage.getItem('coq:bkp')!=='0'; }catch(e){ return true; } }
function bkpCollecte(){
  var cles={}, joueurs=0, parties=0;
  try{ for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i);
    if(!k||k.indexOf('coq')!==0||/^coq:(bkp|son|decor|rapide|trash|sync|hp|eveil|secours|derniere)/.test(k)) continue;
    cles[k]=localStorage.getItem(k); } }catch(e){}
  try{ joueurs=D.joueurs.length; parties=partiesJouees(D).length; }catch(e){}
  return {v:1,quand:Date.now(),cles:cles,joueurs:joueurs,parties:parties};
}
var bkpMinuteur=null, bkpDerniere=null;
function bkpPlanifier(){
  if(dansClaude()||!bkpOn()||typeof sbFetch!=='function') return;
  if(!D||!D.joueurs||!D.joueurs.length) return;
  clearTimeout(bkpMinuteur);
  bkpMinuteur=setTimeout(bkpEnvoyer,8000);
}
function bkpEnvoyer(){
  var data=bkpCollecte(), brut=JSON.stringify(data.cles);
  if(brut===bkpDerniere) return Promise.resolve();
  BKP.etat='envoi';
  return sbFetch('/rest/v1/rpc/coq_backup_ecrire',{p_cle:bkpCle(),p_donnees:data}).then(function(){
    bkpDerniere=brut; BKP.etat='ok';
    try{ localStorage.setItem('coq:bkp-t',String(Date.now())); }catch(e){}
  }).catch(function(){ BKP.etat='erreur'; });
}
function bkpQuand(){ try{ return Number(localStorage.getItem('coq:bkp-t'))||null; }catch(e){ return null; } }
function reglagesBackupHTML(){
  if(dansClaude()) return '';
  var on=bkpOn(), k=bkpCle(), l=BKP.liste;
  var liste='';
  if(BKP.ouvert){
    if(l===null) liste='<p class="aide" style="margin-top:8px">Chargement des copies…</p>';
    else if(!l.length) liste='<p class="aide" style="margin-top:8px">Aucune copie trouvée sur le serveur pour cette clé.</p>';
    else liste='<div class="bkp-l">'+l.map(function(c){
      var d=new Date(c.jour+'T12:00:00');
      return '<div class="bkp-c"><span><b>'+d.toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'})+'</b><small>'
        +c.joueurs+' joueurs · '+c.parties+' parties</small></span>'
        +(BKP.conf===c.jour?'<span class="bkp-ok"><button class="btn p" data-bkp-restaurer="'+c.jour+'">Oui, remplacer</button><button class="btn" data-bkp-non="1">Non</button></span>'
          :'<button class="btn" data-bkp-conf="'+c.jour+'">Restaurer</button>')+'</div>'
        +(BKP.conf===c.jour?'<p class="aide" style="margin:0 4px 4px">Tout ce qui est sur cet appareil sera remplacé par cette copie (une copie de secours locale est faite avant).</p>':''); }).join('')+'</div>';
  }
  return bloc('<h2 style="margin-bottom:6px">\u2601\uFE0F Sauvegarde sur le serveur</h2>'
    +'<p class="aide">Tout part en sécurité sur le serveur après chaque changement. On garde une copie par jour pendant 30 jours, même si le téléphone est perdu ou vidé.</p>'
    +'<button class="btn-chaos'+(on?' on':'')+'" data-bkp-on="1" style="margin:8px 0 0;width:100%"><span class="bc-e">\u2601\uFE0F</span><span class="bc-t"><b>Sauvegarde automatique</b><small>'
    +(on?'Activée · dernière copie '+depuisQuand(bkpQuand()):'Désactivée')+'</small></span><span class="bc-s"><i></i></span></button>'
    +'<p class="aide" style="margin-top:10px">Ta clé secrète (garde-la, elle permet de tout retrouver sur un autre appareil) :</p>'
    +'<div class="bkp-k" data-bkp-copier="1">'+bkpJoli(k)+'</div>'
    +'<div class="duo-outils" style="margin-top:8px"><button class="btn" data-bkp-voir="1">\u{1F4C2} Voir les copies</button><button class="btn" data-bkp-autre="1">\u{1F511} Utiliser une autre clé</button></div>'
    +(BKP.saisie?'<div class="bkp-saisie"><input id="bkp-in" placeholder="Colle la clé de l’autre appareil" autocomplete="off" autocapitalize="characters"><button class="btn p" data-bkp-valider="1">OK</button></div>':'')
    +liste);
}
function bkpCharger(){
  BKP.liste=null; BKP.ouvert=true; render();
  sbFetch('/rest/v1/rpc/coq_backup_liste',{p_cle:bkpCle()}).then(function(l){ BKP.liste=l||[]; render(); })
    .catch(function(){ BKP.liste=[]; toast('Serveur injoignable'); render(); });
}
document.addEventListener('click',function(e){
  var t=e.target.closest&&e.target.closest('[data-bkp-on],[data-bkp-voir],[data-bkp-autre],[data-bkp-copier],[data-bkp-restaurer],[data-bkp-valider],[data-bkp-conf],[data-bkp-non]'); if(!t) return;
  if(t.hasAttribute('data-bkp-on')){ var on=!bkpOn(); try{ localStorage.setItem('coq:bkp',on?'1':'0'); }catch(x){}
    if(on) bkpEnvoyer().then(render); render(); return; }
  if(t.hasAttribute('data-bkp-voir')){ if(BKP.ouvert){ BKP.ouvert=false; render(); } else bkpCharger(); return; }
  if(t.hasAttribute('data-bkp-copier')){ var k=bkpJoli(bkpCle());
    try{ navigator.clipboard.writeText(k).then(function(){ toast('Clé copiée'); },function(){}); }catch(x){} return; }
  if(t.hasAttribute('data-bkp-autre')){ BKP.saisie=!BKP.saisie; render(); var i=document.getElementById('bkp-in'); if(i) i.focus(); return; }
  if(t.hasAttribute('data-bkp-valider')){
    var s=String((document.getElementById('bkp-in')||{}).value||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
    if(s.length<16){ toast('Clé trop courte'); return; }
    try{ localStorage.setItem('coq:bkp-cle',s); }catch(x){} BKP.saisie=false; bkpDerniere=null; bkpCharger(); return; }
  if(t.hasAttribute('data-bkp-conf')){ BKP.conf=t.getAttribute('data-bkp-conf'); render(); return; }
  if(t.hasAttribute('data-bkp-non')){ BKP.conf=null; render(); return; }
  var jour=t.getAttribute('data-bkp-restaurer'); BKP.conf=null;
  instantane(true);
  sbFetch('/rest/v1/rpc/coq_backup_lire',{p_cle:bkpCle(),p_jour:jour}).then(function(d){
    if(!d||!d.cles){ toast('Copie illisible'); return; }
    try{ Object.keys(d.cles).forEach(function(k){ localStorage.setItem(k,d.cles[k]); }); }catch(x){ toast('Pas assez de place'); return; }
    toast('Copie restaurée'); setTimeout(function(){ location.reload(); },600);
  }).catch(function(){ toast('Serveur injoignable'); });
});
