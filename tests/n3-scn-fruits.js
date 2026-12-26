// les fruits : la liste, puis la fiche 3D de chacun (LISTE=mera,hie… ANG=0,1.6)
module.exports=async({page,photo,W,H})=>{
 const L=(process.env.LISTE||'mera').split(','), A=(process.env.ANG||'0').split(',').map(Number), fs=require('fs');
 await page.evaluate(()=>{ document.getElementById('splash').remove(); document.body.classList.remove('accueil'); }); await page.waitForFunction(()=>window.__N3__.jeux(),null,{timeout:20000}); await page.click('[data-vue="folklore"]'); await page.waitForTimeout(500);
 await page.waitForSelector('[data-fruits-ouvrir]',{state:'attached',timeout:20000}); await page.evaluate(()=>document.querySelector('[data-fruits-ouvrir]').click()); await page.waitForTimeout(1500);
 fs.writeFileSync('/home/claude/sh/fr-'+(W>700?'pc':'tel')+'-liste.png',await page.screenshot()); console.log('photos',await page.evaluate(()=>[...document.querySelectorAll('.fruit-c img')].map(i=>i.complete&&i.naturalWidth>0?1:0).join('')));
 for(const k of L){
  await page.evaluate(k=>document.querySelector('[data-fruit-voir="'+k+'"]').click(),k); await page.waitForFunction(()=>{ const s=window.__N3__.scene(); return s&&s.fruitG&&s.boite.isConnected&&document.getElementById('fruitvue')&&s.cleF===document.getElementById('fruitvue').getAttribute('data-fruit'); },null,{timeout:20000}).catch(()=>console.log(k,'pas de 3D'));
  for(let i=0;i<A.length;i++){ await page.evaluate(a=>{ const s=window.__N3__.scene(); window.__N3__.pas(1.4,20); s.ang=a; s.libre3=0; s.vit=0; window.__N3__.pas(.03,30); window.__N3__.rendre(); },A[i]); await page.waitForTimeout(120); fs.writeFileSync('/home/claude/sh/fr-'+(W>700?'pc':'tel')+'-'+k+(i?'-'+i:'')+'.png',await page.screenshot()); }
  await page.evaluate(()=>document.querySelector('[data-fruit-retour]').click()); await page.waitForTimeout(200);
 }
};
