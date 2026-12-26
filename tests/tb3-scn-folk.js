module.exports=async({page,pas,photo})=>{
 await page.evaluate(()=>{ __TB3__.folk(['valse','derby','etoilefilante','sept'],{commence:'j1',distribue:'j2',note:'j0'}); }); await page.waitForTimeout(400);
 await pas(4.6); await photo('0reveal'); await pas(6); await photo('1pose');
 await page.evaluate(()=>__TB3__.manche({j0:12,j1:0,j2:32,j3:27},'j1')); await pas(7); await photo('2joue');
 await page.evaluate(()=>{ __TB3__.touche('j2'); }); await page.mouse.move(10,10); await pas(3); await photo('3focus');
};
