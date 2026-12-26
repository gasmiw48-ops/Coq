// nouvelle 3D : node n3.js W H prefixe scenario heure ; sert le dépôt sur un vrai petit serveur (les fichiers 3d/ se chargent en http)
const {chromium}=require('/opt/npm-tools/node_modules/playwright'), fs=require('fs'), http=require('http'), path=require('path'), M=require('/home/claude/moteur.js');
const [W,H,pre,sc,heure]=[+(process.argv[2]||393),+(process.argv[3]||852),process.argv[4]||'tel',process.argv[5]||'fixe',+(process.argv[6]||'0.95')], DPR=+(process.env.DPR||(W<700?2:1));
const R='/home/claude/coq', T={html:'text/html; charset=utf-8',js:'text/javascript',webp:'image/webp',png:'image/png',bin:'application/octet-stream',json:'application/json',css:'text/css'};
const srv=http.createServer((q,r)=>{ let u=decodeURIComponent(q.url.split('?')[0]); if(u==='/') u='/index.html'; const f=path.join(R,u); if(!f.startsWith(R)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200,{'content-type':T[f.split('.').pop()]||'application/octet-stream'}); fs.createReadStream(f).pipe(r); });
(async()=>{ await new Promise(o=>srv.listen(0,o)); const base='http://127.0.0.1:'+srv.address().port;
const nav=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const page=await (await nav.newContext({viewport:{width:W,height:H},deviceScaleFactor:DPR,hasTouch:W<700,isMobile:W<700,serviceWorkers:'block'})).newPage();
const err=[]; page.on('pageerror',e=>err.push(e.message)); page.on('console',m=>{ const t=m.text(); if((/error|warn/i.test(m.type())||/nouvelle 3D|menu 3D/.test(t))&&!/ERR_|net::|Failed to load|deprecated with r150/.test(t)) err.push(m.type()+': '+t.slice(0,2600)); });
await page.route(/fonts\.|supabase/,r=>r.abort()); await page.route(/three(\.min)?\.js/,r=>r.fulfill({path:R+'/vendor/three.min.js',contentType:'text/javascript'}));
const d=M.neuf(); ['Jazil','Momo','Samy','Hamza','Wassim','Yanis'].forEach((x,i)=>d.joueurs.push({id:'j'+i,nom:x,couleur:M.COULEURS[i]}));
if(process.env.LIVE){ const c=M.prochainCreneau(d), p=c.partie; if(d.journees.indexOf(c.journee)<0) d.journees.push(c.journee); Object.assign(p,{live:true,joueurs:['j0','j1','j2','j3'],manches:[{scores:{j0:0,j1:12,j2:7,j3:20},coq:null},{scores:{j0:9,j1:0,j2:7,j3:11},coq:'j1'}]}); d.enCours={journeeId:c.journee.id,partieId:p.id}; }
await page.addInitScript(([e,v])=>{ if(!sessionStorage.getItem('i')){ sessionStorage.setItem('i',1); localStorage.clear(); localStorage.setItem('coq:championnat:v2',e); localStorage.setItem('coq:remise-20261225','t'); localStorage.setItem('coq:theme','aube'); localStorage.setItem('coq:theme-v2','1'); if(v) localStorage.setItem('coq:3dneuve','0'); } window.__tb3Manuel=true; },[JSON.stringify(d),process.env.VIEUX||'']);
await page.goto(base+'/'); await page.waitForFunction(()=>window.__N3__&&(window.__N3__.etat()==='ok'||window.__N3__.etat()==='non')&&window.THREE,null,{timeout:30000}).catch(()=>console.log('la nouvelle 3D ne répond pas')); console.log('nouvelle 3D :',await page.evaluate(()=>window.__N3__&&window.__N3__.etat()));
const pas=async(s,f)=>page.evaluate(([s,f])=>window.__MN3__.pas(s,f),[s,f||30]);
const photo=async k=>{ await page.evaluate(()=>window.__MN3__.rendre()); fs.writeFileSync('/home/claude/sh/n3-'+pre+'-'+k+'.png',await page.screenshot()); };
await require('/home/claude/tests/n3-scn-'+sc+'.js')({page,pas,photo,heure,W,H,base});
console.log(pre,'erreurs',err.slice(0,6)); await nav.close(); srv.close(); })().catch(e=>{ console.log('ECHEC',e.message.slice(0,900)); process.exit(1); });
