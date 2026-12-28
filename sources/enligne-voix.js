/* ============================================================
   LA VOIX PAR NOTRE PROPRE RELAIS
   L'appel relie d'abord les téléphones directement (WebRTC). En 4G ou en 5G
   ça ne passe pas toujours : la voix prend alors le même chemin que la partie,
   en petits paquets, et seulement quand on parle. Le canal porte un nom secret
   que le serveur ne donne qu'aux joueurs assis à la table.
   ============================================================ */
var VX={fe:12000,bloc:1920,n:0,recus:{},qui:{}};
var VX_PAS=[7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767], VX_SUITE=[-1,-1,-1,-1,2,4,6,8];
/* quatre bits par point : le son d'un téléphone, huit fois plus léger qu'un fichier */
function vxPas(e,q){ var p=VX_PAS[e.i], d=p>>3; if(q&4) d+=p; if(q&2) d+=p>>1; if(q&1) d+=p>>2; e.v+=q&8?-d:d; e.v=e.v>32767?32767:e.v<-32768?-32768:e.v; e.i+=VX_SUITE[q&7]; e.i=e.i<0?0:e.i>88?88:e.i; return e.v; }
function vxCoder(x,e){
  var n=x.length>>1, o=new Uint8Array(4+n), i, k, s, d, p, q; o[0]=e.v&255; o[1]=(e.v>>8)&255; o[2]=e.i;
  for(i=0;i<n;i++) for(k=0;k<2;k++){ s=Math.max(-32768,Math.min(32767,Math.round(x[i*2+k]*32767))); d=s-e.v; q=0; if(d<0){ q=8; d=-d; } p=VX_PAS[e.i]; if(d>=p){ q|=4; d-=p; } p>>=1; if(d>=p){ q|=2; d-=p; } p>>=1; if(d>=p) q|=1; vxPas(e,q); o[4+i]|=k?q<<4:q; }
  for(i=0,s='';i<o.length;i++) s+=String.fromCharCode(o[i]); return btoa(s);
}
function vxDecoder(t){ var b=atob(t), n=b.length-4, v=b.charCodeAt(0)|b.charCodeAt(1)<<8, e={v:v>32767?v-65536:v,i:Math.min(88,b.charCodeAt(2))}, o=new Float32Array(n*2), i, c; for(i=0;i<n;i++){ c=b.charCodeAt(4+i); o[i*2]=vxPas(e,c&15)/32768; o[i*2+1]=vxPas(e,c>>4)/32768; } return o; }

function vxDirect(id){ var p=APPEL.pairs[id]; return !!p&&p.etat==='connected'; }
/* quelqu'un dans l'appel n'est pas relié en direct : il lui faut le relais */
function vxBesoin(){ return APPEL.actif&&Date.now()-APPEL.t0>(APPEL.vite||3500)&&Object.keys(EL.presents).some(function(id){ return id!==EL.moi&&!vxDirect(id); }); }
function vxCanal(){ var et=EL.etat, c=TR(); if(VX.ch||!APPEL.actif||!et||!et.vx||!c.voix) return; VX.code=EL.code; VX.ch=c.voix('voix-'+EL.code+'-'+et.vx,vxRecu); }

/* ---------- parler ---------- */
function vxCapter(){
  if(VX.cap||!APPEL.micro) return; reveillerAudio(); if(!audio) return; if(audio.state!=='running') audio.resume(); var src=audio.createMediaStreamSource(APPEL.micro), muet=audio.createGain(), C=VX.cap={src:src,m:muet,f:[0,0],p:0,a:0,k:0,b:new Float32Array(VX.bloc),n:0,av:null,bas:.004,tient:0}; muet.gain.value=0; muet.connect(audio.destination);
  function ancien(){ if(VX.cap!==C) return; var p=C.n1=audio.createScriptProcessor(4096,1,1); p.onaudioprocess=function(e){ vxEntree(C,e.inputBuffer.getChannelData(0)); }; src.connect(p); p.connect(muet); }
  if(!audio.audioWorklet||!window.AudioWorkletNode){ ancien(); return; }
  if(VX.modCtx!==audio){ VX.modCtx=audio; VX.mod=audio.audioWorklet.addModule(URL.createObjectURL(new Blob(['registerProcessor("coq-voix",class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(2048);this.n=0}process(i){const x=i[0]&&i[0][0];if(x)for(let k=0;k<x.length;k++){this.b[this.n++]=x[k];if(this.n===2048){this.port.postMessage(this.b.slice());this.n=0}}return true}})'],{type:'text/javascript'}))); }
  VX.mod.then(function(){ if(VX.cap!==C) return; var n=C.n1=new AudioWorkletNode(audio,'coq-voix'); n.port.onmessage=function(e){ vxEntree(C,e.data); }; src.connect(n); n.connect(muet); },ancien);
}
/* du micro à 12 000 points par seconde ; on garde le souffle d'avant pour ne pas manger le premier mot */
function vxEntree(C,x){
  if(VX.cap!==C) return; if(!vxBesoin()||APPEL.muet||elMuet()){ C.n=0; C.av=null; C.tient=0; return; } vxCanal(); if(!VX.ch) return; var r=audio.sampleRate/VX.fe, a=1-Math.exp(-6.283*4300/audio.sampleRate), i;
  for(i=0;i<x.length;i++){ C.f[0]+=(x[i]-C.f[0])*a; C.f[1]+=(C.f[0]-C.f[1])*a; C.a+=C.f[1]; C.k++; C.p+=1; if(C.p>=r){ C.p-=r; C.b[C.n++]=C.a/C.k; C.a=C.k=0; if(C.n===VX.bloc){ C.n=0; vxBloc(C,C.b.slice()); } } }
}
function vxBloc(C,b){
  var s=0, i; for(i=0;i<b.length;i++) s+=b[i]*b[i]; s=Math.sqrt(s/b.length); C.bas=s<C.bas?C.bas*.6+s*.4:Math.min(.03,C.bas*1.012+.00002); var parle=s>Math.max(.006,C.bas*2.4);
  if(parle){ if(!C.tient&&C.av) vxEnvoyer(C.av); C.tient=4; } if(C.tient>0){ C.tient--; if(parle) VX.qui[EL.moi]=Date.now(); vxEnvoyer(b); C.av=null; } else C.av=b;
}
function vxEnvoyer(b){ if(VX.ch) VX.ch.envoyer({de:EL.moi,n:VX.n++,d:vxCoder(b,VX.et||(VX.et={v:0,i:0}))}); }
/* ---------- entendre ---------- */
function vxRecu(m){
  if(!APPEL.actif||!m||typeof m.d!=='string'||m.d.length>4000||m.de===EL.moi||!coqJ(EL.etat,m.de)||vxDirect(m.de)||!audio) return; if(!EL.presents[m.de]) EL.presents[m.de]=Date.now(); if(audio.state!=='running') audio.resume();
  var R=VX.recus[m.de], x, b, s, t=audio.currentTime; if(!R||R.ctx!==audio){ R=VX.recus[m.de]={ctx:audio,suite:0,g:audio.createGain()}; R.g.gain.value=1.5; R.g.connect(audio.destination); } try{ x=vxDecoder(m.d); b=audio.createBuffer(1,x.length,VX.fe); }catch(e){ return; } b.getChannelData(0).set(x);
  if(R.suite<t+.03) R.suite=t+.20; else if(R.suite>t+1.1) return;   /* un petit matelas contre les à-coups ; en retard, on saute */
  s=audio.createBufferSource(); s.buffer=b; s.connect(R.g); s.start(R.suite); R.suite+=x.length/VX.fe; VX.qui[m.de]=Date.now(); VX.entendu=(VX.entendu||0)+1;
}
function vxArreter(){ var C=VX.cap; VX.cap=null; if(C){ try{ C.src.disconnect(); if(C.n1) C.n1.disconnect(); C.m.disconnect(); }catch(e){} } if(VX.ch){ VX.ch.fermer(); VX.ch=null; } VX.recus={}; VX.qui={}; }
/* ---------- qui parle : un anneau vert autour de lui ---------- */
function vxParle(id){ return !!VX.qui[id]&&Date.now()-VX.qui[id]<480; }
setInterval(function(){
  if(!APPEL.actif||document.hidden) return; vxCanal(); vxCapter();
  Object.keys(APPEL.pairs).forEach(function(id){ if(!vxDirect(id)) return; try{ APPEL.pairs[id].pc.getReceivers().forEach(function(r){ var s=r.getSynchronizationSources&&r.getSynchronizationSources()[0]; if(s&&s.audioLevel>.012) VX.qui[id]=Date.now(); }); }catch(e){} });
  var sc=N3.sSalle, un=Object.keys(VX.qui).some(vxParle), p=document.querySelector('#enligne .sa-moi-p'); if(sc&&!sc.fini&&un) sc.actif=Math.max(sc.actif,sc.temps+.8); if(p) p.classList.toggle('parle',vxParle(EL.moi));
},220);
