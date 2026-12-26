const {chromium}=require('/opt/npm-tools/node_modules/playwright');
(async()=>{ const nav=await chromium.launch();
let f=0; const ok=(c,m)=>{console.log((c?'✓ ':'✗ ')+m);if(!c)f++;};
const db={};
async function brancher(ctx){
  await ctx.route(/three(\.min)?\.js|fonts\.|jsdelivr|cdnjs|unpkg/,r=>r.abort());
  await ctx.route(/coq_sync_(ecrire|lire|version)/,async r=>{
    const nom=r.request().url().match(/coq_sync_(\w+)/)[1], b=JSON.parse(r.request().postData()||'{}'); let rep;
    if(nom==='ecrire'){ const x=db[b.p_code]; db[b.p_code]={version:x?x.version+1:1,appareil:b.p_appareil,donnees:b.p_donnees}; rep=db[b.p_code].version; }
    else if(nom==='lire') rep=db[b.p_code]?[db[b.p_code]]:[]; else rep=db[b.p_code]?[{version:db[b.p_code].version,appareil:db[b.p_code].appareil}]:[];
    r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(rep)}); });
  await ctx.addInitScript(()=>{ window.__chs={}; window.__dits=[]; window.__recv=function(nom,m){ var h=window.__chs[nom]; if(h&&h[m.event]) h[m.event]({payload:m.payload}); };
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
await T.addInitScript(()=>{ try{ localStorage.setItem('coq:menu3d','0'); }catch(e){} }); await T.addInitScript(e=>{ if(!localStorage.getItem('coq:championnat:v2')) localStorage.setItem('coq:championnat:v2',e)},JSON.stringify(d));
for(const X of [T,P]){ await X.goto('file:///home/claude/coq/index.html'); await X.waitForTimeout(900); await X.click('#bjouer'); await X.waitForTimeout(500); }
await T.click('.onglet[data-vue="reglages"]'); await T.waitForTimeout(600); console.log('ERR',err, await T.evaluate(()=>[...document.querySelectorAll('.onglet')].map(o=>o.getAttribute('data-vue')).join(','))); await T.click('[data-sync-creer]'); await T.waitForTimeout(1200);
const code=await T.textContent('.sync-code');
await P.click('.onglet[data-vue="reglages"]'); await P.waitForTimeout(400); await P.fill('#synccode',code); await P.click('[data-sync-rejoindre]'); await P.waitForTimeout(1500);
await P.click('[data-sync-hp]'); await P.waitForTimeout(1500);
ok(await P.$('[data-sync-hp].on'),'PC : « le son sort d’ici » activé');
await T.click('.onglet[data-vue="libre"]'); await T.waitForTimeout(400);
await T.click('text=Commencer sans tirage'); await T.waitForTimeout(500);
const avantT=await T.evaluate(()=>window.__dits.length), avantP=await P.evaluate(()=>window.__dits.length);
await T.click('[data-voix="lb"]'); await T.waitForTimeout(800);
const ditsP=await P.evaluate(()=>window.__dits), ditsT=await T.evaluate(()=>window.__dits);
ok(ditsP.length>avantP&&/Manche|point/i.test(ditsP[ditsP.length-1]),'l’annonce du téléphone est dite par le PC : « '+(ditsP[ditsP.length-1]||'').slice(0,60)+' »');
ok(ditsT.length===avantT,'le téléphone reste silencieux');
console.log(err, f?'ÉCHECS '+f:'OK'); await nav.close(); })();
