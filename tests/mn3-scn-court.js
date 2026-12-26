module.exports=async({page,pas,photo,heure})=>{
 await page.evaluate(()=>{ document.getElementById('splash').remove(); document.body.classList.remove('accueil'); });
 await page.addStyleTag({content:'#menu3d *{animation:none!important}'});
 const ok=await page.evaluate(()=>window.__MN3__.ouvrir({intro:true})); if(!ok) return console.log('pas ouvert');
 await page.evaluate(h=>window.__MN3__.heure(h),heure);
 let t=0; for(const x of [.4,.7,1.0]){ await pas(x-t); t=x; await photo('c'+x); } await pas(2.5); await photo('c4');
 console.log(await page.evaluate(()=>{ const s=__MN3__.scene(), r=s.r; r.info.autoReset=false; r.info.reset(); __MN3__.rendre(); return 'dessins '+r.info.render.calls+' triangles '+r.info.render.triangles+' programmes '+r.info.programs.length+' textures '+r.info.memory.textures; }));
};
