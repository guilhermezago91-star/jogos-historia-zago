# Confere a circulação da estalagem nos dois pavimentos a partir de fonte/medidas.json.
# Corpo de Nikos = círculo de raio 0,55 u; malha de 0,05 u; busca em largura com 8 vizinhos.
# Térreo: da rua até cada cômodo. Superior: do topo da escada até cada quarto de cima.
import json, math, os
from collections import deque

AQUI = os.path.dirname(os.path.abspath(__file__))
med = json.load(open(os.path.join(AQUI, 'medidas.json'), encoding='utf-8'))
R, PASSO = 0.55, 0.05
X0, X1, Y0, Y1 = -13.5, 13.5, -12.5, 9.0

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
S = dict(med['pontos']['superior']); topo = S.pop('topo_da_escada')
# no pavimento de cima só existe o tabuado: galerias, patamar e quartos
c = med['casca']
def sobre_tabuado(x, y):
    quartos_n = -11.6 <= x <= 5.8 and 3.9 <= y <= 7.6
    quartos_w = -11.6 <= x <= -7.9 and -2.0 <= y <= 3.95
    galeria_n = -7.95 <= x <= 5.8 and 2.0 <= y <= 3.95
    galeria_w = -7.95 <= x <= -6.0 and -1.95 <= y <= 2.0
    patamar = med['escada']['x0'] <= x <= 5.6 and med['escada']['y1'] <= y <= 2.0
    return quartos_n or quartos_w or galeria_n or galeria_w or patamar
res_s, folga_s = rotas('superior', topo, S, sobre_tabuado)

bloq = {}
for nivel, folga in (('terreo', folga_t), ('superior', folga_s)):
    for k in med['colisores'][nivel]:
        if k['nome'] in ('pilar', 'esteio do alpendre', 'esteio do patamar'):
            continue
        chave = '%s: %s' % (nivel, k['nome'])
        bloq[chave] = bloq.get(chave, True) and folga(k['x'], k['y']) < R
out = {'raio': R, 'malha': PASSO, 'terreo': res_t, 'superior': res_s, 'bloqueios_no_centro_dos_obstaculos': bloq}
out['aprovado'] = all(r['alcancado'] for r in list(res_t.values()) + list(res_s.values())) and all(bloq.values())
json.dump(out, open(os.path.join(AQUI, 'circulacao.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for nivel, rs in (('TÉRREO', res_t), ('SUPERIOR', res_s)):
    print(nivel)
    for n, r in rs.items():
        print('  ', n, r)
print('bloqueios falhos:', [k for k, v in bloq.items() if not v])
print('APROVADO' if out['aprovado'] else 'REPROVADO')
