# LES HISTOIRES DU PANIER ET DE LA NUIT (mode table), codes validés par Wass le 28 décembre.
# Panier : la tenue de Fanny, le platane, le parasol, le chapeau, l'accordéon, la tenue de bal.
# Nuit : la dépanneuse de la fourrière, le scooter et ses casques, le grand gabian, la bombe de peinture.
# Mêmes outils et même repère que histoires.py (x à droite ou vers l'avant, y vers le fond, z vers le haut).
# python3 histoires2.py panier|nuit [formes] [fichier]
import sys, math, time, numpy as np
import coq as K
from coq import ell, cap, un, lisse, norm, mel, hexa
from paquet import Paquet, tri, sommets
from perdu import inter, mettre, piece, bruit
from histoires import bo, cyl, rev, tuyau, sculpte, bille, K_arr, faire_tenue
PI = math.pi
def quad(a, b, c, d, co, r=.4, m=0, v=0, g=0, vers=None):  # un panneau plat, tourné vers l'extérieur
    V = np.array([a, b, c, d], float); n = norm(np.cross(V[1] - V[0], V[3] - V[0])); w = np.array(vers if vers is not None else V.mean(0) * [0, 1, 0] if abs(n[1]) > .7 else [np.sign(V[:, 0].mean()), 0, 0], float); n = -n if n @ w < 0 else n; return piece(V, np.array([[0, 1, 2], [0, 2, 3]]), np.tile(n, (4, 1)), hexa(co) if isinstance(co, str) else co, r, m, v, g)
def pave(c, h, co, r=.4, m=0, v=0, b=.03, pas=None, n=420):
    c = np.array(c, float); h = np.array(h, float); pas = pas or max(.012, h.min() * .42, h.max() / 26); f = lambda p: bo(p, c, h, b); V, F, N = sculpte(f, tuple(c - h - pas * 2), tuple(c + h + pas * 2), pas, n); return piece(V, F, N, hexa(co) if isinstance(co, str) else co, r, m, v)
def tour_x(v, f, n, c, r=1.):  # un objet tourné autour de z, couché le long de y
    M = np.array([[1, 0, 0], [0, 0, 1.], [0, -1., 0]]); return (v * r) @ M + np.array(c), f, n @ M

def pois(f, pts, r, co, h=.25):  # des pois bien ronds, posés sur la peau d'une forme : on part de loin et on avance jusqu'à elle
    l = []; O = np.array([q[0] for q in pts], float); D = norm(np.array([q[1] for q in pts], float)); Q = O + D * .8
    for _ in range(60): Q = Q - D * np.clip(f(Q), -.02, .05)[:, None] * .9
    ok = np.abs(f(Q)) < .004; Q = Q[ok]; e = 1.5e-3; N = norm(np.stack([f(Q + np.eye(3)[i] * e) - f(Q - np.eye(3)[i] * e) for i in range(3)], -1)); m = 14; a = np.linspace(0, 2 * PI, m, endpoint=False)
    for q, n in zip(Q, N):
        u = norm(np.cross(n, [.1, .2, 1.])); w = np.cross(n, u); ring = lambda k, z: q + k * r * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * w) + n * z; V = np.vstack([ring(1., -.004), ring(.92, .0035), ring(.5, .0055), [q + n * .006]]); F = []
        for j in range(2): F += [[j * m + i, j * m + (i + 1) % m, (j + 1) * m + (i + 1) % m, (j + 1) * m + i] for i in range(m)]
        T = np.vstack([tri(np.array(F)), [[2 * m + i, 2 * m + (i + 1) % m, 3 * m] for i in range(m)]]); no = np.vstack([norm(ring(1., 0) - q) * .8 + n * .6, np.tile(n, (2 * m + 1, 1))]); l.append(piece(V, T, norm(no), hexa(co), .55, 0, .08))
    return l
# ============================================================ FANNY : la culotte bouffante à pois, et le foulard noué sur la tête
def faire_fanny(P):
    peau = K.corps; Z1, Z0 = .545, .335
    def culotte(p):
        gonfle = .040 + .034 * lisse(.33, .40, p[..., 2]) * lisse(.545, .47, p[..., 2]); a = np.arctan2(p[..., 1], p[..., 0]); d = peau(p) - gonfle - .006 * np.sin(a * 26) * lisse(.50, .545, p[..., 2]) - .006 * np.sin(a * 22 + 1) * lisse(.375, .335, p[..., 2])
        d = inter(d, p[..., 2] - Z1, .012); d = inter(d, Z0 - p[..., 2], .012); return np.maximum(d, -(peau(p) - .012))
    V, F, N = sculpte(culotte, (-.36, -.32, .28), (.36, .32, .60), .0075, 5200); c = np.tile(hexa('#FFF4F0'), (len(V), 1)); l = [piece(V, F, N, c, .60, 0, .05)]; l += pois(culotte, [((0, 0, z), (math.cos(a), math.sin(a), 0)) for k, z in enumerate((.385, .445, .505)) for a in (np.arange(13) + .5 * (k % 2)) * 2 * PI / 13], .0225, '#E3203C')
    def dentelle(p): b = peau(p) - .052; a = np.arctan2(p[..., 1], p[..., 0]); return np.minimum(np.hypot(b, p[..., 2] - Z1 - .010 * np.sin(a * 24)), np.hypot(b + .010, p[..., 2] - Z0 - .010 * np.sin(a * 24))) - .0125
    V, F, N = sculpte(dentelle, (-.36, -.32, .28), (.36, .32, .60), .0068, 3200); l.append(piece(V, F, N, hexa('#FFFFFF'), .55, 0, .05))
    # un nœud rouge, juste sous la queue
    q0 = np.array([-.300, 0, .515])
    def noeud(p): q = p - q0; y = np.abs(q[..., 1]); d = cap(np.stack([q[..., 0], y, q[..., 2]], -1), (0, .012, 0), (-.012, .088, .016), .016, .036); d = np.maximum(d, np.abs(q[..., 0] + .010) - .020); d = un(d, ell(q, (0, 0, 0), (.020, .020, .018)), .006); return un(d, cap(np.stack([q[..., 0], y, q[..., 2]], -1), (0, .008, -.01), (-.018, .040, -.085), .010, .015), .006)
    V, F, N = sculpte(noeud, tuple(q0 - [.07, .15, .13]), tuple(q0 + [.06, .15, .08]), .0048, 1500, 1e-3); l.append(piece(V, F, N, hexa('#E3203C'), .42, 0, .25)); mettre(P, 'fanny_tenue', l, .10, 64, .45)
    # le foulard : la tête du coq, un peu plus grosse, coupée devant le bec ; noué sous le menton
    n0 = norm(np.array([1., 0, .30])); f0 = np.array([.300, 0, 1.05])
    def foulard(p): d = peau(p) - .030 - .004 * np.sin(p[..., 2] * 90 + p[..., 0] * 40); d = inter(d, (p - f0) @ n0, .012); d = inter(d, .885 - p[..., 2] + .35 * (p[..., 0] - .22), .014); return np.maximum(d, -(peau(p) - .010))
    V, F, N = sculpte(foulard, (.02, -.20, .80), (.42, .20, 1.24), .0062, 3000); c = hexa('#E3203C'); g = [piece(V, F, N, c, .58, 0, .08)]; g += pois(foulard, [((.17, 0, 1.0), (math.cos(b) * math.cos(a), math.cos(b) * math.sin(a), math.sin(b))) for k, b in enumerate((-.42, .02, .50, 1.02)) for a in np.linspace(1.0, 2 * PI - 1.0, (6, 6, 5, 3)[k])], .0165, '#FFF6E6')
    q1 = np.array([.268, 0, .880])
    def pointe(p): q = p - q1; y = np.abs(q[..., 1]); s = np.stack([q[..., 0], y, q[..., 2]], -1); d = ell(q, (0, 0, 0), (.026, .024, .022)); return un(d, np.maximum(cap(s, (.004, .010, -.006), (.020, .060, -.062), .014, .024), np.abs(q[..., 0] - .012) - .014), .008)
    V, F, N = sculpte(pointe, tuple(q1 - [.06, .12, .12]), tuple(q1 + [.08, .12, .05]), .0046, 1100, 1e-3); g.append(piece(V, F, N, hexa('#E3203C'), .5, 0, .15)); mettre(P, 'fanny_foulard', g, .06, 56, .5)

# ============================================================ LE PLATANE : un vrai, avec son écorce qui pèle ; le pied est éclaté par la foudre
def faire_platane(P):
    br = [((0, 0, 0), (.10, .02, 2.6), .58, .46), ((.10, .02, 2.6), (-.02, -.04, 5.0), .46, .38), ((-.02, -.04, 4.6), (-1.5, .10, 6.9), .30, .17), ((0, -.04, 4.9), (1.35, -.35, 7.0), .30, .17), ((0, 0, 5.0), (.15, .75, 7.6), .28, .16), ((.05, 0, 4.4), (.9, .9, 6.0), .20, .12)]
    def tronc(p):
        d = None
        for a, b, r0, r1 in br: e = cap(p, a, b, r0, r1); d = e if d is None else un(d, e, .16)
        an = np.arctan2(p[..., 1], p[..., 0]); pied = p[..., 2] - .10 - .34 * np.abs(np.sin(an * 3.5 + 1.)) - .16 * np.abs(np.sin(an * 8.)); return np.maximum(d - .022 * bruit(p * [1, 1, .4], 3.2) - .010 * bruit(p, 9., 2.), -pied)
    V, F, N = sculpte(tronc, (-2.0, -1.1, -.2), (1.9, 1.5, 7.9), .072, 5200); b1 = bruit(V * [1, 1, .55], 3.1, 5.); b2 = bruit(V * [1, 1, .6], 4.4, 9.); c = mel(hexa('#8E8A72'), hexa('#C9C3A2'), lisse(-.05, .10, b1)); c = mel(c, hexa('#6B705A'), lisse(.16, .28, b2)); c = mel(c, hexa('#E4DDBE'), lisse(.22, .34, b1 - b2 * .4)); br_ = lisse(.95, .25, V[:, 2] + .25 * bruit(V, 6.)); c = mel(c, hexa('#1A0E08'), br_ * .92); c = mel(c, hexa('#E8B26A'), (lisse(.5, -.3, N[:, 2]) * (V[:, 2] < .62) * .9)); l = [piece(V, F, N, c, .86)]
    B = [(-1.7, .1, 7.2, 1.35), (1.55, -.4, 7.3, 1.30), (.15, .9, 8.0, 1.45), (0, -.8, 7.6, 1.25), (-.8, -.4, 8.6, 1.30), (.9, .3, 8.8, 1.25), (0, 0, 9.4, 1.20), (-2.5, .3, 6.4, .85), (2.4, -.2, 6.5, .85), (-1.2, 1.2, 7.0, .95), (1.5, 1.1, 7.1, .95), (-1.2, -1.2, 6.8, .90), (1.0, -1.35, 6.9, .85)]
    def feuilles(p):
        d = None
        for x, y, z, r in B: e = np.linalg.norm((p - np.array([x, y, z])) * [1, 1, 1.12], axis=-1) - r; d = e if d is None else un(d, e, .10)
        return d - .16 * bruit(p, 2.3) - .11 * bruit(p, 5.2, 3.) - .05 * bruit(p, 11., 6.)
    V, F, N = sculpte(feuilles, (-3.7, -2.7, 5.2), (3.6, 2.7, 11.), .105, 9500); h = bruit(V, 4.2, 2.); c = mel(hexa('#2E5A1C'), hexa('#6F9A2C'), lisse(-.25, .30, h + .06 * (V[:, 2] - 8))); c = mel(c, hexa('#C2A436'), lisse(.18, .42, bruit(V, 2.4, 11.)) * .75); l.append(piece(V, F, N, c * .62, .85))
    g = np.random.default_rng(8); k = g.choice(len(V), 1500, replace=False); et = [(0, .52), (.17, .20), (.46, .16), (.24, -.06), (.30, -.34), (0, -.20), (-.30, -.34), (-.24, -.06), (-.46, .16), (-.17, .20)]; E_ = np.array(et); LV, LF, LN, LC = [], [], [], []
    pal = [hexa(x) for x in ('#5C8A26', '#7FAE34', '#94BE3C', '#4C7820', '#C9A83A', '#A8C24A')]
    for i, q in enumerate(k):
        n = norm(N[q] + g.normal(0, .38, 3)); u = norm(np.cross(n, g.normal(0, 1, 3))); w = np.cross(n, u); r = g.uniform(.30, .50); o = V[q] + N[q] * g.uniform(.0, .10); v = np.vstack([[o + n * .05 * r], o + (E_[:, :1] * u + E_[:, 1:] * w) * r - n * (np.abs(E_[:, :1]) * .22 * r)]); b = len(LV) * 11; LV.append(v); LF.append([[b, b + 1 + j, b + 1 + (j + 1) % 10] for j in range(10)]); LN.append(np.tile(norm(n * .55 + N[q] * .6), (11, 1))); LC.append(np.tile(pal[g.choice(6, p=[.24, .24, .20, .14, .08, .10])] * g.uniform(.8, 1.15), (11, 1)))
    LV, LF, LN, LC = np.vstack(LV), np.vstack(LF), np.vstack(LN), np.vstack(LC); l.append(piece(LV, LF, LN, LC, .62, 0, .10)); mettre(P, 'platane', l, 1.2, 48, .30)

# ============================================================ CE QUE LE MISTRAL EMPORTE
def faire_parasol(P):
    l = []; n = 16; R = 1.25
    for i in range(8):
        a0, a1 = i * PI / 4, (i + 1) * PI / 4; V = []; F = []; m = 7; q = 7
        for u in np.linspace(0, 1, m):
            for w in np.linspace(0, 1, q): a = a0 + (a1 - a0) * w; r = R * u * (1 - .045 * math.sin(w * PI) * u); V.append((r * math.cos(a), r * math.sin(a), .52 * (1 - u ** 1.35) - .05 * math.sin(w * PI) * u))
        for w in np.linspace(0, 1, q): a = a0 + (a1 - a0) * w; r = R * (1 - .045 * math.sin(w * PI)); V.append((r * math.cos(a), r * math.sin(a), -.05 * math.sin(w * PI) - .16 - .04 * abs(math.sin(w * PI * 2))))
        g = np.arange((m + 1) * q).reshape(m + 1, q); V = np.array(V); F = np.stack([g[:-1, :-1], g[1:, :-1], g[1:, 1:], g[:-1, 1:]], -1).reshape(-1, 4); F = tri(F); N = sommets(V, F); N = np.where(N[:, 2:] < -.2, -N, N); c = hexa('#E3332E' if i % 2 else '#FFF6E6')
        l.append(piece(V, F, N, c, .72, 0, .05)); l.append(piece(V - N * .012, F[:, ::-1], -N, c * .72, .8))
    V, F, N = tuyau([(0, 0, .62), (0, 0, 0), (0, 0, -1.2), (0, 0, -2.0)], .038, 10); l.append(piece(V, F, N, hexa('#E8D9B8'), .45, 0, .3)); v, f, n_ = bille((0, 0, .64), .062, 14); l.append(piece(v, f, n_, hexa('#E3332E'), .3, 0, .6))
    for i in range(8): a = i * PI / 4; V, F, N = tuyau([(0, 0, .16), (R * .5 * math.cos(a), R * .5 * math.sin(a), .19), (R * .8 * math.cos(a), R * .8 * math.sin(a), .10)], .010, 5); l.append(piece(V, F, N, hexa('#D8C8A0'), .5))
    mettre(P, 'parasol', l, .5, 40, .35)
def faire_chapeau(P):
    v, f, n = rev(K_arr([(1e-3, .30), (.20, .30), (.265, .22), (.285, .02), (.42, .005), (.56, .035), (.565, .020), (.42, -.014), (.262, -.004), (.240, .20), (.18, .27), (1e-3, .275)], .02), 44); a = np.arctan2(v[:, 1], v[:, 0]); r = np.hypot(v[:, 0], v[:, 1]); t = .5 + .5 * np.sin(a * 44 + np.floor(r * 46) * PI); c = mel(hexa('#C99A48'), hexa('#F0D084'), t); l = [piece(v, f, n, c, .82)]
    v, f, n = rev([(.289, .03), (.296, .035), (.281, .105), (.272, .10)], 44); l.append(piece(v, f, n, hexa('#C4212E'), .55, 0, .1)); mettre(P, 'chapeau', l, .2, 48, .4)

# ============================================================ LE BAL : l'accordéon, la chemise blanche et la taillole rouge
def faire_accordeon(P):
    l = []; H = (.075, .135)
    for s in (1, -1):
        l.append(pave((0, s * .175, 0), (.075, .045, .135), '#B3122A', .22, 0, .95, .016, .010, 900)); V, F, N = tuyau([(.078, s * .175, z) for z in np.linspace(-.105, .105, 9)], .007, 6); l.append(piece(V, F, N, hexa('#FFD36B'), .2, 1.))
        for z in np.linspace(-.095, .095, 7 if s > 0 else 5): v, f, n = bille((.080, s * (.175 + (.022 if s < 0 else .012)), z), .011, 10); l.append(piece(v, f, n, hexa('#FFFDF4'), .2, 0, .8))
    m = 15; pl = np.linspace(-.13, .13, m); V = []; 
    for i, y in enumerate(pl):
        e = 1. if i % 2 else .80
        for x, z in ((.066, .124), (-.066, .124), (-.066, -.124), (.066, -.124)): V.append((x * e, y, z * (e * .5 + .5)))
    V = np.array(V); g = np.arange(m * 4).reshape(m, 4); h = np.roll(g, -1, 1); q = np.stack([g[:-1], g[1:], h[1:], h[:-1]], -1).reshape(-1, 4); W = V[q].reshape(-1, 3); F = np.arange(len(W)).reshape(-1, 4); no = norm(np.cross(W[1::4] - W[0::4], W[3::4] - W[0::4])); ce = W.reshape(-1, 4, 3).mean(1); no = np.where((no * (ce * [1, 0, 1])).sum(1, keepdims=True) < 0, -no, no); co = np.where((np.arange(len(no)) // 8 % 2 == 0)[:, None], hexa('#F6EAD0'), hexa('#C22036')); l.append(piece(W, tri(F), np.repeat(no, 4, 0), np.repeat(co, 4, 0), .6)); mettre(P, 'accordeon', l, .06, 48, .4)

# ============================================================ LA DÉPANNEUSE DE LA FOURRIÈRE (avant vers +x)
def faire_camion(P):
    l = []; BL, OR, NO = '#F4F6FA', '#FF7A14', '#14171F'
    def cabine(p): d = bo(p, (2.10, 0, 1.55), (1.02, 1.06, 1.02), .16); d = inter(d, ((p[..., 0] - 2.98) * .93 + (p[..., 2] - 1.62) * .40), .10); d = un(d, bo(p, (2.95, 0, 1.00), (.42, 1.03, .46), .14), .10); a = np.hypot(p[..., 0] - 2.32, p[..., 2] - .52) - .66; return np.maximum(d, -np.maximum(a, .72 - np.abs(p[..., 1])))
    V, F, N = sculpte(cabine, (.9, -1.25, .4), (3.6, 1.25, 2.75), .045, 5200); l.append(piece(V, F, N, hexa(BL), .22, 0, .9))
    for s in (1, -1):  # vitres, portières, rétroviseurs, garde-boue
        y = s * 1.066; l.append(quad((1.16, y, 1.10), (1.62, y, 1.10), (1.62, y, 1.30), (1.16, y, 1.30), OR, .3, 0, .8)); l.append(quad((1.62, y, 1.24), (2.92, y, 1.24), (2.92, y, 1.40), (1.62, y, 1.40), OR, .3, 0, .8)); y = s * 1.074; l.append(quad((1.40, y, 1.62), (2.58, y, 1.62), (2.34, y, 2.32), (1.40, y, 2.32), '#101B33', .06, 0, 1.)); l.append(quad((1.34, y - s * .004, 1.56), (2.70, y - s * .004, 1.56), (2.40, y - s * .004, 2.38), (1.34, y - s * .004, 2.38), '#23283A', .4)); l.append(pave((1.62, s * 1.080, 1.50), (.10, .018, .022), '#C9D2DC', .2, 1., 0, .01, .012, 160)); V, F, N = tuyau([(2.62, s * 1.05, 1.75), (2.75, s * 1.22, 1.80), (2.75, s * 1.30, 1.95)], .024, 7); l.append(piece(V, F, N, hexa(NO), .5)); l.append(pave((2.74, s * 1.33, 2.08), (.05, .035, .19), NO, .4, 0, .5, .02, .024, 260))
    l.append(quad((3.030, -.86, 1.66), (3.030, .86, 1.66), (2.745, .84, 2.36), (2.745, -.84, 2.36), '#101B33', .05, 0, 1.))  # le pare-brise
    l.append(pave((3.40, 0, .62), (.08, 1.04, .13), '#2A2F3C', .5, .2, .2, .04, .05, 360)); l.append(pave((3.375, 0, 1.02), (.03, .52, .15), NO, .4, .4, .3, .02, .03, 300))
    for z in (.94, 1.02, 1.10): l.append(quad((3.41, -.48, z - .014), (3.41, .48, z - .014), (3.41, .48, z + .014), (3.41, -.48, z + .014), '#C9D2DC', .2, 1.))
    # le châssis, le plateau, ses ridelles et sa bande rayée
    l.append(pave((-.35, 0, .66), (3.05, .52, .13), NO, .6, .3, 0, .04, .09, 500)); l.append(pave((-1.15, 0, .92), (2.15, 1.10, .075), '#8F98A8', .42, .9, 0, .03, .06, 600))
    for s in (1, -1):
        for i in range(12): x0 = -3.28 + i * .358; l.append(quad((x0, s * 1.112, .85), (x0 + .358, s * 1.112, .85), (x0 + .358, s * 1.112, .99), (x0, s * 1.112, .99), OR if i % 2 else BL, .4, 0, .4))
        l.append(pave((-1.15, s * 1.06, 1.05), (2.14, .035, .075), OR, .35, 0, .6, .02, .05, 360))
        for x in (2.32, -1.95): V, F, N = tuyau([(x + .64 * math.cos(a), s * .92, .52 + .64 * math.sin(a)) for a in np.linspace(.12, PI - .12, 13)], .055, 7, 2.6); l.append(piece(V, F, N, hexa(NO), .55))
    # le mât de la grue
    l.append(pave((.78, 0, 1.75), (.17, .20, .85), OR, .3, 0, .8, .04, .045, 420)); v, f, n = rev([(1e-3, .10), (.26, .10), (.30, .06), (.30, -.06), (.26, -.10), (1e-3, -.10)], 26); l.append(piece(v + [.78, 0, 2.66], f, n, hexa('#2A2F3C'), .35, .8)); l.append(pave((.78, 0, 1.06), (.34, .42, .10), '#2A2F3C', .5, .5, 0, .03, .05, 260)); mettre(P, 'camion', l, .6, 56, .30, grue=[.78, 0, 2.70])
    # la roue, à part
    w = []; pr = [(.24, .19), (.42, .20), (.50, .13), (.515, 0), (.50, -.13), (.42, -.20), (.24, -.19)]; v, f, n = tour_x(*rev(pr, 36), (0, 0, 0)); w.append(piece(v, f, n, hexa('#15161B'), .85)); v, f, n = tour_x(*rev([(1e-3, .125), (.09, .125), (.11, .10), (.24, .13), (.30, .19), (.30, -.19), (.24, -.13), (1e-3, -.12)], 36), (0, 0, 0)); w.append(piece(v, f, n, hexa('#DCE2EA'), .22, 1.))
    for i in range(5):
        a = i * 2 * PI / 5
        for s in (1, -1): v, f, n = bille((.17 * math.cos(a), s * .125, .17 * math.sin(a)), .030, 10); w.append(piece(v, f, n, hexa('#3A4150'), .3, 1.))
    mettre(P, 'camion_roue', w, .2, 48, .35)
    # la flèche (part vers -x) et le crochet
    b = [pave((-1.50, 0, 0), (1.62, .115, .13), OR, .3, 0, .8, .03, .05, 520), pave((-3.05, 0, .02), (.13, .17, .17), '#2A2F3C', .35, .7, 0, .04, .035, 300), pave((-.02, 0, 0), (.20, .20, .21), '#2A2F3C', .4, .6, 0, .05, .05, 300)]
    for x in np.arange(-2.7, -.3, .42): b.append(quad((x, -.118, -.10), (x + .20, -.118, -.10), (x + .31, -.118, .10), (x + .11, -.118, .10), NO, .4, 0, .4)); b.append(quad((x, .118, -.10), (x + .20, .118, -.10), (x + .31, .118, .10), (x + .11, .118, .10), NO, .4, 0, .4))
    V, F, N = tuyau([(-.10, 0, -.42), (-.75, 0, -.28), (-1.35, 0, -.10)], .060, 8); b.append(piece(V, F, N, hexa('#C9D2DC'), .2, 1.)); mettre(P, 'camion_bras', b, .4, 48, .35, bout=[-3.05, 0, -.14])
    t = np.linspace(0, 1, 30); a = -PI * .5 + t * PI * 1.42; h = [tuyau(np.stack([.155 * np.cos(a), 0 * a, -.42 + .165 * np.sin(a)], -1), .050 - .030 * lisse(.55, 1., t), 9)]; h.append(tuyau([(0, 0, -.585), (-.02, 0, -.55), (-.10, 0, -.50)], .046, 8)); h.append(tuyau([(0, 0, .02), (0, 0, -.12), (.155 * math.cos(a[-1]) * 0 + 0, 0, -.26)], .05, 8)); H = [piece(*q, hexa('#DCE2EA'), .22, 1.) for q in h[:1]]; H.append(pave((0, 0, -.07), (.13, .10, .11), OR, .3, 0, .7, .03, .03, 260)); H.append(piece(*tuyau([(0, 0, -.16), (-.06, 0, -.30), (-.155, 0, -.42), (-.12, 0, -.53), (0, 0, -.585)], .048, 9), hexa('#DCE2EA'), .22, 1.)); mettre(P, 'crochet', H, .2, 40, .4)

# ============================================================ LE SCOOTER (avant vers +x) ET LES CASQUES
def faire_scooter(P):
    l = []; CO, NO, AR = '#E0162F', '#14161D', '#C9D2DC'
    def avant(p): q = np.stack([p[..., 0], np.abs(p[..., 1]), p[..., 2]], -1); d = cap(q, (.70, .05, .62), (.86, .03, .98), .17, .115); d = un(d, cap(q, (.62, .12, .58), (.50, .16, .34), .115, .08), .08); d = un(d, cap(q, (.86, .02, .80), (1.02, .0, .66), .12, .05), .07); return np.maximum(d, -(np.hypot(p[..., 0] - .93, p[..., 2] - .28) - .335))
    V, F, N = sculpte(avant, (.30, -.36, .18), (1.18, .36, 1.18), .021, 2600); l.append(piece(V, F, N, hexa(CO), .16, 0, .95))
    def arriere(p): q = np.stack([p[..., 0], np.abs(p[..., 1]), p[..., 2]], -1); d = cap(q, (-.12, .07, .46), (-.70, .06, .60), .155, .125); d = un(d, cap(q, (-.70, .04, .60), (-1.06, .0, .74), .12, .045), .07); d = un(d, cap(q, (-.05, .08, .34), (.42, .08, .28), .10, .075), .08); return np.maximum(d, -(np.hypot(p[..., 0] + .72, p[..., 2] - .28) - .335))
    V, F, N = sculpte(arriere, (-1.2, -.32, .12), (.60, .32, .86), .022, 2800); l.append(piece(V, F, N, hexa(CO), .16, 0, .95))
    def selle(p): q = np.stack([p[..., 0], np.abs(p[..., 1]), p[..., 2]], -1); d = cap(q, (.12, .05, .66), (-.30, .07, .66), .085, .105); return un(d, cap(q, (-.36, .06, .74), (-.80, .04, .80), .10, .070), .06)
    V, F, N = sculpte(selle, (-1.0, -.24, .5), (.3, .24, .95), .020, 1500); l.append(piece(V, F, N, hexa(NO), .55, 0, .15))
    V, F, N = tuyau([(.80, -.36, 1.10), (.80, -.20, 1.12), (.82, 0, 1.09), (.80, .20, 1.12), (.80, .36, 1.10)], .022, 8); l.append(piece(V, F, N, hexa(AR), .2, 1.))
    for s in (1, -1):
        V, F, N = tuyau([(.80, s * .27, 1.115), (.795, s * .34, 1.105), (.79, s * .41, 1.095)], .034, 8); l.append(piece(V, F, N, hexa(NO), .7)); V, F, N = tuyau([(.86, s * .20, 1.12), (.90, s * .26, 1.24), (.90, s * .28, 1.30)], .010, 6); l.append(piece(V, F, N, hexa(AR), .3, 1.)); v, f, n = bille((.90, s * .30, 1.33), .062, 14); v = (v - [.90, s * .30, 1.33]) * [.35, 1.1, .8] + [.90, s * .30, 1.33]; l.append(piece(v, f, n, hexa(NO), .3, 0, .6))
        V, F, N = tuyau([(.88, s * .085, .78), (.93, s * .085, .50), (.95, s * .085, .28)], .028, 7); l.append(piece(V, F, N, hexa(AR), .22, 1.))
    v, f, n = bille((.99, 0, .83), .085, 18); v = (v - [.99, 0, .83]) * [.6, 1.25, .8] + [.99, 0, .83]; l.append(piece(v, f, n, hexa('#FFF6DC'), .15, 0, .9, 5)); v, f, n = bille((-1.05, 0, .72), .045, 12); v = (v - [-1.05, 0, .72]) * [.6, 1.8, .8] + [-1.05, 0, .72]; l.append(piece(v, f, n, hexa('#FF2A1E'), .2, 0, .8, 5))
    V, F, N = tuyau([(.02, -.17, .20), (-.35, -.19, .20), (-.70, -.20, .30), (-1.02, -.20, .37)], [.040, .050, .066, .070], 9); l.append(piece(V, F, N, hexa(AR), .25, 1.)); l.append(quad((-1.085, -.115, .42), (-1.085, .115, .42), (-1.10, .115, .56), (-1.10, -.115, .56), '#F4F6FA', .4)); l.append(quad((-1.10, .075, .425), (-1.10, .115, .425), (-1.108, .115, .555), (-1.108, .075, .555), '#1E4FB0', .4)); mettre(P, 'scooter', l, .3, 56, .32)
    w = []; v, f, n = tour_x(*rev([(.17, .085), (.235, .095), (.280, .055), (.290, 0), (.280, -.055), (.235, -.095), (.17, -.085)], 32), (0, 0, 0)); w.append(piece(v, f, n, hexa('#15161B'), .85)); v, f, n = tour_x(*rev([(1e-3, .07), (.045, .07), (.05, .03), (.15, .03), (.18, .085), (.18, -.085), (.15, -.03), (.05, -.03), (1e-3, -.07)], 32), (0, 0, 0)); w.append(piece(v, f, n, hexa('#DCE2EA'), .2, 1.)); mettre(P, 'scooter_roue', w, .1, 40, .4)
def faire_casque(P):  # posé sur la tête du coq, ouvert devant ; la crête dépasse par un trou
    o = np.array([.215, 0, 1.030])
    def coque(p): q = p - o; d = ell(p, tuple(o), (.158, .140, .150)); d = np.maximum(d, -ell(p, tuple(o), (.140, .122, .132))); d = np.maximum(d, -np.maximum((.070 - q[..., 0]), np.abs(q[..., 2] - .004) - .072)); d = np.maximum(d, -(q[..., 2] + .098)); return np.maximum(d, -np.maximum(np.maximum(np.abs(q[..., 1]) - .022, .06 - q[..., 2]), np.abs(q[..., 0] - .02) - .11))
    V, F, N = sculpte(coque, tuple(o - .19), tuple(o + .19), .0060, 3000, 1e-3); l = [piece(V, F, N, hexa('#F4F6FA'), .14, 0, 1.)]; t = np.linspace(.62, PI + .52, 26); l += [piece(*tuyau(np.stack([o[0] + .1465 * np.cos(t), 0 * t + e * .055, o[2] + .1390 * np.sin(t)], -1), .0125, 6), hexa('#1E4FB0'), .16, 0, .9) for e in (1, -1)]; a = np.linspace(-1.12, 1.12, 17); z = np.linspace(-.052, .070, 6); A, Zz = np.meshgrid(a, z, indexing='ij'); r = .163 - .10 * Zz ** 2; V = np.stack([o[0] + r * np.cos(A) * 1.03, r * np.sin(A) * .90, o[2] + .034 + Zz * .62], -1).reshape(-1, 3); g = np.arange(17 * 6).reshape(17, 6); F = tri(np.stack([g[:-1, :-1], g[1:, :-1], g[1:, 1:], g[:-1, 1:]], -1).reshape(-1, 4)); N = norm(V - o); l.append(piece(V, F, N, hexa('#0A1226'), .05, .3, 1.)); mettre(P, 'casque', l, .05, 48, .5)

# ============================================================ LE GRAND GABIAN (avant vers +x) : corps, bec du bas, deux morceaux d'aile, patte
def faire_gabian(P):
    BLC, GRI, JAU = hexa('#FFFFFF'), hexa('#8E9AAE'), hexa('#FFC21E')
    def corps(p): d = ell(p, (-.02, 0, 0), (.47, .205, .200), .10); d = un(d, cap(p, (.26, 0, .07), (.47, 0, .235), .150, .098), .10); d = un(d, ell(p, (.525, 0, .262), (.128, .100, .102)), .05); return un(d, ell(p, (-.52, 0, .022), (.20, .150, .026)), .07) - .004 * bruit(p, 26.)
    V, F, N = sculpte(corps, (-.95, -.30, -.26), (.70, .30, .42), .0145, 5200); c = np.tile(BLC, (len(V), 1)); dos = lisse(.02, .10, V[:, 2] - .02) * lisse(.30, .16, V[:, 0]) * lisse(-.62, -.46, V[:, 0]) * lisse(.2, .6, N[:, 2]); c = mel(c, GRI, dos); l = [piece(V, F, N, c, .62, 0, .10)]
    def bec(p): d = cap(p, (.620, 0, .262), (.775, 0, .250), .050, .034); d = un(d, cap(p, (.775, 0, .250), (.815, 0, .205), .034, .016), .02); d = np.maximum(d, np.abs(p[..., 1]) - .034 + .06 * np.maximum(p[..., 0] - .66, 0)); return np.maximum(d, .236 - p[..., 2] - .9 * np.maximum(p[..., 0] - .772, 0))
    V, F, N = sculpte(bec, (.55, -.07, .16), (.86, .07, .33), .0062, 1300, 1e-3); l.append(piece(V, F, N, JAU, .28, 0, .7))
    for s in (1, -1):
        v, f, n = bille((.572, s * .083, .292), .0275, 18); l.append(piece(v, f, n, hexa('#FFE27A'), .15, 0, 1.)); v, f, n = bille((.584, s * .098, .294), .0165, 14); l.append(piece(v, f, n, hexa('#0A0A0E'), .08, 0, 1.)); V, F, N = tuyau([(.535, s * .078, .325), (.575, s * .098, .327), (.615, s * .082, .307)], .0095, 6); l.append(piece(V, F, N, hexa('#5E6878'), .6))
    mettre(P, 'gab2_corps', l, .2, 64, .45)
    def basb(p): d = cap(p, (.605, 0, .222), (.765, 0, .222), .042, .024); d = np.maximum(d, np.abs(p[..., 1]) - .030 + .06 * np.maximum(p[..., 0] - .66, 0)); return np.maximum(d, p[..., 2] - .232)
    V, F, N = sculpte(basb, (.54, -.06, .15), (.82, .06, .27), .0062, 700, 1e-3); r = np.linalg.norm(V - [.742, 0, .205], axis=1); mettre(P, 'gab2_bec', [piece(V, F, N, np.where((r < .034)[:, None], hexa('#E3202A'), JAU), .28, 0, .7)], .1, 40, .5, piv=[.605, 0, .232])
    def aile(nom, y0, y1, av0, av1, c0, c1, bout, dents):  # deux nappes, bord de fuite en plumes
        nu, nv = 26, 15; U, W = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv), indexing='ij'); y = y0 + (y1 - y0) * U; ch = c0 + (c1 - c0) * U if not bout else c0 * (1 - U ** 2.3) ** .62 + .02; av = av0 + (av1 - av0) * U ** (1.5 if bout else 1); ph = np.mod(U * dents, 1.); ch = ch * (1 - .10 * W ** 3 * (1 - np.sin(ph * PI)) * (1.6 if bout else 1)); x = av - ch * W; ep = .034 * np.sqrt(np.maximum(1e-4, W)) * (1 - W) ** .8 * 2.1 * (1 - .75 * (U if bout else 0)) + .003; z = .030 * np.sin(W * PI) * (1 - .4 * U); L_ = []
        for sg in (1, -1):
            V = np.stack([x, y, z + sg * ep], -1).reshape(-1, 3); g = np.arange(nu * nv).reshape(nu, nv); F = tri(np.stack([g[:-1, :-1], g[1:, :-1], g[1:, 1:], g[:-1, 1:]], -1).reshape(-1, 4)); N = sommets(V, F); 
            if (N[:, 2].mean() > 0) != (sg > 0): F = F[:, ::-1]; N = -N
            u, w = U.ravel(), W.ravel(); c = np.tile(GRI if sg > 0 else BLC, (len(V), 1)); c = mel(c, BLC, lisse(.80, .90, w) if not bout else lisse(.88, .95, w) * lisse(.6, .3, u)); 
            if bout: c = mel(c, hexa('#15171E'), lisse(.50, .62, u + .12 * w) * (1 if sg > 0 else .75)); c = mel(c, BLC, lisse(.93, .965, u) + (np.hypot((u - .80) / .05, (w - .45) / .22) < 1) * .95)
            c = c * (1 - .16 * (np.abs(np.mod(u * dents, 1.) - .02) < .07) * lisse(.35, .6, w))[:, None]; L_.append(piece(V, F, N, c, .60, 0, .10))
        mettre(P, nom, L_, .15, 40, .55, piv=[0, y0, 0])
    aile('gab2_aile1', .10, .78, .235, .300, .43, .36, False, 6); aile('gab2_aile2', .78, 1.62, .300, -.10, .36, .1, True, 7)
    g = []; V, F, N = tuyau([(0, 0, 0), (-.012, 0, -.10), (.004, 0, -.215)], .0145, 7); g.append(piece(V, F, N, hexa('#F2A08E'), .45, 0, .3)); pt = [(0, 0, -.212)] + [(.165 * math.cos(a), .165 * math.sin(a), -.222) for a in np.linspace(-.62, .62, 9)]; V = np.array(pt); V[2::2, 0] *= .90; F = np.array([[0, i, i + 1] for i in range(1, 9)]); V2 = np.vstack([V + [0, 0, .007], V - [0, 0, .007]]); F2 = np.vstack([F, F[:, ::-1] + len(V)]); N2 = np.vstack([np.tile([0, 0, 1.], (len(V), 1)), np.tile([0, 0, -1.], (len(V), 1))]); g.append(piece(V2, F2, N2, hexa('#F2A08E'), .5, 0, .2)); mettre(P, 'gab2_patte', g, .06, 40, .6)

# ============================================================ LA BOMBE DE PEINTURE (debout, la buse vers +x)
def faire_bombe(P):
    l = []; v, f, n = rev(K_arr([(1e-3, 0), (.15, 0), (.165, .02), (.160, .04), (.160, .195), (.160, .205), (.160, .365), (.160, .375), (.160, .52), (.168, .545), (.155, .575), (.085, .63), (.055, .635), (1e-3, .635)], .010), 36); z = v[:, 2]; c = np.where((z > .055)[:, None] & (z < .515)[:, None], hexa('#FF3FA0'), hexa('#DCE2EA')); c = np.where(((z > .20) & (z < .37))[:, None], hexa('#FFF6E6'), c); l.append(piece(v, f, n, c, .22, np.where((z > .055) & (z < .515), 0., 1.), .8)); v, f, n = rev([(1e-3, .735), (.040, .735), (.050, .72), (.050, .63), (1e-3, .63)], 24); l.append(piece(v, f, n, hexa('#FFFFFF'), .4, 0, .4)); v, f, n = bille((.052, 0, .695), .012, 8); l.append(piece(v, f, n, hexa('#14161D'), .5)); mettre(P, 'bombe', l, .1, 48, .4)

LOTS = {
    'panier': dict(fanny=faire_fanny, platane=faire_platane, parasol=faire_parasol, chapeau=faire_chapeau, accordeon=faire_accordeon, bal=lambda P: faire_tenue(P, 'bal_tenue', '#FBF8EE', '#F4EFE0', '#D8242E')),
    'nuit': dict(camion=faire_camion, scooter=faire_scooter, casque=faire_casque, jogging=lambda P: faire_tenue(P, 'jogging', '#1D2C66', '#14161D', '#FFFFFF'), gabian=faire_gabian, bombe=faire_bombe),
}
def main(lot, quoi=None, sortie=None):
    P = Paquet(); t = time.time()
    for k, f in LOTS[lot].items():
        if quoi and k not in quoi: continue
        u = time.time(); f(P); print('   ', k, round(time.time() - u, 1), 's', flush=True)
    P.ecrire(sortie or '/home/claude/refonte3d/jeu/fins-%s.bin' % lot); print('en', round(time.time() - t, 1), 's')
if __name__ == '__main__': main(sys.argv[1], sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[2] else None, sys.argv[3] if len(sys.argv) > 3 else None)
