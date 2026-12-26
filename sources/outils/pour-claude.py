# Prépare la page pour l'app Claude : python3 pour-claude.py DEPOT SORTIE
# Dans Claude, les fichiers .bin ne sont pas servis à la page : on les écrit en base64 dans des .txt, et la page le sait.
import base64, os, re, shutil, sys
D,S=sys.argv[1:3]; shutil.rmtree(S,ignore_errors=True); os.makedirs(S+'/3d'); shutil.copytree(D+'/accueil',S+'/accueil'); s=open(D+'/index.html',encoding='utf-8').read()
for f in sorted(os.listdir(D+'/3d')):
    if f.endswith('.bin'):
        t=f[:-4]+'.txt'; open(S+'/3d/'+t,'w').write(base64.b64encode(open(D+'/3d/'+f,'rb').read()).decode()); assert '"3d/'+f+'"' in s, f; s=s.replace('"3d/'+f+'"','"3d/'+t+'"')
    else: shutil.copy(D+'/3d/'+f,S+'/3d/'+f)
m='<meta name="claude:search" content="Appli du jeu de cartes le Coq : elle compte les points d’un championnat, d’une partie libre ou d’une soirée folklore, avec une roue des pouvoirs, une machine à sous et des fruits défendus. On y trouve aussi un mode table en 3D, des profils avec niveaux, un guide des règles et une table de jeu 3D contre des robots. Fond bleu nuit, boutons rouges, décor de port au soleil levant. Autres noms : compteur de points, feuille de score, jeu du coq.">'
t=re.search(r'<title>[^<]*</title>',s).group(0); s=s.replace(t,t+'\n'+m,1); assert not re.search(r'"3d/[^"]+\.bin"',s); open(S+'/index.html','w',encoding='utf-8').write(s); print(len(os.listdir(S+'/3d')),'fichiers 3D',round(sum(os.path.getsize(S+'/3d/'+f) for f in os.listdir(S+'/3d'))/1e6,1),'Mo')
