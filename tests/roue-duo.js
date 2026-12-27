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


const plein=X=>X.evaluate(()=>{ const c=document.getElementById('roue'); if(!c) return 'pas de roue'; const d=c.getContext('2d').getImageData(520,120,1,1).data; return (d[3]?'disque visible':'DISQUE VIDE')+' '+(c.getAttribute('class')||'')+' '+(c.style.transform||''); });
await T.click('.onglet[data-vue="folklore"]'); await T.waitForTimeout(700);
await P.click('[data-direct-menu]').catch(()=>{}); await P.waitForTimeout(300); await P.click('#modale [data-direct-voir]').catch(()=>{}); await P.waitForTimeout(1800);
const etat=X=>X.evaluate(()=>{ const c=document.getElementById('roue'); if(!c) return null; const d=c.getContext('2d').getImageData(520,120,1,1).data, m=new DOMMatrix(getComputedStyle(c).transform); return {plein:d[3]>0,a:Math.round((Math.atan2(m.b,m.a)*180/Math.PI+360)%360),g:c.getAttribute('data-g'),cl:c.getAttribute('class')}; });
ok((await etat(P)).plein,'Direct : la roue est dessinée sur le PC avant de lancer');
await P.evaluate(()=>{ window.__roue0=document.getElementById('roue'); }); await T.click('.btn-tourner'); await T.waitForTimeout(700); const an=[]; let vides=0; for(let k=0;k<16;k++){ const e=await etat(P); if(!e||!e.plein) vides++; an.push(e&&e.a); if(k===4) require('fs').writeFileSync('/tmp/roue-pc.png',await P.screenshot()); await P.waitForTimeout(140); }
ok(!vides,'pendant qu’elle tourne, elle reste visible ('+vides+' fois vide)'); ok(new Set(an).size>8,'elle tourne vraiment sur le PC : '+an.join(' ')); ok(await P.evaluate(()=>document.getElementById('roue')===window.__roue0),'c’est la même roue du début à la fin');
await T.waitForFunction(()=>Number((document.getElementById('roue')||{getAttribute:()=>-1}).getAttribute('data-g'))>=0||!!document.querySelector('#ov'),null,{timeout:15000}); await P.waitForTimeout(700); const a=await etat(T), b=await etat(P); ok(!b||!a||(a.g===b.g&&Math.abs(a.a-b.a)<2),'même gagnant sur les deux : '+JSON.stringify([a,b])); require('fs').writeFileSync('/tmp/roue-pc2.png',await P.screenshot());
console.log(err, f?'ÉCHECS '+f:'TOUT EST BON'); await nav.close(); })().catch(e=>{ console.log('ECHEC',e.message.slice(0,500)); process.exit(1); });
