const {chromium}=require('/opt/npm-tools/node_modules/playwright'); const fs=require('fs');
(async()=>{ const nav=await chromium.launch(); const ctx=await nav.newContext({viewport:{width:390,height:844}});
let st=null; const H={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
await ctx.route(/three|fonts\.|jsdelivr|cdnjs/,r=>r.abort());
await ctx.route(/supabase\.co/,async r=>{ const u=r.request().url(); if(r.request().method()==='OPTIONS') return r.fulfill({status:204,headers:H});
  const b=JSON.parse(r.request().postData()||'{}');
  if(/coq_soiree_creer/.test(u)){ st=b.p_donnees; st.reponses={}; return r.fulfill({headers:H,contentType:'application/json',body:'1'}); }
  if(/coq_soiree_lire/.test(u)) return r.fulfill({headers:H,contentType:'application/json',body:JSON.stringify(st)});
  if(/coq_soiree_repondre/.test(u)){ st.reponses[b.p_nom]={statut:b.p_statut,ramene:b.p_ramene}; return r.fulfill({headers:H,contentType:'application/json',body:JSON.stringify(st)}); }
  return r.fulfill({headers:H,contentType:'application/json',body:'null'}); });
const page=await ctx.newPage(); const err=[]; page.on('pageerror',e=>err.push(e.message));
const d=fs.readFileSync('/home/claude/tests/donnees-saison.json','utf8');
await page.addInitScript(e=>{ if(!sessionStorage.getItem('i')){ sessionStorage.setItem('i',1); localStorage.clear(); localStorage.setItem('coq:championnat:v2',e); localStorage.setItem('coq:remise-20261225','t'); localStorage.setItem('coq:menu3d','0'); } },d);
await page.goto('file:///home/claude/coq/index.html'); await page.waitForTimeout(900); await page.click('#bjouer').catch(()=>{}); await page.waitForTimeout(400);
await page.click('#nav .onglet[data-vue="menu"]'); await page.waitForTimeout(300); await page.click('[data-menu="soirees"]'); await page.waitForTimeout(400);
await page.click('[data-sr-nouvelle]'); await page.fill('#sr-quand','2026-12-31T20:00'); await page.fill('#sr-ou','Chez Momo'); await page.click('[data-sr-creer]'); await page.waitForTimeout(800);
await page.selectOption('#sr-moi','Jazil'); await page.fill('#sr-ram','chips'); await page.click('.sr-b.oui'); await page.waitForTimeout(600);
await page.selectOption('#sr-moi','Momo'); await page.click('.sr-b.oui'); await page.waitForTimeout(600);
console.log('qui vient', await page.$$eval('.sr-p.oui b',l=>l.map(x=>x.textContent)));
await page.screenshot({path:'/home/claude/sh/soiree.png'});
await page.click('[data-sr-lancer]'); await page.waitForTimeout(400);
console.log(err); await nav.close(); })();
