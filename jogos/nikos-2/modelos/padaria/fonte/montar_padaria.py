# Padaria e moinho (artopoleion / mylon) do Nikos 2.0 - Atenas, 415 a.C.
# Monta a construcao no Blender 4.5 a partir das pecas ja existentes e cria so
# os equipamentos que faltam no inventario (moinho de sela, moinho de Olinto,
# forno de pao, prateleira, mesa de amassar e utensilios da producao).
#
# Uso (sem abrir a janela do Blender):
#   blender -b --python montar_padaria.py -- <raiz do repositorio> <raiz do kit>
# Saidas: modelos/padaria/padaria-moinho.glb, fonte/Padaria-Moinho.blend e
# fonte/medidas.json (pegadas de colisao, pontos de uso e contagens).
#
# Eixos do Blender: X leste, Y norte (fundo), Z para cima. Fachada comercial
# virada para -Y. Origem no centro da base, chao externo em Z 0, piso interno
# em Z 0,20 (mesma solucao da taverna). 1 u = 1 m.
import bpy, bmesh, json, math, os, sys
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
REPO = argv[0] if argv else 'C:/Users/guilh/Documents/GitHub/wt-nikos-padaria'
KIT = argv[1] if len(argv) > 1 else 'C:/Users/guilh/Documents/GitHub/GREEK-ARCHITECTURE-MODULAR-KIT'
N2 = os.path.join(REPO, 'jogos', 'nikos-2')
N1 = os.path.join(REPO, 'jogos', 'nikos')
SAIDA = os.path.join(N2, 'modelos', 'padaria')
FONTE = os.path.join(SAIDA, 'fonte')

PISO = 0.20          # topo do piso interno
EIXO_X, EIXO_Y = 4.8, 3.8   # linhas de centro das paredes (casca 10 x 8)
ESP = 0.40           # espessura da parede (prancha)
BEIRAL = 3.00        # altura da parede no beiral (prancha)
CUMEEIRA = 4.30      # altura da cumeeira (prancha)

bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene
cena.name = 'Padaria e moinho · montagem'
cena.unit_settings.system = 'METRIC'

# ---------------------------------------------------------------- coleções
def colecao(nome):
    c = bpy.data.collections.new(nome)
    cena.collection.children.link(c)
    return c

C_FONTE = colecao('0. Fontes reaproveitadas (ocultas)')
GRUPOS = {
    'corpo': colecao('1. Corpo · paredes, piso, soleira e vãos'),
    'cobertura': colecao('2. Cobertura de duas águas · removível'),
    'apoios_toldo': colecao('3. Toldo · postes e travessa'),
    'tecido': colecao('4. Tecido do toldo · removível'),
    'equipamentos': colecao('5. Equipamentos · moinhos e forno'),
    'moveis': colecao('6. Móveis · balcão, mesa, prateleira, bancos'),
    'utensilios': colecao('7. Utensílios · pães, grãos, cestos, sacos, jarros'),
}

def mover(o, grupo):
    for c in list(o.users_collection):
        c.objects.unlink(o)
    GRUPOS[grupo].objects.link(o)
    o['grupo_validacao'] = grupo
    for f in o.children:
        mover(f, grupo)
    return o

# ---------------------------------------------------------------- importação
def importar(caminho, prefixo):
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=caminho)
    novos = [o for o in bpy.data.objects if o not in antes]
    for o in novos:
        for c in list(o.users_collection):
            c.objects.unlink(o)
        C_FONTE.objects.link(o)
        o.hide_render = True
        o.hide_set(True)
    mapa = {o.name: o for o in novos}
    for o in novos:
        o.name = 'fonte · ' + o.name   # libera o nome original para a cópia
    return mapa

TAV = importar(os.path.join(N2, 'modelos', 'ceramico', 'taverna.glb'), 'tav')
def fonte_unica(caminho):
    objs = [o for o in importar(caminho, '').values() if o.type == 'MESH']
    if len(objs) > 1:
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs:
            o.hide_set(False); o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        bpy.ops.object.join()
        objs[0].hide_set(True)
    o = objs[0]
    o.parent = None
    return o

F = {
    'saco': fonte_unica(os.path.join(KIT, 'workshops', 'saco.glb')),
    'cesto': fonte_unica(os.path.join(KIT, 'commercial', 'cesto.glb')),
    'pao': fonte_unica(os.path.join(N1, 'modelos', 'comida', 'loaf-round.glb')),
    'jarro': fonte_unica(os.path.join(N1, 'modelos', 'lowpoly', 'pithos_jar.glb')),
    'batentes': fonte_unica(os.path.join(KIT, 'doors', 'batentes.glb')),
}

def copiar(fonte, nome, grupo, loc=(0, 0, 0), rot=None, esc=(1, 1, 1), malha_propria=False):
    o = fonte.copy()
    if malha_propria:
        o.data = fonte.data.copy()
    o.name = nome
    o.parent = None
    o.matrix_world = Matrix.Identity(4)
    o.location = loc
    o.rotation_mode = 'XYZ'
    o.rotation_euler = rot if rot is not None else fonte.matrix_world.to_euler()
    o.scale = esc
    o.hide_render = False
    bpy.context.scene.collection.objects.link(o)
    mover(o, grupo)
    o.hide_set(False)
    return o

def caixa_mundo(o):
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for c in o.bound_box]
    return Vector([min(p[i] for p in pts) for i in range(3)]), Vector([max(p[i] for p in pts) for i in range(3)])

def assentar(o, cx, cy, z):
    """Coloca o centro da caixa em (cx, cy) e a base em z."""
    mn, mx = caixa_mundo(o)
    o.location += Vector((cx - (mn.x + mx.x) / 2, cy - (mn.y + mx.y) / 2, z - mn.z))
    return o

def aplicar_escala(o):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

# ---------------------------------------------------------------- materiais
def material(nome, cor, rug=0.85, emissao=None, forca=0.0):
    m = bpy.data.materials.get(nome) or bpy.data.materials.new(nome)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*cor, 1)
    b.inputs['Roughness'].default_value = rug
    b.inputs['Metallic'].default_value = 0.0
    if emissao:
        b.inputs['Emission Color'].default_value = (*emissao, 1)
        b.inputs['Emission Strength'].default_value = forca
    m.diffuse_color = (*cor, 1)
    return m

def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c)

M = {
    'barro': material('Padaria · barro do forno', srgb('#B87550'), 0.95),
    'barro_queimado': material('Padaria · barro queimado', srgb('#7E4A33'), 0.95),
    'interior': material('Padaria · interior do forno', srgb('#2B1F1A'), 1.0),
    'brasa': material('Padaria · brasas', srgb('#E0662B'), 0.9, srgb('#FF7A2A'), 2.5),
    'pedra_mo': material('Padaria · pedra de moinho (andesito)', srgb('#77726B'), 0.92),
    'pedra_mo_clara': material('Padaria · pedra de moinho gasta', srgb('#9C968C'), 0.9),
    'alvenaria': material('Padaria · alvenaria de pedra e barro', srgb('#A8977A'), 0.95),
    'massa': material('Padaria · massa crua', srgb('#D2B47E'), 0.9),
    'farinha': material('Padaria · farinha', srgb('#EEE6D3'), 1.0),
    'grao': material('Padaria · grão de cevada e trigo', srgb('#C29A57'), 0.95),
    'tabua': material('Padaria · tábua de oliveira', srgb('#9A6E45'), 0.8),
    'tabua_esc': material('Padaria · madeira escura', srgb('#6A4A30'), 0.85),
    'lenha': material('Padaria · lenha com casca', srgb('#5E4430'), 0.95),
    'lenha_corte': material('Padaria · lenha cortada', srgb('#C4A27A'), 0.9),
}

# ---------------------------------------------------------------- primitivas
def malha(nome, grupo, bm, mats, loc=(0, 0, 0), rot=(0, 0, 0)):
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me); bm.free()
    for m in mats:
        me.materials.append(m)
    o = bpy.data.objects.new(nome, me)
    o.location = loc; o.rotation_euler = rot
    bpy.context.scene.collection.objects.link(o)
    mover(o, grupo)
    for p in me.polygons:
        p.use_smooth = False
    return o

def bm_caixa(bm, cx, cy, z0, sx, sy, sz, mat=0):
    r = bmesh.ops.create_cube(bm, size=1.0)
    vs = r['verts']
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=vs)
    bmesh.ops.translate(bm, vec=(cx, cy, z0 + sz / 2), verts=vs)
    for f in {f for v in vs for f in v.link_faces}:
        f.material_index = mat
    return vs

def bm_cilindro(bm, cx, cy, z0, r, h, seg=10, mat=0, eixo='Z', r2=None):
    res = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg,
                                radius1=r, radius2=r if r2 is None else r2, depth=h)
    vs = res['verts']
    if eixo == 'X':
        bmesh.ops.rotate(bm, verts=vs, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'Y'))
    elif eixo == 'Y':
        bmesh.ops.rotate(bm, verts=vs, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'X'))
    bmesh.ops.translate(bm, vec=(cx, cy, z0 + (h / 2 if eixo == 'Z' else 0)), verts=vs)
    for f in {f for v in vs for f in v.link_faces}:
        f.material_index = mat
    return vs

def bm_esfera(bm, cx, cy, cz, rx, ry, rz, seg=10, aneis=6, mat=0, meia=False, tampa=True):
    res = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=aneis, radius=1.0)
    vs = res['verts']
    if meia:
        baixo = [v for v in vs if v.co.z < -1e-4]
        bmesh.ops.delete(bm, geom=baixo, context='VERTS')
        vs = [v for v in vs if v.is_valid]
        borda = [e for e in bm.edges if e.is_boundary and all(v in vs for v in e.verts)]
        if borda and tampa:
            bmesh.ops.holes_fill(bm, edges=borda, sides=0)
    for v in vs:
        v.co = Vector((cx + v.co.x * rx, cy + v.co.y * ry, cz + v.co.z * rz))
    for f in {f for v in vs for f in v.link_faces}:
        f.material_index = mat
    return vs

def pegar(o):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o

def cortar(o, cortadores):
    """Booleana de diferença com caixas (cx, cy, z0, sx, sy, sz) em coordenadas do mundo."""
    for i, (cx, cy, z0, sx, sy, sz) in enumerate(cortadores):
        bm = bmesh.new(); bm_caixa(bm, cx, cy, z0, sx, sy, sz)
        me = bpy.data.meshes.new('cortador'); bm.to_mesh(me); bm.free()
        c = bpy.data.objects.new('cortador', me)
        bpy.context.scene.collection.objects.link(c)
        mod = o.modifiers.new('vao%d' % i, 'BOOLEAN')
        mod.operation = 'DIFFERENCE'; mod.solver = 'EXACT'; mod.object = c
        pegar(o)
        bpy.ops.object.modifier_apply(modifier=mod.name)
        bpy.data.objects.remove(c, do_unlink=True)

# ================================================================ 1. CORPO
fundo = TAV['Fundo 1']; oeste = TAV['Oeste 1']; leste = TAV['Leste 1']
rot_fundo = fundo.matrix_world.to_euler(); rot_oeste = oeste.matrix_world.to_euler(); rot_leste = leste.matrix_world.to_euler()
ez = BEIRAL / 3.2 * (3.2 / 3.2)              # módulo de 3,20 u sobre o piso de 0,20
ez = (BEIRAL - PISO) / 3.2                     # topo no beiral de 3,00 u
ey = ESP / 0.30
paredes = []
for i, x in enumerate((-4, -2, 0, 2, 4)):
    paredes.append(copiar(fundo, 'Fundo %d' % (i + 1), 'corpo', (x, EIXO_Y, PISO), rot_fundo, (1, ey, ez)))
for i, y in enumerate((-2.7, -0.9, 0.9, 2.7)):
    paredes.append(copiar(oeste, 'Oeste %d' % (i + 1), 'corpo', (-EIXO_X, y, PISO), rot_oeste, (0.9, ey, ez)))
    paredes.append(copiar(leste, 'Leste %d' % (i + 1), 'corpo', (EIXO_X, y, PISO), rot_leste, (0.9, ey, ez)))
rot_frente = (rot_fundo.x, rot_fundo.y, rot_fundo.z + math.pi)
frente = [copiar(fundo, 'Frente %d' % (i + 1), 'corpo', (x, -EIXO_Y, PISO), rot_frente, (1, ey, ez), malha_propria=True)
          for i, x in enumerate((-4, -2, 0, 2, 4))]
for o in frente:
    aplicar_escala(o)
# Vãos da fachada comercial: janela, porta de 1,60 u e abertura de venda sobre peitoril.
PORTA = (-2.0, 1.60, 2.30)                     # centro X, largura, altura livre
VENDA = (-0.60, 3.90, 1.20, 2.55)              # x0, x1, peitoril (Z), verga (Z)
JANELA_F = (-4.0, 0.70, 1.75, 2.45)            # centro X, largura, Z0, Z1
vaos = [
    (PORTA[0], -EIXO_Y, PISO - 0.01, PORTA[1], 1.0, PORTA[2] + 0.01),
    ((VENDA[0] + VENDA[1]) / 2, -EIXO_Y, VENDA[2], VENDA[1] - VENDA[0], 1.0, VENDA[3] - VENDA[2]),
    (JANELA_F[0], -EIXO_Y, JANELA_F[2], JANELA_F[1], 1.0, JANELA_F[3] - JANELA_F[2]),
]
for o in frente:
    mn, mx = caixa_mundo(o)
    pertinentes = [v for v in vaos if v[0] - v[3] / 2 < mx.x and v[0] + v[3] / 2 > mn.x]
    if pertinentes:
        cortar(o, pertinentes)
paredes += frente
# Janela alta na parede oeste para ventilar a área do moinho.
o2 = next(o for o in paredes if o.name == 'Oeste 3')
o2.data = o2.data.copy(); aplicar_escala(o2)
cortar(o2, [(-EIXO_X, 0.9, 1.85, 1.0, 0.6, 0.6)])

piso = copiar(TAV['Piso de pedra'], 'Piso de lajes', 'corpo', (0, 0, 0), None, (10.6 / 8.6, 8.6 / 6.6, 1))
sol = TAV['Soleira']
copiar(sol, 'Soleira da porta', 'corpo', (PORTA[0], -EIXO_Y, PISO), None, ((PORTA[1] + 0.1) / 7.4, ESP / 0.12, 1))
copiar(sol, 'Peitoril de venda', 'corpo', ((VENDA[0] + VENDA[1]) / 2, -EIXO_Y - 0.03, VENDA[2]), None,
       ((VENDA[1] - VENDA[0] + 0.2) / 7.4, (ESP + 0.12) / 0.12, 0.7))
trav = TAV['Travessa frontal']           # 7,74 x 0,14 x 0,10
copiar(trav, 'Verga da venda', 'corpo', ((VENDA[0] + VENDA[1]) / 2, -EIXO_Y, VENDA[3]), None,
       ((VENDA[1] - VENDA[0] + 0.3) / 7.74, ESP / 0.14, 1.6))
copiar(trav, 'Verga da porta', 'corpo', (PORTA[0], -EIXO_Y, PORTA[2] + PISO), None, ((PORTA[1] + 0.3) / 7.74, ESP / 0.14, 1.6))
copiar(trav, 'Verga da janela da frente', 'corpo', (JANELA_F[0], -EIXO_Y, JANELA_F[3]), None, ((JANELA_F[1] + 0.2) / 7.74, ESP / 0.14, 1.0))
copiar(trav, 'Peitoril da janela da frente', 'corpo', (JANELA_F[0], -EIXO_Y, JANELA_F[2] - 0.08), None, ((JANELA_F[1] + 0.2) / 7.74, (ESP + .06) / 0.14, 0.8))
copiar(trav, 'Verga da janela oeste', 'corpo', (-EIXO_X, 0.9, 2.45), (0, 0, math.pi / 2), (1.2 / 7.74, ESP / 0.14, 1.0))
# Esteio central da abertura de venda (vão de 4,5 u) e batentes da porta.
bm = bmesh.new(); bm_caixa(bm, 0, 0, 0, 0.18, 0.18, VENDA[3] - VENDA[2], 0)
malha('Esteio da venda', 'corpo', bm, [M['tabua_esc']], ((VENDA[0] + VENDA[1]) / 2, -EIXO_Y, VENDA[2]))
bat = copiar(F['batentes'], 'Batentes da porta', 'corpo', (0, 0, 0), (0, 0, rot_frente[2]),
             ((PORTA[1] + 0.12) / 1.32, (ESP + 0.04) / 0.34, PORTA[2] / 2.02))
assentar(bat, PORTA[0], -EIXO_Y, PISO)

# ================================================================ 2. COBERTURA
piv = bpy.data.objects.new('Cobertura removível · pivô de assentamento', None)
bpy.context.scene.collection.objects.link(piv); mover(piv, 'cobertura')
piv.location = (0, 0, BEIRAL)
telh = TAV['Telhado — cobertura extraída da H01']; emp = TAV['Empenas laterais']
k_vao = (2 * EIXO_Y + 1.0) / 6.6 * (6.6 / 7.0)   # beiral de 0,5 u para fora da parede
k_vao = (2 * EIXO_Y + ESP + 0.6) / 6.6
k_comp = (2 * EIXO_X + ESP + 0.6) / 8.6
k_alt = (CUMEEIRA - BEIRAL) / 1.0
t = copiar(telh, 'Telhado — cobertura extraída da H01', 'cobertura', (0, 0, 0), telh.matrix_basis.to_euler(), (k_vao, k_comp, k_alt))
t.parent = piv
e = copiar(emp, 'Empenas laterais', 'cobertura', (0, 0, 0), emp.matrix_basis.to_euler(), (2 * EIXO_X / 8.0, 2 * EIXO_Y / 6.0, k_alt * 0.97))
e.parent = piv
vf = TAV['Viga de fechamento sob o beiral norte']
for nome, y in (('Viga de fechamento sob o beiral norte', EIXO_Y), ('Viga de fechamento sob o beiral sul', -EIXO_Y)):
    v = copiar(vf, nome, 'cobertura', (0, y, -0.01), None, (2 * EIXO_X / 8.0 + 0.05, ESP / 0.3, 1))
    v.parent = piv

# ================================================================ 3/4. TOLDO
X_TOLDO = (VENDA[0] + VENDA[1]) / 2
L_TOLDO = VENDA[1] - VENDA[0] + 0.9
Y_TOLDO = -EIXO_Y - 2.0
k_post = 2.35 / 2.7
for nome, x in (('Poste Oeste', X_TOLDO - L_TOLDO / 2 + 0.07), ('Poste Leste', X_TOLDO + L_TOLDO / 2 - 0.07)):
    copiar(TAV[nome], nome, 'apoios_toldo', (x, Y_TOLDO, 0), None, (1, 1, k_post))
copiar(trav, 'Travessa frontal', 'apoios_toldo', (X_TOLDO, Y_TOLDO, 2.35), None, (L_TOLDO / 7.74, 1, 1))
copiar(TAV['Tecido do toldo'], 'Tecido do toldo', 'tecido', (X_TOLDO, Y_TOLDO, 2.42), None, (L_TOLDO / 7.74, 1.0, 0.85))

# ================================================================ 5. EQUIPAMENTOS
medidas = {'colisores': [], 'pontos': {}}
def colisor(nome, cx, cy, sx, sy, rot=0.0, tipo='caixa'):
    medidas['colisores'].append({'nome': nome, 'tipo': tipo, 'x': round(cx, 3), 'y': round(cy, 3),
                                 'sx': round(sx, 3), 'sy': round(sy, 3), 'rot': round(rot, 4)})

# --- Forno de pão (cúpula de barro sobre base de alvenaria), canto nordeste.
FX, FY = 3.45, 2.55
bm = bmesh.new()
bm_caixa(bm, 0, 0, 0, 2.05, 2.0, 0.62, 0)                    # base de alvenaria
bm_caixa(bm, 0, -1.02, 0.50, 2.15, 0.10, 0.14, 1)             # borda de pedra da boca
base = malha('Forno · base de alvenaria', 'equipamentos', bm, [M['alvenaria'], M['pedra_mo_clara']], (FX, FY, PISO))
bm = bmesh.new()
bm_esfera(bm, 0, 0, 0, 0.92, 0.92, 1.0, seg=24, aneis=12, mat=0, meia=True, tampa=False)
# boca em arco: retira as faces da frente baixa antes de dar espessura
boca = [f for f in bm.faces if f.calc_center_median().y < -0.55 and abs(f.calc_center_median().x) < 0.36
        and f.calc_center_median().z < 0.55]
bmesh.ops.delete(bm, geom=boca, context='FACES')
bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
cup = malha('Forno · cúpula de barro', 'equipamentos', bm, [M['barro'], M['interior']], (FX, FY + 0.05, PISO + 0.62))
sol_mod = cup.modifiers.new('espessura', 'SOLIDIFY'); sol_mod.thickness = 0.12; sol_mod.offset = -1; sol_mod.material_offset = 1
sol_mod.use_rim = True; sol_mod.material_offset_rim = 0
pegar(cup); bpy.ops.object.modifier_apply(modifier=sol_mod.name)
bm = bmesh.new()
bm_cilindro(bm, 0, 0, 0, 0.13, 0.22, 10, 0, r2=0.10)        # respiro no topo
bm_cilindro(bm, 0, 0, 0.215, 0.07, 0.01, 8, 1)
malha('Forno · respiro', 'equipamentos', bm, [M['barro_queimado'], M['interior']], (FX, FY + 0.05, PISO + 0.62 + 0.92))
bm = bmesh.new()
bm_esfera(bm, 0, 0, 0, 0.55, 0.42, 0.10, seg=10, aneis=4, mat=0, meia=True)
for (dx, dy) in ((-0.2, 0.1), (0.15, -0.05), (0.0, 0.25)):
    bm_esfera(bm, dx, dy, 0.04, 0.09, 0.07, 0.06, seg=6, aneis=3, mat=1)
malha('Forno · brasas', 'equipamentos', bm, [M['interior'], M['brasa']], (FX, FY + 0.15, PISO + 0.62))
colisor('forno', FX, FY, 2.05, 2.0)
medidas['pontos']['boca_do_forno'] = [FX, round(FY - 1.0 - 0.6, 3)]

# --- Moinho de sela (tripsis): mó inferior côncava sobre bancada de alvenaria + pedra de mão.
SX, SY = -3.95, -0.20
bm = bmesh.new(); bm_caixa(bm, 0, 0, 0, 1.25, 0.70, 0.62, 0)
malha('Moinho de sela · bancada', 'equipamentos', bm, [M['alvenaria']], (SX, SY, PISO))
bm = bmesh.new()
r = bmesh.ops.create_grid(bm, x_segments=9, y_segments=5, size=0.5)
topo = r['verts']
for v in topo:
    u, w = v.co.x / 0.5, v.co.y / 0.5        # -1..1
    v.co = Vector((u * 0.46, w * 0.20, 0.20 - 0.06 * (1 - u * u) * (1 - 0.5 * w * w)))
ext = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces))
for v in [g for g in ext['geom'] if isinstance(g, bmesh.types.BMVert)]:
    v.co.z = 0.0
bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
mo = malha('Moinho de sela · mó inferior côncava', 'equipamentos', bm, [M['pedra_mo']], (SX + 0.05, SY, PISO + 0.62))
bm = bmesh.new(); bm_esfera(bm, 0, 0, 0, 0.11, 0.21, 0.06, seg=10, aneis=5)
malha('Moinho de sela · pedra de mão', 'equipamentos', bm, [M['pedra_mo_clara']], (SX + 0.12, SY, PISO + 0.62 + 0.20))
bm = bmesh.new()
bm_esfera(bm, -0.36, 0, 0.0, 0.10, 0.14, 0.05, seg=8, aneis=3, mat=0, meia=True)
malha('Moinho de sela · grão', 'equipamentos', bm, [M['grao']], (SX + 0.05, SY, PISO + 0.62 + 0.19))
bm = bmesh.new()
bm_cilindro(bm, 0, 0, 0, 0.17, 0.09, 12, 0, r2=0.22)
bm_cilindro(bm, 0, 0, 0.06, 0.18, 0.02, 12, 1)
malha('Moinho de sela · tigela de farinha', 'equipamentos', bm, [M['barro'], M['farinha']], (SX + 0.43, SY, PISO + 0.62))
colisor('moinho_de_sela', SX, SY, 1.25, 0.70)
medidas['pontos']['moinho_de_sela'] = [round(SX + 0.625 + 0.6, 3), SY]

# --- Moinho de Olinto (mylon de alavanca): bancada, mó inferior estriada, mó superior com
# tremonha, alavanca horizontal articulada num pino na ponta oeste.
OX, OY = -1.05, 2.15
BANC_H = 0.70
bm = bmesh.new(); bm_caixa(bm, 0, 0, 0, 1.30, 0.78, BANC_H, 0)
malha('Moinho de Olinto · bancada', 'equipamentos', bm, [M['alvenaria']], (OX, OY, PISO))
bm = bmesh.new(); bm_caixa(bm, 0, 0, 0, 0.95, 0.52, 0.14, 0)
for i in range(7):                                   # estrias da mó inferior
    bm_caixa(bm, -0.36 + i * 0.12, 0, 0.14, 0.03, 0.46, 0.012, 1)
malha('Moinho de Olinto · mó inferior estriada', 'equipamentos', bm, [M['pedra_mo'], M['pedra_mo_clara']], (OX, OY, PISO + BANC_H))
z_sup = PISO + BANC_H + 0.14
bm = bmesh.new(); bm_caixa(bm, 0, 0, 0, 0.52, 0.46, 0.28, 0)
sup = malha('Moinho de Olinto · mó superior com tremonha', 'equipamentos', bm, [M['pedra_mo'], M['grao']], (OX + 0.08, OY, z_sup))
cortar(sup, [(OX + 0.08, OY, z_sup + 0.10, 0.34, 0.13, 0.30)])
bm = bmesh.new(); bm_caixa(bm, 0, 0, 0, 0.32, 0.11, 0.02, 0)
malha('Moinho de Olinto · grão na tremonha', 'equipamentos', bm, [M['grao']], (OX + 0.08, OY, z_sup + 0.20))
PINO_X = OX - 1.25
z_alav = z_sup + 0.14
bm = bmesh.new(); bm_caixa(bm, 0, 0, 0, 0.16, 0.16, z_alav + 0.22 - PISO, 0)
malha('Moinho de Olinto · pino da alavanca', 'equipamentos', bm, [M['tabua_esc']], (PINO_X, OY, PISO))
L_ALAV = 2.55
bm = bmesh.new(); bm_caixa(bm, L_ALAV / 2 - 0.08, 0, 0, L_ALAV, 0.10, 0.11, 0)
bm_cilindro(bm, L_ALAV - 0.12, 0, 0.055, 0.045, 0.30, 8, 0, eixo='Y')     # pega
malha('Moinho de Olinto · alavanca', 'equipamentos', bm, [M['tabua']], (PINO_X, OY, z_alav), (0, 0, math.radians(-4)))
for i, dx in enumerate((-0.52, 0.52)):
    bm = bmesh.new(); bm_esfera(bm, 0, 0, 0, 0.12, 0.16, 0.05, seg=8, aneis=3, meia=True)
    malha('Moinho de Olinto · farinha %d' % (i + 1), 'equipamentos', bm, [M['farinha']], (OX + dx, OY, PISO + BANC_H))
colisor('moinho_de_olinto', OX, OY, 1.30, 0.78)
colisor('pino_da_alavanca', PINO_X, OY, 0.16, 0.16)
ang = math.radians(-4)
fim = (PINO_X + math.cos(ang) * (L_ALAV - 0.08), OY + math.sin(ang) * (L_ALAV - 0.08))
medidas['alavanca'] = {'pino': [round(PINO_X, 3), OY], 'ponta': [round(fim[0], 3), round(fim[1], 3)], 'altura': round(z_alav, 3)}
medidas['pontos']['moinho_de_olinto'] = [round(fim[0] + 0.1, 3), round(fim[1] - 0.65, 3)]

# ================================================================ 6. MÓVEIS
# Balcão de venda (balcão da taverna, alongado) atrás do peitoril.
balc = TAV['Balcão · posição 1']
b = copiar(balc, 'Balcão de venda', 'moveis', (0, 0, 0), None, ((VENDA[1] - VENDA[0] - 0.2) / 3.0, 1, 1.0 / 1.1))
assentar(b, (VENDA[0] + VENDA[1]) / 2, -EIXO_Y + ESP / 2 + 0.37, PISO)
colisor('balcao_de_venda', (VENDA[0] + VENDA[1]) / 2, -EIXO_Y + ESP / 2 + 0.37, VENDA[1] - VENDA[0] - 0.2, 0.72)
medidas['pontos']['balcao_lado_de_dentro'] = [round((VENDA[0] + VENDA[1]) / 2, 3), round(-EIXO_Y + ESP / 2 + 0.37 + 0.95, 3)]
medidas['pontos']['venda_lado_de_fora'] = [round((VENDA[0] + VENDA[1]) / 2, 3), round(-EIXO_Y - 0.9, 3)]

# Mesa de amassar: tampo grosso de tábuas, quatro pés travados.
MX, MY, ML, MP, MH = 1.55, -0.05, 2.0, 0.92, 0.86
bm = bmesh.new()
for i in range(4):
    bm_caixa(bm, 0, -MP / 2 + MP / 8 + i * MP / 4, MH - 0.08, ML, MP / 4 - 0.01, 0.08, 0)
for sx in (-1, 1):
    for sy in (-1, 1):
        bm_caixa(bm, sx * (ML / 2 - 0.12), sy * (MP / 2 - 0.1), 0, 0.09, 0.09, MH - 0.08, 1)
    bm_caixa(bm, sx * (ML / 2 - 0.12), 0, 0.18, 0.06, MP - 0.2, 0.06, 1)
bm_caixa(bm, 0, 0, 0.18, ML - 0.24, 0.06, 0.06, 1)
malha('Mesa de amassar', 'moveis', bm, [M['tabua'], M['tabua_esc']], (MX, MY, PISO))
colisor('mesa_de_amassar', MX, MY, ML, MP)
medidas['pontos']['mesa_de_amassar'] = [MX, round(MY - MP / 2 - 0.65, 3)]

# Prateleira de tábuas junto ao fundo (oeste do moinho).
PX, PY, PL, PP, PH = -3.35, EIXO_Y - ESP / 2 - 0.22, 2.1, 0.40, 1.75
bm = bmesh.new()
for sx in (-1, 1):
    for sy in (-1, 1):
        bm_caixa(bm, sx * (PL / 2 - 0.05), sy * (PP / 2 - 0.04), 0, 0.07, 0.07, PH, 1)
for z in (0.25, 0.85, 1.45):
    bm_caixa(bm, 0, 0, z, PL, PP, 0.04, 0)
malha('Prateleira de tábuas', 'moveis', bm, [M['tabua'], M['tabua_esc']], (PX, PY, PISO))
colisor('prateleira', PX, PY, PL, PP)

banq = TAV['Banqueta · posição 1']
copiar(banq, 'Banqueta do forno', 'moveis', (2.15, 1.35, PISO), None)
copiar(banq, 'Banqueta do balcão', 'moveis', (-0.25, -2.35, PISO), None)
medidas['colisores'].append({'nome': 'banqueta_do_forno', 'tipo': 'circulo', 'x': 2.15, 'y': 1.35, 'r': 0.19})
medidas['colisores'].append({'nome': 'banqueta_do_balcao', 'tipo': 'circulo', 'x': -0.25, 'y': -2.35, 'r': 0.19})

# ================================================================ 7. UTENSÍLIOS
def pao(nome, x, y, z, esc=0.30, rz=0.0):
    p = copiar(F['pao'], nome, 'utensilios', (0, 0, 0), (0, 0, rz), (esc, esc, esc))
    return assentar(p, x, y, z)

def cesto(nome, x, y, z, larg=0.46, alt=0.20, paes=3):
    c = copiar(F['cesto'], nome, 'utensilios', (0, 0, 0), (0, 0, 0), (larg / 1.25, larg / 1.08, alt / 1.06))
    assentar(c, x, y, z)
    for i in range(paes):
        a = i * 2.1
        pao('%s · pão %d' % (nome, i + 1), x + math.cos(a) * larg * 0.18, y + math.sin(a) * larg * 0.15, z + alt * 0.55, 0.27, a)
    return c

z_balc = caixa_mundo(b)[1].z
cx_v = (VENDA[0] + VENDA[1]) / 2
yb = -EIXO_Y + ESP / 2 + 0.37
for i, dx in enumerate((-1.45, -0.55, 0.45, 1.35)):
    cesto('Cesto de pães %d' % (i + 1), cx_v + dx, yb, z_balc, paes=3 if i % 2 == 0 else 2)
for i, dx in enumerate((-1.0, 0.0, 0.95)):
    pao('Pão sobre o balcão %d' % (i + 1), cx_v + dx, yb - 0.12, z_balc, 0.28, 0.4 * i)

# Massa e tigela na mesa de amassar
zm = PISO + MH
bm = bmesh.new()
for i, (dx, dy) in enumerate(((-0.65, 0.12), (-0.3, -0.18), (0.05, 0.15), (0.35, -0.15))):
    bm_esfera(bm, dx, dy, 0, 0.14, 0.13, 0.08, seg=10, aneis=5, meia=True)
malha('Mesa · porções de massa', 'utensilios', bm, [M['massa']], (MX, MY, zm))
bm = bmesh.new(); bm_caixa(bm, 0, 0, 0, 0.6, 0.45, 0.004, 0)
malha('Mesa · farinha espalhada', 'utensilios', bm, [M['farinha']], (MX - 0.3, MY, zm))
bm = bmesh.new(); bm_cilindro(bm, 0, 0, 0, 0.17, 0.12, 14, 0, r2=0.26); bm_cilindro(bm, 0, 0, 0.09, 0.24, 0.01, 14, 1)
malha('Mesa · tigela de amassar', 'utensilios', bm, [M['barro'], M['farinha']], (MX + 0.62, MY + 0.05, zm))

# Pães e jarros nas prateleiras
for k, z in enumerate((0.29, 0.89)):
    for i in range(4):
        pao('Prateleira · pão %d.%d' % (k + 1, i + 1), PX - 0.75 + i * 0.5, PY, PISO + z, 0.28, 0.5 * i)
for i in range(3):
    j = copiar(F['jarro'], 'Prateleira · jarro %d' % (i + 1), 'utensilios', (0, 0, 0), (0, 0, i), (0.24, 0.24, 0.26))
    assentar(j, PX - 0.65 + i * 0.65, PY, PISO + 1.49)

# Grãos: sacos e jarros de armazenagem junto à parede oeste e ao fundo
sacos = [(-4.25, 1.35, 0, 0.0), (-4.25, 2.05, 0, 0.2), (-4.25, 1.70, 0.19, 0.1), (-3.65, 1.55, 0, 1.4)]
for i, (x, y, dz, rz) in enumerate(sacos):
    s = copiar(F['saco'], 'Saco de grão %d' % (i + 1), 'utensilios', (0, 0, 0), (0, 0, rz), (0.42, 0.40, 0.62))
    assentar(s, x, y, PISO + dz)
colisor('sacos_de_grao', -4.0, 1.70, 1.2, 1.25)
for i, (x, y) in enumerate(((0.35, 3.2), (0.95, 3.25))):
    j = copiar(F['jarro'], 'Jarro de armazenagem %d' % (i + 1), 'utensilios', (0, 0, 0), (0, 0, 0.7 * i), (0.48, 0.48, 0.62))
    assentar(j, x, y, PISO)
    medidas['colisores'].append({'nome': 'jarro_%d' % (i + 1), 'tipo': 'circulo', 'x': x, 'y': y, 'r': 0.34})
cesto('Cesto de cevada', -3.0, 1.45, PISO, larg=0.55, alt=0.32, paes=0)
bm = bmesh.new(); bm_esfera(bm, 0, 0, 0, 0.2, 0.2, 0.07, seg=8, aneis=3, meia=True)
malha('Cesto de cevada · grão', 'utensilios', bm, [M['grao']], (-3.0, 1.45, PISO + 0.26))
colisor('cesto_de_cevada', -3.0, 1.45, 0.55, 0.55)

# Lenha empilhada e pá de forno
bm = bmesh.new()
for fila in range(3):
    for i in range(4 - fila):
        x = -0.27 + i * 0.18 + fila * 0.09
        bm_cilindro(bm, x, 0, 0.08 + fila * 0.145, 0.075, 0.95, 7, 0, eixo='Y')
lenha = malha('Lenha empilhada', 'utensilios', bm, [M['lenha']], (4.20, -1.20, PISO))
colisor('lenha', 4.20, -1.20, 0.75, 0.95)
bm = bmesh.new()
bm_caixa(bm, 0, 0, 0, 0.34, 0.30, 0.025, 0)
bm_caixa(bm, 0, 0.15 + 0.7, 0, 0.05, 1.4, 0.04, 1)
pa = malha('Pá de forno', 'utensilios', bm, [M['tabua'], M['tabua_esc']], (2.25, 2.85, PISO + 0.05), (math.radians(-62), 0, math.radians(90)))
assentar(pa, 2.32, 2.70, PISO)

# Jarros grandes na fachada (prancha: vista externa)
for i, x in enumerate((-4.35, -3.75)):
    j = copiar(F['jarro'], 'Jarro da fachada %d' % (i + 1), 'utensilios', (0, 0, 0), (0, 0, i * 1.3), (0.5, 0.5, 0.62))
    assentar(j, x, -EIXO_Y - ESP / 2 - 0.42, 0.0)
    medidas['colisores'].append({'nome': 'jarro_fachada_%d' % (i + 1), 'tipo': 'circulo', 'x': x, 'y': round(-EIXO_Y - ESP / 2 - 0.42, 3), 'r': 0.36})

# ================================================================ limpeza, contagem e saída
for o in list(C_FONTE.all_objects):
    bpy.data.objects.remove(o, do_unlink=True)
bpy.data.collections.remove(C_FONTE)
for blk in (bpy.data.meshes, bpy.data.materials, bpy.data.images):
    for d in list(blk):
        if d.users == 0:
            blk.remove(d)

bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
tri_grupo = {}
for g, c in GRUPOS.items():
    n = 0
    for o in c.all_objects:
        if o.type == 'MESH':
            me = o.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); n += len(me.loop_triangles); o.evaluated_get(dg).to_mesh_clear()
    tri_grupo[g] = n
medidas['triangulos'] = tri_grupo
medidas['triangulos_total'] = sum(tri_grupo.values())
pts = [o.matrix_world @ Vector(cn) for o in bpy.data.objects if o.type == 'MESH' for cn in o.bound_box]
medidas['extensao'] = [round(max(p[i] for p in pts) - min(p[i] for p in pts), 3) for i in range(3)]
medidas['casca'] = {'externa': [2 * EIXO_X + ESP, 2 * EIXO_Y + ESP], 'interna': [2 * EIXO_X - ESP, 2 * EIXO_Y - ESP],
                    'parede': ESP, 'beiral': BEIRAL, 'cumeeira': CUMEEIRA, 'piso': PISO,
                    'porta': {'x0': PORTA[0] - PORTA[1] / 2, 'x1': PORTA[0] + PORTA[1] / 2, 'altura_livre': PORTA[2]},
                    'venda': {'x0': VENDA[0], 'x1': VENDA[1], 'peitoril': VENDA[2], 'verga': VENDA[3]}}
medidas['eixos'] = 'Blender: X leste, Y norte (fundo), Z alto. No three.js: x = X, z = -Y.'
medidas['pontos']['entrada_externa'] = [PORTA[0], -EIXO_Y - 2.4]
os.makedirs(FONTE, exist_ok=True)
with open(os.path.join(FONTE, 'medidas.json'), 'w', encoding='utf-8') as f:
    json.dump(medidas, f, ensure_ascii=False, indent=1)

bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(FONTE, 'Padaria-Moinho.blend'), compress=True)
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.export_scene.gltf(filepath=os.path.join(SAIDA, 'padaria-moinho.glb'), export_format='GLB',
                          export_extras=True, export_apply=True, export_yup=True,
                          export_image_format='AUTO', export_draco_mesh_compression_enable=False)
print('PADARIA_OK', json.dumps({'triangulos': tri_grupo, 'total': medidas['triangulos_total'], 'extensao': medidas['extensao']}))
