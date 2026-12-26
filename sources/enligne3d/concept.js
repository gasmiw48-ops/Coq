// node concept.js tel|pc
const ouvrir=require('/home/claude/tests/ouvrir.js'), fs=require('fs'); const Q=process.argv[2]||'tel', D=+(process.argv[3]||1);
const PI=Math.PI, relax={index:.28,majeur:.34,annulaire:.4,auriculaire:.44,pouce:.15,rentre:.15,ecart:.05}, plat={index:.08,majeur:.08,annulaire:.1,auriculaire:.12,pouce:.05,ecart:.12}, pince={index:.36,majeur:.44,annulaire:.6,auriculaire:.72,pouce:.12,rentre:.55,oppose:.35}, poing={index:1,majeur:1,annulaire:1,auriculaire:1,pouce:.9,rentre:.5,oppose:.5};
const autres=(o={})=>[
  {n:'Momo',c:'#FF3BD1',x:0,y:-1.0,z:-5.7,ry:-PI/2,t:3.1,bec:o.bec,cartes:[-1.1,-.37,.37,1.1].map(x=>[x,-3.25,0]),mains:[[1,[-1.15,.13,-4.25],[.05,PI-.25,0],relax],[-1,[1.15,.13,-4.25],[.05,PI+.25,0],relax]],pl:[0,.5,-4.0,1.5]},
  {n:'Jazil',c:'#3BF3FF',x:-3.3,y:-1.15,z:-2.4,ry:-.25,t:2.7,bec:o.bec,cartes:[-3.1,-2.3,-1.5,-.7].map(z=>[-1.72,z+.35,PI/2]),mains:[],pl:[-1.95,1.0,-2.7,1.25]},
  {n:'Samy',c:'#2DF5C3',x:3.3,y:-1.15,z:-2.4,ry:PI+.25,t:2.7,bec:o.bec,cartes:[-3.1,-2.3,-1.5,-.7].map(z=>[1.72,z+.35,-PI/2]),mains:[],pl:[1.95,1.0,-2.7,1.25]}];
const base={rx:2.55,rz:4.5,heure:.2,fov:58,oeil:[0,6.9,8.9],vers:[0,1.75,-1.7],T:3,lampe:95,cle:.45,moi:[-1.35,-.46,.46,1.35].map((x,i)=>[x,3.0+Math.abs(i-1.5)*.05,-(i-1.5)*.05]),pioche:[-.55,-.75],defausse:[.62,-.7]};
const SCN={
 piocher:Object.assign({},base,{autres:autres(),mesMains:[['#FFD23F',1,[1.42,.95,3.0],[.42,.55,-.5],pince,9.6,{f:{r:'R',s:'\u2665',c:'r'},r:[-.72,.1,.1],coin:[.36,-.34]}]]}),
 coquer:Object.assign({},base,{autres:autres({bec:.5}),coup:[.35,1.2],cri:[0,2.7,-1.2,3.4],mesMains:[['#FFD23F',1,[.75,.62,2.75],[-.12,.28,-.1],poing,9.6]]}),
 regarder:Object.assign({},base,{moi:base.moi.filter((c,i)=>i!==1),autres:autres(),levees:[{f:{r:'D',s:'\u2660',c:'n'},p:[-.4,3.3],a:.98,ry:.06}],mesMains:[['#FFD23F',-1,[-1.88,.62,4.3],[.3,-.78,.5],pince,9.2]]})
};
(async()=>{ const o=SCN[Q]||SCN.piocher, large=process.argv[4]==='pc'; const {nav,page}=await ouvrir('/home/claude/coq/index.html',{trois:true,dpr:D,w:large?1600:390,h:large?900:844,ls:{'coq:menu3d':'1'}}); page.ev=s=>page.evaluate(x=>window.__ev(x),s);
 page.on('console',m=>{ if(/error|warn/i.test(m.type())&&!/ERR_|net::|Failed to load/.test(m.text())) console.log(m.text().slice(0,300)); });
 await page.evaluate(()=>{ window.__tb3Manuel=true; }); if(!await page.evaluate(()=>!!window.THREE)) await page.addScriptTag({path:'/home/claude/coq/vendor/three.min.js'}); await page.ev('T3.etat="ok"'); 
 await page.ev(fs.readFileSync('mains3d.js','utf8').replace('var MAIN3=null, MAIN_CHAINES','window.MAIN3=null; window.MAIN_CHAINES').replace(/function (main3Lire|main3)\(/g,'window.$1=function(')); const glb=fs.readFileSync('/home/claude/enligne3d/main-droite.glb').toString('base64');
 await page.evaluate(b=>{ main3Lire(Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer); },glb);
 await page.ev(fs.readFileSync('concept-page.js','utf8')); await page.ev('(function(){ var s=mn3Preparer(); mn3Finir(s); mn3Ouvrir({sec:true}); var sp=document.getElementById("splash"); if(sp) sp.remove(); document.querySelectorAll("#menu3d>*").forEach(function(e){ if(!e.querySelector("canvas")&&e.tagName!=="CANVAS") e.style.display="none"; }); MN3.canvas.style.display="block"; })()');
 await page.waitForTimeout(400); await page.evaluate(o=>window.__concept(o),o); await page.evaluate(([o,d])=>{ MN3.r.setPixelRatio(d); },[o,D]).catch(()=>{}); await page.evaluate(o=>window.__conceptVoir(o),o); await page.waitForTimeout(200); await page.screenshot({path:'/home/claude/sh/concept-'+Q+'.png'}); console.log(page.err); await nav.close(); })().catch(e=>{ console.log('ECHEC',e.message.slice(0,900)); process.exit(1); });
