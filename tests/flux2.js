const fs=require('fs'); let s=fs.readFileSync('/home/claude/tests/flux.js','utf8');
s=s.replace("console.log(journal.join('\\n'));","console.log(journal.slice(-3).join('\\n'));\nawait page.click('#nav .onglet[data-vue=\"menu\"]'); await page.waitForTimeout(500);\nconsole.log('MENU:', (await page.$$eval('#app button',l=>l.filter(b=>b.offsetParent).map(b=>b.innerText.replace(/\\n/g,' ').slice(0,50)))).join(' | '));");
fs.writeFileSync('/home/claude/tests/_f2.js',s);
