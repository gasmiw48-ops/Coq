const {chromium}=require('/opt/npm-tools/node_modules/playwright');
const M=require('/home/claude/moteur.js');
(async()=>{ const nav=await chromium.launch();
const page=await (await nav.newContext({viewport:{width:390,height:844}})).newPage();
let f=0; const ok=(c,m)=>{console.log((c?'✓ ':'✗ ')+m);if(!c)f++;};
const err=[]; page.on('pageerror',e=>err.push(e.message));
await page.route(/three(\.min)?\.js|fonts\.|jsdelivr|cdnjs|supabase/,r=>r.abort());
const d=M.neuf(); ['Jazil','Momo','Samy','Hamza'].forEach((n,i)=>d.joueurs.push({id:'j'+i,nom:n,couleur:M.COULEURS[i]}));
await page.addInitScript(()=>{ try{ localStorage.setItem('coq:menu3d','0'); }catch(e){} }); await page.addInitScript(e=>{ if(!localStorage.getItem('coq:championnat:v2')) localStorage.setItem('coq:championnat:v2',e)},JSON.stringify(d));
await page.goto('file:///home/claude/coq/index.html'); await page.waitForTimeout(800);
await page.click('#bjouer'); await page.waitForTimeout(500);
await page.click('.onglet[data-vue="folklore"]'); await page.waitForTimeout(400);
await page.evaluate(()=>{ window.__FOLK__.reset(); window.__FOLK__.poser(['chaos','main5','sultan']); }); await page.waitForTimeout(300);
await page.click('[data-folkstart]'); await page.waitForTimeout(500);
const band=()=>page.evaluate(()=>[...document.querySelectorAll('.fb .fbn')].map(x=>x.textContent));
for(let k=0;k<4;k++){ const b=await page.$('[data-tir-lancer]'); if(!b) break; await b.click(); await page.waitForTimeout(4300); }
console.log('manche 1', await band());
await page.click('[data-folkmanche]'); await page.waitForTimeout(300);
for(const [id,v] of [['j0',0],['j1',5],['j2',8],['j3',9]]) await page.fill('[data-pts="'+id+'"]',String(v));
await page.click('[data-ok-folk]'); await page.waitForTimeout(600);
await page.click('[data-chaos-roue]'); await page.waitForTimeout(6500);
await page.click('[data-tir-pouvoir]'); await page.waitForTimeout(4500);
for(let k=0;k<4;k++){ const b=await page.$('[data-tir-lancer]'); if(!b) break; await b.click(); await page.waitForTimeout(4300); }
const b2=await band(); const p=await page.evaluate(()=>JSON.parse(localStorage.getItem('coq:championnat:v2')).folklore.partie);
console.log('manche 2', b2, p.tirs[1].pouvoir);
ok(!b2.includes('Une loi par manche')||p.tirs[1].pouvoir==='sultan','manche 2 : le sultan de départ a disparu du bandeau');
ok(b2.length===3,'bandeau = chaos + 1 roue + 1 pouvoir de manche ('+b2.length+')');
console.log(err, f?'ÉCHECS '+f:'OK'); await nav.close(); })();
