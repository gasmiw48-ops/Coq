/* ============================================================
   LA NOUVELLE 3D DU COQ
   Les formes sont sculptées dans Blender (dossier sources/refonte3d) puis
   rangées dans 3d/menu.bin ; ici on les lit, on leur donne leurs matières
   (noyer verni, laiton, émail, calcaire, plumes) et on les éclaire avec le
   même ciel que les images. Si quoi que ce soit manque, l'app garde
   l'ancienne 3D : rien ne casse.
   ============================================================ */
var N3={etat:'rien',promesse:null,f:null,info:null,img:{},geo:{},tex:{},b:null}, N3_FI=/*N3FICHIERS*/{}/*FIN*/; /* noms datés par l'assembleur : un fichier qui change change de nom */
function n3Voulu(){ try{ return localStorage.getItem('coq:3dneuve')!=='0'; }catch(e){ return true; } }
function n3Regler(oui){ try{ localStorage.setItem('coq:3dneuve',oui?'1':'0'); }catch(e){} }
function n3Pret(){ return N3.etat==='ok'&&n3Voulu(); }
function n3Charger(){
  if(N3.promesse) return N3.promesse;
  return N3.promesse=new Promise(function(ok){
    function non(e){ N3.etat='non'; if(window.console&&e) console.info('nouvelle 3D absente',e&&e.message||e); ok(false); }
    try{ if(typeof DecompressionStream==='undefined'||!document.createElement('canvas').getContext('webgl2')) return non('navigateur trop ancien'); }catch(e){ return non(e); }
    var img=n3Image;
    N3.etat='charge';
    Promise.all([n3Paquet('menu.bin'),n3Paquet('globe.bin').catch(function(){}),img('grain.webp'),img('lut.png'),img('ciel-tel.webp'),img('ciel-pc.webp'),img('ciel-tel-rive.webp'),img('ciel-pc-rive.webp'),n3ChargerDecor(n3Decor())])
      .then(function(){ return new Promise(function(o,x){ (function f(){ try{ if(n3GrainTranche()) setTimeout(f,12); else o(); }catch(e){ x(e); } })(); }); })
      .then(function(){ N3.etat='ok'; ok(true); setTimeout(n3ChargerTable,1800); }).catch(non);
  });
}
function n3Image(n){ return new Promise(function(o,x){ var i=new Image(); i.onload=function(){ N3.img[n.split('.')[0]]=i; if(i.decode) i.decode().then(o,o); else o(); }; i.onerror=function(){ x(new Error(n)); }; i.src=N3_FI[n]||'3d/'+n; }); }
/* sur le site, un paquet est un fichier binaire ; dans l'app Claude ces fichiers sont refusés, il voyage écrit en lettres (sources/outils/pour-claude.py) */
function n3Paquet(n){ var u=N3_FI[n]||'3d/'+n; return fetch(u).then(function(r){ if(!r.ok) throw new Error(n+' '+r.status); return /\.txt$/.test(u)?r.text().then(function(t){ var b=atob(t.trim()), o=new Uint8Array(b.length); for(var i=0;i<b.length;i++) o[i]=b.charCodeAt(i); return new Blob([o]).stream(); }):r.body; }).then(function(f){ return new Response(f.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }).then(n3Lire); }
/* ---------- lire les formes ---------- */
function n3Lire(buf){
  var dv=new DataView(buf); if(dv.getUint32(0,true)!==0x31514F43) throw new Error('paquet illisible'); var n=dv.getUint32(4,true), h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,n))), b=new Uint8Array(buf,8+n);
  N3.f=N3.f||{}; h.m.forEach(function(d){ d.b=b; N3.f[d.n]=d; }); N3.info=Object.assign(N3.info||{},h.info); N3.av=N3.info.av; N3.cap=N3.info.cap;
}
function n3Plan(a,v,b){ /* écarts et zigzag, octets triés par rang */
  var k=a[1], t={b:1,h:2,i:4}[a[2]], n=v*k, o=a[0], s=new ({b:Uint8Array,h:Uint16Array,i:Uint32Array}[a[2]])(n), c,i,j,z,acc;
  for(c=0;c<k;c++) for(acc=0,i=0;i<v;i++){ j=o+c*v+i; z=b[j]; if(t>1) z|=b[j+n]<<8; if(t>2) z|=b[j+2*n]<<16|b[j+3*n]<<24; acc+=(z>>>1)^-(z&1); s[i*k+c]=acc; } return s;
}
function n3Attr(d,k,v){ return d.a[k]?n3Plan(d.a[k],v,d.b):null; }
function n3Pos(q,d){ var p=new Float32Array(q.length), i; for(i=0;i<q.length;i++) p[i]=d.m[i%3]+q[i]/65535*d.e[i%3]; return p; }
function n3Norm(q){ var v=q.length/3, o=new Int8Array(v*4), s=new Int8Array(q.buffer), i; for(i=0;i<v;i++){ o[i*4]=s[i*3]; o[i*4+1]=s[i*3+1]; o[i*4+2]=s[i*3+2]; } return o; }
function n3Geo(nom){
  var g=N3.geo[nom]; if(g) return g; var d=N3.f[nom]; if(!d) throw new Error('forme '+nom); if(d.v===0) return n3GeoLegere(nom,d); g=N3.geo[nom]=new THREE.BufferGeometry(); var B=THREE.BufferAttribute, v=d.v, q;
  g.setIndex(new B(n3Plan(d.a.f,d.i,d.b),1)); g.setAttribute('position',new B(n3Pos(n3Plan(d.a.p,v,d.b),d),3)); g.setAttribute('normal',new B(n3Norm(n3Plan(d.a.n,v,d.b)),4,true));
  if(q=n3Attr(d,'c',v)) g.setAttribute('aC',new B(q,4,true)); if(q=n3Attr(d,'m',v)) g.setAttribute('aM',new B(q,4,true)); if(q=n3Attr(d,'x',v)) g.setAttribute('aX',new B(q,4,true));
  if(q=n3Attr(d,'u',v)){ var u=new Float32Array(v*2), i; for(i=0;i<v*2;i++) u[i]=d.um[i%2]+q[i]/65535*d.ue[i%2]; g.setAttribute('aU',new B(u,2)); g.setAttribute('uv',g.attributes.aU); }
  if(q=n3Attr(d,'o',v)){ g.setAttribute('skinIndex',new B(q,4)); g.setAttribute('skinWeight',new B(n3Attr(d,'w',v),4,true)); }
  if(q=n3Attr(d,'p2',v)){ var a=g.attributes.position.array, p=n3Pos(q,d), m=n3Norm(n3Attr(d,'n2',v)), n0=g.attributes.normal.array, dn=new Float32Array(v*3); for(i=0;i<p.length;i++) p[i]-=a[i]; for(i=0;i<v*3;i++) dn[i]=(m[(i/3|0)*4+i%3]-n0[(i/3|0)*4+i%3])/127; g.morphAttributes.position=[new B(p,3)]; g.morphAttributes.normal=[new B(dn,3)]; g.morphTargetsRelative=true; }
  g.computeBoundingSphere(); return g;
}
/* la même forme avec moins de triangles (sources/refonte3d/alleger.mjs) : mêmes sommets, liste plus courte */
function n3GeoLegere(nom,d){ var b=n3Geo(nom.split('~')[0]), g=N3.geo[nom]=new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(n3Plan(d.a.f,d.i,d.b),1)); Object.keys(b.attributes).forEach(function(k){ g.setAttribute(k,b.attributes[k]); }); g.morphAttributes=b.morphAttributes; g.morphTargetsRelative=b.morphTargetsRelative; g.boundingSphere=b.boundingSphere; return g; }
/* la version qui suffit : l'écart avec la vraie forme reste sous un demi-pixel. px = pixels de l'écran pour une unité de la forme */
function n3Assez(nom,px){ var l=N3.info&&N3.info.leger&&N3.info.leger[nom], n=nom; if(l&&px>0) l.forEach(function(q){ if(q[1]*px<.55) n=nom+'~'+q[0]; }); return n3Geo(n); }
/* si ce fichier manque, le jeu garde les formes complètes */
function n3Leger(){ return N3.leger||(N3.leger=n3Paquet('leger.bin').then(function(){ return true; },function(){ return false; })); }
function n3Assortir(m,nom,px){ var g=n3Assez(nom,px); if(m.geometry!==g) m.geometry=g; }
/* plusieurs formes en une seule (mêmes attributs) */
function n3Fondre(l){
  var v=0,n=0; l.forEach(function(o){ v+=o.g.attributes.position.count; n+=o.g.index.count; }); var B=THREE.BufferAttribute, P=new Float32Array(v*3), N=new Int8Array(v*4), C=new Uint8Array(v*4), M=new Uint8Array(v*4), I=new (v<65536?Uint16Array:Uint32Array)(n), a=0, b=0, t=new THREE.Vector3(), mn=new THREE.Matrix3();
  l.forEach(function(o){ var g=o.g, p=g.attributes.position, q=g.attributes.normal, m=o.m, i, c=p.count; if(m) mn.getNormalMatrix(m); for(i=0;i<c;i++){ t.fromBufferAttribute(p,i); if(m) t.applyMatrix4(m); P[(a+i)*3]=t.x; P[(a+i)*3+1]=t.y; P[(a+i)*3+2]=t.z; t.set(q.getX(i),q.getY(i),q.getZ(i)); if(m) t.applyMatrix3(mn).normalize(); N[(a+i)*4]=t.x*127; N[(a+i)*4+1]=t.y*127; N[(a+i)*4+2]=t.z*127; }
    C.set(g.attributes.aC.array,a*4); M.set(g.attributes.aM.array,a*4); for(i=0;i<g.index.count;i++) I[b+i]=g.index.array[i]+a; a+=c; b+=g.index.count; });
  var r=new THREE.BufferGeometry(); r.setIndex(new B(I,1)); r.setAttribute('position',new B(P,3)); r.setAttribute('normal',new B(N,4,true)); r.setAttribute('aC',new B(C,4,true)); r.setAttribute('aM',new B(M,4,true)); r.computeBoundingSphere(); return r;
}
/* un mot en lettres d'ivoire cerclées d'or, hauteur de police 1, centré */
/* un mot sculpté, à la taille voulue sans dépasser une largeur (plaques des colonnes du mode table) */
function n3MotMesh(t,taille,large,mat){ var q=n3Mot(t), k=Math.min(taille,large/q.l), m=new THREE.Mesh(q.g,mat); m.scale.setScalar(k); return m; }
function n3Mot(s){
  s=String(s).toUpperCase(); var L=0, l=[]; s.split('').forEach(function(c){ if(c===' '){ L+=.2; return; } if(!N3.f['g_'+c]){ c=c.normalize?c.normalize('NFD').charAt(0):'-'; if(!N3.f['g_'+c]) c='-'; } l.push({c:c,x:L}); L+=N3.av[c]; });
  if(!l.length) return {g:new THREE.BufferGeometry(),l:.01}; return {g:n3Fondre(l.map(function(o){ return {g:n3Geo('g_'+o.c),m:new THREE.Matrix4().makeTranslation(o.x-L/2,-N3.cap/2,0)}; })),l:L};
}

/* ---------- les textures ---------- */
/* le grain : bois, métal, pierre, émail ; rouge = valeur, vert = relief, bleu et alpha = pente */
/* une tranche par matière (bois, métal, pierre, émail) : le téléphone ne se fige pas au lancement */
function n3GrainTranche(){
  var G=N3.grainD, im=N3.img.grain, S=im.naturalHeight/2, F=[2.2,1.1,3.2,.8], i, j; if(!G) G=N3.grainD={D:new Uint8Array(S*S*4*4),k:0,S:S,c:document.createElement('canvas')};
  if(G.k>=4) return false; var k=G.k++, D=G.D, c=G.c; c.width=S; c.height=S*2; var x=c.getContext('2d',{willReadFrequently:true}); x.drawImage(im,-k*S,0); var d=x.getImageData(0,0,S,S*2).data, o=k*S*S*4, f=F[k]; for(j=0;j<S;j++){ var jh=(S+(j+1)%S)*S, jb=(S+(j+S-1)%S)*S, jc=(S+j)*S; for(i=0;i<S;i++){ var q=o+(j*S+i)*4, h=d[(jc+i)*4], dx=(d[(jc+(i+1)%S)*4]-d[(jc+(i+S-1)%S)*4])*f, dy=(d[(jh+i)*4]-d[(jb+i)*4])*f; D[q]=d[(j*S+i)*4]; D[q+1]=h; D[q+2]=Math.max(0,Math.min(255,127.5-dx)); D[q+3]=Math.max(0,Math.min(255,127.5-dy)); } } if(G.k===4) G.c=null; return G.k<4;
}
function n3Grain(){
  if(N3.tex.grain) return N3.tex.grain; while(n3GrainTranche()){} var D=N3.grainD.D, S=N3.grainD.S;
  var t=N3.tex.grain=new THREE.DataArrayTexture(D,S,S,4); t.format=THREE.RGBAFormat; t.type=THREE.UnsignedByteType; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.minFilter=THREE.LinearMipmapLinearFilter; t.magFilter=THREE.LinearFilter; t.generateMipmaps=true; t.anisotropy=4; t.needsUpdate=true; return t;
}
/* la table des couleurs de Blender (AgX) */
function n3Lut(){
  if(N3.tex.lut) return N3.tex.lut; var im=N3.img.lut, N=im.naturalHeight, c=document.createElement('canvas'); c.width=N*N; c.height=N; var x=c.getContext('2d',{willReadFrequently:true}); x.drawImage(im,0,0); var d=x.getImageData(0,0,N*N,N).data, D=new Uint8Array(N*N*N*4), b,g,r,o=0,q;
  for(b=0;b<N;b++) for(g=0;g<N;g++) for(r=0;r<N;r++){ q=(g*N*N+b*N+r)*4; D[o++]=d[q]; D[o++]=d[q+1]; D[o++]=d[q+2]; D[o++]=255; }
  var t=N3.tex.lut=new THREE.Data3DTexture(D,N,N,N); t.format=THREE.RGBAFormat; t.type=THREE.UnsignedByteType; t.minFilter=t.magFilter=THREE.LinearFilter; t.wrapS=t.wrapT=t.wrapR=THREE.ClampToEdgeWrapping; t.unpackAlignment=1; t.needsUpdate=true; return t;
}
/* la houle : une somme de vagues qui se répète sans couture ; on garde les pentes et la hauteur */
function n3Vagues(){
  if(N3.tex.vagues) return N3.tex.vagues; var S=256, n=S*S, sx=new Float32Array(n), sy=new Float32Array(n), h=new Float32Array(n), al=function(i){ var x=Math.sin(i*127.1+3.7)*43758.5453; return x-Math.floor(x); }, w,i,j;
  for(w=0;w<64;w++){ var a=(al(w)-.5)*2.5+.35, f=2.2+Math.pow(w/64,1.5)*34, kx=Math.round(Math.cos(a)*f), ky=Math.round(Math.sin(a)*f); if(!kx&&!ky) kx=3; var k=Math.hypot(kx,ky), A=Math.pow(k,-1.72)*(.7+.6*al(w+90)), ph=al(w+200)*6.283, cx=[],sxT=[],cy=[],syT=[]; for(i=0;i<S;i++){ var u=i/S*6.28318*kx+ph, v=i/S*6.28318*ky; cx.push(Math.cos(u)); sxT.push(Math.sin(u)); cy.push(Math.cos(v)); syT.push(Math.sin(v)); }
    for(j=0;j<S;j++) for(i=0;i<S;i++){ var si=sxT[i]*cy[j]+cx[i]*syT[j], co=cx[i]*cy[j]-sxT[i]*syT[j], q=j*S+i; h[q]+=A*si; sx[q]+=A*kx*co; sy[q]+=A*ky*co; } }
  var m=0,mh=0; for(i=0;i<n;i++){ m+=sx[i]*sx[i]+sy[i]*sy[i]; mh+=h[i]*h[i]; } m=Math.sqrt(m/n/2); mh=Math.sqrt(mh/n); var D=new Uint8Array(n*4); for(i=0;i<n;i++){ D[i*4]=127.5+Math.max(-127,Math.min(127,sx[i]/m*36)); D[i*4+1]=127.5+Math.max(-127,Math.min(127,sy[i]/m*36)); D[i*4+2]=127.5+Math.max(-127,Math.min(127,h[i]/mh*42)); D[i*4+3]=255; }
  var t=N3.tex.vagues=new THREE.DataTexture(D,S,S,THREE.RGBAFormat); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.minFilter=THREE.LinearMipmapLinearFilter; t.magFilter=THREE.LinearFilter; t.generateMipmaps=true; t.anisotropy=8; t.needsUpdate=true; return t;
}
function n3Fond(k){ var c='fond'+k; if(N3.tex[c]) return N3.tex[c]; var t=N3.tex[c]=new THREE.Texture(N3.img[N3_DEC[k.split('-')[0]]?k:'ciel-'+k]); t.colorSpace=THREE.NoColorSpace; t.minFilter=THREE.LinearMipmapLinearFilter; t.magFilter=THREE.LinearFilter; t.generateMipmaps=true; t.anisotropy=4; t.needsUpdate=true; return t; }

/* ---------- le ciel : l'image de Marseille au soleil levant, et sa suite calculée tout autour ---------- */
var N3_RAD=Math.PI/180;
var N3_CIEL='uniform sampler2D tFond;uniform vec4 zFond;uniform float a,rS,st,dk;uniform vec3 dS;uniform vec4 cou;'
  +'vec3 n3Degr(vec3 d){if(dk>.5){float y=max(d.y,0.);if(dk>2.5){vec3 e=mix(vec3(.34,.15,.10),vec3(.13,.070,.085),smoothstep(0.,.07,y));e=mix(e,vec3(.030,.020,.085),smoothstep(.09,.17,y));return mix(e,vec3(.0045,.0065,.042),smoothstep(.17,.62,y));}if(dk>1.5){vec3 e=mix(vec3(.50,.31,.16),vec3(.78,.50,.28),smoothstep(0.,.09,y));e=mix(e,vec3(.40,.60,.74),smoothstep(.15,.25,y));return mix(e,vec3(.040,.20,.56),smoothstep(.24,.95,y));}vec3 e=mix(vec3(.10,.17,.30),vec3(.52,.62,.78),smoothstep(.06,.10,y));e=mix(e,vec3(.16,.10,.30),smoothstep(.12,.16,y));return mix(e,vec3(.016,.028,.13),smoothstep(.20,.55,y));}float z=max(d.y,0.),k=dot(d,dS),pres=smoothstep(.55,1.,k);vec3 c=mix(mix(vec3(.887,.168,.107),vec3(1.,.456,.112),pres),vec3(.686,.107,.270),smoothstep(0.,.14,z));c=mix(c,vec3(.102,.091,.479),smoothstep(.10,.30,z));c=mix(c,vec3(.0116,.0252,.238),smoothstep(.24,.7,z));k=max(k,0.);return c+vec3(1.,.323,.045)*(.8*pow(k,420.)+.34*pow(k,40.));}'
  +'vec3 n3Ciel(vec3 d,float fl){vec3 c=n3Degr(d);vec2 q=(vec2(atan(d.x,-d.z),asin(clamp(d.y,-1.,1.)))-zFond.xy)*zFond.zw;vec2 b=smoothstep(vec2(0.),vec2(.05,.02),q)*smoothstep(vec2(0.),vec2(.05,.10),1.-q);b.y=step(0.,q.y)*smoothstep(0.,.10,1.-q.y);float m=b.x*b.y;if(m>0.){vec3 t=textureLod(tFond,clamp(q,.001,.999),fl).rgb;t*=t;if(cou.x>0.){vec2 g=vec2(atan(d.x,-d.z),asin(clamp(d.y,-1.,1.)))*57.2958;float lu=dot(t,vec3(.4,.4,.3));t*=mix(1.,min(1.,.013/(lu+.0001)+.03),smoothstep(0.,7.,cou.x*80.-abs(g.x-cou.y))*smoothstep(1.7,2.0,length(g-cou.zw)));}c=mix(c,t*2.4,m);}'
  /* la nuit : le même ciel, bleu et profond, les fenêtres restent allumées */
  +'if(a>.995)return c;float k=dot(d,dS),pr=smoothstep(.985,.9965,k),l=mix(dot(c,vec3(.3,.5,.2)),.62,pr),f=smoothstep(1.35,2.1,c.r)*smoothstep(.55,.25,c.b/(c.r+.01))*(1.-pr);vec3 n=vec3(.030,.055,.170)*(.25+1.15*l);float di=smoothstep(cos(rS*1.02),cos(rS*.985),k);vec2 g=(d.xy-dS.xy)*46.;float cr=.5+.25*sin(g.x*1.7+sin(g.y*2.1)*1.3)+.25*sin(g.y*2.3+sin(g.x*1.9+1.)*1.6);n=mix(n,vec3(.9,.48,.17),f*step(d.y,.06));float lu=smoothstep(.60,.30,a);n+=vec3(.20,.25,.42)*(pow(max(k,0.),900.)*.55+pow(max(k,0.),90.)*.20)*lu;n=mix(n,vec3(.80,.84,.98)*(.62+.42*cr),di*lu);return mix(n,c,a);}';
function n3PoserCiel(sc){
  var u=sc.uCiel={iP:{value:new THREE.Matrix4()},cW:{value:new THREE.Matrix4()},t:{value:0},a:{value:1},dS:{value:new THREE.Vector3(0,.044,-1).normalize()},tFond:{value:n3Fond('tel')},zFond:{value:new THREE.Vector4()},sol:{value:new THREE.Color('#FFB45E')},rS:{value:.055},tRive:{value:null},st:{value:N3_DEC[sc.decorK].st},dk:{value:N3_DEC[sc.decorK].dk},sB:{value:new THREE.Vector3().fromArray(N3_DEC[sc.decorK].sol)},sF:{value:N3_DEC[sc.decorK].sf},cou:{value:new THREE.Vector4(0,0,0,0)},ro:{value:new THREE.Vector4(-13.0,3.95,4.32,1.9)},en:{value:new THREE.Vector4(-8.6,.1,4.9,7.6)}};
  var m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:u,depthWrite:false,vertexShader:'varying vec2 vN;void main(){vN=position.xy;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader:'precision highp float;uniform mat4 iP,cW;uniform vec4 ro,en;uniform float t;varying vec2 vN;'+N3_CIEL+TB3_BRUIT+'void main(){vec4 q=iP*vec4(vN,1.,1.);vec3 d=normalize((cW*vec4(q.xyz/q.w,0.)).xyz);d.y=abs(d.y);vec3 c=n3Ciel(d,0.);if(dk>.5&&dk<1.5){float az=atan(d.x,-d.z),el=asin(d.y),tr=smoothstep(-.01,.01,el)*smoothstep(.086,.076,el);c*=1.+.30*tr*a*pow(max(0.,sin(az*4.2-t*.75+el*3.)),10.);vec2 g2=vec2(az,el)*92.,i2=floor(g2);float s2=floor(t*5.+h21(i2+7.)*9.),r2=h21(i2+s2*.37);vec2 o2=fract(g2)-.5;c+=vec3(1.6,1.8,2.2)*step(.9965,r2)*tr*(.35+.65*a)*(smoothstep(.16,.0,length(o2))+.35*smoothstep(.45,.0,length(o2)));}'
      +'if(dk>2.5){float vi=1.-smoothstep(.0,.12,cou.x),az=atan(d.x,-d.z)*57.2958,el=asin(d.y)*57.2958;vec2 w=(vec2(az,el)-ro.xy)*5.9/ro.z;float rr=length(w),an=atan(w.y,w.x);c+=vi*vec3(.55,1.35,1.7)*smoothstep(.42,.0,abs(rr-5.9))*pow(max(0.,sin(an*10.+t*1.1)),14.)*.9;c+=vi*mix(vec3(1.7,.35,.95),vec3(1.7,1.2,.4),.5+.5*sin(t*.6))*smoothstep(5.7,5.3,rr)*smoothstep(.9,1.5,rr)*pow(max(0.,sin(rr*2.6-t*2.2)),18.)*pow(abs(cos(an*10.)),30.)*.8;float gr=step(.955,h21(vec2(floor(t*11.),3.)))*step(.5,sin(t*.7)+.2);if(az>en.x&&az<en.y&&el>-.35&&el<2.)c*=1.-.62*gr;vec2 g=vec2(az,el)*.92;vec2 id=floor(g);float r=h21(id);vec2 o=fract(g)-.5-(vec2(h21(id+3.),h21(id+9.))-.5)*.7;c+=step(.80,r)*smoothstep(.075,.0,length(o))*(.45+.55*sin(t*(1.+r*3.)+r*40.))*smoothstep(6.5,11.,el)*step(ro.w,length(vec2(az,el)-en.zw))*vec3(1.15,1.12,1.05);}'
      +'if(a<.625){vec2 g=vec2(atan(d.x,-d.z)*52.,asin(d.y)*52.);vec2 id=floor(g);float r=h21(id);vec2 o=fract(g)-.5-(vec2(h21(id+3.),h21(id+9.))-.5)*.7;c+=step(.9,r)*smoothstep(.07,.0,length(o))*(.45+.55*sin(t*(1.+r*3.)+r*40.))*smoothstep(.12,.3,d.y)*max(0.,1.-a*1.6)*vec3(1.2,1.12,1.);}gl_FragColor=vec4(c,1.);}'}));
  /* la mer puis le ciel passent en dernier : ils ne se calculent que là où on les voit */
  m.frustumCulled=false; m.renderOrder=60; sc.scene.add(m); sc.ciel=m; n3Cadre(sc,.5);
}
/* debout : la basilique est tout près de l'axe ; couché : elle a sa place à gauche */
function n3Cadre(sc,r,ou){ var k=r<.85?'tel':ou||'pc'; if(sc.terre) k=sc.decorK+'-'+(k==='tel'?k:'pc'); var z=sc.terre?N3_PANO[k.split('-')[1]]:N3.info['ciel_'+k]; if(sc.fondK===k) return; sc.fondK=k; sc.uCiel.tFond.value=n3Fond(k); sc.uCiel.tRive.value=n3Fond(k+'-rive'); if(sc.terre){ if(k==='nuit-tel'){ sc.uCiel.ro.value.set(-6.09,4.38,4.39,1.6); sc.uCiel.en.value.set(-4.1,1.7,-1.0,10.35); } else { sc.uCiel.ro.value.set(-13.0,3.95,4.32,1.9); sc.uCiel.en.value.set(-8.6,.1,4.9,7.6); } sc.uCiel.rS.value=.0001; sc.uCiel.dS.value.set(0,-1,0); } else { sc.uCiel.rS.value={tel:.0549,pc:.0624,table:.0599}[k]; sc.uCiel.dS.value.set(k==='table'?.10:0,{tel:.050,pc:.060,table:.070}[k],-1).normalize(); } sc.studioA=-9; sc.uCiel.zFond.value.set(z[0]*N3_RAD,z[2]*N3_RAD,1/((z[1]-z[0])*N3_RAD),1/((z[3]-z[2])*N3_RAD)); }

/* ---------- la mer ---------- */
function n3PoserMer(sc){
  if(sc.terre){ n3PoserSol(sc); return; }
  var imp=[],pil=[],i; for(i=0;i<8;i++){ imp.push(new THREE.Vector4(0,0,-99,0)); pil.push(new THREE.Vector4(0,0,0,0)); } sc.imp=imp; sc.impN=0; sc.pil=pil; var C=sc.uCiel;
  var u=sc.uMer={tR:{value:null},tV:{value:n3Vagues()},res:{value:new THREE.Vector2(1,1)},t:{value:0},a:C.a,rS:C.rS,tRive:C.tRive,dS:C.dS,tFond:C.tFond,zFond:C.zFond,imp:{value:imp},pil:{value:pil},hc:{value:1},on:{value:0},re:{value:1},vh:{value:0},quai:{value:new THREE.Vector4(0,0,0,0)},ecu:{value:0}};
  var m=new THREE.Mesh(new THREE.PlaneGeometry(5200,5200),new THREE.ShaderMaterial({uniforms:u,vertexShader:'varying vec3 vP;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:'precision highp float;uniform sampler2D tR,tV,tRive;uniform vec2 res;uniform float t,hc,on,re,vh,ecu;uniform vec4 imp[8],pil[8],quai;varying vec3 vP;\n#ifdef TROU\nuniform vec4 trou;\n#endif\n'+N3_CIEL
      +'void main(){vec2 p=vP.xz;\n#ifdef TROU\nif(length(p-trou.xy)<trou.z*.985)discard;\n#endif\nvec3 V=cameraPosition-vP;float di=length(V);V/=di;'
      /* quatre houles qui se croisent */
      +'vec3 v1=texture2D(tV,p/27.+vec2(t*.006,t*.010)).rgb-.5,v2=texture2D(tV,vec2(.8*p.x-.6*p.y,.6*p.x+.8*p.y)/14.3+vec2(-t*.013,t*.011)).rgb-.5,v3=texture2D(tV,vec2(.5*p.x+.87*p.y,-.87*p.x+.5*p.y)/5.1+vec2(t*.034,-t*.022)).rgb-.5,v4=texture2D(tV,vec2(.94*p.x-.34*p.y,.34*p.x+.94*p.y)/2.05+vec2(-t*.05,-t*.07)).rgb-.5;'
      +'float lo=1./(1.+di*di*.00030);vec2 s=(v1.xy*.44+vec2(.8*v2.x+.6*v2.y,-.6*v2.x+.8*v2.y)*.34)*(.45+.55*lo)+(vec2(.5*v3.x-.87*v3.y,.87*v3.x+.5*v3.y)*.17+vec2(.94*v4.x+.34*v4.y,-.34*v4.x+.94*v4.y)*.085)*lo;float h=v1.z*.62+v2.z*.38,ond=0.;'
      +'if(on>.5)for(int i=0;i<8;i++){vec2 e=p-imp[i].xy;float d=length(e),ag=t-imp[i].z;if(ag<0.||ag>5.)continue;float w=sin(d*7.-ag*11.)*exp(-d*.55)*exp(-ag*.95)*(1.-smoothstep(ag*2.4,ag*2.4+.5,d))*imp[i].w;s+=e/(d+.001)*w*.30;ond+=abs(w);}'
      +'vec3 N=normalize(vec3(-s.x,1.,-s.y));float nv=max(dot(N,V),0.);'
      /* le ciel vu dans la vague : deux regards pour adoucir */
      +'vec3 R=reflect(-V,N);R.y=abs(R.y)+.012;vec3 N2=normalize(vec3(-s.x*1.7+v3.x*.2,1.,-s.y*1.7+v3.y*.2)),R2=reflect(-V,N2);R2.y=abs(R2.y)+.012;float fl=2.+2.*(1.-lo);vec3 r=n3Ciel(normalize(R),fl)*.62+n3Ciel(normalize(R2),fl+1.)*.38;'
      +'float so=max(dot(normalize(R),dS),0.);r+=vec3(1.,.42,.13)*(pow(so,1400.)*5.+pow(so,220.)*.16)*a;'
      /* les colonnes et le coq, vus à l'envers */
      +'if(re>.5){vec2 uv=gl_FragCoord.xy/res;vec2 df=vec2(s.x*.055,s.y*.16+abs(s.x)*.02)*hc*clamp(16./di,.25,1.4);vec4 o=textureLod(tR,clamp(uv+df,.002,.998),0.)*.6+textureLod(tR,clamp(uv+df*1.55+vec2(.0,.004),.002,.998),0.)*.4;r=r*(1.-o.a)+o.rgb;}'
      +'float F=.045+.955*pow(1.-nv,5.);F=min(F*1.08,.92);vec3 pr=mix(vec3(.006,.020,.075),vec3(.012,.075,.130),smoothstep(-.25,.30,h));pr+=vec3(.02,.16,.17)*smoothstep(.10,.36,h)*.35;if(vh>.5){float ca=1.-abs(v3.z+v4.z*.7+v2.z*.45)*3.4;ca=pow(max(ca,0.),2.6);pr=mix(vec3(.004,.105,.165),vec3(.012,.30,.33),smoothstep(-.34,.36,h+v3.z*.35))+vec3(.05,.24,.22)*ca*.55;if(quai.z>0.){vec2 qb=abs(p-quai.xy-vec2(.75,.55))-quai.zw;pr*=mix(.34,1.,smoothstep(-.25,.85,length(max(qb,0.))+min(max(qb.x,qb.y),0.)));}}pr*=mix(vec3(.20,.26,.5),vec3(1.),a);vec3 c=mix(pr,r,F);'
      /* l'écume au pied des colonnes */
      +'float d=99.;for(int i=0;i<8;i++){if(pil[i].z<=0.)continue;d=min(d,length(p-pil[i].xy)-pil[i].z);}if(d<2.4){float br=(v4.z+v3.z*.7)*.62,e=d+br+.03*sin(t*1.3);float ec=smoothstep(.34,.04,e)*.9;ec=max(ec,smoothstep(.085,.0,abs(e+v2.z*.6-.92-.06*sin(t*.9)))*.42);c=mix(c,vec3(1.,.80,.70)*mix(.10,.85,a),ec*.72*smoothstep(-.4,.35,v4.z+v3.z+.2));}if(quai.z>0.){vec2 qa=abs(p-quai.xy)-quai.zw;float dq=length(max(qa,0.))+min(max(qa.x,qa.y),0.),bq=(v4.z+v3.z*.8)*.55,eq=dq+bq+.05*sin(t*1.1+p.y*.8);float fq=max(smoothstep(.42,.05,eq)*.9,smoothstep(.10,.0,abs(eq-.95-.08*sin(t*.8)))*.35);c=mix(c,vec3(1.,.93,.86)*mix(.12,.80,a),fq*.70*smoothstep(-.45,.3,v4.z+v3.z+.2));}'
      +'if(ecu>0.){float fo=abs(v3.z+v4.z*.8+v2.z*.6);fo=smoothstep(.30,.02,fo-ecu*.10)*(.55+.9*(v4.z+.5));c=mix(c,vec3(1.,.90,.86)*mix(.12,.85,a),clamp(fo*ecu*1.05,0.,.86)*smoothstep(60.,14.,di));}c+=mix(vec3(.10,.14,.30),vec3(1.,.6,.42),a)*ond*.10;if(di>70.)c=mix(c,n3Ciel(normalize(vec3(-V.x,.015,-V.z)),4.),smoothstep(70.,420.,di)*.55);vec2 qr=vec2((atan(-V.x,V.z)-zFond.x)*zFond.z,1.+asin(-V.y)/.0698);if(qr.y>0.&&qr.x>0.&&qr.x<1.){vec4 rv=texture2D(tRive,vec2(qr.x,min(qr.y,.995)));vec3 k2=rv.rgb*rv.rgb*2.4;float f2=smoothstep(1.35,2.1,k2.r)*smoothstep(.55,.25,k2.b/(k2.r+.01));float kk=max(dot(-V,dS),0.);k2=mix(mix(vec3(.030,.055,.170)*(.25+1.15*mix(dot(k2,vec3(.3,.5,.2)),.62,smoothstep(.985,.9965,kk))),vec3(1.9,.98,.34),f2)+vec3(.20,.25,.42)*(pow(kk,900.)*.55+pow(kk,90.)*.20)*smoothstep(.60,.30,a),k2,a);c=mix(c,k2,smoothstep(.35,.65,rv.a));}gl_FragColor=vec4(c,1.);}'}));
  m.rotation.x=-Math.PI/2; m.renderOrder=50; sc.scene.add(m); sc.mer=m;
}
/* ---------- ce qui se reflète dans le laiton : le ciel, la mer et les grandes lampes du plateau ---------- */
var N3_LAMPES=[[-.45,.63,.78,'#FFE6CC',9,.16],[.62,.42,.80,'#BFD0FF',3.,.17],[-.62,.60,-.40,'#FF8A34',12,.18],[.60,.68,-.38,'#FFA04A',13,.17],[0,-.10,1,'#FFC9A0',1.1,.34]];
function n3Studio(sc){
  var R=sc.toile, S=R.studio, C=sc.uCiel, B='', VB='', k;
  if(!S){
    S=R.studio={g:new THREE.PMREMGenerator(sc.r),s:new THREE.Scene(),u:{}}; Object.keys(C).forEach(function(k){ S.u[k]={value:C[k].value}; });
    N3_LAMPES.forEach(function(l){ var v=new THREE.Vector3(l[0],l[1],l[2]).normalize(), c=new THREE.Color(l[3]).multiplyScalar(l[4]), f=function(x){ return x.toFixed(3); }, w=l[4]*(l[2]<0?.82:1); var q='c+='+(l[2]<.9?'mix(':'')+'vec3('+[c.r,c.g,c.b].map(f).join()+')'+(l[2]<.9?',vec3('+[w*.86,w*.93,w].map(f).join()+'),st)':'*vec3(1.-st*.55,1.-st*.10,1.-st*.45)')+'*smoothstep('+Math.cos(l[5]*1.12).toFixed(5)+','+Math.cos(l[5]*.9).toFixed(5)+',dot(d,vec3('+[v.x,v.y,v.z].map(function(x){ return x.toFixed(4); }).join()+')));'; B+=q; if(l[2]<.9) VB+=q; }); N3.lampes=VB;
    S.s.add(new THREE.Mesh(new THREE.SphereGeometry(50,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:S.u,vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'precision highp float;varying vec3 vD;uniform vec3 sB;uniform float sF;'+N3_CIEL+'void main(){vec3 d=normalize(vD),c;if(d.y>0.)c=n3Ciel(d,3.);else{vec3 r=vec3(d.x,-d.y,d.z);float F=.05+.95*pow(1.-min(1.,-d.y),5.);c=mix(sB*mix(.35,1.,a),n3Ciel(r,4.),F*sF);}'+B+'gl_FragColor=vec4(c,1.);}'})));
  }
  for(k in S.u) S.u[k].value=C[k].value;
  var rt=S.g.fromScene(S.s,.012,.1,100); if(sc.studio) sc.studio.dispose(); sc.studio=rt; sc.scene.environment=rt.texture; sc.studioA=C.a.value;
}

/* ---------- même image, moins de calculs ----------
   Une lumière éteinte, une lumière de dos, un point déjà dans l'ombre, une matière sans vernis :
   three.js calcule quand même tout. Ici ces cas-là ne coûtent plus rien. */
function n3Alleger(f){
  var K=THREE.ShaderChunk, dos='max(dot(geometryNormal,directLight.direction),dot(geometryClearcoatNormal,directLight.direction))', ok=true;
  function ch(t,a,b){ var r=t.replace(a,b); if(r===t) ok=false; return r; }
  var phys=ch(K.lights_physical_pars_fragment,/void RE_Direct_Physical\([^{]*\{/,function(m){ return m+'\nif('+dos+'<=0.||directLight.color.r+directLight.color.g+directLight.color.b<=0.)return;'; });
  phys=ch(phys,'clearcoatSpecularDirect += ccIrradiance','if(material.clearcoat>0.)clearcoatSpecularDirect += ccIrradiance'); phys=ch(phys,'clearcoatSpecularIndirect += clearcoatRadiance','if(material.clearcoat>0.)clearcoatSpecularIndirect += clearcoatRadiance');
  /* lue sans gradient, l'ombre peut être sautée pour de vrai (sinon Windows calcule les deux côtés du « si ») */
  var om=ch(K.shadowmap_pars_fragment,'unpackRGBAToDepth( texture2D( depths, uv ) )','unpackRGBAToDepth( textureLod( depths, uv, 0. ) )');
  var cartes=ch(K.lights_fragment_maps,'clearcoatRadiance += getIBLRadiance','if(material.clearcoat>0.)clearcoatRadiance += getIBLRadiance');
  f=f.replace('#include <lights_fragment_begin>',K.lights_fragment_begin).replace(/directLight\.color \*= \( directLight\.visible && (.+?) \) \? (getShadow\( directionalShadowMap.+?\)) : 1\.0;/,'if('+dos+'>0.&&$1)directLight.color*=$2;');
  if(!ok||f.indexOf('directLight.color*=getShadow(')<0){ if(window.console) console.warn('allègement 3D : three.js a changé'); return f; }
  return f.replace('#include <lights_physical_pars_fragment>',phys).replace('#include <shadowmap_pars_fragment>',om).replace('#include <lights_fragment_maps>',cartes);
}
/* ============================================================
   LA MATIÈRE : une seule pour tout. Chaque sommet dit sa couleur, son ombre,
   sa rugosité, son métal, son vernis et son grain.
   ============================================================ */
function n3Matiere(o){
  o=o||{}; var m=new THREE.MeshPhysicalMaterial({color:'#fff',roughness:1,metalness:1,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:.88,side:o.plume?THREE.DoubleSide:THREE.FrontSide});
  var U=m.userData.u={uGl:o.lueur||{value:new THREE.Color(0,0,0)},uLa:o.lampe||{value:new THREE.Vector4(0,0,0,0)},uTe:{value:new THREE.Color('#fff')},uEc:{value:0},uFe:{value:.42},uMe:{value:o.mer?1:0},uSo:{value:1},uGr:{value:0}}; if(o.brume) U.uBr=o.brume; if(!o.plume) U.uG={value:n3Grain()}; else { U.uRo={value:0}; U.uOr={value:0}; U.uRa={value:new THREE.Color()}; U.uRb={value:new THREE.Color()}; U.uRc={value:new THREE.Color()}; U.uRd={value:new THREE.Color()}; }
  m.onBeforeCompile=function(s){
    Object.keys(U).forEach(function(k){ s.uniforms[k]=U[k]; });
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aC,aM;varying vec4 vC,vM;varying vec3 vO,vNo,vWo;'+(o.plume?'attribute vec4 aX;attribute vec2 aU;varying vec4 vX;varying vec2 vU;':'')).replace('#include <begin_vertex>','#include <begin_vertex>\nvC=aC;vM=aM;vO=position;vNo=normal;'+(o.plume?'vX=aX;vU=aU;':'')).replace('#include <project_vertex>','#include <project_vertex>\n{vec4 w4=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw4=instanceMatrix*w4;\n#endif\nvWo=(modelMatrix*w4).xyz;}');
    var f=s.fragmentShader;
    f=f.replace('#include <common>','#include <common>\nvarying vec4 vC,vM;varying vec3 vO,vNo,vWo;uniform vec4 uLa;uniform vec3 uTe,uGl;uniform float uEc,uMe,uSo,uFe,uGr;uniform mat3 normalMatrix;'+(o.plume?'varying vec4 vX;varying vec2 vU;uniform float uRo,uOr;uniform vec3 uRa,uRb,uRc,uRd;':'uniform highp sampler2DArray uG;')+'\nfloat n3Ru,n3Ao,n3Ve;vec3 n3Lin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));}');
    f=f.replace('#include <map_fragment>',o.plume?
      'vec3 ba=n3Lin(vC.rgb);n3Ao=vC.a;n3Ru=vM.r;n3Ve=vM.b;float n3Fa=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));'
      +'if(uRo>.5&&vX.z>.5){float lu=smoothstep(.0,.62,pow(dot(ba,vec3(.35,.5,.15)),.45));ba=vX.y>.5?mix(uRa,uRb,lu):mix(uRc,uRd,lu);}'
      +'if(vX.z>.5){float ph=(vU.x-abs(vU.y-.5)*.55)*150.,fw=fwidth(ph),l2=mix(.5+.5*sin(ph),.6,smoothstep(1.2,3.2,fw));vec3 rf=mix(mix(vec3(.005,.275,.188),vec3(.012,.159,.480),smoothstep(0.,.35,n3Fa)),mix(vec3(.144,.036,.434),vec3(.527,.069,.323),smoothstep(.7,1.,n3Fa)),smoothstep(.35,.7,n3Fa));vec3 sc2=1.-(1.-ba)*(1.-rf*mix(ba,vec3(.5,1.,.88),.5));ba=mix(ba,sc2,vX.x*.42);ba*=1.-.26*(1.-l2);n3Ru=clamp(n3Ru+.10*(1.-l2),.0,1.);}float n3Me=vM.g;if(uOr>.5){float lo=dot(ba,vec3(.35,.5,.15));ba=mix(vec3(.30,.115,.012),vec3(1.,.545,.082),smoothstep(-.05,.22,lo)*.55+.45*n3Ao);n3Ru=.20;n3Me=1.;n3Ve=0.;}diffuseColor.rgb=ba*uTe;'
      :
      'vec3 ba=n3Lin(vC.rgb);n3Ao=vC.a;n3Ru=vM.r;n3Ve=vM.b;int id=int(vM.a*8.+.5);vec4 gr=vec4(.5);vec3 n3T=vec3(1.,0.,0.),n3B=vec3(0.,1.,0.);'
      +'if(id>0){vec3 an=abs(vNo),dx=dFdx(vO)*.5,dy=dFdy(vO)*.5,q=vO*.5;vec2 uv,ux,uy;if(an.y>an.x&&an.y>an.z){uv=q.xz;ux=dx.xz;uy=dy.xz;n3B=vec3(0.,0.,1.);}else if(an.x>an.z){uv=q.zy;ux=dx.zy;uy=dy.zy;n3T=vec3(0.,0.,1.);}else{uv=q.xy;ux=dx.xy;uy=dy.xy;}gr=textureGrad(uG,vec3(uv,float(min(id,4)-1)),ux,uy);}'
      +'if(id==1){ba*=mix(vec3(.13,.09,.09),vec3(1.12,1.02,.90),gr.r);n3Ru+=(1.-gr.g)*.15;}else if(id==2){ba*=mix(.70,1.06,gr.r);n3Ru=n3Ru*.72+(.50-gr.r)*.13;}else if(id==4)ba*=mix(.42,1.16,gr.r);else if(id==5)ba*=mix(.72,1.12,gr.r);'
      +'else if(id==3){ba*=mix(vec3(.60,.46,.34),vec3(1.05,1.04,1.02),gr.r);if(uMe>.5){float zz=abs(vWo.y)+(gr.r-.5)*.8,mo=1.-smoothstep(.05,.66,zz),ms=(1.-smoothstep(.12,.54,zz))*smoothstep(.36,.62,gr.g);ba=mix(ba,vec3(.102,.061,.032),mo*.62);ba=mix(ba,vec3(.028,.068,.016),ms*.85);n3Ru=mix(n3Ru,.24,mo);n3Ve=mo*.6;}}diffuseColor.rgb=ba*diffuse*(id==4?uTe:vec3(1.));if(uGr>0.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.92,.96,1.06)*(.035+.62*dot(diffuseColor.rgb,vec3(.30,.55,.15))),uGr);')
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(n3Ru,.05,1.);').replace('#include <metalnessmap_fragment>',o.plume?'float metalnessFactor=n3Me;':'float metalnessFactor=vM.g;')
    .replace('#include <normal_fragment_maps>',o.plume?'':'if(id>0){vec3 nP=normalize(vNo)+(n3T*(gr.b-.5)+n3B*(gr.a-.5))*(id==3?1.1:id==1?.55:.30);normal=normalize(normalMatrix*nP);}')
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*'+(o.plume?'uEc':'(uEc+(id==5?uFe:0.))')+';')
    .replace('#include <lights_physical_fragment>',THREE.ShaderChunk.lights_physical_fragment.replace('material.clearcoat = clearcoat;','material.clearcoat=n3Ve;'))
    /* la petite lampe sous le couvercle du bocal */
    .replace('#include <lights_fragment_end>','if(uLa.w>0.){vec3 Lv=(viewMatrix*vec4(uLa.xyz,1.)).xyz+vViewPosition;float dl=length(Lv);IncidentLight n3L;n3L.direction=Lv/dl;n3L.color=vec3(1.,.72,.40)*uLa.w/(.25+dl*dl);n3L.visible=true;RE_Direct(n3L,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);vec3 nW=inverseTransformDirection(geometryNormal,viewMatrix),rW=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix);reflectedLight.indirectSpecular+=material.specularColor*(uGl*(smoothstep(-.22,-.42,rW.y)*2.1+smoothstep(.16,.02,abs(rW.y+.06))*.35)+vec3(1.,.72,.40)*uLa.w*.30*smoothstep(.62,.88,rW.y));reflectedLight.indirectDiffuse+=material.diffuseColor*uGl*(.5-.5*nW.y)*.55;}\n#include <lights_fragment_end>'
      +(o.plume?'\nreflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.62,.30)*pow(n3Fa,2.6)*vX.z*uSo*1.15*(1.-uOr);':''))
    .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=n3Ao;reflectedLight.directDiffuse*=mix(.45,1.,n3Ao);reflectedLight.directSpecular*=mix(.35,1.,n3Ao);\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect*=n3Ao;\n#endif\n#if defined(USE_ENVMAP)&&defined(STANDARD)\nreflectedLight.indirectSpecular*=computeSpecularOcclusion(saturate(dot(geometryNormal,geometryViewDir)),n3Ao,material.roughness);\n#endif');
    /* au loin, tout se noie un peu dans l'air du soir */
    if(o.brume) f=f.replace('#include <common>','#include <common>\nuniform vec4 uBr;').replace('#include <opaque_fragment>','outgoingLight=mix(outgoingLight,uBr.rgb,uBr.a);\n#include <opaque_fragment>');
    s.fragmentShader=n3Alleger(f); };
  m.customProgramCacheKey=function(){ return 'n3'+(o.plume?'p':'')+(o.mer?'m':'')+(o.brume?'b':''); }; return m;
}
/* un aplat de lumière qui déborde (néons, ampoules) */
function n3Lumiere(c,f){ var m=new THREE.MeshBasicMaterial(); m.color.set(c).multiplyScalar(f||1); m.userData.c=new THREE.Color(c); return m; }
/* le verre : transparent au milieu, il accroche le ciel et les lampes sur les bords */
function n3Verre(sc,y0,hv){
  var C=sc.uCiel; return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{yh:{value:new THREE.Vector2(y0===undefined?1.195:y0,hv||1.45)},o:{value:1},fis:{value:0},ch:{value:0},cc:{value:new THREE.Color('#FF5A2A')},tFond:C.tFond,zFond:C.zFond,a:C.a,rS:C.rS,dS:C.dS,st:C.st},
    vertexShader:'uniform vec2 yh;varying vec3 vN,vP,vQ;varying float vH,vE,vA;void main(){vA=atan(position.x,position.z)/6.28318+.5;vE=step(0.,dot(normal.xz,position.xz));vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vH=(position.y-yh.x)/yh.y;vN=normalize(mat3(modelMatrix)*normal);vQ=normalize(normalMatrix*normal);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:'precision highp float;varying vec3 vN,vP,vQ;varying float vH,vE,vA;uniform float o,fis,ch;uniform vec3 cc;'+N3_CIEL+TB3_BRUIT+TB3_FISS
      +'vec3 lam(vec3 d){vec3 c=vec3(0.);'+N3.lampes+'return c;}void main(){vec3 V=normalize(cameraPosition-vP),N=normalize(vN);bool av=gl_FrontFacing;if(dot(N,V)<0.)N=-N;float nv=max(dot(N,V),0.),F=.04+.96*pow(1.-nv,5.);vec3 R=reflect(-V,N),S=n3Ciel(normalize(vec3(R.x,abs(R.y)+.01,R.z)),2.5);S=mix(S*vec3(.25,.35,.6),S,step(0.,R.y))+lam(R)*(av?3.:1.);vec3 q=normalize(vQ);float hz=q.x/(abs(q.z)+.001),mv=smoothstep(.06,.16,vH)*smoothstep(.95,.86,vH);float ec=av&&vE>.5?(smoothstep(.055,.0,abs(hz+.86))*1.15+smoothstep(.022,.0,abs(hz+.62))*.5+smoothstep(.040,.0,abs(hz-1.02))*.8)*mv:0.;'
      +'float bo=pow(1.-nv,2.6),al=.012+bo*.40;vec3 t=mix(vec3(.72,.90,.86),vec3(.26,.40,.40),bo)*mix(.10,.36,a);t=mix(t,cc*1.4,ch*bo);vec3 k=S*F*1.25+t*al+vec3(1.,.90,.78)*ec*mix(.35,.95,a);al=min(1.,al+ec*.25);if(fis>0.){float e=1.-smoothstep(.015,.075,fiss(vec2(vA*15.,vH*5.)));float q2=1.-smoothstep(fis*1.05-.3,fis*1.05,length((vec2(vA,vH)-vec2(.47,.52))*vec2(2.1,1.)));k+=vec3(3.2,2.2,1.2)*e*q2;al=max(al,e*q2*.8);}gl_FragColor=vec4(k*o,al*o);}'});
}

/* ============================================================
   LE COQ : squelette (cou, tête, bec, queue, barbillons, paupières), ailes à deux poses
   Mêmes poignées que l'ancien : toutes ses animations marchent telles quelles.
   ============================================================ */
var N3_ROBES=[null,['#6E6048','#FFF9EC','#8C8C98','#FBFCFF'],['#0B0912','#6A5AA0','#040408','#2F6FC0'],['#7A3A06','#FFE48E','#5A2606','#FFB23C'],['#4A1140','#FF9CCB','#1C1252','#5FD0F0']];
function n3Coq(sc,or){
  var g=new THREE.Group(), ge=n3Geo('coq_corps'), d=N3.f.coq_corps, B={}, L=[], par={corps:'racine',cou:'corps',tete:'cou',bec:'tete',queue:'corps',barbg:'tete',barbd:'tete',paupg:'tete',paupd:'tete'}, P=d.piv, idx={}; d.noms.forEach(function(n,i){ idx[n]=i; });
  d.noms.forEach(function(n,i){ var b=B[n]=new THREE.Bone(), p=par[n], q=p?P[idx[p]]:[0,0,0]; b.position.set(P[i][0]-q[0],P[i][1]-q[1],P[i][2]-q[2]); L.push(b); if(p) B[p].add(b); });
  var M=g.matiere=n3Matiere({plume:true,lampe:{value:new THREE.Vector4()}}); M.userData.u.uOr.value=or?1:0; var me=new THREE.SkinnedMesh(ge,M); g.add(B.racine); g.add(me); g.updateMatrixWorld(true); me.bind(new THREE.Skeleton(L)); me.frustumCulled=false; me.castShadow=true; g.peau=me;
  g.corps=B.corps; g.cou=B.cou; g.tete=B.tete; g.bec=B.bec; g.queue=B.queue; g.barb=[B.barbd,B.barbg]; g.paup=[B.paupd,B.paupg];
  g.ailes=['coq_aile_d','coq_aile_g'].map(function(n){ var p=N3.f[n].piv, a=new THREE.Group(), i=new THREE.Group(), m=new THREE.Mesh(n3Geo(n),M); a.position.set(p[0],p[1],p[2]); m.position.set(-p[0],-p[1],-p[2]); m.morphTargetInfluences=[0]; m.frustumCulled=false; m.castShadow=true; i.add(m); a.add(i); B.corps.add(a); a.dedans=i; a.m=m; return a; });
  g.neuf=true; return g;
}
function n3Robe(q,k){ var R=N3_ROBES[k%N3_ROBES.length], u=q.matiere.userData.u; u.uRo.value=R?1:0; if(R) ['uRa','uRb','uRc','uRd'].forEach(function(n,i){ u[n].value.set(R[i]); }); }
/* après les animations : l'aile se déplie quand il vole, l'œil cligne */
function n3FinCoq(sc,q,T){
  q.ailes.forEach(function(a,i){ var s=i?1:-1, r=a.rotation.x*s, o=Math.max(0,Math.min(1,r/.75)); a.m.morphTargetInfluences[0]=o*o*(3-2*o); a.dedans.rotation.x=-s*1.2*o; a.dedans.rotation.y=s*.12*o; });
  var c=(T+1.3)%4.7, k=c<.16?Math.sin(c/.16*Math.PI):0; if(sc.coqE&&sc.coqE.chant>0) k=Math.max(k,.55); q.paup.forEach(function(p,i){ p.rotation.set(0,0,-k*1.05); });
}

/* ============================================================
   UNE SEULE TOILE pour tous les écrans : le menu, la roue, les machines, la
   table se la passent. Les programmes de la carte graphique ne se préparent
   qu'une fois : on change d'écran sans attendre.
   ============================================================ */
function n3Toile(){
  var R=N3.R; if(R&&!R.perdu) return R; if(R){ if(R.canvas.parentNode) R.canvas.parentNode.removeChild(R.canvas); Object.keys(N3.tex).forEach(function(k){ N3.tex[k].dispose(); }); }
  var c=document.createElement('canvas'), r=new THREE.WebGLRenderer({canvas:c,antialias:false,alpha:false,powerPreference:'high-performance'}); r.debug.checkShaderErrors=!!window.__n3Verif; R=N3.R={canvas:c,r:r,hote:null,post:null,taille:''}; c.addEventListener('webglcontextlost',function(e){ e.preventDefault(); n3Perdre(R); }); return R;
}
/* une scène prend la toile ; celle qui la perd garde une photo d'elle-même */
/* la carte graphique vient de lâcher (l'app est restée en fond, plus de mémoire) : ce n'est pas une panne
   du jeu, la scène est refaite au tour suivant. Quatre fois en une minute : on allège. */
function n3Lache(sc){ try{ if(sc.neuf&&sc.r.getContext().isContextLost()){ n3Perdre(sc.toile); if(sc.menu) sc.perdu=true; return true; } }catch(e){} return false; }
function n3Perdre(R){ if(R.perdu) return; R.perdu=true; var t=Date.now(), l=N3.pertes=(N3.pertes||[]).filter(function(x){ return t-x<60000; }); l.push(t); if(l.length>3) N3.etat='lourd'; }
function n3Prendre(sc,cls){
  var R=sc.toile; if(R.hote&&R.hote!==sc&&!R.hote.fini) n3Photo(R.hote); if(R.canvas.parentNode!==sc.boite) sc.boite.appendChild(R.canvas); if(cls) R.canvas.className=cls; if(sc.photo&&sc.photo.parentNode) sc.photo.parentNode.removeChild(sc.photo); R.hote=sc; sc.cadreSale=true; sc.w=0; sc.im=0;
}
function n3Photo(sc){
  if(!sc.boite||!sc.boite.isConnected||sc.menu||!sc.w) return; try{ var c=sc.photo||(sc.photo=document.createElement('canvas')), v=sc.toile.canvas; n3Rendre(sc); c.width=v.width; c.height=v.height; c.getContext('2d').drawImage(v,0,0); c.className=v.className+' n3-photo'; sc.boite.appendChild(c); }catch(e){}
}
/* le menu se ferme : la toile est libre, l'écran dessous la reprend */
function n3Rendormir(sc){ if(!sc.neuf||sc.toile.hote!==sc) return; sc.toile.hote=null; try{ apresRender3D(); }catch(e){} }
/* on oublie une scène : ses propres formes partent, celles du paquet restent */
function n3Vider(sc){
  var garde={}; Object.keys(N3.geo).forEach(function(k){ garde[N3.geo[k].uuid]=1; }); if(sc.toile.hote===sc){ sc.toile.hote=null; if(sc.canvas.parentNode===sc.boite) sc.boite.removeChild(sc.canvas); } if(sc.photo&&sc.photo.parentNode) sc.photo.parentNode.removeChild(sc.photo);
  try{ sc.scene.traverse(function(o){ if(o.geometry&&!garde[o.geometry.uuid]) o.geometry.dispose(); if(o.isLight&&o.shadow&&o.shadow.map){ o.shadow.map.dispose(); o.shadow.map=null; } if(o.isInstancedMesh) o.dispose(); if(o.isSkinnedMesh&&o.skeleton) o.skeleton.dispose(); var m=o.material; if(m&&m.map&&m.map.isCanvasTexture&&!m.map.garde) m.map.dispose(); }); if(sc.studio) sc.studio.dispose(); }catch(e){}
}

/* ============================================================
   L'IMAGE : reflet, scène, halo, puis la table des couleurs
   ============================================================ */
function n3Post(sc){
  if(sc.toile.post) return sc.toile.post; var P=sc.toile.post=tb3Post(sc); P.fin=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{i:{value:null},h:{value:null},l:{value:n3Lut()},f:{value:0},e:{value:0},x:{value:1.17},t:{value:0},ep:{value:new THREE.Vector3(.5,.5,1)},er:{value:new THREE.Vector2(0,0)},no:{value:0},ra:{value:1},ea:{value:new THREE.Vector4(0,0,0,1)},og:{value:new THREE.Vector2(0,0)},p0:{value:new THREE.Vector4()},p1:{value:new THREE.Vector4()},k0:{value:new THREE.Vector4()},k1:{value:new THREE.Vector4()},o0:{value:new THREE.Vector3()},o1:{value:new THREE.Vector3()},fb:{value:.05}},vertexShader:TB3_PLEIN,
    fragmentShader:'precision highp float;uniform sampler2D i,h;uniform highp sampler3D l;uniform float f,e,x,t;uniform vec3 ep;uniform vec2 er;uniform float no,ra;uniform vec4 p0,p1,k0,k1,ea;uniform vec3 o0,o1;uniform float fb;uniform vec2 og;varying vec2 vU;'+TB3_BRUIT.replace('float no(','float nE(')+'float fE(vec2 p){float s=0.,a=.53;for(int k=0;k<4;k++){s+=a*nE(p);p=mat2(.80,.60,-.60,.80)*p*2.07+vec2(17.3,9.1);a*=.5;}return s;}'
      /* un projecteur : une tache de lumière et son faisceau, qui tombe du haut de l'image */
      +'vec2 spot(vec4 p,float g,vec2 og2){vec2 r=vec2(ra,1.),d=(vU-p.xy)*r/p.zw;float l=exp(-pow(dot(d,d)*.62,2.6));vec2 a=og2*r,b=p.xy*r-a;float L=length(b);b/=L;vec2 q=vU*r-a;float t=dot(q,b)/L,w=abs(q.x*b.y-q.y*b.x),R=mix(.03,min(p.z,p.w*1.6)*.95,clamp(t,0.,1.));return vec2(l,smoothstep(R,R*.35,w)*smoothstep(0.,.35,t)*smoothstep(1.05,.70,t))*g;}'
      +'void main(){vec2 u=vU;vec2 dv=(vU-ep.xy)*vec2(ep.z,1.);float ds=length(dv);if(er.y>0.){float w=exp(-pow((ds-er.x)*11.,2.))*er.y;u-=dv/(ds+.001)*vec2(1./ep.z,1.)*w*.045;}float eau=0.,bE=0.;vec2 rE=vU*vec2(ra,1.);if(ea.x+ea.z>0.){for(int k=0;k<2;k++){float ec=k==0?7.:15.;vec2 g=rE*ec+vec2(float(k)*3.7,t*(k==0?.50:.14)),id=floor(g),o=fract(g)-.5-(vec2(h21(id+3.),h21(id+9.))-.5)*.46;float R=.09+.22*h21(id+5.),go=smoothstep(R,R*.45,length(o*vec2(1.,.80)))*step(1.-ea.z*.62,h21(id+float(k)*19.));u-=o*go*(k==0?.10:.05);}bE=ea.y+.030*sin(rE.x*5.+t*5.)+.018*sin(rE.x*13.-t*8.);eau=smoothstep(bE+.012,bE-.012,vU.y)*ea.x;u+=eau*(vec2(nE(rE*6.+t*3.),nE(rE*6.+9.-t*3.))-.5)*.10;}vec3 c=max(texture2D(i,u).rgb,0.);if(f>0.)c+=texture2D(h,u).rgb*f;if(eau>0.){vec2 pE=rE*vec2(2.5,1.7)+vec2(t*.4,t*2.4),wE=vec2(fE(pE*1.2+vec2(0.,t*.8)),fE(pE*1.2+vec2(5.2,1.3-t*.6)));float f1=fE(pE+wE*2.6),f2=fE(pE*2.7+wE*4.2+vec2(-t*.7,t*1.5)),f3=1.-abs(2.*fE(rE*9.+wE*5.+vec2(t*.8,t*3.))-1.),fo=smoothstep(.47,.63,f1*.52+f2*.28+f3*.20);vec3 w=mix(vec3(.010,.17,.21)*(.5+f1)+c*.30,mix(vec3(.55,.56,.70),vec3(1.12,.97,.90),f2*.65+f3*.35),fo*.88)*mix(.18,1.,ea.w);c=mix(c,w,eau*.97)+smoothstep(.022,.0,abs(vU.y-bE))*.42*ea.x*ea.w;}if(og.x+og.y>0.){c*=mix(vec3(1.),vec3(.17,.22,.40),og.x);c+=(c*1.3+vec3(.09,.12,.22))*og.y;}vec2 q=vU-.5;c*=1.-dot(q,q)*.42;c+=e*vec3(1.,.5,.16)*(exp(-ds*ds*16.)*1.1+.045);if(no>0.){vec2 a=spot(p0,k0.w,o0.xy),b=spot(p1,k1.w,o1.xy);float m=min(1.,a.x+b.x);vec3 s=c*(vec3(.050,.066,.150)*(1.-m)+(k0.rgb*a.x+k1.rgb*b.x)*1.04);s+=(k0.rgb*a.y+k1.rgb*b.y)*fb+k0.rgb*o0.z*(exp(-length((vU-o0.xy)*vec2(ra,1.))*30.)*1.5+exp(-length((vU-o0.xy)*vec2(ra*.16,1.))*46.)*.55)+(k0.rgb*a.x+k1.rgb*b.x)*.012;c=mix(c,s,no);}c*=x;'
      +'vec3 k=clamp((log2(max(c,vec3(1e-6))/.18)+12.47)/16.5,0.,1.);c=texture(l,k*(32./33.)+.5/33.).rgb;float n=fract(sin(dot(gl_FragCoord.xy+fract(t)*61.,vec2(12.9898,78.233)))*43758.5453)-.5;gl_FragColor=vec4(c+n*.012,1.);}'}); return P;
}
/* préparer les programmes des objets qui viennent d'arriver, sans les grands mots affichés : leur matière n'en est pas une */
function n3Compile(sc){
  var l=(sc.bul||[]).map(function(B){ return B.g; }).concat(sc.bulles||[]).filter(function(g){ return g&&g.parent; }).map(function(g){ return [g,g.parent]; });
  l.forEach(function(q){ q[1].remove(q[0]); }); try{ sc.r.setRenderTarget(sc.post.im); sc.r.compile(sc.scene,sc.cam); sc.r.setRenderTarget(null); }finally{ l.forEach(function(q){ q[1].add(q[0]); }); }
}
function n3Rendre(sc){
  var r=sc.r, S=sc.scene, C=sc.cam, P=sc.post, M=sc.monde, u=sc.uCiel; if(!sc.w||!sc.base) return;
  if(sc.coq&&sc.coq.neuf&&sc.coq.visible) n3FinCoq(sc,sc.coq,sc.temps);
  /* les reflets suivent le jour, mais pas à chaque image : au plus quand ça se voit, puis une fois posé */
  var ec=Math.abs(u.a.value-sc.studioA); if(ec>.16||(ec>.02&&Math.abs(sc.aube-sc.aubeV)<.004&&!sc.main&&!sc.choix)) n3Studio(sc);
  u.iP.value.copy(C.projectionMatrixInverse); u.cW.value.copy(C.matrixWorld); r.setClearColor(0,0); sc.im=(sc.im||0)+1;
  if(sc.sansReflet){ if(sc.im<3){ r.setRenderTarget(P.ref); r.clear(); } }
  else if(sc.im<3||(sc.qual===3&&(sc.main||sc.choix))||sc.im%[4,3,2,2][sc.qual]===1){ /* le reflet dans la mer : une image sur deux ou trois suffit, jamais en même temps que les ombres */
    sc.mer.visible=sc.ciel.visible=false; M.scale.y=-1; var bv=(sc.bulles||[]); bv.forEach(function(b){ b.visible=false; }); sc.cartes.forEach(function(g){ g.userData.v=g.visible; g.visible=false; });
    tb3Couper(sc,C); r.setRenderTarget(P.ref); r.clear(); r.render(S,C); C.projectionMatrix.copy(sc.mProj);
    sc.mer.visible=sc.ciel.visible=true; M.scale.y=1; bv.forEach(function(b){ b.visible=true; }); sc.cartes.forEach(function(g){ g.visible=g.userData.v; });
  }
  sc.uMer.tR.value=P.ref.texture; sc.uMer.re.value=sc.sansReflet?0:1; sc.uMer.on.value=sc.imp.some(function(v){ var ag=sc.uMer.t.value-v.z; return ag>=0&&ag<=5; })?1:0;
  /* couper les ombres obligerait à tout recompiler : on les rafraîchit juste moins souvent, et trois fois moins sur la table de jeu quand aucune carte ne vole */
  var om=[10,5,3,2][sc.qual]; if(sc.salle) om=sc.vol?[6,3,2,1][sc.qual]:om*3; if(sc.im<3||sc.im%om===0||(sc.salle&&sc.volA!==sc.vol)) r.shadowMap.needsUpdate=true; sc.volA=sc.vol;
  tb3SansProfondeur(r,P.im); r.setRenderTarget(P.im); r.clear(); r.render(S,C);
  if(sc.qual>=1){ P.quad.material=P.flou; var f=P.flou.uniforms, w=P.a.width, h=P.a.height;
    f.t.value=P.im.texture; f.s.value=2.2; f.d.value.set(1/w,0); r.setRenderTarget(P.a); r.render(P.sc,P.cam); f.s.value=0; f.t.value=P.a.texture; f.d.value.set(0,1/h); r.setRenderTarget(P.b); r.render(P.sc,P.cam);
    f.t.value=P.b.texture; f.d.value.set(2.4/w,0); r.setRenderTarget(P.a); r.render(P.sc,P.cam); f.t.value=P.a.texture; f.d.value.set(0,2.4/h); r.setRenderTarget(P.b); r.render(P.sc,P.cam); }
  var uf=P.fin.uniforms, B=sc.boum; if(B&&B.t<1.1){ var v=sc.v3.copy(B.p).project(C); uf.ep.value.set((v.x+1)/2,(v.y+1)/2,sc.w/sc.h); uf.e.value=Math.pow(Math.max(0,1-B.t/.16),1.6)*.75; uf.er.value.set(B.t*1.25,Math.pow(Math.max(0,1-B.t/.8),1.5)*tb3Doux(B.t/.12)); } else { uf.e.value=0; uf.er.value.y=0; }
  var le=sc.lentille; uf.ea.value.set(le?le.o:0,le?le.y:0,le?le.m:0,u.a.value); if(le) uf.ra.value=sc.w/sc.h;
  uf.og.value.set(sc.orage?sc.orage.o:0,sc.orage?sc.orage.e:0); uf.no.value=sc.noir||0; if(sc.noir&&sc.sp){ uf.ra.value=sc.w/sc.h; [0,1].forEach(function(k){ var q=sc.sp[k]; uf['p'+k].value.set(q.x,q.y,q.r[0],q.r[1]); uf['k'+k].value.set(q.c[0],q.c[1],q.c[2],q.w); uf['o'+k].value.set(q.o?q.o.x:q.x*.6+.2+(k?.10:-.10),q.o?q.o.y:1.32,q.o?q.o.l:0); }); uf.fb.value=sc.lumF||.05; }
  P.quad.material=P.fin; uf.i.value=P.im.texture; uf.h.value=P.b.texture; uf.f.value=sc.qual>=1?.30:0; uf.t.value=sc.temps; r.setRenderTarget(null); r.render(P.sc,P.cam);
}
/* la base : même squelette que tb3Base, nouveau ciel, nouvelle mer, nouvelles lumières, nouveau coq */
function n3Base(sc){
  sc.neuf=true; sc.lieu=N3.pourMenu?'menu':N3.pourTable?'table':''; sc.decorK=N3.pourMenu?n3DecorMenu():N3.pourTable?n3DecorTable():'mer'; sc.stade=sc.decorK==='stade'; sc.terre=sc.decorK!=='mer'; sc.cam.near=.2; sc.cam.far=3000; n3PoserCiel(sc); n3Studio(sc); n3PoserMer(sc);
  sc.cle=new THREE.DirectionalLight('#FFE6CC',2.1); sc.cle.position.set(-5.6,8.6,9.4); sc.cle.castShadow=true; sc.cle.shadow.mapSize.set(1536,1536); sc.cle.shadow.bias=-.0006; sc.cle.shadow.normalBias=.02; sc.scene.add(sc.cle); sc.scene.add(sc.cle.target);
  sc.rives=[['#FF8A34',4.2,[-6.2,6.,-4.]],['#FFA04A',4.6,[6.,6.8,-3.8]],['#BFD0FF',.7,[6.2,4.2,8.]]].map(function(l){ var d=new THREE.DirectionalLight(l[0],l[1]); d.position.set(l[2][0],l[2][1],l[2][2]); d.userData.i=l[1]; sc.scene.add(d); return d; });
  sc.contre=new THREE.DirectionalLight('#FF9A30',0); sc.contre.position.set(0,1.2,-12); sc.scene.add(sc.contre); if(sc.terre) n3DecorLumieres(sc);
  tb3Particules(sc); tb3Projecteur(sc); sc.coq=n3Coq(sc); sc.coq.visible=false; sc.coqE={vol:0,de:null,t:1,id:null,chant:0,y:0}; sc.monde.add(sc.coq); sc.post=n3Post(sc); return sc;
}
/* le jour qui monte : la lumière suit */
function n3PasCiel(sc,dt,T){
  sc.aube+=(sc.aubeV-sc.aube)*Math.min(1,dt*(sc.lent?9:.7)); var a=Math.max(0,Math.min(1,Math.pow(sc.aube,1.1)*1.06)), u=sc.uCiel; u.t.value=sc.uMer.t.value=T; u.a.value=a;
  sc.cle.intensity=(.95+1.2*a)*(sc.cleK||1); sc.rives.forEach(function(d,i){ d.intensity=d.userData.i*(i<2?.22+.78*a:1.5-.5*a); }); sc.contre.intensity=1.2*a; sc.coq.matiere.userData.u.uSo.value=(.15+.85*a)*N3_DEC[sc.decorK].coq; if(sc.terre) n3PasDecor(sc,dt,T);
}
window.__N3__={etat:function(){ return N3.etat; }, n3:N3, paquet:function(n){ return n3Paquet(n); }, forme:function(n){ return new THREE.Mesh(n3Geo(n),n3Matiere({})); }, jeux:function(){ return N3.etat==='ok'; }, scene:function(){ return N3.R&&N3.R.hote; }, pas:function(s,f){ f=f||30; var sc=N3.R&&N3.R.hote, n=Math.round(s*f); for(var i=0;i<n&&sc&&sc.jeu;i++) n3PasScene(sc,1/f); }, rendre:function(){ var sc=N3.R&&N3.R.hote; if(sc){ if(sc.cadreSale) n3PasScene(sc,.001); n3Rendre(sc); } }, apres:function(){ apresRender3D(); }};

/* ============================================================
   LA CADENCE : l'image s'adapte à l'appareil, sans jamais devenir floue
   Quand ça peine, on enlève d'abord des effets (reflets, ombres), puis on passe
   à 30 images par seconde. La netteté, elle, ne descend pas : une image nette à
   30 vaut mieux qu'une image en gros pixels à 60.
   ============================================================ */
function n3Tactile(){ return matchMedia('(pointer:coarse)').matches; }
function n3Net(q){ return Math.min(window.devicePixelRatio||1,(n3Tactile()?[2,2,2,2.25]:[1,1.25,1.5,2])[q]); }
function n3Niveau(petit){ var q=NaN; try{ q=parseInt(localStorage.getItem('coq:3dq2'),10); }catch(e){} return q>=0&&q<=3?q:petit?2:3; }
function n3Retenir(q){ try{ localStorage.setItem('coq:3dq2',q); }catch(e){} }
/* le temps à laisser entre deux images */
function n3Pas(sc,calme){ return calme||sc.trente?30:12.5; }
function n3Cadence(sc,brut,libre){
  if(brut>300||window.__tb3Patient||sc.temps<1.5) return; var c=sc.cad; if(!c.l) c=sc.cad={l:[],b:0,f:0}; c.l.push(brut); if(c.l.length<45) return;
  /* la médiane : un à-coup isolé (chargement, page redessinée) ne compte pas */
  var m=c.l.sort(function(a,b){ return a-b; })[22]; c.l=[]; N3.mesure={q:sc.qual,ms:Math.round(m*10)/10,t:!!sc.trente}; try{ localStorage.setItem('coq:3dm',JSON.stringify(N3.mesure)); }catch(e){}
  if(sc.trente){ return m>70?'lourd':undefined; }
  if(m>23){
    c.b=0; var E=sc.essaiQ; /* baisser n'a rien changé : c'est l'iPhone qui se limite à 30 images (économie d'énergie), on remet les effets */
    if(E&&m>31&&m<36&&Math.abs(m-E.m)<2){ sc.bride=true; sc.essaiQ=null; sc.qual=E.q; sc.cadreSale=true; n3Retenir(sc.qual); return; }
    if(sc.bride&&m<38) return;
    if(++c.f<2) return; c.f=0; /* deux mesures de suite, sinon on ne touche à rien */
    if(sc.qual>0){ sc.essaiQ={m:m,q:sc.qual}; sc.qual--; sc.qmax=sc.qual; sc.cadreSale=true; n3Retenir(sc.qual); } else sc.trente=true;
  } else { c.f=0; if(m<18.4&&++c.b>=5&&libre&&sc.qual<(sc.qmax===undefined?3:sc.qmax)){ sc.qual++; c.b=0; sc.cadreSale=true; n3Retenir(sc.qual); } }
}
function n3MesureTexte(){ var m=N3.mesure; if(!m) try{ m=JSON.parse(localStorage.getItem('coq:3dm')||'null'); }catch(e){} if(!m) return ''; return 'Mesuré sur cet appareil : '+Math.min(60,Math.round(1000/m.ms))+' images par seconde, effets '+m.q+' sur 3'; }
/* ---------- les programmes de la carte graphique ----------
   tous compilés en parallèle ; on attend sans rien bloquer, puis on les branche un par un.
   La fonction rend « true » tant qu'il reste à faire. */
function n3Programmes(sc){
  var t0=0, l=null, vu={};
  return function(){
    var r=sc.r, P=sc.post, gl=r.getContext(), x, i, p;
    if(!t0){ t0=Date.now(); r.setRenderTarget(P.im); r.compile(sc.scene,sc.cam); [P.flou,P.fin].forEach(function(m){ P.quad.material=m; r.compile(P.sc,P.cam); }); r.setRenderTarget(null); return true; }
    if(!l){ x=gl.getExtension('KHR_parallel_shader_compile'); if(x&&Date.now()-t0<9000){ p=r.info.programs; for(i=0;i<p.length;i++){ if(vu[p[i].id]) continue; if(!gl.getProgramParameter(p[i].program,x.COMPLETION_STATUS_KHR)) return true; vu[p[i].id]=1; } } l=r.info.programs.slice(); }
    if(!(p=l.shift())) return false; try{ p.getUniforms(); p.getAttributes(); }catch(e){} return true;
  };
}
