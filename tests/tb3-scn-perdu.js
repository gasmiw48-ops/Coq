// ce qui arrive au joueur qui perd : QUOI=arbitre|ballon|requin|tsunami, T=0.4,1.2 (secondes après le début de l'histoire), QUI=joueurs qui tombent
const L=(process.env.T||'.3,.9,1.6,2.2,3,4.4').split(',').map(Number), Q=process.env.QUOI||'', QUI=(process.env.QUI||'2').split(',').map(Number), F=+(process.env.IPS||30);
module.exports=async({page,pas,photo})=>{ await pas(1); await page.waitForTimeout(2300); await page.waitForFunction(()=>__TB3__.scene().perduOk,null,{timeout:20000}).catch(()=>console.log('formes absentes'));
 await page.evaluate(([q])=>{ const T=__TB3__, n=T.partie().joueurs; if(q) T.scene().perduVeut=q; T.manche(Object.fromEntries(n.map((j,i)=>[j,[42,18,88,56,30,64,12,75][i%8]])),n[1]); },[Q]); await pas(8);
 await page.evaluate(l=>{ const T=__TB3__, n=T.partie().joueurs; T.manche(Object.fromEntries(n.map((j,i)=>[j,l.includes(i)?70:[9,0,4,22,11,7,3,12][i%8]])),n[1]); },QUI);
 let g=0; while(g++<400&&!await page.evaluate(()=>{ const s=__TB3__.scene(); return s.perdus&&s.perdus.length; })) await pas(1/F,F);
 console.log(await page.evaluate(()=>{ const s=__TB3__.scene(); return JSON.stringify({k:s.perdus.map(o=>o.k),stade:s.stade,demi:+s.demi.toFixed(1),rangs:s.rangs}); })); let t=0;
 for(const x of L){ const n=Math.round((x-t)*F); if(n>0) await page.evaluate(([n,F])=>{ for(let i=0;i<n;i++) __TB3__.pas(1/F,F); },[n,F]); t=x; await photo((process.env.QUOI||'x')+'-'+String(x).replace('.','_')); }
 console.log(await page.evaluate(()=>{ const s=__TB3__.scene(); return JSON.stringify(Object.keys(s.cols).map(k=>[s.cols[k].j.n,s.cols[k].mort,!!s.cols[k].vif,!!s.cols[k].trace])); })); };
