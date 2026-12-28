/* ============================================================
   L'ÉCRAN D'ACCUEIL : le dessin de la bande (fourni par Wass ; nouvelle image le 28 décembre)
   Deux versions au choix dans Réglages > Ambiance : la grande affiche
   (par défaut) ou la case de BD. Le choix reste sur l'appareil.
   Les images sont dans accueil/ ; le dessin lui-même n'est jamais retouché.
   ============================================================ */
var ACCUEILS=[{cle:'affiche',nom:'Grande affiche'},{cle:'bd',nom:'Case de BD'}];
function accueilChoisi(){ var t=null; try{ t=localStorage.getItem('coq:accueil'); }catch(e){} return t==='bd'?'bd':'affiche'; }
function accueilHabiller(sp){ sp.classList.remove('ap-affiche','ap-bd'); sp.classList.add('ap','ap-'+accueilChoisi()); }
function accueilDessinHTML(){ return '<div class="ap-fond"></div><div class="ap-img" role="img" aria-label="La bande du Coq, en dessin"></div>'; }
function reglagesAccueilHTML(){
  var t=accueilChoisi();
  return '<div style="margin:16px 0 8px"><b>Écran d’accueil</b><br>'
    +'<span style="font-size:12.5px;color:var(--dim2)">Le même dessin, deux versions. Le choix reste sur cet appareil.</span></div>'
    +'<div class="ac-l">'+ACCUEILS.map(function(x){
      return '<button class="ac'+(x.cle===t?' on':'')+'" data-accueil-choix="'+x.cle+'" aria-pressed="'+(x.cle===t)+'"><img src="accueil/choix-'+x.cle+'2.webp" alt="" loading="lazy"><b>'+x.nom+'</b></button>';
    }).join('')+'</div>'
    +'<button class="btn" data-accueil-voir="1" style="width:100%;margin-top:10px">Voir l’accueil</button>';
}
document.addEventListener('click',function(e){
  var c=e.target.closest&&e.target.closest('[data-accueil-choix],[data-accueil-voir]'); if(!c) return;
  if(c.hasAttribute('data-accueil-voir')){ retour('clic'); retourAccueil(); return; }
  var k=c.getAttribute('data-accueil-choix');
  try{ localStorage.setItem('coq:accueil',k); }catch(x){}
  $$('[data-accueil-choix]').forEach(function(b){ var on=b===c; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); });
  retour('clic'); toast('Accueil : '+c.querySelector('b').textContent);
});
