# Poly Haven (objets et matières scannés, licence CC0) : python3 ph.py vignettes models a,b,c | prendre models nom 1k
import json,sys,os,urllib.request,concurrent.futures as cf
R='/home/claude/ph/'; UA={'User-Agent':'le-coq-maquettes/1.0'}
def lire(u,t=60): return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=t).read()
def garder(u,f):
    if os.path.exists(f) and os.path.getsize(f)>0: return f
    os.makedirs(os.path.dirname(f),exist_ok=True); d=lire(u,180); open(f+'.t','wb').write(d); os.replace(f+'.t',f); return f
def fiche(n):
    f=R+'fiches/%s.json'%n; garder('https://api.polyhaven.com/files/%s'%n,f); return json.load(open(f))
def hdri(n,q='2k'): return garder(fiche(n)['hdri'][q]['hdr']['url'],R+'hdri/%s_%s.hdr'%(n,q))
def modele(n,q='1k'):  # le .blend et ses textures
    b=fiche(n)['blend'][q]['blend']; d=R+'modeles/%s_%s/'%(n,q); f=garder(b['url'],d+os.path.basename(b['url'])); L=[(v['url'],d+k) for k,v in b.get('include',{}).items()]
    with cf.ThreadPoolExecutor(6) as e: list(e.map(lambda a:garder(*a),L))
    return f
def texture(n,q='2k',quoi=('Diffuse','nor_gl','Rough','Displacement','AO','arm')):
    j=fiche(n); o={}
    for k in quoi:
        if k in j and q in j[k]: g=j[k][q]; x='jpg' if 'jpg' in g else 'png'; o[k]=garder(g[x]['url'],R+'tex/%s_%s_%s.%s'%(n,k,q,x))
    return o
def vignettes(t,noms,f,c=8,s=200):
    from PIL import Image,ImageDraw; import io; J=json.load(open(R+'liste_%s.json'%t)); noms=[n for n in noms if n in J]; o=Image.new('RGB',(c*(s+6),((len(noms)-1)//c+1)*(s+22)),'#e8e8e8'); d=ImageDraw.Draw(o)
    def un(n):
        try: return Image.open(io.BytesIO(lire(J[n]['thumbnail_url'].split('?')[0]+'?width=%d&height=%d'%(s,s)))).convert('RGBA')
        except Exception as e: return None
    with cf.ThreadPoolExecutor(8) as e: I=list(e.map(un,noms))
    for i,(n,m) in enumerate(zip(noms,I)):
        x,y=(i%c)*(s+6),(i//c)*(s+22)
        if m: m.thumbnail((s,s)); o.paste(m,(x+(s-m.width)//2,y),m)
        d.text((x+2,y+s+4),n[:32],fill='#000')
    o.save(f,quality=85); print(f,o.size,len(noms))
if __name__=='__main__':
    a=sys.argv
    if a[1]=='vignettes': vignettes(a[2],a[3].split(','),a[4],int(a[5]) if len(a)>5 else 8)
    else: [print({'models':modele,'hdris':hdri,'textures':texture}[a[2]](n,a[4] if len(a)>4 else '1k')) for n in a[3].split(',')]
