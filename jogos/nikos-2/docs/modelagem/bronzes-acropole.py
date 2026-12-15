# Gera modelos/acropole/bronzes.glb: três estátuas votivas de bronze da Acrópole (cidadão em oração, jovem atleta vencedor, Atena Hígia) (D-116).
# Aparência hipotética: de Atena Hígia resta a base assinada por Pirro; as outras duas são tipos genéricos. Modelos próprios, sem malha nem textura de terceiros.
# Usa as ferramentas de escultura de tiranicidas.py e o manto de zeus-eleutherios.py; novos são poses, pano curto, peplo, égide, elmo e objetos.
# Uso:  blender --background --factory-startup --python docs/modelagem/bronzes-acropole.py -- <pasta de trabalho> <saida.glb> [--rapido] [--so=nome]
# Eixos no Blender: a figura olha para -Y (vira +Z no Three.js); X+ = esquerda da figura; pés em z=0.
import os

aqui = os.path.dirname(os.path.abspath(__file__))
fonte = open(os.path.join(aqui, 'tiranicidas.py'), encoding='utf-8').read()
fonte = fonte.replace("{'harmodio': 1.60, 'aristogiton': 1.47}[nome]", '1.60').replace("{'harmodio': .118, 'aristogiton': .262}[nome]", '.02')
corte = lambda a, b, f=None: (f or fonte)[(f or fonte).index(a):(f or fonte).index(b)]
exec(corte('import bpy', '# ------------------------------------------------------------------ as duas figuras'))
exec(corte('# ------------------------------------------------------------------ material', 'bpy.ops.wm.read_factory_settings'))
manto_zeus = open(os.path.join(aqui, 'zeus-eleutherios.py'), encoding='utf-8').read()
TRIS = 8000

# ------------------------------------------------------------------ do Zeus: saia do himácion e o manto sobre o ombro
exec(corte('def dist_cone', 'def saia', manto_zeus))
SAIA = corte('def saia', 'def pele', manto_zeus)
exec(SAIA)
# a mesma saia, curta, presa na cintura
exec(SAIA.replace('def saia', 'def saia_curta').replace('barra = .185', 'barra = .600').replace('z - .34)', 'z - .72)').replace('fim = .80', 'fim = .90'))
exec(corte('def pele', 'def zeus', manto_zeus))

# o cidadão é o corpo do Zeus com outros braços e sem o cabelo comprido
Z = corte('def zeus', 'def dourados', manto_zeus)
BRACOS = corte('    # braço esquerdo erguido', '    cabeca(C, H', Z)
CABELO = corte('    # cabelo mais comprido', '    saia(C,', Z)
BRACOS_CIDADAO = '''    # braço esquerdo abaixado, mão no bastão de caminhada
    oe = tor.p(.184, -.006, -.006); ce = oe + un(v(.40, .02, -.92)) * .330; ant = un(v(.22, -.95, -.02)); pe_ = ce + ant * .262
    C.elip(tor.p(.150, -.006, .010), (.058, .052, .056), tor.R, k=.03)
    braco(C, oe, ce, pe_, v(.1, -1, .4))
    cet = punho(C, pe_, ant, v(0, 0, 1), v(-.9, -.35, 0))
    # braço direito: mão aberta erguida, o gesto de quem reza
    od = tor.p(-.186, -.006, -.004); cd = od + un(v(-.42, -.30, -.82)) * .330; antd = un(v(-.16, -.38, .90)); pd = cd + antd * .268
    braco(C, od, cd, pd, v(-.1, -1, .5))
    mao_aberta(C, pd, un(v(-.10, -.16, .97)), v(1, .1, 0), v(0, -1, .05))
'''
exec(Z.replace('def zeus', 'def cidadao').replace(BRACOS, BRACOS_CIDADAO).replace(CABELO, '').replace("C.malha('zeus_denso'), dourados(cet, cab, eixo)", "C.malha('cidadao_denso'), bastao(cet)"))


# ------------------------------------------------------------------ objetos na mão (malha simples, junta com a figura)
class Objeto:
    def __init__(s): s.V, s.F = [], []
    def tubo(s, pts, rs, n=10, achata=1.0):
        pts = [np.asarray(p, float) for p in pts]; b = len(s.V); ref = None
        for i, p in enumerate(pts):
            d = un(pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)])
            if ref is None: ref = v(1, 0, 0) if abs(d[0]) < .8 else v(0, 1, 0)
            u = un(ref - d * ref.dot(d)); ref = u; w = np.cross(d, u)
            s.V.extend(p + (u * math.cos(2 * math.pi * k / n) + w * achata * math.sin(2 * math.pi * k / n)) * rs[i] for k in range(n))
        for i in range(len(pts) - 1):
            for k in range(n): s.F.append((b + i * n + k, b + i * n + (k + 1) % n, b + (i + 1) * n + (k + 1) % n, b + (i + 1) * n + k))
        s.F.append(tuple(range(b + n - 1, b - 1, -1))); m = b + (len(pts) - 1) * n; s.F.append(tuple(range(m, m + n)))
    def torno(s, c, eixo, perfil, n=28):
        s.tubo([np.asarray(c, float) + un(eixo) * t for t, _ in perfil], [r for _, r in perfil], n)
    def malha(s, nome):
        me = bpy.data.meshes.new(nome); me.from_pydata([tuple(p) for p in s.V], [], s.F); me.update()
        ob = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(ob)
        so(ob); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
        bpy.ops.object.shade_smooth(); ob.select_set(False); return ob


def bastao(m):
    o = Objeto(); z = np.linspace(0, 1.32, 9)
    o.tubo([v(m[0] + .006 * math.sin(a * 5), m[1] + .005 * math.sin(a * 7 + 1), a) for a in z], [.011 + .0015 * (i % 2) for i in range(9)], 9)
    o.tubo([v(m[0] - .085, m[1], 1.335), v(m[0], m[1], 1.325), v(m[0] + .085, m[1], 1.335)], [.013, .017, .013], 9)      # travessa, para apoiar o corpo
    return o.malha('bastao')


def atleta():
    """Vencedor: disco junto ao corpo, na mão esquerda; a direita aberta à frente. Coroa de folhas. Pano curto na cintura."""
    C = Campo((-.66, -.46, -.02), (.62, .42, 2.10))
    pel = Quadro((.012, 0, .985), 6, (.07, 0, 1)); tor = Quadro((-.004, .004, 1.510), -5, (-.05, -.01, 1))
    tronco(C, pel, tor)
    qe, qd = pel.p(.088, .005, -.015), pel.p(-.088, .005, -.015)
    te, td = v(.085, .015, .075), v(-.170, -.075, .075)                      # apoio na esquerda; direita livre
    je, jd = ik(qe, te, .47, .455, (.1, -1, 0)), ik(qd, td, .47, .455, (-.25, -1, 0))
    for q, j, t, fr, pe, h in ((qe, je, te, (.1, -1, 0), (.16, -1), -1), (qd, jd, td, (-.2, -1, 0), (-.38, -1), 1)):
        _, _, P = perna(C, q, j, t, v(*fr), pe); dedos_pe(C, P, h)
    H = Quadro((-.004, -.030, 1.790), 10, (.03, -.03, 1), -5)
    # braço esquerdo solto, segurando o disco pela borda
    oe = tor.p(.186, -.006, -.010); ce = oe + un(v(.30, .06, -.95)) * .335; ant = un(v(.06, -.32, -.94)); pe_ = ce + ant * .270
    C.elip(tor.p(.152, -.006, .010), (.056, .052, .056), tor.R, k=.03)
    braco(C, oe, ce, pe_, v(.1, -1, 0))
    cab = punho(C, pe_, ant, v(0, -1, .1), v(-1, 0, 0))
    # braço direito meio dobrado, mão aberta à frente, em gesto calmo
    od = tor.p(-.186, -.006, -.004); cd = od + un(v(-.34, .10, -.93)) * .335; antd = un(v(-.14, -.93, .02)); pd = cd + antd * .268
    braco(C, od, cd, pd, v(-.1, -1, .3))
    mao_aberta(C, pd, un(v(-.02, -1, .06)), v(.25, 0, 1), v(1, 0, -.15))
    cabeca(C, H, tor.p(.0, -.016, .035), False)
    # coroa de folhas de oliveira
    an = [H.p(.094 * math.cos(t), -.016 + .110 * math.sin(t), .064 + .010 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 41)]
    C.fio(an, .0065, k=.003)
    for i in range(40):
        a, b = an[i], an[i + 1]; d = un(b - a) * (1 if i < 10 or i >= 30 else -1); fora = un(a - H.p(0, -.016, .064))
        for s in (1, -1):
            c = a + H.u * .012 * s + fora * .008; e = un(d * .8 + H.u * .62 * s + fora * .25); n = un(fora - e * fora.dot(e))
            C.elip(c + e * .012, (.0070, .0200, .0034), np.stack([np.cross(e, n), e, n]), k=.0015)
    saia_curta(C, ((qe, je, te), (qd, jd, td)), jd)
    o = Objeto(); c = cab + v(.004, 0, -.070); n = un(v(1, .12, .10))
    o.torno(c - n * .016, n, [(0, .020), (.003, .062), (.008, .100), (.0125, .112), (.0195, .112), (.024, .100), (.029, .062), (.032, .020)], 32)
    return C.malha('atleta_denso'), o.malha('disco')


def peplos(C, pernas, jl):
    """Vestido de lã das mulheres áticas: saia em caneluras fundas, sobrepano até o quadril e cinto por cima. Esconde o corpo esculpido."""
    sl, g = C._janela(v(-.40, -.36, .02), v(.40, .36, 1.60)); x, y, z = g
    env = None
    for q, j, t in pernas:
        d = une(dist_cone(g, q, j, .118, .104), dist_cone(g, j, v(t[0], t[1], .03), .104, .112), .05); env = d if env is None else une(env, d, .20)
    env = une(env, dist_cone(g, v(0, .020, 1.0), v(.0, .030, .05), .140, .155), .10)
    env = une(env, dist_cone(g, v(-.050, .004, 1.10), v(.050, .004, 1.10), .112, .112), .12)          # cintura
    env = une(env, dist_cone(g, v(-.070, -.004, 1.36), v(.070, -.004, 1.36), .116, .116), .13)        # peito
    env = une(env, dist_cone(g, v(-.140, .004, 1.500), v(.140, .004, 1.500), .062, .062), .07)        # ombros
    for s in (1, -1): env = une(env, dist_cone(g, v(s * .076, -.092, 1.372), v(s * .078, -.080, 1.362), .050, .050), .05)
    th = np.arctan2(y - np.float32(.01), x)
    liso = np.exp(-(((x - jl[0]) / .075) ** 2 + ((z - jl[2] + .02) / .30) ** 2)) * (y < .02)          # perna livre marca o pano
    fase = 17 * th + .8 * np.sin(2 * th + 1.2 * z) + .5 * np.sin(5 * th + 1)
    prega = (np.sin(fase * .5) ** 2 + .006) ** .45
    d = env - .004 - (.012 + .026 * degrau(1.0, .45, z)) * (1 - .88 * liso) * prega
    d = np.maximum(d, (.032 + .010 * prega - z) * .8)
    d = np.maximum(d, (z - 1.30) * .8)
    C._por(sl, (d / 1.5).astype(np.float32), .006, '+')
    # sobrepano: cai dos ombros até o quadril, apertado pelo cinto, com a barra em ziguezague
    f2 = 14 * th + 1.2 * np.sin(2 * th + 3 * z); p2 = (np.sin(f2 * .5) ** 2 + .01) ** .5
    aperto = np.exp(-((z - 1.130) / .030) ** 2)
    v_gola = .040 * np.exp(-(x / .07) ** 2) * (y < 0)
    d2 = env - .018 - .020 * degrau(1.12, .98, z) - (.006 + .016 * degrau(1.30, 1.0, z)) * p2 + .016 * aperto - .010 * np.exp(-((z - 1.185) / .030) ** 2)
    d2 = np.maximum(d2, (.955 + .030 * np.abs(np.sin(f2 * .5)) + .03 * np.abs(x) / .2 - z) * .8)
    d2 = np.maximum(d2, (z - 1.545 + v_gola) * .8)
    C._por(sl, (d2 / 1.5).astype(np.float32), .005, '+')
    # cinto com laço
    anel = []
    for a in np.linspace(0, 2 * math.pi, 41):
        X, Y = math.cos(a), math.sin(a); r = np.arange(.05, .26, VOXEL); i = lambda p, e: np.clip(np.round((p - C.lo[e]) / VOXEL).astype(int), 0, C.n[e] - 1)
        R = r[np.nonzero(C.D[i(X * r, 0), i(.004 + Y * r, 1), int(round((1.130 - C.lo[2]) / VOXEL))] < 0)[0][-1]]; anel.append(v(X * R, .004 + Y * R, 1.130))
    C.fio(anel, .0095, k=.003)
    f = anel[30]
    for s in (1, -1): C.fio([f, f + v(s * .030, -.012, .014), f + v(s * .034, -.010, -.010), f], .0062, k=.002); C.fio([f, f + v(s * .012, -.008, -.045), f + v(s * .020, -.004, -.085)], .0060, k=.002)
    # égide: gola de escamas com cobrinhas na borda e a cabeça da Górgona
    rr = np.sqrt((x / 1.15) ** 2 + (z - 1.50) ** 2); ang = np.arctan2(x, 1.50 - z)
    esc = np.abs(np.sin(rr * 95)) * .0035 + .0030 * np.abs(np.cos(ang * 15 + np.floor(rr * 95 / np.pi) * np.pi / 2))
    d3 = env - .030 - esc; lim = .175 + .012 * np.cos(ang * 10)
    d3 = np.maximum(d3, (rr - lim) * .8); d3 = np.maximum(d3, (z - 1.545 + v_gola) * .8)
    C._por(sl, (d3 / 1.5).astype(np.float32), .003, '+')
    for frente in (True, False):
        for i in range(9):
            a = math.radians(-68 + 17 * i); X, Zc = 1.15 * .180 * math.sin(a), 1.50 - .180 * math.cos(a)
            if abs(X) > .168: continue
            p = pele(C, X, Zc, frente); s = -1 if frente else 1; l = 1 if X >= 0 else -1
            C.fio([p, p + v(l * .012, s * .012, -.016), p + v(-l * .004, s * .016, -.030), p + v(l * .010, s * .020, -.042)], [.0065, .0062, .0056, .0066], k=.002)
    p = pele(C, 0, 1.385, True); R = np.eye(3)
    C.elip(p, (.044, .022, .047), R, k=.004)
    for s in (1, -1):
        C.elip(p + v(s * .016, -.020, .011), (.0080, .0065, .0060), R, k=.001); C.elip(p + v(s * .026, -.014, -.008), (.013, .010, .012), R, k=.003)
    C.elip(p + v(0, -.024, -.003), (.0065, .0090, .0130), R, k=.002); C.fio([p + v(-.019, -.017, -.021), p + v(0, -.021, -.025), p + v(.019, -.017, -.021)], .0032, k=.001, modo='-')
    for i in range(12):
        a = math.radians(-120 + 240 * i / 11); C.elip(p + v(.047 * math.sin(a), -.005, .050 * math.cos(a)), (.0110, .0110, .0110), R, k=.002)


def elmo(C, H):
    """Elmo ático: casco justo com proteção de testa e de nuca, e penacho alto; o rosto fica à mostra."""
    sl, g = C._janela(H.o - .24, H.o + .30)
    q = [g[i] - np.float32(H.o[i]) for i in range(3)]
    l, f, u = (sum(q[i] * np.float32(e[i]) for i in range(3)) for e in (H.l, H.f, H.u))
    f0 = f + .016; u0 = u - .034
    k = np.sqrt((l / .113) ** 2 + (f0 / .135) ** 2 + (u0 / .128) ** 2)
    d = (k - 1) * .115
    borda = .046 + .022 * np.clip(f0 / .12, 0, 1) - .100 * degrau(-.01, -.10, f0)                    # sobe na testa, desce na nuca
    C._por(sl, np.maximum(d, (borda - u) * .85).astype(np.float32), .003, '+')
    faixa_ = np.maximum(np.maximum((k - 1.045) * .115, (borda - u) * .85), (u - borda - .016) * .85)  # friso da borda
    C._por(sl, faixa_.astype(np.float32), .003, '+')
    arco = [(.112, .120), (.085, .172), (.030, .205), (-.040, .208), (-.105, .175), (-.150, .110), (-.172, .030), (-.178, -.050), (-.170, -.120)]
    C.fio([H.p(0, a * .93, b * .93 - .004) for a, b in arco[:6]], .010, k=.006)                          # suporte
    for i in range(5):
        e = (i - 2) * .0085
        C.fio(suaviza([H.p(e, a, b) for a, b in arco], 3), [.0135 + .006 * math.sin(min(1, j / 10) * 1.57) + .0018 * (j % 2) for j in range(3 * 8 + 1)], k=.004)
    for s in (1, -1): C.fio([H.p(s * .108, .045, .060), H.p(s * .116, .020, .085), H.p(s * .114, -.020, .085), H.p(s * .113, -.030, .065)], .0052, k=.002)   # voluta da têmpora


def atena():
    C = Campo((-.66, -.66, -.02), (.66, .42, 2.12))
    pel = Quadro((-.012, 0, .985), -5, (-.04, 0, 1)); tor = Quadro((.000, .004, 1.505), 4, (.03, 0, 1))
    qe, qd = pel.p(.080, .005, -.015), pel.p(-.080, .005, -.015)
    td, te = v(-.085, .015, .075), v(.130, -.075, .075)
    jd, je = ik(qd, td, .47, .455, (-.1, -1, 0)), ik(qe, te, .47, .455, (.22, -1, 0))
    for q, j, t, fr, pe, h in ((qe, je, te, (.2, -1, 0), (.30, -1), -1), (qd, jd, td, (-.1, -1, 0), (-.14, -1), 1)):
        _, _, P = perna(C, q, j, t, v(*fr), pe); dedos_pe(C, P, h)
    C.elip(v(0, 0, 1.30), (.12, .08, .26), k=.02)                             # miolo, debaixo do vestido
    peplos(C, ((qe, je, te), (qd, jd, td)), je)
    # braço esquerdo erguido, com a lança
    oe = tor.p(.172, -.004, .004); ce = oe + un(v(.84, -.26, -.10)) * .300; ant = un(v(.16, -.24, .95)); pe_ = ce + ant * .255
    braco(C, oe, ce, pe_, v(.1, -.3, 1)); lan = punho(C, pe_, ant, v(0, 0, 1), v(.35, -1, 0))
    # braço direito à frente, com a tigela das oferendas (fíala)
    od = tor.p(-.172, -.004, -.010); cd = od + un(v(-.34, .02, -.94)) * .310; antd = un(v(-.16, -.97, .10)); pd = cd + antd * .255
    braco(C, od, cd, pd, v(-.1, -1, .3)); mao_aberta(C, pd, un(v(-.10, -1, .02)), v(-1, -.1, .1), v(0, .1, 1))
    for s in (1, -1):                                                        # broches e a beira do vestido no braço
        b = tor.p(s * .128, .012, .050); C.elip(b, (.014, .014, .010), k=.003)
    H = Quadro((.004, -.026, 1.775), -7, (-.02, -.02, 1), -4)
    cabeca(C, H, tor.p(.0, -.012, .030), False)
    elmo(C, H)
    # cabelo comprido, preso, caindo pelas costas
    for i in range(7):
        a = (i - 3) / 3; topo = H.p(.062 * a, -.088 + .020 * abs(a), -.050); z1, z2, z3 = 1.56, 1.45, 1.34 - .03 * (1 - abs(a))
        cam = [topo, v(.060 * a, topo[1] + .012, 1.64)] + [v(.056 * a, pele(C, .056 * a, zz, False)[1] + .010, zz) for zz in (1.50, 1.42)] + [v(.048 * a, pele(C, .048 * a, z3, False)[1] + .008, z3)]
        pts = suaviza(cam, 6); C.fio(pts, [.0165 + .0030 * math.sin(j * 1.25 + i * 1.5) for j in range(len(pts))], k=.005)
    o = Objeto(); x, y = lan[0], lan[1]
    o.tubo([v(x, y, z) for z in (0, .05, .07, 1.1, 2.18, 2.20, 2.25)], [.004, .012, .0100, .0105, .0090, .0150, .0130], 9)
    o.tubo([v(x, y, z) for z in (2.24, 2.29, 2.35, 2.44, 2.53)], [.010, .024, .034, .022, .001], 8, .38)
    m = pd + un(v(-.10, -1, .02)) * .085 + v(0, 0, .022)
    o.torno(m, v(0, 0, 1), [(0, .022), (.006, .052), (.018, .082), (.030, .098), (.034, .098), (.032, .092), (.018, .070), (.012, .030), (.022, .016), (.024, .004)], 26)
    return C.malha('atena_denso'), o.malha('lanca_fiala')


bpy.ops.wm.read_factory_settings(use_empty=True)
luzes()
so_uma = [a[5:] for a in args if a.startswith('--so=')]
prontas = []
for nome, f, h in (('cidadao', cidadao, 1.0), ('atleta', atleta, 1.0), ('atena', atena, 1.2)):
    if so_uma and nome not in so_uma: continue
    d, e = f()
    if RAPIDO:
        m = bpy.data.materials.new('argila'); m.use_nodes = True
        b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (.42, .25, .12, 1); b.inputs['Roughness'].default_value = .5
        for o in (d, e): o.data.materials.append(m)
    else:
        b = preparar(nome, d, e, material_denso())
        for o in bpy.data.objects: o.hide_render = o.type == 'MESH' and o not in (d, e, b)
        cozinhar(nome, b, d, e); d.hide_render = e.hide_render = True
    foto(nome + '-frente', (0, -8, 1.12), (0, 0, 1.12), 2.6); foto(nome + '-quina', (5, -6.5, 1.5), (0, 0, 1.12), 2.6)
    foto(nome + '-costas', (-2.5, 8, 1.5), (0, 0, 1.12), 2.6); foto(nome + '-rosto', (-1.2, -5, 1.75), (0, -.03, 1.66), .80)
    bpy.data.objects.remove(d); bpy.data.objects.remove(e)
    if not RAPIDO: prontas.append(b); b.hide_render = True
if prontas:
    so(*prontas)
    bpy.ops.export_scene.gltf(filepath=SAIDA, export_format='GLB', export_yup=True, use_selection=True, export_image_format='JPEG', export_jpeg_quality=84)
    print('GLB', os.path.getsize(SAIDA), sum(len(p.vertices) - 2 for b in prontas for p in b.data.polygons), 'tri')
