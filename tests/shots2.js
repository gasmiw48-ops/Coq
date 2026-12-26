const {chromium}=require('/opt/npm-tools/node_modules/playwright');
const M=require('/home/claude/moteur.js'); const fs=require('fs');
const pre=process.argv[2]||'b';
(async()=>{ const nav=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const ctx=await nav.newContext({viewport:{width:390,height:844}});
await ctx.route(/supabase|unpkg|jsdelivr/,r=>r.abort());
await ctx.route(/three(\.min)?\.js/,r=>r.fulfill({path:'/home/claude/coq/vendor/three.min.js',contentType:'text/javascript'}));
const page=await ctx.newPage(); const errs=[]; page.on('pageerror',e=>errs.push(e.message));
const d=JSON.parse(fs.readFileSync('/home/claude/tests/donnees-saison.json','utf8'));
await page.addInitScript(e=>{ if(!sessionStorage.getItem('i')){ sessionStorage.setItem('i',1); localStorage.clear(); localStorage.setItem('coq:championnat:v2',e); localStorage.setItem('coq:remise-20261225','test'); localStorage.setItem('coq:menu3d','0'); localStorage.setItem('coq:rapide','1');} },JSON.stringify(d));
await page.goto('file:///home/claude/coq/index.html'); await page.waitForTimeout(1500);
await page.click('#bjouer').catch(()=>{}); await page.waitForTimeout(600);
const shot=async n=>fs.writeFileSync(`/home/claude/sh/${pre}-${n}.png`,await page.screenshot());
const vue=async v=>{ await page.evaluate(v=>{ vue=v; },v).catch(()=>{}); await page.evaluate(v=>{ const b=document.querySelector('#nav .onglet[data-vue="'+v+'"],[data-menu="'+v+'"]'); if(b) b.click(); },v); await page.waitForTimeout(800); };
for(const v of ['journees','stats','profils','guide']){ await page.evaluate(()=>document.querySelector('#nav .onglet[data-vue="menu"]').click()); await page.waitForTimeout(300); await vue(v); await shot(v); }
// fiche joueur
await vue('classement'); const f=await page.$('[data-fiche]'); if(f){ await f.click(); await page.waitForTimeout(700); await shot('fiche'); await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
// fruits fenêtre
await vue('folklore'); const bf=await page.$('[data-fruits-ouvrir]'); if(bf){ await bf.scrollIntoViewIfNeeded(); await bf.click(); await page.waitForTimeout(900); await shot('fruits'); await page.evaluate(()=>{ const b=document.querySelector('[data-fen-fermer]'); if(b) b.click(); }); await page.waitForTimeout(300); }
// folklore : tourner, prépa
await page.evaluate(()=>window.scrollTo(0,0)); await page.click('[data-tourner]').catch(()=>{}); await page.waitForTimeout(5000); await shot('roue-fin');
await page.evaluate(()=>{ const b=document.querySelector('.barre-action [data-folkstart]'); if(b) b.scrollIntoView(); }); await page.waitForTimeout(400); await shot('prepa');
await page.evaluate(()=>{ const b=document.querySelector('.barre-action [data-folkstart]'); if(b) b.click(); }); await page.waitForTimeout(1200); await shot('tirage');
for(let k=0;k<5;k++){ const t=await page.evaluate(()=>{ const b=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&!b.disabled&&/Lancer les|Lancer le|Voir les rôles|Commencer la partie|C’est parti/.test(b.textContent)); if(b){ b.click(); return b.textContent; } return null; }); if(!t) break; await page.waitForTimeout(/Lancer/.test(t)?4500:900); await shot('tir'+k); }
await shot('folk-partie');
const mt=await page.$('[data-table]'); if(mt){ await mt.click(); await page.waitForTimeout(1200); await shot('table'); }
console.log(errs.slice(0,4)); await nav.close(); })();
