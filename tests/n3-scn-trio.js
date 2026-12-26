// les trois tirages dans une seule machine
const fs=require('fs');
module.exports=async({page,heure,W})=>{ const ph=async k=>{ await page.evaluate(()=>window.__N3__.rendre()); fs.writeFileSync('/home/claude/sh/n3-trio-'+(W<700?'tel':'pc')+'-'+k+'.png',await page.screenshot()); };
 await page.evaluate(()=>{ document.getElementById('splash').remove(); document.body.classList.remove('accueil'); }); await page.waitForFunction(()=>window.__N3__.jeux(),null,{timeout:20000}); await page.click('[data-vue="folklore"]'); await page.waitForTimeout(300);
 await page.evaluate(()=>{ window.__FOLK__.reset(); window.__FOLK__.poser(['main5']); }); await page.waitForTimeout(300); await page.click('[data-folkstart]:not([data-sans-tirage])'); await page.waitForTimeout(700);
 console.log('trio',await page.evaluate(()=>{ const s=__N3__.scene(), b=document.querySelector('.mach3d'); return JSON.stringify({genre:s&&s.genre,r:b&&b.getBoundingClientRect(),h2:(document.querySelector('.fen-in h2')||{}).textContent}); }));
 await page.evaluate(h=>{ const s=__N3__.scene(); s.aube=s.aubeV=h; __N3__.pas(1); },heure); await ph('repos');
 await page.click('[data-lancer]'); await page.waitForTimeout(700); await page.evaluate(()=>__N3__.pas(.25)); await ph('tourne'); await page.waitForTimeout(3300); await page.evaluate(()=>__N3__.pas(.2)); await ph('fin1');
 await page.waitForFunction(()=>!document.querySelector('.slot.tourne'),null,{timeout:20000}); await page.waitForTimeout(700); await page.evaluate(()=>__N3__.pas(.5)); await ph('arret');
 console.log('noms affichés',await page.evaluate(()=>[...document.querySelectorAll('.t3 .sl-r')].map(x=>x.textContent).join(' | '))); };
