// menu 3D : node mn3.js W H prefixe scenario theme heure
const {chromium}=require('/opt/npm-tools/node_modules/playwright'); const fs=require('fs');
const M=require('/home/claude/moteur.js');
const [W,H,pre,sc,theme,heure]=[+(process.argv[2]||390),+(process.argv[3]||844),process.argv[4]||'tel',process.argv[5]||'fixe',process.argv[6]||'aube',process.argv[7]||'0.15'];
(async()=>{ const nav=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const page=await (await nav.newContext({viewport:{width:W,height:H},deviceScaleFactor:W<700?2:1,hasTouch:W<700,isMobile:W<700})).newPage();
const err=[]; page.on('pageerror',e=>err.push(e.message)); page.on('console',m=>{ if(/error|warn/i.test(m.type())&&!/ERR_|net::|Failed to load/.test(m.text())) err.push(m.type()+': '+m.text().slice(0,900)); });
await page.route(/fonts\.|supabase/,r=>r.abort());
await page.route(/three(\.min)?\.js/,r=>r.fulfill({path:'/home/claude/coq/vendor/three.min.js',contentType:'text/javascript'}));
const d=M.neuf(); ['Jazil','Momo','Samy','Hamza','Wassim','Yanis'].forEach((x,i)=>d.joueurs.push({id:'j'+i,nom:x,couleur:M.COULEURS[i]}));
if(process.env.LIVE){ const c=M.prochainCreneau(d), p=c.partie; if(d.journees.indexOf(c.journee)<0) d.journees.push(c.journee); Object.assign(p,{live:true,joueurs:['j0','j1','j2','j3'],manches:[{scores:{j0:0,j1:12,j2:7,j3:20},coq:null},{scores:{j0:9,j1:0,j2:7,j3:11},coq:'j1'}]}); d.enCours={journeeId:c.journee.id,partieId:p.id}; }
await page.addInitScript(([e,t])=>{ if(!sessionStorage.getItem('i')){ sessionStorage.setItem('i',1); localStorage.clear(); localStorage.setItem('coq:championnat:v2',e); localStorage.setItem('coq:remise-20261225','t'); localStorage.setItem('coq:theme',t); localStorage.setItem('coq:theme-v2','1'); } window.__tb3Manuel=true; },[JSON.stringify(d),theme]);
await page.goto('file:///home/claude/coq/index.html'); await page.waitForTimeout(1200);
const pas=async(s,f)=>page.evaluate(([s,f])=>window.__MN3__.pas(s,f),[s,f||30]);
const photo=async k=>{ const t=Date.now(); await page.evaluate(()=>window.__MN3__.rendre()); fs.writeFileSync('/home/claude/sh/mn3-'+pre+'-'+k+'.png',await page.screenshot()); };
await require('/home/claude/tests/mn3-scn-'+sc+'.js')({page,pas,photo,heure:+heure,W,H});
console.log(pre,'erreurs',err.slice(0,5)); await nav.close(); })().catch(e=>{ console.log('ECHEC',e.message.slice(0,700)); process.exit(1); });
