// cas tordus : tourner pendant la scène, ouvrir une page en plein milieu, rouvrir, mouvements réduits
module.exports=async({page,pas,photo,heure})=>{ let ko=0; const dire=(n,ok,x)=>{ if(!ok) ko++; console.log((ok?'✓ ':'✗ ')+n+(x?' — '+x:'')); };
 await page.evaluate(()=>{ document.getElementById('splash').remove(); document.body.classList.remove('accueil'); }); await page.addStyleTag({content:'#menu3d *{animation:none!important}'});
 const ouvre=()=>page.evaluate(()=>window.__MN3__.ouvrir({})), e=()=>page.evaluate(()=>{ const s=__MN3__.scene(),o=s.oe; return {n:o.n,etat:o.etat,oeufs:o.oeufs.length,coq:s.coq.visible,id:s.coqE.id,av:s.av,ech:s.coq.scale.x,robe:o.robe,yeux:o.yeux[0].visible,gros:o.gros.visible,rz:s.coq.rotation.z}; });
 const fou=async()=>{ for(let i=0;i<8;i++){ await page.evaluate(()=>__MN3__.pousser(1)); await pas(.4); } return (await e()).etat; };
 const M=['partie','folklore','profils','reglages','libre'], sain=x=>!x.etat&&x.coq&&Math.abs(x.ech-1.3)<.02&&!x.yeux&&!x.gros&&Math.abs(x.rz)<.05;
 await ouvre(); await page.evaluate(h=>window.__MN3__.heure(h),heure); await pas(2);
 for(let i=0;i<20;i++){ await page.evaluate(()=>__MN3__.pousser(1)); await pas(1.8); } let x=await e(); dire('20 tours tranquilles : pas d’explosion',sain(x)&&x.robe===0&&x.oeufs<=5,JSON.stringify(x));
 dire('8 tours rapides : fou',await fou()==='fou'); await photo('p1'); await pas(1.6); await photo('p2'); await pas(1.55); await photo('p3');
 for(let i=0;i<12;i++){ await page.evaluate(()=>__MN3__.pousser(-1)); await pas(.7); } await pas(4); x=await e(); dire('tourner pendant la scène : le nouveau coq revient sur la bonne colonne',sain(x)&&x.robe===1&&x.id===M[x.av],JSON.stringify(x)); await photo('p4');
 for(const [n,t] of [['fou',.8],['boum',3.4],['œuf',5],['éclos',6.9]]){ await ouvre(); await pas(3); const f=await fou(); await pas(t); const et=(await e()).etat; await page.evaluate(()=>__MN3__.choisir('profils')); await pas(.3); const c=await e(); await pas(2); await page.waitForTimeout(700); const h=await page.evaluate(()=>document.querySelector('.tete h1').textContent); await ouvre(); await pas(2); x=await e(); dire('page ouverte en plein « '+n+' » ('+et+')',f==='fou'&&h==='Profils'&&c.coq&&!c.etat&&sain(x),h+' '+JSON.stringify(x)); }
 await page.evaluate(()=>{ __MN3__.scene().lent=true; }); await fou(); x=await e(); dire('mouvements réduits : rien ne se déclenche',!x.etat&&x.coq); console.log(ko?ko+' PROBLEME(S)':'TOUT EST BON');
};
