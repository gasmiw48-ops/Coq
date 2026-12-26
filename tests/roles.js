const {chromium}=require('/opt/npm-tools/node_modules/playwright');
const M=require('/home/claude/moteur.js');
(async()=>{ const nav=await chromium.launch(); const ctx=await nav.newContext({viewport:{width:390,height:844}});
await ctx.route(/supabase|unpkg|jsdelivr|fonts\.|cdnjs/,r=>r.abort());
const page=await ctx.newPage(); const errs=[]; page.on('pageerror',e=>errs.push(e.message));
const d=M.neuf(); ['Jazil','Momo','Samy','Hamza'].forEach((n,i)=>d.joueurs.push({id:'j'+i,nom:n,couleur:M.COULEURS[i]}));
await page.addInitScript(e=>{ if(!sessionStorage.getItem('i')){ sessionStorage.setItem('i',1); localStorage.setItem('coq:championnat:v2',e); localStorage.setItem('coq:remise-20261225','test'); localStorage.setItem('coq:menu3d','0'); localStorage.setItem('coq:rapide','1'); } },JSON.stringify(d));
await page.goto('file:///home/claude/coq/index.html'); await page.waitForTimeout(1200);
await page.click('#bjouer').catch(()=>{}); await page.waitForTimeout(500);
await page.click('#nav .onglet[data-vue="folklore"]'); await page.waitForTimeout(500);
await page.click('[data-tourner]'); await page.waitForTimeout(9000);
for(let i=0;i<6&&!(await page.$('[data-roles-on]'));i++){ const t=await page.evaluate(()=>{ const b=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&!b.disabled&&/Continuer|Suivant|Valider|Joueurs|C’est bon|Garder/.test(b.textContent)); if(b){b.click(); return b.textContent;} return null;}); console.log('clic',t); await page.waitForTimeout(1500); }
const b=await page.$('[data-roles-on]'); console.log('toggle présent',!!b);
if(b){ await b.scrollIntoViewIfNeeded(); await b.click(); await page.waitForTimeout(600);
 console.log('après clic', await page.evaluate(()=>{ const t=document.querySelector('[data-roles-on]'); return t&&t.className; }), await page.$$eval('.ro-puce',l=>l.length));
 const box=await (await page.$('[data-roles-on]')).boundingBox(); console.log(box);
 const top=await page.evaluate(()=>{ const t=document.querySelector('[data-roles-on]'); const r=t.getBoundingClientRect(); const e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2); return e&&(e.className||e.tagName); }); console.log('élément au point',top);
 await page.screenshot({path:'/home/claude/roles.png'}); }
console.log(errs); await nav.close(); })();
