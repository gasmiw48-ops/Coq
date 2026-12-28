# LES CARTES SPÉCIALES DU JEU EN LIGNE : la couronne du roi noir, la loupe des dames, l'étoile qui file, la glace du joueur bloqué.
# Mêmes outils que perdu.py ; rangé dans jeu/effets.bin. Repère : x à droite, y vers le fond, z vers le haut.
import numpy as np, math, sys, time
import coq as K
from coq import ell, cap, un, tailler, lisse, norm, mel, hexa
from paquet import Paquet, tri, sommets
from perdu import inter, alleger, pentes, poly, mettre, piece, bruit
OR, OR2 = '#FFC342', '#E08A12'

def faire_couronne(P):
    R, EV, n5 = .36, .20, 2 * math.pi / 5
    def angle(P_): a = np.arctan2(P_[..., 1], P_[..., 0]); return np.mod(a + n5 / 2, n5) - n5 / 2
    haut = lambda a: .20 + .26 * np.clip(1 - np.abs(a) / (n5 / 2), 0, 1) ** 1.15
    def cercle(P_):
        r = np.hypot(P_[..., 0], P_[..., 1]); z = P_[..., 2]; ra = R + EV * z; d = np.abs(r - ra) - .021; d = inter(d, (z - haut(angle(P_))) * .62, .02); d = inter(d, -z, .012)
        d = un(d, np.hypot(r - R - .006, z - .022) - .036, .016); d = un(d, np.hypot(r - (R + EV * .165) - .004, z - .165) - .021, .012)
        for k in range(5): a = k * n5; b = R + EV * .46; d = un(d, np.linalg.norm(P_ - np.array([b * math.cos(a), b * math.sin(a), .485]), axis=-1) - .052, .022)
        return d
    V, F = tailler(cercle, (-.58, -.58, -.05), (.58, .58, .57), .0125); V, F = alleger(V, F, 9000); N = pentes(cercle, V); z = V[:, 2]
    l = [piece(V, F, N, mel(hexa(OR), hexa(OR2), np.clip(.35 * lisse(.12, .0, z) + .20 * bruit(V, 9.), 0, 1)), .20 + .05 * np.abs(bruit(V, 14.)), 1., 0.)]
    # le velours, bombé, avec ses plis
    def velours(P_): a = np.arctan2(P_[..., 1], P_[..., 0]); r = np.hypot(P_[..., 0], P_[..., 1]); return (ell(P_, (0, 0, .06), (.345, .345, .285)) + .016 * np.cos(a * 10) * lisse(.05, .3, r)) * .9
    V, F = tailler(velours, (-.40, -.40, .03), (.40, .40, .40), .014); V, F = alleger(V, F, 2600); N = pentes(velours, V); l.append(piece(V, F, N, hexa('#7A0414') * (1 + .12 * bruit(V, 8.))[:, None], .92, 0, 0.))
    # les pierres : cinq grosses sous les pointes, cinq perles entre elles
    for k in range(5):
        for a, c, r, q in ((k * n5, ('#E8122E', '#1660E8', '#12A85A', '#E8122E', '#8A2BE0')[k], (.030, .050, .058), .095), ((k + .5) * n5, '#F4EFE2', (.028, .030, .030), .095)):
            u = np.array([math.cos(a), math.sin(a), 0]); ce = u * (R + EV * q + .026) + np.array([0, 0, q]); v, f = K.sphere(np.zeros(3), 1., 14); n = norm(v / np.array(r)); v = v * np.array(r); M = np.array([[u[0], -u[1], 0], [u[1], u[0], 0], [0, 0, 1.]]); l.append(piece(v @ M.T + ce, f, n @ M.T, hexa(c) * (1 + .5 * lisse(-.2, 1, n[:, 2]))[:, None], .06, 0., 1.))
    mettre(P, 'couronne', l, .35, 64, .30)

def faire_loupe(P):
    def anneau(P_): r = np.hypot(P_[..., 0], P_[..., 2]); d = np.hypot(r - .385, P_[..., 1]) - .046; d = un(d, np.hypot(r - .385, np.abs(P_[..., 1]) - .040) - .016, .012); d = un(d, cap(P_, (0, 0, -.42), (0, 0, -.58), .050, .040), .05); d = un(d, ell(P_, (0, 0, -.565), (.066, .066, .034)), .015); return un(d, ell(P_, (0, 0, -1.225), (.072, .072, .058)), .02)
    V, F = tailler(anneau, (-.46, -.10, -1.31), (.46, .10, .46), .013); V, F = alleger(V, F, 5200); l = [piece(V, F, pentes(anneau, V), mel(hexa(OR), hexa(OR2), np.clip(.4 + .4 * bruit(V, 7.), 0, 1)), .19, 1., 0.)]
    manche = lambda P_: ell(P_, (0, 0, -.90), (.082, .082, .345)) * .9
    V, F = tailler(manche, (-.10, -.10, -1.26), (.10, .10, -.54), .012); V, F = alleger(V, F, 1500); l.append(piece(V, F, pentes(manche, V), mel(hexa('#7A3214'), hexa('#3A1407'), np.clip(.5 + .5 * np.sin(V[:, 2] * 38 + 5 * V[:, 0]) * .6 + .3 * bruit(V, 11.), 0, 1)), .34, 0, .9)); mettre(P, 'loupe', l, .25, 56, .35)

def faire_etoile(P):
    pts = [(r * math.sin(k * math.pi / 5), r * math.cos(k * math.pi / 5)) for k in range(10) for r in [.62 if k % 2 == 0 else .275]]
    def etoile(P_): d2 = poly(P_[..., 0], P_[..., 2], pts); d = inter(d2 + .035, np.abs(P_[..., 1]) - .185 * np.clip(-d2 / .27, 0, 1) - .030, .035); return (d - .035) * .8
    V, F = tailler(etoile, (-.70, -.27, -.62), (.70, .27, .72), .015); V, F = alleger(V, F, 5200); mettre(P, 'etoile', [piece(V, F, pentes(etoile, V), mel(hexa('#FFD04A'), hexa('#FFA51E'), lisse(.15, .62, np.hypot(V[:, 0], V[:, 2]))), .21, 1., 0.)], .25, 56, .55)

def faire_glace(P):  # un bouquet de cristaux, taillés à plat ; la matière est le verre des fruits : l'alpha dit l'épaisseur
    R_ = np.random.default_rng(4); l = []
    for k in range(11):
        a = k * 2.399 + .3; d = .06 + .075 * k ** .78 if k else 0.; h = (.98 - .055 * k) * R_.uniform(.86, 1.12); r = (.20 - .009 * k) * R_.uniform(.9, 1.1); ax = norm(np.array([math.cos(a) * (.10 + .050 * k), math.sin(a) * (.10 + .050 * k), 1.])); b = np.array([math.cos(a) * d, math.sin(a) * d, -.05]); e1 = norm(np.cross(ax, [.3, 1, .2])); e2 = np.cross(ax, e1); s = 6
        an = np.arange(s) * 2 * math.pi / s + R_.uniform(0, 1); w = R_.uniform(.82, 1.15, s); c = np.cos(an)[:, None] * e1 + np.sin(an)[:, None] * e2; A = b + c * r * .82 * w[:, None]; B = b + ax * h * .74 + c * r * w[:, None]; T = b + ax * h + (e1 * R_.uniform(-.3, .3) + e2 * R_.uniform(-.3, .3)) * r
        V, N, F, H = [], [], [], []
        for i in range(s):
            j = (i + 1) % s
            for q in ([A[i], A[j], B[j], B[i]], [B[i], B[j], T]): n = norm(np.cross(q[1] - q[0], q[2] - q[0])); n = n if n @ (q[0] - b) > 0 or n @ c[i] > 0 else -n; m = len(V); V += q; N += [n] * len(q); H += [(x - b) @ ax / h for x in q]; F += [(m, m + 1, m + 2)] + ([(m, m + 2, m + 3)] if len(q) == 4 else [])
        V, N, H = np.array(V), np.array(N), np.array(H); l.append(piece(V, np.array(F), N, mel(hexa('#4FB6F2'), hexa('#D9F6FF'), np.clip(H * 1.1, 0, 1)), .1, 0, 1.))
    mettre(P, 'glace', l, .4, 32, .42)

def main(f, quoi=('couronne', 'loupe', 'etoile', 'glace')):
    P = Paquet(); t = time.time()
    if 'couronne' in quoi: faire_couronne(P)
    if 'loupe' in quoi: faire_loupe(P)
    if 'etoile' in quoi: faire_etoile(P)
    if 'glace' in quoi: faire_glace(P)
    P.ecrire(f); print('en', round(time.time() - t, 1), 's')
if __name__ == '__main__': main('/home/claude/refonte3d/jeu/effets.bin', *([tuple(sys.argv[1].split(','))] if len(sys.argv) > 1 else []))
