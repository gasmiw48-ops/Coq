// la valse : je regarde, je choisis la carte que je donne, les cartes tournent
module.exports=async({page,photo,pas})=>{
  await page.evaluate(()=>{ __salle.dormir(); __salle.mettre(e=>{ e.sort=null; e.regles.mode='folklore'; e.regles.partie=['valse']; e.folk={actifs:['valse'],manche:[]}; e.phase='depart'; e.manche=1; e.prets={}; }); }); await pas(2); await photo('v0');
  await page.evaluate(()=>{ __salle.toucher('moi:0'); __salle.toucher('moi:1'); }); await page.waitForTimeout(150); await pas(1); await photo('v1'); await page.waitForTimeout(5400); await pas(.8); await photo('v2'); console.log('texte',await page.evaluate(()=>(document.querySelector('.sa-dit')||{}).textContent));
  const av=await page.evaluate(()=>__salle.el().etat.mains.moi.map(c=>c.u)); await page.evaluate(()=>__salle.toucher('moi:2')); await page.waitForTimeout(200); console.log('donnée',await page.evaluate(u=>{ const e=__salle.el().etat; return e.donne&&e.donne.moi===u&&!!e.prets.moi; },av[2]));
  for(const r of ['robot0','robot1','robot2']) await page.evaluate(r=>__salle.jouer(r,{type:'pret',vues:[0,1],donne:3}),r); await page.waitForTimeout(150); await pas(.45); await photo('v3'); await pas(1.6); await photo('v4');
  console.log('ma nouvelle carte',await page.evaluate(av=>{ const e=__salle.el().etat; return JSON.stringify({phase:e.phase,changee:e.mains.moi.map((c,i)=>c.u!==av[i]).join()}); },av)); };
