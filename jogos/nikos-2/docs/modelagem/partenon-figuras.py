# Corpos articulados das esculturas do Partenon (D-107). Importado por partenon-esculturas-completas.py.
# Dois pacotes que NÃO se misturam numa malha, por causa das licenças:
#   A (CC BY-NC-SA 4.0): homens, Atena e tronos, dos escaneamentos Scan the World;
#   B (CC BY-SA): mulheres de vestido, cavalos e boi, adaptados do 0 A.D. (Wildfire Games, CC BY-SA 3.0).
# Todas as figuras: frente = -Y, pés em z = 0, altura de uma pessoa em pé ~ 118.
import bpy, bmesh, math, os, sys
import numpy as np
from mathutils import Matrix, Vector
aqui = os.path.dirname(os.path.abspath(__file__))
_t = open(os.path.join(aqui, 'partenon-esculturas-antigas.py'), encoding='utf-8').read()
exec(compile(_t.split('# ---------- fontes ----------')[0], 'ferramentas', 'exec'), globals())   # mesmas ferramentas da peça aprovada
MALHAS_0AD = args[3] if len(args) > 3 else 'C:/Users/guilh/Documents/GitHub/0ad-assets/binaries/data/mods/public/art/meshes'
FINO = 60000                                                 # triângulos da malha fina de cada corpo
EIXO = {'x': (1, 0, 0), 'y': (0, 1, 0), 'z': (0, 0, 1)}


def guardar(o):
    """Tira a malha da cena e devolve só os dados."""
    me = o.data; bpy.data.objects.remove(o); return me


def de_dados(me, nome='f'):
    return objeto(nome, me.copy())


def girar_z(p, g):
    a = rad(g); return (p[0] * math.cos(a) - p[1] * math.sin(a), p[0] * math.sin(a) + p[1] * math.cos(a), p[2])


# ---------- A: o homem (Bronze de Artemísio) ----------
GIRO = 31.5                                                   # ombros e pernas ficam no plano do relevo
_b = abrir(os.path.join(FONTES, 'artemisio.glb'), R(math.pi / 2, 4, 'Z'), 130000)
cortar(_b, (0, 0, 4.6), (0, 0, -1))
_b.data.transform(R(rad(GIRO), 4, 'Z'))
BRONZE = guardar(_b)
_a = cortar(abrir(ATENA, Matrix(), 10 ** 9), (0, 0, 13.6), (0, 0, -1))
_c = coords(_a)
apagar(_a, ((_c[:, 0] < -15.2) & (_c[:, 1] < -13) & (_c[:, 2] < 73)) | ((_c[:, 1] < -7.5) & (_c[:, 0] < -14.2) & (_c[:, 2] > 76.2)))
maior_parte(_a, 60)
ATENA_M = guardar(_a)
J_H = {k: girar_z(p, GIRO) for k, p in dict(
    ombroD=(-13, 10.5, 102.5), cotoveloD=(-30, 20, 103), ombroE=(14.5, -4, 101), cotoveloE=(31, -22, 100.3),
    pescoco=(3, 2, 107), cintura=(1.5, 2, 79), quadrilD=(-4, 5, 63), quadrilE=(7.5, 0, 63), joelhoD=(-9.6, 12, 34), joelhoE=(13.2, -6, 34), peD=(-11.3, 22.4, 13), peE=(14.2, -5, 13)).items()}


def pesos_homem(c):
    x, z = c[:, 0], c[:, 2]
    meio = (J_H['quadrilD'][0] + J_H['quadrilE'][0]) / 2
    braco = lambda j, s: suave(s * (x - J_H[j][0]), -2.5, 4.5) * (z > 86)
    perna_e = suave(x, meio - 2.5, meio + 2.5)
    return dict(
        cotoveloD=suave(-(x - J_H['cotoveloD'][0]), -4, 4) * (z > 86), cotoveloE=suave(x - J_H['cotoveloE'][0], -4, 4) * (z > 86),
        ombroD=braco('ombroD', -1), ombroE=braco('ombroE', 1),
        pescoco=np.maximum(suave(z, 104, 111), suave(z, 98, 100) * suave(-c[:, 1], 5.2, 6.6) * (np.abs(x - J_H['pescoco'][0] - 4) < 5.5)) * (np.abs(x - J_H['pescoco'][0]) < 11),   # a barba acompanha a cabeça
        peD=suave(-z, -21, -13) * (1 - perna_e), peE=suave(-z, -21, -13) * perna_e,
        cintura=suave(z, 70, 88),
        joelhoD=suave(-z, -39, -29) * (1 - perna_e), joelhoE=suave(-z, -39, -29) * perna_e,
        quadrilD=suave(-z, -70, -55) * (1 - perna_e), quadrilE=suave(-z, -70, -55) * perna_e)


ORDEM_H = ['peD', 'peE', 'cotoveloD', 'cotoveloE', 'ombroD', 'ombroE', 'pescoco', 'cintura', 'joelhoD', 'joelhoE', 'quadrilD', 'quadrilE']


def posar(o, pesos, juntas, ordem, pose):
    """pose: junta -> lista de (eixo, graus). Da ponta para o tronco, sempre em torno da junta em repouso."""
    c0 = coords(o); p = pesos(c0); c = c0.astype('f8')
    for j in ordem:
        for eixo, g in pose.get(j, ()):
            c = dobrar(c, p[j], juntas[j], EIXO[eixo], g)
    gravar(o, c)
    return o


_corpos = {}


def corpo(cabeca='barba', roupa='tunica'):
    """Corpo em repouso com cabeça e roupa escolhidas, já numa pele só."""
    if (cabeca, roupa) in _corpos:
        return de_dados(_corpos[cabeca, roupa])
    H = de_dados(BRONZE); partes = [H]
    px, py, pz = J_H['pescoco']
    if cabeca == 'moco':                                      # sem barba: o queixo encolhe
        c = coords(H).astype('f8'); centro = np.array(girar_z((3.2, -.6, 114.0), GIRO)); d = c - centro
        f = np.array(girar_z((.1, -1, 0), GIRO)); fr = d @ f
        lat = np.sqrt(np.maximum((d[:, :2] ** 2).sum(1) - fr ** 2, 0))
        raio = np.sqrt((lat / 4.6) ** 2 + (fr / 5.6) ** 2 + (d[:, 2] / 5.5) ** 2)
        q = suave(-d[:, 2], -.6, 2.4) * suave(fr, -1.0, 2.2) * (c[:, 2] > 103) * (np.abs(d[:, 0]) < 9)
        c = centro + d * (1 + (np.where(raio > 1, 1 / np.maximum(raio, 1e-6), 1) - 1) * q)[:, None]
        gravar(H, c)
        c = coords(H).astype('f8'); q = suave(-c[:, 1], -(py - 6), -(py - 9)) * suave(c[:, 2], 95, 99) * (1 - suave(c[:, 2], 106, 109)) * (np.abs(c[:, 0] - px - 3) < 9)
        c[:, 1] += q * np.maximum(0, (py - 6.5) - c[:, 1]); gravar(H, c)   # a ponta da barba some no peito
    if cabeca in ('elmo', 'frigio', 'atena'):
        if cabeca != 'elmo' and cabeca != 'x':                # rosto de Atena no lugar do rosto barbado
            c = coords(H); apagar(H, (c[:, 2] > 108.5) & (np.abs(c[:, 0] - px) < 11))
            A = de_dados(ATENA_M); cortar(A, (0, 0, 93.5), (0, 0, -1)); ca = coords(A)
            apagar(A, np.abs(ca[:, 0] - np.median(ca[:, 0])) > 11)
            if cabeca == 'frigio': cortar(A, (0, 0, 106.5), (0, 0, 1))
            ca = coords(A); m = np.median(ca[ca[:, 2] < 97], 0)
            A.data.transform(T((px, py - .5, 107)) @ R(rad(22), 4, 'Z') @ Matrix.Scale(1.12, 4) @ T((-m[0], -m[1], -94.5)))
            partes.append(A)
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=20, radius=1)
        if cabeca == 'elmo':                                  # elmo com penacho
            for v in bm.verts: v.co = Vector((v.co.x * 8, v.co.y * 9, v.co.z * 8.6 if v.co.z > 0 else v.co.z * 2))
            cr = bmesh.new(); bmesh.ops.create_cone(cr, cap_ends=True, segments=36, radius1=13.5, radius2=13.5, depth=2.4)
            cr.transform(T((0, 2.5, -.5)) @ R(math.pi / 2, 4, 'Y'))
            bmesh.ops.bisect_plane(cr, geom=cr.verts[:] + cr.edges[:] + cr.faces[:], plane_co=(0, 0, -3), plane_no=(0, -.5, -1), clear_outer=True)
            me = bpy.data.meshes.new('c'); cr.to_mesh(me); cr.free(); cr = objeto('c', me); modificar(cr, 'SOLIDIFY', thickness=.6)
            cr.data.transform(T((px, py + .3, 117.5)) @ R(rad(31), 4, 'Z')); partes.append(cr)
        elif cabeca == 'frigio':                              # gorro das amazonas, com a ponta caída à frente
            for v in bm.verts: v.co = Vector((v.co.x * 7.6, v.co.y * 8.4 - max(0, v.co.z) ** 3 * 6, v.co.z * 11 if v.co.z > 0 else v.co.z * 2))
        if cabeca in ('elmo', 'frigio'):
            me = bpy.data.meshes.new('g'); bm.to_mesh(me); me.transform(T((px, py + .3, 117.5 if cabeca == 'elmo' else 120.5)) @ R(rad(25), 4, 'Z')); partes.append(objeto('g', me))
        bm.free()
    if roupa:
        for x in partes[1:]: x.hide_set(False)
        if roupa in ('tunica', 'couraca'):
            partes += [saiote(H, 80, 45, .9, 20), saiote(H, 80.5, 77.5, 1.7, 0)]
        if roupa == 'saia':
            partes += [saiote(H, 79, 48, .9, 14), saiote(H, 80, 76.5, 1.7, 0)]
        if roupa == 'manto':
            partes += [saiote(H, 76, 22, 1.2, 16), saiote(H, 78, 72, 2.2, 0)]
        if roupa in ('tunica', 'couraca'):                    # peito coberto, com pregas leves
            V = de_dados(BRONZE); c = coords(V)
            apagar(V, (c[:, 2] < 76) | (c[:, 2] > 105.5) | (c[:, 0] < J_H['ombroD'][0] - 3) | (c[:, 0] > J_H['ombroE'][0] + 3) |
                   ((c[:, 2] > 97) & (np.abs(c[:, 0] - px) < 9) & (c[:, 1] < py - 4)))   # sem a ponta da barba
            c = coords(V).astype('f8'); m = c.mean(0); n = np.empty(len(c) * 3, 'f'); V.data.vertices.foreach_get('normal', n); n = n.reshape(-1, 3)
            g = .9 + (.55 * np.sin(c[:, 0] * 1.5 + np.sin(c[:, 2] * .12) * 2) if roupa == 'tunica' else 0)
            gravar(V, c + n * np.asarray(g).reshape(-1, 1) if roupa == 'tunica' else c + n * .9); partes.append(V)
    o = fundir(juntar('corpo', *partes), .42)
    maior_parte(o, 1500)
    modificar(o, 'DECIMATE', ratio=min(1, FINO / sum(len(p.vertices) - 2 for p in o.data.polygons)))
    _corpos[cabeca, roupa] = guardar(o)
    return de_dados(_corpos[cabeca, roupa])


def homem(pose, cabeca='barba', roupa='tunica'):
    return posar(corpo(cabeca, roupa), pesos_homem, J_H, ORDEM_H, pose)


# ---------- B: 0 A.D. ----------
def dae(nome, giro=0, altura=None, subdiv=0):
    antes = set(bpy.data.objects)
    bpy.ops.wm.collada_import(filepath=os.path.join(MALHAS_0AD, nome)); bpy.context.view_layer.update()
    novos = [o for o in bpy.data.objects if o not in antes]; o = next(x for x in novos if x.type == 'MESH')
    me = o.data.copy(); me.transform(R(rad(giro), 4, 'Z') @ o.matrix_world)
    for x in novos: bpy.data.objects.remove(x)
    o = objeto('d', me); o.data.materials.clear()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bm.to_mesh(me); bm.free()
    c = coords(o); lo, hi = c.min(0), c.max(0); e = altura / (hi[2] - lo[2])
    me.transform(Matrix.Scale(e, 4) @ T((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])))
    if subdiv: modificar(o, 'SUBSURF', levels=subdiv, render_levels=subdiv)
    return o


def elipsoide(p, r, giro=Matrix()):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=14, radius=1)
    bm.transform(T(p) @ giro @ Matrix.Diagonal((*r, 1))); me = bpy.data.meshes.new('e'); bm.to_mesh(me); bm.free(); return objeto('e', me)


def tubo(pontos, raios):
    """Corda macia por uma lista de pontos, com um raio em cada um."""
    ps = [Vector(p) for p in pontos]; l = []
    for a, b, ra, rb in zip(ps, ps[1:], raios, raios[1:]):
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=14, radius1=ra, radius2=rb, depth=(b - a).length)
        bm.transform(T((a + b) / 2) @ (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4())
        me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); l += [objeto('t', me), elipsoide(b, (rb, rb, rb))]
    return juntar('tubo', *l)


# cavalo: focinho para +X
J_C = dict(anca=(-43, 0, 66), jarrete=(-53, 0, 38), boletoT=(-51.5, 0, 12), ombro=(19, 0, 62), joelho=(17, 0, 36), boletoF=(17, 0, 12), pescoco=(33, 0, 78), cabeca=(48, 0, 104))
_fonte_cavalo = None


def pesos_cavalo(c):
    x, y, z = c[:, 0], c[:, 1], c[:, 2]; lado = suave(y, -1.5, 1.5)
    f = suave(-z, -64, -50) * suave(x, 2, 9) * (x < 45); t = suave(-z, -68, -52) * suave(-x, 24, 32)
    rabo = suave(-x, 60, 63) * (z > 25) * (z < 90)
    t = t * (1 - rabo)
    p = {}
    for n, w in (('D', 1 - lado), ('E', lado)):               # D = lado de quem olha (-Y)
        p['ombro' + n] = f * w; p['joelho' + n] = suave(-z, -41, -31) * (x > 2) * w; p['boletoF' + n] = suave(-z, -15, -9) * (x > 2) * w
        p['anca' + n] = t * w; p['jarrete' + n] = suave(-z, -43, -33) * (x < -24) * w * (1 - rabo); p['boletoT' + n] = suave(-z, -15, -9) * (x < -24) * w
    p['pescoco'] = suave((x - 33) * .6 + (z - 80) * .8, -6, 10) * (x > 8)
    p['cabeca'] = suave(x, 43, 54) * (z > 78)
    return p


ORDEM_C = [j + n for n in 'DE' for j in ('boletoF', 'joelho', 'ombro', 'boletoT', 'jarrete', 'anca')] + ['cabeca', 'pescoco']


def cavalo(pose, crina=True):
    global _fonte_cavalo
    if _fonte_cavalo is None:
        h = dae('skeletal/horse.dae', 90, 118, 2); partes = [h]
        for i in range(9):                                    # crina em mechas
            f = i / 8; p = (25 + 21 * f, 0, 84.5 + 27 * f)
            partes.append(elipsoide(p, (3.6, 3.0, 7.5), R(rad(32), 4, 'Y')))
            partes.append(elipsoide((p[0] + 3.5, -5.2 + 1.6 * f, p[2] - 5), (3.4, 2.6, 9), R(rad(20), 4, 'Y')))
        partes.append(elipsoide((51, 0, 112), (4.5, 2.6, 3), R(rad(30), 4, 'Y')))
        partes.append(tubo([(-58, 0, 84), (-63, 0, 80), (-66.5, 0, 66), (-67, 0, 48), (-64, 0, 32)], [2.4, 3.6, 4.8, 4.4, 1.2]))
        for y in (-1, 1): partes += [elipsoide((56, y * 5.0, 103), (1.6, 1.3, 1.3)), elipsoide((48.5, y * 3.4, 118), (1.6, 1.4, 5), R(rad(12), 4, 'Y'))]   # olhos e orelhas
        o = fundir(juntar('cavalo', *partes), .8, 2); maior_parte(o, 800); _fonte_cavalo = guardar(o)
    juntas = {}
    for k, v in J_C.items():
        juntas[k] = v; juntas[k + 'D'] = (v[0], -8, v[2]); juntas[k + 'E'] = (v[0], 8, v[2])
    return posar(de_dados(_fonte_cavalo), pesos_cavalo, juntas, ORDEM_C, pose)


GALOPE = [   # pernas: ry negativo leva a pata para a frente
    {'ombroD': [('y', -58)], 'joelhoD': [('y', 80)], 'boletoFD': [('y', 35)], 'ombroE': [('y', -35)], 'joelhoE': [('y', 60)], 'ancaD': [('y', 12)], 'ancaE': [('y', -22)], 'jarreteE': [('y', 12)], 'pescoco': [('y', -8)], 'cabeca': [('y', 28)]},
    {'ombroD': [('y', -30)], 'joelhoD': [('y', 70)], 'boletoFD': [('y', 30)], 'ombroE': [('y', -62)], 'joelhoE': [('y', 55)], 'ancaD': [('y', -20)], 'ancaE': [('y', 16)], 'jarreteE': [('y', 10)], 'pescoco': [('y', -14)], 'cabeca': [('y', 38)]},
    {'ombroD': [('y', -66)], 'joelhoD': [('y', 95)], 'ombroE': [('y', 8)], 'ancaD': [('y', 18)], 'jarreteD': [('y', 8)], 'ancaE': [('y', -12)], 'pescoco': [('y', 4)], 'cabeca': [('y', 24)]}]
EMPINADO = {'ombroD': [('y', -50)], 'joelhoD': [('y', 85)], 'boletoFD': [('y', 30)], 'ombroE': [('y', -70)], 'joelhoE': [('y', 60)], 'ancaD': [('y', 14)], 'ancaE': [('y', 24)], 'jarreteD': [('y', 8)], 'jarreteE': [('y', -6)], 'pescoco': [('y', 10)], 'cabeca': [('y', 30)]}

# mulher de vestido longo (estátua do 0 A.D.)
J_M = dict(pescoco=(-3.5, 1, 103), cintura=(0, 4, 78), quadril=(0, 6, 62), joelho=(1, 4, 35), cotovelo=(9, -2, 84))
_fonte_mulher = None


def pesos_mulher(c):
    x, y, z = c[:, 0], c[:, 1], c[:, 2]; jarro = (x < -11.5) & (z > 38)
    return dict(pescoco=suave(z, 100, 106), cintura=suave(z, 70, 86), quadril=suave(-z, -70, -54) * ~jarro, joelho=suave(-z, -42, -28) * ~jarro)


def mulher(pose, virar=0):
    """virar: gira o corpo em torno de z antes da pose (90 = perfil para +X), para as dobras saírem no plano do relevo."""
    global _fonte_mulher
    if _fonte_mulher is None:
        o = dae('props/statue_aphrodite_small.dae', 0, 122, 1); cortar(o, (0, 0, 2.6), (0, 0, -1)); o.data.transform(T((0, 0, -2.6)))
        o = fundir(o, .5, 0); maior_parte(o, 800); _fonte_mulher = guardar(o)
    o = de_dados(_fonte_mulher); c0 = coords(o); p = pesos_mulher(c0); a = R(rad(virar), 4, 'Z')
    o.data.transform(a); c = coords(o).astype('f8')
    for j in ('pescoco', 'cintura', 'joelho', 'quadril'):
        for e, g in pose.get(j, ()): c = dobrar(c, p[j], a @ Vector(J_M[j]), EIXO[e], g)
    gravar(o, c); return o


SENTADA = {'quadril': [('y', -82)], 'joelho': [('y', 82)]}


def boi():
    o = dae('skeletal/cattle_male_a.dae', 90, 92, 2); c = coords(o); return o


# ---------- objetos ----------
def disco(p, r, fundo=3.2):
    """Escudo redondo visto de frente."""
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=20, radius=1)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, 0, -1), clear_outer=True)
    bm.transform(T(p) @ R(math.pi / 2, 4, 'X') @ Matrix.Diagonal((r * .86, r * .86, fundo * 1.6, 1)))
    me = bpy.data.meshes.new('d'); bm.to_mesh(me); bm.free(); b = objeto('d', me)
    bpy.ops.mesh.primitive_torus_add(major_radius=r * .9, minor_radius=r * .1, major_segments=40, minor_segments=8, location=p, rotation=(math.pi / 2, 0, 0))
    return juntar('escudo', b, bpy.context.object)


def caixa(x0, x1, y0, y1, z0, z1):
    v = [(x, y, z) for z in (z0, z1) for y in (y0, y1) for x in (x0, x1)]
    o = solido(v, [(0, 1, 3, 2), (4, 5, 7, 6), (0, 1, 5, 4), (2, 3, 7, 6), (0, 2, 6, 4), (1, 3, 7, 5)])
    modificar(o, 'BEVEL', width=.6, segments=2); return o


def roda(p, r):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=r * .11, major_segments=32, minor_segments=8, location=p, rotation=(math.pi / 2, 0, 0))
    t = bpy.context.object; t.data.transform(t.matrix_basis); t.matrix_basis = Matrix()
    l = [t, elipsoide(p, (r * .2, r * .22, r * .2))]
    for k in range(3):
        a = k * math.pi / 3 + .3; d = Vector((math.cos(a), 0, math.sin(a))) * r; l.append(haste(Vector(p) - d, Vector(p) + d, r * .07))
    return juntar('roda', *l)


def carro():
    """Carro leve grego, andando para +X; plataforma em z = 24."""
    l = [roda((0, -13, 15), 14), roda((3, 13, 15), 14), caixa(-15, 14, -10, 10, 20, 24), haste((10, 0, 22), (62, 0, 44), 1.4)]
    l += [tubo([(14, -10, 24), (13, -10, 40), (4, -10, 46), (-12, -10, 30)], [1.3] * 4), caixa(11, 14, -10, 10, 24, 42)]
    return juntar('carro', *l)

