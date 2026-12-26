const {chromium}=require('/opt/npm-tools/node_modules/playwright'); const fs=require('fs');
const etat=fs.readFileSync('/home/claude/etat-apres-champ.json','utf8');
(async()=>{ const nav=await chromium.launch();
for(const [W,H,nom] of [[390,844,'tel'],[1440,900,'pc']]){
const page=await (await nav.newContext({viewport:{width:W,height:H}})).newPage(); const errs=[];
page.on('pageerror',e=>errs.push(e.message+' @ '+(e.stack||'').split('\n')[1]));
await page.route(/three(\.min)?\.js|fonts\.|supabase|cdnjs|jsdelivr/,r=>r.abort());
await page.addInitScript(()=>{ try{ localStorage.setItem('coq:menu3d','0'); }catch(e){} }); await page.addInitScript(e=>localStorage.setItem('coq:championnat:v2',e),etat);
await page.goto('file:///home/claude/coq/index.html'); await page.waitForTimeout(900);
await page.click('#bjouer'); await page.waitForTimeout(600);
for(const v of ['classement','journees','stats','profils','partie','guide']){
  const n0=errs.length;
  const o=await page.$('#nav .onglet[data-vue="'+v+'"]'); if(!o){ continue; } await page.evaluate(v=>document.querySelector('#nav .onglet[data-vue="'+v+'"]').click(),v); await page.waitForTimeout(600);
  const deb=await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
  // ouvrir toutes les fiches / détails cliquables
  const n=await page.evaluate(()=>document.querySelectorAll('[data-fiche],[data-journee],[data-jd],[data-profil]').length);
  for(let i=0;i<Math.min(n,6);i++){ const els=await page.$$('[data-fiche],[data-journee],[data-jd],[data-profil]'); if(!els[i]) break; await els[i].click({timeout:1500}).catch(()=>{}); await page.waitForTimeout(400);
    const deb2=await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth); if(deb2>2) console.log(nom,v,'fiche',i,'déborde',deb2);
    await page.keyboard.press('Escape'); await page.evaluate(()=>{ const m=document.querySelector('#modale'); if(m) m.innerHTML=''; }); await page.evaluate(v=>document.querySelector('#nav .onglet[data-vue="'+v+'"]').click(),v); await page.waitForTimeout(300); }
  console.log(nom,v,deb>2?'DÉBORDE '+deb:'ok',n+' éléments cliquables',errs.length>n0?errs.slice(n0):'');
}
await page.close(); }
await nav.close(); })();
