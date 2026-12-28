# LES NOUVELLES FINS DE PARTIE (mode table) : pieuvre, canon, coffre, dauphins, tacle, civière, écran, projecteur, coupe, nuage d'orage, coq enragé.
# Mêmes outils que perdu.py. Repère : x à droite, y vers le fond, z vers le haut (dans le jeu : x, y vers le haut, z vers nous).
# python3 histoires.py mer|stade|commun [formes]
import sys, math, time, numpy as np
import coq as K
from coq import ell, cap, un, tailler, lisse, norm, mel, hexa
from paquet import Paquet, tri, sommets
from perdu import VR, inter, alleger, pentes, mettre, piece, bruit
PI = math.pi
def bo(P, c, h, r=.03): q = np.abs(P - np.array(c)) - (np.array(h) - r); return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def cyl(P, c, r, h, b=.02, ax=2):  # cylindre debout (ou le long d'un axe), arête douce
    q = P - np.array(c); o = [i for i in range(3) if i != ax]; a = np.hypot(q[..., o[0]], q[..., o[1]]) - r + b; z = np.abs(q[..., ax]) - h + b; return np.hypot(np.maximum(a, 0), np.maximum(z, 0)) + np.minimum(np.maximum(a, z), 0) - b
def rev(prof, n=48):  # objet tourné : (rayon, hauteur)
    p = np.array(prof, float); a = np.linspace(0, 2 * PI, n, endpoint=False); V = np.stack([p[:, None, 0] * np.cos(a), p[:, None, 0] * np.sin(a), np.repeat(p[:, 1:2], n, 1)], -1).reshape(-1, 3); i = np.arange(len(V)).reshape(len(p), n); j = np.roll(i, -1, 1); F = np.stack([i[:-1], j[:-1], j[1:], i[1:]], -1).reshape(-1, 4); F = tri(F); N = sommets(V, F); c = V - [0, 0, 0]
    if (N[:, :2] * V[:, :2]).sum() < 0: F = F[:, ::-1]; N = -N
    return V, F, N
def tuyau(Q, R, k=10, plat=1.):  # un tube le long d'une ligne
    Q = np.asarray(Q, float); n = len(Q); T = norm(np.gradient(Q, axis=0)); B = np.zeros_like(Q); u = np.array([0, 0, 1.]) if abs(T[0] @ [0, 0, 1.]) < .9 else np.array([1., 0, 0]); b = norm(np.cross(T[0], u))
    for i in range(n): b = norm(b - T[i] * (b @ T[i])); B[i] = b
    C = np.cross(T, B); R = np.broadcast_to(np.asarray(R, float), (n,)); a = np.linspace(0, 2 * PI, k, endpoint=False); d = np.cos(a)[None, :, None] * B[:, None] + np.sin(a)[None, :, None] * C[:, None] * plat; V = (Q[:, None] + d * R[:, None, None]).reshape(-1, 3); N = norm(np.cos(a)[None, :, None] * B[:, None] * plat + np.sin(a)[None, :, None] * C[:, None]).reshape(-1, 3); i = np.arange(n * k).reshape(n, k); j = np.roll(i, -1, 1); F = tri(np.stack([i[:-1], j[:-1], j[1:], i[1:]], -1).reshape(-1, 4))
    c0, c1 = len(V), len(V) + 1; V = np.vstack([V, Q[:1], Q[-1:]]); N = np.vstack([N, -T[:1], T[-1:]]); F = np.vstack([F, np.stack([np.full(k, c0), j[0], i[0]], -1), np.stack([np.full(k, c1), i[-1], j[-1]], -1)]); return V, F, N
def sculpte(f, a, b, pas, n, e=2e-3): V, F = tailler(f, a, b, pas); V, F = alleger(V, F, n); return V, F, pentes(f, V, e)
def bille(c, r, n=28): V, F = K.sphere(np.array(c, float), r, n); return V, tri(F), norm(V - np.array(c))
def dalle(V0, V1, V2, V3, n=1): return np.array([V0, V1, V2, V3], float), np.array([[0, 1, 2], [0, 2, 3]])

# ============================================================ LE NUAGE D'ORAGE
def faire_nuage(P):
    B = [(0, 0, .50, 1.00), (-1.05, .10, .22, .80), (1.02, -.05, .26, .84), (-.55, -.22, .82, .70), (.52, .12, .94, .76), (-1.80, 0, .02, .52), (1.78, .1, .06, .54), (0, .55, .2, .70), (0, -.62, .16, .72), (-.95, -.55, .10, .56), (.98, .5, .12, .56), (.95, -.60, .08, .52), (-.95, .55, .12, .52), (-1.35, -.2, .42, .46), (1.42, .0, .52, .46)]
    def f(p):
        d = None
        for x, y, z, r in B: e = np.linalg.norm((p - np.array([x, y, z])) * [1, 1, 1.05], axis=-1) - r; d = e if d is None else un(d, e, .13)
        d = d - .040 * bruit(p, 3.4) - .018 * bruit(p, 7.5, 2.); return inter(d, -.42 - p[..., 2] + .05 * bruit(p, 2.6, 4.), .16)
    V, F, N = sculpte(f, (-2.5, -1.6, -.7), (2.5, 1.6, 1.95), .055, 6500); z = V[:, 2]; c = mel(hexa('#1D1A33'), hexa('#4B4770'), lisse(-.45, .35, z)); c = mel(c, hexa('#A9A3C6'), lisse(.45, 1.55, z + .3 * bruit(V, 2.)) * .8); mettre(P, 'nuage', [piece(V, F, N, c, .92, 0, 0)], 1.1, 72, .22)

# ============================================================ LE COQ ENRAGÉ : des sourcils de plumes noires et des yeux de braise, posés sur la tête du coq
def faire_rage(P):
    def f(p):
        q = np.stack([p[..., 0], np.abs(p[..., 1]), p[..., 2]], -1); d = cap(q, (.250, .098, 1.106), (.312, .070, 1.082), .010, .021); d = un(d, cap(q, (.312, .070, 1.082), (.372, .022, 1.040), .021, .013), .010)
        return d + .0035 * np.sin(q[..., 0] * 210 + q[..., 2] * 90)
    V, F, N = sculpte(f, (.22, -.14, 1.0), (.41, .14, 1.15), .0032, 1700, 1e-3); mettre(P, 'rage', [piece(V, F, N, mel(hexa('#12060A'), hexa('#5A0A10'), lisse(.30, .37, V[:, 0])), .62, 0, .1)], .05, 48, .5)
    l = []
    for c in (1, -1):
        v, fa, n = bille((.2962, c * .0640, 1.0288), .0408, 26); l.append(piece(v, fa, n, hexa('#FFFFFF'), .5))
    mettre(P, 'rage_yeux', l, .02, 8, .9)

# ============================================================ LA PIEUVRE
LT, RT = 5.4, 14   # longueur d'un bras, nombre d'os
def r_bras(t): return .37 * (1 - t) ** .82 + .035 + .05 * np.exp(-(t / .06) ** 2)
def faire_tentacule(P):
    n, k = 96, 16; t = np.linspace(0, 1, n) ** .94; a = np.linspace(0, 2 * PI, k, endpoint=False); R = r_bras(t); co, si = np.cos(a), np.sin(a); plat = 1 - .20 * lisse(.25, 1., -co)
    V = np.stack([R[:, None] * co * plat, R[:, None] * si, np.repeat((t * LT)[:, None], k, 1)], -1).reshape(-1, 3); i = np.arange(n * k).reshape(n, k); j = np.roll(i, -1, 1); F = tri(np.stack([i[:-1], j[:-1], j[1:], i[1:]], -1).reshape(-1, 4)); b = len(V); V = np.vstack([V, [[0, 0, LT + .05]]]); F = np.vstack([F, np.stack([np.full(k, b), i[-1], j[-1]], -1)]); N = sommets(V, F)
    if (N[:, 0] * V[:, 0] + N[:, 1] * V[:, 1]).sum() < 0: F = F[:, ::-1]; N = -N
    x, y, z = V.T; ventre = lisse(.05, .75, -x / np.maximum(r_bras(np.clip(z / LT, 0, 1)), 1e-3)); ta = lisse(.10, .34, bruit(V * [1, 1, .55], 7.) + .25 * bruit(V, 15., 3.)); c = mel(hexa('#8E1F3A'), hexa('#D8434A'), .5 + .5 * bruit(V, 2.6)); c = mel(c, hexa('#5A0F33'), ta * .75); c = mel(c, hexa('#F3B79A'), ventre * .92)
    l = [piece(V, F, N, c, .26 + .12 * ventre, 0, .85)]
    for s in (1, -1):  # deux rangs de ventouses, de plus en plus petites
        z0 = .30
        while z0 < LT - .22:
            t0 = z0 / LT; r = float(r_bras(t0)); rv = max(.016, r * .36); an = PI - s * .52; d = np.array([math.cos(an), math.sin(an), 0]); base = d * r * (1 - .20 * .85) * .985 + [0, 0, z0 + (0 if s > 0 else rv * 1.05)]
            pr = [(.001, .20), (.42, .16), (.66, .42), (.86, .52), (1.0, .36), (1.04, .05), (1.0, -.25)]; m = 11; an2 = np.linspace(0, 2 * PI, m, endpoint=False); e1 = np.array([0, 0, 1.]); e2 = np.cross(d, e1); q = np.array(pr) * rv; v = (base + (np.cos(an2)[None, :, None] * e1 + np.sin(an2)[None, :, None] * e2) * q[:, 0][:, None, None] + d * q[:, 1][:, None, None]).reshape(-1, 3); i = np.arange(len(v)).reshape(len(pr), m); j = np.roll(i, -1, 1); f = tri(np.stack([i[:-1], j[:-1], j[1:], i[1:]], -1).reshape(-1, 4)); no = sommets(v, f)
            if ((v - (base - d * rv * 2)) * no).sum() < 0: f = f[:, ::-1]; no = -no
            u = np.repeat(q[:, 0] / rv, m); l.append(piece(v, f, no, mel(hexa('#B5475C'), hexa('#FFD9BC'), lisse(.35, .85, u)), .24, 0, .9)); z0 += rv * 2.30
    for m in l:  # chaque sommet suit les deux os voisins
        q = np.clip(m['V'][:, 2] / LT * (RT - 1), 0, RT - 1.001); o = q.astype(int); w = q - o; O = np.zeros((len(q), 4), int); W = np.zeros((len(q), 4)); O[:, 0] = o; O[:, 1] = o + 1; W[:, 0] = 1 - w; W[:, 1] = w; m['O'] = O; m['W'] = W
    mettre(P, 'tentacule', l, .35, 40, .35, piv=[[0, round(i * LT / (RT - 1), 5), 0] for i in range(RT)], noms=['b%d' % i for i in range(RT)])
def faire_poulpe(P):
    def tete(p):
        d = ell(p, (0, .30, 1.62), (1.12, 1.18, 1.36), 0); d = un(d, ell(p, (0, -.10, .62), (.98, .88, .80)), .45); q = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)
        d = un(d, ell(q, (.60, -.66, .98), (.46, .42, .44)), .16); d = un(d, cap(q, (.98, -.72, 1.52), (.26, -1.04, 1.16), .15, .17), .13)  # les orbites, et l'arcade qui tombe vers le milieu
        d = un(d, cap(q, (.55, -.35, .05), (.95, -.75, -.9), .42, .30), .30); d = un(d, cap(q, (1.0, .2, .1), (1.45, .2, -.9), .42, .30), .30)
        d = d - .030 * lisse(.0, .5, bruit(p, 4.6)) - .012 * bruit(p, 9., 3.); return np.maximum(d, -(np.linalg.norm(q - np.array([.60, -.90, .98]), axis=-1) - .335))
    V, F, N = sculpte(tete, (-2.1, -1.7, -1.1), (2.1, 1.8, 3.2), .055, 12000); x, y, z = V.T; ta = lisse(.10, .36, bruit(V, 3.1) + .28 * bruit(V, 8., 3.)); c = mel(hexa('#8E1F3A'), hexa('#D8434A'), np.clip(.35 + .30 * z + .3 * bruit(V, 2.), 0, 1)); c = mel(c, hexa('#5A0F33'), ta * .78); c = mel(c, hexa('#F0A58C'), lisse(.75, .15, z) * lisse(.0, -.7, y) * .5)
    orb = np.linalg.norm(np.stack([np.abs(x), y, z], -1) - np.array([.60, -.90, .98]), axis=-1); c = mel(c, hexa('#2A0716'), lisse(.40, .335, orb) * .9); l = [piece(V, F, N, c, .24 + .1 * ta, 0, .9)]
    for s in (1, -1):  # l'œil jaune, pupille en barre
        ctr = np.array([s * .60, -.80, .98]); v, f, n = bille(ctr, .345, 46); e = norm(np.array([-s * .10, -1., -.02])); r1 = norm(np.cross(e, [0, 0, 1.])); q = v - ctr; h = q @ r1; w = (q @ np.cross(r1, e)) * (1 if True else 1); av = q @ e; an = np.degrees(np.arccos(np.clip(n @ e, -1, 1))); iris = mel(hexa('#FFD21E'), hexa('#FF7A12'), lisse(16, 36, an)); pu = lisse(1.08, .92, np.sqrt((h / .185) ** 2 + (w / .070) ** 2)) * (av > 0); cc = mel(iris, hexa('#050305'), pu); cc = mel(cc, hexa('#1A0A08'), lisse(37, 40, an)); cc = mel(cc, hexa('#F6E6C8'), lisse(43, 47, an)); l.append(piece(v, f, n, cc, .06, 0, 1.))
    mettre(P, 'poulpe', l, .8, 64, .25)

# ============================================================ LE CHÂTEAU D'IF, sur son caillou, et son boulet
def faire_chateau(P):
    def roc(p): d = ell(p, (0, 0, -.35), (6.2, 3.6, 1.55)); d = un(d, ell(p, (-3.6, .2, -.45), (3.4, 2.4, 1.15)), .5); d = un(d, ell(p, (4.2, -.3, -.55), (2.9, 2.0, 1.05)), .5); d = d - .26 * bruit(p, .95) - .14 * bruit(p, 2.1, 2.) - .05 * bruit(p, 5., 1.); return inter(d, -.5 - p[..., 2], .1)
    V, F, N = sculpte(roc, (-8.2, -4.6, -.7), (8.2, 4.6, 1.9), .16, 5200, 2e-2); z = V[:, 2]; c = mel(hexa('#8C7A62'), hexa('#EFE0C2'), np.clip(lisse(.15, .9, N[:, 2]) * .8 + .25 * bruit(V, 2.), 0, 1)); c = mel(c, hexa('#4A4030'), lisse(.25, -.15, z)); l = [piece(V, F, N, c, .85, 0, 0, 0)]
    mur, clair, sombre = hexa('#DDBF8C'), hexa('#F2DDB2'), hexa('#3A2A24')
    def bloc(f, a, b, pas, n, co=None):
        V, F, N = sculpte(f, a, b, pas, n, 5e-3); j = .5 + .5 * np.sin(V[:, 2] * 17); cc = mel(mur * .88, clair, np.clip(.45 + .3 * bruit(V, 2.4) + .10 * j, 0, 1)) if co is None else np.tile(co, (len(V), 1)); l.append(piece(V, F, N, cc, .86, 0, 0, 0))
    # le donjon carré, ses trois tours rondes, les remparts et leurs créneaux
    creneaux = lambda p, z0, pas, u: np.maximum(np.abs(np.mod(p[..., u], pas) - pas / 2) - pas * .27, z0 - p[..., 2])
    def donjon(p): d = bo(p, (0, 0, 2.15), (1.55, 1.15, 1.35), .05); return np.maximum(d, -np.maximum(np.minimum(creneaux(p, 3.30, .42, 0), creneaux(p, 3.30, .42, 1)), -.2))
    bloc(donjon, (-1.75, -1.35, .7), (1.75, 1.35, 3.65), .055, 3600)
    for x, y, r, h in ((-1.55, -1.05, .72, 1.55), (1.60, -1.05, .66, 1.50), (1.50, 1.10, .82, 2.05)):
        def tour(p, x=x, y=y, r=r, h=h): a = np.arctan2(p[..., 1] - y, p[..., 0] - x); d = cyl(p, (x, y, .8 + h), r, h, .04); d = np.minimum(d, cyl(p, (x, y, .8 + 2 * h - .34), r + .07, .05, .03)); return np.maximum(d, -np.maximum(np.abs(np.mod(a * r / .20, 2) - 1) * .20 - .095, .8 + 2 * h - .20 - p[..., 2]))
        bloc(tour, (x - r - .2, y - r - .2, .6), (x + r + .2, y + r + .2, 1.0 + 2 * h), .05, 3000)
    def rempart(p): d = np.minimum(bo(p, (-.3, -2.25, .95), (3.9, .16, .62), .03), np.minimum(bo(p, (-4.1, -.6, .92), (.16, 1.8, .60), .03), bo(p, (3.5, -.6, .92), (.16, 1.8, .60), .03))); return np.maximum(d, -np.minimum(np.maximum(np.abs(np.mod(p[..., 0], .5) - .25) - .13, 1.38 - p[..., 2]), 9))
    bloc(rempart, (-4.5, -2.6, .2), (3.9, 1.5, 1.8), .07, 3400)
    # les fenêtres et la porte, la bouche du canon
    def trou(c, l_, h, n):
        n = norm(np.array(n, float)); u = norm(np.cross([0, 0, 1.], n)); v = np.array([[-l_, -h], [l_, -h], [l_, h], [-l_, h]]); V = np.array(c) + v[:, :1] * u + v[:, 1:] * np.array([0, 0, 1.]) + n * .015; l.append(piece(V, np.array([[0, 1, 2], [0, 2, 3]]), np.tile(n, (4, 1)), sombre, .9))
    for x in (-.85, -.1, .65):
        for z in (1.75, 2.55): trou((x, -1.15, z), .085, .15, (0, -1, 0))
    for x, y, r, h in ((-1.55, -1.05, .72, 1.55), (1.60, -1.05, .66, 1.50)):
        for a in (-1.9, -1.2):
            for z in (1.7, 2.7): n = np.array([math.cos(a), math.sin(a), 0]); trou(np.array([x, y, z]) + n * r, .055, .16, n)
    trou((-.1, -2.41, .72), .24, .34, (0, -1, 0))
    mettre(P, 'chateau', l, 1.6, 64, .30)
# ============================================================ LE PHARE : il sort de l'eau pour le tirage, sa lanterne est à z = 7,08
PHARE_Z = 7.08
def faire_phare(P):
    blanc, rouge, or_, pierre = hexa('#F6EEDF'), hexa('#D8342A'), hexa('#D79A35'), hexa('#8C7A62'); l = []
    def roc(p): d = ell(p, (0, 0, -.30), (2.15, 1.95, 1.05)); d = un(d, ell(p, (1.55, -.55, -.35), (1.15, .95, .72)), .35); d = un(d, ell(p, (-1.45, .35, -.38), (1.25, 1.05, .70)), .35); d = un(d, ell(p, (-.45, -1.35, -.42), (1.0, .8, .66)), .3); d = d - .13 * bruit(p, 1.9) - .07 * bruit(p, 4.2, 2.) - .025 * bruit(p, 9., 1.); return inter(d, -.75 - p[..., 2], .08)
    V, F, N = sculpte(roc, (-3.1, -2.6, -.9), (3.1, 2.6, 1.1), .075, 4200, 1e-2); z = V[:, 2]; c = mel(pierre * .8, hexa('#E8D7B4'), np.clip(lisse(.1, .9, N[:, 2]) * .85 + .22 * bruit(V, 3.), 0, 1)); c = mel(c, hexa('#3C4438'), lisse(.22, -.10, z)); l.append(piece(V, F, N, c, .86, 0, lisse(.25, -.05, z) * .5, 0))
    # la tour : des bandes rouges et blanches, un pied évasé
    zz = np.linspace(.30, 6.20, 96); r = .665 + .36 * (1 - (zz - .30) / 5.9) ** 1.55 + .16 * np.exp(-((zz - .30) / .30) ** 2); V, F, N = rev(np.stack([r, zz], -1), 56); k = (V[:, 2] - .30) / 1.18; b = np.floor(k).astype(int) % 2 == 1; e = np.abs(k - np.round(k)) * 1.18
    c = np.where(b[:, None], rouge, blanc) * (1 - .05 * (.5 + .5 * bruit(V, 2.2)))[:, None]; c = mel(c, hexa('#9C6A4A'), .30 * lisse(1.2, .3, V[:, 2])); l.append(piece(V, F, N, c, .42, 0, .55, 0))
    # les fenêtres et la porte, du côté qu'on voit
    def ouverture(a, z0, w, h, co):
        rr = np.interp(z0, zz, r) + .012; u = np.linspace(-1, 1, 7); t = [(x * w, -h) for x in u] + [(math.cos(q) * w, h + math.sin(q) * w) for q in np.linspace(0, PI, 9)]; A = np.array([[(x / rr) + a, z0 + y] for x, y in t]); m = np.array([[a, z0]]); A = np.vstack([A, m]); f = lambda A, d: np.stack([(np.interp(A[:, 1], zz, r) + d) * np.cos(A[:, 0]), (np.interp(A[:, 1], zz, r) + d) * np.sin(A[:, 0]), A[:, 1]], -1)
        V = f(A, .020); n = len(t); F = np.array([[i, (i + 1) % n, n] for i in range(n)]); N = np.stack([np.cos(A[:, 0]), np.sin(A[:, 0]), 0 * A[:, 0]], -1); l.append(piece(V, F, N, co, .25, 0, .8, 0)); B = np.vstack([A[:n], A[:1]]); Q = f(B, .03); V, F, N = tuyau(Q, .034, 7); l.append(piece(V, F, N, hexa('#F2E3C4'), .5, 0, .4, 0))
    ouverture(-PI / 2 + .25, .98, .20, .28, hexa('#5A3320'))
    for a, z0 in ((-PI / 2 - .30, 2.30), (-PI / 2 + .34, 3.55), (-PI / 2 - .22, 4.80)): ouverture(a, z0, .105, .13, hexa('#1B2A4A'))
    # la galerie et sa rambarde
    v, f, n = rev(K_arr([(.62, 6.10), (.70, 6.14), (.98, 6.34), (1.02, 6.40), (1.02, 6.50), (.40, 6.50)], .02), 56); l.append(piece(v, f, n, blanc, .45, 0, .5, 0))
    for z0, q in ((6.98, .026), (6.74, .017)): a = np.linspace(0, 2 * PI, 57); V, F, N = tuyau(np.stack([.96 * np.cos(a), .96 * np.sin(a), 0 * a + z0], -1), q, 8); l.append(piece(V, F, N, or_, .28, 1., 0))
    for i in range(18): a = i / 18 * 2 * PI; V, F, N = tuyau([(.96 * math.cos(a), .96 * math.sin(a), 6.49), (.96 * math.cos(a), .96 * math.sin(a), 6.98)], .015, 6); l.append(piece(V, F, N, or_, .3, 1., 0))
    # la lanterne : un socle rouge, la lumière, les montants, le dôme
    v, f, n = rev(K_arr([(.40, 6.48), (.56, 6.48), (.56, 6.70), (.52, 6.76), (.40, 6.76)], .015), 40); l.append(piece(v, f, n, rouge, .35, 0, .7, 0)); v, f, n = rev([(.455, 6.74), (.455, 7.44)], 40); l.append(piece(v, f, n, hexa('#FFF3CF'), .12, 0, 1., 0))
    for i in range(8): a = i / 8 * 2 * PI + .2; V, F, N = tuyau([(.47 * math.cos(a), .47 * math.sin(a), 6.74), (.47 * math.cos(a), .47 * math.sin(a), 7.46)], .020, 6); l.append(piece(V, F, N, or_, .3, 1., 0))
    v, f, n = rev(K_arr([(.40, 7.40), (.60, 7.42), (.62, 7.48), (.50, 7.66), (.30, 7.84), (.10, 7.94), (.07, 8.02), (1e-3, 8.04)], .02), 48); l.append(piece(v, f, n, rouge, .30, 0, .85, 0)); v, f, n = bille((0, 0, 8.09), .085, 18); l.append(piece(v, f, n, or_, .2, 1., 0)); V, F, N = tuyau([(0, 0, 8.1), (0, 0, 8.62)], .014, 6); l.append(piece(V, F, N, or_, .3, 1., 0))
    mettre(P, 'phare', l, 1.4, 56, .34)
def faire_boulet(P):
    V, F, N = bille((0, 0, 0), .40, 40); c = mel(hexa('#0E1014'), hexa('#3A3F4A'), .5 + .5 * bruit(V, 9.)); mettre(P, 'boulet', [piece(V, F, N * (1 - .0) , c, .34 + .16 * (.5 + .5 * bruit(V, 21.)), .85, 0)], .05, 8, .9)

# ============================================================ LE COFFRE AU TRÉSOR
def faire_coffre(P):
    L, D, H = 1.30, .78, .92  # demi-largeur, demi-profondeur, hauteur du bas
    bois, laiton = (hexa('#6A3216'), hexa('#A65A26')), hexa('#E2A63A')
    def planches(V, N, h0): u = np.where(np.abs(N[:, 1]) > .6, V[:, 2], np.where(np.abs(N[:, 0]) > .6, V[:, 2], V[:, 1])); f = np.abs(np.mod(u - h0, .23) - .115) / .115; return lisse(.80, 1., f)
    def corps(p): d = bo(p, (0, 0, H / 2), (L, D, H / 2), .045); return np.maximum(d, -bo(p, (0, 0, H / 2 + .30), (L - .10, D - .10, H / 2 + .10), .03))
    def bandes(p):
        d = None
        for x in (-L + .16, 0, L - .16): e = np.maximum(bo(p, (x, 0, H / 2), (.085, D + .035, H / 2 + .02), .02), -bo(p, (x, 0, H / 2 + .3), (.2, D - .08, H / 2 + .2), .01)); d = e if d is None else np.minimum(d, e)
        for z in (.06, H - .045): e = np.maximum(bo(p, (0, 0, z), (L + .03, D + .03, .06), .02), -bo(p, (0, 0, z), (L - .08, D - .08, .2), .01)); d = np.minimum(d, e)
        return d
    l = []; V, F, N = sculpte(corps, (-1.45, -.95, -.08), (1.45, .95, 1.05), .030, 3800); c = mel(bois[0], bois[1], np.clip(.5 + .5 * bruit(V * [.4, 2, 2], 6.), 0, 1)); c = c * (1 - .72 * planches(V, N, .0))[:, None]; l.append(piece(V, F, N, c, .55, 0, .10, 1)); V, F, N = sculpte(bandes, (-1.45, -.95, -.10), (1.45, .95, 1.05), .024, 3600); l.append(piece(V, F, N, laiton, .26, 1., 0, 2))
    def serrure(p): q = p - np.array([0, -D - .06, H - .22]); d = bo(q, (0, 0, 0), (.17, .045, .20), .03); return np.maximum(d, -np.minimum(cyl(q, (0, -.02, .04), .040, .08, .005, 1), bo(q, (0, -.02, -.04), (.018, .08, .07), .004)))
    V, F, N = sculpte(serrure, (-.25, -.98, .42), (.25, -.72, 1.0), .012, 900, 1e-3); l.append(piece(V, F, N, laiton * 1.1, .20, 1., 0, 2))
    # l'or : un tas qui déborde
    R = np.random.default_rng(5)
    def tas(p): return p[..., 2] - (H * .72 + .30 * np.exp(-((p[..., 0] / .8) ** 2 + (p[..., 1] / .45) ** 2)) + .035 * bruit(p, 8.))
    n = 40; X, Y = np.meshgrid(np.linspace(-L + .09, L - .09, n), np.linspace(-D + .09, D - .09, n // 2), indexing='ij'); Z = H * .72 + .30 * np.exp(-((X / .8) ** 2 + (Y / .45) ** 2)); V = np.stack([X, Y, Z], -1).reshape(-1, 3); V[:, 2] += .03 * bruit(V, 9.); i = np.arange(n * (n // 2)).reshape(n, n // 2); F = tri(np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)); N = sommets(V, F); l.append(piece(V, F, N, hexa('#C98A1E'), .30, 1., 0))
    for q in range(120):
        x, y = R.uniform(-L + .16, L - .16), R.uniform(-D + .16, D - .16); z = H * .72 + .30 * math.exp(-((x / .8) ** 2 + (y / .45) ** 2)) + R.uniform(.0, .05); d = norm(np.array([R.normal(0, .5), R.normal(-.25, .5), 1.])); e1 = norm(np.cross(d, [0, 1., .2])); e2 = np.cross(d, e1); v, f, no = rev([(1e-3, .012), (.085, .012), (.105, .008), (.105, -.008), (.085, -.012), (1e-3, -.012)], 14); M = np.stack([e1, e2, d]); l.append(piece(v @ M + [x, y, z], f, no @ M, hexa('#FFC43A') * R.uniform(.85, 1.1), .20, 1., 0))
    for q, (co, x, y) in enumerate((('#FF2A4A', -.55, -.30), ('#26D08A', .62, -.36), ('#3A8BFF', .10, -.48), ('#FF2A4A', .85, .1), ('#B86BFF', -.92, .05))):
        z = H * .72 + .30 * math.exp(-((x / .8) ** 2 + (y / .45) ** 2)) + .05; v, f, no = rev([(1e-3, -.10), (.105, .02), (.075, .075), (1e-3, .078)], 8); a = q * 1.3; M = np.array([[math.cos(a), math.sin(a), 0], [-math.sin(a), math.cos(a), 0], [0, 0, 1.]]) @ np.array([[1, 0, 0], [0, math.cos(.6), -math.sin(.6)], [0, math.sin(.6), math.cos(.6)]]); l.append(piece(v @ M + [x, y, z], f, no @ M, hexa(co), .05, 0, 1.))
    mettre(P, 'coffre_bas', l, .5, 56, .28)
    # le couvercle bombé, charnière à l'arrière (origine du repère)
    def ouv(p): y, z = p[..., 1] + D, p[..., 2]; return np.hypot(y, np.maximum(z, 0) * 1.45 + np.minimum(z, 0))
    def bombe(p): r = ouv(p); d = inter(r - D, np.abs(p[..., 0]) - L, .05); d = inter(d, -p[..., 2], .02); return np.maximum(d, -np.maximum(r - D + .10, np.abs(p[..., 0]) - L + .10))
    def cercles(p):
        r = ouv(p); d = None
        for x in (-L + .16, 0, L - .16): e = np.maximum(np.maximum(np.abs(r - D) - .035, np.abs(p[..., 0] - x) - .085), -p[..., 2]); d = e if d is None else np.minimum(d, e)
        e = np.maximum(bo(p, (0, -D, .045), (L + .03, D + .03, .06), .02), -bo(p, (0, -D, .04), (L - .08, D - .08, .2), .01)); return np.minimum(d, e) - .004
    l = []; V, F, N = sculpte(bombe, (-1.42, -1.70, -.08), (1.42, .12, .66), .028, 3600); a = np.degrees(np.arctan2(V[:, 2] * 1.45, V[:, 1] + D)); f = np.abs(np.mod(a, 22.5) - 11.25) / 11.25; c = mel(bois[0], bois[1], np.clip(.5 + .5 * bruit(V * [.4, 2, 2], 6., 3.), 0, 1)); c = c * (1 - .72 * lisse(.82, 1., f))[:, None]; l.append(piece(V, F, N, c, .55, 0, .10, 1)); V, F, N = sculpte(cercles, (-1.42, -1.70, -.08), (1.42, .14, .70), .024, 3200); l.append(piece(V, F, N, laiton, .26, 1., 0, 2)); mettre(P, 'coffre_haut', l, .5, 56, .3)
def faire_piece(P):  # une pièce d'or, avec une crête de coq au milieu
    l = []; v, f, n = rev([(1e-3, .030), (.36, .030), (.39, .050), (.47, .050), (.50, .030), (.50, -.030), (.47, -.050), (.39, -.050), (.36, -.030), (1e-3, -.030)], 28); l.append(piece(v, f, n, hexa('#FFC030'), .18, 1., 0))
    def motif(p): q = np.stack([p[..., 0], p[..., 1], np.abs(p[..., 2])], -1); d = cap(q, (-.17, -.10, .03), (.17, -.10, .03), .045, .045); 
    mettre(P, 'piece', l, .1, 16, .75)

# ============================================================ LE DAUPHIN
OSD = ['tete', 'dos1', 'dos2', 'dos3', 'queue']; XOD = [.70, .10, -.45, -1.00, -1.45]
def faire_dauphin(P):
    def f(p):
        q = np.stack([p[..., 0], np.abs(p[..., 1]), p[..., 2]], -1); d = ell(p, (.05, 0, 0), (1.05, .36, .40)); d = un(d, ell(p, (.80, 0, .02), (.42, .29, .29)), .16); d = un(d, cap(p, (1.10, 0, -.07), (1.52, 0, -.09), .115, .060), .07); d = un(d, cap(p, (-.55, 0, .02), (-1.45, 0, .06), .26, .060), .22)
        x = p[..., 0]; plat = lambda P_, ax, k: P_ * np.array([k if a == ax else 1. for a in range(3)])
        do = cap(plat(p, 1, 3.6), (.06, 0, .30), (-.20, 0, .62), .20, .10); do = un(do, cap(plat(p, 1, 3.6), (-.20, 0, .62), (-.40, 0, .84), .10, .025), .06) / 2.2; d = un(d, do, .06)   # l'aileron, courbé vers l'arrière
        a = q - np.array([.44, .24, -.18]); c_, s_ = math.cos(-.62), math.sin(-.62); b = np.stack([a[..., 0], a[..., 1] * c_ + a[..., 2] * s_, -a[..., 1] * s_ + a[..., 2] * c_], -1); fi = cap(plat(b, 2, 3.2), (0, 0, 0), (-.16, .34, 0), .155, .105); fi = un(fi, cap(plat(b, 2, 3.2), (-.16, .34, 0), (-.40, .64, 0), .105, .025), .05) / 2.0; d = un(d, fi, .05)
        e = plat(q - np.array([-1.40, 0, .06]), 2, 3.4); no = cap(e, (0, 0, 0), (-.14, .30, 0), .135, .110); no = un(no, cap(e, (-.14, .30, 0), (-.40, .60, 0), .110, .022), .05) / 2.0; d = un(d, no, .05)
        g = np.maximum(np.abs(p[..., 2] + .125 + .045 * lisse(1.0, .72, x) - .10 * lisse(1.0, .70, x)) - .006, np.maximum(.78 - x, x - 1.6)); return np.maximum(d, -np.maximum(g, -.012 - d))
    V, F, N = sculpte(f, (-2.05, -.95, -.75), (1.70, .95, .95), .030, 9000); x, y, z = V.T; w = z + .10 * np.sin(x * 2.4 + .5) + .05 * bruit(V, 4.); c = mel(hexa('#F2F6F8'), hexa('#8FB0C4'), lisse(-.16, -.02, w)); c = mel(c, hexa('#33566F'), lisse(.02, .16, w)); c = mel(c, hexa('#1E3A52'), lisse(.40, .8, z) * .7); c = mel(c, hexa('#33566F'), lisse(-1.35, -1.5, x)); c = mel(c, hexa('#24465E'), lisse(.36, .46, np.abs(y)) * .95); l = [piece(V, F, N, c, .16, 0, .9)]
    for s in (1, -1): r = np.linspace(.9, .05, 700); X = np.stack([np.full(700, .93), s * r, np.full(700, .02)], -1); q = np.flatnonzero(f(X) < 0)[0]; v, fa, n = bille((.93, s * (r[q] - .030), .02), .052, 18); l.append(piece(v, fa, n, hexa('#07090C'), .05, 0, 1.))
    for m in l:
        x = m['V'][:, 0]; O = np.zeros((len(x), 4), int); W = np.zeros((len(x), 4)); k = np.zeros(len(x), int); t = np.zeros(len(x))
        for i in range(4): s = (x <= XOD[i]) & (x > XOD[i + 1]); k[s] = i; t[s] = (XOD[i] - x[s]) / (XOD[i] - XOD[i + 1])
        s = x <= XOD[4]; k[s] = 3; t[s] = 1.; t = t * t * (3 - 2 * t); O[:, 0] = k; O[:, 1] = k + 1; W[:, 0] = 1 - t; W[:, 1] = t; m['O'] = O; m['W'] = W
    mettre(P, 'dauphin', l, .5, 56, .35, piv=[[a, 0, 0] for a in XOD], noms=OSD)

# ============================================================ LES TENUES : le footballeur, les soigneurs
def faire_tenue(P, nom, haut, bas, liseré, plus=None):
    c0 = np.array([.150, 0, .700]); n0 = norm(np.array([.34, 0, 1.])); q0 = np.array([-.205, 0, .60]); nq = norm(np.array([-1., 0, .28])); Z0 = .425
    col = lambda P_: (P_ - c0) @ n0; croupe = lambda P_: (P_ - q0) @ nq; peau = K.corps
    def maillot(P_): d = peau(P_) - .046; d = inter(d, col(P_), .012); d = inter(d, croupe(P_), .012); d = inter(d, Z0 - P_[..., 2], .010); return np.maximum(d, -(peau(P_) - .020))
    def short(P_): d = peau(P_) - .050 - .012 * lisse(.40, .33, P_[..., 2]); d = inter(d, P_[..., 2] - Z0 - .004, .010); d = inter(d, .325 - P_[..., 2], .010); d = inter(d, croupe(P_), .012); return np.maximum(d, -(peau(P_) - .018))
    def bords(P_): b = peau(P_) - .040; return np.minimum(np.minimum(np.hypot(b, col(P_)) - .020, np.maximum(np.hypot(b, croupe(P_)) - .013, Z0 - .02 - P_[..., 2])), np.maximum(np.hypot(b, P_[..., 2] - Z0) - .013, croupe(P_)))
    l = []
    for f, n, co, ru, a, b, pas in ((maillot, 5200, haut, .62, (-.34, -.28, .36), (.40, .28, .86), .0075), (short, 2600, bas, .60, (-.30, -.28, .28), (.36, .28, .47), .0075), (bords, 2400, liseré, .55, (-.34, -.28, .36), (.40, .28, .86), .0068)):
        V, F, N = sculpte(f, a, b, pas, n); c = np.tile(hexa(co), (len(V), 1)); 
        if f is maillot and plus: c = plus(V, N, c)
        l.append(piece(V, F, N, c, ru, 0, .06))
    mettre(P, nom, l, .10, 64, .45)
def bandes_ciel(V, N, c): return np.where((np.abs(np.mod(V[:, 1] + .045, .18) - .09) < .034)[:, None], hexa('#2E9BE0'), c)   # des rayures ciel, sans écusson
def croix_verte(V, N, c):  # une croix verte de pharmacie, sur les deux flancs et le poitrail
    u, w = V[:, 0] + .02, V[:, 2] - .555; k = (np.maximum(np.minimum(np.abs(u), np.abs(w)) - .026, np.maximum(np.abs(u), np.abs(w)) - .078) < 0) & (np.abs(N[:, 1]) > .55); r = (np.hypot(u, w) < .108) & (np.abs(N[:, 1]) > .5); c = np.where(r[:, None], hexa('#FFFFFF'), c); return np.where(k[:, None], hexa('#0E9A52'), c)
def faire_civiere(P):
    l = []; L = 1.95; W = .52
    for s in (1, -1):
        V, F, N = tuyau([(-L, s * W, 0), (-L * .5, s * W, 0), (0, s * W, 0), (L * .5, s * W, 0), (L, s * W, 0)], .050, 12); l.append(piece(V, F, N, hexa('#C9D2DC'), .24, 1., 0))
        for e in (1, -1): V, F, N = tuyau([(e * L * .80, s * W, 0), (e * L * .9, s * W, 0), (e * (L + .04), s * W, 0)], .072, 12); l.append(piece(V, F, N, hexa('#1A1D24'), .7, 0, .1))
    for x in (-1.32, 1.32): V, F, N = tuyau([(x, -W, -.02), (x, 0, -.06), (x, W, -.02)], .036, 10); l.append(piece(V, F, N, hexa('#C9D2DC'), .26, 1., 0))
    n, m = 40, 15; X, Y = np.meshgrid(np.linspace(-1.42, 1.42, n), np.linspace(-W, W, m), indexing='ij')
    for d, sg in ((.018, 1), (-.018, -1)):
        Z = -.10 * (1 - (Y / W) ** 2) * (1 - .3 * (X / 1.42) ** 4) + d + .052 * np.exp(-((np.abs(Y) - W) / .05) ** 2) * sg; V = np.stack([X, Y, Z], -1).reshape(-1, 3); i = np.arange(n * m).reshape(n, m); F = tri(np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)); F = F if sg > 0 else F[:, ::-1]; N = sommets(V, F); u, w = V[:, 0], V[:, 1]; k = np.maximum(np.minimum(np.abs(u), np.abs(w)) - .10, np.maximum(np.abs(u), np.abs(w)) - .30) < 0; l.append(piece(V, F, N, np.where(k[:, None], hexa('#FFFFFF'), hexa('#FF6A1E')), .75, 0, 0))
    mettre(P, 'civiere', l, .4, 40, .4)

# ============================================================ L'ÉCRAN GÉANT, LE PROJECTEUR, LA COUPE
def faire_ecran(P):
    W, H, E = 2.45, 1.45, .17; l = []
    def cadre(p): d = bo(p, (0, 0, 0), (W + .16, E, H + .16), .07); return np.maximum(d, -bo(p, (0, -E, 0), (W, E * .55, H), .02))
    V, F, N = sculpte(cadre, (-2.8, -.3, -1.8), (2.8, .3, 1.8), .034, 3200); l.append(piece(V, F, N, mel(hexa('#141828'), hexa('#2B3350'), lisse(-1.6, 1.6, V[:, 2])), .42, .5, .25))
    for s in (1, -1):
        for x in np.linspace(-W + .1, W - .1, 13): v, f, n = bille((x, -E - .02, s * (H + .085)), .040, 10); l.append(piece(v, f, n, hexa('#FFE7B0'), .3, 0, .6, 5))
        V, F, N = tuyau([(s * W * .72, 0, H + .1), (s * W * .72, 0, H + 3), (s * W * .72, 0, H + 9)], .035, 8); l.append(piece(V, F, N, hexa('#0A0C12'), .5, .6, 0))
        V, F, N = sculpte(lambda p, s=s: np.maximum(bo(p, (s * W * .72, 0, H + .20), (.20, .12, .12), .03), -cyl(p, (s * W * .72, 0, H + .24), .05, .3, .01, 1)), (s * W * .72 - .3, -.2, H), (s * W * .72 + .3, .2, H + .4), .02, 500); l.append(piece(V, F, N, hexa('#8E96A6'), .3, 1., 0))
    mettre(P, 'ecran', l, .35, 40, .35, large=W, haut=H, face=E * .47)
def faire_projo(P):
    l = []
    def cadre(p): d = bo(p, (0, .10, 0), (1.30, .16, .86), .05); return d
    V, F, N = sculpte(cadre, (-1.5, -.2, -1.1), (1.5, .45, 1.1), .040, 1500); l.append(piece(V, F, N, hexa('#5A6474'), .40, .8, 0))
    for x in (-.82, 0, .82):
        for z in (-.42, .42):
            v, f, n = rev([(1e-3, .02), (.20, .03), (.315, .16), (.350, .26), (.375, .26), (.375, .02), (.36, -.02)], 28); M = np.array([[1, 0, 0], [0, 0, 1.], [0, -1., 0]]); V = v @ np.array([[1, 0, 0], [0, 0, 1.], [0, -1., 0]]); N = n @ np.array([[1, 0, 0], [0, 0, 1.], [0, -1., 0]]); l.append(piece(V + [x, -.06, z], f, N, hexa('#D7DEE8'), .22, 1., 0)); v, f, n = bille((x, -.14, z), .20, 18); v = (v - [x, -.14, z]) * [1, .55, 1] + [x, -.14, z]; l.append(piece(v, f, n, hexa('#FFF8E6'), .2, 0, .8, 5))
    V, F, N = tuyau([(-1.42, .10, 0), (-1.42, .30, -.6), (-1.2, .42, -1.10), (0, .46, -1.22), (1.2, .42, -1.10), (1.42, .30, -.6), (1.42, .10, 0)], .065, 10); l.append(piece(V, F, N, hexa('#39414F'), .4, .9, 0))
    t = np.linspace(0, 1, 18); V, F, N = tuyau(np.stack([.9 + .3 * np.sin(t * 5), .3 + .25 * np.sin(t * 4 + 1), .8 + t * 1.7], -1), .030, 7); l.append(piece(V, F, N, hexa('#0A0C12'), .6)); mettre(P, 'projo', l, .4, 40, .35)
def faire_coupe(P):
    l = []; pr = [(1e-3, .30), (.10, .30), (.085, .36), (.065, .42), (.10, .47), (.085, .52), (.20, .62), (.33, .76), (.395, .95), (.40, 1.12), (.42, 1.17), (.445, 1.18), (.445, 1.21), (.39, 1.21), (.365, 1.12), (.35, .95), (.28, .78), (1e-3, .70)]
    v, f, n = rev(K_arr(pr, .02), 56); l.append(piece(v, f, n, mel(hexa('#E09A1E'), hexa('#FFCF4A'), lisse(.3, 1.2, v[:, 2])), .16, 1., 0))
    for s in (1, -1): t = np.linspace(0, 1, 26); a = PI * (.60 - 1.24 * t); V, F, N = tuyau(np.stack([s * (.36 + .30 * np.cos(a) * (1 - .25 * t)), 0 * t, .92 + .27 * np.sin(a)], -1), .034 - .010 * np.abs(t - .5), 10); l.append(piece(V, F, N, hexa('#FFC43A'), .17, 1., 0))
    v, f, n = rev(K_arr([(1e-3, 0), (.30, 0), (.30, .05), (.255, .07), (.235, .22), (.215, .30), (1e-3, .30)], .012), 48); l.append(piece(v, f, n, hexa('#10131C'), .20, 0, .9)); v, f, n = rev([(.262, .10), (.272, .105), (.262, .19), (.250, .195)], 48); l.append(piece(v, f, n, hexa('#FFC43A'), .2, 1., 0))
    # l'étoile, sur le devant
    a = np.arange(10) * PI / 5 + PI / 2; r = np.where(np.arange(10) % 2 == 0, .15, .064); c = np.stack([r * np.cos(a), np.full(10, 0.), r * np.sin(a) + .98], -1); y = -(.405 + .012); V = np.vstack([c + [0, y, 0], [[0, y - .045, .98]]]); F = np.array([[i, (i + 1) % 10, 10] for i in range(10)]); g = V[F]; no = norm(np.cross(g[:, 1] - g[:, 0], g[:, 2] - g[:, 0])); no = np.where(no[:, 1:2] > 0, -no, no); l.append(piece(g.reshape(-1, 3), np.arange(30).reshape(-1, 3), np.repeat(no, 3, 0), hexa('#FFF2C0'), .14, 1., 0)); mettre(P, 'coupe', l, .4, 56, .4)
def K_arr(pts, r, n=4):  # adoucit les angles d'un profil
    p = [np.array(q, float) for q in pts]; o = [p[0]]
    for a, b, c in zip(p[:-2], p[1:-1], p[2:]):
        u, v = a - b, c - b; lu, lv = np.linalg.norm(u), np.linalg.norm(v); q = min(r, lu * .45, lv * .45); A, B = b + u / max(lu, 1e-9) * q, b + v / max(lv, 1e-9) * q
        for t in np.linspace(0, 1, n): o.append((1 - t) ** 2 * A + 2 * t * (1 - t) * b + t * t * B)
    o.append(p[-1]); return o

LOTS = {
    'commun': dict(nuage=faire_nuage, rage=faire_rage),
    'mer': dict(tentacule=faire_tentacule, poulpe=faire_poulpe, chateau=faire_chateau, boulet=faire_boulet, coffre=faire_coffre, piece=faire_piece, dauphin=faire_dauphin),
    'lumiere': dict(phare=faire_phare),
    'stade': dict(foot=lambda P: faire_tenue(P, 'foot_tenue', '#F7F9FC', '#F2F5FA', '#2E9BE0', bandes_ciel), soin=lambda P: faire_tenue(P, 'soin_tenue', '#FF6A1E', '#14161D', '#F6F6F1', croix_verte), civiere=faire_civiere, ecran=faire_ecran, projo=faire_projo, coupe=faire_coupe),
}
def main(lot, quoi=None, sortie=None):
    P = Paquet(); t = time.time()
    for k, f in LOTS[lot].items():
        if quoi and k not in quoi: continue
        u = time.time(); f(P); print('   ', k, round(time.time() - u, 1), 's', flush=True)
    P.ecrire(sortie or '/home/claude/refonte3d/jeu/fins-%s.bin' % lot); print('en', round(time.time() - t, 1), 's')
if __name__ == '__main__': main(sys.argv[1], sys.argv[2].split(',') if len(sys.argv) > 2 else None, sys.argv[3] if len(sys.argv) > 3 else None)
