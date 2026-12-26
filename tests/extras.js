const {chromium}=require('/opt/npm-tools/node_modules/playwright'); const fs=require('fs');
(async()=>{ const nav=await chromium.launch(); const page=await (await nav.newContext({viewport:{width:390,height:844}})).newPage();
const err=[]; page.on('pageerror',e=>err.push(e.message));
await page.route(/three|fonts\.|jsdelivr|cdnjs|supabase/,r=>r.abort());
const d=fs.readFileSync('/home/claude/tests/donnees-saison.json','utf8');
await page.addInitScript(e=>{ if(!sessionStorage.getItem('i')){ sessionStorage.setItem('i',1); localStorage.clear(); localStorage.setItem('coq:championnat:v2',e); localStorage.setItem('coq:remise-20261225','test'); localStorage.setItem('coq:menu3d','0'); localStorage.setItem('coq:theme','aube'); } },d);
await page.goto('file:///home/claude/coq/index.html'); await page.waitForTimeout(900); await page.click('#bjouer').catch(()=>{}); await page.waitForTimeout(500);
const go=async v=>{ await page.click('#nav .onglet[data-vue="menu"]'); await page.waitForTimeout(300); await page.evaluate(v=>{ const b=document.querySelector('[data-menu="'+v+'"],#nav .onglet[data-vue="'+v+'"]'); if(b) b.click(); },v); await page.waitForTimeout(700); };
await go('stats'); const el=await page.$('.rv-verdict'); if(el){ await el.scrollIntoViewIfNeeded(); await page.evaluate(()=>window.scrollBy(0,-120)); }
await page.screenshot({path:'/home/claude/sh/x-riv.png'}); console.log('verdict', el?await el.innerText():null);
await go('profils'); console.log('chips', await page.$$eval('.nv-chip',l=>l.map(x=>x.innerText).join(' | ')));
await page.click('[data-stq]'); await page.waitForTimeout(600); await page.screenshot({path:'/home/claude/sh/x-niv.png'});
await go('soirees'); await page.screenshot({path:'/home/claude/sh/x-soir.png'});
console.log('erreurs',err); await nav.close(); })();
