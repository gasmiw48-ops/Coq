const {chromium}=require('/opt/npm-tools/node_modules/playwright'); const fs=require('fs');
const etat=fs.readFileSync('/home/claude/etat-apres-champ.json','utf8');
(async()=>{ const nav=await chromium.launch(); const page=await (await nav.newContext({viewport:{width:390,height:844}})).newPage();
await page.route(/three(\.min)?\.js|fonts\.|supabase|cdnjs|jsdelivr/,r=>r.abort());
await page.addInitScript(e=>localStorage.setItem('coq:championnat:v2',e),etat);
await page.goto('file:///home/claude/coq/index.html'); await page.waitForTimeout(900); await page.click('#bjouer'); await page.waitForTimeout(600);
for(const v of ['partie','journees']){ await page.click('#nav .onglet[data-vue="'+v+'"]').catch(async()=>{ await page.click('#nav .onglet[data-vue="menu"]'); await page.click('[data-menu="'+v+'"]'); }); await page.waitForTimeout(600);
console.log('=== '+v+'\n'+(await page.evaluate(()=>document.querySelector('#app').innerText)).slice(0,700)); }
const D=JSON.parse(etat); console.log('journees', D.journees.length, D.journees[0]&&D.journees[0].parties.length, 'partie en cours', !!D.partie);
await nav.close(); })();
