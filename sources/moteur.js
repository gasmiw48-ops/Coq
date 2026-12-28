/* ============================================================
   MOTEUR — calculs purs, sans aucun accès au navigateur.
   Tout le reste de l'application s'appuie dessus.
   ============================================================ */

var COULEURS=['#3BF3FF','#FF3BD1','#2DF5C3','#FFD23F','#9B5CFF',
              '#5BE37A','#FF8A3B','#4D7CFF','#FF5BB0','#8AF0FF'];

function uid(){ return Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-3); }

function neuf(){
  return {v:2,nom:'Championnat du Coq',limite:100,journeesPrevues:10,bonus:10,
          bareme:{victoire:3,finale:1},
          joueurs:[],journees:[],enCours:null,playoffs:null,cree:Date.now()};
}

/* ---------- accès ---------- */
function joueur(d,id){
  var l=d.joueurs, e=d.enligne||[], i; for(i=0;i<l.length;i++) if(l[i].id===id) return l[i];
  for(i=0;i<e.length;i++) if(e[i].id===id) return e[i];   /* rencontré en ligne : pas dans mes joueurs, mais on garde son nom */
  return {id:id,nom:'?',couleur:'#6B7AA8'};
}
function partiesJouees(d){
  var out=[];
  d.journees.forEach(function(jr){
    jr.parties.forEach(function(p){ if(p.fait) out.push(p); });
  });
  return out;
}
function journeeDe(d,idPartie){
  for(var i=0;i<d.journees.length;i++)
    for(var k=0;k<d.journees[i].parties.length;k++)
      if(d.journees[i].parties[k].id===idPartie) return d.journees[i];
  return null;
}
function prochainNumero(d){
  var n=0; d.journees.forEach(function(jr){ if(jr.num>n) n=jr.num; });
  return n+1;
}
function journeeNeuve(d){
  return {id:uid(),num:prochainNumero(d),date:Date.now(),note:'',tires:[],parties:[
    {id:uid(),num:1,joueurs:[],manches:[],elimines:[],scores:{},
     premier:null,second:null,fait:false,live:false},
    {id:uid(),num:2,joueurs:[],manches:[],elimines:[],scores:{},
     premier:null,second:null,fait:false,live:false}
  ]};
}
/* premier emplacement libre, en créant une journée si besoin */
function prochainCreneau(d){
  for(var i=0;i<d.journees.length;i++){
    var jr=d.journees[i];
    for(var k=0;k<jr.parties.length;k++)
      if(!jr.parties[k].fait) return {journee:jr,partie:jr.parties[k],neuve:false};
  }
  var nv=journeeNeuve(d);
  return {journee:nv,partie:nv.parties[0],neuve:true};
}

/* ============================================================
   PARTIE EN COURS
   ============================================================ */
function cumuls(partie){
  var t={};
  partie.joueurs.forEach(function(id){
    t[id]=(partie.bonus&&partie.bonus[id]!==undefined)?Number(partie.bonus[id]):0;
  });
  partie.manches.forEach(function(m){
    partie.joueurs.forEach(function(id){
      var v=m.scores[id];
      if(v!==undefined&&v!==null&&v!=='') t[id]+=Number(v);
    });
  });
  return t;
}
function encoreEnJeu(partie,limite){
  var t=cumuls(partie);
  return partie.joueurs.filter(function(id){ return t[id]<limite; });
}
/* Applique une manche : cumule, élimine, et conclut si un seul survivant.
   Les scores sont ceux pris par chaque joueur sur cette manche. */
function ajouterManche(partie,scores,coq,limite){
  var actifsAvant=encoreEnJeu(partie,limite);
  if(!partie.debut) partie.debut=Date.now();
  var m={scores:{},coq:coq||null,t:Date.now()};
  actifsAvant.forEach(function(id){
    var v=scores[id];
    m.scores[id]=(v===undefined||v===null||v==='')?0:Number(v);
  });
  partie.manches.push(m);

  var t=cumuls(partie);
  /* éliminations de cette manche, du plus mauvais au moins mauvais :
     ainsi le dernier éliminé est le mieux classé des sortants */
  var sortants=actifsAvant.filter(function(id){ return t[id]>=limite; });
  sortants.sort(function(a,b){ return t[b]-t[a]; });
  sortants.forEach(function(id){
    if(partie.elimines.indexOf(id)<0) partie.elimines.push(id);
  });

  var restants=actifsAvant.filter(function(id){ return t[id]<limite; });
  if(restants.length===1){
    conclure(partie,restants[0],limite);
  } else if(restants.length===0){
    /* tout le monde franchit la limite sur la même manche :
       le meilleur total l'emporte quand même */
    var meilleur=sortants.slice().sort(function(a,b){ return t[a]-t[b]; })[0];
    partie.elimines=partie.elimines.filter(function(id){ return id!==meilleur; });
    conclure(partie,meilleur,limite);
  }
  return m;
}
function conclure(partie,gagnant,limite){
  var t=cumuls(partie);
  if(!partie.fin) partie.fin=Date.now();
  partie.premier=gagnant;
  partie.second=partie.elimines.length?partie.elimines[partie.elimines.length-1]:null;
  partie.scores={};
  partie.joueurs.forEach(function(id){ partie.scores[id]=t[id]; });
  partie.fait=true;
  partie.live=true;
}
/* retirer un joueur en pleine partie : ses points disparaissent de toutes les
   manches, puis on rejoue la partie pour retrouver éliminations et vainqueur */
function retirerJoueurPartie(partie,id,limite){
  var lim=limite||partie.limite||100;
  if(partie.joueurs.indexOf(id)<0||partie.joueurs.length<=2) return false;
  partie.joueurs=partie.joueurs.filter(function(x){ return x!==id; });
  partie.manches.forEach(function(m){ delete m.scores[id]; if(m.coq===id) m.coq=null; });
  if(partie.bonus) delete partie.bonus[id];
  partie.manches.push({scores:{},coq:null,t:0});
  annulerDerniereManche(partie,lim);
  partie.retires=(partie.retires||[]).concat([id]);
  return true;
}
function annulerDerniereManche(partie,limite){
  if(!partie.manches.length) return false;
  var lim=limite||partie.limite||100;
  partie.manches.pop();
  /* on rejoue la partie depuis le debut pour retrouver l'ordre d'elimination exact,
     en repartant des avances de depart (bonus de journee) */
  partie.elimines=[];
  var hors=[], cum={};
  partie.joueurs.forEach(function(id){
    cum[id]=(partie.bonus&&partie.bonus[id]!==undefined)?Number(partie.bonus[id]):0;
  });
  partie.manches.forEach(function(m){
    partie.joueurs.forEach(function(id){
      if(hors.indexOf(id)<0&&m.scores[id]!==undefined) cum[id]+=Number(m.scores[id]);
    });
    var sortants=partie.joueurs.filter(function(id){
      return hors.indexOf(id)<0&&cum[id]>=lim; });
    sortants.sort(function(a,b){ return cum[b]-cum[a]; });
    sortants.forEach(function(id){ hors.push(id); partie.elimines.push(id); });
  });
  partie.premier=null; partie.second=null; partie.fait=false; partie.scores={}; partie.fin=null;
  /* si l'annulation laisse malgre tout un seul survivant, la partie reste conclue */
  var restants=partie.joueurs.filter(function(id){ return hors.indexOf(id)<0; });
  if(restants.length===1&&partie.manches.length) conclure(partie,restants[0],lim);
  return true;
}

/* Le vainqueur de la premiere partie d'une journee, s'il rejoue la seconde.
   Il ouvre la partie 2 sans tirage, et recoit l'avance au score. */
function vainqueurPartie1(d,jr,partie,joueurs){
  if(!partie||partie.num!==2) return null;
  var p1=null;
  jr.parties.forEach(function(x){ if(x.num===1) p1=x; });
  if(!p1||!p1.fait||!p1.premier) return null;
  if(joueurs.indexOf(p1.premier)<0) return null;
  return p1.premier;
}
/* Bonus de journee : une seule avance par journee, jamais sur la partie 1. */
function bonusPourPartie(d,jr,partie,joueurs){
  if(!d.bonus) return null;
  var v=vainqueurPartie1(d,jr,partie,joueurs);
  if(!v) return null;
  var b={};
  b[v]=-Math.abs(d.bonus);
  return b;
}

/* ============================================================
   CLASSEMENT ET STATISTIQUES
   ============================================================ */
function pointsPartie(d,p,id){
  if(!p.fait||p.joueurs.indexOf(id)<0) return 0;
  if(p.premier===id) return d.bareme.victoire;
  if(p.second===id) return d.bareme.finale;
  return 0;
}
/* rang final de chaque joueur dans une partie (1 = vainqueur) */
function rangsPartie(p){
  var r={}, n=p.joueurs.length;
  if(p.elimines&&p.elimines.length){
    r[p.premier]=1;
    p.elimines.forEach(function(id,i){ r[id]=n-i; });
  } else {
    var tri=p.joueurs.slice().sort(function(a,b){
      return Number(p.scores[a]||0)-Number(p.scores[b]||0); });
    tri.forEach(function(id,i){ r[id]=i+1; });
    if(p.premier) r[p.premier]=1;
    if(p.second) r[p.second]=2;
  }
  return r;
}
function statsCoq(d){
  var par={};
  d.joueurs.forEach(function(j){ par[j.id]={tentes:0,reussis:0,rates:0}; });
  partiesJouees(d).forEach(function(p){
    (p.manches||[]).forEach(function(m){
      if(!m.coq||!par[m.coq]) return;
      par[m.coq].tentes++;
      if(Number(m.scores[m.coq]||0)===0) par[m.coq].reussis++;
      else par[m.coq].rates++;
    });
  });
  return par;
}
function classement(d){
  var par={}, coqs=statsCoq(d);
  d.joueurs.forEach(function(j){
    par[j.id]={id:j.id,nom:j.nom,couleur:j.couleur,pts:0,j:0,v:0,f:0,def:0,
      pris:0,meilleur:null,pire:null,forme:[],serie:0,meilleureSerie:0,
      coqs:coqs[j.id]?coqs[j.id].tentes:0,
      coqsReussis:coqs[j.id]?coqs[j.id].reussis:0,
      coqsRates:coqs[j.id]?coqs[j.id].rates:0,
      manches:0,journeesGagnees:0};
  });
  partiesJouees(d).forEach(function(p){
    p.joueurs.forEach(function(id){
      var s=par[id]; if(!s) return;
      s.j++;
      s.pts+=pointsPartie(d,p,id);
      var sc=Number(p.scores[id]||0);
      s.pris+=sc;
      s.manches+=(p.manches||[]).filter(function(m){ return m.scores[id]!==undefined; }).length;
      if(s.meilleur===null||sc<s.meilleur) s.meilleur=sc;
      if(s.pire===null||sc>s.pire) s.pire=sc;
      var r=p.premier===id?'V':(p.second===id?'F':'D');
      if(r==='V'){ s.v++; s.serie++; if(s.serie>s.meilleureSerie) s.meilleureSerie=s.serie; }
      else { if(r==='F') s.f++; else s.def++; s.serie=0; }
      s.forme.push(r);
    });
  });
  d.journees.forEach(function(jr){
    var b=bilanJournee(d,jr);
    if(b.length&&b[0].pts>0&&par[b[0].id]) par[b[0].id].journeesGagnees++;
  });
  var l=[];
  for(var k in par){
    var s=par[k];
    s.moy=s.j?s.pris/s.j:0;
    s.ecart=(s.meilleur!==null&&s.pire!==null)?s.pire-s.meilleur:null;
    s.tauxCoq=s.coqs?s.coqsReussis/s.coqs:null;
    s.forme=s.forme.slice(-5);
    l.push(s);
  }
  l.sort(function(a,b){
    if(b.pts!==a.pts) return b.pts-a.pts;
    if(a.j&&b.j&&a.moy!==b.moy) return a.moy-b.moy;
    if(b.v!==a.v) return b.v-a.v;
    return a.nom.localeCompare(b.nom);
  });
  l.forEach(function(s,i){ s.rang=i+1; });
  return l;
}
function bilanJournee(d,jr){
  var par={};
  jr.parties.forEach(function(p){
    if(!p.fait) return;
    p.joueurs.forEach(function(id){
      if(!par[id]) par[id]={id:id,pts:0,pris:0,j:0,v:0};
      par[id].pts+=pointsPartie(d,p,id);
      par[id].pris+=Number(p.scores[id]||0);
      par[id].j++;
      if(p.premier===id) par[id].v++;
    });
  });
  var l=[]; for(var k in par) l.push(par[k]);
  l.sort(function(a,b){ return b.pts-a.pts || a.pris-b.pris; });
  return l;
}
/* confrontations directes : qui finit devant qui */
function duels(d){
  var m={};
  d.joueurs.forEach(function(a){
    m[a.id]={};
    d.joueurs.forEach(function(b){ if(a.id!==b.id) m[a.id][b.id]={v:0,d:0,j:0}; });
  });
  partiesJouees(d).forEach(function(p){
    var r=rangsPartie(p);
    p.joueurs.forEach(function(a){
      p.joueurs.forEach(function(b){
        if(a===b||!m[a]||!m[a][b]) return;
        if(r[a]===undefined||r[b]===undefined) return;
        m[a][b].j++;
        if(r[a]<r[b]) m[a][b].v++; else if(r[a]>r[b]) m[a][b].d++;
      });
    });
  });
  return m;
}
function records(d){
  var ps=partiesJouees(d), r={meilleur:null,pire:null,serie:null,total:0,parties:ps.length,
    manches:0,coqs:0,pireManche:null,meilleureManche:null};
  ps.forEach(function(p){
    r.manches+=(p.manches||[]).length;
    p.joueurs.forEach(function(id){
      var sc=Number(p.scores[id]||0);
      r.total+=sc;
      if(!r.meilleur||sc<r.meilleur.score) r.meilleur={id:id,score:sc};
      if(!r.pire||sc>r.pire.score) r.pire={id:id,score:sc};
    });
    (p.manches||[]).forEach(function(m){
      if(m.coq) r.coqs++;
      for(var id in m.scores){
        var v=Number(m.scores[id]);
        if(!r.pireManche||v>r.pireManche.score) r.pireManche={id:id,score:v};
      }
    });
  });
  classement(d).forEach(function(s){
    if(s.meilleureSerie>0&&(!r.serie||s.meilleureSerie>r.serie.n))
      r.serie={id:s.id,n:s.meilleureSerie};
  });
  return r;
}
/* titres honorifiques, décernés seulement si assez de matière */
function titres(d){
  var l=classement(d).filter(function(s){ return s.j>0; });
  var out=[];
  function meilleur(liste,cmp){ var c=liste.slice().sort(cmp)[0]; return c; }
  var assez=l.filter(function(s){ return s.j>=3; });
  if(assez.length){
    var mur=meilleur(assez,function(a,b){ return a.moy-b.moy; });
    out.push({cle:'mur',emoji:'\u{1F9F1}',nom:'Le Mur',qui:mur.id,
      detail:Math.round(mur.moy)+' points encaissés par partie',
      quoi:'La meilleure moyenne du championnat'});
    var reg=meilleur(assez,function(a,b){ return (a.ecart||999)-(b.ecart||999); });
    out.push({cle:'regulier',emoji:'\u{1F3AF}',nom:'Le Métronome',qui:reg.id,
      detail:reg.ecart+' points entre sa meilleure et sa pire partie',
      quoi:'Le plus constant, partie après partie'});
  }
  var coqueurs=l.filter(function(s){ return s.coqs>=5; });
  if(coqueurs.length){
    var renard=meilleur(coqueurs,function(a,b){ return b.tauxCoq-a.tauxCoq; });
    out.push({cle:'renard',emoji:'\u{1F98A}',nom:'Le Renard',qui:renard.id,
      detail:Math.round(renard.tauxCoq*100)+'% de coqs réussis sur '+renard.coqs,
      quoi:'Celui qui sait quand lancer le dernier tour'});
  }
  var rates=l.filter(function(s){ return s.coqsRates>0; });
  if(rates.length){
    var kam=meilleur(rates,function(a,b){ return b.coqsRates-a.coqsRates; });
    out.push({cle:'kamikaze',emoji:'\u{1F4A5}',nom:'Le Kamikaze',qui:kam.id,
      detail:kam.coqsRates+' coq'+(kam.coqsRates>1?'s':'')+' raté'+(kam.coqsRates>1?'s':''),
      quoi:'Il coque d’abord, il compte ensuite'});
  }
  var dor=l.filter(function(s){ return s.journeesGagnees>0; });
  if(dor.length){
    var g=meilleur(dor,function(a,b){ return b.journeesGagnees-a.journeesGagnees; });
    out.push({cle:'dor',emoji:'\u{1F451}',nom:'Coq d’or',qui:g.id,
      detail:g.journeesGagnees+' journée'+(g.journeesGagnees>1?'s':'')+' remportée'
        +(g.journeesGagnees>1?'s':''),
      quoi:'Le plus souvent premier d’une journée'});
  }
  var prudents=l.filter(function(s){ return s.j>=3&&s.manches>0; });
  if(prudents.length){
    var p=meilleur(prudents,function(a,b){
      return (a.coqs/a.manches)-(b.coqs/b.manches); });
    if(p.manches) out.push({cle:'tortue',emoji:'\u{1F422}',nom:'La Tortue',qui:p.id,
      detail:p.coqs+' coq'+(p.coqs>1?'s':'')+' en '+p.manches+' manches',
      quoi:'Celui qui laisse les autres se jeter dans le vide'});
  }
  return out;
}
/* projection de fin de saison au rythme actuel */
function projection(d){
  var l=classement(d);
  var jouees=d.journees.filter(function(jr){
    return jr.parties.some(function(p){ return p.fait; }); }).length;
  var reste=Math.max(0,(d.journeesPrevues||0)-jouees);
  return {jouees:jouees,reste:reste,
    lignes:l.map(function(s){
      var parJournee=jouees?s.pts/jouees:0;
      return {id:s.id,nom:s.nom,couleur:s.couleur,pts:s.pts,
        rythme:parJournee,fin:Math.round(s.pts+parJournee*reste)};
    }).sort(function(a,b){ return b.fin-a.fin; })};
}
/* phase finale : les quatre premiers, 1v4 et 2v3 */
function grilleFinale(d){
  var l=classement(d).filter(function(s){ return s.j>0; }).slice(0,4);
  if(l.length<4) return null;
  return {demies:[{a:l[0],b:l[3]},{a:l[1],b:l[2]}]};
}

/* Duree d'une partie, en minutes. Null tant qu'elle n'est pas finie. */
function dureeMin(p){
  if(!p||!p.debut||!p.fin) return null;
  var m=(p.fin-p.debut)/60000;
  /* une partie expediee dure zero minute : c'est une duree, pas une absence */
  return m>=0?m:null;
}
function dureeTexte(min){
  if(min===null||min===undefined) return '\u2014';
  if(min<1) return 'moins d\u2019une minute';
  var h=Math.floor(min/60), r=Math.round(min%60);
  if(h) return h+' h'+(r?' '+r:'');
  return Math.round(min)+' min';
}

/* ============================================================
   STATISTIQUES FINES
   ============================================================ */

/* Toutes les manches d'un joueur, parties du championnat confondues. */
function manchesDe(d,id){
  var out=[];
  partiesJouees(d).forEach(function(p){
    (p.manches||[]).forEach(function(m,k){
      if(m.scores[id]===undefined) return;
      out.push({pts:Number(m.scores[id]),coq:m.coq===id,num:k+1,partie:p});
    });
  });
  return out;
}

/* Écart type des scores de fin de partie : plus il est bas, plus le joueur
   est régulier. */
function ecartType(valeurs){
  if(valeurs.length<2) return null;
  var moy=valeurs.reduce(function(a,b){ return a+b; },0)/valeurs.length;
  var v=valeurs.reduce(function(a,b){ return a+(b-moy)*(b-moy); },0)/valeurs.length;
  return Math.sqrt(v);
}

/* Fiche complète d'un joueur. */
function ficheJoueur(d,id){
  var base=null;
  classement(d).forEach(function(s){ if(s.id===id) base=s; });
  if(!base) return null;
  var f={};
  for(var k in base) f[k]=base[k];

  var ms=manchesDe(d,id);
  f.manches=ms.length;
  f.ptsParManche=ms.length?ms.reduce(function(a,m){ return a+m.pts; },0)/ms.length:0;
  f.parfaites=ms.filter(function(m){ return m.pts===0; }).length;
  f.tauxParfaites=ms.length?f.parfaites/ms.length:0;
  f.pireManche=ms.length?Math.max.apply(null,ms.map(function(m){ return m.pts; })):null;

  /* rang moyen, et combien de fois dernier */
  var rangs=[], dernier=0, scores=[];
  partiesJouees(d).forEach(function(p){
    if(p.joueurs.indexOf(id)<0) return;
    var r=rangsPartie(p);
    if(r[id]!==undefined){
      rangs.push(r[id]);
      if(r[id]===p.joueurs.length) dernier++;
    }
    scores.push(Number(p.scores[id]||0));
  });
  f.rangMoyen=rangs.length?rangs.reduce(function(a,b){ return a+b; },0)/rangs.length:null;
  f.dernier=dernier;
  f.regularite=ecartType(scores);
  f.tauxVictoire=f.j?f.v/f.j:0;
  f.tauxPodium=f.j?(f.v+f.f)/f.j:0;

  /* combien de manches avant de coquer, en moyenne */
  var coqs=ms.filter(function(m){ return m.coq; });
  f.manchePremierCoq=coqs.length
    ? coqs.reduce(function(a,m){ return a+m.num; },0)/coqs.length : null;

  /* le joueur qu'il bat le plus, et celui qui le bat le plus */
  var du=duels(d)[id]||{};
  var bourreau=null, victime=null;
  Object.keys(du).forEach(function(k){
    var x=du[k];
    if(x.j<2) return;
    if(!victime||x.v-x.d>victime.ecart) victime={id:k,ecart:x.v-x.d,v:x.v,d:x.d,j:x.j};
    if(!bourreau||x.d-x.v>bourreau.ecart) bourreau={id:k,ecart:x.d-x.v,v:x.v,d:x.d,j:x.j};
  });
  f.victime=(victime&&victime.ecart>0)?victime:null;
  f.bourreau=(bourreau&&bourreau.ecart>0)?bourreau:null;

  /* meilleure et pire journée, en points marqués */
  var mj=null, pj=null;
  d.journees.forEach(function(jr){
    var b=bilanJournee(d,jr), mien=null;
    b.forEach(function(x){ if(x.id===id) mien=x; });
    if(!mien) return;
    if(!mj||mien.pts>mj.pts) mj={num:jr.num,pts:mien.pts,pris:mien.pris};
    if(!pj||mien.pts<pj.pts) pj={num:jr.num,pts:mien.pts,pris:mien.pris};
  });
  f.meilleureJournee=mj; f.pireJournee=pj;
  var mins=partiesJouees(d).filter(function(p){ return p.joueurs.indexOf(id)>=0; })
    .map(dureeMin).filter(function(x){ return x!==null; });
  f.minutes=mins.reduce(function(a,b){ return a+b; },0);
  f.dureeMoyenne=mins.length?f.minutes/mins.length:null;
  f.serieEnCours=base.serie;
  return f;
}

/* Points cumulés de chacun, journée après journée : de quoi tracer la course
   au titre. */
function evolution(d){
  var ordre=d.journees.slice().sort(function(a,b){ return a.num-b.num; })
    .filter(function(jr){ return jr.parties.some(function(p){ return p.fait; }); });
  var cumul={}, lignes={};
  d.joueurs.forEach(function(j){ cumul[j.id]=0; lignes[j.id]=[0]; });
  ordre.forEach(function(jr){
    var b=bilanJournee(d,jr);
    var gagne={};
    b.forEach(function(x){ gagne[x.id]=x.pts; });
    d.joueurs.forEach(function(j){
      cumul[j.id]+=(gagne[j.id]||0);
      lignes[j.id].push(cumul[j.id]);
    });
  });
  return {journees:ordre.map(function(jr){ return jr.num; }),lignes:lignes,
          max:Math.max(1,Math.max.apply(null,d.joueurs.map(function(j){
            return cumul[j.id]; })))};
}

/* ============================================================
   LES BADGES
   Chaque badge se gagne une fois et ne se reprend jamais.
   ============================================================ */
var BADGES=[
  {cle:'premiere',emo:'\u{1F31F}',nom:'Baptême',rang:'bronze',
   quoi:'Remporter sa première partie',
   test:function(f){ return f.v>=1; }},
  {cle:'cinq',emo:'\u{1F3C5}',nom:'Habitué',rang:'argent',
   quoi:'Remporter cinq parties',
   test:function(f){ return f.v>=5; }},
  {cle:'dix',emo:'\u{1F396}\uFE0F',nom:'Vétéran',rang:'or',
   quoi:'Remporter dix parties',
   test:function(f){ return f.v>=10; }},
  {cle:'serie3',emo:'\u{1F525}',nom:'En feu',rang:'argent',
   quoi:'Trois victoires d\u2019affilée',
   test:function(f){ return f.meilleureSerie>=3; }},
  {cle:'serie5',emo:'\u{1F30B}',nom:'Intouchable',rang:'or',
   quoi:'Cinq victoires d\u2019affilée',
   test:function(f){ return f.meilleureSerie>=5; }},
  {cle:'sous20',emo:'\u{1FAB6}',nom:'Plume',rang:'argent',
   quoi:'Finir une partie sous 20 points',
   test:function(f){ return f.meilleur!==null&&f.meilleur<20; }},
  {cle:'sous10',emo:'\u{1F47B}',nom:'Fantôme',rang:'or',
   quoi:'Finir une partie sous 10 points',
   test:function(f){ return f.meilleur!==null&&f.meilleur<10; }},
  {cle:'parfaites10',emo:'\u2728',nom:'Immaculé',rang:'bronze',
   quoi:'Dix manches bouclées à zéro',
   test:function(f){ return f.parfaites>=10; }},
  {cle:'coq10',emo:'\u{1F413}',nom:'Chant du coq',rang:'argent',
   quoi:'Dix coqs réussis',
   test:function(f){ return f.coqsReussis>=10; }},
  {cle:'coqpur',emo:'\u{1F98A}',nom:'Flair',rang:'or',
   quoi:'Au moins huit coqs, réussis à 80 %',
   test:function(f){ return f.coqs>=8&&f.tauxCoq>=0.8; }},
  {cle:'journee3',emo:'\u{1F451}',nom:'Souverain',rang:'or',
   quoi:'Remporter trois journées',
   test:function(f){ return f.journeesGagnees>=3; }},
  {cle:'jamaisdernier',emo:'\u{1F6E1}\uFE0F',nom:'Jamais au fond',rang:'argent',
   quoi:'Cinq parties sans finir dernier',
   test:function(f){ return f.j>=5&&f.dernier===0; }},
  {cle:'regulier',emo:'\u{1F4CF}',nom:'Métronome',rang:'argent',
   quoi:'Cinq parties avec moins de 15 points d\u2019écart',
   test:function(f){ return f.j>=5&&f.regularite!==null&&f.regularite<15; }},
  {cle:'marathon',emo:'\u{1F40C}',nom:'Marathonien',rang:'bronze',
   quoi:'Jouer une partie de dix manches ou plus',
   test:function(f,d){ return partiesJouees(d).some(function(p){
     return p.joueurs.indexOf(f.id)>=0&&(p.manches||[]).length>=10; }); }},
  {cle:'eclair',emo:'\u26A1',nom:'Éclair',rang:'bronze',
   quoi:'Gagner une partie en trois manches ou moins',
   test:function(f,d){ return partiesJouees(d).some(function(p){
     return p.premier===f.id&&(p.manches||[]).length<=3&&(p.manches||[]).length>0; }); }},
  {cle:'remontada',emo:'\u{1F680}',nom:'Remontada',rang:'or',
   quoi:'Gagner une partie en partant avec le malus de bonus',
   test:function(f,d){ return partiesJouees(d).some(function(p){
     return p.premier===f.id&&p.bonus&&p.bonus[f.id]!==undefined; }); }},
  {cle:'folklorique',emo:'\u{1F3AA}',nom:'Enfant du folklore',rang:'bronze',
   quoi:'Remporter une partie folklorique',
   test:function(f,d){ return !!(d.folklore&&d.folklore.historique&&
     d.folklore.historique.some(function(h){ return h.gagnant===f.nom; })); }}
];

/* Badges d'un joueur : ceux qu'il a, ceux qu'il peut encore viser. */
function badgesDe(d,id){
  var f=ficheJoueur(d,id);
  if(!f) return {gagnes:[],restants:BADGES.slice()};
  var g=[], r=[];
  BADGES.forEach(function(b){
    var ok=false;
    try{ ok=!!b.test(f,d); }catch(e){ ok=false; }
    (ok?g:r).push(b);
  });
  return {gagnes:g,restants:r,fiche:f};
}
/* Combien de badges chacun a décrochés. */
function palmares(d){
  return d.joueurs.map(function(j){
    var b=badgesDe(d,j.id);
    return {id:j.id,nom:j.nom,couleur:j.couleur,n:b.gagnes.length,
      or:b.gagnes.filter(function(x){ return x.rang==='or'; }).length};
  }).sort(function(a,b){ return b.n-a.n||b.or-a.or; });
}

/* Chiffres d'ensemble du championnat. */
function globales(d){
  var ps=partiesJouees(d);
  var manches=0, coqs=0, coqsReussis=0, points=0, cartes=0, parfaites=0;
  var pireM=null, meilleureP=null, pireP=null, plusLongue=null, plusCourte=null;
  ps.forEach(function(p){
    var n=(p.manches||[]).length;
    manches+=n;
    if(!plusLongue||n>plusLongue.n) plusLongue={n:n,p:p};
    if(n&&(!plusCourte||n<plusCourte.n)) plusCourte={n:n,p:p};
    (p.manches||[]).forEach(function(m){
      if(m.coq){ coqs++; if(Number(m.scores[m.coq]||0)===0) coqsReussis++; }
      for(var id in m.scores){
        var v=Number(m.scores[id]);
        points+=v; cartes++;
        if(v===0) parfaites++;
        if(!pireM||v>pireM.v) pireM={v:v,id:id};
      }
    });
    p.joueurs.forEach(function(id){
      var sc=Number(p.scores[id]||0);
      if(!meilleureP||sc<meilleureP.v) meilleureP={v:sc,id:id};
      if(!pireP||sc>pireP.v) pireP={v:sc,id:id};
    });
  });
  var journeesJouees=d.journees.filter(function(jr){
    return jr.parties.some(function(p){ return p.fait; }); }).length;
  /* durees : seules les parties chronometrees comptent */
  var durees=ps.map(dureeMin).filter(function(x){ return x!==null; });
  var totalMin=durees.reduce(function(a,b){ return a+b; },0);
  var pluslongue=durees.length?Math.max.apply(null,durees):null;
  return {parties:ps.length,manches:manches,journees:journeesJouees,
    manchesParPartie:ps.length?manches/ps.length:0,
    coqs:coqs,coqsReussis:coqsReussis,
    tauxCoq:coqs?coqsReussis/coqs:null,
    coqParManche:manches?coqs/manches:0,
    points:points,ptsParManche:cartes?points/cartes:0,
    parfaites:parfaites,tauxParfaites:cartes?parfaites/cartes:0,
    pireManche:pireM,meilleurePartie:meilleureP,pirePartie:pireP,
    plusLongue:plusLongue,plusCourte:plusCourte,
    chronometrees:durees.length,minutes:totalMin,
    dureeMoyenne:durees.length?totalMin/durees.length:null,
    plusLongueDuree:pluslongue,
    folklore:(d.folklore&&d.folklore.historique)?d.folklore.historique.length:0};
}


/* ============================================================
   STATS AVANCÉES
   ============================================================ */

/* Le poids des rôles : celui qui commence ou distribue
   gagne-t-il plus souvent que le hasard ne le voudrait ? (« celui qui note » n'est plus tiré depuis le 28 décembre) */
var ROLES_CLES=['commence','distribue'];
function poidsRoles(d){
  var out={};
  ROLES_CLES.forEach(function(r){ out[r]={parties:0,victoires:0,attendu:0}; });
  partiesJouees(d).forEach(function(p){
    if(!p.roles) return;
    ROLES_CLES.forEach(function(r){
      var id=p.roles[r];
      if(!id||p.joueurs.indexOf(id)<0) return;
      out[r].parties++;
      out[r].attendu+=1/p.joueurs.length;
      if(p.premier===id) out[r].victoires++;
    });
  });
  ROLES_CLES.forEach(function(r){
    var o=out[r];
    o.taux=o.parties?o.victoires/o.parties:null;
    o.tauxAttendu=o.parties?o.attendu/o.parties:null;
  });
  return out;
}
/* le bilan d'un joueur selon le rôle qu'il tenait */
function rolesJoueur(d,id){
  var out={};
  ROLES_CLES.forEach(function(r){ out[r]={parties:0,victoires:0}; });
  partiesJouees(d).forEach(function(p){
    if(!p.roles) return;
    ROLES_CLES.forEach(function(r){
      if(p.roles[r]!==id) return;
      out[r].parties++;
      if(p.premier===id) out[r].victoires++;
    });
  });
  return out;
}

/* Némésis : l'adversaire qui finit le plus souvent devant lui.
   Victime : celui qu'il devance le plus souvent. Il faut au moins
   deux parties en commun pour parler de rivalité. */
function rivaux(d,id){
  var m=duels(d)[id];
  if(!m) return {nemesis:null,victime:null};
  var nem=null, vic=null;
  Object.keys(m).forEach(function(b){
    var x=m[b];
    if(x.j<2) return;
    var cand={id:b,v:x.v,d:x.d,j:x.j};
    if(x.d>0&&(!nem||x.d>nem.d||(x.d===nem.d&&x.d/x.j>nem.d/nem.j))) nem=cand;
    if(x.v>0&&(!vic||x.v>vic.v||(x.v===vic.v&&x.v/x.j>vic.v/vic.j))) vic=cand;
  });
  return {nemesis:nem,victime:vic};
}

/* À quelle manche chaque joueur a franchi la limite (1 = première manche).
   Le vainqueur n'apparaît pas : il n'a pas été éliminé. */
function eliminations(p,limite){
  var lim=limite||p.limite||100;
  var cum={}, out={};
  p.joueurs.forEach(function(id){
    cum[id]=(p.bonus&&p.bonus[id]!==undefined)?Number(p.bonus[id]):0;
  });
  (p.manches||[]).forEach(function(m,k){
    p.joueurs.forEach(function(id){
      if(out[id]) return;
      var v=m.scores[id];
      if(v!==undefined&&v!==null&&v!=='') cum[id]+=Number(v);
      if(cum[id]>=lim&&id!==p.premier) out[id]=k+1;
    });
  });
  return out;
}
/* La manche fatale d'un joueur : en moyenne, quand tombe-t-il ? */
function mancheFatale(d,id){
  var l=[];
  partiesJouees(d).forEach(function(p){
    var e=eliminations(p,p.limite||d.limite);
    if(e[id]) l.push(e[id]);
  });
  if(!l.length) return null;
  var s=l.reduce(function(a,b){ return a+b; },0);
  return {moyenne:s/l.length,n:l.length,min:Math.min.apply(null,l),max:Math.max.apply(null,l)};
}
/* Pour tout le championnat : combien de joueurs tombent à chaque manche. */
function repartitionFatale(d){
  var c={}, n=0, longueurs=[];
  partiesJouees(d).forEach(function(p){
    var e=eliminations(p,p.limite||d.limite);
    Object.keys(e).forEach(function(id){ c[e[id]]=(c[e[id]]||0)+1; n++; });
    if(p.manches&&p.manches.length) longueurs.push(p.manches.length);
  });
  var pic=null;
  Object.keys(c).forEach(function(k){ if(pic===null||c[k]>c[pic]) pic=k; });
  return {parManche:c,eliminations:n,pic:pic===null?null:Number(pic),
    longueurMoyenne:longueurs.length
      ?longueurs.reduce(function(a,b){ return a+b; },0)/longueurs.length:null};
}

/* ---------- chances de victoire en direct ----------
   On rejoue la fin de la partie des centaines de fois, chaque joueur
   tirant ses manches dans son propre historique de scores. */
var SCORES_DEFAUT=[0,2,4,5,7,8,10,12,14,17,20,25,30];
function echantillons(d,id,partie){
  var l=[];
  partiesJouees(d).forEach(function(p){
    (p.manches||[]).forEach(function(m){
      if(m.scores[id]!==undefined) l.push(Number(m.scores[id])||0);
    });
  });
  if(partie&&!partie.fait) (partie.manches||[]).forEach(function(m){
    if(m.scores[id]!==undefined) l.push(Number(m.scores[id])||0);
  });
  return l;
}
function chancesVictoire(d,partie,limite,n,alea){
  var lim=limite||partie.limite||d.limite||100;
  var rnd=alea||Math.random;
  var res={};
  partie.joueurs.forEach(function(id){ res[id]=0; });
  if(partie.fait){ if(partie.premier) res[partie.premier]=100; return res; }
  var actifs=encoreEnJeu(partie,lim);
  if(actifs.length===1){ res[actifs[0]]=100; return res; }
  if(!actifs.length) return res;

  /* le réservoir commun complète les joueurs qui ont peu d'historique */
  var commun=[];
  partiesJouees(d).forEach(function(p){
    (p.manches||[]).forEach(function(m){
      Object.keys(m.scores).forEach(function(k){ commun.push(Number(m.scores[k])||0); });
    });
  });
  if(commun.length<20) commun=commun.concat(SCORES_DEFAUT);
  var pools={};
  actifs.forEach(function(id){
    var e=echantillons(d,id,partie);
    pools[id]=e.length>=12?e:e.concat(commun);
  });

  var depart=cumuls(partie), tours=n||1200, gagnes={};
  actifs.forEach(function(id){ gagnes[id]=0; });
  for(var s=0;s<tours;s++){
    var cum={}, vivants=actifs.slice(), garde=0;
    vivants.forEach(function(id){ cum[id]=depart[id]; });
    while(vivants.length>1&&garde<80){
      garde++;
      vivants.forEach(function(id){
        var p=pools[id]; cum[id]+=p[Math.floor(rnd()*p.length)];
      });
      var restent=vivants.filter(function(id){ return cum[id]<lim; });
      if(!restent.length){
        /* tous dehors en même temps : le plus petit total l'emporte */
        vivants.sort(function(a,b){ return cum[a]-cum[b]; });
        vivants=[vivants[0]]; break;
      }
      vivants=restent;
    }
    if(vivants.length>1) vivants.sort(function(a,b){ return cum[a]-cum[b]; });
    gagnes[vivants[0]]++;
  }
  actifs.forEach(function(id){ res[id]=Math.round(gagnes[id]/tours*1000)/10; });
  return res;
}


/* ---------- le bilan de saison ----------
   Tout ce qu'il faut pour raconter la saison, calculé d'un coup. */
function plusGrosseRemontee(d){
  var best=null;
  partiesJouees(d).forEach(function(p){
    if(!p.premier||!(p.manches||[]).length) return;
    var cum={};
    p.joueurs.forEach(function(id){ cum[id]=(p.bonus&&p.bonus[id]!==undefined)?Number(p.bonus[id]):0; });
    var retard=0;
    p.manches.forEach(function(m){
      p.joueurs.forEach(function(id){
        var v=m.scores[id]; if(v!==undefined&&v!==null&&v!=='') cum[id]+=Number(v); });
      var autres=p.joueurs.filter(function(id){ return id!==p.premier&&m.scores[id]!==undefined; });
      if(!autres.length) return;
      var mini=Math.min.apply(null,autres.map(function(id){ return cum[id]; }));
      retard=Math.max(retard,cum[p.premier]-mini);
    });
    if(retard>0&&(!best||retard>best.retard)) best={id:p.premier,retard:retard,partie:p};
  });
  return best;
}
function bilanSaison(d){
  var cl=classement(d).filter(function(s){ return s.j>0; });
  var g=globales(d), rec=records(d);
  var coqueur=cl.filter(function(s){ return s.coqs>=2; })
    .sort(function(a,b){ return (b.tauxCoq-a.tauxCoq)||(b.coqsReussis-a.coqsReussis); })[0]||null;
  var mur=cl.filter(function(s){ return s.j>=2; }).sort(function(a,b){ return a.moy-b.moy; })[0]||null;
  /* la rivalité : la paire la plus disputée et la plus serrée */
  var du=duels(d), riv=null;
  Object.keys(du).forEach(function(a){
    Object.keys(du[a]).forEach(function(b){
      if(a>b) return;
      var x=du[a][b];
      /* au moins trois face-à-face, et pas une domination */
      if(x.j<3||Math.abs(x.v-x.d)>Math.ceil(x.j*0.4)) return;
      var score=x.j-Math.abs(x.v-x.d)*2;
      if(!riv||score>riv.score) riv={a:a,b:b,va:x.v,vb:x.d,j:x.j,score:score};
    });
  });
  var pr=poidsRoles(d), role=null;
  ROLES_CLES.forEach(function(r){
    var o=pr[r];
    if(o.parties<3) return;
    var ecart=o.taux-o.tauxAttendu;
    if(!role||ecart>role.ecart) role={cle:r,taux:o.taux,attendu:o.tauxAttendu,ecart:ecart,parties:o.parties};
  });
  return {nom:d.nom,parties:g.parties,manches:g.manches,journees:g.journees,coqs:g.coqs,
    minutes:g.minutes||0,podium:cl.slice(0,3),champion:cl[0]||null,coqueur:coqueur,
    claque:rec.pireManche,remontee:plusGrosseRemontee(d),mur:mur,rivalite:riv,role:role};
}


/* ============================================================
   TOURNOI
   Des tables tirées au sort ; à chaque table, le vainqueur (et
   éventuellement le finaliste) se qualifie. On recommence avec les
   qualifiés jusqu'à ce qu'ils tiennent à une seule table : la finale.
   ============================================================ */
var TABLE_MAX=5;
function melanger(l,alea){
  var a=l.slice(), r=alea||Math.random;
  for(var i=a.length-1;i>0;i--){ var k=Math.floor(r()*(i+1)); var x=a[i]; a[i]=a[k]; a[k]=x; }
  return a;
}
/* combien de tables, et de quelle taille, pour n joueurs */
function taillesTables(n,taille){
  if(n<=TABLE_MAX) return [n];
  var k=Math.ceil(n/Math.min(taille,TABLE_MAX)), out=[];
  for(var i=0;i<k;i++) out.push(Math.floor(n/k)+(i<n%k?1:0));
  return out;
}
function qualifiesParTable(taille,q){ return Math.max(1,Math.min(q,taille-1)); }
/* le déroulé prévu, tour par tour */
function planTournoi(n,taille,q){
  var tours=[], garde=0;
  while(n>TABLE_MAX&&garde<10){
    var t=taillesTables(n,taille);
    tours.push({joueurs:n,tables:t});
    n=t.reduce(function(a,s){ return a+qualifiesParTable(s,q); },0);
    garde++;
  }
  tours.push({joueurs:n,tables:[n],finale:true});
  return tours;
}
function tableNeuve(ids,k){
  return {id:uid(),lettre:String.fromCharCode(65+k),joueurs:ids,manches:[],elimines:[],
    scores:{},premier:null,second:null,fait:false,debut:null,fin:null};
}
function repartirTables(ids,taille,alea){
  var m=melanger(ids,alea), tailles=taillesTables(ids.length,taille), out=[], i=0;
  tailles.forEach(function(s,k){ out.push(tableNeuve(m.slice(i,i+s),k)); i+=s; });
  return out;
}
function qualifiesDe(table,q){
  if(!table.fait) return [];
  var n=qualifiesParTable(table.joueurs.length,q);
  var r=rangsPartie(table);
  return table.joueurs.slice().sort(function(a,b){ return r[a]-r[b]; }).slice(0,n);
}
function tourFini(tour){ return tour.tables.every(function(t){ return t.fait; }); }
function tourActuel(t){ return t.tours[t.tours.length-1]||null; }
function nouveauTournoi(opts){
  var t={id:uid(),nom:opts.nom||'Tournoi',cree:Date.now(),fin:null,
    taille:opts.taille||4,qualifies:opts.qualifies||1,limite:opts.limite||100,
    joueurs:opts.joueurs.slice(),invites:(opts.invites||[]).slice(),tours:[],podium:null};
  t.tours.push({num:1,tables:repartirTables(t.joueurs,t.taille,opts.alea),finale:t.joueurs.length<=TABLE_MAX});
  return t;
}
/* passe au tour suivant, ou couronne le champion si la finale est jouée */
function avancerTournoi(t,alea){
  var tour=tourActuel(t);
  if(!tour||!tourFini(tour)||t.fin) return false;
  if(tour.finale){
    var f=tour.tables[0], r=rangsPartie(f);
    t.podium=f.joueurs.slice().sort(function(a,b){ return r[a]-r[b]; });
    t.fin=Date.now();
    return true;
  }
  var q=[];
  tour.tables.forEach(function(tb){ q=q.concat(qualifiesDe(tb,t.qualifies)); });
  t.tours.push({num:tour.num+1,tables:repartirTables(q,t.taille,alea),finale:q.length<=TABLE_MAX});
  return true;
}
/* qui a gagné le plus de tournois dans ce championnat */
function palmaresTournois(d){
  var c={};
  (d.tournois||[]).forEach(function(t){ if(t.fin&&t.podium&&t.podium[0]) c[t.podium[0]]=(c[t.podium[0]]||0)+1; });
  return Object.keys(c).map(function(id){ return {id:id,n:c[id]}; })
    .sort(function(a,b){ return b.n-a.n; });
}


/* ============================================================
   LA DICTÉE DES SCORES
   « Wass 12, Ryme 0, coq Tom » → des scores et un coqueur.
   Les noms sont reconnus même mal transcrits (Rime pour Ryme),
   les nombres en chiffres comme en toutes lettres.
   ============================================================ */
var NOMBRES={zero:0,un:1,une:1,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,
  dix:10,onze:11,douze:12,treize:13,quatorze:14,quinze:15,seize:16,vingt:20,trente:30,
  quarante:40,cinquante:50,soixante:60,cent:100,rien:0,nada:0,zero:0};
var MOTS_COQ=['coq','coque','coquer','coques','cock','coc','coke','coquet','coqs'];
var MOTS_VIDES=['a','pris','prend','prends','fait','fais','points','point','pts','pt','pour','et','avec',
  'de','le','la','les','il','elle','qui','ca','sur','manche','score','donc','puis','alors','au','aux'];
/* Les surnoms de la bande. Chaque groupe réunit les façons de dire le même
   joueur, y compris celles que la dictée écrit de travers. */
var SURNOMS_CONNUS=[
  ['wass','wassim','was','wasim','wassime','wace','ouass','ouassim'],
  ['mohamed','momo','jorge','mohammed','mohamad','mohammad','georges','george','jorje','jorj','momo'],
  ['jazil','le j','jazile','jazille','le ji','le jay','lejay'],
  ['samy','sami','la gige','la gigue','la jige','la jigue','la gig','lagige'],
  ['hamza','le ham','le hamm','le hame','l ham','leham','hamsa']
];
function surnomsConnus(nom){
  var n=sansAccent(nom).replace(/[^a-z ]/g,' ').replace(/\s+/g,' ').trim();
  for(var i=0;i<SURNOMS_CONNUS.length;i++)
    if(SURNOMS_CONNUS[i].indexOf(n)>=0)
      return SURNOMS_CONNUS[i].filter(function(x){ return x!==n; });
  return [];
}
function sansAccent(s){
  return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
}
/* une forme « à l'oreille » : Ryme et Rime, Wass et Was se ressemblent */
function phonetique(s){
  return sansAccent(s).replace(/[^a-z]/g,'').replace(/ph/g,'f').replace(/qu/g,'k').replace(/c([^eiy]|$)/g,'k$1')
    .replace(/y/g,'i').replace(/h/g,'').replace(/(.)\1+/g,'$1').replace(/e$/,'');
}
function ecart(a,b){
  var m=[],i,j;
  for(i=0;i<=a.length;i++){ m[i]=[i]; }
  for(j=1;j<=b.length;j++) m[0][j]=j;
  for(i=1;i<=a.length;i++) for(j=1;j<=b.length;j++)
    m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
  return m[a.length][b.length];
}
function trouverJoueur(mot,joueurs){
  var m=sansAccent(mot).replace(/[^a-z0-9]/g,''), p=phonetique(mot);
  if(m.length<2) return null;
  var exact=null, proche=null, best=9;
  joueurs.forEach(function(j){
    var n=sansAccent(j.nom).replace(/[^a-z0-9]/g,''), pn=phonetique(j.nom);
    var premier=sansAccent(j.nom).split(/[^a-z0-9]+/)[0];
    if(m===n||m===premier) exact=j.id;
    else if(m.length>=3&&(n.indexOf(m)===0||premier.indexOf(m)===0)&&!exact){ if(best>0){ best=0; proche=j.id; } }
    else if(p&&pn&&p===pn) { if(best>0){ best=0; proche=j.id; } }
    else if(m.length>=3&&p.length>=2){
      var e=ecart(p,pn);
      if(e<=1&&e<best&&Math.max(p.length,pn.length)>=3){ best=e; proche=j.id; }
    }
  });
  return exact||proche;
}
/* lit un nombre à partir de la position i ; rend {v, fin} ou null */
function lireNombre(t,i){
  if(/^\d+$/.test(t[i])) return {v:Number(t[i]),fin:i+1};
  if(NOMBRES[t[i]]===undefined) return null;
  var total=0, k=i, vu=false;
  while(k<t.length){
    var w=t[k];
    if(w==='et'&&vu&&(t[k+1]==='un'||t[k+1]==='une'||t[k+1]==='onze')){ k++; continue; }
    if(NOMBRES[w]===undefined||w==='rien'||w==='nada'){ if(!vu&&(w==='rien'||w==='nada')){ return {v:0,fin:k+1}; } break; }
    var v=NOMBRES[w];
    if(w==='cent') total=(total||1)*100;
    else if(w==='vingt'&&total%100===4&&vu) total=total-4+80;
    else total+=v;
    vu=true; k++;
  }
  return vu?{v:total,fin:k}:null;
}
function lireDictee(texte,joueurs){
  var clair=' '+sansAccent(texte).replace(/[^a-z0-9]+/g,' ')+' ';
  /* chaque surnom (« la gige », « le j », « momo ») devient un repère en lettres
     seules (« zzjab »), que la suite ne peut ni couper ni confondre */
  var marque=function(k){ return 'zzj'+String.fromCharCode(97+Math.floor(k/26))+String.fromCharCode(97+k%26); };
  var alias=[];
  joueurs.forEach(function(j,k){
    var l=[j.nom].concat(j.surnoms||[]).concat(surnomsConnus(j.nom));
    l.forEach(function(a){
      var x=sansAccent(a).replace(/[^a-z0-9]+/g,' ').trim();
      if(x.length>=2||x.indexOf(' ')>0) alias.push({x:x,k:k});
    });
  });
  alias.sort(function(a,b){ return b.x.length-a.x.length; });
  alias.forEach(function(a){
    clair=clair.split(' '+a.x+' ').join(' '+marque(a.k)+' ');
  });
  var t=clair.replace(/(\d)([a-z])/g,'$1 $2').replace(/([a-z])(\d)/g,'$1 $2')
    .split(/[^a-z0-9]+/).filter(Boolean);
  var repere=function(w){ var m=/^zzj([a-z])([a-z])$/.exec(w);
    if(!m) return null; var k=(m[1].charCodeAt(0)-97)*26+(m[2].charCodeAt(0)-97);
    return joueurs[k]?joueurs[k].id:null; };
  var trouver=function(w){ return repere(w)||trouverJoueur(w,joueurs); };
  var scores={}, coq=null, courant=null, attente=null, coqAttente=false, dernierNom=-9, compris=0;
  for(var i=0;i<t.length;){
    var w=t[i];
    if(MOTS_COQ.indexOf(w)>=0){
      /* « coq Tom » : le prénom qui suit l'emporte sur celui d'avant */
      var suiv=t[i+1], suiv2=t[i+2];
      if((suiv&&trouver(suiv))||(suiv&&MOTS_VIDES.indexOf(suiv)>=0&&suiv2&&trouver(suiv2))){
        coqAttente=true; i++; continue; }
      if(courant&&i-dernierNom<=3) coq=courant;
      else if(dernierNom>=0&&i-dernierNom<=2) coq=t._dernier;
      else coqAttente=true;
      i++; continue;
    }
    var n=lireNombre(t,i);
    if(n&&!(w==='un'&&t[i+1]&&trouver(t[i+1])&&!courant)){
      if(courant){ scores[courant]=n.v; compris++; courant=null; }
      else attente=n.v;
      i=n.fin; continue;
    }
    if(MOTS_VIDES.indexOf(w)>=0){ i++; continue; }
    var id=trouver(w);
    if(id){
      if(coqAttente){ coq=id; coqAttente=false; }
      if(attente!==null&&scores[id]===undefined){ scores[id]=attente; compris++; attente=null; courant=null; }
      else courant=id;
      t._dernier=id; dernierNom=i;
    }
    i++;
  }
  return {scores:scores,coq:coq,compris:compris};
}

if(typeof module!=='undefined'&&module.exports) module.exports={
  neuf:neuf,uid:uid,joueur:joueur,partiesJouees:partiesJouees,journeeNeuve:journeeNeuve,
  prochainNumero:prochainNumero,prochainCreneau:prochainCreneau,cumuls:cumuls,
  encoreEnJeu:encoreEnJeu,ajouterManche:ajouterManche,annulerDerniereManche:annulerDerniereManche,
  conclure:conclure,pointsPartie:pointsPartie,rangsPartie:rangsPartie,statsCoq:statsCoq,
  classement:classement,bilanJournee:bilanJournee,duels:duels,records:records,titres:titres,
  projection:projection,grilleFinale:grilleFinale,journeeDe:journeeDe,
  bonusPourPartie:bonusPourPartie,vainqueurPartie1:vainqueurPartie1,
  manchesDe:manchesDe,ecartType:ecartType,ficheJoueur:ficheJoueur,
  evolution:evolution,globales:globales,dureeMin:dureeMin,dureeTexte:dureeTexte,
  BADGES:BADGES,badgesDe:badgesDe,palmares:palmares,COULEURS:COULEURS,
  poidsRoles:poidsRoles,rolesJoueur:rolesJoueur,rivaux:rivaux,eliminations:eliminations,
  mancheFatale:mancheFatale,repartitionFatale:repartitionFatale,
  chancesVictoire:chancesVictoire,bilanSaison:bilanSaison,plusGrosseRemontee:plusGrosseRemontee,
  TABLE_MAX:TABLE_MAX,taillesTables:taillesTables,qualifiesParTable:qualifiesParTable,
  planTournoi:planTournoi,repartirTables:repartirTables,qualifiesDe:qualifiesDe,tourFini:tourFini,
  tourActuel:tourActuel,nouveauTournoi:nouveauTournoi,avancerTournoi:avancerTournoi,
  palmaresTournois:palmaresTournois,lireDictee:lireDictee,trouverJoueur:trouverJoueur,
  surnomsConnus:surnomsConnus};
