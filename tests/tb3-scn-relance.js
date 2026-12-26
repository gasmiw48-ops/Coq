/* la synchro réaffiche la table sans arrêt : rien ne doit être rejoué, coupé ni doublé */
module.exports=async({page,pas,photo})=>{
 const etat=()=>page.evaluate(()=>{ const s=__TB3__.scene(); return {t:+s.temps.toFixed(1),bulles:(s.bulles||[]).length,ordre:s.ordre.map(i=>s.cols[i].j.n).join(','),cols:Object.values(s.cols).map(c=>c.j.n+':'+c.affiche+(c.mort?' mort':'')+(c.crise>0?' crise':'')).join(' ')}; });
 await pas(3.4,60); await page.evaluate(()=>__TB3__.manche({j0:0,j1:55,j2:62,j3:41},'j0')); await pas(6,60);
 let mxb=0, booms=0, crises=0; await page.evaluate(()=>{ window.__n={boum:0,crise:0}; const b=window.__TB3__.scene(); let av={}; window.__suivi=()=>{ Object.values(b.cols).forEach(c=>{ const k=c.id; if(c.crise>0&&!av[k]) { window.__n.crise++; av[k]=1; } if(c.crise>0&&av['v'+k]&&c.crise<av['v'+k]-.05) window.__n.reprise=(window.__n.reprise||0)+1; av['v'+k]=c.crise; if(c.mort&&!av['m'+k]){ window.__n.boum++; av['m'+k]=1; } }); }; });
 await page.evaluate(()=>__TB3__.manche({j0:22,j1:54,j2:51,j3:31},'j2'));
 for(let i=0;i<60;i++){ await page.evaluate(()=>{ __TB3__.refaire(); for(let k=0;k<12;k++){ __TB3__.pas(1/60,60); __suivi(); } }); const e=await etat(); mxb=Math.max(mxb,e.bulles); if(i%10===0) console.log(JSON.stringify(e)); if(i===22) await photo('pendant'); }
 console.log('fin',JSON.stringify(await etat())); console.log('compte',await page.evaluate(()=>JSON.stringify(window.__n)),'textes au plus',mxb); await photo('fin');
};
