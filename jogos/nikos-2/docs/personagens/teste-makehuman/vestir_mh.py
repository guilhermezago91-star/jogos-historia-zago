# TESTE: as mesmas roupas e cabelos do teste-quaternius/pecas.py, no corpo do MakeHuman. Troca só de onde vem o corpo.
# Rodar no Blender 4.5: blender -b --factory-startup -P vestir_mh.py -- <esqueleto.npz> <pacote Quaternius> <UAL1_leve.glb> <pasta dos .npz> <homem> <mulher> <saída.glb>
import sys, os, numpy as np
_a = sys.argv[sys.argv.index('--') + 1:]; NPZ, HOMEM, MULHER, ARQ = _a[3:]; sys.argv = sys.argv[:sys.argv.index('--') + 1] + _a[:3] + [os.path.dirname(ARQ)]
Q = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'teste-quaternius')
fonte = open(os.path.join(Q, 'pecas.py'), encoding='utf-8').read().replace("os.path.dirname(os.path.abspath(__file__))", repr(os.path.abspath(Q)))
marca = "bpy.ops.wm.read_factory_settings(use_empty=True)\n"; assert fonte.count(marca) == 1
TROCA = r'''
from mathutils.bvhtree import BVHTree
from mathutils import Vector
peca_q, afinar = peca, lambda p: None   # o corpo do MakeHuman não precisa ser afinado
FILHO = {'upperarm': 'lowerarm', 'lowerarm': 'hand', 'hand': 'middle_01', 'thigh': 'calf', 'calf': 'foot'}
for d in ('index', 'middle', 'ring', 'pinky', 'thumb'): FILHO.update({d + '_01': d + '_02', d + '_02': d + '_03', d + '_03': d + '_04_leaf'})
def girar(a, b):   # menor giro que leva a direção a para b
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def corpo_mh(quem):
    d = np.load(os.path.join(NPZ, quem + '.npz')); V, T, G = d['V'].astype(float), d['T'], d['G'].astype(float); gr = [str(x) for x in d['grupos']]; os_ = [str(x) for x in d['ossos']]
    J, F = dict(zip(os_, d['ini'])), dict(zip(os_, d['fim'])); corpo = G[:, gr.index('body')] > .5; V[:, 1] -= V[corpo][:, 1].min(); chao = d['V'][corpo][:, 1].min()
    for D in (J, F):
        for n in D: D[n] = D[n] - [0, chao, 0]
    so, qo = J['upperarm_l'], OS['upperarm_l']; sq, qq = J['thigh_l'], OS['thigh_l']; k = qo[1] / so[1]; W = np.zeros((len(V), len(NOMES))); novo = np.zeros_like(V); soma = np.zeros(len(V))
    ky = (qo[1] - qq[1]) / (so[1] - sq[1])
    def tronco(X):
        t = np.clip((X[:, 1] - sq[1]) / (so[1] - sq[1]), 0, 1); y = np.where(X[:, 1] < so[1], qq[1] + (X[:, 1] - sq[1]) * ky, qo[1] + (X[:, 1] - so[1]) * k)
        return np.stack([X[:, 0] * k, y, X[:, 2] * k + (qq[2] - sq[2] * k) * (1 - t) + (qo[2] - so[2] * k) * t], 1)
    for i, n in enumerate(gr):
        if n not in J: continue
        w = G[:, i]; alvo = {'Root': 'root', 'head': 'Head'}.get(n, n); W[:, IX[alvo]] += w; base, lado = (n[:-2], n[-2:]) if n[-2:] in ('_l', '_r') else (n, '')
        if base in FILHO:
            f = FILHO[base] + lado; a, b, p, q = J[n], (J[f] if f in J else F[n]), OS[n], OS[f]; u = (b - a) / np.linalg.norm(b - a); X = V - a; c = X @ u
            Y = p + (k * (X - c[:, None] * u) + (c * np.linalg.norm(q - p) / np.linalg.norm(b - a))[:, None] * u) @ girar(b - a, q - p).T
        elif base == 'clavicle': Y = OS['upperarm' + lado] + k * (V - J['upperarm' + lado])
        elif base in ('foot', 'ball'): Y = (V - J['foot' + lado]) * k; Y[:, 0] += OS['foot' + lado][0]; Y[:, 2] += OS['foot' + lado][2]; Y[:, 1] = V[:, 1] * OS['foot' + lado][1] / J['foot' + lado][1]
        else: Y = tronco(V)
        novo += w[:, None] * Y; soma += w
    W /= soma[:, None] + 1e-9; novo /= soma[:, None] + 1e-9; olhos = (G[:, gr.index('helper-l-eye')] > .5) | (G[:, gr.index('helper-r-eye')] > .5)
    W[olhos] = 0; W[olhos, IX['Head']] = 1; novo[olhos] = tronco(V[olhos])
    for l in 'lr':   # perto do pescoço o braço não puxa a pele nem a roupa
        solta = 1 - C.suave(.115, .195, np.abs(novo[:, 0]))
        for n in ('upperarm_', 'lowerarm_'): w = W[:, IX[n + l]] * solta; W[:, IX[n + l]] -= w; W[:, IX['spine_03']] += w
    novo, W = relaxar_maos(novo, W); novo = erguer_cabeca(novo, W); Tc, To = T[corpo[T].all(1)], T[olhos[T].all(1)]
    # cor: pele lisa, com boca e um pouco de cor nas bochechas; olho com íris
    cor = np.full((len(V), 3), .5); ox = novo[olhos & (novo[:, 0] > 0)]; ce = (ox.min(0) + ox.max(0)) / 2; arv = BVHTree.FromPolygons(novo.tolist(), Tc.tolist())
    lab = corpo & (G[:, gr.index('lips')] > .5); boca = novo[lab][:, 1].mean(); m = corpo & (novo[:, 2] > ce[2] - .010); cor[lab] *= np.array([.96, .76, .73]); nariz = boca + .032
    b = np.exp(-(((np.abs(novo[:, 0]) - .042) / .020) ** 2 + ((novo[:, 1] - nariz) / .018) ** 2)); cor[m] *= 1 + (np.array([1.03, .92, .90]) - 1) * b[m, None]
    c = novo[Tc].mean(1); perto_ = np.nonzero((np.abs(c[:, 1] - boca) < .022) & (np.abs(c[:, 0]) < .030) & (c[:, 2] > ce[2] - .05))[0]; dentro = np.zeros(len(Tc), bool)
    for q_ in perto_: dentro[q_] = arv.ray_cast(Vector(c[q_] + [0, 0, .0035]), Vector((0, 0, 1)))[0] is not None   # tem pele na frente: é o lado de dentro
    Tc = Tc[~dentro]   # o lado de dentro da boca não aparece
    def so(T):   # só os pontos usados: as peças de medida do MakeHuman ficam de fora
        u, i = np.unique(T, return_inverse=True); return u, i.reshape(-1, 3)
    novo[:, 1] += np.where(corpo, .0045 * np.exp(-(((np.abs(novo[:, 0]) - .025) / .011) ** 2 + ((novo[:, 1] - boca) / .011) ** 2)) * (novo[:, 2] > ce[2] - .04), 0)   # cantos da boca um pouco para cima: rosto sereno
    uc, tc = so(Tc); partes = [dict(V=novo[uc], T=tc, W=W[uc], cor=cor[uc])]; co = np.tile(rgb(0xe9e2d6), (len(V), 1))
    for s in (1, -1):
        q = np.nonzero(olhos & (novo[:, 0] * s > 0))[0]; c0 = (novo[q].min(0) + novo[q].max(0)) / 2; n = novo[q] - c0; n /= np.linalg.norm(n, axis=1, keepdims=True); a = np.degrees(np.arccos(np.clip(n[:, 2], -1, 1)))
        co[q[a < 34]] = rgb(0x4a3020); co[q[a < 15]] = rgb(0x120c08)
    uo, to = so(To); Vo = novo[uo] - [0, 0, .0012]; partes.append(dict(V=Vo, T=to, W=W[uo], cor=co[uo], olho=True)); return partes, ce, boca, arv
MH, QC = {}, {}
def chave(arq): return 'f' if 'Female' in arq or 'Buns' in arq else 'm'
def cabecas(s):
    if s not in MH:
        MH[s] = corpo_mh(MULHER if s == 'f' else HOMEM); ps = peca_q(os.path.join(corpo_dir, 'Superhero_%s_FullBody.gltf' % ('Female' if s == 'f' else 'Male')))
        C_ = max(ps, key=lambda p: len(p['T'])); O = next(p for p in ps if len(p['T']) == 768 or (p is not C_ and p['cor'].mean() > .28 and p['V'][:, 2].max() > .05 and len(p['T']) < 800)); S_ = next(p for p in ps if p is not C_ and p is not O)
        o = O['V'][O['V'][:, 0] > 0]; QC[s] = (C_, (o.min(0) + o.max(0)) / 2, S_, BVHTree.FromPolygons(C_['V'].tolist(), C_['T'].tolist()))
    return MH[s], QC[s]
def medidas(V, T, ce):   # largura, topo, queixo, frente e nuca da cabeça
    u = V[np.unique(T)]; h = u[(u[:, 1] > ce[1]) & (np.abs(u[:, 0]) < .13)]; f = u[(u[:, 1] < ce[1] - .03) & (u[:, 1] > ce[1] - .15) & (np.abs(u[:, 0]) < .012)]; q = f[f[:, 2] > f[:, 2].max() - .035]
    return dict(rx=np.abs(h[(h[:, 1] > ce[1] + .03)][:, 0]).max(), top=h[:, 1].max(), z0=h[:, 2].min(), z1=h[:, 2].max(), queixo=q[:, 1].min())
def peca(arquivo):
    s = chave(arquivo); (P, ce, boca, arv), (Cq, cq, Sq, aq) = cabecas(s)
    if 'FullBody' in arquivo:
        v = Sq['V']; r = ce[0] / cq[0]; N = v.copy(); curva = np.polyfit(np.abs(v[:, 0]), v[:, 1], 2); meio = np.abs(v[:, 0]).mean(); my = v[:, 1].mean()   # sem a inclinação de bravo   # sobrancelhas do pacote, assentadas no rosto novo
        for i, (x, y, z) in enumerate(v):
            q0 = aq.ray_cast(Vector((x, y, 1)), Vector((0, 0, -1)))[0]; X, Y = x * r, ce[1] + (y - np.polyval(curva, abs(x)) + my - (.30 if s == "f" else .19) * (abs(x) - meio) - 4 * (abs(x) - meio) ** 2 - cq[1]) * r + .003; q1 = arv.ray_cast(Vector((X, Y, 1)), Vector((0, 0, -1)))[0]
            N[i] = [X, Y, (q1.z if q1 else ce[2]) + np.clip(z - (q0.z if q0 else z), -.003, .004) + .0015]
        return P + [dict(V=N, T=Sq['T'], W=Sq['W'], cor=Sq['cor'], olho=False)]
    a, b = medidas(Cq['V'], Cq['T'], cq), medidas(P[0]['V'], P[0]['T'], ce); saida = []
    for p in peca_q(arquivo):
        V = p['V'].copy(); cima = V[:, 1] > cq[1]; y = np.where(cima, ce[1] + (V[:, 1] - cq[1]) * (b['top'] - ce[1]) / (a['top'] - cq[1]), ce[1] + (V[:, 1] - cq[1]) * (ce[1] - b['queixo']) / (cq[1] - a['queixo']))
        z = (b['z0'] + b['z1']) / 2 + (V[:, 2] - (a['z0'] + a['z1']) / 2) * (b['z1'] - b['z0']) / (a['z1'] - a['z0']); V = np.stack([V[:, 0] * b['rx'] / a['rx'], y, z], 1)
        minimo = .004 if 'Beard' not in arquivo else .003
        for _ in range(2):
            for i in range(len(V)):   # nada de cabelo entrando na cabeça
                q, n, _f, dist = arv.find_nearest(Vector(V[i])); sinal = (Vector(V[i]) - q).dot(n)
                if sinal < 0 or dist < minimo: V[i] = np.array(q + n * minimo)
        saida.append(dict(p, V=V))
    return saida
'''
fonte = fonte.replace(marca, marca + TROCA).replace("            olho = len(T) == 768", "            olho = p['olho'] if 'olho' in p else len(T) == 768").replace("110 if olho else 100)", "340 if olho else 100)")
a = "guardar(sexo + '_' + nome, 'pele', [reduzir(V, T[mascara], cor, p['W'], alvo)])"; assert fonte.count(a) == 1   # mais pontos no rosto, menos nas pernas; mesmo total
fonte = fonte.replace(a, "c_ = V[T].mean(1); cab_ = (c_[:, 1] > 1.43) & (np.abs(c_[:, 0]) < .125); per_ = c_[:, 1] < .60; guardar(sexo + '_' + nome, 'pele', [reduzir(V, T[mascara & q_], cor, p['W'], n_) for q_, n_ in ((cab_, 1450), (per_, 500), (~cab_ & ~per_, 550))] if nome == 'pele' else [reduzir(V, T[mascara], cor, p['W'], alvo)])")
b = "def corpo_de("; assert fonte.count(b) == 1   # o pano dos ombros assenta no corpo, sem pontas para cima
fonte = fonte.replace(b, '''guardar_ = guardar
def guardar(nome, papel, lista, base=None):
    if papel in ('tunica', 'manto') and HOMEM == 'crianca' and nome[0] == 'm':
        P = cabecas(nome[0])[0][0][0]; arv = BVHTree.FromPolygons(P['V'].tolist(), P['T'].tolist()); f = .016 if papel == 'tunica' else .034; nova = []
        for p in lista:
            V = p[0].copy()
            for i in np.nonzero((V[:, 1] > 1.36) & (np.abs(V[:, 0]) > .085))[0]:
                q = arv.ray_cast(Vector((V[i, 0], 2, V[i, 2])), Vector((0, -1, 0)))[0]
                if q is not None and V[i, 1] > q.y + f: V[i, 1] = q.y + f
            nova.append((V,) + tuple(p[1:]))
        lista = nova
    guardar_(nome, papel, lista, base)
def corpo_de(''')
fonte = fonte.replace("C.escrever(os.path.join(SAIDA, 'pessoas.glb')", "C.escrever(ARQ")
__file__ = os.path.join(os.path.abspath(Q), 'pecas.py')
exec(compile(fonte, 'pecas+mh', 'exec'))
