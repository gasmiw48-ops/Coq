module.exports=async({page,pas,photo})=>{
 await pas(3); const ids=await page.evaluate(()=>__TB3__.p.joueurs); const f=(a)=>{ const o={}; ids.forEach((id,i)=>o[id]=a[i%a.length]); return o; };
 await page.evaluate(o=>__TB3__.manche(o,'j1'),f([12,0,34,8,22,45,17,51])); await pas(8); 
 await page.evaluate(o=>__TB3__.manche(o,'j0'),f([0,24,30,18,26,41,7,19])); await pas(9); await photo('un');
 console.log(await page.evaluate(()=>{ const s=__TB3__.scene(); s.r.info.autoReset=false; s.r.info.reset(); __TB3__.rendre(); return JSON.stringify(s.r.info.render)+' rangs '+s.rangs; }));
};
