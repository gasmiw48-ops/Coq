/* ============================================================
   L'ÉCRAN ET LE DOIGT
   Sur iPhone (iOS 26 et 27), après le lancement, un clavier ou un retour dans
   l'app, Safari peut garder un décalage entre ce qu'on voit et ce qu'on touche :
   on touche « Folklore » et il entend « Tournoi ». On remet l'écran d'aplomb,
   et chaque toucher est vérifié avant d'agir.
   ============================================================ */
var ECR={t:0,faux:null,iphone:(function(){ try{ return CSS.supports('-webkit-touch-callout','none'); }catch(e){ return false; } })()};
function ecrClavier(){ var a=document.activeElement; return !!(a&&(/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)||a.isContentEditable)); }
/* un aller-retour d'un point oblige Safari à tout remesurer ; ça ne se voit pas */
function ecrRecaler(force){
  var v=window.visualViewport, h=document.documentElement; if(!document.body||ecrClavier()||(v&&Math.abs(v.scale-1)>.01)) return false; if(!force&&!(v&&Math.abs(v.offsetTop)>.5)) return false;
  var y=window.scrollY, s=h.style.minHeight; h.style.minHeight='calc(100vh + 4px)'; void h.offsetHeight; window.scrollTo(0,y+1); window.scrollTo(0,y); h.style.minHeight=s; return true;
}
function ecrBientot(force,ms){ ECR.f=ECR.f||force; clearTimeout(ECR.t); ECR.t=setTimeout(function(){ var f=ECR.f; ECR.f=false; ecrRecaler(f); },ms||140); }
function ecrBouton(e){ return e&&e.closest?e.closest('button,a[href],input,select,textarea,summary,label,[role="button"]'):null; }
function ecrDedans(r,x,y,m){ return x>=r.left-m&&x<=r.right+m&&y>=r.top-m&&y<=r.bottom+m; }
/* le doigt est posé ici, mais le navigateur désigne un bouton qui est ailleurs : on note le vrai point */
function ecrPose(e){
  ECR.faux=null; if(e.pointerType==='mouse'||e.isPrimary===false) return; var b=ecrBouton(e.target)||e.target; if(!b||!b.getBoundingClientRect) return;
  if(!ecrDedans(b.getBoundingClientRect(),e.clientX,e.clientY,24)) ECR.faux={x:e.clientX,y:e.clientY,t:Date.now()};
}
/* et au moment d'agir, c'est le bouton qu'on voit sous le doigt qui répond */
function ecrClic(e){
  var f=ECR.faux; if(!f||Date.now()-f.t>1500) return; ECR.faux=null; var b=ecrBouton(document.elementFromPoint(f.x,f.y)); if(!b||b===ecrBouton(e.target)) return;
  e.preventDefault(); e.stopImmediatePropagation(); b.click(); ecrBientot(true,60);
}
(function(){
  if(typeof document==='undefined'||!document.addEventListener) return;
  document.addEventListener('pointerdown',function(e){ if(e.isTrusted||window.__ecrEssai) ecrPose(e); },true);
  document.addEventListener('click',function(e){ if(e.isTrusted||window.__ecrEssai) ecrClic(e); },true);
  if(!ECR.iphone) return; var v=window.visualViewport;
  if(v&&v.addEventListener){ v.addEventListener('resize',function(){ ecrBientot(true); }); v.addEventListener('scroll',function(){ ecrBientot(false); }); }
  document.addEventListener('focusout',function(){ setTimeout(function(){ ecrRecaler(true); },80); ecrBientot(true,420); });
  window.addEventListener('pageshow',function(){ ecrBientot(true,300); }); window.addEventListener('orientationchange',function(){ ecrBientot(true,350); });
  document.addEventListener('visibilitychange',function(){ if(!document.hidden) ecrBientot(true,250); });
})();
/* rien ne sert de dessiner la 3D quand le menu latéral est ouvert par-dessus */
function ecrTiroir(){ var z=document.getElementById('tiroir'); return !!z&&z.className==='ouvert'; }
