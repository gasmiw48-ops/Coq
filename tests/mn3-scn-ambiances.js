module.exports=async({page,pas,photo})=>{
 await page.evaluate(()=>{ document.getElementById('splash').remove(); document.body.classList.remove('accueil'); });
 const ok=await page.evaluate(()=>window.__MN3__.ouvrir({})); if(!ok) return console.log('pas ouvert');
 await page.waitForTimeout(500);
 for(const [h,k] of [[.6,'aube'],[.95,'jour']]){ await page.evaluate(h=>window.__MN3__.heure(h),h); await pas(1); await photo(k); }
 await page.evaluate(()=>window.__MN3__.pousser(1)); await pas(.35); await photo('tourne'); await pas(1.4); await photo('folklore');
};
