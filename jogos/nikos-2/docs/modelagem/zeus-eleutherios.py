# Gera modelos/agora/zeus-eleutherios.glb: Zeus Libertador (bronze), de pé, com himácion, cetro na mão esquerda e raio na direita (D-111).
# Aparência hipotética: Pausânias (1.3.2) cita a estátua, mas ela se perdeu. Modelo próprio, sem malha nem textura de terceiros.
# Adaptação de tiranicidas.py: usa as mesmas ferramentas de escultura (corpo, cabeça, redução e cozimento); novos são pose, manto, raio e cetro.
# Uso:  blender --background --python docs/modelagem/zeus-eleutherios.py -- <pasta de trabalho> <saida.glb> [--rapido]
# Eixos no Blender: a figura olha para -Y (vira +Z no Three.js); X+ = esquerda da figura; pés em z=0.
import os

aqui = os.path.dirname(os.path.abspath(__file__))
fonte = open(os.path.join(aqui, 'tiranicidas.py'), encoding='utf-8').read()
fonte = fonte.replace("{'harmodio': 1.60, 'aristogiton': 1.47}[nome]", '1.60').replace("{'harmodio': .118, 'aristogiton': .262}[nome]", '.02')
corte = lambda a, b: fonte[fonte.index(a):fonte.index(b)]
exec(corte('import bpy', '# ------------------------------------------------------------------ as duas figuras'))
exec(corte('# ------------------------------------------------------------------ material', 'bpy.ops.wm.read_factory_settings'))
TRIS = 13000


def dist_cone(g, a, b, ra, rb):
    ba = b - a; pa = [g[i] - np.float32(a[i]) for i in range(3)]
    h = np.clip(sum(pa[i] * np.float32(ba[i]) for i in range(3)) / np.float32(ba.dot(ba)), 0, 1)
    return np.sqrt(sum((pa[i] - h * np.float32(ba[i])) ** 2 for i in range(3))) - (np.float32(ra) + h * np.float32(rb - ra))


def une(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * .25


def degrau(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def saia(C, pernas, joelho_livre):
    """Himácion da cintura às canelas: pano esticado entre as pernas, pregas fundas, barra ondulada e a aba dobrada por cima."""
    sl, g = C._janela(v(-.42, -.42, .10), v(.42, .36, 1.22))
    x, y, z = g
    env = None
    for (q, j, t) in pernas:
        d = une(dist_cone(g, q, j, .112, .082), dist_cone(g, j, t, .082, .078), .05)
        env = d if env is None else une(env, d, .22)
    env = une(env, dist_cone(g, v(.0, .030, 1.0), v(.045, .020, .12), .125, .120), .10)      # o pano não entra entre as pernas
    env = une(env, dist_cone(g, v(-.055, .005, 1.04), v(.055, .005, 1.04), .128, .128), .12)
    th = np.arctan2(y - np.float32(.01), x)                       # -90° = frente
    # joelho da perna livre: o pano encosta e fica liso
    jl = joelho_livre
    liso = np.exp(-(((x - jl[0]) / .085) ** 2 + ((z - jl[2] - .07) / .20) ** 2)) * (y < .02)
    fase = 12 * th + 1.5 * np.sin(2 * th + 2.4 * z) + .9 * np.sin(5 * th - 3.1 * z + 1) - 2.6 * z
    prega = (np.sin(fase * .5) ** 2 + .006) ** .40
    fina = (np.sin(fase + 1.7 * np.sin(3 * th) + 2 * z) ** 2 + .01) ** .42
    baixo = degrau(1.0, .25, z)
    amp = (.018 + .024 * baixo) * (1 - .85 * liso)
    d = env - .004 - amp * prega - .006 * (1 - liso) * fina
    barra = .185 + .020 * np.sin(2 * th + .6) + .012 * prega
    d = np.maximum(d, (barra - z) * .8)
    d = np.maximum(d, -np.maximum(env + .016, z - .34))           # oco por baixo da barra
    cint = 1.075 + .045 * np.clip(x / .16, -1, 1)
    d = np.maximum(d, (z - cint) * .8)
    C._por(sl, (d / 1.55).astype(np.float32), .010, '+')
    # aba dobrada: avental de pregas em curva, do quadril direito ao lado esquerdo
    cx = np.clip((x + .17) / .36, 0, 1)
    fim = .80 - .20 * np.sin(np.pi * np.clip(cx * .92 + .04, 0, 1)) ** .8 + .09 * cx + .05 * degrau(0, .12, y)
    curva = z + .17 * np.sin(np.pi * cx) - .10 * cx
    pr2 = np.abs(np.sin(curva * 34 + 1.1 * np.sin(4 * x + 2))) ** .8
    d2 = env - .030 - .014 * pr2 - .010 * prega * degrau(.95, .70, z)
    d2 = np.maximum(d2, -(env - .008))
    d2 = np.maximum(d2, (fim + .012 * np.sin(fase * .5) - z) * .8); d2 = np.maximum(d2, (z - cint - .01) * .8)
    C._por(sl, (d2 / 1.5).astype(np.float32), .006, '+')


def pele(C, x, z, frente, dentro=0.0):
    """Ponto da superfície já esculpida, na coluna (x, z), visto de frente ou de costas."""
    i = int(round((x - C.lo[0]) / VOXEL)); k = int(round((z - C.lo[2]) / VOXEL))
    n = np.nonzero(C.D[i, :, k] < 0)[0]
    while len(n) == 0: i -= int(np.sign(x)); n = np.nonzero(C.D[i, :, k] < 0)[0]      # fora da silhueta: anda para dentro até achar corpo
    s = -1 if frente else 1
    return v(x, C.lo[1] + (n[0] if frente else n[-1]) * VOXEL - s * dentro, z)


def faixa(C, caminhos, r, k):
    """Feixe de pregas paralelas; os pontos são calculados antes, sobre a pele, para o feixe não subir em si mesmo."""
    for i, pts in enumerate(caminhos):
        C.fio(pts, [r * f for f in np.interp(np.linspace(0, 1, len(pts)), [0, .5, 1], [1.0, 1.12, .9])] if i % 2 == 0 else [r * .82] * len(pts), k=k)


def suaviza(pts, n=4):
    """Curva de Catmull-Rom pelos pontos."""
    P = [pts[0]] + list(pts) + [pts[-1]]; out = []
    for a, b, c, d in zip(P, P[1:], P[2:], P[3:]):
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [pts[-1]]


def zeus():
    C = Campo((-.62, -.60, -.02), (.66, .42, 2.06))
    pel = Quadro((-.012, 0, .985), -5, (-.07, 0, 1))
    tor = Quadro((.004, .006, 1.510), 6, (.05, -.01, 1))
    tronco(C, pel, tor)
    qe, qd = pel.p(.088, .005, -.015), pel.p(-.088, .005, -.015)
    td, te = v(-.085, .015, .075), v(.175, -.085, .075)                      # apoio na direita; esquerda livre, à frente
    jd, je = ik(qd, td, .47, .455, (-.1, -1, 0)), ik(qe, te, .47, .455, (.25, -1, 0))
    for q, j, t, fr, pe, h in ((qe, je, te, (.2, -1, 0), (.38, -1), -1), (qd, jd, td, (-.1, -1, 0), (-.16, -1), 1)):
        _, _, P = perna(C, q, j, t, v(*fr), pe); dedos_pe(C, P, h)
    H = Quadro((.006, -.030, 1.790), -9, (-.02, -.02, 1), -3)
    # caminhos do manto sobre o tronco nu (antes de pôr braços e cabeça)
    frente, costas = [], []
    for i in range(7):
        a = i / 6
        xo = .085 + .085 * a                                                  # onde passa no ombro
        topo = v(xo, .012, pele(C, xo, 1.50, True)[2] + 0); col = C.D[int(round((xo - C.lo[0]) / VOXEL)), int(round((.005 - C.lo[1]) / VOXEL)), :]
        topo[2] = C.lo[2] + np.nonzero(col < 0)[0][-1] * VOXEL + .006
        fr = [pele(C, xo + .004, 1.47, True), pele(C, xo + .010 + .01 * a, 1.36, True), pele(C, min(.150, xo + .004 + .018 * a), 1.22, True)]
        ct = [pele(C, xo - .010, 1.47, False), pele(C, xo - .065, 1.34, False), pele(C, xo - .135, 1.22, False), pele(C, max(-.140, xo - .215), 1.09, False)]
        frente.append((topo, fr, a)); costas.append([topo] + ct)
    # braço esquerdo erguido, mão no cetro
    oe = tor.p(.184, -.006, .020); ce = oe + un(v(.80, -.30, .10)) * .330; ant = un(v(.22, -.28, .93)); pe_ = ce + ant * .270
    C.elip(tor.p(.152, -.006, .016), (.058, .052, .056), tor.R, k=.03)
    braco(C, oe, ce, pe_, v(.1, -.3, 1))
    cet = punho(C, pe_, ant, v(0, 0, 1), v(.35, -1, 0))
    # braço direito: cotovelo dobrado, antebraço à frente e para fora, mostrando o raio
    od = tor.p(-.186, -.006, -.006); cd = od + un(v(-.40, .10, -.92)) * .330; antd = un(v(-.34, -.86, .16)); pd = cd + antd * .268
    braco(C, od, cd, pd, v(-.2, -1, .2))
    eixo = un(v(-.42, .10, .90))
    cab = punho(C, pd, antd, eixo, v(.9, -.2, .3))
    cabeca(C, H, tor.p(.0, -.016, .035), True)
    # cabelo mais comprido na nuca e barba cheia, em duas pontas
    for i in range(11):
        a = math.radians(98 + 16.4 * i); l, f = math.sin(a), math.cos(a)
        for j in range(3): cacho(C, H.p(l * (.078 - .004 * j), -.020 + f * (.090 - .005 * j), -.040 - .026 * j + rng.uniform(-.004, .004)), H.d(l, f, -.15), .0138)
    for s in (1, -1):
        C.elip(H.p(s * .018, .060, -.132), (.026, .030, .034), H.R, k=.014)
        for a, b, r in ((.012, -.150, .0115), (.032, -.140, .0110), (.022, -.163, .0105), (.040, -.124, .0110)):
            cacho(C, H.p(s * a, .078 - .25 * a, b), H.d(s * a * 9, .9, -.4), r)
    # fita trançada na cabeça
    C.fio([H.p(.0885 * math.cos(t), -.016 + .1045 * math.sin(t), .066 - .008 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 41)], .0050, k=.002)

    saia(C, ((qe, je, te), (qd, jd, td)), je)
    # rolo do manto na borda da cintura, da direita (baixo) à esquerda (alto): acompanha a saia já esculpida e tapa o vão até o corpo
    ang = [math.radians(t) for t in np.linspace(0, 360, 49)]
    borda = []
    for a in ang:
        X, Y = math.sin(a), -math.cos(a); z = 1.045 + .045 * max(-1, min(1, X * 1.2))
        raios = np.arange(.06, .27, VOXEL)
        ix = np.round((X * raios - C.lo[0]) / VOXEL).astype(int); iy = np.round((.006 + Y * raios - C.lo[1]) / VOXEL).astype(int)
        borda.append((X, Y, z, raios[np.nonzero(C.D[ix, iy, int(round((z - C.lo[2]) / VOXEL))] < 0)[0][-1]]))
    for i, (rec, dz, r) in enumerate(((.010, .004, .027), (.034, .030, .026), (.062, .038, .026))):
        pts = [v(X * (R - rec), .006 + Y * (R - rec), z + dz + .007 * math.sin(3 * a + i * 1.7)) for a, (X, Y, z, R) in zip(ang, borda)]
        C.fio(pts, [r * (1 + .13 * math.sin(k * 2 * math.pi * 7 / 48 + i * 2)) for k in range(len(pts))], k=.010)
    # o pano que sobe pelas costas, cobre o ombro esquerdo e cai na frente até a coxa, em pontas
    cam = []
    for (topo, fr, a), ct in zip(frente, costas):
        xb = .105 + .075 * a
        queda = [v(xb, fr[-1][1] - .012, 1.12), v(xb + .004, -.152 + .055 * a * a, 1.00), v(xb + .008, -.176 + .055 * a * a, .86), v(xb + .010, -.180 + .055 * a * a, .74 - .10 * abs(math.sin(i + a * 7)))]
        cam.append(suaviza(list(reversed(ct)) + [topo] + fr + queda))
    for i, pts in enumerate(cam):
        pts = [p + v(0, 0, 0) for p in pts]
        C.fio(pts, [(.0185 if i % 2 == 0 else .0150) * (1 + .12 * math.sin(j * .55 + i)) for j in range(len(pts))], k=.009)
    # ponta do manto jogada para trás do ombro: cai rente às costas e por cima do rolo
    nivel = lambda z, folga: max(pele(C, x, z, False)[1] for x in (.10, .13, .16)) + folga
    y1, y2, y3 = nivel(1.28, -.004), nivel(1.08, .002), nivel(.95, .004)
    for x in (.105, .135, .160):                                              # enche o vão entre o pano e as costas
        C.fio([v(x, pele(C, x, 1.42, False)[1] - .035, 1.42), v(x, y1 - .045, 1.28), v(x, y2 - .048, 1.08)], .042, k=.02)
    for i in range(7):
        a = i / 6; x0 = .095 + .080 * a; c = -.022 * a * a
        C.fio(suaviza([costas[i][0], pele(C, x0, 1.44, False), v(x0, y1 + c, 1.28), v(x0 + .004, y2 + c, 1.08), v(x0 + .006, y3 + c, .96), v(x0 + .008, y3 + c, .86 - .05 * (i % 2) + .05 * a)]),
              .0180 if i % 2 else .0155, k=.014)
    return C.malha('zeus_denso'), dourados(cet, cab, eixo)


def dourados(cet, cab, eixo):
    """Cetro com botão de romã e raio de duas pontas (broto de lótus com línguas de fogo), numa malha só."""
    V, F = [], []
    def tubo(pts, rs, n=10):
        pts = [np.asarray(p, float) for p in pts]; b = len(V); ref = None
        for i, p in enumerate(pts):
            d = un(pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)])
            if ref is None: ref = v(1, 0, 0) if abs(d[0]) < .8 else v(0, 1, 0)
            u = un(ref - d * ref.dot(d)); ref = u; w = np.cross(d, u)
            V.extend(p + (u * math.cos(2 * math.pi * k / n) + w * math.sin(2 * math.pi * k / n)) * rs[i] for k in range(n))
        for i in range(len(pts) - 1):
            for k in range(n): F.append((b + i * n + k, b + i * n + (k + 1) % n, b + (i + 1) * n + (k + 1) % n, b + (i + 1) * n + k))
        F.append(tuple(range(b + n - 1, b - 1, -1))); m = b + (len(pts) - 1) * n; F.append(tuple(range(m, m + n)))
    X, Y = cet[0], cet[1]
    prof = [(.0, .016), (.02, .019), (.04, .0125), (1.96, .0115), (1.97, .020), (1.985, .020), (1.995, .013), (2.015, .027), (2.045, .038), (2.08, .038), (2.11, .024), (2.12, .013), (2.135, .019), (2.16, .004)]
    tubo([(X, Y, z) for z, _ in prof], [r for _, r in prof], 12)
    e = un(eixo); a = un(np.cross(e, v(0, 1, 0))); b2 = np.cross(e, a)
    tubo([cab + e * t for t in np.linspace(-.085, .085, 7)], [.016, .013, .0135, .014, .0135, .013, .016], 10)
    for s in (1, -1):
        P = lambda t, r, ang: cab + e * s * t + (a * math.cos(ang) + b2 * math.sin(ang)) * r
        tubo([cab + e * s * t for t in (.080, .092, .108, .130, .155)], [.017, .030, .035, .031, .020], 12)        # cálice
        tubo([cab + e * s * t for t in (.13, .17, .22, .28, .335)], [.019, .023, .020, .013, .001], 10)            # língua do meio
        for k in range(6):
            g = 2 * math.pi * k / 6
            tubo([P(.100, .022, g), P(.140, .050, g + .10), P(.185, .070, g + .25), P(.235, .062, g + .42), P(.290, .078, g + .55)], [.013, .0135, .0115, .0085, .001], 7)
    me = bpy.data.meshes.new('dourado'); me.from_pydata([tuple(p) for p in V], [], F); me.update()
    ob = bpy.data.objects.new('zeus_dourado', me); bpy.context.scene.collection.objects.link(ob)
    so(ob); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    bpy.ops.object.shade_smooth(); ob.select_set(False)
    print('DOURADO', sum(len(p.vertices) - 2 for p in me.polygons), 'tri')
    return ob


def material_dourado():
    """O mesmo desenho de cor do bronze, em tom de ouro gasto."""
    m = material_denso().copy(); m.name = 'dourado_denso'
    r = next(n for n in m.node_tree.nodes if n.type == 'VALTORGB' and len(n.color_ramp.elements) == 4).color_ramp
    for e, c in zip(r.elements, ((.16, .075, .015, 1), (.42, .23, .045, 1), (.62, .37, .085, 1), (.86, .58, .17, 1))): e.color = c
    mix = next(n for n in m.node_tree.nodes if n.type == 'MIX')
    for l in list(m.node_tree.links):
        if l.to_node == mix and l.to_socket == mix.inputs[0]: m.node_tree.links.remove(l)
    mix.inputs[0].default_value = 0
    return m


bpy.ops.wm.read_factory_settings(use_empty=True)
d, e = zeus()
if RAPIDO:
    for o, c in ((d, (.42, .25, .12, 1)), (e, (.80, .55, .15, 1))):
        m = bpy.data.materials.new('argila'); m.use_nodes = True; o.data.materials.append(m)
        b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = .5
else:
    b = preparar('zeus', d, e, material_denso()); e.data.materials[0] = material_dourado()
    cozinhar('zeus', b, d, e)
    bpy.data.objects.remove(d); bpy.data.objects.remove(e)
    so(b)
    bpy.ops.export_scene.gltf(filepath=SAIDA, export_format='GLB', export_yup=True, use_selection=True, export_image_format='JPEG', export_jpeg_quality=88)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(PASTA, 'Zeus.blend'))
    print('GLB', os.path.getsize(SAIDA), sum(len(p.vertices) - 2 for p in b.data.polygons), 'tri')
luzes()
foto('frente', (0, -8, 1.1), (0, 0, 1.1), 2.35)
foto('quina', (5, -6.5, 1.4), (0, 0, 1.1), 2.35)
foto('direita', (-6.5, -4.5, 1.4), (0, 0, 1.1), 2.35)
foto('costas', (1.5, 8, 1.4), (0, 0, 1.1), 2.35)
foto('rosto', (-1.2, -5, 1.75), (0, -.03, 1.70), .62)
