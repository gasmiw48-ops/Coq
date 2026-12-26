const {chromium}=require('/opt/npm-tools/node_modules/playwright'); const fs=require('fs'); const M=require('/home/claude/moteur.js');
(async()=>{ const nav=await chromium.launch(); const page=await (await nav.newContext({viewport:{width:1110,height:950}})).newPage();
const err=[]; page.on('pageerror',e=>err.push(e.message));
await page.route(/three|fonts\.|jsdelivr|cdnjs|supabase/,r=>r.abort());
const d=M.neuf(); ['Jazil','Momo','Samy','Hamza'].forEach((n,i)=>d.joueurs.push({id:'j'+i,nom:n,couleur:M.COULEURS[i]}));
await page.addInitScript(e=>{ if(!sessionStorage.getItem('i')){ sessionStorage.setItem('i',1); localStorage.clear(); localStorage.setItem('coq:championnat:v2',e); localStorage.setItem('coq:remise-20261225','test'); localStorage.setItem('coq:menu3d','0'); localStorage.setItem('coq:rapide','1'); localStorage.setItem('coq:theme','aube'); } },JSON.stringify(d));
await page.goto('file:///home/claude/coq/index.html'); await page.waitForTimeout(900); await page.click('#bjouer').catch(()=>{}); await page.waitForTimeout(400);
await page.click('#nav .onglet[data-vue="folklore"]'); await page.waitForTimeout(500);
await page.evaluate(()=>{ const b=[...document.querySelectorAll('[data-nb-partie],[data-nbp]')]; }); 
// 4 pouvoirs de partie
for(let i=0;i<2;i++) await page.evaluate(()=>{ const b=[...document.querySelectorAll('button')].find(b=>/^\+$/.test(b.textContent.trim())); if(b) b.click(); });
await page.evaluate(()=>{ const b=document.querySelector('[data-chaos-force],[data-chaos]'); if(b) b.click(); }); await page.waitForTimeout(300);
await page.click('[data-tourner]'); await page.waitForTimeout(20000);
for(const y of [0,500,900,1400]){ await page.evaluate(y=>window.scrollTo(0,y),y); await page.waitForTimeout(300); await page.screenshot({path:'/home/claude/sh/pcf-'+y+'.png'}); }
console.log(err); await nav.close(); })();
