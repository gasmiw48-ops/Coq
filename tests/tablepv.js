const {chromium}=require('/opt/npm-tools/node_modules/playwright');
const M=require('/home/claude/moteur.js');
(async()=>{ const nav=await chromium.launch();
let f=0; const ok=(c,m)=>{console.log((c?'✓ ':'✗ ')+m);if(!c)f++;};
for(const [W,H,nom] of [[1440,900,'pc'],[390,844,'tel']]){
const page=await (await nav.newContext({viewport:{width:W,height:H}})).newPage();
const err=[]; page.on('pageerror',e=>err.push(e.message));
await page.route(/three(\.min)?\.js|fonts\.|jsdelivr|cdnjs|supabase/,r=>r.abort());
const d=M.neuf(); ['Jazil','Momo','Samy','Hamza'].forEach((n,i)=>d.joueurs.push({id:'j'+i,nom:n,couleur:M.COULEURS[i]}));
await page.addInitScript(()=>{ try{ localStorage.setItem('coq:menu3d','0'); }catch(e){} }); await page.addInitScript(e=>{ if(!localStorage.getItem('coq:championnat:v2')) localStorage.setItem('coq:championnat:v2',e)},JSON.stringify(d));
await page.goto('file:///home/claude/coq/index.html'); await page.waitForTimeout(800);
await page.click('#bjouer'); await page.waitForTimeout(500);
await page.click('.onglet[data-vue="folklore"]'); await page.waitForTimeout(400);
await page.evaluate(()=>{ window.__FOLK__.reset(); window.__FOLK__.poser(['main5','coqfeu','sultan','duel']); }); await page.waitForTimeout(300);
await page.click('[data-folkstart]'); await page.waitForTimeout(500);
for(let k=0;k<6;k++){ const b=await page.$('[data-tir-lancer]'); if(!b) break; await b.click(); await page.waitForTimeout(4300); }
await page.click('[data-table="folk"]'); await page.waitForTimeout(600);
const n=await page.evaluate(()=>document.querySelectorAll('#tb .tbi-p').length), tt=await page.evaluate(()=>document.querySelectorAll('#tb .tbi-t').length), bd=await page.evaluate(()=>document.querySelectorAll('#tb .tb-bd').length);
ok(n===4,nom+' : 4 pouvoirs dans le mode table ('+n+')'); ok(tt>=2,nom+' : joueurs désignés affichés ('+tt+')'); ok(bd>=1,nom+' : badges sur les tuiles ('+bd+')');
await page.screenshot({path:'/home/claude/tbpv-'+nom+'.png'});
console.log(err); await page.close(); }
console.log(f?'ÉCHECS '+f:'OK'); await nav.close(); })();
