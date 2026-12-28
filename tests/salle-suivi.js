// une vraie manche contre des robots, en temps réel, sans dessiner : on note chaque carte de la défausse qui, une fois posée, se remet à bouger
// N=3 POLICES=1 DUREE=80 node tests/salle.js 393 660 tel suivi
module.exports=async({page})=>{ const DUREE=+(process.env.DUREE||80);
  const r=await page.evaluate(async(DUREE)=>{ const S=__salle, E=()=>S.el(), out={sauts:[],marges:[],etapes:[],lumiere:0,changes:0}, calme={}, der={}; let t0=performance.now(), tp=t0, k=0, agir=0, manche=0, cadres=0, avS='', sauteM={};
    const dors=ms=>new Promise(r=>setTimeout(r,ms));
    while(performance.now()-t0<DUREE*1000){ const now=performance.now(), dt=Math.min(.1,(now-tp)/1000); tp=now; S.pas(dt,1/dt); const sc=S.scene(), et=E().etat; if(!sc||!et){ await dors(30); continue; }
      const s=[sc.sabotZ.toFixed(3),sc.sabotE.toFixed(3),sc.mg&&sc.mg.h,sc.mg&&sc.mg.b].join('/'); if(s!==avS){ out.marges.push(((now-t0)/1000).toFixed(1)+' s '+s+' · '+et.phase+'/'+et.etape+(et.tour==='moi'?' (moi)':'')); avS=s; cadres++; }
      for(const u in sc.c){ const e=sc.c[u]; if(e.lieu!=='defausse'){ delete calme[u]; continue; } const bouge=!!e.a; if(bouge&&calme[u]){ out.sauts.push(((now-t0)/1000).toFixed(1)+' s carte '+u+(Number(u)===sc.dessus?' (dessus)':'')+' arc '+e.a.arc.toFixed(2)+' distance '+e.p.distanceTo(e.but.p).toFixed(3)+' · '+et.phase+'/'+et.etape); calme[u]=0; } if(!bouge) calme[u]=1; }
      /* je joue : je regarde mes cartes, je pioche, je jette */
      if(now-agir>900){ agir=now; const m=E().moi; try{ if(et.phase==='depart'&&!et.prets[m]) S.joue({type:'pret'}); else if(et.phase==='jeu'&&et.pouvoir&&et.pouvoir.par===m) S.joue({type:'passer'}); else if(et.phase==='jeu'&&et.tour===m&&et.etape==='debut') S.joue({type:'piocher'}); else if(et.phase==='jeu'&&et.tour===m&&et.etape==='decider') S.joue({type:'jeter'}); }catch(x){} }
      await dors(12); k++; }
    out.images=k; const et=E().etat; out.fin=et.phase+' défausse '+(et.defausse||[]).length; return out; },DUREE);
  console.log('images',r.images,'| fin',r.fin); console.log('cadres :\n  '+r.marges.join('\n  ')); console.log('cartes posées qui se remettent à bouger : '+r.sauts.length+(r.sauts.length?'\n  '+r.sauts.slice(0,30).join('\n  '):'')); console.log(r.sauts.length?'✗ ça bouge encore':'TOUT EST BON'); };
