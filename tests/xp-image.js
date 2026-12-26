// images de l'écran de fin : la partie donnée en exemple par Wass (victoire, 4 coqs, 2 coqs ratés)
const ouvrir=require('./ouvrir.js'); const M=require('/home/claude/moteur.js');
(async()=>{ const d=M.neuf(); ['Jazil','Momo','Samy','Wass'].forEach((n,i)=>d.joueurs.push({id:'j'+i,nom:n,couleur:M.COULEURS[i]}));
 for(const [nom,w,h] of [['img-tel',390,844],['img-pc',1920,1080]]){
 const {nav,page}=await ouvrir('/home/claude/coq/index.html',{d,w,h}); page.ev=s=>page.evaluate(x=>window.__ev(x),s); await page.click('#bjouer').catch(()=>{}); await page.waitForTimeout(500);
 await page.ev(`(function(){ var L=xpLire(), k=['jazil','momo','samy','wass'], x=[14,22,9,31]; k.forEach(function(n,i){ for(var q=0;q<x[i];q++) L.j[n].p['v'+i+'_'+q]=['l',1000+q,4,1+q%4,2,1,3,8,90,'']; L.j[n].b={premiere:[900,''],folklorique:[900,'']}; });
  var F=folkloreEtat(); F.partie={id:'f1',debut:Date.now()-52*60000,joueurs:['j0','j1','j2','j3'],regles:['main5'],manches:[],elimines:[],scores:{},premier:null,second:null,fait:false};
  [[12,0,22,18,'j1'],[21,14,0,17,'j3'],[4,25,18,0,'j3'],[16,0,12,24,'j1'],[14,9,31,0,'j3'],[20,18,0,19,'j3'],[22,31,24,0,'j3'],[11,12,9,0,'j3']].forEach(function(m){ if(!F.partie.fait) ajouterManche(F.partie,{j0:m[0],j1:m[1],j2:m[2],j3:m[3]},m[4],100); });
  var n=0; while(!F.partie.fait&&n++<9){ var sc={}, a=encoreEnJeu(F.partie,100); a.forEach(function(i){ sc[i]=i==='j3'?3:15; }); ajouterManche(F.partie,sc,null,100); } window.__pid=String(F.partie.debut); sauver(); finFermer(true); clearTimeout(FIN.prev); finOuvrir(__pid,{qui:'wass'}); })()`);
 await page.waitForTimeout(900); await page.screenshot({path:'/home/claude/sh/'+nom+'.png'}); console.log(await page.evaluate(()=>document.querySelector('.fn-gains').innerText.replace(/\n/g,' ')), page.err); await nav.close(); }
})().catch(e=>{ console.log('ECHEC',e.message.slice(0,500)); process.exit(1); });
