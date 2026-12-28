/* ============================================================
   CE QUI ARRIVE AU JOUEUR QUI PERD, LA SUITE, ET LA FÊTE DU GAGNANT
   Les codes validés par Wass le 28 décembre.
   À la mer : la pieuvre, la foudre, le canon du château d'If, le tourbillon ;
   on fête avec un coffre au trésor, ou un feu d'artifice et des dauphins.
   Au stade : le tacle, la civière, la VAR, le projecteur foudroyé ; on fête en
   soulevant la coupe, ou avec un tifo dans le virage.
   Partout : le coq enragé, qui fait exploser la jauge à coups de bec.
   Les formes : 3d/fins-*.bin (refonte3d/histoires.py). Sans elles, les
   premières histoires suffisent : rien ne casse.
   ============================================================ */
Object.assign(N3_PERDRE,{foudre:{d:4.4,e:4.2,n:.62},canon:{d:5.1,e:5.0},pieuvre:{d:6.5,e:6.4},tourbillon:{d:5.7,e:5.6},enrage:{d:5.4,e:5.1},tacle:{d:4.9,e:4.7},civiere:{d:5.9,e:5.7},'var':{d:5.5,e:5.3},projo:{d:4.9,e:4.8}});
Object.assign(N3_VUE,{foudre:[.20,.78,1.07],canon:[.10,.30,1.05],pieuvre:[.26,.95,1.16],tourbillon:[.30,-.30,.93],enrage:[.36,1.15,1.0],tacle:[.30,-.55,.97],civiere:[.12,-.45,.98],'var':[.26,.85,1.02],projo:[.16,.55,1.05]});
var N3_PIT={arbitre:.035,tourbillon:.17,pieuvre:.02,tacle:.05,civiere:.03};
/* les histoires de chaque décor ; « bas » : seulement pour une colonne posée au sol, pas pour celles de la rangée du haut */
var N3_FINS={mer:['pieuvre','foudre','canon','tourbillon','enrage'],stade:['tacle','civiere','var','projo','enrage'],panier:['foudre','enrage'],nuit:['foudre','enrage']}, N3_BAS={tacle:1,civiere:1,tourbillon:1};
/* plusieurs perdants d'un coup : celles qui savent les prendre l'un après l'autre */
var N3_PLUS={mer:['tsunami','foudre'],stade:['ballon','projo','enrage'],panier:['foudre','enrage'],nuit:['foudre','enrage']};
var N3_FINS_BIN={mer:['fins-commun.bin','fins-mer.bin','fins-lumiere.bin'],stade:['fins-commun.bin','fins-stade.bin'],panier:['fins-commun.bin'],nuit:['fins-commun.bin']};
function n3DecorDe(sc){ return sc.decorK||(sc.stade?'stade':'mer'); }
var N3_FINS_PRET=true;   /* vrai quand elles auront été vues sur téléphone, de 2 à 8 joueurs, seules et à plusieurs */
function n3FinsVenir(sc){
  if(!N3_FINS_PRET&&!window.__n3Verif) return; if(sc.finsOk||sc.finsP||sc.lent||sc.fini||!sc.perduOk) return; var l=N3_FINS_BIN[n3DecorDe(sc)]; if(!l) return; sc.finsP=true; N3.finsP=N3.finsP||{};
  Promise.all(l.map(function(n){ return N3.finsP[n]||(N3.finsP[n]=n3Paquet(n).then(function(){ return true; },function(){ N3.finsP[n]=null; return false; })); })).then(function(r){ if(sc.fini||r.indexOf(false)>=0) return;
    /* la carte graphique prépare les nouvelles matières pendant un moment calme */
    setTimeout(function va(){ if(sc.fini) return; if(sc.perdus&&sc.perdus.length||sc.perduF&&sc.perduF.length){ setTimeout(va,900); return; } try{ n3FinsAtelier(sc); if(sc.toile.hote===sc&&sc.post) n3Compile(sc); sc.finsOk=true; }catch(e){ if(window.console) console.info('nouvelles fins 3D',e&&e.message||e); } },300); });
}
function n3FinsAtelier(sc){
  var A=sc.atelier=sc.atelier||{}; A.eclair=n3Eclair(sc); A.artifice=n3Artifice(sc); A.nuages=[0,1,2].map(function(){ var m=new THREE.Mesh(n3Geo('nuage'),n3Matiere({})); m.visible=false; m.frustumCulled=false; sc.monde.add(m); return m; });
  if(sc.stade) A.cubes=n3Cubes(sc); else if(sc.terre) n3ThemeAtelier(sc); else if(n3DecorDe(sc)==='mer'){ A.tour=n3Entonnoir(sc); A.chateau=n3Chateau(sc); A.pieces=n3Pieces(sc); }
}
/* l'ordre des histoires ne dépend que de la partie : le téléphone et le PC montrent la même */
function n3FinsOrdre(sc,h){ var l=(sc.stade?['arbitre','ballon']:n3DecorDe(sc)==='mer'?['requin','tsunami']:[]).concat(N3_FINS[n3DecorDe(sc)]||[]), i, j, x; for(i=l.length-1;i>0;i--){ h=(h*1103515245+12345)%2147483648; j=Math.floor(h/2147483648*(i+1)); x=l[i]; l[i]=l[j]; l[j]=x; } return l; }

/* combien de temps durent les fins de ces perdants */
function n3PerduDuree(k,n){ var P=N3_PERDRE[k]; return .7+P.d+(k==='tsunami'?0:N3_TOUS[k]?(n-1)*P.n:(n-1)*P.e); }
/* ---------- les sons ---------- */
function n3FinSon(n){ var i; try{ if(typeof sonAilleurs==='function'&&sonAilleurs()) return; if(typeof sonOk!=='undefined'&&!sonOk) return; reveillerAudio(); if(!audio) return;
  if(n==='gronde'){ souffle(2.4,.10); for(i=0;i<5;i++) glisse(62-i*5,34,.55,'sine',.16,i*.24+Math.random()*.1); }
  else if(n==='tonnerre'){ souffle(.10,.55); souffle(1.9,.40,.03); glisse(190,26,1.5,'sawtooth',.18); glisse(88,22,1.8,'sine',.5,.05); [3400,2600,4100].forEach(function(f,i){ note(f,.05,'square',.035,i*.022); }); vibrer([0,190,50,120]); }
  else if(n==='arc'){ for(i=0;i<4;i++) note(1800+Math.random()*2600,.03,'square',.016,i*.03); }
  else if(n==='canon'){ souffle(.55,.34); glisse(130,30,.75,'sine',.42); }
  else if(n==='siffle'){ glisse(1900,520,1.05,'sine',.040); }
  else if(n==='siphon'){ souffle(2.6,.16); for(i=0;i<16;i++) glisse(190+i*16,120+i*9,.17,'sine',.05+.004*i,i*.15); }
  else if(n==='glou'){ for(i=0;i<5;i++) glisse(130+i*46,260+i*70,.09,'sine',.20,i*.085); souffle(.8,.24,.42); }
  else if(n==='pieuvre'){ souffle(1.1,.22); glisse(52,150,.9,'sine',.30); glisse(150,70,.6,'triangle',.14,.8); }
  else if(n==='serre'){ [0,.13,.24,.37].forEach(function(d,i){ note(1500+i*310,.05,'triangle',.05,d); }); glisse(170,320,.7,'sawtooth',.05); }
  else if(n==='cri'){ glisse(520,1250,.16,'sawtooth',.13); glisse(1250,760,.42,'sawtooth',.13,.16); glisse(1010,620,.4,'square',.05,.18); }
  else if(n==='pic'){ note(940,.035,'square',.10); note(310,.06,'triangle',.24); souffle(.04,.20); vibrer([0,30]); }
  else if(n==='vapeur'){ souffle(.42,.15); }
  else if(n==='roule'){ souffle(1.1,.09); for(i=0;i<9;i++) note(150+Math.random()*50,.05,'triangle',.05,i*.10); }
  else if(n==='fer'){ [1870,2790,4160,5230].forEach(function(f,i){ note(f,.5-.08*i,'triangle',.075-.012*i); }); note(320,.09,'square',.06); souffle(.04,.25); vibrer([0,50]); }
  else if(n==='clochette'){ [1568,2093,1568,2093].forEach(function(f,i){ note(f,.16,'triangle',.05,i*.13); }); }
  else if(n==='bisou'){ glisse(380,1500,.10,'sine',.16); glisse(1500,520,.09,'sine',.14,.11); souffle(.05,.20,.10); }
  else if(n==='mistral'){ souffle(2.8,.20); souffle(1.8,.16,.5); souffle(1.6,.18,1.5); glisse(210,470,1.3,'sine',.045); glisse(470,240,1.4,'sine',.045,1.3); glisse(330,690,1.0,'sine',.026,.7); }
  else if(n==='pousse'){ glisse(90,520,.42,'triangle',.16); for(i=0;i<8;i++) souffle(.05,.10,.10+i*.05); }
  else if(n==='craque'){ for(i=0;i<9;i++) note(130+Math.random()*190,.04,'square',.07+.02*(i%3),i*.075+Math.random()*.03); souffle(.7,.12,.1); glisse(150,58,.8,'sawtooth',.05,.15); }
  else if(n==='moteur'){ glisse(70,108,.5,'sawtooth',.08); glisse(108,84,.9,'sawtooth',.07,.5); souffle(1.2,.07); }
  else if(n==='klaxon'){ [0,.22].forEach(function(d){ note(392,.15,'square',.05,d); note(494,.15,'square',.05,d); }); }
  else if(n==='frein'){ glisse(1650,980,.5,'sawtooth',.045); souffle(.45,.12); }
  else if(n==='treuil'){ for(i=0;i<11;i++) note(300+(i%2)*70,.045,'square',.028,i*.075); glisse(130,190,.8,'sawtooth',.03); }
  else if(n==='tampon'){ note(105,.12,'sine',.45); souffle(.06,.30); note(1200,.03,'square',.03,.02); vibrer([0,60]); }
  else if(n==='gabian'){ [[0,980,1420],[.24,1050,1500],[.46,1020,1380],[.66,900,1240]].forEach(function(q){ glisse(q[1],q[2],.09,'sawtooth',.07,q[0]); glisse(q[2],q[1]*.8,.10,'sawtooth',.07,q[0]+.09); }); }
  else if(n==='rot'){ glisse(150,74,.42,'sawtooth',.16); glisse(118,62,.40,'square',.05,.03); }
  else if(n==='splat'){ souffle(.12,.34); glisse(420,110,.12,'sine',.24); }
  else if(n==='eteint'){ glisse(240,28,1.1,'sawtooth',.10); glisse(480,40,.9,'sine',.10); }
  else if(n==='rallume'){ glisse(40,190,.7,'sawtooth',.07); [330,440,660].forEach(function(f,i){ note(f,.16,'triangle',.05,.45+i*.09); }); }
  else if(n==='scooter'){ glisse(120,330,.55,'sawtooth',.09); glisse(330,210,.5,'sawtooth',.07,.55); }
  else if(n==='billes'){ for(i=0;i<10;i++) note(2600+(i%2)*700,.018,'square',.03,i*.085); }
  else if(n==='spray'){ souffle(.52,.11); }
  else if(n==='rideau'){ for(i=0;i<15;i++) note(210+(i%3)*46,.03,'square',.034,i*.052); souffle(.8,.12); }
  else if(n==='cloches'){ [[0,392],[.5,523],[1.0,659],[1.5,523],[2.0,784]].forEach(function(q){ note(q[1],1.5,'sine',.13,q[0]); note(q[1]*2.4,.8,'sine',.04,q[0]); note(q[1]*.5,1.7,'sine',.09,q[0]); }); }
  else if(n==='musette'){ var M=[[659,1],[784,1],[880,1],[988,2],[880,1],[784,3],[659,1],[587,1],[523,1],[587,2],[659,1],[494,3],[659,1],[784,1],[880,1],[988,2],[1047,1],[988,3],[880,1],[784,1],[740,1],[784,3]], x=0; M.forEach(function(q){ [0,3].forEach(function(e){ note(q[0]+e,q[1]*.17+.03,'sawtooth',.030,x); }); x+=q[1]*.185; }); for(i=0;i<12;i++){ note(i%2?98:131,.16,'triangle',.13,i*.555); [1,2].forEach(function(k){ [330,392].forEach(function(f){ note(f,.08,'sawtooth',.016,i*.555+k*.185); }); }); } }
  else if(n==='glisse'){ souffle(.85,.20); glisse(380,150,.6,'triangle',.05); }
  else if(n==='chute'){ souffle(.55,.36); glisse(120,34,.5,'sine',.42); [2100,3100,2600].forEach(function(f,i){ note(f,.14,'triangle',.035,.05+i*.05); }); vibrer([0,90]); }
  else if(n==='pinpon'){ for(i=0;i<8;i++) note(i%2?466:622,.24,'square',.034,i*.27); }
  else if(n==='bip'){ note(1318,.06,'square',.03); note(1760,.05,'square',.024,.07); }
  else if(n==='buzzer'){ note(148,.62,'sawtooth',.15); note(156,.62,'square',.07); vibrer([0,120]); }
  else if(n==='pixels'){ for(i=0;i<20;i++) note(500+Math.random()*2400,.03,'square',.018,i*.035); }
  else if(n==='coffre'){ glisse(90,170,.8,'sawtooth',.05); [523,659,784,1047,1319].forEach(function(f,i){ note(f,.30,'triangle',.09,.55+i*.09); }); }
  else if(n==='pieces'){ for(i=0;i<9;i++) note(2100+Math.random()*1900,.09,'triangle',.028,i*.06+Math.random()*.03); }
  else if(n==='petard'){ souffle(.24,.17); glisse(150,48,.28,'sine',.20); for(i=0;i<6;i++) note(1500+Math.random()*2200,.04,'triangle',.016,.12+i*.05); }
  else if(n==='dauphin'){ glisse(1500,2900,.12,'sine',.045); glisse(2900,2100,.14,'sine',.045,.13); note(2600,.05,'sine',.03,.32); note(3000,.05,'sine',.03,.39); }
  else if(n==='foule'){ souffle(3.4,.15); souffle(2.2,.12,.6); [262,330,392,523].forEach(function(f,i){ note(f,.7,'sawtooth',.018,.2+i*.16); }); }
  else if(n==='tambour'){ [0,.34,.68,.85,1.02].forEach(function(d){ note(92,.16,'sine',.40,d); souffle(.05,.14,d); }); }
  }catch(e){} }

/* ---------- la foudre : un trait brisé et ses branches, toujours face à la caméra ---------- */
function n3Eclair(sc){
  var N=260, g=new THREE.BufferGeometry(), P=new Float32Array(N*4*3), Q=new Float32Array(N*4*3), W=new Float32Array(N*4*2), I=[], i; for(i=0;i<N;i++) I.push(i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3);
  ['position','aQ'].forEach(function(n,k){ var a=new THREE.BufferAttribute(k?Q:P,3); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n,a); }); var aw=new THREE.BufferAttribute(W,2); aw.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aW',aw); g.setIndex(I); g.setDrawRange(0,0);
  var m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{k:{value:0},c:{value:new THREE.Color(.42,.60,1.)}},
    vertexShader:'attribute vec3 aQ;attribute vec2 aW;varying float s;void main(){vec4 a=modelViewMatrix*vec4(position,1.),b=modelViewMatrix*vec4(aQ,1.);vec3 d=b.xyz-a.xyz;vec2 n=normalize(vec2(-d.y,d.x)+1e-5);s=aW.x;a.xy+=n*aW.x*aW.y;gl_Position=projectionMatrix*a;}',
    fragmentShader:'varying float s;uniform float k;uniform vec3 c;void main(){float x=abs(s);vec3 q=vec3(1.)*smoothstep(.20,.06,x)*11.+c*exp(-x*4.2)*(1.-x)*3.4;gl_FragColor=vec4(q*k,1.);}'}));
  m.frustumCulled=false; m.visible=false; m.renderOrder=58; sc.scene.add(m); m.n=0;
  function seg(a,b,w){ if(m.n>=N) return; var o=m.n*4, j; for(j=0;j<4;j++){ var p=j<2?a:b, z=j<2?b:a; P[(o+j)*3]=p.x; P[(o+j)*3+1]=p.y; P[(o+j)*3+2]=p.z; Q[(o+j)*3]=z.x; Q[(o+j)*3+1]=z.y; Q[(o+j)*3+2]=z.z; W[(o+j)*2]=j%2?1:-1; W[(o+j)*2+1]=j<2?w:-w; } m.n++; }
  function brise(A,B,amp,w,niv,br){ var l=[A.clone(),B.clone()], e, i; for(e=0;e<niv;e++){ var o=[l[0]]; for(i=1;i<l.length;i++){ var x=l[i-1].clone().lerp(l[i],.5+tb3Alea(-.12,.12)); x.x+=tb3Alea(-amp,amp); x.y+=tb3Alea(-amp,amp)*.5; x.z+=tb3Alea(-amp,amp)*.7; o.push(x,l[i]); } l=o; amp*=.52; }
    for(i=1;i<l.length;i++) seg(l[i-1],l[i],w*(1-.45*i/l.length)); if(br) for(e=0;e<br;e++){ i=2+Math.floor(Math.random()*(l.length-5)); var L=A.distanceTo(B)*tb3Alea(.18,.42), f=l[i].clone().add(new THREE.Vector3(tb3Alea(-1,1)*L,-L*tb3Alea(.35,.9),tb3Alea(-.5,.6)*L)); brise(l[i],f,L*.13,w*.42,3,0); } }
  m.debut=function(){ m.n=0; }; m.trait=function(A,B,w,br){ brise(A,B,A.distanceTo(B)*.13,w,A.distanceTo(B)>1.6?5:3,br||0); };
  m.fini=function(k){ m.visible=k>.01&&m.n>0; m.material.uniforms.k.value=k; g.setDrawRange(0,m.n*6); ['position','aQ','aW'].forEach(function(n){ g.attributes[n].needsUpdate=true; }); };
  m.force=function(k){ m.visible=k>.01&&m.n>0; m.material.uniforms.k.value=k; }; return m;
}
/* il fait sombre comme sous l'orage (o), et l'éclair blanchit tout (e) */
function n3Orage(sc,o,e){ if(o<=.001&&e<=.001){ sc.orage=null; return; } sc.orage=sc.orage||{}; sc.orage.o=o; sc.orage.e=e; }
/* la lampe des explosions, d'une autre couleur le temps d'un éclair */
function n3Lampe(sc,p,coul,i){ if(sc.boum) return; sc.feu.color.set(i>0?coul:'#FF9348'); if(p) sc.feu.position.copy(p); sc.feu.intensity=i; }
function n3Etincelles(sc,p,n,v,coul,vie){ if(sc.lent) return; n=Math.round(n*[.4,.6,.85,1][sc.qual]); for(var i=0;i<n;i++){ var a=Math.random()*6.283, b=tb3Alea(-.35,1), k=v*tb3Alea(.35,1); n3Goutte(sc,p.x,p.y,p.z,Math.cos(a)*k*Math.sqrt(1-Math.min(1,b*b)),b*k+v*.25,Math.sin(a)*k*.8,tb3Alea(.012,.026),new THREE.Color(coul[0],coul[1],coul[2]),5.5,(vie||.7)*tb3Alea(.5,1.1)); } }
/* la jauge se brise loin de son socle, à l'endroit p */
function n3Briser(sc,c,p,dx,dz){
  var i, a, coul=new THREE.Color(n3Franc(c.j.c)); n3Eteindre(sc,c,false); c.coiffe.visible=false; n3FinSon('chute'); sc.secousse=.85; if(sc.lent) return;
  for(i=0;i<sc.nEclats*.8;i++){ if(sc.eclats.length>=sc.nEclats) sc.eclats.shift(); a=Math.random()*6.283; sc.eclats.push({p:new THREE.Vector3(p.x+Math.cos(a)*.5,p.y+Math.random()*.7,p.z+Math.sin(a)*.6),v:new THREE.Vector3(Math.cos(a)*tb3Alea(.8,4)+dx*2,tb3Alea(1.4,5.6),Math.sin(a)*tb3Alea(.8,3.4)+dz*1.6),r:new THREE.Euler(Math.random()*6,Math.random()*6,0),w:new THREE.Vector3(tb3Alea(-15,15),tb3Alea(-15,15),tb3Alea(-15,15)),s:tb3Alea(.09,.30)}); }
  for(i=0;i<sc.nGouttes*.6;i++){ a=Math.random()*6.283; n3Goutte(sc,p.x+Math.cos(a)*.6,p.y+Math.random()*.4,p.z+Math.sin(a)*.6,Math.cos(a)*tb3Alea(.8,4.4)+dx*2,tb3Alea(1.4,6),Math.sin(a)*tb3Alea(.8,3.8)+dz*1.8,tb3Alea(.03,.10),coul.clone().multiplyScalar(1.05),10.5); }
  if(sc.terre) for(i=0;i<5;i++) n3Mottes(sc,p.x+tb3Alea(-.8,.8),p.z+tb3Alea(-.6,.6),1.6); tb3Envol(sc,c,'Éliminé','#FF7A66',1.2,.1); c.recV+=dx*2;
}
/* un mot qui ne coule pas avec la colonne */
function n3EnvolFixe(sc,c,txt,y){ tb3Envol(sc,c,txt,'#FF7A66',1.2,.1); var b=sc.bulles[sc.bulles.length-1]; if(b) b.userData.fixe=y; }
/* le coq perché sur celui qui coule file chez un autre joueur */
function n3CoqFuit(sc,c){ var E=sc.coqE, j; if(E.id!==c.id||!sc.coq.visible||!sc.data) return; j=sc.data.js.filter(function(x){ return !x.h&&x.id!==c.id; })[0]; if(!j) return; E.de=sc.coq.position.clone(); E.id=j.id; E.t=0; }
/* une colonne coule, puis remonte cassée comme un bouchon. y0 : sa vraie hauteur */
function n3Engloutir(sc,o,t,dt,a,tS,tD,tR){
  var c=o.c, G=c.G, P=o.y0+TB3_S+sc.hp+1.9, u; if(t>=tS&&t<tS+tD){ u=(t-tS)/tD; G.position.y=o.y0-P*u*u*(.30+.70*u); }
  if(a<tS+tD&&t>=tS+tD){ G.position.y=o.y0-P; n3Eteindre(sc,c,false); n3PerduTrace(sc,c,true); }
  if(t>=tS+tD&&t<tR) G.position.y=o.y0-P; if(t>=tR){ var s=t-tR; u=Math.min(1,s/.42); G.position.y=o.y0-P*.72*(1-u)*(1-u)+(u<1?0:Math.exp(-(s-.42)*2.6)*.62*Math.sin((s-.42)*8.6)); G.rotation.x=Math.exp(-s*2.1)*.16*Math.sin(s*7.5); }
}
function n3Remettre(o){ o.L0.forEach(function(q){ q.c.G.position.y=q.y; q.c.G.rotation.x=0; q.c.G.rotation.y=q.r; q.c.J.position.set(0,TB3_S,0); q.c.J.rotation.set(0,0,0); q.c.grad.visible=true; }); }
function n3Retenir0(o){ o.L0=o.l.map(function(c){ return {c:c,y:c.G.position.y,r:c.G.rotation.y}; }); o.y0=o.c.G.position.y; }

/* ---------- le tourbillon : un vrai trou dans la mer ---------- */
function n3Entonnoir(sc){
  var nr=34, na=72, g=new THREE.BufferGeometry(), P=[], I=[], i, j; for(i=0;i<=nr;i++) for(j=0;j<=na;j++) P.push(Math.pow(i/nr,1.35),j/na*6.283185,0); for(i=0;i<nr;i++) for(j=0;j<na;j++){ var a=i*(na+1)+j, b=a+na+1; I.push(a,a+1,b,b,a+1,b+1); } g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setIndex(I);
  var C=sc.uCiel, M=sc.mer.material, tr={value:new THREE.Vector4(0,0,0,0)}, u={trou:tr,D:{value:0},t:{value:0},tV:{value:n3Vagues()},a:C.a,rS:C.rS,dS:C.dS,tFond:C.tFond,zFond:C.zFond,st:C.st};
  var m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:u,side:THREE.DoubleSide,
    vertexShader:'uniform vec4 trou;uniform float D,t;varying vec3 vP,vN;varying vec2 vS;float h(float q){return -D*pow(1.-q,2.1)/(1.+2.4*q)+.10*exp(-pow((q-.94)/.05,2.))*min(D,1.);}void main(){float q=position.x,an=position.y,r=q*trou.z,e=.01,dy=(h(min(1.,q+e))-h(max(0.,q-e)))/(2.*e*max(trou.z,.01));vec2 c=vec2(cos(an),sin(an));vN=normalize(vec3(-dy*c.x,1.,-dy*c.y));vP=vec3(trou.x+c.x*r,h(q)+.012,trou.y+c.y*r);vS=vec2(q,an);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}',
    fragmentShader:'precision highp float;uniform sampler2D tV;uniform float t,D;varying vec3 vP,vN;varying vec2 vS;'+N3_CIEL
      +'void main(){float q=vS.x,w=vS.y/6.283185*3.+1.75*log(q+.055)+t*1.25;vec3 v1=texture2D(tV,vec2(w,q*.55+t*.42)).rgb-.5,v2=texture2D(tV,vec2(w*2.+.3,q*1.5+t*.9)).rgb-.5;vec3 V=normalize(cameraPosition-vP),N=normalize(vN+vec3(v1.x,0.,v1.y)*.42+vec3(v2.x,0.,v2.y)*.26);if(dot(N,V)<0.)N=-N;'
      +'float F=.04+.96*pow(1.-max(dot(N,V),0.),5.);vec3 R=reflect(-V,N);R.y=abs(R.y)+.02;vec3 s=n3Ciel(normalize(R),3.);float f=smoothstep(0.,1.,q);vec3 pr=mix(vec3(.001,.012,.032),vec3(.010,.150,.190),f*f)+vec3(.02,.34,.32)*max(v1.z,0.)*f;pr*=mix(vec3(.25,.3,.5),vec3(1.),a);vec3 c=mix(pr,s,F*.62*(.25+.75*f));'
      +'float ec=smoothstep(.06,.0,abs(v1.z+v2.z*.45))*.75+smoothstep(.10,.34,v1.z+v2.z*.6)*.55;ec*=.35+.65*smoothstep(.02,.30,q);ec=max(ec,smoothstep(.80,.97,q)*(.55+v2.z));c=mix(c,vec3(1.,.88,.84)*mix(.14,.92,a)*(.40+.60*f),clamp(ec,0.,.92));gl_FragColor=vec4(c,1.);}'}));
  m.frustumCulled=false; m.renderOrder=51; m.visible=false; m.u=u; m.rotation.x=Math.PI/2; sc.mer.add(m);
  /* la même mer, avec un trou dedans : elle ne sert que pendant le tourbillon */
  m.plein=M; m.perce=new THREE.ShaderMaterial({uniforms:Object.assign({},M.uniforms,{trou:tr}),defines:{TROU:1},vertexShader:M.vertexShader,fragmentShader:M.fragmentShader}); var x=new THREE.Mesh(new THREE.PlaneGeometry(.001,.001),m.perce); x.visible=false; sc.scene.add(x); m.trou=tr.value; return m;
}

/* ---------- le château d'If, au loin sur son caillou ---------- */
function n3Chateau(sc){
  var m=new THREE.Mesh(n3Geo('chateau'),n3Matiere({brume:{value:new THREE.Vector4(.78,.40,.44,.34)}})); m.frustumCulled=false; sc.monde.add(m); m.place=function(){ var C=sc.base, D=74, H=(C?C.d:20)+D, l=H*Math.tan(sc.cam.fov*Math.PI/360)*(sc.w&&sc.h?sc.w/sc.h:1.6), k=Math.max(.40,Math.min(1,l*.40/7)); m.scale.setScalar(k); m.position.set((C?C.x:0)+l*.60,-.05,-D); m.rotation.y=-.16; }; m.place(); return m;
}
/* ---------- des pièces d'or qui jaillissent et retombent ---------- */
function n3Pieces(sc){
  var n=[36,56,84,120][sc.qual], m=new THREE.InstancedMesh(n3Geo('piece'),n3Matiere({}),n), i; m.count=0; m.frustumCulled=false; m.castShadow=false; sc.monde.add(m); m.l=[]; m.n9=n;
  m.jet=function(x,y,z,f){ if(m.l.length>=n) m.l.shift(); var a=Math.random()*6.283, k=Math.random(); m.l.push({p:new THREE.Vector3(x+Math.cos(a)*.5*k,y,z+Math.sin(a)*.25*k),v:new THREE.Vector3(Math.cos(a)*tb3Alea(.4,2.4)*f,tb3Alea(4.6,8.4)*f,Math.sin(a)*tb3Alea(.3,1.7)*f),r:new THREE.Euler(Math.random()*6,Math.random()*6,0),w:[tb3Alea(-12,12),tb3Alea(-9,9)],s:tb3Alea(.20,.30)}); };
  m.pas=function(dt){ var k=0; m.l=m.l.filter(function(q){ q.v.y-=10.5*dt; q.p.addScaledVector(q.v,dt); q.r.x+=q.w[0]*dt; q.r.y+=q.w[1]*dt; if(q.p.y<0){ if(Math.random()<.3) tb3Impact(sc,q.p.x,q.p.z,.28); return false; } return true; }); m.l.forEach(function(q){ m.setMatrixAt(k++,sc.m4.compose(q.p,sc.q.setFromEuler(q.r),sc.un.set(q.s,q.s,q.s))); }); m.count=k; m.instanceMatrix.needsUpdate=true; }; return m;
}
/* ---------- les pixels de la VAR ---------- */
function n3Cubes(sc){
  var n=[60,100,150,220][sc.qual], m=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:'#fff'}),n), c=new THREE.Color(); m.count=0; m.frustumCulled=false; sc.monde.add(m); m.n9=n; for(var i=0;i<n;i++) m.setColorAt(i,c); m.l=[]; return m;
}
/* ---------- le feu d'artifice : tout se calcule sur la carte graphique ---------- */
function n3Artifice(sc){
  var N=[700,1200,1900,2600][sc.qual], g=new THREE.BufferGeometry(), at={position:3,aV:4,aC:4,aT:3}, K={}, i=0; Object.keys(at).forEach(function(k){ var a=K[k]=new THREE.BufferAttribute(new Float32Array(N*at[k]),at[k]); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k,a); }); for(var j=0;j<N;j++) K.aT.setXYZ(j,-99,1,0);
  var m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:{value:0},ph:{value:600}},
    vertexShader:'attribute vec4 aV,aC;attribute vec3 aT;uniform float t,ph;varying vec4 c;void main(){float k=t-aT.x-aT.z,L=aV.w;if(k<0.||k>L||t<aT.x){gl_Position=vec4(9.,9.,9.,1.);gl_PointSize=0.;return;}float u=k/L,dr=aT.y;vec3 p=position+aV.xyz*(1.-exp(-dr*k))/dr;p.y-=.95*k*k;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(ph*aC.w*(1.-u*.55)*(1.-aT.z*3.)/max(.5,-v.z),1.,64.);float s=.75+.25*sin(t*34.+position.x*91.+aV.x*57.);c=vec4(mix(vec3(1.),aC.rgb,smoothstep(0.,.16,u)),pow(1.-u,1.35)*mix(1.,s,smoothstep(.4,.8,u))*(1.-aT.z*4.));}',
    fragmentShader:'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*5.)*(1.-smoothstep(.8,1.,d));gl_FragColor=vec4(c.rgb*c.a*a*3.4,1.);}'})); m.frustumCulled=false; m.visible=false; m.renderOrder=57; sc.monde.add(m); m.jusque=0;
  function pt(x,y,z,vx,vy,vz,vie,r,v,b,s,t0,dr,lag){ K.position.setXYZ(i,x,y,z); K.aV.setXYZW(i,vx,vy,vz,vie); K.aC.setXYZW(i,r,v,b,s); K.aT.setXYZ(i,t0,dr,lag); i=(i+1)%N; m.jusque=Math.max(m.jusque,t0+vie+.4); m.sale=true; }
  /* une fleur de feu : sphère, anneau ou saule */
  m.fleur=function(x,y,z,coul,f,t0,forme){ var c=new THREE.Color(coul), n=Math.round([26,44,64,86][sc.qual]*(forme==='anneau'?.7:1)), q, l, a, b, k; for(q=0;q<n;q++){ a=Math.random()*6.283; b=Math.acos(2*(q+.5)/n-1); k=(forme==='saule'?tb3Alea(.55,1):tb3Alea(.90,1.06))*f*5.4; var vx=Math.sin(b)*Math.cos(q*2.399963), vy=Math.cos(b), vz=Math.sin(b)*Math.sin(q*2.399963); if(forme==='anneau'){ a=q/n*6.283; vx=Math.cos(a); vy=Math.sin(a)*.36; vz=Math.sin(a)*.93; } for(l=0;l<3;l++) pt(x,y,z,vx*k,vy*k,vz*k,forme==='saule'?tb3Alea(1.9,2.6):tb3Alea(1.15,1.7),c.r,c.g,c.b,.17*Math.sqrt(f),t0,forme==='saule'?1.5:2.0,l*.055); } };
  m.fusee=function(x,z,y,coul,f,forme){ var t0=sc.temps, n=[8,12,18,24][sc.qual], d=.82, q; for(q=0;q<n;q++){ var u=q/n, h=y*(1-Math.pow(1-u,1.7)); pt(x+tb3Alea(-.05,.05),h,z,tb3Alea(-.15,.15),-.6,0,tb3Alea(.25,.5),1.,.72,.34,.10,t0+u*d,2,0); } m.fleur(x,y,z,coul,f,t0+d,forme); tb3A(sc,d,function(){ n3FinSon('petard'); n3Lampe(sc,new THREE.Vector3(x,y,Math.max(z,-6)),coul,14); m.lum=.5; }); };
  m.pas=function(dt){ m.visible=sc.temps<m.jusque; if(m.sale){ m.sale=false; Object.keys(K).forEach(function(k){ K[k].needsUpdate=true; }); } m.material.uniforms.t.value=sc.temps; m.material.uniforms.ph.value=(sc.h||600)*(sc.d||1)/(2*Math.tan(sc.cam.fov*Math.PI/360)); if(m.lum>0){ m.lum-=dt; if(!sc.boum) sc.feu.intensity=Math.max(0,m.lum)*28; if(m.lum<=0) n3Lampe(sc,null,'',0); } }; return m;
}
/* un cône de lumière dorée, qui monte d'un coffre ou tombe sur une coupe */
function n3Faisceau(sc,coul,r0,r1,h){
  var m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r0,h,36,1,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(coul)},k:{value:0},t:{value:0}},vertexShader:'varying vec2 u;varying vec3 n,v;void main(){u=uv;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader:'varying vec2 u;varying vec3 n,v;uniform vec3 c;uniform float k,t;void main(){float f=pow(max(1e-4,abs(dot(normalize(n),v))),1.6),r=.72+.28*sin(u.x*37.7+t*1.7)*sin(u.x*62.8-t*1.1);gl_FragColor=vec4(max(vec3(0.),c*f*r*pow(clamp(1.-u.y,0.,1.),1.5)*smoothstep(0.,.05,u.y)*smoothstep(1.,.96,u.y)*k),1.);}'})); m.frustumCulled=false; m.renderOrder=13; m.visible=false; return m;
}

/* ---------- la pieuvre : cinq bras qui suivent une ligne, et une tête qui sort de l'eau ---------- */
function n3Pieuvre(sc){
  var A=sc.atelier; if(A.pieuvre) return A.pieuvre; var d=N3.f.tentacule, G=A.pieuvre=new THREE.Group(), M=n3Matiere({}), i; G.bras=[]; G.visible=false; sc.monde.add(G);
  for(i=0;i<5;i++){ var g=new THREE.Group(), B=d.piv.map(function(p){ var b=new THREE.Bone(); b.position.set(p[0],p[1],p[2]); return b; }); B.forEach(function(b){ g.add(b); }); var m=new THREE.SkinnedMesh(n3Geo('tentacule'),M); g.add(m); g.updateMatrixWorld(true); m.bind(new THREE.Skeleton(B)); m.frustumCulled=false; m.castShadow=true; g.os=B; G.add(g); g.pts=B.map(function(){ return new THREE.Vector3(); }); G.bras.push(g); }
  G.tete=new THREE.Mesh(n3Geo('poulpe'),M); G.tete.castShadow=true; G.tete.frustumCulled=false; G.add(G.tete); return G;
}
/* les os d'un bras le long de ses points ; les ventouses regardent l'axe (x, z) */
function n3BrasPose(g,k,x,z){
  var V=g.V||(g.V={X:new THREE.Vector3(),Y:new THREE.Vector3(),Z:new THREE.Vector3(),m:new THREE.Matrix4()}), P=g.pts, n=P.length, i; for(i=0;i<n;i++){ V.Y.subVectors(P[Math.min(n-1,i+1)],P[Math.max(0,i-1)]).normalize(); V.X.set(P[i].x-x,0,P[i].z-z); if(V.X.lengthSq()<1e-4) V.X.set(1,0,0); V.X.addScaledVector(V.Y,-V.X.dot(V.Y)); if(V.X.lengthSq()<1e-5) V.X.set(0,1,0).addScaledVector(V.Y,-V.Y.y); V.X.normalize(); V.Z.crossVectors(V.X,V.Y); V.m.makeBasis(V.X,V.Y,V.Z); var b=g.os[i]; b.quaternion.setFromRotationMatrix(V.m); b.position.copy(P[i]); b.scale.set(k,k,k); }
}

/* ---------- un coq de plus : footballeur, soigneur, ou fou de rage ---------- */
function n3Acteur(sc,nom){
  var A=sc.atelier, q=A[nom]; if(q) return q; if(nom==='enrage'){ q=n3Arbitre(sc,{robe:1}); var u=q.matiere.userData.u; ['#2A0206','#FF3A14','#0C0206','#A80E1A'].forEach(function(c,i){ u[['uRa','uRb','uRc','uRd'][i]].value.set(c); }); var pt=N3.f.coq_corps.piv[N3.f.coq_corps.noms.indexOf('tete')]; q.ragY=n3Lumiere('#FF2208',5); [['rage',n3Matiere({})],['rage_yeux',q.ragY]].forEach(function(p){ var m=new THREE.Mesh(n3Geo(p[0]),p[1]); m.position.set(-pt[0],-pt[1],-pt[2]); m.frustumCulled=false; q.tete.add(m); }); }
  else q=n3Arbitre(sc,{robe:nom==='tacleur'?3:nom==='soin2'?2:1,tenue:nom==='tacleur'?'foot_tenue':'soin_tenue'}); A[nom]=q; return q;
}
/* ============================================================ LES HISTOIRES */
Object.assign(n3PerduActes,{
  /* les nuages s'amassent, la pluie tombe, puis la foudre frappe ; plusieurs perdants : elle les prend l'un après l'autre */
  foudre:function(sc,o){
    var A=sc.atelier, E=A.eclair, L=o.l.slice(), n=L.length, P=N3_PERDRE.foudre, t0=1.62, fin=t0+(n-1)*P.n+1.35, V=new THREE.Vector3(), W=new THREE.Vector3(), frappe=-9, qui=null, bas=9; o.d=fin+1.15; sc.orageN=(sc.orageN||0)+1;
    var N=L.slice(0,3).map(function(c,i){ var m=A.nuages[i], p=c.G.position; m.visible=true; m.userData={x:p.x,y:p.y+TB3_S+sc.hp+2.75,z:p.z-.15,de:(i%2?1:-1)*(p.x>0?-1:1)*(7+i*2),k:1.02}; return m; }); function sur(i){ var m=N[Math.min(i,N.length-1)]; if(i>=N.length){ var p=L[i].G.position; m.userData.x=p.x; m.userData.y=p.y+TB3_S+sc.hp+2.75; m.userData.z=p.z-.15; } return m; }
    o.fin=function(){ N.forEach(function(m){ m.visible=false; }); E.force(0); n3Orage(sc,0,0); n3Lampe(sc,null,'',0); }; n3FinSon('gronde');
    o.pas=function(t,dt,a){
      var T=sc.temps, ar=n3Entre(t,0,1.15), dp=n3Entre(t,fin,fin+1.05), lu=0, i; var ef=frappe<0?0:t-frappe, ec=ef<.5&&frappe>0?Math.max(Math.exp(-ef*14),ef>.10&&ef<.34?.75*Math.exp(-(ef-.10)*16):0,ef>.24?.55*Math.exp(-(ef-.24)*11):0):0, pre=t>.86&&t<1.06?.55*Math.sin((t-.86)/.20*Math.PI):t>1.26&&t<1.36?.4:0;
      N.forEach(function(m,k){ var u=m.userData; m.position.x+=((u.x+u.de*(1-ar))-m.position.x)*(t<.05?1:Math.min(1,dt*9)); m.position.y=u.y+(1-ar)*2.4+dp*2.0+Math.sin(T*1.3+k)*.06; m.position.z=u.z-(1-ar)*2.6; var s=u.k*(.25+.75*ar)*(1-dp)*(1+.025*Math.sin(T*3.1+k)); m.scale.set(s*1.02,s*.94,s*.90); m.rotation.y=Math.sin(T*.4+k)*.10; m.material.userData.u.uEc.value=pre*3.2+ec*7; });
      n3Orage(sc,(.93*ar)*(1-dp),pre*.16+ec*.62);
      /* la pluie, sous chaque nuage */
      if(t>.55&&t<fin&&!sc.lent){ var r=[2,3,4,6][sc.qual]; N.forEach(function(m){ for(i=0;i<r;i++) n3Goutte(sc,m.position.x+tb3Alea(-1.5,1.5),m.position.y-.35,m.position.z+tb3Alea(-.7,1.1),-.5,-9,.2,tb3Alea(.010,.016),new THREE.Color(.62,.74,1.),7,.62); }); }
      for(i=0;i<n;i++) if(n3Quand(a,t,t0+i*P.n)){ frappe=t0+i*P.n; qui=L[i]; bas=0; n3FinSon('tonnerre'); }
      if(qui){ var g=qui.G.position, haut=g.y+TB3_S+sc.hp+.35, m=sur(L.indexOf(qui)); ef=t-frappe;
        /* trois coups dans le même éclair, chacun dessiné autrement */
        [0,.10,.24].forEach(function(d,k){ if(n3Quand(a,t,frappe+d)){ E.debut(); E.trait(V.set(m.position.x+tb3Alea(-.5,.5),m.position.y+.1,m.position.z),W.set(g.x,haut-k*.4,g.z+.05),.20-.05*k,5-k); if(!k) E.trait(V.set(m.position.x-.8,m.position.y,m.position.z),W.set(g.x+tb3Alea(-1.6,1.6),g.y+TB3_S*.5,g.z+.9),.07,2); E.fini(1); } });
        if(ef<.5) E.force(ec); n3Lampe(sc,W.set(g.x,haut+.5,g.z+1.3),'#BFD6FF',ec*60);
        if(!bas&&ef>.03){ bas=1; tb3Boum(sc,qui); sc.ralenti=.20; n3Etincelles(sc,W.set(g.x,haut-.4,g.z),46,8.5,[2.0,2.7,4.4],.75); for(i=0;i<8;i++) tb3Fume(sc,{x:g.x+tb3Alea(-.5,.5),y:g.y+TB3_S+tb3Alea(.1,.9),z:g.z+tb3Alea(-.2,.6),vx:tb3Alea(-.7,.7),vy:tb3Alea(.8,2),vz:tb3Alea(0,.5),s0:.5,s1:tb3Alea(1.4,2.4),vie:tb3Alea(1.3,2.2),a:.7,c0:[.05,.05,.08],c1:[.02,.02,.03],add:0}); }
        /* le courant court encore sur l'épave */
        if(ef>.52&&t<fin&&(o.ar=(o.ar||0)-dt)<=0){ o.ar=tb3Alea(.05,.13); E.debut(); L.forEach(function(c){ if(!c.mort) return; var p=c.G.position, q=Math.random()*6.28, b=q+tb3Alea(1.2,2.6), y=p.y+TB3_S; E.trait(V.set(p.x+Math.cos(q)*.82,y+tb3Alea(.1,.5),p.z+Math.sin(q)*.82),W.set(p.x+Math.cos(b)*.9,y-tb3Alea(0,1.4),p.z+.95),.045,0); }); E.fini(tb3Alea(.35,.9)); if(Math.random()<.4) n3FinSon('arc'); } else if(ef>.52&&t<fin) E.force(E.material.uniforms.k.value*.82); if(t>=fin) E.force(0); }
    }; },

  /* trop court, trop long, touché : trois coups de canon tirés du château d'If */
  canon:function(sc,o){
    var c=o.c, g=c.G.position, H=sc.atelier.chateau, b=sc.atelier.boulet||(sc.atelier.boulet=new THREE.Mesh(n3Geo('boulet'),n3Matiere({}))), s=g.x>0?-1:1, B=new THREE.Vector3(), LE=null; if(!b.parent){ b.castShadow=true; b.frustumCulled=false; sc.monde.add(b); } b.visible=false; H.place(); var k=H.scale.x, F=new THREE.Vector3(H.position.x-.4*k,H.position.y+1.9*k,H.position.z+2.7*k), haut=g.y+TB3_S+sc.hp*.45;
    var tirs=[{t:.35,d:1.15,p:new THREE.Vector3(g.x+s*2.1,0,g.z+2.6),h:9.5},{t:1.15,d:1.10,p:new THREE.Vector3(g.x-s*2.2,0,Math.min(sc.cam.position.z-4.2,g.z+7.2)),h:10.5},{t:2.10,d:1.12,p:new THREE.Vector3(g.x,haut,g.z-.55),h:8.5,touche:true}], suite=null; o.fin=function(){ b.visible=false; sc.lentille=null; };
    function place(q,u){ B.lerpVectors(F,q.p,u); B.y+=Math.sin(u*Math.PI)*q.h*(1-u*.35); }
    o.pas=function(t,dt,a){
      var vu=false; tirs.forEach(function(q,i){
        if(n3Quand(a,t,q.t)){ n3FinSon('canon'); sc.secousse=Math.max(sc.secousse,.16); for(var j=0;j<13;j++) tb3Fume(sc,j<4?{x:F.x,y:F.y,z:F.z+.5,vx:0,vy:0,vz:1,s0:2.2*k,s1:tb3Alea(5.5,8)*k,vie:tb3Alea(.22,.34),a:1,c0:[7,4,1.5],c1:[3,1.2,.3],add:.9}:{x:F.x+tb3Alea(-.5,.5)*k,y:F.y+tb3Alea(-.3,.5)*k,z:F.z,vx:tb3Alea(-2.6,2.6)*k,vy:tb3Alea(.2,2.2)*k,vz:tb3Alea(1,3.4)*k,s0:1.8*k,s1:tb3Alea(5,8.5)*k,vie:tb3Alea(1.5,2.6),a:.92,c0:[1.05,.94,.90],c1:[.66,.54,.58],add:0}); }
        if(n3Quand(a,t,q.t+.30)) n3FinSon('siffle'); if(t<q.t||t>=q.t+q.d) return; vu=true; var u=(t-q.t)/q.d; u=u*(.72+.28*u); place(q,u); b.position.copy(B); b.scale.setScalar(1.05+1.5*(1-u)); b.rotation.x+=dt*7; if((q.f=(q.f||0)-dt)<=0){ q.f=.028; var e=.62-.10*u; tb3Fume(sc,{x:B.x,y:B.y,z:B.z,vx:0,vy:.2,vz:0,s0:e,s1:e*2.6,vie:.85,a:.55,c0:[.92,.86,.86],c1:[.62,.55,.60],add:0}); } });
      if(!suite) b.visible=vu;
      [0,1].forEach(function(i){ var q=tirs[i]; if(n3Quand(a,t,q.t+q.d)){ n3GerbeEau(sc,q.p.x,q.p.z,i?1.9:1.5); tb3Son('plouf'); sc.secousse=Math.max(sc.secousse,.30); tb3Impact(sc,q.p.x,q.p.z,2.4); Object.keys(sc.cols).forEach(function(z){ var x=sc.cols[z]; x.recV+=(x.G.position.x>q.p.x?1:-1)*.7; x.ag=1; }); if(i) LE=sc.lentille={o:0,y:1.2,m:.9}; } }); if(LE){ LE.m*=Math.pow(.42,dt); if(LE.m<.03){ LE=null; sc.lentille=null; } }
      if(n3Quand(a,t,tirs[2].t+tirs[2].d-.10)) sc.ralenti=Math.max(sc.ralenti,.30);
      if(n3Quand(a,t,tirs[2].t+tirs[2].d)){ tb3Boum(sc,c); suite=new THREE.Vector3(-s*1.1,2.6,6.4); b.position.set(g.x,haut,g.z+.7); b.visible=true; }
      if(suite&&b.visible){ suite.y-=9.8*dt; b.position.addScaledVector(suite,dt); b.rotation.x+=dt*9; if(b.position.y<0){ b.visible=false; n3GerbeEau(sc,b.position.x,b.position.z,1.1); tb3Son('plouf'); } }
    }; },

  /* elle sort ses bras, regarde sa proie, serre, et l'emmène au fond */
  pieuvre:function(sc,o){
    var c=o.c, G=c.G, g=G.position, Q=n3Pieuvre(sc), eleve=g.y>2, k=eleve?2.35:1.78, E=eleve?3.1:2.5, T0=sc.temps, i, P=new THREE.Vector3(), D=new THREE.Vector3(), tS=3.30, tD=.95, tR=4.95, gx=g.x, gz=g.z, n=14, pas=5.4*k/(n-1), fond=0; Object.keys(sc.cols).forEach(function(q){ fond=Math.min(fond,sc.cols[q].G.position.z); }); n3Retenir0(o); n3CoqFuit(sc,c); Q.visible=true; n3FinSon('pieuvre');
    var bases=[[-1.42,2.35],[1.42,2.35],[-1.55,-2.7],[1.55,-2.7],[.15,-3.3]].map(function(p,i){ return {x:gx+p[0],z:gz+p[1],a:Math.atan2(p[1],p[0]),r:i*1.7,sg:i%2?-1:1,t:.30+i*.08,h:i<2?.92:1.05}; }), hx=gx, hz=Math.min(fond,gz)-4.6;
    o.fin=function(){ Q.visible=false; n3Remettre(o); };
    o.pas=function(t,dt,a){
      var T=sc.temps, serre=n3Entre(t,1.65,2.55), coule=t<tS?0:Math.min(1,(t-tS)/tD), desc=g.y-o.y0, y0=o.y0+TB3_S;
      if(t<.5&&(o.bu=(o.bu||0)-dt)<=0){ o.bu=.04; var z=bases[Math.floor(Math.random()*5)]; tb3Impact(sc,z.x,z.z,.7); n3Goutte(sc,z.x+tb3Alea(-.5,.5),.05,z.z+tb3Alea(-.5,.5),tb3Alea(-.4,.4),tb3Alea(.8,2.4),tb3Alea(-.3,.3),tb3Alea(.02,.06),new THREE.Color(.86,.93,1.)); }
      bases.forEach(function(q,i){ if(n3Quand(a,t,q.t+.12)){ n3GerbeEau(sc,q.x,q.z,1.15); if(i%2) tb3Son('plouf'); sc.secousse=Math.max(sc.secousse,.2); }
        var b=Q.bras[i], p=b.pts, j, u, so=n3Entre(t,q.t,q.t+.78), an, r, y, w, bx=q.x, bz=q.z, by=-.9-(1-so)*5.4*k*q.h+(coule>0?desc:0); p[0].set(bx,by,bz);
        for(j=1;j<n;j++){ u=j/(n-1);
          /* libre : il se dresse bien droit, puis se recourbe au-dessus de sa proie, et ondule */
          var th=(-.20*Math.sin(Math.min(1,u*2)*Math.PI)+2.55*Math.pow(Math.max(0,(u-.42)/.58),1.5))+Math.sin(T*2.4+q.r-u*4.4)*.30*u, la=Math.sin(T*1.9+q.r+u*2.6)*.34*u; D.set(-Math.cos(q.a)*Math.sin(th)-Math.sin(q.a)*la,Math.cos(th),-Math.sin(q.a)*Math.sin(th)+Math.cos(q.a)*la); D.normalize();
          /* enroulé : il plonge de côté et s'enroule autour du verre */
          if(serre>0){ var v=Math.max(0,(u-.46)/.54), R0=TB3_R+.36*(1-v*.62); an=q.a+q.sg*v*Math.PI*1.75; r=R0*(1+.04*Math.sin(T*9+i)*(t<tS?1:0)); y=y0+sc.hp*(.88-.80*((i*.23+v*.42)%1))+desc; P.set(gx+Math.cos(an)*r,y,gz+Math.sin(an)*r); if(u<.46){ w=u/.46; var ar=Math.sin(w*Math.PI)*1.5; P.set(bx+(gx+Math.cos(q.a)*R0-bx)*w+Math.cos(q.a)*ar*.55,by+(y-by)*w+ar*.9,bz+(gz+Math.sin(q.a)*R0-bz)*w+Math.sin(q.a)*ar*.55); }
            P.sub(p[j-1]); if(P.lengthSq()>1e-6) D.lerp(P.normalize(),serre).normalize(); }
          p[j].copy(p[j-1]).addScaledVector(D,pas); }
        n3BrasPose(b,k,gx,gz); });
      /* la tête se lève derrière tout le monde, énorme, et le regarde */
      var te=n3Entre(t,.85,1.75), H=Q.tete, he=(eleve?8.2:5.55)-.98*E; H.visible=t>.7; H.position.set(hx,-E*3.2+te*(E*3.2+he)+(coule>0?desc*1.5:0)+Math.sin(T*1.7)*.10,hz); H.scale.setScalar(E); H.rotation.set(.13*te+.04*Math.sin(T*2.1),Math.sin(T*.9)*.06,Math.sin(T*1.3)*.04); if(n3Quand(a,t,.95)){ n3GerbeEau(sc,H.position.x,hz+2.0,2.3); n3GerbeEau(sc,H.position.x-1.8,hz+1.6,1.4); n3GerbeEau(sc,H.position.x+1.8,hz+1.6,1.4); tb3Son('plouf'); sc.secousse=.4; } if(te>.2&&te<1&&!sc.lent) for(i=0;i<2+sc.qual;i++) n3Goutte(sc,hx+tb3Alea(-1.4,1.4)*E*.6,H.position.y+E*tb3Alea(.6,2.4),hz+E*.9,tb3Alea(-.4,.4),-1,.4,tb3Alea(.03,.07),new THREE.Color(.80,.90,1.),8);
      /* elle serre : le verre craque */
      if(n3Quand(a,t,2.35)) n3FinSon('serre'); if(t>2.3&&t<tS){ var fi=n3Entre(t,2.35,3.2); c.matV.uniforms.fis.value=fi; c.J.position.x=Math.sin(T*57)*.05*fi; c.recV+=Math.sin(T*31)*fi*.45; } if(n3Quand(a,t,2.62)||n3Quand(a,t,2.95)){ sc.secousse=.30; n3Etincelles(sc,P.set(gx,y0+sc.hp*.5,gz+TB3_R),10,3,[1.2,1.5,1.9],.5); }
      if(n3Quand(a,t,tS)){ n3FinSon('siphon'); n3EnvolFixe(sc,c,'Éliminé',o.y0); } if(t>=tS&&t<tS+tD&&(o.ec=(o.ec||0)-dt)<=0){ o.ec=.05; n3GerbeEau(sc,gx+tb3Alea(-1.4,1.4),gz+tb3Alea(-.8,1.6),.75); }
      n3Engloutir(sc,o,t,dt,a,tS,tD,tR); if(n3Quand(a,t,tS+tD)){ n3GerbeEau(sc,gx,gz,2.2); tb3Son('plouf'); sc.secousse=.6; } if(t>tS+tD+.35) Q.visible=false;
      if(n3Quand(a,t,tR-.25)) n3FinSon('glou'); if(n3Quand(a,t,tR+.10)){ n3GerbeEau(sc,gx,gz,1.6); tb3Son('plouf'); sc.secousse=.35; }
    }; },

  /* la mer s'ouvre sous ses pieds */
  tourbillon:function(sc,o){
    var c=o.c, G=c.G, g=G.position, m=sc.atelier.tour, R=2.35, tS=1.75, tD=1.35, tR=4.05, gx=g.x, gz=g.z, tr=m.trou; n3Retenir0(o); n3CoqFuit(sc,c); n3FinSon('siphon'); var spin=0, an=o.L0[0].r;
    o.fin=function(){ m.visible=false; tr.z=0; sc.mer.material=m.plein; n3Remettre(o); g.x=gx; g.z=gz; };
    o.pas=function(t,dt,a){
      var ou=n3Entre(t,.05,1.25)*(1-n3Entre(t,tS+tD-.05,tS+tD+.42)), T=sc.temps, f=n3Entre(t,.5,tS+.9); tr.set(gx,gz,Math.max(.001,R*ou),0); m.u.D.value=3.1*ou*ou; m.u.t.value=T; var vu=ou>.004; if(m.visible!==vu){ m.visible=vu; sc.mer.material=vu?m.perce:m.plein; } if(!vu) tr.z=0;
      /* elle tourne de plus en plus vite, et penche */
      if(t<tS+tD){ spin+=(1.2+11*f*f)*dt*f; an=o.L0[0].r-spin; G.rotation.y=an; var ro=.10*f*(1-n3Entre(t,tS+tD*.6,tS+tD)); g.x=gx+Math.cos(-spin*1.0)*ro; g.z=gz+Math.sin(-spin)*ro; c.recV+=Math.sin(spin*2)*f*.32; c.ag=1; c.tvx+=Math.sin(spin)*f*1.6; } else { g.x=gx; g.z=gz; G.rotation.y=o.L0[0].r; }
      if(ou>.25&&(o.go=(o.go||0)-dt)<=0){ o.go=.03; for(var i=0;i<1+sc.qual;i++){ var b=Math.random()*6.28, r=R*ou*tb3Alea(.75,1.02); n3Goutte(sc,gx+Math.cos(b)*r,.12,gz+Math.sin(b)*r,Math.sin(b)*3.2,tb3Alea(.6,1.9),-Math.cos(b)*3.2,tb3Alea(.012,.034),new THREE.Color(.88,.94,1.)); } }
      if(n3Quand(a,t,tS+.25)) n3EnvolFixe(sc,c,'Éliminé',o.y0);
      n3Engloutir(sc,o,t,dt,a,tS,tD,tR); if(n3Quand(a,t,tS+tD+.25)){ n3GerbeEau(sc,gx,gz,2.3); tb3Son('plouf'); sc.secousse=.62; } if(n3Quand(a,t,tR-.45)) n3FinSon('glou'); if(n3Quand(a,t,tR+.08)){ n3GerbeEau(sc,gx,gz,1.7); tb3Son('plouf'); sc.secousse=.4; }
    }; },

  /* il se pose sur le couvercle en hurlant, fume du bec, pique comme un marteau-piqueur, et tout explose */
  enrage:function(sc,o){
    var c=o.c, g=c.G.position, q=n3Acteur(sc,'enrage'), G=q.G, s=g.x>-.4?-1:1, E=2.15, haut=g.y+TB3_S+sc.hp+TB3_COIF+.03, bas=g.y+TB3_S+.10, D=new THREE.Vector3(g.x+s*8.5,haut+5.2,g.z+1.6), S=new THREE.Vector3(g.x,haut,g.z-.10), V=new THREE.Vector3(), coups=[1.62,1.86,2.06,2.22,2.36,2.48], bo=3.02, cap=s<0?-.72:-Math.PI+.72, i; n3CoqFuit(sc,c); G.visible=true; G.scale.setScalar(E); q.position.set(0,0,0); o.fin=function(){ G.visible=false; }; n3FinSon('cri');
    function boum(n,v){ V.set(g.x+(s<0?.62:-.62),haut-.05,g.z+.62); n3Etincelles(sc,V,n,v,[3.4,2.6,1.4],.5); }
    o.pas=function(t,dt,a){
      var T=sc.temps, u=Math.min(1,t/.96), vol=t<.96?1:t<bo?0:1, pi=0, crie=0, ouv=0, y=0, k, col=n3Entre(t,.8,1.1);
      G.position.lerpVectors(D,S,1-Math.pow(1-u,2.1)); G.position.y+=Math.sin(u*Math.PI)*.8;
      /* il atterrit : la colonne encaisse */
      if(n3Quand(a,t,.96)){ tb3Son('claque'); sc.secousse=.55; c.recV+=s*2.2; c.nivV-=.9; c.ag=1; for(i=0;i<7;i++) tb3Fume(sc,{x:g.x+tb3Alea(-.8,.8),y:haut,z:g.z+tb3Alea(-.3,.8),vx:tb3Alea(-1.6,1.6),vy:.4,vz:tb3Alea(0,1),s0:.25,s1:tb3Alea(.8,1.4),vie:.6,a:.42,c0:[1,.92,.86],c1:[.6,.54,.52],add:0}); }
      /* il hurle, les ailes ouvertes, en tapant du pied */
      if(t>.96&&t<1.62){ crie=Math.sin(n3Entre(t,1.0,1.58)*Math.PI); ouv=crie; y=Math.abs(Math.sin((t-1)*19))*.06; } if(n3Quand(a,t,1.02)) n3FinSon('cri'); if(n3Quand(a,t,1.12)||n3Quand(a,t,1.32)||n3Quand(a,t,1.50)){ sc.secousse=Math.max(sc.secousse,.22); c.recV+=(Math.random()-.5)*1.6; }
      coups.forEach(function(x,n){ var w=(t-x+.085)/.085; if(w>0&&w<=1) pi=Math.max(pi,w*w); else if(w>1&&w<2.1) pi=Math.max(pi,1-(w-1)/1.1); if(n3Quand(a,t,x)){ c.fisV=.18+.16*(n+1); c.choc=.08; c.recV+=(n%2?1:-1)*(1.6+n*.4); c.tvx+=(n%2?2:-2); c.ag=1; sc.secousse=.20+.06*n; n3FinSon('pic'); boum(10+3*n,3.4+.5*n); for(i=0;i<3+n;i++) if(sc.eclats.length<sc.nEclats) sc.eclats.push({p:V.clone(),v:new THREE.Vector3(tb3Alea(-2.6,2.6),tb3Alea(1.4,4.2),tb3Alea(.2,2.6)),r:new THREE.Euler(Math.random()*6,Math.random()*6,0),w:new THREE.Vector3(tb3Alea(-12,12),tb3Alea(-12,12),0),s:tb3Alea(.08,.20)}); } });
      if(t<bo&&c.fisV) c.matV.uniforms.fis.value=Math.min(1.1,c.fisV);
      /* il se redresse de toute sa hauteur, le temps se suspend, et le coup de grâce */
      var el=n3Entre(t,2.54,2.82)*(1-n3Entre(t,2.88,bo)); if(t>2.88) pi=Math.max(pi,t<bo?Math.pow((t-2.88)/(bo-2.88),2):Math.max(0,1-(t-bo)/.25)); y+=el*.42; ouv=Math.max(ouv,el); crie=Math.max(crie,el*.8); if(n3Quand(a,t,2.58)) n3FinSon('cri'); if(n3Quand(a,t,2.80)) sc.ralenti=Math.max(sc.ralenti,.36);
      if(n3Quand(a,t,bo)){ c.fisV=0; tb3Boum(sc,c); n3Etincelles(sc,V.set(g.x,haut-.7,g.z+.4),54,8.5,[4.6,1.8,.5],.8); }
      /* le souffle le soulève ; il retombe sur ce qui reste, et chante */
      if(t>bo){ var w2=t-bo, po=haut+1.9*Math.sin(Math.min(1,w2/.95)*Math.PI*.62)-(haut-bas)*n3Entre(t,bo+.30,bo+1.0); G.position.y=po; vol=1-n3Entre(t,bo+.80,bo+1.02); if(n3Quand(a,t,bo+1.0)){ tb3Son('claque'); c.recV+=s*1.4; sc.secousse=Math.max(sc.secousse,.25); } if(t>bo+1.0&&t<4.55){ crie=Math.sin((t-bo-1.0)/(4.55-bo-1.0)*Math.PI); ouv=crie*.55; } if(n3Quand(a,t,bo+1.05)) try{ jouerSon('cocorico'); }catch(e){} }
      var fu=n3Entre(t,4.55,5.3); if(t>4.55){ vol=1; G.position.x+=-s*fu*fu*8; G.position.y+=fu*fu*6.2; G.position.z+=fu*2.4; } G.position.y+=y;
      var but=t<.8?(s<0?-.25:-Math.PI+.25):t>4.5?(s<0?-.35:-Math.PI+.35):cap; G.rotation.y=t<.05?but:G.rotation.y+(but-G.rotation.y)*Math.min(1,dt*10);
      /* le corps */
      var bat=Math.sin(T*27)*vol, ai=Math.max(vol*1.20,ouv*1.75); q.ailes[0].rotation.x=-ai-bat*.80; q.ailes[1].rotation.x=ai+bat*.80; q.ailes.forEach(function(x){ x.rotation.z=0; }); q.pattes.forEach(function(x,n){ x.rotation.z=-.75*vol+(t>1.0&&t<1.6?(n?1:-1)*Math.sin((t-1)*19)*.40:0); });
      q.corps.rotation.x=0; q.corps.rotation.z=.26*vol-pi*.74+crie*.20; q.cou.rotation.z=-pi*1.10+crie*.30; q.cou.scale.y=1+pi*.34+crie*.14; q.tete.rotation.z=pi*.10+crie*.12; q.tete.rotation.y=col*(1-pi)*.12*Math.sin(T*37)*(t<bo?1:.2); q.bec.rotation.z=-Math.max(crie*(.55+.10*Math.sin(T*34)),.10*col); q.queue.rotation.z=.12*pi-.18*vol+Math.sin(T*5)*.06; q.barb.forEach(function(x,n){ x.rotation.z=Math.sin(T*17+n)*.40*col; }); n3FinCoq({},q,T); q.paup.forEach(function(x){ x.rotation.set(0,0,-.30); }); q.ragY.color.set('#FF2208').multiplyScalar(4.5+3*Math.sin(T*19));
      /* la fumée lui sort du bec, en deux jets */
      if(t>.98&&t<bo&&pi<.3&&(o.va=(o.va||0)-dt)<=0){ o.va=.045; q.tete.updateWorldMatrix(true,false); [-1,1].forEach(function(n){ V.set(.155,.09,n*.035).applyMatrix4(q.tete.matrixWorld); tb3Fume(sc,{x:V.x,y:V.y,z:V.z,vx:(s<0?1:-1)*tb3Alea(.6,1.4)-n*tb3Alea(.4,1),vy:tb3Alea(.7,1.7),vz:tb3Alea(.4,1.3),s0:.12,s1:tb3Alea(.55,.95),vie:tb3Alea(.40,.65),a:.60,c0:[1.05,.96,.93],c1:[.78,.66,.66],add:0}); }); } if(n3Quand(a,t,1.05)||n3Quand(a,t,2.56)) n3FinSon('vapeur');
      if(t>5.25) G.visible=false;
    }; },

  /* tacle les deux pieds décollés : la colonne tombe la tête la première, puis se relève sonnée */
  tacle:function(sc,o){
    var c=o.c, H=c.G, g=H.position, q=n3Acteur(sc,'tacleur'), G=q.G, s=g.x>-.4?1:-1, z=g.z+2.25, x0=g.x-s*Math.max(8.5,(sc.demi||9)*.95), tc=1.42, V=new THREE.Vector3(); n3Retenir0(o); n3CoqFuit(sc,c); G.visible=true; G.scale.setScalar(2.15); o.fin=function(){ G.visible=false; n3Remettre(o); q.rotation.set(0,0,0); q.position.set(0,0,0); };
    var tg=.78, xg=g.x-s*3.6, x1=g.x-s*1.15;
    o.pas=function(t,dt,a){
      var T=sc.temps, x, gl=n3Entre(t,tg,tg+.16), cours=t<tg?1:0, lev=n3Entre(t,2.35,2.75), i;
      if(t<tg) x=x0+(xg-x0)*(t/tg); else if(t<tc) x=xg+(x1-xg)*((t-tg)/(tc-tg)); else { var u=t-tc; x=x1+s*4.1*(1-Math.exp(-u*2.1)); }
      G.position.set(x,0,z); G.rotation.y=(s>0?0:Math.PI)-s*(t<tg?.12:-.16)+(t>2.7?s*-1.2*n3Entre(t,2.7,3.0):0); n3ArbitrePose(sc,q,T,dt,cours,0,0);
      /* sur les fesses, les pattes devant, les ailes en l'air */
      if(gl>0){ var k=gl*(1-lev); q.rotation.z=1.02*k; q.position.y=-.16*k+.02; q.position.x=.10*k; q.pattes[0].rotation.z=(.62+.10*Math.sin(T*20))*k; q.pattes[1].rotation.z=(.28-.10*Math.sin(T*20))*k; q.cou.rotation.z=-.50*k; q.tete.rotation.z=-.25*k; q.ailes[0].rotation.x=-1.5*k; q.ailes[1].rotation.x=1.5*k; if(lev>=1){ var f=Math.abs(Math.sin((t-2.75)*6)); q.ailes[0].rotation.x=-1.1-f*.5; q.ailes[1].rotation.x=1.1+f*.5; q.position.y=f*.12*(t<4.1?1:0); } n3FinCoq({},q,T); }
      if(n3Quand(a,t,tg)) n3FinSon('glisse'); if(t>tg&&t<2.3&&(o.he=(o.he||0)-dt)<=0){ o.he=.03; n3Mottes(sc,x+s*1.0,z,.9); } if(t<tg&&(o.pa=(o.pa||0)-dt)<=0){ o.pa=.16; n3Mottes(sc,x,z,.7); }
      if(n3Quand(a,t,tc-.10)) sc.ralenti=Math.max(sc.ralenti,.34); if(n3Quand(a,t,tc)){ tb3Son('claque'); sc.secousse=.5; tb3Envol(sc,c,'Tacle !','#FF7A66',1.1,.1); for(i=0;i<3;i++) n3Mottes(sc,g.x+tb3Alea(-.6,.6),g.z+1.1,1.5); }
      /* le socle vacille, la jauge passe par-dessus bord et se brise dans l'herbe */
      if(t>tc){ var w=t-tc, J=c.J; H.rotation.x=.42*Math.exp(-w*2.3)*Math.sin(w*8.2); H.rotation.y=o.L0[0].r+s*.20*Math.exp(-w*2.6)*Math.sin(w*7); if(!o.casse){ var hy=o.y0+TB3_S+2.5*w-6.2*w*w; J.position.set(s*1.25*w,hy-o.y0,.35*w+3.1*w); J.rotation.set(2.35*w+.9*w*w,0,-s*.55*w); c.ag=1; c.tvz+=dt*30;
        if(hy<.55){ o.casse=1; n3Briser(sc,c,V.set(g.x+J.position.x,.35,g.z+J.position.z+sc.hp*.35),s*.5,.9); } } }
      if(n3Quand(a,t,1.95)) tb3Son('sifflet2'); if(t>4.2){ var de=(t-4.2)/.7; G.position.x+=s*de*de*7; n3ArbitrePose(sc,q,T,dt,1,0,0); G.rotation.y=s>0?0:Math.PI; }
    }; },

  /* deux soigneurs, une civière : la jauge tombe dedans et s'en va, sirène hurlante */
  civiere:function(sc,o){
    var c=o.c, H=c.G, g=H.position, q1=n3Acteur(sc,'soin1'), q2=n3Acteur(sc,'soin2'), A=sc.atelier, C=A.civiere||(A.civiere=new THREE.Mesh(n3Geo('civiere'),n3Matiere({}))), s=g.x>-.4?1:-1, z=g.z+2.55, x0=g.x-s*Math.max(11,(sc.demi||9)*1.15), x2=g.x-s*Math.max(12.5,(sc.demi||9)*1.3), J=c.J, V=new THREE.Vector3(), W=new THREE.Vector3(), ta=1.30, tp=3.05; if(!C.parent){ C.castShadow=true; C.frustumCulled=false; C.scale.set(1.12,1.2,1.58); sc.monde.add(C); } n3Retenir0(o); n3CoqFuit(sc,c); C.visible=true; [q1,q2].forEach(function(q){ q.G.visible=true; q.G.scale.setScalar(1.95); });
    o.fin=function(){ C.visible=false; q1.G.visible=q2.G.visible=false; c.grad.visible=true; n3Remettre(o); n3Lampe(sc,null,'',0); }; n3FinSon('pinpon');
    o.pas=function(t,dt,a){
      var T=sc.temps, x, cours, sens=s, dep=t>tp; if(!dep){ var u=Math.min(1,t/ta); x=x0+(g.x-x0)*(1-Math.pow(1-u,1.4)); cours=t<ta-.1?1:Math.max(0,1-(t-ta+.1)/.16); } else { var w=(t-tp)/2.4; x=g.x+(x2-g.x)*w*w*(1.4-.4*w); cours=Math.min(1,(t-tp)/.2); sens=-s; }
      /* ils font demi-tour avec la civière : l'autre passe devant */
      var tu=n3Entre(t,tp-.42,tp-.04), fa=(s>0?0:Math.PI)+Math.PI*tu*s, y=1.02+Math.abs(Math.sin(T*19))*.05*cours; C.position.set(x,y,z); C.rotation.set(0,0,Math.sin(T*9.5)*.02*cours);
      [[q1,1],[q2,-1]].forEach(function(p,i){ var G=p[0].G; G.position.set(x+p[1]*2.62,0,z-.02); G.rotation.y=fa; n3ArbitrePose(sc,p[0],T+i*.09,dt,cours,0,0); p[0].ailes[0].rotation.x=-.42; p[0].ailes[1].rotation.x=.42; p[0].ailes.forEach(function(e){ e.rotation.z=(p[1]*(tu>.5?-1:1)*(s>0?1:-1)>0?-1:1)*-.30; }); });
      n3Lampe(sc,V.set(x,y+2.2,z+1.4),Math.sin(T*11)>0?'#FF6A1E':'#4FB4FF',12*Math.max(0,Math.sin(T*22))*(t<5.4?1:0));
      if(cours>.4&&(o.pa=(o.pa||0)-dt)<=0){ o.pa=.10; n3Mottes(sc,x+tb3Alea(-1,1)*2.6,z,.6); } if(n3Quand(a,t,tp+.1)||n3Quand(a,t,tp-1.0)&&0) n3FinSon('pinpon');
      /* elle tourne de l'œil, saute et s'allonge */
      if(t<1.55){ var ma=n3Entre(t,.5,1.5); J.rotation.z=Math.sin(T*7)*.10*ma; J.position.x=Math.sin(T*7)*.12*ma; c.ag=1; }
      else { var v=Math.min(1,(t-1.55)/.72), e=tb3Doux(v), an=s*1.571*e; W.set(C.position.x-s*sc.hp*.5*1,C.position.y+TB3_R*.96-.02,C.position.z); V.set(g.x,g.y+TB3_S,g.z).lerp(W,e); V.y+=Math.sin(v*Math.PI)*1.35; J.position.set(V.x-g.x,V.y-g.y,V.z-g.z); J.rotation.set(0,0,-an); if(v>=1){ J.rotation.x=Math.sin(T*9)*.05*cours; } if(n3Quand(a,t,2.27)){ tb3Son('claque'); sc.secousse=.30; C.userData.b=1; c.ag=1; c.tvx+=3; } }
      if(n3Quand(a,t,1.55)) tb3Son('carton'); if(n3Quand(a,t,2.30)){ c.reste.visible=true; c.debout=false; c.mort=true; tb3Face(c); tb3Envol(sc,c,'Éliminé','#FF7A66',1.2,-1.2); sc.coqE.peur=1; } if(t>=2.3&&t<5.55){ J.visible=true; c.reste.visible=true; c.grad.visible=false; c.niv=.80; c.nivV=0; }
      if(n3Quand(a,t,5.55)){ n3Eteindre(sc,c,false); C.visible=false; q1.G.visible=q2.G.visible=false; }
    }; },

  /* l'écran géant descend, on vérifie : but refusé. La jauge part en pixels */
  'var':function(sc,o){
    var c=o.c, g=c.G.position, A=sc.atelier, E=A.ecran, d=N3.f.ecran, haut=g.y+TB3_S+sc.hp+1.95, V=new THREE.Vector3(), M=A.cubes, Lz=A.laser, i; n3CoqFuit(sc,c);
    if(!E){ E=A.ecran=new THREE.Group(); var cx=E.toile=document.createElement('canvas'); cx.width=980; cx.height=580; E.tex=new THREE.CanvasTexture(cx); E.tex.colorSpace=THREE.SRGBColorSpace; E.tex.garde=true; var m=new THREE.Mesh(n3Geo('ecran'),n3Matiere({})), p=new THREE.Mesh(new THREE.PlaneGeometry(d.large*2,d.haut*2),new THREE.MeshBasicMaterial({map:E.tex})); m.castShadow=true; p.position.z=d.face; E.dalle=p; E.add(m); E.add(p); sc.monde.add(E); Lz=A.laser=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:'#fff',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})); Lz.renderOrder=14; sc.monde.add(Lz); }
    function peindre(mode,k){ var x=E.toile.getContext('2d'), W=980, H=580; x.globalAlpha=1; x.fillStyle=mode==='non'?'#B80E18':'#0A1440'; x.fillRect(0,0,W,H); x.textAlign='center'; x.textBaseline='middle'; if(mode==='non'){ x.fillStyle='rgba(0,0,0,.18)'; for(var q=-2;q<14;q++){ x.beginPath(); x.moveTo(q*90+(k*90)%180,0); x.lineTo(q*90+45+(k*90)%180,0); x.lineTo(q*90-155+(k*90)%180,H); x.lineTo(q*90-200+(k*90)%180,H); x.fill(); } x.fillStyle='#fff'; tb3Texte(x,'BUT',W/2,185,210,'800 condensed',W-80); tb3Texte(x,'REFUSÉ',W/2,400,230,'800 condensed',W-60); }
      else { x.strokeStyle='rgba(120,190,255,.20)'; x.lineWidth=3; for(q=0;q<=W;q+=70){ x.beginPath(); x.moveTo(q,0); x.lineTo(q,H); x.stroke(); } for(q=0;q<=H;q+=70){ x.beginPath(); x.moveTo(0,q); x.lineTo(W,q); x.stroke(); } x.fillStyle='#fff'; tb3Texte(x,'VAR',W/2,190,250,'800 condensed',W-80); x.fillStyle='#7FD4FF'; tb3Texte(x,'Vérification'+'...'.slice(0,1+Math.floor(k*5)%3),W/2,400,92,'700',W-100); x.fillStyle='rgba(255,255,255,.18)'; x.fillRect(110,482,W-220,34); x.fillStyle='#FFD23A'; x.fillRect(110,482,(W-220)*Math.min(1,k),34); } E.tex.needsUpdate=true; }
    peindre('va',0); E.visible=true; Lz.visible=false; M.l=[]; M.count=0; o.fin=function(){ E.visible=false; Lz.visible=false; M.count=0; M.l=[]; }; var tn=2.55, tx=2.95, coul=new THREE.Color(n3Franc(c.j.c)), Y0=g.y+TB3_S;
    o.pas=function(t,dt,a){
      var T=sc.temps, y, u=t; if(t<.78) y=haut+11*Math.pow(1-t/.78,2); else y=haut+Math.exp(-(t-.78)*4)*.34*Math.sin((t-.78)*12); var mo=n3Entre(t,4.55,5.45); E.position.set(g.x,y+mo*mo*12,g.z-.55); E.rotation.set(.10,-g.x*.02,Math.sin(T*1.9)*.012+(t<1.6?Math.exp(-(t)*2)*.05*Math.sin(t*9):0));
      if(t<tn&&(o.pe=(o.pe||0)-dt)<=0){ o.pe=.09; peindre('va',Math.max(0,(t-.6)/1.75)); } if(t>=tn&&(o.pe=(o.pe||0)-dt)<=0){ o.pe=.10; peindre('non',T*2); } E.dalle.material.color.setScalar(t>=tn&&t<tn+.9?1.1+.7*Math.abs(Math.sin((t-tn)*10)):1.12);
      [.95,1.35,1.75,2.15].forEach(function(k){ if(n3Quand(a,t,k)) n3FinSon('bip'); }); if(n3Quand(a,t,.74)){ tb3Son('claque'); sc.secousse=.25; }
      /* un trait de lumière passe et repasse sur la jauge */
      if(t>.95&&t<tn){ var f=.5-.5*Math.cos((t-.95)*5.2); Lz.visible=true; Lz.position.set(g.x,Y0+sc.hp*f,g.z+TB3_R+.05); Lz.scale.set(TB3_R*2.7,.07,1); Lz.rotation.set(0,0,0); Lz.material.color.setRGB(.6,2.2,4.4); c.ag=1; } else if(t>=tn&&t<tx){ Lz.visible=true; Lz.position.set(g.x,Y0+sc.hp*.55,g.z+TB3_R+.10); Lz.rotation.z=-.34; Lz.scale.set(TB3_R*3.6*n3Entre(t,tn,tn+.14),.16,1); Lz.material.color.setRGB(6.5,.5,.3); } else Lz.visible=false;
      if(n3Quand(a,t,tn)){ n3FinSon('buzzer'); sc.secousse=.4; }
      if(n3Quand(a,t,tx)){ n3FinSon('pixels'); n3Eteindre(sc,c,false); c.coiffe.visible=false; for(i=0;i<M.n9;i++){ var an=Math.random()*6.283, r=TB3_R*Math.sqrt(Math.random())*1.05, h=Math.random(); M.l.push({p:new THREE.Vector3(g.x+Math.cos(an)*r,Y0+h*(sc.hp+.3),g.z+Math.sin(an)*r),d:(1-h)*.75+Math.random()*.25,s:tb3Alea(.09,.19),r:Math.random()*6.28,k:Math.random(),v:tb3Alea(.8,1.3)}); M.setColorAt(i,h<.45?coul:sc.tmpP||(sc.tmpP=new THREE.Color('#BFE4FF'))); } if(M.instanceColor) M.instanceColor.needsUpdate=true; }
      if(n3Quand(a,t,tx+1.0)) tb3Envol(sc,c,'Éliminé','#FF7A66',1.2,-1.35);
      if(M.l.length){ var n=0; M.l.forEach(function(q){ var z=Math.max(0,t-tx-q.d)*q.v, e=Math.min(1,z/1.05), w=e*e, s=q.s*(1-w*.8)*(e>=1?0:1); V.set(q.p.x+(E.position.x+(q.k-.5)*3.2-q.p.x)*w+Math.sin(q.r+z*8)*.25*Math.sin(e*Math.PI),q.p.y+(E.position.y-q.p.y)*w,q.p.z+(E.position.z+.4-q.p.z)*w+Math.sin(e*Math.PI)*.5); sc.e.set(q.r+z*5,q.r,z*4); M.setMatrixAt(n++,sc.m4.compose(V,sc.q.setFromEuler(sc.e),sc.un.set(s,s,s))); }); M.count=t>tx+2.1?0:n; M.instanceMatrix.needsUpdate=true; }
    }; },

  /* la foudre tombe sur le toit : un projecteur se décroche */
  projo:function(sc,o){
    var c=o.c, g=c.G.position, A=sc.atelier, E=A.eclair, m=A.projo||(A.projo=new THREE.Mesh(n3Geo('projo'),n3Matiere({}))), s=g.x>0?-1:1, V=new THREE.Vector3(), W=new THREE.Vector3(), B=new THREE.Vector3(g.x,g.y+TB3_S+sc.hp*.75,g.z), F=new THREE.Vector3(g.x+s*3.4,g.y+17,g.z-3.2), tf=.95, t1=2.28, v=null, n=0; if(!m.parent){ m.castShadow=true; m.frustumCulled=false; sc.monde.add(m); } m.visible=false; m.scale.setScalar(1.12); o.fin=function(){ m.visible=false; E.force(0); n3Orage(sc,0,0); n3Lampe(sc,null,'',0); }; n3FinSon('gronde'); n3CoqFuit(sc,c);
    o.pas=function(t,dt,a){
      var T=sc.temps, ef=t-tf, ec=ef>0&&ef<.55?Math.max(Math.exp(-ef*13),ef>.12?.7*Math.exp(-(ef-.12)*12):0):0, pre=t>.45&&t<.6?.4*Math.sin((t-.45)/.15*Math.PI):0, noir=.62*n3Entre(t,0,.8)*(1-n3Entre(t,3.5,4.6)); if(ef>.2&&ef<1.5) noir=Math.max(noir,(Math.sin(T*31)+Math.sin(T*47)>.2?.86:.55)*(1-n3Entre(ef,1.0,1.5)*.4)); n3Orage(sc,noir,pre*.2+ec*.55);
      if(n3Quand(a,t,tf)||n3Quand(a,t,tf+.12)){ if(t<tf+.1) n3FinSon('tonnerre'); E.debut(); E.trait(V.set(g.x+s*5+tb3Alea(-2,2),30,-34),W.set(g.x+s*6.5,11.2,-36),1.25,5); E.fini(1); sc.secousse=.35; } if(ef>=0&&ef<.6) E.force(ec); 
      if(n3Quand(a,t,1.32)){ m.visible=true; n3FinSon('siffle'); }
      if(m.visible&&!v){ var u=Math.min(1,(t-1.32)/(t1-1.32)), z=u*u*(.55+.45*u); m.position.lerpVectors(F,B,z); m.rotation.set(-1.25+u*2.1,s*(.5+u*1.6),s*(1-u)*2.2); if((o.ga=(o.ga||0)-dt)<=0){ o.ga=.022; n3Etincelles(sc,m.position,4,2.4,[4.5,2.8,1.0],.55); } n3Lampe(sc,m.position,'#FFE9C0',16+10*Math.sin(T*44)); m.material.userData.u.uEc.value=.4+.8*Math.max(0,Math.sin(T*37)); }
      if(n3Quand(a,t,t1-.09)) sc.ralenti=Math.max(sc.ralenti,.26);
      if(!v&&t>=t1){ v=new THREE.Vector3(s*2.1,4.1,4.6); m.position.copy(B); tb3Boum(sc,c); n3Etincelles(sc,B,60,9,[4.6,3.6,1.8],.8); m.material.userData.u.uEc.value=0; sc.secousse=1; }
      if(v){ v.y-=11*dt; m.position.addScaledVector(v,dt); if(n<3){ m.rotation.x+=dt*(4.2-n*1.4); m.rotation.z+=dt*s*(2.6-n); } if(m.position.y<.62&&v.y<0){ m.position.y=.62; n++; if(n<4){ n3Mottes(sc,m.position.x,m.position.z,2.4/n); tb3Son(n<2?'claque':'rebond'); sc.secousse=Math.max(sc.secousse,.4/n); n3Etincelles(sc,m.position,16/n,4,[4.2,2.6,1.],.5); } v.y*=-.34; v.x*=.5; v.z*=.45; if(n>2){ v.set(0,0,0); m.position.y=.55; } } if(n>1&&(o.fu=(o.fu||0)-dt)<=0){ o.fu=.12; tb3Fume(sc,{x:m.position.x+tb3Alea(-.7,.7),y:m.position.y+.3,z:m.position.z,vx:.15,vy:.95,vz:0,s0:.3,s1:1.5,vie:1.7,a:.42,c0:[.14,.13,.16],c1:[.06,.06,.09],add:0}); } var di=n3Entre(t,4.35,4.85); m.scale.setScalar(1.12*(1-di)); if(di>=1) m.visible=false; }
    }; }
});

/* ============================================================
   LA FÊTE DU GAGNANT
   sc.fete : le temps qu'il lui faut avant d'ouvrir la page des XP
   ============================================================ */
var N3_FETES={mer:['coffre','dauphins'],stade:['coupe','tifo']}, N3_FETE_S={coffre:7.2,dauphins:7.6,coupe:6.6,tifo:7.4};
function n3Fete(sc,j){
  n3FeteStop(sc); if(!sc.finsOk||sc.lent) return; var l=N3_FETES[n3DecorDe(sc)]; if(!l) return; var h=0, id=String(sc.data.id||''), i; for(i=0;i<id.length;i++) h=(h*33+id.charCodeAt(i))%9973; var k=sc.feteVeut||l[h%l.length], c=sc.cols[j.id]; if(!c||!n3FeteActes[k]) return;
  var o=sc.feteN={k:k,c:c,t:0,fin:function(){}}; sc.fete=N3_FETE_S[k]; var debout=sc.w/sc.h<1.15||sc.rangs>1; sc.feteHaut={coupe:1.35,dauphins:1.2,tifo:debout?3.1:1.1,tag:debout?3.3:2.2,mere:1.6,quartier:1.4}[k]||0; sc.feteLarge=debout&&(k==='coffre'||k==='dauphins'||k==='quartier'||k==='carreau'); try{ n3FeteActes[k](sc,o); }catch(e){ if(window.console) console.warn('fête 3D',e); n3FeteStop(sc); sc.fete=0; }
}
function n3FeteStop(sc){ var o=sc.feteN; if(!o) return; sc.feteN=null; sc.feteHaut=0; sc.feteLarge=false; try{ o.fin(); }catch(e){} }
function n3PasFete(sc,dt,T){ var o=sc.feteN, a; if(sc.atelier&&sc.atelier.artifice) sc.atelier.artifice.pas(dt); if(!o) return; a=o.t; o.t+=dt; try{ o.pas(o.t,dt,a); }catch(e){ if(window.console) console.warn('fête 3D',e); n3FeteStop(sc); } }
var N3_FEUX=['#FF4A5E','#FFC93A','#4FE0B0','#5AA8FF','#FF8AE0','#FFFFFF','#FF8A2E'];
var n3FeteActes={
  /* un coffre remonte du fond, s'ouvre, et l'or jaillit */
  coffre:function(sc,o){
    var A=sc.atelier, g=o.c.G.position, K=A.coffre, s=g.x>.6?-1:1, V=new THREE.Vector3(); if(!K){ K=A.coffre=new THREE.Group(); var M=n3Matiere({}), b=new THREE.Mesh(n3Geo('coffre_bas'),M), h=K.haut=new THREE.Group(), m=new THREE.Mesh(n3Geo('coffre_haut'),M); [b,m].forEach(function(x){ x.castShadow=x.receiveShadow=true; x.frustumCulled=false; }); h.position.set(0,.92,-.78); h.add(m); K.add(b); K.add(h); K.lu=n3Faisceau(sc,'#FFB01E',.95,2.3,5.2); K.lu.position.y=3.4; K.add(K.lu); sc.monde.add(K); }
    var large=sc.w/sc.h>1.15&&sc.rangs<2, dv=Object.keys(sc.cols).reduce(function(m,n){ return Math.max(m,sc.cols[n].G.position.z); },-99), bx=sc.base?sc.base.x:0, X=large?g.x-2.95:bx+(Math.abs(g.x-bx)<.3?.7:g.x<bx?.5:-.5), Z=large?g.z+1.35:dv+3.3; K.visible=true; K.scale.setScalar(large?1.18:.86); K.rotation.set(0,large?.42:-s*.34,0); K.haut.rotation.x=0; K.lu.visible=true; K.lu.material.uniforms.k.value=0; o.fin=function(){ K.visible=false; A.pieces.l=[]; A.pieces.count=0; n3Lampe(sc,null,'',0); }; n3FinSon('coffre');
    o.pas=function(t,dt,a){
      var T=sc.temps, m=n3Entre(t,.15,1.05), ou=n3Entre(t,1.30,1.85), y=-2.6+m*2.72+(t>1.05?Math.exp(-(t-1.05)*3)*.22*Math.sin((t-1.05)*9):0)+Math.sin(T*1.6)*.06; K.position.set(X,y,Z); K.rotation.z=Math.sin(T*1.25)*.035+(t<1.3?.05*Math.sin(t*14)*(1-ou):0); K.rotation.x=.05+Math.sin(T*.95)*.025; K.haut.rotation.x=-1.92*ou-.10*Math.exp(-Math.max(0,t-1.85)*5)*Math.sin((t-1.85)*16)*(t>1.85?1:0);
      if(n3Quand(a,t,.42)){ n3GerbeEau(sc,X,Z,1.9); tb3Son('plouf'); sc.secousse=.3; } if(t>.5&&t<2.4&&(o.ru=(o.ru||0)-dt)<=0){ o.ru=.03; n3Goutte(sc,X+tb3Alea(-1.4,1.4),y+tb3Alea(.1,.9),Z+tb3Alea(.3,.95),0,-.2,.2,tb3Alea(.014,.030),new THREE.Color(.80,.90,1.),8); }
      K.lu.material.uniforms.k.value=ou*(.62+.10*Math.sin(T*5)); K.lu.material.uniforms.t.value=T; if(t>1.35) n3Lampe(sc,V.set(X,y+1.6,Z+1.0),'#FFB52E',ou*(11+2*Math.sin(T*7)));
      if(t>1.45){ var fo=t<4.6?1:.22; o.pi=(o.pi||0)+dt*[16,26,38,54][sc.qual]*fo; while(o.pi>1){ o.pi--; A.pieces.jet(X,y+1.2,Z-.05,t<4.6?tb3Alea(.75,1.12):tb3Alea(.5,.75)); } if((o.so=(o.so||0)-dt)<=0&&t<6){ o.so=.62; n3FinSon('pieces'); } if((o.et=(o.et||0)-dt)<=0){ o.et=.10; n3Etincelles(sc,V.set(X+tb3Alea(-.9,.9),y+1.2+tb3Alea(0,1),Z+tb3Alea(-.3,.6)),2,1.6,[4,2.8,.9],.8); } } A.pieces.pas(dt);
      if(n3Quand(a,t,1.5)||n3Quand(a,t,3.4)) try{ jouerSon(t<2?'victoire':'cocorico'); }catch(e){}
    }; },
  /* le Vieux-Port en fête : des fusées, et trois dauphins qui sautent */
  dauphins:function(sc,o){
    var A=sc.atelier, g=o.c.G.position, D=A.dauphins, d=N3.f.dauphin, l=(sc.demi||9)*.92, dev=0, i; Object.keys(sc.cols).forEach(function(n){ dev=Math.max(dev,sc.cols[n].G.position.z); });
    if(!D){ D=A.dauphins=[0,1,2].map(function(){ var G=new THREE.Group(), B=d.piv.map(function(p){ var b=new THREE.Bone(); b.position.set(p[0],p[1],p[2]); G.add(b); return b; }), m=new THREE.SkinnedMesh(n3Geo('dauphin'),A.matD||(A.matD=n3Matiere({}))); G.add(m); G.updateMatrixWorld(true); m.bind(new THREE.Skeleton(B)); m.frustumCulled=false; m.castShadow=true; G.os=B; G.x=d.piv.map(function(p){ return d.piv[0][0]-p[0]; }); G.visible=false; sc.monde.add(G); return G; }); }
    var S=D.map(function(q,i){ return {q:q,t0:1.1+i*.62,n:0}; }), jour=sc.aubeV; sc.aubeV=.10; function saut(s,i){ var sens=(s.n+i)%2?-1:1, z=i===1?dev+2.5:dev+3.6-i*.4, L=tb3Alea(4.2,5.4), x=(g.x*.5)+tb3Alea(-.22,.22)*l-sens*L*.5, h=tb3Alea(1.9,2.7)*(sc.feteLarge?1.4:1), p=[], k; for(k=0;k<=40;k++){ var u=k/40*1.5-.25; p.push(new THREE.Vector3(x+sens*L*u,4*h*u*(1-u)-.15,z+Math.sin(u*3)*.25)); } s.ch=n3Chemin(p); s.sens=sens; s.eau=0; s.k=1.02+.10*i; }
    var fus=.45, V={p:new THREE.Vector3(),f:new THREE.Vector3(),b:new THREE.Vector3(),u:new THREE.Vector3(),m:new THREE.Matrix4()}; o.fin=function(){ D.forEach(function(q){ q.visible=false; }); n3Lampe(sc,null,'',0); if(sc.aubeV===.10) sc.aubeV=jour; };
    o.pas=function(t,dt,a){
      fus-=dt; if(fus<=0&&t<30){ fus=t<1.2?.7:t<8?tb3Alea(.20,.48):tb3Alea(1.1,2.2); var x=(sc.base?sc.base.x:0)+tb3Alea(-1,1)*l*1.5; A.artifice.fusee(x,tb3Alea(-15,-9),tb3Alea(6.4,11.5),N3_FEUX[Math.floor(Math.random()*7)],tb3Alea(.85,1.45),['','','anneau','saule'][Math.floor(Math.random()*4)]); }
      S.forEach(function(s,i){ var q=s.q, u=t-s.t0, dur=1.18, k, V9=V; if(u<0||s.n>5){ q.visible=false; return; } if(!s.ch) saut(s,i); if(u>dur+.2){ s.n++; s.ch=null; s.t0=t+tb3Alea(.35,1.1)+(s.n>2?1.2:0); q.visible=false; return; } q.visible=true;
        var dd=u/dur*s.ch.n, ec=s.k; for(k=0;k<5;k++){ n3Sur(s.ch,dd-q.x[k]*ec,V9.p,V9.f); V9.b.set(-V9.f.z,0,V9.f.x); if(V9.b.lengthSq()<1e-5) V9.b.set(0,0,1); V9.b.normalize(); V9.u.crossVectors(V9.b,V9.f).normalize(); var on=Math.sin(sc.temps*13-k*.9)*(.03+.05*k); V9.p.addScaledVector(V9.u,on); V9.m.makeBasis(V9.f,V9.u,V9.b); var b=q.os[k]; b.quaternion.setFromRotationMatrix(V9.m); b.position.copy(V9.p); b.scale.setScalar(ec); }
        var te=q.os[0].position; if(!s.eau&&te.y>.05){ s.eau=1; n3GerbeEau(sc,te.x,te.z,.5); tb3Son('plouf'); n3FinSon('dauphin'); } if(s.eau===1&&u>.4&&te.y<.05){ s.eau=2; n3GerbeEau(sc,te.x,te.z,.62); tb3Son('plouf'); } if(s.eau===1&&Math.random()<dt*30) n3Goutte(sc,q.os[4].position.x,q.os[4].position.y,te.z,tb3Alea(-.6,.6),tb3Alea(-.2,1),tb3Alea(-.3,.5),tb3Alea(.014,.032),new THREE.Color(.86,.94,1.)); });
      if(n3Quand(a,t,.3)) try{ jouerSon('victoire'); }catch(e){} if(n3Quand(a,t,3.6)) try{ jouerSon('cocorico'); }catch(e){}
    }; },
  /* la coupe descend dans la lumière, il l'attrape et la soulève */
  coupe:function(sc,o){
    var A=sc.atelier, c=o.c, K=A.coupe, V=new THREE.Vector3(); if(!K){ K=A.coupe=new THREE.Group(); var m=new THREE.Mesh(n3Geo('coupe'),n3Matiere({})); m.castShadow=true; m.frustumCulled=false; K.add(m); K.lu=n3Faisceau(sc,'#FFE2A0',.5,2.1,11); K.lu.rotation.x=0; sc.monde.add(K); sc.monde.add(K.lu); }
    K.visible=true; K.lu.visible=true; o.fin=function(){ K.visible=false; K.lu.visible=false; n3Lampe(sc,null,'',0); sc.coqE.coupe=0; }; n3FinSon('foule');
    o.pas=function(t,dt,a){
      var T=sc.temps, q=sc.coq, k=q.scale.x||1, des=n3Entre(t,.35,1.85), pris=t>1.85, bras=n3Entre(t,1.55,1.85), lev=pris?(.5-.5*Math.cos(Math.min(t-1.85,20)*3.3)):0, ha=1.02*k; V.set(q.position.x,q.position.y+ha+.06+lev*.46,q.position.z+.04); K.position.set(V.x,V.y+(1-des)*7.5,V.z); K.scale.setScalar(1.02); K.rotation.set(0,pris?Math.sin(T*1.6)*.35:T*2.2,pris?Math.sin(T*3.3)*.06:0);
      K.lu.position.set(V.x,V.y+4.6,V.z-.3); K.lu.rotation.z=Math.PI; K.lu.material.uniforms.k.value=(.55+.12*Math.sin(T*3))*n3Entre(t,.1,.8); K.lu.material.uniforms.t.value=T; if(bras>0){ q.ailes[0].rotation.x=q.ailes[0].rotation.x*(1-bras)-2.35*bras-lev*.25*bras; q.ailes[1].rotation.x=q.ailes[1].rotation.x*(1-bras)+2.35*bras+lev*.25*bras; q.position.y+=lev*.16; }
      if(n3Quand(a,t,1.85)){ tb3Son('claque'); try{ jouerSon('victoire'); }catch(e){} n3Etincelles(sc,V.set(K.position.x,K.position.y+.8,K.position.z),44,6.5,[4.4,3.2,1.2],1.1); } if(n3Quand(a,t,3.7)) try{ jouerSon('cocorico'); }catch(e){} if(n3Quand(a,t,2.4)||n3Quand(a,t,5)) n3FinSon('foule');
      n3Lampe(sc,V.set(K.position.x,K.position.y+.6,K.position.z+1.6),'#FFCF6A',5*n3Entre(t,.4,1.6)); if(pris&&(o.et=(o.et||0)-dt)<=0){ o.et=.09; n3Etincelles(sc,V.set(K.position.x+tb3Alea(-.6,.6),K.position.y+tb3Alea(.4,1.3),K.position.z+.3),2,1.3,[4,3,1.2],.7); }
      /* deux canons à paillettes, de chaque côté */
      if(t>1.85&&t<9&&(o.ca=(o.ca||0)-dt)<=0){ o.ca=tb3Alea(1.2,1.9); [-1,1].forEach(function(s){ var x=c.G.position.x+s*(sc.demi||9)*.62, y=.2, z=c.G.position.z+1.2; for(var i=0;i<16+sc.qual*9;i++) n3Goutte(sc,x,y,z,-s*tb3Alea(.6,3.4),tb3Alea(6.5,10.5),tb3Alea(-1.2,1.2),tb3Alea(.030,.060),new THREE.Color(N3_FEUX[i%7]).multiplyScalar(1.1),7.5,2.6); tb3Son('tir'); }); }
    }; },
  /* le virage : les fumigènes montent, le tifo se déroule à son nom */
  tifo:function(sc,o){
    var A=sc.atelier, B=A.tifo, j=o.c.j, C=sc.base, Z=-30, D=(C?C.d:20)-Z, la=D*Math.tan(sc.cam.fov*Math.PI/360)*(sc.w/sc.h), W=Math.min(27,la*1.72), H=W*.40;
    if(!B){ var cv=document.createElement('canvas'); cv.width=1600; cv.height=640; var tx=new THREE.CanvasTexture(cv); tx.colorSpace=THREE.SRGBColorSpace; tx.anisotropy=4; tx.garde=true; B=A.tifo=new THREE.Mesh(new THREE.PlaneGeometry(1,1,60,26),new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{m:{value:tx},t:{value:0},d:{value:0},j:{value:1}},vertexShader:'uniform float t,d;varying vec2 u;varying float o,l;void main(){u=uv;float v=1.-uv.y,k=min(v,d);vec3 p=vec3(position.x,.5-k,0.);float w=sin(p.x*13.+t*2.1+k*4.)*.5+sin(p.x*5.5-t*1.5)*.5;p.z=w*.030*smoothstep(0.,.35,k)+step(d,v)*.012;l=cos(p.x*13.+t*2.1+k*4.);o=v;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
        fragmentShader:'uniform sampler2D m;uniform float d,j;varying vec2 u;varying float o,l;void main(){if(o>d+.012)discard;vec3 c=texture2D(m,u).rgb;gl_FragColor=vec4(c*(.80+.24*l)*j,1.);}'})); B.toile=cv; B.tex=tx; B.frustumCulled=false; sc.monde.add(B); }
    /* la toile : des bandes ciel et blanches, le coq au milieu d'une étoile, le nom en grand */
    var x=B.toile.getContext('2d'), w=1600, h=640, i, a, co=j.c; x.fillStyle='#EEF4FB'; x.fillRect(0,0,w,h); for(i=0;i<8;i++){ x.fillStyle='#2E9BE0'; x.fillRect(i*200,0,100,h); } x.fillStyle='rgba(10,20,60,.20)'; x.fillRect(0,0,w,h); x.fillStyle=co; x.beginPath(); for(i=0;i<24;i++){ a=i/24*6.283; var r=i%2?300:248; x.lineTo(330+Math.cos(a)*r*.82,h/2+Math.sin(a)*r*.82); } x.fill(); x.fillStyle='#0C1540'; x.beginPath(); x.arc(330,h/2,186,0,7); x.fill(); x.textAlign='center'; x.textBaseline='middle'; x.font='250px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.fillStyle='#000'; x.fillText('\u{1F413}',330,h/2+16);
    x.lineJoin='round'; [[String(j.n).toUpperCase(),222,340,'#FFD23A'],['CHAMPION',470,150,'#FFFFFF']].forEach(function(l){ x.save(); x.shadowColor='#0C1540'; x.shadowBlur=2; x.fillStyle='#0C1540'; for(var q=0;q<12;q++) tb3Texte(x,l[0],1090+Math.cos(q/12*6.283)*13,l[1]+Math.sin(q/12*6.283)*13,l[2],'800 condensed',930); x.fillStyle=l[3]; tb3Texte(x,l[0],1090,l[1],l[2],'800 condensed',930); x.restore(); }); x.fillStyle='#FFD23A'; for(i=0;i<5;i++){ x.font='78px sans-serif'; x.fillText('\u2605',890+i*100,588); } B.tex.needsUpdate=true;
    B.visible=true; B.scale.set(W,H,W); B.position.set(C?C.x:0,H*.5+(sc.rangs>1?6.5:4.1),Z); var debout=sc.w/sc.h<1.15||sc.rangs>1, P=new THREE.Vector3(), Q=new THREE.Vector3(), R=new THREE.Vector3(); B.material.uniforms.d.value=0; o.fin=function(){ B.visible=false; }; n3FinSon('foule');
    o.pas=function(t,dt,a){
      var T=sc.temps, u=n3Entre(t,.75,2.5); if(debout&&t<3.4){ /* sous le haut de l'écran libre, au-dessus de sa tête */
        var L=sc.libre, cam=sc.cam, o3=cam.position, vers=function(X,Y,v){ v.set(X/sc.w*2-1,1-Y/sc.h*2,.5).unproject(cam).sub(o3); return v.multiplyScalar((Z-o3.z)/v.z).add(o3); }; vers(L.x+10,L.y,P); vers(L.x+L.w-10,L.y,Q); W=Math.min(34,Q.x-P.x); H=W*.40; vers(L.x+L.w/2,L.y+Math.min(L.h*.17,(L.w-20)*.20+8),R); var e3=t<.8?1:Math.min(1,dt*3); B.position.x+=(R.x-B.position.x)*e3; B.position.y+=(R.y-B.position.y)*e3; B.scale.x+=(W-B.scale.x)*e3; B.scale.y+=(H-B.scale.y)*e3; B.scale.z=B.scale.x; }
      B.material.uniforms.t.value=T; B.material.uniforms.d.value=u; B.material.uniforms.j.value=(.62+.5*sc.uCiel.a.value)*(1+.10*Math.sin(T*2));
      /* les fumigènes, dans les gradins */
      if(t<14&&(o.fu=(o.fu||0)-dt)<=0){ o.fu=[.16,.11,.075,.055][sc.qual]; var k=Math.floor(Math.random()*3), s=Math.random()<.5?-1:1, xx=(C?C.x:0)+s*(W*.5+tb3Alea(-.6,2.8)), cl=[[.20,.62,1.15],[1.05,1.08,1.15],[1.25,.42,.10]][k]; tb3Fume(sc,{x:xx,y:tb3Alea(.8,2.2),z:Z+tb3Alea(.4,2.4),vx:-s*tb3Alea(.1,.9),vy:tb3Alea(1.6,3.2),vz:.2,s0:1.0,s1:tb3Alea(5,8.5),vie:tb3Alea(2.4,3.8),a:.50,c0:cl,c1:[cl[0]*.6,cl[1]*.6,cl[2]*.7],add:0}); }
      if(t>.4&&(o.et=(o.et||0)-dt)<=0){ o.et=.05; var sx=Math.random()<.5?-1:1; n3Etincelles(sc,new THREE.Vector3((C?C.x:0)+sx*(W*.5+1.2),1.6,Z+1.6),2,3.4,[6,1.8,.7],.5); }
      if((o.fe=(o.fe||0)-dt)<=0&&t>2&&t<20){ o.fe=t<7?tb3Alea(.5,1.0):tb3Alea(1.6,3); A.artifice.fusee((C?C.x:0)+tb3Alea(-1,1)*la*1.1,Z-3,tb3Alea(13,18),N3_FEUX[Math.floor(Math.random()*7)],tb3Alea(1.3,2.0),['','anneau','saule'][Math.floor(Math.random()*3)]); }
      if((o.ta=(o.ta||0)-dt)<=0&&t<8){ o.ta=1.37; n3FinSon('tambour'); } if(n3Quand(a,t,2.4)) try{ jouerSon('victoire'); }catch(e){} if(n3Quand(a,t,4)) try{ jouerSon('cocorico'); }catch(e){} if(n3Quand(a,t,3)||n3Quand(a,t,6)) n3FinSon('foule');
    }; }
};
