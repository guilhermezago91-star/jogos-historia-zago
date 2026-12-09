# Banhos públicos (balaneion) do Nikos 2.0 - Atenas, c. 415 a.C.
# Segue a prancha "Balaneia: banhos públicos de Atenas" (reconstrução plausível a partir dos
# banhos do Dípilo): sala circular de 8 u com 10 banheiras de assento, anexo de serviço com
# fornalha e caldeirão, reservatório e cisterna, drenagem por canal com grade. Sem hipocausto
# romano e sem piscina. Reaproveita paredes, piso e telhado da taverna, brasas e lenha da
# padaria, porta e poço do kit e o jarro (pithos) já usado no Nikos 2.0; fabrica só o que falta
# (parede curva, cobertura cônica, banheiras, fornalha, caldeirão, reservatório e canal).
#
#   blender -b --python montar_banhos.py -- <raiz do repositorio> <raiz do kit>
# Saídas: modelos/banhos/banhos.glb, fonte/Banhos.blend, fonte/medidas.json
#
# Eixos do Blender: X leste, Y norte, Z alto. Porta principal para -Y (fachada sul).
# Chão externo em Z 0; piso interno em Z 0,20; topo das paredes em 3,0 (pé-direito 2,8).
import bpy, bmesh, json, math, os, sys
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
REPO = argv[0] if argv else 'C:/Users/guilh/Documents/GitHub/wt-nikos-padaria'
KIT = argv[1] if len(argv) > 1 else 'C:/Users/guilh/Documents/GitHub/GREEK-ARCHITECTURE-MODULAR-KIT'
N2 = os.path.join(REPO, 'jogos', 'nikos-2')
N1 = os.path.join(REPO, 'jogos', 'nikos')
SAIDA = os.path.join(N2, 'modelos', 'banhos')
FONTE = os.path.join(SAIDA, 'fonte')

PISO = 0.20
TOPO = 3.00

bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene
cena.name = 'Banhos públicos (balaneion) · montagem'

def colecao(nome):
    c = bpy.data.collections.new(nome); cena.collection.children.link(c); return c


C_FONTE = colecao('0. Fontes reaproveitadas (ocultas)')
GRUPOS = {
    'corpo': colecao('1. Corpo · paredes, pisos, portal, portas e drenagem'),
    'cobertura': colecao('2. Coberturas · removíveis'),
    'equipamentos': colecao('3. Equipamentos · banheiras, fornalha, caldeirão, reservatório, cisterna'),
    'utensilios': colecao('4. Utensílios · jarros, lenha e brasas'),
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
    'porta': fonte_unica(os.path.join(KIT, 'doors', 'porta_simples.glb')),
    'poco': fonte_unica(os.path.join(KIT, 'hydraulic-structures', 'poco.glb')),
    'jarro': fonte_unica(os.path.join(N1, 'modelos', 'lowpoly', 'pithos_jar.glb')),   # pithos já usado no 2.0 (casas D-074/D-075)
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
    'tabua': material('Banhos · forro de tábuas', '#9A6E45', 0.8),
    'calc_claro': material('Banhos · calcário claro', '#D8CCB4', 0.9),
    'calc_escuro': material('Banhos · calcário do canal', '#8D8472', 0.95),
    'grade': material('Banhos · grade de bronze escurecido', '#4A4036', 0.6),
    'fuligem': material('Banhos · fuligem', '#2F2A26', 1.0),
    'bronze': material('Banhos · bronze do caldeirão', '#6E5A44', 0.55),
    'agua': material('Banhos · água', '#5F8790', 0.2),
}
next(n for n in M['bronze'].node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Metallic'].default_value = 0.3
M['bronze'].use_backface_culling = False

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
med = {'colisores': {'terreo': []}, 'pontos': {'terreo': {}}}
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
# telhado de duas águas da taverna (mesmo ajuste da estalagem)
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

def mat_glob(prefixo):
    return next(m for m in bpy.data.materials if m.name.startswith(prefixo))

def ajustar(o, sx=None, sy=None, sz=None):
    """Escala a peça (eixos do mundo) até as medidas pedidas."""
    mn, mx = caixa_mundo(o); d = mx - mn
    k = [(s / d[i] if s else 1.0) for i, s in enumerate((sx, sy, sz))]
    o.matrix_world = Matrix.Diagonal((*k, 1)) @ o.matrix_world
    return o

def bm_caixa_mat(bm, sx, sy, sz, mtx, mat=0):
    """Caixa de medidas sx, sy, sz centrada na origem e levada pela matriz mtx."""
    r = bmesh.ops.create_cube(bm, size=1.0); vs = r['verts']
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=vs)
    bmesh.ops.transform(bm, matrix=mtx, verts=vs)
    for f in {f for v in vs for f in v.link_faces}:
        f.material_index = mat

def no_vao(m, c, da):
    return abs((m - c + math.pi) % (2 * math.pi) - math.pi) < da - 1e-9

# ================================================================ 1. SALA CIRCULAR
CX, CY, R_EXT, ESP_C = -2.0, 0.6, 4.0, 0.30
R_INT = R_EXT - ESP_C
R_MED = R_EXT - ESP_C / 2
PORTA_H = PISO + 2.1
TH_DREN = math.radians(197.9)                      # direção do canal de drenagem (entre duas banheiras)
# aberturas: (centro em graus, meia largura em u, z de baixo, z de cima)
ABERTURAS = [(-90, 0.62, 0.0, PORTA_H),             # porta principal 1,2 x 2,1 (prancha)
             (0, 0.66, 0.0, PORTA_H),               # passagem para o anexo de serviço (1,3 u, como as portas do jogo)
             (197.9, 0.17, 0.06, 0.21)] + \
            [(g, 0.22, 2.15, 2.65) for g in (40, 105, 150, 250)]   # janelinhas altas

def parede_curva(nome, grupo, cx, cy, r_ext, esp, z0, z1, aberturas, seg=72):
    r_in = r_ext - esp
    vaos = [(math.radians(g) % (2 * math.pi), meia / (r_ext - esp / 2), zb, zt) for g, meia, zb, zt in aberturas]
    cortes = {2 * math.pi * k / seg for k in range(seg)}
    for c, da, _, _ in vaos:
        cortes |= {(c - da) % (2 * math.pi), (c + da) % (2 * math.pi)}
    cortes = sorted(cortes)
    segs = [(cortes[i], cortes[i + 1] if i + 1 < len(cortes) else cortes[0] + 2 * math.pi) for i in range(len(cortes))]
    vazios = []
    for a, b in segs:
        m = (a + b) / 2
        vazios.append(tuple(sorted((zb, zt) for c, da, zb, zt in vaos if no_vao(m, c, da))))
    camadas = [(z0, z0 + 0.38, 2), (z0 + 0.38, z0 + 0.62, 1), (z0 + 0.62, z1, 0)]
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap')
    def p(r, a, z):
        return bm.verts.new((cx + r * math.cos(a), cy + r * math.sin(a), z))
    def face(vs, mat, uvs):
        f = bm.faces.new(vs); f.material_index = mat
        for l, c in zip(f.loops, uvs):
            l[uv].uv = c
    n = len(segs)
    for i, (a, b) in enumerate(segs):
        vz = vazios[i]
        for c0, c1, mat in camadas:
            pecas = [(c0, c1)]
            for zb, zt in vz:
                novo = []
                for q0, q1 in pecas:
                    if zt <= q0 or zb >= q1:
                        novo.append((q0, q1)); continue
                    if zb > q0: novo.append((q0, zb))
                    if zt < q1: novo.append((zt, q1))
                pecas = novo
            for q0, q1 in pecas:
                if q1 - q0 < 1e-4:
                    continue
                ua, ub = a * r_ext / 2, b * r_ext / 2
                oa0, ob0, ob1, oa1 = p(r_ext, a, q0), p(r_ext, b, q0), p(r_ext, b, q1), p(r_ext, a, q1)
                ia0, ib0, ib1, ia1 = p(r_in, a, q0), p(r_in, b, q0), p(r_in, b, q1), p(r_in, a, q1)
                face([oa0, ob0, ob1, oa1], mat, [(ua, q0 / 2), (ub, q0 / 2), (ub, q1 / 2), (ua, q1 / 2)])
                face([ib0, ia0, ia1, ib1], mat, [(ub, q0 / 2), (ua, q0 / 2), (ua, q1 / 2), (ub, q1 / 2)])
                topo = abs(q1 - z1) < 1e-4 or any(abs(q1 - zb) < 1e-4 for zb, _ in vz)
                base = abs(q0 - z0) < 1e-4 or any(abs(q0 - zt) < 1e-4 for _, zt in vz)
                if topo:
                    face([oa1, ob1, ib1, ia1], mat, [(ua, 0), (ub, 0), (ub, esp), (ua, esp)])
                if base:
                    face([ia0, ib0, ob0, oa0], mat, [(ua, esp), (ub, esp), (ub, 0), (ua, 0)])
                if vazios[i - 1] != vz:
                    face([ia0, oa0, oa1, ia1], mat, [(0, q0 / 2), (esp, q0 / 2), (esp, q1 / 2), (0, q1 / 2)])
                if vazios[(i + 1) % n] != vz:
                    face([ob0, ib0, ib1, ob1], mat, [(0, q0 / 2), (esp, q0 / 2), (esp, q1 / 2), (0, q1 / 2)])
    o = malha(nome, grupo, bm, [M['reboco'], M['ocre'], M['soco']])
    # colisão: círculos ao longo da linha média, fora das portas
    passo = 0.25 / R_MED
    k = 0
    while k * passo < 2 * math.pi:
        a = k * passo; k += 1
        if any(no_vao(a, c, da + 0.02) and zb <= z0 + 1e-3 for c, da, zb, zt in vaos):
            continue
        col_circ('terreo', 'parede circular', cx + R_MED * math.cos(a), cy + R_MED * math.sin(a), round(esp / 2 + 0.03, 3))
    return o

parede_curva('Sala de banhos · parede circular', 'corpo', CX, CY, R_EXT, ESP_C, 0.0, TOPO, ABERTURAS)

# Piso de lajes da sala circular: duas cópias do piso da taverna recortadas em meio disco
piso_tav = TAV['Piso de pedra']
for nome, lado in (('sul', -1), ('norte', 1)):
    o = copiar(piso_tav, 'Sala de banhos · piso de lajes (%s)' % nome, 'corpo', (CX, CY + lado * 2.0, 0), 0.0, malha_propria=True)
    aplicar_transformacao(o)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=72, radius1=R_INT + 0.08, radius2=R_INT + 0.08, depth=2.0)
    bmesh.ops.translate(bm, vec=(CX, CY, 0), verts=bm.verts)
    me = bpy.data.meshes.new('cilindro'); bm.to_mesh(me); bm.free()
    cil = bpy.data.objects.new('cilindro', me); cena.collection.objects.link(cil)
    mod = o.modifiers.new('disco', 'BOOLEAN'); mod.operation = 'INTERSECT'; mod.solver = 'EXACT'; mod.object = cil
    pegar(o); bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cil, do_unlink=True)
    cortar(o, [(CX, CY - lado * 2.5, -1.0, 9.0, 5.0, 3.0)])

# Portal de pedra da entrada (fachada sul), soleira e folha de porta do kit
PY0, PY1 = CY - R_EXT - 1.0, CY - R_EXT + 0.35
bm = bmesh.new()
for sx in (-1, 1):
    bm_caixa(bm, CX + sx * 0.85, (PY0 + PY1) / 2, 0.0, 0.5, PY1 - PY0, 0.55, 1)
    bm_caixa(bm, CX + sx * 0.85, (PY0 + PY1) / 2, 0.55, 0.5, PY1 - PY0, PORTA_H + 0.5 - 0.55, 0)
bm_caixa(bm, CX, (PY0 + PY1) / 2, PORTA_H, 1.2, PY1 - PY0, 0.5, 0)
bm_caixa(bm, CX, (PY0 + PY1) / 2 - 0.03, PORTA_H + 0.5, 2.4, PY1 - PY0 + 0.1, 0.12, 1)
bm_caixa(bm, CX, (PY0 + PY1) / 2, 0.0, 1.2, PY1 - PY0, PISO, 1)
malha('Entrada · portal de pedra e soleira', 'corpo', bm, [M['calc_claro'], M['soco']])
for sx in (-1, 1):
    col_caixa('terreo', 'portal', CX + sx * 0.85 - 0.25, PY0, CX + sx * 0.85 + 0.25, PY1)
folha = copiar(F['porta'], 'Entrada · folha de porta (kit)', 'corpo', (0, 0, 0), math.pi / 2)
ajustar(folha, 0.07, PY1 - PY0 - 0.1, 2.08)
assentar(folha, CX - 0.6 + 0.05, (PY0 + PY1) / 2, PISO)

# ================================================================ 2. ANEXO DE SERVIÇO
AX0, AX1, AY0, AY1 = 2.15, 5.85, CY - R_EXT, CY + R_EXT       # linhas de centro das paredes
EA = 0.30
parede_simples('Anexo · parede leste', 'corpo', AX1, AY0 - EA / 2, AX1, AY1 + EA / 2, 0.0, TOPO, EA,
               vaos=[(1.15, 1.75, 2.15, 2.65), (3.95, 4.45, 2.35, 2.8), (6.65, 7.25, 2.15, 2.65)], nivel='terreo')
parede_simples('Anexo · parede sul', 'corpo', AX0 - EA / 2, AY0, AX1 + EA / 2, AY0, 0.0, TOPO, EA,
               vaos=[(1.7, 2.3, 2.15, 2.65)], nivel='terreo')
SERV = (3.30, 4.60)
parede_simples('Anexo · parede norte', 'corpo', AX0 - EA / 2, AY1, AX1 + EA / 2, AY1, 0.0, TOPO, EA,
               vaos=[(SERV[0] - AX0 + EA / 2, SERV[1] - AX0 + EA / 2, 0.0, PORTA_H)], nivel='terreo')
t_pass = CY - (AY0 - EA / 2)
parede_simples('Anexo · parede oeste', 'corpo', AX0, AY0 - EA / 2, AX0, AY1 + EA / 2, 0.0, TOPO, EA,
               vaos=[(t_pass - 0.66, t_pass + 0.66, 0.0, PORTA_H)], nivel='terreo')
DIV_S, DIV_N, ESP_D = -0.90, 2.00, 0.20
VAO_D = (0.15, 1.45)                    # vão das divisórias, a partir da parede oeste
for nome, y in (('sul', DIV_S), ('norte', DIV_N)):
    parede_simples('Anexo · divisória %s' % nome, 'corpo', AX0 + EA / 2, y, AX1 - EA / 2, y, 0.0, TOPO, ESP_D,
                   vaos=[(VAO_D[0], VAO_D[1], 0.0, PORTA_H)], nivel='terreo')
    vergas('Anexo · verga da divisória %s' % nome, 'corpo', AX0 + EA / 2, y, AX1 - EA / 2, y, [(VAO_D[0], VAO_D[1], 0, PORTA_H)], ESP_D)
vergas('Anexo · verga da porta de serviço', 'corpo', AX0 - EA / 2, AY1, AX1 + EA / 2, AY1,
       [(SERV[0] - AX0 + EA / 2, SERV[1] - AX0 + EA / 2, 0, PORTA_H)], EA)
vergas('Passagem · verga', 'corpo', AX0 - 0.25, AY0 - EA / 2, AX0 - 0.25, AY1 + EA / 2, [(t_pass - 0.66, t_pass + 0.66, 0, PORTA_H)], 0.85)
# ombreiras que fecham a fresta entre a parede curva e a parede reta do anexo
bm = bmesh.new()
for y in (CY - 0.66 - 0.08, CY + 0.66 + 0.08):
    bm_caixa(bm, 1.92, y, 0.0, 0.22, 0.16, TOPO, 0)
bm_caixa(bm, 2.15, CY, 0.0, 1.0, 1.32, PISO, 1)
malha('Passagem · ombreiras e soleira', 'corpo', bm, [M['reboco'], M['calc_claro']])
# pisos do anexo (piso de lajes da taverna) e soleira da porta de serviço
copiar(piso_tav, 'Anexo · piso de lajes', 'corpo', ((AX0 + AX1) / 2, CY, 0), 0.0, esc=((AX1 - AX0) / 8.6, (AY1 - AY0) / 6.6, 1))
bm = bmesh.new(); bm_caixa(bm, sum(SERV) / 2, AY1, 0.0, SERV[1] - SERV[0], EA + 0.1, PISO, 0)
malha('Anexo · soleira de serviço', 'corpo', bm, [M['calc_claro']])
fs = copiar(F['porta'], 'Anexo · folha da porta de serviço (kit)', 'corpo', (0, 0, 0), math.pi / 2)
ajustar(fs, 0.07, 1.25, 2.08)
assentar(fs, SERV[0] - 0.04, AY1 - EA / 2 - 0.63, PISO)

# ================================================================ 3. DRENAGEM
ux, uy = math.cos(TH_DREN), math.sin(TH_DREN)
rz_d = TH_DREN
bm = bmesh.new()
comp_int = R_EXT - 0.25
mid = 0.25 + comp_int / 2
T = Matrix.Translation((CX + ux * mid, CY + uy * mid, PISO + 0.006)) @ Matrix.Rotation(rz_d, 4, 'Z')
bm_caixa_mat(bm, comp_int, 0.30, 0.012, T, 0)                       # leito do canal sob a grade
n_barras = int(comp_int / 0.16)
for k in range(n_barras):
    r = 0.33 + k * 0.16
    bm_caixa_mat(bm, 0.04, 0.30, 0.02, Matrix.Translation((CX + ux * r, CY + uy * r, PISO + 0.016)) @ Matrix.Rotation(rz_d, 4, 'Z'), 1)
bm_esfera(bm, CX, CY, PISO, 0.26, 0.26, 0.012, seg=16, aneis=2, mat=0)   # boca do ralo central
for k in range(4):
    a = k * math.pi / 4
    bm_caixa_mat(bm, 0.46, 0.035, 0.02, Matrix.Translation((CX, CY, PISO + 0.016)) @ Matrix.Rotation(a, 4, 'Z'), 1)
# trecho externo: canaleta aberta até fora da parede
comp_ext, r0 = 1.3, R_EXT - 0.1
T = Matrix.Translation((CX + ux * (r0 + comp_ext / 2), CY + uy * (r0 + comp_ext / 2), 0.0)) @ Matrix.Rotation(rz_d, 4, 'Z')
bm_caixa_mat(bm, comp_ext, 0.46, 0.04, T @ Matrix.Translation((0, 0, 0.02)), 2)
for s in (-1, 1):
    bm_caixa_mat(bm, comp_ext, 0.08, 0.16, T @ Matrix.Translation((0, s * 0.19, 0.08)), 2)
malha('Drenagem · ralo, canal com grade e canaleta externa', 'corpo', bm, [M['calc_escuro'], M['grade'], M['soco']])

# ================================================================ 4. EQUIPAMENTOS
# Banheiras de assento (0,65 x 0,85 u, prancha): base, laterais, encosto alto, assento e bacia dos pés
bm = bmesh.new()
bm_caixa(bm, 0, 0, 0, 0.65, 0.85, 0.16, 0)
for sx in (-1, 1):
    bm_caixa(bm, sx * 0.27, 0.02, 0.16, 0.11, 0.81, 0.40, 0)
bm_caixa(bm, 0, 0.36, 0.16, 0.43, 0.13, 0.46, 0)                  # encosto (lado da parede)
bm_caixa(bm, 0, -0.385, 0.16, 0.65, 0.08, 0.26, 0)                # borda baixa da frente
bm_caixa(bm, 0, 0.20, 0.16, 0.43, 0.20, 0.17, 0)                  # assento
bm_caixa(bm, 0, -0.10, 0.16, 0.43, 0.49, 0.12, 1)                 # água na bacia dos pés
me_banheira = bpy.data.meshes.new('banheira de assento')
bm.to_mesh(me_banheira); bm.free()
me_banheira.materials.append(M['calc_claro']); me_banheira.materials.append(M['agua'])
R_BAN = R_INT - 0.425 - 0.03
ANG_BAN = [25 + k * 220 / 7 for k in range(8)] + [-60, -30]
pontos = {}
for k, g in enumerate(ANG_BAN):
    a = math.radians(g)
    o = bpy.data.objects.new('Banheira de assento %d' % (k + 1), me_banheira)
    o.location = (CX + R_BAN * math.cos(a), CY + R_BAN * math.sin(a), PISO)
    o.rotation_euler = (0, 0, a - math.pi / 2)
    cena.collection.objects.link(o); mover(o, 'equipamentos')
    col_circ('terreo', 'banheira', o.location.x, o.location.y, 0.42)
    rp = R_BAN - 1.05
    pontos['banheira_%d' % (k + 1)] = [round(CX + rp * math.cos(a), 3), round(CY + rp * math.sin(a), 3)]

# Fornalha de alvenaria com caldeirão (sala do meio do anexo); boca voltada para oeste
FX0, FX1, FY0, FY1 = 4.55, AX1 - EA / 2, CY - 0.6, CY + 0.6
zf = PISO + 0.80
bm = bmesh.new()
bm_caixa(bm, FX1 - 0.13, CY, PISO, 0.26, FY1 - FY0, 0.8, 0)                       # fundo
for y0 in (FY0, FY1 - 0.35):
    bm_caixa(bm, (FX0 + FX1 - 0.26) / 2, y0 + 0.175, PISO, FX1 - 0.26 - FX0, 0.35, 0.8, 0)   # laterais
bm_caixa(bm, (FX0 + FX1 - 0.26) / 2, CY, PISO + 0.48, FX1 - 0.26 - FX0, 0.5, 0.32, 0)   # arco/tampo da boca
bm_caixa(bm, FX1 - 0.27, CY, PISO, 0.02, 0.48, 0.47, 1)                           # fuligem no fundo
bm_caixa(bm, (FX0 + FX1) / 2, CY, zf, FX1 - FX0 + 0.04, FY1 - FY0 + 0.04, 0.06, 0)   # chapa de pedra
malha('Fornalha · alvenaria', 'equipamentos', bm, [M['soco'], M['fuligem']])
col_caixa('terreo', 'fornalha', FX0, FY0, FX1, FY1)
br = copiar(PAD['Forno · brasas'], 'Fornalha · brasas (padaria)', 'utensilios', (0, 0, 0), 0.0)
ajustar(br, 0.40, 0.40, 0.10)
assentar(br, FX0 + 0.45, CY, PISO + 0.01)
# Caldeirão de bronze (lebes) torneado
perfil = [(0.0, 0.0), (0.16, 0.0), (0.30, 0.07), (0.37, 0.20), (0.37, 0.34), (0.32, 0.45), (0.30, 0.50), (0.35, 0.53), (0.33, 0.55)]
bm = bmesh.new()
vs = [bm.verts.new((r, 0, z)) for r, z in perfil]
es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=2 * math.pi, steps=20, use_merge=True)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
n0 = len(bm.faces)
for f in bm.faces:
    f.material_index = 0
bm_esfera(bm, 0, 0, 0.43, 0.30, 0.30, 0.005, seg=16, aneis=2, mat=1)
for s in (-1, 1):
    bm_caixa(bm, s * 0.38, 0, 0.42, 0.05, 0.16, 0.05, 0)
ca = malha('Fornalha · caldeirão de bronze', 'equipamentos', bm, [M['bronze'], M['agua']], ((FX0 + FX1) / 2 + 0.02, CY, zf + 0.06))
pegar(ca); bpy.ops.object.shade_smooth()

# Reservatório de pedra (sala sul do anexo)
RX0, RX1, RY0, RY1, RH = 3.0, AX1 - EA / 2 - 0.02, AY0 + EA / 2 + 0.02, AY0 + EA / 2 + 0.87, 0.85
bm = bmesh.new()
bm_caixa(bm, (RX0 + RX1) / 2, (RY0 + RY1) / 2, PISO, RX1 - RX0, RY1 - RY0, 0.12, 0)
for y in (RY0 + 0.06, RY1 - 0.06):
    bm_caixa(bm, (RX0 + RX1) / 2, y, PISO, RX1 - RX0, 0.12, RH, 0)
for x in (RX0 + 0.06, RX1 - 0.06):
    bm_caixa(bm, x, (RY0 + RY1) / 2, PISO, 0.12, RY1 - RY0, RH, 0)
bm_caixa(bm, (RX0 + RX1) / 2, (RY0 + RY1) / 2, PISO + RH - 0.16, RX1 - RX0 - 0.24, RY1 - RY0 - 0.24, 0.01, 1)
malha('Reservatório de pedra', 'equipamentos', bm, [M['calc_claro'], M['agua']])
col_caixa('terreo', 'reservatório', RX0, RY0, RX1, RY1)

# Cisterna/poço de abastecimento (kit, 0 A.D.) na sala norte do anexo
pc = copiar(F['poco'], 'Cisterna · boca de poço (kit)', 'equipamentos', (0, 0, 0), 0.0, esc=(0.30, 0.30, 0.30))
assentar(pc, 4.95, 3.35, PISO)
mn, mx = caixa_mundo(pc)
col_circ('terreo', 'cisterna', 4.95, 3.35, round(max(mx.x - mn.x, mx.y - mn.y) / 2 * 0.62, 3))

# ================================================================ 5. UTENSÍLIOS
def jarro(nome, x, y, z=PISO, k=0.5):
    j = copiar(F['jarro'], nome, 'utensilios', (0, 0, 0), (x * 7 + y) % 6.28, esc=(k, k, k * 1.25))
    assentar(j, x, y, z)
    col_circ('terreo', 'jarro', x, y, round(0.7 * k, 3))
for i, (dx, dy, k) in enumerate(((0.55, 0.55, 0.42), (-0.05, 0.85, 0.34))):
    jarro('Sala de banhos · jarro de água %d' % (i + 1), CX + dx, CY + dy, k=k)
for i, (x, y, k) in enumerate(((2.75, 4.05, 0.5), (2.75, 3.25, 0.45))):
    jarro('Depósito · jarro %d' % (i + 1), x, y, k=k)
jarro('Reservatório · jarro de transporte', 2.75, -2.9, k=0.36)
jarro('Fornalha · jarro de transporte', 5.4, CY + 0.95, k=0.34)
le = copiar(PAD['Lenha empilhada'], 'Fornalha · lenha (padaria)', 'utensilios', (0, 0, 0), math.pi / 2, base=False)
le.matrix_world = Matrix.Rotation(math.pi / 2, 4, 'Z') @ Matrix.Translation(-PAD['Lenha empilhada'].matrix_world.translation) @ PAD['Lenha empilhada'].matrix_world
assentar(le, 5.18, DIV_S + ESP_D / 2 + 0.42, PISO)
mn, mx = caixa_mundo(le)
col_caixa('terreo', 'lenha', mn.x, mn.y, mx.x, mx.y)

# ================================================================ 6. COBERTURAS
# Cone de telhas sobre a sala circular, com forro de tábuas e caibros radiais aparentes
R_BEI = R_EXT + 0.32
Z_BEI = TOPO - 0.10
Z_TOPO = TOPO + 0.38 * R_BEI                      # cumeeira ~4,45 u acima do piso (prancha: 4,5)
mat_telha = TAV['Telhado — cobertura extraída da H01'].data.materials[0]
SEGC = 48
def cone(bm, uv, r0, z0, r1, z1, mat, fora=True, esc_u=1.6, esc_v=1.6):
    ga = [2 * math.pi * k / SEGC for k in range(SEGC + 1)]
    sl = math.hypot(r0 - r1, z1 - z0)
    for k in range(SEGC):
        a, b = ga[k], ga[k + 1]
        v = [bm.verts.new((CX + r * math.cos(t), CY + r * math.sin(t), z)) for r, z, t in
             ((r0, z0, a), (r0, z0, b), (r1, z1, b), (r1, z1, a))]
        uvs = [(a * r0 / esc_u, 0), (b * r0 / esc_u, 0), (b * r0 / esc_u, sl / esc_v), (a * r0 / esc_u, sl / esc_v)]
        if not fora:
            v = [v[1], v[0], v[3], v[2]]; uvs = [uvs[1], uvs[0], uvs[3], uvs[2]]
        f = bm.faces.new(v); f.material_index = mat
        for l, c in zip(f.loops, uvs):
            l[uv].uv = c
bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap')
cone(bm, uv, R_BEI, Z_BEI, 0.12, Z_TOPO - 0.04, 0)
cone(bm, uv, R_BEI, Z_BEI - 0.10, 0.12, Z_TOPO - 0.14, 1, fora=False)
for k in range(SEGC):                                               # testeira do beiral
    a, b = 2 * math.pi * k / SEGC, 2 * math.pi * (k + 1) / SEGC
    v = [bm.verts.new((CX + R_BEI * math.cos(t), CY + R_BEI * math.sin(t), z)) for t, z in ((a, Z_BEI - 0.10), (b, Z_BEI - 0.10), (b, Z_BEI), (a, Z_BEI))]
    f = bm.faces.new(v); f.material_index = 0
bm_esfera(bm, CX, CY, Z_TOPO - 0.08, 0.16, 0.16, 0.22, seg=12, aneis=4, mat=0)   # remate de barro
malha('Sala de banhos · cobertura cônica de telhas', 'cobertura', bm, [mat_telha, M['tabua']])
inc = math.atan2(Z_TOPO - Z_BEI, R_BEI)
bm = bmesh.new()
for k in range(16):
    a = 2 * math.pi * k / 16
    r0, r1 = R_INT - 0.05, 0.25
    rm = (r0 + r1) / 2
    zm = Z_BEI - 0.10 - 0.09 + math.tan(inc) * (R_BEI - rm)
    mtx = Matrix.Translation((CX + rm * math.cos(a), CY + rm * math.sin(a), zm)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(inc, 4, 'Y')
    bm_caixa_mat(bm, (r0 - r1) / math.cos(inc), 0.10, 0.14, mtx, 0)
# frechal: anel de madeira no topo da parede
for k in range(24):
    a = 2 * math.pi * (k + 0.5) / 24
    bm_caixa_mat(bm, 2 * math.pi * R_MED / 24 + 0.03, 0.26, 0.14,
                 Matrix.Translation((CX + R_MED * math.cos(a), CY + R_MED * math.sin(a), TOPO + 0.07)) @ Matrix.Rotation(a + math.pi / 2, 4, 'Z'), 0)
malha('Sala de banhos · caibros e frechal', 'cobertura', bm, [M['madeira']])
# Anexo: telhado de duas águas da taverna (cumeeira norte-sul, empena para a fachada)
cobertura('Anexo · cobertura de duas águas', (AX0 + AX1) / 2, CY, AX1 - AX0, AY1 - AY0, TOPO, ao_longo_y=True, beiral=0.3)

# ================================================================ pontos de uso
pontos.update({'rua': [CX, round(PY0 - 1.8, 3)], 'fora_porta_servico': [sum(SERV) / 2, round(AY1 + 1.6, 3)],
               'servico_fornalha': [round(FX0 - 0.7, 3), CY], 'reservatorio': [4.3, round(RY1 + 0.69, 3)],
               'cisterna': [3.75, 3.2], 'deposito_jarros': [3.9, 3.8],
               'saida_drenagem': [round(CX + ux * (R_EXT + 1.9), 3), round(CY + uy * (R_EXT + 1.9), 3)]})
med['pontos']['terreo'] = pontos
med['casca'] = {'envelope': 'sala circular de 8 u de diâmetro + anexo de %.1f x %.1f u' % (AX1 - AX0 + EA, AY1 - AY0 + EA),
                'parede': ESP_C, 'piso': PISO, 'topo_paredes': TOPO, 'cumeeira': round(Z_TOPO, 2),
                'porta': {'largura': 1.2, 'altura_livre': 2.1}, 'banheiras': len(ANG_BAN)}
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
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(FONTE, 'Banhos.blend'), compress=True)
bpy.ops.export_scene.gltf(filepath=os.path.join(SAIDA, 'banhos.glb'), export_format='GLB', export_extras=True,
                          export_apply=True, export_yup=True)
print('BANHOS_OK', json.dumps({'triangulos': tri, 'total': med['triangulos_total'], 'extensao': med['extensao']}))