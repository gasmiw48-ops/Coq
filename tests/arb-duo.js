// l'arbitre entre le téléphone et le PC : même chrono, un seul son, et le mode Direct
const fs=require('fs'); let src=fs.readFileSync('/home/claude/tests/tb3-duo.js','utf8');
src=src.slice(0,src.indexOf("const pas=(X,x)=>"));
src=src.replace("window.__dits=[];","window.__dits=[]; window.__osc=0; (function(){ var A=window.AudioContext||window.webkitAudioContext; if(A){ var o=A.prototype.createOscillator; A.prototype.createOscillator=function(){ window.__osc++; return o.apply(this,arguments); }; } })();");
src+=`
const n=(X,s)=>X.evaluate(s=>{ const b=document.querySelector(s+' [data-arb-n]'); return b?Number(b.textContent):null; },s), osc=X=>X.evaluate(()=>{ const v=window.__osc; window.__osc=0; return v; });
await T.evaluate(()=>localStorage.setItem('coq:chrono-s','8'));
await T.click('.onglet[data-vue="libre"]'); await T.waitForTimeout(400); await T.click('text=Commencer sans tirage'); await T.waitForTimeout(2600);
await P.click('.onglet[data-vue="libre"]'); await P.waitForTimeout(500); await P.click('[data-table]'); await P.waitForTimeout(900);
ok(await P.$('#arb-tb:not(.mini)'),'PC : arbitre à gauche du mode table');
await T.click('[data-arb-ouvrir]'); await T.waitForTimeout(300); await osc(T); await osc(P); await T.click('#arb-fen [data-arb-go]'); await T.waitForTimeout(1500);
let a=await n(T,'#arb-fen'), b=await n(P,'#arb-tb'); ok(a<8&&Math.abs(a-b)<=1,'« Tour suivant » au téléphone : le chrono tourne sur le PC ('+a+' / '+b+')');
await T.click('#arb-fen [data-arb-stop]'); await T.waitForTimeout(1300); const p1=await n(P,'#arb-tb'); await T.waitForTimeout(1300); ok(p1===await n(P,'#arb-tb')&&await P.evaluate(()=>/pause/.test(document.querySelector('#arb-tb .at-rond').className)),'pause au téléphone : pause sur le PC ('+p1+')');
await P.click('#arb-tb .at-go'); await P.waitForTimeout(700); a=await n(T,'#arb-fen'); b=await n(P,'#arb-tb'); ok(b===8&&Math.abs(a-b)<=1,'« Tour suivant » sur le PC : le téléphone suit ('+b+' / '+a+')');
await osc(T); await osc(P); await P.waitForTimeout(9000); let oT=await osc(T), oP=await osc(P); ok(oP>0&&oT===0,'fin du temps : un seul appareil sonne (PC '+oP+', téléphone '+oT+')'); ok(await T.evaluate(()=>/fini/.test(document.querySelector('#arb-fen [data-arb-rond]').className)),'temps écoulé affiché aussi au téléphone');
/* haut-parleur sur le PC, chrono lancé au téléphone */
await P.click('[data-tb-quitter]'); await P.waitForTimeout(300); await P.click('.onglet[data-vue="reglages"]'); await P.waitForTimeout(400); await P.evaluate(()=>{ const h=document.querySelector('[data-sync-hp]'); h.click(); }); await P.waitForTimeout(1200); await P.click('.onglet[data-vue="libre"]'); await P.waitForTimeout(400); await P.click('[data-table]'); await P.waitForTimeout(900);
await osc(T); await osc(P); await T.click('#arb-fen [data-arb-go]'); await T.waitForTimeout(9300); oT=await osc(T); oP=await osc(P); ok(oP>0&&oT===0,'son sur le PC, lancé au téléphone (PC '+oP+', téléphone '+oT+')');
/* taper les points arrête le chrono */
await T.click('#arb-fen [data-arb-go]'); await T.waitForTimeout(500); await T.click('#arb-fen .fen-x'); await T.waitForTimeout(700); b=await n(P,'#arb-tb'); ok(b<8,'fermer la fenêtre du téléphone ne coupe pas le chrono du PC ('+b+')');
const ch=await T.$$('[data-lb-pts]'); await ch[1].fill('14'); await T.waitForTimeout(900); b=await n(P,'#arb-tb'); ok(b===8&&!(await P.evaluate(()=>/urg|fini/.test(document.querySelector('#arb-tb .at-rond').className))),'on tape les points : le chrono s’arrête partout ('+b+')');
await P.evaluate(()=>{ __TB3__.pas(4,30); __TB3__.rendre(); }); require('fs').writeFileSync('/home/claude/sh/arb-duo-pc.png',await P.screenshot());
/* Direct : l'écran du téléphone est copié, l'arbitre du PC reste utilisable */
await P.click('[data-tb-quitter]'); await P.waitForTimeout(300); await T.click('[data-table]'); await T.waitForTimeout(900); ok(await T.$('#arb-tb.mini'),'téléphone : version ronde');
await P.click('[data-direct-menu]'); await P.waitForTimeout(400); await P.click('[data-direct-voir]'); await P.waitForTimeout(3500); ok(await P.$('#arb-tb:not(.mini)')&&(await P.$$('#arb-tb')).length===1,'Direct : un seul arbitre sur le PC');
await P.evaluate(()=>{ window.__env=0; const o=window.__relay; }); let env=0; await T.evaluate(()=>{ window.__nb=0; const r=window.__relay; window.__relay=(n,m)=>{ if(m.event==='ecran') window.__nb++; return r(n,m); }; });
await T.click('#arb-tb .at-rond'); await T.waitForTimeout(3300); a=await n(T,'#arb-tb'); b=await n(P,'#arb-tb'); env=await T.evaluate(()=>window.__nb); ok(a<8&&Math.abs(a-b)<=1,'Direct : même chrono ('+a+' / '+b+')'); ok(env<=1,'le chrono ne renvoie pas l’écran à chaque seconde ('+env+' envoi)');
await P.click('#arb-tb .at-go'); await P.waitForTimeout(500); ok(Math.abs(await n(T,'#arb-tb')-8)<=1&&await P.evaluate(()=>document.body.classList.contains('en-miroir')),'Direct : le bouton du PC marche sans quitter le direct');
await P.evaluate(()=>{ __TB3__.pas(4,30); __TB3__.rendre(); }); require('fs').writeFileSync('/home/claude/sh/arb-duo-direct.png',await P.screenshot());
console.log(err, f?'ÉCHECS '+f:'OK'); await nav.close(); })().catch(e=>{ console.log('ECHEC',e.message.slice(0,500)); process.exit(1); });`;
fs.writeFileSync('/tmp/arb-duo-run.js',src); require('/tmp/arb-duo-run.js');
