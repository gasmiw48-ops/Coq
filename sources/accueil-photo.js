/* ============================================================
   L'IMAGE D'ACCUEIL (dessin fourni par Wass) : trois habillages à l'essai
   Sur le lien de test : ?accueil=1, 2 ou 3, ou les trois boutons en haut.
   ============================================================ */
function accueilPhoto(){
  var n=null; try{ n=new URLSearchParams(location.search).get('accueil'); if(n) sessionStorage.setItem('coq:accueil',n); else n=sessionStorage.getItem('coq:accueil'); }catch(e){}
  return /^[123]$/.test(n||'')?Number(n):0;
}
function accueilPhotoHTML(){
  if(!accueilPhoto()) return '';
  var ch='<div class="ap-choix">'+[1,2,3].map(function(k){ return '<button data-ap="'+k+'"'+(k===accueilPhoto()?' class="on"':'')+' aria-label="Version '+k+'">'+k+'</button>'; }).join('')+'</div>';
  return ch+'<div class="ap-fond"></div><div class="ap-img"><img src="accueil/bande.webp" alt="La bande du Coq, en dessin"></div>';
}
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-ap]'), sp=document.getElementById('splash'); if(!b||!sp) return;
  try{ sessionStorage.setItem('coq:accueil',b.getAttribute('data-ap')); history.replaceState(null,'',location.pathname); }catch(x){}
  sp.className='ap ap'+accueilPhoto(); sp.innerHTML=ecranAccueil(); brancherAccueil();
});
