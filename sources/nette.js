/* ============================================================
   LA ROUE ET LES MACHINES, SIMPLES ET NETTES
   Le décor (jante d'or, moyeu, aiguille, cadre) est une image rendue une fois
   pour toutes ; le disque est dessiné une fois puis tourne tout seul.
   Aucun moteur 3D : le téléphone n'a rien à calculer.
   ============================================================ */
var RN={disque:null,cle:'',U:1040/4.1}; /* U : pixels pour une unité ; le disque fait 2 de rayon */
function rnFichier(n){ return N3_FI['rn-'+n+'.webp']||'3d/rn-'+n+'.webp'; }
(function(){ try{ var s=document.documentElement.style; [['cadre','cadre-m'],['boule','boule'],['pied','pied']].forEach(function(p){ s.setProperty('--rn-'+p[0],'url("'+rnFichier(p[1])+'")'); }); }catch(e){} })();
/* les images arrivent en avance : la roue s'affiche d'un coup */
setTimeout(function(){ ['cadre','amp-a','amp-b','aiguille','cadre-m','boule','pied'].forEach(function(n){ var i=new Image(); i.decoding='async'; i.src=rnFichier(n); }); },1500);
document.addEventListener('error',function(e){ var i=e.target; if(i&&i.classList&&i.classList.contains('rn-cadre')&&i.parentNode) i.parentNode.classList.add('rn-sans'); },true);

var RN_TONS=['#D42A22','#F0A41C','#0F8470','#263C9C','#E65A82','#6A46C2','#E4701E','#2196B0'];
function rnMel(c,k){ /* k<0 : plus sombre, k>0 : plus clair */ var n=parseInt(c.slice(1),16), f=k<0?0:255, a=Math.abs(k); return 'rgb('+[n>>16,n>>8&255,n&255].map(function(v){ return Math.round(v+(f-v)*a); }).join()+')'; }
function rnDisque(){
  var n=ROUE.length, cle=ROUE.map(function(r){ return r.emo; }).join(''); if(RN.disque&&RN.cle===cle) return RN.disque;
  var S=1040, U=RN.U, c=document.createElement('canvas'), x, i, a0, a1, pas=2*Math.PI/n, g; c.width=c.height=S; x=c.getContext('2d'); x.translate(S/2,S/2);
  for(i=0;i<n;i++){ a0=i*pas-Math.PI/2; a1=a0+pas; var t=RN_TONS[(i===n-1&&n%8===1)?3:i%8]; g=x.createRadialGradient(0,0,.6*U,0,0,2.03*U); g.addColorStop(0,rnMel(t,-.55)); g.addColorStop(.28,rnMel(t,-.22)); g.addColorStop(.62,rnMel(t,.06)); g.addColorStop(.88,t); g.addColorStop(1,rnMel(t,-.30)); x.fillStyle=g; x.beginPath(); x.moveTo(0,0); x.arc(0,0,2.03*U,a0,a1+.004); x.closePath(); x.fill(); }
  /* chaque quartier est un peu bombé */
  if(x.createConicGradient){ g=x.createConicGradient(-Math.PI/2,0,0); for(i=0;i<n;i++) [[0,'rgba(0,0,0,.34)'],[.16,'rgba(0,0,0,.04)'],[.36,'rgba(255,255,255,.17)'],[.60,'rgba(255,255,255,0)'],[.999,'rgba(0,0,0,.34)']].forEach(function(s){ g.addColorStop((i+s[0])/n,s[1]); }); x.fillStyle=g; x.beginPath(); x.arc(0,0,2.03*U,0,7); x.fill(); }
  for(i=0;i<n;i++){ x.save(); x.rotate(i*pas); [[7.5,'rgba(30,10,0,.55)'],[4.6,'#D9962E'],[1.5,'#FFEBB4']].forEach(function(l){ x.strokeStyle=l[1]; x.lineWidth=l[0]; x.beginPath(); x.moveTo(0,-.66*U); x.lineTo(0,-2.02*U); x.stroke(); });
    var y=-1.945*U, r=9.5; g=x.createRadialGradient(-3,y-3,1,0,y,r); g.addColorStop(0,'#FFF6D8'); g.addColorStop(.45,'#F0B347'); g.addColorStop(1,'#7A3E0C'); x.fillStyle=g; x.beginPath(); x.arc(0,y,r,0,7); x.fill(); x.restore(); }
  /* beaucoup de quartiers : une image sur deux descend d'un cran, elles restent grandes et lisibles */
  var deux=n>36, re=deux?1.70:1.66, r2=1.34, T=Math.min(98,(deux?r2*2:re)*U*pas*.80); x.textAlign='center'; x.textBaseline='middle'; x.font=Math.round(T)+'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.shadowColor='rgba(0,0,0,.45)'; x.shadowBlur=9; x.shadowOffsetY=3;
  ROUE.forEach(function(q,k){ x.save(); x.rotate((k+.5)*pas); x.fillStyle='#fff'; x.fillText(q.emo,0,-(deux&&k%2?r2:re)*U+T*.05); x.restore(); });
  RN.cle=cle; return RN.disque=c;
}
/* pose le disque dans la page, et éclaire le quartier gagnant */
function rnPoser(){
  var c=document.getElementById('roue'); if(!c||!c.getContext) return; var d=rnDisque(), f=RN.cle+c.getAttribute('data-g'); if(c.__fait===f) return; c.__fait=f; var x=c.getContext('2d'), S=c.width, g=parseInt(c.getAttribute('data-g'),10), n=ROUE.length, pas=2*Math.PI/n, U=RN.U; x.setTransform(1,0,0,1,0,0); x.clearRect(0,0,S,S); x.drawImage(d,0,0,S,S);
  if(g>=0){ var a=g*pas-Math.PI/2; x.translate(S/2,S/2); x.fillStyle='rgba(8,4,24,.44)'; x.beginPath(); x.moveTo(0,0); x.arc(0,0,2.03*U,a+pas,a+2*Math.PI); x.closePath(); x.fill(); x.save(); x.beginPath(); x.moveTo(0,0); x.arc(0,0,2.03*U,a,a+pas); x.closePath(); x.strokeStyle='#FFE27A'; x.shadowColor='#FFB23E'; x.shadowBlur=34; x.lineWidth=7; x.stroke(); x.stroke(); x.restore(); }
}
function rnRoue(angle,gagnante){
  return '<div class="roue-boite" id="roueboite"><canvas class="roue-svg" id="roue" width="1040" height="1040" role="img" aria-label="Roue du folklore" data-g="'+(gagnante==null?-1:gagnante)+'" style="transform:rotate('+angle+'deg)"></canvas>'
    +'<img class="rn-cadre" src="'+rnFichier('cadre')+'" alt=""><img class="rn-amp a" src="'+rnFichier('amp-a')+'" alt=""><img class="rn-amp b" src="'+rnFichier('amp-b')+'" alt=""><img class="rn-aiguille" src="'+rnFichier('aiguille')+'" alt=""><div class="roue-fleche"></div><div class="roue-flash" id="roueflash"></div></div>';
}
