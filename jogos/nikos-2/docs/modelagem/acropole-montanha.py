# Montanha da Acrópole (Níkos 2.0): rocha e muralha, modeladas no Blender 4.5 por este roteiro.
# Coordenadas do jogo: x leste, z sul, y altura. No Blender: X = x, Y = -z, Z = y (o exportador glTF desfaz a troca).
# A rocha é um relevo "de parede": posição = linha da muralha + normal * afastamento(u, y).
#   u = distância ao longo da muralha; y = altura. Volumes grandes -> fraturas -> detalhe, e só depois a redução de triângulos,
#   que deixa planos limpos e quinas vivas, em vez de ruído.
# O chão onde se pisa NÃO sai daqui: continua sendo Hg (planta.js). Aqui só se mexe na faixa em que Nikos não anda.
# A volta inteira sai de uma vez (sem emenda entre os lados) e é dividida em arquivos por lado: norte, leste e sul.
# Oeste: a mesma linha continua, com u < 0 no arrimo do pátio dos Propileus e u > CM na borda de fora da rampa, até o pé dela. Uso: definir RAIZ (pasta jogos/nikos-2) e executar.
import bpy, bmesh, math, json, os
import numpy as np

RAIZ = globals().get('RAIZ', 'C:/Users/guilh/Documents/GitHub/wt-nikos-acropole/jogos/nikos-2')
CX, CZ, RX, RZ, TOPO = 65., 83., 61., 36., 24.
K_MURO = .835            # face externa da muralha (o colisor do jogo fica em .81)
PASSO = .22              # malha de trabalho, antes da redução
ALVO_TRI = 37000
COMP_N = 107.7          # fim do lado norte, medido ao longo da muralha (trecho aprovado em 13/12/2026)
REL = json.load(open(RAIZ + '/docs/modelagem/relevo-acropole.json'))
RAMPA = json.load(open(RAIZ + '/data/planta-c-v1.6.json', encoding='utf-8'))['acropolis_access']['western_ramp_control_points']
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

# ---------- linha da muralha ----------
def curva(k, n=6000):
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); c, s = np.cos(a), np.sin(a)
    f = k / (np.abs(c) ** 3 + np.abs(s) ** 3) ** (1 / 3); return np.stack([CX + RX * c * f, CZ + RZ * s * f], 1)
def tval(x, z): return (np.abs((x - CX) / RX) ** 3 + np.abs((z - CZ) / RZ) ** 3) ** (1 / 3)
def trecho():
    # da margem norte da rampa, pelo norte, leste e sul, até o bastião de Nice
    P = curva(K_MURO); P = P[np.argsort(np.arctan2(P[:, 1] - CZ, P[:, 0] - CX))]
    R = np.array([[r[0], r[1]] for r in RAMPA]); d = np.min(np.hypot(P[:, None, 0] - R[:, 0], P[:, None, 1] - R[:, 1]), 1)
    ok = np.where((d > 12.5) & ((P[:, 1] < 70) | (P[:, 0] > 30) | (P[:, 1] > 97.4)))[0]; P = P[ok[0]:ok[-1] + 1]
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; return P, s
ANDA = np.array(list(REL['andavel'])).reshape(REL['nz'], REL['nx']) == '1'; ALT_ = np.array(REL['altura'], float).reshape(REL['nz'], REL['nx'])
def chao(x, z):                                              # Hg do jogo, interpolado
    a = np.clip(np.asarray(x, float) - REL['x0'], 0, REL['nx'] - 1.001); b = np.clip(np.asarray(z, float) - REL['z0'], 0, REL['nz'] - 1.001); i, j = a.astype(int), b.astype(int); f, g = a - i, b - j
    return (ALT_[j, i] * (1 - f) + ALT_[j, i + 1] * f) * (1 - g) + (ALT_[j + 1, i] * (1 - f) + ALT_[j + 1, i + 1] * f) * g
def anda(x, z): return ANDA[np.clip(np.round(np.asarray(z) - REL['z0']).astype(int), 0, REL['nz'] - 1), np.clip(np.round(np.asarray(x) - REL['x0']).astype(int), 0, REL['nx'] - 1)]
def reamostra(P, passo=.04, n=0):
    P = np.array(P, float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; g = np.arange(0, d[-1], passo); Q = np.stack([np.interp(g, d, P[:, 0]), np.interp(g, d, P[:, 1])], 1)
    if n: k = np.hanning(2 * n + 3)[1:-1]; k /= k.sum(); E0 = 2 * Q[0] - Q[n:0:-1]; E1 = 2 * Q[-1] - Q[-2:-n - 2:-1]; W = np.vstack([E0, Q, E1]); Q = np.stack([np.convolve(W[:, c], k, 'valid') for c in (0, 1)], 1)
    return Q
RC = reamostra([r[:2] for r in RAMPA], .25, 8)
def linhas_oeste(P):
    # arrimo do pátio dos Propileus: borda do chão alto, do encontro com a rampa até o começo do muro norte
    A = []
    for z in np.arange(80., 70.5, -1.):
        x = next(q for q in np.arange(14., 20, .1) if anda(q, z))
        while anda(x, z) and x > 11.5: x -= .1
        A.append([x - .25, z])
    A = reamostra(A + [list(P[0])], n=60)
    # borda de fora da rampa, de cima (bastião de Nice) para baixo
    T = np.gradient(RC, axis=0); T /= np.hypot(T[:, 0], T[:, 1])[:, None]; L = []
    for c, t in zip(RC, T):
        if c[1] < 62.5 or c[0] > 12.5: continue
        n = np.array([t[1], -t[0]]); n = -n if np.dot(n, c - np.array([14., 70.])) < 0 else n; d = 3.
        while anda(*(c + n * d)) and d < 7.6: d += .1
        L.append(c + n * (d + .3))
    B = reamostra([list(P[-1]), [15.6, 95.2], [14.6, 93.4]] + [list(q) for q in L[::-1]], n=95)
    return A, B
def livrar(L, fora, folga=.72):                              # a mureta fica toda fora do chão em que Nikos anda
    for _ in range(6):
        T = np.gradient(L, axis=0); T /= np.hypot(T[:, 0], T[:, 1])[:, None]; N_ = np.stack([T[:, 1], -T[:, 0]], 1) * fora; e = np.zeros(len(L))
        for q in np.arange(-folga, .4, .06):
            for t in (-.3, 0, .3): X = L + N_ * q + T * t; e = np.where(anda(X[:, 0], X[:, 1]), np.maximum(e, q + folga), e)
        if e.max() < .04: break
        n = 60; e = np.max([np.roll(np.pad(e, n, 'edge'), k)[n:-n] for k in range(-n, n + 1, 4)], 0); k = np.hanning(2 * n + 3)[1:-1]; k /= k.sum(); e = np.convolve(np.pad(e, n, 'edge'), k, 'valid'); L = L + N_ * e[:, None]
    return L
Pm, Sm = trecho(); CM = Sm[-1]; LA, LB_ = linhas_oeste(Pm); LA = livrar(LA, 1); LB_ = livrar(LB_, 1); LA = reamostra(np.vstack([LA[:-25], Pm[:1]]), n=40); LB_ = reamostra(np.vstack([Pm[-1:], LB_[25:]]), n=40)
P0 = np.vstack([LA[:-25], Pm, LB_[12:]]); S0 = np.r_[0, np.cumsum(np.hypot(*np.diff(P0, axis=0).T))]; S0 = S0 - S0[len(LA) - 25]; UMIN, COMP = S0[0], S0[-1]
oeste = lambda u: np.maximum(1 - ss(-2.5, 0, u), ss(CM, CM + 2.5, u))     # 1 na rampa e no pátio, 0 na volta já aprovada
def linha(u):
    x = np.interp(u, S0, P0[:, 0]); z = np.interp(u, S0, P0[:, 1]); e = .4
    tx = np.interp(u + e, S0, P0[:, 0]) - np.interp(u - e, S0, P0[:, 0]); tz = np.interp(u + e, S0, P0[:, 1]) - np.interp(u - e, S0, P0[:, 1])
    l = np.hypot(tx, tz); return x, z, tz / l, -tx / l       # normal para fora (norte)
def largura(u):                                              # da muralha até o pé (t = .995), pela normal, sem entrar no chão em que Nikos anda
    x, z, nx, nz = linha(u); w = np.zeros_like(x)
    for q in np.arange(0, 16, .05): w = np.where((tval(x + nx * q, z + nz * q) < .995) | (oeste(u) > .5), q, w)
    for q in np.arange(15.9, 1.5, -.1):
        X, Z = x + nx * q, z + nz * q; perto = np.zeros(len(x), bool)
        for ox in (-.35, .35):
            for oz in (-.35, .35): perto |= ANDA[np.clip((Z + oz - REL['z0']).round().astype(int), 0, REL['nz'] - 1), np.clip((X + ox - REL['x0']).round().astype(int), 0, REL['nx'] - 1)]
        w = np.where(perto, np.minimum(w, q - .1), w)
    w = np.where(oeste(u) > .5, np.clip(w, .3, 11), w)
    if len(w) > 20: n = 8; w = np.min([np.roll(np.pad(w, n, 'edge'), k)[n:-n] for k in range(-n, n + 1)], 0); w = np.convolve(np.pad(w, n, 'edge'), np.ones(2 * n + 1) / (2 * n + 1), 'valid')
    return w

# ---------- ruído ----------
def h2(i, j, k): v = np.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - np.floor(v)
def suave(x, y, k):
    i, j = np.floor(x), np.floor(y); fx, fy = x - i, y - j; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy)
    return (h2(i, j, k) * (1 - fx) + h2(i + 1, j, k) * fx) * (1 - fy) + (h2(i, j + 1, k) * (1 - fx) + h2(i + 1, j + 1, k) * fx) * fy
def blocos(u, y, lu, ly, amp, incl, k):
    """Planos quebrados: cada célula é um plano inclinado próprio. Devolve o afastamento e a distância à fenda."""
    a, b = u / lu, y / ly; i0, j0 = np.floor(a), np.floor(b); d1 = np.full(a.shape, 9.); d2 = d1.copy(); val = np.zeros(a.shape)
    for di in (-1, 0, 1):
        for dj in (-1, 0, 1):
            i, j = i0 + di, j0 + dj; px, py = i + .15 + .7 * h2(i, j, k), j + .15 + .7 * h2(i, j, k + 1)
            d = np.hypot(a - px, b - py); v = (h2(i, j, k + 2) - .5) * 2 * amp + (h2(i, j, k + 3) - .5) * 2 * incl * (a - px) * lu + (h2(i, j, k + 4) - .35) * 2 * incl * -(b - py) * ly
            m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); val = np.where(m, v, val); d1 = np.where(m, d, d1)
    return val, d2 - d1

# ---------- lados ----------
def u_de(x, z): return float(S0[np.argmin(np.hypot(P0[:, 0] - x, P0[:, 1] - z))])
U_L0, U_L1 = u_de(113.5, 66), u_de(113.5, 100)            # lado leste
U_S0, U_S1 = u_de(106, 108), CM                        # lado sul
leste = lambda u: ss(U_L0 - 9, U_L0 + 6, u) * (1 - ss(U_L1 - 4, U_L1 + 8, u))
sul = lambda u: ss(U_S0 - 8, U_S0 + 8, u)
TEATRO = (85., 124.5, 10.3)                               # centro da orquestra e raio da arquibancada (teatro.js): a rocha para atrás dela
def largura_teatro(u):
    x, z, nx, nz = linha(u); w = np.full(x.shape, 99.)
    for q in np.arange(12, 0, -.05): w = np.where(np.hypot(x + nx * q - TEATRO[0], z + nz * q - TEATRO[1]) < TEATRO[2] + .35, q, w)
    return w

_g = np.arange(UMIN, COMP + .2, .2); _x, _z, _nx, _nz = linha(_g); _w = largura(_g)
_suav = lambda a, n=7: np.convolve(np.pad(a, n, 'edge'), np.ones(2 * n + 1) / (2 * n + 1), 'valid')
_tb = np.where(oeste(_g) > 0, chao(_x - _nx * .4, _z - _nz * .4), TOPO); _tb = _suav(np.where(_g < -11, np.minimum(_tb, 24), _tb), 3)
_pe = _suav(np.where(oeste(_g) > 0, chao(_x + _nx * (_w + .2), _z + _nz * (_w + .2)), 0.)); _pe = np.where(oeste(_g) > 0, np.minimum(_pe, _tb - .3), 0)
_pb = np.where(oeste(_g) > 0, np.min([np.roll(np.pad(_pe, 18, 'edge'), k)[18:-18] for k in range(-18, 19)], 0), _pe)
borda = lambda u: np.interp(u, _g, _tb)                     # altura do chão na borda (24 na volta)
sope = lambda u: np.interp(u, _g, _pe)                      # altura do chão ao pé da rocha (0 na volta)

# ---------- muralha: topo e pé ----------
# (começo do lance, altura acima do topo), na grade de fiadas de 0,86. O sul (muro de Cimão) é mais alto embaixo e mais regular em cima.
TRECHOS = [(f * COMP_N, h) for f, h in ((0, 1.26), (.09, 2.12), (.2, 1.26), (.33, 2.98), (.42, 2.12), (.58, 2.98), (.7, 1.26), (.82, 2.12), (.93, 1.26))]
TRECHOS += [(U_L0 + 9, 2.12), (U_L0 + 24, 2.98), (U_L1 + 2, 2.12), (U_S0 + 14, 1.26), (U_S0 + 62, 2.12), (CM - 14, 1.26)]
TRECHOS = [(u, TOPO + h, 1.75) for u, h in TRECHOS]         # (começo, topo, espessura)
def degraus(a, b, passo):                                    # mureta baixa que acompanha a subida em degraus de uma fiada
    n = max(1, round((b - a) / passo)); g = np.linspace(a, b, n + 1); return [(g[i], math.ceil((float(borda(np.linspace(g[i], g[i + 1], 9)).max()) + .25) / .86) * .86, .62) for i in range(n)]
TRECHOS = degraus(UMIN, 0, 2.4) + TRECHOS + degraus(CM, COMP, 2.0)
def topo_muro(u):
    r = np.zeros_like(u) + TRECHOS[0][1]
    for f, h, _ in TRECHOS: r = np.where(u >= f, h, r)
    return r
def pe_volta(u):                                             # no leste a rocha sobe e desce em corcovas; no sul o muro desce mais
    return -3.1 * sul(u) + leste(u) * 2.2 * np.sin((u - U_L0) / 5.6) + 19.3 + 2.9 * (suave(u / 15, u * 0, 5) - .5) * 2 + 1.1 * (suave(u / 4.5, u * 0, 6) - .5) * 2

def pe_muro(u):                                             # no oeste, o arrimo de blocos ocupa a parte de cima do barranco e a rocha, a de baixo
    o = oeste(u); d = borda(u) - sope(u); a = borda(u) - np.clip(.42 * d, .5, 5.2) * (.72 + .56 * suave(u / 5.5, u * 0, 7)); return pe_volta(u) * (1 - o) + a * o - 4.2 * np.exp(-((u - CM - 1.5) / 4.2) ** 2)

GRUTAS = [(21.5, 6.6, 3.1, 2.9), (31.5, 8.6, .8, 4.2), (76., 7.6, 1.5, 3.4), (U_L0 + 13, 5.6, 4.6, 4.4), (U_S0 + 70, 7.4, 1.6, 2.2)]   # (u, y da base, meia largura, altura): encosta noroeste (Pã, Apolo), nordeste, a grande gruta de Aglauro a leste e uma fenda a sudoeste

def relevo(u, y):
    W = largura(u[0]); W = np.broadcast_to(W, u.shape); yt = pe_muro(u) + .9
    # 1) volumes grandes: esporões e recuos do paredão, encosta de terra embaixo
    g = suave(u / 17, u * 0, 11); g2 = suave(u / 7.5, u * 0 + y / 30, 12)
    LE, SU = leste(u), sul(u)
    Oc = .5 + 2.5 * g ** 1.3 + 1.1 * (g2 - .4) + LE * (1.8 + 1.6 * np.sin((u - U_L0) / 5.6 + .6)) + SU * .5
    Th = 4.4 + 4.2 * suave(u / 13 + 3, u * 0, 13) + 1.6 * (suave(u / 5, u * 0, 14) - .5) - 1.6 * LE + 1.2 * SU
    OE, SP = oeste(u), sope(u); Th = Th * (1 - OE) + (SP + np.minimum(Th * .55, .42 * (yt - SP))) * OE; Oc = Oc * (1 - .35 * OE)
    uw = u + 1.3 * (suave(u / 4, y / 4, 15) - .5) + .18 * y; yw = y + 1.2 * (suave(u / 5, y / 4, 16) - .5)
    pare = Oc + .10 * (yt - y)
    # 2) fraturas
    a1, f1 = blocos(uw, yw, 7.4, 11.5, 1.25, .17, 20); a2, f2 = blocos(uw * .98, yw + .12 * u, 3.1, 5.4, .48, .24, 30); a3, f3 = blocos(uw, yw, 1.15, 1.5, .17, .3, 40)
    fenda = .75 * np.exp(-(f1 / .07) ** 2) + .2 * np.exp(-(f2 / .07) ** 2)
    estr = .34 * np.abs(((y + .16 * u + .8 * suave(u / 6, y / 6, 17)) / 3.1) % 1 - .5)        # camadas do calcário, pouco inclinadas
    roc = a1 + a2 + a3 + estr - fenda
    pare = pare + roc
    d_ = np.maximum(yt - y, 0)
    pare = np.minimum(pare, .12 + 1.9 * d_ + .35 * g + np.maximum(roc, -.3) * ss(.1, 1.4, d_))   # ombro: a rocha recua até o pé da muralha
    # 3) encosta de terra e pedras
    q = np.clip((Th - y) / (Th - SP + .6), 0, 1); base = Oc + .10 * (yt - Th)
    tal = base + (W - base) * (q ** .92) + .55 * (suave(u / 3.2, y / 2.2, 18) - .5)
    pb, fb = blocos(u, y * 1.2, 1.9, 1.5, .55, .2, 50); ped = np.maximum(pb, 0) * ss(.05, .3, fb) * 1.3
    afl = ss(.52, .68, suave(u / 6, y / 3.5, 19))                                             # afloramentos no meio da encosta
    tal = tal + ped * .5 + afl * (.9 + .6 * a2 + a3)
    m = ss(Th - .9, Th + .7, y + .8 * (suave(u / 2.2, y / 2.2, 21) - .5)); off = tal * (1 - m) + pare * m
    gr = np.zeros_like(u)
    for gu, gy, gl, gh in GRUTAS:
        r = np.hypot((u - gu + .9 * (suave(u / 1.6, y / 1.3, 80) - .5) + .25 * (y - gy)) / gl, np.where(y > gy, (y - gy + .8 * (suave(u / 1.2, y / 2, 81) - .5)) / gh, (y - gy) / .35)); lab = np.exp(-((r - 1.35) / .3) ** 2); gr = np.maximum(gr, 1 - ss(.62, 1.02, r)); off = off + .1 * lab
    off = off * (1 - gr) + np.minimum(off, .15) * gr
    # limites: nunca além do pé da colina (onde Nikos anda) nem para dentro da muralha
    wt = np.broadcast_to(largura_teatro(u[0]), u.shape); folga = wt + 1.3 * ss(3.4, 5.5, y)      # atrás do teatro a rocha é quase um corte a prumo
    W2 = np.minimum(W + 90 * (wt < 90) * ss(3.4, 4.2, y), folga); W = np.where(wt < 90, W2, W)
    ap = np.clip(W / 4.6, .12, 1); off = np.where((u > COMP_N) | (u < 2), off * ap, off)
    lim = W - .02 * (y - SP) - OE * np.clip(.45 - .8 * (a2 + a3), 0, 1.3) * np.clip(W / 4, .2, 1); off = np.clip(np.minimum(off, lim), .05, None)
    # 4) emenda com a encosta antiga nas duas pontas, onde o barranco da rampa acaba
    mist = np.minimum(ss(0, 2, u - UMIN), ss(0, 6, COMP - u))
    alvo = np.minimum(afast_antigo(u, y), lim); off = np.where(mist < 1, np.maximum(alvo + .28 - .9 * (1 - ss(0, .12, mist)), 0) * (1 - mist) + off * mist, off)
    terra = (1 - m) * (1 - afl) * (1 - np.clip(ped * 2, 0, 1)); return off, dict(m=m, terra=terra, fenda=np.clip(fenda, 0, 1), gruta=gr, a=a1 + a2, y=y, yt=yt, Th=Th)

def afast_antigo(u, y):                                      # afastamento da encosta antiga (Hg do jogo) na mesma altura
    x, z, nx, nz = linha(u[0]); H = np.array(REL['altura']).reshape(REL['nz'], REL['nx']); qs = np.arange(0, 14, .1)
    X = x[:, None] + nx[:, None] * qs - REL['x0']; Z = z[:, None] + nz[:, None] * qs - REL['z0']
    i = np.clip(X.astype(int), 0, REL['nx'] - 2); j = np.clip(Z.astype(int), 0, REL['nz'] - 2); fx, fz = X - i, Z - j
    h = (H[j, i] * (1 - fx) + H[j, i + 1] * fx) * (1 - fz) + (H[j + 1, i] * (1 - fx) + H[j + 1, i + 1] * fx) * fz
    h = np.minimum.accumulate(h, 1); r = np.zeros(u.shape)
    for c in range(u.shape[1]): r[:, c] = np.interp(-y[:, c], -h[c] + np.arange(len(qs)) * 1e-6, qs)
    return r

def alisar(a):                                               # tira o serrilhado das fendas diagonais sem arredondar a pedra
    b = np.pad(a, 1, 'edge'); b = (b[:-2] + 2 * b[1:-1] + b[2:]) / 4; return (b[:, :-2] + 2 * b[:, 1:-1] + b[:, 2:]) / 4
def borrao(a, n):
    for _ in range(2):
        for ax in (0, 1):
            p = np.pad(a, [(n, n) if k == ax else (0, 0) for k in (0, 1)], 'edge'); c = np.cumsum(p, ax); c = np.insert(c, 0, 0, ax)
            a = (np.take(c, range(2 * n + 1, c.shape[ax]), ax) - np.take(c, range(0, c.shape[ax] - 2 * n - 1), ax)) / (2 * n + 1)
    return a

SOL = np.array([-.843, .537])                                # direção do sol do jogo no plano (cena.js: -220, 320, 140)
def luz(u):
    """Claridade pintada: só o sul e o oeste recebem o sol do jogo. Nos outros lados, sem isto a rocha perde o volume."""
    x, z, nx, nz = linha(u); L = np.stack([-nz * .5 + nx * .64, np.full(len(u), .58), nx * .5 + nz * .64], 1)
    return L / np.linalg.norm(L, axis=1)[:, None], np.clip(nx * SOL[0] + nz * SOL[1], 0, 1)[:, None]
def pintar(u, y, n, M, oc):
    """Cor por face: calcário cinza, ocre nas manchas, escuro nas fendas, terra e capim seco na encosta."""
    c = lambda *v: np.array(v)[None, :]
    claro, medio, ocre, escuro, terra, capim = c(.97, .94, .86), c(.84, .80, .72), c(.90, .74, .52), c(.42, .37, .32), c(.88, .75, .53), c(.70, .70, .44)
    a = suave(u / 2.3, y / 3.5, 60)[:, None]; b = ss(.55, .8, suave(u / 4.5 + 7, y / 7, 61) * .8 + .2 * suave(u / .8, y / 3, 62))[:, None]
    r = medio + (claro - medio) * a; r = r + (ocre - r) * b * .75
    esc = ss(.62, .85, suave(u / .9, y / 9, 63))[:, None]; r = r * (1 - .22 * esc)            # escorridos de água
    t = terra + (capim - terra) * (.75 * ss(.3, .8, .7 * suave(u / 4.2, y / 2.6, 64) + .3 * suave(u / .7, y / .7, 65)))[:, None]
    plano = ss(.62, .85, n[:, 1])[:, None]; mt = np.clip(M['terra'][:, None] * 1.1 + plano * .55 * (1 - M['terra'][:, None]), 0, 1); r = r + (t - r) * mt
    L, sol = luz(u); d = np.clip((n * L).sum(1), -.4, 1)[:, None]; r = r * (.80 - .10 * sol + (.40 - .22 * sol) * d) * np.clip(1 + .50 * oc[:, None], .50, 1.14)
    r = r + (escuro * .55 - r) * np.clip(M['fenda'][:, None] * .45, 0, 1); r = r + (c(.13, .11, .11) - r) * ss(.35, .9, M['gruta'])[:, None] * .93
    return np.clip(r, 0.04, 1)

def unir_planos(fv, N, C, nv, lim=.90):
    viz = [[] for _ in range(nv)]
    for f, t in enumerate(fv):
        for v in t: viz[v].append(f)
    CC = np.empty((len(fv), 3, 3)); NN = CC.copy()
    for f, t in enumerate(fv):
        for k, v in enumerate(t):
            g = np.array(viz[v]); g = g[N[g] @ N[f] > lim]; CC[f, k] = C[g].mean(0); n = N[g].sum(0); NN[f, k] = n / np.linalg.norm(n)
    return CC.reshape(-1, 3), NN.reshape(-1, 3)

def malha(nome, V, F, C, cantos=None, normais=None):
    me = bpy.data.meshes.new(nome); me.from_pydata(V, [], F); me.update()
    at = me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER'); n = len(me.loops); q = np.ones((n, 4), np.float32)
    fi = np.repeat(np.arange(len(me.polygons)), [p.loop_total for p in me.polygons]); q[:, :3] = C[fi] if cantos is None else cantos; at.data.foreach_set('color', q.ravel()); me.color_attributes.active_color = at
    if normais is not None: me.normals_split_custom_set(normais.tolist())
    ob = bpy.data.objects.new(nome, me); COL.objects.link(ob); me.materials.append(MAT); return ob

def rocha():
    us = np.arange(UMIN, COMP, PASSO); ys = np.arange(-.6, 25.4, PASSO); nu, nv = len(us), len(ys)
    s = np.linspace(0, 1, nv); U = np.tile(us, (nv, 1)); YT = pe_muro(U) + .9; YB = np.interp(U, _g, _pb) - .6; Y = YB + (YT - YB) * s[:, None]
    off, M = relevo(U, Y); off = alisar(off); x, z, nx, nz = linha(us); X = x + nx * off; Z = z + nz * off
    oc = np.clip((off - borrao(off, 4)) * .9, -1, .5) + np.clip((off - borrao(off, 11)) * .45, -.8, .4)
    V = np.stack([X, -Z, Y], -1).reshape(-1, 3)
    i = np.arange(nv - 1)[:, None] * nu + np.arange(nu - 1); a, b, c, d = i, i + 1, i + nu + 1, i + nu
    F = np.stack([a, d, c, b], -1).reshape(-1, 4)            # frente para fora
    me = bpy.data.meshes.new('tmp'); me.from_pydata(V.tolist(), [], F.tolist()); uv = me.uv_layers.new(name='UY'); li = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', li)
    uv.data.foreach_set('uv', np.stack([U.ravel()[li], Y.ravel()[li]], -1).ravel()); ob = bpy.data.objects.new('tmp', me); COL.objects.link(ob)
    md = ob.modifiers.new('reduz', 'DECIMATE'); md.ratio = ALVO_TRI / (len(F) * 2); md.use_collapse_triangulate = True
    dg = bpy.context.evaluated_depsgraph_get(); m2 = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); nf = len(m2.polygons)
    co = np.empty(len(m2.vertices) * 3); m2.vertices.foreach_get('co', co); co = co.reshape(-1, 3); fv = np.empty(nf * 3, int); m2.loops.foreach_get('vertex_index', fv); fv = fv.reshape(-1, 3)
    no = np.empty(nf * 3); m2.polygons.foreach_get('normal', no); no = no.reshape(-1, 3); N = np.stack([no[:, 0], no[:, 2], -no[:, 1]], 1)
    q = np.empty(nf * 6); m2.uv_layers['UY'].data.foreach_get('uv', q); cu = q.reshape(nf, 3, 2).mean(1); bpy.data.objects.remove(ob); bpy.data.meshes.remove(m2)
    iu = np.clip(((cu[:, 0] - UMIN) / PASSO).round().astype(int), 0, nu - 1); jv = np.clip(((cu[:, 1] - YB[0, iu]) / (YT[0, iu] - YB[0, iu]) * (nv - 1)).round().astype(int), 0, nv - 1)
    Mf = {k: v[jv, iu] for k, v in M.items()}; C = pintar(cu[:, 0], cu[:, 1], N, Mf, oc[jv, iu])
    cc, nn = unir_planos(fv, N, C, len(co)); nn = np.stack([nn[:, 0], -nn[:, 2], nn[:, 1]], 1)
    semear(us, Y, off, M)
    return dividir('Rocha', co, fv.tolist(), cu[:, 0], C, cc.reshape(-1, 3, 3), nn.reshape(-1, 3, 3))

LADOS = (('norte', 0, COMP_N), ('leste', COMP_N, U_S0 - 2), ('sul', U_S0 - 2, CM), ('oeste', None, None))
def dividir(nome, V, F, uf, C, cc=None, nn=None):
    r = []
    for lado, a, b in LADOS:
        k = [i for i in range(len(F)) if (a <= uf[i] < b if a is not None else not 0 <= uf[i] < CM)]; novo = {}; FF = []
        for i in k: FF.append([novo.setdefault(v, len(novo)) for v in F[i]])
        VV = [tuple(V[v]) for v in novo]
        o = malha(nome + '_' + lado, VV, FF, np.array(C)[k], None if cc is None else cc[k].reshape(-1, 3), None if nn is None else nn[k].reshape(-1, 3)); r.append(o)
    return r

def semear(us, Y, off, M):
    """Mato nas fendas e na encosta: só posições; o jogo usa as plantas que já tem (modelos/0ad)."""
    rng = np.random.default_rng(11); L = []; nv = Y.shape[0]; LG = largura(us); SP = sope(us)
    for passo_ in range(60000):
        so_arvore = passo_ < 30000
        i = rng.integers(40, len(us) - 40); j = rng.integers(3, nv - 4); y = Y[j, i]; t = M['terra'][j, i]; W = LG[i]
        plano = off[j - 2, i] - off[j + 2, i]                                   # quanto a pedra avança embaixo: degrau onde cabe planta
        encosta = t > .6 and 1.0 < y - SP[i] < 8; fresta = y - SP[i] > (7 if 0 < us[i] < CM else 3) and plano > .75 and M['gruta'][j, i] < .05
        if not (encosta or fresta) or off[j, i] > W - .7: continue
        x, z, nx, nz = [float(q[0]) for q in linha(us[i:i + 1])]; o = float(off[j, i]); p = (x + nx * (o - .12), z + nz * (o - .12))
        if so_arvore and (not encosta or fresta or y - SP[i] > 6 or off[j, i] > W - 1 or sum(q[5] != 'arbusto' for q in L) >= 66 or any(abs(us[i] - g_[0]) < g_[2] + 1.2 for g_ in GRUTAS)): continue
        tipo = ('oliveira' if rng.random() < .62 else 'cipreste') if so_arvore else 'arbusto'
        dist = {'arbusto': 2.6, 'oliveira': 3.9, 'cipreste': 4.2}[tipo]
        if any(math.hypot(p[0] - q[0], p[1] - q[2], y - q[1]) < max(dist, 2.4 if q[5] == 'arbusto' else 2.6 if not so_arvore else 3.9) for q in L): continue
        L.append([round(p[0], 2), round(y - .15, 2), round(p[1], 2), round(float(rng.uniform(.55, .95) if fresta else rng.uniform(1.15, 1.75) if so_arvore else rng.uniform(.85, 1.4)), 2), round(float(rng.uniform(0, 6.28)), 2), tipo])
        if len(L) >= 200: break
    os.makedirs(RAIZ + '/modelos/acropole', exist_ok=True); json.dump(L, open(RAIZ + '/modelos/acropole/mato.json', 'w')); print('plantas', len(L), [sum(q[5] == k for q in L) for k in ('arbusto', 'oliveira', 'cipreste')])

# ---------- muralha de blocos ----------
def bloco(V, F, C, u0, u1, y0, y1, o, cor, chanfro=.06, dentro=False):
    """Frente de um bloco, com quina chanfrada, afastado o da linha da muralha (face para fora)."""
    b = len(V); um = np.array([u0, u1]); x, z, nx, nz = linha(um); q = chanfro; x2, z2, n2, m2 = linha(np.array([u0 + q, u1 - q]))
    P = lambda X, Z, NX, NZ, k, y, oo: V.append((X[k] + NX[k] * oo, -(Z[k] + NZ[k] * oo), y))
    for (k, y) in ((0, y0), (1, y0), (1, y1), (0, y1)): P(x, z, nx, nz, k, y, o + q if dentro else o - q)
    for (k, y) in ((0, y0 + q), (1, y0 + q), (1, y1 - q), (0, y1 - q)): P(x2, z2, n2, m2, k, y, o)
    F += [(b + 7, b + 6, b + 5, b + 4)]; C += [cor]
    for k, f in enumerate((.70, .88, 1.10, .88)): l = (k + 1) % 4; F.append((b + k, b + 4 + k, b + 4 + l, b + l)); C.append(np.clip(cor * f, 0, 1))
    if dentro: F[-5:] = [f[::-1] for f in F[-5:]]

DOR = (64., 88.)   # x do trecho com os tambores (junto do Erecteion); a oeste, x 36 a 52, o entablamento
def muralha():
    V, F, C = [], [], []; rng = np.random.default_rng(7); E = 1.75; ALT = .86
    pedra = np.array([1.0, .88, .66]); cinza = np.array([.94, .89, .78]); esc = [t[0] for t in TRECHOS] + [COMP]
    ua = np.linspace(0, COMP_N, 800); xa = linha(ua)[0]; x2u = lambda x: float(np.interp(x, xa, ua)); ud0, ud1 = x2u(DOR[0]), x2u(DOR[1]); ue0, ue1 = x2u(36), x2u(54)
    yd0, yd1 = 22.68, 24.40; ye0, ye1 = 21.82, 24.40           # tambores: duas fiadas; entablamento: três (D-113)
    for li, (f, top, E) in enumerate(TRECHOS):
        a, bb = esc[li], esc[li + 1]; O_ = a < -.01 or a >= CM - .01; lv = li - sum(t[0] < -.01 for t in TRECHOS); recuo = [0, .05][li % 2] if O_ else [0, .16, .04, .22, .08, .18, .0, .2, .06][lv % 9]; LB = 1.2 if O_ else 1.35 if a < COMP_N else 1.9
        chao_min = float(borda(np.linspace(a, bb, 5)).min()) if O_ else TOPO; n = int(math.ceil((top - float(pe_muro(np.linspace(a, bb, 9)).min()) + 1.4) / ALT)); fi = 0
        for c in range(0 if O_ else n):
            y1 = top - c * ALT; y0 = y1 - ALT; u = a - (rng.random() * .9 if c % 2 else 0); fi += 1
            while u < bb:
                L = rng.uniform(LB, LB + 1.15); v = u + L; v = bb if bb - v < .8 else v; u0, u1 = max(u, a), min(v, bb); u = v
                if u1 - u0 < .1: continue
                um = (u0 + u1) / 2
                if y1 < float(pe_muro(np.array([um]))[0]) - 1.2: continue
                nicho = next(((p, q) for p, q in ((ud0, ud1), (ue0, ue1)) if u1 > p and u0 < q), None)
                if nicho and yd0 - .01 < y0 < yd1 - .01:                                  # o memorial ocupa estas duas fiadas
                    if u0 < nicho[0] - .15: u1 = nicho[0]
                    elif u1 > nicho[1] + .15: u0 = nicho[1]
                    else: continue
                oo = -recuo + rng.uniform(-.04, .04)
                t = rng.random(); cor = (pedra * (1 - t) + cinza * t) * rng.uniform(.84, 1.06); alt = (y0 - 17) / 9 if not O_ else .7; cor = cor * (.86 + .16 * np.clip(alt, 0, 1))
                man = float(suave(np.array([um / 3.]), np.array([y0 / 2.2]), 70)[0]); cor = cor * (.84 + .24 * man) * (1 - .20 * float(luz(np.array([um]))[1][0, 0]))
                if ye0 - .01 < y0 < yd0 - .01 and u1 > ue0 and u0 < ue1:                      # fiada de baixo do entablamento (cortada aqui para não mudar o sorteio dos outros blocos)
                    if u0 < ue0 - .15: u1 = ue0
                    elif u1 > ue1 + .15: u0 = ue1
                    else: continue
                bloco(V, F, C, u0, u1, y0, y1, oo, cor, .07)
        # topo e face de dentro do lance (Nikos vê do alto)
        k = max(1, int((bb - a) / 2.2)); g = np.linspace(a, bb, k + 1); x, z, nx, nz = linha(g); t2 = top - .02
        for i in range(k):
            b = len(V)
            for j in (i, i + 1):
                for (o, y) in ((-recuo, t2), (-E, t2), (-E, chao_min - .6)): V.append((x[j] + nx[j] * o, -(z[j] + nz[j] * o), y))
            m = rng.uniform(.94, 1.04); F += [(b, b + 1, b + 4, b + 3), (b + 1, b + 2, b + 5, b + 4)]; C += [np.array([.83, .76, .62]) * m, np.array([.76, .68, .53]) * m]
        y0 = (top - .86 * math.ceil((top - chao_min) / .86)) if O_ else TOPO - 1.32 + .86; c = 0                              # fiadas do lado de dentro
        while y0 < top - .05:
            u = a - (.8 if c % 2 else 0); c += 1
            while u < bb:
                v = u + rng.uniform(1.4, 2.4); v = bb if bb - v < .8 else v; u0, u1 = max(u, a), min(v, bb); u = v
                if u1 - u0 > .1: bloco(V, F, C, u0, u1, y0, y0 + .86, -E - .05, np.array([.80, .73, .58]) * rng.uniform(.9, 1.06), .05, True)
            y0 += .86
        for uu, s in ((a, 1), (bb, -1)):                         # degraus entre os lances: tampa lateral
            x, z, nx, nz = linha(np.array([uu])); b = len(V); pb_ = float(pe_muro(np.array([uu]))[0]) - 1.2
            fr = -.12 if O_ else .02
            for (o, y) in ((fr, pb_), (-E, pb_), (-E, t2), (fr, t2)): V.append((x[0] + nx[0] * o, -(z[0] + nz[0] * o), y))
            F.append((b, b + 1, b + 2, b + 3) if (s < 0) != O_ else (b + 3, b + 2, b + 1, b)); C.append(np.array([.60, .52, .39]))
    for grupo in ([i for i, t in enumerate(TRECHOS) if t[0] < -.01], [i for i, t in enumerate(TRECHOS) if t[0] >= CM - .01]):     # oeste: as fiadas correm inteiras por baixo dos degraus
        for k in range(int(max(TRECHOS[i][1] for i in grupo) / ALT + .5), 0, -1):
            y1 = k * ALT; tem = [i for i in grupo if TRECHOS[i][1] > y1 - .1]
            while tem:
                f = 1
                while f < len(tem) and tem[f] == tem[f - 1] + 1: f += 1
                a, bb = esc[tem[0]], esc[tem[f - 1] + 1]; tem = tem[f:]; u = a - (rng.random() * .9 if k % 2 else 0)
                while u < bb:
                    v = u + rng.uniform(1.25, 2.3); v = bb if bb - v < .7 else v; u0, u1 = max(u, a), min(v, bb); u = v; um = np.array([(u0 + u1) / 2])
                    if u1 - u0 < .1 or y1 < float(pe_muro(um)[0]) - 1.2: continue
                    t = rng.random(); cor = (pedra * (1 - t) + cinza * t) * rng.uniform(.82, 1.04) * (.86 + .22 * float(suave(um / 3., np.array([y1 / 2.2]), 70)[0])) * (1 - .20 * float(luz(um)[1][0, 0])); bloco(V, F, C, u0, u1, y1 - ALT, y1, rng.uniform(-.04, .04), cor, .07)
    g = np.arange(UMIN, COMP + 1, 1.5); x, z, nx, nz = linha(np.minimum(g, COMP))                # fundo escuro atrás das juntas
    for i in range(len(g) - 1):
        b = len(V); yt_ = min(float(topo_muro(np.array([g[i] + .01]))[0]), float(topo_muro(np.array([min(g[i + 1], COMP) - .01]))[0])) - .1
        for j in (i, i + 1):
            for y in (float(pe_muro(np.array([min(g[j], COMP)]))[0]) - 1.4, yt_): V.append((x[j] - nx[j] * .36, -(z[j] - nz[j] * .36), y))
        F.append((b + 2, b, b + 1, b + 3)); C.append(np.array([.50, .43, .32]))
    for p, q, yn in ((ud0, ud1, yd0), (ue0, ue1, ye0)):                                                    # piso do nicho, sob os tambores e o entablamento
        g = np.linspace(p, q, 16); x, z, nx, nz = linha(g)
        for i in range(15):
            b = len(V)
            for j in (i, i + 1):
                for o in (.02, -.4): V.append((x[j] + nx[j] * o, -(z[j] + nz[j] * o), yn))
            F.append((b, b + 1, b + 3, b + 2)); C.append(np.array([.8, .7, .54]))
    def caixa(u0, u1, y0, y1, o0, o1, cor):                      # pedra que sai do muro: frente, topo, baixo e lados
        b = len(V); x, z, nx, nz = linha(np.array([u0, u1])); cor = np.array(cor)
        for o in (o0, o1):
            for k, y in ((0, y0), (1, y0), (1, y1), (0, y1)): V.append((x[k] + nx[k] * o, -(z[k] + nz[k] * o), y))
        F.append((b + 7, b + 6, b + 5, b + 4)); C.append(cor)
        for k, f in enumerate((.50, .78, 1.12, .78)): l = (k + 1) % 4; F.append((b + k, b + 4 + k, b + 4 + l, b + l)); C.append(np.clip(cor * f, 0, 1))
    # memória da guerra (D-113): tambores inacabados do templo que os persas destruíram, em pé e lado a lado. Saem .52 do muro, com a sombra
    # da curva pintada, e levam o ressalto de içamento (a saliência que os pedreiros deixavam para levantar a pedra)
    R = .97; n = int((ud1 - ud0) / (2 * R + .10)); lado = 14
    for i in range(n):
        uc = ud0 + (i + .5) * (ud1 - ud0) / n; x, z, nx, nz = [float(q[0]) for q in linha(np.array([uc]))]; b = len(V); cx, cz = x - nx * .45, z - nz * .45; tx, tz = -nz, nx; m = rng.uniform(.92, 1.); yt = yd1 - (.05, .24, .12, .30)[i % 4]
        for y, r in ((yd0, R * .93), (yd0 + .10, R), (yt - .10, R), (yt, R * .93)):
            for k in range(lado + 1): a = math.pi * k / lado; V.append((cx + (tx * math.cos(a) + nx * math.sin(a)) * r, -(cz + (tz * math.cos(a) + nz * math.sin(a)) * r), y))
        for j in range(3):
            for k in range(lado):
                p = b + j * (lado + 1) + k; a = math.pi * (k + .5) / lado; s = max(0., math.cos(a - 1.35)); F.append((p + 1, p + lado + 2, p + lado + 1, p)); C.append(np.clip(np.array([1.06, 1.02, .94]) * m * (.40 + .66 * s ** 1.3) * (1 if j == 1 else .72), 0, 1))
        p = b + 3 * (lado + 1); F.append(tuple(p + k for k in range(lado + 1))); C.append(np.array([.9, .87, .8]) * m); F.append(tuple(b + k for k in range(lado, -1, -1))); C.append(np.array([.36, .33, .28]))
        caixa(uc - .13, uc + .13, (yd0 + yt) / 2 - .12, (yd0 + yt) / 2 + .14, .44, .64, np.array([.97, .94, .87]) * m)
    # entablamento do templo antigo de Atena, na ordem em que ficava no templo: arquitrave, filete, tríglifos e métopas, cornija
    poro = np.array([1.06, 1.0, .88]); n = int(round((ue1 - ue0 - .95) / 2.2)); mod = (ue1 - ue0 - .95) / n
    for i in range(n + 1):
        a = ue0 + i * mod; b1 = a + .95; fim = a + mod if i < n else b1; t = poro * rng.uniform(.93, 1.04)
        bloco(V, F, C, a, fim, ye0, 22.60, .08, t, .04)                                                      # arquitrave
        caixa(a, fim, 22.60, 22.74, 0, .22, t * 1.03); caixa(a, fim, 22.52, 22.60, 0, .10, t * .62); caixa(a, b1, 22.49, 22.60, .04, .19, t * .95)         # filete e régua
        caixa(a, b1, 22.74, 23.94, -.3, .05, (.27, .31, .40))                                                # fundo das caneluras
        for k in range(3): caixa(a + k * .35, a + .25 + k * .35, 22.74, 23.80, .05, .21, np.array([.97, .97, .93]) * rng.uniform(.95, 1.03))   # as três barras do tríglifo
        caixa(a, b1, 23.80, 23.94, .05, .23, (.97, .96, .91))
        if i < n: bloco(V, F, C, b1, fim, 22.74, 23.82, .0, np.array([1.04, .97, .84]) * rng.uniform(.94, 1.), .04); caixa(b1, fim, 23.82, 23.94, -.3, .0, (.70, .63, .52))   # métopa lisa, com a sombra da cornija pintada
        caixa(a, fim, 24.03, 24.40, -.3, .52, t * 1.04); caixa(a + .04, b1 - .04, 23.94, 24.03, 0, .46, t * .55)     # cornija e mútulos
        if i < n: caixa(b1 + .18, fim - .18, 23.94, 24.03, 0, .46, t * .55)
    Q = np.array([[sum(V[v][0] for v in f) / len(f), -sum(V[v][1] for v in f) / len(f)] for f in F]); uf = np.empty(len(F))
    for i in range(0, len(F), 2000): q = Q[i:i + 2000]; uf[i:i + 2000] = S0[np.argmin(np.hypot(q[:, None, 0] - P0[:, 0], q[:, None, 1] - P0[:, 1]), 1)]
    return dividir('Muralha', V, F, uf, C)

def calcada():
    """Borda do piso da rampa e do pátio, do caminho de terra até a mureta: uma superfície só, com duas fiadas de lajes e as juntas na cor. Acompanha o Hg."""
    V, F, C = [], [], []; rng = np.random.default_rng(9)
    terra, junta, laje = np.array([.655, .59, .455]), np.array([.45, .39, .29]), np.array([.66, .61, .51])
    os_ = (.3, .66, .72, 1.56, 1.62, 2.4, 2.46, 2.9, 3.6)
    for a, b in ((UMIN + .3, -.3), (CM + 3.5, COMP - .2)):
        g = [a]
        while g[-1] < b - 1.2: v = min(g[-1] + rng.uniform(1.0, 1.6), b - .06); g += [v, v + .06]
        g = np.array(g); x, z, nx, nz = linha(g); B0 = len(V); n = len(os_)
        for k in range(len(g)):
            for o in os_: X, Z = float(x[k] - nx[k] * o), float(z[k] - nz[k] * o); V.append((X, -Z, float(chao(X, Z)) + (.02 if o < 3 else -.06)))
        for k in range(len(g) - 1):
            for m in range(n - 1):
                q = B0 + k * n + m; F.append((q, q + 1, q + n + 1, q + n)); t = rng.uniform(.9, 1.08)
                C.append(terra if m > 5 else junta if k % 2 or m in (1, 3, 5) else laje * t)
    return [malha('Piso_oeste', V, F, np.array(C))]           # à parte: no jogo o piso não leva o grão da rocha

def parede_reta(V, F, C, rng, p, q, y0, y1, pedra):
    """Pano de blocos em fiadas, de p a q (x, z), com a face à direita de quem vai de p a q."""
    L = math.hypot(q[0] - p[0], q[1] - p[1]); t = ((q[0] - p[0]) / L, (q[1] - p[1]) / L); n = (t[1], -t[0]); fi = 0; y = y1
    while y > y0:
        h = .62; u = -(rng.random() * .8 if fi % 2 else 0); fi += 1
        while u < L:
            v = u + rng.uniform(1.3, 2.1); v = L if L - v < .7 else v; a, b = max(u, 0), min(v, L); u = v
            if b - a < .1: continue
            o = rng.uniform(.10, .16); c = .05; B_ = len(V); cor = pedra * rng.uniform(.88, 1.06)
            for (uu, yy, oo) in ((a, y - h, o - c), (b, y - h, o - c), (b, y, o - c), (a, y, o - c), (a + c, y - h + c, o), (b - c, y - h + c, o), (b - c, y - c, o), (a + c, y - c, o)): V.append((p[0] + t[0] * uu + n[0] * oo, -(p[1] + t[1] * uu + n[1] * oo), yy))
            F.append((B_ + 7, B_ + 6, B_ + 5, B_ + 4)); C.append(cor)
            for k, f in enumerate((.70, .88, 1.10, .88)): l = (k + 1) % 4; F.append((B_ + k, B_ + 4 + k, B_ + 4 + l, B_ + l)); C.append(np.clip(cor * f, 0, 1))
        y -= h
    B_ = len(V); V.extend([(a[0] + n[0] * .03, -(a[1] + n[1] * .03), yy) for yy in (y0, y1) for a in (p, q)]); F.append((B_ + 2, B_ + 3, B_ + 1, B_)); C.append(pedra * .55)      # fundo escuro atrás das juntas
def bastiao():
    """Torre de Atena Nice: reveste em blocos o volume que o jogo já tem (x 15,5 a 28,5; z 86,4 a 96) e desce até a rocha."""
    V, F, C = [], [], []; rng = np.random.default_rng(5); cor = np.array([.82, .73, .57]); T = TOPO + 1.8; x0, x1, z0, z1 = 15.5, 28.5, 86.4, 96.
    parede_reta(V, F, C, rng, (x0, z1), (x0, z0), 17.2, T - .3, cor); parede_reta(V, F, C, rng, (x0, z0), (x1, z0), 19, T - .3, cor); parede_reta(V, F, C, rng, (x1, z1), (x0, z1), 22, T - .3, cor); parede_reta(V, F, C, rng, (x1, z0), (x1, z1), 23.4, T - .3, cor)
    def caixa(a, b, c, d, e, f, k):                          # cornija e piso
        B_ = len(V); V.extend([(x, -z, y) for y in (c, d) for x, z in ((a, e), (b, e), (b, f), (a, f))])
        for q, m in (((4, 7, 6, 5), 1.04), ((0, 1, 2, 3), .7), ((0, 4, 5, 1), .9), ((1, 5, 6, 2), .9), ((2, 6, 7, 3), .9), ((3, 7, 4, 0), .9)): F.append(tuple(B_ + i for i in q)); C.append(np.clip(k * m, 0, 1))
    caixa(x0 - .32, x1 + .2, T - .3, T + .03, z0 - .32, z1 + .32, np.array([.86, .79, .66]))
    return [malha('Muralha_bastiao_oeste', V, F, np.array(C))]

# ---------- chão do jogo debaixo da rocha do oeste: vértices da malha do terreno (a cada 2 u) que precisam sair da frente ----------
def mover_terreno():
    R = []
    for X in range(-12, 34, 2):
        for Z in range(46, 106, 2):
            g = math.degrees(math.atan2(Z - CZ, X - CX))
            if -159.7 < g < 160.6: continue                  # a volta é tratada no jogo (acropole-montanha.js)
            d = np.hypot(P0[:, 0] - X, P0[:, 1] - Z); i = int(np.argmin(d)); u = float(S0[i]); x, z, nx, nz = [float(q[0]) for q in linha(np.array([u]))]; q = (X - x) * nx + (Z - z) * nz
            if d[i] > abs(q) + .6: continue                   # fora das pontas da linha
            w, tb, sp = float(np.interp(u, _g, _w)), float(borda(u)), float(sope(u)); h = float(chao(X, Z))
            if -.5 < q < -.05 and tb - sp >= 1.2: R.append([X, Z, round(x - nx * .55, 2), round(float(chao(x - nx * .55, z - nz * .55)), 2), round(z - nz * .55, 2)]); continue
            if -2.5 < q < -.05 and (UMIN + .8 < u < -.8 or CM + 4 < u < COMP - .8): R.append([X, Z, X, round(h - .45, 2), Z]); continue   # ali o chão que se vê é o da calçada
            if q < -.05 or q > w + .4 or tb - sp < 1.2: continue
            if q < 2.9: R.append([X, Z, round(x - nx * .33, 2), round(min(sp, h), 2), round(z - nz * .33, 2)])
            elif not anda(X, Z): R.append([X, Z, X, round(min(sp + .1, h), 2), Z])
    json.dump(R, open(RAIZ + '/modelos/acropole/chao-oeste.json', 'w')); print('vertices do chao', len(R))

# ---------- cena própria ----------
NOME = 'Acropole_Montanha'
cena = bpy.data.scenes.get(NOME) or bpy.data.scenes.new(NOME); bpy.context.window.scene = cena
COL = bpy.data.collections.get('Acropole_volta')
if COL is None: COL = bpy.data.collections.new('Acropole_volta'); cena.collection.children.link(COL)
for c in cena.collection.children:
    for o in list(c.objects): me = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
MAT = bpy.data.materials.get('Pedra_Acropole') or bpy.data.materials.new('Pedra_Acropole'); MAT.use_nodes = True; nt = MAT.node_tree; nt.nodes.clear()
o_ = nt.nodes.new('ShaderNodeOutputMaterial'); p_ = nt.nodes.new('ShaderNodeBsdfPrincipled'); v_ = nt.nodes.new('ShaderNodeVertexColor'); v_.layer_name = 'Color'
nt.links.new(v_.outputs['Color'], p_.inputs['Base Color']); nt.links.new(p_.outputs[0], o_.inputs[0]); p_.inputs['Roughness'].default_value = 1; MAT.use_backface_culling = True
def aliviar(arq):
    """Regrava o GLB com normais em 8 bits e cores em 8 bits (mesma malha, cerca de um terço menor)."""
    import struct
    d = open(arq, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); bi = d[20 + n + 8:]; out = bytearray(); bv = []
    papel = {}
    for m in j['meshes']:
        for q in m['primitives']:
            for k, i in q['attributes'].items(): papel[i] = k
    for i, a in enumerate(j['accessors']):
        v = j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); T = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8}[a['componentType']]; w = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
        x = np.frombuffer(bi, T, a['count'] * w, o).reshape(-1, w); k = papel.get(i, '')
        if k == 'NORMAL': x = np.c_[np.round(x * 127), np.zeros(len(x))].astype(np.int8); a.update(componentType=5120, normalized=True); tam = 4
        elif k.startswith('COLOR') and T is np.uint16: x = np.round(x / 257).astype(np.uint8); a.update(componentType=5121, normalized=True); tam = 4
        else: tam = None
        a.pop('byteOffset', None); a.pop('min' if k != 'POSITION' else '', None); a.pop('max' if k != 'POSITION' else '', None); b = x.tobytes(); e = dict(buffer=0, byteOffset=len(out), byteLength=len(b), target=v.get('target', 34962 if k else 34963))
        if tam: e['byteStride'] = tam
        a['bufferView'] = len(bv); bv.append(e); out += b + b'\0' * (-len(b) % 4)
    j['bufferViews'] = bv; j['buffers'] = [dict(byteLength=len(out))]
    for c in ('extensionsUsed', 'extensionsRequired'): j[c] = sorted(set(j.get(c, [])) | {'KHR_mesh_quantization'})
    t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4); open(arq, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(out)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(out), 0x004E4942) + bytes(out))

pecas = rocha() + muralha() + bastiao() + calcada(); tot = 0; mover_terreno()
dest = RAIZ + '/modelos/acropole'; os.makedirs(dest, exist_ok=True)
for lado, _, _ in LADOS:
    bpy.ops.object.select_all(action='DESELECT'); n = 0
    for o in pecas:
        if o.name.split('.')[0].endswith('_' + lado): o.select_set(True); o.data.calc_loop_triangles(); n += len(o.data.loop_triangles); bpy.context.view_layer.objects.active = o
    arq = dest + '/montanha-' + lado + '.glb'; tot += n
    bpy.ops.export_scene.gltf(filepath=arq, export_format='GLB', use_selection=True, use_active_scene=True, export_yup=True, export_texcoords=False, export_normals=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False)
    aliviar(arq); print(lado, 'triangulos', n, os.path.getsize(arq) // 1024, 'KB')
print('total', tot, 'comprimento', round(COMP, 1), 'leste', round(U_L0), round(U_L1), 'sul', round(U_S0)); print('angulos', [round(math.degrees(math.atan2(q[1] - CZ, q[0] - CX)), 1) for q in (P0[0], P0[-1])], P0[-1])
