// relancer UN pouvoir sans perdre les autres (départ et chaos), paires interdites, historique
let ko=0; const dire=(n,ok,x)=>{ if(!ok) ko++; console.log((ok?'✓ ':'✗ ')+n+(x!==undefined?' — '+x:'')); };
(async()=>{ const {nav,page}=await require('/tmp/sim/ouvrir.js')(process.argv[2]||'/home/claude/championnat.html');
const ev=s=>page.evaluate(s=>__ev(s),s), et=()=>ev(`(function(){ var p=folkloreEtat().partie; if(!p) return roue?{ch:roue.choisies,ma:roue.manches,tourne:!!roue.tourne}:null; var t=tirsDe(p); return {roue:t.roue||null,pv:pvTires(t),t:JSON.parse(JSON.stringify(t)),m:p.manches.length,regles:p.regles,att:chaosAttend(p)}; })()`);
const attendre=async(f,t=25000)=>{ const t0=Date.now(); while(Date.now()-t0<t){ if(await ev(f)) return true; await page.waitForTimeout(120); } return false; };
await page.click('#bjouer'); await page.waitForTimeout(1300);
await ev(`(function(){ var F=folkloreEtat(); F.nbPartie=3; F.nbManche=2; F.chaosForce=true; vue='folklore'; render(); })()`);
/* départ : un clic lance tout */
await page.click('[data-tourner]'); dire('un clic : 3 pouvoirs de roue puis 2 de machine',await attendre(`!!(roue&&!roue.tourne&&!pmAnim&&(roue.choisies||[]).length===3&&(roue.manches||[]).length===2)`,40000),JSON.stringify(await et()));
await page.waitForTimeout(900); let a=await et();
await page.click(`[data-relance-regle="${a.ma[0]}"]`); await attendre(`!!(roue&&!pmAnim&&(roue.manches||[]).length===2&&roue.manches.indexOf('${a.ma[0]}')<0)`); let b=await et();
dire('départ : ↻ sur un pouvoir de machine garde les 3 de roue et l’autre de machine',JSON.stringify(b.ch)===JSON.stringify(a.ch)&&b.ma.includes(a.ma[1])&&!b.ma.includes(a.ma[0]),a.ma+' → '+b.ma);
await page.waitForTimeout(900); await page.click(`[data-relance-regle="${b.ch[1]}"]`); await attendre(`!!(roue&&!roue.tourne&&roue.choisies.length===3&&roue.choisies.indexOf('${b.ch[1]}')<0)`); let c=await et();
dire('départ : ↻ sur un pouvoir de roue garde tout le reste',c.ch.length===3&&c.ch.includes(b.ch[0])&&c.ch.includes(b.ch[2])&&JSON.stringify(c.ma)===JSON.stringify(b.ma),b.ch+' → '+c.ch);
await page.waitForTimeout(800); await page.evaluate(()=>document.querySelector('[data-retourner]').click()); dire('« tout recommencer » demande de confirmer',await ev(`!!(roue&&roue.choisies.length===3)`),await page.textContent('[data-retourner]'));
/* partie en chaos, manche 2 */
await ev(`(function(){ var F=folkloreEtat(); F.partie={id:'x',debut:Date.now(),joueurs:D.joueurs.map(function(j){return j.id}),manches:[{scores:{j0:0,j1:5,j2:9,j3:12},coq:null}],elimines:[],scores:{},bonus:null,tirs:[{}],premier:null,second:null,fait:false,limite:D.limite,regles:['main5','inverse','paires','sept','de','chaos'],secret:null,roles:null,sansMachine:false,fruitsOn:false,fruits:[]}; roue=null; render(); })()`);
await page.click('[data-chaos-roue]'); await attendre(`!!(tirsDe(folkloreEtat().partie).roue&&!tirAnim)`,30000); await page.waitForTimeout(300); await page.click('[data-tir-pouvoir]');
dire('chaos : un clic tire les 2 pouvoirs de machine',await attendre(`!tirAnim&&pvTires(tirsDe(folkloreEtat().partie)).length===2`),JSON.stringify((await et()).pv));
/* on force des pouvoirs qui désignent quelqu'un, on tire, puis on relance */
await ev(`(function(){ var p=folkloreEtat().partie, t=tirsDe(p); t.roue=['vieuxport','paires','derby']; t.pouvoirs=['duel','feu']; t.pouvoir='duel'; render(); })()`);
for(let i=0;i<8;i++){ if(!await page.$('[data-tir-lancer]')) break; await page.click('[data-tir-lancer]'); await attendre(`!tirAnim`); await page.waitForTimeout(150); }
a=await et(); dire('les désignés sont tirés',!!(a.t.duel&&a.t.duel2&&a.t.feu&&a.t.vieuxport),JSON.stringify(a.t));
await page.screenshot({path:'/home/claude/sh/folk-chaos.png',fullPage:true});
await page.click('[data-pv-relance="feu"]'); await page.waitForTimeout(350); await page.screenshot({path:'/home/claude/sh/folk-relance.png'}); await attendre(`!tirAnim&&pvTires(tirsDe(folkloreEtat().partie)).length===2`); b=await et();
dire('chaos : ↻ machine ne touche ni la roue ni l’autre pouvoir ni ses désignés',JSON.stringify(b.roue)===JSON.stringify(a.roue)&&b.pv.includes('duel')&&!b.pv.includes('feu')&&b.t.duel===a.t.duel&&b.t.duel2===a.t.duel2&&b.t.vieuxport===a.t.vieuxport&&!b.t.feu,'feu → '+b.pv[1]);
await page.waitForTimeout(400); await ev(`fenFermee['m1:pouvoirs']=1; render();`); await page.evaluate(()=>{ const x=document.querySelector('[data-roue-relance="derby"]'); if(x) x.click(); }); if(!await ev('!!relRoue')){ await ev(`fenFermee={}; render();`); await page.click('[data-roue-relance="derby"]'); }
await page.waitForTimeout(500); await page.screenshot({path:'/home/claude/sh/folk-relroue.png'}); await attendre(`!tirAnim&&!relRoue`); c=await et();
dire('chaos : ↻ roue ne change que ce pouvoir',c.roue.length===3&&c.roue[0]==='vieuxport'&&c.roue[1]==='paires'&&c.roue[2]!=='derby'&&JSON.stringify(c.pv)===JSON.stringify(b.pv)&&c.t.duel===a.t.duel&&c.t.vieuxport===a.t.vieuxport,a.roue+' → '+c.roue);
await page.waitForTimeout(100); await page.reload(); await page.waitForTimeout(900); const garde=await ev(`(function(){ var t=tirsDe(folkloreEtat().partie); return JSON.stringify([t.roue,t.pouvoirs]); })()`); dire('gardé après rechargement',garde===JSON.stringify([c.roue,c.pv]),garde);
/* paires qui se gênent : on vérifie toutes les paires des deux sens, sur 4000 tirages */
const pb=await ev(`(function(){ var P=[['chouchou','troisvues'],['petitemain','troisvues'],['petitemain','chouchou'],['coqfeu','coqtard'],['silence','ambianceur'],['silence','chanson'],['zorna','tchatche'],['zorna','muet'],['tchatche','muet'],['figx2','roi2'],['figx2','roisgreve'],['roisgreve','roirouge'],['echange','gourmand'],['aveugle','mainsac'],['coqdouble','coqfeu']], mal=[]; P.forEach(function(x){ if(compatible(x[0],[x[1]])||compatible(x[1],[x[0]])) mal.push(x.join('+')); }); return mal; })()`); dire('les 15 paires contradictoires ne peuvent plus tomber ensemble',!pb.length,pb.join(', ')||undefined);
const inc=await ev(`REGLES.filter(function(r){ return (r.fache||[]).some(function(c){ return !regleDe(c); }); }).map(function(r){ return r.cle; })`); dire('aucune brouille vers un pouvoir qui n’existe pas',!inc.length,inc.join(',')||undefined);
/* désignés contradictoires jamais sur la même personne */
const meme=await ev(`(function(){ var p=folkloreEtat().partie, t=tirsDe(p), n=0; t.pouvoirs=['chouchou','puni']; delete t.puni; for(var i=0;i<400;i++){ t.chouchou=p.joueurs[i%4]; if(tirerJoueur(p,'puni',candidatsTir(p,'puni'))===t.chouchou) n++; } return n; })()`); dire('chouchou et puni jamais la même personne',meme===0,meme);
const tard=await ev(`(function(){ var p={manches:[1,1,1],joueurs:D.joueurs.map(function(j){return j.id}),elimines:[],scores:{}}; return [utileEnJeu('coqtard',p),utileEnJeu('coqtard',{manches:[1],joueurs:[]})]; })()`); dire('« coq bridé » sert à toutes les manches (règle du 27 décembre)',tard[0]===true&&tard[1]===true);
/* l'historique */
const h=await ev(`(function(){ var p=folkloreEtat().partie; p.manches.push({scores:{j0:0,j1:5,j2:9,j3:12},coq:null}); p.fait=true; p.premier='j0'; var f=ficheFolk(p); folkloreEtat().historique=[f]; folkloreEtat().partie=null; vue='folklore'; folkHist=true; render(); return JSON.stringify(f.tirs[1].roue); })()`); await page.waitForTimeout(200); const txt=await page.evaluate(()=>document.getElementById('app').textContent); dire('l’historique garde et montre les pouvoirs de roue de chaque manche',h.includes('paires')&&txt.includes('Paires bénies'),h);
dire('aucune erreur',!page.err.length,page.err.slice(0,3).join(' / ')||undefined); console.log(ko?ko+' PROBLEME(S)':'TOUT EST BON'); await nav.close(); })().catch(e=>{ console.log('ECHEC',e.message.slice(0,700)); process.exit(1); });
