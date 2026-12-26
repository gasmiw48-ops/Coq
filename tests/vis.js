const fs=require('fs'); let s=fs.readFileSync('/home/claude/tests/flux.js','utf8');
s=s.replace("while(tours++<70)","while(tours++<40)");
s=s.replace("console.log(journal.join('\\n'));",`
for(const [v,f] of [['stats','v-stats'],['reglages','v-regl'],['folklore','v-folk']]){
 await page.click('#nav .onglet[data-vue="menu"]').catch(()=>{}); await page.waitForTimeout(300);
 await page.evaluate(v=>{ const b=document.querySelector('[data-menu="'+v+'"],[data-vue="'+v+'"]'); if(b) b.click(); },v); await page.waitForTimeout(900);
 if(v==='reglages'){ const e=await page.$('.bkp-k'); if(e) await e.scrollIntoViewIfNeeded(); }
 fs.writeFileSync('/home/claude/'+f+'.png', await page.screenshot()); }
console.log('ok');`);
fs.writeFileSync('/home/claude/tests/_vis.js',s);
