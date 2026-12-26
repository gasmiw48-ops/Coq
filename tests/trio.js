const {chromium}=require('/opt/npm-tools/node_modules/playwright'); const fs=require('fs');
(async()=>{ const nav=await chromium.launch(); const page=await (await nav.newContext({viewport:{width:390,height:844}})).newPage();
const err=[]; page.on('pageerror',e=>err.push(e.message));
await page.route(/three|fonts\.|jsdelivr|cdnjs|supabase/,r=>r.abort());
const d=fs.readFileSync('/home/claude/tests/donnees-saison.json','utf8');
await page.addInitScript(e=>{ if(!sessionStorage.getItem('i')){ sessionStorage.setItem('i',1); localStorage.clear(); localStorage.setItem('coq:championnat:v2',e); localStorage.setItem('coq:remise-20261225','t'); localStorage.setItem('coq:menu3d','0'); localStorage.setItem('coq:rapide','1'); } },d);
await page.goto('file:///home/claude/coq/index.html'); await page.waitForTimeout(900); await page.click('#bjouer').catch(()=>{}); await page.waitForTimeout(400);
// 11 pouvoirs maison
await page.click('#nav .onglet[data-vue="folklore"]'); await page.waitForTimeout(500);
const nb0=await page.$$eval('.roue-svg path, .roue-svg g[data-i]',l=>l.length).catch(()=>0);
await page.click('[data-perso-ouvrir]'); await page.waitForTimeout(300);
await page.click('[data-perso-nouveau]'); await page.fill('#ps-emo','🌶️'); await page.fill('#ps-nom','La merguez'); await page.fill('#ps-court','Le 8 vaut 0'); await page.fill('#ps-regle','Pour toute la partie, les 8 valent 0 au décompte.');
await page.click('[data-perso-garder]'); await page.waitForTimeout(300);
await page.click('[data-perso-nouveau]'); await page.fill('#ps-nom','Le serveur'); await page.fill('#ps-regle','Le désigné sert le thé à toute la table.'); await page.click('[data-perso-cat="manche"]'); await page.check('#ps-desig'); await page.click('[data-perso-garder]'); await page.waitForTimeout(300);
await page.screenshot({path:'/home/claude/sh/t-perso.png'});
console.log('pouvoirs maison', await page.$$eval('.ps-l b',l=>l.map(x=>x.textContent)));
await page.click('[data-perso-fermer]'); await page.waitForTimeout(400);
console.log('bouton', await page.textContent('[data-perso-ouvrir] small'));
const guide=await page.evaluate(()=>document.body.innerHTML.includes('La merguez')); console.log('dans la page', guide);
// 10 arbitre : aller sur une partie de championnat
await page.click('#nav .onglet[data-vue="menu"]'); await page.waitForTimeout(300); await page.click('[data-menu="partie"]').catch(()=>{}); await page.waitForTimeout(1500);
console.log('fab', !!(await page.$('[data-arb-ouvrir]')));
if(await page.$('[data-arb-ouvrir]')){ await page.click('[data-arb-ouvrir]'); await page.waitForTimeout(300); await page.click('[data-arb-s="10"]'); await page.click('[data-arb-go]'); await page.waitForTimeout(2200);
  console.log('chrono', await page.textContent('#arb-n')); await page.click('.arb-d summary'); await page.screenshot({path:'/home/claude/sh/t-arb.png'}); await page.click('[data-arb-fermer]'); }
// 9 saison
await page.click('#nav .onglet[data-vue="classement"]'); await page.waitForTimeout(500);
await page.click('[data-sa-edit]'); await page.fill('#sa-fin','2027-02-28'); await page.click('[data-sa-garder]'); await page.waitForTimeout(300);
console.log('bannière', (await page.textContent('.sa-b')).replace(/\s+/g,' '));
await page.click('[data-sa-ceremonie]'); await page.waitForTimeout(5200); await page.screenshot({path:'/home/claude/sh/t-cer.png'});
await page.click('[data-cer-suite]'); await page.click('[data-cer-suite]'); await page.waitForTimeout(800);
console.log('après', await page.evaluate(()=>{ const d=JSON.parse(localStorage.getItem('coq:championnat:v2')); return {nom:d.nom,saison:d.saison,joueurs:d.joueurs.length,parties:d.journees.length,perso:(d.perso||[]).length}; }));
console.log('palmarès', await page.evaluate(()=>!!document.querySelector('.sa-p')));
console.log('erreurs',err); await nav.close(); })();
