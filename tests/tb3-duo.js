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
  await ctx.addInitScript(()=>{ window.__chs={}; window.__tb3Manuel=true; localStorage.setItem('coq:remise-20261225','t'); localStorage.setItem('coq:menu3d','0'); window.__dits=[]; window.__recv=function(nom,m){ var h=window.__chs[nom]; if(h&&h[m.event]) h[m.event]({payload:m.payload}); };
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
await P.click('.onglet[data-vue="libre"]'); await P.waitForTimeout(500); await P.click('[data-table]'); await P.waitForTimeout(900);
ok(await P.$('.tb.ok3d canvas'),'PC : mode table en 3D'); await pas(P,4); console.log(await scene(P));
/* le téléphone tape les points */
const ch=await T.$$('[data-lb-pts]'); await ch[0].fill('0'); await ch[1].fill('14'); await ch[2].fill('33'); await T.waitForTimeout(700);
let s1=await scene(P); ok(s1.saisie===3,'les points tapés flottent sur le PC avant validation ('+s1.saisie+')'); ok(!(await P.$('#synclive')),'pas d’encadré en double');
await pas(P,.5); await P.evaluate(()=>__TB3__.rendre()); require('fs').writeFileSync('/home/claude/sh/tb3-duo-saisie.png',await P.screenshot());
const memo=await P.evaluate(()=>{ window.__s=__TB3__.scene(); return 1; });
await T.evaluate(()=>{ const b=[...document.querySelectorAll('#app button')].find(b=>/Valider/.test(b.textContent)); b.click(); }); await T.waitForTimeout(3200);
await pas(P,8); s1=await scene(P); ok(/:0/.test(s1.o[0])&&/33/.test(s1.o[2]),'les scores validés arrivent en 3D : '+s1.o.join(' ')); ok(s1.saisie===0,'la saisie flottante disparaît'); ok(await P.evaluate(()=>window.__s===__TB3__.scene()),'même scène, pas de rechargement');
/* 2D / 3D */
await P.click('[data-tb3-mode]'); await P.waitForTimeout(300); ok(!(await P.$('.tb.tb3'))&&(await P.isVisible('.tb-grille')),'bouton 2D : grille classique'); ok(await scene(P)===null,'scène libérée');
await P.click('[data-tb3-mode]'); await P.waitForTimeout(500); ok(await P.$('.tb.ok3d canvas'),'retour en 3D');
await P.click('[data-tb-quitter]'); await P.waitForTimeout(500); ok(await scene(P)===null,'quitter libère la scène');
/* Direct : le PC copie l'écran du téléphone */
await T.click('[data-table]'); await T.waitForTimeout(900); ok(await T.$('.tb.ok3d canvas'),'téléphone : table 3D');
await P.click('[data-direct-menu]'); await P.waitForTimeout(400); await P.click('[data-direct-voir]'); await P.waitForTimeout(3500);
ok(await P.$('.tb.ok3d canvas.tb3-c'),'Direct : la scène 3D se reconstruit sur le PC'); await pas(P,4); console.log(await scene(P)); await P.evaluate(()=>__TB3__.rendre()); require('fs').writeFileSync('/home/claude/sh/tb3-duo-direct.png',await P.screenshot());
await P.click('[data-direct-geler]'); await P.waitForTimeout(1200); ok(await P.$('.tb.ok3d canvas'),'Freeze : la table 3D reste');
await T.click('[data-tb-quitter]'); await T.waitForTimeout(500); ok(await P.$('.tb.ok3d canvas'),'le téléphone sort, le PC garde la table');
console.log(err, f?'ÉCHECS '+f:'OK'); await nav.close(); })();
