// deux bruits différents : « fini » (sonnette, ding dong, sifflet, clap) et « coq » (toc toc toc), dans une vraie table bruyante
const S=require('./synth.js'), T=require('./outils.js'), X=T.X, {SR,U,rnd,Piste}=S;
const graines=(process.argv[2]||'7,21').split(',').map(Number), bilan={};
function ambiances(){ return {
 'calme':()=>new Piste(60,-62),
 'voix':()=>{ const P=new Piste(60,-60); voix(P,-34,-20); return P; },
 'cris':()=>{ const P=new Piste(60,-54); voix(P,-24,-12,true); return P; },
 'musique':()=>{ const P=new Piste(60,-52); batterie(P,-20); melodie(P,-24); return P; },
 'cris+musique':()=>{ const P=new Piste(60,-50); voix(P,-24,-13,true); batterie(P,-20); melodie(P,-24); return P; } }; }
function voix(P,d0,d1,fort){ let t=.6; while(t<P.x.length/SR-1){ P.poser(S.syl(fort),t,U(d0,d1)); t+=U(.13,.3); if(rnd()<.12) t+=U(.3,1); } }
function batterie(P,db){ const b=60/96; for(let t=.5,k=0;t<58;t+=b/2,k++){ if(k%4===0) P.poser(S.kick(),t,db); if(k%4===2) P.poser(S.caisse(),t,db-1); P.poser(S.hat(),t,db-11); } }
function melodie(P,db){ const g=[261.6,293.7,329.6,392,440,523.3,587.3,659.3,784,880]; for(let t=.5;t<58;t+=.3125) if(rnd()<.8) P.poser(S.note(g[Math.floor(rnd()*g.length)]*(rnd()<.4?2:1),.5),t,db+U(-4,3)); }
const FINI={sonnette:()=>({f:U(1900,3400)}),dingdong:()=>({f:U(620,1050)}),sifflet:()=>({f:U(2200,3300)}),clap:()=>({f:U(1000,1700)})};
for(const g of graines) for(const nom of Object.keys(FINI)){ S.graine(g*7919+nom.length); const salle=[{rt:.3,rv:-16},{rt:.5,rv:-13},{rt:.75,rv:-10}][g%3], o={...FINI[nom](),...salle}, ot={f:U(140,210),...salle};
 /* on apprend les deux, avec des voix légères autour */
 const cal=new Piste(12,-60); let t=.3; while(t<11){ cal.poser(S.syl(false),t,U(-40,-30)); t+=U(.2,.6); } for(let i=0;i<3;i++) cal.poser(S[nom](o),1+i*1.7+U(0,.3),U(-15,-9)); for(let i=0;i<3;i++) cal.poser(S.toc(ot),7+i*.24+U(0,.05),U(-12,-8));
 const sec=T.chocs(cal.x,SR).filter(k=>X.orSec(k.e)), ton=T.sons(cal.x,SR).filter(k=>X.orTon(k.e)); let F=null, K=null;
 const grp=(l,sim)=>{ let b=[]; l.forEach(a=>{ const q=l.filter(z=>sim(a.e,z.e)); if(q.length>b.length) b=q; }); return b; };
 const gt=grp(ton.filter(k=>k.t<6.5),(a,b)=>X.orPareil(a.t,b.t)>=.72&&Math.abs(a.n-b.n)<=16), gs=grp(sec.filter(k=>k.t<6.5),(a,b)=>X.orEcart(a.p,b.p)<=9.5&&Math.abs(a.n-b.n)<=16);
 if(nom==='clap'){ if(gs.length>=3) F={k:'sec',...X.orApprendre(gs.slice(0,3).map(k=>k.e))}; } else if(gt.length>=3) F=X.orApprendreTon(gt.slice(0,3).map(k=>k.e)); const gk=grp(sec.filter(k=>k.t>6.5),(a,b)=>X.orEcart(a.p,b.p)<=9.5&&Math.abs(a.n-b.n)<=16); if(gk.length>=3) K={k:'sec',...X.orApprendre(gk.slice(0,3).map(k=>k.e))};
 if(!F||!K){ console.log(nom,'graine',g,'PAS APPRIS',!!F,!!K,'tons',ton.length,'secs',sec.length); (bilan[nom]=bilan[nom]||{n:0}).rate=(bilan[nom].rate||0)+1; continue; }
 const A=ambiances(); for(const amb in A){ const P=A[amb](), qf=[], qk=[]; for(let i=0;i<14;i++){ const a=1.5+i*4.1+U(-.4,.4); P.poser(S[nom](o),a,U(-17,-8)); qf.push(a); const c=a+2+U(-.3,.3), db=U(-15,-7), n=3; for(let j=0;j<n;j++) P.poser(S.toc(ot),c+j*U(.17,.28),db+U(-3,2)); qk.push(c); }
  /* gêneurs : verres, clés, bips, cartes posées, un seul toc isolé */
  for(let i=0;i<14;i++){ const a=3.2+i*4.1+U(-.2,.2); const z=i%5; P.poser(z===0?S.verre():z===1?S.cles():z===2?S.bip(1180,.08):z===3?S.salle(S.clap({f:500,rt:.3,rv:-14}),.3,-14):S.toc(ot),a+.75,z===3?U(-28,-20):U(-22,-12)); }
  const hits=[]; T.chocs(P.x,SR).forEach(k=>{ let b=null; if(F.k==='sec'&&X.orReconnu(k.e,F,10)) b={r:'f',d:X.orEcart(k.e.p,F.p)}; if(X.orReconnu(k.e,K,10)){ const d=X.orEcart(k.e.p,K.p); if(!b||d<b.d) b={r:'k',d}; } if(b) hits.push({t:k.t,r:b.r}); }); if(F.k==='ton') T.sons(P.x,SR).forEach(k=>{ if(X.orReconnuTon(k.e,F,10)) hits.push({t:k.t,r:'f'}); }); hits.sort((a,b)=>a.t-b.t);
  const passes=[], coqs=[]; let dp=-9, toc=[], dc=-9; hits.forEach(h=>{ if(h.r==='f'){ if(h.t-dp>1){ dp=h.t; passes.push(h.t); } } else { toc=toc.filter(x=>h.t-x<.48); toc.push(h.t); if(toc.length>=2&&h.t-dc>1.3){ dc=h.t; coqs.push(h.t); toc=[]; } } });
  const vu=(l,q,d)=>q.filter(a=>l.some(x=>x>a-.08&&x<a+d)).length, faux=(l,q,d)=>l.filter(x=>!q.some(a=>x>a-.08&&x<a+d)).length; const b=(bilan[nom]=bilan[nom]||{})[amb]=(bilan[nom]||{})[amb]||{f:0,ff:0,k:0,fk:0,n:0}; b.n+=14; b.f+=vu(passes,qf,.2+(nom==='dingdong'?.5:0)); b.ff+=faux(passes,qf,.2+(nom==='dingdong'?.5:0)); b.k+=vu(coqs,qk,.8); b.fk+=faux(coqs,qk,.8); } }
for(const n in bilan){ console.log('\n« '+n+' » pour passer, toc toc toc pour le coq'+(bilan[n].rate?' (pas appris : '+bilan[n].rate+')':'')); for(const a in bilan[n]) if(bilan[n][a].n) console.log('  '+a.padEnd(13),'passes',(bilan[n][a].f+'/'+bilan[n][a].n).padEnd(6),'fausses',String(bilan[n][a].ff).padEnd(3),'| coqs',(bilan[n][a].k+'/'+bilan[n][a].n).padEnd(6),'faux',bilan[n][a].fk); }
