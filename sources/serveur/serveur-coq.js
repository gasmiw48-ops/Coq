/* ============================================================
   LE SERVEUR DU JEU EN LIGNE
   Il garde l'état complet de chaque table et fait respecter les règles
   (coqmoteur.js). Un téléphone envoie ce qu'il veut faire ; il reçoit seulement
   ce que son joueur a le droit de voir (coqVue). Chaque appareil a une clé
   secrète : on ne peut pas jouer, ni regarder, à la place d'un autre.
   S : ce qui dépend de l'endroit où il tourne (base, horloge, messages).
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
  var emp=await S.empreinte(moi+':'+cle);
  if(q.a==='creer'){
    var nom=String(q.nom||'').trim().slice(0,16)||'Joueur';
    for(var k=0;k<8;k++){
      code=coqCodeTable(); var et=coqNouvelEtat(code,moi,nom); var rg=q.regles&&typeof q.regles==='object'?q.regles:{}; if(q.temps!=null) rg.temps=q.temps; et=agirCoq(et,moi,{type:'regles',regles:rg},S.maintenant()).etat||et; cles={}; cles[moi]=emp;
      if(await S.creer(code,et,cles)) return {code:code,etat:coqVue(et,moi),version:1,maintenant:S.maintenant()};
    }
    return {err:'Impossible de créer la table, réessaie.'};
  }
  if(code.length!==4) return {err:'Le code fait 4 lettres.'};
  for(var essai=0;essai<8;essai++){
    l=await S.lire(code); if(!l) return {absent:true}; cles=l.cles||{}; var place=Object.prototype.hasOwnProperty.call(cles,moi)?cles[moi]:null, bon=place===emp;
    if(q.a==='voir') return q.v===l.version&&bon?{meme:true,maintenant:S.maintenant()}:{etat:coqVue(l.etat,bon?moi:null),version:l.version,maintenant:S.maintenant(),membre:bon};
    if(q.a!=='jouer'||!q.action||typeof q.action!=='object') return {err:'Demande illisible.'};
    if(q.action.type==='rejoindre'?(place&&!bon):!bon) return {err:'Cette place est prise par un autre appareil.'};
    t=S.maintenant(); r=agirCoq(l.etat,moi,q.action,t);
    if(!r.ok) return {err:r.err||'',refus:true,etat:coqVue(l.etat,bon?moi:null),version:l.version,maintenant:t};
    if(q.action.type==='rejoindre') cles[moi]=emp;
    /* celui qui s'en va, ou qu'on enlève, est prévenu une dernière fois ; sa clé n'ouvre plus la table */
    var avant=Object.assign({},cles); if(q.action.type==='quitterSalon'||q.action.type==='partir') delete cles[moi]; if(q.action.type==='retirer') delete cles[String(q.action.cible)];
    v=await S.ecrire(code,l.version,r.etat,cles);
    if(v){ await S.prevenir(coqMessages(code,v,r.etat,avant,t)); return {etat:coqVue(r.etat,cles[moi]?moi:null),version:v,maintenant:t}; }
  }
  return {err:'Le réseau est occupé, réessaie.'};
}
