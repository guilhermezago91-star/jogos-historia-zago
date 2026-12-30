# TESTE: peças soltas das variações (homem, trabalhador, mulher, criança, velho). O pessoas.js junta as que cada um usa.
# Cada ponto guarda só a sombra (1 = cor cheia); a cor vem da própria pessoa no jogo. Nome da peça: <corpo>_<peça>__<papel da cor>.
# Rodar: blender -b --factory-startup -P pecas.py -- ../cabecas/esqueleto.npz <pasta do pacote> <UAL1_leve.glb> <saída>
import os
_aqui = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(_aqui, 'montar.py'), encoding='utf-8').read().split('# ---------- montagem ----------')[0])
bpy.ops.wm.read_factory_settings(use_empty=True)
corpo_dir = os.path.join(PACOTE, 'Base Characters', 'Godot - UE')
cab_dir = os.path.join(PACOTE, 'Hairstyles', 'Rigged to Head Bone', 'glTF (Godot -Unreal)')
BASE = dict(pele=PELE, cabelo=CABELO, tunica=QUITON, manto=HIMATION, couro=COURO)
malhas = []
def guardar(nome, papel, lista, base=None):   # lista de (V, T, cor, W)
    ini = np.cumsum([0] + [len(p[0]) for p in lista])[:-1]
    V = np.concatenate([p[0] for p in lista]); T = np.concatenate([p[1] + i for p, i in zip(lista, ini)])
    c = np.concatenate([p[2] for p in lista]); W = np.concatenate([p[3] for p in lista])
    h = base if base is not None else BASE.get(papel)
    if h is not None: c = c / rgb(h)
    malhas.append((nome + '__' + papel, V, T, normais(V, T), c, W, .85))

def corpo_de(sexo, arquivo, regioes):
    for p in peca(os.path.join(corpo_dir, arquivo)):
        V, T = p['V'], p['T']
        if len(T) > 5000:
            afinar(p); V = p['V']; cor = tingir(p['cor'], PELE, .62, 1.18); c = V[T].mean(1); ax, y = np.abs(c[:, 0]), c[:, 1]
            for nome, mascara, alvo in regioes(ax, y):
                guardar(sexo + '_' + nome, 'pele', [reduzir(V, T[mascara], cor, p['W'], alvo)])
            inteiro = (V, p['W'])
        else:
            olho = len(T) == 768 or (p['cor'].mean() > .28 and V[:, 2].max() > .05 and len(T) < 800)
            guardar(sexo + ('_olhos' if olho else '_sobr'), 'fixo' if olho else 'cabelo', [reduzir(V, T, p['cor'] if olho else tingir(p['cor'], CABELO, .8, 1.3), p['W'], 110 if olho else 100)])
    return inteiro

def cabelo(nome, arquivo, alvo):
    ps = peca(os.path.join(cab_dir, arquivo + '.gltf'))
    guardar(nome, 'cabelo', [reduzir(p['V'], p['T'], tingir(p['cor'], CABELO, .7, 1.5), p['W'], alvo) for p in ps])
    return np.concatenate([p['V'] for p in ps])

# a pele embaixo da manga é uma peça à parte (ombro): só entra em quem está de ombro de fora, para não furar a manga
pele_de_cima = lambda ax, y: [('pele', ((y > 1.43) & (ax < .12)) | ((ax >= .268) & (y > 1.25)) | ((y < .60) & (ax < .25)), 2500), ('ombro', (ax >= .19) & (ax < .268) & (y > 1.25), 150)]
M_V, M_W = corpo_de('m', 'Superhero_Male_FullBody.gltf', lambda ax, y: pele_de_cima(ax, y) + [
    ('coxa', (y >= .56) & (y < .755) & (ax < .25), 320), ('tronco', (y >= .90) & (y <= 1.56) & (ax < .19) & ~((y > 1.44) & (ax < .11)), 720)])
F_V, F_W = corpo_de('f', 'Superhero_Female_FullBody.gltf', lambda ax, y: [('pele', ((y > 1.43) & (ax < .10)) | ((ax >= .268) & (y > 1.25)) | ((y < .60) & (ax < .25)), 2600)])
cab_m = cabelo('m_cabelo', 'Hair_SimpleParted', 460)
cabelo('m_raspado', 'Hair_Buzzed', 260)
cabelo('m_barba', 'Hair_Beard', 400)
def ralo():   # cabelo do velho: some no alto e na testa, fica dos lados e atrás
    p = peca(os.path.join(cab_dir, 'Hair_Buzzed.gltf'))[0]; V, T = p['V'], p['T']; alto = V[:, 1].max(); z0, z1 = V[:, 2].min(), V[:, 2].max()
    k = (V[:, 2] - z0) / (z1 - z0); lim = alto - .030 - .034 * k + .004 * np.sin(V[:, 0] * 160 + V[:, 2] * 90)   # a linha desce para a frente, um pouco irregular
    c = V[T].mean(1); kc = (c[:, 2] - z0) / (z1 - z0); fica = (V[T][..., 1] < lim[T] + .010).all(1) & ~((kc > .80) & (np.abs(c[:, 0]) < .052))
    usa = np.unique(T[fica]); W = V.copy(); W[usa, 1] = np.minimum(W[usa, 1], lim[usa])   # borda limpa
    guardar('m_ralo', 'cabelo', [reduzir(W, T[fica], tingir(p['cor'], CABELO, .7, 1.5), p['W'], 300)])
ralo()
def coque():   # o penteado do pacote tem dois coques no alto: tira os dois e põe um só, atrás, como na prancha
    p = peca(os.path.join(cab_dir, 'Hair_Buns.gltf'))[0]; V, T = p['V'], p['T']
    _, w = np.unique(np.round(V * 1e4).astype(int), axis=0, return_inverse=True); w = w.ravel(); pai = list(range(w.max() + 1))
    def raiz(x):
        while pai[x] != x: pai[x] = pai[pai[x]]; x = pai[x]
        return x
    for t in w[T]:
        for a in t[1:]: pai[raiz(a)] = raiz(t[0])
    grupo = np.array([raiz(w[t[0]]) for t in T]); resto, bolas = np.ones(len(T), bool), []
    for g in np.unique(grupo):
        x = V[T[grupo == g]][..., 0].mean()
        if abs(x) > .08: resto[grupo == g] = False; bolas.append((x, g))
    assert len(bolas) == 2, bolas
    cor = tingir(p['cor'], CABELO, .7, 1.5); bola = T[grupo == max(bolas)[1]]
    movido = V.copy(); movido[np.unique(bola)] += np.array([-V[bola].reshape(-1, 3)[:, 0].mean(), -.050, -.050])
    a = reduzir(V, T[resto], cor, p['W'], 420); b = reduzir(movido, bola, cor, p['W'], 140)
    guardar('f_coque', 'cabelo', [a, b])
    # a rede do coque: fios cruzados em volta da bola e uma fita na raiz
    B = b[0]; o = (B.min(0) + B.max(0)) / 2; r = (B.max(0) - B.min(0)) / 2 + .0035; eixo = o - (OS['Head'] + np.array([0, .10, 0])); eixo /= np.linalg.norm(eixo)
    u = np.cross(eixo, [1, 0, 0]); u /= np.linalg.norm(u); v = np.cross(eixo, u); fios = []
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    arv = BVHTree.FromPolygons(b[0].tolist(), b[1].tolist())
    def na_bola(t, g):   # do lado de fora para o centro: o fio encosta no cabelo
        d = np.cos(t) * eixo + np.sin(t) * (np.cos(g) * u + np.sin(g) * v); q = arv.ray_cast(Vector(o + d * .3), Vector(-d))[0]
        return (np.array(q) if q is not None else o + r * d) + d * .0015
    for s in (1, -1):
        for g in np.arange(7) * 2 * np.pi / 7: fios.append(tubo([na_bola(t, g + s * t * .75) for t in np.linspace(.12, 2.05, 8)], .0019, K=3))
    fios.append(tubo([na_bola(2.0, g) for g in np.arange(14) * np.pi / 7], .0055, True))
    guardar('f_rede', 'fixo', [(x, t, np.tile(rgb(0xc9a05a), (len(x), 1)), np.eye(len(NOMES))[np.full(len(x), IX['Head'])]) for x, t in fios])
    return np.concatenate([a[0], b[0]])
cab_f = coque()

M = roupa.Medidas(M_V, M_W); F = roupa.Medidas(F_V, F_W)
ys = (1.480, 1.445, 1.40, 1.32, 1.22, 1.12, 1.045, .96, .84, .70, .56)
guardar('m_quiton', 'tunica', roupa.quiton(M, 32, ys, 12))
def sob_manto(partes):   # tira a túnica do ombro esquerdo, que o manto cobre inteiro
    V, T, c, W = partes[0]; m = V[T].mean(1); fica = ~((m[:, 0] > .092) & (m[:, 1] > 1.33)); return [(V, T[fica], c, W)] + [p for p in partes[1:] if p[0][:, 0].mean() < 0]
guardar('m_quiton_m', 'tunica', sob_manto(roupa.quiton(M, 32, ys[:7], 12, barra=.985)))   # sob o manto: acaba onde o manto já cobre
guardar('m_curta', 'tunica', roupa.quiton(M, 26, ys[:-2], 12, barra=.66, dentro=True))
guardar('m_himation', 'manto', roupa.himation(M, 34, 10, 0))
guardar('m_cinto', 'couro', roupa.cinto(M, 24))
guardar('m_exomis', 'tunica', roupa.exomis(M, 30))
guardar('m_cinto_t', 'couro', roupa.cinto(M, 30, .007))
guardar('m_barra', 'barra', roupa.barra_cor(M, 26, .66))

def colar():   # cordão com três contas (os amuletos da criança)
    pesc = M.BV[(np.abs(M.BV[:, 1] - 1.50) < .02) & (np.abs(M.BV[:, 0]) < .11)]
    zc, rz = (pesc[:, 2].max() + pesc[:, 2].min()) / 2, (pesc[:, 2].max() - pesc[:, 2].min()) / 2 + .012
    def frente(x):
        y = 1.385 + .105 * (x / .072) ** 2; th = np.linspace(-np.pi / 2, np.pi / 2, 81); P, _ = M.anel(y, th, .016)
        return [x, y, max(np.interp(x, P[:, 0], P[:, 2]), zc + rz * np.cos(np.arcsin(min(abs(x) / .072, 1))))]
    pontos = [frente(x) for x in np.linspace(-.072, .072, 11)] + [[.072 * np.sin(a), 1.502, zc + np.cos(a) * rz] for a in np.linspace(np.pi / 2, 3 * np.pi / 2, 9)[1:-1]]
    v, t = tubo(pontos, .006, True)
    saida = [(v, t, np.tile(rgb(0x4a2e16), (len(v), 1)), roupa.perto(v, M.TV, M.TW))]
    for x, tom in ((-.026, 0xe0b23c), (0, 0x5fa8cc), (.026, 0xe0b23c)):
        c = np.array(frente(x)) + [0, -.008, .008]
        v = c + .015 * np.array([[1, 0, 0], [-1, 0, 0], [0, 1.2, 0], [0, -1.2, 0], [0, 0, 1], [0, 0, -1]])
        t = np.array([[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]])
        saida.append((v, t, np.tile(rgb(tom), (6, 1)), roupa.perto(v, M.TV, M.TW)))
    return saida
guardar('m_colar', 'fixo', colar())
def rugas(s='m'):   # vincos finos na testa, no canto dos olhos e embaixo deles, assentados no rosto
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    g = next(m for m in malhas if m[0] == s + '_pele__pele'); arv = BVHTree.FromPolygons(g[1].tolist(), g[2].tolist())
    olho = next(m for m in malhas if m[0] == s + '_olhos__fixo')[1]; d = olho[olho[:, 0] > 0]; ye, xe = (d[:, 1].min() + d[:, 1].max()) / 2, (d[:, 0].min() + d[:, 0].max()) / 2; fio = []
    def no_rosto(pts, raio):
        q = [arv.ray_cast(Vector((x, y, 1)), Vector((0, 0, -1)))[0] for x, y in pts]
        v, t = tubo([[p.x, p.y, p.z - raio * .1] for p in q], raio, K=4); fio.append((v, t, np.tile(rgb(PELE) * .68, (len(v), 1)), np.eye(len(NOMES))[np.full(len(v), IX['Head'])]))
    for dy, lg in ((.044, .030), (.055, .036), (.066, .030)): no_rosto([(x, ye + dy + .0030 * np.cos(x * 60) - .003) for x in np.linspace(-lg, lg, 11)], .0014)
    for l in (1, -1):
        for a in (.45, 0, -.45): no_rosto([(l * (xe + .019 + k * .014), ye + np.sin(a) * k * .014) for k in (0, .5, 1)], .0012)
        no_rosto([(l * (xe + x), ye - .017 - .004 * np.cos(x * 100)) for x in np.linspace(-.014, .014, 6)], .0012)
    guardar(s + '_rugas', 'pele', fio)
rugas(); rugas('f')
guardar('m_nikos', 'tunica', sob_manto(roupa.quiton(M, 32, ys[:7], 12, barra=.985)[:1]))   # quíton curto de linho, sem manga
guardar('m_clamide', 'manto', roupa.clamide(M, 34))
guardar('m_fibula', 'fixo', roupa.fibula(M))
guardar('m_petaso', 'gorro', roupa.petaso(M_V[M_V[:, 1] > 1.55]))
guardar('m_pilos', 'gorro', roupa.gorro(M_V[M_V[:, 1] > 1.55]))
guardar('f_vestido', 'tunica', roupa.quiton(F, 32, ys + (.40, .24), 12, barra=.10, dentro=True))
guardar('f_cinto', 'couro', roupa.cinto(F, 24))
guardar('f_veu', 'manto', roupa.veu(F, np.concatenate([F_V[F_V[:, 1] > 1.55], cab_f])))
for sexo, V in (('m', M_V), ('f', F_V)):
    v, t = sandalia(V[V[:, 1] < .14])
    guardar(sexo + '_sandalia', 'couro', [(v, t, np.tile(rgb(COURO), (len(v), 1)), C.pesos_corpo(v))])
C.escrever(os.path.join(SAIDA, 'pessoas.glb'), malhas)
for m in malhas: print('PECA', m[0], len(m[2]))
