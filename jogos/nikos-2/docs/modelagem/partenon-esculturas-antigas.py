# Peça de teste (D-106): centro do frontão leste (Hefesto, Zeus e Atena) e uma métopa do centauro, montados com
# escaneamentos de esculturas antigas. Gera modelos/acropole/partenon-esculturas-teste.glb. Uso:
#   blender --background --python docs/modelagem/partenon-esculturas-antigas.py -- <pasta dos escaneamentos> <saida.glb> [trabalho.blend]
# Fontes: Scan the World, no Zenodo, CC BY-NC-SA 4.0 (créditos em modelos/acropole/LICENCA-esculturas-antigas.txt):
#   metopa2.glb    Parthenon South Metope II   10.5281/zenodo.21679263
#   artemisio.glb  The Artemision Bronze       10.5281/zenodo.21172861
#   jupiter.glb    Jupiter Enthroned           10.5281/zenodo.21376305
#   athena-varvakeion.glb já está em jogos/nikos/modelos/estatuas/.
# O centro do frontão se perdeu: a montagem é hipotética. Partes completadas estão marcadas com COMPLETADO.
# Frente = -Y no Blender. Medidas finais em unidades do jogo.
import bpy, bmesh, math, os, sys
import numpy as np
from mathutils import Matrix, Vector

args = sys.argv[sys.argv.index('--') + 1:]
FONTES, SAIDA = args[0], args[1]
TRABALHO = args[2] if len(args) > 2 else None
aqui = os.path.dirname(os.path.abspath(__file__))
ATENA = os.path.join(aqui, '..', '..', '..', 'nikos', 'modelos', 'estatuas', 'athena-varvakeion.glb')
R, T = Matrix.Rotation, Matrix.Translation
rad = math.radians
bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene


# ---------- ferramentas ----------
def ativo(o):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o


def modificar(o, tipo, **kw):
    ativo(o)
    m = o.modifiers.new('m', tipo)
    for k, v in kw.items():
        setattr(m, k, v)
    bpy.ops.object.modifier_apply(modifier=m.name)


def abrir(arquivo, giro, alvo):
    """Escaneamento soldado, girado para ficar de frente, centrado em x e y, base em z = 0."""
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=arquivo)
    bpy.context.view_layer.update()
    novos = [o for o in bpy.data.objects if o not in antes]
    o = next(x for x in novos if x.type == 'MESH')
    me = o.data.copy()
    me.transform(giro @ o.matrix_world)
    for x in novos:
        bpy.data.objects.remove(x)
    o = objeto('fonte', me)
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.002)
    bm.to_mesh(me); bm.free()
    if len(me.polygons) > alvo:
        modificar(o, 'DECIMATE', ratio=alvo / len(me.polygons))
    c = coords(o)
    lo, hi = c.min(0), c.max(0)
    o.data.transform(T((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])))
    return o


def objeto(nome, me):
    o = bpy.data.objects.new(nome, me)
    cena.collection.objects.link(o)
    return o


def copia(o):
    return objeto(o.name, o.data.copy())


def coords(o):
    a = np.empty(len(o.data.vertices) * 3, 'f')
    o.data.vertices.foreach_get('co', a)
    return a.reshape(-1, 3)


def gravar(o, c):
    o.data.vertices.foreach_set('co', np.asarray(c, 'f').ravel())
    o.data.update()


def cortar(o, ponto, fora, tampar=True):
    """Corta por um plano e joga fora o lado para onde 'fora' aponta."""
    bm = bmesh.new(); bm.from_mesh(o.data)
    r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=ponto, plane_no=fora, clear_outer=True)
    if tampar:
        arestas = [e for e in r['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]
        bmesh.ops.holes_fill(bm, edges=arestas, sides=0)
    bm.to_mesh(o.data); bm.free()
    return o


def apagar(o, quais, tampar=True):
    bm = bmesh.new(); bm.from_mesh(o.data)
    bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.nonzero(quais)[0]], context='VERTS')
    if tampar:
        bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0)
    bm.to_mesh(o.data); bm.free()
    return o


def suave(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def dobrar(c, peso, pivo, eixo, graus):
    """Gira os vértices em torno de uma junta; o peso (0 a 1) faz a passagem macia."""
    eixo = np.array(Vector(eixo).normalized()); p = np.array(pivo)
    d = c - p
    a = (rad(graus) * peso)[:, None]
    return p + d * np.cos(a) + np.cross(eixo, d) * np.sin(a) + eixo * (d @ eixo)[:, None] * (1 - np.cos(a))


def juntar(nome, *os_):
    bpy.ops.object.select_all(action='DESELECT')
    for o in os_:
        o.select_set(True)
    bpy.context.view_layer.objects.active = os_[0]
    bpy.ops.object.join()
    os_[0].name = nome
    return os_[0]


def maior_parte(o, minimo=400):
    """Remove ilhas soltas (ruído do escaneamento)."""
    bm = bmesh.new(); bm.from_mesh(o.data)
    visto, lixo = set(), []
    for v in bm.verts:
        if v in visto:
            continue
        pilha, ilha = [v], []
        visto.add(v)
        while pilha:
            a = pilha.pop(); ilha.append(a)
            for e in a.link_edges:
                b = e.other_vert(a)
                if b not in visto:
                    visto.add(b); pilha.append(b)
        if len(ilha) < minimo:
            lixo += ilha
    bmesh.ops.delete(bm, geom=lixo, context='VERTS')
    bm.to_mesh(o.data); bm.free()
    return o


def fundir(o, voxel, alisar=1):
    """Refaz a pele numa malha só, para as emendas sumirem."""
    modificar(o, 'REMESH', mode='VOXEL', voxel_size=voxel)
    if alisar:
        modificar(o, 'SMOOTH', factor=.35, iterations=alisar)
    return o


def finalizar(o, triangulos):
    """Devolve a malha leve (que vai para o jogo) e a fina (de onde sai o relevo gravado)."""
    for p in o.data.polygons:
        p.use_smooth = True
    fina = copia(o)
    modificar(o, 'DECIMATE', ratio=triangulos / sum(len(p.vertices) - 2 for p in o.data.polygons))
    for p in o.data.polygons:
        p.use_smooth = True
    return o, fina


def gravar_relevo(leve, fina, nome, lado, saliencia):
    """Grava numa textura o relevo fino (normal) e a sombra das dobras (cor) da malha fina na malha leve."""
    ativo(leve)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=rad(66), island_margin=.003)
    bpy.ops.object.mode_set(mode='OBJECT')
    m = material(nome, (.8, .745, .63)); nos, liga = m.node_tree.nodes, m.node_tree.links
    princ = next(n for n in nos if n.type == 'BSDF_PRINCIPLED')
    leve.data.materials.clear(); leve.data.materials.append(m)
    cena.render.engine = 'CYCLES'; cena.cycles.samples = 24
    if not cena.world:
        cena.world = bpy.data.worlds.new('w')
    cena.world.light_settings.distance = saliencia * 7
    cena.render.bake.use_selected_to_active = True
    cena.render.bake.cage_extrusion = saliencia
    cena.render.bake.margin = 6
    for x in cena.objects:
        x.hide_render = x not in (leve, fina)
    for tipo in ('NORMAL', 'AO'):
        img = bpy.data.images.new(nome + '_' + tipo.lower(), lado, lado)
        if tipo == 'NORMAL':
            img.colorspace_settings.name = 'Non-Color'
        no = nos.new('ShaderNodeTexImage'); no.image = img; nos.active = no
        bpy.ops.object.select_all(action='DESELECT'); fina.select_set(True); leve.select_set(True)
        bpy.context.view_layer.objects.active = leve
        bpy.ops.object.bake(type=tipo)
        if tipo == 'AO':                                      # mármore: claro nas saliências, quente no fundo das dobras
            a = np.empty(lado * lado * 4, 'f'); img.pixels.foreach_get(a); a = a.reshape(-1, 4)
            q = np.clip(a[:, :1], 0, 1) ** 1.2
            a[:, :3] = np.array([.40, .32, .23]) * (1 - q) + np.array([.905, .872, .80]) * q
            img.pixels.foreach_set(a.ravel())
            liga.new(no.outputs['Color'], princ.inputs['Base Color'])
        else:
            a = np.empty(lado * lado * 4, 'f'); img.pixels.foreach_get(a); a = a.reshape(-1, 4)
            a[a[:, 2] < .2] = (.5, .5, 1, 1)                  # raio que não achou a malha fina
            img.pixels.foreach_set(a.ravel())
            nn = nos.new('ShaderNodeNormalMap')
            liga.new(no.outputs['Color'], nn.inputs['Color']); liga.new(nn.outputs['Normal'], princ.inputs['Normal'])
        img.pack()


def saiote(corpo, z0, z1, folga, pregas):
    """Túnica curta de trabalho: contorno do corpo em cada altura, com pregas que abrem para baixo."""
    c = coords(corpo); n, niveis = 132, 16
    an = np.arange(n) * 2 * math.pi / n
    u = np.stack([np.cos(an), np.sin(an)], 1)
    bm = bmesh.new(); voltas = []
    for k in range(niveis):
        f = k / (niveis - 1); z = z0 + (z1 - z0) * f
        p = c[(np.abs(c[:, 2] - z) < 1.6) & (np.abs(c[:, 0]) < 24)][:, :2]
        meio = (p.min(0) + p.max(0)) / 2
        r = ((p - meio) @ u.T).max(0)                         # distância até a tangente do contorno
        r = (r + np.roll(r, 3) + np.roll(r, -3)) / 3 * (.93 if f > .3 else .96) + folga + 1.2 * f
        onda = np.abs(np.sin(an * pregas / 2 + .5 * np.sin(an * 3) + f * .5)) ** .7
        if not pregas:
            onda = np.ones(n)
        r = r - (.5 + 2.1 * f) * (1 - onda)
        zz = z + .9 * np.sin(an * 2 + 1) * f
        voltas.append([bm.verts.new((meio[0] + r[i] * u[i, 0], meio[1] + r[i] * u[i, 1], zz[i])) for i in range(n)])
    for a, b in zip(voltas, voltas[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(voltas[0]); bm.faces.new(voltas[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('saiote'); bm.to_mesh(me); bm.free()
    return objeto('saiote', me)


def material(nome, rgb, metal=0.0, aspero=.75):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*rgb, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = aspero
    return m


def haste(a, b, r, lados=8):
    a, b = Vector(a), Vector(b)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=lados, radius1=r, radius2=r, depth=(b - a).length)
    bm.transform(T((a + b) / 2) @ (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4())
    me = bpy.data.meshes.new('haste'); bm.to_mesh(me); bm.free()
    return objeto('haste', me)


def solido(pontos, faces):
    me = bpy.data.meshes.new('s'); me.from_pydata(pontos, [], faces); me.update()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    return objeto('s', me)


# ---------- fontes ----------
metopa = abrir(os.path.join(FONTES, 'metopa2.glb'), R(math.pi / 2, 4, 'X'), 620000)
bronze = abrir(os.path.join(FONTES, 'artemisio.glb'), R(math.pi / 2, 4, 'Z'), 380000)
jupiter = abrir(os.path.join(FONTES, 'jupiter.glb'), Matrix(), 500000)
atena = abrir(ATENA, Matrix(), 10 ** 9)
DOURADO = material('bronze_dourado_antigo', (.62, .42, .11), .3, .45)
cortar(bronze, (0, 0, 4.6), (0, 0, -1))                       # sem a base do museu

# ---------- métopa do centauro (Métopa Sul II) ----------
M = copia(metopa)
cortar(M, (0, 0, 115.5), (0, 0, 1), False)                    # sem a moldura de cima (o jogo já tem a dele)
cortar(M, (0, 2.9, 0), (0, 1, 0), False)                      # sem a placa: o fundo pintado é do jogo
maior_parte(M, 2500)
extras = []
# COMPLETADO: cabeça do guerreiro (a do bronze, com a barba encolhida até o queixo)
cab = cortar(cortar(copia(bronze), (2, -1, 104.5), (0, .25, -1)), (0, 0, 0), (0, 0, -1), False)
c = coords(cab)
cab = apagar(cab, (c[:, 0] < -7) | (c[:, 0] > 13) | ((c[:, 2] < 109.5) & ((np.abs(c[:, 0] - 3) > 6) | (c[:, 1] > 6.5))))
c = coords(cab)
centro = np.array([3.2, -.6, 114.0])
d = c - centro
baixo = suave(-d[:, 2], -.6, 2.4) * suave(-d[:, 1], -1.5, 2.0)
raio = np.sqrt((d[:, 0] / 4.5) ** 2 + (d[:, 1] / 5.6) ** 2 + (d[:, 2] / 5.3) ** 2)
enc = np.where(raio > 1, 1 / np.maximum(raio, 1e-6), 1)
c = centro + d * (1 + (enc - 1) * baixo)[:, None]
gravar(cab, c)
cab.data.transform(T((-4.4, -7.6, 99.8)) @ R(rad(22), 4, 'Z') @ R(rad(6), 4, 'Y') @ Matrix.Scale(1.0, 4) @ T((-3.2, 1.4, -106)))
extras.append(cab)
# COMPLETADO: braço direito erguido do guerreiro
br = cortar(copia(bronze), (-8.5, 9, 102), (1, 0, .12))
c = coords(br)
br = apagar(br, (c[:, 2] < 94) | ((c[:, 0] > -13) & (c[:, 2] < 97)))
br.data.transform(T((-10.2, -7.0, 92.5)) @ R(rad(34), 4, 'Z') @ Matrix.Scale(.92, 4) @ T((12.5, -11.5, -102)))
extras.append(br)
# COMPLETADO: antebraço e mão esquerdos do centauro
ab = cortar(copia(bronze), (27, -19, 100), (-1, .75, 0))
ab.data.transform(T((48.2, -2.6, 77.0)) @ R(rad(-68), 4, 'Y') @ R(rad(38), 4, 'Z') @ Matrix.Scale(1.08, 4) @ T((-28.5, 20.5, -100)))
extras.append(ab)
# COMPLETADO: pé do guerreiro
pe = cortar(copia(bronze), (-17, 18, 17), (0, 0, 1))
c = coords(pe)
pe = apagar(pe, c[:, 0] > -3)
pe.data.transform(T((-36.8, -5.0, 14.5)) @ R(rad(35), 4, 'Z') @ Matrix.Scale(.86, 4) @ T((15.5, -21.0, -15.5)))
extras.append(pe)
# COMPLETADO: canela dobrada da pata da frente (cópia da outra pata do próprio relevo)
pata = cortar(cortar(copia(M), (37, 0, 0), (-1, 0, 0)), (0, 0, 22), (0, 0, 1))
modificar(pata, 'SOLIDIFY', thickness=.8, offset=0)
pata.data.transform(T((27.5, -7.0, 13.5)) @ R(rad(78), 4, 'Y') @ T((-47.5, 3.5, -19)))
extras.append(pata)
cortar(M, (0, 2.9, 0), (0, 1, 0))
modificar(M, 'SOLIDIFY', thickness=.8, offset=0)              # o relevo aberto atrás ganha corpo para a fusão
M = fundir(juntar('metopa_centauro', M, *extras), .27)
cortar(M, (0, 2.2, 0), (0, 1, 0), False)
maior_parte(M, 4000)
M.data.transform(T((0, 0, 0)) @ Matrix.Scale(1 / 118, 4) @ T((0, -2.2, -1.2)))


# ---------- Hefesto: o bronze inteiro, com o machado na mão ----------
def ficha(o, yaw, sy, escala, x, y):
    """Gira, achata um pouco na profundidade do frontão, escala e põe no lugar."""
    o.data.transform(T((x, y, 0)) @ Matrix.Diagonal((escala, escala * sy, escala, 1)) @ R(rad(yaw), 4, 'Z'))
    return o


H = copia(bronze)
c = coords(H)                                                 # joelho e cotovelo como no original; só o braço da frente desce um pouco
w = suave(c[:, 0], 12, 20) * (c[:, 2] > 85)
c = dobrar(c, w, (15.5, -5, 101), (0, 1, 0), 14)
w = suave(-c[:, 0], 11, 19) * (c[:, 2] > 88)
c = dobrar(c, w, (-13.5, 11, 102), (0, 1, 0), -34)
gravar(H, c)
mx, my, mz = c[c[:, 0] < c[:, 0].min() + 8].mean(0)
# COMPLETADO: gorro (pilos) e túnica curta, como Hefesto aparece nos vasos
bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=24, radius=1)
for v in bm.verts:
    v.co = Vector((v.co.x * 8.1, v.co.y * 9.0, (v.co.z * 12.5 if v.co.z > 0 else v.co.z * 1.6)))
me = bpy.data.meshes.new('gorro'); bm.to_mesh(me); bm.free()
me.transform(T((3.0, .9, 119.0)) @ R(rad(-9), 4, 'X'))
gorro = objeto('gorro', me)
tunica = saiote(H, 80, 47, .7, 22)
cinto = saiote(H, 80.5, 77.5, 1.5, 0)
d0 = Vector((.80, .04, .60)).normalized()
m0 = Vector((mx - .5, my, mz))
machado = [haste(m0 - d0 * 13, m0 + d0 * 23, 1.0)]
topo = m0 + d0 * 20
dir_ = d0; lado = Vector((dir_.z, 0, -dir_.x))
for s in (-1, 1):                                             # lâmina dupla
    p = []
    for yy in (-1.1, 1.1):
        p += [topo + dir_ * 2.0 + Vector((0, yy, 0)), topo - dir_ * 2.0 + Vector((0, yy, 0)),
              topo + lado * s * 10 - dir_ * 6 + Vector((0, yy * .15, 0)), topo + lado * s * 10 + dir_ * 6 + Vector((0, yy * .15, 0))]
    machado.append(solido(p, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]))
machado = juntar('machado', *machado)
H.data.transform(T((0, 0, -4.6))); machado.data.transform(T((0, 0, -4.6)))
for o in (gorro, tunica, cinto):
    o.data.transform(T((0, 0, -4.6)))
H = fundir(juntar('hefesto', H, gorro, tunica, cinto), .25)
H.name = 'hefesto'
for o in (H, machado):
    ficha(o, 24, .72, .0146, -2.0, -.10)

# ---------- Zeus: trono, pernas e manto do Júpiter; COMPLETADO com tronco, braços e cabeça do bronze ----------
J = cortar(copia(jupiter), (0, 0, 13.5), (0, 0, -1))
Z = cortar(copia(bronze), (0, 0, 72), (0, 0, -1))
c = coords(Z)
# endireita: os braços do bronze vão em diagonal; aqui o peito fica de frente
bd, be = c[:, 0] < -11, c[:, 0] > 12
# braço direito: cotovelo dobrado para cima (segura o cetro), ombro baixo
w = suave(-c[:, 0], 26, 34) * (c[:, 2] > 90)
c = dobrar(c, w, (-30, 20, 103), (0, 1, 0), 80)
w = suave(-c[:, 0], 10.5, 18) * ((c[:, 2] > 88) | (c[:, 0] < -16))
c = dobrar(c, w, (-13, 10.5, 102.5), (0, 1, 0), -44)
c = dobrar(c, w, (-13, 10.5, 102.5), (0, 0, 1), 52)
# braço esquerdo: cotovelo à frente, mão sobre o joelho
w = suave(coords(Z)[:, 0], 27, 35) * (coords(Z)[:, 2] > 90)
c = dobrar(c, w, (31, -22, 100.3), (0, 0, 1), -34)
c = dobrar(c, w, (31, -22, 100.3), (1, 0, 0), 38)
w = suave(coords(Z)[:, 0], 11.5, 19) * (coords(Z)[:, 2] > 88)
c = dobrar(c, w, (14.5, -4, 101), (0, 1, 0), 52)
c = dobrar(c, w, (14.5, -4, 101), (0, 0, 1), -18)
# cabeça de frente para quem olha
w = suave(c[:, 2], 105, 112) * (np.abs(c[:, 0] - 3) < 10)
c = dobrar(c, w, (3, 2, 108), (0, 0, 1), -10)
gravar(Z, c)
e = 1.85
Z.data.transform(T((2, 23, 88)) @ Matrix.Scale(e, 4) @ T((-1, -2, -63)))
mao = np.array([-30.0, 0, 0])
cz = coords(Z)
mao = cz[(cz[:, 0] < -22) & (cz[:, 2] > cz[cz[:, 0] < -22][:, 2].max() - 13)].mean(0)   # meio da mão direita
cetro = haste((mao[0], mao[1], 14), (mao[0], mao[1], 206), 1.5)
bola = bmesh.new(); bmesh.ops.create_icosphere(bola, subdivisions=2, radius=4.2)
me = bpy.data.meshes.new('b'); bola.to_mesh(me); bola.free(); me.transform(T((mao[0], mao[1], 207)))
cetro = juntar('cetro', cetro, objeto('b', me))
Z = fundir(juntar('zeus', J, Z), .36)
for o in (Z, cetro):
    o.data.transform(T((0, 0, -13.5)))
    ficha(o, 12, .74, .0121, -.28, -.10)

# ---------- Atena: a Varvakeion sem a base, o pilar e a Nice do museu ----------
A = cortar(copia(atena), (0, 0, 13.6), (0, 0, -1))
c = coords(A)
pilar = (c[:, 0] < -15.2) & (c[:, 1] < -13) & (c[:, 2] < 73.0)
nice = (c[:, 1] < -7.5) & (c[:, 0] < -14.2) & (c[:, 2] > 76.2)
A = maior_parte(apagar(A, pilar | nice), 60)
A.name = 'atena'
lanca = haste((-19.6, -19.5, 13.6), (-19.6, -19.5, 119), .75)
ponta = haste((-19.6, -19.5, 118), (-19.6, -19.5, 127), 1.0)
cp = coords(ponta); cp[:, :2] = np.where((cp[:, 2] > 126)[:, None], np.array([-19.6, -19.5]), np.array([-19.6, -19.5]) + (cp[:, :2] - [-19.6, -19.5]) * 1.8)
gravar(ponta, cp)
lanca = juntar('lanca', lanca, ponta)
for o in (A, lanca):
    o.data.transform(T((0, 0, -13.6)))
    ficha(o, -38, .74, .0196, 1.18, -.08)

# ---------- acabamento ----------
PAREDE = .32                                                  # o que entra na parede do frontão não aparece
for o in (H, Z, A):
    cortar(o, (0, PAREDE, 0), (0, 1, 0), False)
    maior_parte(o, 300)
pares = [finalizar(H, 8000), finalizar(Z, 11000), finalizar(A, 10000)]
F = juntar('deuses', *[p[0] for p in pares]); Ff = juntar('fina', *[p[1] for p in pares])
gravar_relevo(F, Ff, 'marmore_frontao', 2048, .03)
M, Mf = finalizar(M, 4500)
gravar_relevo(M, Mf, 'marmore_metopa', 1024, .015)
for o in (Ff, Mf):
    bpy.data.objects.remove(o)
for o in (machado, cetro, lanca):
    o.data.materials.clear(); o.data.materials.append(DOURADO)
grupo = bpy.data.objects.new('frontao_leste_centro', None); cena.collection.objects.link(grupo)
ouro = juntar('ouro', machado, cetro, lanca)
for o in (F, ouro):
    o.parent = grupo
for o in (metopa, bronze, jupiter, atena):
    bpy.data.objects.remove(o)
for o in cena.objects:
    o.hide_render = False
    if o.type == 'MESH':
        c = coords(o)
        print('PECA', o.name, 'tris', sum(len(p.vertices) - 2 for p in o.data.polygons), 'de', c.min(0).round(2), 'a', c.max(0).round(2))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=SAIDA, export_format='GLB', export_yup=True, export_image_format='JPEG', export_jpeg_quality=86)
print('BYTES', os.path.getsize(SAIDA))
if TRABALHO:
    bpy.ops.wm.save_as_mainfile(filepath=TRABALHO)
