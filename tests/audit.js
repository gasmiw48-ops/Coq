const {chromium}=require('/opt/npm-tools/node_modules/playwright');
const M=require('/home/claude/moteur.js');
(async()=>{ const nav=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const fs=require('fs'); fs.writeFileSync('/home/claude/audit.txt',''); const rapport={push:l=>fs.appendFileSync('/home/claude/audit.txt',l+'\n'),join:()=>''};
for(const [W,H,nom] of [[390,844,'tel'],[1440,900,'pc']]){
const ctx=await nav.newContext({viewport:{width:W,height:H}});
await ctx.route(/fonts\.|supabase|cdnjs|unpkg/,r=>r.abort());
await ctx.route(/three(\.min)?\.js/,r=>r.fulfill({path:'/home/claude/coq/vendor/three.min.js',contentType:'text/javascript'}));
const page=await ctx.newPage(); const errs=[];
page.on('pageerror',e=>errs.push('[JS] '+e.message)); page.on('console',m=>{ if(m.type()==='error'&&!/net::|Failed to load|ERR_/.test(m.text())) errs.push('[console] '+m.text().slice(0,160)); });
const d=M.neuf(); ['Jazil','Momo','Samy','Hamza','Wass'].forEach((n,i)=>d.joueurs.push({id:'j'+i,nom:n,couleur:M.COULEURS[i]}));
await page.addInitScript(()=>{ try{ localStorage.setItem('coq:menu3d','0'); }catch(e){} }); await page.addInitScript(e=>{ if(!localStorage.getItem('coq:championnat:v2')) localStorage.setItem('coq:championnat:v2',e)},JSON.stringify(d));
await page.goto('file:///home/claude/coq/index.html'); await page.waitForTimeout(1500);
await page.click('#bjouer'); await page.waitForTimeout(800);
const vues=await page.evaluate(()=>[...document.querySelectorAll('#nav .onglet')].map(o=>o.getAttribute('data-vue')));
for(const v of vues){
  const n0=errs.length;
  const retourApp=async()=>{ if(await page.evaluate(()=>document.body.classList.contains('accueil'))){ await page.click('#bjouer',{timeout:3000}).catch(()=>{}); await page.waitForTimeout(700); } };
  await retourApp();
  await page.click('#nav .onglet[data-vue="'+v+'"]',{timeout:4000}).catch(e=>rapport.push(nom+' · '+v+' · onglet inaccessible')); await page.waitForTimeout(700);
  const deb=await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
  const vide=await page.evaluate(()=>document.querySelector('#app').innerText.trim().length<20);
  rapport.push(nom+' · '+v+(deb>2?' · DÉBORDE de '+deb+'px':'')+(vide?' · ÉCRAN VIDE':'')+(errs.length>n0?' · '+errs.slice(n0).join(' | '):''));
  // cliquer chaque bouton « sûr » de la vue (sans danger/abandon/suppr)
  const btns=await page.evaluate(()=>[...document.querySelectorAll('#app button')].filter(b=>b.offsetParent&&!b.disabled&&!b.hasAttribute('data-accueil')&&!/burger|ch-nom/.test(b.className)&&!/supprim|abandon|efface|réinit|danger|rouge|quitter|vider|retir|accueil/i.test(b.className+' '+b.textContent)).map((b,i)=>{ b.setAttribute('data-audit',i); return i; }));
  for(const i of btns.slice(0,12)){
    const n1=errs.length;
    const b=await page.$('[data-audit="'+i+'"]'); if(!b) continue;
    const t=((await b.textContent({timeout:1200}).catch(()=>''))||'').trim().slice(0,30);
    await b.click({timeout:1500}).catch(()=>{}); await page.waitForTimeout(250);
    if(errs.length>n1) rapport.push('   ↳ bouton « '+t+' » : '+errs.slice(n1).join(' | '));
    await page.keyboard.press('Escape').catch(()=>{}); await page.evaluate(()=>{ const m=document.querySelector('#modale'); if(m) m.innerHTML=''; });
    await retourApp(); if(!(await page.$('#nav .onglet.on[data-vue="'+v+'"]'))){ await page.click('#nav .onglet[data-vue="'+v+'"]',{timeout:3000}).catch(()=>{}); await page.waitForTimeout(300); }
    await page.evaluate(()=>[...document.querySelectorAll('#app button')].filter(b=>b.offsetParent&&!b.disabled&&!b.hasAttribute('data-accueil')&&!/burger|ch-nom/.test(b.className)&&!/supprim|abandon|efface|réinit|danger|rouge|quitter|vider|retir|accueil/i.test(b.className+' '+b.textContent)).forEach((b,i)=>b.setAttribute('data-audit',i)));
  }
}
await ctx.close(); }
console.log(rapport.join('\n')); await nav.close(); })();
