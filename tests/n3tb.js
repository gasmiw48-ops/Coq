// mode table, nouvelle 3D (serveur http, attend le paquet de la table) : node n3tb.js W H prefixe scenario theme
const {chromium}=require('/opt/npm-tools/node_modules/playwright'); const fs=require('fs');
const M=require('/home/claude/moteur.js');
const [W,H,pre,sc,theme]=[+(process.argv[2]||1440),+(process.argv[3]||900),process.argv[4]||'pc',process.argv[5]||'base',process.argv[6]||'aube'];
(async()=>{ const nav=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const page=await (await nav.newContext({viewport:{width:W,height:H},deviceScaleFactor:+(process.env.DPR||1),hasTouch:W<900||H<=520})).newPage();
const err=[]; page.on('pageerror',e=>err.push(e.message)); page.on('console',m=>{ if(/error|warn/i.test(m.type())&&!/ERR_|net::|Failed to load|ReadPixels|deprecated with r150/.test(m.text())) err.push(m.type()+': '+m.text().slice(0,900)); });
await page.route(/fonts\.|supabase/,r=>r.abort());
await page.route(/three(\.min)?\.js/,r=>r.fulfill({path:'/home/claude/coq/vendor/three.min.js',contentType:'text/javascript'}));
const n=+(process.argv[7]||4), d=M.neuf(); ['Jazil','Momo','Samy','Hamza','Wass','Yanis','Nassim','Rayan'].slice(0,n).forEach((x,i)=>d.joueurs.push({id:'j'+i,nom:x,couleur:M.COULEURS[i]}));
await page.addInitScript(([e,t,dec])=>{ if(!sessionStorage.getItem('i')){ sessionStorage.setItem('i',1); localStorage.clear(); localStorage.setItem('coq:championnat:v2',e); localStorage.setItem('coq:remise-20261225','t'); localStorage.setItem('coq:menu3d','0'); localStorage.setItem('coq:theme',t); localStorage.setItem('coq:theme-v2','1'); localStorage.setItem('coq:rapide','1'); } if(dec) localStorage.setItem('coq:decor',dec); window.__tb3Manuel=true; },[JSON.stringify(d),theme,process.env.DECOR||'']);
await page.goto('http://127.0.0.1:'+(process.env.PORT||8123)+'/'); await page.waitForFunction(()=>window.__N3__&&window.__N3__.n3.tableOk,null,{timeout:30000}).catch(()=>console.log('table neuve absente')); await page.waitForTimeout(300); await page.click('#bjouer').catch(()=>{}); await page.waitForTimeout(500);
const pas=async(s,f)=>page.evaluate(([s,f])=>window.__TB3__.pas(s,f),[s,f||30]);
const photo=async k=>{ await page.evaluate(()=>window.__TB3__.rendre()); fs.writeFileSync('/home/claude/sh/n3tb-'+pre+'-'+k+'.png',await page.screenshot()); };
await page.evaluate(([s,n])=>window.__TB3__.essai(s,n),[sc,n]); await page.waitForTimeout(500);
await require('/home/claude/tests/tb3-scn-'+sc+'.js')({page,pas,photo});
console.log(pre,'erreurs',err.slice(0,5)); await nav.close(); })().catch(e=>{ console.log('ECHEC',e.message.slice(0,600)); process.exit(1); });
