# Les matières de la refonte : film d'animation (formes douces, couleurs franches) + objet précieux (laiton, bois verni, verre épais, émail)
from outils import *

def plume():
    m = Mat('plume'); c = m.n('VertexColor', {'layer_name': 'Col'}).outputs[0]; iri = m.n('Attribute', {'attribute_name': 'iri'}).outputs['Fac']; met = m.n('Attribute', {'attribute_name': 'met'}).outputs['Fac']; uv = m.n('UVMap').outputs[0]
    # les barbes : fines lignes en biais de part et d'autre du rachis
    x = m.n('SeparateXYZ', Vector=uv); v = m.math('ABSOLUTE', m.math('SUBTRACT', x.outputs[1], .5)); l = m.math('SINE', m.math('MULTIPLY', m.math('SUBTRACT', x.outputs[0], m.math('MULTIPLY', v, .55)), 150.)); l2 = m.math('MULTIPLY_ADD', l, .5, .5)
    f = m.n('LayerWeight', Blend=.35).outputs[1]; reflet = m.rampe(f, (0., '#0F8F78'), (.35, '#1C6FB8'), (.7, '#6A35B0'), (1., '#C04A9A')); c2 = m.mel(m.math('MULTIPLY', iri, .30), c, m.mel(.75, reflet, m.mel(.5, c, '#7FFFE0', 'SCREEN'), 'MULTIPLY'), 'SCREEN')
    c3 = m.mel(m.math('MULTIPLY', m.math('SUBTRACT', 1., l2), .22), c2, '#000000'); b = m.bsdf(Base_Color=c3, Roughness=m.math('SUBTRACT', m.entre(iri, 0., 1., .46, .27), m.math('MULTIPLY', met, .14)), Metallic=m.math('MULTIPLY_ADD', iri, .35, m.math('MULTIPLY', met, .62)), Specular_IOR_Level=.45, Sheen_Weight=.25, Sheen_Roughness=.35, Sheen_Tint='#FFE0B8', Normal=m.bosse(l2, .28, .004))
    t = m.n('BsdfTranslucent', Color=m.mel(.35, c, '#FF9A3A', 'SCREEN')); s = m.n('MixShader', i0=m.math('MULTIPLY', m.math('SUBTRACT', 1., m.math('MULTIPLY', iri, .8)), .24), i1=b, i2=t); return m.fin(s)
def chair(c1='#B80510', c2='#6E0109', nom='chair'):
    m = Mat(nom); p = m.coord(); g = m.bruit(95., 3., .6, vec=p); g2 = m.bruit(14., 3., .5, vec=p); c = m.mel(m.math('MULTIPLY', m.entre(g2, .35, .7), .45), c1, c2); b = m.bsdf(Base_Color=c, Roughness=.50, Subsurface_Weight=.22, Subsurface_Radius=(1., .12, .05), Subsurface_Scale=.020, Specular_IOR_Level=.30, Coat_Weight=.10, Coat_Roughness=.25, Normal=m.bosse(g, .16, .003)); return m.fin(b)
def corne(c1='#F3B544', c2='#C97A1C', nom='corne', rug=.28):
    m = Mat(nom); p = m.coord(); g = m.bruit(26., 4., .6, vec=p); b = m.bsdf(Base_Color=m.mel(m.entre(g, .3, .75), c1, c2), Roughness=rug, Subsurface_Weight=.2, Subsurface_Radius=(1., .5, .2), Subsurface_Scale=.02, Coat_Weight=.4, Coat_Roughness=.12, Normal=m.bosse(g, .12, .004)); return m.fin(b)
def ecailles():  # pattes : petites plaques
    m = Mat('ecailles'); p = m.coord('Object', (46., 46., 74.)); v = m.n('TexVoronoi', {'feature': 'DISTANCE_TO_EDGE'}, Vector=p, Scale=1.).outputs[0]; h = m.entre(v, 0., .18); b = m.bsdf(Base_Color=m.mel(h, '#C07A1E', '#F6B93C'), Roughness=.36, Subsurface_Weight=.15, Subsurface_Radius=(1., .5, .2), Subsurface_Scale=.015, Coat_Weight=.25, Coat_Roughness=.2, Normal=m.bosse(h, .7, .006)); return m.fin(b)
def oeil(sens):  # iris ambré, pupille ronde, cornée brillante ; sens : direction du regard dans l'œil
    m = Mat('oeil'); p = m.coord(); n = m.n('VectorMath', {'operation': 'NORMALIZE'}, i0=p).outputs[0]; d = m.n('VectorMath', {'operation': 'DOT_PRODUCT'}, i0=n, i1=sens).outputs[1]; a = m.math('ARCCOSINE', d); r = m.bruit(60., 2., .6, vec=p); k = m.math('MULTIPLY_ADD', r, .10, a)
    c = m.rampe(m.math('DIVIDE', k, 1.6), (0., '#050404'), (.262, '#050404'), (.285, '#8A2A04'), (.40, '#F08A12'), (.50, '#FFC23A'), (.555, '#5A1C04'), (.58, '#140806'), (.62, '#F7EFE2'), (1., '#EADCCB')); b = m.bsdf(Base_Color=c, Roughness=.25, Coat_Weight=1., Coat_Roughness=.015, Coat_IOR=1.6, Emission_Color=c, Emission_Strength=.12); return m.fin(b)
def laiton(c='#E9A83C', rug=.2, usure=.55, nom='laiton'):  # laiton poli, plus sombre dans les creux, plus clair sur les arêtes, micro-rayures
    m = Mat(nom); p = m.coord(); g = m.bruit(6., 6., .62, vec=p); g2 = m.bruit(70., 2., .5, vec=p); geo = m.n('NewGeometry').outputs['Pointiness']; cr = m.entre(geo, .44, .50); ar = m.entre(geo, .515, .56); ray = m.bruit(1., 3., .7, vec=m.coord('Object', (220., 220., 9.)))
    c1 = m.mel(m.math('MULTIPLY', m.math('SUBTRACT', 1., cr), usure), c, '#3A1C08'); c1 = m.mel(m.math('MULTIPLY', m.entre(g, .52, .78), usure * .45), c1, '#8A4E16'); c1 = m.mel(m.math('MULTIPLY', ar, .6), c1, '#FFE0A0')
    b = m.bsdf(Base_Color=c1, Metallic=1., Roughness=m.math('MULTIPLY_ADD', m.entre(g, .3, .75), .16, rug - .04), Normal=m.bosse(m.math('ADD', g2, ray), .05, .002)); return m.fin(b)
def bois(c1='#7A3414', c2='#2E0F06', nom='bois', ech=1.):  # noyer verni : veines, pores, vernis profond
    m = Mat(nom); p = m.coord('Object', (1.1 * ech, 5.5 * ech, 5.5 * ech)); d = m.bruit(1.6, 3., .5, vec=p); w = m.n('TexWave', {'wave_type': 'RINGS', 'rings_direction': 'X', 'wave_profile': 'SAW'}, Vector=p, Scale=.75, Distortion=5.5, Detail=3., Detail_Scale=1.3).outputs[1]; f = m.bruit(1., 5., .7, vec=m.coord('Object', (5. * ech, 90. * ech, 90. * ech)))
    k = m.math('ADD', m.math('MULTIPLY', w, .55), m.math('MULTIPLY', f, .5)); c = m.rampe(k, (.12, c2), (.45, m_mix(c1, c2, .35)), (.75, c1), (1., m_mix(c1, '#E09A50', .35))); c = m.mel(m.math('MULTIPLY', m.entre(d, .4, .8), .35), c, c2)
    b = m.bsdf(Base_Color=c, Roughness=.42, Coat_Weight=1., Coat_Roughness=.045, Coat_IOR=1.55, Normal=m.bosse(f, .10, .003), Specular_IOR_Level=.4); return m.fin(b)
def m_mix(a, b, t): a, b = hexa(a), hexa(b); return tuple(a[i] * (1 - t) + b[i] * t for i in range(3)) + (1.,)
def email(c, c2=None, nom='email', coat=1., spec=.5, bord=.5):  # émail grand feu : couleur profonde sous une couche de verre
    m = Mat(nom); p = m.coord(); g = m.bruit(3.2, 5., .6, .4, vec=p); g2 = m.bruit(140., 2., .5, vec=p); geo = m.n('NewGeometry').outputs['Pointiness']; k = m.mel(m.entre(g, .32, .72), c, c2 or m_mix(c, '#000000', .45)); k = m.mel(m.math('MULTIPLY', m.entre(geo, .50, .55), bord), k, m_mix(c, '#FFFFFF', .55))
    b = m.bsdf(Base_Color=k, Roughness=.35 if coat > .5 else .5, Specular_IOR_Level=spec, Coat_Weight=coat, Coat_Roughness=.04, Coat_IOR=1.5, Subsurface_Weight=.12, Subsurface_Radius=(1., 1., 1.), Subsurface_Scale=.03, Normal=m.bosse(g2, .025, .003)); return m.fin(b)
def pierre(mer=0.):  # calcaire des calanques : blanc chaud, usé, mouillé et mousseux près de l'eau
    m = Mat('pierre'); p = m.n('NewGeometry').outputs['Position']; z = m.n('SeparateXYZ', Vector=p).outputs[2]; g = m.bruit(2.6, 8., .62, .3, vec=p); g2 = m.bruit(17., 6., .7, vec=p); v = m.n('TexVoronoi', Vector=p, Scale=26.).outputs[0]; tr = m.entre(v, .02, .16); geo = m.n('NewGeometry').outputs['Pointiness']
    c = m.mel(m.entre(g, .3, .72), '#F6E2BE', '#D6AE7E'); c = m.mel(m.math('MULTIPLY', m.entre(geo, .485, .43), .55), c, '#7A5638'); c = m.mel(m.math('MULTIPLY', m.entre(geo, .51, .56), .5), c, '#FFF6E6'); c = m.mel(m.math('MULTIPLY', m.math('SUBTRACT', 1., tr), .35), c, '#8E6A4A')
    zz = m.math('ADD', z, m.math('MULTIPLY', m.math('SUBTRACT', g, .5), .9)); mou = m.entre(zz, mer + .62, mer + .05); mousse = m.math('MULTIPLY', m.entre(zz, mer + .50, mer + .12), m.entre(g2, .40, .62)); c = m.mel(m.math('MULTIPLY', mou, .60), c, '#5A4632'); c = m.mel(m.math('MULTIPLY', mousse, .85), c, '#2F4A22')
    h = m.math('ADD', m.math('MULTIPLY', g2, .6), m.math('MULTIPLY', tr, .35)); b = m.bsdf(Base_Color=c, Roughness=m.entre(mou, 0., 1., .72, .22), Specular_IOR_Level=.45, Coat_Weight=m.math('MULTIPLY', mou, .6), Coat_Roughness=.1, Normal=m.bosse(h, .55, .03)); return m.fin(b)
def verre(teinte='#EAF7F2', rug=.0, nom='verre'):
    m = Mat(nom); g = m.bruit(1.7, 2., .5, vec=m.coord()); b = m.bsdf(Base_Color=teinte, Roughness=rug, IOR=1.46, Transmission_Weight=1., Normal=m.bosse(g, .06, .03)); lp = m.n('LightPath'); t = m.n('BsdfTransparent', Color=m_mix(teinte, '#FFFFFF', .5)); return m.fin(m.n('MixShader', i0=m.math('MAXIMUM', lp.outputs['Is Shadow Ray'], lp.outputs['Is Diffuse Ray']), i1=b, i2=t))
def gelee(c, force=1.6, nom='gelee'):  # le fond lumineux du bocal, à la couleur du mode
    m = Mat(nom); f = m.n('LayerWeight', Blend=.4).outputs[1]; b = m.bsdf(Base_Color=c, Roughness=.08, IOR=1.38, Transmission_Weight=.55, Emission_Color=c, Emission_Strength=force, Coat_Weight=1., Coat_Roughness=.03); return m.fin(b)
def lumiere(c, force=6., nom='lumiere'): m = Mat(nom); return m.fin(m.n('Emission', Color=c, Strength=force))
def velours(c, nom='velours'): m = Mat(nom); g = m.bruit(180., 2., .6, vec=m.coord()); return m.fin(m.bsdf(Base_Color=c, Roughness=.95, Sheen_Weight=1., Sheen_Roughness=.3, Sheen_Tint=m_mix(c, '#FFFFFF', .6), Normal=m.bosse(g, .35, .006)))
def nacre(nom='nacre'):  # lettres : ivoire poli
    m = Mat(nom); g = m.bruit(9., 4., .6, vec=m.coord()); return m.fin(m.bsdf(Base_Color=m.mel(m.entre(g, .3, .75), '#FFF4DE', '#F0D9B2'), Roughness=.25, Coat_Weight=.8, Coat_Roughness=.06, Subsurface_Weight=.35, Subsurface_Radius=(1., .75, .5), Subsurface_Scale=.03))

def dore(c='#FFC14A', rug=.17, nom='dore'):  # or simple, pour la statue et les médailles
    m = Mat(nom); g = m.bruit(5., 5., .6, vec=m.coord()); return m.fin(m.bsdf(Base_Color=m.mel(m.math('MULTIPLY', m.entre(g, .5, .8), .4), c, '#A8641C'), Metallic=1., Roughness=m.math('MULTIPLY_ADD', m.entre(g, .3, .75), .14, rug)))
def liquide(c, force=.9, nom='liquide'):  # le jus de la jauge : coloré, transparent, lumineux
    m = Mat(nom); f = m.n('LayerWeight', Blend=.35).outputs[1]; b = m.bsdf(Base_Color=c, Roughness=.03, IOR=1.34, Transmission_Weight=.72, Emission_Color=c, Emission_Strength=force, Coat_Weight=.6, Coat_Roughness=.02); lp = m.n('LightPath'); t = m.n('BsdfTransparent', Color=m_mix(c, '#FFFFFF', .35)); return m.fin(m.n('MixShader', i0=lp.outputs['Is Shadow Ray'], i1=b, i2=t))
def image(f, rug=.35, coat=.3, nom='image', emi=0.):  # une image posée sur la forme (UV)
    m = Mat(nom); x = m.n('TexImage', {'image': bpy.data.images.load(f, check_existing=True), 'extension': 'EXTEND'}, Vector=m.coord('UV')).outputs[0]; return m.fin(m.bsdf(Base_Color=x, Roughness=rug, Coat_Weight=coat, Coat_Roughness=.08, Emission_Color=x, Emission_Strength=emi))
