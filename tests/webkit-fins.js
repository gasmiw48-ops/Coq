// les défaites et les fêtes du gagnant dans le moteur de Safari : node webkit-fins.js mer|stade [port] [écran]
const fs=require('fs'), M=require('/home/claude/moteur.js'), DEC=process.argv[2]||'mer', PORT=+process.argv[3]||4461, ECR=process.argv[4]||':98';
(async()=>{ const w=await require('/home/claude/tests/webkit')({w:393,h:760,port:PORT,ecran:ECR}); let bad=0;
  const d=M.neuf(); ['Jazil','Momo','Samy','Hamza'].forEach((x,i)=>d.joueurs.push({id:'j'+i,nom:x,couleur:M.COULEURS[i]}));
  await w.va('http://127.0.0.1:8123/manifest.webmanifest').catch(()=>{});
  const L=DEC==='mer'?['foudre','canon','pieuvre','tourbillon','enrage','coffre','dauphins']:['tacle','civiere','var','projo','enrage','coupe','tifo'];
  for(const k of L){ const fete=/coffre|dauphins|coupe|tifo/.test(k); await w.va('http://127.0.0.1:8123/');
    await w.js("localStorage.clear(); localStorage.setItem('coq:championnat:v2',arguments[0]); localStorage.setItem('coq:remise-20261225','t'); localStorage.setItem('coq:menu3d','0'); localStorage.setItem('coq:theme','aube'); localStorage.setItem('coq:theme-v2','1'); localStorage.setItem('coq:decor',arguments[1]); return 1",JSON.stringify(d),DEC); await w.va('http://127.0.0.1:8123/?'+k);
    await w.js("window.__n3Verif=true; window.__er=[]; addEventListener('error',function(e){ __er.push(String(e.message)); }); ['error','warn','info'].forEach(function(k){ var o=console[k]; console[k]=function(){ __er.push(k+' '+[].map.call(arguments,String).join(' ').slice(0,400)); o.apply(console,arguments); }; }); return 1");
    if(!await w.attend("return !!(window.__N3__&&window.__N3__.n3.tableOk)",60000)){ console.log('✗ pas de table 3D'); bad++; continue; }
    await w.js("var b=document.querySelector('#bjouer'); if(b) b.click(); return 1"); await w.dors(500); await w.js("__TB3__.essai(); return 1"); await w.dors(500); await w.js("__TB3__.pas(1,30); return 1");
    const pret=await w.attend("return !!(window.__TB3__.scene()&&__TB3__.scene().finsOk)",40000);
    await w.js("var T=__TB3__, n=T.partie().joueurs, f=arguments[1], v=[42,18,88,56]; if(f) T.scene().feteVeut=arguments[0]; else T.scene().perduVeut=arguments[0]; T.manche(Object.fromEntries(n.map(function(j,i){ return [j,v[i]]; })),n[1]); T.pas(9,30); return 1",k,fete);
    await w.js("var T=__TB3__, n=T.partie().joueurs, f=arguments[0]; if(!f){ T.manche(Object.fromEntries(n.map(function(j,i){ return [j,i===2?85:[9,0,4,12][i]]; })),n[1]); var g=0; while(g++<300&&!T.scene().perdus.length) T.pas(1/30,30); } else { T.manche(Object.fromEntries(n.map(function(j,i){ return [j,[3,0,2,4][i]]; })),n[1],n[1]); var h=0; while(h++<500&&!T.scene().feteN) T.pas(1/30,30); } return 1",fete);
    for(const t of [1.6,1.4,1.4]) await w.js("var T=__TB3__; for(var i=0;i<Math.round(arguments[0]*30);i++) T.pas(1/30,30); T.rendre(); return 1",t);
    const r=await w.js("var s=__TB3__.scene(); return {k:s.feteN?s.feteN.k:(s.perdus[0]||{}).k,gl:s.toile&&s.toile.r?s.toile.r.getContext().getError():0,er:__er.filter(function(x){ return !/Scripts \"build|Failed to load|supabase|fonts/i.test(x); }).slice(0,4)}");
    const ok=pret&&r.k===k&&!r.er.some(x=>/error|shader|undefined|not a/i.test(x)); if(!ok) bad++; console.log(ok?'✓':'✗',DEC,k,JSON.stringify(r).slice(0,500)); await w.photo('/tmp/wk-'+DEC+'-'+k+'.png'); }
  console.log(bad?bad+' ÉCHEC(S)':'TOUT EST BON'); await w.fin(); process.exit(bad?1:0); })().catch(e=>{ console.log('ECHEC',e.message.slice(0,700)); process.exit(1); });
