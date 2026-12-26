// la roue et les machines en images : repos, tourne, arrêt, machine, trois tirages ; node nette.js W H prefixe
const {chromium}=require('/opt/npm-tools/node_modules/playwright'), fs=require('fs'), M=require('/home/claude/moteur.js');
const [W,H,pre]=[+(process.argv[2]||393),+(process.argv[3]||660),process.argv[4]||'tel'], tel=W<700;
(async()=>{ const nav=await chromium.launch(); const page=await (await nav.newContext({viewport:{width:W,height:H},deviceScaleFactor:tel?3:1,hasTouch:tel,isMobile:tel,serviceWorkers:'block'})).newPage(); const err=[]; page.on('pageerror',e=>err.push(e.message));
await page.route(/fonts\.|supabase/,r=>r.abort()); await page.route(/three(\.min)?\.js/,r=>r.abort());
const d=M.neuf(); ['Jazil','Momo','Samy','Hamza','Wassim','Yanis'].forEach((x,i)=>d.joueurs.push({id:'j'+i,nom:x,couleur:M.COULEURS[i]}));
await page.addInitScript(e=>{ if(!sessionStorage.getItem('i')){ sessionStorage.setItem('i',1); localStorage.clear(); localStorage.setItem('coq:championnat:v2',e); localStorage.setItem('coq:remise-20261225','t'); localStorage.setItem('coq:theme',(/th=(\w+)/.exec(location.search)||[])[1]||'aube'); localStorage.setItem('coq:theme-v2','1'); } },JSON.stringify(d));
await page.goto('http://127.0.0.1:8123/'+(process.env.TH?'?th='+process.env.TH:'')); await page.waitForTimeout(900); await page.evaluate(()=>{ const s=document.getElementById('splash'); if(s) s.remove(); document.body.classList.remove('accueil'); });
const ph=async k=>fs.writeFileSync('/home/claude/sh/nt-'+pre+'-'+k+'.png',await page.screenshot());
await page.click('[data-vue="folklore"]'); await page.waitForTimeout(900); await ph('repos');
console.log(await page.evaluate(()=>{ const r=q=>{ const e=document.querySelector(q); if(!e) return null; const b=e.getBoundingClientRect(); return [b.x,b.y,b.width,b.height].map(Math.round); }; return JSON.stringify({boite:r('#roueboite'),disque:r('#roue'),bouton:r('.btn-tourner'),img:[...document.querySelectorAll('#roueboite img')].map(i=>i.naturalWidth),deborde:document.documentElement.scrollWidth-innerWidth}); }));
await page.click('.btn-tourner'); await page.waitForTimeout(1500); await ph('tourne'); await page.waitForTimeout(3300); await ph('arret');
/* la machine arrive toute seule après la roue, ou au bouton */
await page.waitForSelector('.fen-tir .slot, .slot',{timeout:16000}).catch(()=>console.log('pas de machine')); await page.waitForTimeout(500); await ph('machine'); await page.waitForTimeout(1200); await ph('machine2'); await page.waitForTimeout(3600); await ph('machine3');
console.log(pre,'erreurs',err.slice(0,5)); await nav.close(); })().catch(e=>{ console.log('ECHEC',e.message.slice(0,600)); process.exit(1); });
