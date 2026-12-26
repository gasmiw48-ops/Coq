module.exports=async({page,pas,photo,heure})=>{
 await page.evaluate(()=>{ document.getElementById('splash').remove(); document.body.classList.remove('accueil'); });
 await page.addStyleTag({content:'#menu3d *{animation:none!important} .mn3-ok:focus-visible{outline:none!important}'});
 await page.evaluate(()=>window.__MN3__.ouvrir({vers:'partie'})); await page.evaluate(h=>window.__MN3__.heure(h),heure); await pas(2.2); await photo('v1');
 await page.evaluate(()=>window.__MN3__.pousser(1)); await pas(.42); await photo('v2'); await pas(1.5);
 await page.evaluate(()=>window.__MN3__.choisir('folklore')); await pas(.62); await photo('v3');
};
