// tour du menu : posé, de nuit, en vol, sur une autre colonne, qui s'ouvre
module.exports=async({page,pas,photo,heure,W})=>{ await page.evaluate(()=>{ document.getElementById('splash').remove(); document.body.classList.remove('accueil'); }); await page.addStyleTag({content:'#menu3d *{animation:none!important}'});
 await page.evaluate(()=>window.__MN3__.ouvrir({})); await page.evaluate(h=>window.__MN3__.heure(h),heure); await pas(3); await photo('a');
 await page.evaluate(()=>window.__MN3__.pousser(1)); await pas(.62); await photo('b'); await pas(.25); await photo('c'); await pas(2); await photo('d');
 await page.evaluate(()=>window.__MN3__.heure(.05)); await pas(.5); await photo('nuit'); await page.evaluate(()=>window.__MN3__.heure(.5)); await pas(.5); await photo('aube'); };
