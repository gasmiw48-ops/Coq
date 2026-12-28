// filme les animations, image par image : FILM=dossier QUOI=roi,dame,... IPS=24 node tests/salle.js 393 760 film filmfx
const fs=require('fs');
module.exports=async({page,pas})=>{ const dir=process.env.FILM, F=+(process.env.IPS||24), QUOI=process.env.QUOI.split(','); fs.mkdirSync(dir,{recursive:true}); let k=0;
for(let i=0;i<8;i++){ await pas(.4); await page.waitForTimeout(120); } await page.waitForFunction(()=>{ const s=__salle.scene(); __salle.pas(.05); return s.fx&&s.fx.ok; },null,{timeout:20000}); for(let i=0;i<6;i++){ await pas(.5); await page.waitForTimeout(60); }
/* l'heure du film : les minuteries de la page avancent avec les images */
await page.evaluate(()=>{ window.__vt=0; window.__vq=[]; let n=1e6; window.setTimeout=(f,d,...a)=>{ const id=n++; __vq.push({id,t:__vt+(d||0)/1000,f,a}); return id; }; const ct=window.clearTimeout; window.clearTimeout=id=>{ const i=__vq.findIndex(x=>x.id===id); if(i>=0) __vq.splice(i,1); else ct(id); };
 window.__image=dt=>{ __vt+=dt; const l=__vq.filter(x=>x.t<=__vt).sort((a,b)=>a.t-b.t); window.__vq=__vq.filter(x=>x.t>__vt); l.forEach(x=>{ try{ x.f(...x.a); }catch(e){} }); __salle.pas(dt,1000); __salle.rendre(); }; });
const tourner=async s=>{ for(let i=0,n=Math.round(s*F);i<n;i++){ await page.evaluate(dt=>__image(dt),1/F); fs.writeFileSync(dir+'/'+String(k++).padStart(4,'0')+'.jpg',await page.screenshot({type:'jpeg',quality:90})); } };
const base=()=>page.evaluate(()=>{ __salle.dormir(); __salle.mettre(e=>{ const C=(r,s,u)=>({r,s,u}); e.phase='jeu'; e.tour='robot0'; e.etape='debut'; e.tenue=null; e.interdit=null; e.vus={}; e.coq=null; e.bloques={}; e.pouvoir=null; e.echange=null; e.chrono=null; e.bilan=null; e.regard=null; e.mains.moi=[C('5','♠',901),C('9','♥',902),C('4','♠',903),C('3','♣',904)]; ['robot0','robot1','robot2'].forEach((r,k)=>{ if(e.mains[r]) e.mains[r]=[C('7','♠',911+k*10),C('2','♥',912+k*10),C('6','♠',913+k*10),C('10','♣',914+k*10)]; }); e.defausse=[C('8','♣',907),C('4','♦',906),C('9','♠',908)]; }); });
const N=await page.evaluate(()=>__salle.el().etat.joueurs.map(j=>j.nom)); let H=Date.now()+1e6;
const pose=(r,s)=>page.evaluate(([r,s,u])=>__salle.mettre(e=>{ e.defausse.push({r,s,u}); }),[r,s,3000+(H%997)]);
const log=(t,ty,f)=>{ H+=1e5; return page.evaluate(([t,ty,f,h])=>{ __salle.mettre(e=>{ if(f) (new Function('e','h',f))(e,h); e.journal.push({t:t,ty:ty,h:h}); }); },[t,ty,f||'',H]); };
await base(); for(let i=0;i<14;i++) await page.evaluate(()=>__image(.12)); await tourner(.35);
for(const q of QUOI){
 if(q==='roi'){ await pose('R','♠'); await tourner(.55); await log('👑 Roi noir : '+N[1]+' pioche 1 carte de plus.','pouvoir',"e.mains.robot0.push({r:'9',s:'♠',u:955});"); await tourner(2.25); await page.evaluate(()=>__salle.mettre(e=>{ e.mains.robot0=e.mains.robot0.filter(c=>c.u!==955); })); await tourner(.35); }
 if(q==='roimoi'){ await pose('R','♣'); await tourner(.55); await log('👑 Roi noir : '+N[0]+' pioche 1 carte de plus.','pouvoir',"e.mains.moi.push({r:'9',s:'♠',u:965});"); await tourner(2.25); await page.evaluate(()=>__salle.mettre(e=>{ e.mains.moi=e.mains.moi.filter(c=>c.u!==965); })); await tourner(.35); }
 if(q==='dame'){ await pose('D','♥'); await tourner(.55); await log(N[1]+' regarde une carte de '+N[0]+'.','jeu',"e.regard={par:'robot0',u:e.mains.moi[1].u,h:h};"); await tourner(2.15); }
 if(q==='valet'){ await pose('V','♠'); await tourner(.55); await log('🗡️ Valet noir : '+N[1]+' échange une carte de '+N[0]+' avec une de '+N[2]+'.','pouvoir',"var a=e.mains.moi[1]; e.mains.moi[1]=e.mains.robot1[2]; e.mains.robot1[2]=a; e.echange={a:{j:'moi',i:1},b:{j:'robot1',i:2},h:h,u:[e.mains.moi[1].u,a.u],reste:2};"); await tourner(2.0); await page.evaluate(()=>__salle.mettre(e=>{ e.echange=null; })); }
 if(q==='etoile'){ await pose('E','★'); await tourner(.6); await log('★ Étoile : '+N[2]+' ne jouera pas son prochain tour.','pouvoir',"e.bloques.robot1=true;"); await tourner(2.3); await log(N[2]+' est bloqué par l’étoile : il passe son tour.','etoile','e.bloques={};'); await tourner(1.0); }
 if(q==='joker'){ await pose('J',''); await tourner(.6); await log('Le joker de '+N[1]+' devient dame rouge.','jeu'); await tourner(2.0); }
 if(q==='coq'){ await log('🐓 TOC TOC ! '+N[1]+' coque. Il joue son tour, puis chacun joue une dernière fois.','coq',"e.coq={par:'robot0'};"); await tourner(3.4); await page.evaluate(()=>__salle.mettre(e=>{ e.coq=null; })); }
 if(q==='victoire'){ await page.evaluate(()=>__salle.victoire('moi')); await tourner(4.7); } }
await tourner(.3); console.log('images',k); };
