// les vraies polices de l'app, servies depuis le disque : les images ressemblent à ce que Wass voit
const fs=require('fs'), R='/home/claude/polices/node_modules/'; const b=f=>'data:font/woff2;base64,'+fs.readFileSync(R+f).toString('base64');
const A=n=>b('@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-'+n+'-normal.woff2');
module.exports.css="@font-face{font-family:'Bricolage Grotesque';font-weight:200 800;font-stretch:75% 100%;src:url("+b('@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-standard-normal.woff2')+") format('woff2')}@font-face{font-family:'Atkinson Hyperlegible';font-weight:400;src:url("+A(400)+") format('woff2')}@font-face{font-family:'Atkinson Hyperlegible';font-weight:700;src:url("+A(700)+") format('woff2')}";
module.exports.mettre=c=>c.route(/fonts\.googleapis\.com/,r=>r.fulfill({contentType:'text/css',headers:{'access-control-allow-origin':'*'},body:module.exports.css}));
