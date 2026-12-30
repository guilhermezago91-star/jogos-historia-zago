# Oliveira, plátano e loureiro do Nikos 2.0 (30/12/2026). Criação original, sem material externo.
# python gerar_arvores.py  ->  ../oliveira.glb ../platano.glb ../loureiro.glb  (uma malha, um material e uma textura de 512 px cada)
# Mesmo tamanho e mesma origem das árvores do 0 A.D. que substituem, para não mudar posições nem escalas no jogo.
import json, math, struct, io, os
import numpy as np
from PIL import Image, ImageDraw
AQUI = os.path.dirname(os.path.abspath(__file__))

def uni(v): v = np.asarray(v, float); return v / (np.linalg.norm(v) + 1e-9)

# ---------- textura: casca na faixa da esquerda (1/4), dois ramos de folhas à direita (um em cima, um embaixo) ----------
def textura(e, rng):
    S, N = 4, 512; W = N * S
    casca = np.zeros((N, N // 4, 3)); yy, xx = np.mgrid[0:N, 0:N // 4]
    base = np.array(e['casca'], float)
    onda = sum(np.sin(xx * 2 * math.pi * k / (N // 4) + np.sin(yy * 2 * math.pi * j / N + f) * a) / k for k, j, f, a in [(3, 2, .3, 1.6), (7, 3, 2.1, 1.3), (13, 5, 4., 1.1)])
    if e.get('manchas'):   # plátano: placas claras que se soltam
        man = sum(np.sin(xx * 2 * math.pi * a / 128 + f + 1.4 * np.sin(yy * 2 * math.pi * 2 / N + f)) * np.sin(yy * 2 * math.pi * b / N + g + 1.2 * np.sin(xx * 2 * math.pi * 2 / 128 + g)) for a, b, f, g in [(2, 3, .4, 1.), (3, 5, 2., .3), (5, 4, 4., 2.)])
        casca = base * (1 + .05 * onda[..., None]) + np.where(man > .35, 1, 0)[..., None] * np.array([22, 21, 16]) - np.where(man < -.6, 1, 0)[..., None] * np.array([20, 20, 18])
    else: casca = base * (1 + .24 * onda[..., None])
    casca += rng.normal(0, 5, casca.shape[:2])[..., None]
    im = Image.new('RGBA', (W, W), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    def folha(p, ang, L, larg, cor, claro):
        c, s = math.cos(ang), math.sin(ang)
        if e['forma'] == 'lobada':
            r = [(0, 0), (.18, .30), (.30, .62), (.42, .34), (.62, .50), (.72, .22), (1, 0)]
        else: r = [(0, 0), (.12, .55), (.32, .95), (.55, 1), (.78, .66), (1, 0)]
        pts = [(a, b * larg) for a, b in r] + [(a, -b * larg) for a, b in r[::-1]]
        f = lambda a, b: (p[0] + (a * c - b * s) * L, p[1] + (a * s + b * c) * L)
        d.polygon([f(a, b) for a, b in pts], fill=tuple(cor) + (255,))
        d.polygon([f(a, b) for a, b in [(a, b * larg) for a, b in r] + [(1, 0), (0, 0)]], fill=tuple(claro) + (255,))
        d.line([f(.04, 0), f(.9, 0)], fill=tuple(int(q * .82) for q in cor) + (255,), width=S)
    for cel in range(2):
        x0, y0, w, h = W // 4, cel * W // 2, 3 * W // 4, W // 2
        raiz = (x0 + w * .5, y0 + h * .5); camada = []
        for t in range(e['ramos']):   # raminhos que saem do meio para todos os lados: serve de qualquer ângulo
            a = t / e['ramos'] * 2 * math.pi + rng.uniform(-.2, .2); rx, ry = w * .40, h * .40
            fim = (raiz[0] + math.cos(a) * rx * rng.uniform(.75, 1), raiz[1] + math.sin(a) * ry * rng.uniform(.75, 1))
            d.line([raiz, fim], fill=tuple(int(q * .8) for q in e['casca']) + (255,), width=3 * S)
            for k in range(e['folhas']):
                u = (k + .8) / e['folhas']; p = (raiz[0] + (fim[0] - raiz[0]) * u, raiz[1] + (fim[1] - raiz[1]) * u)
                dire = math.atan2(fim[1] - raiz[1], fim[0] - raiz[0])
                for lado in (-1, 1): camada.append((u, p, dire + lado * rng.uniform(.45, 1.1)))
            camada.append((1.05, fim, a))
        camada.sort(key=lambda q: q[0] + rng.uniform(-.25, .25))
        for u, p, a in camada:
            L = e['tam'] * S * rng.uniform(.8, 1.15)
            # fica dentro da célula
            q = (p[0] + math.cos(a) * L, p[1] + math.sin(a) * L)
            if not (x0 + 10 * S < q[0] < x0 + w - 10 * S and y0 + 8 * S < q[1] < y0 + h - 8 * S): L *= .6
            q = (p[0] + math.cos(a) * L, p[1] + math.sin(a) * L)
            if not (x0 + 6 * S < q[0] < x0 + w - 6 * S and y0 + 5 * S < q[1] < y0 + h - 5 * S): continue
            k = rng.uniform(.78, 1.12) * (.72 + .3 * min(1, u)); cor = np.array(e['cores'][rng.integers(len(e['cores']))]) * k
            folha(p, a, L, e['larg'], [int(min(255, z)) for z in cor], [int(min(255, z * 1.16)) for z in cor])
    im = im.resize((N, N), Image.LANCZOS); a = np.asarray(im).astype(float)
    # a cor das folhas se espalha para baixo do transparente: sem borda escura no recorte
    rgb, al = a[..., :3].copy(), a[..., 3]; cheio = al > 200; med = rgb[cheio].mean(0); ench = np.where(cheio[..., None], rgb, 0); peso = cheio.astype(float)
    for r in (2, 5, 12):
        def b(z):
            for eixo in (0, 1): z = sum(np.roll(z, d, eixo) for d in range(-r, r + 1)) / (2 * r + 1)
            return z
        pb = b(peso); m = (~cheio) & (peso < .5) & (pb > .02)
        for c in range(3): ench[..., c][m] = b(ench[..., c])[m] / pb[m]
        peso[m] = 1
    ench[peso < .5] = med
    sai = np.dstack([ench, al]); sai[:, :N // 4, :3] = casca; sai[:, :N // 4, 3] = 255
    # guarda entre a casca e as folhas
    im = Image.fromarray(np.clip(sai, 0, 255).astype('uint8'), 'RGBA'); b = io.BytesIO(); im.save(b, 'PNG', optimize=True); return b.getvalue()

# ---------- malha ----------
class Malha:
    def __init__(s): s.p, s.n, s.u, s.c, s.i = [], [], [], [], []
    def tubo(s, pts, raios, lados, vrep, torce=0., tom=1.):
        pts = np.array(pts, float); ini = len(s.p); ant = None
        for k, P in enumerate(pts):
            t = uni(pts[min(k + 1, len(pts) - 1)] - pts[max(k - 1, 0)]); a = uni(np.cross(t, [0, 0, 1] if abs(t[2]) < .9 else [1, 0, 0]) if ant is None else ant - t * np.dot(ant, t)); ant = a; b = np.cross(t, a)
            for l in range(lados + 1):
                w = l / lados * 2 * math.pi + torce * k; nerv = 1 + (.16 * math.cos(3 * w + k) if raios[0] > .5 else 0) * (1 - k / len(pts))
                v = a * math.cos(w) + b * math.sin(w)
                s.p.append(P + v * raios[k] * nerv); s.n.append(v); s.u.append([.01 + .22 * l / lados, (k / (len(pts) - 1) * vrep) % 1.0001]); s.c.append([tom * (.72 + .28 * min(1, k / 2))] * 3)
        for k in range(len(pts) - 1):
            for l in range(lados):
                q = ini + k * (lados + 1) + l; s.i += [q, q + 1, q + lados + 1, q + 1, q + lados + 2, q + lados + 1]
    def cartao(s, C, dx, dy, cel, centro, tom):
        ini = len(s.p); u0, u1, v0, v1 = .262, .995, cel * .5 + .006, cel * .5 + .494
        for a, b, u, v in [(-1, -1, u0, v1), (1, -1, u1, v1), (1, 1, u1, v0), (-1, 1, u0, v0)]:
            P = C + dx * a + dy * b; s.p.append(P); n = uni(uni(P - centro) + np.array([0, .45, 0])); s.n.append(n); s.u.append([u, v]); s.c.append([tom] * 3)
        s.i += [ini, ini + 1, ini + 2, ini, ini + 2, ini + 3]

def arvore(e, rng):
    M = Malha(); H, R = e['alt'], e['raio']; tufos = []
    if e.get('tronco'):
        hT, rT = e['tronco'] * H, e['grosso']; q = e['torto']; P = [np.array([0, -.25, 0.])]
        for k in range(1, 6): P.append(np.array([math.sin(k * 1.3 + 1) * q * k / 5, hT * k / 5, math.cos(k * 1.7) * q * k / 5 - q * .2]))
        M.tubo(P, [rT * z for z in (1.45, 1.05, .86, .78, .76, .7)], 9, 1, .22 if q > .5 else .03)
        topo = P[-1]
        for g in range(e['galhos']):
            a = g / e['galhos'] * 2 * math.pi + rng.uniform(-.25, .25); al = rng.uniform(max(.62, e.get('baixo', 0)), .84) * H; di = rng.uniform(.42, .62) * R
            fim = np.array([math.cos(a) * di, al, math.sin(a) * di]); meio = topo * .5 + fim * .5 + np.array([math.cos(a) * di * .18, -H * .045, math.sin(a) * di * .18])
            M.tubo([topo - [0, rT * .5, 0], meio, fim], [rT * .52, rT * .32, rT * .13], 5, .8, tom=.86); tufos.append(fim)
            for z in range(2):
                b = a + (z - .5) * 1.25 + rng.uniform(-.2, .2); f2 = np.array([math.cos(b) * R * .72, rng.uniform(*((e['baixo'], .80) if 'baixo' in e else (.55, .72))) * H, math.sin(b) * R * .72])
                M.tubo([meio, (meio + f2) / 2 + [0, H * .03, 0], f2], [rT * .24, rT * .16, rT * .06], 4, .6, tom=.8); tufos.append(f2)
        tufos.append(np.array([0, H * .84, 0]))
    else:
        for g in range(e['galhos']): a = g * 2.4; f = np.array([math.cos(a) * R * .45, H * (.34 if g % 2 else .62), math.sin(a) * R * .45]); M.tubo([[0, -.02, 0], f * .5, f], [.035, .025, .012], 4, .5, tom=.8); tufos.append(f)
        tufos.append(np.array([0, H * .72, 0]))
    base = min(t[1] for t in tufos); meioC = np.array([0, base * .8 + H * .1, 0])
    for t in tufos:
        rr = e['tufo'] * rng.uniform(.88, 1.12)
        for k in range(e['cartoes']):
            y = 1 - 2 * (k + .5) / e['cartoes']; w = k * 2.39996 + rng.uniform(-.3, .3); r = math.sqrt(1 - y * y); v = np.array([math.cos(w) * r, y * .72, math.sin(w) * r])
            C = t + v * rr * .62; n = uni(v + rng.normal(0, .42, 3)); dx = uni(np.cross(n, [0, 1, 0.01])); dy = np.cross(dx, n); g = rng.uniform(0, math.pi); dx, dy = dx * math.cos(g) + dy * math.sin(g), dy * math.cos(g) - dx * math.sin(g)
            L = rr * e['folhagem'] * rng.uniform(.85, 1.15)
            fora = np.linalg.norm((C - meioC) / [R, H * .5, R]); tom = np.clip(.50 + .34 * fora + .22 * (C[1] - base) / (H - base + .01) + .10 * v[1], .46, 1.)
            M.cartao(C, dx * L * 1.2, dy * L * .8, int(rng.integers(2)), t * .55 + meioC * .45, tom)
    p = np.array(M.p); folhas = p
    k = np.array([R / max(np.abs(p[:, 0]).max(), .01), H / p[:, 1].max(), R / max(np.abs(p[:, 2]).max(), .01)]); p = p * k; p[:, 1] = np.maximum(p[:, 1], 0)
    return p.astype('<f4'), np.array(M.n, '<f4'), np.array(M.u, '<f4'), np.clip(np.array(M.c), 0, 1).astype('<f4'), np.array(M.i, '<u2')

def glb(nome, malha, png):
    p, n, u, c, i = malha; blobs = [p.tobytes(), n.tobytes(), u.tobytes(), c.tobytes(), i.tobytes(), png]; b = b''; vs = []
    for k, q in enumerate(blobs):
        vs.append({'buffer': 0, 'byteOffset': len(b), 'byteLength': len(q), **({'target': 34963 if k == 4 else 34962} if k < 5 else {})}); b += q + b'\0' * (-len(q) % 4)
    A = lambda v, t, cnt, ct=5126, **x: {'bufferView': v, 'componentType': ct, 'count': cnt, 'type': t, **x}
    j = {'asset': {'version': '2.0', 'generator': 'gerar_arvores.py (Nikos 2.0)'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'name': nome, 'mesh': 0}],
         'meshes': [{'name': nome, 'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2, 'COLOR_0': 3}, 'indices': 4, 'material': 0}]}],
         'materials': [{'name': nome, 'alphaMode': 'MASK', 'alphaCutoff': .4, 'doubleSided': True, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': .95}}],
         'textures': [{'source': 0, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}], 'images': [{'name': nome, 'mimeType': 'image/png', 'bufferView': 5}],
         'accessors': [A(0, 'VEC3', len(p), min=p.min(0).tolist(), max=p.max(0).tolist()), A(1, 'VEC3', len(n)), A(2, 'VEC2', len(u)), A(3, 'VEC3', len(c)), A(4, 'SCALAR', len(i), 5123)], 'bufferViews': vs, 'buffers': [{'byteLength': len(b)}]}
    J = json.dumps(j, ensure_ascii=False, separators=(',', ':')).encode(); J += b' ' * (-len(J) % 4)
    with open(os.path.join(AQUI, '..', nome + '.glb'), 'wb') as f: f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(J) + len(b)) + struct.pack('<II', len(J), 0x4E4F534A) + J + struct.pack('<II', len(b), 0x004E4942) + b)
    print(nome, 'triângulos', len(i) // 3, 'KB', (28 + len(J) + len(b)) // 1024)

ESPECIES = {
    'oliveira': dict(sem=7, alt=13.57, raio=6.6, tronco=.30, grosso=1.0, torto=1.0, galhos=4, tufo=2.5, cartoes=16, folhagem=.86, casca=(124, 110, 92), forma='oval', ramos=11, folhas=6, tam=46, larg=.15, cores=[(126, 146, 94), (146, 162, 116), (108, 128, 80), (172, 184, 150)]),
    'platano': dict(sem=12, alt=15.44, raio=9.1, tronco=.36, grosso=.72, torto=.25, galhos=5, tufo=3.3, cartoes=16, folhagem=.82, casca=(158, 148, 124), manchas=True, forma='lobada', ramos=11, folhas=6, tam=40, larg=.80, cores=[(118, 150, 74), (134, 164, 88), (102, 134, 64), (150, 172, 98)]),
    'loureiro': dict(sem=5, alt=1.0, raio=.62, galhos=8, tufo=.30, cartoes=12, folhagem=.80, casca=(96, 82, 62), forma='oval', ramos=9, folhas=5, tam=50, larg=.24, cores=[(74, 104, 54), (88, 118, 62), (62, 90, 46), (104, 130, 74)]),
}
# plátano da Ágora: tronco alto, com a copa acima da câmera do jogo
ESPECIES['platano-alto'] = {**ESPECIES['platano'], 'sem': 21, 'alt': 10.4, 'raio': 3.9, 'tronco': .56, 'grosso': .36, 'torto': .18, 'baixo': .74, 'tufo': 1.75}

if __name__ == '__main__':
    for nome, e in ESPECIES.items():
        rng = np.random.default_rng(e['sem']); png = textura(e, rng); glb(nome, arvore(e, rng), png)
