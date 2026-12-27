// après une partie : le salon montre « On enchaîne », puis le dernier tableau annonce le bonus
const fs=require('fs');
module.exports=async({page})=>{ const ph=async k=>fs.writeFileSync('/home/claude/sh/sa-sui-'+k+'.png',await page.screenshot()), voir=s=>page.evaluate(s=>{ const x=document.querySelector(s); if(x) x.scrollIntoView({block:'center'}); return !!x; },s);
 await page.evaluate(()=>{ __salle.dormir(); __salle.mettre(e=>{ e.suite={id:'robot1',serie:1,fin:Date.now()}; e.phase='salon'; }); }); await page.waitForTimeout(500); console.log('bloc',await voir('.es-suite')); await ph('s1');
 await page.evaluate(()=>document.querySelector('[data-el-suite]').click()); await page.waitForTimeout(400); await voir('.es-suite'); await ph('s2'); console.log(await page.evaluate(()=>JSON.stringify({suite:__salle.el().etat.regles.suite,t:document.querySelector('.es-suite').textContent})));
 await page.evaluate(()=>__salle.mettre(e=>{ e.suite=null; })); await page.waitForTimeout(300); console.log('sort',await voir('.es-sort')); await ph('s3'); };
