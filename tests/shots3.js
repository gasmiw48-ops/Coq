const {chromium}=require('/opt/npm-tools/node_modules/playwright');
const M=require('/home/claude/moteur.js'); const fs=require('fs');
(async()=>{ const nav=await chromium.launch();
const page=await (await nav.newContext({viewport:{width:390,height:844}})).newPage();
const err=[]; page.on('pageerror',e=>err.push(e.message));
await page.route(/three(\.min)?\.js|fonts\.|jsdelivr|cdnjs|supabase/,r=>r.abort());
const d=M.neuf(); ['Jazil','Momo','Samy','Hamza'].forEach((n,i)=>d.joueurs.push({id:'j'+i,nom:n,couleur:M.COULEURS[i]}));
await page.addInitScript(e=>{ if(!localStorage.getItem('coq:championnat:v2')){ localStorage.setItem('coq:championnat:v2',e); localStorage.setItem('coq:remise-20261225','test'); localStorage.setItem('coq:menu3d','0'); localStorage.setItem('coq:rapide','1'); } },JSON.stringify(d));
const shot=async n=>fs.writeFileSync('/home/claude/sh/c-'+n+'.png',await page.screenshot());
await page.goto('file:///home/claude/coq/index.html'); await page.waitForTimeout(800);
await page.click('#bjouer'); await page.waitForTimeout(500);
await page.click('.onglet[data-vue="folklore"]'); await page.waitForTimeout(400);
await page.click('[data-fruits-ouvrir]').catch(()=>{}); await page.waitForTimeout(500); await page.click('[data-fruits-on]').catch(()=>{}); await page.waitForTimeout(300); await page.evaluate(()=>{ const b=document.querySelector('[data-fen-fermer]'); if(b) b.click(); }); await page.waitForTimeout(300);
await page.click('[data-tourner]'); await page.waitForTimeout(16000);
await shot('res');
// activer rôles + fruits
await page.evaluate(()=>{ const b=document.querySelector('[data-roles-on]'); if(b) b.click(); }); await page.waitForTimeout(400);
await page.evaluate(()=>{ const b=document.querySelector('.barre-action [data-folkstart]'); if(b) b.click(); }); await page.waitForTimeout(1000); await shot('t0');
for(let k=1;k<9;k++){ const t=await page.evaluate(()=>{ const b=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&!b.disabled&&/Lancer|Tirer|Voir les rôles|Commencer|Continuer|C’est moi|J’ai vu|Suivant|Je cache|C’est parti|Retourner|Piocher|joueur suivant|J’ai lu|Je cache/.test(b.textContent)); if(b){ b.click(); return b.textContent.trim().slice(0,30); } const c=document.querySelector('.ro-c:not(.pris),.fp-c:not(.retourne)'); if(c){ c.click(); return 'carte'; } return null; }); console.log(k,t); if(!t) break; await page.waitForTimeout(/Lancer|Tirer/.test(t)?5000:900); await shot('t'+k); }
await page.goto('file:///home/claude/coq/index.html'); await page.waitForTimeout(800); await page.click('#bjouer').catch(()=>{}); await page.waitForTimeout(500);
await page.click('.onglet[data-vue="folklore"]').catch(()=>{}); await page.waitForTimeout(800); await page.evaluate(()=>{ const b=document.querySelector('[data-fen-fermer]'); if(b) b.click(); }); await page.waitForTimeout(500); await shot('partie'); fs.writeFileSync('/home/claude/tests/etat-folk.json',JSON.stringify(await page.evaluate(()=>Object.assign({},localStorage))));
const mt=await page.$('[data-table]'); if(mt){ await mt.click(); await page.waitForTimeout(1200); await shot('table'); }
console.log(err); await nav.close(); })();
