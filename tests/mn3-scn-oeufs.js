module.exports=async({page,pas,photo,heure})=>{
 await page.evaluate(()=>{ document.getElementById('splash').remove(); document.body.classList.remove('accueil'); });
 await page.addStyleTag({content:'#menu3d *{animation:none!important}'}); await page.evaluate(()=>window.__MN3__.ouvrir({})); await page.evaluate(h=>window.__MN3__.heure(h),heure); await pas(2);
 const e=()=>page.evaluate(()=>{ const s=__MN3__.scene(),o=s.oe; return JSON.stringify({n:+o.n.toFixed(1),etat:o.etat,oeufs:o.oeufs.map(x=>x.col||'air'),plumes:o.plumes.length,coq:s.coq.visible,robe:o.robe,id:s.coqE.id}); });
 const tourne=async(s)=>{ await page.evaluate(()=>__MN3__.pousser(1)); await pas(s); };
 await tourne(.55); await photo('o1'); await pas(1.6); await tourne(1.9); await photo('o2'); console.log('deux tours lents',await e()); await pas(6); console.log('repos',await e());
 for(let i=0;i<8;i++){ await tourne(.5); if(i===5) await photo('o3'); } console.log('huit tours',await e());
 await pas(1.1); await photo('o4'); await pas(1); await photo('o5'); await pas(.6); console.log(await e());
 for(const [k,s] of [['o6',.12],['o7',.75],['o8',.9],['o9',1.05],['o10',.6]]){ await pas(s); await photo(k); console.log(k,await e()); }
 await pas(.25); await photo('o10b'); await pas(.3); await photo('o11'); await pas(1.2); await photo('o12'); console.log(await e()); await pas(2.4); console.log('fin',await e()); await tourne(2); console.log('ça repart',await e()); await photo('o13');
};
