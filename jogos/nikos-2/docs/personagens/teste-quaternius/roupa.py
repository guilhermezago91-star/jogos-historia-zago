# TESTE: quíton e himátion em panos de uma camada só (bordas limpas), montados em volta das medidas do próprio corpo.
# Precisa de material dos dois lados. Eixos: x = lado (+x esquerda da pessoa), y = altura, z = frente.
import numpy as np
import corpo as C

QUITON, HIMATION, COURO = 0xc4b285, 0xefe6d0, 0x6b4a2e
P_ = 2.5   # quanto o anel é "quadrado": envolve melhor o tronco que uma elipse

def perto(V, BV, BW):   # pesos do ponto do corpo mais próximo (o pano dobra junto com a pele)
    i = np.concatenate([np.argmin(((V[k:k + 400, None] - BV[None]) ** 2).sum(2), 1) for k in range(0, len(V), 400)])
    return BW[i].copy()

class Medidas:
    def __init__(s, BV, BW):
        braco = sum(BW[:, C.IX[n]] for n in C.NOMES if n.startswith(('upperarm', 'lowerarm', 'hand')))
        tr = (braco < .45) & (np.abs(BV[:, 0]) < .24)
        s.TV, s.TW, s.BV, s.BW = BV[tr], BW[tr], BV, BW
        ys = np.linspace(.92, 1.50, 30); linhas = []
        for y in ys:
            f = s.TV[np.abs(s.TV[:, 1] - y) < .03]; z0, z1 = f[:, 2].min(), f[:, 2].max()
            linhas.append((np.abs(f[:, 0]).max(), (z1 - z0) / 2, (z1 + z0) / 2))
        L = np.array(linhas); k = np.array([1, 2, 3, 2, 1]) / 9
        L = np.stack([np.convolve(np.pad(L[:, i], 2, 'edge'), k, 'valid') for i in range(3)], 1)
        s.ys, s.L = ys, L

    def pele_z(s, x, y, frente):   # onde está a pele na frente ou nas costas, nesse ponto
        f = s.BV[(np.abs(s.BV[:, 0] - x) < .022) & (np.abs(s.BV[:, 1] - y) < .022)]
        return None if len(f) < 3 else (f[:, 2].max() if frente else f[:, 2].min())
    def alto(s, x):   # altura do ombro nesse ponto
        f = s.BV[(np.abs(s.BV[:, 0] - x) < .018) & (s.BV[:, 1] > 1.35) & (np.abs(s.BV[:, 2] + .055) < .05)]
        return f[:, 1].max() if len(f) else 9
    def junto(s, x, y, z, frente, folga):   # o pano não fica mais longe da pele que a folga
        p = s.pele_z(x, y, frente)
        return z if p is None else (min(z, p + folga) if frente else max(z, p - folga))

    def anel(s, y, th, folga=0.0):   # devolve pontos e o valor da dobra (para sombrear)
        y = np.broadcast_to(np.asarray(y, float), th.shape)
        rx = np.minimum(np.interp(y, s.ys, s.L[:, 0]), .186) + .016
        rz = np.interp(y, s.ys, s.L[:, 1]) + .020
        zc = np.interp(y, s.ys, s.L[:, 2])
        cinto = np.exp(-((y - 1.04) / .045) ** 2); rx = rx - .008 * cinto; rz = rz - .006 * cinto
        saia = C.suave(1.00, .42, y)                                    # a saia abre até a barra
        rx = rx * (1 - saia) + .232 * saia; rz = rz * (1 - saia) + .178 * saia; zc = zc * (1 - saia) - .018 * saia
        dobra = np.sin(7 * th + 1.2 * np.sin(2 * th)) + .35 * np.sin(13 * th + 1.7)
        amp = .006 * C.suave(1.45, 1.30, y) + .024 * saia
        sn, cs = np.sin(th), np.cos(th)
        x = np.sign(sn) * np.abs(sn) ** (2 / P_) * (rx + folga + amp * dobra)
        z = zc + np.sign(cs) * np.abs(cs) ** (2 / P_) * (rz + folga + amp * dobra)
        return np.stack([x, y, z], -1), dobra * (.35 + .65 * saia)

def grade(P, fecha=True):   # P: (linhas, colunas, 3), de cima para baixo
    n, m = P.shape[:2]; T = []
    for i in range(n - 1):
        for j in range(m if fecha else m - 1):
            a, b, c, d = i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j
            T += [[a, d, c], [a, c, b]]
    return P.reshape(-1, 3).copy(), np.array(T)

def virar(V, T, fora):   # deixa a face "de fora" para fora (fora = direção esperada em cada triângulo)
    N = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    return T[:, ::-1] if np.einsum('ij,ij->', N, fora) < 0 else T

def radial(V, T):
    c = V[T].mean(1); return c - np.stack([0 * c[:, 0], c[:, 1], np.full(len(c), -.02)], 1)

def pesos_roupa(M, V, BV=None, BW=None):   # em cima segue a pele; na saia segue as coxas sem abrir o pano
    cima = perto(V, M.TV if BV is None else BV, M.TW if BW is None else BW)
    baixo = C.pesos_pano(V)
    joelho = C.suave(.64, .46, V[:, 1]) * .92
    for lado in 'lr':
        t = baixo[:, C.IX['thigh_' + lado]].copy()
        baixo[:, C.IX['thigh_' + lado]] = t * (1 - joelho); baixo[:, C.IX['calf_' + lado]] += t * joelho
    k = C.suave(.93, 1.08, V[:, 1])[:, None]
    W = cima * k + baixo * (1 - k)
    return W / W.sum(1, keepdims=True)

def cor(hexa, dobra, forca):
    return np.clip(C.rgb(hexa) * (1 + forca * np.clip(dobra - .25, -1.3, .25))[:, None], 0, 1)

def quiton(M, K, ys, mangas_k, barra=.43, dentro=False):   # dentro: sem manto por cima, as duas mangas começam embaixo do ombro
    partes = []
    th = np.arange(K) * 2 * np.pi / K
    linhas, dob = [], []
    # gola: anel redondo em volta do pescoço, borda limpa, um pouco mais funda na frente
    pesc = M.BV[(np.abs(M.BV[:, 1] - 1.505) < .02) & (np.abs(M.BV[:, 0]) < .11)]
    z0, z1 = pesc[:, 2].min(), pesc[:, 2].max(); rx, rz, zc = .082, (z1 - z0) / 2 + .016, (z1 + z0) / 2
    frente = np.maximum(np.cos(th), 0) ** 3
    linhas.append(np.stack([np.sin(th) * rx, 1.512 - .060 * frente, zc + np.cos(th) * (rz + .004 * frente)], -1)); dob.append(0 * th)
    for y in ys:
        P, d = M.anel(np.minimum(y, linhas[-1][:, 1] - .012) if y > 1.38 else y, th)
        linhas.append(P); dob.append(d)
    P, d = M.anel(barra + .008 * np.sin(5 * th), th); linhas.append(P); dob.append(d)
    V, T = grade(np.array(linhas)); T = virar(V, T, radial(V, T))
    partes.append((V, T, cor(QUITON, np.concatenate(dob), .17), pesos_roupa(M, V)))
    # mangas curtas, medidas no braço
    a = np.arange(mangas_k) * 2 * np.pi / mangas_k
    for l in (1, -1):
        aneis = []
        for x in ((.190, .245, .300) if l > 0 and not dentro else (.125, .185, .245, .300)):   # à esquerda o começo fica sob o manto
            f = M.BV[(np.abs(M.BV[:, 0] - l * x) < .022) & (M.BV[:, 1] > 1.30)]
            cy, cz = (f[:, 1].max() + f[:, 1].min()) / 2, (f[:, 2].max() + f[:, 2].min()) / 2
            ry, rz = (f[:, 1].max() - f[:, 1].min()) / 2 + .012, (f[:, 2].max() - f[:, 2].min()) / 2 + .012
            if x < .2: ry, rz = min(ry, .075), min(rz, .075)
            if l > 0 and not dentro: ry, rz = ry * .86, rz * .88
            aneis.append(np.stack([np.full(len(a), l * x), cy + np.cos(a) * ry, cz + np.sin(a) * rz], -1))
        V, T = grade(np.array(aneis))
        eixo = V[T].mean(1); eixo = eixo - np.stack([eixo[:, 0], np.full(len(eixo), 1.45), np.full(len(eixo), -.06)], 1); T = virar(V, T, eixo)
        partes.append((V, T, cor(QUITON, np.sin(np.tile(a, 4) * 3), .08), perto(V, M.BV, M.BW)))
    return partes

def himation(M, K, nl, rolo_k, barra=.36, topo0=1.085, sobe=.385):
    partes = []
    th = np.arange(K) * 2 * np.pi / K
    # borda de cima em diagonal: alto no ombro esquerdo, baixo no quadril direito
    topo = topo0 + sobe * C.suave(-.75, .80, np.sin(th)) + .035 * np.maximum(-np.cos(th), 0)
    fim = barra + .012 * np.sin(5 * th) + .020 * np.cos(th)
    linhas, dob = [], []
    ts = [(0.0, .004, -.3), (.030, .017, .25), (.085, .004, -2.0)] if nl > 6 else [(0.0, .008, 0)]   # (posição, saliência, sombra): o rolo de cima
    ini = ts[-1][0]; ts += [(ini + (1 - ini) * k / (nl - 1), 0, None) for k in range(1, nl)]
    for t, sali, sombra in ts:
        y = topo + (fim - topo) * t
        P, d = M.anel(y, th, .029)
        vinco = np.sin(30 * (y - .9 * P[:, 0]) + 2 * np.sin(th)) * np.sin(np.pi * min(t * 1.5, 1))   # dobras em diagonal
        r = P - np.stack([0 * y, y, np.full(len(y), -.02)], 1); r /= np.linalg.norm(r, axis=1, keepdims=True)
        linhas.append(P + r * (sali + .010 * vinco)[:, None]); dob.append(d * .8 + 1.2 * vinco if sombra is None else np.full(K, float(sombra)))
    V, T = grade(np.array(linhas)); T = virar(V, T, radial(V, T))
    partes.append((V, T, cor(HIMATION, np.concatenate(dob), .15), pesos_roupa(M, V)))
    # a ponta que passa por cima do ombro esquerdo (da frente para as costas)
    def lado(y, frente, x, folga=.052):
        th_ = np.linspace(-np.pi / 2, np.pi / 2, 81) if frente else np.linspace(3 * np.pi / 2, np.pi / 2, 81)
        P, _ = M.anel(y, th_, folga)
        return np.interp(x, P[:, 0], P[:, 2])
    caminho = [(.072, 1.30, True), (.100, 1.390, True), (.130, 1.478, True), (.150, 1.552, None), (.130, 1.475, False), (.100, 1.370, False), (.075, 1.27, False)]
    larg = [.040, .052, .062, .064, .064, .058, .045]
    G = []
    for (x, y, f), w in zip(caminho, larg):
        linha = []
        for k in (-1, 0, 1):
            xx = x + k * w
            if f is None: linha.append([xx, min(y - .006 * abs(k) - .02 * max(k, 0), M.alto(xx) + .026), -.055])
            else:
                yy = min(y - (.03 if k > 0 and y > 1.4 else 0), M.alto(xx) + .020); linha.append([xx, yy, M.junto(min(xx, .17), yy, lado(y, f, min(xx, .17)) + (.006 if k == 0 else 0) * (1 if f else -1), f, .050)])
                t0 = lado(yy, f, min(xx, .17), .016); linha[-1][2] = max(linha[-1][2], t0) if f else min(linha[-1][2], t0)   # sempre por cima da túnica
        G.append(linha)
    V, T = grade(np.array(G), fecha=False)
    c = V[T].mean(1); T = virar(V, T, c - np.stack([0 * c[:, 0] + .06, 0 * c[:, 1] + 1.34, 0 * c[:, 2] - .03], 1))
    W = perto(V, M.BV, M.BW)   # acompanha a manga, para uma não furar a outra
    partes.append((V, T, cor(HIMATION, np.tile([-.6, .25, -.3], len(caminho)), .15), W))
    return partes

def cinto(M, K, solto=0.0):
    th = np.arange(K) * 2 * np.pi / K; aneis = []
    for dy, f in ((.020, .002), (.006, .010), (-.014, .003)):
        P, _ = M.anel(1.045 + dy, th, f + solto); aneis.append(P)
    V, T = grade(np.array(aneis)); T = virar(V, T, radial(V, T))
    return [(V, T, np.tile(C.rgb(COURO), (len(V), 1)), pesos_roupa(M, V))]

def vestir(BV, BW, longe=False):
    M = Medidas(BV, BW)
    if longe:
        return quiton(M, 12, (1.445, 1.25, 1.04, .74), 6) + [(v, t, c, w) for v, t, c, w in himation(M, 14, 5, 0)]
    return quiton(M, 32, (1.480, 1.445, 1.40, 1.32, 1.22, 1.12, 1.045, .96, .84, .70, .56), 12) + himation(M, 34, 10, 0) + cinto(M, 24)

def veu(M, cab, K=28):   # manto puxado sobre a cabeça: deixa o rosto e a raiz do cabelo à vista, cai solto pelos ombros e desce pelas costas
    alto = cab[:, 1].max(); h = cab[cab[:, 1] > 1.60]
    rx, z0, z1 = np.abs(h[:, 0]).max(), h[:, 2].min(), h[:, 2].max(); zc, rz = (z0 + z1) / 2, (z1 - z0) / 2
    aneis = [(alto + .012, .015, .020, zc - .014, .20), (alto - .006, rx * .72, rz * .70, zc - .018, .55), (alto - .045, rx + .006, rz * .95, zc - .016, .85),
             (alto - .10, rx + .016, rz + .010, zc - .012, 1.00), (1.60, rx + .024, rz + .018, zc - .014, 1.12), (1.535, .158, .150, -.058, 1.30),
             (1.485, .232, .155, -.058, 1.36), (1.40, .272, .165, -.060, 1.46), (1.24, .266, .178, -.060, 1.78), (1.02, .252, .190, -.058, 2.02), (.76, .262, .208, -.052, 2.12)]
    L, D = [], []
    for y, ax, az, z, g in aneis:
        th = np.linspace(g, 2 * np.pi - g, K); d = np.sin(9 * th + 5 * y) + .4 * np.sin(4 * th - 7 * y); f = .015 * C.suave(1.50, 1.20, y)
        borda = .010 * np.sin(5 * th) if y < .8 else 0 * th
        L.append(np.stack([np.sin(th) * (ax + f * d), np.full(K, y) + borda, z + np.cos(th) * (az + f * d)], -1)); D.append(d * C.suave(1.62, 1.20, y))
    V, T = grade(np.array(L), fecha=False); T = virar(V, T, radial(V, T))
    partes = [(V, T, cor(HIMATION, np.concatenate(D), .14), perto(V, M.TV, M.TW))]
    # a frente do manto: cobre o peito até o quadril, com a gola aberta em V
    th = np.linspace(-1.62, 1.62, 19); topo = 1.385 + .10 * C.suave(.05, .75, np.abs(np.sin(th))); L, D = [], []
    for t in np.linspace(0, 1, 9):
        y = topo + (.93 + .014 * np.sin(5 * th) - topo) * t
        P, _ = M.anel(y, th, .030); vinco = np.sin(22 * (y - .7 * P[:, 0])) * np.sin(np.pi * min(t * 1.4, 1))
        P[:, 2] += .008 * vinco; L.append(P); D.append(vinco)
    V, T = grade(np.array(L), fecha=False); T = virar(V, T, radial(V, T))
    partes.append((V, T, cor(HIMATION, np.concatenate(D), .13), pesos_roupa(M, V)))
    return partes

def exomis(M, K, barra=.66, nl=10):   # túnica curta de trabalho: presa no ombro esquerdo, o direito fica de fora
    th = np.arange(K) * 2 * np.pi / K
    topo = 1.265 + .205 * C.suave(-.85, .85, np.sin(th)) - .085 * C.suave(.80, 1, np.sin(th))   # desce embaixo do braço esquerdo
    fim = barra + .008 * np.sin(5 * th)
    linhas, dob = [], []
    for t in np.linspace(0, 1, nl):
        y = topo + (fim - topo) * t
        P, d = M.anel(y, th, .006); linhas.append(P); dob.append(d)
    V, T = grade(np.array(linhas)); T = virar(V, T, radial(V, T))
    partes = [(V, T, cor(QUITON, np.concatenate(dob), .17), pesos_roupa(M, V))]
    def z_de(y, frente, x):
        th_ = np.linspace(-np.pi / 2, np.pi / 2, 81) if frente else np.linspace(3 * np.pi / 2, np.pi / 2, 81)
        P, _ = M.anel(y, th_, .018)
        return np.interp(x, P[:, 0], P[:, 2])
    G = []   # a alça
    for x, y, f, w in ((.075, 1.36, True, .040), (.100, 1.43, True, .036), (.122, 1.50, True, .032), (.135, 1.555, None, .030), (.122, 1.50, False, .032), (.100, 1.43, False, .036), (.075, 1.36, False, .040)):
        G.append([[x + k * w, min(y, M.alto(x + k * w) + .014), -.045] if f is None else [x + k * w, min(y, M.alto(x + k * w) + .012), M.junto(x + k * w, y, z_de(y, f, min(x + k * w, .17)), f, .013)] for k in (-1, 0, 1)])
    V, T = grade(np.array(G), fecha=False)
    c = V[T].mean(1); T = virar(V, T, c - np.stack([0 * c[:, 0] + .06, 0 * c[:, 1] + 1.34, 0 * c[:, 2] - .03], 1))
    partes.append((V, T, cor(QUITON, np.tile([-.5, .25, -.5], 7), .17), perto(V, M.BV, M.BW)))
    return partes

def barra_cor(M, K, barra, acima=.84):   # faixa de outra cor por cima da barra da túnica curta (segue o mesmo pano)
    th = np.arange(K) * 2 * np.pi / K; fim = barra + .008 * np.sin(5 * th)
    A, B = M.anel(acima, th)[0], M.anel(fim, th)[0]; aneis = []
    for dy in (.045, .025, .001):
        t = (acima - (fim + dy)) / (acima - fim); P = A + (B - A) * t[:, None]
        r = P - np.stack([0 * th, P[:, 1], np.full(K, -.02)], 1); aneis.append(P + .006 * r / np.linalg.norm(r, axis=1, keepdims=True))
    V, T = grade(np.array(aneis)); T = virar(V, T, radial(V, T))
    return [(V, T, np.ones((len(V), 3)), pesos_roupa(M, V))]

def gorro(cab, K=16):   # pilos: gorro justo em forma de cone
    alto = cab[:, 1].max(); y0 = alto - .082
    f = cab[np.abs(cab[:, 1] - y0) < .02]; rx, z0, z1 = np.abs(f[:, 0]).max(), f[:, 2].min(), f[:, 2].max(); zc, rz = (z0 + z1) / 2, (z1 - z0) / 2
    th = np.arange(K) * 2 * np.pi / K
    L = [np.stack([np.sin(th) * (rx * e + .009), np.full(K, y), zc + np.cos(th) * (rz * e + .009)], -1) for y, e in ((alto + .072, 0.0), (alto + .030, .55), (alto - .025, .92), (y0, 1.0))]
    V, T = grade(np.array(L)); c = V[T].mean(1); T = virar(V, T, c - np.array([0, y0 - .02, zc]))
    W = np.zeros((len(V), len(C.NOMES))); W[:, C.IX['Head']] = 1
    return [(V, T, np.ones((len(V), 3)) * np.concatenate([np.full(3 * K, 1.0), np.full(K, .82)])[:, None], W)]

def clamide(M, K):   # capa curta: cruza o peito, prende no ombro direito e cai solta pelas costas
    partes = []; th = np.linspace(-1.25, 1.75, 17); L, D = [], []
    alto = 1.475 - .035 * np.maximum(np.cos(th), 0); fim = 1.40 - .13 * C.suave(-.9, .9, np.sin(th))
    for t in np.linspace(0, 1, 6):
        y = alto + (fim - alto) * t; P, _ = M.anel(y, th, .024); vinco = np.sin(75 * (y + .35 * P[:, 0]))
        P[:, 2] += .006 * vinco * np.sin(np.pi * t); L.append(P); D.append(vinco)
    V, T = grade(np.array(L), fecha=False); T = virar(V, T, radial(V, T)); partes.append((V, T, cor(HIMATION, np.concatenate(D), .15), perto(V, M.TV, M.TW)))
    aneis = [(1.515, .098, .070, -.050, 1.15), (1.480, .205, .125, -.055, 1.36), (1.40, .236, .150, -.058, 1.52), (1.24, .240, .168, -.060, 1.72), (1.05, .245, .186, -.060, 1.84), (.82, .262, .212, -.056, 1.90)]
    L, D = [], []
    for y, ax, az, z, g in aneis:
        th = np.linspace(g, 2 * np.pi - g, K); d = np.sin(9 * th + 5 * y) + .4 * np.sin(4 * th - 7 * y); f = .016 * C.suave(1.48, 1.15, y); b = .012 * np.sin(5 * th) if y < .9 else 0 * th
        L.append(np.stack([np.sin(th) * (ax + f * d), y + b, z + np.cos(th) * (az + f * d)], -1)); D.append(d * C.suave(1.52, 1.20, y))
    V, T = grade(np.array(L), fecha=False); T = virar(V, T, radial(V, T)); partes.append((V, T, cor(HIMATION, np.concatenate(D), .14), perto(V, M.TV, M.TW)))
    return partes

def fibula(M):   # o broche redondo no ombro direito
    P, _ = M.anel(1.455, np.array([-1.0]), .027); c = P[0]; n = np.array([-.55, .25, .80]); n /= np.linalg.norm(n); u = np.cross(n, [0, 1, 0]); u /= np.linalg.norm(u); v = np.cross(n, u)
    a = np.arange(10) * np.pi / 5; V = np.concatenate([c + .021 * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * v), [c + .012 * n]]); T = np.array([[i, (i + 1) % 10, 10] for i in range(10)]); T = virar(V, T, np.tile(n, (10, 1)))
    return [(V, T, np.tile(C.rgb(0xc79a3a), (11, 1)), perto(V, M.TV, M.TW))]

def petaso(cab, K=22):   # chapéu de viagem: copa baixa e aba larga, levemente caída
    alto = cab[:, 1].max(); y0 = alto - .058; f = cab[np.abs(cab[:, 1] - y0) < .02]; rx, z0, z1 = np.abs(f[:, 0]).max() + .014, f[:, 2].min() - .014, f[:, 2].max() + .014; zc, rz = (z0 + z1) / 2, (z1 - z0) / 2
    th = np.arange(K) * 2 * np.pi / K; sn, cs = np.sin(th), np.cos(th); L = []
    for y, e, aba in ((alto + .034, 0, 0), (alto + .030, .45, 0), (alto + .010, .84, 0), (y0 + .004, 1, 0), (y0, 1, .045), (y0 - .010, 1, .088), (y0 - .017, 1, .086), (y0 - .008, 1, .044), (y0 - .006, 1, .002)):
        L.append(np.stack([sn * (rx * e + aba), np.full(K, y) + (.010 * np.cos(2 * th) if aba > .08 else 0), zc + cs * (rz * e + aba)], -1))
    V, T = grade(np.array(L)); c = V[T].mean(1); T = virar(V, T, c - np.array([0, y0 - .02, zc]))
    W = np.zeros((len(V), len(C.NOMES))); W[:, C.IX['Head']] = 1
    return [(V, T, np.ones((len(V), 3)) * np.concatenate([np.full(3 * K, 1.0), np.full(K, .74), np.full(2 * K, .97), np.full(3 * K, .70)])[:, None], W)]
