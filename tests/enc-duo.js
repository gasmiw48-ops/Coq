// les encadrés entre le téléphone et le PC : en Direct, ce que le téléphone ouvre s'ouvre en grand sur le PC
const fs=require('fs'); let src=fs.readFileSync('/home/claude/tests/tb3-duo.js','utf8');
src=src.slice(0,src.indexOf("const pas=(X,x)=>"));
src+=`
const enc=X=>X.evaluate(()=>{ const x=document.getElementById('enc'); if(!x) return null; const r=x.getBoundingClientRect(); return {t:x.innerText.replace(/\\s+/g,' ').trim(),fixe:x.classList.contains('fixe'),n:document.querySelectorAll('#enc').length,dans:r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,l:Math.round(r.width)}; });
await T.evaluate(()=>{ __TB3__.folk(['gourmand','roirouge','duel','sept','oeil'],{commence:'j1',distribue:'j2',note:'j0'}); const p=__TB3__.partie(); p.tirs=[{gourmand:'j1',duel:'j1',duel2:'j2',oeil:'j0',victime:'j3'}]; __TB3__.refaire(); }); await T.waitForTimeout(900);
await P.evaluate(()=>{ if(document.querySelector('[data-tb-quitter]')) document.querySelector('[data-tb-quitter]').click(); }); await P.waitForTimeout(300); await P.evaluate(()=>document.querySelector('[data-direct-voir]').click()); await P.waitForTimeout(3500);
ok(await P.evaluate(()=>document.querySelectorAll('#tb [data-enc]').length>=5&&document.body.classList.contains('en-miroir')),'Direct : le PC montre la table du téléphone et ses pouvoirs');
const doigt=async(k)=>{ await T.evaluate(k=>document.querySelector('#tb [data-enc="'+k+'"]').scrollIntoView({inline:'center',block:'nearest'}),k); await T.waitForTimeout(450); await T.evaluate(k=>document.querySelector('#tb [data-enc="'+k+'"]').click(),k); await T.waitForTimeout(1100); };
await doigt('gourmand'); let a=await enc(T), b=await enc(P); ok(a&&a.fixe&&/gourmand/i.test(a.t),'téléphone : la carte s’ouvre'); ok(b&&b.n===1&&/Le gourmand/.test(b.t)&&/pioche 2 cartes/.test(b.t)&&b.dans,'PC : la même s’ouvre en grand ('+(b&&b.t)+')');
await P.evaluate(()=>{ __TB3__.pas(6,30); __TB3__.rendre(); }); require('fs').writeFileSync('/home/claude/sh/enc-duo-pc.png',await P.screenshot());
await doigt('oeil'); b=await enc(P); ok(b&&b.n===1&&/mauvais œil/.test(b.t),'une autre au téléphone : le PC suit ('+(b&&b.t.slice(0,40))+')');
await doigt('duel'); b=await enc(P); ok(b&&/duel/i.test(b.t),'duel, même longueur de page : le PC suit');
await doigt('duel'); b=await enc(P); ok(!b&&!(await enc(T)),'refermée au téléphone : refermée sur le PC');
await P.hover('#tb [data-enc="sept"]'); await P.waitForTimeout(500); b=await enc(P); ok(b&&!b.fixe&&/7 maudit/.test(b.t),'PC : la souris marche pendant le Direct'); await P.click('#tb [data-enc="sept"]'); await P.waitForTimeout(300); b=await enc(P); ok(b&&b.fixe,'PC : le clic aussi'); ok(!(await enc(T)),'sans rien ouvrir au téléphone');
await P.mouse.move(700,700); await T.evaluate(()=>{ const p=__TB3__.partie(); p.manches.push({scores:{j0:4,j1:9,j2:0,j3:11},coq:null}); p.tirs[1]={gourmand:'j2'}; __TB3__.refaire(); }); await T.waitForTimeout(1300); b=await enc(P); ok(b&&b.fixe&&/7 maudit/.test(b.t),'une manche notée : la carte du PC reste ouverte'); ok(await P.evaluate(()=>/Manche 2/.test(document.querySelector('#tb .tb-m').textContent)),'et le PC est à la manche 2');
await P.keyboard.press('Escape'); await P.waitForTimeout(300); ok(!(await enc(P))&&await P.evaluate(()=>document.body.classList.contains('en-miroir')),'Échap referme la carte sans quitter le Direct');
await T.evaluate(()=>document.querySelector('[data-tb-quitter]').click()); await T.waitForTimeout(900); ok(!(await enc(P)),'le téléphone quitte la table : rien ne traîne sur le PC');
console.log(err, f?'ÉCHECS '+f:'TOUT EST BON'); await nav.close(); })().catch(e=>{ console.log('ECHEC',e.message.slice(0,500)); process.exit(1); });`;
fs.writeFileSync('/tmp/enc-duo-run.js',src); require('/tmp/enc-duo-run.js');
