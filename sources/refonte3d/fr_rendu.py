# Vignettes des fruits (Cycles, fond transparent) : python3 fr_rendu.py [cles|tout] [taille] [échantillons] [dossier]
import sys, os; from outils import *; import fruits; from fr_outils import li, hx
def peau():
    m=Mat('peau'); at=lambda n:m.n('Attribute',{'attribute_name':n}).outputs['Fac']; c=m.n('VertexColor',{'layer_name':'Col'}).outputs[0]; p=m.coord(); g=m.bruit(60.,3.,.6,vec=p); me=at('me'); ve=at('ve')
    b=m.bsdf(Base_Color=c,Roughness=at('ru'),Metallic=me,Coat_Weight=ve,Coat_Roughness=.05,Coat_IOR=1.5,Subsurface_Weight=m.math('MULTIPLY',m.math('SUBTRACT',1.,me),.16),Subsurface_Radius=(1.,.45,.25),Subsurface_Scale=.07,Normal=m.bosse(g,.05,.004)); return m.fin(b)
def lueur(): m=Mat('lueur'); c=m.n('VertexColor',{'layer_name':'Col'}).outputs[0]; return m.fin(m.n('Emission',Color=c,Strength=m.math('MULTIPLY',m.n('Attribute',{'attribute_name':'ru'}).outputs['Fac'],1.05)))
def verre2(): 
    m=Mat('verre2'); c=m.n('VertexColor',{'layer_name':'Col'}).outputs[0]; b=m.bsdf(Base_Color=c,Roughness=.02,IOR=1.35,Transmission_Weight=1.,Coat_Weight=.4); t=m.n('BsdfTransparent',Color=m.mel(.55,c,'#FFFFFF')); return m.fin(m.n('MixShader',i0=.42,i1=b,i2=t))
def monter(f,g=None):
    P,E,W=peau(),lueur(),verre2(); g=g or vide('fruit')
    for l,mt in ((f.o,P),(f.e,E),(f.v,W)):
        for i,p in enumerate(l): maille('p%d'%i,p['V'],p['F'],mt,col=li(p['c']),attr=dict(ru=p['m'][:,0],me=p['m'][:,1],ve=p['m'][:,2]),parent=g)
    return g
def studio():
    s=bpy.context.scene; s.render.film_transparent=True; w=s.world; n=w.node_tree; n.nodes.clear(); o=n.nodes.new('ShaderNodeOutputWorld'); b=n.nodes.new('ShaderNodeBackground'); t=n.nodes.new('ShaderNodeTexCoord'); x=n.nodes.new('ShaderNodeSeparateXYZ'); r=n.nodes.new('ShaderNodeValToRGB'); n.links.new(t.outputs['Generated'],x.inputs[0]); mr=n.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-1; n.links.new(x.outputs[2],mr.inputs[0]); n.links.new(mr.outputs[0],r.inputs[0])
    e=r.color_ramp; e.elements[0].position=0; e.elements[0].color=hexa('#1A1438'); e.elements[1].position=1; e.elements[1].color=hexa('#6E7FD8'); q=e.elements.new(.5); q.color=hexa('#F2A27E'); n.links.new(r.outputs[0],b.inputs[0]); b.inputs[1].default_value=.55; n.links.new(b.outputs[0],o.inputs[0])
    aire((-4.2,-5.2,5.4),(0,0,0),3.4,620,'#FFF0DC'); aire((5.2,-3.4,1.2),(0,0,0),3.,170,'#B9C8FF'); aire((3.6,4.4,3.6),(0,0,.2),2.2,620,'#FF9A4A'); aire((-4.2,4.2,1.4),(0,0,0),2.2,420,'#6E8BFF'); aire((0,-3.5,-4.5),(0,0,0),3.,70,'#FF8FB0')
def cadre(V,m=.965):  # la caméra se place pour que le fruit remplisse l'image, sans rien couper
    dr=np.array([-.06,-1.,.13]); dr/=np.linalg.norm(dr); fw=-dr; ri=np.cross(fw,[0,0,1.]); ri/=np.linalg.norm(ri); up=np.cross(ri,fw); T=math.tan(math.radians(14)); c=(V.min(0)+V.max(0))/2; d=6.
    for _ in range(12):
        q=V-(c+dr*d); z=q@fw; x,y=q@ri/z,q@up/z; mx_,my=(x.max()+x.min())/2,(y.max()+y.min())/2; c=c+(ri*mx_+up*my)*d; e=max(x.max()-x.min(),y.max()-y.min())/2; d*=e/(T*m)
    return tuple(c+dr*d),tuple(c),36/(2*T)
def main():
    a=sys.argv[1:]; K=list(fruits.F) if not a or a[0]=='tout' else a[0].split(','); T=int(a[1]) if len(a)>1 else 300; S=int(a[2]) if len(a)>2 else 24; D=a[3] if len(a)>3 else ICI+'sorties/fruits'; os.makedirs(D,exist_ok=True)
    for k in K:
        neuf(); f=fruits.F[k](); g=monter(f); V=np.vstack([p['V'] for p in f.o+f.e+f.v]); an=getattr(f,'ang',0.); g.rotation_euler=(0,0,an); co,si=math.cos(an),math.sin(an); V=V@np.array([[co,si,0],[-si,co,0],[0,0,1.]]); studio(); cam=camera(*cadre(V)); rendre('%s/%s.png'%(D,k),T,T,S,.15,bruit=.03)
if __name__=='__main__': main()
