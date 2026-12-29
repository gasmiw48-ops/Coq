# Petits outils Blender : objets, matières, rendu
import bpy, numpy as np, math, time, os, sys
from mathutils import Vector, Matrix, Euler
ICI = '/home/claude/refonte3d/'; VUE = 'AgX'
def hexa(h, a=True):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255. for i in (0, 2, 4)]; c = [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]; return tuple(c) + ((1.,) if a else ())
def neuf():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; w = bpy.data.worlds.new('monde'); s.world = w; w.use_nodes = True; return s
def lier(o, parent=None, col=None):
    (col or bpy.context.scene.collection).objects.link(o)
    if parent: o.parent = parent
    return o
def vide(nom, pos=(0, 0, 0), rot=(0, 0, 0), ech=1., parent=None):
    o = bpy.data.objects.new(nom, None); o.location = pos; o.rotation_euler = rot; o.scale = (ech,) * 3 if np.isscalar(ech) else ech; return lier(o, parent)
def maille(nom, V, F, mat=None, col=None, uv=None, attr=None, lisse=True, parent=None, pos=(0, 0, 0), rot=(0, 0, 0), ech=1.):
    V = np.asarray(V, np.float32); F = np.asarray(F, np.int32); k = F.shape[1]; me = bpy.data.meshes.new(nom); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel())
    me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, k, dtype=np.int32)); me.polygons.foreach_set('loop_total', np.full(len(F), k, np.int32))
    if lisse: me.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
    me.update(calc_edges=True)
    if col is not None: a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.hstack([np.asarray(col, np.float32), np.ones((len(V), 1), np.float32)]).ravel())
    if uv is not None: u = me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', np.asarray(uv, np.float32)[F.ravel()].ravel())
    if attr is not None:
        for n, v in attr.items(): a = me.attributes.new(n, 'FLOAT', 'POINT'); a.data.foreach_set('value', np.asarray(v, np.float32))
    me.validate(); o = bpy.data.objects.new(nom, me); o.location = pos; o.rotation_euler = rot; o.scale = (ech,) * 3 if np.isscalar(ech) else ech
    if mat: me.materials.append(mat)
    return lier(o, parent)
def tour(profil, n=64, ferme=False):  # objet tourné : liste de (rayon, hauteur)
    p = np.array(profil, float); a = np.linspace(0, 2 * np.pi, n, endpoint=False); V = np.stack([p[:, None, 0] * np.cos(a), p[:, None, 0] * np.sin(a), np.repeat(p[:, 1:2], n, 1)], -1).reshape(-1, 3); i = np.arange(len(V)).reshape(len(p), n); j = np.roll(i, -1, 1); return V, np.stack([i[:-1], j[:-1], j[1:], i[1:]], -1).reshape(-1, 4)
def arrondir(pts, r=.02, n=5):  # adoucit les angles d'un profil (hors extrémités)
    p = [np.array(q, float) for q in pts]; o = [p[0]]
    for a, b, c in zip(p[:-2], p[1:-1], p[2:]):
        u, v = a - b, c - b; lu, lv = np.linalg.norm(u), np.linalg.norm(v)
        if lu < 1e-6 or lv < 1e-6: o.append(b); continue
        q = min(r, lu * .48, lv * .48); A, B = b + u / lu * q, b + v / lv * q
        for t in np.linspace(0, 1, n): o.append((1 - t) ** 2 * A + 2 * t * (1 - t) * b + t * t * B)
    o.append(p[-1]); return o
def boite(l, p, h, r=.1, seg=6):  # boîte aux arêtes rondes, posée sur z=0, centrée
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = (l, p, h); bpy.ops.object.transform_apply(scale=True); m = o.modifiers.new('b', 'BEVEL'); m.width = r; m.segments = seg; m.limit_method = 'NONE'
    d = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(d)); V = np.zeros(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); bpy.data.objects.remove(o); me.transform(Matrix.Translation((0, 0, h / 2))); me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); return me
def objet(nom, me, mat=None, parent=None, pos=(0, 0, 0), rot=(0, 0, 0), ech=1.):
    if mat:
        me = me if not me.materials else me.copy(); me.materials.clear(); me.materials.append(mat)
    o = bpy.data.objects.new(nom, me); o.location = pos; o.rotation_euler = rot; o.scale = (ech,) * 3 if np.isscalar(ech) else ech; return lier(o, parent)
def modif(o, type, **k):
    m = o.modifiers.new(type.lower(), type)
    for a, v in k.items(): setattr(m, a, v)
    return m
def texte(nom, t, taille, prof, biseau, mat, parent=None, pos=(0, 0, 0), rot=(math.pi / 2, 0, 0), large=None, police='titre.ttf', res=6):
    cu = bpy.data.curves.new(nom, 'FONT'); cu.body = t; cu.font = bpy.data.fonts.load(ICI + 'polices/' + police, check_existing=True); cu.size = taille; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = prof; cu.bevel_depth = biseau; cu.bevel_resolution = 3; cu.resolution_u = res; cu.offset = -biseau * .5; cu.materials.append(mat)
    o = bpy.data.objects.new(nom, cu); o.location = pos; o.rotation_euler = rot; lier(o, parent); bpy.context.view_layer.update()
    if large and o.dimensions.x > large: k = large / o.dimensions.x; o.scale = (k, k, 1)
    return o
# ---------- matières ----------
class Mat:
    """Une matière : des nœuds écrits court. m.n(type, réglages, entrées)"""
    def __init__(s, nom): s.m = bpy.data.materials.new(nom); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.o = s.t.nodes.new('ShaderNodeOutputMaterial')
    def n(s, type, props=None, **ent):
        x = s.t.nodes.new(type if type.startswith('Shader') or type.startswith('Node') else 'ShaderNode' + type)
        for k, v in (props or {}).items(): setattr(x, k, v)
        for k, v in ent.items(): s.met(x, k, v)
        return x
    def met(s, x, k, v):
        i = x.inputs[int(k[1:])] if k[0] == 'i' and k[1:].isdigit() else x.inputs[k.replace('_', ' ')]
        if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, i)
        elif isinstance(v, bpy.types.Node): s.t.links.new(v.outputs[0], i)
        elif isinstance(v, str): i.default_value = hexa(v)
        else: i.default_value = v
    def rampe(s, fac, *arrets, interp='LINEAR'):
        x = s.n('ValToRGB', i0=fac); r = x.color_ramp; r.interpolation = interp
        while len(r.elements) < len(arrets): r.elements.new(.5)
        for e, (p, c) in zip(r.elements, arrets): e.position = p; e.color = hexa(c) if isinstance(c, str) else ((c, c, c, 1) if np.isscalar(c) else c)
        return x
    def math(s, op, a, b=0., c=0.): x = s.n('Math', {'operation': op}); s.met(x, 'i0', a); s.met(x, 'i1', b); s.met(x, 'i2', c) if op in ('MULTIPLY_ADD', 'SMOOTH_MIN', 'SMOOTH_MAX', 'COMPARE') else None; return x.outputs[0]
    def entre(s, v, a, b, c=0., d=1., doux=True): x = s.n('MapRange', {'interpolation_type': 'SMOOTHSTEP' if doux else 'LINEAR'}); s.met(x, 'i0', v); [s.met(x, 'i%d' % (i + 1), q) for i, q in enumerate((a, b, c, d))]; return x.outputs[0]
    def mel(s, f, a, b, mode='MIX'):
        x = s.t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = mode; e = [i for i in x.inputs if i.type == 'RGBA']; k = [i for i in x.inputs if i.type == 'VALUE'][0]
        for i, v in ((k, f), (e[0], a), (e[1], b)):
            if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, i)
            elif isinstance(v, bpy.types.Node): s.t.links.new(v.outputs[0], i)
            else: i.default_value = hexa(v) if isinstance(v, str) else v
        return [i for i in x.outputs if i.type == 'RGBA'][0]
    def coord(s, quoi='Object', ech=None):
        c = s.n('TexCoord').outputs[quoi]
        if ech is None: return c
        return s.n('Mapping', Vector=c, Scale=ech if not np.isscalar(ech) else (ech,) * 3).outputs[0]
    def bruit(s, ech=5., det=4., rug=.55, dist=0., vec=None): return s.n('TexNoise', Scale=ech, Detail=det, Roughness=rug, Distortion=dist, **({'Vector': vec} if vec is not None else {})).outputs[0]
    def bosse(s, h, force=.2, dist=.02, base=None): return s.n('Bump', Strength=force, Distance=dist, Height=h, **({'Normal': base} if base is not None else {})).outputs[0]
    def bsdf(s, **e): return s.n('BsdfPrincipled', **e)
    def fin(s, x, disp=None): s.t.links.new(x.outputs[0], s.o.inputs[0]); disp is not None and s.t.links.new(disp, s.o.inputs[2]); return s.m
# ---------- rendu ----------
def camera(pos, vise, focale=50., flou=None, ouv=2.8, larg=None):
    c = bpy.data.cameras.new('cam'); c.lens = focale; c.sensor_fit = 'VERTICAL'; c.sensor_height = 36; o = bpy.data.objects.new('cam', c); o.location = pos; o.rotation_euler = (Vector(vise) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); lier(o); bpy.context.scene.camera = o
    if flou: c.dof.use_dof = True; c.dof.focus_distance = flou; c.dof.aperture_fstop = ouv
    return o
def aire(pos, vise, taille, watts, coul='#FFFFFF', forme='DISK', visible=False):
    l = bpy.data.lights.new('aire', 'AREA'); l.energy = watts; l.color = hexa(coul, False); l.shape = forme; l.size = taille; o = bpy.data.objects.new('aire', l); o.location = pos; o.rotation_euler = (Vector(vise) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = visible; return lier(o)
def soleil(dir_, force, coul, angle=.6):
    l = bpy.data.lights.new('soleil', 'SUN'); l.energy = force; l.color = hexa(coul, False); l.angle = math.radians(angle); o = bpy.data.objects.new('soleil', l); o.rotation_euler = (-Vector(dir_)).to_track_quat('-Z', 'Y').to_euler(); return lier(o)
def rendre(fichier, l, h, ech=64, expo=0., look='AgX - High Contrast', bruit=.02, rebonds=(8, 3, 4, 8), clamp=6.):
    s = bpy.context.scene; r = s.render; r.resolution_x, r.resolution_y, r.resolution_percentage = l, h, 100; c = s.cycles; c.samples = ech; c.use_adaptive_sampling = True; c.adaptive_threshold = bruit; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces = rebonds; c.transparent_max_bounces = 12; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = clamp; c.blur_glossy = .5; r.use_persistent_data = False; r.threads_mode = 'AUTO'
    s.view_settings.view_transform = VUE; s.view_settings.exposure = expo
    try: s.view_settings.look = look
    except Exception as e: print('LOOK', e, [x.identifier for x in s.view_settings.bl_rna.properties['look'].enum_items])
    r.image_settings.file_format = 'PNG'; r.filepath = fichier; t = time.time(); bpy.ops.render.render(write_still=True); print('RENDU', os.path.basename(fichier), round(time.time() - t, 1), 's', flush=True)
