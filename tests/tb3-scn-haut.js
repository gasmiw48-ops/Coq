/* la partie de la photo : chaos total, 5 pouvoirs, un joueur désigné, écran bloqué en Freeze */
module.exports=async({page,pas,photo})=>{
 await page.evaluate(()=>{ __TB3__.folk(['chaos','troisvues','roirouge','roisgreve','main5','chouchou'],{commence:'j0',distribue:'j1',note:'j2'}); }); await page.waitForTimeout(300);
 await page.evaluate(()=>__TB3__.manche({j0:0,j1:33,j2:1,j3:18},'j0',null)); await pas(3,30);
 await page.evaluate(()=>{ const p=__TB3__.partie(); p.tirs=[{},{roue:['troisvues','roirouge','roisgreve','main5'],pouvoir:'chouchou',chouchou:'j2'}]; __TB3__.refaire(); __TB3__.freeze(true); });
 await page.waitForTimeout(250); await pas(13,30); await photo('6');
 await page.evaluate(()=>{ document.querySelector('#tb .tbi-p[data-enc="roisgreve"]').click(); }); await page.waitForTimeout(120); await photo('regle');
 console.log('règle ouverte',await page.evaluate(()=>document.querySelector('#enc').innerText.replace(/\s+/g,' ').slice(0,120))); await page.keyboard.press('Escape'); console.log('Échap ferme la règle',await page.evaluate(()=>!document.getElementById('tblire')&&!!document.getElementById('tb')));
 await page.evaluate(()=>{ const p=__TB3__.partie(); p.regles=['vieuxport','derby','sept']; p.tirs=[{},{vieuxport:'j3'}]; __TB3__.freeze(false); __TB3__.refaire(); }); await page.waitForTimeout(250); await pas(10,30); await photo('3');
 await page.evaluate(()=>{ const p=__TB3__.partie(); p.regles=['vieuxport','derby','coqdouble','cousin','sept','duel','oeil','pileface']; p.tirs=[{},{vieuxport:'j3',duel:'j0',duel2:'j1',oeil:'j2',victime:'j3',pileface:'Pile'}]; __TB3__.refaire(); }); await page.waitForTimeout(250); await pas(10,30); await photo('8');
 const deb=await page.evaluate(()=>{ const tb=document.getElementById('tb').getBoundingClientRect(); return [...document.querySelectorAll('#tb .tbi-p,#tb .tbi-r,#tb .tb-q,#tb .tb-noter,#tb .com')].filter(e=>{ const q=e.getBoundingClientRect(); return innerWidth>=900&&q.height&&(q.left<tb.left-1||q.right>tb.right+1||q.top<tb.top-1||q.bottom>tb.bottom+1||e.scrollWidth>e.clientWidth+2); }).map(e=>e.className+':'+e.innerText.slice(0,30)); }); console.log('débordements',JSON.stringify(deb));
};
