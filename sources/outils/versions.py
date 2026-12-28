#!/usr/bin/env python3
"""LE FICHIER DES VERSIONS : python3 versions.py [branche] [--formule pro|max|ultra] [--mois N]
Écrit versions-du-coq.txt à partir de l'historique du dépôt. À refaire à chaque mise en ligne, puis le copier
dans le projet Claude (claude/versions-du-coq.txt) et l'envoyer à Wass. Le dépôt est public : le fichier, lui, n'y va pas."""
import subprocess, datetime as D, sys, re, os
ICI=os.path.dirname(os.path.abspath(__file__)); DEPOT=os.environ.get('DEPOT') or ('/home/claude/coq' if os.path.isdir('/home/claude/coq/.git') else subprocess.check_output(['git','rev-parse','--show-toplevel'],text=True,cwd=ICI).strip())
args=[a for a in sys.argv[1:] if not a.startswith('--')]; BR=args[0] if args else 'origin/main'
def opt(n): return sys.argv[sys.argv.index(n)+1] if n in sys.argv else None
SORTIE=opt('--sortie') or '/home/claude/versions/versions-du-coq.txt'
try:
    from zoneinfo import ZoneInfo; PARIS=ZoneInfo('Europe/Paris')
except Exception: PARIS=None
MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre']
jour=lambda t:'%d%s %s %d'%(t.day,'er' if t.day==1 else '',MOIS[t.month-1],t.year)
heure=lambda t:'%d h %02d'%(t.hour,t.minute)
# ---------- avant GitHub : retrouvé en relisant la conversation, sans heures exactes ----------
DEBUT=D.date(2026,8,22)   # date de création du projet « Jeu Du Coq » dans Claude
AVANT=[
 ("Août et septembre 2026 : le premier jeu, en ligne",[
  "Le tout premier jeu du Coq dans le navigateur : 2 à 5 joueurs, chacun sur son écran, avec les pouvoirs des cartes",
  "Interface moderne, animations quand on pose une carte ou qu'on utilise un pouvoir",
  "Un lien pour jouer, et des robots pour compléter la table",
  "Table ronde façon Uno : on voit le jeu de tout le monde autour de la pioche, on coque seulement à son tour",
  "Rouges et noirs bien séparés, la carte échangée clignote",
  "Site vitrine du jeu, mis en ligne sur Netlify"]),
 ("Novembre 2026, avant le 20 : l'app du championnat",[
  "L'app du championnat : journées de 2 parties, 3 points au vainqueur, 1 point au finaliste, scores et statistiques",
  "Page de démarrage néon « Le championnat du Coq, By Wass » avec le gros bouton Jouer",
  "Page d'explications, trophées, et bonus de −10 pour le vainqueur de la partie 1",
  "Tirages au sort : qui commence, qui distribue, qui note",
  "La Roue du Folklore et ses premiers pouvoirs, annulation d'une manche réparée",
  "Statistiques globales et par joueur, onglet Menu",
  "Profils et badges, vote secret du traître, nouveaux pouvoirs, guide plus clair",
  "Sauvegarde réparée",
  "Plusieurs championnats en même temps, et le mode Tournoi",
  "Dictée des scores avec les surnoms, toute l'app au style de l'accueil"]),
 ("20 novembre 2026 : « Le Coq by Wass v1 »",[
  "Version enregistrée sous le nom « Le Coq by Wass v1 » : règles officielles dans le guide, joker, étoile, chances de départ de chaque carte"]),
 ("Du 20 au 27 novembre 2026",[
  "Historique du folklore, et les pouvoirs tirés à chaque manche",
  "Rôles secrets avec leur remède : le champignon, le paranoïaque, la marionnette",
  "Joueurs ajoutés directement dans chaque mode",
  "Un nouveau rôle à chaque manche, et des cartes secrètes pour les pouvoirs que seul le joueur doit voir",
  "La voix qui annonce les scores, avec son trash talk"])]
H_AVANT, ECH_AVANT = 30, 92     # heures estimées et nombre d'échanges (question, réponse) avant GitHub
# ---------- depuis GitHub ----------
# une ligne « Version: texte simple » dans l'enregistrement remplace le titre ; « Version: - » le cache
TITRES={'0553fc1':"Deux nouveaux décors au choix pour le menu et le mode table : le Panier et Marseille la nuit ; le Dédommagement tire un joueur au sort à chaque manche",'cafcb67':"Le serveur reste éveillé tout seul, même quand personne ne joue",'8337b6e':"Trois idées d'accueil avec le dessin de la bande, au choix",'a83b04e':"Première maquette du jeu en ligne en 3D : la table au Vieux-Port, les cartes en main",
 'edc0c4e':"L'app ouverte dans Claude a elle aussi la nouvelle 3D",'939e2ae':"Règle officielle de l'étoile posée sans la connaître, Coq de feu retiré (il faisait double emploi), 3D bien plus légère, avec la même image",'cd71c2d':'-','01e66a9':'-',
 '47b8e24':"Nouveaux graphismes 3D du menu, sculptés un par un : noyer, laiton, verre, coq à vraies plumes, Marseille au soleil levant"}
CACHE=re.compile(r'^(Tests |Atelier |Outils |Sources complètes|Mise en ligne (demandée|validée|:)|Fusion )')
def propre(s):
    if '\n' in s: return '\n'.join(propre(x) for x in s.split('\n'))
    s=re.sub(r'\s*\((à valider|validé|validée)[^)]*\)','',s); s=re.sub(r',? à valider par Wass','',s); s=re.sub(r'^Essai : ','',s); return s[0].upper()+s[1:]
L=[l.strip('\n').split('\x1f') for l in subprocess.check_output(['git','log','--reverse','--format=%ct%x1f%h%x1f%s%x1f%B%x1e',BR],text=True,cwd=DEPOT).split('\x1e') if l.strip('\n')]
for l in L: l[3]='\n'.join(x.strip() for x in re.findall(r'^Version:[ \t]*(.+)$',l[3],re.M))   # plusieurs lignes « Version: » = plusieurs phrases
C=sorted(((D.datetime.fromtimestamp(int(a),PARIS),h[:7],(TITRES.get(h[:7]) or v or s)) for a,h,s,v in L),key=lambda x:x[0])
SEUIL,TETE=120,60; par={}; seances=0; av=None
for t,h,s in C:
    g=None if av is None else (t-av).total_seconds()/60
    if g is None or g>SEUIL: m=TETE; seances+=1
    else: m=g
    par[t.date()]=par.get(t.date(),0)+m; av=t
H=sum(par.values())/60; TOT=round(H)+H_AVANT; n=0; blocs=[]
for titre,l in AVANT:
    b=[]
    for x in l: n+=1; b.append((n,None,x))
    blocs.append((titre,b))
courant=None
for t,h,s in C:
    if s.strip()=='-' or CACHE.match(s): continue
    n+=1
    if courant!=t.date(): courant=t.date(); blocs.append((jour(t),[]))
    blocs[-1][1].append((n,t,propre(s)))
NB=n; M=D.datetime.now(PARIS)
# ---------- le coût ----------
PRIX={'pro':20,'max':100,'ultra':200}; TTC=1.05   # 1 $ hors taxes fait environ 1,05 euro avec la TVA (21 euros par mois pour Pro, articles francais de juillet a novembre 2026)
f=opt('--formule'); mois=int(opt('--mois') or 0)
if not mois:
    mois=(M.year-DEBUT.year)*12+M.month-DEBUT.month+(1 if M.day>=DEBUT.day else 0)
o=[]; e=o.append
e("LE JEU DU COQ BY WASS"); e("Toutes les versions, les heures de travail et le coût"); e("")
e("Mis à jour le %s à %s. Ce fichier est refait à chaque mise en ligne."%(jour(M),heure(M))); e("Le site : https://le-coq-by-wass.vercel.app"); e("")
e("=== EN BREF ==="); e("")
e("Début du projet : %s (création du projet dans Claude)"%jour(DEBUT)); e("Nombre de versions : %d"%NB); e("Dernière version : n° %d, le %s"%(NB,jour(blocs[-1][1][-1][1])))
e("Temps de travail : environ %d heures"%TOT); e("Site, serveur et outils : 0 €")
e("Abonnement Claude : %s"%("environ %d € avec la TVA (formule %s, %d mois)"%(round(PRIX[f]*mois*TTC),f.capitalize(),mois) if f else "à compléter, voir « Le coût »"))
if f: e("Coût total : environ %d €"%round(PRIX[f]*mois*TTC))
e("")
e("=== LE TEMPS DE TRAVAIL ==="); e("")
e("Depuis le %s : %d h %02d, réparties sur %d séances."%(jour(C[0][0]),int(H),round(H%1*60)%60,seances))
e("Comment je compte : chaque version enregistrée a son heure. J'additionne le temps entre deux versions quand il fait moins de 2 heures, et j'ajoute 1 heure pour le début de chaque séance.")
e("Avant cette date : environ %d heures. C'est une estimation : ces versions n'ont pas d'heure enregistrée. Je pars des %d échanges de la conversation, à 20 minutes chacun, la moyenne mesurée depuis."%(H_AVANT,ECH_AVANT)); e("")
e("Heures par jour :"); [e("%s : %d h %02d"%(jour(d),int(v//60),int(v%60))) for d,v in sorted(par.items(),reverse=True)]; e("")
e("=== LE COÛT ==="); e("")
e("Hébergement du site (Vercel, formule Hobby) : 0 €"); e("Serveur et sauvegardes (Supabase, formule gratuite) : 0 €"); e("Rangement du code (GitHub) : 0 €"); e("Outils (Blender, three.js et les autres) : 0 €, ce sont des logiciels libres"); e("Adresse du site (vercel.app) : 0 €"); e("Premier site du jeu (Netlify) : je ne vois pas ce compte. Leur formule de départ est gratuite."); e("")
if f:
    e("Abonnement Claude, formule %s : environ %d € avec la TVA"%(f.capitalize(),round(PRIX[f]*mois*TTC)))
    e("Comment je compte : %d mois commencés depuis le début du projet, au prix public de %d $ hors taxes par mois, soit %d $ hors taxes. Le montant exact est sur tes factures Claude ; l'utilisation achetée en plus n'est pas comptée."%(mois,PRIX[f],PRIX[f]*mois))
else:
    e("Abonnement Claude : je ne vois pas ta formule d'ici, il manque donc cette ligne. Pour les %d mois commencés depuis le début du projet, aux prix publics du 26 décembre 2026 (hors taxes) :"%mois)
    for k,v in PRIX.items(): e("- %s, %d $ par mois : %d $"%(k.capitalize(),v,v*mois))
e("Cet abonnement sert aussi à tes autres projets : le Coq n'en est qu'une partie."); e("")
e("=== TOUTES LES VERSIONS ==="); e(""); e("La plus récente en haut."); e("")
for titre,l in reversed(blocs):
    e("--- %s ---"%titre); e("")
    for k,t,x in reversed(l): e("n° %d%s :%s"%(k,", "+heure(t) if t else "","".join("\n   - "+y for y in x.split('\n')) if '\n' in x else " "+x))
    e("")
os.makedirs(os.path.dirname(SORTIE),exist_ok=True); open(SORTIE,'w',encoding='utf-8-sig',newline='\r\n').write('\n'.join(o)); print(NB,'versions,',TOT,'heures,',mois,'mois ->',SORTIE)
