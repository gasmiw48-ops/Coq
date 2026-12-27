# CE QUI ARRIVE AU JOUEUR QUI PERD (mode table) : l'arbitre et son carton, le ballon, le requin, ce que la vague laisse derrière elle.
# Mêmes outils que le coq : des champs de distance sculptés, puis allégés et rangés dans jeu/perdu.bin.
# Repère : x vers l'avant, y vers la gauche, z vers le haut ; le paquet passe en y vers le haut.
import numpy as np, math, sys, time
import coq as K
from coq import ell, cap, un, tailler, lisse, norm, mel, hexa
from paquet import Paquet, tri, sommets
import lumiere as L
import fast_simplification as fs
VR = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0.]])
def srgb(c): c = np.clip(c, 0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
def inter(a, b, k): return -un(-a, -b, k)
def alleger(V, F, n):
    F = tri(F); V = np.asarray(V, np.float32)
    if len(F) > n: V, F = fs.simplify(V, F.astype(np.int32), target_reduction=1 - n / len(F))
    return np.asarray(V, float), np.asarray(F)
def pentes(f, V, e=2e-3):  # la normale vient de la forme exacte, pas des triangles
    return norm(np.stack([f(V + np.eye(3)[i] * e) - f(V - np.eye(3)[i] * e) for i in range(3)], -1))
def poly(X, Z, pts):  # distance signée à un contour fermé
    pts = np.array(pts, float); d = np.full(X.shape, 1e9); s = np.ones(X.shape)
    for i in range(len(pts)):
        a, b = pts[i], pts[i - 1]; e = b - a; wx, wz = X - a[0], Z - a[1]; t = np.clip((wx * e[0] + wz * e[1]) / (e @ e), 0, 1); d = np.minimum(d, (wx - t * e[0]) ** 2 + (wz - t * e[1]) ** 2)
        c1, c2, c3 = Z >= a[1], Z < b[1], e[0] * wz > e[1] * wx; s = np.where((c1 & c2 & c3) | (~c1 & ~c2 & ~c3), -s, s)
    return s * np.sqrt(d)
def mettre(P, nom, l, portee, n=80, plancher=.22, **info):  # l : morceaux {V,F,N,C,R,M,K,G[,O,W]}
    dec = np.cumsum([0] + [len(m['V']) for m in l]); t = lambda k: np.concatenate([m[k] for m in l]); V, N, C = t('V'), t('N'), t('C'); F = np.vstack([tri(m['F']) + dec[i] for i, m in enumerate(l)])
    g = (np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]) * N[F[:, 0]]).sum(1); F[g < 0] = F[g < 0][:, ::-1]
    ao = np.clip(plancher + (1 - plancher) * L.occ(V, N, L.scene(V, F), n, portee, .004) ** .9, 0, 1)
    k = dict(col=np.hstack([srgb(C), ao[:, None]]), mat=np.clip(np.stack([t('R'), t('M'), t('K'), t('G') / 8.], -1), 0, 1))
    if 'O' in l[0]: k.update(os=t('O'), poids=t('W'))
    print(nom, len(V), 'sommets', len(F), 'triangles', flush=True); return P.ajoute(nom, V @ VR.T, F, N @ VR.T, **k, **info)
def piece(V, F, N, coul, rug, met=0., ver=0., grain=0, **k):
    n = len(V); c = np.tile(np.asarray(coul, float), (n, 1)) if np.ndim(coul) == 1 else coul; b = lambda v: np.full(n, float(v)) if np.isscalar(v) else np.asarray(v, float); return dict(V=np.asarray(V, float), F=tri(F), N=N, C=c, R=b(rug), M=b(met), K=b(ver), G=b(grain), **k)

# ============================================================ LE REQUIN
# Il saute la gueule ouverte et referme ses mâchoires sur la jauge (1,6 de large) : une très grosse tête.
J = np.array([.50, 0, -.16]); OUV = math.radians(30)  # la charnière, l'ouverture au repos
def tourne(P, a):  # autour de la charnière : a > 0 relève l'avant
    x, z = P[..., 0] - J[0], P[..., 2] - J[2]; c, s = math.cos(a), math.sin(a); return np.stack([x * c - z * s + J[0], P[..., 1], x * s + z * c + J[2]], -1)
def r_haut(P):
    d = ell(P, (-.05, 0, .06), (1.95, .98, 1.00)); d = un(d, ell(P, (.82, 0, .28), (1.20, .97, .76), .03), .30); S = P * np.array([1, 1., 1.10]); d = un(d, cap(S, (.70, 0, .32), (1.70, 0, .40), .93, .64), .24); d = un(d, cap(S, (1.70, 0, .40), (2.44, 0, .47), .64, .21), .20)
    d = un(d, cap(P, (-.95, 0, .08), (-2.70, 0, .20), .76, .13), .40); Q = np.stack([P[..., 0], np.abs(P[..., 1]), P[..., 2]], -1)
    d = un(d, ell(Q, (1.56, .58, .82), (.48, .20, .11), -.30), .12)  # l'arcade, qui lui donne l'air fâché
    return d
def r_bas(P):  # la mâchoire du bas, sculptée fermée puis ouverte
    Q = tourne(P, OUV); d = ell(Q, (.98, 0, -.30), (1.22, .84, .52)); d = inter(d, Q[..., 2] + .175, .05); return un(d, ell(P, (.10, 0, -.42), (.95, .84, .58)), .22)
def r_plein(P): return un(r_haut(P), r_bas(P), .13)
def r_gueule(P):  # l'ouverture entre les deux mâchoires, et la gorge
    Q = tourne(P, OUV); x, ay = P[..., 0], np.abs(P[..., 1]); w = .66 + 1.9 * lisse(.86, 1.22, x); d = np.maximum(P[..., 2] - (-.135 + .03 * (x - .5)), -(Q[..., 2] + .185)); d = inter(d, ay - w, .06); d = np.maximum(d, .52 - x)
    d = np.minimum(d, ell(P, (1.20, 0, -.10), (1.02, .66, .34))); d = np.minimum(d, ell(Q, (1.16, 0, -.19), (.92, .62, .22))); return np.minimum(d, ell(P, (.62, 0, -.32), (.42, .56, .34), -.25))
DORS = [(.42, .80), (.10, 1.34), (-.30, 1.86), (-.52, 1.98), (-.60, 1.86), (-.55, 1.42), (-.72, 1.02), (-.98, .72), (-.3, .3)]
QUEUE = [(-2.25, .20), (-2.62, .52), (-3.02, 1.12), (-3.42, 1.66), (-3.56, 1.70), (-3.52, 1.42), (-3.20, .74), (-3.02, .24), (-3.10, -.18), (-3.30, -.66), (-3.28, -.84), (-3.08, -.72), (-2.72, -.22)]
DORS2 = [(-1.72, .40), (-1.98, .76), (-2.16, .82), (-2.10, .60), (-2.26, .36)]
def lame(P, pts, ep, haut0, haut1, r=.035, k=.10):  # une nageoire : un contour, plus fin vers le bout
    d2 = poly(P[..., 0], P[..., 2], pts) - r; t = np.clip((P[..., 2] - haut0) / (haut1 - haut0), 0, 1); return inter(d2, np.abs(P[..., 1]) - ep * (1 - .78 * t), k * .5)
PECT = [(.52, .0), (.28, .62), (-.22, 1.22), (-.52, 1.50), (-.64, 1.46), (-.50, 1.02), (-.44, .52), (-.50, .0)]
def pectorale(P):  # x, distance le long de la nageoire, épaisseur
    Q = np.stack([P[..., 0], np.abs(P[..., 1]), P[..., 2]], -1) - np.array([.12, .66, -.30]); a = math.radians(-32); u = Q[..., 1] * math.cos(a) + Q[..., 2] * math.sin(a); v = -Q[..., 1] * math.sin(a) + Q[..., 2] * math.cos(a); d2 = poly(Q[..., 0], u, PECT) - .04; return inter(d2, np.abs(v) - .115 * (1 - .74 * np.clip(u / 1.5, 0, 1)), .05)
def requin(P):
    d = r_plein(P); d = un(d, lame(P, DORS, .16, .8, 2.0), .14); d = un(d, lame(P, DORS2, .07, .4, .85), .08); q = np.minimum(np.abs(P[..., 2] - .2) / 1.5, 1); d = un(d, lame(np.stack([P[..., 0], P[..., 1], .2 + np.abs(P[..., 2] - .2)], -1) * [1, 1, 0] + np.stack([0 * q, 0 * q, P[..., 2]], -1), QUEUE, .115, .2, 1.9), .14); d = un(d, pectorale(P), .12)
    ay = np.abs(P[..., 1])  # les ouïes : cinq fentes
    for i in range(5): x0 = .28 - .155 * i; c = (P[..., 0] - x0 + .10 * (P[..., 2] - .05) + .10 * (P[..., 2] - .05) ** 2); d = d + .055 * np.exp(-(c / .020) ** 2) * lisse(.42, .60, ay) * lisse(-.50, -.36, P[..., 2]) * lisse(.52, .36, P[..., 2])
    return inter(d, -r_gueule(P), .035)
def bruit(P, f, g=0):  # un bruit doux, sans bibliothèque
    p = P * f + g; return (np.sin(p[..., 0] * 1.7 + 1.3 * np.sin(p[..., 2] * 1.1)) + np.sin(p[..., 1] * 1.9 + 1.1 * np.sin(p[..., 0] * 1.3 + 2)) + np.sin(p[..., 2] * 2.1 + 1.2 * np.sin(p[..., 1] * 1.2 + 4))) / 3
OSR = ['tete', 'dos1', 'dos2', 'dos3', 'dos4', 'machoire']; XOS = [.95, .05, -.85, -1.65, -2.45]
def poids_r(V, dent=None):
    x = V[:, 0]; n = len(V); O = np.zeros((n, 4), int); W = np.zeros((n, 4)); k = np.zeros(n, int); t = np.zeros(n)
    for i in range(4): s = (x <= XOS[i]) & (x > XOS[i + 1]); k[s] = i; t[s] = (XOS[i] - x[s]) / (XOS[i] - XOS[i + 1])
    s = x <= XOS[4]; k[s] = 3; t[s] = 1.; t = t * t * (3 - 2 * t); a = np.degrees(np.arctan2(-(V[:, 2] - J[2]), np.maximum(x - J[0], 1e-3))); m = lisse(7, 22, a) * lisse(.42, .86, x) if dent is None else np.full(n, float(dent))
    O[:, 0] = k; O[:, 1] = k + 1; O[:, 2] = 5; W[:, 0] = (1 - t) * (1 - m); W[:, 1] = t * (1 - m); W[:, 2] = m; return O, W
def dents():
    l = []
    def rang(f, plan, signe, n, h, recul, angle, os, saut=0.):  # on cherche le bord de la mâchoire, puis on plante
        c = np.array([1.02, 0.]); A = np.radians(np.linspace(-angle, angle, n))
        for i, a in enumerate(A):
            r = np.linspace(.2, 2.2, 800); X = np.stack([c[0] + r * np.cos(a), c[1] + r * np.sin(a) * .98, np.full(800, plan)], -1); d = f(X); q = np.flatnonzero(d > 0)
            if not len(q): continue
            R_ = r[q[0]] - recul; p = np.array([c[0] + R_ * math.cos(a), R_ * math.sin(a) * .98, plan - signe * .035]); hh = h * (.72 + .42 * math.cos(a * .9)) * (1.10 if i % 2 else .92); la = .100 * (.8 + .4 * math.cos(a)); de = np.array([math.cos(a), math.sin(a), 0]); tg = np.array([-math.sin(a), math.cos(a), 0]); up = np.array([0, 0, signe * 1.])
            # une dent : un triangle bombé dehors, plat dedans, la pointe un peu vers la gorge
            nu, nv = 6, 7; U, W_ = np.meshgrid(np.linspace(0, 1, nu), np.linspace(-1, 1, nv), indexing='ij'); U, W_ = U.ravel(), W_.ravel(); lar = la * (1 - U ** 1.25) + .003; V = []
            for co in (1, -.35): V.append(p + (tg * (W_ * lar)[:, None]) + up * (U * hh)[:, None] + de * ((co * .042 * (1 - W_ ** 2) * (1 - U * .8)) - .045 * U ** 2 - .008)[:, None])
            V = np.vstack(V); g = np.arange(nu * nv).reshape(nu, nv); F1 = np.stack([g[:-1, :-1], g[1:, :-1], g[1:, 1:], g[:-1, 1:]], -1).reshape(-1, 4); F = tri(np.vstack([F1, F1[:, ::-1] + nu * nv])); N = sommets(V, F); m = V.mean(0)
            if ((V - m) * N).sum() < 0: N = -N
            l.append((V, F, N, os, np.concatenate([U, U])))
    h = lambda X: r_haut(X); b = lambda X: r_bas(tourne(X, -OUV))
    rang(h, -.10, -1, 21, .40, .050, 96, 0); rang(h, -.12, -1, 17, .20, .22, 86, 0); rang(b, -.21, 1, 19, .345, .060, 92, 1)
    o = []
    for V, F, N, os, u in l:
        if os: V = tourne(V, -OUV); N = tourne(N + J, -OUV) - J
        O, W = poids_r(V, os); o.append(piece(V, F, N, mel(hexa('#E8D2B0'), hexa('#FFFDF4'), lisse(0, .35, u)), .22, 0, .9, O=O, W=W))
    return o
def faire_requin(P):
    t = time.time(); V, F = tailler(requin, (-3.75, -2.35, -1.62), (2.85, 2.35, 2.12), .036); print('  taillé', len(F), round(time.time() - t, 1), 's', flush=True); V, F = alleger(V, F, 15000); N = pentes(requin, V)
    dedans = (r_plein(V) < -.012) & (np.abs(r_gueule(V)) < .035); x, y, z = V.T; ouie = lisse(.004, .030, -r_plein(V)) * ~dedans * (np.abs(y) > .4) * (x > -.55) * (x < .5); ligne = -.02 + .10 * np.sin(x * 1.9 + .6) + .055 * bruit(V, 5.) - .16 * lisse(.9, 2.2, x); dos = lisse(-.055, .075, z - ligne); nage = (np.abs(y) > 1.02) | (z > 1.02) | (x < -2.75); dos = np.where(np.abs(y) > 1.0, lisse(-.05, .10, N[:, 2]), dos); dos = np.where((x < -2.6) | (z > .95), 1, dos)
    bleu = mel(hexa('#6F8CA4'), hexa('#3F5C76'), np.clip(lisse(.3, 1.6, z) + .25 * bruit(V, 3.1, 2.), 0, 1)); bleu = bleu * (1 + .16 * bruit(V, 8., 1.))[:, None]; C = mel(hexa('#E9EEEA') * (1 + .05 * bruit(V, 6.))[:, None], bleu, dos); C = mel(C, hexa('#142230'), np.clip(lisse(1.55, 1.95, z) + lisse(1.95, 2.25, np.abs(y)) + lisse(-3.2, -3.5, x), 0, 1) * .55)
    fond = lisse(-.02, -.30, r_plein(V)); rouge = mel(hexa('#D9606A'), hexa('#8E1626'), fond); rouge = mel(rouge, hexa('#3A0410'), lisse(1.0, .55, x)); C = np.where(dedans[:, None], rouge, C); C = mel(C, hexa('#1B2A38'), ouie * .85); O, W = poids_r(V)
    l = [piece(V, F, N, C, np.where(dedans, .30, .44 + .08 * (1 - dos)), 0, np.where(dedans, 1., .42), O=O, W=W)] + dents()
    for c in (1, -1):  # l'œil : petit, noir, brillant, cerclé de clair
        r = np.linspace(1.3, .2, 900); X = np.stack([np.full(900, 1.62), c * r, np.full(900, .60)], -1); q = np.flatnonzero(r_haut(X) < 0)[0]; ctr = np.array([1.62, c * (r[q] - .072), .60]); v, f = K.sphere(ctr, .150, 40); n = norm(v - ctr); e = norm(np.array([.78, c * .62, -.02])); an = np.degrees(np.arccos(np.clip(n @ e, -1, 1))); O, W = poids_r(v, 0)
        l.append(piece(v, f, n, mel(mel(hexa('#040405'), hexa('#F3D36A'), lisse(24, 27, an)), hexa('#0A0C10'), lisse(50, 54, an)), .08, 0, 1., O=O, W=W))
    PV = np.array([[a, 0, .10] for a in XOS] + [J]) @ VR.T; mettre(P, 'requin', l, .8, 72, .20, piv=np.round(PV, 5).tolist(), noms=OSR)

# ============================================================ LE BALLON : douze pentagones, vingt hexagones, de vraies coutures
def faire_ballon(P):
    g = (1 + 5 ** .5) / 2; I = norm(np.array([(0, a, b * g) for a in (1, -1) for b in (1, -1)] + [(a, b * g, 0) for a in (1, -1) for b in (1, -1)] + [(b * g, 0, a) for a in (1, -1) for b in (1, -1)], float)); d = np.linalg.norm(I[:, None] - I[None], axis=-1); e = np.sort(d[0])[1]; S = []
    for i in range(12):
        for j in range(12):
            if abs(d[i, j] - e) < 1e-3: S.append((I[i] * 2 + I[j]) / 3)
    S = np.array(S); lon = np.linalg.norm(S[0]); T = [(I[i], True) for i in range(12)]
    for i in range(12):
        for j in range(i + 1, 12):
            for k in range(j + 1, 12):
                if abs(d[i, j] - e) < 1e-3 and abs(d[j, k] - e) < 1e-3 and abs(d[i, k] - e) < 1e-3: T.append((norm(I[i] + I[j] + I[k]), False))
    l = []
    for c, noir in T:
        n = 5 if noir else 6; q = np.argsort(-(S @ c))[:n]; s = S[q]; e1 = norm(np.cross(c, [.31, .52, .79])); e2 = np.cross(c, e1); s = s[np.argsort(np.arctan2(s @ e2, s @ e1))]; m = s.mean(0); V = [m]; bord = [0.]; idx = {}; F = []; R_ = 6
        for a in range(1, R_ + 1):
            for k in range(n):
                for b in range(a): f = b / a; idx[(a, k * a + b)] = len(V); V.append(m + ((s[k] * (1 - f) + s[(k + 1) % n] * f) - m) * (a / R_ if a < R_ else 1.)); bord.append(a / R_)
        for a in range(1, R_ + 1):
            tot, pr = n * a, n * (a - 1)
            for k in range(n):
                for b in range(a):
                    p, r = idx[(a, k * a + b)], idx[(a, (k * a + b + 1) % tot)]; i0 = 0 if a == 1 else idx[(a - 1, (k * (a - 1) + b) % pr)]; F.append((i0, p, r))
                    if b < a - 1: F.append((i0, r, idx[(a - 1, (k * (a - 1) + b + 1) % pr)]))
        V = norm(np.array(V)); bord = np.array(bord); creux = lisse(.80, 1., bord); N = V.copy(); V = V * (1 - .030 * creux ** 2)[:, None]; F = np.array(F); N = norm(sommets(V * (1 + .0), F) * .8 + N * .2); N = np.where((N * V).sum(1, keepdims=True) < 0, -N, N)
        C = mel(hexa('#15171D') if noir else hexa('#F6F6F1'), hexa('#0A0B0E') if noir else hexa('#8B8F92'), creux ** 3 * .85); l.append(piece(V, F, N, C, .34 + .2 * creux, 0, .55))
    mettre(P, 'ballon', l, .10, 48, .35)

# ============================================================ L'ARBITRE : le maillot jaune, le short noir et le sifflet ; le coq, lui, est celui du jeu
def faire_arbitre(P):
    c0 = np.array([.150, 0, .700]); n0 = norm(np.array([.34, 0, 1.])); q0 = np.array([-.205, 0, .60]); nq = norm(np.array([-1., 0, .28])); Z0 = .425
    col = lambda P_: (P_ - c0) @ n0; croupe = lambda P_: (P_ - q0) @ nq; peau = lambda P_: K.corps(P_)
    def maillot(P_): d = peau(P_) - .046; d = inter(d, col(P_), .012); d = inter(d, croupe(P_), .012); d = inter(d, Z0 - P_[..., 2], .010); return np.maximum(d, -(peau(P_) - .020))
    def short(P_): d = peau(P_) - .050 - .012 * lisse(.40, .33, P_[..., 2]); d = inter(d, P_[..., 2] - Z0 - .004, .010); d = inter(d, .325 - P_[..., 2], .010); d = inter(d, croupe(P_), .012); return np.maximum(d, -(peau(P_) - .018))
    def bords(P_): b = peau(P_) - .040; return np.minimum(np.minimum(np.hypot(b, col(P_)) - .020, np.maximum(np.hypot(b, croupe(P_)) - .013, Z0 - .02 - P_[..., 2])), np.maximum(np.hypot(b, P_[..., 2] - Z0) - .013, croupe(P_)))
    l = []
    for f, n, co, ru, a, b, pas in ((maillot, 5200, '#F2BE00', .62, (-.34, -.28, .36), (.40, .28, .86), .0075), (short, 2600, '#14161D', .60, (-.30, -.28, .28), (.36, .28, .47), .0075), (bords, 2400, '#14161D', .55, (-.34, -.28, .36), (.40, .28, .86), .0068)):
        V, F = tailler(f, a, b, pas); V, F = alleger(V, F, n); l.append(piece(V, F, pentes(f, V), hexa(co), ru, 0, .06))
    # la poche et ses cartons, sur le cœur
    mettre(P, 'arb_tenue', l, .10, 64, .45)
    # le sifflet, dans le bec ; il est posé sur la tête, donc déjà à la bonne taille
    b0 = np.array([.474, 0, .966])
    def sifflet(P_):
        q = P_ - b0; r = np.hypot(q[..., 0] - .022, q[..., 2] + .012); d = inter(r - .030, np.abs(q[..., 1]) - .021, .008); bo = np.stack([np.abs(q[..., 0] + .026) - .034, np.abs(q[..., 1]) - .018, np.abs(q[..., 2] - .008) - .0095], -1); d = un(d, np.linalg.norm(np.maximum(bo, 0), axis=-1) + np.minimum(bo.max(-1), 0) - .003, .008); d = np.maximum(d, -(np.maximum(np.maximum(np.abs(q[..., 0] - .006) - .010, np.abs(q[..., 1]) - .013), .006 - q[..., 2]))); return np.minimum(d, np.maximum(np.hypot(np.hypot(q[..., 0] - .060, q[..., 2] + .012) - .012, q[..., 1]) - .0035, -.1))
    V, F = tailler(sifflet, tuple(b0 - [.075, .035, .055]), tuple(b0 + [.085, .035, .045]), .0024); V, F = alleger(V, F, 1500); s = [piece(V, F, pentes(sifflet, V, 1e-3), hexa('#D7DEE8'), .20, 1., 0.)]
    t = np.linspace(0, 1, 26); Q = np.stack([.546 - .30 * t ** 1.1, .010 + .075 * np.sin(np.pi * t * .5), .950 - .30 * np.sin(np.pi * t * .62) - .02 * t], -1); T = norm(np.gradient(Q, axis=0)); B = norm(np.cross(T, [0, 1, .1])); N_ = np.cross(T, B); a = np.linspace(0, 2 * np.pi, 6, endpoint=False); n = (np.cos(a)[None, :, None] * B[:, None] + np.sin(a)[None, :, None] * N_[:, None]).reshape(-1, 3); V = np.repeat(Q, 6, 0) + n * .0055; g = np.arange(len(V)).reshape(-1, 6); h = np.roll(g, -1, 1); s.append(piece(V, np.stack([g[:-1], g[1:], h[1:], h[:-1]], -1).reshape(-1, 4), n, hexa('#14161D'), .6))
    mettre(P, 'arb_sifflet', s, .05, 48, .4)

def carton(P, nom, l, h, ep, r, co):  # un carton aux coins ronds, posé debout
    a = []; [a.append((sx * (l / 2 - r) + r * math.cos(t), sz * (h / 2 - r) + r * math.sin(t))) for sx, sz, t0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for t in np.radians(np.linspace(t0, t0 + 90, 7))]
    a = np.array(a); n = len(a); no = []; [no.append((math.cos(t), math.sin(t))) for t0 in (0, 90, 180, 270) for t in np.radians(np.linspace(t0, t0 + 90, 7))]; no = np.array(no); an = [(ep / 2, .0, 0.), (ep / 2 * .55, .5 * ep, .7), (-ep / 2 * .55, .5 * ep, .7), (-ep / 2, .0, 0.)]
    V, N, F = [], [], []
    for y, d, k in an: V.append(np.stack([a[:, 0] + no[:, 0] * d, np.full(n, y), a[:, 1] + no[:, 1] * d], -1)); N.append(norm(np.stack([no[:, 0] * max(k, .02), np.full(n, math.copysign(.35 if k else 1, y)), no[:, 1] * max(k, .02)], -1)))
    for i in range(3): p = i * n; F += [(p + j, p + (j + 1) % n, p + n + (j + 1) % n, p + n + j) for j in range(n)]
    V, N = np.vstack(V), np.vstack(N); F = tri(np.array(F)); b = len(V)
    C = np.tile(hexa(co), (len(V), 1)); bord = lambda q: a * (1 - q / np.array([l / 2, h / 2]))  # un filet clair, comme sur un vrai carton
    for y in (ep / 2, -ep / 2):
        for q0, q1, k in ((0., .045, 1.), (.045, .062, 1.9), (.062, .329, .86)):
            m = len(V); V = np.vstack([V] + [np.stack([bord(q)[:, 0], np.full(n, y), bord(q)[:, 1]], -1) for q in (q0, q1)]); N = np.vstack([N, np.tile([0, math.copysign(1, y), 0], (2 * n, 1))]); c = hexa(co) * k if k < 1.5 else hexa('#FF8A7A'); z = (V[m:, 2] / h + .5)[:, None]; C = np.vstack([C, np.tile(c, (2 * n, 1)) * (.80 + .34 * z)]); F = np.vstack([F, tri(np.array([(m + j, m + n + j, m + n + (j + 1) % n, m + (j + 1) % n) for j in range(n)]))])
    mettre(P, nom, [piece(V, F, N, C, .30, 0, .55)], .02, 24, .9)

# ============================================================ CE QUE LA VAGUE LAISSE : des algues sur la colonne, une étoile de mer
def faire_algues(P):
    R = np.random.default_rng(11); l = []; bois_h, prof, lar = 2.30, .83, 1.28
    for k in range(9):  # un ruban ondulé qui part du haut et pend devant
        x0 = R.uniform(-1.05, 1.05); L_ = R.uniform(.45, 1.10); w = R.uniform(.07, .12); n = 26; t = np.linspace(0, 1, n); f = .32 / (L_ + .32)
        y = np.where(t < f, -(prof - .30) - (.36) * t / f, -(prof + .075) - .02 * np.sin(t * 9 + k)); z = np.where(t < f, bois_h + .055 + .012 * np.sin(t * 20 + k), bois_h + .05 - (t - f) / (1 - f) * L_); x = x0 + .10 * np.sin(t * 5 + k * 1.7) + R.uniform(-.25, .25) * t; Q = np.stack([x, y, z], -1); T = norm(np.gradient(Q, axis=0)); v = np.linspace(-1, 1, 5); larg = w * (1 - t ** 4) * (.7 + .3 * np.sin(t * 6 + 1)); lat = np.array([1., 0, 0]); lat = norm(lat - T * (T @ lat)[:, None]); no = np.cross(T, lat); no = np.where((no @ np.array([0, -1, .4]))[:, None] < 0, -no, no); fr = .035 * np.sin(t[:, None] * 34 + 5 * v[None] + k) * np.abs(v[None])
        V = (Q[:, None] + lat[:, None] * (larg[:, None] * v[None])[..., None] + no[:, None] * (.02 + fr)[..., None]).reshape(-1, 3); g = np.arange(n * 5).reshape(n, 5); F = np.stack([g[:-1, :-1], g[1:, :-1], g[1:, 1:], g[:-1, 1:]], -1).reshape(-1, 4); N = sommets(V, tri(F)); N = np.where((N @ np.array([0, -1, .4]))[:, None] < 0, -N, N); m = np.repeat(np.abs(v)[None], n, 0).ravel(); u = np.repeat(t, 5); c = mel(hexa('#2E5A1C'), hexa('#6E9A2A'), m * .8); c = mel(c, hexa('#3B4A12'), u * .5) * R.uniform(.75, 1.15)
        l.append(piece(V, F, N, c, .28, 0, .9)); F2 = tri(F)[:, ::-1]; l.append(piece(V - N * .006, F2, -N, c * .5, .4, 0, .5))
    def etoile(P_):
        q = P_ - np.array([-.92, -(prof + .085), .42]); a = np.arctan2(q[..., 2], q[..., 0]) - .3; r = np.hypot(q[..., 0], q[..., 2]); s = np.mod(a + math.pi / 5, 2 * math.pi / 5) - math.pi / 5; u, v = r * np.cos(s), r * np.sin(s); t = np.clip(u / .235, 0, 1); d = np.hypot(np.hypot(u - t * .235, v), q[..., 1] * 1.25) - (.070 - .045 * t); return d + .006 * np.sin(u * 95) * lisse(.03, .0, np.abs(v)) * (q[..., 1] < 0)
    V, F = tailler(etoile, (-1.30, -(prof + .20), .05), (-.55, -(prof - .02), .80), .012); V, F = alleger(V, F, 1700); N = pentes(etoile, V); q = V - np.array([-.92, 0, .42]); r = np.hypot(q[:, 0], q[:, 2]); l.append(piece(V, F, N, mel(hexa('#FF7A2E'), hexa('#D8421A'), lisse(.05, .27, r)), .55, 0, .5)); mettre(P, 'algues', l, .16, 48, .4)

def main(f, quoi=('requin', 'ballon', 'arbitre', 'carton', 'algues')):
    P = Paquet(); t = time.time()
    if 'requin' in quoi: faire_requin(P)
    if 'ballon' in quoi: faire_ballon(P)
    if 'arbitre' in quoi: faire_arbitre(P)
    if 'carton' in quoi: carton(P, 'carton', .66, .94, .030, .085, '#F00A14')
    if 'algues' in quoi: faire_algues(P)
    P.ecrire(f); print('en', round(time.time() - t, 1), 's')
if __name__ == '__main__': main('/home/claude/refonte3d/jeu/perdu.bin', *([tuple(sys.argv[1].split(','))] if len(sys.argv) > 1 else []))
