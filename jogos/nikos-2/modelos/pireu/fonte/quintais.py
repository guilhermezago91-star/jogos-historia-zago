# Bairro do Pireu: ruas retas de terra batida e quintais murados entre as casas (malhas Ruas e Quintais).
# Roda depois de praca.py. Uso: blender -b --factory-startup -P quintais.py -- entrada.glb amphorae-rack.glb saida.glb
# Eixos: X = u (ao longo da praia), Y = v (para dentro da terra). As portas das casas olham para -Y.
# Os muros daqui têm de bater com a lista MUROS de js/mundo/pireu.js.
import bpy, bmesh, sys
import numpy as np
from math import cos, sin, pi
from mathutils import Vector

entrada, suporte, saida = sys.argv[-3:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=entrada)
paleta = bpy.data.objects['Casa0'].data.materials[0]

# ---------- ânfora do suporte já usado no jogo ----------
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
mod = o.modifiers.new('leve', 'DECIMATE'); mod.ratio = min(1, 200 / max(1, sum(len(p.vertices) - 2 for p in molde.polygons)))
leve = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
pts = [v.co.copy() for v in leve.vertices]; c = sum(pts, Vector()) / len(pts)
eixo = Vector((0, 0, 1))
for _ in range(30): eixo = sum(((p - c) * (p - c).dot(eixo) for p in pts), Vector()).normalized()
if eixo.z < 0: eixo.negate()
pts = [eixo.rotation_difference(Vector((0, 0, 1))) @ (p - c) for p in pts]
base = min(p.z for p in pts); alto = max(p.z for p in pts) - base
pts = [Vector((p.x, p.y, p.z - base)) / alto for p in pts]
moldefaces = [list(p.vertices) for p in leve.polygons]
for q in set(bpy.data.objects) - antes: bpy.data.objects.remove(q)

# ---------- peças ----------
bm = bmesh.new(); uv = bm.loops.layers.uv.new()
def face(vs, c):
    try: f = bm.faces.new(vs)
    except ValueError: return
    for l in f.loops: l[uv].uv = ((c + .5) / 32, .5)
def prisma(a, b, w, h, c, n=4, r=1):
    a, b = Vector(a), Vector(b); z = (b - a).normalized()
    x = z.cross(Vector((0, 0, 1)) if abs(z.z) < .98 else Vector((0, 1, 0))).normalized(); y = z.cross(x)
    k = .5 ** .5 if n == 4 else .5
    an = [[bm.verts.new(p + (x * w * cos(t) + y * h * sin(t)) * s * k) for t in [2 * pi * (j + .5) / n for j in range(n)]] for p, s in ((a, 1), (b, r))]
    face(an[0][::-1], c); face(an[1], c)
    for j in range(n): face((an[0][j], an[0][(j + 1) % n], an[1][(j + 1) % n], an[1][j]), c)
def caixa(x, y, z, w, l, h, c): prisma((x, y, z - h / 2), (x, y, z + h / 2), w, l, c)

rng = np.random.default_rng(415)
def muro(x0, y0, x1, y1, cal=17):
    """trecho reto: pé de pedra, reboco e fiada de telhas em cima"""
    cx, cy, w, l = (x0 + x1) / 2, (y0 + y1) / 2, max(abs(x1 - x0), .3), max(abs(y1 - y0), .3)
    caixa(cx, cy, .24, w + .06, l + .06, .5, 27)
    caixa(cx, cy, 1.0, w, l, 1.05, cal)
    caixa(cx, cy, 1.6, w + .2, l + .2, .14, 14)
    caixa(cx, cy, 1.72, max(w - .1, .14), max(l - .1, .14), .12, 13)
def portao(x, y):
    for s in (-1, 1): caixa(x + s * .8, y, .98, .18, .36, 1.96, 2)
    caixa(x, y, 2.02, 1.86, .4, .16, 3)
    prisma((x - .7, y + .05, .85), (x - .2, y + .62, .85), .09, 1.62, 3)          # folha entreaberta
def anfora(x, y, h, volta=0, incl=0):
    vs = []
    for p in pts:
        q = Vector((p.x * cos(volta) - p.y * sin(volta), p.x * sin(volta) + p.y * cos(volta), p.z)) * h
        vs.append(bm.verts.new((x + q.x + incl * q.z, y + q.y, q.z + .02)))
    for f in moldefaces: face([vs[k] for k in f], 14 if sum(pts[k].z for k in f) / len(f) < .8 else 13)
def anforas(x, y, n, dx, dy):
    for i in range(n): anfora(x + dx * i, y + dy * i, .95 + .12 * (i % 3), i * 1.3, .05 * (i % 2))
def forno(x, y):
    for z0, z1, d in ((0, .3, 1.15), (.3, .6, .98), (.6, .82, .66), (.82, .94, .28)): prisma((x, y, z0), (x, y, z1), d, d, 12, 9, .82)
    caixa(x, y - .56, .26, .36, .08, .34, 24)
def poco(x, y):
    prisma((x, y, 0), (x, y, .72), 1.1, 1.1, 27, 10)
    prisma((x, y, .72), (x, y, .82), 1.22, 1.22, 8, 10)
    prisma((x, y, .83), (x, y, .835), .8, .8, 24, 10)
    for s in (-1, 1): caixa(x + s * .5, y, 1.15, .1, .1, 1.35, 2)
    prisma((x - .6, y, 1.82), (x + .6, y, 1.82), .11, .11, 3, 6)
def banco(x, y, w=1.5):
    caixa(x, y, .5, w, .46, .1, 3)
    for s in (-1, 1): caixa(x + s * (w / 2 - .12), y, .23, .1, .4, .46, 2)
def arvore(x, y, h=2.8):
    prisma((x, y, 0), (x + .1, y, h * .55), .3, .3, 2, 7, .6)
    for dx, dy, dz, d in ((0, 0, .78, 1.7), (.55, .2, .66, 1.1), (-.5, -.25, .7, 1.2), (.05, -.35, .96, 1.0)):
        c = int(rng.choice([28, 29, 29]))
        cz = h * dz
        prisma((x + dx, y + dy, cz - d * .34), (x + dx, y + dy, cz), d * .55, d * .55, c, 7, 1.8)
        prisma((x + dx, y + dy, cz), (x + dx, y + dy, cz + d * .34), d * .99, d * .99, c, 7, .42)
def varal(x0, x1, y):
    for x in (x0, x1): caixa(x, y, .95, .09, .09, 1.9, 2)
    prisma((x0, y, 1.82), (x1, y, 1.82), .03, .03, 2)
    n = int((x1 - x0) / .85)
    for i in range(n):
        alto_ = .75 + .2 * (i % 2)
        caixa(x0 + (i + .55) * (x1 - x0) / n, y, 1.82 - alto_ / 2, .6, .04, alto_, [23, 26, 22, 25][i % 4])
def telheiro(x0, x1, y0, y1):
    for x in (x0 + .12, x1 - .12):
        caixa(x, y0 + .12, .95, .14, .14, 1.9, 2); caixa(x, y1 - .12, 1.15, .14, .14, 2.3, 2)
    n = max(2, round((x1 - x0) / .42))
    for i in range(n):
        x = x0 + (i + .5) * (x1 - x0) / n
        prisma((x, y0 - .15, 1.92), (x, y1 + .05, 2.34), (x1 - x0) / n * .96, .09, int(rng.choice([12, 14, 15])))

# ---------- quintais da fileira da frente (portas para a rua da praia) ----------
F, T = 34.75, 41.25
muro(-25, F, -24.3, F); muro(-22.7, F, -22.1, F); portao(-23.5, F); muro(-25, F, -25, T); muro(-25, T, -22.1, T)
muro(-2.9, F, -2.3, F, 18); muro(-.7, F, -.1, F, 18); portao(-1.5, F); muro(-2.9, T, -.1, T, 18)
muro(8.1, F, 8.7, F, 16); muro(10.3, F, 11, F, 16); portao(9.5, F); muro(11, F, 11, T, 16); muro(8.1, T, 11, T, 16)
# ---------- quintais da fileira de trás (portas para a rua do meio, quintal nos fundos) ----------
G, U = 45.75, 55.75
muro(-25, G, -24.3, G, 16); muro(-22.7, G, -22.1, G, 16); portao(-23.5, G); muro(-25, G, -25, U, 16); muro(-25, U, -14, U, 16); muro(-14, 52.6, -14, U, 16)
muro(-11, 52.6, -11, U); muro(-11, U, 11, U); muro(11, G, 11, U)
muro(-2.9, G, -2.3, G, 18); muro(-.7, G, -.1, G, 18); portao(-1.5, G)
muro(8.1, G, 8.7, G); muro(10.3, G, 11, G); portao(9.5, G)

# ---------- o que há em cada quintal (cada um diferente) ----------
anforas(-24.4, 37.0, 3, 0, .7); banco(-23.4, 40.6)
arvore(-1.5, 38.6); anforas(-2.4, 40.4, 2, .75, 0)
forno(9.8, 39.6); banco(9.5, 36.0); anfora(10.4, 37.4, 1.1)
arvore(-24.3, 54.9, 3.2); poco(-18.5, 55.0); varal(-17.2, -14.6, 54.3)
telheiro(-10.8, -6.6, 52.55, 55.5); anforas(-10.2, 54.9, 4, .8, 0); banco(-7.6, 53.3)
forno(-4.6, 54.4); arvore(-1.4, 50.6, 2.6); varal(.6, 4.6, 54.6)
poco(9.4, 49.0); telheiro(5.2, 9.2, 52.55, 55.5); anforas(10.2, 53.0, 3, 0, .8); banco(6.6, 54.6)

malha = bpy.data.meshes.new('Quintais'); bm.to_mesh(malha); bm.free(); malha.materials.append(paleta)
bpy.context.collection.objects.link(bpy.data.objects.new('Quintais', malha))
malha.calc_loop_triangles(); print('Quintais', len(malha.loop_triangles))

# ---------- ruas de terra batida ----------
X0, X1, Y0, Y1, E = -27.0, 13.0, 29.5, 57.0, 16          # área em unidades e pontos por unidade
W, H = int((X1 - X0) * E), int((Y1 - Y0) * E)
X, Y = np.meshgrid(X0 + (np.arange(W) + .5) / E, Y0 + (np.arange(H) + .5) / E)
def ruido(celula):
    g = rng.random((int((Y1 - Y0) / celula) + 3, int((X1 - X0) / celula) + 3)) * 2 - 1
    u, v = (X - X0) / celula, (Y - Y0) / celula
    i, j = u.astype(int), v.astype(int); f, h = u - i, v - j
    f, h = f * f * (3 - 2 * f), h * h * (3 - 2 * h)
    return (g[j, i] * (1 - f) + g[j, i + 1] * f) * (1 - h) + (g[j + 1, i] * (1 - f) + g[j + 1, i + 1] * f) * h
tremor = ruido(1.3) * .28 + ruido(.35) * .14
def faixa(cx, cy, mx, my):                              # 1 dentro do retângulo, borda que se desmancha
    d = np.maximum(np.abs(X - cx) - mx, np.abs(Y - cy) - my) + tremor
    return np.clip(.5 - d / .7, 0, 1)
alfa = np.maximum.reduce([faixa(-7, 32.4, 18.5, 1.75), faixa(-7, 43.5, 18.8, 1.75), faixa(-12.5, 43.3, 1.25, 12.6), faixa(-1.5, 31.6, 1.2, 2.4)])
cor = np.zeros((H, W, 3)) + np.array([170., 132., 87.])
cor += (ruido(3.0) * 12 + ruido(1.0) * 9 + ruido(.3) * 7 + ruido(.1) * 5)[..., None]
for cy in (32.4, 43.5):                                  # o meio pisado, mais claro
    cor += np.clip(1 - np.abs(Y - cy - ruido(2.0) * .4) / 1.1, 0, 1)[..., None] * np.array([22., 19., 13.])
for _ in range(1600):
    cx, cy, r = rng.uniform(X0 + .2, X1 - .2), rng.uniform(Y0 + .2, Y1 - .2), rng.uniform(.035, .085)
    i, j = int((cx - X0) * E), int((cy - Y0) * E)
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            if 0 <= j + dy < H and 0 <= i + dx < W and (dx / E) ** 2 + (dy / E) ** 2 < r * r:
                cor[j + dy, i + dx] += 30 if dy >= 0 else -26
img = bpy.data.images.new('Ruas de terra', W, H, alpha=True)
img.pixels = np.dstack([np.clip(cor, 0, 255) / 255, alfa]).astype(np.float32).ravel()
img.pack()
mat = bpy.data.materials.new('Ruas de terra'); mat.use_nodes = True
nos = mat.node_tree.nodes; bsdf = next(n for n in nos if n.type == 'BSDF_PRINCIPLED')
tex = nos.new('ShaderNodeTexImage'); tex.image = img
mat.node_tree.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
mat.node_tree.links.new(tex.outputs['Alpha'], bsdf.inputs['Alpha'])
bsdf.inputs['Roughness'].default_value = 1; mat.blend_method = 'BLEND'
r = bpy.data.meshes.new('Ruas')
r.from_pydata([(X0, Y0, .035), (X1, Y0, .035), (X1, Y1, .035), (X0, Y1, .035)], [], [(0, 1, 2, 3)])
t = r.uv_layers.new()
for i, p in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]): t.data[i].uv = p
r.materials.append(mat); bpy.context.collection.objects.link(bpy.data.objects.new('Ruas', r))
bpy.ops.export_scene.gltf(filepath=saida, export_format='GLB', export_yup=True)
