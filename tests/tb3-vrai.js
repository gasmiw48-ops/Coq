// la vraie boucle (sans pas manuel) : toucher un joueur, noter en folklore et revenir, repli si trop lent, sans WebGL
const {chromium}=require('/opt/npm-tools/node_modules/playwright'); const M=require('/home/claude/moteur.js'); let f=0; const ok=(c,m)=>{console.log((c?'✓ ':'✗ ')+m);if(!c)f++;};
(async()=>{ for(const gl of [true,false]){ const nav=await chromium.launch({args:gl?['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']:['--disable-gpu','--disable-3d-apis','--disable-software-rasterizer']});
const page=await (await nav.newContext({viewport:{width:360,height:640}})).newPage(); const err=[]; page.on('pageerror',e=>err.push(e.message));
await page.route(/fonts\.|supabase/,r=>r.abort()); await page.route(/three(\.min)?\.js/,r=>r.fulfill({path:'/home/claude/coq/vendor/three.min.js',contentType:'text/javascript'}));
const d=M.neuf(); ['Jazil','Momo','Samy'].forEach((x,i)=>d.joueurs.push({id:'j'+i,nom:x,couleur:M.COULEURS[i]}));
await page.addInitScript(e=>{ if(!sessionStorage.getItem('i')){ sessionStorage.setItem('i',1); localStorage.setItem('coq:championnat:v2',e); localStorage.setItem('coq:remise-20261225','t'); localStorage.setItem('coq:menu3d','0'); } },JSON.stringify(d));
await page.goto('file:///home/claude/coq/index.html'); await page.waitForTimeout(1500); await page.click('#bjouer').catch(()=>{}); await page.waitForTimeout(500);
await page.evaluate(()=>__TB3__.folk(['derby'],{commence:'j1',distribue:'j2',note:'j0'})); await page.waitForTimeout(2500);
if(!gl){ ok(!(await page.$('.tb.ok3d'))&&await page.isVisible('.tb-grille'),'sans WebGL : la grille classique s’affiche'); ok(!(await page.$('[data-tb3-mode]')),'pas de bouton 3D inutile'); console.log(err); await nav.close(); continue; }
ok(await page.$('.tb.ok3d canvas'),'3D affichée'); const t0=await page.evaluate(()=>__TB3__.scene().temps); await page.waitForTimeout(4000); const t1=await page.evaluate(()=>{const s=__TB3__.scene(); return [s.temps,s.qual];}); ok(t1[0]>t0,'la boucle tourne ('+(t1[0]-t0).toFixed(1)+' s de scène en 4 s, qualité '+t1[1]+' en rendu logiciel)');
/* noter depuis la table, puis revenir */
await page.evaluate(()=>{ window.__s=__TB3__.scene(); }); await page.click('[data-tb-noter]'); await page.waitForTimeout(900);
const inp=await page.$$('[data-pts]'); ok(inp.length===3,'la feuille de manche s’ouvre'); const v=['25','0','13']; for(let i=0;i<inp.length;i++) await inp[i].fill(v[i]);
await page.evaluate(()=>{ const b=[...document.querySelectorAll('#modale button')].filter(b=>/Valider|Enregistrer/.test(b.textContent)).pop(); b.click(); }); await page.waitForTimeout(2500);
for(let k=0;k<3&&!(await page.$('#tb'));k++){ await page.evaluate(()=>{ const b=[...document.querySelectorAll('#modale button')].filter(b=>b.offsetParent&&/Continuer|Fermer|OK|✕|Suite/.test(b.textContent)).pop(); if(b) b.click(); }); await page.waitForTimeout(900); }
ok(await page.$('.tb.ok3d canvas'),'retour à la table après la manche'); ok(await page.evaluate(()=>window.__s===__TB3__.scene()),'la même scène reprend');
await page.waitForTimeout(6000); console.log(await page.evaluate(()=>{const s=__TB3__.scene(); return s.ordre.map(i=>s.cols[i].j.n+':'+s.cols[i].j.t).join(' ')}));
/* toucher une colonne */
const xy=await page.evaluate(()=>{ const s=__TB3__.scene(), c=s.cols[s.ordre[0]], v=c.G.position.clone(); v.y+=.8; v.z+=.5; v.project(s.cam); const r=s.canvas.getBoundingClientRect(); return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]; });
await page.mouse.click(xy[0],xy[1]); await page.waitForTimeout(900); ok(await page.$('#tb3fiche'),'toucher un joueur ouvre sa fiche : '+((await page.textContent('#tb3fiche').catch(()=>''))||'').slice(0,60)); await page.screenshot({path:'/home/claude/sh/tb3-fiche.png'});
await page.click('[data-tb3-ferme]').catch(()=>{}); ok(!(await page.$('#tb3fiche')),'fiche refermée');
/* panne en plein vol : on doit retomber sur la grille */
await page.evaluate(()=>{ __TB3__.scene().cam=null; }); await page.waitForTimeout(2500); if(await page.evaluate(()=>!!(window.__N3__&&__N3__.etat()==='lourd'))){ ok(await page.evaluate(()=>{ const s=__TB3__.scene(); return !!s&&!s.fini&&!s.neuf&&!!document.querySelector('.tb.ok3d'); }),'si la nouvelle 3D casse, l’ancienne prend le relais'); await page.evaluate(()=>{ __TB3__.scene().cam=null; }); await page.waitForTimeout(1800); } ok(!(await page.$('.tb.ok3d'))&&await page.isVisible('.tb-grille'),'si la 3D casse, la grille classique reprend');
console.log(err); await nav.close(); } console.log(f?'ÉCHECS '+f:'OK'); })();
