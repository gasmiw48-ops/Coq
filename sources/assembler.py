import io

def lire(p):
    with io.open(p, 'r', encoding='utf-8') as f:
        return f.read()

# les fichiers de la nouvelle 3D : copiés avec une empreinte dans leur nom (sinon l'app installée garderait l'ancien)
import os, hashlib, shutil, json as _json
_src, _dst = '/home/claude/refonte3d/jeu', '/home/claude/coq/3d'
if os.path.isdir(_src):
    os.makedirs(_dst, exist_ok=True); _garde = set()
    for _f in sorted(os.listdir(_src)):
        _h = hashlib.sha1(open(_src+'/'+_f,'rb').read()).hexdigest()[:8]; _b, _e = _f.rsplit('.',1); _n = '%s.%s.%s' % (_b,_h,_e); _garde.add(_n)
        if not os.path.exists(_dst+'/'+_n): shutil.copy(_src+'/'+_f, _dst+'/'+_n)
    for _f in os.listdir(_dst):
        if _f not in _garde: os.remove(_dst+'/'+_f)
N3F = {}
if os.path.isdir(_dst):
    for _f in sorted(os.listdir(_dst)):
        _p = _f.split('.'); N3F['%s.%s' % (_p[0],_p[-1])] = '3d/'+_f

css = (lire('/home/claude/style.css') + u'\n' + lire('/home/claude/accueil.css')
       + u'\n' + lire('/home/claude/folklore.css') + u'\n' + lire('/home/claude/enligne.css') + u'\n' + lire('/home/claude/libre.css') + u'\n' + lire('/home/claude/themes.css') + u'\n' + lire('/home/claude/pc.css') + u'\n' + lire('/home/claude/aube.css') + u'\n' + lire('/home/claude/tableau3d.css') + u'\n' + lire('/home/claude/menu3d.css') + u'\n' + lire('/home/claude/neuf.css') + u'\n' + lire('/home/claude/ecran.css') + u'\n' + lire('/home/claude/nette.css') + u'\n' + lire('/home/claude/salle.css') + u'\n' + lire('/home/claude/comptes.css') + u'\n' + lire('/home/claude/ecoute.css') + u'\n' + lire('/home/claude/encadres.css') + u'\n' + lire('/home/claude/guide.css') + u'\n' + lire('/home/claude/xp.css') + u'\n' + lire('/home/claude/accueil-photo.css'))
moteur = lire('/home/claude/moteur.js')
moteur = moteur[:moteur.index("if(typeof module!=='undefined'")].rstrip()+u'\n'
ui = lire('/home/claude/accueil-photo.js') + u'\n' + lire('/home/claude/ui.js')
cm = lire('/home/claude/coqmoteur.js')
cm = cm[:cm.index("if(typeof module!=='undefined'")].rstrip()+u'\n'
ui = ui + u'\n' + lire('/home/claude/libre.js') + u'\n' + cm + u'\n' + lire('/home/claude/enligne.js') + u'\n' + lire('/home/claude/enligne-modes.js') + u'\n' + lire('/home/claude/enligne-folk.js') + u'\n' + lire('/home/claude/enligne-voix.js') + u'\n' + lire('/home/claude/enligne-comptes.js') + u'\n' + lire('/home/claude/sync.js') + u'\n' + lire('/home/claude/extras.js') + u'\n' + lire('/home/claude/xp.js') + u'\n' + lire('/home/claude/ecoute.js') + u'\n' + lire('/home/claude/encadres.js') + u'\n' + lire('/home/claude/guide.js') + u'\n' + lire('/home/claude/troisd.js') + u'\n' + lire('/home/claude/table3d.js') + u'\n' + lire('/home/claude/fruits3d.js') + u'\n' + lire('/home/claude/ecran.js') + u'\n' + lire('/home/claude/neuf3d.js') + u'\n' + lire('/home/claude/neuf-themes.js') + u'\n' + lire('/home/claude/neuf-stade.js') + u'\n' + lire('/home/claude/neuf-menu.js') + u'\n' + lire('/home/claude/neuf-jeux.js') + u'\n' + lire('/home/claude/neuf-table.js') + u'\n' + lire('/home/claude/neuf-perdu.js') + u'\n' + lire('/home/claude/neuf-fins.js') + u'\n' + lire('/home/claude/neuf-themes-fins.js') + u'\n' + lire('/home/claude/neuf-lumiere.js') + u'\n' + lire('/home/claude/neuf-fruits.js') + u'\n' + lire('/home/claude/neuf-salle.js') + u'\n' + lire('/home/claude/neuf-haut.js') + u'\n' + lire('/home/claude/neuf-comptes.js') + u'\n' + lire('/home/claude/neuf-effets.js') + u'\n' + lire('/home/claude/neuf-sons.js') + u'\n' + lire('/home/claude/robots.js') + u'\n' + lire('/home/claude/nette.js') + u'\n' + lire('/home/claude/tableau3d.js') + u'\n' + lire('/home/claude/menu-oeufs.js') + u'\n' + lire('/home/claude/menu3d.js')
decor = lire('/home/claude/decor.html')

page = u'''<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=1">
<title>Le Coq by Wass v1</title>
<meta name="theme-color" content="#141C42">
<meta name="description" content="Le championnat du Coq : parties en direct, classement, statistiques et titres.">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="mobile-web-app-capable" content="yes">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/icones/apple-touch-icon.png">
<link rel="icon" type="image/png" href="/icones/favicon.png">
<meta name="apple-mobile-web-app-title" content="Le Coq">
<link rel="preload" as="image" href="accueil/bande2.webp" media="(max-width:699px) and (max-aspect-ratio:599/1000), (max-width:899px) and (orientation:landscape)">
<link rel="preload" as="image" href="accueil/pc2.webp" media="(min-width:900px) and (orientation:landscape), (min-width:700px) and (orientation:portrait), (max-width:699px) and (min-aspect-ratio:3/5) and (orientation:portrait)">
<style>
%s
</style>
</head>
<body>
%s
<div id="splash"></div>
<main id="app"></main>
<nav id="nav"></nav>
<div id="modale"></div>
<div id="tiroir"></div>
<div id="toasts"></div>

<script>
(function(){
"use strict";
/* toute l'application vit dans cette fonction : aucune variable ne peut entrer
   en conflit avec une propriete reservee de window (top, name, status...) */
/* Filet de sécurité. Avant le démarrage, une erreur affiche un écran clair avec
   un bouton pour réessayer. Après, l'app reste en place : on garde juste la trace
   de l'erreur (Réglages), sans jamais effacer ce qui est à l'écran. */
function coqTrace(msg,l){
  try{ localStorage.setItem('coq:derniere-erreur',JSON.stringify({m:String(msg).slice(0,300),l:l||0,t:Date.now()})); }catch(e){}
}
window.onerror=function(msg,src,l){
  var m=String(msg||'');
  /* bruits sans conséquence venus du navigateur ou de la page hôte */
  if(/ResizeObserver|Script error|Non-Error promise|AbortError/i.test(m)) return true;
  coqTrace(m,l);
  if(window.__coqPret) return true;
  var b=document.getElementById('splash')||document.getElementById('app')||document.body;
  b.innerHTML='<div style="position:fixed;inset:0;display:flex;align-items:center;justify-content:center;'
    +'background:#0B0420;padding:24px;font:15px/1.6 system-ui;color:#F4F6FC;text-align:center">'
    +'<div><div style="font-size:44px">\\ud83d\\udc13</div>'
    +'<div style="font-size:20px;font-weight:700;margin:8px 0">Le Coq n\\u2019a pas pu d\\u00e9marrer</div>'
    +'<div style="color:#B9B0E6;font-size:13px;margin-bottom:18px">'+m.replace(/</g,'&lt;')+' (ligne '+l+')</div>'
    +'<button onclick="location.reload()" style="font:700 16px system-ui;padding:14px 26px;border-radius:999px;'
    +'border:2px solid #fff;color:#fff;background:linear-gradient(90deg,#FF3BD1,#9B5CFF,#3BF3FF)">R\\u00e9essayer</button>'
    +'<div style="margin-top:14px"><button onclick="try{localStorage.setItem(\\'coq:decor\\',\\'sobre\\')}catch(e){};location.reload()" '
    +'style="font:600 13px system-ui;padding:8px 14px;border-radius:999px;border:1px solid #6B5FB0;color:#B9B0E6;background:none">'
    +'R\\u00e9essayer sans animations</button></div></div></div>';
  return true;
};
if(window.addEventListener) window.addEventListener('unhandledrejection',function(e){
  try{ var r=e&&e.reason; coqTrace(r&&r.message||r&&r.code||'promesse rejet\\u00e9e',0); }catch(x){}
});

%s

%s
})();
</script>
</body>
</html>
'''
ui = ui.replace('/*N3FICHIERS*/{}/*FIN*/', _json.dumps(N3F))
page = page % (css, decor, moteur, ui)

with io.open('/home/claude/championnat.html', 'w', encoding='utf-8') as f:
    f.write(page)

# controles d'integrite
# deux fonctions du meme nom : la derniere ecrase l'autre sans rien dire (les gerbes du jeu en ligne, 28 decembre)
import re as _r, collections as _c
_dbl = [k for k, n in _c.Counter(_r.findall(r'(?m)^(?:async )?function ([A-Za-z0-9_$]+)\(', page)).items() if n > 1]
assert not _dbl, 'fonctions en double : %s' % _dbl
assert page.count('<script>') == 1 and page.count('</script>') == 1
assert page.count('<style>') == 1 and page.count('</style>') == 1
assert page.rstrip().endswith('</html>')
print('assemble : %d octets' % len(page.encode('utf-8')))

# --- version pour la publication claude.ai : la plateforme fournit le squelette ---
import re as _re
corps = page.split('<body>',1)[1].rsplit('</body>',1)[0]
tete = page.split('<head>',1)[1].split('</head>',1)[0]
style = tete[tete.index('<style>'):tete.index('</style>')+8]
art = (u'<title>Le Coq by Wass v1</title>\n'
       u'<meta name="theme-color" content="#141C42">\n'
       u'<meta name="description" content="Le championnat du Coq : parties en direct, classement, statistiques, tournois.">\n'
       u'''<link rel="preload" as="image" href="accueil/bande2.webp" media="(max-width:699px) and (max-aspect-ratio:599/1000), (max-width:899px) and (orientation:landscape)">
<link rel="preload" as="image" href="accueil/pc2.webp" media="(min-width:900px) and (orientation:landscape), (min-width:700px) and (orientation:portrait), (max-width:699px) and (min-aspect-ratio:3/5) and (orientation:portrait)">
'''
       + style + u'\n' + corps.strip() + u'\n')
with io.open('/home/claude/championnat-artefact.html', 'w', encoding='utf-8') as f:
    f.write(art)
assert '<html' not in art and '<body' not in art and art.count('<script>') == 1
print('artefact : %d octets' % len(art.encode('utf-8')))
