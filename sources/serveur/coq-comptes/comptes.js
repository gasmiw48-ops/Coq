// @ts-nocheck — fabriqué par serveur/assembler.sh : ne pas modifier ici
/* ============================================================
   LES COMPTES DU JEU DU COQ
   Créer son compte, se connecter, sa photo, ses stats, voir qui est là, inviter.
   Le mot de passe ne quitte cette fonction que sous forme d'empreinte (PBKDF2, un sel
   par compte) : personne ne peut le relire, ni Wass, ni la base. Un téléphone connecté
   garde un jeton au hasard ; la base n'en connaît que l'empreinte.
   S : ce qui dépend de l'endroit où ça tourne (rpc : les fonctions de sql/comptes.sql,
   poserPhoto, oterPhoto, prevenir, ip).
   ============================================================ */
var CPT_MIN=6, CPT_TOURS=600000, CPT_PHOTO=150000;
function cptNom(n){ return String(n==null?'':n).replace(/\s+/g,' ').trim(); }
/* « Émile », « emile » et « E-mile » sont la même personne */
function cptCle(n){ return cptNom(n).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'').slice(0,20); }
function cptNomMauvais(n){
  if(n.length<2) return 'Il faut au moins 2 lettres.'; if(n.length>16) return '16 lettres au maximum.';
  if(!/^[\p{L}\p{M}\p{N} ._'’-]+$/u.test(n)||cptCle(n).length<2) return 'Seulement des lettres, des chiffres et des espaces.'; return '';
}
function cptHexa(b){ return Array.from(new Uint8Array(b)).map(function(x){ return ('0'+x.toString(16)).slice(-2); }).join(''); }
function cptHasard(n){ return cptHexa(crypto.getRandomValues(new Uint8Array(n))); }
async function cptSha(t){ return cptHexa(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('coq-compte:'+t))); }
/* l'empreinte d'un mot de passe : volontairement lente à calculer */
async function cptDeriver(mdp,sel,tours){
  var k=await crypto.subtle.importKey('raw',new TextEncoder().encode(String(mdp).normalize('NFC')),'PBKDF2',false,['deriveBits']);
  return cptHexa(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(sel),iterations:tours},k,256));
}
async function cptHacher(mdp){ var sel=cptHasard(16); return 'pbkdf2$'+CPT_TOURS+'$'+sel+'$'+await cptDeriver(mdp,sel,CPT_TOURS); }
async function cptVerifier(mdp,garde){
  var p=String(garde||'').split('$'), a, d=0, i; if(p.length!==4||p[0]!=='pbkdf2'||!(Number(p[1])>0)) return false;
  a=await cptDeriver(mdp,p[2],Number(p[1])); if(a.length!==p[3].length) return false; for(i=0;i<a.length;i++) d|=a.charCodeAt(i)^p[3].charCodeAt(i); return d===0;
}
function cptAttente(s){ return {err:'Trop d’essais. Réessaie dans '+(s>90?Math.ceil(s/60)+' minutes':s+' secondes')+'.',attente:s}; }
/* la place à une table : la même sur tous les téléphones de ce compte */
function cptSiege(id){ return 'c_'+String(id).replace(/-/g,'').slice(0,20); }
function cptRendre(c){ return {id:c.id,nom:c.nom,photo:c.photo||null,coul:c.coul||null,canal:c.canal,chef:!!c.chef,xp:c.xp||0,siege:cptSiege(c.id)}; }
/* une image, une vraie, sans les informations cachées du téléphone (lieu, date…) */
function cptPhoto(d){
  var m=/^data:image\/(jpeg|webp);base64,([A-Za-z0-9+\/=]+)$/.exec(String(d||'')); if(!m||m[2].length>CPT_PHOTO*1.4) return null;
  var s; try{ s=atob(m[2]); }catch(e){ return null; } if(s.length<200||s.length>CPT_PHOTO) return null;
  if(m[1]==='jpeg'?s.slice(0,3)!=='\xFF\xD8\xFF':s.slice(0,4)!=='RIFF'||s.slice(8,12)!=='WEBP') return null; if(/Exif\x00\x00|http:\/\/ns\.adobe\.com\/xap/.test(s)) return null;
  var o=new Uint8Array(s.length), i; for(i=0;i<s.length;i++) o[i]=s.charCodeAt(i); return {type:'image/'+m[1],ext:m[1]==='jpeg'?'jpg':'webp',octets:o};
}
function cptCode6(){ var a=crypto.getRandomValues(new Uint32Array(1))[0]; return ('00000'+(a%1000000)).slice(-6); }

async function servirComptes(q,S){
  if(!q||typeof q!=='object') return {err:'Demande illisible.'}; var a=String(q.a||''), c, l, nom, cle, w, jeton, x, i;
  async function entrer(id){ jeton=cptHasard(32); c=await S.rpc('coq_c_session',{p_compte:id,p_h:await cptSha(jeton)}); return {jeton:jeton,moi:cptRendre(c)}; }

  if(a==='creer'||a==='entrer'||a==='code'){
    nom=cptNom(q.nom); cle=cptCle(nom); var mdp=String(q.mdp==null?'':q.mdp), mauvais=a==='creer'?cptNomMauvais(nom):cle.length<2?'Écris ton pseudo.':'';
    if(mauvais) return {err:mauvais,champ:'nom'};
    if(a!=='entrer'&&mdp.length<CPT_MIN) return {err:'Au moins '+CPT_MIN+' caractères.',champ:'mdp'}; if(!mdp||mdp.length>100) return {err:mdp?'100 caractères au maximum.':'Écris ton mot de passe.',champ:'mdp'};
    if(a==='creer'){
      if(await S.rpc('coq_c_lire',{p_cle:cle})) return {err:'Ce pseudo est déjà pris.',champ:'nom'};
      if((w=await S.rpc('coq_c_frein',{p_cle:'n:'+S.ip,p_max:12,p_secondes:3600}))||(w=await S.rpc('coq_c_frein',{p_cle:'n:tous',p_max:80,p_secondes:3600}))) return cptAttente(w);   /* on est une bande de potes : pas des centaines de comptes à l'heure */
      jeton=cptHasard(32); c=await S.rpc('coq_c_creer',{p_cle:cle,p_nom:nom,p_mdp:await cptHacher(mdp),p_coul:/^#[0-9A-Fa-f]{6}$/.test(String(q.coul||''))?q.coul:null,p_canal:'cpt-'+cptHasard(20),p_h:await cptSha(jeton)});
      return c?{jeton:jeton,moi:cptRendre(c)}:{err:'Ce pseudo est déjà pris.',champ:'nom'};
    }
    /* on ne cherche pas un mot de passe au hasard : peu d'essais par pseudo, et par connexion */
    if((w=await S.rpc('coq_c_frein',{p_cle:(a==='code'?'k:':'e:')+cle,p_max:a==='code'?6:10,p_secondes:600}))||(w=await S.rpc('coq_c_frein',{p_cle:'i:'+S.ip,p_max:60,p_secondes:600}))) return cptAttente(w);
    l=await S.rpc('coq_c_lire',{p_cle:cle}); if(!l) return {err:'Aucun compte à ce pseudo.',champ:'nom'};
    if(a==='entrer'){ if(!await cptVerifier(mdp,l.mdp)) return {err:'Ce n’est pas le bon mot de passe.',champ:'mdp'}; await S.rpc('coq_c_frein_oter',{p_cle:'e:'+cle}); return entrer(l.id); }
    /* mot de passe oublié : le code que le chef a donné, une seule fois ; les autres téléphones sont déconnectés */
    x=String(q.code||'').replace(/\D/g,''); if(x.length!==6||!await S.rpc('coq_c_code_prendre',{p_h:await cptSha('mdp:'+l.id+':'+x),p_genre:'mdp',p_compte:l.id})) return {err:'Ce code n’est pas bon, ou il est trop vieux.',champ:'code'};
    await S.rpc('coq_c_changer',{p_id:l.id,p:{mdp:await cptHacher(mdp)}}); await S.rpc('coq_c_sortir_tout',{p_compte:l.id,p_sauf:null}); await S.rpc('coq_c_frein_oter',{p_cle:'k:'+cle}); await S.rpc('coq_c_frein_oter',{p_cle:'e:'+cle}); return entrer(l.id);
  }

  /* ---------- la suite est pour un téléphone connecté ---------- */
  if(!/^[0-9a-f]{64}$/.test(String(q.jeton||''))) return {sorti:true}; var h=await cptSha(q.jeton);
  if(a==='sortir'){ await S.rpc('coq_c_sortir',{p_h:h}); return {ok:true}; }
  c=await S.rpc('coq_c_qui',{p_h:h,p_ou:a==='present'?(/^(salon|jeu|robots)$/.test(q.ou)?q.ou:''):null}); if(!c) return {sorti:true};
  switch(a){
  case 'moi': return {moi:cptRendre(c)};
  case 'present': return {moi:cptRendre(c),liste:await S.rpc('coq_c_liste',{})};
  case 'fiche': i=cptId(q.id)||c.id; x=await S.rpc('coq_c_fiche',{p_id:i}); return x?{fiche:x}:{err:'Ce joueur n’a plus de compte.'};

  case 'changer':
    x={}; if(q.nom!=null){ nom=cptNom(q.nom); w=cptNomMauvais(nom); if(w) return {err:w,champ:'nom'}; x.nom=nom; x.cle=cptCle(nom); }
    if(q.coul!=null&&/^#[0-9A-Fa-f]{6}$/.test(String(q.coul))) x.coul=q.coul;
    if(q.photo!==undefined){
      if((w=await S.rpc('coq_c_frein',{p_cle:'p:'+c.id,p_max:20,p_secondes:3600}))) return cptAttente(w);
      if(q.photo===null) x.photo=null; else { var ph=cptPhoto(q.photo); if(!ph) return {err:'Cette photo ne passe pas. Essaie avec une autre.',champ:'photo'}; x.photo=await S.poserPhoto(cptHasard(14)+'.'+ph.ext,ph); }
    }
    if(!Object.keys(x).length) return {moi:cptRendre(c)};
    if(!await S.rpc('coq_c_changer',{p_id:c.id,p:x})) return {err:'Ce pseudo est déjà pris.',champ:'nom'};
    if(x.photo!==undefined&&c.photo) await S.oterPhoto(c.photo);
    return {moi:cptRendre(await S.rpc('coq_c_qui',{p_h:h,p_ou:null}))};

  case 'mdp':
    if(String(q.nouveau||'').length<CPT_MIN) return {err:'Au moins '+CPT_MIN+' caractères.',champ:'nouveau'}; if(String(q.nouveau).length>100) return {err:'100 caractères au maximum.',champ:'nouveau'};
    if((w=await S.rpc('coq_c_frein',{p_cle:'m:'+c.id,p_max:8,p_secondes:600}))) return cptAttente(w); l=await S.rpc('coq_c_lire_id',{p_id:c.id});
    if(!await cptVerifier(String(q.ancien||''),l.mdp)) return {err:'Ce n’est pas ton mot de passe actuel.',champ:'ancien'};
    await S.rpc('coq_c_changer',{p_id:c.id,p:{mdp:await cptHacher(String(q.nouveau))}}); await S.rpc('coq_c_sortir_tout',{p_compte:c.id,p_sauf:h}); return {ok:true};

  case 'supprimer':
    if((w=await S.rpc('coq_c_frein',{p_cle:'m:'+c.id,p_max:8,p_secondes:600}))) return cptAttente(w); l=await S.rpc('coq_c_lire_id',{p_id:c.id});
    if(!await cptVerifier(String(q.mdp||''),l.mdp)) return {err:'Ce n’est pas ton mot de passe.',champ:'mdp'}; x=await S.rpc('coq_c_supprimer',{p_id:c.id}); if(x) await S.oterPhoto(x); return {ok:true};

  case 'inviter':
    i=cptId(q.id); x=String(q.code||'').toUpperCase(); if(!i||i===c.id||!/^[A-Z]{4}$/.test(x)) return {err:'Demande illisible.'};
    if((w=await S.rpc('coq_c_frein',{p_cle:'v:'+c.id,p_max:30,p_secondes:300}))) return cptAttente(w); l=await S.rpc('coq_c_lire_id',{p_id:i}); if(!l) return {err:'Ce joueur n’a plus de compte.'};
    await S.prevenir([{topic:l.canal,event:'invitation',payload:{de:{id:c.id,nom:c.nom,photo:c.photo||null},code:x,le:Date.now()}}]); return {ok:true};

  /* ---------- réservé au chef ---------- */
  case 'chef':   /* un code à usage unique, donné une fois à Wass */
    if((w=await S.rpc('coq_c_frein',{p_cle:'c:'+c.id,p_max:5,p_secondes:3600}))) return cptAttente(w);
    if(!await S.rpc('coq_c_code_prendre',{p_h:await cptSha('chef:'+String(q.code||'').toUpperCase().replace(/[^A-Z0-9]/g,'')),p_genre:'chef',p_compte:null})) return {err:'Ce code n’est pas bon.',champ:'code'};
    await S.rpc('coq_c_changer',{p_id:c.id,p:{chef:true}}); return {moi:cptRendre(await S.rpc('coq_c_qui',{p_h:h,p_ou:null}))};
  case 'donner':
    i=cptId(q.id); if(!c.chef||!i) return {err:'Réservé au chef.'}; l=await S.rpc('coq_c_lire_id',{p_id:i}); if(!l) return {err:'Ce joueur n’a plus de compte.'};
    x=cptCode6(); await S.rpc('coq_c_code',{p_h:await cptSha('mdp:'+i+':'+x),p_genre:'mdp',p_compte:i,p_minutes:1440}); return {code:x,nom:l.nom};
  case 'retirer':
    i=cptId(q.id); if(!c.chef||!i||i===c.id) return {err:'Réservé au chef.'}; x=await S.rpc('coq_c_supprimer',{p_id:i}); if(x) await S.oterPhoto(x); return {ok:true};
  }
  return {err:'Demande illisible.'};
}
function cptId(x){ x=String(x||'').toLowerCase(); return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x)?x:null; }
export {servirComptes};
