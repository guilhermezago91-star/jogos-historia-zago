# Praça do Pireu: troca o piso em xadrez (malha Largo) por terra batida de bordas irregulares, com cascalho e trilhas gastas.
# Roda depois de navios.py. Uso: blender -b --factory-startup -P praca.py -- entrada.glb saida.glb
import bpy, sys
import numpy as np

entrada, saida = sys.argv[-2:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=entrada)
largo = bpy.data.objects['Largo']

W, H, LX, LY = 512, 384, 18.0, 13.5              # textura e tamanho em unidades do jogo (a praça tinha 16 x 12)
rng = np.random.default_rng(415)
x = (np.arange(W) + .5) / W * LX - LX / 2
y = (np.arange(H) + .5) / H * LY - LY / 2
X, Y = np.meshgrid(x, y)

def ruido(celula):                               # ruído suave, de -1 a 1; celula = tamanho das manchas em unidades
    nx, ny = int(LX / celula) + 3, int(LY / celula) + 3
    g = rng.random((ny, nx)) * 2 - 1
    u, v = (X + LX / 2) / celula, (Y + LY / 2) / celula
    i, j = u.astype(int), v.astype(int); f, h = u - i, v - j
    f, h = f * f * (3 - 2 * f), h * h * (3 - 2 * h)
    return (g[j, i] * (1 - f) + g[j, i + 1] * f) * (1 - h) + (g[j + 1, i] * (1 - f) + g[j + 1, i + 1] * f) * h

cor = np.zeros((H, W, 3)) + np.array([172., 134., 88.])
cor += (ruido(3.2) * 14 + ruido(1.1) * 9 + ruido(.3) * 7 + ruido(.09) * 6)[..., None]
# trilhas gastas (mais claras): do mar para as casas e entre as duas bancas
for d in (np.abs(X - .9 * np.sin(Y * .45)), np.abs(Y + .5 + .7 * np.sin(X * .4))):
    k = np.clip(1 - (d + ruido(.8) * .5) / 1.6, 0, 1)[..., None]
    cor += k * np.array([24., 21., 15.])
# cascalho: pedrinhas claras com sombra de um lado
for _ in range(900):
    cx, cy = rng.uniform(-LX / 2, LX / 2), rng.uniform(-LY / 2, LY / 2); r = rng.uniform(.025, .075)
    for dx, dy, tom in ((.028, -.028, -34), (0, 0, rng.uniform(14, 40))):
        cor[((X - cx - dx) ** 2 + (Y - cy - dy) ** 2 * 1.6) < r * r] += tom
# borda irregular que se desmancha na areia
d = np.maximum(np.abs(X) / (LX / 2), np.abs(Y) / (LY / 2)) * .5 + np.sqrt((X / (LX / 2)) ** 2 + (Y / (LY / 2)) ** 2) * .5
alfa = np.clip((.97 - d - ruido(1.4) * .09 - ruido(.35) * .05) / .14, 0, 1)

img = bpy.data.images.new('Terra batida', W, H, alpha=True)
img.pixels = np.dstack([np.clip(cor, 0, 255) / 255, alfa]).astype(np.float32).ravel()   # linha 0 = v 0
img.pack()
mat = bpy.data.materials.new('Terra batida'); mat.use_nodes = True
nos = mat.node_tree.nodes; bsdf = next(n for n in nos if n.type == 'BSDF_PRINCIPLED')
tex = nos.new('ShaderNodeTexImage'); tex.image = img
mat.node_tree.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
mat.node_tree.links.new(tex.outputs['Alpha'], bsdf.inputs['Alpha'])
bsdf.inputs['Roughness'].default_value = 1; mat.blend_method = 'BLEND'

m = bpy.data.meshes.new('Largo_terra')
m.from_pydata([(-LX / 2, -LY / 2, .047), (LX / 2, -LY / 2, .047), (LX / 2, LY / 2, .047), (-LX / 2, LY / 2, .047)], [], [(0, 1, 2, 3)])
uv = m.uv_layers.new()
for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]): uv.data[i].uv = c
m.materials.append(mat); largo.data = m
bpy.ops.export_scene.gltf(filepath=saida, export_format='GLB', export_yup=True)
