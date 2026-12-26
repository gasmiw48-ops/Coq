module.exports=async({page,pas,photo})=>{
 await pas(3.2);
 await page.evaluate(()=>__TB3__.manche({j0:0,j1:45,j2:32,j3:27},'j0')); await pas(6);
 await page.evaluate(()=>__TB3__.manche({j0:22,j1:58,j2:0,j3:31},'j3')); await pas(3.0); await photo('0elim'); await pas(5); await photo('1mort');
 await page.evaluate(()=>__TB3__.manche({j0:0,j2:70,j3:44},'j0','j0')); await pas(9); await photo('2victoire');
};
