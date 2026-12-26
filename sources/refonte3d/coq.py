# LE COQ — sculpté par le calcul (champs de distance), puis habillé de vraies plumes une par une.
# Repère : x vers l'avant (tête), y vers sa gauche, z vers le haut. Hauteur totale : environ 1,2.
import numpy as np
from skimage import measure
R = np.random.default_rng(4)

# ---------- petites fonctions ----------
def lisse(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def norm(v, ax=-1): return v / np.maximum(np.linalg.norm(v, axis=ax, keepdims=True), 1e-9)
def hexa(h): h = h.lstrip('#'); c = np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255.; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def mel(a, b, t): t = np.asarray(t)[..., None]; return a * (1 - t) + b * t

# ---------- champs de distance ----------
def ell(P, c, r, rot=0.):  # ellipsoïde, tourné autour de y
    q = P - np.array(c)
    if rot: co, si = np.cos(rot), np.sin(rot); q = np.stack([q[..., 0] * co + q[..., 2] * si, q[..., 1], -q[..., 0] * si + q[..., 2] * co], -1)
    r = np.array(r); k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1); return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
def cap(P, a, b, ra, rb):  # capsule qui s'affine
    a, b = np.array(a), np.array(b); ab = b - a; t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1); return np.linalg.norm(P - a - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t)
def un(a, b, k):  # réunion douce
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def tailler(f, mini, maxi, pas):  # le champ devient un volume
    ax = [np.arange(mini[i], maxi[i] + pas, pas) for i in range(3)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).astype(np.float32); d = f(G)
    V, F, N, _ = measure.marching_cubes(d, 0, spacing=(pas,) * 3); return V + np.array(mini), F[:, ::-1]

# ---------- la ligne de vie : du bec à la queue ; elle donne le sens des plumes ----------
EP = np.array([[.31, 0, 1.03], [.245, 0, 1.0], [.205, 0, .87], [.165, 0, .75], [.10, 0, .635], [-.02, 0, .565], [-.17, 0, .575], [-.30, 0, .64]])
def spline(P, n=240):
    P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(P) - 2):
        t = np.linspace(0, 1, n // (len(P) - 3), endpoint=False)[:, None]; a, b, c, d = P[i - 1], P[i], P[i + 1], P[i + 2]
        o.append(.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (-a + 3 * b - 3 * c + d) * t ** 3))
    return np.vstack(o)
EL = spline(EP); ET = norm(np.gradient(EL, axis=0)); ES = np.linspace(0, 1, len(EL))
def sur_ligne(P):
    from scipy.spatial import cKDTree
    _, i = cKDTree(EL).query(P); return ES[i], ET[i], EL[i]

def corps(P):
    d = ell(P, (.115, 0, .515), (.185, .162, .19)); d = un(d, ell(P, (-.03, 0, .49), (.235, .16, .165), .2), .07)
    d = un(d, ell(P, (-.20, 0, .56), (.125, .10, .095)), .07)
    d = un(d, cap(P, (.125, 0, .60), (.172, 0, .75), .135, .098), .08); d = un(d, cap(P, (.172, 0, .75), (.208, 0, .88), .098, .074), .05); d = un(d, cap(P, (.208, 0, .88), (.235, 0, .97), .074, .068), .04)
    d = un(d, ell(P, (.25, 0, .995), (.088, .068, .074)), .035)
    Q = P.copy(); Q[..., 1] = np.abs(Q[..., 1]); d = un(d, cap(Q, (-.0, .092, .44), (.028, .10, .275), .102, .045), .05); return d

# ---------- une plume ----------
def gabarit(nu, nv):
    u = np.linspace(0, 1, nu) ** .92; v = np.linspace(-1, 1, nv); U, V = np.meshgrid(u, v, indexing='ij'); i = np.arange(nu * nv).reshape(nu, nv)
    F = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); return U.ravel(), V.ravel(), F
def profil(u, forme):
    if forme == 'ronde': return np.where(u < .58, .30 + .70 * lisse(0, .58, u), np.sqrt(np.clip(1 - (np.clip(u - .58, 0, 1) / .42) ** 2.3, 0, 1)))
    if forme == 'lance': return np.clip(np.sin(np.pi * np.clip(u, 0, 1) ** .55), 0, 1) ** .85 * (1 - .15 * u) + .10 * (1 - u)
    if forme == 'longue': return np.clip(1 - np.exp(-u * 9), 0, 1) * np.clip(1 - u ** 7, 0, 1) ** .55 + .06 * (1 - u)
    if forme == 'faucille': return np.clip(1 - np.exp(-u * 7), 0, 1) * np.clip(1 - u ** 3.2, 0, 1) ** .8 + .05 * (1 - u)
class Plumes:
    def __init__(s): s.V, s.F, s.C, s.UV, s.I, s.M, s.n = [], [], [], [], [], [], 0
    def ajoute(s, pos, X, N, L, W, forme, couleur, iri=0., courbe=.12, creux=.18, nu=9, nv=5, dent=.05, met=0.):
        U, V, F = gabarit(nu, nv); w = profil(U, forme); r = R.random(); d = 1 + dent * np.sin(U * 57 + r * 40 + 9 * np.abs(V)) * (np.abs(V) > .9)
        X = norm(np.asarray(X)); N = norm(np.asarray(N) - X * np.dot(N, X)); Y = np.cross(N, X)
        x = L * U; y = W * w * V * d; z = -courbe * L * U ** 2 - creux * W * w * V ** 2 + .05 * W * w * np.exp(-(V / .16) ** 2)
        s.V.append(np.asarray(pos) + x[:, None] * X + y[:, None] * Y + z[:, None] * N); s.F.append(F + s.n); s.n += len(U)
        s.C.append(couleur(U, V, r)); s.UV.append(np.stack([U * L / W * .5, V * .5 + .5], -1)); s.I.append(np.full(len(U), iri, np.float32)); s.M.append(met * lisse(.35, .95, U))
    def ruban(s, pts, N0, W, forme, couleur, iri=1., creux=.35, nv=7):  # grande plume qui suit une courbe
        pts = np.asarray(pts); nu = len(pts); T = norm(np.gradient(pts, axis=0)); u = np.linspace(0, 1, nu); v = np.linspace(-1, 1, nv); r = R.random()
        N = np.asarray(N0, float); N = norm(N - T * (T @ N)[:, None]); B = np.cross(N, T); U, Vv = np.meshgrid(u, v, indexing='ij'); w = profil(U, forme) * W
        w = w * (1 + .05 * np.sin(U * 90 + r * 30) * (np.abs(Vv) > .9)); P = pts[:, None] + (w * Vv)[..., None] * B[:, None] - (creux * w * Vv ** 2)[..., None] * N[:, None] + (.05 * w * np.exp(-(Vv / .12) ** 2))[..., None] * N[:, None]
        i = np.arange(nu * nv).reshape(nu, nv); F = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)
        s.V.append(P.reshape(-1, 3)); s.F.append(F + s.n); s.n += nu * nv; s.C.append(couleur(U.ravel(), Vv.ravel(), r)); L = np.linalg.norm(np.diff(pts, axis=0), axis=1).sum(); s.UV.append(np.stack([U.ravel() * L / W * .5, Vv.ravel() * .5 + .5], -1)); s.I.append(np.full(nu * nv, iri, np.float32)); s.M.append(np.zeros(nu * nv, np.float32))
    def fini(s): return np.vstack(s.V), np.vstack(s.F), np.vstack(s.C), np.vstack(s.UV), np.concatenate(s.I), np.concatenate(s.M)

# ---------- les couleurs ----------
C = {k: hexa(v) for k, v in dict(brun='#3A1208', roux='#A8330F', orange='#E2701A', or_='#F7B02E', paille='#FFD978', nuit='#07211F', sapin='#0D4A40', emeraude='#17806A', cyan='#1FA3A0', bleu='#12407E', violet='#3B2A78', creme='#F4DDB0', noir='#0A0C10').items()}
def c_camail(u, v, r):  # collerette et reins : brun à la base, or au bout, filet sombre au milieu
    c = mel(C['brun'], C['roux'], lisse(0, .35, u)); c = mel(c, C['orange'], lisse(.22, .6, u)); c = mel(c, C['or_'], lisse(.5, .9, u) * (.65 + .35 * r)); c = mel(c, C['paille'], lisse(.55, 1, np.abs(v)) * lisse(.35, .8, u) * .55)
    return mel(c, C['brun'], np.exp(-(v / .2) ** 2) * (1 - lisse(.35, .85, u)) * .55) * (.82 + .36 * r)
def c_plastron(u, v, r):  # poitrail : écailles vert nuit, bord qui accroche la lumière
    b = np.maximum(lisse(.62, .98, np.abs(v)), lisse(.72, .97, u)); return mel(mel(C['nuit'], C['sapin'], u * .8), mel(C['emeraude'], C['cyan'], np.full_like(u, r * .5)), b * .75) * (.75 + .5 * r)
def c_epaule(u, v, r): b = np.maximum(lisse(.6, 1, np.abs(v)), lisse(.7, 1, u)); return mel(mel(C['brun'], C['roux'], lisse(.1, .8, u)), C['orange'], b * .7) * (.8 + .45 * r)
def c_miroir(u, v, r): return mel(mel(C['nuit'], C['bleu'], lisse(.1, .6, u)), C['cyan'], lisse(.45, .95, u) * (.35 + .4 * r))
def c_remige(u, v, r): b = lisse(.45, .95, np.abs(v)) * lisse(.1, .3, u); return mel(mel(C['brun'], C['roux'], .55 + .3 * u), C['creme'], np.maximum(b * .85, lisse(.86, 1, u) * .8)) * (.85 + .25 * r)
def c_primaire(u, v, r): return mel(C['noir'], C['sapin'], .25 + .4 * u) * (.8 + .4 * r)
def c_faucille(u, v, r): c = mel(C['nuit'], C['sapin'], lisse(0, .25, u)); c = mel(c, C['emeraude'], lisse(.12, .5, u) * (.55 + .4 * r)); c = mel(c, C['bleu'], lisse(.5, .95, u) * .8); return mel(c, C['violet'], lisse(.8, 1, u) * .6) * (.85 + .3 * r)
def c_tete(u, v, r): return mel(C['roux'], C['orange'], u * .8 + .1) * (.8 + .4 * r)
def c_cuisse(u, v, r): return mel(mel(C['noir'], C['sapin'], u), C['emeraude'], lisse(.75, 1, u) * .35) * (.7 + .6 * r)

def semer(V, F, rayon, n=52000):  # points bien répartis sur la peau, plus ou moins serrés selon l'endroit
    a = V[F[:, 0]]; b = V[F[:, 1]]; c = V[F[:, 2]]; cr = np.cross(b - a, c - a); ar = np.linalg.norm(cr, axis=1); k = R.choice(len(F), n, p=ar / ar.sum()); r1, r2 = np.sqrt(R.random(n)), R.random(n)
    P = a[k] * (1 - r1)[:, None] + b[k] * (r1 * (1 - r2))[:, None] + c[k] * (r1 * r2)[:, None]; N = norm(cr[k]); ra = rayon(P, N); garde = np.zeros(n, bool); A = np.zeros((6000, 3)); m = 0
    for i in range(n):
        if ra[i] <= 0: continue
        if m and (((A[:m] - P[i]) ** 2).sum(1) < ra[i] ** 2).any(): continue
        A[m] = P[i]; m += 1; garde[i] = True
        if m >= 6000: break
    return P[garde], N[garde]

def habiller(V, F, serre=1.):
    pl = Plumes()
    def zone(P, N):
        s, T, q = sur_ligne(P); z = np.full(len(P), 'plastron', object); haut = N[:, 2]
        z[(s < .60) & (s >= .2)] = 'camail'; z[s < .2] = 'tete'; av = (N[:, 0] > .30) & (P[:, 2] < .70) | (P[:, 2] < .60) & (P[:, 0] > .06); z[av & (s > .38)] = 'plastron'
        z[(s >= .60) & (P[:, 2] > .52) & (haut > -.05)] = 'reins'; z[(s > .93)] = 'croupe'; z[P[:, 2] < .40] = 'cuisse'; z[(P[:, 0] > .318) | ((P[:, 0] > .262) & (np.abs(P[:, 1]) > .035) & (P[:, 2] > .972) & (P[:, 2] < 1.030))] = 'nu'; z[P[:, 2] < .285] = 'nu'; return z, s, T
    global zone_peau; zone_peau = zone; ray = dict(plastron=.0265, camail=.0205, tete=.0135, reins=.021, croupe=.024, cuisse=.024, nu=0)
    P, N = semer(V, F, lambda P, N: np.array([ray[k] for k in zone(P, N)[0]]) / serre); z, s, T = zone(P, N); o = np.argsort(-s)
    for i in o:
        p, n, t, k = P[i], N[i], T[i].copy(), z[i]; j = R.normal(0, 1, 3)
        if k in ('plastron', 'reins', 'cuisse'): t = norm(t + np.array([0, 0, -.45 if k != 'cuisse' else -1.6]) * (1 - max(0, n[2])))
        if k == 'camail': t = norm(t + np.array([0, 0, -.35]) + n * .06)
        t = norm(t - n * (t @ n) + j * .05); ech = 1 + .12 * j[0]
        def pose(L, W, forme, coul, iri, leve, courbe, met=0.): X = norm(t * np.cos(leve) + n * np.sin(leve)); Nn = norm(n * np.cos(leve) - t * np.sin(leve)); pl.ajoute(p - n * .006, X, Nn, L * ech, W * ech, forme, coul, iri, courbe, met=met)
        if k == 'plastron': pose(.072, .0265, 'ronde', c_plastron, .6, .17, .32)
        elif k == 'camail': g = 1 + .55 * lisse(.25, .5, s[i]); pose(.100 * g, .0165, 'lance', c_camail, 0., .15, .10, .75)
        elif k == 'tete': pose(.036, .0125, 'ronde', c_tete, 0., .18, .25, .3)
        elif k == 'reins': pose(.140, .0165, 'lance', c_camail, 0., .11, .22, .75)
        elif k == 'croupe': pose(.115, .026, 'ronde', c_plastron, .9, .22, .05)
        elif k == 'cuisse': pose(.060, .024, 'ronde', c_cuisse, .3, .14, .22)
    # les ailes repliées
    for c in (1, -1):
        def aile(a, b, dehors=0.):  # a : de l'épaule vers la pointe, b : du haut vers le bas
            x = .085 - .40 * a; zz = .612 - .05 * a - (.155 + .045 * np.sin(np.pi * min(1, a * 1.25))) * b * (1 - .62 * max(a, 0) ** 1.6); y = .118 + .034 * lisse(-.05, .2, a) + .036 * np.sin(np.pi * np.clip(b * .85 + .1, 0, 1)) * (1 - .4 * a) - .028 * a ** 2 + dehors * (.25 + .75 * lisse(-.03, .2, a)); return np.array([x, c * y, zz])
        def nor(a, b): e = 1e-3; q = np.cross(aile(a + e, b) - aile(a - e, b), aile(a, b + e) - aile(a, b - e)); q = norm(q); return q if q[1] * c > 0 else -q
        for i in range(6): pl.ajoute(aile(.60 + .015 * i, .60 + .075 * i, -.012), norm(np.array([-1, -c * .10, -.10 - .015 * i])), nor(.62, .8), .185 - .008 * i, .0185, 'longue', c_primaire, .5, .02, .12, 14, 5)
        for i in range(11): b = i / 10; pl.ajoute(aile(.33 - .05 * abs(b - .4), .12 + .86 * b, .004 + .0016 * i), norm(np.array([-1, -c * (.07 + .05 * b), -.02 - .20 * b])), nor(.45, .1 + .85 * b), .275 - .125 * b ** 1.5 + .012 * np.sin(i * 2.4), .0215, 'longue', c_remige, 0., .05, .16, 14, 5, met=.25)
        for rang, (a, n, L, W, col, iri, d) in enumerate([(.30, 10, .105, .0235, c_miroir, 1., .020), (.225, 10, .080, .0235, c_miroir, .9, .026), (.155, 9, .078, .0255, c_epaule, 0., .031), (.09, 8, .072, .0255, c_epaule, 0., .035), (.03, 7, .066, .025, c_epaule, 0., .037), (-.03, 6, .060, .024, c_epaule, 0., .036)]):
            for i in range(n): b = (i + (.5 if rang % 2 else 0)) / n; pl.ajoute(aile(a + .015 * np.sin(b * 9), .02 + .95 * b, d), norm(np.array([-1, -c * .06, -.10 - .22 * b]) + R.normal(0, .03, 3)), norm(nor(a + .05, .02 + .9 * b) + np.array([-.10, 0, 0])), L * R.uniform(.92, 1.1), W, 'ronde', col, iri, .16, .22)
    # la queue : éventail droit, grandes faucilles, petites faucilles
    def faucille(L, el, az, d, y0, x0=-.265, z0=.615, n=30, p=1.25):
        t = np.linspace(0, 1, n); a = np.radians(el) + np.radians(d) * t ** p; h = np.stack([-np.sin(a) * 0 + np.cos(a), 0 * a, np.sin(a)], -1); ca, sa = np.cos(np.radians(az)), np.sin(np.radians(az)); h = np.stack([h[:, 0] * ca, h[:, 0] * sa + .10 * np.sign(y0 + 1e-9) * t, h[:, 2]], -1)
        return np.array([x0, y0, z0]) + np.vstack([[0, 0, 0], np.cumsum(h[:-1] * L / (n - 1), 0)])
    for c in (1, -1):
        for i in range(7): el = 108 + 9.5 * i; pl.ruban(faucille(.36 + .012 * i, el, c * 3, 12, c * (.012 + .006 * i), -.255, .60, 18), (.10, c * 1., .1 * c), .030, 'longue', c_primaire, .8, .2)
        for i in range(8): pl.ruban(faucille(.86 - .085 * i + .03 * R.random(), 92 + 8.5 * i, c * (5 + 5 * i), 118 - 4 * i, c * (.020 + .013 * i), -.255 + .012 * i, .635 - .010 * i), (.15 - .05 * i, c * 1., .25), .040 - .0025 * i, 'faucille', c_faucille, 1.)
        for i in range(8): pl.ruban(faucille(.30 - .018 * i, 122 + 9 * i, c * (14 + 6 * i), 92, c * (.045 + .008 * i), -.235 + .008 * i, .615 - .012 * i, 16), (-.1, c * 1., .5), .021, 'faucille', c_faucille if i % 3 else c_camail, 1. if i % 3 else 0.)
    pl.ruban(faucille(1.02, 86, 5, 134, .008), (.1, 1, .2), .046, 'faucille', c_faucille, 1.); pl.ruban(faucille(1.06, 92, -7, 128, -.010), (.1, -1, .2), .046, 'faucille', c_faucille, 1.)
    return pl.fini()

# ---------- crête, barbillons, bec, yeux, pattes ----------
def crete(P):
    Q = P.copy(); Q[..., 1] = (Q[..., 1] - .010 * np.sin((Q[..., 0] - .12) * 34) * lisse(1.07, 1.18, Q[..., 2])) * 1.75; d = cap(Q, (.325, 0, 1.055), (.24, 0, 1.075), .026, .030); d = un(d, cap(Q, (.24, 0, 1.075), (.165, 0, 1.035), .030, .026), .02)
    for a, b, r in (((.325, 1.065), (.352, 1.128), .020), ((.287, 1.085), (.305, 1.178), .024), ((.243, 1.09), (.243, 1.208), .026), ((.198, 1.075), (.172, 1.188), .025), ((.165, 1.05), (.108, 1.128), .022)):
        m = ((a[0] + b[0]) / 2 + .004, (a[1] + b[1]) / 2); d = un(d, cap(Q, (a[0], 0, a[1]), (m[0], 0, m[1]), r * 1.15, r), .018); d = un(d, cap(Q, (m[0], 0, m[1]), (b[0], 0, b[1]), r, r * .30), .012)
    return d / 1.35
def barbillons(P):
    Q = P.copy(); Q[..., 1] = np.abs(Q[..., 1]); q = Q.copy(); q[..., 1] = (q[..., 1] - .024) * 1.9 + .024; d = cap(q, (.312, .024, .955), (.318, .026, .905), .017, .029); d = un(d, ell(q, (.318, .026, .882), (.031, .031, .040)), .02); return d / 1.3
def joues(P): Q = P.copy(); Q[..., 1] = np.abs(Q[..., 1]); d = ell(Q, (.280, .043, 1.0), (.052, .030, .046)); d = un(d, ell(Q, (.310, .022, .975), (.034, .030, .032)), .03); return un(d, ell(Q, (.232, .062, .962), (.017, .012, .027)), .012)
def bec(haut):
    def f(P):
        q = P * np.array([1, 1.02, 1])
        if haut:
            d = cap(q, (.312, 0, 1.000), (.352, 0, 1.003), .036, .030); d = un(d, cap(q, (.352, 0, 1.003), (.384, 0, .994), .030, .0185), .014); d = un(d, cap(q, (.384, 0, .992), (.404, 0, .962), .0165, .0035), .010)
            fente = .982 - .16 * (P[..., 0] - .352) + .004 * np.cos((P[..., 0] - .31) * 60) - .05 * lisse(.374, .386, P[..., 0]); return np.maximum(d, -(P[..., 2] - fente))
        return cap(q, (.312, 0, .976), (.380, 0, .966), .028, .0105)
    return f
def patte(c):
    def f(P):
        y = c * .10; d = cap(P, (.028, y, .31), (.004, y, .055), .030, .0205); d = un(d, ell(P, (.004, y, .040), (.030, .028, .026)), .02)
        for a, L in ((-30, .115), (0, .135), (30, .115), (180, .062)):
            a = np.radians(a) + c * .10; h = np.array([np.cos(a), np.sin(a), 0]); o = np.array([.004, y, .034]); m = o + h * L * .55 + [0, 0, .006]; b = o + h * L + [0, 0, -.014]; d = un(d, cap(P, o, m, .019, .0165), .010); d = un(d, cap(P, m, b, .0165, .0125), .006)
        return un(d, cap(P, (.0, y, .125), (-.045, y * .93, .140), .013, .003), .012)
    return f
def griffes(c):
    def f(P):
        y = c * .10; d = None
        for a, L in ((-30, .115), (0, .135), (30, .115), (180, .062)):
            a = np.radians(a) + c * .10; h = np.array([np.cos(a), np.sin(a), 0]); o = np.array([.004, y, .034]); b = o + h * L + [0, 0, -.012]; m = b + h * .020 + [0, 0, .001]; e = b + h * .040 + [0, 0, -.018]; g = np.minimum(cap(P, b, m, .0105, .008), cap(P, m, e, .008, .0012)); d = g if d is None else np.minimum(d, g)
        return d
    return f
def sphere(c, r, n=32):
    a = np.linspace(0, np.pi, n // 2 + 1); b = np.linspace(0, 2 * np.pi, n, endpoint=False); A, B = np.meshgrid(a, b, indexing='ij'); V = np.stack([np.sin(A) * np.cos(B), np.sin(A) * np.sin(B), np.cos(A)], -1).reshape(-1, 3) * r + np.array(c); i = np.arange(V.shape[0]).reshape(n // 2 + 1, n); j = np.roll(i, -1, 1); return V, np.stack([i[:-1], i[1:], j[1:], j[:-1]], -1).reshape(-1, 4)

def tourner(V, lacet=.55, tete=1.2):  # la tête grossit et se tourne vers nous
    V = np.array(V, float); k = lisse(.80, .96, V[:, 2]) * lisse(.0, .10, V[:, 0]); V = V + (V - np.array([.225, 0, .93])) * (k * (tete - 1))[:, None]
    w = lisse(.62, .95, V[:, 2]) * lisse(-.08, .06, V[:, 0]); a = lacet * w; px = .19; x, y = V[:, 0] - px, V[:, 1]; O = V.copy(); O[:, 0] = px + x * np.cos(a) - y * np.sin(a); O[:, 1] = x * np.sin(a) + y * np.cos(a); return O

def coq(serre=1., lacet=.55, plumes=True, pas=.0085):
    """Renvoie un dictionnaire de morceaux : nom -> (sommets, faces, couleurs, uv, irisation)"""
    o = {}; V, F = tailler(corps, (-.42, -.30, .18), (.42, .30, 1.12), pas); o['peau'] = (V, F, None, None, None)
    if plumes: o['plumes'] = habiller(V, F, serre)
    for n, f, a, b, p in (('crete', crete, (.07, -.05, .98), (.39, .05, 1.24), .0032), ('barbillons', barbillons, (.26, -.08, .82), (.37, .08, .99), .0032), ('joues', joues, (.19, -.09, .92), (.36, .09, 1.06), .0032), ('bec_haut', bec(True), (.27, -.05, .94), (.45, .05, 1.05), .0026), ('bec_bas', bec(False), (.27, -.05, .93), (.42, .05, 1.0), .0026)):
        V, F = tailler(f, a, b, p); o[n] = (V, F, None, None, None)
    for c, k in ((1, 'g'), (-1, 'd')):
        V, F = tailler(patte(c), (-.10, c * .10 - .11, -.01), (.17, c * .10 + .11, .33), .0045); o['patte_' + k] = (V, F, None, None, None); V, F = tailler(griffes(c), (-.13, c * .10 - .12, -.03), (.20, c * .10 + .12, .05), .0030); o['griffes_' + k] = (V, F, None, None, None)
        V, F = sphere((.284, c * .0525, 1.012), .0325, 48); o['oeil_' + k] = (V, F, None, None, None)
        # paupières : des calottes au bord net ; celle du haut tombe vers le bec, c'est ce qui lui donne son air
        for nom, n, ang in (('paupiere_', (.50, c * .10, .86), 50), ('paupiereb_', (.35, c * .30, -.89), 34)):
            n = norm(np.array(n)); e1 = norm(np.cross(n, [0, 0, 1.])); e2 = np.cross(n, e1); th = np.radians(np.append(np.linspace(0, ang, 20), [ang + .6])); ra = np.append(np.full(20, .0352), .0330); ph = np.linspace(0, 2 * np.pi, 56, endpoint=False)
            V = (np.cos(th)[:, None, None] * n + np.sin(th)[:, None, None] * (np.cos(ph)[None, :, None] * e1 + np.sin(ph)[None, :, None] * e2)) * ra[:, None, None]; i_ = np.arange(len(th) * 56).reshape(len(th), 56); j_ = np.roll(i_, -1, 1); o[nom + k] = (V.reshape(-1, 3) + np.array([.284, c * .0525, 1.012]), np.stack([i_[:-1], i_[1:], j_[1:], j_[:-1]], -1).reshape(-1, 4), None, None, None)
    if plumes:
        V = o['peau'][0]; e = 1e-3; N = norm(np.stack([corps(V + np.eye(3)[i] * e) - corps(V - np.eye(3)[i] * e) for i in range(3)], -1)); z, _, _ = zone_peau(V, N); t = dict(plastron=C['nuit'], camail=C['brun'], tete=C['roux'] * .55, reins=C['brun'], croupe=C['nuit'], cuisse=C['noir'], nu=hexa('#7A0A10')); o['peau'] = (V, o['peau'][1], np.array([t[q] for q in z]), None, None)
    o = {k: (tourner(v[0], lacet),) + v[1:] for k, v in o.items()}
    return o
if __name__ == '__main__':
    import time; t = time.time(); m = coq(); print({k: (len(v[0]), len(v[1])) for k, v in m.items()}, round(time.time() - t, 1), 's')
