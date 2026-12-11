# Estalagem (pandokeion) do Nikos 2.0 - Atenas, c. 415 a.C.
# Segue a prancha "Estalagem Grega: Reconstrucao e Planta" (24 x 16 u, patio,
# quartos em dois pavimentos com galeria, refeitorio com cozinha, estabulo e
# depositos). Reaproveita as pecas da taverna, da padaria, do kit e a oliveira
# aprovada do Nikos 2.0 (0 A.D., D-079); fabrica so
# o que falta no inventario (camas, baus, galeria de madeira com guarda-corpo,
# escada de madeira, baias, cocho, feno e bancos de tabua).
#
#   blender -b --python montar_hospedaria.py -- <raiz do repositorio> <raiz do kit> [oliveira.glb]
# Saidas: modelos/hospedaria/hospedaria.glb, fonte/Hospedaria.blend, fonte/medidas.json
#
# Eixos do Blender: X leste, Y norte, Z alto. Fachada com o portao para -Y.
# Chao externo em Z 0; piso do terreo em Z 0,20; piso do pavimento superior em 3,35.
import bpy, bmesh, json, math, os, sys
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
REPO = argv[0] if argv else 'C:/Users/guilh/Documents/GitHub/wt-nikos-padaria'
KIT = argv[1] if len(argv) > 1 else 'C:/Users/guilh/Documents/GitHub/GREEK-ARCHITECTURE-MODULAR-KIT'
# Oliveira aprovada do Nikos 2.0 (0 A.D., D-079), em modelos/0ad/. Enquanto a branch dela não entra na
# paridade, o caminho pode ser passado como terceiro argumento.
OLIVEIRA = argv[2] if len(argv) > 2 else os.path.join(REPO, 'jogos', 'nikos-2', 'modelos', '0ad', 'flora-trees-olive.glb')
N2 = os.path.join(REPO, 'jogos', 'nikos-2')
N1 = os.path.join(REPO, 'jogos', 'nikos')
SAIDA = os.path.join(N2, 'modelos', 'hospedaria')
FONTE = os.path.join(SAIDA, 'fonte')

PISO = 0.20            # piso do terreo
TOPO_T = 3.20          # topo das paredes do terreo (pe-direito 3,0)
PISO2 = 3.35           # piso da galeria e dos quartos de cima (tabuado de 0,15)
TOPO_S = 5.90          # topo das paredes do pavimento superior (pe-direito ~2,55)
EX, EY = 11.8, 7.8     # linhas de centro das paredes externas (casca 24 x 16)
ESP, ESP_I = 0.40, 0.25

bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene
cena.name = 'Estalagem (pandokeion) · montagem'

def colecao(nome):
    c = bpy.data.collections.new(nome); cena.collection.children.link(c); return c

C_FONTE = colecao('0. Fontes reaproveitadas (ocultas)')
GRUPOS = {
    'corpo': colecao('1. Corpo do térreo · paredes, pisos, vãos, pilares, escada'),
    'pavimento_superior': colecao('2. Pavimento superior · galeria, paredes e quartos de cima'),
    'cobertura': colecao('3. Coberturas · removíveis'),
    'equipamentos': colecao('4. Equipamentos · forno, poço, cochos e baias'),
    'moveis': colecao('5. Móveis · camas, baús, mesas, bancos, prateleira'),
    'utensilios': colecao('6. Utensílios · jarros, sacos, cestos, feno'),
    'vegetacao': colecao('7. Vegetação · oliveira do pátio'),
}

def mover(o, grupo):
    for c in list(o.users_collection):
        c.objects.unlink(o)
    GRUPOS[grupo].objects.link(o)
    o['grupo_validacao'] = grupo
    for f in o.children:
        mover(f, grupo)
    return o

def importar(caminho):
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=caminho)
    novos = [o for o in bpy.data.objects if o not in antes]
    for o in novos:
        for c in list(o.users_collection):
            c.objects.unlink(o)
        C_FONTE.objects.link(o); o.hide_render = True; o.hide_set(True)
    mapa = {o.name: o for o in novos}
    for o in novos:
        o.name = 'fonte · ' + o.name
    return mapa

def fonte_unica(caminho, so=None):
    objs = [o for n, o in importar(caminho).items() if o.type == 'MESH' and (so is None or n == so)]
    if len(objs) > 1:
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs:
            o.hide_set(False); o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        bpy.ops.object.join(); objs[0].hide_set(True)
    objs[0].parent = None
    return objs[0]

TAV = importar(os.path.join(N2, 'modelos', 'ceramico', 'taverna.glb'))
PAD = importar(os.path.join(N2, 'modelos', 'padaria', 'padaria-moinho.glb'))
F = {
    'batentes': fonte_unica(os.path.join(KIT, 'doors', 'batentes.glb')),
    'poco': fonte_unica(os.path.join(KIT, 'hydraulic-structures', 'poco.glb')),
    'telhado_meia': fonte_unica(os.path.join(KIT, 'roofs', 'cobertura_uma_agua.glb')),
    'jarro': fonte_unica(os.path.join(N1, 'modelos', 'lowpoly', 'pithos_jar.glb')),
    'banco_pedra': fonte_unica(os.path.join(N1, 'modelos', 'lowpoly', 'marble_bench.glb')),
    'saco': fonte_unica(os.path.join(KIT, 'workshops', 'saco.glb')),
    'cesto': fonte_unica(os.path.join(KIT, 'commercial', 'cesto.glb')),
    'oliveira': fonte_unica(OLIVEIRA),
}

def copiar(fonte, nome, grupo, loc=(0, 0, 0), rz=0.0, esc=(1, 1, 1), base=True, malha_propria=False):
    """Cópia com a rotação original da peça (base) girada rz em torno de Z."""
    o = fonte.copy()
    if malha_propria:
        o.data = fonte.data.copy()
    o.name = nome; o.parent = None
    rot = fonte.matrix_world.to_3x3().normalized().to_4x4() if base else Matrix.Identity(4)
    o.matrix_world = Matrix.Translation(loc) @ Matrix.Rotation(rz, 4, 'Z') @ rot @ Matrix.Diagonal((*esc, 1))
    o.hide_render = False
    cena.collection.objects.link(o); mover(o, grupo); o.hide_set(False)
    return o

def caixa_mundo(o):
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for c in o.bound_box]
    return Vector([min(p[i] for p in pts) for i in range(3)]), Vector([max(p[i] for p in pts) for i in range(3)])

def assentar(o, cx, cy, z):
    mn, mx = caixa_mundo(o)
    o.matrix_world = Matrix.Translation((cx - (mn.x + mx.x) / 2, cy - (mn.y + mx.y) / 2, z - mn.z)) @ o.matrix_world
    return o

def pegar(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o

def aplicar_transformacao(o):
    pegar(o); bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c)

def material(nome, cor, rug=0.85):
    m = bpy.data.materials.new(nome); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*srgb(cor), 1); b.inputs['Roughness'].default_value = rug
    b.inputs['Metallic'].default_value = 0.0; m.diffuse_color = (*srgb(cor), 1)
    return m

# Materiais da própria taverna (reboco, faixa de ocre, pedra do soco) e alguns novos.
mods = TAV['Fundo 1'].data.materials
def mat_tav(prefixo):
    return next(m for m in mods if m.name.startswith(prefixo))
M = {
    'reboco': mat_tav('Reboco claro'), 'ocre': mat_tav('Taverna · faixa'), 'soco': mat_tav('Pedra calcária'),
    'madeira': TAV['Soleira'].data.materials[0],
    'tabua': material('Estalagem · tábua de pinho', '#9A6E45', 0.8),
    'tabua_esc': material('Estalagem · madeira escura', '#5F4330', 0.85),
    'colchao': material('Estalagem · colchão de lã crua', '#D9CBAA', 1.0),
    'manta': material('Estalagem · manta tingida', '#8E4B3A', 1.0),
    'feno': material('Estalagem · feno', '#C8A85E', 1.0),
    'terra': material('Estalagem · chão batido do estábulo', '#8C7356', 1.0),
    'pedra': material('Estalagem · pedra do cocho', '#A39885', 0.95),
    'agua': material('Estalagem · água', '#4E6E78', 0.2),
}

def malha(nome, grupo, bm, mats, loc=(0, 0, 0), rot=(0, 0, 0)):
    me = bpy.data.meshes.new(nome); bm.to_mesh(me); bm.free()
    for m in mats:
        me.materials.append(m)
    o = bpy.data.objects.new(nome, me); o.location = loc; o.rotation_euler = rot
    cena.collection.objects.link(o); mover(o, grupo)
    return o

def bm_caixa(bm, cx, cy, z0, sx, sy, sz, mat=0):
    r = bmesh.ops.create_cube(bm, size=1.0); vs = r['verts']
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=vs)
    bmesh.ops.translate(bm, vec=(cx, cy, z0 + sz / 2), verts=vs)
    for f in {f for v in vs for f in v.link_faces}:
        f.material_index = mat
    return vs

def bm_esfera(bm, cx, cy, cz, rx, ry, rz, seg=8, aneis=4, mat=0):
    res = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=aneis, radius=1.0)
    vs = res['verts']
    bmesh.ops.delete(bm, geom=[v for v in vs if v.co.z < -1e-4], context='VERTS')
    vs = [v for v in vs if v.is_valid]
    borda = [e for e in bm.edges if e.is_boundary and all(v in vs for v in e.verts)]
    if borda:
        bmesh.ops.holes_fill(bm, edges=borda, sides=0)
    for v in vs:
        v.co = Vector((cx + v.co.x * rx, cy + v.co.y * ry, cz + v.co.z * rz))
    for f in {f for v in vs for f in v.link_faces}:
        f.material_index = mat

def cortar(o, cortadores):
    for i, (cx, cy, z0, sx, sy, sz) in enumerate(cortadores):
        bm = bmesh.new(); bm_caixa(bm, cx, cy, z0, sx, sy, sz)
        me = bpy.data.meshes.new('cortador'); bm.to_mesh(me); bm.free()
        c = bpy.data.objects.new('cortador', me); cena.collection.objects.link(c)
        mod = o.modifiers.new('vao%d' % i, 'BOOLEAN'); mod.operation = 'DIFFERENCE'; mod.solver = 'EXACT'; mod.object = c
        pegar(o); bpy.ops.object.modifier_apply(modifier=mod.name)
        bpy.data.objects.remove(c, do_unlink=True)

# ---------------------------------------------------------------- registro de colisão
med = {'colisores': {'terreo': [], 'superior': []}, 'pontos': {'terreo': {}, 'superior': {}}}
def col_caixa(nivel, nome, x0, y0, x1, y1):
    med['colisores'][nivel].append({'nome': nome, 'tipo': 'caixa', 'x': round((x0 + x1) / 2, 3), 'y': round((y0 + y1) / 2, 3),
                                    'sx': round(abs(x1 - x0), 3), 'sy': round(abs(y1 - y0), 3), 'rot': 0})
def col_circ(nivel, nome, x, y, r):
    med['colisores'][nivel].append({'nome': nome, 'tipo': 'circulo', 'x': round(x, 3), 'y': round(y, 3), 'r': r})

def trechos(L, vaos):
    """Partes cheias de um segmento de comprimento L, dado vãos (t0, t1) ao longo dele."""
    cheios, t = [], 0.0
    for a, b in sorted(vaos):
        if a > t:
            cheios.append((t, a))
        t = max(t, b)
    if t < L:
        cheios.append((t, L))
    return cheios

def registrar_parede(nivel, nome, x0, y0, x1, y1, esp, portas=()):
    """Colisão de uma parede reta com portas (t0, t1) medidas a partir de (x0, y0)."""
    L = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / L, (y1 - y0) / L
    for a, b in trechos(L, portas):
        ax, ay, bx, by = x0 + ux * a, y0 + uy * a, x0 + ux * b, y0 + uy * b
        if abs(ux) > 0.5:
            col_caixa(nivel, nome, ax, ay - esp / 2, bx, by + esp / 2)
        else:
            col_caixa(nivel, nome, ax - esp / 2, ay, bx + esp / 2, by)

def parede_simples(nome, grupo, x0, y0, x1, y1, z0, z1, esp, vaos=(), faixa=True, nivel=None):
    """Parede de caixas com soco de pedra, faixa de ocre e reboco (mesma leitura das paredes
    da taverna). vaos: (t0, t1, zb, zt) ao longo do eixo; zb == z0 é porta."""
    L = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / L, (y1 - y0) / L
    bm = bmesh.new()
    def peca(a, b, za, zb):
        if b - a < 1e-3 or zb - za < 1e-3:
            return
        cx, cy = x0 + ux * (a + b) / 2, y0 + uy * (a + b) / 2
        sx, sy = (b - a, esp) if abs(ux) > 0.5 else (esp, b - a)
        camadas = [(za, zb, 0)]
        if faixa and za <= z0 + 1e-3:
            camadas = [(za, min(zb, za + 0.38), 2), (za + 0.38, min(zb, za + 0.62), 1), (za + 0.62, zb, 0)]
        for c0, c1, m in camadas:
            if c1 > c0:
                bm_caixa(bm, cx, cy, c0, sx, sy, c1 - c0, m)
    for a, b in trechos(L, [(v[0], v[1]) for v in vaos]):
        peca(a, b, z0, z1)
    for a, b, zb, zt in vaos:
        peca(a, b, zt, z1)
        if zb > z0 + 1e-3:
            peca(a, b, z0, zb)
    o = malha(nome, grupo, bm, [M['reboco'], M['ocre'], M['soco']])
    if nivel:
        registrar_parede(nivel, nome, x0, y0, x1, y1, esp, [(v[0], v[1]) for v in vaos if v[2] <= z0 + 1e-3])
    return o

def vergas(nome, grupo, x0, y0, x1, y1, vaos, esp):
    L = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / L, (y1 - y0) / L
    bm = bmesh.new()
    for a, b, zb, zt in vaos:
        cx, cy = x0 + ux * (a + b) / 2, y0 + uy * (a + b) / 2
        sx, sy = (b - a + 0.3, esp + 0.04) if abs(ux) > 0.5 else (esp + 0.04, b - a + 0.3)
        bm_caixa(bm, cx, cy, zt, sx, sy, 0.14, 0)
    return malha(nome, grupo, bm, [M['madeira']])

# ================================================================ 1. CORPO DO TÉRREO
# Paredes externas: módulo da taverna (soco, faixa de ocre e reboco) com 3 u de largura.
fundo, oeste, leste = TAV['Fundo 1'], TAV['Oeste 1'], TAV['Leste 1']
ez, ey = (TOPO_T - PISO) / 3.2, ESP / 0.30
def rz_de(o):
    return o.matrix_world.to_euler().z
R_F, R_O, R_L = rz_de(fundo), rz_de(oeste), rz_de(leste)

PORTAO = (0.70, 3.10, 2.60)                # x0, x1, altura livre (prancha: 2,4 u + batentes)
ext = []
def modulo_ext(nome, fonte, x, y, comp, rz_extra, cortes):
    o = copiar(fonte, nome, 'corpo', (x, y, PISO), rz_extra, base=False, malha_propria=bool(cortes))
    o.matrix_world = Matrix.Translation((x, y, PISO)) @ Matrix.Rotation(rz_extra, 4, 'Z') @ \
        fonte.matrix_world.to_3x3().normalized().to_4x4() @ Matrix.Diagonal((comp / 2.0, ey, ez, 1))
    if cortes:
        aplicar_transformacao(o); cortar(o, cortes)
    ext.append(o)
    return o

def janela(cx, cy, ao_longo_x, z0=2.05, z1=2.65, w=0.6):
    return (cx, cy, z0, w if ao_longo_x else 1.2, 1.2 if ao_longo_x else w, z1 - z0)

vaos_sul = [(sum(PORTAO[:2]) / 2, -EY, PISO - 0.01, PORTAO[1] - PORTAO[0], 1.2, PORTAO[2] + 0.01),
            janela(-10.0, -EY, True), janela(-7.0, -EY, True), janela(9.0, -EY, True)]
vaos_norte = [janela(x, EY, True) for x in (-9.85, -6.5, -3.5, -0.5, 2.5, 8.8)]
vaos_oeste = [janela(-EX, y, False) for y in (-0.5, 2.5, 5.85, -5.0)]
vaos_leste = [janela(EX, y, False) for y in (-5.9, 0.0, 5.9)]
def tocam(vaos, mn, mx):
    return [v for v in vaos if v[0] - v[3] / 2 < mx.x + 1e-3 and v[0] + v[3] / 2 > mn.x - 1e-3
            and v[1] - v[4] / 2 < mx.y + 1e-3 and v[1] + v[4] / 2 > mn.y - 1e-3]
for i in range(8):
    x = -EX - ESP / 2 + 1.5 + 3.0 * i
    for nome, y, vaos, rzx in (('Sul', -EY, vaos_sul, math.pi), ('Norte', EY, vaos_norte, 0.0)):
        mn, mx = Vector((x - 1.5, y - 1, 0)), Vector((x + 1.5, y + 1, 9))
        modulo_ext('%s %d' % (nome, i + 1), fundo, x, y, 3.0, rzx, tocam(vaos, mn, mx))
lado = (2 * EY - ESP) / 5
for i in range(5):
    y = -EY + ESP / 2 + lado / 2 + lado * i
    for nome, x, fonte, vaos in (('Oeste', -EX, oeste, vaos_oeste), ('Leste', EX, leste, vaos_leste)):
        mn, mx = Vector((x - 1, y - lado / 2, 0)), Vector((x + 1, y + lado / 2, 9))
        modulo_ext('%s %d' % (nome, i + 1), fonte, x, y, lado, 0.0, tocam(vaos, mn, mx))
L_SUL = 2 * EX
registrar_parede('terreo', 'externa sul', -EX - ESP / 2, -EY, EX + ESP / 2, -EY, ESP, [(PORTAO[0] + EX + ESP / 2, PORTAO[1] + EX + ESP / 2)])
registrar_parede('terreo', 'externa norte', -EX - ESP / 2, EY, EX + ESP / 2, EY, ESP)
registrar_parede('terreo', 'externa oeste', -EX, -EY, -EX, EY, ESP)
registrar_parede('terreo', 'externa leste', EX, -EY, EX, EY, ESP)
vergas('Vergas e peitoris da fachada', 'corpo', -EX, -EY, EX, -EY,
       [(PORTAO[0] + EX, PORTAO[1] + EX, PISO, PORTAO[2] + PISO)] +
       [(v[0] - 0.3 + EX, v[0] + 0.3 + EX, v[2], v[2] + v[5]) for v in vaos_sul[1:]] +
       [(v[0] - 0.3 + EX, v[0] + 0.3 + EX, v[2] - 0.16, v[2] - 0.14) for v in vaos_sul[1:]], ESP)
bat = copiar(F['batentes'], 'Batentes do portão', 'corpo', (0, 0, 0), math.pi, base=True,
             esc=((PORTAO[1] - PORTAO[0] + 0.14) / 1.32, (ESP + 0.04) / 0.34, PORTAO[2] / 2.02))
assentar(bat, sum(PORTAO[:2]) / 2, -EY, PISO)

# Pisos: 3 x 3 cópias do piso de lajes da taverna; chão batido no estábulo.
piso = TAV['Piso de pedra']
for i in range(3):
    for j in range(3):
        copiar(piso, 'Piso de lajes %d.%d' % (i + 1, j + 1), 'corpo', (-8.2 + 8.2 * i, -5.533 + 5.533 * j, 0), 0.0,
               esc=(8.2 / 8.6, 5.533 / 6.6, 1))
bm = bmesh.new(); bm_caixa(bm, 8.8, 0, 0, 5.6, 7.75, 0.025, 0)
malha('Estábulo · chão batido', 'corpo', bm, [M['terra']], (0, 0, PISO))

# Paredes internas do térreo (vãos: t0, t1, zb, zt ao longo da parede)
P_H = PISO + 2.2   # verga das portas
Y_N = 3.95         # face do bloco norte voltada ao pátio
X_W = -7.95        # face do bloco oeste voltada ao pátio
def porta(c, x_inicial, w=1.2, h=P_H):
    return (c - x_inicial - w / 2, c - x_inicial + w / 2, PISO, h)
portas_n = [porta(c, X_W) for c in (-6.475, -3.5, -0.5, 2.5, 4.9)]
parede_simples('Bloco norte · parede do pátio', 'corpo', X_W, Y_N, 5.8, Y_N, PISO, TOPO_T, ESP_I, portas_n, nivel='terreo')
vergas('Bloco norte · vergas das portas', 'corpo', X_W, Y_N, 5.8, Y_N, portas_n, ESP_I)
for i, x in enumerate((-5.0, -2.0, 1.0, 4.0)):
    parede_simples('Bloco norte · divisória %d' % (i + 1), 'corpo', x, Y_N, x, EY - ESP / 2, PISO, TOPO_T, 0.15, nivel='terreo')
portas_w = [porta(c, -1.95) for c in (-0.45, 2.5)] + [porta(5.85, -1.95)]
parede_simples('Bloco oeste · parede do pátio', 'corpo', X_W, -1.95, X_W, EY - ESP / 2, PISO, TOPO_T, ESP_I, portas_w, nivel='terreo')
vergas('Bloco oeste · vergas das portas', 'corpo', X_W, -1.95, X_W, EY - ESP / 2, portas_w, ESP_I)
parede_simples('Bloco oeste · divisória', 'corpo', -EX + ESP / 2, 1.0, X_W, 1.0, PISO, TOPO_T, 0.15, nivel='terreo')
parede_simples('Bloco oeste · divisória do depósito', 'corpo', -EX + ESP / 2, Y_N, X_W, Y_N, PISO, TOPO_T, 0.15, nivel='terreo')
# Refeitório e cozinha (sudoeste): parede norte e parede leste com vão largo para o pátio
parede_simples('Refeitório · parede norte', 'corpo', -EX + ESP / 2, -2.1, -4.9, -2.1, PISO, TOPO_T, ESP_I, nivel='terreo')
vao_ref = [(-5.6 + EY - ESP / 2, -3.2 + EY - ESP / 2, PISO, P_H + 0.2)]
parede_simples('Refeitório · parede do pátio', 'corpo', -5.0, -EY + ESP / 2, -5.0, -2.1, PISO, TOPO_T, ESP_I, vao_ref, nivel='terreo')
vergas('Refeitório · verga', 'corpo', -5.0, -EY + ESP / 2, -5.0, -2.1, vao_ref, ESP_I)
# Ala leste: depósito de bagagens (sul), estábulo (meio), armazém (norte)
vao_bag = [porta(-5.9, -EY + ESP / 2)]
vao_est = [(0.6 + 4.0, 2.8 + 4.0, PISO, P_H + 0.2)]
parede_simples('Ala leste · parede do depósito', 'corpo', 5.8, -EY + ESP / 2, 5.8, -4.0, PISO, TOPO_T, ESP_I, vao_bag, nivel='terreo')
parede_simples('Ala leste · parede do estábulo', 'corpo', 5.8, -4.0, 5.8, 4.0, PISO, TOPO_T, ESP_I, vao_est, nivel='terreo')
vergas('Ala leste · vergas', 'corpo', 5.8, -4.0, 5.8, 4.0, vao_est, ESP_I)
vergas('Ala leste · verga do depósito', 'corpo', 5.8, -EY + ESP / 2, 5.8, -4.0, vao_bag, ESP_I)
vao_arm = [porta(6.0, Y_N)]
parede_simples('Ala leste · parede do armazém', 'corpo', 5.8, Y_N, 5.8, EY - ESP / 2, PISO, TOPO_T, ESP_I, vao_arm, nivel='terreo')
parede_simples('Estábulo · parede sul', 'corpo', 5.8, -4.0, EX - ESP / 2, -4.0, PISO, TOPO_T, ESP_I, nivel='terreo')
parede_simples('Estábulo · parede norte', 'corpo', 5.8, 4.0, EX - ESP / 2, 4.0, PISO, TOPO_T, ESP_I, nivel='terreo')

# Galeria do térreo: pilares de madeira que sustentam o tabuado do pavimento de cima
PIL = [(-6.0, -1.95), (-6.0, 0.0), (-6.0, 2.0), (-3.0, 2.0), (0.0, 2.0), (3.0, 2.0), (4.0, 2.0)]
bm = bmesh.new()
for x, y in PIL:
    bm_caixa(bm, x, y, PISO, 0.22, 0.22, PISO2 - 0.15 - PISO, 0)
    bm_caixa(bm, x, y, PISO, 0.34, 0.34, 0.12, 1)
malha('Galeria · pilares do térreo', 'corpo', bm, [M['madeira'], M['soco']])
for x, y in PIL:
    col_circ('terreo', 'pilar', x, y, 0.17)

# Escada de madeira para a galeria de cima (16 degraus), junto à parede do estábulo
ESC_X0, ESC_X1 = 4.10, 5.20
ESC_Y0, N_DEG = -3.76, 16
PASSO, ESPELHO = 0.26, (PISO2 - PISO) / 16
bm = bmesh.new()
for i in range(N_DEG):
    bm_caixa(bm, (ESC_X0 + ESC_X1) / 2, ESC_Y0 + PASSO * (i + 0.5), PISO + ESPELHO * (i + 1) - 0.05, ESC_X1 - ESC_X0 - 0.1, PASSO + 0.02, 0.05, 0)
ang = math.atan2(PISO2 - PISO, PASSO * N_DEG); comp = math.hypot(PISO2 - PISO, PASSO * N_DEG)
for x in (ESC_X0 + 0.04, ESC_X1 - 0.04):
    v = bm_caixa(bm, 0, 0, -0.14, 0.08, comp, 0.28, 1)
    bmesh.ops.rotate(bm, verts=v, cent=(0, 0, 0), matrix=Matrix.Rotation(ang, 3, 'X'))
    bmesh.ops.translate(bm, verts=v, vec=(x, ESC_Y0 + PASSO * N_DEG / 2, PISO + (PISO2 - PISO) / 2))
for x in (ESC_X0 + 0.04, ESC_X1 - 0.04):     # corrimão
    v = bm_caixa(bm, 0, 0, 0.92, 0.06, comp, 0.06, 1)
    bmesh.ops.rotate(bm, verts=v, cent=(0, 0, 0), matrix=Matrix.Rotation(ang, 3, 'X'))
    bmesh.ops.translate(bm, verts=v, vec=(x, ESC_Y0 + PASSO * N_DEG / 2, PISO + (PISO2 - PISO) / 2))
    for k in (0.1, 0.5, 0.9):
        bm_caixa(bm, x, ESC_Y0 + PASSO * N_DEG * k, PISO + (PISO2 - PISO) * k, 0.05, 0.05, 0.95, 1)
escada = malha('Escada de madeira', 'corpo', bm, [M['tabua'], M['tabua_esc']])
ESC_Y1 = ESC_Y0 + PASSO * N_DEG
col_caixa('terreo', 'escada', ESC_X0, ESC_Y0 + 0.3, ESC_X1, ESC_Y1)
med['escada'] = {'x0': ESC_X0, 'x1': ESC_X1, 'y0': ESC_Y0, 'y1': round(ESC_Y1, 3), 'degraus': N_DEG,
                 'espelho': round(ESPELHO, 3), 'piso': PASSO}

# ================================================================ 2. PAVIMENTO SUPERIOR
# Tabuado da galeria e do patamar, guarda-corpo, pilares de cima, paredes e quartos.
bm = bmesh.new()
bm_caixa(bm, (X_W + 5.8) / 2, (2.0 + Y_N) / 2 - 0.06, PISO2 - 0.15, 5.8 - X_W, Y_N - 2.0 + 0.24, 0.15, 0)   # galeria norte
bm_caixa(bm, (X_W - 6.0) / 2, (-1.95 + 2.0) / 2, PISO2 - 0.15, abs(X_W + 6.0) + 0.24, 3.95, 0.15, 0)       # galeria oeste
bm_caixa(bm, (ESC_X0 + 5.6) / 2, (ESC_Y1 + 2.0) / 2, PISO2 - 0.15, 5.6 - ESC_X0, 2.0 - ESC_Y1, 0.15, 0)    # patamar
for y in (2.0, Y_N - 0.1):
    bm_caixa(bm, (X_W + 5.8) / 2, y, PISO2 - 0.33, 5.8 - X_W, 0.18, 0.18, 1)                       # vigas
bm_caixa(bm, -6.0, 0.0, PISO2 - 0.33, 0.18, 3.95, 0.18, 1)
bm_caixa(bm, ESC_X0, (ESC_Y1 + 2.0) / 2, PISO2 - 0.33, 0.18, 2.0 - ESC_Y1, 0.18, 1)
malha('Galeria · tabuado e vigas', 'pavimento_superior', bm, [M['tabua'], M['tabua_esc']])
bm = bmesh.new()
pilares_cima = [(-6.0, -1.95), (-6.0, 0.0), (-6.0, 2.0), (-3.0, 2.0), (0.0, 2.0), (3.0, 2.0), (ESC_X0, 2.0), (ESC_X0, ESC_Y1)]
for x, y in pilares_cima:
    bm_caixa(bm, x, y, PISO2, 0.2, 0.2, TOPO_S - PISO2, 0)
bm_caixa(bm, ESC_X0, ESC_Y1, PISO, 0.2, 0.2, PISO2 - 0.15 - PISO, 0)   # esteio do patamar (térreo)
def guarda(bm, x0, y0, x1, y1):
    L = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / L, (y1 - y0) / L
    sx, sy = (L, 0.07) if abs(ux) > 0.5 else (0.07, L)
    for z in (PISO2 + 0.12, PISO2 + 0.95):
        bm_caixa(bm, (x0 + x1) / 2, (y0 + y1) / 2, z, sx, sy, 0.07, 1)
    n = max(1, int(L / 0.32))
    for k in range(1, n):
        bm_caixa(bm, x0 + ux * L * k / n, y0 + uy * L * k / n, PISO2 + 0.19, 0.04, 0.04, 0.76, 1)
guarda(bm, -6.0, 2.0, ESC_X0, 2.0)
guarda(bm, -6.0, -1.95, -6.0, 2.0)
guarda(bm, X_W, -1.95, -6.0, -1.95)
guarda(bm, ESC_X0, ESC_Y1, ESC_X0, 2.0)
guarda(bm, ESC_X1, ESC_Y1, 5.6, ESC_Y1)
malha('Galeria · pilares e guarda-corpo de cima', 'pavimento_superior', bm, [M['madeira'], M['tabua_esc']])
# colisão do pavimento de cima: guarda-corpos e bordas do tabuado
for nome, a in (('guarda norte', (-6.0, 2.0, ESC_X0, 2.0)), ('guarda oeste', (-6.0, -1.95, -6.0, 2.0)),
                ('guarda sul da galeria oeste', (X_W, -1.95, -6.0, -1.95)), ('guarda do patamar', (ESC_X0, ESC_Y1, ESC_X0, 2.0)),
                ('guarda leste do patamar', (ESC_X1, ESC_Y1, 5.6, ESC_Y1))):
    registrar_parede('superior', nome, *a, 0.12)
col_caixa('superior', 'parede do estábulo (beiral)', 5.6, ESC_Y1, 5.9, 2.0)
col_circ('terreo', 'esteio do patamar', ESC_X0, ESC_Y1, 0.14)
for x, y in pilares_cima:
    col_circ('superior', 'pilar', x, y, 0.15)

# Paredes do pavimento superior (reboco liso, sem soco), com portas e janelas
portas_n2 = [(c - X_W - 0.6, c - X_W + 0.6, PISO2, PISO2 + 2.15) for c in (-6.475, -3.5, -0.5, 2.5, 4.9)]
parede_simples('Superior · parede norte do pátio', 'pavimento_superior', X_W, Y_N, 5.8, Y_N, TOPO_T, TOPO_S, ESP_I,
               portas_n2, faixa=False)
registrar_parede('superior', 'parede norte do pátio', X_W, Y_N, 5.8, Y_N, ESP_I, [(a, b) for a, b, _, _ in portas_n2])
vergas('Superior · vergas norte', 'pavimento_superior', X_W, Y_N, 5.8, Y_N, portas_n2, ESP_I)
portas_w2 = [(c + 1.95 - 0.6, c + 1.95 + 0.6, PISO2, PISO2 + 2.15) for c in (-0.45, 2.5)]
parede_simples('Superior · parede oeste do pátio', 'pavimento_superior', X_W, -1.95, X_W, Y_N, TOPO_T, TOPO_S, ESP_I,
               portas_w2, faixa=False)
registrar_parede('superior', 'parede oeste do pátio', X_W, -1.95, X_W, Y_N, ESP_I, [(a, b) for a, b, _, _ in portas_w2])
vergas('Superior · vergas oeste', 'pavimento_superior', X_W, -1.95, X_W, Y_N, portas_w2, ESP_I)
jan_n2 = [(x + EX + ESP / 2 - 0.3, x + EX + ESP / 2 + 0.3, PISO2 + 1.35, PISO2 + 1.9) for x in (-9.85, -6.5, -3.5, -0.5, 2.5, 4.9)]
parede_simples('Superior · parede externa norte', 'pavimento_superior', -EX - ESP / 2, EY, 5.8 + ESP_I / 2, EY, TOPO_T, TOPO_S, ESP, jan_n2, faixa=False)
jan_w2 = [(y + 2.1 - 0.3, y + 2.1 + 0.3, PISO2 + 1.35, PISO2 + 1.9) for y in (-0.5, 2.5, 5.85)]
parede_simples('Superior · parede externa oeste', 'pavimento_superior', -EX, -2.1, -EX, EY - ESP / 2, TOPO_T, TOPO_S, ESP, jan_w2, faixa=False)
parede_simples('Superior · empena sul da ala oeste', 'pavimento_superior', -EX - ESP / 2, -2.1, X_W, -2.1, TOPO_T, TOPO_S, ESP_I, faixa=False)
parede_simples('Superior · empena leste da ala norte', 'pavimento_superior', 5.8, Y_N, 5.8, EY + ESP / 2, TOPO_T, TOPO_S, ESP_I, faixa=False)
registrar_parede('superior', 'externa norte', -EX, EY, 5.8, EY, ESP)
registrar_parede('superior', 'externa oeste', -EX, -2.1, -EX, EY, ESP)
registrar_parede('superior', 'leste da ala norte', 5.8, Y_N, 5.8, EY, ESP_I)
for i, x in enumerate((-5.0, -2.0, 1.0, 4.0)):
    parede_simples('Superior · divisória norte %d' % (i + 1), 'pavimento_superior', x, Y_N, x, EY - ESP / 2, TOPO_T, TOPO_S, 0.15, faixa=False)
    registrar_parede('superior', 'divisória norte', x, Y_N, x, EY, 0.15)
parede_simples('Superior · divisória oeste', 'pavimento_superior', -EX + ESP / 2, 1.0, X_W, 1.0, TOPO_T, TOPO_S, 0.15, faixa=False)
registrar_parede('superior', 'divisória oeste', -EX, 1.0, X_W, 1.0, 0.15)
parede_simples('Superior · divisória do canto', 'pavimento_superior', -EX + ESP / 2, Y_N, X_W, Y_N, TOPO_T, TOPO_S, 0.15,
               [(1.2, 2.4, PISO2, PISO2 + 2.15)], faixa=False)
registrar_parede('superior', 'divisória do canto', -EX + ESP / 2, Y_N, X_W, Y_N, 0.15, [(1.2, 2.4)])
# tabuado dos quartos de cima (mesma cota da galeria)
bm = bmesh.new()
bm_caixa(bm, (-EX + 5.8) / 2, (Y_N + EY) / 2, TOPO_T, 5.8 + EX - ESP, EY - Y_N - ESP / 2 + 0.1, PISO2 - TOPO_T, 0)
bm_caixa(bm, (-EX + X_W) / 2, (-2.1 + Y_N) / 2, TOPO_T, abs(X_W + EX) - ESP / 2, Y_N + 2.1, PISO2 - TOPO_T, 0)
malha('Superior · tabuado dos quartos', 'pavimento_superior', bm, [M['tabua']])

# ================================================================ 3. COBERTURAS (peças da taverna)
telh, emp = TAV['Telhado — cobertura extraída da H01'], TAV['Empenas laterais']
r_telh = telh.matrix_world.to_3x3().normalized().to_4x4()
r_emp = emp.matrix_world.to_3x3().normalized().to_4x4()
def cobertura(nome, cx, cy, vao, comp, z, ao_longo_y=False, beiral=0.3, empenas=True):
    """Telhado de duas águas da taverna redimensionado: vão (entre paredes) e comprimento."""
    rz = math.pi / 2 if ao_longo_y else 0.0
    alt = 0.30 * (vao / 2 + beiral)
    t = copiar(telh, nome, 'cobertura', (cx, cy, z), rz, base=False)
    t.matrix_world = Matrix.Translation((cx, cy, z)) @ Matrix.Rotation(rz, 4, 'Z') @ r_telh @ \
        Matrix.Diagonal(((vao + 2 * beiral) / 6.6, (comp + 2 * beiral) / 8.6, alt / 1.0, 1))
    if empenas:
        e = copiar(emp, nome + ' · empenas', 'cobertura', (cx, cy, z), rz, base=False)
        e.matrix_world = Matrix.Translation((cx, cy, z)) @ Matrix.Rotation(rz, 4, 'Z') @ r_emp @ \
            Matrix.Diagonal((comp / 8.0, vao / 6.0, alt * 0.97, 1))
    return t
cobertura('Cobertura da ala norte', (-EX + 5.8) / 2 - 0.1, (2.0 + EY) / 2, EY - 2.0, 5.8 + EX + 0.2, TOPO_S)
cobertura('Cobertura da ala oeste', (-EX - 6.0) / 2, (-2.1 + 4.9) / 2, EX - 6.0, 4.9 + 2.1, TOPO_S, ao_longo_y=True)
cobertura('Cobertura do refeitório', (-EX - 5.0) / 2, (-EY - 2.1) / 2, EX - 5.0, EY - 2.1, TOPO_T, ao_longo_y=True)
cobertura('Cobertura da ala leste', (5.8 + EX) / 2, 0.0, EX - 5.8, 2 * EY, TOPO_T, ao_longo_y=True, beiral=0.15)
# Alpendre do portão: cobertura de uma água do kit sobre dois esteios
PX0, PX1, PY = PORTAO[0] - 0.3, PORTAO[1] + 0.3, -EY - 1.9
bm = bmesh.new()
for x in (PX0, PX1):
    bm_caixa(bm, x, PY, 0, 0.2, 0.2, 2.75, 0)
bm_caixa(bm, (PX0 + PX1) / 2, PY, 2.75, PX1 - PX0 + 0.3, 0.2, 0.18, 0)
malha('Alpendre · esteios e viga', 'corpo', bm, [M['madeira']])
for x in (PX0, PX1):
    col_circ('terreo', 'esteio do alpendre', x, PY, 0.14)
alp = copiar(F['telhado_meia'], 'Alpendre · telhado de uma água', 'cobertura', (0, 0, 0), math.pi, base=True,
             esc=((PX1 - PX0 + 0.6) / 2.45, 2.3 / 1.69, 0.6 / 0.83))
assentar(alp, (PX0 + PX1) / 2, PY + 1.0, 2.75)

# ================================================================ 4. EQUIPAMENTOS
# Forno de cúpula da padaria reaproveitado na cozinha (canto sudoeste)
for n in ('Forno · base de alvenaria', 'Forno · cúpula de barro', 'Forno · respiro', 'Forno · brasas'):
    src = PAD[n]
    o = copiar(src, 'Cozinha · ' + n.split(' · ')[1], 'equipamentos', (0, 0, 0), base=False)
    o.matrix_world = Matrix.Translation((-10.45, -6.45, 0)) @ Matrix.Rotation(math.pi, 4, 'Z') @ Matrix.Translation((-3.45, -2.55, 0)) @ src.matrix_world   # boca voltada para o norte
col_caixa('terreo', 'forno da cozinha', -10.45 - 1.03, -6.45 - 1.0, -10.45 + 1.03, -6.45 + 1.0)
# Poço do pátio (0 A.D., kit)
pc = copiar(F['poco'], 'Poço do pátio', 'equipamentos', (0, 0, 0), 0.0, esc=(0.33, 0.33, 0.33))
assentar(pc, 1.6, -2.3, PISO)
mn, mx = caixa_mundo(pc)
col_circ('terreo', 'poço', 1.6, -2.3, round(max(mx.x - mn.x, mx.y - mn.y) / 2 * 0.62, 3))
# Estábulo: três baias com cochos de pedra ao longo da parede leste e um bebedouro
bm = bmesh.new()
for y in (-1.35, 1.35):
    bm_caixa(bm, 10.0, y, PISO, 3.2, 0.1, 1.3, 0)                      # divisória de tábuas
    bm_caixa(bm, 8.45, y, PISO, 0.14, 0.14, 1.5, 0)
for y in (-3.85 + 0.05, 3.85 - 0.05):
    bm_caixa(bm, 10.0, y, PISO + 0.9, 3.2, 0.06, 0.1, 0)
malha('Estábulo · baias de madeira', 'equipamentos', bm, [M['tabua_esc']])
bm = bmesh.new()
for y in (-2.65, 0.0, 2.65):
    bm_caixa(bm, 11.2, y, PISO, 0.6, 1.8, 0.7, 0)
    bm_caixa(bm, 11.2, y, PISO + 0.62, 0.4, 1.6, 0.09, 1)
bm_caixa(bm, 6.6, -3.2, PISO, 1.2, 0.5, 0.55, 0)
bm_caixa(bm, 6.6, -3.2, PISO + 0.5, 1.0, 0.3, 0.06, 2)
malha('Estábulo · cochos e bebedouro de pedra', 'equipamentos', bm, [M['pedra'], M['feno'], M['agua']])
for y in (-1.35, 1.35):
    col_caixa('terreo', 'baia', 8.4, y - 0.08, EX - ESP / 2, y + 0.08)
for y in (-2.65, 0.0, 2.65):
    col_caixa('terreo', 'cocho', 10.9, y - 0.9, EX - ESP / 2, y + 0.9)
col_caixa('terreo', 'bebedouro', 6.0, -3.45, 7.2, -2.95)

# ================================================================ 5. MÓVEIS
def cama(bm, cx, cy, ao_longo_x):
    L, W = 1.95, 0.9
    sx, sy = (L, W) if ao_longo_x else (W, L)
    for dx in (-1, 1):
        for dy in (-1, 1):
            bm_caixa(bm, cx + dx * (sx / 2 - 0.06), cy + dy * (sy / 2 - 0.06), 0, 0.08, 0.08, 0.42, 0)
    bm_caixa(bm, cx, cy, 0.3, sx, sy, 0.08, 0)
    bm_caixa(bm, cx, cy, 0.38, sx - 0.08, sy - 0.08, 0.1, 1)
    if ao_longo_x:
        bm_caixa(bm, cx + 0.15, cy, 0.48, sx * 0.55, sy - 0.06, 0.035, 2)
    else:
        bm_caixa(bm, cx, cy + 0.15, 0.48, sx - 0.06, sy * 0.55, 0.035, 2)
def bau(bm, cx, cy, ao_longo_x):
    sx, sy = (0.8, 0.45) if ao_longo_x else (0.45, 0.8)
    bm_caixa(bm, cx, cy, 0, sx, sy, 0.42, 0)
    bm_caixa(bm, cx, cy, 0.42, sx + 0.04, sy + 0.04, 0.06, 1)

for nivel, z, grupo in (('terreo', PISO, 'moveis'), ('superior', PISO2, 'pavimento_superior')):
    bm = bmesh.new()
    quartos = []
    for i, x in enumerate((-3.5, -0.5, 2.5)):                       # quartos da ala norte (3 u)
        cama(bm, x - 0.4, EY - ESP / 2 - 0.5, True); bau(bm, x + 1.0, EY - ESP / 2 - 1.3, False)
        col_caixa(nivel, 'cama', x - 0.4 - 0.98, EY - ESP / 2 - 0.95, x - 0.4 + 0.98, EY - ESP / 2)
        col_caixa(nivel, 'baú', x + 0.77, EY - ESP / 2 - 1.7, x + 1.23, EY - ESP / 2 - 0.9)
        quartos.append(('quarto_norte_%d' % (i + 2), [x, 5.0]))
    cama(bm, -6.475, EY - ESP / 2 - 0.5, True)                       # quarto do estalajadeiro
    col_caixa(nivel, 'cama', -6.475 - 0.98, EY - ESP / 2 - 0.95, -6.475 + 0.98, EY - ESP / 2)
    quartos.append(('quarto_norte_1', [-6.475, 5.0]))
    for i, y in enumerate((-0.45, 2.5)):                             # quartos da ala oeste
        cama(bm, -EX + ESP / 2 + 0.5, y + 0.25, False); bau(bm, -EX + ESP / 2 + 1.35, y - 0.95, True)
        col_caixa(nivel, 'cama', -EX + ESP / 2, y + 0.25 - 0.98, -EX + ESP / 2 + 0.95, y + 0.25 + 0.98)
        col_caixa(nivel, 'baú', -EX + ESP / 2 + 0.93, y - 1.2, -EX + ESP / 2 + 1.77, y - 0.7)
        quartos.append(('quarto_oeste_%d' % (i + 1), [-9.6, y]))
    if nivel == 'superior':
        cama(bm, 4.9, EY - ESP / 2 - 1.0, False)                     # quarto pequeno do canto leste
        col_caixa(nivel, 'cama', 4.45, EY - ESP / 2 - 1.98, 5.35, EY - ESP / 2)
        cama(bm, -9.85, EY - ESP / 2 - 0.5, True)                    # quarto do canto oeste
        col_caixa(nivel, 'cama', -9.85 - 0.98, EY - ESP / 2 - 0.95, -9.85 + 0.98, EY - ESP / 2)
        quartos += [('quarto_canto_leste', [4.9, 4.9]), ('quarto_canto_oeste', [-9.85, 5.3])]
    o = malha('Quartos do %s · camas e baús' % ('térreo' if nivel == 'terreo' else 'pavimento superior'), grupo, bm,
              [M['tabua'], M['colchao'], M['manta']], (0, 0, z))
    o.location.z = z
    for n, p in quartos:
        med['pontos'][nivel][n] = p

# Refeitório: mesa de amassar da padaria como mesa comprida, bancos de tábua, prateleira
mesa = PAD['Mesa de amassar']
for i, (cx, cy) in enumerate(((-7.7, -6.0),)):
    m = copiar(mesa, 'Refeitório · mesa %d' % (i + 1), 'moveis', (0, 0, 0), base=False)
    m.matrix_world = Matrix.Translation((cx - 1.55, cy + 0.05, 0)) @ mesa.matrix_world
    col_caixa('terreo', 'mesa do refeitório', cx - 1.0, cy - 0.46, cx + 1.0, cy + 0.46)
bm = bmesh.new()
for cx, cy in ((-7.7, -6.0),):
    for dy in (-0.75, 0.75):
        bm_caixa(bm, cx, cy + dy, 0.38, 1.9, 0.3, 0.06, 0)
        for dx in (-0.8, 0.8):
            bm_caixa(bm, cx + dx, cy + dy, 0, 0.08, 0.22, 0.38, 1)
        col_caixa('terreo', 'banco', cx - 0.95, cy + dy - 0.15, cx + 0.95, cy + dy + 0.15)
malha('Refeitório · bancos de tábua', 'moveis', bm, [M['tabua'], M['tabua_esc']], (0, 0, PISO))
pr = PAD['Prateleira de tábuas']
p = copiar(pr, 'Refeitório · prateleira', 'moveis', (0, 0, 0), base=False)
p.matrix_world = Matrix.Translation((-10.0 - (-3.35), -2.1 - ESP_I / 2 - 0.22 - pr.matrix_world.translation.y, 0)) @ pr.matrix_world
col_caixa('terreo', 'prateleira', -11.05, -2.6, -8.95, -2.2)
# Pátio: mesa e dois bancos de pedra sob a galeria oeste; bancos junto à fachada
m = copiar(mesa, 'Pátio · mesa', 'moveis', (0, 0, 0), base=False)
m.matrix_world = Matrix.Translation((-1.5 - 1.55, -5.4 + 0.05, 0)) @ mesa.matrix_world
col_caixa('terreo', 'mesa do pátio', -2.5, -5.86, -0.5, -4.94)
for i, (x, y) in enumerate(((-1.5, -4.35), (-1.5, -6.45))):
    b = copiar(F['banco_pedra'], 'Pátio · banco %d' % (i + 1), 'moveis', (0, 0, 0), 0.0, esc=(0.9, 0.6, 0.7))
    assentar(b, x, y, PISO)
    col_caixa('terreo', 'banco do pátio', x - 0.9, y - 0.18, x + 0.9, y + 0.18)
b = copiar(F['banco_pedra'], 'Fachada · banco', 'moveis', (0, 0, 0), 0.0, esc=(0.9, 0.6, 0.7))
assentar(b, -2.5, -EY - ESP / 2 - 0.35, 0.0)
col_caixa('terreo', 'banco da fachada', -3.4, -EY - 0.57, -1.6, -EY - 0.2)

# ================================================================ 6. UTENSÍLIOS
def jarro(nome, x, y, z=PISO, k=0.5, nivel='terreo'):
    j = copiar(F['jarro'], nome, 'utensilios', (0, 0, 0), (x * 7 + y) % 6.28, esc=(k, k, k * 1.25))
    assentar(j, x, y, z)
    col_circ(nivel, 'jarro', x, y, round(0.7 * k, 3))
for i, (x, y) in enumerate(((-5.6, -7.0), (-6.4, -7.1), (-11.0, -3.0), (-11.0, -3.8))):
    jarro('Refeitório · jarro %d' % (i + 1), x, y, k=0.45)
for i, (x, y) in enumerate(((-5.4, 3.4), (-4.6, 3.45), (-4.5, -7.05))):
    jarro('Pátio · jarro %d' % (i + 1), x, y, k=0.45)
for i, x in enumerate((-0.8, -0.1)):
    jarro('Fachada · jarro %d' % (i + 1), x, -EY - ESP / 2 - 0.45, 0.0, k=0.48)
# Armazém (nordeste): jarros de armazenagem, sacos e cestos
for i, (x, y) in enumerate(((7.0, 7.0), (7.9, 7.05), (8.8, 7.0), (10.6, 7.0), (11.0, 6.1), (11.0, 5.2))):
    jarro('Armazém · jarro %d' % (i + 1), x, y, k=0.5)
for i, (x, y, dz, r) in enumerate(((9.7, 4.8, 0, 0.3), (10.6, 4.75, 0, 1.6), (10.15, 4.8, 0.19, 0.9))):
    s = copiar(F['saco'], 'Armazém · saco %d' % (i + 1), 'utensilios', (0, 0, 0), r, esc=(0.42, 0.40, 0.62))
    assentar(s, x, y, PISO + dz)
col_caixa('terreo', 'sacos', 9.2, 4.3, 11.1, 5.25)
# Depósito de bagagens (sudeste): baús, cestos, sacos
bm = bmesh.new()
for x, y in ((7.0, -7.0), (7.9, -7.05), (10.9, -6.6), (10.9, -5.6)):
    bau(bm, x, y, abs(x - 7.4) < 1)
    col_caixa('terreo', 'baú', x - 0.45, y - 0.45, x + 0.45, y + 0.45)
malha('Depósito · baús de viajantes', 'utensilios', bm, [M['tabua'], M['tabua_esc']], (0, 0, PISO))
for i, (x, y) in enumerate(((9.4, -7.05), (10.1, -7.0))):
    c = copiar(F['cesto'], 'Depósito · cesto %d' % (i + 1), 'utensilios', (0, 0, 0), 0.0, esc=(0.45, 0.45, 0.4))
    assentar(c, x, y, PISO)
    col_circ('terreo', 'cesto', x, y, 0.3)
# Feno no estábulo
bm = bmesh.new()
for x, y, sx in ((10.0, -2.65, 0.9), (10.1, 2.65, 0.8), (7.0, 3.1, 1.0)):
    bm_esfera(bm, x, y, 0, sx * 0.6, 0.55, 0.35, seg=9, aneis=4)
malha('Estábulo · montes de feno', 'utensilios', bm, [M['feno']], (0, 0, PISO))
col_circ('terreo', 'feno', 7.0, 3.1, 0.6)

# ================================================================ 7. OLIVEIRA DO PÁTIO
ol = copiar(F['oliveira'], 'Oliveira do pátio', 'vegetacao', (0, 0, 0), 0.4, esc=(0.33, 0.33, 0.33))
assentar(ol, -2.6, -1.2, PISO)
col_circ('terreo', 'tronco da oliveira', -2.6, -1.2, 0.35)

# ================================================================ pontos de uso (térreo)
T = med['pontos']['terreo']
T.update({'rua': [1.9, -EY - 3.4], 'patio_centro': [-0.6, -3.0], 'refeitorio': [-6.2, -4.3],
          'cozinha_forno': [-10.45, -4.85], 'estabulo': [7.4, 0.0], 'baia_sul': [9.4, -2.65], 'baia_norte': [9.4, 2.65],
          'deposito_bagagens': [8.5, -5.9], 'vestibulo_do_armazem': [4.9, 5.4], 'armazem': [8.0, 5.8],
          'deposito_noroeste': [-9.85, 5.6], 'pe_da_escada': [round((ESC_X0 + ESC_X1) / 2, 3), ESC_Y0 - 0.65],
          'poco': [1.6, -3.8], 'galeria_oeste': [-7.0, 0.5]})
med['pontos']['superior']['topo_da_escada'] = [round((ESC_X0 + 5.6) / 2 + 0.05, 3), round((ESC_Y1 + 2.0) / 2, 3)]
med['pontos']['superior']['galeria_norte'] = [-1.5, 3.0]
med['pontos']['superior']['galeria_oeste'] = [-7.0, -0.8]
# Portas internas que ligam cômodos sem pátio (vão do depósito NW e do armazém)
med['casca'] = {'externa': [2 * EX + ESP, 2 * EY + ESP], 'parede': ESP, 'divisoria': ESP_I, 'piso': PISO,
                'piso_superior': PISO2, 'topo_terreo': TOPO_T, 'topo_superior': TOPO_S,
                'portao': {'x0': PORTAO[0], 'x1': PORTAO[1], 'altura_livre': PORTAO[2]}, 'patio_e_galerias': 'ver planta'}
med['eixos'] = 'Blender: X leste, Y norte, Z alto. No three.js: x = X, z = -Y.'

# ---------------------------------------------------------------- limpeza, contagem, saída
for o in list(C_FONTE.all_objects):
    bpy.data.objects.remove(o, do_unlink=True)
bpy.data.collections.remove(C_FONTE)
for blk in (bpy.data.meshes, bpy.data.materials, bpy.data.images):
    for d in list(blk):
        if d.users == 0:
            blk.remove(d)
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
tri = {}
for g, c in GRUPOS.items():
    n = 0
    for o in c.all_objects:
        if o.type == 'MESH':
            me = o.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); n += len(me.loop_triangles); o.evaluated_get(dg).to_mesh_clear()
    tri[g] = n
med['triangulos'] = tri; med['triangulos_total'] = sum(tri.values())
pts = [o.matrix_world @ Vector(cn) for o in bpy.data.objects if o.type == 'MESH' for cn in o.bound_box]
med['extensao'] = [round(max(p[i] for p in pts) - min(p[i] for p in pts), 3) for i in range(3)]
os.makedirs(FONTE, exist_ok=True)
json.dump(med, open(os.path.join(FONTE, 'medidas.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(FONTE, 'Hospedaria.blend'), compress=True)
bpy.ops.export_scene.gltf(filepath=os.path.join(SAIDA, 'hospedaria.glb'), export_format='GLB', export_extras=True,
                          export_apply=True, export_yup=True)
print('HOSPEDARIA_OK', json.dumps({'triangulos': tri, 'total': med['triangulos_total'], 'extensao': med['extensao']}))
