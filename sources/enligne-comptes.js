/* ============================================================
   LES COMPTES : L'ÉCRAN
   Un pseudo, un mot de passe, une photo. Le téléphone garde un jeton : on reste
   connecté. Sur un autre téléphone, on retrouve tout avec son mot de passe.
   Sans compte, on joue toujours comme avant, avec son prénom.
   Le serveur : fonction Supabase « coq-comptes » (serveur/comptes.js).
   ============================================================ */
var SB_COMPTES=SB_TABLE.replace('coq-table','coq-comptes');
var CP={moi:null,liste:[],lu:0,vue:null,id:null,fiche:null,photo:null,donne:null,invites:{},ch:null,canal:null,file:0,err:null,occupe:false};
(function(){ try{ var m=JSON.parse(elLS('coq:compte')||'null'); if(m&&m.id&&m.nom&&m.siege&&elLS('coq:compte:jeton')) CP.moi=m; }catch(e){} })();

function cpJeton(){ return CP.moi&&elLS('coq:compte:jeton')||''; }
function cpGarder(m,jeton){ CP.moi=m; if(jeton){ elLS('coq:compte:jeton',jeton); elLS('coq:compte:deja','1'); } elLS('coq:compte',JSON.stringify(m)); elLS('coq:el:nom',m.nom); if(EL.ouvert&&!EL.code) EL.moi=elMoi(); cpEcouter(); }
/* ce téléphone n'est plus connecté : on garde seulement le prénom */
function cpOublier(){ CP.moi=null; CP.liste=[]; CP.lu=0; CP.fiche=null; try{ localStorage.removeItem('coq:compte'); localStorage.removeItem('coq:compte:jeton'); }catch(e){} cpEcouter(); if(EL.ouvert&&!EL.code) EL.moi=elMoi(); }
function cpDemander(q){
  var j=cpJeton(); if(j) q.jeton=j;
  return sbFetch('/functions/v1/'+SB_COMPTES+'?forceFunctionRegion=eu-west-3',q).then(function(r){ if(r&&r.sorti&&j&&j===cpJeton()){ cpOublier(); toast('Reconnecte-toi à ton compte.'); cpFermer(); cpRedessiner(); } else if(r&&r.moi) cpGarder(r.moi,r.jeton); return r||{}; });
}
function cpRedessiner(){ if(EL.ouvert&&(!EL.code||!EL.etat||EL.etat.phase==='salon')) renderEL(); }
function cpPhotoDe(x){ if(x&&x.photo) return x.photo; var i=COQ_COULEURS.indexOf(x&&x.coul), h=0, t=String(x&&(x.id||x.nom)||''), k; if(i<0){ for(k=0;k<t.length;k++) h=(h*31+t.charCodeAt(k))%997; i=h%COQ_COULEURS.length; } return saImage('pq-'+i); }
/* « samy » devient « Samy » ; « DJ Jaz » et « momo13 » restent comme on les a écrits */
function cpMajuscule(n){ n=String(n||'').replace(/\s+/g,' ').trim(); return /^[a-zà-ÿ][a-zà-ÿ' -]*$/.test(n)?n.charAt(0).toUpperCase()+n.slice(1):n; }
/* une photo qui ne se charge pas : le portrait du coq prend sa place */
document.addEventListener('error',function(e){ var i=e.target; if(i&&i.tagName==='IMG'&&/\/coq-photos\//.test(i.src)) i.src=saImage('pq-0'); },true);

/* ---------- qui est là : une petite visite au serveur toutes les minutes ---------- */
function cpOu(){ return EL.ouvert&&EL.code&&EL.etat?EL.robots?'robots':EL.etat.phase==='salon'?'salon':'jeu':''; }
function cpBattre(){
  if(!CP.moi||document.hidden||navigator.onLine===false) return Promise.resolve();
  CP.file=Date.now(); return cpDemander({a:'present',ou:cpOu()}).then(function(r){ if(!r.liste) return; var av=JSON.stringify(CP.liste.map(cpTrace)); CP.liste=r.liste; CP.lu=Date.now(); if(av!==JSON.stringify(CP.liste.map(cpTrace))){ cpRedessiner(); if(CP.vue==='comptes'||CP.vue==='amis') cpPeindre(); } },function(){});
}
function cpTrace(x){ return [x.id,x.nom,x.photo,x.la,x.ou,x.xp]; }
setInterval(function(){ if(CP.moi&&Date.now()-CP.file>55000) cpBattre(); },15000);
document.addEventListener('visibilitychange',function(){ if(!document.hidden&&CP.moi){ if(Date.now()-CP.file>20000) cpBattre(); cpEcouter(); } });
setTimeout(function(){ if(CP.moi){ cpBattre(); cpEcouter(); } },4500);
function cpAmis(){ return CP.liste.filter(function(x){ return CP.moi&&x.id!==CP.moi.id; }); }
function cpEtatAmi(x){ return x.la?x.ou==='jeu'?'en pleine partie':x.ou==='salon'?'à une table':x.ou==='robots'?'contre des robots':'connecté':cpQuand(x.vu); }
function cpQuand(v){ var t=new Date(v).getTime(), m=(Date.now()-t)/6e4; return !(m>=0)?'':m<60?'il y a '+Math.max(2,Math.round(m))+' min':m<1440?'il y a '+Math.round(m/60)+' h':m<2880?'hier':m<43200?'il y a '+Math.round(m/1440)+' jours':'il y a longtemps'; }

/* ---------- les invitations : un canal que seul mon compte connaît ---------- */
function cpEcouter(){
  var nom=CP.moi&&CP.moi.canal||null; if(CP.canal===nom) return; if(CP.ch&&EL.cli) try{ EL.cli.removeChannel(CP.ch); }catch(e){} CP.ch=null; CP.canal=nom; if(!nom) return;
  chargerSupabase().then(function(lib){ if(!lib||CP.canal!==nom||CP.ch){ if(!lib&&CP.canal===nom) CP.canal=null; return; } var cli=EL.cli||(EL.cli=lib.createClient(SB_URL,SB_CLE));
    CP.ch=cli.channel(nom,{config:{broadcast:{self:false}}}).on('broadcast',{event:'invitation'},function(m){ if(m&&m.payload) cpInvitation(m.payload); }).subscribe(); });
}
function cpInvitation(x){
  if(!CP.moi||!x.de||!/^[A-Z]{4}$/.test(x.code||'')||x.de.id===CP.moi.id||EL.code===x.code) return; var b=document.getElementById('cp-inv'); if(b) b.remove();
  b=document.createElement('div'); b.id='cp-inv'; b.setAttribute('role','alertdialog'); b.setAttribute('aria-label','Invitation'); b.innerHTML='<img src="'+esc(cpPhotoDe(x.de))+'" alt=""><p><b>'+esc(x.de.nom)+'</b> t’invite à sa table.</p><button data-inv="oui">Rejoindre</button><button data-inv="non">Plus tard</button>'; document.body.appendChild(b);
  b.addEventListener('click',function(e){ var t=e.target.closest('[data-inv]'); if(!t) return; b.remove(); if(t.dataset.inv==='oui'){ cpFermer(); if(EL.ouvert) fermerEnLigne(); ouvrirEnLigne(x.code); } });
  try{ saSon('message'); }catch(e){} try{ navigator.vibrate&&navigator.vibrate([60,60,60]); }catch(e){} setTimeout(function(){ if(b.parentNode) b.remove(); },45000);
}
function cpInviter(id){
  var et=EL.etat; if(!EL.code||!et||EL.robots) return; CP.invites[EL.code+id]=1; renderEL();
  cpDemander({a:'inviter',id:id,code:EL.code}).then(function(r){ if(r.err){ toast(r.err); delete CP.invites[EL.code+id]; renderEL(); } },function(){ delete CP.invites[EL.code+id]; toast('Pas de connexion : réessaie.'); renderEL(); });
}

/* ---------- ce qu'on voit dans l'accueil et dans le salon ---------- */
function cpNiveauHTML(xp){ var n=niveauDe(xp); return 'Niveau '+n.n+', '+n.titre; }
/* à la place de « ton prénom » quand on a un compte */
function cpCarteHTML(){
  var m=CP.moi, n=niveauDe(m.xp); return '<button class="cp-carte" data-cp="moi"><img src="'+esc(cpPhotoDe(m))+'" alt=""><span><b>'+esc(m.nom)+'</b><small>'+n.emoji+' '+cpNiveauHTML(m.xp)+'</small><i class="cp-xp"><u style="width:'+n.pct+'%"></u></i></span><em>Mon compte</em></button>';
}
function cpCoinHTML(){ return CP.moi?'<button class="cp-coin photo" data-cp="moi" aria-label="Mon compte"><img src="'+esc(cpPhotoDe(CP.moi))+'" alt=""></button>':'<button class="cp-coin" data-cp="'+(elLS('coq:compte:deja')?'entrer':'creer')+'">Mon compte</button>'; }
function cpProposerHTML(){
  return '<div class="cp-prop"><p><b>Avec un compte</b>, tu as ta photo à la table, tes stats, et tu vois quels potes sont là.</p><div><button class="el-btn or" data-cp="creer">Créer mon compte</button><button class="el-btn" data-cp="entrer">Me connecter</button></div></div>';
}
function cpTeteHTML(x,sous,cls,attr){ return '<button class="cp-tete '+(cls||'')+(x.la?' la':'')+'" '+attr+'><span><img src="'+esc(cpPhotoDe(x))+'" alt=""></span><b>'+esc(x.nom)+'</b><small>'+sous+'</small></button>'; }
function cpAmisHTML(){
  if(!CP.moi) return ''; var l=cpAmis(); if(!l.length) return CP.lu?'<p class="cp-seul">Aucun pote n’a encore de compte. Envoie-leur le lien de l’app : ils créent le leur en dix secondes. <button data-cp="lien">Envoyer le lien</button></p>':'';
  var la=l.filter(function(x){ return x.la; }).length;
  return '<div class="cp-amis"><div class="el-lab">'+(la?la+' pote'+(la>1?'s connectés':' connecté'):'Tes potes')+'</div><div class="cp-file">'+l.slice(0,14).map(function(x){ return cpTeteHTML(x,cpEtatAmi(x),'','data-cp-joueur="'+esc(x.id)+'"'); }).join('')+(l.length>14?'<button class="cp-tete tout" data-cp="amis"><span>+'+(l.length-14)+'</span><b>Voir tout</b><small></small></button>':'')+'</div></div>';
}
/* dans le salon : on invite ceux qui sont là d'un seul geste */
function cpSalonHTML(et){
  if(!CP.moi||EL.robots) return ''; var pris={}; et.joueurs.forEach(function(j){ if(j.cid) pris[j.cid]=1; }); var l=cpAmis().filter(function(x){ return !pris[x.id]; }), la=l.filter(function(x){ return x.la; }); if(!l.length||et.joueurs.length>=COQ_MAX||!la.length&&et.joueurs.length>1) return '';
  return '<div class="el-bloc cp-inviter"><div class="el-lab">'+(la.length?'Tes potes connectés':'Tes potes')+'</div>'+(la.length?'<ul>'+la.slice(0,8).map(function(x){ var f=CP.invites[EL.code+x.id]; return '<li><img src="'+esc(cpPhotoDe(x))+'" alt=""><span><b>'+esc(x.nom)+'</b><small>'+cpEtatAmi(x)+'</small></span><button class="el-btn petit'+(f?'':' or')+'" data-cp-inviter="'+esc(x.id)+'"'+(f?' disabled':'')+'>'+(f?'Invité':'Inviter')+'</button></li>'; }).join('')+'</ul>':'<p class="el-aide">Aucun pote n’est sur l’app en ce moment. Envoie-leur le lien avec le bouton du haut.</p>')+'</div>';
}

/* ============================================================
   LA FEUILLE : créer, se connecter, mon compte, la fiche d'un pote
   ============================================================ */
function cpOuvrir(vue,id){
  CP.vue=vue; CP.id=id||null; CP.err=null; CP.donne=null; CP.fiche=null; CP.photo=vue==='creer'?null:CP.photo; if(!CP.avant) CP.avant=document.activeElement;
  if((vue==='moi'||vue==='joueur')&&CP.moi) cpDemander({a:'fiche',id:vue==='joueur'?id:CP.moi.id}).then(function(r){ if(CP.vue!==vue||(CP.id||null)!==(id||null)) return; if(r.fiche){ CP.fiche=r.fiche; if(vue==='moi'&&CP.moi&&r.fiche.stats.xp!==CP.moi.xp){ CP.moi.xp=r.fiche.stats.xp; cpGarder(CP.moi); cpRedessiner(); } } else CP.fiche={err:r.err||'Réessaie.'}; cpPeindre(); },function(){ CP.fiche={err:'Pas de connexion : réessaie.'}; cpPeindre(); });
  if(vue==='comptes'||vue==='amis') cpBattre();
  cpPeindre(true);
}
function cpFermer(){ var f=document.getElementById('compte'); CP.vue=null; CP.photo=null; CP.donne=null; if(f) f.remove(); document.body.classList.remove('cp-ouvert'); if(CP.avant){ try{ CP.avant.focus({preventScroll:true}); }catch(e){} CP.avant=null; } }
function cpChamp(nom,titre,o){
  var e=CP.err&&CP.err.champ===nom, id='cp-'+nom, mdp=o.type==='password';
  return '<div class="cp-champ'+(e?' faute':'')+'"><label for="'+id+'">'+titre+'</label><div><input id="'+id+'" name="'+(o.name||nom)+'" type="'+(o.type||'text')+'" value="'+esc(o.v||'')+'" maxlength="'+(o.max||100)+'" autocomplete="'+o.auto+'" autocapitalize="'+(o.cap||'none')+'" autocorrect="off" spellcheck="false"'+(o.mode?' inputmode="'+o.mode+'"':'')+(o.ph?' placeholder="'+o.ph+'"':'')+' aria-describedby="'+id+'-d"'+(e?' aria-invalid="true"':'')+' required>'+(mdp?'<button type="button" class="cp-oeil" data-cp-oeil="'+id+'" aria-label="Montrer le mot de passe">Voir</button>':'')+'</div><p id="'+id+'-d"'+(e?' role="alert"':'')+'>'+esc(e?CP.err.err:o.aide||'')+'</p></div>';
}
function cpFormHTML(a,champs,bouton,apres,avant){
  var g=CP.err&&!CP.err.champ?'<p class="cp-err" role="alert">'+esc(CP.err.err)+'</p>':'';
  return '<form data-cp-form="'+a+'" novalidate>'+(avant||'')+champs+g+'<button class="el-btn prim gros" type="submit"'+(CP.occupe?' disabled':'')+'>'+(CP.occupe?'Un instant…':bouton)+'</button></form>'+(apres||'');
}
function cpLien(v,t){ return '<button class="cp-lien" data-cp="'+v+'">'+t+'</button>'; }
function cpVue(){
  var v=CP.vue, g=CP.saisie||{}, t='', h='', dos='';
  if(v==='creer'){ t='Crée ton compte'; h=cpFormHTML('creer',cpChamp('nom','Ton pseudo',{auto:'username',cap:'words',max:16,v:g.nom||elNom(),aide:'C’est le nom que les autres verront.'})+cpChamp('mdp','Ton mot de passe',{type:'password',auto:'new-password',v:g.mdp,aide:'6 caractères au moins. Personne ne peut le lire.'}),'Créer mon compte','<div class="cp-bas">'+cpLien('entrer','J’ai déjà un compte')+'</div><p class="cp-info">Ton pseudo, ta photo et tes stats sont visibles par ceux qui ont un compte.</p>',
    '<button type="button" class="cp-ph" data-cp="photo"><img src="'+esc(CP.photo||saImage('pq-0'))+'" alt=""><span>'+(CP.photo?'Changer la photo':'Mettre ma photo')+'</span></button>'); }
  else if(v==='entrer'){ t='Connecte-toi'; h=cpFormHTML('entrer',cpChamp('nom','Ton pseudo',{auto:'username',cap:'words',max:16,v:g.nom||elNom()})+cpChamp('mdp','Ton mot de passe',{type:'password',auto:'current-password',v:g.mdp}),'Me connecter','<div class="cp-bas">'+cpLien('oubli','Mot de passe oublié')+cpLien('creer','Créer un compte')+'</div>'); }
  else if(v==='oubli'){ t='Mot de passe oublié'; dos='entrer'; h='<p class="cp-dit">Demande un code au chef des comptes : c’est Wass. Il te l’envoie, tu le tapes ici, et tu choisis un nouveau mot de passe.</p>'+cpFormHTML('code',cpChamp('nom','Ton pseudo',{auto:'username',cap:'words',max:16,v:g.nom||elNom()})+cpChamp('code','Le code de Wass',{auto:'one-time-code',mode:'numeric',max:9,v:g.code,ph:'6 chiffres'})+cpChamp('mdp','Ton nouveau mot de passe',{type:'password',auto:'new-password',v:g.mdp,aide:'6 caractères au moins.'}),'Changer mon mot de passe'); }
  else if(v==='moi'||v==='joueur') return cpFicheHTML(v==='moi');
  else if(v==='pseudo'){ t='Changer mon pseudo'; dos='moi'; h=cpFormHTML('pseudo',cpChamp('nom','Ton pseudo',{auto:'username',cap:'words',max:16,v:g.nom||CP.moi.nom,aide:'Tu te connecteras avec celui-là.'}),'Garder ce pseudo'); }
  else if(v==='mdp'){ t='Changer mon mot de passe'; dos='moi'; h=cpFormHTML('mdp',cpChamp('ancien','Ton mot de passe actuel',{type:'password',auto:'current-password',v:g.ancien})+cpChamp('nouveau','Le nouveau',{type:'password',auto:'new-password',v:g.nouveau,aide:'6 caractères au moins. Tes autres téléphones seront déconnectés.'}),'Changer'); }
  else if(v==='supprimer'){ t='Supprimer mon compte'; dos='moi'; h='<p class="cp-dit">Ton pseudo, ta photo et tes stats en ligne seront effacés pour de bon. Le championnat de l’app ne change pas.</p>'+cpFormHTML('supprimer',cpChamp('mdp','Ton mot de passe',{type:'password',auto:'current-password'}),'Supprimer pour de bon'); }
  else if(v==='chef'){ t='Code de chef'; dos='moi'; h='<p class="cp-dit">Le chef peut donner un nouveau code à ceux qui ont oublié leur mot de passe, et enlever un compte.</p>'+cpFormHTML('chef',cpChamp('code','Ton code',{auto:'off',cap:'characters',max:20,v:g.code}),'Devenir chef'); }
  else if(v==='photo') return cpPhotoHTML();
  else if(v==='comptes'||v==='amis'){ t=v==='comptes'?'Les comptes':'Tes potes'; dos=v==='comptes'?'moi':''; h=cpListeHTML(v==='comptes'); }
  return cpCadre(t,h,dos);
}
function cpCadre(t,h,dos){ return '<header>'+(dos?'<button class="el-x" data-cp="'+dos+'">‹ Retour</button>':'<i></i>')+'<h2>'+t+'</h2><button class="el-x" data-cp="fermer">Fermer</button></header><div class="cp-corps">'+h+'</div>'; }
function cpNb(n){ return String(n).replace(/(\d)(?=(\d{3})+$)/g,'$1\u202F'); }
function cpFicheHTML(mien){
  var F=CP.fiche, x=mien?CP.moi:cpAmis().filter(function(a){ return a.id===CP.id; })[0]||{nom:'',id:CP.id}, S=F&&F.stats, n=niveauDe(S?S.xp:x.xp), h; if(F&&F.nom) x=Object.assign({},x,{nom:F.nom,photo:F.photo,coul:F.coul,la:mien||F.la,vu:F.vu});
  h='<div class="cp-haut">'+(mien?'<button class="cp-ph" data-cp="photo"><img src="'+esc(cpPhotoDe(x))+'" alt="Ta photo"><span>'+(x.photo?'Changer la photo':'Mettre ma photo')+'</span></button>':'<div class="cp-ph'+(x.la?' la':'')+'"><img src="'+esc(cpPhotoDe(x))+'" alt=""></div>')+'<h3>'+esc(x.nom)+'</h3>'
    +'<p>'+n.emoji+' '+cpNiveauHTML(S?S.xp:x.xp)+'</p><div class="cp-barre" role="img" aria-label="'+n.reste+' XP sur '+n.besoin+'"><u style="width:'+n.pct+'%"></u></div><small>'+(n.max?'Niveau maximum':cpNb(n.reste)+' XP sur '+cpNb(n.besoin))+'</small>'+(mien?'':'<em>'+cpEtatAmi(x)+'</em>')+'</div>';
  if(!mien&&CP.moi) h+=cpActionHTML(x);
  if(F&&F.err) h+='<p class="cp-err">'+esc(F.err)+'</p>'; else if(!S) h+='<div class="cp-attend"><i></i></div>';
  else if(!S.parties) h+='<p class="cp-dit vide">'+(mien?'Tes stats arrivent dès ta première partie en ligne finie, contre au moins un autre joueur.':'Pas encore de partie en ligne finie.')+'</p>';
  else{
    var pc=function(a,b){ return b?Math.round(a/b*100)+' %':'–'; }, co=S.coqOk+S.coqKo, cl=S.colles+S.rates;
    h+='<dl class="cp-stats">'+[['Parties',cpNb(S.parties),S.manches+' manches'],['Victoires',cpNb(S.victoires),pc(S.victoires,S.parties)+' des parties'],['Coqs réussis',cpNb(S.coqOk),co?'sur '+co+', '+pc(S.coqOk,co):'pas encore coqué'],['Collages réussis',cpNb(S.colles),cl?'sur '+cl+', '+pc(S.colles,cl):'pas encore collé'],['Meilleure main',S.mini===null?'–':S.mini,'le plus petit total'],['Pire main',S.maxi===null?'–':S.maxi,'le plus gros total']].map(function(s){ return '<div><dt>'+s[0]+'</dt><dd>'+s[1]+'</dd><small>'+s[2]+'</small></div>'; }).join('')+'</dl>';
    if(F.contre.length) h+='<h4>'+(mien?'Contre qui tu joues':'Ses adversaires')+'</h4><ul class="cp-contre">'+F.contre.map(function(c){ var moiMeme=CP.moi&&c.id===CP.moi.id; return '<li'+(moiMeme?'':' role="button" tabindex="0" data-cp-joueur="'+esc(c.id)+'"')+'><img src="'+esc(cpPhotoDe(c))+'" alt=""><span><b>'+esc(moiMeme?'Toi':c.nom)+'</b><small>'+c.parties+' partie'+(c.parties>1?'s':'')+' ensemble</small></span><em>devant '+c.devant+' fois</em></li>'; }).join('')+'</ul>';
    h+='<h4>Dernières parties</h4><ul class="cp-der">'+F.dernieres.map(function(p){ return '<li><b>'+(p.place===1?'1er':p.place+'e')+'<small> sur '+p.nj+'</small></b><span>'+({c:'Championnat',f:'Folklore',l:'Libre'})[p.mode]+'<small>'+dateCourte(new Date(p.fin).getTime())+', '+p.points+' point'+(p.points>1?'s':'')+'</small></span><em>+'+p.xp+' XP</em></li>'; }).join('')+'</ul>';
  }
  if(mien) h+='<div class="cp-regl">'+[['pseudo','Changer mon pseudo'],['mdp','Changer mon mot de passe']].concat(CP.moi.chef?[['comptes','Gérer les comptes']]:[]).concat([['sortir','Me déconnecter'],['supprimer','Supprimer mon compte']]).map(function(l){ return '<button data-cp="'+l[0]+'">'+l[1]+'</button>'; }).join('')+'</div>'+(CP.moi.chef?'':'<div class="cp-bas">'+cpLien('chef','J’ai un code de chef')+'</div>');
  return cpCadre(mien?'Mon compte':'',h,'');
}
/* inviter ce pote : à ma table si j'en ai une, sinon j'en ouvre une */
function cpActionHTML(x){
  var et=EL.etat, table=EL.ouvert&&EL.code&&et&&!EL.robots&&et.phase==='salon', assis=table&&et.joueurs.some(function(j){ return j.cid===x.id; }), f=table&&CP.invites[EL.code+x.id];
  if(assis) return '<p class="cp-dit vide">Déjà assis à ta table.</p>'; if(EL.ouvert&&EL.code&&et&&!table) return '';
  return '<button class="el-btn prim gros" data-cp-appeler="'+esc(x.id)+'"'+(f||!x.la?' disabled':'')+'>'+(!x.la?'Pas là en ce moment':f?'Invité':table?'L’inviter à ma table':'Ouvrir une table et l’inviter')+'</button>';
}
function cpListeHTML(gere){
  var l=gere?CP.liste:cpAmis(), D9=CP.donne; if(!l.length) return CP.lu?'<p class="cp-dit vide">Pas encore d’autre compte.</p>':'<div class="cp-attend"><i></i></div>';
  return (gere?'<p class="cp-dit">Un pote a oublié son mot de passe ? Donne-lui un code : il marche une seule fois, pendant 24 heures.</p>':'')+(D9?'<div class="cp-code" role="status"><p>Le code de <b>'+esc(D9.nom)+'</b></p><strong>'+D9.code.slice(0,3)+' '+D9.code.slice(3)+'</strong><button class="el-btn or" data-cp="envoyercode">Envoyer</button></div>':'')
    +'<ul class="cp-liste">'+l.map(function(x){ var m=CP.moi&&x.id===CP.moi.id, s=CP.sur===x.id; return '<li><img src="'+esc(cpPhotoDe(x))+'" alt="" class="'+(x.la?'la':'')+'"><span'+(gere||m?'':' role="button" tabindex="0" data-cp-joueur="'+esc(x.id)+'"')+'><b>'+esc(x.nom)+'</b><small>'+(m?'toi':cpEtatAmi(x))+'</small></span>'+(gere&&!m?s?'<button class="el-btn petit prim" data-cp-retirer="'+esc(x.id)+'">Supprimer pour de bon</button>':'<button class="el-btn petit or" data-cp-donner="'+esc(x.id)+'">Code</button><button class="el-btn petit" data-cp-sur="'+esc(x.id)+'">Enlever</button>':'')+'</li>'; }).join('')+'</ul>';
}

/* ---------- la photo : on choisit, on cadre dans le rond ---------- */
var CPH=null;
function cpPhotoHTML(){
  var a=CPH&&CPH.im, retour=CP.moi?'moi':'creer';
  return cpCadre('Ta photo','<div class="cp-cadre">'+(a?'<canvas id="cp-toile" width="560" height="560" aria-label="Glisse pour cadrer ta photo"></canvas><p class="cp-dit">Glisse la photo pour la cadrer.</p><label class="cp-zoom"><span>Zoom</span><input type="range" min="1" max="4" step=".01" value="'+CPH.z+'" data-cp-zoom aria-label="Zoom"></label>':'<img class="cp-vide" src="'+esc(CP.moi?cpPhotoDe(CP.moi):CP.photo||saImage('pq-0'))+'" alt="">')+'</div>'
    +(CP.err?'<p class="cp-err" role="alert">'+esc(CP.err.err)+'</p>':'')+'<div class="cp-deux"><label class="el-btn'+(a?'':' prim gros')+'">'+(a?'Une autre':'Choisir une photo')+'<input type="file" accept="image/*" data-cp-fichier></label>'+(a?'<button class="el-btn prim" data-cp="garderphoto"'+(CP.occupe?' disabled':'')+'>'+(CP.occupe?'Un instant…':'Garder')+'</button>':'')+'</div>'+(!a&&CP.moi&&CP.moi.photo?'<div class="cp-bas">'+cpLien('sansphoto','Enlever ma photo')+'</div>':''),retour);
}
function cpFichier(f){
  if(!f) return; CP.err=null; var u=URL.createObjectURL(f), im=new Image();
  im.onload=function(){ if(!im.naturalWidth){ im.onerror(); return; } CPH={im:im,z:1,x:0,y:0,u:u}; cpPeindre(); }; im.onerror=function(){ URL.revokeObjectURL(u); CP.err={err:'Cette photo ne s’ouvre pas. Essaie avec une autre.'}; cpPeindre(); }; im.src=u;
}
/* le petit côté remplit le rond ; x et y : le décalage, en parts du rond */
function cpDessiner(c,T){
  var x=c.getContext('2d'), w=CPH.im.naturalWidth, h=CPH.im.naturalHeight, k=T/Math.min(w,h)*CPH.z, mx=Math.max(0,(w*k/T-1)/2), my=Math.max(0,(h*k/T-1)/2); CPH.x=Math.max(-mx,Math.min(mx,CPH.x)); CPH.y=Math.max(-my,Math.min(my,CPH.y));
  x.fillStyle='#1A2240'; x.fillRect(0,0,T,T); x.imageSmoothingQuality='high'; x.drawImage(CPH.im,T/2-w*k/2+CPH.x*T,T/2-h*k/2+CPH.y*T,w*k,h*k);
}
function cpCadrer(){
  var c=document.getElementById('cp-toile'), P={}, d0=0, z0=1; if(!c||!CPH) return; cpDessiner(c,560); var zoom=function(z){ CPH.z=Math.max(1,Math.min(4,z)); var r=document.querySelector('[data-cp-zoom]'); if(r) r.value=CPH.z; cpDessiner(c,560); };
  function ecart(){ var k=Object.keys(P); return k.length<2?0:Math.hypot(P[k[0]].x-P[k[1]].x,P[k[0]].y-P[k[1]].y); }
  c.onpointerdown=function(e){ P[e.pointerId]={x:e.clientX,y:e.clientY}; try{ c.setPointerCapture(e.pointerId); }catch(x){} d0=ecart(); z0=CPH.z; e.preventDefault(); };
  c.onpointermove=function(e){ var p=P[e.pointerId], n=Object.keys(P).length, r=c.clientWidth; if(!p) return; if(n===1){ CPH.x+=(e.clientX-p.x)/r; CPH.y+=(e.clientY-p.y)/r; } p.x=e.clientX; p.y=e.clientY; if(n>1&&d0){ zoom(z0*ecart()/d0); } else cpDessiner(c,560); };
  c.onpointerup=c.onpointercancel=function(e){ delete P[e.pointerId]; d0=ecart(); z0=CPH.z; }; c.onwheel=function(e){ e.preventDefault(); zoom(CPH.z*(e.deltaY<0?1.08:.93)); };
  var r=document.querySelector('[data-cp-zoom]'); if(r) r.oninput=function(){ CPH.z=Number(r.value); cpDessiner(c,560); };
}
function cpExporter(){ var c=document.createElement('canvas'), q=.86, d; c.width=c.height=360; cpDessiner(c,360); do{ d=c.toDataURL('image/jpeg',q); q-=.12; }while(d.length>150000&&q>.3); return d; }
function cpPhotoFinie(){ if(CPH&&CPH.u) URL.revokeObjectURL(CPH.u); CPH=null; }

/* ---------- dessiner et brancher ---------- */
function cpPeindre(neuve){
  if(!CP.vue) return; if(!CP.moi&&!/^(creer|entrer|oubli|photo)$/.test(CP.vue)) CP.vue='entrer';
  var f=document.getElementById('compte'), h, haut; if(!f){ f=document.createElement('div'); f.id='compte'; f.innerHTML='<div class="cp-feuille" role="dialog" aria-modal="true" tabindex="-1"></div>'; document.body.appendChild(f); cpBrancher(f); document.body.classList.add('cp-ouvert'); cpPlacer(); neuve=true; }
  var F=f.firstChild, foc=!neuve&&document.activeElement&&F.contains(document.activeElement)?document.activeElement.id:null, c=F.querySelector('.cp-corps'); haut=neuve?0:c?c.scrollTop:0; h=elTypo(cpVue()); F.innerHTML=h; F.setAttribute('aria-label',(F.querySelector('h2')||{}).textContent||'Compte'); F.className='cp-feuille v-'+CP.vue; c=F.querySelector('.cp-corps'); if(c) c.scrollTop=haut;
  if(CP.vue==='photo') cpCadrer(); var ch=CP.err&&CP.err.champ&&document.getElementById('cp-'+CP.err.champ)||foc&&document.getElementById(foc); if(ch) ch.focus(); else if(neuve) F.focus({preventScroll:true});
}
function cpPlacer(){ var v=window.visualViewport, f=document.getElementById('compte'); if(!f||!v) return; f.style.top=v.offsetTop+'px'; f.style.height=v.height+'px'; f.style.bottom='auto'; f.style.setProperty('--vh',v.height+'px'); }
if(window.visualViewport){ visualViewport.addEventListener('resize',function(){ cpPlacer(); var a=document.activeElement, f=document.getElementById('compte'); if(f&&a&&a.tagName==='INPUT'&&a.type!=='range'&&f.contains(a)) setTimeout(function(){ try{ a.scrollIntoView({block:'center'}); }catch(e){} },60); }); visualViewport.addEventListener('scroll',cpPlacer); }
function cpSaisie(form){ var g={}, l=form.querySelectorAll('input'); for(var i=0;i<l.length;i++) g[l[i].name]=l[i].value; return g; }
function cpEnvoyer(a,g){
  if(CP.occupe) return; CP.saisie=g; CP.err=null; CP.occupe=true; cpPeindre(); if(a==='creer'||a==='pseudo') g.nom=cpMajuscule(g.nom); var q={creer:{a:'creer',nom:g.nom,mdp:g.mdp,coul:COQ_COULEURS[Math.floor(Math.random()*COQ_COULEURS.length)]},entrer:{a:'entrer',nom:g.nom,mdp:g.mdp},code:{a:'code',nom:g.nom,code:g.code,mdp:g.mdp},pseudo:{a:'changer',nom:g.nom},mdp:{a:'mdp',ancien:g.ancien,nouveau:g.nouveau},supprimer:{a:'supprimer',mdp:g.mdp},chef:{a:'chef',code:g.code}}[a];
  cpDemander(q).then(function(r){
    CP.occupe=false; if(r.err){ CP.err=r; cpPeindre(); return; } CP.saisie=null; if(r.sorti) return;
    if(a==='creer'||a==='entrer'||a==='code'){ EL.fauteNom=false; var ph=a==='creer'&&CP.photo; CP.photo=null; cpFermer(); toast(a==='creer'?'Bienvenue '+CP.moi.nom+' !':'Te revoilà, '+CP.moi.nom+' !'); renderEL(); cpBattre(); if(ph) cpDemander({a:'changer',photo:ph}).then(function(x){ if(x.err) toast(x.err); cpRedessiner(); },function(){ toast('Ta photo n’est pas partie. Remets-la depuis « Mon compte ».'); }); return; }
    if(a==='supprimer'){ cpOublier(); cpFermer(); toast('Ton compte est supprimé.'); cpRedessiner(); return; }
    toast(a==='pseudo'?'C’est noté, '+CP.moi.nom+'.':a==='mdp'?'Mot de passe changé.':'Tu es le chef des comptes.'); cpRedessiner(); cpOuvrir(a==='chef'?'comptes':'moi');
  },function(){ CP.occupe=false; CP.err={err:'Pas de connexion : réessaie.'}; cpPeindre(); });
}
function cpFaire(v){
  if(v==='fermer'){ CP.saisie=null; cpPhotoFinie(); cpFermer(); return; }
  if(v==='lien'){ cpPartager('Viens jouer au Coq avec nous : '+SITE_PUBLIC); return; }
  if(v==='envoyercode'){ var d=CP.donne; if(d) cpPartager('Ton code pour Le Coq : '+d.code+'. Ouvre l’app, « Jouer en ligne », « Me connecter », « Mot de passe oublié », et tape-le avec ton pseudo '+d.nom+'.'); return; }
  if(v==='sortir'){ cpDemander({a:'sortir'}).catch(function(){}); cpOublier(); cpFermer(); toast('Tu es déconnecté.'); cpRedessiner(); return; }
  if(v==='sansphoto'){ CP.occupe=true; cpDemander({a:'changer',photo:null}).then(function(){ CP.occupe=false; cpRedessiner(); cpOuvrir('moi'); },function(){ CP.occupe=false; toast('Pas de connexion : réessaie.'); }); return; }
  if(v==='garderphoto'){
    if(!CPH) return; var p=cpExporter(); if(!CP.moi){ CP.photo=p; cpPhotoFinie(); CP.vue='creer'; CP.err=null; cpPeindre(true); return; }
    CP.occupe=true; CP.err=null; cpPeindre(); cpDemander({a:'changer',photo:p}).then(function(r){ CP.occupe=false; if(r.err){ CP.err=r; cpPeindre(); return; } cpPhotoFinie(); cpRedessiner(); cpALaTable(); cpOuvrir('moi'); },function(){ CP.occupe=false; CP.err={err:'Pas de connexion : réessaie.'}; cpPeindre(); }); return;
  }
  var fo=document.querySelector('#compte form'), g=fo&&cpSaisie(fo); if(g&&v==='photo'&&CP.vue==='creer') CP.saisie=g; else if(CP.vue!=='photo') CP.saisie=g&&/^(creer|entrer|oubli)$/.test(v)?{nom:g.nom}:null;   /* d'une page à l'autre, seul le pseudo suit */
  if(CP.vue==='photo'&&v!=='photo') cpPhotoFinie(); var photo=CP.photo; cpOuvrir(v); if(v==='creer'&&photo){ CP.photo=photo; cpPeindre(); }
}
/* j'ai changé de photo pendant que je suis assis : la table le sait tout de suite */
function cpALaTable(){ if(EL.code&&!EL.robots&&EL.etat&&elPresent(EL.etat)) jouer({type:'rejoindre',nom:elNom()},true); }
function cpPartager(t){ if(navigator.share){ navigator.share({title:'Le Coq',text:t}).catch(function(){}); return; } try{ navigator.clipboard.writeText(t).then(function(){ toast('Copié : envoie-le.'); },function(){ toast(t); }); }catch(e){ toast(t); } }
function cpBrancher(f){
  f.addEventListener('click',function(e){
    if(e.target===f){ cpFaire('fermer'); return; } var t=e.target.closest('button,[data-cp-joueur]'), d=t&&t.dataset; if(!t) return;
    if(d.cpOeil){ var i=document.getElementById(d.cpOeil), m=i.type==='password'; i.type=m?'text':'password'; t.textContent=m?'Cacher':'Voir'; t.setAttribute('aria-label',m?'Cacher le mot de passe':'Montrer le mot de passe'); i.focus(); return; }
    if(d.cp){ cpFaire(d.cp); return; } if(d.cpJoueur){ cpOuvrir('joueur',d.cpJoueur); return; } if(d.cpAppeler){ cpAppeler(d.cpAppeler); return; }
    if(d.cpSur){ CP.sur=d.cpSur; cpPeindre(); return; }
    if(d.cpDonner){ cpDemander({a:'donner',id:d.cpDonner}).then(function(r){ if(r.err){ toast(r.err); return; } CP.donne=r; cpPeindre(); var c=f.querySelector('.cp-code'); if(c) c.scrollIntoView({block:'center'}); },function(){ toast('Pas de connexion : réessaie.'); }); return; }
    if(d.cpRetirer){ cpDemander({a:'retirer',id:d.cpRetirer}).then(function(r){ if(r.err) toast(r.err); CP.sur=null; CP.liste=CP.liste.filter(function(x){ return x.id!==d.cpRetirer; }); cpPeindre(); cpBattre(); },function(){ toast('Pas de connexion : réessaie.'); }); return; }
  });
  f.addEventListener('submit',function(e){ e.preventDefault(); cpEnvoyer(e.target.dataset.cpForm,cpSaisie(e.target)); });
  f.addEventListener('change',function(e){ if(e.target.matches('[data-cp-fichier]')) cpFichier(e.target.files&&e.target.files[0]); });
  f.addEventListener('keydown',function(e){
    if(e.key==='Escape'){ e.stopPropagation(); cpFaire('fermer'); return; } if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.cpJoueur){ cpOuvrir('joueur',e.target.dataset.cpJoueur); return; }
    if(e.key!=='Tab') return; var l=[].filter.call(f.querySelectorAll('button,input,[tabindex="0"]'),function(x){ return !x.disabled&&x.offsetParent; }); if(!l.length) return; var a=document.activeElement; if(e.shiftKey&&(a===l[0]||a===f.firstChild)){ e.preventDefault(); l[l.length-1].focus(); } else if(!e.shiftKey&&a===l[l.length-1]){ e.preventDefault(); l[0].focus(); }
  });
}
/* « ouvrir une table et l'inviter » */
function cpAppeler(id){
  var et=EL.etat; if(EL.ouvert&&EL.code&&et&&!EL.robots&&et.phase==='salon'){ cpInviter(id); cpPeindre(); return; }
  cpFermer(); if(!EL.ouvert) ouvrirEnLigne(); creerTable().then(function(){ if(EL.code) cpInviter(id); });
}
/* les boutons des comptes dans l'accueil et le salon */
function cpClic(d){ if(d.cp){ cpFaire(d.cp); return true; } if(d.cpJoueur){ cpOuvrir('joueur',d.cpJoueur); return true; } if(d.cpInviter){ cpInviter(d.cpInviter); return true; } return false; }
/* dans les réglages de l'app */
function cpReglagesHTML(){
  if(typeof dansClaude==='function'&&dansClaude()) return ''; var m=CP.moi;
  return bloc('<h2 style="margin-bottom:10px">Mon compte en ligne</h2>'+(m?'<div class="cp-regl-app"><img src="'+esc(cpPhotoDe(m))+'" alt=""><p><b>'+esc(m.nom)+'</b><br>'+cpNiveauHTML(m.xp)+'</p></div><button class="btn p" data-cp-app="moi" style="width:100%">Ma photo, mes stats, mon mot de passe</button>'
    :'<p class="aide" style="margin-bottom:12px">Ta photo à la table, tes stats en ligne, et tes potes à inviter.</p><div class="duo"><button class="btn p" data-cp-app="creer">Créer mon compte</button><button class="btn" data-cp-app="entrer">Me connecter</button></div>'));
}
document.addEventListener('click',function(e){ var t=e.target.closest&&e.target.closest('[data-cp-app]'); if(t) cpFaire(t.dataset.cpApp); });
