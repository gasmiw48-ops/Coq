const {chromium}=require('/opt/npm-tools/node_modules/playwright');
const M=require('/home/claude/moteur.js'); const fs=require('fs');
(async()=>{ const nav=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const ctx=await nav.newContext({viewport:{width:390,height:844}});
await ctx.route(/fonts\.|supabase|cdnjs|unpkg/,r=>r.abort());
await ctx.route(/three(\.min)?\.js/,r=>r.fulfill({path:'/home/claude/coq/vendor/three.min.js',contentType:'text/javascript'}));
const page=await ctx.newPage(); const errs=[];
page.on('pageerror',e=>errs.push('[JS] '+e.message+' @ '+(e.stack||'').split('\n')[1]));
const d=M.neuf(); ['Jazil','Momo','Samy','Hamza'].forEach((n,i)=>d.joueurs.push({id:'j'+i,nom:n,couleur:M.COULEURS[i]}));
await page.addInitScript(e=>{ if(!localStorage.getItem('coq:championnat:v2')) localStorage.setItem('coq:championnat:v2',e)},JSON.stringify(d));
await page.goto('file:///home/claude/coq/index.html'); await page.waitForTimeout(1200);
await page.click('#bjouer'); await page.waitForTimeout(700);
const boutons=async()=>page.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&!b.disabled).map(b=>b.textContent.trim().replace(/\s+/g,' ').slice(0,28)).filter(Boolean));
const cliquerTexte=async(re)=>{ const ok=await page.evaluate(src=>{ const re=new RegExp(src,'i'); const b=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&!b.disabled&&re.test(b.textContent)); if(b){ b.click(); return true; } return false; },re); await page.waitForTimeout(500); return ok; };
const noterManche=async(sc)=>{
  if(!(await page.$('[data-pts]'))){ if(!(await cliquerTexte('Noter la manche'))) return false; }
  for(const id in sc) if(await page.$('[data-pts="'+id+'"]')) await page.fill('[data-pts="'+id+'"]',String(sc[id]));
  const ok=await page.$('[data-ok-manche],[data-ok-folk]'); if(!ok) return false; await ok.click(); await page.waitForTimeout(600); return true; };
// --- championnat : une journée de 2 parties
await page.click('#nav .onglet[data-vue="menu"]'); await page.waitForTimeout(300);
await page.click('[data-menu="partie"]').catch(()=>{}); await page.waitForTimeout(500);
await cliquerTexte('^Tout le monde$'); await page.waitForTimeout(400);
let tours=0, notes=0; const journal=[];
while(tours++<40){
  const fini=await page.evaluate(()=>/Journée terminée|journée est finie|Bilan de la journée|remporte la journée|gagne la journée/i.test(document.body.innerText));
  if(fini){ journal.push('FIN'); break; }
  const aNoter=await page.evaluate(()=>!!document.querySelector('[data-pts]')||[...document.querySelectorAll('button')].some(b=>b.offsetParent&&!b.disabled&&/Noter la manche/.test(b.textContent)));
  if(aNoter){ const sc={}; ['j0','j1','j2','j3'].forEach((id,i)=>sc[id]=[0,25,30,35][(i+notes)%4]); if(await noterManche(sc)){ notes++; journal.push('manche'); continue; } }
  const t=await page.evaluate(()=>{ const re=/Tirer|Lancer|Démarrer|Commencer|Continuer|Partie 2|C’est parti|Jouer la partie|Suivant|Voir les rôles|On y va|Valider les rôles|Enregistrer au championnat|Partie suivante|Clore|Terminer la journée/i; const b=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&!b.disabled&&re.test(b.textContent)&&!/Accueil/.test(b.textContent)); if(b){ const t=b.textContent.trim().slice(0,30); b.click(); return t; } return null; });
  if(!t){ journal.push('BLOQUÉ: '+(await boutons()).slice(0,14).join(' | ')); break; }
  journal.push(t); await page.waitForTimeout(/Tirer|tirage/i.test(t)?6000:700);
}

for(const [v,f] of [['stats','v-stats'],['reglages','v-regl'],['folklore','v-folk']]){
 await page.click('#nav .onglet[data-vue="menu"]').catch(()=>{}); await page.waitForTimeout(300);
 await page.evaluate(v=>{ const b=document.querySelector('[data-menu="'+v+'"],[data-vue="'+v+'"]'); if(b) b.click(); },v); await page.waitForTimeout(900);
 if(v==='reglages'){ const e=await page.$('.bkp-k'); if(e) await e.scrollIntoViewIfNeeded(); }
 fs.writeFileSync('/home/claude/'+f+'.png', await page.screenshot()); }
console.log('ok');
fs.writeFileSync('/home/claude/flux-ch.png', await page.screenshot());
console.log('fin championnat après', tours, 'tours ; erreurs', errs);
fs.writeFileSync('/home/claude/etat-apres-champ.json', await page.evaluate(()=>localStorage.getItem('coq:championnat:v2')));
await nav.close(); })();
