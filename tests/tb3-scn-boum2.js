module.exports=async({page,pas,photo})=>{
 const jusque=async f=>{ for(let i=0;i<700;i++){ const b=await page.evaluate(f=>{ __TB3__.pas(1/60,60); const s=__TB3__.scene(); return f==='boum'?!!s.boum:Object.values(s.cols).some(c=>c.crise>0); },f); if(b) return (i/60).toFixed(2); } return 'jamais'; };
 await pas(3.4,60); await page.evaluate(()=>__TB3__.manche({j0:0,j1:55,j2:62,j3:41},'j0')); await pas(6,60); await photo('0avant');
 await page.evaluate(()=>__TB3__.manche({j0:22,j1:54,j2:51,j3:31},'j2')); console.log('crise',await jusque('crise')); await pas(1.1,60); await photo('1crise'); console.log('boum',await jusque('boum')); await pas(.12,60); await photo('2boum'); await pas(.45,60); await photo('3boum'); 
 const n=()=>page.evaluate(()=>Object.values(__TB3__.scene().cols).map(c=>c.j.n+':'+(c.mort?'mort':'vivant')+':'+c.affiche+':'+c.niv.toFixed(2)).join(' '));
 await pas(8,60); await photo('4apres'); console.log(await n());
 await page.evaluate(()=>__TB3__.annule()); await pas(6,60); await photo('5annule'); console.log('annulé →',await n());
 await page.evaluate(()=>__TB3__.manche({j0:22,j1:54,j2:51,j3:31},'j2')); await pas(9,60); await page.click('[data-tb3-mode]'); await page.waitForTimeout(200); await page.click('[data-tb3-mode]'); await page.waitForTimeout(400); await pas(2,60); console.log('rouvert →',await n(), 'boum rejoué :',await page.evaluate(()=>!!__TB3__.scene().boum)); await photo('6rouvert');
 await page.evaluate(()=>__TB3__.manche({j0:12,j3:51},'j0','j0')); await pas(13,60); await photo('7victoire'); console.log(await n());
};
