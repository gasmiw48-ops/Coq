// la roue du folklore : au repos, en pleine rotation, à l'arrêt
const fs=require('fs');
module.exports=async({page,heure,W})=>{ const ph=async k=>{ await page.evaluate(()=>window.__N3__.rendre()); fs.writeFileSync('/home/claude/sh/n3-roue-'+(W<700?'tel':'pc')+'-'+k+'.png',await page.screenshot()); };
 await page.evaluate(()=>{ document.getElementById('splash').remove(); document.body.classList.remove('accueil'); }); await page.waitForFunction(()=>window.__N3__.jeux(),null,{timeout:20000}); await page.click('[data-vue="folklore"]'); await page.waitForTimeout(300);
 console.log('scène',await page.evaluate(()=>{ const s=__N3__.scene(); return JSON.stringify({jeu:!!(s&&s.jeu),classe:document.getElementById('roueboite').className,body:document.body.className,r:document.getElementById('roueboite').getBoundingClientRect()}); }));
 await page.evaluate(h=>{ const s=__N3__.scene(); s.aube=s.aubeV=h; },heure); await page.evaluate(()=>window.__N3__.pas(1)); await ph('repos');
 console.log(await page.evaluate(()=>{ const i=__N3__.scene().r.info; return JSON.stringify({geo:i.memory.geometries,tex:i.memory.textures,prog:i.programs.length}); }));
 await page.evaluate(()=>{ const s=__N3__.scene(); s.boite.classList.add('elance'); for(let i=0;i<30;i++){ window.__n3Ang=(window.__n3Ang||0)+.28; __N3__.pas(1/30); } }); await ph('tourne');
 await page.evaluate(()=>{ const s=__N3__.scene(); for(let i=0;i<30;i++){ window.__n3Ang+=.28*(1-i/30)*.6; __N3__.pas(1/30); } s.boite.classList.remove('elance'); s.boite.classList.add('secoue'); __N3__.pas(.45); }); await ph('arret'); };
