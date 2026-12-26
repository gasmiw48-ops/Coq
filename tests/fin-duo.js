const {chromium}=require('/opt/npm-tools/node_modules/playwright');
(async()=>{ const nav=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
let f=0; const ok=(c,m)=>{console.log((c?'✓ ':'✗ ')+m);if(!c)f++;};
const db={};
async function brancher(ctx){
  await ctx.route(/fonts\.|cdnjs|unpkg|jsdelivr/,r=>r.abort()); await ctx.route(/three(\.min)?\.js/,r=>r.fulfill({path:'/home/claude/coq/vendor/three.min.js',contentType:'text/javascript'}));
  await ctx.route(/coq_sync_(ecrire|lire|version)/,async r=>{
    const nom=r.request().url().match(/coq_sync_(\w+)/)[1], b=JSON.parse(r.request().postData()||'{}'); let rep;
    if(nom==='ecrire'){ const x=db[b.p_code]; db[b.p_code]={version:x?x.version+1:1,appareil:b.p_appareil,donnees:b.p_donnees}; rep=db[b.p_code].version; }
    else if(nom==='lire') rep=db[b.p_code]?[db[b.p_code]]:[]; else rep=db[b.p_code]?[{version:db[b.p_code].version,appareil:db[b.p_code].appareil}]:[];
    r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(rep)}); });
  await ctx.addInitScript(()=>{ window.__chs={}; window.__BANDE_TEST__=true; window.__tb3Manuel=true; localStorage.setItem('coq:trash','0'); localStorage.setItem('coq:remise-20261225','t'); localStorage.setItem('coq:menu3d','0'); window.__dits=[]; window.__recv=function(nom,m){ var h=window.__chs[nom]; if(h&&h[m.event]) h[m.event]({payload:m.payload}); };
    window.supabase={createClient:function(){ return {channel:function(nom){ var h=window.__chs[nom]={}; var ch={ on:function(t,f,cb){ h[f.event]=cb; return ch; },
      subscribe:function(cb){ setTimeout(function(){ cb('SUBSCRIBED'); },50); return ch; }, send:function(m){ window.__relay(nom,m); } }; return ch; }, removeChannel:function(){} }; }};
    try{ var sp=window.speechSynthesis.speak.bind(window.speechSynthesis); window.speechSynthesis.speak=function(u){ window.__dits.push(u.text); }; }catch(e){} });
}
const M=require('/home/claude/moteur.js'); const d=M.neuf(); ['Wass','Jazil','Samy'].forEach((n,i)=>d.joueurs.push({id:'j'+i,nom:n,couleur:M.COULEURS[i]}));
const tel=await nav.newContext({viewport:{width:390,height:844}}); await brancher(tel);
const pc=await nav.newContext({viewport:{width:1440,height:900}}); await brancher(pc);
const T=await tel.newPage(), P=await pc.newPage(); const err=[]; [T,P].forEach(x=>x.on('pageerror',e=>err.push(e.message)));
await T.exposeFunction('__relay',(nom,m)=>P.evaluate(([n,x])=>window.__recv&&window.__recv(n,x),[nom,m]).catch(()=>{}));
await P.exposeFunction('__relay',(nom,m)=>T.evaluate(([n,x])=>window.__recv&&window.__recv(n,x),[nom,m]).catch(()=>{}));
await T.addInitScript(e=>{ if(!localStorage.getItem('coq:championnat:v2')) localStorage.setItem('coq:championnat:v2',e)},JSON.stringify(d));
for(const X of [T,P]){ await X.goto('file:///home/claude/coq/index.html'); await X.waitForTimeout(900); await X.click('#bjouer'); await X.waitForTimeout(500); }
await T.click('.onglet[data-vue="reglages"]'); await T.waitForTimeout(600); console.log('ERR',err, await T.evaluate(()=>[...document.querySelectorAll('.onglet')].map(o=>o.getAttribute('data-vue')).join(','))); await T.click('[data-sync-creer]'); await T.waitForTimeout(1200);
const code=await T.textContent('.sync-code');
await P.click('.onglet[data-vue="reglages"]'); await P.waitForTimeout(400); await P.fill('#synccode',code); await P.click('[data-sync-rejoindre]'); await P.waitForTimeout(1500);

const pas=(X,x)=>X.evaluate(x=>{ __TB3__.pas(x,30); },x), scene=X=>X.evaluate(()=>{ const s=__TB3__.scene(); return s&&!s.fini?{o:s.ordre.map(i=>s.cols[i].j.n+':'+s.cols[i].affiche),coq:s.coqE.id&&s.cols[s.coqE.id].j.n,saisie:Object.keys(s.saisie||{}).length}:null; });
await T.click('.onglet[data-vue="libre"]'); await T.waitForTimeout(400); await T.click('text=Commencer sans tirage'); await T.waitForTimeout(2600);


const jouer=async(sc,c)=>{ for(const k in sc){ const i=await T.$('[data-lb-pts="'+k+'"]'); if(i) await i.fill(String(sc[k])); } if(c) await T.evaluate(x=>document.querySelector('[data-lb-coq="'+x+'"]').click(),c); await T.evaluate(()=>document.querySelector('[data-lb-valider]').click()); await T.waitForTimeout(450); await T.evaluate(()=>{ const b=document.querySelector('.trash .tr-ok'); if(b) b.click(); }); };
const fin=X=>X.evaluate(()=>{ const f=document.querySelector('#fin'); return f?{nom:f.querySelector('.fn-nom').textContent,tot:f.querySelector('.fn-tot').innerText.replace(/\s+/g,' '),fini:f.classList.contains('fini')}:null; });
/* 1. le PC affiche la table 3D, le téléphone note la dernière manche */
await P.click('.onglet[data-vue="libre"]'); await P.waitForTimeout(500); await P.click('[data-table]'); await P.waitForTimeout(900); ok(await P.$('.tb.ok3d canvas'),'PC : mode table en 3D');
await jouer({j0:0,j1:70,j2:101},'j0'); await T.waitForTimeout(1200); await jouer({j0:0,j1:60},'j0');
await T.waitForSelector('#fin',{timeout:6000}); await P.waitForSelector('#fin',{timeout:9000}); ok(true,'fin de partie : l’écran s’ouvre sur le téléphone et tout seul sur le PC');
await P.waitForFunction(()=>document.querySelector('#fin.fini'),null,{timeout:9000}); const a=await fin(P); ok(a.nom==='Wass'&&/310 XP|410 XP/.test(a.tot),'PC : '+a.nom+', '+a.tot); require('fs').writeFileSync('/home/claude/sh/fin-duo.png',await P.screenshot());
await T.click('.fn-j >> nth=2'); await P.waitForTimeout(500); const b=await fin(P); ok(b.nom==='Samy','on touche Samy sur le téléphone : le PC le montre ('+b.nom+')');
await T.click('.fn-pied [data-fin-x]'); await P.waitForTimeout(500); ok(!(await fin(P))&&!(await fin(T)),'« Continuer » sur le téléphone ferme les deux'); ok(await P.$('.tb.ok3d canvas'),'le PC retrouve la table 3D');
/* 2. même code de bande des deux côtés */
await T.waitForTimeout(500); const c=await Promise.all([T,P].map(X=>X.evaluate(()=>localStorage.getItem('coq:bande')))); console.log('codes',c.join(' '));
/* 3. en Direct (le PC copie le téléphone) */
await P.click('[data-tb-quitter]'); await P.waitForTimeout(400); await P.click('[data-direct-menu]').catch(()=>{}); await P.waitForTimeout(300); await P.click('[data-direct-voir]').catch(()=>{}); await P.waitForTimeout(1500);
await T.click('[data-lb-nouvelle]'); await T.waitForTimeout(500); await T.click('text=Commencer sans tirage'); await T.waitForTimeout(1500); await jouer({j0:130,j1:0,j2:70},'j1'); await jouer({j1:0,j2:60},'j1'); await T.waitForTimeout(2500); if(!await T.$('#fin')){ await T.screenshot({path:'/home/claude/sh/duo-t.png'}); await P.screenshot({path:'/home/claude/sh/duo-p.png'}); console.log(await T.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem('coq:championnat:v2')).libre.partie).slice(0,400)+' '+localStorage.getItem('coq:sync:role'))); }
await T.waitForSelector('#fin',{timeout:6000}); await P.waitForSelector('#fin',{timeout:9000}); ok(await P.evaluate(()=>document.body.classList.contains('en-miroir')),'en Direct aussi, l’écran de fin s’ouvre sur le PC'); await P.waitForTimeout(400); await P.keyboard.press('Escape'); await P.waitForTimeout(500); ok(!(await fin(P))&&!(await fin(T))&&await P.evaluate(()=>document.body.classList.contains('en-miroir')),'Échap sur le PC ferme les deux et reste en Direct');
console.log(err, f?'ÉCHECS '+f:'TOUT EST BON'); await nav.close(); })().catch(e=>{ console.log('ECHEC',e.message.slice(0,500)); process.exit(1); });