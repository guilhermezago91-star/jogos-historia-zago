# Confere a circulação dos banhos públicos a partir de fonte/medidas.json.
# Corpo de Nikos = círculo de raio 0,55 u; malha de 0,05 u; busca em largura com 8 vizinhos.
# Da rua até cada banheira, a fornalha, o reservatório, a cisterna e a saída da drenagem.
import json, math, os
from collections import deque

AQUI = os.path.dirname(os.path.abspath(__file__))
med = json.load(open(os.path.join(AQUI, 'medidas.json'), encoding='utf-8'))
R, PASSO = 0.55, 0.05
X0, X1, Y0, Y1 = -9.0, 9.0, -8.0, 8.0

def obstaculos(nivel):
    caixas, circ = [], []
    for k in med['colisores'][nivel]:
        if k['tipo'] == 'circulo':
            circ.append((k['x'], k['y'], k['r']))
        else:
            caixas.append((k['x'], k['y'], k['sx'] / 2, k['sy'] / 2))
    return caixas, circ

def criar_folga(nivel):
    caixas, circ = obstaculos(nivel)
    def folga(px, py):
        d = 99.0
        for cx, cy, hx, hy in caixas:
            d = min(d, math.hypot(max(abs(px - cx) - hx, 0), max(abs(py - cy) - hy, 0)))
        for cx, cy, r in circ:
            d = min(d, math.hypot(px - cx, py - cy) - r)
        return d
    return folga

def rotas(nivel, inicio, alvos, dentro=None):
    folga = criar_folga(nivel)
    NX, NY = int((X1 - X0) / PASSO) + 1, int((Y1 - Y0) / PASSO) + 1
    pos = lambda i, j: (X0 + i * PASSO, Y0 + j * PASSO)
    idx = lambda x, y: (round((x - X0) / PASSO), round((y - Y0) / PASSO))
    cache = {}
    def ok(i, j):
        if (i, j) not in cache:
            x, y = pos(i, j)
            cache[(i, j)] = 0 <= i < NX and 0 <= j < NY and folga(x, y) >= R and (dentro is None or dentro(x, y))
        return cache[(i, j)]
    s = idx(*inicio)
    ant = {s: None}; fila = deque([s])
    if ok(*s):
        while fila:
            u = fila.popleft()
            for di in (-1, 0, 1):
                for dj in (-1, 0, 1):
                    w = (u[0] + di, u[1] + dj)
                    if w not in ant and ok(*w):
                        ant[w] = u; fila.append(w)
    res = {}
    for nome, p in alvos.items():
        t = idx(*p)
        if t not in ant or not ok(*t):
            res[nome] = {'alcancado': False, 'ponto': p, 'folga_no_ponto': round(folga(*p), 3)}
            continue
        rota = []; u = t
        while u:
            rota.append(pos(*u)); u = ant[u]
        comp = sum(math.dist(rota[i], rota[i + 1]) for i in range(len(rota) - 1))
        res[nome] = {'alcancado': True, 'ponto': p, 'comprimento': round(comp, 2),
                     'folga_minima': round(min(folga(*q) for q in rota), 3)}
    return res, folga

T = dict(med['pontos']['terreo']); rua = T.pop('rua')
res_t, folga_t = rotas('terreo', rua, T)
bloq = {}
for k in med['colisores']['terreo']:
    chave = 'terreo: %s' % k['nome']
    bloq[chave] = bloq.get(chave, True) and folga_t(k['x'], k['y']) < R
out = {'raio': R, 'malha': PASSO, 'terreo': res_t, 'bloqueios_no_centro_dos_obstaculos': bloq}
out['aprovado'] = all(r['alcancado'] for r in res_t.values()) and all(bloq.values())
json.dump(out, open(os.path.join(AQUI, 'circulacao.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for n, r in res_t.items():
    print('  ', n, r)
print('bloqueios falhos:', [k for k, v in bloq.items() if not v])
print('APROVADO' if out['aprovado'] else 'REPROVADO')
