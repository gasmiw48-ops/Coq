// usage: node shots.js prefixe [theme]
const {chromium}=require('/opt/npm-tools/node_modules/playwright');
const M=require('/home/claude/moteur.js'); const fs=require('fs');
const pre=process.argv[2]||'av', theme=process.argv[3]||'';
(async()=>{ const nav=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const [W,H,dev] of [[390,844,'t'],[1440,900,'p']]){
const ctx=await nav.newContext({viewport:{width:W,height:H},deviceScaleFactor:1});
await ctx.route(/supabase|unpkg|jsdelivr/,r=>r.abort());
await ctx.route(/three(\.min)?\.js/,r=>r.fulfill({path:'/home/claude/coq/vendor/three.min.js',contentType:'text/javascript'}));
const page=await ctx.newPage(); const errs=[]; page.on('pageerror',e=>errs.push(e.message));
const d=M.neuf(); ['Jazil','Momo','Samy','Hamza'].forEach((n,i)=>d.joueurs.push({id:'j'+i,nom:n,couleur:M.COULEURS[i]}));
// une journée jouée
const jr=M.journeeNeuve?M.journeeNeuve(d):null;
await page.addInitScript(([e,th])=>{ if(!sessionStorage.getItem('i')){ sessionStorage.setItem('i',1); localStorage.clear(); localStorage.setItem('coq:championnat:v2',e); localStorage.setItem('coq:remise-20261225','test'); localStorage.setItem('coq:menu3d','0'); if(th) localStorage.setItem('coq:theme',th);} },[JSON.stringify(d),theme]);
await page.goto('file:///home/claude/coq/index.html'); await page.waitForTimeout(2500);
fs.writeFileSync(`/home/claude/sh/${pre}-${dev}-0accueil.png`,await page.screenshot());
await page.click('#bjouer').catch(()=>{}); await page.waitForTimeout(800);
for(const v of ['menu','classement','folklore','libre','reglages']){
  await page.evaluate(v=>{ const b=document.querySelector('#nav .onglet[data-vue="'+v+'"]'); if(b) b.click(); },v); await page.waitForTimeout(900);
  fs.writeFileSync(`/home/claude/sh/${pre}-${dev}-${v}.png`,await page.screenshot());
}
// partie championnat
await page.evaluate(()=>document.querySelector('#nav .onglet[data-vue="menu"]').click()); await page.waitForTimeout(400);
await page.click('[data-menu="partie"]').catch(()=>{}); await page.waitForTimeout(600);
await page.evaluate(()=>{ const b=[...document.querySelectorAll('button')].find(b=>/^Tout le monde$/.test(b.textContent.trim())); if(b) b.click(); }); await page.waitForTimeout(500);
for(let k=0;k<6;k++){ const t=await page.evaluate(()=>{ const b=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&!b.disabled&&/Lancer les|Voir les rôles|Commencer la partie/.test(b.textContent)); if(b){ b.click(); return b.textContent; } return null; }); if(!t) break; await page.waitForTimeout(/Lancer/.test(t)?6000:900); }
fs.writeFileSync(`/home/claude/sh/${pre}-${dev}-partie.png`,await page.screenshot());
if(errs.length) console.log(dev,errs.slice(0,3));
await ctx.close(); }
await nav.close(); console.log('ok'); })();
