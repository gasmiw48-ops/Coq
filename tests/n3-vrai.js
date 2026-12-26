// parcours réel dans le menu 3D avec les nouveaux graphismes (servi en http ; __tb3Patient : l'ordinateur d'essai dessine lentement)
const {chromium}=require('/opt/npm-tools/node_modules/playwright'); const M=require('/home/claude/moteur.js'), http=require('http'), fs=require('fs'), path=require('path');
const srv=http.createServer((q,r)=>{ let u=decodeURIComponent(q.url.split('?')[0]); if(u==='/') u='/index.html'; const f=path.join('/home/claude/coq',u); if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200,{'content-type':{html:'text/html; charset=utf-8',js:'text/javascript',webp:'image/webp',png:'image/png'}[f.split('.').pop()]||'application/octet-stream'}); fs.createReadStream(f).pipe(r); });
let ko=0; const dire=(n,ok,x)=>{ if(!ok) ko++; console.log((ok?'✓ ':'✗ ')+n+(x!==undefined?' — '+x:'')); };
(async()=>{ await new Promise(o=>srv.listen(0,o)); const nav=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
async function ouvrir(o={}){
  const ctx=await nav.newContext({viewport:{width:o.w||240,height:o.h||430},deviceScaleFactor:1,serviceWorkers:'block'}); const page=await ctx.newPage(); page.err=[];
  page.on('pageerror',e=>page.err.push(e.message)); page.on('console',m=>{ if(m.type()==='error'&&!/ERR_|net::|Failed to load/.test(m.text())) page.err.push(m.text().slice(0,300)); });
  await page.route(/fonts\.|supabase/,r=>r.abort());
  await page.route(/three(\.min)?\.js/,async r=>{ if(o.lent) await new Promise(f=>setTimeout(f,o.lent)); r.fulfill({path:'/home/claude/coq/vendor/three.min.js',contentType:'text/javascript'}).catch(()=>{}); });
  const d=M.neuf(); ['Jazil','Momo','Samy','Wassim'].forEach((x,i)=>d.joueurs.push({id:'j'+i,nom:x,couleur:M.COULEURS[i]}));
  if(o.live){ const c=M.prochainCreneau(d), p=c.partie; if(d.journees.indexOf(c.journee)<0) d.journees.push(c.journee); Object.assign(p,{live:true,joueurs:['j0','j1','j2','j3'],manches:[{scores:{j0:0,j1:12,j2:7,j3:20},coq:null}]}); d.enCours={journeeId:c.journee.id,partieId:p.id}; }
  await page.addInitScript(([e,ls,webgl])=>{ window.__tb3Patient=true; if(!sessionStorage.getItem('i')){ sessionStorage.setItem('i',1); localStorage.clear(); localStorage.setItem('coq:championnat:v2',e); localStorage.setItem('coq:remise-20261225','t'); localStorage.setItem('coq:theme','aube'); localStorage.setItem('coq:theme-v2','1'); localStorage.setItem('coq:rapide','1'); Object.keys(ls).forEach(k=>localStorage.setItem(k,ls[k])); }
    if(!webgl){ const g=HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext=function(t){ return /webgl/.test(t)?null:g.apply(this,arguments); }; } },[JSON.stringify(d),o.ls||{},o.webgl!==false]);
  await page.goto('http://127.0.0.1:'+srv.address().port+'/'); await page.waitForTimeout(o.attente===undefined?2500:o.attente); return page;
}
const titre=p=>p.evaluate(()=>(document.querySelector('.tete h1')||{}).textContent), classe=p=>p.evaluate(()=>(document.getElementById('menu3d')||{className:'absent'}).className);
const jusqua=(p,f,a,t)=>p.waitForFunction(f,a,{timeout:t||90000,polling:200}).then(()=>true,()=>false);
const montre=p=>jusqua(p,()=>/montre/.test((document.getElementById('menu3d')||{}).className||'')&&!document.getElementById('splash'),null);
const parti=(p,t)=>jusqua(p,t=>(document.querySelector('.tete h1')||{}).textContent===t&&!/montre/.test(document.getElementById('menu3d').className),t);
/* 1. le parcours normal */
let p; if(process.argv[2]!=='court'){ p=await ouvrir();
await p.click('#bjouer'); dire('« Jouer » ouvre le menu 3D',await montre(p),await classe(p));
dire('ce sont bien les nouveaux graphismes',await p.evaluate(()=>!!(__MN3__.scene()||{}).neuf));
dire('le championnat est devant',await p.evaluate(()=>document.querySelector('.mn3-ok').textContent)==='Jouer le championnat');
await p.keyboard.press('ArrowRight'); dire('flèche droite : folklore devant',await jusqua(p,()=>document.querySelector('.mn3-ok').textContent==='Jouer en folklore'));
await p.waitForTimeout(2500);
const xy=await p.evaluate(()=>{ const s=__MN3__.scene(), c=s.cols.libre, v=c.G.position.clone(); v.y+=2; v.project(s.cam); const r=s.canvas.getBoundingClientRect(); return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]; });
await p.mouse.click(xy[0],xy[1]); dire('toucher une colonne du fond ouvre sa page',await parti(p,'Partie libre'),await titre(p));
dire('la page n’est plus bloquée',await p.evaluate(()=>!document.getElementById('app').inert&&!document.body.classList.contains('en-menu3d')));
await p.click('[data-accueil]'); dire('le bouton maison ramène au menu 3D',await montre(p));
dire('on revient sur la dernière colonne',await p.evaluate(()=>document.querySelector('.mn3-ok').textContent)==='Jouer une partie libre',await p.evaluate(()=>document.querySelector('.mn3-ok').textContent));
await p.click('#menu3d [data-tiroir]'); await p.waitForTimeout(500); dire('« Tout le menu » ouvre le menu latéral',await p.evaluate(()=>document.getElementById('tiroir').className==='ouvert'));
await p.click('#tiroir [data-ti-vue="stats"]'); dire('une page du menu latéral s’ouvre',await parti(p,'Statistiques'),await titre(p));
await p.click('[data-accueil]'); await montre(p); await p.click('[data-mn3-ligne]'); await p.waitForTimeout(900); dire('« Jouer en ligne » s’ouvre par-dessus',await p.evaluate(()=>{ const e=document.getElementById('enligne'); return !!e&&!e.hidden; }));
await p.evaluate(()=>{ const b=[...document.querySelectorAll('#enligne button')].find(x=>/quitter|retour|accueil|‹|✕/i.test(x.textContent+(x.getAttribute('aria-label')||''))); b&&b.click(); }); await p.waitForTimeout(600); dire('en le fermant on retrouve le menu 3D',await p.evaluate(()=>document.getElementById('enligne').hidden&&/montre/.test(document.getElementById('menu3d').className)));
await p.keyboard.press('Escape'); await p.waitForTimeout(700); dire('Échap : écran d’accueil',await p.evaluate(()=>!!document.getElementById('splash')&&!/montre/.test(document.getElementById('menu3d').className)));
await p.click('#bjouer'); await montre(p); await p.keyboard.press('4'); dire('touche 4 : réglages',await parti(p,'Réglages'),await titre(p));
await p.click('[data-menu3d-regler]'); await p.waitForTimeout(300); dire('réglage : menu 3D coupé, mémoire libérée',await p.evaluate(()=>localStorage.getItem('coq:menu3d')==='0'&&!__MN3__.scene()));
await p.click('[data-accueil]'); await p.waitForTimeout(700); await p.click('#bjouer'); await p.waitForTimeout(1600); dire('sans le menu 3D : menu classique',await titre(p)==='Menu',await titre(p));
dire('aucune erreur',!p.err.length,p.err.slice(0,3).join(' / ')||undefined); await p.context().close();
}
/* 2. une partie en cours */
p=await ouvrir({live:true}); await p.click('#bjouer'); await montre(p); dire('partie en cours : devant, avec « Reprendre »',await p.evaluate(()=>document.querySelector('.mn3-ok').textContent)==='Reprendre la partie',await p.evaluate(()=>document.querySelector('.mn3-info').textContent));
await p.focus('.mn3-ok'); await p.keyboard.press('Enter'); dire('Entrée ouvre la partie',await parti(p,'Partie')); dire('aucune erreur',!p.err.length,p.err.slice(0,3).join(' / ')||undefined); await p.context().close();
/* 3. pas de 3D sur l'appareil */
p=await ouvrir({webgl:false,live:true,attente:900}); await p.click('#bjouer'); await p.waitForTimeout(1700); dire('sans WebGL : la partie en cours s’ouvre comme avant',await titre(p)==='Partie',await titre(p)); dire('aucune erreur',!p.err.length,p.err.slice(0,3).join(' / ')||undefined); await p.context().close();
/* 4. réseau trop lent pour la 3D */
p=await ouvrir({lent:12000,attente:600}); await p.click('#bjouer'); await p.waitForTimeout(4600); dire('3D trop longue à charger : menu classique',await titre(p)==='Menu'&&await p.evaluate(()=>!document.getElementById('splash'))); dire('aucune erreur',!p.err.length,p.err.slice(0,3).join(' / ')||undefined); await p.context().close();
/* 5. mouvements réduits */
console.log(ko?ko+' PROBLEME(S)':'TOUT EST BON'); await nav.close(); srv.close(); })().catch(e=>{ console.log('ECHEC',e.message.slice(0,900)); process.exit(1); });
