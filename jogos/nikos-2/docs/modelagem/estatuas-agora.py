# Gera modelos/agora/estatuas-agora.glb: três estátuas de herói (bronze) e a bica de cabeça de leão.
# Uso:  blender --background --python docs/modelagem/estatuas-agora.py -- <saida.glb> [preview.png]
# Frente das peças: -Y no Blender, que vira +Z no Three.js. Pés da estátua em z=0; a bica nasce na parede (y=0).
import bpy, bmesh, math, sys, random
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:]
SAIDA = args[0]
PREVIEW = args[1] if len(args) > 1 else None
random.seed(415)
bpy.ops.wm.read_factory_settings(use_empty=True)


def material(nome, cor, metal=0.0, rug=0.6):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*cor, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rug
    m.diffuse_color = (*cor, 1)
    return m


BRONZE = material('bronze', (0.10, 0.14, 0.09), 0.55, 0.42)
PEDRA = material('pedra_leao', (0.66, 0.58, 0.45), 0.0, 0.85)
BOCA = material('boca_leao', (0.09, 0.06, 0.04), 0.0, 0.9)


class Peca:
    def __init__(self):
        self.bm = bmesh.new()

    def aneis(self, aneis, tampa=True):
        """Liga anéis de vértices (mesma contagem) numa superfície."""
        vs = [[self.bm.verts.new(p) for p in a] for a in aneis]
        n = len(vs[0])
        for a, b in zip(vs, vs[1:]):
            for i in range(n):
                self.bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
        if tampa:
            self.bm.faces.new(list(reversed(vs[0])))
            self.bm.faces.new(vs[-1])

    def tubo(self, pontos, raios, lados=8):
        aneis, pts = [], [Vector(p) for p in pontos]
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            ref = Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0))
            u = d.cross(ref).normalized()
            v = d.cross(u).normalized()
            aneis.append([p + (u * math.cos(a) + v * math.sin(a)) * raios[i]
                          for a in (2 * math.pi * k / lados for k in range(lados))])
        self.aneis(aneis)

    def bola(self, c, r, sub=2, ruido=0.0, giro=None):
        tmp = bmesh.new()
        bmesh.ops.create_icosphere(tmp, subdivisions=sub, radius=1)
        mapa = {}
        for v in tmp.verts:
            p = v.co.copy()
            k = 1 + (random.uniform(-ruido, ruido) if ruido else 0)
            p = Vector((p.x * r[0] * k, p.y * r[1] * k, p.z * r[2] * k))
            if giro:
                p.rotate(giro)
            mapa[v] = self.bm.verts.new(p + Vector(c))
        for f in tmp.faces:
            self.bm.faces.new([mapa[v] for v in f.verts])
        tmp.free()

    def objeto(self, nome, mats, suave=True):
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        me = bpy.data.meshes.new(nome)
        self.bm.to_mesh(me)
        self.bm.free()
        for m in mats:
            me.materials.append(m)
        for p in me.polygons:
            p.use_smooth = suave
        ob = bpy.data.objects.new(nome, me)
        bpy.context.scene.collection.objects.link(ob)
        return ob


def manto(P, perfil, lados=40, pregas=13, fase=0.0, quebra=0.0, joelho=None):
    """perfil: (z, cx, cy, rx, ry, força das pregas). Pregas verticais em V, como no drapeado de bronze."""
    aneis = []
    for z, cx, cy, rx, ry, f in perfil:
        a = []
        for i in range(lados):
            t = 2 * math.pi * i / lados
            onda = math.asin(math.sin(pregas * t + fase + quebra * z)) * (2 / math.pi)
            k = 1 + f * onda
            x, y = cx + math.cos(t) * rx * k, cy + math.sin(t) * ry * k
            if joelho is not None and math.sin(t) < 0:     # o joelho da perna livre empurra o pano
                y -= .058 * math.exp(-((x - joelho) / .065) ** 2 - ((z - .56) / .17) ** 2)
            a.append(Vector((x, y, z)))
        aneis.append(a)
    P.aneis(aneis)


def heroi(nome, variante):
    P = Peca()
    s = 1 if variante != 'b' else -1       # perna de apoio (contraposto)
    fase = {'a': 0.3, 'b': 1.9, 'c': 3.4}[variante]
    # pés com sandálias
    P.bola((-0.11, -0.055, 0.04), (0.062, 0.13, 0.042))
    P.bola((0.12, -0.02 - 0.06 * s, 0.04), (0.062, 0.13, 0.042))
    for x in (-0.11, 0.12):
        P.tubo([(x, 0.0, 0.05), (x * 0.95, 0.01, 0.20)], [0.052, 0.058])
    # himácion da cintura aos tornozelos
    manto(P, [(0.13, 0.00, 0.0, 0.215, 0.150, .13), (0.30, 0.00, 0.0, 0.205, 0.140, .12),
              (0.43, 0.004 * s, 0.0, 0.200, 0.137, .11), (0.55, 0.008 * s, 0.0, 0.195, 0.135, .09),
              (0.68, 0.015 * s, 0.0, 0.196, 0.137, .09), (0.80, 0.022 * s, 0.0, 0.200, 0.140, .08),
              (0.98, 0.028 * s, 0.0, 0.205, 0.145, .06), (1.10, 0.022 * s, 0.0, 0.175, 0.125, .04)],
          pregas=13, fase=fase, quebra=1.6, joelho=-0.09 * s)
    # tronco
    manto(P, [(1.06, 0.022 * s, 0.0, 0.170, 0.120, .03), (1.20, 0.012 * s, 0.0, 0.158, 0.112, .02),
              (1.36, 0.0, -0.004, 0.190, 0.128, .015), (1.50, 0.0, 0.0, 0.225, 0.120, .0),
              (1.57, 0.0, 0.0, 0.205, 0.100, .0), (1.615, 0.0, 0.0, 0.085, 0.075, .0)],
          pregas=9, fase=fase)
    # dobra grossa do manto em diagonal (ombro esquerdo ao quadril direito) e a volta nas costas
    P.tubo([(0.17, -0.01, 1.57), (0.12, -0.12, 1.45), (0.0, -0.14, 1.31), (-0.11, -0.13, 1.17),
            (-0.20, -0.04, 1.07)], [0.045, 0.052, 0.058, 0.055, 0.045])
    P.tubo([(0.17, 0.01, 1.57), (0.08, 0.12, 1.42), (-0.08, 0.13, 1.22), (-0.20, 0.03, 1.07)],
           [0.045, 0.06, 0.058, 0.045])
    for dz in (0.0, -0.085, -0.17):                      # pregas em curva na frente da saia
        P.tubo([(-0.19, -0.060, 1.04 + dz), (-0.12, -0.120, 0.975 + dz), (-0.03, -0.142, 0.945 + dz),
                (0.07, -0.135, 0.965 + dz), (0.14, -0.105, 1.015 + dz), (0.19, -0.055, 1.085 + dz)],
               [0.006, 0.014, 0.017, 0.015, 0.011, 0.005], lados=6)
    # pano caindo do braço esquerdo
    manto(P, [(0.55, 0.265, -0.02, 0.020, 0.055, .15), (0.85, 0.262, -0.02, 0.036, 0.070, .15),
              (1.12, 0.250, -0.01, 0.052, 0.078, .12), (1.24, 0.235, 0.0, 0.045, 0.060, .05)],
          lados=20, pregas=6, fase=fase)

    def braco(ombro, cotovelo, mao):
        P.tubo([ombro, cotovelo, mao], [0.062, 0.043, 0.028])
        P.bola(mao, (0.035, 0.035, 0.050))
        P.bola(ombro, (0.066, 0.066, 0.066), sub=2)

    if variante == 'a':       # apoiado no cetro
        braco((-0.215, 0.0, 1.51), (-0.33, -0.03, 1.27), (-0.34, -0.17, 1.37))
        P.tubo([(-0.34, -0.185, 0.02), (-0.34, -0.185, 2.00)], [0.017, 0.015])
        P.bola((-0.34, -0.185, 2.02), (0.03, 0.03, 0.045))
        braco((0.215, 0.0, 1.51), (0.265, 0.02, 1.24), (0.22, -0.13, 1.17))
    elif variante == 'b':     # oferece uma fiale (taça rasa)
        braco((-0.215, 0.0, 1.51), (-0.27, -0.06, 1.25), (-0.23, -0.31, 1.27))
        P.aneis([[Vector((-0.23 + math.cos(t) * r, -0.35 + math.sin(t) * r, z)) for t in
                  (2 * math.pi * k / 14 for k in range(14))] for r, z in ((0.03, 1.285), (0.078, 1.305), (0.082, 1.318))])
        braco((0.215, 0.0, 1.51), (0.285, 0.02, 1.25), (0.255, -0.08, 1.02))
    else:                     # mão erguida, como quem fala à tribo
        braco((-0.215, 0.0, 1.51), (-0.34, -0.10, 1.34), (-0.36, -0.22, 1.58))
        braco((0.215, 0.0, 1.51), (0.275, 0.03, 1.23), (0.23, -0.10, 1.10))

    # cabeça
    P.tubo([(0, 0.0, 1.57), (0, -0.01, 1.70)], [0.062, 0.052])
    P.bola((0, -0.015, 1.775), (0.090, 0.102, 0.118), sub=3)
    P.tubo([(0, -0.108, 1.800), (0, -0.132, 1.758)], [0.013, 0.021], lados=6)      # nariz
    P.tubo([(-0.052, -0.103, 1.812), (0, -0.112, 1.806), (0.052, -0.103, 1.812)], [0.011, 0.016, 0.011], lados=6)
    for x in (-0.092, 0.092):
        P.bola((x, -0.005, 1.775), (0.014, 0.022, 0.032), sub=1)
    P.bola((0, 0.012, 1.815), (0.105, 0.115, 0.100), sub=3, ruido=0.07)            # cabelo
    P.bola((0, 0.065, 1.745), (0.090, 0.065, 0.090), sub=3, ruido=0.10)
    if variante != 'b':
        P.bola((0, -0.080, 1.690), (0.070, 0.055, 0.078), sub=3, ruido=0.11)       # barba
        P.tubo([(-0.052, -0.100, 1.732), (0, -0.122, 1.738), (0.052, -0.100, 1.732)], [0.012, 0.018, 0.012], lados=6)
    if variante == 'c':       # elmo coríntio puxado para trás
        P.bola((0, 0.025, 1.880), (0.108, 0.125, 0.082), sub=3)
        P.tubo([(0, -0.10, 1.90), (0, -0.02, 1.995), (0, 0.11, 1.955), (0, 0.17, 1.83)],
               [0.012, 0.030, 0.030, 0.012], lados=6)
    else:                     # fita na cabeça
        aro = [(0.106 * math.cos(t), 0.008 + 0.116 * math.sin(t), 1.828) for t in (2 * math.pi * k / 20 for k in range(21))]
        P.tubo(aro, [0.010] * 21, lados=5)
    return P.objeto(nome, [BRONZE])


def leao(nome):
    P = Peca()
    # juba em duas coroas de mechas
    for n, raio, comp, y, giro0 in ((16, 0.205, 0.085, -0.030, 0.0), (13, 0.148, 0.070, -0.070, 0.24)):
        for i in range(n):
            t = 2 * math.pi * i / n + giro0
            d = Vector((math.cos(t), 0, math.sin(t)))
            a = d * (raio - comp) + Vector((0, y, 0))
            b = d * raio + Vector((0, y - 0.012, 0))
            c = d * (raio + comp * 0.30) + Vector((0, y + 0.025, 0))
            P.tubo([a, b, c], [0.034, 0.047, 0.022], lados=7)
    P.bola((0, -0.035, 0), (0.185, 0.055, 0.185), sub=3)                # fundo da cara
    P.bola((0, -0.095, 0.020), (0.125, 0.085, 0.125), sub=3)            # cabeça
    for x in (-0.052, 0.052):
        P.bola((x, -0.178, -0.032), (0.058, 0.052, 0.042), sub=2)       # focinho
        P.bola((x, -0.170, 0.050), (0.030, 0.018, 0.016), sub=2)        # olho
        P.tubo([(x * 0.25, -0.185, 0.072), (x * 1.0, -0.180, 0.088), (x * 1.95, -0.140, 0.062)],
               [0.016, 0.022, 0.008], lados=6)                           # sobrancelha
    P.tubo([(0, -0.170, 0.070), (0, -0.212, 0.002)], [0.020, 0.030], lados=8)
    P.bola((0, -0.222, -0.006), (0.038, 0.022, 0.024), sub=2)           # nariz
    P.bola((0, -0.140, -0.118), (0.062, 0.062, 0.028), sub=2)           # queixo (mandíbula aberta)
    for x in (-0.120, 0.120):
        P.bola((x, -0.075, 0.120), (0.042, 0.028, 0.050), sub=2)        # orelhas
    boca = len(P.bm.faces)
    P.bola((0, -0.155, -0.076), (0.047, 0.030, 0.027), sub=2)           # boca escura
    P.bm.faces.ensure_lookup_table()
    for f in P.bm.faces[boca:]:
        f.material_index = 1
    return P.objeto(nome, [PEDRA, BOCA])


objs = [heroi('heroi_a', 'a'), heroi('heroi_b', 'b'), heroi('heroi_c', 'c'), leao('leao')]
for ob in objs:
    tris = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    print('TRIS', ob.name, tris)
bpy.ops.export_scene.gltf(filepath=SAIDA, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=False)

if PREVIEW:
    cena = bpy.context.scene
    for i, ob in enumerate(objs[:3]):
        ob.location.x = i * 0.95
    objs[3].location = (2.95, 0, 1.45)
    objs[3].scale = (1.8, 1.8, 1.8)
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 4.3
    co = bpy.data.objects.new('c', cam); cena.collection.objects.link(co)
    co.location = (1.6 - 1.1, -6, 1.6); co.rotation_euler = (math.radians(86), 0, math.radians(-10))
    cena.camera = co
    cena.render.engine = 'BLENDER_WORKBENCH'
    cena.display.shading.light = 'STUDIO'
    cena.display.shading.color_type = 'MATERIAL'
    cena.display.shading.show_cavity = True
    cena.display.shading.cavity_type = 'BOTH'
    cena.render.resolution_x = 1400; cena.render.resolution_y = 800
    cena.render.filepath = PREVIEW
    bpy.ops.render.render(write_still=True)
