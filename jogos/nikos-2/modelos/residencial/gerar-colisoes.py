"""Gera data/residencial/colisoes.json a partir dos GLBs residenciais (D-074).

Lê cada GLB (sem Blender, só numpy), pega as faces que cruzam a faixa de altura de 0,35 a 1,60 u
(altura do corpo de Nikos), marca uma grade de 0,1 u e junta as células em retângulos.
Casas: retângulos no referencial da casa (x = x do glTF, z = z do glTF), antes de girar e posicionar.
Implantação dos pilotos (muros, bancadas, terraços): retângulos já em coordenadas do mundo.

Uso: python gerar-colisoes.py   (na pasta jogos/nikos-2/modelos/residencial)
     python gerar-colisoes.py v2  (casas revisadas de casas-v2/, Interiores 06/12/2026 → colisoes-v2.json)
"""
import json, struct, sys, math
from pathlib import Path
import numpy as np

AQUI = Path(__file__).resolve().parent
SAIDA = AQUI.parent.parent / 'data' / 'residencial' / 'colisoes.json'
Y0, Y1, CELULA, PASSO = 0.35, 1.60, 0.10, 0.05


def ler_glb(caminho):
    b = Path(caminho).read_bytes()
    n = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + n])
    off = 20 + n + 8
    bin_ = b[off:]
    return j, bin_


def acessor(j, bin_, i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
    tipo = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a['componentType']]
    nc = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    ini = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    stride = bv.get('byteStride')
    tam = np.dtype(tipo).itemsize
    if stride and stride != tam * nc:
        arr = np.frombuffer(bin_, dtype=np.uint8, count=stride * a['count'], offset=ini).reshape(a['count'], stride)[:, :tam * nc].copy().view(tipo).reshape(a['count'], nc)
    else:
        arr = np.frombuffer(bin_, dtype=tipo, count=a['count'] * nc, offset=ini).reshape(a['count'], nc)
    return arr


def matriz_no(no):
    if 'matrix' in no:
        return np.array(no['matrix'], dtype=float).reshape(4, 4).T
    t = np.array(no.get('translation', [0, 0, 0]), dtype=float)
    q = no.get('rotation', [0, 0, 0, 1]); s = no.get('scale', [1, 1, 1])
    x, y, z, w = q
    R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                  [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                  [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    M = np.eye(4); M[:3, :3] = R * np.array(s); M[:3, 3] = t
    return M


def triangulos(caminho):
    j, bin_ = ler_glb(caminho)
    tris = []
    def visita(i, M):
        no = j['nodes'][i]; M = M @ matriz_no(no)
        if 'mesh' in no:
            for p in j['meshes'][no['mesh']]['primitives']:
                if p.get('mode', 4) != 4: continue
                pos = acessor(j, bin_, p['attributes']['POSITION']).astype(float)
                pos = (np.c_[pos, np.ones(len(pos))] @ M.T)[:, :3]
                idx = acessor(j, bin_, p['indices']).reshape(-1) if 'indices' in p else np.arange(len(pos))
                tris.append((no.get('name', ''), pos[idx].reshape(-1, 3, 3)))
        for c in no.get('children', []): visita(c, M)
    for r in j['scenes'][j.get('scene', 0)]['nodes']: visita(r, np.eye(4))
    return tris


def pisos(tris):
    """Degraus, escadas e terraços: topos horizontais (um retângulo por altura) para o chão elevado (addPiso)."""
    out = []
    for nome, t in tris:
        if not (nome.startswith('Degraus') or nome.startswith('Escada') or nome.startswith('Terra')): continue
        porY = {}
        for tri in t:
            n = np.cross(tri[1] - tri[0], tri[2] - tri[0]); ln = np.linalg.norm(n)
            if ln < 1e-12 or n[1] / ln < 0.95: continue
            y = round(float(tri[:, 1].mean()), 3)
            b = porY.setdefault(y, [1e9, -1e9, 1e9, -1e9])
            b[0] = min(b[0], tri[:, 0].min()); b[1] = max(b[1], tri[:, 0].max()); b[2] = min(b[2], tri[:, 2].min()); b[3] = max(b[3], tri[:, 2].max())
        for y, b in porY.items(): out.append([round(b[0], 2), round(b[1], 2), round(b[2], 2), round(b[3], 2), y, nome])
    return out


def marcar(tris):
    """Conjunto de células (i, k) da grade xz tocadas por faces verticais ou inclinadas dentro da faixa de altura."""
    celulas = set()
    for t in tris:
        ymin, ymax = t[:, 1].min(), t[:, 1].max()
        if ymax < Y0 or ymin > Y1: continue
        n = np.cross(t[1] - t[0], t[2] - t[0]); ln = np.linalg.norm(n)
        if ln < 1e-12: continue
        if abs(n[1] / ln) > 0.85: continue   # chão, telhado plano e tampos: não são parede
        arestas = max(np.linalg.norm(t[1] - t[0]), np.linalg.norm(t[2] - t[1]), np.linalg.norm(t[0] - t[2]))
        m = max(2, int(math.ceil(arestas / PASSO)))
        for a in range(m + 1):
            for b in range(m + 1 - a):
                u, v = a / m, b / m
                p = t[0] * (1 - u - v) + t[1] * u + t[2] * v
                if Y0 <= p[1] <= Y1: celulas.add((int(math.floor(p[0] / CELULA)), int(math.floor(p[2] / CELULA))))
    return celulas


def fechar(celulas, n=3):
    """Preenche vãos de até n células (0,3 u) entre células marcadas: as duas faces de uma parede viram uma parede só."""
    novos = set(celulas)
    for eixo in (0, 1):
        linhas = {}
        for c in celulas: linhas.setdefault(c[1 - eixo], []).append(c[eixo])
        for k, lst in linhas.items():
            lst.sort()
            for a, b in zip(lst, lst[1:]):
                if 1 < b - a <= n + 1:
                    for v in range(a + 1, b): novos.add((v, k) if eixo == 0 else (k, v))
    return novos


def retangulos(celulas):
    """Junta células vizinhas em retângulos: corridas em x por linha, fundidas verticalmente quando idênticas."""
    linhas = {}
    for i, k in celulas: linhas.setdefault(k, []).append(i)
    corridas = {}
    for k, lst in linhas.items():
        lst.sort(); ini = lst[0]; ant = lst[0]
        for i in lst[1:] + [None]:
            if i is None or i != ant + 1:
                corridas.setdefault(k, []).append((ini, ant)); 
                if i is not None: ini = i
            if i is not None: ant = i
    abertos = {}; out = []
    for k in sorted(corridas):
        atuais = {}
        for (a, b) in corridas[k]:
            if (a, b) in abertos and abertos[(a, b)][1] == k - 1:
                atuais[(a, b)] = (abertos[(a, b)][0], k)
            else:
                atuais[(a, b)] = (k, k)
        for ch, (k0, k1) in abertos.items():
            if ch not in atuais: out.append((ch[0], ch[1], k0, k1))
        abertos = atuais
    for ch, (k0, k1) in abertos.items(): out.append((ch[0], ch[1], k0, k1))
    r = []
    for a, b, k0, k1 in out:
        r.append([round(a * CELULA, 2), round((b + 1) * CELULA, 2), round(k0 * CELULA, 2), round((k1 + 1) * CELULA, 2)])
    return r


def processa(caminho):
    tris = triangulos(caminho)
    todos = np.concatenate([t for _, t in tris]) if tris else np.zeros((0, 3, 3))
    return retangulos(fechar(marcar(todos))), len(todos)


def processa_implantacao(caminho):
    """Muros e bancadas fixos; cada folha de portão à parte (o jogo decide quais ficam abertas)."""
    tris = triangulos(caminho)
    # fundações, degraus, escadas, terraços e canteiros são chão (viram piso ou nada), não parede: não entram na colisão
    CHAO = ('Funda', 'Degraus', 'Escada', 'Terra', 'Canteiros')
    fixos = [t for n, t in tris if 'folha' not in n and not n.startswith(CHAO)]
    fixo = np.concatenate(fixos) if fixos else np.zeros((0, 3, 3))
    folhas = []
    for n, t in tris:
        if 'folha' not in n: continue
        c = t.reshape(-1, 3).mean(axis=0)
        folhas.append({'nome': n, 'c': [round(float(c[0]), 2), round(float(c[2]), 2)], 'r': retangulos(fechar(marcar(t)))})
    return {'r': retangulos(fechar(marcar(fixo))), 'folhas': folhas, 'pisos': pisos(tris)}, len(fixo)


INTERIOR = ('H03', 'H04', 'H06')   # "Interior futuro" no catálogo do Opus
LARGURA_PORTA = 1.8                  # vão livre mínimo para Nikos (corpo de 1,1 u) passar sem precisão de mira


def cortar(r, c):
    """Tira do retângulo r = [x0, x1, z0, z1] a parte que cai dentro de c; devolve de 0 a 4 retângulos."""
    if r[1] <= c[0] or r[0] >= c[1] or r[3] <= c[2] or r[2] >= c[3]: return [r]
    out = []
    if r[0] < c[0]: out.append([r[0], c[0], r[2], r[3]])
    if r[1] > c[1]: out.append([c[1], r[1], r[2], r[3]])
    x0, x1 = max(r[0], c[0]), min(r[1], c[1])
    if r[2] < c[2]: out.append([x0, x1, r[2], c[2]])
    if r[3] > c[3]: out.append([x0, x1, c[3], r[3]])
    return [[round(v, 2) for v in q] for q in out if q[1] - q[0] > 0.01 and q[3] - q[2] > 0.01]


def alargar_portas(rects):
    """Acha os vãos de porta na fachada (z local máximo = frente) e abre uma passagem de LARGURA_PORTA, indo até o pátio."""
    zmax = max(r[3] for r in rects)
    faixa = sorted([r for r in rects if r[2] >= zmax - 0.9 and r[1] - r[0] >= 0.8], key=lambda r: r[0])
    portas = []
    for a, b in zip(faixa, faixa[1:]):
        g = b[0] - a[1]
        if 0.9 <= g <= 2.2: portas.append(((a[1] + b[0]) / 2, g))
    for cx, g in portas:
        c = [cx - LARGURA_PORTA / 2, cx + LARGURA_PORTA / 2, zmax - 2.4, zmax + 1.0]
        rects = [q for r in rects for q in cortar(r, c)]
    return rects, [[round(cx, 2), round(g, 2)] for cx, g in portas]


def marcar_faixa(tris, y0, y1):
    global Y0, Y1
    v0, v1 = Y0, Y1; Y0, Y1 = y0, y1
    try: return marcar(tris)
    finally: Y0, Y1 = v0, v1


def processa_v2(caminho, niv):
    """Interiores 06/12/2026: casas revisadas (casas-v2/). Térreo = tudo menos escadas, pavimento superior e coberturas
    (faixa 0,35–1,60 u); andar de cima = só o grupo "Pavimento superior", na faixa do corpo acima do piso do sobrado.
    Portas não são alargadas: os vãos do modelo já têm 1,25 u ou mais."""
    tris = triangulos(caminho)
    pega = lambda f: [t for n, t in tris if f(n)]
    junta = lambda L: np.concatenate(L) if L else np.zeros((0, 3, 3))
    terreo = junta(pega(lambda n: not n.startswith(('Escadas', 'Pavimento', 'Cobert'))))
    if niv and len(terreo):
        # borda de fundação ou de piso elevado (topo até 6 cm acima de um chão vizinho) não é parede: Nikos sobe nela
        chaos = [p for p in niv['pisos'] if p[5] is None]
        def sob_chao(t):
            ym = t[:, 1].max(); cx, cz = t[:, 0].mean(), t[:, 2].mean()
            return ym < .9 and any(p[4] >= ym - .06 and p[0] - .14 <= cx <= p[1] + .14 and p[2] - .14 <= cz <= p[3] + .14 for p in chaos)
        terreo = np.array([t for t in terreo if not sob_chao(t)]).reshape(-1, 3, 3)
    out = {'r': retangulos(fechar(marcar(terreo)))}
    if niv and niv.get('altos'):
        p = min(a['piso'] for a in niv['altos'])
        sup = junta(pega(lambda n: n.startswith('Pavimento')))
        out['alto'] = retangulos(fechar(marcar_faixa(sup, p + .35, p + 1.6)))
    return out, len(terreo)


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'v2':
        niveis = json.loads((AQUI / 'casas-v2' / 'niveis.json').read_text(encoding='utf-8'))
        saida = {'casas': {}, 'niveis': niveis, 'implantacao': {}}
        for g in sorted((AQUI / 'casas-v2').glob('*.glb')):
            r, nt = processa_v2(g, niveis.get(g.stem)); saida['casas'][g.stem] = r
            print(g.stem, len(r['r']), 'retângulos no térreo', len(r.get('alto', [])), 'no alto', nt, 'triângulos')
        for g in sorted((AQUI / 'pilotos').glob('implantacao-*.glb')):
            r, nt = processa_implantacao(g); saida['implantacao'][g.stem.split('-')[1]] = r
        destino = SAIDA.with_name('colisoes-v2.json')
        destino.write_text(json.dumps(saida, separators=(',', ':')), encoding='utf-8')
        print('gravado', destino, destino.stat().st_size, 'bytes'); sys.exit(0)

if __name__ == '__main__':
    saida = {'casas': {}, 'implantacao': {}}
    for g in sorted((AQUI / 'casas').glob('*.glb')):
        r, nt = processa(g)
        portas = []
        if g.stem[:3] in INTERIOR: r, portas = alargar_portas(r)
        saida['casas'][g.stem] = r
        if portas: saida.setdefault('portas', {})[g.stem] = portas
        print(g.stem, len(r), 'retângulos', nt, 'triângulos', 'portas alargadas:' if portas else '', portas or '')
    for g in sorted((AQUI / 'pilotos').glob('implantacao-*.glb')):
        r, nt = processa_implantacao(g); saida['implantacao'][g.stem.split('-')[1]] = r
        print(g.stem, len(r['r']), 'retângulos', len(r['folhas']), 'folhas', len(r['pisos']), 'pisos', nt, 'triângulos')
    SAIDA.parent.mkdir(parents=True, exist_ok=True)
    SAIDA.write_text(json.dumps(saida, separators=(',', ':')), encoding='utf-8')
    print('gravado', SAIDA, SAIDA.stat().st_size, 'bytes')
