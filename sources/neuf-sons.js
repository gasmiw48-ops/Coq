/* ============================================================
   LES SONS DE LA TABLE EN LIGNE
   « Les bruitages en ligne sont très limite et strident, met un son en fond
   et des bruitages de carte plus réalistes » (Wass, 28 décembre).
   Les cartes : de vrais enregistrements (3d/sons.bin, refonte3d/sons.py).
   Le reste est fabriqué ici, toujours rond : la main sur le bois, des lames de
   vibraphone, du souffle ; rien au-dessus de l'aigu d'une voix, tout dans la
   même gamme (ré mineur) pour ne jamais grincer avec la guitare du fond.
   Le fond : la mer contre le ponton et une guitare tranquille. Il se choisit
   avec le bouton du haut, et se tait pendant un appel.
   ============================================================ */
var SO={ctx:null,son:null,I:null,dec:.06,der:{},fond:null,p:null};
var SO_FONDS=[['guitare','Mer et guitare'],['mer','Mer seule'],['non','Aucun']];
function soFondChoisi(){ var v=elLS('coq:el:fond'); return v==='mer'||v==='non'?v:'guitare'; }

/* ---------- la sortie : tout passe par une petite salle feutrée ---------- */
function soPret(){
  if(!audio) return false; if(SO.ctx===audio) return true; var c=SO.ctx=audio, m=SO.sortie=c.createGain(), h=c.createBiquadFilter(), l=c.createDynamicsCompressor(), n=Math.floor(c.sampleRate*1.15), b=c.createBuffer(2,n,c.sampleRate), k, i;
  h.type='highshelf'; h.frequency.value=4200; h.gain.value=-7; l.threshold.value=-15; l.knee.value=18; l.ratio.value=4; l.attack.value=.004; l.release.value=.2; m.gain.value=.95; m.connect(h); h.connect(l); l.connect(c.destination);
  for(k=0;k<2;k++) for(var d=b.getChannelData(k), y=0, j=0;j<n;j++){ var u=j/n; y+=((Math.random()*2-1)-y)*(.40-.30*u); d[j]=y*Math.pow(1-u,2.7); }
  SO.salle=c.createConvolver(); SO.salle.buffer=b; SO.envoi=c.createGain(); SO.envoi.gain.value=.55; SO.envoi.connect(SO.salle); SO.salle.connect(m);
  for(n=c.sampleRate*3|0, b=SO.bruit=c.createBuffer(1,n,c.sampleRate), d=b.getChannelData(0), i=0;i<n;i++) d[i]=Math.random()*2-1; SO.son=null; SO.p=null; soCharger(); return true;
}
function soCharger(){
  if(SO.p) return SO.p; var c=audio, u=N3_FI['sons.bin']||'3d/sons.bin';
  return SO.p=fetch(u).then(function(r){ if(!r.ok) throw new Error('sons '+r.status); return /\.txt$/.test(u)?r.text().then(function(t){ var b=atob(t.trim()), o=new Uint8Array(b.length); for(var i=0;i<b.length;i++) o[i]=b.charCodeAt(i); return o.buffer; }):r.arrayBuffer(); }).then(function(b){
    var n=new DataView(b).getUint32(0,true), I=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));
    return new Promise(function(ok,ko){ var p=c.decodeAudioData(b.slice(4+n),ok,ko); if(p&&p.then) p.then(ok,ko); }).then(function(a){ var d=a.getChannelData(0), i=0, m=Math.min(d.length,a.sampleRate*.4|0); while(i<m&&Math.abs(d[i])<.42) i++; SO.dec=i<m?i/a.sampleRate:.06; SO.I=I; SO.son=a; });
  }).catch(function(){ SO.non=true; });
}
/* ---------- un vrai bruit de carte : jamais deux fois de suite le même. v : force ; r : vitesse ; t : retard ; x : de gauche (-1) à droite (1) ---------- */
function soCarte(g,v,t,r,x){
  var c=audio, q=c.currentTime+(t||0), l=SO.I&&SO.I[g], k, s, e=c.createGain(), p; if(!SO.son||!l){ soSouffle(900,520,.12,.05*(v||1),t); return; }
  do k=Math.random()*l.length|0; while(l.length>1&&k===SO.der[g]); SO.der[g]=k; s=c.createBufferSource(); s.buffer=SO.son; s.playbackRate.value=(r||1)*(.95+Math.random()*.10); e.gain.value=(v===undefined?1:v)*(.86+Math.random()*.22); s.connect(e);
  if(c.createStereoPanner){ p=c.createStereoPanner(); p.pan.value=Math.max(-.65,Math.min(.65,x||0)); e.connect(p); p.connect(SO.sortie); } else e.connect(SO.sortie); s.start(q,SO.dec+l[k][0],l[k][1]+.02);
}
/* une lame : de bois (sèche) ou de vibraphone (elle chante) */
function soLame(f,v,t,d,bois){
  var c=audio, q=c.currentTime+(t||0), g=c.createGain(), lp=c.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=Math.min(3000,f*4.4); g.connect(lp); lp.connect(SO.sortie); lp.connect(SO.envoi);
  [[1,1,d],[bois?3.93:4,bois?.15:.085,d*.32],[bois?9.2:.5,bois?.03:.10,d*(bois?.12:.7)]].forEach(function(h){ var o=c.createOscillator(), e=c.createGain(); o.frequency.value=f*h[0]; e.gain.setValueAtTime(0,q); e.gain.linearRampToValueAtTime(v*h[1],q+(bois?.004:.012)); e.gain.exponentialRampToValueAtTime(.0001,q+h[2]); o.connect(e); e.connect(g); o.start(q); o.stop(q+h[2]+.03); });
}
/* un choc sourd */
function soChoc(f,v,t,d){ var c=audio, q=c.currentTime+(t||0), o=c.createOscillator(), e=c.createGain(); o.frequency.setValueAtTime(f*1.9,q); o.frequency.exponentialRampToValueAtTime(f,q+.05); e.gain.setValueAtTime(0,q); e.gain.linearRampToValueAtTime(v,q+.005); e.gain.exponentialRampToValueAtTime(.0001,q+(d||.2)); o.connect(e); e.connect(SO.sortie); o.start(q); o.stop(q+(d||.2)+.03); }
/* un souffle qui passe, de la hauteur a à la hauteur b */
function soSouffle(a,b,d,v,t,large){
  var c=audio, q=c.currentTime+(t||0), s=c.createBufferSource(), f=c.createBiquadFilter(), e=c.createGain(); s.buffer=SO.bruit; s.loop=true; f.type='bandpass'; f.Q.value=large?.5:1.1; f.frequency.setValueAtTime(a,q); f.frequency.exponentialRampToValueAtTime(b,q+d); e.gain.setValueAtTime(.0001,q); e.gain.linearRampToValueAtTime(v,q+d*.35); e.gain.exponentialRampToValueAtTime(.0001,q+d); s.connect(f); f.connect(e); e.connect(SO.sortie); e.connect(SO.envoi); s.start(q,Math.random()*2); s.stop(q+d+.03);
}
/* le poing sur la table : le bois répond sur quatre notes graves */
function soPoing(v,t){ [[92,.9,.17],[171,.55,.11],[286,.28,.07],[430,.13,.045]].forEach(function(m){ soChoc(m[0],v*m[1],t,m[2]); }); if(SO.son) soCarte('bois',.30*v,t,.82); soSouffle(620,380,.05,.18*v,t,true); }
var SO_RE={d3:146.8,f3:174.6,a3:220,c4:261.6,d4:293.7,e4:329.6,f4:349.2,g4:392,a4:440,c5:523.3,d5:587.3,e5:659.3,f5:698.5,a5:880};
/* le chant du coq : quatre syllabes, au loin, sans l'aigu qui perce */
function soChant(){
  var c=audio, q=c.currentTime+.05, o=c.createOscillator(), lp=c.createBiquadFilter(), f1=c.createBiquadFilter(), e=c.createGain(), a=c.createGain(), r=c.createOscillator(), rg=c.createGain(); o.type='sawtooth'; lp.type='lowpass'; lp.frequency.value=1700; lp.Q.value=.6; f1.type='peaking'; f1.frequency.value=1050; f1.Q.value=1.2; f1.gain.value=9; o.connect(f1); f1.connect(lp); lp.connect(a); a.connect(e); e.connect(SO.sortie); e.connect(SO.envoi); r.frequency.value=31; rg.gain.value=.16; r.connect(rg); rg.connect(a.gain); a.gain.value=.84; e.gain.setValueAtTime(0,q);
  [[0,.12,392,466,.10],[.165,.125,440,523,.11],[.33,.17,554,659,.13],[.55,.86,659,440,.15]].forEach(function(s){ var t=q+s[0]; o.frequency.setValueAtTime(s[2]*.94,t); o.frequency.exponentialRampToValueAtTime(s[2],t+.03); if(s[1]>.5){ o.frequency.exponentialRampToValueAtTime(698,t+.16); o.frequency.setValueAtTime(698,t+.42); } o.frequency.exponentialRampToValueAtTime(s[3],t+s[1]); e.gain.setValueAtTime(.0001,t); e.gain.linearRampToValueAtTime(s[4],t+.035); e.gain.setValueAtTime(s[4],t+s[1]*.55); e.gain.linearRampToValueAtTime(.0001,t+s[1]); }); o.start(q); r.start(q); o.stop(q+1.5); r.stop(q+1.5);
}
Object.assign(SA_SONS,{
  /* les cartes */
  carte:function(x){ soCarte('glisse',.85,0,1,x); }, pose:function(x){ soCarte('pose',1,0,1,x); soChoc(88,.10,.01,.09); }, retourne:function(x){ soCarte('glisse',.7,0,1.16,x); soCarte('pose',.8,.10,1.04,x); },
  melange:function(){ soCarte('melange',.95); }, defile:function(){ soCarte('eventail',.9); soCarte('eventail',.7,.62,1.08); }, vent:function(){ soCarte('pousse',1,0,.94,-.3); soCarte('pousse',.9,.42,1.04,.3); soCarte('pose',.7,.98); },
  /* ce qui se passe */
  tic:function(){ soLame(SO_RE.a4,.13,0,.09,true); }, colle:function(x){ soCarte('pose',1.25,0,.94,x); soChoc(74,.34,.005,.16); soLame(SO_RE.a4,.10,.05,.45); soLame(SO_RE.d5,.10,.14,.7); }, rate:function(){ soCarte('pose',.8,0,.9); soLame(SO_RE.f3,.20,.05,.28,true); soLame(SO_RE.d3,.22,.20,.40,true); },
  pouvoir:function(){ [SO_RE.d4,SO_RE.a4,SO_RE.c5,SO_RE.e5].forEach(function(f,i){ soLame(f,.085-.008*i,i*.075,1.1); }); }, annonce:function(){ soSouffle(240,900,.55,.10,0,true); soChoc(73,.30,.42,.5); soLame(SO_RE.d4,.10,.46,.9); soLame(SO_RE.a4,.07,.50,.9); },
  mue:function(){ soCarte('pousse',.7,0,1.12); soCarte('pose',.6,.36,1.08); soLame(SO_RE.a4,.07,.30,.9); soLame(SO_RE.d5,.06,.38,1.1); },
  message:function(){ soLame(SO_RE.d5,.075,0,.35); soLame(SO_RE.a4,.06,.09,.45); },
  toc:function(){ soPoing(.62,0); soPoing(.58,.19); soPoing(.74,.38); }, chant:soChant, coeur:function(){ [[0,1],[.18,.74]].forEach(function(b){ soChoc(54,.30*b[1],b[0],.17); soChoc(118,.22*b[1],b[0],.10); soChoc(205,.09*b[1],b[0],.06); }); },
  boum:function(){ soChoc(55,.42,0,.36); soCarte('choc',.5,0,.85); soLame(SO_RE.d4,.08,.04,.7); soLame(SO_RE.f4,.06,.08,.7); }, gagne:function(){ [['d4',0],['f4',.14],['a4',.28],['d5',.44],['c5',.72],['d5',.88]].forEach(function(n){ soLame(SO_RE[n[0]],.12,n[1],1.1); soLame(SO_RE[n[0]]/2,.09,n[1],.6,true); }); ['d4','a4','f5'].forEach(function(n){ soLame(SO_RE[n],.075,1.12,2.2); }); soCarte('eventail',.6,.2); },
  /* les pouvoirs */
  couronne:function(){ soChoc(58,.46,0,.34); soCarte('choc',.7,0,.8); soLame(SO_RE.a4,.08,.03,1.0); soLame(SO_RE.e5,.05,.06,1.2); }, loupe:function(){ soSouffle(420,980,.34,.06); }, ting:function(){ soLame(SO_RE.a5,.055,0,.9); soLame(SO_RE.d5,.05,.05,.9); },
  file:function(){ soSouffle(380,1500,.42,.07); ['f5','d5','a4','f4'].forEach(function(n,i){ soLame(SO_RE[n],.05,.40+i*.09,.7); }); }, glace:function(){ soSouffle(1500,700,.30,.07); soLame(SO_RE.f5,.055,.02,1.0); soLame(SO_RE.e5,.045,.09,1.1); soLame(SO_RE.a5,.03,.16,1.0); soChoc(70,.16,0,.2); }, bris:function(){ soCarte('choc',.6,0,1.25); for(var i=0;i<4;i++) soLame([SO_RE.a4,SO_RE.e5,SO_RE.c5,SO_RE.f5][i],.045,.02+i*.05,.25,true); },
  fusee:function(){ soSouffle(300,1100,.42,.08); soChoc(50,.30,.42,.34); soSouffle(900,320,.7,.09,.42,true); }
});
/* un son de la table. x : où il se passe, de gauche à droite */
function saSon(n,retard,x){
  if(typeof sonOk!=='undefined'&&!sonOk||!SA_SONS[n]) return; if(SA.muet&&Date.now()<SA.muet&&n!=='toc'&&n!=='chant') return; SA.muet=n==='toc'||n==='chant'?0:Date.now()+45;
  setTimeout(function(){ try{ reveillerAudio(); if(!audio) return; if(audio.state!=='running') audio.resume(); if(soPret()) SA_SONS[n](x); }catch(e){} },retard||0);
}

/* ============================================================
   LE FOND : la mer, et une guitare qui prend son temps
   ============================================================ */
/* une corde de nylon pincée (la boucle qui s'éteint toute seule) */
function soCorde(f){
  var K=SO.cordes||(SO.cordes={}); if(K[f]&&K[f].ctx===audio) return K[f].b; var fs=24000, d=f<150?3.4:f<300?2.8:2.2, n=fs*d|0, b=audio.createBuffer(1,n,fs), o=b.getChannelData(0), N=fs/f+.5, L=Math.floor(N), al=(1-(N-L))/(1+(N-L)), r=new Float32Array(L), i, y=0, m=0, k=0, ap=0, xp=0, pr=Math.pow(.001,1/(f*d*.92)), pos=Math.max(1,L*.21|0);
  for(i=0;i<L;i++){ y+=((Math.random()*2-1)-y)*.30; r[i]=y; m+=y/L; } var e=new Float32Array(L); for(i=0;i<L;i++) e[i]=(r[i]-m)-.75*(r[(i-pos+L)%L]-m); r.set(e); for(i=0,m=0;i<L;i++) m=Math.max(m,Math.abs(r[i])); for(i=0;i<L;i++) r[i]/=m;
  for(i=0;i<n;i++){ var x=r[k], j=k+1===L?0:k+1, z=(x+r[j])*.5*pr, q=al*z+xp-al*ap; xp=z; ap=q; o[i]=x*Math.min(1,(n-i)/(fs*.25)); r[k]=q; k=j; } K[f]={ctx:audio,b:b}; return b;
}
function soPince(f,v,t,x){ var c=audio, s=c.createBufferSource(), e=c.createGain(), p; s.buffer=soCorde(f); e.gain.value=v; s.connect(e); if(c.createStereoPanner){ p=c.createStereoPanner(); p.pan.value=x||0; e.connect(p); p.connect(SO.fond.guitare); } else e.connect(SO.fond.guitare); s.start(t); }
/* quatre accords, une mesure à six temps ; à chaque passage d'autres notes, et parfois un silence */
var SO_ACCORDS=[[73.4,[146.8,220,261.6,293.7,349.2,440]],[58.3*2,[174.6,220,293.7,349.2,440]],[87.3,[174.6,220,261.6,329.6,392,440]],[65.4*2,[196,261.6,293.7,329.6,392]],[73.4,[146.8,220,293.7,329.6,349.2,440]],[98,[196,233.1,293.7,349.2,392]],[110,[220,261.6,329.6,392,440]],[110,[220,277.2,329.6,392,440]]];
function soMesure(n,t){
  var A=SO_ACCORDS[n%8], T=.54, k, l=A[1], d=l.length, tour=Math.floor(n/8)%4; if(tour===3&&n%8>3&&n%8<7) return; /* la guitare respire */
  soPince(A[0],.62,t,-.05); for(k=1;k<6;k++) if(k===3||Math.random()<.58) soPince(l[Math.min(d-1,(k===3?1:0)+Math.random()*(d-(k===3?2:1))|0)],(.26+Math.random()*.22)*(k===3?1.2:1),t+k*T+(Math.random()-.5)*.022,-.22+.44*Math.random()); if(n%2&&Math.random()<.55) soPince(l[d-1],.34,t+4.5*T,.16);
}
function soMer(F){
  var c=audio; function couche(type,fr,q,v){ var s=c.createBufferSource(), f=c.createBiquadFilter(), g=c.createGain(); s.buffer=SO.bruit; s.loop=true; s.playbackRate.value=.55+.3*Math.random(); f.type=type; f.frequency.value=fr; f.Q.value=q; g.gain.value=v; s.connect(f); f.connect(g); g.connect(F.mer); s.start(0,Math.random()*2.5); F.l.push(s); return {f:f,g:g}; }
  couche('lowpass',170,.4,.34); F.v1=couche('bandpass',420,.5,.03); F.v2=couche('bandpass',760,.55,.02);
}
/* une vague : elle monte, elle s'étale, elle se retire */
function soVague(F,t){ var d=6.5+Math.random()*4, f=.055+Math.random()*.06, a=F.pair?F.v1:F.v2; F.pair=!F.pair; a.g.gain.cancelScheduledValues(t); a.g.gain.setTargetAtTime(f,t,d*.16); a.g.gain.setTargetAtTime(.012,t+d*.38,d*.22); a.f.frequency.setTargetAtTime(520+Math.random()*420,t,d*.14); a.f.frequency.setTargetAtTime(330,t+d*.38,d*.25); return d*.62; }
function soFondLancer(){
  var c=audio, F=SO.fond={l:[],mer:c.createGain(),guitare:c.createGain(),tout:c.createGain(),n:0,tg:c.currentTime+2.2,tv:c.currentTime+.4}, lp=c.createBiquadFilter(); F.tout.gain.value=0; F.tout.gain.setTargetAtTime(1,c.currentTime,1.4); F.mer.gain.value=.42; F.guitare.gain.value=.17; lp.type='lowpass'; lp.frequency.value=2300; F.guitare.connect(lp); lp.connect(F.tout); F.mer.connect(F.tout); F.tout.connect(c.destination); F.g2=c.createGain(); F.g2.gain.value=.5; lp.connect(F.g2); F.g2.connect(SO.salle); soMer(F);
  F.h=setInterval(function(){ if(SO.fond!==F) return; var t=c.currentTime; if(t>F.tv-.3) F.tv=Math.max(t,F.tv)+soVague(F,Math.max(t,F.tv)); if(F.voix==='guitare'){ if(F.tg<t-1) F.tg=t+.5; while(F.tg<t+1.4){ soMesure(F.n++,F.tg); F.tg+=.54*6; } } },400);
}
function soFondArreter(vite){ var F=SO.fond, c=audio; if(!F) return; SO.fond=null; clearInterval(F.h); F.tout.gain.cancelScheduledValues(c.currentTime); F.tout.gain.setTargetAtTime(0,c.currentTime,vite?.06:.5); F.g2.gain.setTargetAtTime(0,c.currentTime,vite?.06:.5); setTimeout(function(){ F.l.forEach(function(s){ try{ s.stop(); }catch(e){} }); F.tout.disconnect(); F.g2.disconnect(); },vite?400:2600); }
/* le fond suit la partie : à table seulement, jamais écran éteint, jamais pendant un appel */
function soFondMaj(){
  var v=soFondChoisi(), on=!!(EL.ouvert&&N3.sSalle&&!N3.sSalle.fini&&saEnJeu()&&sonOk&&v!=='non'&&!document.hidden&&!APPEL.actif&&audio&&audio.state==='running'); if(!on){ soFondArreter(document.hidden||APPEL.actif); return; } if(!soPret()) return; if(!SO.fond) soFondLancer(); SO.fond.voix=v;
}
document.addEventListener('visibilitychange',function(){ if(document.hidden) soFondMaj(); else if(audio&&EL.ouvert){ try{ if(audio.state!=='running') audio.resume(); }catch(e){} setTimeout(soFondMaj,300); } });
document.addEventListener('pointerup',function(){ if(!EL.ouvert||!sonOk) return; reveillerAudio(); if(!audio) return; if(audio.state!=='running'){ var p=audio.resume(); if(p&&p.then) p.then(soFondMaj,function(){}); } else if(!SO.fond) soFondMaj(); },true);

/* ---------- le bouton des sons ---------- */
function soBouton(){ return '<button class="el-folkbtn" data-el-sons aria-label="Les sons" aria-expanded="'+!!EL.sonsVus+'"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor" stroke-width="1.300"/>'+(sonOk?'<path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>':'<path d="M16 9.500l5 5M21 9.500l-5 5"/>')+'</svg></button>'; }
function soPanneau(){
  if(!EL.sonsVus) return ''; var v=soFondChoisi(); return '<div class="el-sons"><div class="el-sons-l"><b>Bruitages</b><div class="el-seg">'+[[1,'Oui'],[0,'Non']].map(function(x){ return '<button class="'+((sonOk?1:0)===x[0]?'on':'')+'" data-el-bruit="'+x[0]+'">'+x[1]+'</button>'; }).join('')+'</div></div><div class="el-sons-l"><b>En fond</b><div class="el-seg">'+SO_FONDS.map(function(x){ return '<button class="'+(v===x[0]?'on':'')+'" data-el-fond="'+x[0]+'"'+(sonOk?'':' disabled')+'>'+x[1]+'</button>'; }).join('')+'</div></div>'+(APPEL.actif?'<small>Le fond se tait pendant l’appel.</small>':'')+'</div>';
}
function soClic(d){
  if(d.elSons!==undefined){ EL.sonsVus=!EL.sonsVus; renderEL(); return true; }
  if(d.elBruit!==undefined){ reglerSon(d.elBruit==='1'); renderEL(); soFondMaj(); if(sonOk) saSon('pose'); return true; }
  if(d.elFond!==undefined){ elLS('coq:el:fond',d.elFond); renderEL(); soFondMaj(); return true; } return false;
}
/* pour les essais : on enregistre des sons sans les jouer */
if(window.__salle) window.__salle.enregistrer=function(l,duree,fond){
  var av=audio, C=new OfflineAudioContext(2,44100*duree,44100); audio=C; SO.ctx=null; SO.cordes=null; soPret();
  return SO.p.then(function(){ l.forEach(function(x){ C.suspend(x[1]).then(function(){ SA_SONS[x[0]](x[2]); C.resume(); }); });
    if(fond){ soFondLancer(); var F=SO.fond, t=.4, n=0; clearInterval(F.h); F.voix=fond; while(t<duree) t+=soVague(F,t); if(fond==='guitare') for(t=1.2;t<duree;t+=.54*6) soMesure(n++,t); }
    return C.startRendering(); }).then(function(b){ audio=av; SO.ctx=null; SO.fond=null; SO.cordes=null; var o=new Int16Array(b.length*2), g=b.getChannelData(0), d=b.getChannelData(1), i, s='', u; for(i=0;i<b.length;i++){ o[i*2]=Math.max(-1,Math.min(1,g[i]))*32767; o[i*2+1]=Math.max(-1,Math.min(1,d[i]))*32767; } u=new Uint8Array(o.buffer); for(i=0;i<u.length;i+=32768) s+=String.fromCharCode.apply(null,u.subarray(i,i+32768)); return btoa(s); });
};
if(window.__salle) window.__salle.voix=function(){ return {actif:APPEL.actif,besoin:vxBesoin(),direct:Object.keys(APPEL.pairs).map(function(id){ return id+':'+vxDirect(id); }),entendu:VX.entendu||0,envoye:VX.n,parle:Object.keys(VX.qui).filter(vxParle),canal:VX.ch?VX.ch.nom||true:false,secret:!!(EL.etat&&EL.etat.vx)}; };
