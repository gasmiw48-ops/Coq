/* des scores qui arrivent coup sur coup : le chiffre 3D doit toujours finir égal à la partie */
module.exports=async({page,pas,photo})=>{
 const juste=async nom=>{ const r=await page.evaluate(()=>{ const s=__TB3__.scene(); return Object.values(s.cols).map(c=>[c.j.n,c.j.t,Number(c.affiche),c.vise,!!c.j.h,!!c.mort]); }); const faux=r.filter(x=>x[1]!==x[2]||x[4]!==x[5]); console.log((faux.length?'✗ ':'✓ ')+nom+' : '+r.map(x=>x[0]+' '+x[2]+(x[5]?' éliminé':'')).join(', ')+(faux.length?'  FAUX '+JSON.stringify(faux):'')); };
 await page.evaluate(()=>__TB3__.manche({j0:0,j1:33,j2:1,j3:18},'j0')); await pas(9,60); await juste('score arrivé dès l’ouverture');
 await page.evaluate(()=>__TB3__.manche({j0:5,j1:0,j2:12,j3:9},'j1')); await pas(.3,60); await page.evaluate(()=>__TB3__.manche({j0:0,j1:7,j2:3,j3:21},'j0')); await pas(10,60); await juste('deux manches en 0,3 s');
 await page.evaluate(()=>__TB3__.annule()); await pas(.2,60); await page.evaluate(()=>__TB3__.manche({j0:2,j1:0,j2:30,j3:4},'j1')); await pas(10,60); await juste('annulée puis renotée aussitôt');
 await page.evaluate(()=>__TB3__.manche({j0:2,j1:0,j2:70,j3:4},'j1')); await pas(.5,60); await page.evaluate(()=>__TB3__.annule()); await pas(12,60); await juste('élimination annulée pendant l’animation');
 await page.evaluate(()=>__TB3__.manche({j0:2,j1:0,j2:70,j3:4},'j1')); await pas(14,60); await juste('élimination');
};
