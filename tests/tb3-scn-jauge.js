module.exports=async({page,pas,photo})=>{
 const boum=async()=>{ for(let i=0;i<400;i++){ const b=await page.evaluate(()=>{ const s=__TB3__.scene(); __TB3__.pas(1/60,60); return s.boum?s.boum.t:-1; }); if(b>=0) return i/60; } return null; };
 const crise=async()=>{ for(let i=0;i<600;i++){ const b=await page.evaluate(()=>{ const s=__TB3__.scene(); __TB3__.pas(1/60,60); return Object.values(s.cols).some(c=>c.crise>0); }); if(b) return i/60; } return null; };
 await pas(3.4,60); await photo('0depart');
 await page.evaluate(()=>__TB3__.manche({j0:0,j1:35,j2:22,j3:41},'j0')); await pas(1.15,60); await photo('1monte'); await pas(5,60);
 await page.evaluate(()=>__TB3__.manche({j0:22,j1:54,j2:0,j3:31},'j3')); await pas(7,60); await photo('2chaud');
 await page.evaluate(()=>__TB3__.manche({j0:5,j1:25,j2:0,j3:4},'j2')); console.log('crise après',await crise()); await pas(.95,60); await photo('3crise');
 console.log('boum après',await boum()); await pas(.05,60); await photo('4boum'); await pas(.3,60); await photo('5boum'); await pas(.35,60); await photo('6boum'); await pas(.6,60); await photo('7boum'); await pas(5,60); await photo('8apres');
};
