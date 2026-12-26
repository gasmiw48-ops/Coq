module.exports=async({page,pas,photo,heure})=>{
 await page.evaluate(()=>{ document.getElementById('splash').remove(); document.body.classList.remove('accueil'); });
 await page.addStyleTag({content:'#menu3d *{animation:none!important}'});
 const ok=await page.evaluate(()=>window.__MN3__.ouvrir({intro:true})); if(!ok) return console.log('pas ouvert');
 await page.evaluate(h=>window.__MN3__.heure(h),heure);
 let t=0; for(const x of [.3,.7,1.05,1.5,2.1,3.1]){ await pas(x-t); t=x; await photo('i'+x); }
 await pas(2);
 await page.evaluate(()=>window.__MN3__.choisir('folklore')); t=0; for(const x of [.25,.55,.85,1.0]){ await pas(x-t); t=x; await photo('p'+x); }
 await pas(.5); await page.waitForTimeout(250); require('fs').writeFileSync('/home/claude/sh/mn3-voile.png',await page.screenshot()); await page.waitForTimeout(700); require('fs').writeFileSync('/home/claude/sh/mn3-page.png',await page.screenshot());
 console.log(await page.evaluate(()=>[document.querySelector('.tete h1').textContent,document.getElementById('menu3d').className,document.body.className,document.getElementById('app').inert].join(' | ')));
};
