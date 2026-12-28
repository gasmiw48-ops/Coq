/* ============================================================
   XP, NIVEAUX, ÉCRAN DE FIN ET PROFILS GARDÉS EN LIGNE
   Le carnet (coq:xp) garde, pour chaque prénom, les faits de chaque
   partie finie : place, coqs, manches, points, exploits. L'XP se
   recalcule toujours à partir des faits. Effacer une saison ne touche
   pas au carnet ; annuler une partie retire ce qu'elle avait donné.
   Le carnet part sur le serveur sous le code de la bande.
   ============================================================ */

/* ---------- LE BARÈME (validé par Wass le 26 décembre 2026) ---------- */
var XP={deuxieme:70,troisieme:40,autre:20,coqOk:50,coqKo:-25,manche:20,moy10:40,moy15:20,moy25:-20,
  remontada:60,fil:40,propre:30,mini:10,badge:{bronze:100,argent:200,or:400},journee:100,tournoi:300};
function xpVictoire(n){ return n<=2?70:n===3?100:130+(n-4)*20; }
function xpPlace(n,rg){ return rg===1?xpVictoire(n):rg===2?(n<=2?XP.troisieme:XP.deuxieme):rg===3?XP.troisieme:XP.autre; }
/* 100 niveaux, un titre tous les 5 niveaux */
var NIVEAU_MAX=100;
var NIVEAUX=[[1,'Œuf','\u{1F95A}'],[5,'Poussin','\u{1F423}'],[10,'Coquelet','\u{1F425}'],[15,'Coq de basse-cour','\u{1F414}'],
  [20,'Coq de village','\u{1F3E1}'],[25,'Coq de combat','\u{1F413}'],[30,'Coq d’acier','\u{1F6E1}\uFE0F'],[35,'Coq enragé','\u{1F336}\uFE0F'],
  [40,'Coq du Panier','\u{1F9FA}'],[45,'Coq de la Canebière','\u{1F68B}'],[50,'Coq d’argent','\u{1F948}'],[55,'Coq du Vieux-Port','\u2693'],
  [60,'Coq de la Corniche','\u{1F30A}'],[65,'Coq des Calanques','\u{1F3D4}\uFE0F'],[70,'Coq d’or','\u{1F947}'],[75,'Coq du Vélodrome','\u{1F3DF}\uFE0F'],
  [80,'Coq de diamant','\u{1F48E}'],[85,'Roi du poulailler','\u{1F451}'],[90,'Empereur des coqs','\u{1F985}'],[95,'Coq immortel','\u{1F525}'],[100,'Légende de Marseille','\u{1F31F}']];
function titreNiveau(n){ var t=NIVEAUX[0]; NIVEAUX.forEach(function(x){ if(n>=x[0]) t=x; }); return t; }
function coutNiveau(n){ return 100+25*(n-1); }
function niveauDe(xp){
  var n=1, reste=Math.max(0,Math.round(xp||0)), besoin=coutNiveau(1);
  while(n<NIVEAU_MAX&&reste>=besoin){ reste-=besoin; n++; besoin=coutNiveau(n); }
  var t=titreNiveau(n);
  return {n:n,reste:reste,besoin:besoin,max:n>=NIVEAU_MAX,titre:t[1],emoji:t[2],pct:n>=NIVEAU_MAX?100:Math.round(reste/besoin*100)};
}
/* 12,4 = au niveau 12, à 40 % du 13 : la barre se dessine avec ce seul nombre */
function niveauPosition(xp){ var v=niveauDe(xp); return v.n+(v.max?0:v.reste/v.besoin); }

/* ---------- LE CARNET ----------
   {v,raz,x:{partie:annulée le},a:{ancien prénom:[nouveau,le]},
    j:{prénom:{n,c,i:[identifiants],p:{partie:faits},b:{badge:[le,partie]},d:{journée:…},t:{tournoi:…}}}}
   faits : [mode, le, joueurs, place, coqs réussis, coqs ratés, manches gagnées, manches, points, exploits] */
var XPL=null, XPT={};
function xpCle(nom){ return String(nom||'').toLowerCase().trim().replace(/\s+/g,' '); }
function xpNeuf(){ return {v:1,raz:0,x:{},a:{},j:{}}; }
function xpValide(c){ if(!c||typeof c!=='object'||!c.j) return null; if(!c.x) c.x={}; if(!c.a) c.a={}; if(!c.raz) c.raz=0;
  Object.keys(c.j).forEach(function(k){ var m=c.j[k]; if(!m||!m.n){ delete c.j[k]; return; } ['p','b','d','t'].forEach(function(z){ if(!m[z]) m[z]={}; }); if(!m.i) m.i=[]; }); return c; }
function xpLire(){
  if(XPL) return XPL;
  try{ XPL=xpValide(JSON.parse(localStorage.getItem('coq:xp')||'null')); }catch(e){}
  if(!XPL&&typeof D!=='undefined'&&D&&D.xp) XPL=xpValide(JSON.parse(JSON.stringify(D.xp)));
  return XPL||(XPL=xpNeuf());
}
function xpEcrire(){
  XPT={}; try{ localStorage.setItem('coq:xp',JSON.stringify(XPL)); }catch(e){}
  /* dans l'app Claude, pas de serveur : le carnet voyage avec le championnat */
  if(dansClaude()&&D) D.xp=XPL;
}
try{ window.addEventListener('storage',function(e){ if(e.key!=='coq:xp'||!e.newValue||!XPL) return; try{ if(xpFondre(XPL,xpValide(JSON.parse(e.newValue)))) XPT={}; }catch(x){} }); }catch(e){}
function xpAlias(L,k){ for(var i=0;i<4;i++){ var a=L.a[k]; if(!a||!a[0]||a[0]===k) break; k=a[0]; } return k; }
function xpFicheVide(n,c){ return {n:n,c:c||'#7C9BF2',i:[],p:{},b:{},d:{},t:{}}; }

/* verse le carnet B dans le carnet A ; répond vrai si A a appris quelque chose */
function xpFondre(A,B){
  if(!B) return false; var ch=false;
  if((B.raz||0)>A.raz){ A.raz=B.raz; ch=true; }
  Object.keys(B.a).forEach(function(k){ if(!A.a[k]||B.a[k][1]>A.a[k][1]){ A.a[k]=B.a[k]; ch=true; } });
  Object.keys(B.x).forEach(function(k){ if(!(A.x[k]>=B.x[k])){ A.x[k]=B.x[k]; ch=true; } });
  Object.keys(B.j).forEach(function(k0){ var k=xpAlias(A,k0), q=B.j[k0]; if(!A.j[k]){ A.j[k]=xpFicheVide(k===k0?q.n:k,q.c); ch=true; } if(xpVerser(A.j[k],q)) ch=true; });
  return xpMenage(A)||ch;
}
function xpVerser(m,q){
  var ch=false;
  q.i.forEach(function(id){ if(m.i.indexOf(id)<0){ m.i.push(id); ch=true; } });
  Object.keys(q.p).forEach(function(pid){ if(!m.p[pid]||q.p[pid][1]>m.p[pid][1]){ m.p[pid]=q.p[pid]; ch=true; } });
  ['b','d','t'].forEach(function(z){ Object.keys(q[z]).forEach(function(c){ if(!m[z][c]){ m[z][c]=q[z][c]; ch=true; } }); });
  return ch;
}
/* ce qui a été annulé ou remis à zéro s'en va, un prénom changé rejoint le nouveau */
function xpMenage(A){
  var ch=false;
  Object.keys(A.j).forEach(function(k){ var m=A.j[k], v=xpAlias(A,k);
    if(v!==k){ if(!A.j[v]) A.j[v]=xpFicheVide((A.a[k]&&A.a[k][2])||v,m.c); xpVerser(A.j[v],m); delete A.j[k]; ch=true; } });
  Object.keys(A.j).forEach(function(k){ var m=A.j[k];
    Object.keys(m.p).forEach(function(pid){ var f=m.p[pid]; if(f[1]<=A.raz||A.x[pid]>=f[1]){ delete m.p[pid]; ch=true; } });
    ['b','d','t'].forEach(function(z){ Object.keys(m[z]).forEach(function(c){ var f=m[z][c]; if(f[0]<=A.raz||(f[1]&&A.x[f[1]]>=f[0])){ delete m[z][c]; ch=true; } }); });
  });
  return ch;
}
/* deux carnets identiques ont la même empreinte, quel que soit l'ordre des lignes */
function xpEmpreinte(L){
  var tri=function(o,f){ return Object.keys(o||{}).sort().map(function(k){ return k+'='+f(o[k]); }).join(';'); }, js=function(x){ return JSON.stringify(x); };
  var s=L.raz+'#'+tri(L.x,js)+'#'+tri(L.a,js)+'#'+tri(L.j,function(m){ return m.n+m.c+m.i.slice().sort().join(',')+'|'+['p','b','d','t'].map(function(z){ return tri(m[z],js); }).join('|'); });
  var h=5381; for(var i=0;i<s.length;i++) h=(h*33^s.charCodeAt(i))|0; return s.length+'.'+h;
}

/* ---------- LES FAITS D'UNE PARTIE ---------- */
function xpFaits(p,id,mode,lim){
  var rg=rangsGeneriques(p), cr=0, cx=0, mg=0, nb=0, pts=0;
  (p.manches||[]).forEach(function(m){ var v=(m.scores||{})[id]; if(v===undefined||v===null||v==='') return; v=Number(v); if(isNaN(v)) return;
    nb++; pts+=v; if(v<=0) mg++; if(m.coq===id){ if(v<=0) cr++; else cx++; } });
  if(!nb) pts=Number((p.scores||{})[id])||0;
  return [mode,0,p.joueurs.length,rg[id]||p.joueurs.length,cr,cx,mg,nb,pts,p.premier===id?xpExploits(p,id,lim):''];
}
/* r : gagné après avoir été dernier (à 3 encore en jeu ou plus, dès la 2e manche) · f : gagné à plus de 85 points sur 100 */
function xpExploits(p,id,lim){
  lim=Number(lim)||100; var cum={}, hors={}, r=false, n=(p.manches||[]).length;
  if(!n) return '';
  p.joueurs.forEach(function(j){ cum[j]=(p.bonus&&p.bonus[j]!==undefined)?Number(p.bonus[j])||0:0; });
  p.manches.forEach(function(m,k){
    p.joueurs.forEach(function(j){ var v=(m.scores||{})[j]; if(v!==undefined&&v!==null&&!hors[j]) cum[j]+=Number(v)||0; });
    p.joueurs.forEach(function(j){ if(j!==id&&cum[j]>=lim) hors[j]=1; });
    var viv=p.joueurs.filter(function(j){ return !hors[j]; });
    if(k>=1&&k<n-1&&viv.length>=3&&viv.every(function(j){ return j===id||cum[j]<cum[id]; })) r=true;
  });
  return (r?'r':'')+(cum[id]>lim*.85?'f':'');
}
/* une vieille fiche de folklore, sans le détail des manches */
function xpFaitsFiche(f,id){
  var l=(f.classement||[]).map(function(c){ return c.id; }), d=(f.det&&f.det[id])||{n:0,pts:0,mg:0,ct:0,cr:0}, c=(f.classement||[])[l.indexOf(id)]||{};
  return ['f',0,l.length,l.indexOf(id)+1,d.cr,Math.max(0,d.ct-d.cr),d.mg,d.n,d.n?d.pts:Number(c.total)||0,d.x||''];
}
function xpPluriel(n){ return n>1?'s':''; }
function xpLignes(f){
  var l=[], som=0, n=f[2], rg=f[3], cr=f[4], cx=f[5], mg=f[6], nb=f[7], x=String(f[9]||'');
  var met=function(t,v,k){ if(v){ l.push({t:t,v:v,k:k}); som+=v; } };
  met(rg===1?'Victoire à '+n+' joueurs':rg===2?'Deuxième place':rg===3?'Troisième place':rg+'e place',xpPlace(n,rg),'place');
  if(cr) met(cr+' coq'+xpPluriel(cr)+' réussi'+xpPluriel(cr),cr*XP.coqOk,'coq');
  if(cx) met(cx+' coq'+xpPluriel(cx)+' raté'+xpPluriel(cx),cx*XP.coqKo,'rate');
  if(mg) met(mg+' manche'+xpPluriel(mg)+' gagnée'+xpPluriel(mg),mg*XP.manche,'manche');
  if(nb){ var m=f[8]/nb; if(m<10) met('Moins de 10 points par manche',XP.moy10,'moyenne'); else if(m<15) met('Moins de 15 points par manche',XP.moy15,'moyenne'); else if(m>25) met('Plus de 25 points par manche',XP.moy25,'moyenne'); }
  if(x.indexOf('r')>=0) met('Gagné après avoir été dernier',XP.remontada,'exploit');
  if(x.indexOf('f')>=0) met('Gagné sur le fil, à plus de 85 points',XP.fil,'exploit');
  if(cr>=2&&!cx) met('Aucun coq raté',XP.propre,'exploit');
  if(som<XP.mini) met('Minimum garanti',XP.mini-som,'mini');
  return l;
}
function xpSomme(l){ return l.reduce(function(s,x){ return s+x.v; },0); }
function xpBadgeDe(cle){ for(var i=0;i<BADGES.length;i++) if((BADGES[i].cle||BADGES[i].nom)===cle) return BADGES[i]; return null; }
function xpDuBadge(cle){ var b=xpBadgeDe(cle); return b?(XP.badge[b.rang]||0):0; }
/* badge, journée ou tournoi décroché avec cette partie */
function xpExtras(m,pid){
  var l=[];
  Object.keys(m.b).forEach(function(c){ var b=m.b[c][1]===pid&&xpBadgeDe(c); if(b) l.push({t:b.emo+' Badge '+b.nom,v:xpDuBadge(c),k:'badge'}); });
  Object.keys(m.d).forEach(function(c){ if(m.d[c][1]===pid) l.push({t:'Journée gagnée',v:XP.journee,k:'badge'}); });
  Object.keys(m.t).forEach(function(c){ if(m.t[c][1]===pid) l.push({t:'Tournoi gagné',v:XP.tournoi,k:'badge'}); });
  return l;
}
/* la note sur 10, comme après un match */
function xpNote(f){
  var n=f[2], rg=f[3], cr=f[4], cx=f[5], mg=f[6], nb=f[7], b=5.9;
  b+=rg===1?1.4:n<=2?-.6:.9-2.1*(rg-2)/Math.max(1,n-2);
  b+=Math.min(1.2,cr*.3)-Math.min(1.2,cx*.3);
  if(nb){ var m=f[8]/nb; b+=mg/nb*1.2+(m<10?.4:m<15?.15:m>25?-.4:0); }
  b+=String(f[9]||'').length*.25+(cr>=2&&!cx?.25:0);
  return Math.round(Math.max(3,Math.min(10,b))*10)/10;
}
function noteTexte(x){ return x===10?'10':x.toFixed(1).replace('.',','); }

/* ---------- TENIR LE CARNET À JOUR ---------- */
function xpPartiesDe(d){
  var l=[], S=function(x){ return x===undefined||x===null?'':String(x); };
  (d.journees||[]).forEach(function(jr){ (jr.parties||[]).forEach(function(p){ if(p.joueurs&&p.joueurs.length) l.push({pid:S(p.id),m:'c',p:p,lim:d.limite,q:p.fin||jr.date||0,sous:'Championnat, journée '+jr.num+(p.enligne?', en ligne':'')}); }); });
  (d.enligneC||[]).forEach(function(p){ l.push({pid:S(p.id),m:'c',p:p,lim:p.limite||100,q:p.fin||0,sous:'Championnat en ligne'}); });
  if(d.libre){ (d.libre.historique||[]).forEach(function(p){ l.push({pid:S(p.id),m:'l',p:p,lim:p.limite||d.limite,q:p.fin||p.debut||0,sous:'Partie libre'+(p.enligne?' en ligne':'')}); });
    if(d.libre.partie) l.push({pid:S(d.libre.partie.id),m:'l',p:d.libre.partie,lim:d.libre.partie.limite||d.limite,q:d.libre.partie.fin||0,vive:1,sous:'Partie libre'}); }
  if(d.folklore){ (d.folklore.historique||[]).forEach(function(f){ if(f.classement&&f.classement.length) l.push({pid:S(f.pid)||'h'+f.date,m:'f',f:f,q:f.date||0,sous:'Folklore'+(f.enligne?' en ligne':'')}); });
    var F=d.folklore.partie; if(F&&F.joueurs&&F.joueurs.length) l.push({pid:S(F.debut||F.id),m:'f',p:F,lim:d.limite,q:F.fin||0,vive:1,sous:'Folklore'}); }
  (d.tournois||[]).forEach(function(t){ (t.tours||[]).forEach(function(tr){ (tr.tables||[]).forEach(function(tb){
    l.push({pid:S(tb.id),m:'t',p:tb,lim:t.limite,q:tb.fin||t.cree||0,sous:t.nom||'Tournoi',inv:(t.invites||[]).map(function(x){ return x.id; })}); }); }); });
  return l;
}
function xpNomDe(d,id,f){
  for(var i=0;i<d.joueurs.length;i++) if(d.joueurs[i].id===id) return d.joueurs[i];
  var c=null; if(f) (f.classement||[]).forEach(function(x){ if(x.id===id&&x.nom) c={id:id,nom:x.nom}; });
  registre().concat(d.profils||[],d.enligne||[]).forEach(function(x){ if(x.id===id) c={id:id,nom:x.nom,couleur:x.couleur}; });
  return c;
}
var XPCH=false;
function xpFicheDe(L,j){
  var k=xpAlias(L,xpCle(j.nom)), m=L.j[k];
  if(!m){ m=L.j[k]=xpFicheVide(j.nom,j.couleur); XPCH=true; }
  if(j.id&&m.i.indexOf(j.id)<0){ m.i.push(j.id); XPCH=true; }
  return m;
}
function xpMemesFaits(a,b){ for(var i=0;i<10;i++) if(i!==1&&a[i]!==b[i]) return false; return true; }
/* lit toutes les parties du championnat et note ce qui a changé */
function xpScanner(d,o){
  if(!d||!d.joueurs) return false;
  o=o||{}; XPCH=false;
  var L=xpLire(); if(d.xp&&d.xp!==L){ if(xpFondre(L,xpValide(JSON.parse(JSON.stringify(d.xp))))) XPCH=true; if(!dansClaude()) delete d.xp; }
  var now=Date.now(), par={}, ordre=[], nouvelles=[], finies=[], der={pid:'',q:0}, noms={};
  /* chaque joueur a sa fiche ; un prénom corrigé garde son XP */
  d.joueurs.forEach(function(j){ noms[xpCle(j.nom)]=1; });
  d.joueurs.forEach(function(j){ var k=xpCle(j.nom); if(!k) return;
    if(L.a[k]&&L.a[k][0]){ L.a[k]=['',now]; XPCH=true; }
    Object.keys(L.j).forEach(function(v){ if(v!==k&&!noms[v]&&L.j[v].i.indexOf(j.id)>=0){ L.a[v]=[k,now,j.nom]; XPCH=true; } });
    var m=xpFicheDe(L,j); if(m.n!==j.nom||(j.couleur&&m.c!==j.couleur)){ m.n=j.nom; m.c=j.couleur||m.c; XPCH=true; } });
  if(XPCH) xpMenage(L);
  xpPartiesDe(d).forEach(function(g){ if(!g.pid) return; if(!par[g.pid]) ordre.push(g.pid); if(!par[g.pid]||g.vive) par[g.pid]=g; });
  ordre.forEach(function(pid){ var g=par[pid];
    if(g.p&&!g.p.fait){ if(xpRetirer(L,pid,now)) XPCH=true; delete FIN.vus[pid]; return; }
    if(L.raz&&g.q&&g.q<=L.raz) return;
    if(g.q>=der.q) der={pid:pid,q:g.q};
    var ici={}, neuve=false, flou=false;
    (g.f?g.f.classement.map(function(c){ return c.id; }):g.p.joueurs).forEach(function(id){
      if(g.inv&&g.inv.indexOf(id)>=0) return;
      var j=xpNomDe(d,id,g.f); if(!j||!j.nom||j.nom==='?'){ flou=true; return; }
      var m=xpFicheDe(L,j), a=m.p[pid], f; ici[xpAlias(L,xpCle(j.nom))]=1;
      if(a&&g.f) return;
      f=g.f?xpFaitsFiche(g.f,id):xpFaits(g.p,id,g.m,g.lim); if(a&&xpMemesFaits(a,f)) return;
      f[1]=Math.max(a||now-g.q<900000?now:g.q||1,(L.x[pid]||0)+1,L.raz+1); m.p[pid]=f; XPCH=true; if(!a) neuve=true;
    });
    if(!flou) Object.keys(L.j).forEach(function(k){ if(!ici[k]&&L.j[k].p[pid]){ delete L.j[k].p[pid]; XPCH=true; } });
    if(neuve) nouvelles.push(pid);
    if(!FIN.vus[pid]){ FIN.vus[pid]=1; if(o.vif&&g.p&&g.p.fin&&now-g.p.fin<600000) finies.push(pid); }
  });
  if((XPCH||o.tout)&&xpTrophees(d,L,nouvelles.length===1?nouvelles[0]:'',nouvelles.length===1?now:Math.max(1,der.q||now))) XPCH=true;
  if(XPCH){ xpEcrire(); if(!o.muet) bandePlanifier(); }
  if(finies.length===1) finPrevoir(finies[0]);
  return XPCH;
}
/* la partie n'est plus finie (manche annulée) ou n'a jamais existé (supprimée) : elle ne donne plus rien */
function xpRetirer(L,pid,now){
  var ch=false;
  Object.keys(L.j).forEach(function(k){ var m=L.j[k]; if(m.p[pid]){ delete m.p[pid]; ch=true; }
    ['b','d','t'].forEach(function(z){ Object.keys(m[z]).forEach(function(c){ if(m[z][c][1]===pid){ delete m[z][c]; ch=true; } }); }); });
  if(ch) L.x[pid]=now;
  return ch;
}
function xpOublier(pid){ if(xpRetirer(xpLire(),String(pid),Date.now())){ xpEcrire(); bandePlanifier(); } }
/* après une remise à zéro, seules les parties d'après comptent pour les badges */
function xpDepuis(d,raz){
  if(!raz) return d; var c={}, k; for(k in d) c[k]=d[k];
  c.journees=(d.journees||[]).map(function(jr){ var o={}, z; for(z in jr) o[z]=jr[z]; o.parties=(jr.parties||[]).filter(function(p){ return !p.fait||(p.fin||jr.date||0)>raz; }); return o; }).filter(function(jr){ return jr.parties.length; });
  if(d.folklore) c.folklore={partie:d.folklore.partie,regles:d.folklore.regles||[],historique:(d.folklore.historique||[]).filter(function(f){ return (f.date||0)>raz; })};
  if(d.libre) c.libre={partie:d.libre.partie,historique:(d.libre.historique||[]).filter(function(p){ return (p.fin||0)>raz; })};
  c.tournois=(d.tournois||[]).filter(function(t){ return !t.fin||t.fin>raz; });
  return c;
}
function xpTrophees(d,L,pid,quand){
  d=xpDepuis(d,L.raz);
  var ch=false, met=function(id,z,c){ var j=xpNomDe(d,id); if(!j||!j.nom) return; var m=xpFicheDe(L,j); if(!m[z][c]){ m[z][c]=[quand,pid]; ch=true; }
    if(z!=='b') Object.keys(L.j).forEach(function(k){ if(L.j[k]!==m&&L.j[k][z][c]){ delete L.j[k][z][c]; ch=true; } }); };
  d.joueurs.forEach(function(j){ var g=[]; try{ g=badgesSaison(d,j.id).gagnes; }catch(e){} g.forEach(function(b){ met(j.id,'b',b.cle||b.nom); }); });
  (d.journees||[]).forEach(function(jr){
    var jouees=(jr.parties||[]).filter(function(p){ return p.fait; }), w=null;
    if(jouees.length&&jouees.length===jr.parties.length) try{ w=bilanJournee(d,jr)[0]; }catch(e){}
    if(w&&w.pts>0) met(w.id,'d',jr.id);
    else Object.keys(L.j).forEach(function(k){ if(L.j[k].d[jr.id]){ delete L.j[k].d[jr.id]; ch=true; } });
  });
  (d.tournois||[]).forEach(function(t){ if(t.fin&&t.podium&&t.podium[0]&&!(t.invites||[]).some(function(x){ return x.id===t.podium[0]; })) met(t.podium[0],'t',t.id); });
  return ch;
}
/* après chaque sauvegarde ici, et à chaque championnat reçu d'un autre appareil */
function xpApresSauver(){ try{ xpScanner(D,{vif:XPPRET}); }catch(e){ coqTrace('xp '+e.message,0); } }
var XPPRET=false;
function xpDemarrer(){
  try{ tousLesChamps().forEach(function(d){ xpScanner(d,{tout:true,muet:true}); }); }catch(e){}
  XPPRET=true; bandePlanifier(3500);
}

/* un badge décroché l'est pour toujours, même une fois la saison effacée */
var badgesSaison=badgesDe;
badgesDe=function(d,id){
  var r=badgesSaison(d,id), m=d===D?xpFicheId(id):null; if(!m) return r;
  var g=[], q=[]; BADGES.forEach(function(b){ (m.b[b.cle||b.nom]||r.gagnes.indexOf(b)>=0?g:q).push(b); });
  return {gagnes:g,restants:q,fiche:r.fiche};
};

/* ---------- LIRE L'XP ---------- */
function xpFicheId(id){
  var L=xpLire(), j=joueur(D,id), k=j&&j.nom!=='?'?xpAlias(L,xpCle(j.nom)):null;
  if(k&&L.j[k]) return L.j[k];
  var m=null; Object.keys(L.j).forEach(function(x){ if(!m&&L.j[x].i.indexOf(id)>=0) m=L.j[x]; }); return m;
}
function xpTotal(m){
  if(!m) return 0; var c=xpCle(m.n); if(XPT[c]!==undefined) return XPT[c];
  var s=0; Object.keys(m.p).forEach(function(k){ s+=xpSomme(xpLignes(m.p[k])); });
  Object.keys(m.b).forEach(function(k){ s+=xpDuBadge(k); });
  return XPT[c]=s+Object.keys(m.d).length*XP.journee+Object.keys(m.t).length*XP.tournoi;
}
function xpDe(id){ return {xp:xpTotal(xpFicheId(id))}; }
/* l'XP qu'il avait juste avant cette partie */
function xpAvant(m,pid){
  var f=m.p[pid], s=0; if(!f) return xpTotal(m);
  Object.keys(m.p).forEach(function(k){ if(k!==pid&&(m.p[k][1]<f[1]||(m.p[k][1]===f[1]&&k<pid))) s+=xpSomme(xpLignes(m.p[k])); });
  [['b',xpDuBadge],['d',function(){ return XP.journee; }],['t',function(){ return XP.tournoi; }]].forEach(function(z){ Object.keys(m[z[0]]).forEach(function(c){ var e=m[z[0]][c]; if(e[1]!==pid&&e[0]<=f[1]) s+=z[1](c); }); });
  return s;
}
function xpPidDe(p){
  var L=xpLire(), c=[p.id,p.debut].filter(Boolean).map(String), r='';
  c.forEach(function(x){ if(!r&&Object.keys(L.j).some(function(k){ return L.j[k].p[x]; })) r=x; }); return r;
}
/* tout ce qu'il faut pour l'écran de fin, du premier au dernier */
function finDonnees(pid){
  var L=xpLire(), l=[];
  Object.keys(L.j).forEach(function(k){ var m=L.j[k], f=m.p[pid]; if(!f) return;
    var li=xpLignes(f).concat(xpExtras(m,pid)), g=xpSomme(li), av=xpAvant(m,pid);
    l.push({k:k,id:m.i[0],ids:m.i,nom:m.n,c:m.c,f:f,rang:f[3],lignes:li,gain:g,avant:av,apres:av+g,note:xpNote(f)}); });
  l.sort(function(a,b){ return a.rang-b.rang; });
  var best=null; l.forEach(function(x){ if(!best||x.note>best.note) best=x; }); if(best) best.etoile=true;
  return l;
}
function xpPartie(p){
  var pid=xpPidDe(p); if(!pid) return [];
  return finDonnees(pid).map(function(x){ var id=x.ids.filter(function(i){ return p.joueurs.indexOf(i)>=0; })[0]||x.id; return {id:id,rang:x.rang,xp:x.gain,note:x.note}; });
}

/* ---------- CE QU'ON VOIT DANS LES PAGES ---------- */
function xpSigne(v){ return (v>0?'+':v<0?'\u2212':'')+Math.abs(v); }
function xpMille(n){ return String(n).replace(/(\d)(?=(\d{3})+$)/g,'$1\u202F'); }
function rangTexte(r){ return r===1?'1er':r+'e'; }
function blocXpPartie(p){
  var pid='', l=[]; try{ pid=xpPidDe(p); l=pid?finDonnees(pid):[]; }catch(e){ return ''; }
  if(!l.length) return '';
  return bloc('<h2 style="margin-bottom:10px">Notes et XP</h2><div class="xpp">'+l.map(function(x){ var nv=niveauDe(x.apres);
    return '<button class="xpp-l" style="--c:'+x.c+'" data-fin-voir="'+esc(pid)+'|'+esc(x.k)+'"><i>'+rangTexte(x.rang)+'</i>'+av({nom:x.nom,couleur:x.c},32)
      +'<span class="xpp-n"><b>'+esc(x.nom)+(x.etoile?' <em title="Meilleure note">\u2605</em>':'')+'</b><small>Niveau '+nv.n+', '+esc(nv.titre)+'</small></span>'
      +'<span class="xpp-o">'+noteTexte(x.note)+'</span><span class="xpp-x">'+xpSigne(x.gain)+'<small>XP</small></span></button>'; }).join('')
    +'</div><button class="btn" data-fin-voir="'+esc(pid)+'" style="width:100%;margin-top:12px">Revoir l’écran de fin</button>');
}
function niveauChip(id){
  var nv=niveauDe(xpDe(id).xp);
  return '<span class="nv-chip" title="'+esc(nv.titre)+'">'+nv.emoji+' Niveau '+nv.n+'</span>';
}
var XP_MODES={c:'Championnat',l:'Partie libre',f:'Folklore',t:'Tournoi'};
function blocNiveau(id){
  var m=xpFicheId(id), x=xpTotal(m), nv=niveauDe(x), j=joueur(D,id), suivant=null;
  NIVEAUX.forEach(function(t){ if(!suivant&&t[0]>nv.n) suivant=t; });
  var der=m?Object.keys(m.p).sort(function(a,b){ return m.p[b][1]-m.p[a][1]; }).slice(0,8):[];
  return bloc('<div class="nv-tete"><span class="nv-e">'+nv.emoji+'</span><span><b>Niveau '+nv.n+'</b><small>'+esc(nv.titre)+'</small></span><span class="nv-x"><b>'+xpMille(x)+'</b><small>XP au total</small></span></div>'
    +'<div class="nv-barre" style="--c:'+j.couleur+'"><i style="width:'+nv.pct+'%"></i></div>'
    +'<p class="aide" style="margin-top:8px">'+(nv.max?'Niveau maximum. Il n’y a plus personne au-dessus.':'Encore '+xpMille(nv.besoin-nv.reste)+' XP pour le niveau '+(nv.n+1)+'.')
    +(suivant?' Prochain titre\u00A0: '+esc(suivant[1])+', au niveau '+suivant[0]+'.':'')+'</p>'
    +(der.length?'<h3 class="nv-st">Ses dernières parties</h3><div class="nv-der">'+der.map(function(pid){ var f=m.p[pid], g=xpSomme(xpLignes(f).concat(xpExtras(m,pid)));
      return '<button data-fin-voir="'+esc(pid)+'|'+esc(xpCle(m.n))+'"><b>'+rangTexte(f[3])+'</b><span>'+XP_MODES[f[0]]+'<small>'+(f[1]>1e12?dateCourte(f[1]):'')+'</small></span><em>'+noteTexte(xpNote(f))+'</em><u>'+xpSigne(g)+' XP</u></button>'; }).join('')+'</div>':'')
    +'<details class="nv-bar"><summary>Comment on gagne de l’XP</summary>'+xpBaremeHTML()+'</details>');
}
function xpBaremeHTML(){
  var l=[['Victoire à 3 joueurs',100],['Victoire à 4 joueurs',130],['Par joueur au-delà de 4',20],['Deuxième',XP.deuxieme],['Troisième',XP.troisieme],['Les autres places',XP.autre],
    ['Coq réussi',XP.coqOk],['Coq raté',XP.coqKo],['Manche gagnée',XP.manche],['Moins de 10 points par manche',XP.moy10],['Moins de 15 points par manche',XP.moy15],['Plus de 25 points par manche',XP.moy25],
    ['Gagné après avoir été dernier',XP.remontada],['Gagné sur le fil, à plus de 85 points',XP.fil],['Aucun coq raté (2 coqs ou plus)',XP.propre],
    ['Badge bronze',XP.badge.bronze],['Badge argent',XP.badge.argent],['Badge or',XP.badge.or],['Journée gagnée',XP.journee],['Tournoi gagné',XP.tournoi]];
  return '<div class="xp-tab">'+l.map(function(x){ return '<div><span>'+x[0]+'</span><b class="'+(x[1]<0?'moins':'')+'">'+xpSigne(x[1])+'</b></div>'; }).join('')
    +'</div><p class="aide" style="margin-top:8px">Une partie donne toujours au moins '+XP.mini+' XP, donc on ne redescend jamais de niveau.</p>';
}
function xpTitresHTML(){ return '<div class="xp-titres">'+NIVEAUX.map(function(t){ return '<div><i>'+t[2]+'</i><b>'+esc(t[1])+'</b><small>niveau '+t[0]+'</small></div>'; }).join('')+'</div>'; }

/* ============================================================
   L'ÉCRAN DE FIN : la fiche du joueur, sa note, chaque gain un par
   un, la barre qui monte. On touche un autre joueur pour voir la sienne.
   ============================================================ */
var FIN={vus:{},ouvert:false,pid:null,l:[],i:0,t0:0,raf:0,T:null,fini:true,auto:false,min:null,prev:null,sons:{}};
function finPrevoir(pid){
  if(typeof emFinPlusTard==='function'&&emFinPlusTard(pid)) return;   /* en ligne : après la révélation des cartes */
  clearTimeout(FIN.prev); FIN.attend=pid; FIN.depuis=Date.now();
  FIN.prev=setTimeout(function voir(){ if(FIN.attend!==pid) return;
    if(document.querySelector('.fen-tir.sur-table')){ FIN.attend=null; finPrevoir(pid); return; }
    if(finSceneTourne()){ FIN.prev=setTimeout(voir,250); return; }
    FIN.attend=null; finOuvrir(pid,{direct:true}); },rapide()?500:(typeof modeTable!=='undefined'&&modeTable)?3600:1700);
}
/* au mode table, la dernière défaite et la fête du gagnant vont au bout avant la fiche des XP (Wass, 28 décembre). Jamais plus de 40 secondes. */
function finSceneTourne(){
  if(typeof modeTable==='undefined'||!modeTable||typeof T3_TB==='undefined'||Date.now()-FIN.depuis>40000) return false;
  var sc=T3_TB; if(!sc||sc.fini||sc.echec||sc.lent||!sc.data||!sc.data.fait||!document.body.contains(sc.neuf?sc.boite:sc.canvas)) return false;
  if((sc.perdus&&sc.perdus.length)||(sc.perduF&&sc.perduF.length)) return true;
  return !sc.gagnant||sc.temps-(sc.gagneT||0)<(sc.fete||4.2);
}
function finEncre(c){
  var m=/^#?([0-9a-f]{6})$/i.exec(c||''); if(!m) return '#0E1326';
  var v=[0,2,4].map(function(i){ var x=parseInt(m[1].substr(i,2),16)/255; return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4); });
  return .2126*v[0]+.7152*v[1]+.0722*v[2]>.17?'#0E1326':'#FFF7EE';
}
function finOuvrir(pid,o){
  o=o||{}; pid=String(pid);
  var l=finDonnees(pid); if(!l.length) return false;
  var g=null; try{ tousLesChamps().forEach(function(d){ xpPartiesDe(d).forEach(function(x){ if(x.pid===pid&&(!g||x.p)) g=x; }); }); }catch(e){}
  finFermer(true);
  FIN.ouvert=true; FIN.pid=pid; FIN.l=l; FIN.i=0; FIN.sons={}; FIN.g=g; FIN.direct=!!o.direct;
  if(o.qui) l.forEach(function(x,i){ if(x.k===o.qui) FIN.i=i; });
  FIN.auto=!!o.direct&&l.length>1&&window.innerWidth>=900;
  var el=document.createElement('div'); el.id='fin'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-label','Fin de partie');
  var nb=l[0].f[7]; l.forEach(function(x){ nb=Math.max(nb,x.f[7]); });
  var min=g&&g.p?dureeMin(g.p):g&&g.f?g.f.duree:null, sous=[g?g.sous:XP_MODES[l[0].f[0]]];
  if(nb) sous.push(nb+' manche'+xpPluriel(nb)); if(min!==null&&min!==undefined&&min>=1) sous.push(min<60?Math.round(min)+' min':Math.floor(min/60)+' h '+('0'+Math.round(min%60)).slice(-2));
  el.innerHTML='<div class="fn-ciel"><i></i></div><div class="fn-in"><header class="fn-h"><div><b>Fin de partie</b><span>'+esc(sous.join(', '))+'</span></div>'
    +'<button class="fn-x" data-fin-x="1" aria-label="Fermer">\u2715</button></header>'
    +'<div class="fn-scene"></div>'
    +'<div class="fn-tous">'+l.map(function(x,i){ var nv=niveauDe(x.apres);
      return '<button class="fn-j" data-fin-qui="'+i+'" style="--c:'+x.c+'"><i>'+rangTexte(x.rang)+'</i>'+av({nom:x.nom,couleur:x.c},34)+'<span class="fn-jn"><b>'+esc(x.nom)+(x.etoile?' <em title="Meilleure note">\u2605</em>':'')+'</b><small>Niveau '+nv.n+'</small></span><span class="fn-jo">'+noteTexte(x.note)+'</span><span class="fn-jx">'+xpSigne(x.gain)+' XP</span></button>'; }).join('')+'</div>'
    +'<footer class="fn-pied"><button class="btn p xl" data-fin-x="1">Continuer</button></footer></div>';
  document.body.appendChild(el); document.body.classList.add('en-fin');
  if(o.direct&&g&&g.m==='f') finSon('victoire');
  finMontrer(FIN.i,!o.direct&&!!o.qui);
  try{ el.querySelector('.fn-pied .btn').focus({preventScroll:true}); }catch(e){}
  if(o.direct&&!dansClaude()) finVoix(l[0]);
  return true;
}
function finVoix(x){
  if(!voixFinActive()) return; var a=niveauDe(x.avant).n, b=niveauDe(x.apres).n;
  setTimeout(function(){ if(!FIN.ouvert||finMuet()) return; try{ dire(x.nom+' gagne la partie, note '+noteTexte(x.note)+', et prend '+x.gain+' XP.'+(b>a?' Niveau '+b+'.':'')); }catch(e){} },900);
}
function voixFinActive(){ try{ return typeof dire==='function'&&sonOk&&localStorage.getItem('coq:voix-fin')!=='0'; }catch(e){ return false; } }
/* deux appareils reliés jouent l'écran chacun de leur côté : un seul fait du bruit */
function finMuet(){ return (typeof sonAilleurs==='function'&&sonAilleurs())||(typeof SYNC!=='undefined'&&SYNC.code&&!HP.moi&&!syncNoteur()); }
function finSon(n){ if(!finMuet()) try{ jouerSon(n); }catch(e){} }
function finCarte(x){
  var f=x.f, nv=niveauDe(x.apres), nb=f[7], coqs=f[4]+f[5];
  var st=[['Coqs','Coqs réussis',coqs?f[4]+'/'+coqs:'0'],['Manches','Manches gagnées',nb?f[6]+'/'+nb:'–'],['Moyenne','Points par manche',nb?String(Math.round(f[8]/nb*10)/10).replace('.',','):'–'],['Points','Points au total',String(f[8])]];
  return '<div class="fn-carte"><svg class="fn-crete" viewBox="0 0 150 62" aria-hidden="true"><path d="M8 62C2 44 4 26 18 25c8 0 13 6 15 14C31 20 38 4 54 5c13 1 18 13 17 26C74 14 84 3 98 7c12 4 14 17 10 29 7-8 19-10 27-3 9 8 7 21-1 29z"/></svg>'
    +'<div class="fn-face"><div class="fn-haut"><span class="fn-note"><b>'+noteTexte(x.note)+'</b></span><span class="fn-place"><b>'+rangTexte(x.rang)+'</b><small>sur '+f[2]+'</small></span><span class="fn-emo">'+nv.emoji+'</span></div>'
    +'<div class="fn-nom" style="--l:'+Math.max(4,x.nom.length)+'">'+esc(x.nom)+'</div><div class="fn-tit">'+esc(nv.titre)+'</div>'
    +'<div class="fn-st">'+st.map(function(s){ return '<div><b>'+s[2]+'</b><small><i>'+s[0]+'</i><span>'+s[1]+'</span></small></div>'; }).join('')+'</div></div></div>';
}
function finGains(x){
  return '<div class="fn-gains"><ul>'+x.lignes.map(function(l){ return '<li class="'+(l.v<0?'moins ':'')+l.k+'"><span>'+esc(l.t)+'</span><b>'+xpSigne(l.v)+'</b></li>'; }).join('')+'</ul>'
    +'<div class="fn-tot"><span>Total de la partie</span><b><u>'+xpSigne(x.gain)+'</u> XP</b></div>'
    +'<div class="fn-niv"><div class="fn-nh"><b>Niveau <u></u></b><span></span></div><div class="fn-barre"><i></i></div><div class="fn-nb"></div></div></div>';
}
function finMontrer(i,dejaFini){
  var el=document.getElementById('fin'); if(!el) return; clearTimeout(FIN.min); cancelAnimationFrame(FIN.raf);
  var x=FIN.l[FIN.i=i]; el.style.setProperty('--c',x.c); el.style.setProperty('--e',finEncre(x.c));
  el.querySelector('.fn-scene').innerHTML=finCarte(x)+finGains(x);
  el.querySelectorAll('.fn-j').forEach(function(b,k){ b.classList.toggle('on',k===i); });
  el.classList.remove('fini');
  var n=x.lignes.length, pas=Math.max(200,Math.min(420,2600/n)), niv=Math.max(0,niveauDe(x.apres).n-niveauDe(x.avant).n);
  FIN.T={li:750,pas:pas,tot:750+n*pas+100,bar:750+n*pas+500,dur:Math.min(2600,900+niv*350)}; FIN.T.fin=FIN.T.bar+FIN.T.dur;
  FIN.fini=false; FIN.glisse=false; FIN.vu=0; FIN.nv=niveauDe(x.avant).n; FIN.muetLigne=!!dejaFini;
  var sobre=false; try{ sobre=window.matchMedia('(prefers-reduced-motion:reduce)').matches; }catch(e){}
  if(dejaFini||rapide()||sobre){ finPeindre(1e9); return; }
  FIN.t0=performance.now(); finPeindre(0);
  (function b(){ if(!FIN.ouvert||FIN.fini) return; finPeindre(performance.now()-FIN.t0); if(!FIN.fini) FIN.raf=requestAnimationFrame(b); })();
}
/* l'état de l'écran à l'instant t : tout se déduit du temps, on peut donc sauter à la fin */
function finPeindre(t){
  var el=document.getElementById('fin'); if(!el) return; var x=FIN.l[FIN.i], T=FIN.T, S=function(s){ return el.querySelector(s); };
  var q=function(a,d){ return Math.max(0,Math.min(1,(t-a)/d)); }, doux=function(k){ return 1-Math.pow(1-k,3); }, fini=t>=T.fin;
  S('.fn-carte').classList.toggle('on',t>30);
  S('.fn-note b').textContent=noteTexte(Math.round(x.note*doux(q(150,800))*10)/10);
  var vus=0; el.querySelectorAll('.fn-gains li').forEach(function(li,i){ var on=t>=T.li+i*T.pas; if(on) vus++; li.classList.toggle('on',on); });
  if(t>=T.bar-250&&!FIN.glisse){ FIN.glisse=true; if(!FIN.muetLigne) finVoirBarre(el); }
  if(vus>FIN.vu){ if(!fini&&!FIN.muetLigne) finSon(x.lignes[vus-1].v<0?'arbTic':'roueTick'); FIN.vu=vus; }
  var ql=doux(q(T.tot,450)); S('.fn-tot').classList.toggle('on',t>=T.tot); S('.fn-tot u').textContent=xpSigne(Math.round(x.gain*ql));
  var a=niveauPosition(x.avant), b=niveauPosition(x.apres), k=q(T.bar,T.dur); k=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
  var pos=fini?b:a+(b-a)*k, n=Math.min(NIVEAU_MAX,Math.floor(pos+1e-9)), pct=n>=NIVEAU_MAX?1:pos-n, tt=titreNiveau(n);
  if(n>FIN.nv){ FIN.nv=n; var nh=S('.fn-niv'); nh.classList.remove('monte'); void nh.offsetWidth; nh.classList.add('monte'); if(!FIN.muetLigne&&(!fini||!FIN.sons['n'+FIN.i])){ FIN.sons['n'+FIN.i]=1; finSon('badge'); } }
  S('.fn-nh u').textContent=n; S('.fn-nh span').textContent=tt[2]+' '+tt[1];
  S('.fn-barre i').style.transform='scaleX('+pct.toFixed(4)+')';
  var na=niveauDe(x.avant), nb=niveauDe(x.apres), gagnes=nb.n-na.n, neuf=nb.titre!==na.titre;
  S('.fn-nb').innerHTML=fini?(gagnes?'<b>'+(neuf?'Nouveau titre\u00A0: '+esc(nb.titre):gagnes===1?'Un niveau de plus':gagnes+' niveaux de plus')+'</b>':'')
    +'<span>'+(nb.max?'Niveau maximum':'Encore '+xpMille(nb.besoin-nb.reste)+' XP pour le niveau '+(nb.n+1))+'</span>':'<span>&nbsp;</span>';
  if(fini&&!FIN.fini){ FIN.fini=true; el.classList.add('fini');
    if(FIN.auto) FIN.min=setTimeout(function(){ if(!FIN.ouvert||!FIN.auto) return; if(FIN.i<FIN.l.length-1) finMontrer(FIN.i+1); else { FIN.auto=false; finMontrer(0,true); } },FIN.i?2600:4200); }
}
/* sur un petit écran, la page descend juste assez pour montrer la barre */
function finVoirBarre(el){
  var n=el.querySelector('.fn-niv').getBoundingClientRect(), p=el.querySelector('.fn-pied'), haut=getComputedStyle(p).position==='sticky'?p.querySelector('.btn').getBoundingClientRect().top:el.clientHeight, d=n.bottom+14-haut;
  if(d>0&&el.scrollTop<8) try{ el.scrollTo({top:el.scrollTop+d,behavior:'smooth'}); }catch(e){ el.scrollTop+=d; }
}
function finFermer(sansDire){
  if(!FIN.ouvert) return false;
  FIN.ouvert=false; FIN.auto=false; clearTimeout(FIN.min); cancelAnimationFrame(FIN.raf); document.body.classList.remove('en-fin');
  var el=document.getElementById('fin'); if(el) el.remove();
  if(!sansDire&&FIN.direct&&typeof syncDiffuser==='function') syncDiffuser({fin:{pid:FIN.pid,x:1}});
  return true;
}
/* l'autre appareil relié a changé de joueur ou fermé l'écran */
function finRecu(f){
  if(f.x&&FIN.attend===f.pid){ clearTimeout(FIN.prev); FIN.attend=null; return; }
  if(!FIN.ouvert||FIN.pid!==f.pid) return;
  if(f.x) finFermer(true); else if(FIN.l[f.i]){ FIN.auto=false; finMontrer(f.i); }
}
document.addEventListener('click',function(e){
  var t=e.target.closest&&e.target.closest('[data-fin-x],[data-fin-qui],[data-fin-voir],#fin .fn-scene'); if(!t) return;
  if(t.hasAttribute('data-fin-x')){ finFermer(); return; }
  if(t.hasAttribute('data-fin-voir')){ var v=t.getAttribute('data-fin-voir').split('|'); if(!finOuvrir(v[0],{qui:v.slice(1).join('|')||null})) toast('Cette partie n’est plus dans le carnet'); return; }
  if(t.hasAttribute('data-fin-qui')){ FIN.auto=false; var i=Number(t.getAttribute('data-fin-qui')); finMontrer(i); if(FIN.direct&&typeof syncDiffuser==='function') syncDiffuser({fin:{pid:FIN.pid,i:i}});
    var s=document.querySelector('#fin'); if(s&&s.scrollTo) s.scrollTo({top:0,behavior:'smooth'}); return; }
  if(!FIN.fini){ FIN.muetLigne=true; finPeindre(1e9); }
});
document.addEventListener('keydown',function(e){ if(!FIN.ouvert) return; e.stopPropagation();
  if(e.key==='Escape'){ e.preventDefault(); finFermer(); return; }
  var d=e.key==='ArrowRight'||e.key==='ArrowDown'?1:e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:0; if(d){ e.preventDefault(); FIN.auto=false; finMontrer((FIN.i+d+FIN.l.length)%FIN.l.length); } },true);

/* ============================================================
   LA BANDE : un code qui garde les profils en ligne
   Le carnet est rangé sur le serveur sous « XP » + 8 caractères.
   On ne remplace jamais, on additionne : chaque appareil verse ce
   qu'il sait et reprend ce que les autres ont noté.
   ============================================================ */
var BANDE={etat:'',vol:null,min:null,saisie:false,raz:0,vus:0};
function bandeLs(k,v){ try{ if(v===undefined) return localStorage.getItem(k); localStorage.setItem(k,v); }catch(e){} return null; }
function bandeNeuf(){ var a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789', c='', r=new Uint8Array(8);
  try{ window.crypto.getRandomValues(r); }catch(e){ for(var i=0;i<8;i++) r[i]=Math.random()*256; } for(var k=0;k<8;k++) c+=a[r[k]%32]; return c; }
function bandeCode(){ var c=bandeLs('coq:bande'); if(!c||c.length!==8){ c=bandeNeuf(); bandeLs('coq:bande',c); } return c; }
function bandeJoli(c){ return c.slice(0,4)+' '+c.slice(4); }
function bandeLien(){ return location.origin+location.pathname+'?bande='+bandeCode(); }
function bandePossible(){ return !dansClaude()&&typeof sbFetch==='function'&&/^http/.test(location.protocol)||!!window.__BANDE_TEST__; }
function bandeLire(code){ return syncRpc('coq_sync_lire',{p_code:'XP'+code}).then(function(l){ var r=l&&l[0]; if(!r||!r.donnees) return null; return {v:Number(r.version),vers:r.donnees.vers||null,d:r.donnees.vers?null:xpValide(r.donnees)}; }); }
function bandePousser(code,d){ syncInit(); return syncRpc('coq_sync_ecrire',{p_code:'XP'+code,p_donnees:d,p_appareil:SYNC.app||'x'}).then(Number); }
function bandePlanifier(ms){ if(!bandePossible()) return; clearTimeout(BANDE.min); BANDE.min=setTimeout(function(){ bandeSync().catch(function(){}); },ms||2500); }
/* suit les redirections : un code remplacé renvoie vers le nouveau */
function bandeTrouver(code,n){ return bandeLire(code).then(function(r){ return r&&r.vers&&(n||0)<4&&r.vers!==code?bandeTrouver(r.vers,(n||0)+1):{code:code,r:r&&r.d?r:null}; }); }
function bandeSync(){
  if(!bandePossible()) return Promise.resolve(false);
  if(BANDE.vol){ BANDE.encore=true; return BANDE.vol; }
  var moi=bandeCode(); BANDE.etat='envoi';
  BANDE.vol=bandeTrouver(moi).then(function(z){
    if(z.code!==moi) bandeLs('coq:bande',z.code);
    var L=xpLire(), neuf=false;
    if(z.r){ neuf=xpFondre(L,z.r.d); if(neuf){ xpEcrire(); bandeProfils(); } if(xpEmpreinte(L)===xpEmpreinte(z.r.d)) return neuf; }
    if(!Object.keys(L.j).length) return neuf;
    return bandePousser(z.code,L).then(function(v){ if(v!==(z.r?z.r.v:0)+1) BANDE.encore=true; return neuf; });
  }).then(function(neuf){
    BANDE.vol=null; BANDE.etat='ok'; BANDE.quand=Date.now(); bandeLs('coq:bande-t',String(BANDE.quand)); bandeAffiche(neuf);
    if(BANDE.encore){ BANDE.encore=false; bandePlanifier(1200); } return neuf;
  },function(e){ BANDE.vol=null; BANDE.encore=false; BANDE.etat='erreur'; bandeAffiche(false); throw e; });
  return BANDE.vol;
}
function bandeAffiche(neuf){
  var el=document.getElementById('bandeetat'); if(el) el.textContent=bandeEtat();
  if(neuf&&vue==='profils'&&!FIN.ouvert&&!document.getElementById('ov')){ var a=document.activeElement; if(!a||!/INPUT|TEXTAREA/.test(a.tagName)) render(); }
}
/* les joueurs connus de la bande deviennent des profils, à ajouter d'une touche */
function bandeProfils(tous){
  var L=xpLire(), r=registre(), noms=r.map(function(x){ return xpCle(x.nom); }), l=[];
  Object.keys(L.j).forEach(function(k){ var m=L.j[k]; if(noms.indexOf(k)<0&&(tous||Object.keys(m.p).length)) l.push({id:m.i[0]||uid(),nom:m.n,couleur:m.c}); });
  if(l.length) fusionnerProfils(l);
  if(!tous) return 0;
  var n=0; registre().forEach(function(p){ if(L.j[xpCle(p.nom)]&&!D.joueurs.some(function(j){ return j.id===p.id||xpCle(j.nom)===xpCle(p.nom); })){ D.joueurs.push({id:p.id,nom:p.nom,couleur:p.couleur}); n++; } });
  return n;
}
/* deux appareils reliés gardent les mêmes profils : celui qui affiche prend le code de celui qui note, l'ancien code renvoie au nouveau */
function bandeSuivre(c){
  if(!bandePossible()||!c||String(c).length!==8) return; var moi=bandeLs('coq:bande');
  if(!moi){ bandeLs('coq:bande',c); bandePlanifier(800); return; }
  if(c===moi||syncNoteur()) return; bandeQuitterPour(moi,c).catch(function(){});
}
function bandeQuitterPour(vieux,c){
  return bandeTrouver(vieux).then(function(z){ if(z.r&&z.code===vieux) xpFondre(xpLire(),z.r.d); xpEcrire(); bandeLs('coq:bande',c); BANDE.vol=null; return bandeSync(); })
    .then(function(){ var ici=bandeCode(); if(ici!==vieux) return bandePousser(vieux,{v:1,vers:ici}); });
}
function bandeRejoindre(code){
  var lien=/bande=([a-z0-9]{8})/i.exec(String(code||'')); code=(lien?lien[1]:String(code||'')).toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(code.length!==8){ toast('Le code fait 8 caractères'); return Promise.resolve(false); }
  if(!bandePossible()){ toast('Ouvre le site pour retrouver tes profils'); return Promise.resolve(false); }
  return bandeTrouver(code).then(function(z){
    if(!z.r){ toast('Aucun profil avec ce code'); return false; }
    var moi=bandeLs('coq:bande'), suite=function(){ var n=bandeProfils(true), k=Object.keys(xpLire().j).length; BANDE.saisie=false; sauver(); render();
      toast(n?n+' profil'+xpPluriel(n)+' retrouvé'+xpPluriel(n)+', avec leur XP':k+' profils à jour','ok'); return true; };
    xpFondre(xpLire(),z.r.d); xpEcrire();
    if(moi&&moi!==z.code&&Object.keys(xpLire().j).length) return bandeQuitterPour(moi,z.code).then(suite,suite);
    bandeLs('coq:bande',z.code); bandePlanifier(400); return suite();
  }).catch(function(){ toast('Serveur injoignable, réessaie'); return false; });
}
function bandeEtat(){
  var t=BANDE.quand||Number(bandeLs('coq:bande-t'))||0;
  return BANDE.etat==='envoi'?'Copie en cours…':BANDE.etat==='erreur'?'Pas de connexion, la copie partira au prochain passage.':t?'À jour, dernière copie '+depuisQuand(t)+'.':'La première copie part après la première partie.';
}
function bandeSaisieHTML(id){ return '<div class="bkp-saisie"><input id="'+id+'" placeholder="Code à 8 caractères" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="160"><button class="btn p" data-bande-ok="'+id+'">OK</button></div>'; }
function bandeHTML(){
  if(!bandePossible()) return '';
  var n=Object.keys(xpLire().j).length;
  return bloc('<h2 style="margin-bottom:6px">Profils gardés en ligne</h2>'
    +'<p class="aide">'+(n?'Tes '+n+' profils, leur XP et leurs badges':'Les profils, leur XP et leurs badges')+' restent sur le serveur, même si tu effaces les parties ou si tu changes de téléphone. Ce code les ramène partout\u00A0:</p>'
    +'<button class="bd-code" data-bande-copier="1" aria-label="Copier le code">'+bandeJoli(bandeCode())+'</button>'
    +'<div class="duo-outils" style="margin-top:8px"><button class="btn" data-bande-lien="1">Envoyer le lien</button><button class="btn" data-bande-saisir="1">J’ai déjà un code</button></div>'
    +(BANDE.saisie?bandeSaisieHTML('bande-in'):'')
    +'<p class="aide" style="margin-top:8px" id="bandeetat">'+esc(bandeEtat())+'</p>'
    +(n?'<button class="btn lien" data-bande-raz="1" style="margin-top:4px">'+(BANDE.raz&&Date.now()-BANDE.raz<5000?'Touche encore pour remettre toute la bande au niveau 1':'Remettre tous les niveaux à zéro')+'</button>':''));
}
/* rien sur cet appareil : on propose de tout ramener */
function bandeVideHTML(id){
  if(!bandePossible()) return '';
  return '<div class="bd-vide"><b>Tu as déjà des profils\u00A0?</b><p class="aide">Entre le code de la bande, ils reviennent avec leur XP.</p>'+bandeSaisieHTML(id)+'</div>';
}
document.addEventListener('click',function(e){
  var t=e.target.closest&&e.target.closest('[data-bande-copier],[data-bande-lien],[data-bande-saisir],[data-bande-ok],[data-bande-raz]'); if(!t) return;
  if(t.hasAttribute('data-bande-copier')){ try{ navigator.clipboard.writeText(bandeCode()).then(function(){ toast('Code copié','ok'); },function(){}); }catch(x){} return; }
  if(t.hasAttribute('data-bande-lien')){ var txt='Nos profils du Coq, avec les niveaux\u00A0: '+bandeLien();
    if(navigator.share) navigator.share({title:'Le Coq',text:txt}).catch(function(){});
    else try{ navigator.clipboard.writeText(bandeLien()).then(function(){ toast('Lien copié','ok'); },function(){ window.open('https://wa.me/?text='+encodeURIComponent(txt),'_blank'); }); }catch(x){}
    return; }
  if(t.hasAttribute('data-bande-saisir')){ BANDE.saisie=!BANDE.saisie; render(); var i=document.getElementById('bande-in'); if(i) i.focus(); return; }
  if(t.hasAttribute('data-bande-ok')){ bandeRejoindre((document.getElementById(t.getAttribute('data-bande-ok'))||{}).value); return; }
  if(!BANDE.raz||Date.now()-BANDE.raz>5000){ BANDE.raz=Date.now(); render(); return; }
  BANDE.raz=0; xpRemettreAZero(); render(); toast('Tous les niveaux repartent de zéro','ok');
});
document.addEventListener('keydown',function(e){ var i=e.target; if(e.key==='Enter'&&i&&/^bande-in/.test(i.id||'')) bandeRejoindre(i.value); });
/* les vieilles parties et les vieux badges ne comptent plus, partout où la bande est lue */
function xpRemettreAZero(){
  var L=xpLire(); instantane(true);
  L.raz=Date.now(); xpMenage(L); xpEcrire(); bandePlanifier(300);
}
/* lien d'invitation : ?bande=CODE ramène les profils */
setTimeout(function(){
  xpDemarrer();
  var c=null; try{ c=new URLSearchParams(location.search).get('bande'); }catch(e){}
  if(!c||!bandePossible()||String(c).length<8) return;
  var b=document.getElementById('bjouer'); if(document.getElementById('splash')&&b) b.click();
  setTimeout(function(){ bandeRejoindre(c).then(function(ok){ if(!ok) return; try{ history.replaceState(null,'',location.pathname); }catch(e){} if(typeof mn3Fermer==='function') mn3Fermer({sec:true}); vue='profils'; render(); }); },500);
},700);
