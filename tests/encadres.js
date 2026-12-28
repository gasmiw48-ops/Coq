// les 66 textes courts : complets, sans trou, sans secret dévoilé, avec et sans joueur désigné
const O=require('/home/claude/tests/ouvrir.js'); let f=0; const ok=(c,m)=>{ console.log((c?'✓ ':'✗ ')+m); if(!c) f++; };
(async()=>{ const {nav,page}=await O('/home/claude/championnat.html',{w:1440,h:900});
 const r=await page.evaluate(()=>__ev(`(function(){
  var j=['j0','j1','j2','j3'], F=folkloreEtat(), jf=function(id){ return joueur(D,id); }, out=[];
  REGLES.forEach(function(r){ var vals=TIRS[r.cle]&&TIRS[r.cle].carte===true?(TIRS[r.cle].liste||CARTES_MAUDITES):[null], T=TIRS[r.cle]||{};
    var vide={joueurs:j,regles:[r.cle],manches:[],tirs:[],scores:{}}; out.push([r.cle,r.nom,r.cat==='manche'?'manche':'partie','sans',ditDe(r.cle,vide,jf).replace(/<[^>]+>/g,'')]);
    vals.forEach(function(v){ var t={}; if(TIRS[r.cle]) t[r.cle]=v===null?'j1':v; if(T.paire) t[T.paire]='j2'; if(T.victime) t[T.victime]='j3'; if(r.cle==='traitre') t.cible='j3';
      var p={joueurs:j,regles:[r.cle],manches:[{scores:{j0:3,j1:5,j2:9,j3:20}}],tirs:[{},t],scores:{}}; F.partie=p; out.push([r.cle,r.nom,r.cat==='manche'?'manche':'partie',v||'avec',ditDe(r.cle,p,jf).replace(/<[^>]+>/g,'')]); }); });
  F.partie=null; return {out:out,n:REGLES.length,sans:REGLES.filter(function(r){ return DITS[r.cle]===undefined; }).map(function(r){ return r.cle; }),trop:Object.keys(DITS).filter(function(c){ return !regleDe(c); }),desig:REGLES.filter(function(r){ return TIRS[r.cle]&&TIRS[r.cle].carte!==true&&!TIRS[r.cle].cache&&!TIRS[r.cle].secret; }).map(function(r){ return r.cle; }),secrets:REGLES.filter(function(r){ return TIRS[r.cle]&&(TIRS[r.cle].cache||TIRS[r.cle].secret); }).map(function(r){ return r.cle; })}; })()`));
 ok(r.n===100&&!r.sans.length&&!r.trop.length,r.n+' pouvoirs, tous ont leur texte court '+r.sans+r.trop);
 const mauvais=r.out.filter(x=>!x[4]||/undefined|null|NaN|\[object|\?\s|\?$/.test(x[4].replace(/«[^»]*»/g,''))); ok(!mauvais.length,'aucun texte vide ou troué '+JSON.stringify(mauvais.slice(0,3)));
 const lourd=r.out.filter(x=>/Avant chaque manche|la machine désigne|à chaque manche, un joueur|L.app compte/i.test(x[4])); ok(!lourd.length,'plus de « avant chaque manche, la machine désigne… » '+lourd.map(x=>x[0]));
 const avec=r.out.filter(x=>x[3]==='avec'), nom=/Jazil|Momo|Samy|Wassim/; ok(r.desig.every(c=>nom.test(avec.find(x=>x[0]===c)[4])),'le prénom est dans les '+r.desig.length+' pouvoirs qui désignent quelqu’un');
 ok(r.secrets.every(c=>!nom.test(avec.find(x=>x[0]===c)[4])),'les secrets ne nomment personne : '+r.secrets.join(', '));
 const L=r.out.map(x=>x[4].length); console.log('longueur : moyenne',Math.round(L.reduce((a,b)=>a+b)/L.length),'max',Math.max(...L),r.out.find(x=>x[4].length===Math.max(...L))[0]);
 require('fs').writeFileSync('/home/claude/tests/encadres-textes.json',JSON.stringify(r.out,null,1));
 ok(!page.err.length,'aucune erreur '+page.err.slice(0,2)); console.log(f?'ÉCHECS '+f:'TOUT EST BON'); await nav.close(); if(process.argv[2]) r.out.forEach(x=>console.log(x[2].padEnd(7),(x[1]+' ['+x[3]+']').padEnd(36),x[4])); })();
