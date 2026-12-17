# Gera modelos/agora/tiranicidas.glb: Harmódio e Aristogíton (bronze), segundo a prancha
# docs/referencia/"Infográfico dos Tiranicidas em Atenas.png". Modelo próprio, sem malha nem textura de terceiros.
# Uso:  blender --background --python docs/modelagem/tiranicidas.py -- <pasta de trabalho> <saida.glb> [--rapido]
# As figuras são esculpidas num campo de distância (músculos, cachos e pregas somados com fusão suave), viram malha densa,
# são reduzidas para o jogo e recebem relevo e pátina "assados" da malha densa.
# Eixos no Blender: X = leste (para onde o grupo avança), -Y = sul (lado de quem olha), Z = altura, pés em z=0.
import bpy, sys, os, math
import numpy as np
import openvdb

args = sys.argv[sys.argv.index('--') + 1:]
PASTA, SAIDA = args[0], args[1]
RAPIDO = '--rapido' in args
VOXEL = 0.006 if RAPIDO else 0.0028
TRIS = 9900          # por figura (a prancha pede até 20 mil no conjunto)
TEX = 1024
os.makedirs(PASTA, exist_ok=True)
rng = np.random.default_rng(514)


def v(*a): return np.array(a, dtype=float)
def un(a): a = np.asarray(a, float); return a / np.linalg.norm(a)


class Quadro:
    """Referencial de uma parte do corpo: l = esquerda da figura, f = frente, u = cima."""
    def __init__(s, o, azimute, cima=(0, 0, 1), inclina=0.0):
        s.o = v(*o)
        a = math.radians(azimute)          # 0 = olha para o sul (-Y), 90 = para o leste (+X)
        f = v(math.sin(a), -math.cos(a), 0)
        u = un(cima)
        f = un(f - u * f.dot(u))
        l = np.cross(u, f)
        c, t = math.cos(math.radians(inclina)), math.sin(math.radians(inclina))   # + = olha para cima
        s.f, s.u, s.l = f * c + u * t, u * c - f * t, l

    def p(s, l, f, u): return s.o + s.l * l + s.f * f + s.u * u
    def d(s, l, f, u): return s.l * l + s.f * f + s.u * u
    @property
    def R(s): return np.stack([s.l, s.f, s.u])


class Campo:
    corpo = 1.0          # engrossa tronco e membros (os heróis da prancha são encorpados)
    def __init__(s, lo, hi):
        s.lo = v(*lo)
        s.n = np.ceil((v(*hi) - s.lo) / VOXEL).astype(int)
        s.eixos = [(s.lo[i] + np.arange(s.n[i]) * VOXEL).astype(np.float32) for i in range(3)]
        s.D = np.full(s.n, 0.2, dtype=np.float32)

    def _janela(s, lo, hi):
        a = np.clip(np.floor((lo - s.lo) / VOXEL).astype(int), 0, s.n)
        b = np.clip(np.ceil((hi - s.lo) / VOXEL).astype(int) + 1, 0, s.n)
        if (b <= a).any(): return None, None
        sl = tuple(slice(a[i], b[i]) for i in range(3))
        return sl, (s.eixos[0][sl[0]][:, None, None], s.eixos[1][sl[1]][None, :, None], s.eixos[2][sl[2]][None, None, :])

    def _por(s, sl, d, k, modo):
        A = s.D[sl]
        if modo == '-':
            h = np.maximum(k - np.abs(A + d), 0) / k
            s.D[sl] = np.maximum(A, -d) + h * h * k * .25
        else:
            h = np.maximum(k - np.abs(A - d), 0) / k
            s.D[sl] = np.minimum(A, d) - h * h * k * .25

    def elip(s, c, r, R=None, k=.02, modo='+'):
        c, r = np.asarray(c, float), np.asarray(r, float) * (s.corpo if modo == '+' else 1)
        R = np.eye(3) if R is None else R
        m = k + .012
        ext = np.sqrt(((R * (r + m)[:, None]) ** 2).sum(0))
        sl, g = s._janela(c - ext, c + ext)
        if sl is None: return
        x, y, z = (g[i] - np.float32(c[i]) for i in range(3))
        k0 = k1 = 0
        for i in range(3):
            q = x * np.float32(R[i, 0]) + y * np.float32(R[i, 1]) + z * np.float32(R[i, 2])
            k0 = k0 + (q / np.float32(r[i])) ** 2
            k1 = k1 + (q / np.float32(r[i] ** 2)) ** 2
        k0, k1 = np.sqrt(k0), np.sqrt(k1)
        s._por(sl, k0 * (k0 - 1) / np.maximum(k1, 1e-5), k, modo)

    def cone(s, a, b, ra, rb, k=.02, modo='+'):
        a, b = np.asarray(a, float), np.asarray(b, float)
        if modo == '+': ra, rb = ra * s.corpo, rb * s.corpo
        m = max(ra, rb) + k + .012
        sl, g = s._janela(np.minimum(a, b) - m, np.maximum(a, b) + m)
        if sl is None: return
        ba = b - a
        pa = [g[i] - np.float32(a[i]) for i in range(3)]
        h = np.clip(sum(pa[i] * np.float32(ba[i]) for i in range(3)) / np.float32(ba.dot(ba) + 1e-12), 0, 1)
        d = np.sqrt(sum((pa[i] - h * np.float32(ba[i])) ** 2 for i in range(3))) - (np.float32(ra) + h * np.float32(rb - ra))
        s._por(sl, d, k, modo)

    def fio(s, pts, rs, k=.02, modo='+'):
        """Cordão por vários pontos: os trechos se unem antes de fundir com o resto (sem nós nas emendas)."""
        if np.isscalar(rs): rs = [rs] * len(pts)
        P = np.asarray(pts, float); m = max(rs) + k + .012
        sl, g = s._janela(P.min(0) - m, P.max(0) + m)
        if sl is None: return
        D = None
        for a, b, ra, rb in zip(P, P[1:], rs, rs[1:]):
            ba = b - a; pa = [g[i] - np.float32(a[i]) for i in range(3)]
            h = np.clip(sum(pa[i] * np.float32(ba[i]) for i in range(3)) / np.float32(ba.dot(ba) + 1e-12), 0, 1)
            d = np.sqrt(sum((pa[i] - h * np.float32(ba[i])) ** 2 for i in range(3))) - (np.float32(ra) + h * np.float32(rb - ra))
            D = d if D is None else np.minimum(D, d)
        s._por(sl, D, k, modo)

    def rosca(s, c, n, R, r, k=.004, modo='+'):
        """Anel (cacho em caracol) de centro c, eixo n."""
        c, n = np.asarray(c, float), un(n)
        m = R + r + k + .008
        sl, g = s._janela(c - m, c + m)
        if sl is None: return
        p = [g[i] - np.float32(c[i]) for i in range(3)]
        h = sum(p[i] * np.float32(n[i]) for i in range(3))
        rho = np.sqrt(np.maximum(sum(q * q for q in p) - h * h, 0))
        s._por(sl, np.sqrt((rho - np.float32(R)) ** 2 + h * h) - np.float32(r), k, modo)

    def malha(s, nome):
        gr = openvdb.FloatGrid(background=0.2)
        gr.copyFromArray(s.D)
        pts, quads = gr.convertToQuads(isovalue=0.0)
        pts = pts * VOXEL + s.lo
        me = bpy.data.meshes.new(nome)
        me.vertices.add(len(pts)); me.vertices.foreach_set('co', pts.astype(np.float32).ravel())
        me.loops.add(len(quads) * 4); me.loops.foreach_set('vertex_index', quads[:, ::-1].astype(np.int32).ravel())
        me.polygons.add(len(quads)); me.polygons.foreach_set('loop_start', np.arange(len(quads), dtype=np.int32) * 4)
        me.update(); me.validate()
        ob = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(ob)
        # só a peça principal (tira bolhas soltas)
        bpy.context.view_layer.objects.active = ob; ob.select_set(True)
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        ob.select_set(False)
        print('DENSA', nome, len(me.vertices), 'v')
        return ob


def ik(a, b, la, lb, polo):
    """Articulação do meio entre a e b, dobrada na direção do polo."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a; L = min(np.linalg.norm(d), (la + lb) * .9995); e = un(d)
    x = (la * la - lb * lb + L * L) / (2 * L)
    h = math.sqrt(max(la * la - x * x, 0))
    p = np.asarray(polo, float); p = un(p - e * p.dot(e))
    return a + e * x + p * h


def eixo_osso(a, b, frente):
    """Matriz (lado, frente, comprimento) de um osso."""
    u = un(b - a); f = np.asarray(frente, float); f = un(f - u * f.dot(u))
    return np.stack([np.cross(f, u), f, u])


class Osso:
    def __init__(s, a, b, frente):
        s.a, s.b, s.L, s.R = np.asarray(a, float), np.asarray(b, float), np.linalg.norm(b - a), eixo_osso(a, b, frente)
    def p(s, t, lado=0, frente=0): return s.a + (s.b - s.a) * t + s.R[0] * lado + s.R[1] * frente


# ------------------------------------------------------------------ partes do corpo
def tronco(C, pel, tor, e=1.0):
    C.corpo = 1.05
    # bacia e glúteos
    C.elip(pel.p(0, .0, .035), (.158, .106, .120), pel.R, k=.04)
    for s in (1, -1):
        C.elip(pel.p(s * .074, -.056, -.026), (.086, .080, .104), pel.R, k=.034)
        C.elip(pel.p(s * .106, .022, .112), (.052, .078, .052), pel.R, k=.034)          # oblíquos sobre a crista (marca grega)
    # cintura e costelas
    meio = (pel.p(0, 0, .13) + tor.p(0, 0, -.30)) / 2
    C.elip(meio, (.139, .101, .185), tor.R, k=.06)
    C.elip(tor.p(0, -.002, -.175), (.160, .117, .210), tor.R, k=.05)
    C.elip(tor.p(0, -.012, -.035), (.150, .075, .075), tor.R, k=.04)
    for s in (1, -1):
        # peitoral, grande dorsal, escápula, trapézio, clavícula
        C.elip(tor.p(s * .076, .076, -.115), (.086, .050, .068), tor.R, k=.017)
        C.elip(tor.p(s * .118, .062, -.075), (.066, .038, .048), tor.R, k=.022)
        C.elip(tor.p(s * .122, -.036, -.205), (.050, .070, .165), tor.R, k=.040)
        C.elip(tor.p(s * .082, -.083, -.110), (.064, .034, .088), tor.R, k=.030)
        C.cone(tor.p(s * .030, -.030, .085), tor.p(s * .155, -.018, .022), .042, .034, k=.03)
        C.cone(tor.p(s * .018, .050, .000), tor.p(s * .150, .022, .026), .011, .011, k=.016)
        # eretores da coluna
        C.fio([tor.p(s * .030, -.088, -.12), tor.p(s * .030, -.085, -.28), pel.p(s * .034, -.080, .09)], [.026, .032, .028], k=.034)
        # serrátil
        for i in range(3):
            C.elip(tor.p(s * (.140 - .006 * i), .050 - .012 * i, -.195 - .036 * i), (.017, .032, .013), tor.R, k=.018)
    # abdome: três fileiras + baixo-ventre
    for s in (1, -1):
        for i, (t, w, h) in enumerate(((.18, .036, .030), (.42, .036, .030), (.66, .034, .030))):
            a, b = tor.p(s * .036, .097, -.225), pel.p(s * .034, .092, .075)
            C.elip(a + (b - a) * t, (w + .003, .021, h + .003), tor.R, k=.015)
        C.elip(pel.p(s * .030, .078, .040), (.046, .030, .070), pel.R, k=.028)
        # linha da virilha
        C.cone(pel.p(s * .128, .078, .070), pel.p(s * .032, .098, -.045), .006, .008, k=.016, modo='-')
    C.corpo = 1.0
    # sulcos: esterno, linha alba, umbigo, espinha
    C.fio([tor.p(0, .128, -.06), tor.p(0, .124, -.17)], .006, k=.016, modo='-')
    C.fio([tor.p(0, .126, -.22), (tor.p(0, .124, -.25) + pel.p(0, .124, .13)) / 2, pel.p(0, .121, .10)], .003, k=.012, modo='-')
    C.elip(pel.p(0, .114, .100), (.006, .010, .007), pel.R, k=.008, modo='-')
    C.fio([tor.p(0, -.122, -.05), tor.p(0, -.126, -.2), pel.p(0, -.116, .11)], .009, k=.022, modo='-')
    C.cone(pel.p(0, -.150, .02), pel.p(0, -.125, -.10), .004, .008, k=.014, modo='-')
    # nudez heroica, resolvida de modo discreto
    C.elip(pel.p(0, .088, -.052), (.026, .021, .022), pel.R, k=.012)
    C.elip(pel.p(0, .104, -.066), (.010, .011, .020), pel.R, k=.008)


def perna(C, quadril, joelho, torn, frente_coxa, frente_pe):
    cx, cn = Osso(quadril, joelho, frente_coxa), Osso(joelho, torn, frente_coxa)
    C.corpo = 1.13
    C.cone(cx.p(0), cx.p(1), .086, .049, k=.035)
    C.elip(cx.p(.14), (.086, .092, .150), cx.R, k=.040)
    for lado in (1, -1):
        C.elip(cx.p(.50, lado * .034, .022), (.047, .050, .170), cx.R, k=.017)
        C.elip(cx.p(.80, lado * .033, .020), (.027, .028, .062), cx.R, k=.012)          # gota acima do joelho
        C.elip(cx.p(.52, lado * .026, -.038), (.039, .042, .160), cx.R, k=.024)          # posteriores
        C.elip(cn.p(.26, lado * .025, -.032), (.035, .040, .108), cn.R, k=.024)          # gêmeos
        C.elip(cn.p(.985, lado * .030, .0), (.011, .015, .017), cn.R, k=.012)            # maléolos
    C.elip(cx.p(.42, 0, .048), (.034, .034, .180), cx.R, k=.020)                         # reto femoral
    C.elip(cx.p(1.0, 0, .026), (.030, .026, .036), cx.R, k=.012)                         # patela
    C.elip(cn.p(.02, 0, -.006), (.044, .044, .050), cn.R, k=.02)
    C.cone(cn.p(0), cn.p(1), .045, .031, k=.03)
    C.elip(cn.p(.36, .012, .016), (.020, .024, .150), cn.R, k=.022)                      # tibial
    C.cone(cn.p(.60, 0, -.026), cn.p(1.02, 0, -.030), .016, .012, k=.016)                # tendão de Aquiles
    C.corpo = 1.04
    # pé
    f = un(v(frente_pe[0], frente_pe[1], 0)); l = np.cross(v(0, 0, 1), f); R = np.stack([l, f, v(0, 0, 1)])
    q = v(torn[0], torn[1], 0)
    P = lambda a, b, c: q + l * a + f * b + v(0, 0, c)
    C.elip(P(0, -.030, .034), (.028, .034, .036), R, k=.034)
    C.cone(P(0, .002, .070), P(0, .100, .032), .037, .029, k=.035)
    C.elip(P(0, .100, .022), (.042, .052, .022), R, k=.02)
    C.cone(P(0, -.030, .020), P(0, .090, .018), .022, .020, k=.02)
    C.cone(P(-.012, -.020, .016), P(-.020, .090, .016), .017, .017, k=.015)
    C.corpo = 1.0
    return l, f, P


def dedos_pe(C, P, hálux):
    for i in range(5):
        x = hálux * (.031 - .0155 * i); a = .172 - .006 * i - .003 * i * i
        r = .0125 if i == 0 else .0085
        C.cone(P(x * .92, .115, .020), P(x * 1.06, a, r + .001), r * 1.05, r, k=.006)


def braco(C, omb, cot, pulso, frente):
    """Braço e antebraço; 'frente' é o lado do bíceps."""
    a, b = Osso(omb, cot, frente), Osso(cot, pulso, frente)
    C.corpo = 1.13
    C.cone(a.p(0), a.p(1), .053, .039, k=.035)
    C.elip(a.p(.10, 0, 0), (.064, .065, .100), a.R, k=.022)                              # deltoide
    C.elip(a.p(.58, 0, .020), (.040, .038, .102), a.R, k=.016)                           # bíceps
    C.elip(a.p(.52, .010, -.022), (.040, .038, .115), a.R, k=.016)                       # tríceps
    C.elip(a.p(1.0, 0, -.008), (.034, .030, .034), a.R, k=.018)
    C.cone(b.p(0), b.p(1), .038, .0255, k=.03)
    C.elip(b.p(.24, .015, .008), (.028, .030, .095), b.R, k=.020)
    C.elip(b.p(.26, -.015, .004), (.026, .030, .090), b.R, k=.020)
    C.corpo = 1.0
    return b


def punho(C, pulso, dir_braco, eixo, palma):
    """Mão fechada: 'eixo' é o da espada (para o polegar), 'palma' é o lado para onde os dedos dobram."""
    d = un(dir_braco); e = un(eixo); e = un(e - d * e.dot(d) * .6)
    n = un(np.asarray(palma, float) - e * np.asarray(palma, float).dot(e)); d2 = un(np.cross(n, e)); d2 = d2 if d2.dot(d) > 0 else -d2
    c = pulso + d * .058
    R = np.stack([e, d2, n])
    C.cone(pulso, pulso + d * .03, .0225, .026, k=.02)
    C.elip(c - n * .006, (.042, .044, .020), R, k=.014)
    for i in range(4):
        o = c + e * (.031 - .0205 * i) + d2 * .030
        C.fio([o - n * .004, o + d2 * .016 + n * .016, o + d2 * .004 + n * .038, o - d2 * .022 + n * .038], [.0115, .0110, .0105, .0095], k=.004)
    C.fio([pulso + d * .026 + e * .024 + n * .008, c + e * .046 + n * .022, c + e * .036 + d2 * .016 + n * .046], [.015, .013, .011], k=.006)
    return c + n * .018 + d2 * .012         # centro da empunhadura


def mao_aberta(C, pulso, dir_braco, polegar, palma):
    d = un(dir_braco); t = un(np.asarray(polegar, float) - d * np.asarray(polegar, float).dot(d)); n = un(np.asarray(palma, float) - d * np.asarray(palma, float).dot(d))
    R = np.stack([t, d, n]); c = pulso + d * .055
    C.cone(pulso, pulso + d * .03, .0225, .025, k=.02)
    C.elip(c, (.040, .052, .017), R, k=.014)
    for i in range(4):
        o = pulso + d * (.090 - .004 * abs(i - 1)) + t * (.030 - .020 * i)
        L = (.074, .084, .078, .062)[i]; q = (.12, .22, .34, .50)[i]
        w = t * (.10 - .07 * i)
        m1 = o + un(d + w + n * q * .5) * L * .5; m2 = m1 + un(d + w * .6 + n * q * 1.6) * L * .5
        C.fio([o, m1, m2], [.0110, .0100, .0085], k=.004)
    C.fio([pulso + d * .026 + t * .022, pulso + d * .060 + t * .054 + n * .012, pulso + d * .094 + t * .060 + n * .020], [.0150, .0125, .0095], k=.008)


def cabeca(C, H, pesc, barba):
    """H: quadro no centro da cabeça; pesc: base do pescoço."""
    R = H.R
    C.cone(pesc, H.p(0, -.022, -.055), .064, .056, k=.04)
    for s in (1, -1):                                                                     # esternocleidomastoideo
        C.cone(H.p(s * .052, -.018, -.045), pesc + (pesc - H.p(0, 0, -.06)) * .25 + H.d(s * .014, .048, 0), .014, .011, k=.016)
    C.elip(H.p(0, -.012, .030), (.074, .094, .086), R, k=.02)
    C.elip(H.p(0, .030, -.034), (.054, .058, .082), R, k=.025)
    C.elip(H.p(0, .062, -.100), (.026, .022, .018), R, k=.018)                            # queixo
    for s in (1, -1):
        C.cone(H.p(s * .052, .0, -.045), H.p(s * .020, .060, -.096), .016, .013, k=.02)   # maxilar
        C.elip(H.p(s * .038, .064, -.022), (.018, .014, .016), R, k=.018)                 # maçã do rosto
        C.elip(H.p(s * .031, .095, .004), (.019, .012, .0115), R, k=.012, modo='-')        # órbita
        C.elip(H.p(s * .031, .0735, .003), (.0155, .0145, .0125), R, k=.003)              # olho
        C.fio([H.p(s * .014, .083, .004), H.p(s * .022, .0895, .0150), H.p(s * .037, .0870, .0150), H.p(s * .051, .071, .003)], .0026, k=.002)   # pálpebra
        C.fio([H.p(s * .014, .083, .001), H.p(s * .022, .0875, -.0095), H.p(s * .037, .0850, -.0095), H.p(s * .051, .071, .001)], .0024, k=.002)
        C.rosca(H.p(s * .030, .0885, .0028), H.d(s * .12, 1, 0), .0052, .0016, k=.001, modo='-')          # íris
        C.fio([H.p(s * .010, .092, .020), H.p(s * .030, .091, .026), H.p(s * .050, .071, .019)], [.0070, .0072, .0030], k=.014)               # sobrancelha
        C.elip(H.p(s * .0105, .098, -.034), (.0075, .011, .0075), R, k=.005)              # narina
        # orelha
        C.elip(H.p(s * .075, -.004, -.006), (.008, .018, .030), R, k=.006)
        C.rosca(H.p(s * .080, -.004, -.002), H.d(s, .25, 0), .0165, .0042, k=.004)
    C.fio([H.p(0, .086, .028), H.p(0, .099, .000), H.p(0, .112, -.030)], [.0095, .0078, .0115], k=.007)     # nariz reto
    C.elip(H.p(0, .076, -.064), (.026, .016, .020), R, k=.016)
    C.fio([H.p(-.021, .081, -.0600), H.p(-.007, .0935, -.0545), H.p(0, .0925, -.0565), H.p(.007, .0935, -.0545), H.p(.021, .081, -.0600)], [.0035, .0056, .0052, .0056, .0035], k=.004)
    C.fio([H.p(-.018, .081, -.0690), H.p(0, .0915, -.0715), H.p(.018, .081, -.0690)], [.0038, .0066, .0038], k=.004)
    C.fio([H.p(-.023, .088, -.0635), H.p(0, .0995, -.0630), H.p(.023, .088, -.0635)], .0016, k=.004, modo='-')
    C.elip(H.p(0, .094, -.084), (.018, .008, .006), R, k=.010, modo='-')
    # cabelo: cachos em caracol sobre o crânio
    C.elip(H.p(0, -.016, .036), (.079, .097, .088), R, k=.006)
    n = 165; phi = math.pi * (3 - math.sqrt(5))
    for i in range(n):
        z = 1 - 2 * (i + .5) / n; rr = math.sqrt(1 - z * z); t = phi * i
        l, f, u = rr * math.cos(t), rr * math.sin(t), z
        if f > .20 and u < .62 - .50 * abs(l): continue        # testa
        if f > -.10 and u < .02 and abs(l) > .4: continue      # orelha livre
        if u < -.66: continue
        c = H.p(l * .088, -.016 + f * .106, .038 + u * .096)
        cacho(C, c, H.d(l / .083 + rng.uniform(-3, 3), f / .101 + rng.uniform(-3, 3), u / .091), rng.uniform(.0112, .0150))
    for i in range(12):                                        # franja
        a = math.radians(-82 + 15 * i); l, f = math.sin(a), math.cos(a)
        cacho(C, H.p(l * .084, -.014 + f * .105, .070 - .030 * abs(l) ** 2 + rng.uniform(-.004, .004)), H.d(l, f, .25), rng.uniform(.0118, .0140))
    for e in (1, -1):                                          # têmporas
        for j in range(2): cacho(C, H.p(e * (.078 - .003 * j), .040 - .004 * j, .034 - .020 * j), H.d(e, .45, 0), .0105)
    for i in range(10):                                        # nuca
        a = math.radians(108 + 16 * i); l, f = math.sin(a), math.cos(a)
        cacho(C, H.p(l * .074, -.018 + f * .088, -.032 + rng.uniform(-.005, .005)), H.d(l, f, -.1), .0130)
    if barba:
        C.elip(H.p(0, .040, -.088), (.060, .056, .050), R, k=.012)
        C.fio([H.p(-.023, .090, -.0655), H.p(0, .102, -.0645), H.p(.023, .090, -.0655)], .0030, k=.004, modo='-')
        C.elip(H.p(0, .092, -.0715), (.016, .0075, .0055), R, k=.003)                     # lábio de baixo
        for s in (1, -1):
            C.fio([H.p(s * .003, .103, -.0500), H.p(s * .018, .098, -.0540), H.p(s * .035, .080, -.0740)], [.0055, .0072, .0045], k=.003)   # bigode
            for j in range(4): cacho(C, H.p(s * (.068 - .002 * j), .012 + .010 * j, -.018 - .022 * j), H.d(s, .4, 0), .0088)
        for j, (u, rl, rf, m) in enumerate(((-.084, .058, .058, 9), (-.102, .056, .058, 9), (-.120, .047, .050, 8), (-.135, .032, .036, 6))):
            for i in range(m):
                a = math.radians(-96 + 192 * (i + (.5 if j % 2 else 0)) / (m - (0 if j % 2 else 1)))
                l, f = math.sin(a), math.cos(a)
                if j == 0 and abs(l) < .5: continue
                cacho(C, H.p(l * rl, .040 + f * rf, u + rng.uniform(-.003, .003)), H.d(l, f, -.35), rng.uniform(.0100, .0122))


def cacho(C, c, n, r):
    """Cacho: gomo arredondado com o sulco em caracol."""
    n = un(n); r *= 1.18
    C.elip(c - n * r * .25, (r,) * 3, k=.0016)
    C.rosca(c + n * r * .62, n, r * .50, r * .17, k=.0012, modo='-')


def espada(nome, cabo, eixo, plano, L=.56):
    """Xifo: lâmina em folha com nervura, guarda e pomo. cabo = centro da empunhadura."""
    e = un(eixo); w = un(np.asarray(plano, float) - e * np.asarray(plano, float).dot(e)); t = np.cross(e, w)
    V, F = [], []
    def aneis(lista, fecha=True):
        b = len(V); n = len(lista[0])
        for a in lista: V.extend(a)
        for i in range(len(lista) - 1):
            for j in range(n):
                F.append((b + i * n + j, b + i * n + (j + 1) % n, b + (i + 1) * n + (j + 1) % n, b + (i + 1) * n + j))
        if fecha: F.append(tuple(range(b + n - 1, b - 1, -1))); F.append(tuple(range(b + (len(lista) - 1) * n, b + len(lista) * n)))
    def sec(x, a, h, n=8):
        return [cabo + e * x + w * a * math.cos(2 * math.pi * k / n) + t * h * math.sin(2 * math.pi * k / n) for k in range(n)]
    aneis([sec(-.058, .0125, .0110), sec(-.030, .0135, .0120), sec(.0, .0120, .0110), sec(.052, .0125, .0115)])          # empunhadura
    aneis([sec(-.084, .008, .007), sec(-.079, .019, .015), sec(-.064, .019, .015), sec(-.058, .010, .009)])              # pomo
    aneis([sec(.050, .050, .011), sec(.058, .056, .014), sec(.070, .046, .012), sec(.074, .026, .009)])                  # guarda
    lam = lambda x, a, h: [cabo + e * x + w * a, cabo + e * x + t * h, cabo + e * x - w * a, cabo + e * x - t * h]
    aneis([lam(.072, .0215, .0060), lam(.072 + L * .30, .0190, .0058), lam(.072 + L * .68, .0235, .0056), lam(.072 + L * .86, .0170, .0048), lam(.072 + L, .0010, .0010)])
    me = bpy.data.meshes.new(nome); me.from_pydata([tuple(p) for p in V], [], F); me.update()
    ob = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    ob.select_set(False)
    return ob


def manto(C, omb, cot, pulso):
    """Clâmide dobrada sobre o braço esquerdo estendido: cai em pregas na frente e atrás do braço."""
    def no_braco(t):
        return omb + (cot - omb) * (t / .55) if t < .55 else cot + (pulso - cot) * ((t - .55) / .45)
    ax = un(pulso - omb); lado = un(np.cross(ax, v(0, 0, 1)))              # +lado = sul (para quem olha)
    if lado[1] > 0: lado = -lado
    L = np.linalg.norm(pulso - omb)
    for face, desl, comp0, fase in ((1, .050, .70, .4), (-1, .052, .84, 2.2)):
        base = omb + lado * face * desl
        lo = np.minimum(base, pulso) - v(.25, .13, .95); hi = np.maximum(base, pulso) + v(.06, .13, .08)
        sl, g = C._janela(lo, hi)
        q = [g[i] - np.float32(base[i]) for i in range(3)]
        desce = -q[2] + (q[0] * np.float32(ax[0]) + q[1] * np.float32(ax[1])) * np.float32(ax[2])         # distância para baixo do braço
        a = q[0] * np.float32(ax[0]) + q[1] * np.float32(ax[1])
        n = (q[0] * np.float32(lado[0]) + q[1] * np.float32(lado[1])) * face
        d1 = np.clip(desce, 0, 1)
        t = (a + d1 * .26 * np.clip(a / L, 0, 1) + .012 * np.sin(6 * d1 + fase)) / L                        # o pano fica para trás do avanço
        fz = 2 * np.pi * (t * 5.2 + .35 * np.sin(5.2 * t + fase)) + fase
        prega = np.sin(fz + .55 * np.sin(fz)) * .75 + .25 * np.sin(2.3 * fz + 3 * d1 + 1.1)
        amp = .013 + .021 * np.clip(d1 / .25, 0, 1)
        centro = amp * prega - .030 * d1 + .006 * np.sin(9 * d1 + 4 * t)
        fim = (comp0 - .46 * np.clip(t / .80, 0, 1) ** 1.3) * (1 + .075 * np.sin(fz * .5 + fase)) + .022 * prega  # barra em ponta, com zigue-zague
        d = (np.abs(n - centro) - (.0085 + .004 * np.clip(d1 / .5, 0, 1))) / 1.9
        d = np.maximum(d, (desce - fim) * .7); d = np.maximum(d, -desce - .012)
        d = np.maximum(d, (t - .80) * L * .9); d = np.maximum(d, (.00 - t) * L * .9)
        C._por(sl, d.astype(np.float32), .010, '+')
    # dobras que atravessam o braço e o ombro
    for i in range(15):
        t = .02 + .76 * i / 14; o = no_braco(t); w = ax * (.014 * math.sin(i * 2.3) + .018)
        C.fio([o + lado * .060 + v(0, 0, -.045) - w, o + lado * .046 + v(0, 0, .034), o + v(0, 0, .058) + w, o - lado * .046 + v(0, 0, .034), o - lado * .058 + v(0, 0, -.045) - w],
              [.012, .0155, .017, .0155, .012], k=.020)
    # a ponta que sobe do ombro para as costas
    for i in range(4):
        o = omb + v(0, 0, .050 - .018 * i) - ax * (.015 + .012 * i)
        C.fio([o + lado * .050 - v(0, 0, .02), o + v(0, 0, .010), o - lado * .075 - v(0, 0, .05 + .02 * i)], [.013, .016, .013], k=.012)


# ------------------------------------------------------------------ as duas figuras
def harmodio():
    C = Campo((-.95, -.45, -.02), (.95, .48, 2.36))
    pel = Quadro((0, 0, .935), 38, (.07, 0, 1))
    tor = Quadro((.060, -.005, 1.455), 22, (.10, .02, 1))
    tronco(C, pel, tor)
    qe, qd = pel.p(.088, .005, -.015), pel.p(-.088, .005, -.015)
    te, td = v(.40, .085, .075), v(-.465, -.075, .075)
    je, jd = ik(qe, te, .47, .455, (1, -.25, 0)), ik(qd, td, .47, .455, (.45, -1, 0))
    for q, j, t, fr, pe, h in ((qe, je, te, (1, -.35, .2), (1, -.16), -1), (qd, jd, td, (.5, -1, 0), (.42, -1), 1)):
        _, _, P = perna(C, q, j, t, v(*fr), pe); dedos_pe(C, P, h)
    # braço direito erguido com a espada (golpe de cima para baixo)
    od = tor.p(-.178, -.008, .022); cd = od + un(v(-.62, -.06, .80)) * .335; pd = cd + un(v(.30, -.04, .95)) * .270
    C.elip(tor.p(-.150, -.006, .020), (.058, .052, .058), tor.R, k=.03)
    braco(C, od, cd, pd, v(1, -.2, .6))
    eixo = v(.985, -.05, -.16)
    cab = punho(C, pd, un(v(.30, -.04, .95)), eixo, v(.1, -1, .0))
    # braço esquerdo abaixado, um pouco atrás do corpo
    oe = tor.p(.188, -.008, -.018); ce = oe + un(v(.16, .30, -.95)) * .335; pe = ce + un(v(.34, -.02, -.94)) * .275
    braco(C, oe, ce, pe, v(1, -.3, 0))
    punho(C, pe, un(v(.34, -.02, -.94)), v(1, -.1, .35), v(-.1, -1, 0))
    H = Quadro((.118, -.028, 1.715), 72, (.06, 0, 1), 2)
    cabeca(C, H, tor.p(.0, -.018, .035), False)
    return C.malha('harmodio_denso'), espada('harmodio_espada', cab, eixo, v(0, 0, 1))


def aristogiton():
    C = Campo((-1.02, -.60, -.02), (1.16, .45, 2.02))
    pel = Quadro((0, 0, .825), 42, (.17, 0, 1))
    tor = Quadro((.150, -.010, 1.335), 20, (.22, .02, 1))
    tronco(C, pel, tor)
    qe, qd = pel.p(.088, .005, -.015), pel.p(-.088, .005, -.015)
    te, td = v(.500, .030, .075), v(-.640, -.030, .075)
    je, jd = ik(qe, te, .47, .455, (1, -.30, .2)), ik(qd, td, .47, .455, (.5, -1, .2))
    for q, j, t, fr, pe, h in ((qe, je, te, (1, -.35, .5), (1, -.22), -1), (qd, jd, td, (.5, -1, .3), (.50, -1), 1)):
        _, _, P = perna(C, q, j, t, v(*fr), pe); dedos_pe(C, P, h)
    # braço direito abaixado, espada pronta
    od = tor.p(-.188, -.004, -.012); cd = od + un(v(-.42, -.22, -.88)) * .335; pd = cd + un(v(.10, -.50, -.86)) * .270
    braco(C, od, cd, pd, v(.7, -.7, .1))
    eixo = v(.80, -.20, -.56)
    cab = punho(C, pd, un(v(.10, -.50, -.86)), eixo, v(.3, .9, -.2))
    # braço esquerdo estendido à frente, com o manto
    oe = tor.p(.186, -.004, .008); ce = oe + un(v(.985, -.10, .03)) * .335; pe = ce + un(v(.985, -.10, .10)) * .280
    braco(C, oe, ce, pe, v(0, -.3, 1))
    mao_aberta(C, pe, un(v(.985, -.10, .06)), v(0, -1, .25), v(0, -.2, -1))
    H = Quadro((.250, -.033, 1.585), 78, (.12, 0, 1), 5)
    cabeca(C, H, tor.p(.0, -.016, .035), True)
    manto(C, oe, ce, pe)
    return C.malha('aristogiton_denso'), espada('aristogiton_espada', cab, eixo, v(0, 0, 1))


# ------------------------------------------------------------------ material, redução e cozimento
def no(nt, tipo, **kw):
    n = nt.nodes.new(tipo)
    for k, x in kw.items():
        if k.startswith('i_'): n.inputs[int(k[2:])].default_value = x
        else: setattr(n, k, x)
    return n


def material_denso():
    """Cor do bronze: dourado-acastanhado nas partes altas, castanho escuro nas fundas, pátina verde discreta em manchas e escorridos."""
    m = bpy.data.materials.new('bronze_denso'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    L = nt.links.new
    geo = no(nt, 'ShaderNodeNewGeometry'); tc = no(nt, 'ShaderNodeTexCoord')
    ao = no(nt, 'ShaderNodeAmbientOcclusion', samples=16); ao.inputs['Distance'].default_value = .10
    aof = no(nt, 'ShaderNodeValToRGB'); aof.color_ramp.elements[0].position = .25; aof.color_ramp.elements[1].position = .92
    L(ao.outputs['AO'], aof.inputs[0])
    pt = no(nt, 'ShaderNodeValToRGB'); pt.color_ramp.elements[0].position = .44; pt.color_ramp.elements[1].position = .56
    L(geo.outputs['Pointiness'], pt.inputs[0])
    mul = no(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD'); mul.inputs[1].default_value = .5; L(pt.outputs[0], mul.inputs[0])
    meio = no(nt, 'ShaderNodeMath', operation='MULTIPLY'); meio.inputs[1].default_value = .5; L(aof.outputs[0], meio.inputs[0]); L(meio.outputs[0], mul.inputs[2])
    n1 = no(nt, 'ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 9; n1.inputs['Detail'].default_value = 8; L(tc.outputs['Object'], n1.inputs['Vector'])
    som = no(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD'); som.inputs[1].default_value = .30; som.inputs[2].default_value = -.15; L(n1.outputs[0], som.inputs[0])
    tot = no(nt, 'ShaderNodeMath', operation='ADD'); L(mul.outputs[0], tot.inputs[0]); L(som.outputs[0], tot.inputs[1])
    cor = no(nt, 'ShaderNodeValToRGB'); r = cor.color_ramp
    r.elements[0].position = .18; r.elements[0].color = (.020, .011, .005, 1)
    r.elements[1].position = .95; r.elements[1].color = (.33, .165, .055, 1)
    e = r.elements.new(.50); e.color = (.100, .048, .017, 1); e = r.elements.new(.74); e.color = (.185, .090, .030, 1)
    L(tot.outputs[0], cor.inputs[0])
    esc = no(nt, 'ShaderNodeMapping'); esc.inputs['Scale'].default_value = (14, 14, 2.4); L(tc.outputs['Object'], esc.inputs[0])
    n2 = no(nt, 'ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 1; n2.inputs['Detail'].default_value = 7; L(esc.outputs[0], n2.inputs['Vector'])
    ver = no(nt, 'ShaderNodeValToRGB'); ver.color_ramp.elements[0].position = .52; ver.color_ramp.elements[1].position = .74
    ver.color_ramp.elements[1].color = (.60, .60, .60, 1); L(n2.outputs[0], ver.inputs[0])
    mix = no(nt, 'ShaderNodeMix', data_type='RGBA')
    L(ver.outputs[0], mix.inputs[0]); L(cor.outputs[0], mix.inputs[6]); mix.inputs[7].default_value = (.060, .105, .072, 1)
    em = no(nt, 'ShaderNodeEmission'); L(mix.outputs[2], em.inputs[0])
    out = no(nt, 'ShaderNodeOutputMaterial'); L(em.outputs[0], out.inputs[0])
    return m


def so(ob, *mais):
    bpy.ops.object.select_all(action='DESELECT')
    for o in (ob, *mais): o.select_set(True)
    bpy.context.view_layer.objects.active = ob


def preparar(nome, denso, esp, mat):
    denso.data.materials.append(mat); esp.data.materials.append(mat)
    baixo = denso.copy(); baixo.data = denso.data.copy(); bpy.context.scene.collection.objects.link(baixo)
    baixo.data.materials.clear()
    tris = sum(len(p.vertices) - 2 for p in baixo.data.polygons)
    esp_b = esp.copy(); esp_b.data = esp.data.copy(); bpy.context.scene.collection.objects.link(esp_b); esp_b.data.materials.clear()
    te = sum(len(p.vertices) - 2 for p in esp_b.data.polygons)
    # a cabeça guarda mais malha que o corpo
    vg = baixo.vertex_groups.new(name='corpo')
    zc = {'harmodio': 1.60, 'aristogiton': 1.47}[nome]; xc = {'harmodio': .118, 'aristogiton': .262}[nome]
    co = np.empty(len(baixo.data.vertices) * 3, np.float32); baixo.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    cab = (co[:, 2] > zc) & (np.hypot(co[:, 0] - xc, co[:, 1] + .03) < .17)
    vg.add(np.nonzero(~cab)[0].tolist(), 1.0, 'REPLACE'); vg.add(np.nonzero(cab)[0].tolist(), .62, 'REPLACE')
    so(baixo)
    m = baixo.modifiers.new('d', 'DECIMATE'); m.ratio = (TRIS - te) / tris; m.vertex_group = 'corpo'; m.vertex_group_factor = 1.0; m.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier='d')
    print('REDUZIDA', nome, sum(len(p.vertices) - 2 for p in baixo.data.polygons), 'tri')
    so(baixo, esp_b); bpy.ops.object.join(); baixo.name = nome; baixo.data.name = nome
    baixo.vertex_groups.clear()
    so(baixo); bpy.ops.object.shade_smooth()
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.004, area_weight=.2)
    bpy.ops.object.mode_set(mode='OBJECT')
    return baixo


def cozinhar(nome, baixo, denso, esp):
    cena = bpy.context.scene; cena.render.engine = 'CYCLES'; cena.cycles.device = 'CPU'; cena.cycles.samples = 12
    m = bpy.data.materials.new('bronze_' + nome); m.use_nodes = True; nt = m.node_tree
    baixo.data.materials.append(m)
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Metallic'].default_value = .35; b.inputs['Roughness'].default_value = .42
    imgs = {}
    for k, tipo in (('cor', 'EMIT'), ('relevo', 'NORMAL')):
        im = bpy.data.images.new(f'{nome}_{k}', TEX, TEX); im.colorspace_settings.name = 'sRGB' if k == 'cor' else 'Non-Color'
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = im; nt.nodes.active = n; n.select = True; imgs[k] = n
        so(baixo, denso, esp)
        bpy.ops.object.bake(type=tipo, use_selected_to_active=True, cage_extrusion=.012, max_ray_distance=.03, margin=8)
        im.filepath_raw = os.path.join(PASTA, f'{nome}_{k}.png'); im.file_format = 'PNG'; im.save(); im.pack()
    nt.links.new(imgs['cor'].outputs[0], b.inputs['Base Color'])
    nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(imgs['relevo'].outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], b.inputs['Normal'])


def luzes():
    cena = bpy.context.scene
    w = bpy.data.worlds.new('w'); cena.world = w; w.use_nodes = True
    next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (.75, .80, .88, 1)
    s = bpy.data.lights.new('s', 'SUN'); s.energy = 3.2; s.angle = .05
    o = bpy.data.objects.new('s', s); cena.collection.objects.link(o); o.rotation_euler = (math.radians(48), 0, math.radians(-38))


def foto(nome, pos, alvo, escala, res=(900, 900)):
    from mathutils import Vector
    cena = bpy.context.scene
    cam = bpy.data.cameras.new(nome); cam.type = 'ORTHO'; cam.ortho_scale = escala
    o = bpy.data.objects.new(nome, cam); cena.collection.objects.link(o); o.location = pos
    o.rotation_euler = (Vector(alvo) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    cena.camera = o; cena.render.engine = 'CYCLES'; cena.cycles.samples = 24; cena.cycles.use_denoising = True
    cena.render.resolution_x, cena.render.resolution_y = res; cena.render.filepath = os.path.join(PASTA, nome + '.png')
    cena.view_settings.view_transform = 'Standard'
    bpy.ops.render.render(write_still=True)


bpy.ops.wm.read_factory_settings(use_empty=True)
DESLOCA = {'harmodio': (-.46, .22, 0), 'aristogiton': (.00, -.22, 0)}      # lugar de cada um no pedestal
peças = {'harmodio': harmodio(), 'aristogiton': aristogiton()}
if RAPIDO:
    m = bpy.data.materials.new('argila'); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (.42, .25, .12, 1); b.inputs['Roughness'].default_value = .45; b.inputs['Metallic'].default_value = .2
    finais = []
    for n, (d, e) in peças.items():
        for o in (d, e): o.data.materials.append(m); o.location = DESLOCA[n]
else:
    mat = material_denso()
    for n, (d, e) in peças.items():
        b = preparar(n, d, e, mat)
        for outro in bpy.data.objects: outro.hide_render = outro not in (d, e, b)
        cozinhar(n, b, d, e)
        bpy.data.objects.remove(d); bpy.data.objects.remove(e)
        b.location = DESLOCA[n]
    for o in bpy.data.objects: o.hide_render = False
    so(bpy.data.objects['harmodio'], bpy.data.objects['aristogiton'])
    bpy.ops.export_scene.gltf(filepath=SAIDA, export_format='GLB', export_yup=True, use_selection=True, export_image_format='JPEG', export_jpeg_quality=88)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(PASTA, 'Tiranicidas.blend'))
    print('GLB', os.path.getsize(SAIDA))
luzes()
foto('frente', (0, -8, 1.15), (0, 0, 1.15), 2.5)
foto('costas', (0, 8, 1.15), (0, 0, 1.15), 2.5)
foto('leste', (8, 0, 1.15), (0, 0, 1.15), 2.5)
foto('cima', (0, 0, 8), (0, 0.001, 0), 2.9)
foto('rosto_h', (3.2, -2.6, 1.9), (-.385, .31, 1.72), .40)
foto('rosto_a', (4, -4.4, 1.5), (.28, -.33, 1.58), .40)
