/* ============================================================
   LE SERVEUR DU JEU EN LIGNE
   Il garde l'état complet de chaque table et fait respecter les règles
   (coqmoteur.js). Un téléphone envoie ce qu'il veut faire ; il reçoit seulement
   ce que son joueur a le droit de voir (coqVue). Chaque appareil a une clé
   secrète : on ne peut pas jouer, ni regarder, à la place d'un autre.
   Un joueur peut avoir un compte (comptes.js) : le téléphone montre son jeton en
   s'asseyant, le serveur dit qui c'est. À la fin, la partie va dans ses stats.
   S : ce qui dépend de l'endroit où il tourne (base, horloge, messages, comptes).
   ============================================================ */
function coqCodeTable(){ var a='ABCDEFGHJKLMNPQRSTUVWXYZ', c=''; for(var i=0;i<4;i++) c+=a[coqHasard(a.length)]; return c; }
/* un message par joueur, sur un canal que lui seul connaît */
function coqMessages(code,version,etat,cles,maintenant){
  return Object.keys(cles).map(function(id){ var j=coqJ(etat,id); return {topic:'coq-'+code+'-'+cles[id].slice(0,32),event:'etat',payload:{etat:coqVue(etat,j&&!j.parti?id:null),version:version,maintenant:maintenant}}; });
}
async function servirCoq(q,S){
  if(!q||typeof q!=='object') return {err:'Demande illisible.'};
  var moi=String(q.moi||''), cle=String(q.cle||''), code=String(q.code||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4), l, r, v, cles, t;
  if(!/^[A-Za-z0-9_-]{3,24}$/.test(moi)||moi==='__proto__'||cle.length<20||cle.length>80) return {err:'Identité manquante.'};
  var emp=await S.empreinte(moi+':'+cle), c=null, entre=q.a==='creer'||(q.a==='jouer'&&q.action&&q.action.type==='rejoindre');
  if(entre){
    if(q.jeton&&S.compte) c=await S.compte(String(q.jeton)); if(q.jeton&&!c||/^c_/.test(moi)!==!!c||c&&c.siege!==moi) return {err:'Reconnecte-toi à ton compte.',sorti:true};
    if(!c&&S.pris&&await S.pris(q.a==='creer'?q.nom:q.action.nom)) return {err:'Ce prénom est celui d’un compte. Connecte-toi, ou choisis un autre prénom.',pris:true};
    if(q.action){ delete q.action.compte; if(c){ q.action.nom=c.nom; q.action.compte=c; } }
  }
  if(q.a==='creer'){
    var nom=(c?c.nom:String(q.nom||'')).trim().slice(0,16)||'Joueur';
    for(var k=0;k<8;k++){
      code=coqCodeTable(); var et=coqNouvelEtat(code,moi,nom); var rg=q.regles&&typeof q.regles==='object'?q.regles:{}; if(q.temps!=null) rg.temps=q.temps; et=agirCoq(et,moi,{type:'regles',regles:rg},S.maintenant()).etat||et; cles={}; cles[moi]=emp; if(c) et=agirCoq(et,moi,{type:'rejoindre',nom:nom,compte:c},S.maintenant()).etat||et;
      if(await S.creer(code,et,cles)) return {code:code,etat:coqVue(et,moi),version:1,maintenant:S.maintenant()};
    }
    return {err:'Impossible de créer la table, réessaie.'};
  }
  if(code.length!==4) return {err:'Le code fait 4 lettres.'};
  for(var essai=0;essai<8;essai++){
    l=await S.lire(code); if(!l) return {absent:true}; cles=l.cles||{}; var place=Object.prototype.hasOwnProperty.call(cles,moi)?cles[moi]:null, bon=place===emp;
    if(q.a==='voir') return q.v===l.version&&bon?{meme:true,maintenant:S.maintenant()}:{etat:coqVue(l.etat,bon?moi:null),version:l.version,maintenant:S.maintenant(),membre:bon};
    if(q.a!=='jouer'||!q.action||typeof q.action!=='object') return {err:'Demande illisible.'};
    if(q.action.type==='rejoindre'?(place&&!bon&&!c):!bon) return {err:'Cette place est prise par un autre appareil.'};
    t=S.maintenant(); r=agirCoq(l.etat,moi,q.action,t);
    if(!r.ok) return {err:r.err||'',refus:true,etat:coqVue(l.etat,bon?moi:null),version:l.version,maintenant:t};
    if(q.action.type==='rejoindre') cles[moi]=emp;
    /* celui qui s'en va, ou qu'on enlève, est prévenu une dernière fois ; sa clé n'ouvre plus la table */
    var avant=Object.assign({},cles); if(q.action.type==='quitterSalon'||q.action.type==='partir') delete cles[moi]; if(q.action.type==='retirer') delete cles[String(q.action.cible)];
    v=await S.ecrire(code,l.version,r.etat,cles);
    if(v){ if(r.etat.phase==='finpartie'&&l.etat.phase!=='finpartie'&&S.resultats){ try{ var res=coqResultats(r.etat); if(res.length) await S.resultats(res); }catch(e){ if(typeof console!=='undefined') console.error('stats '+e.message); } }
      await S.prevenir(coqMessages(code,v,r.etat,avant,t)); return {etat:coqVue(r.etat,cles[moi]?moi:null),version:v,maintenant:t}; }
  }
  return {err:'Le réseau est occupé, réessaie.'};
}
/* une partie finie, vue par les stats : une ligne pour chaque joueur qui a un compte. L'XP suit le même barème que dans l'app (xp.js) */
function coqResultats(et){
  var h=et.historique||[], n=et.joueurs.length, mode={championnat:'c',folklore:'f'}[et.regles.mode]||'l'; if(et.phase!=='finpartie'||!et.pid||!h.length||n<2) return [];
  var cl=(et.classement||[]).map(function(x){ return x.id; }), p={joueurs:et.joueurs.map(function(j){ return j.id; }),manches:h,bonus:{}}; if(et.bonus) p.bonus[et.bonus.id]=et.bonus.v;
  return et.joueurs.filter(function(j){ return j.cid; }).map(function(j){
    var ok=0, ko=0, mg=0, nb=0, pts=0, mini=null, maxi=null, k=et.cpt&&et.cpt[j.id]||[0,0], rg=cl.indexOf(j.id)+1||n;
    h.forEach(function(m){ var v=(m.scores||{})[j.id], t=(m.totaux||{})[j.id]; if(v==null) return; v=Number(v)||0; nb++; pts+=v; if(v<=0) mg++; if(m.coq===j.id){ if(m.coqOk) ok++; else ko++; } if(t!=null){ mini=mini===null?t:Math.min(mini,t); maxi=maxi===null?t:Math.max(maxi,t); } });
    var x=et.gagnant===j.id?xpExploits(p,j.id,et.regles.limite):'', f=[mode,0,n,rg,ok,ko,mg,nb,pts,x];
    return {partie:et.pid,compte:j.cid,mode:mode,fin:new Date((et.suite&&et.suite.fin)||et.maj||Date.now()).toISOString(),nj:n,place:rg,coq_ok:ok,coq_ko:ko,manches_g:mg,manches:nb,points:pts,exploits:x,colles:k[0],rates:k[1],mini:mini,maxi:maxi,xp:xpSomme(xpLignes(f))};
  });
}
