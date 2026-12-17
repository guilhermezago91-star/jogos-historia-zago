# Propileus (Níkos 2.0), tamanho maior escolhido pelo professor (D-103). Aqui é só o que se vê; colisões e pisos
# ficam em js/mundo/acropole-propileu.js (mudou medida aqui, mude lá).
# Forma: alas avançando para oeste como na maquete do Museu da Acrópole; o resto pela prancha do professor
# (docs/referencia/propileus/LEIA-ME.md). Coordenadas do jogo: x leste, z sul, y altura. Blender: X = x, Y = -z, Z = y.
# Coluna dórica: modelo já aprovado do acervo (modelos/jogo/objetos/doric-column.glb).
# Rodar: blender --background --factory-startup --python docs/modelagem/propileu.py -- [pasta das vistas]
import bpy, json, math, os, random, sys
from mathutils import Matrix, Vector

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')).replace('\\', '/')
VISTAS = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else None
REL = json.load(open(RAIZ + '/docs/modelagem/relevo-acropole.json'))
Y0 = 24.0                      # piso do platô
ZC = 77.0                      # eixo da passagem

def chao(x, z):
    i = min(max(x - REL['x0'], 0), REL['nx'] - 1.001); j = min(max(z - REL['z0'], 0), REL['nz'] - 1.001)
    a, b = int(i), int(j); f, g = i - a, j - b
    h = lambda p, q: REL['altura'][q * REL['nx'] + p]
    return (h(a, b) * (1 - f) + h(a + 1, b) * f) * (1 - g) + (h(a, b + 1) * (1 - f) + h(a + 1, b + 1) * f) * g
def anda(x, z):
    return REL['andavel'][round(z - REL['z0']) * REL['nx'] + round(x - REL['x0'])] == '1'

def cor(h):    # o jogo (r128) usa o número da cor como está, sem converter: grava o hex direto, para bater com os outros prédios
    return [((h >> s) & 255) / 255 for s in (16, 8, 0)]
MARMORE, MARMORE2, PAREDE, TELHA, ELEUSIS, AZUL, OURO, PISO, BASE, SOMBRA = 0xe0d7bf, 0xd3c8ae, 0xc8bc9f, 0xc6bea9, 0x74716a, 0x24468f, 0xd9a93c, 0xc3b89d, 0xaea187, 0x8a816d
ESCURECER = lambda hexa, k: sum(round(((hexa >> s) & 255) * k) << s for s in (16, 8, 0))

class Malha:
    def __init__(self): self.v, self.f, self.c = [], [], []
    def face(self, pts, hexa):
        n = len(self.v); self.v += [(x, -z, y) for x, y, z in pts]; self.f.append(list(range(n, n + len(pts)))); self.c.append(cor(hexa))
    def sombrear(self, x0, x1, y1, z0, z1, k):     # o que está debaixo do telhado fica um pouco mais escuro (o jogo não faz sombra ali)
        for i, f in enumerate(self.f):
            x, y, z = (sum(self.v[j][e] for j in f) / len(f) for e in (0, 2, 1))
            if x0 < x < x1 and y < y1 and z0 < -z < z1: self.c[i] = [c * k for c in self.c[i]]
    def caixa(self, x0, x1, y0, y1, z0, z1, hexa):
        if x1 - x0 < .001 or y1 - y0 < .001 or z1 - z0 < .001: return
        p = lambda i, j, k: ((x0, x1)[i], (y0, y1)[j], (z0, z1)[k])
        for q in ([(0,0,0),(0,0,1),(0,1,1),(0,1,0)], [(1,0,0),(1,1,0),(1,1,1),(1,0,1)], [(0,0,0),(1,0,0),(1,0,1),(0,0,1)],
                  [(0,1,0),(0,1,1),(1,1,1),(1,1,0)], [(0,0,0),(0,1,0),(1,1,0),(1,0,0)], [(0,0,1),(1,0,1),(1,1,1),(0,1,1)]):
            self.face([p(*t) for t in q], ESCURECER(hexa, .68) if all(t[1] == 0 for t in q) else hexa)
    def objeto(self, nome, mat):
        me = bpy.data.meshes.new(nome); me.from_pydata(self.v, [], self.f); me.update()
        at = me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER'); k = 0
        for poly in me.polygons:
            for _ in range(poly.loop_total): at.data[k].color = (*self.c[poly.index], 1); k += 1
        me.color_attributes.active_color = at; me.materials.append(mat)
        o = bpy.data.objects.new(nome, me); bpy.context.collection.objects.link(o); return o

def tom(hexa, r, d=7):         # variação leve de bloco para bloco
    k = r.randint(-d, d)
    return sum(min(255, max(0, ((hexa >> s) & 255) + k)) << s for s in (16, 8, 0))

def muro(M, r, eixo, a0, a1, fixo, esp, y0, y1, vaos=(), hexa=PAREDE):
    """Parede de blocos. eixo 'x': corre em x, na posição z = fixo. eixo 'z': corre em z, em x = fixo. vaos: (centro, largura, altura)."""
    fiada = .52; n = max(1, round((y1 - y0) / fiada)); fiada = (y1 - y0) / n
    for i in range(n):
        ya, yb = y0 + i * fiada, y0 + (i + 1) * fiada
        cortes = [(c - w / 2, c + w / 2) for c, w, h in vaos if ya < y0 + h - .05]
        a, alterna = a0, (i % 2) * .65
        while a < a1 - .01:
            b = min(a1, a + (alterna or 1.3)); alterna = 0
            pedacos = [(a, b)]
            for ca, cb in cortes:
                pedacos = [q for p0, p1 in pedacos for q in ((p0, min(p1, ca)), (max(p0, cb), p1)) if q[1] - q[0] > .03]
            h = tom(ELEUSIS if i == 0 and hexa == PAREDE else hexa, r, 11)
            for p0, p1 in pedacos:
                if eixo == 'x': M.caixa(p0, p1 - .015, ya, yb - .015, fixo - esp / 2, fixo + esp / 2, h)
                else: M.caixa(fixo - esp / 2, fixo + esp / 2, ya, yb - .015, p0, p1 - .015, h)
            a = b
    for c, w, h in vaos:       # batente e verga
        for s in (-1, 1):
            q = c + s * (w / 2 + .06)
            if eixo == 'z': M.caixa(fixo - esp / 2 - .06, fixo + esp / 2 + .06, y0, y0 + h, q - .08, q + .08, MARMORE)
            else: M.caixa(q - .08, q + .08, y0, y0 + h, fixo - esp / 2 - .06, fixo + esp / 2 + .06, MARMORE)
        if eixo == 'z': M.caixa(fixo - esp / 2 - .1, fixo + esp / 2 + .1, y0 + h, y0 + h + .28, c - w / 2 - .2, c + w / 2 + .2, MARMORE)
        else: M.caixa(c - w / 2 - .2, c + w / 2 + .2, y0 + h, y0 + h + .28, fixo - esp / 2 - .1, fixo + esp / 2 + .1, MARMORE)

_dorica = None
def dorica():                  # malha do acervo, normalizada: altura 1, raio 1 na base do fuste
    global _dorica
    if _dorica: return _dorica
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=RAIZ + '/modelos/jogo/objetos/doric-column.glb')
    novos = [o for o in bpy.data.objects if o not in antes]
    faces = []
    for o in novos:
        if o.type != 'MESH': continue
        bpy.context.view_layer.objects.active = o      # a peça do acervo é vista de perto; aqui são 18, então vai reduzida
        m = o.modifiers.new('leve', 'DECIMATE'); m.ratio = .22; bpy.ops.object.modifier_apply(modifier=m.name)
        for p in o.data.polygons: faces.append([o.matrix_world @ o.data.vertices[i].co for i in p.vertices])
    for o in novos: bpy.data.objects.remove(o)
    todos = [v for f in faces for v in f]
    z0, z1 = min(v.z for v in todos), max(v.z for v in todos)
    cx = (min(v.x for v in todos) + max(v.x for v in todos)) / 2; cy = (min(v.y for v in todos) + max(v.y for v in todos)) / 2
    base = [v for v in todos if z0 + (z1 - z0) * .15 < v.z < z0 + (z1 - z0) * .4] or todos
    raio = max(math.hypot(v.x - cx, v.y - cy) for v in base)
    _dorica = [[((v.x - cx) / raio, (v.z - z0) / (z1 - z0), (v.y - cy) / raio) for v in f] for f in faces]
    print('coluna do acervo: %d faces, altura/raio %.2f' % (len(faces), (z1 - z0) / raio))
    return _dorica

def coluna_dorica(M, x, y, z, h, raio):
    for f in dorica(): M.face([(x + a * raio, y + b * h, z - c * raio) for a, b, c in f], MARMORE)

def coluna_jonica(M, x, y, z, h, raio):
    M.caixa(x - raio * 1.35, x + raio * 1.35, y, y + .16, z - raio * 1.35, z + raio * 1.35, MARMORE2)
    n = 12
    anel = lambda rr, yy: [(x + rr * math.cos(2 * math.pi * i / n), yy, z + rr * math.sin(2 * math.pi * i / n)) for i in range(n)]
    a, b = anel(raio, y + .16), anel(raio * .84, y + h - .34)
    for i in range(n): M.face([a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]], MARMORE if i % 2 else MARMORE2)
    M.caixa(x - raio * 1.5, x + raio * 1.5, y + h - .2, y + h, z - raio * 1.2, z + raio * 1.2, MARMORE)
    for s in (-1, 1):          # volutas
        xc = x + s * raio * 1.35
        M.caixa(xc - raio * .42, xc + raio * .42, y + h - .48, y + h - .18, z - raio * 1.15, z + raio * 1.15, MARMORE)
        for t in (-1, 1): M.caixa(xc - raio * .16, xc + raio * .16, y + h - .4, y + h - .26, z + t * raio * 1.16 - .02, z + t * raio * 1.16 + .02, AZUL)

def entablamento(M, x0, x1, z0, z1, y, alt, faces):
    """Arquitrave lisa, friso dórico (tríglifos; métopas lisas) e cornija. faces: 'o', 'l', 'n', 's'."""
    a, f = alt * .4, alt * .4
    M.caixa(x0, x1, y, y + a, z0, z1, MARMORE)
    M.caixa(x0 + .06, x1 - .06, y + a, y + a + f, z0 + .06, z1 - .06, MARMORE2)
    M.caixa(x0 - .02, x1 + .02, y + a - .05, y + a, z0 - .02, z1 + .02, SOMBRA)            # linhas de sombra: no alto da arquitrave
    M.caixa(x0 - .04, x1 + .04, y + a + f - .08, y + a + f, z0 - .04, z1 + .04, SOMBRA)     # e debaixo da cornija
    M.caixa(x0 - .22, x1 + .22, y + a + f, y + alt, z0 - .22, z1 + .22, MARMORE)
    passo = alt * .85
    for lado in faces:
        ini, fim = (z0, z1) if lado in 'ol' else (x0, x1)
        n = max(2, round((fim - ini) / passo))
        for i in range(n + 1):
            q = ini + .14 + (fim - ini - .28) * i / n
            for k in (-.085, 0, .085):
                if lado in 'ol':
                    xf = x0 if lado == 'o' else x1
                    M.caixa(xf - .09, xf + .09, y + a, y + a + f, q + k - .03, q + k + .03, MARMORE)
                else:
                    zf = z0 if lado == 'n' else z1
                    M.caixa(q + k - .03, q + k + .03, y + a, y + a + f, zf - .09, zf + .09, MARMORE)

def duas_aguas(M, T, x0, x1, z0, z1, y, h, frontoes=(True, True)):
    """Telhado de mármore com cumeeira leste-oeste; frontões lisos nas pontas."""
    zm = (z0 + z1) / 2; e = .3
    T.face([(x0 - e, y, z0 - e), (x0 - e, y + h, zm), (x1 + e, y + h, zm), (x1 + e, y, z0 - e)], TELHA)
    T.face([(x0 - e, y + h, zm), (x0 - e, y, z1 + e), (x1 + e, y, z1 + e), (x1 + e, y + h, zm)], TELHA)
    n = int((x1 - x0) / .55)
    for i in range(n + 1):     # fileiras de telhas
        x = x0 + (x1 - x0) * i / max(n, 1)
        for za in (z0 - e, z1 + e):
            T.face([(x - .06, y + .02, za), (x - .06, y + h + .07, zm), (x + .06, y + h + .07, zm), (x + .06, y + .02, za)][::1 if za < zm else -1], MARMORE)
    T.caixa(x0 - e, x1 + e, y + h - .02, y + h + .16, zm - .14, zm + .14, MARMORE)
    for x, tem, s in ((x0, frontoes[0], -1), (x1, frontoes[1], 1)):
        if not tem: continue
        tri = [(x, y, z0), (x, y, z1), (x, y + h - .08, zm)]
        M.face(tri if s < 0 else tri[::-1], MARMORE2)
        for za, zb in ((z0 - e, zm), (z1 + e, zm)):     # moldura inclinada
            q = [(x + s * .18, y - .02, za), (x + s * .18, y + h, zb), (x + s * .18, y + h + .2, zb), (x + s * .18, y + .2, za)]
            M.face(q, MARMORE); M.face(q[::-1], MARMORE)

def acroterio(T, x, y, z, s):          # palmeta de mármore nas pontas do frontão
    T.caixa(x - .2 * s, x + .2 * s, y, y + .22 * s, z - .24 * s, z + .24 * s, MARMORE2)
    base = y + .22 * s
    for k, comp in zip((-2, -1, 0, 1, 2), (.55, .75, .95, .75, .55)):
        a = k * .42; dz, dy = math.sin(a) * comp * s, math.cos(a) * comp * s
        lz, ly = math.cos(a) * .09 * s, -math.sin(a) * .09 * s
        for xx in (x - .07 * s, x + .07 * s):
            q = [(xx, base, z - .06 * s), (xx, base + dy * .75 + ly, z + dz * .75 + lz), (xx, base + dy, z + dz), (xx, base + dy * .75 - ly, z + dz * .75 - lz), (xx, base, z + .06 * s)]
            T.face(q, MARMORE); T.face(q[::-1], MARMORE)

def quatro_aguas(T, x0, x1, z0, z1, y, h):
    e = .3; x0, x1, z0, z1 = x0 - e, x1 + e, z0 - e, z1 + e
    d = min(x1 - x0, z1 - z0) / 2
    if x1 - x0 >= z1 - z0: c0, c1 = (x0 + d, y + h, (z0 + z1) / 2), (x1 - d, y + h, (z0 + z1) / 2)
    else: c0, c1 = ((x0 + x1) / 2, y + h, z0 + d), ((x0 + x1) / 2, y + h, z1 - d)
    a, b, c, dd = (x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)
    lados = [[a, c0, c1, b], [b, c1, c], [c, c1, c0, dd], [dd, c0, a]] if x1 - x0 >= z1 - z0 else [[a, c0, b], [b, c0, c1, c], [c, c1, dd], [dd, c1, c0, a]]
    for k, p in enumerate(lados): T.face(p, TELHA if k % 2 else tom(TELHA, random.Random(k), 8))
    for p, q in ((a, c0), (b, c0 if x1 - x0 < z1 - z0 else c1), (c, c1), (dd, c1 if x1 - x0 < z1 - z0 else c0), (c0, c1)):
        va, vb = Vector(p), Vector(q); d = vb - va
        if d.length < .05: continue
        l = d.cross(Vector((0, 1, 0))); l = l.normalized() * .12 if l.length > .001 else Vector((.12, 0, 0)); alto = Vector((0, .1, 0))
        T.face([va + l + alto, vb + l + alto, vb - l + alto, va - l + alto], MARMORE)
        for k in (l, -l): T.face([va + k, vb + k, vb + k + alto, va + k + alto][::1 if k == l else -1], MARMORE)

def propileu(nome, P):
    r = random.Random(7)
    M, T = Malha(), Malha()
    xo, xw, xd, xe, meia, H, R = P['xo'], P['xw'], P['xd'], P['xe'], P['meia'], P['H'], P['R']
    ent = H * .26
    s = (meia - .25 - R) / 2.75; g = 1.5 * s                     # vão do meio mais largo
    eixos = [ZC + k * (g / 2 + i * s) for i in range(3) for k in (-1, 1)]
    vao = g - 2 * R

    # base: embasamento até o chão, piso e degraus (a passagem do meio fica no nível de hoje)
    M.caixa(xw - .6, xe + .7, Y0 - 6, Y0 - .06, ZC - meia - .4, ZC + meia + .4, BASE)
    for xa in range(int((xw - .6) * 2), int((xe + .6) * 2)):
        x = xa / 2; k = 0; z = ZC - meia
        while z < ZC + meia - .01:
            M.caixa(x, min(x + .48, xe + .6), Y0 - .08, Y0 + (.015 if (xa + k) % 2 else .02), z, min(z + .98, ZC + meia), tom(PISO, r, 9))
            z += 1.0; k += 1
    for za, zb in ((ZC - meia - .4, ZC - g / 2 + R * .6), (ZC + g / 2 - R * .6, ZC + meia + .4)):   # crepidoma
        for i, d in enumerate((.9, .6, .3)):
            M.caixa(xw - d - R, xw + R + .2, Y0 - .1, Y0 + .16 * (i + 1) - .0, za, zb, MARMORE2 if i % 2 else MARMORE)
            M.caixa(xe - R - .2, xe + d + R, Y0 - .1, Y0 + .16 * (i + 1), za, zb, MARMORE2 if i % 2 else MARMORE)
    base = Y0 + .48
    # escada diante da fachada, dos dois lados da rampa do meio (nunca mais alta que o chão onde Nikos pisa)
    for i in range(7):
        xa, xb = xw - R - 1.3 - i * .45, xw - R - .85 - i * .45
        z = ZC - meia
        while z < ZC + meia - .01:
            zb = min(z + .9, ZC + meia)
            if zb <= ZC - g / 2 or z >= ZC + g / 2:
                pts = [(x, q) for x in (xa, xb) for q in (z, zb)]
                topo = min(Y0 - .2 * i + .015, min(chao(*p) for p in pts) + .1)
                M.caixa(xa, xb, Y0 - 6, topo, z, zb, tom(MARMORE2, r, 8))
            z = zb

    # rampa do meio: lajes assentadas no chão, com as juntas atravessadas, dos degraus até entrar no prédio
    x = xw - R - .9
    while x < xe + R + .8:
        xb = min(x + .55, xe + R + .8)
        for za, zb in ((ZC - g / 2 + R * .6, ZC), (ZC, ZC + g / 2 - R * .6)):
            M.face([(x, chao(x, za) + .1, za), (x, chao(x, zb) + .1, zb), (xb - .06, chao(xb, zb) + .1, zb), (xb - .06, chao(xb, za) + .1, za)], tom(BASE, r, 12))
        x += .55
    # colunas dóricas: 6 na frente, 6 no fundo
    for z in eixos:
        coluna_dorica(M, xw, base, z, H, R)
        coluna_dorica(M, xe, base, z, H, R)
    # paredes dos lados (antas) e parede das 5 portas
    topo = base + H
    for z in (ZC - meia + .25, ZC + meia - .25):
        muro(M, r, 'x', xw + 1.3, xe - 1.3, z, .5, Y0, topo)
    portas = [(ZC, vao, H * .8)]
    for k in (-1, 1):
        portas += [(ZC + k * (g / 2 + s * .5), s * .55, H * .6), (ZC + k * (g / 2 + s * 1.5), s * .4, H * .45)]
    muro(M, r, 'z', ZC - meia + .5, ZC + meia - .5, xd, .55, Y0, topo, portas)
    # lados do salão mais altos que a passagem do meio (prancha, interior), com um degrau para subir
    borda = g / 2 - R * .6
    for k in (-1, 1):
        for xa, xb in ((xw + R + .2, xd - .28), (xd + .28, xe - R - .2)):
            za, zb = sorted((ZC + k * borda, ZC + k * (meia - .5)))
            M.caixa(xa, xb, Y0 - .1, base - .02, za, zb, MARMORE2)
            x = xa
            while x < xb - .01:
                z = za
                while z < zb - .01:
                    M.caixa(x, min(x + 1.0, xb) - .02, base - .03, base, z, min(z + 1.0, zb) - .02, tom(PISO, r, 9)); z += 1.0
                x += 1.0
            za, zb = sorted((ZC + k * (borda - .26), ZC + k * borda))
            M.caixa(xa, xb, Y0 - .1, Y0 + .24, za, zb, MARMORE)
    # colunas jônicas: 3 de cada lado da passagem, entre a fachada e a parede das portas
    for i in range(3):
        x = xw + 1.2 + (xd - .9 - xw - 1.2) * i / 2
        for k in (-1, 1):
            z = ZC + k * (g / 2 + .05)
            coluna_jonica(M, x, base, z, topo - base, R * .62)

    # entablamentos, teto de caixotões e telhados (o de trás mais alto, como na maquete)
    z0, z1 = ZC - meia, ZC + meia
    for xa, xb, extra, lados in ((xw - R - .1, xd + .3, 0, 'ons'), (xd + .3, xe + R + .1, .55, 'lns')):
        y = topo + extra
        if extra: M.caixa(xa, xb, topo, y, z0, z1, MARMORE2)
        entablamento(M, xa, xb, z0, z1, y, ent, lados)
        duas_aguas(M, T, xa, xb, z0, z1, y + ent, meia * .34)
        ponta = xa - .12 if lados[0] == 'o' else xb + .12      # enfeites nas três pontas do frontão de fora
        for za, dy, tam in ((z0 - .18, .18, 1.0), (z1 + .18, .18, 1.0), ((z0 + z1) / 2, meia * .34 + .14, 1.3)):
            acroterio(T, ponta, y + ent + dy, za, tam)
    # forro azul com estrelas
    x = xw + .2
    while x < xe - .3:
        z = z0 + .5
        while z < z1 - .6:
            T.caixa(x, x + .7, topo - .03, topo + .02, z, z + .7, AZUL)
            T.caixa(x + .3, x + .4, topo - .05, topo - .03, z + .2, z + .5, OURO); T.caixa(x + .2, x + .5, topo - .05, topo - .03, z + .3, z + .4, OURO)
            z += .95
        x += .95
    for x in [xw + .1 + i * .95 for i in range(int((xe - xw) / .95) + 1)]:
        T.caixa(x, x + .12, topo - .04, topo + .1, z0 + .3, z1 - .3, MARMORE2)

    # alas: avançam para oeste, uma virada para a outra
    Ha = H * .68; ea = Ha * .26
    for lado, larg, x_ini in ((-1, P['ala_n'], xo), (1, P['ala_s'], P['xo_s'])):
        dentro = ZC + lado * meia; fora = ZC + lado * (meia + larg)
        za, zb = min(dentro, fora), max(dentro, fora)
        x_fim = xw + 1.6
        fundo_portico = dentro + lado * min(1.25, larg * .42)
        M.caixa(x_ini - .3, x_fim + .1, Y0 - 6, Y0, za - .1, zb + .1, BASE)
        for i, d in enumerate((.3, .15)): M.caixa(x_ini - d, x_fim, Y0, Y0 + .16 * (i + 1), za - d, zb + d, MARMORE2 if i else MARMORE)
        piso = Y0 + .32; alto = piso + Ha
        porta = x_ini + (xw - x_ini) * .5
        muro(M, r, 'x', x_ini, xw - R, fundo_portico, .4, piso, alto,
             [(porta, 1.0, Ha * .66), (porta - 1.25, .55, Ha * .5), (porta + 1.25, .55, Ha * .5)] if xw - x_ini > 3.6 else [(porta, .8, Ha * .62)])
        muro(M, r, 'x', x_ini, x_fim, fora - lado * .25, .5, piso, alto)                 # parede de fora
        ya, yb = sorted((fundo_portico, fora - lado * .5))
        if yb - ya > .2: muro(M, r, 'z', ya, yb, x_ini + .25, .5, piso, alto)            # parede oeste
        muro(M, r, 'x', x_ini, x_ini + .7, dentro + lado * .2, .4, piso, alto)           # anta da ponta
        muro(M, r, 'x', xw - R, x_fim, dentro + lado * .2, .4, piso, topo)
        ra = min(.34, R * .62)
        ca, cb = x_ini + .7, xw - R
        for i in range(3):
            coluna_dorica(M, ca + (cb - ca) * (i + .5) / 3, piso, dentro + lado * (ra + .05), Ha, ra)
        entablamento(M, x_ini, x_fim, za, zb, alto, ea, 'ons')
        quatro_aguas(T, x_ini, x_fim, za, zb, alto + ea, min(1.3, larg * .3))

    M.sombrear(xw + .7, xe - .7, Y0 + H + .3, ZC - meia + .1, ZC + meia - .1, .84)
    mat = bpy.data.materials.new('pedra'); mat.use_nodes = True
    nt = mat.node_tree; bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); bsdf.inputs['Roughness'].default_value = .9
    vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Color'; nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color'])
    return M.objeto('Propileu', mat), T.objeto('Telhado', mat)

import ast
import numpy as np
_fonte = open(RAIZ + '/docs/modelagem/acropole-montanha.py', encoding='utf-8').read()
exec(compile(ast.Module([n for n in ast.parse(_fonte).body if isinstance(n, ast.FunctionDef) and n.name == 'aliviar'], []), 'aliviar', 'exec'))

MEDIDAS = dict(xo=17.6, xo_s=20.6, xw=22.4, xd=27.6, xe=31.6, meia=6.6, ala_n=6.2, ala_s=2.9, H=7.0, R=.60)

def vistas(pasta, nome):
    cena = bpy.context.scene
    cena.render.engine = 'BLENDER_WORKBENCH'
    cena.display.shading.light = 'STUDIO'; cena.display.shading.color_type = 'VERTEX'; cena.display.shading.show_cavity = True
    cena.render.resolution_x, cena.render.resolution_y = 900, 600
    cam = bpy.data.cameras.new('cam'); o = bpy.data.objects.new('cam', cam); cena.collection.objects.link(o); cena.camera = o
    alvo = Vector((25, -ZC, Y0 + 3))
    for vista, pos in (('oeste', (-6, -ZC, Y0 + 9)), ('sudoeste', (4, -(ZC + 21), Y0 + 17)), ('cima', (24.9, -ZC, Y0 + 45))):
        o.location = pos; o.rotation_euler = (alvo - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
        if vista == 'cima': o.rotation_euler = (0, 0, -math.pi / 2)
        cam.lens = 45
        cena.render.filepath = os.path.join(pasta, '%s-%s.png' % (nome, vista)); bpy.ops.render.render(write_still=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
objs = propileu('propileu', MEDIDAS)
arq = RAIZ + '/modelos/acropole/propileu.glb'
for o in bpy.context.scene.objects: o.select_set(o in objs)
bpy.ops.export_scene.gltf(filepath=arq, export_format='GLB', use_selection=True, export_yup=True, export_texcoords=False, export_normals=True,
                          export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False)
aliviar(arq)
tris = sum(len(p.vertices) - 2 for o in objs for p in o.data.polygons)
print('PEÇA: %d triângulos, %.2f MB' % (tris, os.path.getsize(arq) / 1e6))
if VISTAS: vistas(VISTAS, 'propileu')
