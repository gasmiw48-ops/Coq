module.exports=async({page,pas,photo,heure})=>{
 await page.evaluate(()=>{ document.getElementById('splash').remove(); document.body.classList.remove('accueil'); });
 const t=Date.now(); const ok=await page.evaluate(()=>window.__MN3__.ouvrir({})); console.log('ouvert',ok,Date.now()-t,'ms');
 if(!ok) return; await page.evaluate(h=>window.__MN3__.heure(h),heure);
 await page.waitForTimeout(600); await pas(1.6); await photo('fixe'+heure);
};
