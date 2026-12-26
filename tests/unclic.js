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
for(let k=0;k<2;k++){ await page.click('[data-nb="partie"][data-d="1"]').catch(()=>{}); await page.waitForTimeout(150); }
for(let k=0;k<1;k++){ await page.click('[data-nb="manche"][data-d="1"]').catch(()=>{}); await page.waitForTimeout(150); }
const nbs=await page.evaluate(()=>[...document.querySelectorAll('.nb-box .nb-v, .nb-box b')].map(x=>x.textContent).join(','));
console.log('réglages',nbs);
await page.click('[data-tourner]');
await page.waitForTimeout(32000);
const n=await page.evaluate(()=>({p:document.querySelectorAll('.folk-res .fcarte:not(.manche):not(.chaos-force)').length,m:document.querySelectorAll('.folk-res .fcarte.manche').length}));
ok(n.p===4,'un clic : 4 pouvoirs de roue tirés ('+n.p+')');
ok(n.m===2,'puis la machine tire les 2 pouvoirs de manche toute seule ('+n.m+')');
ok(!!(await page.$('[data-folkstart]:not([disabled])')),'prêt à lancer la partie');
console.log(err, f?'ÉCHECS '+f:'OK'); await nav.close(); })();
