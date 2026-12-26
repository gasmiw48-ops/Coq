// vol, folie, explosion, œuf, éclosion : une photo de chaque moment
module.exports=async({page,pas,photo,heure})=>{ await page.evaluate(()=>{ document.getElementById('splash').remove(); document.body.classList.remove('accueil'); }); await page.addStyleTag({content:'#menu3d *{animation:none!important}'});
 await page.evaluate(()=>window.__MN3__.ouvrir({})); await page.evaluate(h=>window.__MN3__.heure(h),heure); await pas(3);
 await page.evaluate(()=>window.__MN3__.pousser(1)); await pas(.55); await photo('vol1'); await pas(.2); await photo('vol2'); await pas(3); await photo('pose');
 for(let i=0;i<8;i++){ await page.evaluate(()=>window.__MN3__.pousser(1)); await pas(.4); } await pas(.9); await photo('fou1'); await pas(.7); await photo('fou2'); await pas(1.75); await photo('boum'); await pas(1.6); await photo('oeuf'); await pas(2.6); await photo('eclot'); await pas(3); await photo('neuf'); };
