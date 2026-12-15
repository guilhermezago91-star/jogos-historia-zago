# Gera modelos/acropole/cavalo-troia.glb: o cavalo de Troia de bronze da Acrópole, obra de Estrongilião oferecida por Queredemo (D-119).
# Documentado: a base inscrita (IG I³ 895) e a descrição de Pausânias 1.23.8 (Menesteu, Teucro e os filhos de Teseu espiando de dentro).
# Hipotético: a forma do cavalo, as portinholas e as poses. Modelo próprio, sem malha nem textura de terceiros.
# Usa as ferramentas de escultura de tiranicidas.py e o elmo de bronzes-acropole.py.
# Uso:  blender --background --factory-startup --python docs/modelagem/cavalo-troia.py -- <pasta de trabalho> <saida.glb> [--rapido]
# Eixos no Blender: o cavalo olha para -Y (vira +Z no Three.js); -X = lado direito dele, onde fica a portinhola; cascos em z=0.
import os

aqui = os.path.dirname(os.path.abspath(__file__))
fonte = open(os.path.join(aqui, 'tiranicidas.py'), encoding='utf-8').read()
fonte = fonte.replace('VOXEL = 0.006 if RAPIDO else 0.0028', 'VOXEL = 0.011 if RAPIDO else 0.006').replace('TEX = 1024', 'TEX = 2048')
fonte = fonte.replace("    zc = {'harmodio': 1.60, 'aristogiton': 1.47}[nome]; xc = {'harmodio': .118, 'aristogiton': .262}[nome]\n", '')
fonte = fonte.replace("(co[:, 2] > zc) & (np.hypot(co[:, 0] - xc, co[:, 1] + .03) < .17)", "np.min([np.linalg.norm(co - h, axis=1) for h in HEROIS], axis=0) < .26")
corte = lambda a, b, f=None: (f or fonte)[(f or fonte).index(a):(f or fonte).index(b)]
exec(corte('import bpy', '# ------------------------------------------------------------------ as duas figuras'))
exec(corte('# ------------------------------------------------------------------ material', 'bpy.ops.wm.read_factory_settings'))
exec(corte('def degrau', 'def saia', open(os.path.join(aqui, 'zeus-eleutherios.py'), encoding='utf-8').read()))
exec(corte('def suaviza', 'def zeus', open(os.path.join(aqui, 'zeus-eleutherios.py'), encoding='utf-8').read()))
exec(corte('def elmo', 'def atena', open(os.path.join(aqui, 'bronzes-acropole.py'), encoding='utf-8').read()))
TRIS = 16000
HEROIS = []


def caixa(C, c, m, R=None, k=.01, modo='+', canto=.01):
    """Caixa de centro c e meias medidas m, girada por R."""
    c, m = v(*c), v(*m); R = np.eye(3) if R is None else R
    ext = (np.abs(R) * m[:, None]).sum(0) + k + .03
    sl, g = C._janela(c - ext, c + ext); p = [g[i] - np.float32(c[i]) for i in range(3)]
    q = [np.abs(sum(p[i] * np.float32(R[j, i]) for i in range(3))) - np.float32(m[j] - canto) for j in range(3)]
    d = np.sqrt(sum(np.maximum(a, 0) ** 2 for a in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - np.float32(canto)
    C._por(sl, d.astype(np.float32), k, modo)


def heroi(C, peito, azimute, inclina, maos, vira=0):
    """Busto de guerreiro: peito com couraça, ombros, braços até a beirada e a cabeça com elmo."""
    T = Quadro(peito, azimute, (0, 0, 1), inclina); R = T.R
    C.elip(T.p(0, 0, -.02), (.205, .130, .200), R, k=.03); C.elip(T.p(0, .02, .10), (.200, .110, .100), R, k=.04)
    for s in (1, -1):
        C.elip(T.p(s * .070, .070, .060), (.085, .040, .050), R, k=.05); C.elip(T.p(s * .195, -.005, .115), (.072, .070, .070), R, k=.03)
        C.fio([T.p(s * .10, .10, .16), T.p(s * .12, .01, .205), T.p(s * .10, -.09, .15)], .030, k=.008)          # ombreira da couraça
    for s, m in zip((1, -1), maos):
        o = T.p(s * .200, .0, .10); m = v(*m); c = ik(o, m, .27, .25, T.d(s * .9, -.2, -.4))
        C.cone(o, c, .058, .044, k=.02); C.cone(c, m, .045, .031, k=.015); C.elip(m, (.046, .040, .034), k=.012)
        d = un(un(m - c) + v(0, 0, -.5))
        for i in range(4): C.fio([m + T.l * (i - 1.5) * .020, m + T.l * (i - 1.5) * .021 + d * .075], [.0125, .0105], k=.004)
    H = Quadro(T.p(0, .040, .345), azimute + vira, (0, 0, 1), inclina * .3 - 4)
    cabeca(C, H, T.p(0, -.005, .14), False); elmo(C, H); HEROIS.append(H.o)


def cavalo():
    C = Campo((-.95, -2.06, -.03), (.62, 1.60, 3.62)); E = C.elip
    # ---------- tronco, ancas, peito e pescoço ----------
    E((0, .02, 1.76), (.455, 1.02, .480), k=.05); E((0, -.66, 1.80), (.385, .46, .500), k=.12); E((0, .74, 1.86), (.420, .46, .455), k=.12)
    E((0, -.52, 2.16), (.17, .34, .13), k=.14); E((0, 1.0, 2.06), (.20, .22, .15), k=.10)
    for s in (1, -1): E((s * .15, -1.02, 1.72), (.15, .13, .24), k=.06); E((s * .20, .78, 1.98), (.22, .36, .26), k=.10)
    pesc = [v(0, -.72, 2.00), v(0, -.95, 2.36), v(0, -1.13, 2.70), v(0, -1.24, 3.00)]
    for a, b, ra, rb in zip(pesc, pesc[1:], (.36, .275, .215), (.275, .215, .170)): C.cone(a, b, ra, rb, k=.12)
    C.fio([v(0, -1.16, 2.16), v(0, -1.24, 2.46), v(0, -1.30, 2.74)], [.12, .105, .10], k=.10)                  # garganta
    # ---------- cabeça ----------
    C.cone((0, -1.28, 3.10), (0, -1.74, 2.74), .165, .098, k=.05); E((0, -1.40, 3.14), (.105, .17, .10), k=.06)
    for s in (1, -1):
        E((s * .070, -1.36, 2.95), (.095, .165, .165), k=.04)                                                    # ganacha
        C.fio([(s * .105, -1.50, 2.93), (s * .085, -1.72, 2.78)], [.022, .014], k=.03)                           # osso da face
        E((s * .128, -1.49, 3.075), (.045, .055, .042), k=.02, modo='-'); E((s * .122, -1.485, 3.072), (.034, .040, .031), k=.004)
        C.fio([(s * .125, -1.555, 3.085), (s * .134, -1.50, 3.118), (s * .124, -1.435, 3.105)], [.010, .015, .010], k=.022)
        C.fio([(s * .128, -1.545, 3.055), (s * .134, -1.49, 3.038), (s * .124, -1.435, 3.050)], .009, k=.012)
        E((s * .062, -1.865, 2.745), (.034, .030, .036), k=.015, modo='-'); C.rosca((s * .066, -1.850, 2.745), (s * .75, -.65, .15), .036, .011, k=.012)   # narina
        C.fio([(s * .085, -1.28, 3.20), (s * .105, -1.27, 3.34), (s * .085, -1.28, 3.47)], [.050, .055, .010], k=.02)
        C.fio([(s * .098, -1.325, 3.25), (s * .112, -1.325, 3.34), (s * .090, -1.31, 3.42)], [.018, .026, .006], k=.008, modo='-')
        C.fio([(s * .062, -1.875, 2.665), (s * .098, -1.80, 2.665), (s * .098, -1.70, 2.715)], .011, k=.008, modo='-')                    # boca
    E((0, -1.80, 2.715), (.100, .115, .095), k=.03); E((0, -1.78, 2.625), (.070, .085, .045), k=.025)
    for s in (1, -1):
        E((s * .070, -1.868, 2.748), (.030, .028, .032), k=.012, modo='-')
        C.fio([(s * .070, -1.880, 2.668), (s * .106, -1.80, 2.668), (s * .100, -1.70, 2.715)], .010, k=.006, modo='-')
    # cabresto
    for pts in ([(0, -1.665, 2.94), (.125, -1.66, 2.84), (.095, -1.62, 2.70), (0, -1.60, 2.665), (-.095, -1.62, 2.70), (-.125, -1.66, 2.84), (0, -1.665, 2.94)],
                [(.118, -1.655, 2.83), (.168, -1.40, 3.00), (.150, -1.25, 3.20), (0, -1.24, 3.285), (-.150, -1.25, 3.20), (-.168, -1.40, 3.00), (-.118, -1.655, 2.83)]):
        C.fio(suaviza([v(*p) for p in pts], 5), .0135, k=.004)
    # crina aparada, em tufos, e topete
    cr = suaviza([v(0, -1.33, 3.24), v(0, -1.13, 3.13), v(0, -.96, 2.86), v(0, -.79, 2.57), v(0, -.58, 2.34), v(0, -.42, 2.26)], 6)
    for i in range(len(cr) - 1):
        t = un(cr[i + 1] - cr[i]); n = un(np.cross(v(1, 0, 0), t)); n = n if n[1] > 0 or n[2] > .9 else -n; h = .155 * min(1, (len(cr) - i) / 7)
        for s in (1, -1): C.fio([cr[i] + v(s * .018, 0, 0) - n * .05, cr[i] + v(s * .026, 0, 0) + n * h * .6 + t * .01, cr[i] + v(s * .008, 0, 0) + n * h + t * .035], [.042, .036, .014], k=.006)
    for s in (-1, 0, 1): C.fio([v(s * .02, -1.30, 3.28), v(s * .035, -1.42, 3.27), v(s * .045, -1.52, 3.17)], [.034, .030, .010], k=.006)
    # rabo em mechas
    for i in range(9):
        a = i * 2.4; r = .035 + .010 * (i % 3); dx, dy = math.cos(a) * r, math.sin(a) * r
        C.fio(suaviza([v(dx * .5, 1.12, 2.08), v(dx, 1.31 + dy, 2.02), v(dx * 1.9, 1.42 + dy * 1.6, 1.62), v(dx * 2.2, 1.39 + dy * 1.9, 1.15), v(dx * .9, 1.33 + dy, .72 - .04 * (i % 3))], 5), [.050 - .0018 * j for j in range(21)], k=.010)
    # ---------- pernas ----------
    for s, p in ((1, -.10), (-1, .06)):
        C.cone((s * .22, -.72, 1.78), (s * .27, -.66 + p * .3, 1.36), .22, .145, k=.10); C.cone((s * .27, -.66 + p * .3, 1.36), (s * .255, -.70 + p, .84), .135, .080, k=.05)
        C.cone((s * .255, -.70 + p, .84), (s * .25, -.67 + p, .30), .068, .054, k=.03); E((s * .255, -.715 + p, .83), (.088, .088, .105), k=.03); E((s * .25, -.665 + p, .28), (.070, .080, .070), k=.03)
        C.cone((s * .25, -.67 + p, .28), (s * .25, -.755 + p, .13), .056, .066, k=.02); C.cone((s * .25, -.755 + p, .115), (s * .25, -.79 + p, .02), .078, .112, k=.008)
        C.fio([(s * .255 + s * .02, -.655 + p, .74), (s * .25 + s * .015, -.625 + p, .36)], .018, k=.02)          # tendão
    for s, p in ((1, .08), (-1, -.07)):
        C.cone((s * .22, .72, 1.80), (s * .285, .54 + p * .4, 1.34), .31, .185, k=.10); C.cone((s * .285, .56 + p * .4, 1.34), (s * .265, .90 + p, .86), .170, .082, k=.07)
        C.cone((s * .265, .90 + p, .86), (s * .26, .82 + p, .32), .070, .056, k=.03); E((s * .265, .915 + p, .88), (.076, .100, .110), k=.03); E((s * .265, .975 + p, .95), (.040, .045, .060), k=.03)
        E((s * .26, .825 + p, .29), (.070, .082, .072), k=.03); C.cone((s * .26, .82 + p, .29), (s * .26, .735 + p, .13), .057, .066, k=.02); C.cone((s * .26, .735 + p, .115), (s * .26, .70 + p, .02), .078, .112, k=.008)
    # juntas de tábuas no corpo: o bronze imita o cavalo de madeira
    sl, g = C._janela(v(-.52, -.62, 1.22), v(.52, .80, 2.30)); x, y, z = g; A = C.D[sl]
    ang = np.arctan2(x, z - np.float32(1.76)); u = ang / (2 * np.pi) * 22; perto = np.exp(-((np.abs(u - np.round(u)) / .055) ** 2))
    f = np.clip(np.minimum(y + .62, .62 - y) / .16, 0, 1)
    C.D[sl] = np.where(np.abs(A) < .06, A + (np.float32(.016) * perto * f).astype(np.float32), A)
    # ---------- portinhola do lado direito (a folha fica recolhida, quase toda dentro do corpo) e alçapão do dorso, aberto ----------
    caixa(C, (-.44, .10, 1.93), (.30, .43, .185), k=.006, modo='-'); caixa(C, (0, .10, 2.20), (.215, .40, .22), k=.006, modo='-')
    for a, b in (((-.415, -.36, 1.735), (-.415, .56, 1.735)), ((-.385, -.36, 2.12), (-.385, .56, 2.12)), ((-.415, -.36, 1.735), (-.385, -.36, 2.12)), ((-.415, .56, 1.735), (-.385, .56, 2.12))): C.cone(a, b, .026, .026, k=.006)
    for a, b in (((-.235, -.33, 2.20), (-.235, .53, 2.20)), ((.235, -.33, 2.20), (.235, .53, 2.20)), ((-.235, -.33, 2.22), (.235, -.33, 2.22)), ((-.235, .53, 2.20), (.235, .53, 2.20))): C.cone(a, b, .026, .026, k=.006)
    g1 = math.radians(52); R1 = np.stack([v(math.cos(g1), 0, math.sin(g1)), v(0, 1, 0), v(-math.sin(g1), 0, math.cos(g1))]); c1 = v(-.44, .10, 1.71) - R1[2] * .19
    caixa(C, c1, (.022, .43, .19), R1, k=.006)
    for e in (-.215, 0, .215): caixa(C, c1 - R1[0] * .024 + v(0, e, 0), (.004, .006, .18), R1, k=.004, modo='-')
    g2 = math.radians(-20); R2 = np.stack([v(1, 0, 0), v(0, math.cos(g2), math.sin(g2)), v(0, -math.sin(g2), math.cos(g2))]); c2 = v(0, .56, 2.22) + R2[2] * .20
    caixa(C, c2, (.225, .022, .20), R2, k=.006)
    for e in (-.11, 0, .11): caixa(C, c2 - R2[1] * .024 + v(e, 0, 0), (.006, .004, .19), R2, k=.004, modo='-')
    # ---------- Menesteu, Teucro e os dois filhos de Teseu ----------
    heroi(C, (-.40, -.10, 1.86), -90, -14, ((-.46, .075, 1.765), (-.47, -.275, 1.765)), 22)
    heroi(C, (-.36, .33, 1.84), -90, -8, ((-.47, .50, 1.765), (-.46, .185, 1.765)), -20)
    heroi(C, (.02, -.08, 2.30), -6, -6, ((.215, -.31, 2.25), (-.17, -.325, 2.26)), -18)
    heroi(C, (-.01, .33, 2.28), -62, -4, ((-.225, .12, 2.235), (-.225, .46, 2.235)), 10)
    C.D[:, :, :max(1, int((0 - C.lo[2]) / VOXEL))] = .2                                                         # cascos planos no chão
    return C.malha('cavalo_denso')


bpy.ops.wm.read_factory_settings(use_empty=True)
luzes()
d = cavalo()
me = bpy.data.meshes.new('cravo'); me.from_pydata([(0, -.01, 1.8), (.01, .01, 1.8), (-.01, .01, 1.8), (0, 0, 1.81)], [], [(0, 2, 1), (0, 1, 3), (1, 2, 3), (2, 0, 3)]); e = bpy.data.objects.new('cravo', me); bpy.context.scene.collection.objects.link(e)
if RAPIDO:
    m = bpy.data.materials.new('argila'); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (.42, .25, .12, 1); b.inputs['Roughness'].default_value = .5
    for o in (d, e): o.data.materials.append(m)
else:
    b = preparar('cavalo', d, e, material_denso())
    for o in bpy.data.objects: o.hide_render = o.type == 'MESH' and o not in (d, e, b)
    cozinhar('cavalo', b, d, e); d.hide_render = e.hide_render = True
foto('direita', (-9, -1.2, 2.4), (0, -.15, 1.7), 4.1); foto('quina', (-6, -7, 3.6), (0, -.15, 1.75), 4.1); foto('frente', (0, -9, 2.2), (0, 0, 1.75), 4.1)
foto('esquerda', (9, -2, 2.6), (0, -.15, 1.7), 4.1); foto('herois', (-6, -2.4, 4.2), (-.2, .1, 2.2), 1.7); foto('cabeca', (-6, -5, 3.6), (0, -1.45, 2.95), 1.3)
if not RAPIDO:
    so(b); bpy.ops.export_scene.gltf(filepath=SAIDA, export_format='GLB', export_yup=True, use_selection=True, export_image_format='JPEG', export_jpeg_quality=82)
    print('GLB', os.path.getsize(SAIDA), sum(len(p.vertices) - 2 for p in b.data.polygons), 'tri')
