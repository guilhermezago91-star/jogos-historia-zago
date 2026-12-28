# Navios do Pireu: remos e olho pintado na trirreme, cópia sem remos nem mastro para o abrigo e ânforas novas no mercante.
# Uso: blender -b --factory-startup -P navios.py -- entrada.glb amphorae-rack.glb saida.glb   (entrada = o kit sem estes ajustes)
# Eixos no Blender: comprimento em +Y (proa), largura em X, linha d'água em z = 1.05.
import bpy, bmesh, sys
from math import cos, sin, pi
from mathutils import Vector
from mathutils.bvhtree import BVHTree

entrada, suporte, saida = sys.argv[-3:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=entrada)
navio = bpy.data.objects['Trirreme']
bm = bmesh.new(); bm.from_mesh(navio.data); uv = bm.loops.layers.uv.active
cor = lambda f: int(f.loops[0][uv].uv.x * 32)          # a paleta tem 32 cores lado a lado

tubo = [f for f in bm.faces if cor(f) in (24, 26) and f.calc_center_median().y > 15.3]
assert tubo, 'olho antigo não encontrado'
print('faces do olho antigo:', len(tubo))
bmesh.ops.delete(bm, geom=tubo, context='FACES')
casco = BVHTree.FromBMesh(bm)

def face(vs, c):
    f = bm.faces.new(vs)
    for l in f.loops: l[uv].uv = ((c + .5) / 32, .5)
    return f

def haste(a, b, w, h, c, r=1):                         # prisma de quatro lados, como no resto do modelo
    a, b = Vector(a), Vector(b); z = (b - a).normalized()
    x = z.cross(Vector((0, 0, 1)) if abs(z.z) < .98 else Vector((0, 1, 0))).normalized(); y = z.cross(x)
    an = [[bm.verts.new(p + (x * w * cos(t) + y * h * sin(t)) * s * .5 ** .5) for t in [2 * pi * (j + .5) / 4 for j in range(4)]] for p, s in ((a, 1), (b, r))]
    face(an[0][::-1], c); face(an[1], c)
    for j in range(4): face((an[0][j], an[0][(j + 1) % 4], an[1][(j + 1) % 4], an[1][j]), c)

# Olho pintado (ophthalmós): desenhado sobre o casco, camada por camada, sem sair para fora.
def pintar(s, pontos, c, folga):
    vs = []
    for y, z in pontos:
        p, n, *_ = casco.ray_cast(Vector((s * 6, y, z)), Vector((-s, 0, 0)))
        assert p, ('fora do casco', y, z)
        vs.append(bm.verts.new(p + Vector((s * folga, 0, 0))))
    centro = sum((v.co for v in vs), Vector()) / len(vs)
    m = bm.verts.new(centro + Vector((s * .012, 0, 0)))
    for i in range(len(vs)):
        tri = (m, vs[i], vs[(i + 1) % len(vs)])
        a, b, d = (v.co for v in tri)
        if (b - a).cross(d - a).x * s < 0: tri = (tri[0], tri[2], tri[1])
        face(tri, c)

def amendoa(cy, cz, ry, rz, n=16):
    return [(cy + ry * cos(2 * pi * i / n), cz + rz * sin(2 * pi * i / n) * (1 - .35 * cos(2 * pi * i / n) ** 2)) for i in range(n)]
def disco(cy, cz, r, n=12): return [(cy + r * cos(2 * pi * i / n), cz + r * sin(2 * pi * i / n)) for i in range(n)]

for s in (-1, 1):
    pintar(s, amendoa(15.55, 2.72, .72, .42), 24, .05)    # contorno escuro
    pintar(s, amendoa(15.55, 2.72, .6, .31), 26, .075)    # branco
    pintar(s, disco(15.62, 2.72, .22), 20, .1)            # íris
    pintar(s, disco(15.63, 2.72, .1), 24, .125)           # pupila

# Trirreme guardada no abrigo: a mesma, sem remos, mastro, verga, vela nem cabos.
copia = bm.copy()
bmesh.ops.remove_doubles(copia, verts=copia.verts, dist=1e-4)
vistos, fora = set(), []
for v in copia.verts:
    if v in vistos: continue
    ilha, pilha = [], [v]; vistos.add(v)
    while pilha:
        a = pilha.pop(); ilha.append(a)
        for e in a.link_edges:
            b = e.other_vert(a)
            if b not in vistos: vistos.add(b); pilha.append(b)
    if max(a.co.z for a in ilha) > 6.5: fora += ilha
bmesh.ops.delete(copia, geom=fora, context='VERTS')
malha = navio.data.copy(); malha.name = 'Trirreme_Guardada'; copia.to_mesh(malha); copia.free()
bpy.context.collection.objects.link(bpy.data.objects.new('Trirreme_Guardada', malha))

# Remos: saem das aberturas que o casco já tem (30 por fileira) e tocam a água, cada fileira mais longe que a de baixo.
L, A = 17.2, 2.64
largura = lambda t: A * (1 - .978 * abs(t) ** 4) ** .69
for s in (-1, 1):
    for j in range(30):
        y = (j - 14.5) * .78
        for fila in range(3):
            t = (y + fila * .19) / L
            porta = Vector((s * (largura(t) * (.933, .963, 1.007)[fila] - .08), t * L, 1.71 + fila * .236))
            fora = (1.45, 2.05, 2.65)[fila]
            ponta = Vector((s * (largura(t) + fora), t * L - .55, .98))
            pa = porta.lerp(ponta, .76)
            haste(porta, pa, .085, .085, 3 if fila != 1 else 2)
            haste(pa, ponta + (ponta - porta).normalized() * .2, .06, .2, 25, 1.35)

bm.to_mesh(navio.data); bm.free()
navio.data.calc_loop_triangles(); print('triângulos da trirreme:', len(navio.data.loop_triangles))

# Ânforas do mercante: a forma é a da ânfora do suporte já usado no jogo (amphorae-rack), pintada com a paleta deste kit.
antes = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=suporte)
rack = next(o for o in set(bpy.data.objects) - antes if o.type == 'MESH')
a = bmesh.new(); a.from_mesh(rack.data); a.transform(rack.matrix_world)
madeira = [i for i, m in enumerate(rack.data.materials) if m.name.startswith('Wood')]
xs = [v.co.x for v in a.verts]; meio = (min(xs) + max(xs)) / 2
bmesh.ops.delete(a, geom=[f for f in a.faces if f.material_index in madeira or abs(f.calc_center_median().x - meio) > .2], context='FACES')
bmesh.ops.remove_doubles(a, verts=a.verts, dist=1e-4)
molde = bpy.data.meshes.new('anfora'); a.to_mesh(molde); a.free()
o = bpy.data.objects.new('anfora', molde); bpy.context.collection.objects.link(o)
mod = o.modifiers.new('leve', 'DECIMATE'); mod.ratio = min(1, 260 / max(1, sum(len(p.vertices) - 2 for p in molde.polygons)))
leve = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
# em pé: o eixo mais comprido vai para z, pé em z = 0, altura 1
pts = [v.co.copy() for v in leve.vertices]; c = sum(pts, Vector()) / len(pts)
eixo = Vector((0, 0, 1))
for _ in range(30): eixo = sum(((p - c) * (p - c).dot(eixo) for p in pts), Vector()).normalized()
if eixo.z < 0: eixo.negate()
giro = eixo.rotation_difference(Vector((0, 0, 1)))
pts = [giro @ (p - c) for p in pts]
base = min(p.z for p in pts); alto = max(p.z for p in pts) - base
pts = [Vector((p.x, p.y, p.z - base)) / alto for p in pts]
faces = [list(p.vertices) for p in leve.polygons]
for q in set(bpy.data.objects) - antes: bpy.data.objects.remove(q)

barco = bpy.data.objects['Mercante']
bm = bmesh.new(); bm.from_mesh(barco.data); uv = bm.loops.layers.uv.active
velhos = [(s * 1.58, (j - 3) * .8) for j in range(7) for s in (-1, 1)]
def velho(f): return any(all((v.co.x - x) ** 2 + (v.co.y - y) ** 2 < .33 ** 2 and 3.07 < v.co.z < 3.95 for v in f.verts) for x, y in velhos)
some = [f for f in bm.faces if cor(f) in (1, 13, 14) and velho(f)]
print('faces dos vasos antigos:', len(some)); assert some
bmesh.ops.delete(bm, geom=some, context='FACES')

# Arrumadas como carga: fileiras juntas, inclinadas para dentro, apoiadas em travessas de madeira.
from mathutils import Matrix
H = 1.15
def anfora(x, y, z, incl, volta):
    m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(incl, 4, 'Y') @ Matrix.Rotation(volta, 4, 'Z') @ Matrix.Scale(H, 4)
    vs = [bm.verts.new(m @ p) for p in pts]
    for i, f in enumerate(faces):
        try: face([vs[k] for k in f], 14 if sum(pts[k].z for k in f) / len(f) < .8 else 13)
        except ValueError: pass
n = 0
for s in (-1, 1):
    for fila, x in enumerate((1.72, 1.2)):
        for j in range(10):
            anfora(s * x, (j - 4.5) * .52 + fila * .21, 3.04, -s * (.1 + .02 * (j % 3)), pi / 2 + j * .35); n += 1
    for x, z in ((1.99, 3.55), (.93, 3.55)):
        haste((s * x, -2.65, z), (s * x, 2.75, z), .09, .09, 2)
        for y in (-2.62, 0, 2.72): haste((s * x, y, 3.05), (s * x, y, z), .1, .1, 2)
bm.to_mesh(barco.data); bm.free()
print('ânforas:', n, 'faces de cada:', len(faces))
for nome in ('Mercante', 'Trirreme_Guardada'):
    d = bpy.data.objects[nome].data; d.calc_loop_triangles(); print(nome, len(d.loop_triangles))
bpy.ops.export_scene.gltf(filepath=saida, export_format='GLB', export_yup=True)
