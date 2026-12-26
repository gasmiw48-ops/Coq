module.exports=async({page,pas,photo,heure})=>{
 await page.evaluate(()=>{ document.getElementById('splash').remove(); document.body.classList.remove('accueil'); });
 await page.addStyleTag({content:'#menu3d *{animation:none!important}'});
 for(const k of ['partie','profils','reglages','libre']){
  const ok=await page.evaluate(k=>window.__MN3__.ouvrir({vers:k}),k); if(!ok) return console.log('pas ouvert');
  await page.evaluate(h=>window.__MN3__.heure(h),heure); await pas(2); await page.evaluate(k=>window.__MN3__.choisir(k),k); await pas(.55); await photo('x'+k+'1'); await pas(.3); await photo('x'+k+'2'); await pas(.6); await page.waitForTimeout(900);
  console.log(k,await page.evaluate(()=>document.querySelector('.tete h1').textContent+' | '+document.getElementById('menu3d').className));
 }
};
