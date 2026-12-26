// quel élément bloque les onglets après avoir touché les boutons du folklore ?
const {chromium}=require('/opt/npm-tools/node_modules/playwright'); const M=require('/home/claude/moteur.js');
(async()=>{ const nav=await chromium.launch(); const page=await (await nav.newContext({viewport:{width:390,height:844}})).newPage();
const err=[]; page.on('pageerror',e=>err.push(e.message)); await page.route(/fonts\.|supabase|three/,r=>r.abort());
const d=M.neuf(); ['Jazil','Momo','Samy','Hamza'].forEach((x,i)=>d.joueurs.push({id:'j'+i,nom:x,couleur:M.COULEURS[i]}));
await page.addInitScript(e=>{ if(!sessionStorage.getItem('i')){ sessionStorage.setItem('i',1); localStorage.clear(); localStorage.setItem('coq:championnat:v2',e); localStorage.setItem('coq:remise-20261225','t'); localStorage.setItem('coq:menu3d','0'); localStorage.setItem('coq:rapide','1'); localStorage.setItem('coq:theme-v2','1'); } },JSON.stringify(d));
await page.goto('file:///home/claude/coq/index.html'); await page.waitForTimeout(1200); await page.click('#bjouer').catch(()=>{}); await page.waitForTimeout(400);
await page.click('#nav .onglet[data-vue="folklore"]'); await page.waitForTimeout(500);
const qui=()=>page.evaluate(()=>{ const o=document.querySelector('#nav .onglet[data-vue="libre"]').getBoundingClientRect(), e=document.elementFromPoint(o.left+o.width/2,o.top+o.height/2); const c=e.closest('[id],[class]'); return (e.tagName+'#'+e.id+'.'+(e.className.baseVal!==undefined?e.className.baseVal:e.className)).slice(0,90)+' < '+(e.closest('.fen-tir,.ov,#tb,#nav')||{id:'-'}).id; });
console.log('départ',await qui());
const btns=await page.evaluate(()=>[...document.querySelectorAll('#app button')].filter(b=>b.offsetParent&&!b.disabled&&!b.hasAttribute('data-accueil')).map((b,i)=>{ b.setAttribute('data-au',i); return i+':'+b.textContent.trim().slice(0,28); }));
console.log(btns.join(' | '));
for(let i=0;i<Math.min(btns.length,16);i++){ const b=await page.$('[data-au="'+i+'"]'); if(!b){ console.log(i,'disparu'); continue; } await b.click({timeout:1000}).catch(e=>console.log(i,'pas cliquable')); await page.waitForTimeout(250); const ouvert=await qui(); await page.keyboard.press('Escape'); await page.waitForTimeout(420); console.log(i,btns[i],'→',ouvert,'| après Échap :',await qui()); }
console.log('erreurs',err); await nav.close(); })().catch(e=>{ console.log('ECHEC',e.message.slice(0,500)); process.exit(1); });
