// reprend un état sauvegardé et photographie : node shots4.js etat.json prefixe W H
const {chromium}=require('/opt/npm-tools/node_modules/playwright'); const fs=require('fs');
const [etat,pre,W,H]=[process.argv[2],process.argv[3]||'e',+(process.argv[4]||390),+(process.argv[5]||844)];
(async()=>{ const nav=await chromium.launch();
const page=await (await nav.newContext({viewport:{width:W,height:H}})).newPage();
const err=[]; page.on('pageerror',e=>err.push(e.message));
await page.route(/three(\.min)?\.js|fonts\.|jsdelivr|cdnjs|supabase/,r=>r.abort());
const ls=JSON.parse(fs.readFileSync(etat,'utf8'));
await page.addInitScript(ls=>{ if(!sessionStorage.getItem('i')){ sessionStorage.setItem('i',1); localStorage.clear(); for(const k in ls) localStorage.setItem(k,ls[k]); } },ls);
const shot=async n=>fs.writeFileSync('/home/claude/sh/'+pre+'-'+n+'.png',await page.screenshot());
await page.goto('file:///home/claude/coq/index.html'); await page.waitForTimeout(800);
await page.click('#bjouer').catch(()=>{}); await page.waitForTimeout(500);
await page.click('.onglet[data-vue="folklore"]').catch(()=>{}); await page.waitForTimeout(800);
await page.evaluate(()=>{ const b=document.querySelector('[data-fen-fermer]'); if(b) b.click(); }); await page.waitForTimeout(400);
await shot('haut'); await page.evaluate(()=>window.scrollTo(0,700)); await page.waitForTimeout(300); await shot('milieu');
await page.evaluate(()=>window.scrollTo(0,1600)); await page.waitForTimeout(300); await shot('bas');
await page.evaluate(()=>window.scrollTo(0,0));
const mt=await page.$('[data-table]'); if(mt){ await mt.click(); await page.waitForTimeout(1200); await shot('table'); }
console.log(err); await nav.close(); })();
