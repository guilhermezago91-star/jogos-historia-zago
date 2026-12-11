# Confere a circulação interna da padaria a partir de fonte/medidas.json.
# Corpo de Nikos = círculo de raio 0,55 u (mesmo raio do código de colisão).
# Malha de 0,05 u; caminhos por busca em largura com 8 vizinhos.
import json, math, os, sys
from collections import deque

AQUI = os.path.dirname(os.path.abspath(__file__))
med = json.load(open(os.path.join(AQUI, 'medidas.json'), encoding='utf-8'))
R, PASSO = 0.55, 0.05
c = med['casca']
EX, EY = c['externa'][0] / 2, c['externa'][1] / 2
IX, IY = c['interna'][0] / 2, c['interna'][1] / 2
porta = c['porta']

caixas = []      # (cx, cy, hx, hy, rot)
circulos = []    # (cx, cy, r)
segmentos = []   # (x0, y0, x1, y1, meia_largura)
# paredes: norte, oeste, leste inteiras; sul com o vão da porta (peitoril de venda conta como parede)
caixas += [(0, (EY + IY) / 2, EX, (EY - IY) / 2, 0), ((-EX - IX) / 2, 0, (EX - IX) / 2, EY, 0), ((EX + IX) / 2, 0, (EX - IX) / 2, EY, 0)]
caixas += [((-EX + porta['x0']) / 2, -(EY + IY) / 2, (porta['x0'] + EX) / 2, (EY - IY) / 2, 0),
           ((porta['x1'] + EX) / 2, -(EY + IY) / 2, (EX - porta['x1']) / 2, (EY - IY) / 2, 0)]
for k in med['colisores']:
    if k['tipo'] == 'circulo':
        circulos.append((k['x'], k['y'], k['r']))
    else:
        caixas.append((k['x'], k['y'], k['sx'] / 2, k['sy'] / 2, k['rot']))
a = med['alavanca']
segmentos.append((a['pino'][0], a['pino'][1], a['ponta'][0], a['ponta'][1], 0.06))
v = c['venda']
x_toldo = [(v['x0'] - 0.45 + 0.07), (v['x1'] + 0.45 - 0.07)]
for x in x_toldo:
    circulos.append((x, -EY + 0.2 - 2.0, 0.07))   # postes do toldo (Y_TOLDO = -EIXO_Y - 2)

def dist_caixa(px, py, cx, cy, hx, hy, rot):
    co, si = math.cos(-rot), math.sin(-rot)
    lx, ly = (px - cx) * co - (py - cy) * si, (px - cx) * si + (py - cy) * co
    dx, dy = max(abs(lx) - hx, 0), max(abs(ly) - hy, 0)
    return math.hypot(dx, dy)

def dist_seg(px, py, x0, y0, x1, y1, w):
    vx, vy = x1 - x0, y1 - y0
    t = max(0, min(1, ((px - x0) * vx + (py - y0) * vy) / (vx * vx + vy * vy)))
    return math.hypot(px - x0 - t * vx, py - y0 - t * vy) - w

def folga(px, py):
    d = min(dist_caixa(px, py, *b) for b in caixas)
    d = min(d, min(math.hypot(px - x, py - y) - r for x, y, r in circulos))
    d = min(d, min(dist_seg(px, py, *s) for s in segmentos))
    return d

def livre(px, py):
    return folga(px, py) >= R

X0, X1, Y0, Y1 = -EX - 2, EX + 2, -EY - 3.5, EY + 0.5
NX, NY = int((X1 - X0) / PASSO) + 1, int((Y1 - Y0) / PASSO) + 1
idx = lambda x, y: (round((x - X0) / PASSO), round((y - Y0) / PASSO))
pos = lambda i, j: (X0 + i * PASSO, Y0 + j * PASSO)
cache = {}
def ok(i, j):
    if (i, j) not in cache:
        cache[(i, j)] = 0 <= i < NX and 0 <= j < NY and livre(*pos(i, j))
    return cache[(i, j)]

def caminho(a, b):
    s, t = idx(*a), idx(*b)
    if not ok(*s) or not ok(*t):
        return None
    ant = {s: None}; fila = deque([s])
    while fila:
        u = fila.popleft()
        if u == t:
            break
        for di in (-1, 0, 1):
            for dj in (-1, 0, 1):
                w = (u[0] + di, u[1] + dj)
                if w not in ant and ok(*w):
                    ant[w] = u; fila.append(w)
    if t not in ant:
        return None
    rota = []; u = t
    while u:
        rota.append(pos(*u)); u = ant[u]
    return rota[::-1]

res = {'raio': R, 'malha': PASSO, 'rotas': {}, 'bloqueios': {}}
inicio = tuple(med['pontos']['entrada_externa'])
for nome, p in med['pontos'].items():
    if nome == 'entrada_externa':
        continue
    rota = caminho(inicio, tuple(p))
    if rota is None:
        res['rotas'][nome] = {'alcancado': False, 'ponto': p, 'folga_no_ponto': round(folga(*p), 3)}
        continue
    comp = sum(math.dist(rota[i], rota[i + 1]) for i in range(len(rota) - 1))
    res['rotas'][nome] = {'alcancado': True, 'ponto': p, 'comprimento': round(comp, 2),
                          'folga_minima': round(min(folga(*q) for q in rota), 3), 'pontos': len(rota)}
# testes negativos: centros de obstáculos não podem receber o corpo
for k in med['colisores']:
    res['bloqueios'][k['nome']] = not livre(k['x'], k['y'])
res['bloqueios']['parede_norte'] = not livre(0, EY - 0.2)
res['bloqueios']['peitoril_de_venda'] = not livre((v['x0'] + v['x1']) / 2, -EY + 0.2)
# largura livre do eixo principal: da porta para o norte, em X do centro da porta
xs = porta['x0'] + (porta['x1'] - porta['x0']) / 2
larg = []
for y in [-IY + 0.6 + 0.1 * i for i in range(int((1.5 + IY - 0.6) / 0.1))]:
    def limite(sinal):
        x = xs
        while abs(x - xs) < 6 and folga(x, y) > 0:
            x += sinal * 0.02
        return x
    larg.append(round(limite(1) - limite(-1), 2))
res['eixo_principal'] = {'x': xs, 'largura_minima': min(larg), 'amostras': len(larg)}
res['aprovado'] = all(r['alcancado'] for r in res['rotas'].values()) and all(res['bloqueios'].values()) \
    and res['eixo_principal']['largura_minima'] >= 1.5
json.dump(res, open(os.path.join(AQUI, 'circulacao.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps({k: v for k, v in res.items() if k != 'rotas'}, ensure_ascii=False))
for n, r in res['rotas'].items():
    print(n, r)
