/* ============================================================
   LE MODE TABLE EN 3D
   Une colonne par joueur, plantée dans la mer, face à l'aube.
   - la jauge monte avec les points, chauffe, se fissure et explose à l'élimination ;
   - le score en vrais chiffres en relief ;
   - le coq est perché sur le premier et s'envole quand le premier change ;
   - le jour se lève à mesure que quelqu'un approche de l'élimination ;
   - un pouvoir qui arrive se retourne comme une carte devant tout le monde.
   Tout part de l'attribut data-scene de #tb3d : le Direct (écran copié) le
   lit aussi, donc la scène se reconstruit toute seule sur l'autre appareil.
   ============================================================ */
var T3_TB=null;
var TB3_L=1.96, TB3_H=1.62, TB3_P=1.12, TB3_PAS=2.36, TB3_S=TB3_H+.115;   /* colonne : largeur, hauteur, profondeur, écart */
var TB3_R=.56, TB3_RL=.5, TB3_COIF=.17;                    /* jauge : rayon du verre, du liquide, hauteur du couvercle */
function tb3Voulu(){ try{ return localStorage.getItem('coq:table3d')!=='0'; }catch(e){ return true; } }
function tb3Regler(oui){ try{ localStorage.setItem('coq:table3d',oui?'1':'0'); }catch(e){} }
function tb3Possible(){ return T3.etat!=='non'&&!(T3_TB&&T3_TB.echec); }

/* les couleurs du ciel et de la mer, par thème */
var TB3_PAL={
  aube:{zN:'#070B1C',hN:'#1B2650',zA:'#3E4C8E',hA:'#F0865A',sol:'#FFB45C',mer:'#0A1330',pied:'#2A3670',lueur:'#F5B841'},
  cafe:{zN:'#120803',hN:'#3A1D12',zA:'#54282C',hA:'#D9823C',sol:'#FFC070',mer:'#1C0E08',pied:'#5A3420',lueur:'#E9A23B'},
  casino:{zN:'#020A06',hN:'#0D3022',zA:'#0E3A2B',hA:'#A97F34',sol:'#FFD98A',mer:'#04140D',pied:'#174A34',lueur:'#D4AF37'},
  neon:{zN:'#07021A',hN:'#2A0F5E',zA:'#2C1276',hA:'#C22C86',sol:'#FF7AD9',mer:'#0B0426',pied:'#33197A',lueur:'#3BF3FF'}};
function tb3pal(){ return TB3_PAL[themeApp()]||TB3_PAL.aube; }

/* le tirage en lumière attend que les pouvoirs de la manche soient tirés */
function n3LumiereDonnee(p){ try{ return p.fait||(p.regles&&p.regles.length&&!tirsPrets(p))?null:lumiereDe(p); }catch(e){ return null; } }
/* ---------- les données que la scène dessine ---------- */
function tb3Donnees(c,p,lim,t,actifs,ch,ordre){
  var der=(p.manches||[])[(p.manches||[]).length-1]||null;
  var pv=[];
  try{
    if(p.regles&&p.regles.length&&!p.fait){
      var R=reglesManche(p).slice(); pouvoirsManche(p).forEach(function(k){ if(R.indexOf(k)<0) R.push(k); });
      R.forEach(function(k){ var r=regleDe(k); if(r) pv.push({k:k,e:r.emo,n:r.nom,s:courtPour(r,p),c:r.c}); });
    }
  }catch(e){}
  var gain={}; if(p.fait) try{ xpPartie(p).forEach(function(x){ gain[x.id]=x.xp; }); }catch(e){}
  return {id:(modeTable?modeTable.source:'')+'|'+(p.id||p.debut||'')+'|'+c.titre+'|'+p.joueurs.length,
    lim:lim,lu:n3LumiereDonnee(p),man:(p.manches||[]).length+1,fait:!!p.fait,pv:pv,dec:n3Decor(),
    coq:der&&der.coq?{id:der.coq,ok:Number(der.scores[der.coq])<=0}:null,
    js:ordre.map(function(id){ var j=c.jf(id)||{nom:'?',couleur:'#999'};
      var hors=actifs.indexOf(id)<0&&!(p.fait&&p.premier===id);
      var bd=''; try{ bd=tableBadges(p,id).replace(/<[^>]*>/g,''); }catch(e){}
      return {id:id,n:j.nom,c:j.couleur,t:Number(t[id])||0,h:hors?1:0,g:(p.fait&&p.premier===id)?1:0,
        p:ch[id]!==undefined?pctTexte(ch[id]):'',b:bd,x:gain[id]||0,
        m:(p.manches||[]).map(function(m){ var v=m.scores[id]; return v===undefined?null:Number(v); }).slice(-14)}; })};
}

/* ============================================================
   LES CHIFFRES EN RELIEF : on trace le contour du vrai caractère
   de la police de l'app, puis on l'extrude avec un chanfrein.
   ============================================================ */
var TB3_GL={}, TB3_POLICE='"Bricolage Grotesque","Arial Black",Arial,sans-serif';
function tb3Contours(a,W,H){
  function v(x,y){ return (x<0||y<0||x>=W||y>=H)?0:a[y*W+x]; }
  var suite={}, pts={};
  /* une arête coupée : T = haut de la case, L = gauche ; bas et droite sont celles des voisines */
  function cle(x,y,c){ return c==='T'?'h'+x+','+y:c==='B'?'h'+x+','+(y+1):c==='L'?'v'+x+','+y:'v'+(x+1)+','+y; }
  function pt(x,y,c){
    var k=cle(x,y,c); if(pts[k]) return k;
    var x0=x,y0=y,x1=x,y1=y;
    if(c==='T'){ x1=x+1; } else if(c==='B'){ y0=y1=y+1; x1=x+1; } else if(c==='L'){ y1=y+1; } else { x0=x1=x+1; y1=y+1; }
    var A=v(x0,y0), B=v(x1,y1), f=(127.5-A)/((B-A)||1); f=Math.max(0.02,Math.min(0.98,f));
    pts[k]=[x0+(x1-x0)*f,y0+(y1-y0)*f]; return k;
  }
  var SEG={8:['TL'],4:['RT'],2:['BR'],1:['LB'],12:['RL'],3:['LR'],9:['TB'],6:['BT'],14:['BL'],13:['RB'],11:['TR'],7:['LT'],10:['TL','BR'],5:['RT','LB']};
  for(var y=-1;y<H;y++) for(var x=-1;x<W;x++){
    var n=(v(x,y)>127?8:0)|(v(x+1,y)>127?4:0)|(v(x+1,y+1)>127?2:0)|(v(x,y+1)>127?1:0);
    (SEG[n]||[]).forEach(function(s){ suite[pt(x,y,s[0])]=pt(x,y,s[1]); });
  }
  var boucles=[];
  Object.keys(suite).forEach(function(k0){
    if(!suite[k0]) return; var b=[], k=k0, garde=0;
    while(suite[k]&&garde++<20000){ b.push(pts[k]); var s=suite[k]; suite[k]=null; k=s; }
    if(b.length>8) boucles.push(b);
  });
  return boucles;
}
function tb3Simplifier(p,tol){
  function rdp(a,b,out){
    var A=p[a],B=p[b],dx=B[0]-A[0],dy=B[1]-A[1],L=Math.sqrt(dx*dx+dy*dy)||1,m=0,mi=-1;
    for(var i=a+1;i<b;i++){ var d=Math.abs((p[i][0]-A[0])*dy-(p[i][1]-A[1])*dx)/L; if(d>m){ m=d; mi=i; } }
    if(m>tol){ rdp(a,mi,out); rdp(mi,b,out); } else out.push(B);
  }
  var mil=Math.floor(p.length/2), o=[]; rdp(0,mil,o); 
  var q=p.slice(mil).concat([p[0]]), sv=p; p=q; var o2=[]; rdp(0,q.length-1,o2); p=sv;
  return o.concat(o2);
}
function tb3Aire(p){ var s=0; for(var i=0,j=p.length-1;i<p.length;j=i++) s+=(p[j][0]*p[i][1]-p[i][0]*p[j][1]); return s/2; }
function tb3Glyphe(ch){
  if(TB3_GL[ch]) return TB3_GL[ch];
  var S=190, pad=24, c=document.createElement('canvas'); c.width=S*1.3|0; c.height=S*1.35|0;
  var x=c.getContext('2d',{willReadFrequently:true});
  var f='800 condensed '+S+'px '+TB3_POLICE; x.font=f;
  var ref=x.measureText('0'), hc=ref.actualBoundingBoxAscent||S*.72, av=x.measureText(ch).width||S*.5, base=S*1.08;
  x.fillStyle='#fff'; x.textBaseline='alphabetic'; x.fillText(ch,pad,base);
  var im=x.getImageData(0,0,c.width,c.height).data, a=new Uint8Array(c.width*c.height);
  for(var i=0;i<a.length;i++) a[i]=im[i*4+3];
  var bs=tb3Contours(a,c.width,c.height).map(function(b){ return tb3Simplifier(b,.32); });
  var ech=1/hc, conv=function(p){ return new THREE.Vector2((p[0]-pad-av/2)*ech,(base-p[1])*ech-.5); };
  bs.sort(function(p,q){ return Math.abs(tb3Aire(q))-Math.abs(tb3Aire(p)); });
  var signe=bs.length?(tb3Aire(bs[0])>0?1:-1):1, formes=[];
  bs.forEach(function(b){ if(tb3Aire(b)*signe>0) formes.push(new THREE.Shape(b.map(conv))); });
  bs.forEach(function(b){ if(tb3Aire(b)*signe<0&&formes[0]) formes[0].holes.push(new THREE.Path(b.map(conv))); });
  var g=new THREE.ExtrudeGeometry(formes,{depth:.17,bevelEnabled:true,bevelThickness:.045,bevelSize:.022,bevelOffset:-.006,bevelSegments:3,curveSegments:4});
  return TB3_GL[ch]={g:g,av:av*ech};
}
/* change le nombre porté par une colonne */
function tb3Nombre(col,n){
  if(col.neuf) return n3Nombre(col,n);
  if(col.affiche===n) return; col.affiche=n;
  var s=(n<0?'\u2212':'')+Math.abs(n), G=col.chiffres;
  while(G.children.length) G.remove(G.children[0]);
  var gl=s.split('').map(tb3Glyphe), L=gl.reduce(function(a,g){ return a+g.av; },0), X=-L/2;
  gl.forEach(function(g){ var m=new THREE.Mesh(g.g,col.matC); m.position.x=X+g.av/2; X+=g.av; m.castShadow=true; G.add(m); });
  var h=Math.min(.84,(TB3_L-.3)/L); G.scale.setScalar(h); col.echC=h;
}

/* ============================================================
   LES TEXTURES
   ============================================================ */
function tb3Toile(w,h,f){ var c=document.createElement('canvas'); c.width=w; c.height=h; f(c.getContext('2d'),w,h);
  var t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t; }
function tb3Texte(x,s,X,Y,taille,poids,max,police){
  var f=function(t){ return poids+' '+t+'px '+(police||TB3_POLICE); };
  x.font=f(taille); while(taille>18&&x.measureText(s).width>max){ taille-=4; x.font=f(taille); }
  x.fillText(s,X,Y); return x.measureText(s).width;
}
/* la face de la colonne : le nom en haut, la marge et les chances en bas (le score est en relief entre les deux) */
function tb3Face(col){
  if(col.neuf) return n3FaceScore(col);
  var j=col.j, lim=col.lim, W=784, H=648, c=col.toile, hors=j.h&&(col.mort||!col.crise);
  if(!c){ c=col.toile=document.createElement('canvas'); c.width=W; c.height=H; }
  var x=c.getContext('2d'); x.clearRect(0,0,W,H);
  /* un panneau à peine éclairé, avec un filet à la couleur du joueur */
  var gr=x.createLinearGradient(0,0,0,H); gr.addColorStop(0,'rgba(255,255,255,.10)'); gr.addColorStop(.55,'rgba(255,255,255,.02)'); gr.addColorStop(1,'rgba(0,0,0,.22)');
  arrondi(x,18,18,W-36,H-36,26); x.fillStyle=gr; x.fill(); x.globalAlpha=hors?.25:.6; x.lineWidth=4; x.strokeStyle=hors?'#8A90A6':j.c; x.stroke(); x.globalAlpha=1;
  x.textBaseline='middle';
  var bd=(j.b||'').trim(), wb=0;
  if(bd){ x.font='54px sans-serif'; wb=Math.min(250,x.measureText(bd).width)+16; x.textAlign='right'; x.fillText(bd,W-36,84,250); }
  x.textAlign=bd?'left':'center'; x.fillStyle=hors?'#8A90A6':j.c;
  tb3Texte(x,j.n,bd?38:W/2,84,96,'800 condensed',W-76-wb);
  var g,d;
  x.fillStyle=hors?'#8A90A6':'#E9E5DB';
  var ui='"Atkinson Hyperlegible","Segoe UI",sans-serif';
  if(j.g){ x.textAlign='center'; x.fillStyle='#FFD36B'; tb3Texte(x,'Vainqueur',W/2,H-66,62,'700',W-80,ui); }
  else if(j.h&&!hors){ x.textAlign='center'; x.fillStyle='#FF8A6E'; tb3Texte(x,'Ça déborde\u2026',W/2,H-66,58,'700',W-80,ui); }
  else if(j.h){ x.textAlign='center'; tb3Texte(x,'Éliminé',W/2,H-66,58,'700',W-80,ui); }
  else {
    g='mort dans '+Math.max(0,lim-j.t); d=j.p!==''?j.p+' %':'';
    x.textAlign=d?'left':'center'; tb3Texte(x,g,d?38:W/2,H-66,50,'700',W-(d?230:80),ui);
    if(d){ x.textAlign='right'; x.fillStyle='#A9D9CC'; tb3Texte(x,d,W-38,H-66,50,'700',170,ui); }
  }
  if(!col.texF){ col.texF=new THREE.CanvasTexture(c); col.texF.colorSpace=THREE.SRGBColorSpace; col.texF.anisotropy=8; col.face.material.map=col.texF; col.face.material.needsUpdate=true; }
  col.texF.needsUpdate=true;
}
function tb3Halo(coul){ var k='tbh'+coul; if(T3.tex[k]) return T3.tex[k];
  return T3.tex[k]=tb3Toile(128,128,function(x){ var g=x.createRadialGradient(64,64,2,64,64,64); g.addColorStop(0,coul); g.addColorStop(.35,coul+'66'); g.addColorStop(1,coul+'00'); x.fillStyle=g; x.fillRect(0,0,128,128); }); }
/* le petit texte qui s'envole : +25, 0, Coq réussi… */
function tb3Bulle(sc,txt,coul,taille){
  if(sc.neuf) return n3Bulle(sc,txt,coul,taille);
  var lt=1, t=tb3Toile(512,192,function(x,w,h){ x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round';
    var s=130; x.font='800 condensed '+s+'px '+TB3_POLICE; while(s>40&&x.measureText(txt).width>470){ s-=6; x.font='800 condensed '+s+'px '+TB3_POLICE; }
    lt=Math.min(1,(x.measureText(txt).width+22)/w); x.lineWidth=18; x.strokeStyle='rgba(8,11,28,.9)'; x.strokeText(txt,w/2,h/2); x.fillStyle=coul; x.fillText(txt,w/2,h/2); });
  var m=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false,depthWrite:false})); m.renderOrder=20;
  m.scale.set(1.9*(taille||1),.71*(taille||1),1); m.userData.l=lt; return m;
}
/* une carte de pouvoir : emoji, nom, règle courte */
function tb3TexPouvoir(p){
  return tb3Toile(512,716,function(x,w,h){
    arrondi(x,0,0,w,h,40); x.save(); x.clip(); x.fillStyle='#F6F0E2'; x.fillRect(0,0,w,h);
    x.fillStyle=p.c; x.fillRect(0,0,w,300); x.fillStyle='rgba(255,255,255,.16)'; x.beginPath(); x.arc(w/2,300,250,Math.PI,0); x.fill(); x.restore();
    x.lineWidth=10; x.strokeStyle='#D9A63A'; arrondi(x,16,16,w-32,h-32,30); x.stroke();
    x.textAlign='center'; x.textBaseline='middle'; x.fillStyle='#000'; x.font='190px sans-serif'; x.fillText(p.e,w/2,185);
    function bloc(s,Y,t,poids,ih,max,pol){ x.font=poids+' '+t+'px '+pol; var l='',L=[]; s.split(' ').forEach(function(m){ var e=l?l+' '+m:m; if(x.measureText(e).width>w-90&&l){ L.push(l); l=m; } else l=e; }); L.push(l); L=L.slice(0,max); L.forEach(function(e,i){ x.fillText(e,w/2,Y+i*ih,w-80); }); return Y+L.length*ih; }
    x.fillStyle='#17203F'; var y=bloc(p.n,372,64,'800 condensed',62,2,TB3_POLICE);
    x.fillStyle='#4A5273'; bloc(p.s||'',y+26,40,'700',48,4,'"Atkinson Hyperlegible","Segoe UI",sans-serif');
  });
}

/* ============================================================
   LE CIEL, LA MER, LA LUMIÈRE
   ============================================================ */
var TB3_BRUIT='float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}'
  +'float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}';
function tb3Ciel(sc){
  var P=tb3pal(), u=sc.uCiel={iP:{value:new THREE.Matrix4()},cW:{value:new THREE.Matrix4()},t:{value:0},a:{value:0},dS:{value:new THREE.Vector3(0,0,-1)},
    zN:{value:new THREE.Color(P.zN)},hN:{value:new THREE.Color(P.hN)},zA:{value:new THREE.Color(P.zA)},hA:{value:new THREE.Color(P.hA)},sol:{value:new THREE.Color(P.sol)}};
  var m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 vN;void main(){vN=position.xy;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader:'precision highp float;uniform mat4 iP,cW;uniform float t,a;uniform vec3 dS,zN,hN,zA,hA,sol;varying vec2 vN;'+TB3_BRUIT
      +'float fb(vec2 p){float s=0.,k=.5;for(int i=0;i<4;i++){s+=k*no(p);p=p*2.03+7.1;k*=.5;}return s;}'
      +'void main(){vec4 q=iP*vec4(vN,1.,1.);vec3 d=normalize((cW*vec4(q.xyz/q.w,0.)).xyz);d.y=abs(d.y);float h=d.y;'
      +'vec3 nuit=mix(hN,zN,pow(clamp(h*1.7,0.,1.),.6));vec3 jour=mix(hA,zA,pow(clamp(h*2.1,0.,1.),.62));'
      +'float ps=max(dot(d,dS),0.);float cote=max(dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(dS.x,0.,dS.z))),0.);'
      +'float la=a*(.4+.6*cote*cote);vec3 c=mix(nuit,jour,la);'
      +'c+=sol*(pow(ps,7.)*.13+pow(ps,45.)*.2+pow(ps,360.)*.42)*smoothstep(.02,.4,a);'
      /* nuages étirés, éclairés par-dessous */
      +'vec2 w=d.xz/(h+.14);float n=fb(w*vec2(.5,1.9)+vec2(t*.008,0.));float nu=smoothstep(.48,.82,n)*smoothstep(.03,.14,h)*(1.-smoothstep(.3,.75,h));'
      +'c=mix(c,mix(hN*1.35,sol*.75+hA*.25,la),nu*.55);'
      /* le soleil */
      +'float sd=smoothstep(.99835,.9988,ps);c=mix(c,sol*2.1+.25,sd*smoothstep(.05,.3,a));'
      /* les étoiles */
      +'vec2 g=vec2(atan(d.x,-d.z)*52.,asin(clamp(d.y,0.,1.))*52.);vec2 id=floor(g);float r=h21(id);vec2 o=fract(g)-.5-(vec2(h21(id+3.),h21(id+9.))-.5)*.7;'
      +'c+=step(.9,r)*smoothstep(.085,.0,length(o))*(.45+.55*sin(t*(1.+r*3.)+r*40.))*smoothstep(.05,.22,h)*max(0.,1.-la*1.5)*vec3(1.2,1.12,1.);'
      /* les collines, la bonne mère au loin, les lumières de la ville */
      +'float az=atan(d.x,-d.z);float col=.009+.026*no(vec2(az*3.4+4.,1.))+.007*no(vec2(az*13.,2.));col*=.35+.65*smoothstep(.03,.4,abs(az-.16));'
      +'float bm=az+.235;col+=.017*exp(-bm*bm*620.);float tour=step(abs(bm),.0042)*step(h,col+.0125)+step(abs(bm),.0016)*step(h,col+.019)+step(abs(bm-.0085),.007)*step(h,col+.005);'
      +'float mont=max(1.-smoothstep(col-.0008,col+.0008,h),min(tour,1.));vec3 cm=mix(zN*.9,mix(hN*.55,hA*.3,la),.6);c=mix(c,cm,mont);'
      +'vec2 gl=vec2(az*260.,h*300.);vec2 il=floor(gl);float rl=h21(il+17.);c+=mont*step(.9,rl)*step(h,col*.62)*smoothstep(.36,.05,length(fract(gl)-.5))*(1.-la*.85)*(.6+.4*sin(t*2.+rl*90.))*vec3(1.3,.86,.42);'
      +'gl_FragColor=vec4(c,1.);}'}));
  m.frustumCulled=false; m.renderOrder=-10; sc.scene.add(m); sc.ciel=m;
}
function tb3Mer(sc){
  var P=tb3pal(), imp=[]; for(var i=0;i<8;i++) imp.push(new THREE.Vector4(0,0,-99,0)); sc.imp=imp; sc.impN=0;
  var u=sc.uMer={tR:{value:null},res:{value:new THREE.Vector2(1,1)},t:{value:0},a:{value:0},dS:sc.uCiel.dS,sol:sc.uCiel.sol,hN:sc.uCiel.hN,hA:sc.uCiel.hA,
    prof:{value:new THREE.Color(P.mer)},imp:{value:imp}};
  var m=new THREE.Mesh(new THREE.PlaneGeometry(520,520),new THREE.ShaderMaterial({uniforms:u,
    vertexShader:'varying vec3 vP;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:'precision highp float;uniform sampler2D tR;uniform vec2 res;uniform float t,a;uniform vec3 dS,sol,hN,hA,prof;uniform vec4 imp[8];varying vec3 vP;'+TB3_BRUIT
      +'void main(){vec2 p=vP.xz;float di=length(vP-cameraPosition);vec2 n=vec2(no(p*1.15+t*.28)-.5,no(p*1.15+9.-t*.24)-.5)*.7+vec2(no(p*3.4-t*.55)-.5,no(p*3.4+5.+t*.5)-.5)*.38;'
      +'float on=0.;for(int i=0;i<8;i++){vec2 e=p-imp[i].xy;float d=length(e),ag=t-imp[i].z;if(ag<0.||ag>5.)continue;float w=sin(d*7.-ag*11.)*exp(-d*.55)*exp(-ag*.95)*(1.-smoothstep(ag*2.4,ag*2.4+.5,d))*imp[i].w;n+=e/(d+.001)*w;on+=abs(w);}'
      +'vec3 V=normalize(cameraPosition-vP);vec2 uv=gl_FragCoord.xy/res+n*vec2(.016,.034)*clamp(9./di,.12,1.);'
      +'float gn=h21(gl_FragCoord.xy*.37);vec2 fl=vec2(.0007,.002)*(.55+.9*gn);vec3 r=(texture2D(tR,clamp(uv+fl,.002,.998)).rgb+texture2D(tR,clamp(uv-fl,.002,.998)).rgb+texture2D(tR,clamp(uv+vec2(-fl.x,fl.y)*2.1,.002,.998)).rgb+texture2D(tR,clamp(uv+vec2(fl.x,-fl.y)*2.1,.002,.998)).rgb)*.25;float fr=.34+.66*pow(1.-max(V.y,0.),4.);vec3 c=mix(prof,r,fr);'
      +'vec3 N=normalize(vec3(-n.x*.34,1.,-n.y*.34));vec3 H=normalize(V+dS);c+=sol*pow(max(dot(N,H),0.),260.)*2.4*smoothstep(.1,.5,a);c+=(hN+sol*a)*on*.12;'
      +'c=mix(c,r,smoothstep(26.,150.,di));gl_FragColor=vec4(c,1.);}'}));
  m.rotation.x=-Math.PI/2; m.renderOrder=-5; sc.scene.add(m); sc.mer=m;
}
function tb3Impact(sc,x,z,f){ sc.imp[sc.impN].set(x,z,sc.temps,f); sc.impN=(sc.impN+1)%8; }
/* un petit studio invisible : c'est lui qui se reflète dans l'or et l'émail */
function tb3Studio(sc){
  var P=tb3pal(), s=new THREE.Scene(), g=new THREE.PMREMGenerator(sc.r);
  s.background=new THREE.Color(P.hN).multiplyScalar(.9);
  function pan(c,f,x,y,z,w,h){ var m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(f),side:THREE.DoubleSide})); m.position.set(x,y,z); m.lookAt(0,0,0); s.add(m); }
  pan('#FFF4E0',7,-5,6,6,5,4); pan('#DCE6FF',3.2,7,3,5,3,5); pan(P.hA,3.4,0,.6,-8,16,2.4); pan(P.sol,8,1.4,1,-7.5,1.6,1.6); pan('#0A1024',1,0,-6,0,20,20);
  sc.scene.environment=g.fromScene(s,.035).texture; g.dispose();
}

/* ============================================================
   LE COQ
   ============================================================ */
function tb3Coq(){
  var g=new THREE.Group(), M=function(c,r,m){ return new THREE.MeshStandardMaterial({color:c,roughness:r===undefined?.5:r,metalness:m||.05,envMapIntensity:.8}); };
  var roux=M('#B8481C'), or=M('#F0A02E',.42,.15), sombre=M('#143F3B',.35,.25), bleu=M('#1E6F86',.32,.3), vert=M('#1F8F77',.35,.25), rouge=M('#E23A2C',.45), jaune=M('#F4BC3C',.4,.1), noir=M('#0B0B10',.2), blanc=M('#fff',.3);
  function sph(r,m,x,y,z,sx,sy,sz,par){ var a=new THREE.Mesh(new THREE.SphereGeometry(r,22,16),m); a.position.set(x,y,z); a.scale.set(sx||1,sy||1,sz||1); a.castShadow=true; (par||g).add(a); return a; }
  var corps=new THREE.Group(); g.add(corps); g.corps=corps;
  sph(.25,roux,-.02,.45,0,1.2,.92,.82,corps); sph(.19,sombre,.13,.42,0,1,1.05,.88,corps);
  /* le cou et la collerette */
  var cou=new THREE.Group(); cou.position.set(.14,.52,0); corps.add(cou); g.cou=cou;
  var lat=[[.205,-.04],[.19,.05],[.15,.16],[.115,.27],[.1,.34]].map(function(p){ return new THREE.Vector2(p[0],p[1]); });
  var cl=new THREE.Mesh(new THREE.LatheGeometry(lat,24),or); cl.rotation.z=-.3; cl.castShadow=true; cou.add(cl);
  for(var i=0;i<14;i++){ var an=i/14*Math.PI*2, pl=new THREE.Mesh(new THREE.ConeGeometry(.034,.15,6),i%2?or:M('#D9771F',.45,.1)); pl.position.set(Math.cos(an)*.185+.0,-.05,Math.sin(an)*.175); pl.rotation.set(Math.PI,0,Math.cos(an)*.25); cou.add(pl); }
  var tete=new THREE.Group(); tete.position.set(.115,.36,0); cou.add(tete); g.tete=tete;
  sph(.112,or,0,0,0,1.05,1,.92,tete); sph(.06,rouge,.05,.0,.066,1,.95,.5,tete); sph(.06,rouge,.05,.0,-.066,1,.95,.5,tete);
  [1,-1].forEach(function(s){ sph(.024,blanc,.062,.028,s*.092,1,1,.5,tete); sph(.014,noir,.068,.028,s*.103,1,1,.5,tete); });
  var bh=new THREE.Mesh(new THREE.ConeGeometry(.042,.14,12),jaune); bh.rotation.z=-Math.PI/2; bh.position.set(.16,-.002,0); tete.add(bh);
  var pb=new THREE.Group(); pb.position.set(.1,-.02,0); tete.add(pb); g.bec=pb;
  var bb=new THREE.Mesh(new THREE.ConeGeometry(.03,.1,10),jaune); bb.rotation.z=-Math.PI/2; bb.position.set(.045,-.01,0); pb.add(bb);
  /* la crête : cinq pointes */
  var s=new THREE.Shape(); s.moveTo(-.13,-.02);
  [[-.125,.075],[-.06,.13],[.0,.15],[.055,.12],[.1,.07]].forEach(function(p,k,a){ var pv=k?a[k-1][0]:-.14; s.lineTo((pv+p[0])/2,.045); s.quadraticCurveTo(p[0]-.035,p[1],p[0],p[1]+.02); s.quadraticCurveTo(p[0]+.03,p[1]-.01,p[0]+.022,.045); });
  s.lineTo(.13,.0); s.lineTo(-.13,-.02);
  var cr=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:.028,bevelEnabled:true,bevelThickness:.01,bevelSize:.009,bevelSegments:2,curveSegments:6}),rouge); cr.position.set(-.005,.078,-.014); cr.castShadow=true; tete.add(cr);
  g.barb=[sph(.04,rouge,.105,-.1,.026,.75,1.45,.55,tete),sph(.04,rouge,.105,-.1,-.026,.75,1.45,.55,tete)];
  /* les ailes */
  g.ailes=[1,-1].map(function(c){ var p=new THREE.Group(); p.position.set(-.01,.56,c*.17); corps.add(p);
    sph(.17,vert,-.03,-.07,c*.035,1.3,.82,.3,p); [bleu,or,sombre].forEach(function(m,k){ sph(.12,m,-.15-k*.035,-.1-k*.018,c*(.045+k*.008),1.45,.3,.2,p).rotation.z=.32+k*.12; }); return p; });
  /* la queue en faucilles */
  var q=new THREE.Group(); q.position.set(-.24,.5,0); corps.add(q); g.queue=q;
  var fs=new THREE.Shape(); fs.moveTo(0,0); fs.bezierCurveTo(-.06,.34,-.3,.54,-.58,.4); fs.bezierCurveTo(-.34,.44,-.17,.25,-.1,-.02); fs.lineTo(0,0);
  var fg=new THREE.ExtrudeGeometry(fs,{depth:.014,bevelEnabled:true,bevelThickness:.008,bevelSize:.01,bevelSegments:2,curveSegments:12});
  [[.32,0,1.12,bleu],[.1,.05,1.08,vert],[.12,-.05,1.05,sombre],[-.14,.085,1,sombre],[-.16,-.085,1,bleu],[-.4,.045,.86,vert],[-.42,-.05,.84,or],[.5,.02,.9,sombre],[-.66,0,.68,or]].forEach(function(p){
    var f=new THREE.Mesh(fg,p[3]); f.rotation.set(p[1]*2.6,0,-p[0]); f.position.z=p[1]; f.scale.setScalar(p[2]); f.castShadow=true; q.add(f); });
  /* les pattes */
  [1,-1].forEach(function(c){ var j=new THREE.Mesh(new THREE.CylinderGeometry(.017,.02,.24,8),jaune); j.position.set(.0,.13,c*.085); g.add(j); sph(.075,roux,-.0,.27,c*.085,1,1.1,.9);
    [-.5,0,.5].forEach(function(a){ var d=new THREE.Mesh(new THREE.CylinderGeometry(.011,.014,.12,6),jaune); d.rotation.set(0,-a,Math.PI/2); d.position.set(Math.cos(a)*.055,.012,c*.085+Math.sin(a)*.055); g.add(d); }); });
  g.scale.setScalar(1.12); return g;
}

/* moins de dessins pour la même image : dans chaque partie mobile, les morceaux d'une même matière n'en font plus qu'un */
function tb3Compacter(g,garder){
  var parties=[]; g.traverse(function(o){ if(o.isGroup) parties.push(o); });
  parties.forEach(function(p){ var par={};
    p.children.slice().forEach(function(m){ if(!m.isMesh||m.children.length||(garder&&garder.indexOf(m)>=0)) return; var k=m.material.color.getHexString()+m.material.roughness+m.material.metalness; (par[k]=par[k]||[]).push(m); });
    Object.keys(par).forEach(function(k){ var l=par[k]; if(l.length<2) return; l.forEach(function(m){ m.updateMatrix(); }); var n=new THREE.Mesh(mn3Fondre(l.map(function(m){ return {g:m.geometry,m:m.matrix}; })),l[0].material); n.castShadow=l.some(function(m){ return m.castShadow; }); l.forEach(function(m){ p.remove(m); }); p.add(n); }); });
}

/* ============================================================
   UNE COLONNE
   ============================================================ */
function tb3Boite(l,h,p,r){
  var s=new THREE.Shape(),a=-l/2,b=0; s.moveTo(a+r,b); s.lineTo(a+l-r,b); s.quadraticCurveTo(a+l,b,a+l,b+r); s.lineTo(a+l,b+h-r); s.quadraticCurveTo(a+l,b+h,a+l-r,b+h); s.lineTo(a+r,b+h); s.quadraticCurveTo(a,b+h,a,b+h-r); s.lineTo(a,b+r); s.quadraticCurveTo(a,b,a+r,b);
  var g=new THREE.ExtrudeGeometry(s,{depth:p-.08,bevelEnabled:true,bevelThickness:.04,bevelSize:.035,bevelOffset:-.035,bevelSegments:3,curveSegments:5}); g.translate(0,0,-p/2+.04); return g;
}
/* ---------- LA JAUGE ----------
   un tube de verre, un liquide à la couleur du joueur, un couvercle. Le niveau, c'est le score :
   au-delà de 60 % ça vire à l'orange, au-delà de 85 % ça bout, à la limite tout saute. */
var TB3_FISS='float fiss(vec2 p){vec2 g=floor(p),f=fract(p);float a=8.,b=8.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 o=vec2(float(i),float(j));vec2 r=o+vec2(h21(g+o),h21(g+o+31.7))-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}';
function tb3Verre(){ return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,
  uniforms:{o:{value:1},fis:{value:0},ch:{value:0},cc:{value:new THREE.Color('#FF5A2A')}},
  vertexShader:'varying vec3 n,v;varying vec2 u;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);u=uv;gl_Position=projectionMatrix*p;}',
  fragmentShader:'precision highp float;varying vec3 n,v;varying vec2 u;uniform float o,fis,ch;uniform vec3 cc;'+TB3_BRUIT+TB3_FISS
    +'void main(){vec3 N=normalize(n);bool av=gl_FrontFacing;if(!av)N=-N;float f=1.-abs(dot(N,normalize(v)));float al=.035+.5*pow(f,3.);'
    /* deux longs reflets verticaux : c'est ça qui fait « verre » */
    +'float s=av?smoothstep(.93,.985,dot(N,normalize(vec3(-.62,.05,.78))))*.42+smoothstep(.972,.994,dot(N,normalize(vec3(.6,.05,.8))))*.24:0.;'
    +'vec3 c=mix(vec3(.8,.88,1.),cc*1.3,ch*.75*pow(f,1.4));al+=s*.62+ch*.16*pow(f,1.6);'
    +'if(fis>0.){float e=1.-smoothstep(.015,.075,fiss(vec2(u.x*15.,u.y*5.)));float k=1.-smoothstep(fis*1.05-.3,fis*1.05,length((u-vec2(.47,.52))*vec2(2.1,1.)));float m=e*k;al=max(al,m*.95);c=mix(c,vec3(2.2,1.7,1.1),m);}'
    +'gl_FragColor=vec4(c,al*o);}'}); }
function tb3Liquide(sc,coul,gr){ return new THREE.ShaderMaterial({
  uniforms:{h:{value:0},t:sc.uCiel.t,ag:{value:0},ch:{value:0},ec:{value:1},gr:{value:gr},pe:{value:new THREE.Vector2()},c1:{value:new THREE.Color(coul)},c2:{value:new THREE.Color('#FF4A12')},sol:sc.uCiel.sol,aube:sc.uCiel.a},
  vertexShader:'uniform float h,t,ag,gr;uniform vec2 pe;varying vec3 vN,vV,vP;varying float vS;'
    +'float onde(vec2 p){return (sin(p.x*7.+t*5.1+gr)+sin(p.y*8.3-t*4.3)+sin((p.x+p.y)*5.7+t*6.2+gr))*.011*(.35+ag*2.9)+dot(p,pe);}'
    +'void main(){vec3 p=position;vS=step(.5,normal.y);p.y=position.y*max(0.,h+onde(p.xz)*smoothstep(0.,.22,h));vP=p;vec3 n=normal;'
    +'if(vS>.5){float e=.04;n=normalize(vec3(onde(p.xz)-onde(p.xz+vec2(e,0.)),e,onde(p.xz)-onde(p.xz+vec2(0.,e))));}'
    +'vec4 m=modelViewMatrix*vec4(p,1.);vN=normalize(normalMatrix*n);vV=-m.xyz;gl_Position=projectionMatrix*m;}',
  fragmentShader:'precision highp float;uniform float h,t,ag,ch,ec,gr,aube;uniform vec3 c1,c2,sol;varying vec3 vN,vV,vP;varying float vS;'+TB3_BRUIT
    /* les bulles : des petits cercles qui montent, de plus en plus vite quand ça chauffe */
    +'float bul(vec2 p,float v){p.y-=t*v*(.32+ag*1.5+ch*1.2);vec2 g=floor(p);float r=h21(g+gr*7.);vec2 f=fract(p)-.5-(vec2(h21(g+2.),h21(g+5.))-.5)*.46;f.x+=sin(t*3.+r*20.)*.06;float R=.07+.13*h21(g+11.);float d=length(f);'
    +'return step(1.-(.24+.4*ag+.34*ch),r)*(smoothstep(R,R-.04,d)*.3+smoothstep(.04,0.,abs(d-R+.02))*.85+smoothstep(.055,0.,length(f-vec2(-R*.4,R*.42))));}'
    +'void main(){vec3 N=normalize(vN),V=normalize(vV);float nv=max(dot(N,V),0.),y=vP.y,A=atan(vP.x,vP.z)*.5;'
    +'float n=no(vec2(A*4.4+gr,y*3.1-t*(.3+ch*.95)))*.6+no(vec2(A*9.-gr,y*7.-t*(.7+ch*1.7)))*.4;'
    +'vec3 lave=mix(c2*.5,vec3(1.35,.42,.05),smoothstep(.42,.86,n));vec3 c=mix(c1*.34,c1*1.02,.18+.82*smoothstep(0.,h+.001,y));c=mix(c,lave,ch);c*=.78+.44*n;'
    +'if(vS>.5){float d=length(vP.xz);c=mix(c1*1.25+.05,lave*1.5,ch);c*=.8+.5*no(vP.xz*9.+vec2(t*.7,-t*.6));c+=smoothstep(.36,.49,d)*mix(c1+.25,vec3(1.4,.6,.15),ch)*.5;}'
    +'else{float b=bul(vec2(A*7.,y*5.2),1.)+bul(vec2(A*12.+3.,y*9.),1.7)*.7;b*=smoothstep(h,h-.12,y)*smoothstep(0.,.1,y);c+=b*(.3+.5*ag+.45*ch)*mix(c1*.8+.3,vec3(1.25,.62,.18),ch);'
    /* le liseré de la surface */
    +'c+=smoothstep(.05,0.,abs(y-h+.018))*mix(c1*.7+.35,vec3(1.5,.75,.2),ch)*.8;}'
    +'c+=pow(1.-nv,2.4)*mix(c1,sol,.25+.5*aube)*.5*(1.-vS);c+=pow(max(dot(N,normalize(vec3(-.55,.35,.76))),0.),42.)*.38;'
    +'gl_FragColor=vec4(c*ec,1.);}'}); }
/* côté + surface, d'un seul tenant : une seule passe de dessin */
function tb3GeoLiquide(R){
  var n=44,a=5,P=[],N=[],I=[],i,k,g=new THREE.BufferGeometry();
  for(i=0;i<=n;i++){ var t=i/n*Math.PI*2,x=Math.sin(t),z=Math.cos(t); P.push(x*R,0,z*R,x*R,1,z*R); N.push(x,0,z,x,0,z); }
  for(i=0;i<n;i++){ k=i*2; I.push(k,k+2,k+1,k+1,k+2,k+3); }
  var b=P.length/3; P.push(0,1,0); N.push(0,1,0);
  for(var j=1;j<=a;j++) for(i=0;i<=n;i++){ t=i/n*Math.PI*2; P.push(Math.sin(t)*R*j/a,1,Math.cos(t)*R*j/a); N.push(0,1,0); }
  for(i=0;i<n;i++) I.push(b,b+1+i,b+2+i);
  for(j=1;j<a;j++) for(i=0;i<n;i++){ k=b+1+(j-1)*(n+1)+i; var q=k+n+1; I.push(k,q,k+1,k+1,q,q+1); }
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3)); g.setIndex(I); return g;
}
/* ce qui reste du tube après l'explosion : un moignon aux bords cassés */
function tb3GeoMoignon(R){
  var g=new THREE.CylinderGeometry(R,R,.62,34,1,true,Math.PI), p=g.attributes.position;
  for(var i=0;i<p.count;i++) if(p.getY(i)>0){ var a=Math.round((Math.atan2(p.getX(i),p.getZ(i))+Math.PI*2)/(Math.PI*2)*34)%34; p.setY(i,-.31+.06+.5*Math.pow(t3hasard(a*3.7+1),1.6)+(a%3?0:.1)); }
  g.computeVertexNormals(); return g;
}
/* les graduations, avec la zone rouge en haut */
function tb3TexGrad(lim){ var k='tbg'+lim; if(T3.tex[k]) return T3.tex[k];
  return T3.tex[k]=tb3Toile(220,768,function(x,w,h){ var b=24,H=h-48;
    x.lineCap='round'; x.lineWidth=7; x.strokeStyle='rgba(243,238,228,.5)'; x.beginPath(); x.moveTo(12,b); x.lineTo(12,b+H); x.stroke();
    x.strokeStyle='#FF4A36'; x.lineWidth=11; x.beginPath(); x.moveTo(12,b); x.lineTo(12,b+H*.15); x.stroke();
    x.textBaseline='middle'; x.textAlign='left';
    for(var i=0;i<=10;i++){ var y=b+H*(1-i/10), g=i%5===0; x.strokeStyle=i>=9?'#FF6A55':'rgba(243,238,228,.8)'; x.lineWidth=g?9:5; x.beginPath(); x.moveTo(12,y); x.lineTo(g?56:36,y); x.stroke();
      if(g&&i){ x.font='800 condensed 72px '+TB3_POLICE; x.fillStyle=i===10?'#FF7A66':'#F3EEE4'; x.fillText(String(Math.round(lim*i/10)),70,y+(i===10?22:0),146); } }
  }); }
function tb3Colonne(sc,j,lim){
  if(sc.neuf) return n3ColScore(sc,j,lim);
  var P=tb3pal(), G=new THREE.Group(), K=sc.geo;
  var col={G:G,j:j,lim:lim,id:j.id,aff:0,affiche:null,niv:0,nivV:0,ag:0,ch:0,px:0,pz:0,vx:0,vz:0,tx:0,tz:0,tvx:0,tvz:0,crise:0,braise:0,fumeT:0,rec:0,recV:0,pulse:0,choc:0,gris:0};
  col.matP=new THREE.MeshStandardMaterial({color:P.pied,roughness:.34,metalness:.35,envMapIntensity:.9});
  col.matL=new THREE.MeshStandardMaterial({color:j.c,emissive:j.c,emissiveIntensity:.8,roughness:.4,envMapIntensity:.3});
  col.matC=new THREE.MeshStandardMaterial({color:'#FFF6E4',roughness:.26,metalness:.12,emissive:'#FFE9C4',emissiveIntensity:.16,envMapIntensity:1.1});
  var corps=new THREE.Mesh(K.corps,col.matP); corps.castShadow=corps.receiveShadow=true; G.add(corps);
  var pilier=new THREE.Mesh(K.pilier,col.matP); pilier.position.y=-.5; G.add(pilier); col.pilier=pilier;
  var bas=new THREE.Mesh(K.bande,col.matL); bas.position.y=.035; G.add(bas);
  var haut=new THREE.Mesh(K.bande,col.matL); haut.position.y=TB3_H+.005; G.add(haut); col.haut=haut;
  col.dalle=new THREE.Mesh(K.dalle,col.matP); col.dalle.position.y=TB3_H+.05; col.dalle.receiveShadow=true; G.add(col.dalle);
  col.face=new THREE.Mesh(new THREE.PlaneGeometry(TB3_L,TB3_H),new THREE.MeshBasicMaterial({transparent:true,toneMapped:false,depthWrite:false}));
  col.face.position.set(0,TB3_H/2,TB3_P/2+.012); G.add(col.face);
  col.chiffres=new THREE.Group(); col.chiffres.position.set(0,TB3_H*.49,TB3_P/2-.01); G.add(col.chiffres);
  /* la jauge : tout ce qui tremble puis explose est dans J */
  var J=col.J=new THREE.Group(); J.position.y=TB3_S; G.add(J);
  col.r0=t3hasard(j.id.length*7+j.n.length*3+j.n.charCodeAt(0))*6;
  col.matV=tb3Verre(); col.tube=new THREE.Mesh(K.tube,col.matV); col.tube.position.y=sc.hp/2; col.tube.renderOrder=3; J.add(col.tube);
  col.matQ=tb3Liquide(sc,j.c,col.r0); col.liq=new THREE.Mesh(K.liquide,col.matQ); col.liq.frustumCulled=false; J.add(col.liq);
  col.matM=new THREE.MeshStandardMaterial({color:'#C99A3C',metalness:.9,roughness:.3,envMapIntensity:1.1});
  var col0=new THREE.Mesh(K.collier,col.matM); col0.rotation.x=Math.PI/2; col0.position.y=.03; J.add(col0); col.collier=col0;
  col.matG=new THREE.MeshBasicMaterial({map:tb3TexGrad(lim),transparent:true,depthWrite:false,toneMapped:false}); col.grad=new THREE.Mesh(K.grad,col.matG); col.grad.position.set(.83,sc.hp/2,.12); col.grad.renderOrder=4; J.add(col.grad);
  /* le couvercle : le coq s'y perche, et il part dans le ciel quand ça saute */
  var C=col.coiffe=new THREE.Group(); C.position.y=sc.hp; J.add(C);
  col.matA=new THREE.MeshStandardMaterial({color:'#E8483A',emissive:'#E8483A',emissiveIntensity:.9});
  var pl=new THREE.Mesh(K.coiffe,col.matM); pl.position.y=.085; pl.castShadow=true; C.add(pl);
  col.anneau=new THREE.Mesh(K.anneau,col.matA); col.anneau.rotation.x=Math.PI/2; col.anneau.position.y=.03; C.add(col.anneau);
  col.soupape=new THREE.Mesh(K.soupape,col.matA); col.soupape.position.y=TB3_COIF; C.add(col.soupape);
  /* les restes, cachés tant que la jauge tient */
  var X=col.reste=new THREE.Group(); X.position.y=TB3_S; X.visible=false; G.add(X);
  col.matR=tb3Verre(); var mo=new THREE.Mesh(K.moignon,col.matR); mo.position.y=.31; X.add(mo); var co2=new THREE.Mesh(K.collier,col.matM); co2.rotation.x=Math.PI/2; co2.position.y=.03; X.add(co2);
  col.matB=new THREE.MeshBasicMaterial({color:'#FF5A1E'}); var br=new THREE.Mesh(K.braise,col.matB); br.rotation.x=-Math.PI/2; br.position.y=.02; X.add(br);
  col.halo=new THREE.Sprite(new THREE.SpriteMaterial({map:tb3Halo(j.c),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending})); col.halo.scale.set(5.4,5.4,1); col.halo.position.set(0,TB3_H*.9,-.8); G.add(col.halo);
  corps.userData.col=col; col.face.userData.col=col; col.tube.userData.col=col; col.cibles=[corps,col.face,col.tube];
  sc.monde.add(G); tb3Face(col); tb3Nombre(col,0);
  return col;
}
/* lance l'animation d'un score vers sa nouvelle valeur */
function tb3Vers(sc,col,t,rapide){
  var d=t-col.vise; col.vise=t; col.duree=rapide?.01:Math.min(2.1,.65+Math.abs(d)/col.lim*2.6); col.depart=col.aff; col.tc=0; return d;
}
function tb3Sommet(col){ return ((col.sc.S||TB3_S)+(col.neuf?.285:TB3_COIF)+col.coiffe.position.y)*(col.neuf?col.G.scale.y:1); }
/* la jauge à chaque image : le niveau monte comme un vrai liquide, penche quand la colonne bouge, bout quand ça chauffe */
function tb3PasJauge(sc,c,dt,T){
  var u=c.matQ.uniforms, g=c.G.position, L=sc.lent, r=Math.max(0,c.aff/c.lim), but=c.mort?0:Math.min(1,r);
  if(L){ c.niv=but; c.nivV=0; } else { c.nivV+=((but-c.niv)*70-c.nivV*9.5)*dt; c.niv+=c.nivV*dt; if(c.niv<0){ c.niv=0; c.nivV=0; } if(c.niv>1){ c.niv=1; c.nivV*=-.25; } }
  /* le ballottement : la surface penche à l'inverse de l'accélération */
  var vx=(g.x-c.px)/Math.max(dt,.004), vz=(g.z-c.pz)/Math.max(dt,.004), ax=(vx-c.vx)/Math.max(dt,.004), az=(vz-c.vz)/Math.max(dt,.004); c.px=g.x; c.pz=g.z; c.vx=vx; c.vz=vz;
  c.tvx+=(-c.tx*85-c.tvx*3.2+Math.max(-30,Math.min(30,ax))*.9)*dt; c.tvz+=(-c.tz*85-c.tvz*3.2+Math.max(-30,Math.min(30,az))*.9)*dt; c.tx+=c.tvx*dt; c.tz+=c.tvz*dt; c.tx=Math.max(-.32,Math.min(.32,c.tx)); c.tz=Math.max(-.32,Math.min(.32,c.tz));
  c.ag=Math.max(c.ag-dt*.7,Math.min(1,Math.abs(c.nivV)*2.2+(Math.abs(c.tx)+Math.abs(c.tz))*1.2)); if(L) c.ag=0;
  /* la chaleur : 0 jusqu'à 55 %, orange, puis rouge qui bout */
  var ch=c.mort?0:Math.max(0,Math.min(1,(r-.55)/.37)); if(c.crise>0) ch=1; c.ch+=(ch-c.ch)*Math.min(1,dt*3);
  u.h.value=Math.max(.0001,Math.min(sc.hp-.03,c.niv*sc.hp)); c.liq.visible=c.niv>.004; u.ag.value=Math.min(1,c.ag+c.ch*.25+c.crise); u.ch.value=c.ch; u.pe.value.set(c.tx,c.tz); u.ec.value=1+c.pulse*.3+c.ch*.12+c.crise*c.crise*1.7;
  c.matV.uniforms.ch.value=c.ch; c.matV.uniforms.fis.value=c.crise>0&&!(c.vif&&!{ballon:1,requin:1,tsunami:1}[sc.perduK])?c.crise:0;
  /* elle tremble quand elle bout, et de plus en plus pendant la crise */
  var J=c.J, tr=L?0:Math.max(0,c.ch-.72)*.028+c.crise*c.crise*.1; J.position.x=Math.sin(T*61+c.r0)*tr; J.position.z=Math.cos(T*53+c.r0)*tr*.6; J.rotation.z=Math.sin(T*47)*tr*.45;
  c.coiffe.position.y=sc.hp+(L?0:Math.max(0,c.ch-.72)*.05*Math.abs(Math.sin(T*23+c.r0))+c.crise*.2*Math.abs(Math.sin(T*37))); c.coiffe.rotation.z=Math.sin(T*31)*tr*1.6;
  c.soupape.visible=!(sc.coqE.id===c.id&&sc.coq.visible);
  if(!L&&!c.mort&&c.ch>.75){ c.fumeT-=dt; if(c.fumeT<=0){ c.fumeT=c.crise>0?.045:.24; var a=Math.random()*6.28; tb3Fume(sc,{x:g.x+Math.cos(a)*TB3_R*1.05,y:g.y+TB3_S+sc.hp+.06,z:g.z+Math.sin(a)*TB3_R*1.05,vx:Math.cos(a)*(.5+c.crise*1.6),vy:.5+c.crise,vz:Math.sin(a)*(.5+c.crise*1.6),s0:.1,s1:.55+c.crise*.3,vie:.95,a:.26,c0:[.85,.86,.95],c1:[.5,.5,.6],add:0}); } }
  /* la crise : une bonne seconde d'alarme, et boum */
  if(c.crise>0){ if(c.vif) c.crise=Math.min(.60,c.crise+dt/2.4); else { c.crise+=dt/1.25; if(c.crise>=1){ c.crise=0; tb3Boum(sc,c); } } }
  /* les braises et la fumée qui restent */
  if(c.mort&&c.reste.visible){ c.braise=Math.max(0,c.braise-dt/7); var b=c.braise*(.75+.25*Math.sin(T*9+c.r0)); c.matB.color.setRGB(.03+2.1*b*b+.35*b,.02+.55*b*b+.05*b,.03+.06*b);
    if(!L&&c.braise>0){ c.fumeT-=dt; if(c.fumeT<=0){ c.fumeT=.16+(1-c.braise)*.4; tb3Fume(sc,{x:g.x+(Math.random()-.5)*.5,y:g.y+TB3_S+.15,z:g.z+(Math.random()-.5)*.4,vx:.12,vy:.75,vz:0,s0:.25,s1:1.25,vie:2.3,a:.34*c.braise+.05,c0:[.2,.13,.12],c1:[.09,.09,.13],add:0}); } } }
}

/* ---------- LE PROJECTEUR : il éclaire le joueur dont c'est le tour ---------- */
function tb3Projecteur(sc){
  var m=sc.spot=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{k:{value:0},c:{value:new THREE.Color('#FFE2A8')}},
    vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 u;uniform float k;uniform vec3 c;void main(){float x=abs(u.x-.5)*2.,y=u.y,w=mix(.98,.2,y);float a=smoothstep(w,w*.35,x)*smoothstep(0.,.08,y)*smoothstep(1.,.55,y);a+=.55*smoothstep(w*.5,0.,x)*smoothstep(1.,.5,y)*smoothstep(0.,.2,y);gl_FragColor=vec4(c*a*k*.5,1.);}'}));
  m.visible=false; m.frustumCulled=false; m.renderOrder=1; sc.monde.add(m); sc.spotK=0;
}
function tb3PasProjecteur(sc,dt,T){
  var m=sc.spot, c=sc.tour&&sc.cols[sc.tour]; if(c&&c.mort) c=null; sc.spotK+=((c?1:0)-sc.spotK)*Math.min(1,dt*(sc.lent?20:5));
  Object.keys(sc.cols).forEach(function(k){ var o=sc.cols[k]; o.tour=(o.tour||0)+((o===c?1:0)-(o.tour||0))*Math.min(1,dt*6); });
  m.visible=sc.spotK>.01; if(!m.visible) return; if(c) sc.actif=Math.max(sc.actif,sc.temps+1);
  var h=(sc.S||TB3_S)+sc.hp+(sc.rangs>1?1.05:3.4), l=3.5; if(c){ var p=c.G.position, e=sc.spotK<.06||sc.lent?1:Math.min(1,dt*7); m.position.x+=(p.x-m.position.x)*e; m.position.y+=(p.y+h/2-.1-m.position.y)*e; m.position.z+=(p.z-.15-m.position.z)*e; m.material.uniforms.c.value.set('#FFE2A8').lerp((sc.tmpS||(sc.tmpS=new THREE.Color())).set(c.j.c),.35); }
  m.scale.set(l,h,1); m.rotation.y=sc.yaw*.8; m.material.uniforms.k.value=sc.spotK*(sc.lent?1:.9+.1*Math.sin(T*3.2));
}

/* ---------- LES DÉBRIS, LA FUMÉE ET LE FEU (partagés par toute la scène) ---------- */
function tb3Particules(sc){
  var q=sc.qual, n=sc.nEclats=[26,40,64,90][q], m=sc.nGouttes=[50,80,130,190][q], f=sc.nFume=[26,36,54,72][q], K=sc.kP={};
  /* éclats de verre : des triangles irréguliers qui accrochent la lumière en tournant */
  var g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,-.32,0,.55,-.4,.05,-.08,.62,-.04, -.5,-.32,0,-.08,.62,-.04,-.62,.2,.06],3)); g.computeVertexNormals();
  K.ec=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({color:'#DDEBFF',metalness:.25,roughness:.06,envMapIntensity:1.5,side:THREE.DoubleSide,transparent:true,opacity:.62,emissive:'#7FA6FF',emissiveIntensity:.06}),n);
  K.go=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshBasicMaterial({color:'#fff'}),m);
  [K.ec,K.go].forEach(function(x){ x.frustumCulled=false; x.count=0; sc.monde.add(x); }); for(var i=0;i<m;i++) K.go.setColorAt(i,new THREE.Color(1,1,1));
  sc.eclats=[]; sc.gouttes=[]; sc.fume=[]; sc.projectiles=[]; if(sc.neuf) n3Gouttes(K);
  /* fumée et feu : des nuages face caméra, le feu s'ajoute, la fumée masque */
  var b=new THREE.InstancedBufferGeometry(), pl=new THREE.PlaneGeometry(1,1); b.index=pl.index; b.setAttribute('position',pl.attributes.position);
  K.iP=new THREE.InstancedBufferAttribute(new Float32Array(f*4),4); K.iC=new THREE.InstancedBufferAttribute(new Float32Array(f*4),4); K.iR=new THREE.InstancedBufferAttribute(new Float32Array(f*2),2); [K.iP,K.iC,K.iR].forEach(function(x){ x.setUsage(THREE.DynamicDrawUsage); });
  b.setAttribute('iP',K.iP); b.setAttribute('iC',K.iC); b.setAttribute('iR',K.iR); b.instanceCount=0; K.fg=b;
  K.fu=new THREE.Mesh(b,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
    vertexShader:'attribute vec4 iP,iC;attribute vec2 iR;varying vec2 u;varying vec4 c;varying vec2 r;void main(){u=position.xy*2.;c=iC;r=iR;vec4 m=modelViewMatrix*vec4(iP.xyz,1.);float a=iR.x;m.xy+=mat2(cos(a),-sin(a),sin(a),cos(a))*position.xy*iP.w;gl_Position=projectionMatrix*m;}',
    fragmentShader:'precision highp float;varying vec2 u;varying vec4 c;varying vec2 r;'+TB3_BRUIT+'void main(){float n=no(u*2.3+r.x*9.)*.6+no(u*5.1-r.x*5.)*.4;float al=smoothstep(1.,.12,length(u)+(n-.5)*.95)*c.a;gl_FragColor=vec4(c.rgb*al,al*(1.-r.y));}'}));
  K.fu.frustumCulled=false; K.fu.renderOrder=12; sc.monde.add(K.fu);
  /* l'onde de choc à la surface de l'eau */
  K.on=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{k:{value:1}},vertexShader:'varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 u;uniform float k;void main(){float d=length(u);float a=smoothstep(.72,.93,d)*(1.-smoothstep(.93,1.,d))+.22*(1.-smoothstep(0.,1.,d));a*=pow(1.-k,1.6);gl_FragColor=vec4(vec3(1.5,.62,.18)*a,a);}'})); K.on.rotation.x=-Math.PI/2; K.on.visible=false; K.on.renderOrder=2; sc.scene.add(K.on);
  sc.feu=new THREE.PointLight('#FF9348',0,16,1.5); sc.scene.add(sc.feu);
}
function tb3Fume(sc,p){ if(sc.lent) return; if(sc.fume.length>=sc.nFume) sc.fume.shift(); p.t=0; p.r=Math.random()*6.28; p.w=(Math.random()-.5)*1.4; sc.fume.push(p); }
function tb3Alea(a,b){ return a+Math.random()*(b-a); }
/* BOUM */
function tb3Boum(sc,c){
  var g=c.G.position, y=g.y+TB3_S, hp=sc.hp, L=sc.lent, i, a, k; tb3Casser(sc,c,true);
  if(L) return;
  var coul=new THREE.Color(sc.neuf?n3Franc(c.j.c):c.j.c), chaud=new THREE.Color('#FF6A1E'), lum=new THREE.Color('#FFD27A');
  for(i=0;i<sc.nEclats*.8;i++){ if(sc.eclats.length>=sc.nEclats) sc.eclats.shift(); a=Math.random()*6.283; var h=Math.random()*hp, f=tb3Alea(1.6,5.4); 
    sc.eclats.push({p:new THREE.Vector3(g.x+Math.cos(a)*TB3_R,y+h,g.z+Math.sin(a)*TB3_R),v:new THREE.Vector3(Math.cos(a)*f,tb3Alea(1.4,6.2)+h*.8,Math.sin(a)*f*.75+.3),r:new THREE.Euler(Math.random()*6,Math.random()*6,0),w:new THREE.Vector3(tb3Alea(-15,15),tb3Alea(-15,15),tb3Alea(-15,15)),s:tb3Alea(.1,.34)}); }
  for(i=0;i<sc.nGouttes*.85;i++){ if(sc.gouttes.length>=sc.nGouttes) sc.gouttes.shift(); a=Math.random()*6.283; k=Math.random(); var et=i%3===0, vf=et?tb3Alea(5,10):tb3Alea(1.2,4.6);
    sc.gouttes.push({p:new THREE.Vector3(g.x+Math.cos(a)*.3*k,y+Math.random()*hp,g.z+Math.sin(a)*.3*k),v:new THREE.Vector3(Math.cos(a)*vf,et?tb3Alea(1,8):tb3Alea(2.4,8.2),Math.sin(a)*vf*.8+.2),s:et?tb3Alea(.012,.024):tb3Alea(.03,.095),
      c:(et?lum:(i%5<2?coul:chaud)).clone().multiplyScalar(et?2.4:(i%5<2?1.1:1.35)),vie:et?tb3Alea(.35,.95):9,t:0,g:et?5:10.5}); }
  for(i=0;i<Math.min(16,sc.nFume*.36);i++){ a=Math.random()*6.283; k=tb3Alea(.4,2.3); tb3Fume(sc,{x:g.x+Math.cos(a)*.2,y:y+tb3Alea(.1,hp),z:g.z+.25+Math.sin(a)*.2,vx:Math.cos(a)*k,vy:tb3Alea(.4,2.6),vz:Math.sin(a)*k*.6,s0:.5,s1:tb3Alea(1.5,2.7),vie:tb3Alea(.5,1.0),a:.78,c0:[1.7,.66,.1],c1:[.5,.05,.008],add:.4}); }
  for(i=0;i<Math.min(16,sc.nFume*.3);i++){ a=Math.random()*6.283; k=tb3Alea(.2,1.3); tb3Fume(sc,{x:g.x+Math.cos(a)*.3,y:y+tb3Alea(.2,hp+.2),z:g.z+Math.sin(a)*.3-.1,vx:Math.cos(a)*k,vy:tb3Alea(.7,1.7),vz:Math.sin(a)*k*.5,s0:.6,s1:tb3Alea(1.7,2.9),vie:tb3Alea(1.5,2.7),a:.88,c0:[.24,.055,.02],c1:[.035,.032,.05],add:0}); }
  /* le couvercle part en vrille */
  sc.projectiles.push({m:c.coiffe,c:c,v:new THREE.Vector3((g.x>0?-1:1)*tb3Alea(.5,1.3),tb3Alea(7.4,8.6),tb3Alea(.7,1.3)),w:new THREE.Vector3(tb3Alea(5,9),tb3Alea(-3,3),tb3Alea(-6,6))});
  c.coiffe.position.set(g.x,y+hp,g.z); sc.monde.add(c.coiffe); c.coiffe.visible=true;
  /* lumière, onde de choc, secousse, et un battement de ralenti */
  sc.boum={p:new THREE.Vector3(g.x,y+hp*.5,g.z),t:0}; sc.secousse=1; sc.ralenti=.34; tb3Impact(sc,g.x,g.z,2.2);
  sc.kP.on.position.set(g.x,.03,g.z); sc.coqE.peur=1; tb3Son('boum');
  Object.keys(sc.cols).forEach(function(q){ var o=sc.cols[q]; if(o===c) return; var dx=o.G.position.x-g.x, dz=o.G.position.z-g.z, d=Math.sqrt(dx*dx+dz*dz), z=1/(.7+d*.45); o.recV-=(dx>=0?1:-1)*1.15*z; o.tvx+=(dx>=0?1:-1)*3.2*z; o.tvz+=1.4*z; o.ag=1; });
  tb3Envol(sc,c,'Éliminé','#FF7A66',1.2,.1);
}
/* la colonne passe à l'état cassé (avec ou sans spectacle) */
function tb3Casser(sc,c,neuf){ c.mort=true; tb3Face(c); c.crise=0; c.J.visible=false; c.reste.visible=true; c.braise=neuf&&!sc.lent?1:0; if(!neuf||sc.lent) c.coiffe.visible=false; c.niv=0; c.nivV=0; c.matB.color.setRGB(.03,.02,.03); }
function tb3Reparer(sc,c){ if(c.neuf) n3PerduStop(sc,c); c.mort=false; c.debout=false; c.crise=0; c.braise=0; sc.projectiles=sc.projectiles.filter(function(p){ return p.c!==c; }); c.J.add(c.coiffe); c.coiffe.visible=true; c.coiffe.position.set(0,sc.hp,0); c.coiffe.rotation.set(0,0,0); c.J.visible=true; c.reste.visible=false; c.niv=0; }
function tb3PasParticules(sc,dt){
  var K=sc.kP, M=sc.m4, Q=sc.q, V=sc.v3, U=sc.un, n=0, haut=sc.haut||(sc.haut=new THREE.Vector3(0,1,0));
  if(sc.eclats.length||K.ec.count){
    sc.eclats=sc.eclats.filter(function(p){ p.v.y-=9.8*dt; p.v.x*=1-.25*dt; p.v.z*=1-.25*dt; p.p.addScaledVector(p.v,dt); p.r.x+=p.w.x*dt; p.r.y+=p.w.y*dt; p.r.z+=p.w.z*dt; if(p.p.y<0){ if(p.s>.24) tb3Impact(sc,p.p.x,p.p.z,.3); return false; } return true; });
    sc.eclats.forEach(function(p){ K.ec.setMatrixAt(n++,M.compose(p.p,Q.setFromEuler(p.r),U.set(p.s,p.s,p.s))); }); K.ec.count=n; K.ec.instanceMatrix.needsUpdate=true; }
  n=0; if(sc.gouttes.length||K.go.count){
    sc.gouttes=sc.gouttes.filter(function(p){ p.t+=dt; p.v.y-=p.g*dt; p.p.addScaledVector(p.v,dt); if(p.t>p.vie) return false; if(p.p.y<0){ if(p.s>.082) tb3Impact(sc,p.p.x,p.p.z,.22); return false; } return true; });
    sc.gouttes.forEach(function(p){ var v=p.v.length(), s=p.s*(p.vie<5?1-p.t/p.vie:1); Q.setFromUnitVectors(haut,V.copy(p.v).divideScalar(v||1)); K.go.setColorAt(n,p.c); K.go.setMatrixAt(n++,M.compose(p.p,Q,U.set(s,s*(1+v*(p.vie<5?.9:.16)),s))); });
    K.go.count=n; K.go.instanceMatrix.needsUpdate=true; if(K.go.instanceColor) K.go.instanceColor.needsUpdate=true; }
  if(sc.fume.length||K.fg.instanceCount){
    sc.fume=sc.fume.filter(function(p){ p.t+=dt; return p.t<p.vie; }); n=0;
    sc.fume.forEach(function(p){ var k=p.t/p.vie, fr=Math.exp(-dt*(p.add?2.6:1)); p.vx*=fr; p.vz*=fr; p.vy*=Math.exp(-dt*.5); p.x+=p.vx*dt; p.y+=p.vy*dt; p.z+=p.vz*dt; p.r+=p.w*dt; var e=1-Math.pow(1-k,2.4), i;
      K.iP.setXYZW(n,p.x,p.y,p.z,p.s0+(p.s1-p.s0)*e); var al=p.a*Math.min(1,k*9)*Math.pow(1-k,p.add?1.1:1.35); K.iC.setXYZW(n,p.c0[0]+(p.c1[0]-p.c0[0])*e,p.c0[1]+(p.c1[1]-p.c0[1])*e,p.c0[2]+(p.c1[2]-p.c0[2])*e,al); K.iR.setXY(n,p.r,p.add); n++; });
    K.fg.instanceCount=n; K.iP.needsUpdate=K.iC.needsUpdate=K.iR.needsUpdate=true; }
  sc.projectiles=sc.projectiles.filter(function(o){ var m=o.m; o.v.y-=9.8*dt; m.position.addScaledVector(o.v,dt); m.rotation.x+=o.w.x*dt; m.rotation.y+=o.w.y*dt; m.rotation.z+=o.w.z*dt;
    if(sc.terre){ if(m.position.y<.10&&o.v.y<0){ m.position.y=.10; o.n=(o.n||0)+1; if(o.n<3) n3Mottes(sc,m.position.x,m.position.z,1.2/o.n); o.v.y*=-.38; o.v.x*=.55; o.v.z*=.55; o.w.multiplyScalar(.45); m.rotation.x*=.4; m.rotation.z*=.4; if(o.n>3){ m.rotation.x=m.rotation.z=0; m.position.y=.06; return false; } } return true; }
    if(m.position.y<-.1&&!o.eau){ o.eau=true; tb3Impact(sc,m.position.x,m.position.z,1.5); for(var i=0;i<14;i++){ if(sc.gouttes.length>=sc.nGouttes) sc.gouttes.shift(); var a=Math.random()*6.28; sc.gouttes.push({p:new THREE.Vector3(m.position.x+Math.cos(a)*.4,.05,m.position.z+Math.sin(a)*.4),v:new THREE.Vector3(Math.cos(a)*tb3Alea(.6,1.6),tb3Alea(2,4.6),Math.sin(a)*tb3Alea(.6,1.6)),s:tb3Alea(.02,.05),c:new THREE.Color(.55,.68,.95),vie:9,t:0,g:9.8}); } }
    if(m.position.y<-1.6){ m.visible=false; if(m.parent) m.parent.remove(m); return false; } return true; });
  var B=sc.boum; if(B){ B.t+=dt; sc.feu.position.copy(B.p); sc.feu.position.z+=.9; sc.feu.intensity=B.t<1.5?40*Math.pow(1-B.t/1.5,2.6):0; var k=Math.min(1,B.t/1.15), z=1-Math.pow(1-k,2.6); K.on.visible=k<1; K.on.scale.setScalar(.4+z*7.5); K.on.material.uniforms.k.value=k; if(B.t>2.2) sc.boum=null; }
}
/* le son sort une seule fois, de l'appareil choisi comme haut-parleur */
function tb3Son(nom){ var i; try{ if(typeof sonAilleurs==='function'&&sonAilleurs()) return; if(typeof sonOk!=='undefined'&&!sonOk) return; reveillerAudio(); if(!audio) return;
  if(nom==='boum'){ souffle(1.25,.34); souffle(.18,.3); glisse(170,28,1.05,'sine',.5); glisse(92,24,.75,'triangle',.34,.02); [2100,3100,2600,3900].forEach(function(f,i){ note(f,.16,'triangle',.035,.05+i*.055); }); vibrer([0,120,40,60]); }
  else if(nom==='crise'){ glisse(130,760,1.22,'sawtooth',.045); for(i=0;i<9;i++) note(240+i*62,.07,'square',.022,i*i*.0017+i*.115); }
  else if(nom==='monte'){ glisse(210,470,.55,'sine',.045); }
  else if(nom==='crise2'){ glisse(150,430,.8,'triangle',.05); }
  else if(nom==='sifflet1'||nom==='sifflet2'){ var n=nom==='sifflet1'?9:24; for(i=0;i<n;i++){ note(2480+(i%2)*210,.034,'square',.016,i*.026); note(2510+(i%2)*190,.034,'triangle',.06,i*.026); } souffle(n*.026,.03); }
  else if(nom==='carton'){ souffle(.34,.07); glisse(420,980,.30,'sine',.03); }
  else if(nom==='claque'){ souffle(.09,.34); note(172,.13,'triangle',.34); note(88,.22,'sine',.34,.01); vibrer([0,50]); }
  else if(nom==='tir'){ note(98,.17,'sine',.5); souffle(.07,.30); glisse(900,240,.52,'sine',.02,.05); }
  else if(nom==='rebond'){ note(118,.10,'sine',.20); souffle(.05,.06); }
  else if(nom==='aileron'){ [0,.17,.60,.77,1.12,1.27].forEach(function(d,i){ note(i%2?46:52,.17,'sine',.42,d); }); souffle(1.5,.045); }
  else if(nom==='croc'){ souffle(.10,.40); [0,.04,.085,.13].forEach(function(d,i){ note(760-i*140,.045,'square',.07,d); }); glisse(230,46,.34,'sawtooth',.16); [2100,3100,2600].forEach(function(f,i){ note(f,.14,'triangle',.035,.06+i*.05); }); vibrer([0,90,30,50]); }
  else if(nom==='plouf'){ souffle(.75,.24); glisse(260,52,.34,'sine',.20); }
  else if(nom==='vague'){ souffle(2.5,.13); glisse(34,64,2.1,'sine',.34); }
  else if(nom==='fracas'){ souffle(1.9,.44); souffle(.35,.30); glisse(128,28,1.1,'sine',.46); vibrer([0,160,40,90]); } }catch(e){} }

/* ============================================================
   LA SCÈNE
   ============================================================ */
function tb3Base(boite,ancien){
  var neuf=!ancien&&n3Pret()?n3Toile():null;
  var canvas=neuf?neuf.canvas:document.createElement('canvas'); canvas.className='tb3-c neuf'; setTimeout(function(){ if(canvas.className==='tb3-c neuf') canvas.className='tb3-c'; },1000); canvas.setAttribute('aria-hidden','true'); if(!neuf) boite.appendChild(canvas);
  var r=neuf?neuf.r:new THREE.WebGLRenderer({canvas:canvas,antialias:false,alpha:false,powerPreference:'high-performance'});
  r.outputColorSpace=THREE.SRGBColorSpace; r.toneMapping=THREE.NoToneMapping;
  r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate=false; r.autoClear=false;
  var petit=Math.min(screen.width,screen.height)<700||matchMedia('(pointer:coarse)').matches;
  var sc={canvas:canvas,r:r,scene:new THREE.Scene(),cam:new THREE.PerspectiveCamera(30,1,.1,700),monde:new THREE.Group(),theme:themeApp(),
    cols:{},ordre:[],file:[],temps:0,aube:0,aubeV:0,lent:t3ralenti(),q:neuf?n3Niveau(petit):petit?2:3,secousse:0,hp:1.9,rangs:1,vue:null,
    libre:{x:0,y:0,w:1,h:1},prochBoum:0,ralenti:0,yaw:0,pit:0,zoom:1,main:0,focus:null,cartes:[],conf:null,cad:{n:0,s:0},actif:0,
    m4:new THREE.Matrix4(),e:new THREE.Euler(),v3:new THREE.Vector3(),un:new THREE.Vector3(),ray:new THREE.Raycaster()};
  sc.quat=new THREE.Quaternion(); sc.qual=sc.q; sc.q=sc.quat;
  sc.scene.add(sc.monde);
  sc.boite=boite; if(neuf){ sc.toile=neuf; return n3Base(sc); }
  tb3Ciel(sc); tb3Mer(sc); tb3Studio(sc);
  sc.scene.add(new THREE.HemisphereLight('#DDE4FF','#1A1420',.55));
  sc.cle=new THREE.DirectionalLight('#FFF3DF',2.1); sc.cle.position.set(-4.5,8,9); sc.cle.castShadow=true; sc.cle.shadow.mapSize.set(1536,1536); sc.cle.shadow.bias=-.0006; sc.cle.shadow.normalBias=.02;
  sc.scene.add(sc.cle); sc.scene.add(sc.cle.target);
  sc.contre=new THREE.DirectionalLight(tb3pal().sol,0); sc.contre.position.set(3,2.4,-10); sc.scene.add(sc.contre);
  tb3Particules(sc); tb3Projecteur(sc);
  sc.coq=tb3Coq(); tb3Compacter(sc.coq,sc.coq.barb); sc.coq.visible=false; sc.coqE={vol:0,de:null,t:1,id:null,chant:0,y:0}; sc.monde.add(sc.coq);
  /* le rendu : reflet, image, halo, composition */
  sc.post=tb3Post(sc);
  return sc;
}
function tb3Creer(boite){
  try{ mn3Liberer(); }catch(e){}   /* une seule grande scène à la fois */
  /* la nouvelle 3D a sa propre boîte : la page peut être redessinée autour */
  var beau=n3TablePrete(); tb3Mesures(beau); if(beau){ var hd=document.createElement('div'); hd.className='n3-hote'; boite.appendChild(hd); boite=hd; }
  N3.pourTable=true; var sc; try{ sc=tb3Base(boite,!beau); } finally{ N3.pourTable=false; } var canvas=sc.canvas; if(sc.neuf){ sc.hp=N3.info.table.hv; sc.coq.scale.setScalar(1.42); n3Prendre(sc,'tb3-c'); setTimeout(function(){ if(!sc.fini) n3PerduVenir(sc); },1600); }
  tb3Geometries(sc);
  tb3Gestes(sc);
  try{ sc.obs=new ResizeObserver(function(){ sc.cadreSale=true; }); sc.obs.observe(sc.neuf?sc.boite:canvas); }catch(e){}
  /* quand la vraie police arrive, on retaille les chiffres avec elle */
  try{ Promise.all([document.fonts.load('800 80px "Bricolage Grotesque"','0123456789'),document.fonts.load('700 40px "Atkinson Hyperlegible"')]).then(function(){
    if(sc.fini) return; Object.keys(TB3_GL).forEach(function(k){ TB3_GL[k].g.dispose(); delete TB3_GL[k]; });
    Object.keys(sc.cols).forEach(function(k){ var c=sc.cols[k], n=c.affiche; c.affiche=null; tb3Nombre(c,n); tb3Face(c); }); sc.cadreSale=true; }); }catch(e){}
  tb3Boucle(sc);
  return sc;
}
function tb3Geometries(sc){
  if(sc.neuf){ sc.geo={liquide:tb3GeoLiquide(TB3_RL),moignon:tb3GeoMoignon(TB3_R),braise:new THREE.CircleGeometry(TB3_R-.05,36)}; return; }
  sc.geo={corps:tb3Boite(TB3_L,TB3_H,TB3_P,.1),pilier:new THREE.BoxGeometry(TB3_L-.26,1,TB3_P-.22),bande:tb3Boite(TB3_L+.05,.045,TB3_P+.05,.02),dalle:tb3Boite(TB3_L+.06,.065,TB3_P+.06,.03),
    tube:new THREE.CylinderGeometry(TB3_R,TB3_R,sc.hp,48,1,true,Math.PI),liquide:tb3GeoLiquide(TB3_RL),moignon:tb3GeoMoignon(TB3_R),braise:new THREE.CircleGeometry(TB3_R-.04,36),
    collier:new THREE.TorusGeometry(TB3_R+.015,.045,12,48),anneau:new THREE.TorusGeometry(TB3_R+.045,.032,12,48),coiffe:new THREE.CylinderGeometry(TB3_R-.04,TB3_R+.05,TB3_COIF,44),soupape:new THREE.SphereGeometry(.12,20,12,0,Math.PI*2,0,Math.PI/2),grad:new THREE.PlaneGeometry(.45,sc.hp*768/720)};
}
var TB3_PLEIN='varying vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
function tb3Post(sc){
  var g2=sc.r.capabilities.isWebGL2, ty=g2?THREE.HalfFloatType:THREE.UnsignedByteType, o={type:ty,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,colorSpace:THREE.LinearSRGBColorSpace};
  var P={im:new THREE.WebGLRenderTarget(4,4,Object.assign({samples:g2?4:0},o)),ref:new THREE.WebGLRenderTarget(4,4,o),a:new THREE.WebGLRenderTarget(4,4,Object.assign({depthBuffer:false},o)),b:new THREE.WebGLRenderTarget(4,4,Object.assign({depthBuffer:false},o)),
    cam:new THREE.OrthographicCamera(-1,1,1,-1,0,1),sc:new THREE.Scene()};
  P.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)); P.quad.frustumCulled=false; P.sc.add(P.quad);
  P.flou=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:{value:null},d:{value:new THREE.Vector2()},s:{value:0}},vertexShader:TB3_PLEIN,
    fragmentShader:'precision highp float;uniform sampler2D t;uniform vec2 d;uniform float s;varying vec2 vU;vec3 l(vec2 u){vec3 c=min(texture2D(t,u).rgb,vec3(6.));if(s>0.){float m=max(c.r,max(c.g,c.b));c*=smoothstep(s,s+.7,m);}return c;}'
      +'void main(){vec3 c=l(vU)*.227;c+=(l(vU+d*1.385)+l(vU-d*1.385))*.316;c+=(l(vU+d*3.231)+l(vU-d*3.231))*.0703;gl_FragColor=vec4(c,1.);}'});
  P.fin=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{i:{value:null},h:{value:null},f:{value:0},e:{value:0},ep:{value:new THREE.Vector3(.5,.5,1)},er:{value:new THREE.Vector2(0,0)}},vertexShader:TB3_PLEIN,
    fragmentShader:'precision highp float;uniform sampler2D i,h;uniform float f,e;uniform vec3 ep;uniform vec2 er;varying vec2 vU;void main(){vec2 u=vU;vec2 dv=(vU-ep.xy)*vec2(ep.z,1.);float ds=length(dv);if(er.y>0.){float w=exp(-pow((ds-er.x)*11.,2.))*er.y;u-=dv/(ds+.001)*vec2(1./ep.z,1.)*w*.045;}vec3 c=texture2D(i,u).rgb;if(f>0.)c+=texture2D(h,u).rgb*f;vec2 q=vU-.5;c*=1.-dot(q,q)*.62;c+=e*vec3(1.,.5,.16)*(exp(-ds*ds*16.)*1.1+.045);c*=1.28;c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'});
  return P;
}
function tb3Tailles(sc){
  var w=Math.max(2,sc.canvas.clientWidth), h=Math.max(2,sc.canvas.clientHeight), q=sc.qual;
  var d=sc.neuf?n3Net(q):Math.min(window.devicePixelRatio||1,[1,1.25,1.6,2][q]);
  var cl=[w,h,d,q].join(); if(sc.w===w&&sc.h===h&&sc.d===d&&(!sc.neuf||sc.toile.taille===cl)) return false; if(sc.neuf) sc.toile.taille=cl;
  sc.w=w; sc.h=h; sc.d=d; sc.r.setPixelRatio(d); sc.r.setSize(w,h,false);
  var W=Math.round(w*d), H=Math.round(h*d), P=sc.post, k=(sc.neuf?[.24,.30,.40,.50]:[.3,.36,.5,.6])[q]; if(sc.neuf){ var ms=q>1?4:2; if(P.im.samples!==ms){ P.im.samples=ms; P.im.dispose(); } }
  P.im.setSize(W,H); P.ref.setSize(Math.round(W*k),Math.round(H*k)); P.a.setSize(W>>2,H>>2); P.b.setSize(W>>2,H>>2);
  sc.uMer.res.value.set(W,H); sc.cam.aspect=w/h; return true;
}

/* ---------- la place de chacun, et la caméra qui cadre tout le monde ---------- */
function tb3Rangees(n,FW,FH){
  var best=1, bs=0; for(var r=1;r<=Math.min(4,n);r++){ var c=Math.ceil(n/r), s=Math.min(FW/(c*TB3_PAS+.3),FH/(((r>1?4.35:4.75)+(r-1)*3.25)*TB3_E)); if(s>bs*1.04){ bs=s; best=r; } } return best;
}
function tb3Place(sc,i){
  var n=sc.ordre.length, r=sc.rangs, c=Math.ceil(n/r), li=Math.floor(i/c), dans=li<r-1?c:n-c*(r-1), k=i-li*c, x=(k-(dans-1)/2)*TB3_PAS;
  var u=x/TB3_PAS;
  /* la première rangée (les premiers) est derrière et en hauteur ; une seule rangée fait un arc */
  if(sc.neuf) return r===1?{x:x,y:.42,z:.40-.05*x*x,ry:-x*.030}:{x:x,y:.42+(r-1-li)*3.98,z:-(r-1-li)*2.66,ry:-x*.022};
  return r===1?{x:x*.985,y:.22,z:u*u*.13,ry:-u*.075}:{x:x,y:.22+(r-1-li)*2.86,z:-(r-1-li)*2.1,ry:-u*.05};
}
function tb3Cadrer(sc){
  tb3Tailles(sc);
  var tb=document.getElementById('tb'), R=sc.canvas.getBoundingClientRect(), L={x:0,y:0,w:R.width,h:R.height};
  if(tb){
    var haut=0, bas=R.height, dr=R.width, ga=0;
    tb.querySelectorAll('[data-tb3-haut]').forEach(function(e){ var q=e.getBoundingClientRect(); if(q.height) haut=Math.max(haut,q.bottom-R.top); });
    tb.querySelectorAll('[data-tb3-bas]').forEach(function(e){ var q=e.getBoundingClientRect(); if(q.height) bas=Math.min(bas,q.top-R.top); });
    var cote=tb.querySelector('[data-tb3-cote]'); if(cote){ var q=cote.getBoundingClientRect(); if(q.width){ if(q.left-R.left>R.width*.5) dr=q.left-R.left; else haut=Math.max(haut,q.bottom-R.top); } }
    /* l'arbitre est à gauche : la scène se met à côté (écran large) ou au-dessus (téléphone debout) */
    var at=document.getElementById('arb-tb'); if(at){ q=at.getBoundingClientRect(); if(q.width){ if(R.width>R.height) ga=q.right-R.left+6; else bas=Math.min(bas,q.top-R.top); } }
    L={x:ga,y:haut,w:Math.max(160,dr-ga),h:Math.max(120,bas-haut)};
  }
  sc.libre=L;
  var n=Math.max(1,sc.ordre.length), r=tb3Rangees(n,L.w,L.h);
  var hp=sc.neuf?(r>1?1.24:N3.info.table.hv):r>1?1.18:1.55; if(sc.neuf) n3Cadre(sc,R.width/R.height,'table');
  if(Math.abs(hp-sc.hp)>.01){ sc.hp=hp; tb3Regeo(sc); }
  if(r!==sc.rangs){ sc.rangs=r; sc.ordre.forEach(function(id,i){ var c=sc.cols[id]; if(c){ var p=tb3Place(sc,i); c.G.position.set(p.x,p.y,p.z); c.G.rotation.y=p.ry; c.dep=null; } }); }
  /* les coins de ce qu'il faut voir */
  var pts=[]; for(var i=0;i<n;i++){ var p=tb3Place(sc,i); [-1,1].forEach(function(s){ (sc.neuf?[-.30,TB3_S+sc.hp+TB3_COIF+(i===0?1.82:.36)]:[-.18,TB3_S+sc.hp+TB3_COIF+(i===0?1.3:.12)]).forEach(function(y){ pts.push(new THREE.Vector3(p.x+s*(TB3_L/2+.12),p.y+y,p.z+TB3_P/2)); }); }); }
  sc.base=tb3Viser(sc,pts,sc.neuf?(r>1?.10:.030):r>1?.2:.155,1); sc.pts=pts; sc.demi=sc.base.d*Math.tan(sc.cam.fov*Math.PI/360)*sc.cam.aspect;
  if(!sc.vue) sc.vue=Object.assign({},sc.base,{d:sc.base.d*(sc.lent?1:1.55),pit:sc.base.pit+(sc.lent?0:.3)});
  var s=sc.cle.shadow.camera, e=Math.max(6,Math.ceil(n/r)*1.5+1)*TB3_E; s.left=-e; s.right=e; s.top=7+r; s.bottom=-5; s.near=1; s.far=30; s.updateProjectionMatrix();
}
function tb3Regeo(sc){
  if(sc.neuf){ Object.keys(sc.cols).forEach(function(k){ n3Hauteur(sc,sc.cols[k]); }); return; }
  sc.geo.tube.dispose(); sc.geo.grad.dispose(); var nv=new THREE.CylinderGeometry(TB3_R,TB3_R,sc.hp,48,1,true,Math.PI); sc.geo.tube=nv; sc.geo.grad=new THREE.PlaneGeometry(.45,sc.hp*768/720);
  Object.keys(sc.cols).forEach(function(k){ var c=sc.cols[k], K=sc.geo; c.tube.geometry=K.tube; c.tube.position.y=sc.hp/2; c.grad.geometry=K.grad; c.grad.position.y=sc.hp/2; if(!c.mort) c.coiffe.position.y=sc.hp; });
}
/* distance et décalage pour que ces points remplissent la zone libre */
function tb3Viser(sc,pts,pit,marge){
  var c=new THREE.Vector3(), b=new THREE.Box3().setFromPoints(pts); b.getCenter(c);
  var f=(sc.h/2)/Math.tan(sc.cam.fov*Math.PI/360), L=sc.libre, cp=Math.cos(pit), sp=Math.sin(pit), res=null;
  function essai(d){ var x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
    pts.forEach(function(p){ var x=p.x-c.x,y=p.y-c.y,z=p.z-c.z, pr=d-(y*sp+z*cp), py=y*cp-z*sp; if(pr<.5) pr=.5; var X=x/pr*f,Y=py/pr*f; x0=Math.min(x0,X);x1=Math.max(x1,X);y0=Math.min(y0,Y);y1=Math.max(y1,Y); });
    return {ok:(x1-x0)<=L.w*.965*marge&&(y1-y0)<=L.h*.965*marge,mx:(x0+x1)/2,my:(y0+y1)/2}; }
  var a=1,z=160; for(var i=0;i<26;i++){ var m=(a+z)/2; res=essai(m); if(res.ok) z=m; else a=m; } res=essai(z);
  return {x:c.x,y:c.y,z:c.z,d:z,pit:pit,yaw:0,ox:sc.w/2+res.mx-(L.x+L.w/2),oy:sc.h/2-res.my-(L.y+L.h/2)};
}

/* ---------- les nouvelles données : on compare, on anime ---------- */
function tb3A(sc,dt,f){ sc.file.push({t:sc.temps+dt,f:f}); }
function tb3Maj(sc,data){
  var neuf=sc.pid!==data.id, L=sc.lent;
  if(neuf){
    Object.keys(sc.cols).forEach(function(k){ tb3Oter(sc,sc.cols[k]); }); sc.cols={}; sc.file=[]; sc.pid=data.id; sc.focus=null; sc.vue=null; sc.rangs=0; sc.coqE.id=null; sc.coq.visible=false; sc.pvVus=null; tb3Confettis(sc,false); sc.gagnant=null; sc.fiche=null; sc.finT=0; sc.prochBoum=0; if(sc.perdus) sc.perdus.slice().forEach(function(o){ n3PerduFinir(sc,o); }); sc.perduF=[]; sc.perduT=0;
  }
  sc.data=data;
  var dans={}; data.js.forEach(function(j){ dans[j.id]=1; }); Object.keys(sc.cols).forEach(function(k){ if(!dans[k]){ tb3Oter(sc,sc.cols[k]); delete sc.cols[k]; } });
  var avant=sc.ordre.slice(), voulu=data.js.map(function(j){ return j.id; });
  if(neuf||avant.length!==voulu.length){ sc.ordre=voulu.slice(); }
  data.js.forEach(function(j){ if(!sc.cols[j.id]){ var c=sc.cols[j.id]=tb3Colonne(sc,j,data.lim); c.sc=sc; c.vise=0; c.promis=0; c.duree=1; c.tc=1; c.depart=0; c.neuve=true; } });
  tb3Cadrer(sc);
  if(neuf||avant.length!==voulu.length) sc.ordre.forEach(function(id,i){ var c=sc.cols[id], p=tb3Place(sc,i); c.G.position.set(p.x,p.y,p.z); c.G.rotation.y=p.ry; c.dep=null; c.px=p.x; c.pz=p.z; c.vx=c.vz=0; });
  /* ceux qui viennent de tomber : il faut laisser le temps à chaque explosion */
  var morts=neuf?0:data.js.filter(function(j){ var c=sc.cols[j.id]; return j.h&&!c.mort&&!c.neuve; }).length;
  if(morts){ sc.perduK=n3PerduChoix(sc,data,morts); sc.perduN=morts; }
  /* les scores qui bougent, du plus petit au plus gros : le suspense à la fin */
  var ch=data.js.filter(function(j){ var c=sc.cols[j.id]; return c.promis!==j.t||c.neuve; }).map(function(j){ return {j:j,d:j.t-sc.cols[j.id].promis}; }).sort(function(a,b){ return a.d-b.d; });
  var t=neuf?(L?0:.55):.1, manche=!neuf&&sc.man!==undefined&&data.man===sc.man+1; sc.man=data.man;
  ch.forEach(function(x){
    var c=sc.cols[x.j.id], j=x.j, neuve=c.neuve; c.neuve=false; c.promis=j.t;
    if(neuve&&j.h){ c.aff=c.vise=j.t; c.tc=c.duree; tb3Statut(sc,c,true); return; }
    tb3A(sc,t,function(){ if(!neuve&&c.vise===c.promis){ tb3Statut(sc,c); return; }   /* un passage plus récent s'en est déjà chargé */
      var d=tb3Vers(sc,c,c.promis,L); c.pulse=1; if(!neuve&&d>0) tb3Son('monte');
      if(!neuve&&!L){ var b=d>0?'+'+d:(d<0?'\u2212'+(-d):'0'); tb3Envol(sc,c,b,d>0?(d>=20?'#FF7A66':'#FFE3B0'):'#7FE3C6',1); }
      tb3A(sc,c.duree,function(){ tb3Statut(sc,c); }); });
    t+=neuf?.12:(L?0:.42);
  });
  /* ceux qui n'ont rien pris : la manche gagnée se voit aussi */
  if(manche&&!L) data.js.forEach(function(j){ var c=sc.cols[j.id]; if(!ch.some(function(x){ return x.j.id===j.id; })&&!j.h&&j.m[j.m.length-1]===0&&!(data.coq&&data.coq.ok&&data.coq.id===j.id)) tb3A(sc,.05,function(){ c.pulse=1.4; tb3Envol(sc,c,'0','#7FE3C6',1.1); }); });
  data.js.forEach(function(j){ var c=sc.cols[j.id]; c.j=j; c.lim=data.lim; if(!ch.some(function(x){ return x.j.id===j.id; })&&c.vise===j.t&&c.tc>=c.duree) tb3Statut(sc,c); });
  var fin=t+(ch.length?(L?0:1.5):0)+(morts&&!L?(sc.perduK?n3PerduDuree(sc.perduK,morts):2.6+(morts-1)*1.05):0), reste=Math.max(0,(sc.finT||0)-sc.temps);
  if(ch.length){ fin=Math.max(fin,reste); sc.finT=sc.temps+fin; } else fin=reste;
  if(manche&&data.coq&&sc.cols[data.coq.id]) tb3A(sc,data.coq.ok?.05:(morts?1:t+.7),function(){ tb3Envol(sc,sc.cols[data.coq.id],data.coq.ok?'Coq réussi':'Coq raté',data.coq.ok?'#FFD36B':'#FF7A66',1.25); if(!data.coq.ok&&!L) sc.secousse=Math.max(sc.secousse,.25); });
  if(!neuf) tb3A(sc,fin,function(){ tb3Ordonner(sc); });
  tb3A(sc,fin?fin+(neuf?-.4:.5):0,function(){ tb3Percher(sc); });
  if(data.fait) tb3A(sc,fin+(neuf?.2:1.6),function(){ tb3Victoire(sc); }); else { sc.gagnant=null; tb3Confettis(sc,false); }
  /* le jour se lève avec le danger */
  var mx=0, nh=0; data.js.forEach(function(j){ if(j.h) nh++; else mx=Math.max(mx,j.t/data.lim); });
  sc.aubeV=data.fait?1:Math.max(.14,Math.min(.92,.14+mx*.56+nh/Math.max(1,data.js.length-1)*.34)); if(sc.neuf) sc.aubeV=.40+.56*sc.aubeV; if(neuf) sc.aube=L?sc.aubeV:Math.max(0,sc.aubeV-.25);
  /* les pouvoirs qui viennent d'arriver */
  var cles=data.pv.map(function(p){ return p.k; });
  if(sc.pvVus){ var nv=data.pv.filter(function(p){ return sc.pvVus.indexOf(p.k)<0; }).slice(0,5); if(nv.length) tb3A(sc,fin?fin+1.5:.2,function(){ tb3Reveler(sc,nv); }); }
  else if(data.pv.length) tb3A(sc,L?.2:2.4,function(){ tb3Reveler(sc,data.pv.slice(0,5)); });
  sc.pvVus=cles; sc.actif=Math.max(sc.actif,sc.temps+fin+6); tb3FicheMaj(sc); tb3Suspense(sc); n3LumiereMaj(sc,data,neuf);
}
function tb3Oter(sc,c){ sc.monde.remove(c.G); if(c.coiffe.parent) c.coiffe.parent.remove(c.coiffe); sc.projectiles=sc.projectiles.filter(function(p){ return p.c!==c; }); [c.matP,c.matL,c.matC,c.matA,c.matV,c.matQ,c.matM,c.matG,c.matR,c.matB,c.face.material,c.halo.material].forEach(function(m){ m.dispose(); }); if(c.texF) c.texF.dispose(); c.face.geometry.dispose(); }
function tb3Statut(sc,c,direct){
  var j=c.j;
  if(j.h&&!c.mort&&!c.crise){
    if(!direct&&c.attente>sc.temps) return;
    if(direct||sc.lent){ tb3Face(c); tb3Casser(sc,c,false); if(sc.perduOk) n3PerduTrace(sc,c); }
    else if(sc.neuf&&sc.perduOk&&sc.perduK){ n3PerduFile(sc,c); return; }
    else { /* plusieurs éliminés d'un coup : chacun son explosion */
      var t=Math.max(sc.temps,sc.prochBoum); sc.prochBoum=t+1.05; c.crise=.0001; c.attente=t; if(t>sc.temps){ c.crise=0; tb3A(sc,t-sc.temps,function(){ if(c.j.h&&!c.mort){ c.crise=.0001; sc.drame=c.id; tb3Face(c); tb3Son('crise'); } }); } else { sc.drame=c.id; tb3Face(c); tb3Son('crise'); }
      sc.actif=Math.max(sc.actif,t+12); return; }
  } else if(!j.h&&(c.mort||c.crise)) tb3Reparer(sc,c);
  if(!c.crise) tb3Face(c);
}
function tb3Ordonner(sc){
  if(!sc.data) return; if((sc.perdus&&sc.perdus.length)||(sc.perduF&&sc.perduF.length)){ tb3A(sc,.35,function(){ tb3Ordonner(sc); }); return; }
  var v=sc.data.js.map(function(j){ return j.id; }), av=sc.ordre.slice(); if(v.join()===av.join()) return;
  sc.ordre=v; v.forEach(function(id,i){ var c=sc.cols[id], p=tb3Place(sc,i), g=c.G.position; if(Math.abs(g.x-p.x)+Math.abs(g.y-p.y)+Math.abs(g.z-p.z)<.02) return;
    var monte=i<av.indexOf(id); if(sc.lent){ g.set(p.x,p.y,p.z); c.G.rotation.y=p.ry; return; }
    c.dep={t:0,d:1.25+Math.abs(i-av.indexOf(id))*.12,a:g.clone(),b:p,ra:c.G.rotation.y,z:monte?1.55:-.95,y:monte?.5:0}; tb3Impact(sc,g.x,g.z,.6); });
}
function tb3Percher(sc){
  var id=null; if(sc.data){ var g=sc.data.js.filter(function(j){ return j.g; })[0]||sc.data.js.filter(function(j){ return !j.h; })[0]; if(g) id=g.id; }
  /* personne n'a encore marqué : le coq attend le premier score */
  if(!id||sc.coqE.id===id) return;
  var E=sc.coqE; E.de=sc.coq.visible?sc.coq.position.clone():null; E.id=id; E.t=0; sc.coq.visible=true;
  if(!E.de){ var c=sc.cols[id].G.position; E.de=new THREE.Vector3(c.x-7,c.y+6,c.z-5); }
  if(sc.lent) E.t=1;
}
function tb3Envol(sc,c,txt,coul,taille,plus){ var s=tb3Bulle(sc,txt,coul,taille); s.userData={t:0,l:s.userData.l,c:c,y:sc.coqE.id===c.id&&sc.coq.visible?TB3_S+sc.hp*.12:TB3_S+sc.hp+.08+(plus||0)}; sc.scene.add(s); (sc.bulles=sc.bulles||[]).push(s); }
function tb3Reveler(sc,pv){
  tb3Ranger(sc,true);
  pv.forEach(function(p,i){ var g=new THREE.Group(), geo=sc.geoCarte||(sc.geoCarte=new THREE.PlaneGeometry(1,1.4));
    var rec=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:tb3TexPouvoir(p),transparent:true,toneMapped:false,depthTest:false})), dos=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:tb3Dos(),transparent:true,toneMapped:false,depthTest:false}));
    dos.rotation.y=Math.PI; g.add(rec); g.add(dos); g.renderOrder=rec.renderOrder=dos.renderOrder=30; g.userData={t:-i*.16,i:i,n:pv.length}; sc.cam.add(g); sc.cartes.push(g); });
  if(!sc.cam.parent) sc.scene.add(sc.cam); sc.actif=sc.temps+8;
}
function tb3Dos(){ if(T3.tex.tbdos) return T3.tex.tbdos; return T3.tex.tbdos=tb3Toile(512,716,function(x,w,h){
  arrondi(x,0,0,w,h,40); x.save(); x.clip(); x.fillStyle='#17203F'; x.fillRect(0,0,w,h); x.strokeStyle='rgba(245,184,65,.5)'; x.lineWidth=3;
  for(var a=0;a<9;a++) for(var b=0;b<12;b++){ x.save(); x.translate(a*64,b*64+6); for(var k=0;k<2;k++){ x.rotate(Math.PI/4); x.strokeRect(-19,-19,38,38); } x.restore(); }
  x.restore(); x.fillStyle='#E8483A'; x.beginPath(); x.arc(w/2,h/2,112,0,7); x.fill(); x.lineWidth=9; x.strokeStyle='#F5B841'; x.stroke(); arrondi(x,16,16,w-32,h-32,30); x.stroke();
  x.textAlign='center'; x.textBaseline='middle'; x.fillStyle='#000'; x.font='130px sans-serif'; x.fillText('\u{1F413}',w/2,h/2+6); }); }
function tb3Ranger(sc,tout){ sc.cartes=sc.cartes.filter(function(g){ if(!tout&&!g.userData.fin) return true; sc.cam.remove(g); g.children[0].material.map.dispose(); g.children.forEach(function(m){ m.material.dispose(); }); return false; }); }
function tb3Victoire(sc){
  var g=sc.data&&sc.data.js.filter(function(j){ return j.g; })[0]; if(!g||sc.gagnant===g.id) return;
  sc.gagnant=g.id; sc.gagneT=sc.temps; sc.coqE.chant=0.01; sc.actif=sc.temps+1e6; if(!sc.lent) tb3Confettis(sc,true); sc.fete=0; if(sc.neuf) n3Fete(sc,g);
  /* l'XP gagnée s'envole de chaque colonne */
  sc.data.js.forEach(function(j,i){ if(j.x) tb3A(sc,2.2+i*1.3,function(){ var c=sc.cols[j.id]; if(c&&sc.gagnant===g.id) tb3Envol(sc,c,'+'+j.x+' XP',j.g?'#FFD36B':'#7FE3C6',1.15); }); });
}
function tb3Confettis(sc,oui){
  if(!oui){ if(sc.feteN) n3FeteStop(sc); if(sc.conf){ sc.monde.remove(sc.conf); sc.conf.geometry.dispose(); sc.conf.material.dispose(); sc.conf=null; } return; }
  if(sc.conf) return; var n=sc.qual>1?170:90, m=new THREE.InstancedMesh(new THREE.PlaneGeometry(.11,.17),new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.5,metalness:.3}),n), c=new THREE.Color(), pal=['#F5B841','#E8483A','#39B89F','#FFF3DC','#7C9BF2'];
  m.frustumCulled=false; m.userData.p=[]; for(var i=0;i<n;i++){ m.setColorAt(i,c.set(pal[i%5])); m.userData.p.push({x:0,y:-9,z:0,vy:0,a:0,w:0,r:Math.random()*2.2}); } sc.conf=m; sc.monde.add(m);
}

/* ============================================================
   UNE IMAGE
   ============================================================ */
function tb3Doux(x){ return x<=0?0:x>=1?1:x*x*(3-2*x); }
/* la lumière du jour glisse vers sc.aubeV (0 : pleine nuit, 1 : soleil levé) */
function tb3PasCiel(sc,dt,T){
  if(sc.neuf) return n3PasCiel(sc,dt,T);
  sc.aube+=(sc.aubeV-sc.aube)*Math.min(1,dt*(sc.lent?9:.7));
  var ele=-.095+Math.pow(sc.aube,1.15)*.2, az=.16, ds=sc.uCiel.dS.value.set(Math.sin(az)*Math.cos(ele),Math.sin(ele),-Math.cos(az)*Math.cos(ele));
  sc.uCiel.t.value=sc.uMer.t.value=T; sc.uCiel.a.value=sc.uMer.a.value=Math.pow(sc.aube,1.35); sc.contre.position.copy(ds).multiplyScalar(12).setY(3); sc.contre.intensity=.25+sc.aube*2.8;
}
function tb3Pas(sc,dt){
  if(sc.ralenti>0){ sc.ralenti-=dt; dt*=.3; }
  sc.temps+=dt; var T=sc.temps, L=sc.lent;
  if(sc.cadreSale){ sc.cadreSale=false; tb3Cadrer(sc); }
  var f=sc.file.filter(function(e){ return e.t<=T; }); if(f.length){ sc.file=sc.file.filter(function(e){ return e.t>T; }); f.sort(function(a,b){ return a.t-b.t; }).forEach(function(e){ try{ e.f(); }catch(x){} }); }
  /* filet de sécurité : quand plus rien n'est en attente, le chiffre affiché est toujours celui de la partie */
  if(!sc.file.length) Object.keys(sc.cols).forEach(function(k){ var c=sc.cols[k]; if(c.vise!==c.j.t){ c.promis=c.j.t; tb3Vers(sc,c,c.j.t,L); tb3A(sc,c.duree,function(){ tb3Statut(sc,c); }); } });
  tb3PasCiel(sc,dt,T);
  Object.keys(sc.cols).forEach(function(k){ tb3PasColonne(sc,sc.cols[k],dt,T); });
  if(sc.neuf){ for(var ip=0;ip<8;ip++){ var kc=sc.cols[sc.ordre[ip]]; sc.pil[ip].set(kc?kc.G.position.x:0,kc?kc.G.position.z:0,kc&&(sc.terre||kc.G.position.y<2)?.46:0,kc?kc.G.position.y:0); } }
  if(sc.neuf) n3PasPerdu(sc,dt,T);
  tb3PasCoq(sc,dt,T); if(sc.neuf) n3PasFete(sc,dt,T); if(sc.neuf) n3LumierePas(sc,dt); tb3PasParticules(sc,dt); tb3PasProjecteur(sc,dt,T);
  /* bulles */
  if(sc.bulles&&sc.bulles.length) sc.bulles=sc.bulles.filter(function(s){ var u=s.userData; u.t+=dt; var k=u.t/2, p=u.c.G.position; if(k>=1){ sc.scene.remove(s); s.material.map.dispose(); s.material.dispose(); return false; }
    s.position.set(p.x,(u.fixe===undefined?p.y:u.fixe)+u.y+tb3Doux(Math.min(1,k*1.6))*.45,p.z+.85*TB3_E); if(sc.neuf) s.quaternion.copy(sc.cam.quaternion); var e=tb3Doux(Math.min(1,u.t*5)); if(!u.s) u.s=s.scale.clone(); s.scale.set(u.s.x*e,u.s.y*e,1); s.material.opacity=1-tb3Doux((k-.7)/.3); return true; });
  if(sc.conf) tb3PasConfettis(sc,dt,T);
  tb3PasCamera(sc,dt,T); tb3Contenir(sc); tb3Suspense(sc);
  if(sc.cartes.length) tb3PasCartes(sc,dt);
}
function tb3PasColonne(sc,c,dt,T){
  var j=c.j, G=c.G;
  if(c.tc<c.duree){ c.tc=Math.min(c.duree,c.tc+dt); var k=c.tc/c.duree; k=1-Math.pow(1-k,2.2); c.aff=c.depart+(c.vise-c.depart)*k; if(c.tc>=c.duree) c.aff=c.vise; }
  tb3Nombre(c,Math.round(c.aff));
  tb3PasJauge(sc,c,dt,T);
  if(c.dep){ var d=c.dep; d.t+=dt; var u=tb3Doux(d.t/d.d), a=Math.sin(Math.min(1,d.t/d.d)*Math.PI); G.position.set(d.a.x+(d.b.x-d.a.x)*u,d.a.y+(d.b.y-d.a.y)*u+a*d.y*(sc.rangs>1?.4:1),d.a.z+(d.b.z-d.a.z)*u+a*d.z); G.rotation.y=d.ra+(d.b.ry-d.ra)*u;
    if(Math.random()<dt*7) tb3Impact(sc,G.position.x,G.position.z,.32); if(d.t>=d.d){ c.dep=null; tb3Impact(sc,d.b.x,d.b.z,.8); } }
  c.pilier.scale.y=Math.max(.02,G.position.y+1.2); c.pilier.position.y=-c.pilier.scale.y/2+.02;
  /* éliminé : la colonne penche et s'éteint */
  var g=c.mort?1:0; c.gris+=(g-c.gris)*Math.min(1,dt*2.2); G.rotation.z=c.gris*(c.r0>3?.045:-.045); G.children[0].position.y=0;
  c.recV+=(-c.rec*60-c.recV*5.5)*dt; c.rec+=c.recV*dt; G.rotation.z+=c.rec*.16;
  c.matL.emissiveIntensity=.8*(1-c.gris*.93)+c.pulse*.5+c.crise*1.5+(c.tour||0)*(1.1+.5*Math.sin(T*4)); c.matP.color.set(tb3pal().pied).lerp(sc.noirC||(sc.noirC=new THREE.Color('#11131C')),c.gris*.75);
  /* la couleur du score suit le danger */
  var r=Math.max(0,c.aff/c.lim), C=sc.tmpC||(sc.tmpC=new THREE.Color()), E=sc.tmpE||(sc.tmpE=new THREE.Color());
  if(j.g){ C.set('#FFC94A'); E.set('#FF9D2E'); } else if(r<.6){ C.set('#FFF6E4'); E.set('#FFE9C4'); } else if(r<.85){ C.set('#FFC766'); E.set('#FF9A2E'); } else { C.set('#FF7058'); E.set('#FF2E1A'); } if(c.neuf){ C.set(j.g?'#FFC030':r<.6?'#FFFFFF':r<.85?'#FFA632':'#FF2C18'); E.set(j.g?'#5A2E00':r<.6?'#1A120A':r<.85?'#3A1A00':'#8A0A04'); }
  if(c.gris>.02){ C.lerp(sc.gC||(sc.gC=new THREE.Color('#6A7088')),c.gris); E.lerp(sc.noirC,c.gris); }
  c.matC.color.lerp(C,Math.min(1,dt*5)); c.matC.emissive.lerp(E,Math.min(1,dt*5)); c.matC.metalness=j.g?.75:.12;
  c.pulse=Math.max(0,c.pulse-dt*.75); var dang=!c.mort&&r>=.85?.35+.35*Math.sin(T*5):0;
  c.matC.emissiveIntensity=.14+c.pulse*.5+dang*.7+(c.crise>0?.8+.8*Math.sin(T*28):0); c.matA.emissiveIntensity=.55+(r>=.85?1.1+Math.sin(T*6)*.9:r>=.6?.5:0);
  if(c.neuf) n3PasColScore(sc,c,dt,T);
  c.choc*=Math.pow(.0005,dt); c.chiffres.scale.setScalar((c.echC||.8)*(1+c.pulse*.05+c.choc*.5));
  var prem=sc.coqE.id===c.id; c.halo.material.opacity+=(((j.g?.5:prem?.17:0)+c.pulse*.28+(c.tour||0)*.34)*(1-c.gris)-c.halo.material.opacity)*Math.min(1,dt*4);
}
function tb3PasCoq(sc,dt,T){
  var q=sc.coq, E=sc.coqE; if(!q.visible||!E.id||!sc.cols[E.id]) return; var c=sc.cols[E.id], p=c.G.position;
  /* une explosion à côté : il sursaute */
  E.peur=Math.max(0,(E.peur||0)-dt*.95); E.haut=E.peur>0?Math.sin(Math.max(0,1-E.peur)*Math.PI)*.75*(E.fort||1):0;
  var but=sc.v3.set(p.x+c.J.position.x,p.y+tb3Sommet(c)+E.haut*.8,p.z), vol=0;
  if(E.t<1){ E.t=Math.min(1,E.t+dt/1.35); var u=tb3Doux(E.t); q.position.lerpVectors(E.de,but,u); q.position.y+=Math.sin(E.t*Math.PI)*(sc.neuf&&!sc.debout?.55:1.5); q.position.z+=Math.sin(E.t*Math.PI)*(sc.neuf?1.3:.8); vol=Math.sin(Math.min(1,E.t*1.12)*Math.PI);
    var dx=but.x-E.de.x; E.cap=dx>=0?.25:Math.PI-.25; if(E.t>=1) c.choc=.09; }
  else { q.position.copy(but); vol=E.haut; }
  var cap=vol>.25&&E.t<1?-E.cap:-.78+Math.sin(T*.35)*.22; var dr=cap-q.rotation.y; q.rotation.y+=dr*Math.min(1,dt*7);
  var bat=vol>.04?Math.sin(T*26)*vol:0;
  q.ailes[0].rotation.x=-vol*1.25-bat*.85; q.ailes[1].rotation.x=vol*1.25+bat*.85;
  /* il regarde autour, picore, et chante quand la partie est gagnée */
  var ch=0; if(E.chant>0){ E.chant+=dt; var m=E.chant%4.2; ch=m<1.9?Math.sin(Math.min(1,m/1.9)*Math.PI):0; }
  var pic=0, cy=(T+3)%11; if(!E.chant&&vol<.1&&cy<1.1) pic=Math.abs(Math.sin(cy/1.1*Math.PI*2));
  q.cou.rotation.z=ch*.5-pic*.95+Math.sin(T*1.7)*.03; q.cou.scale.y=1+ch*.16; q.tete.rotation.z=ch*.42+pic*.2; q.tete.rotation.y=vol>.2?0:Math.sin(T*.9)*.35*(Math.sin(T*.31)>0?1:.2);
  q.bec.rotation.z=-ch*(.55+.12*Math.sin(T*30)); q.corps.rotation.z=ch*.14+vol*.12; q.queue.rotation.z=Math.sin(T*1.3)*.04-ch*.15; q.barb.forEach(function(b){ b.rotation.z=Math.sin(T*4)*.08+ch*.3; });
}
function tb3PasConfettis(sc,dt,T){
  var m=sc.conf, c=sc.cols[sc.gagnant], P=m.userData.p; if(!c) return; var o=c.G.position;
  P.forEach(function(p,i){ if((p.r-=dt)>0) return;
    if(p.y<-.3){ var a=Math.random()*6.28, v=.4+Math.random()*2.4; p.x=o.x; p.z=o.z+.2; p.y=o.y+TB3_H+.8; p.vx=Math.cos(a)*v; p.vz=Math.sin(a)*v*.7; p.vy=4+Math.random()*4.2; p.a=Math.random()*6; p.w=(Math.random()-.5)*12; p.r=Math.random()*1.4; }
    p.vy=Math.max(-1.5,p.vy-6.2*dt); p.vx*=1-.6*dt; p.vz*=1-.6*dt; p.x+=(p.vx+Math.sin(T*2+i)*.3)*dt; p.y+=p.vy*dt; p.z+=p.vz*dt; p.a+=p.w*dt;
    sc.e.set(p.a,p.a*.7,i); sc.m4.compose(sc.v3.set(p.x,p.y,p.z),sc.q.setFromEuler(sc.e),sc.un.set(1,1,1)); m.setMatrixAt(i,sc.m4); });
  m.instanceMatrix.needsUpdate=true;
}
function tb3PasCamera(sc,dt,T){
  var B=sc.base, V=sc.vue; if(!B||!V) return; var but=B, v=2.4;
  var id=sc.focus||(sc.gagnant&&!sc.lent?sc.gagnant:null), c=id&&(sc.focus||!sc.feteLarge)&&sc.cols[id], dr=sc.drame&&sc.cols[sc.drame];   /* feteLarge : la fête se passe sur l'eau, on garde toute la table */
  if(sc.lum&&!sc.focus){ but=n3LumiereVue(sc,B); v=1.9; c=null; }
  var act=sc.perdus&&sc.perdus[sc.perdus.length-1]; if(act&&!sc.focus){ but=n3PerduVue(sc,act,B); v=act.k==='tsunami'?1.6:2.4; c=null; if(sc.drame&&dr&&dr.mort) sc.drame=null; }
  else if(dr&&!sc.focus){ if(dr.crise>0){ var q=dr.G.position; but={x:B.x+(q.x-B.x)*.5,y:B.y+(q.y+TB3_S+sc.hp*.4-B.y)*.35,z:B.z,d:B.d*.8,pit:B.pit-.02,yaw:0,ox:B.ox+(sc.w/2-(sc.libre.x+sc.libre.w/2)-B.ox)*.4,oy:B.oy+(sc.h/2-(sc.libre.y+sc.libre.h/2)-B.oy)*.4}; v=2.6; c=null; } else if(dr.mort&&!sc.boum) sc.drame=null; }
  if(c){ var p=c.G.position, w=sc.focus?1:.55, Z=sc.libre, zh=Z.h, zy=Z.y;
    if(sc.focus&&sc.w<900&&sc.ficheY) zh=Math.max(150,sc.ficheY-Z.y-6);
    var coq=sc.neuf?(sc.coqE.id===c.id?1.9+(sc.gagnant===c.id&&sc.feteHaut||0):.66):sc.coqE.id===c.id?1.35:.25, ht=TB3_S+sc.hp+TB3_COIF+coq, fh=(sc.h/2)/Math.tan(sc.cam.fov*Math.PI/360), dd=Math.max((ht+.25)*fh/zh,(TB3_L+.5)*fh/Z.w)*1.04+TB3_P/2;
    but={x:B.x+(p.x-B.x)*w,y:B.y+(p.y+ht/2-.05-B.y)*(sc.focus?1:.92),z:B.z+(p.z-B.z)*w,d:sc.focus?dd:Math.max(dd,B.d*.7),pit:B.pit+(sc.focus?-.03:-.05),yaw:0,ox:B.ox+(sc.w/2-(Z.x+Z.w/2)-B.ox)*w,oy:B.oy+(sc.h/2-(zy+zh/2)-B.oy)*(sc.focus?1:.92)}; v=sc.focus?2.6:1.8; }
  var e=Math.min(1,dt*v); ['x','y','z','d','pit','ox','oy'].forEach(function(k){ V[k]+=(but[k]-V[k])*e; });
  if(!sc.main&&T>(sc.lache||0)){ var r=Math.min(1,dt*1.4); sc.yaw*=1-r; sc.pit*=1-r; sc.zoom+=(1-sc.zoom)*r; }
  var os=sc.lent?0:1, yaw=sc.yaw+Math.sin(T*.17)*.035*os, pit=Math.max(sc.neuf?-.01:.02,Math.min(1.1,V.pit+sc.pit+Math.sin(T*.23+1)*.012*os)), d=V.d*sc.zoom;
  sc.secousse*=Math.pow(.02,dt); var s=sc.secousse>.004?sc.secousse*.12:0, C=sc.cam;
  C.position.set(V.x+Math.sin(yaw)*Math.cos(pit)*d+(Math.random()-.5)*s,V.y+Math.sin(pit)*d+(Math.random()-.5)*s,V.z+Math.cos(yaw)*Math.cos(pit)*d); if(C.position.y<.35) C.position.y=.35;
  C.lookAt(V.x,V.y,V.z); C.setViewOffset(sc.w,sc.h,Math.round(V.ox*10)/10,Math.round(V.oy*10)/10,sc.w,sc.h); C.updateMatrixWorld(true);
}
/* le commentateur se tait tant qu'une jauge n'a pas fini de sauter : il ne gâche pas le suspense */
function tb3Suspense(sc){
  var tb=document.getElementById('tb'); if(!tb) return; var s=!sc.lent&&Object.keys(sc.cols).some(function(k){ var c=sc.cols[k]; return c.j.h&&!c.mort; });
  if(tb.classList.contains('suspense')!==s) tb.classList.toggle('suspense',s);
}
/* un texte volant ne sort jamais de la zone libre, même quand la caméra serre un joueur du bord */
function tb3Contenir(sc){
  var l=sc.bulles; if(!l||!l.length||!sc.libre||!sc.w) return; var C=sc.cam, L=sc.libre, P=C.projectionMatrix.elements; C.matrixWorldInverse.copy(C.matrixWorld).invert();
  var g=(L.x+8)/sc.w*2-1, d=(L.x+L.w-8)/sc.w*2-1, h=1-(L.y+4)/sc.h*2, b=1-(L.y+L.h-4)/sc.h*2, X=sc.axX||(sc.axX=new THREE.Vector3()), Y=sc.axY||(sc.axY=new THREE.Vector3()), v=sc.axV||(sc.axV=new THREE.Vector3()); X.setFromMatrixColumn(C.matrixWorld,0); Y.setFromMatrixColumn(C.matrixWorld,1);
  l.forEach(function(s){ v.copy(s.position).applyMatrix4(C.matrixWorldInverse); var z=-v.z; if(z<.2) return; v.applyMatrix4(C.projectionMatrix);
    var lw=(s.userData.l||1)*s.scale.x*.5*P[0]/z, lh=s.scale.y*.36*P[5]/z, f=Math.min(1,(d-g)/2/Math.max(lw,1e-4)); if(f<1){ s.scale.x*=f; s.scale.y*=f; lw*=f; lh*=f; }
    var nx=Math.min(d-lw,Math.max(g+lw,v.x)), ny=Math.min(h-lh,Math.max(b+lh,v.y)); s.position.addScaledVector(X,(nx-v.x)*z/P[0]).addScaledVector(Y,(ny-v.y)*z/P[5]); });
}
function tb3PasCartes(sc,dt){
  var F=Math.tan(sc.cam.fov*Math.PI/360), z=4, H=2*z*F, u=H/sc.h, L=sc.libre, cx=(L.x+L.w/2-sc.w/2+sc.vue.ox)*u, cy=-(L.y+L.h/2-sc.h/2+sc.vue.oy)*u;
  sc.cartes.forEach(function(g){ var q=g.userData, n=q.n; q.t+=dt; var dur=3.4+n*.35, large=L.w*u, lignes=(n>2&&large/n<.62)?2:1, par=Math.ceil(n/lignes), li=Math.floor(q.i/par), k=q.i-li*par, dl=li<lignes-1?par:n-par*(lignes-1);
    var e=Math.min(large/par*.86,L.h*u*(lignes>1?.44:.74)/1.4,1.15), a=tb3Doux(q.t/.75), s=tb3Doux((q.t-dur)/.6);
    if(q.t>=dur+.6){ q.fin=true; g.visible=false; return; } g.visible=q.t>0;
    var X=cx+(k-(dl-1)/2)*e*1.1, Y=cy+((lignes-1)/2-li)*e*1.52;
    g.position.set(X+(1-a)*-.4+s*large*.55,Y-(1-a)*H*.75+s*H*.35+Math.sin(sc.temps*1.6+q.i)*.012,-z+a*.0-(1-a)*.8); g.scale.setScalar(e*(1-s*.7)); g.rotation.set(0,(1-tb3Doux((q.t-.35)/.8))*Math.PI+Math.sin(sc.temps*1.2+q.i)*.07,(k-(dl-1)/2)*-.035+s*-.5); });
  tb3Ranger(sc,false);
}
/* dans le reflet, on coupe tout au ras de l'eau : ce qui est encore sous la mer ne se reflète pas */
function tb3Couper(sc,C){
  var m=C.projectionMatrix, e=m.elements, p=sc.plan||(sc.plan=new THREE.Plane()), v=sc.v4||(sc.v4=new THREE.Vector4()), q=sc.q4||(sc.q4=new THREE.Vector4());
  (sc.mProj||(sc.mProj=new THREE.Matrix4())).copy(m); C.matrixWorldInverse.copy(C.matrixWorld).invert();
  p.normal.set(0,-1,0); p.constant=.015; p.applyMatrix4(C.matrixWorldInverse); v.set(p.normal.x,p.normal.y,p.normal.z,p.constant);
  q.set((Math.sign(v.x)+e[8])/e[0],(Math.sign(v.y)+e[9])/e[5],-1,(1+e[10])/e[14]); v.multiplyScalar(2/v.dot(q)); e[2]=v.x; e[6]=v.y; e[10]=v.z+1-.003; e[14]=v.w;
}
/* three.js recopie aussi la profondeur de l'image, dont rien ne se sert : mesuré sur le PC de Wass, 2 ms sur 12 à chaque image */
function tb3SansProfondeur(r,im){ try{ r.properties.get(im).__ignoreDepthValues=true; }catch(e){} }
function tb3Rendre(sc){
  if(sc.neuf) return n3Rendre(sc);
  var r=sc.r, S=sc.scene, C=sc.cam, P=sc.post, M=sc.monde, u=sc.uCiel; if(!sc.w||!sc.base) return;
  u.iP.value.copy(C.projectionMatrixInverse); u.cW.value.copy(C.matrixWorld);
  /* 1. le monde à l'envers, vu dans l'eau */
  sc.im=(sc.im||0)+1;
  if(sc.qual>0||sc.im%2){
    sc.mer.visible=false; M.scale.y=-1; var bv=(sc.bulles||[]); bv.forEach(function(b){ b.visible=false; }); sc.cartes.forEach(function(g){ g.userData.v=g.visible; g.visible=false; });
    tb3Couper(sc,C); r.setRenderTarget(P.ref); r.clear(); r.render(S,C); C.projectionMatrix.copy(sc.mProj);
    sc.mer.visible=true; M.scale.y=1; bv.forEach(function(b){ b.visible=true; }); sc.cartes.forEach(function(g){ g.visible=g.userData.v; });
  }
  sc.uMer.tR.value=P.ref.texture;
  /* 2. l'image */
  if(sc.qual>=2&&sc.im%2) r.shadowMap.needsUpdate=true; sc.cle.castShadow=sc.qual>=2;
  tb3SansProfondeur(r,P.im); r.setRenderTarget(P.im); r.clear(); r.render(S,C);
  /* 3. le halo des lumières */
  if(sc.qual>=1){ P.quad.material=P.flou; var f=P.flou.uniforms, w=P.a.width, h=P.a.height;
    f.t.value=P.im.texture; f.s.value=1.15; f.d.value.set(1/w,0); r.setRenderTarget(P.a); r.render(P.sc,P.cam);
    f.s.value=0; f.t.value=P.a.texture; f.d.value.set(0,1/h); r.setRenderTarget(P.b); r.render(P.sc,P.cam);
    f.t.value=P.b.texture; f.d.value.set(2.4/w,0); r.setRenderTarget(P.a); r.render(P.sc,P.cam);
    f.t.value=P.a.texture; f.d.value.set(0,2.4/h); r.setRenderTarget(P.b); r.render(P.sc,P.cam); }
  var uf=P.fin.uniforms, B=sc.boum; if(B&&B.t<1.1){ var v=sc.v3.copy(B.p).project(C); uf.ep.value.set((v.x+1)/2,(v.y+1)/2,sc.w/sc.h); uf.e.value=Math.pow(Math.max(0,1-B.t/.16),1.6)*.75; uf.er.value.set(B.t*1.25,Math.pow(Math.max(0,1-B.t/.8),1.5)*tb3Doux(B.t/.12)); } else { uf.e.value=0; uf.er.value.y=0; }
  P.quad.material=P.fin; P.fin.uniforms.i.value=P.im.texture; P.fin.uniforms.h.value=P.b.texture; P.fin.uniforms.f.value=sc.qual>=1?.5:0;
  r.setRenderTarget(null); r.render(P.sc,P.cam);
}
/* la boucle : elle dort quand la table n'est pas à l'écran, ralentit quand rien ne bouge,
   baisse la qualité si l'appareil peine, et rend la main au mode 2D s'il n'y arrive pas */
function tb3Boucle(sc){
  var der=performance.now(), absent=0;
  function f(t){
    if(sc.fini) return; requestAnimationFrame(f); if(window.__tb3Manuel) return;
    if(!document.body.contains(sc.neuf?sc.boite:sc.canvas)){ absent+=t-der; der=t; if(absent>120000) tb3Detruire(sc); return; } absent=0;
    if(sc.neuf&&sc.toile.perdu){ tb3Detruire(sc); monterTB3(); return; } /* la carte graphique a lâché : on refait la scène */
    if(document.hidden||(sc.neuf&&sc.toile.hote!==sc)||ecrTiroir()){ der=t; return; }
    var brut=t-der, calme=sc.temps>sc.actif&&!sc.main&&!sc.focus; if(brut<n3Pas(sc,calme)) return; der=t;
    if(sc.neuf){ if(!calme&&n3Cadence(sc,brut,!sc.main&&!sc.boum&&!(sc.perdus&&sc.perdus.length))==='lourd'){ tb3Abandon(sc); return; } }
    else if(!calme&&brut<400&&!window.__tb3Patient){ sc.cad.n++; sc.cad.s+=brut; if(sc.cad.n>=50){ var m=sc.cad.s/50; sc.cad={n:0,s:0}; if(sc.temps>1&&m>31){ if(sc.qual>0){ sc.qual--; sc.cadreSale=true; } else if(m>95){ tb3Abandon(sc); return; } } } }
    try{ tb3Pas(sc,Math.min(.06,brut/1000)); tb3Rendre(sc); }catch(e){ if(!n3Lache(sc)) tb3Abandon(sc); }
  }
  requestAnimationFrame(f);
}
function tb3Abandon(sc){
  if(sc.neuf){ N3.etat='lourd'; tb3Detruire(sc); T3_TB=null; try{ toast('Graphismes allégés pour garder une table fluide'); monterTB3(); }catch(e){} return; }
  tb3Detruire(sc); T3_TB={echec:true,fini:true}; var tb=document.getElementById('tb'); if(tb) tb.classList.remove('ok3d'); try{ toast('La 3D est trop lourde pour cet appareil : retour au mode table normal'); if(modeTable) dessinerTable(); }catch(e){} }
function tb3Detruire(sc){
  if(!sc||sc.fini) return; sc.fini=true; try{ if(sc.obs) sc.obs.disconnect(); }catch(e){}
  if(sc.neuf){ n3Vider(sc); if(T3_TB===sc) T3_TB=null; try{ if(sc.boite.className==='n3-hote'&&sc.boite.parentNode) sc.boite.parentNode.removeChild(sc.boite); }catch(e){} return; }
  try{ Object.keys(TB3_GL).forEach(function(k){ TB3_GL[k].g.dispose(); delete TB3_GL[k]; }); ['im','ref','a','b'].forEach(function(k){ sc.post[k].dispose(); }); sc.r.dispose(); sc.r.forceContextLoss(); }catch(e){}
  if(sc.canvas.parentNode) sc.canvas.parentNode.removeChild(sc.canvas); if(T3_TB===sc) T3_TB=null;
}

/* ---------- les gestes : tourner, zoomer, toucher un joueur ---------- */
function tb3Gestes(sc){
  var c=sc.neuf?sc.boite:sc.canvas, P={}, bouge=0, ecart=0, d0=null;
  c.style.touchAction='none';
  c.addEventListener('pointerdown',function(e){ if(sc.fini||e.button>0) return; P[e.pointerId]=[e.clientX,e.clientY]; d0=[e.clientX,e.clientY]; try{ c.setPointerCapture(e.pointerId); }catch(x){} sc.main=Object.keys(P).length; if(sc.main===1) bouge=0; ecart=0; sc.actif=Math.max(sc.actif,sc.temps+3); });
  c.addEventListener('pointermove',function(e){ var a=P[e.pointerId]; if(!a) return; var dx=e.clientX-a[0], dy=e.clientY-a[1]; bouge=k0(P)>1?99:Math.max(bouge,Math.hypot(e.clientX-d0[0],e.clientY-d0[1])); P[e.pointerId]=[e.clientX,e.clientY]; var k=Object.keys(P);
    if(k.length===2){ var d=Math.hypot(P[k[0]][0]-P[k[1]][0],P[k[0]][1]-P[k[1]][1]); if(ecart) sc.zoom=Math.max(.45,Math.min(1.5,sc.zoom*ecart/d)); ecart=d; }
    else if(bouge>9){ sc.yaw=Math.max(-.95,Math.min(.95,sc.yaw-dx*.005)); sc.pit=Math.max(-.13,Math.min(.75,sc.pit+dy*.004)); } });
  function fin(e){ if(!P[e.pointerId]) return; delete P[e.pointerId]; sc.main=Object.keys(P).length; sc.lache=sc.temps+5; sc.actif=Math.max(sc.actif,sc.temps+9); if(e.type==='pointerup'&&bouge<=9&&!sc.main) toucher(e); }
  function k0(o){ return Object.keys(o).length; }
  c.addEventListener('pointerup',fin); c.addEventListener('pointercancel',fin);
  c.addEventListener('wheel',function(e){ e.preventDefault(); sc.zoom=Math.max(.45,Math.min(1.5,sc.zoom*(1+e.deltaY*.0011))); sc.lache=sc.temps+6; sc.actif=Math.max(sc.actif,sc.temps+9); },{passive:false});
  function toucher(e){ if(sc.lum&&!sc.lum.fini){ n3LumiereFin(sc); return; }   /* un toucher passe le tirage en lumière */ var r=sc.canvas.getBoundingClientRect(); /* la boîte de la nouvelle 3D n'a pas de hauteur : c'est l'image qui compte */ if(!r.width||!r.height) return; sc.ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},sc.cam); var l=[]; Object.keys(sc.cols).forEach(function(k){ l=l.concat(sc.cols[k].cibles); });
    var x=sc.ray.intersectObjects(l,false)[0], id=x&&x.object.userData.col.id; sc.focus=id&&sc.focus!==id?id:null; sc.actif=sc.temps+3; tb3FicheMaj(sc); }
}
/* la petite fiche du joueur touché */
function tb3FicheMaj(sc){
  var tb=document.getElementById('tb'), el=document.getElementById('tb3fiche'); if(!tb) return;
  var j=sc.focus&&sc.data&&sc.data.js.filter(function(x){ return x.id===sc.focus; })[0]; if(!j){ if(el) el.remove(); sc.ficheY=0; return; }
  if(!el){ el=document.createElement('div'); el.id='tb3fiche'; tb.appendChild(el); }
  var rang=sc.data.js.indexOf(j)+1, m=j.m.filter(function(v){ return v!==null; }), mx=Math.max.apply(null,m.concat([10])), g=m.filter(function(v){ return v===0; }).length;
  el.style.setProperty('--c',j.c);
  el.innerHTML='<button class="tb3-fx" data-tb3-ferme="1" aria-label="Fermer">\u2715</button><b>'+esc(j.n)+'</b><span class="tb3-fr">'+(j.h?'Éliminé':j.g?'Vainqueur':(rang===1?'1er':rang+'e')+' de la partie')+'</span>'
    +'<div class="tb3-fl"><span><b>'+j.t+'</b> points</span><span><b>'+g+'</b> manche'+(g>1?'s':'')+' gagnée'+(g>1?'s':'')+'</span>'+(m.length?'<span><b>'+(m.reduce(function(a,b){ return a+b; },0)/m.length).toFixed(1).replace('.',',')+'</b> par manche</span>':'')+'</div>'
    +(m.length?'<div class="tb3-fm">'+m.map(function(v){ return '<i'+(v===0?' class="z"':'')+' style="height:'+Math.max(5,Math.round(v/mx*46))+'px"><em>'+v+'</em></i>'; }).join('')+'</div>':'<small>Aucune manche notée pour l’instant</small>');
  sc.ficheY=el.offsetTop;
}
document.addEventListener('click',function(e){
  var t=e.target.closest&&e.target.closest('[data-tb3-ferme],[data-tb3-mode]'); if(!t) return;
  if(t.hasAttribute('data-tb3-ferme')){ if(T3_TB&&!T3_TB.fini){ T3_TB.focus=null; tb3FicheMaj(T3_TB); } return; }
  var v=!tb3Voulu(); tb3Regler(v); if(v&&T3_TB&&T3_TB.echec) T3_TB=null; if(!v&&T3_TB&&!T3_TB.fini) tb3Detruire(T3_TB); try{ retour('choix'); }catch(x){} dessinerTable();
});

/* ---------- le branchement ---------- */
/* trop de puces pour tenir à côté du titre : elles prennent leur propre ligne, au-dessus des pouvoirs */
function tbiRanger(){
  var q=document.querySelector('#modale #tb.ok3d .tbi-qui'); if(!q) return; q.classList.remove('bas');
  if(getComputedStyle(q).position==='absolute'&&q.getBoundingClientRect().top<6) q.classList.add('bas');
}
window.addEventListener('resize',tbiRanger);
function monterTB3(){
  var boite=document.getElementById('tb3d'); if(!boite) return; var tb=document.getElementById('tb');
  if(!t3pret()||(T3_TB&&T3_TB.echec)){ if(tb) tb.classList.remove('ok3d'); boite.innerHTML=''; return; }
  var data; try{ data=JSON.parse(boite.getAttribute('data-scene')); }catch(e){ return; }
  n3TableDecor(data.dec);
  if(T3_TB&&!T3_TB.fini&&(T3_TB.theme!==themeApp()||(T3_TB.neuf&&T3_TB.decorK!==n3DecorTable())||(T3_TB.neuf?(T3_TB.toile.perdu||!n3Pret()):(n3TablePrete()&&T3_TB.temps<1)))) tb3Detruire(T3_TB);
  boite.querySelectorAll('canvas').forEach(function(c){ if((!T3_TB||c!==T3_TB.canvas)&&!(N3.R&&c===N3.R.canvas)) c.remove(); });
  if((!T3_TB||T3_TB.fini)&&n3TableVient()){ if(tb) tb.classList.remove('ok3d'); return; }
  try{
    if(!T3_TB||T3_TB.fini) T3_TB=tb3Creer(boite); else if(T3_TB.neuf){ if(T3_TB.boite.parentNode!==boite) boite.appendChild(T3_TB.boite); if(T3_TB.toile.hote!==T3_TB) n3Prendre(T3_TB,'tb3-c'); } else if(T3_TB.canvas.parentNode!==boite) boite.appendChild(T3_TB.canvas);
    if(tb){ tb.classList.add('ok3d'); tb.classList.toggle('stade',!!T3_TB.stade); } tbiRanger(); T3_TB.cadreSale=true; tb3Maj(T3_TB,data);
  }catch(e){ try{ tb3Detruire(T3_TB); }catch(x){} T3_TB={echec:true,fini:true}; if(tb) tb.classList.remove('ok3d'); if(window.console) console.warn('table 3D',e); }
}
/* pendant que les points se tapent sur l'autre appareil, ils flottent déjà au-dessus des colonnes */
function tb3Saisie(vals){
  var sc=T3_TB; if(!sc||sc.fini||!sc.cols) return false; if(!document.body.contains(sc.canvas)) return false;
  sc.saisie=sc.saisie||{}; Object.keys(sc.cols).forEach(function(id){ var v=vals&&vals[id]!==undefined&&vals[id]!==''?String(vals[id]):null, a=sc.saisie[id], c=sc.cols[id];
    if(a&&a.v===v) return; if(a){ c.G.remove(a.s); a.s.material.map.dispose(); a.s.material.dispose(); delete sc.saisie[id]; }
    if(v!==null){ var s=tb3Bulle(sc,'+'+v+'\u2026','#BFD2FF',.92); s.position.set(0,TB3_S+sc.hp+.5,.75*TB3_E); if(sc.neuf) s.quaternion.identity(); c.G.add(s); sc.saisie[id]={v:v,s:s}; sc.actif=sc.temps+2; } });
  return true;
}
/* petit banc d'essai (inoffensif) : avancer la scène à la main et fabriquer une partie de démonstration */
window.__TB3__={
  pas:function(s,f){ var n=Math.round(s*f); for(var i=0;i<n;i++) tb3Pas(T3_TB,1/f); },
  rendre:function(){ tb3Rendre(T3_TB); },
  refaire:function(){ dessinerTable(); }, page:function(){ render(); }, saisie:function(v){ return tb3Saisie(v); },
  partie:function(){ return modeTable.source==='folk'?folkloreEtat().partie:libreEtat().partie; },
  freeze:function(v){ MIROIR.gel=!!v; miroirGelBadge(); },
  scene:function(){ return T3_TB; },
  touche:function(id){ T3_TB.focus=id; tb3FicheMaj(T3_TB); },
  essai:function(){ var j=D.joueurs.map(function(x){ return x.id; }), L=libreEtat(); L.partie={id:'essai',joueurs:j,limite:100,manches:[],elimines:[],scores:{},live:true,fait:false,premier:null}; window.__TB3__.p=L.partie; ouvrirTable('libre'); },
  manche:function(sc,coq,fin){ var p=modeTable.source==='folk'?folkloreEtat().partie:libreEtat().partie; p.manches.push({scores:sc,coq:coq||null}); if(fin){ p.fait=true; p.premier=fin; } dessinerTable(); },
  folk:function(regles,roles){ var j=D.joueurs.map(function(x){ return x.id; }); folkloreEtat().partie={id:'essaif',joueurs:j,regles:regles,manches:[],elimines:[],scores:{},tirs:[],live:true,fait:false,premier:null,roles:roles}; ouvrirTable('folk'); },
  annule:function(){ var p=modeTable.source==='folk'?folkloreEtat().partie:libreEtat().partie; p.manches.pop(); p.fait=false; p.premier=null; dessinerTable(); },
  regle:function(k){ folkloreEtat().partie.regles.push(k); dessinerTable(); },
  choix:function(d,n){ return n3PerduChoix(T3_TB,d,n); }, monter:function(){ monterTB3(); }
};
