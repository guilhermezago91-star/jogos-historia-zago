# Esculturas completas do Partenon (D-107): laterais do frontão leste, frontão oeste, métopas dos quatro lados e friso.
#   blender --background --python docs/modelagem/partenon-esculturas-completas.py -- <pasta dos escaneamentos> <pasta de saída> previa|final [pasta das malhas do 0 A.D.]
# Saída: partenon-frontoes-figuras.glb e partenon-relevos-figuras.glb (pacote A, CC BY-NC-SA 4.0); partenon-frontoes-cavalos.glb e
# partenon-relevos-cavalos.glb (pacote B, CC BY-SA 4.0). Cada cena tem um nó em cada pacote.
# As composições são reconstruções didáticas: o original está muito danificado ou perdido.
import os
aqui = os.path.dirname(os.path.abspath(__file__))
exec(compile(open(os.path.join(aqui, 'partenon-figuras.py'), encoding='utf-8').read(), 'figuras', 'exec'))
FINAL = args[2] == 'final'
CENAS = {}                                                    # nome -> {'A': [(objeto, peso)], 'B': [...]}
atual = None


def cena_nova(nome):
    global atual
    atual = CENAS.setdefault(nome, {'A': [], 'B': []})


def por(pacote, o, x=0, z=0, s=.0078, y=0, gira=0, yaw=0, esp=False, peso=1, chao=True, junto=()):
    """Põe a figura na cena: gira no plano do relevo, espelha, escala e assenta em z. 'junto' são objetos na mão, presos a ela."""
    m = R(rad(gira), 4, 'Y') @ R(rad(yaw), 4, 'Z')
    if esp: m = Matrix.Diagonal((-1, 1, 1, 1)) @ m
    c = coords(o) @ np.array(m.to_3x3()).T
    base = c[:, 2].min() if chao else 0
    f = T((x, y, z)) @ Matrix.Diagonal((s, s * .8, s, 1)) @ T((0, 0, -base)) @ m
    for q in (o, *junto):
        q.data.transform(f)
        if esp: q.data.flip_normals()
        atual[pacote].append((q, peso if q is o else (.4 if q.name.startswith('escudo') else .14)))
    return f


def H(cabeca, roupa, **pose):
    return homem({k: v if isinstance(v, list) else [('y', v)] for k, v in pose.items()}, cabeca, roupa)


def mao(o, lado):
    """Ponto da mão: a extremidade do braço, achada pelos mesmos vértices no corpo em repouso."""
    return Vector(o['mao' + lado])


# guarda onde ficam as mãos depois da pose (o corpo e a pose têm a mesma ordem de vértices)
_posar = posar
def posar(o, pesos, juntas, ordem, pose):
    if pesos is not pesos_homem: return _posar(o, pesos, juntas, ordem, pose)
    c = coords(o); i, j = c[:, 0] < c[:, 0].min() + 9, (c[:, 0] > c[:, 0].max() - 14) & (c[:, 0] < c[:, 0].max() - 5)
    _posar(o, pesos, juntas, ordem, pose); n = coords(o)
    o['maoD'], o['maoE'] = n[i].mean(0).tolist(), n[j].mean(0).tolist()
    return o


def lanca(o, lado, ang, tras=45, frente=60, ponta=True):
    """Lança passando pela mão; ang = direção no plano do relevo (0 = para +X, 90 = para cima)."""
    d = Vector((math.cos(rad(ang)), 0, math.sin(rad(ang)))); m = mao(o, lado); m.y -= 1
    l = [haste(m - d * tras, m + d * frente, 1.1)]
    if ponta: l.append(tubo([m + d * frente, m + d * (frente + 5), m + d * (frente + 12)], [1.2, 2.6, .3]))
    return juntar('lanca', *l)


def espada(o, lado, ang):
    d = Vector((math.cos(rad(ang)), 0, math.sin(rad(ang)))); m = mao(o, lado); n = Vector((-d.z, 0, d.x))
    return juntar('espada', tubo([m - d * 5, m + d * 5, m + d * 22, m + d * 34], [1.3, 1.9, 2.4, .4]), haste(m + d * 4 - n * 5, m + d * 4 + n * 5, 1.2))


def clava(o, lado, ang):
    d = Vector((math.cos(rad(ang)), 0, math.sin(rad(ang)))); m = mao(o, lado)
    return tubo([m - d * 5, m + d * 12, m + d * 30, m + d * 38], [1.6, 2.2, 4.4, 2.6])


def escudo(o, lado='E', r=20, dx=-10):
    m = mao(o, lado); return disco((m.x + dx, m.y - 4, m.z), r)


def atena(x, s, esp=False, y=0, com_lanca=True, z=0):
    o = de_dados(ATENA_M); o.data.transform(T((0, 0, -13.6))); j = []
    if com_lanca: j = [juntar('l', haste((-19.6, -19.5, 0), (-19.6, -19.5, 108), .9), tubo([(-19.6, -19.5, 108), (-19.6, -19.5, 112), (-19.6, -19.5, 118)], [1, 2.4, .3]))]
    por('A', o, x, z, s, y, 0, -30, esp, 1.5, True, j)


def rocha(x, z, w, h, y=0, pac='B'):
    o = elipsoide((x, y, z), (w, .11, h)); c = coords(o).astype('f8')
    c += .025 * np.stack([np.sin(c[:, 2] * 31 + c[:, 1] * 17), 0 * c[:, 0], np.sin(c[:, 0] * 23 + 2)], 1); gravar(o, c); cortar(o, (0, 0, 0), (0, 0, -1)); atual[pac].append((o, .12))


def banco(x, z, w, pac='A', encosto=0, y=0):
    l = [caixa(x - w / 2, x + w / 2, y - .09, y + .09, z - .05, z)]
    for k in (-1, 1): l.append(caixa(x + k * (w / 2 - .02) - .018, x + k * (w / 2 - .02) + .018, y - .085, y + .085, 0, z - .04))
    if encosto: l.append(caixa(x + encosto * (w / 2 - .015) - .015, x + encosto * (w / 2 - .015) + .015, y - .09, y + .09, z, z + .34))
    atual[pac].append((juntar('banco', *l), .1))


# bevel das caixas pequenas foi pensado para unidades de corpo
def caixa(x0, x1, y0, y1, z0, z1):
    v = [(x, y, z) for z in (z0, z1) for y in (y0, y1) for x in (x0, x1)]
    o = solido(v, [(0, 1, 3, 2), (4, 5, 7, 6), (0, 1, 5, 4), (2, 3, 7, 6), (0, 2, 6, 4), (1, 3, 7, 5)])
    modificar(o, 'BEVEL', width=min(x1 - x0, y1 - y0, z1 - z0) * .12, segments=1); return o


# ---------- poses que se repetem ----------
ATAQUE = dict(quadrilE=-28, joelhoE=38, quadrilD=14, cintura=8)
def cavaleiro(x, sc, sh, g, i, cabeca, roupa, esp=False, z=0, y=0, braco=None, giro=0, dentro=None):
    """Cavalo (B) e cavaleiro (A). O corpo do cavalo esconde a perna de trás, que é retirada."""
    por('B', cavalo(GALOPE[g] if g >= 0 else EMPINADO), x, z, sc, y, giro, 0, esp, 1)
    pose = dict(quadrilE=[('y', -42), ('x', -16)], joelhoE=62, ombroE=52, cotoveloE=-18, ombroD=-58, cintura=-4, pescoco=[('z', 35)])
    pose.update(braco or {})
    o = H(cabeca, roupa, **pose); c0 = coords(corpo_ref(cabeca, roupa)); p = pesos_homem(c0)
    apagar(o, (p['quadrilD'] > .93) & (c0[:, 2] < 47)); o.data.update()
    a = rad(-giro) * (1 if not esp else -1); sx = -1 if esp else 1
    sela = Vector((-6 * sc, 0, 82 * sc))                       # lombo do cavalo, girado com ele
    b = R(rad(giro), 4, 'Y') @ sela; alt = (coords_min(g) if True else 0)
    f = T((x + sx * b.x, y - .05, z + b.z + altura_giro(g, giro) * sc)) @ Matrix.Diagonal((sx * sh, sh * .8, sh, 1)) @ R(rad(giro * .35), 4, 'Y') @ T((0, 0, -58))
    js = dentro(o) if dentro else []
    for q in (o, *js):
        q.data.transform(f)
        if esp: q.data.flip_normals()
        atual['A'].append((q, 1 if q is o else .12))


def corpo_ref(cabeca, roupa):
    o = corpo(cabeca, roupa); n = len(cena.objects); atual.setdefault('lixo', []).append(o); return o


def coords_min(g): return 0
_alt = {}
def altura_giro(g, giro):
    """Quanto o cavalo girado teve de subir para as patas pisarem no chão."""
    if (g, giro) not in _alt:
        o = cavalo(GALOPE[g] if g >= 0 else EMPINADO); c = coords(o) @ np.array(R(rad(giro), 3, 'Y')).T; _alt[g, giro] = -float(c[:, 2].min()); bpy.data.objects.remove(o)
    return _alt[g, giro]


def centauro(x, s, pose, esp=False, giro=-18, junto=None):
    q = dict(GALOPE[2]); h = cavalo(q); c = coords(cavalo_ref()); p = pesos_cavalo(c); apagar(h, p['pescoco'] > .22)
    por('B', h, x, 0, s, 0, giro, 0, esp, 1)
    o = H('barba', None, **pose); c0 = coords(corpo_ref('barba', None)); apagar(o, c0[:, 2] < 60)
    sx = -1 if esp else 1; b = R(rad(giro), 4, 'Y') @ Vector((18 * s, 0, 72 * s)); alt = altura_giro(2, giro) * s
    f = T((x + sx * b.x, 0, b.z + alt)) @ Matrix.Diagonal((sx * s * 1.02, s * .85, s * 1.02, 1)) @ T((0, -2, -67))
    for k in (o, *(junto(o) if junto else [])):
        k.data.transform(f)
        if esp: k.data.flip_normals()
        atual['A'].append((k, 1 if k is o else .12))


def cavalo_ref():
    o = cavalo({}); atual.setdefault('lixo', []).append(o); return o


# ========== MÉTOPAS: altura 1, meia largura .56 ==========
# sul: centauros
cena_nova('met_s1')
centauro(-.16, .0062, dict(ombroD=-10, cotoveloD=65, ombroE=8, cotoveloE=-30, cintura=6, pescoco=[('z', 30)]), junto=lambda o: [clava(o, 'D', 10)])
o = H('moco', 'tunica', **ATAQUE, ombroD=-20, cotoveloD=70, ombroE=25, pescoco=[('z', 20)]); por('A', o, .30, 0, .0074, -.05, 0, 0, True, 1, True, [espada(o, 'D', 15)])
cena_nova('met_s2')
centauro(-.13, .0064, dict(ombroD=-55, cotoveloD=20, ombroE=15, cotoveloE=-12, cintura=10, pescoco=[('z', 35)]))
por('B', mulher({'cintura': [('y', 16)], 'pescoco': [('z', -35)]}), .33, 0, .0072, -.06, 8, 25)
# leste: deuses contra gigantes
cena_nova('met_e1')
o = H('barba', 'manto', ombroD=-5, cotoveloD=60, ombroE=10, quadrilE=-12, pescoco=[('z', 20)])
m = mao(o, 'D'); por('A', o, -.18, 0, .0078, 0, 0, 0, False, 1, True, [tubo([m + Vector((-13, -1, -4)), m + Vector((-6, -1, 2)), m, m + Vector((7, -1, 1)), m + Vector((15, -1, 5))], [.5, 3.2, 1.6, 3.2, .5])])
por('A', H('barba', 'saia', ombroD=-55, cotoveloD=-15, ombroE=-25, cotoveloE=-45, quadrilE=-95, joelhoE=100, quadrilD=[('z', 180), ('y', 20)], joelhoD=-80, cintura=-18), .30, 0, .0072, -.05, 0, 0, True)
cena_nova('met_e2')
atena(-.22, .0088)
o = H('elmo', 'saia', ombroD=-60, cotoveloD=-20, ombroE=-12, cotoveloE=-60, quadrilE=-95, joelhoE=100, quadrilD=[('z', 180), ('y', 20)], joelhoD=-80, cintura=-14); por('A', o, .30, 0, .0074, -.03, 0, 0, True, 1, True, [escudo(o, 'E', 17)])
cena_nova('met_e3')
o = H('barba', 'tunica', **ATAQUE, ombroD=8, cotoveloD=62, ombroE=12, pescoco=[('z', 25)]); por('A', o, -.20, 0, .0075, -.02, 0, 0, False, 1, True, [clava(o, 'D', 15)])
o = H('barba', 'saia', ombroD=30, cotoveloD=55, ombroE=-35, cotoveloE=-55, quadrilE=-38, joelhoE=45, quadrilD=25, joelhoD=-25, cintura=12); m = (mao(o, 'D') + mao(o, 'E')) / 2
por('A', o, .31, 0, .0068, .02, 0, 0, True, 1, True, [elipsoide(mao(o, 'E') + Vector((0, 0, 7)), (11, 8, 9))])
# oeste: gregos contra amazonas
cena_nova('met_w1')
cavaleiro(-.10, .0060, .0066, 2, 0, 'frigio', 'tunica', giro=-14, braco=dict(ombroD=15, cotoveloD=30), dentro=lambda o: [lanca(o, 'D', -38, 25, 62)])
o = H('elmo', 'tunica', ombroD=-70, ombroE=-30, cotoveloE=-40, quadrilE=-100, joelhoE=105, quadrilD=-70, joelhoD=-30, cintura=-40); por('A', o, .32, 0, .0062, -.10, 0, 0, True, 1, True, [escudo(o, 'E', 17, -4)])
cena_nova('met_w2')
o = H('elmo', 'tunica', **ATAQUE, ombroD=-5, cotoveloD=55, ombroE=20, cotoveloE=-50); por('A', o, -.25, 0, .0076, 0, 0, 0, False, 1, True, [escudo(o, 'E', 19), lanca(o, 'D', 0, 25, 45)])
o = H('frigio', 'tunica', ombroD=10, cotoveloD=55, ombroE=25, cotoveloE=-40, quadrilE=-20, joelhoE=30, cintura=-10); por('A', o, .27, 0, .0074, -.06, 0, 0, True, 1, True, [espada(o, 'D', 20)])
cena_nova('met_w3')
o = H('moco', 'tunica', **ATAQUE, ombroD=0, cotoveloD=70, ombroE=28, pescoco=[('z', 25)]); por('A', o, -.22, 0, .0078, 0, 0, 0, False, 1, True, [espada(o, 'D', 14)])
o = H('frigio', 'tunica', ombroD=-60, ombroE=-30, cotoveloE=-50, quadrilE=-92, joelhoE=95, quadrilD=[('z', 180), ('y', 25)], joelhoD=-85, cintura=-12); por('A', o, .28, 0, .0074, -.05, 0, 0, True)
# norte: a queda de Troia
cena_nova('met_n1')
o = H('elmo', 'couraca', ombroD=-76, ombroE=55, cotoveloE=-70, quadrilE=-10, pescoco=[('z', 20)]); por('A', o, -.24, 0, .0078, 0, 0, 0, False, 1, True, [escudo(o, 'E', 20, -6), lanca(o, 'D', 88, 45, 66)])
por('B', mulher({'pescoco': [('z', 15)]}), .27, 0, .0076, 0, 0, -20, True)
cena_nova('met_n2')
o = H('elmo', 'tunica', quadrilE=-34, joelhoE=30, quadrilD=24, joelhoD=-12, cintura=10, ombroD=-25, cotoveloD=40, ombroE=8, pescoco=[('z', 30)]); por('A', o, -.24, 0, .0076, -.03, 0, 0, False, 1, True, [espada(o, 'D', 20)])
por('B', mulher({'cintura': [('y', 10)], 'pescoco': [('z', -70)]}), .32, 0, .0076, 0, 6, 40)
cena_nova('met_n3')
o = H('barba', 'manto', quadrilE=-84, joelhoE=84, quadrilD=-84, joelhoD=82, peD=[('z', 150)], ombroD=-5, cotoveloD=88, ombroE=62, cotoveloE=-30, pescoco=[('z', 30)])
por('A', o, -.27, 0, .0086, -.02, 0, 0, False, 1, True, [lanca(o, 'D', 88, 66, 8, False)]); banco(-.27, .27, .26, 'A', -1, .04)
por('B', mulher({'pescoco': [('z', 5)]}), .30, 0, .0078, 0, 0, -40, True)

# ========== FRISO: altura 1, largura 3.4, procissão para +X ==========
def anda(cabeca, roupa, x, s=.0076, passo=12, esp=False, y=0, junto=None, **b):
    pose = dict(quadrilD=passo * .6, peD=[('z', 165)], quadrilE=-passo + 12, joelhoE=6, pescoco=[('z', 45)], ombroD=-74, ombroE=70); pose.update(b)
    o = H(cabeca, roupa, **pose); por('A', o, x, 0, s, y, 0, 0, esp, 1, True, junto(o) if junto else ())
for nome, cfg in (('fri_cav1', [(-1.12, 0, 'moco', {}), (-.02, 1, 'moco', dict(pescoco=[('z', -40)], ombroD=-30, cotoveloD=60)), (1.08, 2, 'barba', dict(ombroE=40, cotoveloE=-40))]),
                  ('fri_cav2', [(-1.14, 2, 'elmo', dict(ombroD=-40)), (-.06, 0, 'moco', dict(ombroD=5, cotoveloD=75, pescoco=[('z', -50)])), (1.10, 1, 'elmo', {})])):
    cena_nova(nome)
    for i, (x, g, c, b) in enumerate(cfg):
        cavaleiro(x, .0067, .0068, g, i, c, 'tunica' if c != 'elmo' else 'couraca', braco=b, y=-.03 * (i % 2), giro=(-5, -3, -8)[g])
cena_nova('fri_carro')
for y, g, dx in ((.06, 0, 0), (-.06, 1, .13)): por('B', cavalo(GALOPE[g]), .72 + dx, 0, .0066, y, -4)
por('B', carro(), -.36, 0, .0094, -.02, peso=.7)
o = H('moco', 'manto', ombroD=-62, ombroE=38, cotoveloE=-12, cotoveloD=0, quadrilD=-9, quadrilE=6, peD=[('z', 165)], pescoco=[('z', 45)], cintura=8); por('A', o, -.42, .22, .0062, 0)
o = H('elmo', 'couraca', quadrilE=-30, joelhoE=25, quadrilD=20, ombroD=-60, ombroE=50, cotoveloE=-60, pescoco=[('z', -80)]); por('A', o, -1.15, 0, .0076, -.05, junto=[escudo(o, 'E', 20, -8)])
cena_nova('fri_homens')
def hidria(o):
    m = mao(o, 'D'); return [tubo([m + Vector((3, 0, -5)), m + Vector((4, 0, 2)), m + Vector((5, 0, 12)), m + Vector((5, 0, 18)), m + Vector((5, 0, 21))], [2.5, 8, 8.5, 2.8, 2.6]), elipsoide(m + Vector((5, 0, 22.5)), (5, 5, 1.1))]
for i, x in enumerate((-1.38, -.86)): anda('moco', 'manto', x, passo=14 - i * 8, ombroD=-42, cotoveloD=128, junto=hidria)
anda('barba', 'manto', -.30, passo=6, ombroE=58, cotoveloE=-70, junto=lambda o: [lanca(o, 'E', 88, 62, 12, False)])
anda('barba', 'manto', .22, passo=12, pescoco=[('z', -75)])
def lira(o):
    m = mao(o, 'E') + Vector((2, -2, 4)); return [tubo([m + Vector((-9, 0, 22)), m + Vector((-11, 0, 8)), m + Vector((-5, 0, -4)), m + Vector((5, 0, -4)), m + Vector((11, 0, 8)), m + Vector((9, 0, 22))], [1.3, 2, 3.4, 3.4, 2, 1.3]), haste(m + Vector((-11, 0, 18)), m + Vector((11, 0, 18)), 1.1)] + [haste(m + Vector((k, 0, -2)), m + Vector((k, 0, 18)), .45) for k in (-4, 0, 4)]
anda('moco', 'manto', .76, ombroE=58, cotoveloE=-95, junto=lira)
anda('moco', 'manto', 1.32, passo=4, ombroD=-55, cotoveloD=40, ombroE=62, cotoveloE=-85)
cena_nova('fri_bois')
por('B', boi(), -.62, 0, .0066, .02, 0, 0, False, 1); por('B', boi(), .92, 0, .0066, .02, 0, 0, False, 1)
anda('moco', 'manto', -1.42, ombroE=30); anda('moco', 'tunica', -.42, .0076, 16, y=-.09, ombroE=20, cotoveloE=-10, cintura=6)
anda('barba', 'manto', .16, passo=8, pescoco=[('z', -70)]); anda('moco', 'manto', 1.06, .0076, 14, y=-.09, ombroE=15, pescoco=[('z', 60)])
cena_nova('fri_mocas')
for i, x in enumerate((-1.42, -.94, -.46, .02, .5, .98, 1.46)):
    por('B', mulher({'pescoco': [('z', (20, -30, 35, 10, 45, -15, 25)[i])]}), x, 0, .0077, -.02 * (i % 2), 0, (45, 20, 60, 30, 55, 15, 40)[i])
cena_nova('fri_deuses')
for i, (x, c) in enumerate(((-1.28, 'barba'), (-.02, 'moco'), (1.22, 'barba'))):
    o = H(c, 'manto', quadrilE=-84, joelhoE=84, quadrilD=-80, joelhoD=74, peD=[('z', 150)], ombroD=(-60, -5, -50)[i], cotoveloD=(0, 55, 10)[i], ombroE=62, cotoveloE=(-30, -50, -80)[i], pescoco=[('z', (35, -60, 35)[i])])
    por('A', o, x, 0, .0093, -.02, 0, 0, False, 1, True, [lanca(o, 'D', 86, 68, 22, False)] if i == 1 else ()); banco(x - .01, .30, .26, 'A', -1, .04)
for x, v in ((-.66, 80), (.60, 75)):
    por('B', mulher(SENTADA, v), x, 0, .0094, -.02); banco(x - .09, .33, .24, 'B', 0, .04)
cena_nova('fri_peplo')                                       # a entrega do manto novo de Atena
por('B', mulher({'pescoco': [('z', 20)]}), -1.42, 0, .0077, 0, 0, 35); por('B', mulher({}), -.94, 0, .0077, 0, 0, 10)
o = H('barba', 'manto', ombroD=-62, cotoveloD=40, ombroE=45, cotoveloE=-40, quadrilD=4, quadrilE=2, pescoco=[('z', 30)]); por('A', o, -.32, 0, .0078)
anda('moco', 'manto', .34, .0066, 4, True, ombroE=45, cotoveloE=-40)
w = [(-.10 + .030 * k, -.10 - .018 * math.sin(k * 1.4), z) for z in (.66, .30) for k in range(10)]
pn = solido(w, [(k, k + 1, k + 11, k + 10) for k in range(9)]); modificar(pn, 'SUBSURF', levels=2); modificar(pn, 'SOLIDIFY', thickness=.03); atual['B'].append((pn, .25))
o = H('barba', 'manto', quadrilE=-84, joelhoE=84, quadrilD=-80, joelhoD=74, peD=[('z', 150)], ombroD=-78, ombroE=60, cotoveloE=-40, pescoco=[('z', 30)]); por('A', o, 1.36, 0, .0093, -.02, 0, 0, True); banco(1.37, .30, .26, 'A', 1, .04)
por('B', mulher(SENTADA, 75), .86, 0, .0094, -.02, 0, 0, True); banco(.95, .33, .24, 'B', 0, .04)

# ========== FRONTÕES: unidades do jogo; altura livre = 2.5 * (1 - |x| / 8.2) ==========
def cabeca_cavalo(x, s, gira=0, esp=False, y=0):
    h = cavalo({'cabeca': [('y', 22)]}); c = coords(h); cortar(h, (30, 0, 78), (-.75, 0, -.66)); por('B', h, x, 0, s, y, gira, -12, esp, .8)
def reclinado(x, s, cabeca='moco', esp=False, roupa='manto', **b):
    pose = dict(quadrilE=-72, joelhoE=62, quadrilD=-74, joelhoD=12, peD=[('z', 170)], cintura=-44, ombroD=-58, cotoveloD=-8, ombroE=38, cotoveloE=-25, pescoco=[('z', 35)]); pose.update(b)
    por('A', H(cabeca, roupa, **pose), x, .0, s, -.02, 0, 0, esp, 1)
cena_nova('frontao_leste_lados')                             # da esquerda: Hélio, Dioniso, Deméter e Core, Ártemis; à direita: Íris, Héstia, Dione e Afrodite, cavalo da Lua
cabeca_cavalo(-6.98, .0074, -25, False); cabeca_cavalo(-6.62, .0088, -20, False, .06)
reclinado(-5.72, .0094, 'moco', True); rocha(-5.50, .04, .36, .24, .10)
por('B', mulher(SENTADA, 70), -4.72, 0, .0107, 0, 0, 0, True, 1.2); banco(-4.62, .37, .40, 'B', 0, .05)
por('B', mulher(SENTADA, 62), -3.98, 0, .0130, .02, 0, 0, False, 1.2); banco(-4.09, .455, .42, 'B', 0, .06)
por('B', mulher({'cintura': [('y', 4)], 'pescoco': [('z', 55)]}), -3.22, 0, .0122, -.02, 3, 30, False, 1.2)
por('B', mulher({'cintura': [('y', 5)], 'pescoco': [('z', 45)]}), 2.72, 0, .0132, 0, 3, 35, True, 1.2)
o = H('barba', 'manto', quadrilE=-84, joelhoE=84, quadrilD=-80, joelhoD=74, peD=[('z', 150)], ombroD=-5, cotoveloD=50, ombroE=62, cotoveloE=-30, pescoco=[('z', 30)])
por('A', o, 3.66, 0, .0124, 0, 0, 0, True, 1.1); banco(3.68, .40, .40, 'A', 1, .06)
por('B', mulher(SENTADA, 66), 4.62, 0, .0109, 0, 0, 0, True, 1.2); banco(4.72, .38, .40, 'B', 0, .05)
por('B', mulher({'quadril': [('y', -80)], 'joelho': [('y', 10)], 'cintura': [('y', -42)]}, 70), 5.75, .0, .0094, 0, 0, 0, False, 1.2); rocha(5.63, .04, .32, .17)
cabeca_cavalo(6.95, .0088, 24, False)
cena_nova('frontao_oeste')                                   # Atena e Posêidon disputam a cidade, com a oliveira no meio
atena(-.92, .0172, False)
o = H('barba', 'manto', quadrilE=-30, joelhoE=32, quadrilD=14, cintura=-12, ombroD=-5, cotoveloD=62, ombroE=15, pescoco=[('z', 15)]); m = mao(o, 'D') + Vector((0, -1, 0))
td = Vector((-.10, 0, 1)).normalized(); tp = m + td * 6; gar = [haste(m - td * 88, tp, 1.1), haste(tp + Vector((-6, 0, 0)), tp + Vector((6, 0, 0)), 1.0)] + [tubo([tp + Vector((k, 0, 0)), tp + Vector((k, 0, 9)), tp + Vector((k, 0, 14))], [.9, 1.5, .3]) for k in (-6, 0, 6)]
por('A', o, 1.02, 0, .0160, 0, 0, 0, True, 1.5, True, [juntar('tridente', *gar)])
import random
random.seed(5)
tr = [tubo([(0, .05, 0), (.05, .03, .45), (-.03, .03, .85), (.04, .03, 1.25)], [.11, .08, .07, .05]), tubo([(-.02, .03, .8), (-.16, .02, 1.2), (-.2, .02, 1.5)], [.05, .04, .02]), tubo([(.02, .03, 1.0), (.18, .02, 1.35), (.2, .02, 1.6)], [.05, .04, .02])]
atual['B'].append((juntar('tronco', *tr), .35)); tr = []
for k in range(190):                                           # copa: folhas em tufos
    a, r = random.random() * 6.28, random.random() ** .5; px, pz = .40 * r * math.cos(a), 1.62 + .44 * r * math.sin(a)
    tr.append(elipsoide((px, -.02 - .12 * (1 - r) + random.random() * .05, pz), (.085, .045, .028), R(random.random() * 3.1, 4, 'Y')))
atual['B'].append((juntar('oliveira', *tr), 2.2))
for s in (-1, 1):                                             # carros que trouxeram os dois, com cavalos empinados
    e = s < 0
    por('B', cavalo(EMPINADO), s * 2.50, 0, .0096, .05, -34, 0, not e, 1.2); por('B', cavalo(EMPINADO), s * 2.28, 0, .0100, -.06, -38, 0, not e, 1.2)
    por('B', mulher({'cintura': [('y', 8)], 'pescoco': [('z', 45)]}), s * 3.55, 0, .0112, 0, 4, 45, not e, 1.2)
    por('B', mulher(SENTADA, 66), s * 4.60, 0, .0109, 0, 0, 0, not e, 1.2); banco(s * 4.70, .38, .40, 'B', 0, .05)
o = H('barba', 'manto', quadrilE=-95, joelhoE=100, quadrilD=[('y', 10)], joelhoD=70, peD=[('z', 175)], ombroD=-60, ombroE=40, pescoco=[('z', 35)]); por('A', o, -5.52, 0, .0072, 0, 0, 0, False)
reclinado(5.72, .0092, 'moco', False, quadrilE=-76); rocha(5.50, .04, .36, .24, .10)
reclinado(-6.72, .0054, 'barba', True); rocha(-6.58, .02, .24, .14, .08); reclinado(6.80, .0052, 'barba', False); rocha(6.66, .02, .24, .14, .08)

for x in CENAS.values():
    for o in x.pop('lixo', []): bpy.data.objects.remove(o)
print('CENAS', len(CENAS), {n: (len(c['A']), len(c['B'])) for n, c in CENAS.items()})

if not FINAL:                                                 # folha de prévia
    s = cena; cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; co = bpy.data.objects.new('c', cam); s.collection.objects.link(co); s.camera = co
    co.rotation_euler = (math.pi / 2, 0, 0); s.render.engine = 'BLENDER_WORKBENCH'; sh = s.display.shading; sh.light = 'STUDIO'; sh.color_type = 'SINGLE'; sh.show_cavity = True
    for nome, c in CENAS.items():
        for q in CENAS.values():
            for o, _ in q['A'] + q['B']: o.hide_render = q is not c
        w, h, z = (1.3, 1.15, .5) if nome[:3] == 'met' else (3.6, 1.15, .5) if nome[:3] == 'fri' else (16.4, 2.8, 1.2)
        cam.ortho_scale = max(w, h); co.location = (0, -20, z); s.render.resolution_x = int(1900 if w > 4 else 950 if w > 2 else 460); s.render.resolution_y = int(s.render.resolution_x * h / w)
        s.render.filepath = os.path.join(SAIDA, nome + '.png'); bpy.ops.render.render(write_still=True)
    raise SystemExit

# ========== ACABAMENTO: malhas leves, relevo e sombra das dobras gravados num quadro de imagens por grupo ==========
GRUPOS = {                                                    # nome: (prefixo, triângulos por figura, recuo, parede, saliência, quadro A, quadro B)
    'frontoes': ('frontao', 1700, 0, .32, .03, (2048, 1, 2), (2048, 1, 2)),
    'metopas': ('met_', 480, -.06, .0, .014, (2048, 4, 3), (1024, 3, 3)),
    'friso': ('fri_', 520, -.055, .0, .014, (2048, 2, 4), (2048, 2, 4))}


def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)


def quadro(nome, lado):
    m = material('marmore_' + nome, (.8, .745, .63)); nos = m.node_tree.nodes; imgs = {}
    for tipo in ('NORMAL', 'AO'):
        img = bpy.data.images.new(nome + '_' + tipo.lower(), lado, lado)
        img.generated_color = (.5, .5, 1, 1) if tipo == 'NORMAL' else (1, 1, 1, 1)
        if tipo == 'NORMAL': img.colorspace_settings.name = 'Non-Color'
        no = nos.new('ShaderNodeTexImage'); no.image = img; imgs[tipo] = (img, no)
    return m, imgs


def encaixar_uv(o, i, cols, lins, lado):
    """Leva o mapa da peça para a casa i do quadro."""
    ativo(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=rad(66), island_margin=.004); bpy.ops.object.mode_set(mode='OBJECT')
    uv = o.data.uv_layers.active.data; a = np.empty(len(uv) * 2, 'f'); uv.foreach_get('uv', a); a = a.reshape(-1, 2)
    b = 6 / lado; a[:, 0] = (i % cols) / cols + b + a[:, 0] * (1 / cols - 2 * b); a[:, 1] = (i // cols) / lins + b + a[:, 1] * (1 / lins - 2 * b)
    uv.foreach_set('uv', a.ravel())


cena.render.engine = 'CYCLES'; cena.cycles.samples = 16
if not cena.world: cena.world = bpy.data.worlds.new('w')
bk = cena.render.bake; bk.use_selected_to_active = True; bk.margin = 4; bk.use_clear = False
saidas = {}
for g, (pref, alvo, recuo, parede, sal, qa, qb) in GRUPOS.items():
    for pac, (lado, cols, lins) in (('A', qa), ('B', qb)):
        nomes = [n for n, c in CENAS.items() if n.startswith(pref) and c[pac]]
        mat, imgs = quadro(g + '_' + pac, lado); bk.cage_extrusion = sal; cena.world.light_settings.distance = sal * 7
        for i, n in enumerate(nomes):
            leves, finas = [], []
            for o, peso in CENAS[n][pac]:
                o.data.transform(T((0, recuo, 0))); o.data.materials.clear()
                cortar(o, (0, parede, 0), (0, 1, 0), False)
                if not len(o.data.polygons): bpy.data.objects.remove(o); continue
                for p in o.data.polygons: p.use_smooth = True
                f = copia(o); t = max(70, alvo * peso)
                if tris(o) > t: modificar(o, 'DECIMATE', ratio=t / tris(o))
                for p in o.data.polygons: p.use_smooth = True
                leves.append(o); finas.append(f)
            L, Fi = juntar(n + '_' + pac, *leves), juntar('fina', *finas)
            encaixar_uv(L, i, cols, lins, lado); L.data.materials.append(mat)
            for x in cena.objects: x.hide_render = x not in (L, Fi)
            for tipo, (img, no) in imgs.items():
                mat.node_tree.nodes.active = no
                bpy.ops.object.select_all(action='DESELECT'); Fi.select_set(True); L.select_set(True); bpy.context.view_layer.objects.active = L
                bpy.ops.object.bake(type=tipo)
            bpy.data.objects.remove(Fi); saidas.setdefault(('frontoes' if g == 'frontoes' else 'relevos') + '-' + ('figuras' if pac == 'A' else 'cavalos'), []).append(L)
            c = coords(L); print('PECA', n, pac, tris(L), c.min(0).round(2), c.max(0).round(2), flush=True)
        princ = next(x for x in mat.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); liga = mat.node_tree.links
        for tipo, (img, no) in imgs.items():
            a = np.empty(lado * lado * 4, 'f'); img.pixels.foreach_get(a); a = a.reshape(-1, 4)
            if tipo == 'AO':
                q = np.clip(a[:, :1], .42, 1) ** 1.2; a[:, :3] = np.array([.40, .32, .23]) * (1 - q) + np.array([.905, .872, .80]) * q; a[:, 3] = 1
                liga.new(no.outputs['Color'], princ.inputs['Base Color'])
            else:
                a[a[:, 2] < .2] = (.5, .5, 1, 1); nn = mat.node_tree.nodes.new('ShaderNodeNormalMap')
                liga.new(no.outputs['Color'], nn.inputs['Color']); liga.new(nn.outputs['Normal'], princ.inputs['Normal'])
            img.pixels.foreach_set(a.ravel()); img.pack()
for parte, objs in saidas.items():
    arq = 'partenon-' + parte + '.glb'
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.hide_render = False; o.select_set(True)
    f = os.path.join(SAIDA, arq)
    bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', export_yup=True, use_selection=True, export_image_format='JPEG', export_jpeg_quality=80)
    print('BYTES', arq, os.path.getsize(f), 'tris', sum(tris(o) for o in objs))
