const {chromium}=require('/opt/npm-tools/node_modules/playwright');
const M=require('/home/claude/moteur.js');
(async()=>{ const nav=await chromium.launch();
const page=await (await nav.newContext({viewport:{width:390,height:844}})).newPage();
await page.route(/three(\.min)?\.js|fonts\.|supabase|cdnjs|jsdelivr/,r=>r.abort());
const d=M.neuf(); ['Jazil','Momo','Samy','Hamza','Wass'].forEach((n,i)=>d.joueurs.push({id:'j'+i,nom:n,couleur:M.COULEURS[i]}));
await page.addInitScript(e=>{ if(!localStorage.getItem('coq:championnat:v2')) localStorage.setItem('coq:championnat:v2',e)},JSON.stringify(d));
await page.goto('file:///home/claude/coq/index.html'); await page.waitForTimeout(900);
await page.click('#bjouer'); await page.waitForTimeout(600);
const btns=await page.evaluate(()=>[...document.querySelectorAll('#app button')].filter(b=>b.offsetParent).map(b=>(b.getAttribute('data-menu')||b.className)+' :: '+b.textContent.trim().slice(0,25)));
for(let i=0;i<btns.length;i++){
  await page.click('#nav .onglet[data-vue="menu"]',{timeout:2000}).catch(()=>{});
  if(await page.evaluate(()=>document.body.classList.contains('accueil'))){ await page.click('#bjouer').catch(()=>{}); await page.waitForTimeout(500); await page.click('#nav .onglet[data-vue="menu"]').catch(()=>{}); }
  await page.waitForTimeout(300);
  const b=(await page.$$('#app button')).filter(async x=>true)[i]; if(!b) continue;
  await b.click({timeout:1500}).catch(()=>{}); await page.waitForTimeout(400);
  const bloque=await page.evaluate(()=>{ const o=document.querySelector('#nav .onglet[data-vue="folklore"]'); if(!o) return 'pas de nav'; const r=o.getBoundingClientRect(); const e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2); return o.contains(e)?null:(e?(e.id||'')+'.'+e.className:'rien'); });
  if(bloque) console.log('après « '+btns[i]+' » → nav couverte par', bloque);
  await page.keyboard.press('Escape'); await page.evaluate(()=>{ const m=document.querySelector('#modale'); if(m) m.innerHTML=''; });
}
await nav.close(); })();
