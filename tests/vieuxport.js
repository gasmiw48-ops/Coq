// Vieux-Port : un pêcheur est tiré au sort avant chaque manche
const {chromium}=require('/opt/npm-tools/node_modules/playwright'); const M=require('/home/claude/moteur.js');
(async()=>{ const nav=await chromium.launch(); const page=await (await nav.newContext({viewport:{width:390,height:844}})).newPage();
const err=[]; page.on('pageerror',e=>err.push(e.message)); await page.route(/fonts\.|supabase|three/,r=>r.abort());
const d=M.neuf(); ['Jazil','Momo','Samy','Hamza'].forEach((x,i)=>d.joueurs.push({id:'j'+i,nom:x,couleur:M.COULEURS[i]}));
d.perso=[{cle:'pmaison1',cat:'partie',emo:'🌭',nom:'La merguez',court:'Un joueur sert la table',regle:'Le désigné sert la table.',desig:true,c:'#E8483A',actif:true}];
d.folklore=Object.assign(d.folklore||{},{});
await page.addInitScript(e=>{ if(!sessionStorage.getItem('i')){ sessionStorage.setItem('i',1); localStorage.clear(); localStorage.setItem('coq:championnat:v2',e); localStorage.setItem('coq:remise-20261225','t'); localStorage.setItem('coq:menu3d','0'); localStorage.setItem('coq:rapide','1'); localStorage.setItem('coq:theme-v2','1'); } window.__tb3Manuel=true; },JSON.stringify(d));
await page.goto('file:///home/claude/coq/index.html'); await page.waitForTimeout(1200); await page.click('#bjouer').catch(()=>{}); await page.waitForTimeout(400);
await page.evaluate(()=>{ __TB3__.folk(['vieuxport','pmaison1'],null); }); await page.waitForTimeout(400);
await page.evaluate(()=>{ const b=[...document.querySelectorAll('.tb button')].find(x=>/✕/.test(x.textContent)); if(b) b.click(); }); await page.waitForTimeout(500);
const txt=async()=>page.evaluate(()=>{ const f=document.querySelector('.fen-tir'); return f?f.innerText.replace(/\s+/g,' ').slice(0,420):'(pas de fenêtre) '+document.querySelector('#app').innerText.replace(/\s+/g,' ').slice(0,500); });
if(!await page.$('.fen-tir')) { await page.evaluate(()=>{ const b=[...document.querySelectorAll('#app button, #app [role=button], #app .acc-c, #app div')].filter(x=>/Reprendre/.test(x.textContent)).pop(); if(b) b.click(); }); await page.waitForTimeout(600); }
console.log('1.',await txt()); await page.screenshot({path:'/home/claude/sh/vp1.png'});
let g=0; for(let k=0;k<4&&await page.$('[data-tir-lancer]');k++){ await page.click('[data-tir-lancer]'); await page.waitForTimeout(3600); g++; if(k===0) await page.screenshot({path:'/home/claude/sh/vp2.png'}); }
console.log('tirages faits',g); console.log('2.',await page.evaluate(()=>[...document.querySelectorAll('.tr-chip')].map(x=>x.innerText.replace(/\s+/g,' ')).join(' || ')));
await page.screenshot({path:'/home/claude/sh/vp3.png'});
console.log('erreurs',err); await nav.close(); })().catch(e=>{ console.log('ECHEC',e.message.slice(0,500)); process.exit(1); });
