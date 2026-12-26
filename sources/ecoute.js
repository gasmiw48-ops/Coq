/* ============================================================
   L'OREILLE : passer au joueur suivant sans toucher l'écran
   La table choisit deux bruits : un pour « j'ai fini » (une sonnette, un clap…), un autre
   pour le coq (toc toc toc). Chacun est appris en trois fois.
   Le son est analysé sur l'appareil, rien n'est enregistré ni envoyé.
   ============================================================ */

/* ---------- 1. repérer un bruit ----------
   Reçoit le son par petits blocs. Un bruit qui compte, c'est un bond d'au moins 8 dB en
   moins de 9 ms, bien au-dessus du bruit de fond. Rend alors 10 ms avant et « duree » après.
   Deux en parallèle : un pour les bruits secs (75 ms, tout le spectre), un pour les sons qui
   tiennent, comme une sonnette (230 ms, seulement les aigus : les voix gênent bien moins).
   (Autonome : elle tourne aussi dans le fil audio du navigateur.) */
function orDetecteur(sr,coupe,duree){
  var N=16384, M=N-1, b=new Float32Array(N), w=0, h=new Float32Array(24), hi=0, fond=1e-7, att=-1, repos=0, x1=0, y1=0, y2=0, x2=0, k1=Math.exp(-6.2832*(coupe||70)/sr), avant=Math.round(sr*.010), apres=Math.round(sr*(duree||.075)), niv=0, pic=0, tot=Math.round(sr*.012);
  var o={niveau:function(){ return niv; }, fond:function(){ return fond; }, bloc:function(c){
    var n=c.length, e=0, i, k, sortie=null;
    for(i=0;i<n;i++){ var v=c[i], y=k1*(y1+v-x1); x1=v; y1=y; var z=k1*(y2+y-x2); x2=y; y2=z; b[w]=z; w=(w+1)&M; e+=z*z; }
    e/=n; niv=e>niv?e:niv*.93; var av=1e-12, bl=n/sr;
    var k0=Math.max(2,Math.round(.0075/bl)), kf=Math.min(23,Math.round(.026/bl)); for(k=k0;k<=kf;k++){ var q=h[(hi-k+24)%24]; if(q>av) av=q; }
    h[hi]=e; hi=(hi+1)%24;
    /* un choc bien plus fort arrive pendant qu'on écoutait un petit bruit : c'est lui qu'on garde */
    if(att>tot&&e>pic*3&&e>av*4&&e>2e-6){ att=0; pic=0; }
    if(att>=0){ att+=n; if(e>pic) pic=e; if(att>=apres){ sortie=new Float32Array(avant+apres); var d=(w-att-avant+N*2)&M; for(i=0;i<sortie.length;i++) sortie[i]=b[(d+i)&M]; att=-1; repos=0; } }
    else if(e>2e-6&&e>av*6.3&&e>fond*12){ att=n; pic=e; }
    if(att<0) fond+=(e-fond)*(e<fond?.06:.0025); else fond+=(e-fond)*.0004;
    return sortie; }};
  return o;
}

/* ---------- 2. à quoi il ressemble ---------- */
function orFFT(re,im){ var n=re.length,i,j=0,k; for(i=1;i<n;i++){ var bit=n>>1; for(;j&bit;bit>>=1) j^=bit; j^=bit; if(i<j){ k=re[i];re[i]=re[j];re[j]=k; k=im[i];im[i]=im[j];im[j]=k; } }
  for(var L=2;L<=n;L<<=1){ var a=-2*Math.PI/L, wr=Math.cos(a), wi=Math.sin(a); for(i=0;i<n;i+=L){ var cr=1,ci=0; for(k=0;k<L/2;k++){ var p=i+k,q=p+L/2,tr=re[q]*cr-im[q]*ci,ti=re[q]*ci+im[q]*cr; re[q]=re[p]-tr; im[q]=im[p]-ti; re[p]+=tr; im[p]+=ti; var t=cr*wr-ci*wi; ci=cr*wi+ci*wr; cr=t; } } } }
var OR_B=14;
/* l'empreinte d'un bruit sec : son timbre (14 bandes, sans le volume), sa force, sa vitesse d'attaque et d'extinction */
function orEmpreinte(s,sr){
  var av=Math.round(sr*.010), pas=Math.round(sr*.003), n=Math.floor(s.length/pas), E=[], i, k, mx=0, im=0;
  for(k=0;k<n;k++){ var e=0; for(i=0;i<pas;i++){ var v=s[k*pas+i]; e+=v*v; } e/=pas; E.push(e); if(e>mx){ mx=e; im=k; } }
  var moy=function(a,b){ var t=0,c=0; for(k=Math.max(0,a);k<Math.min(n,b);k++){ t+=E[k]; c++; } return c?t/c:0; }, dB=function(x){ return 10*Math.log10(x+1e-12); };
  var N=2048, re=new Float32Array(N), im2=new Float32Array(N), d=Math.max(0,av-Math.round(sr*.001)), len=Math.min(N,s.length-d,Math.round(sr*.042));
  for(i=0;i<len;i++) re[i]=s[d+i]*(i<len*.5?1:.5+.5*Math.cos(Math.PI*(i-len*.5)/(len*.5))); orFFT(re,im2);
  var P=[], f0=90, f1=9500, somme=0, logs=0, nb=0; for(k=0;k<OR_B;k++){ var a=f0*Math.pow(f1/f0,k/OR_B), b=f0*Math.pow(f1/f0,(k+1)/OR_B), i0=Math.max(1,Math.round(a*N/sr)), i1=Math.max(i0+1,Math.round(b*N/sr)), t=0; for(i=i0;i<i1&&i<N/2;i++){ var m=re[i]*re[i]+im2[i]*im2[i]; t+=m; somme+=m; logs+=Math.log(m+1e-14); nb++; } P.push(t/(i1-i0)); }
  var pm=Math.max.apply(null,P)+1e-14, D=P.map(function(p){ return Math.max(-34,10*Math.log10(p/pm+1e-9)); }), mo=D.reduce(function(x,y){ return x+y; },0)/OR_B;
  /* la platitude : proche de 0 pour une note pure (bip, voyelle), plus haute pour un vrai choc */
  return {p:D.map(function(x){ return Math.round((x-mo)*10)/10; }),n:Math.round(dB(mx)*10)/10,d:Math.round((dB(moy(Math.round(.045*sr/pas),n))-dB(mx))*10)/10,m:Math.round((dB(moy(Math.round(.028*sr/pas),Math.round(.045*sr/pas)))-dB(mx))*10)/10,a:Math.round((im*pas-av)/sr*1000),v:Math.round((dB(mx)-dB(moy(0,3)))*10)/10,f:Math.exp(logs/nb)/(somme/nb+1e-14)};
}
function orEcart(a,b){ var s=0,w=0; for(var i=0;i<OR_B;i++){ var x=a[i]-b[i], q=1+.5*Math.max(0,Math.max(a[i],b[i]))/10; s+=x*x*q; w+=q; } return Math.sqrt(s/w); }
/* un bruit sec tout court : ça claque et ça s'éteint (une voix, elle, continue) */
function orSec(e){ return e.a<=14&&e.v>=9&&e.d<=-9&&e.m<=-4&&e.f>.004; }
/* l'empreinte moyenne des trois essais */
function orApprendre(l){
  var p=[], i, n=l.map(function(e){ return e.n; }).sort(function(a,b){ return a-b; }); for(i=0;i<OR_B;i++) p.push(l.reduce(function(s,e){ return s+e.p[i]; },0)/l.length);
  var ec=l.map(function(e){ return orEcart(e.p,p); }), mx=Math.max.apply(null,ec); return {p:p,n:n[Math.floor(n.length/2)],min:n[0],d:Math.max.apply(null,l.map(function(e){ return e.d; })),t:Math.max(6.2,Math.min(9,mx*1.5+2.6)),mv:null};
}
/* marge : jusqu'à combien de dB plus faible que les essais on accepte (pièce calme : plus, bruyante : moins) */
function orReconnu(e,r,marge){ return orSec(e)&&e.n>=r.n-marge&&e.d<=Math.max(-9,r.d+7)&&orEcart(e.p,r.p)<=r.t; }
/* une sonnette, un verre, un sifflet : un son qui tient. On relève ses notes (au 1/24 d'octave, de 480 Hz à
   10 kHz) un peu après l'attaque : la même sonnette fait toujours les mêmes, une voix ou un verre, d'autres. */
var OR_T=106;
function orTimbre(s,sr){
  var av=Math.round(sr*.010), pas=Math.round(sr*.004), n=Math.floor(s.length/pas), E=[], i, k, mx=0, im=0, m;
  for(k=0;k<n;k++){ var e=0; for(i=0;i<pas;i++){ var v=s[k*pas+i]; e+=v*v; } e/=pas; E.push(e); if(e>mx){ mx=e; im=k; } }
  var dB=function(x){ return 10*Math.log10(x+1e-12); }, moy=function(a,b){ var t=0,c=0; for(k=Math.max(0,a);k<Math.min(n,b);k++){ t+=E[k]; c++; } return c?t/c:0; };
  for(im=0;im<n-1&&E[im]<mx*.3;) im++;   /* le moment où ça part, pas le plus fort : un sifflet monte puis tient */
  var N=8192, re=new Float32Array(N), im2=new Float32Array(N), d=av+Math.round(sr*.030), len=Math.min(N,s.length-d); if(len<N/4) return null;
  for(i=0;i<len;i++) re[i]=s[d+i]*(.5-.5*Math.cos(2*Math.PI*i/(len-1))); orFFT(re,im2);
  var P=[], pm=1e-14, tot=0, h=0; for(k=0;k<OR_T;k++){ var i0=Math.floor(480*Math.pow(2,k/24)*N/sr), i1=Math.max(i0+1,Math.ceil(480*Math.pow(2,(k+1)/24)*N/sr)), t=0; for(i=i0;i<=i1&&i<N/2;i++){ m=re[i]*re[i]+im2[i]*im2[i]; if(m>t) t=m; } P.push(t); tot+=t; if(t>pm){ pm=t; h=k; } }
  var D=P.map(function(p){ return Math.max(0,30+10*Math.log10(p/pm+1e-9)); }), F=P.slice().sort(function(x,y){ return y-x; }), c=0; for(k=0;k<8;k++) c+=F[k];
  return {t:D.map(function(x,q){ return Math.round(Math.max(x,.75*(D[q-1]||0),.75*(D[q+1]||0))); }),n:Math.round(dB(mx)*10)/10,r:Math.round((dB(moy(Math.round(.13*sr/pas),n))-dB(mx))*10)/10,
    a:Math.round((im*pas-av)/sr*1000),v:Math.round((dB(mx)-dB(moy(0,2)))*10)/10,c:Math.round(c/(tot+1e-14)*100)/100,h:Math.round(480*Math.pow(2,h/24))};
}
/* de 0 (rien à voir) à 1 (la même sonnette) */
function orPareil(a,b){ var s=0,x=0,y=0; for(var i=0;i<OR_T;i++){ s+=a[i]*b[i]; x+=a[i]*a[i]; y+=b[i]*b[i]; } return x&&y?s/Math.sqrt(x*y):0; }
/* un son qui tient : attaque franche, encore là 130 ms plus tard, et fait de quelques notes seulement */
function orTon(e){ return !!e&&e.a<=26&&e.v>=8&&e.r>=-26&&e.c>=.42&&e.h>=620; }
function orApprendreTon(l){
  var i, t=[], m=1, n=l.map(function(e){ return e.n; }).sort(function(a,b){ return a-b; }), r=l.map(function(e){ return e.r; }); for(i=0;i<OR_T;i++) t.push(Math.round(l.reduce(function(s,e){ return s+e.t[i]; },0)/l.length));
  l.forEach(function(a,i){ l.forEach(function(b,j){ if(j>i) m=Math.min(m,orPareil(a.t,b.t)); }); }); return {k:'ton',t:t,n:n[Math.floor(n.length/2)],r:Math.min.apply(null,r),s:Math.max(.56,Math.min(.8,m-.16))};
}
function orReconnuTon(e,r,marge){ return orTon(e)&&e.c>=.55&&e.n>=r.n-marge-3&&e.r>=r.r-11&&orPareil(e.t,r.t)>=r.s; }

/* ---------- 3. les deux bruits ----------
   fini : « j'ai fini », on passe au joueur suivant. coq : quelqu'un a coqué.
   Chacun a son bruit. On peut aussi prendre le même pour les deux (deux fois de suite = coq). */
var OR_BRUITS={
  sonnette:{e:'\u{1F6CE}\uFE0F',n:'Sonnette',tete:'Fais sonner 3 fois',dit:'Laisse une seconde entre chaque coup.'},
  clap:{e:'\u{1F44F}',n:'Clap',tete:'Clape 3 fois',dit:'Depuis vos places, comme pendant la partie.'},
  toc:{e:'\u270A',n:'Toc',tete:'Toque 3 fois sur la table',dit:'Pose l’appareil sur la table : toc toc toc.'},
  autre:{e:'\u{1F3B5}',n:'Autre bruit',tete:'Fais ton bruit 3 fois',dit:'Un sifflet, un verre, un claquement de doigts… court et bien net.'},
  double:{e:'\u00D72',n:'Deux fois'},
  non:{e:'\u{1F446}',n:'Le bouton'}
};
var OR_MARGE={calme:14,normal:10,bruyant:6};
var OR={etat:'non',ac:null,flux:null,noeud:null,src:null,sr:44100,plan:[],pas:0,sec:[],ton:[],nb:0,refs:{},sourd:0,passe:0,un:0,tocs:[],min:null,niv:0,err:'',mv:null,tour:0,garde:null,garder:0};
function orLs(k,v){ try{ if(v===undefined) return localStorage.getItem('coq:oreille-'+k); if(v===null) localStorage.removeItem('coq:oreille-'+k); else localStorage.setItem('coq:oreille-'+k,v); }catch(e){} return null; }
function orChoix(role){ var v=orLs('b-'+role); if(role==='fini') return OR_BRUITS[v]&&v!=='double'&&v!=='non'?v:'sonnette'; return OR_BRUITS[v]?v:'toc'; }
/* où est rangée l'empreinte : « autre » n'est pas le même bruit pour finir et pour coquer */
function orClef(role){ var b=orChoix(role); return b==='double'?orClef('fini'):b==='non'?null:b==='autre'?'autre-'+role:b; }
function orMemes(){ return orClef('coq')!==null&&orClef('coq')===orClef('fini'); }
function orLieu(){ var l=orLs('lieu'); return OR_MARGE[l]?l:'normal'; }
function orRef(k){ try{ var r=JSON.parse(orLs('r-'+k)||'null'); return r&&(r.k==='ton'?r.t&&r.t.length===OR_T:r.p&&r.p.length===OR_B)?r:null; }catch(e){ return null; } }
function orPossible(){ return !!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&(window.AudioContext||window.webkitAudioContext))&&!dansClaude(); }
function orActif(){ return OR.etat==='ecoute'; }

/* ---------- 4. le micro ---------- */
function orDemarrer(refaire){
  orCouper(); OR.etat='demande'; OR.err=''; OR.refs={}; OR.plan=[];
  ['fini','coq'].forEach(function(role){ var k=orClef(role); if(!k||OR.plan.some(function(p){ return p.k===k; })) return; var ref=refaire?null:orRef(k); if(ref) OR.refs[k]=ref; else OR.plan.push({role:role,k:k,b:orChoix(role)}); });
  OR.pas=0; orEtape(); orAfficher();
  try{ if(dictee&&dictee.active&&dictee.active()) dictee.stop(); }catch(e){}
  /* sur téléphone, les secousses de la table confirment les tocs (iPhone demande la permission) */
  var tocs=orClef('fini')==='toc'||orClef('coq')==='toc', bouge=Promise.resolve(); if(tocs&&typeof DeviceMotionEvent!=='undefined'&&DeviceMotionEvent.requestPermission) try{ bouge=DeviceMotionEvent.requestPermission().catch(function(){}); }catch(e){}
  var moi=OR.tour=(OR.tour||0)+1, AC=window.AudioContext||window.webkitAudioContext; try{ if(navigator.audioSession) navigator.audioSession.type='play-and-record'; }catch(e){}
  var ac; try{ ac=OR.ac=new AC(); if(ac.resume) ac.resume(); }catch(e){ orRate({name:'NotSupportedError'}); return; }
  bouge.then(function(){ return navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:1}}); }).then(function(f){
    if(moi!==OR.tour){ f.getTracks().forEach(function(t){ t.stop(); }); try{ ac.close(); }catch(e){} return; }
    OR.flux=f; OR.sr=ac.sampleRate; OR.src=ac.createMediaStreamSource(f); if(ac.state==='suspended') ac.resume();
    f.getTracks().forEach(function(t){ t.onended=function(){ if(OR.flux===f) orRate({name:'Ended'}); }; });
    var muet=ac.createGain(); muet.gain.value=0; muet.connect(ac.destination);
    return orNoeud(ac).then(function(n){ if(moi!==OR.tour) return; OR.noeud=n; OR.src.connect(n); n.connect(muet);
      if(tocs){ OR.mv={g:null,l:[],bruit:.05}; window.addEventListener('devicemotion',orBouge); }
      OR.sourd=Date.now()+500; OR.garder=Date.now(); clearInterval(OR.garde); OR.garde=setInterval(orGarde,4000);
      if(OR.plan.length){ OR.etat='essais'; orOuvrir(); } else orEcouter(); }); }).catch(function(e){ if(moi===OR.tour) orRate(e||{}); });
}
/* le repérage tourne dans le fil audio ; les vieux navigateurs passent par le fil principal */
function orNoeud(ac){
  function secours(){ var n=ac.createScriptProcessor(1024,1,1), d=orDetecteur(ac.sampleRate,70,.075), g=orDetecteur(ac.sampleRate,1800,.23), k=0; n.onaudioprocess=function(e){ var c=e.inputBuffer.getChannelData(0); for(var i=0;i+128<=c.length;i+=128){ var m=c.subarray(i,i+128), s=d.bloc(m), t=g.bloc(m); if(s) orChoc(s); if(t) orSon(t); } if(++k%3===0) orNiveau(d.niveau()); }; return n; }
  if(!ac.audioWorklet||typeof AudioWorkletNode==='undefined') return Promise.resolve(secours());
  var code='var F='+orDetecteur.toString()+';registerProcessor("oreille",class extends AudioWorkletProcessor{constructor(){super();this.d=F(sampleRate,70,.075);this.g=F(sampleRate,1800,.23);this.n=0;}process(I){var c=I[0]&&I[0][0];if(c){var s=this.d.bloc(c),t=this.g.bloc(c);if(s)this.port.postMessage({s:s},[s.buffer]);if(t)this.port.postMessage({t:t},[t.buffer]);if(++this.n%24===0)this.port.postMessage({v:this.d.niveau()});}return true;}});';
  var url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
  return ac.audioWorklet.addModule(url).then(function(){ URL.revokeObjectURL(url); var n=new AudioWorkletNode(ac,'oreille',{numberOfInputs:1,numberOfOutputs:1,channelCount:1}); n.port.onmessage=function(e){ if(e.data.s) orChoc(e.data.s); else if(e.data.t) orSon(e.data.t); else orNiveau(e.data.v); }; return n; },function(){ return secours(); });
}
function orCouper(){
  OR.tour=(OR.tour||0)+1; clearTimeout(OR.min); clearInterval(OR.garde); OR.un=0; OR.tocs=[]; window.removeEventListener('devicemotion',orBouge); OR.mv=null;
  try{ if(OR.src) OR.src.disconnect(); if(OR.noeud) OR.noeud.disconnect(); }catch(e){} if(OR.flux) OR.flux.getTracks().forEach(function(t){ t.onended=null; t.stop(); });
  try{ if(OR.ac&&OR.ac.close) OR.ac.close(); }catch(e){} try{ if(navigator.audioSession) navigator.audioSession.type='auto'; }catch(e){}
  OR.flux=OR.ac=OR.src=OR.noeud=null; OR.etat='non'; OR.niv=0;
}
function orArreter(dire){ var etait=OR.etat; orCouper(); orAfficher(); if(dire&&etait!=='non') toast('Je n’écoute plus'); }
function orRate(e){ var n=e.name||''; orCouper(); OR.err=/NotAllowed|Security|Permission/.test(n)?'Le micro est refusé. Autorise-le pour ce site dans les réglages du navigateur, ou prends le grand bouton.':/NotFound|Overconstrained|Devices/.test(n)?'Je ne trouve pas de micro sur cet appareil. Prends le grand bouton, ou écoute avec le téléphone.':n==='Ended'?'Le micro s’est coupé. Touche « Écouter » pour le relancer.':'Le micro ne répond pas. Ferme les autres applis qui l’utilisent, ou prends le grand bouton.'; orOuvrir(); }
/* plus de table ni de chrono à l'écran : on lâche le micro */
function orGarde(){ if(ARB.marche||document.getElementById('arb-tb')||document.getElementById('arb-fen')||document.getElementById('or-fen')||document.getElementById('arb-buzz')) OR.garder=Date.now(); if(Date.now()-OR.garder>25000||(document.hidden&&!ARB.marche)) orArreter(false); }
/* les secousses : l'écart à la pesanteur, et le bruit habituel de la table */
function orBouge(e){ var a=e.accelerationIncludingGravity||e.acceleration, m=OR.mv; if(!m||!a||a.x===null||a.x===undefined) return; if(!m.g){ m.g=[a.x,a.y,a.z]; return; } var x=a.x-m.g[0], y=a.y-m.g[1], z=a.z-m.g[2], d=Math.sqrt(x*x+y*y+z*z); m.g[0]+=x*.08; m.g[1]+=y*.08; m.g[2]+=z*.08; m.l.push([performance.now(),d]); if(m.l.length>40) m.l.shift(); m.bruit+=(Math.min(d,m.bruit*4+.02)-m.bruit)*.02; }
function orSecousse(){ var m=OR.mv; if(!m||!m.l.length) return null; var t=performance.now(), p=0; m.l.forEach(function(q){ if(t-q[0]<280) p=Math.max(p,q[1]); }); return {p:p,b:m.bruit}; }
function orNiveau(v){ OR.niv=v; var b=document.querySelector('#or-fen .or-niv i'); if(b) b.style.transform='scaleX('+Math.max(0,Math.min(1,(10*Math.log10(v+1e-9)+62)/50)).toFixed(3)+')'; }

/* ---------- 5. un bruit vient d'arriver ---------- */
/* un bruit sec : clap, toc, claquement de doigts */
function orChoc(s){
  if(Date.now()<OR.sourd) return; var e=orEmpreinte(s,OR.sr), v=orSecousse(); if(v) e.mv=v.p>Math.max(.12,v.b*3)?v.p:0; if(!orSec(e)) return;
  if(OR.etat==='essais'){ orEssai('sec',e); return; } if(OR.etat!=='ecoute') return;
  var t=Date.now(), marge=OR_MARGE[orLieu()], bon=null;
  Object.keys(OR.refs).forEach(function(k){ var r=OR.refs[k]; if(r.k==='ton') return;
    /* juste après un premier signal, on tend l'oreille pour la suite */
    var suite=(OR.un&&t-OR.un<500)||(OR.tocs.length&&t-OR.tocs[OR.tocs.length-1]<500); if(!orReconnu(e,suite?{p:r.p,n:r.n,d:r.d,t:r.t+1.6}:r,marge+(suite?4:0))) return;
    /* téléphone posé sur la table : le toc doit aussi la faire vibrer */
    if(r.mv&&v&&v.b<.12&&e.mv<r.mv*.22) return; var d=orEcart(e.p,r.p); if(!bon||d<bon.d) bon={k:k,d:d}; });
  if(bon) orEntendu(bon.k,false);
}
/* un son qui tient : sonnette, sifflet, verre */
function orSon(s){
  if(Date.now()<OR.sourd) return; var e=orTimbre(s,OR.sr); if(!orTon(e)) return; if(OR.etat==='essais'){ orEssai('ton',e); return; } if(OR.etat!=='ecoute') return;
  var bon=null, marge=OR_MARGE[orLieu()]; Object.keys(OR.refs).forEach(function(k){ var r=OR.refs[k]; if(r.k!=='ton'||!orReconnuTon(e,r,marge)) return; var d=1-orPareil(e.t,r.t); if(!bon||d<bon.d) bon={k:k,d:d}; }); if(bon) orEntendu(bon.k,true);
}
/* l'apprentissage : trois bruits qui se ressemblent, dans n'importe quel ordre */
function orEtape(){ OR.sec=[]; OR.ton=[]; OR.nb=0; OR.rates=0; }
function orEssai(genre,e){
  var p=OR.plan[OR.pas]; if(!p||(genre==='ton'&&(p.b==='toc'||p.b==='clap'||e.c<.88||e.v<14))) return;   /* une voix a bien plus de notes mélangées qu'une sonnette */ var l=OR[genre], bon=null; l.push(e); if(l.length>9) l.shift(); OR.rates++;
  l.forEach(function(a){ var g=l.filter(function(b){ return Math.abs(a.n-b.n)<=16&&(genre==='ton'?orPareil(a.t,b.t)>=.72:orEcart(a.p,b.p)<=9.5); }); if(!bon||g.length>bon.length) bon=g; });
  if(genre==='sec'&&(p.b==='sonnette')&&OR.ton.length) return;   /* le petit choc de la sonnette : c'est sa note qui compte */
  if(bon.length>OR.nb){ OR.nb=Math.min(3,bon.length); try{ vibrer('clic'); }catch(x){} } if(p.b!=='toc') OR.sourd=Date.now()+220;
  if(bon.length>=3){ var r, d=bon.slice(-3); if(genre==='ton') r=orApprendreTon(d); else { r=orApprendre(d); r.k='sec'; var mv=d.map(function(x){ return x.mv||0; }); if(p.b==='toc'&&Math.min.apply(null,mv)>0) r.mv=mv.sort(function(a,b){ return a-b; })[1]; }
    OR.refs[p.k]=r; orLs('r-'+p.k,JSON.stringify(r)); OR.pas++; OR.sourd=Date.now()+900; retour('coqOk'); if(OR.pas>=OR.plan.length){ orEcouter(true); return; } orEtape(); }
  orAfficher();
}
function orEcouter(neuf){ OR.etat='ecoute'; OR.sourd=Date.now()+900; if(typeof syncDiffuser==='function') syncDiffuser({oreille:1}); if(!neuf&&!document.getElementById('or-fen')) toast('J’écoute','ok'); orAfficher(); arbAfficher(); }
/* l'autre appareil vient de se mettre à écouter : un seul suffit, sinon chaque bruit compterait deux fois */
function orRecu(){ if(OR.etat!=='non'){ orArreter(false); toast('C’est l’autre appareil qui écoute maintenant'); } }
/* que veut dire ce bruit ? */
function orEntendu(k,tient){
  var t=Date.now(), fini=orClef('fini')===k, coq=orClef('coq')===k;
  if(fini&&coq){ orSignal(tient); return; }
  orFlash(fini?'fini':'coq'); if(!ARB.marche) return;
  if(fini){ if(t-OR.passe<1000) return; OR.passe=t; if(tient) ARB.sonne=ARB.n+1; /* la vraie sonnette a déjà sonné */ arbPasser(); OR.sourd=Math.max(OR.sourd,Date.now()+(tient?250:500)); return; }
  if(ARB.coq) return;
  /* un son qui tient suffit ; un bruit sec doit se répéter (un seul toc, c'est un verre qu'on pose) */
  if(!tient){ OR.tocs=OR.tocs.filter(function(x){ return t-x<500; }); OR.tocs.push(t); if(OR.tocs.length<2) return; OR.tocs=[]; }
  arbCoq(); OR.sourd=Date.now()+1300;
}
/* un seul bruit pour les deux : une fois, au suivant (le temps de voir s'il y en a un deuxième) ; deux fois de suite, coq */
function orSignal(tient){
  var t=Date.now(), fen=tient?900:480; orFlash(OR.un&&t-OR.un<fen?'coq':'fini'); if(!ARB.marche) return;
  if(OR.un&&t-OR.un<fen){ clearTimeout(OR.min); OR.un=0; OR.sourd=t+1100; arbCoq(); return; }
  if(ARB.coq){ OR.sourd=t+650; arbPasser(); return; }
  OR.un=t; clearTimeout(OR.min); OR.min=setTimeout(function(){ OR.un=0; if(!ARB.marche) return; OR.sourd=Date.now()+600; arbPasser(); },fen-50);
}
function orFlash(role){ document.querySelectorAll('[data-or-vu]').forEach(function(x){ var v=x.getAttribute('data-or-vu'); if(v!=='1'&&v!==role) return; x.classList.remove('vu'); void x.offsetWidth; x.classList.add('vu'); }); }

/* ---------- 6. la fenêtre ---------- */
function orCases(role,l){ var sur=orChoix(role); return '<div class="or-g" role="radiogroup" aria-label="'+(role==='fini'?'Le bruit pour dire que tu as fini':'Le bruit pour coquer')+'">'+l.map(function(b){ var B=OR_BRUITS[b], n=b==='toc'&&role==='coq'?'Toc toc toc':B.n; return '<button role="radio" aria-checked="'+(sur===b)+'" class="'+(sur===b?'on':'')+'" data-or-b="'+role+':'+b+'"><span>'+B.e+'</span>'+n+'</button>'; }).join('')+'</div>'; }
function orFenetre(){
  var x='<button class="fen-x" data-or-fermer="1" aria-label="Fermer">\u2715</button>';
  if(OR.etat==='essais'||OR.etat==='demande'){ var p=OR.plan[OR.pas], B=p&&OR_BRUITS[p.b], tot=OR.plan.length;
    return x+(tot>1?'<p class="or-pas">'+(p&&p.role==='coq'?'Pour coquer':'Pour dire « j’ai fini »')+', '+(OR.pas+1)+' sur '+tot+'</p>':'')+'<h2>'+(p?B.tete:'J’ouvre le micro')+'</h2><p class="or-i">'+(p?B.dit:'')+'</p>'
      +(p?'<div class="or-3" data-n="'+OR.nb+'"><i></i><i></i><i></i></div>':'')+'<div class="or-niv" aria-hidden="true"><i></i></div>'
      +'<p class="or-m" aria-live="polite">'+(OR.etat==='demande'?'Autorise le micro…':OR.rates>=5&&OR.nb<3?'Pas assez ressemblants. Encore un, bien net.':OR.nb?'Encore '+(3-OR.nb)+'.':'J’écoute.')+'</p>'
      +'<button class="btn" data-or-arret="1">Retour</button><p class="or-p">Le son est analysé sur l’appareil. Rien n’est enregistré.</p>'; }
  var f=orChoix('fini'), c=orChoix('coq'), F=OR_BRUITS[f], C=OR_BRUITS[c], memes=orMemes();
  if(OR.etat==='ecoute') return x+'<h2>J’écoute</h2><p class="or-i">Essaie : la ligne s’allume quand je reconnais ton bruit.</p>'
    +'<div class="or-ligne" data-or-vu="fini"><span>'+F.e+'</span><div><b>'+(memes?'Une fois':F.n)+'</b><small>au joueur suivant</small></div></div>'
    +'<div class="or-ligne" data-or-vu="coq"><span>'+(memes?F.e+F.e:c==='toc'?'\u270A\u270A\u270A':c==='non'?'\u{1F413}':C.e)+'</span><div><b>'+(memes?'Deux fois de suite':c==='toc'?'Toc toc toc':c==='non'?'Le bouton Coq':C.n)+'</b><small>coq : chacun des autres joue un dernier tour</small></div></div>'
    +'<button class="btn p xl" data-or-go="1">'+(ARB.marche?'Retour au chrono':'Lancer le chrono')+'</button>'
    +'<h3 class="rv-st">Autour de la table, c’est…</h3><div class="arb-s">'+[['calme','Calme'],['normal','Normal'],['bruyant','Bruyant']].map(function(q){ return '<button class="pa-b'+(orLieu()===q[0]?' on':'')+'" data-or-lieu="'+q[0]+'">'+q[1]+'</button>'; }).join('')+'</div>'
    +'<div class="duo or-d"><button class="btn" data-or-refaire="1">Réapprendre</button><button class="btn" data-or-arret="1">Arrêter d’écouter</button></div>';
  var ok=orPossible(), su=['fini','coq'].every(function(q){ var k=orClef(q); return !k||orRef(k); });
  return x+'<h2>Passer au suivant sans attendre</h2><p class="or-i">Je ne vois pas vos cartes : dites-le-moi avec un bruit.</p>'+(OR.err?'<p class="or-err">'+esc(OR.err)+'</p>':'')
    +(ok?'<h3 class="or-t">J’ai fini <small>au joueur suivant</small></h3>'+orCases('fini',['sonnette','clap','toc','autre'])
      +'<h3 class="or-t">Coq ! <small>dernier tour des autres</small></h3>'+orCases('coq',['toc','double','autre','non'])
      +(memes?'<p class="or-p" style="text-align:left">Le même bruit pour les deux : une fois tu as fini, deux fois de suite tu coques.</p>':'')
      +'<button class="btn p xl or-ec" data-or-ecouter="1">'+(su?'Écouter':'Apprendre '+(memes||c==='non'?'mon bruit':'mes deux bruits'))+'</button>'
      :'<p class="or-err">'+(dansClaude()?'Le micro est bloqué dans l’app Claude : ouvre le site pour ça.':'Pas de micro disponible ici.')+'</p>')
    +'<button class="or-c" data-or-buzz="1"><span>\u{1F534}</span><b>Plutôt un grand bouton</b><small>Tout l’écran devient le bouton du joueur : on tape n’importe où.</small></button>';
}
function orOuvrir(){ var f=document.getElementById('or-fen'); if(!f){ f=document.createElement('div'); f.id='or-fen'; f.className='fen-tir sur-table'; f.innerHTML='<div class="fen-in or" role="dialog" aria-label="Passer au suivant sans toucher l’écran"></div>'; document.body.appendChild(f); } f.firstChild.innerHTML=orFenetre(); }
function orFermer(){ var f=document.getElementById('or-fen'); if(f) f.remove(); if(OR.etat==='essais'||OR.etat==='demande') orArreter(false); OR.err=''; }
function orAfficher(){ if(document.getElementById('or-fen')) orOuvrir(); document.querySelectorAll('[data-or-ouvrir]').forEach(function(b){ var on=orActif(); b.classList.toggle('on',on); var t=b.querySelector('b'); if(t) t.textContent=on?'J’écoute':'Sans toucher'; }); var p=document.getElementById('arb-tb'); if(p) p.classList.toggle('ecoute',orActif()); }
document.addEventListener('click',function(ev){
  var t=ev.target.closest&&ev.target.closest('[data-or-ouvrir],[data-or-fermer],[data-or-b],[data-or-ecouter],[data-or-buzz],[data-or-arret],[data-or-refaire],[data-or-lieu],[data-or-go],[data-bz]'); if(!t) return;
  if(ev.detail>0&&t.blur) t.blur(); var a=function(k){ return t.hasAttribute('data-or-'+k); };
  if(a('ouvrir')){ try{ retour('clic'); }catch(e){} orOuvrir(); }
  else if(a('fermer')) orFermer();
  else if(a('arret')){ var e=OR.etat; orArreter(e==='ecoute'); if(e==='ecoute') orFermer(); }
  else if(a('refaire')) orDemarrer(true);
  else if(a('lieu')){ orLs('lieu',t.getAttribute('data-or-lieu')); orAfficher(); }
  else if(a('go')){ orFermer(); if(!ARB.marche) arbLancer(); }
  else if(a('b')){ var q=t.getAttribute('data-or-b').split(':'); try{ retour('clic'); }catch(e){} orLs('b-'+q[0],q[1]); OR.err=''; orOuvrir(); }
  else if(a('ecouter')) orDemarrer(false);
  else if(a('buzz')){ orArreter(false); orFermer(); bzOuvrir(); }
  else { var z=t.getAttribute('data-bz'); if(z==='x') bzFermer(); else if(z==='coq') arbCoq(); else if(z==='retour') arbRevenir(); else if(ARB.marche) arbPasser(); else arbLancer(); }
});

/* ---------- 7. le grand bouton : le téléphone au milieu de la table ---------- */
function bzOuvrir(){
  if(document.getElementById('arb-buzz')) return; var d=document.createElement('div'); d.id='arb-buzz'; d.setAttribute('role','dialog'); d.setAttribute('aria-label','Grand bouton du chrono');
  d.innerHTML='<button class="bz-g" data-bz="go" data-arb-rond="1"><span class="bz-t" data-arb-n="1"></span><span class="bz-q" data-arb-nom="1"></span><span class="bz-a" data-bz-aide="1"></span></button>'
    +'<button class="bz-x" data-bz="x" aria-label="Fermer le grand bouton">\u2715</button><div class="bz-b"><button data-bz="coq" data-arb-coq="1">\u{1F413} Coq</button><button data-bz="retour" data-arb-retour="1" hidden></button></div>';
  document.body.appendChild(d); try{ garderEcranAllume(true); }catch(e){} arbAfficher();
}
function bzFermer(){ var d=document.getElementById('arb-buzz'); if(d) d.remove(); try{ if(!modeTable) garderEcranAllume(false); }catch(e){} if(!document.getElementById('arb-tb')&&!document.getElementById('arb-fen')&&!(typeof SYNC!=='undefined'&&SYNC.code)) arbArreter(false); }
document.addEventListener('visibilitychange',function(){ if(!document.hidden&&OR.ac&&OR.ac.state!=='running') try{ OR.ac.resume(); }catch(e){} });
window.__OR__={etat:function(){ return {etat:OR.etat,nb:OR.nb||0,pas:OR.pas,plan:OR.plan,refs:Object.keys(OR.refs).map(function(k){ return k+':'+(OR.refs[k].k||'sec'); }),err:OR.err}; },entendu:function(k,t){ orEntendu(k,!!t); },arb:function(){ return {marche:ARB.marche,qui:ARB.qui,n:ARB.n,coq:ARB.coq,note:ARB.note,reste:arbReste()}; }};
